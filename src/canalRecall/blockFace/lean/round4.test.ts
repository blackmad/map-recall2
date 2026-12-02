/**
 * Lean faces round 4: the kit gaps the blind rubric charged on ruysch-307-393 (white amount, arch vs square heads on the
 * gabled houses, pointed stepped gable, invented mansards) and the never-drop rule for the triangle budget.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {canalhouseCrownProfile, crownProfile, steppedPointProfile} from '../../crownOutline.ts';
import {validateIntent, type FrontIntent} from '../../buildingRecipe/intent.ts';
import {resolvePlacement, typeProblems} from '../houseType.ts';
import {houseIntents, validateBlockFace, type BlockFaceIntent} from '../intent.ts';
import {typeFromDesign} from './designs.ts';
import {leanContinuity} from './continuity.ts';
import {corniceTone, lumaOf, measureCorniceBand, WHITE} from './white.ts';
import {BUDGET_LADDER, nextRung, overBudget, plotsDrawnCheck, spanCover} from './budget.ts';
import {faceVerdict, JUDGE_TAGS} from './judge.ts';
import {applyPatches} from './comparePatch.ts';
import {designsFromIntent} from './designs.ts';

const face = (id: string): BlockFaceIntent => JSON.parse(fs.readFileSync(`scripts/block-face/faces/${id}/intent.json`, 'utf8'));
const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

test('step gable without the new fields: the stock trap outline, byte-identical', () => {
  const f = {gable: 'step', crownSteps: 3} as FrontIntent;
  assert.deepEqual(crownProfile(f, 6, 15, 18), canalhouseCrownProfile('trap', 6, 15, 18, 6 * 0.3, 15, 3));
  const g = {gable: 'step'} as FrontIntent;
  assert.deepEqual(crownProfile(g, 6, 15, 19.2), canalhouseCrownProfile('trap', 6, 15, 19.2, 6 * 0.3, 15, 3));
});

test('crownStepCap point: steps to the neck shoulders, then one apex at the top; symmetric', () => {
  const p = crownProfile({gable: 'step', crownSteps: 2, crownStepCap: 'point'} as FrontIntent, 6, 15, 18)!;
  const top = Math.max(...p.map(q => q[1]));
  assert.equal(top, 18);
  assert.deepEqual(p.filter(q => q[1] === top), [[3, 18]]);
  // Shoulder of the neck at 65 % of the rise (point share 0.35); left neck edge 1.8 m in.
  assert.ok(p.some(q => Math.abs(q[0] - 1.8) < 1e-6 && Math.abs(q[1] - (15 + 3 * 0.65)) < 1e-6));
  for (const [x, y] of p) assert.ok(p.some(([u, v]) => Math.abs(u - (6 - x)) < 1e-6 && Math.abs(v - y) < 1e-6), `mirror of ${x},${y}`);
  // Two treads a side: 2 risers + the point.
  assert.equal(p.length, 1 + 4 + 1 + 4 + 1);
  assert.throws(() => steppedPointProfile(6, 15, 18, 3.5, 2, 0.35));
  const narrow = crownProfile({gable: 'step', crownSteps: 2, crownStepCap: 'point', crownStepNeck: 0.2} as FrontIntent, 6, 15, 18)!;
  assert.ok(narrow.some(q => Math.abs(q[0] - 2.4) < 1e-6));
});

test('validator: crownStepCap only on a step gable, its numbers in range', () => {
  const base = JSON.parse(fs.readFileSync('src/canalRecall/buildingRecipe/fixtures/fh-152966-intent.json', 'utf8'));
  const withFront = (patch: Record<string, unknown>) => ({...base, fronts: [{...base.fronts[0], ...patch}, ...base.fronts.slice(1)]});
  assert.doesNotThrow(() => validateIntent(withFront({gable: 'step', crownStepCap: 'point', crownStepPointRise: 0.3, crownStepNeck: 0.35})));
  assert.throws(() => validateIntent(withFront({gable: 'bell', crownStepCap: 'point'})), /crownStepCap/);
  assert.throws(() => validateIntent(withFront({gable: 'step', crownStepCap: 'point', crownStepPointRise: 0.9})), /crownStepPointRise/);
  assert.throws(() => validateIntent(withFront({gable: 'step', crownStepPointRise: 0.3})), /crownStepPointRise/);
});

test('a crown variant may carry its own window heads; a variant without them keeps the body\'s', () => {
  const f = face('hooft-13-27'), h = f.houses[1];
  const design = JSON.parse(JSON.stringify(h.design!));
  design.fronts[0].windowHead = {kind: 'relieving', storeys: [1, 2], archRing: {colour: 'wall'}, tympanum: 'dark'};
  const t = typeFromDesign({id: 'row', description: 'row', design, rhythm: h.rhythm, evidence: [{face: f.id, pands: [h.pandId], citation: 'test'}],
    crowns: {gabled: {gable: 'neck', crownRise: 0.6, windowHead: {kind: 'flat'}, windowSurround: 'keystone'}, plain: {gable: 'cornice', cornice: 'simple'}}});
  assert.deepEqual(typeProblems(t), []);
  assert.equal((t.body as any).windowHead.kind, 'relieving', 'the design\'s own dressing stays in the body');
  const at = (crown: string) => resolvePlacement(t, {type: 'row', crown} as never, f.street).design.fronts[0];
  assert.equal(at('gabled').windowHead?.kind, 'flat');
  assert.equal(at('gabled').windowSurround, 'keystone');
  assert.equal(at('plain').windowHead?.kind, 'relieving');
  assert.equal(at('main').windowHead?.kind, 'relieving');
});

test('a bare windowHead patch on one plot of a shared type stays a placement override (not a crown edit)', () => {
  const d = designsFromIntent(face('nassau-145-152'));
  const typed = d.plots.findIndex(p => d.designs.find(x => x.id === p.design)?.type);
  const r = applyPatches(d, [{op: 'set', plot: typed + 1, design: null, front: null, scope: 'front', field: 'windowHead', valueJson: '{"kind":"flat"}', why: 'test'}]);
  assert.ok(r.outcomes[0].applied, r.outcomes[0].why);
  assert.deepEqual((r.fd.plots[typed].placement as any)?.overrides?.windowHead, {kind: 'flat'});
});

test('continuity.atticLines: validated like a group; the lean continuity gives one per design of two or more plots', () => {
  const f = face('nassau-145-152');
  const members = JSON.parse(fs.readFileSync('scripts/block-face/faces/nassau-145-152/discovery.json', 'utf8')).members;
  const pands = f.houses.map(h => h.pandId);
  validateBlockFace({...JSON.parse(JSON.stringify(f)), continuity: {...f.continuity, atticLines: [{pands: pands.slice(0, 3), evidence: 'test'}]}}, members);
  assert.throws(() => validateBlockFace({...JSON.parse(JSON.stringify(f)), continuity: {...f.continuity, atticLines: [{pands: ['0363100099999999'], evidence: 'x'}]}}, members), /not on this face/);
  const plots = pands.map((p, i) => ({pandId: p, eaves: {useM: 15, bagM: 15, skylineM: null}, px: [i * 100, i * 100 + 100]}));
  const ff = {face: f.id, street: f.street, stripDate: '2024-11-21', pixelsPerMetre: 40, strip: {width: 600, height: 800, heightM: 20, image: ''}, plots} as any;
  const c = leanContinuity(ff, {designs: [{id: 'd1', plots: [pands[0], pands[2], pands[3]], crowns: []}, {id: 'd2', plots: [pands[1]], crowns: []}, {id: 'd3', plots: pands.slice(4), crowns: []}]} as any);
  assert.deepEqual(c.atticLines!.map(g => g.pands), [[pands[0], pands[2], pands[3]], pands.slice(4)]);
});

test('white: a dull cornice band is drawn at its tone carried to the drawn white; a light one takes the frame paint', () => {
  // Ruysch round 3: frames read #9fa1a2 on the strip, the author's frame paint #d8d6cc; the cornice band reads grey-brown.
  // Round A item 4 (David 2026-12-02): a low-chroma reading in the shadow range is the white in shadow, drawn in the
  // frame paint; only saturated or near-black paint keeps its measured tone (this grey-brown band now draws white).
  const dull = corniceTone(['#6b605a', '#70645c', '#675c55'], '#9fa1a2', '#d8d6cc')!;
  assert.equal(dull.white, true);
  assert.equal(dull.cornice, '#d8d6cc');
  const paint = corniceTone(['#7a3a20', '#7d3c22'], '#9fa1a2', '#d8d6cc')!;
  assert.equal(paint.white, false, 'saturated paint keeps its tone');
  assert.ok(lumaOf(hex(paint.cornice)) < 0.8 * lumaOf(hex('#d8d6cc')), paint.cornice);
  const light = corniceTone(['#9a9b98', '#a0a19e'], '#9fa1a2', '#d8d6cc')!;
  assert.equal(light.white, true);
  assert.equal(light.cornice, '#d8d6cc');
  assert.equal(corniceTone([], '#9fa1a2', '#d8d6cc'), null);
  assert.equal(corniceTone(['#6b605a'], undefined, '#d8d6cc'), null);
});

test('white: the cornice band is read under the cornice line, blown sky dropped', () => {
  const W = 100, H = 400, ppm = 20, eavesM = 15, rgb = new Uint8Array(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const hM = (H - y) / ppm, k = (y * W + x) * 3;
    const c = hM > eavesM ? [250, 250, 250] : hM > eavesM - 0.6 ? [110, 100, 92] : [90, 55, 45];
    rgb.set(c, k);
  }
  assert.equal(measureCorniceBand({rgb, width: W, height: H, x0: 0, x1: W, pixelsPerMetre: ppm, eavesM})!.hex, '#6e645c');
  // Read 0.3 m high, the band still drops the sky.
  assert.equal(measureCorniceBand({rgb, width: W, height: H, x0: 0, x1: W, pixelsPerMetre: ppm, eavesM: eavesM + 0.3})!.hex, '#6e645c');
  assert.ok(WHITE.bandM[1] < 0.6);
});

test('budget: the ladder simplifies the over-budget house rung by rung and never drops it', () => {
  const front = {balconies: {storeys: [1, 2], bays: [1], style: 'timber-bracketed', rail: 'turned'}, windowSurround: 'jack-blocks', cornice: 'bracketed'} as Record<string, unknown>;
  const a = nextRung(front, [])!;
  assert.equal(a.rung.id, 'rail-iron');
  assert.equal((a.changes.balconies as any).rail, 'iron');
  const b = nextRung(front, ['rail-iron'])!;
  assert.deepEqual(b.changes, {windowSurround: 'keystone'});
  assert.equal(nextRung(front, ['rail-iron', 'surround-keystone'])!.rung.id, 'cornice-simple');
  assert.equal(nextRung({cornice: 'simple'}, []), null);
  assert.ok(BUDGET_LADDER.every(r => !/drop|remove house/.test(r.id)));
  assert.deepEqual(overBudget([{pand: '164843', id: 'triangle-budget', pass: false}, {pand: '161422', id: 'triangle-budget', pass: true}, {pand: '160273', id: 'grounded', pass: false}]), ['164843']);
});

test('plots drawn: a plot with no triangles or an empty span holds; the judge has a not-drawn tag that holds', () => {
  assert.equal(plotsDrawnCheck([{n: 1, pand: '0363100012164843', triangles: 2900, cover: 0.93}, {n: 2, pand: '0363100012161422', triangles: 2001, cover: 0.9}]).pass, true);
  const c = plotsDrawnCheck([{n: 1, pand: '0363100012164843', triangles: 0, cover: 0}, {n: 2, pand: '0363100012161422', triangles: 2001, cover: 0.2}]);
  assert.equal(c.pass, false);
  assert.match(c.detail, /plot 1 .*plot 2/);
  assert.ok((JUDGE_TAGS as readonly string[]).includes('not-drawn'));
  assert.equal(faceVerdict({plots: [{n: 1, verdict: 'hold', tags: ['not-drawn']}], identicalPlots: 'none-identical', verdict: 'pass', note: ''}).verdict, 'hold');
  const W = 10, H = 10, rgb = new Uint8Array(W * H * 3).fill(150);
  for (let y = 0; y < H; y++) for (let x = 0; x < 5; x++) rgb.set([90, 50, 40], (y * W + x) * 3);
  assert.equal(spanCover({rgb, width: W, channels: 3, x0: 0, x1: 10, y0: 0, y1: 10, background: [150, 150, 150]}), 0.6);
});

test('the kit digest tells the author the round-4 fields', () => {
  const d = fs.readFileSync('scripts/block-face/lean/kit-digest.txt', 'utf8');
  for (const w of ['crownStepCap', 'crowns.<name>.windowHead', 'palette.frame', 'bandTransomAt', 'DORMER STYLES']) assert.ok(d.includes(w), w);
});

test('expanded lean houses keep resolving (houseIntents) with a variant window head', () => {
  const f = face('hooft-13-27');
  assert.ok(houseIntents(f).length > 0);
});

test('attic light too small for its bars: the bars that would escape are left out, the light stays; a roomy light is unchanged', async () => {
  const {barsThatFit} = await import('../../buildingRecipe/fit.ts');
  const toplight = {verticalBars: [.5], horizontalBars: [.8], horizontalBarWidthsM: [.05], mullionWidthM: .05};
  assert.equal(barsThatFit(toplight, 0.9, 1.4, 0.06), toplight);
  // Ruyschstraat 371's neck light: 0.35 m tall, the 0.8 transom leaves the pane.
  assert.deepEqual(barsThatFit(toplight, 0.5, 0.35, 0.06), {mullionWidthM: .05, verticalBars: [.5]});
  assert.deepEqual(barsThatFit(toplight, 0.12, 0.35, 0.06), {mullionWidthM: .05});
});
