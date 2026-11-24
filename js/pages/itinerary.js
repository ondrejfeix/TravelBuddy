/**
 * TravelBuddy – Itinerary page (itinerary.html). Day-by-day timeline + sticky map card.
 *
 * Uses: TB.shell.trip('itinerary'), TB.map.svg (interactive pins/routes), TB.calc (dayColor,
 * dayKm, legEstimate), TB.perm.canEditPlan (editing is hidden when not allowed), TB.ui
 * (dialog/form/edit/confirm/menu/toast) and TB.store.update for every change.
 *
 * What it does
 *  - header "N days · M stops", Add place / Add day, "Plan changed by …" banner (Dismiss).
 *  - one card per day: header button (highlights the day), chip "N stops · X km", editable day
 *    description, stops with time / dot+line in the day colour / place button / area / note and the
 *    leg row "X km · N min via" between stops. Day menu: edit, move up/down, delete.
 *    Stop menu: edit, move up/down, move to day, delete (undo toast).
 *  - map card with the highlight rules of docs/BEHAVIOUR.md §4.6/4.7: scroll-tracked active day,
 *    highlighted day (click), selected pin (click pin cycles days of a place), legend, selection line,
 *    Escape / click on empty map clears, deep link #<placeId>.
 *  - legs are recomputed (TB.calc.legEstimate) for stops whose neighbour changed; a car/bike mode
 *    set by the user is kept.
 */
TB.page('itinerary', () => {
    const T = TB.util, esc = T.esc;
    const $ = (sel, root = document) => root.querySelector(sel);

    /* ---- UI state (survives re-renders) ---- */
    let cur = null;                 // { trip, me, uid, canEdit }
    let mainEl = null;
    let highlightDayId = null, selectedPlaceId = null, activeDayId = null;
    let editingDesc = null, focusDesc = false;
    let lockUntil = 0;

    /* ---- helpers ---- */
    const days = () => cur.trip.days;
    const dayNo = (id) => TB.calc.dayIndex(cur.trip, id) + 1;
    const placeOf = (id) => TB.calc.place(cur.trip, id);
    const daysOfPlace = (pid) => days().filter((d) => d.stops.some((s) => s.placeId === pid));
    const shownDayId = () => highlightDayId || activeDayId;
    const stopCount = (t) => t.days.reduce((a, d) => a + d.stops.length, 0);
    const firstName = (id) => ((TB.store.user(id) || {}).name || 'Someone').split(' ')[0];
    function ago(at) {
        const m = Math.max(0, Math.round((new Date(TB.store.now()) - new Date(at)) / 60000));
        if (m < 1) return 'just now';
        if (m < 60) return `${m} min ago`;
        if (m < 1440) return `${Math.round(m / 60)} h ago`;
        return `${Math.round(m / 1440)} d ago`;
    }

    function change(fn, activity, undo) {
        const tid = cur.trip.id;
        TB.store.update((s) => { fn(s.trips.find((x) => x.id === tid)); }, { trip: tid, activity, undo: !!undo });
    }

    /* ---- legs ---- */
    function legFor(a, b, mode) {
        const e = TB.calc.legEstimate(a, b);
        if (!e) return null;
        if (!mode || mode === e.mode) return e;
        const km = e.km;
        const minutes = mode === 'walk' ? Math.max(2, Math.round(km * 12)) : mode === 'bike' ? Math.max(2, Math.round(km * 4))
            : mode === 'car' ? Math.round(km * 1.5 + 5) : Math.round((km / 25) * 60 + 10);
        return { km, minutes, mode, via: { walk: 'walk', transit: 'public transport', car: 'car', bike: 'bike' }[mode] || mode };
    }
    const pairKeys = (t) => {
        const o = {};
        t.days.forEach((d) => d.stops.forEach((s, i) => { o[s.id] = i ? `${d.stops[i - 1].placeId}>${s.placeId}` : ''; }));
        return o;
    };
    function fixLegs(t, before) {
        t.days.forEach((d) => d.stops.forEach((s, i) => {
            if (!i) { s.leg = null; return; }
            const prev = d.stops[i - 1];
            if (before[s.id] === `${prev.placeId}>${s.placeId}` && s.leg) return;
            const a = TB.calc.place(t, prev.placeId), b = TB.calc.place(t, s.placeId);
            const keep = s.leg && (s.leg.mode === 'car' || s.leg.mode === 'bike') ? s.leg.mode : null;
            s.leg = legFor(a, b, keep);
        }));
    }

    /* ---- selection / highlight ---- */
    function pickDay(pid, cycle) {
        const ds = daysOfPlace(pid);
        if (!ds.length) return null;
        const hi = ds.findIndex((d) => d.id === highlightDayId);
        if (cycle && selectedPlaceId === pid && hi >= 0) return ds[(hi + 1) % ds.length];
        if (hi >= 0) return ds[hi];
        const ai = ds.findIndex((d) => d.id === activeDayId);
        return ai >= 0 ? ds[ai] : ds[0];
    }
    function scrollToDay(id) {
        const el = $(`#it-day-${CSS.escape(id)}`);
        if (!el) return;
        lockUntil = Date.now() + 700;
        activeDayId = id;
        el.scrollIntoView({ block: 'start' });
        const hb = $('[data-dayhdr]', el);
        if (hb) hb.focus({ preventScroll: true });
        el.classList.add('it-flash');
        setTimeout(() => el.classList.remove('it-flash'), 900);
    }
    function clearSel() { highlightDayId = null; selectedPlaceId = null; applyState(); }
    function highlightDay(id, { scroll = false } = {}) {
        highlightDayId = id; selectedPlaceId = null; applyState();
        if (scroll) scrollToDay(id);
    }
    function clickPin(pid) {
        const d = pickDay(pid, true);
        selectedPlaceId = pid;
        highlightDayId = d ? d.id : null;
        applyState();
        if (d) scrollToDay(d.id);
    }
    function applyHash() {
        if (!cur) return;
        const pid = decodeURIComponent(location.hash.slice(1));
        if (!pid || !placeOf(pid)) return;
        const d = pickDay(pid, false);
        selectedPlaceId = pid;
        highlightDayId = d ? d.id : null;
        applyState();
        const li = d && $(`#it-day-${CSS.escape(d.id)} .it-stop[data-place="${CSS.escape(pid)}"]`);
        if (li) {
            const r = li.getBoundingClientRect();
            if (r.top < 0 || r.bottom > window.innerHeight) { lockUntil = Date.now() + 700; li.scrollIntoView({ block: 'center' }); }
        }
    }

    /* ---- map card ---- */
    function selectionHtml() {
        const t = cur.trip;
        if (selectedPlaceId && placeOf(selectedPlaceId)) {
            const p = placeOf(selectedPlaceId), ds = daysOfPlace(p.id);
            const head = `<strong>${esc(p.name)}</strong> · ${esc(p.area)}`;
            if (!ds.length) return `${head} · not in the plan yet`;
            const k = Math.max(0, ds.findIndex((d) => d.id === highlightDayId));
            const d = ds[k];
            return `${head} · Day ${dayNo(d.id)} – ${esc(d.title)}${ds.length > 1 ? ` (${k + 1}/${ds.length})` : ''}`;
        }
        const hd = t.days.find((d) => d.id === highlightDayId);
        if (hd) return `<strong>Day ${dayNo(hd.id)} – ${esc(hd.title)}</strong> · ${esc(T.plural(hd.stops.length, 'stop', 'stops'))}`;
        return 'Pick a place on the map or in the itinerary.';
    }
    function drawMap() {
        const t = cur.trip;
        const box = $('.it-mapsvg');
        if (!box) return;
        box.innerHTML = TB.map.svg(t, { highlightDayId: shownDayId() || undefined, selectedPlaceId: selectedPlaceId || undefined, interactive: true, title: `Map of ${t.name} with the route of each day` });
        $('.it-sel').innerHTML = selectionHtml();
        $('.it-legend').innerHTML = t.days.map((d, i) => `<button type="button" class="it-leg-btn" data-legend="${esc(d.id)}" aria-pressed="${d.id === shownDayId()}"><span class="it-leg-line" style="background:${TB.calc.dayColor(i)}"></span>Day ${i + 1} · ${esc(d.title)}</button>`).join('');
        const er = $('.it-editroute');
        if (er) er.href = T.href('route.html', { trip: t.id, day: highlightDayId || (t.days[0] || {}).id });
    }
    function applyState() {
        T.qsa('.it-day').forEach((sec) => {
            const id = sec.dataset.dayId;
            sec.classList.toggle('is-hl', id === highlightDayId);
            const b = $('[data-dayhdr]', sec); if (b) b.setAttribute('aria-pressed', String(id === highlightDayId));
            T.qsa('.it-stop', sec).forEach((li) => {
                const on = id === highlightDayId && !!selectedPlaceId && li.dataset.place === selectedPlaceId;
                li.classList.toggle('is-sel', on);
                const pb = $('[data-pickplace]', li); if (pb) pb.setAttribute('aria-pressed', String(on));
            });
        });
        drawMap();
    }

    /* ---- render ---- */
    function dayHtml(d, i) {
        const t = cur.trip, col = TB.calc.dayColor(i), E = cur.canEdit;
        const km = TB.calc.dayKm(d);
        const stops = d.stops.map((s, k) => {
            const p = placeOf(s.placeId);
            const leg = k && s.leg ? `<li class="it-leg"><span></span><span class="it-rail"><span class="it-line"></span></span><p><span class="num">${esc(s.leg.km)} km</span><span aria-hidden="true">·</span><span>${esc(s.leg.minutes)} min ${esc(s.leg.via || TB.calc.modeLabel(s.leg.mode).toLowerCase())}</span></p></li>` : '';
            return `${leg}<li class="it-stop" data-stop="${esc(s.id)}" data-place="${esc(s.placeId || '')}">
                <span class="it-time num">${esc(s.time)}</span>
                <span class="it-rail" aria-hidden="true"><span class="it-line${k === 0 ? ' first' : ''}${k === d.stops.length - 1 ? ' last' : ''}"></span><span class="it-dot"></span></span>
                <div class="it-body"><p class="it-title">${esc(s.title)}</p>
                ${p ? `<p class="it-where"><button type="button" class="it-place" data-pickplace="${esc(p.id)}" aria-pressed="false">${esc(p.name)}</button><span class="muted"> · ${esc(p.area)}</span></p>` : ''}
                ${s.description ? `<p class="it-desc">${esc(s.description)}</p>` : ''}
                ${s.note ? `<p class="it-note">${TB.icon('info', 14)}<span>${esc(s.note)}</span></p>` : ''}</div>
                ${E ? `<button type="button" class="it-more" data-stopmenu="${esc(s.id)}" aria-label="More actions for ${esc(s.title)}" aria-haspopup="true">${TB.icon('more')}</button>` : '<span></span>'}</li>`;
        }).join('');
        const desc = editingDesc === d.id
            ? `<div class="it-descedit"><label class="sr-only" for="it-desc-${esc(d.id)}">Description of day ${i + 1}</label><textarea class="textarea" id="it-desc-${esc(d.id)}" data-descta>${esc(d.description || '')}</textarea><div class="row"><button type="button" class="btn btn-primary btn-sm" data-savedesc="${esc(d.id)}">Save</button><button type="button" class="btn btn-sm" data-canceldesc>Cancel</button></div></div>`
            : (d.description || E) ? `<div class="it-descrow"><p class="it-dayDesc${d.description ? '' : ' empty'}">${esc(d.description || 'No description yet.')}</p>${E ? `<button type="button" class="it-iconbtn" data-editdesc="${esc(d.id)}" aria-label="Edit description of day ${i + 1}">${TB.icon('edit', 18)}</button>` : ''}</div>` : '';
        return `<section class="card it-day" id="it-day-${esc(d.id)}" data-day-id="${esc(d.id)}" style="--dc:${col}" aria-label="Day ${i + 1}">
            <div class="it-dayrow"><button type="button" class="it-dayhdr" data-dayhdr="${esc(d.id)}" aria-pressed="false"><span class="it-bar" aria-hidden="true"></span>
                <span class="it-daytxt"><span class="label it-daylabel">Day ${i + 1} · ${esc(T.date(d.date))}</span><span class="it-daytitle">${esc(d.title)}</span></span>
                <span class="chip">${esc(T.plural(d.stops.length, 'stop', 'stops'))} · ${esc(km)} km</span></button>
                ${E ? `<button type="button" class="it-iconbtn" data-daymenu="${esc(d.id)}" aria-label="Day ${i + 1} actions" aria-haspopup="true">${TB.icon('more')}</button>` : ''}</div>
            ${desc}
            ${d.stops.length ? `<ol class="it-stops">${stops}</ol>` : `<p class="muted small it-empty">No stops yet.</p>`}
            ${E ? `<div><button type="button" class="btn btn-sm btn-ghost" data-addstop="${esc(d.id)}">${TB.icon('plus', 16)}Add stop</button></div>` : ''}
        </section>`;
    }

    function render(main, ctx) {
        const { trip, uid } = ctx;
        cur = { trip, me: ctx.me, uid, canEdit: TB.perm.canEditPlan(trip, uid) };
        mainEl = main;
        if (!trip.days.some((d) => d.id === activeDayId)) activeDayId = (trip.days[0] || {}).id || null;
        if (highlightDayId && !trip.days.some((d) => d.id === highlightDayId)) { highlightDayId = null; selectedPlaceId = null; }
        const y = window.scrollY;
        const pc = trip.planChange;
        const banner = pc && !(pc.dismissedBy || []).includes(uid)
            ? `<div class="banner" role="status">${TB.icon('bell', 18)}<span class="it-bantxt">Plan changed by ${esc(firstName(pc.by))} – ${esc(pc.text)} · ${esc(ago(pc.at))}</span><button type="button" class="it-dismiss" data-dismiss>Dismiss</button></div>` : '';
        const actions = cur.canEdit
            ? `<button type="button" class="btn btn-primary" data-addplace>${TB.icon('plus', 18)}Add place</button><button type="button" class="btn" data-addday>${TB.icon('plus', 18)}Add day</button>`
            : `<span class="muted small">View only – the organisers edit the plan.</span>`;
        main.innerHTML = TB.shell.pageHead({ eyebrow: trip.name, title: 'Itinerary', sub: esc(`${T.plural(trip.days.length, 'day', 'days')} · ${T.plural(stopCount(trip), 'stop', 'stops')}`), actions })
            + banner
            + `<div class="it-layout"><div class="it-timeline">${trip.days.length ? trip.days.map(dayHtml).join('') : `<div class="empty"><strong>No days yet</strong><span>${cur.canEdit ? 'Add the first day to start planning.' : 'The plan is still empty.'}</span></div>`}</div>
               <aside class="it-mapcol" aria-label="Map"><div class="card it-mapcard"><div class="it-mapsvg"></div><p class="it-sel" aria-live="polite"></p><div class="it-legend" role="group" aria-label="Legend: days"></div>
               ${cur.canEdit && trip.days.length ? `<a class="btn btn-sm it-editroute" href="#">${TB.icon('map', 16)}Edit route${TB.icon('arrow', 16)}</a>` : ''}</div></aside></div>`;
        window.scrollTo(0, y);
        if (editingDesc) {
            if (!trip.days.some((d) => d.id === editingDesc)) editingDesc = null;
            else if (focusDesc) { const ta = $('[data-descta]', main); if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } focusDesc = false; }
        }
        applyState();
        if (ctx.first) { bind(main); applyHash(); }
    }

    /* ---- dialogs and edits ---- */
    function nearPrev(t, dayId, stopId) {
        const d = t.days.find((x) => x.id === dayId);
        let prev = null;
        if (d) {
            const idx = stopId ? d.stops.findIndex((s) => s.id === stopId) : d.stops.length;
            prev = idx > 0 ? TB.calc.place(t, d.stops[idx - 1].placeId) : null;
        }
        const n = t.places.length;
        const base = prev || { x: 50, y: 50 };
        const j = (n % 5) * 1.5;
        const c = (v) => Math.max(2, Math.min(98, Math.round((v + 3 + j) * 10) / 10));
        return { x: c(base.x), y: c(base.y) };
    }

    function stopDialog({ dayId, stop, preferNew }) {
        if (!cur.canEdit) return;
        const t = cur.trip, editing = !!stop;
        const placeOpts = t.places.map((p) => ({ value: p.id, label: `${p.name} · ${p.area}` })).concat([{ value: '__new', label: 'New place…' }]);
        const dayOpts = t.days.map((d, i) => ({ value: d.id, label: `Day ${i + 1} · ${d.title}` }));
        const startVal = editing ? stop.placeId : (preferNew || !t.places.length ? '__new' : t.places[0].id);
        const body = TB.ui.form([
            ...(editing ? [] : [{ name: 'day', label: 'Day', type: 'select', options: dayOpts, value: dayId }]),
            [{ name: 'time', label: 'Time', type: 'time', value: editing ? stop.time : '' }, { name: 'title', label: 'Title', required: true, value: editing ? stop.title : '' }],
            { name: 'placeId', label: 'Place', type: 'select', options: placeOpts, value: startVal }
        ]) + `<div class="it-newplace stack" data-newplace hidden>${TB.ui.form([
            { name: 'pname', label: 'New place name', value: '' },
            [{ name: 'parea', label: 'Area', placeholder: 'e.g. Lisbon', value: '' }, { name: 'ptype', label: 'Type', type: 'select', value: 'sight', options: ['sight', 'food', 'stay', 'transport', 'nature'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) })) }],
            [{ name: 'px', label: 'Map x (0–100)', type: 'number', min: 0, step: 1, placeholder: 'auto' }, { name: 'py', label: 'Map y (0–100)', type: 'number', min: 0, step: 1, placeholder: 'auto' }]
        ])}<p class="hint small muted">Position on the schematic map: 0–100 from the left / top. Leave empty to place it next to the previous stop.</p></div>`
            + TB.ui.form([{ name: 'description', label: 'Description', type: 'textarea', value: editing ? stop.description : '' }, { name: 'note', label: 'Note', value: editing ? stop.note : '', hint: 'Shown as an info line, e.g. a booking reference.' }]);
        const d = TB.ui.dialog({ title: editing ? 'Edit stop' : 'Add stop', body, wide: true, actions: [{ label: 'Cancel', value: 'cancel' }, { label: editing ? 'Save' : 'Add stop', kind: 'primary', value: 'save' }] });
        const box = $('[data-newplace]', d.el), sel = $('select[name=placeId]', d.el), pname = $('[name=pname]', d.el);
        const sync = () => { const on = sel.value === '__new'; box.hidden = !on; pname.required = on; if (on) pname.setAttribute('aria-required', 'true'); else { pname.removeAttribute('aria-required'); pname.setAttribute('aria-invalid', 'false'); } };
        sel.addEventListener('change', sync); sync();
        d.onAction = (val, form) => {
            if (val !== 'save') return;
            if (!TB.ui.validate(form)) return false;
            const v = TB.ui.readForm(form);
            let px = null, py = null;
            if (v.placeId === '__new') {
                for (const n of ['px', 'py']) {
                    const el = $(`[name=${n}]`, form);
                    if (v[n] !== '' && !(Number(v[n]) >= 0 && Number(v[n]) <= 100)) { el.setAttribute('aria-invalid', 'true'); el.focus(); return false; }
                }
                px = v.px === '' ? null : Number(v.px); py = v.py === '' ? null : Number(v.py);
            }
            commitStop({ stop, dayId: editing ? dayId : v.day, v, px, py });
        };
    }
    function commitStop({ stop, dayId, v, px, py }) {
        let name = v.title;
        change((t) => {
            const before = pairKeys(t);
            let pid = v.placeId;
            if (pid === '__new') {
                const pos = nearPrev(t, dayId, stop && stop.id);
                pid = TB.store.uid('p');
                t.places.push({ id: pid, name: v.pname, type: v.ptype || 'sight', area: v.parea || t.destination || '', x: px ?? pos.x, y: py ?? pos.y });
            }
            const day = t.days.find((x) => x.id === dayId);
            if (stop) {
                const s = day.stops.find((x) => x.id === stop.id);
                Object.assign(s, { time: v.time, title: v.title, placeId: pid, description: v.description, note: v.note });
            } else {
                day.stops.push({ id: TB.store.uid('s'), time: v.time, placeId: pid, title: v.title, description: v.description, note: v.note, leg: null });
            }
            fixLegs(t, before);
        }, stop ? `edited the stop "${name}"` : `added a stop: "${name}"`);
        TB.ui.toast(stop ? 'Stop saved' : 'Stop added');
    }
    function findStop(dayId, stopId) {
        const d = days().find((x) => x.id === dayId);
        const i = d ? d.stops.findIndex((s) => s.id === stopId) : -1;
        return { d, i, s: i >= 0 ? d.stops[i] : null };
    }
    function moveStop(dayId, stopId, dir) {
        change((t) => {
            const before = pairKeys(t);
            const d = t.days.find((x) => x.id === dayId);
            const i = d.stops.findIndex((s) => s.id === stopId), j = i + dir;
            if (j < 0 || j >= d.stops.length) return;
            [d.stops[i], d.stops[j]] = [d.stops[j], d.stops[i]];
            fixLegs(t, before);
        }, 'reordered stops');
    }
    async function moveToDay(dayId, stopId) {
        const { s } = findStop(dayId, stopId);
        const opts = days().map((d, i) => ({ value: d.id, label: `Day ${i + 1} · ${d.title}` })).filter((o) => o.value !== dayId);
        if (!s || !opts.length) return;
        const r = await TB.ui.edit({ title: 'Move to day', fields: [{ name: 'day', label: 'Day', type: 'select', options: opts, value: opts[0].value }], submitLabel: 'Move' });
        if (!r || r === 'delete') return;
        change((t) => {
            const before = pairKeys(t);
            const from = t.days.find((x) => x.id === dayId), to = t.days.find((x) => x.id === r.day);
            const i = from.stops.findIndex((x) => x.id === stopId);
            const [st] = from.stops.splice(i, 1);
            to.stops.push(st);
            st.leg = null;
            fixLegs(t, before);
        }, `moved "${s.title}" to Day ${dayNo(r.day)}`);
        TB.ui.toast(`Moved to Day ${dayNo(r.day)}`);
    }
    function deleteStop(dayId, stopId) {
        const { s } = findStop(dayId, stopId);
        if (!s) return;
        change((t) => {
            const before = pairKeys(t);
            const d = t.days.find((x) => x.id === dayId);
            d.stops = d.stops.filter((x) => x.id !== stopId);
            fixLegs(t, before);
        }, `removed the stop "${s.title}"`, true);
        TB.ui.toast(`"${s.title}" deleted`, { undo: () => TB.store.undo() });
    }
    async function editDay(dayId) {
        const d = days().find((x) => x.id === dayId);
        if (!d) return;
        const r = await TB.ui.edit({ title: 'Edit day', fields: [{ name: 'title', label: 'Title', required: true, value: d.title }, { name: 'date', label: 'Date', type: 'date', required: true, value: d.date }] });
        if (!r || r === 'delete') return;
        change((t) => {
            const x = t.days.find((y) => y.id === dayId);
            x.title = r.title; x.date = r.date;
            if (r.date > t.dateTo) t.dateTo = r.date;
            if (r.date < t.dateFrom) t.dateFrom = r.date;
        }, `edited Day ${dayNo(dayId)}`);
    }
    function moveDay(dayId, dir) {
        change((t) => {
            const i = t.days.findIndex((d) => d.id === dayId), j = i + dir;
            if (j < 0 || j >= t.days.length) return;
            const di = t.days[i].date, dj = t.days[j].date;
            [t.days[i], t.days[j]] = [t.days[j], t.days[i]];
            t.days[i].date = di; t.days[j].date = dj;   // dates stay in their slots, only the order of days changes
        }, 'reordered days');
    }
    async function deleteDay(dayId) {
        const d = days().find((x) => x.id === dayId);
        if (!d) return;
        const ok = await TB.ui.confirm(`Day ${dayNo(dayId)} "${d.title}"${d.stops.length ? ` and its ${T.plural(d.stops.length, 'stop', 'stops')}` : ''} will be removed from the plan.`, { title: 'Delete this day?', confirmLabel: 'Delete day', danger: true });
        if (!ok) return;
        change((t) => { t.days = t.days.filter((x) => x.id !== dayId); }, `deleted Day "${d.title}"`, true);
        TB.ui.toast(`Day "${d.title}" deleted`, { undo: () => TB.store.undo() });
    }
    function addDay() {
        let id;
        change((t) => {
            const last = t.days[t.days.length - 1];
            const date = last ? T.addDays(last.date, 1) : t.dateFrom;
            id = TB.store.uid('d');
            t.days.push({ id, date, title: `Day ${t.days.length + 1}`, description: '', stops: [] });
            if (date > t.dateTo) t.dateTo = date;
        }, 'added a day');
        TB.ui.toast('Day added');
        setTimeout(() => { const el = $(`#it-day-${CSS.escape(id)}`); if (el) { lockUntil = Date.now() + 700; el.scrollIntoView({ block: 'center' }); } }, 0);
    }

    /* ---- events ---- */
    function bind(main) {
        T.on(main, 'click', '[data-dismiss]', () => change((t) => { const p = t.planChange; if (p) { p.dismissedBy = p.dismissedBy || []; if (!p.dismissedBy.includes(cur.uid)) p.dismissedBy.push(cur.uid); } }));
        T.on(main, 'click', '[data-addday]', () => cur.canEdit && addDay());
        T.on(main, 'click', '[data-addplace]', () => { const id = shownDayId(); if (id) stopDialog({ dayId: id, preferNew: true }); else TB.ui.toast('Add a day first'); });
        T.on(main, 'click', '[data-addstop]', (e, b) => stopDialog({ dayId: b.dataset.addstop }));
        T.on(main, 'click', '[data-editdesc]', (e, b) => { if (!cur.canEdit) return; editingDesc = b.dataset.editdesc; focusDesc = true; render(main, { ...cur, trip: cur.trip, first: false }); });
        T.on(main, 'click', '[data-canceldesc]', () => { editingDesc = null; render(main, { ...cur, first: false }); });
        T.on(main, 'click', '[data-savedesc]', (e, b) => {
            if (!cur.canEdit) return;
            const id = b.dataset.savedesc, val = $('[data-descta]', main).value.trim();
            editingDesc = null;
            change((t) => { t.days.find((d) => d.id === id).description = val; }, `edited the description of Day ${dayNo(id)}`);
        });
        T.on(main, 'keydown', '[data-descta]', (e) => { if (e.key === 'Escape') { e.stopPropagation(); editingDesc = null; render(main, { ...cur, first: false }); } });
        T.on(main, 'click', '[data-daymenu]', (e, b) => {
            if (!cur.canEdit) return;
            const id = b.dataset.daymenu, i = days().findIndex((d) => d.id === id), n = days().length;
            const items = [{ label: 'Edit title and date', icon: 'edit', onSelect: () => editDay(id) }];
            if (i > 0) items.push({ label: 'Move up', icon: 'up', onSelect: () => moveDay(id, -1) });
            if (i < n - 1) items.push({ label: 'Move down', icon: 'down', onSelect: () => moveDay(id, 1) });
            items.push({ label: 'Delete day', icon: 'trash', danger: true, onSelect: () => deleteDay(id) });
            TB.ui.menu(b, items);
        });
        T.on(main, 'click', '[data-stopmenu]', (e, b) => {
            if (!cur.canEdit) return;
            const sid = b.dataset.stopmenu, sec = b.closest('.it-day'), did = sec.dataset.dayId;
            const { d, i } = findStop(did, sid);
            const items = [{ label: 'Edit', icon: 'edit', onSelect: () => stopDialog({ dayId: did, stop: findStop(did, sid).s }) }];
            if (i > 0) items.push({ label: 'Move up', icon: 'up', onSelect: () => moveStop(did, sid, -1) });
            if (i < d.stops.length - 1) items.push({ label: 'Move down', icon: 'down', onSelect: () => moveStop(did, sid, 1) });
            if (days().length > 1) items.push({ label: 'Move to day…', icon: 'arrow', onSelect: () => moveToDay(did, sid) });
            items.push({ label: 'Delete', icon: 'trash', danger: true, onSelect: () => deleteStop(did, sid) });
            TB.ui.menu(b, items);
        });
        T.on(main, 'click', '[data-dayhdr]', (e, b) => highlightDay(b.dataset.dayhdr));
        T.on(main, 'click', '[data-pickplace]', (e, b) => {
            const did = b.closest('.it-day').dataset.dayId;
            highlightDayId = did; selectedPlaceId = b.dataset.pickplace; applyState();
        });
        T.on(main, 'click', '.it-day', (e, sec) => { if (!e.target.closest('button, a, textarea, input, select')) highlightDay(sec.dataset.dayId); });
        T.on(main, 'click', '[data-legend]', (e, b) => highlightDay(b.dataset.legend, { scroll: true }));
        // map: pins, routes, empty area
        const mapAct = (el) => {
            if (el.dataset.place) clickPin(el.dataset.place);
            else if (el.dataset.day) highlightDay(el.dataset.day, { scroll: true });
        };
        T.on(main, 'click', '.it-mapsvg svg', (e) => {
            const hit = e.target.closest('[data-place], [data-day]');
            if (hit) mapAct(hit); else clearSel();
        });
        T.on(main, 'keydown', '.it-mapsvg [data-place], .it-mapsvg [data-day]', (e, el) => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); mapAct(el); }
        });
        document.addEventListener('keydown', (e) => {
            if (e.key !== 'Escape' || editingDesc || document.querySelector('.dialog-backdrop, .popover')) return;
            if (highlightDayId || selectedPlaceId) clearSel();
        });
        window.addEventListener('hashchange', applyHash);
        window.addEventListener('scroll', () => {
            if (Date.now() < lockUntil || !cur) return;
            const secs = T.qsa('.it-day');
            if (!secs.length) return;
            let a = secs[0];
            secs.forEach((s) => { if (s.getBoundingClientRect().top <= 40) a = s; });
            if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) a = secs[secs.length - 1];
            if (a.dataset.dayId !== activeDayId) { activeDayId = a.dataset.dayId; if (!highlightDayId) drawMap(); }
        }, { passive: true });
    }

    TB.shell.trip('itinerary', render);
});
