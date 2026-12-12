// Free-standing flag masts (lane props-flags-20261211): the extract's shape and which flag a mast's OSM tags let us draw.
// Only flags we can source: a mast says what it flies through flag:type / flag:name (OSM's flag tagging). National is
// the Dutch flag unless a country other than the Netherlands is named; european the EU flag; a municipal or named
// Amsterdam flag the city's; a pride / rainbow flag the rainbow. Anything else (company, advertising, untagged: 91 of
// 209 masts in the 2026-12-11 pull) is drawn as a bare mast, never a guessed flag.
import type { FlagDesign } from './flagCloth.js';

/** [lng, lat, design index into `designs` (-1 bare), height m (0 = the default), OSM node id]. */
export type FlagpoleRow = [number, number, number, number, number];
export type FlagpolesExtract = { version: 1; source: string; built: string; designs: string[]; poles: FlagpoleRow[] };
export const FLAGPOLES_EXTRACT = 'flagpoles-v1.json';
/** A mast with no height tag: the common 6 m aluminium mast. */
export const DEFAULT_MAST_M = 6;

const NL = /\b(nederland|netherlands|dutch|holland|nl)\b/i;
export function designForTags(tags: Readonly<Record<string, string | undefined>>): FlagDesign | null {
  const type = (tags['flag:type'] ?? '').toLowerCase(), name = `${tags['flag:name'] ?? ''} ${tags.subject ?? ''} ${tags['flag:wikidata'] ?? ''}`.toLowerCase();
  if (/pride|rainbow|regenboog|lgbt/.test(type + ' ' + name)) return 'rainbow';
  if (/\bamsterdam\b/.test(name)) return 'amsterdam';
  if (type === 'european' || /\b(europe|european union|eu|europa)\b/.test(name)) return 'eu';
  if (type === 'national') return !name.trim() || NL.test(name) || tags['flag:wikidata'] === 'Q46585' ? 'nl' : null;
  if (type === 'municipal' && (!name.trim() || /amsterdam/.test(name))) return 'amsterdam';
  return null;
}
