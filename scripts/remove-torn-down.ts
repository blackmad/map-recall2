// Take buildings that no longer stand out of building-tiles and bag-tiles (src/canalRecall/tornDown.ts). What the register
// said is kept in scripts/data/torn-down.json, so a tile rebuild can be repaired offline.
//
//   NODE_USE_ENV_PROXY=1 node --import tsx scripts/remove-torn-down.ts --fetch   # ask the register (about 2 minutes)
//   node --import tsx scripts/remove-torn-down.ts --write                        # take the listed ones out of the tiles
//   npm run check:torn-down                                                      # fails while a listed one is still drawn
//
// After --write: a world compile.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import polygonClipping, { type MultiPolygon } from 'polygon-clipping';
import { fetchRetry } from './lib/ahnFootprint.ts';
import { multiPolygonAreaM2 } from '../src/canalRecall/buildingPassages.ts';
import { fateOf, registerIdOf, type Fate, type Successor } from '../src/canalRecall/tornDown.ts';

const ROOT = path.resolve(import.meta.dirname, '..'), EXTRACT = path.join(ROOT, 'public/data/extracts/amsterdam');
const LIST = path.join(ROOT, 'scripts/data/torn-down.json'), DIRS = ['building-tiles', 'bag-tiles'] as const;
const has = (k: string) => process.argv.includes(`--${k}`);
/** `seen`: the register still lists it, but the aerial photo shows bare land (greenhouses, mostly). */
interface Row { fate: Fate; m2: number; at: [number, number]; seen?: string }
interface List { asOf: string; source: string; buildings: Record<string, Row> }
type Feature = { properties: { id?: unknown }; geometry: { type: string; coordinates: any } };
const tileFiles = (dir: string) => (fs.readdirSync(path.join(EXTRACT, dir, '14'), { recursive: true }) as string[]).filter(f => f.endsWith('.geojson.gz')).map(f => path.join(EXTRACT, dir, '14', f)).sort();
const readTile = (f: string) => JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString()) as { features: Feature[] };
const shapeOf = (g: Feature['geometry']): MultiPolygon => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates);

/** The register's box (Dutch grid metres): our tiles reach past it, and nothing outside it is judged. */
const BOX = { x0: 108000, y0: 474000, x1: 136000, y1: 496000 }, STEP = 2000, PAGE = 1000;
const WFS = 'https://service.pdok.nl/lv/bag/wfs/v2_0';
/** Dutch grid position of a point, good to a few metres over the city. */
function dutchGrid(lng: number, lat: number): [number, number] {
  const f = 0.36 * (lat - 52.1551744), l = 0.36 * (lng - 5.38720621);
  return [155000 + 190094.945 * l - 11832.228 * f * l - 114.221 * f * f * l - 32.391 * l ** 3, 463000 + 309056.544 * f + 3638.893 * l * l + 73.077 * f * f - 157.984 * f * l * l];
}
async function ask(params: Record<string, string>): Promise<Array<{ properties: Record<string, unknown>; geometry: Feature['geometry'] }>> {
  const q = new URLSearchParams({ service: 'WFS', version: '2.0.0', request: 'GetFeature', typeNames: 'bag:pand', outputFormat: 'application/json', ...params });
  const res = await fetchRetry(`${WFS}?${q}`, r => (r.headers.get('content-type') ?? '').includes('json'));
  return ((await res.json()) as { features: Array<{ properties: Record<string, unknown>; geometry: Feature['geometry'] }> }).features;
}
async function inLanes<T>(items: T[], lanes: number, run: (item: T) => Promise<void>): Promise<void> {
  await Promise.all(Array.from({ length: lanes }, async () => { for (let x = items.pop(); x !== undefined; x = items.pop()) await run(x); }));
}
/** Every building the register lists in the box. */
async function registered(): Promise<Set<string>> {
  const out = new Set<string>(), boxes: [number, number][] = [];
  for (let x = BOX.x0; x < BOX.x1; x += STEP) for (let y = BOX.y0; y < BOX.y1; y += STEP) boxes.push([x, y]);
  await inLanes(boxes, 6, async ([x, y]) => {
    const filter = `<fes:Filter xmlns:fes="http://www.opengis.net/fes/2.0" xmlns:gml="http://www.opengis.net/gml/3.2"><fes:BBOX><fes:ValueReference>geom</fes:ValueReference><gml:Envelope srsName="urn:ogc:def:crs:EPSG::28992"><gml:lowerCorner>${x} ${y}</gml:lowerCorner><gml:upperCorner>${x + STEP} ${y + STEP}</gml:upperCorner></gml:Envelope></fes:BBOX></fes:Filter>`;
    // Sorted, or the pages overlap and rows are lost.
    for (let start = 0; ; start += PAGE) {
      const rows = await ask({ count: String(PAGE), startIndex: String(start), sortBy: 'identificatie', propertyName: 'identificatie', filter });
      for (const r of rows) out.add(String(r.properties.identificatie));
      if (rows.length < PAGE) break;
    }
  });
  return out;
}

async function fetchList(): Promise<void> {
  const drawn = new Set<string>(), shapes = new Map<string, MultiPolygon>(), known = await registered();
  if (known.size < 300_000) throw new Error(`the register answered with ${known.size} buildings; over 300,000 expected, so nothing is judged`);
  for (const f of tileFiles('building-tiles')) for (const x of readTile(f).features) {
    const id = registerIdOf(x.properties.id);
    if (!id) continue;
    drawn.add(id);
    if (!known.has(id)) shapes.set(id, [...(shapes.get(id) ?? []), ...shapeOf(x.geometry)]);
  }
  const inside = [...shapes].filter(([, s]) => { const [x, y] = dutchGrid(...(s[0][0][0] as [number, number])); return x > BOX.x0 + 300 && x < BOX.x1 - 300 && y > BOX.y0 + 300 && y < BOX.y1 - 300; });
  const buildings: Record<string, Row> = {};
  await inLanes(inside, 8, async ([id, shape]) => {
    const pts = shape.flat(2) as unknown as [number, number][], lng = pts.map(p => p[0]), lat = pts.map(p => p[1]), m2 = multiPolygonAreaM2(shape);
    const there = await ask({ srsName: 'EPSG:4326', bbox: `${Math.min(...lat)},${Math.min(...lng)},${Math.max(...lat)},${Math.max(...lng)},urn:ogc:def:crs:EPSG::4326` });
    const on = there.map((r): Successor => {
      const other = String(r.properties.identificatie);
      return { id: other, status: String(r.properties.status), share: multiPolygonAreaM2(polygonClipping.intersection(shape, shapeOf(r.geometry))) / m2, drawn: drawn.has(other) };
    });
    buildings[id] = { fate: fateOf(on), m2: Math.round(m2), at: [Number(pts[0][0].toFixed(5)), Number(pts[0][1].toFixed(5))] };
  });
  // A rebuilt list keeps what an earlier one took out: those are no longer in the tiles to be found again.
  const old = fs.existsSync(LIST) ? (JSON.parse(fs.readFileSync(LIST, 'utf8')) as List).buildings : {};
  for (const [id, row] of Object.entries(old)) if (!buildings[id] && row.fate !== 'held' && (row.seen || !known.has(id))) buildings[id] = row;
  const rows = Object.entries(buildings).sort(([a], [b]) => a.localeCompare(b));
  fs.writeFileSync(LIST, `{"asOf":"${new Date().toISOString().slice(0, 10)}","source":"BAG, ${WFS} (public domain)","buildings":{\n${rows.map(([id, r]) => `${JSON.stringify(id)}:${JSON.stringify(r)}`).join(',\n')}\n}}\n`);
  const count = (f: Fate) => rows.filter(([, r]) => r.fate === f).length;
  console.log(`${rows.length} buildings are gone from the register: ${count('empty')} left nothing, ${count('drawn-twice')} drawn with their successor, ${count('building-site')} are building sites, ${count('held')} held (new one in use, not drawn)`);
}

if (has('fetch')) await fetchList();
else {
  const list = JSON.parse(fs.readFileSync(LIST, 'utf8')) as List;
  const goes = (f: Feature) => { const id = registerIdOf(f.properties.id), row = id ? list.buildings[id] : undefined; return !!row && row.fate !== 'held'; };
  let left = 0;
  for (const dir of DIRS) {
    let gone = 0;
    for (const f of tileFiles(dir)) {
      const fc = readTile(f), keep = fc.features.filter(x => !goes(x));
      if (keep.length === fc.features.length) continue;
      gone += fc.features.length - keep.length;
      if (has('write')) fs.writeFileSync(f, zlib.gzipSync(`${JSON.stringify({ ...fc, features: keep })}\n`));
    }
    if (gone && has('write')) {
      const index = path.join(EXTRACT, dir, 'index-z14.json');
      fs.writeFileSync(index, fs.readFileSync(index, 'utf8').replace(/"features": (\d+),/, (_, n) => `"features": ${Number(n) - gone},`));
    }
    console.log(`${dir}: ${gone} drawn features of torn-down buildings${has('write') ? ' taken out' : ''}`);
    left += gone;
  }
  if (left && !has('write')) { console.log('FAIL run node --import tsx scripts/remove-torn-down.ts --write, then compile the world'); process.exitCode = 1; }
}
