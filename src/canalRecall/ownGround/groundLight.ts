// How bright the light rig draws flat ground, and the gain that undoes it (pure).
//
// The own ground is lit by the shared rig (rendererShared/lightRig.ts): a
// level surface in full sun receives the sun at its elevation plus the whole
// sky, and three's Lambert divides by π. Under the default rig that is 0.83 of
// the albedo in linear luminance (≈ 0.92 in sRGB), and 0.66 in cast shadow, so
// every ground colour drew darker than its palette value, while the basemap
// beyond the resident ring (basemapPalette.ts) and the legacy ground draw
// their palette flat. The user's "city too dark" (live play 2026-10-14) was
// mostly this plus a near-black asphalt prior.
//
// `FLAT_GROUND_GAIN` is the scalar (luminance, not per channel, so the sun's
// warmth stays) that makes a level, sunlit ground surface draw exactly its
// palette luminance. Buildings, trees and vehicles are not touched: their
// calibration (docs/LOOK.md §Parity) is against the rig as it is.

import { activeLightRig, SHADOW_FILL, type LightRigOptions } from '../rendererShared/lightRig.js';
import { LIVELY_LIGHTS, lightLookFrom, livelyTone } from '../rendererShared/livelyLight.js';

const srgbToLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const linearToSrgb = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
const hexLinear = (hex: string): [number, number, number] => {
  const h = hex.replace('#', '');
  return [0, 2, 4].map(i => srgbToLinear(parseInt(h.slice(i, i + 2), 16) / 255)) as [number, number, number];
};
const Y = (c: readonly number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/**
 * Linear-RGB factor the rig applies to the albedo of an upward-facing surface
 * (three.js: direct sun `colour × intensity × cos(zenith)` plus hemisphere sky
 * `skyColour × intensity`, both × 1/π). `sunShare` is the share of the sun that
 * reaches it (1 in sun, `SHADOW_FILL` in cast shadow).
 */
export function flatGroundLight(rig: Required<LightRigOptions> = activeLightRig(), sunShare = 1): [number, number, number] {
  const sun = hexLinear(rig.sunColour), up = hexLinear(rig.skyColour), down = hexLinear(rig.groundColour);
  // A leaned sky (livelyLight.ts) shows level ground a little of its lower half; straight up, w is 1.
  const w = 0.5 + 0.5 / Math.hypot(1, rig.skyLean), sky = up.map((v, i) => v * w + down[i] * (1 - w));
  const cosZ = Math.sin((rig.sunElevationDeg * Math.PI) / 180);
  return [0, 1, 2].map(i => (sun[i] * rig.sunIntensity * cosZ * sunShare + sky[i] * rig.skyIntensity) / Math.PI) as [number, number, number];
}

/** Luminance of `flatGroundLight` (linear). */
export const flatGroundLuminance = (rig: Required<LightRigOptions> = activeLightRig(), sunShare = 1) => Y(flatGroundLight(rig, sunShare));

/** Scalar gain on ground materials so a level sunlit surface draws its palette luminance (under the page's rig: `?look=`). */
export const FLAT_GROUND_GAIN = 1 / flatGroundLuminance();
/** The gain under a given rig (tests, before/after). */
export const flatGroundGain = (rig: Required<LightRigOptions>) => 1 / flatGroundLuminance(rig);

/** sRGB value (0–255) a grey palette value `v` draws at on level ground, in sun or cast shadow, with a material gain. */
export function drawnGrey(v: number, gain = 1, shadow = false): number {
  const lit = flatGroundLuminance(activeLightRig(), shadow ? SHADOW_FILL : 1) * gain;
  return Math.min(255, 255 * linearToSrgb(Math.min(1, srgbToLinear(v / 255) * lit)));
}

/** The colour (sRGB 0–255) level sunlit ground of tone `c` reaches the screen in: rig, gain and the livelier light's tone curve. */
export function drawnTone(c: readonly number[], search?: string): [number, number, number] {
  const light = lightLookFrom(search), rig = activeLightRig(search), on = flatGroundLight(rig), gain = flatGroundGain(rig);
  const lit = [0, 1, 2].map(i => srgbToLinear(c[i] / 255) * on[i] * gain);
  return (light === 'today' ? lit : livelyTone(lit, LIVELY_LIGHTS[light])).map(v => Math.min(255, 255 * linearToSrgb(Math.min(1, v)))) as [number, number, number];
}

/**
 * Ground layers that keep the lift of the Bright light. `FLAT_GROUND_GAIN` undoes the rig but not the tone curve after it
 * (exposure 1.35), so since 2026-12-22 every tone drew lighter than its palette value. On the sunlit surfaces of 45 places
 * on the city's aerial photo (2026-12-23, scripts/own-ground/measure-surface-tones.ts) asphalt has luma 156 to 175, road
 * clinker and paving about 150 and grass about 117: road look B's asphalt and clinker (95 and 107) are under that and stay lifted, with the
 * paint and rails on them; water is matched to photos of its own. The pavings read off street photos (paving-v1) stay
 * lifted too: their scans were tuned beside panoramas as the lifted light draws them.
 */
const KEEPS_LIFT: ReadonlySet<string> = new Set(['asphalt', 'klinker', 'parking', 'paint', 'tram', 'track', 'ballast', 'water', 'pond', 'klinkerRun', 'pavingTile', 'pavingSett', 'pavingSlab', 'pavingPentagon']);
export const keepsLift = (layer: string): boolean => KEEPS_LIFT.has(layer);

/**
 * The tone (sRGB 0–255) to give a ground material so that level ground in the sun draws `c`. Without it the paving
 * (200,195,186) drew 236,225,209, nearly white, cycle red a salmon pink and lawns lime. `c` itself without a tone curve.
 */
export function litTone(c: readonly number[], search?: string): [number, number, number] {
  if (lightLookFrom(search) === 'today') return [c[0], c[1], c[2]];
  const want = c.map(v => srgbToLinear(v / 255));
  let t = [...want];
  for (let i = 0; i < 24; i++) {
    const got = drawnTone(t.map(v => 255 * linearToSrgb(v)), search);
    t = t.map((v, k) => want[k] === 0 ? 0 : v * want[k] / srgbToLinear(got[k] / 255));
  }
  return t.map(v => 255 * linearToSrgb(v)) as [number, number, number];
}
/** Linear factors that take a material drawn in tone `c` to `litTone(c)`. */
export function litGain(c: readonly number[], search?: string): [number, number, number] {
  const t = litTone(c, search);
  return [0, 1, 2].map(i => (c[i] > 0 ? srgbToLinear(t[i] / 255) / srgbToLinear(c[i] / 255) : 1)) as [number, number, number];
}
