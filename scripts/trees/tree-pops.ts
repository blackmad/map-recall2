/**
 * Trees that pop on three fixed rides along the Plantage (treePops.ts): the rider's own view, the camera behind, and a
 * phone. `npm run check:tree-pops` fails on more pops or more triangles than tree-pops.known.json; `-- --update` takes
 * an improvement into it. `-- --query '<address>'` measures a flag and compares nothing.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { ratchet } from '../lib/ratchet.ts';
import { RIDES, measures, ridePops } from './treePops.ts';

const FILE = new URL('./tree-pops.known.json', import.meta.url), args = process.argv.slice(2), at = args.indexOf('--query'), query = at < 0 ? '' : args[at + 1] ?? '';
const now: Record<string, number> = {};
for (const r of RIDES) {
  const p = await ridePops({ ...r, query });
  Object.assign(now, measures(r.name, p));
  for (const kind of ['appear', 'vanish', 'swap'] as const) {
    const d = p.pops.filter(x => x.kind === kind), m = d.map(x => x.distM).sort((a, b) => a - b);
    if (d.length) console.log(`  ${r.name}: ${d.length} ${kind}, half within ${Math.round(m[m.length >> 1])} m, the tallest ${Math.round(100 * Math.max(...d.map(x => x.share)))} % of the screen`);
  }
  console.log(`${r.name}: ${p.pops.length} pops in ${p.frames} frames, ${p.meanDrawn} trees and ${p.meanTriangles} triangles a frame (${p.maxTriangles} at most), ${p.hookMs} ms`);
}
if (query) process.exit(0);
let known: Record<string, number> | null = null;
try { known = JSON.parse(readFileSync(FILE, 'utf8')); } catch { /* the first run */ }
const r = ratchet(known, now);
if (args.includes('--update')) { writeFileSync(FILE, `${JSON.stringify(r.next, null, 2)}\n`); console.log('tree-pops.known.json updated'); }
else { for (const f of r.fails) console.error(`FAIL ${f.key}: ${f.why}`); if (r.fails.length) process.exit(1); console.log('no more trees pop than before'); }
