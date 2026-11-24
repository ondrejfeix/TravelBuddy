/**
 * TravelBuddy – Trip overview (trip.html).
 * Cards: Departure, Packing, The plan (+ mini map), Budget, Activity, People, Journal.
 * Header: avatars, Invite (→ people.html#invite), notifications popover, and for
 * managers a "Trip menu" (Edit trip; Delete trip for the organiser).
 * All numbers come from TB.calc; permissions from TB.perm; data is written only via TB.store.update.
 * Uses: TB.shell.trip/pageHead, TB.ui (avatar, bar, money, dialog, confirm, toast, popover, menu), TB.map.svg.
 */
TB.page('trip', () => {
    const { esc, href, plural } = TB.util;

    // "2 h ago" computed against TB.store.now() (both are 'YYYY-MM-DDTHH:MM')
    function ago(at) {
        const t = (s) => { const [d, h = '00:00'] = String(s).split('T'); const [y, m, dd] = d.split('-').map(Number); const [hh, mm] = h.split(':').map(Number); return new Date(y, m - 1, dd, hh, mm).getTime(); };
        const mins = Math.max(0, Math.round((t(TB.store.now()) - t(at)) / 60000));
        if (mins < 1) return 'just now';
        if (mins < 60) return `${mins} min ago`;
        if (mins < 60 * 24 && at.slice(0, 10) === TB.util.today()) return `${Math.round(mins / 60)} h ago`;
        const days = TB.util.daysBetween(at.slice(0, 10), TB.util.today());
        if (days <= 1) return 'yesterday';
        return `${days} days ago`;
    }
    const first = (u) => (u ? u.name.split(' ')[0] : 'Someone');
    function actorHtml(a, uid) {
        const u = TB.store.user(a.userId);
        return `<strong>${a.userId === uid ? 'You' : esc(first(u))}</strong> ${esc(a.text)}`;
    }

    function editTrip(trip) {
        const f = TB.ui.form([
            { name: 'name', label: 'Trip name', value: trip.name, required: true },
            { name: 'destination', label: 'Destination', value: trip.destination },
            [{ name: 'dateFrom', label: 'From', type: 'date', value: trip.dateFrom, required: true }, { name: 'dateTo', label: 'To', type: 'date', value: trip.dateTo, required: true }],
            { name: 'flight', label: 'Flight / logistics note', type: 'textarea', value: (trip.logistics || {}).flight || '', placeholder: 'Flight, meeting point, anything everyone should know', hint: 'Shown on the Departure card.' }
        ]);
        const d = TB.ui.dialog({ title: 'Edit trip', body: f, actions: [{ label: 'Cancel', value: 'cancel' }, { label: 'Save', kind: 'primary', value: 'save' }] });
        d.onAction = (v, form) => {
            if (v !== 'save') return;
            if (!TB.ui.validate(form)) return false;
            const val = TB.ui.readForm(form);
            if (val.dateTo < val.dateFrom) {
                const el = form.querySelector('[name=dateTo]'); el.setAttribute('aria-invalid', 'true'); el.focus();
                if (!form.querySelector('.field-error')) el.parentNode.insertAdjacentHTML('beforeend', '<span class="field-error">The end date must not be before the start.</span>');
                return false;
            }
            if (!TB.perm.isManager(trip, TB.session.userId())) return;
            TB.store.update((s) => {
                const t = s.trips.find((x) => x.id === trip.id);
                t.name = val.name; t.destination = val.destination; t.dateFrom = val.dateFrom; t.dateTo = val.dateTo;
                t.logistics = Object.assign({}, t.logistics, { flight: val.flight });
            }, { trip: trip.id, activity: 'updated the trip details' });
            TB.ui.toast('Trip details saved');
        };
    }
    async function deleteTrip(trip) {
        if (TB.perm.role(trip, TB.session.userId()) !== 'organiser') return;
        const ok = await TB.ui.confirm(`"${trip.name}" and everything in it (packing, plan, budget) will be deleted for all members.`, { title: 'Delete this trip?', confirmLabel: 'Delete trip', danger: true });
        if (!ok) return;
        TB.store.update((s) => {
            s.trips = s.trips.filter((t) => t.id !== trip.id);
            s.invitations = (s.invitations || []).filter((i) => i.tripId !== trip.id);
        });
        location.href = 'home.html';
    }

    TB.shell.trip('overview', (main, ctx) => {
        const { trip, me, uid, isManager } = ctx;
        const U = TB.util, C = TB.calc;
        const state = C.tripState(trip);
        const stopsN = trip.days.reduce((a, d) => a + d.stops.length, 0);
        const joined = trip.members.filter((m) => m.status === 'joined');
        const invited = trip.members.filter((m) => m.status !== 'joined');
        const users = trip.members.map((m) => TB.store.user(m.userId)).filter(Boolean);
        const pk = trip.packing && trip.packing.items ? C.packing(trip, uid) : { total: 0, packed: 0, pct: 0, mine: 0, minePacked: 0, minePct: 0 };

        const sub = [U.dateRange(trip.dateFrom, trip.dateTo), plural(C.tripDays(trip), 'day', 'days'), trip.destination].filter(Boolean).map(esc).join(' · ');
        const actions = `${TB.ui.avatarStack(users, { max: 5, size: 38, ring: 'var(--color-ground)' })}
            ${isManager ? `<a class="btn" href="${href('people.html', { trip: trip.id })}#invite">${TB.icon('link', 18)}Invite</a>` : ''}
            <button type="button" class="btn btn-icon tr-bell" data-bell aria-label="Notifications" aria-haspopup="true" aria-expanded="false">${TB.icon('bell', 20)}${(trip.activity || []).length ? '<span class="tr-dot" aria-hidden="true"></span>' : ''}</button>
            ${isManager ? `<button type="button" class="btn btn-icon" data-trip-menu aria-label="Trip menu" aria-haspopup="true" aria-expanded="false">${TB.icon('more', 20)}</button>` : ''}`;

        // Departure
        let big;
        if (state === 'upcoming') {
            const n = C.daysToGo(trip);
            big = n === 0 ? '<span class="tr-big">Today</span>' : `<span class="tr-big">${n}</span><span class="tr-big-unit">${n === 1 ? 'day' : 'days'} to go</span>`;
        } else if (state === 'ongoing') {
            big = `<span class="tr-big-day">Day ${U.daysBetween(trip.dateFrom, U.today()) + 1} of ${C.tripDays(trip)}</span>`;
        } else big = '<span class="tr-big-day">Trip finished</span>';
        const flight = (trip.logistics || {}).flight;
        const departure = `<section class="card tr-departure" aria-labelledby="tr-h-dep"><p class="label" id="tr-h-dep">Departure</p>
            <div class="tr-bigrow">${big}</div>
            ${flight ? `<p class="tr-flight">${esc(flight)}</p>` : ''}
            <dl class="tr-counts"><div><dd class="num" data-v="joined">${joined.length}</dd><dt>joined</dt></div><div><dd class="num" data-v="invited">${invited.length}</dd><dt>invited</dt></div><div><dd class="num" data-v="stops">${stopsN}</dd><dt>${stopsN === 1 ? 'stop' : 'stops'} planned</dt></div></dl></section>`;

        // Packing
        const items = (trip.packing && trip.packing.items) || [];
        const mineLeft = items.filter((i) => C.canCheck(i, uid) && !(i.packedBy || []).includes(uid));
        const unassigned = items.filter((i) => !(i.assignees || []).length);
        const attn = [...mineLeft.slice(0, 3 - Math.min(unassigned.length, 1)).map((i) => ({ name: i.name, txt: 'yours · not packed', warn: false }))];
        unassigned.slice(0, 3 - attn.length).forEach((i) => attn.push({ name: i.name, txt: 'nobody assigned', warn: true }));
        const packing = `<section class="card tr-packing" aria-labelledby="tr-h-pack"><div class="card-head"><h2 id="tr-h-pack">Packing</h2><a class="card-link" href="${href('packing.html', { trip: trip.id })}">Open list ${TB.icon('chev', 16)}</a></div>
            <div class="tr-prog"><div class="tr-prog-row"><strong>Team</strong><span class="muted num">${pk.packed} of ${pk.total} packed · ${pk.pct} %</span></div>${TB.ui.bar(pk.pct, { label: `Team packed ${pk.pct} %` })}</div>
            <div class="tr-prog"><div class="tr-prog-row"><strong>Your items</strong><span class="muted num">${pk.minePacked} of ${pk.mine} packed</span></div>${TB.ui.bar(pk.minePct, { label: `Your items packed ${pk.minePct} %` })}</div>
            ${attn.length ? `<ul class="tr-attn" aria-label="Needs attention">${attn.map((a) => `<li><span>${esc(a.name)}</span><span class="${a.warn ? 'tr-warn' : 'muted'}">${a.txt}</span></li>`).join('')}</ul>` : '<p class="muted small tr-attn-none">Nothing needs your attention.</p>'}</section>`;

        // Plan
        const plan = `<section class="card tr-plan" aria-labelledby="tr-h-plan"><div class="card-head"><h2 id="tr-h-plan">The plan</h2><a class="card-link" href="${href('itinerary.html', { trip: trip.id })}">Open itinerary ${TB.icon('chev', 16)}</a></div>
            ${trip.days.length ? `<div class="tr-plan-body"><ul class="tr-days">${trip.days.map((d, i) => `<li style="--dc:${C.dayColor(i)}"><span class="tr-daybar" aria-hidden="true"></span><div class="tr-day-t"><span class="small muted">Day ${i + 1} · ${esc(U.date(d.date))}</span><strong>${esc(d.title || 'Untitled day')}</strong></div><span class="small muted tr-day-n">${plural(d.stops.length, 'stop', 'stops')}${C.dayKm(d) ? ` · ${C.dayKm(d)} km` : ''}</span></li>`).join('')}</ul>
            <div class="tr-map">${TB.map.svg(trip, { title: 'Map of the trip route' })}</div></div>`
            : `<div class="empty tr-empty"><strong>No days planned yet</strong><span>Add days and stops in the itinerary.</span></div>`}</section>`;

        // Budget
        const spent = C.spent(trip), planned = C.planned(trip);
        const bal = C.balances(trip)[uid] || 0;
        const last = trip.budget.expenses.map((e, i) => ({ e, i })).sort((a, b) => (b.e.date > a.e.date ? 1 : b.e.date < a.e.date ? -1 : b.i - a.i))[0];
        const payer = last && TB.store.user(last.e.paidBy);
        const bpct = planned ? Math.round((spent / planned) * 100) : 0;
        const budget = `<section class="card tr-budget" aria-labelledby="tr-h-bud"><div class="card-head"><h2 id="tr-h-bud">Budget</h2><a class="card-link" href="${href('budget.html', { trip: trip.id })}">Open budget ${TB.icon('chev', 16)}</a></div>
            <div class="tr-prog"><div class="tr-prog-row"><strong>Booked so far</strong><span class="muted num" data-v="spent">${esc(U.money(spent))} of ${esc(U.money(planned))} planned</span></div>${TB.ui.bar(bpct, { accent: true, label: `Spent ${bpct} % of planned` })}</div>
            <div class="tr-mini"><div class="card-sub"><p class="label">Your share</p><p class="tr-mini-n num" data-v="share">${esc(U.money(C.share(trip, uid)))}</p></div>
            <div class="card-sub"><p class="label">Your balance</p><p class="tr-mini-n" data-v="balance">${TB.ui.money(bal)}</p><p class="small muted">${bal > 0.004 ? 'others owe you' : bal < -0.004 ? 'you owe others' : 'all settled'}</p></div></div>
            ${last ? `<p class="small muted">Last: ${esc(last.e.title)}, ${esc(U.money(last.e.amount))} · paid by ${esc(first(payer))} · split between ${(last.e.splitBetween || []).length}</p>` : '<p class="small muted">No expenses yet.</p>'}</section>`;

        // Activity
        const act = (trip.activity || []).slice(0, 5);
        const activity = `<section class="card tr-activity" aria-labelledby="tr-h-act"><h2 id="tr-h-act">Activity</h2>
            ${act.length ? `<ul class="tr-act">${act.map((a) => `<li>${TB.ui.avatar(TB.store.user(a.userId), { size: 36 })}<div><p>${actorHtml(a, uid)}</p><p class="small muted">${esc(ago(a.at))}</p></div></li>`).join('')}</ul>` : '<p class="muted">Nothing has happened yet.</p>'}</section>`;

        // People
        const people = `<section class="card tr-people" aria-labelledby="tr-h-ppl"><div class="card-head"><h2 id="tr-h-ppl">People</h2><a class="card-link" href="${href('people.html', { trip: trip.id })}">Manage ${TB.icon('chev', 16)}</a></div>
            <ul class="tr-ppl">${trip.members.map((m) => { const u = TB.store.user(m.userId); return u ? `<li>${TB.ui.avatar(u, { size: 40 })}<div><strong>${esc(u.name)}</strong><span class="small muted">${m.status === 'joined' ? esc(TB.perm.roleLabel(m.role)) : 'Invited'}</span></div></li>` : ''; }).join('')}</ul></section>`;

        // Journal
        const journal = `<section class="card tr-journal" aria-labelledby="tr-h-jr"><h2 id="tr-h-jr">Journal</h2>
            ${state === 'upcoming'
                ? `<p class="muted">The journal opens on ${esc(U.date(trip.dateFrom, { weekday: false }))}. Each day will start with its plan, places and route – everyone adds a few lines and photos from the phone app.</p><span class="chip">Opens when the trip starts</span>`
                : `<p class="muted">Day by day, with the plan, places and everyone's notes and photos.</p><a class="btn" href="${href('journal.html', { trip: trip.id })}">Open journal</a>`}</section>`;

        main.innerHTML = TB.shell.pageHead({ eyebrow: 'Overview', title: trip.name, sub, actions })
            + `<div class="tr-grid">${departure}${plan}${packing}${budget}${activity}${people}${journal}</div>`;

        if (ctx.first) {
            TB.util.on(main, 'click', '[data-bell]', (e, b) => {
                const t = TB.store.trip(trip.id); const cur = TB.session.userId();
                const list = (t.activity || []).slice(0, 8);
                TB.ui.popover(b, `<div class="tr-pop"><p class="label">Recent activity</p>${list.length ? `<ul>${list.map((a) => `<li><p>${actorHtml(a, cur)}</p><p class="small muted">${esc(ago(a.at))}</p></li>`).join('')}</ul>` : '<p class="muted small">Nothing yet.</p>'}</div>`, { className: 'tr-popover' });
            });
            TB.util.on(main, 'click', '[data-trip-menu]', (e, b) => {
                const t = TB.store.trip(trip.id); const cur = TB.session.userId();
                const items = [{ label: 'Edit trip', icon: 'edit', onSelect: () => editTrip(TB.store.trip(t.id)) }];
                if (TB.perm.role(t, cur) === 'organiser') items.push({ label: 'Delete trip', icon: 'trash', danger: true, onSelect: () => deleteTrip(TB.store.trip(t.id)) });
                TB.ui.menu(b, items);
            });
        }
    });
});
