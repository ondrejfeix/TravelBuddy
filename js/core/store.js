/**
 * TravelBuddy – the data store. One state object, kept in localStorage.
 *
 *   TB.store.state            the whole state (read it, never mutate it directly)
 *   TB.store.trip(id)         a trip by id (or undefined)
 *   TB.store.user(id)         a user by id
 *   TB.store.update(fn, opts) THE way to change data:
 *        TB.store.update((s) => { …mutate s… }, { trip: tripId, activity: 'added "Sunscreen"', undo: true })
 *      - runs fn on the state, saves, notifies subscribers;
 *      - opts.activity: adds an entry to that trip's activity feed (by the
 *        signed-in user), e.g. 'added a stop: Cabo da Roca';
 *      - opts.undo: keeps a snapshot so TB.store.undo() can revert this change
 *        (used by the "Undo" button in toasts after deletes).
 *   TB.store.undo()           revert the last update made with { undo: true }
 *   TB.store.subscribe(fn)    fn(state) after every change (also on changes
 *                             saved in another tab); returns an unsubscribe fn
 *   TB.store.reset()          back to the sample data (TB.seed.state())
 *   TB.store.uid(prefix)      new id
 *
 * Saved under localStorage key 'travelbuddy.v1' with a schema number; a
 * different schema (or broken JSON) falls back to the sample data. Every
 * localStorage access is wrapped in try/catch: without storage the app
 * still works for the current page view.
 */
TB.store = (() => {
    const KEY = 'travelbuddy.v1';
    const SCHEMA = 1;
    let state = load();
    let undoSnapshot = null;
    const subs = new Set();

    function load() {
        try {
            const raw = localStorage.getItem(KEY);
            if (raw) {
                const s = JSON.parse(raw);
                if (s && s.schema === SCHEMA && Array.isArray(s.trips)) return s;
            }
        } catch (err) { /* no storage or broken data: start from the sample */ }
        return TB.seed.state();
    }
    function save() {
        try { localStorage.setItem(KEY, JSON.stringify(state)); }
        catch (err) { console.warn('[TravelBuddy] could not save', err); }
    }
    const notify = () => subs.forEach((fn) => { try { fn(state); } catch (e) { console.error(e); } });

    function update(fn, opts = {}) {
        if (opts.undo) undoSnapshot = JSON.stringify(state);
        fn(state);
        if (opts.activity && opts.trip) {
            const t = state.trips.find((x) => x.id === opts.trip);
            const me = TB.session && TB.session.userId();
            if (t && me) {
                t.activity = t.activity || [];
                t.activity.unshift({ id: TB.util.id('a'), at: nowStamp(), userId: me, text: opts.activity });
                t.activity.length = Math.min(t.activity.length, 60);
            }
        }
        save();
        notify();
    }
    function undo() {
        if (!undoSnapshot) return false;
        state = JSON.parse(undoSnapshot);
        undoSnapshot = null;
        save(); notify();
        return true;
    }
    function reset() {
        state = TB.seed.state();
        undoSnapshot = null;
        save(); notify();
    }
    // demo clock: the date is TB.DEMO_TODAY, the time is the real time of day
    function nowStamp() {
        const d = new Date();
        return `${TB.util.today()}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    }

    // changes made in another tab (e.g. a second window signed in as someone else)
    window.addEventListener('storage', (e) => {
        if (e.key !== KEY) return;
        state = load();
        notify();
    });

    return {
        get state() { return state; },
        trip: (id) => state.trips.find((t) => t.id === id),
        user: (id) => state.users.find((u) => u.id === id),
        update, undo, reset, save,
        subscribe(fn) { subs.add(fn); return () => subs.delete(fn); },
        uid: (prefix) => TB.util.id(prefix),
        now: nowStamp,
        KEY
    };
})();
