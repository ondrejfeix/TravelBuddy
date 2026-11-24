/**
 * TravelBuddy – Budget (budget.html): planned vs spent, planned budget by category (managers edit),
 * expenses table with category filter + add / edit / delete (undo), trip accounts (paid / share / balance),
 * settle up (fewest transfers, "Mark as paid" → settlement, "Settled" list with Undo for managers).
 * Numbers: TB.calc (spent, planned, spentByCategory, share, paid, balances, settleUp). Permissions: TB.perm.
 * Writes only through TB.store.update. UI: TB.ui (dialog, toast, menu, bar, money, avatar).
 */
TB.page('budget', () => {
    const { esc } = TB.util;
    const C = TB.calc;
    const money = (n, o) => TB.util.money(n, o);
    const round2 = (n) => Math.round(n * 100) / 100;
    const catLabel = (id) => (C.CATEGORIES.find((c) => c.id === id) || { label: id }).label;
    const uname = (id) => (TB.store.user(id) || { name: 'Former member' }).name;
    const first = (id) => uname(id).split(' ')[0];
    const parseAmount = (s) => { const n = Number(String(s).replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) ? n : NaN; };

    let filter = 'all';   // UI state: category filter

    function expenseDialog(trip, expense) {
        const uid = TB.session.userId();
        if (!TB.perm.joined(trip, uid)) return;
        if (expense && !TB.perm.canEditExpense(trip, uid, expense)) return;
        const ids = trip.members.map((m) => m.userId);
        const extra = expense ? [expense.paidBy, ...(expense.splitBetween || [])].filter((u) => !ids.includes(u)) : [];
        const all = [...ids, ...new Set(extra)];
        const split = expense ? expense.splitBetween || [] : ids;
        const paidBy = expense ? expense.paidBy : uid;
        const body = `<p class="small muted">Usually added from the phone app during the trip.</p>
            <div class="field"><label for="bd-title">What was it for?</label><input class="input" id="bd-title" name="title" value="${esc(expense ? expense.title : '')}" placeholder="Dinner at Cervejaria Ramiro" required aria-required="true"></div>
            <div class="form-row"><div class="field" style="flex:2 1 160px"><label for="bd-amount">Amount</label><input class="input" id="bd-amount" name="amount" inputmode="decimal" autocomplete="off" value="${esc(expense ? String(expense.amount).replace('.', ',') : '')}" placeholder="0,00" required aria-required="true"></div>
            <div class="field" style="flex:1 1 100px"><label for="bd-cur">Currency</label><input class="input bd-cur" id="bd-cur" value="EUR" readonly aria-readonly="true"></div></div>
            <div class="field"><label for="bd-cat">Category</label><select class="select" id="bd-cat" name="category">${C.CATEGORIES.map((c) => `<option value="${c.id}"${expense && expense.category === c.id ? ' selected' : (!expense && c.id === 'food' ? ' selected' : '')}>${esc(c.label)}</option>`).join('')}</select></div>
            <div class="field"><label for="bd-paid">Paid by</label><select class="select" id="bd-paid" name="paidBy">${all.map((u) => `<option value="${esc(u)}"${u === paidBy ? ' selected' : ''}>${esc(uname(u))}${u === uid ? ' (you)' : ''}</option>`).join('')}</select></div>
            <fieldset class="field bd-split"><legend class="field-label">Split between</legend>
              <div class="grid-auto" style="--min:200px;gap:8px"><label class="check"><input type="checkbox" data-all><strong>Everyone</strong></label>${all.map((u) => `<label class="check"><input type="checkbox" name="split" value="${esc(u)}"${split.includes(u) ? ' checked' : ''}><span>${esc(uname(u))}</span></label>`).join('')}</div>
              <p class="small muted" data-info aria-live="polite"></p><p class="field-error" data-split-err hidden>Pick at least one person.</p></fieldset>
            <div class="field"><label for="bd-date">Date</label><input class="input" id="bd-date" name="date" type="date" value="${esc(expense ? expense.date : TB.util.today())}" required aria-required="true"></div>
            <div class="bd-receipt"><span class="bd-receipt-ic">${TB.icon('image', 20)}</span><span class="small muted">Add receipt photo – in the phone app</span><button type="button" class="btn btn-sm" disabled aria-disabled="true">Choose photo</button></div>`;
        const d = TB.ui.dialog({ title: expense ? 'Edit expense' : 'Add expense', body, actions: [{ label: 'Cancel', value: 'cancel' }, { label: 'Save expense', kind: 'primary', value: 'save' }],
            onOpen: (el) => {
                const boxes = TB.util.qsa('input[name=split]', el), allBox = TB.util.qs('[data-all]', el), info = TB.util.qs('[data-info]', el), amt = TB.util.qs('[name=amount]', el);
                const upd = () => {
                    const n = boxes.filter((b) => b.checked).length;
                    allBox.checked = n === boxes.length; allBox.indeterminate = n > 0 && n < boxes.length;
                    const a = parseAmount(amt.value);
                    info.textContent = n ? `${TB.util.plural(n, 'person', 'people')}${a > 0 ? ` · ${money(a / n, { decimals: 2 })} each` : ''}` : '';
                    TB.util.qs('[data-split-err]', el).hidden = n > 0;
                };
                allBox.addEventListener('change', () => { boxes.forEach((b) => { b.checked = allBox.checked; }); upd(); });
                boxes.forEach((b) => b.addEventListener('change', upd));
                amt.addEventListener('input', upd);
                upd();
            } });
        d.onAction = (v, form) => {
            if (v !== 'save') return;
            const val = TB.ui.readForm(form);
            const t = form.querySelector('[name=title]'), a = form.querySelector('[name=amount]'), dt = form.querySelector('[name=date]');
            const amount = parseAmount(val.amount);
            const bad = [];
            const mark = (el, isBad, msg) => {
                el.setAttribute('aria-invalid', isBad ? 'true' : 'false');
                const old = el.parentNode.querySelector('.field-error'); if (old) old.remove();
                if (isBad) { el.insertAdjacentHTML('afterend', `<span class="field-error">${msg}</span>`); bad.push(el); }
            };
            mark(t, !val.title, 'Please say what it was for.');
            mark(a, !(amount > 0), 'Enter an amount greater than 0.');
            mark(dt, !val.date, 'Pick a date.');
            const who = (val.split || []);
            form.querySelector('[data-split-err]').hidden = who.length > 0;
            if (!who.length) bad.push(form.querySelector('input[name=split]'));
            if (bad.length) { bad[0].focus(); return false; }
            const e = { title: val.title, amount: round2(amount), category: val.category, paidBy: val.paidBy, splitBetween: who, date: val.date };
            const tripNow = TB.store.trip(trip.id);
            if (!TB.perm.joined(tripNow, uid) || (expense && !TB.perm.canEditExpense(tripNow, uid, tripNow.budget.expenses.find((x) => x.id === expense.id)))) return;
            if (expense) {
                TB.store.update((s) => { const x = s.trips.find((q) => q.id === trip.id).budget.expenses.find((q) => q.id === expense.id); if (x) Object.assign(x, e); }, { trip: trip.id, activity: `edited the expense "${e.title}"` });
                TB.ui.toast('Expense updated');
            } else {
                TB.store.update((s) => { s.trips.find((q) => q.id === trip.id).budget.expenses.push(Object.assign({ id: TB.store.uid('e'), createdBy: uid }, e)); }, { trip: trip.id, activity: `paid ${money(e.amount)} for ${e.title}`, undo: true });
                TB.ui.toast('Expense added', { undo: () => TB.store.undo() });
            }
        };
    }

    function plannedDialog(trip) {
        if (!TB.perm.isManager(trip, TB.session.userId())) return;
        const d = TB.ui.dialog({ title: 'Edit planned budget', body: '<p class="small muted">Planned amount per category, in EUR.</p>' + TB.ui.form(C.CATEGORIES.map((c) => ({ name: c.id, label: c.label, type: 'number', step: '1', min: 0, value: (trip.budget.planned || {})[c.id] ?? 0 }))),
            actions: [{ label: 'Cancel', value: 'cancel' }, { label: 'Save', kind: 'primary', value: 'save' }] });
        d.onAction = (v, form) => {
            if (v !== 'save') return;
            const val = TB.ui.readForm(form); const out = {}; let ok = true;
            C.CATEGORIES.forEach((c) => {
                const el = form.querySelector(`[name=${c.id}]`); const n = parseAmount(val[c.id] === '' ? '0' : val[c.id]);
                const bad = !(n >= 0); el.setAttribute('aria-invalid', bad ? 'true' : 'false'); if (bad && ok) { el.focus(); ok = false; }
                out[c.id] = round2(n);
            });
            if (!ok) return false;
            if (!TB.perm.isManager(TB.store.trip(trip.id), TB.session.userId())) return;
            TB.store.update((s) => { s.trips.find((q) => q.id === trip.id).budget.planned = out; }, { trip: trip.id, activity: 'updated the planned budget' });
            TB.ui.toast('Planned budget saved');
        };
    }

    TB.shell.trip('budget', (main, ctx) => {
        const { trip, uid, isManager } = ctx;
        const B = trip.budget;
        const joined = TB.perm.joined(trip, uid);
        const spent = C.spent(trip), planned = C.planned(trip);
        const bal = C.balances(trip);
        const mine = bal[uid] || 0;
        const spentCat = C.spentByCategory(trip);
        const left = round2(planned - spent);
        const pct = planned ? Math.round((spent / planned) * 100) : (spent ? 100 : 0);
        const exps = B.expenses.map((e, i) => ({ e, i })).sort((a, b) => (a.e.date < b.e.date ? 1 : a.e.date > b.e.date ? -1 : b.i - a.i)).map((x) => x.e);
        const shown = filter === 'all' ? exps : exps.filter((e) => e.category === filter);
        const transfers = C.settleUp(trip);
        const bkeys = [...trip.members.map((m) => m.userId), ...Object.keys(bal).filter((k) => !trip.members.some((m) => m.userId === k))];
        const settlements = (B.settlements || []).map((x, i) => ({ x, i })).sort((a, b) => (a.x.date < b.x.date ? 1 : a.x.date > b.x.date ? -1 : b.i - a.i)).map((o) => o.x);   // newest first

        const av = (u, size = 28) => TB.ui.avatar(TB.store.user(u), { size });
        const summary = `<div class="bd-summary">
            <section class="card bd-sum" aria-label="Planned versus spent"><p class="label">Planned vs spent</p><p class="bd-big num"><span data-v="spent">${esc(money(spent))}</span> <small>of ${esc(money(planned))}</small></p>${TB.ui.bar(Math.min(pct, 100), { accent: spent > planned, label: `${pct} % spent` })}<p class="small muted">${pct} % spent · ${left >= 0 ? `${esc(money(left))} left` : `${esc(money(-left))} over`}</p></section>
            <section class="card bd-sum" aria-label="Your share"><p class="label">Your share</p><p class="bd-big num" data-v="share">${esc(money(C.share(trip, uid)))}</p><p class="small muted">Of ${esc(money(spent))} so far</p></section>
            <section class="card bd-sum" aria-label="Your balance"><p class="label">Your balance</p><p class="bd-big" data-v="balance">${TB.ui.money(mine)}</p><p class="small muted">${mine > 0.004 ? 'Others owe you' : mine < -0.004 ? 'You owe others' : 'All settled'}</p></section>
            <section class="card bd-sum" aria-label="Group total"><p class="label">Group total</p><p class="bd-big num" data-v="total">${esc(money(spent))}</p><p class="small muted">${TB.util.plural(B.expenses.length, 'expense', 'expenses')} · ${trip.members.length ? esc(money(spent / trip.members.length, { decimals: 2 })) : '0 €'} per person</p></section></div>`;

        const cats = `<section class="card bd-cats" aria-labelledby="bd-h-cat"><div class="card-head"><h2 id="bd-h-cat">Planned budget by category</h2>${isManager ? '<button type="button" class="btn btn-sm" data-edit-planned>' + TB.icon('edit', 16) + 'Edit planned</button>' : ''}</div>
            <ul class="bd-catlist">${C.CATEGORIES.map((c) => { const p = Number((B.planned || {})[c.id] || 0), s = spentCat[c.id] || 0; const pc = p ? Math.round((s / p) * 100) : (s ? 100 : 0);
                return `<li data-cat="${c.id}"><div class="bd-cat-row"><strong>${esc(c.label)}</strong><span class="muted num small">${esc(money(s))} of ${esc(money(p))}${s > p ? ' · over' : ''}</span></div>${TB.ui.bar(Math.min(pc, 100), { accent: s > p, label: `${c.label}: ${pc} % of planned` })}</li>`; }).join('')}</ul></section>`;

        const chips = [{ id: 'all', label: 'All' }, ...C.CATEGORIES].map((c) => `<button type="button" class="chip" data-filter="${c.id}" aria-pressed="${filter === c.id}">${esc(c.label)}</button>`).join('');
        const rows = shown.map((e) => {
            const can = TB.perm.canEditExpense(trip, uid, e);
            const names = (e.splitBetween || []).map(uname).join(', ');
            const n = (e.splitBetween || []).length;
            return `<tr data-exp="${esc(e.id)}"><td class="nowrap">${esc(TB.util.date(e.date, { weekday: false }))}</td><td><strong>${esc(e.title)}</strong></td><td><span class="chip">${esc(catLabel(e.category))}</span></td>
                <td><span class="bd-payer">${av(e.paidBy, 24)}<span>${esc(first(e.paidBy))}</span></span></td><td title="${esc(names)}">${n === 1 ? esc(first(e.splitBetween[0])) : esc(TB.util.plural(n, 'person', 'people'))}</td>
                <td class="right num"><strong>${esc(money(e.amount))}</strong></td>
                <td class="right">${can ? `<button type="button" class="btn btn-icon btn-sm btn-ghost" data-row-menu="${esc(e.id)}" aria-label="Actions for ${esc(e.title)}" aria-haspopup="true">${TB.icon('more', 18)}</button>` : ''}</td></tr>`;
        }).join('');
        const expenses = `<section class="card bd-exp" aria-labelledby="bd-h-exp"><div class="card-head"><h2 id="bd-h-exp">Expenses</h2><span class="small muted">${TB.util.plural(shown.length, 'expense', 'expenses')}</span></div>
            <div class="row" role="group" aria-label="Filter by category">${chips}</div>
            ${shown.length ? `<div class="table-wrap"><table class="table bd-table"><thead><tr><th>Date</th><th>What</th><th>Category</th><th>Paid by</th><th>Split</th><th class="right">Amount</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody>${rows}</tbody></table></div>`
                : `<div class="empty"><strong>No expenses${filter === 'all' ? ' yet' : ' in this category'}</strong><span>${joined ? 'Use "Add expense" to record what was paid.' : ''}</span></div>`}</section>`;

        const accounts = `<section class="card bd-acc" aria-labelledby="bd-h-acc"><h2 id="bd-h-acc">Trip accounts</h2>
            <div class="table-wrap"><table class="table bd-table"><thead><tr><th>Person</th><th class="right">Paid</th><th class="right">Share</th><th class="right">Balance</th></tr></thead><tbody>${bkeys.map((u) => `<tr data-acc="${esc(u)}"><td><span class="bd-payer">${av(u, 28)}<strong>${esc(uname(u))}${u === uid ? ' (you)' : ''}</strong>${trip.members.some((m) => m.userId === u) ? '' : ' <span class="small muted">left the trip</span>'}</span></td><td class="right num">${esc(money(C.paid(trip, u)))}</td><td class="right num">${esc(money(C.share(trip, u)))}</td><td class="right" data-bal>${TB.ui.money(bal[u] || 0)}</td></tr>`).join('')}</tbody></table></div></section>`;

        const settle = `<section class="card bd-settle" id="bd-settle" tabindex="-1" aria-labelledby="bd-h-set"><h2 id="bd-h-set">Settle up</h2>
            <p class="small muted">${transfers.length ? `The fewest transfers that bring everyone to 0 €: ${TB.util.plural(transfers.length, 'payment', 'payments')}.` : 'Everyone is settled – nobody owes anything.'}</p>
            <ul class="bd-transfers">${transfers.map((t, i) => { const ok = isManager || t.from === uid || t.to === uid; return `<li data-transfer="${i}"><span class="bd-tr-who">${av(t.from, 28)}<strong>${esc(first(t.from))}</strong>${TB.icon('arrow', 16)}${av(t.to, 28)}<strong>${esc(first(t.to))}</strong><span class="num bd-tr-amt">${esc(money(t.amount))}</span></span><button type="button" class="btn btn-sm" data-pay="${i}"${ok ? '' : ' disabled aria-disabled="true" title="Only the two people involved or an organiser can mark this"'}>Mark as paid</button></li>`; }).join('')}</ul>
            ${settlements.length ? `<h3 class="bd-h3">Settled</h3><ul class="bd-transfers bd-done">${settlements.map((s) => `<li data-settled="${esc(s.id)}"><span class="bd-tr-who small">${av(s.from, 24)}<span>${esc(first(s.from))}</span>${TB.icon('arrow', 14)}${av(s.to, 24)}<span>${esc(first(s.to))}</span><span class="num bd-tr-amt">${esc(money(s.amount))}</span><span class="muted">${esc(TB.util.date(s.date, { weekday: false }))}</span></span>${isManager ? `<button type="button" class="btn btn-sm btn-ghost" data-unsettle="${esc(s.id)}">Undo</button>` : ''}</li>`).join('')}</ul>` : ''}</section>`;

        main.innerHTML = TB.shell.pageHead({ eyebrow: trip.name, title: 'Budget', sub: `${esc(money(planned))} planned · ${esc(money(spent))} spent so far`,
            actions: `<button type="button" class="btn" data-goto-settle>Settle up</button><button type="button" class="btn btn-primary" data-add-exp${joined ? '' : ' disabled aria-disabled="true" title="Only joined members can add expenses"'}>${TB.icon('plus', 18)}Add expense</button>` })
            + summary + cats + expenses + `<div class="bd-two">${accounts}${settle}</div>`;

        if (ctx.first) {
            const cur = () => TB.store.trip(TB.session.tripId());
            TB.util.on(main, 'click', '[data-add-exp]', () => expenseDialog(cur(), null));
            TB.util.on(main, 'click', '[data-edit-planned]', () => plannedDialog(cur()));
            TB.util.on(main, 'click', '[data-filter]', (e, b) => { filter = b.dataset.filter; redraw(); const nb = main.querySelector(`[data-filter="${filter}"]`); if (nb) nb.focus(); });
            TB.util.on(main, 'click', '[data-goto-settle]', () => { const s = document.getElementById('bd-settle'); if (s) { s.scrollIntoView({ behavior: 'smooth', block: 'start' }); s.focus({ preventScroll: true }); } });
            TB.util.on(main, 'click', '[data-row-menu]', (e, b) => {
                const t = cur(); const ex = t.budget.expenses.find((x) => x.id === b.dataset.rowMenu); if (!ex) return;
                TB.ui.menu(b, [
                    { label: 'Edit', icon: 'edit', onSelect: () => expenseDialog(cur(), ex) },
                    { label: 'Delete', icon: 'trash', danger: true, onSelect: () => {
                        const t2 = cur(); if (!TB.perm.canEditExpense(t2, TB.session.userId(), ex)) return;
                        TB.store.update((s) => { const bb = s.trips.find((q) => q.id === t2.id).budget; bb.expenses = bb.expenses.filter((x) => x.id !== ex.id); }, { trip: t2.id, activity: `deleted the expense "${ex.title}"`, undo: true });
                        TB.ui.toast('Expense deleted', { undo: () => TB.store.undo() });
                    } }]);
            });
            TB.util.on(main, 'click', '[data-pay]', (e, b) => {
                const t = cur(); const u = TB.session.userId();
                const tr = C.settleUp(t)[Number(b.dataset.pay)]; if (!tr) return;
                if (!(TB.perm.isManager(t, u) || tr.from === u || tr.to === u)) return;
                TB.store.update((s) => { const bb = s.trips.find((q) => q.id === t.id).budget; bb.settlements = bb.settlements || []; bb.settlements.push({ id: TB.store.uid('st'), from: tr.from, to: tr.to, amount: tr.amount, date: TB.util.today() }); },
                    { trip: t.id, activity: `marked ${money(tr.amount)} from ${first(tr.from)} to ${first(tr.to)} as paid`, undo: true });
                TB.ui.toast(`${first(tr.from)} → ${first(tr.to)} ${money(tr.amount)} marked as paid`, { undo: () => TB.store.undo() });
            });
            TB.util.on(main, 'click', '[data-unsettle]', (e, b) => {
                const t = cur(); if (!TB.perm.isManager(t, TB.session.userId())) return;
                TB.store.update((s) => { const bb = s.trips.find((q) => q.id === t.id).budget; bb.settlements = (bb.settlements || []).filter((x) => x.id !== b.dataset.unsettle); }, { trip: t.id, activity: 'removed a settled payment', undo: true });
                TB.ui.toast('Payment moved back to open transfers', { undo: () => TB.store.undo() });
            });
        }
    });

    // filter change: re-render through a harmless store notification (no data change)
    function redraw() { TB.store.update(() => {}); }
});
