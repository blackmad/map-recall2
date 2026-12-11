/**
 * Lane bare-walls (feedback 3b911726): how far a kit pand's footprints stand off a procedural neighbour's tile ring
 * (what the game draws for the neighbour). Per footprint vertex within 3 m of the neighbour: distance to its nearest edge.
 *   node --import tsx scripts/bare-walls/seam.ts <face> <kitPand> <neighbourPand>
 */
import fs from 'node:fs';
import zlib from 'node:zlib';
import { lngLatToRd } from '../../src/canalRecall/facade/rdNew.ts';
import type { BuildingFacts } from '../../src/canalRecall/buildingRecipe/facts.ts';
const [face, pand, other] = process.argv.slice(2);
const f = JSON.parse(fs.readFileSync(`scripts/block-face/faces/${face}/pands/${pand}/facts.json`, 'utf8')) as BuildingFacts;
const seg = (p: number[], a: number[], b: number[]) => { const ab = [b[0] - a[0], b[1] - a[1]], l2 = ab[0] ** 2 + ab[1] ** 2 || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1]) / l2)); return Math.hypot(p[0] - a[0] - ab[0] * t, p[1] - a[1] - ab[1] * t); };
const near = (r: number[][], p: number[]) => Math.min(...r.map((q, i) => seg(p, q, r[(i + 1) % r.length])));
let ring: number[][] | null = null, own: number[][] | null = null;
const dir = 'public/data/extracts/amsterdam/building-tiles/14';
for (const x of fs.readdirSync(dir)) for (const y of fs.readdirSync(`${dir}/${x}`)) {
  const buf = fs.readFileSync(`${dir}/${x}/${y}`);
  if (!buf.includes(other) && !buf.includes(pand)) { if (!zlib.gunzipSync(buf).includes(other)) continue; }
  for (const ft of JSON.parse(zlib.gunzipSync(buf).toString()).features) {
    const id = String(ft.properties.id);
    const g = ft.geometry, r0 = (g.type === 'Polygon' ? g.coordinates[0] : g.coordinates[0][0]) as number[][];
    const rd = r0.map(([lng, lat]) => { const r = lngLatToRd([lng, lat]); return [r.x, r.y]; });
    if (id.endsWith(other)) ring = rd;
    if (id.endsWith(pand)) own = rd;
  }
  if (ring && own) break;
}
if (!ring) throw new Error(`${other} not in the tiles`);
const report = (name: string, r: number[][] | null | undefined) => r ? r.map(p => +near(ring!, p).toFixed(3)).filter(d => d < 3) : null;
console.log(JSON.stringify({ face, pand, other, survey: report('survey', f.surveyFootprintPolygonsRD[0]?.[0] as number[][]), bagFacts: report('bag', f.bagFootprintRD[0] as number[][]), tileRing: report('tile', own) }));
