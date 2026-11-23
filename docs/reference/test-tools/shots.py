"""Usage: python3 -I shots.py <repo> <outdir> page[,page...]
Screenshots each page at 1200 and 390 wide: top, scrolled 300px, scrolled 900px.
Prints console errors / page errors."""
import sys, pathlib
from playwright.sync_api import sync_playwright
repo, out, pages = pathlib.Path(sys.argv[1]).resolve(), pathlib.Path(sys.argv[2]), sys.argv[3].split(',')
out.mkdir(parents=True, exist_ok=True)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    for w, h in ((1200, 800), (390, 844)):
        for page in pages:
            ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1)
            pg = ctx.new_page()
            pg.on('console', lambda m, page=page: m.type == 'error' and errs.append(f'{page}@{w}: {m.text}'))
            pg.on('pageerror', lambda e, page=page: errs.append(f'{page}@{w}: PAGEERROR {e}'))
            pg.goto((repo / page).as_uri()); pg.wait_for_timeout(500)
            for y in (0, 300, 900):
                pg.evaluate(f'window.scrollTo(0,{y})'); pg.wait_for_timeout(700)
                pg.screenshot(path=str(out / f'{page}-{w}-{y}.png'))
            ctx.close()
    b.close()
print('ERRORS:', errs or 'none')
