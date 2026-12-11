/**
 * Reflective glass (`?glassReflect=1`, lane glass-reflect-20261116; prototype, off by default).
 *
 * The city look draws glass as a cell x tint lit by Lambert, plus a constant sky tint (cityLook.ts SKY_TINT): view
 * independent, so a glass curtain wall reads as opaque grey-blue cladding (Room Mate Aitana failed blind review on
 * it). A material whose glTF extras say `glassFinish: 'reflective'` takes, under the flag, a reflection of the game's
 * own sky with a Schlick Fresnel term instead of that constant:
 *
 *   r      = reflect(-v, n)                                   (world, east/north/up: the shared frame's world)
 *   env(r) = sky above the skyline (SKY horizon -> zenith), the facades opposite at the skyline, the street below it,
 *            the bands blurred by roughness; plus a sun glint on the sun side
 *   F      = f0' + (max(1 - roughness, f0') - f0') (1 - n.v)^5,  f0' = mix(f0, albedo, metalness)
 *   out    = Lambert(albedo (1 - F)(1 - metalness)) + F env(r)
 *
 * The environment is analytic (no texture, no PMREM, zero bytes): the sky is MapLibre's measured sunny gradient
 * (sunny.ts SKY), the sun is the rig's (lightRig.ts SUN_DIRECTION). There is no time-of-day gradient in the game to
 * follow. One GLSL source (GLASS_REFLECT_GLSL) and one TS copy (glassReflectInto, nodeFrame/slotMaterial.ts) share
 * the constants below.
 *
 * Flag off, or a material without the extra: no variant, define, program key or shader text changes (cityLook.ts
 * `reflect` is never set). GLBs without the tag are byte-identical (scripts/landmarks/glass-finish-tags.ts).
 */
import { SKY } from './sunny.ts';
import { SUN_DIRECTION } from '../rendererShared/lightRig.ts';

export const GLASS_REFLECT_PARAM = 'glassReflect';

/** On by default since round t (2026-11-16: no measurable frame or GPU cost, blind ING 5/5 and Aitana 3/5 for on);
 *  `?glassReflect=0`, `window.__canalRecallGlassReflect = false` or GLASS_REFLECT=0 turns it off. Only tagged glass changes. */
export function glassReflectEnabled(search?: string): boolean {
  try {
    const g = globalThis as any;
    if (search === undefined && typeof g.__canalRecallGlassReflect === 'boolean') return g.__canalRecallGlassReflect;
    const q = search ?? g.location?.search;
    if (q !== undefined) return new URLSearchParams(q).get(GLASS_REFLECT_PARAM) !== '0';
    return g.process?.env?.GLASS_REFLECT !== '0';
  } catch { return true; }
}

/** The glTF material extra a builder writes (glass-finish-tags.ts). */
export const GLASS_FINISH_EXTRA = 'glassFinish';
export const GLASS_FINISHES = ['reflective'] as const;
export type GlassFinish = typeof GLASS_FINISHES[number];
export const isGlassFinish = (v: unknown): v is GlassFinish => typeof v === 'string' && (GLASS_FINISHES as readonly string[]).includes(v);

/**
 * Coated curtain-wall glass. f0 0.6: a reflective (metal-oxide) coating, far above clear float glass (0.04). Tuned on
 * the Node frame of Room Mate Aitana (2026-11-16): at 0.25 the glass drew a flat mid blue-grey, still cladding; the
 * photo's glass is nearly as bright as the sky it mirrors. Metalness 0.2 tints the reflection with the pane's own
 * colour; roughness 0.12: slightly wavy panes.
 */
export const GLASS_REFLECT = {
  f0: 0.6,
  metalness: 0.2,
  roughness: 0.12,
  /** sin(elevation) of the skyline the street sees: the facades opposite fill the reflection below ~8 degrees up. */
  skyline: 0.14,
  /** sin(elevation) below which the reflection is the street. */
  street: -0.2,
  /** The sun glint's peak, in units of a sunlit white wall (clips to white), and its lobe exponent at roughness 0.12. */
  glintPeak: 3.0,
  /** Share of the reflected sky covered by drifting cloud (0 = the clear measured sky). */
  clouds: 0.55,
} as const;

/** The reflected surroundings (sRGB): the measured sunny sky, the facades opposite, the street. */
export const GLASS_ENV_COLOURS = { zenith: SKY.zenith, horizon: SKY.horizon, facades: '#69635c', street: '#8f887c', sun: '#fff4e2', cloud: '#e9edf0' } as const;

const lin = (v: number) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
const linHex = (hex: string): [number, number, number] => [1, 3, 5].map(i => lin(parseInt(hex.slice(i, i + 2), 16))) as [number, number, number];
export const GLASS_ENV_LINEAR = {
  zenith: linHex(GLASS_ENV_COLOURS.zenith), horizon: linHex(GLASS_ENV_COLOURS.horizon), facades: linHex(GLASS_ENV_COLOURS.facades),
  street: linHex(GLASS_ENV_COLOURS.street), sun: linHex(GLASS_ENV_COLOURS.sun), cloud: linHex(GLASS_ENV_COLOURS.cloud),
} as const;

/** Blur half-width of the skyline band (sin elevation) at a roughness. */
export const bandWidth = (roughness: number) => 0.03 + 0.5 * roughness;
/** Phong-like lobe exponent of the sun glint at a roughness (2 / r^2: ~6 degrees wide at 0.12). */
export const glintExponent = (roughness: number) => 2 / Math.max(roughness * roughness, 1e-3);

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * Cloud cover in direction r: two crossed warped sine fields on the sky dome projected to a plane (no texture), so a
 * flat curtain wall shows a mottled sky that slides as the eye moves, as real mirrored glass does. 0..1.
 */
export function cloudCover(rx: number, ry: number, rz: number): number {
  const k = 3 / (Math.max(rz, 0) + 0.3), px = rx * k, py = ry * k;
  const c = 0.5 + 0.25 * (Math.sin(px * 1.7 + Math.sin(py * 2.3)) + Math.sin(py * 1.3 + Math.sin(px * 2.9 + 1)));
  return smooth(0.45, 0.85, c);
}

/** env(r): linear radiance the unit world direction r (z up) sees, without the glint. */
export function glassEnvInto(rx: number, ry: number, rz: number, out: Float64Array | number[], roughness: number = GLASS_REFLECT.roughness): void {
  const E = GLASS_ENV_LINEAR, w = bandWidth(roughness), P = GLASS_REFLECT;
  const up = smooth(P.skyline, 1, rz), sky = smooth(P.skyline - w, P.skyline + w, rz), low = smooth(P.street - w, P.skyline, rz);
  const cloud = P.clouds * (sky > 0 ? cloudCover(rx, ry, rz) : 0);
  for (let k = 0; k < 3; k++) {
    const s0 = E.horizon[k] + (E.zenith[k] - E.horizon[k]) * up, s = s0 + (E.cloud[k] - s0) * cloud;
    const b = E.street[k] + (E.facades[k] - E.street[k]) * low;
    out[k] = b + (s - b) * sky;
  }
}

/**
 * Reflection for one pixel: n (unit, world), v (unit, toward the eye), albedo (linear). Writes the reflected radiance
 * F env + glint into `add` and returns the factor on the diffuse albedo, (1 - F)(1 - metalness) per channel into `keep`.
 */
export function glassReflectInto(n: readonly number[], v: readonly number[], albedo: readonly number[], add: Float64Array | number[], keep: Float64Array | number[],
  toSun: readonly number[] = SUN_DIRECTION, P: { f0: number; metalness: number; roughness: number; glintPeak: number } = GLASS_REFLECT): void {
  const nv = Math.max(0, Math.min(1, n[0] * v[0] + n[1] * v[1] + n[2] * v[2]));
  const rx = 2 * nv * n[0] - v[0], ry = 2 * nv * n[1] - v[1], rz = 2 * nv * n[2] - v[2];
  const env = [0, 0, 0];
  glassEnvInto(rx, ry, rz, env, P.roughness);
  const ns = n[0] * toSun[0] + n[1] * toSun[1] + n[2] * toSun[2];
  const rs = Math.max(0, rx * toSun[0] + ry * toSun[1] + rz * toSun[2]);
  const glint = ns > 0 ? P.glintPeak * Math.pow(rs, glintExponent(P.roughness)) : 0;
  const fres = Math.pow(1 - nv, 5);
  for (let k = 0; k < 3; k++) {
    const f0 = P.f0 + (albedo[k] - P.f0) * P.metalness;
    const F = f0 + (Math.max(1 - P.roughness, f0) - f0) * fres;
    add[k] = F * (env[k] + glint * GLASS_ENV_LINEAR.sun[k]);
    keep[k] = (1 - F) * (1 - P.metalness);
  }
}

const f = (x: number) => (Number.isInteger(x) ? x.toFixed(1) : String(+x.toFixed(6)));
const v3 = (c: readonly number[]) => `vec3(${c.map(f).join(', ')})`;

/**
 * GLSL of the same function. `cityGlassReflect(n, v, albedo, keep)` returns the added radiance; n and v in the
 * world (the shared frame draws with an identity view matrix, so view space is the east/north/up world; the caller
 * turns view-space vectors into the world with viewMatrix all the same).
 */
const GLASS_ENV_GLSL = /* glsl */ `vec3 cityGlassEnv(vec3 r) {
  float w = ${f(bandWidth(GLASS_REFLECT.roughness))};
  float up = smoothstep(${f(GLASS_REFLECT.skyline)}, 1.0, r.z);
  float skyK = smoothstep(${f(GLASS_REFLECT.skyline)} - w, ${f(GLASS_REFLECT.skyline)} + w, r.z);
  float lowK = smoothstep(${f(GLASS_REFLECT.street)} - w, ${f(GLASS_REFLECT.skyline)}, r.z);
  float ck = 3.0 / (max(r.z, 0.0) + 0.3);
  vec2 cp = r.xy * ck;
  float cc = smoothstep(0.45, 0.85, 0.5 + 0.25 * (sin(cp.x * 1.7 + sin(cp.y * 2.3)) + sin(cp.y * 1.3 + sin(cp.x * 2.9 + 1.0))));
  vec3 s = mix(mix(${v3(GLASS_ENV_LINEAR.horizon)}, ${v3(GLASS_ENV_LINEAR.zenith)}, up), ${v3(GLASS_ENV_LINEAR.cloud)}, ${f(GLASS_REFLECT.clouds)} * (skyK > 0.0 ? cc : 0.0));
  vec3 b = mix(${v3(GLASS_ENV_LINEAR.street)}, ${v3(GLASS_ENV_LINEAR.facades)}, lowK);
  return mix(b, s, skyK);
}`;
export const GLASS_REFLECT_GLSL = /* glsl */ `
${GLASS_ENV_GLSL}
vec3 cityGlassReflect(vec3 n, vec3 v, vec3 albedo, out vec3 keep) {
  float nv = clamp(dot(n, v), 0.0, 1.0);
  vec3 r = 2.0 * nv * n - v;
  vec3 sunDir = ${v3(SUN_DIRECTION)};
  float glint = dot(n, sunDir) > 0.0 ? ${f(GLASS_REFLECT.glintPeak)} * pow(max(dot(r, sunDir), 0.0), ${f(glintExponent(GLASS_REFLECT.roughness))}) : 0.0;
  vec3 f0 = mix(vec3(${f(GLASS_REFLECT.f0)}), albedo, ${f(GLASS_REFLECT.metalness)});
  vec3 F = f0 + (max(vec3(${f(1 - GLASS_REFLECT.roughness)}), f0) - f0) * pow(1.0 - nv, 5.0);
  keep = (1.0 - F) * ${f(1 - GLASS_REFLECT.metalness)};
  return F * (cityGlassEnv(r) + glint * ${v3(GLASS_ENV_LINEAR.sun)});
}`;

// ---------------------------------------------------------------------------------------------------------------------
// Glass with a view (`?glassView=1`, lane glass-view-20261211, docs/handoffs/lane-depth-glass-view-20261211.md B1)
// ---------------------------------------------------------------------------------------------------------------------

/**
 * Ordinary glass (the analytic windows of the facade chunks, look/windowSdf.ts, and the stock glass slot of kit and
 * recipe meshes) drew one gradient at the mean luma measured over 1,921 fronts (look/cityGlass.ts), lit by Lambert: the
 * mean is right, the picture is not. Real glass is dark where it shows a room or the row opposite and bright where it
 * mirrors the sky, and it changes as you ride. Under the flag the glass is a radiance, not an albedo (no Lambert, no
 * `wsGlassGain`):
 *
 *   v = to the eye, n = the wall's normal leaned +-tilt by the window's hash (world, east/north/up), r = reflect(-v, n)
 *   F        = f0 + (1 - f0)(1 - n.v)^5                     f0 0.06 (clear float glass)
 *   R        = min(F gain, 1)                                gain stands in for the sky's dynamic range over a room
 *   room     = I0 (1 + spread (2 h' - 1))                    a dark room, sRGB luma ~0.12 (the panoramas' rooms)
 *   curtain  on a share of windows by storey (ground / upper), one of three states by hash (parted, lower half,
 *            closed); vertical folds at 8-14 cm +-12 %, the top 15 % shaded; faded to the room on a pane under ~12 px
 *   glass    = room (1 - R) + env(r) (1 + ramp q.y) R         env = cityGlassEnv, the landmark glass's sky/row/street;
 *                                                            q.y = -1 at the pane's foot, +1 at its head
 *
 * Second pass (2026-12-11), measured on the Brederodestraat panoramas: real panes are never flat (in-pane luma CV
 * 0.16-0.34) and sit at 0.9-1.4 x the brick beside them; the first pass's capped reflection over a mid-taupe room and
 * flat curtain plates read as boards. The view varies across a pane up close (the eye ray changes), and the ramp keeps a
 * distant, uniform reflection from going flat. A rider's eye sees a ground-floor window reflect the row opposite (dark)
 * and an upper window the sky. No texture sample, no uniform:
 * arithmetic only. Tagged reflective glass (`reflect`) and measured glass (the glassTint layer) are unchanged.
 */
export const GLASS_VIEW_PARAM = 'glassView';

/** Off by default in the lane; `?glassView=1`, `window.__canalRecallGlassView = true` or GLASS_VIEW=1 turns it on. */
export function glassViewEnabled(search?: string): boolean {
  try {
    const g = globalThis as any;
    if (search === undefined && typeof g.__canalRecallGlassView === 'boolean') return g.__canalRecallGlassView;
    const q = search ?? g.location?.search;
    if (q !== undefined) return new URLSearchParams(q).get(GLASS_VIEW_PARAM) === '1';
    return g.process?.env?.GLASS_VIEW === '1';
  } catch { return false; }
}

/**
 * Step 1 measurement (temporary, `?glassDebug=1` or `window.__canalRecallGlassDebug = true`): every glass path the city
 * look draws paints a flat colour (GLASS_DEBUG_CLASSES), so a frame counts where glass pixels come from.
 */
export function glassDebugEnabled(): boolean {
  try {
    const g = globalThis as any;
    if (typeof g.__canalRecallGlassDebug === 'boolean') return g.__canalRecallGlassDebug;
    return new URLSearchParams(g.location?.search ?? '').get('glassDebug') === '1';
  } catch { return false; }
}
/** The debug classes (sRGB bytes): which code path drew the glass pixel. */
export const GLASS_DEBUG_CLASSES = [
  { name: 'analytic windows (windowSdf)', rgb: [255, 0, 0] },
  { name: 'painted cell glass (heuristic: untinted grey-blue texel)', rgb: [0, 255, 0] },
  { name: 'kit/recipe stock glass slot', rgb: [0, 0, 255] },
  { name: 'measured glass slot (glassTint)', rgb: [0, 255, 255] },
  { name: 'tagged reflective glass', rgb: [255, 0, 255] },
] as const;

/**
 * The view's constants (third pass, 2026-12-11: bright and varied, after a blind read of pass 2 found the panes "dark
 * charcoal or brown, much darker than the wall"). The panoramas at Brederodestraat 25/67 put glass at 0.93-1.16 x the
 * brick beside it (area-weighted) and count, over 47 hand-picked panes, light curtain or net 16, reflection 25, dark
 * room 6. So each window takes one of three states by hash:
 *
 *   curtain  (curtainsUpper / curtainsGround of windows): an off-white curtain or blind, closed, parted with a soft edge,
 *            or a blind drawn from the head to a hem with a soft shadow line; faint irregular folds; the reflection
 *            behind any uncovered part, and a little of it over the curtain (seen through glass);
 *   dark     (`dark` of windows): a neutral-cool room (never brown) under the Fresnel reflection;
 *   reflect  (the rest): the view mirrors at least reflMin +- reflVar of the env (a pane in a recess, seen from the
 *            street, mirrors far more than bare Fresnel), so the pane sits at the brick's tone or above.
 *
 * gain sets the Fresnel share (no cap); tilt leans each pane's normal; ramp brightens the reflected term toward the head.
 * lift: the env's skyline raised for a street window (the row opposite is a street width away), +-liftJitter by hash;
 * row*: below that skyline the reflection is the row opposite's bays and storeys at rowLo + rowAmp x bay (lit brick and
 * white frames, brighter than the env's shaded facade tone). fold/foldVar/foldAmp: faint folds, two incommensurate
 * pitches per window; head: the shade under the window head; hemShade: the soft shadow line at a blind's hem; fadePx: a
 * pane narrower than this on screen loses its curtain to the reflection behind it.
 */
export const GLASS_VIEW = {
  f0: 0.06,
  gain: 3.0,
  interior: '#1c1e21',
  curtain: '#b2aea6',
  spread: 0.2,
  tilt: 0.026,
  ramp: 0.25,
  curtainsGround: 0.4,
  curtainsUpper: 0.3,
  dark: 0.13,
  reflMin: 0.55,
  reflVar: 0.15,
  fold: 0.08,
  foldVar: 0.06,
  foldAmp: 0.08,
  head: 0.25,
  hemShade: 0.2,
  fadePx: [8, 16],
  lift: 0.32,
  liftJitter: 0.1,
  rowFreq: 40,
  rowLo: 1.0,
  rowAmp: 0.5,
  rowStorey: 30,
} as const;
export type GlassViewParams = typeof GLASS_VIEW;
export const GLASS_VIEW_INTERIOR_LINEAR = linHex(GLASS_VIEW.interior);
export const GLASS_VIEW_CURTAIN_LINEAR = linHex(GLASS_VIEW.curtain);
const fract = (x: number) => x - Math.floor(x);

/**
 * Where on its pane a pixel is: q in -1..1 across and up the pane (centre 0, head +1), xm metres across from the centre,
 * mpp metres per pixel across the pane, px the pane's width in pixels, ground 1 on the ground storey. A slot mesh's
 * pane carries none of it (PANE_NONE: the centre, wide on screen, upper storey).
 */
export type PaneAt = { qx: number; qy: number; xm: number; mpp: number; px: number; ground: number };
export const PANE_NONE: PaneAt = { qx: 0, qy: 0, xm: 0, mpp: 0, px: 1e3, ground: 0 };

export type GlassViewState = 'curtain' | 'dark' | 'reflect';
/** The state a window with hash `hash` takes on storey `ground` (1 ground, 0 upper). */
export function glassViewState(hash: number, ground: number, P: GlassViewParams = GLASS_VIEW): GlassViewState {
  const s = fract(hash * 3.71), cs = P.curtainsUpper + (P.curtainsGround - P.curtainsUpper) * ground;
  return s < cs ? 'curtain' : s < cs + P.dark ? 'dark' : 'reflect';
}

/** The room behind the glass (linear), +-spread by window. */
export function glassViewInteriorInto(hash: number, out: number[], P: GlassViewParams = GLASS_VIEW): void {
  const k = 1 + P.spread * (2 * fract(hash * 7.13) - 1), I = linHex(P.interior);
  for (let i = 0; i < 3; i++) out[i] = I[i] * k;
}

/**
 * A curtained window at `at`: the curtain's colour (linear, folds, head shade, hem shadow) into `out`, and its cover
 * 0..1 (closed, parted with a soft edge, or a blind from the head to a hem), faded out on a small pane.
 */
export function glassViewCurtainInto(hash: number, at: PaneAt, out: number[], P: GlassViewParams = GLASS_VIEW): number {
  const s = fract(hash * 5.31), e = fract(hash * 9.7);
  const hem = -0.3 + 0.8 * e;
  const cover = (s < 1 / 3 ? smooth(0.1 + 0.2 * e, 0.35 + 0.2 * e, Math.abs(at.qx)) : s < 2 / 3 ? smooth(hem - 0.05, hem + 0.05, at.qy) : 1) * smooth(P.fadePx[0], P.fadePx[1], at.px);
  const pitch = P.fold + P.foldVar * fract(hash * 17.1), w = 2 * Math.PI * at.xm / pitch;
  const fold = 1 + P.foldAmp * (1 - smooth(0.25, 0.5, at.mpp / pitch)) * (0.6 * Math.sin(w + 40 * hash) + 0.4 * Math.sin(w / 1.7 + 23 * hash));
  const head = 1 - P.head * smooth(0.62, 0.74, at.qy);
  const hemLine = s >= 1 / 3 && s < 2 / 3 ? 1 - P.hemShade * (1 - smooth(0, 0.15, at.qy - hem)) : 1;
  const C = linHex(P.curtain);
  for (let i = 0; i < 3; i++) out[i] = C[i] * fold * head * hemLine;
  return cover;
}

/** The Fresnel reflectance min(F gain, 1) for n.v = `nv`. */
export const glassViewR = (nv: number, P: { f0: number; gain: number } = GLASS_VIEW): number => {
  const c = Math.max(0, Math.min(1, nv));
  return Math.min((P.f0 + (1 - P.f0) * (1 - c) ** 5) * P.gain, 1);
};

/** The pane's normal leaned by its hash (tilt rad about the horizontal and the vertical), unit. */
export function glassViewTilt(n: readonly number[], hash: number, P: GlassViewParams = GLASS_VIEW): number[] {
  let tx = -n[1], ty = n[0];
  const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
  const a = P.tilt * (2 * fract(hash * 13.7) - 1), b = P.tilt * (2 * fract(hash * 29.3) - 1);
  const m = [n[0] + a * tx, n[1] + a * ty, n[2] + b], l = Math.hypot(m[0], m[1], m[2]);
  return m.map(c => c / l);
}

/** The skyline lift of a window with hash `hash` (subtracted from r.z before the env). */
export const glassViewLift = (hash: number, P: GlassViewParams = GLASS_VIEW): number => P.lift + P.liftJitter * (2 * fract(hash * 11.3) - 1);

/** The reflection state's floor on R for a window with hash `hash`. */
export const glassViewReflMin = (hash: number, P: GlassViewParams = GLASS_VIEW): number => P.reflMin + P.reflVar * (2 * fract(hash * 23.1) - 1);

/** TS twin of `cityGlassView`: linear radiance of ordinary glass for n (unit, world), v (unit, toward the eye), hash 0..1. */
export function glassViewInto(n0: readonly number[], v: readonly number[], hash: number, out: Float64Array | number[], at: PaneAt = PANE_NONE, P: GlassViewParams = GLASS_VIEW): void {
  const n = glassViewTilt(n0, hash, P);
  const nv = Math.max(0, Math.min(1, n[0] * v[0] + n[1] * v[1] + n[2] * v[2]));
  const rx = 2 * nv * n[0] - v[0], ry = 2 * nv * n[1] - v[1], rz = 2 * nv * n[2] - v[2] - glassViewLift(hash, P);
  const env = [0, 0, 0];
  glassEnvInto(rx, ry, rz, env);
  const below = 1 - smooth(-0.05, 0.05, rz);
  const bay = smooth(0.35, 0.65, 0.5 + 0.5 * Math.sin(Math.atan2(ry, rx) * P.rowFreq + hash * 6.2831853));
  const row = 1 + ((P.rowLo + P.rowAmp * bay) * (0.8 + 0.2 * Math.sin(rz * P.rowStorey + hash * 17)) - 1) * below;
  const k = (1 + P.ramp * at.qy) * row;
  for (let c = 0; c < 3; c++) env[c] *= k;
  const state = glassViewState(hash, at.ground, P), F = glassViewR(nv, P), Rr = Math.min(1, Math.max(F, glassViewReflMin(hash, P)));
  const I = [0, 0, 0];
  glassViewInteriorInto(hash, I, P);
  const R = state === 'dark' ? F : Rr;
  for (let c = 0; c < 3; c++) out[c] = I[c] * (1 - R) + env[c] * R;
  if (state !== 'curtain') return;
  const C = [0, 0, 0], cover = glassViewCurtainInto(hash, at, C, P);
  for (let c = 0; c < 3; c++) out[c] += (C[c] * (1 - 0.5 * F) + env[c] * 0.5 * F - out[c]) * cover;
}

/**
 * GLSL: `cityGlassView(n, v, hash, qa, px, ground)` (world n and v as in cityGlassReflect; qa = (q.x, q.y, xm, mpp) and
 * px, ground as PaneAt) and `cityGlassHash(key)`, a hash constant over a window. Carries cityGlassEnv, so a program never
 * includes both this and GLASS_REFLECT_GLSL (cityLook.ts).
 */
export const GLASS_VIEW_GLSL = /* glsl */ `
${GLASS_ENV_GLSL}
float cityGlassHash(vec3 k) { return fract(sin(dot(k, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
vec3 cityGlassView(vec3 n, vec3 v, float hash, vec4 qa, float px, float ground) {
  vec2 cityT = normalize(vec2(-n.y, n.x) + vec2(1e-6, 0.0));
  n = normalize(n + vec3(${f(GLASS_VIEW.tilt)} * (2.0 * fract(hash * 13.7) - 1.0) * cityT, ${f(GLASS_VIEW.tilt)} * (2.0 * fract(hash * 29.3) - 1.0)));
  float nv = clamp(dot(n, v), 0.0, 1.0);
  float F = min((${f(GLASS_VIEW.f0)} + ${f(1 - GLASS_VIEW.f0)} * pow(1.0 - nv, 5.0)) * ${f(GLASS_VIEW.gain)}, 1.0);
  vec3 r = 2.0 * nv * n - v - vec3(0.0, 0.0, ${f(GLASS_VIEW.lift)} + ${f(GLASS_VIEW.liftJitter)} * (2.0 * fract(hash * 11.3) - 1.0));
  float bay = smoothstep(0.35, 0.65, 0.5 + 0.5 * sin(atan(r.y, r.x) * ${f(GLASS_VIEW.rowFreq)} + hash * 6.2831853));
  float row = mix(1.0, (${f(GLASS_VIEW.rowLo)} + ${f(GLASS_VIEW.rowAmp)} * bay) * (0.8 + 0.2 * sin(r.z * ${f(GLASS_VIEW.rowStorey)} + hash * 17.0)), 1.0 - smoothstep(-0.05, 0.05, r.z));
  vec3 env = cityGlassEnv(r) * (1.0 + ${f(GLASS_VIEW.ramp)} * qa.y) * row;
  float s = fract(hash * 3.71), cs = mix(${f(GLASS_VIEW.curtainsUpper)}, ${f(GLASS_VIEW.curtainsGround)}, ground);
  float R = s >= cs && s < cs + ${f(GLASS_VIEW.dark)} ? F : min(1.0, max(F, ${f(GLASS_VIEW.reflMin)} + ${f(GLASS_VIEW.reflVar)} * (2.0 * fract(hash * 23.1) - 1.0)));
  vec3 o = mix(${v3(GLASS_VIEW_INTERIOR_LINEAR)} * (1.0 + ${f(GLASS_VIEW.spread)} * (2.0 * fract(hash * 7.13) - 1.0)), env, R);
  if (s < cs) {
    float st = fract(hash * 5.31), e = fract(hash * 9.7), hem = -0.3 + 0.8 * e;
    float cover = (st < ${f(1 / 3)} ? smoothstep(0.1 + 0.2 * e, 0.35 + 0.2 * e, abs(qa.x)) : st < ${f(2 / 3)} ? smoothstep(hem - 0.05, hem + 0.05, qa.y) : 1.0) * smoothstep(${f(GLASS_VIEW.fadePx[0])}, ${f(GLASS_VIEW.fadePx[1])}, px);
    float pitch = ${f(GLASS_VIEW.fold)} + ${f(GLASS_VIEW.foldVar)} * fract(hash * 17.1), w = 6.2831853 * qa.z / pitch;
    float fold = 1.0 + ${f(GLASS_VIEW.foldAmp)} * (1.0 - smoothstep(0.25, 0.5, qa.w / pitch)) * (0.6 * sin(w + 40.0 * hash) + 0.4 * sin(w / 1.7 + 23.0 * hash));
    float hemLine = st >= ${f(1 / 3)} && st < ${f(2 / 3)} ? 1.0 - ${f(GLASS_VIEW.hemShade)} * (1.0 - smoothstep(0.0, 0.15, qa.y - hem)) : 1.0;
    vec3 cur = ${v3(GLASS_VIEW_CURTAIN_LINEAR)} * fold * (1.0 - ${f(GLASS_VIEW.head)} * smoothstep(0.62, 0.74, qa.y)) * hemLine;
    o = mix(o, cur * (1.0 - 0.5 * F) + env * 0.5 * F, cover);
  }
  return o;
}`;
