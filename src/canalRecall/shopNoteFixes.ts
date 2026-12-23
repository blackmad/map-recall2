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
  // The ten new streets of 2026-12-23: every ground floor beside its newest city panorama.
  { note: 'ten-streets', place: 'Admiraal de Ruijterweg 111-125 (Zout Cosmetics)', pand: P('012158914'), why: 'panorama 2025-07: Zout Cosmetics on the window', row: { template: 'cosmetics', word: 'ZOUT COSMETICS', at: [4.8589588, 52.3728398] } },
  { note: 'ten-streets', place: 'Admiraal de Ruijterweg 127-137 (Het Ruytertje)', pand: P('012157432'), why: 'panorama 2025-07: daycare Het Ruytertje; FSQ 2025-09', row: { template: 'famServices', word: 'HET RUYTERTJE', at: [4.8587791, 52.3734192] }, refine: 'daycare' },
  { note: 'ten-streets', place: 'Admiraal de Ruijterweg 151-161 (A-Z Decoraties)', pand: P('012159539'), why: 'panorama 2025-07: plasterer and decorator, STUKADOORSWERKEN on the board', row: { template: 'famServices', word: 'A-Z DECORATIES', at: [4.8584369, 52.3745234] }, refine: 'office' },
  { note: 'ten-streets', place: 'Admiraal de Ruijterweg 167-177 (Vallei)', pand: P('012165147'), why: 'panorama 2025-09: a daycare, Vallei on the glass', row: { template: 'famServices', word: 'VALLEI', at: [4.8582021, 52.3752778] }, refine: 'daycare' },
  { note: 'ten-streets', place: 'Admiraal de Ruijterweg 179-189 (Dayaa Hairstyling)', pand: P('012161773'), why: 'panorama 2025-09: Dayaa Hairstyling', row: { template: 'hairdresser', word: 'DAYAA HAIRSTYLING', at: [4.8581116, 52.3755681] } },
  { note: 'ten-streets', place: 'Admiraal de Ruijterweg 179-189 (White Label Praktijk)', pand: P('012157761'), why: 'panorama 2025-09: White Label Praktijk; FSQ 2025-12, Shalom Shoarma last listed 2024-04', row: { template: 'dentalClinic', word: 'WHITE LABEL PRAKTIJK', at: [4.8581307, 52.3755064] } },
  { note: 'ten-streets', place: 'Admiraal de Ruijterweg 221-227 (Stone & Bridges)', pand: P('012163283'), why: 'panorama 2025-09: Stone & Bridges; JILL AND SISI has no dated source', row: { template: 'hairdresser', word: 'STONE & BRIDGES', at: [4.8575954, 52.3772245] } },
  { note: 'ten-streets', place: 'Admiraal de Ruijterweg 29-43 (Mehtap)', pand: P('012162275'), why: 'panorama 2025-07: the restaurant half of Mehtap; FSQ 2026-06', row: { template: 'eatery', word: 'MEHTAP', at: [4.8624359, 52.3709092] } },
  { note: 'ten-streets', place: 'Admiraal de Ruijterweg 29-43 (Salon)', pand: P('012160600'), why: 'panorama 2025-07: SALON on the glass, the rest unread', row: { template: 'hairdresser', word: 'SALON', at: [4.8625979, 52.3708779] } },
  { note: 'ten-streets', place: 'Admiraal de Ruijterweg 45-55 (Sarra Com)', pand: P('012161574'), why: 'panorama 2025-07: Sarra Com, phone repair', row: { template: 'phone', word: 'SARRA COM', at: [4.8620308, 52.370987] } },
  { note: 'ten-streets', place: 'Admiraal de Ruijterweg 65-71 (De Vijl)', pand: P('012166595'), why: 'panorama 2025-07: De Vijl runs round the corner over this pand', row: { template: 'hardware', word: 'DE VIJL', at: [4.8609428, 52.3711463] } },
  { note: 'ten-streets', place: 'Admiraal de Ruijterweg 73-77 (Re-Design Kleding)', pand: P('012164543'), why: 'panorama 2025-07: Re-Design Kleding', row: { template: 'secondHand', word: 'RE-DESIGN KLEDING', at: [4.8602567, 52.3713283] } },
  { note: 'ten-streets', place: 'Admiraal de Ruijterweg 98-116 (Yoga Club)', pand: P('012160851'), why: 'panorama 2025-07 and FSQ "De Yoga Club" 2025-11', row: { template: 'fitness', word: 'YOGA CLUB', at: [4.859391, 52.3726091] }, refine: 'yoga' },
  { note: 'ten-streets', place: 'Admiraal de Ruijterweg 99-109 (Hannah\'S)', pand: P('012153580'), why: 'panorama 2025-07 and FSQ 2026-09', row: { template: 'eatery', word: 'HANNAH\'S', at: [4.8590785, 52.372454] } },
  { note: 'ten-streets', place: 'Beethovenstraat 105-119 (Iki Clinic)', pand: P('012151953'), why: 'panorama 2025-07: I Do I Do at 105, Iki Clinic beyond the doors', row: { template: 'dentalClinic', word: 'IKI CLINIC', at: [4.8768594, 52.3453572] },
    layout: [
      { template: 'dentalClinic', word: 'IKI CLINIC', s: [4.876868, 52.3454109, 4.8768508, 52.3453036] },
      { template: 'tailor', word: 'I DO I DO', s: [4.8768844, 52.3455138, 4.8768737, 52.3454467] },
    ] },
  { note: 'ten-streets', place: 'Beethovenstraat 23-27 (Oso Couture)', pand: P('012130614'), why: 'panorama 2025-07: the wine shop round the corner reads B.J. de Logie; FSQ 2026-06', row: { template: 'boutique', word: 'OSO COUTURE', at: [4.8776415, 52.349203] },
    layout: [
      { template: 'boutique', word: 'OSO COUTURE', s: [4.877687, 52.349245, 4.877596, 52.349161] },
      { template: 'wineShop', word: 'B.J. DE LOGIE', s: [4.877598, 52.349153, 4.877662, 52.349127] },
    ] },
  { note: 'ten-streets', place: 'Beethovenstraat 3-9 (Spiegelgracht Juweliers)', pand: P('012125432'), why: 'panorama 2025-07: Spiegelgracht Juweliers; La Ligna last listed 2014', row: { template: 'jeweller', word: 'SPIEGELGRACHT JUWELIERS', at: [4.8784222, 52.349916] },
    layout: [
      { template: 'jeweller', word: 'SPIEGELGRACHT JUWELIERS', s: [4.8784662, 52.3499564, 4.8783781, 52.3498756] },
      { template: 'toyShop', word: 'MINIMARKT', s: [4.8785576, 52.3500401, 4.8784678, 52.3499579] },
    ] },
  { note: 'ten-streets', place: 'Beethovenstraat 3-9 (The English Hatter)', pand: P('012082698'), why: 'panorama 2025-07: The English Hatter in the first bay, Munro in the rest and round the corner', row: { template: 'boutique', word: 'THE ENGLISH HATTER', at: [4.8783557, 52.3498552] },
    layout: [
      { template: 'boutique', word: 'THE ENGLISH HATTER', s: [4.8783733, 52.3498713, 4.8783382, 52.3498392] },
      { template: 'boutique', word: 'MUNRO', s: [4.8783374, 52.3498384, 4.8782321, 52.349742] },
      { template: 'boutique', word: 'MUNRO', s: [4.87822846, 52.34973671, 4.8782114, 52.34970113] },
      { template: 'boutique', word: 'MUNRO', s: [4.87821464, 52.34969567, 4.87825142, 52.34968068] },
    ] },
  { note: 'ten-streets', place: 'Beethovenstraat 81-91 (Sim Strength In Motion)', pand: P('012070836'), why: 'panorama 2025-07: Sim right of the doors, K/C Move left of them', row: { template: 'fitness', word: 'SIM STRENGTH IN MOTION', at: [4.8769887, 52.3461909] },
    layout: [
      { template: 'fitness', word: 'SIM STRENGTH IN MOTION', s: [4.876994, 52.3462222, 4.8769835, 52.3461596] },
      { template: 'fitness', word: 'K C MOVE', s: [4.8770187, 52.3463706, 4.8770081, 52.3463071] },
    ] },
  { note: 'ten-streets', place: 'Beethovenstraat 93-103 (I Do I Do)', pand: P('012085412'), why: 'panorama 2025-07: the physiotherapist left of the doors, I Do I Do right of them', row: { template: 'tailor', word: 'I DO I DO', at: [4.8768926, 52.3455697] },
    layout: [
      { template: 'tailor', word: 'I DO I DO', s: [4.8769013, 52.3456234, 4.8768839, 52.345516] },
      { template: 'famHealth', word: 'NOLET', s: [4.8769187, 52.3457307, 4.8769071, 52.3456591] },
    ] },
  { note: 'ten-streets', place: 'Beethovenstraat 96-86 (@Het-Zwarte-Fietsenplan)', pand: P('012112655'), why: 'panorama 2025-07: The Phone Lab, The Bowl, Hartman Cigars, Het Zwarte Fietsenplan; FSQ 2025-08 to 2026-08', row: { template: 'bike', word: '@het-zwarte-fietsenplan', at: [4.8767231, 52.3473299] },
    layout: [
      { template: 'bike', word: '@het-zwarte-fietsenplan', s: [4.8767183, 52.3472986, 4.8767278, 52.3473612] },
      { template: 'phone', word: 'THE PHONE LAB', s: [4.8766933, 52.3471348, 4.8767014, 52.3471876] },
      { template: 'coffeeBar', word: 'THE BOWL', s: [4.8767014, 52.3471876, 4.87671, 52.347244] },
      { template: 'tobacco', word: 'HARTMAN CIGARS', s: [4.8767106, 52.3472484, 4.8767183, 52.3472986] },
    ] },
  { note: 'ten-streets', place: 'Beethovenstraat 96-86 (Het Haartheater)', pand: P('012115027'), why: 'panorama 2025-07 and FSQ 2024-09', row: { template: 'hairdresser', word: 'HET HAARTHEATER', at: [4.8765226, 52.3470171] } },
  { note: 'ten-streets', place: 'Ferdinand Bolstraat 106-108 (Van Haren)', pand: P('012153320'), why: 'panorama 2025-09 and FSQ 2026-06; Ananda is at no. 91', row: { template: 'shoeShop', word: 'VAN HAREN', at: [4.8906127, 52.3537822] } },
  { note: 'ten-streets', place: 'Ferdinand Bolstraat 33-43 (kruidvat)', pand: P('012236036'), why: 'panorama 2025-09: Kruidvat, Rolling Sweets, Hans Anders', row: { template: 'kruidvat', word: '', at: [4.8905883, 52.355731] },
    layout: [
      { template: 'kruidvat', word: '', s: [4.8906051, 52.3558343, 4.8905714, 52.3556277] },
      { template: 'takeaway', word: 'ROLLINGSWEETS', s: [4.8905713, 52.3556268, 4.8905646, 52.3555856] },
      { template: 'opticien', word: 'HANS ANDERS', s: [4.8905643, 52.3555838, 4.8905574, 52.3555418] },
      { template: 'opticien', word: 'HANS ANDERS', s: [4.8905689, 52.3555245, 4.8906624, 52.3555435] },
      { template: 'brownBar', word: 'EDDY BAR', s: [4.8906638, 52.3555438, 4.8907601, 52.3555634] },
    ] },
  { note: 'ten-streets', place: 'Marnixstraat 182-188 (Loos & Boukema)', pand: P('012170810'), why: 'panorama 2024-12: Loos & Boukema, lawyers', row: { template: 'office', word: 'LOOS & BOUKEMA', at: [4.8757302, 52.3718133] } },
  { note: 'ten-streets', place: 'Marnixstraat 319-335 (Br 020)', pand: P('012168434'), why: 'FSQ "Br020", Marnixstraat 325, 2026-10; the same sign on the 2025-07 panorama', row: { template: 'brownBar', word: 'BR 020', at: [4.8761419, 52.3729375] } },
  { note: 'ten-streets', place: 'Overtoom 224-248 (Movements.)', pand: P('012237036'), why: 'panorama 2025-07 and FSQ "Movements. Yoga" 2026-11', row: { template: 'fitness', word: 'MOVEMENTS.', at: [4.870498, 52.361629] }, refine: 'yoga' },
  { note: 'ten-streets', place: 'Overtoom 224-248 (Cutz & Co)', pand: P('012235886'), why: 'panorama 2025-07; FSQ "Cutz & Co" 2025-12', row: { template: 'hairdresser', word: 'CUTZ & CO', at: [4.8706932, 52.361679] },
    layout: [
      { template: 'hairdresser', word: 'CUTZ & CO', s: [4.87067375, 52.36167398, 4.87071257, 52.36168397] },
      { template: 'recordShop', word: 'VINYLIFY', s: [4.87060115, 52.36165531, 4.87064186, 52.36166578] },
    ] },
  { note: 'ten-streets', place: 'Overtoom 250-262 (Baby Spa)', pand: P('012163426'), why: 'panorama 2025-07: BabySpa Overtoom', row: { template: 'beautySalon', word: 'BABY SPA', at: [4.8698306, 52.3614575] } },
  { note: 'ten-streets', place: 'Overtoom 306-318 (Nowrozy)', pand: P('012162539'), why: 'panorama 2025-07: Perzische tapijten Nowrozy; FSQ 2025-08', row: { template: 'famGoods', word: 'NOWROZY', at: [4.8676045, 52.3608978] }, refine: 'carpet' },
  { note: 'ten-streets', place: 'Overtoom 334-344 (Wereldkids)', pand: P('012160011'), why: 'FSQ "Kindercentrum Wereldkids" 2025-09; a building site on the 2025-07 panorama with the daycare announced', row: { template: 'famServices', word: 'WERELDKIDS', at: [4.8664155, 52.3606329] }, refine: 'daycare' },
  { note: 'ten-streets', place: 'Overtoom 346-356 (Megamasters)', pand: P('012161547'), why: 'panorama 2025-07: Megamasters Computers is in this house, not next door', row: { template: 'electronics', word: 'MEGAMASTERS', at: [4.8657552, 52.3604863] } },
  { note: 'ten-streets', place: 'Overtoom 346-356 (vacant)', pand: P('012155953'), why: 'panorama 2025-07: a curtained window; Megamasters is next door', row: { template: 'vacant', word: '', at: [4.8658089, 52.3604983] } },
  { note: 'ten-streets', place: 'Overtoom 390-398 (Abyssinia)', pand: P('012149625'), why: 'panorama 2025-06 and FSQ 2026-11', row: { template: 'eatery', word: 'ABYSSINIA', at: [4.8653029, 52.3604533] } },
  { note: 'ten-streets', place: 'Overtoom 390-398 (Fabricati)', pand: P('012067918'), why: 'panorama 2025-07: Fabricati over both houses', row: { template: 'furnishing', word: 'FABRICATI', at: [4.8649726, 52.3603105] } },
  { note: 'ten-streets', place: 'Overtoom 428-442 (Phone-Master)', pand: P('012092244'), why: 'panorama 2025-07: Phone-Master Telecom over 440 and 442', row: { template: 'phone', word: 'PHONE-MASTER', at: [4.8628093, 52.3598035] } },
  { note: 'ten-streets', place: 'Overtoom 428-442 (Phone-Master)', pand: P('012091204'), why: 'panorama 2025-07: Phone-Master Telecom over 440 and 442', row: { template: 'phone', word: 'PHONE-MASTER', at: [4.8627435, 52.3597874] } },
  { note: 'ten-streets', place: 'Overtoom 428-442 (Boconcept)', pand: P('012146348'), why: 'panorama 2025-07: BoConcept over both houses', row: { template: 'furnishing', word: 'BOCONCEPT', at: [4.8632004, 52.359899] } },
  { note: 'ten-streets', place: 'Overtoom 444-458 (ah)', pand: P('012145296'), why: 'panorama 2025-07: Albert Heijn runs on into this house', row: { template: 'ah', word: '', at: [4.862411, 52.3597074] } },
  { note: 'ten-streets', place: 'Overtoom 476-486 (Upcycle)', pand: P('012165833'), why: 'panorama 2025-07: Upcycle, laundry and clothing repair', row: { template: 'laundry', word: 'UPCYCLE', at: [4.8605301, 52.3592275] } },
  { note: 'ten-streets', place: 'Overtoom 524-546 (Rijwielstalling)', pand: P('012110516'), why: 'panorama 2025-07: Rijwielstalling 528', row: { template: 'bike', word: 'RIJWIELSTALLING', at: [4.8583742, 52.3586641] } },
  { note: 'ten-streets', place: 'Overtoom 558-576 (Bike-To-Go)', pand: P('012129125'), why: 'panorama 2025-07: Bike-to-go, bicycles in the window', row: { template: 'bike', word: 'BIKE-TO-GO', at: [4.8559755, 52.3580359] } },
  { note: 'ten-streets', place: 'Sarphatistraat 183-197 (Heaven Thai Spa)', pand: P('012181391'), why: 'panorama 2025-06: Heaven Thai Spa', row: { template: 'beautySalon', word: 'HEAVEN THAI SPA', at: [4.9145444, 52.3626775] } },
  { note: 'ten-streets', place: 'Spaarndammerstraat 139-149 (Pets\' Delight)', pand: P('012101946'), why: 'panorama 2025-10: Pets\' Delight', row: { template: 'petShop', word: 'PETS\' DELIGHT', at: [4.878038, 52.391202] } },
  { note: 'ten-streets', place: 'Spaarndammerstraat 460 (Baut)', pand: P('012160377'), why: 'FSQ "BAUT", Spaarndammerstraat 460, 2025-11, and "Bar Baut" 2026-09', row: { template: 'eatery', word: 'BAUT', at: [4.8801691, 52.3886564] } },
  { note: 'ten-streets', place: 'Spaarndammerstraat 50-34 (Casse-Cou Club)', pand: P('012233661'), why: 'panorama 2025-09 and FSQ 2025-10', row: { template: 'tattoo', word: 'CASSE-COU CLUB', at: [4.8812039, 52.3873724] } },
  { note: 'ten-streets', place: 'Spaarndammerstraat 57-63 (Bert Verlaan)', pand: P('012137862'), why: 'panorama 2024-09: chemist and beauty salon Bert Verlaan', row: { template: 'drugstore', word: 'BERT VERLAAN', at: [4.8792262, 52.3894215] } },
  { note: 'ten-streets', place: 'Spaarndammerstraat 69-83 (Huisartsen)', pand: P('012236461'), why: 'FSQ 2026-11: a physiotherapist and the family doctors of the Spaarndammerbuurt; no lettering on the 2025-09 panorama', row: { template: 'famHealth', word: 'HUISARTSEN', at: [4.8790468, 52.3896444] } },
  { note: 'ten-streets', place: 'Spaarndammerstraat 760-632 (Prisma)', pand: P('012154331'), why: 'panorama 2025-09: Prisma on the glass', row: { template: 'famServices', word: 'PRISMA', at: [4.878861, 52.3902825] }, refine: 'office' },
  { note: 'ten-streets', place: 'Spaarndammerstraat 760-632 (Kardesler Market)', pand: P('012080072'), why: 'panorama 2025-09: Renato\'s left, Kardesler right; FSQ puts Renato\'s at 772, 2026-11', row: { template: 'greengrocer', word: 'KARDESLER MARKET', at: [4.8786944, 52.3904908] },
    layout: [
      { template: 'greengrocer', word: 'KARDESLER MARKET', s: [4.87867973, 52.39050906, 4.87870899, 52.39047254] },
      { template: 'eatery', word: 'RENATO\'S', s: [4.87862772, 52.39057399, 4.87865503, 52.3905399] },
    ] },
  { note: 'ten-streets', place: 'Spaarndammerstraat 760-632 (Westerpark)', pand: P('012071564'), why: 'panorama 2025-09: Laserlab left, a phone repairer right', row: { template: 'phone', word: 'WESTERPARK', at: [4.8791744, 52.3898909] },
    layout: [
      { template: 'phone', word: 'WESTERPARK', s: [4.8791614, 52.3899071, 4.8791874, 52.3898747] },
      { template: 'beautySalon', word: 'LASERLAB', s: [4.8791355, 52.3899396, 4.8791608, 52.3899079] },
    ] },
  { note: 'ten-streets', place: 'Spaarndammerstraat 85-111 (kruidvat)', pand: P('012161608'), why: 'panorama 2025-09: Kruidvat over four windows, then Tabeya (no. 107); Renato\'s is at 772; the two fronts beyond could not be read', row: { template: 'kruidvat', word: '', at: [4.8785313, 52.3902881] },
    layout: [
      { template: 'kruidvat', word: '', s: [4.8785948, 52.390208, 4.8784678, 52.3903682] },
      { template: 'minimarket', word: 'TABEYA', s: [4.8784665, 52.3903698, 4.8784337, 52.390411] },
      { template: 'vacant', word: '', s: [4.8784325, 52.3904127, 4.8783381, 52.3905315] },
    ] },
  { note: 'ten-streets', place: 'Spaarndammerstraat 85-111 (Jelle)', pand: P('012138368'), why: 'panorama 2025-09 and FSQ "Snackbar Jelle" 2026-09', row: { template: 'frites', word: 'JELLE', at: [4.8787981, 52.3899525] } },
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
