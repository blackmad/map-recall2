/**
 * A shop's recipe (trade, palette, floor) and where its modules stand. Room frame: metres, x along the window centred on
 * the room, y from the back wall (0) to the glass (D), z up from the shop floor. Everything is a function of the slot and
 * the shop's seed, so a shop looks the same on every visit and needs nothing downloaded but its trade's modules.
 */
import { CHAIN_ROOMS } from './chainRooms.js';
import { COL } from './common.js';
import { FILL, filled, posterPacks, restsOf } from './density.js';
import { dice } from './mesh.js';
import { PLANS, type Kind, type Look } from './plans.js';

export type RoomShape = { W: number; D: number; H: number; /** Height of the glass's foot over the floor. */ sill: number; /** Window bays along x. */ bays: ReadonlyArray<readonly [number, number]>; /** How far in the left and right walls stand at the back (fit.ts); 0 is a square room. */ tl?: number; tr?: number; /** A hall's doors along x. */ doors?: ReadonlyArray<readonly [number, number]>; /** Seen through a door only: a back wall and a lamp. */ aisle?: boolean };
export type Item = { id: string; x: number; y: number; z: number; yaw: number; sx: number; sy: number; sz: number; /** Floor shadow half sizes, or none. */ shadow?: [number, number] };
/** Palette columns 0..15 as `#rrggbb`; the floor and wall pattern numbers the shell's shader draws. */
export type Recipe = { trade: Kind; palette: string[]; floor: Look['floor']; wall: Look['wall'] };

/** Known shops keep one look, chosen against their photos. */
const LOOK_OF: Readonly<Record<string, number>> = { timberland: 0, gymshark: 0, 'captain-candy': 0 };

export function recipeFor(kind: Kind, key: string, seed: number): Recipe {
  const { looks } = PLANS[kind], roll = dice(seed), own = CHAIN_ROOMS[key], look = LOOK_OF[key] ?? own?.look, any = roll(), l = looks[look !== undefined && look < looks.length ? look : Math.floor(any * looks.length)], palette = [...l.palette];
  if (own) for (const [i, c] of [[COL.wall, own.wall], [COL.fixture, own.fixture], [COL.accent, own.accent], [COL.accent2, own.accent2]] as const) if (c) palette[i] = c;
  // The goods' colours take another order per shop: the same boot, another coat on every shelf.
  if (!(key in LOOK_OF) && !own?.kind) { const g = palette.slice(6, 14), by = Math.floor(roll() * 8); for (let i = 0; i < 8; i++) palette[6 + i] = g[(i + by) % 8]; }
  return { trade: kind, palette, floor: l.floor, wall: l.wall };
}

const MODULE_W = 1.2;
/** How far the back wall's shelves stand out; the window display needs the space before them. */
const BACK_M = 0.35;

export function layoutRoom(kind: Kind, room: RoomShape, seed: number): Item[] {
  const plan = PLANS[kind], fill = FILL[kind], rests = restsOf(kind), { W, D, H } = room, out: Item[] = [], roll = dice(seed ^ 0x51ed), from = Math.floor(roll() * 3), sz = Math.min(1, (H - 0.06) / plan.wallH);
  // Where the back wall shows a trade's first poster, the side walls show its other one, so that a corner has no twins.
  const other = posterPacks(kind).length ? 2 : 0;
  /** The module of place `i` of `n` along a wall: goods, or one of the trade's rests. */
  const wallAt = (list: readonly string[], i: number, n: number, k: number, shift = 0): string => (filled(i, n, fill, k) ? list[(i + k) % list.length] : rests[(i + k + shift) % rests.length]);
  const put = (id: string, x: number, y: number, yaw = 0, o: Partial<Item> = {}): void => { out.push({ id, x, y, z: 0, yaw, sx: 1, sy: 1, sz: 1, ...o }); };
  // Where the side walls stand at depth y; a slanted plot narrows toward the back.
  const tl = room.tl ?? 0, tr = room.tr ?? 0, left = (y: number): number => -W / 2 + tl * (1 - y / D), right = (y: number): number => W / 2 - tr * (1 - y / D), slim = W - (tl + tr) / 2;
  // The back wall, filled from side to side.
  const n = Math.max(1, Math.round((W - tl - tr) / MODULE_W)), w = (W - tl - tr) / n;
  for (let i = 0; i < n; i++) put(wallAt(plan.back, i, n, from), left(0) + (i + 0.5) * w, 0, 0, { sx: w / MODULE_W, sz });
  if (room.aisle) { put(plan.lamp.id, 0, D * 0.6, 0, { z: H }); return out; }
  const win = D < BACK_M + plan.window.d + 0.12 ? { ...plan.window, ids: [] } : plan.window, wd = win.d, glassY = D - 0.12, walled = slim > 2.6 && D > 2.4, benches = walled && slim > 4.2 ? plan.benchTables : undefined;
  // Side walls, from the back shelving to a step short of the window.
  for (const s of [-1, 1]) {
    const t = s < 0 ? tl : tr;
    // A narrow room leaves its sides bare, but a wall that slants across it faces the street.
    if (!walled && !(t > 0.5 && slim > 1.8 && D > 2)) continue;
    const turn = Math.atan2(t, D), x = s < 0 ? left : right, yaw = s * (Math.PI / 2 - turn);
    // Along a slant the shelves run longer than the room is deep, and their fronts lean toward the glass.
    const y0 = 0.55, y1 = D - 0.35 - 0.4 * t / D, long = (y1 - y0) / Math.cos(turn), k = Math.max(1, Math.round(long / MODULE_W)), ww = (y1 - y0) / k;
    // The wall beside a door starts a step further in, so that the way in is open.
    const byDoor = D > (plan.aisles ? 3.5 : 2.4) && (room.doors ?? []).some(d => (s < 0 ? d[0] + W / 2 : W / 2 - d[1]) < 0.7);
    for (let i = 0; i < k; i++) {
      if (byDoor && y0 + (i + 0.5) * ww > D - (plan.aisles ? 1.6 : 2.4)) continue;
      put(plan.benchTables ? plan.sides[(i + from + (s > 0 ? 1 : 0)) % plan.sides.length] : wallAt(plan.sides, i, k, from + (s > 0 ? (plan.aisles ? plan.sides.length >> 1 : 1) : 0), other), x(y0 + (i + 0.5) * ww), y0 + (i + 0.5) * ww, yaw, { sx: long / k / MODULE_W, sz });
      const y = y0 + (i + 0.5) * ww; if (benches && y > 1 && y < D - wd - 0.75) put(benches, x(y) - s * 0.5, y, yaw, { shadow: [0.36, 0.5] });
    }
  }
  // The middle of the floor: a cafe's bar across the back, tables before it; elsewhere tables in the open.
  let front = plan.benchTables ? 0.75 : 0.5;
  if (plan.bar && D > 2.2) {
    // One counter, however wide the shop: a row of them made a long cafe a repeat of itself (note 0e9cbce2).
    const l = left(0.6), b = right(0.6) - l; put(plan.bar, b > 4.4 ? l + 1.9 + (from / 2) * (b - 3.8) : l + b / 2, 1.0, 0, { sx: Math.min(1, (b - 0.2) / 2.5), shadow: [1.25, 0.4] }); front = 1.75;
  }
  const free = D - wd - 0.3 - front, [px, py] = plan.pitch ?? [2.05, 1.45], tables: Array<[number, number]> = []; let place = 0;
  if (plan.floor.length && free > (plan.pitch ? py - 0.2 : 1.1)) {
    const kinds = plan.floor, rows = Math.max(1, Math.floor(free / py));
    for (let r = 0; r < rows; r++) {
      const y = front + free * (r + 0.5) / rows, yb = Math.max(0, y - 0.5), mid = (left(yb) + right(yb)) / 2, inner = right(yb) - left(yb) - (benches ? 3.1 : walled ? 1.1 : 0.3), c = benches && inner < 0.8 ? 0 : Math.max(1, Math.floor(inner / px));
      for (let i = 0; i < c; i++) {
        const pick = kinds[(i + r + (plan.pitch ? from : 0)) % kinds.length], [id, pw, d] = pick[1] > inner / c ? kinds[0] : pick; if (plan.sparse ? (i + r) % 2 : c * rows > 1 && !filled(place++, c * rows, fill, from)) continue;
        const x = mid - inner / 2 + (i + 0.5) * inner / c + (plan.pitch ? 0 : r % 2 ? 0.2 : -0.1); tables.push([x, y]);
        put(id, x, y - d / 2, plan.turn ? (roll() - 0.5) * plan.turn : 0, { shadow: [plan.pitch ? pw / 2 : 0.75, d / 2] });
      }
    }
  }
  // A supermarket's double shelves, end on to the street: as many as leave a metre to walk between them.
  if (plan.aisles && walled) {
    const { run, end, w, endD } = plan.aisles, lane = 0.95, y0 = 1.35, tail = end.length ? endD : 0; let y1 = D - (win.ids.length ? wd + 0.12 : 0) - (D > 7 ? 1.2 : 0.75);
    const l = left(y0) + 0.42, r = right(y0) - 0.42, at: number[] = [];
    // The way in stays open: from the doors one looks down a lane to the back wall.
    const doors = room.doors ?? [], d0 = Math.min(...doors.map(d => d[0])) - 0.1, d1 = Math.max(...doors.map(d => d[1])) + 0.1;
    if (doors.length) for (const [a, b, s] of [[l, Math.min(d0, r - lane), 1], [Math.max(d1, l + lane), r, -1]] as const) { const c = Math.floor((b - a) / (w + lane)), step = (b - a) / c; for (let i = 0; i < c; i++) at.push(s > 0 ? a + (i + 1) * step - w / 2 : b - (i + 1) * step + w / 2); }
    // No room beside the lane: the shelves stand further in, past where people come through the door.
    if (doors.length && !at.length) y1 = Math.min(y1, D - 2.4);
    if (!at.length) { const c = Math.floor((r - l - lane) / (w + lane)); for (let i = 0; i < c; i++) at.push(l + (r - l) * (i + 1) / (c + 1)); }
    const long = y1 - tail - y0, k = Math.max(1, Math.round(long / MODULE_W));
    if (long > 0.7) for (const [i, x] of at.entries()) {
      for (let j = 0; j < k; j++) put(run[(i + j) % run.length], x, y0 + j * long / k, 0, { sy: long / k / MODULE_W, sz, shadow: [w / 2, long / k / 2] });
      if (end.length) put(end[(i + from) % end.length], x, y1 - endD, 0, { sz, shadow: [w / 2, endD / 2] });
    }
  }
  // The window: what the shop puts at the glass, bay by bay.
  for (const [b, [b0, b1]] of room.bays.entries()) {
    const yw = glassY - wd, x0 = tl ? Math.max(b0, left(yw)) : b0, x1 = tr ? Math.min(b1, right(yw)) : b1;
    const bw = x1 - x0; if (bw < 0.7 || !win.ids.length) continue;
    // A deck at the sill carries it, so nothing hides below the glass; stools stand on the floor.
    const z = win.deck ? Math.max(0, Math.min(0.75, room.sill - 0.02)) : 0;
    if (z > 0.08) put('any-deck', (x0 + x1) / 2, D - wd - 0.18, 0, { sx: bw, sy: wd + 0.16, sz: z });
    if (win.figures) { const c = Math.max(1, Math.floor(bw / win.each * (0.55 + 0.45 * fill))); for (let i = 0; i < c; i++) put(win.ids[(i + b * 2 + from) % win.ids.length], x0 + (i + 0.5) * bw / c, glassY - 0.5 - (i % 2) * 0.1, 0, { z, sz: Math.min(1, (H - z - 0.1) / 1.84), shadow: [0.26, 0.22] }); continue; }
    const c = Math.max(1, Math.round(bw / win.each * (0.55 + 0.45 * fill))), sx = Math.min(1.12, bw / c / win.w);
    for (let i = 0; i < c; i++) put(win.ids[(i + b + from) % win.ids.length], x0 + (i + 0.5) * bw / c, glassY - wd, 0, { z, sx: win.fit ? Math.max(win.fit[0], Math.min(win.fit[1], sx)) : sx, shadow: [win.w * 0.4875 * sx, wd / 2] });
  }
  // The way in: nothing stands on the floor behind a door for the first steps, whatever the trade.
  if (room.doors?.length) {
    const y0 = D - Math.min(3.2, Math.max(0.9, D - 1.3));
    for (let i = out.length - 1; i >= 0; i--) { const { x, y, shadow } = out[i]; if (shadow && y + shadow[1] * 2 > y0 && room.doors.some(d => x + shadow[0] > d[0] + 0.05 && x - shadow[0] < d[1] - 0.05)) out.splice(i, 1); }
  }
  // Light over it all: spots on a track, or pendants over the tables.
  const lx = Math.max(1, Math.round((slim - 0.4) / plan.lamp.each)), ly = D > 3 ? 2 : 1;
  if (plan.pitch && tables.length) for (const [x, y] of tables) put(plan.lamp.id, x, y, 0, { z: H });
  else for (let r = 0; r < ly; r++) { const y = D * (ly === 1 ? 0.55 : r ? 0.72 : 0.32), l = left(y); for (let i = 0; i < lx; i++) put(plan.lamp.alt && (i + r) % 2 ? plan.lamp.alt : plan.lamp.id, l + (i + 0.5) * (right(y) - l) / lx, y, 0, { z: H }); }
  if (benches) for (const i of out.filter(o => o.id === benches)) put(plan.lamp.id, i.x * 0.94, i.y, 0, { z: H });
  return out;
}
