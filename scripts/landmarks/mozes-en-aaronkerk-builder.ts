/**
 * Mozes en Aäronkerk, Waterlooplein 205 (T.F. Suys, 1837-1841; BAG 0363100012253765).
 *
 * A brown brick hall behind a cream stucco front: two tower blocks with open two-stage belfries, and between them a grey stone Ionic
 * portico with a pediment. At the back (Jodenbreestraat) four stucco pilasters carry a second pediment between two lower brick corners.
 * Plan and heights: BAG outline and 3DBAG LoD2.2 (eaves 21.2 m, ridge 27.8 m, tower caps 36.5 m above Waterlooplein).
 * Fronts read and measured from Gemeente Amsterdam panoramas (CC BY 4.0): b_20250130_0915_Track35_Sphere_00001/_00138 and
 * recording_2025-06-19_03-28-47_04217/_04356 (front), recording_2025-06-19_06-21-49_00327/_00886, b_20241218_1119_Track04_Sphere_00007
 * and TMX7316010203-001181_pano_0000_005485 (south-east side), TMX7316010203-002932_pano_0012_000002,
 * b_20250130_1255_Track01_Sphere_00083 and recording_2025-06-17_08-04-10_03538 (back). The north-west side stands on a closed alley and
 * is inferred from the south-east side.
 *
 * Plan axes: x along the church from front (-) to back (+), 56 degrees counter-clockwise from east; z to the right of it.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, roof, round, type Col, type Hole, type P2} from './masonry-front-kit';

type V3 = [number, number, number];
type Box = [x0: number, x1: number, z0: number, z1: number];
const TH = 56 * Math.PI / 180, C = Math.cos(TH), S = Math.sin(TH);
const XF = -15.95, XP = -17, XR = -13.3, XH = 22.2, XB = 27.1; // tower-block face, portico face, portico wall, hall back, back front
const ZA = -12.7, ZB = 10.05, PA = -7.9, PB = 5.4, ZM = (PA + PB) / 2; // hall sides, tower blocks' inner sides, portico centre
const EAVE = 21.2, RIDGE = 27.8, ORDER = 12.95, CORNICE = 16.1, TOWER = 20.8;
const BA = -7.8, BB = 5.15, BM = (BA + BB) / 2; // back front

export function buildMozesEnAaronkerk(_w: number, _d: number, b: BuildingTools) {
  const P = (x: number, z: number): P2 => [x * C + z * S, -x * S + z * C];
  const P3 = (x: number, y: number, z: number): V3 => { const p = P(x, z); return [p[0], y, p[1]]; };
  const F = (x0: number, z0: number, x1: number, z1: number) => new Front(b, P(x0, z0), P(x1, z1));
  const deck = (pts: V3[], c: Col) => roof(b, pts.map(p => P3(...p)), c);
  /** The four outside faces of a plan box: front, right (south-east), back, left; t runs from the viewer's left. */
  const sides = ([x0, x1, z0, z1]: Box) => [F(x0, z0, x0, z1), F(x0, z1, x1, z1), F(x1, z1, x1, z0), F(x1, z0, x0, z0)];
  const block = (r: Box, y0: number, y1: number, c: Col, top: Col | null = c) => {
    for (const f of sides(r)) f.face(rect(0, f.len, y0, y1), [], 0, c);
    if (top) deck([[r[0], y1, r[2]], [r[1], y1, r[2]], [r[1], y1, r[3]], [r[0], y1, r[3]]], top);
  };
  /** A moulding run round a plan box with mitred corners: [out, y] from bottom to top. */
  const mould = (r: Box, prof: P2[], c: Col, skip: number[] = []) => {
    const [f] = sides(r), wx = r[1] - r[0], wz = r[3] - r[2];
    const g = (side: number, o: number) => (skip.includes(side) ? 0 : o), at = (o: number): P2[] => [[-g(3, o), g(0, o)], [wz + g(1, o), g(0, o)], [wz + g(1, o), -wx - g(2, o)], [-g(3, o), -wx - g(2, o)]]; // corners as (t, o) of the front face
    for (let i = 1; i < prof.length; i++) {
      const [p, q] = [prof[i - 1], prof[i]], a = at(p[0]), d = at(q[0]);
      for (let k = 0; k < 4; k++) { if (skip.includes(k)) continue; const m = (k + 1) % 4; f.quad([a[k][0], p[1], a[k][1]], [a[m][0], p[1], a[m][1]], [d[m][0], q[1], d[m][1]], [d[k][0], q[1], d[k][1]], c); }
    }
  };
  /** Turned work standing at (t, o): [radius, y] from bottom to top. */
  const turned = (f: Front, t: number, o: number, prof: P2[], c: Col, seg = 12) => f.put(new T.LatheGeometry(prof.map(p => new T.Vector2(...p)), seg).translate(t, 0, o), c);
  const ball = (f: Front, t: number, y: number, o: number, r: V3, c: Col, turn = 0, seg = 8) => f.put(new T.SphereGeometry(1, seg, seg < 7 ? 4 : 6).scale(...r).rotateZ(turn).translate(t, y, o), c);
  const limb = (f: Front, a: V3, d: V3, r0: number, r1: number, c: Col) => {
    const u = new T.Vector3(...a), v = new T.Vector3(...d), dir = v.clone().sub(u), g = new T.CylinderGeometry(r1, r0, dir.length(), 7);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize())); f.put(g.translate(...u.add(v).multiplyScalar(0.5).toArray() as V3), c);
  };
  /** A scroll of an Ionic capital, seen end-on from the street. */
  const scroll = (f: Front, t: number, y: number, r: number, o0: number, o1: number, c: Col) => {
    f.put(new T.CylinderGeometry(r, r, o1 - o0, 12, 1, true).rotateX(Math.PI / 2).translate(t, y, (o0 + o1) / 2), c);
    f.put(new T.TorusGeometry(r * 0.8, r * 0.2, 3, 12).translate(t, y, o1), c); f.disc(t, y, r * 0.8, o1 - 0.02, c, 10); f.disc(t, y, r * 0.32, o1 + 0.03, c, 6);
  };
  /** A robed figure, `h` high; `arm` stretches the left hand out sideways. */
  const statue = (f: Front, t: number, o: number, y: number, h: number, arm: boolean, c: Col = 'copper') => {
    const k = h / 3.4, q = (u: number, v: number, w: number): V3 => [t + u * k, y + v * k, o + w * k];
    const robe = new T.LatheGeometry(([[0.62, 0], [0.56, 0.5], [0.46, 1.3], [0.48, 1.9], [0.55, 2.35], [0.42, 2.68], [0.15, 2.82]] as P2[]).map(p => new T.Vector2(...p)), 14), pos = robe.getAttribute('position');
    for (let i = 0; i < pos.count; i++) { const a = Math.atan2(pos.getZ(i), pos.getX(i)), v = pos.getY(i), g = v < 2 ? 1 + 0.1 * Math.cos(a * 7) : 1; pos.setXYZ(i, pos.getX(i) * g, v, pos.getZ(i) * g * 0.72); }
    robe.computeVertexNormals(); f.put(robe.scale(k, k, k).translate(t, y, o), c);
    ball(f, ...q(0, 3.08, 0.06), [0.23 * k, 0.3 * k, 0.25 * k], c); ball(f, ...q(0, 3.05, -0.08), [0.27 * k, 0.36 * k, 0.22 * k], c);
    limb(f, q(0.42, 2.42, 0.05), q(0.5, 1.75, 0.3), 0.2 * k, 0.15 * k, c); limb(f, q(0.5, 1.75, 0.3), q(0.05, 1.95, 0.5), 0.16 * k, 0.09 * k, c);
    if (arm) { limb(f, q(-0.38, 2.45, 0.05), q(-0.85, 2.25, 0.3), 0.21 * k, 0.17 * k, c); limb(f, q(-0.85, 2.25, 0.3), q(-1.45, 2.4, 0.5), 0.17 * k, 0.07 * k, c); }
    else { limb(f, q(-0.42, 2.42, 0.05), q(-0.5, 1.75, 0.3), 0.2 * k, 0.15 * k, c); limb(f, q(-0.5, 1.75, 0.3), q(-0.1, 1.55, 0.5), 0.16 * k, 0.09 * k, c); }
    ball(f, ...q(0.04, 1.55, 0.2), [0.34 * k, 0.95 * k, 0.3 * k], c, 0.35); ball(f, ...q(0.12, 1.5, -0.16), [0.62 * k, 1.2 * k, 0.3 * k], c); // the mantle, slung across and hanging behind
  };
  const baluster = (f: Front, t: number, o: number, y0: number, h: number, c: Col) => turned(f, t, o, [[0.09, y0], [0.05, y0 + h * 0.15], [0.11, y0 + h * 0.4], [0.05, y0 + h * 0.75], [0.09, y0 + h]], c, 4);
  /** Balustrade between t0 and t1: plinth, turned balusters, rail. */
  const balusters = (f: Front, t0: number, t1: number, o: number, y0: number, y1: number, pitch: number, c: Col) => {
    f.box(t0, t1, y0, y0 + 0.14, o - 0.15, o + 0.15, c); f.box(t0, t1, y1 - 0.16, y1, o - 0.17, o + 0.17, c); f.quad([t1, y0, o - 0.15], [t0, y0, o - 0.15], [t0, y0 + 0.14, o - 0.15], [t1, y0 + 0.14, o - 0.15], c);
    const n = Math.round((t1 - t0) / pitch); for (let i = 0; i < n; i++) baluster(f, t0 + (i + 0.5) * (t1 - t0) / n, o, y0 + 0.14, y1 - y0 - 0.3, c);
  };
  /** Main entablature round a box: architrave, frieze, bed and corona, with a lead top. */
  const entablature = (r: Box, y: number, k: number, wall: Col, c: Col, d = 0) => {
    const p = (l: P2[]): P2[] => l.map(([o, v]) => [d + o * k, y + v * k]);
    mould(r, p([[-0.3, 0], [0, 0], [0, 0.55], [0.07, 0.55], [0.07, 1.05], [0.2, 1.15], [0.2, 1.28], [0, 1.3]]), wall);
    mould(r, p([[0, 1.3], [0, 1.98], [0.1, 2.02], [0.1, 2.3], [0.22, 2.36], [0.75, 2.38], [0.75, 2.64], [0.8, 2.66], [0.95, 2.9], [0.95, 3.02]]), c);
    mould(r, p([[0.95, 3.02], [0.99, 3.02], [0.99, 3.08], [-0.8, 3.16]]), 'bronze');
  };
  /** A pediment: sunk field, dentilled raking cornice; `o` is the field's plane, `out` the cornice's reach. */
  const pediment = (f: Front, m: number, half: number, y0: number, y1: number, o: number, out: number, c: Col, field: Col, back: number) => {
    const sl = (y1 - y0) / half, th = 0.62;
    f.face([[m - half, y0], [m + half, y0], [m, y1]], [], o, field);
    for (const s of [-1, 1]) {
      const strip = (lo: number, hi: number, o0: number, o1: number, col: Col, h0 = half) => { const r: P2[] = [[m, y1 - lo], [m + s * (h0 - lo / sl * (h0 === half ? 1 : 0)), h0 === half ? y0 : y1 - lo - h0 * sl], [m + s * (h0 - hi / sl * (h0 === half ? 1 : 0)), h0 === half ? y0 : y1 - hi - h0 * sl], [m, y1 - hi]]; f.slab(s > 0 ? r.reverse() : r, o0, o1, col); };
      strip(0, th * 0.55, o, o + out, c); strip(0, th * 0.25, o + out, o + out + 0.1, c); strip(th * 0.55, th, o, o + out * 0.32, c); strip(th * 1.25, th * 1.5, o, o + 0.1, c);
      const n = Math.floor(half / 0.42);
      for (let i = 0; i < n - 2; i++) { const t = s * (0.25 + i * 0.42), y = y1 - Math.abs(t) * sl - th; f.box(m + t - 0.12, m + t + 0.12, y - 0.24, y + 0.03, o, o + 0.24, c); }
      const e = f.at(m + s * half, o + out + 0.12), g = f.at(m, o + out + 0.12), h = f.at(m, back), i = f.at(m + s * half, back);
      roof(b, [[g[0], y1 + 0.1, g[1]], [e[0], y0 + 0.1, e[1]], [i[0], y0 + 0.1, i[1]], [h[0], y1 + 0.1, h[1]]], 'bronze');
      f.quad(...(s > 0 ? [[m, y1 - 0.01, o + out + 0.12], [m + half, y0 - 0.01, o + out + 0.12], [m + half, y0 + 0.1, o + out + 0.12], [m, y1 + 0.1, o + out + 0.12]] : [[m - half, y0 - 0.01, o + out + 0.12], [m, y1 - 0.01, o + out + 0.12], [m, y1 + 0.1, o + out + 0.12], [m - half, y0 + 0.1, o + out + 0.12]]) as [V3, V3, V3, V3], 'bronze');
    }
  };
  /** Pier caps and a moulded arch round a hole, the piers standing `out` proud. */
  const archivolt = (f: Front, h: Hole, w: number, out: number, c: Col, o = 0) => {
    const sp = h.y1 - (h.rise ?? 0); f.surround(h, c, w, out, o); f.hood(h, c, w * 0.3, out + 0.07, w * 0.72, o);
    for (const s of [-1, 1]) { const t = h.t + s * (h.w / 2 + w / 2); f.box(t - w / 2 - 0.08, t + w / 2 + 0.08, sp - 0.18, sp, o, o + out + 0.1, c); f.box(t - w / 2 - 0.04, t + w / 2 + 0.04, sp - 0.3, sp - 0.18, o, o + out + 0.05, c); }
  };

  // === Hall ================================================================================================================================
  const flank = (f: Front, at: (x: number) => number, seen: boolean) => {
    const L = f.len, wins = [-4.75, 5.95, 16.6].map(x => round(at(x), 4.0, 7.5, 16.3)), door: Hole = {t: at(5.75), w: 2.1, y0: 0.05, y1: 3.25}, WASH = 3.4;
    f.wall(rect(0, L, WASH, EAVE - 0.62), wins, 'brick', 0, 0.42); f.wall(rect(0, L, 0, WASH), seen ? [door] : [], 'greyBrick', 0, 0.45);
    for (const h of wins) {
      const z = -0.42, r = h.w / 2, sp = h.y1 - r, bar = (t0: number, t1: number, y0: number, y1: number, w: number) => f.face(rect(t0, t1, y0, y1), [], z + w, 'frame');
      f.face(outline(h, 0, 16), [], z, 'glass'); f.hood(h, 'red', 0.34, 0.05);
      const inner: Hole = {t: h.t, w: h.w - 0.24, y0: h.y0 + 0.12, y1: h.y1 - 0.12, rise: r - 0.12}; f.slab(outline(h, 0, 16), z, z + 0.14, 'frame', [outline(inner, 0, 16)]);
      for (const k of [-1, 0, 1]) f.box(h.t + k - 0.06, h.t + k + 0.06, h.y0, sp, z, z + 0.12, 'frame');
      for (const k of [-1.5, -0.5, 0.5, 1.5]) bar(h.t + k - 0.03, h.t + k + 0.03, h.y0, sp, 0.05);
      for (let i = 1; i < 9; i++) { const y = h.y0 + i * (sp - h.y0) / 9; bar(h.t - r, h.t + r, y - 0.035, y + 0.035, 0.055); }
      f.box(h.t - r + 0.1, h.t + r - 0.1, sp - 0.07, sp + 0.07, z, z + 0.13, 'frame');
      f.hood({t: h.t, w: 2, y0: sp, y1: sp + 1, rise: 1}, 'frame', 0.11, 0.11, 0, z); f.hood({t: h.t, w: 3, y0: sp, y1: sp + 1.5, rise: 1.5}, 'frame', 0.04, 0.05, 0, z);
      for (let i = 1; i < 8; i++) { const a = Math.PI * i / 8, w = i === 4 ? 0.06 : 0.025, c = Math.cos(a), s = Math.sin(a), q = (d: number, k: number): P2 => [h.t + d * c - k * s, sp + d * s + k * c]; f.face([q(i === 4 ? 0 : 1, -w), q(r - 0.05, -w), q(r - 0.05, w), q(i === 4 ? 0 : 1, w)], [], z + 0.09, 'frame'); }
      f.run([[0, h.y0 - 0.5], [0.12, h.y0 - 0.5], [0.16, h.y0 - 0.08], [0.02, h.y0 + 0.02], [-0.42, h.y0 + 0.06], [-0.42, h.y0 - 0.5]], h.t - r - 0.15, h.t + r + 0.15, 'white');
    }
    const strip = (x0: number, x1: number, out: number) => { const [a, d] = [at(x0), at(x1)].sort((p, q) => p - q); f.box(a, d, WASH, EAVE - 0.5, 0, out, 'brick'); f.box(a, d, 0, WASH, 0, out, 'greyBrick'); };
    strip(-0.2, 1.05, 0.14); strip(10.45, 11.65, 0.14); strip(21.3, XH, 0.14);
    for (const [x, c] of [[1.25, 'green'], [11.85, 'green'], [21.05, 'ochre'], [-9.7, 'ochre']] as [number, Col][]) { f.column(at(x), 0.13, 0.1, EAVE - 0.6, 0.085, c, 7); for (let y = 2; y < 20; y += 3.4) f.box(at(x) - 0.13, at(x) + 0.13, y, y + 0.1, 0, 0.24, c); f.box(at(x) - 0.18, at(x) + 0.18, EAVE - 0.95, EAVE - 0.6, 0, 0.32, c); }
    // consoles under the gutter, with the wall anchors below them
    for (let x = -8.6; x < 21.5; x += 2.72) { const t = at(x); f.box(t - 0.32, t + 0.32, EAVE - 0.86, EAVE - 0.5, 0, 0.46, 'white'); f.box(t - 0.035, t + 0.035, EAVE - 1.65, EAVE - 0.95, 0, 0.06, 'dark'); }
    if (!seen) return;
    f.surround(door, 'ochre', 0.1, 0.05); f.face(rect(door.t - 1.05, door.t + 1.05, 0.05, 3.25), [], -0.45, 'green'); f.box(door.t - 0.75, door.t + 0.75, 0.05, 3.1, -0.45, -0.38, 'green');
    for (const s of [-1, 1]) for (const [y0, y1] of [[0.35, 1.2], [1.45, 2.85]]) f.box(door.t + s * 0.36 - 0.24, door.t + s * 0.36 + 0.24, y0, y1, -0.38, -0.33, 'green'); f.box(door.t - 0.02, door.t + 0.02, 0.05, 3.1, -0.38, -0.31, 'green');
    const n = at(16.1); f.box(n - 0.55, n + 0.55, 1.7, 3.3, 0, 0.12, 'green'); f.box(n - 0.45, n + 0.45, 1.8, 3.2, 0.12, 0.17, 'gold'); f.box(n - 0.36, n + 0.36, 1.92, 3.08, 0.17, 0.22, 'green'); f.box(n - 0.62, n + 0.62, 1.55, 1.7, 0, 0.2, 'concrete'); // notice case
    for (let i = 0; i < 6; i++) f.box(at(12.7 + i * 1.5) - 0.2, at(12.7 + i * 1.5) + 0.2, 6.35, 6.52, 0, 0.05, 'concrete');
  };
  const X0 = -10.1;
  flank(F(X0, ZB, XH, ZB), x => x - X0, true); flank(F(XH, ZA, X0, ZA), x => XH - x, false);
  F(XH, ZB, XH, ZA).face(rect(0, ZB - ZA, 14, EAVE), [], 0, 'brick'); F(X0, ZA, X0, ZB).face(rect(0, ZB - ZA, 15.8, EAVE + 0.06), [], 0, 'brick');
  const GUTTER: P2[] = [[0, EAVE - 0.62], [0.2, EAVE - 0.6], [0.22, EAVE - 0.5], [0.55, EAVE - 0.48], [0.55, EAVE - 0.2], [0.7, EAVE - 0.02], [0.7, EAVE + 0.06]];
  mould([X0, XH, ZA, ZB], GUTTER, 'white', [0]);
  { const g = F(X0, ZA, X0, ZB), end = (t: number, s: number): P2[] => { const r = [...GUTTER, [0, EAVE + 0.06] as P2].map(([o, v]) => [t + s * o, v] as P2); return s > 0 ? r : r.reverse(); }; g.face(end(g.len, 1), [], 0, 'white'); g.face(end(0, -1), [], 0, 'white'); }
  const e = 0.7, zc = (ZA + ZB) / 2, y = EAVE + 0.06, r0 = X0 + 11.3, r1 = XH - 11.4;
  deck([[X0, y, ZB + e], [XH + e, y, ZB + e], [r1, RIDGE, zc], [r0, RIDGE, zc]], 'slate'); deck([[X0, y, ZA - e], [XH + e, y, ZA - e], [r1, RIDGE, zc], [r0, RIDGE, zc]], 'slate');
  deck([[X0, y, ZA - e], [X0, y, ZB + e], [r0, RIDGE, zc]], 'slate'); deck([[XH + e, y, ZA - e], [XH + e, y, ZB + e], [r1, RIDGE, zc]], 'slate');
  F(r0, zc + 0.12, r1, zc + 0.12).box(0, r1 - r0, RIDGE - 0.12, RIDGE + 0.12, -0.24, 0, 'bronze');

  // === Tower blocks: stucco with corner pilasters, sunk panels and a blind arch =================================================================
  const blockFront = (z0: number, z1: number, outer: 1 | -1) => {
    const f = F(XF, z0, XF, z1), L = f.len, m = L / 2 - outer * 0.1, niche = round(m, 1.9, 7.85, 12.05), panel: Hole = {t: m, w: 2.35, y0: 2.75, y1: 6.75};
    f.wall(rect(0, L, 0, ORDER), [niche, panel], 'stone', 0, 0.16); f.blind(niche, 'copper', 0.16); f.blind(panel, 'stone', 0.16); archivolt(f, niche, 0.36, 0.08, 'stone');
    if (outer > 0) { f.box(m - 0.24, m + 0.24, 3.3, 4.0, -0.16, -0.1, 'dark'); f.disc(m, 4.0, 0.24, -0.1, 'dark', 12); }
    const s = outer > 0 ? F(XF, z1, X0, z1) : F(X0, z0, XF, z0), at = (x: number) => (outer > 0 ? x - XF : X0 - x), tall: Hole = {t: at(-12.75), w: 3.0, y0: 2.75, y1: 12.2};
    s.wall(rect(0, s.len, 0, ORDER), [tall], 'stone', 0, 0.14); s.blind(tall, 'stone', 0.14);
    const inner = outer > 0 ? F(XR, z0, XF, z0) : F(XF, z1, XR, z1); inner.face(rect(0, inner.len, 0, ORDER + 0.7), [], 0, 'pink'); inner.band(0, inner.len, 7.05, 7.4, 0.08, 'pink'); inner.band(0, inner.len, 11.2, 11.4, 0.07, 'pink');
    // string course between the pilasters
    f.run([[0, 7.0], [0.08, 7.02], [0.08, 7.2], [0.2, 7.3], [0.2, 7.42], [0, 7.5]], 0.4, L - 0.4, 'stone');
    // pilasters: corner one wraps both faces, the inner one stands half behind the outer column; a pier closes the side at the hall
    const pil = (r: Box, cap: 'both' | 'front' | null) => {
      block(r, 1.7, ORDER, 'stone', null);
      mould(r, [[0.05, 1.7], [0.2, 1.72], [0.24, 1.86], [0.2, 2.0], [0.1, 2.05], [0.1, 2.16], [0.16, 2.24], [0.1, 2.34], [0, 2.42]], 'stone');
      if (!cap) return;
      mould(r, [[0, 12.0], [0.05, 12.03], [0.05, 12.1], [0, 12.13]], 'stone'); mould(r, [[0, 12.55], [0.14, 12.68], [0.24, 12.7], [0.24, 12.95]], 'stone');
      const p = F(r[0], r[2], r[0], r[3]); for (const k of [-0.05, p.len + 0.05]) scroll(p, k, 12.45, 0.27, -0.25, 0.12, 'stone');
      if (cap === 'both') { const q = outer > 0 ? F(r[0], r[3], r[1], r[3]) : F(r[1], r[2], r[0], r[2]); for (const k of [-0.05, q.len + 0.05]) scroll(q, k, 12.45, 0.27, -0.2, 0.12, 'stone'); }
    };
    const zo = outer > 0 ? z1 : z0, zi = outer > 0 ? z0 : z1, sort = (a: number, d: number): [number, number] => (a < d ? [a, d] : [d, a]);
    pil([XF - 0.25, XF + 0.85, ...sort(zo + outer * 0.25, zo - outer * 0.7)], 'both'); pil([XF - 0.25, XF + 0.3, ...sort(zi + outer * 0.05, zi + outer * 0.85)], 'front'); pil([X0 - 1.0, X0 + 0.1, ...sort(zo - outer * 0.4, zo + outer * 0.12)], null);
    const base: Box = [XF, X0, z0, z1];
    mould(base, [[0.42, 0], [0.42, 1.55], [0.32, 1.7], [0, 1.7]], 'ochre');
    entablature(base, ORDER, 1, 'stone', 'stone', 0.27);
    const dent = (g: Front) => g.dentils(-0.35, g.len + 0.35, ORDER + 2.04, ORDER + 2.28, 0.34, 0.55, 0.52, 'stone', 0.3); dent(f); dent(s);
    // block above the cornice, wider than the wall below it on the portico side
    const up: Box = [-15.75, X0, ...sort(zo, zi - outer * 0.9)]; block(up, CORNICE - 0.1, TOWER, 'stone', 'bronze');
    mould(up, [[0.2, CORNICE - 0.1], [0.2, 17.0], [0.14, 17.08], [0, 17.12]], 'stone'); mould(up, [[0, 20.05], [0.1, 20.1], [0.1, 20.4], [0.24, 20.55], [0.24, 20.72], [-0.3, TOWER + 0.02]], 'stone');
    block([-16.7, -15.7, ...sort(zi + outer * 0.35, zi - outer * 0.9)], CORNICE - 0.1, 17.35, 'stone', 'bronze');
    belfry(-12.92, (up[2] + up[3]) / 2);
  };

  /** Open belfry of two stages: blue fields between cream pilasters, a round arch in each face, pediments, stepped lead cap. */
  const belfry = (x: number, z: number) => {
    const stage = (w: number, y0: number, y1: number, k: number, arch: Hole) => {
      const h = w / 2, r: Box = [x - h, x + h, z - h, z + h], TK = 0.55 * k, cap = y1 - 0.62 * k, wall = rect(0, w, y0, y1);
      const ring = outline(arch, 0, 12), n: Box = [x - h + TK, x + h - TK, z - h + TK, z + h - TK];
      mould(r, [[0.16 * k, y0], [0.16 * k, y0 + 0.75 * k], [0.06, y0 + 0.82 * k]], 'blue'); mould(r, [[0.06, y0 + 0.82 * k], [0.12, y0 + 0.84 * k], [0.12, y0 + 0.98 * k], [0, y0 + 1.02 * k]], 'stone');
      for (const f of sides(r)) {
        f.face(wall, [ring], 0, 'blue'); f.rim(ring, -TK, 0.0, 'stone', true); archivolt(f, arch, 0.26 * k, 0.09, 'stone');
        for (const s of [-1, 1]) for (const d of [h - 0.3 * k, h - 1.02 * k]) {
          const t = h + s * d, q = 0.23 * k; f.box(t - q, t + q, y0 + 1.0 * k, cap, 0, 0.13, 'stone'); f.box(t - q - 0.06, t + q + 0.06, y0 + 0.98 * k, y0 + 1.16 * k, 0, 0.2, 'stone');
          f.box(t - q - 0.03, t + q + 0.03, cap, cap + 0.12, 0, 0.18, 'stone'); f.box(t - q, t + q, cap + 0.12, cap + 0.36 * k, 0, 0.16, 'stone'); f.box(t - q - 0.09, t + q + 0.09, cap + 0.36 * k, y1, 0, 0.25, 'stone');
        }
        f.box(h - 0.72 * k, h + 0.72 * k, arch.y1 + 0.52 * k, y1 - 0.18 * k, 0, 0.09, 'stone'); // tablet over the arch
        balusters(f, arch.t - arch.w / 2, arch.t + arch.w / 2, -TK / 2, y0 + 0.82 * k, y0 + 1.75 * k, 0.33 * k, 'stone');
      }
      // inside: warm plaster, floor and ceiling
      for (const [a, c2, d, g] of [[n[0], n[3], n[0], n[2]], [n[1], n[3], n[0], n[3]], [n[1], n[2], n[1], n[3]], [n[0], n[2], n[1], n[2]]]) { const f = F(a, c2, d, g), i: Hole = {...arch, t: f.len / 2}; f.face(rect(0, f.len, y0 + 0.6, y1), [outline(i, 0, 12)], 0, 'canopyGlass'); }
      deck([[n[0], y0 + 0.7, n[2]], [n[1], y0 + 0.7, n[2]], [n[1], y0 + 0.7, n[3]], [n[0], y0 + 0.7, n[3]]], 'concrete');
      F(n[0], n[2], n[0], n[3]).quad([0, y1 - 0.05, 0], [n[3] - n[2], y1 - 0.05, 0], [n[3] - n[2], y1 - 0.05, n[0] - n[1]], [0, y1 - 0.05, n[0] - n[1]], 'canopyGlass');
      return r;
    };
    const crown = (r: Box, y0: number, k: number) => {
      mould(r, [[0.14, y0], [0.14, y0 + 0.3 * k], [0.2, y0 + 0.32 * k], [0.2, y0 + 0.62 * k], [0.3, y0 + 0.66 * k], [0.62 * k, y0 + 0.7 * k], [0.62 * k, y0 + 0.9 * k], [0.74 * k, y0 + 1.06 * k], [0.74 * k, y0 + 1.14 * k]], 'stone');
      mould(r, [[0.74 * k, y0 + 1.14 * k], [-0.6, y0 + 1.25 * k]], 'bronze');
      for (const f of sides(r)) f.dentils(-0.1, f.len + 0.1, y0 + 0.42 * k, y0 + 0.62 * k, 0.3 * k, 0.5, 0.14, 'stone', 0.2);
    };
    const W1 = 4.85, a1 = round(W1 / 2, 1.72, 21.6, 25.9), r = stage(W1, TOWER, 27.2, 1, a1); crown(r, 27.2, 1);
    // a low pediment over the middle of each face
    for (const f of sides(r)) {
      const m = f.len / 2, h = 2.45, y0 = 28.33, y1 = 29.35, D = 0.74, sl = (y1 - y0) / h;
      f.face([[m - h, y0 - 0.02], [m + h, y0 - 0.02], [m, y1]], [], D - 0.22, 'stone');
      for (const s of [-1, 1]) {
        const g: P2[] = [[m, y1], [m + s * h, y0], [m + s * (h - 0.2 / sl), y0], [m, y1 - 0.2]]; f.slab(s > 0 ? g.reverse() : g, D - 0.22, D + 0.02, 'stone');
        const u = f.at(m, D + 0.08), v = f.at(m + s * h, D + 0.08), q = f.at(m + s * h, -0.5), i = f.at(m, -0.5); roof(b, [[u[0], y1 + 0.05, u[1]], [v[0], y0 + 0.05, v[1]], [q[0], y0 + 0.05, q[1]], [i[0], y1 + 0.05, i[1]]], 'bronze');
      }
    }
    const W2 = 3.72, q: Box = [x - W2 / 2, x + W2 / 2, z - W2 / 2, z + W2 / 2]; mould(q, [[0.42, 28.3], [0.42, 29.0], [0, 29.2]], 'bronze');
    crown(stage(W2, 29.2, 34.35, 0.77, round(W2 / 2, 1.34, 29.85, 33.35)), 34.35, 0.77);
    const c = F(x, z, x, z + 1), sq: P2[] = [[0.42, 35.25], [0.42, 35.45], [0.05, 35.55], [0.05, 35.75], [-0.4, 35.85], [-0.4, 36.05], [-0.85, 36.2], [-0.85, 36.4], [-1.25, 36.65], [-1.45, 37.0], [-1.86, 37.05]];
    mould(q, sq, 'bronze'); turned(c, 0, 0, [[0.36, 36.95], [0.4, 37.1], [0.18, 37.25], [0.14, 37.4], [0.4, 37.62], [0.46, 37.85], [0.3, 38.08], [0.12, 38.2], [0.2, 38.32], [0, 38.5]], 'stone', 10);
    c.box(-0.05, 0.05, 38.4, 40.1, -0.05, 0.05, 'dark'); c.quad([0.05, 38.4, -0.05], [-0.05, 38.4, -0.05], [-0.05, 40.1, -0.05], [0.05, 40.1, -0.05], 'dark'); c.box(-0.5, 0.5, 39.35, 39.46, -0.05, 0.05, 'dark'); c.quad([0.5, 39.35, -0.05], [-0.5, 39.35, -0.05], [-0.5, 39.46, -0.05], [0.5, 39.46, -0.05], 'dark');
    for (const [t, yy] of [[-0.5, 39.4], [0.5, 39.4], [0, 40.12]]) ball(c, t, yy, 0, [0.09, 0.09, 0.09], 'gold', 0, 6);
  };
  blockFront(PB, ZB, 1); blockFront(ZA, PA, -1);

  // === Portico ================================================================================================================================
  const q0 = PA + 0.22, q1 = PB - 0.22, por: Box = [XP + 0.12, XR, q0, q1], f = F(XP, PA, XP, PB), W = f.len, M = W / 2, wallO = XP - XR;
  const cols = [0, 1, 2, 3].map(i => 0.93 + i * (W - 1.86) / 3), OC = -0.72;
  for (const t of cols) {
    const ped: Box = [XP - 0.1, XP + 1.55, PA + t - 0.82, PA + t + 0.82]; block(ped, 0, 1.7, 'ochre'); mould(ped, [[0.06, 0], [0.06, 0.4], [0, 0.45]], 'ochre');
    f.box(t - 0.78, t + 0.78, 1.7, 1.86, OC - 0.78, OC + 0.78, 'concrete');
    turned(f, t, OC, [[0.78, 1.86], [0.83, 1.95], [0.78, 2.06], [0.68, 2.09], [0.68, 2.16], [0.74, 2.22], [0.7, 2.3], [0.645, 2.36], [0.64, 5.2], [0.61, 8.2], [0.55, 12.15], [0.6, 12.18], [0.6, 12.26], [0.55, 12.28], [0.56, 12.42], [0.68, 12.66]], 'concrete', 18);
    for (const s of [-1, 1]) scroll(f, t + s * 0.68, 12.42, 0.3, OC - 0.66, OC + 0.66, 'concrete');
    f.box(t - 0.72, t + 0.72, 12.56, 12.74, OC - 0.62, OC + 0.62, 'concrete'); f.box(t - 0.76, t + 0.76, 12.74, ORDER, OC - 0.76, OC + 0.76, 'concrete');
  }
  entablature(por, ORDER, 1, 'concrete', 'concrete'); f.dentils(-0.1, W + 0.1, ORDER + 2.04, ORDER + 2.28, 0.34, 0.55, 0.24, 'concrete', -0.12);
  // coffered ceiling: beams from each column to the wall, a rosette in each field
  const CEIL = 13.5, dwn = (t0: number, t1: number, o0: number, o1: number, yy: number, c: Col) => f.quad([t0, yy, o0], [t1, yy, o0], [t1, yy, o1], [t0, yy, o1], c);
  dwn(0, W, wallO, 0, CEIL, 'pink'); f.box(0.2, W - 0.2, ORDER, CEIL, -1.5, -0.12, 'concrete'); f.quad([W - 0.2, ORDER, -1.5], [0.2, ORDER, -1.5], [0.2, CEIL, -1.5], [W - 0.2, CEIL, -1.5], 'concrete');
  for (const t of cols) f.box(t - 0.55, t + 0.55, ORDER, CEIL, wallO, -1.5, 'pink'); f.box(0, W, ORDER, CEIL, wallO, wallO + 0.35, 'pink');
  for (let i = 0; i < 3; i++) { const t = (cols[i] + cols[i + 1]) / 2, o = (wallO - 1.15) / 2; for (const [r, d, c] of [[0.95, 0.1, 'concrete'], [0.72, 0.18, 'pink'], [0.42, 0.26, 'concrete']] as [number, number, Col][]) f.put(new T.CylinderGeometry(r, r, d, 16).translate(t, CEIL - d / 2, o), c); }
  // wall behind the columns: a door in a stone case, the saint's niche over it, a sunk arch on either side
  const FL = 0.8, door: Hole = {t: M, w: 2.5, y0: FL, y1: 6.0}, niche = round(M, 1.55, 8.75, 11.5), blinds = [cols[0] + 1.92, cols[3] - 1.92].map(t => round(t, 1.95, 7.7, 11.9)), low = blinds.map(h => ({t: h.t, w: 2.1, y0: 2.9, y1: 6.7}) as Hole);
  f.wall(rect(0, W, 0, CEIL), [door, niche, ...blinds, ...low], 'pink', wallO, 0.3);
  for (const h of [...blinds, ...low, niche]) f.blind(h, 'pink', 0.3, wallO); for (const h of blinds) archivolt(f, h, 0.3, 0.07, 'pink', wallO); archivolt(f, niche, 0.26, 0.1, 'pink', wallO);
  for (const [t0, t1] of [[0, M - 2.1], [M + 2.1, W]]) f.box(t0, t1, 7.05, 7.4, wallO, wallO + 0.14, 'pink');
  f.surround(door, 'white', 0.5, 0.14, wallO); f.surround(door, 'white', 0.16, 0.2, wallO); f.box(M - 1.85, M + 1.85, 6.5, 6.85, wallO, wallO + 0.16, 'white'); f.box(M - 2.15, M + 2.15, 6.85, 7.0, wallO, wallO + 0.5, 'white'); f.box(M - 2.25, M + 2.25, 7.0, 7.16, wallO, wallO + 0.6, 'white');
  for (const s of [-1, 1]) f.box(M + s * 1.95 - 0.17, M + s * 1.95 + 0.17, 6.05, 6.85, wallO, wallO + 0.38, 'white');
  f.face(rect(M - 1.25, M + 1.25, FL, 6.0), [], wallO - 0.3, 'green'); f.box(M - 1.25, M + 1.25, 4.35, 4.55, wallO - 0.3, wallO - 0.12, 'green'); f.box(M - 0.04, M + 0.04, FL, 6.0, wallO - 0.3, wallO - 0.14, 'green');
  for (const s of [-1, 1]) for (const [y0, y1] of [[1.0, 1.95], [2.15, 3.1], [3.3, 4.2], [4.7, 5.8]]) { const t = M + s * 0.64; f.box(t - 0.46, t + 0.46, y0, y1, wallO - 0.3, wallO - 0.23, 'green'); f.box(t - 0.32, t + 0.32, y0 + 0.14, y1 - 0.14, wallO - 0.23, wallO - 0.17, 'green'); }
  f.box(M - 1.05, M + 1.05, 8.45, 8.75, wallO, wallO + 0.5, 'pink'); f.box(M - 0.8, M + 0.8, 8.1, 8.45, wallO, wallO + 0.32, 'pink'); f.box(M - 0.5, M + 0.5, 7.8, 8.1, wallO, wallO + 0.18, 'pink');
  statue(f, M, wallO + 0.12, 8.75, 2.15, false);
  // floor, steps and railings between the pedestals, two globe lamps
  f.box(0, W, 0, FL, wallO, -1.5, 'ochre');
  for (let i = 0; i < 3; i++) {
    const a = cols[i] + 0.82, d = cols[i + 1] - 0.82; for (let k = 0; k < 4; k++) f.box(a, d, k * 0.2, (k + 1) * 0.2, -1.5, -0.1 - k * 0.32, 'ochre');
    for (const yy of [1.0, 2.75, 3.0]) f.box(a, d, yy, yy + 0.06, -1.24, -1.18, 'green');
    const n = 11; for (let k = 0; k <= n; k++) { const t = a + 0.04 + k * (d - a - 0.08) / n; f.box(t - 0.025, t + 0.025, FL, 3.25, -1.23, -1.18, 'green'); } for (let k = 0; k < n; k++) { const t = a + 0.04 + (k + 0.5) * (d - a - 0.08) / n; f.put(new T.TorusGeometry(0.09, 0.025, 3, 6).translate(t, 2.9, -1.2), 'green'); }
  }
  for (const s of [-1, 1]) { const t = M + s * 3.0; f.box(Math.min(t, t + s * 0.9), Math.max(t, t + s * 0.9), 4.0, 4.07, wallO + 0.02, wallO + 0.5, 'dark'); ball(f, t, 4.38, wallO + 0.42, [0.27, 0.27, 0.27], 'white', 0, 10); f.box(t - 0.1, t + 0.1, 4.05, 4.15, wallO + 0.32, wallO + 0.52, 'dark'); }
  // inscription, as on the frieze
  { const ang = -(90 - 56) * Math.PI / 180, p = f.at(M, -0.05); b.sign('QUAE FUIT A SAECULIS SUB SIGNO MOYSIS ET AARON', p[0], 14.62, p[1], 0.04, 'dark', 11.2, ang); b.sign('STAT SALVATORI RENOVATA ILLUSTRIOR AEDES', p[0], 14.28, p[1], 0.04, 'dark', 9.6, ang); }
  // pediment with the coat of arms between palm branches
  pediment(f, M, 6.95, CORNICE - 0.05, 19.75, -0.12, 0.95, 'concrete', 'copper', wallO);
  {
    const o = -0.12, r: P2[] = [[-0.6, 1.25], [-0.62, 0.55], [-0.4, 0.05], [0, -0.25], [0.4, 0.05], [0.62, 0.55], [0.6, 1.25]], y0 = 16.95, sh = (k: number): P2[] => r.map(([t, v]) => [M + t * k, y0 + 0.5 + (v - 0.5) * k]);
    f.slab(sh(1), o, o + 0.2, 'copper'); f.slab(sh(0.72), o + 0.2, o + 0.27, 'copper'); f.box(M - 0.05, M + 0.05, y0 + 0.05, y0 + 0.98, o + 0.27, o + 0.34, 'copper'); f.box(M - 0.32, M + 0.32, y0 + 0.5, y0 + 0.6, o + 0.27, o + 0.34, 'copper');
    ball(f, M, y0 + 1.5, o + 0.1, [0.42, 0.22, 0.2], 'copper'); ball(f, M, y0 + 1.8, o + 0.1, [0.13, 0.13, 0.13], 'copper'); for (const s of [-1, 1]) { scroll(f, M + s * 0.72, y0 + 1.15, 0.2, o, o + 0.18, 'copper'); scroll(f, M + s * 0.6, y0 + 0.02, 0.15, o, o + 0.16, 'copper'); }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 9; i++) { const t = M + s * (0.55 + i * 0.36), yy = 16.72 + 0.1 * Math.sin(i * 0.9), h = 0.34 - i * 0.012; ball(f, t, yy + h * 0.55, o + 0.05, [0.09, h, 0.1], 'copper', -s * (0.85 + i * 0.03), 6); ball(f, t + s * 0.12, yy - 0.1, o + 0.05, [0.08, 0.24, 0.08], 'copper', -s * 1.95, 6); }
      for (let i = 0; i < 5; i++) ball(f, M + s * (0.95 + i * 0.24), 17.2 + i * 0.13, o + 0.05, [0.08, 0.32, 0.09], 'copper', -s * (0.3 + i * 0.12), 6);
    }
  }
  // attic between the towers: balustrade in three parts and Christ on his pedestal
  const at: Box = [-14.1, X0, PA + 0.7, PB - 0.7], af = F(at[0], at[2], at[0], at[3]), AL = af.len; block(at, CORNICE - 0.2, 20.0, 'stone', 'bronze');
  mould(at, [[0, 19.4], [0.1, 19.45], [0.1, 19.7], [0.25, 19.82], [0.25, 20.0], [-0.4, 20.05]], 'stone');
  for (const [t0, t1] of [[0.4, 2.65], [3.35, AL / 2 - 0.95], [AL / 2 + 0.95, AL - 3.35], [AL - 2.65, AL - 0.4]]) balusters(af, t0, t1, -0.3, 20.0, 21.1, 0.32, 'stone');
  for (const t of [0.2, 3.0, AL - 3.0, AL - 0.2]) { const w = t < 1 || t > AL - 1 ? 0.25 : 0.38; af.box(t - w, t + w, 20.0, 21.0, -0.52, -0.08, 'stone'); af.box(t - w - 0.05, t + w + 0.05, 21.0, 21.16, -0.57, -0.03, 'stone'); }
  { const z = PA + 0.7 + AL / 2, s: Box = [-14.35, -12.85, z - 0.85, z + 0.85]; block(s, 19.9, 21.55, 'stone'); mould(s, [[0.12, 19.9], [0.12, 20.3], [0, 20.4]], 'stone'); mould(s, [[0, 21.2], [0.14, 21.35], [0.14, 21.55], [0, 21.57]], 'stone'); statue(af, AL / 2, -0.5, 21.55, 3.45, true); }

  // === Back: two brick corners and the stucco front between them ==============================================================================
  const BC = 15.0, TOP: P2[] = [[0, BC - 1.35], [0.1, BC - 1.3], [0.1, BC - 0.95], [0.3, BC - 0.75], [0.62, BC - 0.7], [0.62, BC - 0.35], [0.85, BC - 0.1], [0.85, BC], [-0.1, BC + 0.06]];
  for (const s of [1, -1] as const) {
    const zo = s > 0 ? ZB : ZA, zi = s > 0 ? BB : BA, g = s > 0 ? F(XB, zo, XB, zi) : F(XB, zi, XB, zo), L = g.len, m = s > 0 ? zo - 7.5 : 10.35 + zi;
    const w1: Hole = {t: m, w: 1.4, y0: 6.6, y1: 9.3}, w2: Hole = {t: m, w: 1.4, y0: 10.4, y1: 12.4}, d: Hole = {t: m, w: 1.15, y0: 0.05, y1: 2.6};
    g.wall(rect(0, L, 0, BC), [w1, w2, d], 'brick', 0, 0.2);
    for (const [h, tr] of [[w1, [7.5, 8.4]], [w2, [11.4]]] as [Hole, number[]][]) { g.face(outline(h), [], -0.2, 'glass'); g.slab(outline(h), -0.2, -0.06, 'white', [rect(h.t - 0.6, h.t + 0.6, h.y0 + 0.1, h.y1 - 0.1)]); g.box(m - 0.045, m + 0.045, h.y0, h.y1, -0.2, -0.09, 'white'); for (const yy of tr) g.box(m - 0.6, m + 0.6, yy - 0.04, yy + 0.04, -0.2, -0.1, 'white'); g.box(m - 0.82, m + 0.82, h.y0 - 0.17, h.y0, 0, 0.14, 'concrete'); g.slab([[m - 0.75, h.y1], [m + 0.75, h.y1], [m + 0.92, h.y1 + 0.38], [m - 0.92, h.y1 + 0.38]], 0, 0.05, 'red'); }
    g.surround(d, 'ochre', 0.1, 0.05); g.face(outline(d), [], -0.2, 'green'); for (const [y0, y1] of [[0.3, 1.1], [1.3, 2.4]]) g.box(m - 0.4, m + 0.4, y0, y1, -0.2, -0.14, 'green');
    g.box(m - 0.42, m + 0.42, 3.5, 4.5, 0, 0.08, 'stone'); g.box(m - 0.34, m + 0.34, 3.58, 4.42, 0.08, 0.12, 'copper'); ball(g, m, 3.9, 0.14, [0.12, 0.28, 0.1], 'copper', 0, 6); ball(g, m, 4.25, 0.14, [0.08, 0.09, 0.08], 'copper', 0, 6); ball(g, m - 0.14, 4.02, 0.14, [0.05, 0.2, 0.06], 'copper', 0.7, 6);
    const side = s > 0 ? F(XH, zo, XB, zo) : F(XB, zo, XH, zo); side.face(rect(0, side.len, 3.4, BC), [], 0, 'brick'); side.face(rect(0, side.len, 0, 3.4), [], 0, 'greyBrick');
    const r: Box = [XH, XB, Math.min(zo, zi), Math.max(zo, zi)], hide = [0, s > 0 ? 3 : 1]; mould(r, TOP, 'white', hide); mould(r, [[0, 6.15], [0.12, 6.17], [0.12, 6.52], [0, 6.58]], 'concrete', hide);
    const xe = XB + 0.45, ze = zo + s * 0.5; deck([[XH, BC + 0.02, ze], [xe, BC + 0.02, ze], [XH, 17.2, zi]], 'slate'); deck([[xe, BC + 0.02, ze], [xe, BC + 0.02, zi], [XH, 17.2, zi]], 'slate');
  }
  // the hall's back bay, carried up to the main eaves behind the pediment
  const bay: Box = [XH, XB - 0.35, BA, BB]; block(bay, 13.6, EAVE, 'brick', null); mould(bay, GUTTER, 'white', [0]); for (const [n, h] of sides(bay).entries()) if (n) for (let t = 0.9; t < h.len; t += 2.2) h.box(t - 0.3, t + 0.3, EAVE - 0.86, EAVE - 0.5, 0, 0.46, 'white');
  const x1 = XB + 0.35, xr = XB - 2.6, yr = 23.1, xi = 19.2; for (const z of [BA - e, BB + e]) deck([[x1, y, z], [XH - 0.3, y, z], [xi, yr, BM], [xr, yr, BM]], 'slate'); deck([[x1, y, BA - e], [x1, y, BB + e], [xr, yr, BM]], 'slate');
  const k = F(XB, BB, XB, BA), KL = k.len, km = KL / 2, n2 = round(km, 2.05, 8.6, 13.0), sunk: Hole = {t: km, w: 3.6, y0: 3.4, y1: 5.5};
  k.wall(rect(0, KL, 0, 14), [n2, sunk], 'brick', 0, 0.3); k.blind(sunk, 'brick', 0.3); k.blind(n2, 'stone', 0.3); archivolt(k, n2, 0.42, 0.1, 'stone');
  mould([XH, XB, BA, BB], [[0.55, 0], [0.55, 2.1], [0.45, 2.25], [0, 2.25]], 'ochre', [0]);
  for (const s of [-1, 1]) { const t = km + s * 1.75; k.box(t - 0.25, t + 0.25, 11.75, 11.97, 0, 0.18, 'stone'); }
  const pils = [0.9, 3.1, KL - 3.1, KL - 0.9];
  for (const t of pils) {
    k.box(t - 0.72, t + 0.72, 2.9, 13.4, 0, 0.35, 'stone'); for (const [w, y0, y1, o] of [[0.95, 2.25, 2.5, 0.58], [0.88, 2.5, 2.68, 0.52], [0.8, 2.68, 2.9, 0.44], [0.78, 13.0, 13.1, 0.41], [0.78, 13.35, 13.5, 0.42], [0.88, 13.5, 13.65, 0.5], [0.95, 13.65, 13.9, 0.56]]) k.box(t - w, t + w, y0, y1, 0, o, 'stone');
  }
  for (const [t0, t1] of [[1.62, 2.38], [3.82, KL - 3.82], [KL - 2.38, KL - 1.62]]) k.box(t0, t1, 6.15, 6.55, 0, 0.13, 'concrete');
  k.slab([[km - 0.45, 7.3], [km + 0.45, 7.3], [km + 1.0, 8.25], [km - 1.0, 8.25]], 0, 0.5, 'stone'); k.box(km - 1.15, km + 1.15, 8.25, 8.6, 0, 0.75, 'stone'); statue(k, km, 0.3, 8.6, 3.55, false);
  entablature([XB - 2, XB, BA, BB], 13.9, 0.93, 'stone', 'stone', 0.36); k.dentils(-0.3, KL + 0.3, 15.8, 16.02, 0.4, 0.55, 0.22, 'stone', 0.4);
  pediment(k, km, KL / 2 + 1.0, 16.75, 20.0, 0.3, 0.92, 'stone', 'stone', -0.4);
  k.put(new T.TorusGeometry(0.88, 0.13, 6, 20).translate(km, 18.1, 0.34), 'stone'); k.disc(km, 18.1, 0.86, 0.36, 'copper', 20);
}
