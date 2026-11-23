# TravelBuddy – project description

Status: agreed scope (2026-11-23).

**Rebuild note:** the first prototype was deleted on 2026-11-23 to start again
from scratch. Where the **Status** column says *done* or *partly*, it means
"built and accepted in the first prototype" – the rebuild must build it again,
following [BEHAVIOUR.md](BEHAVIOUR.md) (interaction rules) and
[TECH.md](TECH.md) (constraints, architecture, lessons). The first
prototype's own docs are kept in `reference/as-built/`.

---

## 1. Vision

TravelBuddy helps a group of friends **plan a trip together** and then
**live it together**.

The system has two parts:

| Part | Device | When | Purpose |
|---|---|---|---|
| **Planner** (web) | desktop browser | before the trip (and after it, for the journal) | create and edit the trip: people, packing, itinerary, map, budget, journal templates |
| **Companion** (phone) | **separate phone app**, works **offline** (outdoors, often on a hike) | during the trip | follow the plan, see the map, write the journal, take photos, record expenses |

### Current scope: the Planner prototype only
We are building a **front-end prototype of the web Planner**. Its purpose is
to **show what TravelBuddy can be**, with sample data, and to find out whether
any functionality is missing. It is a showcase, not the production app:
breadth (every module visible and clickable) matters more than robustness, and
everything runs on believable sample data that can be reset. The Companion
app and a backend are **not built now**. They are described here so the
Planner's data and features fit them later (e.g. expenses and journal entries
that will come from the phone). Rows marked *Companion* in the tables below
are out of scope for now unless they also say *Planner*.

**Rule of thumb:** the Planner *edits the trip*. The Companion *uses the trip*
and only adds what happens on the way (journal, photos, expenses, ticks). The
Companion never changes the plan itself (places, days, route, packing list
structure).

---

## 2. Users and roles

| Role | Can |
|---|---|
| **Organiser** | everything in the Planner: create the trip, invite members, edit any part of the plan, manage templates |
| **Member** | in the Planner: see the whole trip, edit the packing list and itinerary (to be decided, see §9), assign and check own items; in the Companion: everything |
| **Viewer** (later) | read-only access, e.g. family at home following the trip |

One person can be in several trips. Each trip has its own members.

**Joining a trip:** a person is invited with a **link**, or – if they already
have an account – with an **in-app notification**. They accept and become a
member.

**Demo login (prototype only):** the prototype opens on a **demo landing page**
where you choose who you are (e.g. Jakub – organiser, Tereza – member). The
choice is remembered; a "Signed in as … · switch" control in the top bar goes
back to the landing page. A URL parameter (`?as=<userId>`) can open the app
directly as someone. There is no real authentication.

---

## 3. Shared across the app

| # | Feature | Part | Priority | Status |
|---|---|---|---|---|
| A1 | **Trip overview / home page** – dates, countdown, members, packing progress ("68 % packed"), budget so far, and "today" once the trip has started | Planner + Companion | MVP | not started |
| A2 | **Trip members and roles** – list of people in the trip, organiser / member, avatar, contact; used by every other module | Planner | MVP | partly (10 mock users, no roles, no editing) |
| A3 | **Several trips** – trip switcher, upcoming / past trips, archive with the journal | Planner | later | not started (data already has a trip id) |
| A4 | **Activity feed** – "Tereza packed the power bank", "Martin added Cabo da Roca", "Jakub paid 42 € for dinner" | Planner + Companion | later | not started |
| A5 | **Comments** – short discussion on an item, a stop or a day | Planner (+ read in Companion) | later | not started |

---

## 4. Packing list (Planner; ticking also in the Companion)

| # | Feature | Priority | Status |
|---|---|---|---|
| P1 | Add / remove / edit **items** in a category | MVP | not started (53 mock items) |
| P2 | Add / remove / edit an item's **description** | MVP | partly (shown, not editable) |
| P3 | Add / remove / edit / reorder **categories** | MVP | not started (6 mock categories) |
| P4 | **Assign** an item to one or more people | MVP | **done** |
| P5 | **Filter** "Vše / Moje" (all / assigned to me) | MVP | **done** |
| P6 | **Check** an item – only items assigned to me; team progress visible (✓ on avatars, counters) | MVP | **done** |
| P7 | **Shared vs personal items** – shared: the group needs it once (first-aid kit, adapter); personal: everyone brings their own (passport) → one check per person | MVP | not started |
| P8 | **Quantity** – "3× power bank", people claim a part of it | later | not started |
| P9 | **Notes on items** ("the large blue suitcase", "buy at the airport") – may simply be the description (P2) | later | – |
| P10 | **Recommendations from an activity** – pick activities (hiking, beach, city, skiing…) → suggested items, added after confirmation | later | not started |
| P11 | **Weather hints** – "rain forecast on day 3 → umbrella?" (same mechanism as P10; mock weather in the prototype) | later | not started |
| P12 | **Templates** – save a list as "Beach week", load it in another trip | later | not started |
| P13 | **Deadline and reminders** – "pack by Thursday"; unpacked items highlighted shortly before departure | later | not started |

---

## 5. Itinerary and map

### 5a. Planner (web) – planning the trip

| # | Feature | Priority | Status |
|---|---|---|---|
| I1 | Show the trip day by day with the **map beside it** (pins + route per day, day colours, click a route / pin / day to highlight it) | MVP | **done** (read-only, mock data) |
| I2 | Add / remove / edit **days** and the **day description** | MVP | not started |
| I3 | Add / remove / reorder **places (stops)** in a day | MVP | not started |
| I4 | **Times and durations** for stops; warn about clashes or an overloaded day | MVP | partly (times shown, no durations) |
| I5 | **Route between places** – drawn in stop order per day | MVP | partly (straight lines) |
| I6 | **Travel between stops** – mode (walk / public transport / train / car) and estimated time on each leg | later | not started |
| I7 | **Change the route by dragging the line** on the map (add bend points / via points) | later | not started |
| I8 | **Bookings and attachments** on a stop – tickets, reservation numbers, opening hours, links | later | not started |

### 5b. Companion (phone) – during the trip

| # | Feature | Priority | Status |
|---|---|---|---|
| C1 | **Today** screen – today's stops in order, the next stop highlighted, travel info to it | MVP | not started |
| C2 | **Itinerary** (read-only) – all days, notes, bookings | MVP | not started |
| C3 | **Map** (read-only) – planned pins and routes; the day of today highlighted | MVP | not started |
| C4 | **My position** on the map (GPS) – needs a real map, see §8 | later | not started |
| C5 | **Works offline** – a hike often has no signal | MVP | not started (decision needed, see §8) |

### Backlog (note only, not planned)
- **Wish list** – places people suggest before they are scheduled, with voting,
  then dragged into a day.

---

## 6. Budget and expenses

Recorded mostly on the **phone** during the trip, summarised on the **web**.

| # | Feature | Part | Priority | Status |
|---|---|---|---|---|
| E1 | **Add an expense** – what, amount, currency, date, who paid, split between (everyone by default, or selected people; equal split by default, custom amounts possible), optional photo of the receipt, optional link to a stop / day | Companion (+ Planner) | MVP | not started |
| E2 | **Trip account per person** – what each person paid, what their share is, balance (+ is owed / − owes) | Companion + Planner | MVP | not started |
| E3 | **Settle up** – the fewest transfers that even out all balances ("Petr → Jakub 35 €"), mark a transfer as paid | Planner + Companion | MVP | not started |
| E4 | **Several currencies** – each expense in its own currency, the trip has a main currency and exchange rates (fixed per trip in the prototype) | later | not started |
| E5 | **Planned budget** – estimated costs per day / stop / category (accommodation, transport, food…), compared with real spending | Planner | later | not started |
| E6 | Edit / delete an expense (author or organiser) | both | MVP | not started |

---

## 7. Journal

Written on the **phone** during the trip; turned into a printable journal on
the **web** afterwards.

| # | Feature | Part | Priority | Status |
|---|---|---|---|---|
| J1 | **Text for each day** – add / edit / remove | Companion (+ Planner) | MVP | not started |
| J2 | **Pre-filled from the itinerary** – each day starts with its date, title, the planned places and a map snippet | both | MVP | not started |
| J3 | **Photos** – add / remove, attached to a day and optionally a place | Companion | MVP | not started |
| J4 | **Several authors** – everyone writes their own entry for the day; shown side by side | both | later | not started |
| J5 | **Highlights per day** – best moment, favourite food, quote of the day | Companion | later | not started |
| J6 | **Photos on the map** – a "memories" layer after the trip | Planner | later | not started |
| J7 | **Print journal from a template** – user picks a template, the journal is generated from J1–J5 | Planner | later | not started |
| J8 | **Edit the layout** – drag and drop text and photos on the pages | Planner | later (largest item) | not started |
| J9 | **Print preview with page count**, export to PDF (browser print) | Planner | later | not started |

---

## 8. Technical direction

### Today (prototype)
- Plain HTML / CSS / JavaScript, no frameworks, no build step, no npm.
- Pages open straight from disk (`file://`), classic `<script defer>` files
  on `window.TravelBuddy`, no ES modules.
- Mock data in `js/data/`; changes saved in `localStorage` (try/catch).
- Desktop-first (1200 px), must not break at 390 px.

### Decided
- **One shared data model** for the Planner and the Companion, because both
  will use the same backend later (§8a).
- **Language: English** for the whole UI (sample data may keep real place
  names). Existing Czech UI text gets rewritten.
- **Companion = a separate phone app**, offline-first. Not part of this
  repository's current work.
- **No backend yet.** The Planner prototype keeps using mock data and
  `localStorage`; nothing is shared between people or devices.
- **The Planner stays as it is technically**: plain HTML/CSS/JS, opened from
  `file://`, desktop-first.

### 8a. Shared data model – principles (DRAFT)
**Draft – expected to change.** It will be refined as features are built and
reviewed; nothing here is final until the backend is designed. Both apps
follow the current version; any change is recorded here with its date.
- Every record belongs to a trip (`tripId`) and has a stable `id`,
  `createdBy`, `createdAt`, `updatedBy`, `updatedAt`.
- Entities: trip, member (user + role + status invited/joined), category,
  item (shared/personal, assignees, checks per person), day, stop, place,
  expense (payer, split), journal entry, photo, comment, activity event, plan
  change.
- Changes are small, named operations ("move stop X to day 4", "add
  expense") rather than whole-document overwrites – this is what makes
  offline sync and an activity feed possible.
- The prototype keeps it in `localStorage` with a **schema version**; a
  version change resets to the sample data.

### 8b. Changing the plan during the trip (offline)
Wanted: the organiser (and possibly members) can adjust the plan during the
trip, e.g. swap two days because of rain. It works offline with these rules:
- **Edits are queued on the phone** and sent when it is online again; others
  see them only after both sides have been online. Offline edits are never
  instant for the group – the app says so ("will sync when online").
- **Who may edit during the trip:** by default only the organiser (one writer
  means almost no conflicts); optionally co-organisers.
- **Small operations, not overwrites** (8a), merged in time order; when two
  edits touch the same stop, the later one wins and the other person gets a
  notice ("Martin moved this stop after you").
- **Plan changes are visible**: a "plan changed" badge and an entry in the
  activity feed, so nobody follows an outdated plan.
- In the prototype this is only **simulated** (a "plan changed by Jakub"
  banner on the itinerary and an entry in the activity feed).

### Later, when the Companion and sharing are built (not now)
- **Shared data between web and phone.** The Planner creates the trip, the
  Companion reads it; expenses, journal and photos written on one phone must
  reach the other members and the web. `localStorage` is per browser and per
  device, so a real multi-device version needs a **backend** (or at least a
  sync service). Until then, the prototype can share data by **export /
  import** of a trip file (JSON) or simply use mock data on both sides.
- **Offline on the phone.** On a hike there is often no signal. The Companion
  should keep the trip, map and today's plan on the phone and queue new
  journal entries / expenses until it is online again. In a browser this
  means a **PWA** (installable web app with a service worker), which must be
  **served over http(s)** – it cannot run from `file://`.
- **Photos.** `localStorage` holds only about 5 MB; photos need **IndexedDB**
  on the phone (resized before saving) and later server storage.
- **Real map / GPS.** The current map is a schematic SVG (no network). Real
  geography, "my position" and real routing need map tiles and a routing
  service (network, API key, licence), or pre-downloaded offline map data.
- **Print.** Print stylesheet + browser "Save as PDF" is enough for J7–J9.

### Project structure
This repository is the **Planner**. The Companion will be its own app (own
repository or folder, technology still open: native, or a PWA served over
http(s)). Code that both will need later – the data model, the map – should
stay in clearly separated files (`js/data/`, `js/components/`) so it can be
shared or ported.

---

## 9. Open questions

Decided on 2026-11-23: separate offline phone app (Companion), no backend
yet, current work = web Planner prototype only (§8).

Decided on 2026-11-23 (later the same day): prototype = showcase with sample
data; one shared data model / backend (model itself still a draft); English UI; invitations by link or
in-app notification; demo landing page to pick the signed-in person; plan
changes during the trip allowed with offline rules (§8b).

Still open (none of them blocks the Planner prototype):
1. **Who may edit the plan before the trip** – only the organiser, or every
   member? (During the trip: organiser only by default, §8b.)
2. **Real map?** Keep the schematic map in the Planner, or switch to a real
   map later (needs network + a map provider)?
3. **Currencies** – one currency per trip, or several with exchange rates?
4. **Companion: packing list on the phone?** – only matters when the
   Companion is built.
5. **How will the Companion get the trip?** (backend sync, export/import
   file…) – only matters when the Companion is built.

## 10. Suggested order of work (Planner prototype)

0. **Foundations:** write a first draft of the shared data model (§8a), switch the UI to
   English, demo landing page + "signed in as" switcher, reset sample data.
1. **Trip overview** (A1) and **members** (A2), incl. invite by link (mock).
2. **Packing list editing:** items, descriptions, categories (P1–P3), shared
   vs personal items (P7).
3. **Itinerary editing:** days and day descriptions, places, times and
   durations (I2–I4).
4. **Budget and expenses in the Planner:** add / edit expenses, trip account
   per person, settle up (E1–E3, E6) with mock data – later fed by the
   Companion.
5. **Journal in the Planner:** day text and photos (J1–J3) with mock entries,
   then print from a template (J7, J9).
6. **Later:** recommendations / weather / templates (P10–P12), quantity and
   deadlines (P8, P13), travel between stops (I6), bookings (I8), activity
   feed and comments (A4, A5), several trips (A3), planned budget (E5),
   multiple currencies (E4).
7. **Last:** drag the route (I7), drag-and-drop journal layout (J8).

Not in this phase: everything Companion-only (C1–C5, J4–J5 on the phone),
backend, real map / GPS.
