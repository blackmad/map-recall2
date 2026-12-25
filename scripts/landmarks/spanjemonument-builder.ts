import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {onFoot} from './memorial-frame';
import {body, type Joints, type Point} from '../../src/canalRecall/sculptures/bodyForm';
import {figureSkin} from './figure-skin';
import {letterBoxes} from './figure-kit';

/**
 * Spanjemonument (Amsterdam-Noord; Eddy Roos, for the Dutch volunteers of the Spanish Civil War): a steel stem that stands thick on a
 * granite disc, sways out and back like a reed, and carries two bronze bodies flying out of one embrace, heads together, legs away from
 * each other. Read off five panoramas of 10 July 2019 (TMX7316010203-001303_pano_0002_000529 to _000534, 5 to 12 m away): foot, bend,
 * top and both pairs of feet were sighted from two to five of them at once and agree to 0.1 to 0.4 m. In metres east, up and south.
 * The low brick wall stands north-east of it (its near end sighted from _000529 and _000530); how far it runs into the hedge is a guess,
 * and the wording of its plate is from the Commons photograph.
 */
const v3 = (p: Point) => new T.Vector3(p[0], p[1], p[2]);

/** A body stretched out from its feet to its head, face down, the arms reaching past the head to `hands`. */
function flying(feet: Point, head: Point, hands: readonly [Point, Point], h: number): Joints {
  const f = v3(head).sub(v3(feet)).normalize(), side = new T.Vector3(f.z, 0, -f.x).normalize(), up = new T.Vector3().crossVectors(side, f).normalize(), o = v3(feet);
  if (up.y < 0) up.negate();
  const at = (along: number, across = 0, above = 0): Point => { const p = o.clone().addScaledVector(f, along * h).addScaledVector(side, across * h).addScaledVector(up, above * h); return [p.x, p.y, p.z]; };
  const elbow = (i: 0 | 1): Point => { const m = v3(at(0.84, i ? 0.13 : -0.13, 0.05)).lerp(v3(hands[i]), 0.5); return [m.x, m.y + 0.06, m.z]; };
  return {
    head: at(0.99, 0, 0.06), neck: at(0.88, 0, 0.03), chest: at(0.76, 0, 0.03), waist: at(0.62), pelvis: at(0.5, 0, 0.02), shoulders: [at(0.83, -0.11, 0.03), at(0.83, 0.11, 0.03)],
    elbows: [elbow(0), elbow(1)], hands, knees: [at(0.27, -0.07, 0.01), at(0.25, 0.09, -0.06)], ankles: [at(0.05, -0.05, 0.04), at(0.03, 0.12, 0.02)], toes: [at(-0.05, -0.05, 0.03), at(-0.07, 0.13, 0.01)],
  };
}

const FOOT = 0.32;

export function buildSpanjemonument(_w: number, _d: number, tools: BuildingTools) {
  const b = onFoot(tools, FOOT);
  // ---- the round of red brick in the square, and the granite disc the stem stands on
  const FX = 0.45, FZ = -0.07;
  tools.add(new T.CylinderGeometry(3, 3, FOOT + 0.03, 40), 'greyBrick', FX, (FOOT + 0.03) / 2, FZ);
  b.add(new T.CylinderGeometry(0.95, 0.98, 0.16, 32), 'stone', FX, 0.08, FZ);
  // ---- the stem, from 0.52 m thick at the foot to 0.13 m under the bodies
  const line = new T.CatmullRomCurve3(([[FX, 0.12, FZ], [0.47, 0.9, -0.12], [0.5, 1.75, -0.22], [0.57, 2.5, -0.42], [0.6, 3.05, -0.52], [0.52, 3.5, -0.32], [0.37, 3.85, 0.1], [0.29, 4.2, 0.36], [0.3, 4.66, 0.14]] as Point[]).map(v3));
  const N = 34, S = 14, frames = line.computeFrenetFrames(N, false), pos: number[] = [], index: number[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, p = line.getPointAt(t), r = 0.065 + 0.195 * Math.pow(1 - t, 1.7);
    for (let k = 0; k < S; k++) { const a = k / S * Math.PI * 2, q = p.clone().addScaledVector(frames.normals[i], Math.cos(a) * r).addScaledVector(frames.binormals[i], Math.sin(a) * r); pos.push(q.x, q.y, q.z); }
  }
  for (let i = 0; i < N; i++) for (let k = 0; k < S; k++) { const a = i * S + k, c = i * S + (k + 1) % S; index.push(a, c, a + S, c, c + S, a + S); }
  for (let k = 1; k + 1 < S; k++) index.push(0, k + 1, k, N * S, N * S + k, N * S + k + 1);
  const stem = new T.BufferGeometry(); stem.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); stem.setIndex(index); stem.computeVertexNormals();
  b.add(stem, 'frame');
  // ---- the two bodies: the one towards the south climbs, the one towards the north hangs level
  const south = flying([-0.45, 5.0, 1.62], [0.38, 4.62, -0.08], [[0.62, 4.6, -0.42], [0.36, 4.42, -0.5]], 1.72);
  const north = flying([1.06, 4.47, -1.56], [0.2, 4.52, 0.2], [[0.02, 4.72, 0.55], [0.36, 4.7, 0.5]], 1.72);
  b.add(figureSkin([...body(south, 1.72, 1.08), ...body(north, 1.72, 1.08)], 3000, {cell: 0.03, blend: 0.05}), 'bronze');
  // ---- the brick wall with its plate, looking south towards the disc; the square lies lower there
  const WX = 7.05, WZ = -6.4;
  tools.box(WX, 0, WZ, 2.6, 0.9, 0.42, 'brick'); tools.box(WX, 0.9, WZ, 2.72, 0.12, 0.54, 'stone'); tools.box(WX, 0.28, WZ + 0.23, 1.9, 0.5, 0.06, 'pink');
  for (const g of letterBoxes('1936-1939 NO PASARAN', 0.08, 1.6, 0.012)) tools.add(g, 'white', WX, 0.62, WZ + 0.266);
}
