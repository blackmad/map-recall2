// One blind place shot from a feedback note's recorded pose (lane ground-tears-20261218, note 0497d907: David on the
// Vossiusstraat, "so many little tears in the ground"): the bike's first-person view (travel car, the game's street mode)
// at the note's mapCenter, heading from its player angle (angle = atan2(-cos b, sin b)), a 1920x1080 viewport (2x of 960x540).
// Row 1: the whole frame. Row 2: a 4x zoom crop of the grass region where the white wedges were.
// Before = seamSkirts=0, after = the default; side drawn from the seed; key.json has the frame hashes.
//
//   node --import tsx scripts/ground-sheet/feedback-pose.ts --base=http://127.0.0.1:5471 [--out=artifacts/ground-sheet/tears-blind-2] [--n=7]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { chromium } from 'playwright';
import { openPage, settle, teleport } from './shoot.ts';
import { afterSide, sha1 } from './compose.ts';

const arg = (n: string, d: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d;
const base = arg('base', 'http://127.0.0.1:5471'), out = arg('out', 'artifacts/ground-sheet/tears-blind-2'), n = Number(arg('n', '7'));
const MAP_CENTER: [number, number] = [4.8757627, 52.3595202], ANGLE = 1.825716636117157;
const HEADING = Math.round((((Math.atan2(Math.cos(ANGLE), -Math.sin(ANGLE)) * 180) / Math.PI) + 360) % 360 * 10) / 10;
// The note's 2D camera sits 65.2 px (3 px/m: 21.7 m) ahead of the player along its angle and mapCenter is the camera's, so the rider stands that far back from mapCenter.
const BACK_M = Number(arg('back', '21.7'));
const AT: [number, number] = [+(MAP_CENTER[0] - (BACK_M * Math.sin((HEADING * Math.PI) / 180)) / (111320 * Math.cos((MAP_CENTER[1] * Math.PI) / 180))).toFixed(7), +(MAP_CENTER[1] - (BACK_M * Math.cos((HEADING * Math.PI) / 180)) / 110540).toFixed(7)];
/** The grass to the right of the path in the note's frame, in the 960x540 frame's pixels (x, y, w, h). */
const CROP = { left: 560, top: 230, width: 400, height: 225 };
const W = 1920, H = 1080, raw = `${out}-raw`;
mkdirSync(raw, { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--enable-unsafe-swiftshader'] });
const frames: Record<string, Buffer> = {};
await Promise.all([['before', 'seamSkirts=0'], ['after', '']].map(async ([name, query]) => {
  const page = await openPage(browser, { name: name as 'before', base, query }, 'desktop', { at: AT, heading: HEADING }, { raw });
  await page.setViewportSize({ width: W, height: H });
  const t = Date.now();
  await teleport(page, AT, HEADING); await page.waitForTimeout(2500); await teleport(page, AT, HEADING);
  const s = await settle(page, t, 20_000, false);
  console.log(name, s.settled ? 'settled' : 'NOT settled', HEADING);
  frames[name] = await page.screenshot();
  writeFileSync(join(raw, `${name}.png`), frames[name]);
}));
await browser.close();
const crop = (b: Buffer) => sharp(b).extract({ left: CROP.left * 2, top: CROP.top * 2, width: CROP.width * 2, height: CROP.height * 2 }).resize(CROP.width * 2, CROP.height * 2).png().toBuffer();
const crops = { before: await crop(frames.before), after: await crop(frames.after) };
for (const k of ['before', 'after'] as const) writeFileSync(join(raw, `${k}-crop.png`), crops[k]);
const after = afterSide(out, n), pair = <T>(b: T, a: T): [T, T] => (after === 1 ? [a, b] : [b, a]);
const [f1, f2] = pair(frames.before, frames.after), [c1, c2] = pair(crops.before, crops.after);
const PW = 800, PH = 450, CW = 800, CH = 450, G = 10, LH = 30;
const label = (s: string, w: number) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${LH}"><rect width="${w}" height="${LH}" fill="#000"/><text x="8" y="21" font-size="16" font-family="Helvetica" fill="#fff">${s}</text></svg>`);
const badge = (s: string) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56"><circle cx="28" cy="28" r="25" fill="#000" fill-opacity="0.75" stroke="#fff" stroke-width="3"/><text x="28" y="38" text-anchor="middle" font-size="30" font-weight="bold" font-family="Helvetica" fill="#fff">${s}</text></svg>`);
const tiles: sharp.OverlayOptions[] = [];
let y = 0;
tiles.push({ input: label(`Place ${String(n).padStart(2, '0')}`, 1610), left: 0, top: y }); y += LH;
tiles.push({ input: label('the whole view (riding)', 1610), left: 0, top: y }); y += LH;
for (const [k, b] of [f1, f2].entries()) { const l = k * (PW + G); tiles.push({ input: await sharp(b).resize(PW, PH).removeAlpha().toBuffer(), left: l, top: y }, { input: badge(String(k + 1)), left: l + 8, top: y + 8 }); }
y += PH + G;
tiles.push({ input: label('close-up of the grass on the right (4x)', 1610), left: 0, top: y }); y += LH;
for (const [k, b] of [c1, c2].entries()) { const l = k * (CW + G); tiles.push({ input: await sharp(b).resize(CW, CH).removeAlpha().toBuffer(), left: l, top: y }, { input: badge(String(k + 1)), left: l + 8, top: y + 8 }); }
y += CH;
mkdirSync(out, { recursive: true });
await sharp({ create: { width: 1610, height: y, channels: 3, background: '#202020' } }).composite(tiles).jpeg({ quality: 85, mozjpeg: true }).toFile(join(out, `${String(n).padStart(2, '0')}.jpg`));
writeFileSync(join(out, 'key.json'), JSON.stringify({ [n]: { after, hashes: { 'feedback-frame': [sha1(f1), sha1(f2)], 'feedback-grass-crop': [sha1(c1), sha1(c2)] } } }, null, 1));
writeFileSync(join(out, 'manifest.json'), JSON.stringify({ [n]: { id: 'f-vossiusstraat-0497d907', at: AT, source: 'feedback 0497d907 recorded pose (bike first-person, heading ' + HEADING + ', 1920x1080)', rows: ['feedback-frame', 'feedback-grass-crop'], frames: { 'feedback-frame': `${raw}/{before,after}.png`, 'feedback-grass-crop': `${raw}/{before,after}-crop.png` } } }, null, 1));
console.log('wrote', out);
