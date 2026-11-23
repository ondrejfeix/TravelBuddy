/**
 * TravelBuddy - mock data for the packing list.
 *
 * Shape (same as an API would return):
 *   [{ id, name, items: [{ id, name, description, completedBy, assignees? }] }]
 *   completedBy = ids of the people who checked the item off. When is an
 *                 item packed? See js/data/packing-completion.js.
 *   assignees = ids of users assigned to the item (js/data/users-data.js);
 *               optional. Some items start with people assigned, so both
 *               pages have something to show.
 *
 * This is only the starting state: js/data/packing-store.js applies the
 * changes saved in the browser (ticks, assignments) on top of it.
 *
 * Replace this file (or TravelBuddy.data.packingCategories) with real data;
 * nothing else needs to change.
 */
window.TravelBuddy = window.TravelBuddy || {};
window.TravelBuddy.data = window.TravelBuddy.data || {};

window.TravelBuddy.data.packingCategories = [
    {
        id: 'documents-money',
        name: 'Doklady a finance',
        items: [
            { id: 'passport', name: 'Cestovní pas', description: 'Zkontrolujte, že je platný ještě alespoň 6 měsíců po návratu. Některé země to při vstupu vyžadují.', completedBy: [], assignees: ['u-jakub'] },
            { id: 'id-card', name: 'Občanský průkaz', description: 'Na cesty po EU stačí místo pasu. Hodí se i jako záložní doklad k pasu.', completedBy: [] },
            { id: 'driving-licence', name: 'Řidičský průkaz', description: 'Potřebný pro půjčení auta. Mimo EU může být nutný i mezinárodní řidičský průkaz.', completedBy: [] },
            { id: 'travel-insurance', name: 'Cestovní pojištění', description: 'Mějte u sebe číslo pojistky a telefon asistenční služby, ideálně na papíře i v telefonu.', completedBy: ['u-tereza'], assignees: ['u-jakub', 'u-tereza'] },
            { id: 'ehic', name: 'Evropský průkaz zdravotního pojištění', description: 'Je na zadní straně kartičky zdravotní pojišťovny. Kryje nutnou zdravotní péči v zemích EU.', completedBy: [] },
            { id: 'payment-cards', name: 'Platební karty', description: 'Vezměte alespoň dvě karty od různých bank a ukládejte je odděleně pro případ ztráty.', completedBy: [] },
            { id: 'cash', name: 'Hotovost v místní měně', description: 'Malá částka na cestu z letiště, spropitné nebo místa, kde nelze platit kartou.', completedBy: [], assignees: ['u-martin'] },
            { id: 'bookings', name: 'Letenky a rezervace', description: 'Palubní vstupenky, potvrzení ubytování a vstupenky stažené offline v telefonu.', completedBy: [] },
            { id: 'document-copies', name: 'Kopie dokladů', description: 'Fotky pasu a karet uložené v cloudu urychlí vyřízení náhradních dokladů při ztrátě.', completedBy: [] }
        ]
    },
    {
        id: 'electronics',
        name: 'Elektronika a technika',
        items: [
            { id: 'phone-charger', name: 'Nabíječka k telefonu', description: 'Kabel i adaptér. Delší kabel se hodí na pokoje, kde je zásuvka daleko od postele.', completedBy: [] },
            { id: 'power-bank', name: 'Powerbanka', description: 'Do letadla jen do 100 Wh a pouze v příručním zavazadle, nikdy v odbaveném.', completedBy: [], assignees: ['u-jakub'] },
            { id: 'travel-adapter', name: 'Cestovní adaptér', description: 'Ověřte typ zásuvek v cílové zemi, např. typ G pro Velkou Británii nebo typ A/B pro USA.', completedBy: [], assignees: ['u-jakub', 'u-petr'] },
            { id: 'headphones', name: 'Sluchátka', description: 'Sluchátka s potlačením hluku zpříjemní dlouhé lety i cesty vlakem.', completedBy: [], assignees: ['u-anna'] },
            { id: 'camera', name: 'Fotoaparát', description: 'Nezapomeňte na náhradní baterii a dostatečně velkou paměťovou kartu.', completedBy: [] },
            { id: 'e-reader', name: 'Čtečka knih', description: 'Je lehčí než papírové knihy a baterie vydrží týdny. Knihy si stáhněte předem.', completedBy: [] },
            { id: 'usb-charger', name: 'Vícenásobná USB nabíječka', description: 'Nabije několik zařízení z jedné zásuvky, hodí se hlavně při cestování ve více lidech.', completedBy: [] },
            { id: 'offline-maps', name: 'Offline mapy v telefonu', description: 'Stáhněte si mapy cílové oblasti předem. Ušetříte data a budete se orientovat i bez signálu.', completedBy: [] }
        ]
    },
    {
        id: 'clothing-footwear',
        name: 'Oblečení a obuv',
        items: [
            { id: 't-shirts', name: 'Trička', description: 'Počítejte s jedním na den, nebo méně, pokud můžete prát. Funkční materiály rychle schnou.', completedBy: [] },
            { id: 'underwear-socks', name: 'Spodní prádlo a ponožky', description: 'Přibalte pár kusů navíc pro případ zpoždění nebo nečekaného deště.', completedBy: [] },
            { id: 'trousers', name: 'Dlouhé kalhoty', description: 'Hodí se na chladné večery, do letadla i pro vstup do kostelů a chrámů.', completedBy: [] },
            { id: 'shorts', name: 'Kraťasy', description: 'Lehké kraťasy na teplé dny a výlety.', completedBy: [] },
            { id: 'fleece', name: 'Mikina nebo fleece', description: 'Teplá vrstva na večery, do klimatizovaných prostor a na hory.', completedBy: [] },
            { id: 'rain-jacket', name: 'Bunda do deště', description: 'Lehká sbalitelná nepromokavá bunda. Využijete ji ve městě i na horách.', completedBy: [], assignees: ['u-jakub'] },
            { id: 'hiking-shoes', name: 'Trekové boty', description: 'Rozchozené boty s dobrou podrážkou. Do letadla si je vezměte na sebe a ušetříte místo v kufru.', completedBy: ['u-jakub', 'u-lucie'], assignees: ['u-jakub', 'u-lucie'] },
            { id: 'sandals', name: 'Sandály', description: 'Na pláž, k bazénu i do sprch v kempu nebo hostelu.', completedBy: [] },
            { id: 'swimwear', name: 'Plavky', description: 'Na pláž, hotelový bazén nebo do wellness. Přibalte i sáček na mokré věci.', completedBy: [], assignees: ['u-eliska'] }
        ]
    },
    {
        id: 'hygiene-first-aid',
        name: 'Hygiena a lékárnička',
        items: [
            { id: 'toothbrush', name: 'Kartáček a zubní pasta', description: 'Cestovní balení pasty (do 100 ml), aby mohla jet v příručním zavazadle.', completedBy: [] },
            { id: 'toiletry-bag', name: 'Toaletní taštička', description: 'Šampon, sprchový gel a deodorant v cestovních lahvičkách do 100 ml.', completedBy: [] },
            { id: 'sunscreen', name: 'Opalovací krém SPF 50', description: 'Nanášejte znovu každé 2 hodiny a po koupání.', completedBy: [], assignees: ['u-lucie'] },
            { id: 'repellent', name: 'Repelent', description: 'Proti komárům a klíšťatům. Do tropů volte přípravek s DEET nebo icaridinem.', completedBy: [] },
            { id: 'first-aid-kit', name: 'Lékárnička', description: 'Náplasti, dezinfekce, obvaz, nůžky a pinzeta na klíšťata.', completedBy: ['u-tereza', 'u-david'], assignees: ['u-jakub', 'u-tereza', 'u-david', 'u-klara'] },
            { id: 'painkillers', name: 'Léky proti bolesti a horečce', description: 'Například ibuprofen nebo paracetamol, v originálním balení s příbalovým letákem.', completedBy: [] },
            { id: 'personal-meds', name: 'Osobní léky', description: 'Vezměte zásobu na celou cestu a pár dní navíc. Část si dejte do příručního zavazadla.', completedBy: [] },
            { id: 'stomach-meds', name: 'Léky na zažívání', description: 'Tablety proti průjmu nebo živočišné uhlí se hodí hlavně při cestách mimo Evropu.', completedBy: [] },
            { id: 'hand-sanitiser', name: 'Dezinfekce na ruce', description: 'Malé balení do kapsy pro chvíle, kdy není kde si umýt ruce.', completedBy: [] }
        ]
    },
    {
        id: 'outdoor-camping',
        name: 'Outdoor a kempování',
        items: [
            { id: 'tent', name: 'Stan', description: 'Před cestou ho doma postavte a zkontrolujte, že nechybí kolíky ani tyčky.', completedBy: [], assignees: ['u-martin', 'u-tomas'] },
            { id: 'sleeping-bag', name: 'Spacák', description: 'Řiďte se komfortní teplotou spacáku, ne extrémní. V noci bývá chladněji, než čekáte.', completedBy: [] },
            { id: 'sleeping-mat', name: 'Karimatka', description: 'Izoluje od studené země. Nafukovací je pohodlnější, pěnová odolnější.', completedBy: [] },
            { id: 'headlamp', name: 'Čelovka', description: 'Uvolní vám ruce při stavění stanu po setmění. Přibalte náhradní baterie.', completedBy: [] },
            { id: 'water-bottle', name: 'Láhev na vodu', description: 'Ideálně skládací nebo s filtrem. Ušetříte peníze i plast.', completedBy: [] },
            { id: 'multitool', name: 'Multifunkční nůž', description: 'Nůž, otvírák a nůžky v jednom. Patří do odbaveného zavazadla, ne do příručního.', completedBy: [] },
            { id: 'camping-stove', name: 'Vařič a kartuše', description: 'Plynové kartuše se v letadle převážet nesmí, kupte je až na místě.', completedBy: [] },
            { id: 'day-pack', name: 'Batoh na výlety', description: 'Menší batoh o objemu kolem 20–30 l na celodenní túry.', completedBy: [] },
            { id: 'hiking-map', name: 'Turistická mapa', description: 'Papírová mapa funguje i bez signálu a s vybitým telefonem.', completedBy: [] }
        ]
    },
    {
        id: 'luggage-accessories',
        name: 'Zavazadla a doplňky',
        items: [
            { id: 'suitcase', name: 'Kufr nebo velký batoh', description: 'Zkontrolujte rozměry a váhový limit odbaveného zavazadla u vaší letecké společnosti.', completedBy: [], assignees: ['u-jakub'] },
            { id: 'cabin-bag', name: 'Příruční zavazadlo', description: 'Povolené rozměry se u leteckých společností liší, často jde o 55 × 40 × 20 cm.', completedBy: [] },
            { id: 'packing-cubes', name: 'Organizéry do kufru', description: 'Rozdělí oblečení podle druhu a usnadní balení i hledání věcí.', completedBy: [], assignees: ['u-anna'] },
            { id: 'luggage-tag', name: 'Jmenovka na zavazadlo', description: 'Uveďte jméno, telefon a e-mail, ale ne adresu domů.', completedBy: [] },
            { id: 'tsa-lock', name: 'Zámek TSA', description: 'Bezpečnostní kontrola v USA ho umí otevřít, aniž by kufr poškodila.', completedBy: [] },
            { id: 'neck-pillow', name: 'Cestovní polštář', description: 'Pomůže usnout v letadle, autobusu i ve vlaku.', completedBy: [] },
            { id: 'liquids-bag', name: 'Průhledný sáček na tekutiny', description: 'Na tekutiny v příručním zavazadle. Na většině letišť platí lahvičky do 100 ml a celkem 1 litr.', completedBy: [] },
            { id: 'laundry-bag', name: 'Pytel na špinavé prádlo', description: 'Oddělí špinavé oblečení od čistého. Postačí i obyčejná látková taška.', completedBy: [] },
            { id: 'umbrella', name: 'Skládací deštník', description: 'Malý deštník do batohu na městské procházky.', completedBy: [] }
        ]
    }
];
