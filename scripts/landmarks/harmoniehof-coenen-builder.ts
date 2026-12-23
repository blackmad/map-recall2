/**
 * Harmoniehof, the "red block" (B. van den Nieuwen Amstel jr., 1925-26, rijksmonument 527816), rebuilt from the municipal street
 * panoramas of 2024 and 2025. A closed block on the BAG outline (harmoniehof-coenen-footprints.json):
 *  - red brick fronts of three storeys with wide white four-light windows, over a ground storey of paired black sashes on a dark plinth;
 *  - a set-back attic storey in brown brick that sweeps forward to each stair tower;
 *  - six canted brown stair towers standing in a niche of the red wall: white soffit, a corner light on two landings, a white glazed band
 *    under the peak, and below them either a cream sculpted lintel over a black door, or a brick balcony with a white edge;
 *  - four taller corners: windows wrapping the chamfer between grey sculpted piers, and on the Coenenstraat a brown bay with long balconies.
 * Fronts are in metres from the viewer's left, read off panoramas rectified onto the BAG walls. The court cannot be seen from any
 * street: plain windows, inferred.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {upwardRoofPlane} from './house-geometry';
import {Front, outline, rect, type Col, type Hole, type P2} from './masonry-front-kit';

/** Top of the red fronts, of the attic storey and corners; ground storey head; wall height the attic starts at. */
const LOW = 13.05, HIGH = 15.9, GF = 3.1, ROOF = 12.9;
/** Storey rows (sill, head) and the ground-floor sashes. */
const F1: P2 = [4.1, 5.65], F2: P2 = [7.1, 8.65], F3: P2 = [10.15, 11.7], G: P2 = [1.2, 2.95];
const ROWS = [F1, F2, F3], SMALL: P2[] = [[6.85, 7.6], [9.85, 10.6]];
const BACK = -2.8, NICHE = 0.5, HALF = 1.8;

const RED: Col = 'brick', BROWN: Col = 'bronze', DARK: Col = 'greyBrick', CREAM: Col = 'stone', PIER: Col = 'ochre';

/** Outline corners of the BAG plan used below (native metres). */
const P: Record<string, P2> = {
  k0: [-43.82, 39.12], k1: [-36.45, 42.52], k2: [-29.78, 44.63], k3: [-28.55, 43.98], k4: [-27.36, 39.93], k6: [-25.07, 34.5], k7: [-7.94, 39.71], k8: [-6.45, 38.51],
  k9: [-3.92, 39.3], k10: [-2.69, 38.59], k11: [7.04, 5.82], k12: [7.2, 2.2], k13: [6.87, 0.73], k14: [5.56, -1.98], k15: [-11.51, -27.21], k16: [-13.33, -27.1],
  k17: [-14.82, -29.28], k18: [-16.16, -29.59], k19: [-63.01, 2.08], k20: [-61.65, 4.13], k21: [-66.75, 7.65], k22: [-66.31, 8.29], k23: [-68.2, 9.57],
  k24: [-68.46, 10.98], k25: [-66.93, 13.27], k26: [-67.7, 14.89], k27: [-61.42, 23.97], k28: [-58.88, 27.05], k29: [-53.84, 32.05], k30: [-50.45, 34.83],
};
const COURT: P2[] = [[-46.78, 4.59], [-45.98, 5.75], [-40.54, 1.98], [-41.28, 0.85], [-31.31, -5.96], [-30.6, -4.8], [-24.61, -8.99], [-25.3, -10.03], [-15.97, -16.4], [-8.03, -4.65],
  [-9.27, -3.79], [-5.37, 1.99], [-4.1, 1.11], [-1.52, 5.03], [-2.48, 8.13], [-4.23, 7.55], [-5.04, 10.09], [-6.2, 9.63], [-8.22, 16.18], [-6.97, 16.48], [-10.4, 27.58], [-26.72, 22.75],
  [-28.25, 27.48], [-29.85, 26.93], [-30.84, 30.31], [-35.3, 29.08], [-35.66, 30.28], [-39.21, 29.18], [-42.65, 26.33], [-41.68, 25.27], [-45.42, 21.91], [-46.45, 23.01],
  [-49.97, 19.71], [-53.51, 14.55], [-52.73, 13.97], [-54.11, 11.89], [-53.37, 11.38], [-54.42, 9.71]];

export function buildHarmoniehofCoenen(_w: number, _d: number, b: BuildingTools): void {
  const fr = (p: P2, q: P2) => new Front(b, p, q), W = (i: number, j: number) => fr(P[`k${i}`], P[`k${j}`]);
  const shape = (pts: P2[]) => new T.Shape(pts.map(p => new T.Vector2(...p)));
  const cap = (pts: P2[], y: number, c: Col, hole?: P2[]) => { const s = shape(pts); if (hole) s.holes = [new T.Path(hole.map(p => new T.Vector2(...p)))]; b.add(upwardRoofPlane(s, y), c); };

  // ================= openings
  type Kind = 'four' | 'three' | 'cross' | 'two' | 'one' | 'sash';
  const hole = (t: number, w: number, [y0, y1]: P2): Hole => ({t, w, y0, y1});
  /** Window in a hole: white casement frame near the wall face, its lights and a projecting sill. */
  const window = (F: Front, h: Hole, kind: Kind, o = 0) => {
    const {t, w, y0, y1} = h, x0 = t - w / 2, x1 = t + w / 2, sash = kind === 'sash', c: Col = sash ? 'dark' : 'frame', e = sash ? 0.12 : w < 1 ? 0.09 : 0.13, z = o - 0.13;
    F.patch(x0, x1, y0, y1, z, 'glass');
    F.face(outline(h), [rect(x0 + e, x1 - e, y0 + e, y1 - e)], z + 0.07, c);
    const up = (x: number, bw: number, a = y0 + e, d = y1 - e) => F.patch(x - bw / 2, x + bw / 2, a, d, z + 0.075, c), across = (y: number, bw: number) => F.patch(x0 + e, x1 - e, y - bw / 2, y + bw / 2, z + 0.08, c);
    if (kind === 'four') for (const f of [0.215, 0.5, 0.785]) up(x0 + w * f, 0.11);
    if (kind === 'three') for (const f of [1 / 3, 2 / 3]) up(x0 + w * f, 0.1);
    if (kind === 'two') up(t, 0.12);
    if (kind === 'cross') { if (w > 1.3) { up(t, 0.13); for (const f of [0.27, 0.73]) up(x0 + w * f, 0.045); } else up(t, 0.06); for (const f of [0.36, 0.64]) across(y0 + (y1 - y0) * f, 0.045); }
    if (sash) { const m = y0 + (y1 - y0) * 0.6; across(m, 0.13); for (const f of w > 0.9 ? [0.35, 0.65] : [0.5]) up(x0 + w * f, 0.06, m, y1 - e); F.box(x0 - 0.08, x1 + 0.08, y0 - 0.09, y0, o, o + 0.07, PIER); }
    else F.box(x0 - 0.08, x1 + 0.08, y0 - 0.08, y0, o, o + 0.08, 'frame');
  };
  interface Win {h: Hole; k: Kind}
  const col = (t: number, w: number, k: Kind, rows: P2[] = ROWS): Win[] => rows.map(r => ({h: hole(t, w, r), k}));
  const four = (...ts: number[]) => ts.flatMap(t => col(t, 2.6, 'four'));
  const pairs = (...ts: number[]): Win[] => ts.flatMap(t => [-0.82, 0.82].map(d => ({h: hole(t + d, 1.18, G), k: 'sash' as Kind})));
  const sash = (t: number, w = 1.15): Win => ({h: hole(t, w, G), k: 'sash'});
  /**
   * A stretch of front: dark plinth, ground storey (`g` its colour: red between the sashes, dark at the corners), upper wall to `top`.
   * `blind` holes are cut without a window; `split` changes the upper wall to brown from that height.
   */
  const wall = (F: Front, t0: number, t1: number, top: number, wins: Win[], o: {g?: Col; up?: Col; split?: number; blind?: Hole[]; foot?: number} = {}) => {
    const {g = RED, up = RED, split, blind = [], foot = 0} = o, hs = [...wins.map(w => w.h), ...blind];
    const zone = (y0: number, y1: number, c: Col) => { if (y1 > foot) F.wall(rect(t0, t1, Math.max(y0, foot), y1), hs.filter(h => h.y0 >= y0 - 1e-6 && h.y1 <= y1 + 1e-6 && h.t > t0 && h.t < t1), c, 0, 0.13); };
    if (g === DARK) zone(0, GF, DARK); else { zone(0, 1.05, DARK); zone(1.05, GF, g); }
    if (split) { zone(GF, split, up); zone(split, top, BROWN); } else zone(GF, top, up);
    for (const w of wins) window(F, w.h, w.k);
  };
  const coping = (p: P2, q: P2, y: number) => { const F = fr(p, q); F.box(0, F.len, y, y + 0.13, -0.3, 0.07, 'slate'); F.quad([0, y, -0.3], [0, y + 0.13, -0.3], [F.len, y + 0.13, -0.3], [F.len, y, -0.3], 'slate'); if (y > LOW) F.quad([F.len, 15.3, -0.05], [0, 15.3, -0.05], [0, y, -0.05], [F.len, y, -0.05], BROWN); };
  const pipe = (F: Front, t: number, y1 = LOW - 0.75) => { F.box(t - 0.06, t + 0.06, 0, y1, 0.03, 0.15, 'pink'); F.box(t - 0.14, t + 0.14, y1, y1 + 0.22, 0, 0.24, RED); };
  /** The hoisting drum under the parapet. */
  const drum = (F: Front, t: number) => { F.box(t - 0.17, t + 0.17, LOW - 0.62, LOW - 0.3, 0, 0.72, 'pink'); F.box(t - 0.06, t + 0.06, LOW - 0.3, LOW + 0.1, 0, 0.3, 'slate'); };
  /** Grey sculpted pier on the angle between two corner windows. */
  const pier = (F: Front, t: number, [y0, y1]: P2, w = 0.36) => {
    F.box(t - w / 2, t + w / 2, y0 - 0.12, y1 + 0.12, 0, 0.09, PIER); F.box(t - w / 2 - 0.05, t + w / 2 + 0.05, y1 - 0.2, y1 + 0.16, 0, 0.17, PIER); F.box(t - w * 0.28, t + w * 0.28, y0 + (y1 - y0) * 0.45, y1 - 0.32, 0.09, 0.15, PIER);
  };
  /** Black door in a cream surround under a sculpted cream lintel, on a dark ground storey; the wall carries `doorHole`. */
  const doorHole = (t: number): Hole => ({t, w: 1.62, y0: 0.1, y1: 3.0});
  const portal = (F: Front, t: number, l0: number, l1: number) => {
    F.box(l0, l1, 3.02, 3.42, 0, 0.16, CREAM); F.box(l0, l1, 3.42, 3.58, 0, 0.26, CREAM);
    for (const [a, d] of [[l0, l0 + 0.5], [l1 - 0.5, l1]]) { F.box(a, d, 2.82, 3.72, 0, 0.3, CREAM); F.box(a + 0.1, d - 0.1, 2.95, 3.3, 0.3, 0.36, CREAM); }
    F.face(rect(t - 0.81, t + 0.81, 0.1, 3.0), [rect(t - 0.52, t + 0.52, 0.14, 2.7)], -0.13, CREAM);
    F.rim(rect(t - 0.52, t + 0.52, 0.14, 2.7), -0.3, -0.13, CREAM, true); F.patch(t - 0.52, t + 0.52, 0.14, 2.7, -0.3, 'copper');
    F.box(t - 0.28, t + 0.28, 1.55, 2.4, -0.3, -0.24, 'slate'); F.box(t - 0.81, t + 0.81, 0, 0.13, -0.13, 0.22, PIER); F.box(t + 0.6, t + 0.68, 1.1, 1.7, -0.13, -0.05, 'copper');
  };

  // ================= stair towers
  interface Tower {F: Front; t: number; kind: 'door' | 'balcony'; tall?: -1 | 1}
  /** Plan of a tower from the viewer's left, (t, o) from its centre: niche corner, cant, face, cant, niche corner. */
  const PLAN: P2[] = [[-1.2, -NICHE], [-0.95, -0.22], [-0.5, 0.34], [0.5, 0.34], [0.95, -0.22], [1.2, -NICHE]];
  const FLARE: P2[] = [[1.2, -NICHE], [1.75, -1.15], [2.5, -1.95], [3.6, BACK]];
  const tower = ({F, t, kind, tall}: Tower) => {
    const at = (p: P2) => F.at(t + p[0], p[1]), tallRows: P2[] = kind === 'door' ? [[7.0, 8.05], [10.15, 11.2]] : [[7.15, 8.8], [10.2, 11.95]];
    const half = (s: number) => (tall === s ? 1.12 : HALF);
    // the niche: its cheeks, back wall with the small landing window under the soffit
    for (const s of [-1, 1]) {
      const [p, q]: [P2, P2] = [F.at(t + s * half(s), 0), F.at(t + s * (tall === s ? 1.12 : 1.2), -NICHE)], N = s < 0 ? fr(p, q) : fr(q, p), y = tall === s ? HIGH : LOW;
      N.wall(rect(0, N.len, GF, y), [], RED); coping(...(s < 0 ? [p, q] : [q, p]) as [P2, P2], y);
    }
    const nb = fr(F.at(t - 1.2, -NICHE), F.at(t + 1.2, -NICHE)), lw: Hole = {t: 1.2, w: 1.0, y0: 4.05, y1: 5.3};
    nb.wall(rect(0, nb.len, GF, 6.2), [lw], RED, 0, 0.13); window(nb, lw, 'two');
    // the shaft: five faces, the three outer ones with a wrapping light on each landing
    const y0 = 5.72, foot: P2[] = [];
    PLAN.slice(1).forEach((q, i) => {
      const p = PLAN[i], S = fr(at(p), at(q)), outer = i > 0 && i < 4, hs = outer ? tallRows.map(r => hole(S.len / 2, S.len - (i === 2 ? 0.02 : 0.02), r)) : [];
      S.wall(rect(0, S.len, y0, HIGH), outer ? [...hs, ...lanternHoles(S)] : hs, BROWN, 0, 0.1);
      for (const h of hs) {
        S.patch(0.01, S.len - 0.01, h.y0, h.y1, -0.1, 'glass'); S.face(outline(h), [rect(0.1, S.len - 0.1, h.y0 + 0.12, h.y1 - 0.12)], -0.01, 'frame');
        if (kind === 'balcony') { S.patch(S.len / 2 - 0.03, S.len / 2 + 0.03, h.y0 + 0.1, h.y1 - 0.1, -0.005, 'frame'); for (const f of [0.36, 0.64]) { const y = h.y0 + (h.y1 - h.y0) * f; S.patch(0.1, S.len - 0.1, y - 0.025, y + 0.025, -0.003, 'frame'); } }
        S.box(-0.02, S.len + 0.02, h.y0 - 0.09, h.y0 + 0.02, 0, 0.07, 'frame');
      }
      // the white glazed band under the peak
      if (outer) lantern(S);
      foot.push(p);
    });
    // white soffit
    const grow = PLAN.map(([x, o]) => [x * 1.07, o > -0.4 ? o + 0.07 : o] as P2);
    grow.slice(1).forEach((q, i) => { const S = fr(at(grow[i]), at(q)); S.patch(0, S.len, 5.5, 5.74, 0, CREAM); });
    const under = upwardRoofPlane(shape(grow.map(at)), 5.5), ix = under.index!; for (let k = 0; k < ix.count; k += 3) { const v = ix.getX(k + 1); ix.setX(k + 1, ix.getX(k + 2)); ix.setX(k + 2, v); }
    under.computeVertexNormals(); b.add(under, CREAM); cap(grow.map(at), 5.74, CREAM);
    if (kind === 'door') {
      F.wall(rect(t - HALF, t + HALF, 0, GF), [doorHole(t)], DARK, 0, 0.13); portal(F, t, t - HALF, t + HALF);
      ledge(F, t, half(-1), half(1), GF + 0.02);
    } else {
      const g = sash(t, 1.3); F.wall(rect(t - half(-1), t + half(1), 0, GF), [g.h], DARK, 0, 0.13); window(F, g.h, 'sash');
      // a brick balcony, canted at its ends, between two white edges
      const l = -half(-1) + 0.02, r = half(1) - 0.02, ring: P2[] = [[l, 0], [l + 0.3, 0.55], [r - 0.3, 0.55], [r, 0]];
      const run = (g2: number, a: number, d: number, c: Col) => { const pts = ring.map(([x, o]) => [x + Math.sign(x) * g2, o ? o + g2 : 0] as P2); pts.slice(1).forEach((q, i) => { const S = fr(at(pts[i]), at(q)); S.patch(0, S.len, a, d, 0, c); }); cap(pts.map(at), d, c); const u = upwardRoofPlane(shape(pts.map(at)), a), k = u.index!; for (let j = 0; j < k.count; j += 3) { const v = k.getX(j + 1); k.setX(j + 1, k.getX(j + 2)); k.setX(j + 2, v); } u.computeVertexNormals(); b.add(u, c); };
      run(0.07, 3.0, 3.18, CREAM); run(0, 3.18, 3.95, RED); run(0.07, 3.95, 4.12, CREAM);
      for (const x of [l + 0.55, r - 0.55]) F.box(t + x - 0.14, t + x + 0.14, 2.72, 3.0, 0, 0.34, CREAM);
      ledge(F, t, half(-1), half(1), GF + 0.9); 
    }
    for (const s of [-1, 1]) if (tall !== s) pipe(F, t + s * (HALF + 0.14));
  };
  /** Floor of a niche, closing the ground storey under it. */
  const ledge = (F: Front, t: number, l: number, r: number, y: number) => cap([F.at(t - l, 0), F.at(t + r, 0), F.at(t + Math.min(r, 1.2), -NICHE), F.at(t - Math.min(l, 1.2), -NICHE)], y, CREAM);
  /** Panes of the white glazed band across a brown wall. */
  const lanternHoles = (S: Front): Hole[] => { const n = Math.max(2, Math.round(S.len / 0.32)), p = (S.len - 0.12) / n; return Array.from({length: n}, (_, k) => hole(0.06 + (k + 0.5) * p, p * 0.6, [13.9, 14.77])); };
  /** The band itself, on a wall that carries `lanternHoles`. */
  const lantern = (S: Front) => {
    const hs = lanternHoles(S); S.slab(rect(-0.02, S.len + 0.02, 13.7, 14.95), 0, 0.05, CREAM, hs.map(h => outline(h)));
    for (const h of hs) S.patch(h.t - h.w / 2, h.t + h.w / 2, 13.9, 14.77, -0.1, 'glass');
    S.box(-0.03, S.len + 0.03, 13.6, 13.7, 0, 0.1, CREAM); S.box(-0.03, S.len + 0.03, 14.95, 15.05, 0, 0.1, CREAM);
  };
  /** Where the attic wall runs behind a tower: its flare on the viewer's right or left, outermost point last. */
  const flare = ({F, t}: Tower, s: 1 | -1) => FLARE.map(([x, o]) => F.at(t + s * x, o));

  // ================= the fronts
  const N = W(18, 19), Q = W(20, 21), C = W(26, 27), C2 = W(27, 28), C3 = W(28, 29), C4 = W(29, 30), C5 = W(30, 0), C6 = W(0, 1), C7 = W(1, 2), V = W(3, 4), S = W(6, 7), S2 = W(8, 9), D = W(10, 11), D2 = W(11, 12), D3 = W(12, 13), D4 = W(13, 14), E = W(14, 15);
  const towers: Record<string, Tower> = {
    n1: {F: N, t: 4.04, kind: 'balcony', tall: -1}, n2: {F: N, t: 23.0, kind: 'door'}, n3: {F: N, t: 42.07, kind: 'door'}, c1: {F: C, t: 5.0, kind: 'balcony', tall: -1}, c2: {F: C4, t: 2.4, kind: 'door'},
    d1: {F: D, t: 23.1, kind: 'door'}, e1: {F: E, t: 6.8, kind: 'door'}, e2: {F: E, t: 26.05, kind: 'balcony', tall: 1},
  };
  for (const k of Object.values(towers)) tower(k);
  const l = (k: Tower) => k.t - HALF, r = (k: Tower) => k.t + HALF, {n1, n2, n3, c1, c2, d1, e1, e2} = towers;

  // Joh. M. Coenenstraat
  const nW = [7.55, 11.6, 15.6, 19.5], nX = [26.55, 30.65, 34.55, 38.55], nY = [45.65, 49.6, 53.6];
  wall(N, r(n1), l(n2), LOW, [...four(...nW), ...pairs(...nW)]); wall(N, r(n2), l(n3), LOW, [...four(...nX), ...pairs(...nX)]); wall(N, r(n3), N.len, LOW, [...four(...nY), ...pairs(...nY)]);
  for (const t of [7.55, 19.5, 26.55, 38.55, 45.65, 53.6]) drum(N, t);
  // Gerard Terborgstraat, the long curve
  wall(C, r(c1), C.len, LOW, [...four(9.05), ...pairs(9.05)]); drum(C, 9.05);
  wall(C2, 0, C2.len, LOW, [...four(2.0), ...pairs(2.0)]); wall(C3, 0, C3.len, LOW, [...four(1.75, 5.4), ...pairs(1.75, 5.4)]);
  wall(C4, 0, l(c2), LOW, []); wall(C4, r(c2), C4.len, LOW, []); drum(C3, 5.4);
  wall(C5, 0, C5.len, LOW, [...four(1.95, 6.1), ...pairs(1.95, 6.1)]); drum(C5, 1.95);
  wall(C6, 0, C6.len, LOW, [...four(2.1, 6.2), ...pairs(2.1, 6.2)]);
  wall(C7, 0, 4.45, LOW, [...four(1.95), ...pairs(1.95)]); drum(C7, 1.95); pipe(C7, 4.45);
  wall(C7, 4.45, C7.len, LOW, [...col(5.95, 1.65, 'cross'), sash(5.95, 1.3)], {g: DARK});
  const C8 = W(2, 3); wall(C8, 0, C8.len, LOW, [...col(C8.len / 2, 0.86, 'cross'), sash(C8.len / 2, 0.86)], {g: DARK});
  for (const y of ROWS) { pier(C7, C7.len - 0.2, y); pier(C8, 0.12, y, 0.24); pier(C8, C8.len - 0.12, y, 0.24); }
  // Harmoniehof, the small square
  wall(V, 0, 4.25, LOW, [...col(1.25, 1.6, 'cross'), sash(1.25, 1.3)], {g: DARK}); for (const y of ROWS) pier(V, 0.2, y);
  wall(S, 0, 4.35, LOW, [...four(2.35), sash(1.5), sash(3.1)], {g: DARK}); wall(S, 4.35, 12.5, LOW, [...four(6.4, 10.55), sash(5.75), sash(7.2), sash(9.8), sash(11.3)], {g: DARK});
  const yard: Hole = {t: 14.05, w: 1.7, y0: 0.55, y1: 2.5};
  wall(S, 12.5, 15.7, LOW, col(14.05, 1.6, 'cross'), {g: DARK, blind: [yard]}); S.patch(13.2, 14.9, 0.55, 2.5, -0.13, 'copper'); for (const x of [13.45, 13.85, 14.25, 14.65]) S.box(x - 0.13, x + 0.13, 2.65, 2.95, 0, 0.04, 'slate');
  pipe(S, 12.55); drum(S, 10.55);
  // Daniel de Langestraat
  const dW = [7.4, 11.65, 15.6, 19.45], dX = [26.65, 31.3];
  wall(D, 0, 5.3, LOW, [...col(1.15, 1.65, 'cross'), ...col(3.9, 1.6, 'cross'), sash(1.1, 1.3), sash(3.95)], {g: DARK}); pipe(D, 2.55);
  wall(D, 5.3, l(d1), LOW, [...four(...dW), ...pairs(...dW)]); wall(D, r(d1), D.len, LOW, [...four(...dX), ...pairs(...dX)]); for (const t of [7.4, 19.45, 26.65]) drum(D, t);
  wall(D2, 0, D2.len, LOW, [...four(1.85), ...pairs(1.85)]); wall(D3, 0, D3.len, LOW, []); wall(D4, 0, D4.len, LOW, [...four(1.45), ...pairs(1.45)]);
  const eW = [10.4, 14.4, 18.4, 22.35];
  wall(E, 0, l(e1), LOW, [...four(3.3), ...pairs(3.3)]); wall(E, r(e1), l(e2), LOW, [...four(...eW), ...pairs(...eW)]); for (const t of [3.3, 10.4, 22.35]) drum(E, t);
  // corner of the Harmoniehof square and the Daniel de Langestraat
  const S3 = W(9, 10); wall(S2, 0.55, S2.len, LOW, [...col(1.65, 1.5, 'cross'), sash(1.65, 1.3)], {g: DARK}); wall(S3, 0, S3.len, LOW, [...col(S3.len / 2, 0.88, 'cross'), sash(S3.len / 2, 0.86)], {g: DARK});
  for (const y of ROWS) { pier(S2, S2.len - 0.12, y, 0.24); pier(S3, 0.12, y, 0.24); pier(S3, S3.len - 0.12, y, 0.24); pier(D, 0.15, y, 0.28); }

  // ================= north-east corner (Gerard Terborgstraat side), 15-18, tall
  const e27 = e2.t + 1.12, small = (F: Front, ts: number[], w = 0.76) => ts.flatMap(t => col(t, w, 'one', SMALL));
  const stairRow: P2 = [4.05, 4.85];
  wall(E, e27, E.len, HIGH, [...small(E, [28.6, 29.75]), ...col(29.15, 1.65, 'three', [stairRow]), ...col(29.2, 0.85, 'one', [[13.1, 13.85]])], {g: DARK, blind: [doorHole(29.15)]}); portal(E, 29.15, e27 + 0.15, E.len);
  for (const y of SMALL) { pier(E, 29.17, y, 0.3); pier(E, E.len - 0.14, y, 0.28); }
  const K1 = W(15, 16), K2 = W(16, 17), K3 = W(17, 18);
  const dim: Win = {h: {t: 0.7, w: 0.55, y0: 1.6, y1: 2.6}, k: 'sash'};
  wall(K1, 0, K1.len, HIGH, [...small(K1, [0.6]), dim], {g: DARK}); for (const y of SMALL) pier(K1, 0.12, y, 0.24);
  const TOP: P2 = [13.05, 13.75], CT = 15.9;
  wall(K2, 0, K2.len, CT, [...col(1.35, 1.7, 'cross'), ...col(0.85, 0.72, 'one', [TOP]), ...col(1.85, 0.72, 'one', [TOP]), sash(1.45, 1.35)], {g: DARK});
  wall(K3, 0, K3.len, CT, [...col(K3.len / 2, 0.88, 'cross'), sash(K3.len / 2, 0.88)], {g: DARK});
  wall(N, 0, n1.t - 1.12, CT, [...col(1.15, 1.6, 'cross'), ...col(0.85, 0.72, 'one', [TOP]), ...col(1.85, 0.72, 'one', [TOP]), sash(1.1, 1.35)], {g: DARK});
  for (const y of ROWS) { pier(K2, K2.len - 0.16, y, 0.3); pier(K3, 0.11, y, 0.22); pier(K3, K3.len - 0.11, y, 0.22); pier(N, 0.14, y, 0.26); }
  pier(K2, 1.35, TOP, 0.24); pier(N, 1.35, TOP, 0.24);

  // ================= north-west corner on the Coenenstraat: brown bay, long balconies, red chamfered corner
  const bay = -0.2, deep = -0.78;
  const B1 = fr(Q.at(0, bay), Q.at(3.7, bay)), R = fr(Q.at(3.7, deep), P.k23), oB = 1.5;
  wall(B1, 0, 3.7, 15.45, [...col(2.42, 2.35, 'four', [[4.15, 5.55], [7.15, 8.55], [10.2, 11.65]]), ...col(3.35, 0.72, 'one', [[13.2, 13.95]]), sash(1.55), sash(2.95)], {g: DARK, up: BROWN});
  wall(fr(Q.at(3.7, bay), Q.at(3.7, deep)), 0, bay - deep, 15.45, [], {g: DARK, up: BROWN});
  wall(R, 0, R.len, HIGH, [...col(1.35, 1.35, 'cross', [[4.15, 5.55], [7.15, 8.55], [10.2, 11.55]]), ...col(R.len - 1.1, 1.55, 'cross'), ...[0.75, 2.0, 2.95, 3.9].map(t => ({h: hole(t, 0.66, [12.75, 13.5]), k: 'one' as Kind})), sash(1.35), sash(R.len - 1.05, 1.3)], {g: DARK});
  for (const t of [1.38, 2.47, 3.42]) pier(R, t, [12.75, 13.5], 0.26);
  const Z1 = W(23, 24), Z2 = W(24, 25), Z3 = W(25, 26);
  wall(Z1, 0, Z1.len, HIGH, [...col(Z1.len / 2, 0.92, 'cross'), sash(Z1.len / 2, 0.92)], {g: DARK});
  wall(Z2, 0, Z2.len, HIGH, [...col(1.2, 1.75, 'cross'), ...[0.4, 1.35, 2.3].map(t => ({h: hole(t, 0.62, [12.75, 13.5]), k: 'one' as Kind})), sash(0.95, 1.0), sash(2.1, 0.9)], {g: DARK});
  for (const y of ROWS) { pier(R, R.len - 0.15, y, 0.28); pier(Z1, 0.12, y, 0.24); pier(Z1, Z1.len - 0.12, y, 0.24); pier(Z2, 0.15, y, 0.28); }
  wall(Z3, 0, Z3.len, HIGH, [...small(Z3, [1.25]), {h: {t: 0.95, w: 0.55, y0: 1.6, y1: 2.6}, k: 'sash'}], {g: DARK}); for (const y of SMALL) pier(Z3, Z3.len - 0.1, y, 0.2);
  const cK = c1.t - 1.12;
  wall(C, 0, cK, HIGH, [...small(C, [1.15, 2.3]), ...col(1.8, 1.65, 'three', [stairRow]), ...col(1.8, 0.85, 'one', [[13.1, 13.85]])], {g: DARK, blind: [doorHole(1.75)]}); portal(C, 1.75, 0.2, 2.95);
  for (const y of SMALL) { pier(C, 0.35, y, 0.3); pier(C, 1.73, y, 0.3); }
  // balconies: white slab, brown parapet, white coping
  for (const [y0, y1] of [[3.0, 4.0], [5.62, 7.0], [8.65, 10.02]] as P2[]) {
    Q.box(1.2, 6.55, y0, y0 + 0.16, deep, 0.05, CREAM); Q.box(1.2, 6.5, y0 + 0.16, y1, -0.14, 0, BROWN); Q.box(6.36, 6.5, y0 + 0.16, y1, deep, -0.14, BROWN);
    Q.quad([6.36, y0 + 0.16, deep], [6.36, y0 + 0.16, -0.14], [6.36, y1, -0.14], [6.36, y1, deep], BROWN); Q.quad([6.36, y0 + 0.16, -0.14], [1.2, y0 + 0.16, -0.14], [1.2, y1, -0.14], [6.36, y1, -0.14], BROWN);
    Q.box(1.2, 6.56, y1, y1 + 0.13, -0.2, 0.06, CREAM); Q.box(6.3, 6.56, y1, y1 + 0.13, deep, -0.2, CREAM);
  }
  // the brown corner oriel between the red end wall and the balconies
  const oriel: P2[] = [[0, oB], [1.0, oB], [1.2, 0.0], [1.2, bay]];
  oriel.slice(1).forEach((q, i) => {
    const O = fr(Q.at(...oriel[i]), Q.at(...q)), ws = i < 2 ? col(O.len / 2, O.len - 0.3, i ? 'three' : 'one', [[4.3, 5.7], [7.35, 8.8]]) : [];
    O.wall(rect(0, O.len, 3.16, 10.02), ws.map(w => w.h), BROWN, 0, 0.13); for (const w of ws) window(O, w.h, w.k);
    if (i < 2) for (const [a, d] of [[3.0, 3.18], [10.02, 10.15]]) { O.box(-0.04, O.len + 0.04, a, d, 0, 0.06, CREAM); }
  });
  { const ring = [...oriel, [0, bay] as P2].map(p => Q.at(...p)); cap(ring, 10.1, CREAM); const u = upwardRoofPlane(shape(ring), 3.02), k = u.index!; for (let j = 0; j < k.count; j += 3) { const v = k.getX(j + 1); k.setX(j + 1, k.getX(j + 2)); k.setX(j + 2, v); } u.computeVertexNormals(); b.add(u, CREAM); }
  const Lw = fr(P.k19, Q.at(0, bay));
  wall(Lw, 0, Lw.len, LOW, [...col(Lw.len - 0.95, 0.85, 'cross', [[10.35, 11.75]])], {g: DARK}); Lw.box(0, 0.5, 2.8, 3.5, 0, 0.12, CREAM);

  // ================= the square's stair corner: chimney, recessed door bay, brown bay
  const vb = 6.95, bo = 0.87, bEnd = P.k6;
  wall(V, 4.25, vb, 15.6, [...small(V, [5.95], 0.8), ...col(5.95, 0.8, 'one', [stairRow])], {g: DARK, split: 9.3, blind: [doorHole(5.85)]}); portal(V, 5.85, 4.95, 6.75);
  const flue = (F: Front, t0: number, t1: number, y0: number, y1: number, out: number, c: Col) => { F.box(t0, t1, y0, y1, 0, out, c); F.quad([t1, LOW, 0], [t0, LOW, 0], [t0, y1, 0], [t1, y1, 0], c); F.box(t0 - 0.05, t1 + 0.05, y1, y1 + 0.13, 0, out + 0.05, 'slate'); };
  flue(V, 4.28, 4.9, 8.5, 16.5, 0.36, BROWN); V.box(4.24, 4.94, 8.15, 8.5, 0, 0.4, PIER); V.box(4.4, 4.78, 7.5, 8.15, 0, 0.26, PIER);
  const side = fr(V.at(vb, 0), V.at(vb, bo)), bf = fr(V.at(vb, bo), bEnd), bm = bf.len / 2;
  wall(side, 0, bo, HIGH, [...col(bo / 2, 0.62, 'one')], {g: DARK, split: 12.2}); wall(bf, 0, bf.len, HIGH, [...col(bm - 0.05, bf.len - 0.35, 'four'), ...col(0.75, 0.85, 'one', [[13.6, 14.35]]), ...(bf.len > 2 ? [sash(bm)] : [])], {g: DARK, split: 12.2});
  // brown stair block and flue at the other end of the square
  const S7 = W(7, 8), BT = 15.6;
  wall(S, 15.7, S.len, BT, [...small(S, [16.5, 17.42], 0.72), ...col(16.9, 1.5, 'three', [stairRow])], {g: DARK, up: BROWN, blind: [doorHole(16.95)]}); portal(S, 16.95, 15.72, S.len);
  for (const y of SMALL) { pier(S, 16.96, y, 0.2); pier(S, S.len - 0.06, y, 0.12); }
  wall(S7, 0, S7.len, BT, [...small(S7, [0.55], 0.72)], {g: DARK, up: BROWN}); wall(S2, 0, 0.55, BT, [], {g: DARK, up: BROWN}); flue(S2, 0.02, 0.52, GF, 16.3, 0.22, BROWN);

  // ================= attic storey, roofs, copings
  /** Plan points between which the glazed band of a tower runs on along the attic wall. */
  const glazed = new Set(Object.values(towers).flatMap(k => ([-1, 1] as const).filter(s => k.tall !== s).flatMap(s => flare(k, s).slice(0, 3).map(p => p.join()))));
  const attic = (pts: P2[]) => pts.slice(1).forEach((q, i) => {
    const F = fr(pts[i], q), lit = glazed.has(pts[i].join()) && glazed.has(q.join());
    F.wall(rect(0, F.len, ROOF - 0.02, HIGH), lit ? lanternHoles(F) : [], BROWN, 0, 0.1); if (lit) lantern(F); coping(pts[i], q, HIGH);
  });
  /** The low roof between two attic ends: both rows of points run from the viewer's left. */
  const strip = (front: P2[], back: P2[]) => cap([...front, ...back.slice().reverse()], ROOF, 'pink');
  const edge = (F: Front, a: number, d: number, y = LOW) => coping(F.at(a), F.at(d), y);
  const niche = (k: Tower, s: 1 | -1): P2[] => { const a = k.F.at(k.t + s * 1.2, -NICHE), d = k.F.at(k.t + s * HALF, 0); return s > 0 ? [a, d] : [d, a]; };
  const right = (k: Tower) => flare(k, 1), left = (k: Tower) => flare(k, -1).reverse();
  const ring: P2[] = [];
  const zone = (front: P2[], back: P2[]) => { attic(back); strip(front, back); ring.push(...back); };
  const face = (k: Tower) => ring.push(...PLAN.slice(1, -1).map(p => k.F.at(k.t + p[0], p[1])));
  Object.values(towers).forEach(k => PLAN.slice(2, -1).forEach((q, i) => coping(k.F.at(k.t + PLAN[i + 1][0], PLAN[i + 1][1]), k.F.at(k.t + q[0], q[1]), HIGH)));
  const tallNiche = (k: Tower): P2[] => { const s = k.tall!; const a = k.F.at(k.t + s * 1.12, 0), d = k.F.at(k.t + s * 1.12, -NICHE); return s < 0 ? [a, d] : [d, a]; };

  // Coenenstraat, from the north-east corner westward
  ring.push(P.k15, P.k16, P.k17, P.k18, ...tallNiche(n1)); face(n1);
  zone([...niche(n1, 1), ...niche(n2, -1)], [...right(n1), ...left(n2)]); face(n2);
  zone([...niche(n2, 1), ...niche(n3, -1)], [...right(n2), ...left(n3)]); face(n3);
  zone([...niche(n3, 1), P.k19, Q.at(0, bay)], [...right(n3), N.at(53.9, BACK), Q.at(0, bay)]);
  ring.push(Q.at(3.7, bay), Q.at(3.7, deep), P.k23, P.k24, P.k25, P.k26, ...tallNiche(c1)); face(c1);
  zone([...niche(c1, 1), P.k27, P.k28, P.k29, ...niche(c2, -1)], [...right(c1), C.at(C.len, -4), C2.at(C2.len, -4.5), ...left(c2)]); face(c2);
  zone([...niche(c2, 1), P.k30, P.k0, P.k1, P.k2, P.k3, V.at(4.25)], [...right(c2), C5.at(3.5, -4.5), C5.at(C5.len, -4.8), C6.at(C6.len, -4.8), V.at(3.4, -4.6), V.at(4.25, -4.6), V.at(4.25)]);
  ring.push(V.at(vb), V.at(vb, bo));
  zone([bEnd, S.at(15.7)], [bEnd, S.at(0.4, BACK), S.at(15.7, BACK), S.at(15.7)]);
  ring.push(P.k7, P.k8);
  zone([S2.at(0.55), P.k9, P.k10, ...niche(d1, -1)], [S2.at(0.55), S2.at(0.55, BACK), D.at(3.1, BACK), ...left(d1)]); face(d1);
  zone([...niche(d1, 1), P.k11, P.k12, P.k13, P.k14, ...niche(e1, -1)], [...right(d1), D.at(D.len - 2, -5), D2.at(D2.len, -5), D4.at(1.2, -4.6), ...left(e1)]); face(e1);
  zone([...niche(e1, 1), ...niche(e2, -1)], [...right(e1), ...left(e2)]); face(e2);
  ring.push(...tallNiche(e2));
  const seen = ring.filter((p, i) => { const q = ring[(i + 1) % ring.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-3; });
  cap(seen, 15.32, 'pink', COURT);

  // copings of the low fronts and the tall corners
  edge(N, r(n1), l(n2)); edge(N, r(n2), l(n3)); edge(N, r(n3), N.len); edge(Lw, 0, Lw.len);
  edge(C, r(c1), C.len); for (const F of [C2, C3, C5, C6, C7, C8]) edge(F, 0, F.len); edge(C4, 0, l(c2)); edge(C4, r(c2), C4.len); edge(V, 0, 4.25);
  edge(S, 0, 15.7); edge(S2, 0.55, S2.len); edge(S3, 0, S3.len); edge(D, 0, l(d1)); edge(D, r(d1), D.len); for (const F of [D2, D3, D4]) edge(F, 0, F.len); edge(E, 0, l(e1)); edge(E, r(e1), l(e2));
  edge(E, e27, E.len, HIGH); for (const F of [K1, K2, K3]) edge(F, 0, F.len, HIGH); edge(N, 0, n1.t - 1.12, HIGH);
  edge(B1, 0, 3.7, HIGH - 0.45); edge(R, 0, R.len, HIGH); for (const F of [Z1, Z2, Z3]) edge(F, 0, F.len, HIGH); edge(C, 0, cK, HIGH);
  edge(V, 4.9, vb, 15.6); edge(side, 0, bo, HIGH); edge(bf, 0, bf.len, HIGH); edge(S, 15.7, S.len, BT); edge(S7, 0, S7.len, BT);

  // ================= court: plain two-light windows (inferred)
  COURT.forEach((q, i) => {
    const p = COURT[(i + 1) % COURT.length], F = fr(q, p), n = F.len < 2.2 ? 0 : Math.max(1, Math.floor((F.len - 0.6) / 3.4));
    const ws = Array.from({length: n}, (_, k) => (k + 0.5) * F.len / n).flatMap(t => ([[1.0, 2.7], F1, F2, F3, [13.2, 14.4]] as P2[]).map(y => ({h: hole(t, 1.5, y), k: 'two' as Kind})));
    F.wall(rect(0, F.len, 0, HIGH), ws.map(w => w.h), RED, 0, 0.13); for (const w of ws) window(F, w.h, w.k); coping(q, p, HIGH);
  });
}
