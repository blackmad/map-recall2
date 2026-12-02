/**
 * Face round 13: striped ground storeys (reij-8-24), crowns as a series with their lights (mieris-14-22).
 *   node --import tsx --test src/canalRecall/blockFace/lean/round13.test.ts
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {groundStripeZone, measureStripePitch, profilePeriod, saysStripedGround} from './groundStripes.ts';
import {foldThinTopStoreys, settleCrownSeries} from './crownSeries.ts';
import {stripedGround} from './reconcile.ts';

test('saysStripedGround: the design\'s own words (reij-8-24 d4: "striped ground storey under a white band")', () => {
  assert.ok(saysStripedGround('1931 brick flat block ... striped ground storey under a white band', undefined));
  assert.ok(saysStripedGround('', 'striped red/cream brick, house windows and a grey stairhall door'));
  assert.ok(saysStripedGround('ground floor banded in cream', undefined));
  assert.ok(!saysStripedGround('red brick, white window bands', 'house doors and windows'));
  assert.ok(!saysStripedGround('a striped awning over the shop', 'shopfront'), 'an awning is no striped ground storey');
});

test('measureStripePitch: a synthetic striped ground reads its pitch; plain brick reads none', () => {
  const ppm = 40, width = 200, height = 200, rgb = new Uint8Array(width * height * 3);
  const paint = (striped: boolean) => {
    for (let y = 0; y < height; y++) {
      const m = (height - y) / ppm, pale = striped && m % 0.3 < 0.09;
      for (let x = 0; x < width; x++) { const i = (y * width + x) * 3, v = pale ? 200 : 110 + ((x * 7 + y * 13) % 9); rgb[i] = v; rgb[i + 1] = pale ? 190 : 70; rgb[i + 2] = pale ? 170 : 55; }
    }
  };
  paint(true);
  const r = measureStripePitch({rgb, width, height}, [0, width], ppm)!;
  assert.ok(r && Math.abs(r.pitchM - 0.3) <= 0.03, JSON.stringify(r));
  assert.ok(r.stripeM >= 0.05 && r.stripeM <= 0.15);
  paint(false);
  assert.equal(measureStripePitch({rgb, width, height}, [0, width], ppm), null);
  assert.equal(profilePeriod([1, 1, 1, 1, 1, 1, 1, 1], 2, 4), null, 'a flat profile has no period');
});

test('stripedGround: drawn from the words when the design has no stripes, at the strip pitch, under the ground storey top', () => {
  const a: any = {description: 'striped ground storey under a white band', rhythm: {groundFloor: 'striped red/cream brick'}, plots: [], schemaLimits: [],
    design: {fronts: [{storeyHeights: [4.4, 3, 3, 3, 3], bands: 'storey'}], roof: {}, palette: {stone: '#ffffff'}}};
  const s = stripedGround(a, [{n: 1, use: 'residential', groundStripe: null}, {n: 2, use: 'residential', groundStripe: {pitchM: 0.25, stripeM: 0.11}}])!;
  assert.deepEqual(s.zone, {rise: [0.25, 4.25], pitch: 0.25, stripe: 0.11});
  assert.match(s.read, /strip pitch 0.25/);
  assert.deepEqual(groundStripeZone(3.2, null), {rise: [0.25, 3.05], pitch: 0.35, stripe: 0.09}, 'no period read: the defaults');
  a.design.fronts[0].brickStripes = [{rise: [0.3, 3], pitch: 0.3, stripe: 0.1}];
  assert.equal(stripedGround(a, []), null, 'already drawn');
  delete a.design.fronts[0].brickStripes; a.description = 'plain brick'; a.rhythm.groundFloor = 'doors and windows';
  assert.equal(stripedGround(a, []), null, 'not stated');
});

test('settleCrownSeries: twin necks share the lower rise and carry a light; a low raised block gets a fitted light (mieris-14-22)', () => {
  const type: any = {crowns: {main: {gable: 'neck', crownAt: {from: 0, to: 0.42}, crownRise: 1.05}, blockL: {gable: 'flat', tower: {bays: {from: 0, to: 0}, cap: 'flat', rise: 0.85}}}, body: {storeyHeights: [3.9, 3.35, 3.3, 3.25]}};
  const own: any = {fronts: [{gable: 'neck', crownAt: {from: 0.58, to: 1}, crownRise: 0.83, storeyHeights: [3.9, 3.35, 3.3, 3.25]}]};
  const explicit: any = {fronts: [{gable: 'neck', crownAt: {from: 0, to: 1}, crownRise: 1.4, atticWindows: 0, storeyHeights: [3, 3, 3]}]};
  const designs: any[] = [{id: 'd1', type}, {id: 'own3', design: own}, {id: 'own9', design: explicit}];
  const plots: any[] = [{pandId: 'p0000000000000001', design: 'd1', placement: {crown: 'blockL'}}, {pandId: 'p0000000000000003', design: 'own3'}, {pandId: 'p0000000000000004', design: 'd1'}, {pandId: 'p0000000000000009', design: 'own9'}];
  const notes = settleCrownSeries(designs, plots);
  assert.equal(own.fronts[0].crownRise, 0.83); assert.equal(type.crowns.main.crownRise, 0.83, 'the pair takes the lower rise');
  assert.equal(own.fronts[0].atticWindows, 1); assert.equal(type.crowns.main.atticWindows, 1);
  assert.equal(explicit.fronts[0].atticWindows, 0, 'an explicit 0 stays');
  assert.equal(explicit.fronts[0].crownRise, 1.4, 'a full-width neck beside a 0.42 one is no twin');
  const t = type.crowns.blockL.tower;
  assert.equal(t.lights, 'per-axis');
  // per-axis fits when eaves + 0.3 u + lightRise u <= top - 0.2 (fit.ts)
  assert.ok(0.3 * 3.25 + t.lightRise * 3.25 <= 0.85 * 3.25 - 0.2 + 1e-9 && t.lightRise >= 0.3, String(t.lightRise));
  assert.ok(notes.some(n => n.startsWith('series')));
  assert.deepEqual(settleCrownSeries(designs, plots), [], 'idempotent');
});

test('keepJudged: never worse than the previous judged draw (obrecht-12-20: round 12 overwrote round 11)', async () => {
  const {keepJudged} = await import('./neverWorse.ts');
  const stage = {verdict: 'stage', holds: []}, hold = (plots: number[][]) => ({verdict: 'hold', holds: plots.map((p, i) => ({id: `h${i}`, plots: p}))});
  assert.equal(keepJudged(null, hold([[1]])).keep, 'next', 'nothing kept: the new draw');
  assert.equal(keepJudged(stage, hold([[5]])).keep, 'prev', 'staged beats held');
  assert.equal(keepJudged(hold([[5]]), stage).keep, 'next');
  assert.equal(keepJudged(stage, stage).keep, 'next', 'both stage: the new draw');
  assert.equal(keepJudged(hold([[5]]), hold([[5], [1, 2]])).keep, 'prev', 'fewer holding plots');
  assert.equal(keepJudged(hold([[1, 2]]), hold([[5]])).keep, 'next');
  assert.equal(keepJudged(hold([[5]]), hold([[5], [5]])).keep, 'prev', 'same plots, fewer holds');
  assert.equal(keepJudged(hold([[5]]), hold([[5]])).keep, 'next', 'a tie keeps the new draw');
  // reij-8-24 r13: round 12 staged with judge misses on plots 1 and 7; the new draw holds on plot 1 alone
  const stagedWithMisses = {verdict: 'stage', holds: [], repairs: [{id: 'judge', plots: [1]}, {id: 'judge', plots: [7]}, {id: 'opening-rows'}]};
  assert.equal(keepJudged(stagedWithMisses, hold([[1]])).keep, 'next', 'held only where the staged one was flagged too');
  assert.equal(keepJudged(stagedWithMisses, hold([[1], [3]])).keep, 'prev', 'a new plot flagged');
});

test('keepBetterJudged: the previous judged result goes back in place, the new draw aside', async () => {
  const fs = await import('node:fs'), os = await import('node:os'), path = await import('node:path');
  const {snapshotJudged, keepBetterJudged} = await import('../../../../scripts/block-face/lean/never-worse.ts');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'never-worse-')), out = path.join(tmp, 'face'), snap = path.join(tmp, '_last-judged', 'face');
  const put = (f: string, s: string) => { fs.mkdirSync(path.dirname(f), {recursive: true}); fs.writeFileSync(f, s); };
  put(path.join(out, 'intent.json'), 'r11'); put(path.join(out, 'judged', 'verdict.json'), JSON.stringify({verdict: 'stage', holds: []}));
  assert.ok(snapshotJudged(out, snap));
  put(path.join(out, 'intent.json'), 'r12'); put(path.join(out, 'judged', 'verdict.json'), JSON.stringify({verdict: 'hold', holds: [{id: 'storey-height', plots: [5]}]}));
  const k = keepBetterJudged(out, path.join(out, 'judged'), snap);
  assert.equal(k.keep, 'prev');
  assert.equal(fs.readFileSync(path.join(out, 'intent.json'), 'utf8'), 'r11');
  const v = JSON.parse(fs.readFileSync(path.join(out, 'judged', 'verdict.json'), 'utf8'));
  assert.equal(v.verdict, 'stage'); assert.equal(v.keptPrevious.rejectedVerdict, 'hold');
  assert.equal(fs.readFileSync(path.join(out, 'rejected-draw', 'intent.json'), 'utf8'), 'r12');
  fs.rmSync(tmp, {recursive: true, force: true});
});

test('balancedFamily: the eye\'s family yields to the balanced wall only on impossible lightness (a run) or overcast buff', async () => {
  const {balancedFamily, balancedFamilies, labOfHex} = await import('./frontRead.ts');
  // hondecoeter-18-30 plots 1-3: sunlit buff read red-brown
  const hon = ['#f5e1ca', '#f5dbc3', '#f2d3b8'].map(h => balancedFamily(labOfHex(h), 'red-brown'));
  for (const x of hon) { assert.equal(x.family, 'yellow'); assert.equal(x.rule, 'light'); }
  // wenslauer-1-35 plots 3-4: overcast khaki read yellow (drawn #d3ae81)
  for (const hex of ['#776145', '#876d4e']) { const x = balancedFamily(labOfHex(hex), 'yellow'); assert.equal(x.family, 'brown', hex); assert.equal(x.rule, 'overcast'); }
  // reads the boxes would call brown but the eye says red-brown stay (maes-113-121, obrecht-12-20, reij-8-24)
  for (const [hex, fam] of [['#834e36', 'red-orange'], ['#6a3d22', 'red-orange'], ['#7c675c', 'red-brown'], ['#5a4438', 'red-brown']] as const) assert.equal(balancedFamily(labOfHex(hex), fam).changed, false, hex);
  assert.equal(balancedFamily(labOfHex('#f5e1ca'), 'painted').family, 'painted');
  // wenslauer-1-35 plots 5-8: dark brown brick read dark drew neutral grey; true anthracite paint stays dark
  const db = balancedFamily([29, 3.4, 9.4], 'dark'); // plot 5 balanced: L* 29, C* 10, hue 70
  assert.equal(db.family, 'brown'); assert.equal(db.rule, 'dark-brick');
  assert.equal(balancedFamily(labOfHex('#3a3b3d'), 'dark').family, 'dark', 'anthracite');
  assert.equal(balancedFamilies([db], ['dark'])[0].family, 'brown', 'per plot, no run needed');
  assert.equal(balancedFamily(labOfHex('#151210'), 'red-brown').family, 'red-brown', 'a crushed wall keeps the eye');
  // the light rule needs a run: one washed-out plot between red-brown neighbours keeps its read (mieris-14-22 plot 3)
  const lone = balancedFamily(labOfHex('#d2c4b8'), 'red-brown');
  assert.equal(lone.rule, 'light');
  const fams = balancedFamilies([null, lone, null], ['red-brown', 'red-brown', 'red-brown']);
  assert.equal(fams[1].family, 'red-brown');
  const run = balancedFamilies([...hon, null], ['red-brown', 'red-brown', 'red-brown', 'brown']);
  assert.deepEqual(run.map(f => f.family), ['yellow', 'yellow', 'yellow', 'brown']);
  assert.match(run[0].why!, /read red-brown, measured yellow/);
});

test('settleRefusals: a door past the front\'s axes goes to the nearest axis (reij-8-24 d4 held author-invalid)', async () => {
  const {settleRefusals} = await import('./author.ts');
  const answer: any = {description: '', design: {fronts: [{id: 'front0', bays: 3, doorBay: 3}], roof: {}, palette: {}}, grounds: {g: {doorBay: 4}}, plots: [{n: 4, doorBay: 3}, {n: 5, doorBay: 1}], rhythm: {}, schemaLimits: []};
  const {answer: a, limits} = settleRefusals(answer, ['front front0.doorBay: expected integer 0..2'], undefined, {drop: false});
  assert.equal(a.design.fronts[0].doorBay, 2); assert.equal((a.grounds as any).g.doorBay, 2);
  assert.deepEqual(a.plots.map(p => p.doorBay), [2, 1]);
  assert.equal(limits.length, 1); assert.match(limits[0].what, /nearest axis \(2\)/);
});

test('foldThinTopStoreys: a 1 m top storey is no storey (reij-8-24 r13 plot 2)', () => {
  const own: any = {id: 'own2', design: {fronts: [{id: 'front0', storeys: 2, storeyHeights: [2.9, 1]}]}};
  const ok: any = {id: 'd1', type: {body: {storeys: 3, storeyHeights: [3.3, 3, 2.9]}}};
  const notes = foldThinTopStoreys([own, ok]);
  assert.deepEqual(own.design.fronts[0].storeyHeights, [3.9]); assert.equal(own.design.fronts[0].storeys, 1);
  assert.deepEqual(ok.type.body.storeyHeights, [3.3, 3, 2.9]);
  assert.equal(notes.length, 1);
  assert.deepEqual(foldThinTopStoreys([own, ok]), [], 'idempotent');
});

test('round 14: the lightness rule reads only an unclipped wall (hondecoeter-18-30 plots 1-3, sunlit salmon brick)', async () => {
  const {balancedFamily, labOfHex} = await import('./frontRead.ts');
  assert.equal(balancedFamily(labOfHex('#f5e1ca'), 'red-brown', undefined, {clippedShare: 0.09}).changed, false);
  assert.equal(balancedFamily(labOfHex('#f5e1ca'), 'red-brown', undefined, {clippedShare: 0.01}).rule, 'light');
});

test('round 14: roofSeen, the strip shows roof between the drawn eaves and roof top (reij-28-42 tile; parapets show sky)', async () => {
  const {roofSeen, roofPixel} = await import('./faceDefects.ts');
  const ppm = 20, width = 100, height = 300, noLeaf = (r: number, g: number) => g > r + 20;
  const paint = (rgbTop: [number, number, number]) => { const rgb = new Uint8Array(width * height * 3); for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) { const i = (y * width + x) * 3, m = (height - y) / ppm, c: [number, number, number] = m > 7 ? rgbTop : [120, 70, 55]; rgb[i] = c[0]; rgb[i + 1] = c[1]; rgb[i + 2] = c[2]; } return {rgb, width, height}; };
  assert.ok(roofSeen(paint([168, 82, 58]), [0, 100], ppm, 7, 9, noLeaf), 'red pantiles');
  assert.ok(roofSeen(paint([70, 72, 78]), [0, 100], ppm, 7, 9, noLeaf), 'slate');
  assert.ok(!roofSeen(paint([170, 200, 235]), [0, 100], ppm, 7, 9, noLeaf), 'sky');
  assert.ok(!roofSeen(paint([60, 110, 50]), [0, 100], ppm, 7, 9, noLeaf), 'leaves');
  assert.ok(!roofSeen(paint([168, 82, 58]), [0, 100], ppm, 7, 7.6, noLeaf), 'a band too thin to read');
  assert.ok(!roofPixel(250, 250, 250, noLeaf), 'white sky');
});
