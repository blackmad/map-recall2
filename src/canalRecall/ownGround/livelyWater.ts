/**
 * The canal water (David, 2026-12-25: "Do we want to do some water shaders?"; of three looks he picked this one, "Breeze").
 * `?water=0` (or `window.__canalRecallWater = false`) draws the water of canalSurfaces.ts it replaced.
 *
 * Small ripples that drift, murky green-brown water that darkens towards the quay, and patches of wind that roughen one
 * stretch and leave the next calm. On a computer the ripples also break up the colours of what really stands across the
 * water. Those come from an earlier frame (canalSeen.ts), blurred: no second render of the city. Four or five texture reads and no
 * noise in the shader, so it costs less than the water before it.
 *
 * David asked for no mirror and no sun disc on the water (2026-10-13): nothing here draws the sun, and what is copied has
 * lost its windows and edges before the water reads it.
 */
import { CANAL_WATER } from './canalSurfaces.js';
import type { SurfaceEdit, Uniform } from './groundMaterial.js';
import { TIME } from '../look/timeOfDay.js';

export function livelyWaterOn(search?: string): boolean {
  const g = globalThis as { __canalRecallWater?: unknown; location?: { search?: string } };
  if (search === undefined && g.__canalRecallWater !== undefined) return g.__canalRecallWater !== false;
  return !/[?&]water=(0|false|off)\b/.test(search ?? g.location?.search ?? '');
}

const coarsePointer = (): boolean => !!(globalThis as { matchMedia?: (query: string) => { matches: boolean } }).matchMedia?.('(pointer: coarse)').matches;
/** Whether the water copies the frame. A touch device never does: on a tiled GPU the copy costs more than the water. */
export const copiesFrame = (on = livelyWaterOn(), touch = coarsePointer()): boolean => on && !touch;

type RGB = readonly [number, number, number];
export interface LivelyWater {
  /** The murk up close, sRGB hex. */
  readonly body: string;
  /** From the air: at a slant and straight down (the body and `above` of canalSurfaces.ts), or canals read as dark roads. */
  readonly far: string; readonly above: string;
  /** Linear tones the ripples pick up where no frame is copied: the houses, the sky over the roofs, the sky overhead. */
  readonly bank: RGB; readonly horizon: RGB; readonly zenith: RGB;
  /** The foot of the quay in the water, linear, and how many metres out it reaches (the mask knows up to 4). */
  readonly foot: RGB; readonly footM: number;
  /** Slope of the ripples (tangent) and their speed. */
  readonly ripple: number; readonly drift: number;
  /** How far across the water the copied houses are taken to stand, m, and how much of their light comes back. */
  readonly acrossM: number; readonly smear: number;
}
export const LIVELY_WATER: LivelyWater = {
  body: '#302f1f', far: CANAL_WATER.body, above: CANAL_WATER.above,
  bank: [0.085, 0.082, 0.045], horizon: [0.44, 0.52, 0.5], zenith: [0.22, 0.34, 0.42],
  foot: [0.03, 0.026, 0.016], footM: 3.4,
  ripple: 0.26, drift: 1, acrossM: 26, smear: 0.85,
  // Evening and night (look/timeOfDay.ts): what the ripples pick up follows the sky.
  ...TIME?.water,
};

/** Pixels of the ripple tile, and the steepest slope a byte holds. */
export const RIPPLE_PX = 256;
const STEEPEST = 1;

/**
 * One tile of ripples that repeats without a seam: slope x, slope y, slope squared, height. The mips of the third channel
 * against the first two say how much roughness a pixel has averaged away, which keeps far water soft and not flickering.
 */
export function rippleTile(px = RIPPLE_PX): Uint8Array {
  const sine = Float32Array.from({ length: px }, (_, i) => Math.sin(2 * Math.PI * i / px));
  const h = new Float32Array(px * px), sx = new Float32Array(px * px), sy = new Float32Array(px * px);
  let seed = 20261225;
  const dice = (): number => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; };
  for (let w = 0; w < 26; w++) {
    // Whole waves a tile, 3 to 24 of them, every way round: chop between two quays, not a swell from the sea.
    const waves = 3 * 8 ** (w / 25), way = dice() * 2 * Math.PI, kx = Math.round(waves * Math.cos(way)), ky = Math.round(waves * Math.sin(way));
    const k = Math.hypot(kx, ky) || 1, tall = k ** -1.15, from = Math.floor(dice() * px);
    for (let y = 0, i = 0; y < px; y++) for (let x = 0; x < px; x++, i++) {
      const at = (((kx * x + ky * y + from) % px) + px) % px, c = sine[(at + (px >> 2)) % px] * tall;
      h[i] += sine[at] * tall; sx[i] += c * kx; sy[i] += c * ky;
    }
  }
  const rms = (a: Float32Array, b: Float32Array): number => Math.sqrt(a.reduce((s, v, i) => s + v * v + b[i] * b[i], 0) / a.length);
  const ks = 0.35 / rms(sx, sy), kh = 0.2 / (rms(h, h) / Math.SQRT2), out = new Uint8Array(px * px * 4);
  const byte = (v: number): number => Math.max(0, Math.min(255, Math.round(v * 255)));
  for (let i = 0; i < h.length; i++) {
    const x = sx[i] * ks, y = sy[i] * ks;
    out[i * 4] = byte(0.5 + x / (2 * STEEPEST)); out[i * 4 + 1] = byte(0.5 + y / (2 * STEEPEST));
    out[i * 4 + 2] = byte(x * x + y * y); out[i * 4 + 3] = byte(0.5 + h[i] * kh);
  }
  return out;
}

export function rippleTexture(THREE: any, anisotropy: number): any {
  const t = new THREE.DataTexture(rippleTile(), RIPPLE_PX, RIPPLE_PX, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = anisotropy; t.needsUpdate = true;
  return t;
}

const n = (v: number): string => { const s = String(+v.toFixed(5)); return /[.e]/.test(s) ? s : `${s}.0`; };
const v3 = (c: RGB): string => `vec3(${c.map(n).join(', ')})`;
const linear = (hex: string): RGB => [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2) as unknown as RGB;

/** The copied frame: its blurred picture, and the turn from the ground's axes to that frame's screen (no translation). */
export interface SeenUniforms { canalSeen: Uniform<unknown>; canalSeenClip: Uniform<unknown> }

/** A sheet of ripples: `m` metres a tile covers, `turn` its lie, `go` its drift in tiles a second, `share` of the slope. */
const SHEETS = [
  { m: 2.6, turn: 0.5, go: [0.034, 0.012], share: 0.62 },
  { m: 6.7, turn: 2.2, go: [-0.012, 0.019], share: 0.55 },
] as const;

export function livelyGlsl(copied: boolean, w: LivelyWater = LIVELY_WATER): { pars: string; light: string } {
  const body = linear(w.body), over = (hex: string): string => v3(linear(hex).map((v, i) => v / body[i]) as unknown as RGB);
  return {
    pars: /* glsl */ `
uniform float canalTime;
uniform sampler2D canalRipple;
varying highp vec3 vCanalAt;
varying highp vec3 vCanalEye;
${copied ? 'uniform sampler2D canalSeen;\nuniform mat4 canalSeenClip;' : ''}
// Adds a sheet's slope to xy, and to z the roughness this pixel has averaged away.
void canalSheet(inout vec3 sum, vec2 p, vec2 turn, vec2 at, float share) {
  vec4 t = texture2D(canalRipple, vec2(p.x * turn.x + p.y * turn.y, p.y * turn.x - p.x * turn.y) + at);
  vec2 s = (t.xy - 0.50196) * ${n(2 * STEEPEST)};
  sum += vec3(s.x * turn.x - s.y * turn.y, s.x * turn.y + s.y * turn.x, max(t.z - dot(s, s), 0.0) * share) * share;
}`,
    light: /* glsl */ `
{
  float gap = length(vCanalEye);
  vec3 eye = vCanalEye / gap, sum = vec3(0.0);
${SHEETS.map(s => `  canalSheet(sum, vCanalAt.xy / ${n(s.m)}, vec2(${n(Math.cos(s.turn))}, ${n(Math.sin(s.turn))}), canalTime * vec2(${n(s.go[0] * w.drift)}, ${n(s.go[1] * w.drift)}), ${n(s.share)});`).join('\n')}
  // Silt, slowly turning over tens of metres; and the wind, in patches that cross the canal.
  float silt = texture2D(canalRipple, vCanalAt.xy / 83.0 + canalTime * vec2(0.0009, 0.0005)).a;
  float amp = ${n(w.ripple)};
  float gust = smoothstep(0.42, 0.62, texture2D(canalRipple, vCanalAt.yx / vec2(97.0, 61.0) + canalTime * vec2(0.012, 0.008)).a);
  amp *= mix(0.5, 2.0, gust);
  float rough = sqrt(sum.z) * amp;
  vec3 up = normalize(vec3(-sum.xy * amp, 1.0));
  // Ripples too far off to see show mostly their near faces, which look less glancing than flat water.
  float facing = clamp(dot(up, eye) + 0.3 * rough, 0.02, 1.0), mirror = mix(0.05, 0.95, pow(1.0 - facing, 3.6));
  vec3 back = reflect(-eye, up);
  back.z = abs(back.z);
  float soft = 0.1 + rough;
  vec3 sky = mix(${v3(w.horizon)}, ${v3(w.zenith)}, smoothstep(0.1, 0.9, back.z));
  vec3 seen = mix(${v3(w.bank)}, sky, smoothstep(0.38 - soft, 0.38 + soft, back.z));
${copied ? `  // What stood that way in the last frame. Which way is exact whatever the distance; only the height is a guess.
  vec4 clip = canalSeenClip * vec4(back * ${n(w.acrossM)} - vCanalEye, 1.0);
  vec2 uv = clip.xy / max(clip.w, 0.01) * 0.5 + 0.5, edge = smoothstep(vec2(0.0), vec2(0.06, 0.02), uv) * (1.0 - smoothstep(vec2(0.94, 0.86), vec2(1.0), uv));
  vec4 there = texture2D(canalSeen, clamp(uv, 0.0, 1.0));
  seen = mix(seen, pow(there.rgb, vec3(2.2)) * ${n(w.smear)}, clip.w > 0.0 ? edge.x * edge.y * there.a : 0.0);` : ''}
  // The quay's foot: its own shade lies on the water, and its wet bricks are what the water shows there.
  float out4 = 4.0;
  if (vMaskUV.x > 0.0 && vMaskUV.y > 0.0 && vMaskUV.x < 1.0 && vMaskUV.y < 1.0) out4 = clamp((0.5 - texture2D(waterMask, vMaskUV).r) * 8.0, 0.0, 4.0);
  float open = smoothstep(0.0, ${n(w.footM)}, out4 + dot(sum.xy, vec2(0.6)));
  // By the eye's height over the water, not by the slant alone: looking down from a bridge the water stays murky.
  outgoingLight *= mix(vec3(1.0), mix(${over(w.far)}, ${over(w.above)}, smoothstep(0.55, 0.95, eye.z)), smoothstep(25.0, 120.0, vCanalEye.z));
  outgoingLight *= (0.72 + 0.56 * silt) * mix(0.45, 1.0, open);
  seen = mix(${v3(w.foot)}, seen, mix(0.35, 1.0, open));
  outgoingLight = mix(outgoingLight, seen, mirror);
}`,
  };
}

const VERTEX_PARS = 'varying highp vec3 vCanalAt;\nvarying highp vec3 vCanalEye;';
/** As canalSurfaces.ts: the way to the eye in the ground's own axes (z up), metres. */
const VERTEX = 'vCanalAt = transformed;\nvCanalEye = -(transpose(mat3(modelViewMatrix)) * mvPosition.xyz);';

/** `seen`: the copied frame, or null for a page that copies none. */
export function livelyWaterSurface(time: Uniform<number>, ripple: Uniform<unknown>, seen: SeenUniforms | null, w: LivelyWater = LIVELY_WATER): SurfaceEdit {
  const { pars, light } = livelyGlsl(!!seen, w);
  return {
    key: seen ? 'water-seen' : 'water',
    uniforms: { canalTime: time, canalRipple: ripple, ...seen } as Record<string, Uniform>,
    vertexPars: VERTEX_PARS, vertex: VERTEX, fragmentPars: pars, light,
  };
}
