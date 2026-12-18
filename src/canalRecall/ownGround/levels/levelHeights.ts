// Heights from the level model (levels step 2, lane levels-step1-20261218, plan section 11), behind `?levels=1`.
//
// scripts/own-ground/levels-heights.ts writes public/data/extracts/amsterdam/levels-v1/heights.json from the level model (levels.ts) and
// the local data (OSM, BGT, the ground-height relief, the cached DSM as a cross-check only). Per crossing record:
//
//   streetsUnder  the lower sections inside the crossing, each carrying its own long profile straight across from
//                 where it enters the deck rings to where it leaves (a corridor polygon with `from`/`to`: a sloped
//                 floor cap, groundV2Caps.ts capZ); never the DSM
//   streetUnder   the rest of the rings: the mean of those profiles' ends
//   gradeSides    the upper section's span walked along its joined bridge chain to its true ground-level ends (the
//                 relief just past each end of the chain)
//   deckTop       at the crossing: the chain's chord between those ends, at least LEVELS_MIN_TOP_M over the lower profile;
//                 where the DSM is cached over the BGT deck polygons and stands more than 0.5 m off it, the DSM's median there
//
// withLevelHeights swaps those into the runtime records, so the existing registered decks and floor caps
// (registeredDecks.ts, groundV2Caps.ts) draw at the model's heights; records the model has no crossing for keep their
// measured heights. Off (`levels` false), nothing here runs: every cell is byte-identical.
import type { CrossingRuntime, LngLat, RuntimeStreetUnder } from '../crossings.js';
import type { StructureKind } from './levels.js';

/** A road deck's top stands at least this far over the street under it (pass 1: 4.2–4.4 m at the A10 decks), metres. */
export const LEVELS_MIN_TOP_M = 4.2;
/** The heights file under the extracts root (GroundStore fetches it only with `levels`). */
export const LEVELS_HEIGHTS_PATH = 'levels-v1/heights.json';
/** A rail viaduct's (pass 1: 3.8–5.5 m, the Westerdok viaducts 4.6–5.2), metres. */
export const LEVELS_MIN_TOP_RAIL_M = 4.8;
/** Ramps: a road's approach grade cap and a track's (the heights tool reports where the model's ramp exceeds them). */
export const RAMP_GRADE_ROAD = 0.06, RAMP_GRADE_RAIL = 0.025;

export interface LevelRecordHeights {
  streetUnder?: number;
  streetsUnder?: RuntimeStreetUnder[];
  deckTop?: number;
  gradeSides?: { at: LngLat; z: number }[];
  /** The structure the rules (or the record) chose: reported, not drawn (the kit is step 3). */
  kind?: StructureKind;
}

export interface LevelHeightsFile { version: 1; note?: string; records: Record<string, LevelRecordHeights> }

/** The runtime records with the model's heights where it has them (the record's own fields elsewhere). */
export function withLevelHeights(records: readonly CrossingRuntime[], file: LevelHeightsFile): CrossingRuntime[] {
  return records.map(r => {
    const h = file.records[r.id];
    if (!h) return r;
    const heights = { ...r.heights };
    if (h.streetUnder !== undefined) heights.streetUnder = h.streetUnder;
    if (h.streetsUnder) heights.streetsUnder = h.streetsUnder;
    if (h.deckTop !== undefined) heights.deckTop = h.deckTop;
    if (h.gradeSides) heights.gradeSides = h.gradeSides;
    // The model's levels are its own: a record's "flat" or "held" choice was about the survey polygons' steps.
    const game = r.game && (r.game.levelsFlat || r.game.levelsHeld) ? { ...r.game, levelsFlat: undefined, levelsHeld: undefined } : r.game;
    return { ...r, heights, ...(game ? { game } : {}) };
  });
}
