// Resolution-independent windows (lane R2-A, #228): the facade shader draws window frames, glass and muntins
// analytically from a per-layer window table (look/windowTable.ts) instead of only sampling the painted 256 px cell,
// and a debug view of the facade tier (`?cellDebug=rho`). Pure strings and flags; look/cityLook.ts installs them.
//
// User shots (map-recall2-screenshots engine/2026-11-06-user-shots/): S2 Da Costakade "windows and trim look fuzzy",
// S3 the 1962 Weesperstraat slab "moving stripes over its window grid while the camera moves".
import { cityGlassGlsl, glassStops } from './cityGlass.ts';
import { windowRecessOn } from './windowRecess.ts';
import { BAR_HALF, REVEAL } from './clearWindows.ts';
import { accentGlsl } from './maskPacking.ts';
import { PHOTO_WALL_CELL_MEAN } from './palette.ts';

/**
 * `?cellDebug=rho`: paint the facade tier's texels-per-pixel (and its far blend) as flat classes, for the histogram.
 * `?cellDebug=under` (lane R3-D #233, needs the anisotropy-aware tier): the same colours binned by `under`, the footprint
 * along the wall over what the anisotropic filter covers (roofTier.ts), see CELL_UNDER_CLASS_NAMES.
 */
export type CellDebug = 'rho' | 'under' | null;

/**
 * The classes the rho view paints (sRGB bytes), in the order the histogram reports them. `rho` is texels per
 * framebuffer pixel of the cell sample (roofTier.ts FACADE_TIER_GLSL); `far` the tier's mean-colour blend.
 */
export const CELL_DEBUG_CLASSES = [
  { name: 'magnified (rho < 1)', rgb: [255, 0, 0] },
  { name: 'rho 1-2', rgb: [255, 255, 0] },
  { name: 'rho 2-4', rgb: [0, 255, 0] },
  { name: 'rho 4-8', rgb: [0, 255, 255] },
  { name: 'rho 8-16', rgb: [0, 0, 255] },
  { name: 'rho 16-tier', rgb: [255, 128, 0] },
  { name: 'tier far > 0', rgb: [255, 0, 255] },
  { name: 'depth-fade far > 0 (tier 0)', rgb: [255, 255, 255] },
  // Lane R3-D (#233): with the anisotropy-aware tier, 'tier far' is the flatten on the effective footprint and this the
  // fade where the filter undersamples along the wall.
  { name: 'under fade > 0', rgb: [128, 0, 255] },
  { name: 'roof layer', rgb: [128, 128, 128] },
] as const;
/** `?cellDebug=under`: what each class colour means there (same colours, binned by `under` instead of `rho`). */
export const CELL_UNDER_CLASS_NAMES = ['under < 0.5', 'under 0.5-0.75', 'under 0.75-1', 'under 1-1.5', 'under 1.5-2', 'under >= 2', 'tier flatten > 0', 'depth-fade far > 0 (tier 0)', 'under fade > 0 (unused)', 'roof layer'] as const;
/** Classes that are facade pixels (the histogram's denominator): all but the roof. */
export const CELL_DEBUG_FACADE_CLASSES = CELL_DEBUG_CLASSES.length - 1;

/**
 * Table shape, shared with look/windowTable.ts (which imports these, so the shader strings do not pull the bay painter
 * into every bundle that carries cityLook.ts). `SDF_BAY_PX` is bayTextures.ts BAY_PX (pinned by windowTable.test.ts).
 */
export const WINDOW_TABLE_MAX = 3;
export const WINDOW_TABLE_WIDTH = 16;
export const SDF_BAY_PX = 520;
const BAY_PX_GLSL = SDF_BAY_PX.toFixed(1), WINDOW_MAX_GLSL = String(WINDOW_TABLE_MAX);
const v3 = (rgb: readonly number[]) => `vec3(${rgb.map(c => (c / 255).toFixed(4)).join(', ')})`;

/** GLSL: the debug colour of the last cellTierSample (needs CELL_TIER_PROBE and `roofLayers`). */
export const CELL_DEBUG_GLSL = /* glsl */ `
#ifdef CELL_DEBUG_RHO
vec3 cellDebugColour(float layer) {
  if (roofLayers.x >= 0.0 && layer > roofLayers.x - 0.5 && layer < roofLayers.y - 0.5) return ${v3(CELL_DEBUG_CLASSES[9].rgb)};
#if defined(CELL_TIER_ANISO) && defined(CELL_DEBUG_UNDER)
  if (cellFarFlat > 0.001) return ${v3(CELL_DEBUG_CLASSES[6].rgb)};
  if (cellFarTier <= 0.001 && cellFar > 0.001) return ${v3(CELL_DEBUG_CLASSES[7].rgb)};
  if (cellUnder < 0.5) return ${v3(CELL_DEBUG_CLASSES[0].rgb)};
  if (cellUnder < 0.75) return ${v3(CELL_DEBUG_CLASSES[1].rgb)};
  if (cellUnder < 1.0) return ${v3(CELL_DEBUG_CLASSES[2].rgb)};
  if (cellUnder < 1.5) return ${v3(CELL_DEBUG_CLASSES[3].rgb)};
  if (cellUnder < 2.0) return ${v3(CELL_DEBUG_CLASSES[4].rgb)};
  return ${v3(CELL_DEBUG_CLASSES[5].rgb)};
#else
#ifdef CELL_TIER_ANISO
  if (cellFarFlat > 0.001) return ${v3(CELL_DEBUG_CLASSES[6].rgb)};
  if (cellFarUnder > 0.001) return ${v3(CELL_DEBUG_CLASSES[8].rgb)};
#else
  if (cellFarTier > 0.001) return ${v3(CELL_DEBUG_CLASSES[6].rgb)};
#endif
  if (cellFar > 0.001) return ${v3(CELL_DEBUG_CLASSES[7].rgb)};
  if (cellRho < 1.0) return ${v3(CELL_DEBUG_CLASSES[0].rgb)};
  if (cellRho < 2.0) return ${v3(CELL_DEBUG_CLASSES[1].rgb)};
  if (cellRho < 4.0) return ${v3(CELL_DEBUG_CLASSES[2].rgb)};
  if (cellRho < 8.0) return ${v3(CELL_DEBUG_CLASSES[3].rgb)};
  if (cellRho < 16.0) return ${v3(CELL_DEBUG_CLASSES[4].rgb)};
  return ${v3(CELL_DEBUG_CLASSES[5].rgb)};
#endif
}
#endif`;

/** Classify one sRGB pixel to a debug class index (nearest within `tolerance` Manhattan), or -1 (not a facade). */
export function cellDebugClass(r: number, g: number, b: number, tolerance = 60): number {
  let best = -1, bestD = tolerance;
  CELL_DEBUG_CLASSES.forEach((c, i) => {
    const d = Math.abs(r - c.rgb[0]) + Math.abs(g - c.rgb[1]) + Math.abs(b - c.rgb[2]);
    if (d < bestD) { bestD = d; best = i; }
  });
  return best;
}

/** Histogram of the debug classes inside `rect` (fractions) of an RGB(A) frame, rows from the top. */
export function cellDebugHistogram(data: ArrayLike<number>, width: number, height: number, channels: number, rect = { x0: 0, y0: 0, x1: 1, y1: 1 }): { counts: number[]; facade: number; share: number[] } {
  const counts = CELL_DEBUG_CLASSES.map(() => 0);
  const X0 = Math.floor(rect.x0 * width), X1 = Math.ceil(rect.x1 * width), Y0 = Math.floor(rect.y0 * height), Y1 = Math.ceil(rect.y1 * height);
  for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
    const o = (y * width + x) * channels, k = cellDebugClass(data[o], data[o + 1], data[o + 2]);
    if (k >= 0) counts[k]++;
  }
  // Roof pixels are not facade pixels: the shares are over the facade classes.
  const facade = counts.slice(0, CELL_DEBUG_FACADE_CLASSES).reduce((s, v) => s + v, 0);
  return { counts, facade, share: counts.map((c, i) => (i < CELL_DEBUG_FACADE_CLASSES && facade ? c / facade : 0)) };
}

function pageParam(param: string): string | null {
  try {
    return typeof URLSearchParams === 'function' ? new URLSearchParams((globalThis as { location?: { search?: string } }).location?.search ?? '').get(param) : null;
  } catch { return null; }
}

/** `?cellDebug=rho` (or `window.__canalRecallCellDebug = 'rho'`). Off by default. */
export function cellDebugMode(): CellDebug {
  const g = globalThis as Record<string, unknown>;
  const asked = g.__canalRecallCellDebug ?? pageParam('cellDebug');
  return asked === 'rho' || asked === 'under' ? asked : null;
}

/**
 * `?windowSdf=1` / `?windowSdf=0` (or `window.__canalRecallWindowSdf = true | false`). Unasked, desktop follows
 * WINDOW_SDF_DESKTOP_DEFAULT and touch WINDOW_SDF_TOUCH_DEFAULT. Desktop flipped on 2026-11-07 after a quiet
 * GPU-timer read on cf0f9d02e (6 alternating runs, DPR 2: dam painted 4.98 ms vs sdf 3.98, westerkerk 4.64 vs 4.43,
 * cost under the noise floor; lapVar +13 % at the user's S2 pose). Touch stays off until the user's iPhone has been
 * measured (the emulated profile read +1.6 ms at Dam); `?windowSdf=1` is the phone try-URL.
 */
export function windowSdfEnabled(touch = false): boolean {
  const g = globalThis as Record<string, unknown>;
  const asked = g.__canalRecallWindowSdf ?? pageParam('windowSdf');
  if (asked === false || asked === '0' || asked === 'false' || asked === 'off') return false;
  if (asked === true || asked === '1' || asked === 'true' || asked === 'on') return true;
  return touch ? WINDOW_SDF_TOUCH_DEFAULT : WINDOW_SDF_DESKTOP_DEFAULT;
}
export const WINDOW_SDF_DESKTOP_DEFAULT = true;
/** Touch tier default (the brief: on only if the iPhone GPU cost holds; the emulated profile is not the phone's GPU). */
export const WINDOW_SDF_TOUCH_DEFAULT = false;

/**
 * Far windows (lane far-windows-20261114, user note 8f03bc60 "can we really not get more detail (windows) at this draw
 * distance?", chase at z17.86 pitch 75 over the Westerdok): windows no longer leave with the depth fade's facade-detail
 * blend (look/depthFade.ts DEPTH_FADE_DETAIL_*, 250 to 600 m from the eye at that pose), only with the screen-footprint
 * tier (roofTier.ts cellTier, texels per device pixel, the rule that already keeps sub-4 px windows from stippling).
 * - Looks with analytic windows (photo, procedural; `windowSdf` on): the depth fade still flattens the painted cell
 *   (brick, trim) under them; only the box-filtered frames and glass outlast it (they also have their own size fade).
 * - Looks with painted windows only (storybook: the drawn look has no window table): the cell keeps its detail
 *   until the footprint tier flattens it.
 * The haze and desaturation of the depth fade are unchanged. No geometry, texture or uniform: one define (FAR_WINDOWS)
 * on the facade chunk programs. Faces with degenerate UVs (the far tier's SHL1 prisms, UV 0) keep the depth-fade blend,
 * so they never draw one texel across a whole wall.
 *
 * `?farWindows=1|0` (or `window.__canalRecallFarWindows = true | false`); unasked, desktop FAR_WINDOWS_DESKTOP_DEFAULT,
 * touch FAR_WINDOWS_TOUCH_DEFAULT (unmeasured on the phone; its 128 px cells and DPR 3 flatten sooner anyway).
 */
export const FAR_WINDOWS_DESKTOP_DEFAULT = true;
export const FAR_WINDOWS_TOUCH_DEFAULT = false;
export function farWindowsEnabled(touch = false): boolean {
  const g = globalThis as Record<string, unknown>;
  const asked = g.__canalRecallFarWindows ?? pageParam('farWindows');
  if (asked === false || asked === '0' || asked === 'false' || asked === 'off') return false;
  if (asked === true || asked === '1' || asked === 'true' || asked === 'on') return true;
  return touch ? FAR_WINDOWS_TOUCH_DEFAULT : FAR_WINDOWS_DESKTOP_DEFAULT;
}

/**
 * The CPU twin of the analytic windows' weight before their size fade (`1.0 - cellFar`, roofTier.ts FACADE_TIER_GLSL):
 * `tierFar` the screen-footprint tier's blend, `depthDetail` the depth fade's (look/depthFade.ts depthFadeDetail),
 * `rho` the cell's texels per pixel (0 on a face with degenerate UVs).
 */
export function farWindowWeight(tierFar: number, depthDetail: number, rho: number, farWindows: boolean): number {
  const far = Math.max(tierFar, depthDetail);
  return 1 - (farWindows && rho > 0 ? tierFar : far);
}

/** The pixel footprint the edges are filtered over, in pixels (1 = a box exactly one pixel wide). Round two's shader. */
export const WINDOW_SDF_FOOTPRINT = 1.25;
/**
 * On-screen opening size (px, the smaller axis) over which the analytic window fades in from the painted cell. Measured
 * at hand-back: [5, 10] removed the S3 flicker excess but also every S2 gain; [2.5, 5] keeps about two thirds of the S2
 * gain; no fade (v1) the most S2 gain and the most S3 flicker. Round two's shader.
 */
export const WINDOW_SDF_FADE_PX = [2.5, 5] as const;

/**
 * Band-limited windows (lane R3-B #231, `?windowSdfBand=0` restores round two's shader in the same program): every
 * feature keeps a minimum screen width with energy-conserving coverage (look/windowSdf.ts `bandFrameWeight`, the rail
 * stripes' rule in ownGround/railStripes.ts), so a sub-pixel frame or bar no longer flickers between 0 and 1 coverage
 * as the pixel grid slides over it:
 *   footprint  the box the edges are filtered over, in framebuffer px (fwidth per axis x this);
 *   fadePx     opening size (px, smaller axis) over which the window fades in from the painted (mip) texel;
 *   frameMinPx the frame ring is drawn at least this wide on screen, its contrast scaled by true / drawn area;
 *   barPx      glazing bars fade out as their width on screen falls from [1] to [0] px, the glass taking their mean;
 *              [0, 0] (the default) never fades them: a tent-filtered bar already draws at its true area, and fading
 *              them erased the sash panes at da-costakade-near while aliasPx was lower without the fade (#231 sweep 8).
 *   tent       filter the edges by a tent of half-width footprint x fwidth instead of a box.
 * The values are uniforms (`windowSdfBand`, `windowSdfShape`) so the probes sweep them in one page; the query flags
 * `?windowSdfFoot=`, `?windowSdfFade=a,b`, `?windowSdfFrameMin=`, `?windowSdfBar=a,b` set them for a page.
 */
export const WINDOW_SDF_BAND = { footprint: 1.0, fadePx: [2, 4] as readonly [number, number], frameMinPx: 0, barPx: [0, 0] as readonly [number, number], tent: true };
/**
 * The facade cell sample's mip bias while the band-limited windows are on (`?cellLodBias=` overrides, 0 = none). The
 * windows fix the alias, the bias buys the brick/trim sharpness back; picked by the sweep in the lane's hand-back
 * (#231): at -0.6 aliasPx is 13 % under the painted cell's at s3-slab-user and 13 % under at s3-slab; -0.75 is 5 % under at s3-slab-user.
 */
export const WINDOW_SDF_LOD_BIAS = -0.6;

/** `?windowSdfBand=0` (or `window.__canalRecallWindowSdfBand = false`): round two's shader. On by default. */
export function windowSdfBandEnabled(): boolean {
  const g = globalThis as Record<string, unknown>;
  const asked = g.__canalRecallWindowSdfBand ?? pageParam('windowSdfBand');
  return !(asked === false || asked === '0' || asked === 'false' || asked === 'off');
}

const numbers = (raw: string | null, n: number): number[] | null => {
  if (raw == null) return null;
  const v = raw.split(',').map(Number);
  return v.length === n && v.every(x => Number.isFinite(x) && x >= 0) ? v : null;
};

/** The band uniforms' values for this page: [band on, footprint, fade from, fade to] and [frame min px, bar from, bar to, tent]. */
export function windowSdfBandValues(): { band: [number, number, number, number]; shape: [number, number, number, number] } {
  const b = WINDOW_SDF_BAND;
  const foot = numbers(pageParam('windowSdfFoot'), 1)?.[0] ?? b.footprint;
  const fade = numbers(pageParam('windowSdfFade'), 2) ?? b.fadePx;
  const frameMin = numbers(pageParam('windowSdfFrameMin'), 1)?.[0] ?? b.frameMinPx;
  const bar = numbers(pageParam('windowSdfBar'), 2) ?? b.barPx;
  return { band: [windowSdfBandEnabled() ? 1 : 0, foot, fade[0], fade[1]], shape: [frameMin, bar[0], bar[1], b.tent ? 1 : 0] };
}

let bandCache: { key: string; v: ReturnType<typeof windowSdfBandValues> } | null = null;
/** Fresh uniforms for one material (the probes set every material's, as with `windowSdfMix`). */
export function windowSdfBandUniforms(): { windowSdfBand: { value: number[] }; windowSdfShape: { value: number[] } } {
  // Every city-look material calls this: the query is parsed once per page (and again only if it changes, as in tests).
  const key = `${(globalThis as { location?: { search?: string } }).location?.search ?? ''}|${String((globalThis as Record<string, unknown>).__canalRecallWindowSdfBand)}`;
  if (bandCache?.key !== key) bandCache = { key, v: windowSdfBandValues() };
  const v = bandCache.v;
  return { windowSdfBand: { value: [...v.band] }, windowSdfShape: { value: [...v.shape] } };
}

// CPU twins of the band shader (windowSdf.test.ts): the same arithmetic in one dimension.
/** Coverage of [a, b] by a box pixel of width fw centred at x (wsCover). */
export const coverBox = (x: number, a: number, b: number, fw: number): number => Math.min(1, Math.max(0, (Math.min(b, x + 0.5 * fw) - Math.max(a, x - 0.5 * fw)) / fw));
/** Coverage of [a, b] by a tent pixel of half-width fw centred at x (the band shader's `windowSdfShape.w = 1`). */
export const coverTent = (x: number, a: number, b: number, fw: number): number => {
  const cdf = (u: number) => { u = Math.min(1, Math.max(-1, u)); return u < 0 ? 0.5 * (1 + u) * (1 + u) : 1 - 0.5 * (1 - u) * (1 - u); };
  return Math.max(0, cdf((b - x) / fw) - cdf((a - x) / fw));
};
/**
 * A frame side `width` canvas px wide at [a, a + width], drawn at least `minPx` screen px wide (fw canvas px per px):
 * its drawn span and the contrast weight that keeps the integrated tone (wsRing's `k`), capped at `cap` canvas px.
 */
export function bandFrameSpan(width: number, fw: number, minPx: number, cap = Infinity): { drawn: number; k: number } {
  const drawn = Math.min(cap, Math.max(width, minPx * fw));
  return { drawn, k: drawn > 0 ? Math.min(1, width / drawn) : 0 };
}
/** One pixel's frame tone weight at x for a frame [a, a + width] (frame tone k over glass): the band shader's ring. */
export function bandFrameWeight(x: number, a: number, width: number, fw: number, minPx: number, footprint = 1): number {
  // Widened inwards (into the glass), as the shader shrinks the pane: the opening's outline stays put.
  const { drawn, k } = bandFrameSpan(width, fw, minPx);
  return k * coverBox(x, a, a + drawn, fw * footprint);
}
/** Glazing bar weight for a bar `width` canvas px wide with `fw` canvas px per screen px (fades out [from, to] px). */
export function barFade(width: number, fw: number, from: number, to: number): number {
  if (to <= 0) return 1;
  const t = Math.min(1, Math.max(0, (width / Math.max(fw, 1e-6) - from) / Math.max(to - from, 1e-6)));
  return t * t * (3 - 2 * t);
}

/**
 * The painter's glazing gradient (bayTextures.ts windowAt, photo look): stops at 0, 0.55, 1 down the opening. The
 * measured city glass since 2026-12-02 (look/cityGlass.ts); `?cityGlass=0` the old navy.
 */
export const GLASS_STOPS = glassStops();

const hexV3 = (hex: string) => v3([parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]);

/**
 * GLSL (CITY_WINDOW_SDF): `windowSdf(uv, layer, weight, glassGain, c, m)` redraws the frame, glass and muntins of the layer's windows
 * (look/windowTable.ts) over the painted sample `c`/`m`, box-filtered by the pixel's footprint per axis, so an edge is
 * exactly as wide on screen as the pixels it covers at any distance: no bilinear softening when magnified, no mip
 * blur when minified, and thin bars average to their area instead of aliasing. Everything outside the openings (wall,
 * brick, reveal, lintel, sill, shutters) stays the painted texel. Blended out with the tier's `cellFar` (needs
 * CELL_TIER_PROBE), so the mean-colour fallback and the depth fade are unchanged.
 */
/**
 * Window inset (2026-12-27, David: "is the issue that the windows aren't inset enough?"): the frame and glass are drawn this far
 * behind the wall, moved against the view, so the brick of the far jamb, the soffit or the sill shows from the side and the
 * window shifts in its opening as you pass. No geometry: one ray step in the analytic window. `?windowInset=0` off, `=20` cm.
 */
export const WINDOW_INSET_CM_DEFAULT = 15;
export function windowInsetCm(search?: string): number {
  const asked = search === undefined ? pageParam('windowInset') : new URLSearchParams(search).get('windowInset');
  const cm = asked === null || asked === '' ? WINDOW_INSET_CM_DEFAULT : Number(asked);
  return Number.isFinite(cm) ? Math.min(60, Math.max(0, cm)) : WINDOW_INSET_CM_DEFAULT;
}
const WINDOW_INSET_CM = windowInsetCm();
export const windowInsetOn = (): boolean => WINDOW_INSET_CM > 0;
/** How light the opening's sides are against the wall: the jamb at the left of the opening, at its right, its top and its sill. */
const INSET_SHADE = { near: 0.74, far: 0.86, soffit: 0.5, sill: 1.05 };
/** One uniform for every material: 1 the inset, 0 the old look with none of its reads. The phone test (`/phone-test`) flips it to time the inset in one view. */
// This file sits in several bundles (buildings, landmarks, engine): the first one loaded makes the uniform, the others take it.
const phoneTest = globalThis as { __canalPhoneTestSwitches?: Record<string, { value: number }> };
export const windowInsetMix: { value: number } = (phoneTest.__canalPhoneTestSwitches ??= {}).inset ??= { value: 1 };
/** The steepest look into an opening, as shift over depth: beyond it a door down the street would be all jamb and no leaf. */
const INSET_MAX_SLOPE = 3;
/**
 * Before `windowSdf(...)` in main, in uniform control flow (it takes derivatives): the facade-uv shift of a point the inset
 * behind the wall, from the view-space position and the facade uv's own derivatives (metres per uv come out of them).
 */
export const windowInsetGlsl = (cm: number = WINDOW_INSET_CM): string => cm > 0 ? /* glsl */ `
#ifdef CITY_CELL_INSET
if (windowInsetMix > 0.5) {
  vec3 wiP = -vViewPosition, wiX = dFdx(wiP), wiY = dFdy(wiP);
  vec2 wiA = dFdx(vFacUv), wiB = dFdy(vFacUv);
  float wiDet = wiA.x * wiB.y - wiA.y * wiB.x;
  vec3 wiN = cross(wiX, wiY);
  float wiL = length(wiN);
  if (abs(wiDet) > 1e-12 && wiL > 1e-12) {
    vec3 wiU = (wiX * wiB.y - wiY * wiA.y) / wiDet, wiV = (wiY * wiA.x - wiX * wiB.x) / wiDet;
    float wiD = max(abs(dot(wiP, wiN / wiL)), length(wiP) / ${INSET_MAX_SLOPE.toFixed(1)});
    insetPerM = 1.0 / wiD * vec2(dot(wiP, wiU) / dot(wiU, wiU), dot(wiP, wiV) / dot(wiV, wiV));
  }
}
#endif` : '';
/** A front door stands this far back when the windows do (wallShadeGrid.ts DOOR_RECESS: at 45 cm the jamb hid the leaf from along the street). */
export const DOOR_INSET_CM = 20;
/**
 * The inset itself. `insetSide`: how far past an opening's sides the ray went, as the light of the side it met (0: none).
 * `cellInset(uv, layer, c, m)`: the painted doors, and every painted window where the windows are not analytic, set back:
 * inside a table rect the cell is read again at the shifted point. Two more texture reads there, none elsewhere.
 */
export const CELL_INSET_GLSL = WINDOW_INSET_CM > 0 ? /* glsl */ `
#ifdef CITY_CELL_INSET
uniform highp sampler2D windowTable;
uniform float windowInsetMix;
// Facade uv a point moves by per metre behind the wall, set in main (windowInsetGlsl).
vec2 insetPerM = vec2(0.0);
float insetSide(vec2 p, vec2 q, vec4 r) {
  vec2 sh = q - p, over = max(max(r.xz - q, q - r.yw), vec2(0.0)) / max(abs(sh), vec2(1e-5));
  float deep = 1.0 - clamp(max(over.x, over.y), 0.0, 1.0);
  float lit = over.x > over.y ? (q.x < p.x ? ${INSET_SHADE.near.toFixed(2)} : ${INSET_SHADE.far.toFixed(2)}) : (q.y > p.y ? ${INSET_SHADE.soffit.toFixed(2)} : ${INSET_SHADE.sill.toFixed(2)});
  return lit * mix(1.0, 0.82, deep);
}
void cellInset(vec2 uv, float layer, inout vec3 c, inout vec2 m) {
  if (windowInsetMix < 0.5) return;
  vec2 gx = dFdx(uv), gy = dFdy(uv), p = fract(uv), fw = max(abs(gx) + abs(gy), vec2(1e-5));
  // A hair past the rect: the frame's own blurred edge would stay behind on the wall as a dark or white line.
  vec4 rim = vec4(-1.0, 1.0, -1.0, 1.0) * (0.6 * min(fw, vec2(0.012)).xxyy + 0.003);
  int row = int(layer + 0.5);
  vec4 r = texelFetch(windowTable, ivec2(13, row), 0);
  bool door = r.y > 0.0;
  r += rim;
  float depth = ${(DOOR_INSET_CM / 100).toFixed(3)};
  if (!door || p.x < r.x || p.x > r.y || p.y < r.z || p.y > r.w) {
    vec4 head = texelFetch(windowTable, ivec2(0, row), 0);
    depth = ${(WINDOW_INSET_CM / 100).toFixed(3)} * head.w;
    int count = int(head.x + 0.5);
    bool hit = false;
#ifdef CITY_WINDOW_SDF
    int n = count > 0 ? 0 : 2;
#else
    int n = count > 0 ? count : 2;
#endif
    for (int i = 0; i < ${WINDOW_MAX_GLSL}; i++) {
      if (i >= n) break;
      r = texelFetch(windowTable, ivec2(count > 0 ? 1 + 4 * i : 14 + i, row), 0);
      if (r.y <= 0.0) break;
      r += rim;
      if (p.x > r.x && p.x < r.y && p.y > r.z && p.y < r.w) { hit = true; break; }
    }
    if (!hit) return;
  }
  // Gone before the opening is a few pixels wide, as the analytic windows are.
  float w = smoothstep(4.0, 9.0, min((r.y - r.x) / fw.x, (r.w - r.z) / fw.y));
  if (w <= 0.0) return;
  vec2 q = p + insetPerM * depth;
  vec2 in2 = clamp(min(q - r.xz, r.yw - q) / fw + 0.5, 0.0, 1.0);
  float open = in2.x * in2.y;
  vec3 at = vec3(clamp(q, r.xz, r.yw), layer);
  vec4 cc = textureGrad(cells, at, gx, gy); vec2 mm = textureGrad(masks, at, gx, gy).rg;
  vec3 jamb = vec3(insetSide(p, q, r) * ${(PHOTO_WALL_CELL_MEAN / 255).toFixed(5)});
  c = mix(c, mix(jamb, cc.rgb, open), w);
  m = mix(m, mix(vec2(1.0, 0.0), vec2(mm.r, ${accentGlsl('mm', 'cc')}), open), w);
}
#endif` : '';
/** Window recess (look/windowRecess.ts): head, jamb and bar shade on the glass, a bevel on the frame. Read once. */
const WINDOW_RECESS = windowRecessOn();
const fl = (n: number) => n.toFixed(1);
/** The sash bars' half widths and areas as GLSL (look/clearWindows.ts BAR_HALF). */
const B = { bar: fl(BAR_HALF.bar), bar2: fl(2 * BAR_HALF.bar), rail: fl(BAR_HALF.rail), rail2: fl(2 * BAR_HALF.rail), pane: fl(BAR_HALF.pane), pane4: fl(4 * BAR_HALF.pane) };
export const WINDOW_SDF_GLSL = windowSdfGlsl(false);

/**
 * The same GLSL with glass with a view (`?glassView=1`, look/glassReflect.ts GLASS_VIEW_GLSL) when `glassView`: the glass
 * is no longer an albedo. Its colour in `c` is black and its share of the pixel (after frames, bars and the size and far
 * fades) accumulates in `cityGlassK`, and `cityGlassOff` takes the uv offset from the pixel to its window's centre
 * (xy, uv units; zw the pane's half-extent), `cityGlassPx` the pane's width on screen and `cityGlassMuntin` its muntin code (globals the caller declares, as look/cityLook.ts does, which hashes the centre's world position), so the material draws the frame and wall in linear light over (1 - cityGlassK) and adds the
 * view as radiance. Off, the text is exactly WINDOW_SDF_GLSL's. `recess` (default the `windowRecess` flag) adds the
 * window recess shading; off, the text is exactly as before it.
 */
export function windowSdfGlsl(glassView: boolean, recess: boolean = WINDOW_RECESS, insetCm: number = WINDOW_INSET_CM): string {
  const fc = recess ? 'fc' : 'frame.rgb';
  return /* glsl */ `
#ifdef CITY_WINDOW_SDF
#ifndef CITY_CELL_INSET
uniform highp sampler2D windowTable;
#endif
// 1 in the game; the A/B probes set 0 to draw the painted cell in the same page and pose (tests/e2e/crisp-textures).
uniform float windowSdfMix;
// Band-limited windows (lane R3-B #231): [on, footprint, fade from px, fade to px], [frame min px, bar fade from px, to px, tent].
// x = 0 is round two's shader exactly (?windowSdfBand=0).
uniform vec4 windowSdfBand;
uniform vec4 windowSdfShape;
// Coverage of [a, b] by a pixel of width fw centred at x (exact for a box pixel; thin bars give their area). Band mode
// with windowSdfShape.w = 1: a tent reaching fw either side instead (a partition of unity at the pixel pitch, so a thin bar's
// summed coverage and its peak stay the same at every sub-pixel phase).
float wsTentCdf(float u) { u = clamp(u, -1.0, 1.0); return u < 0.0 ? 0.5 * (1.0 + u) * (1.0 + u) : 1.0 - 0.5 * (1.0 - u) * (1.0 - u); }
float wsCover(float x, float a, float b, float fw) {
  if (windowSdfBand.x > 0.5 && windowSdfShape.w > 0.5) return max(wsTentCdf((b - x) / fw) - wsTentCdf((a - x) / fw), 0.0);
  return clamp((min(b, x + 0.5 * fw) - max(a, x - 0.5 * fw)) / fw, 0.0, 1.0);
}
// Coverage of the opening [x0, x1] x [y0, top(x)] in canvas px (y up); shape 1 segmental, 2 arch.
float wsOpening(vec2 p, vec2 fw, float x0, float x1, float y0, float y1, float shape, float rise) {
  float cx = wsCover(p.x, x0, x1, fw.x);
  if (shape > 1.5) {
    float r = 0.5 * (x1 - x0), cy = y1 - r;
    float below = wsCover(p.y, y0, cy, fw.y);
    float d = length(p - vec2(x0 + r, cy)) - r, fwr = max(0.5 * (fw.x + fw.y), 1e-4);
    float above = p.y > cy ? clamp(0.5 - d / fwr, 0.0, 1.0) : 0.0;
    return max(cx * below, above * wsCover(p.y, cy, y1, fw.y));
  }
  float top = y1;
  if (shape > 0.5) { float s = clamp((p.x - x0) / max(x1 - x0, 1e-4), 0.0, 1.0); top = y1 - rise + 4.0 * rise * s * (1.0 - s); }
  return cx * wsCover(p.y, y0, top, fw.y);
}
float wsBarH(vec2 p, vec2 fw, float x0, float x1, float yc, float hw) { return wsCover(p.x, x0, x1, fw.x) * wsCover(p.y, yc - hw, yc + hw, fw.y); }
float wsBarV(vec2 p, vec2 fw, float y0, float y1, float xc, float hw) { return wsCover(p.y, y0, y1, fw.y) * wsCover(p.x, xc - hw, xc + hw, fw.x); }
// Band mode: a bar's weight as its width on screen (2 hw / fw across it) falls through the bar fade, and its area share
// of the span it crosses (what the glass takes over as it fades).
float wsBarFade(float hw, float fwAcross) { return windowSdfShape.z <= 0.0 ? 1.0 : smoothstep(windowSdfShape.y, windowSdfShape.z, 2.0 * hw / max(fwAcross, 1e-4)); }
${cityGlassGlsl()}
// glassGain: the glass gradient's scale for this wall (the measured city-glass rule, wsGlassGain of the drawn wall albedo).
void windowSdf(vec2 uv, float layer, float weight, float glassGain, inout vec3 c, inout vec2 m) {
  weight *= windowSdfMix;
  if (weight <= 0.0) return;
  int row = int(layer + 0.5);
  vec4 head = texelFetch(windowTable, ivec2(0, row), 0);
  int count = int(head.x + 0.5);
  if (count <= 0) return;
  bool band = windowSdfBand.x > 0.5;
  vec2 cell = vec2(${BAY_PX_GLSL}, head.y);
  vec2 p = fract(uv) * cell;
  // The pixel's footprint from the continuous uv (fract jumps at the cell seam), in canvas px per framebuffer px.
  vec2 fpx = max(fwidth(uv * cell), vec2(1e-3));
  vec2 fw = fpx * (band ? windowSdfBand.y : ${WINDOW_SDF_FOOTPRINT.toFixed(2)});
#ifdef CELL_TAPS
  // The footprint prefilter's taps (roofTier.ts, lane R4-D #246) widen the edge box with the wall under the windows.
  fw *= mix(1.0, cellTapsSdf, cellTapW);
#endif
  vec2 fade = band ? windowSdfBand.zw : vec2(${WINDOW_SDF_FADE_PX[0].toFixed(1)}, ${WINDOW_SDF_FADE_PX[1].toFixed(1)});
  for (int i = 0; i < ${WINDOW_MAX_GLSL}; i++) {
    if (i >= count) break;
    vec4 r = texelFetch(windowTable, ivec2(1 + 4 * i, row), 0) * vec4(cell.x, cell.x, cell.y, cell.y);
    // Windows never overlap in x: skip any whose opening (plus a footprint) does not hold this pixel.
    if (p.x < r.x - fw.x || p.x > r.y + fw.x || p.y < r.z - fw.y || p.y > r.w + fw.y) continue;
    vec4 t1 = texelFetch(windowTable, ivec2(2 + 4 * i, row), 0);
    vec4 frame = texelFetch(windowTable, ivec2(3 + 4 * i, row), 0);
    vec4 t3 = texelFetch(windowTable, ivec2(4 + 4 * i, row), 0);
    float shape = t1.x, muntin = t1.y, ix = t1.z * cell.x, iy = t1.w * cell.y, rise = t3.x * cell.y, lift = t3.y;
    // Small windows go back to the painted (mip-filtered) cell: a box-filtered grid of 2-4 px openings beats against
    // the pixel grid as the camera moves (S3 still pan, DPR 2 and the phone), where the trilinear texel does not.
    // Band mode measures the opening in true pixels (the footprint widens the box, not the size test).
    vec2 fs = band ? fpx : fw;
    float sizePx = min((r.y - r.x) / fs.x, (r.w - r.z) / fs.y);
    float wk = weight * smoothstep(fade.x, fade.y, sizePx);
    if (wk <= 0.0) continue;
    float outer = wsOpening(p, fw, r.x, r.y, r.z, r.w, shape, rise);
    if (outer <= 0.0) continue;${insetCm > 0 ? `
    // Window inset: the ray goes on to the frame's plane; where it meets the opening's side first, that side is drawn, the
    // brick darker the deeper it is. Everything below is drawn at the shifted point, so frame, bars and glass move together.
    vec2 q = p + ${(insetCm / 100).toFixed(3)} * head.w * insetPerM * cell;
    float inner = wsOpening(q, fw, r.x, r.y, r.z, r.w, shape, rise);
    float side = max(outer - inner, 0.0);
    if (side > 0.0) {
      c = mix(c, vec3(insetSide(p / cell, q / cell, r / vec4(cell.x, cell.x, cell.y, cell.y)) * ${(PHOTO_WALL_CELL_MEAN / 255).toFixed(5)}), side * wk); m = mix(m, vec2(1.0, 0.0), side * wk);
    }
    p = q;
    outer = min(outer, inner);
    if (outer <= 0.0) continue;` : recess ? `
    // Window recess (look/windowRecess.ts): the frame sits back in the opening; the masonry reveal shows between, the
    // soffit in shadow and the two jambs lit differently. The frame and glass below are drawn in the inset opening.
    float rvx = min(${fl(REVEAL.maxX)}, ${REVEAL.shareX.toFixed(2)} * (r.y - r.x)), rvy = min(${fl(REVEAL.maxY)}, ${REVEAL.shareY.toFixed(2)} * (r.w - r.z));
    r = vec4(r.x + rvx, r.y - rvx, r.z, r.w - rvy);
    float inner = wsOpening(p, fw, r.x, r.y, r.z, r.w, shape, rise);
    float reveal = max(outer - inner, 0.0);
    float soffit = smoothstep(r.w - fw.y, r.w + fw.y, p.y);
    float revealShade = mix(p.x < 0.5 * (r.x + r.y) ? ${REVEAL.near.toFixed(2)} : ${REVEAL.far.toFixed(2)}, ${REVEAL.soffit.toFixed(2)}, soffit);
    c = mix(c, vec3(revealShade * ${(PHOTO_WALL_CELL_MEAN / 255).toFixed(5)}), reveal * wk); m = mix(m, vec2(1.0, 0.0), reveal * wk);
    outer = inner;
    if (outer <= 0.0) continue;` : ''}
    // Band mode: the frame ring at least frameMinPx wide on screen (widened into the glass, the outline stays), drawn
    // at the contrast k that keeps its integrated tone: true ring area over the drawn ring's.
    float k = 1.0, ixd = ix, iyd = iy;
    if (band) {
      ixd = min(max(ix, windowSdfShape.x * fpx.x), 0.35 * (r.y - r.x));
      iyd = min(max(iy, windowSdfShape.x * fpx.y), 0.35 * (r.w - r.z));
      float W = r.y - r.x, H = r.w - r.z;
      float trueRing = W * H - max(W - 2.0 * ix, 0.0) * max(H - 2.0 * iy, 0.0);
      float drawnRing = W * H - max(W - 2.0 * ixd, 0.0) * max(H - 2.0 * iyd, 0.0);
      k = drawnRing > 0.0 ? clamp(trueRing / drawnRing, 0.0, 1.0) : 1.0;
    }
    float px0 = r.x + ixd, px1 = r.y - ixd, py0 = r.z + iyd, py1 = r.w - iyd;
    float paneRise = shape > 0.5 && shape < 1.5 ? rise : 0.0;
    float pane = wsOpening(p, fw, px0, px1, py0, py1, shape, paneRise);
    // Muntins, the painter's bars (bayTextures.ts windowAt), positioned on the opening's height h from its top. In band
    // mode each bar fades out by its width on screen and its lost area goes into the glass mean (barMean).
    float h = r.w - r.z, top = r.w, xm = 0.5 * (r.x + r.y), bars = 0.0, barMean = 0.0;
    float bh = 1.0, bv = 1.0;
    float hp = max(py1 - py0, 1e-3), wp = max(px1 - px0, 1e-3);
    if (muntin > 0.5 && muntin < 1.5) {
      if (band) { bh = wsBarFade(${B.bar}, fpx.y); barMean = (1.0 - bh) * ${B.bar2} / hp; }
      bars = bh * wsBarH(p, fw, px0, px1, top - 0.29 * h, ${B.bar});
    } else if (muntin < 2.5 && muntin > 1.5) {
      if (band) { bh = wsBarFade(${B.bar}, fpx.y); bv = wsBarFade(${B.bar}, fpx.x); barMean = (1.0 - bh) * ${B.bar2} / hp + (1.0 - bv) * ${B.bar2} / wp; }
      bars = max(bh * wsBarH(p, fw, px0, px1, top - 0.27 * h, ${B.bar}), bv * wsBarV(p, fw, py0, py1, xm, ${B.bar}));
    } else if (muntin < 3.5 && muntin > 2.5) {
      if (band) { bh = wsBarFade(4.0, fpx.y); bv = wsBarFade(4.0, fpx.x); barMean = (1.0 - bh) * 8.0 / hp + (1.0 - bv) * 8.0 / wp; }
      bars = max(bh * wsBarH(p, fw, px0, px1, top - 0.42 * h - 4.0, 4.0), bv * wsBarV(p, fw, py0, py1, xm, 4.0));
    } else if (muntin < 4.5 && muntin > 3.5) {
      float bh3 = 1.0, bh15 = 1.0, bv15 = 1.0;
      if (band) { bh3 = wsBarFade(${B.rail}, fpx.y); bh15 = wsBarFade(${B.pane}, fpx.y); bv15 = wsBarFade(${B.pane}, fpx.x); barMean = ((1.0 - bh3) * ${B.rail2} + (1.0 - bh15) * ${B.pane4}) / hp + (1.0 - bv15) * ${B.pane4} / wp; }
      bars = max(bh3 * wsBarH(p, fw, px0, px1, top - 0.5 * h, ${B.rail}), bh15 * max(wsBarH(p, fw, px0, px1, top - 0.25 * h, ${B.pane}), wsBarH(p, fw, px0, px1, top - 0.75 * h, ${B.pane})));
      float third = (px1 - px0) / 3.0;
      bars = max(bars, bv15 * max(wsBarV(p, fw, py0, py1, px0 + third, ${B.pane}), wsBarV(p, fw, py0, py1, px0 + 2.0 * third, ${B.pane})));
    } else if (muntin > 4.5 && muntin < 5.5) {
      if (band) { bv = wsBarFade(3.0, fpx.x); barMean = (1.0 - bv) * 18.0 / wp; }
      float quarter = (px1 - px0) / 4.0;
      bars = bv * max(wsBarV(p, fw, py0, py1, px0 + quarter, 3.0), max(wsBarV(p, fw, py0, py1, px0 + 2.0 * quarter, 3.0), wsBarV(p, fw, py0, py1, px0 + 3.0 * quarter, 3.0)));
    } else if (muntin > 9.5) {
      // Counted panes (look/smallPanes.ts): three equal rows, 10 two across, 11 three across.
      float nv = muntin < 10.5 ? 1.0 : 2.0, step3 = (px1 - px0) / (nv + 1.0);
      if (band) { bh = wsBarFade(${B.pane}, fpx.y); bv = wsBarFade(${B.pane}, fpx.x); barMean = (1.0 - bh) * ${B.pane4} / hp + (1.0 - bv) * nv * 0.5 * ${B.pane4} / wp; }
      bars = max(bh * max(wsBarH(p, fw, px0, px1, top - h / 3.0, ${B.pane}), wsBarH(p, fw, px0, px1, top - 2.0 * h / 3.0, ${B.pane})),
        bv * max(wsBarV(p, fw, py0, py1, px0 + step3, ${B.pane}), wsBarV(p, fw, py0, py1, px1 - step3, ${B.pane})));
    } else if (muntin > 6.5) {
      // Post-war housing (look/postwarWindows.ts): 7 a wide light with a narrow casement at the right, 8 at the left, 9 two
      // equal lights; the casement's toplight bar stops at the post (bayTextures.ts CASEMENT_*).
      float xb = muntin > 8.5 ? xm : r.x + (r.y - r.x) * (muntin < 7.5 ? 0.66 : 0.34);
      if (band) { bv = wsBarFade(5.0, fpx.x); barMean = (1.0 - bv) * 10.0 / wp; }
      bars = bv * wsBarV(p, fw, py0, py1, xb, 5.0);
      if (muntin < 8.5) {
        float ca = muntin < 7.5 ? xb : px0, cb = muntin < 7.5 ? px1 : xb;
        if (band) { bh = wsBarFade(3.0, fpx.y); barMean += (1.0 - bh) * 6.0 * (cb - ca) / (hp * wp); }
        bars = max(bars, bh * wsBarH(p, fw, ca, cb, top - 0.3 * h, 3.0));
      }
    } else if (muntin > 5.5) {
      // Lane C pass 3b, the T-window (bayTextures windowAt 't-window'): an undivided toplight over two leaves, the
      // mullion stopping at the toplight bar.
      float tb = top - 0.27 * h;
      if (band) { bh = wsBarFade(${B.bar}, fpx.y); bv = wsBarFade(${B.bar}, fpx.x); barMean = (1.0 - bh) * ${B.bar2} / hp + (1.0 - bv) * ${B.bar2} * (tb - py0) / (hp * wp); }
      bars = max(bh * wsBarH(p, fw, px0, px1, tb, ${B.bar}), bv * wsBarV(p, fw, py0, tb, xm, ${B.bar}));
    }
    float glass = pane * (1.0 - bars);${recess ? `
    // Window recess (look/windowRecess.ts): the head's shadow down the top of the pane (following an arched or segmental
    // head), the jambs' at its sides, and each sash bar's on the pane under it; the frame's top rail in the head's
    // shadow and its bottom rail catching the sky.
    float pr = 0.5 * wp, pcy = py1 - pr, pdx = clamp(p.x - xm, -pr, pr);
    float ps = clamp((p.x - px0) / wp, 0.0, 1.0);
    float paneTop = shape > 1.5 ? (p.y > pcy ? pcy + sqrt(max(pr * pr - pdx * pdx, 0.0)) : py1) : (shape > 0.5 ? py1 - paneRise + 4.0 * paneRise * ps * (1.0 - ps) : py1);
    float recessH = clamp(0.30 * hp, 18.0, 45.0);
    float headShade = 1.0 - 0.50 * exp(-max(paneTop - p.y, 0.0) / max(0.42 * recessH, fpx.y));
    float jambed = muntin < 4.5 || muntin > 5.5 ? 1.0 : 0.0;
    float jambShade = 1.0 - 0.30 * jambed * exp(-min(max(p.x - px0, 0.0), max(px1 - p.x, 0.0)) / max(10.0, fpx.x));
    float barDropY = muntin < 1.5 ? top - 0.29 * h - 2.0 : muntin < 2.5 ? top - 0.27 * h - 2.0 : muntin < 3.5 ? top - 0.42 * h - 8.0 : muntin < 4.5 ? top - 0.5 * h - 3.0 : top - 0.27 * h - 2.0;
    float barShown = muntin > 3.5 && muntin < 4.5 ? (band ? wsBarFade(3.0, fpx.y) : 1.0) : bh;
    float barShade = (muntin > 0.5 && muntin < 4.5) || (muntin > 5.5 && muntin < 6.5) ? 1.0 - 0.22 * barShown * step(p.y, barDropY) * exp(-max(barDropY - p.y, 0.0) / max(3.5, fpx.y)) : 1.0;
    float recessShade = headShade * jambShade * barShade;
    float fTop = smoothstep(0.0, max(1.6 * iyd, 1.0), r.w - p.y);
    float fBot = 1.0 - smoothstep(0.0, max(1.3 * iyd, 1.0), p.y - r.z);
    vec3 fc = min(frame.rgb * (mix(0.86, 1.0, fTop) + 0.04 * fBot), vec3(1.0));` : ''}
    // The glazing gradient down the opening, then the atlas's calm lift of dark texels (paintLookAtlas.ts).
${glassView ? `    // Glass with a view: the glass is black here; its share goes to cityGlassK, the offset to its window's centre to cityGlassOff.
    vec3 gc = vec3(0.0);
    if ((glass > 0.0 || (band && outer > 0.0)) && wk > 0.0) { cityGlassOff = vec4((vec2(0.5 * (px0 + px1), 0.5 * (py0 + py1)) - p) / cell, 0.5 * vec2(px1 - px0, py1 - py0) / cell); cityGlassPx = (px1 - px0) / fpx.x; cityGlassMuntin = muntin; cityGlassIdx = float(i); }` : `    float g = clamp((top - p.y) / max(h, 1e-3), 0.0, 1.0);
    vec3 gc = g < 0.55 ? mix(${hexV3(GLASS_STOPS[0])}, ${hexV3(GLASS_STOPS[1])}, g / 0.55) : mix(${hexV3(GLASS_STOPS[1])}, ${hexV3(GLASS_STOPS[2])}, (g - 0.55) / 0.45);
    float lum = (gc.r + gc.g + gc.b) / 3.0;
    if (lum < ${(90 / 255).toFixed(5)}) gc += (vec3(${(150 / 255).toFixed(5)}) - gc) * lift * (1.0 - lum / ${(90 / 255).toFixed(5)});
    gc = min(gc * glassGain, vec3(1.0))${recess ? ' * recessShade' : ''};`}
    if (band) {
      // The glass takes the faded bars' mean; the drawn ring is frame over that glass at contrast k.
      vec3 gm = mix(gc, ${fc}, clamp(barMean, 0.0, 1.0));
      float mf = frame.a * clamp(barMean, 0.0, 1.0);
      c = mix(c, mix(gm, ${fc}, k), outer * wk); m = mix(m, vec2(0.0, mix(mf, frame.a, k)), outer * wk);${glassView ? `
      cityGlassK = mix(cityGlassK, (1.0 - clamp(barMean, 0.0, 1.0)) * (1.0 - k), outer * wk);` : ''}
      c = mix(c, mix(gm, ${fc}, bars), pane * wk); m = mix(m, vec2(0.0, mix(mf, frame.a, bars)), pane * wk);${glassView ? `
      cityGlassK = mix(cityGlassK, (1.0 - clamp(barMean, 0.0, 1.0)) * (1.0 - bars), pane * wk);` : ''}
      continue;
    }
    c = mix(c, ${fc}, outer * wk); m = mix(m, vec2(0.0, frame.a), outer * wk);${glassView ? `
    cityGlassK *= 1.0 - outer * wk;` : ''}
    c = mix(c, gc, glass * wk); m = mix(m, vec2(0.0), glass * wk);${glassView ? `
    cityGlassK = mix(cityGlassK, ${recess ? 'recessShade' : '1.0'}, glass * wk);` : ''}
  }
}
#endif`;
}
