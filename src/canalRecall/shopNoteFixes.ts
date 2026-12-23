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
    row: { template: 'toko', word: "RAM'S ROTI" }, units: { 0: { template: 'kidsClothes', word: '' }, 1: { template: 'toko', word: "RAM'S ROTI" } } },
  { note: '9b7ffa89', place: 'Tweede Hugo de Grootstraat 66-68', pand: P('012236745'), why: 'FSQ "Kringloop West", vintage and thrift, refreshed 2026-09; the 703 m2 BAG unit at no. 68. Sensemillia is round the corner (Gillis van Ledenberchstraat 135)',
    units: { 1: { template: 'secondHand', word: 'KRINGLOOP WEST' } } },
  { note: '5e3630b3', place: 'Admiraal de Ruijterweg 69', pand: P('012160841'), why: 'David: Turkish; FSQ "Warme bakker Nazar"', refine: 'turkishBakery' },
  { note: 'ef179f82', place: 'Jan van Galenstraat 172 (Gideon)', pand: P('012070659'), why: 'FSQ "Gideon Italiaander", Jan van Galenstraat 172, refreshed 2026-08; second-hand appliances (press: fridges, a flea-market merchant); red per David. Moved 2026-12-22 from the corner pand to the round tower beside it, where the city panorama of 2025-09-26 shows the red GIDEON board',
    row: { template: 'secondHand', word: 'GIDEON', at: [4.8494129, 52.3730065] }, refine: 'appliance', paint: '#c8102e' },
  { note: 'msg-20261222', place: 'Jan van Galenstraat 168 (Kapsalon Intermode)', pand: P('012141954'), why: 'The corner itself is a hairdresser: black KAPSALON INTERMODE boards on both sides, city panorama 2025-09-26',
    row: { template: 'hairdresser', word: 'KAPSALON INTERMODE', at: [4.8495353, 52.3729654] }, paint: '#59616b' },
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
    row: { template: 'boutique', word: 'GAYS & GADGETS' } },
  { note: 'evertsen-52-66', place: 'Jan Evertsenstraat 66 (Restaurant Ufuk)', pand: P('012131498'), why: 'panoramas 2024-12-06 and 2025-09-26: the corner shop letters Restaurant Ufuk, as no. 64 beside it does; the row had no name',
    row: { template: 'doner', word: 'UFUK' } },
  { note: 'evertsen-52-66', place: 'Jan Evertsenstraat 58 (Akdeniz Reizen)', pand: P('012134101'), why: 'panoramas 2024-12-06 and 2025-09-26: the board on the canopy reads Akdeniz Reizen; the pand had no row and drew the vacant front',
    row: { template: 'travelAgency', word: 'AKDENIZ REIZEN', at: [4.855841, 52.371146] } },
  // The 2026-12-17 corrections were staged and never published; each checked against newer listings on 2026-12-22.
  { note: '91bd835d', place: 'Jan van Galenstraat 169 (Meneer van Galen)', pand: P('012143309'), why: 'café licence granted 2026-08-26 and FSQ 2026-08-13 both say Meneer van Galen; the staged Jantje van Galen was the café before it',
    row: { template: 'brownBar', word: 'MENEER VAN GALEN', at: [4.856069, 52.374244] } },
  { note: '62dfcbce', place: 'Prinseneiland 20G (Balanzs)', pand: P('012177384'), why: 'David: a yoga studio; FSQ "Balanzs", refreshed 2026-02-18, pilates and yoga; it was drawn as a gym lettered BALANZ S',
    row: { template: 'fitness', word: 'BALANZS' }, refine: 'yoga' },
  { note: 'ab430234', place: 'Postjesweg 103 (Simit Paleis)', pand: P('012130557'), why: 'David: simit, Turkish bakery; FSQ "Simit Paleis", refreshed 2026-10-26', refine: 'turkishBakery' },
  { note: '78ec4674', place: 'Runstraat 26 (Nortvi)', pand: P('012173548'), why: 'David: luggage; FSQ "Nortvi", Luggage Store, refreshed 2026-11-11', refine: 'bags' },
  { note: '6bc0a2d5', place: 'Runstraat 24 (Freitag)', pand: P('012174854'), why: 'David: bags; FSQ "Freitag", refreshed 2026-11-11', refine: 'bags' },
  { note: '79b34597', place: 'Jan van Galenstraat / Mercatorstraat 87 (Helal Lokma)', pand: P('012104782'), why: 'the 2025 street photo letters HELAL LOKMA in red across this front, and FSQ has "Helal Lokma" at that point; the pand had no row and drew a house',
    row: { template: 'takeaway', word: 'HELAL LOKMA', at: [4.849761, 52.372785] } },
  { note: 'd9f1a280', place: 'Revaleiland 1 (Bar Hout)', pand: P('012246062'), why: 'FSQ "Bar Hout", refreshed 2026-11-01, at the south corner, where the street photo has its sign and terrace; the OSM point put the front round the back',
    row: { template: 'coffeeBar', word: 'BAR HOUT', at: [4.87859, 52.39248] } },
  // De Clercqstraat 24-40 (David 2026-12-22 on the clercq-24-40 block: "a bunch of those businesses are gone"). Read from the
  // 2025-07-03 panoramas and David's December 2026 photo (/mnt/project-files/de-clercqstraat-rows/shops-on-davids-photo.jpg);
  // Le Smash (34), Stacks Diner (32), Froda's at 40 (FSQ "Froda's - Sourdough Focaccia", 40H, 2026-11-13; Pasta Bros on the
  // 2025 panorama is gone) and IJscuypje on the Da Costakade corner (FSQ Da Costakade 30HS, 2026-07-13) were already right.
  { note: 'clercq-24-40', place: 'De Clercqstraat 38 (vacant)', pand: P('012166409'), why: 'David 2026-12-22: Keukenstudio van den Noort & Philip (one fascia over 38 and 36 on the 2025 panorama and his photo) has just moved out; drawn vacant until a new tenant is known',
    row: { template: 'vacant', word: '' } },
  { note: 'clercq-24-40', place: 'De Clercqstraat 36 (vacant)', pand: P('012166375'), why: 'the same kitchen studio, moved out (David 2026-12-22); the staleness successor MOAK Pancakes (FSQ, "De Clercqstraat 34") is on no photo',
    row: { template: 'vacant', word: '' } },
  { note: 'clercq-24-40', place: 'De Clercqstraat 30 (Coffeeshop Cheech & Chong\'s)', pand: P('012156077'), why: 'panorama 2025-07-03 and David\'s photo 2026-12: red front, Coffeeshop 2e Cheech & Chong\'s (FSQ 30hs, 2025-10-29); David 2026-12-22: IJscuypje moved to the Da Costakade corner',
    row: { template: 'coffeeshop', word: "CHEECH & CHONG'S" } },
  { note: 'clercq-24-40', place: 'De Clercqstraat 28 (A & Meer)', pand: P('012162674'), why: 'panorama 2025-07-03: black front with green boards, A & Meer, kringloop and rijwielhandel (bikes, clothes, accessories); FSQ Rijwielhandel A & M; David 2026-12-22: the vintage and bike shop',
    row: { template: 'secondHand', word: 'A MEER' } },
  { note: 'clercq-24-40', place: 'De Clercqstraat 26 (Sunny Bites)', pand: P('012156993'), why: 'panorama 2025-07-03: white-framed shop window lettered Sunny Bites; the pand had no row',
    row: { template: 'takeaway', word: 'SUNNY BITES', at: [4.871627, 52.371352] } },
  { note: 'clercq-24-40', place: 'De Clercqstraat 24 (Stacks Deli)', pand: P('012156758'), why: 'panorama 2025-07-03: brown awning, Stacks DELI on the glass (Overture Stacks Deli, 24H); Flowers & Powers is gone',
    row: { template: 'deli', word: 'STACKS DELI' } },
  // De Clercqstraat 79-109 (2026-12-22, for the block thread modelling these rows): its reads of the July 2025 panoramas and
  // FSQ, checked by date. 87 Freddy Fryday, 95 Van 't Spit and 107 Aquarium Vintage were already right; 109 not checked.
  { note: 'clercq-79-109', place: 'De Clercqstraat 79 (Jinja Asian)', pand: P('012086076'), why: 'FSQ "Jinja Asian", De Clercqstraat 79, 2026-11-06; one business over 79 and 81, keyed before to an old OSM outline (w276302812) the new model removes',
    row: { template: 'asian', word: 'JINJA ASIAN', at: [4.867998, 52.370198] } },
  { note: 'clercq-79-109', place: 'De Clercqstraat 81 (Jinja Asian)', pand: P('012125896'), why: 'the same restaurant as 79',
    row: { template: 'asian', word: 'JINJA ASIAN', at: [4.867905, 52.370177] } },
  { note: 'clercq-79-109', place: 'De Clercqstraat 83 (greengrocer)', pand: P('012114631'), why: 'panorama 2025-07: a greengrocer under a blue awning, name unread', row: { template: 'greengrocer', word: '' } },
  { note: 'clercq-79-109', place: 'De Clercqstraat 85 (Lyca Mobile)', pand: P('012148915'), why: 'panorama 2025-07: a Lyca Mobile phone shop; ROTISSERIE has no dated source', row: { template: 'phone', word: 'LYCA MOBILE' } },
  { note: 'clercq-79-109', place: 'De Clercqstraat 89 (tobacco and lottery)', pand: P('012138402'), why: 'panorama 2025-07: a tobacco and lottery shop, sign unread (Primera last listed 2022)', row: { template: 'tobacco', word: '' } },
  { note: 'clercq-79-109', place: 'De Clercqstraat 91 (Pazzi)', pand: P('012141698'), why: 'FSQ "Pazzi" 2024-09-02; one dark grey cafe over 91 and 93 on the 2025-07 panorama', row: { template: 'eatery', word: 'PAZZI' } },
  { note: 'clercq-79-109', place: 'De Clercqstraat 97 (vacant)', pand: P('012074050'), why: 'boarded up on the 2025-07 panorama; JunJun last listed 2023-10', row: { template: 'vacant', word: '' } },
  { note: 'clercq-79-109', place: 'De Clercqstraat 99 (Golden Nails)', pand: P('012063125'), why: 'panorama 2025-06: Golden Nails', row: { template: 'beautySalon', word: 'GOLDEN NAILS' } },
  { note: 'clercq-79-109', place: 'De Clercqstraat 101 (WAXination)', pand: P('012088314'), why: 'panorama 2025-06: WAXination; SABOR CUBANO has no dated source', row: { template: 'beautySalon', word: 'WAXINATION' } },
  { note: 'clercq-79-109', place: 'De Clercqstraat 103 (Personality)', pand: P('012118921'), why: 'panorama 2025-06: Personality', row: { template: 'boutique', word: 'PERSONALITY' } },
  { note: 'clercq-79-109', place: 'De Clercqstraat 105 (Fabus)', pand: P('012125629'), why: 'FSQ "Fabus", 2026-10-31', row: { template: 'famHoreca', word: 'FABUS' } },
  { note: 'clercq-111-129', place: 'De Clercqstraat 111 (Artizara)', pand: P('012131224'), why: 'panorama 2025-07: Artizara, oriental furniture and interiors (read by the block thread)', row: { template: 'furnishing', word: 'ARTIZARA' } },
  { note: 'clercq-111-129', place: 'De Clercqstraat 121 (Hiddenbody)', pand: P('012105186'), why: 'panorama 2025-06: Hiddenbody, unnamed in the game; trade not read, so the family front stays', row: { template: 'famGoods', word: 'HIDDENBODY' } },
  { note: 'flash-casino', place: 'Reguliersbreestraat 11 (Flash Casino)', pand: P('012179462'), why: 'panorama 2025-06: a tall wooden front with no sign between the gift shop and Dolce & Gelato; FSQ last saw Flash Casino 2024-04-20 (Ride the city, 2026-12-22)', row: { template: 'vacant', word: '' } },
  { note: 'flash-casino', place: 'Reguliersbreestraat 11, second pand (Flash Casino)', pand: P('012179465'), why: 'the same casino row on the next pand; the listing is older than the 2025-06 photo, so no casino is drawn here either', row: { template: 'vacant', word: '' } },
  { note: 'clercq-rest', place: 'De Clercqstraat 4 (Maurice Bikes)', pand: P('012156454'), why: 'panorama mid-2025 (read by the block thread): Maurice Bikes over 4 and 6', row: { template: 'bike', word: 'MAURICE BIKES' } },
  { note: 'clercq-rest', place: 'De Clercqstraat 6 (Maurice Bikes)', pand: P('012157618'), why: 'the same bike shop as 4', row: { template: 'bike', word: 'MAURICE BIKES' } },
  { note: 'clercq-rest', place: 'De Clercqstraat 50 (Kelly Phan Nails)', pand: P('012165919'), why: 'panorama mid-2025 (read by the block thread): Kelly Phan Nails; the row was vacant', row: { template: 'beautySalon', word: 'KELLY PHAN NAILS' } },
  { note: 'clercq-rest', place: 'De Clercqstraat 54 (Schoonenberg)', pand: P('012068916'), why: 'panorama mid-2025 (read by the block thread): Schoonenberg (FSQ 2024-03 agrees); MAKKER has no newer source', row: { template: 'optician', word: 'SCHOONENBERG' } },
  { note: 'clercq-rest', place: 'De Clercqstraat 58 (shoe repair)', pand: P('012135474'), why: 'panorama mid-2025 (read by the block thread): a shoe repairer; FSQ Meester Schoenmaker 2026-10', row: { template: 'famServices', word: 'SCHOENMAKER' } },
  { note: 'clercq-rest', place: 'De Clercqstraat 62 (not Sushi Top)', pand: P('012086480'), why: 'panorama mid-2025 (read by the block thread): Sushi Top is at 60 (its own row); 62 read as HOKO, unsure', row: { template: 'famGoods', word: '' } },
  { note: 'clercq-rest', place: 'De Clercqstraat 64 (Prins Hendrik Clinic)', pand: P('012079850'), why: 'panorama mid-2025 (read by the block thread): Prins Hendrik Clinic', row: { template: 'famHealth', word: 'PRINS HENDRIK' } },
  { note: 'clercq-rest', place: "De Clercqstraat 70 (Nina's)", pand: P('012064291'), why: 'panorama mid-2025 (read by the block thread): NINA\'S', row: { template: 'famGoods', word: 'NINA\'S' } },
  { note: 'clercq-rest', place: 'De Clercqstraat 72 (to let)', pand: P('012129992'), why: 'panorama mid-2025 (read by the block thread): to let; LAUNDRY last listed 2024-07', row: { template: 'vacant', word: '' } },
  { note: 'clercq-rest', place: 'De Clercqstraat 90 (DNA)', pand: P('012107485'), why: 'panorama mid-2025 (read by the block thread): DNA', row: { template: 'famGoods', word: 'DNA' } },
  { note: 'clercq-rest', place: 'De Clercqstraat 94 (Arena)', pand: P('012107399'), why: 'panorama mid-2025 (read by the block thread): ARENA', row: { template: 'famGoods', word: 'ARENA' } },
  { note: 'clercq-rest', place: 'De Clercqstraat 100 (Barbershop Mensplace)', pand: P('012237249'), why: 'panorama mid-2025 (read by the block thread): Barbershop Mensplace (FSQ 2026-04)', row: { template: 'beautySalon', word: 'MENSPLACE' } },
  { note: 'clercq-rest', place: 'De Clercqstraat 122 (Picture It)', pand: P('012087264'), why: 'panorama mid-2025 (read by the block thread): Picture It (Boyd Hairstyling last listed 2020)', row: { template: 'famGoods', word: 'PICTURE IT' } },
  { note: 'clercq-rest', place: 'De Clercqstraat 7 (Sterk)', pand: P('012236141'), why: 'panorama mid-2025 (read by the block thread): Sterk, the night shop over 1 to 9 (FSQ 2026-11), not a wine shop', row: { template: 'minimarket', word: 'STERK' } },
  { note: 'clercq-rest', place: 'De Clercqstraat 13 (wasserette)', pand: P('012164219'), why: 'panorama mid-2025 (read by the block thread): a wasserette; TER BEEN & VAN came from an estate agent listed at 23', row: { template: 'laundry', word: '' } },
  { note: 'clercq-rest', place: 'De Clercqstraat 15 (Michel de Letter)', pand: P('012165505'), why: 'panorama mid-2025 (read by the block thread): Michel de Letter', row: { template: 'famGoods', word: 'MICHEL DE LETTER' } },
  { note: 'clercq-rest', place: 'De Clercqstraat 17 (closed)', pand: P('012152830'), why: 'panorama mid-2025 (read by the block thread): closed', row: { template: 'vacant', word: '' } },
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
  // Job A (mistral/shop-tenants, 2026-12-23): of the 39 high-confidence tenant changes only this one is a
  // mechanically clean row swap (same template, chain word, no competing unit words); the rest need per-unit
  // layout review first — see docs/handoff/fixes-a-b.md. Job A's Dr. Pieper at Kinkerstraat 142H was a
  // misread: 140A and 142 share pand 0363100012237340, where the game already draws TAKUMI RAMEN at 140A
  // (David, 2026-12-23: "takumi is still there"), so no rename there.
  { note: 'jobA-20261223', place: 'Kinkerstraat 209 (Specsavers)', pand: P('012130890'), why: 'job A high-confidence (two independent sources agree): Specsavers at Kinkerstraat 209, not Pearle; chain word swap on the same optician row',
    row: { template: 'optician', word: '@specsavers' } },
  { note: 'jobA-20261223', place: 'Kinkerstraat 21H (Salumeria Italiana)', pand: P('012165338'), why: 'job A high-confidence, confirmed by David 2026-12-23: Salumeria Italiana at Kinkerstraat 21H, not SILKTHAI; single row with no competing units, trade changed to an Italian deli',
    row: { template: 'deli', word: 'SALUMERIA ITALIANA' } },
];
