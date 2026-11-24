/**
 * TravelBuddy – Route planner (route.html?trip=…&day=…), part of the Itinerary section.
 *
 * Uses: TB.shell.trip('itinerary'), TB.perm.canEditPlan, TB.calc (legEstimate, dayKm, dayMinutes,
 * dayColor), TB.ui (toast), TB.store.update for every change.
 *
 * Changes apply to the store immediately (and set trip.planChange + an activity entry);
 * "Save route" returns to the itinerary, "Cancel" restores the snapshot taken when the page opened
 * (days, places, planChange, activity – kept in a variable).
 *  - day pills (day colours, aria-pressed), header with totals,
 *  - own SVG map (same 0–100 coordinates as TB.map): numbered pins, thick route of the day, other
 *    days faint, km labels on legs (click = select the leg), zoom +/- and "Fit route",
 *  - stops panel: HTML5 drag-and-drop AND Move up/down buttons, travel-mode select per leg
 *    (walk 12 min/km, bike 4, car 1.5 + 5, transit = TB.calc.legEstimate), remove, add-stop search,
 *    totals (distance, travel time, earliest start, latest arrival).
 */
TB.page('route', () => {
    const T = TB.util, esc = T.esc;
    const $ = (s, r = document) => r.querySelector(s);

    let cur = null, mainEl = null;
    let dayId = null, snapshot = null;
    let selLeg = null, view = { x: 0, y: 0, s: 100 };
    let dragFrom = null, focusKey = null, sIdx = 0, searchVal = '';
    let initialised = false;

    const LAND = [[6, 0], [5, 20], [3, 38], [4, 46], [8, 62], [14, 75], [20, 77], [28, 72], [34, 68], [40, 68], [52, 67], [65, 65], [80, 60], [100, 54], [100, 0]];
    const MODES = ['walk', 'transit', 'car', 'bike'];
    const VIA = { walk: 'walk', transit: 'public transport', car: 'car', bike: 'bike' };

    const day = () => cur.trip.days.find((d) => d.id === dayId);
    const placeOf = (id) => TB.calc.place(cur.trip, id);
    function fmtMin(m) { const h = Math.floor(m / 60), r = m % 60; return h ? `${h} h${r ? ` ${r} min` : ''}` : `${r} min`; }
    const toMin = (t) => { const [h, m] = String(t || '').split(':').map(Number); return Number.isFinite(h) ? h * 60 + (m || 0) : null; };
    const fromMin = (n) => `${String(Math.floor(n / 60) % 24).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;

    function legFor(a, b, mode) {
        const e = TB.calc.legEstimate(a, b);
        if (!e) return null;
        if (!mode || mode === e.mode) return e;
        const km = e.km;
        const minutes = mode === 'walk' ? Math.max(2, Math.round(km * 12)) : mode === 'bike' ? Math.max(2, Math.round(km * 4))
            : mode === 'car' ? Math.round(km * 1.5 + 5) : Math.round((km / 25) * 60 + 10);
        return { km, minutes, mode, via: VIA[mode] };
    }
    function keys(d) { const o = {}; d.stops.forEach((s, i) => { o[s.id] = i ? `${d.stops[i - 1].placeId}>${s.placeId}` : ''; }); return o; }
    function fixLegs(t, d, before) {
        d.stops.forEach((s, i) => {
            if (!i) { s.leg = null; return; }
            const p = d.stops[i - 1];
            if (before[s.id] === `${p.placeId}>${s.placeId}` && s.leg) return;
            const keep = s.leg && (s.leg.mode === 'car' || s.leg.mode === 'bike') ? s.leg.mode : null;
            s.leg = legFor(TB.calc.place(t, p.placeId), TB.calc.place(t, s.placeId), keep);
        });
    }
    function mutate(fn, activity) {
        if (!cur.canEdit) return;
        const tid = cur.trip.id, did = dayId, uid = cur.uid;
        TB.store.update((s) => {
            const t = s.trips.find((x) => x.id === tid);
            const d = t.days.find((x) => x.id === did);
            fn(t, d);
            t.planChange = { by: uid, at: TB.store.now(), text: `Route of Day ${t.days.indexOf(d) + 1} changed`, dismissedBy: [uid] };
        }, { trip: tid, activity });
    }

    /* ---- view (zoom) ---- */
    function fit() {
        const d = day();
        const pts = d ? d.stops.map((s) => placeOf(s.placeId)).filter(Boolean) : [];
        if (!pts.length) { view = { x: 0, y: 0, s: 100 }; return; }
        const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
        const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
        const s = Math.min(100, Math.max(28, Math.max(maxX - minX, maxY - minY) + 18));
        const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
        view = { s, x: Math.max(0, Math.min(100 - s, cx - s / 2)), y: Math.max(0, Math.min(100 - s, cy - s / 2)) };
    }
    function zoom(f) {
        const cx = view.x + view.s / 2, cy = view.y + view.s / 2;
        const s = Math.max(20, Math.min(100, view.s * f));
        view = { s, x: Math.max(0, Math.min(100 - s, cx - s / 2)), y: Math.max(0, Math.min(100 - s, cy - s / 2)) };
        drawMap();
    }

    /* ---- map ---- */
    function mapSvg() {
        const t = cur.trip, d = day(), k = view.s / 100;
        const idx = t.days.indexOf(d), col = TB.calc.dayColor(idx);
        const isLisbon = t.places.some((p) => p.id === 'p-airport');
        const land = isLisbon
            ? `<polygon points="${LAND.map(([x, y]) => `${x},${y}`).join(' ')}" fill="var(--color-map-land)" stroke="var(--color-border)" stroke-width="${0.4}" stroke-linejoin="round"></polygon><text x="4" y="94" font-size="3" font-style="italic" fill="var(--color-muted)">Atlantic</text><text x="70" y="78" font-size="3" font-style="italic" fill="var(--color-muted)">Tagus river</text><text x="62" y="12" font-size="2.6" letter-spacing="0.4" fill="var(--color-muted)">LISBON</text>`
            : `<rect x="0" y="0" width="100" height="100" fill="var(--color-map-land)"></rect>`;
        let other = '';
        t.days.forEach((od, i) => {
            if (od === d) return;
            const pts = TB.map.routePlaces(od).map((id) => placeOf(id)).filter(Boolean);
            if (pts.length > 1) other += `<polyline points="${pts.map((p) => `${p.x},${p.y}`).join(' ')}" fill="none" stroke="${TB.calc.dayColor(i)}" stroke-width="${0.9 * k}" stroke-linecap="round" stroke-linejoin="round" opacity="0.3"></polyline>`;
            pts.forEach((p) => { other += `<circle cx="${p.x}" cy="${p.y}" r="${1.1 * k}" fill="var(--color-muted)" opacity="0.45"></circle>`; });
        });
        const stops = d.stops.map((s, i) => ({ s, i, p: placeOf(s.placeId) })).filter((o) => o.p);
        let lines = '', labels = '', pins = '', names = '';
        for (let n = 1; n < stops.length; n++) {
            const a = stops[n - 1], b = stops[n];
            const on = selLeg === b.i;
            lines += `<line x1="${a.p.x}" y1="${a.p.y}" x2="${b.p.x}" y2="${b.p.y}" stroke="${col}" stroke-width="${(on ? 2.6 : 1.7) * k}" stroke-linecap="round"></line>`;
            if (a.p.x === b.p.x && a.p.y === b.p.y) continue;
            const mx = (a.p.x + b.p.x) / 2, my = (a.p.y + b.p.y) / 2;
            const txt = `${b.s.leg ? b.s.leg.km : ''} km`, w = (txt.length * 1.05 + 2.2) * k, h = 3.2 * k;
            labels += `<g data-leg="${b.i}" tabindex="0" role="button" aria-label="Leg ${b.i}: ${esc(txt)}" style="cursor:pointer"><line x1="${a.p.x}" y1="${a.p.y}" x2="${b.p.x}" y2="${b.p.y}" stroke="transparent" stroke-width="${4 * k}"></line><rect x="${mx - w / 2}" y="${my - h / 2}" width="${w}" height="${h}" rx="${h / 2}" fill="var(--color-surface)" stroke="${on ? 'var(--color-ink)' : col}" stroke-width="${(on ? 0.4 : 0.25) * k}"></rect><text x="${mx}" y="${my + 0.75 * k}" text-anchor="middle" font-size="${1.9 * k}" font-weight="600" fill="var(--color-ink)">${esc(txt)}</text></g>`;
        }
        const seen = {};
        stops.forEach(({ s, i, p }) => {
            const o = seen[p.id] = (seen[p.id] || 0) + 1;
            const px = p.x + (o - 1) * 2.4 * k, py = p.y;
            pins += `<g><circle cx="${px}" cy="${py}" r="${2.5 * k}" fill="${col}" stroke="var(--color-surface)" stroke-width="${0.6 * k}"></circle><text x="${px}" y="${py + 0.95 * k}" text-anchor="middle" font-size="${2.7 * k}" font-weight="700" fill="#fff">${i + 1}</text></g>`;
            if (o === 1) {
                const w = (p.name.length * 1.05 + 2.4) * k;
                names += `<g><rect x="${px + 3.2 * k}" y="${py - 1.9 * k}" width="${w}" height="${3.6 * k}" rx="${1.8 * k}" fill="var(--color-ink)"></rect><text x="${px + 3.2 * k + w / 2}" y="${py + 0.55 * k}" text-anchor="middle" font-size="${1.9 * k}" font-weight="600" fill="#fff">${esc(p.name)}</text></g>`;
            }
        });
        return `<svg viewBox="${view.x} ${view.y} ${view.s} ${view.s}" preserveAspectRatio="xMidYMid meet" width="100%" role="img" aria-label="Map of the route of day ${idx + 1}" font-family="Inter, sans-serif"><rect x="0" y="0" width="100" height="100" fill="var(--color-map-water)"></rect>${land}${other}${lines}${labels}${pins}${names}</svg>`;
    }
    function drawMap() { const b = $('.rt-svg'); if (b) b.innerHTML = mapSvg(); }

    /* ---- panel ---- */
    function totals(d) {
        const km = TB.calc.dayKm(d), min = TB.calc.dayMinutes(d);
        const times = d.stops.map((s) => toMin(s.time)).filter((x) => x != null);
        return { km, min, first: times.length ? fromMin(Math.min(...times)) : '–', last: times.length ? fromMin(Math.max(...times)) : '–' };
    }
    function resultsHtml(d) {
        const q = searchVal.trim().toLowerCase(), used = new Set(d.stops.map((s) => s.placeId));
        const list = cur.trip.places.filter((p) => !used.has(p.id) && (!q || `${p.name} ${p.area}`.toLowerCase().includes(q)));
        sIdx = Math.min(sIdx, Math.max(0, list.length - 1));
        return list.length ? list.map((p, i) => `<button type="button" role="option" class="rt-res${i === sIdx ? ' on' : ''}" data-addplace="${esc(p.id)}">${TB.icon('pin', 16)}<strong>${esc(p.name)}</strong><span class="muted small"> · ${esc(p.area)}</span></button>`).join('')
            : `<p class="muted small rt-nores">${q ? 'No matching place.' : 'All places are already in this day.'}</p>`;
    }

    function render(main, ctx) {
        const { trip, uid } = ctx;
        cur = { trip, me: ctx.me, uid, canEdit: TB.perm.canEditPlan(trip, uid) };
        mainEl = main;
        if (!snapshot) snapshot = T.clone({ days: trip.days, places: trip.places, planChange: trip.planChange, activity: trip.activity || [] });
        if (!trip.days.some((d) => d.id === dayId)) dayId = trip.days.some((d) => d.id === T.param('day')) && !initialised ? T.param('day') : (trip.days[0] || {}).id;
        const d = day();
        const itinHref = T.href('itinerary.html', { trip: trip.id });
        if (!d) {
            main.innerHTML = TB.shell.pageHead({ eyebrow: 'Itinerary', title: 'Plan the route', actions: `<a class="btn" href="${itinHref}">Back to itinerary</a>` }) + `<div class="empty"><strong>No days yet</strong><span>Add a day in the itinerary first.</span></div>`;
            return;
        }
        if (!initialised) { fit(); initialised = true; }
        const idx = trip.days.indexOf(d), E = cur.canEdit, tt = totals(d);
        const sub = `${esc(T.plural(d.stops.length, 'stop', 'stops'))} · ${esc(tt.km)} km · about ${esc(fmtMin(tt.min))} travel`;
        const actions = E ? `<button type="button" class="btn btn-primary" data-save>Save route</button><button type="button" class="btn" data-cancel>Cancel</button>` : `<a class="btn" href="${itinHref}">Back to itinerary</a>`;
        const pills = trip.days.map((x, i) => `<button type="button" class="rt-pill" style="--dc:${TB.calc.dayColor(i)}" data-day="${esc(x.id)}" aria-pressed="${x.id === dayId}">Day ${i + 1}</button>`).join('');
        const rows = d.stops.map((s, i) => {
            const p = placeOf(s.placeId);
            const leg = i && s.leg ? `<li class="rt-leg${selLeg === i ? ' on' : ''}" data-legrow="${i}" style="--dc:${TB.calc.dayColor(idx)}"><div class="rt-legbox"><label class="label" for="rt-mode-${i}">Travel mode, leg ${i}</label><div class="rt-legline"><select class="select" id="rt-mode-${i}" data-mode="${esc(s.id)}"${E ? '' : ' disabled'}>${MODES.map((m) => `<option value="${m}"${m === s.leg.mode ? ' selected' : ''}>${esc(TB.calc.modeLabel(m))}</option>`).join('')}</select><span class="num rt-legval">${esc(s.leg.km)} km · ${esc(s.leg.minutes)} min</span></div></div></li>` : '';
            return `${leg}<li class="rt-stop" ${E ? 'draggable="true"' : ''} data-i="${i}" data-stop="${esc(s.id)}"><span class="drag-handle" aria-hidden="true">${TB.icon('grip', 18)}</span><span class="rt-num" style="background:${TB.calc.dayColor(idx)}">${i + 1}</span>
                <span class="rt-name"><strong>${esc(p ? p.name : s.title)}</strong>${p && s.title !== p.name ? `<span class="muted small">${esc(s.title)}</span>` : ''}</span><span class="num rt-time">${esc(s.time)}</span>
                ${E ? `<span class="rt-acts"><button type="button" class="btn btn-icon btn-sm btn-ghost" data-up="${esc(s.id)}" aria-label="Move ${esc(s.title)} up"${i === 0 ? ' disabled' : ''}>${TB.icon('up', 16)}</button><button type="button" class="btn btn-icon btn-sm btn-ghost" data-down="${esc(s.id)}" aria-label="Move ${esc(s.title)} down"${i === d.stops.length - 1 ? ' disabled' : ''}>${TB.icon('down', 16)}</button><button type="button" class="btn btn-icon btn-sm btn-ghost" data-remove="${esc(s.id)}" aria-label="Remove ${esc(s.title)} from the day">${TB.icon('x', 16)}</button></span>` : ''}</li>`;
        }).join('');
        main.innerHTML = TB.shell.pageHead({ eyebrow: `Itinerary › Day ${idx + 1}`, title: `Plan the route – ${d.title}`, sub, actions })
            + (E ? '' : `<div class="note">View only – the organisers edit the route.</div>`)
            + `<div class="rt-pills" role="group" aria-label="Day">${pills}</div>
            <div class="rt-layout"><div class="card rt-mapcard"><div class="rt-mapwrap"><div class="rt-svg">${mapSvg()}</div>
                <div class="rt-tools"><button type="button" class="btn btn-sm" data-fit>${TB.icon('map', 16)}Fit route</button><div class="rt-zoom"><button type="button" class="btn btn-icon btn-sm" data-zoom="in" aria-label="Zoom in">${TB.icon('plus', 16)}</button><button type="button" class="btn btn-icon btn-sm" data-zoom="out" aria-label="Zoom out">${TB.icon('zoomout', 16)}</button></div></div></div>
                <div class="rt-legend small"><span><i class="rt-key" style="background:${TB.calc.dayColor(idx)}"></i>Day ${idx + 1} route</span><span><i class="rt-key faint"></i>Other days</span><span class="muted">Click a km label to select that leg.</span></div></div>
            <aside class="card rt-panel" aria-label="Stops"><h2>Stops</h2>
                ${d.stops.length ? `<ol class="rt-list">${rows}</ol>` : `<p class="muted">No stops in this day yet.</p>`}
                ${E ? `<div class="field rt-search"><label for="rt-q">Add stop</label><div class="search">${TB.icon('search', 18)}<input class="input" id="rt-q" type="search" autocomplete="off" placeholder="Search places" value="${esc(searchVal)}" role="combobox" aria-expanded="true" aria-controls="rt-res"></div><div class="rt-results" id="rt-res" role="listbox">${resultsHtml(d)}</div></div>` : ''}
                <hr class="divider"><dl class="rt-tot"><div><dt class="label">Distance</dt><dd class="num">${esc(tt.km)} km</dd></div><div><dt class="label">Travel time</dt><dd class="num">${esc(fmtMin(tt.min))}</dd></div><div><dt class="label">Earliest start</dt><dd class="num">${esc(tt.first)}</dd></div><div><dt class="label">Latest arrival</dt><dd class="num">${esc(tt.last)}</dd></div></dl>
                <p class="note rt-info">${TB.icon('info', 14)} Changes are saved for everyone and shown as “Plan changed by ${esc(cur.me.name.split(' ')[0])}”.</p></aside></div>`;
        if (focusKey) {
            let el = $(`[data-${focusKey.kind}="${CSS.escape(focusKey.id)}"]:not(:disabled)`, main);
            if (!el) el = $(`[data-${focusKey.kind === 'up' ? 'down' : 'up'}="${CSS.escape(focusKey.id)}"]:not(:disabled)`, main);
            if (el) el.focus();
            focusKey = null;
        }
        if (ctx.first) bind(main);
    }
    const redraw = () => render(mainEl, { ...cur, first: false });

    /* ---- actions ---- */
    function moveTo(from, to) {
        const d = day();
        if (to < 0 || to >= d.stops.length || from === to) return;
        const name = d.stops[from].title;
        mutate((t, dd) => {
            const before = keys(dd);
            const [s] = dd.stops.splice(from, 1);
            dd.stops.splice(to, 0, s);
            fixLegs(t, dd, before);
        }, `reordered the route of Day ${cur.trip.days.indexOf(d) + 1} (moved "${name}")`);
    }
    function addPlace(pid) {
        const p = placeOf(pid);
        if (!p) return;
        searchVal = ''; sIdx = 0;
        mutate((t, dd) => {
            const last = dd.stops[dd.stops.length - 1];
            const lt = last ? toMin(last.time) : null;
            const prev = last ? TB.calc.place(t, last.placeId) : null;
            dd.stops.push({ id: TB.store.uid('s'), time: lt != null ? fromMin(Math.min(23 * 60 + 59, lt + 90)) : '09:00', placeId: pid, title: p.name, description: '', note: '', leg: prev ? legFor(prev, p) : null });
        }, `added "${p.name}" to the route of Day ${cur.trip.days.indexOf(day()) + 1}`);
        setTimeout(() => { const q = $('#rt-q'); if (q) q.focus(); }, 0);
    }
    function removeStop(id) {
        const d = day(), s = d.stops.find((x) => x.id === id);
        if (!s) return;
        mutate((t, dd) => { const before = keys(dd); dd.stops = dd.stops.filter((x) => x.id !== id); fixLegs(t, dd, before); }, `removed "${s.title}" from the route`);
        TB.ui.toast(`"${s.title}" removed`);
    }
    function setMode(id, mode) {
        mutate((t, dd) => {
            const i = dd.stops.findIndex((x) => x.id === id);
            if (i < 1) return;
            dd.stops[i].leg = legFor(TB.calc.place(t, dd.stops[i - 1].placeId), TB.calc.place(t, dd.stops[i].placeId), mode);
        }, `changed a travel mode in the route of Day ${cur.trip.days.indexOf(day()) + 1}`);
    }
    function leave() { location.href = T.href('itinerary.html', { trip: cur.trip.id }); }

    function bind(main) {
        T.on(main, 'click', '[data-day]', (e, b) => { dayId = b.dataset.day; selLeg = null; searchVal = ''; fit(); try { history.replaceState(null, '', T.href('route.html', { trip: cur.trip.id, day: dayId })); } catch (err) { /* ignore */ } redraw(); });
        T.on(main, 'click', '[data-fit]', () => { fit(); drawMap(); });
        T.on(main, 'click', '[data-zoom]', (e, b) => zoom(b.dataset.zoom === 'in' ? 0.7 : 1 / 0.7));
        T.on(main, 'click', '[data-leg]', (e, g) => { selLeg = Number(g.dataset.leg); redraw(); const r = $(`[data-legrow="${selLeg}"] select`, main); if (r) r.focus(); });
        T.on(main, 'keydown', 'g[data-leg]', (e, g) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); g.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
        T.on(main, 'click', '[data-legrow]', (e, li) => { if (e.target.closest('select')) return; selLeg = Number(li.dataset.legrow); drawMap(); T.qsa('.rt-leg', main).forEach((x) => x.classList.toggle('on', x === li)); });
        T.on(main, 'change', '[data-mode]', (e, s) => setMode(s.dataset.mode, s.value));
        T.on(main, 'click', '[data-up]', (e, b) => { const i = day().stops.findIndex((s) => s.id === b.dataset.up); focusKey = { kind: 'up', id: b.dataset.up }; moveTo(i, i - 1); });
        T.on(main, 'click', '[data-down]', (e, b) => { const i = day().stops.findIndex((s) => s.id === b.dataset.down); focusKey = { kind: 'down', id: b.dataset.down }; moveTo(i, i + 1); });
        T.on(main, 'click', '[data-remove]', (e, b) => removeStop(b.dataset.remove));
        T.on(main, 'click', '[data-addplace]', (e, b) => addPlace(b.dataset.addplace));
        T.on(main, 'input', '#rt-q', (e, inp) => { searchVal = inp.value; sIdx = 0; $('#rt-res', main).innerHTML = resultsHtml(day()); });
        T.on(main, 'keydown', '#rt-q', (e, inp) => {
            const res = T.qsa('.rt-res', main);
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!res.length) return; sIdx = (sIdx + (e.key === 'ArrowDown' ? 1 : -1) + res.length) % res.length; res.forEach((r, i) => r.classList.toggle('on', i === sIdx)); res[sIdx].scrollIntoView({ block: 'nearest' }); }
            else if (e.key === 'Enter') { e.preventDefault(); if (res[sIdx]) addPlace(res[sIdx].dataset.addplace); }
            else if (e.key === 'Escape') inp.blur();
        });
        T.on(main, 'click', '[data-save]', () => { TB.ui.toast('Route saved'); setTimeout(leave, 600); });
        T.on(main, 'click', '[data-cancel]', () => {
            if (cur.canEdit && snapshot) {
                const snap = T.clone(snapshot), tid = cur.trip.id;
                TB.store.update((s) => { const t = s.trips.find((x) => x.id === tid); t.days = snap.days; t.places = snap.places; t.planChange = snap.planChange; t.activity = snap.activity; });
            }
            leave();
        });
        // drag and drop (mouse); keyboard users have the Move up / Move down buttons
        T.on(main, 'dragstart', '.rt-stop', (e, li) => { dragFrom = Number(li.dataset.i); li.classList.add('is-dragging'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', String(dragFrom)); } catch (err) { /* ignore */ } });
        T.on(main, 'dragover', '.rt-stop', (e, li) => { if (dragFrom == null) return; e.preventDefault(); T.qsa('.drop-target', main).forEach((x) => x.classList.remove('drop-target')); li.classList.add('drop-target'); });
        T.on(main, 'drop', '.rt-stop', (e, li) => { e.preventDefault(); const from = dragFrom; dragFrom = null; moveTo(from, Number(li.dataset.i)); });
        T.on(main, 'dragend', '.rt-stop', () => { dragFrom = null; T.qsa('.is-dragging, .drop-target', main).forEach((x) => x.classList.remove('is-dragging', 'drop-target')); });
    }

    TB.shell.trip('itinerary', render);
});
