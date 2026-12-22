/**
 * The far-view test without the game: node scripts/room-kit/far-test.mjs [out dir] [trade,trade].
 * Each trade at 15, 25 and 40 m, seen aslant: the kit's own level against a 256x128 picture projected on the room box.
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const out = process.argv[2] ?? 'artifacts/room-kit', trades = (process.argv[3] ?? 'shoes,sports,candy,cafe').split(','), kit = 'public/canal-drive/room-kit';
fs.mkdirSync(out, { recursive: true });
const js = (await build({ entryPoints: ['scripts/room-kit/preview.ts'], bundle: true, write: false, format: 'iife' })).outputFiles[0].text;
const server = http.createServer((q, r) => { if (q.url.startsWith('/kit/')) return fs.createReadStream(path.join(kit, path.basename(q.url))).pipe(r); r.setHeader('content-type', q.url === '/p.js' ? 'text/javascript' : 'text/html'); r.end(q.url === '/p.js' ? js : '<!doctype html><script src="/p.js"></script>'); }).listen(0);
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const page = await browser.newPage(); page.on('console', m => console.log('page:', m.text())); page.on('pageerror', e => console.log('error:', e.message));
await page.goto(`http://localhost:${server.address().port}/`);
const KEYS = { shoes: 'timberland', sports: 'gymshark', candy: 'captain-candy', cafe: 'cafe' };
const W = 5.6, D = 4.2, H = 2.6;
const room = (trade, i = 0, key = KEYS[trade]) => ({ id: `r${i}`, key, trade, seed: `s${i}`, at: [i * (W + 0.5), 0], ax: [1, 0], ay: [0, 1], z0: 0, W, D, H, sill: 0.35, bays: [[-2.7, -0.05], [0.05, 2.7]] });
// The far view: the simple 3D level beside a picture with depth, at the size a 1440x900 screen shows them.
const save = (name, url) => fs.writeFileSync(path.join(out, name), Buffer.from(url.split(',')[1], 'base64'));
for (const t of trades) for (const [m, side] of [[15, 9], [25, 14], [40, 20]]) {
  const cam = { eye: [side, D + Math.sqrt(m * m - side * side), 1.62], at: [0, D, 1.3], fov: 11 }, size = [240, 176];
  save(`far-${t}-${m}-kit.jpg`, await page.evaluate(([r, c, s]) => window.shoot([r], c, s), [room(t), cam, size])); const n = (await page.evaluate(() => window.stats())).triangles;
  save(`far-${t}-${m}-picture.jpg`, await page.evaluate(([r, c, s]) => window.picture(r, c, s, [256, 128]), [room(t), cam, size])); console.log(t, m, 'm', n, 'triangles');
}
await browser.close(); server.close();
