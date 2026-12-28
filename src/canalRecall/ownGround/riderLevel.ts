// The rider keeps his own level (lane ground-tonight-20261218, V0; David: "it magically elevates me onto the road above").
//
// The riding height used to be chosen afresh each frame: the highest deck over the point, less a deck whose hole the rider
// heads across (within 60 degrees of square). Turning under the Haarlemmer Houttuinen bridge put a rider on the
// Westerdokskade path 4.4 m up onto the road, and the road guard then took him along that road.
//
// Here a deck is either under his wheels or over his head, decided once, where he meets it, from the height he comes in
// at; it stays so until he is clear of it. A ramp or a canal bridge meets the ground at its end, so riding onto one is
// level and he climbs it. Covered passages likewise keep the floor he came in on.
import type { DeckSurface, GroundSurface } from './surface.js';

type Vec2 = [number, number];

/** A deck top this far over the rider where he meets it is over his head, metres (a kerb, a worn joint or a steep hump stays rideable). */
export const LEVEL_STEP_M = 1.2;
/** A deck this near the ground under it is the same level again (a deck's end on its bank), metres. */
export const LEVEL_MERGE_M = 0.4;
/** A move longer than this between two poses is a teleport (a new ride, a pin dropped): the level is decided anew, metres. */
export const LEVEL_JUMP_M = 12;

export class RiderLevel {
  private readonly over = new Set<DeckSurface>();
  private readonly on = new Set<DeckSurface>();
  private last: { x: number; y: number; z: number } | null = null;
  private passage: Vec2 | null = null;

  /** The height he rode at last, or null before the first pose. */
  get z(): number | null { return this.last ? this.last.z : null; }
  /** The same, for a question about (x, y): null when his last pose is too far from it. */
  zNear(x: number, y: number): number | null { return this.last && Math.hypot(x - this.last.x, y - this.last.y) <= LEVEL_NEAR_M ? this.last.z : null; }
  reset(): void { this.over.clear(); this.on.clear(); this.last = null; this.passage = null; }

  /**
   * The riding height around (x, y) for a rider there heading along `dir`; `points` are the wheel contacts. `onBridge`:
   * whether the way under him is tagged a bridge (undefined: not known), read only when there is no height to come from.
   */
  heightFn(surface: GroundSurface, x: number, y: number, dir: Vec2, points: readonly Vec2[], onBridge?: boolean): (x: number, y: number) => number {
    if (this.last && Math.hypot(x - this.last.x, y - this.last.y) > LEVEL_JUMP_M) this.reset();
    const all: Vec2[] = [[x, y], ...points], here = new Set<DeckSurface>(), from = this.last?.z;
    for (const [px, py] of all) for (const { deck, top, crossed } of surface.decksOver(px, py, dir)) {
      here.add(deck);
      const g = surface.streetUnder(deck, px, py) ? surface.groundBeside(px, py, undefined, new Set([...this.over, deck])) : surface.ground(px, py);
      if (this.over.has(deck)) { if (top - g < LEVEL_MERGE_M) this.over.delete(deck); continue; }
      if (this.on.has(deck)) continue;
      const above = from !== undefined ? top - from > LEVEL_STEP_M
        // No height to come from: the way's own tag where the deck stands over a street, else the heading.
        : surface.streetUnder(deck, px, py) && top - g > LEVEL_STEP_M && (onBridge === undefined ? crossed : !onBridge);
      (above ? this.over : this.on).add(deck);
    }
    for (const set of [this.over, this.on]) for (const deck of set) if (!here.has(deck)) set.delete(deck);
    // A covered passage's floor: kept while it runs on, entered only level.
    let along: Vec2 | null = null;
    const floor = surface.passageFloor(x, y, dir, true);
    if (floor === floor && (from === undefined || Math.abs(floor - from) <= LEVEL_STEP_M)) along = dir;
    else if (this.passage) { const kept = surface.passageFloor(x, y, this.passage, true); if (kept === kept) along = this.passage; }
    this.passage = along;
    return (px, py) => surface.heightOnLevel(px, py, this.over, along);
  }

  /** The pose he was given, for the next one to start from. */
  settle(x: number, y: number, z: number): void { this.last = { x, y, z }; }
}

/** The rider's height says nothing about ways this far from where he had it, metres (a step taken with no frame drawn). */
export const LEVEL_NEAR_M = 20;
/** What the road network asks of a way near the rider: its riding height at the contact, against his. */
export const WAY_STEP_M = 1.5;
/** Is a way at `wayZ` on the rider's level? Unknown heights pass. */
export const sameLevel = (wayZ: number, riderZ: number | null): boolean => riderZ === null || !(Math.abs(wayZ - riderZ) > WAY_STEP_M);
