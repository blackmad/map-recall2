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
