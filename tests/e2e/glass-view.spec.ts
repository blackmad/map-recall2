/**
 * Glass with a view (lane glass-view-20261211, docs/handoffs/lane-depth-glass-view-20261211.md): the lane's measuring
 * frames. First person (engine/fpsCamera.ts lens: eye 1.8 m, 65 deg, 5 deg look-down), 1440 x 900 at DPR 2, own engine,
 * world settled, at the street-depth poses (scripts/perf/framePoses.ts DEPTH_POSE_DEFS, here as literals until the poses
 * lane's street-depth spec lands) and five frames 8 m apart along Brederodestraat from brederode-25-wsw. Three page loads:
 *   off    `?glassView=0`, the glass before the view (on by default since 2026-12-12)
 *   on     `?glassView=1` (the default)
 *   debug  `?glassDebug=1`: each glass path painted a flat colour (look/glassReflect.ts GLASS_DEBUG_CLASSES)
 * Writes <GV_OUT>/<pose>/<config>.png and result.json (per pose: pixel share per glass path, glass luma mean and
 * standard deviation off and on over the debug mask, renderer.info.programs.length per config, shader errors).
 *
 *   BUNDLES_DIR=<scratch bundles> PW_PORT=4733 bash /tmp/canal-pw.sh npx playwright test tests/e2e/glass-view.spec.ts --project=desktop --workers=1
 */
import { test, expect, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { openRoute, settleWorld } from './helpers';
import { fpsPose } from '../../src/canalRecall/engine/fpsCamera';
import { GLASS_DEBUG_CLASSES } from '../../src/canalRecall/look/glassReflect';

const OUT = process.env.GV_OUT ?? 'artifacts/glass-view';
const W = 1440, H = 900;
type Pose = { name: string; at: [number, number]; headingDeg: number };
/** scripts/perf/framePoses.ts DEPTH_POSE_DEFS on lane/depth-poses-20261211 (David's Brederodestraat frames). */
const DEPTH: Pose[] = [
  { name: 'brederode-25-wsw', at: [4.86645, 52.36180], headingDeg: 254 },
  { name: 'brederode-67-wsw', at: [4.86456, 52.36133], headingDeg: 249 },
];
const along = (p: Pose, m: number): [number, number] => {
  const b = p.headingDeg * Math.PI / 180;
  return [p.at[0] + Math.sin(b) * m / (111_320 * Math.cos(p.at[1] * Math.PI / 180)), p.at[1] + Math.cos(b) * m / 111_320];
};
const WALK: Pose[] = [0, 3, 6, 12, 24].map(m => ({ name: `walk-${String(m).padStart(2, '0')}m`, at: along(DEPTH[0], m), headingDeg: DEPTH[0].headingDeg }));
const CONFIGS = { off: '&glassView=0', on: '&glassView=1', debug: '&glassDebug=1' } as const;
type Config = keyof typeof CONFIGS;

async function setPlayer(page: Page, p: Pose): Promise<void> {
  const fps = fpsPose({ rider: p.at, bearingDeg: p.headingDeg, viewportHeightPx: H });
  await page.evaluate(({ lngLat, headingDeg, fps }) => {
    const w = window as any, g = w.canalRecallGame, l = g.osmLoader;
    const mLng = 111320 * Math.cos(l._lastCenterLat * Math.PI / 180), ppm = 3;
    g.player.x = l._lastOffsetX + (lngLat[0] - l._lastCenterLng) * mLng * ppm;
    g.player.y = l._lastOffsetY - (lngLat[1] - l._lastCenterLat) * 111320 * ppm;
    g.player.angle = (headingDeg - 90) * Math.PI / 180;
    Object.assign(g.player, { speed: 0, vx: 0, vy: 0 });
    w.__glassViewPose = fps;
    g.state = 4;
  }, { lngLat: p.at, headingDeg: p.headingDeg, fps });
}

async function frames(page: Page, config: Config, poses: Pose[], errors: string[]): Promise<Record<string, { png: string; programs: number | null }>> {
  await openRoute(page, { travelMode: 'car', query: `?engine=own&cam=fps&governor=0${CONFIGS[config]}`, abortHeavyTiles: true });
  await page.evaluate(() => {
    const g = (window as any).canalRecallGame, vm = g.vectorMap;
    g.player.handleInput = () => {};
    if (!vm.fpsCameraOn()) vm.setFpsCamera(true);
    vm.solveFps = function solveFpsGlassView(this: any) { const p = (window as any).__glassViewPose; this._lastFps = { pose: p, backM: 0, stuckId: null, elevation: 0 }; return p; };
  });
  const out: Record<string, { png: string; programs: number | null }> = {};
  for (const p of poses) {
    await setPlayer(page, p); await page.waitForTimeout(1500); await setPlayer(page, p);
    await settleWorld(page, `${config} ${p.name}`, 120_000);
    await setPlayer(page, p); await page.waitForTimeout(1200);
    const url: string = await page.evaluate(() => (window as any).canalRecallGame.vectorMap.captureFrame().then((c: HTMLCanvasElement | null) => c?.toDataURL('image/png') ?? ''));
    expect(url.length, `${config} ${p.name}: a frame`).toBeGreaterThan(1000);
    const dir = join(OUT, p.name); mkdirSync(dir, { recursive: true });
    const file = join(dir, `${config}.png`);
    writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
    const programs = await page.evaluate(() => (window as any).canalRecallGame.vectorMap.host?.renderer?.info?.programs?.length ?? null);
    out[p.name] = { png: file, programs };
  }
  if (errors.length) console.log(`${config}: shader errors`, errors.slice(0, 3));
  return out;
}

const luma = (r: number, g: number, b: number) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
function classOf(r: number, g: number, b: number): number {
  let best = -1, bestD = 60;
  GLASS_DEBUG_CLASSES.forEach((c, i) => { const d = Math.abs(r - c.rgb[0]) + Math.abs(g - c.rgb[1]) + Math.abs(b - c.rgb[2]); if (d < bestD) { bestD = d; best = i; } });
  return best;
}
const stats = (v: number[]) => {
  if (!v.length) return { n: 0, mean: null, sd: null, p05: null, p95: null, hist: [] as number[] };
  const mean = v.reduce((s, x) => s + x, 0) / v.length, sd = Math.sqrt(v.reduce((s, x) => s + (x - mean) ** 2, 0) / v.length);
  const sorted = [...v].sort((a, b) => a - b), hist = Array.from({ length: 10 }, () => 0);
  for (const x of v) hist[Math.min(9, Math.floor(x * 10))]++;
  return { n: v.length, mean: +mean.toFixed(4), sd: +sd.toFixed(4), p05: +sorted[Math.floor(v.length * 0.05)].toFixed(4), p95: +sorted[Math.floor(v.length * 0.95)].toFixed(4), hist: hist.map(h => +(h / v.length).toFixed(3)) };
};

async function analyse(dir: string): Promise<unknown> {
  const raw = async (name: Config) => { try { return await sharp(join(dir, `${name}.png`)).raw().toBuffer({ resolveWithObject: true }); } catch { return null; } };
  const dbg = await raw('debug'), off = await raw('off'), on = await raw('on');
  if (!dbg) return null;
  const { data, info } = dbg, n = info.width * info.height, ch = info.channels;
  const counts = GLASS_DEBUG_CLASSES.map(() => 0), lumas: Record<string, number[][]> = { off: GLASS_DEBUG_CLASSES.map(() => []), on: GLASS_DEBUG_CLASSES.map(() => []) };
  for (let i = 0; i < n; i++) {
    const k = classOf(data[i * ch], data[i * ch + 1], data[i * ch + 2]);
    if (k < 0) continue;
    counts[k]++;
    for (const [name, img] of [['off', off], ['on', on]] as const) if (img && img.info.width === info.width) lumas[name][k].push(luma(img.data[i * img.info.channels], img.data[i * img.info.channels + 1], img.data[i * img.info.channels + 2]));
  }
  const total = counts.reduce((s, c) => s + c, 0);
  return {
    framePx: n, glassPx: total,
    share: Object.fromEntries(GLASS_DEBUG_CLASSES.map((c, i) => [c.name, { px: counts[i], share: total ? +(counts[i] / total).toFixed(4) : 0 }])),
    luma: Object.fromEntries((['off', 'on'] as const).map(name => [name, { all: stats(lumas[name].flat()), analytic: stats(lumas[name][0]), painted: stats(lumas[name][1]), slot: stats(lumas[name][2]) }])),
  };
}

test('glass with a view: step 1 shares, glass luma off and on, frames along Brederodestraat', async ({ browser }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop frames');
  test.skip(!!process.env.CI, 'needs a real GPU and the settled own world');
  test.setTimeout(3_600_000);
  const only = process.env.GV_CONFIGS?.split(',').filter(Boolean) as Config[] | undefined;
  const result: Record<string, unknown> = {};
  for (const config of (only ?? (Object.keys(CONFIGS) as Config[]))) {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    const errors: string[] = [];
    page.on('console', m => { const t = m.text(); if (/Shader Error|ERROR: \d|Program Info Log|VALIDATE_STATUS/.test(t)) errors.push(t.slice(0, 2000)); });
    const poses = config === 'on' ? [...DEPTH, ...WALK] : DEPTH;
    const shots = await frames(page, config, poses, errors);
    result[config] = { shots, shaderErrors: errors };
    await ctx.close();
  }
  const analysis: Record<string, unknown> = {};
  for (const p of DEPTH) analysis[p.name] = await analyse(join(OUT, p.name));
  writeFileSync(join(OUT, 'result.json'), JSON.stringify({ result, analysis }, null, 1));
  console.log('glass-view', JSON.stringify(analysis));
  for (const config of Object.keys(result)) expect((result[config] as any).shaderErrors, `${config}: no shader error`).toEqual([]);
});

/**
 * Feedback note be48c8da (David, 2026-12-11, build 0a6f260d: "these windows look really bad and flat, citywide issue"):
 * the long red-brown block on Jacob van Lennepstraat across the paved square, held at the note's recorded world camera
 * (context.world: zoom 20.397, pitch 85; context.mapCenter; bearing from context.player.angle 2.81335 rad = 251.2 deg)
 * at his viewport 1352 x 761, DPR 2. Same three configs and the same per-path count as the Brederodestraat poses.
 */
const LENNEP = { name: 'lennep-flat-windows', center: [4.868283963633708, 52.36495678724102] as [number, number], zoom: 20.397, pitch: 85, bearing: 2.8133543563297976 * 180 / Math.PI + 90 };
test('glass with a view: note be48c8da, Jacob van Lennepstraat (held camera)', async ({ browser }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop frames');
  test.skip(!!process.env.CI, 'needs a real GPU and the settled own world');
  test.setTimeout(1_800_000);
  const dir = join(OUT, LENNEP.name); mkdirSync(dir, { recursive: true });
  const result: Record<string, unknown> = {};
  for (const config of Object.keys(CONFIGS) as Config[]) {
    const ctx = await browser.newContext({ viewport: { width: 1352, height: 761 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    const errors: string[] = [];
    page.on('console', m => { const t = m.text(); if (/Shader Error|ERROR: \d|Program Info Log|VALIDATE_STATUS/.test(t)) errors.push(t.slice(0, 2000)); });
    await openRoute(page, { travelMode: 'car', viewMode: 'chase', query: `?engine=own&governor=0${CONFIGS[config]}`, abortHeavyTiles: true });
    const jump = () => page.evaluate((pose) => {
      const vm = (window as any).canalRecallGame.vectorMap;
      vm.sync = () => {}; vm.aimAtWorld = () => {};
      const g = vm._ownGround;
      vm.jumpToLngLat({ ...pose, elevation: g?.ready ? g.heightAt(pose.center) : 0 });
    }, { center: LENNEP.center, zoom: LENNEP.zoom, bearing: LENNEP.bearing, pitch: LENNEP.pitch });
    await jump(); await settleWorld(page, `${config} lennep first`, 120_000); await jump(); await settleWorld(page, `${config} lennep second`, 120_000);
    await page.waitForTimeout(1500);
    const url: string = await page.evaluate(() => (window as any).canalRecallGame.vectorMap.captureFrame().then((c: HTMLCanvasElement | null) => c?.toDataURL('image/png') ?? ''));
    writeFileSync(join(dir, `${config}.png`), Buffer.from(url.split(',')[1], 'base64'));
    const programs = await page.evaluate(() => (window as any).canalRecallGame.vectorMap.host?.renderer?.info?.programs?.length ?? null);
    result[config] = { programs, shaderErrors: errors };
    await ctx.close();
  }
  const analysis = await analyse(dir);
  writeFileSync(join(dir, 'result.json'), JSON.stringify({ pose: LENNEP, result, analysis }, null, 1));
  console.log('glass-view-lennep', JSON.stringify(analysis));
});
