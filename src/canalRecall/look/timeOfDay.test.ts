import assert from 'node:assert/strict';
import test from 'node:test';
import { glassViewGlsl } from './glassReflect.js';
import { TIME, TIME_LOOKS, timeLookOf, timeOfDayFrom } from './timeOfDay.js';
import { LIT, nearestLamps, StreetLights } from '../rendererShared/streetLights.js';
import { defaultPreferences, parsePreferences, rideInLight } from '../game/preferences.js';
import * as THREE from 'three';

test('day unless the address asks for another time', () => {
  assert.equal(timeOfDayFrom('?at=1,2,3'), 'day');
  assert.equal(timeOfDayFrom('?time=night&at=1'), 'night');
  assert.equal(timeOfDayFrom('?a=1&time=golden'), 'golden');
  assert.equal(timeOfDayFrom('?time=noon'), 'day');
  assert.equal(TIME, null);
  assert.equal(timeLookOf('day'), null);
});

test('the day glass has no word about lamps; the evening and night glass lights some rooms', () => {
  assert.ok(!glassViewGlsl(true, true, null).includes('cityLampOn'));
  for (const look of Object.values(TIME_LOOKS)) for (const [coherent, rooms] of [[true, true], [true, false], [false, false]] as const) {
    const text = glassViewGlsl(coherent, rooms, look);
    assert.ok(text.includes('cityLampOn') && text.includes('cityCoverL'));
    assert.ok(!/undefined|NaN/.test(text));
  }
});

test('the nearest lamps are lit, and the last gives way to the next without a jump', () => {
  const lamps = Array.from({ length: 30 }, (_, i) => ({ x: i * 12, y: 4, z: 4, ground: 0 }));
  const of = (x: number): Map<number, number> => new Map(nearestLamps(lamps, x, 0).map(p => [p.index, p.weight]));
  assert.equal(nearestLamps(lamps, 100, 0).length, LIT);
  assert.deepEqual(nearestLamps([], 0, 0), []);
  let last = of(60);
  for (let x = 60.1; x < 200; x += 0.1) {
    const now = of(x);
    for (const i of new Set([...last.keys(), ...now.keys()])) assert.ok(Math.abs((now.get(i) ?? 0) - (last.get(i) ?? 0)) < 0.06, `lamp ${i} jumps at ${x.toFixed(1)}`);
    last = now;
  }
});

test('the count of real lights never changes, so no material is built again on the way', () => {
  const s = new StreetLights(THREE, TIME_LOOKS.night), n = s.lights.length, place = (p: { x: number; y: number; z: number }) => [p.x, p.y, p.z];
  assert.equal(n, LIT);
  assert.equal(s.update(0, 0, 900, place), false);
  s.set('a', [{ x: 1, y: 2, z: 4, ground: 0 }]); s.set('b', [{ x: 5, y: 2, z: 9, ground: 0 }]);
  assert.equal(s.update(0, 0, 900, place), true);
  assert.equal(s.stats.inReach, 2); assert.equal(s.lights.length, n);
  assert.ok(s.lights[0].intensity > 0 && s.lights[2].intensity === 0);
  s.set('a', []); s.set('b', []);
  assert.equal(s.update(0, 0, 900, place), false);
  assert.ok(s.lights.every((l: { intensity: number }) => l.intensity === 0));
});

test('another light starts the same ride on a fresh page, once', () => {
  const surprise = { light: 'night', routePattern: 'surprise' } as const;
  assert.equal(rideInLight(surprise, null, undefined, '', false), '?ride=go');
  assert.equal(rideInLight(surprise, null, 'night', '', false), null);
  assert.equal(rideInLight({ ...surprise, light: 'day' }, null, 'night', '?x=1', false), '?x=1&ride=go');
  assert.equal(rideInLight({ ...surprise, routePattern: 'free' }, 'jordaan', 'day', '?at=1,2', false), '?ride=free');
  assert.equal(rideInLight(surprise, 'jordaan', 'day', '', false), '?tour=jordaan');
  assert.equal(rideInLight(surprise, null, 'day', '?time=golden', false), null, 'an address that names a light keeps it');
  assert.equal(rideInLight(surprise, null, 'day', '', true), null, 'phones stay on day');
  const zoom = { min: 0.1, max: 1.3, defaultZoom: 0.5 };
  assert.equal(defaultPreferences(zoom).light, 'day');
  assert.equal(parsePreferences({ light: 'golden' }, zoom).light, 'golden');
  assert.equal(parsePreferences({ light: 'noon' }, zoom).light, 'day');
});
