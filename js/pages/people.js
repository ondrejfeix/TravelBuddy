/**
 * TravelBuddy – People (people.html): invite link card (copy, new link, "members can edit the plan" switch),
 * Invite-people dialog (also opened by #invite in the URL), roles card, members table
 * (role select, status + resend/cancel invite, packing packed/assigned, balance, row menu:
 * remove from trip / make organiser), Leave trip.
 * Uses TB.perm (canManagePeople, canChangeRole), TB.calc (packedFor, balances), TB.ui, TB.store.update.
 */
TB.page('people', () => {
    const { esc } = TB.util;
    const C = TB.calc;
    const uname = (id) => (TB.store.user(id) || { name: 'Someone' }).name;
    const first = (id) => uname(id).split(' ')[0];
    const EMAIL = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;

    // remove a member from the trip: unassign from packing, drop pending invitations, keep expenses
    function removeMember(s, tripId, userId) {
        const t = s.trips.find((x) => x.id === tripId);
        t.members = t.members.filter((m) => m.userId !== userId);
        ((t.packing && t.packing.items) || []).forEach((i) => {
            i.assignees = (i.assignees || []).filter((u) => u !== userId);
            i.packedBy = (i.packedBy || []).filter((u) => u !== userId);
        });
        s.invitations = (s.invitations || []).filter((i) => !(i.tripId === tripId && i.toUserId === userId && i.status === 'pending'));
    }

    const joinUrl = (code) => new URL('home.html?join=' + encodeURIComponent(code), location.href).href;

    function inviteDialog(trip) {
        const uid = TB.session.userId();
        if (!TB.perm.canManagePeople(trip, uid)) return;
        const d = TB.ui.dialog({ title: 'Invite people', body: `<div class="field"><label for="pp-emails">Email addresses</label><textarea class="textarea" id="pp-emails" name="emails" rows="4" placeholder="anna@example.com, petr@example.com" required aria-required="true"></textarea><span class="hint">Separate several addresses with commas, spaces or new lines. No emails are sent in this test version: people with an account see the invitation on their Home page; everyone else needs the invite link, and when they sign up with that email the invitation is waiting for them.</span></div><p class="field-error" data-err hidden></p>`,
            actions: [{ label: 'Cancel', value: 'cancel' }, { label: 'Send invitations', kind: 'primary', value: 'send' }] });
        d.onAction = (v, form) => {
            if (v !== 'send') return;
            const ta = form.querySelector('[name=emails]'), err = form.querySelector('[data-err]');
            const list = [...new Set(ta.value.split(/[\s,;]+/).map((x) => x.trim().toLowerCase()).filter(Boolean))];
            const bad = list.filter((x) => !EMAIL.test(x));
            const fail = (msg) => { err.textContent = msg; err.hidden = false; ta.setAttribute('aria-invalid', 'true'); ta.focus(); return false; };
            if (!list.length) return fail('Enter at least one email address.');
            if (bad.length) return fail(`This does not look like an email: ${bad[0]}`);
            const t = TB.store.trip(trip.id);
            if (!TB.perm.canManagePeople(t, uid)) return;
            let sent = 0;
            TB.store.update((s) => {
                const tt = s.trips.find((x) => x.id === trip.id);
                list.forEach((email) => {
                    let u = s.users.find((x) => (x.email || '').toLowerCase() === email);
                    if (u && tt.members.some((m) => m.userId === u.id)) return;
                    if (!u) {   // no (visible) account: stand-in user, the backend links it when they sign up
                        u = s.users.find((x) => x.id === 'invite:' + email);
                        if (!u) { u = TB.model.pseudoUser('invite:' + email); s.users.push(u); }
                        if (tt.members.some((m) => m.userId === u.id)) return;
                    }
                    tt.members.push({ userId: u.id, role: 'member', status: 'invited', invitedAt: TB.util.today() });
                    s.invitations = s.invitations || [];
                    s.invitations.push({ id: TB.store.uid('inv'), tripId: trip.id, fromUserId: uid, toUserId: u.id, status: 'pending', at: TB.util.today() });
                    sent++;
                });
            }, { trip: trip.id, activity: 'invited people to the trip' });
            TB.ui.toast(sent ? `Invitation sent to ${TB.util.plural(sent, 'person', 'people')}` : 'Everyone on that list is already in the trip');
        };
    }

    TB.shell.trip('people', (main, ctx) => {
        const { trip, uid, role, isManager } = ctx;
        const joined = trip.members.filter((m) => m.status === 'joined');
        const invited = trip.members.filter((m) => m.status !== 'joined');
        const bal = C.balances(trip);
        const S = trip.settings || {};
        const link = joinUrl(S.inviteCode || '');
        const canRole = (target) => TB.perm.canChangeRole(trip, uid, target);

        const rows = trip.members.map((m) => {
            const u = TB.store.user(m.userId); if (!u) return '';
            const pk = trip.packing && trip.packing.items ? C.packedFor(trip, m.userId) : { assigned: 0, packed: 0 };
            const b = bal[m.userId] || 0;
            const roleCell = m.role === 'organiser' ? '<span class="chip chip-primary pp-org">Organiser</span>'
                : canRole(m.userId) ? `<select class="select pp-role" data-role="${esc(m.userId)}" aria-label="Role of ${esc(u.name)}"><option value="co-organiser"${m.role === 'co-organiser' ? ' selected' : ''}>Co-organiser</option><option value="member"${m.role === 'member' ? ' selected' : ''}>Member</option></select>`
                : `<span>${esc(TB.perm.roleLabel(m.role))}</span>`;
            const inv = (trip.members.length && m.status !== 'joined');
            const statusCell = !inv ? `<span class="pp-joined">${TB.icon('check', 16)}Joined</span>`
                : `<span class="chip">Invited · ${esc(TB.util.date(m.invitedAt || TB.util.today(), { weekday: false }))}</span>${isManager ? `<span class="pp-inv-actions"><button type="button" class="link-btn small" data-resend="${esc(m.userId)}">Resend</button><button type="button" class="link-btn small" data-cancel-invite="${esc(m.userId)}">Cancel invite</button></span>` : ''}`;
            const items = [];
            if (isManager && m.role !== 'organiser' && m.userId !== uid) items.push('remove');
            if (role === 'organiser' && m.status === 'joined' && m.userId !== uid) items.push('organiser');
            return `<tr data-member="${esc(m.userId)}"><td><span class="pp-person">${TB.ui.avatar(u, { size: 40 })}<strong>${esc(u.name)}</strong>${m.userId === uid ? ' <span class="small muted">(you)</span>' : ''}</span></td><td>${roleCell}</td><td>${statusCell}</td><td class="right num">${pk.packed} / ${pk.assigned}</td><td class="right">${TB.ui.money(b)}</td>
                <td class="right">${items.length ? `<button type="button" class="btn btn-icon btn-sm btn-ghost" data-row-menu="${esc(m.userId)}" aria-label="Actions for ${esc(u.name)}" aria-haspopup="true">${TB.icon('more', 18)}</button>` : ''}</td></tr>`;
        }).join('');
        const names = invited.map((m) => first(m.userId));
        const note = invited.length ? `<p class="small muted pp-note">${esc(names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0])} ${names.length > 1 ? 'have' : 'has'} not joined yet, but ${names.length > 1 ? 'their share is' : 'their share is'} already counted.</p>` : '';

        main.innerHTML = TB.shell.pageHead({ eyebrow: 'Trip', title: 'People', sub: `${TB.util.plural(trip.members.length, 'person', 'people')} · ${joined.length} joined, ${invited.length} invited`,
            actions: isManager ? `<button type="button" class="btn" data-copy>${TB.icon('link', 18)}Copy invite link</button><button type="button" class="btn btn-primary" data-invite>${TB.icon('plus', 18)}Invite people</button>` : '' })
            + `<div class="pp-top">
            <section class="card pp-invite" aria-labelledby="pp-h-inv"><h2 id="pp-h-inv">Invite link</h2>
                <div class="field"><label for="pp-link">Link to join ${esc(trip.name)}</label><div class="pp-linkrow"><input class="input" id="pp-link" readonly value="${esc(link)}"><button type="button" class="btn" data-copy>${TB.icon('copy', 18)}Copy</button></div>
                <span class="small muted">Anyone with the link can join until ${esc(TB.util.date(S.inviteValidUntil || trip.dateFrom, { weekday: false }))}.${isManager ? ' <button type="button" class="link-btn" data-newlink>New link</button>' : ''}</span></div>
                <hr class="divider"><label class="switch pp-switch"><input type="checkbox" data-edit-plan role="switch"${S.membersCanEditPlan ? ' checked' : ''}${isManager ? '' : ' disabled'}><span><strong>Members can edit the plan</strong><span class="small muted pp-sw-sub">Everyone can add stops, items and expenses.${isManager ? '' : ' Only organisers can change this.'}</span></span></label></section>
            <section class="card pp-roles" aria-labelledby="pp-h-roles"><h2 id="pp-h-roles">Roles</h2>
                <div><strong>Organiser</strong><p class="muted">Owns the trip: manages people, roles, invite link and can delete the trip.</p></div>
                <div><strong>Co-organiser</strong><p class="muted">Helps run the trip: edits everything and invites people, but cannot delete it.</p></div>
                <div><strong>Member</strong><p class="muted">Takes part: ticks off own items, adds expenses and journal entries.</p></div></section></div>
            <section class="card card-flush pp-members" aria-labelledby="pp-h-mem"><div class="pp-mem-head"><h2 id="pp-h-mem">Members · ${trip.members.length}</h2></div>
                <div class="table-wrap"><table class="table pp-table"><thead><tr><th>Person</th><th>Role</th><th>Status</th><th class="right">Packing</th><th class="right">Balance</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody>${rows}</tbody></table></div>${note}</section>
            ${role !== 'organiser' ? `<div><button type="button" class="btn btn-danger" data-leave>Leave trip</button></div>` : ''}`;

        if (ctx.first) {
            const cur = () => TB.store.trip(TB.session.tripId());
            const me = () => TB.session.userId();
            const copy = () => { const t = cur(); TB.ui.copy(joinUrl(t.settings.inviteCode)).then(() => TB.ui.toast('Invite link copied'), () => TB.ui.toast('Invite link copied')); };
            TB.util.on(main, 'click', '[data-copy]', copy);
            TB.util.on(main, 'click', '[data-invite]', () => inviteDialog(cur()));
            TB.util.on(main, 'click', '[data-newlink]', () => {
                const t = cur(); if (!TB.perm.canManagePeople(t, me())) return;
                const prefix = String(t.settings.inviteCode || 'trip').split('-')[0];
                const code = prefix + '-' + Math.random().toString(36).slice(2, 6);
                TB.store.update((s) => { s.trips.find((x) => x.id === t.id).settings.inviteCode = code; }, { trip: t.id, activity: 'created a new invite link' });
                TB.ui.toast('New invite link created – the old one no longer works');
            });
            TB.util.on(main, 'change', '[data-edit-plan]', (e, el) => {
                const t = cur(); if (!TB.perm.canManagePeople(t, me())) { el.checked = !el.checked; return; }
                const on = el.checked;
                TB.store.update((s) => { s.trips.find((x) => x.id === t.id).settings.membersCanEditPlan = on; }, { trip: t.id, activity: on ? 'allowed members to edit the plan' : 'turned off member plan editing' });
                const nb = main.querySelector('[data-edit-plan]'); if (nb) nb.focus();
            });
            TB.util.on(main, 'change', '[data-role]', (e, el) => {
                const t = cur(); const target = el.dataset.role;
                if (!TB.perm.canChangeRole(t, me(), target)) return;
                const r = el.value;
                TB.store.update((s) => { s.trips.find((x) => x.id === t.id).members.find((m) => m.userId === target).role = r; }, { trip: t.id, activity: `made ${first(target)} ${TB.perm.roleLabel(r).toLowerCase()}` });
                TB.ui.toast(`${first(target)} is now ${TB.perm.roleLabel(r).toLowerCase()}`);
            });
            TB.util.on(main, 'click', '[data-resend]', (e, b) => { if (TB.perm.canManagePeople(cur(), me())) TB.ui.toast('The invitation is waiting on their Home page'); });
            TB.util.on(main, 'click', '[data-cancel-invite]', (e, b) => {
                const t = cur(); const target = b.dataset.cancelInvite; if (!TB.perm.canManagePeople(t, me())) return;
                TB.store.update((s) => removeMember(s, t.id, target), { trip: t.id, activity: `cancelled the invitation of ${first(target)}`, undo: true });
                TB.ui.toast('Invitation cancelled', { undo: () => TB.store.undo() });
            });
            TB.util.on(main, 'click', '[data-row-menu]', (e, b) => {
                const t = cur(); const target = b.dataset.rowMenu; const m = TB.perm.member(t, target); if (!m) return;
                const items = [];
                if (role === 'organiser' && m.status === 'joined' && target !== me()) items.push({ label: 'Make organiser', icon: 'star', onSelect: async () => {
                    const t2 = cur(); if (TB.perm.role(t2, me()) !== 'organiser') return;
                    if (!(await TB.ui.confirm(`${uname(target)} becomes the organiser. You stay on the trip as co-organiser.`, { title: 'Make organiser?', confirmLabel: 'Make organiser' }))) return;
                    TB.store.update((s) => { const mm = s.trips.find((x) => x.id === t2.id).members; mm.find((x) => x.userId === target).role = 'organiser'; mm.find((x) => x.userId === me()).role = 'co-organiser'; }, { trip: t2.id, activity: `made ${first(target)} the organiser` });
                    TB.ui.toast(`${first(target)} is now the organiser`);
                } });
                if (TB.perm.isManager(t, me()) && m.role !== 'organiser' && target !== me()) items.push({ label: 'Remove from trip', icon: 'trash', danger: true, onSelect: async () => {
                    const t2 = cur(); if (!TB.perm.canManagePeople(t2, me())) return;
                    if (!(await TB.ui.confirm(`${uname(target)} is removed from the trip and from their packing items. Their expenses stay in the budget.`, { title: 'Remove from trip?', confirmLabel: 'Remove', danger: true }))) return;
                    TB.store.update((s) => removeMember(s, t2.id, target), { trip: t2.id, activity: `removed ${first(target)} from the trip`, undo: true });
                    TB.ui.toast(`${first(target)} removed`, { undo: () => TB.store.undo() });
                } });
                if (items.length) TB.ui.menu(b, items);
            });
            TB.util.on(main, 'click', '[data-leave]', async () => {
                const t = cur(); if (TB.perm.role(t, me()) === 'organiser') return;
                if (!(await TB.ui.confirm(`You leave "${t.name}". Your expenses stay in the budget.`, { title: 'Leave this trip?', confirmLabel: 'Leave trip', danger: true }))) return;
                const who = me();
                TB.store.update((s) => { removeMember(s, t.id, who); const tt = s.trips.find((x) => x.id === t.id); tt.activity = tt.activity || []; tt.activity.unshift({ id: TB.store.uid('a'), at: TB.store.now(), userId: who, text: 'left the trip' }); });
                location.href = 'home.html';
            });
            if (location.hash === '#invite' && isManager) setTimeout(() => inviteDialog(cur()), 0);
        }
    });
});
