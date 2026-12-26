import type {BuildingTools} from './cultural-builders';
import {addPolys, band, face, flushFaces, opening, pipe, planFrame, resetFaces, sub, wall, type Col, type Face, type FR, type P2} from './modern-front-kit';
import {facePanel, ledgeStrip, slab} from './nearbar-kit';
import {faceRetailBay} from './hand-block-kit';
import {box} from './old-row-kit';
import {storeSign, type Decal} from './store-sign-kit';

/**
 * Mercatorplein 10: BAG pand 0363100012085815, 1927, one pand of H.P. Berlage's housing round the Mercatorplein. It reaches from the square, where
 * Dirk van den Broek sits behind concrete arches and under a white canopy, to the Jan Evertsenstraat with its glass block band, its shops and the
 * gate for walkers, and holds the long red wall of the car-free street behind.
 *
 * Plan frame (u, v): metres from the south-east corner of the long red wall, u north along it, v west into the block. y = 0 is the pavement (0.38 m
 * NAP). Every street wall was laid flat on the BAG outline from Gemeente Amsterdam panoramas (CC BY 4.0): 26 September 2025, 6 December 2024 and, in
 * the car-free streets and under the arches, June 2022. Heights hang from the roofs of 3DBAG LoD2.2 (CC BY 4.0).
 * INFERRED: the walls round the yards, the upper floors over the canopy behind their balconies, the back of the arcade north of the entrance.
 */
const {fr, capUp, capDown} = planFrame([14.938, 43.849], [-0.26352, -0.96465], [-0.96465, 0.26352]);
const RED: Col = 'brick', BROWN: Col = 'greyBrick', BUFF: Col = 'ochre', WHITE: Col = 'stone', FRAME: Col = 'frame', IRON: Col = 'slate', WOOD: Col = 'copper', BLOCKS: Col = 'bronze', DOOR: Col = 'blue', CONC: Col = 'sandstone', ROOF: Col = 'concrete', SIGN = '#c8242f';
type Span = [number, number];
const mid = ([p, q]: Span) => (p + q) / 2, pane = {depth: 0.12, edge: 0.08, frame: FRAME, bar: 0.07}, FLOORS = [5.15, 8.1, 11.05];

// The masses: a ring in (u, v), counter-clockwise, and a height. A wall stands where a mass ends, from the ground or from the lower roof beside it.
/** A bay that stands `o` before a wall: sides, top and foot, and the face its windows are cut into. */
function bayBox(b: BuildingTools, F: FR, t0: number, t1: number, o: number, y0: number, y1: number, c: Col): Face {
  type Q = [number, number, number][]; const side = (t: number): Q => [[t, y0, 0], [t, y0, o], [t, y1, o], [t, y1, 0]], flat = (y: number): Q => [[t0, y, 0], [t0, y, o], [t1, y, o], [t1, y, 0]];
  addPolys(b, F.f, [side(t0), side(t1).reverse(), flat(y1), flat(y0).reverse()].map(pts => ({pts})), c); return face(sub(F, t0, t1 - t0, o), y0, y1, c);
}
type Mass = {ring: P2[]; h: number; c: Col; roof?: Col};
const MASSES: Mass[] = [
  {h: 13.1, c: RED, ring: [[0, 0], [60, 0], [60, 10.05], [0, 10.05]]},
  {h: 16, c: BROWN, ring: [[60, 0], [74.53, 0], [74.53, 10.05], [60, 10.05]]},
  {h: 16.7, c: BROWN, ring: [[74.53, -4.52], [75.36, -4.52], [75.36, -10.12], [74.46, -10.12], [74.46, -16.68], [75.96, -16.68], [75.96, -23.03], [83.44, -23.03], [83.44, -10.12], [82.67, -10.12], [82.67, -4.53], [83.44, -4.53], [83.44, 14.23], [69.02, 14.23], [69.02, 10.05], [74.53, 10.05], [74.53, 0]]},
  {h: 13.9, c: BROWN, ring: [[70.5, -21.81], [69.73, -21.81], [69.73, -23.03], [75.96, -23.03], [75.96, -16.68], [73.12, -16.68], [72.92, -15.42], [70.5, -15.42]]},
  {h: 12.4, c: BROWN, ring: [[54.88, -20.22], [61.1, -20.22], [61.1, -21.9], [67.66, -21.9], [67.66, -19.9], [70.5, -19.9], [70.5, -14.87], [54.88, -14.87]]},
  {h: 15.3, c: BROWN, ring: [[43.4, -33.06], [53.4, -33.06], [53.4, -27.15], [54.88, -27.15], [54.88, -14.87], [46.6, -14.87], [46.6, -18.1], [43.4, -18.1]]},
  {h: 10.9, c: BROWN, ring: [[43.4, -18.1], [46.6, -18.1], [46.6, -14.87], [43.4, -14.87]]},
  {h: 13, c: BUFF, ring: [[-11.58, 6.5], [-4.73, 6.5], [-4.73, 8.77], [-3.42, 10.05], [-1.5, 10.05], [-1.5, 21.15], [-11.58, 21.15]]},
  {h: 13.65, c: RED, ring: [[-2.33, 30], [9.5, 30], [9.5, 43.6], [-3.05, 43.6], [-3.05, 33.77], [-2.33, 32.79]]},
  {h: 16.3, c: BROWN, ring: [[9.5, 34.8], [20.97, 34.8], [20.97, 41.3], [9.5, 41.3]]},
  {h: 13.65, c: BROWN, ring: [[9.5, 27.2], [20.97, 27.2], [20.97, 34.8], [9.5, 34.8]]},
  {h: 4.3, c: BROWN, ring: [[-1.5, 10.05], [24, 10.05], [24, 18.27], [44.96, 18.27], [44.96, 27.5], [32.96, 27.5], [32.96, 26.47], [20.97, 26.47], [20.97, 27.2], [9.5, 27.2], [9.5, 30], [-1.5, 30]]},
  {h: 13.7, c: BROWN, ring: [[32.96, 27.5], [44.96, 27.5], [44.96, 28.68], [41.85, 28.68], [41.85, 30.18], [36.07, 30.18], [36.07, 28.68], [32.96, 28.68]]},
];
const inside = (ring: P2[], u: number, v: number) => ring.reduce((c, [a, b], i) => { const [p, q] = ring[(i + ring.length - 1) % ring.length]; return b > v !== q > v && u < (p - a) * (v - b) / (q - b) + a ? !c : c; }, false);
/** Walls drawn by hand below: the streets, and the arcade on the square. */
const byHand = (u0: number, v0: number, u1: number, v1: number) => Math.abs(u0 - 75.36) < 0.01 && Math.abs(u1 - 75.36) < 0.01 || Math.max(Math.abs(v0), Math.abs(v1)) < 0.01 && u1 > u0 && u1 <= 74.54 || Math.min(u0, u1) > 82.6 && Math.abs(u0 - u1) < 0.01 || Math.max(u0, u1) < -11.5 || Math.min(v0, v1) > 41.2 && u1 < u0 || Math.abs(v0 + 14.87) < 0.01 && Math.abs(v1 + 14.87) < 0.01 && u1 < u0 || Math.max(u0, u1) < 43.45 && Math.min(u0, u1) > 43.35 && v0 < -10;
/** Walls against the neighbours. */
const party = (u0: number, v0: number, u1: number, v1: number) => [[v0, v1, -23.03], [v0, v1, -33.06], [v0, v1, 14.23], [v0, v1, 21.15], [u0, u1, 20.97], [u0, u1, -3.05], [u0, u1, -2.33], [v0, v1, 28.68], [v0, v1, 30.18], [u0, u1, -4.73], [v0, v1, 6.5], [u0, u1, 53.4]].some(([p, q, at]) => Math.abs(p - at) < 0.02 && Math.abs(q - at) < 0.02) || Math.min(u0, u1) < -2.3 && Math.max(v0, v1) < 34 && Math.min(v0, v1) > 6 && Math.max(u0, u1) < 0;

function shell(b: BuildingTools) {
  for (const M of MASSES) {
    capUp(b, M.ring, M.h, ROOF);
    M.ring.forEach((p, i) => {
      const q = M.ring[(i + 1) % M.ring.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]), d: P2 = [(q[0] - p[0]) / len, (q[1] - p[1]) / len], cuts = [0, len];
      for (const N of MASSES) if (N !== M) for (const [u, v] of N.ring) { const s = (u - p[0]) * d[0] + (v - p[1]) * d[1], o = Math.abs((u - p[0]) * d[1] - (v - p[1]) * d[0]); if (o < 0.05 && s > 0.05 && s < len - 0.05) cuts.push(s); }
      cuts.sort((x, y) => x - y);
      for (let k = 0; k + 1 < cuts.length; k++) {
        const s0 = cuts[k], s1 = cuts[k + 1]; if (s1 - s0 < 0.04) continue;
        const m = (s0 + s1) / 2, U = p[0] + d[0] * m + d[1] * 0.1, V = p[1] + d[1] * m - d[0] * 0.1, by = MASSES.find(N => N !== M && inside(N.ring, U, V)), y0 = by?.h ?? 0; if (y0 >= M.h) continue;
        const a: P2 = [p[0] + d[0] * s0, p[1] + d[1] * s0], c: P2 = [p[0] + d[0] * s1, p[1] + d[1] * s1]; if (!y0 && byHand(...a, ...c) || y0 < 5 && Math.min(a[1], c[1]) > 41.2) continue;
        const F = face(fr(a, c), y0, M.h, M.c), n = Math.floor((s1 - s0) / 2.7); if (y0 > 12 || party(...a, ...c)) continue;
        for (let j = 0; j < n; j++) for (const y of [1.2, ...FLOORS.map(f => f - 0.3)]) if (y > y0 + 0.4 && y + 1.6 < M.h - 0.4) opening(b, F, (s1 - s0) * (j + 0.5) / n, y, 1.3, 1.55, {...pane, colsAt: [0.85]});
      }
    });
  }
}

/** The red street behind the square: white framed windows two metres apart, a white floor of windows over them, a dark wooden street floor. */
function east(b: BuildingTools) {
  const E = fr([0, 0], [74.53, 0]), W = face(sub(E, 0, 60), 3.45, 13.1, RED), H = face(sub(E, 60, 14.53), 3.45, 16, RED), S = face(sub(E, 0, 66), 0, 3.45, WOOD), Q = face(sub(E, 66, 8.53), 0, 3.45, BROWN), xs = Array.from({length: 32}, (_, k) => 0.95 + 2.005 * k);
  for (const x of xs) {
    const F = x > 60 ? H : W, t = x > 60 ? x - 60 : x; if (Math.abs(x - 60) < 0.7) continue;
    for (const y of [4.42, 7.6]) opening(b, F, t, y, 1.2, 1.58, {...pane, edge: 0.1, colsAt: [0.78], bar: 0.12});
    if (x < 62) { opening(b, F, t, 10.78, 1.0, 1.35, {...pane, colsAt: [0.62], bar: 0.09}); }
  }
  // the white floor: panels between the windows, a gutter under it
  const zone: Span = [10.55, 12.42]; [-0.05, ...xs.filter(x => x < 62), 62.3].forEach((x, i, A) => { if (!i) return; const p = i === 1 ? 0.02 : A[i - 1] + 0.51, q = i === A.length - 1 ? 62.2 : x - 0.51; facePanel(b, E.f, (p + q) / 2, zone[0], q - p, zone[1] - zone[0], WHITE, 0.05); });
  for (const x of xs.filter(x => x < 62)) { facePanel(b, E.f, x, zone[0], 1.0, 0.2, WHITE, 0.05); facePanel(b, E.f, x, 12.16, 1.0, 0.26, WHITE, 0.05); }
  band(b, E, 0.02, 62.2, 10.42, 10.55, 0.14, IRON); band(b, E, 0.02, 59.97, 12.45, 12.98, 0.05, BUFF); band(b, E, 0.02, 65.98, 3.42, 3.56, 0.1, WHITE); band(b, E, 0.02, 59.97, 13.0, 13.1, 0.1, IRON);
  for (const x of [2.95, 9.05, 15.05, 26.9, 33, 45, 51]) slab(b, E.f, x, 12.5, 0.09, 0.12, 0.9, IRON);
  // the taller north end with its white box of windows and a stack of bay windows over a glass door
  { const X = bayBox(b, E, 59.6, 63.8, 0.55, 13.0, 14.6, WHITE); opening(b, X, 2.1, 13.2, 3.2, 1.2, {...pane, depth: 0.08, cols: 4}); }
  for (const y of [4.4, 7.6, 10.8]) { const X = bayBox(b, E, 66.6, 68.1, 0.62, y, y + 1.85, WHITE); opening(b, X, 0.75, y + 0.16, 1.3, 1.5, {...pane, depth: 0.08, cols: 2, bars: [1.05]}); opening(b, H, 9.9, y, 1.7, 1.7, {...pane, cols: 3, bars: [1.2]}); }
  opening(b, Q, 5.0, 0.08, 1.3, 3, {...pane, cols: 2, bars: [2.2]}); opening(b, Q, 1.7, 0.9, 2.0, 1.75, pane); box(b, sub(E, 72.4, 2.1), 0, 2.1, 0, 0.6, 2.75, 2.95, WHITE);
  // the street floor
  for (const s of [[1.6, 5], [6.2, 10.4], [13.7, 16.5], [19.2, 22.3]] as Span[]) { faceRetailBay(b, S, s[0], s[1], [0.55, 2.75], {front: 'dirk-east', paint: '#4c2a27', signs: {}, door: false}); facePanel(b, E.f, mid(s), 0.3, s[1] - s[0], 0.24, 'red', 0.04); }
  for (const s of [[25.7, 28.7], [31.2, 34.2], [38.1, 41.6], [44, 47], [50.6, 54], [55.3, 58.3], [62, 65.4]] as Span[]) { opening(b, S, mid(s), 0.6, s[1] - s[0], 2.15, {depth: 0.13, edge: 0.06, frame: WOOD, cols: 2, bar: 0.05}); }
  for (const s of [[25.9, 27.9], [31.5, 33.4]] as Span[]) slab(b, E.f, mid(s), 1.05, s[1] - s[0], 1.15, 0.05, CONC, -0.09);
  for (const s of [[1.4, 10.6], [13.5, 22.5], [25.5, 34.4], [37.9, 47.2], [50.4, 58.5]] as Span[]) { box(b, E, s[0], s[1], 0, 0.42, 2.8, 2.87, CONC); slab(b, E.f, mid(s), 2.95, s[1] - s[0], 0.36, 0.06, IRON); }
  for (const x of [0.4, 5.45, 11.2, 12.4, 17.4, 18.3, 23.4, 24.6, 29.4, 30.4, 35.3, 36.7, 48.6, 49.6, 54.7, 59.7, 60.8]) opening(b, S, x, 0.1, 0.86, 2.4, {depth: 0.12, edge: 0.1, frame: WOOD, cols: 1});
}

/** Jan Evertsenstraat: wide windows of white posts, two brick piers, a white-edged canopy under a band of glass blocks, the gate for walkers. */
function north(b: BuildingTools) {
  const V0 = -23.03, N = fr([83.44, V0], [83.44, 14.23]), L = N.len, P0 = 12.91, P1 = 18.5, h = 16.7, wide = [6.6, 15.05, 19.35, 25.45, 29.4, 33.5];
  const A = face(sub(N, 0, P0), 0, h, BROWN), M = face(sub(N, P0, P1 - P0, -0.77), 3.95, h, BROWN), C = face(sub(N, P1, L - P1), 0, h, BROWN), F = (t: number): [Face, number] => t < P0 ? [A, t] : t < P1 ? [M, t - P0] : [C, t - P1];
  for (const x of wide) {
    const [X, t] = F(x), w = x === 19.35 ? 1.55 : 2.62, c = x === 19.35 ? t + 0.1 : t;
    for (const y of FLOORS) { opening(b, X, c, y, w, 1.76, {...pane, edge: 0.1, bars: [1.12], colsAt: w < 2 ? [0.78, 1.0] : [0.72, 0.98, 1.64, 1.9], bar: 0.09}); if (w > 2) facePanel(b, X.f, c, y + 0.08, 0.34, 1.6, WHITE, 0.02); band(b, X, c - w / 2, c + w / 2, y - 0.07, y, 0.06, WHITE); }
  }
  for (const y of FLOORS) opening(b, C, 36.65 - P1, y, 1.05, 1.76, {...pane, edge: 0.1, bars: [1.12]});
  // bay windows beside the piers, half in the wall and half before it
  for (const [t0, t1, s] of [[1.7, 3.6, -1], [9.75, 11.7, 1]] as [number, number, number][]) for (const y of FLOORS) {
    const inner: Span = s > 0 ? [t0, t0 + 1.05] : [t1 - 1.05, t1], out: Span = s > 0 ? [t0 + 1.05, t1] : [t0, t1 - 1.05]; opening(b, A, mid(inner), y, 1.05, 1.76, {...pane, edge: 0.1, bars: [1.12]});
    const X = bayBox(b, N, out[0], out[1], 0.5, y - 0.12, y + 1.9, WHITE); opening(b, X, (out[1] - out[0]) / 2, y + 0.04, out[1] - out[0] - 0.12, 1.7, {...pane, depth: 0.08, bars: [1.1]});
  }
  box(b, N, 10.8, 12.3, 0, 0.32, 13.1, 13.4, IRON);
  const pier = (t0: number, t1: number, o: number, y0: number, y1: number) => { box(b, N, t0, t1, 0, o, y0, y1, BROWN); box(b, N, t0 - 0.05, t1 + 0.05, 0, o + 0.06, y1, y1 + 0.12, IRON); };
  pier(12.35, 12.88, 0.3, 0, 13.7); pier(11.95, 12.32, 0.16, 0, 13.0); band(b, N, 20.7, 22.55, 13.3, 13.42, 0.4, IRON);
  { const X = bayBox(b, N, 20.75, 22.5, 0.32, 4.4, 13.3, BROWN); for (const y of FLOORS) opening(b, X, 0.875, y - 0.05, 1.45, 1.9, {...pane, depth: 0.1, edge: 0.1, cols: 2, bars: [1.25]}); }
  // the pier over the roof
  for (const [t0, t1, y1, o] of [[20.75, 22.5, 18.4, 0.32], [22.53, 23.75, 18.05, 0.14]] as [number, number, number, number][]) { box(b, N, t0, t1, -2.6, o, 13.45, y1, BROWN); box(b, N, t0 - 0.04, t1 - 0.02, -2.6, o + 0.06, y1, y1 + 0.1, IRON); }
  band(b, N, 0.02, P0, h - 0.12, h + 0.02, 0.1, IRON); band(b, N, P1, 20.7, h - 0.12, h + 0.02, 0.1, IRON); band(b, N, 23.8, L - 0.02, h - 0.12, h + 0.02, 0.1, IRON); for (const t of [3, 10.3, 26.4, 32.6]) slab(b, N.f, t, 15.9, 0.12, 0.6, 0.45, IRON);
  // canopies, glass blocks over them; the street has one straight canopy, so these stand at the level of the houses on both sides (evertsen-91-135)
  for (const [t0, t1] of [[0.02, 11.4], [23.6, L - 0.02]] as Span[]) {
    box(b, N, t0, t1 + 0.6, 0, 1.55, 2.87, 3.08, WHITE, ROOF, CONC); const y0 = 3.2, y1 = 4.88; facePanel(b, N.f, (t0 + t1) / 2, y0, t1 - t0, y1 - y0, BLOCKS, 0.05);
    for (let t = t0; t <= t1 + 0.01; t += 0.42) ledgeStrip(b, N.f, Math.min(t, t1 - 0.02), y0, 0.035, y1 - y0, 0.035, CONC, 0.05); for (let k = 0; k <= 5; k++) ledgeStrip(b, N.f, (t0 + t1) / 2, y0 + (y1 - y0) * k / 5 - 0.02, t1 - t0, 0.035, 0.035, CONC, 0.05);
    for (let t = t0 + 4.4; t < t1; t += 4.45) ledgeStrip(b, N.f, t, y0, 0.16, y1 - y0, 0.09, WHITE, 0.05); band(b, N, t0, t1, y1, y1 + 0.09, 0.12, WHITE);
  }
  const bay = (X: Face, off: number, s: Span, front: string) => faceRetailBay(b, X, s[0] - off, s[1] - off, [0.1, 2.75], {front, paint: '#4c2a27', canopySoffitM: 2.87, signs: {main: {y0: 3.235, y1: 3.885, outM: 1.35, mount: 'board'}}});
  bay(A, 0, [0.35, 11.3], 'evert-31'); bay(C, P1, [23.75, 27.7], 'evert-27'); bay(C, P1, [31, 37], 'evert-25'); for (const t of [28.5, 30.2]) opening(b, C, t - P1, 0.08, 1.05, 2.35, {depth: 0.16, edge: 0.08, frame: WOOD, back: WOOD, cols: 2, bar: 0.04});
  for (const t of [28.0, 29.4, 30.85]) slab(b, N.f, t, 0, 0.3, 2.8, 0.1, BROWN);
  // the gate: white soffit, brick piers, white walls; beside it a low side passage under a small brick balcony
  const G = [P0, P1] as const, side = (v: number, s: number) => { const p: P2 = [82.67, v], q: P2 = [75.36, v], S = face(s > 0 ? fr(q, p) : fr(p, q), 0, 3.95, WHITE); for (const t of [0.5, 3.6, 6.8]) slab(b, S.f, t, 0, 0.75, 2.45, 0.12, BROWN); slab(b, S.f, 3.6, 2.45, 7.2, 0.14, 0.16, WHITE); };
  side(V0 + G[0], -1); side(V0 + G[1], 1); capDown(b, [[75.36, V0 + P0], [82.67, V0 + P0], [82.67, V0 + P1], [75.36, V0 + P1]], 3.95, WHITE); band(b, sub(N, P0, P1 - P0, -0.77), 0.02, P1 - P0 - 0.02, 3.95, 4.15, 0.1, WHITE);
  const Y = face(fr([75.36, V0 + P1], [75.36, V0 + P0]), 3.95, h, BROWN); for (const t of [1.5, 4.1]) for (const y of FLOORS) opening(b, Y, t, y, 1.9, 1.6, {...pane, cols: 3});
  opening(b, C, 1.95, 0, 2.9, 2.45, {depth: 2.2, edge: 0, back: WOOD, reveal: BROWN}); slab(b, N.f, P1 + 1.95, 2.45, 3.3, 0.16, 0.08, WHITE); box(b, N, 19.1, 21.6, 0, 0.75, 4.25, 5.55, BROWN); box(b, N, 19.05, 21.65, 0, 0.8, 4.0, 4.25, WHITE);
}

/** The south end: brown-yellow brick, the white floor of windows again, a dark brick street floor with the goods door of the supermarket. */
function south(b: BuildingTools) {
  const S = fr([-11.58, 21.15], [-11.58, 6.5]), F = face(S, 3.1, 13, BUFF), G = face(S, 0, 3.1, IRON), xs = [1.65, 3.65, 5.55, 7.7, 9.6, 11.5, 13.45];
  for (const x of xs) { for (const y of [4.05, 7.15]) opening(b, F, x, y, 1.18, 1.55, {...pane, edge: 0.1, colsAt: [0.78], bar: 0.12}); opening(b, F, x, 10.7, 1.05, 1.35, {...pane, colsAt: [0.66], bar: 0.09}); facePanel(b, S.f, x, 10.45, 1.05, 0.22, WHITE, 0.05); facePanel(b, S.f, x, 12.08, 1.05, 0.22, WHITE, 0.05); }
  [0, ...xs, S.len].forEach((x, i, A) => { if (!i) return; const p = i === 1 ? 0.02 : A[i - 1] + 0.535, q = i === A.length - 1 ? S.len - 0.02 : x - 0.535; facePanel(b, S.f, (p + q) / 2, 10.45, q - p, 1.85, WHITE, 0.05); });
  band(b, S, 0.02, S.len - 0.02, 10.32, 10.45, 0.14, IRON); band(b, S, 0.02, S.len - 0.02, 12.88, 13, 0.1, IRON); for (const t of [3.7, 9.9]) slab(b, S.f, t, 12.4, 0.09, 0.12, 0.9, IRON);
  opening(b, G, 2.7, 0.1, 3.4, 2.35, {depth: 0.5, edge: 0.08, frame: IRON, back: BLOCKS, cols: 3}); opening(b, G, 5.1, 0.1, 0.9, 2.35, {depth: 0.14, edge: 0.08, frame: IRON, back: DOOR}); opening(b, G, 11.3, 0.75, 2.9, 1.6, {depth: 0.13, edge: 0.07, frame: IRON, back: CONC, colsAt: [1.9]}); slab(b, S.f, 11.3, 0.8, 2.75, 0.24, 0.02, 'red', -0.09); opening(b, G, 8.3, 0.75, 2.2, 1.6, {depth: 0.13, edge: 0.07, frame: IRON, back: CONC, cols: 2});
  box(b, S, 0.8, 6.0, 0, 0.35, 2.55, 2.62, CONC); box(b, S, 6.9, 12.9, 0, 0.35, 2.55, 2.62, CONC);
}

/** The square: homes with balconies over a white canopy, then the red block on two concrete arches. */
function square(b: BuildingTools, decal: Decal) {
  const B = 11.47, W = fr([20.97, 43.6], [-3.05, 43.6]), back = fr([20.97, 41.3], [9.5, 41.3]), T = face(back, 2.95, 16.3, BROWN), Z = face(back, 0, 2.95, WOOD);
  for (let k = 0; k < 4; k++) {
    const c = 1.45 + 2.87 * k; for (const y of [3.05, 6.15, 9.2]) { opening(b, T, c - 0.5, y, 0.95, 2.3, {...pane, bars: [1.8]}); opening(b, T, c + 0.65, y + 0.8, 1.15, 1.5, {...pane, cols: 2}); }
    for (const x of [c - 0.7, c - 0.2]) opening(b, T, x, 12.55, 0.36, 1.0, {depth: 0.1, edge: 0.06, frame: FRAME}); opening(b, T, c + 0.75, 12.8, 0.9, 0.5, {...pane, cols: 2}); slab(b, back.f, c, 15.4, 0.1, 0.16, 1.1, IRON);
  }
  for (const y of [6.1, 9.15]) box(b, back, 0.02, B - 0.05, 0, 1.35, y - 0.2, y, CONC);
  for (const y of [2.98, 6.1, 9.15]) {
    const d = y < 3 ? 2.0 : 1.3; for (const r of [0.1, 0.95]) ledgeStrip(b, back.f, B / 2, y + r, B - 0.1, 0.045, 0.045, IRON, d); for (let t = 0.05; t < B; t += 0.36) ledgeStrip(b, back.f, t, y, 0.03, 0.95, 0.03, IRON, d);
    for (let k = 0; k < 4 && y > 3; k++) {
      const c = 1.43 + 2.87 * k, g = (t: number, o: number): P2 => [20.97 - t, 41.3 + o], tip = [g(c - 0.95, 1.35), g(c, 1.95), g(c + 0.95, 1.35)]; capUp(b, tip, y, CONC); capDown(b, tip, y - 0.2, CONC);
      for (const X of [fr(tip[0], tip[1]), fr(tip[1], tip[2])]) { wall(b, X, y - 0.2, y, CONC); for (const h of [0.1, 0.95]) ledgeStrip(b, X.f, X.len / 2, y + h, X.len, 0.045, 0.045, IRON, -0.05); for (let t = 0.08; t < X.len; t += 0.26) ledgeStrip(b, X.f, t, y, 0.03, 0.95, 0.03, IRON, -0.05); }
    }
    for (let k = 1; k < 4; k++) slab(b, back.f, 2.87 * k, y, 0.14, 2.3, d - 0.1, BROWN);
  }
  band(b, back, 0.02, B - 0.05, 16.16, 16.32, 0.14, IRON); box(b, W, 0, B + 0.6, -2.3, 0.12, 2.62, 2.95, WHITE, ROOF, WHITE);
  for (const s of [[0.5, 3.4], [4.5, 7.2], [8.3, 11.0]] as Span[]) faceRetailBay(b, Z, s[0], s[1], [s[0] === 8.3 ? 0.08 : 0.45, 2.45], {front: 'dirk-canopy', paint: '#4c2a27', signs: {}, door: s[0] === 8.3, canopySoffitM: 2.62, setbackM: 2.3}); for (const t of [3.95, 7.75]) opening(b, Z, t, 0.08, 0.85, 2.35, {depth: 0.12, edge: 0.1, frame: WOOD});
  storeSign(decal, 'dirk-wordmark', SIGN, W.f, 8.15, 3.0, 6.2, -0.25, 0.12); for (const t of [5.4, 7.25, 9.15, 10.95]) ledgeStrip(b, W.f, t, 2.95, 0.05, 0.4, 0.05, IRON, -0.32);
  // the red block
  const Rf = sub(W, B, W.len - B), len = Rf.len, R = face(Rf, 4.75, 13.65, RED), x = (t: number) => t - B - 0.55;
  for (const y of [5.15, 8.1, 11.05]) {
    for (const t of [14.15, 17.75, 20.1, 23.75]) { opening(b, R, x(t), y, 0.95, 1.72, {...pane, edge: 0.1, bars: [1.1]}); band(b, R, x(t) - 0.52, x(t) + 0.52, y - 0.14, y, 0.07, IRON); }
  }
  // two prows of windows that run up the wall
  for (const t of [15.95, 21.9]) {
    const c = x(t), w = 0.95, d = 0.8, g = (p: number, o: number): P2 => { const U = 9.5 - p; return [U, 43.6 + o]; }, L1 = fr(g(c - w, 0), g(c, d)), L2 = fr(g(c, d), g(c + w, 0));
    for (const X0 of [L1, L2]) { const X = face(X0, 4.75, 13.4, RED); for (const y of [5.15, 8.1, 11.05]) { opening(b, X, X0.len / 2, y, X0.len - 0.14, 1.85, {...pane, depth: 0.1, edge: 0.1, cols: 2, bars: [1.2]}); } }
    capUp(b, [g(c - w, 0), g(c, d), g(c + w, 0)], 13.4, IRON); capDown(b, [g(c - w, 0), g(c, d), g(c + w, 0)], 4.75, CONC);
  }
  band(b, Rf, 0.02, len - 0.02, 13.5, 13.67, 0.1, IRON);
  // concrete over the arches: each opening rises in three straight pieces to a flat top
  const zone = (y0: number) => y0, piers: Span[] = [[0, 1.75], [6.45, 7.75], [len - 0.75, len]], spans: Span[] = [[1.75, 6.45], [7.75, len - 0.75]], IN = 3;
  for (const [p, q] of piers) for (const [y0, y1, o, c] of [[0, 2.7, 0, BROWN], [2.7, 4.75, 0.04, CONC]] as [number, number, number, Col][]) {
    type Q = [number, number, number][]; const side = (t: number): Q => [[t, y0, -0.75], [t, y0, o], [t, y1, o], [t, y1, -0.75]], front = (d: number): Q => [[p, y0, d], [q, y0, d], [q, y1, d], [p, y1, d]];
    addPolys(b, Rf.f, [front(o), front(-0.75).reverse(), ...(p > 0 ? [side(p)] : []), ...(q < len ? [side(q).reverse()] : [])].map(pts => ({pts})), c);
  }
  for (const [p, q] of spans) {
    const a = (q - p) * 0.3, arch: [number, number][] = [[p, 2.7], [p + a, 3.75], [q - a, 3.75], [q, 2.7]], top = zone(4.75);
    for (let i = 0; i < 3; i++) { const [t0, y0] = arch[i], [t1, y1] = arch[i + 1]; addPolys(b, Rf.f, [{pts: [[t0, y0, 0.04], [t1, y1, 0.04], [t1, top, 0.04], [t0, top, 0.04]]}, {pts: [[t0, y0, -0.75], [t1, y1, -0.75], [t1, y1, 0.04], [t0, y0, 0.04]]}, {pts: [[t1, y1, -0.75], [t0, y0, -0.75], [t0, top, -0.75], [t1, top, -0.75]]}], CONC); }
  }
  addPolys(b, Rf.f, [{pts: [[0, 4.75, 0], [len, 4.75, 0], [len, 4.75, 0.04], [0, 4.75, 0.04]].map(q => q as [number, number, number]).reverse()}], CONC);
  capDown(b, [[9.5, 43.6 - IN], [9.5, 42.85], [-3.05, 42.85], [-3.05, 43.6 - IN]].reverse() as P2[], 4.4, WHITE);
  const D = face(sub(Rf, 0, len, -IN), 0, 4.4, WOOD); wall(b, fr([-2.95, 43.6 - 0.75], [-2.95, 43.6 - IN]), 0, 4.4, BROWN); wall(b, fr([9.4, 43.6 - IN], [9.4, 42.85]), 0, 4.4, BROWN);
  faceRetailBay(b, D, 2.2, 5.1, [0.08, 2.75], {front: 'dirk-arch', paint: '#4c2a27', signs: {}, setbackM: IN}); faceRetailBay(b, D, 6.2, 11.6, [0.45, 2.75], {front: 'dirk-arch', paint: '#4c2a27', signs: {}, setbackM: IN, door: false});
  opening(b, D, 0.95, 0.08, 0.95, 2.4, {depth: 0.14, edge: 0.1, frame: WOOD, back: WOOD}); for (const t of [3.2, 5.6, 9, 11]) box(b, sub(Rf, 0, len, -IN), t - 0.6, t + 0.6, 0.6, 0.75, 4.2, 4.34, WHITE);
}

/** The wing of homes beside the gate: brown brick over a white plastered street floor, and its front on the Vespuccistraat side. */
function wing(b: BuildingTools) {
  const W = fr([70.5, -14.87], [43.4, -14.87]), A = face(sub(W, 0, 15.62), 3.1, 12.4, BROWN), C = face(sub(W, 15.62, 8.28), 3.1, 15.3, BROWN), Lo = face(sub(W, 23.9, 3.2), 3.1, 10.9, BROWN), G = face(W, 0, 3.1, WHITE), ys = [4.3, 7.35, 10.3];
  const sash = (F: Face, t: number, y: number, w = 1.16) => { opening(b, F, t, y, w, 1.68, {...pane, edge: 0.1, bars: [0.95, 1.2, 1.42]}); };
  for (const y of ys) {
    for (const t of [9.45, 11.35, 13.3]) sash(A, t, y); for (const t of [17.0, 18.9, 20.9, 22.7]) sash(C, t - 15.62, y); sash(A, 4.6, y); const X = bayBox(b, W, 0.35, 3.3, 0.45, y - 0.15, y + 1.85, WHITE); opening(b, X, 1.48, y + 0.02, 2.8, 1.65, {...pane, depth: 0.08, cols: 4, bars: [1.15]});
    band(b, W, 3.35, 6.6, y - 0.16, y - 0.06, 0.06, WHITE); { const g = (t: number, o: number): P2 => [70.5 - t, -14.87 + o], L1 = fr(g(6.75, 0), g(7.05, 0.42)), L2 = fr(g(7.05, 0.42), g(7.35, 0)); for (const X0 of [L1, L2]) { const Y = face(X0, y - 0.1, y + 1.75, WHITE); opening(b, Y, X0.len / 2, y, X0.len - 0.08, 1.6, {...pane, depth: 0.12, edge: 0.06}); } const r = [g(6.75, 0), g(7.05, 0.42), g(7.35, 0)]; capUp(b, r, y + 1.75, WHITE); capDown(b, r, y - 0.1, WHITE); }
  }
  for (const y of [4.4, 7.45]) opening(b, Lo, 1.75, y, 1.85, 1.45, {...pane, cols: 3});
  band(b, W, 0.02, W.len - 0.02, 3.02, 3.16, 0.08, WHITE); for (const s of [[0, 6.2], [7.6, 12.7], [13.9, 17.6], [18.8, 27.05]] as Span[]) slab(b, W.f, mid(s), 0, s[1] - s[0] - 0.02, 0.55, 0.05, BROWN);
  for (const s of [[2.6, 5.4], [9, 11.7], [14.6, 16.8], [19.3, 22.4], [23.7, 26.4]] as Span[]) { opening(b, G, mid(s), 0.8, s[1] - s[0], 2.05, {...pane, colsAt: [0.32, s[1] - s[0] - 0.32], bars: [1.65]}); band(b, W, s[0] - 0.05, s[1] + 0.05, 0.7, 0.8, 0.09, WHITE); }
  for (const t of [6.9, 13.3, 18.2]) { opening(b, G, t, 0.1, 0.95, 2.3, {depth: 0.18, edge: 0.07, frame: WHITE, back: DOOR}); opening(b, G, t, 2.48, 0.95, 0.4, {...pane, cols: 3, edge: 0.05}); }
  // the short front
  const S = fr([43.4, -14.87], [43.4, -33.06]), T = face(sub(S, 3.23, 12.9), 3.0, 15.3, BROWN), U = face(sub(S, 0, 3.23), 3.0, 10.9, BROWN), K = face(sub(S, 16.13, 2.06), 0, 12.4, WHITE), Q = face(sub(S, 0, 16.13), 0, 3.0, WHITE), xs = [4.45, 6.35, 8.25, 10.2, 12.05, 13.9].map(x => x + 1.0);
  for (const x of xs) { for (const y of [4.15, 7.1, 9.95]) sash(T, x - 3.23, y, 1.26); for (const y of [6.0, 8.95]) for (const s of [-0.2, 0, 0.2]) slab(b, S.f, x + s, y, 0.07, 0.95, 0.05, BROWN); }
  for (const x of [4.65, 6.25, 7.8, 9.2, 10.7, 12.1, 13.6]) opening(b, T, x + 1 - 3.23, 12.75, 0.75, 0.66, {depth: 0.12, edge: 0.07, frame: FRAME}); for (const y of [4.25, 7.2]) opening(b, U, 1.7, y, 1.5, 1.45, {...pane, cols: 3});
  band(b, S, 0.02, 16.1, 2.92, 3.06, 0.08, WHITE); slab(b, S.f, 8.05, 0, 16.05, 0.5, 0.05, BROWN); band(b, S, 3.25, 16.1, 15.16, 15.3, 0.1, IRON);
  for (const s of [[1.5, 4.3], [13.1, 15.6]] as Span[]) opening(b, Q, mid(s), 0.8, s[1] - s[0], 1.95, {...pane, colsAt: [0.32, s[1] - s[0] - 0.32], bars: [1.6]}); opening(b, Q, 5.55, 1.1, 0.85, 1.6, pane); for (const t of [7.5, 9.25, 11.15]) { opening(b, Q, t, 0.1, 0.92, 2.2, {depth: 0.18, edge: 0.07, frame: WHITE, back: DOOR}); opening(b, Q, t, 2.38, 0.92, 0.36, {...pane, cols: 3, edge: 0.05}); }
  for (let y = 4.0; y < 11.6; y += 0.72) opening(b, K, 1.03, y, 1.3, 0.5, {depth: 0.1, edge: 0.05, frame: WHITE}); opening(b, K, 1.03, 0.1, 1.0, 2.4, {depth: 0.2, edge: 0.07, frame: WHITE, cols: 1}); box(b, S, 16.1, 18.15, 0, 0.5, 3.1, 3.28, WHITE);
  // the end wall over the roofs that are lower than its neighbour
  pipe(b, W, 7.9, 0.1, 12.2, WHITE);
}

export function buildMercatorplein10(b: BuildingTools, decal: Decal) { resetFaces(); shell(b); east(b); north(b); south(b); square(b, decal); wing(b); flushFaces(b); }
