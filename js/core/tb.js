/**
 * TravelBuddy – global namespace and small utilities. Loaded FIRST on every page.
 *
 * Pages open from disk (file://), so there are no ES modules: every file adds
 * itself to window.TB and the HTML loads them in a fixed order:
 *   js/core/tb.js → js/core/icons.js → js/data/*.js → js/core/store.js →
 *   js/core/session.js → js/core/perm.js → js/core/calc.js → js/ui/*.js →
 *   js/shell/shell.js → js/pages/<page>.js (calls TB.page(...) last)
 *
 * TB.util:
 *   id(prefix)            unique id, e.g. 'it-k3j9x2'
 *   esc(value)            HTML-escape any value (use for ALL data in markup)
 *   qs(sel, root) / qsa   querySelector helpers (qsa returns an array)
 *   on(root, event, selector, handler)   delegated event listener
 *   money(n, {sign})      '1 200 €' / '+114 €' / '−28 €'
 *   date(iso, opts)       'Fri 12 Jun' ; dateRange(a, b) '12–15 Jun 2026'
 *   plural(n, one, many)  '1 stop' / '4 stops'
 *   param(name)           URL query parameter (works on file://)
 *   href(page, params)    'packing.html?trip=t-lisbon'
 *   clone(obj)            deep copy of plain data
 *   daysBetween(a, b)     whole days from ISO date a to b
 *   today()               ISO date of today (with the local sample data: TB.DEMO_TODAY)
 */
window.TB = window.TB || {};

/* The prototype is a showcase: "today" is fixed so countdowns and trip
   states (upcoming / ongoing / past) always look the same. */
TB.DEMO_TODAY = '2026-05-24';

TB.util = (() => {
    const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const qs = (sel, root = document) => root.querySelector(sel);
    const qsa = (sel, root = document) => Array.from(root.querySelectorAll(sel));
    const on = (root, event, selector, handler) => root.addEventListener(event, (e) => {
        const target = e.target.closest(selector);
        if (target && root.contains(target)) handler(e, target);
    });
    let counter = 0;
    const id = (prefix = 'id') => `${prefix}-${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 5)}`;

    const nbsp = ' ';
    const group = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, nbsp);
    function money(n, { sign = false, decimals } = {}) {
        const v = Number(n) || 0;
        const abs = Math.abs(v);
        const d = decimals ?? (Math.round(abs) === abs ? 0 : 2);
        const [i, f] = abs.toFixed(d).split('.');
        const body = group(i) + (f ? ',' + f : '') + nbsp + '€';
        if (!sign) return (v < 0 ? '−' : '') + body;
        return (v > 0.004 ? '+' : v < -0.004 ? '−' : '') + (v > 0.004 || v < -0.004 ? nbsp : '') + body;
    }
    const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    // parse 'YYYY-MM-DD' as local date parts (no timezone shift)
    const parts = (iso) => { const [y, m, d] = String(iso).split('-').map(Number); return { y, m, d, dt: new Date(y, m - 1, d) }; };
    function date(iso, { weekday = true, year = false } = {}) {
        if (!iso) return '';
        const p = parts(iso);
        return `${weekday ? WD[p.dt.getDay()] + ' ' : ''}${p.d} ${MO[p.m - 1]}${year ? ' ' + p.y : ''}`;
    }
    function dateRange(a, b) {
        if (!a) return '';
        const p = parts(a), q = parts(b || a);
        if (p.y === q.y && p.m === q.m) return `${p.d}–${q.d} ${MO[q.m - 1]} ${q.y}`;
        if (p.y === q.y) return `${p.d} ${MO[p.m - 1]} – ${q.d} ${MO[q.m - 1]} ${q.y}`;
        return `${p.d} ${MO[p.m - 1]} ${p.y} – ${q.d} ${MO[q.m - 1]} ${q.y}`;
    }
    const daysBetween = (a, b) => Math.round((parts(b).dt - parts(a).dt) / 864e5);
    const addDays = (iso, n) => { const p = parts(iso); const d = new Date(p.y, p.m - 1, p.d + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
    const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
    const param = (name) => new URLSearchParams(location.search).get(name);
    function href(page, params = {}) {
        const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v != null && v !== '')).toString();
        return page + (q ? '?' + q : '');
    }
    const clone = (o) => JSON.parse(JSON.stringify(o));
    const today = () => {
        if (TB.config && TB.config.demoClock) return TB.DEMO_TODAY;
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    };
    const initials = (name) => String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

    return { esc, qs, qsa, on, id, money, date, dateRange, daysBetween, addDays, plural, param, href, clone, today, initials, MO, WD };
})();

/* TB.page(name, init): every page script ends with this. It waits for the
   DOM and for TB.ready (signed-in user and data loaded), runs init(), and
   logs (never throws) so one broken page part does not blank the screen. */
TB.page = function (name, init) {
    const app = () => document.getElementById('app');
    const run = () => {
        if (app() && !app().children.length) app().innerHTML = '<p class="tb-loading" role="status">Loading…</p>';
        Promise.resolve(TB.ready).then(() => {
            if (TB.startupError) {
                if (app()) app().innerHTML = `<div class="tb-loading" role="alert"><h1>Could not load TravelBuddy</h1><p>${TB.util.esc(TB.startupError.message || TB.startupError)}</p><p><button class="btn" onclick="location.reload()">Try again</button></p></div>`;
                return;
            }
            try { init(); }
            catch (err) { console.error(`[TravelBuddy] page "${name}" failed:`, err); }
        });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
    else run();
};
