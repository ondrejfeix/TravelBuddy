/**
 * TravelBuddy – mapping between the app state and database rows, and the
 * diff that turns a state change into save operations. Used by store.js and
 * by both backends (backend-local.js, backend-supabase.js).
 *
 * The app keeps working with ONE state object { schema, users[], trips[], invitations[] }
 * (shapes: see js/data/seed.js). In the database a trip is split into:
 *   trips        one row per trip: { id, created_by, data }  – data = the trip
 *                WITHOUT members and without the collections below
 *   trip_members one row per member: { trip_id, user_id | email, role, status, data }
 *                (email instead of user_id = invited by email, no account yet;
 *                in the app such a member has userId 'invite:<email>')
 *   records      one row per item of a collection: { trip_id, kind, id, pos, data }
 *                kind = the path of the collection, e.g. 'packing.items'
 * so two people editing different items never overwrite each other, and a new
 * or renamed field needs no database change (everything lives in `data`).
 *
 *   TB.model.COLLECTIONS        the collection paths stored as records
 *   TB.model.flatten(trip)      → { doc, members[], records[] }
 *   TB.model.assemble(rows)     rows { profiles, trips, members, records, invitations } → state
 *   TB.model.diff(before, after) → operations[] for backend.apply()
 *   TB.model.canonical(state)   stable JSON (to compare two states)
 *   TB.model.memberRow / rowMember / invitationRow / rowInvitation
 *   TB.model.pseudoUser(key)    the stand-in user for 'invite:<email>'
 */
TB.model = (() => {
    const COLLECTIONS = ['packing.categories', 'packing.items', 'packing.suggestions', 'places', 'days',
        'budget.expenses', 'budget.settlements', 'journal.entries', 'journal.photos', 'journal.pages', 'activity'];
    // collections whose order is not their array index (pos is 0, sorted on load)
    const SORT = {
        activity: (a, b) => (b.at || '').localeCompare(a.at || '') || String(b.id).localeCompare(String(a.id))
    };
    const INVITE = 'invite:';
    const clone = (o) => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));

    function getPath(o, path) {
        return path.split('.').reduce((x, k) => (x == null ? undefined : x[k]), o);
    }
    function setPath(o, path, value) {
        const keys = path.split('.');
        let x = o;
        for (let i = 0; i < keys.length - 1; i++) {
            if (x[keys[i]] == null || typeof x[keys[i]] !== 'object') x[keys[i]] = {};
            x = x[keys[i]];
        }
        x[keys[keys.length - 1]] = value;
    }
    function deletePath(o, path) {
        const keys = path.split('.');
        const parent = getPath(o, keys.slice(0, -1).join('.')) ?? (keys.length === 1 ? o : undefined);
        if (parent && typeof parent === 'object') delete parent[keys[keys.length - 1]];
    }
    const extractable = (arr) => Array.isArray(arr) && arr.every((x) => x && typeof x === 'object' && typeof x.id === 'string' && x.id);

    /* ---------- members and invitations ---------- */
    const isPseudo = (id) => typeof id === 'string' && id.startsWith(INVITE);
    function memberRow(tripId, m) {
        const { userId, role, status, ...rest } = m;
        return {
            trip_id: tripId,
            user_id: isPseudo(userId) ? null : userId,
            email: isPseudo(userId) ? userId.slice(INVITE.length).toLowerCase() : null,
            role: role || 'member', status: status || 'joined', data: rest
        };
    }
    function rowMember(r) {
        return { userId: r.user_id || INVITE + r.email, role: r.role, status: r.status, ...(r.data || {}) };
    }
    const memberKey = (m) => m.userId;
    function invitationRow(i) {
        const { id, tripId, fromUserId, toUserId, status, at, ...rest } = i;
        return {
            id, trip_id: tripId, from_user: fromUserId,
            to_user: isPseudo(toUserId) ? null : toUserId,
            to_email: isPseudo(toUserId) ? toUserId.slice(INVITE.length).toLowerCase() : null,
            status: status || 'pending', at: at || null, data: rest
        };
    }
    function rowInvitation(r) {
        return { id: r.id, tripId: r.trip_id, fromUserId: r.from_user, toUserId: r.to_user || INVITE + r.to_email, status: r.status, at: r.at, ...(r.data || {}) };
    }
    function pseudoUser(key) {
        const email = key.slice(INVITE.length);
        const part = email.split('@')[0].replace(/[._-]+/g, ' ').trim();
        return { id: key, name: part.replace(/\b\w/g, (c) => c.toUpperCase()) || email, email, color: '#8A8170', pending: true };
    }

    /* ---------- trip <-> rows ---------- */
    function flatten(trip) {
        const doc = clone(trip);
        const members = (doc.members || []).map((m) => ({ ...m }));
        delete doc.members;
        const records = [];
        COLLECTIONS.forEach((kind) => {
            const arr = getPath(doc, kind);
            if (!extractable(arr)) return;          // not there, or items without ids: stays in doc
            arr.forEach((data, i) => records.push({ kind, id: data.id, pos: SORT[kind] ? 0 : i, data }));
            deletePath(doc, kind);
        });
        return { doc, members, records };
    }

    function assemble({ profiles = [], trips = [], members = [], records = [], invitations = [] }) {
        const byTrip = (rows) => rows.reduce((m, r) => ((m[r.trip_id] = m[r.trip_id] || []).push(r), m), {});
        const mem = byTrip(members), rec = byTrip(records);
        const outTrips = trips.map((row) => {
            const t = clone(row.data) || {};
            t.id = row.id;
            if (!t.createdBy && row.created_by) t.createdBy = row.created_by;
            t.members = (mem[row.id] || []).slice().sort((a, b) => (a.seq || 0) - (b.seq || 0)).map(rowMember);
            const rs = rec[row.id] || [];
            COLLECTIONS.forEach((kind) => {
                if (getPath(t, kind) !== undefined) return;   // kept inside the doc
                let list = rs.filter((r) => r.kind === kind).sort((a, b) => a.pos - b.pos || String(a.id).localeCompare(String(b.id))).map((r) => r.data);
                if (SORT[kind]) list = list.sort(SORT[kind]);
                setPath(t, kind, list);
            });
            return t;
        });
        const users = profiles.map((p) => ({ id: p.id, name: p.name, email: p.email, color: p.color }));
        const invs = invitations.map(rowInvitation);
        const known = new Set(users.map((u) => u.id));
        const addPseudo = (id) => { if (isPseudo(id) && !known.has(id)) { known.add(id); users.push(pseudoUser(id)); } };
        outTrips.forEach((t) => t.members.forEach((m) => addPseudo(m.userId)));
        invs.forEach((i) => addPseudo(i.toUserId));
        return { schema: 1, users, trips: outTrips, invitations: invs };
    }

    /* ---------- diff ---------- */
    function stable(v) {
        if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
        if (v && typeof v === 'object') return '{' + Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}';
        return JSON.stringify(v === undefined ? null : v);
    }
    function canonical(state) {
        const s = clone(state) || {};
        (s.users || []).sort((a, b) => String(a.id).localeCompare(String(b.id)));
        (s.invitations || []).sort((a, b) => String(a.id).localeCompare(String(b.id)));
        return stable(s);
    }

    /**
     * Operations, applied in this order (backends must keep it):
     *   { op: 'trip.insert', trip: { id, created_by, data } }
     *   { op: 'trip.update', id, data }
     *   { op: 'members.upsert', tripId, rows }      { op: 'members.delete', tripId, userIds, emails }
 *       (rows of members.upsert and invitations.upsert carry _new: true for a new row)
     *   { op: 'records.upsert', tripId, rows }      { op: 'records.delete', tripId, keys: [{kind,id}] }
     *   { op: 'invitations.upsert', rows }          { op: 'invitations.delete', ids }
     *   { op: 'profile.update', id, name, color }
     *   { op: 'trip.delete', id }   (last)
     */
    function diff(before, after, meId) {
        const ops = [], deletes = [];
        const bTrips = new Map((before.trips || []).map((t) => [t.id, t]));
        const aTrips = new Map((after.trips || []).map((t) => [t.id, t]));

        aTrips.forEach((t, id) => {
            const A = flatten(t);
            const old = bTrips.get(id);
            const B = old ? flatten(old) : { doc: null, members: [], records: [] };
            if (!old) ops.push({ op: 'trip.insert', trip: { id, created_by: t.createdBy || meId, data: A.doc } });
            else if (stable(A.doc) !== stable(B.doc)) ops.push({ op: 'trip.update', id, data: A.doc });

            const bm = new Map(B.members.map((m) => [memberKey(m), m]));
            const am = new Map(A.members.map((m) => [memberKey(m), m]));
            const up = A.members.filter((m) => !bm.has(memberKey(m)) || stable(bm.get(memberKey(m))) !== stable(m));
            // order matters for the access rules: my own NEW membership first (a trip
            // creator becomes organiser before adding others), my own CHANGED
            // membership last (an organiser hands over the role before stepping down)
            const rank = (m) => (m.userId !== meId ? 1 : bm.has(memberKey(m)) ? 2 : 0);
            up.sort((x, y) => rank(x) - rank(y));
            if (up.length) ops.push({ op: 'members.upsert', tripId: id, rows: up.map((m) => ({ ...memberRow(id, m), _new: !bm.has(memberKey(m)) })) });
            const gone = [...bm.keys()].filter((k) => !am.has(k));
            if (gone.length) deletes.push({ op: 'members.delete', tripId: id, userIds: gone.filter((k) => !isPseudo(k)), emails: gone.filter(isPseudo).map((k) => k.slice(INVITE.length).toLowerCase()) });

            const rk = (r) => r.kind + '\u0000' + r.id;
            const br = new Map(B.records.map((r) => [rk(r), r]));
            const ar = new Map(A.records.map((r) => [rk(r), r]));
            const rup = A.records.filter((r) => { const o = br.get(rk(r)); return !o || o.pos !== r.pos || stable(o.data) !== stable(r.data); });
            if (rup.length) ops.push({ op: 'records.upsert', tripId: id, rows: rup.map((r) => ({ trip_id: id, kind: r.kind, id: r.id, pos: r.pos, data: r.data })) });
            const rgone = [...br.values()].filter((r) => !ar.has(rk(r))).map((r) => ({ kind: r.kind, id: r.id }));
            if (rgone.length) ops.push({ op: 'records.delete', tripId: id, keys: rgone });
        });
        ops.push(...deletes);

        const bi = new Map((before.invitations || []).map((i) => [i.id, i]));
        const ai = new Map((after.invitations || []).map((i) => [i.id, i]));
        const iup = [...ai.values()].filter((i) => !bi.has(i.id) || stable(bi.get(i.id)) !== stable(i));
        if (iup.length) ops.push({ op: 'invitations.upsert', rows: iup.map((i) => ({ ...invitationRow(i), _new: !bi.has(i.id) })) });
        const igone = [...bi.keys()].filter((k) => !ai.has(k));
        if (igone.length) ops.push({ op: 'invitations.delete', ids: igone });

        const meB = (before.users || []).find((u) => u.id === meId), meA = (after.users || []).find((u) => u.id === meId);
        if (meB && meA && (meB.name !== meA.name || meB.color !== meA.color)) ops.push({ op: 'profile.update', id: meId, name: meA.name, color: meA.color });

        bTrips.forEach((t, id) => { if (!aTrips.has(id)) ops.push({ op: 'trip.delete', id }); });
        return ops;
    }

    return { COLLECTIONS, flatten, assemble, diff, canonical, stable, clone, memberRow, rowMember, invitationRow, rowInvitation, pseudoUser, isPseudo, INVITE };
})();
