import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './national-monument-footprints.json';
import {figureSkin} from './figure-skin';
import {body, type Joints, type Pair, type Point, type Rod} from '../../src/canalRecall/sculptures/bodyForm';

/**
 * National Monument on the Dam (J.J.P. Oud with John Raedecker and others, 1956). Rebuilt 22 Dec 2026 from the city's street
 * panoramas: recording_2025-07-03_03-29-47_02628 and _02630 (front), _02638 (south side), _02606 and _02607 (back).
 * Plan positions come from the mapped podium, urn wall and lions; heights and the joints of every figure are read off the photos.
 *
 * Model frame of this file: x to the right for someone facing the front, y up, z towards that person. The podium top is y = 1.08.
 */
type Colour = Parameters<BuildingTools['add']>[1];
const TOP = 1.08, STONE: Colour = 'white', PAVING: Colour = 'slate', KERB: Colour = 'greyBrick', RUNNER: Colour = 'concrete';
const [nx, nz] = source.frontUnit;
const TURN = new T.Matrix4().makeBasis(new T.Vector3(nz, 0, -nx), new T.Vector3(0, 1, 0), new T.Vector3(nx, 0, nz));

type Put = (g: T.BufferGeometry, colour?: Colour, at?: T.Matrix4) => void;

export function buildNationalMonument(_w: number, _d: number, b: BuildingTools) {
  const put: Put = (g, colour = STONE, at) => { if (at) g.applyMatrix4(at); b.add(g.applyMatrix4(TURN), colour, 0, 0, 0); };
  podium(b, put);
  urnWall(b, put);
  pylon(put);
  reliefs(put);
  sideFigures(put);
  motherAndChild(put);
  birds(put);
  for (const lion of source.lions) {
    const [x, z] = lion.localPosition;
    lionOnBlock(put, new T.Matrix4().makeTranslation(x * nz - z * nx, 0, x * nx + z * nz));
  }
}

const box = (x: number, y: number, z: number, w: number, h: number, d: number) => new T.BoxGeometry(w, h, d).translate(x, y + h / 2, z);

const skin = (rods: Rod[], triangles: number, cell: number, behind?: number, blend = 0.05) => figureSkin(rods, triangles, {cell, behind, blend});

/** Six low steps of clinkers behind stone kerbs, with a lighter path that widens towards the square. */
function podium(b: BuildingTools, put: Put) {
  const ring = source.podium.ring.slice(0, -1).filter((_, i) => i % 2 === 0), radius = ring.reduce((sum, p) => sum + Math.hypot(p[0], p[1]) / ring.length, 0);
  for (let i = 0; i < 6; i++) {
    const outer = radius - i * 1.5, y = (i + 1) * 0.18, at = (r: number) => ring.map(p => new T.Vector2(p[0] * r / radius, p[1] * r / radius));
    const kerb = new T.Shape(at(outer));
    kerb.holes.push(new T.Path(at(outer - 0.34)));
    b.add(new T.ExtrudeGeometry(kerb, {depth: 0.18, bevelEnabled: false}).rotateX(Math.PI / 2).translate(0, y, 0), KERB, 0, 0, 0);
    b.add(new T.ShapeGeometry(new T.Shape(at(outer - 0.34).map(p => new T.Vector2(p.x, -p.y)))).rotateX(-Math.PI / 2).translate(0, y - 0.01, 0), PAVING, 0, 0, 0);
    if (i === 5) continue;
    const half = (r: number) => 1.2 + r * 0.19, r0 = outer - 1.5, r1 = outer - 0.34, path = new T.Shape();
    path.moveTo(-half(r0), -r0 - 0.04); path.lineTo(-half(r1), -r1 + 0.3); path.lineTo(half(r1), -r1 + 0.3); path.lineTo(half(r0), -r0 - 0.04);
    put(new T.ShapeGeometry(path).rotateX(-Math.PI / 2).translate(0, y + 0.035, 0), RUNNER);
  }
  put(new T.CylinderGeometry(3.55, 3.6, 0.05, 32).translate(0, TOP + 0.025, 0));
}

/** The curved wall that holds the urns of earth: a stone bench foot, a plain wall, and fourteen coats of arms on the outside. */
function urnWall(b: BuildingTools, put: Put) {
  const ring = source.urnWall.ring.slice(0, -1);
  const solid = (points: number[][], y0: number, y1: number) =>
    b.add(new T.ExtrudeGeometry(new T.Shape(points.map(p => new T.Vector2(p[0], p[1]))), {depth: y1 - y0, bevelEnabled: false}).rotateX(Math.PI / 2).translate(0, y1, 0), STONE, 0, 0, 0);
  const foot = ring.map(([x, z], i) => {
    const outer = i >= 1 && i <= 19, k = outer ? 1.075 : 0.925, end = i <= 1 ? [-0.5, 0.03] : i === 19 || i === 20 ? [-0.35, -0.36] : [0, 0];
    return [x * k + end[0], z * k + end[1]];
  });
  solid(foot, TOP - 0.02, TOP + 0.6);
  solid(ring, TOP + 0.55, 4.66);
  const outer = ring.slice(1, 20), lengths = outer.slice(1).map((p, i) => Math.hypot(p[0] - outer[i][0], p[1] - outer[i][1]));
  const total = lengths.reduce((a, l) => a + l, 0);
  for (let i = 0; i < 14; i++) {
    let s = total / 2 + (i - 6.5) * 1.2, j = 0;
    while (s > lengths[j]) s -= lengths[j++];
    const [a, c] = [outer[j], outer[j + 1]], f = s / lengths[j], x = a[0] + (c[0] - a[0]) * f, z = a[1] + (c[1] - a[1]) * f;
    const at = new T.Matrix4().makeTranslation(x, 3.24, z).multiply(new T.Matrix4().makeRotationY(Math.atan2(x, z)));
    for (const g of coatOfArms(i)) b.add(g.applyMatrix4(at), STONE, 0, 0, 0);
  }
  put(box(2.6, 4.67, -6.9, 0.3, 0.02, 0.05), KERB);
}

/** A shield with a crown bar and one of four simple charges (lion, waves, cross bars, chevron). */
function coatOfArms(i: number): T.BufferGeometry[] {
  const s = new T.Shape();
  s.moveTo(-0.24, 0.3); s.lineTo(-0.27, -0.12); s.quadraticCurveTo(-0.2, -0.3, 0, -0.36); s.quadraticCurveTo(0.2, -0.3, 0.27, -0.12); s.lineTo(0.24, 0.3);
  const parts: T.BufferGeometry[] = [new T.ExtrudeGeometry(s, {depth: 0.2, bevelEnabled: false, curveSegments: 3}).translate(0, 0, -0.08)];
  const bar = (y: number, w: number, turn = 0, x = 0) => parts.push(new T.BoxGeometry(w, 0.07, 0.1).rotateZ(turn).translate(x, y, 0.14));
  bar(0.27, 0.5);
  if (i % 4 === 0) { bar(0.08, 0.36); bar(-0.05, 0.38); bar(-0.18, 0.28); }
  else if (i % 4 === 1) { bar(0, 0.34, 0.7); bar(0, 0.34, -0.7); }
  else if (i % 4 === 2) { bar(0.02, 0.26, 0.5, -0.09); bar(0.02, 0.26, -0.5, 0.09); }
  else { bar(0.1, 0.2, 0.3, -0.05); bar(-0.02, 0.3, -0.25); bar(-0.17, 0.18, 0.4, 0.04); }
  return parts;
}

const FACE = 1.9;

function pylon(put: Put) {
  put(new T.CylinderGeometry(1.92, 1.92, 2.95, 32, 1, true).translate(0, TOP + 1.475, 0));
  put(box(0, 3.95, (FACE - 1.88) / 2, 3.96, 3.41, FACE + 1.88));
  for (const side of [-1, 1]) {
    const s = new T.Shape();
    s.moveTo(side * 1.5, 3.68); s.lineTo(side * 2.55, 3.72); s.lineTo(side * 3.08, 3.86); s.lineTo(side * 3.08, 4.26); s.lineTo(side * 1.5, 4.26);
    put(new T.ExtrudeGeometry(s, {depth: 3.85, bevelEnabled: false}).translate(0, 0, -1.4));
  }
  // The cone narrows evenly to a rounded head.
  const outline = [[1.86, 7.36], [1.36, 14.6], [0.87, 21.9], [0.8, 22.35], [0.6, 22.75], [0.32, 22.95], [0, 23.02]];
  put(new T.LatheGeometry(outline.map(([r, y]) => new T.Vector2(r, y)), 32));
}

/** Points on the front as read off the enlarged photo (_02628): 210 pixels a metre, x from the pylon's axis, y from the ledge. */
const at = (px: number, py: number, z: number): Point => [(px - 706) / 210, 4.26 + (757 - py) / 210, z];
const pair = (a: Point, c: Point): Pair => [a, c];

function chain(from: Point, to: Point, sag = 0.06): Rod[] {
  const rods: Rod[] = [], n = 7;
  for (let i = 0; i < n; i++) {
    const p = (k: number): Point => [from[0] + (to[0] - from[0]) * k / n, from[1] + (to[1] - from[1]) * k / n - sag * Math.sin(Math.PI * k / n) + (k % 2 ? 0.03 : -0.03), from[2] + (to[2] - from[2]) * k / n];
    rods.push({a: p(i), b: p(i + 1), ra: 0.045});
  }
  return rods;
}

/** The front: a man with spread arms, chained figures bowing on both sides. */
function reliefs(put: Put) {
  const z = FACE + 0.1, near = FACE + 0.24, far = FACE + 0.03, behind = FACE - 0.03;
  const middle: Joints = {
    head: at(706, 200, near + 0.12), neck: at(702, 232, near), chest: at(700, 285, near), waist: at(705, 370, z + 0.05), pelvis: at(714, 425, z + 0.05),
    shoulders: pair(at(640, 228, z + 0.08), at(765, 226, z + 0.08)), elbows: pair(at(520, 203, z), at(880, 188, z)), hands: pair(at(398, 182, z), at(972, 156, z)),
    knees: pair(at(697, 530, near), at(728, 526, near)), ankles: pair(at(722, 660, z), at(738, 650, z)), toes: pair(at(716, 742, near), at(748, 712, near)),
  };
  const left: Joints = {
    head: at(578, 266, near), neck: at(548, 284, z + 0.05), chest: at(512, 325, z + 0.05), waist: at(500, 395, z), pelvis: at(510, 450, z),
    shoulders: pair(at(472, 296, z), at(562, 326, near)), elbows: pair(at(438, 322, z), at(582, 420, near)), hands: pair(at(345, 330, z), at(586, 500, near)),
    knees: pair(at(540, 548, z), at(566, 560, near)), ankles: pair(at(528, 672, z), at(548, 680, z)), toes: pair(at(512, 725, near), at(560, 738, near)),
  };
  const right: Joints = {
    head: at(868, 288, near + 0.05), neck: at(900, 292, z + 0.08), chest: at(945, 318, z + 0.06), waist: at(985, 375, z + 0.02), pelvis: at(996, 430, z),
    shoulders: pair(at(842, 300, near), at(930, 306, near)), elbows: pair(at(842, 385, near), at(932, 390, near)), hands: pair(at(838, 458, near), at(926, 458, near)),
    knees: pair(at(930, 556, z), at(960, 566, near)), ankles: pair(at(982, 684, z), at(1006, 676, z)), toes: pair(at(968, 742, near), at(1002, 738, near)),
  };
  const last: Joints = {
    head: at(1006, 262, far), neck: at(1012, 296, far), chest: at(1020, 340, far), waist: at(1000, 420, far), pelvis: at(960, 470, far),
    shoulders: pair(at(985, 318, far), at(1055, 318, far)), elbows: pair(at(980, 400, far), at(1082, 370, z)), hands: pair(at(960, 460, z), at(1066, 248, z)),
    knees: pair(at(852, 548, z), at(880, 560, near)), ankles: pair(at(896, 690, z), at(912, 680, z)), toes: pair(at(886, 742, near), at(916, 722, near)),
  };
  put(skin(body(middle, 3.0), 1500, 0.045, behind));
  put(skin([...body(left, 2.7), ...chain(at(470, 640, z), at(612, 672, z)), ...chain(at(560, 470, near), at(604, 520, near), 0)], 1700, 0.045, behind));
  put(skin([...body(right, 2.7), ...body(last, 2.6), ...chain(at(800, 460, near), at(985, 470, z))], 2600, 0.045, behind));
}

/** Two resistance men on the side ledges, each with dogs at his feet. */
function sideFigures(put: Put) {
  const z = 0.75, front = z + 0.12;
  const bearded: Joints = {
    head: at(203, 300, z + 0.05), neck: at(204, 345, z), chest: at(206, 392, z), waist: at(206, 450, z), pelvis: at(206, 495, z),
    shoulders: pair(at(153, 362, z), at(259, 362, z)), elbows: pair(at(140, 460, z - 0.05), at(272, 455, z - 0.05)), hands: pair(at(148, 548, front), at(272, 540, front)),
    knees: pair(at(178, 612, front), at(236, 612, z)), ankles: pair(at(172, 738, z), at(244, 738, z)),
  };
  const beard: Rod = {a: at(203, 318, z + 0.13), b: at(203, 338, z + 0.14), ra: 0.08, rb: 0.05};
  put(skin([...body(bearded, 2.45, 1.08), beard, {a: at(203, 268, z + 0.03), ra: 0.125, squash: [1, 0.6, 1]}], 1500, 0.045));
  put(skin([...sittingDog(at(116, 757, 1.95), 1.0, 0.1), ...lyingDog(at(205, 757, 1.85), 0.85, -0.5)], 1300, 0.05, undefined, 0.07));

  const reaching: Joints = {
    head: at(1216, 270, z + 0.05), neck: at(1220, 318, z), chest: at(1222, 372, z), waist: at(1224, 430, z), pelvis: at(1226, 480, z),
    shoulders: pair(at(1172, 326, z), at(1272, 326, z)), elbows: pair(at(1146, 236, z), at(1308, 262, z)), hands: pair(at(1200, 220, z - 0.06), at(1240, 226, z - 0.06)),
    knees: pair(at(1190, 610, z + 0.35), at(1262, 606, z - 0.12)), ankles: pair(at(1184, 738, z + 0.5), at(1272, 738, z - 0.45)),
  };
  put(skin(body(reaching, 2.6, 1.05), 1500, 0.045));
  put(skin([...lyingDog(at(1235, 757, 1.75), 1.1, 0.9), {a: at(1270, 690, 1.8), b: at(1345, 655, 2.0), ra: 0.1, rb: 0.055}], 1300, 0.05, undefined, 0.07));
}

/** Dogs stand at `foot` and look along `turn` (0: to the front). */
const turned = (foot: Point, size: number, turn: number, rods: readonly [Point, Point, number, number][]): Rod[] => {
  const c = Math.cos(turn) * size, s = Math.sin(turn) * size, p = ([x, y, z]: Point): Point => [foot[0] + x * c + z * s, foot[1] + y * size, foot[2] - x * s + z * c];
  return rods.map(([a, b, ra, rb]) => ({a: p(a), b: p(b), ra: ra * size, rb: rb * size}));
};
const sittingDog = (foot: Point, size: number, turn: number) => turned(foot, size, turn, [
  [[0, 0.2, -0.28], [0, 0.62, 0.02], 0.17, 0.14], [[0, 0.62, 0.02], [0, 0.86, 0.06], 0.12, 0.09], [[0, 0.88, 0.05], [0, 0.85, 0.27], 0.095, 0.055],
  [[-0.05, 0.94, 0.02], [-0.07, 1.06, 0], 0.04, 0.02], [[0.05, 0.94, 0.02], [0.07, 1.06, 0], 0.04, 0.02],
  [[-0.09, 0.5, 0.06], [-0.09, 0.03, 0.14], 0.065, 0.045], [[0.09, 0.5, 0.06], [0.09, 0.03, 0.14], 0.065, 0.045], [[-0.15, 0.12, -0.2], [-0.16, 0.04, 0.02], 0.12, 0.05], [[0.15, 0.12, -0.2], [0.16, 0.04, 0.02], 0.12, 0.05],
]);
const lyingDog = (foot: Point, size: number, turn: number) => turned(foot, size, turn, [
  [[0, 0.2, -0.45], [0, 0.27, 0.12], 0.17, 0.16], [[0, 0.3, 0.12], [0, 0.46, 0.32], 0.12, 0.1], [[0, 0.47, 0.32], [0, 0.4, 0.54], 0.1, 0.055],
  [[-0.12, 0.12, 0.15], [-0.13, 0.05, 0.55], 0.07, 0.045], [[0.12, 0.12, 0.15], [0.13, 0.05, 0.55], 0.07, 0.045], [[-0.17, 0.12, -0.4], [-0.2, 0.05, -0.08], 0.12, 0.05], [[0.17, 0.12, -0.4], [0.2, 0.05, -0.08], 0.12, 0.05],
]);

/** The mother with her child on a bracket, a branch in her raised hand and a dove above. */
function motherAndChild(put: Put) {
  const p = (px: number, py: number, z: number): Point => [(px - 1637) / 157, 11.46 + (408 - py) / 157, z];
  const wall = 1.62, z = wall + 0.28;
  put(box(0, 8.42, 1.75, 1.04, 0.84, 1.3));
  const mother: Joints = {
    head: p(1640, 330, z + 0.05), neck: p(1643, 356, z), chest: p(1642, 400, z), waist: p(1636, 450, z), pelvis: p(1630, 490, z),
    shoulders: pair(p(1608, 378, z), p(1684, 374, z)), elbows: pair(p(1572, 430, z + 0.05), p(1716, 332, z)), hands: pair(p(1590, 462, z + 0.2), p(1692, 262, z)),
  };
  const dress: Rod[] = [
    {a: p(1632, 480, z), b: p(1622, 600, z), ra: 0.27, rb: 0.33, squash: [1.05, 1, 0.8]}, {a: p(1622, 600, z), b: p(1634, 680, z), ra: 0.33, rb: 0.38, squash: [1.05, 1, 0.75]},
    {a: p(1552, 512, z), b: p(1680, 470, z + 0.12), ra: 0.09, rb: 0.07}, {a: p(1572, 590, z), b: p(1590, 670, z + 0.1), ra: 0.09, rb: 0.07}, {a: p(1650, 520, z + 0.2), b: p(1660, 680, z + 0.2), ra: 0.06, rb: 0.08},
    {a: p(1606, 700, z), b: p(1604, 730, z + 0.2), ra: 0.08, rb: 0.06}, {a: p(1654, 700, z), b: p(1656, 730, z + 0.2), ra: 0.08, rb: 0.06},
    {a: p(1692, 262, z), b: p(1700, 218, z), ra: 0.05, rb: 0.03}, {a: p(1688, 262, z), ra: 0.1}, {a: p(1700, 236, z), ra: 0.09},
  ];
  const y = z + 0.12, child: Rod[] = [
    {a: p(1567, 326, y), ra: 0.11}, {a: p(1567, 350, y), b: p(1572, 420, y), ra: 0.1, rb: 0.12}, {a: p(1576, 420, y), b: p(1588, 470, y + 0.05), ra: 0.09, rb: 0.05},
    {a: p(1558, 352, y), b: p(1536, 340, y), ra: 0.05}, {a: p(1536, 340, y), b: p(1540, 312, y), ra: 0.045, rb: 0.04},
    {a: p(1578, 352, y), b: p(1600, 338, y), ra: 0.05}, {a: p(1600, 338, y), b: p(1590, 312, y), ra: 0.045, rb: 0.04},
  ];
  put(skin([...body(mother, 2.65), ...dress, ...child], 2200, 0.045, wall - 0.3));
  bird(put, 0.62, 13.15, 0.32);
}

/** A dove with spread wings on the cone; `x` from the axis, on the front or (`back`) the rear. */
function bird(put: Put, x: number, y: number, tilt: number, back = false) {
  const radius = 1.86 - (y - 7.36) * 0.0685, turn = Math.asin(x / radius);
  const rods: Rod[] = [
    {a: [0, -0.14, 0.05], b: [0, 0.14, 0.08], ra: 0.07, rb: 0.08}, {a: [0, 0.22, 0.12], ra: 0.06}, {a: [0, -0.14, 0.04], b: [0, -0.3, 0.02], ra: 0.05, rb: 0.07},
    {a: [-0.05, 0.08, 0.06], b: [-0.3, 0.16, 0.1], ra: 0.07, rb: 0.05}, {a: [-0.3, 0.16, 0.1], b: [-0.42, -0.02, 0.06], ra: 0.05, rb: 0.03},
    {a: [0.05, 0.08, 0.06], b: [0.3, 0.16, 0.1], ra: 0.07, rb: 0.05}, {a: [0.3, 0.16, 0.1], b: [0.42, -0.02, 0.06], ra: 0.05, rb: 0.03},
  ];
  const m = new T.Matrix4().makeRotationY(turn + (back ? Math.PI : 0)).multiply(new T.Matrix4().makeTranslation(0, y, radius)).multiply(new T.Matrix4().makeRotationZ(tilt));
  put(skin(rods, 220, 0.045, -0.04, 0.03), STONE, m);
}

/** Doves climb the back of the cone. */
function birds(put: Put) {
  const climb: [number, number, number][] = [[0.05, 7.95, 1.1], [0.75, 8.75, -0.5], [0.1, 9.95, 0.9], [-0.55, 11.1, -0.3], [0, 11.95, 1.4], [0, 13.1, 0.5], [0, 14.1, -0.2]];
  for (const [x, y, tilt] of climb) bird(put, x, y, tilt, true);
}

/** A seated lion with a heavy mane on a man-high block, looking away from the monument. */
function lionOnBlock(put: Put, where: T.Matrix4) {
  const place: Put = (g, colour) => put(g.applyMatrix4(where), colour), y = 1.55;
  place(box(0, 0, 0, 1.9, 0.75, 2.3));
  place(box(0, 0.75, 0, 1.88, y - 0.75, 2.28));
  const p = (x: number, h: number, z: number): Point => [x, y + h, z], rods: Rod[] = [
    {a: p(0, 0.38, -0.55), b: p(0, 0.95, 0.12), ra: 0.38, rb: 0.34}, {a: p(0, 1.0, 0.2), b: p(0, 1.42, 0.24), ra: 0.42, rb: 0.36}, {a: p(0, 1.45, 0.42), b: p(0, 1.4, 0.66), ra: 0.24, rb: 0.16},
    {a: p(-0.17, 1.68, 0.3), ra: 0.09}, {a: p(0.17, 1.68, 0.3), ra: 0.09},
  ];
  for (const s of [-1, 1]) rods.push(
    {a: p(s * 0.24, 0.9, 0.32), b: p(s * 0.25, 0.1, 0.52), ra: 0.17, rb: 0.12}, {a: p(s * 0.25, 0.08, 0.5), b: p(s * 0.25, 0.08, 0.75), ra: 0.12},
    {a: p(s * 0.34, 0.3, -0.45), b: p(s * 0.38, 0.12, 0.05), ra: 0.26, rb: 0.12}, {a: p(s * 0.38, 0.08, 0.05), b: p(s * 0.38, 0.08, 0.3), ra: 0.1});
  rods.push({a: p(0.2, 0.12, -0.9), b: p(0.62, 0.1, -0.35), ra: 0.07, rb: 0.09});
  place(skin(rods, 1500, 0.08, undefined, 0.09));
}
