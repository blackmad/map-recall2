// Ride frames at the registered viaduct places (lane viaduct-decks-20261217): desktop and phone, `?engine=own
// &dryWayDecks=registered&at=lat,lng,heading`, the ground settled, optionally after riding forward a while.
//   PORT=4613 node scripts/own-ground/viaduct-frames.mjs <poses.json> <outdir> <tag> [only,ids]
// poses.json: { id: [lat, lng, headingDeg, rideMs?] }. Writes <outdir>/<device>-<id>-<cam>-<tag>.png for the chase, close
// and first-person views (cam = chase | close | fps; the page starts in chase, `?cam=` unset).
// BUNDLES_DIR=<dir> serves the game's *.bundle.js from a scratch build (the after of a source change; the committed
// bundles are the before), as tests/e2e/helpers.ts useBundlesDir. DEVICES=desktop,phone picks the devices.
import { chromium, devices } from 'playwright';
import fs from 'node:fs';
import { join } from 'node:path';

const [posesFile, out, tag, only] = process.argv.slice(2);
if (!posesFile || !out || !tag) { console.log('usage: PORT=4613 node scripts/own-ground/viaduct-frames.mjs <poses.json> <outdir> <tag> [only,ids]'); process.exit(1); }
const poses = JSON.parse(fs.readFileSync(posesFile, 'utf8'));
const DEVICES = { desktop: { viewport: { width: 1440, height: 900 } }, phone: { ...devices['iPhone 13'], defaultBrowserType: undefined } };
const pick = process.env.DEVICES?.split(',');
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
for (const [device, opts] of Object.entries(DEVICES)) {
  if (pick && !pick.includes(device)) continue;
  for (const [id, [lat, lng, heading, rideMs = 0]] of Object.entries(poses)) {
    if (only && !only.split(',').includes(id)) continue;
    const ctx = await browser.newContext(opts), page = await ctx.newPage();
    await page.route(/3dbag|cesium3dtiles/i, r => r.abort());
    const dir = process.env.BUNDLES_DIR;
    if (dir) await page.route(/\/canal-drive\/js\/([\w-]+\.bundle\.js)(\?.*)?$/, route => {
      const file = join(dir, new URL(route.request().url()).pathname.split('/').pop());
      return fs.existsSync(file) ? route.fulfill({ body: fs.readFileSync(file), contentType: 'application/javascript' }) : route.continue();
    });
    await page.addInitScript(() => { let s = 0x5eed1234; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; });
    try {
      await page.goto(`http://127.0.0.1:${process.env.PORT || 4613}/canal-drive/?engine=own&dryWayDecks=registered&cam=chase&at=${lat},${lng},${heading}`);
      await page.waitForFunction(() => window.canalRecallGame?.player?.x && window.canalRecallGame?.vectorMap?._ownGround, null, { timeout: 180000 });
      const settle = async () => {
        let calm = 0;
        for (let i = 0; i < 240 && calm < 6; i++) { await page.waitForTimeout(250); calm = (await page.evaluate(() => window.canalRecallGame.vectorMap._ownGround.loadingCells)) === 0 ? calm + 1 : 0; }
        await page.waitForTimeout(2500);
      };
      await page.waitForFunction(() => window.canalRecallGame.state === 4 && window.canalRecallGame.camera.introOverview === 0, null, { timeout: 180000 });
      // The rider stands at the pose facing the heading (the route ?at= deals may lead elsewhere): as rail-shots.mjs.
      if (!rideMs) await page.evaluate(({ lng, lat, heading }) => {
        const g = window.canalRecallGame, l = g.osmLoader, ppm = (0, eval)('PIXELS_PER_METER'), b = heading * Math.PI / 180;
        g.player.x = l._lastOffsetX + (lng - l._lastCenterLng) * 111320 * Math.cos(l._lastCenterLat * Math.PI / 180) * ppm;
        g.player.y = l._lastOffsetY - (lat - l._lastCenterLat) * 111320 * ppm;
        g.player.angle = Math.atan2(-Math.cos(b), Math.sin(b)); Object.assign(g.player, { speed: 0, vx: 0, vy: 0 });
        g.player.handleInput = () => {};
      }, { lng, lat, heading });
      await settle();
      if (rideMs) { await page.keyboard.down('ArrowUp'); await page.waitForTimeout(rideMs); await page.keyboard.up('ArrowUp'); await page.waitForTimeout(1500); await settle(); }
      // The three camera views in turn (V: chase -> close -> fps, fpsCamera.ts nextCamView).
      for (const cam of ['chase', 'close', 'fps']) {
        if (cam !== 'chase') { await page.keyboard.press('KeyV'); await page.waitForTimeout(1500); await settle(); }
        await page.screenshot({ path: `${out}/${device}-${id}-${cam}-${tag}.png` });
      }
      console.log(`${device} ${id} ${tag}`);
    } catch (e) { console.log(`${device} ${id} ${tag}: FAILED ${String(e).slice(0, 200)}`); }
    await ctx.close();
  }
}
await browser.close();
