import type {BuildingTools} from './cultural-builders';
import {archSlab, disc, poly, slab} from './nearbar-kit';
import {addPolys, type Col, type FR} from './modern-front-kit';
import {longBand, type P2, type Win} from './hand-block-kit';
import {front, line, windowKinds} from './canal-monument-row-kit';
import {archBand, at, quayRow, type RowSource} from './quay-row-kit';
import {hipBoxes, lump, raiseBoxes, sides, type HipBox} from './hip-block-kit';
import source from './rijksmuseum-philipsvleugel-footprints.json';

/**
 * The Philips wing of the Rijksmuseum (P.J.H. Cuypers, 1898), the low brown brick pavilions along the museum garden: striped piers, white
 * ground-floor windows with green shutters under diamond-patterned arches, garlands, slate hips with long green skylights and pinnacles.
 * Fronts are measured on straightened municipal panoramas of 2021 and 2022; roofs and courts come from the national height scan.
 */
const C = {brick: 'brick', stone: 'stone', tile: 'ochre', slate: 'slate', light: 'blue', shutter: 'green', frame: 'frame', dark: 'dark', bronze: 'bronze'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark);
type V2 = [number, number];
const EAVES = 9.6, TOP = 13.95, IN = 2.5, GROUND: V2 = [0.75, 3.35];

const big = (s: number, y: V2 = GROUND): Win => at(s, 2.15, y, {...SASH(2, 2), bars: [(y[1] - y[0]) * 0.62], edge: 0.12, bar: 0.1});
/** One white window with its folded shutters and the arch of diamond tiles over it. */
function windowBay(t: BuildingTools, F: FR, s: number, y: V2 = GROUND) {
  archSlab(t, F.f, s, y[1] + 0.02, 2.25, 0.98, 0.05, C.tile, 0); archBand(t, F, s, y[1] + 0.05, 2.75, 1.0, C.brick, 0.24, 0.12); slab(t, F.f, s, y[0] - 0.14, 2.45, 0.14, 0.16, C.stone, 0);
  for (let r = 0; r < 4; r++) { const half = 1.0 * Math.sqrt(1 - ((r + 0.6) / 4.6) ** 2), n = Math.max(1, Math.round(half / 0.21)); for (let k = -n + (r % 2); k <= n; k += 2) poly(t, F.f, s + k * 0.19, y[1] + 0.12 + r * 0.2, [[0, -0.09], [0.09, 0], [0, 0.09], [-0.09, 0]], 0.03, C.brick, 0.05); }
  for (const g of [-1, 1]) { slab(t, F.f, s + g * 1.52, y[0], 0.78, 1.05, 0.07, C.shutter, 0); slab(t, F.f, s + g * 1.52, y[0] + 0.12, 0.54, 0.8, 0.03, C.shutter, 0.07); }
}
/** A brick pier with a white stone every other course and, where there is one, a bronze head. */
function pier(t: BuildingTools, F: FR, s: number, w = 0.7, head = false) { slab(t, F.f, s, 0, w, 8.55, 0.16, C.brick, 0); for (let y = 0.55; y < 8.2; y += 0.82) slab(t, F.f, s, y, w + 0.02, 0.24, 0.19, C.stone, 0); if (head) { slab(t, F.f, s, 7.95, w + 0.2, 0.55, 0.3, C.bronze, 0); for (const g of [-1, 1]) disc(t, F.f, s + g * 0.36, 8.02, 0.17, 0.32, C.bronze, 0); } }
/** Stone foot, stone string, bracketed gutter. */
function lines(t: BuildingTools, F: FR, top = EAVES) {
  longBand(t, F, 0, F.len, 0, 0.45, 0.1, C.stone); longBand(t, F, 0, F.len, top - 1.12, top - 0.94, 0.1, C.stone); longBand(t, F, 0, F.len, top - 0.2, top + 0.02, 0.45, C.stone); const n = Math.round(F.len / 0.75);
  for (let k = 0; k <= n; k++) slab(t, F.f, 0.1 + k * (F.len - 0.2) / n, top - 0.42, 0.14, 0.24, 0.34, C.stone, 0);
}
function garland(t: BuildingTools, F: FR, s: number, y: number) { for (const [x, dy, r] of [[-0.72, 0.1, 0.13], [-0.5, -0.05, 0.13], [-0.25, -0.14, 0.15], [0, -0.17, 0.17], [0.25, -0.14, 0.15], [0.5, -0.05, 0.13], [0.72, 0.1, 0.13]]) lump(t, F, s + x, y + dy, r, r, 0.13, C.bronze, 0); for (const g of [-1, 1]) slab(t, F.f, s + g * 0.76, y - 0.32, 0.12, 0.4, 0.08, C.bronze, 0); }
function shield(t: BuildingTools, F: FR, s: number, y: number, k = 1) { lump(t, F, s, y, 0.5 * k, 0.72 * k, 0.08, C.bronze, 0); lump(t, F, s, y, 0.33 * k, 0.5 * k, 0.08, C.stone, 0.08); slab(t, F.f, s, y + 0.62 * k, 0.8 * k, 0.12, 0.16, C.stone, 0); }
/** A long skylight lying on the slope over a front, with its white rim and bars. */
function skylight(t: BuildingTools, F: FR, s0: number, s1: number, y0: number, y1: number, eaves = EAVES, run = IN / (TOP - EAVES)) {
  const o = (y: number, d: number) => -(y - eaves) * run + d, q = (a: number, b: number, c: number, e: number, d: number): {pts: [number, number, number][]} => ({pts: [[a, c, o(c, d)], [b, c, o(c, d)], [b, e, o(e, d)], [a, e, o(e, d)]]});
  addPolys(t, F.f, [q(s0, s1, y0, y1, 0.04)], C.light); const n = Math.round((s1 - s0) / 0.72), bars = Array.from({length: n + 1}, (_, k) => { const s = s0 + k * (s1 - s0) / n, w = k % n ? 0.03 : 0.07; return q(s - w, s + w, y0 - 0.06, y1 + 0.06, 0.08); });
  addPolys(t, F.f, [...bars, q(s0 - 0.07, s1 + 0.07, y0 - 0.12, y0 + 0.04, 0.09), q(s0 - 0.07, s1 + 0.07, y1 - 0.04, y1 + 0.12, 0.09), q(s0, s1, (y0 + y1) / 2 - 0.03, (y0 + y1) / 2 + 0.03, 0.07)], C.stone);
}
function pinnacle(t: BuildingTools, F: FR, s: number, back = IN, y = TOP) { slab(t, F.f, s, y - 0.3, 0.34, 0.75, 0.34, C.stone, -back - 0.17); slab(t, F.f, s, y + 0.45, 0.46, 0.12, 0.46, C.stone, -back - 0.23); poly(t, F.f, s, y + 0.57, [[-0.13, 0], [0.13, 0], [0.03, 0.85], [-0.03, 0.85]], 0.12, C.stone, -back - 0.06); slab(t, F.f, s, y + 0.95, 0.34, 0.09, 0.09, C.stone, -back - 0.045); }

export function buildRijksmuseumPhilipsvleugel(b: BuildingTools) {
  const raw = source as unknown as RowSource & {corners: Record<'a' | 'c', P2>}, {P} = quayRow({...raw, nativeRings: []}, raw.corners.a, raw.corners.c);
  const hip = (inn: [number, number, number, number], eaves = EAVES, top = TOP): HipBox['levels'] => [{y: eaves, in: [0, 0, 0, 0]}, {y: top, in: inn}];
  const boxes: HipBox[] = [
    {s: [0, 23.3], d: [0, -9.1], levels: hip([IN, 2.2, 0.01, IN])}, {s: [23.32, 45.9], d: [0, -17.3], levels: hip([IN, IN, 0.01, 2.2])}, {s: [5, 23.3], d: [-9.12, -19.5], levels: hip([0.01, 0.01, 1.8, IN])},
    {s: [8.1, 17], d: [-19.52, -26.9], levels: hip([0.01, 1.6, 2.2, 1.9], 8.9, 12.6)}, {s: [17.02, 27.3], d: [-19.52, -25.2], levels: hip([0.01, 0.01, 1.6, 0.01])}, {s: [27.32, 44.7], d: [-17.32, -26.4], levels: hip([0.01, 1.4, 1.4, 0.01])},
  ];
  const [A, B2, D, E] = boxes.map(v => sides(P, v)), x = 23.32, winA = [10.2, 15.4, 20.7], winB = [26.4, 32.3, 38.2, 42.95].map(s => s - x);
  raiseBoxes(b, raw, hipBoxes(P, boxes), [
    front('pva', A[0], [[99, C.brick]], winA.map(s => big(s)), (t, F) => {
      lines(t, F); pier(t, F, 0.4, 0.75); for (const s of [7.85, 12.9, 18.05]) pier(t, F, s, 0.7, true); pier(t, F, F.len - 0.4, 0.7); for (const s of winA) windowBay(t, F, s);
      // the blind first bay with its carved memorial
      shield(t, F, 4.1, 6.75, 1.25); slab(t, F.f, 4.1, 3.4, 1.3, 1.9, 0.12, C.stone, 0); archBand(t, F, 4.1, 5.3, 1.7, 0.4, C.bronze, 0.16, 0.16); for (const g of [-1, 1]) { slab(t, F.f, 4.1 + g * 0.85, 2.9, 0.2, 2.5, 0.2, C.bronze, 0); lump(t, F, 4.1 + g * 2.0, 4.9, 0.17, 0.3, 0.14, C.bronze, 0); } slab(t, F.f, 4.1, 2.6, 2.1, 0.24, 0.26, C.stone, 0);
      skylight(t, F, 3.5, 11.2, 10.25, 13.6); skylight(t, F, 14.3, 20.4, 10.25, 13.6); for (const s of [2.7, 20.95]) pinnacle(t, F, s);
    }),
    front('pvb', B2[0], [[99, C.brick]], winB.map(s => big(s)), (t, F) => {
      lines(t, F); pier(t, F, 0.42, 0.75); for (const s of [29.4, 35, 40.45]) pier(t, F, s - x); pier(t, F, F.len - 0.4, 0.75); for (const s of winB) windowBay(t, F, s);
      for (const s of [25.3, 27.8, 31.0, 33.5, 36.5, 38.7, 41.9, 44.2]) garland(t, F, s - x, 7.35); for (const s of [26.5, 32.3, 38.2, 43]) slab(t, F.f, s - x, 4.95, 1.0, 0.42, 0.06, C.stone, 0);
      skylight(t, F, 26.7 - x, 34 - x, 10.25, 13.6); skylight(t, F, 37.3 - x, 42.6 - x, 10.25, 13.6); for (const s of [2.4, F.len - 2.7]) pinnacle(t, F, s);
    }),
    front('pvl', A[3], [[99, C.brick]], [big(2.95), big(6.95)], (t, F) => { lines(t, F); pier(t, F, 0.35, 0.65); pier(t, F, F.len - 0.35, 0.65); for (const s of [2.95, 6.95]) windowBay(t, F, s); skylight(t, F, 3.3, 5.8, 10.4, 13.5); }),
    front('pvc', D[3], [[99, C.brick]], [big(3.2), big(8.2)], (t, F) => { lines(t, F); for (const s of [0.35, 5.7, F.len - 0.35]) pier(t, F, s, 0.55); for (const s of [3.2, 8.2]) { windowBay(t, F, s); lump(t, F, s, 7.6, 0.42, 0.55, 0.1, C.stone, 0); lump(t, F, s, 7.6, 0.27, 0.38, 0.05, C.bronze, 0.1); } skylight(t, F, 3.6, 7.2, 10.4, 13.5); for (const s of [2.9, F.len - 2.4]) pinnacle(t, F, s); }),
    front('pvd', E[3], [[99, C.brick]], [at(2.7, 1.6, [4.85, 8.2], SASH(5, 7)), at(2.7, 0.95, [0.75, 2.6], {...SASH(1, 2), back: C.dark}), at(1.3, 0.7, [1.3, 2.3], SASH(1, 1)), at(4.1, 0.7, [1.3, 2.3], SASH(1, 1))], (t, F) => {
      lines(t, F, 8.9); for (const g of [-1, 1]) { slab(t, F.f, 2.7 + g * 0.98, 4.6, 0.34, 3.7, 0.14, C.stone, 0); slab(t, F.f, 2.7 + g * 1.05, 8.0, 0.4, 0.45, 0.2, C.stone, 0); } archBand(t, F, 2.7, 8.24, 2.3, 0.35, C.stone, 0.3, 0.2); slab(t, F.f, 2.7, 4.35, 2.2, 0.4, 0.2, C.stone, 0); lump(t, F, 2.7, 4.2, 0.4, 0.25, 0.16, C.stone, 0);
    }),
    front('pve', E[2], [[99, C.brick]], [at(5.9, 0.95, [0.45, 2.5], SASH(2, 4))], (t, F) => { lines(t, F, 8.9); archBand(t, F, 5.9, 2.55, 1.2, 0.3, C.stone, 0.2, 0.1); for (const s of [2.4, 6.4]) lump(t, F, s, 7.2, 0.5, 0.4, 0.12, C.stone, 0); }),
  ], {wall: C.brick, roof: C.slate, ledge: C.stone, frame: C.frame}, () => true);
  // the short return beside the Hobbemastraat: plain brick with one carved panel
  const G = line(P(5, -9.1), P(0, -9.1)), F: FR = {f: {origin: G.A, tangent: G.U, n: G.N}, len: G.L};
  lines(b, F); for (const [x, y, r] of [[1.4, 5.0, 0.3], [1.9, 5.15, 0.34], [2.5, 5.2, 0.4], [3.1, 5.1, 0.34], [3.6, 4.95, 0.3]]) lump(b, F, x, y, r, r * 1.2, 0.18, C.bronze, 0); slab(b, F.f, 2.5, 4.5, 2.7, 0.14, 0.2, C.bronze, 0);
}
