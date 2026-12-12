// Lane fsq-units-20261212 (owner note 2026-12-12, TTH Oldenbarneveldt at Van Oldenbarneveldtstraat 48A): a Foursquare
// add hosted on its own address's pand, where another business already holds the pand's template row, is a second
// business on that pand when its address names another BAG unit. build-templates.ts used to drop it (FSQ is the lowest
// precedence and never displaces a row); template-units.ts now seats it as its own ground-floor unit, only on a street
// wall no other unit of the pand uses, so every existing unit keeps its stretch. Pure: Node build, tests.
import { parseAddress, streetKey } from './bagUnits.js';

/** A holder with no address is another unit only when its point is at least this far from the add's unit point (m). */
export const FSQ_UNIT_APART_M = 10;
/** The widest stretch (m) an FSQ unit takes of a free street wall, centred on its address point: a practice or a
 *  small shop, not the block's whole frontage. */
export const FSQ_UNIT_MAX_M = 8;

type Tags = Readonly<Record<string, string | undefined>>;
/**
 * Whether an FSQ add's address names another BAG unit than the business holding its pand: another street, no shared
 * house number, or both letters stated and different (48A is not 48B; a bare 48 might be 48A, so it counts as the same).
 * A holder without a parseable address is another unit when its point is FSQ_UNIT_APART_M or more from the add's.
 */
export function otherAddressUnit(add: Tags, holder: Tags, apartM: number): boolean {
  const a = parseAddress(add['addr:housenumber']), b = parseAddress(holder['addr:housenumber']);
  if (!add['addr:street'] || !a) return false;
  if (!holder['addr:street'] || !b) return apartM >= FSQ_UNIT_APART_M;
  if (streetKey(add['addr:street']) !== streetKey(holder['addr:street'])) return true;
  if (!a.nrs.some(n => b.nrs.includes(n))) return true;
  return !!a.letter && !!b.letter && a.letter !== b.letter;
}

/** An FSQ unit's stretch [s0, s1] of its wall piece: at most `maxM` around its position `s`, inside [u0, u1]. */
export function fsqStretch(u0: number, u1: number, s: number, maxM: number = FSQ_UNIT_MAX_M): [number, number] {
  if (u1 - u0 <= maxM) return [u0, u1];
  const c = Math.min(u1 - maxM / 2, Math.max(u0 + maxM / 2, s));
  return [c - maxM / 2, c + maxM / 2];
}
