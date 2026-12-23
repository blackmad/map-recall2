/**
 * The lit city-look chunk material (look/cityLook.ts `createCityLookMaterial({lit: true, kind: 'chunk'})`, the facades'
 * material in the shared frame) as a node-frame shader. Per pixel, as the GLSL does:
 *
 *   c, m   = cellTierSample(uv, layer)        cell colour and (tint, accent) mask weights, trilinear at the pixel's
 *                                              footprint (anisotropy 16), blended toward the cell mean where a cell
 *                                              covers fewer than cellTier texels a pixel (roofTier.ts facade tier)
 *   c     *= mix(1, tint, m.r) * mix(1, accent, m.g) * mix(1, wallGain * CITY_LIT_LEVEL, m.r)
 *   albedo = c ^ 2.2;  emissive = SKY_TINT * (1 - smoothstep(0.06, 0.2, luma(c))) * (1 - m.r)
 *   out    = Lambert under the rig (light.ts), flat normal, cast shadow from the sun's map.
 *
 * Vertex inputs are the chunk's: uv (bays x storeys), layer (flat: WebGL's provoking vertex is the last), tint and
 * accent RGB (smooth). Not reproduced: the analytic window SDF (painted windows instead), the roof tier's coarsening,
 * the thin fade's dissolve, highlight/ghost states (hidden ranges are dropped before drawing).
 *
 * Glass with a view (GLASS_VIEW=1 / `?glassView=1`, look/glassReflect.ts; needs `look.eye`): the browser draws the view
 * on the analytic windows; this frame paints the cell's windows, so the painted glass texel (the GLSL's step 1
 * heuristic: untinted, g between r and b, b at most 0.14 over r, luma 0.12-0.68) draws `glassViewInto` as its whole
 * radiance. The pane is approximated by the cell (q from the cell's fraction, the hash from the cell centre's position,
 * ground under 3.6 m), so the Node frame shows the look (room, sky, ramp, curtains by storey), not the browser's panes.
 */
import { sampleAtlas, type Atlas } from './atlas.ts';
import { lambert, linearToSrgb, pow22, sunFacing, type SceneLight } from './light.ts';
import { GLASS_HOUSE_GRID_M, glassCoherentEnabled, glassViewCoherentInto, glassViewEnabled, glassViewInto, type PaneAt } from '../look/glassReflect.ts';
import type { ShadeInput, WorldMaterial } from './worldRaster.ts';
import { contactShadeAt, decodeContact } from '../look/contactShadeGlsl.ts';
import { contactShadeK, contactShadeOn, wallOpeningsDoors } from '../wallShadeGrid.ts';
import { decodeSlope, roofDepthAt, roofDepthOn } from '../look/roofDepth.ts';
import { BAY_LAYER_COUNT } from '../bayLook.ts';

export type ChunkArrays = { uvs: Float32Array; layers: Uint8Array; tints: Uint8Array; accents: Uint8Array; accentSize?: 3 | 4 };
export type ShadowFn = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => number;
/** three's fog: mixed into the encoded (sRGB) colour, after the colour-space conversion. */
export type FogFn = (dist: number, rgb: Float64Array) => void;

export type ChunkLook = {
  atlas: Atlas; light: SceneLight;
  /** litFacadeWallGain(litWallGain) x CITY_LIT_LEVEL. */
  wallGain: number;
  /** facadeTierUniform(dpr): [from, to] texels per framebuffer pixel. */
  cellTier: [number, number];
  /** Output px per metre at 1 m (the focal in framebuffer px). */
  focal: number;
  shadow?: ShadowFn | null;
  fog?: FogFn | null;
  /** Anisotropic filtering samples (16 on desktop high). */
  anisotropy?: number;
  /** The eye (world, metres): glass with a view needs the view direction (scene.ts's env.eye). */
  eye?: readonly number[];
};

const SKY_TINT = [0.035, 0.05, 0.07];
const smoothstep = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const fract = (x: number) => x - Math.floor(x);
/** The GLSL's cityGlassHash. */
const glassHash = (x: number, y: number, z: number) => fract(Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453);

export function chunkMaterial(look: ChunkLook, a: ChunkArrays, positions: Float32Array): WorldMaterial {
  const { atlas, light } = look, aniso = look.anisotropy ?? 16, as = a.accentSize ?? 4;
  const c = new Float64Array(3), m = new Float64Array(2), irr = new Float64Array(3);
  const mean = atlas.mean, size = atlas.size;
  let lastTri = -1, texPerM = 0;
  const view = !!look.eye && glassViewEnabled(), coherent = view && glassCoherentEnabled(), eye = look.eye ?? [0, 0, 0];
  const pu = [0, 0, 0], pv = [0, 0, 0], rn = [0, 0, 0], rv = [0, 0, 0], radd = [0, 0, 0];
  const at: PaneAt = { qx: 0, qy: 0, xm: 0, mpp: 0, px: 1e3, ground: 0 };
  // Contact shade (look/contactShadeGlsl.ts): the GLSL's twin; accent.a decoded at the provoking (last) vertex.
  const contact = (contactShadeOn() || wallOpeningsDoors()) && as === 4, csK = contact ? contactShadeK() : 1;
  // Roof depth (look/roofDepth.ts): t on a coded pantile/slate slope vertex; the slope's length from the triangle.
  const roofDepth = roofDepthOn() && as === 4;
  const slopeT = (i: number): number | null => (a.layers[i] >= BAY_LAYER_COUNT && a.layers[i] <= BAY_LAYER_COUNT + 1 ? decodeSlope(a.accents[i * 4 + 3]) : null);
  return {
    shade(s: ShadeInput, out: Float64Array): boolean {
      const { i0, i1, i2, b0, b1, b2 } = s, U = a.uvs;
      const u = U[i0 * 2] * b0 + U[i1 * 2] * b1 + U[i2 * 2] * b2, v = U[i0 * 2 + 1] * b0 + U[i1 * 2 + 1] * b1 + U[i2 * 2 + 1] * b2;
      const layer = a.layers[i2];
      // Texels per metre of this triangle (uv area over world area), once per triangle.
      const tri = i0 * 7919 + i1 * 31 + i2;
      if (tri !== lastTri) {
        lastTri = tri;
        const P = positions;
        const e1x = P[i1 * 3] - P[i0 * 3], e1y = P[i1 * 3 + 1] - P[i0 * 3 + 1], e1z = P[i1 * 3 + 2] - P[i0 * 3 + 2];
        const e2x = P[i2 * 3] - P[i0 * 3], e2y = P[i2 * 3 + 1] - P[i0 * 3 + 1], e2z = P[i2 * 3 + 2] - P[i0 * 3 + 2];
        const wa = Math.hypot(e1y * e2z - e1z * e2y, e1z * e2x - e1x * e2z, e1x * e2y - e1y * e2x);
        const du1 = U[i1 * 2] - U[i0 * 2], dv1 = U[i1 * 2 + 1] - U[i0 * 2 + 1], du2 = U[i2 * 2] - U[i0 * 2], dv2 = U[i2 * 2 + 1] - U[i0 * 2 + 1];
        const ua = Math.abs(du1 * dv2 - du2 * dv1);
        texPerM = wa > 0 ? Math.sqrt(ua / wa) * size : 0;
        if (view) {
          // dP/du and dP/dv over the triangle (world metres per uv unit).
          const det = du1 * dv2 - du2 * dv1, k = Math.abs(det) > 1e-12 ? 1 / det : 0;
          pu[0] = (e1x * dv2 - e2x * dv1) * k; pu[1] = (e1y * dv2 - e2y * dv1) * k; pu[2] = (e1z * dv2 - e2z * dv1) * k;
          pv[0] = (e2x * du1 - e1x * du2) * k; pv[1] = (e2y * du1 - e1y * du2) * k; pv[2] = (e2z * du1 - e1z * du2) * k;
        }
      }
      // Footprint: minor axis = metres per pixel at this distance; major stretched by the obliquity.
      const minor = s.dist / look.focal, major = minor / Math.max(0.02, s.cosView);
      const rhoMajor = texPerM * major, rhoAniso = texPerM * Math.max(minor, major / aniso);
      const lod = rhoAniso > 0 ? Math.log2(rhoAniso) : 0;
      sampleAtlas(atlas, layer, u, v, lod, c, m);
      if (texPerM > 0) {
        const far = smoothstep(look.cellTier[0], look.cellTier[1], rhoMajor);
        if (far > 0) {
          const o = layer * 5;
          for (let k = 0; k < 3; k++) c[k] += (mean[o + k] - c[k]) * far;
          m[0] += (mean[o + 3] - m[0]) * far; m[1] += (mean[o + 4] - m[1]) * far;
        }
      }
      const T = a.tints, A = a.accents;
      // A name on glass (signFlush.ts GLASS_CUT_HEX): its plate is cut away.
      if (T[i0 * 4] > 252 && T[i0 * 4 + 1] < 3 && T[i0 * 4 + 2] > 252) { if (m[0] > 0.5) return false; m[0] = 0; }
      const wg = 1 + (look.wallGain - 1) * m[0];
      let luma = 0;
      for (let k = 0; k < 3; k++) {
        const tint = (T[i0 * 4 + k] * b0 + T[i1 * 4 + k] * b1 + T[i2 * 4 + k] * b2) / 255;
        const acc = (A[i0 * as + k] * b0 + A[i1 * as + k] * b1 + A[i2 * as + k] * b2) / 255;
        c[k] *= (1 + (tint - 1) * m[0]) * (1 + (acc - 1) * m[1]) * wg;
      }
      luma = c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114;
      if (view && m[0] < 0.3 && c[1] >= c[0] - 0.02 && c[1] <= c[2] + 0.02 && c[2] >= c[0] - 0.01 && c[2] - c[0] < 0.14 && luma > 0.12 && luma < 0.68) {
        const fu = fract(u) - 0.5, fv = fract(v) - 0.5, mu = Math.hypot(pu[0], pu[1], pu[2]);
        const cx = s.px - fu * pu[0] - fv * pv[0], cy = s.py - fu * pu[1] - fv * pv[1], cz = s.pz - fu * pu[2] - fv * pv[2];
        at.qx = 2 * fu; at.qy = 2 * fv; at.xm = fu * mu; at.mpp = s.dist / look.focal / Math.max(0.05, s.cosView);
        at.px = 0.6 * mu / Math.max(at.mpp, 1e-6); at.ground = cz < 3.6 ? 1 : 0; at.wm = 0.6 * mu;
        const ex = eye[0] - s.px, ey = eye[1] - s.py, ez = eye[2] - s.pz, el = Math.hypot(ex, ey, ez) || 1;
        rn[0] = s.nx; rn[1] = s.ny; rn[2] = s.nz; rv[0] = ex / el; rv[1] = ey / el; rv[2] = ez / el;
        const id = glassHash(Math.floor(cx / 0.7), Math.floor(cy / 0.7), Math.floor(cz / 0.7));
        // Coherent glass: the front's house, the world point of uv (0, 0) in plan on the GLSL's grid (cityLook.ts).
        if (coherent) glassViewCoherentInto(rn, rv, id, glassHash(Math.floor((s.px - u * pu[0] - v * pv[0]) / GLASS_HOUSE_GRID_M), Math.floor((s.py - u * pu[1] - v * pv[1]) / GLASS_HOUSE_GRID_M), 7), radd, at);
        else glassViewInto(rn, rv, id, radd, at);
        for (let k = 0; k < 3; k++) out[k] = linearToSrgb(radd[k]);
        if (look.fog) look.fog(s.dist, out);
        out[3] = 1;
        return true;
      }
      const glaze = (1 - smoothstep(0.06, 0.2, luma)) * (1 - m[0]);
      const lit = look.shadow && sunFacing(light, s.nx, s.ny, s.nz) > 0 ? look.shadow(s.px, s.py, s.pz, s.nx, s.ny, s.nz) : 1;
      lambert(light, s.nx, s.ny, s.nz, lit, irr);
      let cs = 1;
      const rt0 = roofDepth ? slopeT(i0) : null, rt1 = rt0 !== null ? slopeT(i1) : null, rt2 = rt1 !== null ? slopeT(i2) : null;
      if (contact && rt2 === null) {
        const P = positions, z = P[i0 * 3 + 2] * b0 + P[i1 * 3 + 2] * b1 + P[i2 * 3 + 2] * b2;
        const top = decodeContact(A[i2 * 4 + 3], T[i2 * 4 + 3]), ao = (decodeContact(A[i0 * 4 + 3]).ao * b0 + decodeContact(A[i1 * 4 + 3]).ao * b1 + top.ao * b2);
        cs = contactShadeAt(z, top.mode, P[i2 * 3 + 2] + top.above, top.foot === null ? null : P[i2 * 3 + 2] - top.foot, ao, csK);
      }
      if (rt0 !== null && rt1 !== null && rt2 !== null) {
        // The surface gradient of t over the triangle: 1 / the slope's length (the GLSL's derivative form, exact here).
        const P = positions;
        const e1 = [P[i1 * 3] - P[i0 * 3], P[i1 * 3 + 1] - P[i0 * 3 + 1], P[i1 * 3 + 2] - P[i0 * 3 + 2]], e2 = [P[i2 * 3] - P[i0 * 3], P[i2 * 3 + 1] - P[i0 * 3 + 1], P[i2 * 3 + 2] - P[i0 * 3 + 2]];
        const d1 = rt1 - rt0, d2 = rt2 - rt0;
        const a11 = e1[0] * e1[0] + e1[1] * e1[1] + e1[2] * e1[2], a12 = e1[0] * e2[0] + e1[1] * e2[1] + e1[2] * e2[2], a22 = e2[0] * e2[0] + e2[1] * e2[1] + e2[2] * e2[2];
        const det = a11 * a22 - a12 * a12;
        if (det > 1e-12) {
          const x = (d1 * a22 - d2 * a12) / det, y = (d2 * a11 - d1 * a12) / det;
          const g = Math.hypot(x * e1[0] + y * e2[0], x * e1[1] + y * e2[1], x * e1[2] + y * e2[2]);
          if (g > 1e-4) cs *= pow22(roofDepthAt(rt0 * b0 + rt1 * b1 + rt2 * b2, 1 / g, s.dist, s.dist / look.focal / Math.max(0.05, s.cosView)));
        }
      }
      for (let k = 0; k < 3; k++) out[k] = linearToSrgb((pow22(c[k]) * irr[k] + SKY_TINT[k] * glaze) * cs);
      if (look.fog) look.fog(s.dist, out);
      out[3] = 1;
      return true;
    },
  };
}

