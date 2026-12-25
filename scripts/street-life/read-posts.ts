// Where the bollards along the kerbs stand, from the city's street panoramas (lane street-realism, 2026-12-23). No register
// has them. Every place on the ground is tried in all the newest photos round it (streetPosts/postScan.ts):
//
//   npx tsx scripts/street-life/read-posts.ts [--cells 0_0] [--shard 0/3] [--within 5000]
//
// Per ground cell: artifacts/street-life/posts/<cell>.json, the likely places [x, y, score %], and <cell>.png, for each the
// two photos it rests on, PATCH_W by PATCH_H each side by side, COLUMNS places to a row, for post-model.py to judge.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import sharp from 'sharp';
import { decodeRoadCell } from '../../src/canalRecall/ownGround/roadCells.ts';
import { lngLatToRd } from '../../src/canalRecall/rdCoordinates.ts';
import { fromLocal, toLocal } from '../../src/canalRecall/terraces/extract.ts';
import { EYE_M, FAR_M, scorePlace, type GreyPano, type Sight } from '../../src/canalRecall/streetPosts/postScan.ts';
import { captureYear, listPanosNear } from '../panoramas/pick.ts';
import { wallsAt } from './walls.ts';

type P2 = readonly [number, number];
const argOf = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const CELL = 1000, BLOCK = 50, STEP = 0.12, ROADS = 'public/data/extracts/amsterdam/roads-v1/cells-v3', OUT = 'artifacts/street-life/posts';
const SPACING_M = 3.5, OFF_WALL_M = 0.6, LIKELY = 0.64, APART_M = 0.8, JOBS = 14;
export const PATCH_W = 36, PATCH_H = 64, PATCH_PER_M = 36, PATCH_FOOT_M = 0.4, COLUMNS = 20;

/** Kept in grey, with the picture as it came for the cut-outs. */
interface Pano extends GreyPano { file: Buffer }
let busy = 0; const waiting: (() => void)[] = [];
/** At most JOBS photos are fetched at a time, first come first served. */
async function load(url: string, rd: P2): Promise<Pano | null> {
  if (busy >= JOBS) await new Promise<void>(f => waiting.push(f));
  busy++;
  try { return await fetchPano(url, rd); } finally { busy--; waiting.shift()?.(); }
}
async function fetchPano(url: string, rd: P2): Promise<Pano | null> {
  for (let t = 0; t < 4; t++) {
    const r = await fetch(url).catch(() => null);
    if (r?.ok) {
      const file = Buffer.from(await r.arrayBuffer()), { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true }), grey = new Uint8Array(info.width * info.height);
      for (let i = 0; i < grey.length; i++) grey[i] = (data[i * 3] * 3 + data[i * 3 + 1] * 6 + data[i * 3 + 2]) / 10;
      return { data: grey, file, w: info.width, h: info.height, rd };
    }
    await new Promise(f => setTimeout(f, 1500 * 2 ** t));
  }
  return null;
}
/** The places near the edge of a carriageway, bay or cycle path, where the city sets its posts. */
const KERB_M = 1.6;
function kerbs(x0: number, y0: number, n: number): Uint8Array {
  const near = new Uint8Array(n * n), m = Math.ceil(KERB_M / STEP);
  for (const key of new Set([0, 1].flatMap(u => [0, 1].map(v => `${Math.floor((x0 - 2 + u * (BLOCK + 4)) / CELL)}_${Math.floor((y0 - 2 + v * (BLOCK + 4)) / CELL)}`)))) for (const { rings, box } of roadsOf(key)) {
    if (box[0] > x0 + BLOCK + KERB_M || box[2] < x0 - KERB_M || box[1] > y0 + BLOCK + KERB_M || box[3] < y0 - KERB_M) continue;
    for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const l = Math.hypot(r[i][0] - r[j][0], r[i][1] - r[j][1]);
      for (let t = 0; t <= l; t += 0.4) { const ci = Math.floor((r[j][0] + (r[i][0] - r[j][0]) * t / (l || 1) - x0) / STEP), cj = Math.floor((r[j][1] + (r[i][1] - r[j][1]) * t / (l || 1) - y0) / STEP); if (ci < -m || cj < -m || ci >= n + m || cj >= n + m) continue; for (let dj = -m; dj <= m; dj++) for (let di = -m; di <= m; di++) if (di * di + dj * dj <= m * m && ci + di >= 0 && cj + dj >= 0 && ci + di < n && cj + dj < n) near[(cj + dj) * n + ci + di] = 1; }
    }
  }
  return near;
}
const roads = new Map<string, { rings: P2[][]; box: number[] }[]>();
function roadsOf(key: string): { rings: P2[][]; box: number[] }[] {
  let l = roads.get(key); if (l) return l;
  const f = `${ROADS}/${key}.json.gz`;
  l = (existsSync(f) ? decodeRoadCell(JSON.parse(gunzipSync(readFileSync(f)).toString())).surfaces : []).filter(s => s?.rings[0]?.length && (s.c === 'carriage' || s.c === 'parking' || s.c === 'cycle')).map(s => { const xs = s.rings[0].map(p => p[0]), ys = s.rings[0].map(p => p[1]); return { rings: s.rings as unknown as P2[][], box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }; });
  roads.set(key, l); return l;
}
/** Whether a place is in a building, right against its wall, or away from any kerb. */
function blocker(x0: number, y0: number): (x: number, y: number) => boolean {
  const rings = new Set<P2[]>(), n = Math.round(BLOCK / STEP), bad = new Uint8Array(n * n);
  for (const u of [0, 0.5, 1]) for (const v of [0, 0.5, 1]) { const g = fromLocal(x0 + u * BLOCK, y0 + v * BLOCK); try { for (const r of wallsAt(g[0], g[1])) rings.add(r); } catch { /* no buildings there */ } }
  const near = [...rings].filter(r => r.some(p => p[0] > x0 - 40 && p[0] < x0 + BLOCK + 40 && p[1] > y0 - 40 && p[1] < y0 + BLOCK + 40));
  for (const r of near) {
    for (let j = 0; j < n; j++) { const y = y0 + (j + 0.5) * STEP, cut: number[] = []; for (let i = 0; i + 1 < r.length; i++) if (r[i][1] > y !== r[i + 1][1] > y) cut.push((r[i + 1][0] - r[i][0]) * (y - r[i][1]) / (r[i + 1][1] - r[i][1]) + r[i][0]); cut.sort((a, b) => a - b); for (let k = 0; k + 1 < cut.length; k += 2) for (let i = Math.max(0, Math.ceil((cut[k] - x0) / STEP - 0.5)); i < Math.min(n, (cut[k + 1] - x0) / STEP - 0.5); i++) bad[j * n + i] = 1; }
    for (let k = 0; k + 1 < r.length; k++) { const l = Math.hypot(r[k + 1][0] - r[k][0], r[k + 1][1] - r[k][1]); for (let t = 0; t <= l; t += 0.2) { const x = r[k][0] + (r[k + 1][0] - r[k][0]) * t / (l || 1), y = r[k][1] + (r[k + 1][1] - r[k][1]) * t / (l || 1), m = Math.ceil(OFF_WALL_M / STEP), ci = Math.floor((x - x0) / STEP), cj = Math.floor((y - y0) / STEP); if (ci < -m || cj < -m || ci > n + m || cj > n + m) continue; for (let dj = -m; dj <= m; dj++) for (let di = -m; di <= m; di++) if (di * di + dj * dj <= m * m && ci + di >= 0 && cj + dj >= 0 && ci + di < n && cj + dj < n) bad[(cj + dj) * n + ci + di] = 1; } }
  }
  const kerb = kerbs(x0, y0, n); for (let i = 0; i < bad.length; i++) if (!kerb[i]) bad[i] = 1;
  return (x, y) => bad[Math.floor((y - y0) / STEP) * n + Math.floor((x - x0) / STEP)] === 1;
}
function patch(p: Pano, rgb: Buffer, s: Sight, out: Buffer, width: number, left: number, top: number): void {
  for (let x = 0; x < PATCH_W; x++) {
    const side = (x + 0.5 - PATCH_W / 2) / PATCH_PER_M, a = s.angle + Math.atan2(side, s.d), d = Math.hypot(s.d, side), X = ((Math.floor((a / (2 * Math.PI) + 0.5) * p.w) % p.w) + p.w) % p.w;
    for (let y = 0; y < PATCH_H; y++) { const z = (PATCH_H - y - 0.5) / PATCH_PER_M - PATCH_FOOT_M, from = (Math.floor((0.5 - Math.atan2(z - EYE_M, d) / Math.PI) * p.h) * p.w + X) * 3; rgb.copy(out, ((top + y) * width + left + x) * 3, from, from + 3); }
  }
}
async function readCell(key: string): Promise<void> {
  const t0 = performance.now(), [ci, cj] = key.split('_').map(Number), list = new Map<string, any>();
  await Promise.all([0, 1, 2, 3].map(async r => { for (let q = r * 4; q < r * 4 + 4; q++) { const g = fromLocal((ci + (q % 4 + 0.5) / 4) * CELL, (cj + (r + 0.5) / 4) * CELL); for (const p of await listPanosNear([g[0], g[1]], 190, { timestampAfter: '2023-01-01' })) if ((p.surface_type ?? 'L') === 'L') list.set(p.pano_id, p); } }));
  const taken: { url: string; here: P2; rd: P2 }[] = [], bins = new Map<string, number[]>();
  for (const p of [...list.values()].sort((a, b) => captureYear(b) - captureYear(a) || (a.pano_id < b.pano_id ? -1 : 1))) {
    const [lng, lat] = p.geometry.coordinates, here = toLocal(lng, lat) as P2, u = Math.floor(here[0] / 10), v = Math.floor(here[1] / 10); let free = true;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (bins.get(`${u + i},${v + j}`)?.some(k => Math.hypot(taken[k].here[0] - here[0], taken[k].here[1] - here[1]) < SPACING_M)) free = false;
    if (!free) continue;
    const k = `${u},${v}`; bins.set(k, [...bins.get(k) ?? [], taken.length]); taken.push({ url: p._links.equirectangular_small.href, here, rd: lngLatToRd(lng, lat) as unknown as P2 });
  }
  console.log(`${key}: ${taken.length} panoramas to read, listed in ${((performance.now() - t0) / 1000).toFixed(0)} s`);
  const found: { x: number; y: number; s: number; cut: Buffer }[] = [], held = new Map<number, Promise<Pano | null>>(), n = CELL / BLOCK;
  for (let bj = 0; bj < n; bj++) {
    // Row by row, so a photo is kept only while the blocks round it are done.
    const y0 = cj * CELL + bj * BLOCK;
    for (const k of [...held.keys()]) if (taken[k].here[1] < y0 - FAR_M) held.delete(k);
    // This row and the next are fetched while the first is read.
    const from = taken.map((c, k) => ({ c, k })).filter(({ c, k }) => !held.has(k) && c.here[1] > y0 - FAR_M && c.here[1] < y0 + 2 * BLOCK + FAR_M).sort((a, b) => Math.floor((a.c.here[1] - y0) / (BLOCK + FAR_M)) - Math.floor((b.c.here[1] - y0) / (BLOCK + FAR_M)) || a.c.here[0] - b.c.here[0]);
    for (const { c, k } of from) held.set(k, load(c.url, c.rd));
    for (let bi = 0; bi < n; bi++) {
      const x0 = ci * CELL + bi * BLOCK, mine = taken.map((c, k) => ({ c, k })).filter(({ c }) => c.here[0] > x0 - FAR_M && c.here[0] < x0 + BLOCK + FAR_M && c.here[1] > y0 - FAR_M && c.here[1] < y0 + BLOCK + FAR_M);
      if (mine.length < 2) continue;
      const panos = (await Promise.all(mine.map(async ({ c, k }) => ({ here: c.here, p: await held.get(k)! })))).filter((q): q is { here: P2; p: Pano } => !!q.p), bad = blocker(x0, y0), likely: { x: number; y: number; s: number; near: Pano[]; sights: [Sight, Sight] }[] = [];
      const SUB = 5;
      for (let sy = 0; sy < BLOCK; sy += SUB) for (let sx = 0; sx < BLOCK; sx += SUB) {
        const near = panos.filter(q => Math.hypot(q.here[0] - x0 - sx - SUB / 2, q.here[1] - y0 - sy - SUB / 2) < FAR_M + SUB).map(q => q.p); if (near.length < 2) continue;
        const o = fromLocal(x0 + sx, y0 + sy), ex = fromLocal(x0 + sx + SUB, y0 + sy), ey = fromLocal(x0 + sx, y0 + sy + SUB), r0 = lngLatToRd(o[0], o[1]), rx = lngLatToRd(ex[0], ex[1]), ry = lngLatToRd(ey[0], ey[1]);
        for (let y = STEP / 2; y < SUB; y += STEP) for (let x = STEP / 2; x < SUB; x += STEP) {
          if (bad(x0 + sx + x, y0 + sy + y)) continue;
          const u = x / SUB, v = y / SUB, hit = scorePlace([r0[0] + (rx[0] - r0[0]) * u + (ry[0] - r0[0]) * v, r0[1] + (rx[1] - r0[1]) * u + (ry[1] - r0[1]) * v], near);
          if (hit && hit.score >= LIKELY) likely.push({ x: x0 + sx + x, y: y0 + sy + y, s: hit.score, near, sights: hit.sights });
        }
      }
      likely.sort((a, b) => b.s - a.s); const kept: typeof likely = [];
      for (const l of likely) if (kept.every(k => Math.hypot(k.x - l.x, k.y - l.y) >= APART_M)) kept.push(l);
      const byPano = new Map<Pano, { s: Sight; cut: Buffer; i: number }[]>();
      for (const l of kept) {
        const cut = Buffer.alloc(PATCH_W * 2 * PATCH_H * 3); found.push({ x: l.x, y: l.y, s: l.s, cut });
        l.sights.forEach((s, i) => { const p = l.near[s.pano], q = byPano.get(p); if (q) q.push({ s, cut, i }); else byPano.set(p, [{ s, cut, i }]); });
      }
      for (const [p, cuts] of byPano) { const rgb = await sharp(p.file).removeAlpha().raw().toBuffer(); for (const { s, cut, i } of cuts) patch(p, rgb, s, cut, PATCH_W * 2, i * PATCH_W, 0); }
    }
  }
  const rows = Math.max(1, Math.ceil(found.length / COLUMNS)), width = COLUMNS * PATCH_W * 2, sheet = Buffer.alloc(width * rows * PATCH_H * 3);
  found.forEach((f, i) => { for (let y = 0; y < PATCH_H; y++) f.cut.copy(sheet, ((Math.floor(i / COLUMNS) * PATCH_H + y) * width + (i % COLUMNS) * PATCH_W * 2) * 3, y * PATCH_W * 6, (y + 1) * PATCH_W * 6); });
  mkdirSync(OUT, { recursive: true });
  await sharp(sheet, { raw: { width, height: rows * PATCH_H, channels: 3 } }).png().toFile(`${OUT}/${key}.png`);
  writeFileSync(`${OUT}/${key}.json`, JSON.stringify({ version: 1, key, panos: taken.length, places: found.map(f => [+f.x.toFixed(2), +f.y.toFixed(2), Math.round(f.s * 100)]) }));
  console.log(`${key}: ${taken.length} panoramas, ${found.length} likely posts, ${((performance.now() - t0) / 1000).toFixed(0)} s`);
}
const only = argOf('--cells')?.split(','), within = Number(argOf('--within') ?? Infinity), [mine, of] = (argOf('--shard') ?? '0/1').split('/').map(Number);
const keys = readdirSync(ROADS).filter(f => /^-?\d+_-?\d+\.json\.gz$/.test(f)).map(f => f.slice(0, -8)).map(k => { const [i, j] = k.split('_').map(Number); return { k, d: Math.hypot((i + 0.5) * CELL, (j + 0.5) * CELL) }; }).filter(q => (only ? only.includes(q.k) : q.d < within)).sort((a, b) => a.d - b.d).filter((_, i) => i % of === mine);
for (const { k } of keys) if (only || !existsSync(`${OUT}/${k}.json`)) await readCell(k);
