/**
 * How high a tree's leaves begin. The models are drawn 1 high, so a small tree's lowest leaves hung at a rider's eyes:
 * David rode through one on the Olympiaplein (2026-12-26), its sprigs as wide as a shop front. The street photos say how
 * high crowns begin (treeShapeMeasured.ts, crownBaseByClass): 3.3 m on a small tree, 5.5 m from 12 m up. The vertex shader
 * raises a crown that begins lower to there and shortens it above; one that begins higher stays as it is.
 * Weeping, trained and conifer trees hang low by nature and keep their shape.
 */
import type { MeshData } from './treeModels.ts';

/** Where the leaves of a street tree `h` metres high begin, metres; never above half its height. */
export const clearance = (h: number): number => Math.min(0.5 * h, 5.5, 2.2 + 0.24 * h);

const LOW_BY_NATURE = new Set(['weeping', 'trained', 'fir', 'palm']);
/** Where the crown of a model 1 high begins: all but its lowest fiftieth of leaves are above. 0: leave this kind alone. */
export function crownFoot(kind: string, m: Pick<MeshData, 'positions' | 'bark'>): number {
  if (LOW_BY_NATURE.has(kind)) return 0;
  const low: number[] = [];
  for (let i = 0; i < m.bark.length; i += 3) if (m.bark[i] < 0.5) low.push(Math.min(m.positions[3 * i + 2], m.positions[3 * i + 5], m.positions[3 * i + 8]));
  return low.length ? Math.round(100 * low.sort((a, b) => a - b)[Math.floor(low.length / 50)]) / 100 : 0;
}

/** The height a point of the model is drawn at (0 to 1) on a tree `h` metres high; `foot` from crownFoot. LIFT_GLSL does the same. */
export function lifted(z: number, foot: number, h: number, leaf = true): number {
  if (foot <= 0) return z;
  const to = Math.max(foot, clearance(h) / h), y = z < foot ? (z * to) / foot : to + ((z - foot) * (1 - to)) / (1 - foot);
  return leaf && z < foot && to > foot ? Math.max(y, 0.92 * to) : y;
}

export const LIFT_DECL = 'uniform float crownFoot;\nvarying float vLeafAt;\n';
/** After `begin_vertex`; needs the `bark` attribute. */
export const LIFT_GLSL = `
#ifdef USE_INSTANCING
 if (crownFoot > 0.0) {
  float treeH = length(instanceMatrix[2].xyz), crownTo = max(crownFoot, min(0.5, min(5.5, 2.2 + 0.24 * treeH) / treeH)), z0 = transformed.z;
  transformed.z = z0 < crownFoot ? z0 * crownTo / crownFoot : crownTo + (z0 - crownFoot) * (1.0 - crownTo) / (1.0 - crownFoot);
  if (bark < 0.5 && z0 < crownFoot && crownTo > crownFoot) transformed.z = max(transformed.z, 0.92 * crownTo);
 }
#endif`;
/** After `project_vertex`: metres from the eye, for LEAF_NEAR. Bark is never cut away. */
export const LEAF_AT_GLSL = '\nvLeafAt = bark > 0.5 ? 1e3 : length(mvPosition.xyz);\n';
export const LEAF_NEAR_DECL = 'varying float vLeafAt;\n';
/** Leaves thin out between 2.4 m and 1.2 m from the eye: on a bridge or a slope the eye still meets a crown. */
export const LEAF_NEAR = '\nif (vLeafAt < 1.2 + 1.2 * fract(dot(floor(gl_FragCoord.xy), vec2(0.754877666, 0.569840296)))) discard;\n';
