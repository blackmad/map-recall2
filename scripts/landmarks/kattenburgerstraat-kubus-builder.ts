import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type P2} from './hand-block-kit';
import {front} from './canal-monument-row-kit';
import {quayRow, type RowSource} from './quay-row-kit';
import {hipBoxes, raiseBoxes, sides, type HipBox} from './hip-block-kit';
import source from './kattenburgerstraat-kubus-footprints.json';

/**
 * The dark brick cube of 2009 (no house number in the register) on the Kattenburg waterfront: twenty rows of low windows that run round the corners, each with a pale sill and
 * a pale right reveal, and on the south-west side a tall glazed stair hall. All four sides are measured on straightened municipal
 * panoramas; plan and height come from the national height scan. The brick stands before one glass wall as piers and bands, so nearly two
 * thousand windows cost a few hundred boxes.
 */
const C = {brick: 'brick', sill: 'stone', edge: 'sandstone', roof: 'concrete', dark: 'dark', grey: 'greyBrick', screen: 'green'} as const satisfies Record<string, Col>;
type V2 = [number, number];
const SIDE = 42.75, SET = 0.2, TOP = 18.2, ROWS = 20, PITCH = 0.872, FIRST = 0.32, OPEN = 0.42, PIER = 0.56, COLS = 24;

/** One side: glass, then bands and piers before it; `hole` leaves both out, `doors` are grey leaves in pale frames. */
function lattice(t: BuildingTools, F: FR, hole?: {s: V2; y: V2}, doors: V2[] = []) {
  const step = (F.len - 2.0) / (COLS - 1), top = FIRST + ROWS * PITCH;
  slab(t, F.f, F.len / 2, 0.1, F.len - 0.02, TOP - 0.3, 0.03, 'glass', 0);
  const spans = (free: boolean): V2[] => hole && free ? [[-SET + 0.01, hole.s[0]], [hole.s[1], F.len + SET - 0.01]] : [[-SET + 0.01, F.len + SET - 0.01]];
  longBand(t, F, -SET + 0.01, F.len + SET - 0.01, 0, FIRST, SET - 0.01, C.brick);
  for (let k = 0; k < ROWS; k++) {
    const y = FIRST + k * PITCH, last = k === ROWS - 1, y1 = last ? TOP - 0.22 : y + PITCH, free = !!hole && y + OPEN > hole.y[0] && y < hole.y[1];
    for (const [a, z] of spans(free)) { longBand(t, F, a, z, y + OPEN, y1, SET - 0.01, C.brick); longBand(t, F, a, z, y, y + 0.055, SET - 0.03, C.sill); }
  }
  for (let k = 0; k < COLS; k++) {
    const s = 1.0 + k * step, inside = hole && s > hole.s[0] - 0.1 && s < hole.s[1] + 0.1, y1 = inside ? hole.y[0] : top;
    slab(t, F.f, s, 0, PIER, y1, SET, C.brick, 0); slab(t, F.f, s - PIER / 2 - 0.03, FIRST, 0.06, y1 - FIRST, SET - 0.03, C.sill, 0);
  }
  longBand(t, F, -SET - 0.02, F.len + SET + 0.02, TOP - 0.22, TOP - 0.08, SET + 0.06, C.edge); longBand(t, F, -SET - 0.12, F.len + SET + 0.12, TOP - 0.08, TOP + 0.06, SET + 0.16, C.dark);
  for (const [a, z] of doors) { slab(t, F.f, (a + z) / 2, 0, z - a + 0.5, 3.45, SET + 0.06, C.edge, 0); slab(t, F.f, (a + z) / 2, 0.02, z - a, 3.2, SET + 0.09, C.grey, 0); }
  if (hole) {
    const [a, z] = hole.s, m = (a + z) / 2, w = z - a;
    for (const y of [hole.y[0], 10.3, 13.7, hole.y[1] - 0.3]) slab(t, F.f, m, y, w, 0.3, SET, C.edge, 0);
    for (const s of [a + 0.12, z - 0.12]) slab(t, F.f, s, hole.y[0], 0.24, hole.y[1] - hole.y[0], SET + 0.02, C.screen, 0);
    for (let k = 1; k < 8; k++) slab(t, F.f, a + k * w / 8, hole.y[0], 0.09, hole.y[1] - hole.y[0], 0.13, C.screen, 0);
    for (let y = hole.y[0] + 0.75; y < hole.y[1] - 0.5; y += 0.55) slab(t, F.f, m, y, w, 0.07, 0.11, C.screen, 0);
  }
}

export function buildKattenburgKubus(b: BuildingTools) {
  const raw = source as unknown as RowSource & {corners: Record<'a' | 'c', P2>}, {P} = quayRow({...raw, nativeRings: []}, raw.corners.a, raw.corners.c);
  const box: HipBox = {s: [SET, SIDE - SET], d: [-SET, -SIDE + SET], levels: [{y: TOP - 0.05, in: [0, 0, 0, 0]}]}, [road, quay, yard, south] = sides(P, box);
  raiseBoxes(b, raw, hipBoxes(P, [box]), [
    front('kat7a', road, [[99, C.dark]], [], (t, F) => lattice(t, F)), front('kat7b', quay, [[99, C.dark]], [], (t, F) => lattice(t, F)),
    front('kat7c', yard, [[99, C.dark]], [], (t, F) => lattice(t, F, undefined, [[5.6, 7.0], [10.9, 13.8], [18.2, 21.4]])),
    front('kat7d', south, [[99, C.dark]], [], (t, F) => lattice(t, F, {s: [21.1, 35.0], y: [6.9, 17.6]})),
  ], {wall: C.dark, roof: C.roof, ledge: C.edge, frame: C.sill}, () => true);
}
