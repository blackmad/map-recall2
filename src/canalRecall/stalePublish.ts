// Ship the staleness successors (lane fresher tenants, 2026-12-22). The 20 Dec work (#501) scored every named shop row and
// wrote its successors to data/retail-ground/staleness.json, but no step ever copied them into the published
// shop-templates extract, so `?shopStale=sure` (the default) had nothing to swap: 324 of 368 stale shops still drew the old
// name (De Clercqstraat 24 Flowers & Powers, 30 IJscuypje). publishStaleness copies the maps, after one more date check.
//
// Date check (David 2026-12-22, De Clercqstraat 40: the July 2025 panorama showed Pasta Bros, while FSQ had Froda's there in
// November 2026 and Froda's was right): a successor joins the default tier only when no listing of the OLD business near
// its row is newer than the successor's own evidence. A panorama read or a licence is not allowed to overrule a later
// sighting of the business it would replace; those rows stay on the review list (`?shopStale=all`).
import { looseSameName } from './retailStaleness.js';
import type { ShopTemplateExtract } from './shopfronts.js';

/** An open FSQ place: [id, name, lat, lng, addr, categories, date refreshed, date closed]. */
export type FsqPlace = readonly [string, string, number, number, string | null, readonly number[] | null, string | null, string | null];
export type StalenessFile = {
  stale?: ShopTemplateExtract['stale']; staleSure?: string[]; gapSure?: string[];
  rows: Record<string, { name: string; at: [number, number]; successor?: { name: string; source: string; date?: string | null } }>;
};
/** An old business's listing this close to its row speaks for it (m). Tighter than the 30 m match radius: IJscuypje at the
 *  Da Costakade corner is 26 m from the De Clercqstraat 30 row it left. */
export const OLD_SEEN_M = 20;
/** An undated successor (Overture) counts as this recent: it is held only by a sighting of the old business after it. */
export const UNDATED_AS = '2025-06-01';

const dist = (a: readonly [number, number], b: readonly [number, number]) => Math.hypot((a[0] - b[0]) * 67967, (a[1] - b[1]) * 111320);

/** The newest open FSQ sighting of `name` within OLD_SEEN_M of `at` (its date), or undefined. */
export function oldSeen(name: string, at: readonly [number, number], fsq: readonly FsqPlace[]): string | undefined {
  let best: string | undefined;
  for (const p of fsq) {
    if (!p[6] || p[7] || !looseSameName(p[1], name) || dist(at, [p[3], p[2]]) > OLD_SEEN_M) continue;
    if (!best || p[6] > best) best = p[6];
  }
  return best;
}

/**
 * Copy the staleness maps into `ext` for pands that still have a row; a sure-tier pand whose old business was seen after
 * its successor's evidence (an undated successor counts as of UNDATED_AS, the FSQ 18-month window) moves to the review list. Returns what moved.
 */
export function publishStaleness(ext: ShopTemplateExtract, st: StalenessFile, fsq: readonly FsqPlace[]): { stale: number; staleSure: number; gapSure: number; held: Array<{ pand: string; old: string; seen: string; successor: string; since: string }> } {
  const stale: NonNullable<ShopTemplateExtract['stale']> = {};
  for (const [p, v] of Object.entries(st.stale ?? {})) if (ext.buildings[p]) stale[p] = v;
  const held: Array<{ pand: string; old: string; seen: string; successor: string; since: string }> = [];
  const keep = (l?: readonly string[]) => (l ?? []).filter(p => {
    if (!stale[p]) return false;
    const r = st.rows[p];
    if (!r?.name || !r.successor) return true; // an unnamed row a source names (gapSure): nothing older to protect
    const seen = oldSeen(r.name, r.at, fsq), since = r.successor.date || UNDATED_AS;
    if (seen && seen > since) { held.push({ pand: p, old: r.name, seen, successor: r.successor.name, since: r.successor.date ? since : `undated, as ${since}` }); return false; }
    return true;
  });
  ext.stale = stale; ext.staleSure = keep(st.staleSure); ext.gapSure = keep(st.gapSure);
  if (!Object.keys(stale).length) { delete ext.stale; delete ext.staleSure; delete ext.gapSure; }
  return { stale: Object.keys(stale).length, staleSure: ext.staleSure?.length ?? 0, gapSure: ext.gapSure?.length ?? 0, held };
}
