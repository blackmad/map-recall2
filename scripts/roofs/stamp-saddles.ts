// Put the laser's eaves and ridge heights (bag-tiles `eaves`, `ridge`, 3DBAG) beside the ridge direction in the
// ridge-axes tiles, for the pands whose whole roof is that saddle (src/canalRecall/roofs/measuredSaddle.ts). Run after
// build-ridge-axes.ts or a rebuild of bag-tiles; ridgeFacts.ts stamps them on the buildings.
//
//   node --import tsx scripts/roofs/stamp-saddles.ts            # fails while a tile differs (the gate)
//   node --import tsx scripts/roofs/stamp-saddles.ts --write    # then a world compile
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { isSaddle } from '../../src/canalRecall/roofs/measuredSaddle.ts';
import type { RidgeTile } from '../../src/canalRecall/roofs/ridgeFacts.ts';

const EXTRACT = path.resolve(import.meta.dirname, '../../public/data/extracts/amsterdam'), PREFIX = 'NL.IMBAG.Pand.';
const read = (f: string) => JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString());
let ridges = 0, saddles = 0, stale = 0;
for (const x of fs.readdirSync(path.join(EXTRACT, 'ridge-axes/14'))) for (const name of fs.readdirSync(path.join(EXTRACT, 'ridge-axes/14', x))) {
  const file = path.join(EXTRACT, 'ridge-axes/14', x, name), bag = path.join(EXTRACT, 'bag-tiles/14', x, name.replace('.json.gz', '.geojson.gz'));
  const tile = read(file) as RidgeTile & { ridge: Record<string, number> };
  const heights = new Map<string, [number, number, number, number | null]>();
  if (fs.existsSync(bag)) for (const f of read(bag).features as { properties: Record<string, unknown> }[]) {
    const p = f.properties, id = String(p.id);
    if (id.startsWith(PREFIX) && p.roof === 3) heights.set(id.slice(PREFIX.length), [Number(p.eaves), Number(p.ridge), Number(p.height), Number(p.year) || null]);
  }
  const rows = Object.keys(tile.ridge).map(id => { const h = heights.get(id); return h && isSaddle(...h) ? [Math.round(h[0] * 10), Math.round(h[1] * 10)] : [0, 0]; });
  const next = { version: 1, ridge: tile.ridge, eaves: rows.map(r => r[0]), top: rows.map(r => r[1]) };
  ridges += rows.length; saddles += rows.filter(r => r[1]).length;
  if (JSON.stringify(next) === JSON.stringify(tile)) continue;
  stale++;
  if (process.argv.includes('--write')) fs.writeFileSync(file, zlib.gzipSync(JSON.stringify(next), { level: 9 }));
}
console.log(`${ridges} pands with one ridge axis, ${saddles} of them a saddle over the whole pand; ${stale} tiles ${process.argv.includes('--write') ? 'written' : 'to write'}`);
if (stale && !process.argv.includes('--write')) { console.log('FAIL run node --import tsx scripts/roofs/stamp-saddles.ts --write, then compile the world'); process.exitCode = 1; }
