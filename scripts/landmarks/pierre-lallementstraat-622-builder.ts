import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type P2} from './hand-block-kit';
import {front, line} from './canal-monument-row-kit';
import {quayRow, type RowSource} from './quay-row-kit';
import {joinShells, prisms, raiseBoxes} from './hip-block-kit';
import {founded} from './plain-front-kit';
import source from './pierre-lallementstraat-622-footprints.json';

/**
 * Pierre Lallementstraat 622-880 (2014): a three-sided tower of dark concrete, twenty storeys of low windows, one in six cut to a triangle,
 * with a two-storey wedge along the Gooiseweg. All sides are measured on straightened municipal panoramas; the plan comes from the national
 * height scan. Which windows are triangles is copied for the lower storeys only: higher up they follow the same share, not the exact place.
 * As on the Kattenburg cube the wall stands before one glass wall as piers and bands.
 */
const C = {wall: 'concrete', edge: 'greyBrick', dark: 'dark', roof: 'slate'} as const satisfies Record<string, Col>;
type V2 = [number, number];
const SET = 0.24, PITCH = 2.93, FIRST = 1.9, OPEN = 1.65, WIDE = 2.4, STEP = 3.3, TOP = 61, LOW = 7.35;

/** One side from storey `from` up to `rows`: glass, then bands, piers and the slanted fills before it. */
function lattice(t: BuildingTools, F: FR, from: number, rows: number, top: number, seed: number, over: V2 = [SET, SET]) {
  const n = Math.max(1, Math.round((F.len - 1.8) / STEP)), step = (F.len - 1.8) / n, pier = step - WIDE, foot = from ? FIRST + from * PITCH - (PITCH - OPEN) : 0, a = -over[0] + 0.01, z = F.len + over[1] - 0.01;
  slab(t, F.f, F.len / 2, foot + 0.05, F.len - 0.02, top - foot - 0.4, 0.03, 'glass', 0);
  longBand(t, F, a, z, foot, FIRST + from * PITCH, SET - 0.01, C.wall);
  for (let k = from; k < rows; k++) { const y = FIRST + k * PITCH + OPEN; longBand(t, F, a, z, y, k === rows - 1 ? top - 0.12 : y + PITCH - OPEN, SET - 0.01, C.wall); longBand(t, F, a, z, y + 0.5, y + 0.56, SET + 0.01, C.edge); }
  for (let k = 0; k <= n; k++) { const s = 0.9 + k * step, end = k === 0 ? [a, s + pier / 2] : k === n ? [s - pier / 2, z] : [s - pier / 2, s + pier / 2]; slab(t, F.f, (end[0] + end[1]) / 2, foot, end[1] - end[0], top - foot - 0.13, SET, C.wall, 0); }
  longBand(t, F, -over[0] - 0.02, F.len + over[1] + 0.02, top - 0.12, top + 0.06, SET + 0.03, C.edge);
  for (let k = from; k < rows; k++) for (let c = 0; c < n; c++) {
    const y = FIRST + k * PITCH, s = 0.9 + (c + 0.5) * step, h = Math.abs(Math.sin((k * 7.13 + c * 3.71 + seed) * 12.9898) * 43758.5453) % 1;
    const x = WIDE / 2 + 0.02, fills: V2[][] = [[[-x, 0], [-x, OPEN], [x, OPEN]], [[x, 0], [x, OPEN], [-x, OPEN]]];
    if (c === 3 || c === 6) { slab(t, F.f, s, y + OPEN - 0.62, WIDE, 0.62, 0.08, C.dark, 0.03); slab(t, F.f, s, y + OPEN - 0.68, WIDE, 0.07, 0.12, C.edge, 0.03); }
    else if (h < 0.19) poly(t, F.f, s, y, h < 0.095 ? fills[0].slice().reverse() : fills[1], SET - 0.03, C.wall, 0);
  }
}

export function buildPierreLallementstraat622(tools: BuildingTools) {
  // the ground falls away round the building: walls run on under the street line
  const b = founded(tools, 1.2);
  const raw = source as unknown as RowSource & {corners: Record<'a' | 'c', P2>}, {P} = quayRow({...raw, nativeRings: []}, raw.corners.a, raw.corners.c);
  const pull = (ring: V2[], by: number): P2[] => { const m: V2 = [ring.reduce((v, p) => v + p[0], 0) / 3, ring.reduce((v, p) => v + p[1], 0) / 3]; return ring.map(p => { const l = Math.hypot(p[0] - m[0], p[1] - m[1]); return P(m[0] + (p[0] - m[0]) * (1 - by / l), m[1] + (p[1] - m[1]) * (1 - by / l)); }); };
  const A: V2 = [0, 0], B: V2 = [34.8, 0], D: V2 = [17.45, -30.05], E: V2 = [44.71, -77.07], tower = pull([A, B, D], 2 * SET), [a, c, d] = tower;
  const wedge = [c, P(E[0] - 0.25, E[1] + 0.6), d] as P2[], [, e] = wedge, dark = (tag: string, L: ReturnType<typeof line>, from: number, rows: number, top: number, seed: number, over?: V2) => front(tag, L, [[99, C.dark]], [], (t, F) => lattice(t, F, from, rows, top, seed, over));
  raiseBoxes(b, raw, joinShells(prisms([{ring: tower, y: TOP - 0.05}]), prisms([{ring: wedge, y: LOW - 0.05}])), [
    dark('pla0', line(a, c), 0, 20, TOP, 1, [0.4, 0.4]), dark('pla1', line(c, d), 2, 20, TOP, 5, [0.4, 0.4]), dark('pla2', line(d, a), 0, 20, TOP, 9, [0, 0.4]),
    dark('plw1', line(c, e), 0, 2, LOW, 13, [0, 0.5]), dark('plw2', line(e, d), 0, 2, LOW, 17, [0.5, 0]),
  ], {wall: C.dark, roof: C.roof, ledge: C.edge, frame: C.edge}, () => true);
}
