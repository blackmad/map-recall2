/**
 * Face round 12: neck proportions (obrecht-19-27 and vermeer-16-28 drew necks as chimneys a storey too tall).
 *   node --import tsx --test src/canalRecall/blockFace/lean/round12.test.ts
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {capDesignCrowns, crownShapeCap, measuredCrown} from './author.ts';

const plot = (o: Record<string, unknown>): any => ({pandId: 'p', widthM: 6.5, eaves: {bagM: 15.5, skylineM: 16.1, useM: 16.1, why: ''}, crown: null, roofMaxM: 20.57, ...o});

test('measuredCrown: a measured top stands no higher than 3DBAG\'s roof max (obrecht-19-27: 1.1 was "measured" to 1.93)', () => {
  // skyline 19.77 (2.25 m over 3DBAG eaves, inside the 2.5 m tolerance) + a 2.9 m crown reading: 6.57 m over the 16.1 m line
  const p = plot({eaves: {bagM: 17.52, skylineM: 19.77, useM: 19.77, why: ''}, crown: {widthM: 2.6, riseM: 2.9}, roofMaxM: 19.88});
  const before = measuredCrown({gable: 'neck', crownRise: 1.1}, [{...p, roofMaxM: null}], 16.1, 3.4);
  assert.equal(before.crown.crownRise, 1.93, 'without a 3DBAG max: the old reading');
  const r = measuredCrown({gable: 'neck', crownRise: 1.1}, [p], 16.1, 3.4);
  assert.equal(r.note, undefined, '19.88 + 0.3 - 16.1 = 4.08 m (1.2 storeys) is within 30 % of the author\'s 1.1: kept');
  assert.equal(r.crown.crownRise, 1.1);
});

test('crownShapeCap: a crown no taller than 1.25 x its span + 0.6 m, nor than 3DBAG allows; within it unchanged', () => {
  // vermeer-16-28 plot 2: a stepped point 1.4 storeys of 4.1 m over 0.48 of a 5.2 m plot
  const v = crownShapeCap({gable: 'step', crownStepCap: 'point', crownAt: {from: 0, to: 0.48}, crownRise: 1.4}, [plot({widthM: 5.2, roofMaxM: 12.92, eaves: {bagM: 8.5, skylineM: 10.13, useM: 10.13, why: ''}})], 10.13, 4.1);
  assert.equal(v.crown.crownRise, 0.75, 'span 2.5 m: cap 3.72 m, 3DBAG 12.92 + 0.3 - 10.13 = 3.09 m: 0.75 storeys');
  assert.match(v.note!, /crownRise 1.4 -> 0.75/);
  // obrecht-19-27: a neck over 0.34 of a 6.5 m plot at 1.3 storeys of 3.4 m
  const o = crownShapeCap({gable: 'neck', crownAt: {from: 0.33, to: 0.67}, crownNeckWidth: 0.8, crownRise: 1.3}, [plot({})], 16.1, 3.4);
  assert.equal(o.crown.crownRise, 0.99);
  // a full-width gable well inside both caps, a cornice, a shouldered gable: unchanged (same object)
  const ok = {gable: 'step', crownRise: 1};
  assert.equal(crownShapeCap(ok, [plot({})], 16.1, 3.4).crown, ok);
  const corn = {gable: 'cornice', crownRise: 3};
  assert.equal(crownShapeCap(corn, [plot({})], 16.1, 3.4).crown, corn);
  const sh = {gable: 'shouldered', shouldered: {shoulder: 2, rise: 4}};
  assert.equal(crownShapeCap(sh, [plot({})], 16.1, 3.4).crown, sh);
});

test('capDesignCrowns: shared designs per crown variant, own designs on their front; notes per change', () => {
  const designs: any[] = [
    {id: 'd1', type: {body: {storeyHeights: [3.9, 3.4]}, crowns: {main: {gable: 'cornice'}, neck: {gable: 'neck', crownAt: {from: 0.33, to: 0.67}, crownRise: 1.93}}}},
    {id: 'd2', design: {fronts: [{gable: 'step', crownAt: {from: 0, to: 0.48}, crownRise: 1.4, storeyHeights: [3.9, 4.1]}]}},
  ];
  const plots = [{pandId: 'a', design: 'd1'}, {pandId: 'b', design: 'd1', placement: {crown: 'neck'}}, {pandId: 'c', design: 'd2'}];
  const facts = [plot({pandId: 'a'}), plot({pandId: 'b'}), plot({pandId: 'c', widthM: 5.2, roofMaxM: 12.92, eaves: {bagM: 8.5, skylineM: 10.13, useM: 10.13, why: ''}})];
  const notes = capDesignCrowns(designs, plots, facts);
  assert.equal(notes.length, 2);
  assert.equal(designs[0].type.crowns.neck.crownRise, 0.99);
  assert.equal(designs[0].type.crowns.main.crownRise, undefined);
  assert.equal(designs[1].design.fronts[0].crownRise, 0.75);
  assert.deepEqual(capDesignCrowns(designs, plots, facts), [], 'idempotent');
});

test('reconcile: arched windows vs relieving arches by the design\'s majority read (mieris-14-22 round 11 drew relieving where 4 of 5 read segmental)', async () => {
  const {archMajority, readMismatches, reconcileInCode} = await import('./reconcile.ts');
  const read = (windowHead: string) => ({gable: 'none', stepCap: 'none', windowHead, ground: 'house', erker: 'none', cols: 3, wideCols: 0, colsSure: false}) as any;
  const plots: any[] = ['segmental', 'relieving', 'segmental', 'segmental', 'segmental'].map((h, i) => ({n: i + 1, use: 'residential', read: read(h)}));
  assert.equal(archMajority(plots), 'window');
  const answer = (windowHead: unknown): any => ({description: 'x', design: {fronts: [{id: 'front0', storeys: 4, bays: 3, gable: 'cornice', cornice: 'simple', windowHead}], roof: {material: 'slate'}, palette: {}}, plots: plots.map(p => ({n: p.n})), rhythm: {}, schemaLimits: []});
  const m = readMismatches('d1', answer({kind: 'relieving', tympanum: 'band'}), plots).filter(x => x.field === 'windowHead');
  assert.deepEqual(m.map(x => x.n), [1, 3, 4, 5], 'the majority plots are charged; plot 2 (the read that agrees with the drawing) is not');
  assert.match(m[0].fix, /arched themselves/);
  assert.deepEqual(readMismatches('d1', answer({kind: 'segmental'}), plots).filter(x => x.field === 'windowHead'), [], 'round 9\'s drawing passes');
  // split reads (2 and 2): no majority, the folded class stands
  assert.equal(archMajority(plots.slice(0, 4).map((p, i) => ({...p, read: read(i % 2 ? 'relieving' : 'segmental')}))), null);
  // the code fix draws the arched window on those plots, the kit accepting it
  const r = reconcileInCode('d1', answer({kind: 'relieving', tympanum: 'band'}), plots, () => []);
  const kinds = plots.map(p => { const c = r.answer.plots.find((x: any) => x.n === p.n)?.crown; return c && c !== 'main' ? (r.answer.crowns as any)[c].windowHead?.kind : (r.answer.design.fronts[0] as any).windowHead.kind; });
  assert.deepEqual(kinds, ['segmental', 'relieving', 'segmental', 'segmental', 'segmental']);
});

test('colour gate: a reading the patch distrusted (outside the trust band) does not hold; trusted plots still gate (obrecht-12-20)', async () => {
  const {stageVerdict, exposureUnread} = await import('./stageVerdict.ts');
  const plots = ['a', 'b', 'c', 'd', 'e'].map((pandId, i) => ({n: i + 1, pandId}));
  const exposure = plots.map(() => ({meanLuma: 120, clippedShare: 0.01}));
  const judge: any[] = [{plots: plots.map(p => ({n: p.n, verdict: 'pass', tags: []})), identicalPlots: 'n/a'}];
  const colour = {id: 'colour', pass: false, detail: 'strip over drawn (linear) median 0.466'} as any;
  // d1/d2 plots read 0.38-0.47 (left as authored), d3's patched plots 0.9-1.0
  const ratios = {a: 0.381, b: 0.469, c: 0.47, d: 0.92, e: 1.01};
  const v = stageVerdict({plots, checks: [colour], judge, exposure, colourRatios: ratios});
  assert.equal(v.holds.filter(h => h.id === 'colour').length, 0);
  assert.match(v.repairs.find(h => h.id === 'colour')!.what, /authored colour kept on 3 plot\(s\)/);
  const u = exposureUnread({plots, checks: [colour], exposure, colourRatios: ratios});
  assert.equal(u.checks.find(c => c.id === 'colour')!.pass, true, 'the trusted median 0.965 passes');
  // a trusted reading outside the bar still holds
  const off = stageVerdict({plots, checks: [colour], judge, exposure, colourRatios: {a: 0.6, b: 0.62, c: 0.65, d: 0.7, e: 0.6}});
  assert.equal(off.holds.filter(h => h.id === 'colour').length, 1);
  // every reading distrusted: unread, not held
  const all = exposureUnread({plots, checks: [colour], exposure, colourRatios: {a: 0.4, b: 0.45, c: 0.38, d: 0.41, e: 0.44}});
  assert.equal(all.checks.filter(c => c.id === 'colour').length, 0);
  assert.match(all.unread[0].detail!, /beyond the colour patch's trust band/);
});

test('screenedHold: a plot read under scaffold or a construction screen holds the face before the author (ruysdael-59-99)', async () => {
  const {screenedHold, FRONT_READ_SCHEMA} = await import('./frontRead.ts');
  const ids = ['a00146977', 'a00200136', 'a00167149', 'a00167274'];
  const read = (n: number, screen?: 'none' | 'scaffold' | 'screen'): any => ({n, family: 'red-brown', corniceM: 14, gableOverFullWidth: false, note: '', screen});
  assert.equal(screenedHold([read(1, 'none'), read(2, 'none')], ids), null);
  assert.equal(screenedHold([read(1), read(2)], ids), null, 'an answer cached before round 12 has no screen: never held');
  const h = screenedHold([read(1, 'none'), read(2, 'scaffold'), read(3, 'screen'), read(4, 'none')], ids);
  assert.match(h!, /^2 of 4 plot\(s\) under scaffold or a construction screen/);
  assert.match(h!, /2 200136 scaffold, 3 167149 screen/);
  assert.ok((FRONT_READ_SCHEMA.properties.plots.items.required as readonly string[]).includes('screen'), 'the read must answer it');
});

test('keepHueInFamily: a near-neutral drawn wall takes the photo hue, not its noise hue (wenslauer-1-35 dark brick drew teal)', async () => {
  const {keepHueInFamily, designHue} = await import('./colourPatch.ts');
  const {labOfHex} = await import('./frontRead.ts');
  const hueOf = (hex: string) => { const l = labOfHex(hex); return (Math.atan2(l[2], l[1]) * 180 / Math.PI + 360) % 360; };
  const chromaOf = (hex: string) => { const l = labOfHex(hex); return Math.hypot(l[1], l[2]); };
  // #505151 (hue ~195, C ~0.5) raised to C 9 along its own hue: the old teal
  const photo = [0x53, 0x48, 0x38], plots = [{pandId: 'a', design: 'd3'}, {pandId: 'b', design: 'd3'}];
  const h = designHue([{photo}, {photo}], plots, () => true, [1, 1, 1]).get('d3')!;
  assert.ok(h > 60 && h < 90, `photo hue warm: ${h}`);
  const fixed = keepHueInFamily('#505151', 'dark', 9, undefined, h);
  assert.ok(Math.abs(hueOf(fixed) - h) < 3, `takes the photo hue: ${hueOf(fixed)} vs ${h}`);
  assert.ok(Math.abs(chromaOf(fixed) - 9) < 0.8);
  const noHue = keepHueInFamily('#505151', 'dark', 9);
  assert.ok(chromaOf(noHue) < 2, 'no photo hue: the chroma is not raised along noise');
  // a coloured drawn wall keeps its own hue as before
  assert.equal(keepHueInFamily('#765343', 'red-brown', 16, undefined, 200), keepHueInFamily('#765343', 'red-brown', 16));
  assert.equal(designHue([{photo: [80, 80, 80]}], [{pandId: 'a', design: 'd'}], () => true, [1, 1, 1]).has('d'), false, 'a grey photo wall gives no hue');
});
