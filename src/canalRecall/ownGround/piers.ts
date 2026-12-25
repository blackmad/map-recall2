// Piers and pontoons over the water (pure): OSM `man_made=pier` drawn as a low deck where it stands over mapped water.
//
// Feedback ee2b30 (2026-11-19, Haparandadam): "missing land under lightposts". The BGT lamp posts on the
// Haparandasteiger (way 171610575) and the long jetty west of it stood in open water: the own ground's water is the
// OpenFreeMap z14 snapshot (elevation-v1), which has no piers, and the OSM ground extract keeps none either. The
// orthophoto shows every one of those lamps on a pier OSM maps (scripts/own-ground/fetch-piers.ts → piers-v1).
//
// Rule: each pier's outline (a closed way as drawn; an open way buffered to its `width`, PIER_LINE_WIDTH_M without one)
// is clipped to the cell's water polygons, so only the part over water is drawn and nothing changes on land. Its top
// stands PIER_FREEBOARD_M over the water it lies in: a jetty for small boats just over it, a harbour pier higher. The
// deck is boards PIER_DECK_M thick on posts, or on a float (floating=yes); one that ends short of the shore gets a
// gangway or steps to it (pierGangways). Until 2026-12-22 each was one solid block 0.9 m high, sides down past the water
// line ("wtf is this?", the user at the boat hirer on the Singelgracht). The top is vertex-coloured into `deckTop`, the
// rest into `deckBody` (the deck layers: never cut by the water mask). The same placed outlines answer `pierTopAt`, the
// base street furniture stands on (gameGround.ts surfaceBase).

import polygonClipping, { type MultiPolygon, type Polygon, type Ring } from 'polygon-clipping';
import earcut from 'earcut';
import { emptyMesh, vertex, type MeshArrays } from './drape.js';
import type { Vec2 } from './surface.js';
import type { WaterGeometry } from './water.js';

type RGB = [number, number, number];
type LngLat = [number, number];

/** One pier as the extract stores it: `g` lng/lat (6 dp), `a` a closed outline, `f` floating=yes, `w` an open way's width (m). */
export interface PierRecord { id: number; g: LngLat[]; a?: 1; f?: 1; w?: number }
export interface PiersExtract { version: 1; source: string; licence: string; fetched: string; piers: PierRecord[] }

/** Top over the water it lies in, metres: a harbour pier, a jetty for small boats, and a floating pontoon (floating=yes). */
export const PIER_FREEBOARD_M = { fixed: 0.9, jetty: 0.45, floating: 0.5 } as const;
/** Up to this mean width a fixed pier is a jetty for small boats, metres. */
export const PIER_JETTY_WIDTH_M = 4;
/** Thickness of the deck; under it are posts, PIER_POST_STEP_M apart along the edge. */
export const PIER_DECK_M = 0.14, PIER_POST_STEP_M = 4;
/** Boards are drawn this wide, two tones by turns (wider on a deck that would need over PIER_BOARDS_MAX). */
export const PIER_BOARD_M = 0.8, PIER_BOARDS_MAX = 160;
/** A pier that ends this near the shore, metres, gets a gangway; nearer than the first it touches it already. */
export const PIER_GANGWAY_M = { from: 0.3, to: 6, width: 1.2, steepest: 0.35 } as const;
/** Width of an open pier way without a `width` tag, metres (Amsterdam mooring fingers and jetties: 1-2.5 m). */
export const PIER_LINE_WIDTH_M = 1.6;
/** Sides reach this far under the water line, metres. */
export const PIER_SKIRT_M = 0.25;
/** A clipped piece smaller than this is dropped, square metres (a sliver along the shore line). */
export const PIER_MIN_AREA_M2 = 0.5;
export const PIER_COLOURS = { top: [0.62, 0.54, 0.44] as RGB, topB: [0.55, 0.475, 0.385] as RGB, side: [0.42, 0.35, 0.28] as RGB, post: [0.36, 0.30, 0.25] as RGB, float: [0.30, 0.32, 0.33] as RGB };

/** A pier in the game frame: its outline (CCW), box, top over the water and floating flag. */
export interface PlacedPier { id: number; ring: Vec2[]; bbox: [number, number, number, number]; floating: boolean; /** Low over the water, for small boats. */ jetty: boolean }

const area2 = (r: readonly Vec2[]): number => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += (r[j][0] - r[i][0]) * (r[j][1] + r[i][1]); return s / 2; };
const boxOf = (r: readonly Vec2[]): [number, number, number, number] => r.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [Infinity, Infinity, -Infinity, -Infinity] as [number, number, number, number]);

/** An open polyline buffered to `width` as one polygon (square ends, mitred joins clamped): the union of its segment boxes. */
export function bufferLine(pts: readonly Vec2[], width: number): Vec2[][] {
  const h = width / 2, boxes: Polygon[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], l = Math.hypot(bx - ax, by - ay);
    if (l < 1e-6) continue;
    const ux = (bx - ax) / l, uy = (by - ay) / l, nx = -uy * h, ny = ux * h;
    // Each box runs h past its ends, so consecutive boxes overlap at the joint (no notch on the outside of a bend).
    const sx = ax - ux * (i === 0 ? 0 : h), sy = ay - uy * (i === 0 ? 0 : h), ex = bx + ux * (i + 2 === pts.length ? 0 : h), ey = by + uy * (i + 2 === pts.length ? 0 : h);
    boxes.push([[[sx + nx, sy + ny], [ex + nx, ey + ny], [ex - nx, ey - ny], [sx - nx, sy - ny], [sx + nx, sy + ny]]]);
  }
  if (!boxes.length) return [];
  const u = boxes.length === 1 ? [boxes[0]] : polygonClipping.union(boxes[0], ...boxes.slice(1));
  return u.map(p => p[0].slice(0, -1).map(q => [q[0], q[1]] as Vec2));
}

/** A narrow outline: its area over half its edge is at most PIER_JETTY_WIDTH_M. */
export function isJetty(ring: readonly Vec2[]): boolean {
  let edge = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) edge += Math.hypot(ring[i][0] - ring[j][0], ring[i][1] - ring[j][1]);
  return Math.abs(area2(ring)) / (edge / 2) <= PIER_JETTY_WIDTH_M;
}

/** Records → placed piers in the game frame (`project`: lng/lat → local metres). Open ways are buffered; rings are CCW. */
export function placePiers(records: readonly PierRecord[], project: (p: LngLat) => Vec2): PlacedPier[] {
  const out: PlacedPier[] = [];
  for (const r of records) {
    const pts = r.g.map(project);
    const rings = r.a && pts.length >= 4 ? [pts.slice(0, -1)] : bufferLine(pts, r.w && r.w > 0 && r.w < 30 ? r.w : PIER_LINE_WIDTH_M);
    for (const ring of rings) {
      if (ring.length < 3 || Math.abs(area2(ring)) < PIER_MIN_AREA_M2) continue;
      const ccw = area2(ring) < 0 ? ring.slice().reverse() : ring;
      out.push({ id: r.id, ring: ccw, bbox: boxOf(ccw), floating: r.f === 1, jetty: isJetty(ccw) });
    }
  }
  return out;
}

const toPoly = (rings: readonly (readonly Vec2[])[]): Polygon => rings.map(r => { const c = r.map(p => [p[0], p[1]] as [number, number]); c.push(c[0]); return c as Ring; });

/**
 * The parts of `pier` over the given water polygons (each polygon: outer ring then holes), as polygons (outer, holes),
 * with the water level each part lies in (the polygon's `levels` entry, else `fallback`).
 */
export function pierOverWater(pier: PlacedPier, water: readonly WaterGeometry[], fallback: number, rect?: readonly [number, number, number, number]): { poly: Vec2[][]; waterZ: number }[] {
  const out: { poly: Vec2[][]; waterZ: number }[] = [];
  const [x0, y0, x1, y1] = pier.bbox;
  if (rect && (x1 < rect[0] || x0 > rect[2] || y1 < rect[1] || y0 > rect[3])) return out;
  // Inside the cell's rectangle only (a pier across a seam: each cell draws its own part, once).
  let subject: Polygon | MultiPolygon = toPoly([pier.ring]);
  if (rect && !(x0 >= rect[0] && x1 <= rect[2] && y0 >= rect[1] && y1 <= rect[3])) {
    try { subject = polygonClipping.intersection(subject, toPoly([[[rect[0], rect[1]], [rect[2], rect[1]], [rect[2], rect[3]], [rect[0], rect[3]]]])); } catch { return out; }
    if (!subject.length) return out;
  }
  for (const g of water) g.polygons.forEach((wp, k) => {
    if (!wp.length) return;
    const b = boxOf(wp[0]);
    if (b[2] < x0 || b[0] > x1 || b[3] < y0 || b[1] > y1) return;
    let clip: MultiPolygon;
    try { clip = polygonClipping.intersection(subject, toPoly(wp)); } catch { return; }
    for (const p of clip) {
      const poly = p.map(r => r.slice(0, -1).map(q => [q[0], q[1]] as Vec2));
      const a = Math.abs(area2(poly[0])) - poly.slice(1).reduce((s, h) => s + Math.abs(area2(h)), 0);
      if (a >= PIER_MIN_AREA_M2) out.push({ poly, waterZ: g.levels?.[k] ?? fallback });
    }
  });
  return out;
}

/** Bank height where a pier meets shore (median of dry ring vertices, else all ring vertices); undefined when none are finite. */
export function pierBankZ(ring: readonly Vec2[], ground: (x: number, y: number) => number, overWater?: (x: number, y: number) => boolean): number | undefined {
  const dry: number[] = [], all: number[] = [];
  for (const [x, y] of ring) {
    const z = ground(x, y);
    if (!Number.isFinite(z)) continue;
    all.push(z);
    if (!overWater || !overWater(x, y)) dry.push(z);
  }
  const zs = dry.length ? dry : all;
  if (!zs.length) return undefined;
  zs.sort((a, b) => a - b);
  return zs[zs.length >> 1];
}

/** Top height of a pier over `waterZ`, never standing higher than the low bank it attaches to (`bankZ`). */
export function pierDeckZ(floating: boolean, waterZ: number, bankZ?: number, jetty = false): number {
  const free = waterZ + (floating ? PIER_FREEBOARD_M.floating : jetty ? PIER_FREEBOARD_M.jetty : PIER_FREEBOARD_M.fixed);
  if (bankZ === undefined || !Number.isFinite(bankZ)) return free;
  return Math.max(waterZ + 0.15, Math.min(free, bankZ + 0.05));
}

/** The part of an outline between two lines square to `u` (Sutherland-Hodgman on both; holes the same way). */
function slab(ring: readonly Vec2[], u: Vec2, lo: number, hi: number): Vec2[] {
  const cut = (r: readonly Vec2[], at: number, keep: 1 | -1): Vec2[] => {
    const out: Vec2[] = [];
    for (let i = 0; i < r.length; i++) {
      const p = r[i], q = r[(i + 1) % r.length], a = keep * (p[0] * u[0] + p[1] * u[1] - at), b = keep * (q[0] * u[0] + q[1] * u[1] - at);
      if (a >= 0) out.push(p);
      if ((a > 0 && b < 0) || (a < 0 && b > 0)) { const f = a / (a - b); out.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]); }
    }
    return out;
  };
  return cut(cut(ring, lo, 1), hi, -1);
}

/** A flat polygon at `z`, facing up. */
function flatTop(m: MeshArrays, rings: readonly (readonly Vec2[])[], z: number, colour: RGB): void {
  const flat: number[] = [], holes: number[] = [];
  for (const r of rings) { if (flat.length) holes.push(flat.length / 2); for (const p of r) flat.push(p[0], p[1]); }
  const tri = earcut(flat, holes.length ? holes : undefined, 2), base = m.positions.length / 3;
  for (let i = 0; i < flat.length; i += 2) vertex(m, flat[i], flat[i + 1], z, colour);
  // Up-facing: earcut keeps the input winding; make every triangle counter-clockwise from above.
  for (let i = 0; i < tri.length; i += 3) {
    const [a, b, c] = [tri[i], tri[i + 1], tri[i + 2]];
    const cross = (flat[2 * b] - flat[2 * a]) * (flat[2 * c + 1] - flat[2 * a + 1]) - (flat[2 * b + 1] - flat[2 * a + 1]) * (flat[2 * c] - flat[2 * a]);
    if (cross >= 0) m.indices.push(base + a, base + b, base + c); else m.indices.push(base + a, base + c, base + b);
  }
}

/** An upright face from p to q between two heights (each end its own top), facing right of p → q. */
function face(m: MeshArrays, p: Vec2, q: Vec2, zb: readonly [number, number], zt: readonly [number, number], colour: RGB): void {
  const k = [vertex(m, p[0], p[1], zb[0], colour), vertex(m, q[0], q[1], zb[1], colour), vertex(m, q[0], q[1], zt[1], colour), vertex(m, p[0], p[1], zt[0], colour)];
  m.indices.push(k[0], k[1], k[2], k[0], k[2], k[3]);
}

/** The deck's upright edges between two heights, outward. */
function edges(m: MeshArrays, poly: readonly (readonly Vec2[])[], zb: number, zt: number, colour: RGB): void {
  poly.forEach((r, ri) => {
    // area2 > 0: counter-clockwise. Outward (off the deck) is right of p → q on a CCW outer ring or a CW hole.
    const right = (ri === 0) === (area2(r) > 0);
    for (let i = 0; i < r.length; i++) {
      const p = r[i], q = r[(i + 1) % r.length];
      if (Math.hypot(q[0] - p[0], q[1] - p[1]) >= 1e-4) face(m, right ? p : q, right ? q : p, [zb, zb], [zt, zt], colour);
    }
  });
}

export interface PierPart { poly: Vec2[][]; floating: boolean; waterZ: number; bankZ?: number; jetty?: boolean }

/** Pier parts: the boards of each deck (facing up), and its edge with the posts or the float under it. `plain`: one tone, no posts (a cell far off on a phone). */
export function pierMesh(parts: readonly PierPart[], plain = false): { top: MeshArrays; body: MeshArrays } {
  const top = emptyMesh(true), body = emptyMesh(true), C = PIER_COLOURS;
  for (const { poly, floating, waterZ, bankZ, jetty } of parts) {
    const z = pierDeckZ(floating, waterZ, bankZ, jetty), zb = waterZ - PIER_SKIRT_M, under = Math.max(waterZ, z - PIER_DECK_M), ring = poly[0];
    // Boards lie across the longest edge.
    let u: Vec2 = [1, 0], long = 0;
    for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > long) { long = l; u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; } }
    const s = ring.map(p => p[0] * u[0] + p[1] * u[1]), s0 = Math.min(...s), span = Math.max(...s) - s0, n = Math.ceil(span / Math.max(PIER_BOARD_M, span / PIER_BOARDS_MAX) - 1e-6);
    if (plain || poly.length > 1 || n < 2) flatTop(top, poly, z, C.top);
    else for (let k = 0; k < n; k++) { const b = slab(ring, u, s0 + span * k / n, s0 + span * (k + 1) / n); if (b.length > 2) flatTop(top, [b], z, k % 2 ? C.topB : C.top); }
    edges(body, poly, under, z, C.side);
    if (floating || plain) { edges(body, poly, zb, under, floating ? C.float : C.post); continue; }
    // Square posts just inside the edge.
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i], q = ring[(i + 1) % ring.length], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy);
      if (l < 1) continue;
      const ccw = area2(ring) > 0 ? 1 : -1, ux = dx / l, uy = dy / l, count = Math.max(1, Math.round(l / PIER_POST_STEP_M)), h = 0.09;
      for (let k = 0; k < count; k++) {
        const a = 0.25 + (l - 0.5) * k / count, x = p[0] + ux * a - uy * ccw * 0.2, y = p[1] + uy * a + ux * ccw * 0.2;
        const c: Vec2[] = [[x - h, y - h], [x + h, y - h], [x + h, y + h], [x - h, y + h]];
        edges(body, [c], zb, under, C.post);
      }
    }
  }
  return { top, body };
}

export interface Gangway { from: Vec2; to: Vec2; /** The pier it starts on. */ pier: PlacedPier }

const nearestOn = (p: Vec2, a: Vec2, b: Vec2): Vec2 => { const dx = b[0] - a[0], dy = b[1] - a[1], f = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return [a[0] + dx * f, a[1] + dy * f]; };

/**
 * Where a pier that stands free of the shore is walked onto: one short crossing for each group of touching piers, at
 * the middle of their stretch nearest a shore line. None for a group that touches land, or lies farther out than PIER_GANGWAY_M.to.
 */
export function pierGangways(piers: readonly PlacedPier[], shores: readonly (readonly Vec2[])[], wet: (x: number, y: number) => boolean): Gangway[] {
  const near = PIER_GANGWAY_M.from, group = piers.map((_, i) => i), root = (i: number): number => group[i] === i ? i : (group[i] = root(group[i]));
  const segs = (r: readonly Vec2[]) => r.map((p, i): [Vec2, Vec2] => [p, r[(i + 1) % r.length]]);
  const inside = (r: readonly Vec2[], [x, y]: Vec2) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
  /** Points along the edge, at most a metre and a half apart. */
  const along = piers.map(p => segs(p.ring).flatMap(([a, b]) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5)); return Array.from({ length: n }, (_, k): Vec2 => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }));
  const touch = (i: number, j: number) => { const a = piers[i], b = piers[j]; return a.bbox[0] - near <= b.bbox[2] && b.bbox[0] - near <= a.bbox[2] && a.bbox[1] - near <= b.bbox[3] && b.bbox[1] - near <= a.bbox[3]
    && [[i, j], [j, i]].some(([s, t]) => along[s].some(p => inside(piers[t].ring, p) || segs(piers[t].ring).some(([c, d]) => { const n = nearestOn(p, c, d); return Math.hypot(n[0] - p[0], n[1] - p[1]) < near; }))); };
  for (let i = 0; i < piers.length; i++) for (let j = 0; j < i; j++) if (root(i) !== root(j) && touch(i, j)) group[root(i)] = root(j);
  const ashore = new Set<number>(), found = new Map<number, (Gangway & { d: number })[]>(), reach = PIER_GANGWAY_M.to;
  piers.forEach((p, i) => { if (along[i].some(([x, y]) => !wet(x, y))) ashore.add(root(i)); });
  piers.forEach((p, i) => {
    const g = root(i);
    if (ashore.has(g)) return;
    for (const line of shores) for (let k = 0; k + 1 < line.length; k++) {
      const a = line[k], b = line[k + 1];
      if (Math.max(a[0], b[0]) < p.bbox[0] - reach || Math.min(a[0], b[0]) > p.bbox[2] + reach || Math.max(a[1], b[1]) < p.bbox[1] - reach || Math.min(a[1], b[1]) > p.bbox[3] + reach) continue;
      for (const q of along[i]) { const n = nearestOn(q, a, b), d = Math.hypot(n[0] - q[0], n[1] - q[1]); if (d < reach) (found.get(g) ?? found.set(g, []).get(g)!).push({ from: q, to: n, pier: p, d }); }
    }
  });
  return [...found.values()].flatMap(list => {
    const d0 = list.reduce((m, c) => Math.min(m, c.d), Infinity);
    if (d0 < near) return [];
    // A jetty along the quay is as near all the way: walked onto about its middle (the boat hirer on the Singelgracht).
    const off = ({ from, pier: { bbox: b } }: Gangway) => Math.hypot(from[0] - (b[0] + b[2]) / 2, from[1] - (b[1] + b[3]) / 2);
    const { from, to, pier } = list.filter(c => c.d <= d0 + 0.75).reduce((a, c) => (off(c) < off(a) ? c : a));
    return [{ from, to, pier }];
  });
}

/** A gangway from the deck (`z0`) to the shore (`z1`): a sloping plank, or steps where that would be too steep. */
export function gangwayMesh(g: Gangway, z0: number, z1: number, into: { top: MeshArrays; body: MeshArrays }): void {
  const C = PIER_COLOURS, l = Math.hypot(g.to[0] - g.from[0], g.to[1] - g.from[1]), u: Vec2 = [(g.to[0] - g.from[0]) / l, (g.to[1] - g.from[1]) / l], w = PIER_GANGWAY_M.width / 2, rise = z1 - z0;
  /** `a` metres back from the shore end, `b` to the left. */
  const at = (a: number, b: number): Vec2 => [g.to[0] - u[0] * a - u[1] * b, g.to[1] - u[1] * a + u[0] * b];
  /** A board from `a0` (shore side) to `a1`, its top at `za` and `zb`. */
  const board = (a0: number, a1: number, za: number, zb: number, thick: number, colour: RGB) => {
    const c = [at(a0, -w), at(a0, w), at(a1, w), at(a1, -w)], z = [za, za, zb, zb], k = c.map((p, i) => vertex(into.top, p[0], p[1], z[i], colour));
    into.top.indices.push(k[0], k[1], k[2], k[0], k[2], k[3]);
    c.forEach((p, i) => { const j = (i + 1) % 4; face(into.body, p, c[j], [z[i] - thick, z[j] - thick], [z[i], z[j]], C.side); });
  };
  if (Math.abs(rise) <= PIER_GANGWAY_M.steepest * (l + 0.6)) { board(-0.3, l + 0.3, z1 + 0.03, z0 + 0.04, 0.08, C.topB); return; }
  const n = Math.max(1, Math.ceil(Math.abs(rise) / 0.22) - 1), tread = Math.max(0.28, (l + 0.1) / n);
  for (let i = 0; i < n; i++) {
    // A step past the gap stands on the deck, closed down to it.
    const z = z1 - rise * (i + 1) / (n + 1), onDeck = tread * (i + 1) > l && z > z0;
    board(tread * i - (i ? 0 : 0.05), tread * (i + 1), z, z, onDeck ? Math.max(0.08, z - z0) : 0.1, i % 2 ? C.top : C.topB);
  }
}

/** The pier deck's top at (x, y) when a pier stands there over water (`wet`), else undefined. */
export function pierTopAt(piers: readonly PlacedPier[], x: number, y: number, wet: (x: number, y: number) => boolean, waterZ: (x: number, y: number) => number, ground?: (x: number, y: number) => number): number | undefined {
  for (const p of piers) {
    if (x < p.bbox[0] || x > p.bbox[2] || y < p.bbox[1] || y > p.bbox[3]) continue;
    let inside = false;
    const r = p.ring;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) inside = !inside;
    if (inside && wet(x, y)) return pierDeckZ(p.floating, waterZ(x, y), ground ? pierBankZ(p.ring, ground, wet) : undefined, p.jetty);
  }
  return undefined;
}
