/**
 * Chunk manifest: what the ordinary-buildings loader needs to draw a block
 * face as ONE model and keep per-pand behaviour.
 *
 * One entry per chunk. The loader treats an entry like an ordinary catalogue
 * model with several BAG ids:
 *   - `suppress` lists every pand the chunk replaces (exact BAG-host
 *     suppression, as `suppressOsmIds`);
 *   - `replaces` lists the per-house catalogue ids (`ordinary-<pand>`) the chunk
 *     supersedes: when the chunk is enabled those specs are not loaded, so no
 *     house is drawn twice;
 *   - `instance` places the GLB (chunk frame) exactly like a shared house mesh;
 *   - `pands[]` carries per-pand footprints, addresses and triangle ranges for
 *     hover/cards (`pandForTriangle`) and per-building review.
 */
import {createHash} from 'node:crypto';
import type {ChunkResult, PandMeta} from './types.ts';

export interface ChunkManifestEntry {
  id: string;
  /** Taxonomy (buildingCategory.ts): every chunk is street-survey work. */
  category: 'street-survey';
  name: string;
  modelUrl: string;
  sha256: string;
  bytes: number;
  triangles: number;
  primitives: number;
  instance: {anchor: [number, number]; northOffsetDegrees: number; mirror: false};
  bounds: {min: number[]; max: number[]};
  /** Tallest roof/crown in the chunk, metres above the chunk ground. */
  height: number;
  suppress: string[];
  replaces: string[];
  /** House rows (ROW_FRONT=1): the chunk baked without the street walls the row draws (a row record's `wallOnly`). */
  rowFront?: {modelUrl: string; sha256: string; bytes: number; triangles: number};
  /**
   * Kit retail variant (kitRetail/kitRetail.ts, lane r25-g): the same face compiled with the live retail names in its sign
   * slots and shopfronts on its side street faces, from shop-templates.json as of `asOf`. Drawn unless `?kitRetail=0`.
   */
  kitRetail?: {modelUrl: string; sha256: string; bytes: number; triangles: number; asOf: string};
  /**
   * Kit tenant dress variant (kitRetail/kitDress.ts, lane shop-kit-dress-20261211): the kit retail compile plus chain rows
   * lettered in the chain's board colours (kitRetail.ts dressShopSlot). Drawn only with `?kitDress=1`.
   */
  kitDress?: {modelUrl: string; sha256: string; bytes: number; triangles: number; asOf: string};
  footprint: {type: 'MultiPolygon'; coordinates: number[][][][]};
  pands: Pick<PandMeta, 'recipeId' | 'pandId' | 'buildingId' | 'address' | 'frontage' | 'bounds' | 'triangles' | 'ranges'>[];
  /**
   * The lod2 stand-in beside the GLB (`<id>.lod2.glb`, scripts/landmarks/build-landmark-lods.ts --chunks, lane R4-C #245):
   * built from the GLB whose sha256 starts with `sourceHash`. A recompile that replaces the row drops it (and changes the
   * hash), so a stale stand-in is never drawn.
   */
  lod2?: {sourceHash: string; buildVersion: number; bytes: number; triangles: number};
}

export interface ChunkManifest { version: 1; generatedAt: string; chunks: ChunkManifestEntry[] }

export function buildChunkManifest(results: ChunkResult[], urlFor: (name: string) => string, generatedAt = new Date().toISOString()): ChunkManifest {
  return {
    version: 1, generatedAt,
    chunks: results.map(r => {
      const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
      for (const p of r.pands) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p.bounds.min[k]); max[k] = Math.max(max[k], p.bounds.max[k]); }
      const sha256 = createHash('sha256').update(r.glb).digest('hex'), url = urlFor(r.name);
      return {
        id: `chunk-${r.name}`, category: 'street-survey' as const, name: r.name, modelUrl: url.includes('?') ? url : `${url}?asset=${sha256.slice(0, 16)}`, sha256, bytes: r.glb.length,
        triangles: r.report.triangles.chunk, primitives: r.report.primitives.chunk,
        instance: {anchor: r.frame.anchor, northOffsetDegrees: r.frame.northOffsetDegrees, mirror: false as const},
        bounds: {min, max}, height: max[1],
        suppress: r.pands.map(p => p.buildingId), replaces: r.pands.map(p => `ordinary-${p.pandId}`),
        footprint: {type: 'MultiPolygon' as const, coordinates: r.pands.map(p => p.footprint)},
        pands: r.pands.map(({recipeId, pandId, buildingId, address, frontage, bounds, triangles, ranges}) => ({recipeId, pandId, buildingId, address, frontage, bounds, triangles, ranges})),
      };
    }),
  };
}
