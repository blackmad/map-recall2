/**
 * Street-chunk datum (lane bare-walls-20261211, feedback 3b911726 "gap", Bilderdijkstraat 169-171 / Kinkerstraat).
 *
 * A block-face chunk is compiled in RD and anchored with rdNew.ts, which subtracts the NSGI alignment (0.183 m east,
 * 0.234 m north) to agree with PDOK. The game's building tiles, which every procedural neighbour draws from, were
 * reprojected without it: a face pand's BAG ring in its facts and the same pand in the tiles differ by a constant
 * (scripts/bare-walls/datum-census.ts, 40 of 221 installed faces: median 0.183 m east, 0.228 m north; it is the
 * alignment). So every chunk stood 0.29 m south-west of its neighbours: a slit of sky at one party wall, an overlap at
 * the other.
 *
 * Default on (2026-12-11, after the 3b911726 frames): a chunk's anchor moves by the alignment, onto the tiles' datum.
 * `?chunkDatum=0` (env CHUNK_DATUM=0) keeps the installed anchor.
 */
import { NSGI_ALIGNMENT_M } from '../facade/rdNew.ts';

export function chunkDatumEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]chunkDatum=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v !== '0';
}
let cached: boolean | undefined;
/** The flag for this page or process; a test may set `__canalRecallChunkDatum`. */
export function chunkDatumOn(): boolean {
  const g = globalThis as { __canalRecallChunkDatum?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallChunkDatum === 'boolean') return g.__canalRecallChunkDatum;
  return (cached ??= chunkDatumEnabled(g.location?.search ?? null, g.process?.env?.CHUNK_DATUM ?? null));
}

/** A chunk anchor ([lng, lat], rdNew's datum) on the building tiles' datum: the NSGI alignment added back. */
export function tileDatumAnchor([lng, lat]: readonly [number, number]): [number, number] {
  // rdNew.ts metres per degree, so the shift undoes its alignment exactly.
  const mLat = 111_320, mLng = 111_320 * Math.cos(lat * Math.PI / 180);
  return [lng + NSGI_ALIGNMENT_M.east / mLng, lat + NSGI_ALIGNMENT_M.north / mLat];
}

/** The anchor the game places the chunk at: as installed with the flag off, on the tiles' datum with it on. */
export function chunkAnchor(anchor: readonly [number, number]): [number, number] {
  return chunkDatumOn() ? tileDatumAnchor(anchor) : [anchor[0], anchor[1]];
}

/**
 * Surveyed models (landmarks, per-house ordinary models; not street chunks, which chunkAnchor moves) carry the same
 * offset where their anchor came through rdNew.ts. Measured (scripts/bare-walls/model-datum.ts: each model's ground
 * vertices, placed as the game places them, against the tile rings of the pands it suppresses; 5 cm grid search):
 * per-house models 28 good fits, median 0.15 m E / 0.25 m N, 17 at the alignment, 3 already on the tiles; landmarks 22
 * good fits, median 0.20 / 0.25, 10 at the alignment, 2 already on the tiles. Mostly, not always, so `?modelDatum=1`
 * (env MODEL_DATUM=1) moves every surveyed non-chunk anchor by the alignment, at the one shared place
 * (signaturePlacement.ts surveyedPlacement). Off (the default): unchanged.
 */
export function modelDatumEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]modelDatum=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v === '1';
}
let modelCached: boolean | undefined;
export function modelDatumOn(): boolean {
  const g = globalThis as { __canalRecallModelDatum?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallModelDatum === 'boolean') return g.__canalRecallModelDatum;
  return (modelCached ??= modelDatumEnabled(g.location?.search ?? null, g.process?.env?.MODEL_DATUM ?? null));
}
/** A surveyed model's anchor as placed: on the tiles' datum with `?modelDatum=1`, except a street chunk's (chunkAnchor). */
export function surveyedAnchor(anchor: readonly [number, number], isChunk: boolean): readonly [number, number] {
  return !isChunk && modelDatumOn() ? tileDatumAnchor(anchor) : anchor;
}
