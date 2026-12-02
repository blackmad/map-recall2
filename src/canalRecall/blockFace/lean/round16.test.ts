/**
 * Face round 16: the never-worse guard compares the previous draw re-scored under the current code (hofmeyr-2-14 r15).
 *   node --import tsx --test src/canalRecall/blockFace/lean/round16.test.ts
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {keepBetterJudged} from '../../../../scripts/block-face/lean/never-worse.ts';

const write = (dir: string, files: Record<string, unknown>) => { fs.mkdirSync(dir, {recursive: true}); for (const [f, v] of Object.entries(files)) fs.writeFileSync(path.join(dir, f), typeof v === 'string' ? v : JSON.stringify(v)); };

/** A face dir with a new held draw, and a snapshot whose stored verdict (old gates) beats it. */
const setup = () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nw16-')), out = path.join(root, 'face'), snap = path.join(root, 'snap'), run = path.join(out, 'judged');
  // hofmeyr-2-14 r15: the new draw holds on dormers-on-roof (plots 2-4) and roof-over-sky (plot 5), 3 holds on 4 plots.
  write(run, {'verdict.json': {verdict: 'hold', holds: [{id: 'dormers-on-roof', plots: [2, 3, 4]}, {id: 'roof-over-sky', plots: [5]}, {id: 'souterrain', plots: [3]}]}});
  write(out, {'intent.json': '"new"', 'chunk.glb': 'new'});
  // Round 14's draw, stored verdict from round 14's gates: 2 holds on 4 plots.
  write(path.join(snap, 'judged'), {'verdict.json': {verdict: 'hold', holds: [{id: 'dormers-on-roof', plots: [2, 3, 4]}, {id: 'parapet-roof', plots: [5]}]}});
  write(snap, {'intent.json': '"r14"', 'chunk.glb': 'r14-old-compile'});
  return {root, out, snap, run};
};

test('keepBetterJudged without a re-score compares the stored verdict (the round 15 behaviour: round 14 kept)', () => {
  const {out, snap, run} = setup();
  const k = keepBetterJudged(out, run, snap);
  assert.equal(k.keep, 'prev');
  assert.equal(fs.readFileSync(path.join(out, 'chunk.glb'), 'utf8'), 'r14-old-compile');
});

test('keepBetterJudged with the previous draw re-scored under current gates: the new draw wins when the old one now holds worse', () => {
  const {out, snap, run, root} = setup();
  // Under round 15 gates round 14's draw also fails roof-over-sky and eaves on plot 5 and window-size on plot 5.
  const rescored = path.join(root, 'face', 'prev-rescore');
  write(rescored, {'verdict.json': {verdict: 'hold', holds: [{id: 'dormers-on-roof', plots: [2, 3, 4]}, {id: 'parapet-roof', plots: [5]}, {id: 'roof-over-sky', plots: [5]}, {id: 'eaves', plots: [5]}]}, 'intent.json': '"r14"', 'chunk.glb': 'r14-new-compile'});
  const k = keepBetterJudged(out, run, snap, rescored);
  assert.equal(k.keep, 'next');
  assert.equal(k.rescored, true);
  assert.equal(fs.readFileSync(path.join(out, 'chunk.glb'), 'utf8'), 'new');
});

test('keepBetterJudged keeps a re-scored previous draw that is still better, restoring its current-code compile', () => {
  const {out, snap, run, root} = setup();
  const rescored = path.join(root, 'face', 'prev-rescore');
  write(rescored, {'verdict.json': {verdict: 'stage', holds: [], repairs: []}, 'intent.json': '"r14"', 'chunk.glb': 'r14-new-compile'});
  const k = keepBetterJudged(out, run, snap, rescored);
  assert.equal(k.keep, 'prev');
  assert.equal(fs.readFileSync(path.join(out, 'chunk.glb'), 'utf8'), 'r14-new-compile', 'the re-scored compile goes back, not the old snapshot');
  assert.equal(JSON.parse(fs.readFileSync(path.join(run, 'verdict.json'), 'utf8')).keptPrevious.rescored, true);
  assert.ok(fs.existsSync(path.join(out, 'rejected-draw', 'judged', 'verdict.json')));
});
