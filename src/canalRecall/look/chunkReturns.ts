/**
 * `?chunkReturns` (default on): the painted window grid on a block-face chunk's side return (blockFace/returnGrid.ts,
 * feedback eb79eb08 / 57364199: Bilderdijkstraat at Kinkerstraat, the corner pands' side walls stood blank above their
 * shops while the photographs show windows on every storey).
 *
 * One name, two places:
 *  - compile time (Node): `CHUNK_RETURNS=0` (or `globalThis.__canalRecallChunkReturns = false`) compiles a face exactly
 *    as before, byte for byte: no return wall is split off and no material carries `chunkReturn`;
 *  - run time (the page): `?chunkReturns=0` (or the global) leaves a compiled return wall plain. The grid is the city
 *    look's shader grid (look/cityLook.ts `cityWindowGrid`) on a wall material tagged `windowGrid` + `chunkReturn`, so the
 *    switch is the material's `windowGrid` hint, read where the look dresses the chunk; no triangles depend on it.
 */
export const CHUNK_RETURNS_DEFAULT = true;
export function chunkReturnsEnabled(search?: string | null, env?: string | null): boolean {
  const g = globalThis as { __canalRecallChunkReturns?: boolean };
  if (search === undefined && typeof g.__canalRecallChunkReturns === 'boolean') return g.__canalRecallChunkReturns;
  let q: string | null = null;
  try { q = search ? new URLSearchParams(search).get('chunkReturns') : null; } catch { /* malformed */ }
  const v = q ?? env ?? null;
  return v === null || v === '' ? CHUNK_RETURNS_DEFAULT : v !== '0';
}
let cached: boolean | undefined;
export function chunkReturnsOn(): boolean {
  const g = globalThis as { __canalRecallChunkReturns?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallChunkReturns === 'boolean') return g.__canalRecallChunkReturns;
  if (cached !== undefined) return cached;
  return (cached = chunkReturnsEnabled(g.location?.search ?? null, g.process?.env?.CHUNK_RETURNS ?? null));
}
/** Tests and reports: force the flag (undefined: read it again). */
export const resetChunkReturnsFlag = (v?: boolean) => { cached = v; };
