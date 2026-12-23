import type {BuildingTools} from './cultural-builders';
import {face, flushFaces, geom, opening, planFrame, resetFaces, sub, wall, type Col, type Face, type FR, type P2} from './modern-front-kit';
import {facePanel, ledgeStrip, slab} from './nearbar-kit';
import {faceRetailBay} from './hand-block-kit';
import {at, box} from './old-row-kit';
import {storeSign, type Decal} from './store-sign-kit';

/**
 * Het Funen, Cruquiuskade 45-309 and Funenpark: BAG pand 0363100012184743 (2002, 350 addresses). Two long wings that shield the park: 240 m of
 * sliding louvred shutters over brick shopfronts on the Cruquiuskade, and 305 m of toothed glass screen in a bend along the railway.
 *
 * Plan frame: (east, north) metres from the pand's vertex average, so (u, v) = (native x, -native z). y = 0 is the pavement (0.86 m NAP).
 * Measured on Gemeente Amsterdam panoramas (CC BY 4.0) of 30 January and 19 June 2025, laid flat on the BAG outline; storeys (3.0 m) and roof
 * heights from 3DBAG LoD2.2 (CC BY 4.0). The shutters slide, so their places are only typical of a day.
 * The park side: panoramas of 7 September 2020 (the only drive through the park), laid flat along it: storeys, window sizes and rhythm, the ways in,
 * the open galleries and the glazed hall. Each window's own place is the rhythm, not a tracing. INFERRED: windows in the side walls over the lower roofs.
 */
const {fr, capUp} = planFrame([0, 0], [1, 0], [0, -1]);
const BRICK: Col = 'brick', STEEL: Col = 'slate', LOUVRE: Col = 'bronze', PALE: Col = 'stone', WOOD: Col = 'sandstone', SCREEN: Col = 'canopyGlass', PROFILED: Col = 'greyBrick', DARK: Col = 'copper', FLAT: Col = 'concrete', RED: Col = 'red', GREEN: Col = 'green', BLUE: Col = 'blue', YELLOW: Col = 'gold', ORANGE: Col = 'ochre', PINK: Col = 'pink';
type Row = [number, number];
const BASE = 3.3, H = 3, MOD = 1.45;
const S = fr([-228.045, -120.087], [11.502, -115.579]);
/** The railway side as the register draws it, from the corner of the Cruquiuskade to the north end. */
const RAIL: P2[] = [[11.502, -115.579], [34.52, -54.32], [36.671, -48.67], [46.607, -22.224], [49.604, -13.875], [51.383, -8.753], [53.725, -1.582], [56.497, 7.578], [58.009, 12.859], [59.951, 20.116], [61.288, 25.177], [63.484, 34.76], [65.091, 42.385], [66.642, 50.458], [67.921, 57.893], [68.98, 64.832], [69.989, 72.119], [70.874, 79.774], [71.565, 86.749], [72.165, 94.239], [72.645, 101.754], [73.063, 110.746], [74.196, 145.522], [75.441, 179.912]];
/** The park side of the same wing. */
const PARK: P2[] = [[-0.482, -102.96], [16.437, -57.975], [31.948, -16.712], [38.837, 3.276], [42.952, 17.166], [47.312, 34.479], [51.079, 52.654], [54.398, 74.139], [56.551, 95.889], [57.403, 112.326], [58.876, 154.356], [59.203, 163.892]];
const cum = (L: P2[]) => L.reduce<number[]>((a, p, i) => [...a, i ? a[i - 1] + Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) : 0], []);
const along = (L: P2[], C: number[], s: number): P2 => { let i = 1; while (i < L.length - 1 && C[i] < s) i++; const k = (s - C[i - 1]) / (C[i] - C[i - 1]); return [L[i - 1][0] + (L[i][0] - L[i - 1][0]) * k, L[i - 1][1] + (L[i][1] - L[i - 1][1]) * k]; };
const RC = cum(RAIL), PC = cum(PARK), END = RC[RC.length - 1], rail = (s: number) => along(RAIL, RC, s), park = (s: number) => along(PARK, PC, s / END * PC[PC.length - 1]);
/** Straight frame along the railway side between two distances. */
const chord = (s0: number, s1: number): FR => fr(rail(s0), rail(s1));

/** Glass, `W`, and louvred shutters, `P`, one letter per 1.45 m; each storey starts at another place in the row. */
const ROWS = ['PWWWPWWWPWWWPWWWPPWW', 'PWWWWPWWPPWWWPWWPWWW', 'PWWPWWWPPWWWPWWWWPWW', 'PPWWPWWWPWWPPWWWPWWW', 'PWWWPWWPWWWWPPWWPWWP', 'PWWPPWWWPWWWPWWPWWWW', 'PWWWPWWWWPWWPPWWWPWW'];
function storeys(b: BuildingTools, X: Face, n: number, k0: number, t0: number) {
  const m = Math.floor((X.len - 0.3) / MOD), w = (X.len - 0.3) / m;
  for (let k = k0; k < n; k++) {
    const y = BASE + k * H + 0.42, h = 2.42, row = ROWS[k % ROWS.length], ch = (i: number) => row[(i + Math.round(t0 / MOD) + k * 7) % row.length]; slab(b, X.f, X.len / 2, BASE + k * H + 0.08, X.len, 0.26, 0.2, STEEL);
    for (let i = 0; i < m;) {
      let j = i; if (ch(i) === 'P') { const c = 0.15 + (i + 0.5) * w; ledgeStrip(b, X.f, c, y - 0.03, w - 0.05, h + 0.06, 0.07, PALE); ledgeStrip(b, X.f, c, y + 0.04, w - 0.17, h - 0.08, 0.13, LOUVRE); ledgeStrip(b, X.f, c, y + h / 2, w - 0.2, 0.05, 0.18, PALE); i++; continue; }
      while (j < m && ch(j) === 'W') j++; const a = 0.15 + i * w + 0.06, z = 0.15 + j * w - 0.06; opening(b, X, (a + z) / 2, y, z - a, h, {depth: 0.24, edge: 0.07, frame: DARK, cols: j - i}); ledgeStrip(b, X.f, (a + z) / 2, y + 0.95, z - a - 0.1, 0.04, 0.05, STEEL, -0.06); i = j;
    }
  }
}
/** A wooden shopfront in the brick foot: a door at the left, a wide window, grey panels above. */
function shopfront(b: BuildingTools, X: Face, t0: number, t1: number) {
  const w = t1 - t0; opening(b, X, t0 + 0.5, 0.05, 0.96, 2.45, {depth: 0.25, edge: 0.07, frame: DARK, back: DARK, bars: [1.9]}); opening(b, X, t0 + 1.06 + (w - 1.06) / 2, 0.22, w - 1.06, 2.28, {depth: 0.22, edge: 0.08, frame: WOOD}); slab(b, X.f, (t0 + t1) / 2, 2.55, w, 0.5, 0.07, LOUVRE);
}
/** Glazed entrance of two storeys with a coloured wall inside, brown steel posts. */
function lobby(b: BuildingTools, X: Face, t0: number, t1: number, top: number, c: Col) {
  const w = t1 - t0, half = w / 2; opening(b, X, t0 + half / 2, 0.05, half, top - 0.05, {depth: 0.35, edge: 0.09, frame: WOOD, bars: [2.9]}); opening(b, X, t1 - half / 2, 0.05, half, top - 0.05, {depth: 0.35, edge: 0.09, frame: WOOD, back: c, bars: [2.9]});
  slab(b, X.f, t0 + half * 0.3, 0.1, half * 0.5, 2.6, 0.05, LOUVRE, -0.3); slab(b, X.f, t0 + half * 0.78, 0.1, 0.8, 2.3, 0.05, DARK, -0.3);
}

type Part = {t0: number; t1: number; y0: number; floors: number};
const PASS: Row[] = [[79, 84.2], [134.2, 139.1], [211.7, 223.3]], TOPS: [number, number, number][] = [[0, 23.7, 5], [23.7, 79, 4], [79, 183.2, 4], [183.2, S.len, 7]];
const BAYS: Row[] = [[26, 28.8], [36.8, 41], [42.4, 46], [47.4, 51.5], [52.9, 56.9], [63.7, 67.4], [69, 73], [74.8, 78.4], [145.6, 150], [151.8, 155.5], [162.5, 166.5], [168, 172], [174.3, 178], [180, 183], [184.5, 188.8], [190, 195.2], [224, 229.3], [230.5, 235.5], [119.2, 122.5], [124.1, 128], [129.5, 133.7]];
const HEAT: Row[] = [[91.5, 95.2], [97, 100.7], [102.6, 106], [107.4, 111.9]], NAILS: Row = [157, 161.2];
const HALLS: [number, number, Col][] = [[29.6, 34.7, RED], [57.6, 62.4, GREEN], [84.2, 89.6, YELLOW], [112.6, 117.9, BLUE], [139.1, 144.8, BLUE], [205.7, 211.7, RED]];
/** The place in the plan behind the Cruquiuskade front: the park side of the long wing. */
const rear = (t: number): P2 => { const p = at(S, t, 0), k = (p[0] + 228.045) / (11.502 + 228.045); return t < 0.01 ? [-211.365, -103.693] : t > S.len - 0.01 ? [-0.482, -102.96] : [Math.max(-211, Math.min(-1, p[0] + (1 - 2 * k) * 0)), -103.693 + (Math.max(-211, Math.min(-1, p[0])) + 211.365) * 0.733 / 210.883]; };

/** Low blocks on the park side: height, and their tall wooden windows [middle, width, door] in metres west of the wing's east corner. */
const LOW = 5.2, GLASS_FOOT = 10.7;
const GARDEN: [number, number, true?][] = [[24.5, 2.8], [35.5, 6], [46.4, 2.6], [50, 2.6], [58.6, 2.3], [67.3, 2.4], [70.8, 2.6], [77.3, 2.6], [81.2, 2.4], [102.4, 2.4], [106.4, 2.3], [111.6, 2.5], [117.9, 2.3], [126.6, 2.6], [132.6, 2.4], [136.3, 2.8], [151, 2.4], [153.4, 2.4], [160, 2.4], [163.4, 2.3], [168.5, 2.3, true], [174, 2.6], [183.1, 3.2], [192, 2.5]];

const m = (p: number, q: number) => Math.abs(p - q) < 0.01;
function south(b: BuildingTools, decal: Decal) {
  // cut the front where the height changes and at the ways through
  const cuts = [...new Set([...TOPS.flatMap(q => [q[0], q[1]]), ...PASS.flat(), ...HALLS.flatMap(q => [q[0], q[1]])])].sort((p, q) => p - q), parts: Part[] = cuts.slice(1).map((t1, i) => { const t0 = cuts[i], m = (t0 + t1) / 2; return {t0, t1, y0: PASS.some(p => m > p[0] && m < p[1]) ? BASE + H : 0, floors: TOPS.find(q => m > q[0] && m < q[1])![2]}; });
  for (const {t0, t1, y0, floors} of parts) {
    const F = sub(S, t0, t1 - t0), g = (t: number) => t - t0, top = BASE + floors * H, para = floors === 7 ? 0.35 : 0.95, big = t0 > 211 && t0 < 212, hall = HALLS.find(q => m(q[0], t0)), X = face(F, hall ? BASE + H : y0 || BASE, top, STEEL), r0 = rear(t0), r1 = rear(t1), a = at(S, t0, 0), c = at(S, t1, 0), cap = top + para;
    if (hall) lobby(b, face(F, 0, BASE + H, STEEL), 0.15, F.len - 0.15, BASE + H - 0.15, hall[2]);
    else if (!y0) {
      const B = face(F, 0, BASE, BRICK); for (const [p, q] of BAYS) if (p >= t0 && q <= t1) shopfront(b, B, g(p), g(q));
      if (t0 === 0) for (let k = 0; k < 6; k++) opening(b, B, 3.6 + k * 3.55, 0.12, 3.3, 2.75, {depth: 0.24, edge: 0.08, frame: DARK, cols: 3});
      for (const [i, [p, q]] of HEAT.entries()) if (p >= t0 && q <= t1) { faceRetailBay(b, B, g(p) + 1.1, g(q), [0.12, 2.5], {front: 'hardware', paint: '#4c3a33', signs: {}, ...(i ? {door: false} : {})}); opening(b, B, g(p) + 0.5, 0.05, 0.96, 2.45, {depth: 0.25, edge: 0.07, frame: DARK, back: DARK, bars: [1.9]}); slab(b, B.f, g((p + q) / 2) + 0.5, 2.56, q - p - 1.05, 0.55, 0.06, BLUE); storeSign(decal, 'warmteservice', '#f2f4f5', B.f, g((p + q) / 2) + 0.55, 2.84, (q - p - 1.05) * 0.78, 0.06, 0.02); }
      if (NAILS[0] >= t0 && NAILS[1] <= t1) { faceRetailBay(b, B, g(NAILS[0]) + 1.1, g(NAILS[1]), [0.12, 2.5], {front: 'beautySalon', paint: '#4c3a33', signs: {}}); opening(b, B, g(NAILS[0]) + 0.5, 0.05, 0.96, 2.45, {depth: 0.25, edge: 0.07, frame: DARK, back: DARK, bars: [1.9]}); slab(b, B.f, g(159.65), 2.56, 3.05, 0.5, 0.07, LOUVRE); storeSign(decal, 'the-nail-spot', '#f2f4f5', B.f, g(159.65), 2.1, 2.2, 0.05, 0.02); }
      if (t0 > 183 && t0 < 184) for (const [p, q] of [[196.8, 201.3], [201.7, 205.4]]) { opening(b, B, g((p + q) / 2), 0.05, q - p, 2.7, {depth: 0.4, edge: 0.1, frame: STEEL, back: DARK, bars: [0.7, 1.35, 2]}); }
    }
    if (!big) storeys(b, X, floors, y0 || hall ? 1 : 0, t0);
    else { // glass bridge over the way into the park, ordinary storeys above it
      const w = t1 - t0, n = 8; for (let k = 0; k < n; k++) opening(b, X, w * (k + 0.5) / n, 6.6, w / n - 0.1, 3.3, {depth: 0.2, edge: 0.05, frame: STEEL, back: LOUVRE}); for (const y of [10.2, 13.6]) { for (let k = 0; k < n; k++) { opening(b, X, w * (k + 0.5) / n, y + 1.05, w / n - 0.1, 1.95, {depth: 0.2, edge: 0.06, frame: DARK, cols: 2}); slab(b, X.f, w * (k + 0.5) / n, y + 0.1, w / n - 0.1, 0.85, 0.05, LOUVRE); } } storeys(b, X, 7, 5, t0);
    }
    box(b, F, 0, F.len, -0.3, 0.06, top, cap, floors === 7 ? STEEL : BRICK); capUp(b, [a, c, r1, r0], top + 0.02, FLAT);
    for (const [i, [p, q]] of ([[c, r1], [r0, a]] as [P2, P2][]).entries()) {
      if (big) { const g = i ? [q, p] : [p, q], v = (e: P2, y: number) => [e[0], y, -e[1]], k = [v(g[0], y0), v(g[1], GLASS_FOOT), v(g[1], top), v(g[0], top)]; b.add(geom((i ? [k[0], k[2], k[1], k[0], k[3], k[2]] : [k[0], k[1], k[2], k[0], k[2], k[3]]).flat()), BRICK); continue; } // over the sloping underside
      const Z = face(fr(p, q), y0, top, BRICK);
      if (i && t0 === 0) { for (const k of [0.1, 0.3, 0.5, 0.7, 0.9]) { opening(b, Z, Z.len * k, 0.3, 3.2, 2.7, {depth: 0.16, edge: 0}); for (let y = 4.05; y + 2.4 < top; y += H) opening(b, Z, Z.len * k, y, k === 0.3 || k === 0.7 ? 2.5 : 1.35, 2.3, {depth: 0.16, edge: 0}); } }
      if (i && t0 > 183 && t0 < 184) for (let y = 15.9; y + 2.4 < top; y += H) for (const k of [0.25, 0.7]) opening(b, Z, Z.len * k, y, k < 0.5 ? 2.5 : 1.35, 2.2, {depth: 0.16, edge: 0});
    }
    // The park side; the way into the park is open up to the glass bridge, whose underside climbs from the street to 10.7 m.
    const back = big ? GLASS_FOOT : y0, R = face(fr(r1, r0), back, top, BRICK);
    if (big) { const n = 6; for (const y of [10.95, 14.45]) for (let k = 0; k < n; k++) opening(b, R, R.len * (k + 0.5) / n, y, R.len / n - 0.1, 3.3, {depth: 0.14, edge: 0}); }
    const n = Math.max(1, Math.round(R.len / 4));
    for (let k = big ? 5 : 1; k < floors; k++) { const y = BASE + k * H + 0.35; const c = Math.ceil(R.len / 20); for (let q = 0; q < c; q++) ledgeStrip(b, R.f, R.len * (q + 0.5) / c, y - 0.33, R.len / c - 0.06, 0.2, 0.06, STEEL); for (let q = 0; q < n; q++) { const wide = (q + k) % 3 === 1; opening(b, R, R.len * (q + (k % 2 ? 0.44 : 0.56)) / n, y, wide ? 2.5 : 1.35, 2.35, {depth: 0.16, edge: 0}); } }
    if (t0 === 0) opening(b, R, R.len / 2, 0.35, R.len - 0.8, 2.6, {depth: 0.2, edge: 0, cols: 4, frame: WOOD});
    if (y0) b.add(geom([a, r0, r1, a, r1, c].flatMap(p => [p[0], p === a || p === c ? y0 : back, -p[1]])), big ? WOOD : DARK);
  }
  // set-back fifth floor, the low roofs behind
  const U = sub(S, 24, 54.7, -2), Y = face(U, 15.3, 18.3, STEEL); for (let k = 0; k < 13; k++) opening(b, Y, U.len * (k + 0.5) / 13, 16.4, 3.7, 1.5, {depth: 0.18, edge: 0.06, frame: DARK, cols: 3}); wall(b, fr(at(U, U.len, 0), at(U, U.len, -11)), 15.3, 18.3, BRICK); wall(b, fr(at(U, U.len, -11), at(U, 0, -11)), 15.3, 18.3, BRICK); capUp(b, [at(U, 0, 0), at(U, U.len, 0), at(U, U.len, -11), at(U, 0, -11)], 18.3, FLAT);
  for (const [x0, x1, y] of [[-200.5, -150.4, -96.9], [-142.5, -95.2, -95.9], [-87.4, -20, -94.8]]) {
    const q: P2[] = [[x0, -103.9], [x1, -103.9], [x1, y], [x0, y]]; for (const k of [0, 1, 3]) wall(b, fr(q[k], q[(k + 1) % 4]), 0, LOW, BRICK); capUp(b, q, LOW, FLAT);
    const N = face(fr(q[2], q[3]), 0, LOW, BRICK); slab(b, N.f, N.len / 2, 3.95, N.len, 0.22, 0.07, STEEL); slab(b, N.f, N.len / 2, LOW + 0.45, N.len, 0.1, 0.07, DARK, -0.1); for (let t = 0.2; t < N.len; t += 6) ledgeStrip(b, N.f, t, LOW, 0.07, 0.46, 0.05, DARK, -0.09);
    for (const [d, w, door] of GARDEN) { const t = x1 + 0.48 + d; if (t > 1.4 && t < N.len - 1.4) opening(b, N, t, 0.12, w, 3.75, door ? {depth: 0.25, edge: 0.08, frame: DARK, back: WOOD, bars: [2.7]} : {depth: 0.22, edge: 0.09, frame: WOOD, cols: w > 3 ? 4 : 2, bars: [2.6]}); }
  }
}
const PITCH = 2.05, OUT = 0.62;
/** Glass teeth from s0 to s1, storeys of height h from y0 up: every pane runs back from its south edge, with a dark return to the next. */
function teeth(b: BuildingTools, s0: number, s1: number, y0: number, floors: number, h: number, skip?: [number, number, number, number], joined = false) {
  const n = Math.round((s1 - s0) / PITCH), d = (s1 - s0) / n, y1 = y0 + floors * h;
  const V = (p: P2, y: number) => [p[0], y, -p[1]], off = (s: number, o: number): P2 => { const F = chord(Math.max(0, s - 0.5), Math.min(END, s + 0.5)); return at(F, s - Math.max(0, s - 0.5), o); }, edge = (o: number) => Array.from({length: n + 1}, (_, k) => off(s0 + k * d, o).map(v => Math.round(v * 100) / 100 + 0.0003) as P2), OUTER = edge(OUT), INNER = edge(0.12), WALL = edge(0), tri = (c: Col, ...p: number[][]) => b.add(geom([...p[0], ...p[1], ...p[2], ...p[0], ...p[2], ...p[3]]), c);
  for (let k = 0; k < n; k++) {
    const a = s0 + k * d, z = a + d, cut = skip && a + d / 2 > skip[0] && a + d / 2 < skip[1], p = OUTER[k], q = INNER[k + 1], e = OUTER[k + 1], i0 = WALL[k], i1 = WALL[k + 1];
    for (const [v0, v1] of (cut ? [[y0, skip![2]], [skip![3], y1]] : [[y0, y1]]) as Row[]) {
      if (v1 - v0 < 0.5) continue; const G = fr(p, q), rows = Math.round((v1 - v0) / h); wall(b, G, v0, v1, SCREEN); wall(b, fr(q, e), v0, v1, GREEN_EDGE); if (!k && !joined) wall(b, fr(i0, p), v0, v1, STEEL); if (k === n - 1) wall(b, fr(q, i1), v0, v1, STEEL);
      for (let r = 0; r <= rows; r++) facePanel(b, G.f, G.len / 2, v0 + r * h - (r === rows ? 0.2 : r ? 0.1 : 0), G.len, 0.2, STEEL, 0.05); facePanel(b, G.f, 0.06, v0, 0.1, v1 - v0, STEEL, 0.09); if (k % 3 && h < 3.1) for (let r = 0; r < Math.min(2, rows); r++) ledgeStrip(b, G.f, G.len * (k % 2 ? 0.35 : 0.7), v0 + r * h + 0.2, 0.6, 2.15, 0.05, LOUVRE); // doors and walls of the galleries behind the glass
      tri(STEEL, V(i0, v0), V(i1, v0), V(q, v0), V(p, v0)); tri(STEEL, V(p, v1), V(q, v1), V(i1, v1), V(i0, v1));
    }
  }
}
const GREEN_EDGE: Col = 'copper';

/** Ways in, open galleries and the glazed hall on the park side: [from, to] metres along it from the south corner, bottom, top, filling. */
const HOLES: [number, number, number, number, 'way' | 'gallery' | 'hall'][] = [[0.6, 11.6, 9.3, 15.4, 'gallery'], [50, 58, 0.05, 3, 'way'], [92.6, 96.5, 3.7, 11.9, 'gallery'], [137.2, 145.9, 0.05, 3, 'way'], [176.9, 185.9, 7, 15.4, 'gallery'], [224.4, 257.9, 0.3, 9.2, 'hall']];
/** One stretch of the park side, its middle `mid` metres from the south corner: a wide and a narrow window on every storey, moved over by a metre on every other one. */
function parkSide(b: BuildingTools, R: Face, mid: number, top: number, k: number) {
  const L = R.len, from = mid + L / 2, holes = HOLES.map(([p, q, y0, y1, c]) => ({t0: Math.max(0.12, from - q), t1: Math.min(L - 0.12, from - p), y0, y1, c})).filter(h => h.t1 - h.t0 > 0.9), punched = mid > 258.9;
  const free = (t: number, w: number, y: number, h: number) => !holes.some(o => o.t0 < t + w / 2 + 0.25 && o.t1 > t - w / 2 - 0.25 && o.y0 < y + h + 0.1 && o.y1 > y - 0.1);
  for (const o of holes) { const w = o.t1 - o.t0, t = (o.t0 + o.t1) / 2; if (o.c === 'hall') opening(b, R, t, o.y0, w, o.y1 - o.y0, {depth: 0.35, edge: 0, frame: STEEL, cols: 3, bars: [2.2, 4.4, 6.6]}); else opening(b, R, t, o.y0, w, o.y1 - o.y0, {depth: o.c === 'way' ? 1.2 : 1.6, edge: 0, back: DARK}); if (o.c === 'gallery') slab(b, R.f, t, o.y0, w, 1, 0.05, SCREEN, -0.1); }
  const put = (t: number, w: number, y: number, h: number, back?: Col) => { if (free(t, w, y, h)) opening(b, R, t, y, w, h, {depth: 0.16, edge: 0, ...(back ? {back} : {})}); };
  if (punched) { for (let y = 1.2; y < top - 2.2; y += 3.05) for (const q of [0.22, 0.72]) put(L * q + (Math.round(y / 3.05) % 2 ? 0.4 : -0.4), 1.4, y, 2.1); return; }
  put(L * 0.3, 2.5, 0.25, 2.6); put(L * (k % 2 ? 0.72 : 0.78), 1.15, 0.1, 2.7, WOOD);
  for (let q = 0; BASE + (q + 1) * 3.02 < top - 0.8; q++) { const y = BASE + 0.4 + q * 3.02, d = q % 2 ? 0.55 : -0.35; if (!holes.some(o => o.y0 < y - 0.1 && o.y1 > y - 0.35)) ledgeStrip(b, R.f, L / 2, y - 0.33, L - 0.06, 0.2, 0.06, STEEL); put(L * 0.27 + d, 2.5, y, 2.4); put(L * 0.76 + d, 1.35, y, 2.4); }
}

/** The railway side: brick foot, coloured entrances, the glass teeth, brick park walls and flat roofs. */
function railway(b: BuildingTools) {
  const runs: {s0: number; s1: number; top: number}[] = [{s0: 0, s1: 35.7, top: 24.3}, {s0: 35.7, s1: 188, top: 18.3}, {s0: 188, s1: 272, top: 27.3}, {s0: 272, s1: END, top: 23.1}];
  for (const {s0, s1, top} of runs) {
    const n = Math.max(1, Math.round((s1 - s0) / 8.2)), d = (s1 - s0) / n;
    for (let k = 0; k < n; k++) {
      const a = s0 + k * d, z = a + d, F = chord(a, z), foot = s0 === 188 && a > 236, X = face(F, 0, foot ? 9.3 : BASE, foot ? PROFILED : BRICK); wall(b, F, X.y1, top, STEEL); feet(b, X, a, z, foot);
      const p = park(a), q = park(z), R = face(fr(q, p), 0, top, BRICK); parkSide(b, R, (z + a) / 2 / END * PC[PC.length - 1], top, k);
      capUp(b, [rail(a), rail(z), q, p], top, FLAT);
    }
    for (const s of [0, 1]) { const v = s ? s1 : s0; const Z = face(s ? fr(rail(v), park(v)) : fr(park(v), rail(v)), 0, top, BRICK); if (v === END) for (const k of [0.1, 0.27, 0.51, 0.76, 0.92]) for (let y = 1.3; y < top - 1.5; y += 3.05) opening(b, Z, Z.len * k, y, 1.4, 2.1, {depth: 0.16, edge: 0});
      if (v === 35.7 || v === 188) { const low = 18.3; if (top > low) for (let y = low + 0.6; y + 2.4 < top; y += H) for (const k of [0.13, 0.38, 0.63, 0.88]) opening(b, Z, Z.len * k, y, k < 0.2 || k > 0.6 && k < 0.7 ? 2.5 : 1.35, 2.2, {depth: 0.16, edge: 0}); } }
  }
  teeth(b, 1.1, 35.5, BASE, 7, H, [13.4, 19.6, BASE + 2 * H, BASE + 5 * H]); teeth(b, 35.9, 187.8, BASE + 0.04, 5, 2.975, [99.5, 110, BASE, BASE + 3 * H]); teeth(b, 188.2, 237.5, BASE, 8, H, [191, 197.2, BASE + H, BASE + 4 * H]); teeth(b, 237.5, 271.6, 9.3, 6, H, undefined, true); teeth(b, 272.6, END - 0.9, BASE, 6, 3.3);
  for (const [s0, s1, y0, y1, c] of [[13.4, 19.6, BASE + 2 * H, BASE + 5 * H, SCREEN], [99.5, 110, BASE, BASE + 3 * H, GREEN], [191, 197.2, BASE + H, BASE + 4 * H, SCREEN]] as [number, number, number, number, Col][]) { const F = chord(s0, s1), n = Math.round(F.len / 2.1); slab(b, F.f, F.len / 2, y0, F.len, y1 - y0, 0.1, SCREEN, 0.02); if (c === GREEN) for (const t of [0.12, 0.34]) slab(b, F.f, F.len * t, y0 + 0.2, 1.3, y1 - y0 - 0.4, 0.04, GREEN, 0.12); for (let k = 0; k <= n; k++) slab(b, F.f, F.len * k / n, y0, 0.06, y1 - y0, 0.09, STEEL, 0.12); for (let y = y0 + H; y < y1 - 1; y += H) slab(b, F.f, F.len / 2, y, F.len, 0.06, 0.05, STEEL, 0.18); }
}
/** Ground floor of one stretch of the railway side. */
function feet(b: BuildingTools, X: Face, a: number, z: number, profiled: boolean) {
  const inside = (p: number, q: number) => p >= a - 0.01 && q <= z + 0.01;
  if (profiled) { for (let k = 1; k < 7; k++) slab(b, X.f, X.len / 2, k * 1.3, X.len, 0.07, 0.05, STEEL); for (const t of [0.02, 0.5]) slab(b, X.f, X.len * t + 0.1, 0, 0.1, 9.2, 0.09, STEEL); return; }
  const L = X.len, halls: [number, number, Col, Col][] = [[14, 19, BLUE, DARK], [57.5, 64, ORANGE, ORANGE], [64.5, 70, DARK, ORANGE], [100, 107, GREEN, DARK], [146, 152, PINK, ORANGE], [153, 158.5, DARK, DARK], [229.5, 235.5, GREEN, PINK]], mine = halls.filter(h => h[0] < z - 0.4 && h[1] > a + 0.4);
  const free = (p: number, q: number) => !mine.some(h => h[0] - 0.4 < q && h[1] + 0.4 > p);
  for (const [p, q, c, e] of mine) { const u = Math.max(p, a + 0.15), v = Math.min(q, z - 0.15), n = Math.max(1, Math.round((v - u) / 1.6)), w = (v - u) / n; if (v - u < 0.9) continue; for (let k = 0; k < n; k++) { const s = Math.round((u + k * w - p) / 1.6); opening(b, X, u - a + (k + 0.5) * w, 0.05, w - 0.02, 2.75, {depth: 0.5, edge: 0.06, frame: WOOD, back: s % 3 === 0 ? c : s % 3 === 1 ? 'glass' : e}); } }
  const wood = a < 57 && a > 19 || a > 197 && a < 229, small = a > 271;
  for (const [t0, t1] of (small ? [[0.1, 0.24], [0.27, 0.41], [0.6, 0.74], [0.77, 0.91]] : [[0.1, 0.42], [0.58, 0.9]]) as Row[]) { const p = t0 * L, q = t1 * L; if (!free(a + p, a + q) || !inside(a + p, a + q)) continue; if (wood) { opening(b, X, (p + q) / 2, 0.15, q - p + 0.4, 2.7, {depth: 0.14, edge: 0, back: WOOD}); for (let k = 1; k < 6; k++) ledgeStrip(b, X.f, (p + q) / 2, 0.15 + k * 0.45, q - p + 0.36, 0.05, 0.06, DARK, -0.14); } else opening(b, X, (p + q) / 2, small ? 0.6 : 0.15, q - p, small ? 2 : 2.7, {depth: 0.2, edge: 0.08, frame: WOOD, cols: small ? 2 : 3}); }
}

export function buildFunenpark427(b: BuildingTools, decal: Decal) { resetFaces(); south(b, decal); railway(b); flushFaces(b); }
