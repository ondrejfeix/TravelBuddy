import pathlib
from playwright.sync_api import sync_playwright
repo = pathlib.Path('/home/claude/tb')
url = (repo/'itinerary.html').as_uri()
OUT = pathlib.Path('/home/claude/shots/itin3'); OUT.mkdir(parents=True, exist_ok=True)
res = []; errs = []
def chk(name, ok, extra=''):
    res.append(bool(ok)); print(('PASS ' if ok else 'FAIL ') + name, extra)

STATE = """()=>{
  const ops=[...document.querySelectorAll('.trip-map-route')].map(r=>[r.dataset.day,+getComputedStyle(r).opacity]);
  const full=ops.filter(o=>o[1]>=0.99).map(o=>o[0]);
  const pins=[...document.querySelectorAll('.trip-map-pin')];
  const dayPins=pins.filter(p=>p.classList.contains('is-day')).map(p=>p.dataset.place);
  const dimPins=pins.filter(p=>p.classList.contains('is-dim')).length;
  return {full, dayPins, dimPins, npins:pins.length,
    sel:document.querySelector('.trip-map-pin.is-selected')?.dataset.place||null,
    active:[...document.querySelectorAll('.itin-day.is-active')].map(e=>e.dataset.day),
    tinted:[...document.querySelectorAll('.itin-stop.is-place-selected')].map(e=>e.dataset.place+'@'+e.closest('.itin-day').dataset.day),
    legend:[...document.querySelectorAll('.trip-map-legend-item.is-active')].map(e=>e.dataset.day),
    info:document.querySelector('.trip-map-info').textContent,
    pinFill:null}}"""

ROUTE_PT = """(d)=>{const poly=document.querySelector('.trip-map-route[data-day='+d+']');
  const svg=document.querySelector('.trip-map-svg');
  const pts=poly.getAttribute('points').split(' ').map(s=>s.split(',').map(Number));
  const others=[...document.querySelectorAll('.trip-map-route')].filter(r=>r.dataset.day!==d).map(r=>r.getAttribute('points').split(' ').map(s=>s.split(',').map(Number)));
  const dist=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1];let t=((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy);t=Math.max(0,Math.min(1,t));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)};
  let best=null;
  for(let i=0;i<pts.length-1;i++)for(let k=1;k<60;k++){const t=k/60;const p=[pts[i][0]+(pts[i+1][0]-pts[i][0])*t,pts[i][1]+(pts[i+1][1]-pts[i][1])*t];
    let m=1e9;others.forEach(o=>{for(let j=0;j<o.length-1;j++)m=Math.min(m,dist(p,o[j],o[j+1]))});
    const pm=Math.min(...[...document.querySelectorAll('.trip-map-pin')].map(e=>{const m=e.transform.baseVal.consolidate().matrix;return Math.hypot(p[0]-m.e,p[1]-m.f)}));
    if(pm>2.3 && (!best||m>best.m))best={m,p}}
  const q=svg.createSVGPoint();q.x=best.p[0];q.y=best.p[1];const s=q.matrixTransform(svg.getScreenCTM());
  return {x:s.x,y:s.y,m:best.m}}"""

def dayplaces(pg, d):
    return pg.evaluate("(d)=>[...new Set([...document.querySelectorAll('.itin-day[data-day='+d+'] .itin-stop')].map(e=>e.dataset.place))]", d)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    for w, h in ((1200, 800), (1400, 800), (390, 844)):
        print('==', w)
        ctx = b.new_context(viewport={'width': w, 'height': h}); pg = ctx.new_page()
        pg.on('console', lambda m: m.type == 'error' and errs.append(m.text)); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(url); pg.wait_for_timeout(500)
        wide = w >= 1100
        if wide:
            g = pg.evaluate("""()=>{const r=e=>{const b=document.querySelector(e).getBoundingClientRect();return [b.left,b.top,b.right,b.bottom]};
               return {tl:r('.itin-layout > .tb-card'), mc:r('.itin-map-card'), svg:r('.trip-map-svg'), side:r('.side-panel, #sideMenu, .side-menu, [class*="side"]')}}""")
            tl, mc, svg = g['tl'], g['mc'], g['svg']
            chk('map card is outside the timeline .tb-card', pg.evaluate("!document.querySelector('.tb-card').contains(document.querySelector('.itin-map-card')) && !document.querySelector('.itin-map-card').closest('.tb-card')"))
            chk(f'map svg >= 420 wide ({svg[2]-svg[0]:.0f}), card {mc[2]-mc[0]:.0f}', svg[2]-svg[0] >= 420 if w == 1200 else svg[2]-svg[0] > 420)
            chk('map card right of timeline card, no overlap', mc[0] >= tl[2] - 0.5, f'tl.right={tl[2]:.0f} mc.left={mc[0]:.0f}')
            sd = pg.evaluate("""()=>{let m=0;document.querySelectorAll('body *').forEach(e=>{const c=getComputedStyle(e);if((c.position==='fixed'||c.position==='sticky')&&!e.closest('.itin-layout')&&!e.closest('.page-title-bar')&&!e.closest('header')){const r=e.getBoundingClientRect();if(r.width>100&&r.width<260&&r.height>150)m=Math.max(m,r.right)}});return m}""")
            chk(f'side panel (right={sd:.0f}) clear of both cards', 0 < sd <= tl[0] and sd <= mc[0], f'tl.left={tl[0]:.0f}')
            chk('cards within viewport width', mc[2] <= w and tl[0] >= 0)
        cols = pg.evaluate("[...document.querySelectorAll('.trip-map-route')].map(r=>getComputedStyle(r).stroke)")
        chk('4 routes, 4 distinct colours', len(cols) == 4 and len(set(cols)) == 4)
        links = pg.locator('.side-nav a, #sideNav a, nav.side-nav a')
        n = links.count()
        if n != 4:
            links = pg.locator('[aria-label*="ide"] a'); n = links.count()
        chk('side menu 4 links', n == 4, str(n))
        if wide:
            for order in (range(4), reversed(range(4))):
                for i in order:
                    links.nth(i).click(); pg.wait_for_timeout(1300)
                    r = pg.evaluate("""(i)=>{const s=document.querySelectorAll('.itin-day')[i];
                      const t=document.querySelector('.page-title-bar').getBoundingClientRect().bottom;
                      const pad=parseFloat(getComputedStyle(document.querySelector('.tb-card')).paddingTop);
                      const top=s.querySelector('.itin-day-header').getBoundingClientRect().top;
                      const ops=['d1','d2','d3','d4'].map(d=>+getComputedStyle(document.querySelector('.trip-map-route[data-day='+d+']')).opacity);
                      const mt=document.querySelector('.itin-map-card').getBoundingClientRect().top;
                      return {top,t,pad,ops,act:document.querySelector('.itin-day.is-active')?.dataset.day,mt}}""", i)
                    full = [k for k, o in enumerate(r['ops']) if o >= 0.99]
                    chk(f'nav day{i+1}: header {r["top"]:.0f} >= {r["t"]+r["pad"]:.0f}, route, map below title ({r["mt"]:.0f})',
                        r['top'] >= r['t'] + r['pad'] - 1 and full == [i] and r['act'] == f'd{i+1}' and r['mt'] >= r['t'])
        if w == 1200:
            pg.evaluate("scrollTo(0,0)"); pg.wait_for_timeout(300)
            links.nth(3).click(); pg.wait_for_timeout(1300)
            vis = pg.evaluate("(()=>{const r=document.querySelector('.itin-map-card').getBoundingClientRect();return [r.top,r.bottom,innerHeight]})()")
            chk('map card fully in viewport at day 4', vis[0] >= 0 and vis[1] <= vis[2], str(vis))
            # card edge under the docked title
            links.nth(1).click(); pg.wait_for_timeout(1300)
            e = pg.evaluate("""()=>{const bar=document.querySelector('.page-title-bar');const br=bar.getBoundingClientRect();
               const cs=getComputedStyle(bar,'::after');const tl=document.querySelector('.itin-layout > .tb-card').getBoundingClientRect();
               const l=br.left+parseFloat(cs.left), r=br.left+parseFloat(cs.left)+parseFloat(cs.width);
               return {l,r,tl:tl.left,tr:tl.right,cov:bar.classList.contains('is-covering'),vis:cs.visibility,
                       b=getComputedStyle(bar,'::before'), bl:br.left+parseFloat(getComputedStyle(bar,'::before').left), bw:parseFloat(getComputedStyle(bar,'::before').width)}}""".replace("b=getComputedStyle(bar,'::before'), ", ""))
            chk('docked edge ::after spans timeline card (+-1px)', e['cov'] and e['vis'] == 'visible' and abs(e['l']-e['tl']) <= 1 and abs(e['r']-e['tr']) <= 1, str(e))
            chk('docked edge ::before spans timeline card', abs(e['bl']-e['tl']) <= 1 and abs(e['bl']+e['bw']-e['tr']) <= 1)
            pg.screenshot(path=str(OUT/'t-1200-docked.png'))
            # pin on day 2: Torre de Belem only in d2?
            pg.evaluate("scrollTo(0,0)"); pg.wait_for_timeout(500)
            d2 = dayplaces(pg, 'd2')
            only = [x for x in d2 if len(pg.evaluate("(x)=>[...new Set([...document.querySelectorAll('.itin-stop[data-place=\"'+x+'\"]')].map(e=>e.closest('.itin-day').dataset.day))]", x)) == 1][0]
            pg.locator(f'.trip-map-pin[data-place="{only}"]').click(); pg.wait_for_timeout(1300)
            s = pg.evaluate(STATE)
            chk('pin of day-2 place -> d2 only full route', s['full'] == ['d2'], str(s['full']))
            chk('day-2 pins emphasised, others dimmed', set(s['dayPins']) == set(d2) and s['dimPins'] == s['npins']-len(d2) and s['sel'] == only, f"{s['dayPins']} dim={s['dimPins']}")
            chk('day-2 timeline section active, legend bold', s['active'] == ['d2'] and s['legend'] == ['d2'])
            chk('stop(s) tinted in day 2 only', s['tinted'] and all(t.endswith('@d2') and t.startswith(only) for t in s['tinted']), str(s['tinted']))
            fill = pg.evaluate("(x)=>getComputedStyle(document.querySelector('.trip-map-pin[data-place=\"'+x+'\"] .trip-map-pin-dot')).fill", only)
            dc = pg.evaluate("getComputedStyle(document.querySelector('.trip-map-route[data-day=d2]')).stroke")
            chk('emphasised pin filled in day colour', fill == dc, f'{fill} vs {dc}')
            op = pg.evaluate("[...document.querySelectorAll('.trip-map-pin.is-dim')].map(e=>+getComputedStyle(e).opacity)")
            chk('dimmed pins opacity < 0.5', op and max(op) < 0.5)
            chk('selected stop visible below docked title', pg.evaluate("""()=>{const e=document.querySelector('.itin-stop.is-place-selected').getBoundingClientRect();return e.top>=document.querySelector('.page-title-bar').getBoundingClientRect().bottom}"""))
            pg.screenshot(path=str(OUT/'t-1200-pin-d2.png'))
            # scrolling does not override
            pg.evaluate("scrollTo(0,0)"); pg.wait_for_timeout(500)
            s = pg.evaluate(STATE)
            chk('highlight survives scroll to top', s['active'] == ['d2'] and s['full'] == ['d2'])
            pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
            s = pg.evaluate(STATE)
            chk('Escape clears selection; scroll day (d1) drives', s['sel'] is None and not s['tinted'] and s['dayPins'] == [] and s['dimPins'] == 0 and s['full'] == ['d1'] and s['active'] == ['d1'], str(s))
            # multi-day cycling, active day d1 -> 1,3,4
            hotel_days = pg.evaluate("[...new Set([...document.querySelectorAll('.itin-stop[data-place=p-hotel]')].map(e=>e.closest('.itin-day').dataset.day))]")
            print('hotel days', hotel_days)
            seq = []
            for k in range(4):
                pg.locator('.trip-map-pin[data-place="p-hotel"]').click(); pg.wait_for_timeout(1300)
                s = pg.evaluate(STATE); seq.append((s['full'][0], s['active'][0], s['info']))
                if k == 1: pg.screenshot(path=str(OUT/'t-1200-hotel-d3.png'))
            print(seq)
            chk('p-hotel x4 cycles d1,d3,d4,d1', [x[0] for x in seq] == ['d1', 'd3', 'd4', 'd1'] and all(x[0] == x[1] for x in seq))
            chk('info shows day and counter', 'Den 3' in seq[1][2] and '(2/3)' in seq[1][2] and 'Hotel Alfama Patio' in seq[1][2], seq[1][2])
            pg.keyboard.press('Escape')
            # airport (d1,d4) starting with active day d1; then scroll to d4 and click: starts at d4
            pg.locator('.trip-map-pin[data-place="p-airport"]').click(); pg.wait_for_timeout(1000)
            a1 = pg.evaluate(STATE)['full']
            pg.locator('.trip-map-pin[data-place="p-airport"]').click(); pg.wait_for_timeout(1000)
            a2 = pg.evaluate(STATE)['full']
            chk('airport d1 -> d4', a1 == ['d1'] and a2 == ['d4'], f'{a1} {a2}')
            pg.keyboard.press('Escape')
            links.nth(3).click(); pg.wait_for_timeout(1300)
            pg.locator('.trip-map-pin[data-place="p-hotel"]').click(); pg.wait_for_timeout(1000)
            chk('hotel clicked while d4 active starts at d4', pg.evaluate(STATE)['full'] == ['d4'])
            pg.keyboard.press('Escape')
            # place not in active day: castelo only d1, active d4 -> d1
            pg.locator('.trip-map-pin[data-place="p-castelo"]').click(); pg.wait_for_timeout(1300)
            chk('place not in active day -> its first day', pg.evaluate(STATE)['full'] == ['d1'])
            pg.keyboard.press('Escape')
            # keyboard
            pg.locator('.trip-map-pin[data-place="p-pena"]').focus(); pg.keyboard.press('Enter'); pg.wait_for_timeout(1000)
            chk('Enter on pin selects + highlights', pg.evaluate(STATE)['full'] == ['d3'])
            pg.keyboard.press('Escape')
            chk('aria-live info present', pg.evaluate("document.querySelector('.trip-map-info').getAttribute('aria-live')")=='polite')
            # place button in the timeline (day 3 hotel stop)
            pg.evaluate("scrollTo(0,0)"); pg.wait_for_timeout(500)
            btn = pg.locator('.itin-day[data-day=d3] .itin-place-link[data-place="p-hotel"]').first
            btn.scroll_into_view_if_needed(); btn.click(); pg.wait_for_timeout(500)
            s = pg.evaluate(STATE)
            chk('timeline place button (hotel@d3) -> d3 highlighted', s['full'] == ['d3'] and s['active'] == ['d3'] and s['sel'] == 'p-hotel' and s['tinted'] == ['p-hotel@d3'], str(s['tinted']))
            pg.locator('.trip-map-svg').click(position={'x': 5, 'y': 5}); pg.wait_for_timeout(300)
            chk('empty-map click clears', pg.evaluate(STATE)['sel'] is None)
            pg.evaluate("scrollTo(0,0)")

            # ===== route / day interactions (1200) =====
            HDR = """(d)=>{const h=document.querySelector('.itin-day[data-day='+d+'] .itin-day-header').getBoundingClientRect();
               const t=document.querySelector('.page-title-bar').getBoundingClientRect().bottom;return {top:h.top,t,inView:h.top>=t-1&&h.bottom<=innerHeight}}"""
            for d in ('d1','d2','d3','d4'):
                pg.evaluate("scrollTo({top:0,behavior:'instant'})"); pg.wait_for_timeout(1000)
                pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
                pt = pg.evaluate(ROUTE_PT, d)
                pg.mouse.move(pt['x'], pt['y']); pg.wait_for_timeout(300)
                hov = pg.evaluate("(d)=>document.querySelector('.trip-map-route[data-day='+d+']').classList.contains('is-hover')", d)
                if d == 'd2': pg.screenshot(path=str(OUT/'t-1200-route-hover.png'))
                pg.mouse.click(pt['x'], pt['y']); pg.wait_for_timeout(1400)
                s = pg.evaluate(STATE); hd = pg.evaluate(HDR, d)
                chk(f'route click {d}: hover class, only {d} full, no pin/label, legend+timeline marked',
                    hov and s['full'] == [d] and s['sel'] is None and s['active'] == [d] and s['legend'] == [d]
                    and pg.evaluate("document.querySelector('.trip-map-label').hasAttribute('hidden')") and s['tinted'] == [], f"{s['full']} {s['sel']} {s['active']} hov={hov} m={pt['m']:.2f}")
                chk(f'route click {d}: header below docked title and in view ({hd["top"]:.0f} vs {hd["t"]:.0f})', hd['top'] >= hd['t'] - 1 and hd['inView'] and (abs(hd['top'] - hd['t']) < 120 or d == 'd4'))
                if d == 'd2': pg.screenshot(path=str(OUT/'t-1200-route-click-d2.png'))
            s = pg.evaluate(STATE)
            chk('day highlight dims pins of other days / colours day pins', len(s['dayPins']) > 0 and s['dimPins'] == s['npins'] - len(s['dayPins']))
            pt = pg.evaluate(ROUTE_PT, 'd4'); pg.mouse.click(pt['x'], pt['y']); pg.wait_for_timeout(600)
            chk('same route clicked again stays highlighted', pg.evaluate(STATE)['full'] == ['d4'])
            pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
            s = pg.evaluate(STATE)
            chk('Escape clears day highlight', s['full'] == [s['active'][0]] and s['dayPins'] == [] and s['dimPins'] == 0 and not pg.evaluate("document.querySelector('.trip-map-svg').parentElement.classList.contains('has-focus')"))
            # pin -> day header below docked title
            for pin, d in (('p-pasteis', 'd2'), ('p-pena', 'd3')):
                pg.evaluate("scrollTo(0,0)"); pg.wait_for_timeout(500)
                pg.locator(f'.trip-map-pin[data-place="{pin}"]').click(); pg.wait_for_timeout(1400)
                hd = pg.evaluate(HDR, d); s = pg.evaluate(STATE)
                chk(f'pin {pin}: {d} header lands below docked title ({hd["top"]:.0f}/{hd["t"]:.0f}), stop tinted', hd['top'] >= hd['t'] - 1 and hd['inView'] and (abs(hd['top'] - hd['t']) < 120 or d == 'd4') and s['full'] == [d] and len(s['tinted']) >= 1)
                pg.keyboard.press('Escape')
            # legend buttons
            for d in ('d3', 'd1'):
                pg.evaluate("scrollTo(0,0)"); pg.wait_for_timeout(500)
                pg.locator(f'.trip-map-legend-btn[data-day={d}]').click(); pg.wait_for_timeout(1400)
                hd = pg.evaluate(HDR, d); s = pg.evaluate(STATE)
                chk(f'legend button {d} click = route click', s['full'] == [d] and s['sel'] is None and hd['top'] >= hd['t'] - 1 and hd['inView'])
                pg.keyboard.press('Escape')
            pg.evaluate("scrollTo(0,0)"); pg.wait_for_timeout(500)
            pg.locator('.trip-map-legend-btn[data-day=d2]').focus(); pg.keyboard.press('Enter'); pg.wait_for_timeout(1400)
            s = pg.evaluate(STATE); hd = pg.evaluate(HDR, 'd2')
            chk('legend button keyboard Enter', s['full'] == ['d2'] and hd['inView'])
            pg.screenshot(path=str(OUT/'t-1200-legend-d2.png'))
            pg.keyboard.press('Escape'); pg.evaluate("scrollTo(0,0)"); pg.wait_for_timeout(500)
            # day header click in the timeline: highlight, no scroll
            for d in ('d2', 'd3'):
                pg.evaluate("scrollTo(0,0)"); pg.wait_for_timeout(500)
                pg.evaluate("(d)=>document.querySelector('.itin-day[data-day='+d+']').scrollIntoView({block:'center'})", d); pg.wait_for_timeout(600)
                y0 = pg.evaluate("scrollY")
                pg.locator(f'.itin-day[data-day={d}] .itin-day-btn').click(); pg.wait_for_timeout(1300)
                s = pg.evaluate(STATE); y1 = pg.evaluate("scrollY")
                chk(f'timeline day header click {d}: map highlights, no scroll ({y0:.0f}->{y1:.0f})', s['full'] == [d] and s['sel'] is None and abs(y1 - y0) <= 2 and s['active'] == [d] and s['legend'] == [d])
                if d == 'd3': pg.screenshot(path=str(OUT/'t-1200-day-click-d3.png'))
                pg.keyboard.press('Escape')
            # click in the body of a day (not a button) highlights too
            pg.evaluate("document.querySelector('.itin-day[data-day=d2]').scrollIntoView({block:'center'})"); pg.wait_for_timeout(600)
            y0 = pg.evaluate("scrollY")
            pg.locator('.itin-day[data-day=d2] .itin-stop-title').first.click(); pg.wait_for_timeout(600)
            chk('click on a stop body highlights its day, no scroll', pg.evaluate(STATE)['full'] == ['d2'] and abs(pg.evaluate("scrollY") - y0) <= 2)
            pg.keyboard.press('Escape')
            # keyboard on day header
            pg.locator('.itin-day[data-day=d4] .itin-day-btn').focus(); y0 = pg.evaluate("scrollY")
            pg.keyboard.press('Enter'); pg.wait_for_timeout(600)
            chk('Enter on day header highlights day on map', pg.evaluate(STATE)['full'] == ['d4'] and abs(pg.evaluate("scrollY") - y0) <= 2)
            pg.keyboard.press('Escape'); pg.locator('.itin-day[data-day=d1] .itin-day-btn').focus(); pg.keyboard.press('Space'); pg.wait_for_timeout(600)
            chk('Space on day header highlights day on map', pg.evaluate(STATE)['full'] == ['d1'])
            ring = pg.evaluate("getComputedStyle(document.querySelector('.itin-day-btn:focus-visible')||document.body).outlineStyle")
            chk('day header focus ring visible', ring != 'none', ring)
            chk('day header cursor pointer', pg.evaluate("getComputedStyle(document.querySelector('.itin-day-btn')).cursor") == 'pointer')
            pg.keyboard.press('Escape')
            # side menu jump highlights the day
            links.nth(1).click(); pg.wait_for_timeout(1300)
            s = pg.evaluate(STATE)
            chk('side menu jump highlights day 2 on map (no pin)', s['full'] == ['d2'] and s['sel'] is None and s['dimPins'] > 0 and s['legend'] == ['d2'])
            # selection line
            info = pg.evaluate("document.querySelector('.trip-map-info').textContent")
            t2 = pg.evaluate("TravelBuddy.data.days[1].title"); n2 = pg.evaluate("TravelBuddy.data.days[1].stops.length")
            word = 'zastávka' if n2 == 1 else ('zastávky' if 2 <= n2 <= 4 else 'zastávek')
            chk('selection line for day highlight', info == f'Den 2 – {t2} · {n2} {word}', info)
            pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
            chk('Escape clears (side-menu highlight)', pg.evaluate(STATE)['dimPins'] == 0)
            # hover on a pin still wins over a route beneath it
            pg.evaluate("scrollTo(0,0)")
        else:
            pass
        # all widths
        # day interactions smoke (all widths)
        pg.evaluate("scrollTo(0,0)"); pg.wait_for_timeout(400)
        if not wide:
            pt = pg.evaluate(ROUTE_PT, 'd3')
            pg.mouse.click(pt['x'], pt['y']); pg.wait_for_timeout(1400)
            chk('390: route click highlights d3', pg.evaluate(STATE)['full'] == ['d3'])
            pg.keyboard.press('Escape')
            pg.locator('.itin-day[data-day=d2] .itin-day-btn').click(); pg.wait_for_timeout(600)
            chk('390: day header click highlights d2', pg.evaluate(STATE)['full'] == ['d2'])
            pg.screenshot(path=str(OUT/'t-390-day-click.png'))
            pg.keyboard.press('Escape'); pg.evaluate("scrollTo(0,0)"); pg.wait_for_timeout(400)
        pg.evaluate("scrollTo(0,0)"); pg.wait_for_timeout(500)
        pg.locator('.itin-place-link[data-place="p-castelo"]').first.click(); pg.wait_for_timeout(300)
        chk('place button selects pin', pg.evaluate("document.querySelector('.trip-map-pin.is-selected')?.dataset.place") == 'p-castelo' and pg.evaluate("!document.querySelector('.trip-map-label').hasAttribute('hidden')"))
        pg.keyboard.press('Escape')
        pg.locator('.trip-map-pin[data-place="p-pasteis"]').dispatch_event('click'); pg.wait_for_timeout(1300)
        s = pg.evaluate(STATE)
        chk('pin click works (pasteis -> d2)', s['full'] == ['d2'] and s['sel'] == 'p-pasteis' and s['tinted'] == ['p-pasteis@d2'])
        pg.screenshot(path=str(OUT/f't-{w}-pin.png'))
        pg.keyboard.press('Escape')
        pg.evaluate("scrollTo(0,0)")
        chk('no horizontal overflow', pg.evaluate("document.documentElement.scrollWidth<=innerWidth"))
        if not wide:
            mr = pg.evaluate("(()=>{const m=document.querySelector('.itin-map-card').getBoundingClientRect(),t=document.querySelector('.tb-card').getBoundingClientRect();return [m.bottom<=t.top+1, m.right<=innerWidth, t.right<=innerWidth, getComputedStyle(document.querySelector('.itin-map-card')).position]})()")
            chk('narrow: map card above timeline, not sticky, inside width', mr[0] and mr[1] and mr[2] and mr[3] != 'sticky', str(mr))
        ctx.close()
        ctx = b.new_context(viewport={'width': w, 'height': h}); pg = ctx.new_page()
        pg.on('console', lambda m: m.type == 'error' and errs.append(m.text)); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(url + '#p-pena'); pg.wait_for_timeout(1500)
        s = pg.evaluate(STATE)
        chk('#p-pena deep link', s['sel'] == 'p-pena' and s['tinted'] == ['p-pena@d3'] and s['full'] == ['d3'], str(s['tinted']))
        pg.screenshot(path=str(OUT/f't-{w}-deeplink.png'))
        ctx.close()
    b.close()
chk('zero console errors', not errs, str(errs))
print(sum(res), '/', len(res), 'passed')
