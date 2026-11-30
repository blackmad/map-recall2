// Trees after a turn (lane trees-tiles, 2026-11-30): no bare edge. Parks the rider at a start pose (the free-ride
// harness's pijp start), settles the world, then turns the view in steps (the chase camera snapped to each heading, so
// the view really turns) and, two frames after each turn and again a second later, projects every resident tree's trunk
// with the trees' own clip matrix: a trunk on screen must be among the drawn trunk instances (the cull's kept set).
//
//   PORT=4489 node scripts/perf/trees-turn-check.mjs [--qs 'treesTiles=0'] [--steps 8] [--out file.json]
// Exits 1 when a turn leaves an on-screen trunk undrawn two frames after it.
import { chromium } from 'playwright';
import fs from 'node:fs';

const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
const origin = process.env.ORIGIN ?? `http://127.0.0.1:${process.env.PORT ?? 3000}`;
const qsExtra = opt('qs', ''), steps = Number(opt('steps', '8')), out = opt('out', null);
// The free-ride harness's pijp start: Ferdinand Bolstraat at Stadhouderskade, heading south (--at lat,lng,lat,lng to change).
const at = opt('at', '52.357978,4.890836,52.354966,4.890347').split(',').map(Number);
const START = [[at[0], at[1]], [at[2], at[3]]];

const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'] });
const context = await browser.newContext({ viewport: { width: 1512, height: 900 }, deviceScaleFactor: 1 });
await context.route(/ingest\.(us\.)?sentry\.io|google-analytics|googletagmanager/, r => r.fulfill({ status: 200, body: '{}' }));
await context.addInitScript(() => { try { const k = 'canalRecall.preferences.v1', p = JSON.parse(localStorage.getItem(k) || '{}'); localStorage.setItem(k, JSON.stringify({ ...p, travelMode: 'car' })); } catch { /* storage off */ } });
const page = await context.newPage();
const errors = [];
page.on('pageerror', e => errors.push(String(e).slice(0, 300)));
await page.goto(`${origin}/canal-drive/?ride=free&travel=car${qsExtra ? `&${qsExtra}` : ''}`, { waitUntil: 'commit' });
await page.waitForFunction(() => { const g = window.canalRecallGame; return g?.state === 4 && g.freeRide && (!g.camera || !g.camera.introOverview); }, null, { timeout: 240_000, polling: 500 });
const place = () => page.evaluate(([a, b]) => {
  const g = window.canalRecallGame, l = g.osmLoader, p = l.latLngToWorld(a[0], a[1]), q = l.latLngToWorld(b[0], b[1]);
  g._quizFreezesRide = () => false; g.player.handleInput = () => {};
  g.player.x = p.x; g.player.y = p.y; g.player.angle = Math.atan2(q.y - p.y, q.x - p.x);
  g.player.update = function () { this.speed = 0; this.vx = 0; this.vy = 0; };
  g.camera.viewMode = 'chase'; g.camera.resetForRide?.(g.player);
}, START);
await place();
await page.waitForTimeout(4000); await place();
await page.waitForFunction(() => { const s = window.canalRecallGame.vectorMap.worldSettled?.(); return !s || s.settled; }, null, { timeout: 90_000, polling: 250 }).catch(() => {});
await page.waitForTimeout(4000);

const measure = () => page.evaluate(() => {
  const t = window.canalRecallGame.vectorMap.extras.trees, THREE = window.CanalRecallThree.THREE;
  // Drawn trunks: the visible wood mesh's kept instances (translation x, y to 0.1 m).
  const drawn = new Set();
  for (const m of t.meshes) {
    if (!m.userData.wood || m.userData.leaving) continue;
    const a = m.instanceMatrix.array;
    for (let i = 0; i < m.count; i++) drawn.add(`${Math.round(a[16 * i + 12] * 10)},${Math.round(a[16 * i + 13] * 10)}`);
  }
  const clip = t.clipFromLocal, v = new THREE.Vector4();
  let onScreen = 0, missing = 0;
  const sample = [];
  const sources = [...t.tiles.values()];
  // A tile still compiling (cells mode: idle slices after arrival) is arrival latency, not a turn's bare edge: counted apart.
  const ready = trees => !t.cellsActive || !!(t.cellSet && [...t.cellSet.sources.values()].some(x => x.src.records === trees));
  let pending = 0;
  for (const trees of sources) for (const tree of trees) {
    if (!Number.isFinite(tree.lng)) continue;
    const s = t.shapeOf(tree);
    if (!s.t) continue;
    if (t.thin && t.thinKeep() && !t.thinKeep()(tree.lng, tree.lat)) continue;
    const z = (t.groundBase ? (t.groundBase([tree.lng, tree.lat]) ?? 0) : 0) + s.t.trunkHeight / 2;
    v.set(s.x, -s.south, z, 1).applyMatrix4(clip);
    if (v.w <= 0) continue;
    const x = v.x / v.w, y = v.y / v.w, d = v.z / v.w;
    // Well inside the frame (a 2 % border), in front of the far plane.
    if (Math.abs(x) > 0.98 || Math.abs(y) > 0.98 || d > 1 || d < -1) continue;
    onScreen++;
    if (!drawn.has(`${Math.round(s.x * 10)},${Math.round(-s.south * 10)}`)) { if (!ready(trees)) { pending++; continue; } missing++; if (sample.length < 5) sample.push({ lng: tree.lng, lat: tree.lat, x: +x.toFixed(2), y: +y.toFixed(2) }); }
  }
  return { pending, bearing: +window.canalRecallGame.vectorMap.camera?.bearing?.()?.toFixed?.(1) || null, onScreen, missing, sample, tiles: t.tiles.size, instances: t.culls.reduce((n, c) => n + (c.stats?.instances ?? 0), 0), cells: !!t.cellsActive };
});
const frames = n => page.evaluate(n => new Promise(r => { let k = 0; const f = () => (++k >= n ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);

const rows = [];
for (let k = 0; k <= steps; k++) {
  if (k > 0) await page.evaluate(d => { const g = window.canalRecallGame; g.player.angle += d; g.camera.resetForRide?.(g.player); }, (2 * Math.PI) / steps);
  await frames(2);
  const now = await measure();
  await page.waitForTimeout(1000);
  const later = await measure();
  rows.push({ step: k, turnDeg: Math.round((360 / steps) * k), now, later });
  console.log(`turn ${String(Math.round((360 / steps) * k)).padStart(3)}°  bearing ${now.bearing}  on screen ${now.onScreen}  undrawn after 2 frames ${now.missing} (+${now.pending} in a tile still compiling)  after 1 s ${later.missing} (of ${later.onScreen})  instances ${later.instances}  cells ${now.cells}`);
}
await browser.close();
const bad = rows.filter(r => r.now.missing > 0);
const res = { qs: qsExtra, rows, errors, ok: !bad.length };
if (out) fs.writeFileSync(out, JSON.stringify(res, null, 1));
console.log(JSON.stringify({ ok: res.ok, undrawnAfterTurn: rows.map(r => r.now.missing), onScreen: rows.map(r => r.now.onScreen), errors: errors.length }));
process.exit(res.ok ? 0 : 1);
