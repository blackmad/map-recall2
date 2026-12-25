/**
 * Het Noortse Bosch (Autoriteit Financiële Markten), Vijzelgracht 46-58 (Cornelis Wegener Sleeswijk, 1981; BAG 0363100012184747).
 *
 * A stepped block of brown brick on grey columns: the glazed ground floor stands back under it on the Vijzelgracht and the Nieuwe
 * Weteringstraat and comes forward along the Lijnbaansgracht as a low hall under a concrete parapet. Even rows of cream-framed windows
 * under dark lintels, balconies cut into the corners, green copper roofs and stair strips. Outline and heights: BAG and 3DBAG LoD2.2
 * (street +0.77 m NAP, main roof 22.3 m, low wings 15.4 m, hall 5.3 m). Fronts read from Gemeente Amsterdam panoramas (CC BY 4.0):
 * TMX7316010203-001552_pano_0001_000046/49/53 (Vijzelgracht, winter 2020), recording_2025-07-14_05-25-22_01172/_01168 (south corner),
 * TMX7316010203-000355_pano_0000_000286..303 (canal), recording_2025-07-14_05-25-22_00582..00606 (Nieuwe Weteringstraat).
 *
 * Plan axes: e metres north along the Vijzelgracht front from its canal corner, w metres into the block.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, rect, roof, strokeLetters, type Col, type Hole, type P2} from './masonry-front-kit';

const P = (e: number, w: number): P2 => [51.24 + 0.2143 * e - 0.981 * w, 37.77 - 0.9768 * e - 0.194 * w];
const BASE = 4.2, TOP = 22.3, LOW = 15.4, HALL = 5.35, PITCH = 1.96;
/** Window rows: sill and head above the street, first floor to fifth (6: the shallower lights of the southern top floor). */
const ROWS: Record<number, [number, number]> = {1: [4.95, 7.25], 2: [8.4, 10.5], 3: [11.8, 13.9], 4: [15.2, 17.3], 5: [18.6, 20.7], 6: [19.2, 20.7]};

export function buildWeteringschansCornerOffice(_w: number, _d: number, b: BuildingTools) {
  const F = (p: P2, q: P2) => new Front(b, P(...p), P(...q));
  /** Level plate over a plan ring, facing up or down. */
  const plate = (ring: P2[], y: number, up: boolean, c: Col, holes: P2[][] = []) => {
    const v = (r: P2[]) => r.map(p => new T.Vector2(...P(...p))), pts = v(ring), hs = holes.map(v), all = [pts, ...hs].flat(), f: number[] = [];
    for (const k of T.ShapeUtils.triangulateShape(pts, hs)) {
      const [p, q, r] = k.map(i => all[i]), ny = (q.y - p.y) * (r.x - p.x) - (q.x - p.x) * (r.y - p.y);
      for (const m of (ny > 0) === up ? [p, q, r] : [p, r, q]) f.push(m.x, y, m.y);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(f, 3)); g.computeVertexNormals(); b.add(g, c);
  };
  const quad3 = (pts: [P2, number][], c: Col) => roof(b, pts.map(([p, y]) => { const [x, z] = P(...p); return [x, y, z]; }), c);

  /** Cream frame with an upper light, a guard bar and, on the first floor, a pale panel at the foot. */
  const sash = (f: Front, h: Hole, foot: boolean) => {
    f.glaze(h, {frame: 'frame', depth: 0.2, lights: 1, bar: 0.1, transoms: [h.y1 - 0.42, h.y0 + (foot ? 0.62 : 0.45)]});
    if (foot) f.patch(h.t - h.w / 2 + 0.1, h.t + h.w / 2 - 0.1, h.y0 + 0.1, h.y0 + 0.57, -0.13, 'frame');
    f.box(h.t - h.w / 2 - 0.16, h.t + h.w / 2 + 0.16, h.y1 + 0.03, h.y1 + 0.42, 0, 0.09, 'bronze');
  };
  const win = (t: number, r: number, w = 1.38): Hole => ({t, w, y0: ROWS[r][0], y1: ROWS[r][1]});
  /** Brick wall over a (t, y) ring with its windows and deeper recesses. */
  const wall = (f: Front, ring: P2[], wins: [number, number][], c: Col = 'brick', extra: Hole[] = []) => {
    const hs = wins.map(([t, r]) => win(t, r)); f.wall(ring, [...hs, ...extra], c); hs.forEach((h, i) => sash(f, h, wins[i][1] === 1));
  };
  const cope = (f: Front, t0: number, t1: number, y: number) => { f.box(t0, t1, y - 0.12, y + 0.12, -0.35, 0.08, 'bronze'); f.quad([t1, y - 0.12, -0.35], [t0, y - 0.12, -0.35], [t0, y + 0.12, -0.35], [t1, y + 0.12, -0.35], 'bronze'); };
  /** Evenly spaced axes between t0 and t1. */
  const axes = (t0: number, t1: number) => { const n = Math.max(1, Math.round((t1 - t0) / PITCH)), p = (t1 - t0) / n; return Array.from({length: n}, (_, i) => t0 + (i + 0.5) * p); };
  const grid = (ts: number[], rs: number[]) => ts.flatMap(t => rs.map(r => [t, r] as [number, number]));
  /** A straight stretch of wall between two plan points, windowed and coped. */
  const stretch = (p: P2, q: P2, y0: number, y1: number, rows: number[], trim = 0.35, c: Col = 'brick') => {
    const f = F(p, q); wall(f, rect(0, f.len, y0, y1), rows.length ? grid(axes(trim, f.len - trim), rows) : [], c); cope(f, 0, f.len, y1); return f;
  };
  /** White balcony rail over glass, on a concrete edge. */
  const rail = (f: Front, t0: number, t1: number, y: number, o = 0.05) => {
    f.box(t0, t1, y + 0.72, y + 0.98, o, o + 0.12, 'stone');
    for (let i = 0, n = Math.max(1, Math.round((t1 - t0) / 1.5)); i <= n; i++) { const t = t0 + 0.05 + (t1 - t0 - 0.1) * i / n; f.box(t - 0.04, t + 0.04, y, y + 0.72, o + 0.02, o + 0.08, 'bronze'); }
  };
  /** Room behind a corner or slot balcony: plan rectangle, open on the sides that are not listed; glazed walls and closed floor and ceiling. */
  const loggia = (ring: P2[], y0: number, y1: number, backs: [P2, P2][]) => {
    plate(ring, y0, true, 'concrete'); plate(ring, y1, false, 'stone');
    for (const [p, q] of backs) {
      const f = F(p, q), h: Hole = {t: f.len / 2, w: f.len - 0.5, y0: y0 + 0.12, y1: y1 - 0.25};
      if (f.len > 1.5) { f.wall(rect(0, f.len, y0, y1), [h], 'brick', 0, 0.1); f.glaze(h, {frame: 'frame', depth: 0.1, lights: Math.max(2, Math.round(h.w / 1.1)), bar: 0.08}); } else f.patch(0, f.len, y0, y1, 0, 'brick');
    }
  };

  // --- ground floor: glass between grey piers, set back under the block -------------------------------------------------------------------------
  const glassLine = (p: P2, q: P2, o: {bay?: number; doors?: number[]; solid?: number[]; depth?: number} = {}) => {
    const f = F(p, q), n = Math.max(1, Math.round(f.len / (o.bay ?? 6.9))), bay = f.len / n, hs: Hole[] = [];
    for (let i = 0; i < n; i++) if (!o.solid?.includes(i)) hs.push({t: (i + 0.5) * bay, w: bay - 0.55, y0: o.doors?.includes(i) ? 0.04 : 0.3, y1: BASE - 0.45});
    f.wall(rect(0, f.len, 0, BASE), hs, 'concrete', 0, 0.22);
    for (const h of hs) {
      f.glaze(h, {frame: 'dark', depth: 0.22, lights: Math.round(h.w / 1.25), transoms: [2.45], bar: 0.08});
      if (h.y0 < 0.2) for (const s of [-1, 1]) for (const k of [0.12, 1.1]) f.box(h.t + s * k - 0.05, h.t + s * k + 0.05, 0.05, 2.45, -0.14, -0.06, 'stone');
    }
    for (const i of o.solid ?? []) { const m = (i + 0.5) * bay; f.patch(m - bay / 2 + 0.3, m + bay / 2 - 0.3, 0.05, BASE - 0.4, 0.05, 'copper'); for (let k = 1; k < 8; k++) { const t = m - bay / 2 + 0.3 + (bay - 0.6) * k / 8; f.box(t - 0.025, t + 0.025, 0.05, BASE - 0.4, 0.05, 0.1, 'bronze'); } f.box(m + 1, m + 2, 0.05, 2.2, 0.05, 0.13, 'bronze'); }
    return f;
  };
  const E0: P2 = [1.2, 1.8], N0: P2 = [47.6, 1.8], N1: P2 = [47.6, 105], S1: P2 = [0.9, 37.0], H1: P2 = [17.9, 76.2], W1: P2 = [32.0, 104.8];
  glassLine(E0, [18.9, 1.8], {doors: [1]}); F([18.9, 1.8], [18.9, 5]).patch(0, 3.2, 0, BASE, 0, 'concrete'); F([25, 5], [25, 1.8]).patch(0, 3.2, 0, BASE, 0, 'concrete'); glassLine([25, 1.8], N0, {doors: [1]});
  glassLine(N0, N1, {bay: 7, doors: [3, 11]}); glassLine(S1, E0, {bay: 7});
  glassLine(H1, S1, {bay: 7, solid: [3], doors: [4]}); glassLine(W1, H1, {bay: 7});
  glassLine([36.9, 114.8], W1, {bay: 5.5}); { const f = F([45.7, 111.2], [36.9, 114.8]); const h: Hole = {t: 5.6, w: 6, y0: 0.3, y1: 3.75}; f.wall(rect(0, f.len, 0, BASE), [h], 'brick'); f.glaze(h, {frame: 'dark', lights: 4, transoms: [2.45], bar: 0.08}); }
  F(N1, [45.7, 111.2]).patch(0, Math.hypot(...[0, 1].map(i => P(...N1)[i] - P(45.7, 111.2)[i])), 0, BASE, 0, 'brick');
  const post = (e: number, w: number) => { const f = F([e - 0.3, w], [e + 0.3, w]); f.box(0, f.len, 0, BASE, 0.001, 0.6, 'concrete'); };
  post(0.9, 0.4); post(49.0, 104.5);
  for (const e of [5.2, 17.9, 25.6, 31.8, 38.6, 46.2, 49.9]) post(e, 1.0);
  post(11.2, -1.0); for (let w = 8; w < 104; w += 7) post(50.4, w);

  // one soffit under everything that oversails, open at the entrance
  const rim: P2[] = [[0, 0], [9.15, 0], [9.15, 1.4], [10.32, 1.4], [10.32, -2.1], [16.68, -2.1], [16.68, 0], [18.9, 0], [18.9, 5], [25, 5], [25, 0], [40.7, 0], [40.7, 1], [42.8, 1], [42.8, 0], [50.65, 0], [50.65, 15.4], [51.5, 15.4], [51.2, 105.5], [48.9, 105.4], [45.7, 107], [48.1, 111.9], [36.9, 115.6], [31.7, 105], [17.4, 76], [-0.9, 37.9], [-0.9, 9.6], [0, 9.6]];
  plate(rim, BASE, false, 'stone');

  // --- entrance recess ----------------------------------------------------------------------------------------------------------------------
  { const f = F([18.9, 5], [25, 5]), h: Hole = {t: 3.05, w: 5.6, y0: 0.04, y1: 7.4}; f.wall(rect(0, 6.1, 0, 7.7), [h], 'concrete', 0, 0.2); f.glaze(h, {frame: 'dark', depth: 0.2, lights: 5, transoms: [2.6, 4.2, 5.9], bar: 0.09});
    f.box(0.3, 5.8, 4.2, 4.42, 0, 1.4, 'concrete'); rail(f, 0.35, 5.75, 4.42, 1.2); f.box(2.0, 4.1, 0.05, 2.6, 0, 0.9, 'dark'); f.box(1.9, 4.2, 2.6, 2.85, 0, 1.0, 'stone'); for (const t of [2.3, 3.05, 3.8]) f.box(t - 0.04, t + 0.04, 0.1, 2.55, 0.9, 0.95, 'stone');
    plate([[18.9, 0], [25, 0], [25, 5], [18.9, 5]], 7.7, false, 'stone'); F([18.9, 0], [18.9, 5]).patch(0, 5, BASE, 7.7, 0, 'brick'); F([25, 5], [25, 0]).patch(0, 5, BASE, 7.7, 0, 'brick'); }

  // --- Vijzelgracht front -------------------------------------------------------------------------------------------------------------------
  const east = F([0, 0], [50.65, 0]), A = 18.02, ax = (k: number) => A + PITCH * (k - 1);
  // canal corner: a blank pier over a corner balcony, one window axis, and the terrace under the copper roof
  wall(east, [[2.4, BASE], [6.9, BASE], [6.9, 16.7], [0, 16.7], [0, 7.6], [2.4, 7.6]], grid([5.9], [1, 2, 3]));
  const south = F([0, 9.6], [0, 0]), slant: P2[] = [[south.len - 1.7, 16.7], [south.len - 1.7, 17.75], [south.len - 0.75, 17.75], [south.len - 3.0, TOP]];
  wall(south, [[0, BASE], [5.4, BASE], [5.4, 7.6], [south.len, 7.6], [south.len, 16.7], ...slant, [0, TOP]], [...grid([1.2, 2.95, 4.7], [1, 4, 5]), ...grid([1.2, 2.95, 4.7, 6.5, 8.3], [2, 3])]);
  loggia([[0, 0], [2.4, 0], [2.4, 4.2], [0, 4.2]], 4.9, 7.6, [[[2.4, 4.2], [2.4, 0]], [[0, 4.2], [2.4, 4.2]]]);
  { const s = south.len; south.box(5.4, s, BASE, 4.9, 0, 0.12, 'concrete'); east.box(0, 2.4, BASE, 4.9, 0, 0.12, 'concrete'); south.box(5.4, s + 0.1, 7.6, 7.95, 0, 0.14, 'stone'); east.box(-0.1, 2.4, 7.6, 7.95, 0, 0.14, 'stone'); rail(south, 5.5, s, 4.9); rail(east, 0, 2.3, 4.9);
    const c = F([0.4, 0.9], [0.9, 0.9]); c.box(0, 0.5, 4.9, 7.6, 0.001, 0.5, 'concrete'); }
  plate([[0, 0], [6.9, 0], [6.9, 1.7], [0, 1.7]], 16.7, true, 'slate');
  { // the top floors behind the terrace, their brick end cut to the slope of the roof
    const s = south.len, ring: P2[] = [[0, 16.7], ...slant, [0, TOP]];
    south.rim(ring, -6.9, 0, 'stone', false, (p, q) => p[0] < 1 || p[1] === TOP || q[1] === 16.7 && p[1] === 16.7); cope(south, 0, s - 3.0, TOP);
    plate([[0, 2.9], [6.9, 2.9], [6.9, 9.6], [0, 9.6]], TOP, true, 'slate');
    const cu: P2[] = [[s - 3.15, TOP + 0.12], [s - 0.05, 17.75], [s + 0.05, 17.95], [s - 2.85, TOP + 0.42], [s - 3.15, TOP + 0.42]]; south.slab([cu[0], cu[1], cu[2], cu[3], cu[4]], -6.9, 0.12, 'copper');
    // standing seams
    for (let i = 1; i < 8; i++) { const e = i * 0.86, k = 0.05; quad3([[[e - k, 2.85], TOP + 0.47], [[e + k, 2.85], TOP + 0.47], [[e + k, -0.05], 18.0], [[e - k, -0.05], 18.0]], 'copper'); }
    rail(east, 0.05, 6.8, 16.62, -0.2); rail(south, s - 1.7, s, 16.62, -0.2); }
  // the narrow tower with its balcony
  { const f = east, side = F([9.15, 0], [9.15, 9.6]);
    wall(f, [[6.9, BASE], [9.15, BASE], [9.15, 7.9], [7.15, 7.9], [7.15, 10.7], [9.15, 10.7], [9.15, TOP], [6.9, TOP]], grid([8.03], [1, 3, 4, 5]));
    side.wall([[0, BASE], [9.6, BASE], [9.6, TOP], [0, TOP], [0, 10.7], [1.3, 10.7], [1.3, 7.9], [0, 7.9]], [], 'brick'); F([6.9, 9.6], [6.9, 0]).patch(0, F([6.9, 9.6], [6.9, 0]).len, 16.7, TOP, 0, 'brick');
    loggia([[7.15, 0], [9.15, 0], [9.15, 1.3], [7.15, 1.3]], 7.9, 10.7, [[[7.15, 1.3], [9.15, 1.3]], [[7.15, 0], [7.15, 1.3]]]);
    f.box(7.15, 9.25, 10.7, 11.1, 0, 0.14, 'stone'); f.box(7.15, 9.25, 7.6, 7.9, 0, 0.14, 'concrete'); rail(f, 7.2, 9.2, 7.9); plate([[6.9, 0], [9.15, 0], [9.15, 9.6], [6.9, 9.6]], TOP, true, 'slate'); cope(f, 6.9, 9.15, TOP); }
  /** Copper stair strip in a slot of the front, running up past the roof. */
  const strip = (e0: number, e1: number, w: number, y1: number) => {
    const f = F([e0, w], [e1, w]), L = f.len; f.patch(0, L, BASE, y1, 0, 'copper'); for (const t of L > 1.8 ? [L / 3, 2 * L / 3] : [L / 2]) f.box(t - 0.03, t + 0.03, BASE, y1, 0, 0.05, 'copper');
    for (let y = 7; y < y1 - 1; y += 3.4) f.box(0, L, y, y + 0.05, 0, 0.04, 'copper');
    quad3([[[e0, w], y1], [[e1, w], y1], [[e1, w + 2.4], y1 + 0.9], [[e0, w + 2.4], y1 + 0.9]], 'copper'); F([e1, w], [e1, w + 2.4]).slab([[0, BASE], [2.4, BASE], [2.4, y1 + 0.9], [0, y1]], -0.01, 0, 'copper'); F([e0, w + 2.4], [e0, w]).slab([[0, BASE], [2.4, BASE], [2.4, y1], [0, y1 + 0.9]], -0.01, 0, 'copper'); F([e1, w + 2.4], [e0, w + 2.4]).patch(0, L, BASE, y1 + 0.9, 0, 'copper');
  };
  strip(9.15, 10.32, 1.4, 24.0); strip(40.7, 42.8, 1.0, 24.4);
  // three axes standing forward, with a long balcony on the second floor
  { const f = F([10.32, -2.1], [16.68, -2.1]), L = f.len, W = 4.35, t = [1.2, 3.15, 5.2];
    wall(f, [[0, BASE], [L, BASE], [L, TOP], [0, TOP], [0, 10.7], [W, 10.7], [W, 7.9], [0, 7.9]], [...grid(t, [1, 3, 4, 6]), [t[2], 2]]);
    const s = F([10.32, 1.4], [10.32, -2.1]), n = F([16.68, -2.1], [16.68, 0]); s.wall([[0, BASE], [s.len, BASE], [s.len, 7.9], [s.len - 1.3, 7.9], [s.len - 1.3, 10.7], [s.len, 10.7], [s.len, TOP], [0, TOP]], [], 'brick'); n.patch(0, n.len, BASE, TOP, 0, 'brick');
    loggia([[10.32, -2.1], [10.32 + W, -2.1], [10.32 + W, -0.8], [10.32, -0.8]], 7.9, 10.7, [[[10.32, -0.8], [10.32 + W, -0.8]], [[10.32 + W, -0.8], [10.32 + W, -2.1]]]);
    f.box(-0.1, W, 10.7, 11.1, 0, 0.16, 'stone'); f.box(-0.1, W, 7.6, 7.9, 0, 0.14, 'concrete'); rail(f, 0.05, W - 0.05, 7.9); cope(f, 0, L, TOP); f.box(-1.2, L, BASE, 4.85, 0, 0.35, 'concrete'); f.box(-1.2, 0, BASE, 4.85, -3.4, 0, 'concrete');
    plate([[10.32, -2.1], [16.68, -2.1], [16.68, 9.6], [10.32, 9.6]], TOP, true, 'slate'); }
  // the long front: twelve axes, the roof stepped down over two of them
  { const g0 = 28.75, g1 = 32.75, y = 19.0, ks = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], ws: [number, number][] = [];
    for (const k of ks) { if (![2, 3, 4, 11, 12].includes(k)) ws.push([ax(k), 1]); ws.push([ax(k), 2], [ax(k), 3], [ax(k), 4]); if (k < 7) ws.push([ax(k), 6]); if (k > 8) ws.push([ax(k), 5]); }
    wall(east, [[16.68, BASE], [18.9, BASE], [18.9, 7.7], [25, 7.7], [25, BASE], [40.7, BASE], [40.7, 4.9], [36.7, 4.9], [36.7, 7.6], [40.7, 7.6], [40.7, TOP], [g1, TOP], [g1, y], [g0, y], [g0, TOP], [16.68, TOP]], ws);
    cope(east, 16.68, g0, TOP); cope(east, g1, 40.7, TOP); cope(east, g0 + 0.05, g1 - 1.2, y);
    F([g0, 0], [g0, 3]).patch(0, 3, y, TOP, 0, 'brick'); { const f = F([g0, 3], [g1, 3]), h = win(0.75, 6, 1.1), k = win(2.0, 6, 1.1); f.wall(rect(0, f.len, y, TOP), [h, k], 'brick'); sash(f, h, false); sash(f, k, false); cope(f, 0, f.len, TOP); }
    east.slab([[g1 - 1.25, y], [g1, y], [g1, TOP]], -3, 0.02, 'copper'); plate([[g0, 0], [g1, 0], [g1, 3], [g0, 3]], y, true, 'slate'); rail(east, g0 + 0.05, g1 - 1.2, y, -0.2);
    plate([[16.68, 0], [g0, 0], [g0, 3], [g1, 3], [g1, 0], [40.7, 0], [40.7, 9.6], [16.68, 9.6]], TOP, true, 'slate');
    F([40.7, 0], [40.7, 9.6]).patch(0, 9.6, BASE, 4.9, 0, 'brick'); { const f = F([40.7, 0], [40.7, 9.6]); f.wall([[0, 7.6], [2.2, 7.6], [2.2, 4.9], [f.len, 4.9], [f.len, TOP], [0, TOP]], [], 'brick'); }
    loggia([[36.7, 0], [40.7, 0], [40.7, 2.2], [36.7, 2.2]], 4.9, 7.6, [[[36.7, 2.2], [40.7, 2.2]], [[36.7, 0], [36.7, 2.2]]]);
    east.box(36.5, 40.8, 7.6, 7.95, 0, 0.18, 'stone'); east.box(16.75, 18.9, BASE, 4.85, 0, 0.35, 'concrete'); east.box(25, 42.8, BASE, 4.85, 0, 0.4, 'concrete'); east.box(40.72, 42.78, BASE, 4.85, -0.99, 0, 'concrete'); rail(east, 36.6, 42.8, 4.85, 0.2);
    strokeLetters(east, 'AUTORITEIT FINANCIELE MARKTEN', 21.95, 8.06, 0.06, 0.42, 'stone', 9.0); }
  // north wing: two axes under copper, then the plain gable with its corner balcony
  { const e0 = 42.8, e1 = 46.9, e2 = 50.65, t0 = 48.75;
    wall(east, [[e0, BASE], [t0, BASE], [t0, 7.6], [e2, 7.6], [e2, 11.6], [e2 - 1.35, LOW], [e1, LOW], [e1, 11.7], [e0, 11.7]], [...grid([44.0, 45.95], [1, 2]), [49.75, 2]]);
    quad3([[[e0, 0], 11.7], [[e1, 0], 11.7], [[e1, 1.7], LOW], [[e0, 1.7], LOW]], 'copper'); for (let i = 1; i < 6; i++) { const e = e0 + i * 0.68; quad3([[[e - 0.04, -0.03], 11.76], [[e + 0.04, -0.03], 11.76], [[e + 0.04, 1.65], LOW + 0.05], [[e - 0.04, 1.65], LOW + 0.05]], 'copper'); }
    east.box(e0, e1, 11.6, 11.85, 0, 0.1, 'bronze'); const s = F([e0, 6], [e0, 0]); s.tris([[0, BASE, 0], [s.len, BASE, 0], [s.len, 11.7, 0], [0, BASE, 0], [s.len, 11.7, 0], [s.len - 1.7, LOW, 0], [0, BASE, 0], [s.len - 1.7, LOW, 0], [0, LOW, 0]], 'brick');
    F([e1, 1.7], [e1, 0]).tris([[0, LOW, 0], [1.7, 11.7, 0], [1.7, LOW, 0]], 'brick');
    const n = F([e2, 0], [e2, 15.4]), a = axes(3.6, n.len - 0.3); n.wall([[3.3, BASE], [n.len, BASE], [n.len, 11.6], [0, 11.6], [0, 7.6], [3.3, 7.6]], [...grid(a, [1, 2]).map(([t, r]) => win(t, r))], 'brick'); grid(a, [1, 2]).forEach(([t, r]) => sash(n, win(t, r), r === 1));
    loggia([[t0, 0], [e2, 0], [e2, 3.3], [t0, 3.3]], 4.9, 7.6, [[[t0, 0], [t0, 3.3]], [[t0, 3.3], [e2, 3.3]]]); rail(east, t0 + 0.05, e2, 4.9); rail(n, 0, 3.25, 4.9); east.box(t0, e2 + 0.1, 7.6, 7.95, 0, 0.12, 'stone'); n.box(0, 3.3, 7.6, 7.95, 0, 0.12, 'stone'); east.box(t0, e2, BASE, 4.9, 0, 0.05, 'brick'); n.box(0, 3.3, BASE, 4.88, 0, 0.05, 'brick');
    quad3([[[e2, 0], 11.6], [[e2, 15.4], 11.6], [[e2 - 1.35, 15.4], LOW], [[e2 - 1.35, 0], LOW]], 'copper'); east.slab([[e2 + 0.1, 11.55], [e2 + 0.1, 11.8], [e2 - 1.3, LOW + 0.14], [e1, LOW + 0.14], [e1, LOW], [e2 - 1.35, LOW]], -0.3, 0.08, 'bronze'); n.box(0, n.len, 11.5, 11.68, 0, 0.08, 'bronze');
    plate([[e0, 1.7], [e1, 1.7], [e1, 0], [e2 - 1.35, 0], [e2 - 1.35, 15.4], [e0, 15.4]], LOW, true, 'slate'); east.box(e0, t0, BASE, 4.42, 0, 0.06, 'concrete'); }

  // --- Lijnbaansgracht side of the high block -------------------------------------------------------------------------------------------------
  { const f = F([-0.9, 37.9], [-0.9, 9.6]), L = f.len, y = 19.0, g0 = 15.2, g1 = 21.2, ts = axes(0.4, L - 0.4), ws = ts.flatMap(t => [1, 2, 3, 4, 5].filter(r => r < 5 || t < g0 - 0.8 || t > g1 + 0.8).map(r => [t, r] as [number, number]));
    const slope: P2 = [2.4, TOP];
    wall(f, [[0, BASE], [L, BASE], [L, TOP], [g1, TOP], [g1, y], [g0, y], [g0, TOP], slope, [0, 17.9]], ws.filter(([t, r]) => !(r === 5 && t < 3.4) && !(r === 4 && t < 1.8))); cope(f, 2.4, g0, TOP); cope(f, g1, L, TOP);
    f.slab([[g0, y], [g0 + 1.2, y], [g0, TOP]], -3, 0.02, 'copper'); f.slab([[g1 - 1.2, y], [g1, y], [g1, TOP]], -3, 0.02, 'copper'); rail(f, g0 + 1.2, g1 - 1.2, y, -0.2);
    const w = (t: number) => 37.9 - t; { const k = F([2.1, w(g0)], [2.1, w(g1)]); wall(k, rect(0, k.len, y, TOP), grid(axes(1.2, k.len - 1.2), [6])); cope(k, 0, k.len, TOP); }
    plate([[-0.9, w(g0)], [-0.9, w(g1)], [2.1, w(g1)], [2.1, w(g0)]], y, true, 'slate'); F([-0.9, w(g0)], [2.1, w(g0)]).patch(0, 3, y, TOP, 0, 'brick'); F([2.1, w(g1)], [-0.9, w(g1)]).patch(0, 3, y, TOP, 0, 'brick');
    F([-0.9, 9.6], [0, 9.6]).patch(0, 0.9, BASE, TOP, 0, 'brick');
    f.box(L - 9.4, L - 0.2, 7.62, 8.0, 0, 0.5, 'stone'); f.box(L - 9.4, L, BASE, 4.85, 0, 0.45, 'concrete'); f.box(0, L - 9.4, BASE, 4.42, 0, 0.08, 'concrete');
    // west end towards the hall, its top corner cut to a copper slope
    const we = F([23.4, 37.9], [-0.9, 37.9]), M = we.len, tw = axes(0.4, M - 0.4); wall(we, rect(0, M, BASE, 17.9), grid(tw, [2, 3])); quad3([[[-0.9, 37.9], 17.9], [[23.4, 37.9], 17.9], [[23.4, 35.5], TOP], [[-0.9, 35.5], TOP]], 'copper'); we.box(0, M, 17.8, 18.02, 0, 0.1, 'bronze'); F([23.4, 35.5], [23.4, 37.9]).tris([[0, 17.9, 0], [2.4, 17.9, 0], [0, TOP, 0]], 'brick');
    plate([[-0.9, 9.6], [-0.9, w(g1)], [2.1, w(g1)], [2.1, w(g0)], [-0.9, w(g0)], [-0.9, 35.5], [23.4, 35.5], [23.4, 37.9], [44, 37.9], [44, 9.6]], TOP, true, 'slate'); }
  // backs of the front pieces over the lower roofs
  F([40.7, 9.6], [44, 9.6]).patch(0, 3.3, BASE, TOP, 0, 'brick');

  // --- ranges round the hall ------------------------------------------------------------------------------------------------------------------
  { const f = F([23.4, 75.1], [23.4, 37.9]), ts = axes(0.4, f.len - 0.4); wall(f, rect(0, f.len, BASE, TOP), grid(ts.filter((_, i) => i !== 9), [2, 3, 4, 5])); cope(f, 0, f.len, TOP); f.box(ts[9] - 0.95, ts[9] + 0.95, HALL, TOP + 0.9, 0, 0.5, 'copper');
    plate([[23.4, 37.9], [44, 37.9], [44, 75.1], [23.4, 75.1]], TOP, true, 'slate');
    // west body, oversailing a strip window towards the canal
    const o: P2 = [17.4, 76], q: P2 = [31.6, 104.8]; const c = F(q, o); wall(c, rect(0, c.len, 7.8, TOP), grid(axes(0.4, c.len - 0.4), [2, 3, 4, 5])); cope(c, 0, c.len, TOP); c.box(0, c.len, 7.8, 8.02, 0, 0.08, 'concrete');
    const i0: P2 = [19.2, 76], i1: P2 = [32.6, 103], d = F(i1, i0), h: Hole = {t: d.len / 2, w: d.len - 0.6, y0: 5.9, y1: 7.5}; d.wall(rect(0, d.len, BASE, 7.8), [h], 'concrete'); d.glaze(h, {frame: 'dark', lights: 16, bar: 0.08});
    stretch(o, [23.4, 75.1], 7.8, TOP, [2, 3, 4, 5]); F(i0, [23.4, 75.1]).patch(0, F(i0, [23.4, 75.1]).len, BASE, 7.8, 0, 'concrete');
    const n1: P2 = [37.7, 96.5], n2: P2 = [43.5, 94]; F(n1, q).patch(0, F(n1, q).len, 7.8, TOP, 0, 'brick'); { const e = F(n1, i1); e.patch(0, e.len, BASE, 7.8, 0, 'brick'); } const u = F(n2, n1); wall(u, rect(0, u.len, BASE, TOP), grid(axes(0.4, u.len - 0.4), [5])); cope(u, 0, u.len, TOP);
    const nn = F([43.5, 75.1], n2); wall(nn, rect(0, nn.len, BASE, TOP), grid(axes(5.6, nn.len - 0.3), [5])); cope(nn, 0, nn.len, TOP);
    plate([[23.4, 75.1], [43.5, 75.1], n2, n1, q, o], TOP, true, 'slate'); plate([o, q, n1, i1, i0, [23.4, 75.1]], 7.8, false, 'stone'); }

  // --- Nieuwe Weteringstraat ------------------------------------------------------------------------------------------------------------------
  const north = (w0: number, w1: number, e0: number, e: number, y: number, rows: number[], back: boolean) => {
    const f = stretch([e, w0], [e, w1], BASE, y, rows); f.box(0, f.len, BASE, y === TOP ? 4.42 : 4.85, 0, y === TOP ? 0.06 : 0.3, 'concrete');
    F([e0, w0], [e, w0]).patch(0, e - e0, BASE, y, 0, 'brick'); F([e, w1], [e0, w1]).patch(0, e - e0, BASE, y, 0, 'brick'); plate([[e0, w0], [e, w0], [e, w1], [e0, w1]], y, true, 'slate');
    if (back) stretch([44, w0], [44, w1], y, TOP, [5]);
  };
  north(15.4, 21.0, 42.8, 51.5, 12.1, [1, 2], false); north(21.0, 37.3, 44, 51.5, LOW, [1, 2, 3], false); stretch([44, 9.6], [44, 37.3], LOW - 3.4, TOP, [5]);
  north(37.3, 47.4, 44, 51.45, TOP, [1, 2, 3, 4, 5], false); north(47.4, 69.0, 44, 51.4, LOW, [1, 2, 3], true); north(69.0, 80.3, 43.5, 51.3, TOP, [1, 2, 3, 4, 5], false);
  F([44, 69], [44, 75.1]).patch(0, 6.1, BASE, TOP, 0, 'brick'); F([44, 75.1], [43.5, 75.1]).patch(0, 0.5, BASE, TOP, 0, 'brick');
  F([42.8, 15.4], [42.8, 21]).patch(0, 5.6, BASE, 12.1, 0, 'brick');

  // --- west end -------------------------------------------------------------------------------------------------------------------------------
  { stretch([51.2, 80.3], [51.2, 105.5], BASE, LOW, [1, 2, 3]).box(0, 25, BASE, 4.42, 0, 0.06, 'concrete'); stretch([51.2, 105.5], [48.9, 105.4], BASE, LOW, []); stretch([48.9, 105.4], [45.7, 107], BASE, LOW, [1, 2, 3], 0.1); stretch([45.7, 107], [47.5, 110.6], BASE, LOW, []);
    const a: P2 = [48.1, 111.9], c: P2 = [36.9, 115.6], d: P2 = [31.7, 105], ai: P2 = [47.5, 110.6], ci: P2 = [37.6, 114.2], di: P2 = [33.4, 104.3], Y = 12.4;
    F(ai, a).tris([[0, BASE, 0], [1.43, BASE, 0], [1.43, Y, 0], [0, BASE, 0], [1.43, Y, 0], [0, LOW, 0]], 'brick');
    const f = F(a, c), L = f.len; const ts = [L - 5.6, L - 3.6, L - 1.6]; const small: Hole[] = [6.2, 9.4].map(y => ({t: 1.575, w: 0.65, y0: y + 0.05, y1: y + 0.75}));
    wall(f, rect(0, L, BASE, Y), grid(ts, [1, 2]), 'brick', small); f.box(0, L, BASE, 4.42, 0, 0.08, 'concrete'); f.box(0, L, Y - 0.1, Y + 0.12, 0, 0.1, 'bronze');
    for (const h of small) f.glaze(h, {frame: 'frame', depth: 0.2, lights: 1, bar: 0.06});
    const g = F(c, d); wall(g, rect(0, g.len, BASE, Y), grid(axes(0.4, g.len - 0.4), [1, 2])); g.box(0, g.len, Y - 0.1, Y + 0.12, 0, 0.1, 'bronze');
    quad3([[a, Y], [c, Y], [ci, LOW], [ai, LOW]], 'copper'); quad3([[c, Y], [d, Y], [di, LOW], [ci, LOW]], 'copper');
    const n1: P2 = [37.7, 96.5], n2: P2 = [43.5, 94]; const k = F(d, n1); k.tris([[0, BASE, 0], [k.len, BASE, 0], [k.len, LOW, 0], [0, BASE, 0], [k.len, LOW, 0], [Math.hypot(1.7, 0.7), LOW, 0], [0, BASE, 0], [Math.hypot(1.7, 0.7), LOW, 0], [0, Y, 0]], 'brick');
    plate([[51.2, 80.3], [51.2, 105.5], [48.9, 105.4], [45.7, 107], ai, ci, di, n1, n2, [43.5, 80.3]], LOW, true, 'slate'); }

  // --- the hall on the canal --------------------------------------------------------------------------------------------------------------------
  { const p: P2 = [31.7, 105], q: P2 = [17.4, 76], r: P2 = [-0.9, 37.9]; plate([q, r, [23.4, 37.9], [23.4, 75.1]], HALL - 0.3, true, 'slate'); plate([p, q, [19.2, 76], [32.6, 103]], HALL - 0.3, true, 'slate');
    for (const [a, c] of [[p, q], [q, r]] as [P2, P2][]) { const f = F(a, c), L = f.len, n = Math.round(L / 7), m = L / n; let t = 0;
      f.patch(0, L, BASE, HALL, 0, 'concrete'); f.quad([0, HALL, -0.3], [0, HALL, 0], [L, HALL, 0], [L, HALL, -0.3], 'concrete'); f.quad([L, HALL - 0.3, -0.3], [0, HALL - 0.3, -0.3], [0, HALL, -0.3], [L, HALL, -0.3], 'concrete');
      for (let i = 0; i < n; i++, t += m) { f.box(t + 0.02, t + m - 1.9, HALL - 1.15, HALL + 0.35, 0, 0.14, 'concrete'); f.box(t + m - 1.85, t + m - 0.05, HALL + 0.02, HALL + 0.4, -0.2, -0.08, 'stone'); } }
    // copper rooflight behind the parapet
    const a: P2 = [8.6, 50.6], c: P2 = [5.9, 45.8], d: P2 = [13.4, 41.9], e: P2 = [15.4, 46.2], y = HALL - 0.3; quad3([[a, 7.8], [c, 9.2], [d, 9.2], [e, 7.8]], 'copper');
    for (const [s, t, ys, yt] of [[a, c, 7.8, 9.2], [c, d, 9.2, 9.2], [d, e, 9.2, 7.8], [e, a, 7.8, 7.8]] as [P2, P2, number, number][]) { const f = F(s, t); f.tris([[0, y, 0], [f.len, y, 0], [f.len, yt, 0], [0, y, 0], [f.len, yt, 0], [0, ys, 0]], 'copper'); } }
  // plant rooms and the glazed ridge on the roof
  const hut = (e0: number, e1: number, w0: number, w1: number, y0: number, y1: number, c: Col) => { for (const [p, q] of [[[e0, w0], [e1, w0]], [[e1, w0], [e1, w1]], [[e1, w1], [e0, w1]], [[e0, w1], [e0, w0]]] as [P2, P2][]) { const f = F(p, q); f.patch(0, f.len, y0, y1, 0, c); } plate([[e0, w0], [e1, w0], [e1, w1], [e0, w1]], y1, true, c); };
  hut(27.2, 35.8, 13.3, 22.4, TOP, 26.4, 'copper'); hut(12.2, 24, 12, 24, TOP, 23.7, 'brick'); hut(33.2, 39.1, 77, 83.7, TOP, 26.4, 'copper'); hut(29, 38, 55, 66, TOP, 23.8, 'brick');
}
