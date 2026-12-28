/**
 * Harmoniehof, the west block (J.C. van Epen with M.J.E. Lippits, 1922-23, rijksmonument 527817), rebuilt from the municipal street
 * panoramas of July 2025. A closed block on the BAG outline (harmoniehof-west-footprints.json), five storeys of brown brick:
 *  - white casements in two-, four- and three-part groups, an attic of small squares paired with white six-sided windows;
 *  - over the doors white stair strips from the first floor to the attic, a stack of small panes between pointed ends;
 *  - canted bays, half of them ending under the roof edge, and canted corners;
 *  - on the Daniel de Langestraat set-back parts with outside stairs to arched porches, and ground-floor blocks with brick balconies.
 * Every front was rectified onto its BAG wall; places are metres from the viewer's left. The ivy is left out. The court cannot be
 * seen from any street: plain windows, inferred.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {upwardRoofPlane} from './house-geometry';
import {Front, outline, rect, type Col, type Hole, type P2} from './masonry-front-kit';

const TOP = 15.7, BAYTOP = 13.75;
/** Storey rows (sill, head): ground, first to third; the attic squares and the six-sided windows. */
const G: P2 = [1.35, 2.92], F1: P2 = [4.55, 6.08], F2: P2 = [7.75, 9.3], F3: P2 = [10.95, 12.45], SQ: P2 = [13.95, 14.45], HEX: P2 = [13.62, 14.74];
const BRICK: Col = 'brick', FOOT: Col = 'greyBrick', WHITE: Col = 'stone', EDGE: Col = 'pink', DOOR: Col = 'copper', TILE: Col = 'ochre';

/** Outer corners of the BAG plan (native metres), in the viewer's left-to-right order. */
const O: P2[] = [[-39, -42.1], [-52.17, -33.21], [-48.2, -7.03], [-33.48, -2.67], [-33.27, -3.35], [-29.07, -2.13], [-28.65, -3.58], [-16.72, -0.01], [-17.15, 1.43], [-6.29, 4.68],
  [-5.86, 3.24], [0.8, 5.23], [0.37, 6.67], [13.38, 10.51], [13.75, 9.31], [20.39, 11.31], [20.03, 12.51], [30.89, 15.76], [30.98, 15.43], [33.44, 16.14], [33.76, 15.06], [40.77, 17.2],
  [40.45, 18.27], [42.89, 19], [42.8, 19.38], [56.08, 23.35], [56.59, 24.3], [58.68, 24.93], [60.69, 23.82], [61.3, 21.76], [60.83, 20.8], [62.96, 13.58], [63.89, 13.08], [64.38, 11.46],
  [63.87, 10.52], [66.58, 1.46], [67.51, 0.9], [68, -0.68], [67.5, -1.61], [69.66, -8.85], [70.58, -9.33], [71.22, -11.44], [70.11, -13.47], [68.02, -14.09], [67.08, -13.57], [57.85, -16.3],
  [57.35, -17.26], [55.7, -17.74], [54.76, -17.22], [48.45, -19.09], [49.12, -21.37], [50.09, -21.88], [51.01, -25.06], [50.38, -26.26], [48.49, -26.82], [47.47, -28.67], [48, -30.43],
  [47.41, -31.72], [43.39, -32.92], [36.39, -36.04], [35.95, -35.28], [30.71, -38.53], [30.47, -39.55], [29.03, -40.45], [27.98, -40.21], [27.4, -40.55], [19.6, -46.99], [19.2, -47.44],
  [19.25, -48.48], [18.11, -49.74], [17.05, -49.78], [12.87, -54.3], [13.4, -54.72], [5.33, -66.75], [3.81, -67.09], [2.57, -66.22], [1.65, -66.4], [0.84, -67.68], [-0.65, -67.95],
  [-10.34, -61.42], [-11.37, -61.63], [-12.77, -60.69], [-13, -59.63], [-21.4, -53.97], [-22.44, -54.17], [-23.86, -53.21], [-24.07, -52.16], [-25.28, -51.35], [-26.33, -51.55],
  [-27.71, -50.61], [-27.92, -49.57], [-36.33, -43.9], [-37.36, -44.11], [-38.79, -43.14]];
const COURT: P2[] = [[-39.69, -18.98], [-40.26, -23.74], [-41.4, -23.61], [-41.94, -27.18], [-35.79, -31.38], [-35.07, -30.32], [-32.57, -32.01], [-33.27, -33.05], [-30.59, -34.88], [-29.88, -33.82],
  [-20.54, -40.12], [-21.26, -41.18], [-16.14, -44.63], [-15.43, -43.56], [-5.51, -50.26], [-6.22, -51.32], [-3.33, -53.27], [-3.7, -53.87], [-0.35, -56.13], [5, -48.26], [4.2, -47.46],
  [5.51, -46.18], [6.75, -46.33], [10.37, -42.58], [9.28, -41.42], [14.57, -36.92], [15.19, -37.66], [18.67, -34.69], [18.17, -34.03], [21.21, -31.81], [24.44, -29.99], [24.99, -30.8],
  [29.39, -28.23], [29.66, -26.85], [31.1, -26.05], [31.58, -27.07], [33.83, -25.81], [33.45, -25], [38.22, -22.68], [38.62, -21.48], [39.81, -21.02], [38.98, -18.78], [38.15, -19.04],
  [37.05, -15.2], [46.4, -12.36], [45.39, -9.09], [47.73, -8.37], [48.02, -9.48], [52.07, -8.21], [51.75, -7.21], [55.71, -5.99], [56.04, -7], [58.43, -6.24], [56.42, 0.37], [55.52, 0.13],
  [53.74, 5.78], [54.72, 6.07], [52.96, 12.37], [50.25, 11.55], [50.32, 11.29], [46.62, 10.19], [46.9, 9.27], [42.8, 8.04], [42.52, 8.96], [36.89, 7.27], [37.17, 6.36], [33.07, 5.13],
  [32.78, 6.05], [28.96, 4.93], [29.23, 4.02], [26.58, 3.19], [26.93, 2.03], [14.05, -1.82], [13.64, -0.44], [9.95, -1.78], [6.55, -2.79], [6.9, -3.96], [-5.98, -7.81], [-6.17, -7.16],
  [-16.88, -10.35], [-17.31, -8.93], [-23.45, -10.77], [-23.02, -12.19], [-26.97, -13.37], [-27.39, -11.95], [-30.42, -12.85], [-30, -14.28], [-33.26, -15.25], [-33.69, -13.83],
  [-40.21, -15.78], [-40.68, -18.86]];

export function buildHarmoniehofWest(_w: number, _d: number, b: BuildingTools): void {
  const fr = (p: P2, q: P2) => new Front(b, p, q);
  const shape = (pts: P2[]) => new T.Shape(pts.map(p => new T.Vector2(...p)));
  const cap = (pts: P2[], y: number, c: Col, hole?: P2[]) => { const s = shape(pts); if (hole) s.holes = [new T.Path(hole.map(p => new T.Vector2(...p)))]; b.add(upwardRoofPlane(s, y), c); };
  /** The same sheet seen from below. */
  const soffit = (pts: P2[], y: number, c: Col) => { const g = upwardRoofPlane(shape(pts), y), k = g.index!; for (let i = 0; i < k.count; i += 3) { const v = k.getX(i + 1); k.setX(i + 1, k.getX(i + 2)); k.setX(i + 2, v); } g.computeVertexNormals(); b.add(g, c); };

  // ================= openings
  type Kind = 'one' | 'two' | 'four' | 'group' | 'small' | 'hex' | 'plain' | 'strip' | 'door' | 'doors';
  interface Win {h: Hole; k: Kind; ring?: P2[]}
  const at = (t: number, w: number, [y0, y1]: P2, k: Kind): Win => ({h: {t, w, y0, y1}, k});
  const hexRing = (t: number, w: number, y0: number, y1: number, cut = 0.27): P2[] => [[t, y0], [t + w / 2, y0 + cut], [t + w / 2, y1 - cut], [t, y1], [t - w / 2, y1 - cut], [t - w / 2, y0 + cut]];
  const hex = (t: number): Win => ({...at(t, 0.74, HEX, 'hex'), ring: hexRing(t, 0.74, ...HEX, 0.3)});
  const strip = (t: number): Win => ({...at(t, 0.58, [3.95, 13.1], 'strip'), ring: hexRing(t, 0.58, 3.95, 13.1, 0.3)});
  const small = (t: number, w = 0.5): Win => at(t, w, SQ, 'small');
  /** Six-sided window with a square either side. */
  const trio = (t: number, d = 0.84): Win[] => [small(t - d), hex(t), small(t + d)];
  const storeys = (t: number, w: number, k: Kind, rows: P2[] = [G, F1, F2, F3]): Win[] => rows.map(r => at(t, w, r, k));
  const four = (t: number, w = 2.02) => storeys(t, w, 'four');
  const two = (t: number, w = 1.18) => storeys(t, w, 'two');
  const slit = (t: number, w = 0.66, drop = 0) => storeys(t, w, 'one', [G, F1, F2, F3].map(([a, d]) => [a + drop, d - drop] as P2));
  /** Three windows with brick piers between: narrow, two-light, narrow. */
  const group = (t: number, half = 1.12, c = 1.22): Win[] => [...two(t, c), ...[-half, half].flatMap(d => slit(t + d, 0.42, 0.03))];
  const doors = (t: number): Win => at(t, 1.86, [0.12, 2.62], 'doors'), door = (t: number, w = 1.12): Win => at(t, w, [0.12, 2.55], 'door');
  /** Stair strip under its six-sided light, over the entrance. */
  const stair = (t: number, d: Win = doors(t)): Win[] => [strip(t), hex(t), d];

  const window = (F: Front, {h, k, ring}: Win) => {
    const {t, w, y0, y1} = h, x0 = t - w / 2, x1 = t + w / 2, z = -0.14;
    const up = (x: number, bw: number, a: number, d: number, c: Col = 'frame') => F.patch(x - bw / 2, x + bw / 2, a, d, z + 0.075, c);
    if (k === 'hex' && ring) {
      F.face(ring, [], z, 'glass'); F.slab(hexRing(t, w + 0.16, y0 - 0.11, y1 + 0.11, 0.33), 0, 0.05, WHITE, [hexRing(t, w - 0.14, y0 + 0.08, y1 - 0.08)]); return;
    }
    if (k === 'strip' && ring) {
      // three groups of six panes in a white band, between pointed ends
      F.face(ring, [], z, 'glass'); const panes: P2[][] = [], span = (y1 - y0 - 0.95) / 3;
      for (let g = 0; g < 3; g++) for (let i = 0; i < 6; i++) { const a = y0 + 0.62 + g * span + i * (span - 0.32) / 6; panes.push(rect(t - 0.16, t + 0.16, a, a + (span - 0.32) / 6 - 0.1)); }
      F.face(ring, panes, -0.03, WHITE); F.slab([[t - 0.29, 3.62], [t, 3.5], [t + 0.29, 3.62], [t + 0.29, 4.18], [t, 3.92], [t - 0.29, 4.18]], 0, 0.07, EDGE); return;
    }
    if (k === 'door' || k === 'doors') {
      const n = k === 'doors' ? 2 : 1, lw = (w - 0.1 * 2 - (n - 1) * 0.24) / n; F.patch(x0, x1, y0, y1, z, WHITE);
      for (let i = 0; i < n; i++) { const c = x0 + 0.1 + lw / 2 + i * (lw + 0.24); F.box(c - lw / 2, c + lw / 2, y0, y1 - 0.1, z, z + 0.05, DOOR); F.box(c - 0.13, c + 0.13, 1.35, 2.2, z + 0.05, z + 0.09, 'slate'); F.box(c - 0.16, c + 0.16, 0.86, 0.95, z + 0.05, z + 0.08, EDGE); }
      F.box(x0 - 0.05, x1 + 0.05, 0, y0 + 0.05, -0.13, 0.2, EDGE);
      for (const s of n === 2 ? [1] : [-1, 1]) F.box(t + s * (w / 2 + 0.32) - 0.17, t + s * (w / 2 + 0.32) + 0.17, 1.05, 1.95, 0, 0.09, EDGE); // letter boxes
      return;
    }
    const e = k === 'small' ? 0.1 : w < 0.6 ? 0.08 : k === 'plain' ? 0.08 : 0.12;
    F.patch(x0, x1, y0, y1, z, 'glass'); F.face(outline(h), [rect(x0 + e, x1 - e, y0 + e, y1 - e)], z + 0.07, 'frame');
    if (k === 'four') { for (const f of [0.235, 0.765]) up(x0 + w * f, 0.16, y0 + e, y1 - e); up(t, 0.09, y0 + e, y1 - e); }
    if (k === 'two') up(t, 0.12, y0 + e, y1 - e);
    if (k === 'plain') up(t, 0.09, y0 + e, y1 - e);
    if (k === 'small') { if (w > 0.7) up(t, 0.07, y0 + e, y1 - e); return; }
    if (k !== 'plain') {
      // the sill: face, sloped top and soffit; its ends are a hand's breadth of brick
      const c = y0 < 2 ? TILE : FOOT, l = x0 - 0.05, q = x1 + 0.05, a = y0 - 0.12;
      F.quad([l, a, 0.06], [q, a, 0.06], [q, y0 - 0.02, 0.06], [l, y0 - 0.02, 0.06], c); F.quad([l, y0 - 0.02, 0.06], [q, y0 - 0.02, 0.06], [q, y0, 0], [l, y0, 0], c); F.quad([l, a, 0], [q, a, 0], [q, a, 0.06], [l, a, 0.06], c);
    }
  };
  /** One wall from the ground, or from `y0`, with its windows cut in. */
  const wall = (F: Front, wins: Win[] = [], o: {t0?: number; t1?: number; y0?: number; y1?: number; c?: Col} = {}) => {
    const {t0 = 0, t1 = F.len, y0 = 0, y1 = TOP, c = BRICK} = o;
    const seam = 0.42, cut = (a: number, d: number, col: Col) => {
      const rings: P2[][] = [], full = wins.filter(w => w.h.y1 > a && w.h.y0 < d);
      let top: P2[] = [[t0, a], [t1, a], [t1, d], [t0, d]];
      for (const w of full) {
        const r = w.ring ?? outline(w.h);
        if (w.h.y0 < a && w.h.y1 > a) { const x0 = w.h.t - w.h.w / 2, x1 = w.h.t + w.h.w / 2; notches.push([x0, x1, a, Math.min(w.h.y1, d)]); continue; }
        if (w.h.y1 > d) { notches.push([w.h.t - w.h.w / 2, w.h.t + w.h.w / 2, w.h.y0, d]); continue; }
        rings.push(r);
      }
      // doors cross the dark foot: they become steps in this sheet's outline
      const low = notches.filter(n => n[2] === a).sort((p, q) => p[0] - q[0]), high = notches.filter(n => n[3] === d && n[2] !== a).sort((p, q) => q[0] - p[0]);
      top = [[t0, a], ...low.flatMap(n => [[n[0], a], [n[0], n[3]], [n[1], n[3]], [n[1], a]] as P2[]), [t1, a], [t1, d], ...high.flatMap(n => [[n[1], d], [n[1], n[2]], [n[0], n[2]], [n[0], d]] as P2[]), [t0, d]];
      notches.length = 0; F.face(top, rings, 0, col);
    }, notches: number[][] = [];
    if (y0 < seam) { cut(y0, seam, FOOT); cut(seam, y1, c); } else cut(y0, y1, c);
    for (const w of wins) { F.rim(w.ring ?? outline(w.h), -0.14, 0, w.k === 'strip' ? WHITE : c, true); window(F, w); }
  };
  const pipe = (F: Front, t: number) => { F.box(t - 0.06, t + 0.06, 0, TOP - 0.55, 0.04, 0.16, EDGE); F.box(t - 0.14, t + 0.14, TOP - 0.55, TOP - 0.3, 0, 0.22, EDGE); };
  /** Hoisting beam over an attic window. */
  const beam = (F: Front, t: number) => F.box(t - 0.09, t + 0.09, TOP - 0.42, TOP - 0.18, 0, 1.15, EDGE);
  /** The thin projecting roof edge round a ring (walls on the viewer's left-to-right order), on small brick consoles. */
  const cornice = (ring: P2[], y: number, open: number[] = [], out = 0.2) => {
    const n = ring.length, nor = (i: number): P2 => { const p = ring[(i + n) % n], q = ring[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; };
    const grown = ring.map((p, i) => { const a = nor(i - 1), c = nor(i), k = out / Math.max(0.3, 1 + a[0] * c[0] + a[1] * c[1]); return [p[0] + (a[0] + c[0]) * k, p[1] + (a[1] + c[1]) * k] as P2; });
    ring.forEach((p, i) => {
      if (open.includes(i)) return; const j = (i + 1) % n, S = fr(grown[i], grown[j]); S.patch(0, S.len, y - 0.17, y, 0, EDGE);
      cap([p, ring[j], grown[j], grown[i]], y, EDGE); soffit([p, ring[j], grown[j], grown[i]], y - 0.17, EDGE);
      if (out < 0.2) return; const F = fr(p, ring[j]), m = Math.floor(F.len / 4); for (let k = 0; k < m; k++) { const t = (k + 0.5) * F.len / m; F.box(t - 0.07, t + 0.07, y - 0.36, y - 0.17, 0, 0.15, FOOT); }
    });
  };

  // ================= the fronts, by the BAG corner they start from
  const E = (i: number, j = i + 1) => fr(O[i], O[j % O.length]), done = new Set<number>();
  const put = (i: number, wins: Win[], pipes: number[] = [], beams: number[] = []) => { const F = E(i); wall(F, wins); pipes.forEach(t => pipe(F, t)); beams.forEach(t => beam(F, t)); done.add(i); return F; };
  const upper: P2[] = [];

  // Reijnier Vinkeleskade, seen from the canal side
  put(78, [...four(2.5, 1.95), ...trio(2.5), ...four(6.6, 1.95), ...trio(6.6), ...stair(9.85)], [4.55], [6.6]);
  put(82, [...two(3), small(3, 1.05), ...stair(5.4, door(5.4)), ...two(8.1), small(8.1, 1.05)], [0.3]);
  put(90, [...two(2.95), small(2.95, 1.05), ...stair(5.4, door(5.4)), small(4.75, 0.42), small(6.05, 0.42), ...two(7.95), small(7.95, 1.05)], [0.35]);
  put(0, [...stair(2.7), ...group(6), ...trio(6), ...group(9.3), ...trio(9.3), ...two(15.05), small(15.05, 1.05)], [12.45], [6]);
  // the west end
  put(1, [...four(2.55), ...trio(2.55), ...group(6.2, 1.06, 1.2), ...trio(6.2), ...two(9.85, 1.2), small(9.85, 0.95), ...stair(12), ...stair(15.1), ...two(17.3, 1.2), small(17.3, 0.95), ...group(20.9, 1.06, 1.2), ...trio(20.9), ...four(24.6), ...trio(24.6)], [8.1, 19], [6.2, 20.9]);

  // Daniel de Langestraat
  put(2, [...two(0.85, 1.15), small(0.85, 0.95), ...group(6.85, 1.13, 1.3), ...trio(6.85), ...group(10.4, 1.13, 1.3), ...trio(10.4), ...stair(14.1)], [3.45], [6.85]);
  put(4, [...four(2.1), ...trio(2.1)], [0.25], [2.1]);
  /** A set-back part between two outside stairs: `R` its wall, 12.4 m long and 1.5 m behind the fronts. */
  const twinStairs = (R: Front) => {
    const arch = (t: number): Win => ({h: {t, w: 0.95, y0: 3.62, y1: 5.85, rise: 0.475, seg: 6}, k: 'plain'}), L = R.len;
    const rows: P2[] = [F2, F3], ws: Win[] = [...[4.35, L - 4.2].flatMap(t => [...storeys(t, 2.02, 'four', rows), ...trio(t, 0.8)]), ...[5, L - 4.8].flatMap(t => storeys(t, 2.02, 'four', [G, F1])), ...[0.55, L - 0.4].flatMap(t => [...storeys(t, 0.4, 'one', rows), small(t, 0.42)])];
    const arches = [arch(0.72), arch(L - 0.72)];
    const holes = [...ws.map(w => w.ring ?? outline(w.h)), ...arches.map(a => outline(a.h))];
    R.face(rect(0, L, 0, 0.42), [], 0, FOOT); R.face(rect(0, L, 0.42, TOP), holes, 0, BRICK);
    for (const w of ws) { R.rim(w.ring ?? outline(w.h), -0.14, 0, BRICK, true); window(R, w); }
    for (const a of arches) { R.rim(outline(a.h), -0.8, 0, BRICK, true); R.face(outline(a.h), [], -0.8, FOOT); R.hood(a.h, FOOT, 0.2, 0.05); R.box(a.h.t - 0.38, a.h.t + 0.38, 3.62, 5.5, -0.8, -0.74, DOOR); }
    pipe(R, L / 2 + 0.05);
    for (const s of [1, -1]) {
      const x = (v: number) => (s > 0 ? v : L - v), turn = (r: P2[]): P2[] => (s > 0 ? r : r.map(([t, y]) => [L - t, y] as P2).reverse());
      const span = (a: number, d: number): [number, number] => (s > 0 ? [a, d] : [L - d, L - a]);
      // the stair block with its door, flush with the neighbouring front but for a hand's breadth
      const d: Win = {h: {t: x(0.68), w: 0.98, y0: 0.12, y1: 2.55}, k: 'door'}, ring = turn([[0, 0], [2.6, 0], [2.6, 3.02], [2.25, 3.05], [1.12, 4.5], [0, 4.5]]), o = 1.18;
      R.face(ring, [outline(d.h)], o, BRICK); R.rim(outline(d.h), o - 0.14, o, BRICK, true); R.patch(d.h.t - 0.49, d.h.t + 0.49, 0.12, 2.55, o - 0.14, WHITE); R.box(d.h.t - 0.41, d.h.t + 0.41, 0.12, 2.47, o - 0.14, o - 0.08, DOOR); R.box(d.h.t - 0.13, d.h.t + 0.13, 1.35, 2.2, o - 0.08, o - 0.035, 'slate');
      R.face(turn([[1.12, 3.4], [2.25, 2.1], [2.25, 3.05], [1.12, 4.5], [0, 4.5], [0, 3.4]]).slice().reverse(), [], o - 0.24, BRICK);
      R.slab(turn([[0, 4.5], [1.12, 4.5], [2.25, 3.05], [2.6, 3.02], [2.6, 3.17], [2.32, 3.2], [1.2, 4.66], [0, 4.66]]), o - 0.27, o + 0.04, EDGE);
      R.box(...span(0, 1.12), 3.2, 3.56, 0, o - 0.24, EDGE);
      for (let i = 0; i < 6; i++) R.box(...span(1.12 + i * 0.247, 1.12 + (i + 1) * 0.247), 0.05, 3.4 - i * 0.23, 0, o - 0.24, EDGE);
      flight(R, ...span(2.6, 3.65), 2.02, 0.95, 2.55, s);
    }
  };
  /** Half-landing at height `y` from the wall to `o0`, and steps down from there to the pavement at `o1`, between two brick cheeks. */
  function flight(R: Front, t0: number, t1: number, y: number, o0: number, o1: number, outer: number) {
    R.box(t0 + 0.08, t1 - 0.08, 0, y, 0, o0, EDGE); const n = 8, r = (o1 - o0) / n; for (let i = 0; i < n; i++) R.box(t0 + 0.2, t1 - 0.2, 0, y - (i + 1) * y / (n + 1), o0 + i * r, o0 + (i + 1) * r, EDGE);
    for (const [a, d, side] of [[t0, t0 + 0.2, -1], [t1 - 0.2, t1, 1]]) {
      const whole = side === outer, l = whole ? 0 : 1.2, ring: P2[] = [[l, 0], [o1 + 0.12, 0], [o1 + 0.12, 0.85], [o0 + 0.1, y + 0.95], [l, y + 0.95]], stone: P2[] = [[l, y + 0.95], [o0 + 0.1, y + 0.95], [o1 + 0.12, 0.85], [o1 + 0.12, 1], [o0 + 0.14, y + 1.1], [l, y + 1.1]];
      const S = fr(R.at(a, 0), R.at(a, 3)); S.prism(ring, -(d - a), 0, BRICK); S.prism(stone, -(d - a) - 0.03, 0.03, EDGE);
    }
  }
  /** The set-back part with one porch in the middle over two doors, and a ground-floor block with a brick balcony at either end. */
  const porch = (R: Front) => {
    const L = R.len, m = L / 2, rows: P2[] = [F2, F3], ws: Win[] = [-1, 1].flatMap(s => [...[2.28, 4.18].flatMap(d => storeys(m + s * d, 1.5, 'two', rows)), hex(m + s * 3.22), ...[2.07, 2.62, 3.82, 4.37].map(d => small(m + s * d, 0.42)), at(m + s * 2.77, 0.62, F1, 'one'), at(m + s * 4.5, 1.3, [4.5, F1[1]], 'two'), at(m + s * 1.75, 0.3, [4.65, 5.25], 'small')]);
    const a: Hole = {t: m, w: 2.3, y0: 3.3, y1: 6.3, rise: 0.8, seg: 8};
    R.face(rect(0, L, 0, 0.42), [], 0, FOOT); R.face(rect(0, L, 0.42, TOP), [...ws.map(w => w.ring ?? outline(w.h)), outline(a)], 0, BRICK);
    for (const w of ws) { R.rim(w.ring ?? outline(w.h), -0.14, 0, BRICK, true); window(R, w); }
    R.rim(outline(a), -0.9, 0, BRICK, true); R.face(outline(a), [], -0.9, FOOT); R.hood(a, FOOT, 0.22, 0.05);
    R.box(m - 1, m + 1, 3.3, 5.75, -0.9, -0.84, WHITE); for (const s of [-1, 1]) R.box(m + s * 0.55 - 0.38, m + s * 0.55 + 0.38, 3.3, 5.65, -0.84, -0.78, DOOR);
    // the perron
    const o = 1.3, ds = [-0.62, 0.62].map(d => ({t: m + d, w: 0.96, y0: 0.12, y1: 2.55})), ring: P2[] = [[m - 2.4, 0], [m + 2.4, 0], [m + 2.4, 3], [m + 1.42, 3.98], [m - 1.42, 3.98], [m - 2.4, 3]];
    R.face(ring, ds.map(d => outline(d)), o, BRICK); R.face(ring.slice().reverse(), [], o - 0.24, BRICK);
    R.slab([[m - 2.4, 3], [m - 1.42, 3.98], [m + 1.42, 3.98], [m + 2.4, 3], [m + 2.4, 3.18], [m + 1.48, 4.13], [m - 1.48, 4.13], [m - 2.4, 3.18]], o - 0.27, o + 0.04, EDGE);
    for (const d of ds) { R.rim(outline(d), o - 0.14, o, BRICK, true); R.patch(d.t - 0.48, d.t + 0.48, 0.12, 2.55, o - 0.14, WHITE); R.box(d.t - 0.4, d.t + 0.4, 0.12, 2.47, o - 0.14, o - 0.08, DOOR); R.box(d.t - 0.13, d.t + 0.13, 1.35, 2.2, o - 0.08, o - 0.035, 'slate'); }
    R.box(m - 1.4, m + 1.4, 3, 3.3, 0, o - 0.24, EDGE);
    for (const s of [-1, 1]) {
      const span = (p: number, q: number): [number, number] => (s > 0 ? [m + p, m + q] : [m - q, m - p]);
      for (let i = 0; i < 5; i++) R.box(...span(1.4 + i * 0.2, 1.6 + i * 0.2), 0.05, 3.08 - i * 0.22, 0, o - 0.24, EDGE);
      flight(R, ...span(2.4, 3.42), 2.02, 0.95, 2.35, s);
      // the ground-floor block and its balcony
      const D = 1.5, [x0, x1] = span(m - 2.35, m), c = (x0 + x1) / 2, g = at(c + s * 0.1, 1.15, G, 'two'), end = s > 0 ? x0 : x1, side = s > 0 ? fr(R.at(end, 0), R.at(end, D)) : fr(R.at(end, D), R.at(end, 0));
      R.face(rect(x0, x1, 0, 0.42), [], D, FOOT); R.face(rect(x0, x1, 0.42, 3.75), [outline(g.h)], D, BRICK); R.rim(outline(g.h), D - 0.14, D, BRICK, true);
      const Z = fr(R.at(0, D), R.at(L, D)); window(Z, g); wall(side, [], {y1: 3.75});
      R.box(x0 + 0.05, x1 - 0.05, 3.1, 3.38, 0, D - 0.22, EDGE); R.face(rect(x0, x1, 3.3, 3.75).slice().reverse(), [], D - 0.22, BRICK);
      for (let i = 0; i < 9; i++) { const t = x0 + 0.12 + i * (x1 - x0 - 0.24) / 8; R.box(t - 0.07, t + 0.07, 3.75, 4.2, D - 0.2, D, BRICK); }
      for (let i = 1; i < 6; i++) { const t = i * D / 6; side.box(t - 0.07, t + 0.07, 3.75, 4.2, -0.2, 0, BRICK); }
      const e0 = s > 0 ? x0 : x0 + 0.03, e1 = s > 0 ? x1 - 0.03 : x1; R.prism(rect(e0, e1, 4.2, 4.4), D - 0.24, D + 0.04, EDGE); side.prism(rect(0.02, D - (s > 0 ? 0.24 : 0), 4.2, 4.4), -0.24, 0.04, EDGE); R.prism(rect(e0, e1, 3.75, 3.83), D - 0.22, D + 0.02, EDGE);
      pipe(R, s > 0 ? L - 0.25 : 0.25);
    }
  };
  /** Wall set back behind two fronts, with its two cheeks; returns its corners. */
  const recess = (p: P2, q: P2, depth: number, f: (R: Front) => void): P2[] => { const C = fr(p, q), a = C.at(0, -depth), e = C.at(C.len, -depth); wall(fr(p, a)); wall(fr(e, q)); f(fr(a, e)); return [p, a, e, q]; };
  const S1 = E(8), S2 = E(12), S3 = E(16), S4 = E(24);
  const c1 = recess(S1.at(8.9), S2.at(2.2), 1.5, porch), c2 = recess(S2.at(11.25), S3.at(2.4), 1.5, porch), b1 = recess(O[5], O[8], 1.5, twinStairs), b2 = recess(O[17], O[24], 1.5, twinStairs);
  const front = (p: P2, q: P2, wins: Win[], beams: number[]) => { const F = fr(p, q); wall(F, wins); beams.forEach(t => beam(F, t)); };
  front(O[8], c1[0], [...four(2.35), ...trio(2.35), ...four(6.75), ...trio(6.75)], [2.35, 6.75]);
  front(c1[3], c2[0], [...group(2.45, 1.05, 1.25), ...trio(2.45), ...group(6.7, 1.05, 1.25), ...trio(6.7)], [2.45, 6.7]);
  front(c2[3], O[17], [...four(2.15), ...trio(2.15), ...four(6.55), ...trio(6.55)], [2.15, 6.55]);
  for (const i of [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23]) done.add(i);
  wall(S4, [...four(2.35, 1.95), ...trio(2.35), ...stair(5.9), ...two(8.55, 1.15), small(8.55, 0.9), ...slit(9.85, 0.5), hex(9.85), ...two(11.15, 1.15), small(11.15, 0.9)]); pipe(S4, 13.2); beam(S4, 2.35); done.add(24);

  // the canted corners
  for (const [i, w, a] of [[26, 1.38, 0], [27, 1.28, 1], [28, 1.38, 0], [40, 1.38, 0], [41, 1.28, 1], [42, 1.38, 0]]) put(i, [...two(E(i).len / 2, w), a ? hex(E(i).len / 2) : small(E(i).len / 2, 1)], [], a ? [E(i).len / 2] : []);
  // east side
  put(30, [...two(2.85, 1.18), small(2.85, 0.6), ...group(5.55, 0.98, 1.2), ...trio(5.55)], [], [5.55]);
  put(34, [...two(2.65), ...trio(2.65, 0.66), ...stair(5.15, door(5.15)), ...two(7.75), ...trio(7.75, 0.66)], [0.55]);
  put(38, [...group(3.25, 1, 1.2), ...trio(3.25), ...two(5.85, 1.05), small(5.85, 0.6)], [], [3.25]);
  // the court side of the Harmoniehof
  const n = two; put(44, [...n(3.25, 1.25), small(3.25, 0.65), ...n(5.4, 1.25), hex(5.4), ...n(7.55, 1.25).slice(1), small(7.55, 0.65), doors(7.6)], [0.15]);
  put(48, [...group(2.85, 1.03, 1.25), small(2.0), small(2.85, 0.65), small(3.7), ...stair(5.15, door(5.15))], [], [2.85]);
  put(49, [...four(1.2, 1.75), ...trio(1.2, 0.62)], [0.12]);
  put(51, [...two(1.75, 1.35), hex(1.75)], [], [1.75]); put(52, [...slit(0.68, 0.8)]);
  // a flat strip of wall in the hollow corner carries the stair light and the door
  { const A = E(53, 54), hollow = O[55], cut = (p: P2, d: number): P2 => { const l = Math.hypot(p[0] - hollow[0], p[1] - hollow[1]); return [hollow[0] + (p[0] - hollow[0]) * d / l, hollow[1] + (p[1] - hollow[1]) * d / l]; };
    const h0 = cut(O[54], 0.95), h1 = cut(O[56], 0.95), M = fr(h0, h1); wall(A); wall(fr(O[54], h0)); wall(M, [strip(M.len / 2), hex(M.len / 2), door(M.len / 2)]); wall(fr(h1, O[56])); for (const i of [53, 54, 55]) done.add(i); O[55] = h0; O.splice(56, 0, h1); }
  // from here the corner numbers stand one higher
  const put1 = (i: number, wins: Win[], pipes: number[] = [], beams: number[] = []) => { const F = fr(O[i + 1], O[i + 2]); wall(F, wins); pipes.forEach(t => pipe(F, t)); beams.forEach(t => beam(F, t)); done.add(i); };
  put1(56, slit(0.71, 0.8));
  put1(57, [...four(1.9, 2.1), small(1.05), small(1.9, 0.75), small(2.75)]);
  put1(58, [...four(2.25, 2.1), ...trio(2.25), ...four(6.15, 2.1), ...trio(6.15)], [0.12], [2.25]);
  put1(60, [strip(1.45), small(1.45, 0.45), doors(1.5), ...four(4.35), ...trio(4.35)], [], [4.35]);
  put1(65, [...four(2), ...trio(2), ...stair(5.05), ...four(8.2), ...trio(8.2)], [], [2]);
  put1(70, [...four(2.6), ...trio(2.6), strip(5.1), small(5.1, 0.45), doors(5.1)], [0.2], [2.6]);
  put1(72, [...slit(2.05).slice(1), small(2.05, 0.45), door(1.8), ...four(4.85, 1.95), ...trio(4.85), ...four(8.5, 1.95), ...trio(8.5), ...four(12.25, 1.95), small(11.45), small(12.25, 0.7), small(13.05)], [10.4], [8.5]);
  put1(73, [...slit(0.78, 0.72), hex(0.78)]); put1(77, [...slit(0.75, 0.72), hex(0.75)]);

  // the canted bays: chamfer, face, chamfer. The low ones stop at BAYTOP and the wall runs on behind them.
  const low: number[] = [31, 35, 61, 67], tall = [45, 79, 83, 87, 91];
  const q = (i: number) => (i >= 56 ? i + 1 : i);
  for (const i of [...low, ...tall]) {
    const y1 = low.includes(i) ? BAYTOP : TOP, [p0, p1, p2, p3] = [0, 1, 2, 3].map(k => O[q(i + k) % O.length]), C1 = fr(p0, p1), M = fr(p1, p2), C2 = fr(p2, p3);
    wall(C1, slit(C1.len / 2, 0.6), {y1}); wall(M, [...two(M.len / 2, 1.24), ...(y1 === TOP ? [hex(M.len / 2)] : [])], {y1}); wall(C2, slit(C2.len / 2, 0.6), {y1});
    if (y1 < TOP) { const B = fr(p0, p3); wall(B, [], {y0: BAYTOP - 0.1}); cap([p0, p1, p2, p3], y1, 'slate'); cornice([p0, p1, p2, p3], y1 + 0.02, [3], 0.1); }
    for (const k of [0, 1, 2]) done.add(i + k);
  }
  // returns and corners without windows
  for (let i = 0; i < 94; i++) if (!done.has(i)) wall(fr(O[q(i)], O[q(i + 1) % O.length]));

  // ================= roof
  const skip = new Set(low.flatMap(i => [q(i + 1), q(i + 2)]));
  O.forEach((p, i) => { if (i === 5) upper.push(...b1.slice(0, 3)); else if (i === 8) upper.push(p, ...c1, ...c2, ...b2); else if ((i > 5 && i < 8) || (i > 8 && i < 25) || skip.has(i)) return; else upper.push(p); });
  cap(upper, TOP - 0.02, 'slate', COURT); cornice(upper, TOP);
  // squat brick chimneys
  for (const [x, z] of [[-46, -22], [-40, -36], [-19, -49], [-3, -60], [8, -52], [24, -36], [42, -26], [54, -12], [63, -4], [58, 14], [45, 14], [27, 8.5], [10, 3], [-10, -2.5], [-28, -9]] as P2[]) { const c = fr([x - 1.1, z + 0.4], [x + 1.1, z + 0.4]); c.prism(rect(0, 2.2, TOP - 0.05, 16.9), -0.8, 0, BRICK); c.prism(rect(-0.06, 2.26, 16.9, 17), -0.86, 0.06, EDGE); }

  // ================= court: plain two-light windows (inferred)
  COURT.forEach((p, i) => {
    const F = fr(p, COURT[(i + 1) % COURT.length]), k = F.len < 2.4 ? 0 : Math.max(1, Math.floor((F.len - 0.6) / 4.8));
    wall(F, Array.from({length: k}, (_, j) => (j + 0.5) * F.len / k).flatMap(t => storeys(t, 1.5, 'plain', [G, F1, F2, F3])));
  });
  cornice(COURT, TOP, [], 0.1);
}
