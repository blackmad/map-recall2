import assert from 'node:assert/strict';
import { test } from 'node:test';
import { frontStrips, paveFronts } from './frontStrips.ts';
import type { RoadCell, RoadSurface } from './roadCells.ts';

type P = [number, number];
const encode = (pts: P[]) => { let x = 0, y = 0; return pts.flatMap(([a, b]) => { const d = [a - x, b - y]; x = a; y = b; return d; }); };
const box = (x0: number, y0: number, x1: number, y1: number): P[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const surface = (c: RoadSurface['c'], ring: P[], more: Partial<RoadSurface> = {}): RoadSurface => ({ k: c === 'carriage' ? 'klinker' : 'paving', c, h: 0, r: [encode(ring)], ...more });
const cell = (...surfaces: RoadSurface[]): RoadCell => ({ version: 3, key: '0_0', surfaces, kerbs: [] }) as unknown as RoadCell;
/** A street along x with a pavement 2 m wide north of it, in decimetres: the pavement's free edge is y = 20. */
const street = cell(surface('carriage', box(0, -50, 200, 0)), surface('foot', box(0, 0, 200, 20)));
const area = (s: { m2: number }[]) => s.reduce((q, r) => q + r.m2, 0);

test('the pavement runs on to a front 2 m behind it, and 30 cm under it', () => {
  const s = frontStrips([street], [[box(-5, 40, 205, 140)]], []);
  assert.equal(s.length, 1);
  assert.ok(Math.abs(s[0].m2 - 20 * 2.3) < 1, `${s[0].m2} m2`);
  assert.ok(s[0].ring.some(p => p[0] === 0 && p[1] === 20) && s[0].ring.some(p => p[0] === 200 && p[1] === 20), 'it shares the corners of the pavement');
});

test('nothing where the yard is wide, where a garden lies between, or where the front stands on the pavement', () => {
  assert.equal(frontStrips([street], [[box(0, 70, 200, 170)]], []).length, 0);
  assert.equal(frontStrips([street], [[box(0, 40, 200, 140)]], [[box(-5, 20, 205, 40)]]).length, 0);
  assert.equal(frontStrips([street], [[box(0, 20, 200, 140)]], []).length, 0);
});

test('an alley of 2 m between two houses is passed over, one of 5 m is not', () => {
  assert.equal(frontStrips([street], [[box(0, 40, 90, 140)], [box(110, 40, 200, 140)]], []).length, 1);
  assert.equal(frontStrips([street], [[box(0, 40, 75, 140)], [box(125, 40, 200, 140)]], []).length, 2);
});

test('a driveway keeps its edge, and a verge flush with the road gets nothing', () => {
  assert.equal(frontStrips([cell(surface('driveway', box(0, 0, 200, 20)))], [[box(0, 40, 200, 140)]], []).length, 0);
  assert.equal(frontStrips([cell(surface('foot', box(0, 0, 200, 20), { f: 1 }))], [[box(0, 40, 200, 140)]], []).length, 0);
});

test('nothing over water or under a bridge behind the pavement, also past an alley', () => {
  const houses = [[box(0, 40, 90, 140)], [box(110, 40, 200, 140)]], paved = (other: P[][][], ...more: RoadSurface[]) => area(frontStrips([street, cell(...more)], houses, other)), all = paved([]);
  assert.ok(paved([[box(92, 25, 108, 39)]]) < all - 2, 'a pond in the alley');
  assert.ok(paved([], surface('carriage', box(92, 25, 108, 39), { h: 1 })) < all - 2, 'a deck over the alley');
  assert.equal(paved([], surface('carriage', box(50, 41, 70, 200), { h: 1 })), 0, 'a deck that starts just behind the front');
});

test('a strip ends short of a quay: the stone edge lies there', () => {
  const house = [[box(0, 40, 200, 140)]], strips = (x: number) => frontStrips([street], house, [], () => 0, [[box(x, -100, x + 200, 200)]]).length;
  assert.equal(strips(203), 1, 'it ends short of the quay');
  assert.equal(strips(215), 1);
});

test('a second run adds nothing', () => {
  const houses = [[box(0, 40, 200, 140)]], { cells, made } = paveFronts([street], frontStrips([street], houses, []));
  assert.equal(made.length, 1);
  assert.equal(cells[0].surfaces.length, 3);
  assert.equal(cells[0].surfaces[2].c, 'foot');
  assert.equal(area(frontStrips(cells, houses, [])), 0);
});

test('a bank between the pavement and the front stays a bank', () => {
  const house = [[box(-5, 40, 205, 140)]], bank = (x: number, y: number) => (x < 100 ? 0 : (y - 20) / 10 * 0.3);
  const s = frontStrips([street], house, [], bank);
  assert.equal(s.length, 1);
  assert.ok(Math.max(...s[0].ring.map(p => p[0])) <= 105);
});
