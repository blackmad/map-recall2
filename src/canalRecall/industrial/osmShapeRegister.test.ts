import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import zlib from 'node:zlib';
import { applyIndustrial, type IndustrialTable } from './industrialTable.ts';
import { osmShapeId, osmShapeKind, registerUnder, type RegisterRow } from './osmShapeRegister.ts';

const row = (uses: string[], extra: Partial<RegisterRow> = {}): RegisterRow => ({ pand: '1', year: 1961, uses, units: 1, ...extra });

test('an outline is known by its OpenStreetMap number, also in pieces', () => {
  assert.deepEqual(['w12', 'passage:w12:0', 'part:r9:1', 'NL.IMBAG.Pand.0363100012112165', 'passage:NL.IMBAG.Pand.0363100012112165:1'].map(osmShapeId), ['w12', 'w12', 'r9', null, null]);
});

test('an outline takes the building most of it stands on, or none', () => {
  assert.equal(registerUnder([{ ...row([]), pand: 'a', share: 0.2 }, { ...row([]), pand: 'b', share: 0.7 }])?.pand, 'b');
  assert.equal(registerUnder([{ ...row([]), share: 0.4 }]), null);
});

test('one wide room is a hall, desks are an office, homes keep the house grammar', () => {
  const hall = { heightM: 11, minHeightM: 0, areaM2: 10_000 };
  assert.equal(osmShapeKind(row(['bijeenkomstfunctie']), hall), 'shed');
  assert.equal(osmShapeKind(row([], { units: 0 }), hall), 'shed');
  assert.equal(osmShapeKind(row(['kantoorfunctie']), hall), 'office');
  assert.equal(osmShapeKind(row(['bijeenkomstfunctie', 'kantoorfunctie']), hall), 'office');
  assert.equal(osmShapeKind(row(['kantoorfunctie', 'woonfunctie']), hall), null);
  assert.equal(osmShapeKind(row(['bijeenkomstfunctie'], { year: 1910 }), hall), null);
  assert.equal(osmShapeKind(row([], { units: 0 }), { ...hall, areaM2: 300 }), null);
});

test('the southern RAI halls are halls built in the 1960s (ride note, 52.33924, 4.88977)', () => {
  const table = JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/industrial-buildings.json', 'utf8')) as IndustrialTable;
  const f = ['w199414695', 'w806904235', 'w548207840', 'w57861817'].map(id => ({ properties: { id } as Record<string, unknown> }));
  assert.equal(applyIndustrial(f, table), 4);
  assert.ok(f.every(x => x.properties.industrial === 'shed' && [1960, 1961].includes(Number(x.properties.constructionYear))));
});

test('the low deck before the RAI halls stands at its measured 3.8 m, not at the 9 m guess', () => {
  const tile = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/data/extracts/amsterdam/building-tiles/14/8414/5386.geojson.gz')).toString()) as { features: Array<{ properties: { id: string; height: number; heightSource?: string } }> };
  const deck = tile.features.find(f => f.properties.id === 'w1239504124')!.properties;
  assert.ok(deck.height > 3.5 && deck.height < 4 && deck.heightSource === 'ahn-dsm-p70');
});
