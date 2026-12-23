// Livelier light (`?light=today|soft|bright`, `bright` by default, lane lively-light 2026-12-22): one switch over three things.
//
//  1. Fill light from the sky. The hemisphere takes a bluer sky and a warmer street bounce, and leans toward the sun:
//     a wall turned away from the sun used to draw one flat level whatever way it faced; now the side nearer the sun's
//     half of the sky is lighter, so two shaded walls that meet at a corner read as two walls.
//  2. Tone mapping (`livelyTone`): a gentle contrast about a pivot under the sunlit walls, then a soft shoulder, so
//     shade keeps its colour and pale sunlit walls stop clipping. David's rule (2026-12-17) is built in: the sunlit side
//     stays at least as bright. The rig is solved like the sunny one (a sun-facing wall receives 1) and the curve's
//     exposure outweighs its contrast on any brick; only near-white gives up a little, where today it clips.
//  3. Contact darkening (contactAo.ts) where walls meet the ground, under ledges and in corners.
//
// Off (`?light=today`) nothing here runs: same rig object, no tone mapping, no pass.

import { sceneLookFrom, srgbToLinear, SKY } from '../look/sunny.js';
import type { LightRigOptions } from './lightRig.js';

export type LightLook = 'today' | 'soft' | 'bright';
export const LIGHT_LOOKS: readonly LightLook[] = ['today', 'soft', 'bright'];

export interface LivelyLight {
  /** Share of white mixed into the measured clear sky for the fill colour (1 = grey-white fill). */
  readonly skyWhite: number;
  readonly sunColour: string;
  readonly groundColour: string;
  /** Light on a wall facing away from the sun over light on one facing it (linear). */
  readonly shadeRatio: number;
  /** How far the sky's brightest point leans toward the sun's azimuth (tangent of the angle from overhead). */
  readonly skyLean: number;
  /** Tone curve: exposure, contrast exponent about `pivot`, saturation, and where the shoulder starts (linear). */
  readonly exposure: number;
  readonly contrast: number;
  readonly pivot: number;
  readonly saturation: number;
  readonly shoulder: number;
  /** Contact darkening: strength (0 none) and reach in metres. */
  readonly contact: number;
  readonly contactM: number;
  /** Softer edges (`?edges=0` off): the line where two surfaces meet, strength and reach in metres, and how much light a corner that stands proud catches. */
  readonly near: number;
  readonly nearM: number;
  readonly proud: number;
}

export const LIVELY_LIGHTS: Readonly<Record<Exclude<LightLook, 'today'>, LivelyLight>> = {
  soft: { skyWhite: 0.6, sunColour: '#ffe2bf', groundColour: '#d2c0a2', shadeRatio: 0.47, skyLean: 0.25, exposure: 1.14, contrast: 1.06, pivot: 0.22, saturation: 1.05, shoulder: 0.8, contact: 2.2, contactM: 1.8, near: 18, nearM: 0.6, proud: 0.3 },
  bright: { skyWhite: 0.55, sunColour: '#ffe2bf', groundColour: '#dcc7a2', shadeRatio: 0.48, skyLean: 0.3, exposure: 1.35, contrast: 1.05, pivot: 0.25, saturation: 1.08, shoulder: 0.78, contact: 2.6, contactM: 2.2, near: 18, nearM: 0.6, proud: 0.3 },
};

/** David's pick, 2026-12-22 ("Bright" on the three De Clercqstraat views). */
export const LIGHT_DEFAULT: LightLook = 'bright';

/**
 * `?light=today|soft|bright` or `window.__canalRecallLight`, else LIGHT_DEFAULT. A Node render (no page) stays on
 * today's rig unless asked: its rasteriser has no tone curve, and the rig without the curve would only draw darker. So
 * do the two older looks a page can still ask for (`?look=legacy` or its page setting, `?lightHier=1`): they are
 * comparisons with the past.
 */
export function lightLookFrom(search?: string): LightLook {
  const g = globalThis as { __canalRecallLight?: string; location?: { search?: string } };
  const q = search ?? g.location?.search ?? '', v = /[?&]light=([\w-]+)/.exec(q)?.[1] ?? g.__canalRecallLight;
  if ((LIGHT_LOOKS as readonly string[]).includes(v ?? '')) return v as LightLook;
  return g.location && sceneLookFrom(q) !== 'legacy' && !/[?&]lightHier=1\b/.test(q) ? LIGHT_DEFAULT : 'today';
}

const hexRgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const rgbHex = (c: readonly number[]) => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const Y = (c: readonly number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const linY = (hex: string) => Y(hexRgb(hex).map(srgbToLinear));

/** The hemisphere's "up": overhead, leaned toward the sun's azimuth. */
export function skyUp(lean: number, sunAzimuthDeg: number): [number, number, number] {
  if (!lean) return [0, 0, 1];
  const a = (sunAzimuthDeg * Math.PI) / 180, n = Math.hypot(1, lean);
  return [Math.sin(a) * lean / n, Math.cos(a) * lean / n, 1 / n];
}

/** Light (linear luminance x albedo) a surface with unit normal `n` receives from the rig, sun unshadowed. */
export function rigLightOn(rig: Pick<Required<LightRigOptions>, 'sunColour' | 'sunIntensity' | 'sunAzimuthDeg' | 'sunElevationDeg' | 'skyColour' | 'groundColour' | 'skyIntensity' | 'skyLean'>, n: readonly number[]): number {
  const az = (rig.sunAzimuthDeg * Math.PI) / 180, el = (rig.sunElevationDeg * Math.PI) / 180;
  const s = [Math.sin(az) * Math.cos(el), Math.cos(az) * Math.cos(el), Math.sin(el)], up = skyUp(rig.skyLean, rig.sunAzimuthDeg);
  const dot = (a: readonly number[]) => a[0] * n[0] + a[1] * n[1] + a[2] * n[2];
  const w = 0.5 + 0.5 * dot(up);
  return (linY(rig.sunColour) * rig.sunIntensity * Math.max(0, dot(s)) + (linY(rig.groundColour) * (1 - w) + linY(rig.skyColour) * w) * rig.skyIntensity) / Math.PI;
}

/** `base` under a livelier light: the shade ratio holds, and a wall facing the sun still receives exactly 1. */
export function withLivelyLight(base: Required<LightRigOptions>, l: LivelyLight): Required<LightRigOptions> {
  const a = (base.sunAzimuthDeg * Math.PI) / 180, toward = [Math.sin(a), Math.cos(a), 0], away = [-toward[0], -toward[1], 0];
  const rig = { ...base, sunColour: l.sunColour, groundColour: l.groundColour, skyColour: rgbHex(hexRgb(SKY.horizon).map(v => v + (255 - v) * l.skyWhite)), skyLean: l.skyLean };
  const sun = rigLightOn({ ...rig, sunIntensity: 1, skyIntensity: 0 }, toward);
  const skyToward = rigLightOn({ ...rig, sunIntensity: 0, skyIntensity: 1 }, toward), skyAway = rigLightOn({ ...rig, sunIntensity: 0, skyIntensity: 1 }, away);
  const skyIntensity = l.shadeRatio / skyAway;
  return { ...rig, skyIntensity, sunIntensity: (1 - skyIntensity * skyToward) / sun };
}

/** The tone curve on one linear colour (the CPU twin of LIVELY_TONE_GLSL). */
export function livelyTone(c: readonly number[], l: Pick<LivelyLight, 'exposure' | 'contrast' | 'pivot' | 'saturation' | 'shoulder'>): [number, number, number] {
  c = c.map(v => v * l.exposure);
  const y = Math.max(1e-5, Y(c)), k = (y / l.pivot) ** (l.contrast - 1);
  let out = c.map(v => Math.max(0, y + (v - y) * l.saturation) * k);
  const p = Math.max(...out);
  if (p > l.shoulder) {
    const d = 1 - l.shoulder, q = 1 - d * d / (p - l.shoulder + d), g = 0.12 * (p - q);
    // The peak rolls off to 1 and the hue holds; only far past white does it drift toward white.
    out = out.map(v => { const s = v * q / p; return s + (q - s) * (1 - 1 / (g + 1)); });
  }
  return out as [number, number, number];
}

const f = (v: number) => { const s = String(+v.toFixed(6)); return /[.e]/.test(s) ? s : `${s}.0`; };
export const livelyToneGlsl = (l: LivelyLight): string => /* glsl */ `vec3 CustomToneMapping( vec3 color ) {
  color *= toneMappingExposure * ${f(l.exposure)};
  float y = max(1e-5, dot(color, vec3(0.2126, 0.7152, 0.0722)));
  color = max(vec3(0.0), mix(vec3(y), color, ${f(l.saturation)})) * pow(y / ${f(l.pivot)}, ${f(l.contrast - 1)});
  float p = max(color.r, max(color.g, color.b));
  if (p > ${f(l.shoulder)}) {
    float q = 1.0 - ${f((1 - l.shoulder) ** 2)} / (p - ${f(l.shoulder)} + ${f(1 - l.shoulder)});
    color = mix(color * q / p, vec3(q), 1.0 - 1.0 / (0.12 * (p - q) + 1.0));
  }
  return color;
}`;

/** Put the curve in three's custom tone mapping slot. The frame turns `CustomToneMapping` on for its main pass only. */
export function installLivelyTone(THREE: any, l: LivelyLight): void {
  const chunk = THREE.ShaderChunk, at = chunk.tonemapping_pars_fragment.lastIndexOf('vec3 CustomToneMapping');
  if (at < 0) throw new Error('three has no CustomToneMapping slot');
  chunk.tonemapping_pars_fragment = `${chunk.tonemapping_pars_fragment.slice(0, at)}${livelyToneGlsl(l)}\n`;
}
