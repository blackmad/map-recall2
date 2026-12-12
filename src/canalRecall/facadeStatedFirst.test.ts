import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ExtraSink, EXTRA_BUDGET, buildingWallExtras, extraUsage, type ExtraContext } from './facadeExtras.js';

// Weteringschans 0363100012171192 (lane WG step 3): four door-allowed walls; two short ones dressed first and spent the
// building budget, so the stated bands never reached the 6.3 m front. Stated parts now dress on every wall first.
const wall = (key: string, len: number, over: Partial<ExtraContext> = {}): ExtraContext => ({
  id: 'NL.IMBAG.Pand.0363100012171192', style: 'c19', period: 'c19', wallKey: key, f: { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1, len }, base: 0, top: 14.6,
  layout: { bays: Math.max(1, Math.round(len / 2.1)), bayWidthM: len / Math.max(1, Math.round(len / 2.1)), groundM: 5.28, storeys: 2, storeyM: 4.09, doorBays: [0] },
  wallHex: '#3e3632', accentHex: '#ffffff', groundLevel: true, streetSide: true, ...over,
});
const run = (contexts: ExtraContext[]) => {
  const used = new Map<string, readonly string[]>(), prev = extraUsage.record;
  try { extraUsage.record = (c, u) => { used.set(c.wallKey, u); }; const sink = new ExtraSink(EXTRA_BUDGET.building); buildingWallExtras(contexts, sink); return { used, tris: sink.tris.length }; }
  finally { extraUsage.record = prev; }
};

test('stated parts reach every wall before the dice trim spends the building budget', () => {
  const force = ['floor-cornices', 'string-courses'];
  const walls = (stated: boolean) => ['a:3.4', 'b:2.9', 'c:8.0', 'front:6.3'].map(s => { const [k, l] = s.split(':'); return wall(k, Number(l), { registerForce: force, bandM: 0.16, ...(stated ? { statedFirst: force } : {}) }); });
  const before = run(walls(false)), after = run(walls(true));
  assert.ok(!before.used.get('front')!.includes('floor-cornices'), 'the fixture reproduces the starved front');
  for (const k of ['a', 'b', 'c', 'front']) for (const id of force) assert.ok(after.used.get(k)!.includes(id), `${k}: ${id}`);
  assert.ok(after.tris <= EXTRA_BUDGET.building, 'within the unchanged building budget');
  for (const [, u] of after.used) assert.equal(new Set(u).size, u.length, 'never drawn twice');
});

// Rows rule, note d0092e2e (Rokin, pand 0363100012175309, a 1917 school-style HouseSpec): the dice drew a SANDSTONE corner
// sculpture, a brick door arch, a bay window and Juliet balconies on a described house. Described: only stated parts
// (register, spec fields, spec stoop, the type's trim shares) and the plain defaults (DESCRIBED_PLAIN_EXTRAS) draw.
test('a described house draws no dice part, only what is stated and the plain defaults', async () => {
  const { DESCRIBED_PLAIN_EXTRAS, describedStates } = await import('./facadeExtras.js');
  const school = (key: string, i: number, over: Partial<ExtraContext> = {}) => wall(key, 24.2, { id: `NL.IMBAG.Pand.03631000121753${i}`, style: 'school', period: 'school', ...over });
  const ids = Array.from({ length: 40 }, (_, i) => i + 10);
  const dice = ids.map(i => run([school('front', i)]).used.get('front')!);
  const described = ids.map(i => run([school('front', i, { described: true })]).used.get('front')!);
  assert.ok(dice.some(u => u.some(id => !DESCRIBED_PLAIN_EXTRAS.has(id))), 'the fixture rolls dice parts undescribed');
  for (const u of described) for (const id of u) assert.ok(DESCRIBED_PLAIN_EXTRAS.has(id), `described drew dice ${id}`);
  const forced = run([school('front', 12, { described: true, registerForce: ['corner-sculpture', 'brick-bands'] })]).used.get('front')!;
  assert.ok(forced.includes('brick-bands'), 'a register-stated part still draws');
  assert.ok(!describedStates({}, 'wall-anchors') && !describedStates({}, 'corner-sculpture'));
  assert.ok(describedStates({ recipe: { trim: { cornice: 0.4 } } as never }, 'kroonlijst'), "the type's trim share states the part");
  assert.ok(!describedStates({ recipe: { trim: { cornice: 0 } } as never }, 'kroonlijst'));
});
