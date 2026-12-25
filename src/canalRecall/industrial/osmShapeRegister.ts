/** The register's building under an OpenStreetMap outline (scripts/industrial/match-osm-shapes.ts). Pure, no DOM. */
import { isPublicUse, PUBLIC_FROM_YEAR, PUBLIC_MIN_HEIGHT_M } from './publicUse.js';
export interface RegisterRow { pand: string; year: number; uses: string[]; units: number }
export interface Under extends RegisterRow { /** Share of the outline it lies under. */ share: number }

/** An outline is a registered building when at least this share of it lies on that building. */
export const UNDER_SHARE = 0.5;

/** `w123` of `w123`, `passage:w123:0` or `part:r9:1`; null for a building with a register number. */
export const osmShapeId = (id: unknown): string | null => /^(?:[a-z-]+:)?([wr]\d+)(?::\d+)?$/.exec(String(id ?? ''))?.[1] ?? null;

/** The registered building an outline stands on: the one with the largest share, when that is most of the outline. */
export function registerUnder(there: readonly Under[]): RegisterRow | null {
  const best = [...there].sort((a, b) => b.share - a.share)[0];
  if (!best || best.share < UNDER_SHARE) return null;
  const { share: _share, ...row } = best;
  return row;
}

/** One use for a building this wide is one room: an exhibition, sports or storage hall, not storeys of offices (m2). */
export const HALL_MIN_M2 = 3000;
export const HALL_MAX_M = 25;
/** A building this wide with no address in the register is a hall, a deck or a depot; nobody lives behind its walls (m2). */
export const NO_ADDRESS_MIN_M2 = 1000;
const HALL_USES = new Set(['bijeenkomstfunctie', 'sportfunctie', 'overige gebruiksfunctie', 'industriefunctie']);

/** What an outline without a register number is drawn as, from the building it stands on; null keeps the house grammar. */
export function osmShapeKind(row: RegisterRow, shape: { heightM: number; minHeightM: number; areaM2: number }): 'shed' | 'office' | null {
  if (row.year < PUBLIC_FROM_YEAR || row.uses.includes('woonfunctie')) return null;
  const { areaM2, heightM, minHeightM } = shape, low = minHeightM <= 1 && heightM >= PUBLIC_MIN_HEIGHT_M && heightM <= HALL_MAX_M;
  if (!row.uses.length) return row.units === 0 && low && areaM2 >= NO_ADDRESS_MIN_M2 ? 'shed' : null;
  if (low && areaM2 >= HALL_MIN_M2 && row.uses.every(u => HALL_USES.has(u))) return 'shed';
  // A raised part of an office block is office too; the rule itself only reads buildings from the ground.
  return isPublicUse({ year: row.year, heightM, minHeightM: 0, areaM2, uses: Object.fromEntries(row.uses.map(u => [u, 1])), dwelling: false }) ? 'office' : null;
}
