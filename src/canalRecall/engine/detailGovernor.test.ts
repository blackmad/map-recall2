import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Cadence, DetailGovernor, SETTLE_MS, governDetail, snapPeriod, type DetailStep } from './detailGovernor';
import { TIER_BUDGETS } from './frameBudget';
import { RenderGovernor } from '../renderGovernor';

const HZ120 = 1000 / 120, HZ60 = 1000 / 60;

/**
 * A simulated ride: a 120 Hz display (or `displayHz`) with the 60 fps cap, a GPU that needs `gpuMs(t, notch, ratio)`
 * per drawn frame. A drawn frame's interval is the cap period rounded up to whole display periods of its cost, with
 * a little deterministic jitter. Returns the steps and, per second, the share of drawn frames on time.
 */
function ride(g: DetailGovernor, seconds: number, gpuMs: (tMs: number, notch: number) => number, opts: { displayHz?: number; capFps?: number | null; ladder?: RenderGovernor } = {}) {
  const display = 1000 / (opts.displayHz ?? 120), cap = opts.capFps === undefined ? 60 : opts.capFps;
  const target = cap ? Math.max(display, 1000 / cap) : display;
  let t = 0, seed = 7;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
  const steps: { at: number; step: DetailStep }[] = [];
  const onTime: number[] = [];
  let sec = 0, secFrames = 0, secOk = 0;
  // The display ticks its animation frames whatever the GPU does (a compositor-side clock).
  let nextTick = 0;
  while (t < seconds * 1000) {
    const cost = gpuMs(t, g.notch) * (1 + rand() * 0.06);
    const periods = Math.max(1, Math.ceil(cost / target - 1e-9));
    const interval = periods * target;
    while (nextTick <= t + interval) { g.animationFrame(nextTick); nextTick += display; }
    t += interval;
    const s = g.drawnFrame(interval);
    if (s) steps.push({ at: t, step: s });
    secFrames++; if (interval <= 1.5 * target) secOk++;
    if (t >= (sec + 1) * 1000) { onTime.push(secOk / secFrames); sec++; secFrames = 0; secOk = 0; }
  }
  return { steps, onTime };
}

test('snapPeriod and the learned cadence', () => {
  assert.equal(snapPeriod(16.9), 1000 / 60);
  assert.equal(snapPeriod(8.1), 1000 / 120);
  assert.equal(snapPeriod(33.0), 1000 / 30);
  const c = new Cadence(60);
  for (let i = 0; i < 200; i++) c.tick(i * HZ120 + (i % 5 === 0 ? 3 : 0));
  assert.equal(c.periodMs, HZ120);
});

test('a machine that holds its frames never steps (David\'s Mac: ~6 ms GPU of 16.7)', () => {
  const g = new DetailGovernor({ budget: () => TIER_BUDGETS.high, capFps: () => 60 });
  const { steps } = ride(g, 600, () => 6);
  assert.deepEqual(steps, []);
  assert.equal(g.notch, 0);
});

test('a 30 Hz display (Low Power Mode) causes no step', () => {
  const g = new DetailGovernor({ capFps: () => 60 });
  const { steps } = ride(g, 300, () => 20, { displayHz: 30 });
  assert.deepEqual(steps, []);
  assert.equal(g.targetMs(), 1000 / 30);
});

test('forced slow GPU (?gpuBurn-style): steps down, holds the frame, and comes back after the burn', () => {
  // Burn from 30 s to 50 s: +11 ms, so notch 0 costs 17 ms (every frame two periods); each notch saves ~0.8 ms. (A burn
  // longer than UP_AFTER_MS meets the step back up while it still runs: that is the bounce below, which locks.)
  const saved = [0, 0.85, 1.3, 1.5, 1.5];
  const END = 50_000;
  const burn = (t: number) => (t >= 30_000 && t < END ? 11 : 0);
  const g = new DetailGovernor({ capFps: () => 60 });
  const { steps, onTime } = ride(g, 150, (t, n) => 6 + burn(t) - saved[n]);
  const notches = steps.map(s => (s.step.kind === 'notch' ? `${s.step.from}->${s.step.to}@${Math.round(s.at / 1000)}` : 'ladder'));
  const downs = steps.filter(s => s.step.kind === 'notch' && s.step.to > s.step.from);
  const ups = steps.filter(s => s.step.kind === 'notch' && s.step.to < s.step.from);
  assert.ok(downs.length >= 1, `stepped down: ${notches}`);
  // Within 6 s of the burn starting the frame is held again (>= 97 % on time in the seconds after the step).
  const firstDown = downs[0].at;
  assert.ok(firstDown - 30_000 <= 6_000, `first step ${firstDown - 30_000} ms after the burn: ${notches}`);
  const held = onTime.slice(Math.ceil(firstDown / 1000) + 1, END / 1000 - 1);
  assert.ok(held.every(x => x >= 0.97), `on time after the step: ${held.map(x => x.toFixed(2))}`);
  // Back to notch 0 within 30 s of the burn's end, no bounce (the burn is over), <= 2 reversals a minute.
  assert.equal(g.notch, 0, notches.join(' '));
  const back = ups[ups.length - 1].at;
  assert.ok(back - END <= 30_000, `back ${back - END} ms after the burn: ${notches}`);
  assert.equal(g.locked, false);
  const reversals = steps.slice(1).filter((s, i) => s.step.kind === 'notch' && steps[i].step.kind === 'notch'
    && Math.sign((s.step as any).to - (s.step as any).from) !== Math.sign((steps[i].step as any).to - (steps[i].step as any).from)).length;
  assert.ok(reversals / 2.5 <= 2, `reversals ${reversals} in 150 s`);
});

test('a bounce locks the notch for the ride', () => {
  // A steady load notch 0 cannot hold but notch 1 can: down, 20 s clean, up, slow again, down: locked.
  const saved = [0, 2.5, 2.5, 2.5, 2.5];
  const g = new DetailGovernor({ capFps: () => 60 });
  const { steps } = ride(g, 240, (_t, n) => 17.5 - saved[n]);
  const kinds = steps.map(s => (s.step.kind === 'notch' ? s.step.to - s.step.from : 0));
  assert.deepEqual(kinds.slice(0, 3), [1, -1, 1], JSON.stringify(steps.map(s => s.step)));
  assert.equal(g.locked, true);
  assert.equal(g.notch, 1);
  assert.equal(kinds.length, 3, 'no step after the lock');
});

test('past the last notch the ladder steps: pixel ratio, then shadows; pixels come back first', () => {
  const ladder = new RenderGovernor({ initialPixelRatio: 2, shadows: true, maxPixelRatio: 2 });
  const g = new DetailGovernor({ capFps: () => 60, ladder });
  // A load nothing but pixels helps: 20 ms at every notch until 60 s, then 6.
  const { steps } = ride(g, 150, t => (t < 60_000 ? 20 : 6), { ladder });
  const ladderSteps = steps.filter(s => s.step.kind === 'ladder');
  assert.ok(ladderSteps.length >= 1, 'the ladder took over');
  const first = ladderSteps[0].step as Extract<DetailStep, { kind: 'ladder' }>;
  assert.equal(first.step.kind, 'pixelRatio');
});

test('a severe window (>= 50 % missed) goes straight to the pixel ladder; milder ones walk the notches', () => {
  // A fill-bound burn: at pixel ratio r the GPU needs 6 + 20 r^2 / 4 ms (20 ms at 2x); notches save ~0.2 ms each.
  const ladder = new RenderGovernor({ initialPixelRatio: 2, shadows: true, maxPixelRatio: 2 });
  const g = new DetailGovernor({ capFps: () => 60, ladder });
  const burn = (t: number) => t >= 30_000 && t < 45_000;
  const { steps, onTime } = ride(g, 120, (t, n) => (burn(t) ? 6 + 20 * ladder.pixelRatio ** 2 / 4 : 6) - 0.2 * n, { ladder });
  const first = steps[0];
  assert.equal(first.step.kind, 'ladder', JSON.stringify(steps.map(s => s.step)));
  assert.ok(first.at - 30_000 <= 2_500, `first ladder step ${first.at - 30_000} ms after the burn`);
  // Frames on time within 6 s of the burn starting, and held until it ends.
  const held = onTime.slice(36, 44);
  assert.ok(held.every(x => x >= 0.97), `on time 36-44 s: ${held.map(x => x.toFixed(2))}`);
  assert.equal(steps.filter(s => s.step.kind === 'notch' && s.step.to > s.step.from).length, 0, 'no notch walked under a severe load');
  assert.equal(ladder.pixelRatio, 2, 'pixels back after the burn');
  // A mild load (share under 50 %) still walks the notches first.
  const mild = new RenderGovernor({ initialPixelRatio: 2, shadows: true, maxPixelRatio: 2 });
  const g2 = new DetailGovernor({ capFps: () => 60, ladder: mild });
  let k = 0;
  const r2 = ride(g2, 40, (_t, n) => ((k++ % 5 === 0) && n < 2 ? 20 : 6), { ladder: mild });
  assert.equal(r2.steps[0]?.step.kind, 'notch');
  assert.equal(mild.pixelRatio, 2);
});

test('feed-forward: a census over the ceiling is one notch down, without waiting for missed frames', () => {
  const g = new DetailGovernor({ budget: () => ({ ...TIER_BUDGETS.high, feedForward: 'act' }), capFps: () => 60 });
  // Settled (no change for FEED_SETTLE_MS) after some frames.
  for (let i = 0; i < 200; i++) g.drawnFrame(HZ60);
  const s = g.census({ triangles: 2_700_000, farTriangles: 100_000, draws: 300 });
  assert.deepEqual(s && s.kind === 'notch' ? [s.from, s.to, s.by] : null, [0, 1, 'feed-forward']);
  assert.equal(g.census({ triangles: 2_400_000, farTriangles: 0, draws: 300 }), null, 'settling after the change');
  for (let i = 0; i < 200; i++) g.drawnFrame(HZ60);
  assert.equal(g.census({ triangles: 2_350_000, farTriangles: 0, draws: 300 }), null, 'fits, no room to come back');
  for (let i = 0; i < 200; i++) g.drawnFrame(HZ60);
  const up = g.census({ triangles: 1_500_000, farTriangles: 0, draws: 300 });
  assert.deepEqual(up && up.kind === 'notch' ? [up.from, up.to] : null, [1, 0]);
  // Weighted, not raw: 3.4 M raw with 2.5 M far is 1.4 M weighted.
  for (let i = 0; i < 200; i++) g.drawnFrame(HZ60);
  assert.equal(g.census({ triangles: 3_400_000, farTriangles: 2_500_000, draws: 300 }), null);
});

test('the settle after ride start is not judged', () => {
  const g = new DetailGovernor({ capFps: () => 60 });
  const { steps } = ride(g, SETTLE_MS / 1000 - 1, () => 40);
  assert.deepEqual(steps, []);
});

test('gpuBurn query and window', async () => {
  const { gpuBurnFromQuery, gpuBurnActive } = await import('./gpuBurn');
  assert.equal(gpuBurnFromQuery('?engine=own'), null);
  assert.equal(gpuBurnFromQuery('?gpuBurn=0'), null);
  const o = gpuBurnFromQuery('?gpuBurn=400&gpuBurnAfter=30&gpuBurnFor=15')!;
  assert.deepEqual(o, { iterations: 400, afterS: 30, forS: 15 });
  assert.deepEqual([29, 30, 44, 45].map(t => gpuBurnActive(o, t)), [false, true, true, false]);
  assert.equal(gpuBurnActive(gpuBurnFromQuery('?gpuBurn=5')!, 1e6), true);
});

test('desktop high reports its feed-forward and never steps on counts alone', () => {
  const g = new DetailGovernor({ budget: () => TIER_BUDGETS.high, capFps: () => 60 });
  for (let i = 0; i < 200; i++) g.drawnFrame(HZ60);
  assert.equal(g.census({ triangles: 4_000_000, farTriangles: 0, draws: 400 }), null);
  assert.equal(g.notch, 0);
  assert.deepEqual(g.feedForwardReport, { weighted: 4_000_000, wouldStep: true, overCensuses: 1 });
});

test('high-tier softMaxNotch caps mild feedback at notch 1 when renderLoadMs is low, and allows deeper notches when renderLoadMs is high', () => {
  const ladder = new RenderGovernor({ initialPixelRatio: 2, shadows: true, maxPixelRatio: 2 });
  let renderLoad = 7.0; // M4 Pro typical load
  const g = new DetailGovernor({ capFps: () => 60, ladder, softMaxNotch: 1, renderLoadMs: () => renderLoad });
  let k = 0;
  // Mild missed frames (20 % missed) while renderLoad is 7 ms: caps at notch 1 and never drops DPR.
  ride(g, 60, () => ((k++ % 5 === 0) ? 34 : 6), { ladder });
  assert.equal(g.notch, 1);
  assert.equal(ladder.pixelRatio, 2);
  // Once sustained renderLoad exceeds 11 ms, governor is free to step deeper.
  renderLoad = 14.0;
  ride(g, 30, () => ((k++ % 5 === 0) ? 34 : 6), { ladder });
  assert.ok(g.notch >= 2, `expected notch >= 2 under high render load, got ${g.notch}`);
});

test('governDetail: a still rider\'s sparse repaints (render on change) are not slow frames when the host names its idle frames', () => {
  // Round 46 (lane governor-r46-20261212): a layer repainting at ~8 Hz over an idle 60 Hz host stepped the ladder down.
  const run = (withIdle: boolean) => {
    let t = 0, idle = 0;
    const listeners: Array<() => void> = [], rafs: Array<(t: number) => void> = [];
    const host = { on: (_e: 'render', l: () => void) => { listeners.push(l); }, getPixelRatio: () => 2, setPixelRatio: () => {} };
    const ladder = new RenderGovernor({ initialPixelRatio: 2, shadows: true, maxPixelRatio: 2 });
    const governor = new DetailGovernor({ capFps: () => 60, ladder });
    const steps: DetailStep[] = [];
    governDetail(host, governor, {
      active: () => true, applyNotch: () => {}, applyLadder: () => {}, onStep: s => steps.push(s),
      now: () => t, requestFrame: cb => { rafs.push(cb); },
      idleFrames: withIdle ? () => idle : undefined,
    });
    for (let frame = 1; frame <= 60 * 40; frame++) {
      t = frame * 1000 / 60;
      const cbs = rafs.splice(0); for (const cb of cbs) cb(t);
      // Every 8th animation frame draws (a ~7.5 Hz repaint); the others are idle.
      if (frame % 8 === 0) for (const l of listeners) l(); else idle++;
    }
    return steps;
  };
  assert.ok(run(false).some(s => s.kind === 'ladder'), 'judged as before: the sparse frames read as missed and step the ladder');
  assert.deepEqual(run(true), [], 'idle intervals are not judged: no step');
});
