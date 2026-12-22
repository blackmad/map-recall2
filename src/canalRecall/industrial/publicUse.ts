/**
 * Work, school, sport and care buildings the generic grammar drew as houses (random city ride, 2026-12-22: the dark
 * office slab on the Overschiestraat, the sports hall on the Willinklaan and the hall on the Karspeldreef all wore
 * sash windows and front doors).
 *
 * modernFacades.ts picks the office vocabulary from the OSM building type, and 96 % of the city's buildings have none.
 * The register (BAG gebruiksdoel) knows the use of every pand. This rule reads it offline
 * (scripts/industrial/extend-from-bag.ts) and adds the pand to the industrial table as `office`: the ribbon, curtain and
 * smooth presets, and no guessed shopfront. Pure, no DOM.
 */
import { MAIN_SHARE } from './industrialClass.js';

/** Before this year the modern vocabulary does not apply (modernFacades.ts modernEraFor). */
export const PUBLIC_FROM_YEAR = 1945;
/** Smaller footprints (m2) are shop units, club huts and practices in a row of houses: they keep the house grammar. */
export const PUBLIC_MIN_M2 = 200;
/** A pand registered only as shops or 'overige' (garages, plant) needs the footprint of a hall or a block, not of a unit. */
export const PUBLIC_WEAK_MIN_M2 = 300;
/** Lowest building with room for a window band (m). */
export const PUBLIC_MIN_HEIGHT_M = 3;

const STRONG = ['kantoorfunctie', 'onderwijsfunctie', 'gezondheidszorgfunctie', 'sportfunctie', 'bijeenkomstfunctie', 'logiesfunctie', 'celfunctie'];
const WEAK = ['winkelfunctie', 'overige gebruiksfunctie', 'industriefunctie'];
/** OSM types with a look of their own (churches, windmills, stations) or already in the office vocabulary's list. */
const OWN_LOOK = new Set(['church', 'chapel', 'cathedral', 'mosque', 'synagogue', 'temple', 'windmill', 'houseboat', 'train_station']);

export interface PublicUseFacts {
  year: number | null; heightM: number; minHeightM: number; areaM2: number;
  /** Registered floor area per BAG gebruiksdoel; a pand with no floor areas has each use at 1. */
  uses?: Record<string, number>;
  /** Any gebruiksdoel of the pand is woonfunctie. */
  dwelling: boolean;
  osmBuilding?: string;
  /** A landmark, kit, hand-modelled or listed pand. */
  reserved?: boolean;
}

export function isPublicUse(f: PublicUseFacts): boolean {
  if (f.reserved || f.dwelling || !f.uses || f.minHeightM > 1) return false;
  if (f.year === null || f.year < PUBLIC_FROM_YEAR || f.heightM < PUBLIC_MIN_HEIGHT_M) return false;
  if (f.osmBuilding && OWN_LOOK.has(f.osmBuilding)) return false;
  const total = Object.values(f.uses).reduce((s, v) => s + v, 0);
  if (!(total > 0) || (f.uses.woonfunctie ?? 0) > 0) return false;
  const share = (keys: readonly string[]) => keys.reduce((s, k) => s + (f.uses![k] ?? 0), 0) / total;
  if (share(STRONG) >= MAIN_SHARE) return f.areaM2 >= PUBLIC_MIN_M2;
  return share([...STRONG, ...WEAK]) >= MAIN_SHARE && f.areaM2 >= PUBLIC_WEAK_MIN_M2;
}
