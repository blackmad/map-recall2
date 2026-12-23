import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {letterBoxes} from './figure-kit';
import {geom, type Col} from './modern-front-kit';
import source from './nemo-footprints.json';

/**
 * NEMO Science Museum (Renzo Piano, 1997), a ship's hull in green copper over the mouth of the IJ tunnel.
 * Measured on 22 December 2026 from seventeen panoramas, most of them taken from boats (TMX7316010203-001982, 26 January 2021;
 * TMX7316010203-000353, July 2017; recording_2025-10-01_11-02-55): corners were sighted from three to six of them at once and agree
 * to about half a metre. The outline of the roof edge is the mapped one, its heights are 3DBAG's.
 *  - the bow leans out 12 m over its foot, the sides 4 to 5 m, the south front 4 to 7 m;
 *  - between bow and stern a cut runs to the ground on the west and to 12.4 m on the east;
 *  - a copper box hangs out over the east entrance, a brick tower stands before the south front.
 * Not drawn: the panels of exhibits on the roof terrace, the handrails, the footbridge (a map feature of its own).
 */
type P3 = [number, number, number];
type P2 = [number, number];
/** Two tones of the same patina and the dark joints between the strips; measured in material-slot-tags.ts. */
const SKIN: Col = 'copper', SKIN_LIGHT: Col = 'green', JOINT: Col = 'bronze', BRICK: Col = 'brick', GLASS: Col = 'glass', STEEL: Col = 'frame', GAP: Col = 'pink', ROOF: Col = 'greyBrick', STEPS: Col = 'stone';

const parent = (source.parent.localPolygons[0][0] as number[][]).map(p => [p[0], p[1]] as P2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mix = (a: P3, b: P3, t: number): P3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** Height by distance south of the middle, from the height scan. */
function profile(points: P2[]) {
  return (z: number) => {
    if (z <= points[0][0]) return points[0][1];
    for (let i = 1; i < points.length; i++) if (z <= points[i][0]) return lerp(points[i - 1][1], points[i][1], (z - points[i - 1][0]) / (points[i][0] - points[i - 1][0]));
    return points[points.length - 1][1];
  };
}
const bowTop = profile([[-59, 30.6], [-50, 29.3], [-40, 27.8], [-30, 26.3], [-17, 24.3]]);
const sternTop = profile([[-13, 23.4], [0, 21.3], [10, 19.4], [20, 17.7], [30, 16.1], [40, 14.6], [58, 12.6]]);
/** The bow's lower edge drops a little towards the tip. */
const bowFoot = (z: number) => 7.3 + 0.0625 * Math.min(0, z + 19.5);

/** A line cut into n equal lengths. */
function resample(line: P3[], n: number): P3[] {
  const s = [0];
  for (let i = 1; i < line.length; i++) s.push(s[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][2] - line[i - 1][2]));
  return Array.from({length: n + 1}, (_, k) => {
    const d = s[s.length - 1] * k / n;
    let i = 1;
    while (i < s.length - 1 && s[i] < d) i++;
    return mix(line[i - 1], line[i], (d - s[i - 1]) / Math.max(1e-9, s[i] - s[i - 1]));
  });
}

/** A leaning wall between a foot line and a top line, both running to the viewer's right as seen from outside. */
interface Hull {foot: P3[]; top: P3[]; strips: number}
function hull(foot: P3[], top: P3[], stripM: number): Hull {
  let len = 0;
  for (let i = 1; i < top.length; i++) len += Math.hypot(top[i][0] - top[i - 1][0], top[i][2] - top[i - 1][2]);
  const strips = Math.max(2, Math.round(len / stripM));
  return {foot: resample(foot, strips), top: resample(top, strips), strips};
}
/** A point on the wall: `u` along it, `v` from foot to top, `out` metres in front. */
function at(h: Hull, u: number, v: number, out = 0): P3 {
  const k = Math.min(h.strips - 1, Math.max(0, Math.floor(u * h.strips))), t = u * h.strips - k;
  const lo = mix(h.foot[k], h.foot[k + 1], t), hi = mix(h.top[k], h.top[k + 1], t), p = mix(lo, hi, v);
  const along = new T.Vector3(h.top[k + 1][0] - h.top[k][0] + h.foot[k + 1][0] - h.foot[k][0], 0, h.top[k + 1][2] - h.top[k][2] + h.foot[k + 1][2] - h.foot[k][2]);
  const up = new T.Vector3(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]), n = along.cross(up).normalize();
  return [p[0] + n.x * out, p[1] + n.y * out, p[2] + n.z * out];
}
/** The point on seam `k` between two strips, the same number for number from either side. */
const seam = (h: Hull, k: number, v: number): P3 => mix(h.foot[k], h.top[k], v);
/** Two triangles, seen from the side where a, b, c, d run anticlockwise. */
const quad = (out: number[], a: P3, b: P3, c: P3, d: P3) => out.push(...a, ...b, ...c, ...a, ...c, ...d);
/** A slab standing `out` in front of the wall over a patch of it, with its four edges. */
function patch(v: number[], h: Hull, u0: number, u1: number, v0: number, v1: number, out: number, edges = true) {
  const [a, b, c, d] = [at(h, u0, v0, out), at(h, u1, v0, out), at(h, u1, v1, out), at(h, u0, v1, out)];
  quad(v, a, b, c, d);
  if (!edges) return;
  const [e, f, g, i] = [at(h, u0, v0), at(h, u1, v0), at(h, u1, v1), at(h, u0, v1)];
  quad(v, e, f, b, a); quad(v, f, g, c, b); quad(v, g, i, d, c); quad(v, i, e, a, d);
}

/** One group of small panes: middle along the wall and height, size in metres, panes across and up, modules it falls apart in. */
type Win = [u: number, y: number, w: number, h: number, cols: number, rows: number, modules?: number];
const WEST: Win[] = [
  [0.07, 18.6, 1.6, 1.8, 3, 4], [0.074, 14.8, 1.6, 1.8, 3, 4], [0.075, 10, 1.6, 1.9, 3, 4], [0.078, 6.1, 1.6, 1.9, 3, 4],
  [0.714, 13, 5.8, 3.9, 10, 6, 1], [0.803, 12.6, 2.2, 1.5, 4, 3, 2], [0.86, 12.7, 2.2, 1.5, 4, 3, 2],
  [0.761, 9.5, 2.2, 1.4, 4, 3, 2], [0.82, 9.5, 2.2, 1.4, 4, 3, 2], [0.878, 9.5, 2.2, 1.4, 4, 3, 2], [0.936, 9.5, 2.2, 1.4, 4, 3, 2], [0.656, 5.6, 2.2, 2, 5, 4]];
const EAST: Win[] = [
  [0.382, 13.7, 5.7, 3.3, 10, 6, 1], [0.254, 13.2, 2.1, 1.2, 4, 3, 2], [0.304, 13.2, 2.1, 1.3, 4, 3, 2], [0.283, 10.4, 2.1, 1.2, 4, 3, 2], [0.334, 10.3, 2.1, 1.2, 4, 3, 2],
  [0.08, 10.2, 1.8, 1.3, 4, 3, 2], [0.129, 10.2, 1.8, 1.3, 4, 3, 2], [0.18, 10.2, 2.1, 1.3, 4, 3, 2], [0.105, 7.4, 0.9, 0.5, 2, 1], [0.252, 6.6, 2.2, 1.7, 5, 4], [0.412, 6.6, 2.2, 1.7, 5, 4],
  [0.924, 19.4, 1, 0.8, 2, 1, 2], [0.902, 14.5, 1.7, 1.6, 4, 4], [0.867, 5.6, 1.7, 1.5, 4, 4]];
const SOUTH: Win[] = [[0.116, 9.9, 3.7, 1.8, 9, 3, 3], [0.52, 10, 7.2, 1.8, 15, 3, 5], [0.729, 9.9, 2.4, 1.4, 6, 3, 2], [0.874, 9.8, 3, 1.6, 6, 3, 2]];
/** `u` from the east end of the bow round the tip to its west end. */
const BOW: Win[] = [
  [0.018, 18.2, 1.3, 1.7, 3, 4], [0.047, 18.2, 2.4, 1.6, 6, 4, 2], [0.045, 22.1, 0.6, 1, 1, 2], [0.064, 22, 0.6, 1, 1, 2], [0.142, 21.8, 2.3, 1.2, 6, 3, 3], [0.136, 18, 2.4, 1.5, 6, 4, 2],
  [0.372, 17.5, 2.5, 1.6, 6, 4, 3], [0.427, 17.6, 2.5, 1.6, 6, 4, 3], [0.473, 17.7, 2.5, 1.6, 6, 4, 3], [0.518, 17.7, 2.3, 1.5, 6, 4, 3], [0.557, 17.8, 2.3, 1.5, 6, 4, 3], [0.603, 17.9, 2.5, 1.6, 6, 4, 3], [0.65, 18, 2.5, 1.7, 6, 4, 3],
  [0.37, 13.7, 2.2, 1.4, 6, 3, 2], [0.465, 14, 1.2, 0.9, 3, 2], [0.514, 14, 1.4, 1.3, 3, 3], [0.561, 13.9, 1.3, 0.9, 3, 2], [0.646, 14, 1.3, 1.1, 3, 3],
  [0.374, 9.5, 2.1, 1.4, 6, 3, 2], [0.424, 9.5, 2.3, 1.5, 6, 3, 2], [0.467, 9.6, 2.3, 1.4, 6, 3, 2], [0.512, 9.6, 2, 1.3, 6, 3, 2], [0.557, 9.7, 2, 1.3, 6, 3, 2], [0.61, 9.6, 2.3, 1.4, 6, 3, 2], [0.657, 9.5, 2.3, 1.5, 6, 3, 2],
  [0.876, 22.8, 2.4, 1.2, 6, 3, 3], [0.923, 23, 2.4, 1.2, 6, 3, 3], [0.962, 23.2, 2.2, 1.2, 6, 3, 3], [0.884, 18.8, 2.4, 1.6, 6, 4, 3], [0.958, 18.2, 2.2, 1.6, 6, 4, 3]];

/** Where the sheets of each strip meet, as shares of the height. */
function seams(h: Hull, sheet = 2.6): number[][] {
  return Array.from({length: h.strips}, (_, k) => {
    const rows = Math.max(1, Math.round(Math.hypot(h.top[k][0] - h.foot[k][0], h.top[k][1] - h.foot[k][1], h.top[k][2] - h.foot[k][2]) / sheet)), off = [0, 0.5, 0.25, 0.75][k % 4] / rows;
    return [0, ...Array.from({length: rows}, (_, i) => (i + 1) / rows - off).filter(c => c > 0.02 && c < 0.98), 1];
  });
}
/** A patch closed from its middle. */
function fan(out: number[], edge: P3[]) {
  const mid = edge.reduce((m, p): P3 => [m[0] + p[0] / edge.length, m[1] + p[1] / edge.length, m[2] + p[2] / edge.length], [0, 0, 0] as P3);
  edge.forEach((p, i) => out.push(...mid, ...p, ...edge[(i + 1) % edge.length]));
}
/** A nearly level lid over a ring of points, seen from above or below. */
function lid(out: number[], ring: P3[], up: boolean) {
  for (const t of T.ShapeUtils.triangulateShape(ring.map(p => new T.Vector2(p[0], p[2])), [])) {
    let [p, q, r] = t.map(i => ring[i]);
    if (((q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]) > 0) !== up) [q, r] = [r, q];
    out.push(...p, ...q, ...r);
  }
}
/**
 * Closes the space inside leaning walls that follow one another: the parapet's inner side, a deck `drop` metres under the rim,
 * the underside, and the upright end where the building was cut.
 */
function enclose(b: BuildingTools, walls: Hull[], drop: number, southEdge?: Hull) {
  const foot: P3[] = [], top: P3[] = [], low: P3[] = [], inner: number[] = [], deckV: number[] = [], under: number[] = [], end: number[] = [];
  for (const h of walls) for (let k = foot.length ? 1 : 0; k <= h.strips; k++) {
    const p = seam(h, k, 1 - drop / (h.top[k][1] - h.foot[k][1])), south = h === southEdge || (southEdge && Math.abs(h.top[k][2] - (h.top[k][0] < 0 ? southEdge.top[0][2] : southEdge.top[southEdge.strips][2])) < 0.01);
    foot.push(h.foot[k]); top.push(h.top[k]);
    // half a metre in from the skin: sideways everywhere, and back from the front at the south end or the tip
    low.push([p[0] - Math.sign(p[0]) * 0.4 * Math.min(1, Math.abs(p[0]) / 3), p[1], p[2] + (south ? -0.5 : southEdge ? 0 : 0.4 * Math.max(0, (-p[2] - 40) / 19))]);
  }
  for (let i = 0; i + 1 < top.length; i++) quad(inner, top[i], top[i + 1], low[i + 1], low[i]);
  lid(deckV, low, true); lid(under, foot, false);
  const first = seams(walls[0])[0], last = seams(walls[walls.length - 1]).at(-1)!, a = walls[0], z = walls[walls.length - 1];
  fan(end, [...first.map(v => seam(a, 0, v)), low[0], low[low.length - 1], ...[...last].reverse().map(v => seam(z, z.strips, v))]);
  b.add(geom(inner), 'dark'); b.add(geom(deckV), ROOF); b.add(geom(under), 'dark'); b.add(geom(end), GAP);
}
/** A flat plate: an outline and the same outline `dx` further east or west, closed all round. */
function plate(b: BuildingTools, pts: P3[], dx: number, c: Col) {
  const v: number[] = [], back = pts.map(([x, y, z]): P3 => [x + dx, y, z]);
  fan(v, pts); fan(v, [...back].reverse());
  pts.forEach((p, i) => { const j = (i + 1) % pts.length; quad(v, pts[j], p, back[i], back[j]); });
  b.add(geom(v), c);
}

/** The skin: copper sheets in upright strips, their dark joints, the black rim along the roof and the groups of panes. */
function skin(b: BuildingTools, h: Hull, windows: Win[], sheet = 2.6, joint = 3) {
  const tones: number[][] = [[], []], joints: number[] = [], rim: number[] = [], glass: number[] = [], bars: number[] = [], n = h.strips, cuts = seams(h, sheet);
  for (let k = 0; k < n; k++) {
    // sheets of neighbouring strips are staggered; a fixed pattern of two tones, about one in three the lighter
    const own = cuts[k], u0 = k / n;
    for (let r = 0; r + 1 < own.length; r++) {
      const [lo, hi] = [own[r], own[r + 1]], between = (c: number[] | undefined) => (c ?? []).filter(v => v > lo + 1e-6 && v < hi - 1e-6);
      // the corners of the sheets beside it are corners of this one too, so the skin has no cracks
      const edge = [seam(h, k, lo), seam(h, k + 1, lo), ...between(cuts[k + 1]).map(v => seam(h, k + 1, v)), seam(h, k + 1, hi), seam(h, k, hi), ...between(cuts[k - 1]).reverse().map(v => seam(h, k, v))];
      fan(tones[(k * 7 + r * 5 + ((k * r) % 3)) % 3 ? 0 : 1], edge);
    }
    if (k % joint === 0 && k) { const w = 0.035 / (Math.hypot(h.top[k][0] - h.top[k - 1][0], h.top[k][2] - h.top[k - 1][2]) * n); for (let q = 0; q < 3; q++) patch(joints, h, u0 - w, u0 + w, q / 3 + 0.002, (q + 1) / 3 - 0.002, 0.085, false); }
  }
  for (let k = 0; k < n; k += 2) patch(rim, h, k / n, Math.min(1, (k + 2) / n) - 1e-9, 0.982, 1, 0.12);
  for (const [u, y, w, hh, cols, rows, modules = 1] of windows) {
    const lo = at(h, u, 0), hi = at(h, u, 1), k = Math.min(n - 1, Math.floor(u * n)), v = (y - lo[1]) / (hi[1] - lo[1]);
    const metre = 1 / (n * lerp(Math.hypot(h.foot[k + 1][0] - h.foot[k][0], h.foot[k + 1][2] - h.foot[k][2]), Math.hypot(h.top[k + 1][0] - h.top[k][0], h.top[k + 1][2] - h.top[k][2]), v)), up = 1 / (hi[1] - lo[1]);
    const u0 = u - w / 2 * metre, v0 = v - hh / 2 * up, gap = 0.16, mw = (w - gap * (modules - 1)) / modules;
    for (let m = 0; m < modules; m++) {
      const a = u0 + m * (mw + gap) * metre, bar = 0.05, per = Math.round(cols / modules);
      patch(glass, h, a, a + mw * metre, v0, v0 + hh * up, 0.13, false);
      for (let c = 0; c <= per; c++) { const x = a + (mw - bar) * c / per * metre; patch(bars, h, x, x + bar * metre, v0, v0 + hh * up, 0.2, c === 0 || c === per); }
      for (let r = 0; r <= rows; r++) { const q = v0 + (hh - bar) * r / rows * up; patch(bars, h, a, a + mw * metre, q, q + bar * up, 0.19, r === 0 || r === rows); }
    }
  }
  b.add(geom(tones[0]), SKIN); b.add(geom(tones[1]), SKIN_LIGHT); b.add(geom(joints), JOINT); b.add(geom(rim), 'dark');
  if (glass.length) { b.add(geom(glass), GLASS); b.add(geom(bars), JOINT); }
}

/** The stepped terrace between a west and an east line that run north to south, a closed body of its own. */
function terrace(b: BuildingTools, west: P3[], east: P3[], c: Col) {
  const v: number[] = [], n = west.length - 1, thick = 0.4, low = (p: P3): P3 => [p[0], p[1] - thick, p[2]], step = (p: P3, y: number): P3 => [p[0], y, p[2]];
  for (let i = 0; i < n; i++) {
    const [a, d, p, q] = [west[i], east[i], step(west[i + 1], west[i][1]), step(east[i + 1], east[i][1])];
    quad(v, a, p, q, d); quad(v, p, west[i + 1], east[i + 1], q);
    quad(v, low(west[i + 1]), low(a), low(d), low(east[i + 1]));
    fan(v, [low(a), low(west[i + 1]), west[i + 1], p, a]); fan(v, [low(east[i + 1]), low(d), d, q, east[i + 1]]);
  }
  quad(v, east[0], west[0], low(west[0]), low(east[0])); quad(v, west[n], east[n], low(east[n]), low(west[n]));
  b.add(geom(v), c);
}
/** A closed upright block on a plan that runs anticlockwise seen from above. */
function block(b: BuildingTools, plan: P2[], y0: number, y1: number, c: Col, top: Col = c) {
  const v: number[] = [], area = plan.reduce((s, p, i) => { const q = plan[(i + 1) % plan.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), ring = area < 0 ? plan : [...plan].reverse();
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; quad(v, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]); });
  b.add(geom(v), c);
  const caps: number[] = [], tris = T.ShapeUtils.triangulateShape(ring.map(p => new T.Vector2(p[0], p[1])), []);
  for (const t of tris) {
    let [p, q, r] = t.map(i => ring[i]);
    if ((q[1] - p[1]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[1] - p[1]) < 0) [q, r] = [r, q];
    caps.push(p[0], y1, p[1], q[0], y1, q[1], r[0], y1, r[1]); if (y0 > 0.05) caps.push(p[0], y0, p[1], r[0], y0, r[1], q[0], y0, q[1]);
  }
  b.add(geom(caps), top);
}
/** The posts and rails in front of one side of a glass block, running to the viewer's right. */
function glazing(b: BuildingTools, a: P2, q: P2, y0: number, y1: number, bay = 1.5, rail = 2.6) {
  const len = Math.hypot(q[0] - a[0], q[1] - a[1]), t: P2 = [(q[0] - a[0]) / len, (q[1] - a[1]) / len], n: P2 = [-t[1], t[0]], angle = -Math.atan2(t[1], t[0]);
  const posts = Math.max(1, Math.round(len / bay));
  for (let i = 0; i <= posts; i++) { const s = 0.12 + (len - 0.24) * i / posts; b.box(a[0] + t[0] * s + n[0] * 0.04, y0, a[1] + t[1] * s + n[1] * 0.04, 0.08, y1 - y0, 0.12, JOINT, angle); }
  for (const y of [y0, rail, y1 - 0.1]) if (y < y1) b.box((a[0] + q[0]) / 2 + n[0] * 0.03, y, (a[1] + q[1]) / 2 + n[1] * 0.03, len - 0.2, 0.1, 0.1, JOINT, angle);
}
/** NE over MO, as on the tower and the glass: `size` is the height of the pair. */
function nemoMark(b: BuildingTools, x: number, y: number, z: number, yaw: number, size: number, c: Col) {
  for (const [k, text] of ['NE', 'MO'].entries()) for (const g of letterBoxes(text, size * 0.44, size, 0.1)) b.add(g.translate(0, size * (k ? 0.25 : 0.75), 0).rotateY(yaw).translate(x, y, z), c);
}

export function buildNemo(_w: number, _d: number, b: BuildingTools) {
  // ---- the bow: from its east corner round the tip to its west corner
  const start = parent.findIndex(p => Math.hypot(p[0] - 21.3, p[1] + 16.6) < 0.4), end = parent.findIndex(p => Math.hypot(p[0] + 21.6, p[1] + 18.1) < 0.4);
  const ring = parent.slice(start, end + 1), bowTopLine = ring.map(([x, z]): P3 => [x, bowTop(z), z]);
  const bowFootLine = ([[16.6, -15.9], [16.4, -20], [15.7, -28], [14.2, -35], [11.8, -40], [9, -43.5], [5, -45.8], [0, -46.5], [-5, -45.9], [-10, -44], [-13.5, -41], [-15.5, -37], [-16.6, -31], [-17, -24], [-17, -17.9]] as P2[]).map(([x, z]): P3 => [x, bowFoot(z), z]);
  const bow = hull(bowFootLine, bowTopLine, 1.25);
  skin(b, bow, BOW);
  // ---- the stern: west wall runs north to south, the south front west to east, the east wall south to north
  const byZ = (p: P2, q: P2) => p[1] - q[1];
  const westTop = parent.filter(p => p[0] < -20 && p[1] > -13.5).sort(byZ).map(([x, z]): P3 => [x, sternTop(z), z]);
  const eastTop = parent.filter(p => p[0] > 17 && p[1] > -13).sort(byZ).map(([x, z]): P3 => [x, sternTop(z), z]);
  const westFoot: P3[] = [[-17, 3.3, -12.6], [-17, 3.3, 15], [-20.3, 3.3, 40.7]], eastFoot: P3[] = [[15.3, 3, 50.5], [15.4, 3, 20], [15.4, 3, -12.5]];
  const west = hull(westFoot, westTop, 1.25), east = hull(eastFoot, [...eastTop].reverse(), 1.25);
  const south = hull([westFoot[2], eastFoot[0]], [westTop[westTop.length - 1], eastTop[eastTop.length - 1]], 1.25);
  skin(b, west, WEST); skin(b, east, EAST); skin(b, south, SOUTH);

  // ---- the hull under the cut on the east side, and the leg beside the cut on the west
  const notchS: P3 = [17.95, 12.4, -12.6], notchN = at(bow, 0, (12.4 - 7.3) / 17), low: P3 = [15.4, 3, -12.5], lowN: P3 = [15.4, 3, -18.9];
  plate(b, [low, lowN, at(bow, 0.03, 0), at(bow, 0, 0), notchN, notchS], -0.5, SKIN);
  const legN = at(bow, 0.965, 0), legS = at(bow, 1, 0);
  plate(b, [[legN[0] + 0.6, 0.3, legN[2] + 0.4], [legS[0] + 0.7, 0.3, legS[2]], legS, legN], 0.5, SKIN);
  // ---- the block between bow and stern: grey walls set back in both cuts, stair windows on the west
  block(b, [[-15.9, -20.4], [14.6, -20.4], [14.6, -6], [-15.9, -6]], 0.3, 12.4, GAP);
  block(b, [[-15.9, -20.4], [16.4, -20.4], [16.4, -6], [-15.9, -6]], 12.4, 21.4, GAP, ROOF);
  block(b, [[-13.2, -20.1], [11.9, -20.4], [12.1, -5.9], [-13, -5.6]], 21.4, 24.6, 'white', ROOF);
  for (const y of [4.6, 8.6, 12.7, 16.6]) { b.box(-16, y, -15.3, 0.16, 2.2, 2, GLASS); for (const z of [-16.35, -15.3, -14.25]) b.box(-16.07, y, z, 0.16, 2.2, 0.1, STEEL); for (const q of [y, y + 2.04]) b.box(-16.07, q, -15.3, 0.16, 0.1, 2.2, STEEL); }

  // ---- the two hulls are closed bodies; the stern carries the stepped terrace
  enclose(b, [bow], 1.2); enclose(b, [west, south, east], 1.8, south);
  const inset = (line: P3[], dx: number): P3[] => resample(line, 48).map(([x, y, z], i) => [x + (i > 45 ? dx * 1.8 : dx), y - 1.1, i > 45 ? z - 0.7 * (i - 45) : z]);
  terrace(b, inset(westTop, 0.6), inset(eastTop, -0.6), STEPS);

  // ---- the copper box over the east entrance
  const face: P3[] = [[16.9, 6.1, -40.3], [17.1, 17.5, -40.2], [17.2, 17.4, -30.8], [17.3, 11.6, -20.7], [17, 5.9, -31.8]], inner = face.map(([, y, z]): P3 => [9.5, y, z]), box: number[] = [], boxLow: number[] = [], boxLight: number[] = [];
  for (let i = 1; i < 4; i++) box.push(...face[0], ...face[i + 1], ...face[i]);
  quad(box, face[0], face[1], inner[1], inner[0]); quad(box, face[1], face[2], inner[2], inner[1]); quad(box, face[2], face[3], inner[3], inner[2]);
  quad(boxLow, face[3], face[4], inner[4], inner[3]); quad(boxLow, face[4], face[0], inner[0], inner[4]);
  for (let i = 1; i < 4; i++) box.push(...inner[0], ...inner[i], ...inner[i + 1]);
  // its sheets: upright strips of 1.5 m in two tones, a hair in front of the face
  const edge = (z: number, up: boolean) => up ? (z < -30.8 ? 17.45 : lerp(17.4, 11.6, (z + 30.8) / 10.1)) : (z < -31.8 ? 6 : lerp(5.9, 11.6, (z + 31.8) / 11.1));
  for (let z = -40; z < -21; z += 1.5) for (let y = 6 - ((z + 40) % 3 ? 1.3 : 0); y < 17.4; y += 2.6) {
    const z1 = Math.min(z + 1.46, -20.9), lo0 = Math.max(edge(z, false), y), lo1 = Math.max(edge(z1, false), y), hi0 = Math.min(edge(z, true), y + 2.56), hi1 = Math.min(edge(z1, true), y + 2.56);
    if (hi0 - lo0 > 0.2 && hi1 - lo1 > 0.2) quad(boxLight, [17.33, lo1, z1], [17.33, lo0, z], [17.33, hi0, z], [17.33, hi1, z1]);
  }
  b.add(geom(box), SKIN); b.add(geom(boxLight), SKIN_LIGHT); b.add(geom(boxLow), 'dark');

  // ---- ground floor: the brick building round the foot of the bow, the glass above it, the lobby, the arcade under the stern
  const low1: P2[] = [[12.8, -33.9], [15.6, -49.2], [10, -51.6], [0, -52.2], [-9, -51.4], [-13.6, -48.2], [-15.8, -38.5], [-13, -34]];
  block(b, low1, 0, 3.1, BRICK, ROOF);
  for (let i = 0; i < 7; i++) { const p = low1[i], q = low1[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]); b.box((p[0] + q[0]) / 2, 3.1, (p[1] + q[1]) / 2, l + 0.2, 0.14, 0.34, STEEL, -Math.atan2(q[1] - p[1], q[0] - p[0])); }
  const lean = Math.atan2(2.8, 15.3);
  for (const t of [4, 7.6, 11.2]) { const z = -33.9 - t * Math.cos(lean), x = 12.8 + t * Math.sin(lean); b.box(x, 0.15, z, 0.16, 2.3, 0.95, STEEL, -lean); b.box(x + 0.05, 0.3, z, 0.14, 2, 0.6, 'dark', -lean); }
  const drum: P2[] = [[13, -34.2], [10.6, -39], [7.4, -42.4], [3, -44.4], [-3, -44.4], [-8.4, -42.7], [-12, -39.8], [-14, -36], [-15.4, -30], [-15.9, -20.4]];
  block(b, [...drum, [14.6, -20.4], [15.2, -18.9], [15.9, -23.5]], 0.05, 7.2, GLASS);
  block(b, [[-16.2, -12.4], [-16.2, 15], [-19.4, 40], [14.9, 49.8], [14.9, -18.6], [14.2, -18.6], [14.2, -12.4]], 0.05, 3.35, GLASS);
  for (let i = 0; i + 1 < drum.length; i++) glazing(b, drum[i], drum[i + 1], i < 7 ? 3.1 : 0.05, bowFoot(drum[i][1]) + 0.1, 1.6, 3.4);
  nemoMark(b, -15.74, 2.9, -25, -Math.PI / 2 - 0.05, 3.2, 'dark');
  glazing(b, [15.2, -18.9], [15.9, -23.5], 0.05, 7.2, 1.3); glazing(b, [15.9, -23.5], [13, -34], 0.05, 6.9, 1.3);
  glazing(b, [14.9, 49.8], [14.9, -18.6], 0.05, 3.3, 2.4); glazing(b, [-16.2, -12.4], [-16.2, 15], 0.05, 3.4, 2.4); glazing(b, [-16.2, 15], [-19.4, 40], 0.05, 3.4, 2.4);
  glazing(b, [-19.4, 40], [14.9, 49.8], 0.05, 3.4, 2.2);
  for (let i = 0; i < 9; i++) b.box(15.1, 0, 46 - i * 7.6, 0.5, 3.2, 1.1, BRICK);
  for (let i = 0; i < 7; i++) { const z = -11.9 + i * 8.4, x = z < 15 ? -16.45 : -16.45 - (z - 15) * 3.2 / 25; b.box(x, 0, z, 0.5, 3.3, 1.1, BRICK); }
  // the two openings that carry the glass up into the south front
  for (const [u0, u1] of [[0.127, 0.215], [0.39, 0.63]]) {
    const g: number[] = [], f: number[] = [], n = Math.round((u1 - u0) * 40 / 1.6);
    patch(g, south, u0, u1, 0.02, 0.39, 0.13, false);
    for (let i = 0; i <= n; i++) { const u = lerp(u0, u1, i / n); patch(f, south, u - 0.0014, u + 0.0014, 0.02, 0.39, 0.2); }
    patch(f, south, u0 - 0.003, u1 + 0.003, 0.385, 0.41, 0.21);
    b.add(geom(g), GLASS); b.add(geom(f), JOINT);
  }
  // canopy along the south front with the name on it
  const along = -Math.atan2(9.8, 35.6);
  b.box(-3.2, 3.25, 47.2, 36.5, 0.22, 3.6, STEEL, along);
  for (let i = 0; i < 6; i++) b.box(-19.2 + i * 6.6, 0, 44.3 + i * 1.82, 0.16, 3.25, 0.16, STEEL);
  for (const g of letterBoxes('SCIENCE MUSEUM', 0.8, 8.6, 0.1)) b.add(g.rotateY(along).translate(-0.6, 3.87, 49.4), 'white');

  // ---- the brick tower before the south front
  block(b, [[-13.1, 48.7], [-9.4, 48.6], [-9.2, 43.4], [-13.1, 43.3]], 0, 23.2, BRICK, ROOF);
  b.box(-11.2, 23.2, 46, 4.1, 0.12, 5.5, STEEL);
  for (const y of [23.7, 24.2]) { b.box(-11.2, y, 48.6, 3.9, 0.05, 0.05, STEEL); b.box(-11.2, y, 43.5, 3.9, 0.05, 0.05, STEEL); b.box(-13.05, y, 46, 0.05, 0.05, 5.1, STEEL); b.box(-9.35, y, 46, 0.05, 0.05, 5.1, STEEL); }
  for (const x of [-13.05, -9.35]) for (const z of [43.5, 45.2, 46.9, 48.6]) b.box(x, 23.2, z, 0.06, 1.05, 0.06, STEEL);
  nemoMark(b, -11.25, 19.7, 48.8, 0.03, 2.7, 'blue'); nemoMark(b, -13.22, 19.7, 47, -Math.PI / 2, 2.7, 'blue');
}
