// Street-chunk walls at the sunny look's exposure. Pure.
//
// Why (docs/chunk-brightness-20261016.md, 2026-10-16): with `?streetChunks=1` the block-face chunks drew their walls at
// 0.56-0.73 of their photo strip and 1.47 on Bilderdijkstraat 135-153. Decomposed on the five measured faces:
//   chunk / photo = (drawn head-on / strip wall) x (light on that wall) x (exposure gain, missing)
// - drawn head-on / strip wall (0.86-1.44 in sRGB): the authoring loop matches cell x cityTint(palette.brick) to the
//   rectified strip (scripts/block-face/review.ts wall-colour check), so a chunk wall facing the light IS the strip's
//   colour at the strip's own exposure; a few faces were lifted by eye over a dark capture;
// - light: every measured view of the four dark faces looks at a shade side (95-146 degrees off the sun's azimuth);
//   the sunny rig lights a shade side at 0.41 of a sun side in linear light, a white Lambert drew 171/255 there (and
//   244/255 on the sun-side Bilderdijkstraat wall);
// - the missing gain: per-house measured walls are normalised from their crop's white to a sunlit white
//   (sunny.ts `sunlitMeasuredWall`), but chunk walls carry no `tintSource`, so they took the city brick path
//   (cityWallTint, no exposure record) and drew the overcast reading.
// The fix brings every chunk wall to its photo colour normalised to sunlight: the drawn colour times
//   measuredWallGain(strip white) x stripOverDrawn
// in linear light, both measured per chunk on its strip by scripts/look/build-chunk-wall-exposure.ts. The shade side
// then draws SUNNY_SHADE_RATIO of that (0.55 since 2026-10-16; the rig, as for every other wall).

import { FALLBACK_WALL_GAIN } from './measuredWhitePoints.js';
import { measuredWallGain, scaleLinear, sceneLookFrom, type SceneLook, type WhitePoint } from './sunny.js';
import { CHUNK_WALL_EXPOSURE_DATA } from './chunkWallExposureData.js';

/** What a model's photo-matched walls were matched under (look/chunkWallExposureData.ts). */
export interface WallExposure {
  /** Raw light-trim white of the photo (sRGB bytes or hex); null = not recorded (FALLBACK_WALL_GAIN). */
  readonly white: WhitePoint | null;
  /** Photo wall over the drawn wall, linear light; null = not measured (1). */
  readonly stripOverDrawn: number | null;
}

/** Bounds of a chunk's wall gain (linear): beyond these the strip measurement is a bad reference, not a wall. */
export const CHUNK_WALL_GAIN_RANGE: readonly [number, number] = [0.4, 2.5];

/** Slots that are the photo-matched wall itself: brick and its accent courses, and rendered (stucco) walls. */
export const PHOTO_MATCHED_SLOTS: readonly string[] = ['brick', 'accent', 'stucco'];

/**
 * The strip-over-drawn ratios the gain trusts: the block-face batch installer's gate (blockFace/batchInstall.ts
 * BATCH_GATES.stripOverDrawn). Outside it the strip wall is not a reference for the brick and the ratio is not applied
 * (the chunk keeps its strip white's gain alone). Lane row-palette-tone-20261212: over 396 unmeasured fronts read off
 * the city panoramas at eye level (scripts/look/unmeasured-wall-survey.ts), the drawn wall over the panorama wall
 * rose with the applied ratio (median 0.64 under gain 0.9, 1.43 at the 2.5 clamp): the ratio moved walls away from
 * their photos. 79 of 221 chunks carried one outside the gate (29 above: the Zaanhof strips, sunlit past their trim
 * white, read 3.35 and drew the dark brown-red brick peach). Without it 41 of the 54 faces read moved closer to their
 * panoramas, 13 further; the median front went 0.88 -> 0.94 of its panorama, the spread (sd of log) 0.312 -> 0.278.
 */
export const CHUNK_STRIP_RATIO_TRUSTED: readonly [number, number] = [0.8, 1.25];

/** The strip-over-drawn ratio applied to a chunk's walls: its record inside CHUNK_STRIP_RATIO_TRUSTED, else 1. */
export function appliedStripRatio(exposure: WallExposure | null | undefined): number {
  const r = exposure?.stripOverDrawn;
  return r == null || r < CHUNK_STRIP_RATIO_TRUSTED[0] || r > CHUNK_STRIP_RATIO_TRUSTED[1] ? 1 : r;
}

/** Linear gain on a chunk's walls: to a sunlit white, and from the authored colour to its strip's (a trusted ratio only). */
export function chunkWallGain(exposure: WallExposure | null | undefined): number {
  const g = (exposure?.white ? measuredWallGain(exposure.white) : FALLBACK_WALL_GAIN) * appliedStripRatio(exposure);
  return Math.max(CHUNK_WALL_GAIN_RANGE[0], Math.min(CHUNK_WALL_GAIN_RANGE[1], g));
}

/** The exposure a chunk (chunks.json `name`) was matched under; a chunk without a strip has none recorded. */
export function chunkWallExposure(name: string): WallExposure {
  return CHUNK_WALL_EXPOSURE_DATA[name] ?? { white: null, stripOverDrawn: null };
}

/**
 * Slots of a GLB wall with no exposure record (recipe houses, large recipes, landmarks) that take the generic walls'
 * sunlit gain: brick and its accent courses. Issue #73 ("dark, dour"): a generic extrusion draws its wall tint x
 * FALLBACK_WALL_GAIN in the sunny look (sunny.ts `litFacadeWallGain`) and a chunk without a strip does too, but an
 * unmeasured GLB brick drew the same tint without it, ~5 luma darker for the same hex (1,338 unmeasured brick
 * materials over the installed GLBs, median tint luma 113 -> 118). Stucco, stone and paint are not lifted: a white
 * render or white stone must not wash out.
 */
export const UNRECORDED_GAIN_SLOTS: readonly string[] = ['brick', 'accent'];

/**
 * A photo-matched wall's tint under a look: `drawnHex` is the tint the look draws it with (after cityTint), scaled in
 * linear light by `chunkWallGain` in the sunny look. With no exposure record (a GLB that is not a street chunk), its
 * unmeasured brick and accent take FALLBACK_WALL_GAIN like a generic wall (UNRECORDED_GAIN_SLOTS). Other slots, a
 * measured tint (it carries its own white, sunny.ts `sceneSlotHex`) and the legacy look keep `drawnHex`.
 */
export function photoMatchedWallTint(slot: string, drawnHex: string, exposure: WallExposure | null | undefined, source?: string | null, look: SceneLook = sceneLookFrom()): string {
  if (look !== 'sunny' || source === 'measured') return drawnHex;
  if (!exposure) return UNRECORDED_GAIN_SLOTS.includes(slot) ? scaleLinear(drawnHex, FALLBACK_WALL_GAIN) : drawnHex;
  if (!PHOTO_MATCHED_SLOTS.includes(slot)) return drawnHex;
  return scaleLinear(drawnHex, chunkWallGain(exposure));
}
