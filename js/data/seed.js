/**
 * TravelBuddy – sample data (the starting state of the demo). English.
 *
 * TB.seed.state()   → a FRESH deep copy of the whole starting state (store.js
 *                     uses it on first run and on "Reset sample data").
 * TB.seed.templates → trip templates offered on Home ("Start from a template").
 * TB.seed.activityItems → packing suggestions per activity (City, Beach…).
 *
 * The data model is the DRAFT shared model of docs/PROJECT.md §8a and is
 * documented in docs/TECH.md ("Data model"). Main shapes:
 *   user   { id, name, email, color }
 *   trip   { id, name, destination, dateFrom, dateTo, activities[], createdBy,
 *            members[{ userId, role: organiser|co-organiser|member, status: joined|invited }],
 *            settings{ membersCanEditPlan, inviteCode, inviteValidUntil },
 *            packing{ categories[{id,name}], items[{id,categoryId,name,description,assignees[],packedBy[]}],
 *                     suggestions[{id,name,description,categoryId,by,status: pending|approved|declined}] },
 *            places[{id,name,type,area,x,y}]  (x,y 0–100 on the schematic map),
 *            days[{id,date,title,description,stops[{id,time,placeId,title,description,note,
 *                  leg{km,minutes,mode: walk|transit|car|bike, via}|null}]}],
 *            budget{ currency, planned{category: amount}, expenses[{id,date,title,category,amount,paidBy,splitBetween[]}],
 *                    settlements[{id,from,to,amount,date}] },
 *            journal{ templateId, import, pages[], entries[{id,dayId,authorId,time,text}],
 *                     photos[{id,dayId,placeId,caption,scene,by}], highlights{dayId:{best,food,quote}} },
 *            planChange{ by, at, text, dismissedBy[] } | null,
 *            activity[{ id, at, userId, text }] }
 *   invitation { id, tripId, fromUserId, toUserId, status: pending|accepted|declined, at }
 */
window.TB = window.TB || {};
TB.seed = TB.seed || {};
(() => {
    const BASE = {
 "schema": 1,
 "users": [
  {
   "id": "u-jakub",
   "name": "Jakub Dvořák",
   "email": "jakub@example.com",
   "color": "#24563F"
  },
  {
   "id": "u-tereza",
   "name": "Tereza Svobodová",
   "email": "tereza@example.com",
   "color": "#A0632A"
  },
  {
   "id": "u-eliska",
   "name": "Eliška Černá",
   "email": "eliska@example.com",
   "color": "#3B7EA1"
  },
  {
   "id": "u-martin",
   "name": "Martin Procházka",
   "email": "martin@example.com",
   "color": "#8A5BB5"
  },
  {
   "id": "u-lucie",
   "name": "Lucie Kučerová",
   "email": "lucie@example.com",
   "color": "#C2477A"
  },
  {
   "id": "u-petr",
   "name": "Petr Veselý",
   "email": "petr@example.com",
   "color": "#23766C"
  },
  {
   "id": "u-anna",
   "name": "Anna Horáková",
   "email": "anna@example.com",
   "color": "#24563F"
  },
  {
   "id": "u-tomas",
   "name": "Tomáš Marek",
   "email": "tomas@example.com",
   "color": "#A0632A"
  },
  {
   "id": "u-klara",
   "name": "Klára Pokorná",
   "email": "klara@example.com",
   "color": "#3B7EA1"
  },
  {
   "id": "u-david",
   "name": "David Němec",
   "email": "david@example.com",
   "color": "#8A5BB5"
  }
 ],
 "trips": [
  {
   "id": "t-lisbon",
   "name": "Portugal: Lisbon and around",
   "destination": "Lisbon, Portugal",
   "dateFrom": "2026-06-12",
   "dateTo": "2026-06-15",
   "activities": [
    "city",
    "beach"
   ],
   "createdBy": "u-jakub",
   "members": [
    {
     "userId": "u-jakub",
     "role": "organiser",
     "status": "joined"
    },
    {
     "userId": "u-tereza",
     "role": "co-organiser",
     "status": "joined"
    },
    {
     "userId": "u-eliska",
     "role": "member",
     "status": "joined"
    },
    {
     "userId": "u-martin",
     "role": "member",
     "status": "joined"
    },
    {
     "userId": "u-lucie",
     "role": "member",
     "status": "joined"
    },
    {
     "userId": "u-petr",
     "role": "member",
     "status": "joined"
    },
    {
     "userId": "u-anna",
     "role": "member",
     "status": "joined"
    },
    {
     "userId": "u-tomas",
     "role": "member",
     "status": "joined"
    },
    {
     "userId": "u-klara",
     "role": "member",
     "status": "invited",
     "invitedAt": "2026-05-22"
    },
    {
     "userId": "u-david",
     "role": "member",
     "status": "invited",
     "invitedAt": "2026-05-22"
    }
   ],
   "settings": {
    "membersCanEditPlan": true,
    "inviteCode": "lis-7f3k",
    "inviteValidUntil": "2026-06-12"
   },
   "logistics": {
    "flight": "Flight TP1251 from Prague · Fri 12 Jun, lands 10:40. Meet at baggage claim."
   },
   "packing": null,
   "places": [
    {
     "id": "p-airport",
     "name": "Humberto Delgado Airport",
     "type": "transport",
     "area": "Lisbon",
     "x": 62,
     "y": 30
    },
    {
     "id": "p-hotel",
     "name": "Hotel Alfama Patio",
     "type": "stay",
     "area": "Lisbon",
     "x": 58,
     "y": 52
    },
    {
     "id": "p-alfama",
     "name": "Alfama",
     "type": "sight",
     "area": "Lisbon",
     "x": 61,
     "y": 56
    },
    {
     "id": "p-castelo",
     "name": "Castelo de São Jorge",
     "type": "sight",
     "area": "Lisbon",
     "x": 57,
     "y": 49
    },
    {
     "id": "p-timeout",
     "name": "Time Out Market",
     "type": "food",
     "area": "Lisbon",
     "x": 50,
     "y": 60
    },
    {
     "id": "p-jeronimos",
     "name": "Mosteiro dos Jerónimos",
     "type": "sight",
     "area": "Belém",
     "x": 40,
     "y": 61
    },
    {
     "id": "p-pasteis",
     "name": "Pastéis de Belém",
     "type": "food",
     "area": "Belém",
     "x": 38,
     "y": 60
    },
    {
     "id": "p-belem",
     "name": "Torre de Belém",
     "type": "sight",
     "area": "Belém",
     "x": 36,
     "y": 63
    },
    {
     "id": "p-tasca",
     "name": "Tasca do Chico",
     "type": "food",
     "area": "Lisbon",
     "x": 52,
     "y": 57
    },
    {
     "id": "p-rossio",
     "name": "Rossio station",
     "type": "transport",
     "area": "Lisbon",
     "x": 54,
     "y": 54
    },
    {
     "id": "p-pena",
     "name": "Palácio da Pena",
     "type": "sight",
     "area": "Sintra",
     "x": 14,
     "y": 30
    },
    {
     "id": "p-regaleira",
     "name": "Quinta da Regaleira",
     "type": "sight",
     "area": "Sintra",
     "x": 11,
     "y": 34
    },
    {
     "id": "p-roca",
     "name": "Cabo da Roca",
     "type": "nature",
     "area": "Coast",
     "x": 4,
     "y": 44
    },
    {
     "id": "p-cascais",
     "name": "Praia de Cascais",
     "type": "nature",
     "area": "Cascais",
     "x": 16,
     "y": 74
    },
    {
     "id": "p-monserrate",
     "name": "Monserrate Palace",
     "type": "sight",
     "area": "Sintra",
     "x": 8,
     "y": 32
    },
    {
     "id": "p-azenhas",
     "name": "Azenhas do Mar",
     "type": "nature",
     "area": "Coast",
     "x": 5,
     "y": 26
    }
   ],
   "days": [
    {
     "id": "d1",
     "date": "2026-06-12",
     "title": "Arrival and Alfama",
     "description": "Easy first day – check in, then explore the old town.",
     "stops": [
      {
       "id": "s1-1",
       "time": "10:40",
       "placeId": "p-airport",
       "title": "Arrival from Prague",
       "description": "Land, collect the bags and take the metro straight to the old town.",
       "note": "Flight TP1251, meet at baggage claim.",
       "leg": null
      },
      {
       "id": "s1-2",
       "time": "12:30",
       "placeId": "p-hotel",
       "title": "Drop the bags",
       "description": "Check in, drop the bags and freshen up – rooms are ready from 15:00.",
       "note": "",
       "leg": {
        "km": 8.0,
        "minutes": 20,
        "mode": "transit",
        "via": "metro"
       }
      },
      {
       "id": "s1-3",
       "time": "14:00",
       "placeId": "p-alfama",
       "title": "Walk through Alfama",
       "description": "Narrow lanes, tiled facades and miradouros; wear flat shoes.",
       "note": "",
       "leg": {
        "km": 0.5,
        "minutes": 6,
        "mode": "walk",
        "via": "walk"
       }
      },
      {
       "id": "s1-4",
       "time": "16:30",
       "placeId": "p-castelo",
       "title": "Castle and the view",
       "description": "Moorish castle with the best panorama of the city; allow 1.5 h.",
       "note": "Tickets online – the queue is long.",
       "leg": {
        "km": 0.6,
        "minutes": 10,
        "mode": "walk",
        "via": "walk"
       }
      },
      {
       "id": "s1-5",
       "time": "20:00",
       "placeId": "p-timeout",
       "title": "Dinner",
       "description": "Food hall with dozens of stalls – easy for a group of 10.",
       "note": "",
       "leg": {
        "km": 2.1,
        "minutes": 25,
        "mode": "walk",
        "via": "walk"
       }
      }
     ]
    },
    {
     "id": "d2",
     "date": "2026-06-13",
     "title": "Belém",
     "description": "Belém in the morning, fado in the evening – the most relaxed day.",
     "stops": [
      {
       "id": "s2-1",
       "time": "09:30",
       "placeId": "p-jeronimos",
       "title": "Jerónimos Monastery",
       "description": "16th-century monastery – the cloister is the highlight; allow 1 h.",
       "note": "",
       "leg": null
      },
      {
       "id": "s2-2",
       "time": "11:30",
       "placeId": "p-pasteis",
       "title": "Pastéis de nata tasting",
       "description": "The original custard tarts, still warm; take a box away.",
       "note": "Take away – the queue inside is long.",
       "leg": {
        "km": 0.2,
        "minutes": 3,
        "mode": "walk",
        "via": "walk"
       }
      },
      {
       "id": "s2-3",
       "time": "12:30",
       "placeId": "p-belem",
       "title": "Belém Tower and the river",
       "description": "Manueline fortress on the river; the tower interior is optional.",
       "note": "",
       "leg": {
        "km": 1.1,
        "minutes": 14,
        "mode": "walk",
        "via": "walk"
       }
      },
      {
       "id": "s2-4",
       "time": "21:00",
       "placeId": "p-tasca",
       "title": "Evening of fado",
       "description": "Small tavern with live fado; dinner is served before the music.",
       "note": "Booked for 10 at 21:00.",
       "leg": {
        "km": 7.5,
        "minutes": 25,
        "mode": "transit",
        "via": "tram"
       }
      }
     ]
    },
    {
     "id": "d3",
     "date": "2026-06-14",
     "title": "Trip to Sintra",
     "description": "Early start: train to Sintra, two palaces, sunset on the cliffs.",
     "stops": [
      {
       "id": "s3-1",
       "time": "08:15",
       "placeId": "p-rossio",
       "title": "Train to Sintra",
       "description": "Direct line from Rossio, about 40 min; buy the day tickets on arrival.",
       "note": "Viva Viagem tickets, about 40 min.",
       "leg": null
      },
      {
       "id": "s3-2",
       "time": "10:00",
       "placeId": "p-pena",
       "title": "Pena Palace",
       "description": "Colourful hilltop palace; book the timed entry and bus from the station.",
       "note": "Timed entry at 10:00.",
       "leg": {
        "km": 28.0,
        "minutes": 40,
        "mode": "transit",
        "via": "train + bus"
       }
      },
      {
       "id": "s3-3",
       "time": "13:30",
       "placeId": "p-regaleira",
       "title": "Quinta da Regaleira",
       "description": "Gardens, tunnels and the Initiation Well; allow 2 h.",
       "note": "",
       "leg": {
        "km": 3.2,
        "minutes": 12,
        "mode": "transit",
        "via": "bus"
       }
      },
      {
       "id": "s3-4",
       "time": "16:30",
       "placeId": "p-roca",
       "title": "Sunset at Cabo da Roca",
       "description": "Cliffs at the end of Europe – bring a jacket for the wind.",
       "note": "The westernmost point of mainland Europe.",
       "leg": {
        "km": 14.0,
        "minutes": 30,
        "mode": "transit",
        "via": "bus"
       }
      },
      {
       "id": "s3-5",
       "time": "19:30",
       "placeId": "p-hotel",
       "title": "Back to the hotel",
       "description": "Train back to Lisbon, then a short walk uphill to the hotel.",
       "note": "",
       "leg": {
        "km": 42.0,
        "minutes": 60,
        "mode": "transit",
        "via": "train"
       }
      }
     ]
    },
    {
     "id": "d4",
     "date": "2026-06-15",
     "title": "Cascais and departure",
     "description": "A slow morning by the sea, then home. Keep an eye on the flight time.",
     "stops": [
      {
       "id": "s4-1",
       "time": "09:00",
       "placeId": "p-hotel",
       "title": "Check-out, bags at reception",
       "description": "Leave the luggage at reception and check out by 11:00.",
       "note": "",
       "leg": null
      },
      {
       "id": "s4-2",
       "time": "10:30",
       "placeId": "p-cascais",
       "title": "Morning on the beach",
       "description": "Sandy bay with cafes along the promenade; a relaxed last morning.",
       "note": "",
       "leg": {
        "km": 32.0,
        "minutes": 40,
        "mode": "transit",
        "via": "train"
       }
      },
      {
       "id": "s4-3",
       "time": "15:00",
       "placeId": "p-hotel",
       "title": "Pick up the bags",
       "description": "Collect the bags and take the metro to the airport.",
       "note": "",
       "leg": {
        "km": 32.0,
        "minutes": 40,
        "mode": "transit",
        "via": "train"
       }
      },
      {
       "id": "s4-4",
       "time": "17:55",
       "placeId": "p-airport",
       "title": "Flight to Prague",
       "description": "Check-in desk opens 2 h before departure; Terminal 1.",
       "note": "Be at the airport by 16:00.",
       "leg": {
        "km": 8.0,
        "minutes": 20,
        "mode": "transit",
        "via": "metro"
       }
      }
     ]
    }
   ],
   "budget": {
    "currency": "EUR",
    "planned": {
     "accommodation": 1800,
     "transport": 1000,
     "food": 1000,
     "activities": 300,
     "other": 100
    },
    "expenses": [
     {
      "id": "e1",
      "date": "2026-03-02",
      "title": "Hotel Alfama Patio – deposit",
      "category": "accommodation",
      "amount": 1200,
      "paidBy": "u-jakub",
      "splitBetween": [
       "u-jakub",
       "u-tereza",
       "u-eliska",
       "u-martin",
       "u-lucie",
       "u-petr",
       "u-anna",
       "u-tomas",
       "u-klara",
       "u-david"
      ],
      "createdBy": "u-jakub"
     },
     {
      "id": "e2",
      "date": "2026-04-10",
      "title": "Lisboa Cards (10×)",
      "category": "transport",
      "amount": 700,
      "paidBy": "u-tereza",
      "splitBetween": [
       "u-jakub",
       "u-tereza",
       "u-eliska",
       "u-martin",
       "u-lucie",
       "u-petr",
       "u-anna",
       "u-tomas",
       "u-klara",
       "u-david"
      ],
      "createdBy": "u-tereza"
     },
     {
      "id": "e3",
      "date": "2026-05-02",
      "title": "Pena Palace tickets",
      "category": "activities",
      "amount": 140,
      "paidBy": "u-eliska",
      "splitBetween": [
       "u-jakub",
       "u-tereza",
       "u-eliska",
       "u-martin",
       "u-lucie",
       "u-petr",
       "u-anna",
       "u-tomas",
       "u-klara",
       "u-david"
      ],
      "createdBy": "u-eliska"
     },
     {
      "id": "e4",
      "date": "2026-05-05",
      "title": "Fado dinner – deposit",
      "category": "food",
      "amount": 200,
      "paidBy": "u-martin",
      "splitBetween": [
       "u-jakub",
       "u-tereza",
       "u-eliska",
       "u-martin",
       "u-lucie",
       "u-petr",
       "u-anna",
       "u-tomas",
       "u-klara",
       "u-david"
      ],
      "createdBy": "u-martin"
     },
     {
      "id": "e5",
      "date": "2026-05-12",
      "title": "Groceries for the hotel kitchen",
      "category": "food",
      "amount": 104,
      "paidBy": "u-lucie",
      "splitBetween": [
       "u-jakub",
       "u-tereza",
       "u-eliska",
       "u-martin",
       "u-lucie",
       "u-petr",
       "u-anna",
       "u-tomas",
       "u-klara",
       "u-david"
      ],
      "createdBy": "u-lucie"
     },
     {
      "id": "e6",
      "date": "2026-05-18",
      "title": "Sintra train tickets",
      "category": "transport",
      "amount": 96,
      "paidBy": "u-petr",
      "splitBetween": [
       "u-jakub",
       "u-tereza",
       "u-eliska",
       "u-martin",
       "u-lucie",
       "u-petr",
       "u-anna",
       "u-tomas"
      ],
      "createdBy": "u-petr"
     },
     {
      "id": "e7",
      "date": "2026-05-20",
      "title": "Time Out Market dinner (pre-booked)",
      "category": "food",
      "amount": 336,
      "paidBy": "u-anna",
      "splitBetween": [
       "u-jakub",
       "u-tereza",
       "u-eliska",
       "u-martin",
       "u-lucie",
       "u-petr",
       "u-anna",
       "u-tomas"
      ],
      "createdBy": "u-anna"
     },
     {
      "id": "e8",
      "date": "2026-05-21",
      "title": "Group lunch in Sintra (pre-paid)",
      "category": "food",
      "amount": 84,
      "paidBy": "u-tereza",
      "splitBetween": [
       "u-tereza",
       "u-jakub",
       "u-eliska",
       "u-lucie",
       "u-anna",
       "u-klara"
      ],
      "createdBy": "u-tereza"
     }
    ],
    "settlements": [{"id": "st1", "from": "u-tomas", "to": "u-jakub", "amount": 260.4, "date": "2026-05-10"}, {"id": "st2", "from": "u-klara", "to": "u-jakub", "amount": 240.4, "date": "2026-05-11"}, {"id": "st3", "from": "u-david", "to": "u-jakub", "amount": 226.4, "date": "2026-05-12"}, {"id": "st4", "from": "u-eliska", "to": "u-jakub", "amount": 56.4, "date": "2026-05-13"}, {"id": "st5", "from": "u-eliska", "to": "u-tereza", "amount": 78, "date": "2026-05-14"}, {"id": "st6", "from": "u-lucie", "to": "u-tereza", "amount": 170.4, "date": "2026-05-15"}, {"id": "st7", "from": "u-petr", "to": "u-tereza", "amount": 197.2, "date": "2026-05-16"}, {"id": "st8", "from": "u-petr", "to": "u-anna", "amount": 1.2, "date": "2026-05-17"}, {"id": "st9", "from": "u-martin", "to": "u-anna", "amount": 60.4, "date": "2026-05-18"}]
   },
   "journal": {
    "templateId": null,
    "import": null,
    "pages": [],
    "entries": [
     {
      "id": "j1",
      "dayId": "d1",
      "authorId": "u-jakub",
      "time": "22:40",
      "text": "We landed on time and the metro took us straight to the old town. Alfama is all stairs and tiles – Tereza counted 214 steps before dinner. The view from the castle at golden hour was worth every one of them."
     },
     {
      "id": "j2",
      "dayId": "d1",
      "authorId": "u-eliska",
      "time": "23:05",
      "text": "Time Out Market was perfect for ten hungry people: everyone found something. I am still thinking about the octopus."
     },
     {
      "id": "j3",
      "dayId": "d1",
      "authorId": "u-petr",
      "time": "23:30",
      "text": "First night, everyone tired and happy. The hotel patio has lemon trees."
     },
     {
      "id": "j4",
      "dayId": "d2",
      "authorId": "u-eliska",
      "time": "21:15",
      "text": "Jerónimos took our breath away – the cloister is lighter than any photo. Then the queue for pastéis: forty minutes, zero regrets."
     },
     {
      "id": "j5",
      "dayId": "d2",
      "authorId": "u-jakub",
      "time": "23:50",
      "text": "Fado at Tasca do Chico: a tiny room, candles, and a singer who made Anna cry. Nobody spoke on the way back."
     },
     {
      "id": "j6",
      "dayId": "d2",
      "authorId": "u-anna",
      "time": "23:58",
      "text": "I did not expect to understand fado without understanding a word. I did."
     },
     {
      "id": "j7",
      "dayId": "d3",
      "authorId": "u-tereza",
      "time": "20:30",
      "text": "Sintra in the fog looked like a fairy tale. Pena is even more colourful in real life, and the Initiation Well is pure magic."
     },
     {
      "id": "j8",
      "dayId": "d3",
      "authorId": "u-petr",
      "time": "22:10",
      "text": "Cabo da Roca: the wind almost took my hat. The sunset over the Atlantic was the best moment of the trip so far."
     },
     {
      "id": "j9",
      "dayId": "d4",
      "authorId": "u-lucie",
      "time": "14:20",
      "text": "A slow last morning on the beach in Cascais. Coffee, sand, and a little sadness that it is over."
     }
    ],
    "photos": [
     {
      "id": "ph1-1",
      "dayId": "d1",
      "placeId": "p-alfama",
      "caption": "Tram 28 up to Alfama",
      "scene": "tram",
      "by": "u-jakub"
     },
     {
      "id": "ph1-2",
      "dayId": "d1",
      "placeId": "p-alfama",
      "caption": "Azulejo tiles in Alfama",
      "scene": "tiles",
      "by": "u-tereza"
     },
     {
      "id": "ph1-3",
      "dayId": "d1",
      "placeId": "p-castelo",
      "caption": "View from the castle",
      "scene": "sea",
      "by": "u-eliska"
     },
     {
      "id": "ph1-4",
      "dayId": "d1",
      "placeId": "p-timeout",
      "caption": "Dinner at Time Out Market",
      "scene": "food",
      "by": "u-martin"
     },
     {
      "id": "ph1-5",
      "dayId": "d1",
      "placeId": "p-alfama",
      "caption": "Lanes of Alfama",
      "scene": "palace",
      "by": "u-lucie"
     },
     {
      "id": "ph1-6",
      "dayId": "d1",
      "placeId": "p-castelo",
      "caption": "Sunset over the Tagus",
      "scene": "sunset",
      "by": "u-petr"
     },
     {
      "id": "ph1-7",
      "dayId": "d1",
      "placeId": "p-alfama",
      "caption": "Tram 28 up to Alfama (2)",
      "scene": "castle",
      "by": "u-anna"
     },
     {
      "id": "ph1-8",
      "dayId": "d1",
      "placeId": "p-alfama",
      "caption": "Azulejo tiles in Alfama (2)",
      "scene": "street",
      "by": "u-tomas"
     },
     {
      "id": "ph1-9",
      "dayId": "d1",
      "placeId": "p-castelo",
      "caption": "View from the castle (2)",
      "scene": "tram",
      "by": "u-jakub"
     },
     {
      "id": "ph1-10",
      "dayId": "d1",
      "placeId": "p-timeout",
      "caption": "Dinner at Time Out Market (2)",
      "scene": "tiles",
      "by": "u-tereza"
     },
     {
      "id": "ph1-11",
      "dayId": "d1",
      "placeId": "p-alfama",
      "caption": "Lanes of Alfama (2)",
      "scene": "sea",
      "by": "u-eliska"
     },
     {
      "id": "ph1-12",
      "dayId": "d1",
      "placeId": "p-castelo",
      "caption": "Sunset over the Tagus (2)",
      "scene": "food",
      "by": "u-martin"
     },
     {
      "id": "ph2-1",
      "dayId": "d2",
      "placeId": "p-jeronimos",
      "caption": "Jerónimos cloister",
      "scene": "palace",
      "by": "u-lucie"
     },
     {
      "id": "ph2-2",
      "dayId": "d2",
      "placeId": "p-pasteis",
      "caption": "Pastéis de nata, still warm",
      "scene": "sunset",
      "by": "u-petr"
     },
     {
      "id": "ph2-3",
      "dayId": "d2",
      "placeId": "p-belem",
      "caption": "Torre de Belém",
      "scene": "castle",
      "by": "u-anna"
     },
     {
      "id": "ph2-4",
      "dayId": "d2",
      "placeId": "p-belem",
      "caption": "Along the river",
      "scene": "street",
      "by": "u-tomas"
     },
     {
      "id": "ph2-5",
      "dayId": "d2",
      "placeId": "p-tasca",
      "caption": "Fado night",
      "scene": "tram",
      "by": "u-jakub"
     },
     {
      "id": "ph2-6",
      "dayId": "d2",
      "placeId": "p-belem",
      "caption": "Tiles in Belém",
      "scene": "tiles",
      "by": "u-tereza"
     },
     {
      "id": "ph2-7",
      "dayId": "d2",
      "placeId": "p-jeronimos",
      "caption": "Jerónimos cloister (2)",
      "scene": "sea",
      "by": "u-eliska"
     },
     {
      "id": "ph2-8",
      "dayId": "d2",
      "placeId": "p-pasteis",
      "caption": "Pastéis de nata, still warm (2)",
      "scene": "food",
      "by": "u-martin"
     },
     {
      "id": "ph2-9",
      "dayId": "d2",
      "placeId": "p-belem",
      "caption": "Torre de Belém (2)",
      "scene": "palace",
      "by": "u-lucie"
     },
     {
      "id": "ph2-10",
      "dayId": "d2",
      "placeId": "p-belem",
      "caption": "Along the river (2)",
      "scene": "sunset",
      "by": "u-petr"
     },
     {
      "id": "ph2-11",
      "dayId": "d2",
      "placeId": "p-tasca",
      "caption": "Fado night (2)",
      "scene": "castle",
      "by": "u-anna"
     },
     {
      "id": "ph2-12",
      "dayId": "d2",
      "placeId": "p-belem",
      "caption": "Tiles in Belém (2)",
      "scene": "street",
      "by": "u-tomas"
     },
     {
      "id": "ph2-13",
      "dayId": "d2",
      "placeId": "p-jeronimos",
      "caption": "Jerónimos cloister (3)",
      "scene": "tram",
      "by": "u-jakub"
     },
     {
      "id": "ph2-14",
      "dayId": "d2",
      "placeId": "p-pasteis",
      "caption": "Pastéis de nata, still warm (3)",
      "scene": "tiles",
      "by": "u-tereza"
     },
     {
      "id": "ph3-1",
      "dayId": "d3",
      "placeId": "p-pena",
      "caption": "Pena Palace in the fog",
      "scene": "sea",
      "by": "u-eliska"
     },
     {
      "id": "ph3-2",
      "dayId": "d3",
      "placeId": "p-regaleira",
      "caption": "Initiation Well",
      "scene": "food",
      "by": "u-martin"
     },
     {
      "id": "ph3-3",
      "dayId": "d3",
      "placeId": "p-roca",
      "caption": "Cliffs at Cabo da Roca",
      "scene": "palace",
      "by": "u-lucie"
     },
     {
      "id": "ph3-4",
      "dayId": "d3",
      "placeId": "p-roca",
      "caption": "Sunset at the end of Europe",
      "scene": "sunset",
      "by": "u-petr"
     },
     {
      "id": "ph3-5",
      "dayId": "d3",
      "placeId": "p-rossio",
      "caption": "Train to Sintra",
      "scene": "castle",
      "by": "u-anna"
     },
     {
      "id": "ph3-6",
      "dayId": "d3",
      "placeId": "p-regaleira",
      "caption": "Regaleira gardens",
      "scene": "street",
      "by": "u-tomas"
     },
     {
      "id": "ph3-7",
      "dayId": "d3",
      "placeId": "p-pena",
      "caption": "Pena Palace in the fog (2)",
      "scene": "tram",
      "by": "u-jakub"
     },
     {
      "id": "ph3-8",
      "dayId": "d3",
      "placeId": "p-regaleira",
      "caption": "Initiation Well (2)",
      "scene": "tiles",
      "by": "u-tereza"
     },
     {
      "id": "ph3-9",
      "dayId": "d3",
      "placeId": "p-roca",
      "caption": "Cliffs at Cabo da Roca (2)",
      "scene": "sea",
      "by": "u-eliska"
     },
     {
      "id": "ph3-10",
      "dayId": "d3",
      "placeId": "p-roca",
      "caption": "Sunset at the end of Europe (2)",
      "scene": "food",
      "by": "u-martin"
     },
     {
      "id": "ph3-11",
      "dayId": "d3",
      "placeId": "p-rossio",
      "caption": "Train to Sintra (2)",
      "scene": "palace",
      "by": "u-lucie"
     },
     {
      "id": "ph3-12",
      "dayId": "d3",
      "placeId": "p-regaleira",
      "caption": "Regaleira gardens (2)",
      "scene": "sunset",
      "by": "u-petr"
     },
     {
      "id": "ph3-13",
      "dayId": "d3",
      "placeId": "p-pena",
      "caption": "Pena Palace in the fog (3)",
      "scene": "castle",
      "by": "u-anna"
     },
     {
      "id": "ph3-14",
      "dayId": "d3",
      "placeId": "p-regaleira",
      "caption": "Initiation Well (3)",
      "scene": "street",
      "by": "u-tomas"
     },
     {
      "id": "ph4-1",
      "dayId": "d4",
      "placeId": "p-cascais",
      "caption": "Cascais beach",
      "scene": "tram",
      "by": "u-jakub"
     },
     {
      "id": "ph4-2",
      "dayId": "d4",
      "placeId": "p-cascais",
      "caption": "Last coffee by the sea",
      "scene": "tiles",
      "by": "u-tereza"
     },
     {
      "id": "ph4-3",
      "dayId": "d4",
      "placeId": "p-hotel",
      "caption": "Packing up",
      "scene": "sea",
      "by": "u-eliska"
     },
     {
      "id": "ph4-4",
      "dayId": "d4",
      "placeId": "p-airport",
      "caption": "Goodbye, Lisbon",
      "scene": "food",
      "by": "u-martin"
     },
     {
      "id": "ph4-5",
      "dayId": "d4",
      "placeId": "p-cascais",
      "caption": "Cascais beach (2)",
      "scene": "palace",
      "by": "u-lucie"
     },
     {
      "id": "ph4-6",
      "dayId": "d4",
      "placeId": "p-cascais",
      "caption": "Last coffee by the sea (2)",
      "scene": "sunset",
      "by": "u-petr"
     }
    ],
    "highlights": {
     "d1": {
      "best": "The castle at golden hour",
      "food": "Octopus at Time Out Market",
      "quote": "\"214 steps and counting.\" – Tereza"
     },
     "d2": {
      "best": "Silence after the fado",
      "food": "Pastéis de nata, still warm",
      "quote": "\"I understood every word.\" – Anna"
     },
     "d3": {
      "best": "Sunset at Cabo da Roca",
      "food": "Travesseiros in Sintra",
      "quote": "\"Hold on to your hat!\" – Petr"
     },
     "d4": {
      "best": "Last coffee by the sea",
      "food": "Grilled sardines",
      "quote": "\"Same time next year?\" – Lucie"
     }
    }
   },
   "planChange": {
    "by": "u-tereza",
    "at": "2026-05-24T08:10",
    "text": "Cabo da Roca moved to 16:30",
    "dismissedBy": []
   },
   "activity": [
    {
     "id": "a1",
     "at": "2026-05-24T10:12",
     "userId": "u-tereza",
     "text": "packed the power bank"
    },
    {
     "id": "a2",
     "at": "2026-05-24T07:40",
     "userId": "u-martin",
     "text": "added a stop: Cabo da Roca at sunset"
    },
    {
     "id": "a3",
     "at": "2026-05-23T18:05",
     "userId": "u-petr",
     "text": "paid 96 € for Sintra train tickets"
    },
    {
     "id": "a4",
     "at": "2026-05-23T09:30",
     "userId": "u-eliska",
     "text": "joined the trip"
    },
    {
     "id": "a5",
     "at": "2026-05-22T20:00",
     "userId": "u-jakub",
     "text": "invited Klára and David"
    }
   ]
  },
  {
   "id": "t-krkonose",
   "name": "Krkonoše hike",
   "destination": "Krkonoše, Czechia",
   "dateFrom": "2026-07-03",
   "dateTo": "2026-07-05",
   "activities": [
    "hiking"
   ],
   "createdBy": "u-jakub",
   "members": [
    {
     "userId": "u-jakub",
     "role": "organiser",
     "status": "joined"
    },
    {
     "userId": "u-lucie",
     "role": "member",
     "status": "joined"
    },
    {
     "userId": "u-petr",
     "role": "member",
     "status": "joined"
    },
    {
     "userId": "u-tomas",
     "role": "member",
     "status": "joined"
    },
    {
     "userId": "u-anna",
     "role": "member",
     "status": "joined"
    },
    {
     "userId": "u-david",
     "role": "member",
     "status": "joined"
    }
   ],
   "settings": {
    "membersCanEditPlan": true,
    "inviteCode": "krko-2k9q",
    "inviteValidUntil": "2026-07-03"
   },
   "packing": {
    "categories": [
     {
      "id": "c-gear",
      "name": "Gear"
     },
     {
      "id": "c-clothes",
      "name": "Clothing"
     }
    ],
    "items": [
     {
      "id": "k1",
      "categoryId": "c-gear",
      "name": "Hiking boots",
      "description": "Broken-in, waterproof.",
      "assignees": [
       "u-jakub"
      ],
      "packedBy": [
       "u-jakub"
      ]
     },
     {
      "id": "k2",
      "categoryId": "c-gear",
      "name": "Map of Krkonoše",
      "description": "Paper map, 1:50 000.",
      "assignees": [
       "u-petr"
      ],
      "packedBy": []
     },
     {
      "id": "k3",
      "categoryId": "c-clothes",
      "name": "Rain jacket",
      "description": "",
      "assignees": [
       "u-jakub"
      ],
      "packedBy": []
     },
     {
      "id": "k4",
      "categoryId": "c-gear",
      "name": "Stove and gas",
      "description": "For lunch on the ridge.",
      "assignees": [
       "u-tomas"
      ],
      "packedBy": []
     }
    ],
    "suggestions": []
   },
   "places": [],
   "days": [],
   "budget": {
    "currency": "EUR",
    "planned": {},
    "expenses": [],
    "settlements": []
   },
   "journal": {
    "templateId": null,
    "import": null,
    "pages": [],
    "entries": [],
    "photos": [],
    "highlights": {}
   },
   "planChange": null,
   "activity": []
  },
  {
   "id": "t-dolomites",
   "name": "Ski week in Dolomites",
   "destination": "Val Gardena, Italy",
   "dateFrom": "2027-02-06",
   "dateTo": "2027-02-13",
   "activities": [
    "skiing"
   ],
   "createdBy": "u-martin",
   "members": [
    {
     "userId": "u-martin",
     "role": "organiser",
     "status": "joined"
    },
    {
     "userId": "u-jakub",
     "role": "member",
     "status": "invited"
    },
    {
     "userId": "u-petr",
     "role": "member",
     "status": "joined"
    },
    {
     "userId": "u-tomas",
     "role": "member",
     "status": "joined"
    }
   ],
   "settings": {
    "membersCanEditPlan": true,
    "inviteCode": "dolo-2k9q",
    "inviteValidUntil": "2027-02-06"
   },
   "packing": {
    "categories": [
     {
      "id": "c-gear",
      "name": "Gear"
     },
     {
      "id": "c-clothes",
      "name": "Clothing"
     }
    ],
    "items": [],
    "suggestions": []
   },
   "places": [],
   "days": [],
   "budget": {
    "currency": "EUR",
    "planned": {},
    "expenses": [],
    "settlements": []
   },
   "journal": {
    "templateId": null,
    "import": null,
    "pages": [],
    "entries": [],
    "photos": [],
    "highlights": {}
   },
   "planChange": null,
   "activity": []
  },
  {
   "id": "t-sumava",
   "name": "Šumava weekend",
   "destination": "Šumava, Czechia",
   "dateFrom": "2025-09-12",
   "dateTo": "2025-09-14",
   "activities": [
    "hiking"
   ],
   "createdBy": "u-jakub",
   "members": [
    {
     "userId": "u-jakub",
     "role": "organiser",
     "status": "joined"
    },
    {
     "userId": "u-tereza",
     "role": "member",
     "status": "joined"
    },
    {
     "userId": "u-eliska",
     "role": "member",
     "status": "joined"
    },
    {
     "userId": "u-lucie",
     "role": "member",
     "status": "joined"
    },
    {
     "userId": "u-petr",
     "role": "member",
     "status": "joined"
    },
    {
     "userId": "u-anna",
     "role": "member",
     "status": "joined"
    },
    {
     "userId": "u-tomas",
     "role": "member",
     "status": "joined"
    }
   ],
   "settings": {
    "membersCanEditPlan": true,
    "inviteCode": "suma-2k9q",
    "inviteValidUntil": "2025-09-12"
   },
   "packing": {
    "categories": [
     {
      "id": "c-gear",
      "name": "Gear"
     },
     {
      "id": "c-clothes",
      "name": "Clothing"
     }
    ],
    "items": [],
    "suggestions": []
   },
   "places": [],
   "days": [],
   "budget": {
    "currency": "EUR",
    "planned": {},
    "expenses": [],
    "settlements": []
   },
   "journal": {
    "templateId": "classic",
    "import": {},
    "pages": [],
    "entries": [],
    "photos": [],
    "highlights": {},
    "printedAt": "2025-10-02"
   },
   "planChange": null,
   "activity": []
  },
  {
   "id": "t-croatia",
   "name": "Croatia sailing",
   "destination": "Split, Croatia",
   "dateFrom": "2025-07-05",
   "dateTo": "2025-07-12",
   "activities": [
    "beach"
   ],
   "createdBy": "u-tereza",
   "members": [
    {
     "userId": "u-tereza",
     "role": "organiser",
     "status": "joined"
    },
    {
     "userId": "u-jakub",
     "role": "member",
     "status": "joined"
    },
    {
     "userId": "u-eliska",
     "role": "member",
     "status": "joined"
    },
    {
     "userId": "u-martin",
     "role": "member",
     "status": "joined"
    },
    {
     "userId": "u-lucie",
     "role": "member",
     "status": "joined"
    },
    {
     "userId": "u-petr",
     "role": "member",
     "status": "joined"
    },
    {
     "userId": "u-anna",
     "role": "member",
     "status": "joined"
    },
    {
     "userId": "u-klara",
     "role": "member",
     "status": "joined"
    }
   ],
   "settings": {
    "membersCanEditPlan": true,
    "inviteCode": "croa-2k9q",
    "inviteValidUntil": "2025-07-05"
   },
   "packing": {
    "categories": [
     {
      "id": "c-gear",
      "name": "Gear"
     },
     {
      "id": "c-clothes",
      "name": "Clothing"
     }
    ],
    "items": [],
    "suggestions": []
   },
   "places": [],
   "days": [],
   "budget": {
    "currency": "EUR",
    "planned": {},
    "expenses": [],
    "settlements": []
   },
   "journal": {
    "templateId": null,
    "import": null,
    "pages": [],
    "entries": [],
    "photos": [
     {
      "id": "cr0",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr1",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr2",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr3",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr4",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr5",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr6",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr7",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr8",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr9",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr10",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr11",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr12",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr13",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr14",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr15",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr16",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr17",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr18",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr19",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr20",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr21",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr22",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr23",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr24",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr25",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr26",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr27",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr28",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr29",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr30",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr31",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr32",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr33",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr34",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr35",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr36",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr37",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr38",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr39",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr40",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr41",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr42",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr43",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr44",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr45",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr46",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr47",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr48",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr49",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr50",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr51",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr52",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr53",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr54",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr55",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr56",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr57",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr58",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr59",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr60",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr61",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr62",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr63",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr64",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr65",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr66",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr67",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr68",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr69",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr70",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr71",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr72",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr73",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr74",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr75",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr76",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr77",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr78",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr79",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr80",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr81",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr82",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr83",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr84",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr85",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr86",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr87",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr88",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr89",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr90",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr91",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr92",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr93",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr94",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr95",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr96",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr97",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr98",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr99",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr100",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr101",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr102",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr103",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr104",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr105",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr106",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr107",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr108",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr109",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr110",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr111",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr112",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr113",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr114",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr115",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr116",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr117",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr118",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr119",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr120",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr121",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr122",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr123",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr124",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr125",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr126",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr127",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr128",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr129",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr130",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr131",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr132",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr133",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr134",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr135",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr136",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr137",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr138",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr139",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr140",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr141",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr142",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr143",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr144",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr145",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr146",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr147",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr148",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr149",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr150",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr151",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr152",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr153",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr154",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr155",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr156",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr157",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr158",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr159",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr160",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr161",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr162",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr163",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr164",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr165",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr166",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr167",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr168",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr169",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr170",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr171",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr172",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr173",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr174",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr175",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr176",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr177",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr178",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr179",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr180",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr181",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr182",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr183",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr184",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr185",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr186",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr187",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr188",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr189",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr190",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr191",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr192",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr193",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr194",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr195",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr196",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr197",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr198",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr199",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr200",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr201",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr202",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr203",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr204",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr205",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr206",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr207",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr208",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr209",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr210",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr211",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr212",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     },
     {
      "id": "cr213",
      "dayId": null,
      "placeId": null,
      "caption": "Sailing",
      "scene": "sea",
      "by": "u-tereza"
     }
    ],
    "highlights": {}
   },
   "planChange": null,
   "activity": []
  }
 ],
 "invitations": [
  {
   "id": "inv1",
   "tripId": "t-dolomites",
   "fromUserId": "u-martin",
   "toUserId": "u-jakub",
   "status": "pending",
   "at": "2026-05-20"
  },
  {
   "id": "inv2",
   "tripId": "t-lisbon",
   "fromUserId": "u-jakub",
   "toUserId": "u-klara",
   "status": "pending",
   "at": "2026-05-22"
  },
  {
   "id": "inv3",
   "tripId": "t-lisbon",
   "fromUserId": "u-jakub",
   "toUserId": "u-david",
   "status": "pending",
   "at": "2026-05-22"
  }
 ]
};
    TB.seed.templates = [{"id": "tpl-city", "name": "City weekend", "days": 3, "activities": ["city"], "items": ["Walking shoes", "Power bank", "Travel adapter", "City map", "Reusable water bottle", "Day pack"], "color": "#3B7EA1"}, {"id": "tpl-hike", "name": "Hiking weekend", "days": 2, "activities": ["hiking"], "items": ["Hiking boots", "Rain jacket", "First-aid kit", "Headlamp", "Water bottle", "Snacks"], "color": "#24563F"}, {"id": "tpl-beach", "name": "Beach week", "days": 7, "activities": ["beach"], "items": ["Sunscreen", "Swimwear", "Beach towel", "Snorkel set", "Sunglasses", "Hat"], "color": "#D9822B"}, {"id": "tpl-ski", "name": "Ski trip", "days": 5, "activities": ["skiing"], "items": ["Ski goggles", "Thermal layers", "Gloves", "Helmet", "Lip balm", "Ski pass budget"], "color": "#8A5BB5"}];
    TB.seed.activityItems = {"city": ["Walking shoes", "Power bank", "Travel adapter", "Day pack"], "beach": ["Sunscreen", "Swimwear", "Beach towel", "Sunglasses"], "hiking": ["Hiking boots", "Rain jacket", "First-aid kit", "Headlamp"], "skiing": ["Ski goggles", "Thermal layers", "Gloves", "Helmet"], "camping": ["Tent", "Sleeping bag", "Head torch", "Camping stove"], "road": ["Driving licence", "Phone mount", "Car charger", "Snacks for the road"]};
    TB.seed.state = () => {
        const s = JSON.parse(JSON.stringify(BASE));
        const packing = JSON.parse(JSON.stringify(TB.seed.packing));
        packing.suggestions = [{ id: 'sg1', name: 'Portable speaker', description: 'For the evenings on the hotel patio.', categoryId: 'electronics', by: 'u-anna', status: 'pending' }];
        s.trips.find((t) => t.id === 't-lisbon').packing = packing;
        return s;
    };
})();
