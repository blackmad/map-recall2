// Lane shop-interiors-20261211 (`?modelFronts=1`, off by default): a template shop whose pand a bespoke model covers
// (models/covers.json) draws no front while the model shows: cityExtras hides the pand as 'signature' (note c7d09365,
// Giant, Overtoom 197 under overtoom-197; 571 template pands under bespoke models on 2026-12-12). With the flag the
// mesher also draws the shop's board alone (fascia, cap and name, nothing of the pui) at the model's ground-storey
// top into a range of its own, `<id>:front`, which the browser shows only while the pand is hidden as 'signature':
// with the model showing, its board; with the prism showing, the prism's own template front.
// The table (model-fronts.json, scripts/shop-interiors/model-fronts.ts) lists the pands and each board's foot.

/** `?modelFronts=1` (MODEL_FRONTS=1, or the global set true) turns it on. */
export function modelFrontsOn(): boolean {
  const g = globalThis as { __canalRecallModelFronts?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallModelFronts === 'boolean') return g.__canalRecallModelFronts;
  return /[?&]modelFronts=1\b/.test(g.location?.search ?? '') || g.process?.env?.MODEL_FRONTS === '1';
}

/** The board's range suffix in a walls chunk. */
export const MODEL_FRONT_SUFFIX = ':front';
/** The board's foot (m above the ground) where the model's openings give none. */
export const MODEL_FRONT_FALLBACK_Z = 3.2;

/** pand (BAG id without the prefix) -> [board foot m, model id]. */
export type ModelFrontsExtract = { version: 1; generated: string; pands: Record<string, [number, string]> };

let table: Map<string, number> | null = null;
export function setModelFronts(data: ModelFrontsExtract | null | undefined): void {
  table = data && data.version === 1 && data.pands ? new Map(Object.entries(data.pands).map(([p, [z]]) => [p, z])) : null;
}
/** A feature id's board foot, when the table lists it. */
export function modelFrontOf(id: string): number | undefined {
  return table?.get(id.split('.').pop() ?? id);
}
/** The base id of a board range, or null. */
export const modelFrontBase = (id: string): string | null => id.endsWith(MODEL_FRONT_SUFFIX) ? id.slice(0, -MODEL_FRONT_SUFFIX.length) : null;
