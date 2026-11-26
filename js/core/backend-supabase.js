/**
 * TravelBuddy – SUPABASE backend: real accounts and shared data for testing
 * with several people. Same interface as backend-local.js (see there).
 * Tables, access rules and functions: supabase/schema.sql.
 * Needs js/vendor/supabase.js (global `supabase`) and TB.config.supabaseUrl /
 * TB.config.supabaseAnonKey (js/config.js).
 */
TB.backendSupabase = (() => {
    let sb = null, user = null;
    const M = () => TB.model;
    const client = () => {
        if (!sb) {
            sb = supabase.createClient(TB.config.supabaseUrl, TB.config.supabaseAnonKey, {
                auth: { persistSession: true, storageKey: 'travelbuddy.auth', detectSessionInUrl: true }
            });
        }
        return sb;
    };
    const fail = (where, error) => { const e = new Error(`${where}: ${error.message || error}`); e.cause = error; throw e; };
    const appUrl = (page) => new URL(page, location.href).href.split('?')[0].split('#')[0];

    const auth = {
        async init() {
            const { data, error } = await client().auth.getSession();
            if (error) console.warn('[TravelBuddy] session', error);
            user = data && data.session ? data.session.user : null;
        },
        userId: () => (user ? user.id : null),
        async signUp({ name, email, password }) {
            const colors = ['#24563F', '#A0632A', '#3B7EA1', '#8A5BB5', '#C2477A', '#23766C'];
            const { data, error } = await client().auth.signUp({
                email, password,
                options: { data: { name, color: colors[Math.floor(Math.random() * colors.length)] }, emailRedirectTo: appUrl('home.html') }
            });
            if (error) return { ok: false, error: /already|registered|exists/i.test(error.message) ? 'exists' : error.message };
            // with "Confirm email" switched on, Supabase does not say whether the email is taken:
            // it returns a user without identities
            if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) return { ok: false, error: 'exists' };
            if (!data.session) return { ok: true, needsConfirm: true };
            user = data.session.user;
            return { ok: true };
        },
        async signIn({ email, password }) {
            const { data, error } = await client().auth.signInWithPassword({ email, password });
            if (error) return { ok: false, error: /confirm/i.test(error.message) ? 'unconfirmed' : /invalid/i.test(error.message) ? 'invalid' : error.message };
            user = data.user;
            return { ok: true };
        },
        async signOut() { await client().auth.signOut(); user = null; }
    };

    // all rows of a table the signed-in user may see (access rules filter them), in pages of 1000
    async function all(table, order) {
        const out = [];
        for (let from = 0; ; from += 1000) {
            let q = client().from(table).select('*').range(from, from + 999);
            if (order) q = q.order(order);
            const { data, error } = await q;
            if (error) fail('load ' + table, error);
            out.push(...data);
            if (data.length < 1000) return out;
        }
    }

    async function loadAll() {
        const [members, trips, records, invitations, profiles] = await Promise.all([
            all('trip_members', 'seq'), all('trips', 'created_at'), all('records'), all('invitations'), all('profiles')
        ]);
        const mine = new Set(members.filter((m) => m.user_id === user.id).map((m) => m.trip_id));
        return M().assemble({
            profiles, trips: trips.filter((t) => mine.has(t.id)), members: members.filter((m) => mine.has(m.trip_id)),
            records: records.filter((r) => mine.has(r.trip_id)), invitations
        });
    }

    const chunks = (arr, n = 500) => Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n));
    const strip = (r) => { const { seq, created_at, updated_at, ...rest } = r; return rest; };

    async function apply(ops) {
        const db = client();
        for (const o of ops) {
            let res;
            switch (o.op) {
            case 'trip.insert': res = await db.from('trips').insert({ id: o.trip.id, created_by: o.trip.created_by, data: o.trip.data }); break;
            case 'trip.update': res = await db.from('trips').update({ data: o.data }).eq('id', o.id); break;
            case 'trip.delete': res = await db.from('trips').delete().eq('id', o.id); break;
            case 'members.upsert':
                // one row at a time, in the given order (see TB.model.diff); new rows are
                // inserted, changed ones updated (an upsert would also need insert rights)
                for (const row of o.rows) {
                    const { _new, ...r } = strip(row);
                    if (_new) res = await db.from('trip_members').insert(r);
                    else {
                        const { trip_id, user_id, email, ...set } = r;
                        let q = db.from('trip_members').update(set).eq('trip_id', trip_id);
                        res = await (user_id ? q.eq('user_id', user_id) : q.eq('email', email));
                    }
                    if (res.error) break;
                }
                break;
            case 'members.delete':
                if (o.userIds.length) res = await db.from('trip_members').delete().eq('trip_id', o.tripId).in('user_id', o.userIds);
                if ((!res || !res.error) && o.emails.length) res = await db.from('trip_members').delete().eq('trip_id', o.tripId).in('email', o.emails);
                break;
            case 'records.upsert':
                for (const part of chunks(o.rows)) { res = await db.from('records').upsert(part, { onConflict: 'trip_id,kind,id' }); if (res.error) break; }
                break;
            case 'records.delete': {
                const byKind = o.keys.reduce((m, k) => ((m[k.kind] = m[k.kind] || []).push(k.id), m), {});
                for (const kind of Object.keys(byKind)) {
                    res = await db.from('records').delete().eq('trip_id', o.tripId).eq('kind', kind).in('id', byKind[kind]);
                    if (res.error) break;
                }
                break;
            }
            case 'invitations.upsert':
                for (const row of o.rows) {
                    const { _new, ...r } = strip(row);
                    res = _new ? await db.from('invitations').insert(r)
                        : await db.from('invitations').update({ status: r.status, at: r.at, data: r.data }).eq('id', r.id);
                    if (res.error) break;
                }
                break;
            case 'invitations.delete': res = await db.from('invitations').delete().in('id', o.ids); break;
            case 'profile.update': res = await db.from('profiles').update({ name: o.name, color: o.color }).eq('id', o.id); break;
            default: console.warn('[TravelBuddy] unknown operation', o.op);
            }
            if (res && res.error) fail(o.op, res.error);
        }
    }

    async function joinByCode(code) {
        const { data, error } = await client().rpc('join_trip', { invite_code: code });
        if (error) return { error: /expired/i.test(error.message) ? 'expired' : /not.?found/i.test(error.message) ? 'not_found' : error.message };
        return { tripId: data };
    }

    function subscribe(fn) {
        const ch = client().channel('travelbuddy-changes');
        ['trips', 'trip_members', 'records', 'invitations', 'profiles'].forEach((table) => {
            ch.on('postgres_changes', { event: '*', schema: 'public', table }, () => fn());
        });
        ch.subscribe();
    }

    return { name: 'supabase', auth, loadAll, apply, joinByCode, subscribe, reset() {} };
})();
