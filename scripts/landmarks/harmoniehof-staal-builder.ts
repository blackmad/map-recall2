/**
 * Harmoniehof, the block by J.F. Staal jr. (1922-24, rijksmonument 505677) on the Joh. M. Coenenstraat, Bronckhorststraat and Bartholomeus
 * Ruloffsstraat, rebuilt from the municipal street panoramas of 2025. A U of three wings on the BAG outline (harmoniehof-staal-footprints.json):
 *  - Coenenstraat (tram side): tan brick over a dark ground storey, an even grid of white two-light windows, pale yellow window groups below, and
 *    five stair bays: a raised brick box with a hollow front, a blue steel-and-glass stair light down its middle and a white canopy over two oak doors;
 *  - its south-west end: a round brick corner tower over a cut-back corner window, a cream ribbon of windows along the first floor, a round dark
 *    corner base with a cream garden room on it, and a tall closed end wall;
 *  - Bronckhorststraat: grey-brown brick under a red-brown top storey, a shallow round stair bay over the oak double doors;
 *  - Bartholomeus Ruloffsstraat: seven round stair towers on white rings, each with white ladder lights on its flanks, a corbelled box with a
 *    window beside it, a cream lintel over the recessed door and a loggia on the second floor.
 * Plan frame (s, d): s runs along the long wings from the Bronckhorststraat front, d from the Ruloffsstraat front to the Coenenstraat.
 * The court fronts cannot be seen from any street: plain windows, inferred.
 */
import type {BuildingTools} from './cultural-builders';
import {band, face, flushFaces, ledgeStrip, opening, planFrame, resetFaces, slab, sub, wall, type Col, type Face, type FR, type P2} from './modern-front-kit';

const LEN = 121.2, NW_D = 12, SE_D0 = 38, SE_D = 48.6, SE_END = 120.8, WEST_S = 9.9, FWD = 49.7;
const EAVES = 13.2, HIGH = 14;
/** Storey rows: sill, head. Ground, first, second, third. */
const G: P2 = [1.3, 2.9], F1: P2 = [4.1, 6.05], F2: P2 = [7.3, 9.2], F3: P2 = [10.5, 12.05];
const seq = (from: number, step: number, n: number) => Array.from({length: n}, (_, k) => from + k * step);

export function buildHarmoniehofStaal(_w: number, _d: number, b: BuildingTools): void {
  const {fr, capUp, capDown, prism} = planFrame([-24.7, 9.8], [0.8286, -0.5599], [0.5599, 0.8286]);
  resetFaces();

  /** White two-light window: casements under a transom; on the top storey a hopper over them. */
  const win = (F: Face, t: number, [y0, y1]: P2, w = 1.12, o: {frame?: Col; cols?: number; plain?: boolean} = {}) => {
    const h = y1 - y0;
    opening(b, F, t, y0, w, h, {depth: 0.15, cols: o.cols ?? 2, edge: o.plain ? 0.08 : 0.11, bar: 0.07, frame: o.frame ?? 'frame', bars: o.plain ? [] : [h > 1.7 ? h * 0.63 : h * 0.72]});
  };
  /** Closed volume on a ring in (s, d), walls between two heights, roof and underside. */
  const block = (ring: P2[], y0: number, y1: number, c: Col, roof: Col, under?: Col, skip: number[] = []) => { prism(b, ring, y0, y1, c, roof, skip); if (under) capDown(b, ring, y0, under); };
  /** Ring of a round tower with its centre at (s, d). */
  const disc = (s: number, d: number, r: number, n = 18): P2[] => Array.from({length: n}, (_, k) => { const a = -2 * Math.PI * k / n; return [s + r * Math.cos(a), d + r * Math.sin(a)]; });
  /** A frame on a round tower: `turn` radians from the front's normal towards the viewer's right. */
  const tangentAt = (F: FR, t: number, o: number, r: number, turn: number): FR => {
    const {origin, tangent: u, n} = F.f, c = Math.cos(turn), k = Math.sin(turn);
    return {f: {origin: [origin[0] + u[0] * (t + r * k) + n[0] * (o + r * c), origin[1] + u[1] * (t + r * k) + n[1] * (o + r * c)], tangent: [u[0] * c - n[0] * k, u[1] * c - n[1] * k], n: [n[0] * c + u[0] * k, n[1] * c + u[1] * k]}, len: 1};
  };
  /** White ladder light: a tall white frame with a stack of small dark panes. */
  const ladder = (F: FR, y0: number, y1: number) => {
    slab(b, F.f, 0, y0, 0.86, y1 - y0, 0.2, 'stone', -0.08);
    const n = Math.round((y1 - y0 - 0.3) / 0.36), p = (y1 - y0 - 0.3) / n;
    for (let k = 0; k < n; k++) ledgeStrip(b, F.f, 0, y0 + 0.2 + k * p, 0.56, p - 0.11, 0.05, 'glass', 0.12);
  };
  const oak = (F: Face, t: number, w: number, y0: number, h: number, leaves: number) => {
    opening(b, F, t, y0, w, h, {depth: 0.12, back: 'copper', frame: 'ochre', edge: 0.09, cols: leaves, bar: 0.08});
    for (let k = 0; k < leaves; k++) { const x = t - w / 2 + w * (k + 0.5) / leaves; slab(b, F.f, x, y0 + h * 0.42, w / leaves * 0.5, h * 0.34, 0.06, 'greyBrick', -0.12); }
  };

  // ================= Bartholomeus Ruloffsstraat: seven round towers
  const N = fr([LEN, 0], [0, 0]);
  const nBase = face(N, 0, 1.25, 'greyBrick'), nMid = face(N, 1.25, 9.9, 'bronze'), nTop = face(N, 9.9, EAVES, 'red');
  const cs = seq(8.65, 17.3, 7);
  const columnsN: number[] = [];
  for (const c of [cs[0] - 17.3, ...cs]) for (let k = 0; k < 7; k++) { const t = c + 3.15 + 1.63 * k; if (t > 0.8 && t < LEN - 1.6) columnsN.push(t); }
  const loggia = (t: number) => cs.some(c => Math.abs(t - c - 3.15) < 0.01);
  for (const t of columnsN) {
    win(nMid, t, G, 1.12, {frame: 'ochre'}); win(nMid, t, F1);
    win(nTop, t, F3, 1.05);
    if (!loggia(t)) win(nMid, t, F2);
  }
  for (const c of cs) {
    const tc = c + 0.45, o0 = -0.15, r = 1.65;
    // tower: white ring, brick shaft, dark coping
    const ringAt = (rad: number, n = 18): P2[] => disc(LEN - tc, 0.15, rad, n);
    block(ringAt(r + 0.1), 4.24, 4.46, 'stone', 'stone', 'stone');
    block(ringAt(r), 4.46, 14.95, 'bronze', 'pink');
    block(ringAt(r + 0.07), 14.95, 15.07, 'slate', 'slate', 'slate');
    ladder(tangentAt(N, tc, o0, r, -0.86), 4.62, 7.85);
    ladder(tangentAt(N, tc, o0, r, 0.86), 9.3, 13.9);
    // the corbelled box with its window, a cream coping and foot
    const x0 = c - 3.4, x1 = c - 0.95, out = 0.85, s0 = LEN - x1, s1 = LEN - x0;
    const front = face(fr([s1, -out], [s0, -out]), 3.72, 8.3, 'bronze');
    wall(b, fr([s1, 0], [s1, -out]), 3.72, 8.3, 'bronze'); wall(b, fr([s0, -out], [s0, 0]), 3.72, 8.3, 'bronze');
    opening(b, front, 1.5, 5.0, 1.35, 1.95, {depth: 0.15, edge: 0.1, cols: 3, rows: 4, bar: 0.06});
    band(b, N, x0 - 0.06, x1, 8.3, 8.46, out + 0.06, 'stone');
    band(b, N, x0 - 0.06, x1, 3.44, 3.72, out + 0.05, 'stone');
    band(b, N, x1, c + 2.2, 3.44, 3.62, 0.3, 'stone', [false, true]);
    // white corner light over the box, a window over that
    opening(b, nMid, c - 2.2, 8.56, 1.7, 1.24, {depth: 0.15, edge: 0.12, cols: 3, rows: 3, bar: 0.06});
    win(nTop, c - 2.2, F3, 1.05);
    // ground window under the box, the recessed oak door beside it
    win(nMid, c - 2.05, G, 1.15, {frame: 'ochre'});
    nBase.holes.push({t0: c - 0.95, t1: c + 1.25, y0: 0, y1: 1.25, depth: 0.95, back: null});
    nMid.holes.push({t0: c - 0.95, t1: c + 1.25, y0: 1.25, y1: 3.36, depth: 0.95, back: null, reveal: 'greyBrick'});
    const inner = face(sub(N, c - 0.95, 2.2, -0.95), 0, 3.36, 'greyBrick');
    oak(inner, 1.45, 1.1, 0.14, 2.3, 1); opening(b, inner, 1.45, 2.52, 1.1, 0.6, {depth: 0.12, frame: 'ochre', edge: 0.08});
    slab(b, inner.f, 1.1, 0, 2.2, 0.12, 0.98, 'stone');
    // second-floor loggia against the tower
    nMid.holes.push({t0: c + 2.3, t1: c + 3.95, y0: 7.9, y1: 9.7, depth: 1.0, back: null});
    const lg = face(sub(N, c + 2.3, 1.65, -1.0), 7.9, 9.7, 'stone'); opening(b, lg, 0.95, 7.95, 1.0, 1.55, {depth: 0.1, edge: 0.09});
  }

  // ================= Bronckhorststraat
  const W = fr([0, 0], [0, 41.4]);
  const wBase = face(W, 0, 1.25, 'greyBrick'), wMid = face(W, 1.25, 9.9, 'bronze'), wTop = face(W, 9.9, EAVES, 'red');
  const wc = 20.25;
  const colsW = [...seq(2.0, 1.55, 10), ...seq(25.1, 1.55, 9)];
  for (const t of colsW) { win(wMid, t, G, 1.12, {frame: 'ochre'}); win(wMid, t, F1); win(wMid, t, F2); win(wTop, t, F3, 1.05); }
  for (const t of [17.45, 23.3]) { win(wMid, t, F1, 1.5, {cols: 3}); win(wMid, t, F2, 1.5, {cols: 3}); win(wTop, t, F3, 1.05); }
  win(wMid, 17.45, G, 1.12, {frame: 'ochre'}); win(wMid, 23.3, G, 1.12, {frame: 'ochre'});
  // stair bay: a shallow curve from over the doors to above the roof
  const bow = (r: number): P2[] => { const h = 1.75 + r, p = 0.62 + r, R = (h * h + p * p) / (2 * p), a = Math.asin(h / R); return [...Array.from({length: 7}, (_, k) => { const g = -a + 2 * a * k / 6; return [-(R * Math.cos(g) - (R - p)), wc + R * Math.sin(g)] as P2; }), [0.6, wc + h], [0.6, wc - h]]; };
  const bay = bow(0), yb = 3.3;
  block(bay, yb, 14.6, 'bronze', 'pink', 'bronze', [2, 3]); block(bow(0.06), 14.6, 14.72, 'slate', 'slate', 'slate');
  for (const i of [2, 3]) {
    const f = face(fr(bay[i], bay[i + 1]), yb, 14.6, 'bronze');
    if (i === 2) for (const y of [4.75, 7.75, 10.75]) opening(b, f, f.len / 2 + 0.02, y, f.len - 0.1 > 0.62 ? 0.62 : f.len - 0.1, 0.8, {depth: 0.12, edge: 0.07, cols: 2, bar: 0.05});
  }
  band(b, W, wc - 1.9, wc + 1.9, 3.08, 3.3, 0.3, 'greyBrick');
  wBase.holes.push({t0: wc - 1.75, t1: wc + 1.75, y0: 0, y1: 1.25, depth: 0.7, back: null}); wMid.holes.push({t0: wc - 1.75, t1: wc + 1.75, y0: 1.25, y1: 3.0, depth: 0.7, back: null, reveal: 'greyBrick'});
  const wIn = face(sub(W, wc - 1.75, 3.5, -0.7), 0, 3.0, 'greyBrick'); oak(wIn, 1.75, 2.1, 0.12, 2.3, 2); slab(b, wIn.f, 1.75, 0, 3.5, 0.1, 0.72, 'stone');
  // the closed end: two small stair lights and a door
  for (const y of [4.6, 7.7]) opening(b, wMid, 40.45, y, 0.7, 1.0, {depth: 0.12, edge: 0.09});
  opening(b, wMid, 40.4, 1.25, 1.1, 1.1, {depth: 0.2, back: 'copper', frame: 'ochre', edge: 0.08}); wBase.holes.push({t0: 39.85, t1: 40.95, y0: 0.1, y1: 1.25, depth: 0.2, back: 'copper'});
  // round red-brown corner pier shared with the Ruloffsstraat
  block(disc(0.5, 0.5, 0.82, 16), 3.1, EAVES + 0.02, 'red', 'pink', 'red');

  // ================= south-west corner: closed end wall, round tower, low blocks
  const lowS = 2.5;
  const endWall = fr([lowS, 41.4], [lowS, 48.5]);
  wall(b, endWall, 0, HIGH, 'bronze');
  wall(b, fr([0, 41.4], [lowS, 41.4]), 0, EAVES, 'red');
  // raised parapet over the end wall
  block([[lowS, 47.4], [lowS + 1.4, 47.4], [lowS + 1.4, 41.4], [lowS, 41.4]], EAVES, HIGH, 'bronze', 'pink', undefined, [3]);
  wall(b, fr([lowS, 47.4], [lowS + 1.4, 47.4]), EAVES, HIGH, 'bronze');
  const drum = disc(3.6, FWD - 1.25, 1.22, 20);
  block(drum, 2.95, HIGH + 0.05, 'bronze', 'pink', 'stone'); block(disc(3.6, FWD - 1.25, 1.28, 20), HIGH + 0.05, HIGH + 0.17, 'slate', 'slate', 'slate');
  // two-storey block in front of the end wall
  const lb = [[0, 45.7], [lowS, 45.7], [lowS, 41.4], [0, 41.4]] as P2[];
  prism(b, lb, 0, 6.85, 'bronze', 'pink', [1, 2, 3]);
  const lbF = face(fr([0, 41.4], [0, 45.7]), 0, 6.85, 'bronze'); win(lbF, 3.2, G, 1.12, {frame: 'ochre'});
  band(b, lbF, 0, 4.3, 6.85, 6.95, 0.05, 'slate');
  // dark round corner base, cream edge, garden room
  const round = (g: number): P2[] => { const r = 1.5 + g; return [[-g, 45.7], ...Array.from({length: 7}, (_, k) => { const a = Math.PI - k * Math.PI / 12; return [1.5 + r * Math.cos(a), FWD - 1.5 + r * Math.sin(a)] as P2; }), [lowS, FWD + g], [lowS, 45.7]]; };
  block(round(0), 0, 3.6, 'greyBrick', 'pink'); block(round(0.1), 3.6, 3.92, 'stone', 'pink', 'stone');
  const gr: P2[] = [[0.75, 46.3], [0.75, 48.95], [lowS, 48.95], [lowS, 46.3]];
  const grW = face(fr(gr[0], gr[1]), 3.92, 5.55, 'stone'), grS = face(fr(gr[1], gr[2]), 3.92, 5.55, 'stone');
  opening(b, grW, grW.len / 2, 4.2, 2.35, 1.05, {depth: 0.1, edge: 0.06, cols: 4, rows: 2, bar: 0.06}); opening(b, grS, grS.len / 2, 4.2, 1.4, 1.05, {depth: 0.1, edge: 0.06, cols: 2, rows: 2, bar: 0.06});
  wall(b, fr(gr[3], gr[0]), 3.92, 5.55, 'stone'); capUp(b, gr, 5.55, 'stone');
  slab(b, grW.f, grW.len / 2, 5.55, 2.8, 0.16, 1.0, 'stone', -0.9);

  // ================= Joh. M. Coenenstraat
  const S = fr([lowS, SE_D], [SE_END, SE_D]), at = (s: number) => s - lowS;
  const STEP = 18.6, SPLIT = 19.55, sc = seq(18.0, 22.82, 5), P = 1.523;
  const sDark = face(sub(S, at(SPLIT), SE_END - SPLIT), 0, 2.75, 'greyBrick'), sUp = face(sub(S, at(SPLIT), SE_END - SPLIT), 2.75, EAVES, 'brick'), sWest = face(sub(S, 0, at(SPLIT)), 0, EAVES, 'bronze');
  const u = (s: number) => s - SPLIT;
  // window grid
  const grid: number[] = []; for (const c of sc) for (let j = -7; j <= 7; j++) grid.push(c + (j + 0.5) * P);
  for (const s of grid) {
    if (s < 5.6 || s > SE_END - 0.9) { if (s > 4.6 && s < 5.6) for (const r of [F2, F3]) win(sWest, at(5.25), r, 1.05); continue; }
    const over = sc.some(c => Math.abs(s - c) < 0.8), F = s < SPLIT ? sWest : sUp, t = s < SPLIT ? at(s) : u(s);
    win(F, t, F3, 1.08);
    if (over) { opening(b, F, t, 8.72, 1.0, 0.62, {depth: 0.13, edge: 0.09, cols: 2, bar: 0.06}); continue; }
    win(F, t, F2, 1.12);
    if (s > SPLIT) win(F, t, F1, 1.12);
  }
  // ground storey: small window beside each stair bay, a long group with cream boards, then a four-light one
  sc.forEach((c, i) => [-1, 1].forEach(k => {
    if (i === 0 && k < 0) return;
    const T = (x: number) => u(c + k * x), light = (x: number, w: number, o: object) => opening(b, sDark, T(x), 0.95, w, 1.7, {depth: 0.15, frame: 'ochre', edge: 0.1, bar: 0.08, ...o});
    opening(b, sDark, T(2.45), 1.3, 1.1, 1.3, {depth: 0.15, frame: 'ochre', edge: 0.1, rows: 3, bar: 0.07});
    light(5.25, 3.4, {cols: 8, bars: [1.2]});
    for (const p of [-0.85, 0.85]) slab(b, sDark.f, T(5.25) + p, 1.05, 0.44, 1.5, 0.07, 'ochre', -0.15);
    if (!(i === 4 && k > 0)) light(9.1, 2.0, {cols: 4, bars: [1.2]});
  }));
  // stair bays
  sc.forEach((c, i) => {
    const hw = 1.36, out = 0.62, y0 = 2.72, y1 = 8.45, d = SE_D;
    const zone = i === 0 ? 'bronze' : 'brick';
    const hollow: P2[] = Array.from({length: 7}, (_, k) => { const x = -1 + k / 3; return [c + x * (hw - 0.22), d + out - 0.34 * (1 - x * x)]; });
    const ring: P2[] = [[c - hw, d], [c - hw, d + out], ...hollow, [c + hw, d + out], [c + hw, d]];
    const yb0 = i === 0 ? 6.0 : y0; // the first bay stands behind the ribbon window
    block(ring, yb0, y1, zone, 'pink', zone, [ring.length - 1]);
    if (i === 0) return;
    // the blue stair light, its flanks in grey bars: a stack of narrow panes between steel bars
    const bl = c - 0.5, br = c + 0.5, dF = d + 1.06, n = 14, p = 4.3 / n, L: P2[] = [[bl, dF], [br, dF], [br, d + 0.2], [bl, d + 0.2]];
    prism(b, L, 2.05, 6.9, 'blue', 'blue', [0, 2]); capDown(b, L, 2.05, 'blue');
    opening(b, face(fr(L[0], L[1]), 2.05, 6.9, 'blue'), 0.5, 2.5, 0.88, 4.3, {depth: 0.14, cols: 2, rows: n, frame: 'blue', edge: 0.05, bar: 0.08});
    for (const turn of [-1, 1]) { const f = turn < 0 ? fr([c - 0.5, d + 0.59], [c - 0.5, d + 1.06]) : fr([c + 0.5, d + 1.06], [c + 0.5, d + 0.59]); for (let k = 0; k < n; k++) ledgeStrip(b, f.f, f.len / 2, 2.55 + k * p, f.len - 0.12, p - 0.1, 0.05, 'slate'); }
    // canopy with turned-up ends, oak doors in a recess
    for (const k of [-1, 1]) { slab(b, S.f, at(c) + k * 1.14, 2.42, 1.26, 0.24, 0.95, 'stone'); slab(b, S.f, at(c) + k * 1.92, 2.42, 0.36, 0.42, 0.62, 'stone'); }
    sDark.holes.push({t0: u(c) - 1.3, t1: u(c) + 1.3, y0: 0, y1: 2.36, depth: 0.55, back: null});
    const inn = face(sub(S, at(c) - 1.3, 2.6, -0.55), 0, 2.36, 'greyBrick'); oak(inn, 0.66, 1.05, 0.14, 2.05, 1); oak(inn, 1.94, 1.05, 0.14, 2.05, 1);
    slab(b, inn.f, 1.3, 0, 2.6, 0.12, 0.62, 'stone');
  });
  // forward ground block with the ribbon window
  const fw0 = lowS, Z = fr([fw0, FWD], [STEP, FWD]);
  face(Z, 0, 0.75, 'greyBrick'); const zUp = face(Z, 0.75, 4.05, 'bronze');
  wall(b, fr([STEP, FWD], [STEP, SE_D]), 0, 6.0, 'bronze'); wall(b, fr([fw0, 48.5], [fw0, FWD]), 0, 2.95, 'greyBrick');
  wall(b, fr([fw0, SE_D], [fw0, FWD]), 2.95, 6.0, 'bronze');
  capUp(b, [[fw0, FWD], [STEP, FWD], [STEP, SE_D], [fw0, SE_D]], 6.0, 'slate');
  opening(b, zUp, 0.95, 0.95, 1.35, 1.85, {depth: 0.15, frame: 'ochre', edge: 0.1, cols: 2, rows: 4, bar: 0.07});
  for (const s of seq(6.0, 1.62, 8)) win(zUp, s - fw0, [0.95, 2.75], 1.12, {frame: 'ochre'});
  band(b, Z, 3.0, Z.len, 0.75, 0.88, 0.1, 'ochre');
  const rib0 = 4.95 - fw0, rib1 = STEP - fw0 + 0.1, R = sub(Z, rib0, rib1 - rib0, 0.1), ribF = face(R, 4.05, 5.85, 'ochre');
  wall(b, fr([4.95, FWD], [4.95, FWD + 0.1]), 4.05, 5.85, 'ochre'); wall(b, fr([STEP + 0.1, FWD + 0.1], [STEP + 0.1, FWD]), 4.05, 5.85, 'ochre');
  capDown(b, [[4.95, FWD + 0.1], [STEP + 0.1, FWD + 0.1], [STEP + 0.1, FWD], [4.95, FWD]], 4.05, 'ochre');
  band(b, Z, rib0 - 0.08, rib1 + 0.08, 5.85, 5.98, 0.4, 'slate');
  const nr = 9, pr = R.len / nr; for (let k = 0; k < nr; k++) opening(b, ribF, (k + 0.5) * pr, 4.4, pr - 0.34, 1.15, {depth: 0.16, frame: 'ochre', edge: 0.06, cols: 2, rows: 3, bar: 0.07});
  face(sub(Z, 0, rib0), 4.05, 6.0, 'bronze'); face(sub(Z, rib0, Z.len - rib0), 5.85, 6.0, 'bronze');
  // low round dark corner at the far end
  const far: P2[] = [[116.4, SE_D], ...Array.from({length: 7}, (_, k) => { const x = k / 6; return [116.7 + 4.05 * x, SE_D + 1.2 * Math.sin(Math.PI * (0.1 + 0.42 * x))] as P2; }), [120.75, SE_D]];
  block(far, 0, 2.62, 'greyBrick', 'pink', undefined, [far.length - 1]); block(far.map(([s, d]) => [s, d > SE_D ? d + 0.08 : d] as P2), 2.62, 2.86, 'stone', 'pink', 'stone', [far.length - 1]);

  // ================= ends and court (not visible from a street)
  const plainWall = (p: P2, q: P2, c: Col, cols: number[], rows: P2[] = [G, F1, F2, F3]) => { const F = face(fr(p, q), 0, EAVES, c); for (const t of cols) for (const r of rows) win(F, t, r, 1.3, {plain: true}); };
  const every = (len: number, step: number) => { const n = Math.floor((len - 1.5) / step); return seq((len - (n - 1) * step) / 2, step, n); };
  plainWall([SE_END, SE_D], [SE_END, SE_D0], 'brick', []);
  plainWall([LEN, NW_D], [LEN, 0], 'bronze', []);
  plainWall([SE_END, SE_D0], [WEST_S, SE_D0], 'brick', every(SE_END - WEST_S, 3.8));
  plainWall([WEST_S, SE_D0], [WEST_S, NW_D], 'bronze', every(SE_D0 - NW_D, 3.6));
  plainWall([WEST_S, NW_D], [LEN, NW_D], 'bronze', every(LEN - WEST_S, 3.8));

  // ================= roofs
  capUp(b, [[0, 41.4], [lowS, 41.4], [lowS, SE_D], [SE_END, SE_D], [SE_END, SE_D0], [WEST_S, SE_D0], [WEST_S, NW_D], [LEN, NW_D], [LEN, 0], [0, 0]], EAVES, 'pink');
  const coping = (F: FR, t0: number, t1: number) => slab(b, F.f, (t0 + t1) / 2, EAVES - 0.02, t1 - t0, 0.13, 0.4, 'slate', -0.34);
  coping(S, 2.35, S.len);
  let from = 0; for (const c of cs) { coping(N, from, c - 1.12); from = c + 2.02; } coping(N, from, LEN - 1.4);
  coping(W, 1.4, wc - 1.78); coping(W, wc + 1.78, 41.4);
  // the set-back drying lofts behind the towers and over the Coenenstraat stairs, and the white roof domes
  block([[7.6, NW_D - 0.35], [LEN - 0.3, NW_D - 0.35], [LEN - 0.3, 7.4], [7.6, 7.4]], EAVES, 15.4, 'bronze', 'pink');
  for (const c of sc) {
    block([[c - 3, 44], [c + 3.6, 44], [c + 3.6, 38.4], [c - 3, 38.4]], EAVES, 15.4, 'brick', 'pink');
    for (const x of [-1.1, 1.6]) block(disc(c + x, 46.2, 0.75, 10), EAVES, 14.1, 'stone', 'stone');
  }
  flushFaces(b);
}
