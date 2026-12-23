/**
 * How much a view crawls while riding: `node --import tsx scripts/frame/crawl.ts --notes id --queue file.json --query a=1 --out DIR`
 * (the options of `npm run frame`). Everything is drawn, then the eye rides 13 frames of 7 cm straight on (15 km/h at 60 a
 * second) at two pixels per CSS pixel, as on a laptop, and again at four. The finer ride is the reference: what changes from
 * frame to frame in the picture and not in the reference is flicker, not movement. Writes <pose>.png and
 * <pose>-reference.png (the first frame) and <pose>-crawl.jpg, prints how much of what stands beyond 40 m flickers.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { parseArgs } from './options.ts';
import { launchBrowser, Ride } from './ride.ts';
import { serveSite } from './site.ts';
import { SWAP_SPOTS } from '../world/abSpots.ts';

const ROOT = path.resolve(import.meta.dirname, '../..'), FRAMES = 13, STEP_M = 0.07, FAR_M = 40;
const AIR = SWAP_SPOTS.find(s => s.name === 's3-slab-user')!;
/** Keep the camera at the air view, whatever the game asks for. */
async function holdCamera(page: any): Promise<void> {
  await page.setViewportSize({ width: AIR.viewport![0], height: AIR.viewport![1] });
  await page.evaluate((a: { camera: readonly number[]; zoom: number; bearing: number; pitch: number }) => {
    const map = (window as any).canalRecallGame.vectorMap.cameraMap, jump = map.jumpTo.bind(map);
    if (map.__held) return;
    map.__held = true;
    map.jumpTo = (v: object) => jump({ ...v, center: a.camera, zoom: a.zoom, bearing: a.bearing, pitch: a.pitch, fovDeg: undefined });
  }, AIR);
}
/** Milliseconds a frame takes drawn to the end (a pixel read back waits for the graphics card): the median of 60. */
const frameMs = (page: any): Promise<number> => page.evaluate(() => {
  const h = (window as any).canalRecallGame.vectorMap.host, gl = h.renderer.getContext(), px = new Uint8Array(4), t: number[] = [];
  for (let k = 0; k < 70; k++) { const a = performance.now(); h.redraw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (k >= 10) t.push(performance.now() - a); }
  return t.sort((a, b) => a - b)[30];
});
const o = parseArgs(process.argv.slice(2), f => JSON.parse(fs.readFileSync(path.resolve(ROOT, f), 'utf8'))), out = path.resolve(ROOT, o.out);
fs.mkdirSync(out, { recursive: true });
const browser = await launchBrowser(), site = await serveSite(ROOT);
try {
  const ride = await Ride.open(browser, { site, device: o.devices[0], cam: o.cam, query: o.query, hud: false, boat: o.boat, timeoutMs: o.timeoutS * 1000, ...(o.devices[0] === 'desktop' ? { dpr: 2 } : {}) }, o.poses[0]);
  const page = (ride as any).page;
  await page.evaluate(() => {
    const w = window as any, cam = w.canalRecallGame.vectorMap.cameraMap.camera, clip = cam.clipFromMercator.bind(cam), range = cam.depthRange.bind(cam);
    cam.depthRange = () => { const r = range(); return w.__cut ? { near: w.__cut, far: r.far } : r; };
    w.__dolly = 0;
    cam.clipFromMercator = () => { const m = clip(), { near, far } = cam.depthRange(), d = w.__dolly; m[14] += (far + near) / (near - far) * d; m[15] -= d; return m; };
  });
  for (const p of o.poses) {
    await page.evaluate(() => { (window as any).__dolly = 0; });
    // CRAWL_AIR=1: the slab on Weesperstraat from 39 m up (abSpots.ts s3-slab-user), the view the thin fade was made for.
    if (process.env.CRAWL_AIR) await holdCamera(page);
    const shot = await ride.shoot(p);
    await (ride as any).pixelRatio(null);
    const frames: Buffer[] = [];
    let width = 0, height = 0;
    const take = async (k: number, more: number): Promise<Buffer> => {
      await page.evaluate(({ d, more }: { d: number; more: number }) => {
        const w = window as any, h = w.canalRecallGame.vectorMap.host;
        w.__dolly = d; w.__thinTruth = more > 1;
        if (h.getPixelRatio() !== w.__frameRatio * more) h.setPixelRatio(w.__frameRatio * more);
        h.triggerRepaint();
      }, { d: k * STEP_M, more });
      await page.waitForTimeout(k ? 250 : 900);
      const png = await page.screenshot({ type: 'png' });
      if (!k && more === 1) { fs.writeFileSync(path.join(out, `${p.name}.png`), png); ({ width, height } = await sharp(png).metadata() as { width: number; height: number }); }
      if (!k && more > 1) fs.writeFileSync(path.join(out, `${p.name}-reference.png`), png);
      const grey = await sharp(png).greyscale().raw().toBuffer();
      if (process.env.CRAWL_RAW) fs.writeFileSync(path.join(out, `${p.name}-${more > 1 ? 'ref' : 'ride'}-${k}.raw`), grey);
      return grey;
    };
    // CRAWL_TIME=1: only the time a frame takes, three rounds; for a quiet machine, flags in alternating order.
    if (process.env.CRAWL_TIME) {
      const ms: string[] = [];
      for (let r = 0; r < 3; r++) ms.push((await frameMs(page)).toFixed(2));
      console.log(`${p.name}  ${ms.join('  ')} ms a frame`);
      continue;
    }
    for (let k = 0; k < FRAMES; k++) frames.push(await take(k, 1));
    // What stands beyond FAR_M: the pixels a near plane there leaves alone.
    await page.evaluate((m: number) => { const w = window as any; w.__dolly = 0; w.__cut = m; w.canalRecallGame.vectorMap.host.triggerRepaint(); }, FAR_M);
    await page.waitForTimeout(500);
    const cut = await sharp(await page.screenshot({ type: 'png' })).greyscale().raw().toBuffer();
    await page.evaluate(() => { (window as any).__cut = 0; });
    if (process.env.CRAWL_RAW) fs.writeFileSync(path.join(out, `${p.name}-cut.raw`), cut);
    const n = width * height, truth: Buffer[] = [];
    // The same ride at twice the pixels each way, thin parts solid: what a perfect screen would show.
    for (let k = 0; k < FRAMES; k++) truth.push(await take(k, 2));
    const flick = new Float32Array(n);
    let share = 0, sum = 0, all = 0, wrong = 0;
    for (let i = 0; i < n; i++) {
      if (Math.abs(cut[i] - frames[0][i]) > 2) continue; // nearer than FAR_M
      all++;
      for (let k = 1; k < FRAMES; k++) flick[i] += Math.abs((frames[k][i] - truth[k][i]) - (frames[k - 1][i] - truth[k - 1][i])) / (FRAMES - 1);
      sum += flick[i]; wrong += Math.abs(frames[0][i] - truth[0][i]);
      if (flick[i] > 6) share++;
    }
    const img = Buffer.alloc(n * 3);
    for (let i = 0; i < n; i++) { const v = flick[i], g = frames[0][i] * 0.4 + 120; img[i * 3] = Math.min(255, g + v * 12); img[i * 3 + 1] = img[i * 3 + 2] = Math.max(0, g - v * 12); }
    await sharp(img, { raw: { width, height, channels: 3 } }).jpeg({ quality: 88 }).toFile(path.join(out, `${p.name}-crawl.jpg`));
    console.log(`${p.name}  beyond ${FAR_M} m: ${share} pixels flicker (${(100 * share / all).toFixed(2)} %), total ${Math.round(sum)}, away from the reference ${(wrong / all).toFixed(3)}  ${shot.problems.join('; ')}`);
  }
  await ride.close();
} finally { site.close(); await browser.close(); }
