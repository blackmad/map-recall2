import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Bow, Front, outline, rect, roof, strokeLetters, type Col, type Hole, type P2} from './masonry-front-kit';
import specs from './historic-civic-specs.json';

/** Palette colour outside the shared `Colour` union. */
const SAND = 'sandstone' as unknown as Col;

/**
 * SCHREIERSTOREN, Prins Hendrikkade 94-95 (city wall tower of about 1487; monument 4148, BAG 0363100012182530).
 *
 * A round brick tower with a flat town side, a wider polygonal parapet storey on a corbel arcade, a slender ribbed slate spire set back
 * inside that parapet, the brick annex on the Geldersekade with its cream cornice, and the café terrace over the cream timber house.
 *
 * Plan: BAG ring. Heights: 3DBAG LoD2.2 (parapet 14.4 m, annex eaves about 11 m, spire 22.7 m NAP) less the street at 2.1 m NAP: 3DBAG
 * measures this pand from the canal, the model stands on the pavement riders see. Read from Gemeente Amsterdam panoramas (CC BY 4.0):
 * recording_2025-07-03_04-36-25_01439 and _01443 (east), recording_2025-06-17_08-04-10_03743 (north), _03838 and _03839 (annex, terrace),
 * b_20250108_1349_Track19_Sphere_00445, _00447 and _00449 (town side, annex), TMX7316010203-001981_pano_0000_000482 (from the canal).
 *
 * Local plan coordinates are metres [east, south] of the anchor; bearings are compass degrees round the tower's centre.
 */
const C: P2 = [0.4, -6.05], R = 5.82, RU = 6.25;
const LEDGE = 9.0, TOP = 12.25, DECK = 11.2, CORNICE = 8.7;
const N: P2 = [-0.14, -12.19], SW: P2 = [-3.67, -3.22], ASW: P2 = [-5.56, 1.6], ASE: P2 = [1.45, 4.77], ANE: P2 = [4.6, -1.95];

export function buildSchreierstoren(b: BuildingTools) {
  const s = specs.find(v => v.id === 'schreierstoren')!, h = (90 + s.surveyed.northOffsetDegrees) * Math.PI / 180;
  const P = ([e, z]: P2): P2 => [e * Math.sin(h) - z * Math.cos(h), e * Math.cos(h) + z * Math.sin(h)];
  const F = (a: P2, e: P2) => new Front(b, P(a), P(e));
  const at = (deg: number, r: number, c: P2 = C): P2 => [c[0] + r * Math.sin(deg * Math.PI / 180), c[1] - r * Math.cos(deg * Math.PI / 180)];
  const flat = (ring: P2[], y: number, c: Col, up = true) => {
    const q = ring.map(P), t = T.ShapeUtils.triangulateShape(q.map(p => new T.Vector2(...p)), []), f: number[] = [];
    for (const k of t) {
      const [u, v, w] = k.map(i => q[i]), ny = (v[1] - u[1]) * (w[0] - u[0]) - (v[0] - u[0]) * (w[1] - u[1]);
      for (const p of (ny > 0) === up ? [u, v, w] : [u, w, v]) f.push(p[0], y, p[1]);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(f, 3)); g.computeVertexNormals(); b.add(g, c);
  };

  /** A sash in its reveal on a flat wall: cream casing, white bars. */
  const pane = (f: Front, x: Hole, cols: number, rows: number, depth = 0.18) => {
    f.glaze(x, {frame: 'white', glass: 'glass', depth, lights: cols, transoms: Array.from({length: rows - 1}, (_, i) => x.y0 + (x.y1 - x.y0) * (i + 1) / rows), bar: 0.06});
    f.box(x.t - x.w / 2, x.t + x.w / 2, (x.y0 + x.y1) / 2 - 0.05, (x.y0 + x.y1) / 2 + 0.05, -depth, -depth + 0.11, 'white');
  };
  const cased = (f: Front, x: Hole, cols: number, rows: number) => {
    pane(f, x, cols, rows); f.surround(x, 'white', 0.13, 0.06);
    f.box(x.t - x.w / 2 - 0.2, x.t + x.w / 2 + 0.2, x.y0 - 0.12, x.y0, 0, 0.12, 'white');
  };
  /** The same on the round wall. */
  const round = (w: Bow, x: Hole, cols: number, rows: number) => {
    const [l, r, z] = [x.t - x.w / 2, x.t + x.w / 2, -0.2], k = 0.13;
    w.patch(l, r, x.y0, x.y1, z, 'glass');
    for (const [a, c] of [[l, l + 0.07], [r - 0.07, r]]) w.patch(a, c, x.y0, x.y1, z + 0.06, 'white');
    for (const [a, c] of [[x.y0, x.y0 + 0.07], [x.y1 - 0.07, x.y1]]) w.patch(l + 0.07, r - 0.07, a, c, z + 0.06, 'white');
    for (let i = 1; i < cols; i++) { const t = l + x.w * i / cols; w.patch(t - 0.022, t + 0.022, x.y0 + 0.07, x.y1 - 0.07, z + 0.065, 'white'); }
    for (let i = 1; i < rows; i++) { const y = x.y0 + (x.y1 - x.y0) * i / rows, q = i === Math.round(rows / 2) ? 0.045 : 0.022; w.patch(l + 0.07, r - 0.07, y - q, y + q, z + 0.07, 'white'); }
    w.box(l - k, l, x.y0, x.y1, 0, 0.06, 'white'); w.box(r, r + k, x.y0, x.y1, 0, 0.06, 'white');
    w.box(l - k - 0.05, r + k + 0.05, x.y1, x.y1 + 0.14, 0, 0.09, 'white'); w.box(l - k - 0.05, r + k + 0.05, x.y0 - 0.13, x.y0, 0, 0.1, 'white');
  };
  const anchor = (f: {box: Front['box']}, t: number, y: number, l = 0.8) => f.box(t - 0.035, t + 0.035, y - l / 2, y + l / 2, 0, 0.06, 'dark');

  // --- lower tower ----------------------------------------------------------------------------------------------------------------------
  const swLow: P2 = [SW[0] + 0.27, SW[1] + 0.02], end = 206;
  /** An arc of the drum from bearing `hi` (viewer's left) to `lo`. */
  const arc = (hi: number, lo: number) => {
    const f = F(at(hi, R), at(lo, R)), half = (hi - lo) / 2 * Math.PI / 180, w = new Bow(f, 0, f.len, R * (1 - Math.cos(half)));
    return {w, s: (deg: number) => (hi - deg) * Math.PI / 180 * R};
  };
  /** Corbel arcade: round notches under a plain band, on small brackets. */
  const arcade = (w: Bow, from = 0) => {
    const n = Math.round((w.len - from) / 0.62), p = (w.len - from) / n, o = 0.24, y0 = 8.35, r = p * 0.38;
    for (let i = 0; i < n; i++) {
      const a = from + i * p, m = a + p / 2, head = (q: number) => y0 + Math.sqrt(Math.max(0, r * r - (q - m) ** 2));
      w.sheet(a, m - r, y0, LEDGE, o, 'brick'); w.sheet(m + r, a + p, y0, LEDGE, o, 'brick');
      w.sheet(m - r, m + r, head, LEDGE, o, 'brick', 0.022); w.ledge(m - r, m + r, head, 0, o, false, 'brick', 0.022);
      w.ledge(a, m - r, y0, 0, o, false, 'brick'); w.ledge(m + r, a + p, y0, 0, o, false, 'brick');
      w.box(a - 0.08 + (i ? 0 : 0.08), a + 0.08, y0 - 0.2, y0 - 0.005, 0, o - 0.07, 'stone');
    }
  };
  const back = arc(end, 142), east = arc(142, 70), north = arc(70, -1.5);
  back.w.wall(0, LEDGE, [], 'brick'); arcade(back.w);
  const e1: Hole = {t: east.s(89), w: 1.1, y0: 6.0, y1: 7.6}, e2: Hole = {t: east.s(127), w: 0.85, y0: 2.6, y1: 4.2};
  east.w.wall(0, LEDGE, [e1, e2], 'brick', 0.2); round(east.w, e1, 3, 4); round(east.w, e2, 3, 4); arcade(east.w);
  anchor(east.w, east.s(102), 6.7); anchor(east.w, east.s(81), 5.1); anchor(east.w, east.s(118), 5.6);
  east.w.box(east.s(87.5), east.s(82), 2.6, 3.45, 0, 0.06, 'copper'); east.w.box(east.s(80), east.s(77), 2.65, 2.9, 0, 0.06, 'copper');
  const door: Hole = {t: north.s(56), w: 1.0, y0: 0.95, y1: 3.0}, n1: Hole = {t: north.s(29), w: 1.05, y0: 6.05, y1: 8.05}, n2: Hole = {t: north.s(20.5), w: 1.85, y0: 2.35, y1: 4.75}, n3: Hole = {t: north.s(31), w: 0.65, y0: 0.45, y1: 1.2};
  // the tall upper window stands almost over the big one: cut the wall in two heights
  north.w.wall(0, 5.4, [door, n2, n3], 'brick', 0.2); north.w.wall(5.4, LEDGE, [n1], 'brick', 0.2); arcade(north.w);
  round(north.w, n1, 3, 4); round(north.w, n2, 5, 4);
  north.w.patch(n3.t - 0.325, n3.t + 0.325, n3.y0, n3.y1, -0.2, 'dark'); for (const [u, v, y0, y1] of [[-0.45, -0.325, 0.33, 1.32], [0.325, 0.45, 0.33, 1.32], [-0.325, 0.325, 1.2, 1.32], [-0.325, 0.325, 0.33, 0.45]]) north.w.box(n3.t + u, n3.t + v, y0, y1, 0, 0.06, 'white');
  // entrance: cream frame, open black leaf, high stoop with its steps to the north
  north.w.patch(door.t - 0.5, door.t + 0.5, door.y0, door.y1, -0.2, 'dark'); north.w.box(door.t - 0.4, door.t + 0.1, 1.1, 2.75, -0.2, -0.12, 'glass');
  for (const [u, v] of [[-0.66, -0.5], [0.5, 0.66]]) north.w.box(door.t + u, door.t + v, door.y0, door.y1, 0, 0.08, 'white');
  north.w.box(door.t - 0.75, door.t + 0.75, door.y1, door.y1 + 0.18, 0, 0.16, 'white'); north.w.box(door.t - 1.65, door.t - 0.72, 0.98, 2.95, 0, 0.09, 'dark'); north.w.box(door.t - 1.52, door.t - 0.85, 1.25, 2.7, 0.09, 0.14, 'bronze');
  north.w.box(door.t - 0.9, door.t + 0.9, 0, 0.93, 0, 1.25, 'stone');
  for (let i = 1; i < 5; i++) { north.w.box(door.t + 0.9 + (i - 1) * 0.3, door.t + 0.9 + i * 0.3, 0, 0.93 - i * 0.186, 0, 1.25, 'stone'); north.w.box(door.t - 0.9 - i * 0.3, door.t - 0.9 - (i - 1) * 0.3, 0, 0.93 - i * 0.186, 0, 1.25, 'stone'); }
  for (const k of [-1, 1]) {
    for (const [u, y] of [[0.88, 0.93], [2.05, 0.1]]) { const t = door.t + k * u; north.w.box(t - 0.025, t + 0.025, y, y + 0.95, 1.17, 1.22, 'bronze'); }
    const [a, c] = k < 0 ? [door.t - 2.05, door.t - 0.88] : [door.t + 0.88, door.t + 2.05], y = (q: number) => 1.88 - (Math.abs(q - door.t) - 0.88) * 0.71;
    north.w.sheet(a, c, q => y(q) - 0.05, y, 1.22, 'bronze', 0.05); north.w.sheet(a, c, q => y(q) - 0.05, y, 1.17, 'bronze', 0.05); north.w.ledge(a, c, y, 1.17, 1.22, true, 'bronze', 0.05);
  }
  // the worn carved tablet above the door
  const tab = north.s(54.5); north.w.box(tab - 0.65, tab + 0.65, 4.25, 5.5, 0, 0.07, 'stone');
  for (const [u, y, q] of [[-0.42, 5.2, 0.15], [-0.18, 5.08, 0.2], [0.14, 5.22, 0.13], [0.4, 5.1, 0.18], [0.12, 4.9, 0.21], [-0.36, 4.78, 0.16], [-0.1, 4.62, 0.17], [0.38, 4.72, 0.14], [0.2, 4.48, 0.13], [-0.42, 4.45, 0.12]]) { const p = north.w.p(tab + u, y, 0.08); north.w.F.put(new T.IcosahedronGeometry(q, 0).scale(1.15, 1, 0.3).translate(...p), 'greyBrick'); }
  anchor(north.w, north.s(41), 5.0); anchor(north.w, north.s(67), 7.0); anchor(north.w, north.s(10), 5.4);

  // --- flat town side (viewer's left is north) ----------------------------------------------------------------------------------------------
  const town = F(at(-1.5, R), swLow), L = town.len, x = (d: number) => L - (d - 4.85) * L / 9.45;
  const wide: Hole = {t: x(8.45), w: 1.2, y0: 2.75, y1: 4.85}, under: Hole = {t: x(8.7), w: 1.05, y0: 0.45, y1: 2.1}, u1: Hole = {t: x(8.4), w: 0.95, y0: 6.1, y1: 7.75}, u2: Hole = {t: x(12.55), w: 0.95, y0: 6.1, y1: 7.75}, small: Hole = {t: x(6.1), w: 0.85, y0: 0.08, y1: 1.7};
  town.wall(rect(0, L, 0, LEDGE), [wide, under, u1, u2, small], 'brick', 0, 0.2);
  cased(town, wide, 4, 6); cased(town, under, 3, 4); cased(town, u1, 3, 4); cased(town, u2, 3, 4);
  town.face(outline(small), [], -0.18, 'dark'); town.surround(small, 'white', 0.13, 0.06);
  town.band(0, x(9.45), 0, 0.7, 0.06, 'greyBrick'); town.band(x(7.95), x(6.75), 0, 0.33, 0.06, 'greyBrick');
  for (const [d, y] of [[7.1, 5.3], [9.75, 5.2], [11.9, 5.1], [9.6, 6.9]]) anchor(town, x(d), y);
  { const n = 14, p = L / n; for (let i = 0; i < n; i++) town.corbelArches(i * p, (i + 1) * p, 8.35, LEDGE, p, 'brick', null, 0.24); for (let i = 0; i <= n; i++) { const t = Math.min(L - 0.08, Math.max(0.08, i * p)); town.box(t - 0.08, t + 0.08, 8.15, 8.345, 0, 0.17, 'stone'); } }
  // pale quoins at both corners
  for (let i = 0; i < 17; i++) { const y = 0.9 + i * 0.44, w = i % 2 ? 0.3 : 0.5; town.box(0, w, y, y + 0.2, 0, 0.05, 'stone'); north.w.box(north.w.len - (i % 2 ? 0.5 : 0.3), north.w.len, y, y + 0.2, 0, 0.05, 'stone'); if (y > 2.4) town.box(L - w, L, y, y + 0.2, 0, 0.05, 'stone'); }
  F(swLow, at(end, R)).face(rect(0, Math.hypot(swLow[0] - at(end, R)[0], swLow[1] - at(end, R)[1]), 0, LEDGE), [], 0, 'brick');

  // --- parapet storey ---------------------------------------------------------------------------------------------------------------------------
  const corners: P2[] = [SW, at(197, RU - 0.25), at(169, RU), at(141, RU), at(113, RU), at(85, RU), at(57, RU), at(29, RU), N]; // viewer's left to right
  const inner = corners.map(([e, z]): P2 => [C[0] + (e - C[0]) * 0.935, C[1] + (z - C[1]) * 0.935]); inner[0] = [SW[0] + 0.55, SW[1] - 0.25]; inner[8] = [N[0] + 0.25, N[1] + 0.55];
  const grow = (g: number) => corners.map(([e, z]): P2 => { const l = Math.hypot(e - C[0], z - C[1]); return [e + (e - C[0]) / l * g, z + (z - C[1]) / l * g]; });
  flat(corners, LEDGE - 0.02, 'brick', false);
  const ledge = grow(0.09), cope = grow(0.07); flat(ledge, LEDGE + 0.02, 'stone', false); flat(ledge, LEDGE + 0.2, 'stone');
  type Slot = [number, 'win' | 'blind' | 'tall'];
  const slots: Record<number, Slot[]> = {2: [[0.3, 'win'], [0.72, 'blind']], 3: [[0.26, 'blind'], [0.72, 'win']], 4: [[0.27, 'blind'], [0.7, 'win']], 5: [[0.24, 'blind'], [0.7, 'win']], 6: [[0.24, 'blind'], [0.68, 'tall']], 7: [[0.35, 'win'], [0.74, 'blind']]};
  corners.forEach((a, i) => {
    const e = corners[(i + 1) % corners.length], f = F(a, e), K = f.len, hs: [Hole, Slot[1]][] = [];
    if (i === 8) [0.09, 0.24, 0.39, 0.54, 0.69, 0.84].forEach((u, k) => hs.push([{t: u * K, w: k % 2 ? 0.5 : 0.58, y0: 9.95, y1: k % 2 ? 10.9 : 11.0}, 'blind']));
    else for (const [u, kind] of slots[i] ?? []) hs.push([kind === 'tall' ? {t: u * K, w: 0.85, y0: 9.75, y1: 11.2} : {t: u * K, w: 0.72, y0: 10.0, y1: 11.0}, kind]);
    f.wall(rect(0, K, LEDGE, TOP), hs.map(q => q[0]), 'brick', 0, 0.22);
    for (const [q, kind] of hs) {
      if (kind === 'blind') f.blind(q, 'brick', i === 8 ? 0.22 : 0.12); else pane(f, q, 3, kind === 'tall' ? 5 : 4, 0.2);
      f.box(q.t - q.w / 2 - 0.05, q.t + q.w / 2 + 0.05, q.y0 - 0.1, q.y0, 0, 0.06, 'stone');
    }
    const g = F(ledge[i], ledge[(i + 1) % 9]); g.face(rect(0, g.len, LEDGE + 0.02, LEDGE + 0.2), [], 0, 'stone');
    const c = F(cope[i], cope[(i + 1) % 9]); c.face(rect(0, c.len, TOP - 0.03, TOP + 0.09), [], 0, 'dark');
    const n = F(inner[(i + 1) % 9], inner[i]); n.face(rect(0, n.len, DECK, TOP + 0.09), [], 0, 'brick');
    flat([cope[i], cope[(i + 1) % 9], inner[(i + 1) % 9], inner[i]], TOP + 0.09, 'dark'); flat([cope[i], cope[(i + 1) % 9], corners[(i + 1) % 9], a], TOP - 0.03, 'dark', false);
  });
  flat(inner, DECK, 'bronze');

  // --- spire ------------------------------------------------------------------------------------------------------------------------------------------
  const A: P2 = [1.55, -6.2], tip = 20.4, r0 = 3.55, n = 12, p3 = (q: P2, y: number): [number, number, number] => { const [u, v] = P(q); return [u, y, v]; };
  const tube = (p: T.Vector3, q: T.Vector3, r: number, c: Col, k = 5) => { const d = q.clone().sub(p), g = new T.CylinderGeometry(r, r, d.length(), k); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); g.translate(...p.clone().add(q).multiplyScalar(0.5).toArray()); b.add(g.toNonIndexed(), c); };
  const spire: P2[] = Array.from({length: n}, (_, i) => at(i * 30 + 14, r0, A));
  spire.forEach((q, i) => {
    const m = spire[(i + 1) % n], ti = at(i * 30 + 14, 0.14, A), tm = at(i * 30 + 44, 0.14, A);
    roof(b, [p3(q, DECK), p3(m, DECK), p3(tm, tip), p3(ti, tip)], 'slate');
    tube(new T.Vector3(...p3(q, DECK)), new T.Vector3(...p3(ti, tip)), 0.09, SAND);
  });
  const [ax, az] = P(A), turn = (pts: [number, number][], c: Col, k = 8) => b.add(new T.LatheGeometry(pts.map(q => new T.Vector2(...q)), k).toNonIndexed().translate(ax, 0, az), c);
  turn([[0.42, tip - 0.75], [0.24, tip], [0.13, tip + 0.45], [0.2, tip + 0.6], [0.05, tip + 0.95], [0.0, tip + 1.0]], SAND);
  tube(new T.Vector3(ax, tip + 0.9, az), new T.Vector3(ax, tip + 2.2, az), 0.035, 'dark');
  // gilded cog ship on the vane
  { const y = tip + 2.2, v = F([A[0] - 0.55, A[1] - 0.25], [A[0] + 0.55, A[1] + 0.25]), m = v.len / 2, g = (ring: P2[]) => { v.slab(ring, -0.03, 0.03, 'gold'); const o = F([A[0] + 0.55, A[1] + 0.25], [A[0] - 0.55, A[1] - 0.25]); o.face(ring.map(([t, u]) => [o.len - t, u] as P2).reverse(), [], 0.03, 'gold'); };
    g([[m - 0.42, y], [m + 0.42, y], [m + 0.6, y + 0.3], [m + 0.35, y + 0.2], [m - 0.35, y + 0.2], [m - 0.6, y + 0.34]]); g([[m - 0.3, y + 0.3], [m + 0.32, y + 0.34], [m + 0.22, y + 0.8], [m - 0.22, y + 0.76]]); g([[m - 0.03, y + 0.18], [m + 0.03, y + 0.18], [m + 0.03, y + 0.95], [m - 0.03, y + 0.95]]); }
  // hatch on the spire's foot and the flag bracket over the parapet
  { const f = F(at(48, 2.9, A), at(28, 2.9, A)); f.box(-0.05, 1.05, DECK, 13.0, -0.8, 0.35, 'white'); f.box(-0.12, 1.12, 13.0, 13.12, -0.8, 0.45, 'slate'); }

  // --- annex --------------------------------------------------------------------------------------------------------------------------------------------
  const cornice = (f: Front) => f.run([[0, CORNICE - 0.4], [0.1, CORNICE - 0.4], [0.14, CORNICE - 0.12], [0.24, CORNICE - 0.05], [0.24, CORNICE], [0, CORNICE]], -0.1, f.len + 0.1, 'white');
  const aw = F(SW, ASW), as = F(ASW, ASE), ae = F(ASE, ANE), an = F(ANE, SW);
  const w1: Hole = {t: aw.len - 2.95, w: 0.85, y0: 0.4, y1: 1.75}; aw.wall(rect(0, aw.len, 0, CORNICE), [w1], 'brick', 0, 0.2); cased(aw, w1, 3, 4); cornice(aw); anchor(aw, aw.len - 1.7, 7.7, 0.5); anchor(aw, aw.len - 4.2, 5.0); aw.band(0, aw.len - 3.7, 0, 0.35, 0.05, 'greyBrick');
  const sh: [Hole, number, number][] = [[{t: 3.85, w: 1.35, y0: 6.05, y1: 7.95}, 4, 4], [{t: 2.5, w: 1.3, y0: 2.95, y1: 4.95}, 4, 4], [{t: 5.35, w: 1.25, y0: 2.95, y1: 4.95}, 3, 4], [{t: 1.15, w: 0.4, y0: 6.9, y1: 7.4}, 1, 2]];
  as.wall(rect(0, as.len, 0, CORNICE), sh.map(q => q[0]), 'brick', 0, 0.2); for (const [q, c, r] of sh) cased(as, q, c, r); cornice(as); for (const [t, y] of [[1.2, 5.4], [6.6, 5.4], [3.85, 5.4]]) anchor(as, t, y, 0.6);
  const eh: [Hole, number, number][] = [[{t: 2.35, w: 1.3, y0: 5.85, y1: 7.65}, 3, 4], [{t: 5.3, w: 0.95, y0: 5.85, y1: 7.4}, 4, 4], [{t: 5.5, w: 0.75, y0: 2.75, y1: 3.75}, 3, 3]], out: Hole = {t: 2.6, w: 1.15, y0: 1.75, y1: 4.3};
  ae.wall(rect(0, ae.len, 0, CORNICE), [...eh.map(q => q[0]), out], 'brick', 0, 0.2); for (const [q, c, r] of eh) cased(ae, q, c, r); cornice(ae); ae.glaze(out, {frame: 'white', lights: 2, transoms: [3.7], depth: 0.2, bar: 0.1}); ae.surround(out, 'white', 0.13, 0.06); anchor(ae, 1.0, 5.1); anchor(ae, 4.0, 5.1);
  an.face(rect(0, an.len, 0, CORNICE), [], 0, 'brick');
  flat([ASW, ASE, ANE, SW], CORNICE - 0.02, 'slate');
  { const g = (q: P2, u: number, v: number): P2 => [q[0] + u, q[1] + v], e = [g(ASW, -0.18, 0.14), g(ASE, 0.1, 0.22), g(ANE, 0.18, 0), g(SW, -0.1, -0.1)].map(q => p3(q, CORNICE)), r1 = p3([-2.4, 0.4], 10.6), r2 = p3([1.0, 1.0], 10.6);
    roof(b, [e[0], e[1], r2, r1], 'slate'); roof(b, [e[1], e[2], r2], 'slate'); roof(b, [e[2], e[3], r1, r2], 'slate'); roof(b, [e[3], e[0], r1], 'slate'); }
  // red rainwater pipe in the corner of annex and tower
  aw.box(0.12, 0.42, 7.95, 8.3, 0, 0.3, 'red'); aw.box(0.2, 0.32, 0.05, 7.95, 0.02, 0.14, 'red');

  // --- café terrace over the canal ---------------------------------------------------------------------------------------------------------------
  const FL = 1.75, LOW = 0.45, T1: P2 = [3.99, 5.96], T2: P2 = [6.89, -1.8], T3: P2 = [5.6, -3.3];
  const rail = (f: Front, t0: number, t1: number, y: number) => {
    f.box(t0, t1, y + 0.08, y + 0.16, -0.1, -0.02, 'pink'); f.box(t0, t1, y + 0.92, y + 1.02, -0.13, 0.01, 'pink');
    const k = Math.round((t1 - t0) / 0.2); for (let i = 0; i <= k; i++) { const t = t0 + (t1 - t0) * i / k, w = i % 8 ? 0.035 : 0.06; f.box(Math.max(t0, t - w), Math.min(t1, t + w), y, y + 0.92, -0.09, -0.03, 'pink'); }
  };
  const te = F(T1, T2), tn = F(T2, T3), ts = F(ASE, T1), hs: Hole[] = [1.9, 4.15, 6.4].map(t => ({t, w: 1.05, y0: 0.3, y1: 1.3}));
  te.wall(rect(0, te.len, 0, FL), hs, 'ochre', 0, 0.16); for (const q of hs) { pane(te, q, 3, 3, 0.16); te.surround(q, 'white', 0.09, 0.05); }
  tn.face(rect(0, tn.len, 0, FL), [], 0, 'ochre'); ts.face(rect(0, ts.len, 0, FL), [], 0, 'ochre');
  flat([ASE, T1, T2, T3, ANE], FL, SAND);
  for (const f of [te, tn, ts]) f.box(0, f.len, FL - 0.18, FL - 0.02, 0, 0.08, 'pink');
  rail(te, 0, te.len, FL); rail(tn, 0, tn.len, FL); rail(ts, 1.2, ts.len, FL);
  te.box(1.6, 5.3, FL + 0.2, FL + 0.88, 0.0, 0.07, 'bronze'); strokeLetters(te, 'PANCAKES & MORE', 3.45, FL + 0.55, 0.12, 0.3, 'pink', 3.2);
  // lower deck, its boarded street wall with the glazed show case, steps up to the terrace
  const D1: P2 = [-5.69, 1.77], D2: P2 = [-6.08, 4.68], D3: P2 = [-6.55, 8.24], D4: P2 = [0.9, 11.82], D5: P2 = [3.38, 5.7];
  flat([ASW, D1, D2, D3, D4, D5, ASE], LOW, SAND);
  const ds = F(D3, D4), de = F(D4, D5); for (const f of [ds, de]) { f.face(rect(0, f.len, 0, LOW), [], 0, 'ochre'); f.box(0, f.len, LOW - 0.14, LOW - 0.02, 0, 0.06, 'pink'); rail(f, 0, f.len, LOW); }
  const street = F(D1, D3), sl = street.len, HH = 2.4;
  street.face(rect(0, sl, 0, HH), [], 0, 'ochre'); for (let i = 1; i < 9; i++) street.box(0, sl, i * 0.27, i * 0.27 + 0.03, 0, 0.05, SAND);
  street.box(-0.05, sl + 0.05, HH, HH + 0.1, -0.25, 0.1, 'pink'); { const f = F([D3[0] + 0.2, D3[1] + 0.03], [D1[0] + 0.2, D1[1] + 0.03]); f.face(rect(0, f.len, LOW, HH), [], 0, 'ochre'); f.face(rect(0, f.len, HH, HH + 0.1), [], 0.05, 'pink'); }
  { const f = F(D3, [D3[0] + 0.2, D3[1] + 0.03]); f.face(rect(0, f.len, 0, HH), [], 0, 'ochre'); }
  street.box(1.4, 5.6, 0.85, 2.05, 0, 0.12, 'white'); for (let i = 0; i < 4; i++) street.box(1.5 + i * 1.02, 2.44 + i * 1.02, 0.95, 1.95, 0.12, 0.17, 'glass');
  for (let i = 0; i < 6; i++) ts.box(-0.2 + i * 0.22, 1.12, LOW + i * 0.217, LOW + (i + 1) * 0.217, 0, 0.95, SAND);
}
