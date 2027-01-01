/**
 * The own ground's shader edits, one program per material kind (lane materials 2026-10-31, #129 programs budget).
 *
 * Every ground material compiles the same edits, and the per-cell variants (the dissolve of an arriving cell, the water
 * cut by the cell's water mask) differ only in their uniforms, so they share the base material's program instead of compiling a twin. Before
 * this, `-ownFade` and `cut3-<channel>` were part of `customProgramCacheKey`: 20 own-ground programs on a ride, where
 * the base kinds need 10.
 *
 * three.js (r185) keys a program by `customProgramCacheKey()` plus the material's parameters, and calls each
 * material's own `onBeforeCompile` once, keeping the uniforms it sets per material: a clone that sets other uniform
 * objects with an identical shader source and key reuses the program and draws with its own values.
 */

import { SCAN_GLSL, SCAN_RELIEF } from '../look/scannedSurfaces.js';
import { BAY_LINE_GLSL } from '../paving/bayLines.js';
import { TURN_STEPS, MIX_STEPS } from '../paving/looks.js';
import { writeAsSource } from '../rendererShared/cloneShader.js';
import { FLAT_GROUND_GAIN } from './groundLight.js';
import { MARKING_FADE_FRAGMENT, MARKING_FADE_FRAGMENT_PARS, MARKING_FADE_VERTEX, MARKING_FADE_VERTEX_PARS, markingFadeFlag, markingFadeUniforms } from '../look/markingFade.js';

/** A uniform the shader edits read. */
export interface Uniform<T = unknown> { value: T }

/** The shader object `onBeforeCompile` receives (the parts the edits touch). */
export interface ShaderSource { vertexShader: string; fragmentShader: string; uniforms: Record<string, Uniform> }

/** The material surface the edits use (a three.js Material). */
export interface GroundShaderMaterial {
  type: string;
  onBeforeCompile: (shader: any, renderer: any) => void;
  customProgramCacheKey: () => string;
  clone(): any;
}

/** The dissolve of a material that is not fading: fully present. Never written. */
export const OPAQUE_FADE: Readonly<Uniform<number>> = Object.freeze({ value: 1 });

/**
 * The water cut every ground program carries: a fragment inside the cell's mask extent whose channel
 * (`dot(texel, maskChannel)`, R = water, G = water minus decks) is under 0.5 is discarded. A material that is not cut
 * keeps these defaults: an extent nowhere near the city (`vMaskUV` is never inside 0..1), so the mask is never sampled.
 */
export const NO_CUT: Readonly<CutUniforms> = Object.freeze({
  waterMask: Object.freeze({ value: null }),
  maskOrigin: Object.freeze({ value: Object.freeze([1e7, 1e7]) }),
  maskSize: Object.freeze({ value: Object.freeze([1, 1]) }),
  maskChannel: Object.freeze({ value: Object.freeze([0, 0, 0, 0]) }),
});

/** A cell's cut: its mask texture and extent (scene metres), and the channel as a vec4 selector. */
export interface CutUniforms {
  waterMask: Uniform<unknown>;
  maskOrigin: Uniform<unknown>;
  maskSize: Uniform<unknown>;
  maskChannel: Uniform<unknown>;
}

/** The `maskChannel` selector of a mask channel; `keep` cuts nothing (the texture has no alpha, which reads as 1), for a surface that only asks the mask how far the shore is. */
export type MaskChannel = 'r' | 'g' | 'keep';
export const MASK_CHANNEL: Readonly<Record<MaskChannel, readonly number[]>> = Object.freeze({ r: Object.freeze([1, 0, 0, 0]), g: Object.freeze([0, 1, 0, 0]), keep: Object.freeze([0, 0, 0, 1]) });

/** The screen-door dissolve (`ownFade` 0 → 1); a compare and no hash when `ownFade` is 1. */
const FADE_GLSL = 'if (ownFade < 1.0 && fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) > ownFade) discard;';

/**
 * Outside the mask's extent the ground is land (no cut). The discard edge is per pixel (MSAA does not smooth it); at
 * quays it is covered by the walls' coping cap (water.ts quayWallMesh, QUAY_CAP_M), which is what fixed the
 * stair-stepped, see-through seam on phones (DPR 1.5).
 */
const CUT_GLSL = 'if (vMaskUV.x > 0.0 && vMaskUV.y > 0.0 && vMaskUV.x < 1.0 && vMaskUV.y < 1.0 && dot(texture2D(waterMask, vMaskUV), maskChannel) < 0.5) discard;';

/**
 * The overview crossfade: from the flat tone (`ownFlat`, or with `ownFlatFromVertex` = 1 the vertex colour in sRGB) to
 * the lit ground by `ownBlend`; alpha is `ownPresence`. The flat/vertex choice is a uniform (mix by exactly 0 or 1,
 * so either side is bit-identical to the old per-kind expression), one program for both.
 */
const BLEND_GLSL = `#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
vec3 ownFlatTone = mix(ownFlat, pow(max(vColor.rgb, vec3(0.0)), vec3(1.0 / 2.2)), ownFlatFromVertex);
#else
vec3 ownFlatTone = ownFlat;
#endif
if (ownBlend < 1.0) gl_FragColor.rgb = mix(ownFlatTone, gl_FragColor.rgb, ownBlend);
gl_FragColor.a = ownPresence;`;

/**
 * A surface's own look on a scanned layer (paving/looks.ts lookBytes, attribute `surfaceLook`): its colour, how much its
 * bricks differ, and the way the pattern lies. All zero, or no attribute at all: the layer's palette colour, laid east.
 */
const LOOK_VERTEX_PARS = `
attribute vec4 surfaceLook;
varying vec4 vLook;`;
const LOOK_VERTEX = `
vLook = vec4(0.0);
if (surfaceLook.r > 0.0) {
  float lookByte = floor(surfaceLook.a * 255.0 + 0.5), lookMix = mod(lookByte, ${MIX_STEPS}.0);
  float lookTurn = (lookByte - lookMix) * ${(Math.PI / (TURN_STEPS * MIX_STEPS)).toFixed(8)}, lookC = cos(lookTurn), lookS = sin(lookTurn);
  vMapUv = (mapTransform * vec3(lookC * uv.x + lookS * uv.y, lookC * uv.y - lookS * uv.x, 1.0)).xy;
  vLook = vec4(pow(surfaceLook.rgb, vec3(2.2)) * ${FLAT_GROUND_GAIN.toFixed(5)}, 0.5 + 0.34 * lookMix);
}`;

/** The overview → city blend a ground material takes (OwnGround.blendMaterial). */
export interface GroundBlend {
  blend: Uniform<number>;
  presence: Uniform<number>;
  /** The flat palette tone (sRGB 0..1), or 'vertex' for the material's own vertex colour. */
  flat: readonly number[] | 'vertex';
}

/** A look of its own for one material kind (canalSurfaces.ts): GLSL for three's named slots, under its own program key. */
export interface SurfaceEdit {
  key: string;
  uniforms: Record<string, Uniform>;
  vertexPars: string;
  /** After `project_vertex` (`transformed`, `objectNormal` and `mvPosition` are set). */
  vertex: string;
  fragmentPars: string;
  /** On `diffuseColor`, after the vertex colour. */
  colour?: string;
  /** On `normal`, before the lights. */
  normal?: string;
  /** On `outgoingLight`, before tone mapping. */
  light?: string;
}

/** A marking layer's fade toward the surface under it (look/markingFade.ts): linear albedo and the share at full fade. */
export interface GroundMarking { tone: readonly number[]; strength: number }
/**
 * Install the ground's shader edits on a base material: the water cut (uniforms, off by default), the dissolve
 * (uniform `ownFade`, 1 by default) and, with
 * `blend`, the overview crossfade. With `scan`, the material's `map` is a scanned surface (look/scannedSurfaces.ts): tone
 * and relief over the material's own colour. Sets `customProgramCacheKey` to one key per kind.
 */
export function groundProgram(m: GroundShaderMaterial, blend: GroundBlend | null, marking: GroundMarking | null = null, scan = false, bayLines = false, surface: SurfaceEdit | null = null): void {
  const vertex = blend?.flat === 'vertex';
  // `?markingFade=1` (look/markingFade.ts): every ground program takes the edit, so the kinds keep one program each;
  // a layer that is not a marking draws with strength 0.
  const mark = markingFadeFlag() ? { tone: { value: marking ? [...marking.tone] : [0, 0, 0] }, strength: { value: marking?.strength ?? 0 } } : null;
  const tone = blend ? { value: vertex ? [0, 0, 0] : [...(blend.flat as readonly number[])] } : null;
  const fromVertex = { value: vertex ? 1 : 0 };
  m.onBeforeCompile = (shader: ShaderSource) => {
    shader.uniforms.ownFade = OPAQUE_FADE as Uniform;
    Object.assign(shader.uniforms, NO_CUT);
    // The mask UV is formed per vertex (0..1, highp): scene metres reach ±15 km city-wide, too coarse for a mediump
    // varying on a phone GPU.
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying highp vec2 vMaskUV;\nuniform vec2 maskOrigin;\nuniform vec2 maskSize;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMaskUV = (transformed.xy - maskOrigin) / maskSize;');
    let common = '#include <common>\nuniform float ownFade;\nvarying highp vec2 vMaskUV;\nuniform sampler2D waterMask;\nuniform vec4 maskChannel;';
    let fragment = shader.fragmentShader;
    if (blend && tone) {
      shader.uniforms.ownBlend = blend.blend;
      shader.uniforms.ownPresence = blend.presence;
      shader.uniforms.ownFlat = tone;
      shader.uniforms.ownFlatFromVertex = fromVertex;
      common += '\nuniform float ownBlend;\nuniform float ownPresence;\nuniform vec3 ownFlat;\nuniform float ownFlatFromVertex;';
      fragment = fragment.replace('#include <dithering_fragment>', `#include <dithering_fragment>\n${BLEND_GLSL}`);
    }
    if (mark) {
      Object.assign(shader.uniforms, markingFadeUniforms(), { ownMarkTone: mark.tone, ownMarkStrength: mark.strength });
      shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>${MARKING_FADE_VERTEX_PARS}`)
        .replace('#include <project_vertex>', `#include <project_vertex>${MARKING_FADE_VERTEX}`);
      common += MARKING_FADE_FRAGMENT_PARS;
      fragment = fragment.replace('#include <color_fragment>', `#include <color_fragment>${MARKING_FADE_FRAGMENT}`);
    }
    if (scan) {
      common += `${SCAN_GLSL}\nvarying vec4 vLook;`;
      shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>${LOOK_VERTEX_PARS}`).replace('#include <uv_vertex>', `#include <uv_vertex>${LOOK_VERTEX}`);
      fragment = fragment.replace('#include <map_fragment>', 'vec4 scanS = texture2D(map, vMapUv);\nif (vLook.a > 0.0) diffuseColor.rgb = vLook.rgb;\ndiffuseColor.rgb = scanApply(diffuseColor.rgb, scanS, vLook.a > 0.0 ? vLook.a : 1.0);')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nnormal = scanBend(normal, -vViewPosition, vMapUv, scanS, ${SCAN_RELIEF.klinker.toFixed(2)});`);
    }
    if (surface) {
      Object.assign(shader.uniforms, surface.uniforms);
      shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${surface.vertexPars}`)
        .replace('#include <project_vertex>', `#include <project_vertex>\n${surface.vertex}`);
      common += `\n${surface.fragmentPars}`;
      if (surface.colour) fragment = fragment.replace('#include <color_fragment>', `#include <color_fragment>\n${surface.colour}`);
      if (surface.normal) fragment = fragment.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${surface.normal}`);
      if (surface.light) fragment = fragment.replace('#include <opaque_fragment>', `${surface.light}\n#include <opaque_fragment>`);
    }
    if (bayLines) {
      common += '\nvarying highp vec2 vBayLine;';
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying highp vec2 vBayLine;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBayLine = uv;');
      fragment = fragment.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${BAY_LINE_GLSL}`);
    }
    shader.fragmentShader = fragment.replace('#include <common>', () => common)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${CUT_GLSL}\n${FADE_GLSL}`);
  };
  const key = `ownGround-ground4-${m.type}${blend ? '-blend' : ''}${scan ? '-scan' : ''}${bayLines ? '-bays' : ''}${surface ? `-${surface.key}` : ''}`;
  m.customProgramCacheKey = () => key;
}

/**
 * A per-cell clone of `source` cut by the cell's water mask (`cut`, with the layer's channel). Same program as the
 * source; only the mask uniforms differ.
 */
export function cutClone<M extends GroundShaderMaterial>(source: M, cut: Omit<CutUniforms, 'maskChannel'>, channel: MaskChannel): M {
  const m = source.clone() as M;
  const maskChannel = { value: MASK_CHANNEL[channel] };
  m.onBeforeCompile = (shader: ShaderSource, renderer: unknown) => {
    writeAsSource(source, shader, renderer);
    Object.assign(shader.uniforms, cut, { maskChannel });
  };
  m.customProgramCacheKey = () => source.customProgramCacheKey();
  return m;
}

/**
 * A per-cell clone of `source` that dissolves by `fade.value` (0 → 1). Same program as the source (the dissolve is
 * compiled into every ground program); only the `ownFade` uniform differs.
 */
export function fadeClone<M extends GroundShaderMaterial>(source: M, fade: Uniform<number>): M {
  const m = source.clone() as M;
  m.onBeforeCompile = (shader: ShaderSource, renderer: unknown) => {
    writeAsSource(source, shader, renderer);
    shader.uniforms.ownFade = fade as Uniform;
  };
  m.customProgramCacheKey = () => source.customProgramCacheKey();
  return m;
}

/** The most boxes a sunk material takes: a rider at a corner stands beside four cells. */
export const SINK_BOXES = 4;

/**
 * Make `m` lie `sinkM` lower inside the boxes of `boxes.value` (SINK_BOXES times x0, y0, x1, y1 in one flat list, scene metres; an empty
 * one has x1 < x0). For the roads-first stand-ins, which lie up to half a metre over the finished ground: under the
 * patch built around the rider (groundPatch.ts) their streets and land came through it. Done in the vertex shader,
 * because a phone keeps no CPU copy of the positions. A program of its own.
 */
export function sinkInBoxes(m: GroundShaderMaterial, boxes: Uniform<readonly number[]>, sinkM: number): void {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (shader: ShaderSource, renderer: unknown) => {
    before(shader, renderer);
    shader.uniforms.sinkBoxes = boxes as Uniform;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\nuniform vec4 sinkBoxes[${SINK_BOXES}];`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nfor (int i = 0; i < ${SINK_BOXES}; i++) if (all(greaterThanEqual(position.xy, sinkBoxes[i].xy)) && all(lessThanEqual(position.xy, sinkBoxes[i].zw))) { transformed.z -= ${sinkM.toFixed(2)}; break; }`);
  };
  m.customProgramCacheKey = () => `${key}-sink`;
}
