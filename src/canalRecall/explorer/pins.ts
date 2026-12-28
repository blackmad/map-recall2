/** A pin the map drew near a tap: its model and where it stands on screen. */
export interface PinHit { id: string; x: number; y: number }

/**
 * The pin a tap means: the nearest one, not the one drawn on top. In a dense street several pins lie within a
 * finger's width, and the top one used to win: tapping the Westerkerk opened Westermarkt 1-17 beside it.
 */
export function tappedPin(tap: { x: number; y: number }, hits: readonly PinHit[]): PinHit | null {
  let best: PinHit | null = null, nearest = Infinity;
  for (const hit of hits) {
    const d = Math.hypot(hit.x - tap.x, hit.y - tap.y);
    if (d < nearest) { nearest = d; best = hit; }
  }
  return best;
}
