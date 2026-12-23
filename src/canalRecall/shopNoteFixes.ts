// David's ride notes of 2026-12-18 (build fa3b91d; triage /mnt/project-files/reported-issues/feedback-20261219-triage.md):
// tenant corrections applied to the published shop-templates extract by scripts/retail-ground/apply-note-fixes.ts, each
// with the evidence that settled it. Foursquare OS Places (data/retail-ground/fsq-places-amsterdam-20261117.json) named
// most of them. shopNoteFixes.test.ts checks that the published extract says what each fix says.

export type NoteUnit = { template: string; word: string; /** Stretch the unit to end at another unit's far end (that unit is removed). */ through?: number };
export type NoteFix = {
  note: string; place: string; pand: string; why: string;
  /** The pand's row: template and lettered word (`names`). `at` moves the row's anchor (a new row needs it). */
  row?: { template: string; word: string; at?: [number, number] };
  /** The drawn template through the `refine` map (generic kinds the published template list lacks). */
  refine?: string;
  /** Per-unit replacements by index (spans kept), or 'drop' for one front over the whole pand. */
  units?: 'drop' | Record<number, NoteUnit>;
  /** The pand's whole unit list, re-laid from street photos: each unit's template, word and stretch [lng0, lat0, lng1, lat1]. */
  layout?: ReadonlyArray<NoteUnit & { s: readonly [number, number, number, number] }>;
  /** Pui paint (#rrggbb). */
  paint?: string;
};

const P = (id: string) => `NL.IMBAG.Pand.0363100${id}`;
export const NOTE_FIXES: readonly NoteFix[] = [
  { note: '4da1aa58', place: 'De Clercqstraat 44', pand: P('012237236'), why: 'FSQ "Fest Amsterdam West", De Clercqstraat 44, refreshed 2026-07; Bilder & de Clercq and Pasta Bros (e12d68fc) are gone',
    row: { template: 'furnishing', word: 'FEST' }, units: 'drop' },
  { note: 'c85f5eb1', place: 'Bilderdijkstraat 46H', pand: P('012129802'), why: 'FSQ "Dubble", Bilderdijkstraat 46H, refreshed 2026-10-30 (Monks Roasters before)',
    row: { template: 'coffeeBar', word: 'DUBBLE' } },
  { note: '4470714d', place: 'De Clercqstraat 46-48', pand: P('012159268'), why: 'FSQ "Bestseller" (books and tobacco), De Clercqstraat 46-48, refreshed 2026-10-25; its wide unit was lettered MONKS ROASTERS',
    row: { template: 'bestseller', word: 'BESTSELLER' }, units: { 1: { template: 'bestseller', word: 'BESTSELLER' } } },
  { note: '56132337', place: 'Jan van Galenstraat 107', pand: P('012064954'), why: "David: the bay lettered Ram's Roti is a children's clothing shop; FSQ puts Ram's Roti West at 107F, the next bay east",
    row: { template: 'toko', word: 'RAM S ROTI' }, units: { 0: { template: 'kidsClothes', word: '' }, 1: { template: 'toko', word: 'RAM S ROTI' } } },
  { note: '9b7ffa89', place: 'Tweede Hugo de Grootstraat 66-68', pand: P('012236745'), why: 'FSQ "Kringloop West", vintage and thrift, refreshed 2026-09; the 703 m2 BAG unit at no. 68. Sensemillia is round the corner (Gillis van Ledenberchstraat 135). Laid out again 2026-12-22 for the hand-made model from the panoramas of 2025-06-17: Kringloop West holds the three windows round two stairs, Koffie Bar Prut the next one, Marktzicht both sides of the corner',
    row: { template: 'brownBar', word: 'MARKTZICHT', at: [4.870978, 52.375227] },
    layout: [
      { template: 'secondHand', word: 'KRINGLOOP WEST', s: [4.870588, 52.375317, 4.870806, 52.375258] },
      { template: 'coffeeBar', word: 'KOFFIE BAR PRUT', s: [4.870848, 52.375247, 4.870913, 52.37523] },
      { template: 'brownBar', word: 'MARKTZICHT', s: [4.870923, 52.375228, 4.870999, 52.375209] },
      { template: 'brownBar', word: 'MARKTZICHT', s: [4.87102, 52.375212, 4.871039, 52.37524] },
    ] },
  { note: '5e3630b3', place: 'Admiraal de Ruijterweg 69', pand: P('012160841'), why: 'David: Turkish; FSQ "Warme bakker Nazar"', refine: 'turkishBakery' },
  { note: 'ef179f82', place: 'Jan van Galenstraat 168-172', pand: P('012141954'), why: 'FSQ "Gideon Italiaander", Jan van Galenstraat 172, refreshed 2026-08; second-hand appliances (press: fridges, a flea-market merchant); red per David',
    row: { template: 'secondHand', word: 'GIDEON ITALIAANDER', at: [4.8495353, 52.3729654] }, refine: 'appliance', paint: '#c8102e' },
  { note: 'b72d59e7', place: 'Haarlemmerdijk 21', pand: P('012177504'), why: 'Evenstars Lingerie: David 2026-12-19 "lingerie should be a generic category"', refine: 'lingerie' },
  { note: '23503e0d', place: 'Admiraal de Ruijterweg (Aldi)', pand: P('012233643'), why: 'Aldi is the pand\'s supermarket, drawn as a lettered minimarket unit beside Club 8; the chain front draws only on the pand\'s own row',
    row: { template: 'minimarket', word: 'ALDI' } },
  { note: '186e6054', place: 'Haarlemmerstraat 165 / Korte Prinsengracht corner (Ekoplaza)', pand: P('012169278'), why: "David: Ekoplaza should own the corner, in its own lettering. Re-laid 2026-12-22 for the hand-made model from the panoramas of 2024-12-11 and 2025-06-16: Ekoplaza's six windows on the Haarlemmerstraat, its door and sign under the glazed stairs and two bays in the arcade; Become Yoga behind them; Snack Corner under the corner. The stretch lettered SHOP 30 is the flats' porch with a display case; Shop 30 is at no. 30 (3f050446)",
    // Written as the chain ('@ekoplaza' on supermarket), not a minimarket lettered EKOPLAZA, so every window draws the Ekoplaza front.
    row: { template: 'supermarket', word: '@ekoplaza', at: [4.889635, 52.381187] },
    layout: [
      { template: 'supermarket', word: '@ekoplaza', s: [4.889899, 52.381074, 4.889616, 52.381194] },
      { template: 'snackbar', word: 'SNACK CORNER', s: [4.889580, 52.381222, 4.889520, 52.381243] },
      { template: 'supermarket', word: '@ekoplaza', s: [4.889466, 52.381186, 4.889405, 52.381119] },
      { template: 'fitness', word: 'BECOME YOGA', s: [4.889400, 52.381114, 4.889355, 52.381065] },
    ] },
  { note: '3f050446', place: 'Haarlemmerstraat 30 (Shop 30)', pand: P('012176125'), why: 'David 18 Dec ride: bike shop "30" beside Ekoplaza should letter SHOP 30',
    row: { template: 'bike', word: 'SHOP 30' } },
  { note: '1c1ccd84', place: 'Haarlemmerstraat 110 (Sukha)', pand: P('012179732'), why: 'David 18 Dec ride ("why no name?"): FSQ puts Sukha at Haarlemmerstraat 110 beside grapedistrict',
    row: { template: 'famGoods', word: 'SUKHA' }, refine: 'stationery' },
  { note: 'msg-20261219', place: 'Spuistraat 44 (Gays & Gadgets, Underground Fetish)', pand: P('012175124'), why: 'David 2026-12-19: model Gays & Gadgets and Underground Fetish too (FSQ: both at Spuistraat 44, refreshed 2026-10-26); the leather room, as Mister B and ROB',
    row: { template: 'boutique', word: 'GAYS GADGETS' } },
  { note: 'evertsen-52-66', place: 'Jan Evertsenstraat 66 (Restaurant Ufuk)', pand: P('012131498'), why: 'panoramas 2024-12-06 and 2025-09-26: the corner shop letters Restaurant Ufuk, as no. 64 beside it does; the row had no name',
    row: { template: 'doner', word: 'UFUK' } },
  { note: 'evertsen-52-66', place: 'Jan Evertsenstraat 58 (Akdeniz Reizen)', pand: P('012134101'), why: 'panoramas 2024-12-06 and 2025-09-26: the board on the canopy reads Akdeniz Reizen; the pand had no row and drew the vacant front',
    row: { template: 'travelAgency', word: 'AKDENIZ REIZEN', at: [4.855841, 52.371146] } },
  { note: 'big-stores-20261222d', place: 'Waterlooplein 129-131 / Jodenbreestraat 96', pand: P('012171991'), why: "Ekoplaza (131) and Screaming Beans (129, square and round the corner) are lettered on the panoramas of 2025-06-19, Kruidvat along the whole Jodenbreestraat front on those of 2025-01-08 and 2025-06-17; opening-hours listings of December 2026 still hold Ekoplaza and Kruidvat there. Stretches as measured; the flats' porch and the cash machines left out",
    row: { template: 'supermarket', word: '@ekoplaza', at: [4.902283, 52.368496] },
    layout: [
      { template: 'supermarket', word: '@ekoplaza', s: [4.902194, 52.368533, 4.902372, 52.368459] },
      { template: 'coffeeBar', word: 'SCREAMING BEANS', s: [4.902029, 52.368601, 4.902111, 52.368567] },
      { template: 'coffeeBar', word: 'SCREAMING BEANS', s: [4.902127, 52.368693, 4.902028, 52.368605] },
      // the word is stated: a unit without one is taken for the pand's own row (Ekoplaza)
      { template: 'kruidvat', word: '@kruidvat', s: [4.902729, 52.368778, 4.902472, 52.368885] },
    ] },
  { note: 'big-stores-20261223n', place: 'Nobelweg 27', pand: P('012075250'), why: 'Lidl is lettered on the panoramas of 2024-10-02 and 2025-06-20 and still listed at Nobelweg 27 (openingstijden.nl, December 2026)',
    row: { template: 'supermarket', word: '@lidl', at: [4.924244, 52.350827] },
    layout: [
      { template: 'supermarket', word: '@lidl', s: [4.924201, 52.350854, 4.924464, 52.350689] },
      { template: 'supermarket', word: '@lidl', s: [4.92464, 52.350579, 4.924712, 52.350534] },
    ] },
  { note: 'big-stores-20261223m', place: 'Soerabajastraat 4', pand: P('012108575'), why: 'Lidl is lettered on the panoramas of 2025-09-26 and still listed at Soerabajastraat 4 (openingstijden.nl, December 2026)',
    row: { template: 'supermarket', word: '@lidl', at: [4.940665, 52.361568] },
    layout: [
      { template: 'supermarket', word: '@lidl', s: [4.940743, 52.361357, 4.940658, 52.361588] },
      { template: 'supermarket', word: '@lidl', s: [4.940602, 52.361587, 4.940363, 52.361555] },
      { template: 'supermarket', word: '@lidl', s: [4.940342, 52.361547, 4.940274, 52.361538] },
      { template: 'supermarket', word: '@lidl', s: [4.940038, 52.361506, 4.939995, 52.361468] },
      { template: 'supermarket', word: '@lidl', s: [4.940002, 52.361449, 4.940055, 52.361307] },
    ] },
  { note: 'big-stores-20261223l', place: 'Draaierweg 9', pand: P('012124847'), why: 'Praxis Amsterdam Noord is listed at Draaierweg 9 (praxis.nl, December 2026) and lettered on the panoramas of 2025-09-15 and 16',
    row: { template: 'hardware', word: '@praxis', at: [4.9034, 52.400394] },
    layout: [{ template: 'hardware', word: '@praxis', s: [4.903357, 52.400353, 4.903443, 52.400436] }] },
  { note: 'big-stores-20261223k', place: 'Molukkenstraat 190', pand: P('012148668'), why: 'Praxis Amsterdam Oost is listed at Molukkenstraat 190 (praxis.nl, December 2026) and lettered on the panorama of 2025-09-26',
    row: { template: 'hardware', word: '@praxis', at: [4.9401, 52.357896] },
    layout: [{ template: 'hardware', word: '@praxis', s: [4.940126, 52.357853, 4.940075, 52.357939] }] },
  { note: 'big-stores-20261223j', place: 'Van Bleiswijkstraat 10 and Haarlemmerweg 325', pand: P('012110408'), why: 'JYSK took five Dutch shops over from Leen Bakker (mynewsdesk.com/nl/jysk) and lists Bleiswijkstraat 10 (jysk.nl, December 2026); the photos of 2025-10-02 still show Leen Bakker, so its boards are inferred. Sanidirect is lettered on them and still listed at Haarlemmerweg 325 (openingstijden.nl, December 2026)',
    row: { template: 'furnishing', word: '@jysk', at: [4.865707, 52.384609] },
    layout: [
      { template: 'furnishing', word: 'SANIDIRECT', s: [4.865709, 52.38513, 4.865599, 52.385129] },
      { template: 'furnishing', word: 'SANIDIRECT', s: [4.865489, 52.384953, 4.865498, 52.38471] },
      { template: 'furnishing', word: 'SANIDIRECT', s: [4.865557, 52.384607, 4.865639, 52.384608] },
      { template: 'furnishing', word: '@jysk', s: [4.865644, 52.384608, 4.865779, 52.38461] },
    ] },
  { note: 'big-stores-20261223i', place: 'Cruquiuskade 125-255 (Het Funen)', pand: P('012184743'), why: 'Warmteservice and The Nail Spot are lettered on the panoramas of 2025-06-19; Warmteservice is still listed at Cruquiuskade 155 (openingstijden.nl, December 2026). The Nail Spot is known from the panorama only. The other fronts are offices and studios',
    row: { template: 'hardware', word: 'WARMTESERVICE', at: [4.929856, 52.36757] },
    layout: [
      { template: 'hardware', word: 'WARMTESERVICE', s: [4.929694, 52.367568, 4.930007, 52.367573] },
      { template: 'beautySalon', word: 'THE NAIL SPOT', s: [4.930657, 52.367583, 4.930732, 52.367584] },
    ] },
  { note: 'big-stores-20261223h', place: 'Bilderdijkstraat 87-97', pand: P('012233514'), why: 'Coolblue and Cane & Grain are lettered on the panoramas of 2024-11-29 and 2025-07-31; Coolblue still lists its Amsterdam West store (coolblue.nl, December 2026). Cane & Grain is known from the panoramas only. The points are now the measured windows',
    row: { template: 'appliance', word: 'COOLBLUE', at: [4.870951, 52.369353] },
    layout: [
      { template: 'wineShop', word: 'CANE & GRAIN', s: [4.870902, 52.369435, 4.870918, 52.369408] },
      { template: 'appliance', word: 'COOLBLUE', s: [4.870939, 52.369373, 4.871029, 52.369225] },
    ] },
  { note: 'big-stores-20261223g', place: 'Haarlemmerdijk 1', pand: P('012165204'), why: 'Albert Heijn and Kaasland are lettered on the panoramas of 2025-07-03; Albert Heijn is still listed at Haarlemmerdijk 1 (ah.nl store 1425, openingstijden.nl, December 2026). Kaasland is known from the panorama only. The points are now the measured windows',
    row: { template: 'ah', word: '', at: [4.888869, 52.381656] },
    layout: [
      { template: 'cheese', word: 'KAASLAND', s: [4.889012, 52.381576, 4.888923, 52.381626] },
      { template: 'ah', word: '', s: [4.888914, 52.381631, 4.888761, 52.381716] },
      { template: 'cheese', word: 'KAASLAND', s: [4.888993, 52.38154, 4.889019, 52.381569] },
    ] },
  { note: 'big-stores-20261223f', place: 'Weteringschans 113', pand: P('012177023'), why: 'Carl Denig is lettered on its frieze and its window on the panoramas of 2025-07-14 and is still listed at Weteringschans 113-115 (yelp.com, updated October 2026; cortazu.com). The points are now the measured windows',
    row: { template: 'sportsShop', word: 'CARL DENIG', at: [4.888424, 52.360474] },
    layout: [{ template: 'sportsShop', word: 'CARL DENIG', s: [4.888368, 52.360501, 4.888479, 52.360448] }] },
  { note: 'big-stores-20261223e', place: 'Wolvenstraat 32', pand: P('012169023'), why: 'Jumbo is lettered over its door and on the yellow corner box on the panoramas of 2025-01-09 and 2025-06-16; opening-hours listings of December 2026 still hold it there (openingstijden.nl). The canal fronts of the same register building are offices',
    row: { template: 'jumbo', word: '', at: [4.885131, 52.370377] },
    layout: [{ template: 'jumbo', word: '', s: [4.885064, 52.370378, 4.885216, 52.370373] }] },
  { note: 'big-stores-20261223d', place: 'Gerrit van der Veenstraat 57 (Beethovenstraat 27-39)', pand: P('012098993'), why: 'Albert Heijn on the Gerrit van der Veenstraat, and Centrale Vishandel, Alexanderhoeve, Holland & Barrett, Pearle and Etos on the Beethovenstraat are lettered on the panoramas of 2025-07-15; opening-hours listings of December 2026 still hold them there (openingstijden.nl, ah.nl). The fish shop is known from the panorama only',
    row: { template: 'ah', word: '', at: [4.877878, 52.348865] },
    layout: [
      { template: 'ah', word: '', s: [4.87807, 52.348853, 4.877693, 52.348876] },
      { template: 'fishmonger', word: 'CENTRALE VISHANDEL', s: [4.877677, 52.348877, 4.877607, 52.348882] },
      { template: 'fishmonger', word: 'CENTRALE VISHANDEL', s: [4.877583, 52.348865, 4.877575, 52.348818] },
      { template: 'cheese', word: 'ALEXANDERHOEVE', s: [4.877573, 52.348807, 4.877565, 52.34876] },
      { template: 'chemist', word: '@holland-and-barrett', s: [4.877563, 52.348743, 4.877554, 52.34869] },
      { template: 'optician', word: '@pearle', s: [4.877552, 52.348679, 4.877543, 52.348625] },
      { template: 'etos', word: '@etos', s: [4.877541, 52.348615, 4.877523, 52.348504] },
    ] },
  { note: 'big-stores-20261223c', place: 'Bos en Lommerplein 1', pand: P('012095582'), why: 'Dirk van den Broek is lettered over its doors on the west side and on the Bos en Lommerweg on the panoramas of 2025-10-02 and fills the whole ground floor; opening-hours listings of December 2026 still hold it there. Nothing on the photos names Blaauwe Hoofd in this building',
    row: { template: 'dirk', word: '', at: [4.847496, 52.377997] },
    layout: [{ template: 'dirk', word: '', s: [4.84748, 52.378027, 4.847513, 52.377966] }] },
  { note: 'big-stores-20261223b', place: 'Willem de Zwijgerlaan 17', pand: P('012104696'), why: 'the supermarket under the blue awning and cafe Treffers on the corner of the Admiraal de Ruijterweg are open on the panoramas of 2025-07-31; the points are now the measured windows',
    row: { template: 'minimarket', word: 'HIMALAYA', at: [4.863003, 52.371027] },
    layout: [{ template: 'minimarket', word: 'HIMALAYA', s: [4.862971, 52.371033, 4.863035, 52.37102] }, { template: 'brownBar', word: 'TREFFERS', s: [4.863079, 52.371012, 4.863128, 52.371002] }] },
  { note: 'big-stores-20261223a', place: 'Bilderdijkstraat 37', pand: P('012236605'), why: 'Albert Heijn round the corner of De Clercqstraat and Etos at 45-47 are lettered on the panoramas of 2025-07-31; 49 was Casa, closed and to let on those, and is now Decathlon City (its own store page at decathlon.nl, read 2026-12-23), so Casa goes',
    row: { template: 'ah', word: '', at: [4.870643, 52.370832] },
    layout: [{ template: 'ah', word: '', s: [4.870822, 52.370929, 4.870674, 52.370896] }, { template: 'ah', word: '', s: [4.870651, 52.370878, 4.870634, 52.370785] }, { template: 'etos', word: '@etos', s: [4.870612, 52.370601, 4.870609, 52.370516] }, { template: 'clothes', word: '@decathlon', s: [4.870609, 52.370493, 4.87061, 52.370343] }] },
  { note: 'big-stores-20261222i', place: 'Overtoom 120', pand: P('012089314'), why: 'Albert Heijn is lettered on the shop windows between the two stairs and right of them on the panoramas of 2025-07-31 (and of 2019-01-07); one supermarket behind the whole front, Hotel Abba above it; the night shop the list had is not there: the old house on the left has no shop',
    row: { template: 'ah', word: '', at: [4.87457, 52.362715] },
    layout: [{ template: 'ah', word: '', s: [4.874453, 52.362693, 4.874782, 52.362772] }] },
  { note: 'big-stores-20261222h', place: 'Tweede Nassaustraat 23', pand: P('012140258'), why: 'Dirk van den Broek is on the boards of both streets on the panoramas of 2025-06-18 (and of 2019-01-07); one supermarket behind the whole arcade',
    row: { template: 'dirk', word: '', at: [4.877895, 52.38256] },
    layout: [
      { template: 'dirk', word: '', s: [4.878155, 52.382407, 4.877881, 52.382569] },
      { template: 'dirk', word: '', s: [4.877851, 52.382585, 4.877793, 52.382548] },
    ] },
  { note: 'big-stores-20261222g', place: 'Overtoom 2', pand: P('012072136'), why: 'Sports World (Perry Sport before) and Urban E-bikes (Plantage Boekhandel before) are lettered on the panoramas of 2025-07-31; Sports World holds the corner and both shop windows on the Nassaukade, where Perry was in 2022',
    row: { template: 'sportsShop', word: 'SPORTS WORLD', at: [4.87846, 52.363858] },
    layout: [
      { template: 'bike', word: 'URBAN E-BIKES', s: [4.878058, 52.363729, 4.878239, 52.363787] },
      { template: 'sportsShop', word: 'SPORTS WORLD', s: [4.878243, 52.363788, 4.878489, 52.363867] },
      { template: 'sportsShop', word: 'SPORTS WORLD', s: [4.878495, 52.36387, 4.878531, 52.363912] },
      { template: 'sportsShop', word: 'SPORTS WORLD', s: [4.878531, 52.363914, 4.878481, 52.364023] },
    ] },
  { note: 'big-stores-20261222f', place: 'Spaarndammerdijk 3', pand: P('012095236'), why: "Albert Heijn (store 1338) has its own page on the chain's site (22 December 2026) and is lettered on the panoramas of 2024-10-16 and 2025-10-02: the entrance under the flats, the window left of it and the folding doors of the old house beside it",
    row: { template: 'ah', word: '', at: [4.877895, 52.391655] },
    layout: [
      { template: 'ah', word: '', s: [4.87792, 52.391577, 4.87784, 52.391706] },
      { template: 'ah', word: '', s: [4.877941, 52.391528, 4.877929, 52.391571] },
    ] },
  { note: 'big-stores-20261222e', place: 'Zeeburgerpad 94', pand: P('012145763'), why: 'Amafitness Studios is lettered on every shop window on the panoramas of 2025-06-16 and 2025-09-26 (Official Hyrox Gym, Personal Training); the shop unit of 939 m2 had no row',
    row: { template: 'fitness', word: 'AMAFITNESS', at: [4.945876, 52.367072] },
    layout: [
      { template: 'fitness', word: 'AMAFITNESS', s: [4.945876, 52.367003, 4.945875, 52.36714] },
      { template: 'fitness', word: 'AMAFITNESS', s: [4.94576, 52.367001, 4.945875, 52.367002] },
    ] },
  { note: 'big-stores-20261222c', place: 'Sarphatistraat 131-141', pand: P('012170471'), why: "Albert Heijn (141K) has its own page on the chain's site (store 1009, 22 December 2026); StudiJob (131-A) and UvA / HvA Job Service (131-B) are lettered on the panoramas of 2025-06-19. Stretches as measured there, the flats' hall and bicycle doors between them left out",
    row: { template: 'ah', word: '', at: [4.912396, 52.362233] },
    layout: [
      { template: 'famServices', word: 'STUDIJOB', s: [4.911704, 52.362088, 4.911919, 52.362133] },
      { template: 'famServices', word: 'UVA JOB SERVICE', s: [4.911923, 52.362134, 4.912079, 52.362167] },
      { template: 'ah', word: '', s: [4.912173, 52.362186, 4.912437, 52.362241] },
    ] },
  { note: 'big-stores-20261222b', place: 'Weteringschans 165', pand: P('012168275'), why: "Albert Heijn (165D) is on the chain's own store page (22 December 2026) and lettered on the panorama of 2025-09-29, right of the porch; the print shop Printerette holds the west end there. WeWork's entrance is an office door and Nederlandse was no shop",
    row: { template: 'ah', word: '', at: [4.891568, 52.359689] },
    layout: [
      { template: 'ah', word: '', s: [4.891529, 52.359692, 4.891687, 52.359682] },
      { template: 'famServices', word: 'PRINTERETTE', s: [4.891373, 52.359702, 4.891440, 52.359697] },
    ] },
  { note: 'big-stores-20261222', place: "Buikslotermeerplein 226 (De Opgang, Boven 't Y)", pand: P('012094404'), why: "MediaMarkt (226) and Decathlon (226A) are on both chains' own store pages (22 December 2026); street front as lettered on the panoramas of 2024-09-10 and 2025-09-24 (KFC twice, Shabu to go, MediaMarkt three times, its glass running on between them, Decathlon), the square on that of 2022-05-12 (MediaMarkt left of the entrance, Amazing Oriental right). Toki Sushi stood where the car park's way in is",
    row: { template: 'telecom', word: '@mediamarkt' },
    layout: [
      { template: 'telecom', word: '@mediamarkt', s: [4.938942, 52.397915, 4.938738, 52.397996] },
      { template: 'supermarket', word: '@amazing-oriental', s: [4.938549, 52.398072, 4.938346, 52.398153] },
      { template: 'fastFood', word: '@kfc', s: [4.937727, 52.397734, 4.937812, 52.3977] },
      { template: 'fastFood', word: '@kfc', s: [4.937842, 52.397688, 4.937941, 52.397648] },
      { template: 'takeaway', word: 'SHABU TO GO', s: [4.938085, 52.397591, 4.938165, 52.397559] },
      { template: 'telecom', word: '@mediamarkt', s: [4.938242, 52.397528, 4.938573, 52.397394] },
      { template: 'clothes', word: '@decathlon', s: [4.938574, 52.397395, 4.938674, 52.397355] },
    ] },
];
