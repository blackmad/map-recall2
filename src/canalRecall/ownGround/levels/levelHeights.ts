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
    if (!h || r.game?.levelsOff) return r;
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

/** The records the level model draws: all but those marked `game.levelsOff`, which stay as today's default draws them. */
export const levelsDrawn = (records: readonly CrossingRuntime[]): CrossingRuntime[] => records.filter(r => !r.game?.levelsOff);

/** A model envelope this near an excluded record's deck rings is left out with it: its floor, 3 m down, tapers up over about this far and would dig under today's drawing (auto-motorway-link-layer-1-3931-1556, envelopes 14-31 m off), metres. */
export const LEVELS_OFF_REACH_M = 32;

/** The model envelopes clear of every `levelsOff` record's deck rings. `project` gives metres. */
export function outsideLevelsOff<E extends { ring: readonly LngLat[] }>(envelopes: readonly E[], records: readonly CrossingRuntime[], project: (p: LngLat) => readonly [number, number]): E[] {
  const off = records.filter(r => r.game?.levelsOff).flatMap(r => r.plan.decks.map(d => d.ring.map(p => project(p))));
  const boxOf = (r: readonly P2[]) => r.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [Infinity, Infinity, -Infinity, -Infinity]);
  // Boxes further apart than the reach cannot hold rings within it (measured ring to ring, every one against every one took 2 s at each start).
  const boxed = off.map(ring => ({ ring, b: boxOf(ring) })), R = LEVELS_OFF_REACH_M + 1e-6;
  return off.length ? envelopes.filter(e => { const ring = e.ring.map(p => project(p)), q = boxOf(ring); return !boxed.some(o => o.b[0] - q[2] <= R && q[0] - o.b[2] <= R && o.b[1] - q[3] <= R && q[1] - o.b[3] <= R && ringGap(o.ring, ring) <= LEVELS_OFF_REACH_M); }) : [...envelopes];
}

type P2 = readonly [number, number];
const inRing = (ring: readonly P2[], p: P2): boolean => {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside; }
  return inside;
};
const segDist = (p: P2, a: P2, b: P2): number => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); };
const crossing = (a: P2, b: P2, c: P2, d: P2): boolean => { const s = (p: P2, q: P2, r: P2) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0; };
/** The gap between two rings, 0 where they overlap. */
export function ringGap(a: readonly P2[], b: readonly P2[]): number {
  if (!a.length || !b.length) return Infinity;
  if (inRing(a, b[0]) || inRing(b, a[0])) return 0;
  let d = Infinity;
  for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) {
    const a0 = a[i], a1 = a[(i + 1) % a.length], b0 = b[j], b1 = b[(j + 1) % b.length];
    if (crossing(a0, a1, b0, b1)) return 0;
    d = Math.min(d, segDist(a0, b0, b1), segDist(b0, a0, a1));
  }
  return d;
}
