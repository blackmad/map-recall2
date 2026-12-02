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
