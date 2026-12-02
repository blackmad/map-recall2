/**
 * Lean recalibration (2026-11-30): one test per stage rule (stageVerdict.ts), on numbers from the round-6 pilot faces.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {isLowerHouse, ROW_SPLIT_M} from './continuity.ts';
import {PARAPET_KIT_GAP, legacyVerdict, parseColumnEntries, parseGates, plotMisses, STAGE_RULES, stageVerdict, type StageInput} from './stageVerdict.ts';
import {isParapetFront, parapetRoofCheck, renderGaps, stripExposure, stripGapCheck} from './faceDefects.ts';
import {chordOverFrontCurve, frontCurves} from '../bayOutline.ts';
import type {JudgeAnswer, JudgeTag} from './judge.ts';
import type {CheckResult} from './selfCheck.ts';

const pand = (k: number) => `03631000121${String(60000 + k).padStart(5, '0')}`;
const plots = (n: number) => Array.from({length: n}, (_, i) => ({n: i + 1, pandId: pand(i + 1)}));
/** A judge sample: plot n -> its tags (counts agree, walls agree, white drawn white). */
const sample = (n: number, misses: Record<number, JudgeTag[]>, identical: JudgeAnswer['identicalPlots'] = 'none-identical'): JudgeAnswer => ({
  plots: Array.from({length: n}, (_, i) => ({n: i + 1, verdict: misses[i + 1]?.length ? 'hold' : 'pass', tags: misses[i + 1] ?? [], photoUpperRows: 3, modelUpperRows: 3, photoWall: 'red-brown-brick', modelWall: 'red-brown-brick', whiteDetail: 'white'})),
  identicalPlots: identical, verdict: Object.keys(misses).length ? 'hold' : 'pass', note: ''});
const ok = (id: string): CheckResult => ({id, pass: true, detail: ''});
const base = (n: number, over: Partial<StageInput> = {}): StageInput => ({plots: plots(n), checks: [ok('compile-gates'), ok('eaves')], judge: [sample(n, {}), sample(n, {})], ...over});

test('rule 1: a dormer over its roof, a strip gap, an undrawn plot and roof mass over a parapet each hold', () => {
  for (const id of ['dormers-on-roof', 'strip-gaps', 'render-gaps', 'plots-drawn']) {
    const v = stageVerdict(base(4, {checks: [{id, pass: false, detail: 'x'}]}));
    assert.equal(v.verdict, 'hold', id);
    assert.equal(v.holds[0].rule, '1');
  }
  // The strip gap check itself: hartplein's spans before the re-strip left 1.85 m pier stretches between the plots.
  assert.equal(stripGapCheck([{pandId: 'a', px: [0, 160]}, {pandId: 'b', px: [234, 400]}], 40).pass, false);
  assert.equal(stripGapCheck([{pandId: 'a', px: [0, 160]}, {pandId: 'b', px: [161, 400]}], 40).pass, true);
  // Roof mass over a parapet front (nassau-139-144 before parapetFlat: 2.6-2.9 m of 3DBAG set-back storey).
  const pr = parapetRoofCheck([{n: 2, pand: pand(2), parapet: true, eavesM: 14.73, roofMaxM: 17.6}, {n: 3, pand: pand(3), parapet: false, eavesM: 14.8, roofMaxM: 17.4}]);
  assert.equal(pr.pass, false); assert.deepEqual(pr.pands, [pand(2)]);
  assert.ok(isParapetFront({gable: 'flat'}) && !isParapetFront({gable: 'flat', dormers: 1}) && !isParapetFront({gable: 'cornice'}));
  const v = stageVerdict(base(3, {checks: [pr], exposure: [null, {meanLuma: 110, clippedShare: 0.01}, null]}));
  assert.equal(v.verdict, 'hold');
});

test('rule 1: roof mass over a parapet is a repair where the strip is clipped (helmers-79-97)', () => {
  const pr = parapetRoofCheck([{n: 2, pand: pand(2), parapet: true, eavesM: 14, roofMaxM: 15.8}]);
  const v = stageVerdict(base(3, {checks: [pr], exposure: [null, {meanLuma: 193, clippedShare: 0.39}, null]}));
  assert.equal(v.verdict, 'stage');
  assert.ok(v.repairs.some(r => r.id === 'parapet-roof' && /unverifiable/.test(r.what)));
});

test('render gaps: a background run across the face is found, a drawn face has none', () => {
  const W = 40, H = 10, rgb = new Uint8Array(W * H * 3).fill(200);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = (y * W + x) * 3; if (x >= 18 && x < 24) { rgb[k] = 159; rgb[k + 1] = 184; rgb[k + 2] = 207; } }
  assert.deepEqual(renderGaps({rgb, width: W, channels: 3, x0: 0, x1: W, y0: 0, y1: H, background: [159, 184, 207], minRunPx: 4}), [[18, 24]]);
  assert.deepEqual(renderGaps({rgb, width: W, channels: 3, x0: 0, x1: W, y0: 0, y1: H, background: [159, 184, 207], minRunPx: 8}), []);
});

test('rule 2: the judge holds only when more than half the plots miss; structural tags only', () => {
  // bilder at 3/7, nassau-139 at 2/6, blasius at 4/17: staged with a repair list.
  for (const [n, miss] of [[7, {1: ['roofline'], 6: ['gable'], 7: ['roofline']}], [6, {2: ['roofline'], 5: ['roofline']}], [17, {1: ['window-count'], 3: ['window-count'], 5: ['window-count'], 11: ['house-count']}]] as [number, Record<number, JudgeTag[]>][]) {
    const v = stageVerdict(base(n, {judge: [sample(n, miss), sample(n, miss)]}));
    assert.equal(v.verdict, 'stage', `${n} plots`);
    assert.equal(v.repairs.filter(r => r.id === 'judge').length, Object.keys(miss).length);
  }
  // 4 of 6 holds (hartplein-like 5/5 balconies too).
  const four = {3: ['roofline'], 4: ['roofline'], 5: ['roofline'], 6: ['roofline']} as Record<number, JudgeTag[]>;
  assert.equal(stageVerdict(base(6, {judge: [sample(6, four), sample(6, four)]})).verdict, 'hold');
  // Exactly half does not hold (strictly more than the share).
  const three = {1: ['gable'], 2: ['gable'], 3: ['gable']} as Record<number, JudgeTag[]>;
  assert.equal(stageVerdict(base(6, {judge: [sample(6, three), sample(6, three)]})).verdict, 'stage');
  // Colour tags never count: lennepkade's white-detail on 7 of 9 plots stages.
  const white = Object.fromEntries([3, 4, 5, 6, 7, 8, 9].map(k => [k, ['white-detail']])) as Record<number, JudgeTag[]>;
  assert.equal(stageVerdict(base(9, {judge: [sample(9, white), sample(9, white)]})).verdict, 'stage');
  // Sensitivity: 3/6 holds at 0.4, not at 0.5.
  assert.equal(stageVerdict(base(6, {judge: [sample(6, three), sample(6, three)]}), {...STAGE_RULES, plotMissHoldShare: 0.4}).verdict, 'hold');
});

test('rule 3: the strip row counter and a strip column count are repairs; a front-read column count holds', () => {
  const rows = stageVerdict(base(6, {checks: [{id: 'opening-rows', design: 'd2', pass: false, detail: 'upper window storeys: strip 2 (100 % of 6 plots) vs model 4'}]}));
  assert.equal(rows.verdict, 'stage'); assert.equal(rows.repairs[0].id, 'opening-rows');
  const strip = stageVerdict(base(9, {checks: [{id: 'opening-cols', design: 'd6', pass: false, detail: 'window columns: 236701 strip-wide 4-5 vs model 3'}]}));
  assert.equal(strip.verdict, 'stage');
  const read = 'window columns: 158280 strip 3 vs model 2; 159008 read 2-4 vs model 2; 165388 read 3-4 vs model 2; 164462 read 3-4 vs model 2; 165285 read 3-4 vs model 2';
  assert.equal(parseColumnEntries(read).length, 5);
  const ps = ['158280', '159008', '165388', '164462', '165285'].map((p, i) => ({n: i + 1, pandId: `0363100012${p}`}));
  const h = stageVerdict({...base(5), plots: ps, checks: [{id: 'opening-cols', design: 'd1', pass: false, detail: read}]});
  assert.equal(h.verdict, 'hold'); assert.deepEqual(h.holds[0].plots, [3, 4, 5]);
});

test('rule 3: footprint-vs-BAG is a repair unless the judge sees the outline wrong on that plot', () => {
  const ps = plots(11), gate = {id: 'compile-gates', pass: false, detail: `${pand(8).slice(-6)}/footprint-vs-bag`};
  assert.deepEqual(parseGates(gate.detail).gates, [{pand: pand(8).slice(-6), id: 'footprint-vs-bag'}]);
  assert.deepEqual(parseGates(' | interference 158280|159008').interference, [['158280', '159008']]);
  assert.equal(stageVerdict({...base(11), plots: ps, checks: [gate]}).verdict, 'stage');
  const outline = {8: ['roofline']} as Record<number, JudgeTag[]>;
  assert.equal(stageVerdict({...base(11), plots: ps, checks: [gate], judge: [sample(11, outline), sample(11, outline)]}).verdict, 'hold');
  // Other kit gates and interference hold as before.
  assert.equal(stageVerdict(base(4, {checks: [{id: 'compile-gates', pass: false, detail: `${pand(3).slice(-6)}/storey-height`}]})).verdict, 'hold');
  assert.equal(stageVerdict(base(4, {checks: [{id: 'compile-gates', pass: false, detail: ` | interference ${pand(1).slice(-6)}|${pand(2).slice(-6)}`}]})).verdict, 'hold');
});

test('rule 4: the colour ratio holds only on well-exposed plots', () => {
  const ratios = Object.fromEntries(plots(4).map(p => [p.pandId, 6.6]));
  const over = Array(4).fill({meanLuma: 205, clippedShare: 0.5}), good = Array(4).fill({meanLuma: 110, clippedShare: 0.01}), dark = Array(4).fill({meanLuma: 48, clippedShare: 0});
  assert.equal(stageVerdict(base(4, {colourRatios: ratios, exposure: over})).verdict, 'stage', 'helmers: overexposed strip');
  assert.equal(stageVerdict(base(4, {colourRatios: Object.fromEntries(plots(4).map(p => [p.pandId, 0.5])), exposure: dark})).verdict, 'stage', 'bilder: crushed strip');
  // Round 12: x6.6 on a well-exposed strip is a reading the colour patch distrusts (outside its trust band 0.55-1.8):
  // the authored colour is kept and the face is not held for it; a trusted reading off the bar still holds.
  assert.equal(stageVerdict(base(4, {colourRatios: ratios, exposure: good})).verdict, 'stage');
  assert.equal(stageVerdict(base(4, {colourRatios: Object.fromEntries(plots(4).map(p => [p.pandId, 1.6])), exposure: good})).verdict, 'hold');
  assert.equal(stageVerdict(base(4, {colourRatios: Object.fromEntries(plots(4).map(p => [p.pandId, 1.05])), exposure: good})).verdict, 'stage');
  // The exposure measure: a clipped wall.
  const rgb = new Uint8Array(10 * 10 * 3).fill(250);
  assert.deepEqual(stripExposure({rgb, width: 10, height: 10, x0: 0, x1: 10, y0: 0, y1: 10}), {meanLuma: 250, clippedShare: 1});
});

test('rules 5 and 6: eaves hold unless 3DBAG sides with the model against the strip read', () => {
  const hals = stageVerdict(base(2, {eaves: [{pandId: pand(1), stripM: 13.8, modelM: 14.81, bagM: 12.74}, {pandId: pand(2), stripM: 13.1, modelM: 14.8, bagM: 11.87}]}));
  assert.equal(hals.verdict, 'hold'); assert.equal(hals.holds.length, 2); assert.equal(hals.holds[0].rule, '5');
  const blasius = stageVerdict(base(2, {eaves: [{pandId: pand(1), stripM: 10.28, modelM: 13, bagM: 12.17}, {pandId: pand(2), stripM: 13.0, modelM: 13, bagM: 12.2}]}));
  assert.equal(blasius.verdict, 'stage'); assert.equal(blasius.repairs[0].rule, '6');
});

test('rule 7: a plot counts only when both samples name a structural miss on it; the old rule flips', () => {
  const a = sample(7, {1: ['house-count', 'roofline']}), b = sample(7, {});
  assert.notEqual(legacyVerdict({checks: [], judge: [a]}).verdict, legacyVerdict({checks: [], judge: [b]}).verdict);
  const m = plotMisses([a, b], 7);
  assert.deepEqual(m.persistent, []); assert.deepEqual(m.perSample, [[1], []]);
  // Four of six in one sample and two in the other: only the persistent two count (2/6), the face stages.
  const s1 = sample(6, {3: ['roofline'], 4: ['roofline'], 5: ['roofline'], 6: ['roofline']}), s2 = sample(6, {3: ['gable'], 5: ['roofline']});
  const v = stageVerdict(base(6, {judge: [s1, s2]}));
  assert.deepEqual(v.misses.persistent, [3, 5]); assert.equal(v.verdict, 'stage');
});

test('legacy verdict: every failing check and any judge-held plot, new checks ignored', () => {
  assert.equal(legacyVerdict({checks: [{id: 'opening-rows', pass: false, detail: ''}], judge: [sample(3, {})]}).verdict, 'hold');
  assert.equal(legacyVerdict({checks: [{id: 'strip-gaps', pass: false, detail: ''}], judge: [sample(3, {})]}).verdict, 'stage');
  assert.equal(legacyVerdict({checks: [], judge: [sample(3, {2: ['white-detail']})]}).verdict, 'hold');
});

test('koninginneweg-5-13: a rounded corner and a cut corner are squared to the front plane', () => {
  // 162397's front: a curve 0.65 m deep over 1.4 m, then a straight wall to 10.04 m (local metres; plane at y = 0.65).
  const curve = [[0, 0], [0.26, 0.17], [0.53, 0.32], [0.81, 0.45], [1.1, 0.55], [1.4, 0.63], [2.65, 0.65], [10.04, 0.65]];
  const ring = [[-2, -6.4], [-1.5, -2.9], [-0.24, -0.19], ...curve, [9.3, -6.6]];
  const facts: any = {pandId: 'p', bagFootprintRD: [ring], surveyFootprintPolygonsRD: [[ring]], roofsRD: [], heights: {groundNAP: 0, roofMinM: 9.1},
    fronts: [{endpointsRD: [[0, 0], [10.04, 0.65]], chainRD: curve, widthM: 10.06, outwardNormalRD: [0, 1], eavesM: 9.4, topProfile: [], uncertainty: []}]};
  const c = frontCurves(facts);
  assert.equal(c.length, 1); assert.equal(c[0].side, 'left'); assert.equal(c[0].depthM, 0.65);
  const next = chordOverFrontCurve(facts)!;
  assert.deepEqual(next.fronts[0].endpointsRD[0].map((v: number) => +v.toFixed(2)), [0, 0.65]);
  assert.ok(Math.abs(next.fronts[0].widthM - 10.04) < 0.01);
  assert.ok(next.bagFootprintRD[0].some((v: number[]) => Math.abs(v[0]) < 1e-6 && Math.abs(v[1]) < 1e-6), 'the corner vertex stays');
  assert.equal(next.roofsRD.length, 1); assert.equal(next.roofsRD[0].vertices[0][2], 9.1);
  // 159961: a chamfer from the front to a point on the party wall 1.03 m back.
  const cut: any = {...facts, bagFootprintRD: [[[0, 0], [6.21, 0], [5.55, -12.4], [-0.4, -12.2]]], surveyFootprintPolygonsRD: [[[[4.62, 0], [0, 0], [-0.4, -12.2], [5.55, -12.4], [6.16, -1.03]]]],
    fronts: [{endpointsRD: [[0, 0], [6.16, -1.03]], chainRD: [[0, 0], [4.62, 0], [6.16, -1.03]], widthM: 6.24, outwardNormalRD: [0, 1], eavesM: 12, topProfile: [], uncertainty: []}]};
  const n2 = chordOverFrontCurve(cut)!;
  assert.equal(n2.surveyFootprintPolygonsRD[0][0].length, 6);
  assert.ok(Math.abs(n2.fronts[0].widthM - 6.16) < 0.01);
  // Centimetre jitter at a front end is not a curve.
  assert.equal(frontCurves({...facts, fronts: [{...facts.fronts[0], chainRD: [[0, 0], [2, 0.05], [10, 0.12]], endpointsRD: [[0, 0], [10, 0.12]]}]}).length, 0);
});

test('ruling 1 (nassau-139): roofline on a parapet front is a kit gap, not a hold; a gable miss there still counts', () => {
  const tags = {3: ['roofline'], 4: ['roofline'], 5: ['roofline'], 6: ['roofline']} as Record<number, JudgeTag[]>;
  assert.equal(stageVerdict(base(6, {judge: [sample(6, tags), sample(6, tags)]})).verdict, 'hold');
  const v = stageVerdict(base(6, {judge: [sample(6, tags), sample(6, tags)], parapetPlots: [3, 4, 5, 6]}));
  assert.equal(v.verdict, 'stage'); assert.deepEqual(v.misses.persistent, []);
  assert.deepEqual(v.repairs.find(f => f.id === 'kit-gap')?.plots, [3, 4, 5, 6]);
  assert.equal(PARAPET_KIT_GAP.component, 'parapet');
  const g = {3: ['gable'], 4: ['house-count'], 5: ['roofline'], 6: ['roofline']} as Record<number, JudgeTag[]>;
  const w = stageVerdict(base(6, {judge: [sample(6, g), sample(6, g)], parapetPlots: [3, 4, 5, 6]}));
  assert.deepEqual(w.misses.persistent, [3, 4]);
});

test('ruling 5 (hals-69-79): a house the strip and 3DBAG both put > 0.8 m under the row line is not lifted to it', () => {
  assert.equal(ROW_SPLIT_M, 0.8);
  // 164121 / 166205: line 14.8 m, strip 13.8 / 13.1 m, 3DBAG 12.74 / 11.87 m.
  assert.ok(isLowerHouse(14.8, {useM: 13.8, bagM: 12.74}));
  assert.ok(isLowerHouse(14.8, {useM: 13.1, bagM: 11.87}));
  // 3DBAG low but the strip near the line: a row house, lifted.
  assert.ok(!isLowerHouse(14.8, {useM: 14.4, bagM: 12.9}));
  // Strip low but 3DBAG at the line (an occluded or mis-read cornice): lifted.
  assert.ok(!isLowerHouse(14.8, {useM: 13.5, bagM: 14.6}));
});

test('souterrain: a consensus souterrain the model does not draw holds (rule 3), a drawn one stages', () => {
  const miss: CheckResult = {id: 'souterrain', design: 'd3', pass: false, detail: 'souterrain: strip floor 1.54 m; drawn 163144 none', pands: [pand(4)]};
  const v = stageVerdict(base(5, {checks: [ok('compile-gates'), ok('eaves'), miss]}));
  assert.equal(v.verdict, 'hold');
  assert.ok(v.holds.some(h => h.id === 'souterrain'));
  assert.equal(stageVerdict(base(5, {checks: [ok('compile-gates'), ok('eaves'), {...miss, pass: true}]})).verdict, 'stage');
});
