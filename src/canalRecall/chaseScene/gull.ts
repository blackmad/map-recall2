/**
 * The thief of the stolen-bike chase (game/chase.ts): a gull in a yellow raincoat, sculpted as the delivery shift's
 * mascots are, sitting on your bike. Your bike is the city bike with an orange frame and a crate, so you know it from
 * afar. Pure geometry, no three.js. The mascot faces +y as they all do; the bike's front wheel is towards +x.
 */
import { cityBike, type BikePart } from '../bikes/cityBike';
import { linearOf } from '../markets/stallKit';
import type { MascotLook, SculptMesh } from '../deliveryScene/mascot';

const WHITE = '#f8f7f2', GREY = '#aab4bf', COAT = '#ffc928', BEAK = '#f59a23';
type V = [number, number, number];

export const GULL: MascotLook = {
  name: 'meeuw', arm: GREY, hand: '#3b4048', shoulder: [0.3, 0.06, 0.52],
  lumps: [
    { a: [0, 0, 0.3], b: [0, 0, 0.55], r: 0.33, r2: 0.25, hex: COAT, flat: 0.95, k: 0.04 },
    { a: [0, 0.02, 0.86], b: [0, 0.03, 0.96], r: 0.27, r2: 0.25, hex: WHITE, k: 0.05 },
    // The hood down in the neck, the tail out from under the coat.
    { a: [-0.13, -0.17, 0.7], b: [0.13, -0.17, 0.7], r: 0.12, hex: COAT, k: 0.06 },
    { a: [0, -0.22, 0.22], b: [0, -0.5, 0.17], r: 0.11, r2: 0.05, hex: WHITE, k: 0.06 }, { a: [0, -0.52, 0.16], b: [0, -0.62, 0.15], r: 0.055, r2: 0.03, hex: '#3b4048', k: 0.03 },
    // Two short legs down to the pedals.
    { a: [-0.13, 0.12, 0.1], b: [-0.13, 0.2, -0.24], r: 0.07, r2: 0.05, hex: BEAK, k: 0.03 }, { a: [0.13, 0.12, 0.1], b: [0.13, 0.05, -0.4], r: 0.07, r2: 0.05, hex: BEAK, k: 0.03 },
  ],
  face: { z: 0.98, apart: 0.13, eye: 0.05, mouth: 'smile', mouthZ: 0.79 },
  extra: p => {
    p.tube([0, 0.22, 0.9], [0, 0.42, 0.91], [0, 0.56, 0.83], 0.075, 0.03, BEAK, undefined, 8, 12);
    p.ball([0, 0.49, 0.835], 0.022, '#d8432e', [1, 1, 1], undefined, 8);
    for (const z of [0.58, 0.44, 0.3]) p.ball([0, 0.27 + (0.58 - z) * 0.2, z], 0.028, '#8a5a12', [1, 0.6, 1], undefined, 10);
  },
};
/** Where the gull's own origin sits on the bike, and the mascot's turn from +y to the bike's +x. */
export const SEAT: V = [-0.3, 0, 0.74], SEAT_YAW = -Math.PI / 2;

export const MY_BIKE = '#ff6a13';
const PART: Record<BikePart, string> = { frame: MY_BIKE, dark: '#26282b', saddle: '#3a2a20', tyre: '#17181a', chrome: '#b9bec2', crate: '#9a6f42' };
export function myBike(): SculptMesh {
  const tris = cityBike('show', true), positions = new Float32Array(tris.length * 9), colours = new Float32Array(tris.length * 9), normals = new Float32Array(tris.length * 9);
  tris.forEach(({ part, p: [a, b, c] }, i) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1, hex = linearOf(PART[part]);
    [a, b, c].forEach((q, k) => { positions.set(q, i * 9 + k * 3); colours.set(hex, i * 9 + k * 3); normals.set(n.map(x => x / l), i * 9 + k * 3); });
  });
  return { positions, colours, normals, triangles: tris.length };
}
