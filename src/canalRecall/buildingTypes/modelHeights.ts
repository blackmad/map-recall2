/**
 * How high the walls of a building model are, for the plain house it replaces. That plain house is not drawn, but it still
 * counts as the neighbour that hides the side wall of the plain house next to it. Where the model is lower than the plain
 * body the register data gives (the one-storey houses of the Nieuwendammerdijk), the neighbour had no side wall above the
 * model and the sky showed under its roof. So the hidden body comes down to the model's own wall.
 *
 * The table is written by `scripts/twins/place.ts --publish`.
 */
export const MODEL_HEIGHTS_FILE = 'model-heights.json';
/** A pand's 16 digits -> the top of its model's front wall, metres over the pavement. */
export type ModelHeightTable = {version: 1; walls: Record<string, number>};

type Feature = {properties?: Record<string, unknown> | null};
type Enricher = (tile: {z: number; x: number; y: number}, signal: AbortSignal) => Promise<((features: Feature[]) => void) | undefined | void>;
const isTable = (t: unknown): t is ModelHeightTable => !!t && typeof t === 'object' && (t as ModelHeightTable).version === 1 && !!(t as ModelHeightTable).walls;

/** Stamps `modelWallM`, the top of the model's wall; `wallTopHeightM` (threeBuildingMesh.ts) ends the plain wall there. */
export function applyModelHeights(features: Feature[], table: ModelHeightTable): void {
  for (const f of features) { const p = f.properties, wall = p && table.walls[String(p.id ?? '').replace('NL.IMBAG.Pand.', '')]; if (p && wall) p.modelWallM = wall; }
}
/** The table, fetched once per extract path. */
export function modelHeightsEnricher(extractPath: string, fetchJson: (url: string) => Promise<unknown> = url => fetch(url).then(r => (r.ok ? r.json() : null))): Enricher {
  let table: Promise<ModelHeightTable | null> | null = null;
  return async () => {
    table ??= fetchJson(`${extractPath.replace(/\/$/, '')}/${MODEL_HEIGHTS_FILE}`).then(t => (isTable(t) ? t : null)).catch(() => null);
    const t = await table;
    return t ? features => applyModelHeights(features, t) : undefined;
  };
}
