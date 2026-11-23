# TravelBuddy – plan the trip together, live it together

Product overview for people outside the project (2026-11-23).
Detailed scope and feature list: [PROJECT.md](PROJECT.md) · interaction
rules: [BEHAVIOUR.md](BEHAVIOUR.md) · technical: [TECH.md](TECH.md).

TravelBuddy is one place where a group of friends plans a trip together and
then lives it together. Before the trip, everyone works in one shared plan on
the web: who is coming, what to pack and who brings it, where to go each day,
and what it will cost. During the trip, a phone app keeps that plan in
everyone's pocket – even without signal on a mountain trail – and collects
the trip as it happens: shared expenses, journal entries and photos. After the
trip, it settles who owes whom and turns the memories into a printable travel
journal.

## The problem

Group trips are planned today across a group chat, a shared spreadsheet, a
few screenshots of bookings and someone's memory. The result is familiar:

- **Nobody knows who brings what.** Three people pack a hair dryer, nobody
  packs the first-aid kit.
- **The plan lives in a chat.** The current version of the day is buried 200
  messages up, and it isn't there when you need it on the trail.
- **Money gets messy.** Someone pays for dinner, someone for the train,
  receipts get lost, and the "who owes whom" conversation drags on for weeks
  after everyone is home.
- **Memories are scattered.** Photos sit on ten phones, the stories are
  forgotten, and the trip album never gets made.

Planning tools are built for one traveller and a desk; on the trip itself, the
group needs something that works on a phone, offline, for everyone at once.

## The solution: two parts, one trip

TravelBuddy has two connected parts that share the same trip. The **web
Planner** is where the trip is created and edited, before it starts and again
afterwards. The **phone app** is what the group carries during the trip: it
never changes the plan, it only follows it and records what happens on the
way.

```
 BEFORE · web Planner          DURING · phone app            AFTER · web Planner
 ┌─────────────────────────┐   ┌─────────────────────────┐   ┌─────────────────────────┐
 │ Create the trip,        │   │ Today's plan and map,   │   │ Settle up:              │
 │   invite people         │──▶│   offline               │──▶│   fewest payments       │
 │ Packing list:           │   │ Tick off my packing     │   │ Collect entries and     │
 │   who brings what       │   │   items                 │   │   photos                │
 │ Plan days, places       │   │ Note expenses in        │   │ Print journal from a    │
 │   and routes            │   │   seconds               │   │   template              │
 │ Plan the budget         │   │ Journal entries, photos │   │ Archive the trip        │
 └────────────▲────────────┘   └────────────▲────────────┘   └────────────▲────────────┘
              │                             │                             │
              ▼                             ▼                             ▼
 ┌─────────────────────────────────────────────────────────────────────────────────────┐
 │                                   One shared trip                                   │
 │         people · packing list · days and places · expenses · journal and photos     │
 └─────────────────────────────────────────────────────────────────────────────────────┘
```

The phone app works offline, because the best parts of a trip often have no
signal.

## What you can do

| Area | On the web (before the trip) | On the phone (during the trip) |
| --- | --- | --- |
| **Trip & people** | Create the trip, invite friends, see a trip overview with a countdown, packing progress and budget so far | "Today" screen with what's next |
| **Packing list** | Shared list by category; assign items to people; shared items (one per group) vs personal items (everyone brings their own); quantities, notes, deadlines; suggestions based on the activity (hiking, beach, skiing) and the weather; reusable list templates | Tick off your own items |
| **Itinerary & map** | Plan each day: places to visit, times, how you get between them, bookings and tickets; see every day's route on the map in its own colour | Follow today's plan and the map, offline |
| **Budget & expenses** | See every person's trip account and the fewest payments that settle the trip | Note an expense in seconds: what, how much, who paid, split between whom, photo of the receipt |
| **Journal** | Collect everyone's entries and photos and turn them into a printable travel journal from a template | Write about the day, add photos to a day or a place, mark the highlights |
| **Staying in sync** | Activity feed ("Tereza packed the power bank") and comments on items, places and days | Same feed, read on the go |

## A trip with TravelBuddy

**Four weeks before.** Jakub creates "Portugal: Lisbon and around" and invites
nine friends. He picks "city + coast" as the activities, and TravelBuddy
suggests a packing list. Everyone assigns themselves the shared items they'll
bring; the passport stays a personal item for all ten.

**Two weeks before.** The group plans four days on the web: Alfama on day 1,
Belém on day 2, a train to Sintra on day 3, the beach and the flight home on
day 4. Each day appears on the map as its own coloured route.

**Departure week.** The overview shows the list is 68 % packed, and Martin
still hasn't ticked his adapter. He gets a reminder.

**On the trip.** On the Sintra trail there is no signal, but the phone app
still shows today's stops and the map. Tereza pays for the group lunch and
notes it in ten seconds: 84 €, split between six. In the evening, everyone
writes a few lines about the day and adds photos.

**After the trip.** TravelBuddy shows that three transfers settle everything.
Jakub picks a journal template, arranges the pages and prints a book of the
trip for everyone.

## Who it is for and why it is different

TravelBuddy is for groups of friends, families and clubs – typically 4 to 15
people – going on a trip together, especially active trips such as hiking,
where part of the time is spent without signal. The **organiser** sets the
trip up; **members** plan with them and use the phone app on the way.

What sets it apart:

- **Built for the group, not one traveller.** Every item, place and expense
  belongs to the group and shows who is responsible.
- **One plan, two moments.** Planning happens on a big screen; the trip itself
  happens on a phone. Each part does its own job well, and both share the same
  trip.
- **Works offline.** The phone app keeps the whole trip on the device and
  records new things until it is back online.
- **From plan to memory.** The same trip that was planned becomes the journal:
  days, places and routes are already filled in, so people only add their
  words and photos.
- **Money without awkwardness.** Everyone has a trip account, and the app
  works out the fewest payments to settle up.

## Where we are and what comes next

A clickable prototype of the web Planner is being built now. A first version
already showed the shared packing list (assigning, filtering, checking off
your own items) and the itinerary with its map on sample data; it is being
rebuilt from scratch on these documents.

| Phase | What it brings |
| --- | --- |
| **1 · Web Planner prototype** ← *we are here* | Shown in a first version: shared packing list, itinerary with map. Next: overview and members; editing lists, days and places; budget and expenses; journal and printing |
| **2 · Phone app** | Offline trip and today view; itinerary and map on the go; expenses and trip accounts; journal text and photos; ticking own packing items |
| **3 · Real sharing** | Accounts and a backend; sync between web and phones; real map and GPS; several trips and an archive |

The phone app and real sharing between people come after the Planner
prototype. Until then, the prototype runs on sample data in a single browser.
