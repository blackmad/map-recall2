/**
 * Academie voor Theater en Dans, Jodenbreestraat 3 (BAG pand 0363100012185844). Native frame: x east, z south, metres,
 * y up from the street; massing from the BAG ring and the AHN/3DBAG roof regions in academie-theater-dans-footprints.json.
 *
 * Rebuilt 2026-12-05 after the user's ride shot (user-shots/2026-12-05/academie-theater-dans-aerial.png) against the
 * photos listed in academie-theater-dans-inventory.json (Commons, CC BY-SA; Gemeente Amsterdam panoramas, CC BY 4.0):
 *  - Jodenbreestraat front (ring 26..35): a 6 m colonnade of round pilotis under a white fascia carrying the black
 *    "Academie voor Theater en Dans" lettering, a two-tier glazed foyer with a mahogany band behind it; above, a glass
 *    corner box of storey ribbons that wraps the rounded west end, a white pier, a framed curtain grid, then the white
 *    rendered wing with ribbon and punched windows on a two-storey brick base, a dark glazed stair slot and a brick
 *    corner block.
 *  - SE flank (35..39): brick with punched windows, grey service doors on a granite plinth, a glazed stair strip.
 *  - Canal side (39..62): brick bays between piers, a granite plinth in the water with louvres, a white concrete grid of
 *    three windows per bay over four storeys, French balcony rails, a white cornice under the metal barrel roof.
 *  - Northwest (62..81, 0..26): the brick end of the canal wing with three bays of doors and louvres, the dark glazed
 *    stair tower, and a grey-glass ribbon wall on a glazed ground storey.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {openTopPrism} from './house-geometry';
import {disc, ledgeStrip, poly, slab, type Frame} from './nearbar-kit';
import {raisedLettering} from './ornament-kit';
import {curtainGrid, divisions, punchedWindows, ribbonStoreys, roundColumns, twoTierShopfront, type Col} from './glazing-systems-kit';
import source from './academie-theater-dans-footprints.json';

type P2 = [number, number];
type FR = {f: Frame; len: number};
type Add = BuildingTools['add'];
type RoofFit = {id: number; rings: number[][][]; a: number; b: number; c: number; low: number; bodyTop: number};

const RING = source.localRing as P2[];
/** Heights: the colonnade/foyer storey, the fascia top (first upper storey), the upper storey pitch, the terrace datum. */
const H = {ground: 6.0, fascia: 7.8, storey: 3.1, terrace: 21.4, browTop: 26.4};
/** The foyer glazing stands this far behind the front and the rounded west end, from the street corner to u = 24.4. */
const INSET = 1.45, COLONNADE_END_U = 24.4, ARC_CENTRE = new T.Vector2(-25.9, 3.8);
/** Roof regions whose shell stops at their lowest roof vertex (whole closed storeys) and those without roof skirts. */
const FULL_HEIGHT = [0, 3, 6, 9], HIGH = [2, 7, 12], NO_SKIRT = [2, 7, 10, 12], METAL_ROOF = [12, 13];

const v2 = (p: number[]) => new T.Vector2(p[0], p[1]);
const STREET_A = v2(RING[26]), STREET_B = v2(RING[35]);
const ST = STREET_B.clone().sub(STREET_A).normalize(), SN = new T.Vector2(-ST.y, ST.x);
const streetU = (p: T.Vector2) => p.clone().sub(STREET_A).dot(ST);
const streetV = (p: T.Vector2) => p.clone().sub(STREET_A).dot(SN);

function geometry(positions: number[], role: string, part?: number) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.computeVertexNormals();
  g.userData.role = role;
  if (part !== undefined) g.userData.surveyPart = part;
  return g;
}

/** Frame from a to b, outward normal (-t.z, t.x) (the ring's outside), pushed `off` metres out. */
function frameAB(a: P2, b: P2, off = 0): FR {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), t: P2 = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], n: P2 = [-t[1], t[0]];
  return {f: {origin: [a[0] + n[0] * off, a[1] + n[1] * off], tangent: t, n}, len};
}
const edge = (i: number, j: number, off = 0) => frameAB(RING[i], RING[j], off);
const at = (F: FR, t: number, out = 0): P2 => [F.f.origin[0] + F.f.tangent[0] * t + F.f.n[0] * out, F.f.origin[1] + F.f.tangent[1] * t + F.f.n[1] * out];
const xz = (p: T.Vector2): P2 => [p.x, p.y];

/** Ground-storey plan: the front up to the colonnade end and the rounded west end pulled in behind the pilotis. */
function insetPoint(p: T.Vector2): T.Vector2 {
  if (p.x < STREET_A.x && p.y > -1 && p.y < 9) return p.clone().add(p.clone().sub(ARC_CENTRE).normalize().multiplyScalar(-INSET));
  const u = streetU(p), v = streetV(p);
  return v > -1.0 && u > -4 && u < COLONNADE_END_U ? p.clone().addScaledVector(SN, -INSET) : p.clone();
}
/** Inset a ring, adding the two corner points where an edge crosses the colonnade end. */
function insetRing(r: T.Vector2[]): T.Vector2[] {
  const out: T.Vector2[] = [];
  for (let i = 0; i < r.length; i++) {
    const p = r[i], q = r[(i + 1) % r.length], u = streetU(p), w = streetU(q);
    out.push(insetPoint(p));
    if ((u < COLONNADE_END_U) !== (w < COLONNADE_END_U) && Math.abs(w - u) > .1) {
      const m = p.clone().lerp(q, (COLONNADE_END_U - u) / (w - u)), s = u < COLONNADE_END_U ? 1 : -1;
      out.push(insetPoint(m.clone().addScaledVector(ST, -.001 * s)));
      out.push(insetPoint(m.clone().addScaledVector(ST, .001 * s)));
    }
  }
  return out;
}

function shapeOf(rings: T.Vector2[][]) {
  const s = new T.Shape(rings[0]);
  for (const r of rings.slice(1)) s.holes.push(new T.Path(r));
  return s;
}
function clip(r: T.Vector2[], test: (p: T.Vector2) => number) {
  const out: T.Vector2[] = [];
  for (let i = 0; i < r.length; i++) {
    const p = r[i], q = r[(i + 1) % r.length], a = test(p), b = test(q);
    if (a >= 0) out.push(p);
    if ((a >= 0) !== (b >= 0)) out.push(p.clone().lerp(q, a / (a - b)));
  }
  return out;
}
function inside(p: T.Vector2, r: number[][]) {
  let hit = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const a = r[i], b = r[j];
    if ((a[2] > p.y) !== (b[2] > p.y) && p.x < (b[0] - a[0]) * (p.y - a[2]) / (b[2] - a[2]) + a[0]) hit = !hit;
  }
  return hit;
}

/** Least-squares plane through a measured roof region; throws if the region is not planar within 12 cm. */
function fitRoof(id: number, region: {rings: number[][][]}): RoofFit {
  const ps = region.rings.flat(), n = ps.length, c = ps.reduce((s, p) => s.map((v, i) => v + p[i] / n), [0, 0, 0]);
  let xx = 0, zz = 0, xz2 = 0, xy = 0, zy = 0;
  for (const p of ps) { const x = p[0] - c[0], z = p[2] - c[2], y = p[1] - c[1]; xx += x * x; zz += z * z; xz2 += x * z; xy += x * y; zy += z * y; }
  const det = xx * zz - xz2 * xz2;
  if (det < 1e-8) throw new Error('Degenerate measured roof');
  const a = (xy * zz - zy * xz2) / det, b = (zy * xx - xy * xz2) / det, plane = (p: number[]) => c[1] + a * (p[0] - c[0]) + b * (p[2] - c[2]);
  const residual = Math.max(...ps.map(p => Math.abs(p[1] - plane(p))));
  if (residual > .12) throw new Error(`Nonplanar roof ${id}: ${residual}`);
  const rings = region.rings.map(r => r.map(p => [p[0], plane(p), p[2]]));
  const low = Math.min(...rings.flat().map(p => p[1]));
  // Source roof subdivisions do not imply closed storeys beneath all their edges.
  const bodyTop = FULL_HEIGHT.includes(id) ? low : Math.min(low, H.terrace);
  return {id, rings, a, b, c: c[1] - a * c[0] - b * c[2], low, bodyTop};
}

/** Height of the closed wall at plan point (x, z): the roof plane where the region has skirts, else its shell top. */
function wallTopAt(fits: RoofFit[], x: number, z: number): number {
  const p = new T.Vector2(x, z);
  let best = -Infinity;
  for (const r of fits) {
    if (!inside(p, r.rings[0]) || r.rings.slice(1).some(h => inside(p, h))) continue;
    best = Math.max(best, NO_SKIRT.includes(r.id) ? r.bodyTop : r.a * x + r.b * z + r.c);
  }
  return best;
}
/** Lowest wall top over [t0, t1] along a frame, probed half a metre inside the wall. */
function frameTop(fits: RoofFit[], F: FR, t0 = 0, t1 = F.len) {
  let top = Infinity;
  for (const t of divisions(t0 + .2, t1 - .2, 1)) {
    const [x, z] = at(F, t, -.5), y = wallTopAt(fits, x, z);
    if (Number.isFinite(y)) top = Math.min(top, y);
  }
  return Number.isFinite(top) ? top : H.terrace;
}

// ---------------------------------------------------------------- massing (survey logic kept; colonnade datum 6.0 m)

/** Index of the BAG ring edge that plan point (x, z) lies on within 35 cm, or -1. */
function bagEdgeAt(x: number, z: number): number {
  for (let i = 0; i < RING.length; i++) {
    const a = RING[i], b = RING[(i + 1) % RING.length], dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz;
    if (L < 1e-6) continue;
    const k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L));
    if (Math.hypot(x - a[0] - k * dx, z - a[1] - k * dz) < .35) return i;
  }
  return -1;
}
/**
 * Wall material by BAG edge and height (photos): the canal wing, the SE flank, the brick corner block and the north end
 * of the northwest side are brick to the top; the white wing (edges 29, 30) has a two-storey brick base; the rest is
 * white render.
 */
function wallColour(x: number, z: number, y: number): Col {
  const i = bagEdgeAt(x, z);
  if (i === 29 || i === 30) return y < H.fascia ? 'brick' : 'white';
  return i >= 34 && i <= 76 ? 'brick' : 'white';
}
/** Split triangles into brick and white by their centroid; level triangles (caps) stay white unless `dropCaps`. */
function paintTriangles(add: Add, positions: ArrayLike<number>, role: string, part?: number, dropCaps = false) {
  const groups = new Map<Col, number[]>();
  for (let i = 0; i + 9 <= positions.length; i += 9) {
    const ys = [positions[i + 1], positions[i + 4], positions[i + 7]], level = Math.max(...ys) - Math.min(...ys) < 1e-4;
    if (level && dropCaps) continue;
    const cx = (positions[i] + positions[i + 3] + positions[i + 6]) / 3, cz = (positions[i + 2] + positions[i + 5] + positions[i + 8]) / 3;
    const c = level ? 'white' : wallColour(cx, cz, (ys[0] + ys[1] + ys[2]) / 3);
    if (!groups.has(c)) groups.set(c, []);
    const g = groups.get(c)!;
    for (let k = 0; k < 9; k++) g.push(positions[i + k]);
  }
  for (const [c, pos] of groups) add(geometry(pos, role, part), c);
}
/** Open-top prism painted brick or white per wall; `dropCaps` drops its bottom cap (a split above the soffit). */
function paintedPrism(add: Add, shape: T.Shape, y0: number, y1: number, role: string, part?: number, dropCaps = false) {
  const g = openTopPrism(shape, y0, y1);
  paintTriangles(add, g.getAttribute('position').array, role, part, dropCaps);
  g.dispose();
}

function regionMassing(add: Add, fit: RoofFit) {
  const rings = fit.rings.map(r => r.map(p => new T.Vector2(p[0], p[2]))), id = fit.id;
  paintedPrism(add, shapeOf(rings.map(insetRing)), 0, H.ground, 'ground-inset-shell');
  // The upper shell is split at the fascia so the white wing's brick base can stop there.
  paintedPrism(add, shapeOf(rings), H.ground, H.fascia, 'massing-shell', id);
  paintedPrism(add, shapeOf(rings), H.fascia, fit.bodyTop, 'massing-shell', id, true);
  if (HIGH.includes(id)) recessedCore(add, rings, fit.low);
  const flat = fit.rings.flat(), top: number[] = [], skirts: number[] = [];
  for (const tri of T.ShapeUtils.triangulateShape(rings[0], rings.slice(1))) {
    const p = tri.map(i => new T.Vector3(...flat[i] as [number, number, number]));
    const area = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0]));
    // Remove centimetre-wide numerical triangulation remnants before quantization.
    const span = Math.max(p[0].distanceTo(p[1]), p[1].distanceTo(p[2]), p[2].distanceTo(p[0]));
    if (Math.abs(area.y) / span < .02) continue;
    if (area.y < 0) [p[1], p[2]] = [p[2], p[1]];
    for (const q of p) top.push(q.x, q.y, q.z);
  }
  if (!NO_SKIRT.includes(id)) for (const r of fit.rings) for (let i = 0; i < r.length; i++) {
    const p = r[i], q = r[(i + 1) % r.length], lo = fit.low;
    skirts.push(p[0], lo, p[2], q[0], lo, q[2], q[0], q[1], q[2], p[0], lo, p[2], q[0], q[1], q[2], p[0], p[1], p[2]);
  }
  if (HIGH.includes(id)) {
    const underside: number[] = [];
    for (let i = 0; i < top.length; i += 9) for (const j of [0, 2, 1]) underside.push(top[i + 3 * j], top[i + 3 * j + 1] - .08, top[i + 3 * j + 2]);
    add(geometry(underside, 'cantilever-underside'), 'dark');
  }
  add(geometry(top, 'survey-roof', id), METAL_ROOF.includes(id) ? 'copper' : 'stone');
  paintTriangles(add, skirts, 'roof-skirt', id);
}

/** Dark recessed core under the high roofs, held back 2.5 m and behind the terrace and the front's first 15 m. */
function recessedCore(add: Add, rings: T.Vector2[][], low: number) {
  const centre = rings[0].reduce((a, p) => a.add(p), new T.Vector2()).divideScalar(rings[0].length);
  const pulled = rings.map(r => r.map(p => p.clone().add(p.clone().sub(centre).normalize().multiplyScalar(-2.5))));
  const core = pulled.map(r => clip(clip(r, p => streetU(p) - 15), p => -7 - streetV(p)));
  const g = openTopPrism(shapeOf(core), H.terrace, low - .10);
  g.userData.role = 'recessed-upper-core'; add(g, 'dark');
}

/** True when plan point p lies on ring within 5 cm. */
function onRing(p: number[], ring: number[][]) {
  return ring.some((a, i) => {
    const b = ring[(i + 1) % ring.length], ab = new T.Vector2(b[0] - a[0], b[2] - a[2]), ap = new T.Vector2(p[0] - a[0], p[2] - a[2]), L = ab.lengthSq();
    if (L < 1e-9) return ap.length() < .05;
    const k = Math.max(0, Math.min(1, ap.dot(ab) / L));
    return ap.sub(ab.multiplyScalar(k)).length() < .05;
  });
}

/**
 * The measured 26-28 m roofs 2/7/12 reach the northwest end (3DBAG), but the recessed core below them stops at u = 15,
 * so their northwest edges hung over nothing and riders saw the dark underside through a gap (user note 44bb1126).
 * Close every northwest edge (both ends u < 15) that is not shared between the three high roofs or closed by the corner
 * brow, from the higher of the terrace datum and the neighbouring measured region up to the roof.
 */
function northwestUpperWall(add: Add, fits: RoofFit[]) {
  const high = fits.filter(r => HIGH.includes(r.id)), uOf = (p: number[]) => streetU(new T.Vector2(p[0], p[2]));
  const out: number[] = [];
  for (const r of high) {
    const ring = r.rings[0];
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i], q = ring[(i + 1) % ring.length];
      if (Math.hypot(q[0] - p[0], q[2] - p[2]) < .05 || uOf(p) >= 15 || uOf(q) >= 15 || (r.id === 2 && i >= ring.length - 2)) continue;
      if (high.some(o => o !== r && onRing(p, o.rings[0]) && onRing(q, o.rings[0]))) continue;
      let base = H.terrace;
      for (const [k, o] of source.roofRegions.entries()) {
        if (!HIGH.includes(k) && onRing(p, o.rings[0]) && onRing(q, o.rings[0])) base = Math.max(base, ...o.rings[0].map(v => v[1]));
      }
      if (base >= Math.min(p[1], q[1]) - .05) continue;
      out.push(p[0], base, p[2], q[0], base, q[2], q[0], q[1], q[2], p[0], base, p[2], q[0], q[1], q[2], p[0], p[1], p[2]);
    }
  }
  add(geometry(out, 'northwest-upper-wall'), 'white');
}

/** White corner brow closing only the principal upper edges of roof 2 at the rounded west end; the terrace stays open. */
function cornerRoofBrow(add: Add, fits: RoofFit[]) {
  const ring = fits.find(r => r.id === 2)!.rings[0], y = H.terrace;
  for (const [a, b] of [[ring[ring.length - 1], ring[0]], [ring[ring.length - 2], ring[ring.length - 1]]]) {
    add(geometry([a[0], y, a[2], b[0], y, b[2], b[0], b[1], b[2], a[0], y, a[2], b[0], b[1], b[2], a[0], a[1], a[2]], 'principal-corner-brow'), 'white');
  }
}

/**
 * Bounded roof 14 is a rooftop equipment enclosure, not a whole-building height. Its support datum comes from the
 * matching adjacent measured roof 7 vertices (26.79-27.04 m), rather than the facade or equipment maximum.
 */
function equipmentEnclosure(add: Add, fits: RoofFit[]) {
  const ring = fits.find(r => r.id === 14)!.rings[0], adjacent = source.roofRegions[7].rings.flat();
  const d = (p: number[], q: number[]) => Math.hypot(q[0] - p[0], q[2] - p[2]);
  const bed = ring.map(p => [p[0], adjacent.reduce((best, q) => d(p, q) < d(p, best) ? q : best, adjacent[0])[1], p[2]]);
  const sides: number[] = [];
  for (let i = 0; i < bed.length; i++) {
    const j = (i + 1) % bed.length;
    for (const p of [bed[i], bed[j], ring[j], bed[i], ring[j], ring[i]]) sides.push(...p);
  }
  add(geometry(sides, 'equipment-enclosure'), 'white');
  const support: number[] = [];
  for (const tri of T.ShapeUtils.triangulateShape(bed.map(p => new T.Vector2(p[0], p[2])), [])) {
    const vs = tri.map(i => new T.Vector3(...bed[i] as [number, number, number]));
    if (vs[1].clone().sub(vs[0]).cross(vs[2].clone().sub(vs[0])).y < 0) [vs[1], vs[2]] = [vs[2], vs[1]];
    for (const p of vs) support.push(p.x, p.y, p.z);
  }
  add(geometry(support, 'equipment-support-bed'), 'stone');
}

/** Solar field from the PDOK orthophoto on the high roofs; photo-guided spacing, no claim of an exact panel count. */
function solarField(add: Add, fits: RoofFit[]) {
  for (let u = 8; u < 65; u += 1.85) for (let v = -9; v > -34; v -= 1.3) {
    const centre = STREET_A.clone().addScaledVector(ST, u).addScaledVector(SN, v);
    const corners = [[-.81, -.55], [.81, -.55], [.81, .55], [-.81, .55]].map(([x, z]) => centre.clone().addScaledVector(ST, x).addScaledVector(SN, z));
    const roof = fits.find(r => HIGH.includes(r.id) && corners.every(p => inside(p, r.rings[0]) && !r.rings.slice(1).some(h => inside(p, h))));
    if (!roof) continue;
    const pos: number[] = [];
    for (const i of [0, 2, 1, 0, 3, 2]) { const p = corners[i]; pos.push(p.x, roof.a * p.x + roof.b * p.y + roof.c + .045, p.y); }
    add(geometry(pos, 'solar-panel'), 'blue');
  }
}

/** Low metal balustrade on the 21.4 m front terrace strip. */
function terraceRail(add: Add) {
  const tube = (a: T.Vector3, b: T.Vector3, r = .025) => {
    const d = b.clone().sub(a), g = new T.CylinderGeometry(r, r, d.length(), 8);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()));
    const c = a.clone().add(b).multiplyScalar(.5); g.userData.role = 'terrace-rail'; add(g, 'frame', c.x, c.y, c.z);
  };
  const railAt = (u: number, y: number) => { const p = STREET_A.clone().addScaledVector(ST, u).addScaledVector(SN, -1); return new T.Vector3(p.x, y, p.y); };
  for (const y of [21.95, 22.45]) tube(railAt(1, y), railAt(14, y));
  for (let u = 1; u <= 14; u += 1.3) tube(railAt(u, H.terrace), railAt(u, 22.45));
}

// ---------------------------------------------------------------- Jodenbreestraat front

/**
 * Arc chords of the rounded west end (every fourth ring point), optionally on the ground-storey inset line. Each chord
 * is pushed out to the outermost ring point it spans (the arc bulges up to 9 cm past a chord), so glass laid on the
 * chord is never inside the curved shell.
 */
function arcChords(insetGround: boolean): FR[] {
  const out: FR[] = [];
  const pt = (k: number) => insetGround ? insetPoint(v2(RING[k])) : v2(RING[k]);
  for (let i = 0; i < 26; i += 4) {
    const j = Math.min(26, i + 4), F = frameAB(xz(pt(i)), xz(pt(j)));
    let bulge = 0;
    for (let k = i + 1; k < j; k++) { const p = pt(k); bulge = Math.max(bulge, (p.x - F.f.origin[0]) * F.f.n[0] + (p.y - F.f.origin[1]) * F.f.n[1]); }
    out.push(frameAB(xz(pt(i)), xz(pt(j)), bulge + .01));
  }
  return out;
}

/** The white screen wall above the terrace: from 21.4 m to the brow line (26.4 m less 1.5 % of u), 10 cm thick. */
function brow(b: BuildingTools, F: FR, t0: number, t1: number, u0: number) {
  const top = (t: number) => H.browTop - .015 * (u0 + t) - H.terrace;
  poly(b, F.f, 0, H.terrace, [[t0, 0], [t1, 0], [t1, top(t1)], [t0, top(t0)]], .1, 'white', -.1);
}

/** Corner glass box: storey ribbons with pale metal spandrels, light mullions and scattered dark casements. */
function cornerGlassBox(b: BuildingTools, F: FR, t0: number, t1: number) {
  ribbonStoreys(b, F.f, {t0, t1, y0: H.fascia, storeyH: H.storey, storeys: 6, spandrelH: .5, mullionPitch: 2.45, topY: 25.6,
    glass: 'glass', mullion: 'stone', spandrel: 'stone', casement: {every: 3, col: 'frame', w: 1.1, h: 1.5}});
}

/** Colonnade storey: two-tier foyer glazing with a mahogany band on the inset line, pilotis on the front line. */
function colonnade(b: BuildingTools, FA: FR) {
  const shop = {plinthH: .35, lowerH: 2.75, bandH: .7, upperH: 1.85, lowerPitch: 1.7, upperPitch: 1.35,
    glass: 'glass' as Col, frame: 'frame' as Col, band: 'bronze' as Col, plinth: 'bronze' as Col};
  const insetFront: Frame = {...FA.f, origin: at(FA, 0, -INSET + .06)};
  twoTierShopfront(b, insetFront, {...shop, t0: .2, t1: COLONNADE_END_U - .1, doors: [{t: 11.5, w: 1.9, col: 'dark'}, {t: 20.5, w: 1.6, col: 'dark'}]});
  for (const C of arcChords(true)) twoTierShopfront(b, C.f, {...shop, t0: 0, t1: C.len, lowerPitch: 9, upperPitch: 9});
  const posts: P2[] = [4.4, 9.2, 14.0, 18.8, 23.6].map(u => at(FA, u, -.35));
  for (const i of [3, 13, 23]) {
    const p = v2(RING[i]);
    posts.push(xz(p.clone().add(p.clone().sub(ARC_CENTRE).normalize().multiplyScalar(-.35))));
  }
  roundColumns(b, posts, 0, H.ground, .27, 'stone');
}

/** Black stroke lettering and the round logo on the fascia over the colonnade. */
function fasciaLettering(b: BuildingTools, FA: FR) {
  const y = (H.ground + H.fascia) / 2;
  const text = raisedLettering({text: 'ACADEMIE VOOR THEATER EN DANS', heightM: .78, maxWidthM: 18.5, depthM: .04});
  const [x, z] = at(FA, 1.7 + text.widthM / 2);
  text.geometry.userData.role = 'fascia-lettering';
  b.add(text.geometry, 'slate', x, y, z, Math.atan2(FA.f.n[0], FA.f.n[1]));
  disc(b, FA.f, .95, y, .3, .05, 'slate');
}

/** White rendered wing: ribbon windows by the grid, punched windows beyond, on a two-storey brick base. */
function whiteWing(b: BuildingTools, F: FR, ribbonT: [number, number] | null, punchedFrom: number) {
  ledgeStrip(b, F.f, F.len / 2, H.fascia - .12, F.len, .12, .12, 'stone');
  const shopTs = divisions(1.6, F.len - 1.6, 4.4), firstTs = divisions(1.2, F.len - 1.2, 3.3);
  const shopMids = shopTs.slice(0, -1).map((t, i) => (t + shopTs[i + 1]) / 2);
  punchedWindows(b, F.f, {ts: shopMids, ys: [.45], w: 3.0, h: 2.75, glass: 'glass', frame: 'frame', transomAt: .78});
  punchedWindows(b, F.f, {ts: firstTs, ys: [4.25], w: 1.9, h: 1.75, glass: 'glass', frame: 'frame', split: true});
  const rows = [0, 1, 2, 3].map(k => H.fascia + .85 + k * H.storey);
  if (ribbonT) {
    const w = ribbonT[1] - ribbonT[0];
    punchedWindows(b, F.f, {ts: [(ribbonT[0] + ribbonT[1]) / 2], ys: rows, w, h: 1.45, glass: 'glass', frame: 'frame', split: true, sill: 'stone'});
  }
  punchedWindows(b, F.f, {ts: divisions(punchedFrom, F.len - 1.0, 2.7), ys: rows, w: 1.3, h: 1.5, glass: 'glass', frame: 'frame', sill: 'stone'});
}

/** Brick corner block at the east end of the front: three dark-framed windows per storey over six storeys. */
function brickBlock(b: BuildingTools, F: FR, top: number) {
  const ys = [1.1, 4.5, 7.9, 11.0, 14.1, 17.2].filter(y => y + 2.2 < top);
  punchedWindows(b, F.f, {ts: [2.4, 5.6, 8.8], ys, w: 1.7, h: 1.9, glass: 'glass', frame: 'frame', split: true});
}

function jodenbreestraatFront(b: BuildingTools, fits: RoofFit[]) {
  const FA = edge(26, 27), FB = edge(29, 30), FC = edge(30, 31), FD = edge(34, 35), slot = edge(32, 33);
  // Upper storeys on the main front: screen brow, corner glass box, white pier, framed curtain grid.
  brow(b, FA, 0, FA.len, 0);
  cornerGlassBox(b, FA, 0, 9.8);
  curtainGrid(b, FA.f, {t0: 13.0, t1: 24.0, y0: H.fascia, y1: 25.0, colPitch: 1.55, rowYs: [1, 2, 3, 4, 5].map(k => H.fascia + k * H.storey),
    glass: 'glass', frame: 'stone', floorBand: {h: .42, col: 'white'}});
  colonnade(b, FA);
  fasciaLettering(b, FA);
  whiteWing(b, FB, [1.0, 5.0], 6.8);
  whiteWing(b, FC, null, 1.4);
  // Dark glazed stair slot in the notch between the wing and the brick corner block.
  curtainGrid(b, slot.f, {t0: .1, t1: slot.len - .1, y0: .3, y1: frameTop(fits, slot) - .4, colPitch: 1.7,
    rowYs: divisions(.3, 20, 1.55).slice(1, -1), glass: 'glass', frame: 'frame'});
  brickBlock(b, FD, frameTop(fits, FD));
}

/** Rounded west end above the colonnade: the corner glass box wraps it under a 5 m screen brow. */
function westEnd(b: BuildingTools) {
  for (const C of arcChords(false)) {
    poly(b, C.f, 0, H.terrace, [[0, 0], [C.len, 0], [C.len, 5], [0, 5]], .1, 'white', -.1);
    cornerGlassBox(b, C, 0, C.len);
  }
}

// ---------------------------------------------------------------- the other walls

/** SE flank: brick, punched windows, grey service doors on a granite plinth, a glazed stair strip. */
function southeastFlank(b: BuildingTools, fits: RoofFit[]) {
  const F = edge(35, 39), slotT: [number, number] = [25.5, 28.3], slotMid = (slotT[0] + slotT[1]) / 2;
  slab(b, F.f, F.len / 2, 0, F.len, .5, .12, 'concrete');
  slab(b, F.f, 8.5, .5, 14, 3.1, .1, 'stone');
  for (const t of divisions(1.5, 15.5, 1.75)) ledgeStrip(b, F.f, t, .5, .05, 3.1, .14, 'frame');
  ribbonStoreys(b, F.f, {t0: slotT[0], t1: slotT[1], y0: 3.6, storeyH: 3.2, storeys: 5, spandrelH: .9, mullionPitch: 3, topY: 19.6,
    glass: 'glass', mullion: 'frame', spandrel: 'white'});
  const ts = [...divisions(2.2, 15.5, 3.3), ...divisions(17.5, F.len - 2, 3.0).filter(t => Math.abs(t - slotMid) > 2.6)];
  for (const t of ts) {
    const top = frameTop(fits, F, t - 1, t + 1) - .3, ys = [4.3, 7.5, 10.7, 13.9, 17.1].filter(y => y + 2 < top);
    punchedWindows(b, F.f, {ts: [t], ys, w: 1.75, h: 1.6, glass: 'glass', frame: 'frame', split: true});
  }
}

/** Canal bay between brick piers: louvres in the granite plinth, a white concrete grid of 3 x 4 windows, a cornice. */
function canalBay(b: BuildingTools, F: FR, top: number) {
  const m = .7, post = .38, y0 = 3.2, storeyH = 3.9, sill = .6, inner = F.len - 2 * m, winW = (inner - 4 * post) / 3;
  const ys = [0, 1, 2, 3].map(k => y0 + k * storeyH).filter(y => y + storeyH < top + .2);
  if (!ys.length) return;
  const gridTop = ys[ys.length - 1] + storeyH, ts = [0, 1, 2].map(k => m + post + winW / 2 + k * (winW + post));
  for (const y of ys) slab(b, F.f, F.len / 2, y, inner, sill, .14, 'white');
  for (let k = 0; k < 4; k++) slab(b, F.f, m + post / 2 + k * (winW + post), y0, post, gridTop - y0, .14, 'white');
  punchedWindows(b, F.f, {ts, ys: ys.map(y => y + sill + .08), w: winW - .16, h: storeyH - sill - .2, glass: 'glass', frame: 'frame', split: true, transomAt: .72});
  // French balcony rails on the middle storeys.
  for (const y of ys.slice(1, 3)) for (const t of ts) for (const ry of [.15, .95]) ledgeStrip(b, F.f, t, y + sill + ry, winW - .3, .05, .22, 'frame');
  slab(b, F.f, F.len / 2, Math.min(gridTop, top - .1) - .45, inner, .45, .22, 'white');
  for (const t of divisions(1.6, F.len - 1.6, 2.8)) slab(b, F.f, t, 1.4, 1.7, .45, .2, 'dark');
}

function canalSide(b: BuildingTools, fits: RoofFit[]) {
  for (let i = 39; i < 62; i++) {
    const F = edge(i, i + 1);
    if (F.len < .1) continue;
    const top = frameTop(fits, F);
    slab(b, F.f, F.len / 2, 0, F.len, 3.2, .12, 'concrete');
    if (F.len > 8) canalBay(b, F, top);
  }
}

/** Northwest: brick end of the canal wing, the dark glazed stair tower, the grey-glass ribbon wall. */
function northwestSide(b: BuildingTools, fits: RoofFit[]) {
  for (let i = 62; i < 77; i++) {
    const F = edge(i, i + 1);
    if (F.len < .1) continue;
    if (F.len < 2) continue;
    punchedWindows(b, F.f, {ts: [F.len / 2], ys: [.35], w: 1.5, h: 2.4, glass: 'glass', frame: 'frame', split: true});
    slab(b, F.f, F.len / 2, 3.1, 1.6, 1.0, .12, 'dark');
  }
  const corner = edge(62, 63);
  slab(b, corner.f, corner.len / 2, 0, corner.len, 3.2, .12, 'concrete');
  for (const [i, j] of [[77, 78], [78, 79], [79, 80]]) {
    const F = edge(i, j);
    const top = frameTop(fits, F) - .3;
    curtainGrid(b, F.f, {t0: .05, t1: F.len - .05, y0: .3, y1: top, colPitch: 1.25, rowYs: divisions(.3, top, 1.6).slice(1, -1), glass: 'glass', frame: 'frame'});
  }
  const W = edge(80, 81), top = frameTop(fits, W, 1, W.len - 4);
  ribbonStoreys(b, W.f, {t0: .9, t1: W.len - 1.6, y0: H.ground, storeyH: H.storey, storeys: 5, spandrelH: .55, mullionPitch: 1.5, topY: top - .5,
    glass: 'glass', mullion: 'frame', spandrel: 'frame'});
  // The ground storey of this face stands on the BAG line except its last metres, which turn into the colonnade.
  twoTierShopfront(b, W.f, {t0: .6, t1: W.len - 3.5, plinthH: .3, lowerH: 2.8, bandH: .5, upperH: 2.0, lowerPitch: 1.8, upperPitch: 1.5,
    glass: 'glass', frame: 'frame', band: 'frame', plinth: 'concrete'});
}

/** Glazed rooftop pavilion over the stair tower (measured roof 10): framed glass on its open faces. */
function pavilion(b: BuildingTools) {
  const ring = source.roofRegions[10].rings[0];
  for (const i of [3, 4, 6]) {
    const a = ring[i], c = ring[(i + 1) % ring.length], F = frameAB([a[0], a[2]], [c[0], c[2]]);
    curtainGrid(b, F.f, {t0: 0, t1: F.len, y0: H.terrace + .05, y1: 25.0, colPitch: 1.4, rowYs: [22.6, 23.8], glass: 'glass', frame: 'frame'});
  }
}

export function buildAcademieTheaterDans(_width: number, _depth: number, b: BuildingTools) {
  const add: Add = (...args) => b.add(...args);
  const fits = source.roofRegions.map((region, id) => fitRoof(id, region));
  for (const fit of fits) regionMassing(add, fit);
  northwestUpperWall(add, fits);
  cornerRoofBrow(add, fits);
  equipmentEnclosure(add, fits);
  solarField(add, fits);
  terraceRail(add);
  jodenbreestraatFront(b, fits);
  westEnd(b);
  pavilion(b);
  southeastFlank(b, fits);
  canalSide(b, fits);
  northwestSide(b, fits);
}
