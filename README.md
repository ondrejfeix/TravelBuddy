# TravelBuddy – web Planner prototype

A clickable, working prototype of TravelBuddy's web Planner: a group of friends plans
a trip together (packing list, itinerary with a map, shared budget, people, printable
journal). It is a showcase with sample data – a 4-day trip to Lisbon with 10 people.

## Open it
Double-click `index.html` (or any page) – it runs straight from disk (`file://`), no
server, no install. Sign in as one of the sample people (e.g. `jakub@example.com`,
any password), or open any app page with `?as=u-jakub` / `?as=u-tereza` to be someone
directly (two windows = two people). Everything you change is saved in this browser
(localStorage); **Account menu › Reset sample data** brings the demo back.

## Testing with real accounts
On a website (GitHub Pages) the same pages use real accounts and shared data in
Supabase, so testers can plan trips together; demo log-ins `jakub@example.com` /
`eliska@example.com` (password `travelbuddy-demo`). Setup: `docs/SUPABASE.md`.

## Pages
| Page | File |
|---|---|
| Public website | `index.html` |
| Sign up / Log in | `login.html` |
| Home (your trips, invitations, new trip) | `home.html` |
| Trip overview | `trip.html` |
| Packing list | `packing.html` |
| Itinerary · Route planner | `itinerary.html` · `route.html` |
| Budget | `budget.html` |
| Journal: template · import · editor | `journal.html` · `journal-import.html` · `journal-editor.html` |
| People | `people.html` |

## Code
Plain HTML / CSS / JavaScript, no frameworks, no build step, no npm. Every script is a
classic `<script defer>` that adds itself to `window.TB`; the order is fixed (see
`_page-template.html`). Shared code: `js/core` (utilities, store, session, permissions,
calculations), `js/ui` (dialogs, toasts, menus, map), `js/shell` (sidebar / top bar),
`js/data` (sample data). Page code: `js/pages/<page>.js` + `css/pages/<page>.css`.

Docs: `docs/README.md` (start here), `docs/DESIGN.md`, `docs/TECH.md`, `docs/BEHAVIOUR.md`,
`PROGRESS.md` (state and decisions).
