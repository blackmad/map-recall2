import assert from 'node:assert/strict';
import test from 'node:test';
import { CELL, SIDES, cellOf, frameModel, lightFrom, sidesOf, viewScore } from './modelPicture.ts';
import { rowName, splitModelName } from './modelName.ts';

test('a description becomes a name and a line of its own', () => {
  assert.deepEqual(splitModelName('Tilanusstraat 23K, Amsterdam-Oost: 2013 block of red-brick wings, round a retained school range'), { name: 'Tilanusstraat 23K', about: '2013 block of red-brick wings, round a retained school range' });
  assert.deepEqual(splitModelName('Berlage Lyceum, Pieter Lodewijk Takstraat 33, Amsterdam (1924 Amsterdam School school in yellow brick)'), { name: 'Berlage Lyceum, Pieter Lodewijk Takstraat 33', about: '1924 Amsterdam School school in yellow brick' });
  assert.deepEqual(splitModelName('Montessori Lyceum, Van Ostadestraat 103, Amsterdam (1900 school: three tall storeys)'), { name: 'Montessori Lyceum, Van Ostadestraat 103', about: '1900 school: three tall storeys' });
  assert.deepEqual(splitModelName('Brouwersgracht 46-56'), { name: 'Brouwersgracht 46-56' });
  assert.deepEqual(splitModelName('Mama Baranka (Moeder Rots, Vondelpark)'), { name: 'Mama Baranka (Moeder Rots, Vondelpark)' });
});

test('an area is no name: the building itself leads', () => {
  assert.deepEqual(splitModelName('Oost and Centre: flats of 1978 with white window strips'), { name: 'Flats of 1978', about: 'Oost and Centre, with white window strips' });
});

test('working notes and register numbers stay out of the list', () => {
  assert.deepEqual(splitModelName('Nieuwpoortkade 2, Amsterdam-West (1939 works beside the windmill; BAG pand 0363100012090791)'), { name: 'Nieuwpoortkade 2', about: '1939 works beside the windmill' });
  assert.deepEqual(splitModelName('BAG pand 0363100012094874'), { name: 'Unnamed building' });
});

test('a row of houses gets its street and numbers', () => {
  assert.equal(rowName('Jan den Haenstraat', 'Jan den Haenstraat (haen-6-62-r1)', 'haen-6-62-r1'), 'Jan den Haenstraat 6–62');
  assert.equal(rowName('Bilderdijkstraat', 'Bilderdijkstraat (bilder-236022-167243)', 'bilder-236022-167243'), 'Bilderdijkstraat');
  assert.equal(rowName('Bilderdijkstraat', 'Bilderdijkstraat 72–82', 'bilder-164451-156126'), 'Bilderdijkstraat 72–82');
});

test('a house is tried from all sides and held whole', () => {
  const b = { min: [-3, 0, -5], max: [3, 15, 5] }, box = [[-3, 0, -5, 3, 15, 5, -3, 15, 5, 3, 0, -5]];
  assert.equal(sidesOf(box, b).length, SIDES);
  const house = frameModel(b, { azimuth: 0 });
  assert.ok(house.ortho![2] >= 7.5 && house.ortho![1] >= 3);
  assert.ok(Math.abs(house.ortho![1] / house.ortho![2] - CELL.width / CELL.height) < 1e-9);
});

test('a long row is seen from the street, a few houses at a time', () => {
  // 200 m long at 45 degrees, 10 m tall.
  const row = [[0, 0, 0, 141, 0, 141, 0, 10, 0, 141, 10, 141]], sides = sidesOf(row, { min: [0, 0, 0], max: [141, 10, 141] });
  for (const s of sides) {
    const camera = frameModel({ min: [0, 0, 0], max: [141, 10, 141] }, s), dx = camera.eye[0] - camera.target[0], dz = camera.eye[2] - camera.target[2];
    assert.ok(Math.abs(dx + dz) / Math.hypot(dx, dz) < Math.SQRT2 * Math.sin(0.4), 'looks across the row');
    assert.ok(Math.abs(camera.target[0] - camera.target[2]) < 1 && camera.ortho![1] < 20);
  }
});

test('the sun turns with the camera', () => {
  const rig = { sunDir: [0, 0.6, 0.8] as const, sun: [1, 1, 1] as const, sky: [1, 1, 1] as const, ground: [1, 1, 1] as const };
  const [x, y, z] = lightFrom(rig, Math.PI / 2).sunDir;
  assert.ok(Math.abs(x - 0.8) < 1e-9 && y === 0.6 && Math.abs(z) < 1e-9);
});

test('a front with windows scores above a blank wall of the same size', () => {
  const picture = (at: (x: number, y: number) => number) => {
    const a = new Uint8Array(20 * 20 * 4).fill(255);
    for (let y = 4; y < 20; y++) for (let x = 4; x < 16; x++) a.fill(at(x, y), (y * 20 + x) * 4, (y * 20 + x) * 4 + 3);
    return viewScore(a, 20, 20);
  };
  assert.ok(picture((x, y) => (x + y) % 4 < 2 ? 60 : 140) > picture(() => 100));
});

test('a cell knows its place on the sheet', () => assert.deepEqual(cellOf(9, 20), [1, 1, 8, 3]));
