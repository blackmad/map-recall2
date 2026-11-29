/**
 * Take published register-gap fills that are slivers (bagGaps.ts `isSliver`: a strip >= 60 m long and under 6 m wide)
 * out of the staged supplement and the z14 tiles, as the 2026-10-30 rerun took the over-road fills out. The survey now
 * decides 'sliver' for them (fillDecision), so a re-survey does not bring them back.
 * Feedback 1584a2dc (build eb7e2b0): Olympiaplein 1, NL.IMBAG.Pand.0363100012570748, a 156 m x 3.4 m strip along the
 * Noorder Amstelkanaal drawn as a 4.6 m wall with arched windows across the Lyceumbrug junction.
 *
 * Usage: node --import tsx scripts/drop-bag-gap-slivers.ts [--write] [--root=<dir holding building-tiles/ and bag-tiles/>]
 *   dry run by default; --write updates scripts/data/bag-gaps/{bag-gaps-supplement.geojson,bag-gaps.json} and the
 *   tiles under --root (default public/data/extracts/amsterdam).
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { tileFor, tileKey } from '../src/canalRecall/slippyTiles';
import { isSliver, stripShape, type SupplementFeature } from '../src/canalRecall/bagGaps';
import type { LngLat, Ring } from '../src/canalRecall/landmarks/osmUnderModels';

const ROOT = path.resolve(import.meta.dirname, '..');
const write = process.argv.includes('--write');
const extract = path.join(ROOT, 'public/data/extracts/amsterdam');
const outRoot = path.resolve(process.argv.find(a => a.startsWith('--root='))?.slice(7) ?? extract);
const supplementFile = path.join(ROOT, 'scripts/data/bag-gaps/bag-gaps-supplement.geojson');
const reportFile = path.join(ROOT, 'scripts/data/bag-gaps/bag-gaps.json');
const supplement = JSON.parse(fs.readFileSync(supplementFile, 'utf8')) as { features: SupplementFeature[] };
const ringsOf = (g: SupplementFeature['geometry']): Ring[] => g.type === 'Polygon' ? [g.coordinates[0] as LngLat[]] : g.coordinates.map(p => p[0] as LngLat[]);
const slivers = supplement.features.filter(f => isSliver(ringsOf(f.geometry)));
const ids = new Set(slivers.map(f => f.properties.id));
for (const f of slivers) { const s = stripShape(ringsOf(f.geometry)); console.log(`${f.properties.id}: ${s.lengthM.toFixed(0)} m x ${s.meanWidthM.toFixed(1)} m, filled ${f.properties.height} m`); }
const tiles = new Set(slivers.map(f => { const r = ringsOf(f.geometry)[0], c = r.reduce((a, p) => [a[0] + p[0] / r.length, a[1] + p[1] / r.length], [0, 0]); return tileKey(tileFor(c[0], c[1], 14)); }));
let removed = 0;
for (const dir of ['building-tiles', 'bag-tiles']) for (const key of tiles) {
  const src = [path.join(outRoot, dir, `${key}.geojson.gz`), path.join(extract, dir, `${key}.geojson.gz`)].find(fs.existsSync);
  if (!src) continue;
  const fc = JSON.parse(zlib.gunzipSync(fs.readFileSync(src)).toString()) as { features: { properties: { id?: unknown } }[] };
  const kept = fc.features.filter(f => !ids.has(String(f.properties.id ?? '')));
  removed += fc.features.length - kept.length;
  if (write && kept.length !== fc.features.length) {
    const out = path.join(outRoot, dir, `${key}.geojson.gz`);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, zlib.gzipSync(`${JSON.stringify({ ...fc, features: kept })}\n`));
    const indexFile = [path.join(outRoot, dir, 'index-z14.json'), path.join(extract, dir, 'index-z14.json')].find(fs.existsSync)!;
    const index = JSON.parse(fs.readFileSync(indexFile, 'utf8')) as { features: number; bagGapSupplement?: { features?: number } };
    index.features -= fc.features.length - kept.length;
    if (index.bagGapSupplement?.features) index.bagGapSupplement.features -= fc.features.length - kept.length;
    fs.writeFileSync(path.join(outRoot, dir, 'index-z14.json'), `${JSON.stringify(index, null, 2)}\n`);
  }
}
if (write && ids.size) {
  fs.writeFileSync(supplementFile, JSON.stringify({ ...supplement, features: supplement.features.filter(f => !ids.has(f.properties.id)) }));
  // Text edits keep the report's mixed layout (indented head, one compact line per rerun record).
  const text = fs.readFileSync(reportFile, 'utf8'), filled = (JSON.parse(text) as { filled: number }).filled;
  const rerun = { unfilledSliver: [...ids].sort(), note: 'Fills >= 60 m long and under 6 m wide (bagGaps.ts isSliver): AHN p70 over a 3-4 m strip reads trees and quay walls, and 3DBAG reconstructed nothing there. Olympiaplein 1 was drawn as a 4.6 m wall across the Lyceumbrug junction (feedback 1584a2dc).' };
  const out = text.replace(`"filled": ${filled},`, `"filled": ${filled - ids.size},`).replace(/\n}\s*$/, `,\n "rerun20261129": ${JSON.stringify(rerun)}\n}\n`);
  JSON.parse(out);
  fs.writeFileSync(reportFile, out);
}
console.log(JSON.stringify({ mode: write ? 'write' : 'dry-run', root: path.relative(ROOT, outRoot) || '.', slivers: ids.size, tileFeaturesRemoved: removed }));
