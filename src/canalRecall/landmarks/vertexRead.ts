// Vertices read straight from their arrays for the work a model needs on arrival (footDrape.ts, modelFoot.ts,
// modelPanes.ts, landmarkBatch.ts): `Vector3.fromBufferAttribute` and `getX/getY/getZ` go through three's `denormalize`
// once a number, and on a ride past hand-made houses that was half of what an arriving model cost (2026-12-27).
// The arithmetic and its order are three's, so the numbers are the same to the bit (vertexRead.test.ts).

import { borrowPositions } from '../rendererShared/fastBounds.js';

/** Every vertex through `m` (column-major, 16 numbers), as `Vector3.fromBufferAttribute(a, i).applyMatrix4(m)` gives it. Borrowed (`borrowPositions`): the next read overwrites it. */
export function verticesThrough(attribute: any, m: ArrayLike<number>): Float64Array {
  const p = borrowPositions(attribute), out = p;
  for (let k = 0; k < p.length; k += 3) {
    const x = p[k], y = p[k + 1], z = p[k + 2], w = 1 / (m[3] * x + m[7] * y + m[11] * z + m[15]);
    out[k] = (m[0] * x + m[4] * y + m[8] * z + m[12]) * w;
    out[k + 1] = (m[1] * x + m[5] * y + m[9] * z + m[13]) * w;
    out[k + 2] = (m[2] * x + m[6] * y + m[10] * z + m[14]) * w;
  }
  return out;
}

/** `getX(i)` of every vertex; an attribute of plain single numbers is its own array. */
export function firstComponents(attribute: any): ArrayLike<number> {
  if (!attribute.isInterleavedBufferAttribute && attribute.itemSize === 1 && !attribute.normalized) return attribute.array;
  const out = new Float64Array(attribute.count);
  for (let i = 0; i < out.length; i++) out[i] = attribute.getX(i);
  return out;
}

/** Numbers points so that points with the same three integers share one: 0, 1, 2 … in order of first sight. */
export class PointIds {
  private table: Int32Array;
  private xyz: Int32Array;
  size = 0;

  constructor(expected: number) {
    let slots = 16;
    while (slots < expected * 2) slots *= 2;
    this.table = new Int32Array(slots).fill(-1);
    this.xyz = new Int32Array(Math.max(1, expected) * 3);
  }

  /** At most `expected` different points may be asked for. */
  of(x: number, y: number, z: number): number {
    const mask = this.table.length - 1, { table, xyz } = this;
    let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791);
    h = (h ^ (h >>> 15)) & mask;
    for (;;) {
      const id = table[h];
      if (id < 0) {
        const k = this.size * 3;
        xyz[k] = x; xyz[k + 1] = y; xyz[k + 2] = z;
        return table[h] = this.size++;
      }
      if (xyz[id * 3] === x && xyz[id * 3 + 1] === y && xyz[id * 3 + 2] === z) return id;
      h = (h + 1) & mask;
    }
  }
}
