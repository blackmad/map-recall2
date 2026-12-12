import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPriors, generateCentrumLook, houseSubFronts, pick, priorFor, roofStoreyFor, splitHouses, BAY_M, SPLIT, type CentrumTarget, type PriorSample } from './generate.ts';
import { isGableless, slabRuns, type CensusPand } from './census.ts';
import { centrumLookOn } from './flag.ts';
import { applyEvidence, ridgeToStreet } from './evidence.ts';
import { worldV1Enabled } from '../world/worldCells.ts';
import { addRowFrontRecords, resetRowFront, setRowFrontRecords, withRowFront, type RowFrontRecord } from '../houseLine/rowFront.ts';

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
  assert.equal(new Set(records.map(r => r.wall!.hex)).size >= 1, true);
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

test('a wide undated old pand splits into houses on whole bays; a stated one does not', () => {
  const sp = splitHouses('p', 27.1, 6.4);
  assert.equal(sp.houseBays.length, 4);
  assert.equal(sp.bays, Math.round(27.1 / BAY_M));
  assert.equal(sp.houseBays.reduce((a, b) => a + b, 0), sp.bays);
  assert.ok(sp.houseBays.every(b => b >= 2));
  // Every party wall on a bay line: the even window grid never crosses one.
  for (const a of sp.fr) assert.ok(Math.abs(a * sp.bays - Math.round(a * sp.bays)) < 1e-3, `break ${a}`);
  assert.deepEqual(splitHouses('p', 27.1, 6.4), sp);
  const wide = target({ pandId: '0363100012181611', year: 1600, eavesM: 8.7, ridgeM: 13.9, heightM: 12.47, front: { street: 'Prins Hendrikkade', lengthM: 27.1 }, series: 'w',
    defaultWall: { hex: '#7a4a3a', family: 'red-brick', painted: false, source: 'run-draw' } });
  const [r] = generateCentrumLook([wide], PRIORS).records;
  assert.equal(r.subFronts!.length, 4);
  assert.equal(r.bays, splitHouses(wide.pandId, 27.1, 6.4).bays);
  assert.equal(r.subFronts![0].wallHex, '#7a4a3a');
  assert.ok(r.subFronts!.every(f => !f.crown));
  assert.equal(r.wall!.hex, '#7a4a3a');
  assert.match(r.sources.wall, /default path/);
  assert.equal(generateCentrumLook([{ ...wide, register: { gable: 'cornice' } }], PRIORS).records.length, 0);
  const stated = generateCentrumLook([{ ...wide, register: { gable: 'cornice' }, front: { street: 'S', lengthM: 14 } }], PRIORS).records;
  assert.equal(stated[0].subFronts, undefined);
  assert.equal(generateCentrumLook([{ ...wide, year: SPLIT.maxYear + 10 }], PRIORS).records.length, 0);
  // Drawn: a look record's houses tint the bay grid (subFrontTint, threeBuildingMesh tintBySubFront); a published one does not.
  const env = process.env.ROW_FRONT;
  try {
    process.env.ROW_FRONT = '1'; resetRowFront();
    const feat = { type: 'Feature', properties: <Record<string, unknown>>{ id: `NL.IMBAG.Pand.${r.pandId}`, height: 12.47, minHeight: 0, constructionYear: 1600, specRecipe: { storeys: 4 } }, geometry: { type: 'Polygon', coordinates: [[[4.91, 52.3715], [4.9104, 52.3715], [4.9104, 52.3716], [4.91, 52.3716], [4.91, 52.3715]]] } };
    setRowFrontRecords([]); addRowFrontRecords([r]);
    const sr = withRowFront(feat).properties.specRecipe as { subFrontTint?: boolean; subFronts?: unknown[] };
    assert.equal(sr.subFrontTint, true); assert.equal(sr.subFronts?.length, 4);
    setRowFrontRecords([r]);
    assert.equal((withRowFront(feat).properties.specRecipe as { subFrontTint?: boolean }).subFrontTint, undefined);
  } finally { if (env === undefined) delete process.env.ROW_FRONT; else process.env.ROW_FRONT = env; resetRowFront(); }
});

test('no gable without a stated kind: unstated narrow old fronts draw cornices', () => {
  const ts = Array.from({ length: 12 }, (_, i) => target({ pandId: `p${i}`, series: `s${i}` }));
  assert.ok(generateCentrumLook(ts, PRIORS).records.every(r => r.crown.family === 'cornice'));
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

test('look records carry the centrumLook stamp (the coarse gable outline); published records do not', () => {
  const env = process.env.ROW_FRONT;
  try {
    process.env.ROW_FRONT = '1'; resetRowFront();
    const rec = (pandId: string): RowFrontRecord => ({ pandId, eavesM: 11, topM: 11, crown: { family: 'cornice' }, confidence: 0.8, sources: {} });
    const feat = (id: string) => ({ type: 'Feature', properties: <Record<string, unknown>>{ id: `NL.IMBAG.Pand.${id}`, height: 11, minHeight: 0, constructionYear: 1700 }, geometry: { type: 'Polygon', coordinates: [[[4.9, 52.37], [4.90006, 52.37], [4.90006, 52.3701], [4.9, 52.3701], [4.9, 52.37]]] } });
    setRowFrontRecords([rec('0363100012000001')]);
    assert.equal(addRowFrontRecords([rec('0363100012000001'), rec('0363100012000002')]), 1, 'a published record is never replaced');
    assert.equal(withRowFront(feat('0363100012000001')).properties.centrumLook, undefined);
    assert.equal(withRowFront(feat('0363100012000002')).properties.centrumLook, true);
    setRowFrontRecords([rec('0363100012000001')]);
    assert.equal(withRowFront(feat('0363100012000002')).properties.centrumLook, undefined, 'reset clears the look set');
  } finally { if (env === undefined) delete process.env.ROW_FRONT; else process.env.ROW_FRONT = env; resetRowFront(); }
});

test('the houses of a split pand differ: own tone or paint, own line unless a roof storey stands on the series line', () => {
  const fr = splitHouses('0363100012181611', 27.1, 6.4).fr;
  const open = houseSubFronts(fr, { pandId: '0363100012181611', topM: 12.09, wallHex: '#7a4a3a' });
  assert.equal(open[0].wallHex, '#7a4a3a'); assert.equal(open[0].topM, 12.09);
  assert.ok(new Set(open.map(f => f.wallHex)).size >= 3, 'houses take their own tones');
  assert.ok(open.every(f => f.topM! <= 12.09 && f.topM! >= 12.09 * 0.75 && f.eavesM === f.topM));
  const roofed = houseSubFronts(fr, { pandId: '0363100012181611', topM: 12.09, wallHex: '#7a4a3a', roofed: true });
  assert.ok(roofed.every(f => f.topM === 12.09), 'a roof storey keeps every house on the series line');
  assert.deepEqual(houseSubFronts(fr, { pandId: '0363100012181611', topM: 12.09, wallHex: '#7a4a3a' }), open, 'deterministic');
});

test('round 3 evidence: a read gable draws, a read cornice holds, a 3DBAG gable end is left to the default, reads paint', () => {
  const base = (family: 'cornice' | 'neck', subs = false) => ({ pandId: '0363100012177294', eavesM: 9.1, topM: family === 'cornice' ? 9.1 : 12.3, crown: family === 'cornice' ? { family } : { family, riseM: 3.2 }, confidence: 0.5, spanM: 5.4, sources: {},
    wall: { hex: '#7a4a3a', source: 'judged' as const, finish: 'brick' as const }, ...(subs ? { subFronts: [{ a0: 0, a1: 0.5 }, { a0: 0.5, a1: 1 }] } : {}),
    series: { id: 's', omitExtras: [], extras: ['hoist-beam', 'warehouse-shutters'], cornice: 'simple' as const, roofStorey: { kind: 'none' as const } } }) as never;
  // Eerste Weteringdwarsstraat 177294: read neck (cc 0.75), purple-brown brick (0.75): the look's cornice lost to the default's gable.
  const g = applyEvidence(base('cornice'), { read: { crown: 'neck', cc: 0.75, colour: { finish: 'brick', family: 'purple-brown-brick', confidence: 0.75 } }, ridgeM: 13.4, frontM: 5.4 }).rec!;
  assert.equal(g.crown.family, 'neck'); assert.equal(g.eavesM, 9.1); assert.ok(g.topM! > 11 && g.topM! <= 9.1 + 3.2 + 1e-9);
  assert.equal(g.series!.cornice, 'none'); assert.equal(g.series!.roofStorey!.kind, 'pitched');
  assert.match(g.sources.wall!, /purple-brown-brick \(photo colour read/);
  assert.ok(g.series!.omitExtras!.includes('wall-anchors') && g.series!.omitExtras!.includes('hoist-beam'));
  assert.ok(!g.series!.extras!.includes('hoist-beam'), 'no hoist beam unless stated');
  assert.ok(applyEvidence(base('cornice'), { register: { hoist: true }, ridgeM: null }).rec!.series!.extras!.includes('hoist-beam'));
  // A read cornice under a held gable: a cornice at its foot, the saddle behind it.
  const c = applyEvidence(base('neck'), { read: { crown: 'cornice', cc: 0.8 }, ridgeM: 12.3 }).rec!;
  assert.equal(applyEvidence(base('neck'), { read: { crown: 'cornice', cc: 0.65 }, ridgeM: 12.3 }).rec!.crown.family, 'neck', 'a weak cornice read keeps the gable');
  // Leliegracht 172430: read cornice 0.65, 3DBAG eaves 7.7 under a 15.4 m ridge, a 5 m front: left to the default.
  assert.equal(applyEvidence(base('cornice'), { read: { crown: 'cornice', cc: 0.65 }, ridgeM: 15.4, eaves3dM: 7.7, frontM: 5 }).rec, null);
  assert.notEqual(applyEvidence(base('cornice'), { read: { crown: 'cornice', cc: 0.85 }, ridgeM: 15.4, eaves3dM: 7.7, frontM: 5 }).rec, null, 'a confident cornice read stands');
  assert.equal(c.crown.family, 'cornice'); assert.equal(c.topM, 9.1); assert.equal(c.series!.roofStorey!.kind, 'pitched');
  // No read: a held gable stays; a cornice under a ridge into the street is the default's gable end.
  assert.equal(applyEvidence(base('neck'), { ridgeM: 12.3 }).rec!.crown.family, 'neck');
  assert.equal(applyEvidence(base('cornice'), { ridgeM: 13.4, ridgeDeg: 100, frontDeg: 5, frontM: 5.4 }).rec, null);
  assert.notEqual(applyEvidence(base('cornice'), { ridgeM: 13.4, eaves3dM: 12, ridgeDeg: 10, frontDeg: 5, frontM: 5.4 }).rec, null, 'a low crown, ridge along the street: eaves to the street');
  assert.notEqual(applyEvidence(base('cornice', true), { ridgeM: 13.4, ridgeDeg: 100, frontDeg: 5, frontM: 5.4 }).rec, null, 'a split pand keeps its houses');
  // A low-confidence read changes nothing but the extras; a dark paint read paints.
  assert.equal(applyEvidence(base('cornice'), { read: { crown: 'neck', cc: 0.4 }, ridgeM: 13.4 }).rec!.crown.family, 'cornice');
  assert.match(applyEvidence(base('cornice'), { read: { colour: { finish: 'paint', family: 'dark-paint', confidence: 0.8 } }, ridgeM: null }).rec!.sources.wall!, /painted-black/);
  assert.equal(ridgeToStreet(95, 0), true); assert.equal(ridgeToStreet(170, 0), false); assert.equal(ridgeToStreet(null, 0), false);
});
