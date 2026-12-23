import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {memorialFrame, onFoot} from './memorial-frame';

/**
 * Monument Walraven van Hall, Frederiksplein (Fernando Sánchez Castillo, 2010), for the banker of the resistance who was shot in 1945: the
 * bronze cast of a felled tree, lying across a round of red brick with a low wall of rough stone behind it.
 *
 * Every branch below was sighted from two or three panoramas at once (TMX7316010203-001176_pano_0000_001373 to 001375, May 2019, and
 * TMX7316010203-000234_pano_0002_000006, March 2017; Gemeente Amsterdam, CC BY 4.0); the sightings agree to 0.02 to 0.15 m, and to
 * 0.3 m far from the cameras. The plaque and its wording come from photographs by Ceescamel (Wikimedia Commons, CC BY-SA 4.0); which way
 * its text reads is a guess. Coordinates: x east, z south, in metres from the middle of the brick round.
 */
const CX = 2.19, CZ = -0.06; // the middle of the round as sighted; the points of the tree are written as they were sighted
type Knot = readonly [x: number, z: number, y: number, r: number];

/** The tree: each line runs from the thick end to the tip. */
const TREE: Knot[][] = [
  // the trunk, from the torn end by the wall to where it splits towards the north-east
  [[-1.85, 5.1, 0.42, 0.3], [-1.3, 4.15, 0.52, 0.38], [-0.75, 3.3, 0.46, 0.34], [0.12, 1.72, 0.33, 0.27], [1.05, 0.0, 0.36, 0.2], [1.67, -1.35, 0.35, 0.15], [2.21, -2.45, 0.27, 0.11], [2.5, -3.6, 0.22, 0.09], [2.38, -4.4, 0.25, 0.075], [2.36, -4.85, 0.09, 0.06], [2.3, -5.38, 0.035, 0.03]],
  // the great limb that arches over the trunk and comes down north
  [[-1.5, 4.4, 0.62, 0.28], [-1.22, 3.75, 0.76, 0.22], [-0.54, 2.31, 0.83, 0.17], [-0.13, 0.28, 0.93, 0.15], [0.38, -0.95, 0.75, 0.13], [0.42, -1.83, 0.6, 0.12], [0.3, -2.28, 0.33, 0.11], [-0.28, -2.7, 0.12, 0.1], [-0.57, -3.65, 0.09, 0.085], [-0.68, -4.25, 0.12, 0.075], [-0.93, -4.96, 0.04, 0.05]],
  // the branch it drops in the middle
  [[-0.14, 0.35, 0.9, 0.1], [-0.3, 0.05, 0.72, 0.085], [-0.37, -0.14, 0.5, 0.08], [-0.36, -0.75, 0.24, 0.065], [-0.4, -1.24, 0.06, 0.05]],
  // the long one that leaves the torn end and crawls along the bricks
  [[-1.55, 4.2, 0.72, 0.17], [-1.62, 3.6, 0.7, 0.13], [-1.38, 3.1, 0.36, 0.11], [-0.98, 2.45, 0.14, 0.09], [-0.5, 1.6, 0.13, 0.075], [-0.3, 0.7, 0.08, 0.07], [-0.36, -0.3, 0.1, 0.06], [-0.3, -1.3, 0.07, 0.05], [-0.36, -2.15, 0.09, 0.045], [-0.43, -2.7, 0.04, 0.03]],
  // two props on the west side of the torn end
  [[-1.55, 4.0, 0.72, 0.14], [-1.85, 3.1, 0.68, 0.11], [-2.15, 2.29, 0.5, 0.09], [-2.5, 1.75, 0.22, 0.08], [-2.72, 1.4, 0.07, 0.065]],
  [[-2.12, 2.36, 0.5, 0.085], [-2.32, 2.2, 0.24, 0.07], [-2.45, 2.09, 0.05, 0.055]],
  [[-1.35, 3.7, 0.55, 0.11], [-1.6, 3.2, 0.3, 0.085], [-1.72, 2.95, 0.05, 0.06]],
  // a thinner side branch of the great limb, looping back to the ground
  [[0.31, -2.2, 0.36, 0.07], [0.47, -2.6, 0.24, 0.055], [0.42, -3.15, 0.14, 0.05], [0.3, -3.65, 0.05, 0.035]],
  [[0.4, -3.05, 0.13, 0.045], [0.12, -3.6, 0.1, 0.04], [-0.5, -3.75, 0.11, 0.035]],
  [[0.25, -1.4, 0.62, 0.06], [0.05, -1.75, 0.35, 0.05], [-0.2, -2.1, 0.12, 0.04], [-0.39, -2.32, 0.04, 0.03]],
  // the branches that lie towards the east and the north-east
  [[1.45, -0.95, 0.38, 0.14], [2.4, -1.65, 0.42, 0.11], [3.3, -2.2, 0.3, 0.1], [4.1, -2.85, 0.26, 0.085], [4.9, -3.2, 0.14, 0.07], [5.6, -3.65, 0.04, 0.04]],
  [[4.55, -3.08, 0.2, 0.05], [4.6, -3.4, 0.24, 0.035], [4.72, -3.6, 0.32, 0.02]],
  [[0.75, 0.55, 0.46, 0.13], [1.8, -0.35, 0.52, 0.1], [2.8, -1.15, 0.34, 0.08], [3.4, -1.5, 0.2, 0.06], [3.9, -2.0, 0.03, 0.035]],
  [[1.75, -0.32, 0.5, 0.07], [2.2, -0.35, 0.66, 0.06], [2.8, -0.75, 0.46, 0.05], [3.25, -1.24, 0.03, 0.03]],
  [[0.3, 1.45, 0.44, 0.13], [1.3, 1.05, 0.62, 0.1], [2.2, 1.15, 0.5, 0.08], [2.8, 1.4, 0.24, 0.06], [3.25, 1.65, 0.03, 0.035]],
  [[2.1, 1.14, 0.5, 0.06], [2.6, 0.75, 0.4, 0.045], [3.0, 0.45, 0.2, 0.035], [3.2, 0.2, 0.03, 0.025]],
  [[1.5, -0.95, 0.4, 0.08], [1.62, -1.5, 0.3, 0.06], [1.64, -1.92, 0.04, 0.045]],
  [[2.35, -4.55, 0.2, 0.035], [2.55, -4.75, 0.16, 0.025], [2.75, -4.85, 0.18, 0.015]],
  // the torn end: splinters reaching for the bricks
  [[-1.8, 5.0, 0.5, 0.14], [-2.0, 5.3, 0.3, 0.09], [-2.1, 5.45, 0.04, 0.04]],
  [[-1.65, 5.1, 0.45, 0.14], [-1.75, 5.42, 0.26, 0.08], [-1.8, 5.55, 0.03, 0.035]],
  [[-1.95, 4.9, 0.55, 0.13], [-2.25, 5.12, 0.44, 0.08], [-2.4, 5.2, 0.2, 0.03]],
  [[-1.6, 4.9, 0.62, 0.15], [-1.75, 5.25, 0.72, 0.09], [-1.85, 5.45, 0.66, 0.03]],
];

/** A crooked branch: a tube round a curve through the knots, with knobbly bark and a closed end. */
function branch(knots: Knot[], seed: number): T.BufferGeometry {
  const curve = new T.CatmullRomCurve3(knots.map(([x, z, y]) => new T.Vector3(x, y, z)), false, 'centripetal'), thick = knots[0][3] > 0.2;
  const n = (knots.length - 1) * (thick ? 5 : 3), s = thick ? 12 : knots[0][3] > 0.09 ? 8 : 6, frames = curve.computeFrenetFrames(n, false), pos: number[] = [], index: number[] = [];
  const at = (t: number): number => { const u = t * (knots.length - 1), i = Math.min(knots.length - 2, Math.floor(u)); return knots[i][3] + (knots[i + 1][3] - knots[i][3]) * (u - i); };
  for (let i = 0; i <= n; i++) {
    const p = curve.getPoint(i / n), r = at(i / n);
    for (let k = 0; k < s; k++) {
      const a = k / s * Math.PI * 2, bark = r * (1 + 0.1 * Math.sin(a * 3 + seed + i * 0.35) + 0.07 * Math.sin(a * 5 - i * 0.8 + seed * 2));
      const q = p.clone().addScaledVector(frames.normals[i], Math.cos(a) * bark).addScaledVector(frames.binormals[i], Math.sin(a) * bark);
      pos.push(q.x, Math.max(0.035, q.y), q.z);
    }
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < s; k++) { const a = i * s + k, c = i * s + (k + 1) % s; index.push(a, c, a + s, c, c + s, a + s); }
  for (let k = 1; k + 1 < s; k++) index.push(0, k + 1, k, n * s, n * s + k, n * s + k + 1);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals();
  return g;
}

/** The same number for the same stone every time, 0 to 1. */
const chance = (a: number, c: number): number => { const v = Math.sin(a * 127.1 + c * 311.7) * 43758.5453; return v - Math.floor(v); };

const FOOT = 0.34;

export function buildWalravenVanHall(_w: number, _d: number, tools: BuildingTools) {
  const b = onFoot(tools, FOOT);
  // ---- the round of brick inside its ring of kerbstones
  tools.add(new T.CylinderGeometry(6.66, 6.66, FOOT + 0.03, 56), 'brick', 0, (FOOT + 0.03) / 2, 0);
  const KERBS = 44;
  for (let k = 0; k < KERBS; k++) {
    const a = k / KERBS * Math.PI * 2, e = (k + 1) / KERBS * Math.PI * 2 - 0.003, sh = new T.Shape();
    sh.moveTo(Math.cos(a) * 6.67, Math.sin(a) * 6.67); for (const [t, r] of [[a, 7.04], [(a + e) / 2, 7.05], [e, 7.04], [e, 6.67], [(a + e) / 2, 6.68]]) sh.lineTo(Math.cos(t) * r, Math.sin(t) * r);
    tools.add(new T.ExtrudeGeometry(sh, {depth: FOOT + 0.09, bevelEnabled: false}).rotateX(-Math.PI / 2), 'stone', 0, 0, 0);
  }
  // ---- the wall of rough stone round the south side, 0.88 m high: four courses of stones of every size
  const R = 7.55, FROM = -15 * Math.PI / 180, TO = 162 * Math.PI / 180, COURSES = [0.24, 0.23, 0.2, 0.19];
  { let y = 0;
    COURSES.forEach((h, c) => {
      let a = FROM, k = 0;
      while (a < TO - 0.005) {
        const w = Math.min(TO - a, (0.24 + 0.3 * chance(k, c)) / R), mid = a + w / 2, deep = 0.4 + 0.12 * chance(k + 9, c), top = c + 1 < COURSES.length ? h - 0.012 : h - 0.05 * chance(k + 3, c);
        tools.box(Math.cos(mid) * R, c ? y + FOOT : 0, Math.sin(mid) * R, deep, c ? top : top + FOOT, w * R - 0.018, 'concrete', -mid);
        a += w; k++;
      }
      y += h;
    });
    // the mortar behind the joints
    const N = 40, A0 = FROM + 0.02, A1 = TO - 0.02; for (let i = 0; i < N; i++) { const mid = A0 + (A1 - A0) * (i + 0.5) / N; b.box(Math.cos(mid) * R, 0, Math.sin(mid) * R, 0.34, 0.7, (A1 - A0) * R / N * 0.985, 'greyBrick', -mid); }
  }
  // ---- the tree
  TREE.forEach((knots, i) => { const g = branch(knots, i * 1.7); g.translate(-CX, 0, -CZ); b.add(g, 'bronze', 0, 0, 0); });
  // ---- the grey slabs with the plaque
  const {box, lettering} = memorialFrame(b, 0), PX = -1.91 - CX, PZ = -1.7 - CZ;
  for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) b.box(PX + (i - 2.5) * 0.345, 0.02, PZ + (j - 2) * 0.345, 0.335, 0.045, 0.335, 'stone');
  box(-PX, 0.065, -PZ, 1.5, 0.05, 0.75, 'bronze');
  lettering('WALRAVEN VAN HALL', 0.12, 1.36, -PX, 0.115, -PZ - 0.2, 'up', 'gold', 0.012);
  lettering('BANKIER VAN HET VERZET', 0.07, 1.2, -PX, 0.115, -PZ, 'up', 'gold', 0.012);
  lettering('1906 - 1945', 0.1, 0.8, -PX, 0.115, -PZ + 0.22, 'up', 'gold', 0.012);
}
