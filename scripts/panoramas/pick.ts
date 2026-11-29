/**
 * The shared panorama picker for scripts (lane r25-e): list the Gemeente Amsterdam captures near a point (disk-cached
 * through pand-reference/core.ts cachedJson, rate-limited, PAND_REFERENCE_CACHE) and order them recency first
 * (src/canalRecall/panoramas/recency.ts: the newest mission year with a usable capture wins).
 *
 * Every script that lists panoramas or orders captures goes through this module or the pure recency module; the guard
 * scripts/panoramas/check-picker.ts (npm run check:pano-picker) fails on any other file that does it and is not on
 * scripts/panoramas/allow-list.json.
 */
import { cachedJson, lngLatToRd, rdToLngLat, type Rd } from '../pand-reference/core.ts';
import { panoramaListUrl, type ListQuery } from '../../src/canalRecall/panoramas/recency.ts';

export * from '../../src/canalRecall/panoramas/recency.ts';

/** Every page of a list query (the API caps a page at 500 and returns them unordered), cached. */
export async function listPanoramas(q: ListQuery, maxPages = 10): Promise<any[]> {
  let url: string | null = panoramaListUrl(q); const all: any[] = [];
  for (let page = 0; url && page < maxPages; page++) {
    const json: any = await cachedJson(url);
    all.push(...(json._embedded?.panoramas ?? []));
    url = json._links?.next?.href ?? null;
  }
  return all;
}

/** Captures within `radius` m of an RD point or a [lng, lat]; `tags` filters the API's tags (`surface-water`: the boat missions). */
export async function listPanosNear(at: Rd | readonly [number, number], radius = 35, opts: { tags?: string; pageSize?: number; timestampAfter?: string } = {}): Promise<any[]> {
  const near = Array.isArray(at) ? at as readonly [number, number] : rdToLngLat(at as Rd) as [number, number];
  return listPanoramas({ near, radius, pageSize: opts.pageSize ?? 500, tags: opts.tags, timestampAfter: opts.timestampAfter });
}

/** A capture's camera in RD. */
export const cameraRd = (p: any): Rd => lngLatToRd([p.geometry.coordinates[0], p.geometry.coordinates[1]]);
