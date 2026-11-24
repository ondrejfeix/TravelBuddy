/**
 * TravelBuddy – Journal step 2: import your trip (journal-import.html).
 * Checkbox groups (days, content, authors, cover) with live "Your book" summary computed by
 * TB.journal.buildBook. "Import and continue" saves journal.import and journal.pages, then opens the editor.
 * Uses TB.journal, TB.shell.trip, TB.store.update, TB.ui.avatar / confirm, TB.perm.isManager.
 */
TB.page('journal-import', () => {
    let opts = null;   // the form state (UI state outside render)
    TB.shell.trip('journal', (main, ctx) => {
        const { trip, isManager } = ctx, J = TB.journal, { esc } = TB.util, j = trip.journal;
        if (!j.templateId) { location.href = TB.util.href('journal.html', { trip: trip.id }); return; }
        const tpl = J.template(j.templateId);
        const st = J.tripStats(trip);
        if (!opts) opts = Object.assign(J.defaultOptions(trip), TB.util.clone(j.import || {}));
        const chk = (name, on, title, sub, extra = '') => `<label class="check jb-opt"><input type="checkbox" data-opt="${name}"${on ? ' checked' : ''}${extra}><span><strong>${title}</strong><span class="small muted">${sub}</span></span></label>`;
        const photoTotal = st.photos;

        const daysHtml = st.days.map((d) => `<label class="check jb-opt"><input type="checkbox" data-day="${esc(d.day.id)}"${opts.dayIds.includes(d.day.id) ? ' checked' : ''}>
            <span class="jb-dot" style="background:${TB.calc.dayColor(d.index)}"></span><span><strong>Day ${d.index + 1} · ${esc(d.day.title)}</strong><span class="small muted">${esc(TB.util.date(d.day.date))} · ${TB.util.plural(d.stops, 'stop', 'stops')} · ${TB.util.plural(d.photos, 'photo', 'photos')}</span></span></label>`).join('') || '<p class="muted small">This trip has no days yet – add them in the itinerary.</p>';
        const authors = st.authors.map((a) => `<label class="check jb-opt"><input type="checkbox" data-author="${esc(a.user.id)}"${opts.authors.includes(a.user.id) ? ' checked' : ''}>${TB.ui.avatar(a.user, { size: 36 })}
            <span><strong>${esc(a.user.name)}</strong><span class="small muted">${TB.util.plural(a.entries, 'entry', 'entries')} · ${TB.util.plural(a.photos, 'photo', 'photos')}</span></span></label>`).join('') || '<p class="muted small">Nobody has written entries or added photos yet.</p>';
        const covers = st.covers.map((p) => `<div class="jb-cover-opt"><input type="radio" name="cover" id="cv-${esc(p.id)}" value="${esc(p.id)}" data-cover${opts.coverPhotoId === p.id ? ' checked' : ''}>
            <label for="cv-${esc(p.id)}">${J.scene(p.scene, p.caption)}<span class="jb-cover-cap"><span>${esc(p.caption)}</span><span class="jb-cover-tick">${TB.icon('check', 16)}</span></span></label></div>`).join('') || '<p class="muted small">No photos yet – the cover will have no picture.</p>';
        const pk = trip.packing.items.length, pkDone = TB.calc.packing(trip, ctx.uid).packed;

        main.innerHTML = `${J.head(trip, `Template: ${tpl.name} · ${tpl.format}`)}${J.stepper(trip, 2)}
            <p>We will fill the template with your trip. Choose what to bring in.</p>
            <div class="jb-import">
              <div class="stack">
                <section class="card jb-group" aria-labelledby="g-days"><h2 id="g-days">Days</h2><p class="muted small">Which days go into the book.</p><div class="jb-list">${daysHtml}</div></section>
                <section class="card jb-group" aria-labelledby="g-content"><h2 id="g-content">Content</h2><p class="muted small">What to bring in for each day.</p><div class="jb-list">
                  ${chk('dayPlans', opts.dayPlans, 'Day plans and maps', `${TB.util.plural(trip.days.length, 'day', 'days')}, one route map per day`)}
                  ${chk('entries', opts.entries, 'Journal entries', `${TB.util.plural(st.entries, 'entry', 'entries')} from ${TB.util.plural(st.people, 'person', 'people')}`)}
                  ${chk('photos', opts.photos, 'Photos', `${photoTotal} photos in the trip`)}
                  <fieldset class="jb-radios"${opts.photos ? '' : ' disabled'}><legend class="sr-only">How many photos</legend>
                    <label class="check jb-opt"><input type="radio" name="photoMode" value="all" data-photomode${opts.photoMode === 'all' ? ' checked' : ''}><span><strong>All ${photoTotal} photos</strong></span></label>
                    <label class="check jb-opt"><input type="radio" name="photoMode" value="best" data-photomode${opts.photoMode === 'best' ? ' checked' : ''}><span><strong>Best ${J.BEST} only</strong><span class="small muted">Picked by likes and sharpness; fits a shorter book</span></span></label></fieldset>
                  ${chk('highlights', opts.highlights, 'Highlights', 'Best moment, favourite food and quote of each day')}
                  ${chk('expenses', opts.expenses, 'Expenses summary', 'Total spent and who paid what')}
                  ${chk('packing', opts.packing, 'Packing list', `${pk} items, ${pkDone} packed`)}</div></section>
                <section class="card jb-group" aria-labelledby="g-auth"><h2 id="g-auth">Authors</h2><p class="muted small">Whose entries and photos to include.</p><div class="jb-list jb-two">${authors}</div></section>
                <section class="card jb-group" aria-labelledby="g-cover"><h2 id="g-cover">Cover</h2><p class="muted small">Title, subtitle and the photo on the front.</p>
                  <div class="form-row"><div class="field"><label for="jb-title">Title</label><input class="input" id="jb-title" data-text="title" value="${esc(opts.title)}"></div>
                  <div class="field"><label for="jb-sub">Subtitle</label><input class="input" id="jb-sub" data-text="subtitle" value="${esc(opts.subtitle)}"></div></div>
                  <div class="field"><span class="field-label" id="cv-l">Cover photo</span><div class="jb-covers" role="radiogroup" aria-labelledby="cv-l">${covers}</div></div></section>
                <div class="jb-actions"><a class="btn" href="${TB.util.href('journal.html', { trip: trip.id })}">${TB.icon('chev', 18).replace('<svg', '<svg style="transform:rotate(180deg)"')} Back</a>
                  <button type="button" class="btn btn-primary" data-go${isManager ? '' : ' disabled title="Only organisers can import"'}>Import and continue ${TB.icon('arrow', 18)}</button></div>
              </div>
              <aside class="jb-side"><section class="card jb-sum" aria-live="polite" aria-label="Your book"></section>
                <p class="muted small">Nothing is final: in the next step you can move, replace and delete anything on every page.</p></aside>
            </div>`;

        const sumEl = main.querySelector('.jb-sum');
        function drawSummary() {
            const pages = J.buildBook(trip, opts, tpl), s = J.summary(pages);
            const photosIn = opts.photos ? J.chosenPhotos(trip, opts).length : 0;
            const ents = opts.entries ? trip.journal.entries.filter((e) => opts.dayIds.includes(e.dayId) && opts.authors.includes(e.authorId)).length : 0;
            const row = (l, n) => `<div class="jb-sum-row"><span>${l}</span><strong class="num">${n}</strong></div>`;
            const d0 = trip.days[0], dc = d0 ? TB.calc.dayColor(0) : 'var(--color-primary)';
            const first = pages.find((p) => p.kind === 'day') || pages[0];
            sumEl.innerHTML = `<p class="label">Your book</p><h2>${TB.util.plural(s.total, 'page', 'pages')} · ${esc(tpl.format)} · ${esc(tpl.name)}</h2>
                <p class="muted small">${TB.util.plural(opts.dayIds.length, 'day', 'days')} · ${TB.util.plural(ents, 'entry', 'entries')} · ${photosIn} of ${photoTotal} photos · ${TB.util.plural(opts.authors.length, 'author', 'authors')}</p>
                <div class="jb-sum-rows">${row('Cover and extras', s.cover)}${row('Day plans, maps and highlights', s.day)}${row('Journal entries', s.entries)}${row('Photos', s.photos)}<div class="jb-sum-total">${row('Total', s.total)}</div></div>
                <p class="label">What changes on a page</p>
                <div class="jb-ba"><figure class="jb-fig"><div class="jb-fig-art">${J.miniSpread(tpl.id)}</div><figcaption class="small muted">Template with mockup content</figcaption></figure>
                <span class="jb-ba-arrow">${TB.icon('arrow', 22)}</span>
                <figure class="jb-fig"><div class="jb-fig-art jb-fig-page">${first ? J.renderPage(first, trip, tpl, {}) : ''}</div><figcaption class="small muted">Same page with your trip</figcaption></figure></div>`;
            const go = main.querySelector('[data-go]'); if (go && isManager) go.disabled = !opts.dayIds.length && !opts.title;
        }
        drawSummary();
        if (!ctx.first) return;

        const redo = () => { main.querySelector('fieldset.jb-radios').disabled = !opts.photos; drawSummary(); };
        const toggle = (arr, id, on) => { const i = arr.indexOf(id); if (on && i < 0) arr.push(id); if (!on && i >= 0) arr.splice(i, 1); };
        TB.util.on(main, 'change', '[data-day]', (e, el) => { toggle(opts.dayIds, el.dataset.day, el.checked); redo(); });
        TB.util.on(main, 'change', '[data-author]', (e, el) => { toggle(opts.authors, el.dataset.author, el.checked); redo(); });
        TB.util.on(main, 'change', '[data-opt]', (e, el) => { opts[el.dataset.opt] = el.checked; redo(); });
        TB.util.on(main, 'change', '[data-photomode]', (e, el) => { opts.photoMode = el.value; redo(); });
        TB.util.on(main, 'change', '[data-cover]', (e, el) => { opts.coverPhotoId = el.value; redo(); });
        TB.util.on(main, 'input', '[data-text]', (e, el) => { opts[el.dataset.text] = el.value; redo(); });
        TB.util.on(main, 'click', '[data-go]', async () => {
            const t = TB.store.trip(trip.id);
            if (!TB.perm.isManager(t, ctx.uid)) return;
            if ((t.journal.pages || []).length && !await TB.ui.confirm('Importing builds the pages again. The pages you edited so far are replaced.', { title: 'Replace your current pages?', confirmLabel: 'Import and replace', danger: true })) return;
            const book = J.buildBook(t, opts, J.template(t.journal.templateId));
            TB.store.update((s) => { const jj = s.trips.find((x) => x.id === trip.id).journal; jj.import = TB.util.clone(opts); jj.pages = book; delete jj.printedAt; }, { trip: trip.id, activity: `imported the trip into the journal (${book.length} pages)` });
            location.href = TB.util.href('journal-editor.html', { trip: trip.id });
        });
    });
});
