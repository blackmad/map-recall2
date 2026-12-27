// Water for the own ground (pure): a signed-distance mask that cuts the land
// out of the canals, the water surface at canal level, and quay walls whose
// top follows the relief.
//
// No stencil: the land mesh's fragment shader discards where the mask says
// water, so everything else (water plane, walls, deck undersides) is drawn
// with the ordinary depth test. The mask stores the exact distance to the
// nearest true shoreline (signed: + on land), so bilinear filtering puts the
// cut within centimetres of the quay line even at a 1 m texel.

import earcut from 'earcut';
import { emptyMesh, vertex, densify, type MeshArrays } from './drape.js';
import type { HeightFn, Vec2 } from './surface.js';
import type { CopingBase } from './quayCap.js';

/** Polygons as rings of scene coords (outer then holes), shorelines with water on their left. */
export interface WaterGeometry {
  polygons: Vec2[][][]; shores: Vec2[][];
  /** Water surface (scene z) per polygon / per shore (polder levels, water-levels.json); absent: the caller's default. */
  levels?: readonly number[]; shoreLevels?: readonly number[];
}

/**
 * The shore levels a cell's quays are built from, taken from the water each shore bounds: the lowest level of the
 * polygons it shares at least two vertices with. water-levels.json reads polygons and shores apart, and 117 of 12,484
 * shorelines (52 km, 2026-12-22) said another level than their own water. Where the shore said higher, the wall stopped
 * above the water and the sky showed under it (the ditch beside the Golfbaanpad, 52.28129, 4.95413). A shore that meets
 * no polygon (cut by a bridge opening or a cell edge) keeps its own.
 */
export function shoreLevelsFromWater(polygons: readonly Vec2[][][], levels: readonly number[], shores: readonly Vec2[][], shoreLevels: readonly number[]): number[] {
  if (levels.every(z => z === levels[0]) && shoreLevels.every(z => z === levels[0])) return [...shoreLevels];
  const key = (p: Vec2) => `${Math.round(p[0] * 10)},${Math.round(p[1] * 10)}`;
  const at = new Map<string, number[]>();
  polygons.forEach((poly, i) => {
    for (const ring of poly) for (const p of ring) {
      const k = key(p), own = at.get(k);
      if (!own) at.set(k, [i]); else if (!own.includes(i)) own.push(i);
    }
  });
  return shores.map((shore, si) => {
    const met = new Map<number, number>();
    for (const p of shore) for (const i of at.get(key(p)) ?? []) met.set(i, (met.get(i) ?? 0) + 1);
    let low = Infinity;
    for (const [i, n] of met) if (n >= 2) low = Math.min(low, levels[i]);
    return low === Infinity ? shoreLevels[si] : low;
  });
}

/** Scene z of the water polygon containing (x, y) (even-odd over its rings), else `fallback`. */
export function waterZAt(geos: readonly WaterGeometry[], x: number, y: number, fallback: number): number {
  for (const g of geos) {
    if (!g.levels) continue;
    // Per polygon, cached: its box, then its y-banded edges (bandedInPolygon). The rider's boat and the ferry ask every
    // frame, and the full ring walk over the resident water was 1.5 s of a 60 s ride at 4x (#129). Same answer.
    const tests = polygonTests(g.polygons);
    for (let k = 0; k < g.polygons.length; k++) {
      const t = tests[k];
      if (x < t.box[0] || x > t.box[2] || y < t.box[1] || y > t.box[3]) continue;
      if ((t.inside ??= bandedInPolygon(g.polygons[k]))(x, y)) return g.levels[k] ?? fallback;
    }
  }
  return fallback;
}

/** How far off its polygon a shore's water is looked for, m. */
const BESIDE_M = [0.5, 1, 2, 4] as const;
/**
 * The level of the water at or beside a point of a wall. The walls at a bridge stand on the water's edge or a little inland of
 * it, where `waterZAt` finds no polygon: in the polders they were then built down to the canals' level, up to 3 m over their
 * own water, or not at all, and one saw in under the land (11 of the 29 bridges with a gap, 2026-12-26).
 */
export function waterBesideZ(geos: readonly WaterGeometry[], fallback: number): (x: number, y: number) => number {
  const known = new Map<string, number>();
  return (x, y) => {
    const key = `${Math.round(x * 4)},${Math.round(y * 4)}`, had = known.get(key);
    if (had !== undefined) return had;
    let z = waterZAt(geos, x, y, NaN);
    for (const r of BESIDE_M) for (let k = 0; k < 8 && Number.isNaN(z); k++) z = waterZAt(geos, x + r * Math.cos(k * Math.PI / 4), y + r * Math.sin(k * Math.PI / 4), NaN);
    if (Number.isNaN(z)) z = fallback;
    known.set(key, z);
    return z;
  };
}

type PolygonTest = { box: readonly [number, number, number, number]; inside?: (x: number, y: number) => boolean };
const POLYGON_TESTS = new WeakMap<readonly (readonly (readonly Vec2[])[])[], PolygonTest[]>();
function polygonTests(polygons: readonly (readonly (readonly Vec2[])[])[]): PolygonTest[] {
  let tests = POLYGON_TESTS.get(polygons);
  if (!tests) {
    tests = polygons.map(p => {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const ring of p) for (const [px, py] of ring) { if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; }
      return { box: [x0, y0, x1, y1] as const };
    });
    POLYGON_TESTS.set(polygons, tests);
  }
  return tests;
}

export interface WaterMask {
  x0: number; y0: number; res: number; width: number; height: number;
  /** Signed distance to shore, metres, clamped to ±range (+ = land). Cuts the land. */
  sdf: Float32Array;
  /**
   * The same for water *minus bridge decks*: + on land and on a deck. Cuts the
   * street bands, so a bridge's sidewalks stop at the deck edge instead of
   * overhanging the canal, while the land under the deck is still cut away.
   */
  sdfStreets: Float32Array;
  range: number;
}

/**
 * Scanline fill: 1 inside water. Even-odd within each polygon (its holes), OR
 * across polygons, so an opening laid over the water either side of a
 * footbridge (openUnderFootbridges) does not cancel where they overlap.
 */
export function rasterInside(geo: WaterGeometry, x0: number, y0: number, res: number, w: number, h: number): Uint8Array {
  const inside = new Uint8Array(w * h);
  const edges: [number, number, number, number, number][] = [];
  geo.polygons.forEach((poly, pi) => { for (const ring of poly) for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    if (a[1] !== b[1]) edges.push([a[0], a[1], b[0], b[1], pi]);
  } });
  // Bucket edges by row span for speed.
  const rows: number[][] = Array.from({ length: h }, () => []);
  edges.forEach((e, k) => {
    const lo = Math.max(0, Math.floor((Math.min(e[1], e[3]) - y0) / res - 0.5)), hi = Math.min(h - 1, Math.ceil((Math.max(e[1], e[3]) - y0) / res - 0.5));
    for (let j = lo; j <= hi; j++) rows[j].push(k);
  });
  const xs: [number, number][] = [];
  for (let j = 0; j < h; j++) {
    const y = y0 + (j + 0.5) * res;
    xs.length = 0;
    for (const k of rows[j]) {
      const [ax, ay, bx, by, pi] = edges[k];
      if ((ay <= y) !== (by <= y)) xs.push([pi, ax + (y - ay) * (bx - ax) / (by - ay)]);
    }
    xs.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      if (xs[k][0] !== xs[k + 1][0]) { k--; continue; } // an odd crossing count (a ring clipped open): resync on the next polygon
      const i0 = Math.max(0, Math.ceil((xs[k][1] - x0) / res - 0.5)), i1 = Math.min(w - 1, Math.floor((xs[k + 1][1] - x0) / res - 0.5));
      for (let i = i0; i <= i1; i++) inside[j * w + i] = 1;
    }
  }
  return inside;
}

/** `decks`: bridge deck footprints (closed rings, scene coords) that street bands may cross. */
export function buildWaterMask(geo: WaterGeometry, x0: number, y0: number, x1: number, y1: number, res = 1, range = 4, decks: readonly (readonly Vec2[])[] = []): WaterMask {
  const width = Math.ceil((x1 - x0) / res), height = Math.ceil((y1 - y0) / res);
  const inside = rasterInside(geo, x0, y0, res, width, height);
  const dist = new Float32Array(width * height).fill(range);
  segmentDistances(dist, geo.shores, false, x0, y0, res, width, height, range);
  const sdf = new Float32Array(width * height);
  for (let k = 0; k < sdf.length; k++) sdf[k] = inside[k] ? -dist[k] : dist[k];
  let sdfStreets = sdf;
  // Rings that do not reach the mask (roads-v1 adds every deck polygon of the 3×3 neighbourhood) cost a full raster each: skipped.
  decks = decks.filter(ring => { let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity; for (const [x, y] of ring) { bx0 = Math.min(bx0, x); by0 = Math.min(by0, y); bx1 = Math.max(bx1, x); by1 = Math.max(by1, y); } return bx1 >= x0 - range && bx0 <= x1 + range && by1 >= y0 - range && by0 <= y1 + range; });
  if (decks.length) {
    // One raster, each deck its own polygon: rasterInside pairs crossings per polygon, so overlapping footprints
    // union instead of cancelling under even-odd (one pass over the rows for hundreds of rings, not one raster each).
    const onDeck = rasterInside({ polygons: decks.map(ring => [ring as Vec2[]]), shores: [] }, x0, y0, res, width, height);
    const wet = new Uint8Array(sdf.length);
    for (let k = 0; k < sdf.length; k++) wet[k] = inside[k] && !onDeck[k] ? 1 : 0;
    const d2 = new Float32Array(width * height).fill(range);
    // For !wet texels (land or on-deck), ignore non-boundary segments (deck ends on land, shared edges between
    // adjacent deck/approach rings, shores under a deck) so they do not crush +d2 near zero and bite corners
    // out of bridge decks via bilinear interpolation (Westerdok drawbridge BRU0317, 4.8901,52.3883).
    segmentDistances(d2, geo.shores, false, x0, y0, res, width, height, range, wet);
    segmentDistances(d2, decks, true, x0, y0, res, width, height, range, wet);
    sdfStreets = new Float32Array(width * height);
    for (let k = 0; k < sdf.length; k++) sdfStreets[k] = wet[k] ? -d2[k] : d2[k];
  }
  return { x0, y0, res, width, height, sdf, sdfStreets, range };
}

/** Exact distance (clamped to `range`) from texel centres to polyline segments, min-accumulated into `dist`.
 *  When `wet` is provided, `!wet` texels only accept distances from segment points that border a `wet` texel. */
export function segmentDistances(dist: Float32Array, lines: readonly (readonly Vec2[])[], closed: boolean, x0: number, y0: number, res: number, width: number, height: number, range: number, wet?: Uint8Array): void {
  const eps = 0.5 * res;
  const isWet = wet ? (x: number, y: number) => {
    const i = Math.floor((x - x0) / res), j = Math.floor((y - y0) / res);
    return i >= 0 && j >= 0 && i < width && j < height && wet[j * width + i] === 1;
  } : null;
  for (const line of lines) for (let s = 0; s + 1 < line.length + (closed ? 1 : 0); s++) {
    const [ax, ay] = line[s], [bx, by] = line[(s + 1) % line.length], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1e-9;
    const l = isWet ? Math.sqrt(l2) : 1, nx = (-dy / l) * eps, ny = (dx / l) * eps;
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - range - x0) / res)), i1 = Math.min(width - 1, Math.ceil((Math.max(ax, bx) + range - x0) / res));
    const j0 = Math.max(0, Math.floor((Math.min(ay, by) - range - y0) / res)), j1 = Math.min(height - 1, Math.ceil((Math.max(ay, by) + range - y0) / res));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const px = x0 + (i + 0.5) * res, py = y0 + (j + 0.5) * res;
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
      const qx = ax + dx * t, qy = ay + dy * t;
      const d = Math.hypot(qx - px, qy - py);
      const k = j * width + i;
      if (d < dist[k] && (!isWet || wet![k] || isWet(qx + nx, qy + ny) || isWet(qx - nx, qy - ny))) dist[k] = d;
    }
  }
}

/** Bilinear signed distance at a scene point (+ land, − water). Outside the mask: land. */
export function maskDistance(m: WaterMask, x: number, y: number): number {
  const fx = (x - m.x0) / m.res - 0.5, fy = (y - m.y0) / m.res - 0.5;
  const i = Math.floor(fx), j = Math.floor(fy);
  if (i < 0 || j < 0 || i + 1 >= m.width || j + 1 >= m.height) return m.range;
  const u = fx - i, v = fy - j, s = m.sdf, w = m.width;
  return (s[j * w + i] * (1 - u) + s[j * w + i + 1] * u) * (1 - v) + (s[(j + 1) * w + i] * (1 - u) + s[(j + 1) * w + i + 1] * u) * v;
}

/** Mask as RG8 texels: R cuts the land, G cuts street bands; 0.5 + d / (2·range), water < 0.5. */
export function maskTexels(m: WaterMask): Uint8Array {
  const out = new Uint8Array(m.width * m.height * 2);
  const enc = (d: number) => Math.round(255 * Math.max(0, Math.min(1, 0.5 + d / (2 * m.range))));
  for (let k = 0; k < m.sdf.length; k++) { out[k * 2] = enc(m.sdf[k]); out[k * 2 + 1] = enc(m.sdfStreets[k]); }
  return out;
}

/** Flat water at `z` (canal level). */
export function waterSurfaceMesh(geo: WaterGeometry, z: number): MeshArrays {
  const m = emptyMesh();
  geo.polygons.forEach((poly, pi) => {
    const coords: number[] = [], holes: number[] = [];
    const pz = geo.levels?.[pi] ?? z;
    poly.forEach((ring, i) => { if (i) holes.push(coords.length / 2); for (const p of ring) coords.push(p[0], p[1]); });
    const base = m.positions.length / 3;
    for (let i = 0; i < coords.length; i += 2) vertex(m, coords[i], coords[i + 1], pz);
    const tris = earcut(coords, holes, 2);
    for (let i = 0; i < tris.length; i += 3) {
      const a = tris[i], b = tris[i + 1], c = tris[i + 2];
      const ccw = (coords[b * 2] - coords[a * 2]) * (coords[c * 2 + 1] - coords[a * 2 + 1]) - (coords[b * 2 + 1] - coords[a * 2 + 1]) * (coords[c * 2] - coords[a * 2]) > 0;
      m.indices.push(base + a, base + (ccw ? b : c), base + (ccw ? c : b));
    }
  });
  return m;
}

export const QUAY = { coping: [0.64, 0.61, 0.56] as [number, number, number], brick: [0.48, 0.35, 0.29] as [number, number, number], algae: [0.24, 0.29, 0.25] as [number, number, number] };
/**
 * A ditch's bank: grass over the edge, earth, and the timber edging (beschoeiing) at the water. Polder water (a level
 * under the canal belt's) with less than DITCH_BANK_M of bank over it; with canal brick and coping every field ditch
 * read as a gracht (Bloemendalergouw 52.40807, 5.02485).
 */
export const DITCH = { grass: [0.38, 0.54, 0.23] as [number, number, number], earth: [0.38, 0.34, 0.21] as [number, number, number], timber: [0.32, 0.26, 0.19] as [number, number, number] };
export const DITCH_BANK_M = 1.2;

/**
 * Quay walls along every shoreline (water on the left), facing the water, from
 * the relief at the bank down past the water plane: coping, brick, algae band.
 * Banks that are not above the water (beaches, reed edges) get no wall.
 */
/** How far a bank's wall under a deck stops short of the deck's top, m: inside the slab, so nothing of it shows on the road. */
const UNDER_DECK_TOP_M = 0.2;
/** A deck this far over the bank is a viaduct: the bank under it is in plain view, and its wall ends at the bank. */
const VIADUCT_OVER_BANK_M = 1.5;
/** The top of a bank's wall under a deck: up into a low bridge's slab, or the bank itself under a viaduct. */
export function underDeckTop(height: HeightFn, bank: HeightFn): HeightFn {
  return (x, y) => { const h = height(x, y), b = bank(x, y); return h - b > VIADUCT_OVER_BANK_M ? b : Math.max(b, h - UNDER_DECK_TOP_M); };
}

/** Between two stations the coping's chord may lie this far (m) under what it should lie on, and this far over it. */
const CHORD_UNDER_M = 0.006, CHORD_OVER_M = 0.03;
/** Which of these evenly spaced heights the line must be cut at to keep within that: only where it bends, not all of them for one bump. */
function bends(z: readonly number[], from = 0, to = z.length - 1): number[] {
  let worst = 1, at = -1;
  for (let k = from + 1; k < to; k++) {
    const off = z[k] - (z[from] + (z[to] - z[from]) * (k - from) / (to - from)), part = off > 0 ? off / CHORD_UNDER_M : -off / CHORD_OVER_M;
    if (part > worst) { worst = part; at = k; }
  }
  return at < 0 ? [] : [...bends(z, from, at), at, ...bends(z, at, to)];
}

/** Per point of a shore the way inland (right of the line), as long as it takes for the two edges beside it to meet at 1 m. */
function cornersInland(pts: readonly Vec2[]): Vec2[] {
  const n = pts.length, closed = Math.hypot(pts[0][0] - pts[n - 1][0], pts[0][1] - pts[n - 1][1]) < 1e-6;
  const normal = (i: number, step: 1 | -1): Vec2 | null => {
    for (let k = i, left = n; left > 0; left--) {
      const j = k + step;
      if (j < 0 || j >= n) { if (!closed) return null; k = j < 0 ? n - 1 : 0; continue; }
      const [p, q] = step > 0 ? [pts[k], pts[j]] : [pts[j], pts[k]], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (len >= 1e-3) return [(q[1] - p[1]) / len, -(q[0] - p[0]) / len];
      k = j;
    }
    return null;
  };
  return pts.map((_, i) => {
    const before = normal(i, -1), after = normal(i, 1), one = after ?? before ?? [0, 0];
    if (!before || !after) return one;
    const x = before[0] + after[0], y = before[1] + after[1], len = Math.hypot(x, y), cos = len / 2;
    return cos < MITRE_MIN_COS ? one : [x / len / cos, y / len / cos];
  });
}

/** Where the coping asks what lies under it: along the shore (m) and across its width (a share of it). */
const COPING_ALONG_M = [-0.25, 0, 0.25], COPING_ACROSS = [0.1, 0.5, 1];
/** Between two of the coping's points the pavement is asked for every this far, m. */
const OVER_STONE_STEP_M = 0.125;
/** How far (m) the coping's inland edge goes down under a green that lies on it: the stone draws over what is level with it (gameGround.ts OFFSET), so a level one would show through the grass from some metres off. */
const COPING_SUNK_M = 0.15;
/** Two pieces of coping meet in one mitred corner up to this turn (the cosine of half of it). */
const MITRE_MIN_COS = 0.6;
/** How far under the street a wall ends where a street runs over it, m (`crossed`). */
const UNDER_STREET_M = 0.03;
/**
 * `skip(x, y, nx, ny)`: leave out a shore segment whose middle lies there (under a bridge deck, decks.ts underDeck); 'under'
 * draws its wall without a coping, up to `deckTop` (underDeckTop): a bank under a deck (decks.ts quayUnderDeck).
 * `crossed(x, y, nx, ny)`: a street runs over the shore here, on to the bridge (n points inland): the wall ends under it,
 * without a coping; it drew a pale line across the road at both ends of a bridge (Lijnbaansgracht 52.37525,4.87778, feedback 70271a7e).
 * `kept(x, y, nx, ny)`: drawn although `skip` holds (the bank a beam bridge lands on, decks.ts bankUnderDeck).
 * `base(x, y)`: the height of what is drawn along the bank (quayCap.ts copingBase): the coping lies on that, not only on the relief.
 * `wing`: beside a bridge the coping comes down from the bridge's own stone edge (bridgeWings.ts wingLift), and every piece drawn is told.
 */
export interface QuayWing { lift(x: number, y: number, z: number): number; drawn(piece: { a: [number, number, number]; b: [number, number, number]; in: Vec2 }): void }
export function quayWallMesh(geo: WaterGeometry, relief: HeightFn, defaultWaterZ: number, step = 2, capM = 0, skip?: (x: number, y: number, nx: number, ny: number) => boolean | 'under', crossed?: (x: number, y: number, nx: number, ny: number) => boolean, kept?: (x: number, y: number, nx: number, ny: number) => boolean, base?: CopingBase, deckTop: HeightFn = relief, wing?: QuayWing): MeshArrays {
  const m = emptyMesh(true);
  // Neighbouring pieces ask for the same points; a height of the relief is dear (a third of a far cell's build, 2026-12-25).
  const known = new Map<number, Map<number, number>>();
  const ground: HeightFn = (x, y) => {
    let row = known.get(x);
    if (!row) known.set(x, row = new Map());
    let z = row.get(y);
    if (z === undefined) row.set(y, z = relief(x, y));
    return z;
  };
  /** The highest thing drawn under the coping round this point of the shore, or `z` when that is higher; a paving's edge counts from a little before it. */
  const baseAt = (p: Vec2, nx: number, ny: number, z: number) => (base
    ? base.highest(COPING_ALONG_M.flatMap(t => COPING_ACROSS.map((o): Vec2 => [p[0] + nx * capM * o - ny * t, p[1] + ny * capM * o + nx * t])), z) : z);
  const topAt = (p: Vec2, nx: number, ny: number, h: HeightFn = ground) => Math.max(h(p[0] + nx * 0.5, p[1] + ny * 0.5), h(p[0], p[1]));
  for (let li = 0; li < geo.shores.length; li++) {
    const line = geo.shores[li], waterZ = geo.shoreLevels?.[li] ?? defaultWaterZ;
    const coarse = densify(line, step);
    // Where the bank height curves sharply (e.g. beside a lifted footbridge deck's corner), a coarse 4 m shore segment
    // cuts a chord above or below the sloped lawn behind it; subdivide such segments down to 0.5 m so wall and coping hug the bank.
    const pts: Vec2[] = coarse.length ? [coarse[0]] : [];
    for (let i = 0; i + 1 < coarse.length; i++) {
      const a = coarse[i], b = coarse[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
      if (len > 0.6) {
        const nx = dy / len, ny = -dx / len, ta = topAt(a, nx, ny), tb = topAt(b, nx, ny);
        const mid: Vec2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], tm = topAt(mid, nx, ny);
        // Nor may a segment half under a bridge be left out, or drawn, whole.
        if (Math.abs(ta - tb) > 0.08 || Math.abs(tm - (ta + tb) / 2) > 0.03 || (skip && (skip(a[0], a[1], nx, ny) !== skip(b[0], b[1], nx, ny) || skip(a[0], a[1], nx, ny) !== skip(mid[0], mid[1], nx, ny))) || (crossed && new Set([a, mid, b].map(p => crossed(p[0], p[1], nx, ny))).size > 1)) {
          // Cut at its half metres, but only where the bank bends or what is drawn changes: a bank that merely slopes is
          // one piece (every half metre of it took 1.2 million of the quays' 1.9 million vertices round the Prinsengracht).
          const n = Math.ceil(len / 0.5), at = (k: number): Vec2 => [a[0] + dx * k / n, a[1] + dy * k / n];
          const z: number[] = [], left: unknown[] = [], over: unknown[] = [];
          for (let k = 0; k <= n; k++) { const p = at(k); z.push(topAt(p, nx, ny)); left.push(skip?.(p[0], p[1], nx, ny)); over.push(crossed?.(p[0], p[1], nx, ny)); }
          const cuts = new Set(bends(z));
          for (let k = 1; k <= n; k++) if (left[k] !== left[k - 1] || over[k] !== over[k - 1]) { cuts.add(k - 1); cuts.add(k); }
          // A wall under a deck ends at the deck's underside, which these heights say nothing about: all of its half metres.
          for (let k = 1; k < n; k++) if (cuts.has(k) || left[k] === 'under') pts.push(at(k));
        }
      }
      pts.push(b);
    }
    // What the coping lies on steps where a pavement begins: there, and where the land bulges over the chord, at one of its half metres.
    const line2 = base && capM > 0 ? pts.splice(0) : [];
    for (let i = 0; i < line2.length; i++) {
      const a = line2[i], b = line2[i + 1];
      pts.push(a);
      if (!b) continue;
      const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), n = Math.ceil(len / 0.5);
      if (len <= 0.6) continue;
      const nx = dy / len, ny = -dx / len, z: number[] = [];
      for (let k = 0; k <= n; k++) { const p: Vec2 = [a[0] + dx * k / n, a[1] + dy * k / n]; const t = baseAt(p, nx, ny, topAt(p, nx, ny)); z.push(wing ? wing.lift(p[0], p[1], t) : t); }
      for (const k of bends(z)) pts.push([a[0] + dx * k / n, a[1] + dy * k / n]);
    }
    // Neighbouring pieces share their corners: each took its own inland direction, and a hairline of pavement showed at every bend.
    const inland = pts.length > 1 ? cornersInland(pts) : [];
    /** The coping's height at a shore point, the same for the pieces on either side of it: over what lies inland of each, and of their corner. */
    const crest = (i: number): number => {
      const p = pts[i], ways = [inland[i]]; let z = -Infinity;
      // A ring's first and last point are one corner.
      const last = pts.length - 1, ring = (i === 0 || i === last) && Math.hypot(pts[0][0] - pts[last][0], pts[0][1] - pts[last][1]) < 1e-6;
      for (const k of ring ? [last - 1, 0] : [i - 1, i]) if (k >= 0 && k + 1 < pts.length) { const dx = pts[k + 1][0] - pts[k][0], dy = pts[k + 1][1] - pts[k][1], len = Math.hypot(dx, dy); if (len >= 1e-3) ways.push([dy / len, -dx / len]); }
      ways.forEach(([x, y], k) => { if (!ways.slice(0, k).some(w => Math.hypot(w[0] - x, w[1] - y) < 0.05)) z = Math.max(z, baseAt(p, x, y, topAt(p, x, y))); });
      return wing ? wing.lift(p[0], p[1], z) : z;
    };
    const crests: number[] = [], over: number[] = [], last = pts.length - 1;
    const closed = last > 0 && Math.hypot(pts[0][0] - pts[last][0], pts[0][1] - pts[last][1]) < 1e-6;
    const crestAt = (i: number): number => (crests[i] ??= crest(i));
    /** How far what is drawn stands over the straight stone from point i to the next: a paving highest between two points lay over it (52.37710, 4.90126). */
    const overStone = (i: number): number => {
      if (over[i] !== undefined) return over[i];
      const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
      if (!base || len < 1e-3) return (over[i] = 0);
      const nx = dy / len, ny = -dx / len, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      if (skip?.(mx, my, nx, ny) || crossed?.(mx, my, nx, ny)) return (over[i] = 0);
      const n = Math.max(2, Math.ceil(len / OVER_STONE_STEP_M)), za = crestAt(i), zb = crestAt(i + 1);
      let most = 0;
      for (let k = 1; k < n; k++) {
        const t = k / n, z = za + (zb - za) * t;
        most = Math.max(most, base.highest(COPING_ACROSS.map((o): Vec2 => [a[0] + dx * t + nx * capM * o, a[1] + dy * t + ny * capM * o]), z) - z);
      }
      return (over[i] = most);
    };
    /** The stone's height at a point: raised as far as the pieces on both sides of it need, and no further, so on a slope it follows the bank. */
    const stoneAt = (i: number): number => crestAt(i) + Math.max(i > 0 ? overStone(i - 1) : closed ? overStone(last - 1) : 0, i < last ? overStone(i) : closed ? overStone(0) : 0);
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
      if (len < 1e-3) continue;
      // Sample the bank half a metre inland (right of a→b), so a filled canal never lowers the top.
      const nx = dy / len, ny = -dx / len;
      const left = skip?.((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, nx, ny), below = left === 'under';
      if (left === true && !kept?.((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, nx, ny)) continue;
      const under = !below && crossed?.((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, nx, ny) ? UNDER_STREET_M : 0;
      let ta = topAt(a, nx, ny, below ? deckTop : ground) - under, tb = topAt(b, nx, ny, below ? deckTop : ground) - under;
      if (Math.max(ta, tb) < waterZ + 0.15) continue;
      const ditch = waterZ < defaultWaterZ - 0.1 && Math.max(ta, tb) < waterZ + DITCH_BANK_M;
      const cap = ditch ? DITCH.grass : QUAY.coping;
      if (base && !under && !below && !ditch) { ta = stoneAt(i); tb = stoneAt(i + 1); }
      const rows = (t: number) => {
        const coping = Math.max(t - 0.25, waterZ + 0.36), algae = waterZ + 0.35;
        return [t, Math.min(t, coping), Math.min(t, algae), waterZ - 0.25];
      };
      // Coping cap: a strip on top of the wall reaching QUAY_CAP_M inland, a
      // centimetre over the land. The land's cut at the shore is a per-pixel
      // discard (no MSAA), which left a stair-stepped seam between land and
      // wall top that showed the clear colour through it (phones, DPR 1.5);
      // the cap covers that seam with real geometry, smooth at any zoom.
      if (capM > 0 && !under && !below) {
        const [ma, mb] = [inland[i], inland[i + 1]];
        const ia: Vec2 = [a[0] + ma[0] * capM, a[1] + ma[1] * capM], ib: Vec2 = [b[0] + mb[0] * capM, b[1] + mb[1] * capM];
        const lies = (p: Vec2, n: Vec2) => Math.max(ground(p[0], p[1]), base && !ditch ? base(p[0] + n[0] * 0.02, p[1] + n[1] * 0.02) : -Infinity);
        const gia = lies(ia, ma), gib = lies(ib, mb);
        const sunk = !!base && !ditch && [a, b].every((p, e) => COPING_ACROSS.every(o => { const m = e ? mb : ma; return base.green(p[0] + m[0] * capM * o, p[1] + m[1] * capM * o); }));
        const za = sunk ? ta - COPING_SUNK_M : Math.max(ta, gia) + 0.012, zb = sunk ? tb - COPING_SUNK_M : Math.max(tb, gib) + 0.012;
        if (wing && base && !ditch && !sunk) wing.drawn({ a: [a[0], a[1], ta + 0.012], b: [b[0], b[1], tb + 0.012], in: [nx, ny] });
        const c0 = vertex(m, a[0], a[1], ta + 0.012, cap), c1 = vertex(m, b[0], b[1], tb + 0.012, cap);
        const c2 = vertex(m, ib[0], ib[1], zb, cap), c3 = vertex(m, ia[0], ia[1], za, cap);
        // Facing up: land (and the cap) lies right of a→b, so a, b, ib, ia runs clockwise from above.
        m.indices.push(c0, c2, c1, c0, c3, c2);
        // Where the bank slopes down away from the coping (e.g. beside a lifted deck corner), close the inland edge
        // down into the ground so no sky slit opens behind the coping.
        if (za - gia > 0.02 || zb - gib > 0.02) {
          const ba = Math.min(gia, ta) - 0.15, bb = Math.min(gib, tb) - 0.15;
          const s0 = vertex(m, ia[0], ia[1], za, cap), s1 = vertex(m, ib[0], ib[1], zb, cap);
          const s2 = vertex(m, ib[0], ib[1], bb, cap), s3 = vertex(m, ia[0], ia[1], ba, cap);
          // Facing inland (right of a→b). It faced the canal until 2026-12-26: from the pavement one saw under the stone to the water (Atlas Maiorbrug, f13db3ca).
          m.indices.push(s0, s2, s1, s0, s3, s2);
        }
      }
      const ra = rows(ta + (capM > 0 && !below ? 0.012 : 0)), rb = rows(tb + (capM > 0 && !below ? 0.012 : 0)), colours = ditch ? [DITCH.grass, DITCH.earth, DITCH.timber] : [QUAY.coping, QUAY.brick, QUAY.algae];
      for (let r = 0; r < 3; r++) {
        if (ra[r] - ra[r + 1] < 1e-3 && rb[r] - rb[r + 1] < 1e-3) continue;
        const v0 = vertex(m, a[0], a[1], ra[r], colours[r]), v1 = vertex(m, b[0], b[1], rb[r], colours[r]);
        const v2 = vertex(m, b[0], b[1], rb[r + 1], colours[r]), v3 = vertex(m, a[0], a[1], ra[r + 1], colours[r]);
        // Facing left of a→b (into the water).
        m.indices.push(v0, v2, v3, v0, v1, v2);
      }
    }
  }
  return m;
}

/** The part of a measured deck the openings rule reads (elevation/bridgeDeck.ts DeckProfile). */
export interface OpeningDeck { id: string; x: ArrayLike<number>; y: ArrayLike<number>; s: ArrayLike<number>; halfWidth: ArrayLike<number>; deck: readonly [number, number] }

/**
 * The openings rule for another kind of deck: `maxWidth` (default OPENING_MAX_WIDTH_M) and `reach` (default
 * OPENING_REACH_M); `under` true where something the bridge crosses lies under the centreline at (x, y), the deck's
 * axis along (ux, uy) (a street or a track at ground level: a viaduct between two ponds is not a bridge over cut
 * water), so that station is not opened.
 */
export interface OpeningOptions {
  maxWidth?: number; reach?: number; under?: (x: number, y: number, ux: number, uy: number) => boolean;
  /** Shore segments cut at the openings' edges before the pieces inside are dropped (splitAtRings); default on, off: the before. */
  splitShores?: boolean;
}

/** Within a millimetre of one of the ring's edges. */
function onRingEdge(ring: readonly Vec2[], x: number, y: number, tol = 1e-3): boolean {
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[j], [bx, by] = ring[i], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    const t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0;
    if (Math.hypot(ax + dx * t - x, ay + dy * t - y) < tol) return true;
  }
  return false;
}

/**
 * Segment a→b as its pieces between the points where it crosses the rings' edges (a, b themselves at the ends). A
 * segment that crosses no ring edge is returned as it is. Lane quay-corner 2026-11-14 (feedback 7be6c55a): the
 * Bilderdijkgracht's 23 m end quay at the De Clercqstraat bridge went whole under the bridge way's opening because
 * its midpoint fell inside, and the land's per-pixel cut showed the clear colour along a quay with no wall or coping.
 */
export function splitAtRings(a: Vec2, b: Vec2, rings: readonly (readonly Vec2[])[]): [Vec2, Vec2][] {
  const dx = b[0] - a[0], dy = b[1] - a[1], ts: number[] = [];
  const sx0 = Math.min(a[0], b[0]), sx1 = Math.max(a[0], b[0]), sy0 = Math.min(a[1], b[1]), sy1 = Math.max(a[1], b[1]);
  for (const ring of rings) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const c = ring[j], d = ring[i];
    if (Math.max(c[0], d[0]) < sx0 || Math.min(c[0], d[0]) > sx1 || Math.max(c[1], d[1]) < sy0 || Math.min(c[1], d[1]) > sy1) continue;
    const ex = d[0] - c[0], ey = d[1] - c[1], den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-12) continue;
    const t = ((c[0] - a[0]) * ey - (c[1] - a[1]) * ex) / den, u = ((c[0] - a[0]) * dy - (c[1] - a[1]) * dx) / den;
    if (t > 1e-6 && t < 1 - 1e-6 && u >= 0 && u <= 1) ts.push(t);
  }
  if (!ts.length) return [[a, b]];
  ts.sort((p, q) => p - q);
  const at = (t: number): Vec2 => [a[0] + dx * t, a[1] + dy * t], out: [Vec2, Vec2][] = [];
  let prev = a, pt = 0;
  for (const t of ts) { if (t - pt < 1e-6) continue; const p = at(t); out.push([prev, p]); prev = p; pt = t; }
  out.push([prev, b]);
  return out;
}

/**
 * Split each shore polyline wherever a segment crosses one of `rings`, keeping the shoreline count unchanged so
 * per-shore metadata (`shoreLevels`) stays aligned. Prevents quayWallMesh's midpoint skip (`inWet`) from dropping
 * up to half a `quayStep` (2–4 m) of exposed quay wall outside a wet-ground ring (Torensluis east/west quays).
 */
export function splitShoresAtRings(shores: readonly Vec2[][], rings: readonly (readonly Vec2[])[]): Vec2[][] {
  if (!rings.length) return shores as Vec2[][];
  const boxes = rings.map(r => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of r) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return [x0, y0, x1, y1] as const;
  });
  return shores.map(line => {
    if (line.length < 2) return line;
    let out: Vec2[] | null = null;
    for (let i = 0; i + 1 < line.length; i++) {
      const a = line[i], b = line[i + 1];
      const sx0 = Math.min(a[0], b[0]), sx1 = Math.max(a[0], b[0]), sy0 = Math.min(a[1], b[1]), sy1 = Math.max(a[1], b[1]);
      const hit: (readonly Vec2[])[] = [];
      for (let k = 0; k < rings.length; k++) {
        const bx = boxes[k];
        if (bx[2] >= sx0 && bx[0] <= sx1 && bx[3] >= sy0 && bx[1] <= sy1) hit.push(rings[k]);
      }
      const pieces = hit.length ? splitAtRings(a, b, hit) : null;
      if (pieces && pieces.length > 1) {
        if (!out) out = line.slice(0, i + 1);
        for (const [, p] of pieces) out.push(p);
      } else if (out) out.push(b);
    }
    return out ?? line;
  });
}

/** Footbridges only: a deck at most this wide (median over the span) may get water opened under it. */
export const OPENING_MAX_WIDTH_M = 6;
/** How far beside the deck edge the water must be found, metres. */
export const OPENING_REACH_M = 6;
/** The opening reaches this far into the water found beside the deck (overlap, so no land strip is left). */
export const OPENING_OVERLAP_M = 0.5;

/**
 * inPolygon with the edges bucketed into horizontal bands: only an edge whose y-range holds y can flip the even-odd
 * count, and every such edge lies in y's band, so the answer is the same with far fewer edges per point.
 */
export function bandedInPolygon(poly: readonly (readonly Vec2[])[], band = 2): (x: number, y: number) => boolean {
  let y0 = Infinity, y1 = -Infinity;
  for (const ring of poly) for (const p of ring) { if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
  if (!(y1 >= y0)) return () => false;
  const n = Math.floor((y1 - y0) / band) + 1, bands: number[][] = Array.from({ length: n }, () => []), edges: number[] = [];
  for (const ring of poly) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j], e = edges.length / 4;
    edges.push(xi, yi, xj, yj);
    const b0 = Math.floor((Math.min(yi, yj) - y0) / band), b1 = Math.floor((Math.max(yi, yj) - y0) / band);
    for (let b = b0; b <= b1; b++) bands[b].push(e);
  }
  return (x, y) => {
    if (y < y0 || y > y1) return false;
    let c = false;
    for (const e of bands[Math.floor((y - y0) / band)]) {
      const xi = edges[4 * e], yi = edges[4 * e + 1], xj = edges[4 * e + 2], yj = edges[4 * e + 3];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  };
}

const inPolygon = (poly: readonly (readonly Vec2[])[], x: number, y: number) => {
  let c = false;
  for (const ring of poly) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; }
  return c;
};

/**
 * A land run this long at most along a deck's centreline, inside its span with water on both sides along the axis, is
 * a gap between two water polygons that meet under the bridge (lane prinsengracht-bridge 2026-10-16), whatever the
 * deck's width. A road on a dam crosses land over its whole span.
 */
export const MIDSPAN_LAND_MAX_M = 4;
/**
 * Land runs [s0, s1] along a deck's centreline inside its span, each with a water station before and after it inside
 * the span, at most MIDSPAN_LAND_MAX_M long (the Angenietje Swarthofbrug BRU0067 over the Leidsegracht mouth: the
 * Prinsengracht and Leidsegracht polygons stop 2 m apart under the deck).
 */
export function midSpanLand(d: Pick<OpeningDeck, 'x' | 'y' | 's' | 'deck'>, polygons: readonly (readonly (readonly Vec2[])[])[]): [number, number][] {
  const wet: { s: number; w: boolean }[] = [];
  for (let i = 0; i < d.s.length; i++) if (d.s[i] >= d.deck[0] && d.s[i] <= d.deck[1]) wet.push({ s: d.s[i], w: polygons.some(p => inPolygon(p, d.x[i], d.y[i])) });
  const out: [number, number][] = [];
  for (let k = 1; k < wet.length; k++) {
    if (wet[k].w || !wet[k - 1].w) continue;
    let e = k;
    while (e + 1 < wet.length && !wet[e + 1].w) e++;
    if (e + 1 < wet.length && wet[e].s - wet[k].s <= MIDSPAN_LAND_MAX_M) out.push([wet[k].s, wet[e].s]);
    k = e;
  }
  return out;
}

/** Clip a ring to an axis-aligned rectangle (Sutherland–Hodgman). */
export function clipRing(ring: readonly Vec2[], rect: readonly [number, number, number, number]): Vec2[] {
  let out: Vec2[] = [...ring];
  const edges: [(p: Vec2) => boolean, (a: Vec2, b: Vec2) => Vec2][] = [
    [p => p[0] >= rect[0], (a, b) => { const t = (rect[0] - a[0]) / (b[0] - a[0]); return [rect[0], a[1] + t * (b[1] - a[1])]; }],
    [p => p[0] <= rect[2], (a, b) => { const t = (rect[2] - a[0]) / (b[0] - a[0]); return [rect[2], a[1] + t * (b[1] - a[1])]; }],
    [p => p[1] >= rect[1], (a, b) => { const t = (rect[1] - a[1]) / (b[1] - a[1]); return [a[0] + t * (b[0] - a[0]), rect[1]]; }],
    [p => p[1] <= rect[3], (a, b) => { const t = (rect[3] - a[1]) / (b[1] - a[1]); return [a[0] + t * (b[0] - a[0]), rect[3]]; }],
  ];
  for (const [inside, cut] of edges) {
    const src = out; out = [];
    for (let i = 0; i < src.length; i++) {
      const a = src[(i + src.length - 1) % src.length], b = src[i];
      if (inside(b)) { if (!inside(a)) out.push(cut(a, b)); out.push(b); } else if (inside(a)) out.push(cut(a, b));
    }
    if (!out.length) break;
  }
  return out;
}

/**
 * Water under footbridges whose water polygon stops at the bridge (lane belt
 * audit 2026-10-14, the Melkmeisjesbrug BRU0016 over the Brouwersgracht: the
 * OpenFreeMap water ends at both deck edges, so a land strip and two quay
 * walls crossed the canal under the footbridge). Along a measured deck's
 * span, where the centreline is land but water lies within OPENING_REACH_M
 * beside both edges, the strip between that water is opened: a water polygon
 * (overlapping the water either side by OPENING_OVERLAP_M, at its level,
 * clipped to the cell) and the shore pieces inside it dropped (no quay walls
 * across the canal). Decks wider than OPENING_MAX_WIDTH_M are left alone (a
 * road on a dam is not a bridge with the water cut). Returns a new geometry
 * and the decks it opened.
 */
export function openUnderFootbridges(geo: WaterGeometry, decks: readonly OpeningDeck[], rect: readonly [number, number, number, number], fallbackZ: number, opts: OpeningOptions = {}): { geo: WaterGeometry; opened: string[]; sides: Map<string, [number, number]> } {
  const maxWidth = opts.maxWidth ?? OPENING_MAX_WIDTH_M, reach = opts.reach ?? OPENING_REACH_M, under = opts.under;
  // Each polygon's box first (a point outside it has an even crossing count on every ring): the probes below walk
  // 0.25 m steps beside every station, and testing every polygon of the cell at each step ran 350-580 ms tasks on
  // the main thread while riding (#129). Same answer: the first polygon holding the point.
  const boxes = geo.polygons.map(p => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const ring of p) for (const [x, y] of ring) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return [x0, y0, x1, y1] as const;
  });
  // A canal polygon's box covers most of the cell, so its edges are banded by y as well (bandedInPolygon), lazily.
  const banded: (((x: number, y: number) => boolean) | undefined)[] = [];
  const inWater = (x: number, y: number) => {
    for (let k = 0; k < geo.polygons.length; k++) {
      const b = boxes[k];
      if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue;
      if ((banded[k] ??= bandedInPolygon(geo.polygons[k]))(x, y)) return k;
    }
    return -1;
  };
  const added: Vec2[][] = [], addedLevels: number[] = [], opened: string[] = [], sides = new Map<string, [number, number]>();
  const median = (v: number[]) => { const q = [...v].sort((a, b) => a - b); return q[q.length >> 1]; };
  for (const d of decks) {
    const idx: number[] = [];
    for (let i = 0; i < d.s.length; i++) if (d.s[i] >= d.deck[0] && d.s[i] <= d.deck[1]) idx.push(i);
    if (idx.length < 3) continue;
    const widths = idx.map(i => 2 * d.halfWidth[i]).sort((a, b) => a - b);
    if (widths[widths.length >> 1] > maxWidth) continue;
    const rows: { i: number; l: number; r: number; poly: number }[] = [];
    for (const i of idx) {
      const a = Math.max(0, i - 2), b = Math.min(d.s.length - 1, i + 2), dx = d.x[b] - d.x[a], dy = d.y[b] - d.y[a], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
      const cx = d.x[i], cy = d.y[i];
      if (inWater(cx, cy) >= 0 || under?.(cx, cy, ny, -nx)) continue;
      // First water beside each edge, searched outward in 0.25 m steps.
      const find = (sg: number) => { for (let o = d.halfWidth[i] * 0.5; o <= d.halfWidth[i] + reach; o += 0.25) { const k = inWater(cx + nx * o * sg, cy + ny * o * sg); if (k >= 0) return { o, k }; } return null; };
      const L = find(1), R = find(-1);
      if (L && R) rows.push({ i, l: L.o + OPENING_OVERLAP_M, r: R.o + OPENING_OVERLAP_M, poly: L.k });
    }
    if (rows.length < 3) continue;
    // The longest run of consecutive stations.
    let best: typeof rows = [], run: typeof rows = [];
    for (const r of rows) { if (run.length && r.i !== run[run.length - 1].i + 1) run = []; run.push(r); if (run.length > best.length) best = [...run]; }
    if (best.length < 3) continue;
    const left: Vec2[] = [], right: Vec2[] = [];
    for (const r of best) {
      const i = r.i, a = Math.max(0, i - 2), b = Math.min(d.s.length - 1, i + 2), dx = d.x[b] - d.x[a], dy = d.y[b] - d.y[a], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
      left.push([d.x[i] + nx * r.l, d.y[i] + ny * r.l]); right.push([d.x[i] - nx * r.r, d.y[i] - ny * r.r]);
    }
    const ring = clipRing([...left, ...right.reverse()], rect);
    if (ring.length < 3) continue;
    added.push(ring);
    addedLevels.push(geo.levels?.[best[best.length >> 1].poly] ?? fallbackZ);
    opened.push(d.id);
    // How far the water lies beside each edge (left of the axis, right): the bridge's own edges.
    sides.set(d.id, [median(best.map(r => r.l)), median(best.map(r => r.r))]);
  }
  if (!added.length) return { geo, opened, sides };
  // Shores: drop the pieces that lie in an opening (the walls that crossed the canal). With `splitShores` a shore
  // segment is cut where it crosses an opening's edge first (splitAtRings), so only the part inside goes: a long
  // segment no longer goes whole when its midpoint is inside, nor stays whole across the opening when it is not.
  const split = opts.splitShores !== false;
  const shores: Vec2[][] = [], shoreLevels: number[] = [];
  geo.shores.forEach((line, k) => {
    let cur: Vec2[] = [];
    const flush = () => { if (cur.length >= 2) { shores.push(cur); shoreLevels.push(geo.shoreLevels?.[k] ?? fallbackZ); } cur = []; };
    for (let i = 0; i + 1 < line.length; i++) {
      const a = line[i], b = line[i + 1];
      for (const [p, q] of split ? splitAtRings(a, b, added) : [[a, b] as [Vec2, Vec2]]) {
        const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
        // A piece along an opening's edge is the opened water's own shore (land beyond it): it stays.
        if (added.some(r => inPolygon([r], mx, my)) && !(split && added.some(r => onRingEdge(r, mx, my)))) { flush(); continue; }
        if (!cur.length) cur.push(p);
        cur.push(q);
      }
    }
    flush();
  });
  return {
    geo: { polygons: [...geo.polygons, ...added.map(r => [r])], shores, ...(geo.levels ? { levels: [...geo.levels, ...addedLevels] } : {}), ...(geo.shoreLevels ? { shoreLevels } : {}) },
    opened,
    sides,
  };
}
