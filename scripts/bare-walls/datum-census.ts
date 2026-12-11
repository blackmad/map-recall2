/**
 * Lane bare-walls (feedback 3b911726): the offset between a face pand's BAG footprint in its facts (RD, placed in the game
 * by rdNew.ts, which carries the NSGI alignment) and the same pand's ring in the game's building tiles (which the
 * procedural neighbours draw from). Per sampled face: the mean vertex offset (tile minus facts, metres east/north).
 *   node --import tsx scripts/bare-walls/datum-census.ts [--n=40]
 */
import fs from 'node:fs';
import zlib from 'node:zlib';
import { lngLatToRd } from '../../src/canalRecall/facade/rdNew.ts';
const n = Number(process.argv.find(a => a.startsWith('--n='))?.slice(4) ?? 40);
const faces = fs.readdirSync('scripts/block-face/faces').filter(f => fs.existsSync(`scripts/block-face/faces/${f}/install.json`));
const step = Math.max(1, Math.floor(faces.length / n));
const tileXY = (lng: number, lat: number) => [Math.floor((lng + 180) / 360 * 2 ** 14), Math.floor((1 - Math.log(Math.tan(lat * Math.PI / 180) + 1 / Math.cos(lat * Math.PI / 180)) / Math.PI) / 2 * 2 ** 14)];
const cache = new Map<string, Map<string, number[][]>>();
const ringsOf = (x: number, y: number) => {
  const k = `${x}/${y}`;
  if (!cache.has(k)) {
    const m = new Map<string, number[][]>(), file = `public/data/extracts/amsterdam/building-tiles/14/${k}.geojson.gz`;
    if (fs.existsSync(file)) for (const ft of JSON.parse(zlib.gunzipSync(fs.readFileSync(file)).toString()).features) {
      const g = ft.geometry; if (!g) continue;
      m.set(String(ft.properties.id).replace('NL.IMBAG.Pand.', ''), (g.type === 'Polygon' ? g.coordinates[0] : g.coordinates[0][0]).map(([a, b]: number[]) => { const q = lngLatToRd([a, b]); return [q.x, q.y]; }));
    }
    cache.set(k, m);
  }
  return cache.get(k)!;
};
const rows: { face: string; e: number; n: number }[] = [];
for (let i = 0; i < faces.length && rows.length < n; i += step) {
  const face = faces[i], dir = `scripts/block-face/faces/${face}/pands`;
  if (!fs.existsSync(dir)) continue;
  const pand = fs.readdirSync(dir)[0];
  const facts = JSON.parse(fs.readFileSync(`${dir}/${pand}/facts.json`, 'utf8'));
  const bag = facts.bagFootprintRD?.[0] as number[][] | undefined;
  if (!bag?.length) continue;
  const inst = JSON.parse(fs.readFileSync(`scripts/block-face/faces/${face}/install.json`, 'utf8'));
  const [lng, lat] = inst.chunks[0].entry.instance.anchor;
  const [x, y] = tileXY(lng, lat);
  let ring: number[][] | undefined;
  for (const dx of [0, -1, 1]) for (const dy of [0, -1, 1]) ring ??= ringsOf(x + dx, y + dy).get(pand);
  if (!ring) continue;
  const d = bag.map(p => { const q = ring!.reduce((m, s) => Math.hypot(s[0] - p[0], s[1] - p[1]) < Math.hypot(m[0] - p[0], m[1] - p[1]) ? s : m); return [q[0] - p[0], q[1] - p[1]]; });
  rows.push({ face, e: +(d.reduce((s, v) => s + v[0], 0) / d.length).toFixed(3), n: +(d.reduce((s, v) => s + v[1], 0) / d.length).toFixed(3) });
}
const med = (a: number[]) => [...a].sort((p, q) => p - q)[Math.floor(a.length / 2)];
console.log(JSON.stringify({ sampled: rows.length, of: faces.length, medianEastM: med(rows.map(r => r.e)), medianNorthM: med(rows.map(r => r.n)), rows }, null, 0));
