/**
 * Contact shade in the facade chunk shader (lane B2 pass 2, `?contactShade=1`, default off).
 *
 * Pass 1 cut the wall quads into shade bands (+69 % wall triangles). Here the two bands every wall has cost no
 * triangle at all, and they darken the whole lit colour, glass, frames and doors included (pass 1 only reached the
 * wall texels: the tint multiplies `mask.r`):
 *
 *   base   in the worker every wall stands on z = 0 (633 of 635 buildings on tile 33653/21540; the other two at 3 m and
 *          more), but the browser lifts each building onto the own ground's relief (threeBuildingsBrowser.ts ground
 *          lift, ownGround/placement.ts drapeRange) after the build, so z alone is not the height over the foot. A
 *          wall vertex's `tint.a` (the unlit path's baked shade; the lit path never read it) carries its height over
 *          its building's foot instead, FOOT_STEP_M a step; the vertex shader turns it into the foot's absolute height,
 *          passed flat (below), so the band is  mix(BASE_EDGE, 1, smoothstep(0, BASE_REACH_M, z - foot))  whatever
 *          the lift. A draped foot (lowered under the base) is below the line and keeps the edge value.
 *   crown  per vertex, `accent.a` (255 on every chunk vertex today, unused by the shader) carries the height of the
 *          crown's line above that vertex, 0..127 = two modes x 64 levels:
 *            0..63    side-on or away from the sun: soft band, edge at the line, 1 at CROWN_REACH_M below it;
 *            64..127  sun-facing: the cast line (the crown's underside minus its cast depth, worker side), shade above
 *                     it and a FEATHER_M soft edge below.
 *          The vertex shader turns it into the line's absolute height, passed flat: WebGL's provoking vertex is the
 *          last, and every wall triangle the mesher writes ends on its top edge (quad 0 1 2 / 0 2 3, the band strips),
 *          so the line comes from a top vertex. A top vertex more than the code's range below the line encodes
 *          "far", and the fragments under it are further still: the error is zero on walls of any height.
 *   ao     128..254: a smooth multiplier, (b - 128) / 126 (254 = 1), for the band under a projecting part (the mesher's
 *          under-part decals or grid, threeBuildingMesh.ts).
 *   255    not a contact-shaded wall vertex (roofs, extras, shells, every chunk built with the flag off): no band at all,
 *          and `tint.a` is not read.
 *
 * Terms combine by the minimum, as in wallShadeGrid.ts (whose CONTACT_SHADE table holds the numbers), then x ao.
 * The strength knob (`?contactShadeK`) is compiled in as a define: no uniform, no texture fetch. The define exists
 * only while the flag is on, and the flag is one value per page, so the program count does not change.
 */
import { CONTACT_SHADE, contactShadeK, contactShadeOn, wallOpeningsDoors } from '../wallShadeGrid.ts';

/** The coded ranges of the crown line above a vertex, metres (top vertex: the line may sit a little below the wall's
 *  top when the crown part covers it, so the range starts below zero). */
export const CROWN_CODE = {
  off: { lo: -0.3, hi: 0.6 },
  sun: { lo: -1.6, hi: 0.2 },
  levels: 64,
  /** accent.a on a wall vertex with no crown and no ao. */
  wall: 254,
  /** accent.a off the contact walls: today's value everywhere. */
  none: 255,
  /** The top of the wall may stand at most this far above the crown line (behind the crown part). */
  overM: 0.3,
} as const;
/** Pass 3: 1 m (was 0.5). The band runs from the building's foot, which sits under the pavement where the pavement is
 *  higher than the building's base (Brederodestraat 67: the painted door's 0.24 m sill is under it), so at 0.5 m most of
 *  the band was buried; at 1 m it reads over the pavement as a soft darkening, with no line, at k 2.5 in the Node frame. */
export const BASE_REACH_M = 1.0;
/** tint.a on a contact wall vertex: its height over the building's foot, this many metres a step (254 steps: 10.16 m);
 *  255: no foot band (a raised building, or a top vertex higher than that over the foot). */
export const FOOT_STEP_M = 0.04;
export const encodeFoot = (above: number): number => above >= -1e-9 && above <= 254 * FOOT_STEP_M ? Math.round(above / FOOT_STEP_M) : 255;

/** accent.a for a vertex `above` metres below the crown line (line - z); null when out of range (write `far`). */
export function encodeCrown(above: number, sun: boolean): number | null {
  const r = sun ? CROWN_CODE.sun : CROWN_CODE.off, n = CROWN_CODE.levels - 1;
  if (!(above >= r.lo - 1e-9) || above > r.hi) return null;
  return Math.round((above - r.lo) / (r.hi - r.lo) * n) + (sun ? CROWN_CODE.levels : 0);
}
/** accent.a for an ao multiplier on a wall vertex. */
export const encodeAo = (ao: number): number => 128 + Math.round(Math.max(0, Math.min(1, ao)) * 126);

/** The decoded bytes: mode 0 soft, 1 sun, 2 no crown; `above` the line over the vertex; ao; `foot` the vertex's height
 *  over the foot (null: no band). */
export function decodeContact(b: number, t = 255): { mode: 0 | 1 | 2; above: number; ao: number; foot: number | null } {
  const n = CROWN_CODE.levels - 1, foot = b < 255 && t < 255 ? t * FOOT_STEP_M : null;
  if (b === 255) return { mode: 2, above: 0, ao: 1, foot: null };
  if (b >= 128) return { mode: 2, above: 0, ao: (b - 128) / 126, foot };
  const sun = b >= CROWN_CODE.levels, r = sun ? CROWN_CODE.sun : CROWN_CODE.off;
  return { mode: sun ? 1 : 0, above: r.lo + (b - (sun ? CROWN_CODE.levels : 0)) / n * (r.hi - r.lo), ao: 1, foot };
}

/** The edges at strength k (wallShadeGrid.ts shadeAt: 1 - k (1 - edge)). */
export function contactEdges(k: number) {
  const e = (edge: number) => Math.max(0, 1 - k * (1 - edge));
  return { crown: e(CONTACT_SHADE.crown.edge), sun: e(CONTACT_SHADE.crownSun.edge), base: e(CONTACT_SHADE.base.edge) };
}

const smoothstep = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/**
 * The TS twin of the fragment function: `z` the fragment's height, `mode`/`line`/`foot` (absolute; null none) from the
 * provoking vertex, `ao` the interpolated multiplier. nodeFrame/chunkMaterial.ts draws with it.
 */
export function contactShadeAt(z: number, mode: number, line: number, foot: number | null, ao: number, k: number): number {
  const E = contactEdges(k);
  let c = 1;
  if (mode === 0) c = E.crown + (1 - E.crown) * Math.max(0, Math.min(1, (line - z) / CONTACT_SHADE.crown.reachM));
  else if (mode === 1) c = E.sun + (1 - E.sun) * Math.max(0, Math.min(1, (line - z) / CONTACT_SHADE.crownSun.featherM));
  const b = foot === null ? 1 : E.base + (1 - E.base) * smoothstep(0, BASE_REACH_M, z - foot);
  return Math.min(c, b) * ao;
}

const f = (v: number) => { const s = String(+v.toFixed(6)); return s.includes('.') || s.includes('e') ? s : `${s}.0`; };

/** The defines a lit chunk material takes while the flag (or `?wallOpenings=doors`, whose recesses carry their shade
 *  in accent.a) is on; empty off. */
export function contactShadeDefines(search?: string): Record<string, string> {
  if (!contactShadeOn(search) && !wallOpeningsDoors(search)) return {};
  const E = contactEdges(contactShadeK(search));
  return { CITY_CONTACT_SHADE: '', CS_CROWN_EDGE: f(E.crown), CS_SUN_EDGE: f(E.sun), CS_BASE_EDGE: f(E.base) };
}

const N = CROWN_CODE.levels - 1;
const DECLS = /* glsl */ `
flat varying float vCsMode;
flat varying float vCsLine;
flat varying float vCsFoot;
varying float vCsZ;
varying float vCsAo;`;
export const CONTACT_SHADE_VERTEX_DECLS = DECLS;
export const CONTACT_SHADE_VERTEX_BODY = /* glsl */ `
{
  float csB = floor(accent.a * 255.0 + 0.5), csT = floor(tint.a * 255.0 + 0.5);
  vCsZ = position.z;
  vCsAo = csB > 127.5 && csB < 254.5 ? (csB - 128.0) / 126.0 : 1.0;
  vCsFoot = csB < 254.5 && csT < 254.5 ? position.z - csT * ${f(FOOT_STEP_M)} : -1.0e4;
  vCsMode = csB > 127.5 ? 2.0 : (csB > ${f(N + 0.5)} ? 1.0 : 0.0);
  vCsLine = position.z + (csB > ${f(N + 0.5)}
    ? ${f(CROWN_CODE.sun.lo)} + (csB - ${f(CROWN_CODE.levels)}) * ${f((CROWN_CODE.sun.hi - CROWN_CODE.sun.lo) / N)}
    : ${f(CROWN_CODE.off.lo)} + csB * ${f((CROWN_CODE.off.hi - CROWN_CODE.off.lo) / N)});
}`;
export const CONTACT_SHADE_FRAGMENT_DECLS = /* glsl */ `${DECLS}
float cityContactShade() {
  float c = 1.0;
  if (vCsMode < 0.5) c = mix(CS_CROWN_EDGE, 1.0, clamp((vCsLine - vCsZ) / ${f(CONTACT_SHADE.crown.reachM)}, 0.0, 1.0));
  else if (vCsMode < 1.5) c = mix(CS_SUN_EDGE, 1.0, clamp((vCsLine - vCsZ) / ${f(CONTACT_SHADE.crownSun.featherM)}, 0.0, 1.0));
  float b = vCsFoot < -1.0e3 ? 1.0 : mix(CS_BASE_EDGE, 1.0, smoothstep(0.0, ${f(BASE_REACH_M)}, vCsZ - vCsFoot));
  return min(c, b) * vCsAo;
}`;

/** Adds the contact shade to a lit chunk program (cityLook.ts onBeforeCompile, after its own edits): the declarations,
 *  the vertex decode, and one multiply of the outgoing light, emissive (the glazing's sky tint) included. */
export function injectContactShade(shader: { vertexShader: string; fragmentShader: string }): void {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>${CONTACT_SHADE_VERTEX_DECLS}`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>${CONTACT_SHADE_VERTEX_BODY}`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>${CONTACT_SHADE_FRAGMENT_DECLS}`)
    .replace('#include <opaque_fragment>', `outgoingLight *= cityContactShade();
#include <opaque_fragment>`);
}
