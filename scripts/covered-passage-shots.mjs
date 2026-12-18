// Frames at the covered passages (lane covered-passages 2026-12-18): the chase view with the rider frozen outside a
// portal, looking along the passage, for before/after review.
//   PORT=5296 node scripts/covered-passage-shots.mjs <places.json> <outdir> [only,ids]
// places.json: { id: [lng, lat, bearing] }. The page opens with `?engine=own&at=lat,lng,heading` at the first place,
// then the rider is moved to each place in turn (as scripts/tunnel-places-shots.mjs). PHONE=1: the phone frame
// (390×844, touch). The worker bundle is the checkout's: shoot the before with the old bundles in public/canal-drive/js.
import { chromium } from 'playwright';
import fs from 'node:fs';
const [placesFile, dir, only] = process.argv.slice(2);
const places = Object.entries(JSON.parse(fs.readFileSync(placesFile, 'utf8'))).filter(([id]) => !only || only.split(',').includes(id));
const phone = !!process.env.PHONE;
fs.mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const page = await browser.newPage(phone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 800 } });
await page.addInitScript(() => { let s = 0x5eed1234; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; });
const [lng0, lat0, b0] = places[0][1];
await page.goto(`http://127.0.0.1:${process.env.PORT || 5296}/canal-drive/?engine=own&at=${lat0},${lng0},${b0}`);
await page.waitForFunction(() => window.canalRecallGame?.player?.x && canalRecallGame.state === 4 && canalRecallGame.camera?.introOverview === 0, null, { timeout: 240000 });
// The chase view (the share link keeps the saved view, a map-like overview on a fresh profile).
await page.evaluate(() => { const g = canalRecallGame; g._overlay.store.patchPrefs({ viewMode: 'chase' }, g._overlayZoom()); g._applyPrefsToRuntime(g._prefs()); });
const view = await page.evaluate(() => canalRecallGame.viewMode);
if (view !== 'chase') throw new Error(`view ${view}, not chase`);
// Close in on the rider (ZOOM, default 2.2 × the starting zoom, within the camera's range).
console.log(await page.evaluate(z => { const c = canalRecallGame.camera, z0 = c.zoom; c.zoom = Math.min(c.maxZoom, z0 * z); return `zoom ${z0.toFixed(3)} -> ${c.zoom.toFixed(3)} (max ${c.maxZoom})`; }, Number(process.env.ZOOM ?? 2.2)));
const info = {};
for (const [id, [lng, lat, bearing]] of places) {
  await page.evaluate(({ lng, lat, bearing }) => {
    const g = canalRecallGame, l = g.osmLoader, ppm = (0, eval)('PIXELS_PER_METER'), b = bearing * Math.PI / 180;
    g.player.x = l._lastOffsetX + (lng - l._lastCenterLng) * 111320 * Math.cos(l._lastCenterLat * Math.PI / 180) * ppm;
    g.player.y = l._lastOffsetY - (lat - l._lastCenterLat) * 111320 * ppm;
    g.player.angle = Math.atan2(-Math.cos(b), Math.sin(b)); Object.assign(g.player, { speed: 0, vx: 0, vy: 0 });
    g.player.handleInput = () => {};
  }, { lng, lat, bearing });
  await page.waitForFunction(() => !canalRecallGame.vectorMap._ownGround?.status().basemapHidden, null, { timeout: 1500, polling: 16 }).catch(() => {});
  await page.waitForFunction(() => { const g = canalRecallGame.vectorMap._ownGround; if (!g) return true; const s = g.status(); return s.ready && s.basemapHidden && !s.queued && !Object.keys(s.pending).length; }, null, { timeout: 90000, polling: 16 }).catch(() => {});
  await page.waitForTimeout(3500);
  info[id] = await page.evaluate(() => { const vm = canalRecallGame.vectorMap; return { riderZ: vm._riderSurfaceZ ?? null }; }).catch(e => String(e));
  await page.screenshot({ path: `${dir}/${id}.png` });
  console.log(id, JSON.stringify(info[id]));
}
fs.writeFileSync(`${dir}/info.json`, JSON.stringify(info, null, 1));
await browser.close();
