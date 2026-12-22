import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {letterBoxes} from './figure-kit';

/**
 * Ruiterstandbeeld van koningin Wilhelmina, Rokin (Theresia van der Pant; bronze, the queen riding side-saddle on a walking horse, on a tall
 * bronze pedestal: a flared head over a narrower, slightly tapering shaft that stands straight on the pavement beside the bridge parapet).
 * Sizes are measured from municipal panoramas (Gemeente Amsterdam, CC BY 4.0): the bearings of 001975_pano_0000_001315 (2021) and of
 * 01734, 01733 and 01193 (June 2025) meet within 0.1 m, and the last three then give the same heights: pedestal 2.4 m with
 * the kink at 1.5 m, hat at 5.3 m. The lettering is read from Stephencdickson's 2018 photo (Commons, CC BY-SA 4.0): WILHELMINA, and under it
 * 1880 and 1962 on two lines, thin capitals cut into the canal face of the head, with no gilding.
 * The horse and rider in the game are the installed reconstruction (scripts/sculptures/installed/); the kit figure below is cut away.
 * Local frame: x east, z south, y up; the horse faces bearing FACING (a visual estimate from the panoramas; clockwise from north). In the
 * figure's frame +z is forward, +x the horse's LEFT (the side the rider's skirt hangs on), y up.
 */
const FACING = 265 * Math.PI / 180;

type Colour = Parameters<BuildingTools['add']>[1];

export function buildWilhelminaRuiterstandbeeld(_w: number, _d: number, b: BuildingTools) {
  const yaw = Math.PI - FACING;
  const put = (g: T.BufferGeometry, x: number, y: number, z: number, colour: Colour) => {
    g.rotateY(yaw);
    const c = Math.cos(yaw), s = Math.sin(yaw);
    b.add(g, colour, x * c + z * s, y, -x * s + z * c);
  };
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, colour: Colour) => put(new T.BoxGeometry(w, h, d), x, y + h / 2, z, colour);
  const ball = (x: number, y: number, z: number, rx: number, ry: number, rz: number, colour: Colour, pitch = 0, seg = 10) => {
    const g = new T.SphereGeometry(1, seg, Math.max(5, seg - 3)); g.scale(rx, ry, rz); if (pitch) g.rotateX(pitch); put(g, x, y, z, colour);
  };
  const limb = (a: number[], c: number[], r0: number, r1: number, colour: Colour, seg = 7) => {
    const from = new T.Vector3(...a), to = new T.Vector3(...c), v = to.clone().sub(from), g = new T.CylinderGeometry(r1, r0, v.length(), seg);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.clone().normalize()));
    const m = from.clone().add(to).multiplyScalar(0.5);
    put(g, m.x, m.y, m.z, colour);
  };

  // The pedestal, [y, length along the horse, width]: foot, kink, top.
  const FOOT = [0, 1.0, 0.42], KINK = [1.5, 1.15, 0.56], TOP = [2.4, 2.35, 1.0];
  for (const [lo, hi] of [[FOOT, KINK], [KINK, TOP]]) {
    const g = new T.BoxGeometry(1, 1, 1).toNonIndexed(), pos = g.getAttribute('position') as T.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const [y, l, w] = pos.getY(i) > 0 ? hi : lo;
      pos.setXYZ(i, Math.sign(pos.getX(i)) * w / 2, y, Math.sign(pos.getZ(i)) * l / 2);
    }
    g.computeVertexNormals(); put(g, 0, 0, 0, 'bronze');
  }
  // Lettering on the left face of the head. Each line is laid out flat and then tilted as one piece onto the leaning face, so no row can
  // sink into it. The real letters are cut in; here they stand 8 mm proud in a lighter worn bronze ('gold' in the spec) to stay readable.
  {
    const lean = Math.atan2((TOP[2] - KINK[2]) / 2, TOP[0] - KINK[0]);
    const line = (text: string, heightM: number, maxWidthM: number, y: number) => {
      const faceX = (KINK[2] + (TOP[2] - KINK[2]) * (y - KINK[0]) / (TOP[0] - KINK[0])) / 2;
      for (const g of letterBoxes(text, heightM, maxWidthM, 0.008)) { g.rotateY(Math.PI / 2); g.rotateZ(-lean); g.translate(faceX, y, 0); put(g, 0, 0, 0, 'gold'); }
    };
    line('WILHELMINA', 0.17, 1.4, 2.17);
    line('1880', 0.09, 0.4, 1.96);
    line('1962', 0.09, 0.4, 1.83);
  }

  const base = TOP[0] + 0.02; // clear of the pedestal's top face, which the installed figure's cut must leave
  // ---- horse (walking: near foreleg raised and folded, off hind a step behind)
  ball(0, base + 2.05, -0.05, 0.52, 0.6, 1.2, 'bronze');                 // barrel
  ball(0, base + 2.0, -0.95, 0.55, 0.58, 0.6, 'bronze');                 // croup
  ball(0, base + 2.1, 0.7, 0.48, 0.56, 0.6, 'bronze');                   // chest
  limb([0, base + 2.2, 0.85], [0, base + 2.95, 1.3], 0.33, 0.22, 'bronze', 8); // arched neck
  ball(0, base + 2.62, 1.62, 0.17, 0.4, 0.2, 'bronze', -0.7);            // head, nose down
  put(new T.ConeGeometry(0.06, 0.28, 5), 0.1, base + 3.1, 1.42, 'bronze');
  put(new T.ConeGeometry(0.06, 0.28, 5), -0.1, base + 3.1, 1.42, 'bronze');
  // Legs: [hip, knee, hoof]
  const leg = (x: number, hip: [number, number], knee: [number, number], hoof: [number, number], r: number) => {
    limb([x, base + 1.5, hip[1]], [x, base + 0.95, knee[1]], r, r * 0.75, 'bronze');
    limb([x, base + 0.95, knee[1]], [x, base + 0.08, hoof[1]], r * 0.75, r * 0.5, 'bronze');
    box(x, base, hoof[1], r * 1.2, 0.1, r * 1.5, 'bronze');
    void hip; void knee; void hoof;
  };
  leg(-0.26, [0, 0.85], [0, 0.95], [0, 0.85], 0.21);   // off foreleg, planted
  leg(-0.26, [0, -0.9], [0, -0.95], [0, -1.15], 0.23);  // off hind, a step behind
  leg(0.26, [0, -0.9], [0, -0.85], [0, -0.8], 0.23);    // near hind, planted
  // near foreleg raised: upper arm forward, forearm folded back under the knee
  limb([0.26, base + 1.5, 0.85], [0.26, base + 1.3, 1.5], 0.17, 0.13, 'bronze');
  limb([0.26, base + 1.3, 1.5], [0.26, base + 0.75, 1.25], 0.13, 0.09, 'bronze');
  box(0.26, base + 0.62, 1.2, 0.14, 0.12, 0.2, 'bronze');
  // tail: a heavy plume falling from the croup
  limb([0, base + 2.4, -1.45], [0, base + 1.2, -1.75], 0.1, 0.18, 'bronze');
  // mane crest
  limb([0, base + 2.95, 1.3], [0, base + 2.45, 1.75], 0.04, 0.04, 'bronze');
  // saddle and bridle: a pad under the rider, noseband and cheek straps
  box(0, base + 2.62, -0.1, 0.7, 0.1, 0.9, 'bronze');
  box(0, base + 2.55, 1.66, 0.34, 0.06, 0.07, 'bronze');
  box(0.14, base + 2.62, 1.55, 0.04, 0.5, 0.04, 'bronze'); box(-0.14, base + 2.62, 1.55, 0.04, 0.5, 0.04, 'bronze');
  // ---- rider: side-saddle, torso upright, long habit skirt over the horse's left flank
  const sx = 0.0, sy = base + 2.72;
  { const g = new T.CylinderGeometry(0.2, 0.66, 1.05, 10, 1, true); g.rotateZ(-0.3); put(g, 0.42, base + 2.18, -0.05, 'bronze'); }
  { const g = new T.CylinderGeometry(0.4, 0.55, 0.38, 10); put(g, sx + 0.05, sy + 0.1, -0.05, 'bronze'); }
  { const g = new T.CylinderGeometry(0.2, 0.24, 0.7, 10); put(g, sx, sy + 0.62, -0.02, 'bronze'); }
  ball(sx, sy + 1.05, -0.02, 0.24, 0.12, 0.17, 'bronze');                 // shoulders
  limb([sx, sy + 1.12, 0], [sx, sy + 1.22, 0.02], 0.07, 0.06, 'bronze');  // neck
  ball(sx, sy + 1.38, 0.0, 0.11, 0.14, 0.12, 'bronze');                  // head
  put(new T.CylinderGeometry(0.3, 0.3, 0.035, 14), sx, sy + 1.5, 0.0, 'bronze');      // hat brim
  put(new T.CylinderGeometry(0.16, 0.17, 0.14, 12), sx, sy + 1.58, 0.0, 'bronze');    // hat crown
  // arms and reins: both hands low in front, reins to the bit
  limb([-0.2, sy + 1.0, 0.0], [-0.12, sy + 0.55, 0.38], 0.06, 0.05, 'bronze');
  limb([0.2, sy + 1.0, 0.0], [0.14, sy + 0.55, 0.36], 0.06, 0.05, 'bronze');
  for (const x of [-0.14, 0.14]) limb([x, sy + 0.5, 0.4], [x * 0.9, base + 2.55, 1.66], 0.012, 0.012, 'bronze', 4);
}
