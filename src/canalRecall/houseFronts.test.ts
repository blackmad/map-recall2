// The front points of houses that stood too high (houseFronts.ts; notes 8a237b91, 3a27386d, Hazenstraat).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { applyHouseFronts, HOUSE_FRONTS_FILE, houseFrontsEnricher, isHouseFronts, type HouseFronts } from './houseFronts.ts';

const TABLE = JSON.parse(readFileSync(`public/data/extracts/amsterdam/${HOUSE_FRONTS_FILE}`, 'utf8')) as HouseFronts;

test('the table holds the raised houses of the Hazenstraat, with points in Amsterdam', () => {
  assert.ok(isHouseFronts(TABLE));
  for (const id of ['0363100012170200', '0363100012170201']) assert.ok(TABLE.buildings[id], id);
  for (const [id, at] of Object.entries(TABLE.buildings)) {
    assert.ok(/^\d{16}$/.test(id) && at.length >= 2 && at.length % 2 === 0, id);
    for (let i = 0; i < at.length; i += 2) assert.ok(at[i] > 4.7 && at[i] < 5.1 && at[i + 1] > 52.2 && at[i + 1] < 52.5, id);
  }
});
test('a listed house gets its front points, another keeps its properties', async () => {
  const make = () => [{ properties: { id: 'NL.IMBAG.Pand.1' } as Record<string, unknown> }, { properties: { id: 'NL.IMBAG.Pand.2' } as Record<string, unknown> }], t: HouseFronts = { version: 1, buildings: { 1: [4, 52, 5, 53] } };
  const a = make();
  assert.equal(applyHouseFronts(a, t), 1);
  assert.deepEqual(a.map(f => f.properties.frontAt), [[[4, 52], [5, 53]], undefined]);
  const none = await houseFrontsEnricher('x', async () => { throw new Error('404'); })({ z: 14, x: 0, y: 0 }, undefined as never);
  assert.equal(none, undefined);
});
