// The runtime table of retail bays (retail-bays.json), installed before the shop templates stamp the city.
import type { RetailBay, RetailBaysExtract } from './types.js';

let table: Map<string, RetailBay[]> | null = null;
let models: Map<string, RetailBay['mode']> | null = null;

export function setRetailBays(data: RetailBaysExtract | null | undefined): void {
  if (!data || data.version !== 1 || !data.bays) { table = models = null; return; }
  table = new Map(Object.entries(data.bays));
  models = new Map(Object.entries(data.models ?? {}));
}
/** A feature id's bays (BAG id with or without the prefix), left to right. */
export function baysOf(id: string): readonly RetailBay[] | undefined {
  return table?.get(id.split('.').pop() ?? id);
}
/** The open bays of a pand (aperture bays draw through ApertureBatch, not the mesher). */
export const openBaysOf = (id: string): readonly RetailBay[] => baysOf(id)?.filter(b => b.mode === 'open') ?? [];
export const retailBayModelMode = (model: string): RetailBay['mode'] | undefined => models?.get(model);
