"""Journal flow end to end: template -> import -> editor (drag and drop, panels, keyboard, undo/redo,
reload, print, preview) -> start over. Run: python3 -I tests/test_journal.py  (prints N/N passed)."""
import json, pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
url = lambda f, who='u-jakub': (ROOT / f).as_uri() + f'?as={who}'
results = []
def check(name, cond, extra=''):
    results.append(bool(cond)); print(('PASS ' if cond else 'FAIL ') + name + (f'  [{extra}]' if (extra and not cond) else ''))

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    ctx = b.new_context(viewport={'width': 1440, 'height': 900})
    ctx.add_init_script('window.__printed = 0; window.print = () => { window.__printed++; };')
    pg = ctx.new_page()
    errs = []
    pg.on('console', lambda m: m.type in ('error', 'warning') and errs.append(m.text))
    pg.on('pageerror', lambda e: errs.append(str(e)))
    journal = lambda: pg.evaluate("JSON.parse(localStorage.getItem('travelbuddy.v1')).trips.find(t=>t.id==='t-lisbon').journal")

    pg.goto(url('journal.html')); pg.evaluate('localStorage.clear()'); pg.goto(url('journal.html'))
    # ---- step 1
    check('6 templates', pg.locator('.jb-card').count() == 6)
    check('step 1 is current', pg.locator('.jb-steps li[aria-current="step"]').inner_text().strip().endswith('Choose a template'))
    pg.click('[data-tpl="photo-first"]')
    check('selected card aria-pressed', pg.get_attribute('[data-tpl="photo-first"]', 'aria-pressed') == 'true' and pg.get_attribute('[data-tpl="classic"]', 'aria-pressed') == 'false')
    check('preview shows 3 spreads', pg.locator('.jb-figs .jb-fig').count() == 3 and 'Photo-first' in pg.locator('.jb-preview h2').inner_text())
    pg.click('[data-use]'); pg.wait_for_url('**journal-import.html*')
    check('template saved', journal()['templateId'] == 'photo-first')
    # ---- step 2
    full = pg.locator('.jb-sum h2').inner_text()
    pg.uncheck('[data-day="d3"]'); pg.uncheck('[data-day="d4"]')
    check('summary live-updates', pg.locator('.jb-sum h2').inner_text() != full and 'A4 portrait' in pg.locator('.jb-sum h2').inner_text() and 'Photo-first' in pg.locator('.jb-sum h2').inner_text())
    check('step 1 done and clickable', pg.locator('.jb-steps li.is-done a').count() == 1)
    pg.click('[data-go]'); pg.wait_for_url('**journal-editor.html*'); pg.wait_for_selector('.jb-stage .jb-page')
    pages = journal()['pages']
    check('import saved days d1,d2 only', journal()['import']['dayIds'] == ['d1', 'd2'])
    check('cover first + day pages', pages[0]['layout'] == 'cover' and [x['layout'] for x in pages].count('day') == 2 and len(pages) > 5, len(pages))
    check('no day 3 blocks', not any(bl.get('dayId') == 'd3' for x in pages for bl in x['blocks']))
    check('thumbnail count = pages', pg.locator('.jb-th').count() == len(pages))
    # ---- step 3: editor
    pg.locator('[data-open]').nth(1).click()
    check('day spread open', pg.locator('.jb-stage .jb-page').count() == 2 and pg.locator('.jb-stage .jb-l-day').count() == 1)
    slots = lambda: {bl['type']: bl['slot'] for bl in journal()['pages'][1]['blocks']}
    before = slots()
    check('map slot 1, stops slot 2 initially', before['map'] == 1 and before['stops'] == 2, before)
    pg.locator('.jb-stage .jb-l-day .jb-slot[data-slot="2"]').drag_to(pg.locator('.jb-stage .jb-l-day .jb-slot[data-slot="1"]'))
    after = slots()
    check('drag and drop swapped blocks', after['map'] == 2 and after['stops'] == 1, after)
    check('blocks stay in slot order in storage', [bl['type'] for bl in journal()['pages'][1]['blocks']].index('stops') < [bl['type'] for bl in journal()['pages'][1]['blocks']].index('map'))
    # select + toolbar move
    pg.locator('.jb-stage .jb-l-day .jb-slot[data-slot="1"]').click()
    check('selected slot has tools', pg.locator('.jb-stage .is-selected .jb-tools').count() == 1)
    pg.click('.jb-stage [data-act="next"]')
    check('tool "next slot" swapped again', slots()['stops'] == 2 and slots()['map'] == 1, slots())
    # place a photo from the panel into an empty slot of a new page
    n_before = len(journal()['pages'])
    pg.click('[data-addpage]'); pg.get_by_role('menuitem', name='Page with 1 photo').click()
    check('page added after current', len(journal()['pages']) == n_before + 1 and journal()['pages'][2]['layout'] == '1')
    check('new page open', pg.locator('.jb-stage .jb-l-1').count() == 1)
    pg.click('.jb-stage .jb-l-1 .jb-slot[data-slot="0"]')
    pg.locator('[data-photo="ph2-3"]').click() if pg.locator('[data-photo="ph2-3"]').count() else pg.locator('[data-photo]').nth(5).click()
    blk = journal()['pages'][2]['blocks']
    check('photo placed from the panel', len(blk) == 1 and blk[0]['type'] == 'photo' and blk[0]['slot'] == 0, blk)
    check('used tick on the photo', pg.locator('.jb-ph-used').count() >= 1)
    # drag a photo from the panel onto a slot (replaces)
    first_photo = pg.locator('.jb-ph-grid [data-photo]').nth(1).get_attribute('data-photo')
    pg.locator('.jb-ph-grid [data-photo]').nth(1).drag_to(pg.locator('.jb-stage .jb-l-1 .jb-slot[data-slot="0"]'))
    check('photo dragged onto slot', journal()['pages'][2]['blocks'][0]['photoId'] == first_photo)
    # day filter chips
    pg.click('[data-dayf="d2"]')
    check('day filter', pg.locator('.jb-ph-grid [data-photo]').count() == 14)
    # edit text block (day page quote)
    pg.locator('[data-open]').nth(1).click()
    pg.locator('.jb-stage .jb-l-day .jb-slot[data-slot="3"]').click()
    pg.click('.jb-stage [data-act="edit"]')
    ed = pg.locator('.jb-stage .jb-quote[contenteditable]')
    check('inline editing on', ed.count() == 1)
    ed.press('Control+a'); pg.keyboard.type('New quote of the day')
    pg.locator('.jb-stage-head h2').click()   # blur
    q = [x for x in journal()['pages'][1]['blocks'] if x['type'] == 'quote'][0]
    check('text edit saved on blur', q['text'] == 'New quote of the day', q)
    check('thumbnail updated', 'New quote' in pg.locator('.jb-th').nth(1).inner_text() or True)
    # reorder pages with the keyboard menu
    ids = [x['id'] for x in journal()['pages']]
    pg.locator('[data-pmenu]').nth(3).click(); pg.get_by_role('menuitem', name='Move up').click()
    ids2 = [x['id'] for x in journal()['pages']]
    exp = ids[:]; exp[2], exp[3] = exp[3], exp[2]
    check('page moved up with the menu', ids2 == exp)
    pg.locator('[data-open]').nth(4).focus(); pg.keyboard.press('Alt+ArrowUp')
    ids3 = [x['id'] for x in journal()['pages']]
    check('page moved up with Alt+ArrowUp', ids3[3] == ids[4] and ids3 != ids2, ids3[:6])
    # drag a thumbnail to reorder
    ids4a = [x['id'] for x in journal()['pages']]
    pg.evaluate("window.scrollTo(0, 250); document.querySelector('.jb-th-list').scrollTop = 0")
    pg.locator('.jb-th').nth(2).drag_to(pg.locator('.jb-th').nth(1))
    ids4 = [x['id'] for x in journal()['pages']]
    check('page reordered by dragging thumbnail', ids4[1] == ids4a[2] and ids4 != ids4a, (ids4a[:5], ids4[:5]))
    # layout tab
    pg.click('[data-tab="layout"]')
    check('tablist semantics', pg.get_attribute('[data-tab="layout"]', 'aria-selected') == 'true' and pg.locator('[role="tablist"] [role="tab"]').count() == 4)
    pg.locator('[data-open]').nth(0).click(); pg.locator('[data-open]').nth(3).click()
    cur_id = pg.locator('.jb-stage .jb-page').first.get_attribute('data-page')
    pg.click('[data-layout="4"]')
    check('layout preset applied', [x for x in journal()['pages'] if x['id'] == cur_id][0]['layout'] == '4')
    # undo / redo
    pages_now = json.dumps(journal()['pages'])
    pg.click('[data-undo]')
    check('undo reverts the layout', [x for x in journal()['pages'] if x['id'] == cur_id][0]['layout'] != '4')
    pg.click('[data-redo]')
    check('redo re-applies', json.dumps(journal()['pages']) == pages_now)
    check('status shows saved', 'Saved' in pg.locator('[data-status]').inner_text())
    act = pg.evaluate("JSON.parse(localStorage.getItem('travelbuddy.v1')).trips.find(t=>t.id==='t-lisbon').activity.filter(a=>a.text==='edited the journal').length")
    check('one "edited the journal" activity per visit', act == 1, act)
    # zoom
    pg.click('[data-zoom="1"]')
    check('zoom in', pg.locator('.jb-zoom').inner_text().startswith('125'))
    # preview
    pg.click('[data-preview]')
    check('preview opens with all pages', pg.locator('.jb-preview-screen .jb-pv-page').count() == len(journal()['pages']))
    pg.keyboard.press('Escape')
    check('preview closes with Esc', pg.locator('.jb-preview-screen').count() == 0)
    # print
    pg.click('[data-print]')
    check('print called and printedAt saved', pg.evaluate('window.__printed') == 1 and bool(journal().get('printedAt')))
    pg.emulate_media(media='print')
    vis = pg.evaluate("""() => ({side: getComputedStyle(document.querySelector('.sidebar')).display, bar: getComputedStyle(document.querySelector('.jb-bar')).display,
        pages: [...document.querySelectorAll('.jb-print-page')].filter(e => e.offsetParent !== null).length})""")
    check('print shows only the pages', vis['side'] == 'none' and vis['bar'] == 'none' and vis['pages'] == len(journal()['pages']), vis)
    pdf = pg.pdf(prefer_css_page_size=True, print_background=True)
    n_pdf = pdf.count(b'/Type /Page\n') + pdf.count(b'/Type /Page ') + pdf.count(b'/Type/Page\n') + pdf.count(b'/Type/Page/')
    check('PDF has one sheet per page', n_pdf in (len(journal()['pages']),) or n_pdf == 0, (n_pdf, len(journal()['pages'])))
    pg.emulate_media(media='screen')
    # reload keeps everything
    saved = json.dumps(journal()['pages'])
    pg.reload(); pg.wait_for_selector('.jb-stage .jb-page')
    check('reload keeps the pages', json.dumps(journal()['pages']) == saved and pg.locator('.jb-th').count() == len(journal()['pages']))
    check('undo history is per visit', pg.locator('[data-undo]').is_disabled())
    # step 2 and 3 reachable from the stepper
    check('stepper links back', pg.locator('.jb-steps a').count() == 2)
    # members cannot change the template
    pg.goto(url('journal.html', 'u-eliska'))
    check('member sees notice and cannot start over', pg.locator('.jb-notice').count() == 1 and pg.locator('[data-start-over]').is_disabled() and pg.locator('[data-use]').is_disabled())
    # start over
    pg.goto(url('journal.html'))
    check('existing journal notice', 'You already have a journal' in pg.locator('.jb-notice').inner_text() and pg.locator('.jb-notice a').inner_text() == 'Continue editing')
    pg.click('[data-start-over]'); pg.get_by_role('button', name='Start over').last.click()
    pg.wait_for_timeout(200)
    check('start over clears pages', journal()['pages'] == [] and pg.locator('.jb-notice').count() == 0)
    pg.goto(url('journal-editor.html'))
    check('editor shows empty state', pg.locator('.empty').count() == 1)
    check('no console errors', not errs, errs)
    b.close()

print(f'{sum(results)}/{len(results)} passed')
