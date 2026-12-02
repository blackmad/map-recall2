/**
 * Lean faces Round C: the storey count from the strip's window rows (storeyRows.ts) and the crown, apex and dormers
 * from the strip's skyline (crownAnchor.ts). Each settle is silent where it has nothing to say.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {readStoreys, settleStoreyRows, type StoreyFacts, type StoreyProfile, type StoreyRead} from './storeyRows.ts';
import {restoreAnchorCrowns, settleGableApex, settleStripDormers, towerShown, type PlotSkylines, type Skyline} from './crownAnchor.ts';
import type {FaceDesigns} from './designs.ts';

/** A synthetic profile: busy (1) on the window band of each storey, quiet (0.05) on the spandrels. */
function profile(eavesM: number, groundM: number, storeyM: number, n: number): StoreyProfile {
  const cell = 0.1, share: number[] = [];
  for (let v = 0; v < eavesM; v += cell) {
    const y = v + cell / 2;
    let busy = y > 0.6 && y < groundM - 0.4;
    for (let k = 0; k < n - 1; k++) { const b = groundM + k * storeyM; if (y > b + 0.7 && y < b + storeyM - 0.5) busy = true; }
    share.push(busy ? 1 : 0.05);
  }
  return {share, cell};
}

/** One own design with `storeys` on `pands`, a plain flat front (plus a crown when given). */
function face(storeys: number, pands: string[], crown: Record<string, unknown> = {}): FaceDesigns {
  return {face: 't', street: 't', sources: [], continuity: {} as FaceDesigns['continuity'],
    designs: [{id: 'd1', design: {fronts: [{id: 'front0', storeys, storeyHeights: Array(storeys).fill(3), ...crown}], palette: {}, notes: []} as never}],
    plots: pands.map(p => ({pandId: p, slug: p, address: p, groundFloor: 'residential', design: 'd1'}) as never)} as unknown as FaceDesigns;
}

test('storey rows: a 4-storey strip reads 4 under its cornice, the 5-storey comb loses', () => {
  const r = readStoreys(profile(15.2, 3.8, 3.4, 4), 15.2);
  assert.equal(r.storeys, 4);
  assert.ok(r.best!.score > (r.runnerUp?.score ?? 0));
  const five = readStoreys(profile(15.2, 3.6, 2.9, 5), 15.2);
  assert.equal(five.storeys, 5);
});

test('storey rows: BAG counted the attic (mieris-24-30, maes-106-114): 5 -> 4, receipt with evidence', () => {
  const pands = ['p1', 'p2', 'p3'], fd = face(5, pands);
  const read = readStoreys(profile(15.2, 3.8, 3.4, 4), 15.2);
  const reads = new Map<string, StoreyRead>(pands.map(p => [p, read]));
  const facts = new Map<string, StoreyFacts>(pands.map(p => [p, {bag: 5, strip: 5, roofOverEavesM: 2.4}]));
  const s = settleStoreyRows(fd, reads, facts);
  assert.equal(s.length, 1);
  assert.equal(s[0].to, 4);
  assert.match(s[0].receipt, /BAG counted the attic/);
  const f = (fd.designs[0].design!.fronts[0] as unknown as {storeys: number; storeyHeights?: number[]});
  assert.equal(f.storeys, 4);
  assert.equal(f.storeyHeights, undefined, 'the 5-long storey heights no longer fit');
});

test('storey rows: silent when the reads agree, on a flat roof, or when a plot states its storeys (byte-identical)', () => {
  const pands = ['p1', 'p2'];
  const four = readStoreys(profile(15.2, 3.8, 3.4, 4), 15.2), reads = new Map<string, StoreyRead>(pands.map(p => [p, four]));
  const agree = face(4, pands), before = JSON.stringify(agree);
  assert.deepEqual(settleStoreyRows(agree, reads, new Map(pands.map(p => [p, {bag: 4, strip: 4, roofOverEavesM: 2}]))), []);
  assert.equal(JSON.stringify(agree), before);
  // No roof volume over the eaves: BAG's fifth storey is a facade storey the reader missed; left alone.
  const flat = face(5, pands), flatBefore = JSON.stringify(flat);
  assert.deepEqual(settleStoreyRows(flat, reads, new Map(pands.map(p => [p, {bag: 5, strip: 5, roofOverEavesM: 0.4}]))), []);
  assert.equal(JSON.stringify(flat), flatBefore);
  const stated = face(5, pands);
  (stated.plots[0] as {placement?: unknown}).placement = {storeys: 5};
  assert.deepEqual(settleStoreyRows(stated, reads, new Map(pands.map(p => [p, {bag: 5, strip: 5, roofOverEavesM: 2.4}]))), []);
});

test('storey rows: hasebroek-90-98 keeps 4 (the facts\' strip count of 3 was the wrong one)', () => {
  const pands = ['p1', 'p2', 'p3'], fd = face(4, pands), before = JSON.stringify(fd);
  const reads = new Map<string, StoreyRead>(pands.map(p => [p, readStoreys(profile(13.6, 3.7, 3.3, 4), 13.6)]));
  assert.deepEqual(settleStoreyRows(fd, reads, new Map(pands.map(p => [p, {bag: 4, strip: 3, roofOverEavesM: 1.2}]))), []);
  assert.equal(JSON.stringify(fd), before);
});

const sky = (tops: (number | null)[]): Skyline => ({tops, stepM: 0.1});
const plot = (pandId: string, eavesM: number, strip: (number | null)[], drawn: (number | null)[], o: Partial<PlotSkylines> = {}): PlotSkylines =>
  ({pandId, eavesM, strip: sky(strip), drawn: sky(drawn), roofMaxM: Math.max(...strip.filter((v): v is number => v !== null)), stripTopM: 30, ...o});
/** A gable apex of `apex` over the eaves, triangular across `n` columns. */
const gable = (eaves: number, apex: number, n = 50) => Array.from({length: n}, (_, i) => +(eaves + apex * (1 - Math.abs(i - (n - 1) / 2) / ((n - 1) / 2))).toFixed(2));

test('gable apex (heije-40-56): a gable drawn 1.0 m under the strip\'s apex takes the strip\'s rise', () => {
  const fd = face(4, ['p1'], {gable: 'point', crownRise: 0.5});
  const s = settleGableApex(fd, [plot('p1', 14, gable(14, 2.4), gable(14, 1.4))]);
  assert.equal(s.length, 1);
  assert.equal(s[0].drawn, true);
  const rise = (fd.designs[0].design!.fronts[0] as unknown as {crownRise: number}).crownRise;
  assert.ok(rise > 0.7 && rise < 1.0, `rise ${rise}`);
});

test('gable apex: silent within tolerance, on a flat front, or when the apex is clipped at the strip top (byte-identical)', () => {
  const near = face(4, ['p1'], {gable: 'point', crownRise: 0.5}), b1 = JSON.stringify(near);
  assert.deepEqual(settleGableApex(near, [plot('p1', 14, gable(14, 1.6), gable(14, 1.4))]).filter(x => x.drawn), []);
  assert.equal(JSON.stringify(near), b1);
  const flat = face(4, ['p1']), b2 = JSON.stringify(flat);
  assert.deepEqual(settleGableApex(flat, [plot('p1', 14, gable(14, 2.4), Array(50).fill(14))]).filter(x => x.drawn), []);
  assert.equal(JSON.stringify(flat), b2);
  const clipped = face(4, ['p1'], {gable: 'point', crownRise: 0.5}), b3 = JSON.stringify(clipped);
  settleGableApex(clipped, [plot('p1', 14, gable(14, 2.4), gable(14, 1.4), {stripTopM: 16.3})]);
  assert.equal(JSON.stringify(clipped), b3);
});

test('crown anchor (mieris-24-30): the anchor\'s tower comes back where the strip shows a raised block', () => {
  const strip = [...Array(20).fill(17.6), ...Array(30).fill(16.4)];
  assert.ok(towerShown(plot('p1', 16.4, strip, Array(50).fill(16.4))));
  assert.ok(!towerShown(plot('p1', 16.4, Array(50).fill(16.4), Array(50).fill(16.4))));
  const fd = face(4, ['p1']), anchor = face(4, ['p1'], {tower: true, crownAt: [{from: 0, to: 0.4}]});
  const s = restoreAnchorCrowns(fd, anchor, [plot('p1', 16.4, strip, Array(50).fill(16.4), {anchor: sky(Array(50).fill(16.4))})]);
  assert.equal(s.filter(x => x.drawn).length, 1);
  assert.equal((fd.designs[0].design!.fronts[0] as unknown as {tower?: boolean}).tower, true);
  // Same structure: nothing restored, byte-identical.
  const same = face(4, ['p1']), b = JSON.stringify(same);
  assert.deepEqual(restoreAnchorCrowns(same, face(4, ['p1']), [plot('p1', 16.4, strip, Array(50).fill(16.4))]).filter(x => x.drawn), []);
  assert.equal(JSON.stringify(same), b);
});

test('strip dormers (honthorst-42-50): the anchor\'s dormer comes back where the strip stands over the cornice; never where the roof is hidden', () => {
  const strip = Array.from({length: 50}, (_, i) => i >= 10 && i < 20 ? 15.6 : 14);
  const anchor = face(4, ['p1'], {dormers: 1, dormerAt: [{from: 0.2, to: 0.4}], dormerStyle: 'flat'});
  const fd = face(4, ['p1']);
  const s = settleStripDormers(fd, [plot('p1', 14, strip, Array(50).fill(14))], {roofSeen: () => true, anchor});
  assert.equal(s.filter(x => x.drawn).length, 1);
  assert.equal((fd.designs[0].design!.fronts[0] as unknown as {dormers?: number}).dormers, 1);
  const hidden = face(4, ['p1']), b = JSON.stringify(hidden);
  settleStripDormers(hidden, [plot('p1', 14, strip, Array(50).fill(14))], {roofSeen: () => false, anchor});
  assert.equal(JSON.stringify(hidden), b);
});
