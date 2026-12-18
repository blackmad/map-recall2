// Cmd-K search aliases (scripts/search/build-search-aliases.ts writes public/data/extracts/amsterdam/search-aliases.json from
// OSM name tags and Wikidata labels/aliases; placeJump.ts loads it). Pure helpers shared by the build and the palette.
import { normalizeName } from './placeSearch';

/** Distinct names (by normalized form) other than `own`, in first-seen order; blanks and over-long strings dropped. */
export function mergeAliasLists(own: string, ...lists: ReadonlyArray<ReadonlyArray<string | undefined | null>>): string[] {
  const seen = new Set([normalizeName(own)]);
  const out: string[] = [];
  for (const list of lists) for (const raw of list) {
    const name = (raw ?? '').trim();
    const norm = normalizeName(name);
    if (!norm || name.length > 80 || seen.has(norm)) continue;
    seen.add(norm);
    out.push(name);
  }
  return out;
}

export interface SearchAliasFile { aliases?: Record<string, string[]> }

/** A landmark's aliases: its own (route pool) ones plus the generated file's, keyed by landmark id. */
export function withFileAliases<T extends { name?: string; landmarkId?: string; id: string | number; aliases?: readonly string[] }>(
  pois: readonly T[], file: SearchAliasFile | null | undefined,
): T[] {
  const table = file?.aliases;
  if (!table) return [...pois];
  return pois.map(poi => {
    const extra = table[poi.landmarkId ?? String(poi.id)];
    if (!extra?.length) return poi;
    return { ...poi, aliases: mergeAliasLists(poi.name ?? '', poi.aliases ?? [], extra) };
  });
}
