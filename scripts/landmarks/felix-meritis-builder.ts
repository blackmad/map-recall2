/**
 * Felix Meritis, Keizersgracht 324 (Jacob Otten Husly, 1788; Rijksmonument 2580) and the rest of its BAG pand
 * NL.IMBAG.Pand.0363100012168556, which runs through the block to Prinsengracht 471-473.
 *
 * Rebuilt 2026-12-01 (lane felix-meritis-20261201) after David's ride on the Prinsengracht: "these windowless cylinders
 * look weird". Measurements (artifacts/felix-meritis/, scripts/landmarks/felix-meritis-footprints.json):
 *  - 3DBAG LoD2.2 of the pand: front house roof 22-26 m; a 24 m block behind it; the oval hall's eaves at 20.8 m, a
 *    concave roof to a flat oval top at 28.0 m and a roof light at 29.5 m; 16 m flat wings round the hall; 4-6 m low
 *    roofs in the middle of the plot; and a 17-18 m block at the Prinsengracht end (BAG addresses Prinsengracht 471 A-H
 *    and 473 A-H are in this pand). The old model laid a garden over that block, so the Prinsengracht row had a hole
 *    and the bare hall tube stood in it.
 *  - The hall (register: "een rechthoekige voorvleugel waarachter een rotonde"): 1800 rear elevation (Beeldbank,
 *    "Opstand van de achtergevel. Blad 8", copyright-free) and the 1932 photo "gezien vanaf het dak van een huis aan de
 *    Prinsengracht": an oval brick drum above the lower block, round-headed windows with white frames, a heavy cornice,
 *    a tall concave roof with two tiers of dormers and a flat top with a railing. PDOK 2023 orthophoto: grey metal roof,
 *    radial dormers, a white rim round the flat top, a small roof light.
 *  - The front (panorama TMX7316010203-001975_pano_0000_000177, rectified at 50 px/m; Beeldbank 1790 print): 18.6 m
 *    sandstone front, five bays; ground floor four windows and an arched door; four Corinthian half-columns through the
 *    two upper storeys; arched windows, relief panels, square windows; FELIX MERITIS on the frieze; cornice ~20 m;
 *    pediment over the column bays to ~23 m; balustrades with corner pedestals over the outer bays. The old front was
 *    the plot width (22.9 m, 2 m into each neighbour) and its pediment reached 27.4 m.
 *  - Prinsengracht 471 (white modern front) and 473 (dark brick, three bays, white shop surround and cornice), panorama
 *    recording_2025-06-16_04-42-37_02288.
 *
 * Frames. Native: metres from the 3DBAG anchor (RD 120713.06, 487019.19), x east, z south (artifacts/felix-meritis/
 * heights.ts). Model: the GLB frame the placement rotates by the catalogue heading (93.27 deg) about the catalogue
 * footprint centre (native -6.183, -1.804): x' along the plot toward the Keizersgracht, z' across it (south). Local:
 * the theater-builders frame (x across = -z', z = x'), used for the front house so it keeps the old helpers.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {archOpeningWall, type ArchOpening, type Tri} from '../../src/canalRecall/landmarks/archOpeningWall';
import {balustrade} from '../../src/canalRecall/landmarks/balustrade';
import {bellRoofAt, bellRoofRings, evenFacetIndices, ovalFacets, ovalNormal, type BellRoofOptions, type OvalPlan, type XZ} from '../../src/canalRecall/landmarks/ovalDrum';

type C = Parameters<BuildingTools['add']>[1];
type V3 = [number, number, number];

/** Catalogue footprint centre in the native frame and the heading offset of the plot's long axis from east. */
export const FOOTPRINT_CENTRE: XZ = [-6.183, -1.804];
export const HEADING_OFFSET_RAD = (93.27205563832936 - 90) * Math.PI / 180;

/** Native (x east, z south) to the model frame. */
export function nativeToModel([x, z]: XZ): XZ {
  const dx = x - FOOTPRINT_CENTRE[0], dz = z - FOOTPRINT_CENTRE[1], c = Math.cos(HEADING_OFFSET_RAD), s = Math.sin(HEADING_OFFSET_RAD);
  return [c * dx + s * dz, -s * dx + c * dz];
}

/** Triangle soup per colour in the native frame; flushed into the model frame. */
class NativeMesh {
  /** native = false: the points are already in the model frame (the front house). */
  constructor(private native = true) {}
  private parts = new Map<C, {p: number[]; n: number[]}>();
  tri(c: C, a: V3, b: V3, d: V3, want?: V3) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n);
    if (l < 1e-10) return;
    n = [n[0] / l, n[1] / l, n[2] / l];
    if (want && n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0) { [b, d] = [d, b]; n = [-n[0], -n[1], -n[2]]; }
    let part = this.parts.get(c);
    if (!part) this.parts.set(c, part = {p: [], n: []});
    part.p.push(...a, ...b, ...d);
    for (let k = 0; k < 3; k++) part.n.push(...n);
  }
  quad(c: C, a: V3, b: V3, d: V3, e: V3, want?: V3) { this.tri(c, a, b, d, want); this.tri(c, a, d, e, want); }
  flush(b: BuildingTools) {
    const cos = Math.cos(HEADING_OFFSET_RAD), sin = Math.sin(HEADING_OFFSET_RAD);
    for (const [c, part] of this.parts) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(part.p, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(part.n, 3));
      if (this.native) g.translate(-FOOTPRINT_CENTRE[0], 0, -FOOTPRINT_CENTRE[1]);
      if (this.native) g.applyMatrix4(new T.Matrix4().set(cos, 0, sin, 0, 0, 1, 0, 0, -sin, 0, cos, 0, 0, 0, 0, 1));
      b.add(g, c);
    }
    this.parts.clear();
  }
}

function inPoly([x, z]: XZ, poly: XZ[]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], c = poly[j];
    if ((a[1] > z) !== (c[1] > z) && x < (c[0] - a[0]) * (z - a[1]) / (c[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

/** Vertical prism over a native polygon: walls, and a top cap in its own colour. */
function prism(m: NativeMesh, poly: XZ[], y0: number, y1: number, wall: C, top: C | null, skipEdge = -1) {
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (len < 1e-6 || i === skipEdge) continue;
    let n: XZ = [(q[1] - p[1]) / len, -(q[0] - p[0]) / len];
    const mid: XZ = [(p[0] + q[0]) / 2 + n[0] * 0.01, (p[1] + q[1]) / 2 + n[1] * 0.01];
    if (inPoly(mid, poly)) n = [-n[0], -n[1]];
    m.quad(wall, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], [n[0], 0, n[1]]);
  }
  if (!top) return;
  const idx = T.ShapeUtils.triangulateShape(poly.map(([x, z]) => new T.Vector2(x, z)), []);
  for (const [i, j, k] of idx) m.tri(top, [poly[i][0], y1, poly[i][1]], [poly[j][0], y1, poly[j][1]], [poly[k][0], y1, poly[k][1]], [0, 1, 0]);
}

/** A wall-local frame (t along a -> b, y up, o out) mapped to native 3D. */
function frame(a: XZ, b: XZ, n: XZ) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), u: XZ = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  const at = (t: number, y: number, o: number): V3 => [a[0] + u[0] * t + n[0] * o, y, a[1] + u[1] * t + n[1] * o];
  const dir = (nt: number, ny: number, no: number): V3 => [u[0] * nt + n[0] * no, ny, u[1] * nt + n[1] * no];
  return {len, u, at, dir};
}

/** Box in a wall-local frame: t0..t1 along, y0..y1 up, o0..o1 out (closed, all six faces). */
function wallBox(m: NativeMesh, f: ReturnType<typeof frame>, c: C, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number) {
  const P = (t: number, y: number, o: number) => f.at(t, y, o);
  m.quad(c, P(t0, y0, o1), P(t1, y0, o1), P(t1, y1, o1), P(t0, y1, o1), f.dir(0, 0, 1));
  m.quad(c, P(t0, y0, o0), P(t1, y0, o0), P(t1, y1, o0), P(t0, y1, o0), f.dir(0, 0, -1));
  m.quad(c, P(t0, y1, o0), P(t1, y1, o0), P(t1, y1, o1), P(t0, y1, o1), [0, 1, 0]);
  m.quad(c, P(t0, y0, o0), P(t1, y0, o0), P(t1, y0, o1), P(t0, y0, o1), [0, -1, 0]);
  m.quad(c, P(t0, y0, o0), P(t0, y1, o0), P(t0, y1, o1), P(t0, y0, o1), f.dir(-1, 0, 0));
  m.quad(c, P(t1, y0, o0), P(t1, y1, o0), P(t1, y1, o1), P(t1, y0, o1), f.dir(1, 0, 0));
}

/** archOpeningWall output in a wall frame: face in `wall`, reveals in `reveal`, backs (glass) in `glass`. */
function openingWall(m: NativeMesh, f: ReturnType<typeof frame>, y0: number, y1: number, openings: ArchOpening[], wall: C, reveal: C, glass: C) {
  const w = archOpeningWall(f.len, y0, y1, openings);
  const put = (c: C, tris: Tri[]) => { for (const t of tris) m.tri(c, f.at(...t.pts[0]), f.at(...t.pts[1]), f.at(...t.pts[2]), f.dir(...t.normal)); };
  put(wall, w.face);
  for (const r of w.reveals) put(reveal, r);
  for (const g of w.backs) put(glass, g);
}

// ---- measured plan (native metres; artifacts/felix-meritis/heights.ts, roofs.ts) ----------------------------------
/** The hall's oval: 3DBAG eaves outline (-3.6 .. 14.6, -11.7 .. 4.6) less the cornice overhang. */
export const HALL: OvalPlan = {centre: [5.5, -3.55], rx: 8.75, rz: 7.85};
export const HALL_ROOF: BellRoofOptions = {plan: HALL, eavesOut: 0.55, topRx: 5.65, topRz: 3.4, y0: 20.8, y1: 28.0, steps: 6, exponent: 1.5};
/** 16 m lower block round the hall: the pand ring between the courtyard roofs and the front house. */
/** Its east end runs 1.5 m into the front house (hidden) and steps round the ring's southern jog at x 18.6-18.9. */
const HALL_BASE: XZ[] = [[20.5, -11.53], [15.0, -11.88], [-5.1, -13.4], [-5.4, -8.0], [-7.5, -8.1], [-7.5, 8.78], [-0.9, 9.2], [-0.9, 9.8], [18.75, 10.95], [18.75, 6.6], [20.5, 6.6]];
/** Low roofs in the middle of the plot (3DBAG 4-6 m). */
const COURT: XZ[] = [[-7.5, -8.1], [-12.7, -8.4], [-13.0, -3.0], [-23.5, -3.67], [-23.5, 7.76], [-7.5, 8.78]];
/** 11 m back building at the south edge of the court (3DBAG x -24 .. -21, z 2.5 .. 7). */
const COURT_BACK: XZ[] = [[-23.5, 2.2], [-20.5, 2.2], [-20.5, 7.95], [-23.5, 7.76]];
/** Prinsengracht 471-473: 3DBAG 17-18 m to x -23.5; the canal front is the ring's west edge. */
const REAR: XZ[] = [[-23.5, -3.67], [-49.0, -5.3], [-49.4, 0.4], [-49.6, 6.1], [-23.5, 7.76]];
const REAR_H = 17.8;

function buildHall(m: NativeMesh) {
  prism(m, HALL_BASE, 0, 16, 'brick', 'slate');
  // stone coping on the base's open west face (over the court) and the flat roof's edge there
  {const f = frame([-7.5, -8.1], [-7.5, 8.78], [-1, 0]); wallBox(m, f, 'stone', -0.1, f.len + 0.1, 15.7, 16.15, -0.15, 0.2);}
  // Drum: 36 facets, round-headed windows in every third (12), white frames, stone sills and keystones.
  const facets = ovalFacets(HALL, 36, 0), windows = new Set(evenFacetIndices(36, 12, 1));
  const yBase = 15.6, sill = 16.95, head = 19.05, yTop = 20.45, ww = 1.05;
  for (const fc of facets) {
    const f = frame(fc.a, fc.b, fc.n);
    if (windows.has(fc.index)) {
      const t0 = (f.len - ww) / 2;
      openingWall(m, f, yBase, yTop, [{t0, t1: t0 + ww, y0: sill, y1: head, depth: 0.32, arch: 0.5, segments: 5}], 'brick', 'stone', 'dark');
      wallBox(m, f, 'stone', t0 - 0.12, t0 + ww + 0.12, sill - 0.17, sill - 0.01, -0.05, 0.14);    // sill
      wallBox(m, f, 'stone', f.len / 2 - 0.13, f.len / 2 + 0.13, head + 0.01, head + 0.36, -0.05, 0.1); // keystone
    } else {
      m.quad('brick', f.at(0, yBase, 0), f.at(f.len, yBase, 0), f.at(f.len, yTop, 0), f.at(0, yTop, 0), f.dir(0, 0, 1));
    }
  }
  // Sill course and cornice: oval rings round the facets (inner edge inside the chords, so they bond into the wall).
  ovalBand(m, 'stone', HALL, 36, 16.55, 16.8, -0.35, 0.12);
  ovalBand(m, 'white', HALL, 36, 20.2, 20.45, -0.35, 0.22);
  ovalBand(m, 'white', HALL, 36, 20.45, 20.8, -0.35, 0.55);
  // Concave roof, flat top with its white rim, the roof light.
  const rings = bellRoofRings(HALL_ROOF), seg = 36;
  const ringPt = (r: {rx: number; rz: number; y: number}, i: number): V3 => {
    const a = (2 * Math.PI * i) / seg;
    return [HALL.centre[0] + r.rx * Math.cos(a), r.y, HALL.centre[1] + r.rz * Math.sin(a)];
  };
  for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < seg; i++) {
    const a = (2 * Math.PI * (i + 0.5)) / seg, out: V3 = [Math.cos(a) / rings[k].rx, 0.5 / (rings[k + 1].y - rings[k].y), Math.sin(a) / rings[k].rz];
    m.quad('slate', ringPt(rings[k], i), ringPt(rings[k], i + 1), ringPt(rings[k + 1], i + 1), ringPt(rings[k + 1], i), out);
  }
  const top = rings[rings.length - 1];
  for (let i = 0; i < seg; i++) m.tri('slate', [HALL.centre[0], top.y, HALL.centre[1]], ringPt(top, i), ringPt(top, i + 1), [0, 1, 0]);
  ovalBand(m, 'white', {centre: HALL.centre, rx: top.rx, rz: top.rz}, 36, top.y - 0.1, top.y + 0.75, -0.18, 0.02);
  {const f = frame([7.5, -2.3], [7.5, -4.8], [-1, 0]); wallBox(m, f, 'frame', 0, f.len, top.y - 0.1, 29.5, -1.4, 0);}
  // Dormers: twelve on the lower tier over the drum windows, six on the upper tier between them.
  for (const [t, count, first, w, h] of [[0.2, 12, 1.5, 1.15, 1.5], [0.58, 6, 3.5, 0.95, 1.2]] as const) {
    for (let k = 0; k < count; k++) dormer(m, (2 * Math.PI * (first + k * 36 / count)) / 36, t, w, h);
  }
}

/** A horizontal band round an oval: outer edge `outM` beyond the drum chords' ring, inner edge `inM` (negative = inside). */
function ovalBand(m: NativeMesh, c: C, o: OvalPlan, seg: number, y0: number, y1: number, inM: number, outM: number) {
  const pt = (r: number, i: number, y: number): V3 => {
    const a = (2 * Math.PI * i) / seg;
    return [o.centre[0] + (o.rx + r) * Math.cos(a), y, o.centre[1] + (o.rz + r) * Math.sin(a)];
  };
  for (let i = 0; i < seg; i++) {
    const a = (2 * Math.PI * (i + 0.5)) / seg, out: V3 = [Math.cos(a) / o.rx, 0, Math.sin(a) / o.rz];
    m.quad(c, pt(outM, i, y0), pt(outM, i + 1, y0), pt(outM, i + 1, y1), pt(outM, i, y1), out);
    m.quad(c, pt(inM, i, y1), pt(inM, i + 1, y1), pt(outM, i + 1, y1), pt(outM, i, y1), [0, 1, 0]);
    m.quad(c, pt(inM, i, y0), pt(inM, i + 1, y0), pt(outM, i + 1, y0), pt(outM, i, y0), [0, -1, 0]);
    m.quad(c, pt(inM, i, y0), pt(inM, i + 1, y0), pt(inM, i + 1, y1), pt(inM, i, y1), [-out[0], 0, -out[2]]);
  }
}

/** A dormer standing on the bell roof at plan angle `a`, roof fraction `t`: slate cheeks and lid, white frame, dark light. */
function dormer(m: NativeMesh, a: number, t: number, w: number, h: number) {
  const r = bellRoofAt(HALL_ROOF, t), n = ovalNormal(r, a);
  const p: XZ = [HALL.centre[0] + r.rx * Math.cos(a), HALL.centre[1] + r.rz * Math.sin(a)];
  const right: XZ = [n[1], -n[0]], left: XZ = [p[0] - right[0] * w / 2 + n[0] * 0.25, p[1] - right[1] * w / 2 + n[1] * 0.25];
  const f = frame(left, [left[0] + right[0] * w, left[1] + right[1] * w], n);
  const y0 = r.y - 0.35, y1 = r.y + h, back = -1.9;
  // front: white frame round a dark light (adjacent, coplanar, no overlap)
  const fw = 0.14, gy0 = y0 + 0.5, gy1 = y1 - 0.14;
  m.quad('dark', f.at(fw, gy0, 0), f.at(w - fw, gy0, 0), f.at(w - fw, gy1, 0), f.at(fw, gy1, 0), f.dir(0, 0, 1));
  for (const [a0, a1, b0, b1] of [[0, w, y0, gy0], [0, w, gy1, y1], [0, fw, gy0, gy1], [w - fw, w, gy0, gy1]]) m.quad('white', f.at(a0, b0, 0), f.at(a1, b0, 0), f.at(a1, b1, 0), f.at(a0, b1, 0), f.dir(0, 0, 1));
  // cheeks and a lid sloping back into the roof
  m.quad('slate', f.at(0, y0, 0), f.at(0, y0, back), f.at(0, y1 + 0.25, back), f.at(0, y1, 0), f.dir(-1, 0, 0));
  m.quad('slate', f.at(w, y0, 0), f.at(w, y0, back), f.at(w, y1 + 0.25, back), f.at(w, y1, 0), f.dir(1, 0, 0));
  m.quad('slate', f.at(-0.08, y1, 0.08), f.at(w + 0.08, y1, 0.08), f.at(w + 0.08, y1 + 0.25, back), f.at(-0.08, y1 + 0.25, back), [n[0] * 0.2, 1, n[1] * 0.2]);
}

function buildCourtAndRear(m: NativeMesh) {
  prism(m, COURT, 0, 5.5, 'brick', 'slate');
  prism(m, COURT_BACK, 0, 11, 'brick', 'slate');
  // Prinsengracht 471-473: walls (party flanks plain), flat roof; the canal front drawn bay by bay below.
  const body: XZ[] = REAR.map(([x, z], i) => (i >= 1 && i <= 3 ? [x + 0.35, z] : [x, z]) as XZ);
  prism(m, body, 0, REAR_H, 'greyBrick', 'slate');
  // 471 (north half): white modern front, two wide lights a storey over a recessed ground floor with a blue column.
  {
    const a: XZ = [-49.0, -5.3], b: XZ = [-49.4, 0.4], f = frame(a, b, normalOut(a, b));
    const storeys = [3.6, 6.6, 9.6, 12.6, 15.4];
    const ops: ArchOpening[] = [{t0: 0.5, t1: 1.9, y0: 0.2, y1: 2.6, depth: 0.25, arch: 0}, {t0: 3.2, t1: 5.2, y0: 0.9, y1: 2.9, depth: 0.25, arch: 0}];
    for (const y of storeys) ops.push({t0: 0.55, t1: 2.55, y0: y + 0.45, y1: y + 2.35, depth: 0.25, arch: 0}, {t0: 3.15, t1: 5.15, y0: y + 0.45, y1: y + 2.35, depth: 0.25, arch: 0});
    openingWall(m, f, 0, REAR_H, ops, 'white', 'white', 'dark');
    wallBox(m, f, 'blue', 2.75, 3.0, 0, 3.4, 0.05, 0.3);
    for (const y of storeys.slice(0, 2)) wallBox(m, f, 'dark', 0.45, 2.65, y + 0.25, y + 0.35, -0.05, 0.7);   // balconies
    wallBox(m, f, 'white', -0.05, f.len + 0.05, REAR_H - 0.35, REAR_H, -0.34, 0.2);
  }
  // 473 (south half): dark brick, three bays, white shop surround and cornice.
  {
    const a: XZ = [-49.4, 0.4], b: XZ = [-49.6, 6.1], f = frame(a, b, normalOut(a, b));
    const ops: ArchOpening[] = [{t0: 0.45, t1: 3.35, y0: 0.6, y1: 3.0, depth: 0.25, arch: 0}, {t0: 4.1, t1: 5.15, y0: 0.15, y1: 3.0, depth: 0.25, arch: 0}];
    [3.6, 6.4, 9.1, 11.8, 14.4].forEach((y, k) => { for (const c of [1.0, 2.85, 4.7]) ops.push({t0: c - 0.5, t1: c + 0.5, y0: y + 0.5, y1: y + 2.3 - k * 0.1, depth: 0.25, arch: 0}); });
    openingWall(m, f, 0, REAR_H, ops, 'greyBrick', 'white', 'dark');
    wallBox(m, f, 'white', -0.05, f.len + 0.05, 3.15, 3.5, -0.05, 0.25);
    wallBox(m, f, 'white', 3.5, 4.0, 0, 3.15, -0.05, 0.18);
    wallBox(m, f, 'white', -0.05, f.len + 0.05, REAR_H - 0.45, REAR_H + 0.15, -0.34, 0.35);
  }
}

/** Outward normal of the Prinsengracht front a -> b (viewer's left, north, to right, south): it faces west. */
function normalOut(a: XZ, b: XZ): XZ {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const n: XZ = [(b[1] - a[1]) / len, -(b[0] - a[0]) / len];
  return n[0] < 0 ? n : [-n[0], -n[1]];
}

/**
 * The front house on the Keizersgracht. Body and stone front face in the model frame (the front line is x' 43.19, z' 7.25 at
 * the south end to -11.38 at the north end: 18.63 m, within 0.03 m of square to the model axes); the openings are cut
 * through the face (archOpeningWall) so the lod2 simplifier keeps them as dark patches, as it does on the drum. Ornament
 * (bands, half-columns, frieze lettering, pediment, balustrades) in the theater-builders local frame (x = -z', z = x').
 */
function buildFrontHouse(b: BuildingTools) {
  function add(g: T.BufferGeometry, c: C, x = 0, y = 0, z = 0) { g.translate(x, y, z); g.rotateY(Math.PI / 2); b.add(g, c); }
  function box(x: number, y: number, z: number, a: number, h: number, c: number, colour: C) { add(new T.BoxGeometry(a, h, c), colour, x, y + h / 2, z); }
  function gable(x: number, y: number, z: number, a: number, h: number, c: number, colour: C) { const s = new T.Shape(); s.moveTo(-a / 2, 0); s.lineTo(a / 2, 0); s.lineTo(0, h); s.closePath(); add(new T.ExtrudeGeometry(s, {depth: c, bevelEnabled: false}), colour, x, y, z - c / 2); }
  function cylinder(x: number, y: number, z: number, r: number, h: number, c: C) { add(new T.CylinderGeometry(r, r, h, 12), c, x, y + h / 2, z); }
  function hip(x: number, y: number, z: number, w: number, d: number, h: number, ridge: number, c: C) {
    const g = new T.BufferGeometry(), p = [[-w / 2, 0, -d / 2], [w / 2, 0, -d / 2], [w / 2, 0, d / 2], [-w / 2, 0, d / 2], [0, h, -ridge / 2], [0, h, ridge / 2]];
    g.setAttribute('position', new T.Float32BufferAttribute([0, 4, 1, 1, 4, 5, 1, 5, 2, 2, 5, 3, 3, 5, 4, 3, 4, 0].flatMap(i => p[i]), 3)); g.computeVertexNormals(); add(g, c, x, y, z);
  }
  function text(t: string, x: number, y: number, z: number, p: number, c: C) { const letters: Record<string, string[]> = {E: ['111', '100', '110', '100', '111'], F: ['111', '100', '110', '100', '100'], I: ['111', '010', '010', '010', '111'], L: ['100', '100', '100', '100', '111'], M: ['10001', '11011', '10101', '10001', '10001'], R: ['110', '101', '110', '101', '101'], S: ['111', '100', '111', '001', '111'], T: ['111', '010', '010', '010', '010'], X: ['101', '101', '010', '101', '101']}; const total = [...t].reduce((v, ch) => v + (letters[ch]?.[0].length ?? 2) + 1, 0) * p; let u = x - total / 2; for (const ch of t) { const rows = letters[ch]; if (rows) for (let j = 0; j < 5; j++) for (let k = 0; k < rows[j].length; k++) if (rows[j][k] === '1') box(u + k * p, y + (4 - j) * p, z, p * .85, p * .85, .08, c); u += ((rows?.[0].length ?? 2) + 1) * p; } }

  const W = 18.63, X0 = 2.065, F = 43.19, Fs = F + 0.26, back = 25.0, cornice = 20.2, zS = 7.25, zN = -11.38;
  const tx = (t: number) => X0 - W / 2 + t;   // local x of a point t metres from the viewer's left (south) end of the front
  // Body (brick) and the stone face's returns and top. The body's front edge is skipped and ends on the face's back
  // plane (Fs - 0.3), full width, so its flanks meet the returns edge to edge and the top strip closes the slab: the
  // audit saw two 59 m open loops when the body stopped 4 cm short and 5 cm inside the returns.
  const mm = new NativeMesh(false);
  prism(mm, [[back, zS], [Fs - 0.3, zS], [Fs - 0.3, zN], [back, zN]], 0, cornice, 'brick', 'slate', 1);
  const f = frame([Fs, zS], [Fs, zN], [1, 0]);
  for (const [t, dir] of [[0, -1], [W, 1]] as const) mm.quad('stone', f.at(t, 0, -0.3), f.at(t, 0, 0), f.at(t, cornice, 0), f.at(t, cornice, -0.3), f.dir(dir, 0, 0));
  mm.quad('stone', f.at(0, cornice, -0.3), f.at(W, cornice, -0.3), f.at(W, cornice, 0), f.at(0, cornice, 0), [0, 1, 0]);
  // Openings (rectified crop, 50 px/m): bays at 2.9, 6.1, 9.3, 12.5, 15.7 m from the south end; four ground-floor windows and
  // the arched door, five arched first-floor windows, five square second-floor windows.
  const bays = [2.9, 6.1, 9.3, 12.5, 15.7], ops: ArchOpening[] = [];
  const op = (c: number, w: number, y0: number, y1: number, arch: number) => ops.push({t0: c - w / 2, t1: c + w / 2, y0, y1, depth: 0.3, arch, segments: 5});
  bays.forEach((c, i) => {
    if (i === 2) op(c, 1.55, 0.3, 4.6, 0.5); else op(c, 1.7, 1.2, 4.6, 0);
    op(c, 1.5, 6.6, 10.9, 0.5);
    op(c, 1.55, 12.9, 15.9, 0);
  });
  openingWall(mm, f, 0, cornice, ops, 'stone', 'stone', 'dark');
  for (const o of ops) {
    const c = (o.t0 + o.t1) / 2, door = o.y0 < 1;
    // No glazing bars: the lod2 bake gives a collapsed window the material of its nearest source face, and a white bar
    // there turned every window grey (tested 2026-12-01); plain dark lights keep the rows at lod2.
    if (!door) {
      wallBox(mm, f, 'stone', o.t0 - 0.25, o.t1 + 0.25, o.y0 - 0.16, o.y0 - 0.01, -0.04, 0.22);   // sill
    } else wallBox(mm, f, 'white', c - 0.22, c + 0.22, o.y1 + 0.01, o.y1 + 0.55, -0.04, 0.2);     // keystone over the door
  }
  mm.flush(b);
  hip(X0, cornice, (F + back) / 2 - 0.4, W - 0.6, F - back - 1.2, 5.8, 6, 'slate');
  // 24 m block behind the front house (3DBAG, model x' 19 .. 25, z' -6.2 .. 4.2)
  box(1.0, 0, 22.1, 10.4, 23.9, 6.4, 'brick'); box(1.0, 23.9, 22.1, 10.6, .3, 6.6, 'slate');
  const z = F + .06;
  for (const [y, h, d] of [[.2, .4, .6], [6.0, .4, .6], [17.2, .4, .6], [19.8, .5, .9]] as const) box(X0, y, z + .3, W + .3, h, d, 'white');
  // frieze lettering (rectified crop: letters ~0.6 m tall across ~7.5 m)
  box(X0, 17.75, z + .3, W - 1.2, 1.95, .6, 'stone'); text('FELIX MERITIS', X0, 18.35, z + .64, .14, 'dark');
  // relief panels between the arched and square windows (simplified), half-columns with white bases and capitals
  for (const c of bays) box(tx(c), 11.45, z + .3, 1.45, .95, .14, 'white');
  for (const t of [4.4, 7.7, 10.9, 14.2]) {
    const x = tx(t);
    box(x, 6.2, z + .58, 1.2, .5, 1.2, 'white'); cylinder(x, 6.7, z + .58, .45, 9.5, 'stone'); box(x, 16.2, z + .58, 1.3, 1.0, 1.3, 'white');
  }
  // pediment over the column bays (crop: 13 m wide, apex ~23 m), tympanum cartouche
  gable(X0, 20.3, z + .3, 13.0, 2.8, 1.2, 'stone'); gable(X0, 20.55, z + .96, 11.6, 2.15, .16, 'white');
  box(X0, 20.95, z + 1.1, 1.3, .95, .12, 'stone');
  // balustrades with corner pedestals over the outer bays
  for (const [t0, t1] of [[0, 2.8], [15.8, W]]) {
    const L = balustrade({width: t1 - t0, height: 1.05, post: .45, plinth: .15, rail: .15, baluster: .16, pitch: .32});
    const cx = tx((t0 + t1) / 2), y = 20.3;
    // sandstone like the front (stone, not white: the openings gate reads white as window trim)
    box(cx, y, z + .06, t1 - t0, L.plinth.h, .5, 'stone');
    box(cx, y + L.rail.y, z + .06, t1 - t0, L.rail.h, .5, 'stone');
    for (const p of L.posts) box(cx + p.x, y, z + .06, p.w, 1.35, .55, 'stone');
    for (const q of L.balusters) box(cx + q.x, y + q.y, z + .06, q.w, q.h, .16, 'stone');
  }
}

export function buildFelixMeritis(_w: number, _d: number, b: BuildingTools) {
  buildFrontHouse(b);
  const m = new NativeMesh();
  buildHall(m);
  buildCourtAndRear(m);
  m.flush(b);
}
