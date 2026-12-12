// Stage the OSM public-transport platforms for the stopIslands trial (lane street-leftovers-20261211 round 3).
//
// stopIslands raises the small pavement islands beside tram track. Most of them are pedestrian refuges at crossings
// (cb5129dd, Kinkerstraat at Ten Katestraat: no stop there, the Nicolaas Beetsstraat stop is 140 m west); only an
// island an OSM platform lies on is a tram stop and gets the white line along the track. This writes every
// railway=platform / public_transport=platform / highway=platform node, way and area of the Amsterdam extract as a
// small JSON: `{ version: 1, source, features: [{ id, k: 'n'|'l'|'a', tram, g: [[lng, lat], ...] }] }`, coordinates
// at 6 decimals. `tram`: tagged tram=yes or railway=platform (bus-only platforms beside a shared tram lane count as
// stops at runtime too; the flag is for the census).
//
//   npx tsx scripts/own-ground/stage-tram-platforms.ts [--pbf=.cache/osm-source/Amsterdam.osm.pbf]
//
// Writes public/data/extracts/amsterdam/staging/tram-platforms/tram-platforms-v1.json.gz (gitignored staging) and
// prints counts. Publishing (copying it to public/data/extracts/amsterdam/tram-platforms-v1.json.gz) is the
// integrator's.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const candidates = [arg('pbf'), '.cache/osm-source/Amsterdam.osm.pbf', join(process.env.HOME ?? '', 'Code/map-recall2/.cache/osm-source/Amsterdam.osm.pbf')].filter(Boolean) as string[];
const pbf = candidates.find(p => existsSync(p));
if (!pbf) throw new Error(`no Amsterdam.osm.pbf (tried ${candidates.join(', ')})`);
const OUT_DIR = 'public/data/extracts/amsterdam/staging/tram-platforms', OUT = join(OUT_DIR, 'tram-platforms-v1.json.gz');

const tmp = mkdtempSync(join(tmpdir(), 'tram-platforms-'));
try {
  const part = join(tmp, 'plat.osm.pbf'), seq = join(tmp, 'plat.geojsonseq');
  execFileSync('osmium', ['tags-filter', '-O', '-o', part, pbf, 'nwr/railway=platform', 'nwr/public_transport=platform', 'nwr/highway=platform']);
  execFileSync('osmium', ['export', '-O', part, '-f', 'geojsonseq', '-x', 'print_record_separator=false', '-a', 'type,id', '-o', seq]);
  const stamp = execFileSync('osmium', ['fileinfo', '-g', 'header.option.timestamp', pbf]).toString().trim();
  type Feature = { id: string; k: 'n' | 'l' | 'a'; tram: boolean; g: [number, number][] };
  const features: Feature[] = [], counts: Record<string, number> = {};
  const r6 = (q: number[]): [number, number] => [Math.round(q[0] * 1e6) / 1e6, Math.round(q[1] * 1e6) / 1e6];
  for (const line of readFileSync(seq, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    const f = JSON.parse(line) as { id?: string | number; properties: Record<string, string>; geometry: { type: string; coordinates: any } };
    const p = f.properties, g = f.geometry;
    const tram = p.tram === 'yes' || p.railway === 'platform';
    const id = `${(p['@type'] ?? '?')[0]}${p['@id'] ?? features.length}`;
    const push = (k: Feature['k'], pts: number[][]) => { if (pts.length) { features.push({ id, k, tram, g: pts.map(r6) }); counts[`${k}${tram ? ' tram' : ''}`] = (counts[`${k}${tram ? ' tram' : ''}`] ?? 0) + 1; } };
    if (g.type === 'Point') push('n', [g.coordinates]);
    else if (g.type === 'LineString') push('l', g.coordinates);
    else if (g.type === 'Polygon') push('a', g.coordinates[0]);
    else if (g.type === 'MultiPolygon') for (const poly of g.coordinates) push('a', poly[0]);
  }
  features.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  mkdirSync(OUT_DIR, { recursive: true });
  const body = JSON.stringify({ version: 1, source: `OpenStreetMap contributors (ODbL), ${pbf.split('/').pop()} ${stamp}`, features });
  writeFileSync(OUT, gzipSync(body));
  console.log(`tram platforms: ${features.length} features (${Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(', ')}); ${(body.length / 1024).toFixed(0)} KB raw -> ${OUT}`);
} finally { rmSync(tmp, { recursive: true, force: true }); }
