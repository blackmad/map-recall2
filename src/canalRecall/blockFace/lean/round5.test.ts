/**
 * Lean faces round 5: author compliance (reconcile.ts), the column self-check that tolerates wide bays or takes the
 * confident front read (selfCheck.ts columnRange), and the judge's token reserve (tokenReserve.ts).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import type {AuthorAnswer} from './author.ts';
import type {FrontReadFields} from './frontRead.ts';
import {readFields} from './frontRead.ts';
import {readForDraft} from './facts.ts';
import {typeFromDesign} from './designs.ts';
import {resolvePlacement, typeProblems} from '../houseType.ts';
import {applyReadFix, drawnOf, readMismatches, reconcileInCode, reconcileRepairPrompt, type ReadPlot} from './reconcile.ts';
import {columnRange, openingChecks, type PlotReading} from './selfCheck.ts';
import {compareRoundFits, judgeMayRun, JUDGE_RESERVE} from './tokenReserve.ts';
import {nextRung} from './budget.ts';
import {validateIntent} from '../../buildingRecipe/intent.ts';

const read = (o: Partial<FrontReadFields> = {}): FrontReadFields => ({gable: 'none', stepCap: 'none', windowHead: 'relieving', ground: 'house', erker: 'none', cols: 3, wideCols: 0, colsSure: false, ...o});

/** Ruyschstraat 307-393 as round 4's author wrote it (types[0] of the staged intent): body + main crown + main ground, three crown variants. */
function ruyschAnswer(): AuthorAnswer {
  const t = JSON.parse(fs.readFileSync('src/canalRecall/blockFace/lean/fixtures/ruysch-r4-type.json', 'utf8'));
  const {main, ...crowns} = t.crowns;
  return {description: t.description, design: {fronts: [{id: 'front0', street: 'Ruyschstraat', ...t.body, ...main, ...t.grounds.main}], roof: t.roof, palette: {...t.palettes.measured}} as never,
    crowns, plots: Array.from({length: 11}, (_, i) => ({n: i + 1, ...(i === 2 ? {crown: 'centreNeck'} : i === 8 ? {crown: 'centreBell'} : i === 5 ? {crown: 'fullGable'} : {})})), rhythm: t.rhythm, schemaLimits: []};
}
const ruyschPlots = (): ReadPlot[] => Array.from({length: 11}, (_, i) => ({n: i + 1, use: 'residential', read: read(
  i === 5 ? {gable: 'step', stepCap: 'point', windowHead: 'flat', ground: 'shop-window'} : i === 2 || i === 8 ? {gable: 'neck', windowHead: 'flat'} : {}), gableOverFullWidth: i === 5}));
/** The kit's own check on the assembled shared type. */
const kitProblems = (a: AuthorAnswer) => {
  const t = typeFromDesign({id: 'ruysch-test', description: 'x', design: a.design as never, rhythm: a.rhythm as never, evidence: [{face: 'ruysch-307-393', pands: ['1'], citation: 'test'}], crowns: a.crowns, grounds: a.grounds});
  return typeProblems(t);
};

test('fixture: round 4\'s ruysch answer passes the kit and draws plot 6 as a neck under a flat cap', () => {
  const a = ruyschAnswer();
  assert.deepEqual(kitProblems(a), []);
  assert.equal(drawnOf(a, 6, 11).crown.gable, 'neck');
});

test('readMismatches: the ruysch misses round 4 charged (stepped point gable, square heads on 3/6/9, a display window on a residential ground)', () => {
  const m = readMismatches('d1', ruyschAnswer(), ruyschPlots());
  const at = (n: number) => m.filter(x => x.n === n).map(x => x.field).sort();
  assert.deepEqual(at(6), ['gable', 'ground']);
  assert.deepEqual(at(3), ['windowHead']);
  assert.deepEqual(at(9), ['windowHead']);
  for (const n of [1, 2, 4, 5, 7, 8, 10, 11]) assert.deepEqual(at(n), [], `plot ${n}`);
  // neck vs bell are one class (the read confuses them): plot 9 (bell) reading neck is no gable mismatch.
  assert.ok(!m.some(x => x.n === 9 && x.field === 'gable'));
  assert.match(reconcileRepairPrompt([{id: 'd1', answer: {}, mismatches: m}], 'DIGEST'), /plot 6 reads gable step ending in a point/);
});

test('reconcileInCode: plot 6 gets a step gable with a pointed cap and a pui; 3 and 9 square heads; the kit accepts every fix', () => {
  const {answer, receipts} = reconcileInCode('d1', ruyschAnswer(), ruyschPlots(), kitProblems);
  assert.deepEqual(kitProblems(answer), []);
  assert.ok(receipts.every(r => r.how === 'code'), JSON.stringify(receipts));
  assert.deepEqual(readMismatches('d1', answer, ruyschPlots()), []);
  const six = drawnOf(answer, 6, 11);
  assert.equal(six.crown.gable, 'step');
  assert.equal(six.crown.crownStepCap, 'point');
  assert.equal(six.crown.crownShoulder, undefined, 'curved-gable fields dropped');
  assert.equal(six.ground.groundFront.kind, 'pui');
  assert.equal(six.windowHead?.kind, 'flat', 'its own variant kept the square heads');
  assert.equal(drawnOf(answer, 3, 11).windowHead?.kind, 'flat');
  assert.equal(drawnOf(answer, 9, 11).windowHead?.kind, 'flat');
  assert.equal(drawnOf(answer, 4, 11).windowHead?.kind, 'relieving', 'neighbours keep the body\'s arches');
  // Resolved through the kit's own placement: plot 3 draws a neck gable with square heads.
  const t = typeFromDesign({id: 'ruysch-test', description: 'x', design: answer.design as never, rhythm: answer.rhythm as never, evidence: [{face: 'f', pands: ['1'], citation: 't'}], crowns: answer.crowns, grounds: answer.grounds});
  const three = resolvePlacement(t, {type: 'ruysch-test', crown: answer.plots.find(p => p.n === 3)!.crown} as never, 'Ruyschstraat').design.fronts[0];
  assert.equal(three.windowHead?.kind, 'flat');
  assert.equal(three.gable, 'neck');
});

test('reconcileInCode: a fix the kit refuses is not drawn, with the reason; nothing else changes', () => {
  const a = ruyschAnswer();
  const refuse = (x: AuthorAnswer) => Object.values(x.crowns ?? {}).some((c: any) => c.crownStepCap) ? ['front front0.crownStepCap: refused (test)'] : [];
  const plots = ruyschPlots().map(p => p.n === 6 ? p : {...p, read: undefined});
  const r = reconcileInCode('d1', a, plots.map(p => p.n === 6 ? {...p, read: read({gable: 'step', stepCap: 'point', windowHead: 'flat'})} : p), refuse);
  assert.equal(r.receipts.find(x => x.field === 'gable')?.how, 'not-drawn');
  assert.match(r.receipts.find(x => x.field === 'gable')!.why!, /kit refused/);
});

test('no front read (an answer cached before round 5): no mismatches, the answer untouched', () => {
  const a = ruyschAnswer(), plots = ruyschPlots().map(p => ({...p, read: undefined}));
  assert.deepEqual(readMismatches('d1', a, plots), []);
  assert.deepEqual(reconcileInCode('d1', a, plots, kitProblems).answer, a);
  assert.equal(readFields({n: 1, family: 'brown', corniceM: 12, gableOverFullWidth: false, note: ''}), undefined);
  assert.equal(readFields({n: 1, family: 'brown', corniceM: 12, gableOverFullWidth: false, note: '', gable: 'none', windowHead: 'mixed' as never, ground: 'house'})!.windowHead, 'unsure');
  assert.deepEqual(readForDraft(read({gable: 'unsure', windowHead: 'unsure', ground: 'unsure', erker: 'unsure'})), {});
  // The author sees only flat vs arched (schuyt-18-34 read 'segmental' for square windows under brick arches).
  assert.equal(readForDraft(read({windowHead: 'segmental'})).windowHeads, 'arched');
  assert.equal(readForDraft(read({windowHead: 'flat'})).windowHeads, 'flat');
});

test('one-plot design: the fix goes into front0 (variants are ignored for one plot); erker white -> finish painted', () => {
  const a: AuthorAnswer = {description: 'x', design: {fronts: [{id: 'front0', storeys: 4, bays: 5, gable: 'cornice', cornice: 'simple', bayWindows: {bays: {from: 0, to: 1}, storeys: [1, 2], cap: 'flat'}}], roof: {material: 'slate'}, palette: {}} as never, plots: [{n: 1}], rhythm: {}, schemaLimits: []};
  const plots: ReadPlot[] = [{n: 1, use: 'other', read: read({windowHead: 'flat', erker: 'white', gable: 'none'})}];
  const r = reconcileInCode('d1', a, plots, () => []);
  assert.equal((r.answer.design.fronts[0] as any).bayWindows.finish, 'painted');
  assert.equal(r.answer.crowns, undefined);
  // A one-axis erker (`bay`) becomes the box over that axis, painted (schuyt-18-34 plot 1).
  const c = JSON.parse(JSON.stringify(a)); c.design.fronts[0].bayWindows = {bay: 0, storeys: [1], cap: 'flat'};
  assert.deepEqual((reconcileInCode('d1', c, plots, () => []).answer.design.fronts[0] as any).bayWindows, {storeys: [1], cap: 'flat', bays: {from: 0, to: 1}, finish: 'painted'});
  // An erker where the design has none cannot be placed by code: not drawn, with the reason.
  const b = JSON.parse(JSON.stringify(a)); delete b.design.fronts[0].bayWindows;
  const fx = applyReadFix(b, readMismatches('d1', b, plots).find(m => m.field === 'erker')!, plots);
  assert.ok('why' in fx);
});

test('bays: the drawn count must lie in [cols, cols + wideCols]; a shared design is reconciled only when every read plot agrees', () => {
  const one: AuthorAnswer = {description: 'x', design: {fronts: [{id: 'front0', storeys: 4, bays: 4, gable: 'cornice', cornice: 'simple'}], roof: {material: 'slate'}, palette: {}} as never, plots: [{n: 1}], rhythm: {}, schemaLimits: []};
  const p3: ReadPlot[] = [{n: 1, use: 'residential', read: read({cols: 3, colsSure: true, windowHead: 'flat'})}];
  const r = reconcileInCode('d4', one, p3, () => []);
  assert.equal((r.answer.design.fronts[0] as any).bays, 3, 'nassau-145-152 plot 4: three axes on the photo, four drawn');
  const wide: ReadPlot[] = [{n: 1, use: 'residential', read: read({cols: 2, wideCols: 1, colsSure: true, windowHead: 'flat'})}];
  assert.deepEqual(readMismatches('d2', {...one, design: {...one.design, fronts: [{...one.design.fronts[0], bays: 3}]}} as never, wide), [], 'nassau plot 2: one narrow and one wide window may be drawn as 3 bays');
});

const reading = (o: Partial<PlotReading>): PlotReading => ({pandId: '0000000000000001', design: 'd', stripRows: null, stripCols: null, modelUpper: [], stripEavesM: 12, modelEavesM: 12, stripWallLuma: null, drawnWallLuma: null, ...o});

test('columns: the strip run widths widen the range (nassau d2, schuyt d1); the confident read wins over the strip (nassau d4)', () => {
  // The face's median run width is ~0.9 m on both faces (a period window).
  assert.deepEqual(columnRange({stripCols: 2, stripColWidthsM: [1.2, 1.4]}, 0.9), {lo: 2, hi: 3, source: 'strip-wide'});
  assert.deepEqual(columnRange({stripCols: 4, stripColWidthsM: [3.7, 0.6, 2.4, 1.8]}, 0.9), {lo: 4, hi: 10, source: 'strip-wide'});
  assert.deepEqual(columnRange({stripCols: 2, stripColWidthsM: [0.8, 2.9], readCols: {cols: 3, wideCols: 0}}, 0.9), {lo: 3, hi: 3, source: 'read'});
  const face = [
    reading({pandId: 'p1', design: 'd1', stripCols: 4, stripColWidthsM: [3.7, 0.6, 2.4, 1.8], modelUpper: [8, 8]}),
    reading({pandId: 'p2', design: 'd2', stripCols: 2, stripColWidthsM: [1.2, 1.4], modelUpper: [3, 3, 3]}),
    reading({pandId: 'p4', design: 'd4', stripCols: 2, stripColWidthsM: [0.8, 2.9], readCols: {cols: 3, wideCols: 0}, modelUpper: [4, 4, 4]}),
    reading({pandId: 'p5', design: 'd5', stripCols: 3, stripColWidthsM: [0.8, 0.9, 0.7], modelUpper: [3, 3, 3]}),
    reading({pandId: 'p6', design: 'd6', stripCols: 3, stripColWidthsM: [0.8, 0.9, 0.7], modelUpper: [4, 4, 4]}),
  ];
  const cols = Object.fromEntries(openingChecks(face).filter(c => c.id === 'opening-cols').map(c => [c.design, c.pass]));
  assert.deepEqual(cols, {d1: true, d2: true, d4: false, d5: true, d6: false});
  // nassau d4 after the reconciliation: the intent draws 3 axes, the render count reads 4 (facade-compare [4, 4, 4]).
  const d4 = openingChecks([{...face[2], drawnBays: 3}, ...face.slice(3)]).find(c => c.id === 'opening-cols' && c.design === 'd4')!;
  assert.equal(d4.pass, true);
  assert.match(d4.detail, /read 3 vs model 4 \(intent 3\)/);
  assert.equal(openingChecks([{...face[2], drawnBays: 4}]).find(c => c.id === 'opening-cols' && c.design === 'd4')!.pass, false);
});

test('columns: without run widths or reads, the round-4 consensus check is unchanged', () => {
  const r = [reading({pandId: 'a', design: 'd', stripCols: 3, modelUpper: [3, 3]}), reading({pandId: 'b', design: 'd', stripCols: 3, modelUpper: [4, 4]}), reading({pandId: 'c', design: 'd', stripCols: 2, modelUpper: [3, 3]})];
  const c = openingChecks(r).find(x => x.id === 'opening-cols')!;
  assert.equal(c.pass, true);
  assert.match(c.detail, /strip 3 \(67 %\) vs model 3/);
});

test('token reserve: the compare loop stops to leave the final judge its reserve', () => {
  assert.equal(JUDGE_RESERVE, 25_000);
  // Blasius round 4: 111k before the compare, rounds of ~57.6k: one round fits, the second does not (it would end at 226k + judge).
  assert.ok(compareRoundFits({spent: 111_000, cap: 250_000}).ok);
  assert.ok(!compareRoundFits({spent: 168_600, cap: 250_000, lastRound: 57_600}).ok);
  assert.ok(compareRoundFits({spent: 160_000, cap: 250_000, lastRound: 50_000}).ok);
  assert.ok(judgeMayRun(226_000, 250_000));
  assert.ok(!judgeMayRun(250_000, 250_000));
});

test('budget ladder: stone consoles go when nothing else applies (nassau 160273 at 3025 of 3000); fronts without them unchanged', () => {
  const f = {windowSurround: 'jack-blocks', balconies: {storeys: [2, 3], bays: [1], style: 'stone-console', rail: 'iron'}};
  assert.equal(nextRung(f, [])!.rung.id, 'surround-keystone');
  assert.deepEqual(nextRung(f, ['surround-keystone']), {rung: nextRung(f, ['surround-keystone'])!.rung, changes: {balconies: {storeys: [2, 3], bays: [1]}}});
  assert.equal(nextRung(f, ['surround-keystone'])!.rung.id, 'console-plain');
  assert.equal(nextRung({balconies: {storeys: [1], style: 'guard'}}, []), null);
  // The plain balcony keeps no rail choice (the kit: only timber-bracketed and stone-console balconies take one).
  const base = JSON.parse(fs.readFileSync('src/canalRecall/buildingRecipe/fixtures/fh-152966-intent.json', 'utf8'));
  const front = {...base.fronts[0], balconies: {storeys: [1], bays: [1], style: 'stone-console', rail: 'iron'}};
  assert.doesNotThrow(() => validateIntent({...base, fronts: [{...front, ...nextRung(front, ['surround-keystone', 'rail-iron', 'arch-solid', 'cornice-simple', 'no-band-floors'])!.changes}, ...base.fronts.slice(1)]}));
});

test('settleRefusals: a refused leaf already gone takes its part with it (schuyt d3: an empty sign text)', async () => {
  const {settleRefusals} = await import('./author.ts');
  const ans = {description: 'x', design: {fronts: [{id: 'front0', storeys: 3, bays: 3, gable: 'cornice', cornice: 'simple'}], roof: {material: 'slate'}, palette: {}}, plots: [{n: 1, ground: 'dark'}], rhythm: {}, schemaLimits: [],
    grounds: {dark: {shopfront: {colour: '#1c1c1a', sign: {mount: 'fascia', text: ''}}}}} as unknown as AuthorAnswer;
  const err = "front front0.shopfront.sign.text: 1..40 of A-Z a-z 0-9 & ' - . space";
  const once = settleRefusals(ans, [err]);
  assert.deepEqual((once.answer.grounds!.dark as any).shopfront.sign, {mount: 'fascia'});
  const twice = settleRefusals(once.answer, [err]);
  assert.equal((twice.answer.grounds!.dark as any).shopfront.sign, undefined);
  assert.equal(twice.limits.length, 1);
});
