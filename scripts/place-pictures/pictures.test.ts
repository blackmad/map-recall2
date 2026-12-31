import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxOf, insideOf } from './draw.ts';
import { BARE, listPlaces, middleOf } from './places.ts';
import { layOut, nearbyOrder, outlined } from './sheet.ts';

test('a building stands alone; a bridge, canal, street, square or park keeps its piece of ground', () => {
  const { places, without } = listPlaces(process.cwd());
  assert.ok(places.length > 2500, String(places.length));
  for (const place of places) assert.equal(place.shows, place.kind === 'building' || place.kind === 'landmark' ? 'alone' : 'tile', place.id);
  assert.deepEqual(places.find(p => p.id === 'building_nl_leidsegracht-106')?.buildings, ['NL.IMBAG.Pand.0363100012168778']);
  // A street known only by its name, and a water: they stand in the middle of the pieces of that name.
  const street = places.find(p => p.id === 'street-knowledge:karel van het revebrug'), water = places.find(p => p.id === 'water-knowledge:wismargracht');
  assert.ok(street?.kind === 'street' && street.line && water?.kind === 'water' && water.line);
  assert.ok(without.length < 10 + BARE.size && without.every(w => w.why));
  assert.equal(new Set(places.map(p => p.id)).size, places.length);
});

test('the middle of a street in pieces lies on its longest piece', () => {
  const middle = middleOf([[[4.9, 52.37], [4.9, 52.3701]], [[4.8, 52.37], [4.8, 52.38]]]);
  assert.equal(middle?.at[0], 4.8);
  assert.ok(Math.abs(middle!.at[1] - 52.375) < 1e-9);
  assert.equal(middleOf([[[4.9, 52.37]]]), null);
});

test('one house of a row is kept with what sticks out of its front', () => {
  const house: [number, number][] = [[0, 0], [5, 0], [5, 10], [0, 10], [0, 0]];
  assert.ok(insideOf(house, 2, 5, 1.1));
  assert.ok(insideOf(house, 2, -1, 1.1), 'its steps');
  assert.ok(!insideOf(house, 8, 5, 1.1), 'the neighbour');
});

test('the black line goes round the picture and leaves the picture as it is', () => {
  const size = 21, rgba = new Uint8Array(size * size * 4), at = (x: number, y: number) => (y * size + x) * 4;
  for (let y = 8; y < 13; y++) for (let x = 8; x < 13; x++) rgba.set([200, 100, 50, 255], at(x, y));
  const out = outlined(rgba, size, size);
  assert.deepEqual([...out.subarray(at(10, 10), at(10, 10) + 4)], [200, 100, 50, 255]);
  assert.deepEqual([...out.subarray(at(6, 10), at(6, 10) + 4)], [17, 17, 17, 255]);
  assert.equal(out[at(1, 10) + 3], 0);
  assert.deepEqual(boxOf(rgba, size, size), { x0: 8, y0: 8, x1: 12, y1: 12 });
});

test('pictures on a sheet never overlap and stay on it', () => {
  const pictures = Array.from({ length: 29 }, (_, i) => ({ id: `p${i}`, width: 40 + i * 7 % 60, height: 30 + i * 13 % 80 }));
  const { placed, sheets } = layOut(pictures, 12);
  assert.equal(sheets.length, 3);
  for (const a of placed) {
    assert.ok(a.x + a.width <= sheets[a.sheet].width && a.y + a.height <= sheets[a.sheet].height);
    for (const b of placed) if (a !== b && a.sheet === b.sheet) {
      assert.ok(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y, `${a.id} ${b.id}`);
    }
  }
});

test('places next door come next to each other', () => {
  const order = nearbyOrder([{ n: 1, at: [4.88, 52.37] }, { n: 2, at: [4.95, 52.33] }, { n: 3, at: [4.8801, 52.3701] }] as { n: number; at: [number, number] }[]).map(p => p.n);
  assert.equal(Math.abs(order.indexOf(1) - order.indexOf(3)), 1);
});
