/**
 * Gratama's villa park, Mozartkade 1-17 (J. Gratama, 1926), rebuilt from the municipal street panoramas of July 2025. Rows and a villa of
 * two brick storeys on the BAG outline (gratama-mozartkade-footprints.json), eaves and ridges from 3DBAG:
 *  - a bell-shaped tiled roof: a steep dark-red skirt over a deep white boxed eaves, a flatter weathered slope to the ridge, big chimneys on
 *    the party walls, and low white dormers with rows of small lights;
 *  - at the row ends bell gables under a broad white bargeboard, two small lights between white scrolled plates, a brick terrace below;
 *  - white casements under a row of small top lights, light brick lines between the upper ones, wide four-light windows and black doors
 *    under long white canopies on the ground floor;
 *  - a brick bow with a terrace on the corner of the kade, a villa under a hipped roof, garages with white diamonds on their doors.
 * Fronts were rectified onto the BAG walls; places are metres from the viewer's left. The garden sides cannot be seen from a street: inferred.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {upwardRoofPlane} from './house-geometry';
import {Front, outline, rect, roof, type Col, type Hole, type P2} from './masonry-front-kit';

type P3 = [number, number, number];
const BRICK: Col = 'brick', UPPER: Col = 'bronze', LINE: Col = 'pink', BAND: Col = 'ochre', WHITE: Col = 'stone', SKIRT: Col = 'red', TILE: Col = 'slate', DOOR: Col = 'copper', LEAD: Col = 'concrete';
const EAVE = 6.6, FLOOR = 4.45, KNEE = 8.5, OVER = 0.55;
/** Storey rows (sill, head). */
const G: P2 = [0.95, 3.1], U: P2 = [4.68, 6.36];

/** Corners of the BAG plan used below (native metres). */
const P: Record<number, P2> = {
  0: [60, 12.4], 1: [51.29, 19.55], 2: [61.86, 32.6], 3: [59.63, 34.38], 4: [63.98, 39.79], 5: [66.19, 38.01], 9: [69.52, 39.88], 10: [74.48, 46.04], 11: [75.56, 46.05], 12: [77.5, 44.49], 13: [77.67, 43.37],
  14: [81.56, 40.26], 15: [80.33, 38.72], 16: [80.82, 38.32], 17: [79.76, 37.01], 18: [80.02, 35.91], 19: [78.27, 33.76], 20: [77.3, 33.63], 21: [77.14, 33.75],
  22: [-12.67, -19.42], 23: [-0.21, -15.67], 24: [-0.86, -13.49], 25: [1.98, -12.64], 26: [3.24, -16.82], 27: [8.93, -15.12], 28: [8.52, -13.76], 29: [11.34, -12.89], 30: [12.07, -15.28],
  31: [26.87, -10.84], 32: [30, -6.95], 33: [28.07, -5.4], 34: [34.23, 2.29], 35: [35.47, 1.29], 36: [38.66, 5.27], 37: [40.5, 3.79], 38: [41.75, 5.35], 39: [49.38, -0.78], 40: [35.53, -18.02],
  41: [35.67, -18.1], 42: [35.52, -18.94], 43: [35.03, -20.03], 44: [34.32, -20.68], 45: [33.65, -21], 46: [32.43, -21.09], 47: [31.38, -20.81], 48: [31.32, -20.6], 49: [5.63, -28.3], 50: [3.46, -21.03], 51: [-10.91, -25.32],
  52: [36.52, 10.59], 53: [34.36, 12.3], 54: [34.77, 12.82], 57: [30.62, 15.54], 58: [35.3, 21.44], 59: [33.35, 23], 60: [37.69, 28.47], 61: [39.64, 26.9], 63: [40.44, 26.87], 66: [43.95, 24.38], 67: [46.11, 22.67], 68: [45.7, 22.15], 69: [48.46, 19.96],
  70: [39.7, 8.91], 71: [36.93, 11.11],
  72: [-34.9, -32.34], 73: [-29.13, -30.62], 76: [-29.76, -29.32], 77: [-22.96, -27.23], 78: [-23.71, -24.78], 79: [-21, -23.96], 80: [-20.58, -25.34], 81: [-15.72, -23.87], 82: [-15.01, -26.2], 83: [-12.92, -25.57], 84: [-10.01, -35.07],
  85: [-26.07, -39.93], 86: [-25.81, -40.88], 87: [-33.08, -43.05], 88: [-35.79, -33.98],
  89: [-54.83, -48.46], 90: [-62.34, -42.61], 91: [-55.45, -33.77], 92: [-49.98, -38.03], 93: [-48.63, -38.78], 94: [-44.51, -37.55], 95: [-44.13, -38.83], 96: [-37.98, -37.07], 97: [-36.24, -42.93],
};

export function buildGratamaMozartkade(_w: number, _d: number, b: BuildingTools): void {
  const fr = (p: P2, q: P2) => new Front(b, p, q);
  const shape = (pts: P2[]) => new T.Shape(pts.map(p => new T.Vector2(...p)));
  const cap = (pts: P2[], y: number, c: Col) => b.add(upwardRoofPlane(shape(pts), y), c);
  const tri = (pts: P3[], c: Col) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts.flat(), 3)); g.computeVertexNormals(); b.add(g, c); };
  const quad = (p: P3, q: P3, r: P3, s: P3, c: Col) => tri([p, q, r, p, r, s], c);

  // ================= openings
  type Kind = 'gate' | 'upper' | 'wide' | 'plain' | 'entry' | 'arch' | 'light';
  interface Win {h: Hole; k: Kind; n?: number}
  const at = (t: number, w: number, [y0, y1]: P2, k: Kind, n?: number): Win => ({h: {t, w, y0, y1}, k, n});
  const up = (...ts: number[]) => ts.map(t => at(t, 1.46, U, 'upper'));
  const wide = (t: number, w = 3.25, n = 4) => at(t, w, G, 'wide', n);
  const plain = (t: number, w = 1.2, r: P2 = G, n = 2) => at(t, w, r, 'plain', n);
  /** A front door between side lights, a row of small lights over its canopy. */
  const entry = (t: number): Win[] => [at(t, 2.3, [0.12, 2.62], 'entry'), at(t, 2.3, [2.84, 3.14], 'light', 9)];
  const window = (F: Front, {h, k, n = 2}: Win) => {
    const {t, w, y0, y1} = h, x0 = t - w / 2, x1 = t + w / 2, z = -0.14, e = 0.1;
    const post = (x: number, bw: number, a: number, d: number) => F.patch(x - bw / 2, x + bw / 2, a, d, z + 0.075, 'frame');
    if (k === 'arch') { F.face(outline(h), [], z, 'frame'); F.box(t - w / 2 + 0.1, t + w / 2 - 0.1, y0, y1 - 0.55, z, z + 0.05, DOOR); return; }
    if (k === 'gate') { F.patch(x0, x1, y0, y1, z, DOOR); F.box(t - 0.03, t + 0.03, y0, y1, z, z + 0.05, LEAD); return; }
    if (k === 'entry') {
      const lights = w > 2 ? [-1, 1].flatMap(q => [[0.95, 1.92], [2.0, y1 - 0.14]].map(([a, d]) => rect(t + q * 0.83 - 0.2, t + q * 0.83 + 0.2, a, d))) : [];
      if (lights.length) F.patch(x0, x1, y0, y1, z, 'glass');
      F.face(rect(x0, x1, y0, y1), [...lights, rect(t - 0.5, t + 0.5, y0 + 0.05, y1 - 0.12)], z + 0.06, 'frame'); F.box(t - 0.5, t + 0.5, y0, y1 - 0.12, z, z + 0.05, DOOR); F.box(t - 0.1, t + 0.1, 1.5, 2.1, z + 0.05, z + 0.09, WHITE);
      F.box(x0 - 0.1, x1 + 0.1, 0, y0 + 0.05, -0.13, 0.3, BAND); return;
    }
    F.patch(x0, x1, y0, y1, z, 'glass'); F.face(outline(h), [rect(x0 + e, x1 - e, y0 + e * (k === 'light' ? 0.4 : 1), y1 - e * (k === 'light' ? 0.4 : 1))], z + 0.07, 'frame');
    if (k === 'light') { for (let i = 1; i < n; i++) post(x0 + w * i / n, 0.06, y0 + 0.04, y1 - 0.04); return; }
    if (k === 'plain') { for (let i = 1; i < n; i++) post(x0 + w * i / n, 0.1, y0 + e, y1 - e); F.box(x0 - 0.06, x1 + 0.06, y0 - 0.09, y0, 0, 0.07, 'frame'); return; }
    // the row of small top lights over the casements
    const tr = y1 - (k === 'wide' ? 0.5 : 0.46), m = k === 'wide' ? n * 3 : Math.round(w / 0.29);
    F.patch(x0 + e, x1 - e, tr - 0.06, tr + 0.06, z + 0.08, 'frame');
    for (let i = 1; i < n; i++) post(x0 + w * i / n, 0.13, y0 + e, tr);
    for (let i = 1; i < m; i++) post(x0 + w * i / m, k === 'wide' && i % 3 === 0 ? 0.1 : 0.05, tr, y1 - e);
    const l = k === 'wide' && n === 1 ? 0 : 0.08;
    F.box(x0 - l, x1 + l, y0 - 0.1, y0, 0, 0.09, 'frame');
    if (k === 'wide') F.box(x0 - l, x1 + l, y1, y1 + 0.09, 0, 0.12, 'frame');
  };
  const cut = (F: Front, wins: Win[], t0: number, t1: number, y0: number, y1: number, c: Col) => {
    const ws = wins.filter(w => w.h.y0 >= y0 - 1e-6 && w.h.y1 <= y1 + 1e-6), rs = ws.map(w => outline(w.h));
    F.face(rect(t0, t1, y0, y1), rs, 0, c); rs.forEach((r, i) => { F.rim(r, -0.14, 0, c, true); window(F, ws[i]); });
  };
  /** A front: brown ground storey, stone course, darker upper storey with light brick lines between its windows. */
  const front = (F: Front, wins: Win[], o: {lines?: boolean; pipes?: number[]; canopies?: P2[]} = {}) => {
    cut(F, wins, 0, F.len, 0, FLOOR, BRICK); cut(F, wins, 0, F.len, FLOOR, EAVE, UPPER);
    const ups = wins.filter(w => w.h.y0 > FLOOR).sort((p, q) => p.h.t - q.h.t);
    F.box(0, F.len, FLOOR - 0.07, FLOOR + 0.1, 0, 0.07, BAND);
    if (o.lines !== false) { let t = 0.05; for (const w of [...ups, null]) { const e = w ? w.h.t - w.h.w / 2 - 0.12 : F.len - 0.05; if (e - t > 0.25) for (const y of [4.92, 5.26, 5.6, 5.94]) F.box(t, e, y, y + 0.06, 0, 0.05, LINE); t = w ? w.h.t + w.h.w / 2 + 0.12 : t; } }
    for (const [a, d] of o.canopies ?? []) F.box(a, d, 2.68, 2.8, 0, 1.05, WHITE);
    for (const t of o.pipes ?? []) F.box(t - 0.05, t + 0.05, 0, EAVE, 0.08, 0.18, LEAD);
  };

  // ================= the bell roof
  interface Seg {F: Front; D: number}
  type End = 'gable' | 'none';
  /** Half profile from the eaves up, [out of the wall, height]; the ridge lies half the depth in. */
  const HALF: P2[] = [[0.9, 6.95], [0.84, 7.6], [0.6, 8.1], [0, KNEE]], INNER: P2[] = [[0.42, EAVE], [0.4, 7.4], [0.18, 7.78], [-0.4, 8.12]];
  /**
   * The roof over a run of fronts, each with its own depth: corners are mitred, ends stand `OVER` past a gable. Draws the tiles, the white
   * boxed eaves front and back, and returns the plan corners of the walls below.
   */
  const bell = (segs: Seg[], ridge: number, ends: [End, End]) => {
    const line = (s: Seg, o: number): [P2, P2] => [s.F.at(0, o), s.F.at(s.F.len, o)];
    const meet = (p: Seg, q: Seg, op: number, oq: number): P2 => {
      const [a, e] = line(p, op), [c, d] = line(q, oq), ux = e[0] - a[0], uz = e[1] - a[1], vx = d[0] - c[0], vz = d[1] - c[1], k = ((c[0] - a[0]) * vz - (c[1] - a[1]) * vx) / (ux * vz - uz * vx);
      return [a[0] + ux * k, a[1] + uz * k];
    };
    /** Corner points of the line `o(segment)` out of the fronts, `past` metres beyond the ends. */
    const run = (o: (s: Seg) => number, past = 0): P2[] => { const l = segs.length, z = segs[l - 1]; return [segs[0].F.at(ends[0] === 'gable' ? -past : 0, o(segs[0])), ...segs.slice(1).map((s, i) => meet(segs[i], s, o(segs[i]), o(s))), z.F.at(z.F.len + (ends[1] === 'gable' ? past : 0), o(z))]; };
    const strip = (lo: P2[], hi: P2[], y0: number, y1: number, c: Col, flip = false) => { for (let i = 0; i + 1 < lo.length; i++) { const q: [P3, P3, P3, P3] = [[lo[i][0], y0, lo[i][1]], [lo[i + 1][0], y0, lo[i + 1][1]], [hi[i + 1][0], y1, hi[i + 1][1]], [hi[i][0], y1, hi[i][1]]]; if (flip) q.reverse(); quad(...q, c); } };
    for (const back of [false, true]) {
      const o = (x: number) => (s: Seg) => (back ? -s.D - x : x), P_ = (x: number) => run(o(x), OVER);
      for (let k = 0; k < 3; k++) strip(P_(HALF[k][0]), P_(HALF[k + 1][0]), HALF[k][1], HALF[k + 1][1], SKIRT, back);
      strip(P_(0), run(s => -s.D / 2, OVER), KNEE, ridge, TILE, back);
      strip(P_(0.9), P_(0.9), EAVE, 6.95, WHITE, back); strip(P_(0), P_(0.9), EAVE, EAVE, WHITE, back);
      strip(P_(0.98), P_(0.98), 6.85, 6.99, WHITE, back); strip(P_(0.98), P_(0.89), 6.99, 6.99, WHITE, back); strip(P_(0.9), P_(0.98), 6.85, 6.85, WHITE, back);
    }
    const rl = run(s => -s.D / 2, OVER); for (let i = 0; i + 1 < rl.length; i++) { const R = fr(rl[i], rl[i + 1]); R.prism(rect(0, R.len, ridge - 0.08, ridge + 0.1), -0.12, 0.12, SKIRT); }
    return {back: run(s => -s.D)};
  };
  /** A bell gable on the wall G (front to back or back to front, `D` deep): brick, two small lights, terrace doors and the white bargeboard. */
  const gable = (Q: Front, ridge: number, o: {wins?: Win[]; centre?: boolean; attic?: 'pair' | 'joined'; low?: Win[]} = {}) => {
    const D = Q.len, m = D / 2, ws = o.wins ?? [at(m - 2.55, 1.46, [4.6, 6.36], 'upper'), at(m + 2.55, 1.46, [4.6, 6.36], 'upper')];
    const slope = (ridge - KNEE) / m, attic = o.attic === 'joined' ? [at(m, 1.35, [8.72, 9.4], 'plain', 2)] : [-1.55, 1.55].map(d => at(m + d, 0.72, [8.65, 9.35], 'plain', 2));
    cut(Q, o.low ?? [], 0, D, 0, FLOOR, BRICK); cut(Q, ws, 0, D, FLOOR, EAVE, BRICK);
    if (o.low) { Q.box(0, D, FLOOR - 0.07, FLOOR + 0.1, 0, 0.07, BAND); const e = [0.05, ...ws.flatMap(w => [w.h.t - w.h.w / 2 - 0.12, w.h.t + w.h.w / 2 + 0.12]), D - 0.05]; for (let i = 0; i < e.length; i += 2) for (const y of [4.92, 5.26, 5.6, 5.94]) if (e[i + 1] - e[i] > 0.2) Q.box(e[i], e[i + 1], y, y + 0.06, 0, 0.05, LINE); }
    const hs = attic.map(w => outline(w.h)); Q.face([[0, EAVE], [D, EAVE], [D, KNEE - 0.05], [m, ridge - 0.05], [0, KNEE - 0.05]], hs, 0, BRICK);
    attic.forEach((w, i) => {
      Q.rim(hs[i], -0.14, 0, BRICK, true); window(Q, w);
      // white scrolled plates beside the lights
      const {t, w: a, y0, y1} = w.h, yc = (y0 + y1) / 2; for (const s of [-1, 1]) { const x = t + s * a / 2, r: P2[] = [[x, y0 - 0.06], [x + s * 0.24, y0 + 0.02], [x + s * 0.34, yc], [x + s * 0.24, y1 - 0.02], [x, y1 + 0.06]]; Q.slab(s > 0 ? r : r.slice().reverse(), 0, 0.06, WHITE); }
    });
    if (o.centre !== false) Q.slab([[m - 0.62, FLOOR + 0.1], [m + 0.62, FLOOR + 0.1], [m + 0.62, ridge - slope * 0.62 - 0.45], [m, ridge - 0.5], [m - 0.62, ridge - slope * 0.62 - 0.45]], 0, 0.14, BRICK);
    // the bargeboard: outer line the roof, inner line a broad board that swells to the eaves
    const mir = (r: P2[]) => r.map(([x, y]) => [D + x, y] as P2), left = (r: P2[]) => r.map(([x, y]) => [-x, y] as P2);
    const outer: P2[] = [[-0.9, EAVE], ...left(HALF), [m, ridge], ...mir(HALF).reverse(), [D + 0.9, EAVE]], inner: P2[] = [...left(INNER), [m, ridge - 0.62], ...mir(INNER).reverse()];
    Q.face([...outer, ...inner.slice().reverse()].reverse(), [], OVER, WHITE);
    for (let i = 0; i + 1 < inner.length; i++) { const [p, q] = [inner[i], inner[i + 1]]; Q.quad([p[0], p[1], OVER], [p[0], p[1], 0], [q[0], q[1], 0], [q[0], q[1], OVER], WHITE); }
    for (const s of [-1, 1]) { const x = s < 0 ? -0.9 : D + 0.42; Q.quad([x, EAVE - 0.005, 0], [x + 0.48, EAVE - 0.005, 0], [x + 0.48, EAVE - 0.005, OVER], [x, EAVE - 0.005, OVER], WHITE); }
    // the scalloped board under the peak
    Q.slab([[m - 0.85, ridge - 1.25], [m - 0.45, ridge - 1.12], [m - 0.2, ridge - 1.4], [m, ridge - 1.2], [m + 0.2, ridge - 1.4], [m + 0.45, ridge - 1.12], [m + 0.85, ridge - 1.25], [m, ridge - 0.55]], 0.16, 0.3, WHITE);
  };
  /** Low white dormer on a front's roof: `groups` of small lights [first light's centre, number]. */
  const dormer = (F: Front, t0: number, t1: number, groups: P2[], ridge: number, D: number, y1 = 9.72) => {
    const k = (ridge - KNEE) / (D / 2), o0 = -0.28, y0 = KNEE + 0.05, back = -(y1 + 0.05 - KNEE) / k, hs: Hole[] = groups.flatMap(([s, n]) => Array.from({length: n}, (_, i) => ({t: s + i * 0.66, w: 0.54, y0: y1 - 0.82, y1: y1 - 0.18})));
    F.face(rect(t0, t1, y0, y1), hs.map(h => outline(h)), o0, WHITE);
    for (const h of hs) { F.rim(outline(h), o0 - 0.08, o0, WHITE, true); F.patch(h.t - 0.27, h.t + 0.27, h.y0, h.y1, o0 - 0.08, 'glass'); F.patch(h.t - 0.02, h.t + 0.02, h.y0, h.y1, o0 - 0.03, 'frame'); }
    for (const [t, s] of [[t0, -1], [t1, 1]]) { const v: P3[] = [[t, y0, o0], [t, y1, o0], [t, y1, back], [t, y0, -(y0 - KNEE) / k]]; F.tris(s > 0 ? [v[0], v[2], v[1], v[0], v[3], v[2]] : [v[0], v[1], v[2], v[0], v[2], v[3]], WHITE); }
    F.prism(rect(t0 - 0.18, t1 + 0.18, y1, y1 + 0.16), back - 0.35, 0.02, WHITE);
  };
  /** Chimney on the ridge line, on a party wall. */
  const chimney = (F: Front, t: number, o: number, ridge: number, h = 1.45, w = 0.85, d = 1.4, foot = ridge - 0.75) => {
    F.prism(rect(t - w / 2, t + w / 2, foot, ridge + h), o - d / 2, o + d / 2, BRICK); F.prism(rect(t - w / 2 - 0.06, t + w / 2 + 0.06, ridge + h, ridge + h + 0.12), o - d / 2 - 0.06, o + d / 2 + 0.06, BAND);
    for (const s of [-0.35, 0.35]) F.prism(rect(t - 0.13, t + 0.13, ridge + h + 0.12, ridge + h + 0.42), o + s - 0.13, o + s + 0.13, SKIRT);
  };
  /**
   * One-storey part on a ring (viewer's left to right), leaning on a house along the edges in `open`. With `rail` its flat roof is a terrace
   * behind a brick parapet with an open row of bricks.
   */
  const low = (ring: P2[], open: number[], wins: Record<number, Win[]> = {}, rail = true, open_ = true) => {
    const y = rail ? 3.9 : 3.45, top = rail ? 4.62 : y;
    ring.forEach((p, i) => {
      if (open.includes(i)) return; const F = fr(p, ring[(i + 1) % ring.length]); cut(F, wins[i] ?? [], 0, F.len, 0, y, BRICK);
      if (rail && !open_) { F.patch(0, F.len, y, 4.85, 0, BRICK); F.quad([F.len, y, -0.2], [0, y, -0.2], [0, 4.85, -0.2], [F.len, 4.85, -0.2], BRICK); F.prism(rect(-0.03, F.len + 0.03, 4.85, 4.93), -0.23, 0.05, BAND); }
      else if (rail && F.len > 0.5) { F.quad([F.len, y, -0.2], [0, y, -0.2], [0, 4.1, -0.2], [F.len, 4.1, -0.2], BRICK); F.patch(0, F.len, y, 4.1, 0, BRICK); F.quad([0, 4.1, 0], [F.len, 4.1, 0], [F.len, 4.1, -0.2], [0, 4.1, -0.2], BRICK); const n = Math.max(2, Math.round(F.len / 0.42)); for (let k = 0; k <= n; k++) { const t = 0.1 + k * (F.len - 0.2) / n; F.prism(rect(t - 0.08, t + 0.08, 4.1, top - 0.14), -0.2, 0, BRICK); } F.prism(rect(0, F.len, top - 0.14, top), -0.23, 0.04, BAND); }
      else if (rail) F.patch(0, F.len, y, top, 0, BRICK);
      else F.prism(rect(0, F.len, y - 0.16, y + 0.1), -0.2, 0.08, WHITE);
    });
    cap(ring, y, LEAD);
  };
  const D = 9.65;
  /** Garden side of a front: upper windows, and ground windows where no low part stands. */
  const garden = (F: Front, ground: boolean | number[] = true) => { const n = Math.max(1, Math.floor((F.len - 1) / 2.9)), ts = Array.from({length: n}, (_, i) => (i + 0.5) * F.len / n); front(F, F.len < 2.4 ? [] : [...up(...ts), ...(Array.isArray(ground) ? ground : ground ? ts.filter((_, i) => i % 2 === 0) : []).map(t => plain(t, 1.7))], {lines: false}); };

  // ================= the row at Mozartkade 1-4, its canted bay and its terrace
  {
    const R = 12.25, L = fr(P[21], P[0]), F = fr(L.at(-5.87), L.at(26.05)), x = 5.87;
    bell([{F, D}], R, ['gable', 'gable']);
    front(F, [at(x - 2.1, 3.7, U, 'upper', 4), ...up(...[2.25, 4.7, 7.15, 9.55, 12, 14.4, 16.8, 19.25, 21.7, 24.1].map(t => x + t)), ...entry(x + 1.8), ...entry(x + 4.9), wide(x + 8.45), wide(x + 13.1), ...entry(x + 16.8), ...entry(x + 19.35), wide(x + 23.1)], {pipes: [0.5, x + 6.15, x + 15.55, x + 20.7], canopies: [[x + 0.5, x + 6.2], [x + 15.5, x + 20.9]]});
    dormer(F, x + 3.7, x + 10.9, [[x + 4.5, 4], [x + 8.5, 4]], R, D); dormer(F, x + 18.4, x + 25, [[x + 19.3, 4], [x + 22.6, 4]], R, D);
    for (const t of [1.2, x + 3.4, x + 10.4, x + 17.4]) chimney(F, t, -D / 2, R); chimney(F, x + 25.4, -D / 2, R);
    const east = fr(F.at(0, -D), F.at(0, 0)), west = fr(F.at(F.len, 0), F.at(F.len, -D)); gable(east, R, {}); gable(west, R);
    garden(fr(F.at(F.len, -D), F.at(0, -D)), [2.6, 6.6, 22.4, 25.6, 29]);
    // canted bay under the wide upper window
    const bay = [P[17], P[18], P[19], P[20]]; [0, 1, 2].forEach(i => { const B = fr(bay[i], bay[i + 1]), w = B.len - 0.24; cut(B, w > 0.6 ? [at(B.len / 2, w, G, 'wide', i === 1 ? 4 : 1)] : [], 0, B.len, 0, 4.3, BRICK); B.box(-0.05, B.len + 0.05, 4.3, 4.45, 0, 0.1, WHITE); }); cap([...bay], 4.45, WHITE);
    fr(bay[1], bay[2]).box(-0.4, 2.77, 3.2, 3.32, 0, 0.35, WHITE);
    // the low parts at both ends
    low([L.at(-8.6, -D), P[12], P[13], P[14], P[15], F.at(0, 0), F.at(0, -D)], [4, 5, 6], {2: [plain(2.4, 1.6)], 3: [plain(1, 0.95)]}, true); fr(P[15], F.at(0, 0)); { const Z = fr(F.at(0, -D), L.at(-8.6, -D)); cut(Z, [], 0, Z.len, 0, 4.6, BRICK); }
    low([F.at(F.len), P[0], P[1], F.at(F.len, -11.27), F.at(F.len, -D)], [3, 4], {0: [plain(0.68, 0.8, [1.3, 2.7], 1)], 1: [plain(2.2, 1.4), {h: {t: 5, w: 1.1, y0: 0.12, y1: 2.6, rise: 0.55, seg: 6}, k: 'arch'}, plain(8, 1.4)]});
    low([P[2], P[3], P[4], P[5], L.at(6.4, -D), L.at(16.9, -D)], [4], {1: [plain(2, 1.7), plain(5, 1.7)]}, false);
  }

  // ================= the bent row at Mozartkade 5-11 round the corner of the kade
  {
    const R = 11.75, B0 = fr(P[39], P[40]), N0 = fr(P[48], P[49]), FB = fr(B0.at(2.1), P[40]), FC = fr(P[40], P[48]), FN = fr(P[48], N0.at(25.1));
    const {back} = bell([{F: FB, D}, {F: FC, D}, {F: FN, D}], R, ['gable', 'gable']);
    const x = -2.1; front(FB, [...up(...[4.2, 6.6, 9.02, 11.42, 13.85, 16.2, 18.5, 20.95].map(t => x + t)), wide(x + 5.4), ...entry(x + 9.2), ...entry(x + 11.7), wide(x + 15), wide(x + 19.3, 3.5)], {pipes: [0.4, x + 12.98, x + 21.9], canopies: [[x + 7.8, x + 13.1]]});
    front(FC, [at(FC.len / 2, 3.4, U, 'upper', 4)], {});
    front(FN, [...up(1.7, 4.1, 6.5, 8.9, 11.3, 13.7, 16.1, 18.4, 20.8, 23.2), ...entry(2), wide(7.75), wide(12.45), ...entry(16.4), ...entry(18.95), wide(22.2)], {pipes: [3.3, 14.3, 24.8], canopies: [[0.9, 3.4], [15, 20.4]]});
    dormer(FB, x + 3.5, x + 9, [[x + 4.2, 3], [x + 7, 3]], R, D); dormer(FB, x + 10.8, x + 17, [[x + 11.5, 4], [x + 14.6, 4]], R, D); dormer(FC, 0.85, FC.len - 0.85, [[1.3, 4]], R, D);
    dormer(FN, 6.1, 9.9, [[6.7, 2], [8.5, 2]], R, D); dormer(FN, 11.5, 12.8, [[11.82, 2]], R, D); dormer(FN, 17.7, 23.5, [[18.4, 3], [21.2, 3]], R, D);
    for (const t of [0.8, 7.6, 14.6]) chimney(FB, t, -D / 2, R); for (const t of [3.05, 9.97, 16.8, 24.4]) chimney(FN, t, -D / 2, R);
    gable(fr(FB.at(0, -D), FB.at(0, 0)), R); gable(fr(FN.at(FN.len, 0), FN.at(FN.len, -D)), R);
    [[3, 2], [2, 1], [1, 0]].forEach(([i, j], k) => garden(fr(back[i], back[j]), k === 0));
    // the brick bow and its terrace
    const bow = [40, 41, 42, 43, 44, 45, 46, 47, 48].map(i => P[i]); low([...bow], [8], Object.fromEntries([1, 2, 3, 4, 5].map(i => { const l = Math.hypot(bow[i + 1][0] - bow[i][0], bow[i + 1][1] - bow[i][1]); return [i, [at(l / 2, l - 0.32, G, 'wide', 1)]]; })), true, false);
    low([P[38], P[39], FB.at(0), FB.at(0, -D)], [2], {0: [plain(2.3, 1.4), plain(7.4, 1.4)], 1: [plain(1.05, 0.8, [1.3, 2.7], 1)]});
    low([FN.at(FN.len, 0), P[49], N0.at(26.81, -D), FN.at(FN.len, -D)], [3], {0: [plain(0.85, 0.8, [1.3, 2.7], 1)], 1: [plain(2.4, 1.5, [1.1, 2.7]), {h: {t: 5.2, w: 1.1, y0: 0.12, y1: 2.6, rise: 0.55, seg: 6}, k: 'arch'}]});
    low([P[33], P[34], P[35], P[36], P[37], FB.at(0.02, -D), B0.at(19.4, -D), P[32]], [5], {0: [plain(2, 1.7), plain(5, 1.7), plain(8, 1.7)], 2: [plain(2.5, 1.7)]}, false);
    low([P[26], P[27], P[28], P[29], P[30], N0.at(17, -D), N0.at(25.8, -D)], [5], {0: [plain(2.6, 2)], 2: [plain(1.4, 1.7)]}, false);
    low([P[23], P[24], P[25], P[26], fr(P[50], P[51]).at(0, -6.15)], [3, 4], {0: [plain(1.2, 1)], 1: [plain(1.5, 1.6)], 2: [plain(2, 1.4)]}, false);
  }

  // ================= garages: a tiled saddle between white verges
  const garage = (F: Front, t0: number, t1: number, depth: number, yr: number, doors: {t: number; w: number; diamond: boolean}[], closed: [boolean, boolean]) => {
    const hs = doors.map(d => ({t: d.t, w: d.w, y0: 0.05, y1: 2.6})), m = depth / 2, y = 2.98;
    F.face(rect(t0, t1, 0, y), hs.map(h => outline(h)), 0, BRICK);
    doors.forEach((d, i) => {
      const h = hs[i]; F.rim(outline(h), -0.16, 0, 'frame', true); F.patch(h.t - d.w / 2, h.t + d.w / 2, h.y0, h.y1, -0.16, DOOR); F.box(h.t - 0.03, h.t + 0.03, h.y0, h.y1, -0.16, -0.12, LEAD); F.surround(h, 'frame', 0.12, 0.05);
      if (d.diamond) { F.slab([[d.t, 1.35], [d.t + 0.42, 1.95], [d.t, 2.55], [d.t - 0.42, 1.95]], -0.16, -0.08, WHITE); F.box(d.t - 0.11, d.t + 0.11, h.y0 + 0.05, 1.6, -0.16, -0.09, WHITE); }
    });
    const back = fr(F.at(t1, -depth), F.at(t0, -depth)); cut(back, [plain((t1 - t0) / 2, 1, [1.4, 2.3])], 0, back.len, 0, y, BRICK);
    F.quad([t0 - 0.22, 3, 0.35], [t1 + (closed[1] ? 0 : 0.22), 3, 0.35], [t1 + (closed[1] ? 0 : 0.22), yr, -m], [t0 - 0.22, yr, -m], TILE); F.quad([t1 + (closed[1] ? 0 : 0.22), 3, -depth - 0.35], [t0 - 0.22, 3, -depth - 0.35], [t0 - 0.22, yr, -m], [t1 + (closed[1] ? 0 : 0.22), yr, -m], TILE);
    F.box(t0 - 0.2, t1 + 0.2, 2.86, 3, 0, 0.37, WHITE); back.box(-0.2, back.len + 0.2, 2.86, 3, 0, 0.37, WHITE);
    for (const [t, s] of [[t0, -1], [t1, 1]]) {
      if (closed[s < 0 ? 0 : 1]) continue; const Q = s > 0 ? fr(F.at(t, 0), F.at(t, -depth)) : fr(F.at(t, -depth), F.at(t, 0));
      Q.face([[0, 0], [depth, 0], [depth, y], [m, yr - 0.06], [0, y]], [], 0, BRICK); Q.prism([[-0.4, 2.86], [m, yr - 0.16], [depth + 0.4, 2.86], [depth + 0.4, 3.03], [m, yr + 0.07], [-0.4, 3.03]], 0.02, 0.23, WHITE);
    }
  };
  {
    const F = fr(P[50], P[51]); garage(F, 2.2, 15, 6.15, 5.6, [4.15, 7.15, 10.15, 13.15].map(t => ({t, w: 2.25, diamond: true})), [false, false]);
    cut(F, [at(1.15, 1.7, [0.08, 2.3], 'gate')], 0, 2.2, 0, 2.6, BRICK); F.box(0, 2.18, 2.45, 2.62, 0, 0.12, WHITE); cap([F.at(0, 0), F.at(2.2, 0), F.at(2.2, -6.15), F.at(0, -6.15)], 2.6, LEAD);
    { const Z = fr(F.at(2.2, -6.15), F.at(0, -6.15)); cut(Z, [], 0, 2.2, 0, 2.6, BRICK); }
  }

  // ================= Mozartkade 13-15: a row with a gabled house across its end
  {
    const R = 11.75, C0 = fr(P[84], P[85]), F = fr(C0.at(2.4), C0.at(16.78)), K = fr(C0.at(16.78, 0), C0.at(16.78, 0.99)), W0 = 7.59;
    const front2 = fr(P[86], P[87]);
    // the wing's own roof runs front to back: its east slope mitres into the row
    bell([{F, D}, {F: K, D: W0}], R, ['gable', 'gable']);
    front(F, [...up(...[4.35, 6.75, 9.1, 11.6, 13.6, 15.85].map(t => t - 2.4)), wide(5.35 - 2.4), ...entry(8.75 - 2.4), ...entry(9.0), wide(14.85 - 2.4, 3)], {pipes: [0.2, 10.3, 14.3], canopies: [[7.3 - 2.4, 13.1 - 2.4]]});
    dormer(F, 1.3, 7, [[1.9, 3], [4.6, 3]], R, D); dormer(F, 12.2, 13.4, [[12.5, 2]], R, D);
    chimney(F, 0.8, -D / 2, R); chimney(F, 7.2, -D / 2, R); chimney(F, 13.3, -D / 2, R);
    gable(fr(F.at(0, -D), F.at(0, 0)), R); gable(front2, R, {centre: false, attic: 'joined', wins: up(1.95, 3.9, 5.85), low: [at(2.05, 1.5, [0.12, 2.55], 'entry'), at(2.05, 1.5, [2.68, 3.05], 'light', 5), at(3.9, 1.35, G, 'wide', 2), at(5.9, 1.3, G, 'wide', 2)]});
    const e0 = fr(P[85], P[86]); cut(e0, [], 0, e0.len, 0, FLOOR, BRICK); cut(e0, [], 0, e0.len, FLOOR, EAVE, UPPER);
    const bk = C0.at(24.37, -D), sideW = fr(C0.at(24.37, 0.99), bk); front(sideW, [...up(2.2, 5, 8), plain(2.4, 1.7), plain(7, 1.7)], {lines: false});
    garden(fr(bk, C0.at(2.4, -D)), [2.8, 7.6]);
    low([P[83], P[84], F.at(0, 0), F.at(0, -D)], [2], {0: [plain(2, 0.95, [1, 2.7]), plain(3.1, 0.95, [1, 2.7]), {h: {t: 5.1, w: 1.1, y0: 0.12, y1: 2.6, rise: 0.55, seg: 6}, k: 'arch'}, plain(7.8, 1.4)], 1: [plain(1.2, 0.8, [1.3, 2.7], 1)]});
    low([P[78], P[79], P[80], P[81], P[82], C0.at(4.9, -D), C0.at(13.6, -D)], [5], {0: [plain(1.4, 1.6)], 2: [plain(2.5, 2)]}, false);
  }

  // ================= the villa at Mozartkade 8 under its hipped roof
  {
    const R = 12.85, F = fr(P[69], P[70]), W = F.len, V = 10, ring = (o: number): P2[] => [F.at(-o, o), F.at(W + o, o), F.at(W + o, -V - o), F.at(-o, -V - o)];
    const lev = [...HALF.map(([o, y]) => ({r: ring(o), y}))];
    for (let k = 0; k + 1 < lev.length; k++) for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, a = lev[k], c = lev[k + 1]; quad([a.r[i][0], a.y, a.r[i][1]], [a.r[j][0], a.y, a.r[j][1]], [c.r[j][0], c.y, c.r[j][1]], [c.r[i][0], c.y, c.r[i][1]], SKIRT); }
    const [a, e, g, h] = ring(0).map(p => [p[0], KNEE, p[1]] as P3), r0 = F.at(3.7, -V / 2), r1 = F.at(W - 3.7, -V / 2), p0: P3 = [r0[0], R, r0[1]], p1: P3 = [r1[0], R, r1[1]];
    roof(b, [a, e, p1, p0], TILE); roof(b, [g, h, p0, p1], TILE); roof(b, [e, g, p1], TILE); roof(b, [h, a, p0], TILE); F.prism(rect(3.7, W - 3.7, R - 0.08, R + 0.1), -V / 2 - 0.12, -V / 2 + 0.12, SKIRT);
    for (const t of [3.7, W - 3.7]) { F.prism(rect(t - 0.09, t + 0.09, R, R + 0.42), -V / 2 - 0.09, -V / 2 + 0.09, WHITE); F.prism(rect(t - 0.16, t + 0.16, R + 0.42, R + 0.7), -V / 2 - 0.16, -V / 2 + 0.16, WHITE); }
    const c = ring(0), walls = c.map((p, i) => fr(p, c[(i + 1) % 4]));
    walls.forEach(S => { S.box(-0.9, S.len + 0.9, EAVE, 6.93, 0, 0.9, WHITE); });
    front(walls[0], [...up(1.55, 4.1, 5.95, 8.15, 10, 12.55), wide(3.1), ...entry(5.95), ...entry(8.15 + 0.2), wide(11.2)], {pipes: [0.3, W - 0.3], canopies: [[4.75, 9.6]]});
    for (const S of [walls[1], walls[3]]) front(S, up(2, 7.8), {lines: false}); garden(walls[2]);
    dormer(F, 2.9, W - 2.9, [[3.6, 5], [W - 3.6 - 4 * 0.66, 5]], R, V, 9.85);
    // the side stacks climb the end walls
    for (const s of [0, 1]) chimney(F, s ? W - 0.75 : 0.75, -V / 2, R, 0.05, 0.9, 1.4, 6.9);
    low([P[53], P[54], P[57], F.at(W + 5.06, -V + 0.6), F.at(W, -V + 0.6), F.at(W, -3.53), P[71], P[52]], [4], {0: []}, false);
    low([P[60], P[61], P[63], P[66], P[67], P[68], F.at(0, -3.52), F.at(0, -V), F.at(6.98, -V), P[58], P[59]].slice(1, 7).concat([F.at(0, -V + 0.6), F.at(-5.06, -V + 0.6)]), [5, 6], {1: [plain(2.4, 1.7)]}, false);
  }

  // ================= Mozartkade 16-17: the angled house at the end, and its garages
  {
    const R = 11.75, E0 = fr(P[97], P[89]), W0 = fr(P[89], P[90]), F = fr(E0.at(6.45), P[89]), Z = W0, x = -6.45;
    const {back} = bell([{F, D}, {F: Z, D}], R, ['gable', 'none']);
    front(F, [at(x + 9.15, 3.1, U, 'plain', 3), ...up(x + 11.95), at(x + 14.95, 3.5, U, 'plain', 3), at(x + 18.05, 1.3, U, 'plain', 1), wide(x + 8.8, 2.75, 3), ...entry(x + 12.15), wide(x + 15.6, 3), plain(x + 18.45, 0.95, G, 1)], {pipes: [x + 17.24], canopies: [[x + 10.8, x + 13.6]]});
    front(Z, [...up(1.8, 4.1, 6.4), at(8.6, 1.3, U, 'upper'), plain(1.5, 1.1), wide(5.15, 3), ...entry(8.2)], {pipes: [2.85], canopies: [[7, 9.45]]});
    dormer(F, x + 7.3, x + 18, [[x + 8, 5], [x + 11.6, 5], [x + 15.1, 4]], R, D); dormer(Z, 1.6, 9.2, [[2.1, 2], [3.9, 4], [7.6, 2]], R, D);
    chimney(F, 1, -D / 2, R); chimney(F, x + 16.2, -D / 2, R); chimney(Z, 3.2, -D / 2, R); chimney(Z, 8.7, -D / 2, R);
    gable(fr(F.at(0, -D), F.at(0, 0)), R, {wins: up(2.2)}); 
    // the party wall with the next house, which has its own model
    { const Q = fr(Z.at(Z.len, 0), Z.at(Z.len, -D)); Q.face([[0, 0], [D, 0], [D, EAVE], [D + 0.9, EAVE], ...HALF.map(([o, y]) => [D + o, y] as P2), [D / 2, R], ...HALF.map(([o, y]) => [-o, y] as P2).reverse(), [-0.9, EAVE], [0, EAVE]], [], 0, BRICK); }
    garden(fr(back[2], back[1])); garden(fr(back[1], back[0]));
    low([P[91], Z.at(3.4, -11.21), Z.at(3.4, -D), Z.at(Z.len, -D)], [2], {0: [plain(1.5, 1.4), plain(4.4, 1.4)]}, false);
    garage(E0, 0, 6.43, 6.11, 5.25, [{t: 2.05, w: 2.3, diamond: false}, {t: 4.95, w: 2.2, diamond: false}], [false, true]);
  }
}
