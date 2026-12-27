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
import { CLEAR_GLASS, CLEAR_WINDOWS, SOFT_GLASS } from './clearWindows.ts';
import { HOME_BLIND_UP, HOME_ROOMS, HOME_ROOM_DECLS, HOME_ROOM_GLSL, homeRoomView } from './homeRooms.ts';
import { SKY } from './sunny.ts';
import { TIME, type TimeLook } from './timeOfDay.ts';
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
export const GLASS_ENV_COLOURS = { zenith: TIME?.sky.zenith ?? SKY.zenith, horizon: TIME?.sky.horizon ?? SKY.horizon, facades: TIME?.mirrored.facades ?? '#69635c', street: TIME?.mirrored.street ?? '#8f887c', sun: TIME?.glow.colour ?? '#fff4e2', cloud: TIME?.sky.haze ?? '#e9edf0' };

const lin = (v: number) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
const fract = (x: number) => x - Math.floor(x);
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

/**
 * `?glassCost=1` (debug, measuring only; never on in the shipped path): materials the glass view applies to read the
 * flag when they compile, and `window.__canalGlassCost.set(on)` flips `__canalRecallGlassView` and recompiles them in a
 * held page, so off and on are timed on the same world and GPU state (scripts/perf glass cost, lane glass-view).
 */
export function glassCostEnabled(search?: string): boolean {
  try {
    const q = search ?? (globalThis as any).location?.search;
    return q !== undefined && new URLSearchParams(q).get('glassCost') === '1';
  } catch { return false; }
}
/** Registers a live material's refresh (one set across every bundle that carries the city look, on the page global). */
export function glassCostTrack(_material: unknown, refresh: () => void): void {
  const g = globalThis as any;
  const set: Set<() => void> = (g.__canalGlassCostRefresh ??= new Set());
  set.add(refresh);
  g.__canalGlassCost ??= { set(on: boolean) { g.__canalRecallGlassView = on; for (const r of g.__canalGlassCostRefresh) r(); return g.__canalGlassCostRefresh.size; } };
}

/**
 * On by default since 2026-12-12 (owner approved, after the coherent glass won the blind read 4 of 4, lane
 * glass-coherent-20261212). `?glassView=0`, `window.__canalRecallGlassView = false` or GLASS_VIEW=0 turns it off;
 * `?glassView=1` (or any other value) keeps it on.
 */
export const GLASS_VIEW_DEFAULT = true;
export function glassViewEnabled(search?: string): boolean {
  try {
    const g = globalThis as any;
    if (search === undefined && typeof g.__canalRecallGlassView === 'boolean') return g.__canalRecallGlassView;
    const q = search ?? g.location?.search;
    if (q !== undefined) { const v = new URLSearchParams(q).get(GLASS_VIEW_PARAM); return v === null ? GLASS_VIEW_DEFAULT : v !== '0'; }
    const e = g.process?.env?.GLASS_VIEW;
    return e === undefined ? GLASS_VIEW_DEFAULT : e !== '0';
  } catch { return GLASS_VIEW_DEFAULT; }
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
 * The view's constants. Pass 3 (2026-12-11, won the blind read 5/5): bright and varied. The panoramas at Brederodestraat
 * 25/67 put glass at 0.93-1.16 x the brick beside it (area-weighted) and count, over 47 hand-picked panes, covered 16,
 * reflection 25, dark room 6. So each window takes one of three states by hash:
 *
 *   covered  (coveredUpper / coveredGround of windows), one of three kinds by hash, shares by the window's muntin
 *            (a plain post-war pane is mostly a roller blind, a c19 sash mostly a net curtain):
 *            - roller blind: smooth off-white, drawn from the head to a hem (or fully); the hem a thin darker bar with a
 *              soft shadow below it on the reflecting glass;
 *            - net curtain: bright, nearly smooth, the reflection faintly through it;
 *            - drawn curtain (the minority): folds whose pitch and depth differ per window, closed or parted softly;
 *   dark     (`dark` of windows): a neutral-cool room (never brown) under the Fresnel reflection;
 *   reflect  (the rest): the view mirrors at least reflMin +- reflVar of the env, so the pane sits at the brick's tone.
 *
 * Pass 3b (the judge's artefacts): no shared stripe texture (folds only on drawn curtains, pitch 6-20 cm and depth
 * 5-15 % by hash); the half-drawn blind's hem is a hem, and the glass under it reflects; the sky/row boundary is a soft
 * blend over skyBlend of r.z (a hard skyline cut through a large pane drew a hard diagonal light shape).
 *
 * gain sets the Fresnel share (no cap); tilt leans each pane's normal; ramp brightens the reflected term toward the head.
 * lift: the skyline raised for a street window (the row opposite is a street width away), +-liftJitter by hash;
 * row*: below it the reflection is the row opposite's bays and storeys at rowLo + rowAmp x bay x the env's facade tone;
 * fadePx: a pane narrower than this on screen loses a blind or drawn curtain to the reflection behind it.
 */
export const GLASS_VIEW = {
  f0: 0.06,
  gain: 3.0,
  interior: '#1c1e21',
  curtain: '#b2aea6',
  roller: '#b3afa7',
  net: '#c6c3bc',
  netCover: 0.62,
  spread: 0.2,
  tilt: 0.026,
  ramp: 0.25,
  coveredGround: 0.4,
  coveredUpper: 0.3,
  dark: 0.1,
  reflMin: 0.58,
  reflVar: 0.15,
  /** Covered kinds, cumulative [roller, net] (drawn curtain the rest), on a plain pane and on a pane with muntins. */
  kindsPlain: [0.6, 0.85],
  kindsMuntin: [0.25, 0.8],
  foldPitch: [0.06, 0.2],
  foldDepth: [0.05, 0.15],
  head: 0.25,
  /** Shares of Venetian and roller blinds let down to the sill, and of drawn curtains standing apart. */
  fullVenetian: 0.3,
  fullRoller: 0.2,
  parted: 0.5,
  hemBar: 0.4,
  hemShadow: 0.3,
  fadePx: [8, 16],
  lift: 0.32,
  liftJitter: 0.1,
  skyBlend: 0.18,
  rowFreq: 40,
  rowLo: 1.0,
  rowAmp: 0.5,
  rowStorey: 30,
  /** The row opposite's tone (sRGB): the env's facades. */
  rowTone: GLASS_ENV_COLOURS.facades as string,
  /** Coherent glass only (GLASS_VIEW_COHERENT): the share of windows that take their own state, not their house's. */
  depart: 0,
  /** Coherent glass only: a pane wider than this (m) never takes a covered state (a large glazed unit reflects). */
  coverMaxM: Infinity,
  /** Parallax recess (in half-pane units, 0 = flat) for coverings behind the glass. */
  coverParallax: 0,
  /** Virtual 3D room depth (in half-pane units, 0 = flat) for the dark room interior. */
  roomDepth: 0,
  /** Per-window virtual room box XY shift (0 = centered) so adjacent windows see different room angles. */
  roomShift: 0,
  /** Share of roller-blind windows that render as analytic Venetian horizontal slats (0 = none). */
  venetianShare: 0,
  /** Warm 2700K interior lamp glow strength in 3D dark rooms (0 = off). */
  lampWarmth: 0,
} as const;
type Widen<T> = { readonly [K in keyof T]: T[K] extends number ? number : T[K] extends readonly number[] ? readonly number[] : T[K] extends string ? string : T[K] };
export type GlassViewParams = Widen<typeof GLASS_VIEW>;

/**
 * Coherent glass (lane glass-coherent-20261212, default; `?glassCoherent=0` restores the per-window view above). The owner,
 * on Eerste Helmersstraat: "why do the windows look like a patchwork?" Each window drew its state, covering, room
 * lightness, tilt, skyline and reflection floor from its own hash, so one front read white net, black room, sky, blind,
 * window by window. Real fronts cluster: one household keeps one kind of blind or curtain, and one front at one angle
 * mirrors the same row. On Rozengracht (rozengracht-mixed) the owner also read "blue on one level and brown on another"
 * and a sky-to-brown gradient down a white front. So, under the coherent rule:
 *
 *   house    a hash of the front's uv origin (the world point of facade uv (0, 0): the building's wall run start,
 *            quantised to houseGrid m in plan), the same for every window of the front on every storey;
 *   state    (covered / dark / reflect), covering kind, blind hem, curtain folds, skyline lift, reflection floor and the
 *            reflected row's phase from the house hash; a `depart` share of windows (by their own hash) take their own;
 *            one covered threshold for every storey (coveredUpper = coveredGround), so a front never flips by storey;
 *   window   only a small pane tilt (tilt) and room lightness (spread) stay per window;
 *   skyline  lifted (lift 0.75 +- 0.04) and blended over skyBlend 0.35: on a narrow street the row opposite fills the glass,
 *            the sky shows only softly in the highest panes seen steeply;
 *   row      a neutral, slightly cool facade tone (rowTone), its bays at a lower contrast (rowAmp), not the warm env tone
 *            that read brown over the dark room; pass 2 (blind read, Brederodestraat 25 "flat dark slabs" beside a photo
 *            of pale panes): the row lighter (#85868a, was #68696b) and the floor on R 0.64 (was 0.58);
 *   sashes   a c19 sash (muntins) leans to net curtains (kindsMuntin: roller 15 %, net 70 %, drawn 15 %);
 *   big      a pane wider than coverMaxM (1.8 m: a shop window, a post-war glazed bay) never takes a covered state; it
 *            reflects (Rozengracht's bay "too pale and flat, almost like wall panels").
 *
 * Shares: by construction covered 0.345, dark 0.12, reflect 0.535 of houses (the departures draw the same distribution; panes over coverMaxM reflect);
 * drawn over the windows of four real detail cells (Eerste Helmersstraat, Brederodestraat, Rozengracht, Jacob van
 * Lennepstraat; 584k windows in ~41k fronts) 0.340 / 0.129 / 0.531; measured at Brederodestraat 0.34 / 0.13 /
 * 0.53 over 47 panes.
 */
export const GLASS_VIEW_COHERENT: GlassViewParams = {
  ...GLASS_VIEW,
  interior: '#2b2e34',
  curtain: '#9a968f',
  roller: '#9c9993',
  net: '#aba8a2',
  netCover: 0.50,
  coveredGround: 0.345,
  coveredUpper: 0.345,
  dark: 0.12,
  tilt: 0.008,
  spread: 0.06,
  lift: 0.75,
  liftJitter: 0.04,
  skyBlend: 0.35,
  rowAmp: 0.3,
  rowTone: '#85868a',
  reflMin: 0.64,
  reflVar: 0.06,
  kindsMuntin: [0.15, 0.85],
  depart: 0.10,
  coverMaxM: 1.8,
  coverParallax: 0.09,
  roomDepth: 1.35,
  roomShift: 0.35,
  venetianShare: 0.25,
  lampWarmth: 0.35,
  ...(CLEAR_WINDOWS ? CLEAR_GLASS : {}),
};
/** Plan grid (m) the front's uv origin is quantised to for its house hash. */
export const GLASS_HOUSE_GRID_M = 2.0;
export const GLASS_COHERENT_PARAM = 'glassCoherent';
/** On by default; `?glassCoherent=0`, `window.__canalRecallGlassCoherent = false` or GLASS_COHERENT=0 restores the per-window view. */
export function glassCoherentEnabled(search?: string): boolean {
  try {
    const g = globalThis as any;
    if (search === undefined && typeof g.__canalRecallGlassCoherent === 'boolean') return g.__canalRecallGlassCoherent;
    const q = search ?? g.location?.search;
    if (q !== undefined) return new URLSearchParams(q).get(GLASS_COHERENT_PARAM) !== '0';
    return g.process?.env?.GLASS_COHERENT !== '0';
  } catch { return true; }
}
/** The hash a window draws its state from under the coherent rule: its house's, or its own on a `depart` share. */
export const glassViewPick = (house: number, hash: number, P: GlassViewParams = GLASS_VIEW_COHERENT): number => (fract(hash * 41.7) < P.depart ? hash : house);
export const GLASS_VIEW_INTERIOR_LINEAR = linHex(GLASS_VIEW.interior);
export const GLASS_VIEW_CURTAIN_LINEAR = linHex(GLASS_VIEW.curtain);
export const GLASS_VIEW_ROLLER_LINEAR = linHex(GLASS_VIEW.roller);
export const GLASS_VIEW_NET_LINEAR = linHex(GLASS_VIEW.net);
/** The env's sky is sampled at least this high (above the env's own skyline band), the row opposite drawn here. */
const SKY0 = GLASS_REFLECT.skyline + bandWidth(GLASS_REFLECT.roughness) + 0.01;

/**
 * Where on its pane a pixel is: q in -1..1 across and up the pane (centre 0, head +1), xm metres across from the centre,
 * mpp metres per pixel across the pane, px the pane's width in pixels, ground 1 on the ground storey, muntin the
 * window's muntin code (0 plain). A slot mesh's pane carries none of it (PANE_NONE).
 */
export type PaneAt = { qx: number; qy: number; xm: number; mpp: number; px: number; ground: number; muntin?: number; /** The pane's width in metres (coherent glass: coverMaxM). */ wm?: number; /** A model's pane: the pixel (metres, z up) and its distance from the eye (glassRowInto). */ row?: readonly [number, number, number, number] };
export const PANE_NONE: PaneAt = { qx: 0, qy: 0, xm: 0, mpp: 0, px: 1e3, ground: 0, muntin: 0 };

export type GlassViewState = 'covered' | 'dark' | 'reflect';
/** The state a window with hash `hash` takes on storey `ground` (1 ground, 0 upper). */
export function glassViewState(hash: number, ground: number, P: GlassViewParams = GLASS_VIEW): GlassViewState {
  const s = fract(hash * 3.71), cs = P.coveredUpper + (P.coveredGround - P.coveredUpper) * ground;
  return s < cs ? 'covered' : s < cs + P.dark ? 'dark' : 'reflect';
}
export type GlassViewKind = 'roller' | 'net' | 'curtain' | 'venetian';
/** The covering a covered window has: by hash, with shares by its muntin (plain or not). */
export function glassViewKind(hash: number, muntin = 0, P: GlassViewParams = GLASS_VIEW): GlassViewKind {
  const k = fract(hash * 5.31), c = muntin > 0.5 ? P.kindsMuntin : P.kindsPlain;
  if (k < c[0]) return P.venetianShare > 0 && fract(hash * 31.7) < P.venetianShare ? 'venetian' : 'roller';
  return k < c[1] ? 'net' : 'curtain';
}

/** The room behind the glass (linear), +-spread by window. */
export function glassViewInteriorInto(hash: number, out: number[], P: GlassViewParams = GLASS_VIEW): void {
  const k = 1 + P.spread * (2 * fract(hash * 7.13) - 1), I = linHex(P.interior);
  for (let i = 0; i < 3; i++) out[i] = I[i] * k;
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

/** The skyline lift of a window with hash `hash` (subtracted from r.z). */
export const glassViewLift = (hash: number, P: GlassViewParams = GLASS_VIEW): number => P.lift + P.liftJitter * (2 * fract(hash * 11.3) - 1);
/** The reflection state's floor on R for a window with hash `hash`. */
export const glassViewReflMin = (hash: number, P: GlassViewParams = GLASS_VIEW): number => P.reflMin + P.reflVar * (2 * fract(hash * 23.1) - 1);

/** The reflected view (linear) for the lifted direction r: the row opposite below a soft skyline, the sky above. */
export function glassViewEnvInto(rx: number, ry: number, rz: number, hash: number, qy: number, out: number[], P: GlassViewParams = GLASS_VIEW): void {
  // The sky above the row: the env's gradient without its clouds (a pane shows too little sky for them; they cost
  // four sines a glass fragment, lane glass-view 2026-12-11 paired timing).
  const H = GLASS_ENV_LINEAR.horizon, Z = GLASS_ENV_LINEAR.zenith, up = smooth(GLASS_REFLECT.skyline, 1, Math.max(rz, 0) + SKY0);
  const sky = [0, 1, 2].map(c => H[c] + (Z[c] - H[c]) * up);
  const bay = smooth(0.35, 0.65, 0.5 + 0.5 * Math.sin(Math.atan2(ry, rx) * P.rowFreq + hash * 6.2831853));
  const row = (P.rowLo + P.rowAmp * bay) * (0.8 + 0.2 * Math.sin(rz * P.rowStorey + hash * 17));
  const t = smooth(-P.skyBlend, P.skyBlend, rz), k = 1 + P.ramp * qy, E = linHex(P.rowTone);
  for (let c = 0; c < 3; c++) out[c] = (E[c] * row + (sky[c] - E[c] * row) * t) * k;
}

/**
 * Virtual 3D ray-box dark room behind the glass (for `dark` panes and the interior behind `reflect`):
 * casts a tangent-space ray into [-1, 1] x [-1, 1] x [0, roomDepth] and shades ceiling, side walls,
 * floor, and back wall with depth falloff, corner AO, and an occasional soft warm interior lamp glow.
 */
function glassViewRoomShade(
  I: readonly number[],
  qx: number,
  qy: number,
  vx: number,
  vy: number,
  vz: number,
  roomDepth: number,
  roomShift: number,
  lampWarmth: number,
  wHash: number,
  out: number[],
): void {
  const ox = roomShift * (2 * fract(wHash * 37.9) - 1);
  const oy = 0.6 * roomShift * (2 * fract(wHash * 47.3) - 1);
  const cx = Math.max(-0.998, Math.min(0.998, (qx + ox) / (1 + roomShift)));
  const cy = Math.max(-0.998, Math.min(0.998, (qy + oy) / (1 + 0.6 * roomShift)));
  const tz = roomDepth / vz;
  const tx = vx > 1e-4 ? (1 - cx) / vx : vx < -1e-4 ? (-1 - cx) / vx : 1e5;
  const ty = vy > 1e-4 ? (1 - cy) / vy : vy < -1e-4 ? (-1 - cy) / vy : 1e5;
  const tHit = Math.min(tz, tx, ty);
  const hx = cx + vx * tHit, hy = cy + vy * tHit, hz = vz * tHit;
  const df = Math.max(0, Math.min(1, hz / roomDepth));
  let gain = 1.0;
  let warmR = 0, warmG = 0, warmB = 0;
  const hasLamp = lampWarmth > 0 && fract(wHash * 53.1) < 0.35;
  const lampX = 0.28 * (2 * fract(wHash * 19.7) - 1);
  if (tHit === tz) {
    const edge = Math.max(Math.abs(hx), Math.abs(hy));
    gain = 0.70 + 0.28 * (1 - smooth(0.45, 1.0, edge));
    if (hasLamp) {
      const dLamp = Math.hypot(hx - lampX, hy - 0.12);
      const glow = lampWarmth * 0.75 * (1 - smooth(0.05, 0.70, dLamp));
      warmR = glow * 1.5; warmG = glow * 1.12; warmB = glow * 0.72;
    }
  } else if (tHit === tx) {
    gain = 1.15 - 0.43 * df;
  } else if (vy > 0) {
    gain = 1.28 - 0.43 * df;
    if (hasLamp) {
      const dCeil = Math.hypot(hx - lampX, df - 0.55);
      const cGlow = lampWarmth * (1 - smooth(0.04, 0.40, dCeil));
      warmR = cGlow * 1.6; warmG = cGlow * 1.25; warmB = cGlow * 0.80;
    }
  } else {
    gain = 0.85 - 0.30 * df;
  }
  out[0] = I[0] * gain + warmR * 0.14;
  out[1] = I[1] * gain + warmG * 0.14;
  out[2] = I[2] * gain + warmB * 0.14;
}

/**
 * A covered window at `at` over `behind` (the reflecting glass, linear): writes the pane's colour into out.
 * roller: hem from the head (fully drawn on a fifth of blinds), a darker bar at the hem and a soft shadow below it;
 * net: the net over the glass at netCover, nearly smooth; curtain: folds, closed or parted.
 * When `coverParallax > 0` and `wm > 0.01`, offsets UVs by the tangent-space view ray so coverings sit physically behind the glass.
 */
export function glassViewCoverInto(
  hash: number,
  at: PaneAt,
  behind: readonly number[],
  F: number,
  out: number[],
  P: GlassViewParams = GLASS_VIEW,
  ray?: readonly [number, number, number],
): void {
  const kind = glassViewKind(hash, at.muntin ?? 0, P), e = fract(hash * 9.7), fade = smooth(P.fadePx[0], P.fadePx[1], at.px);
  const edge = Math.min(0.2, Math.max(0.02, 3 / Math.max(at.px, 1)));
  for (let c = 0; c < 3; c++) out[c] = behind[c];
  const hasParallax = P.coverParallax > 0 && (at.wm ?? 0) > 0.01 && ray !== undefined;
  const depthScale = kind === 'net' ? 0.7 : kind === 'curtain' ? 1.25 : kind === 'venetian' ? 0.9 : 1.0;
  const d = hasParallax ? P.coverParallax * depthScale : 0;
  const vx = ray ? ray[0] : 0, vy = ray ? ray[1] : 0, vz = ray ? ray[2] : 1;
  const qx = at.qx + (vx / vz) * d;
  const qy = at.qy + (vy / vz) * d;
  const xm = at.xm + (vx / vz) * (d * 0.5 * (at.wm ?? 0));
  const revealAo = hasParallax
    ? (1 - 0.14 * smooth(0.84, 1.0, Math.abs(qx))) * (1 - 0.16 * smooth(0.84, 1.0, qy))
    : 1;
  const inBox = !hasParallax || (Math.abs(qx) <= 1.0 && Math.abs(qy) <= 1.0);
  if (kind === 'net') {
    if (!inBox) return;
    const N = linHex(P.net), s = (0.9 + 0.1 * qy) * revealAo;
    for (let c = 0; c < 3; c++) out[c] += (N[c] * s * (1 - 0.5 * F) - out[c]) * P.netCover;
    return;
  }
  if (kind === 'venetian') {
    if (!inBox) return;
    const hem = e < P.fullVenetian ? -1.2 : -0.7 + 1.4 * e;
    const cover = smooth(hem - edge, hem + edge, qy) * fade;
    const slatFreq = 18 + 10 * fract(hash * 23.7);
    const slatPitch = 0.85 / slatFreq;
    const aa = 1 - smooth(0.12, 0.24, at.mpp / slatPitch);
    const slatPhase = fract(qy * slatFreq * 0.5 + hash * 7.1);
    const slatTilt = 0.25 + 0.55 * fract(hash * 31.3);
    const slatShade = 0.52 + 0.48 * slatTilt + 0.38 * aa * (Math.sin(slatPhase * 6.2831853) * 0.65 - 0.15);
    const shadow = 1 - P.hemShadow * fade * (1 - smooth(0, 0.25, hem - qy)) * (1 - smooth(hem - edge, hem + edge, qy));
    const B = linHex(P.roller);
    for (let c = 0; c < 3; c++) out[c] = (out[c] * shadow) + (B[c] * slatShade * revealAo * (1 - 0.35 * F) - out[c] * shadow) * cover * 0.88;
    return;
  }
  if (kind === 'roller') {
    if (!inBox) return;
    const hem = e < P.fullRoller ? -1.2 : -0.6 + 1.3 * e;
    const cover = smooth(hem - edge, hem + edge, qy) * fade;
    const bar = 1 - P.hemBar * (1 - smooth(0, 2 * edge + 0.04, qy - hem)) * smooth(hem - edge, hem, qy);
    const shadow = 1 - P.hemShadow * fade * (1 - smooth(0, 0.25, hem - qy)) * (1 - smooth(hem - edge, hem + edge, qy));
    const B = linHex(P.roller), s = (0.82 + 0.18 * smooth(-1, 1, -qy)) * revealAo;
    for (let c = 0; c < 3; c++) out[c] = (out[c] * shadow) + (B[c] * s * bar * (1 - 0.4 * F) - out[c] * shadow) * cover;
    return;
  }
  if (!inBox) return;
  const parted = fract(hash * 19.3) < P.parted;
  const cover = (parted ? smooth(0.1 + 0.2 * e, 0.3 + 0.2 * e, Math.abs(qx)) : 1) * fade;
  const pitch = P.foldPitch[0] + (P.foldPitch[1] - P.foldPitch[0]) * fract(hash * 17.1), depth = P.foldDepth[0] + (P.foldDepth[1] - P.foldDepth[0]) * fract(hash * 21.7);
  const w = 2 * Math.PI * xm / pitch;
  const fold = 1 + depth * (1 - smooth(0.16, 0.34, at.mpp / pitch)) * (0.5 * Math.sin(w + 40 * hash) + 0.3 * Math.sin(w * 0.618 + 23 * hash) + 0.2 * Math.sin(w * 1.37 + 7 * hash));
  const C = linHex(P.curtain), head = (1 - P.head * smooth(0.62, 0.74, qy)) * revealAo;
  for (let c = 0; c < 3; c++) out[c] += (C[c] * fold * head * (1 - 0.5 * F) - out[c]) * cover;
}

/**
 * TS twin of `cityGlassView`: linear radiance of ordinary glass for n (unit, world), v (unit, toward the eye), hash 0..1.
 * With `house` (the coherent rule, P GLASS_VIEW_COHERENT): the state and covering come from glassViewPick(house, hash),
 * the pane's tilt and room lightness from the window's own hash. Without it, the per-window view exactly.
 */
export function glassViewInto(n0: readonly number[], v: readonly number[], hash: number, out: Float64Array | number[], at: PaneAt = PANE_NONE, P: GlassViewParams = GLASS_VIEW, house?: number): void {
  const h = house === undefined ? hash : glassViewPick(house, hash, P);
  const n = glassViewTilt(n0, hash, P);
  const nv = Math.max(0, Math.min(1, n[0] * v[0] + n[1] * v[1] + n[2] * v[2]));
  const env = [0, 0, 0];
  glassViewEnvInto(2 * nv * n[0] - v[0], 2 * nv * n[1] - v[1], 2 * nv * n[2] - v[2] - glassViewLift(h, P), h, at.qy, env, P);
  if (at.row && house !== undefined && Math.abs(n[2]) < 0.5) glassRowInto([2 * nv * n[0] - v[0], 2 * nv * n[1] - v[1], 2 * nv * n[2] - v[2]], n, at.row, at.row[3], env, P);
  const s0 = glassViewState(h, at.ground, P), F = glassViewR(nv, P);
  // Coherent glass: a large glazed unit reflects rather than draw one pale blind across it.
  const state = s0 === 'covered' && (at.wm ?? 0) > P.coverMaxM ? 'reflect' : s0;
  // Dark-room LOD: gentle 0.22 close-up floor prevents pitch-black upper-window holes while keeping 3D interior depth; lifts to 0.58 at mid-distance.
  const darkFloor = P.roomDepth > 0 ? 0.22 + 0.36 * (1 - smooth(10, 28, at.px)) : 0;
  const R = state === 'dark' ? Math.max(F, darkFloor) : Math.min(1, Math.max(F, glassViewReflMin(h, P)));
  const I = [0, 0, 0], g = [0, 0, 0];
  glassViewInteriorInto(hash, I, P);
  let ray: [number, number, number] | undefined;
  if ((P.coverParallax > 0 || P.roomDepth > 0) && (at.wm ?? 0) > 0.01) {
    let tx = -n[1], ty = n[0];
    const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    const bx = n[1] * 0 - n[2] * ty, by = n[2] * tx - n[0] * 0, bz = n[0] * ty - n[1] * tx;
    const bl = Math.hypot(bx, by, bz) || 1;
    const vx = -(v[0] * tx + v[1] * ty), vy = -(v[0] * bx + v[1] * by + v[2] * bz) / bl;
    const vz = Math.max(nv, 0.08);
    ray = [vx, vy, vz];
    if (P.roomDepth > 0) glassViewRoomShade(I, at.qx, at.qy, vx, vy, vz, P.roomDepth, P.roomShift, P.lampWarmth, hash, I);
  }
  for (let c = 0; c < 3; c++) g[c] = I[c] * (1 - R) + env[c] * R;
  if (state === 'covered') glassViewCoverInto(h, at, g, F, g, P, ray);
  for (let c = 0; c < 3; c++) out[c] = g[c];
}
/** The coherent view (the default): glassViewInto with the window's house hash and GLASS_VIEW_COHERENT. */
export const glassViewCoherentInto = (n0: readonly number[], v: readonly number[], hash: number, house: number, out: Float64Array | number[], at: PaneAt = PANE_NONE, P: GlassViewParams = GLASS_VIEW_COHERENT): void =>
  glassViewInto(n0, v, hash, out, at, P, house);

/**
 * What a custom model's pane reflects: the row across a street `streetM` wide, as houses with storeys and windows and
 * the sky over their roofs. A model's glass has no window table (PANE_NONE), so one pane can be a whole shopfront; the
 * soft bars of glassViewEnvInto, fine in a 1 m window, then spread into metre-wide blurs (David 2026-12-22 on the
 * Kalverstraat: "what's with the very blurry building on the right?"). Metres; `minNv` fades the detail at grazing views;
 * `stepM` shifts the storeys from house to house, so a wide pane does not read as a punched sheet (Madame Tussauds).
 */
/** With the lighter glass (clearWindows.ts) the row stands further off (most of these models line a quay), so upper windows show sky above its roofs. */
export const GLASS_ROW = { streetM: SOFT_GLASS ? 18 : 10, houseM: 5.6, bayM: 2.8, storeyM: 3.2, winHalfM: 0.55, winLowM: 0.8, winHighM: 2.5, roofM: 9, roofVarM: 5, window: 0.74, minNv: 0.05, stepM: 1.7 } as const;
const rowHash = (k: number) => fract(Math.sin(k * 12.9898) * 43758.5453);
/** The reflected row (linear): `r` the reflected direction, `n` the pane's normal, `at` the pixel (metres, z up), `dist` its distance from the eye. */
export function glassRowInto(r: readonly number[], n: readonly number[], at: readonly number[], dist: number, out: number[], P: GlassViewParams = GLASS_VIEW_COHERENT): void {
  const G = GLASS_ROW, l = Math.hypot(n[0], n[1]) + 1e-6, tx = -n[1] / l, ty = n[0] / l, nv = Math.max(0, r[0] * n[0] + r[1] * n[1] + r[2] * n[2]);
  const t = G.streetM / Math.max(nv, G.minNv), X = (at[0] + r[0] * t) * tx + (at[1] + r[1] * t) * ty, Z = at[2] + r[2] * t, s = 0.05 + 0.0016 * (dist + t);
  const house = Math.floor(X / G.houseM), h = rowHash(house), top = G.roofM + G.roofVarM * fract(h * 7.7);
  const cx = Math.abs(fract(X / G.bayM) - 0.5) * G.bayM, cz = fract((Z + G.stepM * fract(h * 5.3)) / G.storeyM) * G.storeyM, half = G.winHalfM * (0.75 + 0.5 * fract(h * 3.1));
  const win = (1 - smooth(half - s, half + s, cx)) * smooth(G.winLowM - s, G.winLowM + s, cz) * (1 - smooth(G.winHighM - s, G.winHighM + s, cz)) * (1 - smooth(0.4, 1.2, s));
  const up = smooth(GLASS_REFLECT.skyline, 1, Math.max(r[2], 0) + SKY0), sky = smooth(top - s, top + s, Z), tone = linHex(P.rowTone), H = GLASS_ENV_LINEAR.horizon, S = GLASS_ENV_LINEAR.zenith;
  const k = (0.75 + 0.55 * h) * (1 - (1 - G.window) * win);
  for (let c = 0; c < 3; c++) out[c] = tone[c] * k * (1 - sky) + (H[c] + (S[c] - H[c]) * up) * sky;
}
const GLASS_ROW_GLSL = /* glsl */ `
#if defined(CITY_SLOT) && defined(CITY_GLASS_VIEW)
varying vec4 vSlotPos;
// TS twin: glassRowInto.
vec3 cityGlassRow(vec3 r, vec3 n, float dist) {
  vec2 T = vec2(-n.y, n.x) / (length(n.xy) + 1e-6);
  float t = ${f(GLASS_ROW.streetM)} / max(dot(r, n), ${f(GLASS_ROW.minNv)}), s = 0.05 + 0.0016 * (dist + t);
  float X = dot(vSlotPos.xy + r.xy * t, T), Z = vSlotPos.z + r.z * t;
  float h = fract(sin(floor(X / ${f(GLASS_ROW.houseM)}) * 12.9898) * 43758.5453), top = ${f(GLASS_ROW.roofM)} + ${f(GLASS_ROW.roofVarM)} * fract(h * 7.7);
  float cx = abs(fract(X / ${f(GLASS_ROW.bayM)}) - 0.5) * ${f(GLASS_ROW.bayM)}, cz = fract((Z + ${f(GLASS_ROW.stepM)} * fract(h * 5.3)) / ${f(GLASS_ROW.storeyM)}) * ${f(GLASS_ROW.storeyM)}, wh = ${f(GLASS_ROW.winHalfM)} * (0.75 + 0.5 * fract(h * 3.1));
  float win = (1.0 - smoothstep(wh - s, wh + s, cx)) * smoothstep(${f(GLASS_ROW.winLowM)} - s, ${f(GLASS_ROW.winLowM)} + s, cz) * (1.0 - smoothstep(${f(GLASS_ROW.winHighM)} - s, ${f(GLASS_ROW.winHighM)} + s, cz)) * (1.0 - smoothstep(0.4, 1.2, s));
  vec3 rowC = ${v3(linHex(GLASS_VIEW_COHERENT.rowTone))} * (0.75 + 0.55 * h) * (1.0 - ${f(1 - GLASS_ROW.window)} * win);
  return mix(rowC, mix(${v3(GLASS_ENV_LINEAR.horizon)}, ${v3(GLASS_ENV_LINEAR.zenith)}, smoothstep(${f(GLASS_REFLECT.skyline)}, 1.0, max(r.z, 0.0) + ${f(SKY0)})), smoothstep(top - s, top + s, Z));
}
#endif`;

/**
 * GLSL: `cityGlassView(n, v, hash, qa, px, ground, muntin)` (world n and v as in cityGlassReflect; qa = (q.x, q.y, xm,
 * mpp) and px, ground, muntin as PaneAt) and `cityGlassHash(key)`, a hash constant over a window. Its sky is the env's
 * gradient without clouds (no cityGlassEnv); cityLook.ts never puts this and GLASS_REFLECT_GLSL in one program.
 */
export function glassViewGlsl(coherent: boolean, homeRooms = HOME_ROOMS, time: TimeLook | null = TIME): string {
  const P = coherent ? GLASS_VIEW_COHERENT : GLASS_VIEW;
  const hasDepth = coherent && (P.coverParallax > 0 || P.roomDepth > 0);
  const home = coherent && hasDepth && homeRooms;
  return /* glsl */ `${coherent ? GLASS_ROW_GLSL : ''}${home ? `
#ifndef CITY_SLOT${HOME_ROOM_DECLS}${HOME_ROOM_GLSL}
#endif` : ''}
float cityGlassHash(vec3 k) { return fract(sin(dot(k, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
vec3 cityGlassView(vec3 n, vec3 v, float hash, ${coherent ? 'float house, float paneM, ' : ''}vec4 qa, float px, float ground, float muntin) {${coherent ? `
  // Coherent glass: the pane's tilt and room from its own hash (cityW), everything else from its house's, or its own on a depart share.
  float cityW = hash;
  hash = fract(cityW * 41.7) < ${f(P.depart)} ? cityW : house;` : ''}
  vec2 cityT = normalize(vec2(-n.y, n.x) + vec2(1e-6, 0.0));
  n = normalize(n + vec3(${f(P.tilt)} * (2.0 * fract(${coherent ? 'cityW' : 'hash'} * 13.7) - 1.0) * cityT, ${f(P.tilt)} * (2.0 * fract(${coherent ? 'cityW' : 'hash'} * 29.3) - 1.0)));
  float nv = clamp(dot(n, v), 0.0, 1.0);
  float F = min((${f(P.f0)} + ${f(1 - P.f0)} * pow(1.0 - nv, 5.0)) * ${f(P.gain)}, 1.0);
  vec3 r = 2.0 * nv * n - v - vec3(0.0, 0.0, ${f(P.lift)} + ${f(P.liftJitter)} * (2.0 * fract(hash * 11.3) - 1.0));
  float bay = smoothstep(0.35, 0.65, 0.5 + 0.5 * sin(atan(r.y, r.x) * ${f(P.rowFreq)} + hash * 6.2831853));
  vec3 rowC = ${v3(linHex(P.rowTone))} * (${f(P.rowLo)} + ${f(P.rowAmp)} * bay) * (0.8 + 0.2 * sin(r.z * ${f(P.rowStorey)} + hash * 17.0));
  vec3 env = mix(rowC, mix(${v3(GLASS_ENV_LINEAR.horizon)}, ${v3(GLASS_ENV_LINEAR.zenith)}, smoothstep(${f(GLASS_REFLECT.skyline)}, 1.0, max(r.z, 0.0) + ${f(SKY0)})), smoothstep(-${f(P.skyBlend)}, ${f(P.skyBlend)}, r.z)) * (1.0 + ${f(P.ramp)} * qa.y);
${coherent ? `#if defined(CITY_SLOT) && defined(CITY_GLASS_VIEW)
  if (abs(n.z) < 0.5) env = cityGlassRow(2.0 * nv * n - v, n, vSlotPos.w);
#endif
` : ''}  float s = fract(hash * 3.71), cs = mix(${f(P.coveredUpper)}, ${f(P.coveredGround)}, ground);
  float darkFloor = ${hasDepth ? '0.22 + 0.36 * (1.0 - smoothstep(10.0, 28.0, px))' : '0.0'};
  float R = s >= cs && s < cs + ${f(P.dark)} ? max(F, darkFloor) : min(1.0, max(F, ${f(P.reflMin)} + ${f(P.reflVar)} * (2.0 * fract(hash * 23.1) - 1.0)));
${time ? `  // Somebody in: by house first, then by window; a street room by its house (homeRooms.ts reads the same).
#ifdef CITY_SLOT
  // A hand-made model is one record for a whole row of houses: each pane is its own.
  float cityLampOn = step(fract(${coherent ? 'cityW' : 'hash'} * 71.9), ${f(time.home.houses * time.home.upper)});
#else
  float cityIn = step(fract(${coherent ? 'house' : 'hash'} * 57.3), ${f(time.home.houses)});
  float cityLampOn = cityIn * (ground > 0.5 ? step(fract(${coherent ? 'house' : 'hash'} * 91.1), ${f(time.home.street)}) : step(fract(${coherent ? 'cityW' : 'hash'} * 71.9), ${f(time.home.upper)}));
#endif
  vec3 cityCoverL = mix(vec3(${f(time.ambient)}), ${v3(time.curtain)}, cityLampOn);
` : ''}  vec3 roomC = ${v3(linHex(P.interior))} * (1.0 + ${f(P.spread)} * (2.0 * fract(${coherent ? 'cityW' : 'hash'} * 7.13) - 1.0));${hasDepth ? `
  vec3 cityT3 = vec3(normalize(vec2(-n.y, n.x) + vec2(1e-6, 0.0)), 0.0);
  vec3 cityB3 = normalize(cross(n, cityT3));
  float gvX = -dot(v, cityT3), gvY = -dot(v, cityB3), gvZ = max(nv, 0.08);
  bool hasPane = paneM > 0.01;
  if (hasPane) {
    float rOx = ${f(P.roomShift)} * (2.0 * fract(cityW * 37.9) - 1.0);
    float rOy = ${f(0.6 * P.roomShift)} * (2.0 * fract(cityW * 47.3) - 1.0);
    vec2 cq = clamp((qa.xy + vec2(rOx, rOy)) / vec2(${f(1 + P.roomShift)}, ${f(1 + 0.6 * P.roomShift)}), vec2(-0.998), vec2(0.998));
    float tz = ${f(P.roomDepth)} / gvZ;
    float tx = gvX > 1e-4 ? (1.0 - cq.x) / gvX : (gvX < -1e-4 ? (-1.0 - cq.x) / gvX : 1e5);
    float ty = gvY > 1e-4 ? (1.0 - cq.y) / gvY : (gvY < -1e-4 ? (-1.0 - cq.y) / gvY : 1e5);
    float tHit = min(tz, min(tx, ty));
    vec3 hp = vec3(cq.x + gvX * tHit, cq.y + gvY * tHit, gvZ * tHit);
    float df = clamp(hp.z / ${f(P.roomDepth)}, 0.0, 1.0);
    float rGain = 1.0;
    vec3 rWarm = vec3(0.0);
    bool hasLamp = ${f(P.lampWarmth)} > 0.0 && fract(cityW * 53.1) < 0.35;
    float lampX = 0.28 * (2.0 * fract(cityW * 19.7) - 1.0);
    if (tHit == tz) {
      rGain = 0.70 + 0.28 * (1.0 - smoothstep(0.45, 1.0, max(abs(hp.x), abs(hp.y))));
      if (hasLamp) rWarm = vec3(1.5, 1.12, 0.72) * (${f(P.lampWarmth * 0.75)} * (1.0 - smoothstep(0.05, 0.70, length(hp.xy - vec2(lampX, 0.12)))));
    } else if (tHit == tx) {
      rGain = 1.15 - 0.43 * df;
    } else if (gvY > 0.0) {
      rGain = 1.28 - 0.43 * df;
      if (hasLamp) rWarm = vec3(1.6, 1.25, 0.80) * (${f(P.lampWarmth)} * (1.0 - smoothstep(0.04, 0.40, length(vec2(hp.x - lampX, df - 0.55)))));
    } else {
      rGain = 0.85 - 0.30 * df;
    }
    roomC = roomC * rGain + rWarm * 0.14;${time ? `
    roomC = mix(roomC * ${f(time.ambient)}, ${v3(time.lamp)} * (0.35 + 0.65 * rGain) * (0.55 + 0.45 * fract(cityW * 83.7)) + rWarm * 0.5, cityLampOn);` : ''}
  }${time ? ` else roomC = mix(roomC * ${f(time.ambient)}, ${v3(time.lamp)} * 0.5, cityLampOn);` : ''}` : ''}${home ? `
#ifndef CITY_SLOT${homeRoomView(P, time)}
#endif` : ''}
${time ? '  R *= 1.0 - 0.6 * cityLampOn; // a lit room drowns what the glass mirrors\n' : ''}  vec3 o = mix(roomC, env, R);
  if (s < cs${coherent ? ` && paneM <= ${f(P.coverMaxM)}` : ''}) {
    float k = fract(hash * 5.31), e = fract(hash * 9.7), fade = smoothstep(${f(P.fadePx[0])}, ${f(P.fadePx[1])}, px);
    float edge = clamp(3.0 / max(px, 1.0), 0.02, 0.2);
    vec2 kinds = muntin > 0.5 ? vec2(${f(P.kindsMuntin[0])}, ${f(P.kindsMuntin[1])}) : vec2(${f(P.kindsPlain[0])}, ${f(P.kindsPlain[1])});${hasDepth ? `
    bool isVenetian = k < kinds.x && ${f(P.venetianShare)} > 0.0 && fract(hash * 31.7) < ${f(P.venetianShare)};
    float dScale = k >= kinds.x && k < kinds.y ? 0.7 : (isVenetian ? 0.9 : (k < kinds.x ? 1.0 : 1.25));
    float covD = hasPane ? ${f(P.coverParallax)} * dScale : 0.0;
    vec2 covQ = qa.xy + vec2(gvX, gvY) * (covD / gvZ);
    float covXm = qa.z + (gvX / gvZ) * (covD * 0.5 * paneM);
    float revealAo = hasPane ? (1.0 - 0.14 * smoothstep(0.84, 1.0, abs(covQ.x))) * (1.0 - 0.16 * smoothstep(0.84, 1.0, covQ.y)) : 1.0;
    if (!hasPane || (abs(covQ.x) <= 1.0 && abs(covQ.y) <= 1.0)) {` : `
    bool isVenetian = false;
    vec2 covQ = qa.xy; float covXm = qa.z; float revealAo = 1.0;`}
    if (k >= kinds.x && k < kinds.y) {
      o = mix(o, ${v3(linHex(P.net))}${time ? ' * cityCoverL' : ''} * (0.9 + 0.1 * covQ.y) * revealAo * (1.0 - 0.5 * F), ${f(P.netCover)});
    } else if (isVenetian) {
      float hem = e < ${f(P.fullVenetian)} ? -1.2 : -0.7 + 1.4 * e;${home ? HOME_BLIND_UP : ''}
      float cover = smoothstep(hem - edge, hem + edge, covQ.y) * fade;
      float slatFreq = 18.0 + 10.0 * fract(hash * 23.7);
      float slatPitch = 0.85 / slatFreq;
      float aa = 1.0 - smoothstep(0.12, 0.24, qa.w / slatPitch);
      float slatPhase = fract(covQ.y * slatFreq * 0.5 + hash * 7.1);
      float slatTilt = 0.25 + 0.55 * fract(hash * 31.3);
      float slatShade = 0.52 + 0.48 * slatTilt + 0.38 * aa * (sin(slatPhase * 6.2831853) * 0.65 - 0.15);
      float shadow = 1.0 - ${f(P.hemShadow)} * fade * (1.0 - smoothstep(0.0, 0.25, hem - covQ.y)) * (1.0 - smoothstep(hem - edge, hem + edge, covQ.y));
      o = mix(o * shadow, ${v3(linHex(P.roller))}${time ? ' * cityCoverL' : ''} * slatShade * revealAo * (1.0 - 0.35 * F), cover * 0.88);
    } else if (k < kinds.x) {
      float hem = e < ${f(P.fullRoller)} ? -1.2 : -0.6 + 1.3 * e;${home ? HOME_BLIND_UP : ''}
      float cover = smoothstep(hem - edge, hem + edge, covQ.y) * fade;
      float bar = 1.0 - ${f(P.hemBar)} * (1.0 - smoothstep(0.0, 2.0 * edge + 0.04, covQ.y - hem)) * smoothstep(hem - edge, hem, covQ.y);
      float shadow = 1.0 - ${f(P.hemShadow)} * fade * (1.0 - smoothstep(0.0, 0.25, hem - covQ.y)) * (1.0 - smoothstep(hem - edge, hem + edge, covQ.y));
      o = mix(o * shadow, ${v3(linHex(P.roller))}${time ? ' * cityCoverL' : ''} * (0.82 + 0.18 * smoothstep(-1.0, 1.0, -covQ.y)) * revealAo * bar * (1.0 - 0.4 * F), cover);
    } else {
      float cover = (fract(hash * 19.3) < ${f(P.parted)} ? smoothstep(0.1 + 0.2 * e, 0.3 + 0.2 * e, abs(covQ.x)) : 1.0) * fade;
      float pitch = ${f(P.foldPitch[0])} + ${f(P.foldPitch[1] - P.foldPitch[0])} * fract(hash * 17.1), w = 6.2831853 * covXm / pitch;
      float fold = 1.0 + (${f(P.foldDepth[0])} + ${f(P.foldDepth[1] - P.foldDepth[0])} * fract(hash * 21.7)) * (1.0 - smoothstep(0.16, 0.34, qa.w / pitch)) * (0.5 * sin(w + 40.0 * hash) + 0.3 * sin(w * 0.618 + 23.0 * hash) + 0.2 * sin(w * 1.37 + 7.0 * hash));
      o = mix(o, ${v3(linHex(P.curtain))}${time ? ' * cityCoverL' : ''} * fold * (1.0 - ${f(P.head)} * smoothstep(0.62, 0.74, covQ.y)) * revealAo * (1.0 - 0.5 * F), cover);
    }${hasDepth ? `
    }` : ''}
  }
  return o;
}`;
}
/** The per-window view's GLSL (`?glassCoherent=0`), the text glass with a view shipped with. */
export const GLASS_VIEW_GLSL = glassViewGlsl(false);
/** The coherent view's GLSL (the default): cityGlassView takes the window's house hash after its own. */
export const GLASS_VIEW_COHERENT_GLSL = glassViewGlsl(true);
