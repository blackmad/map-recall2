// Streets of the game that run through a solid building, and whether the city's camera car drove through there
// (src/canalRecall/seenPassages.ts). Proven ones go to scripts/data/passages/passage-seen.json, which
// cut-building-passages.ts opens.
//
//   NODE_USE_ENV_PROXY=1 node --import tsx scripts/find-street-passages.ts --fetch   # ask the panorama service (1 minute)
//   npm run check:street-passages                                                    # proven ones still closed must be 0
//
// Panoramas: Gemeente Amsterdam, CC BY 4.0 (only where and when each was taken is used).
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { depthInsideM, INSIDE_M, passable, seenThrough, type CameraShot, type LngLat } from '../src/canalRecall/seenPassages.ts';
import { fullPandId } from '../src/canalRecall/bagTiles.ts';
import { fetchRetry } from './lib/ahnFootprint.ts';

const ROOT = path.resolve(import.meta.dirname, '..'), EXTRACT = path.join(ROOT, 'public/data/extracts/amsterdam'), SEEN = path.join(ROOT, 'scripts/data/passages/passage-seen.json');
/** Shorter than this inside is a street that clips a corner. */
const MIN_RUN_M = 4, CELL = 0.0005, STEP_M = 1.5;
type Feature = { properties: Record<string, unknown>; geometry: { type: string; coordinates: any } };
interface Seen { street: string; highway: string; insideM: number; years: number[]; at: [number, number]; line: [number, number][] }
interface Hit { id: string; street: string; highway: string; insideM: number; at: LngLat; line: LngLat[]; polygons: LngLat[][][]; built: number | null }

const gz = (f: string): any => JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString());
function closedStreets(): Hit[] {
  const covers = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/canal-drive/models/covers.json'), 'utf8')) as { models: Record<string, { p: string[]; o?: string[] }> };
  const hidden = new Set(Object.values(covers.models).flatMap(m => [...m.p.map(fullPandId), ...(m.o ?? [])]));
  const cells = new Map<string, Array<{ f: Feature; polygons: LngLat[][][]; built: number | null }>>(), dir = path.join(EXTRACT, 'building-tiles/14');
  for (const rel of (fs.readdirSync(dir, { recursive: true }) as string[]).filter(f => f.endsWith('.geojson.gz'))) {
    const factsFile = path.join(EXTRACT, 'building-facts/14', rel.replace('.geojson.gz', '.json.gz'));
    const facts = fs.existsSync(factsFile) ? gz(factsFile).buildings as Record<string, [number | null]> : {};
    for (const f of gz(path.join(dir, rel)).features as Feature[]) {
      const id = String(f.properties.id);
      if (Number(f.properties.minHeight ?? 0) > 0.5 || id.startsWith('passage:') || id.startsWith('part:') || hidden.has(id)) continue;
      const polygons: LngLat[][][] = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates, pts = polygons.flatMap(p => p[0]);
      const entry = { f, polygons, built: facts[id.replace(/^NL\.IMBAG\.Pand\./, 'P')]?.[0] ?? null };
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      for (let x = Math.floor(Math.min(...xs) / CELL); x <= Math.floor(Math.max(...xs) / CELL); x++) for (let y = Math.floor(Math.min(...ys) / CELL); y <= Math.floor(Math.max(...ys) / CELL); y++) { const k = `${x},${y}`; (cells.get(k) ?? cells.set(k, []).get(k)!).push(entry); }
    }
  }
  const streets = JSON.parse(fs.readFileSync(path.join(EXTRACT, 'streets-routing.json'), 'utf8')) as Array<{ name?: string; highway?: string; path?: [number, number][]; paths?: [number, number][][] }>;
  const hits: Hit[] = [];
  for (const s of streets) if (passable(s.highway ?? '')) for (const raw of s.paths ?? [s.path ?? []]) {
    const line = raw.map(([lat, lng]): LngLat => [lng, lat]), inside = new Map<Feature, Hit>();
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]], len = Math.hypot((b[0] - a[0]) * 67_960, (b[1] - a[1]) * 111_320), n = Math.max(1, Math.round(len / STEP_M));
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n, p: LngLat = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        for (const c of cells.get(`${Math.floor(p[0] / CELL)},${Math.floor(p[1] / CELL)}`) ?? []) {
          if (depthInsideM(p, c.polygons) < INSIDE_M) continue;
          const h = inside.get(c.f) ?? { id: String(c.f.properties.id), street: s.name ?? '', highway: s.highway ?? '', insideM: 0, at: p, line, polygons: c.polygons, built: c.built };
          h.insideM += len / n;
          inside.set(c.f, h);
        }
      }
    }
    for (const h of inside.values()) if (h.insideM >= MIN_RUN_M) hits.push(h);
  }
  return hits;
}
async function shotsNear([lng, lat]: LngLat, radius: number): Promise<CameraShot[]> {
  const res = await fetchRetry(`https://api.data.amsterdam.nl/panorama/panoramas/?near=${lng.toFixed(6)},${lat.toFixed(6)}&radius=${radius}&srid=4326&page_size=200`, r => (r.headers.get('content-type') ?? '').includes('json'));
  const json = await res.json() as { _embedded: { panoramas: Array<{ timestamp: string; geometry: { coordinates: number[] } }> } };
  return json._embedded.panoramas.map(p => ({ at: [p.geometry.coordinates[0], p.geometry.coordinates[1]], year: Number(p.timestamp.slice(0, 4)) }));
}

const hits = closedStreets(), buildings = new Set(hits.map(h => h.id));
const seen: Record<string, Seen[]> = fs.existsSync(SEEN) ? JSON.parse(fs.readFileSync(SEEN, 'utf8')) : {};
if (process.argv.includes('--fetch')) {
  const todo = [...hits];
  let proven = 0;
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (let h = todo.pop(); h; h = todo.pop()) {
      const years = seenThrough(h.line, h.polygons, h.built, await shotsNear(h.at, 30));
      if (!years.length) continue;
      proven++;
      const line = h.line.map(([x, y]): [number, number] => [x, y]), key = JSON.stringify(line);
      seen[h.id] = [...(seen[h.id] ?? []).filter(s => JSON.stringify(s.line) !== key), { street: h.street, highway: h.highway, insideM: Math.round(h.insideM), years: years.slice(0, 3), at: [Number(h.at[0].toFixed(6)), Number(h.at[1].toFixed(6))], line }];
    }
  }));
  const rows = Object.entries(seen).sort(([a], [b]) => a.localeCompare(b));
  fs.writeFileSync(SEEN, `{\n${rows.map(([id, s]) => ` ${JSON.stringify(id)}: ${JSON.stringify(s.sort((a, b) => JSON.stringify(a.line).localeCompare(JSON.stringify(b.line))))}`).join(',\n')}\n}\n`);
  console.log(`${hits.length} streets run through ${buildings.size} solid buildings; the camera car drove ${proven} of them, through ${rows.length} buildings`);
} else {
  const open = [...buildings].filter(id => seen[id]);
  console.log(`${hits.length} streets run through ${buildings.size} solid buildings; ${open.length} of them the camera car drove through`);
  for (const id of open) console.log(`FAIL ${id} ${seen[id][0].street || seen[id][0].highway} at ${[...seen[id][0].at].reverse().join(',')}: run cut-building-passages.ts --write`);
  if (open.length) process.exitCode = 1;
}
