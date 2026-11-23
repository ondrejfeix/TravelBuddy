/* Trip overview – placeholder used to test the shell (phase 1 replaces it). */
TB.page('trip', () => {
    TB.shell.trip('overview', (main, { trip, me }) => {
        main.innerHTML = TB.shell.pageHead({ eyebrow: 'Overview', title: trip.name, sub: TB.util.esc(TB.util.dateRange(trip.dateFrom, trip.dateTo)) })
            + `<div class="card">${TB.map.svg(trip, { highlightDayId: 'd2', selectedPlaceId: 'p-belem', interactive: true })}</div>`;
    });
});
