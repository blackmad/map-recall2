import assert from 'node:assert/strict';
import test from 'node:test';
import { cityById } from './cities.ts';
import { FREE_RIDE_START_KEY, FREE_RIDE_START_ROTATION, freeRideGpsStart, freeRideRotation, nextFreeRideStart } from './freeRideStart.ts';

function memory() {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => { data.set(k, v); }, data };
}

const amsterdam = cityById('amsterdam');

test('every Amsterdam rotation id is a curated place', () => {
  const ids = new Set(amsterdam.curatedPois.map(poi => poi.id));
  for (const id of FREE_RIDE_START_ROTATION) assert.ok(ids.has(id), id);
});

test('consecutive free rides start at different places and cycle through the rotation', () => {
  const store = memory();
  const seen = Array.from({ length: FREE_RIDE_START_ROTATION.length + 1 }, () => nextFreeRideStart(amsterdam.curatedPois, store)!.id);
  assert.deepEqual(seen.slice(0, -1), [...FREE_RIDE_START_ROTATION]);
  assert.equal(seen.at(-1), FREE_RIDE_START_ROTATION[0]);
});

test('a city without the rotation ids rotates through its own places', () => {
  const pois = [{ id: 'a', name: 'A', lat: 0, lng: 0 }, { id: 'b', name: 'B', lat: 0, lng: 0 }];
  assert.deepEqual(freeRideRotation(pois).map(p => p.id), ['a', 'b']);
  const store = memory();
  assert.equal(nextFreeRideStart(pois, store)!.id, 'a');
  assert.equal(nextFreeRideStart(pois, store)!.id, 'b');
});

test('a corrupt or missing store still gives a start', () => {
  const store = memory();
  store.data.set(FREE_RIDE_START_KEY, 'garbage');
  assert.equal(nextFreeRideStart(amsterdam.curatedPois, store)!.id, FREE_RIDE_START_ROTATION[0]);
  assert.equal(nextFreeRideStart(amsterdam.curatedPois, null)!.id, FREE_RIDE_START_ROTATION[0]);
  assert.equal(nextFreeRideStart([], memory()), null);
});

test('a GPS fix inside the city is the start; outside it is not', () => {
  const dam = freeRideGpsStart({ lat: 52.3731, lng: 4.8926 }, amsterdam.geocodeViewbox);
  assert.equal(dam?.id, 'here');
  assert.equal(freeRideGpsStart({ lat: 51.5072, lng: -0.1276 }, amsterdam.geocodeViewbox), null);
  assert.equal(freeRideGpsStart(null, amsterdam.geocodeViewbox), null);
  assert.equal(freeRideGpsStart({ lat: Number.NaN, lng: 4.9 }, amsterdam.geocodeViewbox), null);
});
