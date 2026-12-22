// Which brick lies where, per road surface of the game (lane street-realism, 2026-12-22):
//
//   npx tsx scripts/street-life/build-paving.ts --box 119600,487150,120100,487650 [--out dir]
//
// `--box` is RD metres. Each roads-v1 (cells-v3) surface takes the register polygon most of its sample points lie in, and
// its tone from the sunlit points on the orthophoto (src/canalRecall/paving/looks.ts). Stages to
// artifacts/street-life/staging/paving-v1; publishing is a copy after review.
// Sources: Gemeente Amsterdam Objecten openbare ruimte, verhardingen; PDOK Actueel_orthoHR (CC BY 4.0, Beeldmateriaal.nl).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import sharp from 'sharp';
import { decodeRoadCell } from '../../src/canalRecall/ownGround/roadCells.ts';
import { brickOf, encodeLook, lookOf, sunlitPaving, useOf, type PavingCell, type RGB } from '../../src/canalRecall/paving/looks.ts';
import { lngLatToRd, rdToLngLat } from '../../src/canalRecall/rdCoordinates.ts';
import { fromLocal, inPolygon, toLocal } from '../../src/canalRecall/terraces/extract.ts';

const argOf = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const box = (argOf('--box') ?? '').split(',').map(Number);
if (box.length !== 4 || box.some(v => !Number.isFinite(v))) throw new Error('--box x0,y0,x1,y1 in RD metres');
const OUT = argOf('--out') ?? 'artifacts/street-life/staging/paving-v1', RAW = 'artifacts/street-life/raw', ROADS = 'public/data/extracts/amsterdam/roads-v1/cells-v3';
const PX = 8, TILE = 250, CELL = 1000;
type P2 = [number, number];
const [x0, y0, x1, y1] = box;
mkdirSync(RAW, { recursive: true }); mkdirSync(OUT, { recursive: true });

interface Row { type: string | null; polys: P2[][][]; bbox: number[] }
async function register(): Promise<Row[]> {
  const file = `${RAW}/paving-${box.join('_')}.json`;
  if (!existsSync(file)) {
    const rows: unknown[] = [];
    for (let page = 1; ; page++) {
      const q = new URLSearchParams({ _format: 'json', _pageSize: '1000', page: String(page), 'geometrie[intersects]': `POLYGON((${x0} ${y0},${x1} ${y0},${x1} ${y1},${x0} ${y1},${x0} ${y0}))` });
      const res = await fetch(`https://api.data.amsterdam.nl/v1/objectenopenbareruimte/verhardingen?${q}`, { headers: { 'Accept-Crs': 'EPSG:28992' } });
      if (!res.ok) throw new Error(`verhardingen ${res.status}: ${(await res.text()).slice(0, 200)}`);
      const d = await res.json() as any;
      rows.push(...d._embedded.verhardingen.map((r: any) => ({ type: r.typePlus, geometry: r.geometrie })));
      if (!d._links.next) break;
    }
    writeFileSync(file, JSON.stringify(rows));
  }
  return (JSON.parse(readFileSync(file, 'utf8')) as any[]).filter(r => r.geometry).map(r => {
    const polys = (r.geometry.type === 'Polygon' ? [r.geometry.coordinates] : r.geometry.coordinates) as P2[][][], p = polys.flatMap(q => q[0]);
    return { type: r.type, polys, bbox: [Math.min(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[0])), Math.max(...p.map(q => q[1]))] };
  });
}

const photos = new Map<string, Promise<Buffer>>();
function photo(i: number, j: number): Promise<Buffer> {
  const key = `${i}_${j}`; let p = photos.get(key);
  if (!p) photos.set(key, p = (async () => {
    const file = `${RAW}/ortho-${key}.jpg`;
    if (!existsSync(file)) {
      const res = await fetch(`https://service.pdok.nl/hwh/luchtfotorgb/wms/v1_0?service=WMS&version=1.3.0&request=GetMap&layers=Actueel_orthoHR&styles=&crs=EPSG:28992&bbox=${i * TILE},${j * TILE},${(i + 1) * TILE},${(j + 1) * TILE}&width=${TILE * PX}&height=${TILE * PX}&format=image/jpeg`);
      if (!res.ok || !/image/.test(res.headers.get('content-type') ?? '')) throw new Error(`photo ${key}: ${res.status}`);
      writeFileSync(file, Buffer.from(await res.arrayBuffer()));
    }
    return sharp(file).removeAlpha().raw().toBuffer();
  })());
  return p;
}
async function pixel(x: number, y: number): Promise<RGB> {
  const i = Math.floor(x / TILE), j = Math.floor(y / TILE), b = await photo(i, j), n = TILE * PX, u = Math.min(n - 1, Math.floor((x - i * TILE) * PX)), v = Math.min(n - 1, Math.floor(((j + 1) * TILE - y) * PX)), o = (v * n + u) * 3;
  return [b[o], b[o + 1], b[o + 2]];
}
const median = (v: number[]) => [...v].sort((a, b) => a - b)[v.length >> 1];
const mid3 = (c: readonly RGB[]): RGB => [0, 1, 2].map(k => median(c.map(p => p[k]))) as unknown as RGB;

const rows = await register(), corners = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(p => toLocal(...rdToLngLat(p[0], p[1])));
const span = (k: 0 | 1) => [Math.floor(Math.min(...corners.map(c => c[k])) / CELL), Math.floor(Math.max(...corners.map(c => c[k])) / CELL)];
const found: { cell: string; i: number; brick: 'baked' | 'concrete'; use: 'road' | 'bay' | 'pavement'; seen: RGB | null; drawn: string }[] = [], counts = new Map<string, number>(), tally: Record<string, number> = {};
for (let ci = span(0)[0]; ci <= span(0)[1]; ci++) for (let cj = span(1)[0]; cj <= span(1)[1]; cj++) {
  const cell = `${ci}_${cj}`, file = `${ROADS}/${cell}.json.gz`;
  if (!existsSync(file)) continue;
  const raw = JSON.parse(gunzipSync(readFileSync(file)).toString()); counts.set(cell, raw.surfaces.length);
  for (let i = 0; i < raw.surfaces.length; i++) {
    const s = decodeRoadCell({ ...raw, surfaces: [raw.surfaces[i]], kerbs: [] }).surfaces[0], use = s && s.h === 0 ? useOf(s.c) : null;
    if (!use) continue;
    const xs = s.rings[0].map(p => p[0]), ys = s.rings[0].map(p => p[1]), a = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    const step = Math.max(0.4, Math.sqrt((a[2] - a[0]) * (a[3] - a[1]) / 900)), pts: P2[] = [];
    for (let x = a[0] + step / 2; x < a[2]; x += step) for (let y = a[1] + step / 2; y < a[3]; y += step) if (inPolygon([x, y], s.rings as P2[][])) { const g = fromLocal(x, y), p = lngLatToRd(g[0], g[1]) as P2; if (p[0] >= x0 && p[0] < x1 && p[1] >= y0 && p[1] < y1) pts.push(p); }
    if (pts.length < 3) continue;
    const votes = new Map<string, number>(); let hits = 0;
    for (const p of pts) { const r = rows.find(q => p[0] >= q.bbox[0] && p[0] <= q.bbox[2] && p[1] >= q.bbox[1] && p[1] <= q.bbox[3] && q.polys.some(g => inPolygon(p, g))); if (r) { hits++; votes.set(r.type ?? '', (votes.get(r.type ?? '') ?? 0) + 1); } }
    const best = [...votes].sort((p, q) => q[1] - p[1])[0], brick = best && best[1] > pts.length / 2 ? brickOf(best[0]) : null;
    const word = !hits ? 'not in the register' : brick ?? 'other material'; tally[`${use}: ${word}`] = (tally[`${use}: ${word}`] ?? 0) + 1;
    if (!brick) continue;
    const sun: RGB[] = []; for (const p of pts) { const c = await pixel(...p); if (sunlitPaving(c)) sun.push(c); }
    found.push({ cell, i, brick, use, seen: sun.length >= Math.max(12, pts.length * 0.15) ? mid3(sun) : null, drawn: s.k });
  }
}
const usual = new Map<string, RGB>();
for (const k of new Set(found.map(f => `${f.brick} ${f.use}`))) { const c = found.filter(f => f.seen && `${f.brick} ${f.use}` === k).map(f => f.seen!); if (c.length >= 5) usual.set(k, mid3(c)); }
for (const [key, surfaces] of counts) {
  const looks = found.filter(f => f.cell === key).map(f => encodeLook(f.i, lookOf(f.brick, f.use, f.seen, usual.get(`${f.brick} ${f.use}`) ?? null)));
  if (looks.length) writeFileSync(`${OUT}/${key}.json`, JSON.stringify({ version: 1, key, surfaces, looks } satisfies PavingCell));
}
const cells = [...counts.keys()].filter(k => found.some(f => f.cell === k)).sort();
writeFileSync(`${OUT}/index.json`, JSON.stringify({ version: 1, cells, attribution: 'Verhardingen © Gemeente Amsterdam; luchtfoto © Beeldmateriaal.nl (CC BY 4.0)' }));
console.log(tally, { looks: found.length, sunlit: found.filter(f => f.seen).length, brickDrawnAsAsphalt: found.filter(f => f.drawn === 'asphalt' && f.use !== 'pavement').length }, Object.fromEntries(usual));
