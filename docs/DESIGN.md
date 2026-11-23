# TravelBuddy – design template

The visual direction chosen on 2026-11-23: **"Trail with hairlines"** –
outdoorsy and warm, deeper forest green on kraft brown, sand-coloured cards,
soft corners, hairline edges, no shadows.

- Tokens (use these, never raw values in components): [design/tokens.css](design/tokens.css)
- Style tile with sample pieces (open in a browser): [design/style-tile.html](design/style-tile.html)

Layout sizes of the shell (menu size, docked-title height, card padding) and
animation timings are not redesigned yet – take them from
`reference/design-tokens.css` (first prototype) until they are.

## Colours

| Token | Value | Use |
|---|---|---|
| `--color-ground` | `#E4D9C6` kraft brown | page background |
| `--color-surface` | `#F6F3EC` sand | cards, panels, popovers, menus |
| `--color-surface-soft` | `#E9E1D2` | segmented-control track, subtle fills, hover |
| `--color-border` | `#CBBEA6` | every 1 px hairline |
| `--color-ink` | `#1F2A24` | main text |
| `--color-muted` | `#4E5A52` | secondary text, labels, counters |
| `--color-primary` | `#24563F` forest green | primary buttons, links, checkboxes, active states |
| `--color-on-primary` | `#FFFFFF` | text on primary |
| `--color-accent` | `#E0A23A` amber | highlights only: "plan changed", badges, attention |
| `--color-on-accent` | `#1F2A24` | text on accent (never white) |
| `--color-day-1…6` | green, orange, blue, purple, pink, teal | one colour per day: map routes, timeline dots, day markers; day N uses `((N − 1) % 6) + 1` |
| `--color-map-water` / `-land` | `#D3E3E8` / `#EDE4D3` | the schematic map |

Rules
- Nothing is pure white except text on the primary colour.
- The accent is rare: at most one accent element per view.
- Colour never carries meaning alone (a packed item has a ✓, not just green).
- Contrast (checked): ink on surface 11 : 1; muted on ground 5.2 : 1, on
  surface 6.5 : 1; primary on surface 7.6 : 1; white on primary 8.5 : 1. New
  colour pairs must reach 4.5 : 1 for text (3 : 1 for 24 px+).

## Type

| Role | Font | Size / weight |
|---|---|---|
| Page title | Archivo | 34 px / 700 |
| Trip name, big headings | Archivo | 30 px / 700, line-height 1.15 |
| Day title, section title | Archivo | 20 px / 600 |
| Card / category header | Archivo | 16 px / 700 |
| Body | Inter | 15 px / 400, line-height 1.5 |
| Small text, meta | Inter | 13 px |
| Label | Inter | 11 px, uppercase, letter-spacing 0.08em, muted |

Archivo only for headings; everything else is Inter. Times and counts may use
`font-variant-numeric: tabular-nums`.

## Shape and edges

| Token | Value | Use |
|---|---|---|
| `--radius-sm` | 8 px | inputs, small boxes |
| `--radius-md` | 12 px | buttons, swatches, the map inside its card |
| `--radius-lg` | 20 px | cards, panels |
| `--radius-pill` | 999 px | chips, filter (All / Mine), avatars, badges |
| `--border` | 1 px solid `--color-border` | the only separator: cards, rows, inputs, secondary buttons |
| `--shadow` | none | **no shadows anywhere** |

Rows inside a card are separated by a 1 px hairline, not by gaps or shadows.

## Components (as on the style tile)

- **Primary button**: primary fill, white text, 44 px high, radius 12, no border.
- **Secondary button**: transparent, ink text, 1 px border, radius 12.
- **Accent button / badge**: amber fill, ink text – only for "plan changed"
  and similar attention states.
- **Filter (All / Mine)**: pill track in `--color-surface-soft`, 4 px
  padding; the active option is a sand pill with a 1 px border; inactive
  text is muted.
- **Card**: sand surface, 1 px border, radius 20, padding 16–20 px.
- **Packing row**: checkbox (primary when checked; dimmed and disabled when
  not mine), name + one muted line, avatar stack on the right; a packed
  person's avatar has a small primary ✓ badge.
- **Day header**: short bar in the day colour, "Day 2 · Sat 13 Jun" in
  Archivo 16/700, title muted beside it.
- **Timeline stop**: time (muted) · dot in the day colour · title + place link.
- **Map**: water / land from tokens, routes 4 px in the day colour (others at
  ~35 % opacity), pins with a 2 px surface-coloured ring.
- **Focus**: 2 px primary ring with 2 px offset on every interactive element.
- **Touch targets**: at least 44 px.

## Theme

Light only for the prototype. Every colour is a token, so a dark theme is an
override of the variables in `tokens.css` (e.g. `[data-theme="dark"]`) – no
component should hard-code a colour.

## Still open

Icon style (outline / filled / minimal), density (roomy as on the tile, or
tighter), logo / wordmark, and whether the map stays schematic.
