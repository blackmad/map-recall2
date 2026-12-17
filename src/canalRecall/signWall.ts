/**
 * The sign wall (design rethink 2026-12-17, classic change 6): the knowledge
 * screen's names as the street signs you own, grouped by buurt, with the
 * signs you have not earned yet as greyed gaps.
 *
 * Owned signs come from the review store (knowledgeReview.ts items). The gaps
 * come from `sign-wall-streets.json`, the named streets of each buurt
 * (scripts/sign-wall/build-sign-wall-streets.ts). Without that file the wall
 * still shows what you own, with no gaps.
 */
import { buurtAt, type KnowledgeMapGeometry } from './knowledgeMap.ts';
import type { KnowledgeItem, KnowledgeStatus } from './knowledgeReview.ts';

export const SIGN_WALL_VERSION = 1;
export const SIGN_WALL_FILE = 'sign-wall-streets.json';

/** OSM highways that carry a street sign; service roads, cycle tracks and motorways do not. */
export const SIGNED_HIGHWAYS: ReadonlySet<string> = new Set([
  'residential', 'living_street', 'pedestrian', 'unclassified', 'tertiary', 'secondary', 'primary', 'trunk',
]);

/** Item kinds that are a sign on the wall: a street, a canal or a bridge has a name plate; a stop or a line does not. */
export const SIGN_KINDS: ReadonlySet<string> = new Set(['street', 'canal', 'water', 'waterway', 'bridge', 'avenue']);

export interface SignWallStreets {
  version: number;
  /** Buurt name → its named streets, longest first. */
  buurts: Record<string, string[]>;
}

export interface WallSign { key: string; name: string; status: KnowledgeStatus }

export interface SignWallGroup {
  buurt: string;
  owned: WallSign[];
  /** Streets of this buurt not yet owned, longest first, capped. */
  gaps: string[];
  /** Gaps beyond the cap. */
  moreGaps: number;
  /** Signs this buurt has in all (owned + every gap), when the street list is known. */
  total: number;
}

export const ELSEWHERE = '';

const fold = (name: string): string => name.trim().toLocaleLowerCase('nl');

export function signWall(
  items: readonly Pick<KnowledgeItem, 'key' | 'name' | 'type' | 'status' | 'center'>[],
  geometry: KnowledgeMapGeometry | null,
  streets: SignWallStreets | null,
  options: { maxGaps?: number } = {},
): SignWallGroup[] {
  const maxGaps = options.maxGaps ?? 12;
  const lists = streets?.version === SIGN_WALL_VERSION ? streets.buurts : {};
  // Where a name is found, for items with no centre.
  const buurtOfStreet = new Map<string, string>();
  for (const [buurt, names] of Object.entries(lists)) {
    for (const name of names) if (!buurtOfStreet.has(fold(name))) buurtOfStreet.set(fold(name), buurt);
  }
  const ownedNames = new Set<string>();
  const groups = new Map<string, WallSign[]>();
  for (const item of items) {
    if (!SIGN_KINDS.has(String(item.type || '').toLowerCase())) continue;
    const name = String(item.name || '').trim();
    if (!name || ownedNames.has(fold(name))) continue;
    ownedNames.add(fold(name));
    const placed = geometry && item.center ? buurtAt(geometry, item.center)?.name : undefined;
    const buurt = placed ?? buurtOfStreet.get(fold(name)) ?? ELSEWHERE;
    const list = groups.get(buurt) ?? [];
    list.push({ key: item.key, name, status: item.status });
    groups.set(buurt, list);
  }
  const out: SignWallGroup[] = [];
  for (const [buurt, owned] of groups) {
    const all = lists[buurt] ?? [];
    const gapsAll = all.filter(name => !ownedNames.has(fold(name)));
    owned.sort((a, b) => a.name.localeCompare(b.name, 'nl'));
    out.push({
      buurt,
      owned,
      gaps: gapsAll.slice(0, maxGaps),
      moreGaps: Math.max(0, gapsAll.length - maxGaps),
      total: all.length ? owned.length + gapsAll.length : owned.length,
    });
  }
  // Most signs first; the unplaced group last.
  return out.sort((a, b) => (a.buurt === ELSEWHERE ? 1 : 0) - (b.buurt === ELSEWHERE ? 1 : 0)
    || b.owned.length - a.owned.length || a.buurt.localeCompare(b.buurt, 'nl'));
}

let streetsPromise: Promise<SignWallStreets | null> | null = null;

/** The wall's street lists, fetched once per page; null when the file is not published. */
export function loadSignWallStreets(
  base = '/data/extracts/amsterdam',
  fetcher: typeof fetch = (...args) => fetch(...args),
): Promise<SignWallStreets | null> {
  streetsPromise ??= fetcher(`${base}/${SIGN_WALL_FILE}`)
    .then(response => (response.ok ? response.json() : null))
    .then(data => (data && data.version === SIGN_WALL_VERSION && data.buurts ? data as SignWallStreets : null))
    .catch(() => null);
  return streetsPromise;
}
