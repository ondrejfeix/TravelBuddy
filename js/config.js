/**
 * TravelBuddy – configuration: which backend stores the data.
 *
 *   'supabase'  real accounts and shared data (used on a website, e.g. GitHub
 *               Pages, when the anon key is set)
 *   'local'     everything in this browser, with the sample data (used when
 *               the page is opened as a file: development and tests).
 *               Force either with ?backend=local or ?backend=supabase (remembered in this
 *               browser; ?backend=auto goes back to the default).
 *
 * The anon key is meant to be public: it only lets the app talk to Supabase,
 * and the access rules in supabase/schema.sql decide who sees what.
 * NEVER put the service_role (secret) key here.
 */
window.TB = window.TB || {};
TB.config = (() => {
    const supabaseUrl = 'https://vucnmoxfuhfnexyxwodx.supabase.co';
    const supabaseAnonKey = 'sb_publishable_ji2iuYEKJHYuuVTdjl5YRQ_tWvFd09n';   // Project Settings › API Keys › anon / publishable key

    const KEY = 'travelbuddy.backend';
    let forced = null;
    try {
        const p = new URLSearchParams(location.search).get('backend');
        if (p === 'local' || p === 'supabase') localStorage.setItem(KEY, p);
        if (p === 'auto') localStorage.removeItem(KEY);
        forced = localStorage.getItem(KEY);
    } catch (e) { /* no storage */ }
    // opened as a file (development, tests): local; on a website (GitHub Pages): Supabase
    const backend = forced || (supabaseAnonKey && location.protocol !== 'file:' ? 'supabase' : 'local');
    return {
        backend, supabaseUrl, supabaseAnonKey,
        localSeed: true,             // local backend starts with the sample data
        demoClock: backend === 'local' // local: "today" is the sample's 24 May 2026
    };
})();
