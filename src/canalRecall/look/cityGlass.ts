/**
 * City glass (lane city-glass-20261202; David 2026-12-02: "measure then lighten"): the glass of every window the city
 * has no measured colour for, i.e. the facade chunks' painted bay windows (bayTextures.ts) and their analytic redraw
 * (look/windowSdf.ts, desktop), and the parametric facade shader's panes (look/facadeShader.ts, off by default).
 *
 * Measured, not chosen: 1,921 ordinary fronts (357 block-face strips of the 2026-11-30 ring survey, none installed) read
 * with the face-r4 glassmeasure method (median RGB inside each storey's window runs, 0.15 m in from every edge, against
 * the pier wall 0.3 m outside the runs; runs from measureFacade's cluster mask with white frames, on BAG storey bands;
 * artifacts/city-glass/tools/measure.mts). Raw strip RGB, as the city's walls are measured (stripWhiteBalance.ts: walls,
 * trim and palette stay on the unbalanced strip); the 2025 rig's cyan correction (palette.ts STREET_FURNITURE_TONES)
 * turns this glass brown (#7d695c), so it is not applied. Sample-wide median glass #6f7473 (L 115) against wall #62564d
 * (L 88): glass luma / wall luma 1.26 (canal belt 1.16, Jordaan 1.28, De Pijp 1.28, Oud-West 1.34, West 1.26; pre-1900
 * 1.22, 1900-1944 1.33, post-1945 1.20); the glass reads lighter than its wall on 81 % of fronts. The ratio falls as the
 * wall gets lighter (dark brick L 35-70: 1.44; white stucco L 170-230: 0.97): glass luma = 43.7 + 0.80 x wall luma
 * (0..255, r 0.74). Until this lane the chunks drew a navy gradient (#6f8796 / #2f4350 / #1d2a33, lifted by the calm
 * pass) at 0.6-0.8 of its wall in the game frame, so rows read darker and more "kit" than their photos.
 *
 * The rule, by the game's own numbers (both are lit by the same Lambert light on the same face, so the frame keeps the
 * albedo ratio): the analytic glass is scaled so its pane mean lands on `cityGlassLuma(drawn wall luma)`; the painted
 * cells (touch, far, small windows) cannot see their wall's tint, so their stops sit at the rule for the median wall
 * (L 88 -> 114). Neutral cool grey, low chroma: the photos' panes carry no blue at street distance. A measured glass
 * colour (block faces' glassTone, recipes' measured glass slots) never comes through here; kit and landmark glass is
 * unchanged. `?cityGlass=0` (or `window.__canalRecallCityGlass = false`, CITY_GLASS=0) draws the old navy glass.
 */

export const CITY_GLASS_PARAM = 'cityGlass';

/** On by default; `?cityGlass=0`, `window.__canalRecallCityGlass = false` or CITY_GLASS=0 turns it off. */
export function cityGlassEnabled(search?: string): boolean {
  try {
    const g = globalThis as any;
    if (search === undefined && typeof g.__canalRecallCityGlass === 'boolean') return g.__canalRecallCityGlass;
    const q = search ?? g.location?.search;
    if (q !== undefined) return new URLSearchParams(q).get(CITY_GLASS_PARAM) !== '0';
    return g.process?.env?.CITY_GLASS !== '0';
  } catch { return true; }
}

/**
 * glass luma = base + slope x wall luma (sRGB 0..1, Rec. 709), clamped to [min, max]: the fit over 1,921 fronts. The cap
 * (0.62, L 158) is a judgement on the frames, not the fit: the game draws walls lighter than their strips (Lindengracht
 * 160-188: wall OKLab L 0.66 in game against 0.40 in the photo), so on a light wall the uncapped rule put the glass level
 * with the wall and the windows lost their read against white frames; the photo's light-wall bin (ratio 0.97) is read
 * under an exposure the light wall itself pulled down.
 */
export const CITY_GLASS_RULE = { base: 43.7 / 255, slope: 0.8, min: 0.25, max: 0.62 } as const;
/** The sample's median wall luma (0..1): the painted stops sit at the rule's glass for it. */
export const CITY_GLASS_MEDIAN_WALL = 88 / 255;

/** The glass luma (sRGB 0..1) for a wall of luma `wallLuma` (sRGB 0..1). */
export function cityGlassLuma(wallLuma: number): number {
  const r = CITY_GLASS_RULE;
  return Math.min(r.max, Math.max(r.min, r.base + r.slope * wallLuma));
}

/** The navy glazing gradient the city drew until 2026-12-02 (head, 0.55 down, sill): `?cityGlass=0`. */
export const DARK_GLASS_STOPS = ['#6f8796', '#2f4350', '#1d2a33'] as const;
/** The measured glazing gradient: neutral cool grey, a lighter head (sky), mean luma at the rule for the median wall. */
export const CITY_GLASS_STOPS = ['#909ba2', '#626b71', '#4e575d'] as const;
export type GlassStops = readonly [string, string, string];

/** The glazing gradient the city draws (stops at 0, 0.55 and 1 down the opening). */
export function glassStops(on = cityGlassEnabled()): GlassStops {
  return on ? CITY_GLASS_STOPS : DARK_GLASS_STOPS;
}

const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const luma = (c: readonly number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** The gradient at `t` (0 = head) in 0..255, after the calm lift of dark texels (paintLookAtlas.ts calmBayLayers). */
export function glassAt(stops: GlassStops, t: number, lift: number): [number, number, number] {
  const [a, b, c] = stops.map(rgb);
  const g = t < 0.55 ? a.map((v, k) => v + (b[k] - v) * (t / 0.55)) : b.map((v, k) => v + (c[k] - v) * ((t - 0.55) / 0.45));
  const lum = (g[0] + g[1] + g[2]) / 3;
  if (lum >= 90) return g as [number, number, number];
  const k = lift * (1 - lum / 90);
  return g.map(v => v + (150 - v) * k) as [number, number, number];
}

/** Mean Rec. 709 luma (sRGB 0..1) of the gradient over the pane, after the calm lift `lift` (the photo look's 0.5). */
export function paneMeanLuma(stops: GlassStops, lift: number): number {
  const N = 256;
  let sum = 0;
  for (let i = 0; i < N; i++) sum += luma(glassAt(stops, (i + 0.5) / N, lift));
  return sum / N / 255;
}

/** The photo look's calm lift (palette.ts LOOK_VARIANTS.photo.glassLift; cityGlass.test.ts holds them equal). */
export const PHOTO_GLASS_LIFT = 0.5;

const f = (v: number) => v.toFixed(5);
/**
 * GLSL: `wsGlassGain(wall)` for a drawn wall albedo `wall` (sRGB 0..1, cell x tint x gain), the factor the analytic
 * glass gradient is scaled by so its pane mean lands on `cityGlassLuma`; 1.0 when the lane is off.
 */
export function cityGlassGlsl(on = cityGlassEnabled()): string {
  if (!on) return 'float wsGlassGain(vec3 wall) { return 1.0; }';
  const r = CITY_GLASS_RULE, mean = paneMeanLuma(CITY_GLASS_STOPS, PHOTO_GLASS_LIFT);
  return `float wsGlassGain(vec3 wall) {
  float wl = dot(wall, vec3(0.2126, 0.7152, 0.0722));
  return clamp(${f(r.base)} + ${f(r.slope)} * wl, ${f(r.min)}, ${f(r.max)}) / ${f(mean)};
}`;
}
