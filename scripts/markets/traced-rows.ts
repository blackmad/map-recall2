/**
 * Market lines for the squares, from stall rows traced on aerial photos (lane square-markets-20261222).
 *
 *   node --import tsx scripts/markets/traced-rows.ts                      # measure and report every traced market
 *   node --import tsx scripts/markets/traced-rows.ts --only spui --overlay # also artifacts/markets/traced/<id>-<n>.jpg
 *   node --import tsx scripts/markets/traced-rows.ts --publish            # write them into both line files
 *
 * Reads scripts/data/markets/traced-rows.json. House fronts are BAG pand (Kadaster through PDOK, public domain), trees the game's municipal-trees,
 * routed ways its streets-routing: they cut the rows (tracedRows.ts). The overlay draws the placed stalls (yellow; wagons
 * orange; faults magenta), fronts (red) and routed ways (blue) on the very photo the rows were traced on. Publishing
 * replaces only the markets traced here, by id; the measured streets (build-lines.ts, some edited by hand) stay as they are.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { STAND_PARTS } from '../../src/canalRecall/markets/stallKit.ts';
import { placeMarket, stallFootprint, type LngLat, type MarketInstance, type MarketLinesFile } from '../../src/canalRecall/markets/placer.ts';
import { ROUTE_CLEAR_M, routeConflicts, routedLinesNear, wagonFootprint, type RoutingStreet } from '../../src/canalRecall/markets/clearance.ts';
import { FACADE_CLEAR_M, footprintToFacades, stallReach } from '../../src/canalRecall/markets/facades.ts';
import { imagePixel, traceBox, tracedLine, type TraceImage, type TracedFile } from '../../src/canalRecall/markets/tracedRows.ts';
import { overlaps } from '../../src/canalRecall/markets/overlap.ts';
import { trees } from './build-lines.ts';

const sharp = createRequire(import.meta.url)('sharp');
const ROOT = path.resolve(import.meta.dirname, '../..');
const DATA = path.join(ROOT, 'scripts/data/markets'), EXTRACT = path.join(ROOT, 'public/data/extracts/amsterdam');
const value = (n: string): string | undefined => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : undefined; };
const has = (n: string): boolean => process.argv.includes(`--${n}`);
const only = value('only')?.split(',');

async function photo(i: TraceImage): Promise<Buffer> {
  const kx = 111320 * Math.cos(i.at[1] * Math.PI / 180), dx = i.halfW / kx, dy = i.halfH / 110540;
  const url = `https://service.pdok.nl/hwh/luchtfotorgb/wms/v1_0?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=${i.layer}&STYLES=&CRS=EPSG:4326&BBOX=${i.at[1] - dy},${i.at[0] - dx},${i.at[1] + dy},${i.at[0] + dx}&WIDTH=${Math.round(2 * i.halfW * i.pxPerM)}&HEIGHT=${Math.round(2 * i.halfH * i.pxPerM)}&FORMAT=image/jpeg`;
  const r = await fetch(url);
  if (!r.ok || !r.headers.get('content-type')?.startsWith('image/')) throw Error(`${r.status} ${url}`);
  return Buffer.from(await r.arrayBuffer());
}
/** BAG building outlines over a box, kept in .cache/markets. */
async function bagPand(id: string, box: readonly number[]): Promise<LngLat[][]> {
  const cache = path.join(ROOT, '.cache/markets', `bag-pand-${id}-${box.map(v => v.toFixed(4)).join('_')}.json`);
  if (!fs.existsSync(cache)) {
    const url = `https://service.pdok.nl/kadaster/bag/wfs/v2_0?service=WFS&version=2.0.0&request=GetFeature&typeNames=bag:pand&outputFormat=application/json&srsName=EPSG:4326&count=1000&bbox=${box[1]},${box[0]},${box[3]},${box[2]},urn:ogc:def:crs:EPSG::4326`;
    const r = await fetch(url);
    if (!r.ok) throw Error(`${r.status} ${url}: ${(await r.text()).slice(0, 200)}`);
    const { features } = await r.json() as { features: { properties: { status: string }; geometry: { type: string; coordinates: any } }[] };
    // A permit is not a building: the Van der Pekstraat and Anton de Komplein have outlines of ones never (yet) built.
    const rings = features.filter(f => /^(Pand in gebruik|Verbouwing)/.test(f.properties.status)).flatMap(({ geometry: g }) => g.type === 'MultiPolygon' ? g.coordinates.map((p: LngLat[][]) => p[0]) : [g.coordinates[0]]) as LngLat[][];
    fs.mkdirSync(path.dirname(cache), { recursive: true });
    fs.writeFileSync(cache, JSON.stringify(rings));
  }
  return JSON.parse(fs.readFileSync(cache, 'utf8')) as LngLat[][];
}
const STANDS = new Set<string>([...STAND_PARTS, 'goods-rails', 'wagon']);

async function main(): Promise<void> {
  const file = JSON.parse(fs.readFileSync(path.join(DATA, 'traced-rows.json'), 'utf8')) as TracedFile;
  const streets = JSON.parse(fs.readFileSync(path.join(EXTRACT, 'streets-routing.json'), 'utf8')) as RoutingStreet[];
  const traced = file.markets.filter(m => !only || only.includes(m.id)), lines: MarketLinesFile['markets'] = [];
  let faults = 0;
  for (const m of traced) {
    const box = traceBox(m), houses = await bagPand(m.id, box), routed = routedLinesNear(streets, box);
    const { line, report } = tracedLine(m, { trees: trees(box), routed, houses }), { instances, stalls } = placeMarket(line);
    const stands = instances.filter(i => STANDS.has(i.part)), foot = (i: MarketInstance) => i.part === 'wagon' ? wagonFootprint(i) : stallFootprint(i);
    const bad = new Map<string, string>();
    for (const h of routeConflicts(instances, routed, ROUTE_CLEAR_M)) bad.set(h.stall, `${h.distM} m from ${h.name || h.street}`);
    for (const i of stands) { const d = footprintToFacades(i.part === 'wagon' ? wagonFootprint(i) : stallReach(i), houses); if (d < (m.walkwayM ?? FACADE_CLEAR_M)) bad.set(i.stall, `${d.toFixed(2)} m from a front`); }
    stands.forEach((a, k) => { for (const b of stands.slice(k + 1)) if (overlaps(foot(a), foot(b), 0.1)) bad.set(a.stall, `overlaps ${b.stall}`); });
    faults += bad.size; lines.push(line);
    console.log(`${m.id}: ${stalls.length} stalls, ${stalls.filter(s => s.id.includes('/wagon@')).length} of them wagons; ${bad.size} faults`);
    for (const r of report) if (r.runM < r.lengthM - 1 || !r.runM) console.log(`  ${r.side}: ${r.runM} of ${r.lengthM} m, ${JSON.stringify(r.blockedM)}`);
    for (const [id, why] of bad) console.log(`  ${id}: ${why}`);
    if (has('overlay')) for (const [k, { image }] of m.traces.entries()) {
      const poly = (ps: readonly LngLat[], stroke: string, w: number) => `<polygon points="${ps.map(p => imagePixel(image, p).map(v => v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="${stroke}" stroke-width="${w}"/>`;
      const front = (i: MarketInstance) => { const [a, b] = foot(i).map(p => imagePixel(image, p)); return `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#00e5ff" stroke-width="4"/>`; };
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${2 * image.halfW * image.pxPerM}" height="${2 * image.halfH * image.pxPerM}">${houses.map(h => poly(h, '#ff2a2a', 2)).join('')}${routed.map(l => `<polyline points="${l.line.map(p => imagePixel(image, p).join(',')).join(' ')}" fill="none" stroke="#3b6bff" stroke-width="3"/>`).join('')}${stands.map(i => poly(foot(i), bad.has(i.stall) ? '#ff00ff' : i.part === 'wagon' ? '#ff8a00' : '#ffe600', 2) + front(i)).join('')}</svg>`;
      const out = path.join(ROOT, 'artifacts/markets/traced', `${m.id}-${k + 1}.jpg`);
      fs.mkdirSync(path.dirname(out), { recursive: true });
      await sharp(await photo(image)).composite([{ input: Buffer.from(svg), top: 0, left: 0 }]).jpeg({ quality: 85 }).toFile(out);
    }
  }
  if (!has('publish')) return;
  if (faults) throw Error(`${faults} faults: nothing published`);
  for (const dest of [path.join(DATA, 'market-lines.json'), path.join(EXTRACT, 'markets/market-lines.json')]) {
    const now = JSON.parse(fs.readFileSync(dest, 'utf8')) as MarketLinesFile;
    for (const l of lines) { const at = now.markets.findIndex(x => x.id === l.id); if (at < 0) now.markets.push(l); else now.markets[at] = l; }
    const source = 'PDOK orthophotos 2021-2026 (CC BY 4.0): stall rows of the squares, traced (scripts/data/markets/traced-rows.json)';
    if (!now.sources.includes(source)) now.sources.push(source);
    fs.writeFileSync(dest, JSON.stringify(now));
  }
}

void main();
