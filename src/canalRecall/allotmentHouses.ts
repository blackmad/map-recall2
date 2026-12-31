/** Allotment huts: low flat-roofed boxes on mapped footprints, in the muted colours of garden sheds.
 * User 2026-10-13 (Sloterdijkermeer, Nut & Genoegen): hundreds of huts read as small houses with pitched roofs.
 * They are sheds: a box, a flat tarred lid, no windows, no trim, no door. The tile height is a display prior
 * (these huts are OSM-only, tier 4: no BAG pand, so no 3DBAG height exists), 2.2-2.5 m to the roof deck.
 * Geometry lives in the walls chunk at both LODs.
 *
 * Cabins in a holiday park (gardenSheds.ts HOLIDAY_PARKS) share the builder, with their own measured eaves and ridge, a
 * pitched roof where 3DBAG measured one, a door and windows (2026-12-25). Which wall has the door is not measured: an end.
 */
import earcut from 'earcut';
import { allotmentGardenTriangles } from './allotmentGardens.js';
import { ExtraSink, hash01, type FlatTri, type V3, type WallFrame } from './facadeExtraCore.js';
import { fitRect } from './roofMesh.js';
import { SHED_WALL_HEXES, holidayPark } from './gardenSheds.js';
import type { Chunk } from './threeBuildingMesh.js';

type Feature = { properties: Record<string, unknown>; geometry: unknown };
type Point = [number, number];
export const isAllotmentHouse = (f: Feature): boolean => {
  if (f.properties.allotmentHouse !== 'garden-house-v1') return false;
  const g = f.geometry as { type?: string; coordinates?: number[][][][] | number[][][] };
  const polygons = g?.type === 'Polygon' ? [g.coordinates as number[][][]] : g?.type === 'MultiPolygon' ? g.coordinates as number[][][][] : [];
  return !!polygons?.length && polygons.every(p => p.length === 1 && p[0].length >= 4);
};
/** The shed palette (gardenSheds.ts), so a hut and a back-garden shed read as the same kind of thing. */
export const HUT_WALLS = SHED_WALL_HEXES;
export const HUT_ROOFS = ['#4d4f4f', '#52504c', '#4a4d50'];
/** A flat deck at this height: eaves 2.25-2.5 m. */
export const HUT_MIN_HEIGHT_M = 2.25, HUT_MAX_HEIGHT_M = 2.5;
/** Holiday cabins: stained and painted boards, grey felt roofs, and red tiles in a `tiled` park. */
export const CABIN_WALLS = ['#46564b', '#6b6f6b', '#ddd8ca', '#7d664c', '#94988c', '#544b45'], CABIN_ROOFS = ['#4a4d50', '#56524d', '#3f4244'], CABIN_TILES = '#93543d';
export const CABIN_TRIM = '#f0ece0', CABIN_GLASS = '#3b4a54', CABIN_DOORS = ['#2f4a3c', '#33485e', '#7a3b30', '#e6e1d4'];
/** 3DBAG's roof height is the 70th percentile of the roof: a gable's ridge lies this much further up from the eaves. */
const RIDGE_FROM_P70 = 1 / 0.7;
/** A cabin's eaves and ridge; equal for a flat roof. */
export function cabinHeights(p: Record<string, unknown>): { eaves: number; ridge: number } {
  const height = Number(p.height);
  if (Number(p.roof) !== 3 && p.roofShape !== 'gabled') return { eaves: height, ridge: height };
  const eaves = Math.min(height - .2, Math.max(1.9, Number(p.eaves) || height - .6));
  return { eaves, ridge: Math.min(eaves + 2, Number(p.ridge) > eaves ? Number(p.ridge) : eaves + (height - eaves) * RIDGE_FROM_P70) };
}
const rgb = (hex: string): number[] => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

/** Clip one triangulated footprint face at the ridge: each half has a planar roof. */
function half(points: Point[], value: (p: Point) => number): Point[] {
  const out: Point[] = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length], da = value(a), db = value(b);
    if (da >= -1e-8) out.push(a);
    if ((da > 0 && db < 0) || (da < 0 && db > 0)) {
      const t = da / (da - db); out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
    }
  }
  return out;
}

export function allotmentHouseTriangles(feature: Feature, origin: { lng: number; lat: number }, coarse = false, counts?: { walls: number; quads: number }): FlatTri[] {
  const shape = feature.geometry as { type: string; coordinates: number[][][][] };
  if (shape?.type === 'MultiPolygon') return shape.coordinates.flatMap(coordinates => allotmentHouseTriangles({ ...feature, geometry: { type: 'Polygon', coordinates } }, origin, coarse, counts));
  const g = feature.geometry as { type: string; coordinates: number[][][] };
  if (g?.type !== 'Polygon' || g.coordinates.length !== 1) return [];
  const kx = 111320 * Math.cos(origin.lat * Math.PI / 180);
  let ring: Point[] = g.coordinates[0].map(([lng, lat]) => [(lng - origin.lng) * kx, (lat - origin.lat) * 110540]);
  if (ring.length > 1 && Math.hypot(ring[0][0] - ring.at(-1)![0], ring[0][1] - ring.at(-1)![1]) < .001) ring.pop();
  const area = ring.reduce((s, a, i) => { const b = ring[(i + 1) % ring.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
  if (area < 0) ring = ring.reverse();
  const rect = fitRect(ring, 80);
  if (!rect || rect.wid < 1 || rect.len < 1) return [];
  const id = String(feature.properties.id), seed = hash01(id);
  const park = holidayPark(feature), pick = (list: readonly string[], salt: string) => list[Math.floor(hash01(`${id}:${salt}`) * list.length)];
  const { eaves, ridge } = park ? cabinHeights(feature.properties) : { eaves: HUT_MIN_HEIGHT_M + seed * (HUT_MAX_HEIGHT_M - HUT_MIN_HEIGHT_M), ridge: 0 };
  const wall = park ? pick(CABIN_WALLS, 'wall') : HUT_WALLS[Math.floor(seed * HUT_WALLS.length)];
  const roof = park ? park.tiled && hash01(`${id}:tiles`) < .4 ? CABIN_TILES : pick(CABIN_ROOFS, 'roof-tone') : pick(HUT_ROOFS, 'roof-tone');
  // A hut is always a flat deck: the tile's `roofShape: gabled` is the old prior and is not drawn.
  const flat = !park || ridge - eaves < .05;
  const v = ([x, y]: Point) => -(x - rect.cx) * rect.uy + (y - rect.cy) * rect.ux;
  const roofZ = (p: Point) => flat ? eaves : eaves + (ridge - eaves) * Math.max(0, 1 - Math.abs(v(p)) / (rect.wid / 2));
  const sink = new ExtraSink(10000);
  const face = (p: V3[], hex: string, n: V3) => {
    for (let i = 1; i + 1 < p.length; i++) {
      const q = [p[0], p[i], p[i + 1]], a = q[1].map((x, k) => x - q[0][k]), b = q[2].map((x, k) => x - q[0][k]);
      const c: V3 = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      const length = Math.hypot(...c); if (length < 1e-7) continue;
      const flip = c.reduce((s, x, k) => s + x * n[k], 0) < 0;
      sink.tris.push({ p: flip ? [q[0], q[2], q[1]] : q, hex, n: c.map(x => x / length * (flip ? -1 : 1)) as V3 });
    }
  };
  const edges: WallFrame[] = ring.map((a, i) => {
    const b = ring[(i + 1) % ring.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return { x0: a[0], y0: a[1], ux: (b[0] - a[0]) / len, uy: (b[1] - a[1]) / len, nx: (b[1] - a[1]) / len, ny: -(b[0] - a[0]) / len, len };
  });
  const panel = (f: WallFrame, a0: number, a1: number, z0: number, z1: number, colour: string, out: number) => {
    if (sink.wallQuad(f, [[a0, z0], [a1, z0], [a1, z1], [a0, z1]], out, colour) && counts) counts.quads++;
  };
  for (const [i, f] of edges.entries()) {
    if (f.len < .01) continue;
    if (counts) { counts.walls++; counts.quads++; }
    const a = ring[i], b = ring[(i + 1) % ring.length];
    face([[...a, 0], [...b, 0], [...b, eaves], [...a, eaves]], wall, [f.nx, f.ny, 0]);
    // Close triangular ends against the same native roof height function.
    let top: Point[] = [a, b];
    if (!flat && v(a) * v(b) < 0) { const t = v(a) / (v(a) - v(b)); top = [a, [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])], b]; }
    for (let k = 0; k + 1 < top.length; k++) face([[...top[k], eaves], [...top[k + 1], eaves], [...top[k + 1], roofZ(top[k + 1])], [...top[k], roofZ(top[k])]], wall, [f.nx, f.ny, 0]);
  }
  if (park && !coarse) {
    const head = Math.min(2.05, eaves - .15), across = (f: WallFrame) => Math.abs(f.nx * rect.ux + f.ny * rect.uy) > .7;
    const ends = edges.filter(f => across(f) && f.len >= 2), doorEnd = ends[seed < .5 ? 0 : ends.length - 1];
    const pane = (f: WallFrame, at: number, wide: number, z0: number, colour: string) => {
      panel(f, at - wide / 2 - .07, at + wide / 2 + .07, Math.max(0, z0 - .07), head + .07, CABIN_TRIM, .02);
      panel(f, at - wide / 2, at + wide / 2, z0, head, colour, .035);
    };
    for (const f of edges) {
      if (f.len < 1.6) continue;
      if (f === doorEnd) { pane(f, f.len * .3, .85, 0, pick(CABIN_DOORS, 'door')); pane(f, f.len * .7, Math.min(1.3, f.len * .28), .9, CABIN_GLASS); }
      else if (across(f)) pane(f, f.len / 2, Math.min(1.8, f.len * .5), .9, CABIN_GLASS);
      else for (let k = 0, n = Math.max(1, Math.floor(f.len / 2.6)); k < n; k++) pane(f, f.len * (k + .5) / n, .95, 1, CABIN_GLASS);
      if (flat || !across(f)) panel(f, 0, f.len, eaves - .13, eaves, CABIN_TRIM, .04);
    }
  }
  const indices = earcut(ring.flat());
  for (let i = 0; i < indices.length; i += 3) {
    const triangle = indices.slice(i, i + 3).map(k => ring[k]);
    const parts = flat ? [triangle] : [half(triangle, v), half(triangle, p => -v(p))];
    for (const part of parts) if (part.length >= 3) face(part.map(p => [...p, roofZ(p)] as V3), roof, [0, 0, 1]);
  }
  return sink.tris;
}

/** Append the bounded flat-colour meshes to the existing renderer's chunk format. */
export function appendAllotmentHouses(chunk: Chunk, features: readonly Feature[], origin: { lng: number; lat: number }, flatLayer: number, coarse: boolean): Chunk {
  const positions = Array.from(chunk.positions), uvs = Array.from(chunk.uvs), layers = Array.from(chunk.layers), tints = Array.from(chunk.tints), accents = Array.from(chunk.accents), indices = Array.from(chunk.indices), ranges = [...chunk.ranges];
  let added = 0;
  const counts = { walls: 0, quads: 0 };
  for (const f of features) {
    const tris = allotmentHouseTriangles(f, origin, coarse, counts); if (!tris.length) continue;
    const start = positions.length / 3;
    const append = (tri: FlatTri) => {
      const colour = rgb(tri.hex), shade = .78 + Math.max(0, tri.n[2]) * .2 + tri.n[0] * .05 - tri.n[1] * .04;
      for (const p of tri.p) {
        indices.push(positions.length / 3); positions.push(...p); uvs.push(0, 0); layers.push(flatLayer);
        tints.push(...colour, Math.round(Math.min(1, shade) * 255)); accents.push(255, 255, 255, 255);
      }
    };
    for (const tri of tris) append(tri);
    ranges.push({ id: String(f.properties.id), start, count: positions.length / 3 - start }); added++;
    // Separate render ownership swaps gardens with their near/coarse meshes.
    // No source feature has this internal id, so garden hits never pick a house.
    const gardenStart = positions.length / 3;
    for (const tri of allotmentGardenTriangles(String(f.properties.id), origin, coarse)) append(tri);
    if (positions.length / 3 > gardenStart) ranges.push({ id: `allotment-garden:${String(f.properties.id)}`, start: gardenStart, count: positions.length / 3 - gardenStart });
  }
  return { ...chunk, positions: new Float32Array(positions), uvs: new Float32Array(uvs), layers: new Uint8Array(layers), tints: new Uint8Array(tints), accents: new Uint8Array(accents), indices: new Uint32Array(indices), ranges, vertexCount: positions.length / 3, buildingCount: chunk.buildingCount + added, wallCount: chunk.wallCount + counts.walls, quadCount: chunk.quadCount + counts.quads };
}
