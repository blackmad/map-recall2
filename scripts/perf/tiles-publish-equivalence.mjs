// Tiles-publish equivalence (lane hitch-tiles-publish 2026-11-30): rides Free Ride through cold tiles and, after every
// ThreeBuildings.setFeaturesNow, regroups the same resident list the whole-set way (groupCached, the `?tilesPublish=0`
// path) and compares groups (keys, order, members) and baked sources with what the segmented grouping produced.
//   PORT=4481 node scripts/perf/tiles-publish-equivalence.mjs [--seconds 60]
import { chromium } from 'playwright';
const argv = process.argv.slice(2);
const SECONDS = Number(argv[argv.indexOf('--seconds') + 1] || 60);
const origin = `http://127.0.0.1:${process.env.PORT || 4481}`;
const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'] });
const page = await (await browser.newContext({ viewport: { width: 1200, height: 800 } })).newPage();
const errors = [];
page.on('pageerror', e => errors.push(String(e).slice(0, 200)));
await page.goto(`${origin}/canal-drive/?ride=free&travel=car`, { waitUntil: 'commit' });
await page.waitForFunction(() => { const g = window.canalRecallGame; return g?.state === 4 && g.freeRide && (!g.camera || !g.camera.introOverview); }, null, { timeout: 240_000, polling: 500 });
const hooked = await page.evaluate(() => {
  const g = window.canalRecallGame, tb = g.vectorMap?._threeBuildings;
  if (!tb) return 'no ThreeBuildings';
  const R = window.__eq = { calls: 0, segmented: 0, mismatches: [], lists: 0, detailSets: 0, groups: 0 };
  let lastList = null, lastDetail = null;
  const real = tb.setFeaturesNow.bind(tb);
  tb.setFeaturesNow = function (features) {
    real(features);
    R.calls++;
    if (features !== lastList) { R.lists++; lastList = features; }
    if (this.detailTiles !== lastDetail) { R.detailSets++; lastDetail = this.detailTiles; }
    R.groups = Math.max(R.groups, this.sourceGroups.size);
    const tagged = !!features[Symbol.for('canalRecall.featureSegments')];
    if (tagged) R.segmented++;
    const got = this.sourceGroups, gotBaked = this.bakedSources;
    const groups = new Map(), kit = [];
    this.groupCached(features, groups, kit);
    if (kit.length) groups.set('__kit', kit);
    if (this.boatTiles.size) for (const f of features) { const q = this.groupOf(f); if (q.tile !== null && this.boatTiles.has(q.tile)) groups.set('boats:' + q.tile, []); }
    const wantBaked = this.bakedSources;
    this.bakedSources = gotBaked;
    const keysA = [...got.keys()].join('|'), keysB = [...groups.keys()].join('|');
    if (keysA !== keysB) { R.mismatches.push({ what: 'keys', a: got.size, b: groups.size }); return; }
    for (const [k, l] of groups) { const m = got.get(k); if (m.length !== l.length || m.some((f, i) => f !== l[i])) { R.mismatches.push({ what: 'group', k }); return; } }
    if ([...gotBaked.keys()].join('|') !== [...wantBaked.keys()].join('|')) { R.mismatches.push({ what: 'baked keys' }); return; }
    for (const [k, l] of wantBaked) { const m = gotBaked.get(k); if (m.length !== l.length || m.some((f, i) => f !== l[i])) { R.mismatches.push({ what: 'baked', k }); return; } }
  };
  return 'ok';
});
if (hooked !== 'ok') { console.error(hooked); process.exit(2); }
// Ride: walk the rider in a long loop (south, west, north) so tiles arrive and the detail block moves.
await page.evaluate((seconds) => {
  const g = window.canalRecallGame, l = g.osmLoader, p = g.player;
  const wps = [[52.357978, 4.890836], [52.348265, 4.891382], [52.354893, 4.901126], [52.366, 4.869], [52.364575, 4.860126]];
  const pts = wps.map(w => l.latLngToWorld(w[0], w[1]));
  g._quizFreezesRide = () => false; p.handleInput = () => {};
  let t = 0; const total = seconds;
  p.update = function (dt) {
    t = Math.min(total, t + dt);
    const f = t / total * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), u = f - i;
    this.x = pts[i].x + (pts[i + 1].x - pts[i].x) * u; this.y = pts[i].y + (pts[i + 1].y - pts[i].y) * u;
    this.angle = Math.atan2(pts[i + 1].y - pts[i].y, pts[i + 1].x - pts[i].x); this.speed = 200;
  };
}, SECONDS);
await page.waitForTimeout(SECONDS * 1000 + 5000);
const r = await page.evaluate(() => window.__eq);
console.log(JSON.stringify({ ...r, mismatches: r.mismatches.slice(0, 10), mismatchCount: r.mismatches.length, errors: errors.slice(0, 5) }));
await browser.close();
process.exit(r.mismatches.length || !r.segmented ? 1 : 0);
