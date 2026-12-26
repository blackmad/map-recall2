import type {BuildingTools} from './cultural-builders';
import {facePanel, poly, slab} from './nearbar-kit';
import {addPolys, type Col, type FR} from './modern-front-kit';
import {longBand, type Front, type P2, type Win} from './hand-block-kit';
import {front} from './canal-monument-row-kit';
import {at, quayRow, type RowSource} from './quay-row-kit';
import {hipBoxes, raiseBoxes, sides, type HipBox} from './hip-block-kit';
import source from './leidseplein-19-21-footprints.json';

/**
 * The café block of 2024 between the Leidseplein and the Kleine-Gartmanplantsoen: pale walls behind a skin of clear glass triangles on
 * steel nodes, a folded glass canopy and an open café floor between white piers. The national height scan still holds the low building that
 * stood here, so plan comes from the register and every height from the municipal panoramas of 2024 and 2025. The rear has no photo.
 */
const C = {skin: 'stone', white: 'white', line: 'greyBrick', node: 'concrete', attic: 'blue', dark: 'dark', frame: 'bronze', roof: 'slate'} as const satisfies Record<string, Col>;
type V2 = [number, number];
const EAVES = 18.5, TOP = 21.2, LOW = 15.3, SPLIT = 23.6, LEAN = 1.15, OUT = 0.34, STEP = 1.24;
const FLOORS: V2[] = [[8.62, 10.95], [11.7, 13.95], [14.65, 16.95]], FIRST: V2 = [4.45, 7.35];

/** The skin's joints between `s0` and `s1`: uprights and two slanting families, thin steel lines before the wall, leaning in with the roof above the eaves. */
function skin(t: BuildingTools, F: FR, [s0, s1]: V2, top: number) {
  const y0 = 3.95, w = 0.028, o = (y: number) => (y <= EAVES ? OUT : OUT - (y - EAVES) * LEAN / (TOP - EAVES)), hi = Math.min(top, EAVES);
  const quads: {pts: [number, number, number][]}[] = [], side = (y: number): V2 => { const k = y > EAVES ? (y - EAVES) * LEAN / (TOP - EAVES) : 0; return [s0 + k, s1 - k]; };
  const strip = (a: V2, z: V2) => { const l = Math.hypot(z[0] - a[0], z[1] - a[1]); if (l < 0.1) return; const n: V2 = [-(z[1] - a[1]) / l * w, (z[0] - a[0]) / l * w]; quads.push({pts: [[a[0] - n[0] / 2, a[1] - n[1] / 2, o(a[1])], [z[0] - n[0] / 2, z[1] - n[1] / 2, o(z[1])], [z[0] + n[0] / 2, z[1] + n[1] / 2, o(z[1])], [a[0] + n[0] / 2, a[1] + n[1] / 2, o(a[1])]]}); };
  for (const [lo, up] of top > EAVES ? [[y0, hi], [hi, top]] as V2[] : [[y0, hi]] as V2[]) {
    const [l, r] = side(up);
    for (let s = s0 + 0.35; s < s1; s += STEP) if (s > l && s < r) strip([s, lo], [s, up]);
    // both slanting families: y = c + g * 0.5 * (s - s0 - 0.35), cut to the field
    for (const g of [1, -1]) for (let c = y0 + STEP * (0.4 - Math.ceil(0.5 * (s1 - s0) / STEP + 4)); c < up + 0.5 * (s1 - s0) + STEP; c += STEP) {
      const ys = (s: number) => c + g * 0.5 * (s - s0 - 0.35), hits = [l, r].map((s): V2 => [s, ys(s)]).filter(p => p[1] >= lo && p[1] <= up);
      for (const y of [lo, up]) { const s = s0 + 0.35 + (y - c) * 2 / g; if (s > l && s < r) hits.push([s, y]); }
      if (hits.length >= 2) { hits.sort((a, b) => a[0] - b[0]); strip(hits[0], hits[hits.length - 1]); }
    }
  }
  addPolys(t, F.f, quads, C.line);
  for (let i = 0, s = s0 + 0.35; s < s1; i++, s += STEP) for (let y = y0 + 0.4 * STEP + (i % 2) * STEP / 2; y < hi; y += STEP) facePanel(t, F.f, s, y, 0.11, 0.1, C.node, OUT + 0.02);
}
/** The folded canopy: a white board with a row of glass pyramids hanging from it. */
function canopy(t: BuildingTools, F: FR, [s0, s1]: V2) {
  const n = Math.max(2, Math.round((s1 - s0) / 1.25)), p = (s1 - s0) / n;
  slab(t, F.f, (s0 + s1) / 2, 3.72, s1 - s0, 0.16, 1.25, C.white, 0);
  for (let k = 0; k < n; k++) { const m = s0 + (k + 0.5) * p; poly(t, F.f, m, 3.3, [[-p * 0.32, 0], [p * 0.32, 0], [p * 0.06, 0.42], [-p * 0.06, 0.42]], 0.05, C.node, 1.05); poly(t, F.f, m, 3.3, [[-p / 2, 0], [-p * 0.32, 0], [-p * 0.06, 0.42], [-p / 2, 0.42]], 0.05, C.skin, 0.95); }
}
const pane = (s: number, w: number, y: V2): Win => at(s, w, y, {depth: 0.14, edge: 0.06, bar: 0.05, cols: w > 2 ? 2 : 1, rows: 1, frame: C.frame, colsAt: w < 2 && w > 1.3 ? [w * 0.62] : undefined, sill: false});
/** The café floor: glass between white piers that lean out to the top. */
const cafe = (s0: number, s1: number): Win => at((s0 + s1) / 2, s1 - s0, [0.08, 3.28], {depth: 0.7, edge: 0.07, bar: 0.06, cols: Math.max(1, Math.round((s1 - s0) / 1.25)), rows: 1, bars: [2.55], frame: C.frame, shopGlass: true, sill: false});
function street(tag: string, L: ReturnType<typeof sides>[number], cols: number[], first: number, piers: number[], floors: V2[], top: number, ends: V2, attic: boolean, narrow = 1.72): Front {
  const edge = [0, ...piers.flatMap(p => [p - 0.22, p + 0.22]), L.L], bays: V2[] = []; for (let k = 0; k < edge.length; k += 2) if (edge[k + 1] - edge[k] > 0.8) bays.push([edge[k] + 0.04, edge[k + 1] - 0.04]);
  return front(tag, L, [[99, C.skin]], [...cols.flatMap(s => [pane(s, first, FIRST), ...floors.map(y => pane(s, narrow, y))]), ...bays.map(v => cafe(...v))], (t, F) => {
    for (const p of piers) poly(t, F.f, p, 0, [[-0.18, 0], [0.18, 0], [0.24, 3.3], [-0.24, 3.3]], 0.12, C.white, 0);
    for (const y of [4.32, 8.38, 11.42, 14.45, 17.9]) if (y < top) longBand(t, F, Math.max(0, ends[0]), Math.min(F.len, ends[1]), y, y + 0.09, OUT - 0.02, C.node);
    canopy(t, F, [-ends[0] * 0, F.len]); skin(t, F, ends, top);
    if (attic) for (const s of cols) { slab(t, F.f, s, EAVES + 0.25, 1.62, 1.95, 0.75, C.skin, -0.8); slab(t, F.f, s, EAVES + 0.33, 1.46, 1.79, 0.04, C.attic, -0.05); }
  });
}

export function buildLeidseplein1921(b: BuildingTools) {
  const raw = source as unknown as RowSource & {corners: Record<'a' | 'c', P2>}, {P} = quayRow({...raw, nativeRings: []}, raw.corners.a, raw.corners.c);
  const main: HipBox = {s: [0.4, SPLIT], d: [0, -12.05], levels: [{y: EAVES, in: [0, 0, 0, 0]}, {y: TOP, in: [LEAN, LEAN, LEAN, LEAN]}]};
  const low: HipBox = {s: [SPLIT + 0.02, 30.12], d: [0, -18.6], levels: [{y: LOW, in: [0, 0, 0, 0]}]}, back: HipBox = {s: [20.4, SPLIT], d: [-12.07, -18.6], levels: [{y: LOW, in: [0, 0, 0, 0]}]};
  const M = sides(P, main), Q = sides(P, low);
  raiseBoxes(b, raw, hipBoxes(P, [main, low, back]), [
    street('lpgv', M[0], [3.5, 7.6, 11.9, 16.05], 2.9, [1.5, 5.6, 9.8, 14.0, 18.2, 22.4], FLOORS, TOP, [0, M[0].L], true),
    street('lpgl', Q[0], [0.6, 3.9], 1.7, [5.1], [[8.62, 10.9], [11.6, 13.2]], LOW, [0, Q[0].L], false, 1.16),
    street('lpgz', M[3], [3.5, 6.35, 9.3], 2.0, [0.25, 3.9, 8.1], FLOORS, TOP, [0, M[3].L], true, 1.6),
  ], {wall: C.skin, roof: C.roof, ledge: C.skin, frame: C.frame}, w => w.len < 1.5);
}
