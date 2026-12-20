// Lane generic-refine-20261218 (David 12-18: "we probably don't have 940 furniture stores in AMS"): the generic goods
// front (famGoods, drawn as a furniture showroom) stood on 940 rows. Two causes:
//
//   741 fill rows   a BAG winkel unit with no OSM business (shopSpan.ts fillTemplate). Overture Places often knows the
//                   business at that point; its category is turned into OSM-style tags here and routed through the
//                   same rules as an OSM POI (shopCategoryTable.ts routeTags).
//   199 named rows  an OSM business whose shop tag no template claimed when the extract was built (shop=trade, kiosk,
//                   fabric, esoteric, growshop ...). The rules below give the long tail an existing template.
//
// The result rides the extract's `refine` map (shopKinds2.ts, `?shopKinds2=0` off), so every row's template index is
// unchanged. Pure: scripts/retail-ground/build-generic-refine.ts and build-boutique-refine.ts import it.
import { LEATHER_GEAR } from './shopTrades.js';

/** OSM shop values the published rules leave on the generic goods front, and the existing template each one reads as. */
export const GOODS_TAIL: Readonly<Record<string, string>> = {
  trade: 'hardware', glaziery: 'hardware', knives: 'hardware', plant_hire: 'hardware', tool_hire: 'hardware', stairs: 'hardware',
  ventilatie_systemen: 'hardware', building_materials: 'hardware', energy: 'hardware', fireplace: 'hardware', doors: 'hardware', windows: 'hardware',
  kiosk: 'tobacco', newsagent: 'tobacco', lottery: 'tobacco',
  fabric: 'tailor', sewing: 'tailor', wool: 'tailor', haberdashery: 'tailor',
  esoteric: 'gallery', religion: 'books', books: 'books',
  growshop: 'smartshop', headshop: 'smartshop', hemp_products: 'smartshop', drug_paraphernalia: 'smartshop', cannabis: 'smartshop',
  variety_store: 'stationery', gift: 'stationery', party: 'stationery', candles: 'stationery', anime: 'toyShop', model: 'toyShop',
  collector: 'toyShop', video: 'recordShop', games: 'toyShop', hobby: 'stationery', craft: 'stationery', printer_ink: 'copyShop',
  pottery: 'homeShop', tiles: 'homeShop', houseware: 'homeShop',
  baby_goods: 'kidsClothes', leather: 'bags', gold_buyer: 'jeweller', pawnbroker: 'jeweller',
  nutrition_supplements: 'drugstore', herbalist: 'drugstore', vegan_store: 'deli', general: 'minimarket', grocery: 'minimarket',
  outpost: 'copyShop', department_store: 'stationery', garden_centre: 'florist', plant: 'florist',
  scooter: 'bike', motorcycle_repair: 'garage', boat: 'garage', fitness_machines: 'sportsShop', optical_instruments: 'opticien',
  dentures: 'dentalClinic', '3D_printing_materials': 'electronics', mobile_phone: 'electronics', money: 'exchange',
};

/** Names that say a trade where OSM or the unit says nothing (a garden centre, a shop-in-name). */
const NAME_TRADES: ReadonlyArray<[RegExp, string]> = [
  [/\b(tuincentrum|intratuin|tuin|kweek|bloem(en|ist)?|florale|flowers?|florist)\b/i, 'florist'],
  [/\b(ijzerwaren|bouwmarkt|hardware|gereedschap|sikkens|verf)\b/i, 'hardware'],
  [/\b(stoffen|fournituren|garen|wol|wolboetiek|steek|lapjes\w*)\b/i, 'tailor'],
  [/\b(baby|stokke|kinder\w*)\b/i, 'kidsClothes'],
  [/\b(seeds?|sensi|zamnesia|cannabis|royal queen|grow)\b/i, 'smartshop'],
  [/\b(barber|kapper|kappers|haarlijn)\b/i, 'hairdresser'],
  [/\b(goudwisselkant\w*|gwk)\b/i, 'exchange'],
  [/\b(keramiek|porselein|aardewerk)\b/i, 'homeShop'],
  [/\b(gallery|galerie)\b/i, 'gallery'],
  [/\b(comics?|strips?)\b/i, 'books'],
  [/\b(brompton|bike\w*|fiets\w*)\b/i, 'bike'],
  [/\b(pindakaas\w*|kesbeke)\b/i, 'deli'],
  [/\b(staples|kantoor\w*|office ?supply|printer|inkt\w*|toner|print)\b/i, 'copyShop'],
  [/\b(tegel\w*|tiles?)\b/i, 'homeShop'],
  [/\b(glashandel|glas|lumber|timber|hout\w*)\b/i, 'hardware'],
  [/\b(bromfiets\w*|scooter\w*|rijwiel\w*|motor\w*)\b/i, 'bike'],
  [/\b(party\w*|halloween|christmas|kerst\w*|feest\w*)\b/i, 'stationery'],
  [/\b(luggage|koffer\w*|tassen|bags?)\b/i, 'bags'],
  [/\b(naaimachine\w*|sewing)\b/i, 'tailor'],
  [/\b(vitamin\w*|supplement\w*)\b/i, 'drugstore'],
];

/** The template a row on the generic goods front reads as from its OSM tags' long-tail shop value or its name, or null. */
export function goodsTailTemplate(tags: Readonly<Record<string, string>>): string | null {
  if (tags.trade && !tags.amenity) return tags.trade;
  const shop = (tags.shop ?? '').split(';')[0].trim();
  if (shop === 'clothes' && /second_hand/.test(tags.shop ?? '')) return 'secondHand';
  if (shop && GOODS_TAIL[shop]) return GOODS_TAIL[shop];
  const name = tags.name ?? '';
  for (const [re, t] of NAME_TRADES) if (re.test(name)) return t;
  return null;
}

/**
 * OSM-style tags for an Overture Places category (the `categories.primary` id), or null when the category is no
 * ground-floor trade a front can show (an office tower's IT company, an event, a park). A category is mapped to the
 * tags an OSM mapper would use, so the one rule table (shopCategoryTable.ts routeTags) decides the template.
 */
export function tagsForOvertureCategory(cat: string, name = ''): Record<string, string> | null {
  const t = (k: string, v: string, extra: Record<string, string> = {}) => ({ [k]: v, name, ...extra });
  const c = cat.toLowerCase();
  const OV: Record<string, [string, string, Record<string, string>?]> = {
    clothing_store: ['shop', 'clothes'], womens_clothing_store: ['shop', 'clothes'], mens_clothing_store: ['shop', 'clothes'],
    fashion_boutique: ['shop', 'clothes'], fashion_and_apparel_store: ['shop', 'clothes'], designer_clothing: ['shop', 'clothes'],
    lingerie_store: ['shop', 'clothes', { clothes: 'lingerie' }], swimwear_store: ['shop', 'clothes', { clothes: 'lingerie' }],
    fashion_accessories_store: ['shop', 'fashion_accessories'], shoe_store: ['shop', 'shoes'],
    handbag_store: ['shop', 'bag'], leather_goods_store: ['shop', 'bag'],
    childrens_clothing_store: ['shop', 'clothes', { clothes: 'children' }], second_hand_store: ['shop', 'second_hand'],
    second_hand_clothing_store: ['shop', 'second_hand'], vintage_store: ['shop', 'second_hand'], thrift_store: ['shop', 'second_hand'], antique_store: ['shop', 'antiques'],
    sportswear_store: ['shop', 'sports'], bridal_shop: ['shop', 'tailor'], sunglasses_store: ['shop', 'optician'],
    perfume_store: ['shop', 'cosmetics'], adult_store: ['shop', 'erotic'],
    hair_salon: ['shop', 'hairdresser'], hair_stylist: ['shop', 'hairdresser'], barber: ['shop', 'hairdresser'],
    beauty_salon: ['shop', 'beauty'], nail_salon: ['shop', 'beauty', { beauty: 'nails' }], spa: ['shop', 'beauty'],
    massage_therapy: ['shop', 'massage'], massage: ['shop', 'massage'], skin_care_and_makeup: ['shop', 'beauty'], tanning_salon: ['shop', 'beauty'],
    laser_hair_removal: ['shop', 'beauty'], beauty_product_supplier: ['shop', 'cosmetics'], cosmetic_and_beauty_supply: ['shop', 'cosmetics'],
    tattoo: ['shop', 'tattoo'], tattoo_and_piercing: ['shop', 'tattoo'],
    jewelry_store: ['shop', 'jewelry'], jewelry_manufacturer: ['shop', 'jewelry'], watch_store: ['shop', 'watches'],
    eyewear_store: ['shop', 'optician'], optometrist: ['shop', 'optician'],
    grocery_store: ['shop', 'convenience'], convenience_store: ['shop', 'convenience'], supermarket: ['shop', 'supermarket'],
    delicatessen: ['shop', 'deli'], butcher_shop: ['shop', 'butcher'], fruits_and_vegetables: ['shop', 'greengrocer'], cheese_shop: ['shop', 'cheese'],
    bakery: ['shop', 'bakery'], patisserie: ['shop', 'pastry'], candy_store: ['shop', 'confectionery'], chocolatier: ['shop', 'chocolate'],
    liquor_store: ['shop', 'alcohol'], beer_wine_spirits_store: ['shop', 'alcohol'], wine_bar: ['amenity', 'bar'],
    flowers_and_gifts_store: ['shop', 'florist'], florist: ['shop', 'florist'], gift_shop: ['shop', 'gift'], souvenir_store: ['shop', 'gift'],
    holiday_decor_store: ['shop', 'gift'], hobby_shop: ['shop', 'craft'], arts_and_crafts: ['shop', 'craft'], fabric_store: ['shop', 'fabric'],
    linen_store: ['shop', 'houseware'], home_goods_store: ['shop', 'houseware'], kitchen_supply_store: ['shop', 'houseware'],
    furniture_store: ['shop', 'furniture'], carpet_store: ['shop', 'carpet'], flooring_store: ['shop', 'flooring'],
    hardware_store: ['shop', 'hardware'], toy_store: ['shop', 'toys'], pet_store: ['shop', 'pet'], bookstore: ['shop', 'books'],
    music_store: ['shop', 'music'], bike_store: ['shop', 'bicycle'], bicycle_shop: ['shop', 'bicycle'], bike_repair_maintenance: ['shop', 'bicycle'],
    sporting_goods_store: ['shop', 'sports'], skate_store: ['shop', 'sports'], outdoor_gear: ['shop', 'outdoor'],
    electronics_store: ['shop', 'electronics'], mobile_phone_store: ['shop', 'mobile_phone'], mobile_phone_repair: ['shop', 'mobile_phone'],
    computer_store: ['shop', 'computer'], appliance_store: ['shop', 'appliance'], tobacco_shop: ['shop', 'tobacco'], vape_shop: ['shop', 'e-cigarette'],
    art_gallery: ['tourism', 'gallery'], lumber_store: ['shop', 'trade'], arts_crafts_and_hobby_store: ['shop', 'craft'], vitamin_and_supplement_store: ['shop', 'nutrition_supplements'],
    sewing_and_alterations: ['craft', 'tailor'], pop_up_store: ['shop', 'clothes'], motorcycle_repair: ['shop', 'motorcycle_repair'], motorcycle_dealer: ['shop', 'motorcycle'],
    appliance_repair_service: ['shop', 'electronics'], security_systems: ['office', 'company'], clothing_company: ['shop', 'clothes'], luggage_store: ['shop', 'bag'],
    print_media: ['shop', 'copyshop'], office_supply_store: ['shop', 'stationery'], printing_equipment_and_supply: ['shop', 'copyshop'],
    music_and_dvd_store: ['shop', 'music'], newspaper_and_magazines_store: ['shop', 'newsagent'], department_store: ['shop', 'department_store'],
    bookkeeper: ['office', 'accountant'], cleaning_service: ['shop', 'laundry'], camera_and_photography_store: ['shop', 'photo'], home_health_care: ['healthcare', 'nurse'], art_supply_store: ['shop', 'craft'], photography_store: ['shop', 'photo'], photography_service: ['shop', 'photo'],
    printing_service: ['shop', 'copyshop'], shoe_repair: ['shop', 'shoe_repair'], tailor: ['craft', 'tailor'], key_and_locksmith: ['shop', 'locksmith'],
    laundry_service: ['shop', 'laundry'], laundromat: ['shop', 'laundry'], dry_cleaning: ['shop', 'dry_cleaning'],
    travel_agent: ['shop', 'travel_agency'], tour_operator: ['shop', 'travel_agency'], real_estate_agent: ['office', 'estate_agent'], broker: ['office', 'estate_agent'],
    pharmacy: ['amenity', 'pharmacy'], drugstore: ['shop', 'chemist'], dental_clinic: ['amenity', 'dentist'], dentist: ['amenity', 'dentist'],
    doctors_office: ['amenity', 'doctors'], veterinarian: ['amenity', 'veterinary'], physical_therapy: ['healthcare', 'physiotherapist'],
    psychotherapy: ['healthcare', 'psychotherapist'], counseling: ['healthcare', 'counselling'], acupuncture: ['healthcare', 'alternative'],
    complementary_and_alternative_medicine: ['healthcare', 'alternative'], yoga_studio: ['leisure', 'fitness_centre', { sport: 'yoga' }],
    gym: ['leisure', 'fitness_centre'], fitness_trainer: ['leisure', 'fitness_centre'], child_care_and_day_care: ['amenity', 'childcare'],
    restaurant: ['amenity', 'restaurant'], coffee_shop: ['amenity', 'cafe'], cafe: ['amenity', 'cafe'], bar: ['amenity', 'bar'], cocktail_bar: ['amenity', 'bar'],
    pub: ['amenity', 'pub'], fast_food_restaurant: ['amenity', 'fast_food'], sandwich_shop: ['amenity', 'fast_food'], burger_restaurant: ['amenity', 'fast_food', { cuisine: 'burger' }],
    pizza_restaurant: ['amenity', 'restaurant', { cuisine: 'pizza' }], italian_restaurant: ['amenity', 'restaurant', { cuisine: 'italian' }],
    japanese_restaurant: ['amenity', 'restaurant', { cuisine: 'japanese' }], sushi_restaurant: ['amenity', 'restaurant', { cuisine: 'sushi' }],
    chinese_restaurant: ['amenity', 'restaurant', { cuisine: 'chinese' }], thai_restaurant: ['amenity', 'restaurant', { cuisine: 'thai' }],
    asian_restaurant: ['amenity', 'restaurant', { cuisine: 'asian' }], vietnamese_restaurant: ['amenity', 'restaurant', { cuisine: 'vietnamese' }],
    indian_restaurant: ['amenity', 'restaurant', { cuisine: 'indian' }], mexican_restaurant: ['amenity', 'restaurant', { cuisine: 'mexican' }],
    indonesian_restaurant: ['amenity', 'restaurant', { cuisine: 'indonesian' }], surinamese_restaurant: ['amenity', 'restaurant', { cuisine: 'surinamese' }],
    turkish_restaurant: ['amenity', 'fast_food', { cuisine: 'kebab' }], barbecue_restaurant: ['amenity', 'restaurant', { cuisine: 'barbecue' }],
    steakhouse: ['amenity', 'restaurant', { cuisine: 'steak_house' }], ice_cream_shop: ['amenity', 'ice_cream'], diner: ['amenity', 'restaurant'],
    hotel: ['tourism', 'hotel'], bed_and_breakfast: ['tourism', 'guest_house'],
  };
  if (OV[c]) { const [k, v, x] = OV[c]; return t(k, v, x); }
  // A listing filed only as "shopping" (or a pop-up): its name may still say the trade (Staples, Tegelcentrum).
  if (/^(shopping|retail|store|shopping_center|outlet_store|discount_store)$/.test(c)) { const g = goodsTailTemplate({ name }); return g ? { shop: 'yes', name, trade: g } : null; }
  // Any other restaurant kind (ethiopian_restaurant, syrian_restaurant ...) is a restaurant.
  if (/_restaurant$/.test(c)) return t('amenity', 'restaurant');
  // Street-level offices (a law firm, an agency, an administratiekantoor): the office front.
  if (/(attorney|law_firm|legal_service|lawyer|accountant|financial_|insurance|mortgage|marketing|advertising|agency$|consult|architect|business_office|services_and_business|professional_service|temp_agency|employment|real_estate|translating|information_technology|software)/.test(c)) return t('office', 'company');
  if (/(organic_grocery|grocery|supermarket|food_store)/.test(c)) return t('shop', 'convenience');
  if (/(coffee_roastery|tea_room)/.test(c)) return t('amenity', 'cafe');
  if (/(newspaper|magazine)/.test(c)) return t('shop', 'newsagent');
  if (/_store$|_shop$/.test(c)) return t('shop', 'yes');
  return null;
}

/**
 * The last unknown fronts, read by hand from their sign name and the nearest listings (David 12-18: "you're probably
 * smart enough to bulk infer any missing categories"). pand id -> [template, what it was read from]. Inferred, not
 * sourced: a listing or tag that says otherwise wins (build-generic-refine.ts applies these last).
 */
export const INFERRED_TRADES: Readonly<Record<string, readonly [string, string]>> = {
  'NL.IMBAG.Pand.0479100000002476': ['minimarket', 'ESSO: fuel-station shop (Spar Express listed)'],
  'NL.IMBAG.Pand.0363100012141652': ['telecom', 'Ziggo: telecom'],
  'NL.IMBAG.Pand.0852100000008963': ['office', 'Megasec: security firm'],
  'NL.IMBAG.Pand.0363100012171286': ['gallery', 'Morpho: art gallery'],
  'NL.IMBAG.Pand.0363100012068260': ['opticien', 'Eyewish Opticiens'],
  'NL.IMBAG.Pand.0363100012168765': ['gallery', 'De werken van Rob Aussen: art gallery'],
  'NL.IMBAG.Pand.0363100012075170': ['office', 'ING branch/ATM'],
  'NL.IMBAG.Pand.0363100012145277': ['office', 'Anjer Thuiszorg: home-care office'],
  'NL.IMBAG.Pand.0363100012066558': ['office', 'Vereniging Minuit: club rooms'],
  'NL.IMBAG.Pand.0363100012109388': ['gallery', 'fanfare: art gallery'],
  'NL.IMBAG.Pand.0363100012108145': ['beautySalon', "Lara's: laser hair removal"],
  'NL.IMBAG.Pand.0363100012175180': ['office', 'Door Lize.: community service'],
  'NL.IMBAG.Pand.0363100012119476': ['beautySalon', 'Less Hair Change: beauty service'],
  'NL.IMBAG.Pand.0363100012167432': ['hairdresser', 'Marjolein Hair'],
  'NL.IMBAG.Pand.0363100012154572': ['beautySalon', 'Kardelen Hair & Beauty'],
  'NL.IMBAG.Pand.0363100012099850': ['tailor', 'Wildschut Naaimachinespeciaalzaak: sewing machines'],
  'NL.IMBAG.Pand.0363100012143924': ['boutique', 'Modedam: clothing'],
  'NL.IMBAG.Pand.0363100012185671': ['hairdresser', 'Konrad: hair salon'],
  'NL.IMBAG.Pand.0363100012158826': ['office', 'Ikweetwatikeet: cooking school'],
  'NL.IMBAG.Pand.0363100012125392': ['yoga', 'Ashtanga yoga Amsterdam'],
  'NL.IMBAG.Pand.0363100012176085': ['gallery', 'De Toverknol: small theatre'],
  'NL.IMBAG.Pand.0363100012146785': ['coffeeBar', 'Kattencafé Kopjes: cat café'],
  'NL.IMBAG.Pand.0363100012087879': ['cheese', 'Alexanderhoeve: cheese shop'],
  'NL.IMBAG.Pand.0363100012080271': ['tailor', 'Schoenmakerij IJburg: shoe repair'],
  'NL.IMBAG.Pand.0363100012099654': ['copyShop', 'PostNL parcel point'],
  'NL.IMBAG.Pand.0363100012065301': ['coffeeBar', 'Javacup: coffee'],
  'NL.IMBAG.Pand.0363100012152558': ['bike', 'Fietsenstalling De Hallen: bike park'],
  'NL.IMBAG.Pand.0363100012240062': ['gelato', 'Ola Happiness Station: ice cream'],
  'NL.IMBAG.Pand.0363100012081600': ['garage', 'Stern Auto: car dealer'],
  'NL.IMBAG.Pand.0363100012118654': ['homeShop', 'Ambiance Heko: interiors'],
  'NL.IMBAG.Pand.0363100012123538': ['bike', 'Profile: bike shop chain'],
  'NL.IMBAG.Pand.0363100012133549': ['beautySalon', 'Nails By Lana'],
  'NL.IMBAG.Pand.0363100012175116': ['copyShop', 'Vinted Go parcel shop'],
  'NL.IMBAG.Pand.0363100012177153': ['boutique', 'Lola Belem: boutique'],
  'NL.IMBAG.Pand.0363100012179945': ['wineShop', 'Albrecht & Janssen: wine'],
  'NL.IMBAG.Pand.0363100012185838': ['toyShop', 'Antique Toys Amsterdam'],
  'NL.IMBAG.Pand.0363100012242031': ['hardware', 'Timber Products / Stora Enso: timber'],
  'NL.IMBAG.Pand.0431100000006174': ['ah', 'AH Pick Up point'],
  'NL.IMBAG.Pand.0437100000000275': ['hardware', 'BMN: building materials'],
  'NL.IMBAG.Pand.0457100000063070': ['stationery', '1968 De Winkel: arts and crafts'],
  'NL.IMBAG.Pand.0852100000011714': ['appliance', 'Boretti: kitchen appliances'],
  'w751235773': ['boutique', 'Bijenkorf area: Essentiel Antwerp clothing'],
  'NL.IMBAG.Pand.0363100012155318': ['kidsClothes', 'Curious Kids'],
  'NL.IMBAG.Pand.0363100012172210': ['drugstore', 'TAB Vitamins'],
  'NL.IMBAG.Pand.0363100012184744': ['electronics', 'Accu Verkoop: batteries'],
  'NL.IMBAG.Pand.0363100012138926': ['copyShop', 'Graveerbedrijf Dias: engraving'],
  'NL.IMBAG.Pand.0363100012076072': ['brownBar', 'Het uitvak: sports café'],
  'NL.IMBAG.Pand.0363100012178391': ['erotic', 'Red Rose: Wallen shop'],
  'NL.IMBAG.Pand.0363100012178227': ['recordShop', 'Lonely Girls: record store'],
  'NL.IMBAG.Pand.0363100012178793': ['shoeShop', 'Shabbies: shoes'],
  'NL.IMBAG.Pand.0363100012116184': ['hardware', 'BMN: building materials'],
};

/**
 * P1 #7 (lane storefronts-boutique-20261219): curated Amsterdam trade and brand patterns that split the generic
 * `boutique` catch-all (~803 rows) into specific trades. Order matters: shoe repair (`locksmith`) before `shoeShop`,
 * kids' clothing before general `shoeShop`, explicit specialty trades before broader ones.
 */
const BOUTIQUE_NAME_TRADES: ReadonlyArray<[RegExp, string]> = [
  [/\b(schoenmaker\w*|sleutel\w*|hakkenbar|locksmith|mister ?minit)\b/i, 'locksmith'],
  [/\b(kids?|kinder\w*|baby|babies|bambini|enfant\w*|petit bateau|gray label|mini rodini|bobo choses|jacadi|bonpoint|prenatal|noppies)\b/i, 'kidsClothes'],
  [/\b(lingerie|corset\w*|ondergoed|badmode|swimwear|bikini|bodyline|hunkem[oö]ller|livera|intimissimi|oysho|marlies dekkers|love stories|chantelle|aubade|superbra|evenstars|calzedonia|tezenis|agent provocateur|wolford|falke|beenmode)\b/i, 'lingerie'],
  [/\b(schoen\w*|shoes?|sneakers?|boots?|laars\w*|footwear|clarks|camper|birkenstock|dr\.? ?martens|timberland|vans|converse|geox|ecco|shabbies|bally|jimmy choo|reinhard frans|floris van bommel|van lier|santoni|mascolori|toms|veja|baskets|shoebaloo|caland schoen|allbirds|havaianas|crocs|mephisto|wolky|durea|fred de la bretoni[eè]re|toral|miista|vagabond|magnanni|greve|van bommel|trippen|paul warmer|workshoes)\b/i, 'shoeShop'],
  [/\b(tassen|bags?|luggage|koffer\w*|lederwaren|rucksack|backpack|handbag\w*|longchamp|freitag|nortvi|samsonite|rimowa|kipling|eastpak|tumi|o my bag|susan bijl|herschel|rains|mandarina duck|cowboysbag|bric'?s|delsey|secrid|myomy|mag bag|grote tas)\b/i, 'bags'],
  [/(?:^|\b)(vintage|2nd|second ?hand|tweedehands|thrift|kringloop|preloved|relove|re-?love|re-?wear|zipper|marbles|laura dols|rumors|we are vintage|episode|ij-?hallen|mood indigo|penny ?lane|open closet|just2nd\w*|consignment|swap)\b/i, 'secondHand'],
  [/\b(juwel\w*|jewel\w*|sieraden|bijou\w*|goudsmid|edelsmid|diamond\w*|watch\w*|horloge\w*|anna ?\+ ?nina|my jewellery|cluse|rosefield|swarovski|pandora|tiffany|cartier|bulgari|bvlgari|chopard|omega|rolex|tag heuer|breitling|jaeger|montblanc|fossil|swatch|pdpaola|a beautiful story|lyppens|bonebakker|gassan)\b/i, 'jeweller'],
  [/\b(sport\w*|outdoor|surf\w*|skate\w*|running|cycling|golf|tennis|ski\w*|snowboard\w*|activewear|patagonia|north face|arc'?teryx|lululemon|adidas|nike|puma|asics|new balance|rapha|napapijri|columbia|kathmandu|salomon|helly hansen|peak performance|fj[aä]llr[aä]ven|under armour|reebok|fila|quiksilver|billabong|roxy|volcom|carhartt|gymshark)\b/i, 'sportsShop'],
  [/\b(kleermak\w*|kledingreparat\w*|tailor\w*|bespoke|maatpak\w*|bridal|bruids\w*|trouwpak\w*|trouwjurk\w*|togamak\w*|naai\w*|stoffen|alterat\w*|suit ?supply|suitsupply|new tailor|smoking huren|atelier maja)\b/i, 'tailor'],
  [/\b(optiek|optic\w*|bril\w*|eyewear|sunglass\w*|zonnebril\w*|ace ?& ?tate|polette|ray-?ban|persol|dick moby|moscot|oliver peoples|specsavers|pearle|hans anders|eyewish|sunny cords)\b/i, 'opticien'],
  [/\b(parfumerie|perfum\w*|cosmetic\w*|skincare|sephora|douglas|ici paris|rituals|aesop|lush|kiehl'?s|mac cosmetics|skins cosmetics)\b/i, 'drugstore'],
  [/\b(hemp\w*|cannabis|smartshop)\b/i, 'smartshop'],
  [/\b(souvenir\w*)\b/i, 'souvenir'],
  [/\b(gift\w*|cadeau\w*|kado\w*|stationery|papierwaren|kaarten|feest\w*|party)\b/i, 'stationery'],
  [/\b(homeware|wonen|woonwinkel|interieur|bedtextiel|linnen|keramiek|ceramic\w*|kaarsen|candles|meubel\w*|furniture)\b/i, 'homeShop'],
];

/**
 * Refine a generic `boutique` row into a specific trade from its OSM tags or name/brand, or null when it is a genuine
 * clothing/fashion boutique (or one of the leather-gear boutiques that explicitly keep `boutique`).
 */
export function boutiqueRefineTemplate(tags: Readonly<Record<string, string>>): string | null {
  const name = (tags.name ?? tags.brand ?? '').trim();
  const lower = name.toLowerCase();
  // Owner rulings (shopTrades.ts): Mister B, ROB, Gays & Gadgets, Underground Fetish keep `boutique` (leather room).
  if (LEATHER_GEAR.test(lower)) return null;
  const shop = (tags.shop ?? '').split(';')[0].trim().toLowerCase();
  const clothes = (tags.clothes ?? '').toLowerCase();
  const secondHand = (tags.second_hand ?? '').toLowerCase();

  // Explicit OSM tags first.
  if (shop === 'second_hand' || shop === 'charity' || secondHand === 'yes' || secondHand === 'only' || /second_hand/.test(tags.shop ?? '')) return 'secondHand';
  if (shop === 'baby_goods' || /\b(children|babies|baby|kids)\b/.test(clothes)) return 'kidsClothes';
  if (/\b(underwear|lingerie|swimwear)\b/.test(clothes)) return 'lingerie';
  if (shop === 'shoes') return 'shoeShop';
  if (shop === 'bag' || shop === 'luggage' || shop === 'leather') return 'bags';
  if (shop === 'jewelry' || shop === 'watches') return 'jeweller';
  if (shop === 'sunglasses' || shop === 'optician') return 'opticien';
  if (shop === 'sports' || shop === 'outdoor' || /\b(sports|outdoor|workwear)\b/.test(clothes)) return 'sportsShop';
  if (shop === 'tailor' || tags.craft === 'tailor' || /\b(wedding|suits)\b/.test(clothes)) return 'tailor';
  if (shop === 'shoe_repair' || tags.craft === 'shoemaker' || shop === 'locksmith') return 'locksmith';
  if (shop === 'gift' || shop === 'stationery' || shop === 'craft' || shop === 'party') return 'stationery';
  if (shop === 'souvenir') return 'souvenir';
  if (shop === 'houseware' || shop === 'interior_decoration' || shop === 'bed' || shop === 'antiques' || shop === 'curtain') return 'homeShop';
  if (shop === 'perfumery' || shop === 'cosmetics' || shop === 'chemist') return 'drugstore';

  // Name / brand rules for shops tagged generically (shop=clothes, shop=boutique, shop=fashion_accessories, or name-only).
  for (const [re, tpl] of BOUTIQUE_NAME_TRADES) {
    if (re.test(name)) return tpl;
  }
  return null;
}
