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

export type ShopRoomFamily = (typeof SHOP_ROOM_FAMILIES)[number];

/** 2x2 room cells per layer -> 3 layers for 12 architectural room families. */
export const SHOP_ROOM_GRID = 2;
export const SHOP_ROOM_PER_LAYER = SHOP_ROOM_GRID * SHOP_ROOM_GRID;
export const SHOP_ROOM_LAYERS = Math.ceil(SHOP_ROOM_FAMILIES.length / SHOP_ROOM_PER_LAYER);

/** Where a room family sits in the 3 shop-room layers: page (0..2) and sub-cell index (0..3). */
export function shopRoomCell(family: ShopRoomFamily): { page: number; sub: number } {
  const i = SHOP_ROOM_FAMILIES.indexOf(family);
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
  vacantPapered: 0.42,
};

/** Map every RetailTemplate (and optional goods kind) to one of the 12 architectural room families. */
export function roomFamilyForTemplate(template: RetailTemplate | string, goods?: string): ShopRoomFamily {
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
    case 'brownBar': case 'coffeeshop': case 'smartshop': case 'gallgall': case 'liquor': case 'tattoo': case 'cocktailBar': case 'hotel':
      return 'brownCafeAmber';
    case 'clothes': case 'shoes': case 'boutique': case 'optician': case 'furnishing': case 'jeweller': case 'gallery': case 'hema': case 'tailor': case 'toyShop':
      return 'boutiqueMinimal';
    case 'books': case 'bruna': case 'bestseller': case 'tobacco': case 'souvenir': case 'duck': case 'famShops': case 'recordShop': case 'stationery':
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
};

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
  const pal = PALETTES[family];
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

  col.restore();
}

/** Paint one full 2x2 page (page = 0..SHOP_ROOM_LAYERS-1) onto a `size x size` colour canvas and optional emissive canvas. */
export function paintShopRoomLayer(col: Ctx2D, em: Ctx2D | null, page: number, size: number): void {
  const cellW = size / SHOP_ROOM_GRID;
  for (let k = 0; k < SHOP_ROOM_PER_LAYER; k++) {
    const fam = SHOP_ROOM_FAMILIES[page * SHOP_ROOM_PER_LAYER + k];
    if (!fam) continue;
    const c = k % SHOP_ROOM_GRID;
    const r = Math.floor(k / SHOP_ROOM_GRID);
    paintShopRoomCell(col, em, fam, c * cellW, r * cellW, cellW);
  }
}
