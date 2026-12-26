/**
 * The ridge-axes sidecar at runtime: a tile enricher (fetched with each z14 building tile, like roof-facts) that stamps
 * `roofRidgeDeg` (3DBAG's measured ridge direction, degrees ccw from east, whole degrees 0-179) on each BAG pand whose
 * LoD2.2 roof is a clean saddle (roofs/ridgeAxis.ts, scripts/roofs/build-ridge-axes.ts). roofMesh.ts draws the saddle
 * along it. A missing tile leaves the guess in place; `?ridgeAxes=0` turns it off.
 * Tile: `ridge-axes/14/x/y.json.gz` = { version: 1, ridge: { <pand16>: deg }, eaves?: dm[], top?: dm[] }.
 *
 * `eaves` and `top` (scripts/roofs/stamp-saddles.ts), in the order of `ridge`, are the laser's eaves and ridge heights of
 * a pand whose whole roof is that saddle (roofs/measuredSaddle.ts), 0 for the others. They stamp `roofSaddle: [eaves, ridge]`
 * in metres (and where `from` and `to` are not both 0, the part of the outline the saddle covers): roofMesh.ts then draws the roof that was measured, where the dice left 90,000 of them flat.
 */
type Feature = { properties: Record<string, unknown> };
type Tile = { z: number; x: number; y: number };
export const RIDGE_AXES_ZOOM = 14;
const PAND_PREFIX = 'NL.IMBAG.Pand.';

/** On since the ridge-axes tiles were published with the round-130 world recompile (2026-11-13); `?ridgeAxes=0` turns it off.
 *  Without the tiles every building tile would 404 a sidecar, so keep the tiles and this default together. */
export const RIDGE_AXES_DEFAULT_ON = true;
export const ridgeAxesEnabled = (search: string = typeof location !== 'undefined' ? location.search : ''): boolean => {
  const value = new URLSearchParams(search).get('ridgeAxes');
  return value === null ? RIDGE_AXES_DEFAULT_ON : value !== '0';
};

async function readJson(response: Response): Promise<unknown> {
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b) {
    if (typeof DecompressionStream === 'undefined') throw new Error('gzip ridge axes need DecompressionStream');
    return JSON.parse(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
  }
  return JSON.parse(new TextDecoder().decode(bytes));
}

export interface RidgeTile { version?: number; ridge?: Record<string, number>; eaves?: number[]; top?: number[]; from?: number[]; to?: number[] }

export function applyRidgeAxes(features: Feature[], ridge: Record<string, number>, saddles?: Pick<RidgeTile, 'eaves' | 'top' | 'from' | 'to'>): void {
  const ids = Object.keys(ridge), { eaves, top, from, to } = saddles ?? {};
  const at = eaves?.length === ids.length && top?.length === ids.length ? new Map(ids.map((id, k) => [id, k])) : null;
  for (const f of features) {
    const id = String(f.properties?.id ?? '');
    if (!id.startsWith(PAND_PREFIX)) continue;
    const deg = ridge[id.slice(PAND_PREFIX.length)];
    if (typeof deg === 'number' && Number.isFinite(deg)) f.properties.roofRidgeDeg = deg;
    const k = at?.get(id.slice(PAND_PREFIX.length));
    if (k !== undefined && top![k] > 0) f.properties.roofSaddle = [eaves![k] / 10, top![k] / 10, ...(from?.[k] || to?.[k] ? [from![k] / 10, to![k] / 10] : [])];
  }
}

export function ridgeAxesEnricher(baseUrl: string, fetchImpl: typeof fetch = (...args) => fetch(...args), dir = 'ridge-axes') {
  const root = baseUrl.replace(/\/$/, '');
  return async (tile: Tile, signal?: AbortSignal) => {
    if (tile.z !== RIDGE_AXES_ZOOM) return (_features: Feature[]) => {};
    let axes: (RidgeTile & { ridge: Record<string, number> }) | null = null;
    try {
      const response = await fetchImpl(`${root}/${dir}/${tile.z}/${tile.x}/${tile.y}.json.gz`, { signal });
      if (response.ok) {
        const value = await readJson(response) as RidgeTile;
        if (value?.version === 1 && value.ridge && typeof value.ridge === 'object') axes = value as RidgeTile & { ridge: Record<string, number> };
      }
    } catch (error) {
      if ((error as Error)?.name === 'AbortError') throw error;
    }
    return (features: Feature[]) => { if (axes) applyRidgeAxes(features, axes.ridge, axes); };
  };
}
