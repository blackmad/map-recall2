// Put the laser's eaves and ridge heights (bag-tiles `eaves`, `ridge`, 3DBAG) beside the ridge direction in the
// ridge-axes tiles, for the pands whose whole roof is that saddle (src/canalRecall/roofs/measuredSaddle.ts). Run after
// build-ridge-axes.ts or a rebuild of bag-tiles; ridgeFacts.ts stamps them on the buildings.
//
// 3DBAG's eaves are the lowest edge of the pand, a kitchen's as often as the house's, so the eaves written here are the ones
// that draw the slopes the laser read (scripts/data/laser-saddles.json.gz, laser-saddles.ts).
//
//   node --import tsx scripts/roofs/stamp-saddles.ts            # fails while a tile differs (the gate)
//   node --import tsx scripts/roofs/stamp-saddles.ts --write    # then a world compile
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { drawnEavesM, isSaddle, saddleReachM, type LaserRow } from '../../src/canalRecall/roofs/measuredSaddle.ts';
import { localOuterRing, measuredSaddleBox } from '../../src/canalRecall/roofMesh.ts';
import type { RidgeTile } from '../../src/canalRecall/roofs/ridgeFacts.ts';

const EXTRACT = path.resolve(import.meta.dirname, '../../public/data/extracts/amsterdam'), PREFIX = 'NL.IMBAG.Pand.';
const read = (f: string) => JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString());
const LASER = read(path.resolve(import.meta.dirname, '../data/laser-saddles.json.gz')) as Record<string, LaserRow>;
let ridges = 0, saddles = 0, stale = 0, slopes = 0, annexes = 0;
for (const x of fs.readdirSync(path.join(EXTRACT, 'ridge-axes/14'))) for (const name of fs.readdirSync(path.join(EXTRACT, 'ridge-axes/14', x))) {
  const file = path.join(EXTRACT, 'ridge-axes/14', x, name), bag = path.join(EXTRACT, 'bag-tiles/14', x, name.replace('.json.gz', '.geojson.gz'));
  const tile = read(file) as RidgeTile & { ridge: Record<string, number> };
  const heights = new Map<string, [number, number, number, number | null]>(), outlines = new Map<string, unknown>();
  if (fs.existsSync(bag)) for (const f of read(bag).features as { properties: Record<string, unknown>; geometry: unknown }[]) {
    const p = f.properties, id = String(p.id);
    if (id.startsWith(PREFIX) && p.roof === 3) { heights.set(id.slice(PREFIX.length), [Number(p.eaves), Number(p.ridge), Number(p.height), Number(p.year) || null]); outlines.set(id.slice(PREFIX.length), f.geometry); }
  }
  const rows = Object.entries(tile.ridge).map(([id, deg]) => {
    const h = heights.get(id);
    if (!h || !isSaddle(...h)) return [0, 0, 0, 0];
    const ring = localOuterRing(outlines.get(id)), box = ring && measuredSaddleBox(ring, deg);
    if (box && LASER[id]) slopes++;
    const part = box && saddleReachM(h[1], box.rect.wid, LASER[id]);
    if (part) annexes++;
    return [Math.round((box ? drawnEavesM(h[0], h[1], box.rect.wid, LASER[id]) : h[0]) * 10), Math.round(h[1] * 10), part ? Math.round(part[0] * 10) : 0, part ? Math.round(part[1] * 10) : 0];
  });
  const next = { version: 1, ridge: tile.ridge, eaves: rows.map(r => r[0]), top: rows.map(r => r[1]), from: rows.map(r => r[2]), to: rows.map(r => r[3]) };
  ridges += rows.length; saddles += rows.filter(r => r[1]).length;
  if (JSON.stringify(next) === JSON.stringify(tile)) continue;
  stale++;
  if (process.argv.includes('--write')) fs.writeFileSync(file, zlib.gzipSync(JSON.stringify(next), { level: 9 }));
}
console.log(`${ridges} pands with one ridge axis, ${saddles} of them a saddle over the whole pand, ${slopes} with both slopes read, ${annexes} with something lower beside the roof; ${stale} tiles ${process.argv.includes('--write') ? 'written' : 'to write'}`);
if (stale && !process.argv.includes('--write')) { console.log('FAIL run node --import tsx scripts/roofs/stamp-saddles.ts --write, then compile the world'); process.exitCode = 1; }
