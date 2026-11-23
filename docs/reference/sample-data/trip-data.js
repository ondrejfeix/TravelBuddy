/**
 * TravelBuddy - mock trip: places and the day-by-day plan.
 * Read-only for now (nothing is saved). Used by "Itinerář" (itinerary.html):
 * the timeline and the map beside it read the same places, so a stop in the
 * plan and a pin on the map are the same place.
 *
 *   trip      { id, name, dateFrom, dateTo }            dates as 'YYYY-MM-DD'
 *   places    [{ id, name, type, area, x, y, note? }]
 *             type  'stay' | 'sight' | 'food' | 'transport' | 'nature'
 *             area  part of the trip shown under the name (e.g. 'Lisabon')
 *             x, y  position on the schematic map, 0-100 (% of its width /
 *                   height; 0,0 = top left). Not real coordinates.
 *   days      [{ id, date, title, stops: [...] }]
 *             stop  { id, time, placeId, title, note? }
 *                   time    'HH:MM' (24 h)
 *                   placeId one of places[].id
 *
 * Replace with real data from an API; the pages only read these arrays.
 */
window.TravelBuddy = window.TravelBuddy || {};
window.TravelBuddy.data = window.TravelBuddy.data || {};

window.TravelBuddy.data.trip = {
    id: 'trip-portugal',
    name: 'Portugalsko: Lisabon a okolí',
    dateFrom: '2026-06-12',
    dateTo: '2026-06-15'
};

window.TravelBuddy.data.places = [
    { id: 'p-airport',   name: 'Letiště Humberto Delgado', type: 'transport', area: 'Lisabon', x: 62, y: 30, note: 'Metro červená linka do centra, cca 25 min.' },
    { id: 'p-hotel',     name: 'Hotel Alfama Patio',       type: 'stay',      area: 'Lisabon', x: 58, y: 52, note: 'Check-in od 14:00, recepce 24/7.' },
    { id: 'p-alfama',    name: 'Čtvrť Alfama',             type: 'sight',     area: 'Lisabon', x: 61, y: 56 },
    { id: 'p-castelo',   name: 'Castelo de São Jorge',     type: 'sight',     area: 'Lisabon', x: 57, y: 49, note: 'Vstupenky online, fronta bývá dlouhá.' },
    { id: 'p-timeout',   name: 'Time Out Market',          type: 'food',      area: 'Lisabon', x: 50, y: 60 },
    { id: 'p-belem',     name: 'Torre de Belém',           type: 'sight',     area: 'Belém',   x: 36, y: 63 },
    { id: 'p-pasteis',   name: 'Pastéis de Belém',         type: 'food',      area: 'Belém',   x: 38, y: 60, note: 'Bereme s sebou, uvnitř se čeká.' },
    { id: 'p-jeronimos', name: 'Klášter Jerónimos',        type: 'sight',     area: 'Belém',   x: 40, y: 61 },
    { id: 'p-rossio',    name: 'Nádraží Rossio',           type: 'transport', area: 'Lisabon', x: 54, y: 54 },
    { id: 'p-pena',      name: 'Palác Pena',               type: 'sight',     area: 'Sintra',  x: 14, y: 30, note: 'Časová vstupenka na 10:00.' },
    { id: 'p-regaleira', name: 'Quinta da Regaleira',      type: 'sight',     area: 'Sintra',  x: 11, y: 34 },
    { id: 'p-roca',      name: 'Cabo da Roca',             type: 'nature',    area: 'Pobřeží', x: 4,  y: 44, note: 'Nejzápadnější bod pevninské Evropy.' },
    { id: 'p-cascais',   name: 'Cascais – pláž',           type: 'nature',    area: 'Cascais', x: 16, y: 74 },
    { id: 'p-tasca',     name: 'Tasca do Chico (fado)',    type: 'food',      area: 'Lisabon', x: 52, y: 57, note: 'Rezervace na 21:00 pro 10 lidí.' }
];

window.TravelBuddy.data.days = [
    {
        id: 'd1', date: '2026-06-12', title: 'Přílet a Alfama',
        stops: [
            { id: 's1-1', time: '10:40', placeId: 'p-airport', title: 'Přílet z Prahy', note: 'Let TP1251, sraz u výdeje zavazadel.' },
            { id: 's1-2', time: '12:30', placeId: 'p-hotel',   title: 'Odložení zavazadel v hotelu' },
            { id: 's1-3', time: '14:00', placeId: 'p-alfama',  title: 'Procházka Alfamou' },
            { id: 's1-4', time: '16:30', placeId: 'p-castelo', title: 'Hrad a výhled na město' },
            { id: 's1-5', time: '20:00', placeId: 'p-timeout', title: 'Večeře v Time Out Market' }
        ]
    },
    {
        id: 'd2', date: '2026-06-13', title: 'Belém',
        stops: [
            { id: 's2-1', time: '09:30', placeId: 'p-jeronimos', title: 'Klášter Jerónimos' },
            { id: 's2-2', time: '11:30', placeId: 'p-pasteis',   title: 'Ochutnávka pastéis de nata' },
            { id: 's2-3', time: '12:30', placeId: 'p-belem',     title: 'Torre de Belém a nábřeží' },
            { id: 's2-4', time: '21:00', placeId: 'p-tasca',     title: 'Večer s fadem', note: 'Kdo nechce fado, sejdeme se po 23:00 v hotelu.' }
        ]
    },
    {
        id: 'd3', date: '2026-06-14', title: 'Výlet do Sintry',
        stops: [
            { id: 's3-1', time: '08:15', placeId: 'p-rossio',    title: 'Vlak do Sintry', note: 'Jízdenky Viva Viagem, cca 40 min.' },
            { id: 's3-2', time: '10:00', placeId: 'p-pena',      title: 'Palác Pena' },
            { id: 's3-3', time: '13:30', placeId: 'p-regaleira', title: 'Quinta da Regaleira' },
            { id: 's3-4', time: '16:30', placeId: 'p-roca',      title: 'Západ slunce na Cabo da Roca' },
            { id: 's3-5', time: '19:30', placeId: 'p-hotel',     title: 'Návrat do hotelu' }
        ]
    },
    {
        id: 'd4', date: '2026-06-15', title: 'Cascais a odlet',
        stops: [
            { id: 's4-1', time: '09:00', placeId: 'p-hotel',   title: 'Check-out, zavazadla na recepci' },
            { id: 's4-2', time: '10:30', placeId: 'p-cascais', title: 'Dopoledne na pláži v Cascais' },
            { id: 's4-3', time: '15:00', placeId: 'p-hotel',   title: 'Vyzvednutí zavazadel' },
            { id: 's4-4', time: '17:55', placeId: 'p-airport', title: 'Odlet do Prahy', note: 'Na letišti nejpozději v 16:00.' }
        ]
    }
];
