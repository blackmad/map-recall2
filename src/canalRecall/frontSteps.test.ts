import test from 'node:test';
import assert from 'node:assert/strict';
import { cutFrontSteps, cutFrontStepsPolygons } from './frontSteps.ts';

type P = [number, number];
/** A 5 x 25 m house, front on y = 0, with 1.6 m wide steps standing 1.1 m out at its left end, as on the Singel (0363100012175359). */
const atEnd: P[] = [[0, -1.1], [1.6, -1.1], [1.6, 0], [5, 0], [5, 25], [0, 25], [0, -1.1]];
const middle: P[] = [[0, 0], [2.6, 0], [2.6, -1.1], [4, -1.1], [4, 0.1], [7, 0.1], [7, 25], [0, 25], [0, 0]];
/** The street lies below y = 0: only a wall that looks down sees it. */
const down = (a: readonly [number, number], b: readonly [number, number]) => b[0] - a[0] > 0;
const area = (r: readonly (readonly [number, number])[]) => Math.abs(r.slice(1).reduce((s, q, i) => s + r[i][0] * q[1] - q[0] * r[i][1], 0)) / 2;
const turned = (r: P[], s: number, back = false): P[] => { const o = r.slice(0, -1); if (back) o.reverse(); const t = [...o.slice(s), ...o.slice(0, s)]; return [...t, t[0]]; };

test('steps at the end of a front go, wherever the ring starts and whichever way it runs', () => {
  for (const back of [false, true]) for (let s = 0; s < 6; s++) {
    const out = cutFrontSteps(turned(atEnd, s, back), down);
    assert.equal(out.length, 5, `start ${s} back ${back}`);
    assert.ok(Math.abs(area(out) - 125) < 1e-6 && out.every(p => p[1] > -1e-9));
  }
});

test('a corner filed twice leaves no spike (pand 0363100012175317)', () => {
  const twice: P[] = atEnd.flatMap(([x, y], i) => i === 0 || i === atEnd.length - 1 ? [[x, y] as P] : [[x, y] as P, [x + 0.03, y + 0.02] as P]);
  assert.equal(cutFrontSteps(twice, down).length, 5);
});

test('steps in the middle go and the joint of the two walls stays', () => {
  const out = cutFrontSteps(middle, down);
  assert.ok(out.every(p => p[1] >= -1e-9) && out.some(p => p[0] === 4 && p[1] === 0.1));
});

test('a back stair, a small step, a wide wing and a deep wing stay', () => {
  const stay = (ring: P[], street = down) => assert.equal(cutFrontSteps(ring, street), ring);
  stay(atEnd, () => false);
  assert.equal(cutFrontSteps(atEnd, down, () => false), atEnd, 'a neighbour stands against the far side');
  stay(atEnd.map(([x, y]) => [x, y < 0 ? -0.3 : y]));
  stay(atEnd.map(([x, y]) => [x, y < 0 ? -2.5 : y]));
  stay(atEnd.map(([x, y]) => [x === 1.6 ? 3 : x === 5 ? 8 : x, y]));
});

test('polygons in degrees: untouched ones come back as they are', () => {
  const deg = (r: P[]) => [[r.map(([x, y]) => [4.89 + x / 67950, 52.377 + y / 111320])]];
  const plain = deg([[0, 0], [5, 0], [5, 25], [0, 25], [0, 0]]);
  assert.equal(cutFrontStepsPolygons(plain, () => true), plain);
  assert.equal(cutFrontStepsPolygons(deg(atEnd), (a, b) => b[0] > a[0])[0][0].length, 5);
});
