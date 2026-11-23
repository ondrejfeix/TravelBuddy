/**
 * TravelBuddy – demo session (who is signed in, which trip is open).
 * There is no real authentication: signing in picks a user from the store.
 *
 *   TB.session.userId()         id of the signed-in user, or null
 *   TB.session.user()           the signed-in user object, or null
 *   TB.session.signIn(userId)   remember the user (localStorage 'travelbuddy.session')
 *   TB.session.signOut()
 *   TB.session.requireUser()    on app pages: no user → redirect to login.html
 *                               (returns the user, or null while redirecting)
 *   TB.session.tripId()         trip of the current trip page: ?trip=… , else the
 *                               last opened trip, else the user's first trip
 *   TB.session.requireTrip()    on trip pages: the trip (user must be a member,
 *                               joined or invited); otherwise redirect to home.html
 *
 * A URL parameter ?as=<userId> signs in as that user (handy for opening two
 * windows as two people in a demo).
 */
TB.session = (() => {
    const KEY = 'travelbuddy.session';
    const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
    const write = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ } };

    let s = read();
    const as = TB.util.param('as');
    if (as && TB.store.user(as)) { s.userId = as; write(s); }

    const userId = () => (s.userId && TB.store.user(s.userId) ? s.userId : null);
    const user = () => (userId() ? TB.store.user(userId()) : null);
    function signIn(id) { s = { userId: id }; write(s); }
    function signOut() { s = {}; write(s); }
    function requireUser() {
        if (user()) return user();
        location.href = 'login.html';
        return null;
    }
    function tripsOf(uid) { return TB.store.state.trips.filter((t) => t.members.some((m) => m.userId === uid)); }
    function tripId() {
        const p = TB.util.param('trip');
        if (p && TB.store.trip(p)) return p;
        if (s.tripId && TB.store.trip(s.tripId)) return s.tripId;
        const first = tripsOf(userId())[0];
        return first ? first.id : null;
    }
    function requireTrip() {
        const u = requireUser();
        if (!u) return null;
        const t = TB.store.trip(tripId());
        if (!t || !t.members.some((m) => m.userId === u.id)) { location.href = 'home.html'; return null; }
        if (s.tripId !== t.id) { s.tripId = t.id; write(s); }
        return t;
    }
    return { userId, user, signIn, signOut, requireUser, tripId, requireTrip, tripsOf, KEY };
})();
