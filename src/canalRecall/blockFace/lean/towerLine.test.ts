/**
 * Tower plots against the strip (towerLine.ts, David on mieris-24-30 2026-12-02): a tower plot's eaves read off its tower
 * comes down to the cornice beside the tower, two towers meeting across a party wall rise to one line, and each tower's
 * rise follows its top. Silent (byte-identical) without a tower plot.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {settleTowerLine, type TopReader} from './towerLine.ts';
import type {FaceDesigns} from './designs.ts';

const H = 847, PPM = 40;
/** Two own designs as Frans van Mierisstraat 30 | 28: no. 30's tower over its right axis, no. 28's over its left. */
function mieris(towers: [{from: number; to: number} | null, {from: number; to: number} | null] = [{from: 1, to: 1}, {from: 0, to: 0}]): FaceDesigns {
  const front = (bays: number, storeyHeights: number[], tower: {from: number; to: number} | null, extra: Record<string, unknown> = {}) =>
    ({id: 'front0', gable: 'flat', bays, storeys: 4, storeyHeights, ...(tower ? {tower: {bays: tower, cap: 'flat', rise: tower.from === 0 ? 0.8 : 1}} : {}), ...extra});
  return {face: 't', street: 't', sources: [],
    continuity: {streetLevel: 'shared', corniceGroups: [], identical: [], partyClip: true, measuredEaves: [{pand: 'p2', stripRow: 279, evidence: 'cornice line 14.2 m'}]},
    designs: [{id: 'own-p1', design: {fronts: [front(2, [3.4, 3, 3, 2.9], towers[0], {bayWidths: [1, 2]})]}}, {id: 'own-p2', design: {fronts: [front(3, [3.8, 3.5, 3.5, 3.4], towers[1])]}}],
    plots: [{pandId: 'p1', slug: 'p1', address: '30', groundFloor: 'residential', design: 'own-p1'}, {pandId: 'p2', slug: 'p2', address: '28', groundFloor: 'residential', design: 'own-p2'}]} as unknown as FaceDesigns;
}
const plots = [{pandId: 'p1', px: [0, 183] as [number, number], eavesM: 16.4}, {pandId: 'p2', px: [183, 432] as [number, number], eavesM: 14.2}];
/** The strip as read on mieris-24-30: no. 30's raised block 17.27 m, no. 28's 16.77 m, 16.77 m over the party wall; cornices 14.88 | 14.2 m. */
const strip: TopReader = ([a, b], solid) => {
  if (a < 183 && b > 183) return 16.77;
  if (b <= 61) return solid >= 0.8 ? 14.88 : 16.38;
  if (a >= 60 && b <= 183) return 17.27;
  if (a >= 183 && b <= 267) return 16.77;
  return 14.2;
};
const towerOf = (fd: FaceDesigns, i: number) => (fd.designs[i].design!.fronts[0] as unknown as {tower: {rise: number}}).tower;

test('tower line (mieris-24-30): no. 30 eaves from the cornice beside its tower, both towers to the 16.77 m line at the party wall', () => {
  const fd = mieris(), r = settleTowerLine(fd, plots, strip, {heightPx: H, ppm: PPM});
  const me = fd.continuity.measuredEaves!.find(m => m.pand === 'p1')!;
  assert.equal(me.stripRow, Math.round(H - 14.88 * PPM));
  assert.match(me.evidence, /cornice beside the tower at 14\.88 m; the plot's 16\.4 m eaves read the tower's 17\.27 m top/);
  // One line: both rises put the towers at 16.77 m over their own eaves in their fitted upper storeys.
  const up1 = 2.9 * 14.88 / 12.3, up2 = 3.4 * 14.2 / 14.2;
  assert.equal(towerOf(fd, 0).rise, Math.round((16.77 - 14.88) / up1 * 100) / 100);
  assert.equal(towerOf(fd, 1).rise, Math.round((16.77 - 14.2) / up2 * 100) / 100);
  assert.ok(Math.abs(14.88 + towerOf(fd, 0).rise * up1 - (14.2 + towerOf(fd, 1).rise * up2)) < 0.03);
  assert.equal(r.length, 4);
  assert.match(r[1], /meet on their party wall, strip tops 17\.27 \| 16\.77 m: one raised block at the wall's 16\.77 m/);
});

test('tower line: towers that do not meet on the party wall, or stand more than shareM apart, keep their own tops', () => {
  // No. 28's tower over its right axis: not across the wall from no. 30's.
  const fd = mieris([{from: 1, to: 1}, {from: 2, to: 2}]), r = settleTowerLine(fd, plots, strip, {heightPx: H, ppm: PPM});
  assert.ok(!r.some(x => /meet on their party wall/.test(x)));
  // A step over 0.6 m at the wall is two blocks.
  const fd2 = mieris(), tall: TopReader = (px, s) => px[0] >= 60 && px[1] <= 183 ? 18.2 : strip(px, s);
  assert.ok(!settleTowerLine(fd2, plots, tall, {heightPx: H, ppm: PPM}).some(x => /meet on their party wall/.test(x)));
});

test('tower line: an eaves already under the tower top stays; silent without a tower plot (byte-identical)', () => {
  const fd = mieris(), before = JSON.stringify(fd.continuity);
  settleTowerLine(fd, [{...plots[0], eavesM: 14.9}, plots[1]], strip, {heightPx: H, ppm: PPM});
  assert.equal(JSON.stringify(fd.continuity), before);
  const none = mieris([null, null]), was = JSON.stringify(none);
  assert.deepEqual(settleTowerLine(none, plots, strip, {heightPx: H, ppm: PPM}), []);
  assert.equal(JSON.stringify(none), was);
});
