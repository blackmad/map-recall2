/**
 * The ground round each view, built in Node from any checkout of this repository, with what the city survey says beside it.
 * `root` may be an older checkout (a sparse one with src/ and the ground extracts is enough): its own builder and extracts
 * make its cells, and this checkout's survey comparison reads them. Used by measure.ts.
 */
import fs from 'node:fs';
import path from 'node:path';
import v8 from 'node:v8';
import { gunzipSync, gzipSync } from 'node:zlib';
import type { BuiltCell, CellInput, GroundLayer, GroundMask } from '../../src/canalRecall/ownGround/groundCell.js';
import { STEPS_HALF_M, drawnRaster, judge, nearLines, rasterOf, surveyRaster, type Raster } from '../../src/canalRecall/ownGround/groundSurvey.js';

export const DATA = 'public/data/extracts/amsterdam';
export type Vec2 = [number, number];
/** Ground is kept this far round a view, metres. */
export const REACH_M = 160;
/** The survey round one view is finer than the city count's (0.5 m): a sliver of 20 cm is what a rider sees. */
export const FINE_M = 0.15, FINE_HALF_M = 60;

export interface Place { name: string; x: number; y: number; heading: number }
/** One cell's part of what a view can see. */
export interface Piece { key: string; layers: { layer: GroundLayer; positions: Float32Array; indices: Uint32Array }[]; mask: GroundMask | null; raster: Raster; deckless: Uint8Array; stairs: Uint8Array }
export interface Around { floorZ: number; r: Raster; cls: Uint8Array; stack: Uint8Array; other: Uint8Array; soft: Uint8Array }

/** The triangles that touch the square round a point, with only their own corners. */
export function near(positions: ArrayLike<number>, indices: ArrayLike<number>, x: number, y: number, reach: number): { positions: Float32Array; indices: Uint32Array } | null {
  const at = new Map<number, number>(), p: number[] = [], out: number[] = [], P = positions;
  for (let t = 0; t < indices.length; t += 3) {
    const a = indices[t] * 3, b = indices[t + 1] * 3, c = indices[t + 2] * 3;
    if (Math.min(P[a], P[b], P[c]) > x + reach || Math.max(P[a], P[b], P[c]) < x - reach || Math.min(P[a + 1], P[b + 1], P[c + 1]) > y + reach || Math.max(P[a + 1], P[b + 1], P[c + 1]) < y - reach) continue;
    for (const v of [a, b, c]) { let n = at.get(v); if (n === undefined) { n = p.length / 3; at.set(v, n); p.push(P[v], P[v + 1], P[v + 2]); } out.push(n); }
  }
  return out.length ? { positions: Float32Array.from(p), indices: Uint32Array.from(out) } : null;
}
/** The part of a raster of bytes (`ch` per sample) round a point. */
function crop<T extends { x0: number; y0: number; res: number }>(g: T, w: number, h: number, ch: number, x: number, y: number, reach: number): { i0: number; j0: number; w: number; h: number; take: (from: Uint8Array) => Uint8Array } {
  const i0 = Math.max(0, Math.floor((x - reach - g.x0) / g.res)), j0 = Math.max(0, Math.floor((y - reach - g.y0) / g.res)), i1 = Math.min(w, Math.ceil((x + reach - g.x0) / g.res)), j1 = Math.min(h, Math.ceil((y + reach - g.y0) / g.res)), cw = Math.max(0, i1 - i0), chh = Math.max(0, j1 - j0);
  return { i0, j0, w: cw, h: chh, take: from => { const out = new Uint8Array(cw * chh * ch); for (let j = 0; j < chh; j++) out.set(from.subarray(((j0 + j) * w + i0) * ch, ((j0 + j) * w + i0 + cw) * ch), j * cw * ch); return out; } };
}

export interface Ground {
  toLocal: (lng: number, lat: number) => Vec2;
  cellAt: (x: number, y: number) => string;
  covers: (key: string) => boolean;
  /** The cells whose ground a view at this point can see, its own first. */
  cellsRound: (x: number, y: number) => string[];
  /** Builds one cell; for each view its piece of it, and for the views standing in it what the survey has round them. */
  build: (key: string, views: readonly Place[]) => Promise<{ pieces: Map<string, Piece>; around: Map<string, Around> }>;
}

export async function openGround(root: string): Promise<Ground> {
  const load = (f: string) => import(path.join(root, 'src/canalRecall/ownGround', f));
  const { GroundStore, toLocal } = await load('groundStore.ts'), { buildCell } = await load('groundCell.ts');
  const read = async (p: string) => { const b = fs.readFileSync(path.join(root, DATA, p)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
  // A store of its own for every cell, as the ground survey does: a cell must not depend on the ones built before it.
  const fresh = async () => { const s = new GroundStore(read, { parks: true, roads: true, rails: true, ...(process.env.GROUND_TRIALS ? { trials: JSON.parse(process.env.GROUND_TRIALS) as Record<string, boolean> } : {}) }); await s.init(); return s; };
  const base = await fresh();
  const cellsRound = (x: number, y: number): string[] => [...new Set([0, -1, 1].flatMap(a => [0, -1, 1].map(b => base.cellAt(x + a * REACH_M, y + b * REACH_M) as string)))].filter(k => base.covers(k));
  const build: Ground['build'] = async (key, views) => {
    const store = await fresh(), input = await store.cellInput(key, 0) as CellInput, built = buildCell(input) as BuiltCell, r = rasterOf(store.cellRect(key));
    const pieces = new Map<string, Piece>(), around = new Map<string, Around>();
    const ways = [input.osm, ...(input.osmAround ?? [])].flatMap(o => o?.ways ?? []).filter(w => w.tags.highway === 'steps').map(w => w.g.map(p => toLocal(p[0], p[1]) as Vec2)), stairs = nearLines(r, ways, STEPS_HALF_M);
    const { fault } = judge(r, surveyRaster(input, r), drawnRaster(built, r), (x, y) => store.surface.relief(x, y), stairs);
    for (const v of views) {
      const part = crop(r, r.w, r.h, 1, v.x, v.y, REACH_M), m = built.mask, cut = m && crop(m, m.width, m.height, 2, v.x, v.y, REACH_M);
      pieces.set(v.name, {
        key, layers: Object.entries(built.layers).flatMap(([layer, mesh]) => { const q = mesh?.indices.length ? near(mesh.positions, mesh.indices, v.x, v.y, REACH_M) : null; return q ? [{ layer: layer as GroundLayer, ...q }] : []; }),
        mask: m && cut ? { x0: m.x0 + cut.i0 * m.res, y0: m.y0 + cut.j0 * m.res, res: m.res, width: cut.w, height: cut.h, texels: cut.take(m.texels) } : null,
        raster: { x0: r.x0 + part.i0 * r.res, y0: r.y0 + part.j0 * r.res, res: r.res, w: part.w, h: part.h }, deckless: part.take(fault.deckless), stairs: part.take(stairs),
      });
      if (base.cellAt(v.x, v.y) !== key) continue;
      const fine: Raster = { x0: v.x - FINE_HALF_M, y0: v.y - FINE_HALF_M, res: FINE_M, w: Math.round(2 * FINE_HALF_M / FINE_M), h: Math.round(2 * FINE_HALF_M / FINE_M) }, b = v.heading * Math.PI / 180, s = surveyRaster(input, fine);
      around.set(v.name, { floorZ: store.surface.heightForHeading?.(v.x, v.y, [Math.sin(b), Math.cos(b)]) ?? store.surface.height(v.x, v.y), r: fine, cls: s.cls, stack: s.stack, other: s.other, soft: s.soft });
    }
    return { pieces, around };
  };
  return { toLocal, cellAt: (x, y) => base.cellAt(x, y), covers: k => base.covers(k), cellsRound, build };
}

/** The buildings round a point as plain boxes: what stands in the way of the view. One a view stands inside is left out. */
export function buildingsRound(root: string, lat: number, lng: number, x: number, y: number, groundZ: number, toLocal: Ground['toLocal'], cache: Map<string, unknown[]>): { positions: Float32Array; indices: Uint32Array } {
  const p: number[] = [], out: number[] = [], n = 2 ** 14, tx = (l: number) => Math.floor((l + 180) / 360 * n), ty = (l: number) => { const s = Math.sin(l * Math.PI / 180); return Math.floor((0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n); };
  const dLat = REACH_M / 111_320, dLng = dLat / Math.cos(lat * Math.PI / 180);
  for (let i = tx(lng - dLng); i <= tx(lng + dLng); i++) for (let j = ty(lat + dLat); j <= ty(lat - dLat); j++) {
    const file = path.join(root, DATA, `building-tiles/14/${i}/${j}.geojson.gz`), key = `${i}/${j}`;
    if (!cache.has(key)) { if (cache.size > 40) cache.clear(); cache.set(key, fs.existsSync(file) ? JSON.parse(gunzipSync(fs.readFileSync(file)).toString()).features : []); }
    for (const f of cache.get(key) as { properties: { height?: number; minHeight?: number }; geometry: { type: string; coordinates: number[][][] | number[][][][] } }[]) {
      const high = Number(f.properties.height ?? 0), low = Number(f.properties.minHeight ?? 0);
      if (!(high > low)) continue;
      for (const poly of (f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : [f.geometry.coordinates]) as number[][][][]) {
        const ring = poly[0].map(q => toLocal(q[0], q[1]));
        if (!ring.some(q => Math.abs(q[0] - x) < REACH_M && Math.abs(q[1] - y) < REACH_M)) continue;
        let inside = false;
        for (let a = 0, b = ring.length - 1; a < ring.length; b = a++) if ((ring[a][1] > y) !== (ring[b][1] > y) && x < (ring[b][0] - ring[a][0]) * (y - ring[a][1]) / (ring[b][1] - ring[a][1]) + ring[a][0]) inside = !inside;
        if (inside && low < 2) continue;
        for (let a = 1; a < ring.length; a++) {
          const s = p.length / 3, z0 = groundZ + (low ? low : -4), z1 = groundZ + high;
          p.push(...ring[a - 1], z0, ...ring[a], z0, ...ring[a], z1, ...ring[a - 1], z1); out.push(s, s + 1, s + 2, s, s + 2, s + 3);
        }
      }
    }
  }
  return { positions: Float32Array.from(p), indices: Uint32Array.from(out) };
}

export function keep(file: string, value: unknown): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  // Written beside, then renamed: a run that is stopped leaves no half file.
  fs.writeFileSync(`${file}.part`, gzipSync(v8.serialize(value), { level: 1 })); fs.renameSync(`${file}.part`, file);
}
export const recall = <T>(file: string): T => v8.deserialize(gunzipSync(fs.readFileSync(file))) as T;
