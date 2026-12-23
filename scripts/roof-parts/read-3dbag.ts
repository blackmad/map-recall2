/**
 * Read the separate roof parts of large buildings out of the cached 3DBAG tiles.
 *
 * The published tiles draw one height per pand. 3DBAG's LoD1.3 solids split a
 * pand's roof wherever it steps by 3 m or more, each face a flat top at its own
 * height, which is what a building with a tall corner or a low wing needs. The
 * cache is 320 MB and lives on the machine that ran `npm run fetch:3dbag`, so
 * this writes the few megabytes `build-roof-parts.ts` reads.
 *
 *   node --max-old-space-size=6000 --import tsx scripts/roof-parts/read-3dbag.ts [--out=artifacts/roof-parts/faces.json.gz] [--min-area=250]
 *
 * Coordinates are centimetres in RD New from the pand's `at`; tops are metres
 * above the ground `readBagBuildings` measures heights from.
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { readBagBuildings, type CityJson } from '../../src/canalRecall/bag3dCityJson.ts';
import { BAG3D_VERSION } from '../../src/canalRecall/bag3dTiles.ts';
import { lod13RoofFaces, polygonAreaM2, type RdPolygon } from '../../src/canalRecall/towerPodium.ts';
import { loadTerrain } from '../lib/terrainField.ts';

const flag = (name: string, fallback: string): string => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const out = flag('out', path.join('artifacts', 'roof-parts', 'faces.json.gz'));
const minArea = Number(flag('min-area', '250'));
const cacheDir = flag('cache', path.join('.cache', '3dbag', BAG3D_VERSION, 'tiles'));
const terrainAt = loadTerrain(path.join('public', 'data', 'extracts', 'amsterdam', 'ground-height-v1'));
if (!terrainAt) throw new Error('ground-height-v1 extract missing');

type Entry = { at: [number, number]; y: number | null; area: number; h70: number | null; max: number | null; faces: [number, number[][]][] };
const pands: Record<string, Entry> = {};
const files = readdirSync(cacheDir).filter(n => n.endsWith('.city.json.gz')).sort();
for (const name of files) {
  const city = JSON.parse(gunzipSync(readFileSync(path.join(cacheDir, name))).toString('utf8')) as CityJson;
  const { scale, translate } = city.transform;
  const rd3 = (i: number): [number, number, number] | undefined => {
    const v = city.vertices[i];
    return v && [v[0] * scale[0] + translate[0], v[1] * scale[1] + translate[1], v[2] * scale[2] + translate[2]];
  };
  for (const b of readBagBuildings(city, terrainAt)) {
    if (b.groundNapM === null || pands[b.bagId]) continue;
    const object = city.CityObjects[b.bagId];
    const lod0 = object.geometry?.find(g => g.lod === '0' && g.type === 'MultiSurface');
    if (!lod0) continue;
    const footprint = (lod0.boundaries as number[][][]).map(s => s.map(ring => ring.map(i => rd3(i)!.slice(0, 2)))) as RdPolygon[];
    const area = footprint.reduce((sum, p) => sum + polygonAreaM2(p), 0);
    if (area < minArea) continue;
    const faces = lod13RoofFaces(city.CityObjects, object, rd3, b.groundNapM);
    if (faces.length < 2) continue;
    const [ax, ay] = faces[0].polygon[0][0].map(Math.round) as [number, number];
    const max = object.attributes?.b3_h_dak_max, h70 = object.attributes?.b3_h_dak_70p;
    const above = (v: unknown) => typeof v === 'number' ? Math.round((v - b.groundNapM!) * 100) / 100 : null;
    pands[b.bagId] = {
      at: [ax, ay], y: b.constructionYear, area: Math.round(area), h70: above(h70), max: above(max),
      faces: faces.map(f => [Math.round(f.topM * 100) / 100, f.polygon.map(ring => ring.flatMap(([x, y]) => [Math.round((x - ax) * 100), Math.round((y - ay) * 100)]))]),
    };
  }
}
mkdirSync(path.dirname(out), { recursive: true });
const bytes = gzipSync(JSON.stringify({ source: `3DBAG ${BAG3D_VERSION} LoD1.3`, minAreaM2: minArea, pands }), { level: 9 });
writeFileSync(out, bytes);
console.log(`${files.length} tiles, ${Object.keys(pands).length} pands over ${minArea} m2 with two or more roof faces, ${(bytes.byteLength / 1e6).toFixed(1)} MB -> ${out}`);
