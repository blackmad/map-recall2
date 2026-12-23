import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {letterBoxes} from './figure-kit';
import {onFoot} from './memorial-frame';
import {figureSkin} from './figure-skin';
import {body, type Joints, type Point, type Rod} from '../../src/canalRecall/sculptures/bodyForm';

/**
 * Rembrandtmonument, Rembrandtplein (Louis Royer, cast iron, 1852): the painter in beret and cloak, 3.8 m tall, looking west from a granite
 * pedestal; round him the granite terrace of the square with its two low dark walls and the steps down to the grass.
 *
 * Statue and pedestal were read off three panoramas of 19 June 2025 (recording_2025-06-19_03-28-47_01666 to 01668) and one of August 2020;
 * the terrace, walls and steps from the aerial photo (PDOK Luchtfoto, CC BY 4.0) and the same panoramas (Gemeente Amsterdam, CC BY 4.0).
 * The side of the statue that faces north is hidden behind trees in every panorama and is kept plain. The bronze Night Watch group that
 * stood in front of the statue left the square in 2020. Origin under the middle of the pedestal; x east, z south.
 */
const TERRACE = 0.25, FOOT = 0.2;

/** `f` forward (west), `y` above the statue's feet, `s` to its left (south). */
const at = (f: number, y: number, s: number): Point => [-f, y, s];

function painter(): Rod[] {
  const pose: Joints = {
    head: at(0.18, 3.42, 0), neck: at(0.08, 3.2, 0), chest: at(0.08, 2.8, 0), waist: at(0.16, 2.25, 0), pelvis: at(0.2, 1.88, 0),
    shoulders: [at(0.05, 3.0, -0.33), at(-0.02, 3.0, 0.33)], elbows: [at(0.1, 2.36, -0.44), at(0.04, 2.36, 0.44)], hands: [at(0.56, 2.28, -0.1), at(0.5, 2.2, 0.08)],
    knees: [at(0.48, 1.05, -0.18), at(0.17, 1.0, 0.18)], ankles: [at(0.5, 0.2, -0.18), at(0.12, 0.2, 0.2)], toes: [at(0.86, 0.07, -0.2), at(0.42, 0.07, 0.24)],
  };
  const rods: Rod[] = [...body(pose, 3.5, 1.05)];
  // the beret, the hair under it, the coat to the thighs and the wide breeches gathered under the knee
  rods.push({a: at(0.2, 3.66, 0), ra: 0.3, squash: [1, 0.3, 1]}, {a: at(0.16, 3.72, 0), ra: 0.14, squash: [1, 0.55, 1]}, {a: at(0.05, 3.45, 0), ra: 0.19, squash: [0.8, 0.8, 1.05]});
  rods.push({a: at(0.16, 2.15, 0), b: at(0.24, 1.55, 0), ra: 0.28, rb: 0.34, squash: [0.9, 1, 1.15]});
  rods.push({a: at(0.3, 1.75, -0.16), b: at(0.46, 1.2, -0.18), ra: 0.24, rb: 0.2}, {a: at(0.2, 1.75, 0.16), b: at(0.18, 1.2, 0.18), ra: 0.24, rb: 0.2});
  rods.push({a: at(0.48, 1.0, -0.18), ra: 0.15, squash: [1, 0.4, 1]}, {a: at(0.17, 0.98, 0.18), ra: 0.15, squash: [1, 0.4, 1]});
  // the cloak: a heavy core with folds hanging from the shoulders, deeper to the back than to the front
  rods.push({a: at(-0.08, 2.85, 0), b: at(-0.18, 1.12, 0.02), ra: 0.29, rb: 0.33, squash: [0.9, 1, 1.3]});
  const FOLDS = 17;
  for (let k = 0; k < FOLDS; k++) {
    // from the front of the left arm round the back to the right arm; in front the edge climbs towards the hands
    const u = k / (FOLDS - 1), deg = 36 + u * 262, a = deg * Math.PI / 180, back = Math.max(0, -Math.cos(a)), deep = k % 2 ? 0.05 : 0;
    const front = Math.max(0, (80 - deg) / 44, (deg - 275) / 23), hem = 0.98 - 0.22 * back + 0.04 * Math.sin(k * 2.4) + 0.8 * Math.min(1, front);
    const top = at(-0.04 + Math.cos(a) * 0.19, 2.98 + 0.05 * back, Math.sin(a) * 0.43), foot = at(-0.12 + Math.cos(a) * (0.46 - deep), hem, Math.sin(a) * (0.58 - deep));
    rods.push({a: top, b: foot, ra: 0.1, rb: k % 2 ? 0.055 : 0.09});
  }
  // its collar thrown back, and the edge gathered over the left arm to the hands
  rods.push({a: at(0.02, 3.2, 0.24), b: at(-0.32, 3.0, 0.3), ra: 0.075, rb: 0.08}, {a: at(-0.32, 3.0, 0.3), b: at(-0.4, 2.62, 0.16), ra: 0.09, rb: 0.07}, {a: at(0.02, 3.2, -0.24), b: at(-0.34, 3.0, -0.26), ra: 0.075, rb: 0.07});
  rods.push({a: at(0.42, 2.16, 0.18), b: at(0.12, 1.98, 0.46), ra: 0.07, rb: 0.09}, {a: at(0.12, 1.98, 0.46), b: at(-0.2, 2.1, 0.5), ra: 0.09, rb: 0.07}, {a: at(0.34, 2.05, 0.2), b: at(0.06, 1.05, 0.42), ra: 0.06, rb: 0.08});
  return rods;
}

export function buildRembrandtmonument(_w: number, _d: number, tools: BuildingTools) {
  const b = onFoot(tools, FOOT);
  // ---- the terrace: level with the square on the west side, three steps down to the grass on the east side
  const slab = (pts: [number, number][], h: number, colour: Parameters<BuildingTools['add']>[1]) => { const sh = new T.Shape(); pts.forEach(([x, z], i) => i ? sh.lineTo(x, -z) : sh.moveTo(x, -z)); tools.add(new T.ExtrudeGeometry(sh, {depth: FOOT + h, bevelEnabled: false}).rotateX(-Math.PI / 2), colour, 0, 0, 0); };
  slab([[-4.9, -7.05], [3.7, -7.55], [3.7, 7.5], [-4.9, 7.6]], TERRACE, 'concrete');
  slab([[-6.2, -7.0], [-4.9, -7.0], [-4.9, 7.6], [-6.2, 7.6]], 0, 'concrete');
  { const g = new T.BufferGeometry(), W = -6.2, E = -4.9, H = TERRACE; // the slope up from the square
    const p = [W, 0, -7.0, W, 0, 7.6, E, H, 7.6, W, 0, -7.0, E, H, 7.6, E, H, -7.0, W, 0, 7.6, E, 0, 7.6, E, H, 7.6, W, 0, -7.0, E, H, -7.0, E, 0, -7.0, W, 0, -7.0, E, 0, -7.0, E, 0, 7.6, W, 0, -7.0, E, 0, 7.6, W, 0, 7.6, E, 0, -7.0, E, H, -7.0, E, H, 7.6, E, 0, -7.0, E, H, 7.6, E, 0, 7.6];
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); b.add(g, 'concrete', 0, 0, 0); }
  for (let i = 0; i < 2; i++) tools.box(4.2 + i, 0, 0, 0.98, FOOT + TERRACE * (2 - i) / 3, 15, 'concrete');
  // ---- the two walls, 0.47 m over the terrace, with a square post at each end
  for (const [x0, z0, x1, z1] of [[-5.85, -7.2, 6.75, -7.95], [-5.1, 7.8, 7.0, 7.7]] as const) {
    const turn = -Math.atan2(z1 - z0, x1 - x0), len = Math.hypot(x1 - x0, z1 - z0), N = 5;
    for (let i = 0; i < N; i++) { const u = (i + 0.5) / N; tools.box(x0 + (x1 - x0) * u, 0, z0 + (z1 - z0) * u, len / N - 0.012, FOOT + 0.72, 0.36, 'greyBrick', turn); }
    for (const [x, z] of [[x0, z0], [x1, z1]]) { tools.box(x, 0, z, 0.46, FOOT + 0.8, 0.46, 'greyBrick', turn); b.add(new T.ConeGeometry(0.325, 0.12, 4).rotateY(Math.PI / 4 + turn), 'greyBrick', x, 0.86, z); }
  }
  // ---- the pedestal
  const y0 = TERRACE, course = (y: number, h: number, w: number, w1 = w) => { const g = new T.CylinderGeometry(w1 / Math.SQRT2, w / Math.SQRT2, h, 4, 1).toNonIndexed(); g.rotateY(Math.PI / 4); g.computeVertexNormals(); b.add(g, 'concrete', 0, y0 + y + h / 2, 0); };
  course(0, 0.27, 2.06); course(0.27, 0.93, 1.94); course(1.2, 0.1, 1.94, 1.74); course(1.3, 1.58, 1.68); course(2.88, 0.2, 1.74, 2.02); course(3.08, 0.09, 2.06); course(3.17, 0.05, 2.0, 1.7);
  for (let k = 0; k < 4; k++) {
    const turn = k * Math.PI / 2, face = (g: T.BufferGeometry, x: number, y: number, z: number, c: 'concrete' | 'dark' | 'gold') => { g.translate(x, 0, z).rotateY(turn); b.add(g, c, 0, y0 + y, 0); };
    for (const s of [-1, 1]) { face(new T.BoxGeometry(0.1, 1.38, 0.05), s * 0.61, 2.1, 0.86, 'concrete'); face(new T.BoxGeometry(1.12, 0.1, 0.05), 0, 2.1 + s * 0.64, 0.86, 'concrete'); }
    face(new T.BoxGeometry(1.0, 1.06, 0.04), 0, 2.1, 0.855, 'dark');
  }
  for (const g of letterBoxes('REMBRANDT', 0.14, 0.86, 0.02)) { g.translate(0, 0, 0.885).rotateY(-Math.PI / 2); b.add(g, 'gold', 0, y0 + 2.2, 0); }
  // ---- the painter on his slab, with the portfolio leaning at his feet and books on the stump behind him
  const base = y0 + 3.22 + 0.24;
  b.box(0, y0 + 3.2, 0, 1.6, 0.26, 1.4, 'bronze');
  b.add(figureSkin(painter(), 5200, {cell: 0.032, blend: 0.045}), 'bronze', 0.02, base, 0);
  b.add(new T.BoxGeometry(0.64, 0.7, 0.07).rotateX(-0.22).rotateY(0.12), 'bronze', 0.24, base + 0.34, 0.46);
  b.add(new T.CylinderGeometry(0.2, 0.25, 0.92, 9), 'bronze', 0.62, base + 0.46, 0.08);
  for (const [y, w, d, t] of [[0.92, 0.46, 0.56, 0.1], [1.06, 0.42, 0.5, -0.15], [1.2, 0.36, 0.44, 0.2]]) b.add(new T.BoxGeometry(w, 0.13, d).rotateY(t).rotateZ(-0.12), 'bronze', 0.62, base + y + 0.06, 0.08);
  b.add(new T.CylinderGeometry(0.06, 0.06, 0.5, 8).rotateX(Math.PI / 2).rotateY(0.4), 'bronze', 0.6, base + 1.43, 0.08);
}
