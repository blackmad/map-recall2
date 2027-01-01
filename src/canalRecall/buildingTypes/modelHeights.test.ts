import assert from 'node:assert/strict';
import test from 'node:test';
import {wallTopHeightM} from '../threeBuildingMesh.ts';
import {buildFeatureChunk} from '../threeBuildingFeatures.ts';
import {applyModelHeights} from './modelHeights.ts';

// two houses of 6 by 10 m side by side: the right one is the low model's plain body
const ring = (x: number) => [[x, 0], [x + 6, 0], [x + 6, 10], [x, 10], [x, 0]].map(([u, v]) => [4.9 + u / 68_000, 52.37 + v / 111_320]);
const house = (id: string, x: number) => ({type: 'Feature', properties: {id: `NL.IMBAG.Pand.${id}`, height: 8, minHeight: 0} as Record<string, unknown>, geometry: {type: 'Polygon', coordinates: [ring(x)]}});
const table = (wall: number) => ({version: 1 as const, walls: {'0363100000000002': wall}});
const triangles = (wall?: number) => {
  const two = [house('0363100000000001', 0), house('0363100000000002', 6)];
  if (wall !== undefined) applyModelHeights(two, table(wall));
  const chunk = buildFeatureChunk(two as never, 'photo' as never, 'walls');
  return chunk.ranges.filter(r => r.id === two[0].properties.id).reduce((n, r) => n + r.count, 0);
};

test('the plain body ends at the wall of a lower model, and stays as it is under a model about as high', () => {
  const [low, high] = [house('0363100000000002', 0), house('0363100000000002', 0)];
  applyModelHeights([low], table(4.3)); applyModelHeights([high], table(7.7));
  assert.equal(wallTopHeightM(low.properties), 4.3);
  assert.equal(wallTopHeightM(high.properties), 8);
});
test('the house next to a low model gets its side wall back', () => {
  assert.ok(triangles(4.3) > triangles(), 'a wall above the model');
  assert.equal(triangles(7.7), triangles(), 'none where the model is as high');
});
