// The iron covers in the roads and pavements, from the registers, as the game's extract road-covers-v1 (lane street-realism,
// 2026-12-23):
//
//   curl -s 'https://api.data.amsterdam.nl/v1/leidingeninfrastructuur/waternet_rioolknopen?_format=csv' -o sewer.csv
//   curl -s 'https://api.data.amsterdam.nl/v1/bgt/putten?_format=csv' -o putten.csv
//   npx tsx scripts/street-life/build-road-covers.ts sewer.csv putten.csv [--out dir] [--list]
//
// Manholes are the sewer company's, hydrants the large-scale base map's. On panoramas a manhole's cover lies 0.1 to 0.5 m from
// its recorded place. It is laid square to the nearest edge of the road it is in.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { rdToLngLat } from '../../src/canalRecall/rdCoordinates.ts';
import { encodeCovers, type CoverId } from '../../src/canalRecall/roadCovers/extract.ts';
import { toLocal } from '../../src/canalRecall/terraces/extract.ts';
import { surfaceAt, toRoad, type P2 } from './riddenGround.ts';

const o = process.argv.indexOf('--out'), OUT = o > 0 ? process.argv[o + 1] : 'artifacts/street-life/staging/road-covers-v1';
const PLANE: Record<string, string> = { carriage: 'road', parking: 'road', cycle: 'path', foot: 'pavement', pedestrian: 'pavement', driveway: 'pavement', square: 'pavement' };
const HALF = { manhole: 0.5, hydrant: 0.25 }, APART_M = 0.8, BLIND = /Blinde|Stapel|Stankscherm|Vacuum/;
const count = { manholes: 0, hydrants: 0, offRoad: 0, atEdge: 0, twice: 0, kept: 0 }, byKind: Record<string, number> = {}, kept: { model: CoverId; x: number; y: number; faces: number }[] = [], near = new Map<string, P2[]>(), list: unknown[] = [];
function put(kind: 'manhole' | 'hydrant', rdx: number, rdy: number): void {
  const [lng, lat] = rdToLngLat(rdx, rdy), p = toLocal(lng, lat) as unknown as P2, s = surfaceAt(p[0], p[1]), plane = s && PLANE[s.c]; if (!s || !plane) { count.offRoad++; return; }
  // Wholly inside its road, moved off the edge by at most its own half.
  const edge = toRoad(p, [s.rings], 40); let at: P2 = p;
  if (edge && edge.d < HALF[kind]) { const m = HALF[kind] - edge.d; at = [p[0] - Math.cos(edge.angle) * m, p[1] - Math.sin(edge.angle) * m]; const again = toRoad(at, [s.rings], 40); if (!again || again.d < HALF[kind] * 0.8) { count.atEdge++; return; } }
  const ku = Math.floor(at[0]), kv = Math.floor(at[1]); for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) if (near.get(`${ku + u},${kv + v}`)?.some(q => Math.hypot(q[0] - at[0], q[1] - at[1]) < APART_M)) { count.twice++; return; }
  (near.get(`${ku},${kv}`) ?? near.set(`${ku},${kv}`, []).get(`${ku},${kv}`)!).push(at);
  const model = `${kind}-${plane}` as CoverId; count.kept++; byKind[model] = (byKind[model] ?? 0) + 1; kept.push({ model, x: at[0], y: at[1], faces: edge?.angle ?? 0 }); if (process.argv.includes('--list')) list.push([lng, lat, model]);
}
const rows = (f: string) => { const [head, ...rest] = readFileSync(f, 'utf8').trim().split(/\r?\n/), cells = (l: string) => [...l.matchAll(/("(?:[^"]|"")*"|[^,]*)(,|$)/g)].map(m => m[1].replace(/^"|"$/g, '')), names = cells(head); return rest.map(l => { const c = cells(l); return (k: string) => c[names.indexOf(k)] ?? ''; }); };
const at = (g: string) => { const m = g.match(/([\d.]+) ([\d.]+)/); return m ? [+m[1], +m[2]] as const : null; };
for (const r of rows(process.argv[2])) { if (r('soort') !== 'Rioolput' || !r('status').startsWith('In bedrijf') || BLIND.test(r('typeKnoop'))) continue; const p = at(r('geometrie')); if (p) { count.manholes++; put('manhole', ...p); } }
for (const r of rows(process.argv[3])) { if (!r('plusType').startsWith('brandkraan') || r('eindRegistratie') || r('objectEindtijd')) continue; const p = at(r('geometriePunt') || r('geometrie')); if (p) { count.hydrants++; put('hydrant', ...p); } }
if (existsSync(OUT)) rmSync(OUT, { recursive: true });
mkdirSync(OUT, { recursive: true });
const tiles = encodeCovers(kept); let bytes = 0;
for (const [k, t] of tiles) { const s = JSON.stringify(t); bytes += s.length; writeFileSync(`${OUT}/${k}.json`, s); }
writeFileSync(`${OUT}/index.json`, `${JSON.stringify({ version: 1, tiles: [...tiles.keys()].sort(), attribution: 'Rioolputten: Waternet; brandkranen: BGT (CC0)' })}\n`);
if (list.length) writeFileSync('artifacts/street-life/covers-list.json', JSON.stringify(list));
console.log(count, byKind, { tiles: tiles.size, KB: Math.round(bytes / 1024) });
