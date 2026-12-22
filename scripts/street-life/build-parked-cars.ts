// Parked cars from the city's parking bays and the orthophoto (lane street-realism, 2026-12-22):
//
//   npx tsx scripts/street-life/build-parked-cars.ts --box 119600,487150,120100,487650 [--sheet out.jpg] [--out dir]
//
// `--box` is RD metres. Per bay: is there a car on the photo, and its paint (parkedCars/extract.ts); it faces along the
// street it stands on, the way the traffic runs. Writes tiles and index.json to artifacts/street-life/staging/parked-cars-v1;
// publishing is a copy after review. Bays, photo tiles and nothing else are cached under artifacts/street-life/raw.
// Sources: Gemeente Amsterdam Parkeervakken; PDOK Actueel_orthoHR (CC BY 4.0, Beeldmateriaal.nl); OSM (ODbL).
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import sharp from 'sharp';
import { lngLatToRd, rdToLngLat } from '../../src/canalRecall/rdCoordinates.ts';
import { GUESS_FULL, bodyFor, encodeTiles, guessPaint, readBay, seeded, type ParkedCar } from '../../src/canalRecall/parkedCars/extract.ts';
import { decodeRoadCell, type DecodedRoadCell } from '../../src/canalRecall/ownGround/roadCells.ts';
import { inPolygon, toLocal } from '../../src/canalRecall/terraces/extract.ts';

const argOf = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const box = (argOf('--box') ?? '').split(',').map(Number);
if (box.length !== 4 || box.some(v => !Number.isFinite(v))) throw new Error('--box x0,y0,x1,y1 in RD metres');
const OUT = argOf('--out') ?? 'artifacts/street-life/staging/parked-cars-v1', RAW = 'artifacts/street-life/raw';
const PX = 8, TILE = 250; // pixels a metre, metres a photo tile
type P2 = [number, number];
mkdirSync(RAW, { recursive: true });

// ---------------------------------------------------------------- bays
interface Bay { id: string; type: string; ring: P2[] }
async function bays(): Promise<Bay[]> {
  const file = `${RAW}/bays-${box.join('_')}.json`;
  if (existsSync(file)) return JSON.parse(readFileSync(file, 'utf8'));
  const [x0, y0, x1, y1] = box, out: Bay[] = [];
  for (let page = 1; ; page++) {
    const q = new URLSearchParams({ _format: 'json', _pageSize: '1000', page: String(page), 'geometry[intersects]': `POLYGON((${x0} ${y0},${x1} ${y0},${x1} ${y1},${x0} ${y1},${x0} ${y0}))` });
    const res = await fetch(`https://api.data.amsterdam.nl/v1/parkeervakken/parkeervakken?${q}`, { headers: { 'Accept-Crs': 'EPSG:28992' } });
    if (!res.ok) throw new Error(`parkeervakken ${res.status}`);
    const d = await res.json() as any;
    for (const r of d._embedded.parkeervakken) out.push({ id: r.id, type: r.type, ring: r.geometry.coordinates[0] });
    if (!d._links.next) break;
  }
  writeFileSync(file, JSON.stringify(out));
  return out;
}

// ---------------------------------------------------------------- photo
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
async function pixel(x: number, y: number): Promise<[number, number, number]> {
  const i = Math.floor(x / TILE), j = Math.floor(y / TILE), b = await photo(i, j), n = TILE * PX;
  const u = Math.min(n - 1, Math.floor((x - i * TILE) * PX)), v = Math.min(n - 1, Math.floor(((j + 1) * TILE - y) * PX)), o = (v * n + u) * 3;
  return [b[o], b[o + 1], b[o + 2]];
}

// ---------------------------------------------------------------- streets
interface Street { a: P2; b: P2; oneway: number }
function streets(): Street[] {
  const dir = 'public/data/extracts/amsterdam/own-ground-osm-v1/cells', out: Street[] = [], pad = 60;
  const [x0, y0, x1, y1] = box, near = (p: P2) => p[0] > x0 - pad && p[0] < x1 + pad && p[1] > y0 - pad && p[1] < y1 + pad;
  const [west, south] = rdToLngLat(x0 - 200, y0 - 200), [east, north] = rdToLngLat(x1 + 200, y1 + 200);
  for (const f of readdirSync(dir)) {
    const cell = JSON.parse(gunzipSync(readFileSync(`${dir}/${f}`)).toString());
    for (const w of cell.ways) {
      if (!/^(trunk|primary|secondary|tertiary|unclassified|residential|living_street|service|busway)/.test(w.tags.highway ?? '')) continue;
      if (!w.g.some((p: P2) => p[0] > west && p[0] < east && p[1] > south && p[1] < north)) continue;
      const g = (w.g as P2[]).map(p => lngLatToRd(p[0], p[1]) as P2), oneway = w.tags.oneway === 'yes' ? 1 : w.tags.oneway === '-1' ? -1 : 0;
      for (let k = 1; k < g.length; k++) if (near(g[k]) || near(g[k - 1])) out.push({ a: g[k - 1], b: g[k], oneway });
    }
  }
  if (!out.length) throw new Error('no streets near the bays: the cars would face at random');
  return out;
}

// The game's own ground, which can be older than the bay register: a car never stands on a raised pavement.
const ROADS = 'public/data/extracts/amsterdam/roads-v1/cells-v3', cells = new Map<string, DecodedRoadCell | null>();
function onPavement(p: P2): boolean {
  const key = `${Math.floor(p[0] / 1000)}_${Math.floor(p[1] / 1000)}`;
  // A polygon is filed in the cell of its interior point: a neighbour's may reach over the edge.
  const [i, j] = key.split('_').map(Number), hits: string[] = [];
  for (const di of [0, -1, 1]) for (const dj of [0, -1, 1]) {
    const k = `${i + di}_${j + dj}`;
    if (!cells.has(k)) { const f = `${ROADS}/${k}.json.gz`; cells.set(k, existsSync(f) ? decodeRoadCell(JSON.parse(gunzipSync(readFileSync(f)).toString())) : null); }
    for (const s of cells.get(k)?.surfaces ?? []) if (s.h === 0 && inPolygon(p, s.rings as P2[][])) hits.push(s.c);
  }
  return hits.length > 0 && hits.every(c => ['foot', 'pedestrian', 'square', 'island', 'berm', 'verge', 'driveway'].includes(c));
}

const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b); return s[s.length >> 1] ?? 0; };
const mid3 = (c: number[][]) => [0, 1, 2].map(k => median(c.map(p => p[k]))) as [number, number, number];
const luma = (c: number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

const all = await bays(), roads = streets(), cars: ParkedCar[] = [], tally: Record<string, number> = {}, sheet: { at: P2; u: P2; text: string }[] = [], looks: Record<string, unknown>[] = [];
for (const bay of all) {
  const r = bay.ring.slice(0, -1), c: P2 = [r.reduce((s, p) => s + p[0], 0) / r.length, r.reduce((s, p) => s + p[1], 0) / r.length];
  if (c[0] < box[0] || c[0] >= box[2] || c[1] < box[1] || c[1] >= box[3]) continue;
  let long: P2 = [1, 0], len = 0;
  for (let k = 0; k < r.length; k++) { const p = r[k], q = r[(k + 1) % r.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > len) { len = l; long = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; } }
  const across: P2 = [-long[1], long[0]], span = (d: P2) => { const v = r.map(p => p[0] * d[0] + p[1] * d[1]); return Math.max(...v) - Math.min(...v); };
  const L = span(long), W = span(across);
  // Not a car's bay: motorcycle boxes, coach strips drawn as one.
  if (L < 3.6 || W < 1.5 || L > 9) { tally.odd = (tally.odd ?? 0) + 1; continue; }
  // The street it belongs to, and which way it lies.
  let best = Infinity, road: Street | null = null, foot: P2 = c;
  for (const s of roads) {
    const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], t = Math.max(0, Math.min(1, ((c[0] - s.a[0]) * dx + (c[1] - s.a[1]) * dy) / (dx * dx + dy * dy || 1)));
    const p: P2 = [s.a[0] + dx * t, s.a[1] + dy * t], d = Math.hypot(p[0] - c[0], p[1] - c[1]);
    if (d < best) { best = d; road = s; foot = p; }
  }
  const toRoad = [(foot[0] - c[0]) * across[0] + (foot[1] - c[1]) * across[1], (foot[0] - c[0]) * long[0] + (foot[1] - c[1]) * long[1]];
  const parallel = Math.abs(toRoad[0]) >= Math.abs(toRoad[1]);
  let nose: P2 = long;
  if (road && best < 25) {
    if (parallel) {
      const dx = road.b[0] - road.a[0], dy = road.b[1] - road.a[1], along = Math.sign(long[0] * dx + long[1] * dy) || 1;
      // One way: with the traffic. Two ways: the road on the driver's left.
      const s = road.oneway ? along * road.oneway : Math.sign(toRoad[0]) || 1;
      nose = [long[0] * s, long[1] * s];
    } else {
      // Nose in, three times out of four.
      const s = (Math.sign(toRoad[1]) || 1) * (seeded(bay.id, 2) < 0.75 ? -1 : 1);
      nose = [long[0] * s, long[1] * s];
    }
  }
  const px: number[][] = [], beside: [number[][], number[][]] = [[], []];
  for (let u = -0.36; u <= 0.361; u += 0.045) for (let v = -0.3; v <= 0.301; v += 0.1) px.push(await pixel(c[0] + long[0] * u * L + across[0] * v * W, c[1] + long[1] * u * L + across[1] * v * W));
  const side = parallel ? Math.sign(toRoad[0]) || 1 : 0, end = parallel ? 0 : Math.sign(toRoad[1]) || 1;
  for (const [n, sign] of [[0, 1], [1, -1]] as const) for (let k = -0.4; k <= 0.41; k += 0.1) for (const o of [0.7, 1.1, 1.5]) beside[n].push(await pixel(
    c[0] + (parallel ? long[0] * k * L + across[0] * sign * side * (W / 2 + o) : across[0] * k * W + long[0] * sign * end * (L / 2 + o)),
    c[1] + (parallel ? long[1] * k * L + across[1] * sign * side * (W / 2 + o) : across[1] * k * W + long[1] * sign * end * (L / 2 + o))));
  const lums = px.map(luma), mean = lums.reduce((s, v) => s + v, 0) / lums.length, sd = Math.sqrt(lums.reduce((s, v) => s + (v - mean) ** 2, 0) / lums.length);
  const bright = [...px].sort((a, b) => luma(b) - luma(a)).slice(Math.floor(px.length * 0.15), Math.floor(px.length * 0.5));
  const look = { mid: mid3(px), bright: mid3(bright), sd: Math.round(sd * 10) / 10, road: mid3(beside[0]), far: mid3(beside[1]) }, read = readBay(look);
  const empty = read.seen ? !read.car : seeded(bay.id, 6) >= GUESS_FULL, paint = read.paint ?? guessPaint(bay.id);
  looks.push({ id: bay.id, ...look, ...read });
  sheet.push({ at: c, u: long, text: (empty ? 'empty' : paint) + (read.seen ? '' : '?') });
  const word = empty ? 'empty' : paint; tally[word] = (tally[word] ?? 0) + 1; if (!read.seen) tally.guessed = (tally.guessed ?? 0) + 1;
  if (empty) continue;
  if (onPavement(toLocal(...rdToLngLat(c[0], c[1])) as P2)) { tally.pavement = (tally.pavement ?? 0) + 1; continue; }
  const model = bodyFor(bay.id, L), dl = (seeded(bay.id, 3) - 0.5) * Math.min(0.6, Math.max(0, L - 4.4)), dw = (seeded(bay.id, 4) - 0.5) * 0.16;
  const p = rdToLngLat(c[0] + long[0] * dl + across[0] * dw, c[1] + long[1] * dl + across[1] * dw), q = rdToLngLat(c[0] + nose[0], c[1] + nose[1]), o = rdToLngLat(c[0], c[1]);
  const a = toLocal(o[0], o[1]), b = toLocal(q[0], q[1]);
  cars.push({ model, paint, lng: p[0], lat: p[1], yaw: Math.atan2(b[1] - a[1], b[0] - a[0]) + (seeded(bay.id, 5) - 0.5) * 0.05 });
}
mkdirSync(OUT, { recursive: true });
const tiles = encodeTiles(cars);
for (const [k, t] of tiles) writeFileSync(`${OUT}/${k}.json`, JSON.stringify(t));
writeFileSync(`${OUT}/index.json`, JSON.stringify({ version: 1, tiles: [...tiles.keys()].sort(), cars: cars.length, attribution: 'Parkeervakken © Gemeente Amsterdam; luchtfoto © Beeldmateriaal.nl (CC BY 4.0)', photo: 'Actueel_orthoHR' }));
writeFileSync(`${RAW}/looks.json`, JSON.stringify(looks));
console.log(`${all.length} bays, ${cars.length} cars, ${tiles.size} tiles`, tally);

if (argOf('--sheet')) {
  const pick = sheet.filter((_, i) => i % Math.max(1, Math.floor(sheet.length / 98)) === 0).slice(0, 98), cw = 110, ch = 150, comps: any[] = [];
  for (let i = 0; i < pick.length; i++) {
    const { at, u, text } = pick[i], w = 44, h = 62, buf = Buffer.alloc(w * h * 3), v: P2 = [-u[1], u[0]];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = (x - w / 2) * 0.1, t = (h / 2 - y) * 0.11; const q = await pixel(at[0] + v[0] * s + u[0] * t, at[1] + v[1] * s + u[1] * t); buf.set(q, (y * w + x) * 3); }
    comps.push({ input: await sharp(buf, { raw: { width: w, height: h, channels: 3 } }).resize(cw - 8, ch - 24).png().toBuffer(), left: i % 14 * cw + 4, top: Math.floor(i / 14) * ch + 18 });
    comps.push({ input: Buffer.from(`<svg width="${cw}" height="16"><text x="4" y="13" font-size="13" font-family="sans-serif">${text}</text></svg>`), left: i % 14 * cw, top: Math.floor(i / 14) * ch });
  }
  await sharp({ create: { width: 14 * cw, height: 7 * ch, channels: 3, background: '#fff' } }).composite(comps).jpeg({ quality: 88 }).toFile(argOf('--sheet')!);
}
