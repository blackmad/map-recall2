// Screen pins and labels for points behind the eye (feedback 6297869b, lane fps-view-20261128: "in fps mode, it's
// showing pins for things behind me"). The world view's projector marks a point behind the camera or past the far
// plane `offView` (engine/ownWorldView.ts projectWorld): its x/y are a mirrored projection, so a canvas pin drawn
// there names a place behind the rider. From the chase camera nothing is behind the eye; in first person half the
// city is. `?offViewPins=0` draws them as before (mirrored).

/** A canvas point from `camera.worldToScreen`, with the projector's behind-the-eye mark. */
export type ScreenPointMaybeOff = { x: number; y: number; offView?: boolean };

let cached: boolean | null = null;
/** True when `p` must not be drawn: behind the eye (or past the far plane), unless `?offViewPins=0`. */
export function hidesOffView(p: ScreenPointMaybeOff | null | undefined, search?: string): boolean {
  if (!p?.offView) return false;
  if (search !== undefined) return new URLSearchParams(search).get('offViewPins') !== '0';
  if (cached === null) {
    try { cached = new URLSearchParams(globalThis.location?.search ?? '').get('offViewPins') !== '0'; } catch { cached = true; }
  }
  return cached;
}
