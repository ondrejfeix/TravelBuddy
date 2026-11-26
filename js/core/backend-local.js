/**
 * TravelBuddy – LOCAL backend: the same tables as the Supabase database,
 * kept in this browser's localStorage. Used for development and the automated
 * tests (TB.config.backend === 'local'); behaves like backend-supabase.js
 * (same rows, same visibility, same sign-in API), without a server.
 *
 * Starts with the sample data (js/data/seed.js) when TB.config.localSeed is on,
 * so the old demo still works: ?as=<userId> signs in as a sample user, any
 * password works for a sample email.
 *
 * Interface (shared with backend-supabase.js):
 *   auth.init() → Promise          auth.userId() → id | null
 *   auth.signUp({name,email,password}) → Promise<{ ok, error?, needsConfirm? }>
 *   auth.signIn({email,password})      → Promise<{ ok, error? }>   error: 'invalid' | 'unconfirmed' | text
 *   auth.signOut() → Promise
 *   loadAll(userId) → Promise<state>   apply(ops) → Promise   (throws on failure)
 *   joinByCode(code) → Promise<{ tripId } | { error: 'not_found' | 'expired' }>
 *   subscribe(fn)   fn() when data changed elsewhere (another tab)
 *   reset()         (local only) back to the sample data
 */
TB.backendLocal = (() => {
    const KEY = 'travelbuddy.local.v2';
    const SESSION = 'travelbuddy.session';
    const M = () => TB.model;
    let seq = 1;

    function empty() { return { profiles: [], trips: [], members: [], records: [], invitations: [], passwords: {} }; }
    function fromSeed() {
        const db = empty();
        const s = TB.seed.state();
        db.profiles = s.users.map((u) => ({ id: u.id, name: u.name, email: u.email, color: u.color }));
        s.trips.forEach((t) => {
            const f = M().flatten(t);
            db.trips.push({ id: t.id, created_by: t.createdBy, data: f.doc });
            f.members.forEach((m) => db.members.push({ ...M().memberRow(t.id, m), seq: seq++ }));
            f.records.forEach((r) => db.records.push({ trip_id: t.id, ...r }));
        });
        db.invitations = (s.invitations || []).map(M().invitationRow);
        return db;
    }
    function read() {
        try {
            const raw = localStorage.getItem(KEY);
            if (raw) { const db = JSON.parse(raw); if (db && Array.isArray(db.trips)) { seq = Math.max(seq, ...db.members.map((m) => m.seq || 0)) + 1; return db; } }
        } catch (e) { /* broken or no storage */ }
        const db = TB.config.localSeed ? fromSeed() : empty();
        write(db);
        return db;
    }
    function write(db) {
        try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { console.warn('[TravelBuddy] could not save', e); }
    }
    const readSession = () => { try { return JSON.parse(localStorage.getItem(SESSION)) || {}; } catch { return {}; } };
    const writeSession = (s) => { try { localStorage.setItem(SESSION, JSON.stringify(s)); } catch { /* ignore */ } };
    const lower = (e) => String(e || '').trim().toLowerCase();

    /* ---------- auth ---------- */
    let uid = null;
    const auth = {
        async init() {
            const db = read();
            const as = TB.util.param('as');
            if (as && db.profiles.some((p) => p.id === as)) writeSession({ ...readSession(), userId: as });
            const s = readSession();
            uid = s.userId && db.profiles.some((p) => p.id === s.userId) ? s.userId : null;
        },
        userId: () => uid,
        async signUp({ name, email, password }) {
            const db = read();
            if (db.profiles.some((p) => lower(p.email) === lower(email))) return { ok: false, error: 'exists' };
            const id = TB.util.id('u');
            const colors = ['#24563F', '#A0632A', '#3B7EA1', '#8A5BB5', '#C2477A', '#23766C'];
            db.profiles.push({ id, name, email: lower(email), color: colors[db.profiles.length % colors.length] });
            db.passwords[lower(email)] = password;
            resolveEmail(db, id, email);
            write(db);
            writeSession({ userId: id }); uid = id;
            return { ok: true };
        },
        async signIn({ email, password }) {
            const db = read();
            const p = db.profiles.find((x) => lower(x.email) === lower(email));
            if (!p) return { ok: false, error: 'invalid' };
            const pw = db.passwords[lower(email)];
            if (pw !== undefined && pw !== password) return { ok: false, error: 'invalid' };
            writeSession({ userId: p.id }); uid = p.id;
            return { ok: true };
        },
        async signOut() { writeSession({}); uid = null; }
    };
    // what the database trigger does when someone signs up: invitations sent to
    // their email become theirs
    function resolveEmail(db, id, email) {
        db.members.forEach((m) => { if (!m.user_id && lower(m.email) === lower(email)) { m.user_id = id; m.email = null; } });
        db.invitations.forEach((i) => { if (!i.to_user && lower(i.to_email) === lower(email)) { i.to_user = id; i.to_email = null; } });
    }

    /* ---------- data ---------- */
    async function loadAll(userId) {
        const db = read();
        const mine = new Set(db.members.filter((m) => m.user_id === userId).map((m) => m.trip_id));
        const members = db.members.filter((m) => mine.has(m.trip_id));
        const invitations = db.invitations.filter((i) => i.to_user === userId || mine.has(i.trip_id));
        const people = new Set([userId, ...members.map((m) => m.user_id), ...invitations.flatMap((i) => [i.from_user, i.to_user])].filter(Boolean));
        return M().assemble({
            profiles: db.profiles.filter((p) => people.has(p.id)),
            trips: db.trips.filter((t) => mine.has(t.id)),
            members, records: db.records.filter((r) => mine.has(r.trip_id)), invitations
        });
    }

    async function apply(ops) {
        const db = read();
        ops.forEach((o) => {
            switch (o.op) {
            case 'trip.insert': db.trips.push({ ...M().clone(o.trip) }); break;
            case 'trip.update': { const t = db.trips.find((x) => x.id === o.id); if (t) t.data = M().clone(o.data); break; }
            case 'trip.delete':
                db.trips = db.trips.filter((t) => t.id !== o.id);
                db.members = db.members.filter((m) => m.trip_id !== o.id);
                db.records = db.records.filter((r) => r.trip_id !== o.id);
                db.invitations = db.invitations.filter((i) => i.trip_id !== o.id);
                break;
            case 'members.upsert':
                o.rows.forEach((row) => {
                    const { _new, ...r } = row;
                    if (!r.user_id && r.email) {   // invited by email: an existing account takes it over
                        const p = db.profiles.find((x) => lower(x.email) === lower(r.email));
                        if (p) { r.user_id = p.id; r.email = null; }
                    }
                    const ex = db.members.find((m) => m.trip_id === r.trip_id && (r.user_id ? m.user_id === r.user_id : lower(m.email) === lower(r.email)));
                    if (ex) Object.assign(ex, r, { seq: ex.seq }); else db.members.push({ ...r, seq: seq++ });
                });
                break;
            case 'members.delete':
                db.members = db.members.filter((m) => !(m.trip_id === o.tripId && ((m.user_id && o.userIds.includes(m.user_id)) || (m.email && o.emails.includes(lower(m.email))))));
                break;
            case 'records.upsert':
                o.rows.forEach((row) => {
                    const ex = db.records.find((r) => r.trip_id === row.trip_id && r.kind === row.kind && r.id === row.id);
                    if (ex) Object.assign(ex, M().clone(row)); else db.records.push(M().clone(row));
                });
                break;
            case 'records.delete': {
                const gone = new Set(o.keys.map((k) => k.kind + '\u0000' + k.id));
                db.records = db.records.filter((r) => !(r.trip_id === o.tripId && gone.has(r.kind + '\u0000' + r.id)));
                break;
            }
            case 'invitations.upsert':
                o.rows.forEach((row) => {
                    const { _new, ...r } = row;
                    if (!r.to_user && r.to_email) { const p = db.profiles.find((x) => lower(x.email) === lower(r.to_email)); if (p) { r.to_user = p.id; r.to_email = null; } }
                    const i = db.invitations.findIndex((x) => x.id === r.id);
                    if (i >= 0) db.invitations[i] = r; else db.invitations.push(r);
                });
                break;
            case 'invitations.delete': db.invitations = db.invitations.filter((i) => !o.ids.includes(i.id)); break;
            case 'profile.update': { const p = db.profiles.find((x) => x.id === o.id); if (p) { p.name = o.name; p.color = o.color; } break; }
            default: console.warn('[TravelBuddy] unknown operation', o.op);
            }
        });
        write(db);
    }

    async function joinByCode(code) {
        const db = read();
        const c = lower(code);
        const t = c && db.trips.find((x) => x.data.settings && lower(x.data.settings.inviteCode) === c);
        if (!t) return { error: 'not_found' };
        const me = uid;
        const m = db.members.find((x) => x.trip_id === t.id && x.user_id === me);
        if (m && m.status === 'joined') return { tripId: t.id };
        const until = t.data.settings.inviteValidUntil;
        if (!m && until && until < TB.util.today()) return { error: 'expired' };
        if (m) m.status = 'joined';
        else db.members.push({ trip_id: t.id, user_id: me, email: null, role: 'member', status: 'joined', data: {}, seq: seq++ });
        db.invitations.forEach((i) => { if (i.trip_id === t.id && i.to_user === me && i.status === 'pending') i.status = 'accepted'; });
        write(db);
        return { tripId: t.id };
    }

    function subscribe(fn) {
        window.addEventListener('storage', (e) => { if (e.key === KEY) fn(); });
    }
    function reset() { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } }

    return { name: 'local', auth, loadAll, apply, joinByCode, subscribe, reset };
})();
