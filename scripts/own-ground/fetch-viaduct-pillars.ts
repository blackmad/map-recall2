// viaduct-pillars-v1: every pillar outline of the city's survey (BGT overbruggingsdelen, type pijler, api.data.amsterdam.nl), for
// the pillars under the road viaducts (src/canalRecall/ownGround/viaductPillars.ts). Staging first, then --publish.
//
//   npx tsx scripts/own-ground/fetch-viaduct-pillars.ts                       # API → artifacts/own-ground/staging/viaduct-pillars-v1/pillars.json.gz
//   npx tsx scripts/own-ground/fetch-viaduct-pillars.ts --from pijler.geojson.gz   # already fetched (GeoJSON, WGS84)
//   npx tsx scripts/own-ground/fetch-viaduct-pillars.ts --publish             # also copy into public/data/extracts/amsterdam/
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { fromLocal, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { PILLAR_SIMPLIFY_M, packOutline, type ViaductPillarsExtract } from '../../src/canalRecall/ownGround/viaductPillars.ts';

type P = [number, number];
const STAGING = 'artifacts/own-ground/staging/viaduct-pillars-v1', PUBLISHED = 'public/data/extracts/amsterdam/viaduct-pillars-v1';
const API = 'https://api.data.amsterdam.nl/v1/bgt/overbruggingsdelen?type=pijler&_format=geojson&_pageSize=1000';

async function fetchAll(): Promise<{ features: any[] }> {
  const features: any[] = [];
  for (let page = 1; ; page++) {
    const res = await fetch(`${API}&page=${page}`, { headers: { 'Accept-Crs': 'EPSG:4326' } });
    if (!res.ok) throw new Error(`page ${page}: HTTP ${res.status}`);
    const got = (await res.json()).features as any[];
    features.push(...got);
    if (got.length < 1000) return { features };
  }
}

/** Douglas-Peucker on a closed ring (open list), from its two points furthest apart. */
export function simplifyRing(ring: readonly P[], tol: number): P[] {
  const far = (a: P) => ring.reduce((k, q, i) => (Math.hypot(q[0] - a[0], q[1] - a[1]) > Math.hypot(ring[k][0] - a[0], ring[k][1] - a[1]) ? i : k), 0);
  const j = far(ring[0]), i = far(ring[j]), turn = [...ring.slice(i), ...ring.slice(0, i)], m = (j - i + ring.length) % ring.length;
  const walk = (l: readonly P[]): P[] => {
    const a = l[0], b = l[l.length - 1], w = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    let k = 0, best = tol;
    for (let n = 1; n < l.length - 1; n++) { const d = Math.abs((b[0] - a[0]) * (l[n][1] - a[1]) - (b[1] - a[1]) * (l[n][0] - a[0])) / w; if (d > best) { best = d; k = n; } }
    return k ? [...walk(l.slice(0, k + 1)), ...walk(l.slice(k)).slice(1)] : [a, b];
  };
  return [...walk(turn.slice(0, m + 1)).slice(0, -1), ...walk([...turn.slice(m), turn[0]]).slice(0, -1)];
}

async function main(): Promise<void> {
  const from = process.argv.indexOf('--from');
  const raw = from >= 0 ? JSON.parse((f => (f.endsWith('.gz') ? gunzipSync(readFileSync(f)) : readFileSync(f)).toString())(process.argv[from + 1])) : await fetchAll();
  const g: number[][] = [];
  let small = 0;
  for (const f of raw.features) {
    const polys: P[][][] = f.geometry?.type === 'MultiPolygon' ? f.geometry.coordinates : f.geometry?.type === 'Polygon' ? [f.geometry.coordinates] : [];
    for (const [outer] of polys) {
      const ring = simplifyRing(outer.slice(0, -1).map(p => toLocal(p[0], p[1]) as P), PILLAR_SIMPLIFY_M);
      if (ring.length < 3) { small++; continue; }
      g.push(packOutline(ring.flatMap(p => [...fromLocal(p[0], p[1])])));
    }
  }
  g.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const out: ViaductPillarsExtract = { version: 1, source: API, licence: 'BGT, Gemeente Amsterdam / Kadaster, CC0 1.0', fetched: new Date().toISOString().slice(0, 10), g };
  mkdirSync(STAGING, { recursive: true });
  const gz = gzipSync(JSON.stringify(out) + '\n', { level: 9 });
  writeFileSync(`${STAGING}/pillars.json.gz`, gz);
  console.log(`${g.length} pillars, ${g.reduce((s, r) => s + r.length / 2, 0)} corners, ${small} too small, ${(gz.length / 1024).toFixed(0)} KB`);
  if (process.argv.includes('--publish')) { mkdirSync(PUBLISHED, { recursive: true }); cpSync(`${STAGING}/pillars.json.gz`, `${PUBLISHED}/pillars.json.gz`); console.log(`published to ${PUBLISHED}`); }
}
if (process.argv[1]?.endsWith('fetch-viaduct-pillars.ts')) await main();
