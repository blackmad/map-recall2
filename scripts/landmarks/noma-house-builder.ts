import type {BuildingTools} from './cultural-builders';
import {Acc} from './tier-kit';
import {bar, buildBlocks, type Block, type Face, type Op} from './block-massing-kit';
import type {PlanPoint} from '../../src/canalRecall/landmarks/roofTiers';

/**
 * NoMA House, Gustav Mahlerlaan 1200-1244 / Parnassusweg, Zuidas (Dam & Partners Architecten, 2016-2018; zuidas.nl
 * "NoMA House": 11 floors, 47 m, courtyard garden at its heart). BAG pand 0363100012247112 (bouwjaar 2018).
 * Native east/south metres from the BAG ring vertex average (noma-house-footprints.json), y above the 3DBAG ground.
 *
 * Plan and heights from the 3DBAG LoD2.2 roof parts: the 47.3 m south bar (plant to 49.3 m), the 35.7 m east wing, the
 * 10.4 m north-east and west wings, the 5.2 m north range and the garden deck at 3.8 m between them.
 *
 * Fronts (noma-house-inventory.json), read from Gemeente Amsterdam panoramas recording_2025-09-29_14-53-32_02417 (east,
 * rectified), recording_2025-07-29_10-13-06_01102 / recording_2024-09-04_05-35-54_00218 (west) and
 * recording_2025-07-29_10-13-06_01551 (south):
 *  - a 6.5 m plinth of warm travertine with tall shop windows (2.0 m wide, 3.9 m pitch) set in deep reveals;
 *  - above it pale limestone with windows gathered in two-storey frames: a wide (2.1 m) and a narrow (0.7 m) window per
 *    4.25 m module, a dark transom at the floor line, the module mirrored from frame to frame so the narrow lights step;
 *  - one storey row over the plinth and one under the parapet;
 *  - the full-height glazed stair slot on the east front at the bar / wing junction;
 *  - the blank west end of the bar with narrow slits and deep two-storey loggias at its south corner.
 */
const PLINTH = 6.5, ROW1: [number, number] = [6.5, 10.4];
const FRAMES: [number, number][] = [[10.4, 18.6], [18.6, 26.8], [26.8, 35.0], [35.0, 43.2]];
const TOP_ROW: [number, number] = [43.2, 47.3];
const DEPTH = 0.35;

const rectRing = (x0: number, x1: number, z0: number, z1: number): PlanPoint[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const S_RING: PlanPoint[] = [[-22.2, 5.0], [37.78, 5.0], [37.73, 22.35], [-22.26, 22.17]];
const BLOCKS: Block[] = [
  {id: 'bar-plinth', ring: S_RING, base: 0, top: PLINTH, roof: false},
  {id: 'bar', ring: S_RING, base: PLINTH, top: 47.3},
  {id: 'plant', ring: rectRing(7.2, 29.0, 6.6, 19.2), base: 47.3, top: 49.3},
  {id: 'wing-plinth', ring: rectRing(20.4, 37.8, -17.5, 5.0), base: 0, top: PLINTH, roof: false},
  {id: 'wing', ring: rectRing(20.4, 37.8, -17.5, 5.0), base: PLINTH, top: 35.7},
  {id: 'ne', ring: [[20.4, -22.7], [37.82, -22.66], [37.8, -17.5], [20.4, -17.5]], base: 0, top: 10.4},
  {id: 'west', ring: [[-22.12, -22.78], [-10.3, -22.76], [-10.3, 5.0], [-22.2, 5.0]], base: 0, top: 10.4},
  {id: 'north', ring: [[-10.3, -22.76], [20.4, -22.7], [20.4, -10.6], [-10.3, -10.6]], base: 0, top: 5.2},
  {id: 'garden', ring: rectRing(-10.3, 20.4, -10.6, 5.0), base: 0, top: 3.8, roof: 'green'},
];

/** Two-light module: wide window, pier, narrow window, wider pier; `mirror` swaps the lights. Openings span [y0, y1]. */
function module2(L: number, y0: number, y1: number, mirror: boolean, skip: (t0: number, t1: number) => boolean): Op[] {
  const n = Math.max(1, Math.round((L - 1.0) / 4.25)), m = (L - 1.0) / n, k = m / 4.25, ops: Op[] = [];
  for (let i = 0; i < n; i++) {
    const s = 0.5 + i * m;
    const lights: [number, number][] = mirror ? [[0.5, 0.7], [1.65, 2.1]] : [[0.5, 2.1], [3.05, 0.7]];
    for (const [at, w] of lights) {
      const t0 = s + at * k, t1 = t0 + w * k;
      if (!skip(t0, t1)) ops.push({t0, t1, y0, y1, depth: DEPTH, back: 'glass', rev: 'dark'});
    }
  }
  return ops;
}
function plinthOps(L: number, skip: (t0: number, t1: number) => boolean): Op[] {
  const n = Math.max(1, Math.round((L - 1.2) / 3.9)), m = (L - 1.2) / n, ops: Op[] = [];
  for (let i = 0; i < n; i++) { const t0 = 0.6 + i * m + (m - 2.0) / 2; if (!skip(t0, t0 + 2.0)) ops.push({t0, t1: t0 + 2.0, y0: 0.15, y1: 5.9, depth: 0.3, back: 'glass', rev: 'dark'}); }
  return ops;
}
const facing = (f: Face) => (Math.abs(f.n[0]) > Math.abs(f.n[1]) ? (f.n[0] > 0 ? 'E' : 'W') : (f.n[1] > 0 ? 'S' : 'N'));
/** The east stair slot: z 5.3 .. 7.1 on the bar's east front. */
const SLOT_Z: [number, number] = [5.3, 7.1];

/** Dark transoms at the floor line inside the two-storey lights (in front of the glass, inside the reveal). */
function transoms(acc: Acc, f: Face, kept: Op[]) {
  for (const o of kept) if (o.y1 - o.y0 > 6 && o.y1 - o.y0 < 9 && o.depth === DEPTH) {
    const y = (o.y0 + o.y1) / 2;
    bar(acc, 'dark', f, o.t0, o.t1, y - 0.18, y + 0.18, -o.depth, -o.depth + 0.08);
  }
}
export function buildNomaHouse(_w: number, _d: number, b: BuildingTools) {
  const acc = new Acc(b);
  buildBlocks(b, acc, BLOCKS, (bl, f) => {
    const side = facing(f);
    // t on an east face runs from the south end (viewer's left) northwards: z = b.z - t
    const slotT = side === 'E' && bl.id.startsWith('bar') ? [f.b[1] - SLOT_Z[1], f.b[1] - SLOT_Z[0]] : null;
    const skip = (t0: number, t1: number) => !!slotT && t1 > slotT[0] - 0.4 && t0 < slotT[1] + 0.4;
    if (bl.id === 'plant') return {wall: 'dark', ops: []};
    if (bl.id.endsWith('plinth') || bl.id === 'north' || bl.id === 'garden') {
      if (bl.id === 'garden') return {wall: 'stone', ops: []};
      const ops = plinthOps(f.L, skip).map(o => ({...o, y1: Math.min(o.y1, bl.top - 0.6)}));
      if (slotT) ops.push({t0: slotT[0], t1: slotT[1], y0: 0.15, y1: bl.top, depth: DEPTH, back: 'glass', rev: 'dark'});
      return {wall: 'stone', ops};
    }
    if (bl.id === 'ne' || bl.id === 'west') {
      const ops = [...plinthOps(f.L, skip), ...module2(f.L, 7.0, 9.7, false, skip)];
      return {wall: 'stone', ops};
    }
    // bar and wing above the plinth
    if (side === 'W' && bl.id === 'bar') {
      // the blank west end: two slit columns, two-storey loggias at the south corner on the upper frames
      const ops: Op[] = [];
      for (const [y0, y1] of [ROW1, ...FRAMES, TOP_ROW]) for (const t of [5.2, 9.6]) ops.push({t0: t, t1: t + 0.45, y0: y0 + 0.4, y1: y1 - 0.4, depth: DEPTH, back: 'glass', rev: 'dark'});
      for (const [y0, y1] of FRAMES.slice(2)) ops.push({t0: 12.2, t1: 15.6, y0: y0 + 0.5, y1: y1 - 0.4, depth: 1.8, back: 'glass', rev: 'white'});
      return {wall: 'white', ops};
    }
    const ops: Op[] = [];
    const rows: [number, number, boolean][] = [[ROW1[0] + 0.45, ROW1[1] - 0.5, false], ...FRAMES.map(([y0, y1], i): [number, number, boolean] => [y0 + 0.5, y1 - 0.5, i % 2 === 0]), [TOP_ROW[0] + 0.5, TOP_ROW[1] - 1.1, true]];
    for (const [y0, y1, mirror] of rows) if (y1 <= bl.top - 0.4) {
      const row = module2(f.L, y0, y1, mirror, skip);
      ops.push(...row);
    }
    if (slotT) ops.push({t0: slotT[0], t1: slotT[1], y0: bl.base, y1: bl.top - 0.6, depth: DEPTH, back: 'glass', rev: 'dark'});
    return {wall: 'white', ops, extra: transoms};
  }, 'slate', 'white');
  acc.flush();
}
