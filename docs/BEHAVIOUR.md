# TravelBuddy - Behaviour specification

## 1. Purpose and how to read this

This document lists every user-facing interaction rule that was decided and built in the TravelBuddy prototype. A developer who has never seen the old code can rebuild the same behaviour from it.

- TravelBuddy is a clickable front-end prototype of a group-travel planning app (the web "Planner"). It runs on sample data.
- Rules are normative: "must", "only when", "never" are requirements, not descriptions.
- A rule marked **(not built yet)** is planned and agreed, but did not exist in the old prototype.
- Desktop (1200 px wide window) is the priority. A 390 px phone window must not break (no horizontal scroll, no overlap of content by menus).
- Exact colours, sizes and animation timings are design choices. Values given here are the ones that were accepted; keep them unless the owner changes them.

### Decisions that apply everywhere

| Decision | Rule |
|---|---|
| UI language | English everywhere, **including the sample data**: category and item names, descriptions, trip name, day titles, stop titles and notes are translated to English in the rebuild. Only real place names stay as they are (Belém, Sintra, Castelo de São Jorge, Pastéis de Belém…). Labels are "All / Mine", "Day 1", "Itinerary", "stops". |
| Item checkbox | Clickable only on items assigned to the signed-in user. Unassigned items are disabled for everyone and never count as packed. |
| "Mine" filter | Never hides checked items. An item leaves "Mine" only when the user unassigns themselves and the popover closes. |
| Itinerary people | Stops show no people or avatars. There is no group splitting. |
| Phones and the side menu | The side menu must not cover content on phones. Below a breakpoint it starts closed (see 2.4). |
| Data | Sample data, saved in the browser only. No server, no real authentication. |

---

## 2. Global: app shell

Every page has the same shell: top bar, headline, sticky page title, collapsible left side menu and a main content card. Each page fills the title, the side-menu links and the card.

### 2.1 House icon and top bar

- A white circle with a house icon is fixed in the top-left corner (16 px from the edges, 56 px diameter). It stays visible while scrolling and sits above page content.
- Moving the pointer onto the icon, or just around it, rolls the icon out into a bar. The bar reaches the middle of the window on desktop and full width on narrow screens. Keyboard focus opens it too.
- The bar holds the page links in this order: **Packing list**, **Itinerary**. The links slide in one after another.
- The current page's link is highlighted in the accent colour and marked as the current page for assistive tech.
- Hover changes the link colour at once. Pressing shrinks the link slightly. Only the entrance animation is delayed, never this feedback.
- On narrow screens the links do not all fit. They get tighter and the row scrolls sideways with soft faded edges. When the bar has finished opening, the current page's link is scrolled into view.
- Adding a page to the bar must need only one new entry in one list.
- Demo login control "Signed in as ... - switch" also lives in this bar (see 2.8, not built yet).

### 2.2 "TravelBuddy" headline and header collapse

- The headline "TravelBuddy" sits in the page flow under the icon row, above the page title.
- It is visible only when the page is at the very top and the top bar is closed.
- It is hidden as soon as the page is scrolled at all, or the top bar is open.
- Hiding does two things together:
  - The headline slides up past the top edge of the window while fading out (about 0.3 s). It is not clickable while hidden.
  - The whole header collapses (about 0.4 s), so the title and content move up with no gap.
- When the headline returns, it waits about 0.2 s so the closing bar has rolled in first. It must never pass behind the bar.
- The header height is measured live, so this also works when the headline wraps on a narrow screen.
- A page that loads already scrolled starts with the headline hidden and does not animate.

### 2.3 Sticky page title and card edge

- The page title (for example "Packing list", "Itinerary") sits between the headline and the content card at the top of the page.
- It is sticky. When scrolling, it moves up and docks exactly where the headline was. Its text row lines up with the house icon (same height, same 16 px offset).
- The docked title has the page background colour. Content scrolls cleanly underneath it.
- **Bar opens while the title is docked:** the title and content slide down together so the title starts right below the open bar. Anything that had scrolled under the title is clipped, so nothing shows between the bar and the title. Closing the bar slides everything back. The real scroll position never changes.
- **Bar opens at the very top:** the header collapses at the same moment. The title must stay perfectly still while the headline leaves.
- **No hard cut under the docked title.** When card content scrolls under the title, the card must not look sliced:
  - A copy of the card's top edge (same colour, border, rounded corners and padding) appears under the title and covers the real edge exactly. Nothing jumps when it appears.
  - Below that edge a short gradient in the card colour (about 24 px, growing in over the first 24 px of scroll) lets content blocks fade into the card.
  - Behind the rounded corners the page colour is painted, so the square card body never shows through.
- On the Itinerary page the card edge covers the timeline card only, not the map card (see 4.2).

### 2.4 Left side menu

The side menu is a white rounded panel on the left, under the house icon. Each page supplies its links. A page with no links has no side menu.

| Aspect | Rule |
|---|---|
| Position | Starts below the house icon and never overlaps it. |
| Opening | Hovering a thin strip along its left edge slides the panel in. Keyboard focus inside it keeps it open. |
| Initial state | Desktop: pinned open on all pages. Phone: closed (decision, see below). |
| Links | One link per entry the page supplies. A link only navigates. It never opens, closes or pins the menu. |
| Pin | Clicking empty space inside the panel toggles pinned. First click keeps it open after the pointer leaves. The next click unpins it. |
| Outside | A click outside the panel changes nothing. |
| Unpin | Unpinning also removes focus from a previously clicked link. Otherwise the menu would stay open through focus. |
| Pinned layout | The pinned menu never overlaps page content on desktop. Content cards sit to its right. |

**Decision (phones):** the old demo pinned the menu on load, so at 390 px it covered about half the content. In the rebuild the menu must start closed below a breakpoint (suggested 700 px window width). It is then opened by a tap on a visible menu handle, and it closes after a link tap or an outside tap. It never covers content unless the user opened it.

**Side-menu jump (all pages):** clicking a side-menu link scrolls its target section into view.
- The section lands fully visible below everything that covers the top of the list: the docked title, the copied card edge and the fade. On desktop this is 133 px from the top of the window, on phones 125 px.
- The header collapses as soon as the page scrolls, which shifts the target. The jump must aim for the final layout, so the section ends exactly in place.
- If the target would land at or above the top, the page scrolls to the very top (the first section).
- A collapsed target opens first, instantly, so the scroll target is final.
- Keyboard focus moves to the target's header.
- Once scrolling has stopped, the target glows briefly (about 0.7 s fallback if no end-of-scroll event is available).
- The last section may be unable to reach the top on a short page. It must still land fully visible.

**No content jump when collapsing:** collapsing a category or an item must not move content above it, even when scrolled to the bottom. Reserve the vanishing height as empty space at the bottom of the page, collapse from the bottom up, and release the space when it is no longer needed. Measured drift must be 0 px.

### 2.5 Main content card

- Page content sits in a dark-blue rounded card, 720 px max width, centred (left-aligned right of the menu on Itinerary).
- Padding is 24 px (16 px under 540 px window width). Corner radius shrinks on small screens.
- Layer order, from the bottom: page content, house icon and top bar, side-menu hover strip, side menu, popovers.

### 2.6 English UI

All labels, tooltips, empty states and assistive-tech labels are English. Dates use an English format, for example "Fri 12 Jun" and "12-15 Jun 2026". Counts use English plurals ("1 stop", "4 stops").

### 2.7 Reset sample data (not built yet)

- A visible "Reset sample data" control (for example in the top bar or on the demo landing page) restores all sample data to its starting state.
- It clears everything the prototype saved in the browser: checks and assignments.
- It asks for confirmation first, then reloads the current page.
- When the saved-data schema version changes, saved data is discarded and sample data is used.

### 2.8 Demo login (not built yet)

The prototype opens on a demo landing page where you choose who you are. There is no real authentication.

1. The landing page lists the 10 sample people with name, role and avatar. Examples: Jakub (organiser), Tereza (member).
2. Clicking a person signs in as them and opens the app (suggested: the Packing list).
3. The choice is remembered in the browser and survives a reload.
4. Opening the app with no remembered choice shows the landing page.
5. The top bar shows "Signed in as <name> - switch". "switch" returns to the landing page.
6. A URL parameter `?as=<userId>` opens the app directly as that person and remembers the choice. An unknown id shows the landing page.
7. Every "signed-in user" rule in this document (checkbox, Mine, assign popover) uses this person. The default for the old prototype was Jakub Dvořák.
8. Roles shown in the popover: Admin, Traveler, Editor. Roles do not change any behaviour in the prototype.

---

## 3. Packing list page

Page title: "Packing list". It is one list with two views, switched by a filter at the top of the card.

### 3.1 Data concepts

| Concept | Meaning |
|---|---|
| Category | Named group of items, shown as a white block in the card. |
| Item | Has a name, a description and a list of assignees. |
| Description | Short help text shown in a drawer under the item. |
| Assignees | People responsible for packing the item. Zero, one or several. |
| Checks | Per person: which assignees have ticked the item as packed. A check exists only for an assigned person. |
| People | 10 sample people with name, role (Admin / Traveler / Editor) and a colour. The avatar is initials on that colour, or a photo if one exists. |

Sample data: 6 categories, 53 items (9, 8, 9, 9, 9, 9). Categories (translate the old Czech names): Documents & money, Electronics, Clothing & footwear, Toiletries & first aid, Outdoor & camping, Bags & accessories. Item names and descriptions are translated to English too (source: `reference/sample-data/packing-data.js`).

Starting state: 14 items have people assigned. Three of them have checks:
- Travel insurance (Jakub, Tereza): Tereza checked, so partial.
- Hiking boots (Jakub, Lucie): both checked, so fully packed.
- First-aid kit (Jakub, Tereza, David, Klára): Tereza and David checked, so partial.

For the signed-in user Jakub, "Mine" shows 8 items in 5 categories.

### 3.2 Page layout

- Top of the card: the filter control on the left, a caption on the right.
- Below: one white block per category, each with a header and an item list.
- Side menu: one link per category shown in the current view.
- Card width 720 px on desktop, centred in the space right of the pinned menu.

### 3.3 Filter "All / Mine"

A segmented control of two buttons. The current one is pressed. Both are reachable with Tab and work with Enter and Space.

| View | Items shown | Category counter "x / y packed" | Side menu |
|---|---|---|---|
| All (default) | All items | x = items fully packed by the team, y = all items in the category | All categories |
| Mine | Items assigned to the signed-in user | x = my checks, y = my items in the category | Only categories that have my items |

- The caption reads "The whole team" in All. In Mine it shows my avatar and "Assigned to <my name>".
- The URL hash holds the view: `#all` or no hash is All, `#mine` is Mine. (The old code used `#vse` and `#moje`; the rebuild uses the English names.)
- Clicking a button updates the hash without adding a history entry and keeps focus on the button.
- Editing the hash by hand switches the view. A reload keeps the view.
- Switching the view closes any open popover, scrolls to the top, redraws the list and refreshes the side menu.
- Categories the user had collapsed stay collapsed after switching.
- Checked items are never hidden. There is no "unpacked only" filter.
- Mine with no assigned items shows the empty state: "Nothing is assigned to you yet. Switch to "All" and assign yourself to items." The side menu is hidden. The filter stays visible.

### 3.4 Categories (accordion)

- A category header is a button with the name, the counter "x / y packed" and a chevron. All categories start open.
- Clicking the header collapses or expands the category with a smooth height animation (about 0.3 s) and a rotating chevron.
- Collapsed items must not be reachable with Tab.
- Collapsing must not move content above it (see 2.4, no content jump).
- The counter updates at once when a check or an assignment changes.

### 3.5 Item row

One line per item, from left to right: my checkbox, item name, Assign button or avatar stack.

**My checkbox**
- It is always the signed-in user's own check. Ticked means "I packed it". It is the same in both views.
- It is enabled only when the signed-in user is assigned to the item.
- On every other item it is disabled (dimmed, "not allowed" cursor): items assigned only to others, and items assigned to nobody.
- A click adds or removes only my check. It never opens the row.
- It never shows a partial state (no dash).
- Tooltip and accessible label:
  - Enabled: "You packed this." or "You have not packed this yet." followed by "Team: <team progress>."
  - Assigned only to others: "Assigned to <names> - only they can check it off. Team: <team progress>."
  - Nobody assigned: "Nobody is assigned - assign yourself to check it off."
- Team progress text: "Nobody assigned yet", "Not packed yet - 0 of N assigned", "Packed by <names> - k of N assigned", "Packed by everyone assigned (N of N)".

**Completion rules**

| Item situation | Status | Counts as packed |
|---|---|---|
| People assigned, all of them checked | Packed | Yes |
| People assigned, some checked | Partial | No |
| People assigned, none checked | Not packed | No |
| Nobody assigned | Not packed, cannot be checked | No |

- A check by a person who is not assigned never counts. Such leftover checks from saved data are ignored.
- Adding a person to a fully packed item makes it partial again.
- Removing a person from an item removes their check.
- An item that loses its last assignee becomes unpacked.
- Ticking a box updates the avatar badges, the counter and the muted state at once, then saves.

**Muted row:** when an item is fully packed (by the whole assigned team), its name is shown slightly muted. Nothing is hidden or collapsed.

**Assign button and avatar stack**
- An item with nobody assigned shows an "Assign" button.
- Once someone is assigned, the button shows their avatars instead: overlapping circles, at most three, then a "+N" bubble for the rest.
- Every person who has checked the item carries a small green check badge on their avatar. The "+N" bubble cannot show badges.
- The button's tooltip and accessible label list everyone: "Assigned: Tereza Svobodová - packed, Jakub Dvořák. Change assignment". With nobody assigned the label is "Assign people".
- Clicking the button or the avatars opens the assign popover (3.7). It never opens the row.
- Unassigning everyone brings the "Assign" text button back.

### 3.6 Description drawer

- Clicking the item name, or any empty space on the row, opens or closes the item's description drawer underneath. It animates and aligns under the item name.
- Clicking the checkbox or the Assign button does not toggle the drawer. Each control handles its own click only.
- The name is a real button with an expanded/collapsed state for assistive tech.
- Closing a drawer must not move content above it.

### 3.7 Assign popover


**Opening and position**
- Clicking the Assign button opens a popover anchored under the button, right edges aligned. It opens above the button when there is more room above.
- It follows its button continuously while the page moves (scrolling, header collapsing, content sliding under the open top bar). It never detaches.
- Only one popover is open at a time. Opening another closes the first.
- Width is 300 px, at most 360 px high, and never wider than the window minus an 8 px margin on each side.
- On phones it stays inside the window with an 8 px margin on both sides and keeps the same layout.

**Contents**
- A search field at the top. It stays put while the list scrolls. It gets focus when the popover opens and starts empty.
- The search filters people by name as you type, ignoring accents ("dvorak" finds "Dvořák"). With no match it shows "No one found".
- A scrollable list with smooth scrolling. Reaching the list end must not scroll the page.
- Each row: a check circle, the full name with the role below it, and a round avatar on the right.

**Assigning**
- One click anywhere on a row toggles that person: unassigned becomes assigned, assigned becomes unassigned. Several people can be assigned.
- Assigned people are pinned to the top when the popover opens and whenever the search text changes.
- While the popover stays open and the search is unchanged, rows never re-sort on click. A row must not jump away from under the pointer.
- Every change immediately updates the item's assignees, its packed status (3.5), the button, the counter and saved data.

**Closing**
- Clicking outside closes it.
- Pressing Esc closes it and returns focus to the Assign button.
- Clicking the Assign button again closes it.
- It closes when its button scrolls out of the window.
- Clicks inside the popover never reach the list, so they never toggle a drawer.

### 3.8 Unassigning myself in "Mine"

Unassigning yourself takes the item off the Mine view, but only when the popover closes, not on the click. A mis-click can be undone: assign yourself again before closing and the item stays.

When the popover closes after I unassigned myself:
1. The item collapses away (animated). Content above must not move.
2. My check on it is dropped, because I am no longer assigned.
3. If it was the last item of its category, the category collapses away too and its link disappears from the side menu.
4. The category counter updates. If nothing is left, the empty state appears and the side menu is hidden.

Assigning or unassigning other people keeps the item in place. In All, nothing is ever removed.

### 3.9 Side menu on this page

- One link per category currently shown. Clicking it opens the category if collapsed, scrolls to it, focuses its header and makes it glow (see 2.4).
- The link list always matches the view: Mine lists only categories with my items.

### 3.10 Persistence

- Checks and assignments are saved in the browser after every change. They survive a reload.
- The filter view survives a reload through the URL hash.
- Open and closed state of categories and drawers is not saved.
- If browser storage is unavailable, the page still works for the session.
- Reset sample data: see 2.7 (not built yet).

---

## 4. Itinerary page

Page title: "Itinerary". A read-only, day-by-day plan with a map. Nothing is edited or saved.

### 4.1 Sample data

- Trip: "Portugal: Lisbon and around", 12 to 15 Jun 2026, 4 days, 18 stops, 14 places (translated from the old Czech sample data).
- Days: Day 1 "Arrival and Alfama", Day 2 "Belém", Day 3 "Trip to Sintra", Day 4 "Cascais and departure". Stop titles and notes are translated the same way.
- A place can occur on several days. Hotel Alfama Patio is on days 1, 3 and 4. The airport is on days 1 and 4. All other places occur once.
- A place is one pin on the map, however many days it occurs in.

### 4.2 Layout

| Window width | Layout |
|---|---|
| 1100 px and wider | Two cards side by side: the dark timeline card on the left, a separate white map card on the right. |
| Under 1100 px | One column. The map card comes first (not sticky), then the timeline card. Both are as wide as a default card. |

**Wide layout**
- The pair starts right of the pinned side menu (192 px from the left at 1200 px) and ends 24 px before the window edge. The maximum total width is 1440 px.
- Map card width: 420 px from 1100 px, 456 px from 1200 px, 520 px from 1500 px, 580 px from 1800 px. The timeline takes the rest (512 px at 1200 px).
- The cards never overlap each other or the pinned side menu.
- The map card is sticky. It stays below the docked title, never slides under it, and sits at the same top distance as a section that a jump lands on (133 px at 1200 px).
- The whole map card (map, selection line, legend) must fit in the viewport. At 1200 x 800 it spans 133 to 602 px vertically, and the map itself is at least 420 px wide.
- The card edge under the docked title spans the timeline card only.
- On very short windows (under about 620 px high) the sticky map card's bottom is cut off. This is a known limit.

### 4.3 Timeline

- The card starts with an intro line: trip name, then the date range, number of days and number of stops (for example "12-15 Jun 2026 - 4 days - 18 stops").
- One white section per day. Days are always open. There is no accordion.
- **Day header** (one button): a short bar in the day colour, "Day 1 - Fri 12 Jun", and the day title. The whole header is clickable (see 4.6).
- **Stops** form a timeline with three columns: time, a dot with a connecting line, and the stop.
- Dots and the line use the day's colour.
- A stop shows: title; the place name as a link-style button with the area muted after it ("Hotel Alfama Patio - Lisabon"); an optional note.
- Stops show no people, avatars or counts of people.

### 4.4 Day colours

- Six colours, in order: blue, orange, green, purple, pink, teal. They differ in hue and lightness and read well on white.
- Day number i (counting from 1) uses colour ((i - 1) mod 6) + 1. More than six days reuse the colours.
- The colour is used for the day's header bar, timeline dots and line, map route, highlighted pins and legend line.

### 4.5 Map

The map is a hand-drawn schematic SVG. It is not real geography and has no zoom or pan.

- It shows land, a coast with water (labels "Atlantic" and "Tagus river"), pins, routes, a selection line and a legend.
- **Pins:** neutral (dark grey with a white outline) when no day is highlighted. One pin per place. A pin's hit area is slightly larger than the dot so close pins in central Lisbon do not overlap.
- **Routes:** every day's route is always drawn as a line through that day's stops in order, in the day colour. Consecutive stops at the same place are skipped. A day with fewer than two distinct places has no line.
- **Active day route:** full strength, thicker and on top. The other routes are faded (opacity about 0.3). Where routes overlap, the topmost one is the active or highlighted day.
- **Legend:** a list of days under the map. Each entry is a button with a coloured line and "Day 1 - Arrival and Alfama" (day number, then the sample day title). The entry of the shown day is bold.
- **Selection line** (one line under the map, announced politely to assistive tech):

| State | Text |
|---|---|
| Nothing selected | "Pick a place on the map or in the itinerary." |
| Day highlighted, no pin | "Day 2 - Belém - 4 stops" (day title in bold; "1 stop", "2 stops") |
| Pin selected, place on one day | "Klášter Jerónimos - Belém - Day 2 - Belém" |
| Pin selected, place on several days | "Hotel Alfama Patio - Lisbon - Day 3 - Trip to Sintra (2/3)" |
| Place not in any day | "... - not in the plan yet" |

The counter "(2/3)" is the position of the highlighted day among the days of that place.

### 4.6 Active day, highlighted day, selection

Three separate things:

| Term | Meaning |
|---|---|
| Active day | The day that follows scrolling. It is the last day whose section has reached the top of the scrolled timeline (a few px of slack). At the very end of the page the last day counts. At load it is Day 1. |
| Highlighted day | A day the user chose by clicking. It wins over the active day everywhere until it is cleared. |
| Selected pin | One place, selected together with one of its days. It is always inside a highlighted day. |

**What a highlighted day looks like**
- Map: its route is full strength (thicker) and on top. Every other route is dimmed (opacity about 0.12).
- Map pins of that day are filled with the day colour and slightly larger. All other pins are dimmed (opacity about 0.3) and brighten on hover or focus.
- The selected pin is the largest, with a dark ring and its name as a label next to it.
- Legend: the day's entry is bold.
- Timeline: the day's section shows a coloured bar at the left of its header. If a pin is selected, the stops at that place within that day are tinted.
- Scrolling does not change the highlight. The active day keeps updating in the background and drives the map again once the highlight is cleared.

**Which day a pin click picks**
1. If the same pin is clicked again and its place is in the highlighted day, pick the next day of that place (wrapping around to the first): 1, then 3, then 4, then 1.
2. Otherwise, if a day is highlighted and the place is in it, pick that day.
3. Otherwise, if the active day contains the place, pick it.
4. Otherwise, pick the place's first day.

A place visited on one day simply re-highlights that day.

### 4.7 Interactions

"Scrolls timeline" means the timeline scrolls to the day. The day header lands below the docked title and flashes briefly. The day also becomes the active day at once, and scroll events are ignored while that scroll runs.

| Interaction | Highlights | Selects pin | Scrolls timeline |
|---|---|---|---|
| Scroll the page | Nothing. It only changes the active day. | No | n/a |
| Side-menu link (one per day: "Day 1 - Arrival and Alfama") | That day | No | Yes. Header lands below the docked title, focus moves to the day header button, short glow. |
| Click or Enter or Space on a day header | That day | No | No |
| Click anywhere in a day section that is not another button or link | That day | No | No |
| Click the place button in a stop | That stop's day | Yes (that place) | No. No cycling. |
| Click or Enter or Space on a map pin | Day by the rule in 4.6 | Yes | Yes. Repeated clicks cycle (4.6). |
| Click a route line | That day | No | Yes |
| Click a legend entry (Tab, then Enter or Space) | That day | No | Yes |
| Escape, or click on empty map | Clears highlight and pin | Clears | No. The active day drives the map again. |
| Open with `#<placeId>` in the URL, or change it | Day by the rule in 4.6, but without cycling | Yes | Only if the stop is not fully visible below the docked title |
| Hover or focus a stop | Previews its pin (slightly enlarged); nothing is selected | No | No |

Details:
- **Routes:** each route has an invisible wider hit stroke, with a pointer cursor. Hovering thickens the visible line. Where routes share a path, the topmost one gets the click: the highlighted or active day is always on top. Clicking the same route again keeps it highlighted. Routes are not focusable. The legend buttons are the keyboard path.
- **Deep link:** `itinerary#p-pena` selects Palác Pena on load, and again on every later hash change. The highlight and active day are not stored in the URL.
- **Side-menu jump:** replaces any current selection with a day highlight. The last day may not reach the top of a short page, but must land fully visible.
- **Active day in the timeline:** the shown day (highlighted, else active) has the coloured bar at its header.

### 4.8 Accessibility

- Day headers and legend entries are real buttons. Day headers and legend entries show a pressed state while highlighted.
- Pins are focusable buttons with the place name and area as their name, a pressed state, and a visible focus ring.
- Place buttons in stops have a pressed state.
- The selection line announces changes politely.
- The page must have no horizontal overflow at 1200, 1400 and 390 px.

### 4.9 Phone (390 px)

- No horizontal overflow. The map card is above the timeline and not sticky, so it scrolls away.
- Pin click, route click, legend click, day-header click and deep link all work.
- Side menu follows the phone rule in 2.4.

---

## 5. Planned behaviour (not built yet)

Details are in `PROJECT.md`. Do not invent more rules here.

| Feature | Where |
|---|---|
| Trip overview / home page, members and roles | PROJECT.md section 3 (A1, A2) |
| Several trips, activity feed, comments | PROJECT.md section 3 (A3 to A5) |
| Edit items, descriptions, categories; shared vs personal items | PROJECT.md section 4 (P1 to P3, P7) |
| Quantity, recommendations, weather hints, templates, deadlines | PROJECT.md section 4 (P8 to P13) |
| Edit days, stops, times and durations; route per leg | PROJECT.md section 5a (I2 to I8) |
| Budget and expenses, settle up | PROJECT.md section 6 |
| Journal, photos, print | PROJECT.md section 7 |
| Companion phone app, offline use | PROJECT.md sections 1, 5b and 8 |
| Real map, GPS | PROJECT.md section 8 (open question 2) |

### 5.1 Demo login

See 2.8.

### 5.2 Plan-change banner (simulation, not built yet)

*Proposal – the details below (control, banner, badge, dismissing) are a suggested design, not decided yet. Decided is only: the change is simulated, it is visible as "plan changed by …", and it appears in the activity feed.*

Real plan changes during a trip are queued offline (PROJECT.md section 8b). In the prototype they are only simulated.

1. A control on the Itinerary page (for example "Simulate plan change") triggers a change made by the organiser, for example swapping two days.
2. A banner at the top of the Itinerary reads like "Plan changed by Jakub" with the time and a short summary of the change.
3. The itinerary shows the changed plan. A "plan changed" badge appears on the affected day or stop.
4. The banner can be dismissed. The badge stays until the user opens the day.
5. An entry for the change appears in the activity feed (when the feed exists).
6. Offline wording: edits made offline say "will sync when online". This is text only, with no real sync.
7. Only the organiser can trigger the simulated change.
8. Reset sample data (2.7) removes the simulated change.

---

## 6. Acceptance checklist

Run at 1200 px and at 390 px unless stated. Zero console errors and no horizontal overflow on every page.

### 6.1 Shell

- [ ] House icon is fixed top-left. Hovering or focusing it rolls out the bar with two links: Packing list, Itinerary. The current page's link is highlighted.
- [ ] At the page top "TravelBuddy" is visible. After scrolling, or with the bar open, it is hidden and the header is collapsed with no gap.
- [ ] The page title docks in line with the house icon. Content scrolls under it with no hard cut: copied card edge, fade and rounded corners look right.
- [ ] Opening the bar while docked pushes the title and content below the bar. Closing restores them exactly. At the top of the page the title does not move while the headline leaves.
- [ ] Desktop: the side menu starts pinned. Hover opens it when unpinned. Empty-space click pins and unpins. Link clicks never change the pin. Outside clicks change nothing.
- [ ] Phone: the side menu starts closed and never covers content unless opened.
- [ ] A side-menu jump to the first, a middle and the last section lands fully visible below the docked title, with a short glow and focus on the header.
- [ ] Collapsing a category while scrolled causes no drift (0 px).
- [ ] All UI labels are English.
- [ ] (not built yet) Demo landing page, "Signed in as ... - switch", `?as=<userId>`, reset sample data.

### 6.2 Packing list

- [ ] All view shows 53 items in 6 categories. Counters start at 0 / 9, 0 / 8, 1 / 9, 0 / 9, 0 / 9, 0 / 9 (one item, hiking boots, is fully packed at the start).
- [ ] Mine (as Jakub) shows exactly 8 items in 5 categories, with a matching side menu (Outdoor a kempování is absent).
- [ ] Checkbox is enabled only on items assigned to the signed-in user. It is disabled on items assigned to others only, and on unassigned items, with the tooltip texts from 3.5.
- [ ] Ticking my box toggles only my check, adds my check badge on my avatar, and updates the counter. It does not open the row.
- [ ] A fully packed item shows a muted name. A partly packed item does not.
- [ ] Unassigned items never count as packed. Assigning myself enables the box.
- [ ] Adding a person to a fully packed item makes it partial. Removing a person drops their check.
- [ ] Counters: All counts team-packed items, Mine counts my checks.
- [ ] Checked items stay visible after ticking, after switching views and after a reload.
- [ ] `#mine` loads Mine. Clicking a button updates the hash. Editing the hash switches the view. Collapsed categories stay collapsed across a switch. Repeated switching never causes one click to toggle twice.
- [ ] Clicking a category header collapses or expands it. Collapsed items cannot be reached with Tab.
- [ ] Clicking an item row opens its description drawer. Checkbox and Assign clicks do not.
- [ ] Assign popover: opens under the button, search works (also without accents), one click toggles a person, assigned people are pinned to the top on open and on search change, rows do not re-sort on click.
- [ ] Popover closes on Esc (focus returns to the button), outside click, second click on the button and when the button scrolls away. Only one popover is open at a time. It follows its button while the page moves.
- [ ] Avatar stack shows at most three avatars and "+N" for more. Check badges show for people who packed. The button label lists names and who packed.
- [ ] Mine: unassigning myself keeps the item while the popover is open. It removes the item when the popover closes. Assigning myself back before closing keeps it.
- [ ] Mine: an emptied category disappears from the list and the side menu. Removing the last item shows the empty state and hides the side menu.
- [ ] Changes survive a reload.
- [ ] 390 px: popover stays inside the window, no horizontal overflow.

### 6.3 Itinerary

- [ ] Intro shows the trip name, date range, 4 days and 18 stops. There are 4 day sections, each with a coloured header bar, and stops with time, title, place button, optional note. No people or avatars.
- [ ] Day colours: Day 1 blue, Day 2 orange, Day 3 green, Day 4 purple. A fifth and sixth day would be pink and teal; a seventh reuses blue.
- [ ] At 1200 px the map card is outside the timeline card and the map is at least 420 px wide. The cards do not overlap each other or the pinned side menu.
- [ ] The map card stays fully inside the viewport and below the docked title, also after a jump to Day 4.
- [ ] The docked-title card edge spans exactly the timeline card.
- [ ] Under 1100 px the map card is above the timeline and not sticky.
- [ ] The map shows 14 neutral pins, 4 routes in day colours and a legend of 4 buttons.
- [ ] Scrolling changes the active day and its route becomes full strength. At the page end the last day is active.
- [ ] Clicking a Day 2 pin: only Day 2's route is full strength, its pins are in the day colour, other pins are dimmed, Day 2's section is marked, the stop at that place is tinted, and the timeline scrolls to Day 2.
- [ ] The highlight survives scrolling. Escape clears it. A click on empty map clears it.
- [ ] Hotel Alfama Patio clicked 4 times highlights Day 1, 3, 4, 1 and the selection line shows "(2/3)" style counters. The airport cycles 1 then 4.
- [ ] A place not in the active day starts at its first day.
- [ ] Enter on a focused pin selects it.
- [ ] A place button in a stop selects that pin and day without scrolling.
- [ ] Clicking each day's route (at a point not shared with another day) highlights only that day with no pin label, and scrolls its header below the docked title. Pins, legend buttons and Enter on a legend button do the same.
- [ ] A click, Enter or Space on a day header highlights the day on the map and does not scroll.
- [ ] A side-menu jump highlights the day, scrolls to it, focuses its header and shows a glow.
- [ ] The selection line reads correctly for a day only ("Day 2 - Belém - 4 stops"), for a pin and for a multi-day place.
- [ ] `#p-pena` selects Palác Pena on load.
- [ ] 390 px: pin click, route click, day-header click and deep link all work.
