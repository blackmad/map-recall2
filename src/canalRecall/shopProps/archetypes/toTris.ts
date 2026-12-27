// Shop-interior record -> the game's flat triangles (lane shop-interiors-20261211). Low-poly on purpose: the game sees
// the room through glass from the street, so cylinders and cones keep at most 6 sides (5 under 12 cm radius, 4 under
// 6 cm, 3 under 3 cm, with no caps), spheres are a 6 x 2 band (4 x 2 when small), tori 6 x 4 (thin ones a flat ring),
// and faces turned away from the street, straight down, or facing up above eye height are dropped. Glass
// (opacity < 0.5) is skipped: the game draws no glass inside. Textured materials draw their average. Anything the
// gallery sinks below its floor (a tilted ladder's foot, a standing rug roll) is lifted to it.
//
// Frames: the record is the gallery's (x along, y up, z toward the street); PropTri is the kit's slot frame (x along,
// y out of the wall toward the street, z up from the floor): game (x, y, z) = (x, z, y - z0).

import { shade, type PropTri, type V3 } from '../kit.js';
import type { InteriorShop } from './ctx.js';
import type { GroupNode, Mat, MeshNode, SceneNode } from './ir.js';
import { buildInteriorRecord } from './recipes.js';
import { separateCoplanar } from '../coplanar.js';
import { roomCoplanarOn } from '../flags.js';

type M4 = number[]; // column-major 4x4, three.js layout

const IDENT: M4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function mul(a: M4, b: M4): M4 {
  const o = new Array<number>(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  }
  return o;
}
/** T * R(XYZ Euler) * S, as three.js composes an Object3D's matrix. */
function compose(n: SceneNode): M4 {
  const { x, y, z } = n.rotation;
  const a = Math.cos(x), b = Math.sin(x), c = Math.cos(y), d = Math.sin(y), e = Math.cos(z), f = Math.sin(z);
  const ae = a * e, af = a * f, be = b * e, bf = b * f;
  // three.js Matrix4.makeRotationFromEuler, order XYZ (row-major te[] written out below as columns).
  const r00 = c * e, r01 = -c * f, r02 = d;
  const r10 = af + be * d, r11 = ae - bf * d, r12 = -b * c;
  const r20 = bf - ae * d, r21 = be + af * d, r22 = a * c;
  const s = n.scale, p = n.position;
  return [r00 * s.x, r10 * s.x, r20 * s.x, 0, r01 * s.y, r11 * s.y, r21 * s.y, 0, r02 * s.z, r12 * s.z, r22 * s.z, 0, p.x, p.y, p.z, 1];
}
const apply = (m: M4, v: V3): V3 => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14]];

/** A local triangle and a point inside the solid behind it: its normal points away from `inside`. */
type LTri = { p: [V3, V3, V3]; inside: V3 };

const TAU = Math.PI * 2;

function boxTris(w: number, h: number, d: number): LTri[] {
  const x = w / 2, y = h / 2, z = d / 2, o: V3 = [0, 0, 0], out: LTri[] = [];
  const q = (a: V3, b: V3, c: V3, e: V3) => { out.push({ p: [a, b, c], inside: o }, { p: [a, c, e], inside: o }); };
  q([-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]);
  q([x, -y, -z], [-x, -y, -z], [-x, y, -z], [x, y, -z]);
  q([-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z]);
  q([-x, -y, -z], [x, -y, -z], [x, -y, z], [-x, -y, z]);
  q([x, -y, z], [x, -y, -z], [x, y, -z], [x, y, z]);
  q([-x, -y, -z], [-x, -y, z], [-x, y, z], [-x, y, -z]);
  return out;
}

/** three.js CylinderGeometry: along +y, centred, vertex angle t at (r sin t, ., r cos t). Caps are an (n - 2)-triangle
 *  fan from one rim vertex rather than three.js's n-triangle fan from the centre: the same disc, fewer triangles. */
function cylTris(rt: number, rb: number, h: number, seg: number): LTri[] {
  const r = Math.max(rt, rb), n = Math.min(seg, r < 0.03 ? 3 : r < 0.06 ? 4 : r < 0.12 ? 5 : 6), y = h / 2, out: LTri[] = [], mid: V3 = [0, 0, 0];
  const P = (rr: number, t: number, yy: number): V3 => [rr * Math.sin(t), yy, rr * Math.cos(t)];
  for (let i = 0; i < n; i++) {
    const t0 = (i / n) * TAU, t1 = ((i + 1) / n) * TAU;
    const a = P(rt, t0, y), b = P(rt, t1, y), c = P(rb, t1, -y), d = P(rb, t0, -y);
    if (rt > 1e-6) out.push({ p: [a, b, c], inside: mid });
    if (rb > 1e-6) out.push({ p: [a, c, d], inside: mid });
  }
  // A cap under 6 cm across (a bottle neck, a capsule) is a speck from the pavement.
  for (let i = 1; i < n - 1 && r >= 0.03; i++) {
    const t1 = (i / n) * TAU, t2 = ((i + 1) / n) * TAU;
    if (rt > 1e-6) out.push({ p: [P(rt, 0, y), P(rt, t1, y), P(rt, t2, y)], inside: mid });
    if (rb > 1e-6) out.push({ p: [P(rb, 0, -y), P(rb, t2, -y), P(rb, t1, -y)], inside: mid });
  }
  return out;
}

/** three.js SphereGeometry: (-r cos(phi) sin(theta), r cos(theta), r sin(phi) sin(theta)). */
function sphTris(r: number, p: number[]): LTri[] {
  const [, wSeg, hSeg, phiStart, phiLen, thetaStart, thetaLen] = p;
  const small = r < 0.03;
  const w = Math.max(3, Math.min(wSeg, Math.ceil((small ? 4 : 6) * phiLen / TAU)));
  const h = Math.max(1, Math.min(hSeg, Math.ceil(2 * thetaLen / Math.PI)));
  const V = (u: number, v: number): V3 => {
    const ph = phiStart + (u / w) * phiLen, th = thetaStart + (v / h) * thetaLen;
    return [-r * Math.cos(ph) * Math.sin(th), r * Math.cos(th), r * Math.sin(ph) * Math.sin(th)];
  };
  const out: LTri[] = [], o: V3 = [0, 0, 0];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const a = V(i, j), b = V(i + 1, j), c = V(i + 1, j + 1), d = V(i, j + 1);
    if (j > 0 || thetaStart > 1e-6) out.push({ p: [a, b, c], inside: o });
    if (j < h - 1 || thetaStart + thetaLen < Math.PI - 1e-6) out.push({ p: [a, c, d], inside: o });
  }
  return out;
}

/** three.js TorusGeometry: in the xy plane round z, tube angle v, ring angle u up to `arc`. A thin tube (under 1.5 cm,
 *  a lens rim, a bangle) is a flat annulus in its plane, emitted facing both ways so the street-facing side survives. */
/** A torus this big (m) is a wheel: drawn round. */
const WHEEL_R = 0.15;
function torusTris(R: number, tube: number, arc: number): LTri[] {
  const out: LTri[] = [];
  if (tube < 0.015) {
    const nu = Math.max(2, Math.ceil((R < 0.05 ? 5 : R >= WHEEL_R ? 12 : 6) * arc / TAU));
    const V = (u: number, rr: number): V3 => [rr * Math.cos(u), rr * Math.sin(u), 0];
    for (let i = 0; i < nu; i++) {
      const u0 = (i / nu) * arc, u1 = ((i + 1) / nu) * arc;
      const a = V(u0, R - tube), b = V(u1, R - tube), c = V(u1, R + tube), d = V(u0, R + tube);
      for (const side of [-1, 1]) {
        const inside: V3 = [0, 0, side * 0.01];
        out.push({ p: [a, b, c], inside }, { p: [a, c, d], inside });
      }
    }
    return out;
  }
  // A wheel-sized ring (a bike tyre, a car tyre on the wall) as a hexagon read as a nut, not a wheel (David 2026-12-18, note
  // 4656f826): 12 sides round, 3 round the tube, 72 triangles instead of 48.
  const big = R >= WHEEL_R, nu = Math.max(2, Math.ceil((big ? 12 : 6) * arc / TAU)), nv = big ? 3 : 4;
  const V = (u: number, v: number): V3 => [(R + tube * Math.cos(v)) * Math.cos(u), (R + tube * Math.cos(v)) * Math.sin(u), tube * Math.sin(v)];
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const u0 = (i / nu) * arc, u1 = ((i + 1) / nu) * arc, v0 = (j / nv) * TAU, v1 = ((j + 1) / nv) * TAU;
    // The midpoint of the centre-line chord: inside this facetted tube segment however thin the tube.
    const inside: V3 = [R * (Math.cos(u0) + Math.cos(u1)) / 2, R * (Math.sin(u0) + Math.sin(u1)) / 2, 0];
    const a = V(u0, v0), b = V(u1, v0), c = V(u1, v1), d = V(u0, v1);
    out.push({ p: [a, b, c], inside }, { p: [a, c, d], inside });
  }
  return out;
}

function localTris(n: MeshNode): LTri[] {
  const p = n.params;
  switch (n.kind) {
    case 'box': return boxTris(p[0], p[1], p[2]);
    case 'cyl': return cylTris(p[0], p[1], p[2], p[3]);
    case 'cone': return cylTris(0, p[0], p[1], p[2]);
    case 'sph': return sphTris(p[0], p);
    case 'torus': return torusTris(p[0], p[1], p[4]);
    // One-sided (three.js FrontSide): its front is +z, so the point "inside" sits just behind it.
    case 'plane': { const x = p[0] / 2, y = p[1] / 2, b: V3 = [0, 0, -0.01]; return [{ p: [[-x, -y, 0], [x, -y, 0], [x, y, 0]], inside: b }, { p: [[-x, -y, 0], [x, y, 0], [-x, y, 0]], inside: b }]; }
  }
}

const hexStr = (n: number): string => '#' + (n & 0xffffff).toString(16).padStart(6, '0');
/** A material's flat colour: its hex, times its texture's average when it has one. */
function flatHex(m: Mat): number {
  if (!m.tex) return m.hex;
  const t = m.tex.avg, h = m.hex;
  const ch = (s: number) => Math.round((((h >> s) & 255) * ((t >> s) & 255)) / 255) << s;
  return ch(16) | ch(8) | ch(0);
}

/** Faces whose normal points more than ~100 degrees away from the street (+y in the game), or straight down, are never
 *  seen from the pavement. */
const STREET_MIN = -0.17, DOWN_MAX = -0.9;
/** An upward face wholly above this height (m over the shop floor) is above a pedestrian's eye: never seen. */
const UP_MIN = 0.9, EYE_Z = 1.9;

export type TrisOpts = { /** keep every face (tests, debugging) */ all?: boolean };

/** The record's triangles in the game's slot frame, floor at z = 0 (`z0` is the record's floor height). */
export function recordToTris(root: GroupNode, z0: number, o: TrisOpts = {}): PropTri[] {
  const out: PropTri[] = [];
  const walk = (n: SceneNode, parent: M4): void => {
    const m = mul(parent, compose(n));
    if (n.kind === 'group') { for (const c of n.children) walk(c, m); return; }
    const mat = n.mat;
    if (mat.opacity !== undefined && mat.opacity < 0.5) return;
    const lit = mat.emissive !== undefined && mat.emissive !== 0 && (mat.ei ?? 1) >= 0.5;
    const base = hexStr(flatHex(mat));
    let up = '', side = '', plain = ''; // each made for the first face that takes it
    for (const t of localTris(n)) {
      // gallery (x, y, z) -> game (x, z, y - z0)
      const g = t.p.map((q) => { const w = apply(m, q); return [w[0], w[2], Math.max(0, w[1] - z0)] as V3; }) as [V3, V3, V3];
      const u: V3 = [g[1][0] - g[0][0], g[1][1] - g[0][1], g[1][2] - g[0][2]], v: V3 = [g[2][0] - g[0][0], g[2][1] - g[0][1], g[2][2] - g[0][2]];
      let nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0];
      const len = Math.hypot(nx, ny, nz);
      if (!(len > 1e-12)) continue;
      nx /= len; ny /= len; nz /= len;
      let p = g;
      const iw = apply(m, t.inside), ig: V3 = [iw[0], iw[2], iw[1] - z0];
      const cx = (g[0][0] + g[1][0] + g[2][0]) / 3 - ig[0], cy = (g[0][1] + g[1][1] + g[2][1]) / 3 - ig[1], cz = (g[0][2] + g[1][2] + g[2][2]) / 3 - ig[2];
      if (nx * cx + ny * cy + nz * cz < 0) { nx = -nx; ny = -ny; nz = -nz; p = [g[0], g[2], g[1]]; }
      if (!o.all && (ny < STREET_MIN || nz < DOWN_MAX || (nz > UP_MIN && Math.min(p[0][2], p[1][2], p[2][2]) > EYE_Z))) continue;
      const hex = lit ? base : nz > 0.5 ? up ||= shade(base, 1.06) : Math.abs(nx) > 0.6 ? side ||= shade(base, 0.88) : plain ||= shade(base, 1);
      const tri: PropTri = { p, n: [nx, ny, nz], hex };
      if (lit) tri.lit = true;
      out.push(tri);
    }
  };
  walk(root, IDENT);
  // Feedback 06bc9b79: coplanar faces of different colours z-fight as the rider passes (shopProps/coplanar.ts).
  return roomCoplanarOn() ? separateCoplanar(out) : out;
}

/** The interior of archetype `arch` as game triangles (see recipes.ts for the arguments). */
export function interiorTris(arch: string, hw: number, z0: number, z1: number, active: InteriorShop, v = 0, o: TrisOpts = {}): PropTri[] {
  return recordToTris(buildInteriorRecord(arch, hw, z0, z1, active, v), z0, o);
}
