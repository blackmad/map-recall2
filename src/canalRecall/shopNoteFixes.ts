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
  { note: '9b7ffa89', place: 'Tweede Hugo de Grootstraat 66-68', pand: P('012236745'), why: 'FSQ "Kringloop West", vintage and thrift, refreshed 2026-09; the 703 m2 BAG unit at no. 68. Sensemillia is round the corner (Gillis van Ledenberchstraat 135)',
    units: { 1: { template: 'secondHand', word: 'KRINGLOOP WEST' } } },
  { note: '5e3630b3', place: 'Admiraal de Ruijterweg 69', pand: P('012160841'), why: 'David: Turkish; FSQ "Warme bakker Nazar"', refine: 'turkishBakery' },
  { note: 'ef179f82', place: 'Jan van Galenstraat 168-172', pand: P('012141954'), why: 'FSQ "Gideon Italiaander", Jan van Galenstraat 172, refreshed 2026-08; second-hand appliances (press: fridges, a flea-market merchant); red per David',
    row: { template: 'secondHand', word: 'GIDEON ITALIAANDER', at: [4.8495353, 52.3729654] }, refine: 'appliance', paint: '#c8102e' },
  { note: 'b72d59e7', place: 'Haarlemmerdijk 21', pand: P('012177504'), why: 'Evenstars Lingerie: David 2026-12-19 "lingerie should be a generic category"', refine: 'lingerie' },
  { note: '23503e0d', place: 'Admiraal de Ruijterweg (Aldi)', pand: P('012233643'), why: 'Aldi is the pand\'s supermarket, drawn as a lettered minimarket unit beside Club 8; the chain front draws only on the pand\'s own row',
    row: { template: 'minimarket', word: 'ALDI' } },
  { note: '186e6054', place: 'Haarlemmerstraat / Haarlemmerdijk corner (Ekoplaza)', pand: P('012169278'), why: 'David: Ekoplaza should own the corner, in its own lettering; the row was Snackcorner and Ekoplaza a small unit; bike unit "30" should letter SHOP 30',
    // Round 2 (2026-12-22): written as the chain ('@ekoplaza' on supermarket), not a minimarket lettered EKOPLAZA, so every
    // window of its unit, round the corner too, draws the Ekoplaza front instead of a plain black one.
    // Round 3 (2026-12-22, note 0bbe3cc8 "unaligned bay heights", panoramas 2025-06-16): Ekoplaza's glass runs along the
    // street from Shop 30 to its door on the chamfered corner (where Snackcorner was drawn); past the door its frontage is
    // boarded with a mural and its OPEN 7 DAYS lettering, and Snack Corner is the small kiosk under the Bikram Yoga arcade
    // at the Korte Prinsengracht end. The boarded stretch stays Ekoplaza's (a vacant unit drew a TE HUUR bill there).
    row: { template: 'supermarket', word: '@ekoplaza' },
    layout: [
      { template: 'bike', word: 'SHOP 30', s: [4.889944, 52.381053, 4.8898158, 52.381125] },
      { template: 'supermarket', word: '@ekoplaza', s: [4.8898158, 52.381125, 4.889684, 52.381199] },
      { template: 'supermarket', word: '@ekoplaza', s: [4.889658, 52.381181, 4.889538, 52.381246] },
      { template: 'frites', word: 'SNACKCORNER', s: [4.889538, 52.381246, 4.889493, 52.381261] },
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
  // De Clercqstraat 24-40 (David 2026-12-22 on the clercq-24-40 block: "a bunch of those businesses are gone"). Read from the
  // 2025-07-03 panoramas and David's December 2026 photo (/mnt/project-files/de-clercqstraat-rows/shops-on-davids-photo.jpg);
  // Le Smash (34), Stacks Diner (32), Froda's at 40 (FSQ "Froda's - Sourdough Focaccia", 40H, 2026-11-13; Pasta Bros on the
  // 2025 panorama is gone) and IJscuypje on the Da Costakade corner (FSQ Da Costakade 30HS, 2026-07-13) were already right.
  { note: 'clercq-24-40', place: 'De Clercqstraat 38 (vacant)', pand: P('012166409'), why: 'David 2026-12-22: Keukenstudio van den Noort & Philip (one fascia over 38 and 36 on the 2025 panorama and his photo) has just moved out; drawn vacant until a new tenant is known',
    row: { template: 'vacant', word: '' } },
  { note: 'clercq-24-40', place: 'De Clercqstraat 36 (vacant)', pand: P('012166375'), why: 'the same kitchen studio, moved out (David 2026-12-22); the staleness successor MOAK Pancakes (FSQ, "De Clercqstraat 34") is on no photo',
    row: { template: 'vacant', word: '' } },
  { note: 'clercq-24-40', place: 'De Clercqstraat 30 (Coffeeshop Cheech & Chong\'s)', pand: P('012156077'), why: 'panorama 2025-07-03 and David\'s photo 2026-12: red front, Coffeeshop 2e Cheech & Chong\'s (FSQ 30hs, 2025-10-29); David 2026-12-22: IJscuypje moved to the Da Costakade corner',
    row: { template: 'coffeeshop', word: 'CHEECH CHONG S' } },
  { note: 'clercq-24-40', place: 'De Clercqstraat 28 (A & Meer)', pand: P('012162674'), why: 'panorama 2025-07-03: black front with green boards, A & Meer, kringloop and rijwielhandel (bikes, clothes, accessories); FSQ Rijwielhandel A & M; David 2026-12-22: the vintage and bike shop',
    row: { template: 'secondHand', word: 'A MEER' } },
  { note: 'clercq-24-40', place: 'De Clercqstraat 26 (Sunny Bites)', pand: P('012156993'), why: 'panorama 2025-07-03: white-framed shop window lettered Sunny Bites; the pand had no row',
    row: { template: 'takeaway', word: 'SUNNY BITES', at: [4.871627, 52.371352] } },
  { note: 'clercq-24-40', place: 'De Clercqstraat 24 (Stacks Deli)', pand: P('012156758'), why: 'panorama 2025-07-03: brown awning, Stacks DELI on the glass (Overture Stacks Deli, 24H); Flowers & Powers is gone',
    row: { template: 'deli', word: 'STACKS DELI' } },
  // Kalverstraat (David 2026-12-22, a ride from the Dam to the Munt: "why no name?"). Read from the 2025-06-30 panoramas
  // recording_2025-06-30_05-16-46_01066 to _01307.
  { note: 'kalverstraat', place: 'Kalverstraat 109 / Watersteeg (Taft Shoes)', pand: P('012176771'), why: 'the corner front is Taft\'s, its name on the black band; the pand has only Watersteeg home addresses, so no listing reached it',
    row: { template: 'shoes', word: 'TAFT', at: [4.891222, 52.369572] } },
  { note: 'kalverstraat', place: 'Kalverstraat 109 (Taft Shoes)', pand: P('012176770'), why: 'Taft sells shoes; the row said boutique', row: { template: 'shoes', word: 'TAFT' } },
  { note: 'kalverstraat', place: 'Kalverstraat 219-223 (Zeekr)', pand: P('012165110'), why: 'the car maker\'s showroom fills the ground floor of this pand; its name was filed on the pand across the street',
    row: { template: 'gallery', word: 'ZEEKR', at: [4.892674, 52.367457] } },
  { note: 'kalverstraat', place: 'Kalverstraat 226-230 (Kruidvat, Xenos, Intertoys)', pand: P('012175221'), why: 'the middle shop is Xenos; Zeekr is across the street', units: { 1: { template: 'variety', word: 'XENOS' } } },
  { note: 'kalverstraat', place: 'Kalverstraat 107 (Miniso)', pand: P('012175463'), why: 'red Miniso front; the row was an unnamed souvenir shop', row: { template: 'variety', word: 'MINISO' } },
  { note: 'kalverstraat', place: 'Kalverstraat 147 (Miracle Cash & More)', pand: P('012175744'), why: 'black front lettered Miracle Cash & More, a currency exchange; the row was an unnamed goods shop', row: { template: 'exchange', word: 'MIRACLE CASH MORE' } },
  { note: 'kalverstraat', place: 'Kalverstraat 27 (no shop)', pand: P('012175349'), why: 'a grey stone front of five frosted windows, no trade and no name; the wine bar came from the register\'s "bijeenkomstfunctie" (a meeting room)', row: { template: 'office', word: '' } },
  { note: 'kalverstraat', place: 'Kalverstraat 11-17 (Uniqlo, Pull & Bear)', pand: P('012165126'), why: 'Pull & Bear also fronts the Kalverstraat, south of the alley; no unit reached that window',
    layout: [
      { template: 'clothes', word: '@uniqlo', s: [4.892083, 52.372314, 4.892082, 52.372172] },
      { template: 'clothes', word: 'PULL BEAR', s: [4.8920724, 52.372079, 4.8920693, 52.3720397] },
      { template: 'clothes', word: '@uniqlo', s: [4.8926815, 52.3721719, 4.8926926, 52.3722339] },
      { template: 'clothes', word: 'PULL BEAR', s: [4.892669, 52.37198, 4.892675, 52.3721364] },
      { template: 'famServices', word: 'EFFECTORY', s: [4.892668, 52.37195, 4.892669, 52.371978] },
    ] },
  { note: 'kalverstraat', place: 'Kalverstraat 200-222 (The Sting, HEMA, Fashion Deal in the Kalverpassage)', pand: P('012165086'), why: 'The Sting in 200-202 and in the window north of the passage, HEMA behind the passage columns, Fashion Deal in the two windows south of it; the whole block was one STING and HEMA stood in The Sting\'s houses',
    layout: [
      { template: 'clothes', word: 'THE STING', s: [4.8919585, 52.3677264, 4.8918645, 52.3677848] },
      { template: 'clothes', word: 'THE STING', s: [4.8921935, 52.3675809, 4.8921629, 52.3676005] },
      { template: 'hema', word: '', s: [4.89235, 52.367482, 4.89222, 52.367565] },
      { template: 'clothes', word: 'FASHION DEAL', s: [4.8925033, 52.3673943, 4.8923678, 52.3674694] },
      { template: 'boutique', word: 'KOSIUKO', s: [4.891085, 52.367753, 4.891027, 52.367733] },
      { template: 'boutique', word: 'REPLAY', s: [4.891435, 52.367179, 4.8915458, 52.3671665] },
      { template: 'eatery', word: 'CALF BLOOM', s: [4.8915458, 52.3671665, 4.891684, 52.367151] },
      { template: 'boutique', word: 'STING', s: [4.890921, 52.367243, 4.8912342, 52.3672035] },
      { template: 'coffeeBar', word: 'BLUE', s: [4.8912342, 52.3672035, 4.891405, 52.367182] },
    ] },
  { note: 'kalverstraat', place: 'Kalverstraat 141-145 and Spui 3-5 (Rancho, Holland & Barrett)', pand: P('012165109'), why: 'Rancho steakhouse at 141 and in two houses on the Spui, Holland & Barrett over 143-145; Chatime (Spui 5) is the corner house, another pand',
    layout: [
      { template: 'restaurant', word: 'RANCHO STEAKHOUSE', s: [4.8911026, 52.3688928, 4.8911157, 52.368869] },
      { template: 'chemist', word: '@holland-and-barrett', s: [4.8911188, 52.3688633, 4.8911554, 52.3687968] },
      { template: 'boutique', word: 'BOAS VINTAGE', s: [4.891798, 52.368955, 4.891787, 52.36898] },
      { template: 'boutique', word: 'G STAR RAW', s: [4.891847, 52.368854, 4.891835, 52.368878] },
      { template: 'restaurant', word: 'RANCHO', s: [4.8913853, 52.3689618, 4.8912318, 52.3689433] },
    ] },
];
