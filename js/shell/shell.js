/**
 * TravelBuddy – app shell. Builds the frame around a page's content.
 *
 *   TB.shell.trip(active, render)
 *       For pages INSIDE a trip (Overview, Packing list, Itinerary, Budget, Journal, People).
 *       Requires a signed-in user who is a member of the trip (else redirects).
 *       Renders the sidebar (logo, trip switcher, navigation with counts, the user box
 *       with Switch user / Reset sample data / Log out) and a <main class="main">.
 *       active: 'overview' | 'packing' | 'itinerary' | 'budget' | 'journal' | 'people'
 *       render(main, ctx) is called now and again after every store change;
 *       ctx = { trip, me, uid, role, isManager }. It should (re)build main.innerHTML
 *       and (re)bind listeners on elements inside main (main itself is kept, so
 *       listeners on main survive; bind those once with ctx.first === true).
 *
 *   TB.shell.home(active, render)
 *       For signed-in pages outside a trip (Home). Top bar with My trips /
 *       Invitations (badge) and the user menu, a footer, and <main class="page">.
 *       active: 'trips' | 'invitations'. Same render(main, ctx) contract; ctx = { me, uid }.
 *
 *   TB.shell.logo(href)       logo link html (also used by public pages)
 *   TB.shell.userMenu(anchor) the account menu (Switch user, Reset sample data, Log out)
 *   TB.shell.pageHead({ eyebrow, title, sub, actions }) → html of the standard page header
 */
TB.shell = (() => {
    const { esc, href } = TB.util;
    const NAV = [
        { id: 'overview', label: 'Overview', icon: 'home', page: 'trip.html' },
        { id: 'packing', label: 'Packing list', icon: 'bag', page: 'packing.html' },
        { id: 'itinerary', label: 'Itinerary', icon: 'map', page: 'itinerary.html' },
        { id: 'budget', label: 'Budget', icon: 'coin', page: 'budget.html' },
        { id: 'journal', label: 'Journal', icon: 'book', page: 'journal.html' },
        { id: 'people', label: 'People', icon: 'users', page: 'people.html' }
    ];
    const logo = (to = 'home.html') => `<a class="logo" href="${to}" aria-label="TravelBuddy home"><svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><rect x="0.5" y="0.5" width="31" height="31" rx="9" fill="var(--color-primary)"></rect><path d="M6 23 L13 12 L17 18 L20 14 L26 23 Z" fill="var(--color-surface)"></path><circle cx="22" cy="9" r="2.5" fill="var(--color-accent)"></circle></svg><span>TravelBuddy</span></a>`;

    function pageHead({ eyebrow, title, sub, actions = '' }) {
        return `<header class="page-head"><div>${eyebrow ? `<p class="label">${esc(eyebrow)}</p>` : ''}<h1>${esc(title)}</h1>${sub ? `<p class="sub">${sub}</p>` : ''}</div><div class="actions">${actions}</div></header>`;
    }

    function userMenu(anchor) {
        const logout = { label: 'Log out', icon: 'logout', onSelect: async () => { await TB.session.signOut(); location.href = 'index.html'; } };
        if (!TB.session.isDemo) { TB.ui.menu(anchor, [logout]); return; }
        TB.ui.menu(anchor, [
            { label: 'Switch user', icon: 'users', onSelect: () => { location.href = 'login.html?switch=1'; } },
            { label: 'Reset sample data', icon: 'undo', onSelect: async () => {
                if (await TB.ui.confirm('All changes made in this browser are replaced by the original sample data.', { title: 'Reset sample data?', confirmLabel: 'Reset', danger: true })) {
                    TB.store.reset(); location.reload();
                }
            } },
            logout
        ]);
    }

    function counts(trip, uid) {
        const p = TB.calc.packing(trip, uid);
        return { packing: p.total ? p.pct + ' %' : '', itinerary: trip.days.length ? TB.util.plural(trip.days.length, 'day', 'days') : '', people: String(trip.members.length) };
    }

    function trip(active, render) {
        const me = TB.session.requireUser(); if (!me) return;
        const t0 = TB.session.requireTrip(); if (!t0) return;
        const root = document.getElementById('app') || document.body;
        root.innerHTML = `<div class="app"><aside class="sidebar" aria-label="Trip navigation"></aside><main class="main" id="main" tabindex="-1"></main></div>`;
        const side = root.querySelector('.sidebar');
        const main = root.querySelector('.main');
        let first = true;
        function draw() {
            const t = TB.store.trip(t0.id);
            const uid = me.id;
            if (!t || !TB.perm.member(t, uid)) { location.href = 'home.html'; return; }
            const c = counts(t, uid);
            const role = TB.perm.role(t, uid);
            side.innerHTML = `${logo('home.html')}
                <button type="button" class="trip-switch" data-trip-switch aria-haspopup="true" aria-expanded="false"><span class="t"><span class="label">Trip</span><strong>${esc(t.name)}</strong></span>${TB.icon('down', 18)}</button>
                <nav class="sidenav" aria-label="Trip">${NAV.map((n) => `<a href="${href(n.page, { trip: t.id })}"${n.id === active ? ' aria-current="page"' : ''}>${TB.icon(n.icon)}<span>${n.label}</span>${c[n.id] ? `<span class="count">${esc(c[n.id])}</span>` : ''}</a>`).join('')}</nav>
                <div class="side-foot"><div class="row" style="gap:10px;flex-wrap:nowrap">${TB.ui.avatar(me, { size: 36, ring: 'var(--color-ground)' })}<span style="display:flex;flex-direction:column;min-width:0;flex:1"><strong style="font-size:14px">${esc(me.name)}</strong><span class="small muted">${esc(TB.perm.roleLabel(role))}</span></span><button type="button" class="btn btn-icon btn-sm btn-ghost" data-user-menu aria-label="Account menu" aria-haspopup="true">${TB.icon('more', 18)}</button></div>
                ${TB.session.isDemo ? '<span class="chip chip-accent" style="align-self:flex-start">Demo · sample data</span>' : ''}</div>`;
            render(main, { trip: t, me, uid, role, isManager: TB.perm.isManager(t, uid), first });
            first = false;
        }
        TB.util.on(side, 'click', '[data-user-menu]', (e, b) => userMenu(b));
        TB.util.on(side, 'click', '[data-trip-switch]', (e, b) => {
            const mine = TB.session.tripsOf(me.id);
            TB.ui.menu(b, [...mine.map((t) => ({ label: t.name, icon: 'map', onSelect: () => { location.href = href(location.pathname.split('/').pop() || 'trip.html', { trip: t.id }); } })),
                { label: 'All my trips', icon: 'home', onSelect: () => { location.href = 'home.html'; } }]);
        });
        draw();
        TB.store.subscribe(draw);
        document.title = `${(NAV.find((n) => n.id === active) || {}).label || 'Trip'} · ${t0.name} · TravelBuddy`;
    }

    function home(active, render) {
        const me = TB.session.requireUser(); if (!me) return;
        const root = document.getElementById('app') || document.body;
        root.innerHTML = `<header class="topbar"><div class="topbar-inner"></div></header><main class="page" id="main" tabindex="-1"></main>
            <footer class="footer"><div class="footer-inner">${logo('home.html')}<nav aria-label="Footer"><a href="#">Help</a><a href="#">Privacy</a><a href="#">Terms</a><button type="button" class="link-btn" data-logout style="color:var(--color-muted);font-weight:400">Log out</button></nav><span>© TravelBuddy · ${TB.session.isDemo ? 'demo with sample data' : 'test version'}</span></div></footer>`;
        const bar = root.querySelector('.topbar-inner');
        const main = root.querySelector('#main');
        let first = true;
        function draw() {
            const u = TB.store.user(me.id);
            const pending = TB.store.state.invitations.filter((i) => i.toUserId === me.id && i.status === 'pending').length;
            bar.innerHTML = `${logo('home.html')}<nav class="topnav" aria-label="Main"><a href="home.html"${active === 'trips' ? ' aria-current="page"' : ''}>My trips</a><a href="home.html#invitations"${active === 'invitations' ? ' aria-current="page"' : ''}>Invitations${pending ? ` <span class="badge">${pending}</span>` : ''}</a></nav>
                <div class="userbox">${TB.ui.avatar(u, { size: 36, ring: 'var(--color-ground)' })}<span class="name">${esc(u.name.split(' ')[0])}</span><button type="button" class="btn btn-icon btn-sm btn-ghost" data-user-menu aria-label="Account menu" aria-haspopup="true">${TB.icon('down', 18)}</button></div>`;
            render(main, { me: u, uid: u.id, first });
            first = false;
        }
        TB.util.on(bar, 'click', '[data-user-menu]', (e, b) => userMenu(b));
        TB.util.on(root, 'click', '[data-logout]', async () => { await TB.session.signOut(); location.href = 'index.html'; });
        draw();
        TB.store.subscribe(draw);
    }

    return { trip, home, logo, userMenu, pageHead, NAV };
})();
