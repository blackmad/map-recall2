/**
 * Governor probe (lane governor-r46-20261212): the rider held still at Oud-West depth poses, dpr 2, governor on.
 * Per pose: drawn frames ('render' events) and repaint requests over a still window, who asked for the repaints
 * (top stack frames), and the governor's steps so far. GOV_FLAGS is appended to the URL; GOV_POSES picks poses.
 *   PW_PORT=4521 GOV_FLAGS='world=live' bash /tmp/canal-pw.sh npx playwright test tests/e2e/governor-probe.spec.ts --project=desktop --workers=1
 */
import { test, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openRoute, settleForShot } from './helpers';
import { DEPTH_POSES } from '../../scripts/perf/framePoses';

const FLAGS = (process.env.GOV_FLAGS || '').replace(/^[?&]/, '');
const OUT = join('artifacts', 'governor-probe', process.env.GOV_OUT || 'run');
const ONLY = (process.env.GOV_POSES || 'brederode-25-wsw,brederode-67-wsw,kinkerstraat-1903,c19-lennep-note').split(',').filter(Boolean);
const POSES = DEPTH_POSES.filter(p => ONLY.includes(p.name));
const SAMPLE_MS = Number(process.env.GOV_SAMPLE_MS || 6000);

test.use({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });

async function setPose(page: Page, lngLat: readonly [number, number], headingDeg: number): Promise<void> {
  await page.evaluate(({ lngLat, headingDeg }) => {
    const g = (window as any).canalRecallGame, l = g.osmLoader;
    const mLng = 111320 * Math.cos(l._lastCenterLat * Math.PI / 180), ppm = 3;
    g.player.x = l._lastOffsetX + (lngLat[0] - l._lastCenterLng) * mLng * ppm;
    g.player.y = l._lastOffsetY - (lngLat[1] - l._lastCenterLat) * 111320 * ppm;
    g.player.angle = (headingDeg - 90) * Math.PI / 180;
    Object.assign(g.player, { speed: 0, vx: 0, vy: 0 });
    g.player.handleInput = () => {};
    g._updateCanalQuiz = () => {}; g._updateBridgeQuiz = () => {};
    g.state = 4;
  }, { lngLat, headingDeg });
}

async function governor(page: Page) {
  return page.evaluate(() => {
    const vm = (window as any).canalRecallGame.vectorMap, rg = vm._renderGovernor, dg = vm._detailGovernor;
    return {
      pixelRatio: vm.host?.getPixelRatio?.() ?? null, notch: vm.detailNotch ?? null,
      ladder: rg ? { pixelRatio: rg.pixelRatio, shadows: rg.shadows, steps: rg.steps.length } : null,
      detailSteps: dg ? dg.steps.length : null, stats: dg ? { ...dg.stats } : null,
      steps: (window as any).__govSteps ?? [],
    };
  });
}

test('governor probe: still rider at Oud-West poses', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'one viewport is enough');
  test.setTimeout(1_500_000);
  mkdirSync(OUT, { recursive: true });
  page.on('console', m => {
    const t = m.text();
    if (t.includes('detail budget step')) console.log('STEP', t.slice(0, 300));
  });
  await page.addInitScript(() => {
    const w = window as any; w.__govSteps = [];
    const info = console.info.bind(console);
    console.info = (...a: any[]) => { if (String(a[0]).includes('detail budget step')) w.__govSteps.push({ at: Math.round(performance.now()), step: JSON.stringify(a[1]) }); info(...a); };
  });
  const query = `?engine=own&cam=fps${FLAGS ? `&${FLAGS}` : ''}`;
  await openRoute(page, { travelMode: 'car', query, abortHeavyTiles: true });
  await page.evaluate(() => {
    const g = (window as any).canalRecallGame, vm = g.vectorMap;
    g.player.handleInput = () => {};
    if (!vm.fpsCameraOn()) vm.setFpsCamera(true);
    // Count drawn frames and repaint requests; keep the callers of the requests.
    const w = window as any, host = vm.host;
    w.__gov = { renders: 0, intervals: [] as number[], last: 0, repaints: 0, callers: {} as Record<string, number>, on: false };
    host.on('render', () => { const s = w.__gov, t = performance.now(); s.renders++; if (s.on && s.last) s.intervals.push(t - s.last); s.last = t; });
    const orig = host.triggerRepaint.bind(host);
    host.triggerRepaint = (...a: any[]) => {
      const s = w.__gov; s.repaints++;
      if (s.on) {
        const st = (new Error().stack || '').split('\n').slice(2, 6).map(l => l.trim().replace(/\(?https?:\/\/[^/]+\//, '').replace(/\?v=[^:]*/, '')).join(' < ');
        s.callers[st] = (s.callers[st] || 0) + 1;
      }
      return orig(...a);
    };
    // Who asks the flag layer to rebuild (round 46's flag masts), when it exists.
    const fl = w.__canalFlags;
    w.__gov.flagReq = {} as Record<string, number>;
    if (fl?.rebuilds?.request) {
      const req = fl.rebuilds.request.bind(fl.rebuilds);
      fl.rebuilds.request = (...a: any[]) => {
        const s = w.__gov;
        if (s.on) { const st = (new Error().stack || '').split('\n').slice(2, 7).map(l => l.trim().replace(/\(?https?:\/\/[^/]+\//, '').replace(/\?v=[^:]*/, '')).join(' < '); s.flagReq[st] = (s.flagReq[st] || 0) + 1; }
        return req(...a);
      };
    }
  });
  await page.addStyleTag({ content: `body > *:not(#vector-map) { visibility: hidden !important; } .maplibregl-control-container { display: none !important; }` });

  const out: any[] = [];
  for (const pose of POSES) {
    await setPose(page, pose.rider, pose.bearing);
    await page.waitForTimeout(3000);
    await setPose(page, pose.rider, pose.bearing);
    const settle = await settleForShot(page, pose.name, 90_000);
    await setPose(page, pose.rider, pose.bearing);
    await page.waitForTimeout(1500);
    const before = await governor(page);
    await page.evaluate(() => { const s = (window as any).__gov; s.on = true; s.renders = 0; s.repaints = 0; s.intervals = []; s.last = 0; s.callers = {}; s.flagReq = {}; });
    await page.waitForTimeout(SAMPLE_MS);
    const sample = await page.evaluate(() => {
      const s = (window as any).__gov; s.on = false;
      const iv = [...s.intervals].sort((a: number, b: number) => a - b), q = (p: number) => iv.length ? Math.round(iv[Math.min(iv.length - 1, Math.floor(p * iv.length))] * 100) / 100 : null;
      const callers = Object.entries(s.callers as Record<string, number>).sort((a, b) => b[1] - a[1]).slice(0, 8);
      const flagReq = Object.entries(s.flagReq as Record<string, number>).sort((a, b) => b[1] - a[1]).slice(0, 6);
      return { flagReq, flagDebug: (window as any).__canalFlags?.debug ?? null, renders: s.renders, repaints: s.repaints, p50: q(0.5), p75: q(0.75), p95: q(0.95), callers };
    });
    const after = await governor(page);
    const row = { pose: pose.name, settled: settle.settled, sampleMs: SAMPLE_MS, ...sample, before, after };
    out.push(row);
    console.log('POSE', pose.name, JSON.stringify({ renders: sample.renders, repaints: sample.repaints, p75: sample.p75, pr: after.pixelRatio, shadows: after.ladder?.shadows, notch: after.notch, steps: after.steps.length, stats: after.stats }));
    for (const [c, n] of sample.callers) console.log('   ', n, c);
    for (const [c, n] of sample.flagReq) console.log('   flagReq', n, c);
    console.log('   flags', JSON.stringify(sample.flagDebug));
  }
  writeFileSync(join(OUT, 'probe.json'), JSON.stringify({ flags: FLAGS, poses: out }, null, 1));
});
