/**
 * The earth of a planting bed. Each plant brings a round patch (Plant.soil wide) lying on the ground; patches of
 * neighbours overlap into one surface, because everything on them (crumbs, damp spots, the ragged edge) is worked out
 * from the place in the city and not from the patch. Drawn by engine/plantingLayer.ts.
 *
 * Pure: no THREE, no DOM. Tested in planting.test.ts.
 */
import type { MeshData } from '../trees/treeModels.ts';

/** Earth lies this far over the ground it covers: a bed often lies on ground the map draws as paving. */
export const SOIL_Z = 0.05;
/** Dark humus, linear RGB. */
export const SOIL_TONE = [0.135, 0.092, 0.06] as const;
/** The outer share of a patch over which it breaks up into crumbs. */
export const SOIL_FRAY = 0.3;

const corners = [-0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, -0.5, 0.5, 0.5, -0.5, 0.5];
/** A square 1 wide; the shader keeps the round patch inside it. */
export const SOIL_QUAD: MeshData = {
  positions: Float32Array.from({ length: 18 }, (_, i) => (i % 3 === 2 ? SOIL_Z : corners[2 * Math.floor(i / 3) + (i % 3)])),
  normals: Float32Array.from({ length: 18 }, (_, i) => (i % 3 === 2 ? 1 : 0)),
  colours: Float32Array.from({ length: 18 }, (_, i) => SOIL_TONE[i % 3]),
  bark: new Float32Array(6).fill(1), uvs: new Float32Array(12), triangles: 2,
};

/** After `begin_vertex`: xy the place in the layer's metres, zw the place in the patch, 1 at its rim. */
export const SOIL_VERTEX_GLSL = `vSoil = vec4((instanceMatrix * vec4(position, 1.0)).xy, position.xy * 2.0);`;
export const SOIL_PARS_GLSL = /* glsl */ `varying vec4 vSoil;
float soilHash(vec2 p) { vec3 q = fract(vec3(mod(p, 289.0).xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float soilNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3.0 - 2.0 * f); return mix(mix(soilHash(i), soilHash(i + vec2(1.0, 0.0)), f.x), mix(soilHash(i + vec2(0.0, 1.0)), soilHash(i + 1.0), f.x), f.y); }`;
/** After `color_fragment`. Crumbs smaller than a pixel would sparkle, so they fade out with distance. */
export const SOIL_EDGE_GLSL = /* glsl */ `
 float soilNear = 1.0 - smoothstep(0.012, 0.06, max(fwidth(vSoil.x), fwidth(vSoil.y)));
 float soilClod = soilNoise(vSoil.xy * 7.0), soilCrumb = mix(0.5, soilNoise(vSoil.xy * 38.0), soilNear);
 if (length(vSoil.zw) > 1.0 - ${SOIL_FRAY.toFixed(2)} * (0.55 * soilClod + 0.45 * soilCrumb)) discard;
 diffuseColor.rgb *= 0.55 + 0.45 * soilClod + 0.55 * soilCrumb * soilCrumb;`;
