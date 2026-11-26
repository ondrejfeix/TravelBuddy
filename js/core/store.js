/**
 * TravelBuddy – the data store. The pages work with ONE state object, exactly
 * as before; underneath, every change is saved to the backend (TB.backend:
 * Supabase, or the local one for development and tests).
 *
 *   TB.store.state            the whole state (read it, never mutate it directly)
 *   TB.store.trip(id)         a trip by id (or undefined)
 *   TB.store.user(id)         a user by id
 *   TB.store.update(fn, opts) THE way to change data:
 *        TB.store.update((s) => { …mutate s… }, { trip: tripId, activity: 'added "Sunscreen"', undo: true })
 *      - runs fn on the state, shows the change at once (subscribers), and
 *        saves it in the background (only what changed: TB.model.diff);
 *      - opts.activity: adds an entry to that trip's activity feed (by the
 *        signed-in user), e.g. 'added a stop: Cabo da Roca';
 *      - opts.undo: keeps a snapshot so TB.store.undo() can revert this change.
 *   TB.store.undo()           revert the last update made with { undo: true }
 *   TB.store.subscribe(fn)    fn(state) after every change, including changes
 *                             other people make (live); returns an unsubscribe fn
 *   TB.store.reload()         → Promise: load everything again from the backend
 *   TB.store.saved()          → Promise: resolves when all changes are saved
 *   TB.store.reset()          local backend only: back to the sample data
 *   TB.store.uid(prefix)      new id
 *
 * If saving fails (no connection, or the access rules refuse it) the user sees
 * a toast and the store reloads what the server really has.
 */
TB.store = (() => {
    const M = TB.model;
    let state = { schema: 1, users: [], trips: [], invitations: [] };
    let synced = M.clone(state);      // what we believe the backend has
    let undoSnapshot = null;
    const subs = new Set();
    let queue = Promise.resolve(), pending = 0, reloadWanted = false, reloadTimer = null;
    const backend = () => TB.backend;

    const notify = () => subs.forEach((fn) => { try { fn(state); } catch (e) { console.error(e); } });
    const me = () => (TB.session ? TB.session.userId() : null);

    async function init() {
        const uid = me();
        if (uid) state = await backend().loadAll(uid);
        synced = M.clone(state);
        backend().subscribe(() => scheduleReload());
    }

    function save() {
        const ops = M.diff(synced, state, me());
        synced = M.clone(state);
        if (!ops.length) return;
        pending++;
        queue = queue
            .then(() => backend().apply(ops))
            .catch((err) => {
                console.error('[TravelBuddy] could not save', err);
                if (TB.ui && TB.ui.toast) TB.ui.toast('Your last change could not be saved. Showing the latest saved version.');
                reloadWanted = true;
            })
            .finally(() => { pending--; if (!pending && reloadWanted) scheduleReload(0); });
    }

    function update(fn, opts = {}) {
        if (opts.undo) undoSnapshot = JSON.stringify(state);
        fn(state);
        if (opts.activity && opts.trip) {
            const t = state.trips.find((x) => x.id === opts.trip);
            const uid = me();
            if (t && uid) {
                t.activity = t.activity || [];
                t.activity.unshift({ id: TB.util.id('a'), at: nowStamp(), userId: uid, text: opts.activity });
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

    // someone else changed something: load again (after our own saves are done)
    function scheduleReload(delay = 250) {
        reloadWanted = true;
        clearTimeout(reloadTimer);
        reloadTimer = setTimeout(() => { if (!pending) reload().catch((e) => console.error('[TravelBuddy] reload failed', e)); }, delay);
    }
    async function reload() {
        const uid = me();
        if (!uid) return;
        reloadWanted = false;
        const fresh = await backend().loadAll(uid);
        if (pending) { reloadWanted = true; return; }   // we changed something meanwhile: try again after saving
        synced = M.clone(fresh);
        if (M.canonical(fresh) !== M.canonical(state)) { state = fresh; notify(); }
    }
    const saved = () => queue.then(() => undefined);

    function reset() {
        if (backend().reset) backend().reset();
        undoSnapshot = null;
    }
    function nowStamp() {
        const d = new Date();
        return `${TB.util.today()}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    }

    return {
        get state() { return state; },
        trip: (id) => state.trips.find((t) => t.id === id),
        user: (id) => state.users.find((u) => u.id === id),
        update, undo, reset, reload, saved, init,
        subscribe(fn) { subs.add(fn); return () => subs.delete(fn); },
        uid: (prefix) => TB.util.id(prefix),
        now: nowStamp
    };
})();
