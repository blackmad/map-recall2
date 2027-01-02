// Which pands have a hand-made model (models/covers.json). Those stay straight, so the house next door must count them
// as straight (crooked.ts, `?crooked=1`): the page stamps `modelled`, the building worker reads it.
import { crookedAmount } from './crooked.js';

/** A feature id without its source: the pand's number, or an OSM way's. */
const short = (id: unknown): string => String(id).split('.').pop()!;
let modelled: ReadonlySet<string> | null = null;
export const crookedOn = (): boolean => crookedAmount() > 0;
export function setModelled(covers: { models?: Record<string, { p?: string[]; o?: string[] }> } | null | undefined): void {
  modelled = covers?.models ? new Set(Object.values(covers.models).flatMap(m => [...(m.p ?? []), ...(m.o ?? [])].map(short))) : null;
}
/** The feature, stamped when a model stands for it; the same object otherwise. */
export function withModelled<T extends { properties: Record<string, unknown> }>(feature: T): T {
  return modelled?.has(short(feature.properties.id)) ? { ...feature, properties: { ...feature.properties, modelled: true } } : feature;
}
