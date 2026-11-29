import test from 'node:test';
import assert from 'node:assert/strict';
import {applyWrite, ReviewError, stageTable, type MarksDoc} from './pilotReview.ts';

const faces = new Set(['nassau-145-152', 'ceintuurbaan-157-191~held-as-retail-conflict']);
const empty: MarksDoc = {revision: 0, faces: {}};
const now = '2026-11-29T20:00:00.000Z';

test('a mark, a note and a pin land on the face and bump the revision', () => {
  let d = applyWrite(empty, faces, {face: 'nassau-145-152', expectedRevision: 0, mark: 'wrong'}, now);
  d = applyWrite(d, faces, {face: 'nassau-145-152', expectedRevision: 1, note: 'plot 4 gable too flat'}, now);
  d = applyWrite(d, faces, {face: 'nassau-145-152', expectedRevision: 2, addPin: {x: 0.5, y: 0.1, layer: 'render', note: 'here'}}, now);
  assert.equal(d.revision, 3);
  const f = d.faces['nassau-145-152'];
  assert.equal(f.mark, 'wrong'); assert.equal(f.note, 'plot 4 gable too flat'); assert.equal(f.pins.length, 1);
  d = applyWrite(d, faces, {face: 'nassau-145-152', expectedRevision: 3, removePin: f.pins[0].id, mark: null}, now);
  assert.equal(d.faces['nassau-145-152'].pins.length, 0); assert.equal(d.faces['nassau-145-152'].mark, null);
  assert.equal(d.faces['nassau-145-152'].note, 'plot 4 gable too flat');
});

test('a variant key is a face; stale revisions, unknown faces and bad values are refused', () => {
  assert.equal(applyWrite(empty, faces, {face: 'ceintuurbaan-157-191~held-as-retail-conflict', expectedRevision: 0, mark: 'good'}, now).revision, 1);
  const code = (f: () => unknown) => { try { f(); } catch (e) { return (e as ReviewError).status; } return 0; };
  assert.equal(code(() => applyWrite(empty, faces, {face: 'nassau-145-152', expectedRevision: 3, mark: 'good'}, now)), 409);
  assert.equal(code(() => applyWrite(empty, faces, {face: '../etc', expectedRevision: 0, mark: 'good'}, now)), 404);
  assert.equal(code(() => applyWrite(empty, faces, {face: 'nassau-145-152', expectedRevision: 0, mark: 'meh' as any}, now)), 400);
  assert.equal(code(() => applyWrite(empty, faces, {face: 'nassau-145-152', expectedRevision: 0, addPin: {x: 2, y: 0, layer: 'photo', note: ''}}, now)), 400);
});

test('the stage table sums uncached calls of the listed accounts by stage and model', () => {
  const row = (stage: string, face: string, total: number, cached = false) => ({stage, model: 'claude-sonnet-5-5', face, cached, usage: {total}});
  const t = stageTable([row('author', 'a#r2', 50), row('author', 'a#r2', 10), row('judge', 'a#r2', 7), row('judge', 'a#r2', 99, true), row('author', 'b', 5)], ['a#r2']);
  assert.deepEqual(t, [{stage: 'author', model: 'claude-sonnet-5-5', calls: 2, tokens: 60}, {stage: 'judge', model: 'claude-sonnet-5-5', calls: 1, tokens: 7}]);
});
