// Run: node --import tsx --test src/canalRecall/rendererShared/knownGround.test.ts
import assert from 'node:assert/strict';
import test from 'node:test';
import { GroundHeights, LeftOutWait, onKnownGround } from './knownGround';

test('things wait for the ground under them, and all stand in a flat world', () => {
  const things = [{ lng: 4.78, lat: 52.36 }, { lng: 4.9, lat: 52.37 }];
  assert.deepEqual(onKnownGround(things, ([lng]) => (lng < 4.8 ? undefined : 0)), [things[1]], 'a known height of 0 counts');
  assert.deepEqual(onKnownGround(things, () => null), []);
  assert.deepEqual(onKnownGround(things, null), things);
});

test('LeftOutWait: things left out ask again until their ground is there, and only then', () => {
  let loaded = false;
  const base = ([lng]: [number, number]) => (lng < 1 || loaded ? 0.5 : undefined);
  const all = Array.from({ length: 500 }, (_, i) => ({ lng: i < 100 ? 0 : 2, lat: 0 })), wait = new LeftOutWait();
  wait.note(all, onKnownGround(all, base), base);
  assert.equal(wait.arrived(base), false);
  loaded = true;
  assert.equal(wait.arrived(base), true);
  wait.clear(); wait.note(all, onKnownGround(all, base), base);
  assert.equal(wait.arrived(base), false);
  assert.equal(wait.arrived(null), false);
});

test('GroundHeights: a known height is asked once until the ground changes, an unknown one every time', () => {
  let asked = 0, level: number | undefined;
  const thing = { lng: 4.9, lat: 52.37 }, heights = new GroundHeights(), at = () => heights.at(thing, () => { asked++; return level; });
  assert.equal(at(), undefined); assert.equal(at(), undefined); assert.equal(asked, 2);
  level = 0;
  assert.equal(at(), 0); assert.equal(at(), 0); assert.equal(asked, 3, 'a known height of 0 counts');
  level = 1; heights.reset();
  assert.equal(at(), 1);
});
