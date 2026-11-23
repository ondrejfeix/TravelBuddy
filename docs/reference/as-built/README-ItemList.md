# TravelBuddy – "Packing list" page (`itemList.html`)

A vanilla HTML / CSS / JavaScript prototype (no frameworks, no build step).
Open `itemList.html` directly in a browser.

Pages (switch between them in the top bar):

| Page | File | Documentation |
|---|---|---|
| **Packing list** | `itemList.html` | this document |
| Itinerář (plan + map) | `itinerary.html` | [README-Itinerary.md](README-Itinerary.md) |

"Packing list" is **one list with two views**, switched by the filter at the
top of the card:

- **Vše** (default): every item of the team, who is assigned to it and how far
  the packing is (shown on the avatars).
- **Moje**: only the items assigned to the signed-in user.

In both views the checkbox is the signed-in user's **own** check. The URL
hash keeps the view (`itemList.html#moje`).

This document describes **what is on the page, how each part works, and how
the code is organised** – including the shared app shell, which every page
uses.

---

## Contents

1. [Overview](#1-overview)
2. [Global app shell & top header](#2-global-app-shell--top-header)
3. [Sticky page title ("Packing list")](#3-sticky-page-title-packing-list)
4. [Left side panel (dynamic navigation)](#4-left-side-panel-dynamic-navigation)
5. [Main content card & categories](#5-main-content-card--categories)
6. [Interactive item rows](#6-interactive-item-rows)
7. [User assignment popover](#7-user-assignment-popover)
8. [Data, state & the signed-in user](#8-data-state--the-signed-in-user)
9. [Modular file architecture](#9-modular-file-architecture)
10. [Adding a new page](#10-adding-a-new-page)
11. [Design tokens](#11-design-tokens)
12. [Testing & known limitations](#12-testing--known-limitations)

---

## 1. Overview

The page is split into two layers:

| Layer | What it is | Where it lives |
|---|---|---|
| **App shell** | Everything every page shares: house icon / top bar, "TravelBuddy" headline, side panel, sticky page-title slot, layering and scroll mechanics | `css/shell/`, `js/shell/` |
| **Page** | What only this page has: its controller, the list view, its styles and the side-panel links | `js/pages/packing-list/`, `css/pages/packing-list.css` |
| **Data** | Items, people, completion rules, saved state | `js/data/` |

Reusable UI pieces used by pages (avatars, the assignment popover) are
**components** in `css/components/` and `js/components/`.

`itemList.html` itself is almost empty: it only lists the CSS / JS files and
says which page to show (`<body data-page="packing-list">`). The shell renders
the shared layout and mounts the page into it.

---

## 2. Global app shell & top header

### House icon → top bar
- A white circle with a house icon sits fixed in the top-left corner
  (`.menu-zone`, `position: fixed`), so it is always reachable while scrolling.
- Moving the mouse near it (an invisible hover area a little larger than the
  circle) rolls it out into a bar to the middle of the window (full width on
  narrow screens). Keyboard focus opens it the same way.

### Site navigation in the top bar
- The bar holds the app's page links, in this order: **Packing list**
  (`itemList.html`) and **Itinerář** (`itinerary.html`). They slide in one after another.
- The current page's link is highlighted (accent colour, `aria-current="page"`),
  based on `<body data-page>`.
- Hover changes the colour at once and a press shrinks the pill slightly; only
  the entrance animation is delayed, never this feedback.
- On narrow screens the links don't all fit: they get a little tighter and the
  row scrolls sideways (swipe) with soft faded edges. When the bar has
  finished opening, `js/shell/top-menu.js` scrolls the current page's link
  into view.
- The links are defined once in `js/shell/shell-template.js` (`SITE_PAGES`);
  a new page that should appear there gets one line.

### "TravelBuddy" headline – why it leaves upwards
The headline sits in the normal page flow under the icon row. It is hidden
whenever **the page is scrolled _or_ the top bar is open**, and only comes
back when the bar is closed **and** the page is at the very top.

Hiding does two things at once (`js/shell/headline-fade.js`,
`css/shell/top-menu.css`):

1. the headline slides **up beyond the top edge of the window** while fading
   out (`translateY(-150%)`, `opacity: 0`, `pointer-events: none`, 0.3 s);
2. the whole header collapses (`margin-top: -<its height>`, 0.4 s), so the
   page title and content move up into the freed space without a gap.

Earlier versions faded the headline in place or moved it below the bar, and
it ended up half hidden behind the rolled-out bar. Sending it off-screen
means it can never collide with the bar. When it comes back it waits 0.2 s
(`--delay-headline-return`) until the closing bar has rolled in, so it never
passes behind it on the way down.

The header's height is measured continuously (`ResizeObserver`), so this also
works when the headline wraps on a narrow screen. A page that loads already
scrolled starts with the headline hidden, without animating.

### Layering (z-index)
All layers are tokens in `css/shell/tokens.css`:

| Layer | Token | Value |
|---|---|---|
| Page content (`#mainContent`) | `--z-content` | 1 |
| House icon / top bar | `--z-top-menu` | 10 |
| Side-panel hover strip | `--z-side-trigger` | 11 |
| Side panel | `--z-side-menu` | 20 |
| Assignment popover | `--z-popover` | 30 |

---

## 3. Sticky page title ("Packing list")

The page title is a shell element (`.page-title-bar`); its text comes from
the active page (`title: 'Packing list'`).

### Docking
- At the top of the page it sits between the headline and the blue card.
- It is `position: sticky; top: 0`. As you scroll, it moves up and docks
  **exactly where the headline was**: its title row lines up with the house
  icon (both are `--menu-size` tall, 16 px from the top).
- The bar has the page's background colour, so the list scrolls cleanly
  **underneath** it.

### Pushing the list down when the top bar opens
`js/shell/content-push.js`:
- When the bar opens while the title is docked, the whole content layer
  (title + list) slides down so the title starts right below the bar
  (`transform: translateY(--push)`). The list moves with it, keeping the
  usual spacing.
- Everything that had scrolled under the title is clipped away
  (`clip-path: inset(...)`), so nothing shows between the bar and the title.
- Closing the bar slides everything back. It is a transform, so the real
  scroll position never changes and the return is exact.
- At the very top of the page the header collapses at the same moment the
  bar opens. The push is calculated for the **final** layout, so the title
  stays perfectly still (measured: 88 px in every animation frame) while the
  headline leaves.

---

## 4. Left side panel (dynamic navigation)

### Opening
- An invisible hover strip runs down from just under the house icon. Hovering
  it slides the panel in from the left. The strip and the panel always start
  **below** the icon, so they never overlap it.
- `<body data-side-menu="pinned">` makes it start open (as on this page).

### Dynamic links
- The shell renders an empty list; the **active page** provides the links.
  The packing list returns one link per category (`navItems`), built from the
  data – add a category to the data and it appears in the panel.

### Scrolling to a category
- Clicking a link opens the category if it was collapsed (instantly, so the
  scroll target is final), smoothly scrolls to it, moves keyboard focus to
  its header, and makes it glow briefly once the scrolling has stopped.
- The category lands **fully visible below everything that covers the top of
  the list**: the docked title, the copied card edge and the fade (see §5).
  This is `scroll-margin-top` on `.pack-category`, built from tokens:
  `--docked-title-height + --card-padding + 1px + --scroll-fade-distance`
  (133 px desktop, 125 px on phones).
- The header collapses as soon as the page scrolls, which would move the
  target mid-scroll. The page asks the shell how far the content will still
  shift (`scrollShift`) and aims for the final position. If the target would
  be at or above the very top (the first category), it simply scrolls to the
  top.

### Toggle rules
| Click | Effect |
|---|---|
| A category link | Only navigates. Never opens/closes the panel (`stopPropagation`, and the panel's handler ignores links and buttons). |
| Empty space inside the panel | Toggles **pinned**: first click keeps it open after the mouse leaves, next click unpins it. |
| Anywhere outside the panel | No change. |

When unpinning, focus is removed from a previously clicked link, otherwise
`:focus-within` would keep the panel visible.

---

## 5. Main content card & categories

### Card
A dark-blue rounded card (`.pack-card.tb-card`) holds six categories (e.g.
"Doklady a finance", "Elektronika a technika", …), each a white rounded block.

### Accordion
- Clicking a category header collapses or expands all its items, with a
  smooth height animation (`grid-template-rows: 0fr ↔ 1fr`) and a rotating
  chevron. Each header shows how many of its items are **fully packed**, e.g.
  **"2 / 9 packed"** (see §6).
- Collapsed content is `visibility: hidden`, so hidden items can't be reached
  with Tab.

### No jumping when things collapse
- `overflow-anchor: none` stops the browser from moving the scroll position
  by itself.
- Before anything collapses, `js/shell/bottom-lock.js` reserves the height
  that is about to disappear as an empty strip at the very bottom of the
  page. The page therefore never becomes shorter than the current scroll
  position, and collapsing always happens from the bottom up – the content
  above stays still (measured drift: 0 px). The strip is released when no
  longer needed.

### Edge preservation under the docked title (no sharp cuts)
When the list scrolls under the docked title, a hard cut would slice the card
and its rounded corners. Instead (`css/pages/packing-list.css`, driven by
`js/shell/title-cover.js`):

- **`::after` – copied card edge:** a copy of the card's top edge (same
  colour, 1 px border, rounded corners, top padding) hangs under the title.
  At the moment the list starts sliding under, it covers the real edge pixel
  for pixel, so nothing jumps; from then on the visible top of the list keeps
  the card's shape.
- **`::before` – fade:** below it, a short gradient in the card's colour lets
  the white category blocks melt into the card. It grows in over the first
  24 px (`--cover-progress` 0 → 1).
- **Corner fill:** behind the rounded corners the page colour is painted
  (`box-shadow` on the title bar), so the square card body underneath never
  shows through the corners.

The shell only **measures** how far content is under the title
(`.is-covering`, `--cover-progress`); what it looks like is defined once in
`css/components/content-card.css` for any page whose content sits in a
`.tb-card` (the packing lists, Itinerář).

---

## 6. Filter, item rows & packing status

### Filter "Vše / Moje"
A small segmented control at the top of the card (two buttons in a
`role="group"`, the current one has `aria-pressed="true"`, both reachable
with Tab / Enter / Space).

| View | Items | Category counter "x / y packed" | Side menu |
|---|---|---|---|
| **Vše** (default) | all 53 | items packed by the whole team / all items of the category | all categories |
| **Moje** | those whose `assignees` contain the signed-in user | items I checked / my items | only categories with my items |

- A caption next to the control says what is shown ("The whole team" /
  avatar + "Assigned to Jakub Dvořák").
- **The filter is in the URL hash**: `#moje` = Moje, `#vse` or no hash = Vše.
  Clicking a button updates the hash (`history.replaceState`, no history
  entries); editing the hash by hand (`hashchange`) switches too; a reload
  keeps the view.
- Switching re-mounts the list into the same container, scrolls to the top
  and refreshes the side menu (`shell.setNavItems`). Categories you had
  collapsed stay collapsed (`closedCategories` / `closedCategoryIds()`).
- **Checked items are never hidden.** There is no "unpacked only" filter and
  ticking an item off never removes it. In Vše nothing ever disappears; in
  Moje an item leaves only when you unassign yourself (see §7).
- If nothing is assigned to you, Moje shows an empty state ("Nothing is
  assigned to you yet. Switch to "Vše" and assign yourself to items.") and
  the side panel is hidden. The filter stays available.

### Row
Each row: **my checkbox · item name · Assign button** (or avatars), on one
line.

### My checkbox
The checkbox is **always the signed-in user's own check** (✓ = I packed it),
in both views.

- **Clickable only on items assigned to me** (`PackingCompletion.canToggle`).
  A click adds / removes only my id in `item.completedBy`.
- **Disabled** (dimmed, `cursor: not-allowed`) on every other item; its
  tooltip / `aria-label` says why: "Assigned to Tereza Svobodová - only they
  can check it off. Team: …", or for an item nobody is assigned to "Nobody is
  assigned - assign yourself to check it off." (Assign yourself with the
  Assign button, then the box becomes clickable.)
- The tooltip always also gives the team's progress, e.g. "You have not
  packed this yet. Team: Packed by Tereza Svobodová - 1 of 2 assigned."
- It never shows a partial state (no dash). The box is a real
  `<input type="checkbox">`; clicking it does not open the row.

### Team status on the avatars
Each item keeps `completedBy` – the people who checked it off. The rules are
in one place, `js/data/packing-completion.js`:

| Item | Status | Counts as packed |
|---|---|---|
| People assigned, **all** of them checked it off | packed | yes |
| People assigned, **some** checked it off | partial | no |
| People assigned, nobody checked it off | not packed | no |
| Nobody assigned | not packed (can't be checked off) | no |

- On the assign button's avatar stack, everyone who has checked the item
  carries a small green **✓ badge**. The "+N" bubble (more than three
  people) cannot show badges; the full information is in the button's
  `title` and `aria-label`: "Assigned: Tereza Svobodová - packed, Jakub
  Dvořák. Change assignment".
- When the whole team has packed an item, its name is muted a little
  (`.pack-item.is-packed`). Nothing is hidden or collapsed.
- An item nobody is assigned to can't be checked off by anyone and never
  counts as packed; checks on such items from older saved state are ignored.
- Assignments change the status (see §7): adding a person to a packed item
  makes it partial again; removing a person drops their check; an item that
  loses its last assignee starts unpacked.
- Checking a box updates the avatar badges, the counter and the muted state at
  once and saves.

### Other interactions
| Interaction | Result |
|---|---|
| Click the name or empty row space | Opens / closes the item's description drawer underneath (animated, aligned under the item name). |
| Click Assign / the avatars | Opens the assignment popover (§7). The row does not open. |

Each control handles its own click and stops it, so one click never triggers
two things.

---

## 7. User assignment popover

`js/components/assign-menu.js`, `css/components/assign-menu.css`

### Opening
Clicking **Assign** opens a popover anchored under the button (right edges
aligned), or above it when there is more room above. It follows its button
every animation frame, so it stays attached while the page moves (scrolling,
header collapsing, content push). Only one popover is open at a time.

### Inside
- **Search** at the top (stays put while the list scrolls) filters people by
  name as you type, ignoring accents (`dvorak` finds `Dvořák`). "No one
  found" when nothing matches.
- **Scrollable list** with smooth scrolling; reaching its end does not scroll
  the page.
- **Row layout:** check circle · full name with the role underneath (Admin /
  Traveler / Editor) · round avatar on the right.

### Assigning
- One click anywhere on a row toggles that person: unassigned → assigned,
  assigned → unassigned. Several people can be assigned.
- **Assigned people are pinned to the top** when the popover opens and when
  the search changes. While it is open, rows do not re-sort on click, so a row
  never jumps away from under the mouse.
- Every change updates the data model (`item.assignees` – array of user ids),
  updates the item's packing status (§6), is saved (§8), redraws the item's
  button and logs, e.g.
  `Assignment updated: Petr Veselý assigned to "Občanský průkaz" (id-card). Now assigned: [Eliška Černá, Petr Veselý]`

### Avatar stack
- Once someone is assigned, the Assign button shows their avatars instead of
  the text: overlapping circles, up to three, then a "+N" bubble. People who
  have packed the item carry a ✓ badge (§6); its accessible label lists the
  names and who packed.
- Clicking the avatars reopens the popover. Unassigning everyone brings the
  **Assign** button back.
- Avatars (`js/components/avatar.js`) are the person's initials on their
  colour, or a photo when a user has an `avatar` image URL.

### Unassigning myself in "Moje"
Unassigning yourself takes the item off the Moje view – but only when the
popover **closes**, not on the click, so a mis-click can be undone (assign
yourself back before closing and the item stays). When it closes:

1. the item collapses away (animated; the page below does not jump – its
   height is held by BottomLock);
2. my check on it is dropped (I am no longer assigned);
3. if it was the last item of its category, the category collapses away too
   and **disappears from the side menu** (`onCategoriesChange`);
4. the category counter updates; with nothing left, the empty state appears.

Assigning other people (or removing them) keeps the item in place. In Vše
nothing is ever removed.

### Closing & propagation
- Closes on a click outside, on **Esc** (focus returns to the button), on a
  second click on the button, or when the button scrolls out of view.
- Clicks inside the popover stop propagation and the popover lives outside
  the list, so it can never toggle an item's drawer.

---

## 8. Data, state & the signed-in user

| File | What it holds |
|---|---|
| `js/data/packing-data.js` | the starting data: 6 categories, 53 items; 14 items start with people assigned and a few are already partly / fully packed |
| `js/data/users-data.js` | the 10 people who can be assigned, and the signed-in user (`currentUserId`, currently Jakub Dvořák) |
| `js/data/packing-completion.js` | when an item counts as packed (§6) |
| `js/data/packing-store.js` | the live state: applies what was changed in this browser (`completedBy`, `assignees`, saved in `localStorage` under `travelbuddy.packing.v2`) on top of the starting data, and saves every change |

There is no login in the prototype; the signed-in user is
`TravelBuddy.data.currentUserId` (`'u-jakub'`). Change it to any user id in
`users-data.js` to see the page as someone else. Changes survive a reload.
To start over, run `TravelBuddy.PackingStore.reset()` in the browser console
and reload.

---

## 9. Modular file architecture

```
itemList.html                    packing-list page (data-page="packing-list")
itinerary.html                   "Itinerář" page: timeline + map (data-page="itinerary")
templare.html                    template / blank page (data-page="blank")
README-ItemList.md               this document
README-Itinerary.md              the "Itinerář" page (plan and map)
OVERVIEW.md                      product overview for people outside the project
PROJECT.md                       project description: scope, features, roadmap
PROGRESS.md                      decisions, current state, next steps

css/
  shell/                         shared by every page
    tokens.css                   colours, sizes, radii, shadows, timings, z-index
    base.css                     reset, page layout, content layer (push)
    top-menu.css                 house icon / top bar, headline exit
    side-menu.css                side panel
    page-title.css               sticky page title
  components/
    content-card.css             dark content card (.tb-card) + its edge under
                                 the docked title (every content page)
    avatar.css                   avatar + avatar stack
    assign-menu.css              assignment popover
    trip-map.css                 schematic trip map (Itinerář)
  pages/
    packing-list.css             filter, categories, rows, checkbox, avatar badges
    itinerary.css                "Itinerář" (timeline + page layout)
    blank.css                    template page

js/
  utils/dom.js                   escapeHtml, cssPx / cssMs (read tokens), replayClass
  utils/scroll-to-section.js     side-menu jump: scroll a section below the docked
                                 title (TravelBuddy.scrollToSection)
  shell/                         shared by every page
    page-registry.js             TravelBuddy.Pages.register / get
    shell-template.js            renders header, top bar, side panel, title, view
    top-menu.js                  keeps the current page's link in view (narrow screens)
    side-menu.js                 pin toggle + page links
    headline-fade.js             headline exit + header collapse
    title-cover.js               measures content under the docked title
    content-push.js              slides content below the open top bar
    bottom-lock.js               keeps the top still while things collapse
    app.js                       bootstrap: finds the page, wires everything
  components/
    avatar.js                    round profile picture
    assign-menu.js               assignment popover
    trip-map.js                  schematic trip map with a route per day (Itinerář)
  data/
    packing-data.js              categories + items (mock)
    users-data.js                assignable people + signed-in user (mock)
    packing-completion.js        when an item counts as packed
    packing-store.js             live state, saved in localStorage
    trip-data.js                 trip, places, day-by-day plan (mock, read-only;
                                 Itinerář)
  pages/
    packing-list/
      packing-list-page.js       this page's controller: title, filter (Vše / Moje,
                                 URL hash), side links, wiring
      packing-list-view.js       list markup + interactions (my checkbox, avatar
                                 badges, counters, removal)
    itinerary/                   "Itinerář" with the map (see README-Itinerary.md)
    blank/
      blank-page.js              starting point for a new page
```

### How a page is started (`js/shell/app.js`)
1. reads `<body data-page>` and looks the page up in `TravelBuddy.Pages`;
2. renders the shell (`Shell.render`) with the page's title;
3. starts the shell parts (side menu, headline, title cover, content push);
4. calls `page.mount(view, shell)`; the page fills its view and returns its
   side-panel links (`navItems`) and a click handler (`onNavigate`).

### Why plain `<script defer>` and not ES modules
Browsers block `import` / `export` for pages opened directly from disk
(`file://`). Each file instead adds itself to one global object,
`window.TravelBuddy`, and the files load in the fixed order listed in the
HTML (shell → components → page → `app.js` last). With a local dev server
this could be switched to ES modules.

---

## 10. Adding a new page

1. Copy `js/pages/blank/blank-page.js` to `js/pages/<id>/<id>-page.js`;
   change the id, `title`, the content in `mount()` and the side links.
2. (Optional) add `css/pages/<id>.css`. Scope rules that touch shell
   elements to your page, e.g. `body[data-page="<id>"]`. To get the dark
   content card with the clean edge under the docked title, wrap the content
   in `<section class="tb-card">` and load `css/components/content-card.css`.
   For side-menu jumps use `TravelBuddy.scrollToSection(section, { scrollShift:
   shell.scrollShift })` (`js/utils/scroll-to-section.js`) and give the target
   the same `scroll-margin-top` as `.pack-category`.
3. Copy `templare.html`, set `<body data-page="<id>">` and replace the
   "this page" lines with your files.
4. If it belongs in the top bar, add one line to `SITE_PAGES` in
   `js/shell/shell-template.js`. (Itinerář started as a placeholder; it is a
   real page now, so `js/pages/coming-soon/` is gone.)

Nothing else in the shell needs to change. A page that returns no side-menu
links gets no side panel.

---

## 11. Design tokens

All visual values live in `css/shell/tokens.css`. The most important:

| Token | Value | Used for |
|---|---|---|
| `--menu-size` | 56px | house circle, bar height, title row height |
| `--menu-offset` | 16px | spacing around the icon; gap under the open bar |
| `--docked-title-height` | 84px | docked title band |
| `--card-padding` | 24px (16px on phones) | card padding, copied card edge |
| `--scroll-fade-distance` | 24px | fade under the docked title |
| `--duration-slide` | 0.4s | top bar, side panel, header collapse, content push |
| `--duration-headline` / `--delay-headline-return` | 0.3s / 0.2s | headline exit / return |
| `--duration-collapse` | 0.3s | category open / close |

JavaScript reads tokens instead of hard-coding them (`cssPx`, `cssMs`), so
changing a value here changes the behaviour too.

---

## 12. Testing & known limitations

### Checked in a real browser (desktop 1200 px and phone 390 px)
- Shell: headline exit, title docking, push below the open bar, side panel
  toggling (unchanged by the list merge); top bar shows two links.
- Vše: 53 items in 6 categories; Moje: exactly the items assigned to Jakub
  (8 items, 5 categories) with a matching side menu.
- My checkbox: a click toggles only my id in `completedBy` (checked in
  localStorage) and my avatar gets the ✓ badge; items assigned only to others
  are disabled with an explaining tooltip; unassigned items are disabled too
  and never count as packed; assigning myself enables the box.
- Counters: Vše = fully packed items, Moje = my checks.
- Checked items stay visible after checking, after switching the filter and
  after a reload. `#moje` loads Moje; switching updates the hash; editing the
  hash switches the view; collapsed categories stay collapsed across a switch;
  repeated switching never duplicates click handlers (one click = one toggle).
- Moje: unassigning myself keeps the item while the popover is open and
  removes it when it closes; an emptied category disappears from the list and
  the side menu; removing all items shows the empty state and hides the panel.
- Side-menu jumps (first / middle / last category, open and collapsed) land
  fully visible below the docked title; collapsing a category while scrolled
  causes no scroll drift (0 px).
- Assignment popover: open, search, assign, Esc closes.
- No horizontal overflow, no JavaScript errors.

### Known limitations
- Data is mock data; changes are saved only in this browser (localStorage),
  not on a server. State saved before per-person packing existed (storage key
  `travelbuddy.packing.v1`) is ignored.
- UI labels ("Assign", "packed", "Search people…") are English, the data is
  Czech.
- The "+N" bubble of the avatar stack (more than three people) cannot show
  individual ✓ badges; its title / aria-label lists everyone.
- The filter uses `history.replaceState`; "back" does not step through filter
  changes (editing the hash by hand does switch the view).
- On a phone the pinned side panel overlaps the card until it is unpinned.
- The side panel opens on hover, which touch screens don't have; on phones
  it is only reachable while pinned.
