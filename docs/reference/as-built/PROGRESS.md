# TravelBuddy – progress

Short log so a new session can pick up where the last one stopped.
Details of each page live in its README (see the table in README-ItemList.md).

## Current state (2026-11-22)

| Page | File | State |
|---|---|---|
| Packing list | `itemList.html` | done – one page for the team and for me: Vše / Moje filter (`#vse` / `#moje`), checkbox = my own check (only on items assigned to me), team status as ✓ badges on the avatars, assign popover |
| Itinerář | `itinerary.html` | done – read-only timeline card (left) + separate sticky map card (right): one route per day in the day's colour, click a route, pin, legend entry or timeline day to highlight that day (map clicks also scroll the timeline to it; multi-day pins cycle), `#placeId` deep link, side menu per day |
| (template) | `templare.html` | blank page template |

**Desktop (1200 px) is the priority** (user decision); 390 px must not break.
Playwright tests (outside the repo) pass at 1200 and 390 with no console
errors: packing list 43/43, itinerary 95/95.

## Decisions

- **Shared content card** – the dark card and its edge/fade under the docked
  title moved from `css/pages/packing-list.css` to
  `css/components/content-card.css` (`.tb-card`). Any page that wraps its
  content in `<section class="tb-card">` gets the shell's edge handling.
  The packing card is now `.pack-card.tb-card`.
- **Shared side-menu jump** – `js/utils/scroll-to-section.js`
  (`TravelBuddy.scrollToSection`) holds the "scroll below the docked title,
  compensate `scrollShift`, glow" logic for new pages.
- **One trip data file** – `js/data/trip-data.js` (trip, places, days) feeds
  the timeline and the map, so itinerary stops and map pins are the same
  places. Read-only, so there is no localStorage key for it.
- **No map library** – pages run from `file://` with no network, so the map
  is a hand-drawn schematic SVG. Places carry `x, y` in the range 0–100, not
  real coordinates.
- **Map merged into Itinerář** – there is no separate Mapa page any more.
  The map is a reusable component (`js/components/trip-map.js`,
  `css/components/trip-map.css`); the itinerary page puts it beside the
  timeline (sticky on wide windows, above the timeline on phones).
- **Day colours** – `--color-day-1…6` in `css/shell/tokens.css`; day *i* uses
  `((i % 6) + 1)`. They colour the timeline, the map routes and the legend.
  Pins are neutral (no more colour by place type). The active day (top of the
  scrolled timeline, or chosen in the side menu) has the full-strength route.
- **Map colours are tokens** – `--color-map-*` in `css/shell/tokens.css`.
- **People removed from the itinerary** – stops no longer show avatars or
  "N lidí"; the `people` field is gone from `trip-data.js`.
- **Itinerary layout** – from 1100px window width: timeline `.tb-card` +
  separate white map card (`.itin-map-card`, sticky), both placed right of the
  pinned side menu (`--itin-*` custom properties in css/pages/itinerary.css;
  page layout values, kept page-scoped on purpose). Map 456px wide at 1200px,
  wider on bigger screens. The docked-title card edge is overridden in
  itinerary.css to span only the timeline card. Below 1100px: stacked, map first.
- **Pin click = whole day** – selecting a place highlights the day (route, day
  pins in the day colour, timeline day + stop); places on several days cycle
  through them on repeated clicks.
- **Day highlight from anywhere** – route line (wide invisible hit stroke),
  pin and legend button highlight the day on the map AND scroll the timeline
  to it; clicking a day in the timeline (header button or empty area) or a
  side-menu jump highlights it on the map without extra scrolling.
- **Packing pages merged** – `myPackingList.html` is gone. One page,
  filter Vše / Moje. The checkbox is always my own check and is clickable
  ONLY on items assigned to me (user decision): unassigned items can't be
  checked by anyone and never count as packed – assign someone first; team status = ✓ badges on avatars, row muted when
  the whole team packed it; counters: team-packed in Vše, my checks in Moje.
  Checked items are never hidden (user request); in Moje an item leaves only
  when I unassign myself (after the popover closes).
- **Place name = button** – in the timeline it selects the pin on the map
  (it used to link to another page). `itinerary.html#<placeId>` still selects
  a place on load.

## Known issues / tech debt

- **Phones + pinned side menu**: every page uses
  `data-side-menu="pinned"`, so at 390 px the open side panel covers about
  half the content on load. This is existing shell behaviour. Possible fixes:
  don't pin below a breakpoint, or close the panel on outside tap on phones.
- `packing-list-view.js` `revealCategory()` still has its own copy of the
  scroll logic. Switch it to `TravelBuddy.scrollToSection` (verify the jumps
  stay identical).
- Map: central-Lisbon pins sit close together and the map has no zoom or pan.
  The selection and active day are not kept in the URL. On a phone the map is
  at the top and scrolls away (not sticky); the pinned side menu covers part
  of it on load.
- Itinerary: the sticky map card isn't scrollable, so on windows lower than
  ~620px its bottom is cut off.
- Map: route hit areas are narrow (~8px) where days share a path (Day 1 with
  Days 3/4, hotel–airport); overlapping legs resolve to the topmost route.
- Itinerář: the last day can't scroll up to the docked title (the page ends),
  but it lands fully visible.
- UI labels mix English (packing pages) and Czech (new pages).

## Next steps (suggestions)

1. Fix the phone side-menu behaviour (shell, careful – see README-ItemList §2–5).
2. Make the itinerary editable (add/move stops) with its own localStorage key.
3. Map: zoom to the active day's route; show a stop's time on its pin label.
4. Unify UI language (all Czech?).
