/**
 * What flickers in a view, and why: `node --import tsx scripts/frame/flicker.ts --notes id,id --queue file.json --out DIR`
 * (the options of `npm run frame`). depthProbe.ts says how depth and fine detail are
 * told apart.
 * Writes <pose>-flicker.jpg (red: depth, blue: fine detail) and prints the pixel counts.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { installProbe, probe, restProbe } from './depthProbe.ts';
import { parseArgs } from './options.ts';
import { launchBrowser, Ride } from './ride.ts';
import { serveSite } from './site.ts';
import { surfacesAt } from './surfaces.ts';

const ROOT = path.resolve(import.meta.dirname, '../..');
const o = parseArgs(process.argv.slice(2), f => JSON.parse(fs.readFileSync(path.resolve(ROOT, f), 'utf8')));
const out = path.resolve(ROOT, o.out);
fs.mkdirSync(out, { recursive: true });
const browser = await launchBrowser(), site = await serveSite(ROOT);
try {
  const ride = await Ride.open(browser, { site, device: 'desktop', cam: o.cam, query: o.query, hud: false, boat: o.boat, timeoutMs: o.timeoutS * 1000 }, o.poses[0]);
  const page = (ride as any).page, results: unknown[] = [];
  await installProbe(page);
  for (const p of o.poses) {
    await restProbe(page);
    const shot = await ride.shoot(p);
    await (ride as any).pixelRatio(null);
    const { width, height, base, still, depth, fine } = await probe(page), n = width * height;
    const img = Buffer.alloc(n * 3), count = { still: 0, depth: 0, fine: 0 };
    for (let i = 0; i < n; i++) {
      const g = 0.6 * (base[i * 3] + base[i * 3 + 1] + base[i * 3 + 2]) / 3 + 90;
      let c = [g, g, g];
      if (still[i]) { count.still++; c = [0, 160, 0]; } else if (depth[i]) { count.depth++; c = [255, 0, 0]; } else if (fine[i]) { count.fine++; c = [g * 0.7, g * 0.8, 255]; }
      img.set(c, i * 3);
    }
    await sharp(img, { raw: { width, height, channels: 3 } }).jpeg({ quality: 90 }).toFile(path.join(out, `${p.name}-flicker.jpg`));
    await sharp(shot.image).jpeg({ quality: 88 }).toFile(path.join(out, `${p.name}.jpg`));
    // Which surfaces fight: the busiest 40 px blocks of depth pixels, a ray through one pixel of each.
    const blocks = new Map<number, number[]>();
    for (let i = 0; i < n; i++) if (depth[i] && !still[i]) { const x = i % width, y = (i - x) / width, k = Math.floor(y / 40) * 1000 + Math.floor(x / 40); (blocks.get(k) ?? blocks.set(k, []).get(k)!).push(i); }
    const pick = [...blocks.values()].filter(b => b.length >= 8).sort((a, b) => b.length - a.length).slice(0, 6).map(b => b[b.length >> 1]);
    const fights = await page.evaluate(surfacesAt, pick.map(i => [(i % width + 0.5) / width, (Math.floor(i / width) + 0.5) / height]));
    console.log(p.name, JSON.stringify(count), shot.problems.join('; '));
    for (const f of fights) console.log(`   ${f.at.map((v: number) => v.toFixed(3))}  ${f.hits.join('  |  ')}`);
    results.push({ pose: p.name, ...count, fights });
  }
  fs.writeFileSync(path.join(out, 'flicker.json'), JSON.stringify(results, null, 1));
  await ride.close();
} finally { site.close(); await browser.close(); }
