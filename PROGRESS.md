# TravelBuddy – progress

Short log so a new session can pick up where the last one stopped.
Scope and features: `docs/PROJECT.md` · rules: `docs/BEHAVIOUR.md` · look:
`docs/DESIGN.md` · code structure: `docs/TECH.md` (box at the top).

## State (2026-11-26) – real accounts for user testing (branch `testing-supabase`)

Testers can now use the Planner together with real accounts: data is saved in
Supabase and changes by others show up live. Setup and testing: `docs/SUPABASE.md`.

- Data layer: `js/core/model.js` (state ↔ rows, diff), `backend-supabase.js`,
  `backend-local.js`, `store.js` (same API for the pages, saves in the
  background), `session.js` (sign-in, start-up `TB.ready`), `js/config.js`.
- Opened as a file → local backend with the sample data (development, tests);
  on GitHub Pages → Supabase. `?backend=local|supabase|auto` overrides.
- Database: `supabase/schema.sql` (tables, access rules, triggers, `join_trip`);
  `supabase/demo.sql` (demo log-ins jakub@ / eliska@example.com, password
  `travelbuddy-demo`, with the sample trips). Access rules tested on
  PostgreSQL 16 with a mocked auth schema: 51 checks (not in the repo).
- Pages: real sign up / log in, empty start for new accounts, join by invite
  link (`home.html?join=CODE`), invites by email (`invite:<email>` until that
  person signs up), account menu without demo items.
- Tests: 245 checks in 6 files (new `tests/test_accounts.py`), all passing in
  local mode. Not yet verified against the live Supabase project.
- Known limits: journal entries/photos can't be added on the web (phone app
  job), schematic map, last save wins on the same item, finer permissions
  (e.g. only managers add packing items) are checked by the app only.

## State (2026-11-24) – sample-data prototype (branch `main-demo`)

The web Planner prototype is rebuilt from scratch on the approved mockups
(`docs/templates/*.png`), with full editing and sample data. All pages work
from `file://`, desktop first (1440 px), no breakage at 390 px, no console errors.

| Page | File | Test checks |
|---|---|---|
| Public website | `index.html` | in test_public (36) |
| Sign up / Log in | `login.html` | in test_public |
| Home (first visit / with trips) | `home.html` | in test_public |
| Trip overview | `trip.html` | in test_trip_budget_people (53) |
| Packing list | `packing.html` | test_packing (37) |
| Itinerary · Route planner | `itinerary.html` · `route.html` | test_itinerary (31) |
| Budget | `budget.html` | in test_trip_budget_people |
| People | `people.html` | in test_trip_budget_people |
| Journal 1–3 (template, import, drag-and-drop editor, print) | `journal.html` · `journal-import.html` · `journal-editor.html` | test_journal (49) |

Total: 206 automated checks, all passing.

## Decisions (this phase)
- Keep `file://` (no server, no modules); full editing everywhere; delivered in
  phases, committed by Claude on `main-demo`.
- Roles: organiser / co-organiser = managers (add / edit / delete packing items
  and categories, approve suggestions, invite, edit planned budget, journal
  template + import); members suggest items, assign, tick their own items,
  add expenses, edit the plan only when "Members can edit the plan" is on,
  edit journal pages. Only the organiser changes roles.
- Checkbox = my own check, only on items assigned to me; unassigned items
  can't be packed.
- Balances are computed from expenses + settlements; the sample data has 9
  earlier settlements so balances match the mockups (Jakub +114 €).
- Journal = choose a template → import the trip (days, entries, photos,
  highlights, cover) → drag-and-drop editor → print (one page per sheet).
  Entries and photos come from the phone app (sample data here).
- "Today" is fixed (2026-05-24) so the Lisbon trip is 19 days away.

## Known limitations
- Route planner: no via points by dragging the route, no Map / Terrain switch.
- "Plan changed by …" is only raised by route changes (itinerary edits go to
  the activity feed).
- No real accounts, sign-in or uploads (photos are drawn placeholders);
  data lives in one browser – two windows (`?as=`) sync through localStorage.
- Overview grid leaves some empty space under the Departure card.

## Next steps (suggestions)
1. Design review of the coded pages (the canvas mockups are the reference).
2. Phone app (Companion) – separate project, see docs/PROJECT.md.
3. Trip templates as saved lists (P12), quantities (P8), reminders (P13).
