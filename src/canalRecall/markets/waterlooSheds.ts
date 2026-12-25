/**
 * The Waterlooplein's market sheds (lane square-markets-20261222): 28 steel boxes of 2022 that stay on the square, two
 * deep and three or four long. Panoramas of 2025-01-08 (market day, their north-east side), 2025-01-30 and 2025-06-19
 * (Gemeente Amsterdam, CC BY 4.0): bronze-green ribbed panels between a plinth and a stepped cap; on market days about
 * every other shed on the north-east side has its shutter up as an awning, with lamps, coats or books in the opening.
 *
 * The building tiles draw each shed as a plain grey block of the same outline (BAG pands 0363100012254435 to ...462).
 * The model is a shell SHED.skin outside that block (its drawn walls stand up to 0.35 m proud of the BAG outline), so the block needs no taking out of the compiled city; an open shed is
 * therefore a dark painted opening with its goods hung before it, not a room. Local frame as a stall's: +y to the aisle.
 */
import type { LngLat, MarketInstance } from './placer.js';
import { Soup, shadeOf, type MarketMesh, type MarketPartId } from './stallKit.js';

/** One shed's outline (BAG): 5.75 to 5.9 m along the row, 2.73 m deep, 3.2 m high (3DBAG). */
export const SHED = { length: 5.9, depth: 2.75, h: 3.45, skin: 0.4, awning: 1.15 } as const;
/** Centres of the sheds, by block: the row that looks north-east, then the one behind it. */
export const SHED_BLOCKS: readonly { name: string; northEast: readonly LngLat[]; southWest: readonly LngLat[] }[] = [
  { name: 'a', northEast: [[4.901616, 52.368552], [4.901544, 52.368582], [4.901474, 52.36861], [4.901403, 52.36864]], southWest: [[4.901593, 52.368532], [4.901522, 52.368561], [4.901451, 52.36859], [4.90138, 52.368619]] },
  { name: 'b', northEast: [[4.901467, 52.368417], [4.901396, 52.368446], [4.901325, 52.368475], [4.901254, 52.368504]], southWest: [[4.901445, 52.368397], [4.901374, 52.368426], [4.901303, 52.368455], [4.901232, 52.368484]] },
  { name: 'c', northEast: [[4.901194, 52.368725], [4.901122, 52.368754], [4.901051, 52.368783]], southWest: [[4.901171, 52.368705], [4.9011, 52.368734], [4.901029, 52.368763]] },
  { name: 'd', northEast: [[4.901046, 52.36859], [4.900975, 52.368619], [4.900903, 52.368648]], southWest: [[4.901023, 52.36857], [4.900952, 52.368599], [4.900881, 52.368628]] },
];
/** Compass bearing of the north-east fronts. */
export const SHED_FACING_DEG = 33.6;

const BRONZE = '#7d785f', PANEL = '#4d4a38', CAP = '#858066';
const GARMENTS = ['#23262e', '#7a2430', '#2f4d7d', '#d9cfbb', '#4a5a3a', '#17181b', '#9a5b2c', '#3b3f49', '#c7b23f', '#5b2f56', '#e6e2d8', '#2c5e58'];
const SPINES = ['#b5382f', '#e8dfc8', '#2f5d8a', '#e0a92e', '#3f7048', '#f4efe4', '#6b3a5b', '#1f2a38'];

/** Plinth, panels, ribs and stepped cap; the front is left plain between `gap`'s two x values. */
function shell(b: Soup, gap: readonly [number, number] | null): void {
  const s = SHED.skin, x = SHED.length / 2 + 0.3, y0 = -SHED.depth / 2 - s, y1 = SHED.depth / 2 + s, top = 2.92;
  b.box(-x, y0, -0.2, x, y1, top, PANEL, false);
  b.box(-x - 0.04, y0 - 0.04, -0.2, x + 0.04, y1 + 0.04, 0.2, BRONZE);
  b.box(-x - 0.05, y0 - 0.05, top, x + 0.05, y1 + 0.05, top + 0.16, BRONZE, true, true);
  b.box(-x - 0.11, y0 - 0.11, top + 0.16, x + 0.11, y1 + 0.11, SHED.h - 0.06, CAP, true, true);
  b.box(-x - 0.14, y0 - 0.14, SHED.h - 0.06, x + 0.14, y1 + 0.14, SHED.h, CAP, true, true, '#5e5a49');
  for (let i = 0; i <= 8; i++) {
    const at = -x + 0.05 + (2 * x - 0.1) * i / 8, w = i % 8 ? 0.05 : 0.08;
    b.box(at - w, y0 - 0.06, 0.2, at + w, y0, top, BRONZE, false);
    if (!gap || at < gap[0] || at > gap[1]) b.box(at - w, y1, 0.2, at + w, y1 + 0.06, top, BRONZE, false);
  }
  for (let i = 0; i <= 3; i++) { const at = y0 + (y1 - y0) * i / 3; for (const [a, c] of [[-x - 0.06, -x], [x, x + 0.06]] as const) b.box(a, at - 0.05, 0.2, c, at + 0.05, top, BRONZE, false); }
}

/** A shed with its shutters down. */
export function shedModel(): MarketMesh { const b = new Soup(); shell(b, null); return b.done('shed'); }

/** The dark opening, its frame, the raised shutter as an awning and a row of lamps under it. */
function opening(b: Soup): { a: number; c: number; y: number } {
  const y = SHED.depth / 2 + SHED.skin, a = -2.45, c = 2.45, z1 = 2.62, out = y + SHED.awning;
  shell(b, [a - 0.1, c + 0.1]);
  b.quad([c, y + 0.012, 0.2], [a, y + 0.012, 0.2], [a, y + 0.012, z1], [c, y + 0.012, z1], '#1d1916');
  for (const x of [a - 0.09, c]) b.box(x, y, 0.2, x + 0.09, y + 0.08, 2.92, CAP, false);
  b.quad2([a - 0.05, y + 0.06, 2.78], [c + 0.05, y + 0.06, 2.78], [c + 0.05, out, 2.6], [a - 0.05, out, 2.6], shadeOf(CAP, 1.05));
  b.box(a - 0.05, out - 0.03, 2.52, c + 0.05, out + 0.02, 2.62, BRONZE, true, true);
  for (let i = 0; i < 9; i++) { const x = a + 0.3 + i * (c - a - 0.6) / 8; b.box(x - 0.045, y + 0.5, 2.42, x + 0.045, y + 0.59, 2.53, '#ffedb4', true, true); }
  return { a, c, y };
}

/** Open, with coats: a rail along the opening, a second one low, jackets on the frame. */
export function shedClothesModel(): MarketMesh {
  const b = new Soup(), { a, c, y } = opening(b), steel = '#a9acae';
  for (const [z, from, to, out, n] of [[2.3, a + 0.1, c - 0.1, 0.3, 22], [1.18, a + 0.5, c - 0.5, 0.78, 18]] as const) {
    b.box(from, y + out - 0.015, z, to, y + out + 0.015, z + 0.03, steel, true, true);
    for (const x of [from, to]) b.box(x - 0.015, y + out - 0.015, 0, x + 0.015, y + out + 0.015, z, steel, false);
    for (let i = 0; i < n; i++) {
      const x = from + 0.1 + (to - from - 0.2) * i / (n - 1), hex = GARMENTS[(i * 5 + (z > 2 ? 0 : 3)) % GARMENTS.length], len = 0.78 + ((i * 7) % 4) * 0.07;
      b.box(x - 0.055, y + out - 0.22, z - 0.05 - len, x + 0.055, y + out + 0.22, z - 0.05, hex, true, true);
    }
  }
  return b.done('shed-clothes');
}

/** Open, with books: shelves of spines in the opening, two trestle tables of boxes before it. */
export function shedBooksModel(): MarketMesh {
  const b = new Soup(), { a, c, y } = opening(b);
  for (let r = 0; r < 4; r++) {
    const z = 0.95 + r * 0.4;
    b.box(a + 0.05, y + 0.012, z, c - 0.05, y + 0.26, z + 0.03, '#8a6a45', true, true);
    for (let i = 0; i < 20; i++) { const x = a + 0.12 + i * (c - a - 0.24) / 20, h = 0.2 + ((i * 3 + r) % 4) * 0.03; b.box(x, y + 0.05, z + 0.03, x + 0.2, y + 0.21, z + 0.03 + h, SPINES[(i * 3 + r * 5) % SPINES.length], true); }
  }
  for (const [x0, x1] of [[a + 0.1, -0.15], [0.15, c - 0.1]] as const) {
    b.box(x0, y + 0.42, 0.74, x1, y + 1.05, 0.78, '#a98254', true, true);
    for (const x of [x0 + 0.15, x1 - 0.2]) b.box(x, y + 0.5, 0, x + 0.05, y + 0.97, 0.74, '#7c5f3d', false);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { const x = x0 + 0.05 + i * (x1 - x0 - 0.05) / 6, yy = y + 0.46 + j * 0.3; b.box(x, yy, 0.78, x + 0.28, yy + 0.24, 0.86 + ((i + j) % 3) * 0.03, SPINES[(i * 5 + j * 3) % SPINES.length], true); }
  }
  return b.done('shed-books');
}

const PARTS: readonly MarketPartId[] = ['shed-clothes', 'shed', 'shed-books', 'shed'];
/** Every shed where it stands: on the north-east side every other one is open, clothes and books in turn. */
export function shedInstances(): MarketInstance[] {
  const out: MarketInstance[] = [];
  let k = 0;
  for (const b of SHED_BLOCKS) for (const [row, deg] of [[b.northEast, SHED_FACING_DEG], [b.southWest, SHED_FACING_DEG + 180]] as const) row.forEach(([lng, lat], i) => {
    out.push({ part: row === b.northEast ? PARTS[k++ % PARTS.length] : 'shed', lng, lat, yaw: -deg * Math.PI / 180, colour: null, stall: `waterlooplein/shed-${b.name}${row === b.northEast ? 'n' : 's'}${i + 1}` });
  });
  return out;
}
