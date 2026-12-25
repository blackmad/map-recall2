// node bench.mjs <path to a map-recall2 checkout>: ms per full 1600x1000 screen of rooms, with and without the pictures
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire(path.resolve(process.argv[2], 'package.json'))('playwright');
const mac = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const b = await chromium.launch({ headless: true, executablePath: process.env.PW_CHROME || (fs.existsSync(mac) ? mac : undefined), args: fs.existsSync(mac) ? ['--use-angle=metal', '--enable-gpu'] : [] });
const p = await b.newPage({ viewport: { width: 1600, height: 1000 } }); p.on('pageerror', e => console.log('ERR', e.message));
await p.goto('file://' + path.join(import.meta.dirname, 'bench.html'));
const [n, rounds] = [+(process.argv[3] ?? 240), +(process.argv[4] ?? 40)];
for (let i = 0; i < 3; i++) console.log(JSON.stringify(await p.evaluate(([n, r]) => window.bench(n, r), [n, rounds])));
await b.close();
