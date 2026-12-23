// The houses a live shop bay needs and the city tiles lack (check-empty-bays.ts "in no cell"). 3DBAG misses some pands; a
// model drew them, so the register-gap survey counted them as covered (survey-bag-gaps.ts "modelled"). Since the model's
// shop became live its ground floor is a hole that only the pand's own record can fill. Stages those pands, outline from
// the register (PDOK BAG WFS, CC0) and height from AHN (CC0), for publish-bag-gaps.ts:
//
//   node --import tsx scripts/retail-bays/host-pands.ts
//   node --import tsx scripts/publish-bag-gaps.ts --supplement=scripts/data/bag-gaps/bay-hosts-supplement.geojson --write
//
// Then the world cells of their tiles need a recompile. Idempotent: pands already staged stay as they are.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { ahnForRings, fetchRetry } from '../lib/ahnFootprint.ts';
import { coveredShare, supplementFeature, type BagGap, type SupplementFeature } from '../../src/canalRecall/bagGaps.ts';
import { tileFor, tileKey } from '../../src/canalRecall/slippyTiles.ts';
import { lngLatToRd } from '../../src/canalRecall/facade/rdNew.ts';
import type { Ring } from '../../src/canalRecall/landmarks/osmUnderModels.ts';
import type { RetailBaysExtract } from '../../src/canalRecall/retailBays/types.ts';

const ROOT = path.resolve(import.meta.dirname, '../..'), EXTRACT = path.join(ROOT, 'public/data/extracts/amsterdam');
const OUT = path.join(ROOT, 'scripts/data/bag-gaps/bay-hosts-supplement.geojson');
/** An outline of another source this much inside the pand is a drawing of the same house. */
const SAME_HOUSE = 0.8;
type Geometry = { type: string; coordinates: unknown };
type Pand = { properties: { identificatie: string; status: string; bouwjaar?: number }; geometry: Geometry };

const ringsOf = (g: Geometry): Ring[] => (g.type === 'Polygon' ? [(g.coordinates as Ring[])[0]] : (g.coordinates as Ring[][]).map(p => p[0]));
const bays = (JSON.parse(fs.readFileSync(path.join(EXTRACT, 'retail-bays.json'), 'utf8')) as RetailBaysExtract).bays;
const staged = fs.existsSync(OUT) ? (JSON.parse(fs.readFileSync(OUT, 'utf8')) as { features: SupplementFeature[] }).features : [];
/** The tiles around a point: a house at a tile's edge is filed under its middle, which can be next door. */
const tilesAt = (p: readonly number[]) => [...new Set([-1, 0, 1].flatMap(i => [-1, 0, 1].map(j => tileKey(tileFor(p[0] + i * 0.0015, p[1] + j * 0.001, 14)))))];
const tiles = new Map<string, Array<{ properties: { id?: unknown }; geometry: Geometry }>>();
const tile = (key: string) => tiles.get(key) ?? tiles.set(key, JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(EXTRACT, 'building-tiles', `${key}.geojson.gz`))).toString()).features).get(key)!;

for (const [id, list] of Object.entries(bays)) {
  if (!list.some(b => b.mode === 'open') || staged.some(f => f.properties.id.endsWith(id))) continue;
  const near = tilesAt(list[0].a).flatMap(tile);
  if (near.some(f => String(f.properties.id).split('.').pop() === id)) continue;
  const at = lngLatToRd([list[0].a[0], list[0].a[1]]), box = [at.x - 5, at.y - 5, at.x + 5, at.y + 5].map(v => v.toFixed(1)).join(',');
  const url = 'https://service.pdok.nl/lv/bag/wfs/v2_0?' + new URLSearchParams({ service: 'WFS', version: '2.0.0', request: 'GetFeature', typeNames: 'bag:pand', outputFormat: 'application/json', srsName: 'EPSG:4326', bbox: `${box},urn:ogc:def:crs:EPSG::28992` });
  const res = await fetchRetry(url, r => (r.headers.get('content-type') ?? '').includes('json'));
  const pand = ((await res.json()) as { features: Pand[] }).features.find(f => f.properties.identificatie === id);
  if (!pand) { console.log(`${id}: not in the register beside its bay`); continue; }
  const rings = ringsOf(pand.geometry), heights = await ahnForRings(rings);
  const guessIds = near.filter(f => !String(f.properties.id).includes('Pand') && coveredShare(ringsOf(f.geometry), rings) >= SAME_HOUSE).map(f => String(f.properties.id));
  const gap = { id: `NL.IMBAG.Pand.${id}`, status: pand.properties.status, year: pand.properties.bouwjaar ?? null, areaM2: 100, tileCover: coveredShare(rings, near.filter(f => !guessIds.includes(String(f.properties.id))).flatMap(f => ringsOf(f.geometry))), centre: list[0].a, ...(guessIds.length ? { guessIds } : {}) } as BagGap;
  const f = supplementFeature(gap, rings, heights);
  console.log(`${id}: ${f ? `${f.properties.height} m, replaces ${guessIds.join(' ') || 'nothing'}` : 'no height from AHN'}, ${(gap.tileCover * 100).toFixed(0)} % under other houses`);
  if (f) staged.push(f);
}
staged.sort((a, b) => a.properties.id.localeCompare(b.properties.id));
fs.writeFileSync(OUT, `${JSON.stringify({ type: 'FeatureCollection', features: staged })}\n`);
console.log(`${staged.length} houses staged`);
