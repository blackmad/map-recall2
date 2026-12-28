import { writeFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { openRoute, waitForCity, withoutPainting } from './helpers';

// Render on change under ?engine=own (#129): the frame host draws only when something asked for a repaint (a camera
// move, an install, a fade), not every animation frame the simulation runs. Standing still, the world is not
// redrawn, the still frame is pixel-identical to a forced redraw, and input wakes the renderer at once.
//
//   PW_PORT=4523 npx playwright test render-on-change --project=desktop

test('standing still draws nothing, the still frame equals a redraw, and riding off draws at once', async ({ page }) => {
  test.setTimeout(420_000);
  await openRoute(page, { query: '?engine=own', viewMode: 'chase' });
  expect(await page.evaluate(() => (window as any).canalRecallGame.vectorMap.engine)).toBe('own');
  await page.evaluate(() => { const p = (window as any).canalRecallGame.player; Object.assign(p, { speed: 0, vx: 0, vy: 0 }); });
  // A landmark's card comes up beside a rider who stands near one, and lights the building: a drawing with a reason, not the subject.
  await page.evaluate(() => { const g = (window as any).canalRecallGame; g._clearLandmarkNotice?.(); g._updateLandmarks = () => {}; });
  await waitForCity(page);
  // Fades and late installs finish; then two quiet seconds draw nothing while the simulation keeps running.
  // On failure the poll's last value names who kept asking for repaints (the first app frames of each caller).
  await withoutPainting(page, () => expect.poll(() => page.evaluate(async () => {
    const host = (window as any).canalRecallGame.vectorMap.host, a = { ...host.stats }, callers: Record<string, number> = {};
    const own = host.triggerRepaint;
    host.triggerRepaint = function (...args: unknown[]) {
      const k = (new Error().stack ?? '').split('\n').slice(2, 4).map(l => l.trim().replace(/\(.*\//, '(').replace(/\?[^:)]*/, '')).join(' < ');
      callers[k] = (callers[k] ?? 0) + 1;
      return own.apply(this, args);
    };
    await new Promise(r => setTimeout(r, 2000));
    host.triggerRepaint = own;
    const renders = host.stats.frames - a.frames;
    // A square kilometre of ground still being worked out draws itself when it comes, whenever that is.
    const ground = (window as any).canalRecallGame.vectorMap._ownGround.status(), groundComing = Object.keys(ground.pending).length + ground.queued;
    return { renders, groundComing, simulated: host.stats.idleFrames - a.idleFrames > 0, ...(renders ? { callers } : {}) };
  }), { timeout: 240_000, intervals: [0] }).toEqual({ renders: 0, groundComing: 0, simulated: true }));

  // Only the engine's canvas: the HUD over it (the suburb card's fade, the minimap) changes on its own clock. Hidden by
  // visibility, which does not touch layout, so the canvas is neither resized nor redrawn by hiding it.
  const canvas = page.locator('canvas.engine-canvas');
  const hud = await page.addStyleTag({ content: 'body * { visibility: hidden !important; } canvas.engine-canvas { visibility: visible !important; }' });
  // The canals' ripples and what floats on them move with the clock, so a later redraw rightly differs there: hold it, and draw at it.
  await page.evaluate(() => {
    const w = window as any, clocks = { perf: performance.now.bind(performance), date: Date.now }, at = [clocks.perf(), clocks.date()];
    w.__canalRecallStillWater = 0;
    performance.now = () => at[0]; Date.now = () => at[1];
    w.__clocksRun = () => { delete w.__canalRecallStillWater; performance.now = clocks.perf; Date.now = clocks.date; };
    w.canalRecallGame.vectorMap.host.redraw();
  });
  // Who asks for a repaint while capturing (named in the failure: the iPhone run drew one frame here, 2026-11-01).
  const framesBefore = await page.evaluate(() => {
    const w = window as any, host = w.canalRecallGame.vectorMap.host, own = host.triggerRepaint;
    w.__captureCallers = {};
    host.triggerRepaint = function (...args: unknown[]) {
      const k = (new Error().stack ?? '').split('\n').slice(2, 6).map(l => l.trim().replace(/\(.*\//, '(').replace(/\?[^:)]*/, '')).join(' < ');
      w.__captureCallers[k] = (w.__captureCallers[k] ?? 0) + 1;
      return own.apply(this, args);
    };
    const ownResize = host.resize;
    host.resize = function (...args: unknown[]) {
      const before = host.viewport(), r = ownResize.apply(this, args), after = host.viewport();
      if (before.width !== after.width || before.height !== after.height || args[0]) {
        const k = `resize ${before.width}x${before.height} -> ${after.width}x${after.height}${args[0] ? ' (forced)' : ''}`;
        w.__captureCallers[k] = (w.__captureCallers[k] ?? 0) + 1;
      }
      return r;
    };
    // A vehicle's repaint names the pose key that changed (player-vehicles-source.js _poseKey: lng, lat, angle, visible,
    // altitude, surface pitch, zoom scale, ready | steer, lean, wheel spin).
    const vehicles = Object.values(w.canalRecallGame.vectorMap).filter((v: any) => v && typeof v._repaintOnChange === 'function') as any[];
    const ownRepaints = vehicles.map(v => v._repaintOnChange);
    vehicles.forEach(v => {
      const o = v._repaintOnChange;
      v._repaintOnChange = function () { const before = this._drawnKey; o.call(this); if (this._drawnKey !== before) { const k = `pose ${before} -> ${this._drawnKey}`; w.__captureCallers[k] = (w.__captureCallers[k] ?? 0) + 1; } };
    });
    w.__captureRestore = () => { host.triggerRepaint = own; host.resize = ownResize; vehicles.forEach((v, i) => { v._repaintOnChange = ownRepaints[i]; }); };
    return host.stats.frames;
  });
  const still = await canvas.screenshot({ animations: 'disabled' });
  const captured = await page.evaluate(() => { const w = window as any; w.__captureRestore(); return { frames: w.canalRecallGame.vectorMap.host.stats.frames, callers: w.__captureCallers }; });
  expect(captured.frames, `capturing draws nothing (repaints asked by ${JSON.stringify(captured.callers)})`).toBe(framesBefore);
  await page.evaluate(() => (window as any).canalRecallGame.vectorMap.host.redraw());
  const redrawn = await canvas.screenshot({ animations: 'disabled' });
  if (Buffer.compare(still, redrawn)) for (const [name, png] of [['still', still], ['redrawn', redrawn]] as const) writeFileSync(test.info().outputPath(`${name}.png`), png);
  expect(Buffer.compare(still, redrawn), 'the still frame is the frame a redraw makes').toBe(0);
  await page.evaluate(() => (window as any).__clocksRun());
  await hud.evaluate(el => el.remove());

  // The route's opening question can hold the ride (_quizFreezesRide): ArrowUp then moves nothing and nothing draws,
  // which is right. Riding off is the subject here, so the hold is lifted (2026-12-11: before the StepClock fix every
  // frame drew anyway, so this step never saw the hold).
  const before = await page.evaluate(() => { const g = (window as any).canalRecallGame; g._quizFreezesRide = () => false; return g.vectorMap.host.stats.frames; });
  await page.keyboard.down('ArrowUp');
  // Four frames in two seconds: more than a machine without a graphics card can paint, so there they are made and not painted.
  await withoutPainting(page, () => expect.poll(() => page.evaluate(() => (window as any).canalRecallGame.vectorMap.host.stats.frames), { timeout: 2000, intervals: [50] }).toBeGreaterThan(before + 3));
  await page.keyboard.up('ArrowUp');
});
