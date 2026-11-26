/**
 * TravelBuddy – sign up / log in (login.html). One centred column.
 *   - Tabs "Sign up" | "Log in" (role=tablist); #signup / #login in the URL selects the tab
 *     (default: Log in).
 *   - Sign up / log in use the async auth API (TB.session.signUp / signIn). The submit button is
 *     disabled while waiting. A new account always starts empty. needsConfirm -> "Check your email".
 *   - After success: the `next` parameter (safe relative page only), else home.html.
 *     When `next` contains join=, a banner says the user was invited to a trip.
 *   - Demo mode only (TB.session.isDemo): "Demo – sign in as" list (-> home.html?as=<id>), the
 *     "any password works" hint, Switch user (?switch=1).
 *   - Signed in without ?switch: notice with "Go to my trips" / "Sign out".
 * Uses: TB.session, TB.ui.avatar/toast, TB.shell.logo, TB.perm.roleLabel, TB.util.
 */
TB.page('login', () => {
    const { esc, qs, qsa, on } = TB.util;
    const DEMO = TB.session.isDemo, LISBON = 't-lisbon';
    const SAMPLE_IDS = DEMO ? TB.seed.state().users.map((u) => u.id) : [];
    const switching = DEMO && TB.util.param('switch') === '1';
    const nextRaw = TB.util.param('next') || '';
    const nextPage = /^[a-z-]+\.html([?#][^\s]*)?$/.test(nextRaw) && !nextRaw.includes('//') && !nextRaw.includes(':') ? nextRaw : 'home.html';
    const invitedToJoin = /[?&]join=/.test(nextRaw);
    const root = document.getElementById('app');
    let tab = location.hash === '#signup' ? 'signup' : 'login';
    let showPw = false;
    let busy = false;
    let confirmEmail = '';      // set after sign up when the email must be confirmed first
    let errors = {};            // field -> message (per tab, cleared on tab change)
    let draft = { name: '', email: '', password: '', lemail: '', lpassword: '' };

    const emailOk = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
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

    // real accounts (Supabase): two shared demo log-ins with the sample trips (supabase/demo.sql)
    const DEMO_PW = 'travelbuddy-demo';
    const DEMO_ACCOUNTS = [
        { email: 'jakub@example.com', name: 'Jakub Dvořák', color: '#24563F', role: 'Organiser · Lisbon trip' },
        { email: 'eliska@example.com', name: 'Eliška Černá', color: '#3B7EA1', role: 'Member · Lisbon trip' }
    ];
    function demoAccounts() {
        const rows = DEMO_ACCOUNTS.map((a) => `<li><button type="button" class="lg-user" data-demo-login="${esc(a.email)}">${TB.ui.avatar({ id: a.email, name: a.name, color: a.color }, { size: 36 })}<span class="lg-user-t"><strong>${esc(a.name)}</strong><span class="small muted">${esc(a.role)}</span></span><span class="lg-go">${TB.icon('chev', 18)}</span></button></li>`).join('');
        return `<section class="lg-demo" aria-labelledby="lg-demo-h"><h2 id="lg-demo-h" class="label">Try the demo trips</h2>
            <p class="small muted">Shared demo accounts with sample trips – everyone testing uses the same ones. Password: <strong>${DEMO_PW}</strong>. For your own trips, create an account.</p>
            <ul class="lg-users">${rows}</ul></section>`;
    }

    function signupPanel() {
        return `<h2 class="lg-h2">Create your account</h2><p class="muted lg-sub">One account for all your trips.</p>
        <form data-signup novalidate class="lg-form">
            <div class="field"><label for="su-name">Full name</label><input class="input" id="su-name" name="name" autocomplete="name" placeholder="e.g. Jana Nováková" value="${esc(draft.name)}" required${inv('name')}${desc('name', 'su-name')}>${err('name', 'su-name')}</div>
            <div class="field"><label for="su-email">Email</label><input class="input" id="su-email" name="email" type="email" autocomplete="email" placeholder="you@example.com" value="${esc(draft.email)}" required${inv('email')}${desc('email', 'su-email')}>${err('email', 'su-email')}</div>
            <div class="field"><label for="su-pw">Password</label><div class="lg-pw"><input class="input" id="su-pw" name="password" type="${showPw ? 'text' : 'password'}" autocomplete="new-password" placeholder="At least 8 characters" value="${esc(draft.password)}" required${inv('password')}${desc('password', 'su-pw')}><button type="button" class="lg-pw-t" data-toggle-pw aria-pressed="${showPw}" aria-label="${showPw ? 'Hide' : 'Show'} password">${showPw ? 'Hide' : 'Show'}</button></div>${err('password', 'su-pw')}</div>
            <button type="submit" class="btn btn-primary lg-full" data-submit>Create account</button>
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
            <button type="submit" class="btn btn-primary lg-full" data-submit>Log in</button>
            ${DEMO ? '<p class="small muted lg-hint">Demo: use any sample email, e.g. jakub@example.com, with any password.</p>' : ''}
        </form>
        <p class="lg-switch">New here? <button type="button" class="link-btn" data-goto-signup>Create an account</button></p>`;
    }
    function notice() {
        const u = TB.session.user();
        if (!u || switching) return '';
        return `<div class="lg-notice" role="status"><span>You're signed in as <strong>${esc(u.name)}</strong></span><span class="lg-notice-a"><a class="btn btn-sm btn-primary" href="home.html">Go to my trips</a><button type="button" class="btn btn-sm" data-signout>Sign out</button></span></div>`;
    }
    function inviteBanner() {
        return invitedToJoin ? `<div class="lg-invite" role="status"><p><strong>You've been invited to a trip</strong> – create an account or log in to join it.</p></div>` : '';
    }
    function confirmPanel() {
        return `<div class="lg-panel" role="status"><h2 class="lg-h2">Check your email</h2><p class="muted lg-sub">We sent a confirmation link to <strong>${esc(confirmEmail)}</strong>. Open it, then log in.</p><button type="button" class="btn btn-primary lg-full" data-goto-login-confirmed>Log in</button></div>`;
    }
    function card() {
        if (confirmEmail) return `<div class="card lg-card">${confirmPanel()}</div>`;
        return `<div class="card lg-card">${inviteBanner()}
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
            ${DEMO && !switching ? demoList() : ''}
            ${!DEMO && !TB.session.user() ? demoAccounts() : ''}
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
    function setBusy(on, label) {
        busy = on;
        const b = qs('[data-submit]');
        if (b) { b.disabled = on; if (label) b.textContent = on ? label : b.dataset.label; }
    }
    const goNext = () => { location.href = nextPage; };

    async function submitSignup() {
        if (busy) return;
        readDraft();
        const name = draft.name.trim(), email = draft.email.trim(), pw = draft.password;
        errors = {};
        if (!name) errors.name = 'Enter your full name.';
        if (!email) errors.email = 'Enter your email.';
        else if (!emailOk(email)) errors.email = 'Enter a valid email address, e.g. you@example.com.';
        if (!pw) errors.password = 'Choose a password.';
        else if (pw.length < 8) errors.password = 'Use at least 8 characters.';
        if (Object.keys(errors).length) {
            render();
            const bad = ['name', 'email', 'password'].find((k) => errors[k]);
            const el = qs({ name: '#su-name', email: '#su-email', password: '#su-pw' }[bad]); if (el) el.focus();
            return;
        }
        setBusy(true, 'Creating account…');
        let r;
        try { r = await TB.session.signUp({ name, email, password: pw }); }
        catch (e) { r = { ok: false, error: (e && e.message) || 'Something went wrong. Please try again.' }; }
        if (r.ok && r.needsConfirm) { confirmEmail = email; busy = false; render('[data-goto-login-confirmed]'); return; }
        if (r.ok) { goNext(); return; }
        busy = false;
        if (r.error === 'exists') { errors.email = 'An account with this email exists – log in instead'; errors.emailTaken = true; draft.lemail = email; render('#su-email'); return; }
        errors.email = r.error || 'Something went wrong. Please try again.';
        render('#su-email');
    }
    async function submitLogin() {
        if (busy) return;
        readDraft();
        const email = draft.lemail.trim(), pw = draft.lpassword;
        errors = {};
        if (!email) errors.lemail = 'Enter your email.';
        else if (!emailOk(email)) errors.lemail = 'Enter a valid email address.';
        if (!pw && !errors.lemail) errors.lpassword = DEMO ? 'Enter your password (in the demo, any password works).' : 'Enter your password.';
        if (Object.keys(errors).length) { render(errors.lemail ? '#li-email' : '#li-pw'); return; }
        setBusy(true, 'Logging in…');
        let r;
        try { r = await TB.session.signIn({ email, password: pw }); }
        catch (e) { r = { ok: false, error: (e && e.message) || 'Something went wrong. Please try again.' }; }
        if (r.ok) { goNext(); return; }
        busy = false;
        errors.lemail = r.error === 'invalid' ? 'Wrong email or password.'
            : r.error === 'unconfirmed' ? 'Confirm your email first – open the link we sent you.'
            : (r.error || 'Something went wrong. Please try again.');
        render('#li-email');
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
    on(root, 'click', '[data-demo-login]', (e, b) => { setTab('login'); draft.lemail = b.dataset.demoLogin; draft.lpassword = DEMO_PW; render(); submitLogin(); });
    on(root, 'click', '[data-signin]', (e, b) => { location.href = 'home.html?as=' + encodeURIComponent(b.dataset.signin); });
    on(root, 'click', '[data-goto-login-confirmed]', () => { draft.lemail = draft.email; confirmEmail = ''; setTab('login', '#li-pw'); });
    on(root, 'click', '[data-signout]', async () => { await TB.session.signOut(); render(); });
    on(root, 'submit', '[data-signup]', (e) => { e.preventDefault(); submitSignup(); });
    on(root, 'submit', '[data-login]', (e) => { e.preventDefault(); submitLogin(); });
    window.addEventListener('hashchange', () => {
        const t = location.hash === '#signup' ? 'signup' : location.hash === '#login' ? 'login' : null;
        if (t && t !== tab) { readDraft(); tab = t; errors = {}; confirmEmail = ''; render(); }
    });
    render();
});
