/**
 * Fronts whose wall stops low, under a roof that slopes back or a band of windows. A shrub that stands free of the wall is read
 * from the street photo as leaves flat on the wall, so above the wall's top they would hang in the air before the roof.
 * Applied by scripts/street-life/build-front-leaves.ts, held by frontLeaves.test.ts. Pure: no IO, no three.js.
 */
import { toLocal } from '../terraces/extract.js';

/** From `a` to `b` along the wall (lng, lat); no leaf's middle above `top` metres within 1.5 m of it; -1: no leaf at all. */
interface LowEave { a: readonly [number, number]; b: readonly [number, number]; top: number; what: string }
export const LOW_EAVES: readonly LowEave[] = [
  { a: [4.947571, 52.389792], b: [4.947677, 52.38976], top: 1.2, what: 'Purmerweg 116, the roof down to the ground floor' },
  { a: [4.947677, 52.38976], b: [4.948062, 52.389646], top: 4.5, what: 'Purmerweg 116, under the white band of windows' },
  { a: [4.887181, 52.378737], b: [4.886978, 52.378514], top: -1, what: 'Prinsengracht 85-133, blind walls: the yews in their barrels are in the model' },
  { a: [4.886871, 52.3784], b: [4.88684, 52.378368], top: -1, what: 'Prinsengracht 151, the gateway and the doors beside it' },
];
const NEAR_M = 1.5;

/** False for a leaf that would hang above its wall. `x`, `y`: local metres (toLocal); `z`: metres above the pavement. */
export function underEave(x: number, y: number, z: number): boolean {
  return LOW_EAVES.every(({ a, b, top }) => {
    if (z <= top) return true;
    const p = toLocal(a[0], a[1]), q = toLocal(b[0], b[1]), l = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / l, dy = (q[1] - p[1]) / l;
    const u = (x - p[0]) * dx + (y - p[1]) * dy, off = Math.abs((x - p[0]) * dy - (y - p[1]) * dx);
    return u < 0 || u > l || off > NEAR_M;
  });
}
