/**
 * Round B (David 2026-12-02, the Fable critique: make the description say what the photos show): hidden kit fields shown
 * to authors, front-read questions settled into existing fields, window size (windowSize.test.ts), per-axis windows and
 * the glass guard.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

test('5 glass guard: a glassTone equal to the wall is refused (miereveld-1-13 own-154971 #edc6ae on its #edc6ae wall)', async () => {
  const {settleGlassTones, dropWallGlass, glassIsWall} = await import('./glassRead.ts');
  assert.match(glassIsWall('#edc6ae', ['#ecc5ae'])!, /Delta E/);
  assert.equal(glassIsWall('#7d7461', ['#785545']), null, 'heije-40-56 d3: pale glass on brown brick is glass');
  const fd = {designs: [{id: 'own-154971', design: {fronts: [{}], palette: {brick: '#b17b60'}, notes: []}}, {id: 'd2', design: {fronts: [{}], palette: {brick: '#593b2d'}}}], plots: []} as any;
  const out = settleGlassTones(fd, [
    {design: 'own-154971', front: 0, glass: [237, 198, 174], wall: [238, 199, 175], samples: 2691, windows: 12},
    {design: 'd2', front: 0, glass: [86, 74, 50], wall: [60, 45, 35], samples: 6071, windows: 16},
  ]);
  assert.equal(fd.designs[0].design.fronts[0].glassTone, undefined, 'the wall read through the window cells is no glass');
  assert.match(out[0].receipt, /refused: it is the wall/);
  assert.equal(fd.designs[1].design.fronts[0].glassTone.colour, '#564a32');
  // An author's (or a revise patch's) glassTone equal to the drawn wall is dropped too, with a receipt.
  const fa = {designs: [{id: 'a', design: {fronts: [{glassTone: {colour: '#b07c5f', evidence: 'curtains'}}], palette: {brick: '#b17b60'}}}], plots: []} as any;
  assert.equal(dropWallGlass(fa).length, 1);
  assert.equal(fa.designs[0].design.fronts[0].glassTone, undefined);
  const fp = {designs: [{id: 't', type: {body: {glassTone: {colour: '#593b2e', evidence: 'x'}}, palettes: {m: {brick: '#a0a0a0'}}}}], plots: [{pandId: '1', design: 't', placement: {paletteOverrides: {brick: '#593b2d'}}}]} as any;
  assert.equal(dropWallGlass(fp).length, 1, 'a plot override is the wall too');
});

test('2 door kind: two house doors side by side settle doorPairs (+ pairTransom); an author doorLeaf takes the read arch it left out', async () => {
  const {settleDoorLeaves} = await import('./doorRead.ts');
  const rd = (n: number, o: Record<string, unknown>) => ({n, door: 'house-door' as const, spanM: 1.9, leaves: 2, panels: true, glazedUpper: 0.4, fanlightPanes: 6, arch: true, note: '', ...o});
  const fd = {designs: [{id: 'p', design: {fronts: [{doorBay: 0}], notes: []}}, {id: 'a', design: {fronts: [{doorBay: 1, doorLeaf: {span: 1.8, leaves: 2}}], notes: []}}],
    plots: [{pandId: '1', design: 'p'}, {pandId: '2', design: 'p'}, {pandId: '3', design: 'a'}]} as any;
  const reads = new Map([['1', rd(1, {pair: true, sharedFanlight: true, evidence: 'two doors under one fanlight'})], ['2', rd(2, {pair: true, sharedFanlight: true})], ['3', rd(3, {pair: false})]]);
  const out = settleDoorLeaves(fd, reads as any, () => 1.2);
  assert.equal(fd.designs[0].design.fronts[0].doorPairs, true);
  assert.equal(fd.designs[0].design.fronts[0].pairTransom, true);
  assert.equal(fd.designs[0].design.fronts[0].doorLeaf, undefined);
  assert.deepEqual(fd.designs[1].design.fronts[0].doorLeaf, {span: 1.8, leaves: 2, panels: true, glazedUpper: 0.4, fanlightPanes: 6, arch: true});
  assert.match(out[1].receipt, /author's doorLeaf kept; unstated panels, glazedUpper, fanlightPanes, arch/);
});

test('2 hidden roof: a roof a tree hides gets the cornice only (maes-106-114 plot 1), a shared type a placement roof', async () => {
  const {settleFrontAnswers} = await import('./frontAnswers.ts');
  const read = (o: Record<string, unknown>) => ({gable: 'unsure', stepCap: 'none', windowHead: 'flat', ground: 'house', erker: 'none', cols: 4, wideCols: 0, colsSure: true, ...o}) as any;
  const fd = {designs: [
    {id: 'own', design: {fronts: [{gable: 'point', crownRise: 0.6, crownAt: {from: 0.3, to: 0.7}, cornice: 'simple', dormers: 1, storeys: 4, hoist: false}], roof: {material: 'slate', form: 'saddle', source: 'front', evidence: 'roof hidden behind the tree; slate saddle roof'}, palette: {frame: '#2b2b2b'}, notes: []}},
    {id: 't', type: {body: {gable: 'cornice'}, crowns: {right: {gable: 'point'}}, palettes: {m: {frame: '#f0f0f0'}}, roof: {material: 'slate'}, notes: []}},
  ], plots: [{pandId: '1', design: 'own'}, {pandId: '2', design: 't', placement: {crown: 'right'}}, {pandId: '3', design: 't', placement: {crown: 'right'}}]} as any;
  const out = settleFrontAnswers(fd, [
    {pandId: '1', n: 1, read: read({roof: 'tree', frame: 'white', evidence: 'a lime crown over the cornice'})},
    {pandId: '2', n: 2, read: read({roof: 'not-in-frame', gable: 'none', frame: 'white'})},
    {pandId: '3', n: 3, read: read({roof: 'visible', gable: 'point', frame: 'white'})},
  ], {frameMeasured: new Set(['t'])});
  const f = fd.designs[0].design.fronts[0];
  assert.equal(f.gable, 'cornice'); assert.equal(f.crownRise, undefined); assert.equal(f.hoist, false, 'the hoist beam is a required front boolean (maes-106-114 compile)'); assert.equal(f.crownAt, undefined); assert.equal(f.dormers, undefined);
  assert.deepEqual({form: fd.designs[0].design.roof.form, material: fd.designs[0].design.roof.material}, {form: 'flat', material: 'slate'});
  assert.match(fd.designs[0].design.roof.evidence, /a tree hides the roof \(a lime crown/);
  assert.equal(fd.designs[0].design.palette.frame, '#f2f0ea', 'the eye read white frames where the strip measured none');
  assert.equal(fd.plots[1].placement.roof.form, 'flat');
  assert.equal(fd.plots[2].placement.roof, undefined, 'a plot whose roof is seen keeps the type roof');
  assert.equal(fd.designs[1].type.palettes.m.frame, '#f0f0f0', 'the strip measured this design: the eye does not overrule it');
  assert.ok(out.limits.some(l => /^roof: plot 2: the photo cuts the roof off; read, not drawn: no roof over the cornice, the shared crown kept/.test(l)));
  const {corniceOnly} = await import('./frontAnswers.ts');
  assert.deepEqual(corniceOnly({gable: 'flat', cornice: 'simple', hoist: false, dormers: 2}), {gable: 'flat', cornice: 'simple', hoist: false}, 'a flat front stays flat');
  // A cached answer (no roof, no frame) changes nothing.
  const fc = JSON.parse(JSON.stringify(fd)), before = JSON.stringify(fc);
  settleFrontAnswers(fc, [{pandId: '1', n: 1, read: read({gable: 'point'})}]);
  assert.equal(JSON.stringify(fc), before);
});

test('2 transient: a lesser wrap draws the building behind it; most plots wrapped still hold; cached answers hold as before', async () => {
  const {screenedHold, transientLines} = await import('./frontRead.ts');
  const p = (n: number, o: Record<string, unknown>) => ({n, family: 'brown', corniceM: 12, gableOverFullWidth: false, note: '', ...o}) as any;
  const ids = ['a00001', 'a00002', 'a00003', 'a00004'];
  const roundB = [p(1, {screen: 'scaffold', transient: 'scaffold', evidence: 'sheeted scaffold'}), p(2, {screen: 'none', transient: 'boarded'}), p(3, {screen: 'none', transient: 'none'}), p(4, {screen: 'none', transient: 'none'})];
  assert.equal(screenedHold(roundB, ids), null);
  assert.equal(transientLines(roundB, ids).length, 2);
  assert.match(transientLines(roundB, ids)[0], /scaffold in the photo \(sheeted scaffold\); read, not drawn/);
  assert.match(screenedHold(roundB.map(x => ({...x, screen: 'scaffold', transient: 'scaffold'})), ids)!, /4 of 4/);
  assert.match(screenedHold([p(1, {screen: 'scaffold'}), p(2, {screen: 'none'}), p(3, {screen: 'none'})], ids.slice(0, 3))!, /1 of 3/, 'a round-12 answer still holds');
});

test('2 ground run: the eye joins two plots the strip colour read splits (sun and shade); absent, the strip alone', async () => {
  const {groundRuns} = await import('./groundRun.ts');
  const fd = {designs: [{id: 'd', design: {fronts: [{groundFront: {kind: 'pui', colour: '#eeeeee'}}]}}], plots: [{pandId: '1', design: 'd'}, {pandId: '2', design: 'd'}, {pandId: '3', design: 'd'}]} as any;
  const reads = [{colour: [230, 225, 210], topM: 4}, {colour: [90, 80, 60], topM: 4}, null] as any;
  assert.deepEqual(groundRuns(fd, reads), []);
  assert.deepEqual(groundRuns(fd, reads, undefined, [true, true, true]), [[0, 1, 2]]);
  assert.deepEqual(groundRuns(fd, reads, undefined, [false, false, false]), []);
});
