import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, roof, strokeLetters, type Col, type Hole, type P2} from './masonry-front-kit';
import source from './diamant-museum-footprints.json';

/**
 * DIAMANT MUSEUM AMSTERDAM, Paulus Potterstraat 8 (BAG pand 0363100012076129, bouwjaar 1899, gemeentelijk monument 505735):
 * a brick villa of 1899 beside Coster Diamonds, the Diamond Museum since 2007.
 *
 * The BAG ring is a rectangle of 19.6 x 11.1 m with a corner turret set diagonally on its south-west corner, a low annex on the
 * west side and a low bay behind. All of it is drawn here on that ring; the 3DBAG LoD2.2 shell is used for heights only (eaves
 * 12.2 m, flat top 15.8 m, ridge 17 m, low rear 4.7 m), its noisy roof planes are not. Read from Gemeente Amsterdam panoramas (CC BY 4.0):
 *  - street front and turret: recording_2025-09-29_08-09-56_01184 and _01187 (measured on the ring edges), _01181;
 *  - west side: b_20241211_0838_Track08_Sphere_00111 and _00112, before the leaves (gable with the arched attic light, roundel,
 *    two glazed dormers, five windows, the annex with its rendered parapet and strip window);
 *  - east side: b_20241211_0838_Track08_Sphere_00105 (corbelled eaves, chimney, tall wall with its arched light, oriel).
 * No panorama sees the rear (hedges and gardens): its windows are inferred.
 *
 * `s` runs from the rear (0) to the street (19.6), `q` from the west wall (0) to the east wall (-11.08), metres.
 */
export function buildDiamantMuseum(_w: number, _d: number, b: BuildingTools) {
  const ring = (source as unknown as {facadeRing: P2[]}).facadeRing, o = ring[10];
  const L0 = Math.hypot(ring[0][0] - o[0], ring[0][1] - o[1]), d: P2 = [(ring[0][0] - o[0]) / L0, (ring[0][1] - o[1]) / L0];
  const N = (s: number, q: number): P2 => [o[0] + d[0] * s - d[1] * q, o[1] + d[1] * s + d[0] * q];
  const R = (s: number, q: number, y: number): [number, number, number] => { const p = N(s, q); return [p[0], y, p[1]]; };
  const DEPTH = 19.6, WIDE = 11.08, REAR = 3.2, EAVES = 12.2, FLAT = 15.8, TUR = 13.6;
  const BRICK: Col = 'brick', TRIM: Col = 'stone', ROOF: Col = 'slate';

  /** Round bar between two native points: hip rolls, finials, stays. */
  const bar = (p: [number, number, number], q: [number, number, number], r: number, c: Col, seg = 5) => {
    const u = new T.Vector3(...p), v = new T.Vector3(...q), g = new T.CylinderGeometry(r, r, u.distanceTo(v), seg);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.clone().sub(u).normalize()));
    const m = u.add(v).multiplyScalar(0.5); b.add(g.translate(m.x, m.y, m.z), c);
  };
  const finial = (s: number, q: number, y: number, h = 0.75) => {
    bar(R(s, q, y - 0.15), R(s, q, y + h), 0.075, 'concrete', 6);
    bar(R(s, q, y + h - 0.02), R(s, q, y + h + 0.1), 0.15, 'concrete', 6);
  };

  interface Sash {lights?: number; transom?: number; frame?: Col; rise?: number; grid?: [number, number]; blocks?: boolean; sill?: boolean; rail?: number; lintel?: boolean; shade?: number}
  /**
   * A window of the house: `y1` is the top of the wooden window. With `rise` a segmental brick arch stands over it, its tympanum set
   * back, on stone springers. `grid` divides the light above the transom in leaded panes. Returns the hole for its wall.
   */
  const sash = (f: Front, t: number, w: number, y0: number, y1: number, x: Sash = {}): Hole => {
    const {lights = 2, transom, frame = 'green', rise = 0, grid, blocks = true, sill = true, rail, lintel = true, shade} = x;
    const h: Hole = rise ? {t, w, y0, y1: y1 + 0.18 + rise, rise, seg: 6} : {t, w, y0, y1}, zone: Hole = {t, w, y0, y1}, z = -0.2;
    f.glaze(zone, {frame, depth: 0.2, lights, transoms: transom ? [transom] : [], bar: 0.08});
    for (const k of [-1, 1]) f.box(Math.min(t + k * w / 2, t + k * (w / 2 - 0.07)), Math.max(t + k * w / 2, t + k * (w / 2 - 0.07)), y0, y1, z, -0.07, 'white');
    if (rise) f.face(outline({...h, y0: y1}), [], -0.06, BRICK);
    if (lintel) f.box(t - w / 2 - 0.02, t + w / 2 + 0.02, y1 - 0.08, y1 + 0.1, z, 0.05, 'white');
    if (shade) f.box(t - w / 2 + 0.07, t + w / 2 - 0.07, y1 - 0.08 - shade, y1 - 0.08, z, -0.09, 'blue');
    if (grid) {
      const top = y1 - 0.08, low = transom ?? y0, [nc, nr] = grid;
      for (let i = 1; i < nc; i++) { const u = t - w / 2 + 0.08 + (w - 0.16) * i / nc; f.face(rect(u - 0.018, u + 0.018, low, top), [], z + 0.09, frame); }
      for (let j = 1; j < nr; j++) { const v = low + (top - low) * j / nr; f.face(rect(t - w / 2 + 0.08, t + w / 2 - 0.08, v - 0.018, v + 0.018), [], z + 0.095, frame); }
    }
    if (rise) f.hood(h, 'red', 0.26, 0.06);
    if (blocks) for (const k of [-1, 1]) for (const y of [y1 - 0.02, y0 - 0.05]) { const u = t + k * (w / 2 + 0.13); f.box(u - 0.13, u + 0.13, y, y + 0.26, 0, 0.07, TRIM); }
    if (sill) f.box(t - w / 2 - 0.12, t + w / 2 + 0.12, y0 - 0.14, y0, 0, 0.14, TRIM);
    if (rail) for (let i = 0; i < 4; i++) f.box(t - w / 2, t + w / 2, y0 + 0.15 + i * rail / 3.4, y0 + 0.19 + i * rail / 3.4, -0.05, 0, 'white');
    return h;
  };
  /** Free top edges of a wall that stands above the roof: thickness, back and a stone coping on the raking parts. */
  const parapet = (f: Front, top: P2[], base: number, th: number) => {
    const poly: P2[] = [[top[0][0], base], [top[top.length - 1][0], base], ...[...top].reverse()];
    f.tris(T.ShapeUtils.triangulateShape(poly.map(p => new T.Vector2(...p)), []).flatMap(k => [...k].reverse().map(i => [poly[i][0], poly[i][1], -th] as [number, number, number])), BRICK);
    f.rim(poly, -th, 0, BRICK, false, (p, q) => p[1] === base && q[1] === base);
    for (let i = 1; i < top.length; i++) {
      const [p, q] = [top[i - 1], top[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], g = 0.1;
      if (Math.abs(u[1]) > 0.98) continue;
      f.prism([p, q, [q[0] - u[1] * g, q[1] + u[0] * g], [p[0] - u[1] * g, p[1] + u[0] * g]], -th - 0.05, 0.07, TRIM);
    }
  };
  /** Dormer with a flat lid, its face at depth `z`, running `back` into the slates. */
  const dormer = (f: Front, t0: number, t1: number, y0: number, y1: number, z: number, back: number, wall: Col, h: Hole, x: {lights: number; frame: Col}, lid: [number, number, number]) => {
    f.wall(rect(t0, t1, y0, y1), [h], wall, z, 0.16); f.glaze(h, {frame: x.frame, depth: 0.16, lights: x.lights, transoms: [h.y0 + (h.y1 - h.y0) * 0.62], bar: 0.07}, z);
    for (let i = 0; i < x.lights; i++) { const u = h.t - h.w / 2 + h.w * (i + 0.5) / x.lights; f.face(rect(u - 0.02, u + 0.02, h.y0, h.y1), [], z - 0.07, x.frame); }
    for (const [t, k] of [[t0, -1], [t1, 1]] as const) { const v: [number, number, number][] = [[t, y0, z], [t, y1, z], [t, y1, back], [t, y0, back]]; f.quad(...(k < 0 ? v : v.reverse()) as [typeof v[0], typeof v[0], typeof v[0], typeof v[0]], wall === 'white' ? ROOF : wall); }
    f.box(t0 - lid[0], t1 + lid[1], y1, y1 + 0.13, back - 0.3, z + lid[2], 'white');
    f.box(t0 - lid[0] + 0.05, t1 + lid[1] - 0.05, y1 + 0.13, y1 + 0.19, back - 0.3, z + lid[2] - 0.05, ROOF);
  };

  // ---------------------------------------------------------------- street front (t from the turret corner)
  const F = new Front(b, ring[3], ring[4]);
  {
    const f = F, len = f.len, gable: P2[] = [[0.02, 13.55], [1.95, 16.75], [3.88, 13.55]], holes: Hole[] = [];
    // gable bay: three-light shop window, French window on the balcony, two windows, arched attic light
    for (const [t, w] of [[0.88, 0.42], [1.85, 1.24], [2.82, 0.42]]) {
      holes.push(sash(f, t, w, 1.65, 4.1, {lights: w > 1 ? 2 : 1, transom: 3.2, grid: [w > 1 ? 6 : 2, 3], blocks: false}));
      holes.push(sash(f, t, w, 4.8, 7.95, {lights: w > 1 ? 2 : 1, transom: 7.0, grid: [w > 1 ? 4 : 2, 3], blocks: false, sill: false, lintel: false}));
      for (let y = 5.5; y < 6.8; y += 0.62) f.face(rect(t - w / 2 + 0.08, t + w / 2 - 0.08, y, y + 0.035), [], -0.11, 'green');
    }
    f.box(0.55, 3.15, 7.95, 8.13, 0, 0.06, 'white');
    const arch: Hole = {t: 1.85, w: 2.6, y0: 7.9, y1: 8.62, rise: 0.42, seg: 8};
    f.hood(arch, 'red', 0.3, 0.06);
    for (const t of [0.42, 3.28]) f.box(t - 0.14, t + 0.14, 7.95, 8.25, 0, 0.08, TRIM);
    for (const t of [1.12, 2.62]) holes.push(sash(f, t, 1.02, 9.25, 11.75, {lights: 1, transom: 10.9, rise: 0.2, rail: 0.7, shade: 0.7}));
    strokeLetters(f, 'DIAMOND MUSEUM', 1.93, 12.47, 0.05, 0.4, 'gold', 3.7, 0.1);
    holes.push(sash(f, 1.95, 0.98, 13.0, 14.75, {rise: 0.38, transom: 14.05, grid: [5, 2], blocks: false}));
    for (const t of [0.95, 2.95]) { const c = (r: number): P2[] => Array.from({length: 12}, (_, k) => [t + r * Math.cos(k * Math.PI / 6), 14.35 + r * Math.sin(k * Math.PI / 6)]); f.slab(c(0.17), 0, 0.06, TRIM, [c(0.09)]); }
    // entrance bay: recessed door in a lettered stone surround, one window beside it and two tall ones above
    const door = rect(4.15, 5.65, 1.1, 3.95);
    holes.push({t: 4.9, w: 1.5, y0: 1.1, y1: 3.95});
    f.slab(rect(3.72, 6.12, 0, 4.66), 0, 0.09, TRIM, [door]);
    f.rim(door, -0.75, -0.24, TRIM, true); f.face(door, [], -0.75, 'green');
    f.box(4.3, 4.36, 1.1, 3.95, -0.75, -0.66, 'dark'); f.box(4.36, 5.5, 3.2, 3.27, -0.75, -0.66, 'dark'); f.box(4.55, 5.35, 1.4, 3.0, -0.75, -0.69, 'green');
    strokeLetters(f, 'DIAMANT MUSEUM', 4.92, 4.32, 0.11, 0.22, 'dark', 2.2, 0.09);
    for (const t of [3.95, 5.88]) { f.box(t - 0.09, t + 0.09, 2.7, 3.0, 0.09, 0.27, 'dark'); f.box(t - 0.03, t + 0.03, 2.45, 2.7, 0.09, 0.17, 'dark'); }
    for (let i = 0; i < 5; i++) f.box(4.0, 5.8, i ? 0.22 * (4 - i) : 0.88, 0.22 * (5 - i), 0.09, 0.4 + i * 0.3, TRIM);
    holes.push(sash(f, 7.45, 1.15, 1.65, 3.98, {lights: 1, transom: 3.1, grid: [5, 3], rise: 0.2}));
    holes.push(sash(f, 6.2, 1.55, 5.3, 7.95, {transom: 7.1, grid: [4, 2], rise: 0.34, shade: 0.3}));
    f.box(6.15, 6.25, 5.3, 7.9, -0.2, -0.09, 'white');
    holes.push(sash(f, 6.2, 1.55, 9.2, 11.55, {transom: 10.65, grid: [8, 2], rise: 0.2, rail: 0.7, shade: 0.22}));
    f.wall([[0, 0], [len, 0], [len, EAVES], [3.88, EAVES], [3.88, 13.55], [1.95, 16.75], [0.02, 13.55], [0, 13.55]], holes, BRICK);
    parapet(f, gable, EAVES, 0.35);
    // plinth, stone course at the first floor, corner pier with its stone cap
    f.box(0, 3.72, 0, 1.1, 0, 0.09, 'greyBrick'); f.box(6.12, len, 0, 1.1, 0, 0.09, 'greyBrick');
    f.box(0, 3.72, 1.1, 1.24, 0, 0.12, TRIM); f.box(6.12, len, 1.1, 1.24, 0, 0.12, TRIM);
    f.box(3.72, 8.3, 4.66, 4.8, 0, 0.12, TRIM);
    f.box(4.4, 8.3, 5.02, 5.09, 0, 0.07, TRIM); f.dentils(4.5, 8.2, 4.82, 5.0, 0.41, 0.42, 0.06, TRIM); // diapered band
    f.box(8.3, len + 0.12, 1.24, 5.45, 0, 0.12, BRICK); f.box(8.24, len + 0.18, 5.45, 5.6, 0, 0.2, TRIM);
    for (const y of [8.95, 11.3]) for (const [p, q] of [[0, 0.46], [3.28, 5.28], [7.12, len]]) f.box(p, q, y, y + 0.07, 0, 0.05, TRIM);
    // corbelled eaves with their pale gutter, broken by the wall dormer
    for (const [p, q] of [[3.9, 5.3], [7.1, len]]) { f.dentils(p, q, 12.02, 12.24, 0.27, 0.5, 0.12, 'red'); f.box(p, q, 12.24, 12.46, 0, 0.2, 'red'); f.box(p, q + (q === len ? 0.34 : 0), 12.46, 12.76, -0.5, 0.34, 'white'); }
    f.corbelArches(5.3, 7.1, 12.1, 12.42, 0.6, 'red', null, 0.1);
    dormer(f, 5.35, 7.05, EAVES, 14.05, 0, -1.7, BRICK, {t: 6.2, w: 0.9, y0: 12.72, y1: 13.8}, {lights: 2, frame: 'white'}, [0.75, 0.35, 0.55]);
    f.box(5.6, 6.8, 12.58, 12.72, 0, 0.14, TRIM);
    // hoist beam and the stone cross on the gable
    f.box(1.87, 2.03, 15.72, 15.9, 0, 1.15, 'dark');
    f.prism([[1.75, 16.6], [2.15, 16.6], [2.07, 17.12], [2.3, 17.2], [2.3, 17.38], [1.6, 17.38], [1.6, 17.2], [1.83, 17.12]], -0.3, 0.1, TRIM);
    // balcony on scrolled stone consoles, iron railing
    for (const t of [0.42, 3.38]) { f.run([[0, 3.35], [0.16, 3.4], [0.24, 3.75], [0.72, 4.3], [0.8, 4.6], [0, 4.6]], t - 0.14, t + 0.14, TRIM); }
    f.box(-0.42, 4.12, 4.6, 4.78, 0, 0.98, TRIM);
    const z = 0.9;
    for (const [y, h] of [[4.86, 0.04], [5.3, 0.03], [5.74, 0.06]]) { f.box(-0.36, 4.06, y, y + h, z - 0.04, z, 'dark'); for (const t of [-0.36, 4.02]) f.box(t, t + 0.04, y, y + h, 0, z, 'dark'); }
    for (let k = 0; k <= 34; k++) { const t = -0.36 + k * 4.39 / 34; f.box(t, t + 0.028, 4.78, 5.76, z - 0.035, z - 0.007, 'dark'); }
    for (const t of [-0.35, 4.03]) for (let v = 0.12; v < 0.85; v += 0.13) f.box(t, t + 0.028, 4.78, 5.76, v, v + 0.028, 'dark');
    f.column(0.12, 0.12, 1.24, 12.1, 0.05, 'greyBrick', 6); f.column(3.72 + 2.52, 0.12, 1.24, 4.6, 0.05, 'greyBrick', 6);
  }

  // ---------------------------------------------------------------- corner turret (ring edges 0-2)
  for (const i of [0, 1, 2]) {
    const f = new Front(b, ring[i], ring[i + 1]), len = f.len, m = len / 2, holes: Hole[] = [], w = i === 1 ? 1.24 : 0.72;
    if (i) {
      holes.push(sash(f, m, w, 1.65, 4.0, {lights: i === 1 ? 2 : 1, transom: 3.15, grid: [i === 1 ? 6 : 4, 3], rise: 0.24}));
      holes.push(sash(f, m, w, 5.3, 7.95, {lights: i === 1 ? 2 : 1, transom: 7.1, grid: [i === 1 ? 5 : 3, 2], rise: 0.24}));
      for (const y of [5.9, 6.5]) f.face(rect(m - w / 2 + 0.08, m + w / 2 - 0.08, y, y + 0.035), [], -0.11, 'green');
      holes.push(sash(f, m, w, 9.15, 11.6, {lights: i === 1 ? 2 : 1, transom: 10.75, rise: 0.24, shade: 0.55}));
    }
    f.wall(rect(0, len, 0, TUR), holes, BRICK);
    f.box(0, len, 0, 1.1, 0, 0.09, 'greyBrick'); f.box(0, len, 1.1, 1.24, 0, 0.12, TRIM);
    f.box(0, len, 4.62, 4.8, 0, 0.1, TRIM);
    for (const y of [8.75, 11.3]) for (const [p, q] of i ? [[0, m - w / 2 - 0.3], [m + w / 2 + 0.3, len]] : [[0, len]]) f.box(p, q, y, y + 0.07, 0, 0.05, TRIM);
    f.dentils(0, len, 13.05, 13.25, 0.25, 0.5, 0.1, 'red'); f.box(-0.06, len + 0.06, 13.25, 13.4, 0, 0.16, 'red'); f.box(-0.12, len + 0.12, 13.4, TUR, 0, 0.26, 'red');
    if (i === 1) { strokeLetters(f, 'DIAMOND', m, 12.88, 0.05, 0.36, 'gold', 2.0, 0.1); strokeLetters(f, 'MUSEUM', m, 12.42, 0.05, 0.36, 'gold', 1.7, 0.1); }
  }
  new Front(b, ring[3], ring[0]).patch(0, 2.99, 11.9, TUR, 0, BRICK); // the turret's back over the roof
  {
    // slate spire: four steep sides to a short ridge along the diagonal front, lead hips, two spikes
    const [p0, p1, p2] = ring, c: P2 = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2], u: P2 = [(p2[0] - p1[0]) / 2.99, (p2[1] - p1[1]) / 2.99], v: P2 = [(p1[0] - p0[0]) / 1.86, (p1[1] - p0[1]) / 1.86];
    const at = (a: number, k: number, y: number): [number, number, number] => [c[0] + u[0] * a + v[0] * k, y, c[1] + u[1] * a + v[1] * k], Y = 17.4;
    const low = [at(-1.8, 1.23, TUR), at(1.8, 1.23, TUR), at(1.8, -1.23, TUR), at(-1.8, -1.23, TUR)], mid = [at(-1.5, 1.0, 14.15), at(1.5, 1.0, 14.15), at(1.5, -1.0, 14.15), at(-1.5, -1.0, 14.15)], top = [at(-0.5, 0.12, Y), at(0.5, 0.12, Y), at(0.5, -0.12, Y), at(-0.5, -0.12, Y)];
    for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; roof(b, [low[k], low[n], mid[n], mid[k]], ROOF); roof(b, [mid[k], mid[n], top[n], top[k]], ROOF); bar(low[k], mid[k], 0.06, 'concrete'); bar(mid[k], top[k], 0.06, 'concrete'); }
    b.add(slabUnder(low), 'red'); roof(b, top, 'concrete');
    bar(at(-0.62, 0, Y + 0.02), at(0.62, 0, Y + 0.02), 0.13, 'concrete', 6);
    for (const a of [-0.5, 0.5]) { bar(at(a, 0, Y), at(a, 0, Y + 0.85), 0.07, 'concrete', 6); bar(at(a, 0, Y + 0.8), at(a, 0, Y + 0.92), 0.14, 'concrete', 6); }
    bar(at(-0.3, 0.52, 15.95), at(0.3, 0.52, 15.95), 0.13, 'concrete', 4);
  }

  // ---------------------------------------------------------------- west side
  const W = new Front(b, N(0, 0), N(DEPTH, 0)), WE = 17.49;
  {
    const f = W, holes: Hole[] = [], white: Col = 'white';
    holes.push(sash(f, 14.12, 1.08, 8.97, 11.2, {lights: 1, transom: 10.45, grid: [4, 2], frame: white, blocks: false}));
    holes.push(sash(f, 10.55, 1.95, 8.92, 11.35, {transom: 10.65, frame: white, blocks: false, shade: 0.55}));
    holes.push(sash(f, 9.35, 1.1, 5.7, 7.6, {lights: 1, transom: 7.0, frame: white, blocks: false}));
    holes.push(sash(f, 11.52, 0.92, 5.7, 7.6, {lights: 1, transom: 6.7, frame: white, blocks: false}));
    holes.push(sash(f, 15.95, 0.94, 12.5, 14.25, {lights: 2, transom: 13.6, grid: [5, 2], frame: white, rise: 0.36, blocks: false}));
    for (const t of [8.72, 9.98]) f.box(t - 0.1, t + 0.1, 7.85, 8.15, 0, 0.06, TRIM);
    // iron cross guards in the second-floor windows
    for (const [t, w, n] of [[14.12, 1.08, 2], [10.55, 1.95, 4]]) { f.box(t - w / 2, t + w / 2, 9.55, 9.6, -0.06, 0, white); for (let i = 0; i < n; i++) { const a = t - w / 2 + 0.08 + i * (w - 0.16) / n, e = a + (w - 0.16) / n; for (const [y, z] of [[9.0, 9.55], [9.55, 9.0]]) f.face([[a, y], [a + 0.05, y], [e, z], [e - 0.05, z]] as P2[], [], -0.05, white); } }
    const top: P2[] = [[13.75, 13.85], [14.2, 13.95], [15.1, 15.5], [16.8, 15.5], [WE, 14.2]];
    f.wall([[REAR, 0], [WE, 0], ...[...top].reverse(), [13.75, EAVES], [REAR, EAVES]], holes, BRICK);
    parapet(f, top, EAVES, 0.35);
    f.box(13.6, 14.25, 13.95, 14.15, -0.4, 0.1, TRIM);
    const c = (r: number): P2[] => Array.from({length: 16}, (_, k) => [16.75 + r * Math.cos(k * Math.PI / 8), 11.2 + r * Math.sin(k * Math.PI / 8)]);
    f.slab(c(0.46), 0, 0.06, 'red', [c(0.32)]); f.box(16.7, 16.8, 10.95, 11.45, 0, 0.06, 'dark'); f.box(16.5, 17.0, 11.15, 11.25, 0, 0.09, 'dark');
    f.box(13.75, WE, 12.05, 12.12, 0, 0.05, TRIM); f.box(REAR, 9.4, 10.2, 10.27, 0, 0.05, TRIM);
    // eaves: cream boarded gutter on a deep soffit
    f.run([[-0.4, 12.0], [0.42, 12.0], [0.55, 12.14], [0.55, 12.34], [-0.4, 12.34]], REAR - 0.5, 13.72, 'white');
    f.column(13.05, 0.1, 6.95, 12.0, 0.055, 'greyBrick', 6); bar(R(13.05, 0.1, 6.95), R(14.3, 0.1, 5.4), 0.055, 'greyBrick', 6);
    f.column(17.3, 0.1, 0.2, 13.3, 0.055, 'greyBrick', 6);
    for (const [t0, t1] of [[7.0, 9.35], [10.55, 12.85]]) dormer(f, t0, t1, 12.34, 13.85, -0.22, -1.6, 'white', {t: (t0 + t1) / 2, w: t1 - t0 - 0.24, y0: 12.5, y1: 13.72}, {lights: 2, frame: 'white'}, [0.14, 0.14, 0.2]);
    // annex: brick with a strip window under a rendered parapet
    const a = new Front(b, N(6.94, 1.98), N(13.14, 1.98)), strip: Hole = {t: 2.0, w: 3.0, y0: 2.55, y1: 3.5}, small: Hole = {t: 4.9, w: 1.1, y0: 1.5, y1: 3.5};
    a.wall(rect(0, a.len, 0, 3.75), [strip, small], BRICK); a.glaze(strip, {frame: 'white', depth: 0.2, lights: 4}); a.glaze(small, {frame: 'white', depth: 0.2, lights: 2, transoms: [2.9]});
    for (const h of [strip, small]) a.box(h.t - h.w / 2 - 0.1, h.t + h.w / 2 + 0.1, h.y0 - 0.12, h.y0, 0, 0.12, TRIM);
    a.patch(0, a.len, 3.75, 5.05, 0, 'ochre');
    for (const g of [new Front(b, N(6.94, 0), N(6.94, 1.98)), new Front(b, N(13.14, 1.98), N(13.14, 0))]) { g.patch(0, 1.98, 0, 3.75, 0, BRICK); g.patch(0, 1.98, 3.75, 5.05, 0, 'ochre'); }
    roof(b, [R(6.94, 0, 5.05), R(13.14, 0, 5.05), R(13.14, 1.98, 5.05), R(6.94, 1.98, 5.05)], ROOF);
    a.box(-0.06, a.len + 0.06, 5.05, 5.15, -0.3, 0.07, TRIM);
  }

  // ---------------------------------------------------------------- east side (t from the street)
  const X = new Front(b, ring[4], ring[5]);
  {
    const f = X, len = f.len, holes: Hole[] = [];
    holes.push(sash(f, 6.8, 1.35, 12.45, 14.2, {lights: 3, transom: 13.65, frame: 'white', rise: 0.3, blocks: false}));
    for (const t of [6.55, 7.65]) holes.push(sash(f, t, 0.66, 7.9, 9.9, {lights: 1, transom: 9.2, frame: 'white', blocks: false}));
    holes.push(sash(f, 5.4, 0.6, 3.0, 4.1, {lights: 1, frame: 'white', blocks: false}));
    for (const t of [10.4, 12.4]) holes.push(sash(f, t, 0.9, 5.6, 7.5, {lights: 1, transom: 6.9, frame: 'white', blocks: false}));
    for (const t of [7.4, 11.4, 14.6, 17.6]) holes.push(sash(f, t, 1.0, t > 8 ? 1.4 : 1.9, 3.7, {transom: 3.05, frame: 'white', blocks: false}));
    for (const t of [14.6, 17.6]) for (const y of [5.6, 9.0]) holes.push(sash(f, t, 1.0, y, y + 2.1, {transom: y + 1.5, frame: 'white', blocks: false}));
    f.wall([[0, 0], [len, 0], [len, EAVES], [9.35, EAVES], [9.35, 15.9], [5.25, 15.9], [5.25, 14.75], [4.0, 14.75], [4.0, EAVES], [0, EAVES]], holes, BRICK);
    // tall wall over the eaves with its flat stone coping
    f.rim(rect(5.25, 9.35, EAVES, 15.9), -1.95, 0, BRICK, false, (p, q) => p[1] === q[1]); f.quad([9.35, 15.7, -1.95], [5.25, 15.7, -1.95], [5.25, 15.9, -1.95], [9.35, 15.9, -1.95], BRICK);
    f.patch(4.0, 5.25, 14.7, FLAT, -1.78, ROOF); f.quad([4.0, EAVES, -1.95], [4.0, EAVES, 0], [4.0, 14.75, 0], [4.0, 14.75, -1.95], BRICK);
    f.box(5.18, 9.42, 15.9, 16.02, -0.3, 0.08, TRIM); f.quad([5.25, 15.96, -0.3], [9.35, 15.96, -0.3], [9.35, 15.9, -1.95], [5.25, 15.9, -1.95], ROOF);
    f.box(4.0, 5.25, 14.75, 14.87, -0.3, 0.08, TRIM); f.quad([4.0, 14.8, -0.3], [5.25, 14.8, -0.3], [5.25, 14.75, -1.95], [4.0, 14.75, -1.95], ROOF);
    // chimney on the wall
    f.box(3.4, 4.3, 0, 17.0, -0.7, 0.36, BRICK); f.box(3.32, 4.38, 17.0, 17.2, -0.78, 0.44, 'red'); f.box(3.4, 4.3, 17.2, 17.42, -0.7, 0.36, BRICK);
    f.quad([3.4, 17.0, -0.7], [3.4, 13, -0.7], [4.3, 13, -0.7], [4.3, 17.0, -0.7], BRICK); f.quad([4.3, 17.42, -0.7], [4.3, 17.0, -0.7], [3.4, 17.0, -0.7], [3.4, 17.42, -0.7], BRICK);
    for (const t of [3.65, 4.05]) f.box(t - 0.13, t + 0.13, 17.42, 17.72, -0.35, -0.09, 'red');
    // double brick courses, corbelled eaves and pale gutter to the chimney
    for (const y of [4.4, 4.62, 8.3, 8.52]) { f.box(0, 3.4, y, y + 0.1, 0, 0.06, 'red'); f.box(3.34, 4.36, y, y + 0.1, 0.36, 0.42, 'red'); f.box(4.3, 9.6, y, y + 0.1, 0, 0.06, 'red'); }
    f.hood({t: 2.5, w: 1.1, y0: 10.6, y1: 11.1, rise: 0.3, seg: 6}, 'red', 0.2, 0.06);
    f.box(0, 3.4, 0, 1.1, 0, 0.09, 'greyBrick'); f.box(4.3, len, 0, 1.1, 0, 0.09, 'greyBrick'); f.box(0, 3.4, 1.1, 1.24, 0, 0.12, TRIM);
    f.dentils(0.1, 3.4, 12.02, 12.24, 0.27, 0.5, 0.12, 'red'); f.box(-0.2, 3.4, 12.24, 12.46, 0, 0.2, 'red'); f.box(-0.34, 3.4, 12.46, 12.76, -0.5, 0.34, 'white');
    f.run([[-0.4, 12.0], [0.3, 12.0], [0.4, 12.14], [0.4, 12.34], [-0.4, 12.34]], 13.35, len, 'white');
    // boarded oriel under a lean-to lid
    const P = 0.85, op: Front = new Front(b, f.at(9.7, P), f.at(13.2, P)), wins: Hole[] = [0.62, 1.75, 2.88].map(t => ({t, w: 0.86, y0: 10.0, y1: 11.8}));
    op.wall(rect(0, 3.5, 9.0, 12.4), wins, BRICK, 0, 0.18); for (const h of wins) { op.glaze(h, {frame: 'white', depth: 0.18, lights: 2, transoms: [11.2]}); op.box(h.t - 0.5, h.t + 0.5, 9.88, 10.0, 0, 0.1, TRIM); }
    for (const [t, k] of [[9.7, -1], [13.2, 1]] as const) { const v: [number, number, number][] = [[t, 9, 0], [t, 9, P], [t, 12.4, P], [t, 12.4, 0]]; if (k > 0) v.reverse(); f.quad(v[0], v[1], v[2], v[3], BRICK); }
    f.quad([9.7, 9, 0], [13.2, 9, 0], [13.2, 9, P], [9.7, 9, P], 'white');
    f.box(9.45, 13.4, 12.4, 12.55, -0.3, P + 0.45, 'white');
    for (const t of [9.95, 12.95]) f.run([[0, 8.2], [0.12, 8.2], [0.7, 9.0], [0, 9.0]], t - 0.1, t + 0.1, TRIM);
  }

  // ---------------------------------------------------------------- rear (no panorama: windows inferred)
  {
    const back = (s: number, q0: number, q1: number) => new Front(b, N(s, q0), N(s, q1)), low = 4.7;
    const main = back(REAR, -8, 0), mh = [1.6, 4.0, 6.4].flatMap(t => [5.7, 9.0].map(y => sash(main, t, 1.1, y, y + 2.1, {transom: y + 1.5, frame: 'white', blocks: false})));
    main.wall(rect(0, 8, low, EAVES), mh, BRICK); main.run([[-0.4, 12.0], [0.42, 12.0], [0.55, 12.14], [0.55, 12.34], [-0.4, 12.34]], 0, 8.5, 'white');
    const wing = back(0, -WIDE, -8), wh = [5.7, 9.0].map(y => sash(wing, 1.55, 1.5, y, y + 2.1, {transom: y + 1.5, frame: 'white', blocks: false}));
    wing.wall(rect(0, wing.len, 0, EAVES), wh, BRICK);
    const side = new Front(b, N(0, -8), N(REAR, -8)); side.wall(rect(0, REAR, low, EAVES), [sash(side, 1.6, 0.9, 9.0, 11.1, {lights: 1, transom: 10.5, frame: 'white', blocks: false})], BRICK);
    const lo = back(0, -8, 0), lh = [1.5, 4.0, 6.5].map(t => sash(lo, t, 1.5, t === 4 ? 0.3 : 1.2, 3.5, {transom: 2.8, frame: 'white', blocks: false, sill: t !== 4}));
    lo.wall(rect(0, 8, 0, low), lh, BRICK); W.patch(0, REAR, 0, low, 0, BRICK);
    roof(b, [R(0, 0, low), R(REAR, 0, low), R(REAR, -8, low), R(0, -8, low)], ROOF); lo.box(0, 8.06, low, low + 0.12, -0.3, 0.07, TRIM); W.box(-0.06, REAR, low + 0.005, low + 0.125, -0.3, 0.06, TRIM);
    roof(b, [R(0, -8, EAVES), R(REAR + 0.02, -8, EAVES), R(REAR + 0.02, -WIDE, EAVES), R(0, -WIDE, EAVES)], ROOF);
    wing.box(-0.06, wing.len + 0.08, EAVES - 0.05, EAVES + 0.17, -0.3, 0.3, 'white'); side.box(0, REAR, EAVES - 0.04, EAVES + 0.165, -0.3, 0.09, 'white');
    // the small bay behind the wing
    const g = back(-1.53, -10.47, -8.03), gh: Hole = {t: 1.22, w: 1.7, y0: 0.9, y1: 2.35};
    g.wall(rect(0, g.len, 0, 2.6), [gh], BRICK); g.glaze(gh, {frame: 'white', depth: 0.2, lights: 3});
    for (const [q, k] of [[-10.47, -1], [-8.03, 1]] as const) { const e = k < 0 ? new Front(b, N(0, q), N(-1.53, q)) : new Front(b, N(-1.53, q), N(0, q)); e.face(k < 0 ? [[0, 0], [1.53, 0], [1.53, 2.6], [0, 4.4]] : [[0, 0], [1.53, 0], [1.53, 4.4], [0, 2.6]], [], 0, BRICK); }
    roof(b, [R(-1.53, -8.03, 2.6), R(0, -8.03, 4.4), R(0, -10.47, 4.4), R(-1.53, -10.47, 2.6)], ROOF); g.box(-0.08, g.len + 0.08, 2.5, 2.64, -0.05, 0.16, 'white');
  }

  // ---------------------------------------------------------------- roofs
  {
    // mansard on the whole body up to a flat top
    const e: [number, number][] = [[REAR, 0], [WE, 0], [DEPTH, -2.11], [DEPTH, -WIDE], [REAR, -WIDE]], t: [number, number][] = [[5.0, -2.6], [16.3, -2.6], [17.4, -3.7], [17.4, -9.3], [5.0, -9.3]];
    e.forEach((p, i) => { if (i === 3) return; const n = (i + 1) % e.length; roof(b, [R(...p, EAVES), R(...e[n], EAVES), R(...t[n], FLAT), R(...t[i], FLAT)], ROOF); });
    // the east slope stops against the tall wall (t 4.0..9.35 of that side)
    roof(b, [R(DEPTH, -WIDE, EAVES), R(15.6, -WIDE, EAVES), R(15.6, -9.3, FLAT), R(17.4, -9.3, FLAT)], ROOF); roof(b, [R(10.25, -WIDE, EAVES), R(REAR, -WIDE, EAVES), R(5.0, -9.3, FLAT), R(10.25, -9.3, FLAT)], ROOF);
    roof(b, t.map(p => R(...p, FLAT)), ROOF);
    // the west range rises on to a ridge, hipped at both ends
    const A = R(5.0, -2.6, FLAT), B = R(11.2, -2.6, FLAT), C = R(11.2, -4.28, FLAT), D = R(5.0, -4.28, FLAT), P = R(5.9, -3.44, 17.0), Q = R(10.3, -3.44, 17.0);
    roof(b, [A, B, Q, P], ROOF); roof(b, [C, D, P, Q], ROOF); roof(b, [B, C, Q], ROOF); roof(b, [D, A, P], ROOF);
    bar(P, Q, 0.07, 'concrete'); for (const [u, v] of [[A, P], [D, P], [B, Q], [C, Q], [R(REAR, 0, EAVES + 0.05), A]] as const) bar([...u], [...v], 0.06, 'concrete');
    finial(5.9, -3.44, 17.0); finial(10.3, -3.44, 17.0);
    for (const [u, v] of [[R(DEPTH, -WIDE, EAVES), R(17.4, -9.3, FLAT)]] as const) bar([...u], [...v], 0.07, 'concrete');
    finial(17.4, -9.3, FLAT, 0.55);
    for (const [p, q] of [[t[3], t[4]], [t[2], t[3]]]) bar(R(...p, FLAT), R(...q, FLAT), 0.06, 'concrete');
    // roof behind the west gable, half-hipped over the attic light; its ridge runs into the street gable's
    const y0 = EAVES - 0.1, k = 0.12, sec: [number, number][] = [[13.5, 12.75], [14.24, 13.95 - k], [15.14, 15.5 - k], [15.95, 16.65], [16.76, 15.5 - k], [17.45, 14.2 - k]], q0 = -0.3, q1 = -4.06;
    for (let i = 0; i + 1 < sec.length; i++) {
      const [u, v] = [sec[i], sec[i + 1]], hu = i === 3 ? -1.25 : q0, hv = i === 2 ? -1.25 : q0;
      roof(b, [R(u[0], hu, u[1]), R(v[0], hv, v[1]), R(v[0], q1, v[1]), R(u[0], q1, u[1])], ROOF);
    }
    roof(b, [R(15.14, q0, 15.5 - k), R(16.76, q0, 15.5 - k), R(15.95, -1.25, 16.65)], ROOF);
    new Front(b, N(17.45, q0), N(17.45, q1)).patch(0, 3.76, y0, 14.2 - k, 0, ROOF);
    finial(15.95, -1.25, 16.65, 0.6);
    // roof behind the street gable
    const m = -2.11 - 1.95, back = 14.2;
    for (const h of [-1, 1]) roof(b, [R(DEPTH - 0.3, m, 16.63), R(back, m, 16.63), R(back, m + h * 2.2, 16.63 - 2.2 * 1.658), R(DEPTH - 0.3, m + h * 2.2, 16.63 - 2.2 * 1.658)], ROOF);
    new Front(b, N(back, m - 2.2), N(back, m + 2.2)).face([[0, 12.98], [4.4, 12.98], [2.2, 16.63]], [], 0, ROOF);
  }
}

/** The flat underside of the spire's overhang. */
function slabUnder(p: [number, number, number][]) {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([p[0], p[1], p[2], p[0], p[2], p[3]].flat(), 3)); g.computeVertexNormals();
  if (g.getAttribute('normal').getY(0) > 0) { const a = g.getAttribute('position').array as Float32Array; for (let k = 0; k < a.length; k += 9) for (let j = 0; j < 3; j++) [a[k + 3 + j], a[k + 6 + j]] = [a[k + 6 + j], a[k + 3 + j]]; g.computeVertexNormals(); }
  return g;
}
