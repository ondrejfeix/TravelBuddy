/**
 * TravelBuddy – derived numbers. Pure functions of the data (no DOM, no saving),
 * so every page shows the same figures.
 *
 * Packing
 *   TB.calc.itemStatus(item)         { state: 'full'|'partial'|'none'|'unassigned', done, total }
 *                                    packed = ALL assignees packed it; unassigned = never packed
 *   TB.calc.canCheck(item, uid)      only assignees can tick their own check
 *   TB.calc.packing(trip, uid)       { total, packed, pct, mine, minePacked, minePct, unassigned }
 *   TB.calc.packedFor(trip, uid)     { assigned, packed } for one person
 * Budget (amounts in the trip currency)
 *   TB.calc.spent(trip) / planned(trip)
 *   TB.calc.spentByCategory(trip)    { accommodation: 1200, … }
 *   TB.calc.share(trip, uid)         what uid's part of all expenses is
 *   TB.calc.paid(trip, uid)          what uid paid
 *   TB.calc.balances(trip)           { uid: paid − share ± settlements } (sum ≈ 0)
 *   TB.calc.settleUp(trip)           fewest transfers [{ from, to, amount }]
 *   TB.calc.CATEGORIES               [{ id, label }]
 * Itinerary
 *   TB.calc.place(trip, id)
 *   TB.calc.legEstimate(a, b)        { km, minutes, mode, via } from map coordinates
 *   TB.calc.dayKm(day) / dayMinutes(day)
 *   TB.calc.dayColor(i)              'var(--color-day-N)' for day index i (0-based)
 *   TB.calc.dayIndex(trip, dayId)
 *   TB.calc.modeLabel(mode)          'walk' → 'Walk'
 * Trip
 *   TB.calc.tripState(trip)          'upcoming' | 'ongoing' | 'past'
 *   TB.calc.daysToGo(trip)           whole days from demo-today to dateFrom
 *   TB.calc.tripDays(trip)           number of days from dateFrom to dateTo
 */
TB.calc = (() => {
    const U = TB.util;
    const round2 = (n) => Math.round(n * 100) / 100;

    function itemStatus(item) {
        const a = item.assignees || [];
        if (!a.length) return { state: 'unassigned', done: 0, total: 0 };
        const done = a.filter((u) => (item.packedBy || []).includes(u)).length;
        return { state: done === a.length ? 'full' : done ? 'partial' : 'none', done, total: a.length };
    }
    const canCheck = (item, uid) => (item.assignees || []).includes(uid);
    function packing(trip, uid) {
        const items = trip.packing.items;
        const packed = items.filter((i) => itemStatus(i).state === 'full').length;
        const mine = items.filter((i) => canCheck(i, uid));
        const minePacked = mine.filter((i) => (i.packedBy || []).includes(uid)).length;
        const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
        return { total: items.length, packed, pct: pct(packed, items.length), mine: mine.length, minePacked, minePct: pct(minePacked, mine.length), unassigned: items.filter((i) => !(i.assignees || []).length).length };
    }
    function packedFor(trip, uid) {
        const mine = trip.packing.items.filter((i) => canCheck(i, uid));
        return { assigned: mine.length, packed: mine.filter((i) => (i.packedBy || []).includes(uid)).length };
    }

    const CATEGORIES = [
        { id: 'accommodation', label: 'Accommodation' }, { id: 'transport', label: 'Transport' },
        { id: 'food', label: 'Food' }, { id: 'activities', label: 'Activities' }, { id: 'other', label: 'Other' }
    ];
    const spent = (t) => round2(t.budget.expenses.reduce((a, e) => a + Number(e.amount || 0), 0));
    const planned = (t) => round2(Object.values(t.budget.planned || {}).reduce((a, v) => a + Number(v || 0), 0));
    function spentByCategory(t) {
        const out = {}; CATEGORIES.forEach((c) => { out[c.id] = 0; });
        t.budget.expenses.forEach((e) => { out[e.category] = round2((out[e.category] || 0) + Number(e.amount || 0)); });
        return out;
    }
    const shareOfExpense = (e, uid) => ((e.splitBetween || []).includes(uid) ? Number(e.amount) / e.splitBetween.length : 0);
    const share = (t, uid) => round2(t.budget.expenses.reduce((a, e) => a + shareOfExpense(e, uid), 0));
    const paid = (t, uid) => round2(t.budget.expenses.filter((e) => e.paidBy === uid).reduce((a, e) => a + Number(e.amount), 0));
    function balances(t) {
        const b = {};
        t.members.forEach((m) => { b[m.userId] = 0; });
        t.budget.expenses.forEach((e) => {
            b[e.paidBy] = (b[e.paidBy] || 0) + Number(e.amount);
            (e.splitBetween || []).forEach((u) => { b[u] = (b[u] || 0) - Number(e.amount) / e.splitBetween.length; });
        });
        (t.budget.settlements || []).forEach((s) => {
            b[s.from] = (b[s.from] || 0) + Number(s.amount);
            b[s.to] = (b[s.to] || 0) - Number(s.amount);
        });
        Object.keys(b).forEach((k) => { b[k] = round2(b[k]); });
        return b;
    }
    // greedy: biggest debtor pays biggest creditor – at most n−1 transfers
    function settleUp(t) {
        const b = balances(t);
        const cred = Object.entries(b).filter(([, v]) => v > 0.009).map(([u, v]) => ({ u, v })).sort((x, y) => y.v - x.v);
        const debt = Object.entries(b).filter(([, v]) => v < -0.009).map(([u, v]) => ({ u, v: -v })).sort((x, y) => y.v - x.v);
        const out = [];
        let i = 0, j = 0;
        while (i < debt.length && j < cred.length) {
            const amt = round2(Math.min(debt[i].v, cred[j].v));
            if (amt > 0.009) out.push({ from: debt[i].u, to: cred[j].u, amount: amt });
            debt[i].v = round2(debt[i].v - amt); cred[j].v = round2(cred[j].v - amt);
            if (debt[i].v <= 0.009) i++;
            if (cred[j].v <= 0.009) j++;
        }
        return out;
    }

    const place = (t, id) => t.places.find((p) => p.id === id);
    /* map units are 0–100; the schematic covers roughly 55 km of coast,
       so one unit ≈ 0.55 km. Walk under 1.5 km (12 min/km), otherwise
       public transport at ~25 km/h plus 10 min waiting. */
    function legEstimate(a, b) {
        if (!a || !b) return null;
        const km = Math.max(0.1, Math.round(Math.hypot(a.x - b.x, a.y - b.y) * 0.55 * 10) / 10);
        if (km < 1.5) return { km, minutes: Math.max(2, Math.round(km * 12)), mode: 'walk', via: 'walk' };
        return { km, minutes: Math.round((km / 25) * 60 + 10), mode: 'transit', via: 'public transport' };
    }
    const dayKm = (d) => Math.round(d.stops.reduce((a, s) => a + (s.leg ? Number(s.leg.km) || 0 : 0), 0) * 10) / 10;
    const dayMinutes = (d) => d.stops.reduce((a, s) => a + (s.leg ? Number(s.leg.minutes) || 0 : 0), 0);
    const dayColor = (i) => `var(--color-day-${(i % 6) + 1})`;
    const dayIndex = (t, dayId) => t.days.findIndex((d) => d.id === dayId);
    const modeLabel = (m) => ({ walk: 'Walk', transit: 'Public transport', car: 'Car', bike: 'Bike' }[m] || m);

    function tripState(t) {
        const today = U.today();
        if (t.dateTo < today) return 'past';
        if (t.dateFrom > today) return 'upcoming';
        return 'ongoing';
    }
    const daysToGo = (t) => U.daysBetween(U.today(), t.dateFrom);
    const tripDays = (t) => U.daysBetween(t.dateFrom, t.dateTo) + 1;

    return { itemStatus, canCheck, packing, packedFor, CATEGORIES, spent, planned, spentByCategory, share, paid, balances, settleUp,
        place, legEstimate, dayKm, dayMinutes, dayColor, dayIndex, modeLabel, tripState, daysToGo, tripDays };
})();
