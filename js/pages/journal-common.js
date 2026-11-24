/**
 * TravelBuddy – Journal: pieces shared by journal.html, journal-import.html and
 * journal-editor.html. Adds TB.journal (loaded before the page script).
 *
 *   TB.journal.TEMPLATES / template(id)   the 6 templates (name, description, format, page size in mm, photos per page)
 *   TB.journal.scene(kind, label)         placeholder photo as inline SVG (tram, tiles, sea, food, palace, sunset, castle, street, alps, lake, hut)
 *   TB.journal.stepper(trip, n)           html of the 3-step indicator (n = current step)
 *   TB.journal.head(trip, sub)            page header html
 *   TB.journal.miniSpread(tplId, v)       small mockup spread (svg) of a template; spreads(tplId) → 3 for the big preview
 *   TB.journal.defaultOptions(trip)       import options with everything chosen
 *   TB.journal.tripStats(trip)            counts used by the import page
 *   TB.journal.buildBook(trip, opts, tpl) → pages[]  { id, layout, kind, blocks:[{id,type,slot,dayId?,photoId?,text?}] }
 *   TB.journal.summary(pages)             page counts per kind
 *   TB.journal.LAYOUTS                    slot rectangles (percent of the page) per layout
 *   TB.journal.renderPage(page, trip, tpl, opts) → html of one page (blocks in slots)
 *   TB.journal.pageLabel(page, trip)      'Cover' / 'Day 2 – Belém' / 'Day 2 · Photos'
 *   TB.journal.pageClass / pageStyle      helpers for the page wrapper
 *
 * Uses TB.util, TB.icon, TB.map.svg (route snippets), TB.calc, TB.store.uid, TB.ui.avatar.
 */
window.TB = window.TB || {};
TB.journal = (() => {
    const { esc } = TB.util;
    const C = { border: '#CBBEA6', water: '#D3E3E8', land: '#EDE4D3', ink: '#1F2A24', muted: '#4E5A52', primary: '#24563F', accent: '#E0A23A', psoft: '#DDE7DF', surface: '#F6F3EC' };
    const H = 'Archivo, Inter, sans-serif';

    /* ---- placeholder photo scenes (viewBox 0 0 120 90) --------------------- */
    const SC = {
        sea: '<rect width="120" height="90" fill="#BFD9E3"/><rect y="46" width="120" height="44" fill="#4E8DA6"/><path d="M0 58 Q15 52 30 58 T60 58 T90 58 T120 58" stroke="#fff" stroke-width="1.5" fill="none" opacity="0.7"/><circle cx="92" cy="22" r="9" fill="#F3C969"/><rect x="22" y="22" width="10" height="26" fill="#E9E1D2"/><path d="M20 22h14l-7-9z" fill="#A0632A"/>',
        tram: '<rect width="120" height="90" fill="#E8D5B0"/><path d="M0 70h120v20H0z" fill="#8C7F69"/><rect x="22" y="30" width="76" height="34" rx="6" fill="#E0A23A"/><rect x="28" y="36" width="14" height="12" fill="#F6F3EC"/><rect x="46" y="36" width="14" height="12" fill="#F6F3EC"/><rect x="64" y="36" width="14" height="12" fill="#F6F3EC"/><path d="M60 30V18M48 18h24" stroke="#1F2A24" stroke-width="2"/><circle cx="36" cy="66" r="4" fill="#1F2A24"/><circle cx="84" cy="66" r="4" fill="#1F2A24"/>',
        tiles: [0, 1, 2, 3].map((x) => [0, 1, 2].map((y) => `<rect x="${x * 30}" y="${y * 30}" width="30" height="30" fill="${(x + y) % 2 ? '#F6F3EC' : '#3B7EA1'}" stroke="#2C6384"/><circle cx="${x * 30 + 15}" cy="${y * 30 + 15}" r="6" fill="none" stroke="${(x + y) % 2 ? '#3B7EA1' : '#F6F3EC'}" stroke-width="2"/>`).join('')).join(''),
        food: '<rect width="120" height="90" fill="#EBD9B8"/><ellipse cx="60" cy="48" rx="44" ry="30" fill="#F6F3EC" stroke="#CBBEA6" stroke-width="2"/><circle cx="46" cy="46" r="13" fill="#D9A04A"/><circle cx="74" cy="50" r="13" fill="#C98A36"/>',
        palace: '<rect width="120" height="90" fill="#CFE0E6"/><path d="M0 90V62l20-10 20 12 20-24 20 20 20-8 20 12v26z" fill="#6E9A74"/><rect x="40" y="38" width="40" height="30" fill="#E0A23A"/><rect x="50" y="24" width="10" height="16" fill="#C2477A"/><path d="M48 24h14l-7-10z" fill="#8A5BB5"/><rect x="56" y="52" width="8" height="16" rx="4" fill="#1F2A24"/>',
        sunset: '<rect width="120" height="90" fill="#F0B96B"/><rect width="120" height="40" fill="#E9936B"/><circle cx="70" cy="44" r="16" fill="#FCE3A1"/><path d="M0 50h120v40H0z" fill="#3B7EA1"/><path d="M0 50 Q20 44 40 50 L40 90H0z" fill="#8C7F69"/>',
        castle: '<rect width="120" height="90" fill="#F3E3C3"/><path d="M0 90V64l30-10 30 8 30-12 30 10v30z" fill="#7FA57F"/><rect x="28" y="36" width="64" height="30" fill="#CBBEA6"/><path d="M28 36v-8h8v8h8v-8h8v8h8v-8h8v8h8v-8h8v8h8v-8h4v8z" fill="#B3A488"/><rect x="52" y="48" width="16" height="18" rx="8" fill="#1F2A24"/><circle cx="100" cy="16" r="8" fill="#FCE3A1"/>',
        street: '<rect width="120" height="90" fill="#E8D5B0"/><rect x="0" y="14" width="38" height="76" fill="#C2477A" opacity="0.85"/><rect x="42" y="26" width="34" height="64" fill="#E0A23A"/><rect x="80" y="10" width="40" height="80" fill="#3B7EA1"/><g fill="#F6F3EC"><rect x="8" y="24" width="8" height="10"/><rect x="22" y="24" width="8" height="10"/><rect x="50" y="36" width="8" height="10"/><rect x="62" y="36" width="8" height="10"/><rect x="90" y="22" width="8" height="10"/><rect x="104" y="22" width="8" height="10"/></g><path d="M0 76h120v14H0z" fill="#8C7F69"/>',
        alps: '<rect width="120" height="90" fill="#CFE0E6"/><circle cx="94" cy="20" r="8" fill="#FCE3A1"/><path d="M0 90V52l26-34 22 28 14-14 30 40 28-20v50z" fill="#8FA9B5"/><path d="M26 18l-9 12 9-4 5 5z" fill="#fff"/><path d="M0 90V70l30-12 30 14 30-10 30 8v20z" fill="#5E7F73"/>',
        lake: '<rect width="120" height="90" fill="#DDE7DF"/><path d="M0 40l25-22 25 20 20-14 50 30v16H0z" fill="#6E9A74"/><rect y="52" width="120" height="38" fill="#7FB0C4"/><path d="M10 64h40M40 74h60" stroke="#fff" stroke-width="1.5" opacity="0.7"/>',
        hut: '<rect width="120" height="90" fill="#E8D5B0"/><path d="M0 90V64l40-14 40 10 40-12v42z" fill="#6E9A74"/><rect x="44" y="40" width="34" height="26" fill="#A0632A"/><path d="M40 40h42L61 22z" fill="#7A4A1E"/><rect x="56" y="50" width="9" height="16" fill="#E8D5B0"/>'
    };
    const SCENE_NAMES = { tram: 'Tram', tiles: 'Tiles', sea: 'Sea view', food: 'Food', palace: 'Palace', sunset: 'Sunset', castle: 'Castle', street: 'Street' };
    const scene = (kind, label, cls = '') => `<svg viewBox="0 0 120 90" role="img" aria-label="${esc(label || SCENE_NAMES[kind] || 'Photo')}" preserveAspectRatio="xMidYMid slice" class="jb-scene ${cls}">${SC[kind] || SC.street}</svg>`;
    const pic = (x, y, w, h, k, op = 1) => `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 120 90" preserveAspectRatio="xMidYMid slice" opacity="${op}">${SC[k]}</svg>`;

    /* ---- templates --------------------------------------------------------- */
    const TEMPLATES = [
        { id: 'classic', name: 'Classic', desc: 'Text first, small photo pairs and one page per day.', format: 'A5 landscape', pages: 24, w: 210, h: 148, perPage: 2 },
        { id: 'photo-first', name: 'Photo-first', desc: 'Large full-bleed photos with short captions.', format: 'A4 portrait', pages: 20, w: 210, h: 297, perPage: 1 },
        { id: 'field-notes', name: 'Field notes', desc: 'Scrapbook feel: tilted prints and handwritten-style notes.', format: 'A5 portrait', pages: 28, w: 148, h: 210, perPage: 3 },
        { id: 'postcards', name: 'Postcards', desc: 'One postcard per day, picture on the front, note on the back.', format: 'A6 landscape', pages: 16, w: 148, h: 105, perPage: 1 },
        { id: 'minimal', name: 'Minimal', desc: 'Lots of white, one photo per page, quiet type.', format: 'A5 portrait', pages: 16, w: 148, h: 210, perPage: 1 },
        { id: 'map-route', name: 'Map & route', desc: 'A big route map for every day with the stops listed beside it.', format: 'A4 landscape', pages: 24, w: 297, h: 210, perPage: 4 }
    ];
    const template = (id) => TEMPLATES.find((t) => t.id === id) || TEMPLATES[0];

    /* ---- steps ------------------------------------------------------------- */
    const STEPS = [
        { n: 1, label: 'Choose a template', page: 'journal.html' },
        { n: 2, label: 'Import your trip', page: 'journal-import.html' },
        { n: 3, label: 'Edit and print', page: 'journal-editor.html' }
    ];
    function stepper(trip, current) {
        const j = trip.journal || {};
        const done = { 1: !!j.templateId, 2: !!j.import, 3: !!j.printedAt };
        const avail = { 1: true, 2: !!j.templateId, 3: (j.pages || []).length > 0 };
        const items = STEPS.map((s) => {
            const isCur = s.n === current;
            const isDone = !isCur && done[s.n] && avail[s.n];
            const circle = isDone ? TB.icon('check', 16) : String(s.n);
            const inner = `<span class="jb-step-n">${circle}</span><span class="jb-step-t">${s.label}</span>${isDone ? '<span class="jb-step-done">Done</span>' : ''}`;
            const body = !isCur && avail[s.n]
                ? `<a class="jb-step" href="${TB.util.href(s.page, { trip: trip.id })}">${inner}</a>`
                : `<span class="jb-step"${!isCur ? ' aria-disabled="true" title="Finish the previous step first"' : ''}>${inner}</span>`;
            return `<li class="jb-step-li${isCur ? ' is-current' : ''}${isDone ? ' is-done' : ''}"${isCur ? ' aria-current="step"' : ''}>${body}</li>`;
        }).join('');
        return `<nav aria-label="Journal steps"><ol class="jb-steps">${items}</ol></nav>`;
    }
    const head = (trip, sub) => TB.shell.pageHead({ eyebrow: trip.name, title: 'Journal', sub: esc(sub) });

    /* ---- mini mockup spreads (viewBox 0 0 200 80) --------------------------- */
    const pg = (x, w = 97, fill = '#fff') => `<rect x="${x}" y="2" width="${w}" height="76" rx="1.5" fill="${fill}" stroke="${C.border}" stroke-width="0.6"/>`;
    const bars = (x, y, w, n, gap = 4.5, last = 0.6) => Array.from({ length: n }, (_, i) => `<rect x="${x}" y="${y + i * gap}" width="${(i < n - 1 ? w : w * last).toFixed(1)}" height="1.8" rx="0.9" fill="${C.border}"/>`).join('');
    const ttl = (x, y, t, sz = 7, col = C.ink, anchor = 'start', wt = 700) => `<text x="${x}" y="${y}" font-family="${H}" font-size="${sz}" font-weight="${wt}" fill="${col}" text-anchor="${anchor}">${esc(t)}</text>`;
    const frame = (inner, label) => `<svg viewBox="0 0 200 80" role="img" aria-label="${esc(label)}" class="jb-mini">${inner}</svg>`;
    const mapBox = (x, y, w, h, line) => `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${C.water}"/><path d="M0 ${h * 0.6} Q${w * 0.2} ${h * 0.42} ${w * 0.45} ${h * 0.55} T${w} ${h * 0.38} V${h} H0z" fill="${C.land}"/>${line}</svg>`;
    function spClassic(v) {
        const p = C.primary;
        if (v === 0) {
            return pg(2) + `<rect x="10" y="10" width="22" height="1.8" fill="${p}"/>` + ttl(10, 22, 'Day 1 · Chamonix', 8) + bars(10, 28, 78, 4) + pic(10, 48, 37, 24, 'alps') + pic(51, 48, 37, 24, 'lake')
                + pg(101) + pic(109, 10, 81, 36, 'hut') + ttl(109, 56, 'The hut above the clouds', 5.5, C.ink, 'start', 600) + bars(109, 60, 81, 3, 4) + `<rect x="109" y="73" width="30" height="1.8" fill="${C.border}"/>`;
        }
        if (v === 1) {
            return pg(2) + ttl(10, 22, 'Hello, reader', 8) + bars(10, 28, 78, 6) + `<rect x="10" y="60" width="26" height="1.8" fill="${p}"/>` + bars(10, 65, 50, 2)
                + pg(101, 97, p) + pic(109, 10, 81, 40, 'alps') + ttl(109, 63, 'A weekend in the Alps', 8, '#fff') + ttl(109, 72, 'Chamonix · 3 days · 4 friends', 4.5, '#fff', 'start', 500);
        }
        const route = `<polyline points="12,52 28,38 44,44 62,26 78,16" fill="none" stroke="${p}" stroke-width="1.8" stroke-linejoin="round"/>` + [[12, 52], [44, 44], [78, 16]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="${p}"/>`).join('');
        return pg(2) + mapBox(6, 6, 89, 68, route) + pg(101) + ttl(109, 16, 'Route · Day 1', 7)
            + [0, 1, 2, 3].map((i) => `<circle cx="112" cy="${26 + i * 11}" r="2.4" fill="${p}"/><rect x="119" y="${25 + i * 11}" width="${[50, 40, 58, 34][i]}" height="1.8" rx="0.9" fill="${C.border}"/>`).join('') + pic(109, 60, 81, 14, 'lake');
    }
    const spPhoto = () => pg(42, 56) + pic(42, 2, 56, 76, 'sea') + `<rect x="42" y="64" width="56" height="14" fill="${C.ink}" opacity="0.55"/>` + ttl(47, 74, 'Golden hour', 5, '#fff', 'start', 600) + pg(102, 56) + pic(106, 6, 48, 32, 'tram') + pic(106, 42, 48, 32, 'palace');
    const spField = () => {
        const k = C.surface, sq = (d) => `<path d="${d}" fill="none" stroke="${C.muted}" stroke-width="1.2"/>`;
        return pg(2, 97, k) + `<g transform="rotate(-4 32 34)"><rect x="12" y="10" width="40" height="46" fill="#fff" stroke="${C.border}" stroke-width="0.6"/>${pic(15, 13, 34, 32, 'lake')}<rect x="22" y="6" width="20" height="6" fill="${C.accent}" opacity="0.6"/></g>` + sq('M58 22q5-3 10 0t10 0t10 0') + sq('M58 30q5-3 10 0t10 0t6 0') + sq('M14 66q8-3 16 0t16 0t16 0t14 0')
            + pg(101, 97, k) + `<g transform="rotate(3 140 30)"><rect x="112" y="8" width="38" height="42" fill="#fff" stroke="${C.border}" stroke-width="0.6"/>${pic(115, 11, 32, 30, 'hut')}</g><g transform="rotate(-3 172 56)"><rect x="150" y="38" width="38" height="34" fill="#fff" stroke="${C.border}" stroke-width="0.6"/>${pic(153, 41, 32, 22, 'alps')}</g>` + sq('M110 62q5-3 10 0t10 0t6 0');
    };
    const spPost = () => pg(2) + `<rect x="8" y="8" width="85" height="64" fill="#fff" stroke="${C.border}" stroke-width="0.6"/>` + pic(10, 10, 81, 60, 'alps') + ttl(14, 66, 'Greetings from Chamonix', 5.5, '#fff')
        + pg(101) + `<line x1="150" y1="14" x2="150" y2="66" stroke="${C.border}" stroke-width="0.6"/><rect x="168" y="12" width="20" height="24" fill="${C.psoft}" stroke="${C.primary}" stroke-width="0.8" stroke-dasharray="2 1.5"/>` + bars(108, 16, 36, 5, 5) + bars(156, 48, 32, 3, 5);
    const spMin = () => pg(42, 56) + ttl(48, 40, 'Chamonix', 6, C.ink, 'start', 600) + `<rect x="48" y="45" width="14" height="1.2" fill="${C.ink}"/>` + pg(102, 56) + pic(108, 10, 44, 30, 'lake') + bars(108, 48, 44, 4, 4.5, 0.5);
    function spMap() {
        const p = C.primary;
        const line = `<polyline points="10,60 26,44 42,50 58,30 74,24 88,12" fill="none" stroke="${p}" stroke-width="2" stroke-linejoin="round"/>` + [[10, 60], [42, 50], [74, 24], [88, 12]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="4" fill="${p}" stroke="#fff"/><text x="${x}" y="${y + 1.8}" font-size="5" font-family="Inter, sans-serif" font-weight="700" fill="#fff" text-anchor="middle">${i + 1}</text>`).join('');
        return pg(2) + mapBox(2, 2, 97, 76, line) + pg(101) + ttl(109, 16, 'The route', 7)
            + [0, 1, 2, 3].map((i) => `<rect x="109" y="${24 + i * 10}" width="14" height="1.8" rx="0.9" fill="${p}"/><rect x="128" y="${24 + i * 10}" width="${[48, 36, 54, 30][i]}" height="1.8" rx="0.9" fill="${C.border}"/>`).join('') + pic(109, 60, 81, 14, 'sunset');
    }
    const OWN = { classic: () => spClassic(0), 'photo-first': spPhoto, 'field-notes': spField, postcards: spPost, minimal: spMin, 'map-route': spMap };
    const miniSpread = (id) => frame(OWN[id](), `Mockup spread of the ${template(id).name} template with a placeholder trip, A weekend in the Alps`);
    function spreads(id) {
        const own = { label: id === 'classic' ? 'Day spread: title, text, photos' : 'Typical spread', svg: frame(OWN[id](), `Mockup spread of the ${template(id).name} template`) };
        return [
            { label: 'Cover and introduction', svg: frame(spClassic(1), 'Mockup cover and introduction') },
            own,
            { label: 'Map and stops', svg: frame(id === 'map-route' ? spMap() : spClassic(2), 'Mockup map page') }
        ];
    }

    /* ---- layouts: slot rectangles [x, y, w, h] in percent of the page --------- */
    const LAYOUTS = {
        cover: [[0, 0, 100, 58], [8, 62, 84, 24], [8, 88, 84, 8]],
        day: [[6, 4, 88, 13], [6, 19, 52, 40], [61, 19, 33, 40], [6, 63, 88, 14], [6, 79, 88, 16]],
        text: [[6, 6, 88, 43], [6, 52, 88, 43]],
        1: [[6, 6, 88, 88]],
        2: [[6, 6, 43, 88], [51, 6, 43, 88]],
        3: [[6, 6, 88, 50], [6, 58, 43, 36], [51, 58, 43, 36]],
        4: [[6, 6, 43, 43], [51, 6, 43, 43], [6, 51, 43, 43], [51, 51, 43, 43]]
    };
    const LAYOUT_NAMES = { 1: '1 photo', 2: '2 photos', 3: '3 photos', 4: '4 photos', text: 'Text page', day: 'Day page', cover: 'Cover' };

    /* ---- the book builder ------------------------------------------------------ */
    function defaultOptions(trip) {
        const j = trip.journal, st = tripStats(trip);
        const covers = [];
        ['sunset', 'palace', 'tram'].forEach((s) => { const p = j.photos.find((x) => x.scene === s); if (p) covers.push(p.id); });
        j.photos.forEach((p) => { if (covers.length < 3 && !covers.includes(p.id)) covers.push(p.id); });
        return {
            dayIds: trip.days.map((d) => d.id), dayPlans: true, entries: true, photos: true, photoMode: 'best', highlights: true, expenses: false, packing: false,
            authors: st.authors.map((a) => a.user.id), title: trip.name, subtitle: TB.util.dateRange(trip.dateFrom, trip.dateTo), coverPhotoId: covers[0] || null
        };
    }
    function tripStats(trip) {
        const j = trip.journal;
        const days = trip.days.map((d, i) => ({ day: d, index: i, stops: d.stops.length, photos: j.photos.filter((p) => p.dayId === d.id).length, entries: j.entries.filter((e) => e.dayId === d.id).length }));
        const ids = new Set();
        j.entries.forEach((e) => ids.add(e.authorId));
        j.photos.forEach((p) => p.by && ids.add(p.by));
        const authors = [...ids].map((id) => ({ user: TB.store.user(id), entries: j.entries.filter((e) => e.authorId === id).length, photos: j.photos.filter((p) => p.by === id).length })).filter((a) => a.user)
            .sort((a, b) => (b.entries + b.photos) - (a.entries + a.photos));
        const covers = [];
        ['sunset', 'palace', 'tram'].forEach((s) => { const p = j.photos.find((x) => x.scene === s); if (p) covers.push(p); });
        j.photos.forEach((p) => { if (covers.length < 3 && !covers.includes(p)) covers.push(p); });
        return { days, authors, covers: covers.slice(0, 3), entries: j.entries.length, photos: j.photos.length, people: new Set(j.entries.map((e) => e.authorId)).size };
    }
    const BEST = 24;
    function chosenPhotos(trip, o) {
        const j = trip.journal, au = new Set(o.authors || []);
        let list = j.photos.filter((p) => (o.dayIds || []).includes(p.dayId) && (!p.by || au.has(p.by)));
        if (o.photoMode === 'best' && list.length > BEST) list = Array.from({ length: BEST }, (_, i) => list[Math.floor((i * list.length) / BEST)]);
        return list;
    }
    function buildBook(trip, o, tpl) {
        const j = trip.journal, pages = [];
        const bid = () => TB.store.uid('bl'), pid = () => TB.store.uid('pg');
        const user = (id) => (TB.store.user(id) || { name: 'Someone' });
        const au = new Set(o.authors || []);
        // cover
        const cover = [];
        if (o.coverPhotoId && j.photos.some((p) => p.id === o.coverPhotoId)) cover.push({ id: bid(), type: 'photo', slot: 0, photoId: o.coverPhotoId });
        cover.push({ id: bid(), type: 'title', slot: 1, text: o.title || trip.name });
        if (o.subtitle) cover.push({ id: bid(), type: 'text', slot: 2, text: o.subtitle });
        pages.push({ id: pid(), layout: 'cover', kind: 'cover', blocks: cover });
        const photos = o.photos ? chosenPhotos(trip, o) : [];
        trip.days.forEach((d, di) => {
            if (!(o.dayIds || []).includes(d.id)) return;
            const hl = o.highlights && j.highlights && j.highlights[d.id];
            if (o.dayPlans || hl) {
                const b = [{ id: bid(), type: 'title', slot: 0, dayId: d.id, text: `Day ${di + 1} · ${d.title}` }];
                if (o.dayPlans) { b.push({ id: bid(), type: 'map', slot: 1, dayId: d.id }); b.push({ id: bid(), type: 'stops', slot: 2, dayId: d.id }); }
                if (hl) {
                    if (hl.quote) b.push({ id: bid(), type: 'quote', slot: 3, dayId: d.id, text: hl.quote });
                    b.push({ id: bid(), type: 'text', slot: 4, dayId: d.id, variant: 'entry', text: `Highlights\nBest moment: ${hl.best || '–'}\nFavourite food: ${hl.food || '–'}` });
                }
                pages.push({ id: pid(), layout: 'day', kind: 'day', blocks: b });
            }
            if (o.entries) {
                const es = j.entries.filter((e) => e.dayId === d.id && au.has(e.authorId));
                for (let i = 0; i < es.length; i += 2) {
                    pages.push({ id: pid(), layout: 'text', kind: 'entries', blocks: es.slice(i, i + 2).map((e, k) => ({ id: bid(), type: 'text', slot: k, dayId: d.id, variant: 'entry', text: `${user(e.authorId).name} · ${TB.util.date(d.date, { weekday: false })}, ${e.time}\n${e.text}` })) });
                }
            }
            const ps = photos.filter((p) => p.dayId === d.id), n = tpl.perPage;
            for (let i = 0; i < ps.length; i += n) {
                const chunk = ps.slice(i, i + n);
                pages.push({ id: pid(), layout: String(n), kind: 'photos', blocks: chunk.map((p, k) => ({ id: bid(), type: 'photo', slot: k, dayId: d.id, photoId: p.id })) });
            }
        });
        if (o.expenses) {
            const cur = trip.budget.currency || 'EUR';
            const cats = TB.calc.spentByCategory(trip);
            const catLines = TB.calc.CATEGORIES.filter((c) => cats[c.id] > 0).map((c) => `${c.label}: ${TB.util.money(cats[c.id])}`);
            const payers = trip.members.map((m) => ({ u: user(m.userId), v: TB.calc.paid(trip, m.userId) })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v).map((x) => `${x.u.name}: ${TB.util.money(x.v)}`);
            pages.push({ id: pid(), layout: 'text', kind: 'extra', blocks: [
                { id: bid(), type: 'text', slot: 0, variant: 'entry', text: `Expenses\nTotal spent: ${TB.util.money(TB.calc.spent(trip))} (${cur})\n${catLines.join('\n')}` },
                { id: bid(), type: 'text', slot: 1, variant: 'entry', text: `Who paid what\n${payers.join('\n') || 'Nothing recorded.'}` }] });
        }
        if (o.packing) {
            const p = TB.calc.packing(trip, TB.session.userId());
            const lines = trip.packing.categories.map((c) => { const it = trip.packing.items.filter((i) => i.categoryId === c.id); return `${c.name}: ${it.filter((i) => TB.calc.itemStatus(i).state === 'full').length}/${it.length}`; });
            pages.push({ id: pid(), layout: 'text', kind: 'extra', blocks: [
                { id: bid(), type: 'text', slot: 0, variant: 'entry', text: `Packing list\n${p.total} items, ${p.packed} packed` },
                { id: bid(), type: 'text', slot: 1, variant: 'entry', text: `By category\n${lines.join('\n')}` }] });
        }
        return pages;
    }
    function summary(pages) {
        const n = (k) => pages.filter((p) => p.kind === k).length;
        return { cover: n('cover') + n('extra'), day: n('day'), entries: n('entries'), photos: n('photos'), total: pages.length };
    }

    /* ---- rendering a page ----------------------------------------------------------- */
    const dayOf = (trip, id) => trip.days.find((d) => d.id === id);
    function mapSvg(trip, dayId) {
        const d = dayOf(trip, dayId);
        if (!d) return '<div class="jb-missing">Day removed</div>';
        let s = TB.map.svg(trip, { dayIds: [dayId], highlightDayId: dayId, title: `Route of ${d.title}` });
        const pts = TB.map.routePlaces(d).map((id) => trip.places.find((p) => p.id === id)).filter(Boolean);
        if (pts.length) {
            const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
            const pad = 14, x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad;
            const size = Math.min(100, Math.max(x1 - x0, y1 - y0, 34));
            const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
            const vx = Math.max(0, Math.min(100 - size, cx - size / 2)), vy = Math.max(0, Math.min(100 - size, cy - size / 2));
            s = s.replace('viewBox="0 0 100 100"', `viewBox="${vx.toFixed(1)} ${vy.toFixed(1)} ${size.toFixed(1)} ${size.toFixed(1)}"`).replace('preserveAspectRatio="xMidYMid meet"', 'preserveAspectRatio="xMidYMid slice"');
        }
        return s.replace('width="100%"', 'width="100%" height="100%"');
    }
    function blockInner(b, trip, o) {
        const editable = o.editingBlock === b.id;
        const ed = (cls, text, label) => `<div class="${cls}" data-edit${editable ? ' contenteditable="plaintext-only" role="textbox" aria-multiline="true" spellcheck="true"' : ''} aria-label="${esc(label)}">${esc(text)}</div>`;
        if (b.type === 'title') {
            const d = b.dayId && dayOf(trip, b.dayId);
            const eyebrow = d ? `<div class="jb-eyebrow" style="color:${TB.calc.dayColor(trip.days.indexOf(d))}">${esc(TB.util.date(d.date).toUpperCase())}</div>` : '';
            return eyebrow + ed('jb-title', b.text || '', 'Title');
        }
        if (b.type === 'text') return ed('jb-text' + (b.variant === 'entry' ? ' is-entry' : ''), b.text || '', 'Text');
        if (b.type === 'quote') return ed('jb-quote', b.text || '', 'Quote');
        if (b.type === 'photo') {
            const p = trip.journal.photos.find((x) => x.id === b.photoId);
            if (!p) return '<div class="jb-missing">Photo not available</div>';
            const cap = b.text != null ? b.text : p.caption;
            return `${scene(p.scene, p.caption)}${cap ? `<span class="jb-cap">${esc(cap)}</span>` : ''}`;
        }
        if (b.type === 'map') return `<div class="jb-map">${mapSvg(trip, b.dayId)}</div>`;
        if (b.type === 'stops') {
            const d = dayOf(trip, b.dayId);
            if (!d) return '<div class="jb-missing">Day removed</div>';
            const col = TB.calc.dayColor(trip.days.indexOf(d));
            return `<div class="jb-stops-h">Stops</div><ol class="jb-stops">${d.stops.map((s) => `<li><span class="jb-st-t">${esc(s.time)}</span><span class="jb-st-dot" style="background:${col}"></span><span class="jb-st-n">${esc(s.title)}</span></li>`).join('')}</ol>`;
        }
        return '';
    }
    const blockLabel = (b, trip) => {
        if (b.type === 'photo') { const p = trip.journal.photos.find((x) => x.id === b.photoId); return 'Photo' + (p ? ': ' + (b.text != null ? b.text : p.caption) : ''); }
        return ({ title: 'Title', text: 'Text', quote: 'Quote', map: 'Route map', stops: 'Stops list' }[b.type] || 'Block') + (b.text ? ': ' + b.text.slice(0, 40) : '');
    };
    function pageStyle(tpl) { return `--ar:${tpl.w} / ${tpl.h}`; }
    function pageClass(page, tpl) { return `jb-page jb-tpl-${tpl.id} jb-l-${page.layout}`; }
    /* opts: editor (bool), selSlot, editingBlock, tools(block, slot) → html */
    function renderPage(page, trip, tpl, o = {}) {
        const L = LAYOUTS[page.layout] || LAYOUTS[1];
        const slots = L.map((r, i) => {
            const b = page.blocks.find((x) => x.slot === i);
            const pos = `left:${r[0]}%;top:${r[1]}%;width:${r[2]}%;height:${r[3]}%`;
            if (!o.editor) return b ? `<div class="jb-slot" data-slot="${i}" style="${pos}"><div class="jb-block jb-b-${b.type}">${blockInner(b, trip, o)}</div></div>` : '';
            const sel = o.selSlot === i;
            const label = b ? blockLabel(b, trip) : 'Empty slot';
            const body = b
                ? `<div class="jb-block jb-b-${b.type}" data-block="${esc(b.id)}"${o.editingBlock === b.id ? '' : ' draggable="true"'}>${blockInner(b, trip, o)}</div>`
                : '<div class="jb-block jb-empty-in"><span>Drop here</span></div>';
            const handles = sel ? '<i class="jb-h tl"></i><i class="jb-h tr"></i><i class="jb-h bl"></i><i class="jb-h br"></i>' : '';
            return `<div class="jb-slot${sel ? ' is-selected' : ''}${b ? '' : ' is-empty'}${i < 2 && L[i][1] < 14 ? ' tools-below' : ''}" data-slot="${i}" data-fk="slot-${i}" tabindex="0" role="group" aria-label="Slot ${i + 1}: ${esc(label)}" aria-pressed="${sel}" style="${pos}">${body}${handles}${sel && o.tools ? o.tools(b, i) : ''}</div>`;
        }).join('');
        return `<div class="${pageClass(page, tpl)}" data-page="${esc(page.id)}" style="${pageStyle(tpl)}"><div class="jb-sheet">${slots}</div></div>`;
    }
    function pageLabel(page, trip) {
        if (page.layout === 'cover') return 'Cover';
        const t = page.blocks.find((b) => b.type === 'title' && b.text);
        const withDay = page.blocks.find((b) => b.dayId);
        const d = withDay && dayOf(trip, withDay.dayId);
        if (page.layout === 'day' && t) return t.text.replace(' · ', ' – ');
        const dn = d ? `Day ${trip.days.indexOf(d) + 1}` : '';
        const kind = page.blocks.some((b) => b.type === 'photo') ? 'Photos' : 'Notes';
        return dn ? `${dn} · ${kind}` : (page.blocks.length ? kind : 'Empty page');
    }
    return { TEMPLATES, template, SCENE_NAMES, scene, stepper, head, miniSpread, spreads, LAYOUTS, LAYOUT_NAMES, defaultOptions, tripStats, chosenPhotos, buildBook, summary, renderPage, pageLabel, pageStyle, pageClass, blockLabel, BEST };
})();
