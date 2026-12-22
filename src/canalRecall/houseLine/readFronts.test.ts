// Balconies and dormers read from street photos (`?readFronts`). node --import tsx --test <this file>
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { extraUsage } from '../facadeExtras.js';
import { buildFeatureChunk, ORIGIN } from '../threeBuildingFeatures.js';
import { applyReadFronts, balconyStoreys, isReadFrontsTable, READ_FRONTS_DEFAULT, readFrontsEnricher, readFrontsOn } from './readFronts.js';

test('flag, and rows to storeys', () => {
  assert.equal(readFrontsOn(''), READ_FRONTS_DEFAULT);
  assert.equal(readFrontsOn('?readFronts=0'), false);
  assert.deepEqual(balconyStoreys([0, 1, 2, 9], 3), [0, 1]);
});

test('stamps only what was read, and a missing table changes nothing', async () => {
  const f = (id: string) => ({ properties: { id } as Record<string, unknown> });
  const a = f('a'), b = f('b'), c = f('c');
  assert.equal(applyReadFronts([a, b, c], { version: 1, source: '', ids: { a: { b: [1], d: true }, b: { b: null, d: false } } }), 2);
  assert.deepEqual([a.properties.readBalconies, a.properties.roofDormer], [[1], true]);
  assert.deepEqual([b.properties.readBalconies, b.properties.roofDormer], [undefined, false]);
  assert.deepEqual(c.properties, { id: 'c' });
  assert.equal(await readFrontsEnricher('x', async () => null)({ z: 14, x: 0, y: 0 }, new AbortController().signal), undefined);
});

test('the published table', () => {
  const t: unknown = JSON.parse(readFileSync(new URL('../../../public/data/extracts/amsterdam/read-fronts.json', import.meta.url), 'utf8'));
  assert.ok(isReadFrontsTable(t));
  assert.ok(Object.keys(t.ids).length >= 1173);
  assert.ok(Object.keys(t.ids).every(id => /^NL\.IMBAG\.Pand\.0363\d{12}$/.test(id)));
});

// Four storeys, 6 m wide, the street in front.
const kx = 111320 * Math.cos(ORIGIN.lat * Math.PI / 180);
const house = (id: string, readBalconies?: number[]) => ({ type: 'Feature' as const, properties: { id, height: 15, minHeight: 0, facade: 'c19-priorBrickRed', facadeStyle: 'c19', constructionYear: 1895, ...(readBalconies ? { readBalconies } : {}) },
  geometry: { type: 'Polygon', coordinates: [[[0, 0], [0, -10], [6, -10], [6, 0], [0, 0]].map(([x, y]) => [ORIGIN.lng + x / kx, ORIGIN.lat + y / 110540])] } });
const balconies = (id: string, rows?: number[]) => {
  const prev = extraUsage.record; let drawn = false;
  try { extraUsage.record = (_, used) => { drawn ||= used.includes('iron-balconies'); }; buildFeatureChunk([house(id, rows)] as never, 'photo', 'extras', new Float32Array([-10, 5, 30, 5])); return drawn; }
  finally { extraUsage.record = prev; }
};

test('mesh: a read with balconies draws them on every house, a read without draws none, no read keeps the dice', () => {
  const ids = Array.from({ length: 24 }, (_, i) => `NL.IMBAG.Pand.read-${i}`), count = (rows?: number[]) => ids.filter(id => balconies(id, rows)).length;
  assert.equal(count([1, 2, 3]), ids.length);
  assert.equal(count([]), 0);
  const dice = count(); assert.ok(dice > 0 && dice < ids.length, `dice ${dice}`);
});

test('mesh: the balconies hang on the read rows, one stack, with no diced erker over them', () => {
  const read = (rows: number[]) => {
    const prev = { built: extraUsage.built, record: extraUsage.record }; const z: number[] = []; let used: readonly string[] = [];
    try {
      extraUsage.built = (id, _, tris) => { if (id === 'iron-balconies') for (const t of tris) for (const p of t.p) z.push(p[2]); };
      extraUsage.record = (c, u) => { if (c.streetSide) used = u; };
      buildFeatureChunk([house('NL.IMBAG.Pand.read-1', rows)] as never, 'photo', 'extras', new Float32Array([-10, 5, 30, 5]));
    } finally { Object.assign(extraUsage, prev); }
    return { low: Math.min(...z), high: Math.max(...z), n: z.length, used };
  };
  const one = read([1]), three = read([1, 2, 3]), top = read([3]);
  assert.equal(three.n, 3 * one.n);
  assert.ok(Math.abs(three.low - one.low) < 1e-6 && Math.abs(three.high - top.high) < 1e-6 && top.low > one.high);
  assert.ok(!three.used.includes('bay-window') && !three.used.includes('oriel'));
});
