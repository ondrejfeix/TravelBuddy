# TravelBuddy – technical guide

> **Current code (rebuild, 2026-11-24).** Sections 2–8 below describe the FIRST
> prototype (deleted) and its lessons. The rebuilt Planner follows the same
> constraints (§1) with this structure – read this box first:
>
> | Layer | Files | What it gives pages |
> |---|---|---|
> | Pages | `<page>.html` (copied from `_page-template.html`), `js/pages/<page>.js`, `css/pages/<page>.css` | one file trio per page; page script last, ends with `TB.page(name, init)` |
> | Shell | `js/shell/shell.js`, `css/shell.css` | `TB.shell.trip(navId, render)` (sidebar + main, re-renders after every store change), `TB.shell.home(...)` (top bar + footer), `pageHead`, account menu (switch user, reset sample data, log out) |
> | UI kit | `js/ui/ui.js`, `js/ui/map.js`, `css/components.css` | avatar(s), bars, money, dialog / form / edit / confirm, toast with undo, popover, menu, copy; schematic SVG map with day routes and highlights |
> | Core | `js/config.js`, `js/core/tb.js`, `icons.js`, `model.js`, `backend-local.js`, `backend-supabase.js`, `store.js`, `session.js`, `perm.js`, `calc.js` | config (which backend), utilities (`TB.util`, `TB.page` waits for `TB.ready`), icons, ONE state object in `TB.store` (`update(fn, {trip, activity, undo})`, undo, live updates) saved through `TB.backend` – Supabase (real accounts, shared) or local (localStorage, sample data, `?as=<userId>`); `TB.model` maps the state to rows and diffs changes (see `docs/SUPABASE.md`); sign-in (`TB.session`), permissions (organiser / co-organiser / member), derived numbers (packing, balances, settle up, distances, trip state) |
> | Data | `js/data/seed.js`, `seed-packing.js` | the sample state (`TB.seed.state()`), templates, activity suggestions; the data model is documented in the header of `seed.js` (draft of PROJECT.md §8a) |
> | Tokens | `css/tokens.css` (= docs/design/tokens.css + layout tokens), `css/base.css` | all colours, type, radii, spacing |
>
> Every page re-renders its main area from the store after each change, keeping
> UI-only state (filters, open sections, selection) in page variables. The
> first prototype's scroll mechanics (docked title, header collapse, bottom
> lock) are NOT used any more – the new shell is a plain sidebar layout.
> "Today" is fixed at `TB.DEMO_TODAY` = 2026-05-24 so countdowns look the same.
>
> Tests: `tests/test_*.py` (Playwright, Python, Chrome) – run each with
> `python3 -I tests/test_<name>.py`; they open the pages from `file://`.

Everything a developer needs to rebuild the TravelBuddy prototype from scratch
using only `docs/`: constraints, architecture, conventions, the shell
mechanics (with the lessons that cost time), design tokens, the prototype data
model, the map component contract, testing and known debt.

- User-facing interaction rules (what a click does, filters, selection
  semantics, copy) are **not** repeated here: see [BEHAVIOUR.md](BEHAVIOUR.md).
- Product scope and the draft shared data model: [PROJECT.md](PROJECT.md) (§8, §8a, §8b).
- Design tokens for the rebuild: [design/tokens.css](design/tokens.css) (colours, fonts, radii, edges – see DESIGN.md). The first prototype's file [reference/design-tokens.css](reference/design-tokens.css) still holds the shell's layout sizes and timings.
  Sample data: `reference/sample-data/`. Test scripts: `reference/test-tools/`.
  Previous per-page docs: `reference/as-built/`.

---

## 1. Constraints and workflow rules

### Owner's constraints (non-negotiable)
1. **Plain HTML / CSS / JavaScript.** No frameworks, no build step, no npm
   dependencies in the app.
2. **Pages open directly from disk (`file://`).** Therefore **no ES modules**
   (browsers block `import`/`export` there). Every JS file is a classic
   `<script defer>` that registers itself on `window.TravelBuddy`. **Script
   order in the HTML matters** (section 2.3).
3. **Persistence = `localStorage` only**, always inside `try/catch` (it can be
   unavailable under `file://` or strict privacy settings; the app must still
   work, just without remembering). No backend; all data is mock data.
4. **Desktop and phone**, tested at **1200 px** and **390 px**. Desktop is the
   priority; 390 px must not break (no horizontal overflow, no console errors).
5. **No map library / no network**: the map is a hand-drawn schematic SVG.

### Decisions since the first brief
- UI language: **English**, including the sample data (translated in the
  rebuild); only real place names stay as they are. The prototype as built is partly Czech (labels such as "Vše",
  "Moje", "Itinerář", "Den 1"); the rebuild should be English throughout.
- A **demo landing page** to choose the signed-in user is wanted (not built;
  today `TravelBuddy.data.currentUserId` is a constant).
- **One shared data model** (still DRAFT) for the future phone app + backend
  (PROJECT.md §8a). The prototype is a **showcase with sample data**.

### Workflow rules
- The owner commits; never commit/push. Deliver a commit message: header
  `feat(scope): ...`, a short summary, then bullets grouped by area.
- Keep docs accurate when behaviour changes; keep `PROGRESS.md` current
  (state, decisions, tech debt, next steps).
- Comment-header every JS/CSS file: what it does, public API, which files it
  depends on. That habit made the shell understandable; keep it.

### Open consideration (not decided): `file://` + globals vs a tiny local server
| | Stay on `file://` + `window.TravelBuddy` | Tiny local server + ES modules |
|---|---|---|
| Pros | Zero setup: double-click an HTML file; matches the owner's workflow; nothing to install or explain | Real `import`/`export`, explicit dependencies (no fragile script order); easier to split pages; service worker / PWA testable; `fetch()` of JSON works; realistic for the later phone app |
| Cons | Hand-maintained script order in every HTML file; globals collide silently; no lazy loading; no `fetch`/service worker; grows painful with many pages | Needs a server step (`python -m http.server`, no npm needed but still a step); no longer "open the file"; owner must accept it |

The owner decides. If the server is accepted, the architecture below ports
1:1 (each `window.TravelBuddy.X = (() => {...})()` becomes a module export).

---

## 2. Architecture

### 2.1 App shell vs pages
Two layers, deliberately separate:

| Layer | Owns | Lives in |
|---|---|---|
| **App shell** | house icon / top bar, "TravelBuddy" headline, side panel, sticky page title, layering, scroll mechanics | `css/shell/`, `js/shell/` |
| **Page** | its controller, its views, its styles, its side-panel links | `js/pages/<id>/`, `css/pages/<id>.css` |
| **Components** | reusable UI (avatar, assign popover, trip map, content card) | `js/components/`, `css/components/` |
| **Data** | mock data, rules, store | `js/data/` |

An HTML file is almost empty: it lists CSS and scripts and names its page:
`<body data-page="packing-list" data-side-menu="pinned">` (+ a `<noscript>`).
`data-side-menu="pinned"` makes the side panel start open.

### 2.2 Page registry contract
```js
TravelBuddy.Pages.register('packing-list', {
    title: 'Packing list',                  // shown in the sticky title bar + document.title
    mount(view, shell) {                    // fill the page's empty content area
        // shell.scrollShift(targetY)       how far content will still move by itself
        // shell.setNavItems(items, onNavigate)  replace the side links later
        return {                            // optional
            navItems: [{ id, label, href }],   // side-panel links
            onNavigate(id) {}                  // a link was clicked (else it follows href)
        };
    }
});
```
- `app.js` (loaded **last**) reads `<body data-page>`, looks the page up
  (`console.error` if missing), renders the shell, starts the shell parts,
  calls `page.mount(shell.view, shellApi)`, then hands the returned
  `navItems` to the side menu.
- **No nav items -> the side zone is hidden** (`sideZone.hidden = items.length === 0`).
  `setNavItems([])` at any time hides the panel (used by the empty "Moje" state).
- Registering the same id twice only warns.
- `app.js` start order matters: top menu, side menu, **HeadlineFade before
  ContentPush** (on the same hover it collapses the header first, so ContentPush
  computes for the final layout), then page mount, then TitleCover, ContentPush.
- Site navigation (top bar links) is one array `SITE_PAGES` in
  `shell-template.js`; a new page that should appear there gets one line.

### 2.3 Namespace pattern and script load order
Every file is an IIFE that attaches to one global and never assumes more than
it has declared:
```js
window.TravelBuddy = window.TravelBuddy || {};
window.TravelBuddy.Thing = (() => {
    const { escapeHtml: esc } = window.TravelBuddy.dom;   // dependency read at load time
    ...
    return { init };
})();
```
Data lives in `TravelBuddy.data.*`. Because dependencies are destructured at
load time, **order is part of correctness**:

1. `js/utils/dom.js` (and `scroll-to-section.js` if the page jumps to sections)
2. shell: `page-registry`, `shell-template`, `bottom-lock`, `top-menu`,
   `side-menu`, `headline-fade`, `title-cover`, `content-push`
3. components the page uses (`avatar`, `assign-menu`, `trip-map`)
4. data (`packing-data`, `packing-completion`, `packing-store`, `users-data`, `trip-data`) –
   `packing-store` needs `packing-data` first
5. page files (view before controller)
6. **`js/shell/app.js` last**

CSS order: `tokens` -> `base` -> `top-menu` -> `side-menu` -> `page-title` ->
components -> page. Use `defer` on all scripts so DOM exists and order is kept.

### 2.4 Recommended folder layout for the rebuild
```
index.html (demo landing page – pick signed-in user)     itemList.html, itinerary.html, ...
css/shell/        tokens.css base.css top-menu.css side-menu.css page-title.css
css/components/   content-card.css avatar.css assign-menu.css trip-map.css
css/pages/        <page>.css            (scope shell overrides with body[data-page="<id>"])
js/utils/         dom.js scroll-to-section.js
js/shell/         app.js page-registry.js shell-template.js headline-fade.js title-cover.js
                  content-push.js bottom-lock.js side-menu.js top-menu.js
js/components/    avatar.js assign-menu.js trip-map.js
js/data/          *-data.js (mock) + completion rules + *-store.js (localStorage)
js/pages/<id>/    <id>-page.js (controller) + <id>-view.js (markup + interactions)
docs/             TECH.md BEHAVIOUR.md PROJECT.md PROGRESS.md reference/
tests/            Playwright scripts (tooling only, section 7)
```
Conventions that worked: file-top comment per file; CSS class prefixes per
area (`pack-`, `itin-`, `trip-map-`, `tb-`); page CSS scoped to the page; shared
look in components; all constants in tokens; `data-*` attributes (not text) as
hooks between JS and CSS; one click handler per container (event delegation)
where each control handles and stops its own click so one click never does two
things.

### 2.5 Adding a page
1. Copy the blank page module to `js/pages/<id>/<id>-page.js`; set id, `title`,
   `mount()` content and side links.
2. Optional `css/pages/<id>.css`. For the dark content card with the clean edge
   under the docked title wrap content in `<section class="tb-card">` and load
   `content-card.css` (the edge is automatic via `body:has(.tb-card)`). Give
   jump targets the same `scroll-margin-top` (section 3.6) and use
   `TravelBuddy.scrollToSection(el, { scrollShift: shell.scrollShift })`.
3. Copy the template HTML, set `data-page`, list the page's scripts/CSS
   (before `app.js`).
4. Add one line to `SITE_PAGES` if it belongs in the top bar.
Nothing else in the shell changes.

---

## 3. Shell mechanics and lessons

All of this lives in `js/shell/*.js` + `css/shell/*.css` and is reused by
every page. Each section: what, why, how, pitfalls.

### 3.1 Layers (z-index tokens)
content `1` < top menu `10` < side-trigger `11` < side menu `20` < popover `30`;
the sticky title bar is `2` inside the content layer.

### 3.2 House icon / top bar
Fixed white circle (`.menu-zone`, `position: fixed`, `--menu-size` 56 px,
16 px from the corner). An invisible hover area slightly larger than the circle
(`--menu-reach`) rolls it out into a bar (mid-window; full width on phones).
`focusin` opens it too (keyboard). Links animate in with staggered entrance
delay, but hover/press feedback is never delayed. On narrow screens the link
row scrolls sideways with faded edges; `top-menu.js` scrolls the current link
into view on the bar's `transitionend` (`propertyName === 'width'`).

### 3.3 Header collapse – `HeadlineFade`
- **What:** the "TravelBuddy" headline is hidden when the page is scrolled
  **or** the bar is open; it returns only when bar closed **and** `scrollY == 0`.
- **Why:** earlier versions faded it in place or moved it below the bar and it
  ended half-hidden behind the bar. Sending it off-screen means it can never
  collide.
- **How:** `.headline.is-hidden` = `translateY(-150%)` + `opacity:0` +
  `pointer-events:none` (0.3 s); `header.is-collapsed` sets
  `margin-top: -<header height>` (0.4 s) so title and content move up into the
  freed space. Return waits `--delay-headline-return` (0.2 s) so it never passes
  behind the closing bar. Height measured by `ResizeObserver` into
  `--header-height` (headline may wrap on phones). `header.is-ready` is added after
  the first frame so a page that loads already scrolled does not animate.
  Scroll handler is `passive` + rAF-throttled; bar open/close updates
  synchronously (not next frame) so ContentPush sees the final classes.
- **`scrollShift(targetY)` correction:** collapsing the header moves content
  mid-smooth-scroll, so any programmatic jump would land wrong.
  `pendingShift(y) = finalMargin - currentMargin` (final = `-header.offsetHeight`
  if the bar is open or `y > 0`, else 0). Jump helpers add it to the target;
  `scrollToSection` uses `scrollShift(1)` (the "scrolled" end state) and, if the
  resulting target is `<= 0`, just scrolls to `0`.

### 3.4 Sticky docking title
`.page-title-bar { position: sticky; top: 0; z-index: 2; background: page colour }`
with the same side padding as the header (clear of the house icon). At the top it
sits between headline and card; on scroll it docks where the headline was – its
`.page-title` row is `min-height: --menu-size`, so it lines up with the house
icon. Because the bar has the page background, content scrolls cleanly under it.
`--docked-title-height = --menu-offset + --menu-size + --title-gap` (84 px).

### 3.5 TitleCover and the card-edge pseudo-elements
- **Problem:** content scrolling under the docked title would be cut by a hard
  edge that slices the card and its rounded corners.
- **TitleCover (JS, measure only):** on scroll/resize (rAF) computes
  `covered = title.bottom - view.top`; sets `.is-covering` (`covered > 0`) and
  `--cover-progress` (0..1 over `--scroll-fade-distance`, 24 px) on the title
  bar. Both rects carry the same ContentPush transform, so it cancels out.
- **Look (CSS, `content-card.css`, applies to any page with `.tb-card`):**
  - `::after` – a **copied card edge** hanging under the title: same colour,
    1 px border, top radius, height `card-padding + 1px`. When covering starts
    it overlays the real edge pixel for pixel, so nothing jumps.
  - `::before` – a short gradient (card colour -> transparent) below it, height
    `--scroll-fade-distance`, `opacity: var(--cover-progress)`, so white
    sections melt into the card.
  - **Corner fill:** the title bar gets
    `box-shadow: 0 min(radius, padding+1px) 0 0 var(--color-page)` while covering,
    painting page colour behind the rounded corners so the square card body
    underneath does not show through. The shadow must be **no taller than the
    copied edge** or it cuts into the card sides.
  - Both pseudo-elements are `visibility: hidden` until `.is-covering`, and use
    `left/right = max(--card-inset, (100% - --content-max-width)/2)` – the same
    formula as `.tb-card`'s margin, so they match to the pixel.
- **Page-scoped override (two cards, Itinerary):** the edge must span only the
  timeline card, not the map card. Override per page, wide layout only:
```css
body[data-page="itinerary"] .page-title-bar::after,
body[data-page="itinerary"] .page-title-bar::before {
    left: var(--itin-x);
    right: calc(max(100% - var(--itin-x) - var(--itin-max), var(--itin-end))
                + var(--itin-gap) + var(--itin-map-w));
}
```
  Pitfall: every `%` here is relative to the page view width (same as the title
  bar's), so edge and card line up with or without a scrollbar. Build the card
  and the override from the **same custom properties**, never from measured px.

### 3.6 ContentPush – top bar opening pushes content
- **Why:** the open bar would cover the docked title/list.
- **How:** on bar open, `#mainContent` gets `--push` and class `pushed`
  (`transform: translateY(var(--push))`, 0.4 s). `push = max(0, barBottom -
  (contentScreenTop + titleTop))` – the title starts right below the bar.
  `clip-path: inset(<titleTop>px -100vmax -100vmax -100vmax)` hides content that
  had scrolled under the title (sides/bottom reach far so shadows are not cut).
  Closing slides back; the clip is removed after `--duration-slide`.
- **Why a transform:** real scroll position never changes, so the return is exact.
- **Pitfall:** at scroll 0 the header collapses at the same moment the bar
  opens; the push is computed for the **final** layout (`finalMargin -
  currentMargin`), which is why `HeadlineFade` must be initialised first. Result:
  title stays still (measured: 88 px in every animation frame). The scroll listener
  recalculates while open.

### 3.7 BottomLock + `overflow-anchor: none` – no drift on collapse
- **Problem:** collapsing something near the bottom shrinks the page below the
  current scroll position; the browser pulls everything down (visible jump), and
  scroll anchoring moves things by itself.
- **How:** `html { overflow-anchor: none; padding-bottom: var(--bottom-lock, 0px) }`.
  Before any collapse call `BottomLock.reserve(heightAboutToDisappear)`: it adds
  that height to `--bottom-lock` as an empty strip at the bottom, so shrinking
  happens bottom-up and content above stays still (measured drift 0 px). The
  strip is held `--duration-collapse + 150 ms` (safety against late frames), then
  `relax()` keeps only what the current scroll position needs (also on scroll).
- **Pitfall:** reserve **before** toggling the class, using the element's
  current height.

### 3.8 Accordion height animation
`grid-template-rows: 0fr <-> 1fr` with an inner `overflow:hidden` child; collapsed
content is `visibility: hidden` (not reachable by Tab); chevron rotates.
Category jump links open a collapsed category **instantly** first so the scroll
target is final.

### 3.9 `scroll-margin-top` built from tokens (jump targets)
A jumped-to section must land fully visible **below everything that covers the
list top**: the docked title + copied card edge + fade.
```css
.pack-category, .itin-day {
    scroll-margin-top: calc(var(--docked-title-height) + var(--card-padding)
                            + 1px + var(--scroll-fade-distance));
}  /* 84 + 24 + 1 + 24 = 133px desktop; 84 + 16 + 1 + 24 = 125px on phones */
```
The sticky map card uses the same value as its `top` (`--sticky-top`) so it never
slides under the docked title. `scrollToSection` reads the computed
`scrollMarginTop`, so JS needs no constants. Pitfall: if the target is at/above
the top after correction (first section, or last section on a short page), the
page simply scrolls to the top/bottom; "last day can't reach the top" is expected.
Add a short glow after the scroll ends: `scrollend` with a 700 ms fallback timer
(`replayClass`).

### 3.10 Side menu: hover strip and pinning
- Hover strip: invisible `position: fixed` element directly **below** the house
  icon (`--side-trigger-height` 250 px, z 11) so strip and panel never overlap
  the icon. Panel `fixed`, slides via `transform: translateX(...)` (hidden past
  the left edge incl. its shadow), shown by `:hover`, `:focus-within` or `.pinned`
  on `.side-zone` – opening is pure CSS.
- Pinning: a click on the panel's **empty** space toggles `.pinned`; clicks on
  `a, button` never toggle (and nav clicks `preventDefault` + `stopPropagation`).
  Clicks outside do nothing.
- **Pitfall:** when unpinning, `blur()` the focused link or `:focus-within` keeps
  the panel open.
- One delegated listener on the `<ul>` survives `setNavItems` re-rendering.

### 3.11 Re-mounting a view needs `destroy()`
The filter switch re-mounts the list into the same container. Listeners added to
the container or `document` pile up, so one click toggled twice. Fix: the view
registers all listeners with one `AbortController` (`{ signal }`) and exposes
`destroy: () => controller.abort()`; the controller calls `list?.destroy()` before
every `mount`. Page-level `window` listeners (`hashchange`, scroll) are **not**
removed in the prototype (section 8) – in the rebuild, give pages a lifecycle too.
Test: switch views repeatedly, then assert one click = one change.

### 3.12 SVG quirks
- SVG elements have **no `.hidden` property** and `[hidden]` is not honoured by
  default CSS: use `setAttribute('hidden','')`/`removeAttribute` and add
  `.trip-map-svg [hidden] { display: none }`. Setting `el.hidden = true` silently
  does nothing.
- `classList`, `dataset`, `aria-*` work; use attributes for everything else.
- **Hit areas / overlapping routes:** routes are `pointer-events: none`. Each day
  also has an invisible **wide stroke** polyline (`stroke: transparent;
  stroke-width: 1.8; pointer-events: stroke`) in a group **above the routes and
  below the pins**. Where legs overlap, the **topmost wins**, so the highlighted /
  active day's hit stroke is re-appended last (DOM order = z-order in SVG).
  Pins get an invisible larger circle (r 1.9 vs drawn 1.6) so close pins do not
  overlap. Hover thickens the visible line via a class, not the hit stroke.
- Reorder with `appendChild` (moves the node). Routes of the shown day last
  (on top); pins: dimmed < day pins < selected.
- `CSS.escape(id)` for ids in selectors.

### 3.13 Dates and escaping
- Parse `'YYYY-MM-DD'` **as local parts**: `const [y,m,d] = iso.split('-').map(Number);
  new Date(y, m-1, d)`. `new Date('2026-06-12')` is UTC and shows the wrong
  weekday west of Greenwich.
- **Escape all data into HTML** with `escapeHtml` (`& < > " '`) – names, notes,
  ids in attributes, labels. All markup is built with template strings, so this
  is the XSS rule. Prefer `data-*` ids and delegated listeners to inline handlers.

### 3.14 Popover that follows its button
`assign-menu`: anchored below the button (right edges aligned), above if more room
there; repositioned **every animation frame** while open so it stays attached
during scroll, header collapse and content push; `--viewport-edge` keeps it inside
the window; closes on outside click, Esc (focus returns to the button), second
click, or when the button scrolls out of view; clicks inside stop propagation and
the popover lives outside the list. Accent-insensitive search via
`normalize('NFD')` + stripping combining marks.

---

## 4. Design tokens

Approach: **every colour, size, radius, shadow, timing and z-index lives in
`css/shell/tokens.css`** (`:root`). Components and pages only reference tokens
(page-layout values may be page-scoped custom properties, e.g. `--itin-*`). JS
reads some via `cssPx('--x', fallback)` / `cssMs('--x', fallback)` (plain values
only, not `calc()` tokens): `--menu-offset`, `--scroll-fade-distance`,
`--popover-offset`, `--viewport-edge`, `--duration-slide`, `--duration-collapse`.
Changing a token changes behaviour too. Old full file: `reference/design-tokens.css`; the new look (colours, fonts, radii, edges) is in `design/tokens.css` and DESIGN.md and replaces the colour / radius / shadow values listed here.

| Group | Token = value |
|---|---|
| Layout | `--menu-size` 56px · `--menu-icon-size` 26px · `--menu-offset` 16px · `--menu-reach` 60px · `--side-width` 3×menu-size (168px) · `--side-trigger-height` 250px · `--below-icon` 2×offset+size · `--content-max-width` 720px · `--card-padding` 24px (16px ≤540px) · `--card-gap` 12px · `--card-inset` 0 (8px ≤540px) · `--viewport-edge` 8px |
| Title | `--title-size` 1.75rem · `--title-gap` 12px · `--docked-title-height` 84px (calc) · `--scroll-fade-distance` 24px · `--headline-size` clamp(1.75rem, 1rem+3vw, 2.5rem) |
| Popover | `--popover-width` 300px · `--popover-max-height` 360px · `--popover-offset` 6px |
| Colours | page `lightblue` · surface `white` · text `#1f2328` · muted `#6b7280` · soft `#4b5563` · inverse `white` · card `#24527a` · card-border `rgba(255,255,255,.15)` · pill `#e3eefb` / hover `#c7dcf6` · hover-tint `#f3f8fe` · divider `#edf0f3` · control-border `#8c959f` · accent `#2563eb` / strong `#1d4ed8` · `--color-highlight-rgb` 147,197,253 (jump glow) |
| Packing | `--color-packed` `#15803d` (✓ badge) · `--color-filter-track` `rgba(255,255,255,.15)` · `--color-filter-text` `rgba(255,255,255,.85)` · `--avatar-badge-size` 14px (avatar 26px) |
| Map | `--color-map-water` `#cfe3f5` · `-land` `#f3f1e6` · `-coast` `#8fb6d9` |
| Day colours | `--color-day-1…6`: `#1f5fd1` blue · `#d95f02` orange · `#1b8a3e` green · `#8a3fc7` purple · `#d6336c` pink · `#0b7f8c` teal. Day *i* (0-based) uses `((i % 6) + 1)`; distinct in hue **and** lightness (colour-blind safe), contrast on white |
| Radii | pill 999px · card 24px (20px ≤540px) · section 16px · row 10px · wrapped-pill 18px · control 6px · focus 4px |
| Shadows | floating `0 4px 14px rgba(0,0,0,.15)` · card `0 8px 24px rgba(0,0,0,.15)` · popover `0 12px 32px rgba(0,0,0,.18)` · `--focus-ring: 2px solid var(--color-accent)` |
| Motion | `--ease-standard` cubic-bezier(.4,0,.2,1) · slide 0.4s (bar, side menu, push, header collapse) · headline 0.3s · headline-return delay 0.2s · collapse 0.3s · short 0.25s · fade 0.2s · press 0.1s · flash 1.4s |
| Layers | content 1 · top-menu 10 · side-trigger 11 · side-menu 20 · popover 30 |
| Type | `--font-body: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif` |

Respect `prefers-reduced-motion` (content push transition off, flash shortened).

---

## 5. Prototype data model (as built)

Mock data in `js/data/*`, exposed as `TravelBuddy.data.*`. Replace a file (or the
global) with API data and the pages need no changes – that was the intent.
Copies of the sample files: `reference/sample-data/`.

### 5.1 Users (`users-data.js`)
```
users: [{ id: 'u-jakub', name, role: 'Admin'|'Traveler'|'Editor', color: '#0891b2', avatar? }]   // 10 people
currentUserId = 'u-jakub'        // signed-in user until there is a login / landing page
```
`avatar` (image URL) wins over initials-on-colour.

### 5.2 Packing (`packing-data.js`, `packing-completion.js`, `packing-store.js`)
```
packingCategories: [{ id, name, items: [{ id, name, description, assignees: [userId], completedBy: [userId] }] }]
```
Sample: **6 categories, 53 items**; 14 items start with assignees; a few are
partly/fully packed. Ids are slugs (`passport`, `documents-money`) and unique.
(Sample text is Czech in the reference files; translate it to English in the rebuild.)

**Completion rules – single source of truth** (`PackingCompletion`; every view
calls it, nothing re-implements it):
| Situation | status | counts as packed |
|---|---|---|
| assignees, **all** in `completedBy` | `full` | yes |
| assignees, some | `partial` | no |
| assignees, none | `none` | no |
| nobody assigned | `none` (total 0) | no; nobody can check it, stale checks ignored |

API: `status(item) -> {state, done, total, doneBy}`, `isPacked`, `canToggle(item,
userId)` (only if assigned), `isCheckedBy`, `toggle(item, userId)` (false if not
allowed), `afterAssignmentChange(item)` (drop checks of people no longer
assigned; no assignees -> `[]`).

**Store (`PackingStore`):** `categories` (live objects the views mutate), `save()`,
`reset()`. Starts from mock data and overlays the saved state on load.

### 5.3 localStorage
- Key **`travelbuddy.packing.v2`**; value `{ [itemId]: { completedBy: [..], assignees: [..] } }`
  (only the two mutable fields, per item).
- Versioning = the key suffix. v1 (single `checked` flag) is **ignored**, not
  migrated; any breaking change bumps the suffix and the app falls back to the sample data
  (matches PROJECT.md §8a "a version change resets to the sample data").
- Always wrapped; read returns `{}` on any failure, write swallows errors:
```js
function read() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* not saved */ } }
```
- Validate on load (`Array.isArray`), tolerate missing fields. Reset from the
  console: `TravelBuddy.PackingStore.reset()` then reload. The trip is read-only
  and has no key.

### 5.4 Trip (`trip-data.js`)
```
trip:   { id, name, dateFrom, dateTo }                       // 'YYYY-MM-DD'
places: [{ id, name, type: 'stay'|'sight'|'food'|'transport'|'nature', area, x, y, note? }]
days:   [{ id, date, title, stops: [{ id, time: 'HH:MM', placeId, title, note? }] }]
```
- `x, y` are **0–100 schematic coordinates** (percent of map width/height, 0,0 =
  top-left), not geography; the map draws y scaled to its 80-unit height.
- Sample: 1 trip (Lisbon + Sintra + Cascais, 12–15 Jun 2026), **14 places, 4 days,
  18 stops**. A place may appear on several days (hotel: days 1/3/4; airport: 1/4)
  and is **one pin**. Stop and pin are the same place via `placeId`.
- `type` is stored but pins are neutral (colour by type was dropped); people were
  removed from stops.

### 5.5 Toward the shared DRAFT model
The rebuild should move toward PROJECT.md §8a (**draft, expected to change**):
every record carries `tripId`, a stable `id`, `createdBy/createdAt/updatedBy/updatedAt`;
entities trip, member (role + status), category, item (shared/personal, assignees,
checks per person), day, stop, place, expense, journal entry, photo, comment,
activity event, plan change; changes as small named operations (offline sync,
§8b), not whole-document overwrites. Keep the data layer isolated (`js/data/`) so
it can be ported; keep `completedBy`/`assignees` as id arrays (they map to
per-person checks). Record any model change with its date in PROJECT.md.

---

## 6. Map component contract (reference design)

`js/components/trip-map.js`, `css/components/trip-map.css` (prefix `trip-map-`).
A schematic SVG: no tiles, no network.

```js
const map = TravelBuddy.TripMap.create(container, {
    places, days,
    onSelect(placeId | null),   // USER clicked/pressed a pin (map does NOT select itself),
                                // or cleared (empty-map click / Escape: map already cleared)
    onSelectDay(dayId)          // USER clicked a route or a legend button (map does NOT highlight)
});
map.select(placeId | null, dayId?)  // pin + highlighted day; null + dayId = day only
map.clear()                         // = select(null)
map.setActiveDay(dayId)             // scroll-tracked day; a highlighted day wins
map.preview(placeId | null)         // temporary hover/focus emphasis of a pin
map.selected / map.selectedDay      // ids or null
TravelBuddy.TripMap.dayColorVar(i)  // "var(--color-day-N)"
```
**Pattern: the map reports intent, the page decides.** The page owns the
selection/day logic and calls `select()`, so map, timeline and legend can never
disagree. `select`/`setActiveDay` never call the callbacks (no loops).

- **viewBox** `0 0 100 80`; `MAP_W=100`, `MAP_H=80`; a place at (x, y) is drawn at
  `(x, y * 80/100)`. Land = full rect; water = path `COAST_PATH` (Atlantic W and S,
  Tagus estuary) – new places must sit on land (above/right of the coast line).
  Labels "Atlantik", "řeka Tejo" are static text.
- **Layers in DOM order** (z-order): land, water, water labels, routes, route hit
  strokes, pins, selected-pin label (re-appended last so it is above the pins).
- **Routes:** one polyline per day, stops in order, consecutive repeats of the same
  place skipped, `< 2` points = no line. Colour = `--day-color` (inline style).
  Shown day (highlighted, else active): stroke 0.95, opacity 1, on top; others
  0.7 wide, opacity 0.3; with a highlighted day the others dim further
  (`.trip-map.has-focus`: others opacity 0.12, the highlighted one stroke 1.15).
  Hover: `.is-hover`.
- **Pins:** neutral dark circle, white outline, r 1.6 (hit r 1.9), `role="button"`,
  `tabindex="0"`, `aria-pressed`, `aria-label`. Highlighted day: pins of that day
  `.is-day` (day colour via `--focus-color`), the rest `.is-dim`, selected
  `.is-selected` (largest, dark ring, name label above — below if `y <= 8`;
  `text-anchor` end when `x > 50`).
- **Legend:** `<ul>` of buttons (`aria-pressed`), the keyboard path for days
  (routes are not focusable). **Info line:** `aria-live="polite"` text for
  selection (place · area · day with "(n/m)" for multi-day places, or day · stop
  count; English plural: 1 stop / N stops).
- Events: one delegated `click` on the container (pin / route-hit / legend /
  empty map), `keydown` Enter/Space on pins, document `keydown` Escape.
- Page-side contract (Itinerary): day sections have `data-day`, stops
  `data-place`; the page calls `map.setActiveDay` from a rAF-throttled scroll
  listener with a lock (`lockedUntil`) that ignores scroll events during
  programmatic jumps.

---

## 7. Testing

No test framework in the app (dependency-free). Tooling is Python +
**Playwright + Chromium** run against the files directly. Scripts used so far live
outside the repo; copies in `reference/test-tools/` (`shots.py`,
`packmerge_test.py`, `itin_test.py`). **In the rebuild, keep them in a `tests/`
folder inside the repo** (tooling only; paths hard-coded to `/home/claude/...` in
the old scripts must become relative to the repo).

### Approach
- Launch Chromium with `--allow-file-access-from-files` and open pages through
  `Path(...).as_uri()` (`file://`) – the same way the owner uses them. The old
  scripts used `executable_path='/usr/bin/google-chrome'`.
- Two viewports for everything: **1200 x 800** (priority; itinerary also 1400) and
  **390 x 844**, `device_scale_factor=1`.
- Capture errors: `page.on('console', m.type == 'error')` and `page.on('pageerror')`;
  every script ends by asserting **zero console errors**.
- Fresh state per scenario: new context, `localStorage.clear()`, reload.
- Tiny harness: `check(name, cond, extra)` prints PASS/FAIL and counts; exit non-zero
  on failure. Last full runs: packing list 43/43, itinerary 95/95.
- Drive via real clicks/keys where behaviour matters (hover the house icon, Esc,
  Enter/Space, `mouse.move`), `evaluate` for assertions on DOM, `getBoundingClientRect`,
  computed style (`opacity`, `scrollMarginTop`) and the store
  (`TravelBuddy.PackingStore.categories`, `localStorage`).
- Wait for smooth scrolls/animations (`wait_for_timeout` 500–1200 ms) before measuring.

### What to check
- **Shell:** headline exit and return; title docks aligned with the house icon;
  push below the open bar (title Y constant across frames); side menu hover, pin,
  unpin (focus not left behind); top bar links and current-page highlight.
- **Jumps:** first/middle/last section, open and collapsed, land fully visible below
  the docked title (`rect.top >= scrollMarginTop`); collapsing while scrolled
  causes **0 px drift**.
- **Layout:** no horizontal overflow (`scrollWidth <= innerWidth`) at both widths;
  cards do not overlap each other or the pinned side menu; docked-edge pseudo-elements
  span exactly the intended card; sticky map card stays inside the viewport.
- **Data/state:** counters equal the completion rules; checkbox enabled iff assigned
  to me; saved state in `localStorage` after changes and after reload; repeated
  filter switches never duplicate handlers.
- **Interaction rules:** see BEHAVIOUR.md; every rule there should have a check.
- **Console:** zero errors; deliberately allow only `console.log` of app actions.
- Screenshots (`shots.py`): each page at 1200 and 390, scrolled 0 / 300 / 900,
  for visual review (not stored in the docs).

### Pixel-diff for refactors
Behaviour-preserving refactors (moving CSS into `content-card.css`, switching to a
shared scroll helper) are verified by taking screenshots **before and after** at
both widths and scroll positions (including mid-collapse states and an open top
bar) and diffing them (Pillow `ImageChops.difference(...).getbbox() is None`, or a
pixel count/threshold). Anything non-empty is inspected. Measure numerically too
(drift, title Y per frame, bounding boxes) because a 1 px shift is easy to miss
visually. Note: `cross.py`, `shot2.py`, `test_map.py` in the tools folder target
the removed `map.html`; do not carry them over.

---

## 8. Known limitations and tech debt carried over

**Shell / phone**
- Every page uses `data-side-menu="pinned"`, so at 390 px the open panel covers
  about half the content on load. The panel opens on hover, which touch screens lack
  (reachable only while pinned). Ideas: do not pin below a breakpoint; close on outside tap.
- The page title and top bar are tuned at 1200 px; phone is "must not break".

**Code**
- `revealCategory()` in `packing-list-view.js` duplicates the logic of
  `TravelBuddy.scrollToSection`; unify (verify jumps stay pixel-identical).
- Page-level `window`/`document` listeners (`hashchange`, scroll, map's document
  Escape handler) are never removed; there is no page `destroy()`. Add a lifecycle
  (AbortController per page) in the rebuild, especially if pages ever swap in place.
- Filter uses `history.replaceState`; "back" does not step through filters.
- The "+N" avatar bubble cannot show individual ✓ badges (title/aria lists everyone).
- UI language was mixed (English / Czech UI, Czech data). Rebuild: all English, data translated.
- The page title (`Itinerář`) and `SITE_PAGES` labels are hard-coded strings.

**Map / itinerary**
- No zoom/pan; central-Lisbon pins sit close together; routes sharing legs have
  narrow (~8 px) hit areas, resolved by "topmost wins".
- Selection and active day are not in the URL (only `#<placeId>` deep link on load).
- The sticky map card is not scrollable: on windows lower than ~620 px its bottom is
  cut off while sticky; on phones it scrolls away.
- The last day cannot scroll up to the docked title (page ends) but lands visible.
- Hand-made coast path: new places must be placed on land by eye.

**Data**
- Mock only; `localStorage` is per browser/device; nothing is shared. Itinerary is
  read-only (no key). A multi-device/PWA version needs a backend and http(s)
  (PROJECT.md §8, §8b); photos need IndexedDB.
- Data model is the prototype's, not the shared DRAFT (no `tripId`, audit fields).
