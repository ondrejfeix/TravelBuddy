/* TravelBuddy – sample packing list for the Lisbon trip (English). Generated from docs/reference/sample-data/packing-data.js. */
window.TB = window.TB || {};
TB.seed = TB.seed || {};
TB.seed.packing = {
  categories: [
    { id: 'documents-money', name: 'Documents & money' },
    { id: 'electronics', name: 'Electronics' },
    { id: 'clothing-footwear', name: 'Clothing & footwear' },
    { id: 'hygiene-first-aid', name: 'Toiletries & first aid' },
    { id: 'outdoor-camping', name: 'Outdoor & camping' },
    { id: 'luggage-accessories', name: 'Bags & accessories' }
  ],
  items: [
    { id: 'passport', categoryId: 'documents-money', name: 'Passport', description: 'Check that it is valid for at least 6 months after your return. Some countries require this at entry.', assignees: ['u-jakub'], packedBy: ['u-jakub'] },
    { id: 'id-card', categoryId: 'documents-money', name: 'ID card', description: 'An ID card is enough for travel within the EU. It also works as a backup to your passport.', assignees: [], packedBy: [] },
    { id: 'driving-licence', categoryId: 'documents-money', name: 'Driving licence', description: 'Needed to rent a car. Outside the EU you may also need an international driving permit.', assignees: ['u-petr'], packedBy: ['u-petr'] },
    { id: 'travel-insurance', categoryId: 'documents-money', name: 'Travel insurance', description: 'Keep the policy number and the assistance hotline handy, ideally both on paper and on your phone.', assignees: ['u-jakub', 'u-tereza'], packedBy: ['u-jakub', 'u-tereza'] },
    { id: 'ehic', categoryId: 'documents-money', name: 'European Health Insurance Card', description: 'It is on the back of your health insurance card. It covers necessary medical care in EU countries.', assignees: ['u-tereza'], packedBy: ['u-tereza'] },
    { id: 'payment-cards', categoryId: 'documents-money', name: 'Payment cards', description: 'Take at least two cards from different banks and store them separately in case one is lost.', assignees: ['u-petr'], packedBy: ['u-petr'] },
    { id: 'cash', categoryId: 'documents-money', name: 'Local currency cash', description: 'A small amount for the trip from the airport, tips, or places that do not take cards.', assignees: ['u-martin'], packedBy: ['u-martin'] },
    { id: 'bookings', categoryId: 'documents-money', name: 'Flight tickets and bookings', description: 'Boarding passes, accommodation confirmations, and tickets saved offline on your phone.', assignees: ['u-anna'], packedBy: ['u-anna'] },
    { id: 'document-copies', categoryId: 'documents-money', name: 'Copies of documents', description: 'Photos of your passport and cards stored in the cloud will speed up replacing them if they are lost.', assignees: [], packedBy: [] },

    { id: 'phone-charger', categoryId: 'electronics', name: 'Phone charger', description: 'Bring the cable and the adapter. A longer cable is useful when the socket is far from the bed.', assignees: ['u-petr'], packedBy: ['u-petr'] },
    { id: 'power-bank', categoryId: 'electronics', name: 'Power bank', description: 'Airlines allow up to 100 Wh, and only in cabin baggage, never in checked luggage.', assignees: ['u-jakub'], packedBy: ['u-jakub'] },
    { id: 'travel-adapter', categoryId: 'electronics', name: 'Travel adapter', description: 'Check which socket type your destination uses, e.g. type G for the UK or type A/B for the USA.', assignees: ['u-jakub'], packedBy: [] },
    { id: 'headphones', categoryId: 'electronics', name: 'Headphones', description: 'Noise-cancelling headphones make long flights and train rides more pleasant.', assignees: ['u-anna'], packedBy: ['u-anna'] },
    { id: 'camera', categoryId: 'electronics', name: 'Camera', description: 'Remember a spare battery and a memory card with plenty of space.', assignees: ['u-petr'], packedBy: ['u-petr'] },
    { id: 'e-reader', categoryId: 'electronics', name: 'E-reader', description: 'Lighter than paper books, and the battery lasts for weeks. Download your books in advance.', assignees: ['u-anna'], packedBy: ['u-anna'] },
    { id: 'usb-charger', categoryId: 'electronics', name: 'Multi-port USB charger', description: 'Charges several devices from one socket, which is handy when travelling with others.', assignees: ['u-petr'], packedBy: ['u-petr'] },
    { id: 'offline-maps', categoryId: 'electronics', name: 'Offline maps on your phone', description: 'Download maps of your destination in advance. You will save data and can still navigate without signal.', assignees: ['u-petr'], packedBy: [] },

    { id: 't-shirts', categoryId: 'clothing-footwear', name: 'T-shirts', description: 'Plan for one per day, or fewer if you can do laundry. Technical fabrics dry quickly.', assignees: ['u-klara'], packedBy: ['u-klara'] },
    { id: 'underwear-socks', categoryId: 'clothing-footwear', name: 'Underwear and socks', description: 'Pack a few extra pairs in case of delays or unexpected rain.', assignees: ['u-klara'], packedBy: [] },
    { id: 'trousers', categoryId: 'clothing-footwear', name: 'Long trousers', description: 'Useful for cool evenings, on the plane, and for entering churches and temples.', assignees: ['u-david'], packedBy: [] },
    { id: 'shorts', categoryId: 'clothing-footwear', name: 'Shorts', description: 'Light shorts for warm days and outings.', assignees: ['u-eliska'], packedBy: ['u-eliska'] },
    { id: 'fleece', categoryId: 'clothing-footwear', name: 'Sweatshirt or fleece', description: 'A warm layer for evenings, air-conditioned rooms, and mountains.', assignees: ['u-lucie'], packedBy: ['u-lucie'] },
    { id: 'rain-jacket', categoryId: 'clothing-footwear', name: 'Rain jacket', description: 'A light, packable waterproof jacket. Useful in town and in the mountains.', assignees: ['u-jakub'], packedBy: [] },
    { id: 'hiking-shoes', categoryId: 'clothing-footwear', name: 'Hiking boots', description: 'Worn-in boots with good soles. Wear them on the plane to save space in your suitcase.', assignees: ['u-jakub', 'u-lucie', 'u-klara'], packedBy: ['u-jakub', 'u-lucie', 'u-klara'] },
    { id: 'sandals', categoryId: 'clothing-footwear', name: 'Sandals', description: 'For the beach, the pool, and showers at campsites or hostels.', assignees: ['u-eliska'], packedBy: ['u-eliska'] },
    { id: 'swimwear', categoryId: 'clothing-footwear', name: 'Swimwear', description: 'For the beach, hotel pool, or spa. Bring a bag for wet things too.', assignees: ['u-eliska'], packedBy: ['u-eliska'] },

    { id: 'toothbrush', categoryId: 'hygiene-first-aid', name: 'Toothbrush and toothpaste', description: 'Travel-size toothpaste (up to 100 ml) so it can go in cabin baggage.', assignees: ['u-eliska'], packedBy: ['u-eliska'] },
    { id: 'toiletry-bag', categoryId: 'hygiene-first-aid', name: 'Toiletry bag', description: 'Shampoo, shower gel, and deodorant in travel bottles of up to 100 ml.', assignees: ['u-eliska'], packedBy: [] },
    { id: 'sunscreen', categoryId: 'hygiene-first-aid', name: 'SPF 50 sunscreen', description: 'Reapply every 2 hours and after swimming.', assignees: ['u-lucie'], packedBy: ['u-lucie'] },
    { id: 'repellent', categoryId: 'hygiene-first-aid', name: 'Insect repellent', description: 'Protects against mosquitoes and ticks. For the tropics, choose one with DEET or icaridin.', assignees: ['u-lucie'], packedBy: ['u-lucie'] },
    { id: 'first-aid-kit', categoryId: 'hygiene-first-aid', name: 'First-aid kit', description: 'Plasters, disinfectant, bandage, scissors, and tweezers for removing ticks.', assignees: ['u-tereza'], packedBy: ['u-tereza'] },
    { id: 'painkillers', categoryId: 'hygiene-first-aid', name: 'Painkillers and fever medicine', description: 'For example ibuprofen or paracetamol, in the original packaging with the leaflet.', assignees: ['u-tereza'], packedBy: ['u-tereza'] },
    { id: 'personal-meds', categoryId: 'hygiene-first-aid', name: 'Personal medication', description: 'Bring enough for the whole trip plus a few extra days. Keep some in your cabin bag.', assignees: ['u-tereza'], packedBy: ['u-tereza'] },
    { id: 'stomach-meds', categoryId: 'hygiene-first-aid', name: 'Stomach medicine', description: 'Anti-diarrhoea tablets or activated charcoal are especially useful when travelling outside Europe.', assignees: ['u-tereza'], packedBy: ['u-tereza'] },
    { id: 'hand-sanitiser', categoryId: 'hygiene-first-aid', name: 'Hand sanitiser', description: 'A small pocket-size bottle for when there is nowhere to wash your hands.', assignees: ['u-tereza'], packedBy: [] },

    { id: 'tent', categoryId: 'outdoor-camping', name: 'Tent', description: 'Set it up at home before the trip and check that the pegs and poles are all there.', assignees: ['u-tomas'], packedBy: ['u-tomas'] },
    { id: 'sleeping-bag', categoryId: 'outdoor-camping', name: 'Sleeping bag', description: 'Go by the comfort rating, not the extreme one. Nights are colder than you expect.', assignees: ['u-tomas'], packedBy: ['u-tomas'] },
    { id: 'sleeping-mat', categoryId: 'outdoor-camping', name: 'Sleeping mat', description: 'Insulates you from the cold ground. Inflatable mats are more comfortable, foam ones are tougher.', assignees: ['u-tomas'], packedBy: ['u-tomas'] },
    { id: 'headlamp', categoryId: 'outdoor-camping', name: 'Headlamp', description: 'Leaves your hands free when pitching a tent after dark. Pack spare batteries.', assignees: ['u-martin'], packedBy: ['u-martin'] },
    { id: 'water-bottle', categoryId: 'outdoor-camping', name: 'Water bottle', description: 'Ideally collapsible or with a filter. It saves money and plastic.', assignees: ['u-martin'], packedBy: ['u-martin'] },
    { id: 'multitool', categoryId: 'outdoor-camping', name: 'Multi-tool knife', description: 'A knife, bottle opener, and scissors in one. It belongs in checked luggage, not cabin baggage.', assignees: ['u-martin'], packedBy: [] },
    { id: 'camping-stove', categoryId: 'outdoor-camping', name: 'Stove and gas canisters', description: 'Gas canisters cannot be carried on planes, so buy them at your destination.', assignees: ['u-martin'], packedBy: [] },
    { id: 'day-pack', categoryId: 'outdoor-camping', name: 'Day pack', description: 'A small backpack of about 20–30 litres for full-day hikes.', assignees: ['u-jakub'], packedBy: [] },
    { id: 'hiking-map', categoryId: 'outdoor-camping', name: 'Hiking map', description: 'A paper map works without signal and when your phone battery is dead.', assignees: ['u-lucie'], packedBy: [] },

    { id: 'suitcase', categoryId: 'luggage-accessories', name: 'Suitcase or large backpack', description: 'Check the size and weight limits for checked baggage with your airline.', assignees: ['u-jakub'], packedBy: ['u-jakub'] },
    { id: 'cabin-bag', categoryId: 'luggage-accessories', name: 'Cabin bag', description: 'Permitted sizes vary by airline, often 55 × 40 × 20 cm.', assignees: ['u-tomas'], packedBy: [] },
    { id: 'packing-cubes', categoryId: 'luggage-accessories', name: 'Packing cubes', description: 'Sort clothes by type to make packing easier and things easier to find.', assignees: ['u-anna'], packedBy: ['u-anna'] },
    { id: 'luggage-tag', categoryId: 'luggage-accessories', name: 'Luggage tag', description: 'Include your name, phone number, and email, but not your home address.', assignees: ['u-david'], packedBy: [] },
    { id: 'tsa-lock', categoryId: 'luggage-accessories', name: 'TSA lock', description: 'US security staff can open it without damaging the suitcase.', assignees: [], packedBy: [] },
    { id: 'neck-pillow', categoryId: 'luggage-accessories', name: 'Travel pillow', description: 'Helps you sleep on the plane, bus, or train.', assignees: ['u-anna'], packedBy: [] },
    { id: 'liquids-bag', categoryId: 'luggage-accessories', name: 'Clear liquids bag', description: 'For liquids in cabin baggage. Most airports allow containers up to 100 ml and 1 litre in total.', assignees: ['u-lucie'], packedBy: [] },
    { id: 'laundry-bag', categoryId: 'luggage-accessories', name: 'Laundry bag', description: 'Keeps dirty clothes separate from clean ones. A simple fabric bag is enough.', assignees: ['u-tomas'], packedBy: [] },
    { id: 'umbrella', categoryId: 'luggage-accessories', name: 'Folding umbrella', description: 'A small umbrella for your backpack, for walks around town.', assignees: ['u-eliska'], packedBy: [] }
  ]
};
