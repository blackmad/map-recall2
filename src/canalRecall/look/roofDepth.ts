/**
 * Painted roof depth (depth-shadow plan, lane C; `?roofDepth=0|1`, default on since 2026-12-17).
 *
 * A pitched roof was one flat tone from ridge to gutter, so a block of them read as a grey slab from the street cameras.
 * Three painted cues, at no triangle cost, give each slope its form:
 *
 *   gutter  a dark line along the eaves, the lowest GUTTER_M of the slope (the gutter and the shadow under the first
 *           course);
 *   ridge   a light cap along the top RIDGE_M (the ridge tiles catch the sky);
 *   gain    the slope's own tone, ROOF_DEPTH.gainEaves at the eaves to ROOF_DEPTH.gainRidge at the ridge.
 *
 * The mesher (threeBuildingMesh.ts) gives every vertex of a pitched slope its place on that slope, `t` = 0 at the eaves
 * and 1 at the ridge of its plane (the building's slope triangles grouped by plane, roofSlopeCodes below), coded
 * 0..SLOPE_LEVELS in `accent.a`, which is 255 on every roof vertex without the flag. `t` is linear over a planar
 * triangle, so it interpolates exactly; the fragment gets the slope's length from the screen derivatives of `t` and of the
 * camera-relative position (the surface gradient of t is 1 / length), and with it the two lines in metres. Only slope
 * triangles on the pantile and slate layers carry a code (the shader's `roofLayers` range), so the contact shade, which
 * reads accent.a on walls, can tell a coded roof vertex from a wall (it treats it as 255 while both flags are on).
 *
 * The lines are form edges, not texture, but they are thin: they are box-filtered over the pixel's footprint along the
 * slope, fade out under LINE_FADE_PX (look/thinFade.ts's 1..2 px rule) and with distance, gone by the far roof tier
 * (roofTier.ts ROOF_TIER_FAR_M, where the tiles are already their cell mean). The gain fades out by GAIN_FADE_M, before
 * the baked shells (which keep no accent.a) take over. Strengths are multipliers on the displayed (sRGB) colour; the
 * shader applies their linear equivalent to the outgoing light, as the contact shade does.
 *
 * Off: no define, no shader text, accent.a 255 as before (byte-identical chunks and programs).
 */
import { THIN_FADE_FROM_PX, THIN_FADE_TO_PX } from './thinFade.ts';
import { ROOF_TIER_FAR_M } from '../roofTier.ts';

export const ROOF_DEPTH_PARAM = 'roofDepth';

/** On by default since 2026-12-17 (David: "up to you!"; the coordinator turned it on).
 *  `?roofDepth=0`, `globalThis.__canalRecallRoofDepth = false` or ROOF_DEPTH=0 turns it off. */
export const ROOF_DEPTH_DEFAULT = true;
export function roofDepthOn(search?: string): boolean {
  try {
    const g = globalThis as any;
    if (search === undefined && typeof g.__canalRecallRoofDepth === 'boolean') return g.__canalRecallRoofDepth;
    const q = search ?? g.location?.search;
    if (q) { const v = new URLSearchParams(q).get(ROOF_DEPTH_PARAM); if (v !== null && v !== '') return v !== '0' && v !== 'false' && v !== 'off'; }
    const e = search === undefined ? g.process?.env?.ROOF_DEPTH : undefined;
    return e === undefined || e === '' ? ROOF_DEPTH_DEFAULT : e !== '0';
  } catch { return ROOF_DEPTH_DEFAULT; }
}

export const ROOF_DEPTH = {
  /** The gutter line: the lowest this many metres of the slope, at this multiplier. */
  gutterM: 0.3, gutter: 0.7,
  /** The ridge cap: the top this many metres, at this multiplier. */
  ridgeM: 0.15, ridge: 1.15,
  /** The slope's tone from eaves to ridge. */
  gainEaves: 0.94, gainRidge: 1.07,
  /** The lines: full to lineFullM, gone at lineGoneM (the far roof tier). */
  lineFullM: 110, lineGoneM: ROOF_TIER_FAR_M,
  /** The gain: full to gainFullM, gone at gainGoneM. */
  gainFullM: 190, gainGoneM: 300,
} as const;

/** Levels of `t` in accent.a: 0 = eaves, SLOPE_LEVELS = ridge; 255 = not a coded slope. */
export const SLOPE_LEVELS = 250;
export const SLOPE_NONE = 255;
/** A plane rising less than this (m) gets no code (a mansard's flat top, a terrace). */
export const MIN_RISE_M = 0.3;

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smoothstep = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export const encodeSlope = (t: number): number => Math.round(clamp01(t) * SLOPE_LEVELS);
export const decodeSlope = (b: number): number | null => (b <= SLOPE_LEVELS ? b / SLOPE_LEVELS : null);

type Tri = { p: readonly (readonly number[])[] };
/**
 * accent.a for each vertex of `tris` (3 a triangle, in order): a building's slope triangles grouped by plane (unit
 * normal within ~0.6 deg, offset within 5 cm), t = (z - the plane's lowest z) / its rise. `slope(i)` says which
 * triangles are pitched slopes on a roof layer; every other vertex is SLOPE_NONE.
 */
export function roofSlopeCodes(tris: readonly Tri[], slope: (i: number) => boolean): Uint8Array {
  const out = new Uint8Array(tris.length * 3).fill(SLOPE_NONE);
  const planes: Array<{ n: [number, number, number]; d: number; z0: number; z1: number; members: number[] }> = [];
  for (let i = 0; i < tris.length; i++) {
    if (!slope(i)) continue;
    const [a, b, c] = tris[i].p;
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz);
    if (!(l > 1e-9)) continue;
    if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
    nx /= l; ny /= l; nz /= l;
    if (nz > 0.9998 || nz < 0.02) continue; // flat or vertical: no slope
    const d = nx * a[0] + ny * a[1] + nz * a[2];
    let pl = planes.find(q => Math.abs(q.n[0] - nx) < 0.01 && Math.abs(q.n[1] - ny) < 0.01 && Math.abs(q.n[2] - nz) < 0.01 && Math.abs(q.d - d) < 0.05);
    if (!pl) planes.push(pl = { n: [nx, ny, nz], d, z0: Infinity, z1: -Infinity, members: [] });
    pl.members.push(i);
    for (const p of tris[i].p) { pl.z0 = Math.min(pl.z0, p[2]); pl.z1 = Math.max(pl.z1, p[2]); }
  }
  for (const pl of planes) {
    const rise = pl.z1 - pl.z0;
    if (!(rise >= MIN_RISE_M)) continue;
    for (const i of pl.members) for (let k = 0; k < 3; k++) out[i * 3 + k] = encodeSlope((tris[i].p[k][2] - pl.z0) / rise);
  }
  return out;
}

/** The lines' and the gain's weight at `dist` metres from the eye. */
export const roofLineFade = (dist: number): number => 1 - smoothstep(ROOF_DEPTH.lineFullM, ROOF_DEPTH.lineGoneM, dist);
export const roofGainFade = (dist: number): number => 1 - smoothstep(ROOF_DEPTH.gainFullM, ROOF_DEPTH.gainGoneM, dist);

/**
 * The TS twin of the fragment function (nodeFrame/chunkMaterial.ts draws with it): the sRGB multiplier at `t` on a slope
 * `lengthM` long, `dist` from the eye, the pixel covering `footM` metres along the slope.
 */
export function roofDepthAt(t: number, lengthM: number, dist: number, footM: number): number {
  const e = t * lengthM, r = (1 - t) * lengthM, fw = Math.max(footM, 1e-4);
  const px = (w: number) => clamp01((w / fw - THIN_FADE_FROM_PX) / (THIN_FADE_TO_PX - THIN_FADE_FROM_PX));
  const lf = roofLineFade(dist), gf = roofGainFade(dist);
  const gut = clamp01((ROOF_DEPTH.gutterM - e) / fw + 0.5) * lf * px(ROOF_DEPTH.gutterM);
  const cap = clamp01((ROOF_DEPTH.ridgeM - r) / fw + 0.5) * lf * px(ROOF_DEPTH.ridgeM);
  const gain = 1 + (ROOF_DEPTH.gainEaves + (ROOF_DEPTH.gainRidge - ROOF_DEPTH.gainEaves) * t - 1) * gf;
  return gain * (1 + (ROOF_DEPTH.gutter - 1) * gut) * (1 + (ROOF_DEPTH.ridge - 1) * cap);
}

const f = (v: number) => { const s = String(+v.toFixed(6)); return s.includes('.') || s.includes('e') ? s : `${s}.0`; };

/** The define a lit chunk material takes while the flag is on; empty off. */
export function roofDepthDefines(search?: string): Record<string, string> {
  return roofDepthOn(search) ? { CITY_ROOF_DEPTH: '' } : {};
}

export const ROOF_DEPTH_VERTEX_DECLS = /* glsl */ `
uniform vec2 roofLayers;
varying float vRdT;`;
/** t on a coded slope vertex of a roof layer, else -1 (the contact shade reads it to leave roof vertices alone). */
export const ROOF_DEPTH_VERTEX_BODY = /* glsl */ `
{
  float rdB = floor(accent.a * 255.0 + 0.5);
  vRdT = rdB < ${f(SLOPE_LEVELS + 0.5)} && roofLayers.x >= 0.0 && layer > roofLayers.x - 0.5 && layer < roofLayers.y - 0.5 ? rdB / ${f(SLOPE_LEVELS)} : -1.0;
}`;
const D = ROOF_DEPTH;
export const ROOF_DEPTH_FRAGMENT_DECLS = /* glsl */ `
varying float vRdT;
uniform float roofDepthMix;
float cityRoofDepth() {
  // Derivatives first, in uniform control flow. The surface gradient of t (camera-relative metres): 1 / slope length.
  vec3 rdX = dFdx(vViewPosition), rdY = dFdy(vViewPosition);
  float rdTx = dFdx(vRdT), rdTy = dFdy(vRdT);
  vec3 rdN = cross(rdX, rdY);
  float rdNN = dot(rdN, rdN);
  vec3 rdG = (rdTx * cross(rdY, rdN) + rdTy * cross(rdN, rdX)) / max(rdNN, 1e-20);
  float rdLen = 1.0 / max(length(rdG), 1e-4);
  float rdE = vRdT * rdLen, rdFw = max(fwidth(rdE), 1e-4);
  if (vRdT < -0.5) return 1.0;
  float rdR = (1.0 - vRdT) * rdLen;
  float rdLine = 1.0 - smoothstep(${f(D.lineFullM)}, ${f(D.lineGoneM)}, vFacDist);
  float rdGain = 1.0 - smoothstep(${f(D.gainFullM)}, ${f(D.gainGoneM)}, vFacDist);
  float rdGut = clamp((${f(D.gutterM)} - rdE) / rdFw + 0.5, 0.0, 1.0) * clamp((${f(D.gutterM)} / rdFw - ${f(THIN_FADE_FROM_PX)}) / ${f(THIN_FADE_TO_PX - THIN_FADE_FROM_PX)}, 0.0, 1.0);
  float rdCap = clamp((${f(D.ridgeM)} - rdR) / rdFw + 0.5, 0.0, 1.0) * clamp((${f(D.ridgeM)} / rdFw - ${f(THIN_FADE_FROM_PX)}) / ${f(THIN_FADE_TO_PX - THIN_FADE_FROM_PX)}, 0.0, 1.0);
  float rdK = (1.0 + (mix(${f(D.gainEaves)}, ${f(D.gainRidge)}, vRdT) - 1.0) * rdGain)
    * (1.0 + ${f(D.gutter - 1)} * rdGut * rdLine) * (1.0 + ${f(D.ridge - 1)} * rdCap * rdLine);
  return mix(1.0, pow(rdK, 2.2), roofDepthMix);
}`;

/** The contact shade's vertex decode, and the same line leaving a coded roof vertex alone (contactShadeGlsl.ts). */
export const CONTACT_DECODE = 'float csB = floor(accent.a * 255.0 + 0.5)';
export const CONTACT_DECODE_ROOF = 'float csB = vRdT > -0.5 ? 255.0 : floor(accent.a * 255.0 + 0.5)';

/**
 * Adds the roof depth to a lit chunk program (cityLook.ts onBeforeCompile, after the contact shade): the declarations,
 * the vertex decode (ahead of the contact shade's, which then skips coded roof vertices), and one multiply of the
 * outgoing light.
 */
/**
 * The A/B knob of an "on" page (as windowSdfMix): 1 draws the roof depth, 0 the roof as before, on the same frame and
 * pose. One shared uniform for every chunk program; `globalThis.__canalRecallRoofDepthMix` is the same object.
 */
export const roofDepthMix = { value: 1 };
export function injectRoofDepth(shader: { vertexShader: string; fragmentShader: string; uniforms?: Record<string, unknown> }): void {
  (globalThis as any).__canalRecallRoofDepthMix = roofDepthMix;
  if (shader.uniforms) shader.uniforms.roofDepthMix = roofDepthMix;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>${ROOF_DEPTH_VERTEX_DECLS}`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>${ROOF_DEPTH_VERTEX_BODY}`)
    .replace(CONTACT_DECODE, CONTACT_DECODE_ROOF);
  shader.fragmentShader = shader.fragmentShader
    // Before main: the function reads the chunk's vFacDist and three's vViewPosition, declared after <common>.
    .replace('void main() {', `${ROOF_DEPTH_FRAGMENT_DECLS}
void main() {`)
    .replace('#include <opaque_fragment>', `outgoingLight *= cityRoofDepth();
#include <opaque_fragment>`);
}
