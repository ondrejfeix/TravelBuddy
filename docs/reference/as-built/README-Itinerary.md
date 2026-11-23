# TravelBuddy – "Itinerář" page (`itinerary.html`)

A read-only, day-by-day plan of the trip **with a map in its own card beside
it** (mock data, no editing, nothing saved). The plan (dark card) is on the
left, the map (white card) on the right; the map shows one route per day, in
that day's colour. Same app shell, card and side-menu behaviour as the packing
pages ([README-ItemList.md](README-ItemList.md)); this document covers what is
specific to this page.

## What the page shows
- **Intro line** in the dark card: trip name, date range (Czech format,
  "12.–15. 6. 2026"), number of days and stops.
- **Left – one white section per day**: header with a short line in the day's
  colour, "Den 1 · pá 12. 6." and the day title (the whole header is a button that
  highlights the day on the map), then the stops as a timeline
  (time | dot and line | stop). The dots and line use the day's colour.
  Days are always open (no accordion).
- **A stop**: title, the place name (a button that looks like a link) with its
  area muted, optional note.
- **Right – the map** (separate white card): schematic SVG with the coast, the
  labels "Atlantik" and "řeka Tejo", **neutral pins** (dark, white outline; see Highlighted day), the
  **routes** and a **legend** of the days (coloured line + "Den 1 – Přílet a
  Alfama"). A place visited on several days is one pin. A one-line text under
  the map (`aria-live`) names the selected place and the highlighted day, e.g.
  "Hotel Alfama Patio · Lisabon · Den 3 – Výlet do Sintry (2/3)" (the counter
  appears only for places visited on several days). For a day highlighted
  without a pin it reads "Den 2 – Belém · 4 zastávky" (1 zastávka, 2–4
  zastávky, 5+ zastávek). Legend entries are buttons (same as clicking the route).

## Layout
- **Wide window (≥ 1100 px)**: two cards in a grid inside `.itin-layout`:
  the dark `.tb-card` with the timeline (left, flexible) and the map card
  `.itin-map-card` (right, fixed width, white, `--radius-card`,
  `--shadow-card`). The map card is `position: sticky` with `top` = docked
  title + card padding + 1px + fade distance (same as the days'
  `scroll-margin-top`), so it never slides under the docked title.
  At 1200 × 800: map card 456 px wide (the SVG 424 px), 133 → 602 px
  vertically, i.e. map, selection line and legend are fully visible.
- **Where the pair sits**: it starts right of the pinned side menu
  (`--itin-x` = `max(side width + offset + 8px, (100% − 1440px) / 2)`, i.e.
  192 px at 1200) and runs to 24 px before the window edge, up to
  `--itin-max` (1440 px). Map card width `--itin-map-w`: 420 px from 1100,
  456 from 1200, 520 from 1500, 580 from 1800; the timeline takes the rest
  (512 px at 1200). The pinned side menu never overlaps either card.
- **Card edge under the docked title**: `content-card.css` draws it from
  `--content-max-width`; `css/pages/itinerary.css` overrides
  `body[data-page="itinerary"] .page-title-bar::after / ::before` (wide only)
  with `left: var(--itin-x)` and a `right` computed from the same custom
  properties, so it covers the **timeline card only**, not the map card.
  All `%` in these formulas are of the page view width (same as the title
  bar's), so the edge matches to the pixel, scrollbar or not.
- **Narrow window / phone (< 1100 px)**: one column, **map card first** (not
  sticky), then the timeline card; both as wide as a default `.tb-card`
  (`--content-max-width`).

## Day colours
`--color-day-1` … `--color-day-6` in `css/shell/tokens.css` (blue, orange,
green, purple, pink, teal; distinct in hue and lightness, good contrast on
white). Day *i* (0-based) uses `--color-day-((i % 6) + 1)`. Each day section,
each route and each legend entry sets `--day-color`; the CSS reads it.
`TravelBuddy.TripMap.dayColorVar(i)` returns the `var(...)` string.

## Routes
- Every day's route is always drawn: a polyline through that day's stops in
  order. Consecutive stops at the same place are skipped; a day with fewer than
  two distinct places has no line.
- The **active day**'s route is full strength, thicker and drawn on top; the
  others are faded (opacity 0.3). Routes of different days can overlap (same
  hotel – airport legs); the active one is on top then.
- **Active day** = the last day whose section has reached the top of the
  scrolled timeline (scroll listener with `requestAnimationFrame`, a few px of
  slack); at the very end of the page the last day counts. It starts as Den 1.
  The shown day section also gets a coloured bar at the left of its header and
  its legend entry is bold. A side-menu click makes that day active at once
  (scroll events are ignored while the jump runs).

## Highlighted day (selection)
A selection is **a day, optionally with a place (pin) in it**. A day alone is
what a route click, a legend button, a click on a day in the timeline and a
side-menu jump produce (no pin selected, no label, no tinted stop). The page (not the map) picks
the day, so the map, the timeline and the legend always agree.
- **Map**: that day's route is full strength (1.15 stroke) and on top, every
  other route is dimmed (0.12); the day's pins are filled with the day colour
  and a bit bigger, every other pin is dimmed (opacity 0.3, brightens on
  hover / focus); the selected pin is the largest, with a dark ring and the
  name label. The legend entry of the day is bold.
- **Timeline**: the day's section gets the same active marker (coloured bar
  at its header), and the stop(s) at the place **in that day** are tinted.
- **Which day, on a pin click**: if the place is visited on several days
  (Hotel Alfama Patio: days 1, 3, 4; airport: 1, 4), the first click picks the
  highlighted day, else the scroll-tracked active day, when the place is in
  it, otherwise its first day;
  **clicking the same pin again cycles** to the place's next day (1 → 3 → 4 →
  1). A place visited on one day just re-highlights it.
- **Route click**: each route has an invisible wider stroke (1.8 map units,
  `pointer-events: stroke`, pointer cursor) above the visible lines; hover
  thickens the visible line. Where routes overlap (shared legs) the topmost
  wins: the highlighted / active day's is always on top. Clicking the same
  route again keeps it highlighted. The **legend buttons** do the same and are
  the keyboard path (Tab, Enter / Space); routes themselves are not focusable.
- **Scroll to the day**: after a route / legend / **pin** click the timeline
  scrolls to that day (always, `TravelBuddy.scrollToSection`; header lands
  below the docked title, short flash); the day becomes the active one and
  scroll events are ignored while the jump runs. The last day cannot reach the
  top of a short page.
- **Day click in the timeline** (header button, Enter / Space, or anywhere in
  the day that is not another button / link): highlights the day on the map,
  **no scrolling**. Header: pointer cursor, subtle hover tint, focus ring,
  `aria-pressed`.
- **Place button in a stop**: selects that place for
  *that stop's* day, no cycling, no scrolling.
- **Scrolling** does not override the highlight: the highlighted day is kept
  separately from the scroll-tracked active day (which keeps updating, and
  returns to drive the map once the selection is cleared). Scroll caused by
  a jump to a day uses the same lock as side-menu jumps.
- **Clearing**: Escape or a click on empty map (a side-menu jump replaces the
  selection with a day highlight).

## Interactions
- **Side menu** (pinned on load, `data-side-menu="pinned"`): one link per day,
  "Den 1 – Přílet a Alfama". A click highlights that day on the map (no pin), scrolls to
  the day (shared `TravelBuddy.scrollToSection`), puts focus on the header button, plays
  the `.itin-day.flash` glow and makes the day active. The section's
  `scroll-margin-top` leaves room for the docked title, the copied card edge
  and the fade. The last day cannot reach the top if the page is too short.
- **Pin click** (or Enter / Space on a focused pin) and **place button**:
  see Highlighted day above. The map reports the click through `onSelect`;
  the page decides the day and calls `map.select(placeId, dayId)`. Route and
  legend clicks come through `onSelectDay(dayId)`; the page calls
  `map.select(null, dayId)`.
- **Hover / focus of a stop** previews its pin (slightly enlarged).
- **Deep link**: `itinerary.html#<placeId>` (e.g. `#p-pena`) selects that
  place on load and on later `hashchange`, with the same day rule as a first
  pin click (and reveals its stop).
- Accessibility: legend entries and day headers are real buttons; pins are focusable `role="button"` with names and
  `aria-pressed`, with visible focus rings; place buttons have `aria-pressed`;
  the selection line is `aria-live="polite"`. Pin hit areas have radius 1.9
  map units so close pins in central Lisbon do not overlap.

## Files
| File | Role |
|---|---|
| `itinerary.html` | page shell, loads the files below |
| `js/pages/itinerary/itinerary-page.js` | registers page `itinerary`: days, layout, active day, selection, deep link, side-menu links |
| `js/components/trip-map.js` | `TravelBuddy.TripMap.create(container, { places, days, onSelect, onSelectDay })` → `select(placeId \| null, dayId?)`, `clear()`, `setActiveDay(id)`, `preview(id)`, `selected`, `selectedDay`; coast, pins, routes, legend |
| `css/components/trip-map.css` | map styles (`trip-map-*`) |
| `css/pages/itinerary.css` | layout (`--itin-*` custom properties), docked-edge override, map card, timeline (`itin-*`) |
| `css/shell/tokens.css` | `--color-day-1…6`, `--color-map-*` |
| `css/components/content-card.css` | `.tb-card` + edge under the docked title (shared) |
| `js/utils/scroll-to-section.js` | side-menu / stop jump helper (shared) |
| `js/data/trip-data.js` | mock trip, places (`x`, `y` on the map), days |

## Data and how to change it
Everything comes from `TravelBuddy.data.trip / places / days` (schema in the
header of `js/data/trip-data.js`). Add a day or a stop there and the timeline,
side menu, map routes and legend follow. A place's `x, y` (0–100) are positions
on the hand-made map, not coordinates; keep new places on land (above / right
of `COAST_PATH` in `trip-map.js`). More than six days reuse the colours.
Weekdays are computed from the ISO date as local parts (no timezone shift).

## Testing and limitations
Test script: `/home/claude/tools/itin_test.py` (Playwright + Chrome, 1200,
1400 and 390 px; 95 checks, screenshots in `/home/claude/shots/itin3/`). At 1200: the map card is outside the timeline
card; the map SVG is ≥ 420 px; the cards do not overlap each other or the
pinned side menu; the map card stays fully in the viewport after a jump to
day 4 and below the docked title for every side-menu jump; the docked-title
edge (`::after` / `::before`) spans exactly the timeline card; a day-2 pin →
day-2 route the only full-strength one, its pins emphasised in the day colour,
others dimmed, day-2 section active, stop tinted; the highlight survives
scrolling; Escape clears; Hotel Alfama Patio ×4 cycles Den 1, 3, 4, 1 with the
"(2/3)" line; the airport cycles 1 → 4; a place not in the active day starts
at its first day; Enter on a pin; the timeline place button; empty-map click;
`#p-pena`; clicking each day's route (at a point not shared with another
day) highlights only that day (no pin label) and scrolls its header below the
docked title; same for pins and legend buttons (also Enter); a click / Enter /
Space on a day header highlights it on the map without scrolling; a side-menu
jump highlights the day; the selection line for a day; no horizontal overflow;
zero console errors. At 390 route and day-header clicks work too. At 390: no overflow,
map card above the timeline and not sticky, pin click and deep link work.
Limitations: read-only; no zoom / pan; central-Lisbon pins sit close together;
selection and active day are not kept in the URL; the last day cannot scroll
to the very top; the map card is not scrollable, so on a very short window
(under ~620 px high) its bottom is cut off while sticky; on a phone the map
scrolls away with the page (not sticky); at 390 px the pinned side menu
overlays the content (same as the packing pages).
