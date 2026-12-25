// Which way a waste container's opening looks, from street photos (lane street-realism, 2026-12-23). Pure.
/** What one photo says: the direction from the container to the camera, the cosine and sine of the opening's angle from it (ccw), and how sure it is that a container is there. */
export interface Look { back: number; cos: number; sin: number; there: number }
/**
 * The direction (radians ccw from east) of the four square to `axis` that the photos agree on; null when they are unsure or
 * contradict each other.
 */
export function facing(axis: number, looks: readonly Look[]): number | null {
  let x = 0, y = 0, n = 0;
  for (const l of looks) { if (l.there < 0.5) continue; const m = Math.hypot(l.cos, l.sin); if (m < 0.35) continue; const a = l.back + Math.atan2(l.sin, l.cos), w = Math.min(1, m); x += Math.cos(a) * w; y += Math.sin(a) * w; n++; }
  if (!n || Math.hypot(x, y) / n < 0.45) return null;
  const want = Math.atan2(y, x);
  return axis + Math.round((want - axis) / (Math.PI / 2)) * Math.PI / 2;
}
