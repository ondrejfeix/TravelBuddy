/**
 * TravelBuddy – Home (home.html), built with TB.shell.home('trips', …).
 * Two states, decided from the data on every render:
 *   FIRST VISIT (user is a joined member of no trip): welcome, "Plan a new trip" form, invitations,
 *      "Got an invite link?", sample trip, steps, Getting started checklist, templates,
 *      "Inside every trip", phone-app note, empty "Your trips", FAQ.
 *   WITH TRIPS: "Welcome back", Plan a new trip (dialog), Upcoming cards (nearest one big, with
 *      TB.map.svg), Invitations, Past trips.
 * Demo mode only (TB.session.isDemo): sample-trip card / "Explore the sample trip". Real accounts start
 * empty: "Plan your first trip" + "Got an invite link?".
 * Join by link or code (box or ?join=CODE in the URL): TB.backend.joinByCode, then TB.store.reload().
 * Creating a trip builds the full data-model shape (see js/data/seed.js header) and opens it.
 * Uses: TB.shell.home, TB.store.update/uid, TB.session, TB.perm, TB.calc (packing, balances, tripState,
 *       daysToGo), TB.ui (avatar, avatarStack, bar, money, dialog, toast), TB.map.svg, TB.seed.templates /
 *       activityItems, TB.util.
 * Form drafts are kept in `draft` (outside render) so they survive re-renders.
 */
TB.page('home', () => {
    const { esc, qs, qsa, on, href, plural } = TB.util;
    const ACTS = [['city', 'City'], ['beach', 'Beach'], ['hiking', 'Hiking'], ['skiing', 'Skiing'], ['camping', 'Camping'], ['road', 'Road trip']];
    const CATS = ['Documents & money', 'Clothing & footwear', 'Toiletries & first aid', 'Electronics', 'Other'];
    const ITEM_CAT = {
        'Driving licence': 0,
        'Walking shoes': 1, 'Swimwear': 1, 'Hiking boots': 1, 'Rain jacket': 1, 'Thermal layers': 1, 'Gloves': 1, 'Sunglasses': 1, 'Helmet': 1,
        'Sunscreen': 2, 'First-aid kit': 2,
        'Power bank': 3, 'Travel adapter': 3, 'Phone mount': 3, 'Car charger': 3, 'Headlamp': 3, 'Head torch': 3
    };
    const FAQ = [
        ['Do my friends need an account?', 'They open your invite link and join the trip. If they are new to TravelBuddy, they create an account first – it takes a minute.'],
        ['Does it work without signal?', 'The phone app keeps the whole trip on the phone. New expenses and journal entries sync when you are back online.'],
        ['How do we split costs?', 'Note who paid and who it was for. Everyone gets a trip account, and TravelBuddy shows the fewest payments that settle everything.'],
        ['Can I change the plan later?', 'Yes. Everything you set up now – dates, places, packing list – can be changed at any time.']
    ];

    let draft = { name: '', dest: '', from: '', to: '', acts: [] };
    let formErrors = {};
    let linkError = '';
    let linkDraft = '';
    let joining = false;
    let skipRead = false;   // true when draft was just set programmatically (template)

    /* ---------- data helpers ---------- */
    const joinedTrips = (uid) => TB.store.state.trips.filter((t) => TB.perm.joined(t, uid));
    const pendingInvs = (uid) => TB.store.state.invitations.filter((i) => i.toUserId === uid && i.status === 'pending' && TB.store.trip(i.tripId));
    const joinedCount = (t) => t.members.length;
    const packingOf = (t, uid) => (t.packing ? TB.calc.packing(t, uid) : { total: 0, packed: 0, pct: 0, mine: 0, minePacked: 0, minePct: 0 });
    const nextMonth = () => { const [y, m, d] = TB.util.today().split('-').map(Number); const dt = new Date(y, m, d); return TB.util.addDays(`${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`, 0); };
    const monthYear = (iso) => { const [y, m] = iso.split('-').map(Number); return `${TB.util.MO[m - 1]} ${y}`; };
    const goTrip = (id) => { location.href = href('trip.html', { trip: id }); };

    /* ---------- actions ---------- */
    function joinTrip(tripId, uid, { toast } = {}) {
        TB.store.update((s) => {
            const t = s.trips.find((x) => x.id === tripId);
            if (!t) return;
            const m = t.members.find((x) => x.userId === uid);
            if (m) m.status = 'joined'; else t.members.push({ userId: uid, role: 'member', status: 'joined' });
            s.invitations.forEach((i) => { if (i.tripId === tripId && i.toUserId === uid && i.status === 'pending') i.status = 'accepted'; });
        }, { trip: tripId, activity: 'joined the trip' });
        if (toast) { TB.ui.toast(toast); setTimeout(() => goTrip(tripId), 900); } else goTrip(tripId);
    }
    function declineInv(invId, uid) {
        const inv = TB.store.state.invitations.find((i) => i.id === invId);
        if (!inv) return;
        TB.store.update((s) => {
            const i = s.invitations.find((x) => x.id === invId);
            i.status = 'declined';
            const t = s.trips.find((x) => x.id === i.tripId);
            if (t) t.members = t.members.filter((m) => !(m.userId === uid && m.status === 'invited'));
        });
        TB.ui.toast('Invitation declined');
    }
    // a full link (…home.html?join=CODE), the old travelbuddy.app/join/CODE form, or a bare code
    function extractCode(raw) {
        const text = String(raw || '').trim();
        if (!text) return '';
        let m = text.match(/[?&]join=([^&#\s]+)/i);
        if (m) return decodeURIComponent(m[1]);
        m = text.match(/\/join\/([^/?#\s]+)/i);
        if (m) return decodeURIComponent(m[1]);
        return text.replace(/[?#].*$/, '').replace(/\/+$/, '').split('/').pop();
    }
    // returns an error message, or '' (and navigates to the trip) on success
    async function joinByCode(raw, uid) {
        const code = extractCode(raw);
        if (!code) return 'Paste an invite link or code first.';
        let r;
        try { r = await TB.backend.joinByCode(code); } catch (e) { r = { error: (e && e.message) || 'Could not join the trip. Try again.' }; }
        if (r.error === 'not_found') return 'We could not find a trip for this link or code. Check it and try again.';
        if (r.error === 'expired') return 'This invite link has expired. Ask the organiser for a new one.';
        if (r.error || !r.tripId) return r.error || 'Could not join the trip. Try again.';
        const before = TB.store.trip(r.tripId);
        const wasJoined = !!(before && TB.perm.joined(before, uid));
        await TB.store.saved();
        await TB.store.reload();
        if (!wasJoined && TB.store.trip(r.tripId)) TB.store.update(() => {}, { trip: r.tripId, activity: 'joined the trip' });
        goTrip(r.tripId);
        return '';
    }
    async function runJoin(raw) {
        if (joining) return;
        joining = true; linkDraft = raw; linkError = '';
        TB.store.update(() => {});
        const err = await joinByCode(raw, TB.session.userId());
        if (err) {
            joining = false; linkError = err;
            TB.store.update(() => {});
            const el = qs('#hm-code'); if (el) el.focus();
            if (!qs('#hm-code')) TB.ui.toast(err);
        }
    }
    async function exploreSample(uid) {
        if (!TB.session.isDemo) return;
        const known = TB.store.trip('t-lisbon');
        if (known && TB.perm.joined(known, uid)) { goTrip(known.id); return; }
        const seedTrip = TB.seed.state().trips.find((t) => t.id === 't-lisbon');
        const r = seedTrip ? await TB.backend.joinByCode(seedTrip.settings.inviteCode) : { error: 'not_found' };
        if (!r.tripId) { TB.ui.toast('The sample trip is not available'); return; }
        await TB.store.saved();
        await TB.store.reload();
        TB.store.update(() => {}, { trip: r.tripId, activity: 'joined the trip' });
        TB.ui.toast('You joined the sample trip');
        setTimeout(() => goTrip(r.tripId), 900);
    }

    function validateTrip(v) {
        const e = {};
        if (!v.name) e.name = 'Give your trip a name.';
        if (!v.dest) e.dest = 'Where are you going?';
        if (!v.from) e.from = 'Pick a start date.';
        if (!v.to) e.to = 'Pick an end date.';
        if (v.from && v.to && v.to < v.from) e.to = 'The end date must not be before the start date.';
        else if (v.from && v.to && TB.util.daysBetween(v.from, v.to) > 90) e.to = 'Trips can be at most 90 days long.';
        return e;
    }
    function createTrip(v, uid) {
        const id = TB.store.uid('t');
        const cats = CATS.map((name) => ({ id: TB.store.uid('c'), name }));
        const names = [];
        v.acts.forEach((a) => (TB.seed.activityItems[a] || []).forEach((n) => { if (!names.includes(n)) names.push(n); }));
        const items = names.map((name) => ({ id: TB.store.uid('it'), categoryId: cats[ITEM_CAT[name] != null ? ITEM_CAT[name] : 4].id, name, description: '', assignees: [], packedBy: [] }));
        const n = TB.util.daysBetween(v.from, v.to) + 1;
        const days = Array.from({ length: n }, (_, i) => ({ id: TB.store.uid('d'), date: TB.util.addDays(v.from, i), title: `Day ${i + 1}`, description: '', stops: [] }));
        const trip = {
            id, name: v.name, destination: v.dest, dateFrom: v.from, dateTo: v.to, activities: v.acts.slice(), createdBy: uid,
            members: [{ userId: uid, role: 'organiser', status: 'joined' }],
            settings: { membersCanEditPlan: true, inviteCode: Math.random().toString(36).slice(2, 5) + '-' + Math.random().toString(36).slice(2, 6).padEnd(4, 'x'), inviteValidUntil: v.from },
            packing: { categories: cats, items, suggestions: [] },
            places: [], days,
            budget: { currency: 'EUR', planned: {}, expenses: [], settlements: [] },
            journal: { templateId: null, import: null, pages: [], entries: [], photos: [], highlights: {} },
            planChange: null, activity: []
        };
        TB.store.update((s) => { s.trips.push(trip); }, { trip: id, activity: 'created the trip' });
        goTrip(id);
    }

    /* ---------- markup ---------- */
    function fieldErr(k, id) { return formErrors[k] ? `<span class="field-error" id="${id}-err" role="alert">${esc(formErrors[k])}</span>` : ''; }
    function createForm(p) {   // p = id prefix (inline vs dialog)
        const a = (k, id) => (formErrors[k] ? ` aria-invalid="true" aria-describedby="${id}-err"` : '');
        return `<div class="hm-form" data-create>
            <div class="field"><label for="${p}-name">Trip name</label><input class="input" id="${p}-name" data-f="name" placeholder="e.g. Portugal with friends" value="${esc(draft.name)}" required${a('name', p + '-name')}>${fieldErr('name', p + '-name')}</div>
            <div class="hm-dates">
                <div class="field"><label for="${p}-dest">Where to?</label><input class="input" id="${p}-dest" data-f="dest" placeholder="City, region or country" value="${esc(draft.dest)}" required${a('dest', p + '-dest')}>${fieldErr('dest', p + '-dest')}</div>
                <div class="field"><label for="${p}-from">From</label><input class="input" type="date" id="${p}-from" data-f="from" value="${esc(draft.from)}" required${a('from', p + '-from')}>${fieldErr('from', p + '-from')}</div>
                <div class="field"><label for="${p}-to">To</label><input class="input" type="date" id="${p}-to" data-f="to" value="${esc(draft.to)}" required${a('to', p + '-to')}>${fieldErr('to', p + '-to')}</div>
            </div>
            <div class="field" role="group" aria-labelledby="${p}-acts"><span id="${p}-acts"><strong>What will you do?</strong> <span class="muted" style="font-weight:400">– we'll suggest a packing list</span></span>
                <div class="hm-chips">${ACTS.map(([id, label]) => `<button type="button" class="chip" data-act="${id}" aria-pressed="${draft.acts.includes(id)}">${label}</button>`).join('')}</div></div>
        </div>`;
    }
    function readDraft(scope) {
        const c = qs('[data-create]', scope);
        if (!c) return;
        qsa('[data-f]', c).forEach((el) => { draft[{ name: 'name', dest: 'dest', from: 'from', to: 'to' }[el.dataset.f]] = el.value.trim(); });
        draft.acts = qsa('[data-act][aria-pressed="true"]', c).map((b) => b.dataset.act);
    }
    function submitCreate(scope, uid) {
        readDraft(scope);
        formErrors = validateTrip(draft);
        if (Object.keys(formErrors).length) return false;
        createTrip(draft, uid);
        return true;
    }
    function invCard(inv, { compact }) {
        const t = TB.store.trip(inv.tripId), from = TB.store.user(inv.fromUserId);
        if (!t) return '';
        const name = from ? from.name.split(' ')[0] : 'Someone';
        const btns = `<button type="button" class="btn btn-primary" data-join-inv="${esc(inv.id)}">${compact ? 'Join trip' : 'Join'}</button><button type="button" class="btn" data-decline-inv="${esc(inv.id)}">Not now</button>`;
        if (compact) return `<article class="card hm-inv" aria-label="Invitation to ${esc(t.name)}"><p class="label">Invitation</p>
            <div class="hm-inv-who">${TB.ui.avatar(from, { size: 40 })}<p><span>${esc(name)}</span> invited you to<br><strong class="hm-inv-trip">${esc(t.name)}</strong></p></div>
            <p class="small muted">${esc(TB.util.dateRange(t.dateFrom, t.dateTo))} · ${esc(plural(joinedCount(t), 'person', 'people'))} so far</p>
            <div class="row" style="gap:10px">${btns}</div></article>`;
        return `<article class="card hm-inv-row" aria-label="Invitation to ${esc(t.name)}">${TB.ui.avatar(from, { size: 44 })}<p class="hm-inv-text"><strong>${esc(name)}</strong> invited you to<br><strong class="hm-inv-trip">${esc(t.name)} (${esc(monthYear(t.dateFrom))})</strong></p><div class="row" style="gap:10px">${btns}</div></article>`;
    }
    function invSection(list, compact) {
        return `<div id="invitations" class="hm-invs">${list.length ? list.map((i) => invCard(i, { compact })).join('') : (compact ? '' : '<div class="note">No pending invitations.</div>')}</div>`;
    }

    /* first visit */
    function checklist(uid) {
        const mine = joinedTrips(uid);
        const items = [
            ['Create your first trip', 'Name, place and dates.', mine.length > 0],
            ['Invite your group', 'Send the link to your friends.', mine.some((t) => t.members.length > 1)],
            ['Split the packing list', 'Assign the shared items.', mine.some((t) => t.packing && t.packing.items.some((i) => (i.assignees || []).length))],
            ['Plan the first day', 'Add a few places to visit.', mine.some((t) => t.days[0] && t.days[0].stops.length)],
            ['Get the phone app', 'For the trip itself – works offline.', false]
        ];
        const done = items.filter((i) => i[2]).length;
        return `<section class="card hm-start" aria-labelledby="hm-gs"><div class="card-head"><div><h2 id="hm-gs">Getting started</h2><p class="muted small">Five steps to a trip your whole group can use.</p></div><span class="small"><strong>${done} of 5 done</strong></span></div>
            ${TB.ui.bar(done * 20, { label: `${done} of 5 steps done` })}
            <ol class="hm-checks">${items.map(([t, s, ok], i) => `<li class="${ok ? 'done' : ''}"><span class="hm-num" aria-hidden="true">${ok ? '✓' : i + 1}</span><span><strong>${t}</strong><span class="small muted">${s}</span></span><span class="sr-only">${ok ? '(done)' : '(not done yet)'}</span></li>`).join('')}</ol></section>`;
    }
    function codeCard() {
        return `<section class="card hm-code"><h2>Got an invite link?</h2><form data-code-form novalidate><div class="field"><label for="hm-code" class="muted" style="font-weight:400">Paste the link or code to join a friend's trip</label><input class="input" id="hm-code" placeholder="Invite link or code" value="${esc(linkDraft)}"${linkError ? ' aria-invalid="true" aria-describedby="hm-code-err"' : ''}>${linkError ? `<span class="field-error" id="hm-code-err" role="alert">${esc(linkError)}</span>` : ''}</div><button type="submit" class="btn" style="align-self:flex-start"${joining ? ' disabled' : ''}>${joining ? 'Joining…' : 'Join'}</button></form></section>`;
    }
    function sampleCard() {
        if (!TB.session.isDemo) return '';
        return `<section class="card card-flush hm-sample"><div class="hm-sample-art" aria-hidden="true"><svg viewBox="0 0 300 100" preserveAspectRatio="none" width="100%" height="100%"><rect width="300" height="100" fill="var(--color-map-land)"/><path d="M0 84 C60 72 120 90 190 78 C240 70 270 76 300 70 L300 100 L0 100Z" fill="var(--color-map-water)"/><path d="M40 40 L90 16 L190 40" fill="none" stroke="var(--color-day-3)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M70 74 L110 78 L170 56 L205 40" fill="none" stroke="var(--color-day-2)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M190 40 L215 50 L240 22" fill="none" stroke="var(--color-day-1)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
                    <div class="hm-sample-b"><h2>Not sure where to start?</h2><p class="small muted">Look around a finished sample trip – 4 days in Lisbon with 10 friends.</p><button type="button" class="btn btn-sm" data-sample>${TB.icon('compass', 16)}Explore the sample trip</button></div></section>`;
    }
    function firstVisit(me) {
        const invs = pendingInvs(me.id);
        const tpl = TB.seed.templates.map((t) => `<article class="card hm-tpl" style="--c:${esc(t.color)}"><h3>${esc(t.name)}</h3><p class="small"><strong>${plural(t.days, 'day', 'days')} · ${plural(t.items.length, 'item', 'items')}</strong></p><p class="small muted">${esc(t.items.slice(0, 4).join(', ').toLowerCase().replace(/^./, (c) => c.toUpperCase()))}…</p><button type="button" class="btn btn-sm" data-tpl="${esc(t.id)}">Use template</button></article>`).join('');
        const inside = [['bag', 'Packing list', 'Who brings what, ✓ when packed, your own list in one tap.'], ['map', 'Itinerary & map', 'Each day on the map in its own colour, with times and bookings.'], ['coin', 'Budget', "Shared costs, everyone's trip account, the fewest payments to settle up."], ['book', 'Journal', 'Days and places filled in from the plan – add words and photos.']];
        return `<header class="hm-head"><div><h1>Welcome, ${esc(me.name.split(' ')[0])}</h1><p class="muted hm-lead">Plan your first trip, or join one with an invite link.</p></div></header>
        <div class="hm-top">
            <section class="card hm-create" id="plan" aria-labelledby="hm-plan"><h2 id="hm-plan">Plan your first trip</h2><p class="small muted">Just the basics – you can change everything later.</p>
                <form data-create-form novalidate>${createForm('hm')}<div class="hm-foot"><span class="small muted">Next: invite your friends with a link.</span><button type="submit" class="btn btn-primary">Create trip</button></div></form></section>
            <div class="hm-side">
                ${invSection(invs, true)}
                ${codeCard()}
                ${sampleCard()}
            </div>
        </div>
        <div class="hm-steps">${[['cal', 'Step 1', 'Create the trip', "Name, place and dates. Pick what you'll do."], ['mail', 'Step 2', 'Invite your group', 'Send one link. Friends join in a tap.'], ['pin', 'Step 3', 'Plan it together', 'Split the packing list, plan the days on a map, share costs.']].map(([i, a, b, c]) => `<div class="hm-step"><span class="hm-ico">${TB.icon(i, 20)}</span><div><p class="label" style="color:var(--color-primary)">${a}</p><strong>${b}</strong><p class="small muted">${c}</p></div></div>`).join('')}</div>
        ${checklist(me.id)}
        <section aria-labelledby="hm-tpl"><h2 id="hm-tpl" class="hm-h2">Start from a template</h2><p class="muted small">A ready packing list and a day structure – change anything once it's yours.</p><div class="hm-grid4">${tpl}</div></section>
        <section aria-labelledby="hm-in"><div class="card-head"><div><h2 id="hm-in" class="hm-h2">Inside every trip</h2><p class="muted small">Everything your group plans lives in one place.</p></div>${TB.session.isDemo ? '<button type="button" class="link-btn small" data-sample>See it in the sample trip</button>' : ''}</div>
            <div class="hm-grid4">${inside.map(([i, t, d]) => `<article class="card hm-in"><span class="hm-ico">${TB.icon(i, 20)}</span><h3>${t}</h3><p class="small muted">${d}</p></article>`).join('')}</div></section>
        <section class="card card-tight hm-phone"><span class="hm-ico">${TB.icon('phone', 20)}</span><div class="hm-phone-t"><strong>On the trip, use the phone app</strong><p class="small muted">Today's plan and the map work offline. Note expenses and write the journal on the way.</p></div><span class="chip">Coming soon</span></section>
        <section aria-labelledby="hm-yt"><h2 id="hm-yt" class="hm-h2">Your trips</h2><div class="empty" style="margin-top:12px"><span aria-hidden="true">${TB.icon('bag', 22)}</span><strong>No trips yet</strong><span class="small">Trips you create or join will show up here – upcoming first, then past trips with their journals.</span></div></section>
        <section aria-labelledby="hm-faq"><h2 id="hm-faq" class="hm-h2">Questions</h2><div class="card card-flush hm-faq">${FAQ.map(([q, a], i) => `<details${i === 0 ? ' open' : ''}><summary>${esc(q)}</summary><p class="muted">${esc(a)}</p></details>`).join('')}</div></section>`;
    }

    /* with trips */
    function bigCard(t, uid) {
        const p = packingOf(t, uid), bal = TB.calc.balances(t)[uid] || 0;
        const days = TB.calc.daysToGo(t), state = TB.calc.tripState(t);
        const chip = state === 'ongoing' ? 'Happening now' : days === 0 ? 'Starts today' : `${plural(days, 'day', 'days')} to go`;
        const people = t.members.map((m) => TB.store.user(m.userId)).filter(Boolean);
        const map = t.places.length ? TB.map.svg(t, { title: 'Map of ' + t.name }).replace('xMidYMid meet', 'xMidYMid slice') : '';
        return `<article class="card hm-big" aria-label="${esc(t.name)}"><div class="hm-map">${map}</div>
            <div class="hm-big-b"><div class="hm-big-top"><h3>${esc(t.name)}</h3><span class="chip chip-primary">${esc(chip)}</span></div>
            <p class="muted">${esc(TB.util.dateRange(t.dateFrom, t.dateTo))} · ${plural(TB.calc.tripDays(t), 'day', 'days')}</p>
            <div class="hm-people">${TB.ui.avatarStack(people, { max: 8, size: 32 })}<span class="small muted"><strong>${plural(people.length, 'person', 'people')}</strong></span></div>
            <div class="hm-stats"><div><p class="label">Packing</p><p class="hm-stat">${p.pct} %</p>${TB.ui.bar(p.pct, { label: `Packing ${p.pct} %` })}</div>
            <div><p class="label">Your items</p><p class="hm-stat">${p.minePacked} / ${p.mine}</p>${TB.ui.bar(p.minePct, { label: `Your items ${p.minePct} %` })}</div>
            <div><p class="label">Your balance</p><p class="hm-stat">${TB.ui.money(bal)}</p><p class="small muted">${bal > 0.004 ? 'You are owed' : bal < -0.004 ? 'You owe' : 'All settled'}</p></div></div>
            <a class="btn btn-primary hm-open" href="${href('trip.html', { trip: t.id })}">Open trip ${TB.icon('arrow', 18)}</a></div></article>`;
    }
    function smallCard(t, uid) {
        const p = packingOf(t, uid);
        const people = t.members.map((m) => TB.store.user(m.userId)).filter(Boolean);
        const early = !t.days.length && p.pct < 25;
        const days = TB.calc.daysToGo(t);
        const chip = TB.calc.tripState(t) === 'ongoing' ? 'Happening now' : early ? 'Planning just started' : `${plural(days, 'day', 'days')} to go`;
        return `<article class="card hm-small" aria-label="${esc(t.name)}"><div class="hm-big-top"><h3>${esc(t.name)}</h3><span class="chip">${esc(chip)}</span></div>
            <p class="muted small">${esc(TB.util.dateRange(t.dateFrom, t.dateTo))}</p>
            <div class="hm-people">${TB.ui.avatarStack(people, { max: 6, size: 30 })}<span class="small muted"><strong>${plural(people.length, 'person', 'people')}</strong></span></div>
            <div><div class="hm-row small"><span>Packed</span><strong>${p.pct} %</strong></div>${TB.ui.bar(p.pct, { label: `Packed ${p.pct} %` })}</div>
            <a class="btn hm-open" href="${href('trip.html', { trip: t.id })}">Open trip</a></article>`;
    }
    function pastCard(t) {
        const printed = t.journal && t.journal.printedAt, photos = t.journal ? t.journal.photos.length : 0;
        const chip = printed ? '<span class="chip chip-primary">Journal printed</span>' : photos ? `<span class="chip chip-primary">${plural(photos, 'photo', 'photos')}</span>` : '';
        return `<a class="card hm-past" href="${href('trip.html', { trip: t.id })}"><span class="hm-past-ico" style="background:${printed ? '#3A6B55' : '#4F89A8'}">${TB.icon(printed ? 'book' : 'image', 26)}</span><span class="hm-past-t"><strong>${esc(t.name)}</strong><span class="small muted">${esc(monthYear(t.dateFrom))} · ${plural(joinedCount(t), 'person', 'people')}</span></span>${chip}</a>`;
    }
    function withTrips(me, trips) {
        const upcoming = trips.filter((t) => TB.calc.tripState(t) !== 'past').sort((a, b) => a.dateFrom.localeCompare(b.dateFrom));
        const past = trips.filter((t) => TB.calc.tripState(t) === 'past').sort((a, b) => b.dateFrom.localeCompare(a.dateFrom));
        const invs = pendingInvs(me.id);
        const sub = upcoming.length ? `${upcoming.length === 1 ? 'One trip is' : (['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'][upcoming.length] || upcoming.length) + ' trips are'} coming up.` : 'No trips are coming up – time to plan one.';
        return `<header class="hm-head"><div><h1>Welcome back, ${esc(me.name.split(' ')[0])}</h1><p class="muted hm-lead">${sub}</p></div><button type="button" class="btn btn-primary hm-plan" data-plan>${TB.icon('plus', 18)}Plan a new trip</button></header>
        <section aria-labelledby="hm-up"><h2 id="hm-up" class="hm-h2">Upcoming</h2>
            ${upcoming.length ? `<div class="hm-trips">${bigCard(upcoming[0], me.id)}<div class="hm-smalls">${upcoming.slice(1).map((t) => smallCard(t, me.id)).join('')}</div></div>` : '<div class="empty" style="margin-top:12px"><strong>Nothing planned yet</strong><span class="small">Plan a new trip and it will show up here.</span></div>'}</section>
        <section aria-labelledby="hm-inv"><h2 id="hm-inv" class="hm-h2">Invitations</h2>${invSection(invs, false)}</section>
        <section aria-labelledby="hm-join"><h2 id="hm-join" class="sr-only">Join a trip</h2>${codeCard()}</section>
        ${past.length ? `<section aria-labelledby="hm-past"><h2 id="hm-past" class="hm-h2">Past trips</h2><div class="hm-pasts">${past.map(pastCard).join('')}</div></section>` : ''}`;
    }

    /* ---------- page ---------- */
    TB.shell.home('trips', (main, { me, uid, first }) => {
        if (!skipRead) readDraft(main);
        skipRead = false;
        const trips = joinedTrips(uid);
        main.classList.add('hm-main');
        main.innerHTML = trips.length ? withTrips(me, trips) : firstVisit(me);

        if (first) {
            on(main, 'click', '[data-act]', (e, b) => { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); readDraft(main); });
            on(main, 'submit', '[data-create-form]', (e) => {
                e.preventDefault();
                if (!submitCreate(main, TB.session.userId())) { redrawForm(main); }
            });
            on(main, 'submit', '[data-code-form]', (e) => {
                e.preventDefault();
                runJoin(qs('#hm-code', main).value);
            });
            on(main, 'click', '[data-join-inv]', (e, b) => {
                const inv = TB.store.state.invitations.find((i) => i.id === b.dataset.joinInv);
                if (inv) joinTrip(inv.tripId, TB.session.userId());
            });
            on(main, 'click', '[data-decline-inv]', (e, b) => declineInv(b.dataset.declineInv, TB.session.userId()));
            on(main, 'click', '[data-sample]', () => exploreSample(TB.session.userId()));
            on(main, 'click', '[data-tpl]', (e, b) => useTemplate(b.dataset.tpl));
            on(main, 'click', '[data-plan]', () => openDialog());
            if (location.hash) setTimeout(() => { const el = document.getElementById(location.hash.slice(1)); if (el) el.scrollIntoView(); }, 0);
        }
    });

    // ?join=CODE in the URL: join at once, and take the parameter out of the address
    const autoJoin = TB.util.param('join');
    if (autoJoin && TB.session.user()) {
        const q = new URLSearchParams(location.search); q.delete('join');
        history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
        runJoin(autoJoin);
    }

    function redrawForm(scope) {   // re-render only the form to show errors, keep everything else
        const host = qs('[data-create]', scope);
        if (!host) return;
        const prefix = host.querySelector('input').id.split('-')[0];
        host.outerHTML = createForm(prefix);
        const bad = qs('[data-create] [aria-invalid="true"]', scope);
        if (bad) bad.focus();
    }
    function useTemplate(id) {
        const t = TB.seed.templates.find((x) => x.id === id);
        if (!t) return;
        const from = nextMonth();
        draft = { name: t.name, dest: '', from, to: TB.util.addDays(from, t.days - 1), acts: t.activities.slice() };
        formErrors = {};
        skipRead = true;
        TB.store.update(() => {});          // re-render with the new draft
        const main = qs('#main');
        const plan = qs('#plan', main);
        if (plan) { plan.scrollIntoView({ behavior: 'smooth', block: 'start' }); const el = qs('#hm-dest', plan); if (el) setTimeout(() => el.focus({ preventScroll: true }), 350); }
    }
    function openDialog() {
        formErrors = {};
        const d = TB.ui.dialog({ title: 'Plan a new trip', wide: true, body: `<p class="small muted" style="margin-top:-8px">Just the basics – you can change everything later.</p>${createForm('dlg')}`, actions: [{ label: 'Cancel', value: 'cancel' }, { label: 'Create trip', kind: 'primary', value: 'create' }] });
        on(d.el, 'click', '[data-act]', (e, b) => b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')));
        d.onAction = (v, form) => {
            if (v !== 'create') return;
            if (!submitCreate(form, TB.session.userId())) { redrawForm(form); return false; }
        };
    }
});
