import assert from 'node:assert/strict';
import test from 'node:test';
import { entranceBay, entranceRun } from './officeEntrance.js';
import { buildChunk } from './threeBuildingMesh.js';
import { ORIGIN, meshBuildingFor } from './threeBuildingFeatures.js';

test('the entrance goes on the longest wall of the nearest street, not on a longer one far back', () => {
  const run = (lenM: number, streetM: number, street = true) => ({ lenM, streetM, street });
  assert.equal(entranceRun([run(16, 12), run(60, 14), run(80, 60), run(90, 5, false)]), 1);
  assert.equal(entranceRun([run(2, 5), run(20, 40)]), 1, 'a stub of wall has no room');
  assert.equal(entranceRun([run(20, 5, false)]), -1);
  assert.equal(entranceRun([run(20, Infinity), run(30, Infinity)]), 1, 'no street data: the longest');
});

test('the entrance stands in the middle bay that can carry one', () => {
  assert.equal(entranceBay(9, () => true), 4);
  assert.equal(entranceBay(9, b => b < 3), 2);
  assert.equal(entranceBay(3, () => false), null);
});

const kx = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), ky = 110_540;
const at = (x: number, y: number): [number, number] => [ORIGIN.lng + x / kx, ORIGIN.lat + y / ky];
/** An L-shaped 60 x 40 m block with a street along two sides: every wall on them used to get its doors. */
function doorCells(industrial?: string): number {
  const ring = [[0, 0], [60, 0], [60, 40], [40, 40], [40, 16], [0, 16], [0, 0]].map(([x, y]) => at(x, y));
  const b = meshBuildingFor({ type: 'Feature', properties: { id: 'NL.IMBAG.Pand.0363100099990011', height: 14, minHeight: 0, constructionYear: 1975, facade: 'modern|x', facadeStyle: 'modern', ...(industrial ? { industrial } : {}) }, geometry: { type: 'Polygon', coordinates: [ring] } } as never, 'photo')!;
  const streets = Float32Array.from([-20, -10, 80, -10, 72, -20, 72, 60]);
  // Two triangles a door cell.
  return (buildChunk([b], ORIGIN, 'walls', streets).kinds?.door ?? 0) / 2;
}
test('an office block on two streets draws one entrance; a block of flats keeps its stair doors', () => {
  assert.equal(doorCells('office'), 1);
  assert.ok(doorCells() > 1);
});
