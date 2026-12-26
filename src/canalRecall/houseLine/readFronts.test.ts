// Balconies and dormers read from street photos (`?readFronts`). node --import tsx --test <this file>
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { extraUsage } from '../facadeExtras.js';
import { buildFeatureChunk, ORIGIN } from '../threeBuildingFeatures.js';
import { withHouseSpecCrown } from '../houseSpec/decorate.js';
import { packIds } from '../look/packedIds.js';
import { planBuildingRoof } from '../roofMesh.js';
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

test('a row reading fills in what the house itself has not said', () => {
  const pand = (n: number) => `036310001200000${n}`, f = (n: number) => ({ properties: { id: `NL.IMBAG.Pand.${pand(n)}` } as Record<string, unknown> });
  const [bay, balcony, bare, own, other] = [1, 2, 3, 4, 5].map(f);
  const rows = { bays: packIds([pand(1), pand(4)]), balconies: packIds([pand(2)]), both: '', bare: packIds([pand(3)]) };
  assert.equal(applyReadFronts([bay, balcony, bare, own, other], { version: 1, source: '', rows, ids: { [`NL.IMBAG.Pand.${pand(4)}`]: { b: [2], d: true } } }), 4);
  assert.deepEqual([bay.properties.readBay, bay.properties.readBalconies], [true, []]);
  assert.deepEqual([balcony.properties.readBay, balcony.properties.readBalconies], [false, [1, 2, 3, 4, 5, 6]]);
  assert.deepEqual([bare.properties.readBay, bare.properties.readBalconies], [false, []]);
  assert.deepEqual([own.properties.readBay, own.properties.readBalconies, own.properties.roofDormer], [true, [2], true]);
  assert.equal(other.properties.readBay, undefined);
});

test('mesh: a read bay window stands clear of the balconies, and a row seen without one draws none', () => {
  const dress = (id: string, style: 'school' | 'c19', readBay?: boolean, readBalconies?: number[]) => {
    const h = house(id, readBalconies), used = new Set<string>(), xs: Record<string, number[]> = {};
    Object.assign(h.properties, style === 'school' ? { facade: 'school-priorBrickBrown', facadeStyle: 'school', constructionYear: 1925 } : {}, readBay === undefined ? {} : { readBay });
    const prev = { built: extraUsage.built, record: extraUsage.record };
    try {
      extraUsage.built = (part, _, tris) => { for (const t of tris) for (const p of t.p) (xs[part] ??= []).push(p[0]); };
      extraUsage.record = (_, u) => { for (const part of u) used.add(part); };
      buildFeatureChunk([h] as never, 'photo', 'extras', new Float32Array([-10, 5, 30, 5]));
    } finally { Object.assign(extraUsage, prev); }
    return { used, xs };
  };
  const ids = Array.from({ length: 24 }, (_, i) => `NL.IMBAG.Pand.read-${i}`);
  for (const style of ['school', 'c19'] as const) {
    assert.ok(ids.every(id => dress(id, style, true, []).used.has('read-bay')), style);
    assert.ok(ids.every(id => { const { used } = dress(id, style, false, []); return !['read-bay', 'bay-window', 'oriel'].some(part => used.has(part)); }), style);
    assert.ok(ids.every(id => dress(id, style, false, [1, 2, 3]).used.has('iron-balconies')), style);
    const { xs } = dress(ids[0], style, true, [1, 2, 3]);
    if (xs['iron-balconies']) assert.ok(Math.min(...xs['iron-balconies']) > Math.max(...xs['read-bay']) || Math.max(...xs['iron-balconies']) < Math.min(...xs['read-bay']), style);
  }
});

test('counted panes are stamped on a house nothing else was read of', () => {
  const id = '0363100012176488', f = { properties: { id: `NL.IMBAG.Pand.${id}` } as Record<string, unknown> };
  applyReadFronts([f], { version: 1, source: '', ids: {}, panes: { six: packIds([id]) } });
  assert.equal(f.properties.readPaneCells, 'six');
});

test('a gable seen on a photo is drawn over the register and its gate, not over a hand-made front', () => {
  const id = '0363100012176488', f = { properties: { id: `NL.IMBAG.Pand.${id}`, monumentGable: 'cornice' } as Record<string, unknown> };
  applyReadFronts([f], { version: 1, source: '', ids: {}, gables: { bell: packIds([id]) } });
  assert.equal(f.properties.readGable, 'bell');
  assert.deepEqual([withHouseSpecCrown(f).properties.monumentGable, withHouseSpecCrown(f).properties.historicGable], ['bell', 'cornice']);
  const hand: { properties: Record<string, unknown> } = { properties: { ...f.properties, houseSpec: { gable: 'neck', src: { gable: 'author' } } } };
  assert.equal(withHouseSpecCrown(hand).properties.monumentGable, 'neck');
});

test('a described gable stands on a house 3.1 m wide', () => {
  const ring = [[0, 0], [3.1, 0], [3.1, 9], [0, 9]] as Array<[number, number]>;
  assert.equal(planBuildingRoof('x', 'canal', 11, 0, ring, undefined, 1700, 'neck')?.gable, 'neck');
  assert.equal(planBuildingRoof('x', 'canal', 11, 0, ring, undefined, 1700), null);
});
