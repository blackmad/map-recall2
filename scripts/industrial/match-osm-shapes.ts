// Halls and offices drawn from an OpenStreetMap outline (`w…`, `r…`) carry no register number, so no rule knew their year
// or use and the house grammar rolled brick and sash windows for them (the RAI's southern halls, ride note of 2026-12-22).
// This finds the register's building under each outline and keeps its year and uses in scripts/data/osm-shape-register.json;
// extend-from-bag.ts reads it.
//   NODE_USE_ENV_PROXY=1 node --import tsx scripts/industrial/match-osm-shapes.ts     # about 2 minutes
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import polygonClipping, { type MultiPolygon } from 'polygon-clipping';
import { fetchRetry } from '../lib/ahnFootprint.ts';
import { multiPolygonAreaM2 } from '../../src/canalRecall/buildingPassages.ts';
import { osmShapeId, registerUnder, type RegisterRow } from '../../src/canalRecall/industrial/osmShapeRegister.ts';
import { PUBLIC_MIN_M2 } from '../../src/canalRecall/industrial/publicUse.ts';

const ROOT = path.resolve(import.meta.dirname, '../..'), TILES = path.join(ROOT, 'public/data/extracts/amsterdam/building-tiles/14');
const OUT = path.join(ROOT, 'scripts/data/osm-shape-register.json'), WFS = 'https://service.pdok.nl/lv/bag/wfs/v2_0';
const shapeOf = (g: { type: string; coordinates: any }): MultiPolygon => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates);

/** The pieces of one outline are judged as one building. */
const shapes = new Map<string, MultiPolygon>();
for (const f of (fs.readdirSync(TILES, { recursive: true }) as string[]).filter(n => n.endsWith('.geojson.gz')).sort()) {
  for (const x of JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(TILES, f))).toString()).features) {
    const id = osmShapeId(x.properties.id);
    if (id) shapes.set(id, [...(shapes.get(id) ?? []), ...shapeOf(x.geometry)]);
  }
}
const todo = [...shapes].filter(([, s]) => multiPolygonAreaM2(s) >= PUBLIC_MIN_M2), rows: Record<string, RegisterRow> = {}, asked = todo.length;
await Promise.all(Array.from({ length: 12 }, async () => {
  for (let x = todo.pop(); x; x = todo.pop()) {
    const [id, shape] = x, pts = shape.flat(2) as unknown as [number, number][], lng = pts.map(p => p[0]), lat = pts.map(p => p[1]);
    const box = [Math.min(...lat), Math.min(...lng), Math.max(...lat), Math.max(...lng)];
    const q = new URLSearchParams({ service: 'WFS', version: '2.0.0', request: 'GetFeature', typeNames: 'bag:pand', outputFormat: 'application/json', srsName: 'EPSG:4326', bbox: `${box.join(',')},urn:ogc:def:crs:EPSG::4326` });
    const res = await fetchRetry(`${WFS}?${q}`, r => (r.headers.get('content-type') ?? '').includes('json'));
    const m2 = multiPolygonAreaM2(shape), under = ((await res.json()) as { features: Array<{ properties: Record<string, unknown>; geometry: { type: string; coordinates: any } }> }).features;
    const row = registerUnder(under.map(f => ({
      pand: String(f.properties.identificatie), year: Number(f.properties.bouwjaar), units: Number(f.properties.aantal_verblijfsobjecten) || 0,
      uses: String(f.properties.gebruiksdoel ?? '').split(',').map(s => s.trim()).filter(Boolean),
      share: multiPolygonAreaM2(polygonClipping.intersection(shape, shapeOf(f.geometry))) / m2,
    })));
    if (row) rows[id] = row;
  }
}));
const sorted = Object.fromEntries(Object.entries(rows).sort(([a], [b]) => (a < b ? -1 : 1)));
fs.writeFileSync(OUT, `{"source":"${WFS} bag:pand by place","shapes":{\n${Object.entries(sorted).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n')}\n}}\n`);
console.log(`${asked} outlines asked, ${Object.keys(rows).length} stand on a registered building; wrote ${path.relative(ROOT, OUT)}`);
