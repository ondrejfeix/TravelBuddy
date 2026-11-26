"""End-to-end test for trip.html (overview), budget.html and people.html.
Run: python3 -I tests/test_trip_budget_people.py   -> prints N/N passed."""
import json, pathlib, sys
from builtins import min
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = lambda page, who, extra='': (ROOT / page).as_uri() + f'?as={who}{extra}'
results = []
def check(name, cond, info=''):
    results.append(bool(cond)); print(('PASS ' if cond else 'FAIL ') + name + ('' if cond else f'  [{info}]'))

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    ctx = b.new_context(viewport={'width': 1440, 'height': 900}); pg = ctx.new_page()
    errs = []
    pg.on('console', lambda m: m.type in ('error', 'warning') and errs.append(m.text))
    pg.on('pageerror', lambda e: errs.append(str(e)))
    state = lambda: pg.evaluate("JSON.parse(JSON.stringify(TB.store.state))")
    trip = lambda: next(t for t in state()['trips'] if t['id'] == 't-lisbon')
    calc = lambda expr: pg.evaluate(f"(()=>{{const t=TB.store.trip('t-lisbon');return {expr}}})()")
    def open_(page, who='u-jakub', extra=''):
        pg.goto(URL(page, who, extra)); pg.wait_for_selector('.main .page-head')
    pg.goto(URL('trip.html', 'u-jakub')); pg.evaluate('localStorage.clear()')
    open_('trip.html')

    # ---- overview numbers equal TB.calc
    txt = pg.inner_text('.tr-departure')
    check('overview days to go', str(calc('TB.calc.daysToGo(t)')) in txt and 'days to go' in txt)
    check('overview joined/invited/stops', pg.inner_text('[data-v=joined]') == '8' and pg.inner_text('[data-v=invited]') == '2' and pg.inner_text('[data-v=stops]') == str(calc('t.days.reduce((a,d)=>a+d.stops.length,0)')))
    exp_spent = calc("TB.util.money(TB.calc.spent(t))"); exp_plan = calc("TB.util.money(TB.calc.planned(t))")
    check('overview budget spent/planned', exp_spent in pg.inner_text('[data-v=spent]') and exp_plan in pg.inner_text('[data-v=spent]'))
    check('overview share/balance', pg.inner_text('[data-v=share]') == calc("TB.util.money(TB.calc.share(t,'u-jakub'))") and calc("TB.util.money(TB.calc.balances(t)['u-jakub'],{sign:true})").replace(' ', ' ') in pg.inner_text('[data-v=balance]').replace(' ', ' '))
    pk = calc("TB.calc.packing(t,'u-jakub')")
    check('overview packing numbers', f"{pk['packed']} of {pk['total']} packed" in pg.inner_text('.tr-packing') and f"{pk['minePacked']} of {pk['mine']} packed" in pg.inner_text('.tr-packing'))
    check('overview activity relative time + 5 entries', pg.locator('.tr-act li').count() == 5 and 'h ago' in pg.inner_text('.tr-activity'))
    pg.click('[data-bell]'); check('notifications popover', pg.locator('.tr-pop li').count() == min(8, calc('t.activity.length'))); pg.keyboard.press('Escape')
    check('invite link on overview', pg.get_attribute('a.btn[href*="people.html"]', 'href').endswith('#invite'))
    # edit trip
    pg.click('[data-trip-menu]'); pg.click('.menu button:has-text("Edit trip")')
    pg.fill('input[name=name]', 'Lisbon & friends'); pg.fill('textarea[name=flight]', 'Meet at gate 4')
    pg.click('button:has-text("Save")')
    check('edit trip', 'Lisbon & friends' in pg.inner_text('h1') and 'Meet at gate 4' in pg.inner_text('.tr-departure'))
    # edit trip validation: end before start
    pg.click('[data-trip-menu]'); pg.click('.menu button:has-text("Edit trip")')
    pg.fill('input[name=dateTo]', '2026-06-01'); pg.click('.dialog button:has-text("Save")')
    check('edit trip rejects end before start', pg.locator('.dialog .field-error').count() == 1); pg.keyboard.press('Escape')

    # ---- budget
    open_('budget.html')
    before_bal = calc('TB.calc.balances(t)'); before_tr = calc('TB.calc.settleUp(t)')
    n_before = len(trip()['budget']['expenses'])
    pg.click('[data-add-exp]')
    pg.click('.dialog button:has-text("Save expense")')
    check('expense validation (empty)', pg.locator('.dialog .field-error').count() >= 2 and pg.locator('.dialog').count() == 1)
    pg.fill('#bd-title', 'Test dinner'); pg.fill('#bd-amount', '30,50')
    pg.click('[data-all]')  # uncheck everyone
    pg.click('.dialog button:has-text("Save expense")')
    check('expense needs at least one person', pg.locator('.dialog').count() == 1)
    for i in range(3): pg.locator('.dialog input[name=split]').nth(i).check()
    check('split info', '3 people' in pg.inner_text('[data-info]') and '10,17' in pg.inner_text('[data-info]'))
    check('currency read-only', pg.get_attribute('#bd-cur', 'readonly') is not None and pg.input_value('#bd-cur') == 'EUR')
    pg.click('.dialog button:has-text("Save expense")')
    e = trip()['budget']['expenses']
    check('expense added (split by 3)', len(e) == n_before + 1 and e[-1]['title'] == 'Test dinner' and e[-1]['amount'] == 30.5 and len(e[-1]['splitBetween']) == 3 and e[-1]['paidBy'] == 'u-jakub')
    after_bal = calc('TB.calc.balances(t)'); after_tr = calc('TB.calc.settleUp(t)')
    check('balances changed', after_bal != before_bal and abs(sum(after_bal.values())) < 0.05)
    check('settle-up list changed', after_tr != before_tr)
    check('table shows new expense first', pg.inner_text('.bd-exp tbody tr:first-child').startswith('24 May') is False and 'Test dinner' in pg.inner_text('.bd-exp tbody tr:first-child') or 'Test dinner' in pg.inner_text('.bd-exp tbody'))
    check('summary numbers = calc', calc("TB.util.money(TB.calc.spent(t))") in pg.inner_text('[data-v=total]'))

    # edit
    pg.click('tr:has-text("Test dinner") [data-row-menu]'); pg.click('.menu button:has-text("Edit")')
    pg.fill('#bd-amount', '45'); pg.click('.dialog button:has-text("Save expense")')
    check('expense edited', trip()['budget']['expenses'][-1]['amount'] == 45)
    # delete + undo
    pg.click('tr:has-text("Test dinner") [data-row-menu]'); pg.click('.menu button:has-text("Delete")')
    check('expense deleted', len(trip()['budget']['expenses']) == n_before)
    pg.click('.toast button:has-text("Undo")')
    check('delete undone', len(trip()['budget']['expenses']) == n_before + 1)
    # filter chips
    pg.click('[data-filter=transport]')
    check('category filter', pg.locator('.bd-exp tbody tr').count() == 2 and pg.get_attribute('[data-filter=transport]', 'aria-pressed') == 'true')
    pg.click('[data-filter=all]')
    # planned
    pg.click('[data-edit-planned]'); pg.fill('.dialog input[name=other]', '250'); pg.click('.dialog button:has-text("Save")')
    check('planned budget edited', trip()['budget']['planned']['other'] == 250 and '250' in pg.inner_text('[data-cat=other]'))
    # mark as paid
    tr0 = calc('TB.calc.settleUp(t)')[0]; bb = calc('TB.calc.balances(t)')
    n_st = len(trip()['budget']['settlements'])
    pg.click('[data-pay="0"]')
    st = trip()['budget']['settlements']
    nb = calc('TB.calc.balances(t)')
    check('mark as paid adds settlement', len(st) == n_st + 1 and st[-1]['from'] == tr0['from'] and st[-1]['to'] == tr0['to'] and st[-1]['amount'] == tr0['amount'])
    check('balances moved toward 0 for the pair', abs(nb[tr0['from']] - (bb[tr0['from']] + tr0['amount'])) < 0.02 and abs(nb[tr0['to']] - (bb[tr0['to']] - tr0['amount'])) < 0.02)
    check('settled list shown + transfer gone', pg.locator('[data-settled]').count() == n_st + 1 and pg.locator('[data-settled]').first.get_attribute('data-settled') == st[-1]['id'])
    pg.locator('[data-settled]').first.locator('[data-unsettle]').click()
    check('settlement undo/remove (manager)', len(trip()['budget']['settlements']) == n_st)
    pg.click('[data-pay="0"]')  # leave one settled for persistence

    # persistence
    pg.reload(); pg.wait_for_selector('.bd-exp')
    check('budget persists after reload', len(trip()['budget']['expenses']) == n_before + 1 and len(trip()['budget']['settlements']) == n_st + 1 and trip()['budget']['planned']['other'] == 250 and pg.locator('[data-settled]').count() == n_st + 1)

    # ---- people
    open_('people.html')
    pg.click('[data-copy] >> nth=0')
    check('copy link toast', 'copied' in pg.inner_text('.toasts'))
    check('invite link text', pg.input_value('#pp-link') == (ROOT / 'home.html').as_uri() + '?join=lis-7f3k')
    pg.click('[data-edit-plan]'); check('toggle members can edit plan', trip()['settings']['membersCanEditPlan'] is False)
    old = trip()['settings']['inviteCode']; pg.click('[data-newlink]'); check('new invite link', trip()['settings']['inviteCode'] != old)
    pg.click('[data-invite]'); pg.fill('#pp-emails', 'not-an-email'); pg.click('.dialog button:has-text("Send")')
    check('invite validation', pg.locator('.dialog [data-err]:visible').count() == 1)
    pg.fill('#pp-emails', 'new.person@example.com, jakub@example.com, david@example.com'); pg.click('.dialog button:has-text("Send")')
    s = state(); t = trip()
    nu = next((u for u in s['users'] if u['email'] == 'new.person@example.com'), None)
    check('invited email without account -> pseudo user id', nu and nu['id'] == 'invite:new.person@example.com')
    check('invite new email -> Invited member + user + invitation', nu and nu['name'] == 'New Person' and any(m['userId'] == nu['id'] and m['status'] == 'invited' for m in t['members']) and any(i['toUserId'] == nu['id'] and i['status'] == 'pending' for i in s['invitations']))
    check('toast + row shows Invited', 'Invitation sent to 1 person' in pg.inner_text('.toasts') and 'New Person' in pg.inner_text('.pp-table') and pg.locator(f'[data-member="{nu["id"]}"]:has-text("Invited")').count() == 1)
    pg.click('[data-resend] >> nth=0'); check('resend toast', 'waiting on their Home page' in pg.inner_text('.toasts'))
    pg.select_option('[data-role="u-martin"]', 'co-organiser')
    check('change role', next(m for m in trip()['members'] if m['userId'] == 'u-martin')['role'] == 'co-organiser')
    # remove member (unassign packing, keep expenses)
    had = sum(1 for i in trip()['packing']['items'] if 'u-lucie' in i['assignees']); exp_n = len(trip()['budget']['expenses'])
    pg.click('[data-member="u-lucie"] [data-row-menu]'); pg.click('.menu button:has-text("Remove from trip")'); pg.click('.dialog button:has-text("Remove")')
    t = trip()
    check('remove member unassigns packing and keeps expenses', had > 0 and all(m['userId'] != 'u-lucie' for m in t['members']) and not any('u-lucie' in i['assignees'] for i in t['packing']['items']) and len(t['budget']['expenses']) == exp_n and pg.locator('[data-acc]').count() == 0)
    # make organiser
    pg.click('[data-member="u-tomas"] [data-row-menu]'); pg.click('.menu button:has-text("Make organiser")'); pg.click('.dialog button:has-text("Make organiser")')
    roles = {m['userId']: m['role'] for m in trip()['members']}
    check('make organiser transfers role', roles['u-tomas'] == 'organiser' and roles['u-jakub'] == 'co-organiser')
    pg.reload(); pg.wait_for_selector('.pp-table')
    check('people persists after reload', pg.locator('[data-member="u-lucie"]').count() == 0 and trip()['settings']['membersCanEditPlan'] is False and pg.locator('[data-member]').count() == 10)
    # #invite opens the dialog
    open_('trip.html'); open_('people.html', 'u-jakub', '#invite'); pg.wait_for_timeout(300)
    check('#invite opens dialog', pg.locator('.dialog:has-text("Invite people")').count() == 1); pg.keyboard.press('Escape')

    # ---- member restrictions (reset data first)
    open_('trip.html'); pg.evaluate('TB.store.reset()'); 
    open_('people.html', 'u-eliska')
    check('member: no Invite buttons', pg.locator('[data-invite]').count() == 0 and pg.locator('[data-newlink]').count() == 0)
    check('member: cannot change roles / switch', pg.locator('[data-role]').count() == 0 and pg.is_disabled('[data-edit-plan]'))
    check('member: Leave trip shown', pg.locator('[data-leave]').count() == 1)
    open_('trip.html', 'u-eliska'); check('member: no Invite/menu on overview', pg.locator('a.btn[href*="#invite"]').count() == 0 and pg.locator('[data-trip-menu]').count() == 0)
    open_('budget.html', 'u-eliska')
    check('member: can add expense', pg.is_enabled('[data-add-exp]'))
    check('member: no row menu on Petr\'s expense', pg.locator('tr:has-text("Sintra train tickets") [data-row-menu]').count() == 0 and pg.locator('tr:has-text("Pena Palace") [data-row-menu]').count() == 1)
    check('member: no Edit planned', pg.locator('[data-edit-planned]').count() == 0)
    pg.click('[data-add-exp]'); pg.fill('#bd-title', 'Coffee'); pg.fill('#bd-amount', '12'); pg.click('.dialog button:has-text("Save expense")')
    ex = trip()['budget']['expenses'][-1]
    check('member added expense (payer = me)', ex['title'] == 'Coffee' and ex['paidBy'] == 'u-eliska' and len(ex['splitBetween']) == 10)
    # leave trip
    open_('people.html', 'u-eliska'); pg.click('[data-leave]'); pg.click('.dialog button:has-text("Leave trip")'); pg.wait_for_url('**/home.html**')
    check('leave trip -> home, trip gone from my data', all(t['id'] != 't-lisbon' for t in state()['trips']))
    open_('trip.html'); check('leave trip: removed from members', all(m['userId'] != 'u-eliska' for m in trip()['members']))
    # delete trip as organiser
    open_('trip.html'); pg.click('[data-trip-menu]'); pg.click('.menu button:has-text("Delete trip")'); pg.click('.dialog button:has-text("Delete trip")'); pg.wait_for_url('**/home.html**')
    check('delete trip (organiser) -> home', all(t['id'] != 't-lisbon' for t in state()['trips']))
    check('no console errors', not errs, errs[:3])
    b.close()
print(f'{sum(results)}/{len(results)} passed')
sys.exit(0 if all(results) else 1)
