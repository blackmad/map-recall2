// The white paint round the parking bays (lane street-realism, 2026-12-22): where bays meet the road and between two bays.
//
//   npx tsx scripts/street-life/build-bay-lines.ts --bays parkeervakken.csv [--cells -2_0] [--shard 0/2]   read the photo
//   npx tsx scripts/street-life/build-bay-lines.ts --bays parkeervakken.csv --merge [--out dir]            write the extract
//
// The bays are the city's CSV export (60 MB: https://api.data.amsterdam.nl/v1/parkeervakken/parkeervakken?_format=csv).
// Edge lines follow the edge the game draws between a parking surface and a road (roads-v1); dividers follow the
// register's own bays, moved onto the line the photo shows. A line is drawn where the photo shows it; where cars or shade
// hide it, in the style of the lines beside it, where enough of those were read (`--merge` counts them apart).
// Sources: Gemeente Amsterdam Parkeervakken; PDOK Actueel_orthoHR at 8 cm (CC BY 4.0, Beeldmateriaal.nl).
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import sharp from 'sharp';
import { decodeRoadCell, type DecodedRoadCell } from '../../src/canalRecall/ownGround/roadCells.ts';
import { dividerStyle, edgeStyle, LINE_STYLES, offsetOf, readRidge, REACH_M, STEP, type BayLinesCell, type LineStyle, type P2, type Reading } from '../../src/canalRecall/paving/bayLines.ts';
import { lngLatToRd } from '../../src/canalRecall/rdCoordinates.ts';
import { fromLocal } from '../../src/canalRecall/terraces/extract.ts';

const argOf = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const READ = 'artifacts/street-life/bay-lines-read', ROADS = 'public/data/extracts/amsterdam/roads-v1/cells-v3', CELL = 1000, PX = 12.5, TILE = 160;
mkdirSync(READ, { recursive: true });

interface Found { /** `d`: along the road; `s`: between two bays. */ kind: 'd' | 's'; street: string; line: P2[]; /** The photo's ridge (bayLines.ts); kept whole, so the thresholds can move without fetching a photo again. */ r: Reading }
interface Bay { street: string; ring: P2[]; at: P2 }

const bays: Bay[] = [];
for (const l of readFileSync(argOf('--bays') ?? '', 'utf8').split('\n').slice(1)) {
  const m = /^\d+,[^,]*,("[^"]*"|[^,]*),.*POLYGON \(\(([^)]*)\)/.exec(l);
  if (!m) continue;
  const ring = m[2].split(', ').map(p => p.split(' ').map(Number) as unknown as P2).slice(0, -1);
  bays.push({ street: m[1], ring, at: [ring.reduce((a, p) => a + p[0], 0) / ring.length, ring.reduce((a, p) => a + p[1], 0) / ring.length] });
}

const n = TILE * PX, tiles = new Map<string, Promise<Buffer | null>>();
let fetched = 0;
function tile(i: number, j: number): Promise<Buffer | null> {
  const key = `${i}_${j}`; let p = tiles.get(key);
  if (p) return p;
  if (tiles.size > 40) tiles.delete(tiles.keys().next().value!);
  tiles.set(key, p = (async () => {
    const url = `https://service.pdok.nl/hwh/luchtfotorgb/wms/v1_0?service=WMS&version=1.3.0&request=GetMap&layers=Actueel_orthoHR&styles=&crs=EPSG:28992&bbox=${i * TILE},${j * TILE},${(i + 1) * TILE},${(j + 1) * TILE}&width=${n}&height=${n}&format=image/jpeg`;
    for (let tries = 0; tries < 4; tries++) {
      const res = await fetch(url).catch(() => null);
      if (res?.ok && /image/.test(res.headers.get('content-type') ?? '')) { fetched++; return sharp(Buffer.from(await res.arrayBuffer())).greyscale().raw().toBuffer(); }
      await new Promise(r => setTimeout(r, 2000 * 2 ** tries));
    }
    console.log(`photo ${key} did not come`);
    return null;
  })());
  return p;
}
/** Lightness along an RD line and across it, as readRidge wants it; positive offsets lie left of the line. */
async function strip(line: readonly P2[]): Promise<number[][] | null> {
  const rows: number[][] = [];
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
    for (let s = STEP / 2; s < l; s += STEP) {
      const row: number[] = [];
      for (let o = -REACH_M; o <= REACH_M + 1e-6; o += STEP) {
        const x = a[0] + ux * s - uy * o, y = a[1] + uy * s + ux * o, ti = Math.floor(x / TILE), tj = Math.floor(y / TILE), t = await tile(ti, tj);
        if (!t) return null;
        row.push(t[Math.min(n - 1, Math.floor(((tj + 1) * TILE - y) * PX)) * n + Math.min(n - 1, Math.floor((x - ti * TILE) * PX))]);
      }
      rows.push(row);
    }
  }
  return rows;
}

const ROAD: ReadonlySet<string> = new Set(['carriage', 'cycle']);
async function readCell(key: string): Promise<Found[]> {
  const cells = new Map<string, DecodedRoadCell>(), [ci, cj] = key.split('_').map(Number);
  for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { const f = `${ROADS}/${ci + u}_${cj + v}.json.gz`; if (existsSync(f)) cells.set(`${ci + u}_${cj + v}`, decodeRoadCell(JSON.parse(gunzipSync(readFileSync(f)).toString()))); }
  const rd = (x: number, y: number) => { const g = fromLocal(x, y); return lngLatToRd(g[0], g[1]); };
  const o = rd(ci * CELL, cj * CELL), ex = rd((ci + 1) * CELL, cj * CELL), ey = rd(ci * CELL, (cj + 1) * CELL), A = [ex[0] - o[0], ey[0] - o[0], ex[1] - o[1], ey[1] - o[1]], det = A[0] * A[3] - A[1] * A[2];
  const toRd = (p: P2): P2 => { const u = p[0] / CELL - ci, v = p[1] / CELL - cj; return [o[0] + A[0] * u + A[1] * v, o[1] + A[2] * u + A[3] * v]; };
  const toLocal = (p: P2): P2 => { const x = p[0] - o[0], y = p[1] - o[1]; return [(ci + (A[3] * x - A[1] * y) / det) * CELL, (cj + (A[0] * y - A[2] * x) / det) * CELL]; };
  // What lies where, at ground level.
  const bins = new Map<string, { c: string; rings: readonly (readonly P2[])[] }[]>(), BIN = 25;
  for (const c of cells.values()) for (const s of c.surfaces) {
    if (s.h !== 0 || !s.rings[0]?.length) continue;
    const xs = s.rings[0].map(p => p[0]), ys = s.rings[0].map(p => p[1]);
    for (let u = Math.floor(Math.min(...xs) / BIN); u <= Math.floor(Math.max(...xs) / BIN); u++) for (let v = Math.floor(Math.min(...ys) / BIN); v <= Math.floor(Math.max(...ys) / BIN); v++) { const k = `${u},${v}`, l = bins.get(k); if (l) l.push(s); else bins.set(k, [s]); }
  }
  const classAt = (x: number, y: number) => bins.get(`${Math.floor(x / BIN)},${Math.floor(y / BIN)}`)?.find(s => { let odd = false; for (const g of s.rings) for (let i = 0, j = g.length - 1; i < g.length; j = i++) if (g[i][1] > y !== g[j][1] > y && x < (g[j][0] - g[i][0]) * (y - g[i][1]) / (g[j][1] - g[i][1]) + g[i][0]) odd = !odd; return odd; })?.c ?? null;

  const centre = toRd([(ci + 0.5) * CELL, (cj + 0.5) * CELL]), near = bays.filter(b => Math.abs(b.at[0] - centre[0]) < CELL * 0.6 && Math.abs(b.at[1] - centre[1]) < CELL * 0.6).map(b => ({ ...b, here: toLocal(b.at) }));
  const streetAt = (p: P2) => { let best = '', d2 = 225; for (const b of near) { const d = (b.here[0] - p[0]) ** 2 + (b.here[1] - p[1]) ** 2; if (d < d2) { d2 = d; best = b.street; } } return best; };
  const out: Found[] = [];
  for (const s of cells.get(key)?.surfaces ?? []) {
    if (s.c !== 'parking' || s.h !== 0 || !s.rings[0]?.length) continue;
    const ring = s.rings[0] as readonly P2[], area = ring.reduce((a, p, i) => { const q = ring[(i + 1) % ring.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0), side = area > 0 ? 1 : -1;
    const toRoad = ring.map((a, i) => { const b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.05) return true; const x = (a[0] + b[0]) / 2 + (b[1] - a[1]) / l * 0.35 * side, y = (a[1] + b[1]) / 2 - (b[0] - a[0]) / l * 0.35 * side; return ROAD.has(classAt(x, y) ?? ''); });
    const turn = (i: number) => { const p = ring[(i + ring.length - 1) % ring.length], a = ring[i], b = ring[(i + 1) % ring.length], d = Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.atan2(a[1] - p[1], a[0] - p[0]); return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); };
    const runs: P2[][] = [];
    let first = ring.findIndex((_, i) => !toRoad[(i + ring.length - 1) % ring.length] || turn(i) > 0.35); if (first < 0) first = 0;
    for (let k = 0, open = false; k < ring.length; k++) {
      const i = (first + k) % ring.length;
      if (!toRoad[i]) { open = false; continue; }
      if (!open || turn(i) > 0.35) { runs.push([ring[i]]); open = true; }
      runs[runs.length - 1].push(ring[(i + 1) % ring.length]);
    }
    for (const line of runs) {
      const len = line.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - line[i][0], p[1] - line[i][1]), 0), street = len >= 4 ? streetAt(line[line.length >> 1]) : '';
      if (!street) continue;
      const clean = line.filter((p, i) => !i || Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) > 0.05), rows = clean.length > 1 ? await strip(clean.map(toRd)) : null, r = rows && readRidge(rows);
      if (r) out.push({ kind: 'd', street, line: clean, r });
    }
  }
  // Dividers: an edge two bays share, the short way or the long way of a bay, whichever touches both.
  const edges = new Map<string, { street: string; a: P2; b: P2; count: number }>();
  for (const b of near) b.ring.forEach((p, i) => {
    const q = b.ring[(i + 1) % b.ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (l < 1.4 || l > 7) return;
    const m: P2 = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { const e = edges.get(`${Math.round(m[0] * 2) + u},${Math.round(m[1] * 2) + v}`); if (e && Math.hypot((e.a[0] + e.b[0]) / 2 - m[0], (e.a[1] + e.b[1]) / 2 - m[1]) < 0.4) { e.count++; return; } }
    edges.set(`${Math.round(m[0] * 2)},${Math.round(m[1] * 2)}`, { street: b.street, a: p, b: q, count: 1 });
  });
  for (const e of edges.values()) {
    const m = toLocal([(e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2]);
    if (e.count < 2 || Math.floor(m[0] / CELL) !== ci || Math.floor(m[1] / CELL) !== cj || classAt(...m) !== 'parking') continue;
    const l = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]), ux = (e.b[0] - e.a[0]) / l, uy = (e.b[1] - e.a[1]) / l, a: P2 = [e.a[0] + ux * 0.2, e.a[1] + uy * 0.2], b: P2 = [e.b[0] - ux * 0.2, e.b[1] - uy * 0.2], rows = await strip([a, b]), r = rows && readRidge(rows);
    if (!r) continue;
    out.push({ kind: 's', street: e.street, line: [a, b].map(toLocal), r });
  }
  return out;
}

const files = () => readdirSync(READ).filter(f => f.endsWith('.json')).sort();
if (process.argv.includes('--merge')) {
  const OUT = argOf('--out') ?? 'artifacts/street-life/staging/bay-lines-v1', byStreet = new Map<string, { x: number; y: number; style: string | null }[]>(), all = files().map(f => ({ key: f.slice(0, -5), found: JSON.parse(readFileSync(`${READ}/${f}`, 'utf8')) as Found[] }));
  const lengthOf = (l: readonly P2[]) => l.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - l[i][0], p[1] - l[i][1]), 0);
  const seenIn = (f: Found) => f.kind === 'd' ? edgeStyle(f.r, lengthOf(f.line)) : dividerStyle(f.r);
  // A line lies where the photo has it: the reading's offset, to the left of the line that was asked about.
  const moved = (l: readonly P2[], d: number): P2[] => l.map((p, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], w = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - (b[1] - a[1]) / w * d, p[1] + (b[0] - a[0]) / w * d]; });
  mkdirSync(`${OUT}/cells`, { recursive: true });
  for (const { found } of all) for (const f of found) { const a = f.line[0], b = f.line[f.line.length - 1], k = `${f.kind} ${f.street}`, l = byStreet.get(k), n = { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, style: seenIn(f) }; if (l) l.push(n); else byStreet.set(k, [n]); }
  /**
   * The style of a line the photo hides, from the same street within NEAR_M: at least 3 lines read, a fifth of all there, three
   * quarters of them alike. Held out one by one, lines that were read are told right this way 98 % (edges) and 93 % (dividers)
   * of the time; a whole street's usual style, however few were read, managed 92 % and 82 % (the Bilderdijkkade, in the
   * photo's winter shade, was drawn full of lines from 14 of 295). ONBEKEND is every bay without a street.
   */
  const NEAR_M = 60;
  const usual = (f: Found): string | null => {
    if (f.street === 'ONBEKEND') return null;
    const a = f.line[0], b = f.line[f.line.length - 1], x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, votes: Record<string, number> = {}; let all = 0, read = 0;
    for (const o of byStreet.get(`${f.kind} ${f.street}`) ?? []) if (Math.hypot(o.x - x, o.y - y) <= NEAR_M) { all++; if (o.style) { read++; votes[o.style] = (votes[o.style] ?? 0) + 1; } }
    const best = Object.entries(votes).sort((p, q) => q[1] - p[1])[0];
    return best && read >= 3 && read >= 0.2 * all && best[1] >= 0.75 * read ? best[0] : null;
  };
  const cells: string[] = [], tally: Record<string, number> = {}; let bytes = 0;
  const count = (k: string) => { tally[k] = (tally[k] ?? 0) + 1; };
  for (const { key, found } of all) {
    const [ci, cj] = key.split('_').map(Number), lines: number[][] = [];
    for (const f of found) {
      const seen = seenIn(f), style = seen ?? usual(f);
      count(`${f.kind === 'd' ? 'edge' : 'divider'}: ${style ?? 'cannot say'}${style && !seen ? ' (from its neighbours)' : ''}`);
      if (style && style !== 'none') lines.push([LINE_STYLES.indexOf(style as LineStyle), ...moved(f.line, seen ? offsetOf(f.r, style as LineStyle) : 0).flatMap(p => [Math.round((p[0] - ci * CELL) * 10), Math.round((p[1] - cj * CELL) * 10)])]);
    }
    if (!lines.length) continue;
    const z = gzipSync(JSON.stringify({ version: 1, key, lines } satisfies BayLinesCell), { level: 9 });
    writeFileSync(`${OUT}/cells/${key}.json.gz`, z); cells.push(key); bytes += z.length;
  }
  writeFileSync(`${OUT}/index.json`, `${JSON.stringify({ version: 1, cells, attribution: 'Parkeervakken © Gemeente Amsterdam; luchtfoto © Beeldmateriaal.nl (CC BY 4.0)' })}\n`);
  console.log({ cells: cells.length, KB: Math.round(bytes / 1024) }, tally);
} else {
  const [shard, of] = (argOf('--shard') ?? '0/1').split('/').map(Number);
  const keys = (argOf('--cells')?.split(',') ?? readdirSync(ROADS).filter(f => f.endsWith('.json.gz')).map(f => f.slice(0, -8)).sort((a, b) => { const r = (k: string) => { const [x, y] = k.split('_').map(Number); return Math.hypot(x + 0.5, y + 0.5); }; return r(a) - r(b); })).filter((_, i) => i % of === shard);
  for (const key of keys) {
    const to = `${READ}/${key}.json`;
    if (existsSync(to) && !argOf('--cells')) continue;
    const t = Date.now(), f0 = fetched, found = await readCell(key);
    writeFileSync(to, JSON.stringify(found, (_, v) => typeof v === 'number' ? Math.round(v * 1000) / 1000 : v));
    console.log(key, found.length, 'lines', fetched - f0, 'photos', `${((Date.now() - t) / 1000).toFixed(0)} s`);
  }
}
