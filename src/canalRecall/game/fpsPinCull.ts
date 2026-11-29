// First-person screen pins only for places the rider can see (feedback 6297869b, lane r23-a 2026-11-29: "in fps mode,
// it's showing pins for things behind me"; Van Baerlestraat 70, pins for the Stedelijk, the Concertgebouw, the Van Gogh
// Museum and the Ravensbrück memorial printed on the shopfronts across the street).
//
// Three rules, in this order, for a Free Ride place pin while the first-person view is drawn:
// - behind the eye: the projector marks the point `offView` (game/offView.ts, `?offViewPins=0`);
// - outside the view cone: the pin's anchor is off the screen (freeRide.ts layoutMarkers drops it);
// - behind a building: the engine's sightline test (engine/labelOcclusion.ts, the same footprint walk the engine's own
//   POI labels use) from the place's frontage, 1.5 m up, to the eye. A nearer building that rises above the line hides
//   the pin. The test has its own hysteresis (the margin flips with the last verdict), and a verdict is kept for
//   PIN_SIGHT_TTL_MS so the pins do not walk every sightline every frame.
// From the chase camera nothing changes: the pins float over the roofs as before. `?fpsPinCull=0` turns the
// sightline rule off.

/** How long a sightline verdict is reused (ms). */
export const PIN_SIGHT_TTL_MS = 250;

let cached: boolean | null = null;
/** False with `?fpsPinCull=0`. */
export function fpsPinCullOn(search?: string): boolean {
  if (search !== undefined) return new URLSearchParams(search).get('fpsPinCull') !== '0';
  if (cached === null) {
    try { cached = new URLSearchParams(globalThis.location?.search ?? '').get('fpsPinCull') !== '0'; } catch { cached = true; }
  }
  return cached;
}

/** The world view's sightline test for a pin, by key and world px; null: unknown (no footprints yet). */
export type PinSightTest = (key: string, worldX: number, worldY: number) => boolean | null;

/** Per-key verdicts reused for PIN_SIGHT_TTL_MS; unknown verdicts are not hidden and not cached. */
export class PinSightCache {
  private readonly verdicts = new Map<string, { hidden: boolean; at: number; x: number; y: number }>();
  constructor(private readonly ttlMs = PIN_SIGHT_TTL_MS) {}

  /** Whether the pin at (x, y) is hidden behind a building, asking `test` at most once a TTL per key. */
  hidden(key: string, x: number, y: number, now: number, test: PinSightTest): boolean {
    const v = this.verdicts.get(key);
    if (v && now - v.at < this.ttlMs && v.x === x && v.y === y) return v.hidden;
    const hidden = test(key, x, y);
    if (hidden === null) { this.verdicts.delete(key); return false; }
    this.verdicts.set(key, { hidden, at: now, x, y });
    return hidden;
  }

  /** Leaving first person: the next entry tests afresh. */
  clear(): void { this.verdicts.clear(); }
}

/**
 * Whether a first-person pin is drawn: `fps` (the first-person view is drawn this frame), `on` (fpsPinCull), and the
 * sightline verdict. Chase view, the switch off or no test: always drawn.
 */
export function fpsPinShown(opts: { fps: boolean; on: boolean; key: string; x: number; y: number; now: number; cache: PinSightCache; test: PinSightTest | null }): boolean {
  if (!opts.fps || !opts.on || !opts.test) return true;
  return !opts.cache.hidden(opts.key, opts.x, opts.y, opts.now, opts.test);
}
