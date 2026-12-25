/**
 * Stills of the kit's rooms without the game: node scripts/room-kit/sheet.mjs [out dir] [kind,kind] [view].
 * A room per trade at the window (4 m off) and from across the street, with its triangle and draw counts.
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const out = process.argv[2] ?? 'artifacts/room-kit', trades = (process.argv[3] ?? 'shoes,sports,candy,cafe').split(','), kit = 'public/canal-drive/room-kit';
fs.mkdirSync(out, { recursive: true });
const js = (await build({ entryPoints: ['scripts/room-kit/preview.ts'], bundle: true, write: false, format: 'iife' })).outputFiles[0].text;
const server = http.createServer((q, r) => { if (q.url.startsWith('/kit/')) return fs.createReadStream(path.join(kit, path.basename(q.url))).on('error', () => r.writeHead(404).end()).pipe(r); r.setHeader('content-type', q.url === '/p.js' ? 'text/javascript' : 'text/html'); r.end(q.url === '/p.js' ? js : '<!doctype html><script src="/p.js"></script>'); }).listen(0);
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const page = await browser.newPage(); page.on('console', m => console.log('page:', m.text())); page.on('pageerror', e => console.log('error:', e.message));
await page.goto(`http://localhost:${server.address().port}/`);
const KEYS = { albertHeijn: 'ah', supermarket: 'jumbo', discounter: 'lidl', organicShop: 'ekoplaza', shoes: 'timberland', sports: 'gymshark', candy: 'captain-candy', cafe: 'cafe', restaurant: 'mamas-tapas' };
const W = 5.6, D = Number(process.env.DEPTH ?? 4.2), H = 2.6, [tl, tr] = (process.env.SLANT ?? '0,0').split(',').map(Number); // SLANT=0,1.4: how far the side walls stand in at the back
const room = (trade, i = 0, key = KEYS[trade] ?? trade) => ({ id: `r${i}`, key, trade, seed: `s${i}`, at: [i * (W + 0.5), 0], ax: [1, 0], ay: [0, 1], z0: 0, W, D, H, tl, tr, sill: 0.35, bays: process.env.DOOR ? [[-1, 2.7]] : [[-2.7, -0.05], [0.05, 2.7]], ...(process.env.DOOR ? { doors: [[-2.7, -1.1]] } : {}) });
const views = { ...(process.env.EYE ? { eye: { eye: process.env.EYE.split(',').map(Number), at: process.env.AT.split(",").map(Number), fov: Number(process.env.FOV ?? 62) } } : {}), window: { eye: [0.9, D + 3.6, 1.62], at: [0, D - 2, 1.25], fov: 58 }, angle: { eye: [-4.2, D + 2.6, 1.62], at: [0.2, D - 1.5, 1.15], fov: 58 }, across: { eye: [6, D + 13, 1.62], at: [0, D, 1.3], fov: 22 } };
const only = process.argv[4]; // one view: window, angle or across
for (const t of trades) for (const [name, cam] of Object.entries(views)) { if (only && name !== only) continue;
  const url = await page.evaluate(([r, c]) => window.shoot([r], c, [1200, 720]), [room(t), cam]);
  fs.writeFileSync(path.join(out, `${t}-${name}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
  console.log(t, name, JSON.stringify(await page.evaluate(() => window.stats())));
}
await browser.close(); server.close();
