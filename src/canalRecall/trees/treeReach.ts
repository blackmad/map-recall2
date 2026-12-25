/**
 * How far trees stand and which model each draws, by distance from the eye. Three models: `near` (all its leaves), `far`
 * (fewer, larger ones) and `speck` (one closed crown of some 80 triangles). Around each line both models are drawn and
 * share the screen's pixels between them, more of the next one with every metre, so a tree never changes at one moment:
 * the share follows the distance, not a clock. At the reach the last model thins out to nothing the same way.
 *
 * Before (2026-12-23): whole 48 m cells changed model in one frame, and trees began where the view box happened to end.
 */
/** [starts, whole, begins to go, gone], metres from the eye to the tree's foot. */
export type Band = [number, number, number, number];
export type TreeReach = { bands: [near: Band, far: Band, speck: Band]; reachM: number; /** Trees that cast a shadow. */ shadowM: number };

/** Middle of each change and half the width of its blend, metres. */
const DESKTOP = { near: 76, nearHalf: 7, far: 180, farHalf: 12, reach: 900, thin: 160 };
/** A phone holds the leafy model only close by. The blends are short: standing in one, the crown edge shows a fine grain. */
const TOUCH = { near: 34, nearHalf: 5, far: 120, farHalf: 10, reach: 650, thin: 120 };
/** The shadow box never reaches further than this from the eye (shadowFit.ts). */
const SHADOW_M = 450;
const BEFORE = -1e6;

/** What this page asks for: `?treeNear=<metres>` moves the first line, `(pointer: coarse)` takes the phone's distances. */
export function treeReachHere(search?: string, g: any = globalThis): TreeReach {
  let nearM: number | null = null, touch = false;
  try { const v = new URLSearchParams(search ?? g.location?.search ?? '').get('treeNear'); if (v && Number(v) >= 0) nearM = Number(v); } catch { /* no page */ }
  try { touch = !!g.matchMedia?.('(pointer: coarse)')?.matches; } catch { /* no page */ }
  return treeReach(touch, nearM);
}

/** `nearM` moves the first line (`?treeNear=`). */
export function treeReach(touch: boolean, nearM: number | null = null): TreeReach {
  const d = touch ? TOUCH : DESKTOP, n = nearM ?? d.near, nh = Math.min(d.nearHalf, n), f = Math.max(d.far, n + nh + d.farHalf);
  return {
    bands: [[BEFORE, BEFORE + 1, n - nh, n + nh], [n - nh, n + nh, f - d.farHalf, f + d.farHalf], [f - d.farHalf, f + d.farHalf, d.reach - d.thin, d.reach]],
    reachM: d.reach, shadowM: SHADOW_M,
  };
}

/** From a street eye the reach is as set; it grows with the square of the eye's height, past the haze before the view is from the air. */
export const STREET_EYE_M = 30;
export const reachScale = (eyeHeightM: number): number => Math.max(1, eyeHeightM / STREET_EYE_M) ** 2;

/** The bands are set for the rider's own view, 65 degrees high (engine/fpsCamera.ts). */
export const STREET_FOCAL = 1 / Math.tan(65 * Math.PI / 360);
/** The focal length (1 / tan of half the vertical view) of a clip matrix over a frame scaled evenly. */
export const focalOf = (e: ArrayLike<number>): number => Math.hypot(e[1], e[5], e[9]) / (Math.hypot(e[3], e[7], e[11]) || 1);

const smooth = (a: number, b: number, d: number): number => { const t = Math.min(1, Math.max(0, (d - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The share of its pixels a model draws at `d` metres (what BAND_DISCARD does). The three add up to 1 within the reach. */
export const bandShare = (b: Band, d: number): number => smooth(b[0], b[1], d) - smooth(b[2], b[3], d);

/** GLSL: the pixels of one screen-door pattern below `in` and not below `out` are this model's; its neighbours take the rest. */
export const BAND_VERT_DECL = 'varying float vTreeDist;\n';
export const BAND_VERT = '\nvTreeDist = length((modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz);\n';
export const BAND_FRAG_DECL = 'uniform vec4 treeBand;\nvarying float vTreeDist;\n';
export const BAND_DISCARD = '\n{ float tbHash = fract(dot(floor(gl_FragCoord.xy), vec2(0.754877666, 0.569840296)));'
  + ' if (tbHash >= smoothstep(treeBand.x, treeBand.y, vTreeDist) || tbHash < smoothstep(treeBand.z, treeBand.w, vTreeDist)) discard; }\n';
