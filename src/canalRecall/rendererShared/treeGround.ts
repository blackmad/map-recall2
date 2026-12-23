/**
 * The ground under the inventory trees, and what to do while it is not known.
 *
 * The own ground answers `undefined` for a place whose relief has not loaded. Trees placed then stood at 0 m (NAP), 2 m
 * over the Vondelpark, and stayed there: the relief can land after the last ground revision, and only a revision made
 * them read it again (random views 2026-12-22). Now an unknown place takes the last height read (a neighbour's), and
 * when it is within NEAR_M of the rider the layer asks again every RETRY_MS until it is known.
 */
export const NEAR_M = 400;
export const RETRY_MS = 600;
/** Asked this often in a row without one new answer, the relief is not coming (it failed to load): stop until a revision. */
export const MAX_TRIES = 100;

export type GroundBase = (p: [number, number]) => number | undefined;

export class TreeGround {
  /** Places near the rider whose ground was not known, since the last `begin`. */
  missing = 0;
  private last = 0;
  private tries = 0;
  private dueAt = Infinity;
  /** A reader for one pass over the trees; `centre` is the rider (lng/lat), or null: every unknown place counts. */
  reader(gb: GroundBase, centre: { lng: number; lat: number } | null): (lng: number, lat: number) => number {
    const kx = 111_320 * Math.cos((52.37 * Math.PI) / 180);
    return (lng, lat) => {
      const h = gb([lng, lat]);
      if (h !== undefined && Number.isFinite(h)) return (this.last = h);
      if (!centre || Math.hypot((lng - centre.lng) * kx, (lat - centre.lat) * 111_320) < NEAR_M) this.missing++;
      return this.last;
    };
  }
  /** A new pass over every tree starts: count afresh. */
  begin(): void { this.missing = 0; }
  /** New relief may have landed: the tries start over. */
  revised(): void { this.tries = 0; }
  /** After a pass, or after placing trees: when to read again. Milliseconds from `now`, or null (all known, or a read is due already). */
  retryIn(now: number): number | null {
    if (!this.missing) { this.tries = 0; this.dueAt = Infinity; return null; }
    if (this.dueAt !== Infinity || this.tries >= MAX_TRIES) return null;
    this.tries++; this.dueAt = now + RETRY_MS;
    return RETRY_MS;
  }
  /** The asked-for read runs. */
  fired(): void { this.dueAt = Infinity; }
  /** Trees near the rider stand on ground that is not known yet. */
  get waiting(): boolean { return this.missing > 0 && this.tries < MAX_TRIES; }
}
