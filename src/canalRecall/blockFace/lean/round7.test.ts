/**
 * Lean faces round 7 (face lane, 2026-12-02): guard rails that are no balcony (guardRails.ts) and the front read's
 * gable shoulders on a gable over part of the front (author.ts partialGableEaves); the budget pieces (exact settlements
 * before the repair call, revise focus plots, the compact digest, the pre-call estimate).
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {balconySills, GUARD_RAIL_RECEIPT, guardRailFronts, settleGuardRails} from './guardRails.ts';
import {guardMeasured, measuredOf, type Patch} from './comparePatch.ts';
import {partialGableEaves, settleRefusals, type AuthorAnswer} from './author.ts';
import {readingDeltas} from './windowSize.ts';
import {flaggedPlots} from './tokenReserve.ts';
import {compactDigest, keysOf} from './kitDigest.ts';
import {estimateCallTokens} from '../../../../scripts/lib/modelCall.ts';
import type {FaceDesigns} from './designs.ts';
import type {FrontWindowReading, StoreyReading} from './windowSize.ts';

const storey = (s: number, sill: number, height = 0.45): StoreyReading => ({storey: s, heightM: 3.3, sillM: 0, headM: 0, heightShare: height, headShare: +(sill + height).toFixed(2)});
const reading = (pandId: string, design: string, storeys: (StoreyReading | null)[]): FrontWindowReading => ({pandId, design, front: 0, widthM: 6,
  strip: {windowM: 1, count: 3, runsM: [], storeys}, drawn: {windowM: 1.3, count: 3, runsM: [], storeys: []}});
function face(balconies: Record<string, unknown> | undefined, bays = 3): FaceDesigns {
  return {face: 'f', street: 'S', sources: [], continuity: {} as never,
    designs: [{id: 'd1', type: {schemaVersion: 1, kind: 'house-type', id: 'd1', body: {bays, storeys: 4, ...(balconies ? {balconies} : {})}, notes: []} as never}],
    plots: ['A', 'B'].map(p => ({pandId: p, slug: p, address: p, groundFloor: {use: 'residential'}, design: 'd1'})) as never};
}
const body = (fd: FaceDesigns) => fd.designs[0].type!.body as Record<string, unknown>;

test('guard rails: a guard balcony over sash windows on a sill is dropped, with a receipt; a French window stays', () => {
  // heije-40-56 d4: storeys 1-3, bays 1-2 of 3; the strip's sills 0.25 / 0.14 / 0.06 and 0.27 / 0.13 up the storey.
  const rs = [reading('A', 'd1', [storey(1, 0.25), storey(2, 0.14), storey(3, 0.06)]), reading('B', 'd1', [storey(1, 0.27), storey(2, 0.13), null])];
  assert.deepEqual(balconySills(rs, [1, 2, 3]), {sillShare: 0.14, readings: 5});
  const fd = face({storeys: [1, 2, 3], bays: [1, 2], style: 'guard'});
  const g = settleGuardRails(fd, rs);
  assert.equal(g.length, 1);
  assert.equal(body(fd).balconies, undefined);
  assert.ok(fd.designs[0].type!.notes!.at(-1)!.startsWith(GUARD_RAIL_RECEIPT));
  // French windows (bellamy-113-121 d2's left bays read 0.01-0.08): kept.
  const french = face({storeys: [1, 2, 3], bays: [1, 2], style: 'guard'});
  assert.equal(settleGuardRails(french, [reading('A', 'd1', [storey(1, 0.01), storey(2, 0.03)]), reading('B', 'd1', [storey(1, 0.08)])]).length, 0);
  assert.ok(body(french).balconies);
});

test('guard rails: other styles, projecting guards, one balcony bay of three and too few readings are left alone', () => {
  const rs = [reading('A', 'd1', [storey(1, 0.3), storey(2, 0.3)]), reading('B', 'd1', [storey(1, 0.3)])];
  for (const b of [{storeys: [1, 2], bays: [1, 2], style: 'stone-console'}, {storeys: [1, 2], bays: [1, 2], style: 'guard', projecting: true}, {storeys: [1, 2], bays: [1], style: 'guard'}]) {
    const fd = face(b);
    assert.equal(settleGuardRails(fd, rs).length, 0, JSON.stringify(b));
    assert.deepEqual(body(fd).balconies, b);
  }
  const one = face({storeys: [1], bays: [0, 1, 2]});
  assert.equal(settleGuardRails(one, [reading('A', 'd1', [storey(1, 0.3)])]).length, 0, 'one reading');
  // A misread window row (a frieze: 0.2 of the storey) is no reading.
  assert.equal(balconySills([reading('A', 'd1', [storey(1, 0.3, 0.2), storey(2, 0.3, 0.98)])], [1, 2]).readings, 0);
  // A face without balconies is untouched (byte-identical).
  const none = face(undefined);
  const before = JSON.stringify(none);
  assert.equal(settleGuardRails(none, rs).length, 0);
  assert.equal(JSON.stringify(none), before);
});

test('guard rails: the revise guard refuses re-adding the balconies without new evidence', () => {
  const fd = face({storeys: [1, 2], bays: [1, 2], style: 'guard'});
  settleGuardRails(fd, [reading('A', 'd1', [storey(1, 0.3), storey(2, 0.3)])]);
  assert.deepEqual(measuredOf(fd).get(0)?.guardRails, [0]);
  assert.deepEqual(guardRailFronts([`${GUARD_RAIL_RECEIPT}, front 2: x`, 'other']), [2]);
  const patch = (newEvidence: string | null): Patch => ({op: 'set', plot: null, design: 'd1', front: null, scope: 'front', field: 'balconies', valueJson: '{"storeys":[1],"bays":[1],"style":"guard"}', why: 'rails', newEvidence} as never);
  assert.throws(() => guardMeasured(fd, patch(null)), /window guard/);
  assert.doesNotThrow(() => guardMeasured(fd, patch('the right bay on storey 1 is a French door down to the floor behind a rail')));
  // Without the receipt nothing is measured (byte-identical for every earlier face).
  assert.equal(measuredOf(face({storeys: [1], bays: [1, 2]})).size, 0);
});

test('partial gable eaves: the read shoulders of a gable over part of the front go back to 3DBAG eaves', () => {
  // heije-40-56 plot 5: read 13.9 m (shoulders), 3DBAG 13.39, gable over 0.24-0.88.
  const p = {gableOverFullWidth: true, eaves: {bagM: 13.39, skylineM: 14.38, useM: 13.9, readM: 13.9, why: 'front read cornice 13.9 m'}};
  const gable = {gable: 'point', crownAt: {from: 0.24, to: 0.88}};
  assert.equal(partialGableEaves(p, gable)!.useM, 13.39);
  // Unchanged: a full-width gable (lennepkade-19-43 plot 13), a plain cornice, twin gables, no read line, the read refused,
  // a read under 0.4 m over 3DBAG, a read that said the gable is not full width.
  assert.equal(partialGableEaves(p, {gable: 'step'}), null);
  assert.equal(partialGableEaves(p, {gable: 'point', crownAt: {from: 0.02, to: 0.98}}), null);
  assert.equal(partialGableEaves(p, {gable: 'cornice', crownAt: {from: 0.24, to: 0.88}}), null);
  assert.equal(partialGableEaves(p, {...gable, crownGroups: [{from: 0, to: 1}]}), null);
  assert.equal(partialGableEaves({...p, eaves: {...p.eaves, readM: undefined}}, gable), null);
  assert.equal(partialGableEaves({...p, eaves: {...p.eaves, useM: 14.38}}, gable), null);
  assert.equal(partialGableEaves({...p, eaves: {...p.eaves, bagM: 13.6}}, gable), null);
  assert.equal(partialGableEaves({...p, gableOverFullWidth: false}, gable), null);
});

test('window heights settle when the strip splits the columns (sash bars), the width does not', () => {
  const r = reading('A', 'd1', [storey(1, 0.25, 0.44)]);
  r.strip!.count = 6; r.drawn!.storeys = [{...storey(1, 0.02, 0.84)}];
  const d = readingDeltas(r);
  assert.equal(d.width, null);
  assert.equal(d.heights.get(1)!.d, -0.4);
});

test('exact settlements: projecting dropped from a platform balcony, a timber box drawn flat; other refusals left for the repair', () => {
  const answer = {design: {fronts: [{storeys: 4, bays: 3, balconies: {storeys: [1], bays: [1], style: 'stone-console', projecting: true}, dormerStyle: 'box', dormerBody: 'timber', shutters: 'x'}]}, plots: []} as unknown as AuthorAnswer;
  const errors = ['front front0.balconies.projecting: a stone-console balcony already projects; drop projecting', 'front front0.dormerBody: a box dormer is brick (or zinc, or stone)', 'front front0.shutters: not in the vocabulary'];
  const exact = settleRefusals(answer, errors, undefined, {drop: false});
  const f = exact.answer.design.fronts[0] as any;
  assert.equal(f.balconies.projecting, undefined);
  assert.equal(f.balconies.style, 'stone-console');
  assert.equal(f.dormerStyle, 'flat');
  assert.equal(f.dormerBody, 'timber');
  assert.equal(f.shutters, 'x', 'a refusal whose only settlement is a drop waits for the repair');
  assert.equal(exact.limits.length, 2);
  assert.equal((settleRefusals(answer, errors).answer.design.fronts[0] as any).shutters, undefined, 'after the repair it is dropped');
});

test('revise focus: the failing checks name their plots, at most four', () => {
  const plots = ['0363100012127322', '0363100012147904', '0363100012109054', '0363100012065334', '0363100012073446', '0363100012064006'].map((pandId, i) => ({pandId, design: i < 2 ? 'd1' : 'd2'}));
  assert.deepEqual(flaggedPlots([{pass: false, design: 'd1', detail: 'x'}, {pass: true, design: 'd2'}], plots), [1, 2]);
  assert.deepEqual(flaggedPlots([{pass: false, detail: 'dormers over their roof: 073446 dormer top 15.8 m'}], plots), [5]);
  assert.deepEqual(flaggedPlots([{pass: false, design: 'd2'}, {pass: false, design: 'd1'}], plots), [1, 2, 3, 4]);
  assert.deepEqual(flaggedPlots([{pass: true, design: 'd1'}], plots), []);
});

test('compact digest keeps the used fields and the prose; the pre-call estimate is near the ledger', () => {
  const digest = 'header\nfronts[].balconies.style: guard|stone-console\nfronts[].shutters: none|green\nroof.material: slate\n\nprose rules';
  assert.equal(compactDigest(digest, keysOf({balconies: {style: 'guard'}})), 'header\nfronts[].balconies.style: guard|stone-console\n\nprose rules');
  // text call, round 6 ledger: baerle-136-146 author-repair (36,671 chars) 21,329. Image calls (inline since round 9), the
  // round 9 ledger: the big calls a cap decides on (author, revise) within -15 % / +15 %; small calls (front read,
  // partition) may run over by a few thousand, never under.
  const est = (chars: number, images: number) => estimateCallTokens({system: '', prompt: 'x'.repeat(chars), images: Array(images).fill('i')});
  // [chars, images, ledger total]: text author-repair; bree author; ruysdaelkade author; maes-113 author; bree revise; maes-106 revise
  for (const [chars, images, total] of [[36671, 0, 21329], [43701, 8, 40667], [41828, 8, 42789], [37031, 2, 25121], [41656, 3, 27954], [34874, 3, 28196]]) {
    const e = est(chars, images);
    assert.ok(e > total * 0.85 && e < total * 1.15, `${chars}/${images}: ${e} vs ${total}`);
  }
  // bree front read 13,829; honthorst partition 3,613
  for (const [chars, images, total] of [[4600, 7, 13829], [1123, 1, 3613]]) {
    const e = est(chars, images);
    assert.ok(e >= total && e - total < 4500, `${chars}/${images}: ${e} vs ${total}`);
  }
});
