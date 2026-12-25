// The runtime table of retail bays (retail-bays.json), installed before the shop templates stamp the city.
import type { LngLat, RetailBay, RetailBaysExtract } from './types.js';

let table: Map<string, RetailBay[]> | null = null;
let models: Map<string, RetailBay['mode']> | null = null;
let anchors: Map<string, LngLat> | null = null;

export function setRetailBays(data: RetailBaysExtract | null | undefined): void {
  if (!data || data.version !== 1 || !data.bays) { table = models = anchors = null; return; }
  table = new Map(Object.entries(data.bays));
  models = new Map(Object.entries(data.models ?? {}));
  anchors = data.anchors ? new Map(Object.entries(data.anchors)) : null;
}
/** A feature id's bays (BAG id with or without the prefix), left to right. */
export function baysOf(id: string): readonly RetailBay[] | undefined {
  return table?.get(id.split('.').pop() ?? id);
}
/** The open bays of a pand (aperture bays draw through ApertureBatch, not the mesher). */
export const openBaysOf = (id: string): readonly RetailBay[] => baysOf(id)?.filter(b => b.mode === 'open') ?? [];
export const retailBayModelMode = (model: string): RetailBay['mode'] | undefined => models?.get(model);
/**
 * The anchor a pand's live bay fronts take their ground base at: its first open bay's model's (types.ts anchors), so the
 * `<id>:bay` range stands where the model does. Undefined for no open bay or a model standing pand by pand. Baarsjesweg
 * 310-312 (roodenburgh-surinamestraat): the pand's footprint relief stands ~1 m over the model's anchor base at
 * Surinameplein, so the fronts hung a metre over their voids' floors.
 */
export function retailBayAnchor(id: string): LngLat | undefined {
  const bay = openBaysOf(id)[0];
  return bay ? anchors?.get(bay.model) : undefined;
}
/** Where a pand's open bays stand, the mean of their middles: on a row that follows a sloping street the floor there is the shop's,
 *  not the one at the middle of the house (De Clercqstraat 79-129: up to 0.2 m lower, a dark slit over every sign board). */
export function retailBayFloorPoint(id: string): LngLat | undefined {
  const first = openBaysOf(id)[0];
  if (!first) return undefined;
  const bays = openBaysOf(id).filter(b => b.model === first.model), sum = (k: 0 | 1) => bays.reduce((v, b) => v + b.a[k] + b.b[k], 0) / (2 * bays.length);
  return [sum(0), sum(1)];
}
/** The feature the `<id>:bay` range's ground lift reads: the pand's, carrying `retailBayAnchor` when its model stands on
 *  an anchor base (the engine's ground hook then takes that base); else the pand's own feature, as before. */
export function retailBayGroundFeature<F extends { properties?: unknown }>(f: F, id: string): F {
  const anchor = retailBayAnchor(id);
  return anchor ? { ...f, properties: { ...(f.properties as object | undefined), retailBayAnchor: anchor, retailBayModel: openBaysOf(id)[0]?.model, retailBayAt: retailBayFloorPoint(id) } } : f;
}
