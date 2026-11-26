# Testing with real accounts (Supabase + GitHub Pages)

The Planner can run in two modes, chosen in `js/config.js`:

| Mode | When | Data |
|---|---|---|
| **Supabase** | opened from a website (GitHub Pages) and the anon key in `js/config.js` is set | real accounts; trips are shared between testers and update live |
| **Local** | opened as a file (double-click `index.html`), or `?backend=local` in the address | everything in this browser, starting with the Lisbon sample data (development and the automated tests) |

`?backend=local` and `?backend=supabase` are remembered in the browser; `?backend=auto` goes back to the default.

## How it fits together

```
pages (js/pages/*)  →  TB.store (one state object, as before)
                        │  every change → TB.model.diff → save operations
                        ▼
                     TB.backend = backend-supabase.js  or  backend-local.js
```

- The pages did not change how they read and write data. `TB.store.update()` shows a change at once and saves only what changed in the background.
- A trip is stored as one `trips` row, its members as `trip_members` rows and every item of a collection (packing item, expense, day, place, journal entry, …) as one `records` row with the item as JSON. A new or renamed field needs **no database change**.
- When someone else changes a trip you have open, the page updates by itself (Supabase realtime).
- Access rules live in the database (`supabase/schema.sql`): you only see trips you are on; joined members edit; organisers and co-organisers manage people; only the organiser changes roles or deletes the trip. Finer rules (only managers add packing items, …) are enforced by the app only.

## One-time setup

### 1. Supabase
1. **SQL Editor › New query**: paste all of `supabase/schema.sql`, press **Run**. It should end with "Success. No rows returned".
   Then a new query with all of `supabase/demo.sql` (the demo accounts and sample trips), **Run**.
2. **Authentication › Sign In / Providers › Email**: switch **Confirm email** OFF. Supabase's built-in email service only sends a few emails per hour, so confirmation emails would block testers. (Switch it on only after setting up your own SMTP server.)
3. **Authentication › URL Configuration**: set **Site URL** to the GitHub Pages address, e.g. `https://ondrejfeix.github.io/TravelBuddy/`, and add the same address to **Redirect URLs**.
4. The **anon / publishable** key is already in `js/config.js` (`supabaseAnonKey`). Never use the `service_role` / secret key in the app.

### 2. GitHub Pages
1. Push the branch (e.g. `testing-supabase`).
2. Repository **Settings › Pages**: Source **Deploy from a branch**, branch `testing-supabase`, folder `/ (root)`, **Save**.
3. After a minute the site is at `https://ondrejfeix.github.io/TravelBuddy/`. Pages is free for public repositories; a private one needs a paid GitHub plan.

## Demo accounts
`supabase/demo.sql` turns the sample data into real accounts and trips (dates moved so the Lisbon trip is about three weeks ahead):

| Log-in | Who | Password |
|---|---|---|
| `jakub@example.com` | Jakub, organiser of the Lisbon trip | `travelbuddy-demo` |
| `eliska@example.com` | Eliška, member of the Lisbon trip | `travelbuddy-demo` |

The login page offers both as one-click buttons. The other 8 sample people exist as accounts with random passwords nobody knows. All testers share these two accounts, so they see each other's changes; running `demo.sql` again puts the demo trips back as they were (it deletes the 10 sample accounts and every trip they created, then adds them back; testers' own accounts and trips stay). To move the dates again: `node supabase/gen_demo_seed.js YYYY-MM-DD`.

## Giving it to testers
- Send them the address. They create an account (any email works while "Confirm email" is off; use a real one if you switch it on).
- Invite each other: **People › Invite link** (copy and send it), or **Invite people** by email. Someone who already has an account sees the invitation on Home; someone without an account gets the link, and when they sign up with that email the invitation is waiting.
- No emails are sent by the app in this test version.
- To watch the data: Supabase **Table Editor** (trips, trip_members, records, invitations, profiles).

## Starting again
The end of `supabase/schema.sql` has the lines that delete all tables; then run the file again and delete the accounts under **Authentication › Users**.

## Known limits of this test version
- The map is the same schematic map as in the prototype: a new place gets a position near the previous one; there is no real map or address search yet.
- The journal is built from entries and photos the phone app will collect; the web Planner has no way to add them yet, so a new trip's journal starts empty.
- When two people change the **same** item at the same moment, the last save wins.
- Data is stored in Supabase's free plan; tell testers not to put sensitive information in it, and delete the data after testing.
