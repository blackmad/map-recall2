import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DetailGovernor, SETTLE_MS, UPLOAD_QUIET_BYTES, WINDOW_MS, type DetailStep } from './detailGovernor';
import { GovernorExcuse, PHASE_RING } from './governorExcuse';
import { HitchRecorder, HR_FLAG, PH } from './hitchRecorder';

// A 50 Hz display: every interval below is a whole number of ms, so the governor's 2 s windows fall where the test says.
const P = 20;

/**
 * A 50 Hz ride, past the settle: `frame(i, t)` (t: riding ms before the frame) gives each drawn frame's [interval, excusedMs, uploadBytes]. Returns the
 * steps. The cadence is learned from animation frames at the display period first.
 */
function ride(g: DetailGovernor, frames: number, frame: (i: number, t: number) => [number, number?, number?], untilMs = Infinity) {
  let t = 0;
  for (let i = 0; i < 120; i++) g.animationFrame(i * P);
  for (let i = 0; i < SETTLE_MS / P; i++) g.drawnFrame(P); // exactly the settle: window 0 starts at t = 0
  const steps: DetailStep[] = [];
  for (let i = 0; i < frames && t < untilMs; i++) {
    const [interval, excused, upload] = frame(i, t);
    t += interval;
    const s = g.drawnFrame(interval, excused ?? 0, upload ?? 0);
    if (s) steps.push(s);
  }
  return steps;
}

// Arrival hitches: every 10th frame 60 ms, of which 50 ms is a chunk install (cp3: 26 of 31 windows slow as shipped).
const arrivalHitch = (excuse: boolean) => (i: number): [number, number] => (i % 10 === 0 ? [60, excuse ? 50 : 0] : [P, 0]);

test('arrival hitches step the notch down without the excuse, and not with it', () => {
  const without = new DetailGovernor({ capFps: () => null });
  const down = ride(without, 1200, arrivalHitch(false));
  assert.ok(down.length >= 2, 'the shipped rule walks down on arrivals');
  assert.ok(without.notch >= 2);
  const g = new DetailGovernor({ capFps: () => null });
  assert.deepEqual(ride(g, 1200, arrivalHitch(true)), []);
  assert.equal(g.notch, 0);
  assert.equal(g.stats.excused, 120);
  assert.equal(g.stats.missed, 0);
});

test('zero excuse is the shipped rule exactly', () => {
  const a = new DetailGovernor({ capFps: () => null }), b = new DetailGovernor({ capFps: () => null });
  const sa = ride(a, 3000, i => [i % 7 === 0 ? 40 : P]);
  const sb = ride(b, 3000, i => [i % 7 === 0 ? 40 : P, 0, 0]);
  assert.deepEqual(sa, sb);
  assert.deepEqual({ ...a.stats }, { ...b.stats });
  assert.equal(a.stats.excused + a.stats.quiet + a.stats.noVerdict, 0);
});

test('an excuse that leaves the frame still long does not excuse it (submit and idle are never excused)', () => {
  // 60 ms frames with 20 ms of arrivals: 40 ms left is over 1.5 periods, so still missed.
  const g = new DetailGovernor({ capFps: () => null });
  const steps = ride(g, 1200, i => (i % 10 === 0 ? [60, 20] : [P, 0]));
  assert.ok(steps.length >= 1);
  assert.equal(g.stats.excused, 0);
});

test('a steadily slow GPU still steps down whatever is excused elsewhere', () => {
  const g = new DetailGovernor({ capFps: () => null });
  // Every frame 2 periods (GPU-bound, nothing excused) plus an excused arrival every 10th.
  const steps = ride(g, 1200, i => (i % 10 === 0 ? [80, 60] : [2 * P, 0]));
  assert.ok(steps.some(s => s.kind === 'notch' && s.to > s.from));
});

test('a 16 MiB upload: its frame and frames starting within two periods after it are not judged, no further', () => {
  // A large upload every 10th frame, then a 2-period stall frame (starts inside the quiet period: not judged). Without
  // the quiet period 10 % of frames miss and every window is slow.
  const pattern = (upload: number, stalls: number) => (i: number): [number, number, number] => {
    const k = i % 10;
    return k === 0 ? [P, 0, upload] : k <= stalls ? [2 * P, 0, 0] : [P, 0, 0];
  };
  assert.ok(ride(new DetailGovernor({ capFps: () => null }), 1800, pattern(0, 1)).length >= 1);
  const g = new DetailGovernor({ capFps: () => null });
  assert.deepEqual(ride(g, 1800, pattern(UPLOAD_QUIET_BYTES, 1)), []);
  assert.equal(g.stats.missed, 0);
  assert.equal(g.stats.quiet, 2 * 180);
  // A second stall frame starts two periods after the upload frame: judged, so the windows are slow again.
  const longer = new DetailGovernor({ capFps: () => null });
  assert.ok(ride(longer, 1800, pattern(UPLOAD_QUIET_BYTES, 2)).length >= 1);
  assert.equal(longer.stats.missed, 180);
  // A smaller upload starts no quiet period.
  assert.ok(ride(new DetailGovernor({ capFps: () => null }), 1800, pattern(UPLOAD_QUIET_BYTES - 1, 1)).length >= 1);
});

/** Mostly-excused stutter: about 70 % of the window's frames are excused 3-period hitches (none crosses a window). */
const stutter = (k: number, t: number): [number, number] => (k % 10 < 7 && t % WINDOW_MS <= WINDOW_MS - 3 * P ? [3 * P, 3 * P] : [P, 0]);
/** A slow window: every 5th frame a missed, unexcused 3-period frame (20 % missed). */
const slow = (k: number, t: number): [number, number] => (k % 5 === 0 && t % WINDOW_MS <= WINDOW_MS - 3 * P ? [3 * P, 0] : [P, 0]);

test('a window with under half its frames judged gives no verdict: no clean time, so no step up', () => {
  // Two slow windows step the feedback to notch 1; then clean and stutter windows alternate for 32 s. The clean
  // windows alone (16 s) are under UP_AFTER_MS, so the notch stays down; all-clean riding steps it back up.
  const run = (stutterOn: boolean) => {
    const g = new DetailGovernor({ capFps: () => null });
    const steps = ride(g, 2000, (i, t) => {
      const w = Math.floor(t / WINDOW_MS);
      if (w < 2) return slow(i, t);
      return stutterOn && w % 2 === 1 ? stutter(i, t) : [P, 0];
    }, 34 * 1000);
    return { g, steps };
  };
  const a = run(true);
  assert.deepEqual(a.steps.map(s => s.kind === 'notch' && [s.from, s.to]), [[0, 1]]);
  assert.ok(a.g.stats.noVerdict >= 6);
  const b = run(false);
  assert.deepEqual(b.steps.map(s => s.kind === 'notch' && [s.from, s.to]), [[0, 1], [1, 0]]);
});

test('a no-verdict window does not advance or reset the slow run', () => {
  // slow, no verdict, slow: one step (the run is 2 across the no-verdict window). slow, clean, slow: none.
  const run = (between: (k: number, t: number) => [number, number]) => {
    const g = new DetailGovernor({ capFps: () => null });
    return ride(g, 1000, (i, t) => (Math.floor(t / WINDOW_MS) === 1 ? between(i, t) : slow(i, t)), 3 * WINDOW_MS).filter(s => s.kind === 'notch').length;
  };
  assert.equal(run(stutter), 1);
  assert.equal(run(() => [P, 0]), 0);
});

// ---------------------------------------------------------------- the measure, against a real recorder

function rig() {
  let clock = 0;
  const rec = new HitchRecorder(() => clock);
  const ex = new GovernorExcuse(() => rec);
  const at = (t: number) => { clock = t; };
  return { rec, ex, at };
}

test('measure: arrival marks charged by overlap; off-frame arrivals come out of the entry lag', () => {
  const { rec, ex, at } = rig();
  // Previous render at 100. Off-frame chunk install 110-130 (it delays the next callback), callback entered at 132
  // for a rAF stamp of 117 (lag 15 ms, all of it the install), an in-frame landmark add of 8 ms, render at 145.
  rec.mark('chunk-install', 110, 20);
  at(132); rec.frameBegin(117);
  rec.mark('landmark-add', 133, 8);
  rec.mark('label-place', 141, 2); // steady frame work: never an arrival
  const excused = ex.measure(45, 145);
  assert.equal(ex.arrivalMs, 28);
  assert.equal(ex.lagMs, 0);
  assert.equal(excused, 28);
  // A mark before the interval is not charged.
  at(150); rec.frameEnd(HR_FLAG.drawn);
  rec.mark('chunk-install', 100, 5);
  at(170); rec.frameBegin(166);
  assert.equal(ex.measure(25, 170), 4); // unnamed entry lag only (the 100 ms mark lies before the interval)
});

test('measure: phase excess above 1.5x the running median, less in-frame arrivals; submit never', () => {
  const { rec, ex, at } = rig();
  let t = 0;
  const frame = (beforeRender: number, submit: number, arrival = 0) => {
    t += P; at(t); rec.frameBegin(t);
    rec.phase(PH.beforeRender, beforeRender);
    rec.phase(PH.submit, submit);
    if (arrival) rec.mark('chunk-install', t, arrival);
    at(t + 1);
    const v = ex.measure(P, t + 1);
    rec.frameEnd(HR_FLAG.drawn);
    return v;
  };
  for (let i = 0; i < PHASE_RING; i++) assert.equal(frame(2, 3), 0);
  // beforeRender 12 ms against a 2 ms median: 9 ms over 1.5x.
  assert.ok(Math.abs(frame(12, 3) - 9) < 0.05);
  // The same spike, of which 9 ms is a marked in-frame arrival: counted once (as the arrival).
  assert.ok(Math.abs(frame(12, 3, 9) - 9) < 0.05);
  // A submit spike (GL back-pressure) is never excused.
  assert.equal(frame(2, 30), 0);
  // A steadily slow phase is its own median.
  for (let i = 0; i < PHASE_RING; i++) frame(10, 3);
  assert.equal(frame(10, 3), 0);
});

test('measure: a render outside a callback reads no stale row; upload bytes summed', () => {
  const { rec, ex, at } = rig();
  at(10); rec.frameBegin(5); at(12); rec.frameEnd(HR_FLAG.drawn);
  // Redraw at 5000 with no callback in progress: the next row is unwritten (stamp 0).
  rec.mark('baked-install', 4990, 3, 6 * 1024 * 1024);
  assert.equal(ex.measure(40, 5000), 3);
  assert.equal(ex.lagMs, 0);
  assert.equal(ex.uploadBytes, 6 * 1024 * 1024);
  // No recorder (?hitchRecorder=0): nothing excused.
  assert.equal(new GovernorExcuse(() => null).measure(40, 5000), 0);
});

test('measure: full label-place pass (>= 4 ms) is excused', () => {
  const { rec, ex, at } = rig();
  at(100); rec.frameBegin(100);
  rec.mark('label-place', 102, 18);
  const excused = ex.measure(25, 125);
  assert.equal(ex.arrivalMs, 18);
  assert.equal(excused, 18);
});
