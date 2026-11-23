/**
 * TravelBuddy - mock users who can be assigned to packing-list items.
 *
 * Shape: { id, name, role, color, avatar? }
 *   role    shown under the name (e.g. "Admin", "Traveler", "Editor")
 *   color   background of the initials avatar
 *   avatar  optional image URL; when present it is shown instead of initials
 *
 * currentUserId: the signed-in user (the "Moje" view of the packing list shows their items).
 *
 * Replace with real users from an API; nothing else needs to change.
 */
window.TravelBuddy = window.TravelBuddy || {};
window.TravelBuddy.data = window.TravelBuddy.data || {};

window.TravelBuddy.data.users = [
    { id: 'u-tereza',  name: 'Tereza Svobodová',  role: 'Admin',    color: '#7c3aed' },
    { id: 'u-jakub',   name: 'Jakub Dvořák',      role: 'Traveler', color: '#0891b2' },
    { id: 'u-eliska',  name: 'Eliška Černá',      role: 'Editor',   color: '#db2777' },
    { id: 'u-martin',  name: 'Martin Procházka',  role: 'Traveler', color: '#ea580c' },
    { id: 'u-lucie',   name: 'Lucie Kučerová',    role: 'Traveler', color: '#16a34a' },
    { id: 'u-petr',    name: 'Petr Veselý',       role: 'Editor',   color: '#2563eb' },
    { id: 'u-anna',    name: 'Anna Horáková',     role: 'Traveler', color: '#ca8a04' },
    { id: 'u-tomas',   name: 'Tomáš Marek',       role: 'Traveler', color: '#4f46e5' },
    { id: 'u-klara',   name: 'Klára Pokorná',     role: 'Traveler', color: '#be123c' },
    { id: 'u-david',   name: 'David Němec',       role: 'Admin',    color: '#0f766e' }
];

// the signed-in user (until there is a real login)
window.TravelBuddy.data.currentUserId = 'u-jakub';
