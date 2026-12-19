// Plain pairs (no blinding: a sanity look, never a verdict) at feedback notes' own poses: flags off beside a flag set.
//   node --import tsx scripts/ground-sheet/note-pairs.ts --base=http://127.0.0.1:5501 --out=<dir> --notes=ab50459f,53b04137 [--after='levels=1']
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { chromium } from 'playwright';
import { openPage, settle, teleport } from './shoot.ts';
import { MIX_NOTE_PLACES } from './places.ts';

const arg = (n: string, d: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d;
const base = arg('base', 'http://127.0.0.1:5501'), out = arg('out', 'artifacts/ground-sheet/note-pairs'), after = arg('after', 'levels=1');
const places = arg('notes', 'ab50459f').split(',').map(n => { const p = MIX_NOTE_PLACES.find(q => q.note === n); if (!p) throw new Error(`no MIX_NOTE_PLACES ${n}`); return p; });
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--enable-unsafe-swiftshader'] });
try {
  const shots = await Promise.all([['off', ''], ['on', after]].map(async ([name, query]) => {
    const first = places[0], page = await openPage(browser, { name: name === 'off' ? 'before' : 'after', base, query } as never, 'desktop', { at: first.at, heading: first.heading }, { raw: out } as never), got: Buffer[] = [];
    for (const p of places) {
      const t = Date.now();
      await teleport(page, p.at as [number, number], p.heading); await page.waitForTimeout(2500); await teleport(page, p.at as [number, number], p.heading);
      const s = await settle(page, t, 30_000, false); console.log(name, p.note, s.settled ? 'settled' : 'NOT settled');
      const b = await page.screenshot(); writeFileSync(join(out, `${p.note}-${name}.png`), b); got.push(b);
    }
    return got;
  }));
  for (const [i, p] of places.entries()) {
    const W = 1000, [a, b] = await Promise.all(shots.map(s => sharp(s[i]).resize(W).png().toBuffer())), h = (await sharp(a).metadata()).height!;
    await sharp({ create: { width: W, height: h * 2 + 8, channels: 3, background: '#000' } }).composite([{ input: a, left: 0, top: 0 }, { input: b, left: 0, top: h + 8 }]).jpeg({ quality: 88 }).toFile(join(out, `${p.note}.jpg`));
  }
} finally { await browser.close(); }
