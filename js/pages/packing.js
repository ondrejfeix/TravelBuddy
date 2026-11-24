/**
 * Packing list page (packing.html). Uses TB.shell.trip('packing'), TB.perm (canManagePacking,
 * canSuggest, canAssign), TB.calc (packing, itemStatus, canCheck), TB.ui (avatarStack, popover,
 * menu, edit, confirm, toast) and TB.store.update for every change (with activity + undo).
 * UI-only state (filter via URL hash, search text, closed categories, open drawers, open popover)
 * lives outside the render function so it survives the shell's re-render after each store change.
 */
TB.page('packing', () => {
    const { esc, qs, qsa, on } = TB.util;
    let cur = null;                 // latest ctx
    let q = '';                     // search text
    const closed = new Set();       // collapsed category ids
    const drawers = new Set();      // item ids whose description drawer is open
    let pop = null;                 // { close, itemId }
    let redraw = () => {};
    let toTop = false;

    const filter = () => (location.hash === '#mine' ? 'mine' : 'all');
    const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const users = (ids) => ids.map((id) => TB.store.user(id)).filter(Boolean);
    const names = (ids) => users(ids).map((u) => u.name).join(', ');
    const pk = (s) => s.trips.find((t) => t.id === cur.trip.id).packing;

    function teamText(item) {
        const st = TB.calc.itemStatus(item);
        if (st.state === 'unassigned') return 'Nobody assigned yet';
        if (st.state === 'full') return `Packed by everyone assigned (${st.total} of ${st.total})`;
        if (st.state === 'none') return `Not packed yet - 0 of ${st.total} assigned`;
        return `Packed by ${names(item.packedBy.filter((u) => item.assignees.includes(u)))} - ${st.done} of ${st.total} assigned`;
    }
    function checkLabel(item, uid) {
        if (TB.calc.canCheck(item, uid)) return `${(item.packedBy || []).includes(uid) ? 'You packed this.' : 'You have not packed this yet.'} Team: ${teamText(item)}.`;
        if (!(item.assignees || []).length) return 'Nobody is assigned - assign yourself to check it off.';
        return `Assigned to ${names(item.assignees)} - only they can check it off. Team: ${teamText(item)}.`;
    }

    function itemHtml(item, ctx) {
        const { uid, trip, isManager } = ctx;
        const st = TB.calc.itemStatus(item);
        const can = TB.calc.canCheck(item, uid);
        const mine = (item.packedBy || []).includes(uid);
        const open = drawers.has(item.id);
        const assigned = users(item.assignees || []);
        const label = checkLabel(item, uid);
        const avLabel = assigned.length ? `Assigned: ${assigned.map((u) => u.name + (item.packedBy.includes(u.id) ? ' - packed' : '')).join(', ')}. Change assignment` : 'Assign people';
        const canAssign = TB.perm.canAssign(trip, uid);
        const right = assigned.length
            ? `<button type="button" class="pk-av" data-assign="${esc(item.id)}" data-focus="assign:${esc(item.id)}" aria-haspopup="true" aria-expanded="false" aria-label="${esc(avLabel)}" title="${esc(avLabel)}"${canAssign ? '' : ' disabled'}>${TB.ui.avatarStack(assigned, { max: 3, size: 28, packedIds: item.packedBy || [] })}</button>`
            : `<button type="button" class="btn btn-sm" data-assign="${esc(item.id)}" data-focus="assign:${esc(item.id)}" aria-haspopup="true" aria-expanded="false" style="border-radius:999px"${canAssign ? '' : ' disabled'}>Assign</button>`;
        const more = isManager ? `<button type="button" class="btn btn-icon btn-sm btn-ghost" data-more="${esc(item.id)}" data-focus="more:${esc(item.id)}" aria-haspopup="true" aria-expanded="false" aria-label="More actions for ${esc(item.name)}">${TB.icon('more', 18)}</button>` : '';
        return `<li class="pk-item${st.state === 'full' ? ' is-packed' : ''}${open ? ' is-open' : ''}" data-item="${esc(item.id)}">
            <div class="pk-row">
                <button type="button" class="pk-check" role="checkbox" aria-checked="${mine && can}" data-check="${esc(item.id)}" data-focus="chk:${esc(item.id)}" aria-label="${esc(label)}" title="${esc(label)}"${can ? '' : ' disabled'}>${mine && can ? TB.icon('check', 14) : ''}</button>
                <button type="button" class="pk-main" data-toggle="${esc(item.id)}" data-focus="toggle:${esc(item.id)}" aria-expanded="${open}"><span class="pk-name">${esc(item.name)}</span><span class="pk-desc">${assigned.length ? esc(item.description || '') : 'Nobody assigned'}</span></button>
                ${right}${more}
            </div>
            ${open ? `<div class="pk-drawer"><p>${item.description ? esc(item.description) : '<span class="muted">No description.</span>'}</p><p class="small">${assigned.length ? 'Assigned: ' + esc(names(item.assignees)) : 'Nobody assigned yet.'}</p></div>` : ''}
        </li>`;
    }

    function listHtml(ctx) {
        const { trip, uid, isManager } = ctx;
        const f = filter(), nq = norm(q.trim());
        const cats = trip.packing.categories;
        if (!cats.length) return `<div class="empty"><strong>No categories yet</strong><span>${isManager ? 'Add a category to start the list.' : 'The organisers have not set up the list yet.'}</span>${isManager ? '<button type="button" class="btn btn-primary" data-add-cat>Add category</button>' : ''}</div>`;
        if (f === 'mine' && !trip.packing.items.some((i) => TB.calc.canCheck(i, uid))) return `<div class="empty"><strong>Nothing is assigned to you yet.</strong><span>Switch to "All" and assign yourself to items.</span></div>`;
        let shown = 0;
        const html = cats.map((c, ci) => {
            let all = trip.packing.items.filter((i) => i.categoryId === c.id);
            if (f === 'mine') all = all.filter((i) => TB.calc.canCheck(i, uid));
            let items = all;
            if (nq) items = all.filter((i) => norm(i.name).includes(nq) || norm(i.description).includes(nq));
            if ((f === 'mine' || nq) && !items.length) return '';
            shown += items.length || 1;
            const open = nq ? true : !closed.has(c.id);
            const done = f === 'mine' ? all.filter((i) => (i.packedBy || []).includes(uid)).length : all.filter((i) => TB.calc.itemStatus(i).state === 'full').length;
            const menu = isManager ? `<button type="button" class="btn btn-icon btn-sm btn-ghost" data-catmenu="${esc(c.id)}" data-focus="catmenu:${esc(c.id)}" aria-haspopup="true" aria-expanded="false" aria-label="Category actions for ${esc(c.name)}">${TB.icon('more', 18)}</button>` : '';
            const body = !open ? '' : items.length
                ? `<ul class="pk-list">${items.map((i) => itemHtml(i, ctx)).join('')}</ul>`
                : `<div class="pk-empty-row"><span>No items yet</span>${isManager ? `<button type="button" class="btn btn-sm" data-add-in="${esc(c.id)}">${TB.icon('plus', 16)}Add item</button>` : ''}</div>`;
            const addRow = open && items.length && isManager && !nq ? `<div class="pk-empty-row" style="padding:8px 12px;justify-content:flex-start"><button type="button" class="btn btn-sm btn-ghost" data-add-in="${esc(c.id)}">${TB.icon('plus', 16)}Add item</button></div>` : '';
            return `<section class="card card-flush pk-cat${open ? ' is-open' : ''}" aria-label="${esc(c.name)}" data-cat="${esc(c.id)}">
                <div class="pk-cat-top"><h2><button type="button" class="pk-cat-toggle" data-cat-toggle="${esc(c.id)}" data-focus="cat:${esc(c.id)}" aria-expanded="${open}"><span class="pk-cat-name">${esc(c.name)}</span><span class="pk-cat-count">${done} / ${all.length} packed</span><span class="pk-chev">${TB.icon('down', 18)}</span></button></h2>${menu}</div>
                ${body}${addRow}</section>`;
        }).join('');
        if (!shown) return `<div class="empty"><strong>No items found</strong><span>Nothing matches "${esc(q.trim())}".</span></div>`;
        return html;
    }

    function suggestionsHtml(ctx) {
        const { trip } = ctx;
        const pend = (trip.packing.suggestions || []).filter((s) => s.status === 'pending');
        if (!ctx.isManager || !pend.length) return '';
        return `<section class="card pk-sugg" aria-label="Suggestions"><div class="card-head"><h2>Suggestions (${pend.length})</h2></div>${pend.map((s) => {
            const by = TB.store.user(s.by);
            const cat = trip.packing.categories.find((c) => c.id === s.categoryId);
            return `<div class="pk-sugg-row" data-sugg="${esc(s.id)}"><div class="pk-sugg-info"><strong>${esc(s.name)}</strong>${s.description ? `<span class="small muted">${esc(s.description)}</span>` : ''}<span class="pk-sugg-by">${cat ? `<span class="chip">${esc(cat.name)}</span>` : ''}${by ? TB.ui.avatar(by, { size: 22 }) + 'Suggested by ' + esc(by.name) : ''}</span></div>
                <button type="button" class="btn btn-sm btn-primary" data-approve="${esc(s.id)}" data-focus="appr:${esc(s.id)}">Approve</button><button type="button" class="btn btn-sm" data-decline="${esc(s.id)}">Decline</button></div>`;
        }).join('')}</section>`;
    }

    function render(main, ctx) {
        cur = ctx;
        redraw = () => render(main, Object.assign({}, cur, { first: false }));
        const { trip, me, uid, isManager } = ctx;
        // keep focus + scroll
        const ae = document.activeElement;
        const fkey = ae && main.contains(ae) && ae.dataset ? ae.dataset.focus || (ae.id === 'pk-search' ? 'search' : (ae.dataset.filter ? 'filter:' + ae.dataset.filter : null)) : null;
        const sel = ae && ae.id === 'pk-search' ? [ae.selectionStart, ae.selectionEnd] : null;
        const sy = window.scrollY;

        const p = TB.calc.packing(trip, uid);
        const canSuggest = TB.perm.canSuggest(trip, uid) && !isManager;
        const actions = `<div class="search pk-search"><label class="sr-only" for="pk-search">Search items</label>${TB.icon('search', 18)}<input id="pk-search" class="input" type="search" placeholder="Search items" autocomplete="off" value="${esc(q)}"></div>`
            + (isManager ? `<button type="button" class="btn" data-add-cat>${TB.icon('plus', 18)}Add category</button><button type="button" class="btn btn-primary" data-add-item>${TB.icon('plus', 18)}Add item</button>` : '')
            + (canSuggest ? `<button type="button" class="btn btn-primary" data-suggest>${TB.icon('bulb', 18)}Suggest item</button>` : '');
        const f = filter();
        main.innerHTML = TB.shell.pageHead({ eyebrow: trip.name, title: 'Packing list', sub: `${p.packed} of ${p.total} packed by the team · ${p.minePacked} of ${p.mine} of your items`, actions })
            + suggestionsHtml(ctx)
            + `<div class="pk-tools"><div class="segmented" role="group" aria-label="Filter"><button type="button" data-filter="all" aria-pressed="${f === 'all'}">All</button><button type="button" data-filter="mine" aria-pressed="${f === 'mine'}">Mine</button></div>
                <span class="pk-caption">${f === 'mine' ? TB.ui.avatar(me, { size: 22 }) + 'Assigned to ' + esc(me.name) : 'The whole team'}<span aria-hidden="true">·</span><span class="pk-legend-dot">${TB.icon('check', 10)}</span>on an avatar = packed</span></div>
            <div class="pk-wrap" id="pk-wrap">${listHtml(ctx)}</div>`;

        if (toTop) { window.scrollTo(0, 0); toTop = false; } else window.scrollTo(0, sy);
        if (fkey) {
            const el = fkey === 'search' ? qs('#pk-search', main) : qsa('[data-focus]', main).find((e) => e.dataset.focus === fkey) || (fkey.startsWith('filter:') ? qs(`[data-filter="${fkey.slice(7)}"]`, main) : null);
            if (el) { el.focus({ preventScroll: true }); if (sel && el.setSelectionRange) try { el.setSelectionRange(sel[0], sel[1]); } catch (e) { /* ignore */ } }
        }
        if (ctx.first) bind(main);
    }

    /* ---------- actions ---------- */
    function catOptions(trip) { return trip.packing.categories.map((c) => ({ value: c.id, label: c.name })); }
    function members(trip) { return trip.members.filter((m) => m.status === 'joined').map((m) => TB.store.user(m.userId)).filter(Boolean); }

    async function addItem(catId) {
        const { trip, uid } = cur;
        if (!TB.perm.canManagePacking(trip, uid)) return;
        if (!trip.packing.categories.length) { TB.ui.toast('Add a category first'); return; }
        const r = await TB.ui.edit({ title: 'Add item', submitLabel: 'Add item', fields: [
            { name: 'name', label: 'Name', required: true, placeholder: 'e.g. Sunscreen' },
            { name: 'description', label: 'Description', type: 'textarea' },
            { name: 'categoryId', label: 'Category', type: 'select', options: catOptions(trip), value: catId || trip.packing.categories[0].id },
            { name: 'assignees', label: 'Assign to', type: 'checkboxes', value: [], options: members(trip).map((u) => ({ value: u.id, label: u.name })) }] });
        if (!r || r === 'delete') return;
        TB.store.update((s) => {
            pk(s).items.push({ id: TB.store.uid('it'), categoryId: r.categoryId, name: r.name, description: r.description, assignees: r.assignees || [], packedBy: [] });
        }, { trip: trip.id, activity: `added "${r.name}" to the packing list` });
    }
    async function suggest() {
        const { trip, uid } = cur;
        if (!TB.perm.canSuggest(trip, uid) || !trip.packing.categories.length) return;
        const r = await TB.ui.edit({ title: 'Suggest item', submitLabel: 'Send suggestion', fields: [
            { name: 'name', label: 'Name', required: true },
            { name: 'description', label: 'Description', type: 'textarea' },
            { name: 'categoryId', label: 'Category', type: 'select', options: catOptions(trip) }] });
        if (!r || r === 'delete') return;
        TB.store.update((s) => { const P = pk(s); P.suggestions = P.suggestions || []; P.suggestions.push({ id: TB.store.uid('sg'), name: r.name, description: r.description, categoryId: r.categoryId, by: uid, status: 'pending' }); },
            { trip: trip.id, activity: `suggested "${r.name}" for the packing list` });
        TB.ui.toast('Suggestion sent to the organisers');
    }
    async function addCategory() {
        const { trip, uid } = cur;
        if (!TB.perm.canManagePacking(trip, uid)) return;
        const r = await TB.ui.edit({ title: 'Add category', submitLabel: 'Add category', fields: [{ name: 'name', label: 'Name', required: true }] });
        if (!r || r === 'delete') return;
        TB.store.update((s) => { pk(s).categories.push({ id: TB.store.uid('cat'), name: r.name }); }, { trip: trip.id, activity: `added the category "${r.name}"` });
    }
    function catMenu(anchor, id) {
        const { trip, uid } = cur;
        if (!TB.perm.canManagePacking(trip, uid)) return;
        const idx = trip.packing.categories.findIndex((c) => c.id === id);
        const c = trip.packing.categories[idx];
        const items = [{ label: 'Rename', icon: 'edit', onSelect: async () => {
            const r = await TB.ui.edit({ title: 'Rename category', fields: [{ name: 'name', label: 'Name', required: true, value: c.name }] });
            if (!r || r === 'delete') return;
            TB.store.update((s) => { pk(s).categories.find((x) => x.id === id).name = r.name; }, { trip: trip.id, activity: `renamed the category "${c.name}" to "${r.name}"` });
        } }];
        const move = (d) => TB.store.update((s) => { const a = pk(s).categories; const i = a.findIndex((x) => x.id === id); const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; });
        if (idx > 0) items.push({ label: 'Move up', icon: 'up', onSelect: () => move(-1) });
        if (idx < trip.packing.categories.length - 1) items.push({ label: 'Move down', icon: 'down', onSelect: () => move(1) });
        items.push({ label: 'Delete', icon: 'trash', danger: true, onSelect: async () => {
            const n = trip.packing.items.filter((i) => i.categoryId === id).length;
            if (n && !(await TB.ui.confirm(`Delete category and its ${n} items?`, { title: `Delete "${c.name}"?`, confirmLabel: 'Delete', danger: true }))) return;
            TB.store.update((s) => { const P = pk(s); P.categories = P.categories.filter((x) => x.id !== id); P.items = P.items.filter((i) => i.categoryId !== id); },
                { trip: trip.id, undo: true, activity: `deleted the category "${c.name}"` });
            TB.ui.toast(`Category "${c.name}" deleted`, { undo: () => TB.store.undo() });
        } });
        TB.ui.menu(anchor, items);
    }
    function itemMenu(anchor, id) {
        const { trip, uid } = cur;
        if (!TB.perm.canManagePacking(trip, uid)) return;
        const item = trip.packing.items.find((i) => i.id === id); if (!item) return;
        TB.ui.menu(anchor, [
            { label: 'Edit', icon: 'edit', onSelect: async () => {
                const r = await TB.ui.edit({ title: 'Edit item', fields: [{ name: 'name', label: 'Name', required: true, value: item.name }, { name: 'description', label: 'Description', type: 'textarea', value: item.description }, { name: 'categoryId', label: 'Category', type: 'select', options: catOptions(trip), value: item.categoryId }] });
                if (!r || r === 'delete') return;
                TB.store.update((s) => { Object.assign(pk(s).items.find((i) => i.id === id), { name: r.name, description: r.description, categoryId: r.categoryId }); }, { trip: trip.id, activity: `edited "${r.name}"` });
            } },
            { label: 'Move to category…', icon: 'arrow', onSelect: async () => {
                const r = await TB.ui.edit({ title: 'Move to category', submitLabel: 'Move', fields: [{ name: 'categoryId', label: 'Category', type: 'select', options: catOptions(trip), value: item.categoryId }] });
                if (!r || r === 'delete') return;
                TB.store.update((s) => { pk(s).items.find((i) => i.id === id).categoryId = r.categoryId; }, { trip: trip.id, activity: `moved "${item.name}" to another category` });
            } },
            { label: 'Delete', icon: 'trash', danger: true, onSelect: () => {
                TB.store.update((s) => { const P = pk(s); P.items = P.items.filter((i) => i.id !== id); }, { trip: trip.id, undo: true, activity: `deleted "${item.name}" from the packing list` });
                TB.ui.toast(`"${item.name}" deleted`, { undo: () => TB.store.undo() });
            } }]);
    }
    function toggleCheck(id) {
        const { trip, uid } = cur;
        const item = trip.packing.items.find((i) => i.id === id);
        if (!item || !TB.calc.canCheck(item, uid)) return;
        const was = (item.packedBy || []).includes(uid);
        TB.store.update((s) => {
            const it = pk(s).items.find((i) => i.id === id);
            it.packedBy = (it.packedBy || []).filter((u) => u !== uid);
            if (!was) it.packedBy.push(uid);
        }, { trip: trip.id, activity: `${was ? 'unpacked' : 'packed'} the ${item.name.toLowerCase()}` });
    }

    function assignPopover(anchor, id) {
        const { trip, uid } = cur;
        if (!TB.perm.canAssign(trip, uid)) return;
        if (pop && pop.itemId === id) { pop.close(); return; }
        const item0 = trip.packing.items.find((i) => i.id === id); if (!item0) return;
        const people = members(trip);
        const itemNow = () => { const t = TB.store.trip(trip.id); return t.packing.items.find((i) => i.id === id); };
        let order = [];
        const sortPeople = () => { const a = new Set((itemNow() || {}).assignees || []); order = people.slice().sort((x, y) => (a.has(y.id) - a.has(x.id))); };
        const rowsHtml = (text) => {
            const a = (itemNow() || {}).assignees || [];
            const list = order.filter((u) => !text || norm(u.name).includes(norm(text)));
            return list.length ? list.map((u) => `<button type="button" class="pk-person" data-uid="${esc(u.id)}" aria-pressed="${a.includes(u.id)}"><span class="pk-circle">${a.includes(u.id) ? TB.icon('check', 14) : ''}</span><span class="who">${esc(u.name)}<small>${esc(TB.perm.roleLabel(TB.perm.role(trip, u.id)))}</small></span>${TB.ui.avatar(u, { size: 30 })}</button>`).join('') : '<div class="pk-none">No one found</div>';
        };
        sortPeople();
        const p = TB.ui.popover(anchor, `<div class="pk-pop-search"><label class="sr-only" for="pk-pop-q">Search people</label><div class="search">${TB.icon('search', 18)}<input id="pk-pop-q" class="input" type="text" placeholder="Search people" autocomplete="off"></div></div><div class="pk-pop-list" role="group" aria-label="People">${rowsHtml('')}</div><div class="pk-pop-foot"><button type="button" class="btn btn-primary btn-sm" data-done>Done</button></div>`,
            { className: 'pk-pop', onClose: () => { pop = null; setTimeout(() => { if (document.activeElement === document.body || !document.activeElement) { const b = qsa('[data-assign]', document).find((e) => e.dataset.assign === id); if (b) b.focus({ preventScroll: true }); } }, 0); } });
        pop = { close: p.close, itemId: id };
        const list = qs('.pk-pop-list', p.el), inp = qs('#pk-pop-q', p.el);
        inp.focus();
        inp.addEventListener('input', () => { sortPeople(); list.innerHTML = rowsHtml(inp.value); });
        qs('[data-done]', p.el).addEventListener('click', () => p.close());
        list.addEventListener('click', (e) => {
            const b = e.target.closest('[data-uid]'); if (!b) return;
            const who = TB.store.user(b.dataset.uid);
            const had = (itemNow().assignees || []).includes(who.id);
            TB.store.update((s) => {
                const it = pk(s).items.find((i) => i.id === id);
                if (had) { it.assignees = it.assignees.filter((u) => u !== who.id); it.packedBy = (it.packedBy || []).filter((u) => u !== who.id); }
                else it.assignees = [...(it.assignees || []), who.id];
            }, { trip: trip.id, activity: `${had ? 'unassigned' : 'assigned'} ${who.id === uid ? 'themselves' : who.name} ${had ? 'from' : 'to'} "${item0.name}"` });
            const a = (itemNow().assignees || []);
            const nb = qs(`[data-uid="${who.id}"]`, list);
            if (nb) { nb.setAttribute('aria-pressed', String(a.includes(who.id))); qs('.pk-circle', nb).innerHTML = a.includes(who.id) ? TB.icon('check', 14) : ''; nb.focus(); }
        });
    }

    function bind(main) {
        on(main, 'click', '[data-filter]', (e, b) => {
            if (pop) pop.close();
            history.replaceState(null, '', '#' + b.dataset.filter); toTop = true; redraw();
        });
        window.addEventListener('hashchange', () => { if (pop) pop.close(); toTop = true; redraw(); });
        on(main, 'input', '#pk-search', (e, inp) => {
            q = inp.value;
            const w = qs('#pk-wrap', main); if (w) w.innerHTML = listHtml(cur);
        });
        on(main, 'click', '[data-cat-toggle]', (e, b) => { const id = b.dataset.catToggle; if (closed.has(id)) closed.delete(id); else closed.add(id); redraw(); });
        on(main, 'click', '[data-check]', (e, b) => { e.stopPropagation(); toggleCheck(b.dataset.check); });
        on(main, 'click', '[data-assign]', (e, b) => { e.stopPropagation(); assignPopover(b, b.dataset.assign); });
        on(main, 'click', '[data-more]', (e, b) => { e.stopPropagation(); itemMenu(b, b.dataset.more); });
        on(main, 'click', '[data-catmenu]', (e, b) => catMenu(b, b.dataset.catmenu));
        on(main, 'click', '.pk-row', (e, row) => {
            if (e.target.closest('button:not([data-toggle])')) return;
            const id = row.closest('[data-item]').dataset.item;
            if (drawers.has(id)) drawers.delete(id); else drawers.add(id);
            redraw();
        });
        on(main, 'click', '[data-add-item]', () => addItem());
        on(main, 'click', '[data-add-in]', (e, b) => addItem(b.dataset.addIn));
        on(main, 'click', '[data-add-cat]', () => addCategory());
        on(main, 'click', '[data-suggest]', () => suggest());
        on(main, 'click', '[data-approve]', (e, b) => {
            const { trip, uid } = cur; if (!TB.perm.canManagePacking(trip, uid)) return;
            const sg = trip.packing.suggestions.find((s) => s.id === b.dataset.approve); if (!sg) return;
            const by = TB.store.user(sg.by);
            TB.store.update((s) => {
                const P = pk(s); const x = P.suggestions.find((z) => z.id === sg.id); x.status = 'approved';
                const cat = P.categories.find((c) => c.id === sg.categoryId) || P.categories[0];
                if (cat) P.items.push({ id: TB.store.uid('it'), categoryId: cat.id, name: sg.name, description: sg.description || '', assignees: [], packedBy: [] });
            }, { trip: trip.id, activity: `approved "${sg.name}"${by ? ' suggested by ' + by.name : ''}` });
            TB.ui.toast(`"${sg.name}" added to the list`);
        });
        on(main, 'click', '[data-decline]', (e, b) => {
            const { trip, uid } = cur; if (!TB.perm.canManagePacking(trip, uid)) return;
            const sg = trip.packing.suggestions.find((s) => s.id === b.dataset.decline); if (!sg) return;
            TB.store.update((s) => { pk(s).suggestions.find((z) => z.id === sg.id).status = 'declined'; }, { trip: trip.id, activity: `declined the suggestion "${sg.name}"` });
        });
    }

    TB.shell.trip('packing', render);
});
