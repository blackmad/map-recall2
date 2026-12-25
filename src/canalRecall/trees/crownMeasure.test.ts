import assert from 'node:assert/strict';
import test from 'node:test';
import { measureCrowns, type Canopy } from './crownMeasure.ts';

/** A 60 x 60 m field with round crowns, and an optional building east of x = `wall`. */
function field(crowns: { x: number; y: number; r: number; h: number }[], wall = Infinity): Canopy {
  const n = 120, above = new Float32Array(n * n), building = new Uint8Array(n * n);
  for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) {
    const x = (q + 0.5) / 2, y = (r + 0.5) / 2, i = r * n + q;
    if (x > wall) { building[i] = 1; above[i] = NaN; continue; }
    for (const c of crowns) if (Math.hypot(x - c.x, y - c.y) <= c.r) above[i] = Math.max(above[i], c.h);
  }
  return { width: n, height: n, cell: 0.5, above, building };
}
const near = (a: number | null | undefined, b: number, tol: number) => assert.ok(a != null && Math.abs(a - b) <= tol, `${a} is not ${b} ± ${tol}`);

test('a free-standing crown gives its height and width', () => {
  const [c] = measureCrowns(field([{ x: 30, y: 30, r: 4, h: 12 }]), [{ x: 30, y: 30 }]);
  near(c?.h, 12, 0.01); near(c?.w, 8, 0.8);
});
test('crowns that meet share the space between the stems', () => {
  const [a, b] = measureCrowns(field([{ x: 26, y: 30, r: 5, h: 14 }, { x: 32, y: 30, r: 5, h: 14 }]), [{ x: 26, y: 30 }, { x: 32, y: 30 }]);
  near(a?.w, b!.w!, 0.8); assert.ok(a!.w! < 9.6 && a!.w! > 6.5);
});
test('a wall beside the tree does not make its crown narrow, and a stump gives nothing', () => {
  const [c, none] = measureCrowns(field([{ x: 30, y: 30, r: 4, h: 12 }], 32), [{ x: 30, y: 30 }, { x: 10, y: 10 }]);
  near(c?.w, 8, 1); assert.equal(none, null);
});
