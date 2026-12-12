import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {poly, put, slab, type Frame} from './nearbar-kit';
import type {Surface} from './worship-shell';

/**
 * Symmetric gables over an irregular 3DBAG shell (2026-11-20, landmarks r7 lane, De Kroon's Amstel front and tower crest).
 *
 * The LoD2.2 shell of a gabled front is often lopsided: the ridge sits off the gable axis, the eaves step between
 * neighbouring roof planes, and a decorative topgevel shows up as a lump in the roof instead of a clean outline. Drawing
 * a symmetric gable in front of that shell leaves the lopsided roof sticking out round it. This module does the two
 * halves of the fix:
 *  - `reshapeShell` edits the shell's vertices, not its topology: in a band behind one front it clamps the front edge to
 *    a single eaves line and snaps a ridge band to one height, and in a region it compresses heights above a level (a
 *    tower roof the scan drew too tall). Walls that collapse to nothing are dropped.
 *  - the outlines (`pointedGableOutline`, `bellCrestOutline`) are pure and symmetric about their axis, and `gableWall`
 *    draws one as a solid wall `thick` deep with its face `out` proud of the front, so nothing is coplanar with the shell.
 *    `pointedGable` adds stone copings along the rakes, pinnacles on the feet and a finial on the apex.
 *
 * Coordinates: the nearbar-kit wall frame (t along the wall to the viewer's right, y up, out from the wall). Shell
 * surfaces are native [x, y, z] (x east, y up, z south), as bag-shell-prepare writes them.
 */
export type V2 = [number, number];

/** Position of a native point in a wall frame: t along, d into the building (positive behind the wall plane). */
export function frameCoords(f: Frame, x: number, z: number): {t: number; d: number} {
  const dx = x - f.origin[0], dz = z - f.origin[1];
  return {t: dx * f.tangent[0] + dz * f.tangent[1], d: -(dx * f.n[0] + dz * f.n[1])};
}

export interface FrontClamp {
  frame: Frame;
  /** The front's extent along the frame (t); vertices up to 0.3 m past either end are included (corner vertices). */
  t0: number;
  t1: number;
  /** Depth of the band treated as the front edge: vertices closer than this to the wall plane get the eaves height. */
  front: number;
  /** The single eaves line. Front-band vertices at or above `eaves - reach` are moved to it. */
  eaves: number;
  /** How far below the eaves a front vertex may sit and still be pulled up to it (default 0.6 m). */
  reach?: number;
  /** Optional ridge band: vertices behind the front band, within maxDepth, with lo <= y <= hi are set to `to`. */
  ridge?: {lo: number; hi: number; to: number; maxDepth: number};
}
export interface Compress {
  /** Region test on native (x, z). */
  inside: (x: number, z: number) => boolean;
  /** Heights above y0 are scaled by s about y0. */
  y0: number;
  s: number;
}
/**
 * Snap band (2026-11-20, landmarks r9, the Oranjekerk's lumpy hipped roof): inside a region, vertices with lo <= y <= hi
 * are set to `to`. One eaves line and one ridge height over a scan that drew them 13.4-14.2 m and 21.6-22.8 m.
 */
export interface Snap {
  inside: (x: number, z: number) => boolean;
  lo: number;
  hi: number;
  to: number;
}

const yspan = (s: Surface) => { const ys = s.rings[0].map(p => p[1]); return Math.max(...ys) - Math.min(...ys); };

/** Vertex edits for a symmetric gable over an irregular shell; returns new surfaces (the input is not touched). */
export function reshapeShell(surfaces: Surface[], o: {fronts?: FrontClamp[]; compress?: Compress[]; snap?: Snap[]}): Surface[] {
  const move = (p: number[]): number[] => {
    let y = p[1];
    for (const sn of o.snap ?? []) if (y >= sn.lo && y <= sn.hi && sn.inside(p[0], p[2])) { y = sn.to; break; }
    for (const c of o.compress ?? []) if (y > c.y0 && c.inside(p[0], p[2])) y = c.y0 + (y - c.y0) * c.s;
    for (const fc of o.fronts ?? []) {
      const {t, d} = frameCoords(fc.frame, p[0], p[2]);
      if (t < fc.t0 - 0.3 || t > fc.t1 + 0.3) continue;
      if (d < fc.front && y >= fc.eaves - (fc.reach ?? 0.6)) y = fc.eaves;
      else if (fc.ridge && d >= fc.front && d <= fc.ridge.maxDepth && y >= fc.ridge.lo && y <= fc.ridge.hi) y = fc.ridge.to;
    }
    return [p[0], y, p[2]];
  };
  const out: Surface[] = [];
  for (const s of surfaces) {
    const r = {...s, rings: s.rings.map(ring => ring.map(move))};
    // a wall the edit flattened to a line (a 30 cm step between roof planes) is gone
    if (r.type === 'WallSurface' && yspan(r) < 0.05) continue;
    out.push(r);
  }
  return out;
}

export interface PointedGableSpec {
  /** Axis (t), half-width at the foot, foot height (the eaves line) and apex height. */
  axis: number;
  half: number;
  footY: number;
  apexY: number;
}
/** Triangle outline, counter-clockwise in (t, y). */
export function pointedGableOutline(g: PointedGableSpec): V2[] {
  return [[g.axis - g.half, g.footY], [g.axis + g.half, g.footY], [g.axis, g.apexY]];
}

export interface BellCrestSpec {
  axis: number;
  /** Half-width at the foot, at the neck, and the radius of the round head. */
  half: number;
  neckHalf: number;
  footY: number;
  /** Height where the concave shoulders meet the neck, and the top of the neck (where the round head starts). */
  shoulderY: number;
  neckTopY: number;
  /**
   * The head's rise over the neck top (lane mon-herengracht-155-165-20261211): a half-ellipse, flatter than the half-round,
   * so a wide neck can carry the low crown the photo shows (Herengracht 161's crown rises 0.6 m over a 2.4 m neck; a
   * half-round head 1.2 m high stood 0.6 m over it). Absent: `neckHalf`, the half-round as before.
   */
  headRise?: number;
  /**
   * The shoulder curve from the foot to the neck (lane mon-geldersekade-20261212). Absent: the concave flare, leaving the foot
   * level and meeting the neck upright (the bell gables of Prins Hendrikkade 96 and 99), byte-identical to before.
   * `convex`: rises upright from the foot and meets the neck level, bulging out (a rounded top, Prins Hendrikkade 105's
   * rollagentop). `ogee`: upright at the foot and at the neck with the inward swing between, the in- and outswung top of
   * Geldersekade 45 ("gevel onder in- en uitgezwenkte top").
   */
  shoulder?: 'convex' | 'ogee';
}
/** Curved (bell) crest: concave shoulders from the foot into a neck, a half-round head; counter-clockwise in (t, y). */
export function bellCrestOutline(g: BellCrestSpec, steps = 6): V2[] {
  const side = (s: -1 | 1): V2[] => {
    const pts: V2[] = [];
    const x0 = g.axis + s * g.half, x1 = g.axis + s * g.neckHalf, dx = x1 - x0, dy = g.shoulderY - g.footY;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI / 2, t = i / steps;
      if (g.shoulder === 'convex') pts.push([x0 + dx * (1 - Math.cos(a)), g.footY + dy * Math.sin(a)]);
      else if (g.shoulder === 'ogee') pts.push([x0 + dx * t * t * (3 - 2 * t), g.footY + dy * t]);
      else pts.push([x0 + dx * Math.sin(a), g.footY + dy * (1 - Math.cos(a))]);
    }
    return pts;
  };
  const right = side(1), left = side(-1).reverse();
  const head: V2[] = [];
  for (let i = 0; i <= steps * 2; i++) {
    const a = (i / (steps * 2)) * Math.PI;
    head.push([g.axis + g.neckHalf * Math.cos(a), g.neckTopY + (g.headRise ?? g.neckHalf) * Math.sin(a)]);
  }
  // foot left -> foot right, up the right shoulder, over the head right to left, down the left shoulder
  const ring: V2[] = [[g.axis - g.half, g.footY], ...right, [g.axis + g.neckHalf, g.neckTopY], ...head.slice(1, -1), [g.axis - g.neckHalf, g.neckTopY], ...left.slice(0, -1)];
  return dedupe(ring);
}

function dedupe(r: V2[]): V2[] {
  const out: V2[] = [];
  for (const p of r) { const q = out[out.length - 1]; if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6) out.push(p); }
  const a = out[0], z = out[out.length - 1];
  if (out.length > 1 && Math.hypot(a[0] - z[0], a[1] - z[1]) < 1e-6) out.pop();
  return out;
}

/**
 * Rollagen (lane mon-herengracht-pass2-20261212): the course of bricks laid on edge that caps a gable's outline where its
 * stone coping was taken off, as on the 19th-century "rollagentop" bells (Herengracht 175, rijksmonument 1568: "pilastergevel
 * ... met ... rollagentop (XIX)"; Singel 162, rm 5309: "later versoberde klokvormige top"). The photo shows a band a brick
 * long running proud round the curve, its joints radial; the kit drew the outline alone. Layout only: the band as one ring
 * (outer edge along the outline, inner edge `width` inside it) and, with `pitch`, the joints as thin radial quads across it.
 * The path runs over the outline from its second vertex round to its first, so a kit outline (its first edge the foot, left
 * to right, counter-clockwise) is capped over the top and not along the foot; the band's inner edge stops at the foot line.
 */
export function rollaagCourse(outline: V2[], width: number, o: {pitch?: number; joint?: number} = {}): {band: V2[]; joints: V2[][]} {
  if (outline.length < 3) throw Error('rollaagCourse: an outline of three or more points');
  if (!(width > 0)) throw Error('rollaagCourse: positive width');
  const path = [...outline.slice(1), outline[0]], n = path.length, foot = Math.min(outline[0][1], outline[1][1]);
  const segN = (i: number): V2 => { const [a, b] = [path[i], path[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; };
  const inner: V2[] = path.map((p, i) => {
    const nA = i > 0 ? segN(i - 1) : null, nB = i < n - 1 ? segN(i) : null;
    if (!nA || !nB) { const m = (nA ?? nB)!; return [p[0] + m[0] * width, p[1] + m[1] * width]; }
    const m: V2 = [nA[0] + nB[0], nA[1] + nB[1]], L = Math.hypot(m[0], m[1]) || 1, c = Math.max(0.5, (m[0] * nA[0] + m[1] * nA[1]) / L);
    return [p[0] + (m[0] / L) * width / c, p[1] + (m[1] / L) * width / c];
  }).map(q => [q[0], Math.max(q[1], foot)] as V2);
  const r = (v: V2): V2 => [Math.round(v[0] * 1e6) / 1e6 + 0, Math.round(v[1] * 1e6) / 1e6 + 0];
  const band = [...path, ...inner.slice().reverse()].map(r);
  const joints: V2[][] = [];
  if (o.pitch) {
    if (!(o.pitch > 0)) throw Error('rollaagCourse: positive joint pitch');
    const jw = o.joint ?? 0.02, lens = path.slice(0, -1).map((p, i) => Math.hypot(path[i + 1][0] - p[0], path[i + 1][1] - p[1]));
    const total = lens.reduce((a, v) => a + v, 0);
    for (let d = o.pitch / 2; d < total; d += o.pitch) {
      let i = 0, acc = 0;
      while (i < lens.length - 1 && acc + lens[i] < d) acc += lens[i++];
      const f = (d - acc) / lens[i], lerp = (a: V2, b: V2): V2 => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
      const P = lerp(path[i], path[i + 1]), m = segN(i), Q: V2 = [P[0] + m[0] * width, Math.max(foot, P[1] + m[1] * width)];
      const tx = (path[i + 1][0] - path[i][0]) / lens[i], ty = (path[i + 1][1] - path[i][1]) / lens[i], h = jw / 2;
      joints.push(([[P[0] - tx * h, P[1] - ty * h], [Q[0] - tx * h, Q[1] - ty * h], [Q[0] + tx * h, Q[1] + ty * h], [P[0] + tx * h, P[1] + ty * h]] as V2[]).map(r));
    }
  }
  return {band, joints};
}
/** Draws rollagen over a gable outline (see `rollaagCourse`): the band `proud` m off a gable face at `out` (sunk 5 cm behind
 * it), in `colour`; with `joints`, the radial joints 5 mm proud of the band in their colour. */
export function rollaagBand(b: BuildingTools, f: Frame, outline: V2[], o: {width: number; colour: Col; out?: number; proud?: number; joints?: {pitch: number; colour: Col; width?: number}}) {
  const out = o.out ?? 0.05, proud = o.proud ?? 0.04, c = rollaagCourse(outline, o.width, o.joints ? {pitch: o.joints.pitch, joint: o.joints.width} : {});
  poly(b, f, 0, 0, c.band, proud + 0.05, o.colour, out - 0.05);
  for (const j of c.joints) poly(b, f, 0, 0, j, 0.005, o.joints!.colour, out + proud);
}

/** True when an outline is mirror-symmetric about `axis` (every vertex has a mirror vertex). */
export function isSymmetric(r: V2[], axis: number, eps = 1e-6): boolean {
  return r.every(p => r.some(q => Math.abs(q[0] - (2 * axis - p[0])) < eps && Math.abs(q[1] - p[1]) < eps));
}

type Col = Parameters<BuildingTools['add']>[1];

/** A gable outline as a solid wall: face `out` proud of the wall plane, `thick` deep behind it. */
export function gableWall(b: BuildingTools, f: Frame, outline: V2[], thick: number, colour: Col, out = 0.05, openings?: GableOpening[]) {
  if (!openings?.length) { poly(b, f, 0, 0, outline, thick + out, colour, -thick); return; }
  const cut = cutGable(outline, openings);
  poly(b, f, 0, 0, cut.outline, thick + out, colour, -thick, cut.holes);
  // the glazing the wall's part of the cut carries, on up through the gable's part (2 cm thick, its face `depth` back)
  const foot = Math.min(...outline.map(p => p[1])), top = Math.max(...outline.map(p => p[1]));
  for (const o of openings) {
    const y0 = Math.max(o.y[0], foot), y1 = Math.min(o.y[1], top - 0.01), d = o.depth ?? 0.18;
    if (y1 - y0 > 0.01 && o.back !== null) slab(b, f, o.s, y0, o.w, y1 - y0, 0.02, o.back ?? 'glass', -d - 0.02);
  }
}
/** An opening (t centre, width, sill and head heights) on a gable front: cut through the gable solid as well as the wall
 * behind it, so a window across the gable's foot is one opening (lane mon-gable-cut-20261211). The wall's cut is the
 * caller's (a window on the front). */
export type GableOpening = {s: number; w: number; y: [number, number];
  /** the glazing's colour behind the gable's part (null: none) and how far back its face stands (the wall opening's depth,
   * default 18 cm, hand-block-kit's) */
  back?: Col | null; depth?: number};
/**
 * The gable outline with the openings cut out: an opening reaching down to the foot notches the outline's foot edge (the solid
 * stands either side of it and over its head), one wholly above the foot becomes a hole. The part of an opening below the
 * foot is the wall's alone; an opening outside the outline's span or entirely below its foot cuts nothing.
 */
export function cutGable(outline: V2[], openings: GableOpening[]): {outline: V2[]; holes: V2[][]} {
  const foot = Math.min(...outline.map(p => p[1])), top = Math.max(...outline.map(p => p[1]));
  let ring = outline.slice();
  const holes: V2[][] = [];
  for (const o of openings) {
    const x0 = o.s - o.w / 2, x1 = o.s + o.w / 2, y1 = Math.min(o.y[1], top - 0.01);
    if (y1 <= foot + 0.01) continue;
    if (o.y[0] > foot + 0.01) { holes.push([[x0, o.y[0]], [x1, o.y[0]], [x1, y1], [x0, y1]]); continue; }
    // the foot edge holding [x0, x1]: insert the notch in the edge's own direction
    const k = ring.findIndex((a, i) => {
      const c = ring[(i + 1) % ring.length];
      return Math.abs(a[1] - foot) < 1e-6 && Math.abs(c[1] - foot) < 1e-6 && Math.min(a[0], c[0]) < x0 && Math.max(a[0], c[0]) > x1;
    });
    if (k < 0) continue;
    const a = ring[k], c = ring[(k + 1) % ring.length], fwd = c[0] > a[0];
    const notch: V2[] = fwd ? [[x0, foot], [x0, y1], [x1, y1], [x1, foot]] : [[x1, foot], [x1, y1], [x0, y1], [x0, foot]];
    ring = [...ring.slice(0, k + 1), ...notch, ...ring.slice(k + 1)];
  }
  return {outline: ring, holes};
}

/** Pinnacle: square shaft and pyramid cap, its back on the wall plane. */
export function pinnacle(b: BuildingTools, f: Frame, t: number, y0: number, h: number, w: number, shaft: Col, cap: Col, out = 0) {
  slab(b, f, t, y0, w, h, w, shaft, out);
  const capH = w * 1.6;
  const g = new T.ConeGeometry(w * 0.72, capH, 4).rotateY(Math.PI / 4).translate(0, h + capH / 2, w / 2);
  put(b, f, g, t, y0, out, cap);
}

/**
 * Pointed (triangular) topgevel: the gable wall, stone copings along both rakes, a pinnacle on each foot and a finial on
 * the apex. The copings straddle the rake line (half above, half buried) so they share no plane with the wall.
 */
export function pointedGable(b: BuildingTools, f: Frame, g: PointedGableSpec, o: {wall: Col; coping: Col; thick?: number; out?: number; feet?: boolean; finial?: number}) {
  const thick = o.thick ?? 0.45, out = o.out ?? 0.05;
  gableWall(b, f, pointedGableOutline(g), thick, o.wall, out);
  const rise = g.apexY - g.footY, run = g.half, L = Math.hypot(run, rise), a = Math.atan2(rise, run);
  for (const s of [-1, 1] as const) {
    const cg = new T.BoxGeometry(L + 0.1, 0.24, thick + out + 0.12).translate(0, 0, (thick + out + 0.12) / 2);
    cg.rotateZ(s < 0 ? a : -a);
    put(b, f, cg, g.axis + s * run / 2, g.footY + rise / 2, -thick, o.coping);
  }
  if (o.feet ?? true) for (const s of [-1, 1]) pinnacle(b, f, g.axis + s * (g.half - 0.15), g.footY - 0.4, 1.3, 0.38, o.wall, o.coping, out + 0.02);
  const fin = o.finial ?? 0.9;
  if (fin > 0) slab(b, f, g.axis, g.apexY - 0.1, 0.26, fin, 0.3, o.coping, out - 0.1);
}
