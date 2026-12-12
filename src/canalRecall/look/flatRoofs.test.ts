import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { FLAT_ROOFS_DEFAULT, flatRoofsEnabled, resetFlatRoofs } from './flatRoofs.ts';
import { decorateRoof } from '../roofMesh.ts';
import { wallTopHeightM } from '../threeBuildingMesh.ts';
import { meshBuildingFor } from '../threeBuildingFeatures.ts';
import { resetRunDesignFlag } from './runDesign.ts';

afterEach(() => { resetFlatRoofs(); resetRunDesignFlag(); });

const ring = [[0, 0], [8, 0], [8, 16], [0, 16], [0, 0]].map(([x, y]) => [4.9 + x / 68_000, 52.37 + y / 110_540]);
const house = (id: string, extra: Record<string, unknown> = {}) => ({ type: 'Feature' as const,
  properties: { id, height: 16, minHeight: 0, facade: 'school-priorBrickRed', facadeStyle: 'school', constructionYear: 1910, roofShape: 'flat', ...extra },
  geometry: { type: 'Polygon', coordinates: [ring] } });
const decorate = (f: ReturnType<typeof house>, on: boolean) => { resetFlatRoofs(on); return decorateRoof(f) as { type: "Feature"; properties: Record<string, unknown>; geometry: unknown }; };

test('flag: on by default; off through URL, env and the page global', () => {
  assert.equal(FLAT_ROOFS_DEFAULT, true);
  assert.equal(flatRoofsEnabled(null, null), true);
  assert.equal(flatRoofsEnabled('', ''), true);
  assert.equal(flatRoofsEnabled('?flatRoofs=0', null), false);
  assert.equal(flatRoofsEnabled('?flatRoofs=1', '0'), true);
  assert.equal(flatRoofsEnabled(null, '0'), false);
  const g = globalThis as { __canalRecallFlatRoofs?: boolean };
  g.__canalRecallFlatRoofs = false;
  try { assert.equal(flatRoofsEnabled(), false); assert.equal(flatRoofsEnabled('?flatRoofs=1'), true); } finally { delete g.__canalRecallFlatRoofs; }
  assert.equal(flatRoofsEnabled(), true);
});

test('on: a tagged pand the dice would pitch keeps its flat lid and its wall at the tile height', () => {
  let pitched = 0;
  for (let i = 0; i < 40; i++) {
    const f = house(`t${i}`), off = decorate(f, false), on = decorate(f, true);
    if (!off.properties.roofPlanned || off.properties.roofShape === 'parapet') { assert.deepEqual(on, off, 'a dice flat or parapet is the same on and off'); continue; }
    pitched++;
    assert.ok(wallTopHeightM(off.properties) < 16, 'off: the wall stops at the dice roof eaves');
    assert.equal(on, f, 'on: left as the tile states it');
    assert.equal(on.properties.roofShape, 'flat');
    assert.equal(meshBuildingFor(on as never, 'photo')?.roof?.plan ?? null, null, 'the mesh draws no roof plan: the flat lid');
    assert.ok(meshBuildingFor(off as never, 'photo')?.roof?.plan, 'off: the mesh draws the dice roof');
    assert.equal(wallTopHeightM(on.properties), 16);
  }
  assert.ok(pitched > 10, `the school dice pitch most of them (${pitched})`);
});

test('on: a run seed does not overrule the tag', () => {
  resetRunDesignFlag(true);
  for (let i = 0; i < 20; i++) {
    const f = house(`r${i}`, { wallRun: 'run-a' }), on = decorate(f, true);
    assert.ok(!on.properties.roofPlanned || on.properties.roofShape === 'parapet', `${i}: ${String(on.properties.roofShape)}`);
  }
});

test('on: stronger sources still win (register or HouseSpec gable, stated eaves)', () => {
  for (let i = 0; i < 10; i++) {
    const g = house(`g${i}`, { monumentGable: 'step', facadeStyle: 'canal', facade: 'canal-priorBrickRed' });
    assert.deepEqual(decorate(g, true), decorate(g, false), 'a monument gable outranks the flat tag');
    assert.equal(decorate(g, true).properties.roofPlanned, true);
  }
  const e = house('e', { roofEavesHeightM: 12 });
  assert.equal(decorate(e, true), e);
  assert.equal(wallTopHeightM(decorate(e, true).properties), 12);
});

test('untagged and other tags: identical on and off', () => {
  for (let i = 0; i < 30; i++) for (const roofShape of ['', undefined, 'gabled', 'skillion']) {
    const f = house(`u${i}`, { roofShape });
    assert.deepEqual(decorate(f, true), decorate(f, false));
  }
});

test('Overtoom 0363100012062028 (note 14061b55): school roof at 11.7 m off, the 18.2 m wall on', () => {
  const tile = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../../../public/data/extracts/amsterdam/building-tiles/14/8413/5385.geojson.gz', import.meta.url))).toString());
  const raw = tile.features.find((f: { properties: { id: string } }) => f.properties.id.endsWith('0363100012062028'));
  assert.equal(raw.properties.roofShape, 'flat');
  assert.equal(raw.properties.height, 18.2);
  // The facade the game's chain gives it (scripts/look/blank-walls-census.ts --pands: school-priorBrickRed).
  const f = { ...raw, properties: { ...raw.properties, facade: 'school-priorBrickRed', facadeStyle: 'school', constructionYear: 1912 } };
  const off = decorate(f, false), on = decorate(f, true);
  assert.equal(off.properties.roofShape, 'school');
  assert.ok(Math.abs(wallTopHeightM(off.properties) - 11.7) < 0.05, `off wall top ${wallTopHeightM(off.properties)}`);
  assert.equal((on.properties as Record<string, unknown>).roofPlanned, undefined);
  assert.equal(wallTopHeightM(on.properties), 18.2);
});
