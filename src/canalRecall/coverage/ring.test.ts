import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import type { Ring } from './coverage';
import { insideArea, mainCentroid, ringCentroid } from './ring';

const square = (x: number, y: number, s: number): Ring => [[x, y], [x + s, y], [x + s, y + s], [x, y + s], [x, y]];

test('ringCentroid is the area centroid, either winding', () => {
  assert.deepEqual(ringCentroid(square(0, 0, 2)), [1, 1]);
  assert.deepEqual(ringCentroid([...square(0, 0, 2)].reverse()), [1, 1]);
});

test('mainCentroid takes the largest polygon of a multipolygon', () => {
  assert.deepEqual(mainCentroid([[square(10, 10, 1)], [square(0, 0, 4)]]), [2, 2]);
  assert.equal(mainCentroid([]), null);
});

test('insideArea goes by the main centroid', () => {
  const area = [square(0, 0, 10)];
  assert.equal(insideArea([[square(8, 8, 4)]], area), false); // centroid (10, 10): on the edge, outside
  assert.equal(insideArea([[square(7, 7, 4)]], area), true); // centroid (9, 9)
  assert.equal(insideArea([[square(20, 20, 1)], [square(1, 1, 3)]], area), true);
});

// The published ring: named places on each side of the A10.
const ring = (JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, '../../../public/data/extracts/amsterdam/coverage-v1/a10-ring.json'), 'utf8')) as { geometry: { coordinates: Ring[] } }).geometry.coordinates;
const at = (lng: number, lat: number) => insideArea([[square(lng - 0.0005, lat - 0.0005, 0.001)]], ring);

test('the A10 ring holds the centre, the Pijp, Oud-West, Oost and Noord south of the ring', () => {
  for (const [name, lng, lat] of [['Dam', 4.8932, 52.3731], ['De Pijp', 4.8936, 52.3546], ['Oud-West', 4.8695, 52.3667], ['Dapperbuurt', 4.9275, 52.3634], ['Van der Pekbuurt', 4.9060, 52.3880], ['Westerpark', 4.8770, 52.3870], ['Tuindorp Oostzaan', 4.8900, 52.4060]] as const) assert.ok(at(lng, lat), name);
});

test('the A10 ring leaves out Nieuw-West, Zuidoost, Buitenveldert, Noord past Ringweg-Noord and IJburg', () => {
  for (const [name, lng, lat] of [['Osdorp', 4.8000, 52.3600], ['Bijlmer', 4.9600, 52.3150], ['Buitenveldert', 4.8750, 52.3290], ['Kadoelen, past Ringweg-Noord', 4.8850, 52.4330], ['IJburg', 5.0000, 52.3550], ['Slotervaart west', 4.8250, 52.3500]] as const) assert.ok(!at(lng, lat), name);
});

// The published views: the page's a10/ file holds the ring's buurten only; the whole-city file every other reader uses
// keeps them all (explorer looks, the designs page and the house-line scripts read it).
const EXTRACT = path.resolve(import.meta.dirname, '../../../public/data/extracts/amsterdam/coverage-v1');
const codes = (file: string) => new Set((JSON.parse(fs.readFileSync(path.join(EXTRACT, file), 'utf8')) as { features: { properties: { code: string } }[] }).features.map(f => f.properties.code));
test('the coverage page view is the ring; the whole-city file is untouched', { skip: !fs.existsSync(path.join(EXTRACT, 'a10/buurten.json')) && 'no a10 view' }, () => {
  const city = codes('buurten.json'), ring = codes('a10/buurten.json');
  assert.ok(city.size > 500, `whole city ${city.size}`);
  assert.ok(ring.size > 300 && ring.size < city.size, `ring ${ring.size}`);
  for (const c of ring) assert.ok(city.has(c), c);
  for (const c of ['AA01', 'EQ01', 'MM06', 'NC03']) assert.ok(ring.has(c), `${c} inside`);
  for (const c of ['FK05']) assert.ok(!ring.has(c) && city.has(c), `${c} outside the ring, still in the city file`);
});
