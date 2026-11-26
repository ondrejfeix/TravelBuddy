/**
 * TravelBuddy – who is signed in, which trip is open, and the start-up.
 *
 *   TB.backend                  the backend in use (TB.backendSupabase or TB.backendLocal)
 *   TB.ready                    Promise: signed-in user known and data loaded
 *                               (TB.page waits for it before running a page)
 *   TB.session.userId()         id of the signed-in user, or null
 *   TB.session.user()           the signed-in user object, or null
 *   TB.session.signUp({name,email,password}) / signIn({email,password})
 *                               → Promise<{ ok, error?, needsConfirm? }> (TB.backend.auth)
 *   TB.session.signOut()        → Promise
 *   TB.session.requireUser()    on app pages: no user → login.html?next=<this page>
 *                               (returns the user, or null while redirecting)
 *   TB.session.tripId()         trip of the current trip page: ?trip=… , else the
 *                               last opened trip, else the user's first trip
 *   TB.session.requireTrip()    on trip pages: the trip (user must be a member,
 *                               joined or invited); otherwise redirect to home.html
 *   TB.session.tripsOf(userId)  trips the user is a member of
 *   TB.session.isDemo           true with the local backend (sample data, ?as=)
 */
TB.backend = TB.config.backend === 'supabase' ? TB.backendSupabase : TB.backendLocal;

TB.session = (() => {
    const KEY = 'travelbuddy.lastTrip';
    const A = () => TB.backend.auth;
    const readLast = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
    const writeLast = (id) => { try { localStorage.setItem(KEY, id); } catch { /* ignore */ } };

    const userId = () => A().userId();
    const user = () => (userId() ? TB.store.user(userId()) || null : null);
    const signUp = (v) => A().signUp(v);
    const signIn = (v) => A().signIn(v);
    const signOut = () => A().signOut();
    function requireUser() {
        if (user()) return user();
        const here = location.pathname.split('/').pop() + location.search + location.hash;
        location.href = 'login.html?next=' + encodeURIComponent(here);
        return null;
    }
    function tripsOf(uid) { return TB.store.state.trips.filter((t) => t.members.some((m) => m.userId === uid)); }
    function tripId() {
        const p = TB.util.param('trip');
        if (p && TB.store.trip(p)) return p;
        const last = readLast();
        if (last && TB.store.trip(last)) return last;
        const first = tripsOf(userId())[0];
        return first ? first.id : null;
    }
    function requireTrip() {
        const u = requireUser();
        if (!u) return null;
        const t = TB.store.trip(tripId());
        if (!t || !t.members.some((m) => m.userId === u.id)) { location.href = 'home.html'; return null; }
        if (readLast() !== t.id) writeLast(t.id);
        return t;
    }
    return { userId, user, signUp, signIn, signOut, requireUser, tripId, requireTrip, tripsOf, isDemo: TB.backend.name === 'local' };
})();

TB.ready = (async () => {
    try {
        await TB.backend.auth.init();
        await TB.store.init();
    } catch (err) {
        console.error('[TravelBuddy] start-up failed', err);
        TB.startupError = err;
    }
})();
