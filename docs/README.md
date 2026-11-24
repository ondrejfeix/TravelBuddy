# TravelBuddy – documentation

Everything about the TravelBuddy web Planner. The first prototype was deleted on
2026-11-23 and rebuilt from these docs and the mockups in `templates/` (state:
`../PROGRESS.md`).

## Read in this order

| File | What it is | Read it when |
|---|---|---|
| [OVERVIEW.md](OVERVIEW.md) | Product overview: problem, solution, a trip story, roadmap. For people outside the project. | First, to understand what TravelBuddy is |
| [PROJECT.md](PROJECT.md) | Scope and every feature (IDs, priority, status), decisions, open questions, **draft** shared data model, work order | Before planning any work |
| [BEHAVIOUR.md](BEHAVIOUR.md) | Interaction rules for the shell, the packing list and the itinerary + map, and an acceptance checklist | Before building or testing a page |
| [TECH.md](TECH.md) | Constraints, architecture, conventions, shell mechanics and lessons learned, prototype data model, testing | Before writing code |
| [DESIGN.md](DESIGN.md) | The chosen look ("Trail with hairlines"): colours, type, corners, edges, components; tokens in `design/tokens.css`, a style tile in `design/style-tile.html` | Before styling anything |

## Reference material (`reference/`)

| Path | What it is |
|---|---|
| `reference/design-tokens.css` | The first prototype's token file. Its **colours, fonts, radii and shadows are replaced** by `design/tokens.css`; use it only for layout sizes and animation timings of the shell until those are redesigned. |
| `reference/sample-data/` | Sample data of the first prototype: 10 users (`users-data.js`), 6 categories / 53 packing items (`packing-data.js`), the Lisbon trip with 14 places and 4 days (`trip-data.js`), and the packing completion rules (`packing-completion.js`). Reuse the content, **translated to English** (only real place names stay); the file format follows TECH.md. |
| `reference/as-built/` | The first prototype's own docs (page READMEs, PROGRESS.md) – a record of how it was built, file names included. Background only; BEHAVIOUR.md and TECH.md win where they differ. |
| `reference/test-tools/` | The Playwright (Python) scripts used to verify the first prototype: `shots.py` (screenshots at 1200 / 390 + console errors) and the two page test suites. They target the old markup and contain hard-coded paths (`/home/claude/…`, `/usr/bin/google-chrome`), so they need adapting; they show the approach. |

## Decided before the rebuild (summary)

- The prototype is a **showcase** of the web Planner with sample data – to
  show what TravelBuddy can be and find missing functionality.
- **English** everywhere – UI and sample data (only real place names stay).
- Plain HTML / CSS / JavaScript, no frameworks, no build step, opened from
  `file://` (TECH.md lists the trade-off of moving to a small local server).
- **Desktop first** (1200 px); phones (390 px) must not break.
- A **demo landing page** chooses who is signed in.
- The phone app (Companion) and a backend are **not** part of this phase; one
  shared data model (draft) keeps the Planner ready for them.

## Keeping this folder up to date

When behaviour or a decision changes, update BEHAVIOUR.md / PROJECT.md in the
same change. The data model in PROJECT.md §8a is a **draft**: record every
change there with its date.
