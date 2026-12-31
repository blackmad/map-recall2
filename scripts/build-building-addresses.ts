/**
 * The address of every building the tiles draw (`src/canalRecall/buildingAddresses.ts`), from the BAG register (PDOK, CC0).
 *
 * Usage: npm run build:building-addresses [-- --publish]
 * Reads the register over the area of the fact tiles (about 3 minutes; pages are kept in `.cache/bag-addresses/`) and
 * writes `staging/building-addresses/`; `--publish` replaces `building-addresses/`.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { ADDRESS_ZOOM, mainAddress, type BuildingAddressTile, type RegisteredAddress } from '../src/canalRecall/buildingAddresses.ts';
import { BUILDING_FACT_ZOOM, factTileOf } from '../src/canalRecall/buildingFacts.ts';

const directory = path.resolve('public/data/extracts/amsterdam'), cache = path.resolve('.cache/bag-addresses');
const PAGE = 1000, WORKERS = 10, EDGE_M = 100;
mkdirSync(cache, { recursive: true });

/** pand, street, number, letter, lng, lat */
type Row = [string, string, number, string, number, number];
const tilesIn = (root: string) => readdirSync(root).filter(x => /^\d+$/.test(x))
  .flatMap(x => readdirSync(path.join(root, x)).map(file => [Number(x), Number(file.split('.')[0])] as const));
const lngOf = (x: number) => x / 2 ** BUILDING_FACT_ZOOM * 360 - 180;
const latOf = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / 2 ** BUILDING_FACT_ZOOM))) * 180 / Math.PI;

async function page(url: string): Promise<any> {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
      if (response.ok) return await response.json();
      throw new Error(`HTTP ${response.status}`);
    } catch (error) {
      if (attempt === 4) throw error;
      await new Promise(resolve => setTimeout(resolve, 1000 * 2 ** attempt));
    }
  }
}

async function registerRows(x: number, y: number): Promise<Row[]> {
  const file = path.join(cache, `${x}-${y}.json`);
  if (existsSync(file)) return JSON.parse(readFileSync(file, 'utf8'));
  const rows: Row[] = [];
  for (let start = 0; ; start += PAGE) {
    const { features } = await page('https://service.pdok.nl/lv/bag/wfs/v2_0?service=WFS&version=2.0.0&request=GetFeature&typeName=bag:verblijfsobject'
      + '&outputFormat=application/json&srsName=EPSG:4326&propertyName=pandidentificatie,openbare_ruimte,huisnummer,huisletter,geom'
      + `&count=${PAGE}&startIndex=${start}&bbox=${latOf(y + 1)},${lngOf(x)},${latOf(y)},${lngOf(x + 1)},urn:ogc:def:crs:EPSG::4326`);
    for (const { properties: p, geometry } of features) {
      rows.push([p.pandidentificatie, p.openbare_ruimte, Number(p.huisnummer), p.huisletter || '', geometry.coordinates[0], geometry.coordinates[1]]);
    }
    // The service cuts a page to the exact box after counting it, so a page short of 1,000 is not the last; an empty one is.
    if (!features.length) break;
  }
  writeFileSync(file, JSON.stringify(rows));
  return rows;
}

// Only buildings the game draws, wherever their tile is.
const drawn = new Set<string>();
const drawnRoot = path.join(directory, 'building-tiles', '14');
for (const [x, y] of tilesIn(drawnRoot)) {
  const text = gunzipSync(readFileSync(path.join(drawnRoot, String(x), `${y}.geojson.gz`))).toString('utf8');
  for (const match of text.matchAll(/NL\.IMBAG\.Pand\.(\d{16})/g)) drawn.add(match[1]);
}

const wanted = [...tilesIn(drawnRoot)], byPand = new Map<string, { doors: RegisteredAddress[]; tiles: Set<string> }>();
let next = 0, read = 0;
await Promise.all(Array.from({ length: WORKERS }, async () => {
  while (next < wanted.length) {
    const [x, y] = wanted[next++];
    for (const [pand, street, number, letter, lng, lat] of await registerRows(x, y)) {
      read++;
      // A door in two buildings names both, comma separated.
      for (const id of String(pand).split(/\s*,\s*/)) {
        if (!drawn.has(id)) continue;
        const entry = byPand.get(id) ?? byPand.set(id, { doors: [], tiles: new Set() }).get(id)!;
        entry.doors.push({ street, number, letter });
        // A click a few metres over a tile's edge looks in the next tile.
        const dLat = EDGE_M / 111_320, dLng = dLat / Math.cos(lat * Math.PI / 180);
        for (const [i, j] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
          const tile = factTileOf(lng + i * dLng, lat + j * dLat, ADDRESS_ZOOM);
          entry.tiles.add(`${tile.x}/${tile.y}`);
        }
      }
    }
  }
}));

const tiles = new Map<string, BuildingAddressTile>();
for (const [pand, { doors, tiles: at }] of [...byPand].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
  const address = mainAddress(doors);
  if (address) for (const key of at) {
    const tile = tiles.get(key) ?? tiles.set(key, { version: 1, streets: {} }).get(key)!;
    (tile.streets[address.street] ??= {})[pand] = address.numbers;
  }
}
const staging = path.join(directory, 'staging/building-addresses');
rmSync(staging, { recursive: true, force: true });
const sizes: number[] = [];
for (const [key, tile] of tiles) {
  const file = path.join(staging, String(ADDRESS_ZOOM), `${key}.json.gz`), zipped = gzipSync(JSON.stringify(tile), { level: 9 });
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, zipped);
  sizes.push(zipped.length);
}
console.log(`${read} addresses read; ${byPand.size} of ${drawn.size} drawn buildings have one; ${tiles.size} tiles, `
  + `${(sizes.reduce((a, b) => a + b, 0) / 1e6).toFixed(1)} MB, largest ${(Math.max(...sizes) / 1e3).toFixed(0)} kB`);

if (process.argv.includes('--publish')) {
  const published = path.join(directory, 'building-addresses');
  rmSync(published, { recursive: true, force: true });
  renameSync(staging, published);
  console.log('published → building-addresses/');
}
