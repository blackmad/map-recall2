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
import {keizersgracht, prinsengracht471, prinsengracht473} from './felix-meritis-fronts';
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
  // Prinsengracht 471 (north half, with its deep two-storey opening, roof terrace and set-back top) and 473 (south half): plain party
  // walls and flat roofs, 0.34 m behind the fronts drawn in felix-meritis-fronts.ts.
  const back: XZ = [-23.5, 2.05], half = (d: number): XZ[] => [[-23.5, -3.67], [-49.0 + d, -5.3 + d * 0.064], [-49.4 + d, 0.4 + d * 0.064], back];
  prism(m, half(1.8), 0, 6.46, 'greyBrick', null); prism(m, half(0.34), 6.45, 14.1, 'greyBrick', 'slate'); prism(m, half(1.7), 14.1, 16.0, 'greyBrick', 'slate');
  prism(m, [back, [-49.4 + 0.34, 0.4 + 0.02], [-49.6 + 0.34, 6.1 + 0.02], [-23.5, 7.76]], 0, REAR_H - 0.25, 'greyBrick', 'slate');
}

/**
 * The front house on the Keizersgracht: a brick body 0.34 m behind the stone front (felix-meritis-fronts.ts), in the model frame. The
 * front line is x' 43.45, z' 7.25 at the south end to -11.38 at the north end: 18.63 m, within 0.03 m of square to the model axes.
 */
function buildFrontHouse(b: BuildingTools) {
  const line = 43.45, zS = 7.25, zN = -11.38, back = 25.0, eave = 20.05, mm = new NativeMesh(false), face = line - 0.34;
  prism(mm, [[back, zS], [face, zS], [face, zN], [back, zN]], 0, eave, 'brick', 'slate');
  // hipped roof, its ridge along the street front's depth; the 24 m block behind (3DBAG, model x' 19 .. 25, z' -6.2 .. 4.2)
  const [x0, x1, z0, z1, m] = [back + 0.6, face - 0.6, zN + 0.3, zS - 0.3, (zN + zS) / 2], ridge = 25.95, A: V3 = [x0 + 6, ridge, m], B: V3 = [x1 - 6, ridge, m], c: V3[] = [[x0, eave + 0.02, z0], [x1, eave + 0.02, z0], [x1, eave + 0.02, z1], [x0, eave + 0.02, z1]], up: V3 = [0, 1, 0];
  mm.quad('slate', c[0], c[1], B, A, up); mm.quad('slate', c[3], c[2], B, A, up); mm.tri('slate', c[1], c[2], B, up); mm.tri('slate', c[0], c[3], A, up);
  prism(mm, [[18.9, -6.2], [25.3, -6.2], [25.3, 4.2], [18.9, 4.2]], 0, 24.2, 'brick', 'slate');
  mm.flush(b);
  keizersgracht(b, [line, zS], [line, zN]);
}

export function buildFelixMeritis(_w: number, _d: number, b: BuildingTools) {
  buildFrontHouse(b);
  const m = new NativeMesh();
  buildHall(m);
  buildCourtAndRear(m);
  m.flush(b);
  prinsengracht471(b, nativeToModel([-49.0, -5.3]), nativeToModel([-49.4, 0.4]), 14.35);
  prinsengracht473(b, nativeToModel([-49.4, 0.4]), nativeToModel([-49.6, 6.1]), REAR_H);
}
