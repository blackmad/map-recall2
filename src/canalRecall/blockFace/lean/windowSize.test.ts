/**
 * Lean window size (David 2026-12-01: hals-69-79 / schuyt-18-34 big windows drawn small) and band-brick storeys
 * (bilder-236022-167243 plot 1 drawn buff over brown): readings, settlement, the check, the verdict and the course rule.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {frameInclusive, clusterOpen, defaultWindowLine, drawnWindows, fitFrontSplit, readingDeltas, settleBaysFromRead, settleFaceWindows, settleWindows, splitCandidates, storeyBands, stripWindows, windowSizeCheck, type FrontWindowReading, type WindowsReading} from './windowSize.ts';
import {courseStoreysTowardPhoto, nearerWall} from './courseWall.ts';
import {stageVerdict} from './stageVerdict.ts';
import type {FaceDesigns} from './designs.ts';

test('storey bands: upper storeys from the ground, a basement skipped in the kit index', () => {
  assert.deepEqual(storeyBands([4, 3, 3], 1), [{storey: 1, band: [4, 7]}, {storey: 2, band: [7, 10]}]);
  // A basement (1.2 m) under a ground storey: groundStoreys 2, kit storeys 3.
  assert.deepEqual(storeyBands([1.2, 3, 3, 3], 2, 3), [{storey: 1, band: [4.2, 7.2]}, {storey: 2, band: [7.2, 10.2]}]);
});

test('cluster mask: wall 0, other clusters opening, unusable NaN', () => {
  const o = clusterOpen([0, 1, 2, 255]);
  assert.deepEqual([o[0], o[1], o[2]], [0, 1, 1]);
  assert.ok(Number.isNaN(o[3]));
});

/** A synthetic front: 6 m wide, storeys 4-7 and 7-10 m, two windows per storey of `w` m wide from sill to head (band shares). */
function grid(w: number, sill: number, head: number) {
  const cell = 0.1, cols = 60, topM = 10, rows = 100, open = new Float32Array(cols * rows);
  const bands = storeyBands([4, 3, 3], 1);
  for (const {band: [lo, hi]} of bands) for (const x0 of [1.5, 4.5 - w]) {
    for (let j = 0; j < rows; j++) {
      const v = topM - (j + 0.5) * cell;
      if (v < lo + sill * (hi - lo) || v > lo + head * (hi - lo)) continue;
      for (let i = Math.round(x0 / cell); i < Math.round((x0 + w) / cell); i++) open[j * cols + i] = 1;
    }
  }
  return {open, cols, rows, cell, topM, bands};
}

test('strip windows: width and per-storey sill/head from an opening grid', () => {
  const r = stripWindows(grid(1.2, 0.1, 0.85))!;
  assert.equal(r.count, 2);
  assert.equal(r.windowM, 1.2);
  // Height 0.75 of the storey less the sill ledge (0.1 m of 3 m).
  for (const s of r.storeys) { assert.ok(s); assert.ok(Math.abs(s!.heightShare - 0.72) < 0.04, `${s!.heightShare}`); assert.ok(Math.abs(s!.headShare - 0.85) < 0.04); }
});

test('drawn windows: per-storey medians of the glazed openings', () => {
  const bands = storeyBands([4, 3, 3], 1);
  const ops = [1, 4].flatMap(t => [[4.6, 6.1], [7.6, 9.1]].map(([y0, y1]) => ({t0: t, t1: t + 0.9, y0, y1})));
  const d = drawnWindows(ops, bands)!;
  // Glass plus the kit's frame on each side (0.06 m).
  assert.equal(d.windowM, 1.02);
  assert.equal(d.count, 2);
  assert.equal(d.storeys[0]!.heightShare, 0.54);
});

const reading = (pand: string, strip: WindowsReading | null, drawn: WindowsReading | null, design = 'd1'): FrontWindowReading => ({pandId: pand, design, front: 0, widthM: 6, strip, drawn});
const win = (w: number, h: number, head: number, count = 2): WindowsReading => ({windowM: w, count, runsM: [], storeys: [1, 2].map(s => ({storey: s, heightM: 3, sillM: 0, headM: 0, heightShare: h, headShare: head}))});

test('a reading counts only when the strip and the model show as many windows', () => {
  assert.equal(readingDeltas(reading('a', win(1.2, 0.7, 0.8, 3), win(0.9, 0.5, 0.75))).width, null);
  assert.equal(readingDeltas(reading('a', win(1.2, 0.7, 0.8), win(0.9, 0.5, 0.75))).width, 1.33);
});

test('settle: hals-69-79 shape, wider and taller windows on an equal-pier type', () => {
  const rs = ['a', 'b', 'c'].map(p => reading(p, win(1.2, 0.72, 0.8), win(0.9, 0.5, 0.75)));
  const s = settleWindows(rs, {storeys: 4, bays: 2});
  assert.equal(s.changes.windowShare, 0.4); // 2 x 1.2 m over 6 m
  assert.deepEqual(s.changes.windowHeights, [0.62, 0.72, 0.72, 0.54]);
  assert.deepEqual(s.changes.headLines, [0.82, 0.8, 0.8, 0.76]);
  assert.match(s.receipt, /strip window 1.2 m vs drawn 0.9 m/);
  // Within tolerance (round B: +-6 % width, +-0.04 of the storey): nothing written.
  assert.deepEqual(settleWindows(['a', 'b'].map(p => reading(p, win(0.93, 0.53, 0.76), win(0.9, 0.5, 0.75))), {storeys: 4, bays: 2}).changes, {});
  // Round B: 9 % wider and 0.06 taller now settle (round A's 12 % / 0.08 kept bast-18-30 d1's 0.92 m against 1.0 m).
  const b = settleWindows(['a', 'b'].map(p => reading(p, win(0.98, 0.56, 0.76), win(0.9, 0.5, 0.75))), {storeys: 4, bays: 2});
  assert.ok(b.changes.windowShare && b.changes.windowHeights);
});

test('round B: short reads are left out; a head off the drawn storey keeps its height; pre-1940 fallback', () => {
  // heije-40-56 storey 2: three plots read 0.41-0.44 (a dark lower sash) beside 0.66-0.75.
  const one = (h: number, head = 0.8): WindowsReading => ({windowM: 1, count: 2, runsM: [], storeys: [{storey: 1, heightM: 3, sillM: 0, headM: 0, heightShare: h, headShare: head}]});
  const rs = [0.41, 0.75, 0.72, 0.66, 0.44, 0.41].map((h, i) => reading(String(i), one(h), one(0.54, 0.77)));
  const s = settleWindows(rs, {storeys: 3, bays: 2});
  assert.equal(s.changes.windowHeights?.[1], 0.72);
  assert.match(s.receipt, /short reads left out/);
  // ruysdaelkade-61-71 d3: heads at 0.55 of a storey drawn off the photo's lines: the height still settles, the head is the drawn one.
  const off = ['a', 'b'].map(p => reading(p, one(0.52, 0.55), one(0.68, 0.85)));
  const o = settleWindows(off, {storeys: 3, bays: 2});
  assert.equal(o.changes.windowHeights?.[1], 0.53); // 0.68 - maxShrink 0.15
  assert.equal(o.changes.headLines?.[1], 0.85);
  // Nothing read on a pre-1940 front that states no size: the pre-1940 cell, said as a fallback; post-1940 keeps the kit's.
  const none = [reading('a', null, null)];
  const p = settleWindows(none, {storeys: 4, bays: 3}, undefined, {preWar: true});
  assert.equal(p.changes.windowShare, 0.65);
  assert.deepEqual(p.changes.windowHeights, [0.62, 0.7, 0.7, 0.7]);
  assert.ok(p.fallback.some(f => /pre-1940/.test(f)));
  const q = settleWindows(none, {storeys: 4, bays: 3});
  assert.deepEqual(q.changes, {});
  assert.ok(q.fallback.some(f => /kit default/.test(f)));
  // A stated size is never replaced by the default.
  assert.deepEqual(settleWindows(none, {storeys: 4, bays: 3, windowShare: 0.5, windowHeights: [0.6, 0.6, 0.6, 0.6]}, undefined, {preWar: true}).changes, {});
});

test('settle: bayWidths scale bayFill; piers margin is unsettled, never forced', () => {
  const rs = ['a', 'b'].map(p => reading(p, win(1.2, 0.5, 0.75), win(0.9, 0.5, 0.75)));
  const b = settleWindows(rs, {storeys: 3, bays: 2, bayWidths: [1, 1], bayFill: [0.3, 0.3]});
  assert.deepEqual(b.changes.bayFill, [0.4, 0.4]);
  const m = settleWindows(rs, {storeys: 3, bays: 2, piers: 'margin'});
  assert.equal(m.changes.windowShare, undefined);
  assert.equal(m.unsettled.length, 1);
});

test('default window line mirrors the kit (fit.ts)', () => {
  assert.deepEqual(defaultWindowLine({}, 0), {height: 0.62, head: 0.82});
  assert.deepEqual(defaultWindowLine({}, 2), {height: 0.56, head: 0.78});
  assert.deepEqual(defaultWindowLine({windowProportion: 'tall'}, 1), {height: 0.7, head: 0.86});
});

test('check: fails on agreed narrow windows, passes once settled, unread designs not gated', () => {
  const bad = windowSizeCheck(['a', 'b'].map(p => reading(p, win(1.2, 0.72, 0.8), win(0.9, 0.5, 0.75))));
  assert.equal(bad[0].pass, false);
  assert.match(bad[0].detail, /narrower than the photo's/);
  assert.equal(windowSizeCheck(['a', 'b'].map(p => reading(p, win(1.2, 0.72, 0.8), win(1.15, 0.7, 0.8))))[0].pass, true);
  assert.equal(windowSizeCheck([reading('a', null, win(0.9, 0.5, 0.75))])[0].pass, true);
  // And the stage verdict names it (rule 3).
  const v = stageVerdict({plots: [{n: 1, pandId: 'a'}, {n: 2, pandId: 'b'}], checks: bad, judge: [{plots: [], verdict: 'stage'} as never]});
  assert.equal(v.verdict, 'hold');
  assert.equal(v.holds[0].id, 'window-size');
  assert.deepEqual(v.holds[0].plots, [1, 2]);
});

const faceOf = (designs: FaceDesigns['designs'], plots: FaceDesigns['plots']): FaceDesigns => ({face: 'f', street: 's', sources: [], designs, plots, continuity: {} as never});
const plot = (pandId: string, design: string) => ({pandId, slug: pandId, address: pandId, groundFloor: {} as never, design});

test('settleFaceWindows writes a type body and an own design front, with receipts', () => {
  const fd = faceOf([{id: 't', type: {id: 't', body: {storeys: 3, bays: 2}, crowns: {}, grounds: {}, palettes: {}, evidence: []} as never}, {id: 'own-1', design: {fronts: [{storeys: 3, bays: 2}]} as never}],
    [plot('a', 't'), plot('b', 't'), plot('c', 'own-1')]);
  const resolved = [0, 1, 2].map(() => ({fronts: [{storeys: 3, bays: 2}]}));
  const rs = [reading('a', win(1.2, 0.5, 0.75), win(0.9, 0.5, 0.75), 't'), reading('b', win(1.2, 0.5, 0.75), win(0.9, 0.5, 0.75), 't'), reading('c', win(1.2, 0.5, 0.75), win(0.9, 0.5, 0.75), 'own-1')];
  const out = settleFaceWindows(fd, resolved, rs);
  assert.equal(out.length, 2);
  assert.equal((fd.designs[0].type!.body as any).windowShare, 0.4);
  assert.equal((fd.designs[1].design!.fronts[0] as any).windowShare, 0.4);
  assert.match(fd.designs[0].type!.notes![0], /^lean window size/);
});

test('course storeys: bilder 236022 (photo dark brown, brick #5a3a30, band #c8a860) loses its band-brick storeys', () => {
  assert.equal(nearerWall([53, 44, 40], '#5a3a30', '#c8a860'), 'brick');
  assert.equal(nearerWall([190, 160, 100], '#5a3a30', '#c8a860'), 'band');
  const front: Record<string, unknown> = {storeys: 4, bands: 'courses', courseStoreys: [1, 2, 3]};
  const fd = faceOf([{id: 'own-236022', design: {fronts: [front], palette: {brick: '#5a3a30', band: '#c8a860'}} as never}], [plot('a', 'own-236022')]);
  const r = courseStoreysTowardPhoto(fd, [[53, 44, 40]]);
  assert.equal(r.length, 1);
  assert.equal(front.courseStoreys, undefined);
  assert.equal(front.bands, 'courses');
  // A buff photo wall keeps them.
  const f2: Record<string, unknown> = {storeys: 4, bands: 'courses', courseStoreys: [1]};
  assert.equal(courseStoreysTowardPhoto(faceOf([{id: 'x', design: {fronts: [f2], palette: {brick: '#5a3a30', band: '#c8a860'}} as never}], [plot('a', 'x')]), [[190, 160, 100]]).length, 0);
  assert.deepEqual(f2.courseStoreys, [1]);
});

test('settle: the share uses each plot\'s own window count (blasius-74-110 159767 overrides 2 of the type\'s 3 bays)', () => {
  const two = {...reading('a', win(1.0, 0.5, 0.75), win(0.7, 0.5, 0.75)), widthM: 4};
  const three = ['b', 'c'].map(p => ({...reading(p, win(0.9, 0.5, 0.75, 3), win(0.7, 0.5, 0.75, 3)), widthM: 4.28}));
  // 0.9 x 3 / 4.28 = 0.63 on the three-bay plots, not 0.9 x 2 / 4.28 = 0.42 from the first plot's grid.
  assert.equal(settleWindows([two, ...three], {storeys: 4, bays: 2}).changes.windowShare, 0.63);
});

test('front split: schuyt-18-34 237370 (tower | 2 windows | French pair | French pair + sash) on BAG chain vertices and wall gaps', () => {
  // Window groups measured on the strip (white frames counted, groups 0.5 m), BAG front chain vertices along the span.
  const groupsM: [number, number][] = [[0.1, 5.1], [6.4, 7.5], [8.2, 10.4], [11.3, 13.8], [14.4, 15.2]];
  const cands = splitCandidates(groupsM, [0, 0.07, 0.98, 3.57, 3.83, 10.58, 16.83], 16.83);
  assert.ok(cands.includes(3.7) && cands.includes(7.85) && cands.includes(10.85));
  const s = fitFrontSplit({groupsM, candidatesM: cands, widthM: 16.83, bays: [1, 2, 1, 2], authorEdgesM: [4.23, 8.41, 12.6]})!;
  assert.deepEqual(s.edgesM, [3.7, 7.85, 10.85]);
  assert.deepEqual(s.authorCounts, [1, 1, 2, 1]);
  assert.equal(s.confirmed, undefined);
  assert.ok(Math.abs(s.shares.reduce((a, b) => a + b, 0) - 1) < 0.01);
  // A split that already holds the bays is confirmed, shares unchanged (bilder-236022-167243 236022).
  const c = fitFrontSplit({groupsM: [[0.5, 1.8], [2.4, 3.6], [4.1, 5.3], [6.5, 7.6], [8.2, 9.4], [10, 11.2]], candidatesM: [], widthM: 12, bays: [3, 3], authorEdgesM: [6]})!;
  assert.equal(c.confirmed, true);
  assert.deepEqual(c.shares, [0.5, 0.5]);
});

test('settle: one plot with unequal windows takes bayWidths + bayFill (schuyt 237370 h3: 2.5 m French window, 0.8 m sash)', () => {
  const r: FrontWindowReading = {pandId: '0363100012237370', design: 'own-237370', front: 3, widthM: 5.98,
    strip: {windowM: 2.5, count: 2, runsM: [[0.5, 3], [3.6, 4.4]], storeys: []}, drawn: {windowM: 1.62, count: 2, runsM: [], storeys: []}};
  const s = settleWindows([r], {storeys: 3, bays: 2});
  assert.deepEqual(s.changes.bayWidths, [3.3, 2.68]);
  assert.deepEqual(s.changes.bayFill, [0.76, 0.3]);
  assert.equal(s.changes.windowShare, undefined);
});

test('settle: merged or fragment runs are no per-cell windows (hofmeyr-2-14 077463: a tree merged runs of 3.5 and 5.8 m)', () => {
  const r: FrontWindowReading = {pandId: '0363100012077463', design: 'd3', front: 0, widthM: 23.7,
    strip: {windowM: 1.85, count: 6, runsM: [[0.2, 3.7], [4.1, 9.9], [10.6, 12.5], [13.3, 15.1], [16.4, 18.2], [20.6, 21]], storeys: []}, drawn: {windowM: 1.42, count: 6, runsM: [], storeys: []}};
  const s = settleWindows([r], {storeys: 5, bays: 6});
  assert.equal(s.changes.bayWidths, undefined);
  assert.equal(s.changes.bayFill, undefined);
  assert.match(s.receipt, /merge or fragment/);
});

test('bays from the front read: blasius-74-110 163439 draws 2 bays where the photo shows 2 columns, not the author\'s 3', () => {
  const front: Record<string, unknown> = {storeys: 4, bays: 3, doorBay: 2};
  const fd = faceOf([{id: 'own-163439', design: {fronts: [front]} as never}, {id: 'own-9', design: {fronts: [{storeys: 3, bays: 3}]} as never}],
    [plot('0363100012163439', 'own-163439'), plot('0363100012000009', 'own-9')]);
  const r = settleBaysFromRead(fd, [
    // The source round's check was on a shared design and passed on consensus; the plot's own design still takes the read.
    {id: 'opening-cols', design: 'd2', pass: true, detail: 'window columns: 155712 read 3 vs model 3; 163439 read 2 vs model 3'},
    // A range or a strip-wide read is not sure: kept.
    {id: 'opening-cols', design: 'own-9', pass: false, detail: 'window columns: 000009 read 4-5 vs model 3'},
  ]);
  assert.equal(r.length, 1);
  assert.equal(front.bays, 2);
  assert.equal(front.doorBay, 1);
});

test('round B: frame-inclusive strip read (bast-18-30 d1, heije-40-56 162489)', () => {
  const rd = (w: number, n: number, hs: (number | null)[]): WindowsReading => ({windowM: w, count: n, runsM: [], storeys: hs.map((h, i) => h === null ? null : {storey: i + 1, heightM: 3, sillM: 0, headM: 0, heightShare: h, headShare: 0.85})});
  // The frames read finds the same three windows, wider; the top storey's dark transom no longer splits the window.
  const c = frameInclusive(rd(1.0, 3, [0.7, 0.67, 0.38]), rd(1.2, 3, [0.7, 0.67, 0.63]))!;
  assert.equal(c.windowM, 1.2);
  assert.deepEqual(c.storeys.map(s => s?.heightShare), [0.7, 0.67, 0.63]);
  // White bands merged the front into one run: the plain width stays; a frames read 1.8x wider is a dressing, not a frame.
  assert.equal(frameInclusive(rd(1.0, 3, [0.7]), rd(4.1, 1, [0.7]))!.windowM, 1.0);
  assert.equal(frameInclusive(rd(1.0, 2, [0.5]), rd(1.8, 2, [0.5]))!.windowM, 1.0);
  // An implausible frames height (a band read as glass) is not taken.
  assert.equal(frameInclusive(rd(1, 2, [0.6]), rd(1, 2, [0.98]))!.storeys[0]!.heightShare, 0.6);
});

test('round B: a storey that would shrink far under the other storeys keeps its drawn windows (heije-40-56 d2 storey 2)', () => {
  const st = (s: number, h: number) => ({storey: s, heightM: 3, sillM: 0, headM: 0, heightShare: h, headShare: 0.75});
  const w = (hs: number[]): WindowsReading => ({windowM: 1, count: 2, runsM: [], storeys: hs.map((h, i) => st(i + 1, h))});
  const rs = ['a', 'b', 'c'].map(p => reading(p, w([0.67, 0.44, 0.76]), w([0.59, 0.55, 0.62])));
  const s = settleWindows(rs, {storeys: 4, bays: 2});
  assert.notEqual(s.changes.windowHeights?.[2], 0.44);
  assert.match(s.receipt, /storey 2: its read 0.44 is under 0.75 x the other storeys' 0.76; the drawn windows kept/);
});
