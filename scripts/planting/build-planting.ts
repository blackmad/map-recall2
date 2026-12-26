/**
 * Builds public/data/extracts/amsterdam/planting-v1: every planted bed and hedge of the city with its kind.
 *
 *   NODE_USE_ENV_PROXY=1 npx tsx scripts/planting/build-planting.ts [--csv file] [--out dir]
 *
 *   … --kinds   keeps every bed of the extract as it is (its measured hedges too) and only reads its kind again.
 *
 * Source: the city's register of green objects (objectenopenbareruimte/groenobjecten, open data, 176 MB as CSV; kept in
 * .cache/planting). Grass is left out: the ground draws it. Where the register has nothing (Amstelveen, Diemen, parks
 * others keep), the BGT shrubs, beds and hedges of parks-v1 are used, as plain shrub.
 */
import { createReadStream, createWriteStream, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { gunzipSync, gzipSync } from 'node:zlib';
import { rdToLngLat } from '../../src/canalRecall/rdCoordinates.ts';
import { toLocal } from '../../src/canalRecall/ownGround/gameFrame.ts';
import { decodeLine, encodeLine, inRings, type ParksCell } from '../../src/canalRecall/ownGround/parks.ts';
import { PLANT_KINDS, plantingKey, type EncodedArea, type PlantKind, type Pt } from '../../src/canalRecall/planting/plantingData.ts';

const URL_ = 'https://api.data.amsterdam.nl/v1/objectenopenbareruimte/groenobjecten?_format=csv';
const arg = (n: string) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : null; };
const ROOT = 'public/data/extracts/amsterdam', csv = arg('csv') ?? '.cache/planting/groenobjecten.csv', out = arg('out') ?? `${ROOT}/planting-v1`;
/** Outline points closer than this to the line through their neighbours are dropped, metres. */
const SIMPLIFY_M = 0.12;

/** The register's kind as ours; null: not a planted bed (grass, reed) or not known. */
function kindOf(type: string, plus: string, plus2: string): PlantKind | null {
  switch (type) {
    case 'Bosplantsoen': return 'wood';
    case 'Haag': return 'hedge';
    case 'Bodembedekkers': return /rozen/.test(plus) ? 'rose' : 'cover';
    case 'Struikrozen': return 'rose';
    case 'Planten': return plus === 'Wisselperken' ? 'annual' : plus2 === 'Siergras' ? 'grass' : plus2 === 'Prairiebeplanting' ? 'prairie' : plus2 === 'Bodembedekkende vaste planten' ? 'mat' : 'perennial';
    case 'Gemengde beplanting': return 'shrub';
    case 'Heesters': return /rozen/i.test(plus) ? 'rose' : plus === 'Grove sierheester' ? 'tall' : 'shrub';
  }
  return null;
}

/** CSV records (quoted fields, newlines inside quotes) as arrays, from a stream. */
async function* records(path: string): AsyncGenerator<string[]> {
  let row: string[] = [], f = '', q = false, half = false;
  for await (const chunk of createReadStream(path, 'utf8')) for (const c of chunk as string) {
    if (half) { half = false; if (c === '"') { f += '"'; continue; } q = false; }
    if (q) { if (c === '"') half = true; else f += c; continue; }
    if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f.replace(/\r$/, '')); f = ''; yield row; row = []; }
    else f += c;
  }
  if (row.length) { row.push(f); yield row; }
}

/** `SRID=28992;MULTIPOLYGON (((x y, …), (…)), ((…)))` as polygons of rings in the game's local metres. */
function polygons(wkt: string): Pt[][][] {
  return wkt.slice(wkt.indexOf('(')).split(/\)\s*\)\s*,\s*\(\s*\(/).map(poly => poly.split(/\)\s*,\s*\(/).map(ring => ring.replace(/[()]/g, '').split(',').map(p => {
    const [x, y] = p.trim().split(/\s+/).map(Number), ll = rdToLngLat(x, y);
    return toLocal(ll[0], ll[1]) as Pt;
  })));
}

/** Douglas-Peucker on a closed ring; the closing point is dropped (every reader closes rings itself). */
function simplify(ring: Pt[]): Pt[] {
  const r = ring.length > 1 && Math.hypot(ring[0][0] - ring[ring.length - 1][0], ring[0][1] - ring[ring.length - 1][1]) < 0.01 ? ring.slice(0, -1) : ring;
  if (r.length < 5) return r;
  let far = 1;
  for (let i = 1; i < r.length; i++) if (Math.hypot(r[i][0] - r[0][0], r[i][1] - r[0][1]) > Math.hypot(r[far][0] - r[0][0], r[far][1] - r[0][1])) far = i;
  const pts = [...r, r[0]], keep = new Uint8Array(pts.length); keep[0] = keep[far] = keep[pts.length - 1] = 1;
  const stack: [number, number][] = [[0, far], [far, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!, dx = pts[b][0] - pts[a][0], dy = pts[b][1] - pts[a][1], l = Math.hypot(dx, dy);
    let best = SIMPLIFY_M, at = -1;
    for (let i = a + 1; i < b; i++) {
      const ex = pts[i][0] - pts[a][0], ey = pts[i][1] - pts[a][1], d = l > 1e-6 ? Math.abs(ex * dy - ey * dx) / l : Math.hypot(ex, ey);
      if (d > best) { best = d; at = i; }
    }
    if (at > 0) { keep[at] = 1; stack.push([a, at], [at, b]); }
  }
  return pts.slice(0, -1).filter((_, i) => keep[i]);
}
const area = (r: Pt[]) => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;

const cells = new Map<string, EncodedArea[]>(), report: Record<string, { n: number; m2: number }> = {};
/** 2 m squares the register plants, so parks-v1 only fills what it leaves open. */
const taken = new Set<number>(), square = (x: number, y: number) => (Math.floor(x / 2) + 0x100000) * 0x200000 + Math.floor(y / 2) + 0x100000;
function each2m(rings: Pt[][], f: (x: number, y: number) => void): void {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of rings[0]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  for (let x = Math.floor(x0 / 2) * 2 + 1; x < x1; x += 2) for (let y = Math.floor(y0 / 2) * 2 + 1; y < y1; y += 2) if (inRings(rings, x, y)) f(x, y);
}
function put(kind: PlantKind, height: number, raw: Pt[][], from: string): void {
  const rings = raw.map(simplify).filter((r, i) => r.length > 2 && (i === 0 || area(r) > 0.5));
  if (!rings.length || area(rings[0]) < 0.3) return;
  const c = rings[0].reduce((s, p) => [s[0] + p[0] / rings[0].length, s[1] + p[1] / rings[0].length] as Pt, [0, 0] as Pt), key = plantingKey(c[0], c[1]);
  let list = cells.get(key); if (!list) cells.set(key, (list = []));
  list.push([PLANT_KINDS.indexOf(kind), Math.round(height * 10), ...rings.map(r => encodeLine(r))]);
  const e = (report[`${from} ${kind}`] ??= { n: 0, m2: 0 }); e.n++; e.m2 += rings.reduce((s, r, i) => s + (i ? -1 : 1) * area(r), 0);
}

if (!existsSync(csv)) {
  mkdirSync(dirname(csv), { recursive: true });
  const res = await fetch(URL_); if (!res.ok || !res.body) throw new Error(`Register: HTTP ${res.status}`);
  await pipeline(Readable.fromWeb(res.body as never), createWriteStream(csv));
}
let head: string[] | null = null, newest = '';
for await (const r of records(csv)) {
  if (!head) { head = r; continue; }
  const v = (k: string) => r[head!.indexOf(k)] ?? '';
  const kind = kindOf(v('typeObject'), v('typeObjectPlus'), v('typeObjectPlus2'));
  if (!kind || !v('geometrie') || v('objectEindtijd') || v('verwijderdatum') || !['0', ''].includes(v('relatieveHoogteligging'))) continue;
  if (v('mutatiedatum') > newest) newest = v('mutatiedatum');
  const h = Number(v('hoogte')) || 0, height = h || (/^1 tot/.test(v('hoogteklasseHaag')) ? 1.6 : 0);
  // Heights over 4 m are the trees of a wood, not its shrubs.
  for (const p of polygons(v('geometrie'))) { put(kind, height > 0.2 && height < 4 ? height : 0, p, 'register'); each2m(p, (x, y) => taken.add(square(x, y))); }
}
const parks = `${ROOT}/parks-v1/cells`;
for (const f of readdirSync(parks).sort()) {
  const cell = JSON.parse((f.endsWith('.gz') ? gunzipSync(readFileSync(join(parks, f))) : readFileSync(join(parks, f))).toString()) as ParksCell;
  const fill = (kind: PlantKind, rings: Pt[][]) => { let all = 0, held = 0; each2m(rings, (x, y) => { all++; if (taken.has(square(x, y))) held++; }); if (held <= all * 0.15) { put(kind, 0, rings, 'bgt'); } };
  for (const s of cell.surfaces) if (s.k === 'shrub' || s.k === 'bed') fill(s.k === 'bed' ? 'cover' : 'shrub', s.r.map(e => decodeLine(e) as Pt[]));
  for (const h of cell.hedges) fill('hedge', h.map(e => decodeLine(e) as Pt[]));
}

if (process.argv.includes('--kinds')) {
  const now = new Map<string, number>(); let beds = 0, changed = 0, gone = 0;
  for (const list of cells.values()) for (const [kind, , ...rings] of list) now.set(JSON.stringify(rings), kind);
  for (const f of readdirSync(join(out, 'cells'))) {
    const file = join(out, 'cells', f), cell = JSON.parse(gunzipSync(readFileSync(file)).toString()) as { areas: EncodedArea[] }, was = changed;
    for (const a of cell.areas) { beds++; const kind = now.get(JSON.stringify(a.slice(2))); if (kind === undefined) gone++; else if (kind !== a[0]) { changed++; a[0] = kind; } }
    if (changed > was) writeFileSync(file, gzipSync(JSON.stringify(cell), { level: 9 }));
  }
  console.log(`${beds} beds, ${changed} of another kind now, ${gone} no longer in the register (kept)`);
  process.exit(0);
}
rmSync(join(out, 'cells'), { recursive: true, force: true }); mkdirSync(join(out, 'cells'), { recursive: true });
let bytes = 0;
for (const [key, areas] of cells) { const z = gzipSync(JSON.stringify({ version: 1, key, areas }), { level: 9 }); bytes += z.length; writeFileSync(join(out, 'cells', `${key}.json.gz`), z); }
for (const e of Object.values(report)) e.m2 = Math.round(e.m2);
writeFileSync(join(out, 'cells.json'), JSON.stringify({ version: 1, cells: [...cells.keys()].sort(), fetched: newest.slice(0, 10), attribution: 'Gemeente Amsterdam, groenobjecten; BGT', report }));
console.log(report, `${cells.size} cells, ${(bytes / 1e6).toFixed(2)} MB`);
