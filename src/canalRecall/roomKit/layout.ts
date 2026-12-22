/**
 * A shop's recipe (trade, palette, floor) and where its modules stand. Room frame: metres, x along the window centred on
 * the room, y from the back wall (0) to the glass (D), z up from the shop floor. Everything is a function of the slot and
 * the shop's seed, so a shop looks the same on every visit and needs nothing downloaded but its trade's modules.
 */
import { dice } from './mesh.js';
import { PLANS, type Kind, type Look } from './plans.js';

export type RoomShape = { W: number; D: number; H: number; /** Height of the glass's foot over the floor. */ sill: number; /** Window bays along x. */ bays: ReadonlyArray<readonly [number, number]> };
export type Item = { id: string; x: number; y: number; z: number; yaw: number; sx: number; sy: number; sz: number; /** Floor shadow half sizes, or none. */ shadow?: [number, number] };
/** Palette columns 0..15 as `#rrggbb`; the floor and wall pattern numbers the shell's shader draws. */
export type Recipe = { trade: Kind; palette: string[]; floor: Look['floor']; wall: Look['wall'] };

/** Known shops keep one look, chosen against their photos. */
const LOOK_OF: Readonly<Record<string, number>> = { timberland: 0, gymshark: 0, 'captain-candy': 0 };

export function recipeFor(kind: Kind, key: string, seed: number): Recipe {
  const { looks } = PLANS[kind], roll = dice(seed), l = looks[LOOK_OF[key] ?? Math.floor(roll() * looks.length)], palette = [...l.palette];
  // The goods' colours take another order per shop: the same boot, another coat on every shelf.
  if (!(key in LOOK_OF)) { const g = palette.slice(6, 14), by = Math.floor(roll() * 8); for (let i = 0; i < 8; i++) palette[6 + i] = g[(i + by) % 8]; }
  return { trade: kind, palette, floor: l.floor, wall: l.wall };
}

const MODULE_W = 1.2;

export function layoutRoom(kind: Kind, room: RoomShape, seed: number): Item[] {
  const plan = PLANS[kind], { W, D, H } = room, out: Item[] = [], roll = dice(seed ^ 0x51ed), from = Math.floor(roll() * 3), sz = Math.min(1, (H - 0.06) / plan.wallH);
  const put = (id: string, x: number, y: number, yaw = 0, o: Partial<Item> = {}): void => { out.push({ id, x, y, z: 0, yaw, sx: 1, sy: 1, sz: 1, ...o }); };
  // The back wall, filled from side to side.
  const n = Math.max(1, Math.round(W / MODULE_W)), w = W / n;
  for (let i = 0; i < n; i++) put(plan.back[(i + from) % plan.back.length], -W / 2 + (i + 0.5) * w, 0, 0, { sx: w / MODULE_W, sz });
  const win = plan.window, wd = win.d, glassY = D - 0.12, walled = W > 2.6 && D > 2.4, benches = walled && W > 4.2 ? plan.benchTables : undefined;
  // Side walls, from the back shelving to a step short of the window.
  if (walled) for (const s of [-1, 1]) {
    const y0 = 0.55, y1 = D - 0.35, k = Math.max(1, Math.round((y1 - y0) / MODULE_W)), ww = (y1 - y0) / k;
    for (let i = 0; i < k; i++) {
      put(plan.sides[(i + from + (s > 0 ? 1 : 0)) % plan.sides.length], s * W / 2, y0 + (i + 0.5) * ww, s * Math.PI / 2, { sx: ww / MODULE_W, sz });
      const y = y0 + (i + 0.5) * ww; if (benches && y > 1 && y < D - wd - 0.75) put(benches, s * (W / 2 - 0.5), y, s * Math.PI / 2, { shadow: [0.36, 0.5] });
    }
  }
  // The middle of the floor: a cafe's bar across the back, tables before it; elsewhere tables in the open.
  let front = plan.benchTables ? 0.75 : 0.5;
  if (plan.bar && D > 2.2) { const bars = Math.max(1, Math.floor((W - 0.6) / 2.6)); for (let i = 0; i < bars; i++) put(plan.bar, bars === 1 && W > 4.4 ? -W / 2 + 1.9 : -W / 2 + (i + 0.5) * W / bars, 1.0, 0, { sx: Math.min(1, (W - 0.2) / 2.5), shadow: [1.25, 0.4] }); front = 1.75; }
  const free = D - wd - 0.3 - front, [px, py] = plan.pitch ?? [2.05, 1.45], tables: Array<[number, number]> = [];
  if (free > (plan.pitch ? py - 0.2 : 1.1)) {
    const kinds = plan.floor, rows = Math.max(1, Math.floor(free / py)), inner = W - (benches ? 3.1 : walled ? 1.1 : 0.3);
    for (let r = 0; r < rows; r++) {
      const y = front + free * (r + 0.5) / rows, c = benches && inner < 0.8 ? 0 : Math.max(1, Math.floor(inner / px));
      for (let i = 0; i < c; i++) {
        const pick = kinds[(i + r + (plan.pitch ? from : 0)) % kinds.length], [id, pw, d] = pick[1] > inner / c ? kinds[0] : pick; if (plan.sparse && (i + r) % 2) continue;
        const x = -inner / 2 + (i + 0.5) * inner / c + (plan.pitch ? 0 : r % 2 ? 0.2 : -0.1); tables.push([x, y]);
        put(id, x, y - d / 2, plan.turn ? (roll() - 0.5) * plan.turn : 0, { shadow: [plan.pitch ? pw / 2 : 0.75, d / 2] });
      }
    }
  }
  // The window: what the shop puts at the glass, bay by bay.
  for (const [b, [x0, x1]] of room.bays.entries()) {
    const bw = x1 - x0; if (bw < 0.7 || !win.ids.length) continue;
    // A deck at the sill carries it, so nothing hides below the glass; stools stand on the floor.
    const z = win.deck ? Math.max(0, Math.min(0.75, room.sill - 0.02)) : 0;
    if (z > 0.08) put('any-deck', (x0 + x1) / 2, D - wd - 0.18, 0, { sx: bw, sy: wd + 0.16, sz: z });
    if (win.figures) { const c = Math.max(1, Math.floor(bw / win.each)); for (let i = 0; i < c; i++) put(win.ids[(i + b * 2 + from) % win.ids.length], x0 + (i + 0.5) * bw / c, glassY - 0.5 - (i % 2) * 0.1, 0, { z, sz: Math.min(1, (H - z - 0.1) / 1.84), shadow: [0.26, 0.22] }); continue; }
    const c = Math.max(1, Math.round(bw / win.each)), sx = Math.min(1.12, bw / c / win.w);
    for (let i = 0; i < c; i++) put(win.ids[(i + b + from) % win.ids.length], x0 + (i + 0.5) * bw / c, glassY - wd, 0, { z, sx: win.fit ? Math.max(win.fit[0], Math.min(win.fit[1], sx)) : sx, shadow: [win.w * 0.4875 * sx, wd / 2] });
  }
  // Light over it all: spots on a track, or pendants over the tables.
  const lx = Math.max(1, Math.round((W - 0.4) / plan.lamp.each)), ly = D > 3 ? 2 : 1;
  if (plan.pitch && tables.length) for (const [x, y] of tables) put(plan.lamp.id, x, y, 0, { z: H });
  else for (let r = 0; r < ly; r++) for (let i = 0; i < lx; i++) put(plan.lamp.id, -W / 2 + (i + 0.5) * W / lx, D * (ly === 1 ? 0.55 : r ? 0.72 : 0.32), 0, { z: H });
  if (benches) for (const i of out.filter(o => o.id === benches)) put(plan.lamp.id, i.x * 0.94, i.y, 0, { z: H });
  return out;
}
