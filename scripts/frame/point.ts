/**
 * What stands at the point a ride note marks: `node --import tsx scripts/frame/point.ts --notes id,id --queue file.json --out DIR`
 * (the options of `npm run frame`; `POINT=0.4,0.3` marks another point, in fractions of the view). Prints the building
 * and the surfaces drawn there, nearest first, so a note leads to its pand without reading it off a picture.
 */
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from './options.ts';
import { launchBrowser, Ride } from './ride.ts';
import { serveSite } from './site.ts';
import { surfacesAt } from './surfaces.ts';

const ROOT = path.resolve(import.meta.dirname, '../..'), argv = process.argv.slice(2);
const read = (f: string) => JSON.parse(fs.readFileSync(path.resolve(ROOT, f), 'utf8'));
const o = parseArgs(argv, read);
const queue = argv.includes('--queue') ? read(argv[argv.indexOf('--queue') + 1]) : { notes: [] };
const notes: { id: string; text: string; target?: { anchor?: { x: number; y: number } } }[] = queue.notes ?? queue;
const browser = await launchBrowser(), site = await serveSite(ROOT);
try {
  const ride = await Ride.open(browser, { site, device: 'desktop', cam: o.cam, query: ['keepVerts=1', o.query].filter(Boolean).join('&'), hud: false, boat: o.boat, timeoutMs: o.timeoutS * 1000 }, o.poses[0]);
  for (const p of o.poses) {
    await ride.shoot(p);
    const note = notes.find(n => n.id.startsWith(p.name)), marked = process.env.POINT?.split(',').map(Number), at = note?.target?.anchor;
    const points = (marked ? [marked] : [[at?.x ?? 0.5, at?.y ?? 0.4]]) as [number, number][];
    const [seen] = await (ride as any).page.evaluate(surfacesAt, points);
    console.log(`${p.name}  ${note?.text ?? ''}  at ${points[0].map(v => v.toFixed(3)).join(',')}`);
    for (const h of seen.hits) console.log(`  ${h}`);
  }
  await ride.close();
} finally { await browser.close(); await site.close(); }
