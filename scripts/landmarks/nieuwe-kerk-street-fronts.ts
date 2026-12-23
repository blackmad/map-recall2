/**
 * What stands round the foot of the Nieuwe Kerk, read from Gemeente Amsterdam panoramas (David 2026-12-22: "is this brick
 * wall really windowless?", "brick walls cutting off the arch windows", "this maybe shouldn't be here"). Until then the
 * space between the mapped church parts and the outline of the pand was one 13 m brick block, in front of the windows.
 *
 *   Dam front       pp TMX7316010203-002628_pano_0000_000359 (2022), b_20250108_1349_Track19_Sphere_00197 (2025), recording_2025-06-16_06-42-40_02408
 *   't Nieuwe Kafé  the same; Eggertstraat side TMX7316010203-001659_pano_0000_000322 (2020)
 *   Eggertstraat    shops between the chapels: ..._000326, _000331 (2020)
 *   Gravenstraat    the arched hall: ..._000288, _000290 (2020)
 * Heights are read off the photos from the camera's own position (camera 2.5 m up), good to about 0.4 m.
 */
import * as T from 'three';
import polygonClipping from 'polygon-clipping';
import type {BuildingTools} from './cultural-builders';
type Colour = Parameters<BuildingTools['add']>[1];
type P2 = [number, number];
const sandstone = 'sandstone' as Colour;

/** A wall from p to q with the outside on the side of `out`: u along it from the viewer's left, o metres in front. */
function wall(p: P2, q: P2, out: P2) {
  const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
  let n: P2 = [-(q[1] - p[1]) / len, (q[0] - p[0]) / len], s = p;
  if (n[0] * out[0] + n[1] * out[1] < 0) { n = [-n[0], -n[1]]; }
  const a = Math.atan2(n[0], n[1]), ux = Math.cos(a), uz = -Math.sin(a);
  if ((q[0] - p[0]) * ux + (q[1] - p[1]) * uz < 0) s = q;
  return {len, a, at: (u: number, o = 0): P2 => [s[0] + ux * u + n[0] * o, s[1] + uz * u + n[1] * o]};
}
type Wall = ReturnType<typeof wall>;

/** Draws them and returns what now stands in front of the church walls, so no church window is drawn behind it. */
export function buildStreetFronts(b: BuildingTools, residual: number[][][][]): {height: number; localPolygons: number[][][][]}[] {
  const low: {height: number; localPolygons: number[][][][]}[] = [];
  const {add, box} = b;
  const on = (w: Wall, u: number, y: number, width: number, h: number, d: number, c: Colour, o = d / 2) => { const [x, z] = w.at(u, o); box(x, y, z, width, h, d, c, w.a); };
  /** A flat shape on the wall, its middle at u, its foot at y, `o` metres in front, `d` thick. */
  const plate = (w: Wall, s: T.Shape, u: number, y: number, c: Colour, o: number, d = 0.08) => { const [x, z] = w.at(u, o); add(new T.ExtrudeGeometry(s, {depth: d, bevelEnabled: false, curveSegments: 6}), c, x, y, z, w.a); };
  const pointedShape = (w: number, h: number) => { const s = new T.Shape(), k = h - w * 0.62; s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, k); s.quadraticCurveTo(w * 0.42, h - w * 0.2, 0, h); s.quadraticCurveTo(-w * 0.42, h - w * 0.2, -w / 2, k); s.closePath(); return s; };
  const roundShape = (w: number, h: number) => { const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false); s.closePath(); return s; };
  const ring = (outer: T.Shape, inner: T.Shape) => { outer.holes.push(new T.Path(inner.getPoints(6).reverse())); return outer; };
  const slab = (poly: P2[], y0: number, y1: number, c: Colour, roof: Colour) => {
    const s = new T.Shape(poly.map(p => new T.Vector2(p[0], p[1]))), g = new T.ExtrudeGeometry(s, {depth: y1 - y0, bevelEnabled: false});
    g.rotateX(Math.PI / 2); g.translate(0, y1, 0); add(g, c);
    const top = new T.ExtrudeGeometry(s, {depth: 0.06, bevelEnabled: false}); top.rotateX(Math.PI / 2); top.translate(0, y1 + 0.06, 0); add(top, roof);
  };
  const quad = (v: number[][], c: Colour) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap(i => v[Math.min(i, v.length - 1)]), 3)); g.computeVertexNormals(); add(g, c); };

  // ---- the south transept, facing the Dam ----
  const dam = wall([-1.0, 31.9], [12.8, 27.4], [0, 1]), mid = dam.len / 2;
  // One window from just over the porch to the gable: 8 m wide, two halves of four lights.
  {
    const w = 8.1, y = 6.6, h = 23.2;
    plate(dam, ring(pointedShape(w + 1, h + 0.6), pointedShape(w, h)), mid, y, 'stone', 0.02, 0.35);
    plate(dam, pointedShape(w, h), mid, y, 'dark', 0.05, 0.06);
    const half = (k: number) => { const t = Math.abs(k) / (w / 2); return h - 0.6 - w * 0.62 * t ** 1.6; };
    on(dam, mid, y, 0.42, h - 0.7, 0.32, sandstone);
    for (const k of [-3, -2, -1, 1, 2, 3]) on(dam, mid + k * w / 8, y, k % 2 ? 0.12 : 0.18, half(k * w / 8) - 0.2, 0.22, sandstone);
    for (const yy of [11.4, 16.3, 21.2]) on(dam, mid, yy, w - 0.1, 0.22, 0.26, sandstone);
    // Tracery: a circle in the head over two arches.
    const [cx, cz] = dam.at(mid, 0.24); add(new T.TorusGeometry(1.05, 0.11, 4, 14), sandstone, cx, y + h - 2.9, cz, dam.a);
    for (const k of [-1, 1]) { const [x, z] = dam.at(mid + k * 1.95, 0.24); add(new T.TorusGeometry(1.25, 0.1, 4, 10, Math.PI), sandstone, x, y + h - 6.3, z, dam.a); }
  }
  // The blind disc in the gable and the stepped crockets up its edge.
  { const [x, z] = dam.at(mid, 0.1); add(new T.CylinderGeometry(1.5, 1.5, 0.2, 18).rotateX(Math.PI / 2), 'stone', x, 31.35, z, dam.a); }
  for (const side of [-1, 1]) {
    for (let k = 0; k < 9; k++) on(dam, mid + side * (0.5 + k * 0.72), 33.55 - k * 0.995, 0.34, 0.55, 0.4, 'stone');
    // Corner buttresses in three stages with a pinnacle.
    const u = side < 0 ? 0.7 : dam.len - 0.7;
    on(dam, u, 0, 1.7, 9.5, 2.0, sandstone); on(dam, u, 9.5, 1.4, 9, 1.4, sandstone); on(dam, u, 18.5, 1.2, 7.4, 0.9, sandstone);
    for (const [y, w, d] of [[9.3, 1.9, 2.2], [18.3, 1.6, 1.6], [25.8, 1.4, 1.1]] as const) on(dam, u, y, w, 0.25, d, 'stone');
    const [x, z] = dam.at(u, 0.45); add(new T.ConeGeometry(0.45, 3.4, 4), 'stone', x, 27.75, z, dam.a + Math.PI / 4);
    // The blind arched doorway beside the porch, under its lean-to slates.
    const v = mid + side * 4.35;
    on(dam, v, 0, 3.0, 5.6, 0.9, sandstone);
    { const front = {...dam, at: (uu: number, o = 0) => dam.at(uu, o + 0.9)}; plate(front, ring(pointedShape(2.7, 5.2), pointedShape(2.1, 4.7)), v, 0.25, 'stone', 0, 0.2); plate(front, pointedShape(2.1, 4.7), v, 0.25, 'concrete', 0, 0.04); for (const k of [-0.5, 0, 0.5]) on(front, v + k, 3.1, 0.1, 1.2, 0.12, 'stone'); }
    { const p = [dam.at(v - 1.5, 0.95), dam.at(v + 1.5, 0.95), dam.at(v + 1.5, 0.02), dam.at(v - 1.5, 0.02)]; quad([[p[0][0], 5.6, p[0][1]], [p[1][0], 5.6, p[1][1]], [p[2][0], 6.5, p[2][1]], [p[3][0], 6.5, p[3][1]]], 'slate'); }
  }
  // The porch: an arched gate in front, open inside, parapet, four pinnacles and a slate pyramid.
  {
    const w = 5.3, d = 3.3, h = 5.5, face = {...dam, at: (u: number, o = 0) => dam.at(u, o + d)};
    const front = new T.Shape([new T.Vector2(-w / 2, 0), new T.Vector2(w / 2, 0), new T.Vector2(w / 2, h), new T.Vector2(-w / 2, h)]);
    plate(face, ring(front, roundShape(3.1, 4.7)), mid, 0, sandstone, -0.45, 0.45);
    plate(face, ring(roundShape(3.9, 5.1), roundShape(3.1, 4.7)), mid, 0, 'stone', 0, 0.12);
    for (const s of [-1, 1]) on(dam, mid + s * (w / 2 - 0.2), 0, 0.4, h, d - 0.4, sandstone);
    on(dam, mid, 0, 3.6, 4.6, 0.12, 'stone'); on(dam, mid, 0, 2.4, 3.6, 0.2, 'red'); on(dam, mid, 0, 0.08, 3.6, 0.24, 'dark');
    for (let k = -6; k <= 6; k++) { const [x, z] = face.at(mid + k * 0.24, -0.25); box(x, 0, z, 0.05, 3 + (Math.abs(k) === 6 || !k ? 0.6 : 0.1), 0.05, 'dark', dam.a); }
    for (const y of [0.9, 2.1, 2.9]) { const [x, z] = face.at(mid, -0.25); box(x, y, z, 3.0, 0.07, 0.06, 'dark', dam.a); }
    on(dam, mid, h, w + 0.2, 0.25, d + 0.1, 'stone'); on(face, mid, h + 0.25, w - 0.5, 0.75, 0.2, 'stone', -0.15);
    for (const s of [-1, 1]) { const [x, z] = dam.at(mid + s * (w / 2 - 0.15), d / 2); box(x, h + 0.25, z, 0.2, 0.75, d, 'stone', dam.a); }
    for (const s of [-1, 1]) for (const o of [d - 0.1]) { const [x, z] = dam.at(mid + s * (w / 2), o); box(x, 0, z, 0.75, 6.6, 0.75, sandstone, dam.a); add(new T.ConeGeometry(0.42, 1.8, 4), 'stone', x, 7.5, z, dam.a + Math.PI / 4); }
    const [x, z] = dam.at(mid, d / 2 + 0.1); add(new T.ConeGeometry(2.55, 3.1, 4), 'slate', x, h + 0.25 + 1.55, z, dam.a + Math.PI / 4);
  }

  // ---- the low white wing on the Dam ('t Nieuwe Kafé) ----
  {
    const A: P2 = [11.9, 20.9], B: P2 = [14.9, 29.5], C: P2 = [30.7, 24.0], D: P2 = [27.7, 15.4], eaves = 7.6, ridge = 13.4;
    slab([A, B, C, D], 0, eaves, 'stone', 'slate'); low.push({height: ridge, localPolygons: [[[A, B, C, D, A]]]});
    const m0: P2 = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], m1: P2 = [(C[0] + D[0]) / 2, (C[1] + D[1]) / 2], v = (p: P2, y: number) => [p[0], y, p[1]];
    quad([v(B, eaves), v(C, eaves), v(m1, ridge), v(m0, ridge)], 'slate'); quad([v(D, eaves), v(A, eaves), v(m0, ridge), v(m1, ridge)], 'slate');
    quad([v(A, eaves), v(B, eaves), v(m0, ridge)], 'stone'); quad([v(C, eaves), v(D, eaves), v(m1, ridge)], 'brick');
    const f = wall(B, C, [0, 1]), e = wall(C, D, [1, 0]);
    const cross = (w: Wall, u: number, y: number, ww: number, h: number, cols: number, rows: number) => {
      on(w, u, y - 0.12, ww + 0.3, h + 0.24, 0.1, 'white'); on(w, u, y, ww, h, 0.14, 'glass');
      for (let k = 1; k < cols; k++) on(w, u - ww / 2 + ww * k / cols, y, 0.07, h, 0.18, 'white');
      for (let k = 1; k < rows; k++) on(w, u, y + h * k / rows, ww, 0.07, 0.18, 'white');
    };
    on(f, f.len / 2, eaves - 0.3, f.len + 0.2, 0.35, 0.3, 'stone');
    for (const u of [3.1, 8.6, 13.8]) {
      cross(f, u - 0.85, 3.2, 1.3, 2.9, 3, 5); cross(f, u + 0.85, 3.2, 1.3, 2.9, 3, 5);
      // Dormers on the front slope, white with a small slate lid.
      const [x, z] = f.at(u, -1.5); box(x, 8.9, z, 1.4, 1.5, 1.3, 'white', f.a); box(x, 10.4, z, 1.7, 0.14, 1.6, 'slate', f.a); { const [gx, gz] = f.at(u, -0.83); box(gx, 9.1, gz, 0.95, 1.05, 0.05, 'glass', f.a); }
    }
    for (const u of [1.7, 6.7, 8.7, 11.6, 13.5]) cross(f, u, 0.75, 1.5, 1.6, 3, 2);
    on(f, 4.2, 0, 1.5, 2.8, 0.12, 'white'); on(f, 4.2, 0, 1.15, 2.45, 0.18, 'dark');
    // Eggertstraat side: brown brick over the stone, two rows of sash windows.
    on(e, e.len / 2, 0, e.len, eaves, 0.08, 'brick');
    { const g = {...e, at: (u: number, o = 0) => e.at(u, o + 0.08)}; for (const u of [1.8, 4.55, 7.3]) { cross(g, u, 4.3, 1.2, 2.3, 2, 3); cross(g, u, 0.9, 1.4, 2.1, 3, 3); } }
  }

  // ---- the low buildings against the church, cut out of the pand's outline ----
  const cut = (x0: number, z0: number, x1: number, z1: number) => polygonClipping.intersection(residual as never, [[[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]]]) as unknown as P2[][][];
  const outer = (poly: P2[][]) => poly[0].slice(0, -1);
  const areaOf = (r: P2[]) => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
  // Gravenstraat: the hall with the arched windows. Seven bays between pilasters, a door in the third.
  for (const poly of cut(-6, -33, 27, -21)) if (areaOf(outer(poly)) > 8) { slab(outer(poly), 0, 6.4, 'greyBrick', 'slate'); low.push({height: 6.5, localPolygons: [poly]}); }
  {
    const g = wall([20.4, -31.6], [-3.9, -29.6], [0, -1]), n = 7, bay = g.len / n;
    // The wall is a skin 0.22 m in front of the hall with the arches cut out of it, so the windows stand back in it.
    // Its back lies inside the hall: on the hall's own face it would read as the wall the windows hang on.
    const skin = 0.22, face = {...g, at: (u: number, o = 0) => g.at(u, o + skin)}, w = 2.05, foot = (k: number) => k === 4 ? 0 : 1.35;
    const front = new T.Shape([[-g.len / 2, 0], [g.len / 2, 0], [g.len / 2, 6.4], [-g.len / 2, 6.4]].map(p => new T.Vector2(p[0], p[1])));
    for (let k = 0; k < n; k++) { const y = foot(k) || 0.01, c = (k + 0.5) * bay - g.len / 2; front.holes.push(new T.Path(roundShape(w + 0.2, 5.15 - y).getPoints(6).reverse().map(p => new T.Vector2(p.x + c, p.y + y)))); }
    plate(g, front, g.len / 2, 0, 'greyBrick', -0.25, skin + 0.25);
    for (let k = 0; k < n; k++) if (foot(k)) on(face, (k + 0.5) * bay, 0, bay, 0.9, 0.14, 'concrete');
    on(face, g.len / 2, 5.75, g.len + 0.3, 0.75, 0.32, 'stone'); on(face, g.len / 2, 5.4, g.len, 0.2, 0.2, 'stone');
    for (let k = 0; k <= n; k++) { const u = Math.min(g.len - 0.25, Math.max(0.25, k * bay)); on(face, u, 0.9, 0.42, 4.5, 0.2, 'stone'); on(face, u, 0, 0.7, 1.1, 0.3, 'concrete'); }
    for (let k = 0; k < n; k++) {
      const u = (k + 0.5) * bay, door = k === 4, y = foot(k), h = 5.05 - y;
      plate(face, ring(roundShape(w + 0.7, h + 0.35), roundShape(w + 0.2, h + 0.1)), u, y, 'red', 0.01, 0.05);
      plate(g, ring(roundShape(w + 0.2, h + 0.1), roundShape(w - 0.1, h - 0.08)), u, y, 'white', 0.01, 0.14);
      plate(g, roundShape(w, h), u, y, 'glass', 0.02, 0.04);
      if (door) { on(g, u, 0, w, 3.4, 0.12, 'dark'); on(g, u, 3.4, w, 0.14, 0.16, 'white'); }
      else { for (const q of [-0.51, 0, 0.51]) on(g, u + q, y, 0.05, h - 0.35, 0.1, 'white'); for (let r = 1; r < 6; r++) on(g, u, y + r * 0.55, w - 0.1, r === 3 ? 0.1 : 0.05, 0.1, 'white'); }
    }
  }
  // Eggertstraat: one-storey shops between the choir chapels, white cornice, glass from knee height.
  for (const poly of cut(26, -21, 48, 17)) {
    const r = outer(poly); if (areaOf(r) < 5) continue;
    slab(r, 0, 4.1, 'brick', 'slate'); low.push({height: 4.1, localPolygons: [poly]});
    const ccw = r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) > 0;
    r.forEach((p, i) => {
      const q = r[(i + 1) % r.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]); if (len < 2.2) return;
      const o: P2 = ccw ? [q[1] - p[1], p[0] - q[0]] : [p[1] - q[1], q[0] - p[0]];
      if (o[0] / len < 0.25) return; // faces the chapels, not the street
      const w = wall(p, q, o), n = Math.max(1, Math.round(len / 1.9)), step = (len - 0.6) / n;
      on(w, len / 2, 3.62, len + 0.1, 0.46, 0.42, 'stone');
      // Brick piers and a knee-high wall 0.3 m proud of the slab: the shop windows stand back between them.
      const pier = 0.24, front = 0.3, back = (front - 0.25) / 2;
      for (let k = 0; k <= n; k++) { const wide = k % n ? pier : 0.3 + pier / 2; on(w, k === 0 ? wide / 2 : k === n ? len - wide / 2 : 0.3 + k * step, 0, wide, 3.62, front + 0.25, 'brick', back); }
      for (let k = 0; k < n; k++) {
        const u = 0.3 + (k + 0.5) * step, dr = n > 2 && k === Math.floor(n / 2), ww = step - pier;
        if (!dr) on(w, u, 0, ww, 0.6, front + 0.25, 'brick', back);
        on(w, u, dr ? 0 : 0.6, ww, dr ? 3.6 : 3, 0.07, 'white');
        // The light over a shop door is one dark sheet with the door (the shop behind both is unlit).
        on(w, u, dr ? 0 : 0.75, ww - 0.2, dr ? 3.45 : 2.7, 0.12, dr ? 'dark' : 'glass');
        on(w, u, dr ? 2.2 : 2.45, ww - 0.1, dr ? 0.4 : 0.15, 0.17, 'white');
      }
    });
  }
  return low;
}
