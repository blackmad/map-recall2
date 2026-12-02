/**
 * Face-kit lane (lennepkade-1-17, 2026-12-01): the painted ground storey of a `wall` ground front, stone stripes clipped
 * into a gable, the author's low roof under proud dormers, and the author's revision pass prompt.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {groundPaint} from '../../buildingRecipe/intent.ts';
import {brickStripeBlocks, crownSpansAt, GABLE_STRIPE} from '../../buildingRecipe/brickStripes.ts';
import {LOW_DORMER_ROOF, measuredFixes, type ReadPlot} from './reconcile.ts';
import {normalisePatch, patchPrompt, REVISE, reviseFocus} from './comparePatch.ts';
import type {AuthorAnswer} from './author.ts';
import {dormersOnRoofCheck} from './selfCheck.ts';

test('a wall ground front with a colour paints the ground storey; other ground fronts and paintedStoreys are unchanged', () => {
  assert.deepEqual(groundPaint({groundFront: {kind: 'wall', bays: ['window', 'door'], colour: 'cream-painted'}}), {storeys: [0], colour: '#d9ccaa'});
  assert.deepEqual(groundPaint({groundFront: {kind: 'wall', bays: ['door'], colour: '#e3d6b8'}}), {storeys: [0], colour: '#e3d6b8'});
  assert.equal(groundPaint({groundFront: {kind: 'wall', bays: ['door']}}), undefined, 'no colour: the brick stays');
  assert.equal(groundPaint({groundFront: {kind: 'pui', bays: ['door'], colour: '#2a2a2a'}}), undefined, 'a pui colour paints its posts, not the wall');
  const ps = {storeys: [1], colour: '#ffffff'};
  assert.equal(groundPaint({paintedStoreys: ps, groundFront: {kind: 'wall', bays: ['door'], colour: 'cream-painted'}}), ps, 'paintedStoreys wins');
  assert.equal(groundPaint({}), undefined);
  assert.equal(groundPaint({groundFront: {kind: 'wall', bays: ['door'], colour: '#1f2322'}}), undefined, 'kinker-49-63: a dark colour names the joinery');
  assert.equal(groundPaint({groundFront: {kind: 'wall', bays: ['panel'], colour: '#604b32'}}), undefined, 'evertsen-43-57');
});

test('stripes under the eaves are byte-identical; stripes in a point gable are clipped to its outline', () => {
  const id = (x: number) => x;
  const zone = [{rise: [1, 4] as [number, number], pitch: 1, stripe: 0.3}];
  // No gable passed, or a zone under the eaves with one: the same blocks.
  const plain = brickStripeBlocks(zone, 6, id), withGable = brickStripeBlocks(zone, 6, id, {eavesM: 10, profile: [[0, 10], [3, 13], [6, 10]]});
  assert.deepEqual(withGable, plain);
  assert.equal(plain.length, 3); assert.ok(plain.every(b => b.widthM === 6 && b.leftM === 0));
  // A point gable 6 m wide rising 3 m over 10 m eaves (45 degree rakes): stripes at 10.2, 11.0, 11.8, 12.6 m.
  const g = brickStripeBlocks([{rise: [10.2, 13] as [number, number], pitch: 0.8, stripe: 0.3}], 6, id, {eavesM: 10, profile: [[0, 10], [3, 13], [6, 10]]});
  const h = (x: number) => 13 - Math.abs(x - 3);
  for (const b of g) {
    const top = b.bottomM + b.heightM;
    // Inside the outline with the inset at both ends, and narrower as they climb.
    assert.ok(h(b.leftM) >= top + GABLE_STRIPE.insetM - 1e-6 && h(b.leftM + b.widthM) >= top + GABLE_STRIPE.insetM - 1e-6, JSON.stringify(b));
    assert.equal(b.surface, 'accent');
  }
  assert.deepEqual(g.map(b => b.bottomM), [10.2, 11, 11.8]);
  for (let i = 1; i < g.length; i++) assert.ok(g[i].widthM < g[i - 1].widthM);
  // The topmost stripe (12.6-12.9 m) leaves under 0.3 m inside the apex: dropped, not squeezed.
  assert.ok(!g.some(b => b.bottomM === 12.6));
  // Two peaks (a crown on two parts of the front): one stripe per peak.
  assert.equal(crownSpansAt([[0, 10], [2, 12], [3, 10], [4, 10], [5, 12], [7, 10]], 7, 10.6).length, 2);
});

const dormered = (roof: Record<string, unknown>) => ({id: 'd', design: {fronts: [{gable: 'cornice', cornice: 'bracketed', storeys: 3, storeyHeights: [3.8, 3.4, 3.3], dormers: 1, dormerStyle: 'pediment', dormerBody: 'stone', dormerSize: {sill: 0.4, rise: 2, setback: 0.6}}],
  roof: {material: 'slate', source: 'front', ...roof}, palette: {}}, plots: [{n: 3}]} as unknown as AuthorAnswer);
// lennepkade-1-17 plot 3: strip eaves 13.68 m, 3DBAG max 16.5 m; the strip shows sky beside the dormer.
const lennep: ReadPlot[] = [{n: 3, use: 'residential', eavesM: 13.68, roofMaxM: 16.5}];

test('an author-stated low roof under proud dormers is kept; an unstated one still rises to the dormers', () => {
  const low = measuredFixes('d', dormered({pitchDeg: 30, rise: 0.3}), lennep, () => []);
  assert.equal(low.receipts.length, 0);
  assert.deepEqual(low.answer.design.roof, {material: 'slate', source: 'front', pitchDeg: 30, rise: 0.3});
  const steep = measuredFixes('d', dormered({pitchDeg: LOW_DORMER_ROOF.maxPitchDeg + 10, rise: 0.3}), lennep, () => []);
  assert.equal((steep.answer.design.roof as any).dormerFloor, true, 'a steep stated roof is no low roof');
  const unstated = measuredFixes('d', dormered({rise: 0.3}), lennep, () => []);
  assert.equal((unstated.answer.design.roof as any).dormerFloor, true, 'hals-69-79 rule unchanged without a stated pitch');
});

test('the revision pass prompt names the pass and the feel; the compare prompt is unchanged without it', () => {
  const base = {street: 'Jacob van Lennepkade', plots: 9, images: ['overview'], designs: '{}', digest: 'D', round: 2};
  const plain = patchPrompt(base);
  assert.match(plain, /Compare round 2\./);
  assert.doesNotMatch(plain, /revision pass/i);
  const rev = patchPrompt({...base, revise: {pass: 2, of: REVISE.passes}});
  assert.match(rev, /Revision pass 2\./);
  assert.ok(rev.includes(reviseFocus(2, 3)));
  assert.match(rev, /entablature/); assert.match(rev, /pitchDeg 25-35/);
  assert.equal(REVISE.passes, 3);
});

test('a dormer proud over a stated low roof passes within the 3DBAG max; unstated, steep or beyond the max still holds', () => {
  // lennepkade-1-17 plot 2 (158679): dormer top 17.01 m over a 15.33 m crown, 3DBAG max 16.48 m.
  const d = (statedRoof: Record<string, unknown> | undefined, factsMaxM = 16.48) => [{pand: '0363100012158679', dormers: {topM: 17.01, roofTopM: 15.33, factsMaxM, ...(statedRoof ? {statedRoof} : {})}}];
  assert.equal(dormersOnRoofCheck(d({pitchDeg: 30, rise: 0.3})).pass, true);
  assert.match(dormersOnRoofCheck(d({pitchDeg: 30, rise: 0.3})).detail, /proud over a stated low roof/);
  assert.equal(dormersOnRoofCheck(d(undefined)).pass, false, 'hals-69-79: no stated pitch');
  assert.equal(dormersOnRoofCheck(d({pitchDeg: 50, rise: 0.3})).pass, false);
  assert.equal(dormersOnRoofCheck(d({pitchDeg: 30, rise: 0.3, dormerFloor: true})).pass, false);
  assert.equal(dormersOnRoofCheck(d({pitchDeg: 30, rise: 0.3}, 15.5)).pass, false, 'over the measured building: air');
});

test('cornice heavy over an entablature with consoles: scrolled console blocks under a deeper corona; other styles unchanged', async () => {
  const {entablatureCornice, HEAVY_ENTABLATURE, ENTABLATURE} = await import('../../buildingRecipe/entablature.ts');
  // lennepkade-1-17 d3: rise 1.6, cap 0.35, architrave 0.12, five consoles across a 6.2 m front.
  const e = {rise: 1.6, cap: 0.35, frieze: 'trim' as const, architrave: 0.12, consoles: 5};
  assert.deepEqual(entablatureCornice(e, 14, 6.2, false), entablatureCornice(e, 14, 6.2), 'the plain entablature is the default');
  const plain = entablatureCornice(e, 14, 6.2), heavy = entablatureCornice(e, 14, 6.2, true);
  assert.equal(plain.layers[0].depthM, ENTABLATURE.capDepthM);
  assert.equal(heavy.layers[0].depthM, HEAVY_ENTABLATURE.capDepthM);
  const consoles = heavy.accents!.filter(a => a.profile === 'console'), plates = heavy.accents!.filter(a => a.id.startsWith('entablature-plate'));
  assert.equal(consoles.length, 5); assert.equal(plates.length, 5);
  for (const c of consoles) {
    assert.equal(c.widthM, HEAVY_ENTABLATURE.consoleM);
    assert.ok(Math.abs(c.bottomM + c.heightM - (14 - e.cap)) < 1e-6, 'hangs from the corona');
    assert.ok(c.depthM > plain.accents![0].depthM, 'projects further than the plain console');
  }
  const bare = {rise: 1.6, cap: 0.35, frieze: 'trim' as const};
  assert.deepEqual(entablatureCornice(bare, 14, 6.2, true), entablatureCornice(bare, 14, 6.2), 'dapper-1882: heavy without consoles is the plain entablature');
  for (const p of plates) assert.ok(p.bottomM >= 14 - e.rise - 1e-6 && p.depthM === HEAVY_ENTABLATURE.plateDepthM);
  // Every accent stays inside the cornice band (the recipe throws otherwise).
  for (const a of heavy.accents!) assert.ok(a.bottomM >= heavy.bottomM - 1e-6 && a.bottomM + a.heightM <= heavy.bottomM + heavy.heightM + 1e-6 && a.leftM >= 0 && a.leftM + a.widthM <= 6.2 + 1e-6, a.id);
});

test('revise patch: a field written as fronts[k].<path> targets front k (hals-69-79 restage, 2026-12-02)', () => {
  const p = normalisePatch({op: 'set', plot: 1, design: null, front: null, scope: 'front', field: 'fronts[0].dormerWindow', valueJson: '{"light":0.8}', why: ''} as never) as {field: string; front: number | null};
  assert.equal(p.field, 'dormerWindow');
  assert.equal(p.front, 0);
  const q = normalisePatch({op: 'set', plot: 1, design: null, front: 2, scope: 'front', field: 'fronts[0].bays', valueJson: '3', why: ''} as never) as {field: string; front: number | null};
  assert.equal(q.front, 2, 'an explicit front wins');
  const r = normalisePatch({op: 'set', plot: 1, scope: 'front', field: 'dormerWindow.light', valueJson: '1', why: ''} as never) as {field: string; front: number | null};
  assert.equal(r.field, 'dormerWindow.light');
  assert.equal(r.front, null);
});

test('revise patches leave the window lane\'s measured front split, bayWidths and eaves alone unless they cite new evidence (schuyt-18-34 plot 1)', async () => {
  const {applyPatches, describeForPatch, measuredOf} = await import('./comparePatch.ts');
  const {designsFromIntent} = await import('./designs.ts');
  const fs = await import('node:fs');
  const fd = designsFromIntent(JSON.parse(fs.readFileSync(new URL('./fixtures/schuyt-18-34-measured-split.json', import.meta.url), 'utf8')));
  const m = measuredOf(fd).get(0)!;
  assert.equal(m.split, 4);
  assert.deepEqual(m.bayWidthFronts, [3]);
  assert.equal(m.eaves, true);
  assert.match(describeForPatch(fd), /MEASURED .*plot 1: front split \(4 fronts/);
  const shares = () => (designsOfPlot(fd1(), 0)).map(f => f.share);
  let cur = fd;
  const fd1 = () => cur;
  const designsOfPlot = (x: typeof fd, i: number) => x.designs.find(d => d.id === x.plots[i].design)!.design!.fronts as unknown as {share: number; bays: number; bayWidths?: number[]; storeyHeights: number[]}[];
  const before = shares();
  // What the 2026-12-02 revision pass sent (revise-p2.json) and its like: a re-split, equal shares, bays over measured
  // bayWidths, a storey that lifts the eaves.
  const patches = [
    {op: 'split', plot: 1, houses: 4, why: 'four house fronts'},
    {op: 'set', plot: 1, design: null, front: 0, scope: 'front', field: 'share', valueJson: '0.25', why: 'equal fronts'},
    {op: 'set', plot: 1, design: null, front: 3, scope: 'front', field: 'bays', valueJson: '3', why: 'three windows'},
    {op: 'set', plot: 1, design: null, front: 1, scope: 'front', field: 'storeyHeights', valueJson: '[4.5, 3.7, 3.7]', why: 'a taller ground storey'},
    {op: 'set', plot: 1, design: null, front: 1, scope: 'front', field: 'balconies', valueJson: 'null', why: 'no balconies on the second front'},
  ] as never[];
  const r = applyPatches(fd, patches);
  cur = r.fd;
  const by = (k: number) => r.outcomes.find(o => o.patch === patches[k])!;
  assert.deepEqual(patches.map((_, k) => by(k).applied), [false, false, false, false, true], JSON.stringify(r.outcomes.map(o => o.why)));
  assert.match(by(0).why!, /measured/);
  assert.match(by(3).why!, /eaves/);
  assert.deepEqual(shares(), before);
  assert.deepEqual(designsOfPlot(cur, 0)[3].bayWidths, [3.3, 2.68]);
  // With new evidence the patch is weighed like any other.
  const e = applyPatches(fd, [{op: 'set', plot: 1, design: null, front: 3, scope: 'front', field: 'bays', valueJson: '3', why: 'three windows', newEvidence: 'the strip shows a third window column at 15.2 m the measurement read as wall'} as never]);
  assert.doesNotMatch(e.outcomes[0].why ?? '', /measured/);
});

test('author settlement: a shouldered gable scaled by the strip stays in the kit\'s ranges, a refused skyline scales nothing, a wide trading ground front keeps 8 bays (toussaint-53-71, lairesse-7-19)', async () => {
  const {measuredCrown, settleRefusals, GROUND_FRONT_MAX_BAYS} = await import('./author.ts');
  const plot = (skylineM: number, bagM: number) => ({crown: {widthM: 4, riseM: 4}, eaves: {skylineM, bagM, useM: bagM, why: ''}}) as never;
  const crown = {gable: 'shouldered', shouldered: {shoulder: 0.3, rise: 3.6, flatTop: 0.9}};
  // Skyline 13 m + 4 m crown over a 10 m line: 7 m measured, 1.8x: rise 6.5 would leave the kit's 0.3..5.
  const r = measuredCrown(crown, [plot(13, 12)], 10, 3);
  assert.deepEqual((r.crown as typeof crown).shouldered, {shoulder: 0.54, rise: 5, flatTop: 0.9});
  // The same skyline 4 m over 3DBAG was refused for the eaves: the authored gable stands.
  assert.equal(measuredCrown(crown, [plot(16, 12)], 10, 3).crown, crown);
  const answer = {design: {fronts: [{bays: 10, doorBay: 9}]}, plots: [{n: 6}], grounds: {}} as never;
  const s = settleRefusals(answer, ['house 061581: other ground floor needs a shopfront (or a historic groundFront)'], () => 6);
  const g = (s.answer.grounds as Record<string, {groundFront: {bays: string[]}}>)['plain-6'].groundFront.bays;
  assert.equal(g.length, GROUND_FRONT_MAX_BAYS);
  assert.equal(g.indexOf('door'), GROUND_FRONT_MAX_BAYS - 1);
});

test('frontage probe: a plain intent the validator accepts; only frontage refusals hold (helmers-14-26 155585, 2026-12-02)', async () => {
  const {frontageRefusal, probeIntent} = await import('./frontageProbe.ts');
  const {validateBlockFace} = await import('../intent.ts');
  const plot = (id: string, use: string) => ({pandId: `03631000121${id}`, slug: `x-${id}`, address: `X ${id}`, ground: {use, bag: ['woonfunctie'], agreement: 'bag-only'}});
  const ff = {face: 'probe-test', street: 'Tweede Helmersstraat', stripDate: '2024-11-12', pixelsPerMetre: 40, strip: {width: 1, height: 1, heightM: 17, image: 'strip.jpg'},
    plots: [plot('55585', 'residential'), plot('55586', 'shop')]} as never;
  assert.doesNotThrow(() => validateBlockFace(JSON.parse(JSON.stringify(probeIntent(ff)))));
  assert.match(frontageRefusal('0363100012155585: Grouped frontage is not a straight surveyed wall')!, /frontage of 155585/);
  assert.ok(frontageRefusal('Unsupported principal facade outset'));
  assert.equal(frontageRefusal('Invalid block face x: front front0.hoist must be boolean'), null);
  assert.equal(frontageRefusal('Dormer escapes surveyed footprint'), null);
});

test('revise roofline: a low roof is asked only on plots whose strip shows sky over the cornice (hals-69-79, ruysch-307-393)', async () => {
  const {roofline} = await import('./comparePatch.ts');
  const {skyOverCornice} = await import('./skyRoof.ts');
  assert.deepEqual(skyOverCornice([{sky: 0.9, leaf: 0, roof: 0.05, read: 0.9}, {sky: 0.3, leaf: 0, roof: 0.6, read: 0.9}, {sky: 0.9, leaf: 0, roof: 0, read: 0.2}]), [1]);
  assert.match(roofline([]), /keep the roof mass as drawn/);
  assert.doesNotMatch(roofline([]), /rise 0\.3/);
  assert.match(roofline([1, 4]), /plot\(s\) 1, 4 .*rise 0\.3/);
  assert.match(roofline(), /rise 0\.3/);
  assert.ok(reviseFocus(2, 3, []).includes(roofline([])));
});

test('triangle budget by front width: 375 per metre, 3000..6000 per front (bilder-236022-167243 236022 at 4692 over 17.8 m)', async () => {
  const {frontTriangleBudget, FRONT_BUDGET} = await import('../../buildingRecipe/gates.ts');
  assert.equal(FRONT_BUDGET.perMetre, 375);
  assert.equal(frontTriangleBudget([6]), 3000); // a narrow house keeps today's flat budget
  assert.equal(frontTriangleBudget([17.764]), 6000); // round(6661) capped at the ceiling
  assert.ok(4692 <= frontTriangleBudget([17.764]));
  assert.equal(frontTriangleBudget([10]), 3750);
  assert.equal(frontTriangleBudget([4, 30]), 9000); // per front, summed
  assert.ok(3539 > frontTriangleBudget([6.0])); // helmers-79-97 d2 still over: a real cost
});

test('exposure: opening-rows and colour are unread, not pass or hold, on strips the exposure check flags (helmers-79-97, bilder-236022-167243 r2)', async () => {
  const {exposureUnread, exposureFlagged} = await import('./stageVerdict.ts');
  // Exposures and checks as recorded on round 2 (inlined so the test does not need the artifacts).
  const P = (s: string) => `0363100012${s}`;
  const helmers = {
    plots: ['166780', '158584', '153134', '152281', '159566', '166425', '162865', '156928', '158996', '165956'].map(s => ({pandId: P(s)})),
    exposure: [[206.7, .413], [193.7, .394], [199.8, .479], [193.1, .409], [206.7, .494], [207.3, .539], [211, .511], [189.9, .308], [149.9, .177], [112.3, .055]].map(([meanLuma, clippedShare]) => ({meanLuma, clippedShare})),
    checks: [
      {id: 'opening-rows', design: 'd2', pass: false, detail: 'strip 2 vs model 4', pands: ['158584', '153134', '152281', '159566', '166425', '162865'].map(P)},
      {id: 'opening-rows', design: 'd3', pass: false, detail: 'strip 2 vs model 3', pands: ['156928', '158996', '165956'].map(P)},
      {id: 'colour', pass: false, detail: 'median 6.888'},
      {id: 'eaves', pass: false, detail: 'kept'},
    ],
    colourRatios: Object.fromEntries([['166780', 5.343], ['158584', 6.503], ['153134', 7.521], ['152281', 6.888], ['159566', 7.439], ['166425', 7.604], ['162865', 7.315], ['156928', 2.587], ['158996', 1.494], ['165956', 2.159]].map(([p, v]) => [P(p as string), v as number])),
  };
  const h = exposureUnread(helmers);
  assert.deepEqual(h.unread.map(c => `${c.id}/${c.design ?? ''}`), ['opening-rows/d2', 'opening-rows/d3', 'colour/']);
  assert.deepEqual(h.checks.map(c => c.id), ['eaves'], 'other failing checks still gate');
  assert.match(h.unread[2].detail, /^unread \(9 of 10 plots flagged/);
  const bilder = {
    plots: ['236022', '159868', '236711', '162572', '237294', '236474', '167243'].map(s => ({pandId: P(s)})),
    exposure: [49.1, 44.8, 44.5, 49.5, 51.3, 71.6, 51.5].map(meanLuma => ({meanLuma, clippedShare: 0})),
    checks: [
      {id: 'opening-rows', design: 'd1', pass: false, detail: 'strip 2 vs model 3', pands: [P('236022')]},
      {id: 'opening-rows', design: 'd5', pass: false, detail: 'strip 2 vs model 3', pands: [P('236474')]},
      {id: 'colour', pass: false, detail: 'median 0.502'},
    ],
    colourRatios: {[P('236022')]: 0.486, [P('236474')]: 0.534, [P('167243')]: 0.578},
  };
  const b = exposureUnread(bilder);
  assert.deepEqual(b.unread.map(c => `${c.id}/${c.design ?? ''}`), ['opening-rows/d1', 'colour/'], 'crushed walls (luma < 70) are unread');
  assert.deepEqual(b.checks.map(c => `${c.id}/${c.design}`), ['opening-rows/d5'], 'plot 6 reads at luma 71.6: its row count still gates');
  // Well-exposed majority: the colour ratio is re-read on the exposed plots and gates on that.
  const ok = exposureUnread({...bilder, exposure: bilder.exposure.map(e => ({...e, meanLuma: 120})), checks: [bilder.checks[2]]});
  assert.equal(ok.unread.length, 0); assert.equal(ok.checks[0].pass, false); assert.match(ok.checks[0].detail, /median 0\.578 on 1 well-exposed plots of 3 \(2 beyond the trust band/, 'round 12: 0.486 and 0.534 are beyond the colour patch trust band and do not vote');
  assert.equal(exposureFlagged(null), false); assert.equal(exposureFlagged({meanLuma: 120, clippedShare: 0.2}), true);
  // Passing checks and a run with no exposure are untouched.
  assert.deepEqual(exposureUnread({...helmers, exposure: undefined}).checks.length, 4);
});
