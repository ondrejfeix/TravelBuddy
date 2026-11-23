/**
 * TravelBuddy - PackingCompletion: when is an item packed?
 *
 * Every item keeps `completedBy`: the ids of the people who checked it off.
 *
 *   Item with people assigned
 *     packed (✓)      when EVERY assigned person has checked it off
 *     partial (–)     when some, but not all, have
 *     not packed      when none has
 *     Only assigned people can check it off; anyone else's click would not
 *     count, so their checkbox is disabled.
 *   Item with nobody assigned
 *     nobody can check it off (assign someone first); it is not packed.
 *     Checks left over from older saved state are ignored.
 *
 * The rules live only here, so both list pages behave the same.
 */
window.TravelBuddy = window.TravelBuddy || {};

window.TravelBuddy.PackingCompletion = (() => {
    const assigneesOf = (item) => item.assignees || [];
    const completedOf = (item) => item.completedBy || [];

    /** { state: 'full' | 'partial' | 'none', done, total, doneBy: [userIds] } */
    function status(item) {
        const assignees = assigneesOf(item);
        const completed = completedOf(item);

        if (assignees.length === 0) {
            return { state: 'none', done: 0, total: 0, doneBy: [] };
        }

        const doneBy = assignees.filter(id => completed.includes(id));
        const state = doneBy.length === assignees.length ? 'full'
                    : doneBy.length > 0 ? 'partial'
                    : 'none';
        return { state, done: doneBy.length, total: assignees.length, doneBy };
    }

    const isPacked = (item) => status(item).state === 'full';

    // can this user check the item off? only if they are assigned to it
    const canToggle = (item, userId) => assigneesOf(item).includes(userId);

    const isCheckedBy = (item, userId) => completedOf(item).includes(userId);

    /** check / uncheck the item for one user; returns false if not allowed */
    function toggle(item, userId) {
        if (!canToggle(item, userId)) return false;
        const completed = completedOf(item);
        item.completedBy = completed.includes(userId)
            ? completed.filter(id => id !== userId)
            : [...completed, userId];
        return true;
    }

    /**
     * Call after the item's assignees changed: checks from people who are no
     * longer assigned stop counting; an item that lost its last assignee
     * starts unpacked again.
     */
    function afterAssignmentChange(item) {
        const assignees = assigneesOf(item);
        item.completedBy = assignees.length
            ? completedOf(item).filter(id => assignees.includes(id))
            : [];
    }

    return { status, isPacked, canToggle, isCheckedBy, toggle, afterAssignmentChange };
})();
