"""End-to-end test of itinerary.html and route.html (Playwright, file://). Run: python3 -I tests/test_itinerary.py"""
import pathlib, json
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = lambda page, q='': (ROOT / page).as_uri() + '?as=u-jakub' + q
res = []
def check(name, cond):
    res.append(bool(cond)); print(('PASS ' if cond else 'FAIL ') + name)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    ctx = b.new_context(viewport={'width': 1440, 'height': 900}); pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    titles = lambda d: pg.evaluate(f"[...document.querySelectorAll('#it-day-{d} .it-title')].map(e=>e.textContent)")
    def fresh(page='itinerary.html', q=''):
        pg.goto(URL(page, q)); pg.evaluate('localStorage.removeItem("travelbuddy.v1")'); pg.goto(URL(page, q)); pg.wait_for_selector('main h1')
    def dlg_primary(): pg.click('.dialog-foot button:last-child'); pg.wait_for_selector('.dialog', state='detached')

    # ---- itinerary editing
    fresh()
    n0 = pg.locator('.it-day').count()
    pg.click('[data-addday]')
    check('add day', pg.locator('.it-day').count() == n0 + 1)
    check('new day date follows last', 'Tue 16 Jun' in pg.text_content('.it-day:last-child .it-daylabel'))
    # add a stop with a new place to day 1
    pg.click('[data-addstop="d1"]')
    pg.fill('.dialog [name=title]', 'Coffee break'); pg.fill('.dialog [name=time]', '21:00')
    pg.select_option('.dialog [name=placeId]', '__new')
    pg.fill('.dialog [name=pname]', 'Test Café'); pg.fill('.dialog [name=parea]', 'Lisbon')
    dlg_primary()
    check('stop added at end of day 1', titles('d1')[-1] == 'Coffee break')
    check('new place exists', pg.evaluate("TB.store.state.trips[0].places.some(p=>p.name==='Test Café')"))
    check('leg computed for new stop', pg.evaluate("!!TB.store.state.trips[0].days[0].stops.at(-1).leg"))
    sid = pg.evaluate("TB.store.state.trips[0].days[0].stops.at(-1).id")
    # edit
    pg.click(f'[data-stopmenu="{sid}"]'); pg.click('.popover button:has-text("Edit")')
    pg.fill('.dialog [name=title]', 'Coffee break 2'); dlg_primary()
    check('stop edited', titles('d1')[-1] == 'Coffee break 2')
    # move up
    pg.click(f'[data-stopmenu="{sid}"]'); pg.click('.popover button:has-text("Move up")')
    check('stop moved up', titles('d1')[-2] == 'Coffee break 2')
    # delete + undo
    pg.click(f'[data-stopmenu="{sid}"]'); pg.click('.popover button:has-text("Delete")')
    check('stop deleted', 'Coffee break 2' not in titles('d1'))
    pg.click('.toast button:has-text("Undo")')
    check('undo restores stop', 'Coffee break 2' in titles('d1'))
    # description
    pg.click('[data-editdesc="d2"]'); pg.fill('[data-descta]', 'Relaxed day by the river.'); pg.click('[data-savedesc="d2"]')
    check('day description edited', 'Relaxed day by the river.' in pg.inner_text('#it-day-d2'))
    # day title edit
    pg.click('[data-daymenu="d3"]'); pg.click('.popover button:has-text("Edit title")')
    pg.fill('.dialog [name=title]', 'Sintra trip'); dlg_primary()
    check('day title edited', 'Sintra trip' in pg.inner_text('#it-day-d3'))
    # persistence
    pg.reload(); pg.wait_for_selector('main h1')
    check('persist after reload', pg.locator('.it-day').count() == n0 + 1 and 'Coffee break 2' in titles('d1') and 'Relaxed day by the river.' in pg.inner_text('#it-day-d2'))
    # pin click
    pg.click('.it-mapsvg [data-place="p-belem"]')
    check('pin click highlights day 2', pg.get_attribute('#it-day-d2 [data-dayhdr]', 'aria-pressed') == 'true' and 'Torre de Belém' in pg.inner_text('.it-sel'))
    pg.keyboard.press('Escape')
    check('Escape clears selection', 'Pick a place' in pg.inner_text('.it-sel'))
    pg.click('[data-legend="d3"]')
    check('legend highlights day', pg.get_attribute('#it-day-d3 [data-dayhdr]', 'aria-pressed') == 'true')
    check('edit route link uses highlighted day', 'day=d3' in pg.get_attribute('.it-editroute', 'href'))
    # dismiss banner
    pg.click('[data-dismiss]')
    check('banner dismissed', pg.locator('.banner').count() == 0)
    # delete day (confirm)
    pg.click('[data-daymenu="d4"]'); pg.click('.popover button:has-text("Delete day")'); dlg_primary()
    check('day deleted', pg.locator('#it-day-d4').count() == 0)

    # ---- route planner
    fresh('route.html', '&day=d1')
    names = lambda: pg.evaluate("[...document.querySelectorAll('.rt-stop .rt-name strong')].map(e=>e.textContent)")
    orig = names()
    check('route page shows 5 stops', len(orig) == 5 and 'Plan the route' in pg.inner_text('h1'))
    pg.focus('[data-down]:not(:disabled)'); pg.keyboard.press('Enter')
    now = names()
    check('keyboard reorder', now[0] == orig[1] and now[1] == orig[0])
    check('planChange set', pg.evaluate("TB.store.state.trips[0].planChange.text") == 'Route of Day 1 changed')
    t0 = pg.inner_text('.rt-legval >> nth=1')
    pg.select_option('select[data-mode] >> nth=1', 'car')
    check('mode change changes minutes', pg.inner_text('.rt-legval >> nth=1') != t0)
    dist0 = pg.inner_text('.rt-tot dd >> nth=0')
    pg.fill('#rt-q', 'Pena'); pg.keyboard.press('Enter')
    check('add stop from search', len(names()) == 6 and 'Palácio da Pena' in names())
    check('totals update', pg.inner_text('.rt-tot dd >> nth=0') != dist0)
    pg.click('[data-cancel]'); pg.wait_for_selector('.it-day')
    check('cancel reverts', titles('d1')[:2] == ['Arrival from Prague', 'Drop the bags'] and pg.evaluate("TB.store.state.trips[0].days[0].stops.length") == 5)
    pg.goto(URL('route.html', '&day=d1')); pg.wait_for_selector('.rt-stop')
    pg.focus('[data-down]:not(:disabled)'); pg.keyboard.press('Enter')
    pg.click('[data-remove] >> nth=4')
    pg.click('[data-save]'); pg.wait_for_selector('.it-day')
    t = titles('d1')
    check('save keeps new order in itinerary', t[0] == 'Drop the bags' and t[1] == 'Arrival from Prague' and len(t) == 4)
    pg.reload(); pg.wait_for_selector('.it-day')
    check('route changes persist', titles('d1') == t)

    # ---- member without edit rights
    fresh()
    pg.evaluate('TB.store.update(s => { s.trips[0].settings.membersCanEditPlan = false; })')
    pg.goto((ROOT / 'itinerary.html').as_uri() + '?as=u-eliska'); pg.wait_for_selector('.it-day')
    check('member read-only itinerary', pg.locator('[data-addday], [data-addplace], [data-stopmenu], [data-daymenu], [data-editdesc], [data-addstop]').count() == 0 and pg.locator('.it-stop').count() > 0)
    pg.goto((ROOT / 'route.html').as_uri() + '?as=u-eliska'); pg.wait_for_selector('.rt-stop')
    check('member read-only route', pg.locator('[data-save], [data-up], [data-remove], #rt-q').count() == 0 and pg.locator('select[data-mode]:not([disabled])').count() == 0)
    pg.evaluate('TB.store.update(s => { s.trips[0].settings.membersCanEditPlan = true; })')
    pg.goto((ROOT / 'itinerary.html').as_uri() + '?as=u-eliska'); pg.wait_for_selector('.it-day')
    check('member edits when allowed', pg.locator('[data-addday]').count() == 1)
    check('no page errors', not errs)
    if errs: print(errs)
    b.close()
print(f'{sum(res)}/{len(res)} passed')
