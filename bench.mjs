// node bench.mjs <map-recall2 checkout> [frames] [rounds]: ms a frame of five shop rooms at 1600x1000, before and after the covers
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire(path.resolve(process.argv[2], 'package.json'))('playwright');
const mac = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', n = +(process.argv[3] ?? 200), rounds = +(process.argv[4] ?? 30);
const b = await chromium.launch({ headless: true, executablePath: process.env.PW_CHROME || (fs.existsSync(mac) ? mac : undefined), args: fs.existsSync(mac) ? ['--use-angle=metal', '--enable-gpu'] : [] });
const P = {}, T = { old: [], new: [] };
for (const k of ['old', 'new']) { P[k] = await b.newPage({ viewport: { width: 1600, height: 1000 } }); P[k].on('pageerror', e => console.log('ERR', k, e.message)); P[k].on('console', m => /error|unavail/i.test(m.text()) && console.log(k, m.text())); await P[k].goto('file://' + path.join(import.meta.dirname, k + '.html')); const i = await P[k].evaluate(() => window.ready()); console.log(k, 'draws', i.calls, 'triangles', i.triangles); if (process.env.SHOT) { await P[k].bringToFront(); await P[k].screenshot({ path: process.env.SHOT + k + '.png' }); } }
const S = [1, 0.5, 2], med = a => +a.sort((x, y) => x - y)[a.length >> 1].toFixed(4);
for (const s of S) { T.old = []; T.new = []; for (let r = 0; r < rounds; r++) for (const k of r % 2 ? ['old', 'new'] : ['new', 'old']) T[k].push(await P[k].evaluate(([n, s]) => window.run(n, s), [n, s])); console.log(JSON.stringify({ size: 1600 * s + 'x' + 1000 * s, oldMs: med(T.old), newMs: med(T.new) })); }
await b.close();
