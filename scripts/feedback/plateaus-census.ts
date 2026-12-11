// Zone plateaus city-wide (lane feedback-late-20261211, ownGround/zonePlateaus.ts): every roads-v1 cell's index with its
// neighbours, the plateau rule as buildCell runs it (tram tracks from the OSM ways with embedded_rails=tram), and how
// many plateaus, m², synthesized kerb metres, and plateaus within TRAM_NEAR_M of a track (the ones to ride first).
//   npx tsx scripts/feedback/plateaus-census.ts [--json out.json] [--spots 20]
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { fromLocal, GroundStore } from '../../src/canalRecall/ownGround/groundStore.ts';
import { RoadIndex } from '../../src/canalRecall/ownGround/roadSurfaces.ts';
import { prepareWays } from '../../src/canalRecall/ownGround/streets.ts';
import { ringArea } from '../../src/canalRecall/ownGround/zonePlateaus.ts';

const ROOT = 'public/data/extracts/amsterdam';
const TRAM_NEAR_M = 15;
const opt = (k: string) => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] : undefined; };
const bytes = async (p: string) => { const b = readFileSync(join(ROOT, p)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const store = new GroundStore(bytes, { roads: true });
await store.init();
const keys = readdirSync(join(ROOT, 'roads-v1/cells-v3')).map(f => f.replace('.json.gz', '')).filter(k => store.covers(k));
type Spot = { lngLat: [number, number]; m2: number; cls: string; tramNear: boolean };
const spots: Spot[] = [];
let kerbM = 0, kerbRuns = 0, tramKept = 0, done = 0;
for (const key of keys) {
  const input = await store.cellInput(key, 0);
  if (!input.roads?.surfaces.length) continue;
  const idx = new RoadIndex([input.roads, ...(input.roadsAround ?? [])]);
  const before = input.roads.surfaces.map((_, k) => idx.drawClass(k));
  const trams: [number, number][][] = [];
  for (const ex of [input.osm, ...input.osmAround]) if (ex) for (const w of prepareWays(ex.ways.filter(w => (w.tags.embedded_rails ?? '').split(';').includes('tram')), input.project)) trams.push(w.points as [number, number][]);
  // With and without the tram check: the polygons a track keeps at road level.
  const free = new RoadIndex([input.roads, ...(input.roadsAround ?? [])]);
  free.zonePlateaus();
  idx.zonePlateaus(trams);
  const near = (x: number, y: number) => trams.some(t => t.some((p, i) => {
    if (!i) return false;
    const a = t[i - 1], dx = p[0] - a[0], dy = p[1] - a[1], L = dx * dx + dy * dy || 1, s = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L));
    return Math.hypot(x - a[0] - s * dx, y - a[1] - s * dy) < TRAM_NEAR_M;
  }));
  for (let k = 0; k < idx.own; k++) {
    if (free.plateauLayerOf(k) && !idx.plateauLayerOf(k)) tramKept++;
    if (!idx.plateauLayerOf(k)) continue;
    const ring = idx.ringsOf(k)[0];
    let cx = 0, cy = 0; for (const p of ring) { cx += p[0]; cy += p[1]; } cx /= ring.length; cy /= ring.length;
    const ll = fromLocal(cx, cy);
    spots.push({ lngLat: [+ll[0].toFixed(6), +ll[1].toFixed(6)], m2: Math.round(ringArea(ring)), cls: before[k], tramNear: near(cx, cy) });
  }
  for (const r of idx.plateauKerbRuns()) { kerbRuns++; for (let i = 1; i < r.length; i++) kerbM += Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]); }
  if (++done % 40 === 0) console.error(`${done}/${keys.length} cells`);
}
const byClass: Record<string, number> = {};
for (const s of spots) byClass[s.cls] = (byClass[s.cls] ?? 0) + 1;
const out = {
  plateaus: spots.length, areaM2: spots.reduce((a, s) => a + s.m2, 0), byClass, keptByTram: tramKept,
  tramNear: spots.filter(s => s.tramNear).length, synthKerbRuns: kerbRuns, synthKerbM: Math.round(kerbM),
  largest: [...spots].sort((a, b) => b.m2 - a.m2).slice(0, Number(opt('spots') ?? 20)),
  largestTramNear: spots.filter(s => s.tramNear).sort((a, b) => b.m2 - a.m2).slice(0, Number(opt('spots') ?? 20)),
};
const json = opt('json');
if (json) writeFileSync(json, JSON.stringify(out, null, 1));
console.log(JSON.stringify({ ...out, largest: out.largest.slice(0, 5), largestTramNear: out.largestTramNear.slice(0, 5) }, null, 1));
