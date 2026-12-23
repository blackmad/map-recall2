import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {onFoot} from './memorial-frame';
import {body, type Joints, type Point, type Rod} from '../../src/canalRecall/sculptures/bodyForm';
import {seeded} from '../../src/canalRecall/landmarks/rasterFront';
import {figureSkin} from './figure-skin';

/**
 * Nationaal monument Slavernijverleden (Oosterpark; Erwin de Vries, 2002): on one long low plinth a file of chained people drags itself
 * west, a figure of stacked plates with a great wing-like arm steps out of the past, and in front of all a giant body flings itself back
 * with both arms to the sky.
 * Read off six panoramas (recording_2025-06-20_10-43-25_02374, _02376 and _02377; TMX7316010203-002468_pano_0001_000866 and _000868,
 * 23 March 2022; TMX7316010203-002138_pano_0000_001746, 12 May 2021). Plinth corners, the giant's foot, bend, crown and hand, the feet,
 * top and wing of the second figure and the first and last of the file were each sighted from two to six of them; they agree to 0.1 to
 * 0.6 m. The places of the people in the middle of the file are read by eye.
 * `s` runs along the plinth from its west end, `d` back from its south side, `y` up from the ground.
 */
const LENGTH = 10.4, DEPTH = 2.15, TOP = 0.48, HEADING = 0.27;
/** Middle of the plinth on the model's origin; the plinth points 15.4 degrees south of east. */
function place(s: number, y: number, d: number): Point {
  const a = s - LENGTH / 2, c = d - DEPTH / 2;
  return [a * Math.cos(HEADING) + c * Math.sin(HEADING), y, a * Math.sin(HEADING) - c * Math.cos(HEADING)];
}
type Joint = [s: number, y: number, d: number, r: number];
const chain = (line: Joint[], squash?: Point): Rod[] => line.slice(1).map((q, i) => { const p = line[i]; return {a: place(p[0], p[1], p[2]), b: place(q[0], q[1], q[2]), ra: p[3], rb: q[3], squash}; });

const FOOT = 0.32;

export function buildSlavernijmonument(_w: number, _d: number, tools: BuildingTools) {
  const b = onFoot(tools, FOOT);
  const random = seeded(2002);
  tools.add(new T.CylinderGeometry(6.3, 6.3, FOOT + 0.03, 40), 'concrete', 0, (FOOT + 0.03) / 2, 0);
  b.box(0, 0, 0, LENGTH, TOP, DEPTH, 'greyBrick', -HEADING);
  /** A plate of torn bronze, turned a little out of true. */
  const plate = (s: number, y: number, d: number, w: number, h: number, depth: number, yaw = 0, tilt = 0) => {
    const g = new T.BoxGeometry(w, h, depth).applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler((random() - 0.5) * 0.16, yaw + (random() - 0.5) * 0.3, tilt + (random() - 0.5) * 0.12)));
    const [x, , z] = place(s, y, d); b.add(g.rotateY(-HEADING), 'bronze', x, y, z);
  };
  /** Plates laid like bark along a limb. */
  const bark = (line: Joint[], count: number) => {
    for (let i = 0; i + 1 < line.length; i++) {
      const p = line[i], q = line[i + 1], A = new T.Vector3(...place(p[0], p[1], p[2])), B = new T.Vector3(...place(q[0], q[1], q[2])), dir = B.clone().sub(A), len = dir.length(), turn = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
      for (let k = 0; k < count; k++) {
        const t = (k + 0.5) / count, r = p[3] + (q[3] - p[3]) * t, a = random() * Math.PI * 2, g = new T.BoxGeometry(0.1 + r * 0.7, len / count * 0.8, 0.09).translate(0, 0, r - 0.015).rotateY(a).applyQuaternion(turn), m = A.clone().lerp(B, t);
        b.add(g, 'bronze', m.x, m.y, m.z);
      }
    }
  };

  // ---- the giant: one leg, a body thrown back in a bow, two arms
  const giant: Joint[] = [[2.25, 0.42, 0.8, 0.13], [1.7, 1.05, 0.85, 0.24], [0.9, 1.85, 0.95, 0.37], [0.05, 2.6, 1.05, 0.44], [-0.5, 3.15, 1.15, 0.45], [-0.62, 3.7, 1.25, 0.4], [-0.3, 4.2, 1.38, 0.37], [0.3, 4.58, 1.5, 0.34]];
  const far: Joint[] = [[0.3, 4.58, 1.5, 0.3], [1.1, 4.8, 1.95, 0.22], [2.28, 5.17, 2.66, 0.09]], near: Joint[] = [[0.2, 4.55, 1.4, 0.28], [0.62, 4.95, 1.2, 0.2], [0.98, 5.3, 1.05, 0.1]];
  b.add(figureSkin([...chain(giant), ...chain(far), ...chain(near), {a: place(-0.05, 4.85, 1.45), ra: 0.2}, ...chain([[2.25, 0.5, 0.8, 0.12], [2.55, 0.5, 0.8, 0.08]])], 2600, {cell: 0.05, blend: 0.14}), 'bronze');
  bark(giant, 5); bark(far, 5); bark(near, 4);

  // ---- the second figure: pillars and plates, a profile cut out of the sky, one wing back and one thin arm forward
  for (const [s, d, w, h0, h1] of [[4.62, 0.62, 0.42, TOP, 2.25], [4.98, 0.72, 0.34, TOP, 2.2], [5.45, 1.62, 0.44, TOP, 2.15]]) {
    const n = Math.round((h1 - h0) / 0.17);
    for (let k = 0; k < n; k++) plate(s + (random() - 0.5) * 0.05, h0 + (k + 0.5) * (h1 - h0) / n, d, w * (0.88 + random() * 0.22), (h1 - h0) / n + 0.02, w * (0.9 + random() * 0.2));
  }
  for (let k = 0; k < 7; k++) plate(4.72 + (random() - 0.5) * 0.12, 2.15 + k * 0.085, 0.85, 0.85 - k * 0.04, 0.1, 0.75 - k * 0.04, random() * 0.6);
  for (let k = 0; k < 3; k++) plate(5.35 + (random() - 0.5) * 0.1, 2.1 + k * 0.11, 1.45, 0.62, 0.12, 0.6, 0.4);
  // the head and the streaming plates: lengths read off the picture of May 2021, each longer or shorter than the one below
  const reach = [0.5, 0.52, 0.62, 0.95, 0.55, 0.6, 1.0, 0.8, 0.62, 0.7, 1.35, 0.72, 0.6];
  reach.forEach((w, k) => plate(4.42 + w / 2 - 0.04 * (k % 3), 2.76 + k * 0.105, 0.72, w, 0.085, 0.42 - 0.01 * k, 0));
  plate(4.95, 4.22, 0.72, 0.95, 0.13, 0.3, 0, 0.38);
  const wing: Joint[] = [[4.95, 2.3, 1.0, 0.26], [5.05, 2.75, 1.7, 0.27], [5.12, 3.25, 2.4, 0.23], [5.18, 3.84, 3.04, 0.12]], arm: Joint[] = [[4.5, 2.1, 0.95, 0.09], [3.95, 2.3, 1.25, 0.08], [3.4, 2.54, 1.58, 0.05]], shin: Joint[] = [[4.98, 1.3, 1.0, 0.09], [5.22, 0.55, 0.9, 0.07]];
  b.add(figureSkin([...chain(wing), ...chain(arm), ...chain(shin)], 700, {cell: 0.05, blend: 0.06}), 'bronze');
  bark(wing, 6);

  // ---- the file: nine thin people roped together, leaning west into the pull; the last one stands
  const file: [s: number, d: number, height: number, lean: number][] = [[7.05, 0.1, 1.8, 0.5], [7.6, 1.25, 1.78, 0.55], [7.72, 0.6, 1.8, 0.6], [8.12, 0.25, 1.72, 0.55], [8.4, 1.4, 1.75, 0.5], [8.62, 0.8, 1.7, 0.5], [8.92, 0.4, 1.78, 0.5], [9.2, 1.3, 1.8, 0.35], [9.72, 0.62, 1.45, 0.05]];
  const hands: Point[] = [], waists: Point[] = [];
  file.forEach(([s, d, h, lean], k) => {
    const stride = lean > 0.2 ? 0.2 + (k % 3) * 0.05 : 0.05, side = 0.1, at = (along: number, up: number, across: number) => place(s - along * h, TOP + up * h, d + across * h);
    const j: Joints = {
      head: at(0.94 * lean * 0.5 + 0.03, 0.93, 0), neck: at(0.85 * lean * 0.5, 0.85, 0), chest: at(0.72 * lean * 0.5, 0.74, 0), waist: at(0.6 * lean * 0.45, 0.61, 0), pelvis: at(0.5 * lean * 0.4, 0.51, 0),
      shoulders: [at(0.8 * lean * 0.5, 0.8, -side), at(0.8 * lean * 0.5, 0.8, side)],
      elbows: k % 2 ? [at(0.62 * lean * 0.5 + 0.12, 0.7, -side - 0.02), at(0.62 * lean * 0.5 - 0.05, 0.62, side + 0.05)] : [at(0.62 * lean * 0.5 - 0.08, 0.63, -side - 0.04), at(0.62 * lean * 0.5 + 0.1, 0.68, side)],
      hands: k % 2 ? [at(0.3 * lean + 0.24, 0.74, -side), at(0.3 * lean + 0.05, 0.52, 0.05)] : [at(0.3 * lean - 0.12, 0.5, -side), at(0.3 * lean + 0.22, 0.66, side - 0.04)],
      knees: [at(0.12 * lean + stride * 0.45, 0.28, -0.05), at(-stride * 0.45, 0.27, 0.05)], ankles: [at(stride * 0.55, 0.04, -0.05), at(-stride * 1.1, 0.04, 0.05)], toes: [at(stride * 0.55 + 0.1, 0.02, -0.05), at(-stride * 1.1 + 0.09, 0.02, 0.05)],
    };
    b.add(figureSkin(body(j, h, 0.86), 620, {cell: 0.03, blend: 0.03}), 'bronze');
    hands.push(j.hands[k % 2 ? 0 : 1]); waists.push(j.waist);
  });
  for (let k = 1; k < file.length; k++) {
    const p = new T.Vector3(...hands[k]), q = new T.Vector3(...waists[k - 1]), v = q.clone().sub(p), g = new T.CylinderGeometry(0.022, 0.022, v.length(), 5).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.clone().normalize())), m = p.lerp(q, 0.5);
    b.add(g, 'bronze', m.x, m.y, m.z);
  }
}
