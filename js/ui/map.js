/**
 * TravelBuddy – the schematic trip map (inline SVG, no map library, no network).
 * Place coordinates x, y are 0–100 (see js/data/seed.js). Coast shape is drawn
 * for the Lisbon sample; other trips get plain land.
 *
 *   TB.map.svg(trip, opts) → svg string
 *     opts.highlightDayId   that day's route full strength and on top, its pins in the
 *                           day colour; other routes faded (0.3), other pins dimmed
 *     opts.selectedPlaceId  bigger pin with a ring and its name label
 *     opts.dayIds           only these days (default: all)
 *     opts.interactive      pins / routes get data-place / data-day + tabindex + aria-label
 *                           (handle clicks with TB.util.on(container, 'click', '[data-place]', …))
 *     opts.labels           show place-name labels on all pins (default false)
 *     opts.height           CSS height of the svg (default auto, keeps aspect)
 *     opts.title            aria-label of the whole map
 *   TB.map.routePlaces(day) → place ids of a day in order, consecutive repeats removed
 */
TB.map = (() => {
    const { esc } = TB.util;
    const LISBON_LAND = [[6, 0], [5, 20], [3, 38], [4, 46], [8, 62], [14, 75], [20, 77], [28, 72], [34, 68], [40, 68], [52, 67], [65, 65], [80, 60], [100, 54], [100, 0]];
    function routePlaces(day) {
        const out = [];
        day.stops.forEach((s) => { if (s.placeId && out[out.length - 1] !== s.placeId) out.push(s.placeId); });
        return out;
    }
    function svg(trip, opts = {}) {
        const { highlightDayId, selectedPlaceId, interactive = false, labels = false, height, title } = opts;
        const days = trip.days.filter((d) => !opts.dayIds || opts.dayIds.includes(d.id));
        const P = (id) => trip.places.find((p) => p.id === id);
        const isLisbon = trip.places.some((p) => p.id === 'p-airport');
        const land = isLisbon
            ? `<polygon points="${LISBON_LAND.map(([x, y]) => `${x},${y}`).join(' ')}" fill="var(--color-map-land)" stroke="var(--color-border)" stroke-width="0.4" stroke-linejoin="round"></polygon>
               <text x="4" y="94" font-size="3" font-style="italic" fill="var(--color-muted)">Atlantic</text>
               <text x="70" y="78" font-size="3" font-style="italic" fill="var(--color-muted)">Tagus river</text>`
            : `<rect x="0" y="0" width="100" height="100" fill="var(--color-map-land)"></rect>`;
        const dayIdx = (d) => trip.days.indexOf(d);
        const ordered = highlightDayId ? [...days.filter((d) => d.id !== highlightDayId), ...days.filter((d) => d.id === highlightDayId)] : days;
        const routes = ordered.map((d) => {
            const pts = routePlaces(d).map(P).filter(Boolean);
            if (pts.length < 2) return '';
            const on = !highlightDayId || d.id === highlightDayId;
            const col = TB.calc.dayColor(dayIdx(d));
            const points = pts.map((p) => `${p.x},${p.y}`).join(' ');
            const hit = interactive ? `<polyline points="${points}" fill="none" stroke="transparent" stroke-width="3.2" style="cursor:pointer;pointer-events:stroke" data-day="${esc(d.id)}" tabindex="0" role="button" aria-label="Route of day ${dayIdx(d) + 1}: ${esc(d.title)}"></polyline>` : '';
            return `<polyline points="${points}" fill="none" stroke="${col}" stroke-width="${d.id === highlightDayId ? 1.4 : 1}" stroke-linecap="round" stroke-linejoin="round" opacity="${on ? 1 : 0.3}"></polyline>${hit}`;
        }).join('');
        const used = new Map();   // placeId → first day index using it
        days.forEach((d) => routePlaces(d).forEach((pid) => { if (!used.has(pid)) used.set(pid, dayIdx(d)); }));
        const hlPlaces = highlightDayId ? new Set(routePlaces(trip.days.find((d) => d.id === highlightDayId) || { stops: [] })) : null;
        const pins = [...used.keys()].map(P).filter(Boolean).map((p) => {
            const inHl = hlPlaces && hlPlaces.has(p.id);
            const sel = p.id === selectedPlaceId;
            const hlIdx = highlightDayId ? TB.calc.dayIndex(trip, highlightDayId) : -1;
            const fill = inHl ? TB.calc.dayColor(hlIdx) : 'var(--color-ink)';
            const r = sel ? 2.4 : inHl ? 1.8 : 1.4;
            const op = hlPlaces && !inHl && !sel ? 0.35 : 1;
            const attrs = interactive ? ` data-place="${esc(p.id)}" tabindex="0" role="button" aria-label="${esc(p.name)}" style="cursor:pointer"` : '';
            const label = sel || labels ? `<text x="${p.x + 2.6}" y="${p.y - 2}" font-size="${sel ? 3.2 : 2.6}" font-weight="600" fill="var(--color-ink)" paint-order="stroke" stroke="var(--color-surface)" stroke-width="0.8">${esc(p.name)}</text>` : '';
            return `<g opacity="${op}"${attrs}><circle cx="${p.x}" cy="${p.y}" r="${r}" fill="${fill}" stroke="${sel ? 'var(--color-ink)' : 'var(--color-surface)'}" stroke-width="${sel ? 0.7 : 0.5}"></circle>${label}</g>`;
        }).join('');
        return `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" width="100%" ${height ? `style="height:${height}"` : ''} role="img" aria-label="${esc(title || 'Map of ' + trip.name)}" font-family="Inter, sans-serif">
            <rect x="0" y="0" width="100" height="100" fill="var(--color-map-water)"></rect>${land}${routes}${pins}</svg>`;
    }
    return { svg, routePlaces };
})();
