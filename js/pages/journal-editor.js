/**
 * TravelBuddy – Journal step 3: edit and print (journal-editor.html).
 * Drag-and-drop page editor over journal.pages:
 *   - toolbar: undo / redo (own history of pages snapshots), zoom, saved status, Preview, Print / Export PDF
 *   - left: page thumbnails (click to open, drag to reorder, "…" menu with Move up / Move down / Duplicate / Delete, + Add page)
 *   - centre: the open spread; click a slot to select its block (outline + floating tools), drag a block onto another slot to swap
 *   - right: tabs Elements / Photos / Text / Layout (a real tablist)
 * Every change goes through commit() -> TB.store.update (one "edited the journal" activity per page visit).
 * Printing: a hidden .jb-print copy of all pages is what @media print shows (css/pages/journal.css).
 * Uses TB.journal (journal-common.js), TB.shell.trip, TB.store, TB.ui (menu, popover, edit, toast, confirm), TB.perm.
 */
TB.page('journal-editor', () => {
    const J = TB.journal, { esc } = TB.util;
    /* ---- UI state (outside render so it survives re-renders) ---- */
    let tripId = null, uid = null, main = null, cx = null;
    let curId = null, selPage = null, selSlot = null, editingBlock = null, cancelEdit = false;
    let zoom = 100, tab = 'photos', dayFilter = 'all', showAll = false;
    let undoStack = [], redoStack = [], logged = false, savedAt = null, drag = null, suppress = false;
    const ZOOMS = [50, 75, 100, 125, 150, 200];

    const trip = () => TB.store.trip(tripId);
    const pagesOf = () => trip().journal.pages || [];
    const canEdit = () => TB.perm.joined(trip(), uid);
    const tplOf = () => J.template(trip().journal.templateId);
    const slotCount = (pg) => (J.LAYOUTS[pg.layout] || J.LAYOUTS[1]).length;

    /* ---- changes ---- */
    function setPages(p, activity) {
        TB.store.update((s) => { s.trips.find((t) => t.id === tripId).journal.pages = p; }, activity ? { trip: tripId, activity } : {});
    }
    /* mutate a copy of the pages with fn(pages); saved + put on the undo stack only when something changed */
    function commit(fn) {
        if (!canEdit()) return false;
        const before = JSON.stringify(pagesOf());
        const copy = JSON.parse(before);
        fn(copy);
        copy.forEach((pg) => pg.blocks.sort((a, b) => a.slot - b.slot));
        if (JSON.stringify(copy) === before) return false;
        undoStack.push(before); if (undoStack.length > 100) undoStack.shift();
        redoStack = [];
        savedAt = Date.now();
        const first = !logged; logged = true;
        setPages(copy, first ? 'edited the journal' : null);
        return true;
    }
    function undo() {
        if (!undoStack.length) return;
        redoStack.push(JSON.stringify(pagesOf()));
        savedAt = Date.now(); setPages(JSON.parse(undoStack.pop()));
    }
    function redo() {
        if (!redoStack.length) return;
        undoStack.push(JSON.stringify(pagesOf()));
        savedAt = Date.now(); setPages(JSON.parse(redoStack.pop()));
    }

    /* ---- helpers ---- */
    const spreadOf = (i) => (i === 0 ? [0] : i % 2 === 1 ? [i, i + 1] : [i - 1, i]).filter((k) => k < pagesOf().length);
    function curIndex() {
        const ps = pagesOf();
        let i = ps.findIndex((p) => p.id === curId);
        if (i < 0) { i = 0; curId = ps[0] && ps[0].id; }
        return i;
    }
    const actPage = () => { const ps = pagesOf(); return ps.find((p) => p.id === selPage) || ps[curIndex()]; };
    const blockAt = (pg, slot) => pg && pg.blocks.find((b) => b.slot === slot);
    function targetSlot() {
        const pg = actPage(); if (!pg) return null;
        if (selPage === pg.id && selSlot != null && selSlot < slotCount(pg)) return { pg, slot: selSlot };
        for (let i = 0; i < slotCount(pg); i++) if (!blockAt(pg, i)) return { pg, slot: i };
        return null;
    }
    const usedPhotos = () => new Set(pagesOf().flatMap((p) => p.blocks.filter((b) => b.type === 'photo').map((b) => b.photoId)));
    function select(pageId, slot) { selPage = pageId; selSlot = slot; editingBlock = null; }

    function place(pageId, slot, proto) {
        const done = commit((ps) => {
            const pg = ps.find((p) => p.id === pageId); if (!pg) return;
            pg.blocks = pg.blocks.filter((b) => b.slot !== slot);
            pg.blocks.push(Object.assign({ id: TB.store.uid('bl'), slot }, TB.util.clone(proto)));
        });
        if (done) { select(pageId, slot); if (pageId !== curId && !spreadOf(curIndex()).some((k) => pagesOf()[k].id === pageId)) curId = pageId; }
        return done;
    }
    function addProto(proto) {
        const t = targetSlot();
        if (!t) { TB.ui.toast('This page has no free slot – select a slot to replace it, or add a page.'); return; }
        place(t.pg.id, t.slot, proto); redrawAll('slot-' + t.slot);
    }
    function swapBlocks(pa, a, pb, b) {
        commit((ps) => {
            const A = ps.find((p) => p.id === pa), B = ps.find((p) => p.id === pb); if (!A || !B) return;
            const ba = blockAt(A, a), bb = blockAt(B, b);
            if (!ba) return;
            A.blocks = A.blocks.filter((x) => x !== ba && x !== bb);
            B.blocks = B.blocks.filter((x) => x !== ba && x !== bb);
            ba.slot = b; B.blocks.push(ba);
            if (bb) { bb.slot = a; A.blocks.push(bb); }
        });
        select(pb, b);
    }
    function moveBlockBy(delta) {
        const pg = actPage(); if (!pg || selSlot == null) return;
        const to = selSlot + delta;
        if (to < 0 || to >= slotCount(pg)) { TB.ui.toast(delta < 0 ? 'Already in the first slot' : 'Already in the last slot'); return; }
        swapBlocks(pg.id, selSlot, pg.id, to);
    }
    function applyLayout(layout) {
        const pg = actPage(); if (!pg) return;
        let removed = 0;
        commit((ps) => {
            const p = ps.find((x) => x.id === pg.id);
            p.layout = layout;
            const n = (J.LAYOUTS[layout] || []).length;
            p.blocks.sort((a, b) => a.slot - b.slot).forEach((b, i) => { b.slot = i; });
            removed = Math.max(0, p.blocks.length - n);
            p.blocks = p.blocks.filter((b) => b.slot < n);
        });
        selSlot = null;
        if (removed) TB.ui.toast(`${TB.util.plural(removed, 'block', 'blocks')} did not fit and ${removed === 1 ? 'was' : 'were'} removed`, { undo: () => { undo(); } });
    }
    function movePage(id, to) {
        const ps = pagesOf(); const from = ps.findIndex((p) => p.id === id);
        if (from < 0 || to < 0 || to >= ps.length || to === from) return false;
        commit((c) => { const [p] = c.splice(from, 1); c.splice(to, 0, p); });
        curId = id; return true;
    }
    function addPage(layout) {
        const i = curIndex(); const id = TB.store.uid('pg');
        commit((ps) => { ps.splice(pagesOf().length ? i + 1 : 0, 0, { id, layout, blocks: [] }); });
        curId = id; select(id, null);
    }
    function duplicatePage(id) {
        const nid = TB.store.uid('pg');
        commit((ps) => { const i = ps.findIndex((p) => p.id === id); const cp = TB.util.clone(ps[i]); cp.id = nid; cp.blocks.forEach((b) => { b.id = TB.store.uid('bl'); }); ps.splice(i + 1, 0, cp); });
        curId = nid;
    }
    function deletePage(id) {
        const i = pagesOf().findIndex((p) => p.id === id);
        commit((ps) => { ps.splice(i, 1); });
        const ps = pagesOf(); curId = (ps[Math.min(i, ps.length - 1)] || {}).id || null; select(null, null);
        TB.ui.toast('Page deleted', { undo: () => { undo(); } });
    }
    function deleteBlock() {
        const pg = actPage(); if (!pg || selSlot == null) return;
        const b = blockAt(pg, selSlot); if (!b) return;
        commit((ps) => { const p = ps.find((x) => x.id === pg.id); p.blocks = p.blocks.filter((x) => x.id !== b.id); });
        TB.ui.toast('Block deleted', { undo: () => { undo(); } });
    }

    /* ---- drawing ---- */
    function toolsHtml(b) {
        if (!b || !canEdit()) return '';
        const btn = (act, icon, label, cls = '') => `<button type="button" class="jb-tool ${cls}" data-act="${act}" data-fk="tool-${act}" aria-label="${label}" title="${label}">${TB.icon(icon, 18)}</button>`;
        const edit = ['title', 'text', 'quote'].includes(b.type);
        return `<div class="jb-tools" role="toolbar" aria-label="Block tools">${b.type === 'photo' ? btn('replace', 'image', 'Replace photo') + btn('caption', 'text', 'Edit caption') : ''}${edit ? btn('edit', 'edit', 'Edit text') : ''}${btn('prev', 'chev', 'Move to previous slot', 'flip')}${btn('next', 'chev', 'Move to next slot')}${btn('del', 'trash', 'Delete block')}</div>`;
    }
    function pageHtml(pg, editor) {
        return J.renderPage(pg, trip(), tplOf(), { editor, selSlot: selPage === pg.id ? selSlot : null, editingBlock, tools: toolsHtml });
    }
    function stageHtml() {
        const ps = pagesOf(); const ci = curIndex();
        const sp = spreadOf(ci);
        const label = sp.length > 1 ? `Pages ${sp[0] + 1}–${sp[1] + 1}` : `Page ${sp[0] + 1}`;
        const names = [...new Set(sp.map((k) => J.pageLabel(ps[k], trip())))].join(' / ');
        const wraps = sp.map((k) => `<div class="jb-pwrap${k === 0 ? ' is-first' : ''}"><span class="jb-pnum">Page ${k + 1}</span>${pageHtml(ps[k], true)}</div>`).join('');
        const nav = (d, txt, dis) => `<button type="button" class="btn btn-sm" data-spread="${d}"${dis ? ' disabled' : ''}>${txt}</button>`;
        const first = sp[0], last = sp[sp.length - 1];
        return `<div class="jb-stage-head"><h2>${label} · ${esc(names)}</h2><span class="muted small">${esc(tplOf().format)} · ${esc(tplOf().name)}</span></div>
            <div class="jb-stage" style="--zoom:${zoom / 100}"><div class="jb-spread${sp.length === 1 && first === 0 ? ' is-cover' : ''}">${wraps}</div></div>
            <div class="jb-stage-nav">${nav(-1, '‹ Previous spread', first === 0)}<span class="muted small">Click a block to select it, drag it onto another slot to swap.</span>${nav(1, 'Next spread ›', last >= ps.length - 1)}</div>`;
    }
    function thumbsHtml() {
        const ps = pagesOf(), sp = spreadOf(curIndex());
        const items = ps.map((p, i) => {
            const lab = J.pageLabel(p, trip());
            return `<li class="jb-th${sp.includes(i) ? ' is-open' : ''}" data-th="${esc(p.id)}" draggable="${canEdit()}">
                <span class="jb-grip" aria-hidden="true">${TB.icon('grip', 16)}</span>
                <button type="button" class="jb-th-open" data-open="${esc(p.id)}" data-fk="th-${esc(p.id)}" aria-label="Open page ${i + 1}: ${esc(lab)}"${sp.includes(i) ? ' aria-current="true"' : ''}><span class="jb-th-art">${J.renderPage(p, trip(), tplOf(), {})}</span><span class="jb-th-lab"><strong>${i + 1}</strong> ${esc(lab)}</span></button>
                <button type="button" class="btn btn-icon btn-sm btn-ghost jb-th-more" data-pmenu="${esc(p.id)}" data-fk="pm-${esc(p.id)}" aria-label="Actions for page ${i + 1}" aria-haspopup="true" aria-expanded="false">${TB.icon('more', 18)}</button></li>`;
        }).join('');
        return `<div class="jb-th-head"><span class="label">Pages</span><span class="label">${ps.length}</span></div><ol class="jb-th-list">${items}</ol>
            <button type="button" class="btn jb-add" data-addpage data-fk="addpage"${canEdit() ? '' : ' disabled'}>${TB.icon('plus', 18)} Add page</button>`;
    }
    function panelHtml() {
        const tabs = [['elements', 'Elements'], ['photos', 'Photos'], ['text', 'Text'], ['layout', 'Layout']];
        const tl = `<div class="jb-tabs" role="tablist" aria-label="Editor panels">${tabs.map(([id, n]) => `<button type="button" role="tab" id="jb-tab-${id}" aria-selected="${tab === id}" aria-controls="jb-panel" tabindex="${tab === id ? 0 : -1}" data-tab="${id}" data-fk="tab-${id}">${n}</button>`).join('')}</div>`;
        const t = trip(), j = t.journal;
        let body = '';
        if (tab === 'photos') {
            const used = usedPhotos();
            const list = j.photos.filter((p) => dayFilter === 'all' || p.dayId === dayFilter);
            const shown = showAll || dayFilter !== 'all' ? list : list.slice(0, 12);
            const chips = [['all', 'All'], ...t.days.map((d, i) => [d.id, 'Day ' + (i + 1)])].map(([id, n]) => `<button type="button" class="chip" aria-pressed="${dayFilter === id}" data-dayf="${esc(id)}" data-fk="df-${esc(id)}">${n}</button>`).join('');
            const grid = shown.map((p) => {
                const di = t.days.findIndex((d) => d.id === p.dayId);
                return `<button type="button" class="jb-ph" data-photo="${esc(p.id)}" data-fk="ph-${esc(p.id)}" draggable="true" aria-label="Place photo: ${esc(p.caption)}${used.has(p.id) ? ' (already used)' : ''}" title="${esc(p.caption)}">${J.scene(p.scene, '')}${di >= 0 ? `<span class="jb-ph-day" style="background:${TB.calc.dayColor(di)}">D${di + 1}</span>` : ''}${used.has(p.id) ? `<span class="jb-ph-used" aria-hidden="true">${TB.icon('check', 14)}</span>` : ''}</button>`;
            }).join('');
            body = `<p class="label">Trip photos · ${list.length}</p><p class="muted small">Drag a photo onto the page, or select a slot and click a photo.</p><div class="jb-chips">${chips}</div>
                <div class="jb-ph-grid">${grid || '<p class="muted small">No photos for this day.</p>'}</div>
                ${!showAll && dayFilter === 'all' && list.length > 12 ? `<button type="button" class="link-btn" data-showall>Show all ${list.length} photos</button>` : ''}
                <hr class="divider"><p class="label">Photo layouts</p>${layoutBtns(['1', '2', '3', '4'])}`;
        } else if (tab === 'text') {
            const ents = j.entries.map((e) => { const u = TB.store.user(e.authorId); return `<button type="button" class="jb-ent" data-entry="${esc(e.id)}" data-fk="en-${esc(e.id)}"><strong>${esc(u ? u.name : 'Someone')}</strong><span class="small muted">${esc(e.text.slice(0, 70))}…</span></button>`; }).join('');
            body = `<p class="label">Add to the selected slot</p><p class="muted small">Select an empty slot first, or the first free slot is used.</p>
                <div class="jb-addlist"><button type="button" class="btn" data-addtext="text" draggable="true" data-fk="add-text">${TB.icon('text', 18)} Text block</button><button type="button" class="btn" data-addtext="quote" draggable="true" data-fk="add-quote">${TB.icon('quote', 18)} Quote</button><button type="button" class="btn" data-addtext="title" draggable="true" data-fk="add-title">${TB.icon('edit', 18)} Title</button></div>
                <hr class="divider"><p class="label">Journal entries</p><div class="jb-ents">${ents || '<p class="muted small">No entries in the trip yet.</p>'}</div>`;
        } else if (tab === 'elements') {
            body = `<p class="label">Maps and stop lists</p><p class="muted small">Add a route map or the stops of a day to the selected slot.</p><div class="jb-addlist">${t.days.map((d, i) => `<div class="jb-el-row"><span class="jb-dot" style="background:${TB.calc.dayColor(i)}"></span><strong>Day ${i + 1}</strong>
                <button type="button" class="btn btn-sm" data-addel="map" data-day="${esc(d.id)}" draggable="true" data-fk="el-map-${esc(d.id)}">Map</button><button type="button" class="btn btn-sm" data-addel="stops" data-day="${esc(d.id)}" draggable="true" data-fk="el-stops-${esc(d.id)}">Stops</button></div>`).join('') || '<p class="muted small">No days in the itinerary.</p>'}</div>`;
        } else {
            body = `<p class="label">Layout of this page</p><p class="muted small">Existing blocks keep their order.</p>${layoutBtns(['1', '2', '3', '4', 'text'])}`;
        }
        return `${tl}<div class="jb-panel-body" role="tabpanel" id="jb-panel" aria-labelledby="jb-tab-${tab}" tabindex="0">${body}</div>`;
    }
    function layoutBtns(ids) {
        const pg = actPage();
        return `<div class="jb-layouts">${ids.map((id) => {
            const rects = J.LAYOUTS[id].map((r) => `<span style="left:${r[0]}%;top:${r[1]}%;width:${r[2] - 2}%;height:${r[3] - 2}%"></span>`).join('');
            return `<button type="button" class="jb-lay" data-layout="${id}" data-fk="lay-${id}" aria-pressed="${!!pg && pg.layout === id}" aria-label="${J.LAYOUT_NAMES[id]}"><span class="jb-lay-art">${rects}</span><span>${id === 'text' ? 'Text' : id}</span></button>`;
        }).join('')}</div>`;
    }
    function printHtml() {
        const t = tplOf();
        return `<div class="jb-print" aria-hidden="true" style="--pw:${t.w}mm;--ph:${t.h}mm">${pagesOf().map((p) => `<div class="jb-print-page">${J.renderPage(p, trip(), t, {})}</div>`).join('')}</div>`;
    }
    function statusText() {
        if (!savedAt) return 'All changes saved';
        const m = Math.floor((Date.now() - savedAt) / 60000);
        return m < 1 ? 'Saved · just now' : `Saved · ${m} min ago`;
    }
    function pageSizeStyle() {
        let st = document.getElementById('jb-page-size');
        if (!st) { st = document.createElement('style'); st.id = 'jb-page-size'; document.head.appendChild(st); }
        const t = tplOf(); st.textContent = `@page { size: ${t.w}mm ${t.h}mm; margin: 0; }`;
    }
    function toolbarHtml() {
        const ed = canEdit();
        return `<div class="card jb-bar no-print" role="toolbar" aria-label="Editor toolbar">
            <button type="button" class="btn btn-icon" data-undo aria-label="Undo" title="Undo"${undoStack.length && ed ? '' : ' disabled'}>${TB.icon('undo')}</button>
            <button type="button" class="btn btn-icon" data-redo aria-label="Redo" title="Redo"${redoStack.length && ed ? '' : ' disabled'}>${TB.icon('redo')}</button>
            <span class="jb-sep"></span>
            <button type="button" class="btn btn-icon" data-zoom="-1" aria-label="Zoom out" title="Zoom out"${zoom <= ZOOMS[0] ? ' disabled' : ''}>${TB.icon('zoomout')}</button>
            <span class="jb-zoom num" aria-live="polite" aria-label="Zoom">${zoom} %</span>
            <button type="button" class="btn btn-icon" data-zoom="1" aria-label="Zoom in" title="Zoom in"${zoom >= ZOOMS[ZOOMS.length - 1] ? ' disabled' : ''}>${TB.icon('zoomin')}</button>
            <span class="spacer"></span><span class="jb-status small muted" data-status role="status">${TB.icon('check', 16)} <span>${statusText()}</span></span>
            <button type="button" class="btn" data-preview>${TB.icon('eye')} Preview</button>
            <button type="button" class="btn btn-primary" data-print>${TB.icon('printer')} Print / Export PDF</button></div>`;
    }

    let lastFocus = null;
    function drawZones(zones) {
        if (!main) return;
        const fk = document.activeElement && document.activeElement.closest && document.activeElement.closest('[data-fk]');
        const key = fk ? fk.dataset.fk : lastFocus;
        const set = (sel, html) => { const el = main.querySelector(sel); if (el) el.innerHTML = html; };
        if (zones.includes('bar')) { const el = main.querySelector('.jb-bar-zone'); if (el) el.innerHTML = toolbarHtml(); }
        if (zones.includes('thumbs')) set('.jb-thumbs', thumbsHtml());
        if (zones.includes('stage')) set('.jb-centre', stageHtml());
        if (zones.includes('panel')) set('.jb-panel', panelHtml());
        if (zones.includes('print')) { const el = main.querySelector('.jb-print-zone'); if (el) el.innerHTML = printHtml(); }
        pageSizeStyle();
        const open = main.querySelector('.jb-th.is-open'); void open;
        if (key) { const el = main.querySelector(`[data-fk="${CSS.escape(key)}"]`); if (el) el.focus({ preventScroll: true }); }
        lastFocus = null;
    }
    const ALL = ['bar', 'thumbs', 'stage', 'panel', 'print'];
    function redrawAll(focusKey) { lastFocus = focusKey || null; drawZones(ALL); }

    function render(m, c) {
        main = m; cx = c; tripId = c.trip.id; uid = c.uid;
        const t = c.trip, j = t.journal;
        const ps = j.pages || [];
        if (!ps.length) {
            m.innerHTML = `${J.head(t, 'Step 3 of 3 · Edit and print')}${J.stepper(t, 3)}<div class="empty"><strong>No pages yet</strong><span>${j.templateId ? 'Import your trip to build the pages first.' : 'Choose a template and import your trip to build the pages.'}</span>
                <a class="btn btn-primary" href="${TB.util.href(j.templateId ? 'journal-import.html' : 'journal.html', { trip: t.id })}">${j.templateId ? 'Import your trip' : 'Choose a template'}</a></div>`;
            return;
        }
        if (suppress) { suppress = false; drawZones(['thumbs', 'print', 'bar']); return; }
        if (!m.querySelector('.jb-editor')) {
            m.innerHTML = `${J.head(t, 'Step 3 of 3 · Edit and print')}${J.stepper(t, 3)}<div class="jb-bar-zone"></div>
                <div class="jb-editor"><aside class="card jb-thumbs" aria-label="Pages"></aside><section class="jb-centre" aria-label="Open pages"></section><aside class="card jb-panel" aria-label="Add to the page"></aside></div><div class="jb-print-zone"></div>`;
        }
        const nav = m.querySelector('nav[aria-label="Journal steps"]'); if (nav) nav.outerHTML = J.stepper(t, 3);
        drawZones(ALL);
        if (editingBlock) {
            const el = m.querySelector(`[data-block="${CSS.escape(editingBlock)}"] [data-edit]`);
            if (el) { el.focus(); const r = document.createRange(); r.selectNodeContents(el); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
        }
    }
    const rerun = () => { if (cx) render(main, cx); };

    /* ---- preview (read-only full screen) ---- */
    function openPreview(opener) {
        const t = tplOf();
        const el = document.createElement('div');
        el.className = 'jb-preview-screen';
        el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Journal preview');
        el.innerHTML = `<div class="jb-pv-bar"><strong>Preview · ${TB.util.plural(pagesOf().length, 'page', 'pages')} · ${esc(t.format)}</strong><button type="button" class="btn btn-sm" data-pv-close>${TB.icon('x', 16)} Close preview</button></div>
            <div class="jb-pv-body">${pagesOf().map((p, i) => `<figure class="jb-pv-page" style="--pw:${t.w};--ph:${t.h}">${J.renderPage(p, trip(), t, {})}<figcaption class="small">Page ${i + 1}</figcaption></figure>`).join('')}</div>`;
        document.body.appendChild(el); document.body.style.overflow = 'hidden';
        const close = () => { el.remove(); document.body.style.overflow = ''; document.removeEventListener('keydown', onKey, true); if (opener && opener.focus) opener.focus(); };
        const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } if (e.key === 'Tab') { e.preventDefault(); el.querySelector('[data-pv-close]').focus(); } };
        document.addEventListener('keydown', onKey, true);
        el.querySelector('[data-pv-close]').addEventListener('click', close);
        el.querySelector('[data-pv-close]').focus();
    }
    function print() {
        TB.store.update((s) => { s.trips.find((t) => t.id === tripId).journal.printedAt = TB.store.now(); }, { trip: tripId, activity: 'exported the journal as PDF' });
        window.print();
    }

    /* ---- photo popover for "Replace" ---- */
    function replacePhoto(anchor) {
        const pg = actPage(), b = blockAt(pg, selSlot); if (!b || b.type !== 'photo') return;
        const used = usedPhotos();
        const html = `<div class="jb-pop"><p class="label">Replace with</p><div class="jb-ph-grid">${trip().journal.photos.map((p) => `<button type="button" class="jb-ph" data-pick="${esc(p.id)}" aria-label="${esc(p.caption)}" title="${esc(p.caption)}">${J.scene(p.scene, '')}${used.has(p.id) ? `<span class="jb-ph-used" aria-hidden="true">${TB.icon('check', 14)}</span>` : ''}</button>`).join('')}</div></div>`;
        const pop = TB.ui.popover(anchor, html, { className: 'jb-popover' });
        const pageId = pg.id, slot = selSlot;
        pop.el.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-pick]'); if (!btn) return;
            const photo = trip().journal.photos.find((p) => p.id === btn.dataset.pick);
            commit((ps) => { const bl = blockAt(ps.find((p) => p.id === pageId), slot); if (bl) { bl.photoId = photo.id; if (photo.dayId) bl.dayId = photo.dayId; delete bl.text; } });
            pop.close(); redrawAll('slot-' + slot);
        });
        const f = pop.el.querySelector('[data-pick]'); if (f) f.focus();
    }
    async function editCaption() {
        const pg = actPage(), b = blockAt(pg, selSlot); if (!b) return;
        const p = trip().journal.photos.find((x) => x.id === b.photoId);
        const v = await TB.ui.edit({ title: 'Photo caption', fields: [{ name: 'text', label: 'Caption', value: b.text != null ? b.text : (p ? p.caption : '') }], submitLabel: 'Save caption' });
        if (!v) return;
        commit((ps) => { const bl = blockAt(ps.find((x) => x.id === pg.id), selSlot); if (bl) bl.text = v.text; });
        redrawAll('slot-' + selSlot);
    }
    function startEdit() {
        const pg = actPage(), b = blockAt(pg, selSlot); if (!b || !['title', 'text', 'quote'].includes(b.type)) return;
        editingBlock = b.id; rerun();
    }
    function pageMenu(anchor, id) {
        const ps = pagesOf(), i = ps.findIndex((p) => p.id === id), ed = canEdit();
        const items = [];
        if (ed && i > 0) items.push({ label: 'Move up', icon: 'up', onSelect: () => { movePage(id, i - 1); redrawAll('th-' + id); } });
        if (ed && i < ps.length - 1) items.push({ label: 'Move down', icon: 'down', onSelect: () => { movePage(id, i + 1); redrawAll('th-' + id); } });
        if (ed) { items.push({ label: 'Duplicate page', icon: 'copy', onSelect: () => { duplicatePage(id); redrawAll(); } }); items.push({ label: 'Delete page', icon: 'trash', danger: true, onSelect: () => { deletePage(id); redrawAll(); } }); }
        if (items.length) TB.ui.menu(anchor, items);
    }

    TB.shell.trip('journal', (m, c) => {
        render(m, c);
        if (!c.first) return;
        const on = (ev, sel, fn) => TB.util.on(m, ev, sel, fn);
        setInterval(() => { const s = m.querySelector('[data-status] span'); if (s) s.textContent = statusText(); }, 20000);
        const stageKey = () => (selSlot != null ? 'slot-' + selSlot : null);

        on('click', '[data-undo]', () => { undo(); redrawAll(); });
        on('click', '[data-redo]', () => { redo(); redrawAll(); });
        on('click', '[data-zoom]', (e, b) => { const i = ZOOMS.indexOf(zoom) + Number(b.dataset.zoom); zoom = ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, i))]; redrawAll(); });
        on('click', '[data-preview]', (e, b) => openPreview(b));
        on('click', '[data-print]', () => print());
        on('click', '[data-spread]', (e, b) => { const ps = pagesOf(), sp = spreadOf(curIndex()); const k = Number(b.dataset.spread) < 0 ? sp[0] - 1 : sp[sp.length - 1] + 1; if (ps[k]) { curId = ps[k].id; select(null, null); redrawAll(); } });
        /* pages list */
        on('click', '[data-open]', (e, b) => { curId = b.dataset.open; select(null, null); redrawAll(); });
        on('click', '[data-pmenu]', (e, b) => pageMenu(b, b.dataset.pmenu));
        on('click', '[data-addpage]', (e, b) => {
            TB.ui.menu(b, ['1', '2', '3', '4', 'text', 'day'].map((l) => ({ label: l === 'text' || l === 'day' ? J.LAYOUT_NAMES[l] : `Page with ${J.LAYOUT_NAMES[l]}`, icon: 'layout', onSelect: () => { addPage(l); redrawAll(); } })));
        });
        on('keydown', '[data-open]', (e, b) => {
            if (!e.altKey || !['ArrowUp', 'ArrowDown'].includes(e.key)) return;
            e.preventDefault();
            const id = b.dataset.open, i = pagesOf().findIndex((p) => p.id === id);
            if (movePage(id, i + (e.key === 'ArrowUp' ? -1 : 1))) redrawAll('th-' + id);
        });
        /* tabs */
        on('click', '[data-tab]', (e, b) => { tab = b.dataset.tab; redrawAll('tab-' + tab); });
        on('keydown', '[data-tab]', (e, b) => {
            const ids = ['elements', 'photos', 'text', 'layout']; const k = ids.indexOf(b.dataset.tab);
            const n = e.key === 'ArrowRight' ? (k + 1) % 4 : e.key === 'ArrowLeft' ? (k + 3) % 4 : e.key === 'Home' ? 0 : e.key === 'End' ? 3 : -1;
            if (n < 0) return; e.preventDefault(); tab = ids[n]; redrawAll('tab-' + tab);
        });
        on('click', '[data-dayf]', (e, b) => { dayFilter = b.dataset.dayf; redrawAll('df-' + dayFilter); });
        on('click', '[data-showall]', () => { showAll = true; redrawAll(); });
        on('click', '[data-photo]', (e, b) => {
            if (!canEdit()) return;
            const p = trip().journal.photos.find((x) => x.id === b.dataset.photo);
            addProto({ type: 'photo', photoId: p.id, dayId: p.dayId });
        });
        on('click', '[data-addtext]', (e, b) => addProto(textProto(b.dataset.addtext)));
        on('click', '[data-entry]', (e, b) => {
            const en = trip().journal.entries.find((x) => x.id === b.dataset.entry), u = TB.store.user(en.authorId), d = trip().days.find((x) => x.id === en.dayId);
            addProto({ type: 'text', variant: 'entry', dayId: en.dayId, text: `${u ? u.name : 'Someone'} · ${d ? TB.util.date(d.date, { weekday: false }) + ', ' : ''}${en.time}\n${en.text}` });
        });
        on('click', '[data-addel]', (e, b) => addProto({ type: b.dataset.addel, dayId: b.dataset.day }));
        on('click', '[data-layout]', (e, b) => { applyLayout(b.dataset.layout); redrawAll('lay-' + b.dataset.layout); });
        /* block tools */
        on('click', '[data-act]', (e, b) => {
            e.stopPropagation();
            const a = b.dataset.act;
            if (a === 'replace') replacePhoto(b);
            else if (a === 'caption') editCaption();
            else if (a === 'edit') startEdit();
            else if (a === 'prev') { moveBlockBy(-1); redrawAll('tool-prev'); }
            else if (a === 'next') { moveBlockBy(1); redrawAll('tool-next'); }
            else if (a === 'del') { deleteBlock(); selSlot = null; redrawAll(); }
        });
        /* selecting slots */
        on('click', '.jb-slot', (e, s) => {
            if (e.target.closest('[data-act]') || e.target.closest('[data-edit][contenteditable]')) return;
            const pgEl = s.closest('.jb-page'); if (!pgEl) return;
            select(pgEl.dataset.page, Number(s.dataset.slot)); redrawAll('slot-' + s.dataset.slot);
        });
        on('dblclick', '.jb-slot', () => startEdit());
        on('keydown', '.jb-slot', (e, s) => {
            if (e.target !== s) return;
            const pgEl = s.closest('.jb-page'), slot = Number(s.dataset.slot);
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (selSlot === slot && selPage === pgEl.dataset.page) startEdit(); else { select(pgEl.dataset.page, slot); redrawAll('slot-' + slot); } }
            else if ((e.key === 'Delete' || e.key === 'Backspace') && selSlot === slot) { e.preventDefault(); deleteBlock(); selSlot = null; redrawAll(); }
            else if (e.key === 'Escape') { select(null, null); redrawAll(); }
        });
        /* inline text editing: saved on blur */
        m.addEventListener('keydown', (e) => {
            const el = e.target.closest && e.target.closest('[data-edit][contenteditable]'); if (!el) return;
            if (e.key === 'Escape') { cancelEdit = true; el.blur(); }
            else if (e.key === 'Enter' && el.classList.contains('jb-title')) { e.preventDefault(); el.blur(); }
        });
        m.addEventListener('focusout', (e) => {
            const el = e.target.closest && e.target.closest('[data-edit][contenteditable]'); if (!el || !editingBlock) return;
            const bid = editingBlock, text = el.innerText.replace(/\n+$/, ''), cancel = cancelEdit;
            editingBlock = null; cancelEdit = false;
            const pg = pagesOf().find((p) => p.blocks.some((b) => b.id === bid));
            const slotEl = el.closest('.jb-slot');
            el.removeAttribute('contenteditable'); const blk = el.closest('.jb-block'); if (blk) blk.setAttribute('draggable', 'true');
            if (cancel) { const b = pg && pg.blocks.find((x) => x.id === bid); if (b) el.textContent = b.text || ''; return; }
            suppress = true;
            const changed = commit((ps) => { const p = ps.find((x) => x.id === (pg && pg.id)); const b = p && p.blocks.find((x) => x.id === bid); if (b) b.text = text; });
            suppress = false;
            if (changed) drawZones(['thumbs', 'print', 'bar']);
            void slotEl;
        });
        /* ---- drag and drop ---- */
        const slotOf = (t) => t.closest && t.closest('.jb-slot');
        const clearDrop = () => m.querySelectorAll('.drop-target').forEach((x) => x.classList.remove('drop-target'));
        m.addEventListener('dragstart', (e) => {
            if (!canEdit()) { e.preventDefault(); return; }
            const th = e.target.closest && e.target.closest('.jb-th'), blk = e.target.closest && e.target.closest('.jb-block[data-block]'), ph = e.target.closest && e.target.closest('[data-photo]'), ad = e.target.closest && e.target.closest('[data-addtext],[data-addel]');
            if (blk && blk.closest('.jb-slot')) {
                const s = blk.closest('.jb-slot');
                drag = { kind: 'block', pageId: s.closest('.jb-page').dataset.page, slot: Number(s.dataset.slot) };
            } else if (ph) { const p = trip().journal.photos.find((x) => x.id === ph.dataset.photo); drag = { kind: 'new', proto: { type: 'photo', photoId: p.id, dayId: p.dayId } }; }
            else if (ad) drag = { kind: 'new', proto: ad.dataset.addtext ? textProto(ad.dataset.addtext) : { type: ad.dataset.addel, dayId: ad.dataset.day } };
            else if (th) drag = { kind: 'page', id: th.dataset.th };
            else return;
            e.dataTransfer.effectAllowed = 'move';
            try { e.dataTransfer.setData('text/plain', drag.kind); } catch (err) { /* ignore */ }
            const src = e.target; setTimeout(() => src.classList && src.classList.add('is-dragging'), 0);
        });
        m.addEventListener('dragover', (e) => {
            if (!drag) return;
            const s = slotOf(e.target), th = e.target.closest && e.target.closest('.jb-th');
            if ((s && drag.kind !== 'page') || (th && drag.kind === 'page')) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; clearDrop(); (s || th).classList.add('drop-target'); }
        });
        m.addEventListener('dragleave', (e) => { const t = e.target.closest && (e.target.closest('.jb-slot') || e.target.closest('.jb-th')); if (t && !t.contains(e.relatedTarget)) t.classList.remove('drop-target'); });
        m.addEventListener('drop', (e) => {
            if (!drag) return;
            const d = drag; drag = null; clearDrop();
            const s = slotOf(e.target), th = e.target.closest && e.target.closest('.jb-th');
            if (d.kind === 'page' && th) { e.preventDefault(); const to = pagesOf().findIndex((p) => p.id === th.dataset.th); movePage(d.id, to); redrawAll('th-' + d.id); return; }
            if (!s || d.kind === 'page') return;
            e.preventDefault();
            const pageId = s.closest('.jb-page').dataset.page, slot = Number(s.dataset.slot);
            if (d.kind === 'block') { if (d.pageId !== pageId || d.slot !== slot) swapBlocks(d.pageId, d.slot, pageId, slot); }
            else place(pageId, slot, d.proto);
            redrawAll('slot-' + slot);
        });
        m.addEventListener('dragend', () => { drag = null; clearDrop(); m.querySelectorAll('.is-dragging').forEach((x) => x.classList.remove('is-dragging')); });
    });
    function textProto(kind) {
        return { text: { type: 'text', text: 'Write something about this moment…' }, quote: { type: 'quote', text: '“A line worth remembering.”' }, title: { type: 'title', text: 'A new title' } }[kind];
    }
});
