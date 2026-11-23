/**
 * TravelBuddy – who may do what in a trip. Every page asks here instead of
 * checking roles itself, so the rules live in one place.
 *
 * Roles: organiser (one, created the trip) · co-organiser · member.
 * "Managers" = organiser + co-organisers.
 *
 *   TB.perm.member(trip, uid)        the member record or undefined
 *   TB.perm.role(trip, uid)          'organiser' | 'co-organiser' | 'member' | null
 *   TB.perm.joined(trip, uid)        member with status 'joined'
 *   TB.perm.isManager(trip, uid)
 *   TB.perm.canManagePacking(...)    add / edit / delete items and categories,
 *                                    approve suggestions            → managers
 *   TB.perm.canSuggest(...)          suggest items                   → joined members
 *   TB.perm.canAssign(...)           assign people to items          → joined members
 *   TB.perm.canEditPlan(...)         days, stops, routes             → managers, or every
 *                                    joined member when settings.membersCanEditPlan
 *   TB.perm.canEditExpense(t, uid, e)→ managers, the creator or the payer
 *   TB.perm.canManagePeople(...)     invite, change roles, remove    → managers
 *   TB.perm.canChangeRole(t, uid, targetUid) → organiser only; nobody changes the organiser
 *   TB.perm.roleLabel(role)          'Organiser' …
 */
TB.perm = (() => {
    const member = (t, uid) => t && t.members.find((m) => m.userId === uid);
    const role = (t, uid) => (member(t, uid) || {}).role || null;
    const joined = (t, uid) => (member(t, uid) || {}).status === 'joined';
    const isManager = (t, uid) => joined(t, uid) && ['organiser', 'co-organiser'].includes(role(t, uid));
    return {
        member, role, joined, isManager,
        canManagePacking: isManager,
        canSuggest: (t, uid) => joined(t, uid),
        canAssign: (t, uid) => joined(t, uid),
        canEditPlan: (t, uid) => isManager(t, uid) || (joined(t, uid) && !!(t.settings || {}).membersCanEditPlan),
        canEditExpense: (t, uid, e) => isManager(t, uid) || (joined(t, uid) && e && (e.createdBy === uid || e.paidBy === uid)),
        canManagePeople: isManager,
        canChangeRole: (t, uid, target) => role(t, uid) === 'organiser' && joined(t, uid) && role(t, target) !== 'organiser',
        roleLabel: (r) => ({ organiser: 'Organiser', 'co-organiser': 'Co-organiser', member: 'Member' }[r] || '')
    };
})();
