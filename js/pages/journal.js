/**
 * TravelBuddy – Journal step 1: choose a template (journal.html).
 * 6 templates with mini spreads (mockup content), a big preview of the selected one,
 * "Use this template" saves journal.templateId and goes on to journal-import.html.
 * If pages already exist: notice with "Continue editing" and "Start over" (confirm, clears pages).
 * Uses TB.journal (journal-common.js), TB.shell.trip, TB.store.update, TB.perm.isManager, TB.ui.confirm.
 */
TB.page('journal', () => {
    let selected = null;   // UI state kept outside render
    TB.shell.trip('journal', (main, ctx) => {
        const { trip, isManager } = ctx, J = TB.journal, { esc } = TB.util, j = trip.journal;
        if (!selected) selected = j.templateId || 'classic';
        const tpl = J.template(selected);
        const has = (j.pages || []).length > 0;
        const reason = isManager ? '' : ' title="Only organisers can choose the template"';

        const cards = J.TEMPLATES.map((t) => {
            const sel = t.id === selected;
            return `<button type="button" class="jb-card${sel ? ' is-selected' : ''}" data-tpl="${t.id}" aria-pressed="${sel}" data-fk="tpl-${t.id}">
                <span class="jb-card-art">${J.miniSpread(t.id)}</span>
                <span class="jb-card-row"><span class="jb-card-name">${esc(t.name)}</span>${sel ? '<span class="chip chip-primary">Selected</span>' : ''}</span>
                <span class="jb-card-desc">${esc(t.desc)}</span>
                <span class="jb-card-chips"><span class="chip">${esc(t.format)}</span><span class="chip">${t.pages} pages</span></span></button>`;
        }).join('');
        const spreads = J.spreads(tpl.id).map((s) => `<figure class="jb-fig"><div class="jb-fig-art">${s.svg}</div><figcaption>${esc(s.label)}</figcaption></figure>`).join('');
        const notice = has ? `<div class="banner jb-notice" role="status"><span>You already have a journal (${TB.util.plural(j.pages.length, 'page', 'pages')}).</span><span class="spacer"></span>
            <a class="btn btn-sm" href="${TB.util.href('journal-editor.html', { trip: trip.id })}">Continue editing</a>
            <button type="button" class="btn btn-sm" data-start-over${isManager ? '' : ' disabled title="Only organisers can start over"'}>Start over</button></div>` : '';

        main.innerHTML = `${J.head(trip, 'Turn the trip into a printable book')}${J.stepper(trip, 1)}${notice}
            <section aria-label="Templates" class="jb-cards">${cards}</section>
            <section class="card jb-preview" aria-label="Preview of the ${esc(tpl.name)} template">
                <div class="jb-prev-head"><div><p class="label">Preview with mockup content</p><h2>${esc(tpl.name)}</h2>
                <p class="muted small">${esc(tpl.format)} · ${tpl.pages} pages · ${esc(tpl.desc.charAt(0).toLowerCase() + tpl.desc.slice(1))} The placeholder trip is replaced with yours in the next step.</p></div>
                ${tpl.id === j.templateId ? '<span class="chip chip-primary">Selected</span>' : ''}</div>
                <div class="jb-figs">${spreads}</div>
                <div class="jb-prev-foot"><p class="muted small">You can change the layout of every page by drag and drop later.</p>
                <button type="button" class="btn btn-primary" data-use${isManager ? '' : ' disabled'}${reason}>Use this template ${TB.icon('arrow', 18)}</button></div>
            </section>`;
        if (!ctx.first) return;
        TB.util.on(main, 'click', '[data-tpl]', (e, b) => { selected = b.dataset.tpl; redraw(); });
        TB.util.on(main, 'click', '[data-use]', () => {
            const c = TB.store.trip(trip.id);
            if (!TB.perm.isManager(c, ctx.uid)) return;
            TB.store.update((s) => { s.trips.find((t) => t.id === trip.id).journal.templateId = selected; }, { trip: trip.id, activity: `chose the “${J.template(selected).name}” journal template` });
            location.href = TB.util.href('journal-import.html', { trip: trip.id });
        });
        TB.util.on(main, 'click', '[data-start-over]', async () => {
            if (!TB.perm.isManager(TB.store.trip(trip.id), ctx.uid)) return;
            if (!await TB.ui.confirm('All pages you built and edited are deleted. Your entries and photos stay in the trip.', { title: 'Start over?', confirmLabel: 'Start over', danger: true })) return;
            TB.store.update((s) => { const jj = s.trips.find((t) => t.id === trip.id).journal; jj.pages = []; jj.import = null; delete jj.printedAt; }, { trip: trip.id, activity: 'cleared the journal pages' });
            TB.ui.toast('Journal cleared');
        });
    });
    // UI-only change (no store update): re-run the shell render by notifying through a no-op store save
    function redraw() { const fk = document.activeElement && document.activeElement.dataset.fk; TB.store.update(() => {}); if (fk) { const el = document.querySelector(`[data-fk="${fk}"]`); if (el) el.focus(); } }
});
