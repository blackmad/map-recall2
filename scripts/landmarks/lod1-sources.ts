/**
 * Lod1 sources (2026-12-05, window-grid lane): a landmark whose full GLB carries detail the lod1 simplifier cannot shed
 * (the Stopera's window reveals: jambs, soffits and bars on an un-welded skin kept 28.7k of 58k triangles) is exported a
 * second time by build-manual-landmarks.ts in a cheap form (openings as flat glass quads), and build-landmark-lods.ts
 * simplifies that file instead of the full GLB. The lod1 record still carries the FULL GLB's hash, so lod1 goes stale
 * with the model, exactly as before. Models without a file here are unchanged.
 * lod2 is baked from the same file (its record, too, keeps the full GLB's hash): from the full Stopera every wall went
 * blank at any bound that kept lod2 small (the reveals fold away first); from the flat source at 0.3 m
 * (LOD2_MAX_ERROR_M_BY_ID) the grid reads for 3.8k triangles / 50 KB.
 */
import fs from 'node:fs';
import path from 'node:path';

export const LOD1_SOURCE_DIR = path.resolve(import.meta.dirname, 'lod1-sources');
export const lod1SourcePath = (id: string) => path.join(LOD1_SOURCE_DIR, `${id}.glb`);
/** The file build-landmark-lods should simplify for `id`'s lod1. */
export const lod1SimplifySource = (id: string, fullGlb: string) => fs.existsSync(lod1SourcePath(id)) ? lod1SourcePath(id) : fullGlb;
