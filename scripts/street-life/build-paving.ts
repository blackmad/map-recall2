// Which brick or tile lies where, per road surface of the game (lane street-realism, 2026-12-22):
//
//   npx tsx scripts/street-life/build-paving.ts --register verhardingen.csv [--cells -3_1,-3_2] [--shard 0/3]   read the cells
//   npx tsx scripts/street-life/build-paving.ts --survey wegdelen.csv                                         read what the register leaves out
//   npx tsx scripts/street-life/build-paving.ts --cycle verhardingen.csv [--shard 0/3]                         read the asphalt cycle paths: red or grey
//   npx tsx scripts/street-life/build-paving.ts --stone verhardingen.csv [--shard 0/3]                         read stone, ornamental paving, concrete plates
//   npx tsx scripts/street-life/build-paving.ts --merge [--out dir]                                            write the extract
//
// The register is the city's CSV export (one file, 460 MB: https://api.data.amsterdam.nl/v1/objectenopenbareruimte/verhardingen?_format=csv).
// The survey is BGT (https://api.data.amsterdam.nl/v1/bgt/wegdelen?_format=csv, 1.1 GB): the pavements the register has no material for.
// Each roads-v1 (cells-v3) surface takes the material of the register polygon most of its sample points lie in, on its
// own level, and its tone from the sunlit points on the orthophoto (src/canalRecall/paving/looks.ts). Readings are kept
// per cell in artifacts/street-life/paving-read, so a stopped run goes on; --merge stages paving-v1. How red its brick is
// comes from the street panoramas where read-ground-photos.ts has read them (src/canalRecall/paving/groundTone.ts).
// Sources: Gemeente Amsterdam Objecten openbare ruimte, verhardingen; PDOK Actueel_orthoHR (CC BY 4.0, Beeldmateriaal.nl).
import { createReadStream, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import sharp from 'sharp';
import { decodeRoadCell } from '../../src/canalRecall/ownGround/roadCells.ts';
import { readRedKeys } from './read-red.ts';
import { brickTones, type Sight } from '../../src/canalRecall/paving/groundTone.ts';
import { brickOf, coverLook, coverOf, cycleTile, encodeLook, greyCycle, lookOf, runOf, STONE_KINDS, stoneLook, stoneOf, sunlitPaving, surfaceKey, surveyOf, useOf, warmth, type Brick, type Cover, type PavingCell, type PavingManifest, type SurfaceLook, type StoneKind, type RGB, type Use } from '../../src/canalRecall/paving/looks.ts';
import { lngLatToRd } from '../../src/canalRecall/rdCoordinates.ts';
import { fromLocal } from '../../src/canalRecall/terraces/extract.ts';
import type { GroundPhotos } from './read-ground-photos.ts';

const argOf = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const READ = 'artifacts/street-life/paving-read', CYCLE = 'artifacts/street-life/cycle-read', STONE = 'artifacts/street-life/stone-read', SURVEY = 'artifacts/street-life/paving-survey.json', PANOS = 'artifacts/street-life/ground-photos', RAW = 'artifacts/street-life/raw', ROADS = 'public/data/extracts/amsterdam/roads-v1/cells-v3', CELL = 1000;
/** The photo at 25 cm: the tone of a surface, not its bricks. */
const PX = 4, TILE = 500, BIN = 50, SAMPLES = 160, BORROW_M = 15, SAME_STREET_M = 60;
mkdirSync(READ, { recursive: true }); mkdirSync(CYCLE, { recursive: true }); mkdirSync(STONE, { recursive: true }); mkdirSync(RAW, { recursive: true });

/** One surface's reading: its key (looks.ts surfaceKey), register material, the game's own drawn mesh, use, run (degrees), the sunlit tone or null. */
interface Reading { key: number; type: string; brick: Brick | null; use: Use; run: number; drawn: string; m2: number; seen: RGB | null }
interface ReadCell { key: string; surfaces: number; missing: number; readings: Reading[] }

const median = (v: number[]) => [...v].sort((a, b) => a - b)[v.length >> 1];
const mid3 = (c: readonly RGB[]): RGB => [0, 1, 2].map(k => median(c.map(p => p[k]))) as unknown as RGB;

/** Which columns hold what, and which rows count. */
interface Source { type(r: string[], at: (name: string) => number): string | null; geometry: string; level: string }
const REGISTER: Source = { type: (r, at) => r[at('typePlus')], geometry: 'geometrie', level: 'relatieveHoogteligging' };
const BGT: Source = { type: (r, at) => (!r[at('eindRegistratie')] && r[at('bgtStatus')] === 'bestaand' ? surveyOf(r[at('bgtFysiekVoorkomen')], r[at('plusFysiekVoorkomen')]) : null), geometry: 'geometrieVlak', level: 'relatieveHoogteligging' };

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
async function register(file: string, src = REGISTER): Promise<{ at(x: number, y: number, h: number): Row | undefined; size: number }> {
  let head: string[] | null = null, size = 0;
  const bins = new Map<string, Row[]>(), columns = new Map<string, number>(), at = (n: string) => columns.get(n) ?? -1;
  for await (const r of records(file)) {
    if (!head) { head = r; r.forEach((n, i) => columns.set(n, i)); continue; }
    const wkt = r[at(src.geometry)], type = src.type(r, at), h = Number(r[at(src.level)] || 0);
    if (!wkt || type === null) continue;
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
  const surfaces = roadCell(key), readings: Reading[] = [];
  let missing = 0;
  const toRd = toRdOf(key);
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

/** The projection of a cell: local metres to RD is straight across one cell to well under a sample's width. */
function toRdOf(key: string): (x: number, y: number) => [number, number] {
  const [ci, cj] = key.split('_').map(Number), rd = (x: number, y: number) => { const g = fromLocal(x, y); return lngLatToRd(g[0], g[1]); };
  const o = rd(ci * CELL, cj * CELL), ex = rd((ci + 1) * CELL, cj * CELL), ey = rd(ci * CELL, (cj + 1) * CELL);
  return (x, y) => { const u = x / CELL - ci, v = y / CELL - cj; return [o[0] + (ex[0] - o[0]) * u + (ey[0] - o[0]) * v, o[1] + (ex[1] - o[1]) * u + (ey[1] - o[1]) * v]; };
}
const midOf = (ring: readonly (readonly [number, number])[]): [number, number] => [ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length];
const roadCell = (key: string) => decodeRoadCell(JSON.parse(gunzipSync(readFileSync(`${ROADS}/${key}.json.gz`)).toString())).surfaces;

/** Points spread over a surface, in RD: rows and columns off by a golden share. */
function spread(s: { rings: readonly (readonly (readonly [number, number])[])[] }, toRd: ReturnType<typeof toRdOf>, want: number): [number, number][] {
  const ring = s.rings[0], xs = ring.map(p => p[0]), ys = ring.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, out: [number, number][] = [];
  for (let i = 0; i < want * 60 && out.length < want; i++) { const x = x0 + w * ((i * 0.7548777) % 1), y = y0 + h * ((i * 0.5698403) % 1); if (insideOf(s.rings, x, y)) out.push(toRd(x, y)); }
  return out;
}

/** Plain light on the photo: no shade, no white line. */
const plainLight = (c: RGB): boolean => { const l = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; return l > 90 && l < 205; };

if (argOf('--stone')) {
  // Stone, ornamental paving and concrete plates: the register's second name and the street, which stone-streets.json is read by.
  const [shard, of] = (argOf('--shard') ?? '0/1').split('/').map(Number);
  const reg = await register(argOf('--stone')!, { ...REGISTER, type: (r, at) => (/^(Natuursteen|Sierbestrating|Betonelement)$/.test(r[at('typePlus')]) ? `${r[at('typePlus2')]}|${r[at('bagOpenbareRuimteNaam')] || `?${r[at('gbdBuurtNaam')]}`}` : 'other') });
  for (const f of readdirSync(READ).filter(n => n.endsWith('.json')).sort().filter((_, i) => i % of === shard)) {
    const { key, readings } = JSON.parse(readFileSync(`${READ}/${f}`, 'utf8')) as ReadCell, want = new Map(readings.filter(r => /^(Natuursteen|Sierbestrating|Betonelement)$/.test(r.type)).map(r => [r.key, r]));
    if (!want.size) continue;
    const toRd = toRdOf(key), list: [number, string, Use, number, RGB | null][] = [];
    for (const s of roadCell(key)) {
      const r = s?.rings[0]?.length ? want.get(surfaceKey(s.rings[0])) : undefined;
      if (!r) continue;
      const pts = spread(s, toRd, 60), votes = new Map<string, number>();
      for (const p of pts) { const q = reg.at(p[0], p[1], s.h); if (q && q.type !== 'other') votes.set(q.type, (votes.get(q.type) ?? 0) + 1); }
      const best = [...votes].sort((p, q) => q[1] - p[1])[0];
      if (!best) continue;
      const lit = (await tones(pts)).filter(plainLight);
      list.push([r.key, best[0], r.use, r.run, lit.length >= 12 ? mid3(lit) : null]);
    }
    writeFileSync(`${STONE}/${key}.json`, JSON.stringify(list));
  }
} else if (argOf('--cycle')) {
  const [shard, of] = (argOf('--shard') ?? '0/1').split('/').map(Number);
  const reg = await register(argOf('--cycle')!, { ...REGISTER, type: (r, at) => `${r[at('typePlus')]}|${r[at('kleur')]}` });
  for (const key of readdirSync(ROADS).filter(f => f.endsWith('.json.gz')).map(f => f.slice(0, -8)).sort().filter((_, i) => i % of === shard)) {
    if (existsSync(`${CYCLE}/${key}.json`)) continue;
    const toRd = toRdOf(key), list: [number, string, RGB | null][] = [];
    for (const s of roadCell(key)) {
      if (s?.c !== 'cycle' || s.k !== 'cycle' || !s.rings[0]?.length || s.h < 0) continue;
      const pts = spread(s, toRd, 60), votes = new Map<string, number>();
      if (pts.length < 8) continue;
      for (const p of pts) { const r = reg.at(p[0], p[1], s.h); if (r) votes.set(r.type, (votes.get(r.type) ?? 0) + 1); }
      const best = [...votes].sort((p, q) => q[1] - p[1])[0], type = best && best[1] > pts.length / 2 ? best[0] : '';
      if (type && type[0] !== '|' && coverOf(type.split('|')[0]) !== 'asphalt') continue;
      // In the sun, and no white line.
      const lit = (await tones(pts)).filter(plainLight);
      list.push([surfaceKey(s.rings[0]), type, lit.length >= 12 ? mid3(lit) : null]);
    }
    writeFileSync(`${CYCLE}/${key}.json`, JSON.stringify(list));
  }
} else if (argOf('--survey')) {
  const reg = await register(argOf('--survey')!, BGT), out: Record<string, [number, string][]> = {}, count: Record<string, number> = {};
  for (const f of readdirSync(READ).filter(n => n.endsWith('.json')).sort()) {
    const { key, readings } = JSON.parse(readFileSync(`${READ}/${f}`, 'utf8')) as ReadCell, known = new Set(readings.filter(r => r.type).map(r => r.key)), toRd = toRdOf(key), list: [number, string][] = [];
    for (const s of roadCell(key)) {
      const ring = s?.rings[0];
      if (!ring?.length || s.k !== 'paving' || useOf(s.c) !== 'pavement' || known.has(surfaceKey(ring))) continue;
      // The road cells were cut from this survey, so the points of one surface agree but for the slivers a rebuild moved.
      const xs = ring.map(p => p[0]), ys = ring.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, votes = new Map<string, number>(); let n = 0;
      for (let i = 0; i < 400 && n < 15; i++) { const x = x0 + w * ((i * 0.7548777) % 1), y = y0 + h * ((i * 0.5698403) % 1); if (!insideOf(s.rings, x, y)) continue; n++; const [u, v] = toRd(x, y), r = reg.at(u, v, s.h); if (r) votes.set(r.type, (votes.get(r.type) ?? 0) + 1); }
      const best = [...votes].sort((p, q) => q[1] - p[1])[0];
      if (best && best[1] > n / 2) { list.push([surfaceKey(ring), best[0]]); count[best[0]] = (count[best[0]] ?? 0) + 1; }
    }
    if (list.length) out[key] = list;
  }
  writeFileSync(SURVEY, JSON.stringify(out)); console.log(`${reg.size} survey polygons with a material`, count);
} else if (process.argv.includes('--merge')) {
  const OUT = argOf('--out') ?? 'artifacts/street-life/staging/paving-v1', cells: ReadCell[] = readdirSync(READ).filter(f => f.endsWith('.json')).sort().map(f => JSON.parse(readFileSync(`${READ}/${f}`, 'utf8')));
  const keyless = cells.filter(c => c.readings.some(r => !Number.isFinite(r.key)));
  if (keyless.length) throw new Error(`${keyless.length} cells were read before surfaces had keys (${keyless.slice(0, 5).map(c => c.key).join(', ')}): read them again with --register`);
  mkdirSync(`${OUT}/cells`, { recursive: true });
  const kind = (r: Reading) => `${r.brick} ${r.use}`, all = new Map<string, RGB[]>(), area: Record<string, number> = {};
  for (const c of cells) for (const r of c.readings) { if (r.brick && r.seen) { const l = all.get(kind(r)); if (l) l.push(r.seen); else all.set(kind(r), [r.seen]); } const k = `${r.use}: ${r.brick ?? 'other'}`; area[k] = (area[k] ?? 0) + r.m2; }
  const city = new Map([...all].map(([k, v]) => [k, mid3(v)])), keys: string[] = [];
  const survey = new Map(Object.entries(existsSync(SURVEY) ? JSON.parse(readFileSync(SURVEY, 'utf8')) as Record<string, [number, Brick | Cover][]> : {}).map(([k, l]) => [k, new Map(l)]));
  const cycle = { grey: 0, greyByPhoto: 0, tile: 0, concrete: 0, baked: 0 };
  // Stone and ornamental paving: by eye per street, else what its name most often is; mixed paving nobody looked at is brick, its red read from the photo.
  type StoneRead = [number, string, Use, number, RGB | null];
  const seenBy = new Map<string, StoneKind>(), stoneRead = new Map<string, StoneRead[]>(), shine = new Map<StoneKind, number[]>(), luma = (c: RGB) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  for (const [type, kinds] of Object.entries((JSON.parse(readFileSync('scripts/street-life/stone-streets.json', 'utf8')) as { streets: Record<string, Record<string, string[]>> }).streets)) for (const [kind, streets] of Object.entries(kinds)) for (const street of streets) {
    if (!STONE_KINDS.includes(kind as StoneKind)) throw new Error(`stone-streets.json: no kind ${kind}`);
    seenBy.set(`${type}|${street}`, kind as StoneKind);
  }
  const stoneKind = ([, type, use]: StoneRead) => seenBy.get(type) ?? stoneOf(type.split('|')[0], use);
  for (const f of readdirSync(STONE)) {
    const list = JSON.parse(readFileSync(`${STONE}/${f}`, 'utf8')) as StoneRead[]; stoneRead.set(f.slice(0, -5), list);
    for (const r of list) { const kind = stoneKind(r); if (kind && r[4]) { const l = shine.get(kind); if (l) l.push(luma(r[4])); else shine.set(kind, [luma(r[4])]); } }
  }
  // The street panoramas: a drive runs through many cells, so all of them are read together.
  const sights: Sight[] = [];
  for (const c of cells) {
    if (!existsSync(`${PANOS}/${c.key}.json`)) continue;
    const by = new Map(c.readings.map(r => [r.key, r])), laid = new Set((stoneRead.get(c.key) ?? []).filter(r => stoneKind(r)?.endsWith('brick') || r[1].startsWith('Gemengde')).map(r => r[0]));
    for (const p of (JSON.parse(readFileSync(`${PANOS}/${c.key}.json`, 'utf8')) as GroundPhotos).panos) for (const [key, , samples, r, g, b, even] of p.seen) {
      const own = by.get(key), is = !own ? null : own.brick === 'tile' || (own.use === 'road' && own.drawn !== 'cycle' && coverOf(own.type) === 'asphalt') ? 'grey' as const : own.brick || laid.has(key) ? 'brick' as const : null;
      if (own && is) sights.push({ key, use: own.use, is, drive: p.id.replace(/_\d+$/, ''), at: p.at, rgb: [r, g, b], samples, even });
    }
  }
  const toned = brickTones(sights);
  const byPano = { own: 0, street: 0, air: 0 };
  const stones: Record<string, number> = {};
  let bytes = 0, looks = 0, seen = 0, borrowed = 0, surveyed = 0; const covers: Record<Cover | 'road', number> = { asphalt: 0, gravel: 0, road: 0 };
  for (const c of cells) {
    const list: number[][] = [], here = new Map<string, RGB>();
    // The photo's own light changes along the flight: a kind is compared with its own kilometre where that has enough of it.
    for (const k of new Set(c.readings.map(kind))) { const v = c.readings.filter(r => r.seen && kind(r) === k).map(r => r.seen!); const u = v.length >= 25 ? mid3(v) : city.get(k); if (u) here.set(k, u); }
    // In shade on the photo: the hue of the nearest one of its kind along the street, then the kilometre's.
    const at = new Map<number, readonly [number, number]>(); for (const { rings: [ring] } of roadCell(c.key)) if (ring?.length) at.set(surfaceKey(ring), midOf(ring));
    const lit = c.readings.filter(r => r.seen && r.brick && at.has(r.key));
    const beside = (r: Reading): RGB | null => { const p = at.get(r.key); let d = SAME_STREET_M, out: RGB | null = null; if (p) for (const o of lit) if (kind(o) === kind(r)) { const q = at.get(o.key)!, e = Math.hypot(p[0] - q[0], p[1] - q[1]); if (e < d) { d = e; out = o.seen; } } return out; };
    // The brick's red: its own on the panoramas, else that of the nearest brick of its use along the street.
    const shown = c.readings.filter(r => toned.has(r.key) && at.has(r.key));
    const toneOf = (r: { key: number; use: Use; brick?: Brick | null }): number | null => {
      if (r.brick === 'tile') return null;
      const own = toned.get(r.key); if (own !== undefined) { byPano.own++; return own; }
      const p = at.get(r.key); let d = SAME_STREET_M, out: number | null = null;
      if (p) for (const o of shown) if (o.use === r.use) { const q = at.get(o.key)!, e = Math.hypot(p[0] - q[0], p[1] - q[1]); if (e < d) { d = e; out = toned.get(o.key)!; } }
      byPano[out === null ? 'air' : 'street']++; return out;
    };
    const look = (r: Reading) => lookOf(r.brick!, r.use, r.run, r.seen, (r.seen ? null : beside(r)) ?? here.get(kind(r)) ?? null, toneOf(r));
    const grey = new Map((existsSync(`${CYCLE}/${c.key}.json`) ? JSON.parse(readFileSync(`${CYCLE}/${c.key}.json`, 'utf8')) as [number, string, RGB | null][] : []).filter(([, type, tone]) => greyCycle(type.split('|')[1] ?? null, tone)).map(([key, type]) => [key, type]));
    for (const key of readRedKeys(roadCell(c.key))) grey.delete(key);
    for (const [key, type] of grey) { list.push(encodeLook(key, coverLook('asphalt'))); cycle[type && type[0] !== '|' ? 'grey' : 'greyByPhoto']++; }
    for (const r of c.readings) if (r.brick && !grey.has(r.key)) { const own = look(r), tiled = r.drawn === 'cycle' && r.brick === 'tile'; if (r.drawn === 'cycle') cycle[r.brick]++; list.push(encodeLook(r.key, tiled ? cycleTile(own, r.seen, here.get('tile pavement') ?? city.get('tile pavement') ?? null) : own)); looks++; if (r.seen) seen++; }
    const stone = new Map((stoneRead.get(c.key) ?? []).map(r => [r[0], r])), ofStone = (r: StoneRead, run = r[3]): SurfaceLook | null => {
      const [, type, use, , tone] = r, kind = stoneKind(r);
      if (kind) return stoneLook(kind, use, run, tone ? luma(tone) / median(shine.get(kind)!) : 1, kind.endsWith('brick') ? toneOf({ key: r[0], use }) : null);
      return type.startsWith('Gemengde') ? lookOf('concrete', use, run, tone, here.get(`concrete ${use}`) ?? city.get(`concrete ${use}`) ?? null, toneOf({ key: r[0], use })) : null;
    };
    for (const r of stone.values()) {
      const [key, type] = r, kind = stoneKind(r), l = ofStone(r);
      if (!l) continue;
      list.push(encodeLook(key, l));
      const k = `${kind ?? 'mixed, by photo'}${seenBy.has(type) ? '' : ', street not looked at'}`; stones[k] = (stones[k] ?? 0) + 1;
    }
    // What the register leaves out (the private strip before the houses, a bay here and there) is a guess: the material of
    // the nearest surface of its use that is known, within BORROW_M, or for a road or bay the survey calls brick the
    // nearest brick at all. Further off it keeps the plain look.
    const known = new Map(c.readings.map(r => [r.key, r])), surfaces = roadCell(c.key);
    const near = new Map<string, { x: number; y: number; r: Reading }[]>(), left: { ring: readonly (readonly [number, number])[]; use: Use }[] = [];
    for (const s of surfaces) {
      const ring = s.rings[0], use = ring?.length && s.k !== 'grass' ? useOf(s.c) : null;
      if (!use) continue;
      const r = known.get(surfaceKey(ring)), said = s.k === 'paving' && use === 'pavement' ? (r?.type ? coverOf(r.type) : survey.get(c.key)?.get(surfaceKey(ring)) ?? null) : null;
      // A road or bay drawn as brick that the register calls asphalt: the photos agree with the register (6 of 6 that show it, 2026-12-22).
      if (s.k === 'klinker' && use !== 'pavement' && r && coverOf(r.type) === 'asphalt') { list.push(encodeLook(surfaceKey(ring), coverLook('asphalt'))); covers.road++; continue; }
      if (said === 'asphalt' || said === 'gravel') { list.push(encodeLook(surfaceKey(ring), coverLook(said))); covers[said]++; continue; }
      if (said && !r?.brick) { list.push(encodeLook(surfaceKey(ring), lookOf(said, use, runOf(ring), null, here.get(`${said} ${use}`) ?? city.get(`${said} ${use}`) ?? null))); surveyed++; continue; }
      if (!r) { if (use === 'pavement' ? s.h === 0 : s.k === 'klinker') left.push({ ring, use }); continue; }
      if (r.brick || stone.has(r.key)) for (const [x, y] of ring) { const k = `${Math.floor(x / BORROW_M)},${Math.floor(y / BORROW_M)}`, l = near.get(k); if (l) l.push({ x, y, r }); else near.set(k, [{ x, y, r }]); }
    }
    for (const { ring, use } of left) {
      let best: Reading | null = null, least = Infinity;
      for (const [x, y] of ring) for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) for (const q of near.get(`${Math.floor(x / BORROW_M) + u},${Math.floor(y / BORROW_M) + v}`) ?? []) {
        const same = q.r.use === use, d = Math.hypot(q.x - x, q.y - y);
        if (d > BORROW_M || (use === 'pavement' ? !same : q.r.brick === 'tile' || (!q.r.brick && !same))) continue;
        if (d + (same ? 0 : BORROW_M) < least) { least = d + (same ? 0 : BORROW_M); best = q.r; }
      }
      const cut = best && stone.get(best.key), l = cut && ofStone(cut, use === 'pavement' ? cut[3] : runOf(ring));
      if (l) { list.push(encodeLook(surfaceKey(ring), l)); borrowed++; } else if (best?.brick) { list.push(encodeLook(surfaceKey(ring), look({ ...best, use, run: use === 'pavement' ? best.run : runOf(ring), ...(best.use === use ? {} : { seen: null }) }))); borrowed++; }
    }
    if (!list.length) continue;
    const z = gzipSync(JSON.stringify({ version: 2, key: c.key, looks: list } satisfies PavingCell), { level: 9 });
    writeFileSync(`${OUT}/cells/${c.key}.json.gz`, z); keys.push(c.key); bytes += z.length;
  }
  writeFileSync(`${OUT}/index.json`, `${JSON.stringify({ version: 2, cells: keys, attribution: 'Verhardingen © Gemeente Amsterdam; luchtfoto © Beeldmateriaal.nl (CC BY 4.0)' } satisfies PavingManifest)}\n`);
  console.log(Object.fromEntries([...city].map(([k, v]) => [k, `${v} warmth ${warmth(v).toFixed(3)}`])));
  console.log({ byPano, sights: sights.length, cells: keys.length, KB: Math.round(bytes / 1024), looks, tonesRead: seen, covers, cycle, stones, surveyed, borrowed, notInRegister: cells.reduce((n, c) => n + c.missing, 0) }, Object.fromEntries(Object.entries(area).sort().map(([k, v]) => [k, `${(v / 1e4).toFixed(1)} ha`])));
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
