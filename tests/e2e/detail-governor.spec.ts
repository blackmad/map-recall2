import { test, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { useEngine } from './helpers';
import { FRAME_POSES } from '../../scripts/perf/framePoses';

// The detail governor under a forced slow GPU (perf end-game lane 2, engine/detailGovernor.ts, engine/gpuBurn.ts). A
// parked rider at a pinned pose with the host drawing every frame; `?gpuBurn=<n>` adds a full-screen fragment load
// from BURN_AFTER_S for BURN_FOR_S seconds. The spec records the notch, the ladder and each second's share of drawn
// frames on time (within 1.5 target periods) and checks the governor stepped down under the load and came back to
// notch 0 within 30 s of its end. A timing spec: run it alone in the normal slot on a quiet GPU, never as a merge gate.
//   PW_PORT=<port> GPU_BURN=1500 /tmp/canal-pw.sh npx playwright test tests/e2e/detail-governor.spec.ts --project=desktop --workers=1
const BURN = Number(process.env.GPU_BURN ?? 1500);
const BURN_AFTER_S = Number(process.env.GPU_BURN_AFTER ?? 30);
const BURN_FOR_S = Number(process.env.GPU_BURN_FOR ?? 15);
const TAIL_S = Number(process.env.GPU_BURN_TAIL ?? 45);
const POSE = FRAME_POSES.find(p => p.name === (process.env.GOVERNOR_POSE ?? 'westerkerk'))!;

test('detail governor: steps down under a forced slow GPU and back after it', async ({ browser, baseURL }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop only');
  test.setTimeout(420_000);
  const context = await browser.newContext({ baseURL, viewport: { width: 1512, height: 982 }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  await page.addInitScript(() => { let seed = 0x5eed1234; Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 0x100000000; }; });
  await page.route(/3dbag|cesium3dtiles/i, route => route.abort());
  await page.route(/ingest\.(us\.)?sentry\.io|google-analytics|googletagmanager/, route => route.fulfill({ status: 200, body: '{}' }));
  await useEngine(page);
  const [lng, lat] = POSE.rider, face = POSE.face;
  await page.goto(`/canal-drive/?engine=own&travel=car&tier=high&gpuBurn=${BURN}&gpuBurnAfter=${BURN_AFTER_S}&gpuBurnFor=${BURN_FOR_S}#race=${lat},${lng},${lat},${lng},${face[1]},${face[0]}`);
  await expect.poll(() => page.evaluate(() => Boolean((window as any).canalRecallGame?.player?.x)), { timeout: 150_000 }).toBe(true);
  await expect.poll(() => page.evaluate(() => { const vm = (window as any).canalRecallGame.vectorMap; return vm.engine === 'own' && !!vm._threeBuildings?.ready && !!vm._detailGovernor; }), { timeout: 180_000 }).toBe(true);
  // Riding, parked, every frame drawn; per-second on-time shares from the host's render events.
  const t0 = await page.evaluate(() => {
    const g = (window as any).canalRecallGame, vm = g.vectorMap;
    g.state = 4; g._quizFreezesRide = () => false; g.player.handleInput = () => {};
    g.player.update = function () { this.speed = 0; this.vx = 0; this.vy = 0; };
    vm.host.renderOnChange = false;
    vm._gpuBurn?.restart();
    const rec = (window as any).__govRec = { intervals: [] as [number, number][], last: 0 };
    vm.host.on('render', () => { const t = performance.now(); if (rec.last) rec.intervals.push([t, t - rec.last]); rec.last = t; });
    return performance.now();
  });
  const total = BURN_AFTER_S + BURN_FOR_S + TAIL_S;
  const samples: { s: number; notch: number; pixelRatio: number; locked: boolean }[] = [];
  for (let s = 1; s <= total; s++) {
    await page.waitForTimeout(1000);
    samples.push({ s, ...(await page.evaluate(() => { const vm = (window as any).canalRecallGame.vectorMap; return { notch: vm.detailNotch, pixelRatio: vm.host.getPixelRatio(), locked: !!vm._detailGovernor?.locked }; })) });
  }
  const out = await page.evaluate((t0: number) => {
    const vm = (window as any).canalRecallGame.vectorMap, gov = vm._detailGovernor, rec = (window as any).__govRec;
    const target = gov.targetMs();
    const perSecond: { s: number; frames: number; onTime: number }[] = [];
    for (const [t, dt] of rec.intervals) {
      const s = Math.floor((t - t0) / 1000);
      const row = perSecond[s] ??= { s, frames: 0, onTime: 0 };
      row.frames++; if (dt <= 1.5 * target) row.onTime++;
    }
    return { target, steps: gov.steps, stats: gov.stats, history: (window as any).__canalPerf?.notchHistory ?? [], perSecond: perSecond.filter(Boolean), burned: vm._gpuBurn?.burned ?? 0, cadence: gov.cadence.periodMs };
  }, t0);
  mkdirSync('artifacts/detail-governor', { recursive: true });
  writeFileSync(`artifacts/detail-governor/${POSE.name}-burn${BURN}.json`, JSON.stringify({ burn: BURN, afterS: BURN_AFTER_S, forS: BURN_FOR_S, samples, ...out }, null, 1));
  console.log(`detail-governor burn ${BURN}: target ${out.target} ms, steps ${JSON.stringify(out.steps)}`);
  console.log(`per second on time: ${out.perSecond.map(r => (r.onTime / r.frames).toFixed(2)).join(' ')}`);
  console.log(`notch per second: ${samples.map(x => x.notch).join('')}`);
  const downs = out.steps.filter((s: any) => (s.kind === 'notch' && s.to > s.from) || s.kind === 'ladder' && s.step.kind !== 'pixelRatio' || (s.kind === 'ladder' && s.step.to < s.step.from));
  expect(downs.length, 'stepped down under the load').toBeGreaterThan(0);
  const end = BURN_AFTER_S + BURN_FOR_S;
  // Within 6 s of the load starting the frame is held again (a severe window goes straight to the pixel ladder,
  // integrator 2026-11-29): every second from burn + 6 s to the burn's end at >= 85 % on time, and the
  // window as a whole at >= 95 %. (Measured 2026-11-29: ladder at +2/+4/+6 s, then 0.88 0.93 and 1.00s.)
  const heldRows = out.perSecond.filter((r: any) => r.s >= BURN_AFTER_S + 6 && r.s < end);
  console.log(`held ${BURN_AFTER_S + 6}-${end} s: ${heldRows.map((r: any) => (r.onTime / r.frames).toFixed(2)).join(' ')}`);
  expect(heldRows.every((r: any) => r.onTime / r.frames >= 0.85), 'frames on time within 6 s of the load').toBe(true);
  const heldShare = heldRows.reduce((a: number, r: any) => a + r.onTime, 0) / heldRows.reduce((a: number, r: any) => a + r.frames, 0);
  expect(heldShare, 'held window on time overall').toBeGreaterThanOrEqual(0.95);
  const back = samples.find(x => x.s >= end && x.notch === 0 && samples.filter(y => y.s >= x.s).every(y => y.notch === 0));
  expect(back?.s ?? Infinity, 'back at notch 0 within 30 s of the load ending').toBeLessThanOrEqual(end + 30);
  await context.close();
});
