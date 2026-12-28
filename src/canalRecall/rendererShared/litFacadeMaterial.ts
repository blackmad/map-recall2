// The game's facade chunks on a lit three.js material (diffuse only, MeshLambertMaterial), for the shared frame.
//
// Same attributes and texture arrays as the unlit RawShaderMaterial in
// threeBuildingsBrowser.ts (and the renderer spike's facadeMaterial.ts), plus
// everything the game's version needs that the spike's did not:
// - `hidden`: 1 = suppressed (a landmark model replaces it), 2 = the answer,
//   drawn in the game's highlight yellow; suppressed walls also stay out of
//   the shadow map, or a replaced building would still cast its old shadow;
// - `cityFade`: the screen-door emergence after the overview;
// The baked per-wall shade (tint.a) is dropped: the sun and sky do it now.
//
// No normal attribute: chunk quads are flat, so `flatShading` derives the
// face normal from screen derivatives. The CPU copies of positions are freed
// after upload, so computing vertex normals is not an option anyway.
//
// THREE is injected (the page's shared copy) so bundles that use this do not
// carry their own three.js.

import { FACADE_TIER_GLSL, FACADE_TIER_OFF, ROOF_LAYERS_OFF, ROOF_TIER_GLSL, facadeTierAnisoUniform, roofTierUniform, type cellTapsUniform } from '../roofTier.js';

export type FacadeUniforms = {
  cells: { value: any };
  masks: { value: any };
  cityFade: { value: number };
  /** The overview → city colour weight (overviewTransition/blend.ts): 1 = the city's own colour, 0 = `cityFlat`. */
  cityTone: { value: number };
  /** The flat overview's footprint colour (sRGB 0..1) the city colour mixes from. */
  cityFlat: { value: number[] };
  /** Gain on wall-masked cell texels (look/palette.ts `litWallGain`): the wall shows its tint, like a landmark's brick slot. */
  wallGain: { value: number };
  /** `[lo, hi)` layers of the pantile and slate cells (roofTier.ts); lo < 0 turns the distance tiers off. */
  roofLayers: { value: number[] };
  roofTier: { value: number[] };
  /** `[mid, far]` metres of the facade cell tiers (roofTier.ts); x < 0 turns them off. */
  cellTier: { value: number[] };
};

import { HIGHLIGHT_GLSL, highlightDefines } from '../look/highlight.js';
import { CELL_INSET_GLSL, WINDOW_SDF_GLSL, windowInsetGlsl, windowInsetMix, windowInsetOn, windowSdfBandUniforms } from '../look/windowSdf.js';
import { glassCutGlsl } from '../signFlush.js';
import { PHOTO_WALL_CELL_MEAN } from '../look/palette.js';
import { installThinFade } from '../look/thinFade.js';

export const HIGHLIGHT_LINEAR = [1.0, 0.637, 0.0137] as const; // #ffd21f in linear

const VERTEX_DECLS = /* glsl */ `
attribute float layer;
attribute vec4 tint;
attribute vec4 accent;
attribute float hidden;
varying vec2 vFacUv;
flat varying float vLayer;
varying vec3 vTint;
varying vec3 vAccent;
flat varying float vHighlight;
varying float vFacDist;
${HIGHLIGHT_GLSL}`;

const VERTEX_BODY = /* glsl */ `
vFacUv = uv; vLayer = layer; vTint = tint.rgb; vAccent = accent.rgb;
vHighlight = hlState(hidden);`;

/** Moves a suppressed vertex outside the clip volume (same trick as the unlit shader). */
const VERTEX_HIDE = /* glsl */ `
if (hidden > 0.5 && hidden < 1.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);`;

/**
 * `windowTable` (look/windowTable.ts texture): draw the analytic windows (look/windowSdf.ts, lane R2-A #228) over the
 * cell sample. Absent: the define, the uniform and the program key are exactly as before.
 */
export function createLitFacadeMaterial(THREE: any, uniforms?: Partial<FacadeUniforms>, options: { windowTable?: any; farWindows?: boolean; lodBias?: number | null; aniso?: number | null; taps?: ReturnType<typeof cellTapsUniform> | null } = {}): any {
  const shared: FacadeUniforms = {
    cells: uniforms?.cells ?? { value: null },
    masks: uniforms?.masks ?? { value: null },
    cityFade: uniforms?.cityFade ?? { value: 1 },
    cityTone: uniforms?.cityTone ?? { value: 1 },
    cityFlat: uniforms?.cityFlat ?? { value: [0.5, 0.5, 0.5] },
    wallGain: uniforms?.wallGain ?? { value: 1 },
    roofLayers: uniforms?.roofLayers ?? { value: ROOF_LAYERS_OFF },
    roofTier: uniforms?.roofTier ?? { value: roofTierUniform() },
    cellTier: uniforms?.cellTier ?? { value: FACADE_TIER_OFF },
  };
  // Diffuse only, the one wall material model (docs/one-material-20261016.md): street chunks, recipe houses, building
  // types and landmarks draw MeshLambertMaterial under the same rig, so a generic wall and a chunk wall of the same
  // colour facing the same way draw the same pixel. Was MeshStandardMaterial (roughness 0.9, 0.32 on dark texels):
  // its F0 0.04 sun specular and multiscatter-reduced sky fill drew a sun side ~3 luma over and a shade side ~1 luma
  // under the Lambert walls beside it, plus view-dependent glints on dark glass no other building had.
  const material = new THREE.MeshLambertMaterial({ side: THREE.FrontSide, flatShading: true });
  const windowSdfMix = { value: 1 }, band = windowSdfBandUniforms();
  // ?cellLodBias (lane R3-B #231): the facade cell sample's mip bias, its own define and key suffix; absent by default.
  const lodBias = options.lodBias != null ? { cellLodBias: { value: options.lodBias } } : null;
  // The anisotropy-aware facade tier (roofTier.ts CELL_TIER_ANISO, lane R3-D #233): the cells' anisotropy; absent by default.
  const aniso = options.aniso != null ? (() => { const u = facadeTierAnisoUniform(options.aniso); return { cellAniso: { value: u.cellAniso }, cellAnisoRule: { value: u.cellAnisoRule } }; })() : null;
  // The footprint prefilter of the cell sample (roofTier.ts CELL_TAPS, lane R4-D #246): absent by default.
  const taps = options.taps ? { cellTaps: { value: [...options.taps.cellTaps] }, cellTapsSdf: { value: options.taps.cellTapsSdf } } : null;
  material.onBeforeCompile = (shader: any) => {
    shader.uniforms.cells = shared.cells;
    shader.uniforms.masks = shared.masks;
    shader.uniforms.cityFade = shared.cityFade;
    shader.uniforms.cityTone = shared.cityTone;
    shader.uniforms.cityFlat = shared.cityFlat;
    shader.uniforms.wallGain = shared.wallGain;
    shader.uniforms.roofLayers = shared.roofLayers;
    shader.uniforms.roofTier = shared.roofTier;
    shader.uniforms.cellTier = shared.cellTier;
    if (options.windowTable) { shader.uniforms.windowTable = { value: options.windowTable }; if (windowInsetOn()) shader.uniforms.windowInsetMix = windowInsetMix; shader.uniforms.windowSdfMix = windowSdfMix; shader.uniforms.windowSdfBand = band.windowSdfBand; shader.uniforms.windowSdfShape = band.windowSdfShape; }
    if (lodBias) shader.uniforms.cellLodBias = lodBias.cellLodBias;
    if (aniso) { shader.uniforms.cellAniso = aniso.cellAniso; shader.uniforms.cellAnisoRule = aniso.cellAnisoRule; }
    if (taps) { shader.uniforms.cellTaps = taps.cellTaps; shader.uniforms.cellTapsSdf = taps.cellTapsSdf; }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>${VERTEX_DECLS}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>${VERTEX_BODY}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
vFacDist = length(mvPosition.xyz);${VERTEX_HIDE}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
precision highp sampler2DArray;
uniform sampler2DArray cells;
uniform sampler2DArray masks;
uniform float cityFade;
uniform float cityTone;
uniform vec3 cityFlat;
uniform float wallGain;
${ROOF_TIER_GLSL}
${FACADE_TIER_GLSL}${CELL_INSET_GLSL}
${WINDOW_SDF_GLSL}
varying vec2 vFacUv;
flat varying float vLayer;
varying vec3 vTint;
varying vec3 vAccent;
flat varying float vHighlight;
${HIGHLIGHT_GLSL}
varying float vFacDist;
`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
if (HL_GHOST(vHighlight)) discard;
if (cityFade < 1.0 && fract(dot(floor(gl_FragCoord.xy), vec2(0.754877666, 0.569840296))) >= cityFade) discard;`)
      .replace('#include <map_fragment>', `
vec3 fp = vec3(cellFootUv(vFacUv, vLayer), vLayer);
vec3 fc; vec2 fm;
cellTierSample(fp, vFacDist, fc, fm);${windowInsetGlsl()}
#ifdef CITY_CELL_INSET
cellInset(vFacUv, vLayer, fc, fm);
#endif
#ifdef CITY_WINDOW_SDF
windowSdf(vFacUv, vLayer, 1.0 - cellFar, wsGlassGain(vTint * (wallGain * ${(PHOTO_WALL_CELL_MEAN / 255).toFixed(5)})), fc, fm);
#endif
${glassCutGlsl('fm')}
fc = roofTierColour(fc, vFacUv, vLayer, vFacDist);
fc *= mix(vec3(1.0), vTint, fm.r) * mix(vec3(1.0), vAccent, fm.g);
fc *= mix(1.0, wallGain, fm.r);
diffuseColor.rgb *= HL_PAINT(vHighlight) ? vec3(${HIGHLIGHT_LINEAR.join(', ')}) : pow(hlDesat(fc, vHighlight), vec3(2.2));`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
if (cityTone < 1.0) gl_FragColor.rgb = mix(cityFlat, gl_FragColor.rgb, cityTone);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if (HL_PAINT(vHighlight)) totalEmissiveRadiance += vec3(${HIGHLIGHT_LINEAR.join(', ')}) * 0.45;`);
  };
  material.defines = { ...(material.defines ?? {}), ...highlightDefines(), ...(options.windowTable ? { CELL_TIER_PROBE: '', CITY_WINDOW_SDF: '', ...(windowInsetOn() ? { CITY_CELL_INSET: '' } : {}) } : {}), ...(options.farWindows ? { FAR_WINDOWS: '' } : {}), ...(lodBias ? { CELL_LOD_BIAS: '' } : {}), ...(aniso ? { CELL_TIER_ANISO: '' } : {}), ...(taps ? { CELL_TAPS: '' } : {}) };
  const programKey = `${options.windowTable ? `shared-frame-facade-v7-wsdf2${windowInsetOn() ? '-inset' : ''}` : 'shared-frame-facade-v7'}${options.farWindows ? '-fwin' : ''}${lodBias ? '-lodb' : ''}${aniso ? '-aniso' : ''}${taps ? '-taps' : ''}`;
  material.customProgramCacheKey = () => programKey;
  // The facade layer reads and writes these like a ShaderMaterial's uniforms.
  material.uniforms = options.windowTable || lodBias || aniso || taps ? { ...shared, ...(options.windowTable ? { windowSdfMix, ...band } : {}), ...(lodBias ?? {}), ...(aniso ?? {}), ...(taps ?? {}) } : shared;
  material.userData.litFacade = true;
  // Thin-element fade and the owner view (look/thinFade.ts, lane R3-A #230; `?thinFade=0`).
  return installThinFade(material, true);
}

/** Shadow-pass material that honours `hidden` (suppressed walls cast nothing). */
export function createFacadeDepthMaterial(THREE: any): any {
  // Same settings as three's own shadow depth material (r185 shadow maps are depth textures).
  const material = new THREE.MeshDepthMaterial();
  material.onBeforeCompile = (shader: any) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
attribute float hidden;`)
      .replace('#include <project_vertex>', `#include <project_vertex>${VERTEX_HIDE}`);
  };
  material.customProgramCacheKey = () => 'shared-frame-facade-depth-v1';
  return material;
}
