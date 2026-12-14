// Storefronts 2.0: 12 curated architectural room families painted into 3 texture-array layers (2x2 grid per layer,
// 256x256 px per room at 512 px atlas size) for the tangent-space parallax interior mapping shader (shopInteriorGlsl.ts).
//
// Zero stick-figure people, zero clipart faces, zero neon checkerboard grids. Each room tile encodes:
//   - Left half (u: 0..0.5, v: 0..1): back wall (wainscoting, shelves/vitrine/mirrors/bar, warm lighting pools, cove)
//   - Top-right (u: 0.5..1, v: 0.5..1): side wall (matching material, pilasters, vertical lighting falloff)
//   - Mid-right (u: 0.5..1, v: 0.25..0.5): ceiling (plaster/timber + warm recessed/strip light fixtures)
//   - Bot-right (u: 0.5..1, v: 0..0.25): floor (oak planks, terrazzo, warm tile)
// The mask's green channel stores emissive warmth (0..255) so pendant lamps, coves and lit vitrines glow warmly even on
// the shaded side of the street. Pure (2D canvas context): runs in browser paintLookAtlas and Node gallery/tests.
import type { Ctx2D } from '../retailGoods.js';
import type { RetailTemplate } from '../retailTemplates.js';

export const SHOP_ROOM_FAMILIES = [
  'warmBakery',
  'supermarketAisle',
  'brownCafeAmber',
  'boutiqueMinimal',
  'bookshopWood',
  'pharmacyClean',
  'floristBotanical',
  'salonMirrors',
  'takeawayCounter',
  'bikeWorkshop',
  'redlightVelvet',
  'vacantPapered',
] as const;

/** Lane shop-interiors-20261211 (`?shopRooms2=1`, SHOP_ROOMS2=1; default off): eight more rooms after the twelve, in
 *  two more layers, so every page and cell of the first three keeps its index. David's 12-11 ride notes: a launderette
 *  with no machines (27636aa8), a restaurant drawn as a takeaway counter (3ae2d40e), a makelaar behind shop shelving
 *  (ee4d4a77), lamp and appliance shops drawn as phone shops (34fc9d56, 8318be3f), an artisanal coffee bar no different
 *  from any café (c544841b), and a queer bar (Pamela, 2011111c) as a dark brown café. With the flag the supermarket and
 *  brown-café rooms are also repainted lighter ("a less sad AH", c80559c2). */
export const SHOP_ROOM_FAMILIES_2 = [
  'laundromat',
  'diningRoom',
  'officeDesks',
  'lightingShop',
  'applianceShowroom',
  'specialtyCoffee',
  'cocktailGlow',
  'organicMarket',
] as const;

export type ShopRoomFamily = (typeof SHOP_ROOM_FAMILIES)[number] | (typeof SHOP_ROOM_FAMILIES_2)[number];

let rooms2Cached: boolean | undefined;
/** The flag for this page, worker (engine/workerPool.ts forwards it) or process; a test sets `__canalRecallShopRooms2`.
 *  Default on since Pass 2 Lane F (`?shopRooms2=0` / `SHOP_ROOMS2=0` turns it off). */
export function shopRooms2On(): boolean {
  const g = globalThis as { __canalRecallShopRooms2?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallShopRooms2 === 'boolean') return g.__canalRecallShopRooms2;
  return (rooms2Cached ??= !/[?&]shopRooms2=0\b/.test(g.location?.search ?? '') && g.process?.env?.SHOP_ROOMS2 !== '0');
}

/** The families the atlas paints under the current flags, in cell order. */
export function shopRoomFamilies(on = shopRooms2On()): readonly ShopRoomFamily[] {
  return on ? [...SHOP_ROOM_FAMILIES, ...SHOP_ROOM_FAMILIES_2] : SHOP_ROOM_FAMILIES;
}

/** 2x2 room cells per layer -> 3 layers for 12 architectural room families. */
export const SHOP_ROOM_GRID = 2;
export const SHOP_ROOM_PER_LAYER = SHOP_ROOM_GRID * SHOP_ROOM_GRID;
/** The flag-off layer count (3); callers that allocate layers use shopRoomLayers(). */
export const SHOP_ROOM_LAYERS = Math.ceil(SHOP_ROOM_FAMILIES.length / SHOP_ROOM_PER_LAYER);
/** Layers the room families take under the current flags: 3, or 5 with `?shopRooms2=1`. */
export function shopRoomLayers(on = shopRooms2On()): number { return Math.ceil(shopRoomFamilies(on).length / SHOP_ROOM_PER_LAYER); }

/** Where a room family sits in the shop-room layers: page and sub-cell index (0..3). */
export function shopRoomCell(family: ShopRoomFamily): { page: number; sub: number } {
  const i = shopRoomFamilies().indexOf(family);
  const idx = i >= 0 ? i : 3; // boutiqueMinimal fallback
  return { page: Math.floor(idx / SHOP_ROOM_PER_LAYER), sub: idx % SHOP_ROOM_PER_LAYER };
}

/**
 * Pack parallax room parameters into an RGB accent hex for FrontTri / ApertureBatch:
 *   R = sub-cell index (0..3 -> 32, 96, 160, 224)
 *   G = normalized room aspect (widthM / heightM / 4, clamped 0.1..1.0)
 *   B = room lighting warmth/brightness (0..255)
 */
export function encodeShopRoomAccent(sub: number, aspect: number, warmth = 0.72): string {
  const r = Math.min(255, Math.max(0, Math.round((sub + 0.5) * 64)));
  const g = Math.min(255, Math.max(25, Math.round(Math.min(1, Math.max(0.1, aspect / 4)) * 255)));
  const b = Math.min(255, Math.max(0, Math.round(Math.min(1, Math.max(0, warmth)) * 255)));
  return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
}

/** Room lighting brightness / warmth per family (used in accent.b). */
export const SHOP_ROOM_WARMTH: Readonly<Record<ShopRoomFamily, number>> = {
  warmBakery: 0.88,
  supermarketAisle: 0.92,
  brownCafeAmber: 0.52,
  boutiqueMinimal: 0.78,
  bookshopWood: 0.72,
  pharmacyClean: 0.90,
  floristBotanical: 0.68,
  salonMirrors: 0.82,
  takeawayCounter: 0.86,
  bikeWorkshop: 0.66,
  redlightVelvet: 0.76,
  vacantPapered: 0.64,
  laundromat: 0.94,
  diningRoom: 0.74,
  officeDesks: 0.9,
  lightingShop: 1,
  applianceShowroom: 0.94,
  specialtyCoffee: 0.84,
  cocktailGlow: 0.8,
  organicMarket: 0.86,
};

/**
 * Flag on: the room a template or goods kind asks for among the eight new families, else null (the old mapping).
 * Laundry, restaurants, offices (famServices: makelaars, travel agents, insurers, the rows OSM gives `office=*`), lamp
 * and appliance shops, independent coffee bars (coffeeBar: amenity=cafe that is not a brown café), cocktail and queer
 * bars, organic and health-food grocers.
 */
export function roomFamily2(template: string, goods?: string): ShopRoomFamily | null {
  switch (template) {
    case 'laundry': return 'laundromat';
    case 'eatery': case 'restaurant': case 'famHoreca': case 'hotel':
    case 'pizzeria': case 'japanese': case 'asian': case 'indian': case 'steakhouse': case 'mexican':
      return 'diningRoom';
    // Lane shop-tenant-data-20261211 (shopTrades.ts): travel and copy shops are counters and desks too.
    case 'famServices': case 'estateAgent': case 'travelAgency': case 'copyShop': case 'office': case 'locksmith': return 'officeDesks';
    case 'lighting': return 'lightingShop';
    case 'appliance': return 'applianceShowroom';
    case 'coffeeBar': case 'daycare': return 'specialtyCoffee';
    case 'cocktailBar': case 'queerBar': case 'vape': return 'cocktailGlow';
    case 'deli': case 'organic': case 'toko': return 'organicMarket';
    case 'hema': return 'supermarketAisle';
  }
  if (goods === 'laundry') return 'laundromat';
  if (goods === 'dining') return 'diningRoom';
  return null;
}

/** Flag on, these templates draw their room in place of their goods tiles (the goods cells were the sad part: AH's grey
 *  shelf with a few colour blocks, a launderette's empty dark glass, phones in Coolblue's window). */
export function roomOverGoods(template: string, goods?: string, on = shopRooms2On()): boolean {
  if (!on) return false;
  if (goods === 'aisles' || goods === 'brownBar') return true;
  return roomFamily2(template, goods) !== null;
}

/** Map every RetailTemplate (and optional goods kind) to one of the 12 architectural room families. */
export function roomFamilyForTemplate(template: RetailTemplate | string, goods?: string): ShopRoomFamily {
  if (shopRooms2On()) { const f = roomFamily2(template, goods); if (f) return f; }
  if (template === 'vacant') return 'vacantPapered';
  if (template === 'redLight') return 'redlightVelvet';
  if (goods === 'bread' || goods === 'cheese' || goods === 'waffles' || goods === 'gelato' || goods === 'jars' || goods === 'deli') return 'warmBakery';
  if (goods === 'aisles' || goods === 'drugstore') return 'supermarketAisle';
  if (goods === 'brownBar' || goods === 'liquor' || goods === 'coffeeshop' || goods === 'smartshop' || goods === 'tattoo') return 'brownCafeAmber';
  if (goods === 'clothing' || goods === 'shoes' || goods === 'sports' || goods === 'outdoor' || goods === 'luggage' || goods === 'lingerie' || goods === 'jewels' || goods === 'furnishing' || goods === 'gallery' || goods === 'optician') return 'boutiqueMinimal';
  if (goods === 'books' || goods === 'magazines' || goods === 'tobacco' || goods === 'souvenirs' || goods === 'ducks' || goods === 'goodsMixed') return 'bookshopWood';
  if (goods === 'pharmacy' || goods === 'cosmetics' || goods === 'laundry' || goods === 'exchange' || goods === 'phones') return 'pharmacyClean';
  if (goods === 'flowers' || goods === 'produce' || goods === 'bowls') return 'floristBotanical';
  if (goods === 'hair' || goods === 'beauty' || goods === 'beautyDim') return 'salonMirrors';
  if (goods === 'doner' || goods === 'bainMarie' || goods === 'fastfood' || goods === 'frites' || goods === 'pizza' || goods === 'automatiek' || goods === 'butcher' || goods === 'fish' || goods === 'pancakes' || goods === 'cafe' || goods === 'dining') return 'takeawayCounter';
  if (goods === 'bikes') return 'bikeWorkshop';

  switch (template) {
    case 'bakery': case 'turkishBakery': case 'cheese': case 'waffle': case 'gelato': case 'nuts': case 'stach': case 'chocolatier': case 'deli':
      return 'warmBakery';
    case 'ah': case 'jumbo': case 'dirk': case 'action': case 'supermarket': case 'variety': case 'minimarket': case 'petShop': case 'hardware':
      return 'supermarketAisle';
    case 'brownBar': case 'coffeeshop': case 'smartshop': case 'gallgall': case 'liquor': case 'tattoo': case 'cocktailBar': case 'hotel': case 'vape':
      return 'brownCafeAmber';
    case 'clothes': case 'shoes': case 'boutique': case 'optician': case 'furnishing': case 'jeweller': case 'gallery': case 'hema': case 'tailor': case 'toyShop': case 'daycare':
      return 'boutiqueMinimal';
    case 'books': case 'bruna': case 'bestseller': case 'tobacco': case 'souvenir': case 'duck': case 'famShops': case 'recordShop': case 'stationery': case 'musicStore':
      return 'bookshopWood';
    case 'apotheek': case 'etos': case 'kruidvat': case 'chemist': case 'cosmetics': case 'phone': case 'telecom': case 'exchange': case 'moneyTransfer': case 'laundry': case 'famHealth': case 'famServices': case 'dentalClinic': case 'veterinary': case 'fitness':
      return 'pharmacyClean';
    case 'florist': case 'greengrocer': case 'sla':
      return 'floristBotanical';
    case 'hairdresser': case 'salon': case 'beautySalon':
      return 'salonMirrors';
    case 'doner': case 'toko': case 'butcher': case 'frites': case 'febo': case 'mcdonalds': case 'fastFood': case 'pizza': case 'snackbar': case 'pancake': case 'restaurant': case 'cafe': case 'eatery': case 'takeaway': case 'fish': case 'famHoreca':
      return 'takeawayCounter';
    case 'bike':
      return 'bikeWorkshop';
    // Lane shop-tenant-data-20261211 (shopTrades.ts): a key cutter's and a garage's are workshops; agents' and copy
    // shops' bright counters; an erotic shop's blacked-out glass the velvet room.
    case 'locksmith': case 'garage':
      return 'bikeWorkshop';
    case 'estateAgent': case 'travelAgency': case 'copyShop': case 'office': case 'practice':
      return 'pharmacyClean';
    case 'erotic':
      return 'redlightVelvet';
    default:
      return 'boutiqueMinimal';
  }
}

type RoomPalette = {
  wallTop: string;
  wallBot: string;
  dado: string;
  sideTop: string;
  sideBot: string;
  ceiling: string;
  floorA: string;
  floorB: string;
  shelfWood: string;
  counter: string;
  counterTop: string;
  lampRgb: string;
  lampHex: string;
  lampStyle: 'strip' | 'pendant' | 'spots' | 'amber' | 'velvet' | 'none';
  accentBands: readonly string[];
  hasCounter: boolean;
  hasMirrors?: boolean;
  hasRacks?: boolean;
  isPapered?: boolean;
  /** Flag-on families: what stands against the back wall in place of the generic shelves. */
  motif?: 'machines' | 'tables' | 'desks' | 'lamps' | 'appliances' | 'espresso' | 'backbar' | 'crates' | 'aisles';
};

const PALETTES: Readonly<Record<ShopRoomFamily, RoomPalette>> = {
  warmBakery: {
    wallTop: '#5e4632', wallBot: '#7a5c3e', dado: '#422f20',
    sideTop: '#4e3a29', sideBot: '#664c34',
    ceiling: '#6e5842', floorA: '#543c28', floorB: '#463120',
    shelfWood: '#3d2818', counter: '#c8b496', counterTop: '#eadcc4',
    lampRgb: '255,212,148', lampHex: '#ffe3b3', lampStyle: 'pendant',
    accentBands: ['#b57b3c', '#99622e', '#d19b54', '#7d4d24'],
    hasCounter: true,
  },
  supermarketAisle: {
    wallTop: '#8e908c', wallBot: '#7c7e7a', dado: '#565957',
    sideTop: '#7e817d', sideBot: '#6a6d69',
    ceiling: '#9ea09c', floorA: '#6c6a66', floorB: '#62605c',
    shelfWood: '#a8a6a0', counter: '#757774', counterTop: '#b4b2ac',
    lampRgb: '255,248,232', lampHex: '#fff9eb', lampStyle: 'strip',
    accentBands: ['#9a5244', '#4d6f8c', '#5c7f58', '#b89448', '#8a7f70'],
    hasCounter: false,
  },
  brownCafeAmber: {
    wallTop: '#2a1d14', wallBot: '#3a271a', dado: '#1e130c',
    sideTop: '#241810', sideBot: '#302015',
    ceiling: '#221710', floorA: '#2c1e14', floorB: '#22160e',
    shelfWood: '#1c120b', counter: '#322014', counterTop: '#6b4c30',
    lampRgb: '255,176,88', lampHex: '#ffc070', lampStyle: 'amber',
    accentBands: ['#6b4222', '#8a5828', '#4a2e18', '#a67438'],
    hasCounter: true,
  },
  boutiqueMinimal: {
    wallTop: '#8c867c', wallBot: '#7d776d', dado: '#635d54',
    sideTop: '#7a746a', sideBot: '#6d675e',
    ceiling: '#8e8a82', floorA: '#6d5b48', floorB: '#5f4e3d',
    shelfWood: '#4a3d31', counter: '#a8a095', counterTop: '#ccc5ba',
    lampRgb: '255,236,204', lampHex: '#fff0d6', lampStyle: 'spots',
    accentBands: ['#3c3a38', '#7d7368', '#525860', '#968878', '#6a4c44'],
    hasCounter: false, hasRacks: true,
  },
  bookshopWood: {
    wallTop: '#4a3726', wallBot: '#5a4430', dado: '#342518',
    sideTop: '#3e2d1f', sideBot: '#4d3927',
    ceiling: '#5a4b3c', floorA: '#483423', floorB: '#3b2a1c',
    shelfWood: '#332215', counter: '#4e3926', counterTop: '#7c6044',
    lampRgb: '255,214,154', lampHex: '#ffe0ad', lampStyle: 'pendant',
    accentBands: ['#6e322c', '#2e4660', '#8c7648', '#3c5848', '#785032', '#9a8e78'],
    hasCounter: false,
  },
  pharmacyClean: {
    wallTop: '#8e9692', wallBot: '#828a86', dado: '#66706c',
    sideTop: '#7d8581', sideBot: '#707874',
    ceiling: '#9aa09d', floorA: '#787e7b', floorB: '#6d7370',
    shelfWood: '#b6bcb8', counter: '#949c98', counterTop: '#cbd1cd',
    lampRgb: '245,252,250', lampHex: '#f2faf7', lampStyle: 'strip',
    accentBands: ['#5d8572', '#7a92a4', '#b4b8b4', '#8ea69a'],
    hasCounter: true,
  },
  floristBotanical: {
    wallTop: '#2c362e', wallBot: '#39453b', dado: '#202822',
    sideTop: '#263028', sideBot: '#323d34',
    ceiling: '#384038', floorA: '#3b3832', floorB: '#302d28',
    shelfWood: '#4a3b2a', counter: '#5a4936', counterTop: '#7a6750',
    lampRgb: '255,224,168', lampHex: '#ffe6b8', lampStyle: 'pendant',
    accentBands: ['#3c623a', '#4f7344', '#2e4c2e', '#9c6876', '#b89448'],
    hasCounter: true,
  },
  salonMirrors: {
    wallTop: '#78726a', wallBot: '#6a645c', dado: '#4f4a44',
    sideTop: '#6b655e', sideBot: '#5d5750',
    ceiling: '#7e7972', floorA: '#544a40', floorB: '#473e35',
    shelfWood: '#3a342e', counter: '#4e4842', counterTop: '#827a70',
    lampRgb: '255,232,196', lampHex: '#ffebd0', lampStyle: 'spots',
    accentBands: ['#9a948a', '#b6afa4', '#4e4842'],
    hasCounter: false, hasMirrors: true,
  },
  takeawayCounter: {
    wallTop: '#6e6456', wallBot: '#7c7060', dado: '#4a4238',
    sideTop: '#5e5548', sideBot: '#6b6052',
    ceiling: '#766e64', floorA: '#5c554c', floorB: '#4e4840',
    shelfWood: '#3a342d', counter: '#8e8a84', counterTop: '#b8b4ac',
    lampRgb: '255,226,174', lampHex: '#ffe7ba', lampStyle: 'strip',
    accentBands: ['#a45238', '#c28c42', '#70685e', '#8c3c2c'],
    hasCounter: true,
  },
  bikeWorkshop: {
    wallTop: '#4e4842', wallBot: '#5a534c', dado: '#36322e',
    sideTop: '#423d38', sideBot: '#4d4741',
    ceiling: '#4a4642', floorA: '#4a4844', floorB: '#3e3c39',
    shelfWood: '#2c2926', counter: '#46423e', counterTop: '#68625c',
    lampRgb: '255,232,188', lampHex: '#ffebc2', lampStyle: 'pendant',
    accentBands: ['#282828', '#3c4d5a', '#6e3832', '#52504c'],
    hasCounter: false,
  },
  redlightVelvet: {
    wallTop: '#420c18', wallBot: '#5e1022', dado: '#2c060f',
    sideTop: '#360914', sideBot: '#4c0d1c',
    ceiling: '#2e0812', floorA: '#360a14', floorB: '#26060e',
    shelfWood: '#28060e', counter: '#4a0c1a', counterTop: '#6e1428',
    lampRgb: '255,68,96', lampHex: '#ff4864', lampStyle: 'velvet',
    accentBands: ['#7a1026', '#9c1632', '#4c0816'],
    hasCounter: false,
  },
  vacantPapered: {
    wallTop: '#aba598', wallBot: '#9e988c', dado: '#8c867a',
    sideTop: '#9c968a', sideBot: '#908a7e',
    ceiling: '#a49e92', floorA: '#827c70', floorB: '#7a7468',
    shelfWood: '#8c867a', counter: '#9c968a', counterTop: '#aba598',
    lampRgb: '230,224,212', lampHex: '#e6e0d4', lampStyle: 'none',
    accentBands: ['#b4aea2', '#9c968a'],
    hasCounter: false, isPapered: true,
  },
  // Flag-on families (lane shop-interiors-20261211). Through glass by day these read as lit rooms: pale walls, a lit
  // ceiling, the trade's one signature object repeated along the back wall.
  laundromat: {
    wallTop: '#dfe6ea', wallBot: '#cfd8de', dado: '#9fb4c2',
    sideTop: '#d4dce2', sideBot: '#c4ced6',
    ceiling: '#e8eef0', floorA: '#9aa4aa', floorB: '#8c969c',
    shelfWood: '#b8c2c8', counter: '#c8d0d6', counterTop: '#eef2f4',
    lampRgb: '240,250,255', lampHex: '#f4fbff', lampStyle: 'strip',
    accentBands: ['#2f6db0', '#e8ecee', '#c94d3c'],
    hasCounter: false, motif: 'machines',
  },
  diningRoom: {
    wallTop: '#d8c4a8', wallBot: '#c9b292', dado: '#5c3f2a',
    sideTop: '#cdb79a', sideBot: '#bba386',
    ceiling: '#cbb89c', floorA: '#6e4c32', floorB: '#5e4029',
    shelfWood: '#4a3020', counter: '#5a3a26', counterTop: '#8a6446',
    lampRgb: '255,206,140', lampHex: '#ffd99a', lampStyle: 'pendant',
    accentBands: ['#f2ece0', '#7a2e24', '#3c5a46', '#c8a060'],
    hasCounter: false, motif: 'tables',
  },
  officeDesks: {
    wallTop: '#e8e8e4', wallBot: '#dcdcd6', dado: '#c4c4bc',
    sideTop: '#dedfda', sideBot: '#d0d1cb',
    ceiling: '#efefec', floorA: '#8c8478', floorB: '#7e776c',
    shelfWood: '#3c3c40', counter: '#f2f2ee', counterTop: '#ffffff',
    lampRgb: '248,250,255', lampHex: '#f8faff', lampStyle: 'strip',
    accentBands: ['#2c3a4e', '#6f8fae', '#b8c4cc', '#d9a441'],
    hasCounter: false, motif: 'desks',
  },
  lightingShop: {
    wallTop: '#3e3a36', wallBot: '#4a4540', dado: '#2c2926',
    sideTop: '#383430', sideBot: '#433e39',
    ceiling: '#34302c', floorA: '#6a5a48', floorB: '#5c4e3e',
    shelfWood: '#2a2724', counter: '#4c4640', counterTop: '#7a7066',
    lampRgb: '255,222,160', lampHex: '#fff0c8', lampStyle: 'none',
    accentBands: ['#fff0c8', '#ffe2a0', '#ffd27a', '#f6f2ea'],
    hasCounter: false, motif: 'lamps',
  },
  applianceShowroom: {
    wallTop: '#eef0f2', wallBot: '#e2e5e8', dado: '#c8ccd0',
    sideTop: '#e4e7ea', sideBot: '#d6dadd',
    ceiling: '#f2f4f6', floorA: '#a8acb0', floorB: '#9ca0a4',
    shelfWood: '#c8ccd0', counter: '#d8dcdf', counterTop: '#f6f7f8',
    lampRgb: '246,250,255', lampHex: '#f6faff', lampStyle: 'strip',
    accentBands: ['#f4f5f6', '#d4d8dc', '#2a2e34', '#9aa2aa'],
    hasCounter: false, motif: 'appliances',
  },
  specialtyCoffee: {
    wallTop: '#ece6dc', wallBot: '#e2dace', dado: '#c8b49a',
    sideTop: '#e4ddd2', sideBot: '#d6cec2',
    ceiling: '#ebe6de', floorA: '#9a7a58', floorB: '#8a6c4c',
    shelfWood: '#b08a62', counter: '#c8a47c', counterTop: '#f2eee6',
    lampRgb: '255,226,176', lampHex: '#ffe8bc', lampStyle: 'pendant',
    accentBands: ['#3a2a20', '#6a4a32', '#c8b49a', '#2f5d4a', '#a83c2c'],
    hasCounter: true, motif: 'espresso',
  },
  cocktailGlow: {
    wallTop: '#5a2e5e', wallBot: '#6e3a6a', dado: '#3a1c3e',
    sideTop: '#4e2a56', sideBot: '#5e3262',
    ceiling: '#3e2244', floorA: '#4a3038', floorB: '#3c262e',
    shelfWood: '#2c1a2e', counter: '#4a2a40', counterTop: '#c890b0',
    lampRgb: '255,140,200', lampHex: '#ffb0e0', lampStyle: 'pendant',
    accentBands: ['#ff9838', '#ffd060', '#7ad0ff', '#ff6aa8', '#b0ff9a'],
    hasCounter: true, motif: 'backbar',
  },
  organicMarket: {
    wallTop: '#e6dcc8', wallBot: '#d8ccb4', dado: '#8a6a48',
    sideTop: '#ddd2bc', sideBot: '#cfc2aa',
    ceiling: '#e8e0d0', floorA: '#8a7658', floorB: '#7c6a4e',
    shelfWood: '#9a7650', counter: '#8a6a48', counterTop: '#c8ac84',
    lampRgb: '255,232,184', lampHex: '#fff0cc', lampStyle: 'pendant',
    accentBands: ['#5c8a3c', '#d84a2c', '#f2b92e', '#7cb342', '#ee7f2c', '#8a4a2c'],
    hasCounter: false, motif: 'crates',
  },
};

/** Flag on: the supermarket and brown-café rooms repainted (David 12-11: "didn't we make a less sad AH interior?",
 *  "pamela is not a sad brown bar"). A lit white supermarket with stocked colour aisles; a brown café warm and lit
 *  rather than near-black. */
const PALETTES_2: Partial<Record<ShopRoomFamily, RoomPalette>> = {
  supermarketAisle: {
    wallTop: '#eceeea', wallBot: '#dfe2dd', dado: '#b9bdb8',
    sideTop: '#e2e5e0', sideBot: '#d4d7d2',
    ceiling: '#f2f3f0', floorA: '#b4b2ac', floorB: '#a8a6a0',
    shelfWood: '#f4f4f2', counter: '#d8dad6', counterTop: '#f4f4f2',
    lampRgb: '255,252,240', lampHex: '#fffcf0', lampStyle: 'strip',
    accentBands: ['#d8452f', '#f2b92e', '#3f8f4a', '#2f6db0', '#ee7f2c', '#e8e4da', '#7cb342', '#c0392b'],
    hasCounter: false, motif: 'aisles',
  },
  brownCafeAmber: {
    wallTop: '#7a5636', wallBot: '#8a6440', dado: '#4a3020',
    sideTop: '#6e4c30', sideBot: '#7c5838',
    ceiling: '#8a6a48', floorA: '#5a3e28', floorB: '#4c3422',
    shelfWood: '#3a2616', counter: '#5a3a22', counterTop: '#a8784a',
    lampRgb: '255,196,120', lampHex: '#ffd090', lampStyle: 'amber',
    accentBands: ['#c88a3a', '#e8b860', '#8a5828', '#f2d498', '#6aa060'],
    hasCounter: true, motif: 'backbar',
  },
};

function paletteFor(family: ShopRoomFamily): RoomPalette {
  return (shopRooms2On() ? PALETTES_2[family] : undefined) ?? PALETTES[family];
}

function vgrad(c: Ctx2D, x: number, y: number, w: number, h: number, top: string, bot: string): void {
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, top);
  g.addColorStop(1, bot);
  c.fillStyle = g;
  c.fillRect(x, y, w, h);
}

function radGlow(c: Ctx2D, x: number, y: number, r: number, rgb: string, a: number): void {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Paint one architectural room cell into `(x0, y0, cellW, cellW)` on colour `col` and emissive mask `em` (optional). */
export function paintShopRoomCell(col: Ctx2D, em: Ctx2D | null, family: ShopRoomFamily, x0: number, y0: number, cellW: number): void {
  const pal = paletteFor(family);
  const half = cellW / 2;
  const qtr = cellW / 4;

  // Clear emissive cell to black (0)
  if (em) {
    em.fillStyle = '#000000';
    em.fillRect(x0, y0, cellW, cellW);
  }

  col.save();
  col.beginPath();
  col.rect(x0, y0, cellW, cellW);
  col.clip();

  // --- 1. BACK WALL (left half: x0..x0+half, y0..y0+cellW; canvas Y is top-down) ---
  vgrad(col, x0, y0, half, cellW, pal.wallTop, pal.wallBot);
  // Subtle corner & ceiling AO on back wall
  vgrad(col, x0, y0, half, cellW * 0.16, 'rgba(0,0,0,0.34)', 'rgba(0,0,0,0)');
  vgrad(col, x0, y0 + cellW * 0.84, half, cellW * 0.16, 'rgba(0,0,0,0)', 'rgba(0,0,0,0.32)');

  if (pal.isPapered) {
    // Vacant unit: subtle vertical kraft/whitewash paper sheet seams
    for (let k = 0; k < 4; k++) {
      const sx = x0 + (k * half) / 4;
      col.fillStyle = k % 2 === 0 ? 'rgba(255,252,244,0.12)' : 'rgba(0,0,0,0.06)';
      col.fillRect(sx + 1, y0 + cellW * 0.08, half / 4 - 2, cellW * 0.88);
    }
  } else {
    // Dado / wainscoting
    const dadoY = y0 + cellW * 0.68;
    col.fillStyle = pal.dado;
    col.fillRect(x0, dadoY, half, cellW * 0.32);
    col.fillStyle = 'rgba(0,0,0,0.22)';
    col.fillRect(x0, dadoY, half, 2);

    if (pal.hasMirrors) {
      // Salon: backlit architectural vertical mirrors
      for (let k = 0; k < 3; k++) {
        const mx = x0 + half * (0.1 + k * 0.3);
        const mw = half * 0.22;
        const my = y0 + cellW * 0.24;
        const mh = cellW * 0.42;
        radGlow(col, mx + mw / 2, my + mh / 2, mw * 1.1, pal.lampRgb, 0.38);
        col.fillStyle = '#383430';
        col.fillRect(mx - 2, my - 2, mw + 4, mh + 4);
        vgrad(col, mx, my, mw, mh, '#8c9498', '#5e6468');
        if (em) {
          em.fillStyle = 'rgba(0,220,0,0.55)';
          em.fillRect(mx - 3, my - 3, mw + 6, mh + 6);
        }
      }
    } else if (pal.hasRacks) {
      // Boutique: minimal architectural rail & warm vertical panels
      for (let k = 0; k < 2; k++) {
        const rx = x0 + half * (0.1 + k * 0.45);
        const rw = half * 0.35;
        const ry = y0 + cellW * 0.38;
        col.fillStyle = '#2a2826';
        col.fillRect(rx, ry, rw, 2);
        for (let j = 0; j < 5; j++) {
          col.fillStyle = pal.accentBands[(k * 3 + j) % pal.accentBands.length];
          col.fillRect(rx + 3 + j * ((rw - 6) / 5), ry + 2, (rw - 12) / 5, cellW * 0.28);
        }
      }
    } else if (family === 'redlightVelvet') {
      // Tasteful architectural velvet drapes + warm crimson glow
      for (let k = 0; k < 6; k++) {
        const fx = x0 + (k * half) / 6;
        vgrad(col, fx, y0, half / 6, cellW, k % 2 ? '#5a0e20' : '#3a0814', k % 2 ? '#340612' : '#24040c');
      }
      radGlow(col, x0 + half * 0.5, y0 + cellW * 0.45, half * 0.65, pal.lampRgb, 0.52);
      if (em) {
        radGlow(em, x0 + half * 0.5, y0 + cellW * 0.45, half * 0.55, '0,255,0', 0.68);
      }
    } else if (pal.motif) {
      paintMotif(col, em, pal, x0, y0, half, cellW);
    } else {
      // Architectural shelving silhouettes (muted, cohesive, non-clipart)
      const shelfYs = [0.28, 0.42, 0.56];
      for (const [si, sy] of shelfYs.entries()) {
        const y = y0 + cellW * sy;
        col.fillStyle = pal.shelfWood;
        col.fillRect(x0 + 4, y, half - 8, 3);
        col.fillStyle = 'rgba(0,0,0,0.28)';
        col.fillRect(x0 + 4, y + 3, half - 8, 2);
        // Subtle grouped product/book/bottle masses
        const n = 7;
        for (let j = 0; j < n; j++) {
          const bw = (half - 16) / n;
          const bx = x0 + 8 + j * bw;
          const bh = cellW * (0.065 + ((si * 7 + j * 3) % 4) * 0.012);
          col.fillStyle = pal.accentBands[(si * 5 + j) % pal.accentBands.length];
          col.fillRect(bx + 1, y - bh, bw - 2.5, bh);
        }
      }
    }

    // Back-wall counter / vitrine silhouette at bottom
    if (pal.hasCounter) {
      const cy = y0 + cellW * 0.72;
      col.fillStyle = pal.counter;
      col.fillRect(x0 + 4, cy, half - 8, cellW * 0.24);
      col.fillStyle = pal.counterTop;
      col.fillRect(x0 + 3, cy - 3, half - 6, 4);
      radGlow(col, x0 + half * 0.5, cy - 4, half * 0.42, pal.lampRgb, 0.28);
      if (em) radGlow(em, x0 + half * 0.5, cy - 4, half * 0.35, '0,255,0', 0.32);
    }

    // Back-wall lighting fixtures & warm pools
    if (pal.lampStyle === 'pendant' || pal.lampStyle === 'amber') {
      const xs = [0.28, 0.72];
      for (const fx of xs) {
        const lx = x0 + half * fx;
        const ly = y0 + cellW * (pal.lampStyle === 'amber' ? 0.24 : 0.19);
        col.fillStyle = '#1e1c1a';
        col.fillRect(lx - 1, y0, 2, ly - y0);
        radGlow(col, lx, ly + 4, half * 0.38, pal.lampRgb, pal.lampStyle === 'amber' ? 0.55 : 0.42);
        col.fillStyle = pal.lampHex;
        col.fillRect(lx - 5, ly - 2, 10, 5);
        if (em) {
          radGlow(em, lx, ly + 4, half * 0.32, '0,255,0', 0.85);
          em.fillStyle = '#00ff00';
          em.fillRect(lx - 5, ly - 2, 10, 5);
        }
      }
    } else if (pal.lampStyle === 'strip') {
      const ly = y0 + cellW * 0.08;
      radGlow(col, x0 + half * 0.5, ly + 8, half * 0.55, pal.lampRgb, 0.35);
      col.fillStyle = pal.lampHex;
      col.fillRect(x0 + half * 0.14, ly, half * 0.72, 4);
      if (em) {
        em.fillStyle = '#00ff00';
        em.fillRect(x0 + half * 0.14, ly, half * 0.72, 5);
        radGlow(em, x0 + half * 0.5, ly + 8, half * 0.45, '0,255,0', 0.48);
      }
    } else if (pal.lampStyle === 'spots') {
      for (const fx of [0.25, 0.5, 0.75]) {
        const lx = x0 + half * fx;
        const ly = y0 + cellW * 0.09;
        radGlow(col, lx, ly + 12, half * 0.28, pal.lampRgb, 0.32);
        col.fillStyle = pal.lampHex;
        col.fillRect(lx - 3, ly, 6, 3);
        if (em) {
          em.fillStyle = '#00ff00';
          em.fillRect(lx - 3, ly, 6, 4);
        }
      }
    }
  }

  // --- 2. SIDE WALL (top-right in WebGL v: canvas top-right x0+half..x0+cellW, y0..y0+half) ---
  // Note: paintLookAtlas flips Y (rows bottom-up) when copying to DataArrayTexture!
  // So canvas top (y0..y0+half) becomes WebGL v in [0.5, 1.0].
  vgrad(col, x0 + half, y0, half, half, pal.sideTop, pal.sideBot);
  col.fillStyle = pal.dado;
  col.fillRect(x0 + half, y0 + half * 0.68, half, half * 0.32);
  // Subtle vertical architectural pilasters on side wall
  for (let k = 1; k <= 3; k++) {
    col.fillStyle = 'rgba(0,0,0,0.14)';
    col.fillRect(x0 + half + (k * half) / 4, y0, 2, half);
  }
  if (pal.lampStyle !== 'none') {
    radGlow(col, x0 + half * 1.5, y0 + half * 0.2, half * 0.42, pal.lampRgb, 0.22);
  }

  // --- 3. CEILING (WebGL v in [0.25, 0.5] -> canvas y0+half..y0+half+qtr) ---
  col.fillStyle = pal.ceiling;
  col.fillRect(x0 + half, y0 + half, half, qtr);
  if (pal.lampStyle !== 'none') {
    const cx1 = x0 + half + half * 0.3, cx2 = x0 + half + half * 0.7;
    const cy = y0 + half + qtr * 0.5;
    radGlow(col, cx1, cy, qtr * 0.6, pal.lampRgb, 0.45);
    radGlow(col, cx2, cy, qtr * 0.6, pal.lampRgb, 0.45);
    col.fillStyle = pal.lampHex;
    col.fillRect(cx1 - 8, cy - 3, 16, 6);
    col.fillRect(cx2 - 8, cy - 3, 16, 6);
    if (em) {
      em.fillStyle = '#00ff00';
      em.fillRect(cx1 - 8, cy - 3, 16, 6);
      em.fillRect(cx2 - 8, cy - 3, 16, 6);
    }
  }

  // --- 4. FLOOR (WebGL v in [0, 0.25] -> canvas y0+half+qtr..y0+cellW) ---
  const fy = y0 + half + qtr;
  col.fillStyle = pal.floorA;
  col.fillRect(x0 + half, fy, half, qtr);
  const strips = 6;
  for (let k = 0; k < strips; k++) {
    if (k % 2 === 1) {
      col.fillStyle = pal.floorB;
      col.fillRect(x0 + half, fy + (k * qtr) / strips, half, qtr / strips);
    }
  }
  vgrad(col, x0 + half, fy, half, qtr, 'rgba(0,0,0,0.2)', 'rgba(0,0,0,0)');

  if (em) paintMidPlaneProps(em, family, x0, y0, half, cellW);
  col.restore();
}

/**
 * Paint trade-specific mid-plane foreground silhouettes into the emissive canvas's RED channel (`mask.r`)
 * over the left half (`x0..x0+half`, `y0..y0+cellW`) using `lighter` compositing so `mask.g` (emissive) is untouched.
 * Sampled at `z = 0.42 * roomDepth` by shopInteriorGlsl.ts for 3-layer parallax depth.
 */
function paintMidPlaneProps(em: Ctx2D, family: ShopRoomFamily, x0: number, y0: number, half: number, cellW: number): void {
  em.save();
  (em as Ctx2D & { globalCompositeOperation?: string }).globalCompositeOperation = 'lighter';
  const Y = (f: number) => y0 + cellW * f;
  const rect = (rx: number, ry: number, rw: number, rh: number, a = 0.85) => {
    em.fillStyle = `rgba(255,0,0,${a})`;
    em.fillRect(x0 + half * rx, Y(ry), half * rw, cellW * rh);
  };
  const circ = (cx: number, cy: number, r: number, a = 0.85) => {
    em.fillStyle = `rgba(255,0,0,${a})`;
    em.beginPath();
    em.arc(x0 + half * cx, Y(cy), half * r, 0, Math.PI * 2);
    em.fill();
  };
  switch (family) {
    case 'bikeWorkshop': {
      // Hanging bicycle wheels & frame from ceiling hooks + front workbench
      for (const cx of [0.28, 0.72]) {
        rect(cx - 0.015, 0.0, 0.03, 0.16, 0.75);
        circ(cx, 0.24, 0.11, 0.9);
      }
      rect(0.28, 0.22, 0.44, 0.035, 0.85);
      rect(0.08, 0.74, 0.84, 0.26, 0.7);
      break;
    }
    case 'floristBotanical': {
      // Hanging planters from top + foreground flower bucket stand
      for (const cx of [0.22, 0.52, 0.80]) {
        rect(cx - 0.01, 0.0, 0.02, 0.15, 0.7);
        circ(cx, 0.20, 0.09, 0.9);
        circ(cx - 0.05, 0.26, 0.055, 0.75);
        circ(cx + 0.05, 0.25, 0.055, 0.75);
      }
      rect(0.10, 0.72, 0.80, 0.28, 0.68);
      break;
    }
    case 'lightingShop': {
      // Cluster of varied pendant chandeliers at mid-depth
      for (const [cx, cy, r] of [[0.20, 0.22, 0.07], [0.42, 0.30, 0.09], [0.64, 0.18, 0.06], [0.82, 0.28, 0.08]] as const) {
        rect(cx - 0.01, 0.0, 0.02, cy, 0.75);
        circ(cx, cy, r, 0.9);
      }
      break;
    }
    case 'brownCafeAmber':
    case 'cocktailGlow':
    case 'diningRoom':
    case 'specialtyCoffee': {
      // Hanging glassware rack + café table silhouette
      rect(0.16, 0.0, 0.02, 0.14, 0.7);
      rect(0.82, 0.0, 0.02, 0.14, 0.7);
      rect(0.12, 0.13, 0.76, 0.04, 0.85);
      rect(0.16, 0.68, 0.68, 0.05, 0.85);
      rect(0.47, 0.73, 0.06, 0.27, 0.8);
      break;
    }
    case 'warmBakery':
    case 'takeawayCounter':
    case 'organicMarket': {
      // Tiered pastry / produce display stand
      rect(0.10, 0.64, 0.80, 0.36, 0.72);
      rect(0.18, 0.52, 0.64, 0.12, 0.65);
      break;
    }
    case 'vacantPapered':
      break;
    default: {
      // Clean mid-room display counter
      rect(0.12, 0.70, 0.76, 0.30, 0.65);
      break;
    }
  }
  em.restore();
}

/** Paint one full 2x2 page (page = 0..SHOP_ROOM_LAYERS-1) onto a `size x size` colour canvas and optional emissive canvas. */
export function paintShopRoomLayer(col: Ctx2D, em: Ctx2D | null, page: number, size: number): void {
  const cellW = size / SHOP_ROOM_GRID;
  const families = shopRoomFamilies();
  for (let k = 0; k < SHOP_ROOM_PER_LAYER; k++) {
    const fam = families[page * SHOP_ROOM_PER_LAYER + k];
    if (!fam) continue;
    const c = k % SHOP_ROOM_GRID;
    const r = Math.floor(k / SHOP_ROOM_GRID);
    paintShopRoomCell(col, em, fam, c * cellW, r * cellW, cellW);
  }
}

/** A small deterministic 0..1 sequence (no Math.random: the atlas paints byte-identically on every load). */
const seq = (i: number): number => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };

function glow(em: Ctx2D | null, x: number, y: number, w: number, h: number, a = 1): void {
  if (!em) return;
  em.fillStyle = `rgba(0,255,0,${a})`;
  em.fillRect(x, y, w, h);
}

/**
 * The flag-on families' back walls (left half of the cell: x0..x0+half, y0..y0+cellW, canvas y down; the floor line
 * is near y0+cellW). Each is the trade's signature object repeated, drawn bright enough to read through tinted glass.
 */
function paintMotif(col: Ctx2D, em: Ctx2D | null, pal: RoomPalette, x0: number, y0: number, half: number, cellW: number): void {
  const Y = (f: number) => y0 + cellW * f, acc = pal.accentBands;
  switch (pal.motif) {
    case 'machines': {
      // Launderette: a row of front loaders on the floor, a row of dryers stacked over them; white bodies, round doors.
      for (const [row, top, bot] of [[0, 0.3, 0.6], [1, 0.62, 0.93]] as const) {
        const n = 3, w = (half - 8) / n;
        for (let k = 0; k < n; k++) {
          const x = x0 + 4 + k * w, y = Y(top), h = Y(bot) - y;
          col.fillStyle = '#f4f6f6'; col.fillRect(x + 1, y, w - 3, h);
          col.fillStyle = 'rgba(0,0,0,0.18)'; col.fillRect(x + w - 4, y, 2, h);
          col.fillStyle = row ? '#2f6db0' : '#555b60'; col.fillRect(x + 3, y + 2, w - 8, h * 0.12);
          const cx = x + w / 2 - 1, cy = y + h * 0.58, r = Math.min(w, h) * 0.3;
          col.fillStyle = '#9aa4aa'; col.beginPath(); col.arc(cx, cy, r + 2, 0, Math.PI * 2); col.fill();
          col.fillStyle = row ? '#3a5f86' : '#4a6a8a'; col.beginPath(); col.arc(cx, cy, r, 0, Math.PI * 2); col.fill();
          col.fillStyle = 'rgba(255,255,255,0.35)'; col.beginPath(); col.arc(cx - r * 0.3, cy - r * 0.3, r * 0.35, 0, Math.PI * 2); col.fill();
          glow(em, x + 3, y + 2, w - 8, 3, 0.6);
        }
      }
      break;
    }
    case 'tables': {
      // Restaurant: framed pictures, a leather banquette along the wall, white-clothed tables with chairs.
      for (let k = 0; k < 3; k++) {
        const x = x0 + 8 + k * (half - 16) / 3, w = (half - 16) / 3 - 8;
        col.fillStyle = '#2a201a'; col.fillRect(x, Y(0.3), w, Y(0.46) - Y(0.3));
        col.fillStyle = acc[(k + 1) % acc.length]; col.fillRect(x + 2, Y(0.3) + 2, w - 4, Y(0.46) - Y(0.3) - 4);
      }
      col.fillStyle = pal.dado; col.fillRect(x0, Y(0.56), half, Y(0.74) - Y(0.56));
      col.fillStyle = 'rgba(255,255,255,0.12)'; for (let k = 0; k < 6; k++) col.fillRect(x0 + 4 + k * half / 6, Y(0.57), 2, Y(0.72) - Y(0.57));
      for (let k = 0; k < 2; k++) {
        const cx = x0 + half * (0.28 + k * 0.44), w = half * 0.3;
        col.fillStyle = '#f4f0e6'; col.fillRect(cx - w / 2, Y(0.7), w, Y(0.8) - Y(0.7));
        col.fillStyle = '#d8d0c0'; col.fillRect(cx - w / 2, Y(0.79), w, 2);
        col.fillStyle = '#3a2a1e'; col.fillRect(cx - 2, Y(0.8), 4, Y(0.95) - Y(0.8));
        col.fillStyle = '#4a3222'; for (const s of [-1, 1]) col.fillRect(cx + s * w * 0.62 - 4, Y(0.66), 8, Y(0.95) - Y(0.66));
        col.fillStyle = '#ffe0a0'; col.fillRect(cx - 2, Y(0.66), 4, Y(0.7) - Y(0.66));
        glow(em, cx - 2, Y(0.66), 4, Y(0.7) - Y(0.66), 0.8);
      }
      break;
    }
    case 'desks': {
      // Makelaar / office: a grid of framed house photos on the wall, two desks with lit monitors, chair backs.
      for (let r = 0; r < 2; r++) for (let k = 0; k < 3; k++) {
        const w = (half - 20) / 3, x = x0 + 6 + k * (w + 4), y = Y(0.18 + r * 0.14), h = Y(0.12) - Y(0);
        col.fillStyle = '#2c3a4e'; col.fillRect(x, y, w, h);
        vgrad(col, x + 2, y + 2, w - 4, h * 0.5, '#9cc0dc', '#d8e6ee');
        col.fillStyle = acc[(r * 3 + k) % acc.length]; col.fillRect(x + 3, y + h * 0.45, w - 6, h * 0.45);
        col.fillStyle = '#7a3a2c'; col.fillRect(x + w * 0.3, y + h * 0.3, w * 0.4, h * 0.2);
      }
      for (let k = 0; k < 2; k++) {
        const cx = x0 + half * (0.27 + k * 0.46), w = half * 0.4;
        col.fillStyle = '#1c1e22'; col.fillRect(cx - w * 0.26, Y(0.6), w * 0.52, Y(0.69) - Y(0.6));
        col.fillStyle = '#cfe4ff'; col.fillRect(cx - w * 0.22, Y(0.61), w * 0.44, Y(0.675) - Y(0.61));
        glow(em, cx - w * 0.22, Y(0.61), w * 0.44, Y(0.675) - Y(0.61), 0.9);
        col.fillStyle = '#3a3c40'; col.fillRect(cx - 2, Y(0.69), 4, Y(0.72) - Y(0.69));
        col.fillStyle = pal.counterTop; col.fillRect(cx - w / 2, Y(0.72), w, 4);
        col.fillStyle = '#5a5e64'; col.fillRect(cx - w / 2 + 2, Y(0.73), 3, Y(0.95) - Y(0.73)); col.fillRect(cx + w / 2 - 5, Y(0.73), 3, Y(0.95) - Y(0.73));
        col.fillStyle = '#2a2c30'; col.fillRect(cx - w * 0.16, Y(0.76), w * 0.32, Y(0.9) - Y(0.76));
      }
      break;
    }
    case 'lamps': {
      // Lamp shop: pendants of many shapes hung at staggered heights, table lamps on a long low counter, all lit.
      for (let k = 0; k < 9; k++) {
        const x = x0 + 8 + (k + 0.5) * (half - 16) / 9 + (seq(k) - 0.5) * 4, ly = Y(0.14 + seq(k + 9) * 0.32), r = 4 + seq(k + 20) * 5;
        col.fillStyle = '#1a1816'; col.fillRect(x - 0.5, y0, 1, ly - y0);
        radGlow(col, x, ly + r, r * 4.2, pal.lampRgb, 0.5);
        col.fillStyle = acc[k % acc.length];
        if (k % 3 === 0) { col.beginPath(); col.arc(x, ly + r, r, 0, Math.PI * 2); col.fill(); }
        else { col.beginPath(); col.moveTo(x - r * (k % 3 === 1 ? 1.2 : 0.7), ly + r * 1.6); col.lineTo(x + r * (k % 3 === 1 ? 1.2 : 0.7), ly + r * 1.6); col.lineTo(x + r * 0.4, ly); col.lineTo(x - r * 0.4, ly); col.closePath(); col.fill(); }
        if (em) radGlow(em, x, ly + r, r * 2.6, '0,255,0', 0.95);
      }
      col.fillStyle = pal.counter; col.fillRect(x0 + 4, Y(0.78), half - 8, Y(0.96) - Y(0.78));
      col.fillStyle = pal.counterTop; col.fillRect(x0 + 3, Y(0.775), half - 6, 3);
      for (let k = 0; k < 4; k++) {
        const x = x0 + half * (0.14 + k * 0.24);
        col.fillStyle = '#3a342e'; col.fillRect(x - 1, Y(0.7), 2, Y(0.775) - Y(0.7));
        radGlow(col, x, Y(0.68), 14, pal.lampRgb, 0.5);
        col.fillStyle = '#f6eedc'; col.beginPath(); col.moveTo(x - 7, Y(0.71)); col.lineTo(x + 7, Y(0.71)); col.lineTo(x + 4, Y(0.65)); col.lineTo(x - 4, Y(0.65)); col.closePath(); col.fill();
        glow(em, x - 6, Y(0.65), 12, Y(0.71) - Y(0.65), 0.9);
      }
      break;
    }
    case 'appliances': {
      // Appliance showroom (Coolblue and the like): a TV wall over a row of fridges and front loaders, all white goods.
      for (let k = 0; k < 2; k++) {
        const w = (half - 18) / 2, x = x0 + 6 + k * (w + 6);
        col.fillStyle = '#121418'; col.fillRect(x, Y(0.12), w, Y(0.3) - Y(0.12));
        vgrad(col, x + 2, Y(0.12) + 2, w - 4, Y(0.3) - Y(0.12) - 4, k ? '#5aa0d8' : '#e89a48', k ? '#2a5a3a' : '#3a6aa8');
        glow(em, x + 2, Y(0.12) + 2, w - 4, Y(0.3) - Y(0.12) - 4, 0.75);
      }
      const n = 4, w = (half - 8) / n;
      for (let k = 0; k < n; k++) {
        const x = x0 + 4 + k * w, tall = k % 2 === 0, top = tall ? 0.36 : 0.62;
        col.fillStyle = k === 2 ? '#c4c8cc' : '#f6f7f8'; col.fillRect(x + 1, Y(top), w - 3, Y(0.95) - Y(top));
        col.fillStyle = 'rgba(0,0,0,0.16)'; col.fillRect(x + w - 4, Y(top), 2, Y(0.95) - Y(top));
        if (tall) { col.fillStyle = '#8a9096'; col.fillRect(x + 2, Y(0.55), w - 6, 1.5); col.fillRect(x + w - 8, Y(0.42), 2, Y(0.52) - Y(0.42)); }
        else { const r = w * 0.3; col.fillStyle = '#6a747c'; col.beginPath(); col.arc(x + w / 2 - 1, Y(0.8), r, 0, Math.PI * 2); col.fill(); col.fillStyle = '#2a3a4a'; col.beginPath(); col.arc(x + w / 2 - 1, Y(0.8), r - 2, 0, Math.PI * 2); col.fill(); }
        col.fillStyle = '#ff6a1a'; col.fillRect(x + 3, Y(top) + 3, w * 0.4, 3);
      }
      break;
    }
    case 'espresso': {
      // Specialty coffee: a chalk menu board, a shelf of retail bags, a chrome espresso machine on a light wood bar.
      col.fillStyle = '#26282a'; col.fillRect(x0 + 8, Y(0.14), half * 0.5, Y(0.36) - Y(0.14));
      col.fillStyle = 'rgba(240,236,226,0.8)'; for (let k = 0; k < 6; k++) col.fillRect(x0 + 12, Y(0.17 + k * 0.03), half * 0.5 * (0.5 + seq(k) * 0.35), 1.5);
      col.fillStyle = pal.shelfWood; col.fillRect(x0 + half * 0.6, Y(0.3), half * 0.36, 3); col.fillRect(x0 + half * 0.6, Y(0.42), half * 0.36, 3);
      for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) { col.fillStyle = acc[(k + r) % acc.length]; col.fillRect(x0 + half * 0.61 + k * half * 0.09, Y(0.23 + r * 0.12), half * 0.07, Y(0.07) - Y(0)); }
      col.fillStyle = '#bfc4c8'; col.fillRect(x0 + half * 0.22, Y(0.6), half * 0.3, Y(0.72) - Y(0.6));
      col.fillStyle = '#e8ecee'; col.fillRect(x0 + half * 0.22, Y(0.6), half * 0.3, 3);
      col.fillStyle = '#2a2a2a'; col.fillRect(x0 + half * 0.27, Y(0.68), 3, 5); col.fillRect(x0 + half * 0.42, Y(0.68), 3, 5);
      col.fillStyle = '#f4f0e8'; for (let k = 0; k < 3; k++) col.fillRect(x0 + half * (0.6 + k * 0.1), Y(0.665), 6, Y(0.72) - Y(0.665));
      break;
    }
    case 'backbar': {
      // A bar's back wall: mirror, three shelves of lit bottles, a warm glow over them.
      vgrad(col, x0 + 6, Y(0.16), half - 12, Y(0.6) - Y(0.16), 'rgba(180,170,160,0.35)', 'rgba(90,80,70,0.25)');
      radGlow(col, x0 + half / 2, Y(0.4), half * 0.6, pal.lampRgb, 0.42);
      for (let r = 0; r < 3; r++) {
        const sy = Y(0.3 + r * 0.12);
        col.fillStyle = pal.shelfWood; col.fillRect(x0 + 6, sy, half - 12, 3);
        glow(em, x0 + 6, sy, half - 12, 2, 0.7);
        for (let k = 0; k < 11; k++) {
          const bx = x0 + 9 + k * (half - 18) / 11, bh = Y(0.07 + seq(r * 11 + k) * 0.03) - Y(0);
          col.fillStyle = acc[(r * 4 + k) % acc.length]; col.fillRect(bx, sy - bh, 4, bh); col.fillRect(bx + 1, sy - bh - 4, 2, 4);
        }
      }
      break;
    }
    case 'crates': {
      // Organic grocer: shelves of jars over sloped wooden crates of produce.
      for (let r = 0; r < 2; r++) {
        const sy = Y(0.3 + r * 0.13);
        col.fillStyle = pal.shelfWood; col.fillRect(x0 + 4, sy, half - 8, 3);
        for (let k = 0; k < 9; k++) { col.fillStyle = acc[(k * 2 + r) % acc.length]; col.fillRect(x0 + 7 + k * (half - 14) / 9, sy - Y(0.06) + y0, (half - 14) / 9 - 3, Y(0.06) - y0); }
      }
      for (let k = 0; k < 3; k++) {
        const w = (half - 8) / 3, x = x0 + 4 + k * w;
        col.fillStyle = '#a07a4e'; col.fillRect(x + 1, Y(0.66), w - 3, Y(0.94) - Y(0.66));
        col.fillStyle = '#7a5a36'; col.fillRect(x + 1, Y(0.8), w - 3, 2);
        col.fillStyle = acc[(k * 3) % acc.length];
        for (let j = 0; j < 7; j++) { col.beginPath(); col.arc(x + 5 + j * (w - 10) / 6, Y(0.66) + 3 + (j % 2) * 3, 4, 0, Math.PI * 2); col.fill(); }
      }
      break;
    }
    case 'aisles': {
      // Supermarket: white gondolas packed floor to head height with colour products and price rails, strip-lit.
      for (let r = 0; r < 6; r++) {
        const sy = Y(0.3 + r * 0.11);
        col.fillStyle = '#f6f6f4'; col.fillRect(x0 + 2, sy, half - 4, 3);
        col.fillStyle = '#ffd200'; col.fillRect(x0 + 2, sy + 3, half - 4, 1.5);
        for (let k = 0; k < 10; k++) {
          const bw = (half - 8) / 10, bh = Y(0.06 + seq(r * 10 + k) * 0.035) - Y(0);
          col.fillStyle = acc[(r * 3 + k * 5) % acc.length]; col.fillRect(x0 + 4 + k * bw, sy - bh, bw - 1.5, bh);
        }
      }
      glow(em, x0 + 2, Y(0.3), half - 4, 2, 0.5);
      break;
    }
  }
}
