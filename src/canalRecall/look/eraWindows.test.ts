// Window shape by building period (`?eraWindows`). node --import tsx --test <this file>
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ERA_SHAPE, ERA_WINDOWS_DEFAULT, eraColumns, eraPreset, eraWindowsOn } from './eraWindows.js';

const g = globalThis as { __canalRecallEraWindows?: boolean };
g.__canalRecallEraWindows = false;
const offUrl = '../bayLook.ts?eraOff', onUrl = '../bayLook.ts?eraOn';
const off = await import(offUrl) as typeof import('../bayLook.js');
g.__canalRecallEraWindows = true;
const on = await import(onUrl) as typeof import('../bayLook.js');
delete g.__canalRecallEraWindows;

test('flag: the default, the URL and the global', () => {
  assert.equal(eraWindowsOn(''), ERA_WINDOWS_DEFAULT);
  assert.equal(eraWindowsOn('?eraWindows=0'), false);
  assert.equal(eraWindowsOn('?eraWindows=1'), true);
});

test('the atlas keeps its layers, and only pre-1945 generic presets change', () => {
  assert.equal(on.BAY_LAYER_COUNT, off.BAY_LAYER_COUNT);
  const changed = new Set<string>();
  for (const e of on.BAY_ENTRIES) if (JSON.stringify(on.bayPreset(e.archetype, e.style)) !== JSON.stringify(off.bayPreset(e.archetype, e.style))) changed.add(e.archetype);
  assert.deepEqual([...changed].sort(), ['c19', 'canal', 'school']);
});

test('a house picks the same preset on and off', () => {
  for (const year of [1700, 1895, 1925, 1960]) for (let i = 0; i < 100; i++) {
    const id = `03631000121${String(i).padStart(5, '0')}`;
    assert.equal(on.bayLookFor(id, year, 14, 'photo', 'quiet').style, off.bayLookFor(id, year, 14, 'photo', 'quiet').style);
  }
});

test('19th-century windows get narrower, canal windows larger; one-window and assembly cells stay', () => {
  const base = { windows: 2 } as never;
  assert.equal(eraPreset('c19', 0, { ...(base as object), openingOccupancy: 0.66 } as never as Parameters<typeof eraPreset>[2]).openingOccupancy, ERA_SHAPE.c19.occupancy);
  assert.equal(eraPreset('c19', 0, { ...(base as object), openingOccupancy: 0.5 } as never as Parameters<typeof eraPreset>[2]).openingOccupancy, 0.5);
  assert.equal(eraPreset('canal', 0, base as Parameters<typeof eraPreset>[2]).openingOccupancy, ERA_SHAPE.canal.occupancy);
  assert.ok(eraPreset('canal', 0, { windows: 2, shutters: true } as never as Parameters<typeof eraPreset>[2]).openingOccupancy! < ERA_SHAPE.canal.occupancy, 'shutters keep room to fold back');
  const one = { windows: 1 } as never as Parameters<typeof eraPreset>[2];
  assert.equal(eraPreset('canal', 0, one), one);
  assert.equal(eraPreset('modern', 0, base as Parameters<typeof eraPreset>[2]), base);
});

test('columns for a front no read house resembles follow the period pitch', () => {
  assert.equal(eraColumns('c19', 12.2), 6);
  assert.equal(eraColumns('canal', 1), 1);
  // A 3 m corner wall takes two narrow windows, not one squat one.
  assert.equal(eraColumns('c19', 3), 2);
  assert.equal(eraColumns('c19', 2.7), 2);
  assert.equal(eraColumns('c19', 2.2), 1);
  // A copied count stays when its pitch is one real fronts have; four columns on the 16.25 m Bestseller front do not.
  assert.equal(eraColumns('c19', 7.5, 3), 3);
  assert.equal(eraColumns('c19', 16.25, 4), 8);
  assert.equal(eraColumns('postwar', 12), null);
});
