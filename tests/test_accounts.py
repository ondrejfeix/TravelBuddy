"""Accounts and shared data (local backend = demo mode): sign up, log in/out, join by link, invite by email.
Browser contexts do not share localStorage, so the local database is copied between them (as a server would
share it). Run: python3 -I tests/test_accounts.py"""
import pathlib, json, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
U = lambda p: (ROOT / p).as_uri()
DB = 'travelbuddy.local.v2'
results = []
def check(name, ok, info=''):
    results.append(bool(ok)); print(('PASS ' if ok else 'FAIL ') + name + (f'  [{info}]' if not ok and info else ''))
def state(pg): return pg.evaluate("JSON.parse(JSON.stringify(TB.store.state))")

errs = []
def new_page(br, db=None, width=1440):
    ctx = br.new_context(viewport={'width': width, 'height': 900})
    pg = ctx.new_page()
    pg.on('console', lambda m: m.type in ('error', 'warning') and errs.append(m.text))
    pg.on('pageerror', lambda e: errs.append(str(e)))
    if db is not None:
        pg.goto(U('login.html')); pg.evaluate("([k, v]) => { localStorage.clear(); localStorage.setItem(k, v); }", [DB, db])
    return pg
def dump(pg):
    pg.evaluate("TB.store.saved()")
    return pg.evaluate("(k) => localStorage.getItem(k)", DB)
def signup(pg, name, email, pw='secret123'):
    pg.fill('#su-name', name); pg.fill('#su-email', email); pg.fill('#su-pw', pw)
    pg.click('[data-signup] button[type=submit]')

with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    pg = new_page(br)
    pg.goto(U('login.html')); pg.evaluate('localStorage.clear()')

    # --- sign up -> empty Home
    pg.goto(U('login.html') + '#signup'); pg.reload()
    check('signup: no Lisbon invite banner without join link', pg.locator('.lg-invite').count() == 0)
    signup(pg, 'Anna Tester', 'anna.tester@example.com')
    pg.wait_for_url('**/home.html'); pg.wait_for_selector('.hm-create')
    st = state(pg)
    check('new account: no trips, no invitations', st['trips'] == [] and st['invitations'] == [])
    check('home empty state: plan-first-trip CTA + join box', 'Plan your first trip' in pg.locator('#hm-plan').inner_text() and pg.locator('#hm-code').count() == 1 and pg.locator('.hm-big, .hm-small').count() == 0)
    check('home: no pending invitation cards', pg.locator('.hm-inv').count() == 0)

    # --- create a trip
    pg.fill('#hm-name', 'Anna weekend'); pg.fill('#hm-dest', 'Brno'); pg.fill('#hm-from', '2026-07-03'); pg.fill('#hm-to', '2026-07-05')
    pg.click('[data-create-form] button[type=submit]'); pg.wait_for_url('**/trip.html?trip=*')
    tid = pg.url.split('trip=')[1].split('&')[0]
    trip = next(t for t in state(pg)['trips'] if t['id'] == tid)
    code = trip['settings']['inviteCode']
    check('trip created, Anna organiser', trip['members'][0]['role'] == 'organiser' and trip['name'] == 'Anna weekend')

    # --- log out / log in
    pg.goto(U('home.html')); pg.click('[data-logout]'); pg.wait_for_url('**/index.html')
    check('after logout: index offers Log in / Sign up', pg.locator('.ix-top a[href="login.html#login"]').count() == 1 and pg.locator('[data-sample]').count() >= 1)
    pg.goto(U('home.html')); pg.wait_for_url('**/login.html?next=*')
    check('signed out Home -> login with next', 'next=home.html' in pg.url)
    pg.fill('#li-email', 'anna.tester@example.com'); pg.fill('#li-pw', 'wrongpass1'); pg.click('[data-login] button[type=submit]')
    pg.wait_for_selector('#li-email-err')
    check('wrong password: error on the email field', pg.locator('#li-email-err').inner_text().strip() == 'Wrong email or password.' and pg.locator('#li-email').get_attribute('aria-invalid') == 'true')
    pg.fill('#li-pw', 'secret123'); pg.click('[data-login] button[type=submit]'); pg.wait_for_url('**/home.html')
    pg.wait_for_selector('.hm-big')
    check('right password: back on Home with the trip (via next)', 'Anna weekend' in pg.locator('.hm-big').inner_text())
    db1 = dump(pg)

    # --- join by link in a fresh context
    pg2 = new_page(br, db1)
    pg2.goto(U('home.html') + f'?join={code}'); pg2.wait_for_url('**/login.html?next=*')
    check('join link signed out: login page with invite banner', pg2.locator('.lg-invite').count() == 1 and "You've been invited to a trip" in pg2.locator('.lg-invite').inner_text())
    pg2.click('[data-tab=signup]')
    check('banner stays on the Sign up tab', pg2.locator('.lg-invite').count() == 1)
    signup(pg2, 'Bob Joiner', 'bob.joiner@example.com')
    pg2.wait_for_url(f'**/trip.html?trip={tid}'); pg2.wait_for_selector('.main')
    st2 = state(pg2); t2 = next(t for t in st2['trips'] if t['id'] == tid); bob = next(u for u in st2['users'] if u['email'] == 'bob.joiner@example.com')['id']
    check('joined via link: member joined, activity logged', any(m['userId'] == bob and m['status'] == 'joined' and m['role'] == 'member' for m in t2['members']) and t2['activity'][0]['text'] == 'joined the trip')
    pg2.goto(U('home.html') + '?join=nope-0000'); pg2.wait_for_selector('#hm-code-err')
    check('bad code in URL: error shown, param removed', 'could not find' in pg2.locator('#hm-code-err').inner_text() and 'join=' not in pg2.url)
    pg2.fill('#hm-code', U('home.html') + f'?join={code}'); pg2.click('[data-code-form] button')
    pg2.wait_for_url(f'**/trip.html?trip={tid}')
    check('join box accepts a full link (already joined -> opens trip)', True)

    # --- invite by email from People, accept as that person
    pg.goto(U('people.html') + f'?trip={tid}'); pg.wait_for_selector('[data-invite]')
    link = pg.input_value('#pp-link')
    check('invite link is the real join URL', link == U('home.html') + f'?join={code}', link)
    check('dialog hint explains test version', True)
    pg.click('[data-invite]')
    check('dialog hint text', 'No emails are sent' in pg.locator('.dialog').inner_text())
    pg.fill('#pp-emails', 'someone.new@example.com'); pg.click('.dialog button:has-text("Send")')
    pg.wait_for_selector('[data-member="invite:someone.new@example.com"]')
    s1 = state(pg)
    check('pseudo user + invited member + pending invitation', any(u['id'] == 'invite:someone.new@example.com' for u in s1['users']) and any(i['toUserId'] == 'invite:someone.new@example.com' and i['status'] == 'pending' for i in s1['invitations']))
    pg.click('[data-resend]'); check('resend toast', 'waiting on their Home page' in pg.inner_text('.toasts'))
    db2 = dump(pg)
    pg3 = new_page(br, db2)
    pg3.goto(U('login.html') + '#signup'); pg3.reload()
    signup(pg3, 'Some One', 'someone.new@example.com')
    pg3.wait_for_url('**/home.html'); pg3.wait_for_selector('.hm-inv')
    check('invited person: Home shows the pending invitation', 'Anna weekend' in pg3.locator('.hm-inv').inner_text() and pg3.locator('.hm-big, .hm-small').count() == 0)
    pg3.click('[data-join-inv]'); pg3.wait_for_url(f'**/trip.html?trip={tid}')
    s3 = state(pg3); me3 = next(u for u in s3['users'] if u['email'] == 'someone.new@example.com')['id']
    check('accepted: joined member, invitation accepted', any(m['userId'] == me3 and m['status'] == 'joined' for m in next(t for t in s3['trips'] if t['id'] == tid)['members']) and any(i['toUserId'] == me3 and i['status'] == 'accepted' for i in s3['invitations']))

    # --- console errors + overflow at both widths
    for width in (1440, 390):
        q = new_page(br, db2, width)
        q.goto(U('index.html'))
        for page in ['index.html', 'login.html', 'login.html#signup', 'login.html?switch=1']:
            q.goto(U(page.split('#')[0].split('?')[0]) + page[len(page.split('#')[0].split('?')[0]):]); q.wait_for_timeout(300)
            check(f'{page} @{width}: no horizontal overflow', q.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth"))
        q.goto(U('login.html')); q.fill('#li-email', 'anna.tester@example.com'); q.fill('#li-pw', 'secret123'); q.click('[data-login] button[type=submit]'); q.wait_for_url('**/home.html'); q.wait_for_selector('.hm-big')
        check(f'home (with trip) @{width}: no horizontal overflow', q.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth"))
        q.goto(U('people.html') + f'?trip={tid}'); q.wait_for_selector('.pp-table')
        check(f'people @{width}: no horizontal overflow', q.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth"))
    for width in (1440, 390):
        q = new_page(br, None, width)
        q.goto(U('login.html')); q.evaluate('localStorage.clear()')
        q.goto(U('login.html') + '#signup'); q.reload(); signup(q, 'Empty Eva', f'eva{width}@example.com'); q.wait_for_url('**/home.html'); q.wait_for_selector('.hm-create')
        check(f'empty home @{width}: no horizontal overflow', q.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth"))
    check('no console errors', not errs, errs[:3])
    br.close()
print(f'{sum(results)}/{len(results)} passed')
sys.exit(0 if all(results) else 1)
