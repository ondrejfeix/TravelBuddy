/**
 * TravelBuddy – sign up / log in (login.html). One centred column.
 *   - Tabs "Sign up" | "Log in" (role=tablist); #signup / #login in the URL selects the tab
 *     (default: Log in).
 *   - Sign up creates a user in the store, a pending invitation from Tereza to the Lisbon trip and an
 *     'invited' member record, signs in and goes to home.html.
 *   - Log in: any password works for an existing email (demo).
 *   - "Demo – sign in as": the 10 sample users, one click signs in (?switch=1 puts it first,
 *     heading "Switch user"). Signed in without ?switch: notice with "Go to my trips" / "Sign out".
 * Uses: TB.store.update/uid, TB.session, TB.ui.avatar/toast, TB.shell.logo, TB.perm.roleLabel, TB.util.
 */
TB.page('login', () => {
    const { esc, qs, qsa, on } = TB.util;
    const PALETTE = ['#24563F', '#A0632A', '#3B7EA1', '#8A5BB5', '#C2477A', '#23766C'];
    const SAMPLE_IDS = TB.seed.state().users.map((u) => u.id);
    const LISBON = 't-lisbon', INVITER = 'u-tereza';
    const switching = TB.util.param('switch') === '1';
    const root = document.getElementById('app');
    let tab = location.hash === '#signup' ? 'signup' : 'login';
    let showPw = false;
    let errors = {};            // field -> message (per tab, cleared on tab change)
    let draft = { name: '', email: '', password: '', lemail: '', lpassword: '' };

    const emailOk = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
    const findUser = (email) => TB.store.state.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    const firstName = (id) => (TB.store.user(id) || { name: '' }).name.split(' ')[0];

    function err(name, id) { return errors[name] ? `<span class="field-error" id="${id}-err" role="alert">${esc(errors[name])}${name === 'email' && errors.emailTaken ? ' <button type="button" class="link-btn" data-goto-login>Log in</button>' : ''}</span>` : ''; }
    const inv = (name) => errors[name] ? ' aria-invalid="true"' : '';
    const desc = (name, id) => errors[name] ? ` aria-describedby="${id}-err"` : '';

    function demoList() {
        const lisbon = TB.store.trip(LISBON);
        const rows = SAMPLE_IDS.map((id) => TB.store.user(id)).filter(Boolean).map((u) => {
            const m = lisbon && TB.perm.member(lisbon, u.id);
            const role = m ? (m.status === 'invited' ? 'Invited to Lisbon' : TB.perm.roleLabel(m.role) + ' · Lisbon') : 'Not on the Lisbon trip';
            return `<li><button type="button" class="lg-user" data-signin="${esc(u.id)}">${TB.ui.avatar(u, { size: 36 })}<span class="lg-user-t"><strong>${esc(u.name)}</strong><span class="small muted">${esc(role)}</span></span><span class="lg-go">${TB.icon('chev', 18)}</span></button></li>`;
        }).join('');
        return `<section class="lg-demo" aria-labelledby="lg-demo-h"><h2 id="lg-demo-h" class="label">${switching ? 'Switch user' : 'Demo – sign in as'}</h2><ul class="lg-users">${rows}</ul></section>`;
    }

    function signupPanel() {
        return `<h2 class="lg-h2">Create your account</h2><p class="muted lg-sub">One account for all your trips.</p>
        <form data-signup novalidate class="lg-form">
            <div class="field"><label for="su-name">Full name</label><input class="input" id="su-name" name="name" autocomplete="name" placeholder="e.g. Jana Nováková" value="${esc(draft.name)}" required${inv('name')}${desc('name', 'su-name')}>${err('name', 'su-name')}</div>
            <div class="field"><label for="su-email">Email</label><input class="input" id="su-email" name="email" type="email" autocomplete="email" placeholder="you@example.com" value="${esc(draft.email)}" required${inv('email')}${desc('email', 'su-email')}>${err('email', 'su-email')}</div>
            <div class="field"><label for="su-pw">Password</label><div class="lg-pw"><input class="input" id="su-pw" name="password" type="${showPw ? 'text' : 'password'}" autocomplete="new-password" placeholder="At least 8 characters" value="${esc(draft.password)}" required${inv('password')}${desc('password', 'su-pw')}><button type="button" class="lg-pw-t" data-toggle-pw aria-pressed="${showPw}" aria-label="${showPw ? 'Hide' : 'Show'} password">${showPw ? 'Hide' : 'Show'}</button></div>${err('password', 'su-pw')}</div>
            <button type="submit" class="btn btn-primary lg-full">Create account</button>
        </form>
        <div class="lg-or"><span>or</span></div>
        <button type="button" class="btn lg-full" data-google><span class="lg-g" aria-hidden="true">G</span>Continue with Google</button>
        <p class="small muted lg-legal">By creating an account you agree to the <a href="#" data-na>Terms</a> and the <a href="#" data-na>Privacy policy</a>.</p>
        <p class="lg-switch">Already have an account? <button type="button" class="link-btn" data-goto-login>Log in</button></p>`;
    }
    function loginPanel() {
        return `<form data-login novalidate class="lg-form">
            <div class="field"><label for="li-email">Email</label><input class="input" id="li-email" name="email" type="email" autocomplete="email" placeholder="you@example.com" value="${esc(draft.lemail)}" required${inv('lemail')}${desc('lemail', 'li-email')}>${err('lemail', 'li-email')}</div>
            <div class="field"><div class="lg-pwhead"><label for="li-pw">Password</label><button type="button" class="link-btn" data-na>Forgot password?</button></div><input class="input" id="li-pw" name="password" type="password" autocomplete="current-password" placeholder="Your password" value="${esc(draft.lpassword)}" required${inv('lpassword')}${desc('lpassword', 'li-pw')}>${err('lpassword', 'li-pw')}</div>
            <button type="submit" class="btn btn-primary lg-full">Log in</button>
            <p class="small muted lg-hint">Demo: use any sample email, e.g. jakub@example.com, with any password.</p>
        </form>
        <p class="lg-switch">New here? <button type="button" class="link-btn" data-goto-signup>Create an account</button></p>`;
    }
    function notice() {
        const u = TB.session.user();
        if (!u || switching) return '';
        return `<div class="lg-notice" role="status"><span>You're signed in as <strong>${esc(u.name)}</strong></span><span class="lg-notice-a"><a class="btn btn-sm btn-primary" href="home.html">Go to my trips</a><button type="button" class="btn btn-sm" data-signout>Sign out</button></span></div>`;
    }
    function inviteBanner() {
        const inviter = TB.store.user(INVITER), trip = TB.store.trip(LISBON);
        return inviter && trip ? `<div class="lg-invite">${TB.ui.avatar(inviter, { size: 44 })}<p><strong>${esc(inviter.name.split(' ')[0])}</strong> invited you to <strong>${esc(trip.name)}</strong> – create an account to join</p></div>` : '';
    }
    function card() {
        return `<div class="card lg-card">${tab === 'signup' ? inviteBanner() : ''}
            <div class="segmented lg-tabs" role="tablist" aria-label="Account">
                <button type="button" role="tab" id="tab-signup" aria-controls="panel-signup" aria-selected="${tab === 'signup'}" tabindex="${tab === 'signup' ? 0 : -1}" data-tab="signup">Sign up</button>
                <button type="button" role="tab" id="tab-login" aria-controls="panel-login" aria-selected="${tab === 'login'}" tabindex="${tab === 'login' ? 0 : -1}" data-tab="login">Log in</button>
            </div>
            <div role="tabpanel" id="panel-${tab}" aria-labelledby="tab-${tab}" class="lg-panel">${tab === 'signup' ? signupPanel() : loginPanel()}</div>
        </div>`;
    }
    function render(focus) {
        root.innerHTML = `<main class="lg-page">
            <div class="lg-head">${TB.shell.logo('index.html')}<h1>Plan the trip together. Live it together.</h1><p class="muted">Shared packing list, one itinerary and fair costs for the whole group.</p></div>
            ${notice()}
            ${switching ? demoList() : ''}
            ${card()}
            ${switching ? '' : demoList()}
        </main>`;
        document.title = (tab === 'signup' ? 'Sign up' : 'Log in') + ' · TravelBuddy';
        if (focus) { const el = qs(focus); if (el) el.focus(); }
    }

    function setTab(t, focus) {
        tab = t; errors = {};
        if (history.replaceState) history.replaceState(null, '', '#' + t);
        render(focus);
    }
    function readDraft() {
        const v = (id) => (qs(id) ? qs(id).value : null);
        if (qs('#su-name')) draft = { ...draft, name: v('#su-name'), email: v('#su-email'), password: v('#su-pw') };
        if (qs('#li-email')) draft = { ...draft, lemail: v('#li-email'), lpassword: v('#li-pw') };
    }
    function signIn(id) { TB.session.signIn(id); location.href = 'home.html'; }

    function submitSignup() {
        readDraft();
        const name = draft.name.trim(), email = draft.email.trim(), pw = draft.password;
        errors = {};
        if (!name) errors.name = 'Enter your full name.';
        if (!email) errors.email = 'Enter your email.';
        else if (!emailOk(email)) errors.email = 'Enter a valid email address, e.g. you@example.com.';
        else if (findUser(email)) { errors.email = 'An account with this email exists – log in instead'; errors.emailTaken = true; draft.lemail = email; }
        if (!pw) errors.password = 'Choose a password.';
        else if (pw.length < 8) errors.password = 'Use at least 8 characters.';
        if (Object.keys(errors).length) {
            render();
            const bad = ['name', 'email', 'password'].find((k) => errors[k]);
            const el = qs({ name: '#su-name', email: '#su-email', password: '#su-pw' }[bad]); if (el) el.focus();
            return;
        }
        const id = TB.store.uid('u');
        TB.store.update((s) => {
            s.users.push({ id, name, email, color: PALETTE[s.users.length % PALETTE.length] });
            const trip = s.trips.find((t) => t.id === LISBON);
            if (trip) {
                s.invitations.push({ id: TB.store.uid('inv'), tripId: LISBON, fromUserId: INVITER, toUserId: id, status: 'pending', at: TB.util.today() });
                trip.members.push({ userId: id, role: 'member', status: 'invited', invitedAt: TB.util.today() });
            }
        });
        signIn(id);
    }
    function submitLogin() {
        readDraft();
        const email = draft.lemail.trim(), pw = draft.lpassword;
        errors = {};
        if (!email) errors.lemail = 'Enter your email.';
        else if (!emailOk(email)) errors.lemail = 'Enter a valid email address.';
        else if (!findUser(email)) errors.lemail = 'We could not find an account with this email. Try a sample email, e.g. jakub@example.com.';
        if (!pw && !errors.lemail) errors.lpassword = 'Enter your password (in the demo, any password works).';
        if (Object.keys(errors).length) { render(errors.lemail ? '#li-email' : '#li-pw'); return; }
        signIn(findUser(email).id);
    }

    on(root, 'click', '[data-tab]', (e, b) => { readDraft(); setTab(b.dataset.tab, '#tab-' + b.dataset.tab); });
    on(root, 'keydown', '[data-tab]', (e) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
        e.preventDefault(); readDraft(); const next = tab === 'signup' ? 'login' : 'signup'; setTab(next, '#tab-' + next);
    });
    on(root, 'click', '[data-goto-login]', () => { readDraft(); if (!draft.lemail) draft.lemail = draft.email; setTab('login', '#li-pw'); });
    on(root, 'click', '[data-goto-signup]', () => { readDraft(); setTab('signup', '#su-name'); });
    on(root, 'click', '[data-toggle-pw]', () => { readDraft(); showPw = !showPw; render('[data-toggle-pw]'); });
    on(root, 'click', '[data-google]', () => TB.ui.toast('Not available in the demo'));
    on(root, 'click', '[data-na]', (e) => { e.preventDefault(); TB.ui.toast('Not available in the demo'); });
    on(root, 'click', '[data-signin]', (e, b) => signIn(b.dataset.signin));
    on(root, 'click', '[data-signout]', () => { TB.session.signOut(); render(); });
    on(root, 'submit', '[data-signup]', (e) => { e.preventDefault(); submitSignup(); });
    on(root, 'submit', '[data-login]', (e) => { e.preventDefault(); submitLogin(); });
    window.addEventListener('hashchange', () => {
        const t = location.hash === '#signup' ? 'signup' : location.hash === '#login' ? 'login' : null;
        if (t && t !== tab) { readDraft(); tab = t; errors = {}; render(); }
    });
    render();
});
