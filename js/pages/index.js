/**
 * TravelBuddy – public website (index.html). No sign-in needed.
 * Static content lives in index.html; this script fills in the parts that need data:
 *   - logos (TB.shell.logo), icons (TB.icon), the header / hero / CTA buttons
 *     (signed-out: Log in / Sign up / Try the sample trip; signed-in: Open my trips),
 *   - the hero preview (avatars, schematic map of the Lisbon sample from TB.seed.state()).
 * "Try the sample trip" (demo mode only) opens trip.html?trip=t-lisbon&as=u-jakub. In real mode it
 * becomes a "Create a free account" link.
 * Uses: TB.shell.logo, TB.session, TB.ui.avatar, TB.map.svg, TB.icon, TB.util.
 */
TB.page('index', () => {
    const { qsa, qs, on } = TB.util;
    const signedIn = !!TB.session.user();

    qsa('[data-logo]').forEach((el) => { el.outerHTML = TB.shell.logo('index.html'); });
    qsa('[data-icon]').forEach((el) => { el.innerHTML = TB.icon(el.dataset.icon, 22); });

    const sample = TB.session.isDemo ? '<button type="button" class="btn" data-sample>Try the sample trip</button>'
        : '<a class="btn" href="login.html#signup">Create a free account</a>';
    if (signedIn) {
        qs('[data-auth]').innerHTML = '<a class="btn btn-primary btn-sm" href="home.html">Open my trips</a>';
        qs('[data-hero-cta]').innerHTML = `<a class="btn btn-primary" href="home.html">Open my trips</a>${sample}`;
        qs('[data-final-cta]').innerHTML = `<a class="btn btn-accent" href="home.html">Open my trips</a>${sample.replace('class="btn"', 'class="btn ix-btn-light"')}`;
        qs('[data-hero-note]').textContent = `Signed in as ${TB.session.user().name}.`;
    } else {
        qs('[data-auth]').innerHTML = '<a class="ix-login" href="login.html#login">Log in</a><a class="btn btn-primary btn-sm" href="login.html#signup">Sign up</a>';
        qs('[data-hero-cta]').innerHTML = `<a class="btn btn-primary" href="login.html#signup">Sign up</a>${sample}`;
        qs('[data-final-cta]').innerHTML = `<a class="btn btn-accent" href="login.html#signup">Sign up</a>${sample.replace('class="btn"', 'class="btn ix-btn-light"')}`;
    }
    if (!TB.session.isDemo) {
        qsa('p').forEach((el) => { if (el.textContent.includes('Or look around a sample trip')) el.textContent = 'Create the trip, send the link, and plan it together.'; });
    }
    on(document.body, 'click', '[data-sample]', () => {
        location.href = TB.util.href('trip.html', { trip: 't-lisbon', as: 'u-jakub' });
    });

    // hero preview – always the pristine sample, independent of local edits
    const seed = TB.seed.state();
    qsa('[data-pv-avatars]').forEach((el) => {
        const ids = el.dataset.pvAvatars.split(',').map((x) => x.split(':'));
        el.innerHTML = `<span class="avatar-stack">${ids.map(([id, packed]) => TB.ui.avatar(seed.users.find((u) => u.id === id), { size: 28, packed: packed === '1' })).join('')}</span>`;
    });
    const lisbon = seed.trips.find((t) => t.id === 't-lisbon');
    const mapEl = qs('[data-pv-map]');
    if (lisbon && mapEl) mapEl.innerHTML = TB.map.svg(lisbon, { highlightDayId: lisbon.days[1] && lisbon.days[1].id, title: 'Map of day 2 in Lisbon' }).replace('xMidYMid meet', 'xMidYMid slice');
});
