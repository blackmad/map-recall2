/**
 * One clearance pass for the street furniture (lane street-leftovers-20261211; feedback 9a4d3e2c, Wilhelminastraat,
 * "benches smashing into some other piece of street furniture"). Pure; on by default since 12-12, `?furnitureClear=0` (FURNITURE_CLEAR=0) off.
 *
 * The furniture comes from several registers (BGT paal/bak/straatmeubilair, the waste containers, the toilets) and each
 * record was placed on its own point, so a bin could stand inside an abri, a rack's hoops through a lamp or a column,
 * a second register's bin on top of the first. The park benches against their planters are benchClear's
 * (ownGround/benchClearance.ts, on by default). This pass is the same rule between the street-furniture instances: each
 * model has a footprint radius (FOOTPRINT_M, from models.ts DIMENSIONS); fixed models (containers, lamps, abris,
 * columns, urinals) never move; a movable one (a bin, a rack's hoop) that overlaps another footprint moves out along
 * the line between their centres to touch it, plus CLEAR_GAP_M. Hoops of one rack are a row and never push each other;
 * containers are laid out by alignContainerRows and never clash with each other. Two fixed instances of one model
 * within DUPLICATE_M (one lamp mapped twice: 114 lamp-pole pairs on the same point in the 2026-12 extract) are one:
 * the second by id is dropped. Clear of everything, an instance is returned as it was (the same object).
 */
import { DIMENSIONS, type FurnitureModelId } from './models.js';
import type { FurnitureInstance } from './placement.js';

const D = DIMENSIONS;
/** Footprint radius per model, metres: the half-diagonal of its plan (a hoop's half width; a lamp's base). */
export const FOOTPRINT_M: Readonly<Record<FurnitureModelId, number>> = {
  container: D.container.plate / 2, 'container-glas': D.container.plate / 2, 'container-papier': D.container.plate / 2, 'container-rest': D.container.plate / 2,
  'container-bg': Math.hypot(D.containerBg.width, D.containerBg.depth) / 2,
  'lamp-lantern': D.lantern.baseR, 'lamp-pole': D.pole.baseR,
  abri: Math.hypot(D.abri.length, D.abri.depth) / 2,
  'ad-column': D.column.baseR,
  'urinal-krul': D.krul.arcR,
  bin: Math.hypot(D.bin.width, D.bin.depth) / 2,
  'bike-rack': D.hoop.width / 2,
};
/** Kept between two footprints after a push, metres. */
export const CLEAR_GAP_M = 0.1;
/** Two fixed instances of one model closer than this are one object mapped twice, metres. */
export const DUPLICATE_M = 0.25;
/** Models that may move. */
const MOVABLE: ReadonlySet<string> = new Set(['bin', 'bike-rack']);
const RAD = Math.PI / 180, KX = (lat: number) => 111320 * Math.cos(lat * RAD), KY = 110540;
const rackOf = (id: string) => id.replace(/#\d+$/, '');
const radius = (m: FurnitureModelId) => FOOTPRINT_M[m] ?? 0.3;

export interface ClearanceStats { overlaps: number; moved: number; fixedPairs: number; duplicates: number }

/** The instances with every movable one pushed clear of the footprints it overlaps; `stats` counts what was found. */
export function clearFurniture(items: readonly FurnitureInstance[], stats?: ClearanceStats): FurnitureInstance[] {
  if (items.length < 2) return items.slice();
  const lat0 = items[0].lat, lng0 = items[0].lng, kx = KX(lat0);
  const P = items.map(i => [(i.lng - lng0) * kx, (i.lat - lat0) * KY]);
  const R = items.map(i => radius(i.model)), cell = 4;
  const grid = new Map<string, number[]>();
  const key = (x: number, y: number) => `${Math.floor(x / cell)},${Math.floor(y / cell)}`;
  P.forEach(([x, y], i) => { const k = key(x, y); (grid.get(k) ?? grid.set(k, []).get(k)!).push(i); });
  const near = (i: number) => { const [x, y] = P[i], cx = Math.floor(x / cell), cy = Math.floor(y / cell), out: number[] = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const j of grid.get(`${cx + a},${cy + b}`) ?? []) if (j !== i) out.push(j); return out; };
  const isContainer = (i: number) => items[i].model.startsWith('container');
  const clash = (i: number, j: number) => !(items[i].model === 'bike-rack' && items[j].model === 'bike-rack' && rackOf(items[i].id) === rackOf(items[j].id))
    && !(isContainer(i) && isContainer(j)) && !dropped.has(i) && !dropped.has(j)
    && Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]) < R[i] + R[j] - 1e-6;
  const moved = new Set<number>(), dropped = new Set<number>();
  // One object mapped twice: the fixed duplicates of one model, the later id dropped.
  for (let i = 0; i < items.length; i++) {
    if (MOVABLE.has(items[i].model) || isContainer(i) || dropped.has(i)) continue;
    for (const j of near(i)) if (!dropped.has(j) && items[j].model === items[i].model && items[j].id > items[i].id && Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]) < DUPLICATE_M) dropped.add(j);
  }
  if (stats) stats.duplicates += dropped.size;
  // Overlaps as found, counted once per pair.
  if (stats) for (let i = 0; i < items.length; i++) for (const j of near(i)) if (j > i && clash(i, j)) { stats.overlaps++; if (!MOVABLE.has(items[i].model) && !MOVABLE.has(items[j].model)) stats.fixedPairs++; }
  // Movables in id order (deterministic): each pushed out of everything it overlaps, a few rounds for corners.
  const order = items.map((_, i) => i).filter(i => MOVABLE.has(items[i].model)).sort((a, b) => (items[a].id < items[b].id ? -1 : items[a].id > items[b].id ? 1 : 0));
  for (const i of order) for (let round = 0; round < 4; round++) {
    let pushed = false;
    for (const j of near(i)) {
      // A movable never pushes against one that comes after it (that one moves itself), so a pair moves once.
      if (!clash(i, j) || (MOVABLE.has(items[j].model) && order.indexOf(j) > order.indexOf(i))) continue;
      let dx = P[i][0] - P[j][0], dy = P[i][1] - P[j][1], d = Math.hypot(dx, dy);
      if (d < 1e-6) { const a = (items[i].yaw ?? 0); dx = Math.cos(a); dy = Math.sin(a); d = 1; }
      const want = R[i] + R[j] + CLEAR_GAP_M;
      P[i] = [P[j][0] + dx / d * want, P[j][1] + dy / d * want];
      moved.add(i); pushed = true;
    }
    if (!pushed) break;
  }
  if (stats) stats.moved += moved.size;
  const out: FurnitureInstance[] = [];
  items.forEach((it, i) => { if (!dropped.has(i)) out.push(moved.has(i) ? { ...it, lng: lng0 + P[i][0] / kx, lat: lat0 + P[i][1] / KY } : it); });
  return out;
}

/** On by default since the 12-12 A/B round: `?furnitureClear=0` (FURNITURE_CLEAR=0 in Node) turns it off;
 *  `window.__canalRecallFurnitureClear` forces either way. */
export function furnitureClearOn(): boolean {
  const g = globalThis as { __canalRecallFurnitureClear?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallFurnitureClear === 'boolean') return g.__canalRecallFurnitureClear;
  return !(/[?&]furnitureClear=0\b/.test(g.location?.search ?? '') || g.process?.env?.FURNITURE_CLEAR === '0');
}
