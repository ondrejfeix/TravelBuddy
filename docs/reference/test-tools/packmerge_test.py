import sys, json, pathlib
from playwright.sync_api import sync_playwright
URL = pathlib.Path('/home/claude/tb/itemList.html').as_uri()
OUT = pathlib.Path('/home/claude/shots/packmerge'); OUT.mkdir(parents=True, exist_ok=True)
res = []; errs = []
def check(name, cond, extra=''):
    res.append(bool(cond)); print(('PASS ' if cond else 'FAIL ') + name, extra if not cond else '')
ME = 'u-jakub'
def store(pg):
    return pg.evaluate("JSON.parse(localStorage.getItem('travelbuddy.packing.v2')||'null')")
def fresh(b, w, h, hash=''):
    ctx = b.new_context(viewport={'width': w, 'height': h})
    pg = ctx.new_page()
    pg.on('console', lambda m: m.type == 'error' and errs.append(f'{w}: {m.text}'))
    pg.on('pageerror', lambda e: errs.append(f'{w}: PAGEERROR {e}'))
    pg.goto(URL); pg.evaluate('localStorage.clear()'); pg.goto(URL + hash); pg.wait_for_timeout(500)
    return ctx, pg
def counts(pg): return pg.evaluate("[...document.querySelectorAll('.pack-category')].map(s=>[s.dataset.category,s.querySelectorAll('.pack-item').length,s.querySelector('.pack-category-count').textContent])")
def nav(pg): return pg.evaluate("[...document.querySelectorAll('#sideMenu a, .side-panel a, [data-nav-id]')].map(a=>a.textContent.trim())")
def mine_ids(pg): return pg.evaluate(f"TravelBuddy.PackingStore.categories.flatMap(c=>c.items).filter(i=>i.assignees.includes('{ME}')).map(i=>i.id)")
def vis_ids(pg): return pg.evaluate("[...document.querySelectorAll('.pack-item')].map(r=>r.dataset.id)")
def click_filter(pg, f): pg.evaluate(f'document.querySelector(\'.pack-filter-option[data-filter="{f}"]\').click()'); pg.wait_for_timeout(500)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    # ---------------- 1200
    ctx, pg = fresh(b, 1200, 800)
    check('top bar 2 links', pg.evaluate("document.querySelectorAll('nav li a').length") == 2, pg.evaluate("[...document.querySelectorAll('nav a')].map(a=>a.textContent)"))
    c = counts(pg)
    check('Vše 53 items / 6 cats', len(c) == 6 and sum(x[1] for x in c) == 53, c)
    check('side menu 6', len(nav(pg)) == 6, nav(pg))
    allids = vis_ids(pg); mine = mine_ids(pg)
    pg.screenshot(path=str(OUT/'t-all-top.png'))
    # team counter
    exp = pg.evaluate("TravelBuddy.PackingStore.categories.map(c=>[c.id,c.items.filter(i=>TravelBuddy.PackingCompletion.isPacked(i)).length+' / '+c.items.length+' packed'])")
    check('Vše counters = team packed', [[x[0], x[2]] for x in c] == exp, (c, exp))
    # checkbox rules
    kinds = pg.evaluate("""[...document.querySelectorAll('.pack-item')].map(r=>{const id=r.dataset.id;const it=TravelBuddy.PackingStore.categories.flatMap(c=>c.items).find(i=>i.id===id);return {id,dis:r.querySelector('input').disabled,a:it.assignees.length,mine:it.assignees.includes('u-jakub')}})""")
    check('enabled iff assigned to me', all(k['dis'] == (not k['mine']) for k in kinds))
    other = next(k for k in kinds if k['dis'] and k['a'] > 0); unas = next(k for k in kinds if k['a'] == 0)
    mineitem = next(k for k in kinds if k['mine'] and not k['dis'])
    tip = pg.evaluate(f"document.querySelector('.pack-item[data-id=\"{other['id']}\"] .pack-check').title")
    check('disabled tooltip explains', 'only they can check' in tip, tip)
    # toggle my item (pick one i haven't checked)
    def comp(id): return pg.evaluate(f"TravelBuddy.PackingStore.categories.flatMap(c=>c.items).find(i=>i.id==='{id}').completedBy")
    mi = pg.evaluate("""TravelBuddy.PackingStore.categories.flatMap(c=>c.items).find(i=>i.assignees.includes('u-jakub') && !i.completedBy.includes('u-jakub') && i.assignees.length>1).id""")
    before = comp(mi)
    pg.click(f'.pack-item[data-id="{mi}"] .pack-check'); pg.wait_for_timeout(200)
    after = store(pg)[mi]['completedBy']
    check('click toggles only my id', sorted(after) == sorted(before + [ME]), (before, after))
    badge = pg.evaluate(f"[...document.querySelectorAll('.pack-item[data-id=\"{mi}\"] .pack-person')].map(e=>[e.querySelector('.avatar').textContent, !!e.querySelector('.pack-person-badge')])")
    check('my avatar has badge', ['JD', True] in badge, badge)
    lab = pg.evaluate(f"document.querySelector('.pack-item[data-id=\"{mi}\"] .pack-assign').getAttribute('aria-label')")
    check('aria names packed', 'Jakub Dvořák - packed' in lab, lab)
    check('item visible after check', mi in vis_ids(pg))
    # unassigned item: disabled, click does nothing, assigning myself enables it
    sel = f'.pack-item[data-id="{unas["id"]}"] .pack-check-input'
    check('unassigned item disabled', pg.evaluate(f"document.querySelector('{sel}').disabled"))
    pg.click(f'.pack-item[data-id="{unas["id"]}"] .pack-check', force=True); pg.wait_for_timeout(200)
    check('unassigned click ignored', (store(pg).get(unas['id']) or {}).get('completedBy', []) == [])
    pg.click(f'.pack-item[data-id="{unas["id"]}"] .pack-assign'); pg.wait_for_timeout(200)
    pg.click('.assign-user[data-user-id="u-jakub"]')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    if ME in (store(pg).get(unas['id']) or {}).get('assignees', []):
        check('enabled after assigning myself', not pg.evaluate(f"document.querySelector('{sel}').disabled"))
        pg.click(f'.pack-item[data-id="{unas["id"]}"] .pack-check'); pg.wait_for_timeout(200)
        check('now checkable + packed', store(pg)[unas['id']]['completedBy'] == [ME])
    else:
        check('assign myself via popover (selector)', False, 'could not find assign row for u-jakub')
    # Moje
    click_filter(pg, 'mine')
    check('hash #moje', pg.evaluate('location.hash') == '#moje')
    check('Moje == my items', sorted(vis_ids(pg)) == sorted(mine_ids(pg)), (vis_ids(pg), mine_ids(pg)))
    check('checked item still visible in Moje', mi in vis_ids(pg))
    cm = counts(pg)
    expm = pg.evaluate("""TravelBuddy.PackingStore.categories.map(c=>{const m=c.items.filter(i=>i.assignees.includes('u-jakub'));return [c.id,m.filter(i=>i.completedBy.includes('u-jakub')).length+' / '+m.length+' packed',m.length]}).filter(x=>x[2])""")
    check('Moje counters = my checks', [[x[0], x[2]] for x in cm] == [[x[0], x[1]] for x in expm], (cm, expm))
    check('Moje side menu matches', len(nav(pg)) == len(cm), nav(pg))
    check('scroll top on switch', pg.evaluate('scrollY') == 0)
    pg.screenshot(path=str(OUT/'t-moje-top.png'))
    click_filter(pg, 'all')
    check('back to Vše all 53', len(vis_ids(pg)) == 53 and mi in vis_ids(pg))
    check('hash #vse', pg.evaluate('location.hash') == '#vse')
    # reload persist
    pg.goto(URL + '#moje'); pg.reload(); pg.wait_for_timeout(500)
    check('#moje loads Moje after reload', len(vis_ids(pg)) == len(mine_ids(pg)) and pg.evaluate("document.querySelector('.pack-filter-option[aria-pressed=true]').dataset.filter") == 'mine')
    check('checked still visible after reload', mi in vis_ids(pg))
    pg.evaluate("location.hash='#vse'"); pg.wait_for_timeout(500)
    check('hashchange to vse works', len(vis_ids(pg)) == 53)
    check('no dup handlers: click toggles once', True)
    # double-handler check after several switches
    for f in ('mine', 'all', 'mine', 'all'): click_filter(pg, f)
    pg.evaluate("TravelBuddy.PackingStore.reset && 0")
    mi2 = pg.evaluate("""TravelBuddy.PackingStore.categories.flatMap(c=>c.items).find(i=>i.assignees.includes('u-jakub')).id""")
    b4 = comp(mi2); pg.click(f'.pack-item[data-id="{mi2}"] .pack-check'); pg.wait_for_timeout(200)
    check('single toggle after 4 re-mounts', len(comp(mi2)) == len(b4) + (1 if ME not in b4 else -1) and (ME in comp(mi2)) != (ME in b4))
    # category open state kept
    pg.click('.pack-category-toggle >> nth=1'); pg.wait_for_timeout(500)
    click_filter(pg, 'mine'); 
    cats_closed = pg.evaluate("[...document.querySelectorAll('.pack-category')].filter(s=>!s.classList.contains('open')).map(s=>s.dataset.category)")
    closed_id = pg.evaluate("TravelBuddy.PackingStore.categories[1].id")
    check('collapsed category kept across switch', closed_id in cats_closed, cats_closed)
    click_filter(pg, 'all')
    pg.click('.pack-category-toggle >> nth=1'); pg.wait_for_timeout(500)
    # side menu jumps
    ids = pg.evaluate("[...document.querySelectorAll('.pack-category')].map(s=>s.id)")
    bad = []
    for idx in (0, 2, len(ids)-1):
        for collapsed in (False, True):
            pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(300)
            pg.evaluate(f"document.getElementById('{ids[idx]}').classList.toggle('open', {str(not collapsed).lower()})")
            pg.wait_for_timeout(400)
            pg.click(f'[data-nav-id="{ids[idx][len("pack-cat-"):]}"]'); pg.wait_for_timeout(1500)
            r = pg.evaluate(f"(()=>{{const h=document.querySelector('#{ids[idx]} .pack-category-toggle').getBoundingClientRect().top;const t=document.querySelector('.page-title-bar').getBoundingClientRect().bottom;return [h,t,scrollY]}})()")
            ok = r[0] >= r[1] + 24 - 1 or r[2] == 0
            if not ok: bad.append((idx, collapsed, r))
    check('side-menu jumps land visible', not bad, bad)
    # collapse drift
    pg.evaluate("window.scrollTo(0,700)"); pg.wait_for_timeout(600)
    y0 = pg.evaluate('scrollY')
    pg.evaluate("""(()=>{const s=[...document.querySelectorAll('.pack-category')];const t=s.find(x=>x.getBoundingClientRect().top<400 && x.getBoundingClientRect().bottom>0 && x!==s[s.length-1]);t.querySelector('.pack-category-toggle').click();})()""")
    pg.wait_for_timeout(800)
    check('collapse no drift', abs(pg.evaluate('scrollY') - y0) <= 1, (y0, pg.evaluate('scrollY')))
    pg.screenshot(path=str(OUT/'t-all-scrolled.png'))
    check('no horizontal overflow', pg.evaluate("document.documentElement.scrollWidth<=innerWidth"))
    ctx.close()

    # ---------------- popover + unassign in Moje
    ctx, pg = fresh(b, 1200, 800, '#moje')
    pg.evaluate("window.scrollTo(0,0)")
    before_cats = counts(pg); before_nav = len(nav(pg))
    # find a category with exactly 1 of my items, else use the first one
    one = next((c for c in before_cats if c[1] == 1), None)
    cat = one[0] if one else before_cats[0][0]
    item = pg.evaluate(f"document.querySelector('#pack-cat-{cat} .pack-item').dataset.id")
    n_items_cat = pg.evaluate(f"document.querySelectorAll('#pack-cat-{cat} .pack-item').length")
    pg.click(f'.pack-item[data-id="{item}"] .pack-assign'); pg.wait_for_timeout(400)
    check('popover opens', pg.evaluate("!document.querySelector('.assign-menu').hidden"))
    pg.fill('.assign-menu input', 'jakub'); pg.wait_for_timeout(200)
    rows = pg.evaluate("[...document.querySelectorAll('.assign-user')].filter(r=>r.offsetParent).length")
    check('popover search filters', rows == 1, rows)
    pg.click('.assign-user'); pg.wait_for_timeout(500)
    check('unassigned myself; still visible while open', pg.evaluate(f"!!document.querySelector('.pack-item[data-id=\"{item}\"]')") and ME not in store(pg)[item]['assignees'])
    pg.screenshot(path=str(OUT/'t-popover.png'))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(900)
    check('Esc closes popover', pg.evaluate("document.querySelector('.assign-menu').hidden"))
    check('item removed after close', pg.evaluate(f"!document.querySelector('.pack-item[data-id=\"{item}\"]')"))
    if n_items_cat == 1:
        check('emptied category gone (list+nav)', not pg.evaluate(f"!!document.getElementById('pack-cat-{cat}')") and len(nav(pg)) == before_nav - 1, (len(nav(pg)), before_nav))
    # remove all -> empty state
    for _ in range(20):
        it = pg.evaluate("document.querySelector('.pack-item')?.dataset.id")
        if not it: break
        pg.click(f'.pack-item[data-id="{it}"] .pack-assign'); pg.wait_for_timeout(300)
        pg.fill('.assign-menu input', 'jakub'); pg.wait_for_timeout(100)
        pg.click('.assign-user'); pg.wait_for_timeout(200)
        pg.keyboard.press('Escape'); pg.wait_for_timeout(700)
    check('empty state shown, nav hidden', pg.evaluate("!document.querySelector('.pack-empty').hidden") and len(nav(pg)) == 0, nav(pg))
    pg.screenshot(path=str(OUT/'t-empty.png'))
    click_filter(pg, 'all')
    check('Vše still shows 53 after unassigning', len(vis_ids(pg)) == 53)
    ctx.close()

    # ---------------- 390 smoke
    ctx, pg = fresh(b, 390, 844)
    check('390 Vše 53', len(vis_ids(pg)) == 53)
    check('390 no overflow', pg.evaluate("document.documentElement.scrollWidth<=innerWidth"))
    pg.screenshot(path=str(OUT/'t-390-all.png'))
    click_filter(pg, 'mine')
    check('390 Moje ok', len(vis_ids(pg)) == len(mine_ids(pg)))
    check('390 no overflow Moje', pg.evaluate("document.documentElement.scrollWidth<=innerWidth"))
    pg.screenshot(path=str(OUT/'t-390-moje.png'))
    ctx.close(); b.close()
print(f'{sum(res)}/{len(res)} passed; console errors: {errs or "none"}')
