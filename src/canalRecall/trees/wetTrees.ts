// Municipal trees whose trunk stands on the own ground's water (lane point-frame-20261201, systemic browse item 3).
//
// After the point frame fix (rendererShared/worldFrame.ts) a tree is drawn where its record says, so a tree still on
// the water is on the water in the data: 1,997 of 310,981 city-wide in the audit, e.g. the row ams-4778436…4778441 in
// the Kostverlorenvaart. `scripts/trees/build-wet-trees.ts` tests every record against GroundStore.wetAt (the water
// the ground draws), keeps the ones on a bridge deck, and writes their ids per tile to
// `municipal-trees/wet-trees.json`; the tree layer drops those ids at tile load. `?wetTrees=1` draws them again.
// Street furniture is not dropped: most of it on the water is lamps on bridge decks, which belong there.

export const WET_TREES_VERSION = 1;
export const WET_TREES_FILE = 'wet-trees.json';

export interface WetTreesFile {
  version: typeof WET_TREES_VERSION;
  /** How the list was made: script, extract, counts. */
  source: string;
  /** Tree ids on the water, by municipal-trees tile key ("15/x/y"). */
  tiles: Record<string, string[]>;
}

/** `?wetTrees=1` keeps the trees on the water (the before); anything else drops them. */
export function wetTreesKept(search: string): boolean {
  try { return new URLSearchParams(search).get('wetTrees') === '1'; } catch { return false; }
}

/** The ids to drop, by tile key, from a parsed wet-trees.json; null for anything malformed (nothing is dropped). */
export function wetTreeIndex(file: unknown): Map<string, Set<string>> | null {
  const f = file as WetTreesFile | null;
  if (!f || f.version !== WET_TREES_VERSION || !f.tiles || typeof f.tiles !== 'object') return null;
  const out = new Map<string, Set<string>>();
  for (const [key, ids] of Object.entries(f.tiles)) if (Array.isArray(ids) && ids.length) out.set(key, new Set(ids.map(String)));
  return out;
}

/** A tile's trees without the ones on the water (the same array when none of its trees is listed). */
export function dropWetTrees<T extends { id?: unknown }>(trees: T[], index: Map<string, Set<string>> | null, key: string): T[] {
  const ids = index?.get(key);
  if (!ids) return trees;
  return trees.filter(t => !ids.has(String(t.id)));
}
