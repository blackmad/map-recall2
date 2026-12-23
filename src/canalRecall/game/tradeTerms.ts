// What people type for a trade, in English and Dutch, by the kind phrase a place carries ("a musical instrument shop"):
// "guitar", "gitaar" and "muziekwinkel" all list the guitar shops (David 2026-12-23). Pure; placeSearch.ts ranks a trade
// match below every match on a name.

/** [the kind phrase says this, words that find it]. A phrase takes every row it matches, and always its own words. */
const TRADES: ReadonlyArray<readonly [RegExp, string]> = [
  [/musical instrument|piano/, 'music muziek muziekwinkel muziekhandel muziekinstrumenten instruments'],
  [/musical instrument/, 'guitar guitars gitaar gitaren drums'],
  [/violin/, 'viool vioolbouwer'],
  [/music shop|record shop/, 'records vinyl lp platen platenzaak platenwinkel cd music muziek'],
  [/bicycle|bike/, 'bike bikes bicycle cycle fiets fietsen fietsenwinkel fietsenmaker rijwielhandel'],
  [/bicycle rental/, 'rent hire fietsverhuur'],
  [/bookshop/, 'books bookstore boek boeken boekhandel boekwinkel'],
  [/clothing|boutique|clothes/, 'clothes fashion mode kleding kledingwinkel boutique'],
  [/children’s clothing|baby goods/, 'kids baby kinderkleding babywinkel'],
  [/shoe shop/, 'shoes sneakers schoenen schoenenwinkel'],
  [/shoemaker|shoe repair/, 'cobbler shoe repair schoenmaker'],
  [/bakery|patisserie/, 'baker bread pastry cake bakker bakkerij brood banket taart'],
  [/butcher/, 'meat slager slagerij vlees'],
  [/fishmonger/, 'fish herring vis viswinkel vishandel haring'],
  [/cheese/, 'kaas kaaswinkel'],
  [/greengrocer/, 'vegetables fruit groente groenteboer groentewinkel'],
  [/supermarket|grocery/, 'supermarkt groceries boodschappen'],
  [/convenience store/, 'night shop avondwinkel nachtwinkel minimarket buurtsuper'],
  [/off-licence|wine shop|winery/, 'liquor wine drinks slijterij wijn wijnhandel wijnwinkel'],
  [/deli/, 'delicatessen delicatessenwinkel traiteur'],
  [/caterer/, 'catering traiteur'],
  [/chocolate/, 'chocolade chocolaterie bonbons'],
  [/sweet shop|nut and sweet|nuts shop/, 'candy sweets nuts snoep snoepwinkel noten'],
  [/ice-cream/, 'ice cream icecream gelato ijs ijssalon ijswinkel'],
  [/tea shop/, 'thee theewinkel'],
  [/waffle|pancake/, 'waffles pancakes wafels pannenkoeken'],
  [/café|coffee bar|coffee shop|internet cafe/, 'cafe coffee espresso koffie koffiebar koffiezaak'],
  [/coffeeshop|marihuana|hemp|growshop|headshop|drug paraphernalia/, 'weed cannabis marijuana wiet coffeeshop'],
  [/smartshop/, 'truffles smartshop'],
  [/pub|\bbar\b|brown café|nightclub/, 'bar pub cafe kroeg beer bier drinks borrel'],
  [/nightclub/, 'club disco nachtclub'],
  [/cocktail/, 'cocktails'],
  [/restaurant|place to eat|food court/, 'restaurant food dinner lunch eten eethuis'],
  [/fast-food|snack bar|takeaway|chip shop/, 'fastfood snackbar snack fries chips friet patat frituur cafetaria afhaal'],
  [/kebab/, 'kebab doner shoarma'],
  [/pizz/, 'pizza pizzeria'],
  [/toko/, 'asian indonesian surinamese'],
  [/hotel|hostel|guest house/, 'hotel sleep overnachten bed breakfast accommodation'],
  [/hairdress/, 'hair haircut barber kapper kapsalon barbershop'],
  [/beauty salon/, 'nails beauty nagels nagelstudio schoonheidssalon'],
  [/massage/, 'spa massagesalon'],
  [/tattoo/, 'piercing tatoeage'],
  [/chemist|pharmacy/, 'drugstore drogist drogisterij apotheek medicine medicijnen'],
  [/cosmetics|perfumery/, 'makeup perfume parfum parfumerie'],
  [/optician|sunglasses/, 'glasses eyewear bril brillen opticien'],
  [/hearing-aid/, 'audicien hoortoestel hearing'],
  [/jeweller|watch shop|gold buyer/, 'jewelry jewellery jewels rings sieraden juwelier horloge horloges goud diamonds'],
  [/florist/, 'flowers flower plants bloemen bloemist bloemenwinkel planten'],
  [/garden centre/, 'plants tuincentrum planten'],
  [/gift shop|tourist shop/, 'gifts souvenir souvenirs cadeau cadeauwinkel'],
  [/homeware|furniture|furnishing|bed shop|kitchen shop|lighting|carpet|flooring|curtain|bathroom/, 'interior home interieur woonwinkel meubels'],
  [/bed shop/, 'mattress matras bedden slapen'], [/kitchen shop/, 'keuken keukens'], [/lighting/, 'lamps lamp lampen verlichting'],
  [/carpet|flooring/, 'rugs floor tapijt vloer vloeren'], [/curtain|window blind/, 'gordijnen curtains'], [/bathroom/, 'badkamer sanitair'],
  [/hardware|DIY|paint shop|tool hire/, 'tools paint diy gereedschap ijzerwaren ijzerhandel doe het zelf bouwmarkt verf verfwinkel'],
  [/key cutter|locksmith/, 'keys sleutels slotenmaker sleutelmaker'],
  [/second-hand|charity|antiques/, 'vintage thrift secondhand second hand tweedehands kringloop kringloopwinkel antiek'],
  [/gallery|arts centre|atelier/, 'art gallery kunst galerie'],
  [/frame shop/, 'framing lijst lijsten lijstenmaker'],
  [/museum/, 'museum art'],
  [/toy shop|games shop|model shop/, 'toys games speelgoed spellen speelgoedwinkel'],
  [/pet shop|pet grooming/, 'pets dog cat dierenwinkel huisdier trimsalon hond kat'], [/\bvet\b/, 'veterinary animal dierenarts'],
  [/phone shop/, 'mobile telecom telefoon telefoonwinkel'],
  [/computer|electronics|appliance|hifi|electrical/, 'electronics computers laptop audio elektronica witgoed'],
  [/photo|camera/, 'camera photography foto fotograaf fotowinkel'],
  [/copy shop|printer ink/, 'printing print copy drukkerij kopieerwinkel'],
  [/stationery|craft shop/, 'paper pens papier kantoorartikelen kantoorboekhandel hobby art supplies'],
  [/fabric|sewing|wool/, 'fabrics sewing knitting yarn stoffen stof naaimachine wol garen fournituren'],
  [/tailor/, 'alterations kleermaker kledingreparatie'],
  [/laundry|dry clean/, 'laundrette launderette dry cleaning wasserette stomerij wassalon'],
  [/tobacconist|newsagent|kiosk|e-cigarette/, 'tobacco cigarettes cigars vape magazines tabak sigaren sigarenwinkel tijdschriften'],
  [/sports|outdoor|ski shop|scuba/, 'sport sports sportwinkel outdoor'], [/gym|sports centre/, 'fitness sportschool'], [/yoga/, 'yoga pilates'],
  [/bag shop|leather|accessories/, 'bags bag tassen tassenwinkel leer handbags'],
  [/dentist|dentures/, 'dental tandarts tandartspraktijk'],
  [/doctors|clinic|health (centre|practice)/, 'doctor gp huisarts dokter kliniek'],
  [/physiotherap/, 'physio fysio fysiotherapie fysiotherapeut'], [/psychotherap|counselling/, 'psychologist psycholoog therapy therapie'], [/midwife/, 'verloskundige'],
  [/childcare/, 'daycare nursery kinderopvang kinderdagverblijf creche'],
  [/estate agent/, 'real estate makelaar makelaardij'], [/travel agency/, 'travel reisbureau reizen'],
  [/money|currency exchange|\bbank\b/, 'bank exchange wisselkantoor geld'],
  [/garage|car (dealer|parts)|tyre/, 'car cars auto autogarage garage banden autodealer'], [/moped|scooter|motorcycle/, 'scooter scooters moped motor motorbike brommer'],
  [/filling station/, 'petrol gas benzine tankstation'],
  [/erotic|strip club/, 'sex seksshop sexshop erotiek erotica'],
  [/variety|department store|general shop/, 'warenhuis department huishoudelijk'],
  [/party shop/, 'costumes feest feestwinkel'], [/post office/, 'post postkantoor'], [/funeral/, 'uitvaart begrafenis'],
  [/upholsterer/, 'stoffeerder upholstery'], [/health food|supplements|vegan/, 'organic biologisch natuurwinkel reformwinkel'],
];
const held = new Map<string, string>();
/** Space-separated words that find a place of this kind ('' for a kind with none). `extra`: its own (a kitchen, a listing's category). */
export function tradeTerms(kind: string, extra = '', name = ''): string {
  // A violin or piano maker is mapped as any musical instrument shop, and sells no guitars.
  if (kind.includes('musical instrument') && /viool|violin|strijk|cello|piano|vleugel/i.test(name)) kind = /piano|vleugel/i.test(name) ? 'a piano shop' : 'a violin shop, music';
  let words = held.get(kind);
  if (words === undefined) {
    const own = kind.replace(/^an? /, '');
    words = !own ? '' : [own, ...(/\bshop\b|\bstore\b/.test(own) ? ['shop store winkel'] : []), ...TRADES.filter(([says]) => says.test(own)).map(([, terms]) => terms)].join(' ');
    held.set(kind, words);
  }
  return extra ? `${words} ${extra}` : words;
}
