// Fills the holes in the water map under bridges (src/canalRecall/ownMap/underBridges.ts; feedback b1da7fb7).
//
//   node --import tsx scripts/own-map/under-bridges.ts --write     # after build-own-map.ts: adds `underBridges` to overview.json.gz
//   npm run check:under-bridges                                    # counts bridges over a named water that is land underneath; may only fall
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { WaterIndex } from '../../src/canalRecall/engine/waterIndex.ts';
import { ratchet } from '../lib/ratchet.ts';
import { fromLocal, toLocal, type Vec2 } from '../../src/canalRecall/ownMap/frame.ts';
import { decodeOverview, encodeLine, type OverviewFile } from '../../src/canalRecall/ownMap/overviewFormat.ts';
import { segmentsCross, underBridgeRings, type BridgesNear } from '../../src/canalRecall/ownMap/underBridges.ts';

const EXTRACT = path.resolve(import.meta.dirname, '../../public/data/extracts/amsterdam'), FILE = path.join(EXTRACT, 'own-map-v1/overview.json.gz');
const KNOWN = fileURLToPath(new URL('./under-bridges.known.json', import.meta.url)), has = (k: string) => process.argv.includes(`--${k}`);
const file = JSON.parse(zlib.gunzipSync(fs.readFileSync(FILE)).toString()) as OverviewFile;

type Seg = readonly [Vec2, Vec2];
const CELL = 60, cells = new Map<string, Seg[]>();
for (const s of JSON.parse(fs.readFileSync(path.join(EXTRACT, 'streets-routing.json'), 'utf8')) as Array<{ bridge?: unknown; path?: Array<[number, number]> }>) {
  if (!s.bridge || !s.path) continue;
  for (let i = 1; i < s.path.length; i++) {
    const seg: Seg = [toLocal(s.path[i - 1][1], s.path[i - 1][0]), toLocal(s.path[i][1], s.path[i][0])];
    for (const k of keys([Math.min(seg[0][0], seg[1][0]), Math.min(seg[0][1], seg[1][1]), Math.max(seg[0][0], seg[1][0]), Math.max(seg[0][1], seg[1][1])])) (cells.get(k) ?? cells.set(k, []).get(k)!).push(seg);
  }
}
function* keys([x0, y0, x1, y1]: [number, number, number, number]) { for (let x = Math.floor(x0 / CELL); x <= Math.floor(x1 / CELL); x++) for (let y = Math.floor(y0 / CELL); y <= Math.floor(y1 / CELL); y++) yield `${x},${y}`; }
const near: BridgesNear = box => new Set([...keys(box)].flatMap(k => cells.get(k) ?? []));

if (has('write')) {
  const plain = decodeOverview({ ...file, underBridges: [] }), wet = new WaterIndex(plain.water), rings = underBridgeRings(plain.waterLines.map(l => l.points), (x, y) => wet.contains(x, y), near);
  file.underBridges = rings.map(r => encodeLine(r, file.unit));
  fs.writeFileSync(FILE, zlib.gzipSync(JSON.stringify(file), { level: 9 }));
  console.log(`${rings.length} channels under bridges written (${fs.statSync(FILE).size} bytes)`);
}
const data = decodeOverview(file), wet = new WaterIndex(data.water, data.underBridges), now: Record<string, number> = {}, seen = new Set<string>();
for (const { points, name } of data.waterLines) for (let i = 1; i < points.length; i++) {
  const a = points[i - 1], b = points[i];
  for (const [c, d] of near([Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])])) {
    if (!segmentsCross(a, b, c, d)) continue;
    const den = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]);
    if (!den) continue;
    const t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / den, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, at = fromLocal(x, y).reverse().map(v => v.toFixed(4)).join(',');
    if (seen.has(at)) continue;
    seen.add(at);
    if (!wet.contains(x, y)) now[`${name} ${at}`] = 1;
  }
}
console.log(`${Object.keys(now).length} of ${seen.size} bridges over a named water have land under them`);
const known = fs.existsSync(KNOWN) ? (JSON.parse(fs.readFileSync(KNOWN, 'utf8')) as { bridges: Record<string, number> }).bridges : null, { fails, next } = ratchet(known, now);
if (has('update') || !known) fs.writeFileSync(KNOWN, `${JSON.stringify({ note: 'Bridges over a named water that is land underneath in the water map; a vessel there is put ashore. May only shrink.', bridges: Object.fromEntries(Object.entries(next).sort()) }, null, 1)}\n`);
const left = has('update') ? fails.filter(f => f.kind !== 'fixed') : fails;
for (const f of left) console.log(`FAIL ${f.key}: ${f.why}`);
if (left.length) process.exitCode = 1;
