// The far ring of the own ground (pure, DOM-free; built in the ground
// worker): beyond the resident cells (the 2,000 m aerial cap, residency.ts)
// the ground used to end in an edge against the recoloured basemap, seen from
// the air over Nieuw-West and Noord (lane belt audit 2026-10-14). A far block
// is 2 km square (2 × 2 streamed cells) and draws, in one vertex-coloured mesh
// per 1 km sub-cell (so the game hides a sub-cell the resident ring covers):
//
//   land     the relief on a FAR_GRID_M grid
//   water    the elevation-v1 water polygons, simplified
//   green    OSM parks, grass and woods, simplified
//   streets  carriageways and cycle paths as flat bands of their mapped width
//   rails    railway corridors (rail-v1) as a two-tone band, the ballast bed with a dark band at the gauge (lane R1-B
//            #224: from the air the tracks ended where the resident cells did, ~2 km out; `?farRail=0` drops them)
//
// Everything lies FAR_LIFT over the relief (water, green and streets a few
// decimetres up, so a coarse grid never pokes through): from 2 km away
// decimetres do not show and nothing z-fights. Budget FAR_BLOCK_BUDGET
// triangles per block; streets are dropped by class until it fits.

import earcut from 'earcut';
import { emptyMesh, ribbon, vertex, type MeshArrays } from './drape.js';
import { prepareWays, roadExtent, type LocalWay } from './streets.js';
import { packMesh, type PackedMesh } from './groundCell.js';
import type { OsmGroundExtract } from './osmGround.js';
import type { WaterGeometry } from './water.js';
import { addStandInLand, dryNodes, STAND_IN_QUAY } from './standInLand.js';
import type { HeightFn, Vec2 } from './surface.js';
import type { Rect } from './groundStore.js';
import { CANAL_WATER } from './canalSurfaces.js';
import { litTone } from './groundLight.js';
import type { LightLook } from '../rendererShared/livelyLight.js';
import { groundPalette, roadLookTones, type GroundPalette, type RoadLookId } from './groundLook.js';
import { RAIL_SECTION, RAIL_STRIPE, RAIL_TONES, type RailWay } from './railTracks.js';

function rgbOf(c: readonly number[]): [number, number, number] { return [c[0] / 255, c[1] / 255, c[2] / 255]; }

/** Far blocks are this many streamed cells on a side. */
export const FAR_BLOCK_CELLS = 2;
/** Land grid step, metres. */
export const FAR_GRID_M = 50;
/** Triangle budget per 2 km block. */
export const FAR_BLOCK_BUDGET = 20000;
/** Lift over the relief per layer, metres. */
export const FAR_LIFT = { land: 0, green: 0.3, water: 0.4, street: 0.5, cycle: 0.55, rail: 0.6, railTrack: 0.62 } as const;
/** The far rail band: the bed toe to toe and the dark band over both rails (metres), in the near ring's tones (railTracks.ts). */
export const FAR_RAIL = { bedM: 2 * RAIL_SECTION.toeHalf, trackM: RAIL_SECTION.gauge + 2 * RAIL_STRIPE.half, bed: rgbOf(RAIL_TONES.ballast), track: rgbOf(RAIL_STRIPE.tone) } as const;
/** Douglas–Peucker tolerance for outlines and centrelines, metres. */
export const FAR_SIMPLIFY_M = 3;

type RGB = [number, number, number];
const rgb = (c: readonly number[]): RGB => [c[0] / 255, c[1] / 255, c[2] / 255];
const hex = (h: string): RGB => { const v = parseInt(h.slice(1), 16); return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255]; };
/**
 * The near ring's flat tones (its textures' base colours) for a ground palette (groundLook.ts) and road look. Under a
 * road look the near ring draws its look tones and bare land as the pavement (gameGround makeMaterials), so the far
 * ring does too; round 1's palette (null) left a lighter asphalt past the resident cells (user at the RAI, 2026-10-31).
 * The pale and coloured layers take the page's `light` out again, as near by (groundLight.ts litTone).
 */
export function farColours({ street, tones: G }: GroundPalette, look: RoadLookId | null = 'B', light: LightLook = 'today') {
  const t = roadLookTones(street, look), lit = (c: readonly number[]) => rgb(litTone(c, `?light=${light}`));
  // Water past the resident cells keeps the near water's tone from above (canalSurfaces.ts), or it would end in a blue edge.
  return {
    land: lit(look ? t.pavement : G.land.base), water: hex(G === groundPalette('default').tones ? CANAL_WATER.above : G.water), park: lit(G.park), wood: lit(G.wood),
    asphalt: rgb(t.asphalt), klinker: rgb(t.klinker), cycle: lit(street.cycle.base),
  } as const;
}
export type FarColours = ReturnType<typeof farColours>;
/** Today's palette. */
export const FAR_COLOURS: FarColours = farColours(groundPalette('default'));

/** Street classes in the order they are dropped when a block is over budget (last dropped first). */
const STREET_TIERS: readonly (readonly string[])[] = [
  ['motorway', 'trunk', 'primary', 'secondary', 'motorway_link', 'trunk_link', 'primary_link', 'secondary_link'],
  ['tertiary', 'tertiary_link', 'busway'],
  ['cycleway'],
  ['residential', 'unclassified', 'living_street', 'pedestrian'],
];

export interface FarSubCell { key: string; rect: Rect; water: WaterGeometry | null; osm: OsmGroundExtract | null; /** rail-v1 ways through the cell (absent: no far rails, `?farRail=0`). */ rails?: readonly RailWay[]; /** Lawns and shrubs of the park survey, outer rings: a stand-in's only (groundStore.ts standInInput). */ greens?: readonly { ring: readonly Vec2[]; wood: boolean }[] }
export interface FarBlockInput { key: string; rect: Rect; cells: readonly FarSubCell[]; ground: HeightFn | null; project: (lngLat: [number, number]) => Vec2; /** false (`?farRailDrape=0`): rail bands sampled at their vertices only, as R1-B built them (#232). */ railDrape?: boolean }

/** Far rail bands take a vertex this often, metres (half the land grid), lane R3-C #232. */
export const FAR_RAIL_STEP_M = FAR_GRID_M / 2;

/**
 * The far land's surface at (x, y) as its mesh draws it: the relief at the FAR_GRID_M nodes of the sub-cell `rect`,
 * linear over the two triangles (a, b, e) and (a, e, d) of each grid square (buildFarBlock's land).
 */
export function farLandAt(height: HeightFn, rect: Rect, x: number, y: number): number {
  const [x0, y0, x1, y1] = rect, g = FAR_GRID_M;
  const k = Math.max(0, Math.min(Math.floor((x - x0) / g), Math.ceil((x1 - x0) / g) - 1)), j = Math.max(0, Math.min(Math.floor((y - y0) / g), Math.ceil((y1 - y0) / g) - 1));
  const ax = x0 + k * g, ay = y0 + j * g, bx = Math.min(x1, ax + g), by = Math.min(y1, ay + g);
  const u = Math.max(0, Math.min(1, (x - ax) / (bx - ax || 1))), v = Math.max(0, Math.min(1, (y - ay) / (by - ay || 1)));
  const ha = height(ax, ay) + FAR_LIFT.land, hb = height(bx, ay) + FAR_LIFT.land, he = height(bx, by) + FAR_LIFT.land, hd = height(ax, by) + FAR_LIFT.land;
  return u >= v ? ha + (hb - ha) * u + (he - hb) * v : ha + (hd - ha) * v + (he - hd) * u;
}
export interface BuiltFar {
  key: string;
  rect: Rect;
  /** One mesh per sub-cell (vertex colours), so the game can hide the ones the resident ring draws. */
  parts: { key: string; mesh: PackedMesh }[];
  stats: { triangles: number; bytes: number; buildMs: number; tiers: number; byLayer: Record<string, number> };
}

/** Far block key of a streamed cell key. */
export function farBlockOf(cellKey: string): string {
  const [cx, cy] = cellKey.split('_').map(Number);
  return `${Math.floor(cx / FAR_BLOCK_CELLS)}_${Math.floor(cy / FAR_BLOCK_CELLS)}`;
}
/** The streamed cell keys of a far block. */
export function farBlockCells(blockKey: string): string[] {
  const [bx, by] = blockKey.split('_').map(Number), out: string[] = [];
  for (let dy = 0; dy < FAR_BLOCK_CELLS; dy++) for (let dx = 0; dx < FAR_BLOCK_CELLS; dx++) out.push(`${bx * FAR_BLOCK_CELLS + dx}_${by * FAR_BLOCK_CELLS + dy}`);
  return out;
}

/** Douglas–Peucker on an open polyline. */
export function simplify(pts: readonly Vec2[], tol: number): Vec2[] {
  if (pts.length < 3) return [...pts];
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack: [number, number][] = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const [ax, ay] = pts[a], [bx, by] = pts[b], dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1e-9;
    let worst = -1, at = -1;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((pts[i][0] - ax) * dy - (pts[i][1] - ay) * dx) / l; if (d > worst) { worst = d; at = i; } }
    if (worst > tol) { keep[at] = 1; stack.push([a, at], [at, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

/** The point halfway along a polyline. */
function midpoint(pts: readonly Vec2[]): Vec2 {
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  let left = total / 2;
  for (let i = 1; i < pts.length; i++) {
    const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (l >= left && l > 0) { const t = left / l; return [pts[i - 1][0] + t * (pts[i][0] - pts[i - 1][0]), pts[i - 1][1] + t * (pts[i][1] - pts[i - 1][1])]; }
    left -= l;
  }
  return pts[pts.length >> 1];
}

const inRect = (r: Rect, x: number, y: number) => x >= r[0] && x < r[2] && y >= r[1] && y < r[3];

/** Polygons (outer + holes) flat, earcut, vertices at height + lift. */
function polygon(m: MeshArrays, rings: readonly (readonly Vec2[])[], height: HeightFn, lift: number, colour: RGB): void {
  const coords: number[] = [], holes: number[] = [];
  const simple = rings.map(r => simplify(r, FAR_SIMPLIFY_M));
  if (!simple.length || simple[0].length < 3) return;
  simple.forEach((s, i) => {
    if (s.length < 3) return;
    if (i) holes.push(coords.length / 2);
    for (const p of s) coords.push(p[0], p[1]);
  });
  const tris = earcut(coords, holes);
  const base = m.positions.length / 3;
  for (let i = 0; i < coords.length; i += 2) vertex(m, coords[i], coords[i + 1], height(coords[i], coords[i + 1]) + lift, colour);
  for (let t = 0; t < tris.length; t += 3) {
    const a = tris[t], b = tris[t + 1], c = tris[t + 2];
    const ccw = (coords[b * 2] - coords[a * 2]) * (coords[c * 2 + 1] - coords[a * 2 + 1]) - (coords[b * 2 + 1] - coords[a * 2 + 1]) * (coords[c * 2] - coords[a * 2]) > 0;
    m.indices.push(base + a, base + (ccw ? b : c), base + (ccw ? c : b));
  }
}

/** Build one far block (all four sub-cells), within FAR_BLOCK_BUDGET. */
/**
 * Options for a far build used as a near stand-in (roadsFirst.ts, lane roads-first 2026-11-30). Absent: the far ring
 * exactly as before. `budget`: triangles before street tiers are dropped (Infinity keeps every street); `skipBridges`:
 * no bridge ways (a flat band at the relief would disagree with the deck the full cell draws: the stand-in leaves the
 * gap); `drapeStreets`: street bands take a vertex every FAR_RAIL_STEP_M, never under the land mesh (as the rails),
 * since a stand-in is seen from the saddle, not from 2 km, and bridge ways ride at least the lower of their ends so
 * they span canals at bank height instead of dipping into water; `streetsOnly`: no land grid, green or water (the 50 m land
 * grid stands above a canal's water polygon where its banks are higher: a stand-in drew ~60 m of land over the
 * Singelgracht; the overview layer under it already has the water); `includeService`: include `highway=service` ways
 * when all tiers are kept.
 */
export interface FarBuildOptions { budget?: number; skipBridges?: boolean; drapeStreets?: boolean; streetsOnly?: boolean; includeService?: boolean; /** Land, green, water and quay walls cut on the shoreline (standInLand.ts), under `streetsOnly`; the water's level where the cell gives none. */ shoreLand?: { waterZ: number } }

export function buildFarBlock(input: FarBlockInput, FAR: FarColours = FAR_COLOURS, options: FarBuildOptions = {}): BuiltFar {
  const t0 = Date.now();
  const budget = options.budget ?? FAR_BLOCK_BUDGET;
  const height: HeightFn = input.ground ?? (() => 0);
  // Ways of the whole block once (a way lives in the cell of its midpoint), drawn by the sub-cell holding it.
  const seen = new Set<number>(), ways: LocalWay[] = [];
  for (const c of input.cells) for (const w of c.osm ? prepareWays(c.osm.ways, input.project) : []) if (!seen.has(w.id)) { seen.add(w.id); ways.push(w); }
  // The sub-cell holding a point, else the nearest one (a way's midpoint may sit on the block's far edge).
  const subOf = (p: Vec2) => {
    const i = input.cells.findIndex(c => inRect(c.rect, p[0], p[1]));
    if (i >= 0) return i;
    const d = input.cells.map(({ rect: r }) => Math.hypot(Math.max(r[0] - p[0], 0, p[0] - r[2]), Math.max(r[1] - p[1], 0, p[1] - r[3])));
    const best = d.indexOf(Math.min(...d));
    return d[best] <= FAR_GRID_M ? best : -1;
  };
  // The land the streets and rails keep above: with `shoreLand` its nodes in the water take the height of the bank.
  const landHeight: HeightFn = options.shoreLand ? dryNodes(height, input.cells.flatMap(c => c.water?.polygons ?? [])) : height;
  for (let tiers = STREET_TIERS.length; tiers >= 0; tiers--) {
    const wanted = new Set(STREET_TIERS.slice(0, tiers).flat());
    if (options.includeService && tiers === STREET_TIERS.length) wanted.add('service');
    const meshes = input.cells.map(() => emptyMesh(true));
    const byLayer: Record<string, number> = { land: 0, water: 0, green: 0, street: 0 };
    const count = (k: string, m: MeshArrays, before: number) => { byLayer[k] += (m.indices.length - before) / 3; };
    if (!options.streetsOnly) input.cells.forEach((c, i) => {
      const m = meshes[i], [x0, y0, x1, y1] = c.rect;
      let n = m.indices.length;
      // Land: the relief grid over the sub-cell.
      const nx = Math.ceil((x1 - x0) / FAR_GRID_M), ny = Math.ceil((y1 - y0) / FAR_GRID_M), base = m.positions.length / 3;
      for (let j = 0; j <= ny; j++) for (let k = 0; k <= nx; k++) { const x = Math.min(x1, x0 + k * FAR_GRID_M), y = Math.min(y1, y0 + j * FAR_GRID_M); vertex(m, x, y, height(x, y) + FAR_LIFT.land, FAR.land); }
      for (let j = 0; j < ny; j++) for (let k = 0; k < nx; k++) { const a = base + j * (nx + 1) + k, b = a + 1, d = a + nx + 1, e = d + 1; m.indices.push(a, b, e, a, e, d); }
      count('land', m, n); n = m.indices.length;
      // Green.
      for (const a of c.osm?.areas ?? []) {
        if (a.kind !== 'park' && a.kind !== 'grass' && a.kind !== 'wood') continue;
        for (const r of a.rings) polygon(m, [r.slice(0, -1).map(input.project)], height, FAR_LIFT.green, a.kind === 'wood' ? FAR.wood : FAR.park);
      }
      count('green', m, n); n = m.indices.length;
      // Water (elevation-v1 clips its polygons per cell already).
      for (const poly of c.water?.polygons ?? []) polygon(m, poly, height, FAR_LIFT.water, FAR.water);
      count('water', m, n);
    });
    if (options.shoreLand) input.cells.forEach((c, i) => {
      const green = (c.osm?.areas ?? []).filter(a => a.kind === 'park' || a.kind === 'grass' || a.kind === 'wood').flatMap(a => a.rings.map(ring => ({ ring: ring.map(input.project), wood: a.kind === 'wood' })));
      const n = addStandInLand(meshes[i], {
        rect: c.rect, water: c.water, green: [...green, ...(c.greens ?? [])], grid: FAR_GRID_M, simplify, waterZ: options.shoreLand!.waterZ,
        land: (x, y) => farLandAt(landHeight, c.rect, x, y),
        colours: { land: FAR.land, park: FAR.park, wood: FAR.wood, water: FAR.water, quay: STAND_IN_QUAY },
      });
      byLayer.land += n.land; byLayer.green += n.green; byLayer.water += n.water; byLayer.quay = n.quay;
    });
    // Rail corridors (rail-v1), by the sub-cell of their midpoint: a way is listed in every cell it passes, once here.
    const railSeen = new Set<string>();
    for (const c of input.cells) for (const w of c.rails ?? []) {
      const id = `${w.points[0].join(',')};${w.points[w.points.length - 1].join(',')};${w.points.length}`;
      if (railSeen.has(id)) continue;
      railSeen.add(id);
      const i = subOf(midpoint(w.points));
      if (i < 0) continue;
      const m = meshes[i], n = m.indices.length, pts = simplify(w.points, FAR_SIMPLIFY_M);
      // A bridge rides at least the lower of its ends (the water under it is not the deck).
      const ends = Math.min(height(...pts[0]), height(...pts[pts.length - 1]));
      // Draped (#232): a vertex every FAR_RAIL_STEP_M, never under the land mesh there. With vertices only at the
      // simplified bends, long chords cut under the 50 m land grid over embankments (10 % of the Zuidas block's track
      // under the land, 6 % by more than 0.5 m): the bands drew as broken dark stubs from the air.
      const drape = input.railDrape !== false;
      const landAt = (x: number, y: number) => { const c = input.cells.find(q => inRect(q.rect, x, y)) ?? input.cells[i]; return farLandAt(landHeight, c.rect, x, y); };
      const ground: HeightFn = drape ? (x, y) => Math.max(height(x, y), landAt(x, y)) : height;
      const h: HeightFn = w.bridge ? (x, y) => Math.max(ground(x, y), ends) : ground;
      const step = drape ? FAR_RAIL_STEP_M : 1e9;
      ribbon(m, pts, 0, FAR_RAIL.bedM, h, FAR_LIFT.rail, { step, colour: FAR_RAIL.bed });
      ribbon(m, pts, 0, FAR_RAIL.trackM, h, FAR_LIFT.railTrack, { step, colour: FAR_RAIL.track });
      byLayer.rail = (byLayer.rail ?? 0) + (m.indices.length - n) / 3;
    }
    // Streets, by the sub-cell of their midpoint.
    for (const w of ways) {
      const hw = w.tags.highway ?? '';
      if (!wanted.has(hw) || w.tags.tunnel === 'yes' || w.tags.area === 'yes') continue;
      if (options.skipBridges && w.tags.bridge && w.tags.bridge !== 'no') continue;
      const cycle = hw === 'cycleway', ext = roadExtent(w.section);
      const width = cycle ? Math.max(1.5, w.section.halfWidth * 2) : ext.left + ext.right;
      if (width <= 0) continue;
      const i = subOf(midpoint(w.points));
      if (i < 0) continue;
      const m = meshes[i], n = m.indices.length;
      const own = w.section.bands[0]?.surface, colour = cycle || own === 'cycle' ? FAR.cycle : own === 'klinker' ? FAR.klinker : FAR.asphalt;
      const pts = simplify(w.points, FAR_SIMPLIFY_M);
      if (options.drapeStreets) {
        const landAt = (x: number, y: number) => { const c = input.cells.find(q => inRect(q.rect, x, y)) ?? input.cells[i]; return farLandAt(landHeight, c.rect, x, y); };
        const ground: HeightFn = (x, y) => Math.max(height(x, y), landAt(x, y));
        const ends = w.tags.bridge && w.tags.bridge !== 'no' ? Math.min(height(...pts[0]), height(...pts[pts.length - 1])) : -Infinity;
        const h: HeightFn = ends > -Infinity ? (x, y) => Math.max(ground(x, y), ends) : ground;
        ribbon(m, pts, cycle ? 0 : (ext.left - ext.right) / 2, width, h, cycle ? FAR_LIFT.cycle : FAR_LIFT.street, { step: FAR_RAIL_STEP_M, colour });
      } else ribbon(m, pts, cycle ? 0 : (ext.left - ext.right) / 2, width, height, cycle ? FAR_LIFT.cycle : FAR_LIFT.street, { step: 1e9, colour });
      count('street', m, n);
    }
    const triangles = meshes.reduce((t, m) => t + m.indices.length / 3, 0);
    if (triangles > budget && tiers > 0) continue;
    const parts = input.cells.map((c, i) => ({ key: c.key, mesh: packMesh(meshes[i]) })).filter(p => p.mesh.indices.length);
    const bytes = parts.reduce((b, p) => b + p.mesh.positions.byteLength + p.mesh.normals.byteLength + p.mesh.uvs.byteLength + p.mesh.indices.byteLength + (p.mesh.colors?.byteLength ?? 0), 0);
    return { key: input.key, rect: input.rect, parts, stats: { triangles, bytes, buildMs: Date.now() - t0, tiers, byLayer } };
  }
  throw new Error('unreachable');
}

/** Transfer list for postMessage. */
export function farTransferables(b: BuiltFar): ArrayBuffer[] {
  return b.parts.flatMap(p => [p.mesh.positions.buffer, p.mesh.normals.buffer, p.mesh.uvs.buffer, p.mesh.indices.buffer, ...(p.mesh.colors ? [p.mesh.colors.buffer] : [])] as ArrayBuffer[]);
}

// ------------------------------------------------------------------ residency (pure)

/** The far ring reaches at most this far from the rider, metres (the aerial view's horizon over the city). */
export const FAR_MAX_M = 7000;
/** Far radius steps, metres (whole steps, so a zoom ease does not re-plan on every frame). */
export const FAR_STEP_M = 1000;
/** Far blocks farther than the far radius by this much are dropped (hysteresis). */
export const FAR_KEEP_M = 2000;

/**
 * How far the screen's top edge reaches over flat ground, metres, for the far ring (lane R2-B, #229).
 * worldStreamer.viewReachM caps the top ray at 86°: right for the resident ring, whose cells cost
 * build time, but from a pitched view that shows the horizon (pitch + half the field of view ≥ 86°, i.e. pitch ≥
 * ~67.6°) it pegs the reach at tan 86° ≈ 14× the eye height, ~1.25 km at the aerial pan's S1 pose (zoom 17.6, pitch
 * 68–72), under the 1,400 m resident radius: the far ring stayed off (round 1 saw `far.radiusM` 0 in every frame)
 * while the screen showed empty ground to the horizon. Here the ray may run to FAR_HORIZON_DEG (89.5°: 115× the eye
 * height), so such a view asks for the whole far ring; a view whose top edge is under 86° gets viewReachM's value.
 */
export { FAR_HORIZON_DEG, farReachM } from '../rendererShared/aerialView.js';
import { AERIAL_EYE_MIN_M, eyeHeightM, farReachM as reachOf } from '../rendererShared/aerialView.js';
/**
 * The far ring's reach for a view: farReachM from the air, viewReachM's `reach` otherwise. The horizon reach needs an
 * eye above AERIAL_EYE_MIN_M: the cockpit view (pitch 84, eye ~13 m) also shows the horizon, and must not fetch the
 * far city on a ride (world-v1-bytes.spec, the ride case).
 */
export function horizonReachM(reach: number, zoom: number, pitchDeg: number, latDeg: number): number {
  return eyeHeightM(zoom, pitchDeg, latDeg) >= AERIAL_EYE_MIN_M ? Math.max(reach, reachOf(zoom, pitchDeg, latDeg)) : reach;
}

/** Far radius for a view reaching `reachM`, with the resident ring at `residentM`: 0 while the resident ring reaches it. */
export function farRadiusM(reachM: number, residentM: number): number {
  if (reachM <= residentM) return 0;
  return Math.min(FAR_MAX_M, Math.ceil(reachM / FAR_STEP_M) * FAR_STEP_M);
}

/** A far block's rectangle from its streamed cells' rectangles. */
export function farBlockRect(blockKey: string, cellRect: (key: string) => Rect): Rect {
  const rs = farBlockCells(blockKey).map(cellRect);
  return [Math.min(...rs.map(r => r[0])), Math.min(...rs.map(r => r[1])), Math.max(...rs.map(r => r[2])), Math.max(...rs.map(r => r[3]))];
}

/** Far blocks within `radiusM` of `centre` (to their nearest edge), nearest first. */
export function farBlocksWithin(centre: Vec2, centreCell: string, radiusM: number, cellSizeM: number, cellRect: (key: string) => Rect): { key: string; d: number }[] {
  if (radiusM <= 0) return [];
  const [bx, by] = farBlockOf(centreCell).split('_').map(Number), span = Math.ceil(radiusM / (cellSizeM * FAR_BLOCK_CELLS)) + 1, out: { key: string; d: number }[] = [];
  for (let dy = -span; dy <= span; dy++) for (let dx = -span; dx <= span; dx++) {
    const key = `${bx + dx}_${by + dy}`, r = farBlockRect(key, cellRect);
    const d = Math.hypot(Math.max(r[0] - centre[0], 0, centre[0] - r[2]), Math.max(r[1] - centre[1], 0, centre[1] - r[3]));
    if (d <= radiusM) out.push({ key, d });
  }
  return out.sort((a, b) => a.d - b.d);
}
