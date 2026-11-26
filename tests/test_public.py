"""End-to-end test of index / login / home. Run: python3 -I tests/test_public.py"""
import pathlib, json
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
U = lambda p: (ROOT / p).as_uri()
res = []
def check(name, ok, info=''):
    res.append(bool(ok)); print(('PASS ' if ok else 'FAIL ') + name + (f'  [{info}]' if not ok and info else ''))

def state(pg): return pg.evaluate("JSON.parse(JSON.stringify(TB.store.state))")

def signup(pg, name, email):
    pg.goto(U('login.html') + '#signup'); pg.reload()
    pg.fill('#su-name', name); pg.fill('#su-email', email); pg.fill('#su-pw', 'secret123')
    pg.click('[data-signup] button[type=submit]'); pg.wait_for_url('**/home.html')

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    pg = b.new_context(viewport={'width': 1440, 'height': 900}).new_page()
    errs = []
    pg.on('console', lambda m: m.type in ('error', 'warning') and errs.append(m.text))
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(U('login.html')); pg.evaluate('localStorage.clear()')

    # --- public site
    pg.goto(U('index.html'))
    check('index: signed-out header has Log in / Sign up', pg.locator('.ix-top a[href="login.html#signup"]').count() == 1 and pg.locator('.ix-top a[href="login.html#login"]').count() == 1)
    check('index: sections present', all(pg.locator(s).count() for s in ['#how', '#features', '#story']))

    # --- login validation
    pg.goto(U('login.html')); 
    check('login: default tab is Log in', pg.locator('#tab-login').get_attribute('aria-selected') == 'true')
    pg.fill('#li-email', 'nobody@example.com'); pg.fill('#li-pw', 'x'); pg.click('[data-login] button[type=submit]')
    check('login: unknown email gives field error', pg.locator('#li-email-err').count() == 1 and 'Wrong email or password.' in pg.locator('#li-email-err').inner_text())
    pg.click('[data-tab=signup]')
    pg.click('[data-signup] button[type=submit]')
    check('signup: required errors', pg.locator('.field-error').count() == 3)
    pg.fill('#su-name', 'A B'); pg.fill('#su-email', 'jakub@example.com'); pg.fill('#su-pw', 'short')
    pg.click('[data-signup] button[type=submit]')
    check('signup: short password error', pg.locator('#su-pw-err').count() == 1)
    pg.fill('#su-pw', 'longenough1'); pg.click('[data-signup] button[type=submit]'); pg.wait_for_selector('#su-email-err')
    check('signup: existing email', 'exists' in pg.locator('#su-email-err').inner_text())
    pg.click('#su-email-err [data-goto-login]')
    check('signup: switch to Log in keeps email', pg.locator('#tab-login').get_attribute('aria-selected') == 'true' and pg.input_value('#li-email') == 'jakub@example.com')

    # --- Jakub invites nova@example.com by email (no account yet) -> she signs up -> invitation waiting
    pg.goto(U('people.html') + '?as=u-jakub'); pg.wait_for_selector('[data-invite]')
    pg.click('[data-invite]'); pg.fill('#pp-emails', 'nova@example.com'); pg.click('.dialog button:has-text("Send")')
    pg.wait_for_selector('.toasts :text("Invitation sent")'); pg.evaluate("TB.store.saved()")
    pg.evaluate("TB.session.signOut()")
    # --- sign up new user -> first visit -> join
    signup(pg, 'Nova Tester', 'nova@example.com')
    check('signup lands on first-visit home', pg.locator('h1').inner_text().startswith('Welcome, Nova') and pg.locator('.hm-create').count() == 1)
    check("Jakub's invitation is shown", 'Jakub' in pg.locator('.hm-inv').inner_text() and 'Lisbon and around' in pg.locator('.hm-inv').inner_text())
    st = state(pg); nova = [u for u in st['users'] if u['email'] == 'nova@example.com'][0]
    lis = [t for t in st['trips'] if t['id'] == 't-lisbon'][0]
    check('store: user, invitation and invited member created', any(i['toUserId'] == nova['id'] and i['fromUserId'] == 'u-jakub' and i['status'] == 'pending' for i in st['invitations']) and any(m['userId'] == nova['id'] and m['status'] == 'invited' for m in lis['members']))
    # invite code error (still first visit)
    pg.fill('#hm-code', 'travelbuddy.app/join/nope-0000'); pg.click('[data-code-form] button')
    check('invite code: unknown -> field error', pg.locator('#hm-code-err').count() == 1)
    pg.click('[data-join-inv]'); pg.wait_for_url('**/trip.html?trip=t-lisbon')
    st = state(pg); lis = [t for t in st['trips'] if t['id'] == 't-lisbon'][0]
    check('join: member joined, invitation accepted, activity', any(m['userId'] == nova['id'] and m['status'] == 'joined' for m in lis['members']) and any(i['toUserId'] == nova['id'] and i['status'] == 'accepted' for i in st['invitations']) and 'joined the trip' in lis['activity'][0]['text'])

    # --- log out, log in as jakub
    pg.goto(U('home.html')); pg.click('[data-logout]'); pg.wait_for_url('**/index.html')
    check('logout returns to index', pg.locator('a[href="login.html#signup"]').count() >= 1)
    pg.goto(U('login.html')); pg.fill('#li-email', 'jakub@example.com'); pg.fill('#li-pw', 'whatever'); pg.click('[data-login] button[type=submit]')
    pg.wait_for_url('**/home.html')
    check('jakub: home with trips', pg.locator('h1').inner_text() == 'Welcome back, Jakub' and pg.locator('.hm-big').count() == 1)
    exp = pg.evaluate("""() => { const t = TB.store.trip('t-lisbon'); return { pct: TB.calc.packing(t,'u-jakub').pct, mine: TB.calc.packing(t,'u-jakub').minePacked + ' / ' + TB.calc.packing(t,'u-jakub').mine, bal: TB.calc.balances(t)['u-jakub'] }; }""")
    big = pg.locator('.hm-big').inner_text().replace('\xa0', ' ')
    check('Lisbon card: packing %', f"{exp['pct']} %" in big, big)
    check('Lisbon card: your items', exp['mine'] in big, big)
    bal = pg.locator('.hm-big .hm-stats .num').inner_text().replace('\xa0', ' ')
    check('Lisbon card: balance with sign and colour', (('+' if exp['bal'] > 0 else '−') in bal) and pg.locator('.hm-big .hm-stats .num.pos').count() == 1, bal)
    check('past trips shown', pg.locator('.hm-past').count() == 2 and 'Journal printed' in pg.locator('.hm-pasts').inner_text())
    # decline Martin's invitation
    check('Dolomites invitation visible', 'Dolomites' in pg.locator('#invitations').inner_text())
    pg.click('[data-decline-inv]')
    check('decline: card disappears', 'Dolomites' not in pg.locator('#invitations').inner_text())
    st = state(pg)
    check('decline: invitation declined in store', [i for i in st['invitations'] if i['id'] == 'inv1'][0]['status'] == 'declined')

    # --- create a trip with Hiking (dialog)
    pg.click('[data-plan]')
    pg.click('.dialog [type=submit]')
    check('create: validation errors', pg.locator('.dialog .field-error').count() >= 4)
    pg.fill('.dialog [data-f=name]', 'Tatra trek'); pg.fill('.dialog [data-f=dest]', 'Tatras, Slovakia')
    pg.fill('.dialog [data-f=from]', '2026-09-04'); pg.fill('.dialog [data-f=to]', '2026-09-02')
    pg.click('.dialog [data-act=hiking]'); pg.click('.dialog [type=submit]')
    check('create: to before from rejected', 'before' in pg.locator('.dialog .field-error').first.inner_text())
    pg.fill('.dialog [data-f=to]', '2026-09-06'); pg.click('.dialog [type=submit]')
    pg.wait_for_url('**/trip.html?trip=*')
    tid = pg.url.split('trip=')[1]
    t = [x for x in state(pg)['trips'] if x['id'] == tid][0]
    names = [i['name'] for i in t['packing']['items']]
    check('new trip: hiking items in packing', names == ['Hiking boots', 'Rain jacket', 'First-aid kit', 'Headlamp'], names)
    check('new trip: shape', len(t['days']) == 3 and t['days'][0]['title'] == 'Day 1' and t['members'] == [{'userId': 'u-jakub', 'role': 'organiser', 'status': 'joined'}] and t['activity'][0]['text'] == 'created the trip' and len(t['packing']['categories']) == 5 and t['settings']['inviteValidUntil'] == '2026-09-04', json.dumps(t)[:200])

    # --- persistence after reload
    pg.goto(U('home.html')); pg.reload()
    check('reload: new trip card + declined invitation gone', 'Tatra trek' in pg.locator('.hm-smalls').inner_text() and 'Dolomites' not in pg.locator('#invitations').inner_text())

    # --- invite code join (first-visit user)
    pg.click('[data-logout]'); pg.wait_for_url('**/index.html')
    signup(pg, 'Code Joiner', 'code@example.com')
    pg.fill('#hm-code', 'https://travelbuddy.app/join/krko-2k9q'); pg.click('[data-code-form] button')
    pg.wait_for_url('**/trip.html?trip=t-krkonose')
    kr = [x for x in state(pg)['trips'] if x['id'] == 't-krkonose'][0]
    cj = [u for u in state(pg)['users'] if u['email'] == 'code@example.com'][0]['id']
    check('invite code: joined as member', any(m['userId'] == cj and m['status'] == 'joined' for m in kr['members']))
    pg.reload()
    check('invite code: persists after reload', 'Krkono' in pg.locator('h1').first.inner_text() or pg.url.endswith('t-krkonose'))

    # --- template + sample trip (new first-visit user)
    pg.goto(U('login.html')); pg.evaluate("TB.session.signOut()")
    signup(pg, 'Tpl User', 'tpl@example.com')
    pg.click('[data-tpl=tpl-hike]')
    check('template prefills form', pg.input_value('#hm-name') == 'Hiking weekend' and pg.locator('#hm-from').input_value() != '' and pg.locator('[data-act=hiking]').get_attribute('aria-pressed') == 'true')
    pg.click('.hm-side [data-sample]'); pg.wait_for_url('**/trip.html?trip=t-lisbon*')
    check('sample trip joins', 'joined' in json.dumps([m for m in [t for t in state(pg)['trips'] if t['id'] == 't-lisbon'][0]['members'] if m['status'] == 'joined' and m['userId'].startswith('u-') and m['userId'] not in ('u-jakub',)][-1]))

    # --- switch user list
    pg.goto(U('login.html') + '?switch=1')
    check('switch: list first with heading', pg.locator('main > *:nth-child(2) h2').text_content() == 'Switch user' and pg.locator('[data-signin]').count() == 10)
    pg.click('[data-signin=u-eliska]'); pg.wait_for_url('**/home.html*')
    check('demo sign-in works', 'Eliška' in pg.locator('.userbox').inner_text())
    pg.goto(U('login.html'))
    check('signed-in notice', 'signed in as' in pg.locator('.lg-notice').inner_text())
    check('index shows Open my trips when signed in', (pg.goto(U('index.html')) and pg.locator('.ix-top a[href="home.html"]').count() == 1))
    pg.click('[data-hero-cta] [data-sample]'); pg.wait_for_url('**/trip.html?trip=t-lisbon*')
    check('sample trip button signs in as jakub', pg.evaluate("TB.session.userId()") == 'u-jakub')
    check('no console errors', not errs, errs[:3])
    b.close()

print(f'{sum(res)}/{len(res)} passed')
raise SystemExit(0 if all(res) else 1)
