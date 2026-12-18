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
// unchanged. Pure: scripts/retail-ground/build-generic-refine.ts imports it.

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
];

/** The template a row on the generic goods front reads as from its OSM tags' long-tail shop value or its name, or null. */
export function goodsTailTemplate(tags: Readonly<Record<string, string>>): string | null {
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
    lingerie_store: ['shop', 'clothes'], fashion_accessories_store: ['shop', 'fashion_accessories'], shoe_store: ['shop', 'shoes'],
    childrens_clothing_store: ['shop', 'clothes', { clothes: 'children' }], second_hand_store: ['shop', 'second_hand'],
    vintage_store: ['shop', 'second_hand'], thrift_store: ['shop', 'second_hand'], antique_store: ['shop', 'antiques'],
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
    art_gallery: ['tourism', 'gallery'], camera_and_photography_store: ['shop', 'photo'], home_health_care: ['healthcare', 'nurse'], art_supply_store: ['shop', 'craft'], photography_store: ['shop', 'photo'], photography_service: ['shop', 'photo'],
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
