/**
 * TravelBuddy – shared UI pieces. Markup uses the classes in css/components.css.
 *
 *   TB.ui.avatar(user, { size=32, ring, packed })        → html string
 *   TB.ui.avatarStack(users, { max=3, size, packedIds }) → html string ('+N' bubble)
 *   TB.ui.bar(pct, { accent, label })                   → html string (progress bar)
 *   TB.ui.money(n, { sign })                            → html string coloured by sign (.pos / .neg)
 *
 *   TB.ui.dialog({ title, body, actions, wide, onOpen }) → { el, close }
 *        body: html string; actions: [{ label, kind: 'primary'|'danger'|'', value, left }]
 *        A click on an action calls dialog.onAction(value, form) – return false to keep it open.
 *        Esc / backdrop / × close it. Focus goes to the first field (or the first action)
 *        and is trapped inside; it returns to the opener on close.
 *   TB.ui.form(fields)  → html for simple dialog forms:
 *        [{ name, label, type: 'text'|'number'|'date'|'time'|'select'|'textarea'|'checkboxes', value,
 *           options: [{ value, label }], required, hint, placeholder, step, min }]
 *        TB.ui.readForm(formEl) → { name: value } (checkboxes → array of values)
 *   TB.ui.edit({ title, fields, submitLabel, danger }) → Promise<values | 'delete' | null>
 *        (a dialog with TB.ui.form; required fields are validated)
 *   TB.ui.confirm(message, { title, confirmLabel, danger }) → Promise<boolean>
 *   TB.ui.toast(message, { undo: fn, ms })              – undo shows an "Undo" button
 *   TB.ui.popover(anchorEl, contentHtml, { onClose, className }) → { el, close }
 *        positioned under the anchor, closes on outside click / Esc; one at a time.
 *   TB.ui.menu(anchorEl, [{ label, icon, onSelect, danger }])  – small action menu
 *   TB.ui.copy(text) → Promise (clipboard with a fallback)
 */
TB.ui = (() => {
    const { esc, qs, qsa } = TB.util;

    function avatar(user, { size = 32, ring, packed = false, title } = {}) {
        if (!user) return '';
        const t = title ?? (user.name + (packed ? ' – packed' : ''));
        return `<span class="avatar" title="${esc(t)}" style="--size:${size}px;background:${esc(user.color)};${ring ? `--ring:${ring};` : ''}">${esc(TB.util.initials(user.name))}${packed ? '<span class="tick" aria-hidden="true">✓</span>' : ''}</span>`;
    }
    function avatarStack(users, { max = 3, size = 30, packedIds = [], ring } = {}) {
        const shown = users.slice(0, max);
        const rest = users.length - shown.length;
        return `<span class="avatar-stack">${shown.map((u) => avatar(u, { size, ring, packed: packedIds.includes(u.id) })).join('')}${rest > 0 ? `<span class="avatar avatar-more" style="--size:${size}px;${ring ? `--ring:${ring};` : ''}" title="${esc(users.slice(max).map((u) => u.name).join(', '))}">+${rest}</span>` : ''}</span>`;
    }
    const bar = (pct, { accent = false, label } = {}) => `<div class="bar${accent ? ' accent' : ''}" role="img" aria-label="${esc(label || pct + ' %')}"><span style="width:${Math.max(0, Math.min(100, pct))}%"></span></div>`;
    const money = (n, { sign = true } = {}) => `<span class="num ${n > 0.004 ? 'pos' : n < -0.004 ? 'neg' : 'muted'}">${esc(TB.util.money(n, { sign }))}</span>`;

    /* ---- dialog ---------------------------------------------------------- */
    let openDialogs = 0;
    function dialog({ title, body = '', actions = [{ label: 'Close', value: 'close' }], wide = false, onOpen } = {}) {
        const opener = document.activeElement;
        const back = document.createElement('div');
        back.className = 'dialog-backdrop';
        const titleId = TB.util.id('dlg');
        back.innerHTML = `<div class="dialog${wide ? ' dialog-wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="${titleId}">
            <div class="dialog-head"><h2 id="${titleId}">${esc(title)}</h2><button type="button" class="btn btn-icon btn-ghost" data-close aria-label="Close">${TB.icon('x')}</button></div>
            <form class="dialog-form" novalidate><div class="dialog-body">${body}</div>
            <div class="dialog-foot">${actions.map((a, i) => `<button type="${a.kind === 'primary' ? 'submit' : 'button'}" class="btn${a.kind === 'primary' ? ' btn-primary' : a.kind === 'danger' ? ' btn-danger' : ''}${a.left ? ' left' : ''}" data-action="${i}">${esc(a.label)}</button>`).join('')}</div></form></div>`;
        document.body.appendChild(back);
        openDialogs++;
        document.body.style.overflow = 'hidden';
        const api = { el: back, close, onAction: null };
        const form = qs('form', back);
        function close() {
            if (!back.isConnected) return;
            back.remove();
            openDialogs--;
            if (!openDialogs) document.body.style.overflow = '';
            document.removeEventListener('keydown', onKey, true);
            if (opener && opener.focus) opener.focus();
            if (api.onClose) api.onClose();
        }
        function run(i) {
            const a = actions[i];
            const keep = api.onAction ? api.onAction(a.value, form) === false : false;
            if (!keep) close();
        }
        back.addEventListener('mousedown', (e) => { if (e.target === back) close(); });
        qs('[data-close]', back).addEventListener('click', close);
        qsa('[data-action]', back).forEach((b) => b.addEventListener('click', (e) => { if (b.type !== 'submit') { e.preventDefault(); run(Number(b.dataset.action)); } }));
        form.addEventListener('submit', (e) => { e.preventDefault(); const i = actions.findIndex((a) => a.kind === 'primary'); if (i >= 0) run(i); });
        function onKey(e) {
            if (e.key === 'Escape') { e.stopPropagation(); close(); }
            if (e.key === 'Tab') {   // keep focus inside the dialog
                const f = qsa('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', back).filter((x) => !x.disabled && x.offsetParent !== null);
                if (!f.length) return;
                if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
                else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
            }
        }
        document.addEventListener('keydown', onKey, true);
        const first = qs('.dialog-body input:not([type=hidden]), .dialog-body select, .dialog-body textarea', back) || qs('[data-action]', back);
        setTimeout(() => first && first.focus(), 0);
        if (onOpen) onOpen(back, api);
        return api;
    }

    function field(f) {
        const id = TB.util.id('f');
        const req = f.required ? ' required aria-required="true"' : '';
        const hint = f.hint ? `<span class="hint">${esc(f.hint)}</span>` : '';
        const ph = f.placeholder ? ` placeholder="${esc(f.placeholder)}"` : '';
        if (f.type === 'select') return `<div class="field"><label for="${id}">${esc(f.label)}</label><select class="select" id="${id}" name="${esc(f.name)}"${req}>${(f.options || []).map((o) => `<option value="${esc(o.value)}"${String(o.value) === String(f.value ?? '') ? ' selected' : ''}>${esc(o.label)}</option>`).join('')}</select>${hint}</div>`;
        if (f.type === 'textarea') return `<div class="field"><label for="${id}">${esc(f.label)}</label><textarea class="textarea" id="${id}" name="${esc(f.name)}"${ph}${req}>${esc(f.value ?? '')}</textarea>${hint}</div>`;
        if (f.type === 'checkboxes') return `<fieldset class="field" style="border:0;margin:0;padding:0"><legend class="field-label" style="margin-bottom:8px">${esc(f.label)}</legend><div class="grid-auto" style="--min:180px;gap:8px">${(f.options || []).map((o) => `<label class="check"><input type="checkbox" name="${esc(f.name)}" value="${esc(o.value)}"${(f.value || []).includes(o.value) ? ' checked' : ''}><span>${o.html || esc(o.label)}</span></label>`).join('')}</div>${hint}</fieldset>`;
        return `<div class="field"><label for="${id}">${esc(f.label)}</label><input class="input" id="${id}" name="${esc(f.name)}" type="${f.type || 'text'}" value="${esc(f.value ?? '')}"${ph}${f.step ? ` step="${f.step}"` : ''}${f.min != null ? ` min="${f.min}"` : ''}${req}>${hint}</div>`;
    }
    const form = (fields) => fields.map((f) => (Array.isArray(f) ? `<div class="form-row">${f.map(field).join('')}</div>` : field(f))).join('');
    function readForm(formEl) {
        const out = {};
        qsa('input, select, textarea', formEl).forEach((el) => {
            if (!el.name) return;
            if (el.type === 'checkbox') { out[el.name] = out[el.name] || []; if (el.checked) out[el.name].push(el.value); }
            else out[el.name] = el.value.trim();
        });
        return out;
    }
    function validate(formEl) {
        let ok = true;
        qsa('[required]', formEl).forEach((el) => {
            const bad = !el.value.trim();
            el.setAttribute('aria-invalid', bad ? 'true' : 'false');
            if (bad && ok) { el.focus(); ok = false; }
        });
        return ok;
    }
    function edit({ title, fields, submitLabel = 'Save', danger, wide } = {}) {
        return new Promise((resolve) => {
            let result = null;
            const actions = [];
            if (danger) actions.push({ label: danger, kind: 'danger', value: 'delete', left: true });
            actions.push({ label: 'Cancel', value: 'cancel' }, { label: submitLabel, kind: 'primary', value: 'save' });
            const d = dialog({ title, body: form(fields), actions, wide });
            d.onAction = (v, f) => {
                if (v === 'save') { if (!validate(f)) return false; result = readForm(f); }
                if (v === 'delete') result = 'delete';
            };
            d.onClose = () => resolve(result);
        });
    }
    function confirm(message, { title = 'Are you sure?', confirmLabel = 'Confirm', danger = false } = {}) {
        return new Promise((resolve) => {
            let ok = false;
            const d = dialog({ title, body: `<p>${esc(message)}</p>`, actions: [{ label: 'Cancel', value: 'no' }, { label: confirmLabel, kind: danger ? 'danger' : 'primary', value: 'yes' }] });
            d.onAction = (v) => { ok = v === 'yes'; };
            d.onClose = () => resolve(ok);
        });
    }

    /* ---- toast ----------------------------------------------------------- */
    function toast(message, { undo, ms = 5000 } = {}) {
        let host = qs('.toasts');
        if (!host) { host = document.createElement('div'); host.className = 'toasts'; host.setAttribute('role', 'status'); host.setAttribute('aria-live', 'polite'); document.body.appendChild(host); }
        const t = document.createElement('div');
        t.className = 'toast';
        t.innerHTML = `<span>${esc(message)}</span>${undo ? '<button type="button">Undo</button>' : ''}`;
        host.appendChild(t);
        const remove = () => t.remove();
        if (undo) qs('button', t).addEventListener('click', () => { undo(); remove(); });
        setTimeout(remove, ms);
    }

    /* ---- popover / menu -------------------------------------------------- */
    let current = null;
    function popover(anchor, html, { onClose, className = '' } = {}) {
        if (current) current.close();
        const el = document.createElement('div');
        el.className = 'popover ' + className;
        el.innerHTML = html;
        document.body.appendChild(el);
        function place() {
            const r = anchor.getBoundingClientRect();
            const w = el.offsetWidth;
            let left = r.left + window.scrollX;
            if (left + w > window.scrollX + document.documentElement.clientWidth - 8) left = window.scrollX + document.documentElement.clientWidth - 8 - w;
            el.style.left = Math.max(8, left) + 'px';
            el.style.top = r.bottom + window.scrollY + 6 + 'px';
        }
        place();
        const onDoc = (e) => { if (!el.contains(e.target) && !anchor.contains(e.target)) close(); };
        const onKey = (e) => { if (e.key === 'Escape') { close(); anchor.focus(); } };
        setTimeout(() => document.addEventListener('mousedown', onDoc), 0);
        document.addEventListener('keydown', onKey);
        window.addEventListener('resize', place);
        anchor.setAttribute('aria-expanded', 'true');
        function close() {
            if (!el.isConnected) return;
            el.remove();
            document.removeEventListener('mousedown', onDoc);
            document.removeEventListener('keydown', onKey);
            window.removeEventListener('resize', place);
            anchor.setAttribute('aria-expanded', 'false');
            if (current && current.el === el) current = null;
            if (onClose) onClose();
        }
        current = { el, close, place };
        return current;
    }
    function menu(anchor, items) {
        const p = popover(anchor, `<div class="menu" role="menu">${items.map((it, i) => `<button type="button" role="menuitem" data-i="${i}" class="${it.danger ? 'danger' : ''}">${it.icon ? TB.icon(it.icon, 18) : ''}<span>${esc(it.label)}</span></button>`).join('')}</div>`);
        qsa('[data-i]', p.el).forEach((b) => b.addEventListener('click', () => { const it = items[Number(b.dataset.i)]; p.close(); it.onSelect(); }));
        const first = qs('[data-i]', p.el); if (first) first.focus();
        return p;
    }
    function copy(text) {
        if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
        const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); } catch (e) { /* ignore */ }
        ta.remove();
        return Promise.resolve();
    }

    return { avatar, avatarStack, bar, money, dialog, form, readForm, validate, edit, confirm, toast, popover, menu, copy };
})();
