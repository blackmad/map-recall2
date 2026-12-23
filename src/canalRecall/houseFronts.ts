// Where the front of a house is, for the houses that stood on a higher street or yard than their own pavement (notes
// 8a237b91 "why raised house?", 3a27386d "lots of raised houses", Hazenstraat): ownGround/shopBase.ts sets those down at
// these points. scripts/own-ground/build-house-fronts.ts finds them; the world compiler stamps them into its cells, the
// live tile path (`?world=live`) reads the same table.
export const HOUSE_FRONTS_FILE = 'house-fronts.json';
/** Pand (its 16 digits) → the middles of its street walls: lng, lat, lng, lat, … */
export type HouseFronts = { version: 1; buildings: Record<string, number[]> };
type Feature = { properties?: Record<string, unknown> | null };
type Enricher = (tile: { z: number; x: number; y: number }, signal: AbortSignal) => Promise<((features: Feature[]) => void) | undefined | void>;

export const isHouseFronts = (t: unknown): t is HouseFronts => !!t && typeof t === 'object' && (t as HouseFronts).version === 1 && !!(t as HouseFronts).buildings;

/** Stamp `frontAt` ([[lng, lat], …]) on the pands of the table; returns how many. */
export function applyHouseFronts(features: Feature[], table: HouseFronts): number {
  let n = 0;
  for (const f of features) {
    const flat = f.properties && table.buildings[String(f.properties.id ?? '').replace('NL.IMBAG.Pand.', '')];
    if (!flat) continue;
    f.properties!.frontAt = Array.from({ length: flat.length >> 1 }, (_, i) => [flat[i * 2], flat[i * 2 + 1]]);
    n++;
  }
  return n;
}

/** The table, fetched once per extract path. */
export function houseFrontsEnricher(extractPath: string, fetchJson: (url: string) => Promise<unknown> = url => fetch(url).then(r => (r.ok ? r.json() : null))): Enricher {
  let table: Promise<HouseFronts | null> | null = null;
  return async () => {
    table ??= fetchJson(`${extractPath.replace(/\/$/, '')}/${HOUSE_FRONTS_FILE}`).then(t => (isHouseFronts(t) ? t : null)).catch(() => null);
    const t = await table;
    return t ? features => { applyHouseFronts(features, t); } : undefined;
  };
}
