import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPriors, generateCentrumLook, pick, priorFor, roofStoreyFor, splitFractions, SPLIT, type CentrumTarget, type PriorSample } from './generate.ts';
import { isGableless, slabRuns, type CensusPand } from './census.ts';
import { centrumLookOn } from './flag.ts';
import { worldV1Enabled } from '../world/worldCells.ts';

const sample = (o: Partial<PriorSample>): PriorSample => ({ look: 'nieuwmarkt-lastage', year: 1720, crown: 'cornice', gableable: true, narrow: true, cornice: 'simple', glazing: 'tall-upper', whiteFrames: true, wallFamily: 'brown-brick', pitchM: 3.6, ...o });
const PRIORS = buildPriors([
  ...Array.from({ length: 20 }, (_, i) => sample({ crown: i < 12 ? 'neck' : 'cornice' })),
  ...Array.from({ length: 10 }, () => sample({ crown: 'bell', wallFamily: 'painted-dark' })),
  ...Array.from({ length: 30 }, () => sample({ year: 1880, crown: 'cornice', gableable: false, narrow: false, glazing: 'sash-small-panes' })),
]);
const target = (o: Partial<CentrumTarget>): CentrumTarget => ({
  pandId: '0363100012000001', wijk: 'AF', buurt: 'AF05', year: 1720, eavesM: 12, ridgeM: 15.5, heightM: 13, roofCode: 3,
  front: { street: 'Geldersekade', lengthM: 5.2 }, row: 'r1', series: 's1', ...o,
});

test('pick is deterministic and weighted', () => {
  const d: Array<['a' | 'b', number]> = [['a', 9], ['b', 1]];
  assert.equal(pick(d, 'x'), pick(d, 'x'));
  const n = Array.from({ length: 400 }, (_, i) => pick(d, `s${i}`)).filter(x => x === 'a').length;
  assert.ok(n > 320 && n < 390, `a picked ${n} of 400`);
  assert.equal(pick([], 'x'), undefined);
});

test('priors: gable share over narrow fronts under a 3DBAG crown, per look and period', () => {
  const p = priorFor(PRIORS, 'AF', 'p1700')!;
  assert.equal(p.prior.n, 30);
  assert.equal(p.prior.gableShare, 22 / 30);
  assert.deepEqual(p.prior.gables.map(g => g[0]), ['neck', 'bell']);
  // Haarlemmerbuurt pools Jordaan and belt: neither is in this sample set, so no prior.
  assert.equal(priorFor(PRIORS, 'AA', 'p1700'), null);
});

test('a register gable over a 3DBAG crown draws that gable, its foot under the ridge', () => {
  const { records } = generateCentrumLook([target({ register: { gable: 'step' } })], PRIORS);
  assert.equal(records.length, 1);
  const r = records[0];
  assert.equal(r.crown.family, 'step');
  assert.equal(r.topM, 15.5);
  assert.equal(r.eavesM, 15.5 - 3.5);
  assert.equal(r.bays, 3);
  assert.match(r.sources.crown, /register/);
});

test('a register gable with no crown in 3DBAG is held to a cornice (the register gable gate)', () => {
  const { records } = generateCentrumLook([target({ register: { gable: 'neck' }, ridgeM: 12.5 })], PRIORS);
  assert.equal(records[0].crown.family, 'cornice');
  assert.equal(records[0].topM, 12);
});

test('one design per series, own height and width per member, party wall per pand', () => {
  const ts = [0, 1, 2, 3].map(i => target({ pandId: `03631000120000${10 + i}`, eavesM: 11 + i, ridgeM: 11 + i + 0.5, front: { street: 'Kalkmarkt', lengthM: 4 + i } }));
  const { records } = generateCentrumLook(ts, PRIORS);
  assert.equal(records.length, 4);
  assert.equal(new Set(records.map(r => r.series!.glazing!.kind)).size, 1);
  assert.equal(new Set(records.map(r => r.series!.look!.whiteFrames)).size, 1);
  assert.equal(new Set(records.map(r => r.series!.id)).size, 1);
  assert.deepEqual(records.map(r => r.topM), [11, 12, 13, 14]);
  assert.deepEqual(records.map(r => r.spanM), [4, 5, 6, 7]);
  for (const r of records) assert.match(r.sources.design, /^period-default: /);
});

test('roof storey: pitched at the 3DBAG rise under a crown, none without one (no flat lid over a crowned pand)', () => {
  assert.deepEqual(roofStoreyFor(12, 16.5, 'slate').storey, { kind: 'pitched', riseM: 4.5, material: 'slate', dormers: [] });
  assert.equal(roofStoreyFor(12, 13, null).storey.kind, 'none');
  assert.equal(roofStoreyFor(12, 30, null).storey.riseM, 7);
  const [cornice] = generateCentrumLook([target({ ridgeM: 15.5, eavesM: 12, front: { street: 'S', lengthM: 9.5 } })], PRIORS).records;
  assert.equal(cornice.crown.family, 'cornice');
  assert.equal(cornice.series!.roofStorey!.kind, 'pitched');
  assert.equal(cornice.series!.roofStorey!.riseM, +(15.5 - cornice.topM!).toFixed(2));
  const [gable] = generateCentrumLook([target({ register: { gable: 'neck' } })], PRIORS).records;
  assert.equal(gable.series!.roofStorey!.riseM, +(gable.topM! - gable.eavesM!).toFixed(2));
});

test('a wide undated old pand splits into houses with party walls; a stated one does not', () => {
  const f = splitFractions('p', 27.1, 6.4);
  assert.equal(f.length, 5);
  assert.equal(f[0], 0); assert.equal(f[4], 1);
  for (let i = 1; i < f.length; i++) { const d = f[i] - f[i - 1]; assert.ok(d > 0.19 && d < 0.31, `share ${d}`); }
  assert.deepEqual(splitFractions('p', 27.1, 6.4), f);
  const wide = target({ pandId: '0363100012181611', year: 1600, eavesM: 8.7, ridgeM: 13.9, heightM: 12.47, front: { street: 'Prins Hendrikkade', lengthM: 27.1 }, series: 'w' });
  const [r] = generateCentrumLook([wide], PRIORS).records;
  assert.equal(r.subFronts!.length, 4);
  assert.ok(r.subFronts!.every(s => /^#[0-9a-f]{6}$/.test(s.wallHex!)));
  assert.ok(r.bays! >= 8);
  assert.match(r.sources.subFronts, /^period-default: /);
  // The register states this pand (one cornice front): too wide for one front, it is left to the generic path.
  assert.equal(generateCentrumLook([{ ...wide, register: { gable: 'cornice' } }], PRIORS).records.length, 0);
  const stated = generateCentrumLook([{ ...wide, register: { gable: 'cornice' }, front: { street: 'S', lengthM: 14 } }], PRIORS).records;
  assert.equal(stated[0].subFronts, undefined);
  const late = generateCentrumLook([{ ...wide, year: SPLIT.maxYear + 10 }], PRIORS);
  assert.equal(late.records.length, 0);
});

test('after 1850, outside the width or height limits: left to the generic path', () => {
  const { records, skipped } = generateCentrumLook([
    target({ pandId: 'a', year: 1880, series: 'x1' }), target({ pandId: 'b', front: { street: 'X', lengthM: 50 }, series: 'x2' }), target({ pandId: 'c', eavesM: 3, ridgeM: 3.5, heightM: 3.4, series: 'x3' }),
  ], PRIORS);
  assert.equal(records.length, 0);
  assert.equal(skipped.length, 3);
});

const cp = (o: Partial<CensusPand>): CensusPand => ({ id: 'p', buurt: 'AF05', tier: 'generic', year: 1700, eavesM: 10, ridgeM: 14, frontM: 5, street: 'S', row: 'r', k: 0, drawn: { gable: null, roof: 'gable', style: 'canal', facade: null, topM: 12, eavesM: 10 }, staged: null, look: null, ...o });
test('census: gableless narrow old house, slab runs of 3+', () => {
  assert.equal(isGableless(cp({})), true);
  assert.equal(isGableless(cp({ drawn: { ...cp({}).drawn, gable: 'neck' } })), false);
  assert.equal(isGableless(cp({ tier: 'model' })), false);
  const run = [0, 1, 2, 3].map(k => cp({ id: `p${k}`, k, drawn: { ...cp({}).drawn, topM: 12 + k * 0.3 } }));
  assert.deepEqual([...slabRuns(run)].sort(), ['p0', 'p1', 'p2', 'p3']);
  const broken = run.map((p, k) => (k === 2 ? { ...p, drawn: { ...p.drawn, gable: 'bell' } } : p));
  assert.equal(slabRuns(broken).size, 0);
});

test('flag: off by default; on, the world draws live tiles', () => {
  const g = globalThis as { __canalRecallCentrumLook?: boolean };
  delete g.__canalRecallCentrumLook;
  const env = process.env.CENTRUM_LOOK; delete process.env.CENTRUM_LOOK;
  assert.equal(centrumLookOn(), false);
  g.__canalRecallCentrumLook = true; assert.equal(centrumLookOn(), true); delete g.__canalRecallCentrumLook;
  if (env !== undefined) process.env.CENTRUM_LOOK = env;
  assert.equal(worldV1Enabled(''), true);
  assert.equal(worldV1Enabled('?centrumLook=1'), false);
  assert.equal(worldV1Enabled('?centrumLook=1&world=v1'), true);
  assert.equal(worldV1Enabled('?centrumLook=0'), true);
});
