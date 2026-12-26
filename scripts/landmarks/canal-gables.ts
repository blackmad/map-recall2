import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {poly, put, slab, type Frame} from './nearbar-kit';
import {segmentY, type NeckGableSpec} from './neck-gable';

/**
 * Canal-house gable tops as finished pieces, for hand-made rows (thread "Build real canal house gables", 2026-12-22):
 *  - `bellGable`: the in- and outswung top (klokgevel, "ingezwenkte halsgevel"): one brick face whose edge runs in a single
 *    line from the house's sides in to a waist and out again to two small ears under a round head, a moulded stone band along
 *    it, carved feet. Read off Korte Prinsengracht 99, Oudezijds Achterburgwal 135 and 143.
 *  - `scrollNeckGable`: a straight brick neck between carved stone wings that roll up in a scroll at the house's edge, a
 *    moulded cornice and a crown. Read off Brouwersgracht 124 and 126.
 * Both take the `NeckGableSpec` the rows already carry (neck-gable.ts), so a row that faked its top with `neckGable` keeps its
 * measured heights. `lights` are windows cut through the gable: a real reveal, frame, bars and glass, flat, segment, round or
 * oval headed. Under a roof whose ridge runs back from the street the shell's own gable end stands in the wall plane and would
 * fill the cut: give that house a `gableSeat` step (below).
 * Frame coordinates as neck-gable.ts: t to the viewer's right, y up, out from the wall.
 */
export type V2 = [number, number];
type Col = Parameters<BuildingTools['add']>[1];

const solid = (pos: number[], nor: number[]) => {
  // outward faces whichever way the path ran: a closed solid's signed volume is positive
  let vol = 0;
  for (let i = 0; i < pos.length; i += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = pos.slice(i, i + 9);
    vol += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
  }
  if (vol < 0) for (let i = 0; i < pos.length; i += 9) for (const a of [pos, nor]) for (let k = 0; k < 3; k++) { const v = a[i + 3 + k]; a[i + 3 + k] = a[i + 6 + k]; a[i + 6 + k] = v; }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  return g;
};

/**
 * A moulding run along `path` (t, y), one mitred solid. `section` is its profile, [across, out] points round a closed outline:
 * `across` to the right of the way the path runs (outside a gable walked from its right foot over the top to its left),
 * `out` off the wall. Curves shade smooth, corners sharper than ~40 degrees stay sharp. `scale(u)` narrows it along its length.
 */
export function mouldingGeometry(path: V2[], section: V2[], scale?: (u: number) => number): T.BufferGeometry {
  const p = path.filter((q, i) => !i || Math.hypot(q[0] - path[i - 1][0], q[1] - path[i - 1][1]) > 1e-4), n = p.length;
  if (n < 2) throw Error('mouldingGeometry: a path of two or more points');
  const dir = p.slice(1).map((q, i): V2 => { const L = Math.hypot(q[0] - p[i][0], q[1] - p[i][1]); return [(q[0] - p[i][0]) / L, (q[1] - p[i][1]) / L]; });
  const right = (d: V2): V2 => [d[1], -d[0]];
  const ring = p.map((q, i) => {
    const a = right(dir[Math.max(0, i - 1)]), c = right(dir[Math.min(n - 2, i)]), m: V2 = [a[0] + c[0], a[1] + c[1]], L = Math.hypot(m[0], m[1]) || 1;
    const k = (scale?.(i / (n - 1)) ?? 1) / Math.max(0.5, (m[0] * a[0] + m[1] * a[1]) / L);
    return section.map(([x, o]): [number, number, number] => [q[0] + (m[0] / L) * x * k, q[1] + (m[1] / L) * x * k, o]);
  });
  const pos: number[] = [], nor: number[] = [], S = section.length;
  let area = 0;
  section.forEach(([x, o], k) => { const [x2, o2] = section[(k + 1) % S]; area += x * o2 - x2 * o; });
  // a face's normal at one end of a segment: its own, turned to the mean of the two segments where the path bends gently
  const across = (i: number, end: 0 | 1): V2 => {
    const d = dir[i], e = dir[i + (end ? 1 : -1)];
    if (!e || d[0] * e[0] + d[1] * e[1] < 0.76) return right(d);
    const r = right([d[0] + e[0], d[1] + e[1]]), L = Math.hypot(r[0], r[1]);
    return [r[0] / L, r[1] / L];
  };
  for (let i = 0; i + 1 < n; i++) for (let k = 0; k < S; k++) {
    const j = (k + 1) % S, dx = section[j][0] - section[k][0], dy = section[j][1] - section[k][1], L = Math.hypot(dx, dy), s = area > 0 ? 1 : -1;
    if (L < 1e-6) continue;
    const nx = s * dy / L, no = -s * dx / L, at = (end: 0 | 1) => { const r = across(i, end); return [r[0] * nx, r[1] * nx, no]; };
    const [a, b, c, d] = [ring[i][k], ring[i][j], ring[i + 1][j], ring[i + 1][k]], [n0, n1] = [at(0), at(1)];
    // the quad's winding follows its normal, so the volume test below turns the whole solid at once or not at all
    pos.push(...a, ...b, ...c, ...a, ...c, ...d); nor.push(...n0, ...n0, ...n1, ...n0, ...n1, ...n1);
  }
  const caps = T.ShapeUtils.triangulateShape(section.map(q => new T.Vector2(q[0], q[1])), []);
  // the triangulation winds with the section: one end takes it as it is, the other turned round
  for (const [i, turn] of [[0, true], [n - 1, false]] as [number, boolean][]) {
    const d = dir[Math.min(i, n - 2)], sgn = i ? 1 : -1;
    for (const t of caps) {
      const [a, b, c] = (area > 0) === turn ? [t[0], t[2], t[1]] : t;
      pos.push(...ring[i][a], ...ring[i][b], ...ring[i][c]);
      for (let k = 0; k < 3; k++) nor.push(sgn * d[0], sgn * d[1], 0);
    }
  }
  return solid(pos, nor);
}
export function moulding(b: BuildingTools, f: Frame, path: V2[], section: V2[], c: Col, scale?: (u: number) => number) {
  put(b, f, mouldingGeometry(path, section, scale), 0, 0, 0, c);
}
/** A coping's profile: `w` across, standing `d` off the wall, its back `back` behind it: a rounded nose on a fillet. */
export const copingSection = (w: number, d: number, back: number, over = 0.04): V2[] =>
  [[over - w, -back], [over - w, d * 0.45], [over - w * 0.8, d * 0.45], [over - w * 0.68, d * 0.9], [over - w * 0.35, d], [over, d * 0.72], [over, -back]];
/** A cornice's profile, `h` high from 0 and `d` out: fillet, hollow, square nose, sloped top. */
const corniceSection = (h: number, d: number, back: number): V2[] =>
  [[0, -back], [0, d * 0.3], [h * 0.3, d * 0.38], [h * 0.55, d * 0.85], [h * 0.6, d], [h * 0.88, d], [h, d * 0.8], [h, -back]];
/** A short level cornice from t0 to t1, its foot at y, its ends square. */
export function corniceRun(b: BuildingTools, f: Frame, t0: number, t1: number, y: number, h: number, d: number, c: Col, back = 0.1) {
  // walked right to left, `across` is up
  moulding(b, f, [[t1, y], [t0, y]], corniceSection(h, d, back), c);
}

/** A scroll's roll, from its outer end in to the eye: `turns` turns shrinking from radius r; `from` the angle it starts at. */
export function volutePath(t: number, y: number, r: number, side: -1 | 1, from = Math.PI / 2, turns = 1.4, per = 11): V2[] {
  const n = Math.round(turns * per);
  return Array.from({length: n + 1}, (_, i) => {
    const u = i / n, a = from + side * -1 * u * turns * 2 * Math.PI, q = r * (1 - 0.66 * u);
    return [t + q * Math.cos(a), y + q * Math.sin(a)] as V2;
  });
}
/** A rolled scroll `r` in radius centred at (t, y): the coil proud of its drum, and the eye. `side` the way it rolls. */
export function volute(b: BuildingTools, f: Frame, t: number, y: number, r: number, side: -1 | 1, c: Col, o: {out?: number; d?: number; back?: number; from?: number} = {}) {
  const out = o.out ?? 0.05, d = o.d ?? 0.1, back = o.back ?? 0.2, w = r * 0.26, drum = r * 0.9;
  put(b, f, new T.CylinderGeometry(drum, drum, back + d * 0.4, 14).rotateX(Math.PI / 2).translate(0, 0, (d * 0.4 - back) / 2), t, y, out, c);
  const path = volutePath(t, y, r - w / 2, side, o.from);
  moulding(b, f, path, [[-w / 2, out], [-w / 2, out + d * 0.8], [0, out + d], [w / 2, out + d * 0.8], [w / 2, out]], c, u => 1 - 0.45 * u);
  put(b, f, new T.CylinderGeometry(r * 0.14, r * 0.2, d * 1.1, 8).rotateX(Math.PI / 2).translate(0, 0, d * 0.55), t, y, out, c);
}
/** One carved leaf: a pointed oval from (t, y) `len` long at angle `a`, its rib standing `d` off its bed at `out`. */
export function leaf(b: BuildingTools, f: Frame, t: number, y: number, len: number, w: number, a: number, d: number, c: Col, out: number, back = 0.04) {
  const edge: V2[] = [[0, 0.3], [0.25, 0.85], [0.55, 1], [0.82, 0.6], [1, 0]].map(([x, k]) => [x * len, k * w / 2] as V2), ca = Math.cos(a), sa = Math.sin(a);
  const ring = [...edge, ...edge.slice(0, -1).reverse().map(([x, z]) => [x, -z] as V2)];
  const at = ([x, z]: V2, o: number) => [t + x * ca - z * sa, y + x * sa + z * ca, o], top = at([len * 0.45, 0], out + d), bot = at([len * 0.45, 0], out - back);
  const pos: number[] = [];
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; pos.push(...at(p, out), ...top, ...at(q, out), ...at(q, out), ...bot, ...at(p, out)); });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  put(b, f, solid(pos, Array.from(g.getAttribute('normal').array)), 0, 0, 0, c);
}
/** A crest ornament standing on (t, y), `h` high: a fan of leaves over two small scrolls (a palmette), or a vase. */
export function crest(b: BuildingTools, f: Frame, t: number, y: number, h: number, kind: 'palmette' | 'vase', c: Col, out = 0.06) {
  if (kind === 'vase') {
    const pts = [[0.2, 0], [0.2, 0.1], [0.08, 0.16], [0.09, 0.24], [0.26, 0.42], [0.3, 0.6], [0.16, 0.7], [0.21, 0.76], [0.13, 0.84], [0.07, 0.94], [0, 1]].map(([x, v]) => new T.Vector2(x * h * 1.2, v * h));
    put(b, f, new T.LatheGeometry([new T.Vector2(0, 0), ...pts], 10), t, y, out - 0.05, c);
    return;
  }
  slab(b, f, t, y - 0.06, h * 0.5, h * 0.36, 0.24, c, out - 0.2);
  for (const s of [-1, 1] as const) volute(b, f, t + s * h * 0.34, y + h * 0.13, h * 0.17, s, c, {out: out - 0.02, d: 0.07, back: 0.16});
  for (const a of [-2, -1, 1, 2, 0]) leaf(b, f, t, y + h * 0.18, h * (a ? 0.7 - Math.abs(a) * 0.06 : 0.82), h * 0.27, Math.PI / 2 - a * 0.42, 0.07 + 0.02 * (2 - Math.abs(a)), c, out + 0.012 * (2 - Math.abs(a)), 0.12);
}
/** A hanging garland from (t, y) down `h`: leaves and fruit in pairs, narrowing to a drop. */
export function garland(b: BuildingTools, f: Frame, t: number, y: number, h: number, w: number, c: Col, out: number, lean = 0) {
  const n = Math.max(3, Math.round(h / (w * 0.75)));
  for (let i = 0; i < n; i++) {
    const u = i / n, x = t + lean * u, yy = y - h * u, k = Math.sin(Math.PI * (0.28 + 0.62 * u)) * w;
    for (const s of [-1, 1]) leaf(b, f, x, yy, k * 0.95, k * 0.62, -Math.PI / 2 + s * 0.75, 0.09, c, out + (i % 2) * 0.01, 0.06);
  }
  leaf(b, f, t + lean, y - h * (1 - 1 / n), h / n * 1.5, w * 0.35, -Math.PI / 2, 0.08, c, out + 0.02, 0.06);
}

/** A window cut through a gable: centre, width, sill and head heights in the wall's frame. */
export type GableLight = {
  s: number; w: number; y: [number, number];
  /** the head: flat, a shallow `segment` (an eighth of the width), a full `round`, or an `oval` light round about */
  head?: 'flat' | 'segment' | 'round' | 'oval';
  cols?: number; rows?: number; frame?: Col; glass?: Col;
  /** glass this far back from the gable's face (default 16 cm) */ depth?: number;
  /** a flat stone surround, this wide, 4 cm proud */ ring?: {w: number; c: Col};
  sill?: Col;
  /** the wall below carries the rest of this window (a `gable: true` opening of the same s, w and y, which draws the frame) */ shared?: boolean;
};
/** A light's outline grown by `e` (negative: shrunk), counter-clockwise from its bottom left. */
export function lightOutline(l: GableLight, e = 0): V2[] {
  const w = l.w / 2 + e, y0 = l.y[0] - e, y1 = l.y[1] + e, arc = (a0: number, a1: number, n: number, rx: number, ry: number, cy: number) =>
    Array.from({length: n + 1}, (_, i): V2 => { const a = a0 + (a1 - a0) * i / n; return [l.s + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
  if (l.head === 'oval') return arc(0, 2 * Math.PI, 20, w, (y1 - y0) / 2, (y0 + y1) / 2).slice(0, -1);
  if (l.head === 'round') return [[l.s - w, y0], [l.s + w, y0], ...arc(0, Math.PI, 12, w, w, y1 - w)];
  if (l.head === 'segment') {
    const h = l.w / 8, hw = l.w / 2, R = (h * h + hw * hw) / (2 * h) + e, cy = y1 - R, a = Math.asin(w / R);
    return [[l.s - w, y0], [l.s + w, y0], ...arc(Math.PI / 2 - a, Math.PI / 2 + a, 6, R, R, cy)];
  }
  return [[l.s - w, y0], [l.s + w, y0], [l.s + w, y1], [l.s - w, y1]];
}
/** Half the light's clear width at height y, and its clear height range at offset x from its middle (bars stop at the frame). */
const spanAt = (ring: V2[], axis: 0 | 1, v: number): [number, number] | null => {
  const hit = ring.flatMap((p, i) => { const q = ring[(i + 1) % ring.length], a = p[axis] - v, c = q[axis] - v; return (a > 0) !== (c > 0) ? [p[1 - axis] + (q[1 - axis] - p[1 - axis]) * a / (a - c)] : []; });
  return hit.length > 1 ? [Math.min(...hit), Math.max(...hit)] : null;
};
/** The gable's face as one solid with its lights cut through, and each light's glass, frame, bars, surround and sill. */
export function gableFace(b: BuildingTools, f: Frame, outline: V2[], thick: number, c: Col, out: number, lights: GableLight[] = [], frame: Col = 'frame') {
  const foot = Math.min(...outline.map(p => p[1]));
  let ring = outline.slice();
  const holes: V2[][] = [];
  for (const l of lights) {
    const cut = lightOutline(l);
    if (l.y[0] > foot + 0.02) { holes.push(cut); continue; }
    // a light standing across the gable's foot notches it: the cut from its right jamb over the head to its left
    const k = ring.findIndex((a, i) => { const q = ring[(i + 1) % ring.length]; return Math.abs(a[1] - foot) < 1e-6 && Math.abs(q[1] - foot) < 1e-6 && Math.min(a[0], q[0]) < l.s - l.w / 2 && Math.max(a[0], q[0]) > l.s + l.w / 2; });
    if (k < 0) throw Error(`gableFace: the light at ${l.s} runs past the gable's foot`);
    const over = [[l.s + l.w / 2, foot], ...cut.slice(2), [l.s - l.w / 2, foot]] as V2[];
    ring = [...ring.slice(0, k + 1), ...(ring[k][0] < ring[(k + 1) % ring.length][0] ? over.reverse() : over), ...ring.slice(k + 1)];
  }
  poly(b, f, 0, 0, ring, thick + out, c, -thick, holes);
  for (const l of lights) {
    const y0 = Math.max(l.y[0], foot), vis: GableLight = {...l, y: [y0, l.y[1]]}, z = out - (l.depth ?? 0.16), fc = l.frame ?? frame;
    poly(b, f, 0, 0, lightOutline(vis, 0.015), 0.05, l.glass ?? 'glass', z - 0.05);
    if (l.ring) poly(b, f, 0, 0, lightOutline(vis, l.ring.w), 0.09, l.ring.c, out - 0.05, [lightOutline(vis)]);
    if (l.shared) continue;
    const e = 0.075, inner = lightOutline(vis, -e), bar = (l.cols ?? 1) * (l.rows ?? 1) >= 6 ? 0.03 : 0.045; // six small panes or more have thin bars
    poly(b, f, 0, 0, lightOutline(vis, 0.01), 0.1, fc, z - 0.01, [inner]);
    for (let k = 1; k < (l.cols ?? 1); k++) { const t = l.s - l.w / 2 + l.w * k / l.cols!, r = spanAt(inner, 0, t); if (r) slab(b, f, t, r[0] - 0.01, bar, r[1] - r[0] + 0.02, 0.08, fc, z - 0.005); }
    for (let k = 1; k < (l.rows ?? 1); k++) { const y = y0 + (l.y[1] - y0) * k / l.rows!, r = spanAt(inner, 1, y); if (r) slab(b, f, (r[0] + r[1]) / 2, y - (bar === 0.03 ? 0.015 : 0.022), r[1] - r[0] + 0.02, bar, 0.074, fc, z - 0.005); }
    if (l.sill) slab(b, f, l.s, l.y[0] - 0.07, l.w + 0.24, 0.105, 0.2, l.sill, out - 0.08);
  }
}

/** The bell's edge on one side, from the house's side in to the waist and out to the ear (the band's line). */
export function bellSide(g: NeckGableSpec, side: -1 | 1, foot: number, from = g.shoulderY, steps = 7): V2[] {
  const x0 = (side < 0 ? g.axis - g.x0 : g.x1 - g.axis) - foot, x1 = g.neckHalf, dy = g.clawTopY - from, ear = g.corniceHalf, dE = g.corniceY - g.clawTopY;
  const pts: V2[] = [];
  const bez = (p: V2[], u: number): V2 => { const v = 1 - u; return [0, 1].map(k => v * v * v * p[0][k] + 3 * v * v * u * p[1][k] + 3 * v * u * u * p[2][k] + u * u * u * p[3][k]) as V2; };
  for (let i = 0; i <= steps; i++) pts.push(bez([[x0, from], [x1 + (x0 - x1) * 0.42, from + dy * 0.1], [x1, from + dy * 0.5], [x1, g.clawTopY]], i / steps));
  // from the waist out under the ear, leaving the waist upright
  for (let i = 1; i <= 4; i++) { const u = i / 4; pts.push([x1 + (ear - 0.1 - x1) * u * u, g.clawTopY + dE * u]); }
  return pts.map(([x, y]) => [g.axis + side * x, y]);
}
/** The round head over the ears, from the right end to the left. `inset`: how far in from the ears it springs. */
function headArc(g: NeckGableSpec, half: number, base: number, steps = 12): V2[] {
  const h = g.apexY - base, ell = h > half * 0.95, s = {...g, crown: 'segment' as const, corniceY: base, corniceH: 0, corniceHalf: half};
  return Array.from({length: steps + 1}, (_, i): V2 => {
    if (ell) { const a = Math.PI * i / steps; return [g.axis + half * Math.cos(a), base + h * Math.sin(a)]; }
    const x = half * (1 - 2 * i / steps);
    return [g.axis + x, base + segmentY(s, x)];
  });
}
/** Carved stone stops this far short of the brick's back (m): the two never share a plane. */
const STONE_BACK = 0.06;
export type GableDress = {
  brick: Col; stone: Col; frame?: Col; lights?: GableLight[];
  /** the gable's face lies in the wall's own plane: only where the wall stops at `shoulderY` (default: 5 cm proud of it) */ flush?: boolean;
  /** the brick runs on down to this height, where the house stops under a `gableSeat` (default `shoulderY`) */ footY?: number;
  /** ornament on top of the crown and its height (m) */ crest?: {kind: 'palmette' | 'vase'; h: number};
  /** a neck gable's crown narrower than its cornice: its half width (default the cornice's) */ crownHalf?: number;
  /** a fan of carved leaves filling the crown (Singel 188, Brouwersgracht 126) */ shell?: boolean;
};
/**
 * A bell gable (see the top of the file). From the spec: `shoulderY` the top of the walls, `neckHalf` and `clawTopY` the waist,
 * `corniceHalf` and `corniceY` the ears, `apexY` the top of the round head. `feet` (each side): `scroll`, the band rolling up at the
 * house's edge; `vase`, a vase `h` high on a ledge there; `carved`, a stone block `w` wide and `h` high over a cornice with leaves in relief (Korte Prinsengracht 99).
 */
export function bellGable(b: BuildingTools, f: Frame, g: NeckGableSpec, o: GableDress & {feet?: {kind: 'scroll'; r: number} | {kind: 'vase'; h: number} | {kind: 'carved'; w: number; h: number}; band?: number; headIn?: number}) {
  const th = g.thick ?? 0.35, bk = th - STONE_BACK, out = o.flush ? 0 : 0.05, bw = o.band ?? 0.2, feet = o.feet ?? {kind: 'scroll', r: 0.24}, earH = g.corniceH;
  const footIn = feet.kind === 'scroll' ? feet.r * 1.1 : feet.kind === 'vase' ? feet.h * 0.75 : feet.w - 0.12, from = feet.kind === 'carved' ? g.shoulderY + feet.h * 0.72 : g.shoulderY + 0.02, R = bellSide(g, 1, footIn, from), Lft = bellSide(g, -1, footIn, from);
  const base = g.corniceY + earH * 0.55, half = g.corniceHalf - (o.headIn ?? 0.25), arc = headArc(g, half, base);
  const footY = o.footY ?? g.shoulderY, outline: V2[] = [[g.x0, footY], [g.x1, footY], [g.x1, from], ...R, ...arc, ...Lft.slice().reverse(), [g.x0, from]];
  gableFace(b, f, outline, th, o.brick, out, o.lights, o.frame);
  const band = copingSection(bw, out + 0.09, bk);
  moulding(b, f, R, band, o.stone);
  moulding(b, f, Lft.slice().reverse(), band, o.stone);
  // the head's coping stands further out than the sides', and runs down into the ears
  moulding(b, f, arc, corniceSection(bw * 1.15, out + 0.24, bk).map(([x, d]) => [x - bw * 0.8, d] as V2), o.stone);
  for (const s of [-1, 1]) {
    const inner = g.axis + s * (half - bw * 0.7), outer = g.axis + s * (g.corniceHalf + 0.06);
    corniceRun(b, f, Math.min(inner, outer), Math.max(inner, outer), g.corniceY, earH, out + 0.25, o.stone, bk);
    // the bracket under the ear, tapering down into the band
    const E = (x: number, y: number): V2 => [g.axis + s * x, g.corniceY + y], eH = Math.min((g.corniceY - g.clawTopY) * 1.1, earH * 1.6);
    poly(b, f, 0, 0, [E(g.corniceHalf - bw * 1.35, 0), E(g.corniceHalf, 0), E(g.corniceHalf - 0.04, -eH * 0.35), E(g.neckHalf + 0.05, -eH), E(g.neckHalf - bw * 0.6, -eH), E(g.corniceHalf - bw * 1.35, -eH * 0.4)], out + 0.15 + bk, o.stone, -bk);
    const edge = s < 0 ? g.x0 : g.x1;
    if (feet.kind === 'scroll') {
      const c = edge - s * feet.r;
      volute(b, f, c, g.shoulderY + feet.r, feet.r, s as -1 | 1, o.stone, {out, d: 0.12, back: bk});
      corniceRun(b, f, Math.min(edge, edge - s * feet.r * 2.3), Math.max(edge, edge - s * feet.r * 2.3), g.shoulderY - 0.1, 0.14, out + 0.12, o.stone);
    } else if (feet.kind === 'vase') {
      corniceRun(b, f, Math.min(edge, edge - s * feet.h * 0.85), Math.max(edge, edge - s * feet.h * 0.85), g.shoulderY - 0.1, 0.16, out + 0.14, o.stone, bk);
      slab(b, f, edge - s * feet.h * 0.4, g.shoulderY, feet.h * 0.5, 0.12, bk + out, o.stone, -bk);
      crest(b, f, edge - s * feet.h * 0.4, g.shoulderY + 0.1, feet.h, 'vase', o.stone, out - 0.05);
    } else carvedFoot(b, f, edge, -s as -1 | 1, g.shoulderY, feet.w, feet.h, th, o.stone);
  }
  if (o.crest) crest(b, f, g.axis, g.apexY, o.crest.h, o.crest.kind, o.stone, out + 0.08);
}
/** A gable's carved foot: from the house's edge inward (`dir`), a wavy-topped stone over a cornice, a scroll and leaves on its face. */
function carvedFoot(b: BuildingTools, f: Frame, edge: number, dir: -1 | 1, y: number, w: number, h: number, th: number, c: Col) {
  const out = 0.1, bk = th - STONE_BACK, X = (u: number) => edge + dir * (0.04 + u * (w - 0.04)), top: V2[] = [[0, 0.62], [0.06, 0.8], [0.16, 0.9], [0.3, 0.88], [0.42, 0.95], [0.58, 0.93], [0.72, 1], [0.86, 1.02], [1, 1.12], [1.05, 0.85], [0.92, 0.55], [0.98, 0.18]];
  poly(b, f, 0, 0, [[X(0), y], ...top.map(([u, v]) => [X(u), y + v * h] as V2), [X(1), y]], bk + out, c, -bk);
  corniceRun(b, f, Math.min(X(0), X(1.04)), Math.max(X(0), X(1.04)), y - 0.1, 0.26, 0.22, c, bk);
  volute(b, f, X(0.2), y + h * 0.5, h * 0.26, dir, c, {out, d: 0.1, back: 0.1, from: Math.PI / 2});
  const go = dir > 0 ? 0 : Math.PI;
  for (const [u, v, len, a, k] of [[0.36, 0.42, 0.5, 0.55, 0.3], [0.38, 0.4, 0.55, 0.2, 0.3], [0.4, 0.36, 0.5, -0.12, 0.26], [0.7, 0.55, 0.36, 0.75, 0.26]]) leaf(b, f, X(u), y + v * h, len * w * 0.95, k * h, dir > 0 ? a : go - a, 0.08, c, out + 0.01, 0.05);
}

/**
 * A neck gable between carved wings (see the top of the file). From the spec: the neck stands from `shoulderY` to `corniceY`; the wings
 * roll up at the house's edge (`scroll` their radius) and climb the neck to `clawTopY`; the cornice and a `crown` (triangle,
 * segment) up to `apexY`. `wings: 'garland'`: no scrolls, carved garlands hung down the neck's sides, `wingTop` wide (Brouwersgracht 126); `ledge`: a cornice across the house under the wings.
 */
export function scrollNeckGable(b: BuildingTools, f: Frame, g: NeckGableSpec, o: GableDress & {scroll?: number; wings?: 'scroll' | 'garland'; ledge?: boolean; wingTop?: number; tympanum?: Col}) {
  const th = g.thick ?? 0.35, bk = th - STONE_BACK, out = o.flush ? 0 : 0.05, top = o.wingTop ?? 0.16;
  const L = g.axis - g.neckHalf, Rt = g.axis + g.neckHalf, yT = g.corniceY + 0.08, low = o.footY !== undefined && o.footY < g.shoulderY - 0.02;
  gableFace(b, f, low ? [[g.x0, o.footY!], [g.x1, o.footY!], [g.x1, g.shoulderY], [Rt, g.shoulderY], [Rt, yT], [L, yT], [L, g.shoulderY], [g.x0, g.shoulderY]] : [[L, g.shoulderY], [Rt, g.shoulderY], [Rt, yT], [L, yT]], th, o.brick, out, o.lights, o.frame);
  for (const s of [-1, 1] as const) {
    if (o.wings === 'garland') {
      const x = g.axis + s * (g.neckHalf + top * 0.42), h = g.clawTopY - g.shoulderY;
      slab(b, f, g.axis + s * (g.neckHalf + top * 0.32), g.shoulderY, top * 0.75, h, bk + out - 0.02, o.stone, -bk);
      garland(b, f, x, g.shoulderY + h * 0.99, h * 0.92, top * 1.7, o.stone, out + 0.01, s * top * 0.3);
      continue;
    }
    const edge = s < 0 ? g.x0 : g.x1, neck = g.axis + s * g.neckHalf, W = Math.abs(edge - neck), H = g.clawTopY - g.shoulderY;
    const r = Math.min(o.scroll ?? 0.26, W * 0.34, H * 0.24), cx = W - r, X = (x: number) => neck + s * x, P = (x: number, y: number): V2 => [X(x), g.shoulderY + y];
    // the wing's outer line: off the scroll's top, a hollow, then up the neck, a last small swing out under the cornice
    const line: V2[] = [[cx - r * 0.55, r * 1.72], [cx - r * 1.25, r * 1.62], [Math.max(top * 1.9, (cx - r) * 0.62), H * 0.34], [top * 1.45, H * 0.52], [top * 1.02, H * 0.72], [top * 0.98, H * 0.88], [top * 1.5, H]];
    const curve = new T.CatmullRomCurve3(line.map(([x, y]) => new T.Vector3(x, y, 0)), false, 'centripetal').getPoints(13).map((v): V2 => P(v.x, v.y));
    poly(b, f, 0, 0, [P(-0.002, 0), P(cx, 0), P(cx, r), ...curve, P(-0.002, H)], bk + out, o.stone, -bk);
    const rim = copingSection(Math.min(0.12, top * 0.8), out + 0.08, 0.1, 0.03), run = s > 0 ? curve : curve.slice().reverse();
    moulding(b, f, run, rim, o.stone);
    volute(b, f, X(cx), g.shoulderY + r, r, s, o.stone, {out, d: 0.13, back: bk});
    const up = s > 0 ? 0 : Math.PI, dir = (a: number) => (s > 0 ? a : up - a);
    // leaves springing from behind the scroll up the wing
    for (const [x, y, len, a] of [[cx - r * 1.1, r * 0.5, W * 0.42, Math.PI * 0.86], [cx - r * 1.2, r * 0.8, W * 0.46, Math.PI * 0.72], [Math.max(top, W * 0.2), H * 0.16, H * 0.3, Math.PI * 0.58]]) leaf(b, f, X(x), g.shoulderY + y, len, r * 0.75, dir(a), 0.08, o.stone, out + 0.01);
    leaf(b, f, X(top * 0.55), g.shoulderY + H * 0.44, H * 0.4, top * 0.75, Math.PI / 2, 0.07, o.stone, out + 0.01);
  }
  if (o.ledge ?? true) {
    // under each wing only: the neck's brick runs on down into the front
    for (const s of [-1, 1]) { const a = g.axis + s * (g.neckHalf - 0.06), e = (s < 0 ? g.x0 : g.x1) + s * 0.03; corniceRun(b, f, Math.min(a, e), Math.max(a, e), g.shoulderY - 0.14, 0.18, out + 0.14, o.stone); }
  }
  neckCrown(b, f, g, o, th, out);
}
/** The neck's cornice and its crown: a field framed by a raking or arched moulding. */
function neckCrown(b: BuildingTools, f: Frame, g: NeckGableSpec, o: GableDress & {tympanum?: Col}, th: number, out: number) {
  const y = g.corniceY + g.corniceH, bk = th - STONE_BACK, half = o.crownHalf ?? g.corniceHalf, band = Math.min(0.2, (g.apexY - y) * 0.4);
  slab(b, f, g.axis, g.corniceY - 0.16, (g.neckHalf + 0.05) * 2, 0.17, bk + out + 0.05, o.stone, -bk);
  corniceRun(b, f, g.axis - g.corniceHalf, g.axis + g.corniceHalf, g.corniceY, g.corniceH, out + 0.26, o.stone, bk);
  if (g.apexY - y > 0.12) {
    const arc: V2[] = g.crown === 'segment' ? headArc(g, half - 0.02, y) : [[g.axis + half - 0.02, y], [g.axis, g.apexY], [g.axis - half + 0.02, y]];
    // a brick field goes to the brick's own back, a stone one to the stone's
    const fb = o.tympanum ? th : bk;
    poly(b, f, 0, 0, arc, fb + out, o.tympanum ?? o.stone, -fb);
    // the arched moulding is cut off level where it meets the cornice
    moulding(b, f, arc, corniceSection(band, out + 0.26, bk).map(([x, d]) => [x - band * 0.75, d] as V2), o.stone);
    if (o.shell) {
      const h = g.apexY - y - band, wide = half - band;
      for (let i = -3; i <= 3; i++) { const a = Math.PI / 2 - i * 0.44, r = 1 / Math.hypot(Math.cos(a) / wide, Math.sin(a) / h); leaf(b, f, g.axis, y + 0.03, r * 0.94, Math.min(wide, h) * 0.42, a, 0.08, o.stone, out + 0.01, 0.05); }
    }
  }
  if (o.crest) crest(b, f, g.axis, g.apexY, o.crest.h, o.crest.kind, o.stone, out + 0.1);
}

/**
 * Where a gable stands on its house (for `HouseShell.steps`): over the whole front the body stops at `top` for `depth` m and the
 * roof starts behind the gable, so a light cut through the gable shows its own glass and not the roof or the shell's gable end.
 * Take `a` and `b` 0.3 m past the house's party lines: a corner of the lot outside them keeps the full roof height, a slab across the gable.
 * `top` lies under the sill of the lowest light and is the gable's `footY`; the gable's `thick` is at least `depth`.
 */
export const gableSeat = (a: V2, b: V2, top: number, depth = 0.45) => ({a, b, top, depth});

/**
 * Carving over the plain claw pieces of a neckGable, for the houses whose claws are cut stone: a rim of leaves that
 * roughens the claw's outline, a second row on its face, and a festoon down either side of the neck. `size` scales the leaves.
 */
export function carvedClaws(b: BuildingTools, f: Frame, g: NeckGableSpec, o: {size?: number; festoon?: number; col?: Col} = {}) {
  const z = o.size ?? 1, c = o.col ?? 'stone', h = g.clawTopY - g.shoulderY;
  for (const side of [-1, 1] as const) {
    const edge = side < 0 ? g.x0 : g.x1, neck = g.axis + side * g.neckHalf, n = Math.round((h * 3.4 + 3) / z);
    for (let i = 0; i <= n; i++) {
      const a = (i + 0.25) / (n + 0.5) * Math.PI / 2, x = edge + (neck - edge) * Math.sin(a), y = g.shoulderY + h * (1 - Math.cos(a));
      const up = Math.PI / 2 - side * a * 0.55, len = (0.34 + 0.1 * (i % 2)) * z;
      leaf(b, f, x - side * 0.1 * z, y - 0.2 * z, len, 0.3 * z, up, 0.14 * z, c, 0.06, 0.14);
      leaf(b, f, x - side * 0.34 * z * Math.sin(a), y - 0.42 * z, len * 0.8, 0.26 * z, up - side * 0.7, 0.1 * z, c, 0.06, 0.08);
    }
    const drop = o.festoon ?? Math.min(1.9, h * 0.62);
    if (drop > 0) garland(b, f, g.axis + side * (g.neckHalf - 0.2), g.clawTopY - 0.1, drop, 0.3, c, 0.06);
  }
}
