// Aerial in-game frames at places: PORT=5417 node scripts/own-ground/steps-aerial-frames.mjs <places.json> <outdir>
// places.json: [{ id, lng, lat }]. Desktop 1280x800, ?engine=own, detached camera over the place (zoom/tilt/bearing as POSE env: "zoom,tilt,bearing").
import { chromium } from 'playwright';
import fs from 'node:fs';
const [file, dir] = process.argv.slice(2);
const places = JSON.parse(fs.readFileSync(file, 'utf8'));
const [zoom, tilt, bearing] = (process.env.POSE ?? '1.2,35,0').split(',').map(Number);
fs.mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await page.addInitScript(() => { let s = 0x5eed1234; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; });
await page.goto(`http://127.0.0.1:${process.env.PORT || 5417}/canal-drive/?engine=own&ride=free&at=${places[0].lat},${places[0].lng},0`);
await page.waitForFunction(() => window.canalRecallGame?.player?.x && canalRecallGame.state === 4 && canalRecallGame.camera?.introOverview === 0, null, { timeout: 240000 });
for (const p of places) {
  const done = fs.existsSync(`${dir}/${p.id}.png`); if (done) continue;
  await page.evaluate(({ lng, lat, zoom, tilt, bearing }) => {
    const g = canalRecallGame, l = g.osmLoader, ppm = (0, eval)('PIXELS_PER_METER'), cam = g.camera, vm = g.vectorMap;
    const x = l._lastOffsetX + (lng - l._lastCenterLng) * 111320 * Math.cos(l._lastCenterLat * Math.PI / 180) * ppm, y = l._lastOffsetY - (lat - l._lastCenterLat) * 111320 * ppm;
    g.player.x = x; g.player.y = y; Object.assign(g.player, { speed: 0, vx: 0, vy: 0 }); g.player.handleInput = () => {};
    cam.pan(1, 0); cam.detached = true; cam.anchorX = cam.x = x; cam.anchorY = cam.y = y; cam.zoom = zoom; cam.rotation = bearing * Math.PI / 180;
    vm.setCameraTilt?.(tilt); vm._cameraTilt = tilt;
  }, { ...p, zoom, tilt, bearing });
  await page.waitForTimeout(1500);
  await page.waitForFunction(() => { const g = canalRecallGame.vectorMap._ownGround; if (!g) return true; const s = g.status(); return s.ready && s.basemapHidden && !s.queued && !Object.keys(s.pending).length; }, null, { timeout: 90000, polling: 250 }).catch(() => {});
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${dir}/${p.id}.png` });
  console.log(p.id);
}
await browser.close();
