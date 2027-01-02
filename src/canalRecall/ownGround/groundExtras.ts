// Ground extras (pure, DOM-free; lane feedback-older-20261211): what the city's open data says stands on the ground
// that no other extract draws.
//
//   pitches   OSM `leisure=pitch` (2,018 in the city box, 2026-12-11): artificial turf, grass, clay and tartan drew as
//             whatever the survey under them was, mostly BGT `gesloten verharding` (roads-v1 paving grey) or OSM grass.
//             Feedback 54e7e408 "is there really nothing here?" (Olympiaplein: four football pitches, padel and clay
//             courts drawn as one grey square), fc71eef8 "nothing here?" (VU-kwartier: four turf pitches, two grey).
//   sites     OSM `landuse=construction|brownfield`: a building site drew as an empty sand lot (18f1b5c5 "really
//             nothing herE?", the Havenstraat tram depot site). The lot keeps its ground; a site fence stands on its
//             outline where the outline runs over open ground (not across a street).
//   walls     BGT `scheiding` muur / hek at ground level along a rideable BGT plaza (bgt-plazas-v1): the plaza guard
//             already cuts the plaza at them (bgtPlazas.ts PLAZA_CUTTING_SCHEIDING), so a rider met an invisible wall
//             (48c3a4fe "need to not get stuck here": the Oosterdok quay's seat wall, 0.6 m on the 2025 panorama).
//   gates     the walls and gates that close an alley between two houses (alleyGates.ts).
//
// The cell file (ground-extras-v1/cells/<key>.json.gz) is in the game's local frame as parks-v1 is (parks.ts encodeLine:
// whole decimetres, delta-encoded). `?groundExtras=0` (or `window.__canalRecallGroundExtras = false`) draws none of it:
// a cell without extras builds byte-identical to before.

import earcut from 'earcut';
import { alleyGate, type AlleyGateKind } from './alleyGates.js';
import { emptyMesh, vertex, type MeshArrays } from './drape.js';
import { beam, decodeLine, drapeBisect, fence, flatten, strip, type DrapeBound } from './parks.js';
import type { HeightFn, Vec2 } from './surface.js';

export const GROUND_EXTRAS_EXTRACT = 'ground-extras-v1';

/** How an extra area is drawn: pitch turf (artificial or grass), clay / tartan red, a building site. */
export type ExtraCover = 'turf' | 'clay' | 'site';
export const EXTRA_COVERS: readonly ExtraCover[] = ['turf', 'clay', 'site'];
/** `wall` / `fence`: BGT muur / hek along a plaza; `site`: a building site's fence; `gate` / `bars`: a closed alley. */
export type ExtraLineKind = 'fence' | 'wall' | 'site' | AlleyGateKind;

export interface GroundExtrasCell {
  version: 1;
  key: string;
  /** `r`: encoded rings (parks.ts EncodedLine), outer first. `m`: pitch markings drawn (a soccer pitch's lines). */
  areas: { id: string; k: ExtraCover; r: number[][]; m?: 1 }[];
  /** Site fences and plaza walls, encoded centrelines. */
  lines: { k: ExtraLineKind; g: number[]; id: string }[];
}
export interface GroundExtrasManifest { version: 1; cells: string[]; provenance?: Record<string, unknown> }

/** Where a cover's colour came from: the OSM `surface` tag, or a prior from the sport (said so in the report). */
export type CoverSource = 'surface' | 'sport';

const TURF_SURFACES = new Set(['artificial_turf', 'grass', 'astroturf', 'grass_paver']);
const CLAY_SURFACES = new Set(['clay', 'tartan', 'rubber', 'acrylic', 'decoturf']);
/**
 * Untagged pitches by sport (1,124 of 2,018 carry no surface). Amsterdam's football, hockey, korfball and rugby fields
 * are turf (artificial or grass) on the 2025 orthophoto (the VU and Olympiaplein fields measure (94-133, 118-138,
 * 104-114), green); tennis courts are red clay or smashcourt (the Olympiaplein courts (186,139,129)); athletics tracks
 * are tartan. Basketball, skate, boules, table tennis and the rest stay as the survey draws them.
 */
const TURF_SPORTS = /^(soccer|field_hockey|hockey|korfball|rugby|rugby_union|american_football|baseball|softball|cricket|australian_football|gaelic_games|lacrosse|multi)$/;
const CLAY_SPORTS = /^(tennis|athletics|running)$/;

/** The cover a pitch draws in, or null (left to the survey). */
export function pitchCover(tags: Readonly<Record<string, string | undefined>>): { k: ExtraCover; src: CoverSource } | null {
  if (tags.leisure !== 'pitch' && !(tags.leisure === 'track' && tags.area === 'yes')) return null;
  const surface = (tags.surface ?? '').toLowerCase();
  if (TURF_SURFACES.has(surface)) return { k: 'turf', src: 'surface' };
  if (CLAY_SURFACES.has(surface)) return { k: 'clay', src: 'surface' };
  // Hard courts, sand, gravel, paving or a surface we do not know: the survey under it draws it.
  if (surface) return null;
  const sport = (tags.sport ?? '').split(';')[0].trim().toLowerCase();
  if (tags.leisure === 'track') return { k: 'clay', src: 'sport' };
  if (TURF_SPORTS.test(sport)) return { k: 'turf', src: 'sport' };
  if (CLAY_SPORTS.test(sport)) return { k: 'clay', src: 'sport' };
  return null;
}

/** A building site or a cleared lot (drawn as its ground, with a site fence). */
export function isSite(tags: Readonly<Record<string, string | undefined>>): boolean {
  return tags.landuse === 'construction' || tags.landuse === 'brownfield';
}

/** A soccer pitch gets its white lines when it is a plain rectangle at least this long and wide, metres. */
export const MARKED_PITCH_MIN: readonly [number, number] = [45, 30];
export const isSoccer = (tags: Readonly<Record<string, string | undefined>>) => /(^|;)\s*soccer\s*(;|$)/.test(tags.sport ?? '');

/** The BGT scheiding drawn beside a plaza: a muur as a low wall, a hek / wire fence as a fence; others are left. */
export function plazaWallKind(type: string): ExtraLineKind | null {
  if (type === 'muur') return 'wall';
  if (type === 'hek' || type === 'draadraster' || type === 'faunaraster') return 'fence';
  return null;
}
/** A wall within this of a rideable plaza's edge (or inside it) is one the guard cuts the plaza at, metres. */
export const PLAZA_WALL_REACH_M = 1.5;

/** Lift over the relief, metres: over the roads-v1 paving (carriageway 0.03) it lies on. */
export const EXTRA_LIFT: Readonly<Record<'turf' | 'clay', number>> = { turf: 0.034, clay: 0.034 };
/** Paint lift over the pitch. */
export const PITCH_PAINT_LIFT = 0.04;

/** Ground tones, the 2025 orthophoto's medians (dehazed by the ground look the same way the lawn's are). */
export const EXTRA_TONES: Readonly<Record<'turf' | 'clay', readonly [number, number, number]>> = {
  turf: [92, 138, 84],
  clay: [176, 108, 86],
};

/**
 * The white lines of a football pitch on its rectangle (corners in order): the touch and goal lines 1 m in, the
 * halfway line, the centre circle (9.15 m, scaled down on a small pitch) and both penalty areas (16.5 m deep, 40.3 m
 * wide, clamped to the pitch). Polylines in the frame of the corners.
 */
export function soccerLines(corners: readonly (readonly [number, number])[]): [number, number][][] {
  if (corners.length !== 4) return [];
  const [a, b, c, d] = corners;
  const len = (p: readonly number[], q: readonly number[]) => Math.hypot(q[0] - p[0], q[1] - p[1]);
  // The long axis runs a→b (and d→c); swap so it does.
  let [p0, p1, p2, p3] = [a, b, c, d];
  if (len(a, b) < len(b, c)) [p0, p1, p2, p3] = [b, c, d, a];
  const L = len(p0, p1), W = len(p1, p2);
  if (L < 1 || W < 1) return [];
  const ux = (p1[0] - p0[0]) / L, uy = (p1[1] - p0[1]) / L, vx = (p3[0] - p0[0]) / W, vy = (p3[1] - p0[1]) / W;
  const inset = 1;
  const at = (s: number, t: number): [number, number] => [p0[0] + ux * s + vx * t, p0[1] + uy * s + vy * t];
  const s0 = inset, s1 = L - inset, t0 = inset, t1 = W - inset;
  const out: [number, number][][] = [];
  out.push([at(s0, t0), at(s1, t0), at(s1, t1), at(s0, t1), at(s0, t0)]);
  out.push([at(L / 2, t0), at(L / 2, t1)]);
  const r = Math.min(9.15, (t1 - t0) * 0.2);
  const circle: [number, number][] = [];
  for (let i = 0; i <= 32; i++) { const th = (i / 32) * Math.PI * 2; circle.push(at(L / 2 + Math.cos(th) * r, W / 2 + Math.sin(th) * r)); }
  out.push(circle);
  const depth = Math.min(16.5, (s1 - s0) * 0.16), half = Math.min(20.15, (t1 - t0) * 0.37);
  for (const [s, dir] of [[s0, 1], [s1, -1]] as const) {
    out.push([at(s, W / 2 - half), at(s + dir * depth, W / 2 - half), at(s + dir * depth, W / 2 + half), at(s, W / 2 + half)]);
  }
  return out;
}

/** `?motorSigns=0` (or `window.__canalRecallMotorSigns = false`): no G1 / G3 signs. */
export function motorSignsEnabled(search: string, override?: unknown): boolean {
  if (override === false) return false;
  return !/[?&]motorSigns=(0|false|off)\b/.test(search);
}

/** `?groundExtras=0` (or `window.__canalRecallGroundExtras = false`): no ground extras (the lane's before). */
export function groundExtrasEnabled(search: string, override?: unknown): boolean {
  if (override === false) return false;
  return !/[?&]groundExtras=(0|false|off)\b/.test(search);
}

type RGB = [number, number, number];
/** Vertex colours (0..1): plaza walls in the parks' brick, the site fence galvanised, its feet concrete. */
const C = { wall: [0.55, 0.36, 0.28] as RGB, wallCap: [0.62, 0.6, 0.55] as RGB, fence: [0.6, 0.62, 0.62] as RGB, foot: [0.66, 0.64, 0.6] as RGB };
/** Plaza walls: BGT does not say how high; the parks' low wall (parks.ts `wall`), 0.75 m with a 6 cm cap. */
export const PLAZA_WALL_H = 0.75;
/** A building-site fence (bouwhek): 3.5 m panels, 2 m high, posts on concrete feet. */
export const SITE_FENCE = { panel: 3.5, h: 2, post: 0.05 } as const;

export interface GroundExtrasStats { turf: number; clay: number; marked: number; walls: number; wallM: number; fenceM: number; gates: number }

/** A site fence along a polyline: posts on feet every panel, a top, middle and bottom rail per panel. */
function siteFence(m: MeshArrays, line: readonly Vec2[], height: HeightFn): number {
  let len = 0;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 0.05) continue;
    const n = Math.max(1, Math.round(l / SITE_FENCE.panel)), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
    for (let k = 0; k <= n; k++) {
      if (i > 1 && k === 0) continue;
      const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n, z = height(x, y);
      beam(m, [x, y, z - 0.02], [x, y, z + SITE_FENCE.h], SITE_FENCE.post, SITE_FENCE.post, C.fence);
      beam(m, [x - ux * 0.3, y - uy * 0.3, z + 0.06], [x + ux * 0.3, y + uy * 0.3, z + 0.06], 0.2, 0.14, C.foot);
    }
    for (let k = 0; k < n; k++) {
      const p: Vec2 = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], q: Vec2 = [a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n];
      const zp = height(p[0], p[1]), zq = height(q[0], q[1]);
      for (const h of [0.2, 1.0, SITE_FENCE.h - 0.03]) beam(m, [p[0], p[1], zp + h], [q[0], q[1], zq + h], 0.035, 0.035, C.fence);
    }
    len += l;
  }
  return len;
}

/** A thin closed wall polygon (BGT scheiding_vlak) extruded to `h` over the lowest ground under it, with a cap colour on top. */
function wallBlock(m: MeshArrays, ring: readonly Vec2[], height: HeightFn, h: number): void {
  const pts = ring.length > 1 && ring[0][0] === ring.at(-1)![0] && ring[0][1] === ring.at(-1)![1] ? ring.slice(0, -1) : [...ring];
  if (pts.length < 3) return;
  let zmin = Infinity;
  for (const [x, y] of pts) zmin = Math.min(zmin, height(x, y));
  const top = zmin + h, flat = pts.flat();
  const tris = earcut(flat);
  const base = m.positions.length / 3;
  for (const [x, y] of pts) vertex(m, x, y, top, C.wallCap);
  for (let t = 0; t < tris.length; t += 3) {
    const a = tris[t], b = tris[t + 1], c = tris[t + 2];
    const ccw = (flat[b * 2] - flat[a * 2]) * (flat[c * 2 + 1] - flat[a * 2 + 1]) - (flat[b * 2 + 1] - flat[a * 2 + 1]) * (flat[c * 2] - flat[a * 2]) > 0;
    if (ccw) m.indices.push(base + a, base + b, base + c); else m.indices.push(base + a, base + c, base + b);
  }
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    const i0 = vertex(m, p[0], p[1], zmin - 0.05, C.wall), i1 = vertex(m, q[0], q[1], zmin - 0.05, C.wall);
    const i2 = vertex(m, q[0], q[1], top, C.wall), i3 = vertex(m, p[0], p[1], top, C.wall);
    m.indices.push(i0, i1, i2, i0, i2, i3, i0, i2, i1, i0, i3, i2);
  }
}

/** Paint quads along polylines, `w` wide, at `lift` over the ground. */
function paintLines(m: MeshArrays, lines: readonly (readonly Vec2[])[], height: HeightFn, w: number, lift: number): void {
  for (const line of lines) for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 1e-3) continue;
    const n = Math.max(1, Math.ceil(l / 4)), nx = -(b[1] - a[1]) / l * w / 2, ny = (b[0] - a[0]) / l * w / 2;
    for (let k = 0; k < n; k++) {
      const p: Vec2 = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], q: Vec2 = [a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n];
      const zp = height(p[0], p[1]) + lift, zq = height(q[0], q[1]) + lift;
      const i0 = vertex(m, p[0] + nx, p[1] + ny, zp), i1 = vertex(m, q[0] + nx, q[1] + ny, zq), i2 = vertex(m, q[0] - nx, q[1] - ny, zq), i3 = vertex(m, p[0] - nx, p[1] - ny, zp);
      m.indices.push(i0, i2, i1, i0, i3, i2);
    }
  }
}

/** A thin closed ring (a wall polygon) rather than a centreline: closed, and narrower than this on average, metres. */
const THIN_RING_M = 1.5;
const ringWidth = (pts: readonly Vec2[]): number => {
  let a = 0, per = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { a += (pts[j][0] - pts[i][0]) * (pts[j][1] + pts[i][1]); per += Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]); }
  return per ? Math.abs(a) / per : Infinity;
};

/** Step used when testing barrier polylines against roads, cycleways, footpaths, and underpasses, metres. */
export const BARRIER_CLIP_STEP_M = 0.5;
/** Surviving unblocked barrier fragment shorter than this is dropped (prevents stray unfinished gate/wall stubs), metres. */
export const BARRIER_MIN_RUN_M = 1.0;

/** BGT road surface classes a ground-extras wall or fence must never cut across. */
export const BARRIER_BLOCKED_ROAD_CLASSES: ReadonlySet<string> = new Set([
  'carriage', 'cycle', 'foot', 'pedestrian', 'driveway', 'square',
]);

export interface BarrierClip {
  /** True when a local point lies on a road, cycleway, footpath, square, or underpass cut where a barrier must not stand. */
  blocked: (x: number, y: number, kind: ExtraLineKind) => boolean;
}

/**
 * Split a barrier polyline at any segment crossing a blocked surface (road, cycleway, footpath, underpass),
 * dropping blocked spans and any residual stub shorter than `minRunM`. Completely clear segments keep their
 * exact original vertices.
 */
export function clipBarrierPolyline(
  pts: readonly Vec2[],
  blocked: (x: number, y: number) => boolean,
  stepM = BARRIER_CLIP_STEP_M,
  minRunM = BARRIER_MIN_RUN_M,
): Vec2[][] {
  if (pts.length < 2) return [];
  const out: Vec2[][] = [];
  let run: Vec2[] = [];
  let runLen = 0;
  const pushPt = (p: Vec2) => {
    const prev = run[run.length - 1];
    if (prev) {
      const d = Math.hypot(p[0] - prev[0], p[1] - prev[1]);
      if (d < 1e-4) return;
      runLen += d;
    }
    run.push(p);
  };
  const flush = () => {
    if (run.length >= 2 && runLen >= minRunM) out.push(run);
    run = [];
    runLen = 0;
  };
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 1e-4) continue;
    const n = Math.max(1, Math.ceil(l / stepM));
    let segAllClear = true;
    const clear: boolean[] = [];
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const ok = !blocked(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t);
      clear.push(ok);
      if (!ok) segAllClear = false;
    }
    if (segAllClear) {
      pushPt(a);
      pushPt(b);
      continue;
    }
    let start = -1;
    for (let k = 0; k <= n; k++) {
      if (clear[k]) {
        if (start < 0) start = k;
      } else {
        if (start >= 0) {
          const p0: Vec2 = [a[0] + (b[0] - a[0]) * (start / n), a[1] + (b[1] - a[1]) * (start / n)];
          const p1: Vec2 = [a[0] + (b[0] - a[0]) * ((k - 1) / n), a[1] + (b[1] - a[1]) * ((k - 1) / n)];
          pushPt(p0);
          if (k - 1 > start) pushPt(p1);
          start = -1;
        }
        flush();
      }
    }
    if (start >= 0) {
      const p0: Vec2 = [a[0] + (b[0] - a[0]) * (start / n), a[1] + (b[1] - a[1]) * (start / n)];
      pushPt(p0);
      if (n > start) pushPt(b);
    }
  }
  flush();
  return out;
}

/** Fast grid-indexed point blocker from OSM ground-level ways (roads, cycleways, footways, paths) for barrier clipping. */
export function wayBarrierBlocker(
  ways: readonly { points: readonly Vec2[]; halfWidth: number; tags?: Readonly<Record<string, string>> }[],
  minClearM = 1.0,
): (x: number, y: number) => boolean {
  const CELL = 20;
  interface Seg { ax: number; ay: number; dx: number; dy: number; l2: number; r2: number }
  const grid = new Map<string, Seg[]>();
  for (const w of ways) {
    if (w.points.length < 2) continue;
    const tags = w.tags;
    if (tags) {
      if (!tags.highway) continue;
      if (tags.bridge && tags.bridge !== 'no') continue;
    }
    const r = Math.max(w.halfWidth, minClearM), r2 = r * r;
    for (let i = 1; i < w.points.length; i++) {
      const [ax, ay] = w.points[i - 1], [bx, by] = w.points[i];
      const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
      if (l2 < 1e-6) continue;
      const seg: Seg = { ax, ay, dx, dy, l2, r2 };
      const x0 = Math.floor((Math.min(ax, bx) - r) / CELL), x1 = Math.floor((Math.max(ax, bx) + r) / CELL);
      const y0 = Math.floor((Math.min(ay, by) - r) / CELL), y1 = Math.floor((Math.max(ay, by) + r) / CELL);
      for (let gx = x0; gx <= x1; gx++) for (let gy = y0; gy <= y1; gy++) {
        const k = `${gx},${gy}`;
        let list = grid.get(k);
        if (!list) grid.set(k, list = []);
        list.push(seg);
      }
    }
  }
  if (!grid.size) return () => false;
  return (x: number, y: number): boolean => {
    const list = grid.get(`${Math.floor(x / CELL)},${Math.floor(y / CELL)}`);
    if (!list) return false;
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      const t = Math.max(0, Math.min(1, ((x - s.ax) * s.dx + (y - s.ay) * s.dy) / s.l2));
      const ex = x - (s.ax + t * s.dx), ey = y - (s.ay + t * s.dy);
      if (ex * ex + ey * ey <= s.r2) return true;
    }
    return false;
  };
}

/**
 * The cell's ground extras as meshes: pitch fills in their own layers (`turf`, `clay`) over the paving they lie on,
 * football lines in the street paint, plaza walls and site fences in the furniture. A `touch` / LOD 1 cell draws the
 * fills only (as the parks drop their furniture far away).
 */
export function buildGroundExtras(cell: GroundExtrasCell, height: HeightFn, lod: 0 | 1, bound?: DrapeBound, clip?: BarrierClip, /** The lines at the coarse drape too (a `touch` cell). */ objects = lod === 0): { layers: Partial<Record<'turf' | 'clay' | 'paint' | 'furniture', MeshArrays>>; stats: GroundExtrasStats } {
  const fine = lod === 0;
  const layers: Partial<Record<'turf' | 'clay' | 'paint' | 'furniture', MeshArrays>> = {};
  const get = (k: 'turf' | 'clay' | 'paint' | 'furniture', colours = false) => (layers[k] ??= emptyMesh(colours));
  const stats: GroundExtrasStats = { turf: 0, clay: 0, marked: 0, walls: 0, wallM: 0, fenceM: 0, gates: 0 };
  for (const a of cell.areas) {
    if (a.k !== 'turf' && a.k !== 'clay') continue;
    const rings = a.r.map(decodeLine);
    const { flat, holes } = flatten(rings);
    if (flat.length < 6) continue;
    drapeBisect(get(a.k), flat, earcut(flat, holes), height, EXTRA_LIFT[a.k], fine ? 8 : 20, fine ? 0.01 : 0.05, fine ? 1 : 2, fine ? 5 : 10, bound);
    stats[a.k]++;
    if (fine && a.m) {
      const r = rings[0], corners = r.length > 1 && r[0][0] === r.at(-1)![0] && r[0][1] === r.at(-1)![1] ? r.slice(0, -1) : r;
      paintLines(get('paint'), soccerLines(corners as [number, number][]), height, 0.12, PITCH_PAINT_LIFT);
      stats.marked++;
    }
  }
  if (objects) for (const l of cell.lines) {
    const pts = decodeLine(l.g);
    const furniture = get('furniture', true);
    const blocked = clip ? (x: number, y: number) => clip.blocked(x, y, l.k) : null;
    if (l.k === 'gate' || l.k === 'bars') { // chosen where no street or alley runs through: never clipped
      if (alleyGate(furniture, pts[0], pts[pts.length - 1], l.k, l.id, height)) stats.gates++;
      continue;
    }
    if (l.k === 'site') {
      const runs = blocked ? clipBarrierPolyline(pts, blocked) : [pts];
      for (const run of runs) stats.fenceM += siteFence(furniture, run, height);
      continue;
    }
    if (l.k === 'fence') {
      const runs = blocked ? clipBarrierPolyline(pts, blocked) : [pts];
      for (const run of runs) { stats.fenceM += fence(furniture, run, height); stats.walls++; }
      continue;
    }
    const closedRing = pts.length > 3 && Math.hypot(pts[0][0] - pts.at(-1)![0], pts[0][1] - pts.at(-1)![1]) < 0.15;
    if (closedRing && ringWidth(pts) < THIN_RING_M) {
      if (!blocked) { wallBlock(furniture, pts, height, PLAZA_WALL_H); stats.walls++; continue; }
      const runs = clipBarrierPolyline(pts, blocked);
      // Unclipped closed ring: extrude the thin wall polygon as before; partially blocked: emit only clear spans.
      if (runs.length === 1 && runs[0].length === pts.length) {
        wallBlock(furniture, pts, height, PLAZA_WALL_H);
        stats.walls++;
      } else {
        for (const run of runs) { stats.wallM += strip(furniture, run, height, 0.3, PLAZA_WALL_H, C.wall, C.wallCap); stats.walls++; }
      }
      continue;
    }
    const runs = blocked ? clipBarrierPolyline(pts, blocked) : [pts];
    for (const run of runs) { stats.wallM += strip(furniture, run, height, 0.3, PLAZA_WALL_H, C.wall, C.wallCap); stats.walls++; }
  }
  for (const k of Object.keys(layers) as (keyof typeof layers)[]) if (!layers[k]!.indices.length) delete layers[k];
  return { layers, stats };
}

// ------------------------------------------------------------------ roads closed to bikes (3364e549)

/**
 * Roads closed to bikes by law (bikeAccess.ts MOTOR_ONLY_HIGHWAYS: motorways and autowegen) were drawn like any other
 * road, so a rider who met the guard at one had no cue why (3364e549 "can't drive here, should I be able to?", the A10
 * over the Heemstedestraat). The Dutch cue is the sign at the start of the road: G1 (autosnelweg, the white viaduct on
 * blue) at a motorway's entry, G3 (autoweg, the white car on blue) at a trunk's. One stands where a motor-only way
 * leaves a road a rider may use, on the right, facing the traffic that would enter. No name is shown.
 */
export type MotorSignKind = 'G1' | 'G3';
export interface MotorSign { p: Vec2; a: number; k: MotorSignKind }
const MOTORWAY = new Set(['motorway', 'motorway_link']);
const TRUNK = new Set(['trunk', 'trunk_link']);
export const motorSignKind = (tags: Readonly<Record<string, string | undefined>>): MotorSignKind | null =>
  MOTORWAY.has(tags.highway ?? '') ? 'G1' : TRUNK.has(tags.highway ?? '') || tags.motorroad === 'yes' ? 'G3' : null;
/** The sign stands this far along the motor-only way from the junction, and this far right of its edge, metres. */
export const MOTOR_SIGN_ALONG_M = 6;
export const MOTOR_SIGN_SIDE_M = 1.2;

/**
 * Where the entry signs stand. `ways`: the 3×3 neighbourhood's ways (local frame) with their half-widths; `own`: ids
 * of the cell's own ways (a sign belongs to the cell of its motor-only way). A way's end is an entry when another way
 * a rider may use (not motor-only, not a footway crossing nothing) shares the node; a oneway motor-only way is entered
 * only at its first node.
 */
export function motorEntrySigns(ways: readonly { id: number; tags: Readonly<Record<string, string>>; points: readonly Vec2[]; half: number }[], own: ReadonlySet<number>): MotorSign[] {
  const k = (p: Vec2) => `${Math.round(p[0] * 10)}:${Math.round(p[1] * 10)}`;
  const open = new Set<string>();
  for (const w of ways) {
    if (motorSignKind(w.tags) || !w.tags.highway) continue;
    for (const p of w.points) open.add(k(p));
  }
  const out: MotorSign[] = [];
  for (const w of ways) {
    const kind = motorSignKind(w.tags);
    if (!kind || !own.has(w.id) || w.points.length < 2) continue;
    const oneway = w.tags.oneway === 'yes' || w.tags.oneway === '1' || /motorway/.test(w.tags.highway ?? '') && w.tags.oneway !== 'no';
    const ends: [Vec2[], boolean][] = [[[...w.points], true], ...(oneway ? [] : [[[...w.points].reverse(), false] as [Vec2[], boolean]])];
    for (const [pts] of ends) {
      if (!open.has(k(pts[0]))) continue;
      // The point MOTOR_SIGN_ALONG_M along the way, and the way's direction there.
      let left = MOTOR_SIGN_ALONG_M, i = 1;
      for (; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (l >= left) break; left -= l; }
      if (i >= pts.length) continue;
      const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
      const at: Vec2 = [a[0] + ux * left + uy * (w.half + MOTOR_SIGN_SIDE_M), a[1] + uy * left - ux * (w.half + MOTOR_SIGN_SIDE_M)];
      // Faces back down the way (toward the junction), where the traffic comes from.
      out.push({ p: at, a: Math.atan2(-uy, -ux), k: kind });
    }
  }
  return out;
}

const SIGN = { blue: [0.08, 0.27, 0.62] as RGB, white: [0.95, 0.95, 0.95] as RGB, pole: [0.55, 0.57, 0.58] as RGB, back: [0.6, 0.6, 0.6] as RGB };
/** A G1 / G3 sign: a grey pole, a 0.7 m blue panel 1.6-2.3 m up facing `a`, its glyph in white boxes 1 cm proud. */
export function drawMotorSign(m: MeshArrays, sign: MotorSign, height: HeightFn): void {
  const [x, y] = sign.p, z = height(x, y), nx = Math.cos(sign.a), ny = Math.sin(sign.a), tx = -ny, ty = nx;
  beam(m, [x, y, z - 0.05], [x, y, z + 2.35], 0.06, 0.06, SIGN.pole);
  const c: [number, number, number] = [x + nx * 0.05, y + ny * 0.05, z + 1.95];
  const panel = (du: number, dv: number, w: number, h: number, colour: RGB, proud: number) => {
    const cx = c[0] + tx * du + nx * proud, cy = c[1] + ty * du + ny * proud, cz = c[2] + dv;
    beam(m, [cx, cy, cz - h / 2], [cx, cy, cz + h / 2], w, 0.02, colour);
    // beam() puts its first cross axis east for a vertical beam: turn the panel to face `a`.
    const n = m.positions.length / 3;
    const ang = Math.atan2(ty, tx);
    for (let v = n - 24; v < n; v++) {
      const px = m.positions[v * 3] - cx, py = m.positions[v * 3 + 1] - cy;
      m.positions[v * 3] = cx + px * Math.cos(ang) - py * Math.sin(ang); m.positions[v * 3 + 1] = cy + px * Math.sin(ang) + py * Math.cos(ang);
      m.uvs[v * 2] = m.positions[v * 3]; m.uvs[v * 2 + 1] = m.positions[v * 3 + 1];
    }
  };
  panel(0, 0, 0.7, 0.7, SIGN.blue, 0);
  if (sign.k === 'G1') {
    // The viaduct: a deck across, two legs under it.
    panel(0, 0.08, 0.5, 0.08, SIGN.white, 0.015);
    panel(-0.17, -0.1, 0.07, 0.28, SIGN.white, 0.015);
    panel(0.17, -0.1, 0.07, 0.28, SIGN.white, 0.015);
  } else {
    // The car: body and cabin.
    panel(0, -0.06, 0.46, 0.14, SIGN.white, 0.015);
    panel(0, 0.07, 0.26, 0.12, SIGN.white, 0.015);
  }
}

/**
 * Guardrails (vangrails) along roads closed to bikes, both edges, where no road a rider may use crosses or meets them
 * and no other motor-only carriageway merges in. The A10 over the Heemstedestraat (3364e549) drew at street level with
 * nothing along it, so the rider rode onto it and met the guard with no cue; the rails make the carriageway read as the
 * motorway it is. Polylines in the local frame, the rail's centre `MOTOR_RAIL_OUT_M` past the way's half-width.
 */
export const MOTOR_RAIL_OUT_M = 0.4;
/** Rail samples within this of a rideable way's edge (or of another motor-only way's centre band) are left out, metres. */
export const MOTOR_RAIL_CLEAR_M = 1;
const MOTOR_RAIL_STEP_M = 2;
const MOTOR_RAIL_MIN_M = 8;
/** `onCarriage`: a surveyed carriageway (roads-v1) under the point; a rail sample there is left out (the A10's
 *  carriageways draw wider than their OSM half-widths, and rails ran inside them, 3364e549 frames). */
export function motorRails(ways: readonly { id: number; tags: Readonly<Record<string, string>>; points: readonly Vec2[]; half: number }[], own: ReadonlySet<number>, onCarriage?: (x: number, y: number) => boolean): Vec2[][] {
  const segDist = (p: Vec2, a: Vec2, b: Vec2) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
    const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
    return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t);
  };
  // Blockers: every other way's segments with the distance a rail sample must keep from its centreline.
  type Seg = { a: Vec2; b: Vec2; clear: number; id: number };
  const G = 40, grid = new Map<string, Seg[]>();
  const put = (sg: Seg) => {
    const r = sg.clear;
    for (let i = Math.floor((Math.min(sg.a[0], sg.b[0]) - r) / G); i <= Math.floor((Math.max(sg.a[0], sg.b[0]) + r) / G); i++)
      for (let j = Math.floor((Math.min(sg.a[1], sg.b[1]) - r) / G); j <= Math.floor((Math.max(sg.a[1], sg.b[1]) + r) / G); j++) { const k = `${i},${j}`; const l = grid.get(k); if (l) l.push(sg); else grid.set(k, [sg]); }
  };
  for (const w of ways) {
    if (!w.tags.highway) continue;
    const motor = !!motorSignKind(w.tags);
    // A footway or cycle path under a viaduct still meets the rail where it draws at grade.
    const clear = motor ? w.half - 0.2 : w.half + MOTOR_RAIL_CLEAR_M;
    for (let i = 1; i < w.points.length; i++) put({ a: w.points[i - 1], b: w.points[i], clear, id: w.id });
  }
  const blocked = (p: Vec2, self: number) => (grid.get(`${Math.floor(p[0] / G)},${Math.floor(p[1] / G)}`) ?? []).some(sg => sg.id !== self && segDist(p, sg.a, sg.b) < sg.clear);
  const out: Vec2[][] = [];
  for (const w of ways) {
    if (!own.has(w.id) || !motorSignKind(w.tags) || w.points.length < 2) continue;
    if (w.tags.tunnel && w.tags.tunnel !== 'no') continue;
    for (const side of [1, -1]) {
      let run: Vec2[] = [];
      const flush = () => { if (run.length > 1 && (run.length - 1) * MOTOR_RAIL_STEP_M >= MOTOR_RAIL_MIN_M) out.push(run); run = []; };
      for (let i = 1; i < w.points.length; i++) {
        const a = w.points[i - 1], b = w.points[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (l < 1e-3) continue;
        const nx = -(b[1] - a[1]) / l * side * (w.half + MOTOR_RAIL_OUT_M), ny = (b[0] - a[0]) / l * side * (w.half + MOTOR_RAIL_OUT_M);
        const n = Math.max(1, Math.ceil(l / MOTOR_RAIL_STEP_M));
        for (let k = i === 1 ? 0 : 1; k <= n; k++) {
          const p: Vec2 = [a[0] + (b[0] - a[0]) * k / n + nx, a[1] + (b[1] - a[1]) * k / n + ny];
          if (blocked(p, w.id) || onCarriage?.(p[0], p[1])) flush(); else run.push(p);
        }
      }
      flush();
    }
  }
  return out;
}

/** A steel guardrail along a polyline: posts every 4 m, a 0.3 m rail 0.45-0.75 m up. */
export function drawMotorRail(m: MeshArrays, line: readonly Vec2[], height: HeightFn): number {
  const steel: RGB = [0.66, 0.68, 0.69], post: RGB = [0.5, 0.52, 0.53];
  let len = 0, next = 0;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 1e-3) continue;
    const za = height(a[0], a[1]), zb = height(b[0], b[1]);
    for (; next <= len + l; next += 4) { const t = (next - len) / l, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; const z = za + (zb - za) * t; beam(m, [x, y, z - 0.05], [x, y, z + 0.7], 0.1, 0.1, post); }
    beam(m, [a[0], a[1], za + 0.6], [b[0], b[1], zb + 0.6], 0.06, 0.3, steel);
    len += l;
  }
  return len;
}
