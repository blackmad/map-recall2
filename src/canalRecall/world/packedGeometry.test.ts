import test from 'node:test';
import assert from 'node:assert/strict';
import { isPacked, packOutlines, plainFeatures, unpackOutlines } from './packedGeometry.ts';
import type { Geometry } from './cellFormat.ts';

const square = (x: number, y: number, d = 1e-4): number[][] => [[x, y], [x + d, y], [x + d, y + d], [x, y + d], [x, y]];
const list: (Geometry | null)[] = [
  { type: 'Polygon', coordinates: [square(4.9, 52.37)] },
  null,
  { type: 'Polygon', coordinates: [square(4.8912345, 52.3712345), square(4.89124, 52.37124, 1e-5)] },
  { type: 'MultiPolygon', coordinates: [[square(4.88, 52.36)], [square(4.87, 52.35), square(4.87001, 52.35001, 1e-5)]] },
  { type: 'MultiPolygon', coordinates: [[square(4.86, 52.34)]] },
  { type: 'Polygon', coordinates: [] },
];

test('packed outlines read back as they were, in any order', () => {
  const back = unpackOutlines(packOutlines(list)!);
  for (const i of [3, 0, 5, 1, 4, 2, 0]) assert.deepEqual(back[i] && { type: back[i]!.type, coordinates: back[i]!.coordinates }, list[i]);
  assert.deepEqual(JSON.parse(JSON.stringify(back)), list);
});

test('more outlines than are kept at hand still read right', () => {
  const many = Array.from({ length: 1000 }, (_, i): Geometry => ({ type: 'Polygon', coordinates: [square(4.9 + i * 1e-3, 52.3)] })), back = unpackOutlines(packOutlines(many)!);
  for (let round = 0; round < 2; round++) many.forEach((g, i) => assert.deepEqual(back[i]!.coordinates, g.coordinates));
  assert.equal(back[7]!.coordinates, back[7]!.coordinates);
});

test('anything but pairs travels as it is', () => {
  assert.equal(packOutlines([{ type: 'Polygon', coordinates: [[[4.9, 52.3, 7]]] }]), null);
  assert.equal(packOutlines([{ type: 'Point', coordinates: [4.9, 52.3] } as unknown as Geometry]), null);
});

test('a worker message gets plain features, and one geometry stays one', () => {
  const [g] = unpackOutlines(packOutlines(list)!), a = { id: 1, geometry: g }, b = { id: 2, geometry: g }, other = { id: 3, geometry: list[0] };
  const seen = new Map(), one = plainFeatures([a, b, other], seen), two = plainFeatures([a], seen);
  assert.equal(one[2], other); assert.equal(two[0], one[0]); assert.equal(one[0].geometry, one[1].geometry);
  const sent = structuredClone({ one, two });
  assert.deepEqual(sent.one[0].geometry, list[0]); assert.equal(sent.two[0], sent.one[0]);
  assert.ok(isPacked(g) && !isPacked(sent.one[0].geometry) && !isPacked(null));
});
