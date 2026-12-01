import assert from 'node:assert/strict';
import test from 'node:test';
import { StagedPublish, type PublishStage } from './publishStages';

/** A frame queue the test advances by hand, and a log of which stage ran with which value. */
function rig(opts: { sliceFrames?: number[]; hurried?: () => boolean; maxSliceFrames?: number } = {}) {
  const frames: (() => void)[] = [];
  const log: string[] = [];
  const left = new Map<string, number>(); // value -> slice frames still to go
  const stages: PublishStage<string>[] = [
    { name: 'warm', slice: true, run: v => { const n = left.get(v) ?? (opts.sliceFrames?.shift() ?? 1); log.push(`warm:${v}`); if (n > 1) { left.set(v, n - 1); return false; } left.delete(v); return true; } },
    { name: 'facades', run: v => { log.push(`facades:${v}`); } },
    { name: 'roofs', run: v => { log.push(`roofs:${v}`); } },
    { name: 'overview', run: v => { log.push(`overview:${v}`); } },
  ];
  const p = new StagedPublish(stages, { frame: cb => { frames.push(cb); }, hurried: opts.hurried ?? (() => false) }, 3, opts.maxSliceFrames ?? 4);
  const tick = () => { const f = frames.splice(0); for (const cb of f) cb(); return f.length; };
  const drain = () => { let n = 0; while (tick()) n++; return n; };
  return { p, log, tick, drain, frames };
}

test('one stage a frame, in order, every listener ends on the value', () => {
  const r = rig();
  r.p.push('a');
  assert.equal(r.log.length, 0, 'nothing runs in the push itself');
  assert.equal(r.p.pending, true);
  const frames = r.drain();
  assert.deepEqual(r.log, ['warm:a', 'facades:a', 'roofs:a', 'overview:a']);
  assert.equal(frames, 4);
  assert.equal(r.p.pending, false);
});

test('a slice stage takes frames until done, then the next stage runs', () => {
  const r = rig({ sliceFrames: [3] });
  r.p.push('a');
  r.drain();
  assert.deepEqual(r.log, ['warm:a', 'warm:a', 'warm:a', 'facades:a', 'roofs:a', 'overview:a']);
});

test('a slice that never finishes gives way after maxSliceFrames', () => {
  const r = rig({ sliceFrames: [100], maxSliceFrames: 4 });
  r.p.push('a');
  r.drain();
  assert.deepEqual(r.log, ['warm:a', 'warm:a', 'warm:a', 'warm:a', 'facades:a', 'roofs:a', 'overview:a']);
});

test('a value pushed mid-way: the stages after take it, then the round comes back to the ones before', () => {
  const r = rig();
  r.p.push('a');
  r.tick(); r.tick(); // warm:a, facades:a
  r.p.push('b');
  r.drain();
  assert.deepEqual(r.log, ['warm:a', 'facades:a', 'roofs:b', 'overview:b', 'warm:b', 'facades:b']);
  assert.equal(r.p.pending, false);
});

test('values every frame with a slow warm: the facades still run within maxSliceFrames frames', () => {
  const r = rig({ sliceFrames: Array(50).fill(100), maxSliceFrames: 4 });
  for (let i = 0; i < 12; i++) { r.p.push(`v${i}`); r.tick(); }
  const firstFacades = r.log.findIndex(l => l.startsWith('facades:'));
  assert.ok(firstFacades >= 0 && firstFacades <= 4, `facades ran at frame ${firstFacades}`);
  // Between two facade runs at most maxSliceFrames warm frames and the two other listeners.
  const at = r.log.map((l, i) => l.startsWith('facades:') ? i : -1).filter(i => i >= 0);
  for (let k = 1; k < at.length; k++) assert.ok(at[k] - at[k - 1] <= 7, `gap ${at[k] - at[k - 1]}`);
  r.drain();
  for (const s of ['warm', 'facades', 'roofs', 'overview']) assert.equal(r.log.filter(l => l.startsWith(`${s}:`)).at(-1), `${s}:v11`);
});

test('hurried (something waits on the view): every stage at once, in the push, slices to the end', () => {
  let hurried = true;
  const r = rig({ sliceFrames: [5], hurried: () => hurried });
  r.p.push('a');
  assert.deepEqual(r.log, ['warm:a', 'warm:a', 'warm:a', 'warm:a', 'warm:a', 'facades:a', 'roofs:a', 'overview:a']);
  assert.equal(r.p.pending, false);
  hurried = false;
  r.p.push('b');
  r.tick();
  hurried = true; // the hold began mid-way: the next frame runs the rest
  r.tick();
  assert.deepEqual(r.log.slice(8), ['warm:b', 'facades:b', 'roofs:b', 'overview:b']);
});

test('flush runs what is behind; a throwing stage does not wedge the rest', () => {
  const frames: (() => void)[] = [];
  const log: string[] = [];
  const warn = console.warn; console.warn = () => {};
  try {
    const p = new StagedPublish<string>([
      { name: 'bad', run: () => { throw new Error('x'); } },
      { name: 'good', run: v => { log.push(v); } },
    ], { frame: cb => { frames.push(cb); }, hurried: () => false });
    p.push('a');
    frames.splice(0).forEach(cb => cb());
    frames.splice(0).forEach(cb => cb());
    assert.deepEqual(log, ['a']);
    p.push('b');
    p.flush();
    assert.deepEqual(log, ['a', 'b']);
    assert.equal(p.pending, false);
  } finally { console.warn = warn; }
});
