/**
 * Amstel Hotel, Professor Tulpplein 1 (Cornelis Outshoorn, 1867), BAG pand 0363100012165491, with its river terrace and glass lounge.
 *
 * Rebuilt 2026-12-23 from photographs; the model before had grey-green walls, no entrance and a blank terrace. Measured on straightened
 * Gemeente Amsterdam panoramas (CC BY 4.0) in the frame of amstel-hotel-footprints.json (x runs south along the river, z west to the
 * water, y above NAP): river side TMX7316010203-001984_pano_0000_000358 to 362 (from a boat, January 2021) and
 * b_20241204_1003_Track12_Sphere_00077 and 00085; street side b_20241204_1003_Track13_Sphere_00143 and Track14_Sphere_00019; south end
 * TMX...001984_pano_0000_000349; north end 20241203_0939_Track10-1_Sphere_00277. Roof heights from 3DBAG. The middle of the river front
 * behind the lounge cannot be seen and stays plain at the ground storey; the depth of the porch is worked out from how it hides the wall.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, round, type Col, type Hole, type P2} from './masonry-front-kit';
import {wordOutlines} from './letter-outlines';
import {backFace, hull, slabWall, solid} from './shell-front-kit';

type P3 = [number, number, number];
const BRICK: Col = 'brick', YELLOW: Col = 'ochre', STONE: Col = 'stone', GREY: Col = 'concrete', IRON: Col = 'bronze', PORCH: Col = 'green', SASH: Col = 'frame', CREAM: Col = 'pink', LEAD: Col = 'copper', GOLD: Col = 'gold';
const win = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1});

/** Heights above NAP. */
const Y = {street: 1.9, plinth: 3.72, string: 8.9, first: 10.1, frieze: 17.0, cornice: 18.45, third: 19.25, architrave: 21.75, eave: 23.0};
/** Ground lines: the middle axis, half widths of its parts, and how far the parts stand forward. */
const MID = 0.87, EAST = -11.6, WEST = 6.3, FORWARD = 1.1, PIER = 0.22;
/** South and north halves: turret, long wall, pavilion (x, away from the middle). */
const S = {turret0: 5.5, turret1: 9.78, wall1: 29.25, end: 40.2}, N = {turret0: -3.78, turret1: -8.04, wall1: -27.5, end: -38.54};

type Ground = 'flat' | 'arch' | 'none';

/** One sash window in its stone frame with the little ears at the head. */
function sash(f: Front, h: Hole, o = 0, transom = 0.66) {
  f.glaze(h, {frame: SASH, depth: 0.24, lights: 2, transoms: [h.y0 + (h.y1 - (h.rise ?? 0) - h.y0) * transom], bar: 0.07, rail: true}, o);
}
function framed(f: Front, h: Hole) {
  const a = h.w / 2, g = a + 0.36, top = h.y1 + 0.34, at = (d: number, v: number): P2 => [h.t + d, v], ring = [at(-a, h.y0), at(-a, h.y1), at(a, h.y1), at(a, h.y0), at(g, h.y0), at(g, top), at(-g, top), at(-g, h.y0)].reverse();
  sash(f, h); f.face(ring, [], 0.1, STONE); f.rim(ring, 0, 0.1, STONE, false, ([u], [v]) => u !== v || Math.abs(Math.abs(u - h.t) - a) < 1e-6); strip(f, h.t - g - 0.1, h.t + g + 0.1, top, top + 0.17, 0, 0.19, STONE);
}
/** The stone band round an arched opening, in six pieces: its jambs, its curve and the outer edge. */
function archBand(f: Front, h: Hole, w: number, out: number) {
  const r = h.w / 2, cy = h.y1 - r, N = 6, p = (q: number, d: number): P2 => [h.t + d * Math.cos(q), cy + d * Math.sin(q)], qs = Array.from({length: N + 1}, (_, k) => Math.PI * k / N);
  const inner: P2[] = [[h.t + r, h.y0], ...qs.map(q => p(q, r)), [h.t - r, h.y0]], outer: P2[] = [[h.t + r + w, h.y0], ...qs.map(q => p(q, r + w)), [h.t - r - w, h.y0]];
  for (let i = 0; i + 1 < inner.length; i++) { const [a, b, c, d] = [inner[i], outer[i], outer[i + 1], inner[i + 1]]; f.quad([...a, out], [...b, out], [...c, out], [...d, out], STONE); f.quad([...b, 0], [...c, 0], [...c, out], [...b, out], STONE); }
}
/** A course seen from the street: its front and underside, its top where a rider can look down on it, and its ends when asked for. */
function strip(f: Front, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, c: Col, ends = false) {
  f.quad([t0, y0, o1], [t1, y0, o1], [t1, y1, o1], [t0, y1, o1], c); f.quad([t0, y0, o0], [t1, y0, o0], [t1, y0, o1], [t0, y0, o1], c); if (y1 < 5) f.quad([t0, y1, o1], [t1, y1, o1], [t1, y1, o0], [t0, y1, o0], c);
  const long = t1 - t0 > 13.5; // a long course is closed at the back as well: the model check wants no wide open sheets
  if (long) { f.quad([t1, y0, o0], [t0, y0, o0], [t0, y1, o0], [t1, y1, o0], c); if (y1 >= 5) f.quad([t0, y1, o1], [t1, y1, o1], [t1, y1, o0], [t0, y1, o0], c); }
  if (ends || long) { f.quad([t1, y0, o1], [t1, y0, o0], [t1, y1, o0], [t1, y1, o1], c); f.quad([t0, y0, o0], [t0, y0, o1], [t0, y1, o1], [t0, y1, o0], c); }
}
/** Blocks under a cornice: front, underside and sides (their tops are in the moulding). */
function blocks(f: Front, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, pitch: number, c: Col) {
  const n = Math.max(1, Math.round((t1 - t0) / pitch)), p = (t1 - t0) / n;
  for (let k = 0; k < n; k++) { const a = t0 + p * (k + 0.27), e = t0 + p * (k + 0.73); f.quad([a, y0, o1], [e, y0, o1], [e, y1, o1], [a, y1, o1], c); f.quad([a, y0, o0], [e, y0, o0], [e, y0, o1], [a, y0, o1], c); f.quad([e, y0, o1], [e, y0, o0], [e, y1, o0], [e, y1, o1], c); f.quad([a, y0, o0], [a, y0, o1], [a, y1, o1], [a, y1, o0], c); }
}
/** An iron balcony: floor, two rails, upright bars and a row of scrolls. */
function ironRail(f: Front, t0: number, t1: number, y: number, o: number, h = 0.95, c: Col = IRON, scrolls = true) {
  for (const q of [y + 0.06, y + h - 0.06]) strip(f, t0, t1, q - 0.035, q + 0.035, o - 0.03, o + 0.03, c);
  const n = Math.max(4, Math.round((t1 - t0) / 0.42)); for (let k = 0; k <= n; k++) { const t = t0 + (t1 - t0) * k / n; f.quad([t - 0.02, y, o], [t + 0.02, y, o], [t + 0.02, y + h, o], [t - 0.02, y + h, o], c); }
  if (scrolls) for (let k = 0; k < n; k++) { const t = t0 + (t1 - t0) * (k + 0.5) / n, v = y + h * 0.5, r = 0.13; f.quad([t - r, v, o], [t, v - r, o], [t + r, v, o], [t, v + r, o], c); }
}
function balcony(f: Front, t0: number, t1: number, out: number) {
  strip(f, t0 - 0.08, t1 + 0.08, 9.02, 9.17, 0, out + 0.08, GREY, true); ironRail(f, t0, t1, 9.17, out);
  for (const [t, s] of [[t0, -1], [t1, 1]] as const) for (const [y0, y1] of [[9.2, 9.27], [10.03, 10.1]]) { const p: P3[] = [[t, y0, 0], [t, y0, out], [t, y1, out], [t, y1, 0]]; if (s < 0) p.reverse(); f.quad(p[1], p[0], p[3], p[2], IRON); }
  const n = Math.max(2, Math.round((t1 - t0) / 1.6) + 1); for (let k = 0; k < n; k++) { const t = t0 + 0.15 + (t1 - t0 - 0.3) * k / (n - 1); f.quad([t - 0.13, 8.45, 0.06], [t + 0.13, 8.45, 0.06], [t + 0.13, 9.02, out * 0.8], [t - 0.13, 9.02, out * 0.8], GREY); f.tris([[t + 0.13, 8.45, 0.06], [t + 0.13, 9.02, 0], [t + 0.13, 9.02, out * 0.8], [t - 0.13, 8.45, 0.06], [t - 0.13, 9.02, out * 0.8], [t - 0.13, 9.02, 0]], GREY); }
}

/** Mouldings that run along a front and step out where the wall does: [t0, t1, o]. */
function courses(f: Front, spans: readonly (readonly [number, number, number])[]) {
  for (const [u0, u1, o] of spans) {
    const lap = o > 0 ? 0.045 : 0, t0 = u0 - lap, t1 = u1 + lap; // so its ends do not lie in the pier's own sides
    strip(f, t0, t1, Y.plinth - 0.95, Y.plinth - 0.16, o, o + 0.1, GREY, o > 0); strip(f, t0, t1, Y.plinth - 0.16, Y.plinth + 0.02, o, o + 0.2, STONE, o > 0);
    strip(f, t0, t1, 8.35, Y.string, o, o + 0.05, YELLOW); f.run([[-0.1, Y.string], [o + 0.12, Y.string], [o + 0.3, 9.02], [o + 0.3, 9.14], [-0.1, 9.2]], t0, t1, GREY);
    strip(f, t0, t1, 9.2, 9.92, o, o + 0.05, YELLOW); strip(f, t0, t1, 9.92, Y.first, o, o + 0.13, STONE);
    strip(f, t0, t1, Y.frieze, Y.cornice + 0.24, o, o + 0.08, STONE, o > 0); strip(f, t0, t1, Y.frieze, Y.frieze + 0.16, o, o + 0.17, STONE); blocks(f, t0, t1, Y.cornice - 0.02, Y.cornice + 0.24, o, o + 0.44, 1.15, STONE);
    f.run([[-0.1, Y.cornice + 0.24], [o + 0.5, Y.cornice + 0.24], [o + 0.6, Y.cornice + 0.42], [o + 0.66, Y.cornice + 0.62], [-0.1, Y.third]], t0, t1, STONE);
    strip(f, t0, t1, Y.architrave, 22.6, o, o + 0.08, STONE, o > 0); f.run([[-0.1, 22.6], [o + 0.16, 22.6], [o + 0.4, 22.78], [o + 0.46, Y.eave - 0.02], [-0.1, Y.eave]], t0, t1, STONE);
  }
}

/** An upright: its front and two sides. */
function post(f: Front, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, c: Col) {
  f.quad([t0, y0, o1], [t1, y0, o1], [t1, y1, o1], [t0, y1, o1], c); f.quad([t1, y0, o1], [t1, y0, o0], [t1, y1, o0], [t1, y1, o1], c); f.quad([t0, y0, o0], [t0, y0, o1], [t0, y1, o1], [t0, y1, o0], c);
}
/** A leaf of a capital: a small pyramid curling out at its top. */
function leaf(f: Front, t: number, y0: number, y1: number, r: number, o: number) {
  const tip = [t, y1 - 0.1, o + 0.12] as P3, a: P3 = [t - r, y1, o], e: P3 = [t + r, y1, o], d: P3 = [t, y0, o]; f.tris([d, e, tip, d, tip, a, a, tip, e], STONE);
}

/** A pier of a pavilion or turret: rusticated yellow brick below, one or two flat columns of two orders above. */
function pier(f: Front, t0: number, t1: number, shafts: readonly number[], o = 0) {
  const p = o + PIER, w = 0.36;
  post(f, t0, t1, 0, Y.plinth, o, p, GREY); post(f, t0, t1, Y.plinth, 8.35, o, p, YELLOW); for (let k = 0; k < 4; k++) strip(f, t0, t1, Y.plinth + 0.1 + k * 1.15, Y.plinth + 1.12 + k * 1.15, p, p + 0.05, YELLOW);
  post(f, t0, t1, 8.35, Y.architrave + 0.5, o, p, BRICK);
  for (const t of shafts) {
    post(f, t - w, t + w, Y.first + 0.3, 16.2, p, p + 0.14, YELLOW); f.box(t - w - 0.07, t + w + 0.07, Y.first, Y.first + 0.3, p, p + 0.21, STONE);
    f.slab([[t - w, 16.1], [t + w, 16.1], [t + w + 0.12, 16.88], [t + w + 0.12, 17.0], [t - w - 0.12, 17.0], [t - w - 0.12, 16.88]], p, p + 0.24, STONE); for (const s of [-1, 1]) leaf(f, t + s * 0.2, 16.28, 16.86, 0.17, p + 0.24);
    post(f, t - w, t + w, Y.third + 0.28, 21.35, p, p + 0.12, YELLOW); f.box(t - w - 0.06, t + w + 0.06, Y.third, Y.third + 0.28, p, p + 0.19, STONE); f.box(t - w - 0.05, t + w + 0.05, 21.35, Y.architrave, p, p + 0.19, STONE);
  }
}

/** Yellow stones radiating round an arch. */
function wedges(f: Front, h: Hole) {
  const cy = h.y1 - h.w / 2, r0 = h.w / 2 + 0.36, r1 = r0 + 0.42; for (let k = 0; k < 6; k++) { const a = Math.PI * (k + 0.28) / 6, e = Math.PI * (k + 0.72) / 6, p = (q: number, r: number): P2 => [h.t + r * Math.cos(q), cy + r * Math.sin(q)]; f.face([p(a, r0), p(a, r1), p(e, r1), p(e, r0)], [], 0.04, YELLOW); }
}

/** The four storeys of windows at `ts`, cut into one wall. */
function storeys(f: Front, t0: number, t1: number, ts: readonly number[], ground: Ground, {balconies = 'each' as 'each' | 'one' | 'none', stripes = true} = {}) {
  const w = 1.12, first = ts.map(t => win(t, w, 10.2, 12.45)), second = ts.map(t => win(t, w, 14.05, 16.1)), third = ts.map(t => win(t, w, 19.4, 21.0));
  const low = ground === 'flat' ? ts.map(t => win(t, 1.26, 3.85, 6.2)) : ground === 'arch' ? ts.map((t): Hole => ({...round(t, 1.32, 3.85, 7.7), seg: 6})) : [], light = ground === 'flat' ? ts.map(t => win(t, 1.26, 6.55, 7.45)) : [];
  slabWall(f, rect(t0, t1, 0, Y.eave - 0.05), [...low, ...light, ...first, ...second, ...third], BRICK, 0.24);
  for (const h of first) framed(f, h);
  for (const h of third) framed(f, h);
  for (const h of second) {
    framed(f, h); strip(f, h.t - 1.08, h.t + 1.08, 13.78, 13.96, 0, 0.32, GREY, true); f.face(rect(h.t - 0.95, h.t + 0.95, 13.45, 13.8), [], 0.05, YELLOW);
    strip(f, h.t - 0.62, h.t + 0.62, 14.44, 14.56, 0.02, 0.16, STONE); for (const d of [-0.45, -0.15, 0.15, 0.45]) f.face(rect(h.t + d - 0.06, h.t + d + 0.06, 13.96, 14.44), [], 0.13, STONE);
  }
  if (balconies === 'each') for (const t of ts) balcony(f, t - 0.98, t + 0.98, 0.42);
  if (balconies === 'one') balcony(f, ts[0] - 1.25, ts[ts.length - 1] + 1.25, 0.95);
  if (ground === 'flat') low.forEach((h, i) => { sash(f, h, 0, 0.7); f.glaze(light[i], {frame: SASH, depth: 0.24, lights: 1, bar: 0.07, rail: true}); f.slab(rect(h.t - 0.98, h.t + 0.98, Y.plinth, 7.86), 0, 0.09, STONE, [outline(h), outline(light[i])]); f.box(h.t - 1.06, h.t + 1.06, 7.86, 8.02, 0, 0.16, STONE); });
  if (ground === 'arch') for (const h of low) { sash(f, h); archBand(f, h, 0.36, 0.12); wedges(f, h); }
  if (ground !== 'none' && stripes) {
    const half = ground === 'flat' ? 1.02 : 0.98, edges = [t0, ...ts.flatMap(t => [t - half, t + half]), t1];
    for (let i = 0; i < edges.length; i += 2) if (edges[i + 1] - edges[i] > 0.12) for (let k = 0; k < 7; k++) f.face(rect(edges[i], edges[i + 1], 4.12 + k * 0.55, 4.25 + k * 0.55), [], 0.04, YELLOW);
  }
}

/** A dormer: front at depth `o`, its body running back into the roof. */
function dormer(f: Front, t: number, y0: number, w: number, h: number, o: number, big = false) {
  const hole: Hole = big ? {...round(t, w * 0.4, y0 + 0.45, y0 + h - 0.45), seg: 6} : win(t, w * 0.5, y0 + 0.22, y0 + h - 0.38), ring = rect(t - w / 2, t + w / 2, y0, y0 + h), back = o - (big ? 2.4 : 1.7);
  f.wall(ring, [hole], STONE, o, 0.16); f.rim(ring, back, o, STONE); f.glaze(hole, {frame: SASH, depth: 0.15, lights: 2, transoms: [y0 + h * 0.55], bar: 0.055, rail: true}, o);
  if (big) for (const s of [-1, 1]) post(f, t + s * (w / 2 - 0.13) - 0.13, t + s * (w / 2 - 0.13) + 0.13, y0, y0 + h, o, o + 0.09, STONE);
  if (big) { // pediment
    solid(f, t - w / 2 - 0.18, t + w / 2 + 0.18, y0 + h, y0 + h + 0.2, back, o + 0.24, STONE); const p: P2[] = [[t - w / 2 - 0.18, y0 + h + 0.2], [t + w / 2 + 0.18, y0 + h + 0.2], [t, y0 + h + 0.95]]; f.slab(p, back, o + 0.2, STONE);
  } else {
    const r = w / 2 + 0.12, arc: P2[] = Array.from({length: 6}, (_, k) => [t + r * Math.cos(Math.PI * k / 5), y0 + h + 0.4 * Math.sin(Math.PI * k / 5)] as P2); f.slab(arc, back, o + 0.16, STONE);
  }
}

/** A crouched lion holding a shield, on the corner block of a pavilion. */
function lion(f: Front, t: number, y: number, o: number) {
  const put = (g: T.BufferGeometry, x: number, u: number, z: number) => f.put(g.translate(t + x, y + u, o + z), STONE);
  put(new T.IcosahedronGeometry(0.46, 0).scale(0.85, 0.95, 1.1), 0, 0.42, -0.2); put(new T.CylinderGeometry(0.22, 0.34, 0.8, 6, 1, true), 0, 0.72, 0.1); put(new T.IcosahedronGeometry(0.32, 0), 0, 1.2, 0.14);
  for (const s of [-1, 1]) put(new T.BoxGeometry(0.16, 0.7, 0.18), s * 0.24, 0.35, 0.34); put(new T.BoxGeometry(0.4, 0.46, 0.08), 0, 0.5, 0.46);
}

/** A mansard: a base rectangle [x0, x1, z0, z1] at y0 rising to a smaller flat top, with an iron crest. */
function mansard(b: BuildingTools, base: readonly number[], y0: number, top: readonly number[], y1: number, crest: boolean) {
  const c = ([x0, x1, z0, z1]: readonly number[], y: number): P3[] => [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], lo = c(base, y0), hi = c(top, y1);
  hull(b, [...[0, 1, 2, 3].map(i => [[lo[i], lo[(i + 1) % 4], hi[(i + 1) % 4], hi[i]], 'slate'] as [P3[], Col]), [hi, 'slate'], [lo, 'slate']]);
  if (!crest) return;
  for (let i = 0; i < 4; i++) {
    const p = hi[i], q = hi[(i + 1) % 4], f = new Front(b, [q[0], q[2]], [p[0], p[2]]), n = Math.round(f.len / 1.1);
    solid(f, -0.06, f.len + 0.06, y1 - 0.12, y1 + 0.14, -0.1, 0.1, LEAD); for (let k = 0; k <= n; k++) f.put(new T.CylinderGeometry(0, 0.1, k % 4 ? 0.42 : 0.68, 4, 1, true).translate(f.len * k / n, y1 + (k % 4 ? 0.34 : 0.46), 0), LEAD);
  }
}

/** One long side, seen from outside. `at` turns a model x into the wall's own measure from the viewer's left. */
function longSide(b: BuildingTools, east: boolean) {
  const z = (o: number): number => east ? EAST - o : WEST + o, part = (x0: number, x1: number, o: number) => { const lo = Math.min(x0, x1), hi = Math.max(x0, x1); return east ? new Front(b, [hi, z(o)], [lo, z(o)]) : new Front(b, [lo, z(o)], [hi, z(o)]); };
  const other: Ground = east ? 'flat' : 'arch';
  for (const h of [S, N]) {
    // pavilion at the end: three windows between double columns
    const p = part(h.wall1, h.end, FORWARD), L = p.len, left = east === (h === S), c = L / 2;
    storeys(p, 0, L, [c - 2.06, c, c + 2.06], 'arch', {balconies: 'one', stripes: false}); const a0 = left ? -PIER : 0, a1 = left ? L : L + PIER;
    pier(p, a0, 2.1, [0.5, 1.56]); pier(p, L - 2.1, a1, [L - 1.56, L - 0.5]); courses(p, [[a0, 2.1, PIER], [2.1, L - 2.1, 0], [L - 2.1, a1, PIER]]);
    for (const t of [c - 2.06, c, c + 2.06]) p.disc(t, 17.75, 0.26, 0.12, STONE, 8);
    // long wall
    const w = part(h.turret1, h.wall1, 0), pitch = w.len / 6, ts = Array.from({length: 6}, (_, k) => pitch * (k + 0.5));
    storeys(w, 0, w.len, ts, other); courses(w, [[0, w.len, 0]]); for (const t of ts) dormer(w, t, Y.eave, 1.5, 1.95, -0.4);
    // turret beside the middle
    const q = part(h.turret0, h.turret1, FORWARD); storeys(q, 0, q.len, [q.len / 2], east ? 'arch' : 'none', {balconies: east ? 'none' : 'each', stripes: false});
    pier(q, 0, 1.0, [0.5]); pier(q, q.len - 1.0, q.len, [q.len - 0.5]); courses(q, [[0, 1.0, PIER], [1.0, q.len - 1.0, 0], [q.len - 1.0, q.len, PIER]]); turretTop(q);
  }
  // middle: three bays between flat columns, the name on the frieze
  const m = part(S.turret0, N.turret0, 0), c = m.len / 2, ts = [c - 3.05, c, c + 3.05];
  storeys(m, 0, m.len, ts, east ? 'arch' : 'none', {balconies: east ? 'none' : 'each', stripes: false}); for (const t of [c - 1.53, c + 1.53]) pier(m, t - 0.5, t + 0.5, [t]);
  courses(m, [[0, c - 2.03, 0], [c - 2.03, c - 1.03, PIER], [c - 1.03, c + 1.03, 0], [c + 1.03, c + 2.03, PIER], [c + 2.03, m.len, 0]]);
  name(m, c, 0.62, 6.6, 0.36);
  dormer(m, c, Y.eave, 3.1, 3.0, -0.35, true); m.put(new T.TorusGeometry(0.62, 0.17, 6, 12).translate(c, 28.95, -1.75), STONE); m.put(new T.CylinderGeometry(0.5, 0.5, 0.12, 12).rotateX(Math.PI / 2).translate(c, 28.95, -1.75), 'red');
  for (const y of [28.7, 28.95, 29.2]) for (const s of [-1, 1]) m.put(new T.BoxGeometry(0.28, 0.06, 0.04).rotateZ(s * Math.PI / 4).translate(c, y, -1.67), 'white');
  for (const s of [-1, 1]) m.put(new T.IcosahedronGeometry(0.42, 0).scale(1.5, 0.7, 0.8).translate(c + s * 1.15, 28.75, -1.75), STONE);
}

/** The gilded name on the frieze: letter faces standing off the stone (17 m up their edges cannot be seen). */
function name(f: Front, t: number, height: number, width: number, o: number) {
  f.tris(wordOutlines('AMSTELHOTEL', height, width).parts.flatMap(p => p.tris.flatMap(k => k.map(([u, v]): P3 => [t + u, 17.42 + v, o]))), GOLD);
}

/** The square stone top of a turret with its bell-shaped slate roof. */
function turretTop(f: Front) {
  const c = f.len / 2, w = 1.6, y0 = Y.eave, y1 = 26.35, front = rect(c - w, c + w, y0, y1), h: Hole = {...round(c, 1.0, 23.75, 25.75), seg: 6}, o = -0.3, back = o - 3.0;
  f.wall(front, [h], STONE, o, 0.18); f.rim(front, back, o, STONE); f.glaze(h, {frame: SASH, depth: 0.17, lights: 2, transoms: [24.9], bar: 0.06, rail: true}, o); f.face(front.map(([t, y]) => [t, y] as P2), [], back, STONE);
  for (const s of [-1, 1]) solid(f, c + s * 1.4 - 0.2, c + s * 1.4 + 0.2, y0, y1, o - 0.02, o + 0.12, STONE); solid(f, c - w - 0.22, c + w + 0.22, y1, y1 + 0.26, back - 0.2, o + 0.24, STONE);
  const g = new T.LatheGeometry([[2.3, 0], [2.2, 0.35], [1.8, 0.95], [1.1, 1.42], [0.38, 1.66], [0.22, 2.0], [0.02, 3.1]].map(([r, y]) => new T.Vector2(r, y)), 8).rotateY(Math.PI / 8).scale(0.86, 1, 0.8); f.put(g.translate(c, y1 + 0.24, o - 1.5), 'slate');
}

/** The narrow south and north ends: five bays between double columns. */
function endWall(b: BuildingTools, south: boolean) {
  const x = south ? S.end : N.end, zw = WEST + FORWARD, ze = EAST - FORWARD, f = south ? new Front(b, [x, zw], [x, ze]) : new Front(b, [x, ze], [x, zw]), L = f.len, c = L / 2, ts = [-2, -1, 0, 1, 2].map(k => c + k * 3.35);
  storeys(f, 0.02, L - 0.02, ts, 'arch'); pier(f, 0, 2.0, [0.42, 1.5]); pier(f, L - 2.0, L, [L - 1.5, L - 0.42]); courses(f, [[0, 2.0, PIER], [2.0, L - 2.0, 0], [L - 2.0, L, PIER]]);
  for (const [y0, y1] of [[Y.string, 9.2], [Y.cornice + 0.24, Y.third], [22.6, Y.eave]]) f.quad([L - 2, y0, -0.1], [2, y0, -0.1], [2, y1, -0.1], [L - 2, y1, -0.1], STONE); // the mouldings' backs
  name(f, c, 0.6, 6.0, 0.18); for (const s of [-1, 1]) { f.put(new T.TorusGeometry(0.24, 0.07, 5, 9).translate(c + s * 3.6, 17.72, 0.12), STONE); f.disc(c + s * 6.8, 17.72, 0.27, 0.12, STONE, 8); }
  for (const t of ts) dormer(f, t, Y.eave + 0.05, 1.5, 1.95, -0.8);
  for (const t of [1.0, L - 1.0]) { solid(f, t - 1.0, t + 1.0, Y.eave - 0.05, 23.75, -1.95, 0.05, STONE); solid(f, t - 1.12, t + 1.12, 23.75, 23.92, -2.05, 0.17, STONE); lion(f, t, 23.92, -0.95); }
}

/** The second pair of lion blocks stands on the inner corners of each pavilion. */
function innerBlocks(b: BuildingTools) {
  for (const h of [S, N]) for (const east of [true, false]) { const x = h.wall1 + Math.sign(h.wall1) * 1.05, z = east ? EAST - FORWARD : WEST + FORWARD, f = east ? new Front(b, [x + 1, z], [x - 1, z]) : new Front(b, [x - 1, z], [x + 1, z]); solid(f, 0, 2, Y.eave - 0.05, 23.75, -1.95, 0.05, STONE); solid(f, -0.12, 2.12, 23.75, 23.92, -2.05, 0.17, STONE); lion(f, 1, 23.92, -0.95); }
}

function body(b: BuildingTools) {
  const d = 0.34, e0 = EAST - FORWARD + d, e1 = EAST + d, w1 = WEST - d, w0 = WEST + FORWARD - d, half: P2[] = [[S.end - d, e0], [S.wall1, e0], [S.wall1, e1], [S.turret1, e1], [S.turret1, e0], [S.turret0, e0], [S.turret0, e1], [N.turret0, e1], [N.turret0, e0], [N.turret1, e0], [N.turret1, e1], [N.wall1, e1], [N.wall1, e0], [N.end + d, e0]];
  const flip = half.map(([x, z]) => [x, z === e0 ? w0 : w1] as P2).reverse(), g = (y0: number, y1: number) => new T.ExtrudeGeometry(new T.Shape([...half, ...flip].map(p => new T.Vector2(...p))), {depth: y1 - y0, bevelEnabled: false}).rotateX(Math.PI / 2).translate(0, y1, 0);
  b.add(g(0, 22.7), BRICK); b.add(g(22.69, 22.96), 'slate');
  // long roofs: steep slate to a flat ridge, the lift and plant rooms on top
  for (const h of [S, N]) {
    const [x0, x1] = [Math.min(h.turret0, h.wall1 + Math.sign(h.wall1)), Math.max(h.turret0, h.wall1 + Math.sign(h.wall1))], p: [number, number][] = [[EAST + 0.55, 22.9], [-9.9, 25.7], [-4.4, 27.08], [-2.2, 27.08], [4.6, 25.75], [WEST - 0.55, 22.9]];
    hull(b, [...p.slice(1).map((q, i) => [[[x0, p[i][1], p[i][0]], [x1, p[i][1], p[i][0]], [x1, q[1], q[0]], [x0, q[1], q[0]]], 'slate'] as [P3[], Col]), [p.map(([z, y]) => [x0, y, z] as P3), 'slate'], [p.map(([z, y]) => [x1, y, z] as P3), 'slate'], [[[x0, 22.9, EAST + 0.55], [x1, 22.9, EAST + 0.55], [x1, 22.9, WEST - 0.55], [x0, 22.9, WEST - 0.55]], 'slate']]);
    const c = (h.wall1 + h.end) / 2; mansard(b, [c - 4.35, c + 4.35, -11.45, 6.15], 22.9, [c - 3.05, c + 3.05, -9.95, 4.65], 28.36, true);
    for (const east of [true, false]) { const z = east ? EAST - FORWARD : WEST + FORWARD, f = east ? new Front(b, [c + 2, z], [c - 2, z]) : new Front(b, [c - 2, z], [c + 2, z]); dormer(f, 2, 23.05, 2.0, 2.7, -0.95, true); }
  }
  mansard(b, [N.turret0 + 0.15, S.turret0 - 0.15, EAST + 0.6, WEST - 0.6], 22.9, [N.turret0 + 1.25, S.turret0 - 1.25, -9.6, 4.3], 29.54, true);
  const f = new Front(b, [0, 0], [1, 0]); for (const [x0, x1, z0, z1, y] of [[8.4, 13, -3.8, 1.4, 28.65], [20.6, 24.9, -6.6, -1.9, 28.65], [-11.6, -8.3, -7.8, 1.8, 28.65], [-27.0, -23.4, -4.6, -1.7, 28.55]]) solid(f, x0, x1, 25.6, y, z0, z1, 'slate');
}

/** The entrance porch on the square: paired iron columns on a stone platform, a balcony on top, steps in the middle. */
function porch(b: BuildingTools) {
  const z0 = EAST - FORWARD - PIER, z1 = -17.3, f = new Front(b, [MID + 8.75, z1], [MID - 8.75, z1]), L = f.len, c = L / 2, back = z0 - z1, floor = 3.55, pairs = [-8.15, -4.95, -1.6, 1.6, 4.95, 8.15];
  solid(f, 0, L, 0, floor, -back - 0.05, -1.9, GREY); for (const [t0, t1] of [[0, 3.95], [L - 3.95, L]]) solid(f, t0, t1, 0, floor, -1.95, 0, GREY);
  for (let k = 0; k < 8; k++) solid(f, 3.95, L - 3.95, 0, floor - 0.2 * (k + 1), -1.95, -1.9 + 0.31 * (k + 1), GREY);
  for (const s of [-1, 1]) solid(f, c + s * 1.6 - 0.62, c + s * 1.6 + 0.62, 0, floor, -1.95, 0.1, GREY);
  for (const [t0, t1] of [[0.9, 3.2], [L - 3.2, L - 0.9]]) { solid(f, t0, t1, floor + 0.62, floor + 0.78, -0.42, -0.12, GREY); const n = 9; for (let k = 0; k < n; k++) f.put(new T.CylinderGeometry(0.075, 0.1, 0.62, 4, 1, true).translate(t0 + (t1 - t0) * (k + 0.5) / n, floor + 0.31, -0.27), GREY); }
  for (const d of pairs) {
    solid(f, c + d - 0.55, c + d + 0.55, floor, floor + 0.78, -0.6, 0.0, GREY); for (const s of [-1, 1]) { const t = c + d + s * 0.28; f.column(t, -0.3, floor + 0.78, 8.1, 0.13, PORCH, 8); solid(f, t - 0.19, t + 0.19, floor + 0.78, floor + 1.05, -0.49, -0.11, PORCH); }
    for (const o of [-back + 0.45]) f.column(c + d, o, floor, 8.1, 0.13, PORCH, 6);
  }
  solid(f, -0.15, L + 0.15, 8.1, 8.62, -back, 0.1, PORCH); solid(f, -0.4, L + 0.4, 8.62, 8.98, -back, 0.4, PORCH);
  ironRail(f, 0.1, L - 0.1, 8.98, 0.2, 1.0, IRON); for (const d of [...pairs.map(v => v * 1.02)]) solid(f, c + d - 0.42, c + d + 0.42, 9.0, 9.72, 0.0, 0.26, PORCH);
  for (const [a, e] of [[[MID + 8.75, z0], [MID + 8.75, z1]], [[MID - 8.75, z1], [MID - 8.75, z0]]] as [P2, P2][]) { const g = new Front(b, a, e); ironRail(g, 0.05, g.len - 0.05, 8.98, 0.1, 1.0, IRON); }
  for (const d of [-6.6, -3.3, 0, 3.3, 6.6]) solid(f, c + d - 0.16, c + d + 0.16, 7.5, 8.1, -2.7, -2.4, 'white');
}

/** The brick storey on the quay under the terrace, its parapet, and the glass lounge on top. */
function terrace(b: BuildingTools) {
  const top = 3.5, spans: [number, number, number, number][] = [[-28.3, -14.14, 16.6, 4], [-14.14, -11.28, 16.45, 1], [-11.28, 12.99, 17.4, 7], [12.99, 15.83, 16.4, 1], [15.83, 29.95, 16.47, 4]];
  for (const [x0, x1, z, n] of spans) {
    const f = new Front(b, [x0, z], [x1, z]), L = f.len, p = L / n, mid = n === 7, hs = Array.from({length: n}, (_, k): Hole => mid ? {t: p * (k + 0.5), w: 2.6, y0: 0.2, y1: 2.75, rise: 0.32, seg: 4} : {t: p * (k + 0.5), w: n === 1 ? 1.9 : 2.5, y0: 0.2, y1: 2.6});
    f.wall(rect(0, L, 0, top), hs, BRICK, 0, 0.24); const i0 = x0 < -28 ? 0.34 : 0, i1 = x1 > 29 ? 0.34 : 0; solid(f, i0, L - i1, 0, top - 0.1, WEST - z + 0.1, -0.34, BRICK); solid(f, i0, L - i1, top - 0.1, top + 0.02, WEST - z + 0.1, -0.34, GREY); f.rim(rect(0, L, 0, top), -0.3, 0, BRICK); backFace(f, rect(0, L, 0, top), -0.3, BRICK); f.box(0, L, 0, 0.12, 0, 0.1, GREY);
    for (const h of hs) { f.glaze(h, {frame: 'white', depth: 0.22, lights: 4, transoms: [1.9], bar: 0.08, rail: true}); }
    f.run([[-0.1, 2.98], [0.14, 2.98], [0.14, 3.12], [0.26, 3.2], [0.26, 3.42], [-0.1, 3.42]], -0.02, L + 0.02, STONE); solid(f, 0, L, 3.4, 3.62, -0.42, 0.18, STONE); solid(f, 0, L, 3.62, 3.86, -0.3, 0.06, CREAM);
    for (let k = 0; k <= n; k++) { const t = Math.min(L - 0.27, Math.max(0.27, p * k)); post(f, t - 0.27, t + 0.27, 3.62, 4.72, -0.42, 0.16, CREAM); solid(f, t - 0.32, t + 0.32, 4.72, 4.82, -0.47, 0.21, CREAM); if (k < n) ironRail(f, Math.max(0.55, t + 0.3), Math.min(L - 0.55, p * (k + 1) - 0.3), 3.86, -0.12, 0.72, 'white', false); if (k > 0 && k < n) { strip(f, t - 0.42, t + 0.42, 0.12, 1.25, 0, 0.14, CREAM, true); post(f, t - 0.09, t + 0.09, 1.95, 2.3, 0, 0.2, IRON); } }
    if (n > 1) for (let k = 0; k < n; k++) { const t = p * (k + 0.5); strip(f, t - 0.6, t + 0.6, 4.35, 4.6, -0.3, -0.02, IRON, true); f.put(new T.OctahedronGeometry(0.3, 0).scale(2.1, 0.8, 0.7).translate(t, 4.66, -0.16), 'copper'); }
  }
  // side walls of the terrace and the stairs down to the quay
  for (const s of [-1, 1]) {
    const x = s < 0 ? -28.3 : 29.95, zq = s < 0 ? 16.6 : 16.47, f = s < 0 ? new Front(b, [x, WEST + FORWARD + 0.4], [x, zq]) : new Front(b, [x, zq], [x, WEST + FORWARD + 0.4]), L = f.len, stair = s < 0 ? [0.3, 2.0] : [L - 2.0, L - 0.3], rail = s < 0 ? [2.3, L - 0.6] : [0.6, L - 2.3], h = win(s < 0 ? 5.8 : L - 5.8, 2.2, 0.2, 2.6);
    f.wall(rect(0, L, 0, top), [h], BRICK, 0, 0.2); f.glaze(h, {frame: 'white', depth: 0.19, lights: 4, transoms: [1.9], bar: 0.08, rail: true}); solid(f, rail[0] - 0.3, rail[1] + 0.3, 3.4, 3.86, -0.35, 0.12, CREAM); ironRail(f, rail[0], rail[1], 3.86, -0.1, 0.8, 'white', false); f.run([[-0.1, 2.98], [0.14, 2.98], [0.24, 3.2], [0.24, 3.42], [-0.1, 3.42]], 0, L, STONE);
    for (let k = 0; k < 12; k++) solid(f, stair[0], stair[1], 0, top - 0.29 * (k + 1), k * 0.48, (k + 1) * 0.48, GREY);
    // the sloping hand rail stands on the river side of the steps
    const t = s < 0 ? stair[1] + 0.06 : stair[0] - 0.06, a: P3 = [t, 4.45, 0], e: P3 = [t, 1.25, 5.76], th = 0.05; for (const dy of [0, -0.45]) for (const q of [-th, th]) f.quad([t + q, a[1] + dy, a[2]], [t + q, e[1] + dy, e[2]], [t + q, e[1] + dy + 0.08, e[2]], [t + q, a[1] + dy + 0.08, a[2]], IRON);
    for (let k = 0; k <= 4; k++) { const q = k / 4; solid(f, t - 0.03, t + 0.03, top - 3.24 * q - 0.1, 4.5 - 3.2 * q, 5.76 * q - 0.03 + (k ? 0 : 0.05), 5.76 * q + 0.03 + (k ? 0 : 0.05), IRON); }
  }
  lounge(b, top);
}

function lounge(b: BuildingTools, y0: number) {
  const eave = 8.35, wide = [MID - 11.85, MID + 11.85, WEST + 0.2, 13.35], mid = [MID - 8.95, MID + 8.95, WEST + 0.2, 14.8];
  const wall = (a: P2, e: P2, n: number) => {
    const f = new Front(b, a, e), L = f.len, p = L / n, hs = Array.from({length: L < 2 ? 0 : n}, (_, k) => win(p * (k + 0.5), p - 0.75, y0 + 0.25, 7.05));
    f.wall(rect(0, L, y0, eave), hs, CREAM, 0, 0.22); f.box(0, L, 7.3, 7.42, 0, 0.09, CREAM); f.run([[-0.1, 8.1], [0.08, 8.1], [0.22, 8.28], [0.22, 8.42], [-0.1, 8.42]], -0.1, L + 0.1, CREAM);
    for (const h of hs) f.glaze(h, {frame: 'white', depth: 0.2, lights: 6, transoms: [y0 + 2.4], bar: 0.07, rail: true}); for (let k = 0; k <= n; k++) { const t = Math.min(L - 0.24, Math.max(0.24, p * k)); f.box(t - 0.24, t + 0.24, y0, 8.42, 0, 0.13, CREAM); if (k) f.box(t - 0.1, t + 0.1, 5.5, 5.95, 0.13, 0.25, 'white'); }
  };
  const [x0, x1, zb, z1] = wide, [m0, m1, , z2] = mid; wall([x0, z1], [m0, z1], 1); wall([m1, z1], [x1, z1], 1); wall([m0, z2], [m1, z2], 5); wall([m0, z1], [m0, z2], 1); wall([m1, z2], [m1, z1], 1); wall([x0, WEST + FORWARD + 0.3], [x0, z1], 2); wall([x1, z1], [x1, WEST + FORWARD + 0.3], 2);
  // glass roofs: a steep lower slope, a flatter upper one, white ribs
  const glassRoof = (r: readonly number[], h: number, inset: number, ribs: number) => {
    const [a, c, zq, z] = r, zt = z - inset, lo: P3[] = [[a, eave, zq], [c, eave, zq], [c, eave, z], [a, eave, z]], hi: P3[] = [[a + inset, h, zq], [c - inset, h, zq], [c - inset, h, zt], [a + inset, h, zt]];
    hull(b, [[[lo[3], lo[2], hi[2], hi[3]], 'canopyGlass'], [[lo[0], lo[3], hi[3], hi[0]], 'canopyGlass'], [[lo[1], lo[2], hi[2], hi[1]], 'canopyGlass'], [hi, 'canopyGlass'], [[lo[0], lo[1], hi[1], hi[0]], 'canopyGlass'], [lo, 'canopyGlass']]);
    const bar = (p: P3, q: P3) => { const u = new T.Vector3(...p), v = new T.Vector3(...q).sub(u), l = v.length(); b.add(new T.BoxGeometry(0.07, 0.09, l).translate(0, 0.02, l / 2).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), v.normalize())), LEAD, p[0], p[1], p[2]); };
    for (let k = 0; k <= ribs; k++) { const q = k / ribs; bar([a + inset + (c - a - 2 * inset) * q, h, zt], [a + inset + (c - a - 2 * inset) * q, eave, z]); } bar([a, eave, z], hi[3]); bar([c, eave, z], hi[2]); bar(hi[3], hi[2]);
    for (const [x, s] of [[a, 1], [c, -1]]) for (let k = 1; k < 4; k++) { const zz = zt - (zt - zq) * (k - 1) / 3; bar([x, eave, zz], [x + s * inset, h, zz]); }
  };
  glassRoof(wide, 10.3, 2.3, 13); glassRoof([m0 + 0.05, m1 - 0.05, WEST + 0.25, z2 - 0.02], 11.4, 2.6, 14);
}

/** Low parts at the ends: the terrace with a stone balustrade on the south side, the area walls on the north. */
function lowEnds(b: BuildingTools) {
  const x = 43.9, z0 = 6.2, z1 = -11.34, f = new Front(b, [x, z0], [x, z1]), L = f.len, hs = [2.6, 6.7, 10.8, 14.9].map(t => win(t, 1.8, 1.7, 2.7));
  f.wall(rect(0, L, 0, 3.4), hs, BRICK, 0, 0.2); solid(f, 0, L, 0, 3.3, S.end - x + 0.05, -0.34, BRICK); solid(f, 0, L, 3.3, 3.42, S.end - x + 0.05, -0.34, GREY); f.rim(rect(0, L, 0, 3.4), -0.3, 0, BRICK); backFace(f, rect(0, L, 0, 3.4), -0.3, BRICK); for (const h of hs) { f.glaze(h, {frame: 'white', depth: 0.19, lights: 3, transoms: [], bar: 0.07, rail: true}); f.box(h.t - 1.1, h.t + 1.1, 1.55, 1.68, 0, 0.12, GREY); }
  for (const [a, e, n] of [[[x, z0], [x, z1], 6], [[S.end + PIER + 0.05, z0], [x, z0], 1], [[x, z1], [S.end + PIER + 0.05, z1], 1]] as [P2, P2, number][]) {
    const g = new Front(b, a, e), p = g.len / n; solid(g, 0, g.len, 3.36, 3.62, -0.4, 0.14, GREY); solid(g, 0, g.len, 4.32, 4.5, -0.36, 0.08, GREY);
    for (let k = 0; k <= n; k++) { const t = Math.min(g.len - 0.3, Math.max(0.3, p * k)); solid(g, t - 0.3, t + 0.3, 3.62, 4.34, -0.34, 0.06, GREY); if (k < n) for (let j = 1; j < 7; j++) g.put(new T.CylinderGeometry(0.075, 0.1, 0.7, 4, 1, true).translate(p * k + p * j / 7, 3.97, -0.14), GREY); }
  }
  for (const [xa, za, zb, y] of [[-42.2, -12.4, -5.65, 2.5], [-42.66, -0.9, 6.55, 3.3]]) { const g = new Front(b, [xa, za], [xa, zb]); solid(g, 0, g.len, 0, y - 0.18, N.end - xa - 0.05 > 0 ? -(N.end - xa - 0.05) : -1, 0, BRICK); solid(g, -0.06, g.len + 0.06, y - 0.18, y, -(N.end - xa - PIER - 0.02), 0.08, GREY); ironRail(g, 0.1, g.len - 0.1, y, -0.15, 1.0, IRON, false); }
}

export function buildAmstelHotel(_id: string, _w: number, _d: number, b: BuildingTools) {
  body(b); longSide(b, true); longSide(b, false); endWall(b, true); endWall(b, false); innerBlocks(b); porch(b); terrace(b); lowEnds(b);
}
