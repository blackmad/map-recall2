import assert from 'node:assert/strict';
import test from 'node:test';
import { AWNING_CLEAR_M, hangAwning } from './awningFit.ts';
import { findAwnings, findCanopies, type AwningTris } from './awningCensus.ts';
import { nameOnAwning } from './retailBays/nameOnAwning.ts';

const quad = (a: number[], b: number[], c: number[], d: number[]) => [...a, ...b, ...c, ...a, ...c, ...d];
/** A wall on z = 0 looking to +z, 6 m wide, and a cloth on it from x0 to x1: attached at `top`, `depth` out at `edge`, a drop to `foot`. */
const street = (x0: number, x1: number, top: number, edge: number, foot: number, depth = 1.1): AwningTris[] => [
  { material: 'brick', t: quad([0, 0, 0], [6, 0, 0], [6, 9, 0], [0, 9, 0]) },
  { material: 'red', t: [...quad([x0, edge, depth], [x1, edge, depth], [x1, top, 0.02], [x0, top, 0.02]), ...quad([x0, foot, depth], [x1, foot, depth], [x1, edge, depth], [x0, edge, depth])] },
];

test('a high awning keeps its shape, a lower one flattens, one with no room is rolled up', () => {
  assert.deepEqual(hangAwning(3.2, 0.5, 0.18), { dropM: 0.5, valanceM: 0.18 });
  for (const at of [2.5, 2.6, 2.75, 2.87]) { const h = hangAwning(at, 0.5, 0.18)!; assert.ok(at - h.dropM - h.valanceM >= AWNING_CLEAR_M - 1e-9, `${at}`); assert.ok(h.dropM > 0.199 && h.dropM < 0.5); }
  assert.equal(hangAwning(2.45, 0.5, 0.18), null);
});

test('the census finds the cloth, its hanging edge and the wall behind it', () => {
  const [a, ...rest] = findAwnings(street(1, 5, 2.4, 1.9, 1.7)); assert.equal(rest.length, 0);
  assert.deepEqual([a.widthM, a.topM, a.edgeM, a.footM, a.gapM, a.pastM], [4, 2.4, 1.9, 1.7, 0.02, 0]);
  assert.equal(findAwnings(street(1, 7.5, 3, 2.5, 2.3))[0].pastM, 1.5);
});

test('a name behind the model\'s own cloth goes on its front edge; a cloth over the lintel hides nothing', () => {
  const bay = { a: [1, 0], b: [5, 0], y1: 3.3 } as const, hex = () => '#883333';
  const low = nameOnAwning(bay, findAwnings(street(0.8, 5.2, 3.3, 2.6, 2.3)), hex)!;
  assert.deepEqual([low.mount, low.y0, low.y1, low.behindHex], ['letters', 2.3, 2.66, '#883333']); assert.ok(low.outM > 1.1 && low.outM < 1.25);
  assert.equal(nameOnAwning(bay, findAwnings(street(0.8, 5.2, 3.3, 2.6, 2.5)), () => undefined)!.mount, undefined);
  assert.equal(nameOnAwning(bay, findAwnings(street(0.8, 5.2, 4.6, 3.9, 3.7)), hex), undefined);
  const box = [[1, 2.7], [5, 2.7], [5, 3.1], [1, 3.1]].map(([x, y]) => [x, y, 0.9]), back = box.map(([x, y]) => [x, y, 0]);
  const canopy = findCanopies([{ material: 'green', t: [...quad(box[0], box[1], box[2], box[3]), ...quad(box[3], box[2], back[2], back[3]), ...quad(back[0], back[1], box[1], box[0])] }]);
  assert.equal(canopy.length, 1); assert.equal(nameOnAwning(bay, canopy, hex)!.y0, 2.7);
});
