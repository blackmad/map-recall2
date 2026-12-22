/**
 * A shop's recipe (trade, palette, floor) and where its modules stand. Room frame: metres, x along the window centred on
 * the room, y from the back wall (0) to the glass (D), z up from the shop floor. Everything is a function of the slot and
 * the shop's seed, so a shop looks the same on every visit and needs nothing downloaded but its trade's modules.
 */
import { dice } from './mesh.js';
import type { Trade } from './modules.js';

export type RoomShape = { W: number; D: number; H: number; /** Height of the glass's foot over the floor. */ sill: number; /** Window bays along x. */ bays: ReadonlyArray<readonly [number, number]> };
export type Item = { id: string; x: number; y: number; z: number; yaw: number; sx: number; sy: number; sz: number; /** Floor shadow half sizes, or none. */ shadow?: [number, number] };
/** Palette columns 0..15 as `#rrggbb`; the floor and wall pattern numbers the shell's shader draws. */
export type Recipe = { trade: Trade; palette: string[]; floor: 'plain' | 'planks' | 'tiles' | 'checker'; wall: 'plain' | 'panels' };

const P = (wall: string, fixture: string, accent: string, accent2: string, floor: string, goods: string[], soft: string): string[] => ['#ffffff', wall, fixture, accent, accent2, floor, ...goods, soft, '#2b2826'];
type Look = { palette: string[]; floor: Recipe['floor']; wall: Recipe['wall'] };
/** Several looks a trade, so two shops of one trade on a street differ in more than their goods. */
const LOOKS: Record<Trade, Look[]> = {
  shoes: [
    { palette: P('#efe4d0', '#b98552', '#2f5d4a', '#d98e3c', '#b88a5c', ['#c98a3e', '#5b3a26', '#3d3a38', '#8a9a5b', '#d9b98a', '#a8452f', '#2f4a68', '#e9e2d4'], '#f3ead9'), floor: 'planks', wall: 'panels' },
    { palette: P('#e9eef0', '#dfe3e4', '#ef6a4c', '#2f6f8f', '#cfd3d2', ['#f2f2ee', '#e4574a', '#2c5c9a', '#f0b93a', '#2a2a2e', '#57a88a', '#c9b7e0', '#8b8f96'], '#ffffff'), floor: 'tiles', wall: 'plain' },
    { palette: P('#f0dcd2', '#8a5a3c', '#c2543c', '#e8c27a', '#a97c55', ['#7a4a2e', '#b5794a', '#2e2b2b', '#c9a37a', '#6b2f2b', '#e6dcc8', '#4a5a48', '#d8a03c'], '#f8efe4'), floor: 'planks', wall: 'plain' },
  ],
  sports: [
    { palette: P('#e8ecef', '#3a3f46', '#38b0de', '#ff7a45', '#c4c8cb', ['#2f333b', '#6f7a88', '#49b6d6', '#e9eaec', '#8f6fc4', '#b9c4a4', '#e2696f', '#24304a'], '#f2f4f5'), floor: 'tiles', wall: 'panels' },
    { palette: P('#f3efe6', '#c79a63', '#f2542d', '#1f8a70', '#c9a274', ['#f2542d', '#2b2d33', '#f5efe3', '#1f8a70', '#f2b632', '#3f5fa8', '#d9d9d9', '#8c2f39'], '#fbf8f1'), floor: 'planks', wall: 'plain' },
  ],
  candy: [
    { palette: P('#ffe3ea', '#b3703c', '#ec5b8c', '#48b9b2', '#fff3f0', ['#e8313f', '#ff9f2e', '#ffd93b', '#6cc04a', '#3fa7e0', '#9b5de5', '#ff7bac', '#fff6ea'], '#fff7f2'), floor: 'checker', wall: 'panels' },
    { palette: P('#dff3f0', '#a9764a', '#2f9ec4', '#ffcf45', '#fdf6e6', ['#ff5a5f', '#ffb400', '#fff1a8', '#7ed957', '#2ec4b6', '#7a5cff', '#ff8fc7', '#ffffff'], '#fffaf0'), floor: 'checker', wall: 'plain' },
  ],
  cafe: [
    { palette: P('#f1e7d6', '#b57f4e', '#d9603b', '#bcd2c4', '#b98d62', ['#8a5a3a', '#e3b04b', '#5f8a6f', '#d97b5a', '#f0e6d4', '#3f5b6b', '#c7a27c', '#a33f35'], '#f6efe2'), floor: 'planks', wall: 'plain' },
    { palette: P('#e4ebe4', '#c99b6b', '#2f7f6f', '#f0c9b8', '#d8d2c4', ['#6b4430', '#efc75e', '#2f7f6f', '#e58f6c', '#f4ecdc', '#54708a', '#cdb08a', '#b94e48'], '#f5f3ea'), floor: 'tiles', wall: 'panels' },
  ],
};
/** Known shops keep one look, chosen against their photos. */
const LOOK_OF: Readonly<Record<string, number>> = { timberland: 0, gymshark: 0, 'captain-candy': 0 };

export function recipeFor(trade: Trade, key: string, seed: number): Recipe {
  const looks = LOOKS[trade], roll = dice(seed), l = looks[LOOK_OF[key] ?? Math.floor(roll() * looks.length)], palette = [...l.palette];
  // The goods' colours take another order per shop: the same boot, another coat on every shelf.
  if (!(key in LOOK_OF)) { const g = palette.slice(6, 14), by = Math.floor(roll() * 8); for (let i = 0; i < 8; i++) palette[6 + i] = g[(i + by) % 8]; }
  return { trade, palette, floor: l.floor, wall: l.wall };
}

const WALLS: Record<Trade, string[]> = {
  shoes: ['shoes-wall-boots', 'shoes-wall-boxes', 'shoes-wall-mixed'], sports: ['sports-rail-tops', 'sports-poster', 'sports-rail-legs'],
  candy: ['candy-wall-mix', 'candy-wall-jars', 'candy-wall-lollies'], cafe: ['cafe-back', 'cafe-menu', 'cafe-back'],
};
const SIDES: Record<Trade, string[]> = { ...WALLS, cafe: ['cafe-bench'], sports: ['sports-rail-legs', 'sports-rail-tops'] };
const FLOORS: Record<Trade, Array<[string, number, number]>> = {
  shoes: [['shoes-table', 1.5, 0.8], ['shoes-bench', 1.3, 0.45]], sports: [['sports-table', 1.4, 0.75], ['sports-weights', 1.3, 0.55]],
  candy: [['candy-counter', 1.6, 0.6]], cafe: [['cafe-table', 1.5, 0.75]],
};
const MODULE_W = 1.2, MODULE_H: Record<Trade, number> = { shoes: 2.24, sports: 2.22, candy: 2.2, cafe: 2.3 };
const WINDOW_D: Record<Trade, number> = { shoes: 0.55, sports: 0.6, candy: 0.7, cafe: 0.5 };

export function layoutRoom(trade: Trade, room: RoomShape, seed: number): Item[] {
  const { W, D, H } = room, out: Item[] = [], roll = dice(seed ^ 0x51ed), from = Math.floor(roll() * 3), sz = Math.min(1, (H - 0.06) / MODULE_H[trade]);
  const put = (id: string, x: number, y: number, yaw = 0, o: Partial<Item> = {}): void => { out.push({ id, x, y, z: 0, yaw, sx: 1, sy: 1, sz: 1, ...o }); };
  // The back wall, filled from side to side.
  const n = Math.max(1, Math.round(W / MODULE_W)), w = W / n, back = WALLS[trade];
  for (let i = 0; i < n; i++) put(back[(i + from) % back.length], -W / 2 + (i + 0.5) * w, 0, 0, { sx: w / MODULE_W, sz });
  const wd = WINDOW_D[trade], glassY = D - 0.12;
  // Side walls, from the back shelving to a step short of the window.
  if (W > 2.6 && D > 2.4) for (const s of [-1, 1]) {
    const y0 = 0.55, y1 = D - 0.35, k = Math.max(1, Math.round((y1 - y0) / MODULE_W)), ww = (y1 - y0) / k, list = SIDES[trade];
    for (let i = 0; i < k; i++) put(list[(i + from + (s > 0 ? 1 : 0)) % list.length], s * W / 2, y0 + (i + 0.5) * ww, s * Math.PI / 2, { sx: ww / MODULE_W, sz });
  }
  // The middle of the floor: a cafe's bar across the back, tables before it; elsewhere tables in the open.
  let front = 0.5;
  if (trade === 'cafe' && D > 2.2) { const bars = Math.max(1, Math.floor((W - 0.6) / 2.6)); for (let i = 0; i < bars; i++) put('cafe-bar', bars === 1 && W > 4.4 ? -W / 2 + 1.9 : -W / 2 + (i + 0.5) * W / bars, 1.0, 0, { sx: Math.min(1, (W - 0.2) / 2.5), shadow: [1.25, 0.4] }); front = 1.75; }
  const free = D - wd - 0.3 - front;
  if (free > 1.1) {
    const kinds = FLOORS[trade], rows = Math.max(1, Math.floor(free / 1.45)), inner = W - (W > 2.6 && D > 2.4 ? 1.1 : 0.3);
    for (let r = 0; r < rows; r++) { const y = front + free * (r + 0.5) / rows, c = Math.max(1, Math.floor(inner / 2.05)); for (let i = 0; i < c; i++) { const [id, , d] = kinds[(i + r) % kinds.length]; if (trade === 'candy' && (i + r) % 2) continue; put(id, -inner / 2 + (i + 0.5) * inner / c + (r % 2 ? 0.2 : -0.1), y - d / 2, trade === 'cafe' ? (roll() - 0.5) * 0.5 : 0, { shadow: [0.75, d / 2] }); } }
  }
  // The window: what the shop puts at the glass, bay by bay.
  for (const [b, [x0, x1]] of room.bays.entries()) {
    const bw = x1 - x0; if (bw < 0.7) continue;
    // A deck at the sill carries it, so nothing hides below the glass; stools stand on the floor.
    const z = trade === 'cafe' ? 0 : Math.max(0, Math.min(0.75, room.sill - 0.02));
    if (z > 0.08) put('any-deck', (x0 + x1) / 2, D - wd - 0.18, 0, { sx: bw, sy: wd + 0.16, sz: z });
    if (trade === 'sports') { const c = Math.max(1, Math.floor(bw / 0.95)); for (let i = 0; i < c; i++) put(`sports-figure-${'abcd'[(i + b * 2 + from) % 4]}`, x0 + (i + 0.5) * bw / c, glassY - 0.5 - (i % 2) * 0.1, 0, { z, sz: Math.min(1, (H - z - 0.1) / 1.84), shadow: [0.26, 0.22] }); continue; }
    const id = trade === 'cafe' ? 'cafe-window-bar' : trade === 'candy' ? 'candy-barrels' : 'shoes-window', mw = 1.6, c = Math.max(1, Math.round(bw / 2)), sx = Math.min(1.12, bw / c / mw);
    for (let i = 0; i < c; i++) put(id, x0 + (i + 0.5) * bw / c, glassY - wd, 0, { z, sx: trade === 'candy' ? Math.max(0.85, Math.min(1, sx)) : sx, shadow: [0.78 * sx, wd / 2] });
  }
  // Light over it all: spots on a track, or pendants over a cafe.
  const lamps = trade === 'cafe' ? 1.25 : 1.9, lx = Math.max(1, Math.round((W - 0.4) / lamps)), ly = D > 3 ? 2 : 1;
  for (let r = 0; r < ly; r++) for (let i = 0; i < lx; i++) put(trade === 'cafe' ? 'any-pendant' : 'any-track', -W / 2 + (i + 0.5) * W / lx, D * (ly === 1 ? 0.55 : r ? 0.72 : 0.32), 0, { z: H });
  return out;
}
