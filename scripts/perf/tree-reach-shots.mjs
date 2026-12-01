// Same-pose screenshots of the street trees at David's chase pose (lane tree-reach 2026-11-30): pitch 75 (tilt +15),
// zoom multiplier 1.43, the eye ~25 m up, at 1352 x 761 dpr 2. For each pose and each arm (a query string) the rider is
// parked, the world settled, every queued tree compile done and the fades run out; then one PNG per pose and arm, plus
// the trees layer's placed counts by eye distance (layer.debugReach).
//
//   PORT=4490 node scripts/perf/tree-reach-shots.mjs <outDir> [--arms 'off=treesReach=0,on='] [--poses westerkerk,ferdinand-bol]
import { chromium } from 'playwright';
import fs from 'node:fs';

const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
const outDir = argv[0];
if (!outDir || outDir.startsWith('--')) { console.error('usage: tree-reach-shots.mjs <outDir> [--arms name=qs,...] [--poses a,b]'); process.exit(2); }
fs.mkdirSync(outDir, { recursive: true });
const origin = process.env.ORIGIN ?? `http://127.0.0.1:${process.env.PORT ?? 3000}`;
// [lat, lng] from, toward (streets-routing junctions from the free-ride harness's routes).
const POSES = {
  // Westermarkt, looking south down the Prinsengracht side of the belt (the centre route's first leg).
  westerkerk: [[52.37466, 4.88382], [52.36413, 4.88262]],
  // Ferdinand Bolstraat from Stadhouderskade, south: a long straight with a far view (the pijp route).
  'ferdinand-bol': [[52.357978, 4.890836], [52.348265, 4.891382]],
  // Plantage Middenlaan east (David's ride 5): tree-lined, long view.
  plantage: [[52.36732, 4.90936], [52.36386, 4.91860]],
};
const arms = opt('arms', 'off=treesReach=0,on=').split(',').map(a => { const i = a.indexOf('='); return { name: a.slice(0, i), qs: a.slice(i + 1) }; });
const poses = opt('poses', Object.keys(POSES).join(',')).split(',');
const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'] });
const rows = [];
for (const pose of poses) for (const arm of arms) {
  const context = await browser.newContext({ viewport: { width: 1352, height: 761 }, deviceScaleFactor: 2 });
  await context.route(/ingest\.(us\.)?sentry\.io|google-analytics|googletagmanager/, r => r.fulfill({ status: 200, body: '{}' }));
  await context.addInitScript(() => { try { const k = 'canalRecall.preferences.v1', p = JSON.parse(localStorage.getItem(k) || '{}'); localStorage.setItem(k, JSON.stringify({ ...p, travelMode: 'car' })); } catch { /* storage off */ } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e).slice(0, 300)));
  await page.goto(`${origin}/canal-drive/?ride=free&travel=car${arm.qs ? `&${arm.qs}` : ''}`, { waitUntil: 'commit' });
  await page.waitForFunction(() => { const g = window.canalRecallGame; return g?.state === 4 && g.freeRide && (!g.camera || !g.camera.introOverview); }, null, { timeout: 240_000, polling: 500 });
  const place = () => page.evaluate(([a, b]) => {
    const g = window.canalRecallGame, l = g.osmLoader, p = l.latLngToWorld(a[0], a[1]), q = l.latLngToWorld(b[0], b[1]);
    g._quizFreezesRide = () => false; g.player.handleInput = () => {};
    g.player.x = p.x; g.player.y = p.y; g.player.angle = Math.atan2(q.y - p.y, q.x - p.x);
    g.player.update = function () { this.speed = 0; this.vx = 0; this.vy = 0; };
    g.camera.viewMode = 'chase'; g.camera.zoom = 1.43; g.camera.resetForRide?.(g.player);
    g.vectorMap.setCameraTilt?.(15);
  }, POSES[pose]);
  await place();
  await page.waitForTimeout(4000); await place();
  await page.waitForFunction(() => { const s = window.canalRecallGame.vectorMap.worldSettled?.(); return !s || s.settled; }, null, { timeout: 120_000, polling: 250 }).catch(() => {});
  await page.waitForFunction(() => { const t = window.canalRecallGame.vectorMap.extras?.trees; return t && !t.pending.size && !t.queue.length && !t.cellQueue.length && !t.cellJob; }, null, { timeout: 120_000, polling: 250 }).catch(() => {});
  await page.waitForTimeout(5000);
  const file = `${outDir}/${pose}-${arm.name}.png`;
  await page.screenshot({ path: file });
  const info = await page.evaluate(() => { const t = window.canalRecallGame.vectorMap.extras.trees; return { placed: t.debugTrees, reach: t.debugReach?.() ?? null, kept: t.culls.reduce((n, c) => n + (c.stats?.kept ?? 0), 0), cells: t.debugCells }; });
  rows.push({ pose, arm: arm.name, qs: arm.qs, file, errors, ...info });
  console.log(JSON.stringify({ pose, arm: arm.name, placed: info.placed, reach: info.reach, errors: errors.length }));
  await context.close();
}
await browser.close();
fs.writeFileSync(`${outDir}/shots.json`, JSON.stringify(rows, null, 1));
