// Which brick or tile lies where, per road surface of the game (lane street-realism, 2026-12-22):
//
//   npx tsx scripts/street-life/build-paving.ts --register verhardingen.csv [--cells -3_1,-3_2] [--shard 0/3]   read the cells
//   npx tsx scripts/street-life/build-paving.ts --merge [--out dir]                                            write the extract
//
// The register is the city's CSV export (one file, 460 MB: https://api.data.amsterdam.nl/v1/objectenopenbareruimte/verhardingen?_format=csv).
// Each roads-v1 (cells-v3) surface takes the material of the register polygon most of its sample points lie in, on its
// own level, and its tone from the sunlit points on the orthophoto (src/canalRecall/paving/looks.ts). Readings are kept
// per cell in artifacts/street-life/paving-read, so a stopped run goes on; --merge stages paving-v1.
// Sources: Gemeente Amsterdam Objecten openbare ruimte, verhardingen; PDOK Actueel_orthoHR (CC BY 4.0, Beeldmateriaal.nl).
import { createReadStream, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import sharp from 'sharp';
import { decodeRoadCell } from '../../src/canalRecall/ownGround/roadCells.ts';
import { brickOf, encodeLook, lookOf, redOf, runOf, sunlitPaving, surfaceKey, useOf, warmth, type Brick, type PavingCell, type PavingManifest, type RGB, type Use } from '../../src/canalRecall/paving/looks.ts';
import { lngLatToRd } from '../../src/canalRecall/rdCoordinates.ts';
import { fromLocal } from '../../src/canalRecall/terraces/extract.ts';

const argOf = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const READ = 'artifacts/street-life/paving-read', RAW = 'artifacts/street-life/raw', ROADS = 'public/data/extracts/amsterdam/roads-v1/cells-v3', CELL = 1000;
/** The photo at 25 cm: the tone of a surface, not its bricks. */
const PX = 4, TILE = 500, BIN = 50, SAMPLES = 160, BORROW_M = 15;
mkdirSync(READ, { recursive: true }); mkdirSync(RAW, { recursive: true });

/** One surface's reading: its key (looks.ts surfaceKey), register material, the game's own drawn mesh, use, run (degrees), the sunlit tone or null. */
interface Reading { key: number; type: string; brick: Brick | null; use: Use; run: number; drawn: string; m2: number; seen: RGB | null }
interface ReadCell { key: string; surfaces: number; missing: number; readings: Reading[] }

const median = (v: number[]) => [...v].sort((a, b) => a - b)[v.length >> 1];
const mid3 = (c: readonly RGB[]): RGB => [0, 1, 2].map(k => median(c.map(p => p[k]))) as unknown as RGB;

interface Row { type: string; h: number; rings: Float64Array[]; bbox: [number, number, number, number] }
/** The CSV export, a record at a time (quoted fields hold commas and doubled quotes). */
async function* records(file: string): AsyncGenerator<string[]> {
  let field = '', row: string[] = [], quoted = false, closing = false;
  for await (const chunk of createReadStream(file, { encoding: 'utf8', highWaterMark: 1 << 20 })) {
    const s = chunk as string;
    let from = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      if (closing) { closing = false; if (c === 34) { from = i; continue; } quoted = false; from = i; }
      if (quoted) { if (c === 34) { field += s.slice(from, i); from = i + 1; closing = true; } continue; }
      if (c === 34) { from = i + 1; quoted = true; continue; }
      if (c === 44 || c === 10) { field += s.slice(from, i); from = i + 1; row.push(field.replace(/\r$/, '')); field = ''; if (c === 10) { yield row; row = []; } }
    }
    if (!closing) field += s.slice(from);
  }
  if (field || row.length) yield [...row, field];
}
async function register(file: string): Promise<{ at(x: number, y: number, h: number): Row | undefined; size: number }> {
  let head: string[] | null = null, size = 0;
  const bins = new Map<string, Row[]>();
  for await (const r of records(file)) {
    if (!head) { head = r; continue; }
    const wkt = r[head.indexOf('geometrie')], type = r[head.indexOf('typePlus')], h = Number(r[head.indexOf('relatieveHoogteligging')] || 0);
    if (!wkt) continue;
    const rings = [...wkt.matchAll(/\(([^()]+)\)/g)].map(m => Float64Array.from(m[1].split(/[ ,]+/).filter(Boolean), Number));
    let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
    for (const g of rings) for (let i = 0; i < g.length; i += 2) { a = Math.min(a, g[i]); c = Math.max(c, g[i]); b = Math.min(b, g[i + 1]); d = Math.max(d, g[i + 1]); }
    const row: Row = { type, h, rings, bbox: [a, b, c, d] };
    size++;
    for (let u = Math.floor(a / BIN); u <= Math.floor(c / BIN); u++) for (let v = Math.floor(b / BIN); v <= Math.floor(d / BIN); v++) { const k = `${u},${v}`, l = bins.get(k); if (l) l.push(row); else bins.set(k, [row]); }
  }
  // Even-odd over every ring: a multipolygon's parts do not overlap, and its holes cancel.
  const holds = (r: Row, x: number, y: number) => {
    if (x < r.bbox[0] || y < r.bbox[1] || x > r.bbox[2] || y > r.bbox[3]) return false;
    let odd = false;
    for (const g of r.rings) for (let i = 0, j = g.length - 2; i < g.length; j = i, i += 2) if (g[i + 1] > y !== g[j + 1] > y && x < (g[j] - g[i]) * (y - g[i + 1]) / (g[j + 1] - g[i + 1]) + g[i]) odd = !odd;
    return odd;
  };
  return { size, at: (x, y, h) => (bins.get(`${Math.floor(x / BIN)},${Math.floor(y / BIN)}`) ?? []).find(r => (r.h > 0) === (h > 0) && holds(r, x, y)) };
}

const photos = new Map<string, Promise<Buffer | null>>();
function photo(i: number, j: number): Promise<Buffer | null> {
  const key = `${i}_${j}`; let p = photos.get(key);
  if (p) return p;
  if (photos.size > 24) photos.delete(photos.keys().next().value!);
  photos.set(key, p = (async () => {
    const file = `${RAW}/ortho25-${key}.jpg`, n = TILE * PX;
    if (!existsSync(file)) {
      const url = `https://service.pdok.nl/hwh/luchtfotorgb/wms/v1_0?service=WMS&version=1.3.0&request=GetMap&layers=Actueel_orthoHR&styles=&crs=EPSG:28992&bbox=${i * TILE},${j * TILE},${(i + 1) * TILE},${(j + 1) * TILE}&width=${n}&height=${n}&format=image/jpeg`;
      for (let tries = 0; ; tries++) {
        const res = await fetch(url).catch(() => null);
        if (res?.ok && /image/.test(res.headers.get('content-type') ?? '')) { writeFileSync(file, Buffer.from(await res.arrayBuffer())); break; }
        if (tries >= 3) { console.log(`photo ${key}: ${res?.status ?? 'no answer'}`); return null; }
        await new Promise(r => setTimeout(r, 2000 * 2 ** tries));
      }
    }
    return sharp(file).removeAlpha().raw().toBuffer();
  })());
  return p;
}
async function tones(pts: readonly [number, number][]): Promise<RGB[]> {
  const out: RGB[] = [], n = TILE * PX;
  for (const [x, y] of pts) {
    const i = Math.floor(x / TILE), j = Math.floor(y / TILE), b = await photo(i, j);
    if (!b) continue;
    const u = Math.min(n - 1, Math.floor((x - i * TILE) * PX)), v = Math.min(n - 1, Math.floor(((j + 1) * TILE - y) * PX)), o = (v * n + u) * 3;
    out.push([b[o], b[o + 1], b[o + 2]]);
  }
  return out;
}

const insideOf = (rings: readonly (readonly (readonly [number, number])[])[], x: number, y: number) => {
  let odd = false;
  for (const g of rings) for (let i = 0, j = g.length - 1; i < g.length; j = i++) if (g[i][1] > y !== g[j][1] > y && x < (g[j][0] - g[i][0]) * (y - g[i][1]) / (g[j][1] - g[i][1]) + g[i][0]) odd = !odd;
  return odd;
};

async function readCell(key: string, reg: Awaited<ReturnType<typeof register>>): Promise<ReadCell> {
  const surfaces = decodeRoadCell(JSON.parse(gunzipSync(readFileSync(`${ROADS}/${key}.json.gz`)).toString())).surfaces, readings: Reading[] = [];
  let missing = 0;
  // Local metres to RD is straight across one cell to well under a sample's width.
  const [ci, cj] = key.split('_').map(Number), rd = (x: number, y: number) => { const g = fromLocal(x, y); return lngLatToRd(g[0], g[1]); };
  const o = rd(ci * CELL, cj * CELL), ex = rd((ci + 1) * CELL, cj * CELL), ey = rd(ci * CELL, (cj + 1) * CELL);
  const toRd = (x: number, y: number): [number, number] => { const u = x / CELL - ci, v = y / CELL - cj; return [o[0] + (ex[0] - o[0]) * u + (ey[0] - o[0]) * v, o[1] + (ex[1] - o[1]) * u + (ey[1] - o[1]) * v]; };
  for (let i = 0; i < surfaces.length; i++) {
    const s = surfaces[i], use = s?.rings[0]?.length ? useOf(s.c) : null;
    if (!use || s.k === 'grass') continue;
    const ring = s.rings[0], xs = ring.map(p => p[0]), ys = ring.map(p => p[1]), a = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    let m2 = 0; for (let k = 0, j = ring.length - 1; k < ring.length; j = k++) m2 += ring[j][0] * ring[k][1] - ring[k][0] * ring[j][1];
    m2 = Math.abs(m2) / 2;
    // Rows and columns off by a golden share, so a narrow strip square to the map is not missed between two rows.
    const box = (a[2] - a[0]) * (a[3] - a[1]), step = Math.max(0.2, Math.sqrt(Math.min(box / 40, m2 / SAMPLES))), pts: [number, number][] = [];
    for (let x = a[0] + step / 2, c = 0; x < a[2]; x += step, c++) for (let y = a[1] + step * ((c * 0.618) % 1); y < a[3]; y += step) if (insideOf(s.rings, x, y)) pts.push(toRd(x, y));
    if (pts.length < 3) continue;
    const votes = new Map<string, number>(); let last: Row | undefined;
    for (const p of pts) { last = reg.at(p[0], p[1], s.h); if (last) votes.set(last.type, (votes.get(last.type) ?? 0) + 1); }
    const best = [...votes].sort((p, q) => q[1] - p[1])[0];
    if (!best || best[1] <= pts.length / 2) { missing++; continue; }
    const brick = brickOf(best[0]), sun = brick ? (await tones(pts)).filter(sunlitPaving) : [];
    readings.push({ key: surfaceKey(ring), type: best[0], brick, use, run: runOf(ring), drawn: s.k, m2: Math.round(m2), seen: sun.length >= Math.max(12, pts.length * 0.15) ? mid3(sun) : null });
  }
  return { key, surfaces: surfaces.length, missing, readings };
}

if (process.argv.includes('--merge')) {
  const OUT = argOf('--out') ?? 'artifacts/street-life/staging/paving-v1', cells: ReadCell[] = readdirSync(READ).filter(f => f.endsWith('.json')).sort().map(f => JSON.parse(readFileSync(`${READ}/${f}`, 'utf8')));
  mkdirSync(`${OUT}/cells`, { recursive: true });
  const kind = (r: Reading) => `${r.brick} ${r.use}`, all = new Map<string, RGB[]>(), area: Record<string, number> = {};
  for (const c of cells) for (const r of c.readings) { if (r.brick && r.seen) { const l = all.get(kind(r)); if (l) l.push(r.seen); else all.set(kind(r), [r.seen]); } const k = `${r.use}: ${r.brick ?? 'other'}`; area[k] = (area[k] ?? 0) + r.m2; }
  const city = new Map([...all].map(([k, v]) => [k, mid3(v)])), keys: string[] = [];
  let bytes = 0, looks = 0, seen = 0, borrowed = 0;
  for (const c of cells) {
    const list: number[][] = [], here = new Map<string, RGB>();
    // The photo's own light changes along the flight: a kind is compared with its own kilometre where that has enough of it.
    for (const k of new Set(c.readings.map(kind))) { const v = c.readings.filter(r => r.seen && kind(r) === k).map(r => r.seen!); const u = v.length >= 25 ? mid3(v) : city.get(k); if (u) here.set(k, u); }
    const look = (r: Reading) => lookOf(r.brick!, r.use, r.run, r.seen, here.get(kind(r)) ?? null, redOf(r.seen, here.get('tile pavement') ?? null, here.get(`baked ${r.use}`) ?? city.get(`baked ${r.use}`) ?? null));
    for (const r of c.readings) if (r.brick) { list.push(encodeLook(r.key, look(r))); looks++; if (r.seen) seen++; }
    if (!list.length) continue;
    // What the register leaves out (the private strip before the houses, a bay here and there) is a guess: the material of
    // the nearest surface of its use that is known, within BORROW_M, or for a road or bay the survey calls brick the
    // nearest brick at all. Further off it keeps the plain look.
    const known = new Map(c.readings.map(r => [r.key, r])), cell = decodeRoadCell(JSON.parse(gunzipSync(readFileSync(`${ROADS}/${c.key}.json.gz`)).toString()));
    const near = new Map<string, { x: number; y: number; r: Reading }[]>(), left: { ring: readonly (readonly [number, number])[]; use: Use }[] = [];
    for (const s of cell.surfaces) {
      const ring = s.rings[0], use = ring?.length && s.k !== 'grass' ? useOf(s.c) : null;
      if (!use) continue;
      const r = known.get(surfaceKey(ring));
      if (!r) { if (use === 'pavement' ? s.h === 0 : s.k === 'klinker') left.push({ ring, use }); continue; }
      if (r.brick) for (const [x, y] of ring) { const k = `${Math.floor(x / BORROW_M)},${Math.floor(y / BORROW_M)}`, l = near.get(k); if (l) l.push({ x, y, r }); else near.set(k, [{ x, y, r }]); }
    }
    for (const { ring, use } of left) {
      let best: Reading | null = null, least = Infinity;
      for (const [x, y] of ring) for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) for (const q of near.get(`${Math.floor(x / BORROW_M) + u},${Math.floor(y / BORROW_M) + v}`) ?? []) {
        const same = q.r.use === use, d = Math.hypot(q.x - x, q.y - y);
        if (d > BORROW_M || (use === 'pavement' ? !same : q.r.brick === 'tile')) continue;
        if (d + (same ? 0 : BORROW_M) < least) { least = d + (same ? 0 : BORROW_M); best = q.r; }
      }
      if (best) { list.push(encodeLook(surfaceKey(ring), look({ ...best, use, run: use === 'pavement' ? best.run : runOf(ring), ...(best.use === use ? {} : { seen: null }) }))); borrowed++; }
    }
    const z = gzipSync(JSON.stringify({ version: 2, key: c.key, looks: list } satisfies PavingCell), { level: 9 });
    writeFileSync(`${OUT}/cells/${c.key}.json.gz`, z); keys.push(c.key); bytes += z.length;
  }
  writeFileSync(`${OUT}/index.json`, `${JSON.stringify({ version: 2, cells: keys, attribution: 'Verhardingen © Gemeente Amsterdam; luchtfoto © Beeldmateriaal.nl (CC BY 4.0)' } satisfies PavingManifest)}\n`);
  console.log(Object.fromEntries([...city].map(([k, v]) => [k, `${v} warmth ${warmth(v).toFixed(3)}`])));
  console.log({ cells: keys.length, KB: Math.round(bytes / 1024), looks, tonesRead: seen, borrowed, notInRegister: cells.reduce((n, c) => n + c.missing, 0) }, Object.fromEntries(Object.entries(area).sort().map(([k, v]) => [k, `${(v / 1e4).toFixed(1)} ha`])));
} else {
  const file = argOf('--register');
  if (!file) throw new Error('--register <csv>, or --merge');
  const [shard, of] = (argOf('--shard') ?? '0/1').split('/').map(Number), reg = await register(file);
  const keys = (argOf('--cells')?.split(',') ?? readdirSync(ROADS).filter(f => f.endsWith('.json.gz')).map(f => f.slice(0, -8)).sort()).filter((_, i) => i % of === shard);
  console.log(`${reg.size} register polygons, ${keys.length} cells`);
  for (const key of keys) {
    const to = `${READ}/${key}.json`;
    if (existsSync(to) && !argOf('--cells')) continue;
    const t = Date.now(), c = await readCell(key, reg);
    writeFileSync(to, JSON.stringify(c)); console.log(key, c.readings.length, 'of', c.surfaces, `${((Date.now() - t) / 1000).toFixed(1)} s`);
  }
}
