/**
 * The shopfront gallery's stored pictures: each card as the page draws it with the game's own code, captured through
 * window.shopfrontsPage.renderThumb (960x594) and written as WebP under the index's file names. Run it after any change
 * to the fronts, the rooms or the index (shopfront-gallery.ts).
 *
 *   node --import tsx scripts/retail-ground/shopfront-thumbs-3d.ts [--url=http://127.0.0.1:3000/canal-drive/shopfronts.html]
 *     [--out=~/Code/map-recall2-screenshots/ui/shopfronts/3d] [--only=ah,lidl] [--quality=85]
 *
 * Needs a dev server (npm run dev) serving the page; run it through the browser queue (/tmp/canal-pw.sh).
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { chromium } from 'playwright';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const URL = arg('url') ?? 'http://127.0.0.1:3000/canal-drive/shopfronts.html';
const OUT = (arg('out') ?? path.join(os.homedir(), 'Code/map-recall2-screenshots/ui/shopfronts/3d')).replace(/^~(?=\/)/, os.homedir());
const only = arg('only')?.split(',').filter(Boolean);
const QUALITY = Number(arg('quality') ?? 85), MAX_BYTES = 100_000;

type Page = { ready: boolean; entriesCount(): number; thumbFile(i: number): string | null; renderThumb(i: number): Promise<string | null> };
type Entry = { id: string; kind: string };

fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: process.env.PW_CHROME, args: ['--use-gl=angle', `--use-angle=${process.platform === 'darwin' ? 'metal' : 'swiftshader'}`, '--enable-unsafe-swiftshader'] });
// As a touch device, on which the page draws no cards of its own meanwhile.
const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, hasTouch: true, isMobile: true });
const errors: string[] = [];
page.on('pageerror', e => errors.push(e.message));
await page.goto(URL, { waitUntil: 'load' });
await page.waitForFunction(() => (window as unknown as { shopfrontsPage: Page }).shopfrontsPage.ready, null, { timeout: 60_000 });
const entries = await page.evaluate(() => {
  const p = (window as unknown as { shopfrontsPage: Page }).shopfrontsPage;
  return Array.from({ length: p.entriesCount() }, (_, i) => ({ i, file: p.thumbFile(i) }));
});
const meta: Entry[] = await page.evaluate(async () => (await (await fetch('./shopfronts-data/index.json')).json()).entries);

let n = 0, bytes = 0, biggest = 0;
const failed: string[] = [];
for (const { i, file } of entries) {
  const e = meta[i];
  if (only && !only.includes(e.id)) continue;
  if (!file) { failed.push(`${e.kind}:${e.id} (no thumb file in the index)`); continue; }
  let url: string | null = null;
  try { url = await page.evaluate(k => (window as unknown as { shopfrontsPage: Page }).shopfrontsPage.renderThumb(k), i); }
  catch (err) { failed.push(`${e.kind}:${e.id} (${(err as Error).message.split('\n')[0]})`); continue; }
  if (!url?.startsWith('data:image/png;base64,')) { failed.push(`${e.kind}:${e.id} (no render)`); continue; }
  const png = Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
  const stats = await sharp(png).stats();
  if (stats.channels.slice(0, 3).every(c => c.stdev < 4)) { failed.push(`${e.kind}:${e.id} (blank render)`); continue; }
  let q = QUALITY, buf = await sharp(png).webp({ quality: q }).toBuffer();
  while (buf.length > MAX_BYTES && q > 50) { q -= 7; buf = await sharp(png).webp({ quality: q }).toBuffer(); }
  fs.writeFileSync(path.join(OUT, file), buf);
  n++; bytes += buf.length; biggest = Math.max(biggest, buf.length);
  if (n % 25 === 0) console.log(`${n} written…`);
}
await browser.close();
console.log(`wrote ${n} 3D thumbnails to ${OUT} (${(bytes / 1024).toFixed(0)} KB total, largest ${(biggest / 1024).toFixed(1)} KB)`);
if (failed.length) console.log(`failed ${failed.length}:\n  ${failed.join('\n  ')}`);
if (errors.length) console.log(`page errors:\n  ${[...new Set(errors)].join('\n  ')}`);
process.exitCode = failed.length ? 1 : 0;
