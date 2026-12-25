// Which plants grow against which house front, in their own outline, from the city's street panoramas (lane
// street-realism, 2026-12-23).
//
//   npx tsx scripts/street-life/read-fronts.ts [--cells 0_0,0_1] [--shard 0/3] [--within 5000] [--sheet out.jpg]
//
// Every stretch of wall a camera sees is laid flat from the two best of the newest panoramas that look at it from
// different sides; src/canalRecall/frontGreens/frontMask.ts keeps the leaves both agree on. Writes one file per ground
// cell to artifacts/street-life/front-masks; --sheet draws both photos and the leaves of a cell instead.
//
// Green paint, shelves behind glass and mirrored trees pass that test too, so each find is also pictured, four views of
// 8 by 6.5 m to a file in artifacts/street-life/front-views/<cell>, for plant-model.py to say which are plants.
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import sharp from 'sharp';
import { lngLatToRd } from '../../src/canalRecall/rdCoordinates.ts';
import { fromLocal, toLocal } from '../../src/canalRecall/terraces/extract.ts';
import { agreed, CELL_M, isLeaf, PER, plantsOf, ROWS, STEP_M } from '../../src/canalRecall/frontGreens/frontMask.ts';
import { captureYear, listPanosNear } from '../panoramas/pick.ts';
import { wallsAt } from './walls.ts';

type P2 = readonly [number, number];
const argOf = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const CELL = 1000, ROADS = 'public/data/extracts/amsterdam/roads-v1/cells-v3', READ = 'artifacts/street-life/front-masks';
const EYE_M = 2.44, NEAR_M = 2.5, FAR_M = 13, SPACING_M = 5, PIECE = 10, MIN_COS = 0.45, OFF_WALL_M = 0.25, OTHER_SIDE = Math.cos(10 * Math.PI / 180), JOBS = 10;
/** One front with plants: its foot from a to b (local metres, the street on the right going from a to b), and per plant its cells [column, row, r, g, b, texture %]. */
export interface GreenFront { a: P2; b: P2; plants: number[][][]; /** Views of it: number in the cell's list, metres along the front of its middle, first and last column it speaks for. */ views: [number, number, number, number][] }
export interface FrontMasks { version: 1; key: string; panos: number; metres: number; fronts: GreenFront[] }

/** A view: pixels per metre, its size, and what it covers from side to side. Four go in one file of VIEWS_PX square. */
const VIEW_PER_M = 32, VIEW_W = 256, VIEW_H = 208, VIEWS_PX = 512, VIEW_COVERS_M = 6;
/** Texture under which a find is surely paint, so no picture is taken. */
export const SMOOTH = 7;

interface Seg { a: P2; b: P2 }
const BIN = 10;
/** The walls round a cell, binned; each ring's edges run with the outside on the right. */
function wallsOf(key: string): { segs: Seg[]; near: (x: number, y: number) => readonly Seg[] } {
  const [ci, cj] = key.split('_').map(Number), rings = new Set<P2[]>(), segs: Seg[] = [], bins = new Map<string, Seg[]>();
  for (let u = -0.05; u <= 1.06; u += 0.1) for (let v = -0.05; v <= 1.06; v += 0.1) { const g = fromLocal((ci + u) * CELL, (cj + v) * CELL); try { for (const r of wallsAt(g[0], g[1])) rings.add(r); } catch { /* no building tile there */ } }
  for (const r of rings) {
    let area = 0; for (let i = 0; i + 1 < r.length; i++) area += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1];
    for (let i = 0; i + 1 < r.length; i++) {
      const s: Seg = area > 0 ? { a: r[i], b: r[i + 1] } : { a: r[i + 1], b: r[i] }, l = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
      if (l < 0.05 || Math.floor(s.a[0] / CELL + 0.05) < ci - 1 || s.a[0] > (ci + 1.05) * CELL || s.a[0] < (ci - 0.05) * CELL || s.a[1] > (cj + 1.05) * CELL || s.a[1] < (cj - 0.05) * CELL) continue;
      segs.push(s); const at = new Set<string>();
      for (let t = 0; t <= l; t += BIN / 4) at.add(`${Math.floor((s.a[0] + (s.b[0] - s.a[0]) * t / l) / BIN)},${Math.floor((s.a[1] + (s.b[1] - s.a[1]) * t / l) / BIN)}`);
      at.add(`${Math.floor(s.b[0] / BIN)},${Math.floor(s.b[1] / BIN)}`);
      for (const k of at) { const q = bins.get(k); if (q) q.push(s); else bins.set(k, [s]); }
    }
  }
  const none: Seg[] = [];
  return { segs, near: (x, y) => bins.get(`${Math.floor(x / BIN)},${Math.floor(y / BIN)}`) ?? none };
}
/** Whether nothing stands between the camera and a point of the wall (0.6 m short of it). */
function clear(from: P2, to: P2, near: ReturnType<typeof wallsOf>['near']): boolean {
  const dx = to[0] - from[0], dy = to[1] - from[1], d = Math.hypot(dx, dy), done = new Set<Seg>(), stop = 1 - 0.6 / d;
  for (let t = 0; t <= d + BIN / 4; t += BIN / 4) for (const s of near(from[0] + dx * Math.min(1, t / d), from[1] + dy * Math.min(1, t / d))) {
    if (done.has(s)) continue; done.add(s);
    const ex = s.b[0] - s.a[0], ey = s.b[1] - s.a[1], den = dx * ey - dy * ex; if (Math.abs(den) < 1e-9) continue;
    const wx = s.a[0] - from[0], wy = s.a[1] - from[1], a = (wx * ey - wy * ex) / den, b = (wx * dy - wy * dx) / den;
    if (a > 0.02 && a < stop && b >= 0 && b <= 1) return false;
  }
  return true;
}

interface Photo { data: Buffer; w: number; h: number; red: number; blue: number }
let bytes = 0;
async function photo(url: string, keep: string): Promise<Photo | null> {
  for (let t = 0; t < 4; t++) {
    const r = await fetch(url).catch(() => null);
    if (r?.ok) {
      const b = Buffer.from(await r.arrayBuffer()); bytes += b.length; writeFileSync(keep, b);
      const { data, info } = await sharp(b).removeAlpha().raw().toBuffer({ resolveWithObject: true }), red: number[] = [], blue: number[] = [];
      // The street round the camera is grey or brown: its middle tells the camera's cast.
      for (let a = 0; a < 360; a += 3) for (let d = 3; d < 6; d += 0.5) { const k = (Math.floor((0.5 + Math.atan2(EYE_M, d) / Math.PI) * info.height) * info.width + Math.floor(a / 360 * info.width)) * 3, l = (data[k] + data[k + 1] + data[k + 2]) / 3; if (l > 25 && l < 235) { red.push(data[k] / data[k + 1]); blue.push(data[k + 2] / data[k + 1]); } }
      const fix = (v: number[], to: number) => v.length ? Math.min(1.25, Math.max(0.8, to / v.sort((p, q) => p - q)[v.length >> 1])) : 1;
      return { data, w: info.width, h: info.height, red: fix(red, 1.03), blue: fix(blue, 0.96) };
    }
    await new Promise(f => setTimeout(f, 1500 * 2 ** t));
  }
  return null;
}

/** The finds of a cell as the camera saw them, laid flat on the wall: files of four, in the order of the list. */
async function drawViews(key: string, views: readonly { f: Front; mid: number; cam: number }[], camera: (c: number) => { file: string; rd: P2 }): Promise<void> {
  const dir = `artifacts/street-life/front-views/${key}`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const files = Array.from({ length: Math.ceil(views.length / 4) }, () => Buffer.alloc(VIEWS_PX * VIEWS_PX * 3)), byCam = new Map<number, number[]>();
  views.forEach((v, i) => { const l = byCam.get(v.cam); if (l) l.push(i); else byCam.set(v.cam, [i]); });
  for (const [c, list] of byCam) {
    const { file, rd } = camera(c); if (!existsSync(file)) continue;
    const { data, info } = await sharp(readFileSync(file)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    for (const i of list) {
      const { f: { a, b }, mid } = views[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l, out = files[i >> 2], left = (i & 1) * VIEW_W, top = ((i >> 1) & 1) * VIEW_W;
      for (let x = 0; x < VIEW_W; x++) {
        const t = mid + (x + 0.5 - VIEW_W / 2) / VIEW_PER_M, g = fromLocal(a[0] + dx * t + dy * OFF_WALL_M, a[1] + dy * t - dx * OFF_WALL_M), p = lngLatToRd(g[0], g[1]), ex = p[0] - rd[0], ey = p[1] - rd[1], d = Math.hypot(ex, ey), X = Math.floor((Math.atan2(ex, ey) / (2 * Math.PI) + 0.5) * info.width) % info.width;
        for (let y = 0; y < VIEW_H; y++) { const from = (Math.floor((0.5 - Math.atan2((VIEW_H - y - 0.5) / VIEW_PER_M - EYE_M, d) / Math.PI) * info.height) * info.width + X) * 3; data.copy(out, ((top + y) * VIEWS_PX + left + x) * 3, from, from + 3); }
      }
    }
  }
  await Promise.all(files.map((f, i) => sharp(f, { raw: { width: VIEWS_PX, height: VIEWS_PX, channels: 3 } }).jpeg({ quality: 92 }).toFile(`${dir}/${String(i).padStart(4, '0')}.jpg`)));
}

interface Front { a: P2; b: P2; n: number; masks: [Uint8Array, Uint8Array]; pics: [Uint8Array, Uint8Array] | null; sums: Float32Array; best: Int32Array }
async function readCell(key: string, sheet: string | null): Promise<FrontMasks> {
  const [ci, cj] = key.split('_').map(Number), walls = wallsOf(key), list = new Map<string, any>();
  // A query holds ten pages of 500, which a quarter of the old centre fills.
  for (let q = 0; q < 16; q++) { const g = fromLocal((ci + (q % 4 + 0.5) / 4) * CELL, (cj + (Math.floor(q / 4) + 0.5) / 4) * CELL); for (const p of await listPanosNear([g[0], g[1]], 185, { timestampAfter: '2023-01-01' })) if ((p.surface_type ?? 'L') === 'L') list.set(p.pano_id, p); }
  const cams = [...list.values()].map(p => { const [x, y] = p.geometry.coordinates; return { id: p.pano_id as string, url: p._links.equirectangular_small.href as string, year: captureYear(p), here: toLocal(x, y) as P2, rd: lngLatToRd(x, y) as unknown as P2 }; }).sort((a, b) => b.year - a.year || (a.id < b.id ? -1 : 1));
  const bins = new Map<string, number[]>(), taken: typeof cams = [], at = (x: number, y: number) => { const out: number[] = []; for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) out.push(...bins.get(`${Math.floor(x / FAR_M) + u},${Math.floor(y / FAR_M) + v}`) ?? []); return out; };
  for (const c of cams) if (at(...c.here as [number, number]).every(i => Math.hypot(taken[i].here[0] - c.here[0], taken[i].here[1] - c.here[1]) >= SPACING_M)) { const k = `${Math.floor(c.here[0] / FAR_M)},${Math.floor(c.here[1] / FAR_M)}`, l = bins.get(k); taken.push(c); if (l) l.push(taken.length - 1); else bins.set(k, [taken.length - 1]); }
  const jobs = new Map<number, { f: Front; side: 0 | 1; from: number; to: number }[]>(), fronts: Front[] = [];
  let metres = 0;
  for (const { a, b } of walls.segs) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), m: P2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (l < 1 || Math.floor(m[0] / CELL) !== ci || Math.floor(m[1] / CELL) !== cj) continue;
    const n = Math.floor(l / STEP_M), out: P2 = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; let f: Front | null = null;
    for (let i = 0; i < n; i += PIECE) {
      const t = Math.min(l, (i + PIECE / 2) * STEP_M), p: P2 = [a[0] + (b[0] - a[0]) * t / l, a[1] + (b[1] - a[1]) * t / l];
      const see = at(p[0], p[1]).map(c => { const dx = p[0] - taken[c].here[0], dy = p[1] - taken[c].here[1], d = Math.hypot(dx, dy); return { c, d, dir: [dx / d, dy / d] as P2, cos: -(dx * out[0] + dy * out[1]) / d }; })
        .filter(o => o.d > NEAR_M && o.d < FAR_M && o.cos > MIN_COS).sort((q, r) => r.cos / r.d - q.cos / q.d).filter(o => clear(taken[o.c].here, p, walls.near));
      const second = see.find(o => o !== see[0] && o.dir[0] * see[0].dir[0] + o.dir[1] * see[0].dir[1] < OTHER_SIDE);
      if (!second) continue;
      if (!f) { f = { a, b, n, masks: [new Uint8Array(n * ROWS), new Uint8Array(n * ROWS)], pics: sheet ? [new Uint8Array(n * ROWS * 3), new Uint8Array(n * ROWS * 3)] : null, sums: new Float32Array(Math.ceil(n / PER) * (ROWS / PER) * 5), best: new Int32Array(Math.ceil(n / PIECE)).fill(-1) }; fronts.push(f); }
      const to = Math.min(n, i + PIECE); f.best[i / PIECE] = see[0].c; metres += (to - i) * STEP_M;
      for (const [side, o] of [see[0], second].entries()) { const q = { f, side: side as 0 | 1, from: i, to }, j = jobs.get(o.c); if (j) j.push(q); else jobs.set(o.c, [q]); }
    }
  }
  const kept = mkdtempSync(`${tmpdir()}/fronts-`), todo = [...jobs]; let next = 0;
  await Promise.all(Array.from({ length: JOBS }, async () => {
    while (next < todo.length) {
      const [c, list_] = todo[next++], ph = await photo(taken[c].url, `${kept}/${c}.jpg`); if (!ph) continue;
      const { data, w, h: H } = ph;
      for (const { f, side, from, to } of list_) {
        const { a, b, n } = f, l = Math.hypot(b[0] - a[0], b[1] - a[1]), o: P2 = [(b[1] - a[1]) / l * OFF_WALL_M, -(b[0] - a[0]) / l * OFF_WALL_M];
        const rd = (t: number) => { const g = fromLocal(a[0] + (b[0] - a[0]) * t / l + o[0], a[1] + (b[1] - a[1]) * t / l + o[1]); return lngLatToRd(g[0], g[1]); };
        const p0 = rd(from * STEP_M), p1 = rd(to * STEP_M), cu = Math.ceil(n / PER);
        for (let i = from; i < to; i++) {
          const s = (i + 0.5 - from) / (to - from), dx = p0[0] + (p1[0] - p0[0]) * s - taken[c].rd[0], dy = p0[1] + (p1[1] - p0[1]) * s - taken[c].rd[1], d = Math.hypot(dx, dy), x = Math.floor((Math.atan2(dx, dy) / (2 * Math.PI) + 0.5) * w) % w;
          let was = -1;
          for (let h = 0; h < ROWS; h++) {
            const y = Math.floor((0.5 - Math.atan2((h + 0.5) * STEP_M - EYE_M, d) / Math.PI) * H), k = (y * w + x) * 3, r = data[k] * ph.red, g = data[k + 1], bl = data[k + 2] * ph.blue, lum = (r + g + bl) / 3;
            if (f.pics) { const q = (h * n + i) * 3; f.pics[side][q] = Math.min(255, r); f.pics[side][q + 1] = g; f.pics[side][q + 2] = Math.min(255, bl); }
            if (isLeaf(r, g, bl)) {
              f.masks[side][h * n + i] = 1;
              if (side === 0) { const q = (Math.floor(h / PER) * cu + Math.floor(i / PER)) * 5; f.sums[q]++; f.sums[q + 1] += r; f.sums[q + 2] += g; f.sums[q + 3] += bl; if (was >= 0) f.sums[q + 4] += Math.abs(lum - was) / lum; }
            }
            was = lum;
          }
        }
      }
    }
  }));
  const found: FrontMasks = { version: 1, key, panos: todo.length, metres: Math.round(metres), fronts: [] }, strips: { f: Front; mask: Uint8Array }[] = [], views: { f: Front; mid: number; cam: number }[] = [];
  for (const f of fronts) {
    const mask = agreed(f.masks[0], f.masks[1], f.n), cu = Math.ceil(f.n / PER), plants = plantsOf(mask, f.n);
    if (f.pics) strips.push({ f, mask });
    if (!plants.length) continue;
    const front: GreenFront = { a: f.a.map(v => +v.toFixed(2)) as unknown as P2, b: f.b.map(v => +v.toFixed(2)) as unknown as P2, views: [], plants: plants.map(p => p.cells.map(c => { const q = (c.z * cu + c.u) * 5, m = Math.max(1, f.sums[q]); return [c.u, c.z, Math.round(f.sums[q + 1] / m), Math.round(f.sums[q + 2] / m), Math.round(f.sums[q + 3] / m), Math.round(100 * f.sums[q + 4] / m)]; })) };
    found.fronts.push(front);
    const columns = [...new Set(front.plants.filter(p => p.map(c => c[5]).sort((v, w) => v - w)[p.length >> 1] >= SMOOTH).flatMap(p => p.map(c => c[0])))].sort((v, w) => v - w);
    for (let i = 0; i < columns.length;) {
      let j = i; while (j + 1 < columns.length && (columns[j + 1] - columns[i] + 1) * CELL_M <= VIEW_COVERS_M) j++;
      const mid = (columns[i] + columns[j] + 1) / 2 * CELL_M, piece = Math.floor(mid / STEP_M / PIECE), cam = [0, 1, -1, 2, -2, 3, -3, 4, -4].map(d => f.best[piece + d] ?? -1).find(c => c >= 0);
      if (cam !== undefined) { front.views.push([views.length, +mid.toFixed(2), columns[i], columns[j]]); views.push({ f, mid, cam }); }
      i = j + 1;
    }
  }
  if (!sheet) await drawViews(key, views, c => ({ file: `${kept}/${c}.jpg`, rd: taken[c].rd }));
  rmSync(kept, { recursive: true });
  if (sheet) {
    const W = 1800, SHOW = 72, bh = SHOW * 3 + 8, wide = strips.filter(s => s.f.n >= 30), total = wide.reduce((s, q) => s + q.f.n, 0), rows = Math.min(9, Math.ceil(total / W)), buf = Buffer.alloc(W * rows * bh * 3, 20); let X = 0;
    const from = Number(argOf('--from') ?? 0) * W;
    for (const { f, mask } of wide) for (let i = 0; i < f.n; i++, X++) {
      const at_ = X - from, r = Math.floor(at_ / W), x = at_ % W; if (at_ < 0 || r >= rows) continue;
      for (let h = 0; h < SHOW; h++) for (let v = 0; v < 3; v++) { const k = ((r * bh + v * (SHOW + 2) + SHOW - 1 - h) * W + x) * 3, q = (h * f.n + i) * 3, c = i === 0 ? [255, 0, 0] : v < 2 ? [f.pics![v][q], f.pics![v][q + 1], f.pics![v][q + 2]] : mask[q / 3] ? [80, 255, 60] : [30, 30, 30]; buf[k] = c[0]; buf[k + 1] = c[1]; buf[k + 2] = c[2]; }
    }
    await sharp(buf, { raw: { width: W, height: rows * bh, channels: 3 } }).jpeg({ quality: 88 }).toFile(sheet);
  }
  console.log(`${key}: ${todo.length} of ${cams.length} panoramas, ${Math.round(metres)} m of front, ${found.fronts.reduce((s, f) => s + f.plants.length, 0)} plants of ${Math.round(found.fronts.reduce((s, f) => s + f.plants.reduce((q, p) => q + p.length, 0), 0) * CELL_M * CELL_M)} m2, ${(bytes / 1e6).toFixed(0)} MB, ${(performance.now() / 1000).toFixed(0)} s`);
  return found;
}

if (process.argv[1]?.endsWith('read-fronts.ts')) {
  mkdirSync(READ, { recursive: true });
  const [shard, of] = (argOf('--shard') ?? '0/1').split('/').map(Number), within = Number(argOf('--within') ?? Infinity), far = (k: string) => { const [x, y] = k.split('_').map(Number); return Math.hypot(x + 0.5, y + 0.5) * CELL; };
  for (const key of (argOf('--cells')?.split(',') ?? readdirSync(ROADS).filter(f => f.endsWith('.json.gz')).map(f => f.slice(0, -8)).filter(k => far(k) <= within).sort((a, b) => far(a) - far(b))).filter((_, i) => i % of === shard)) {
    const to = `${READ}/${key}.json`;
    if (existsSync(to) && !argOf('--cells')) continue;
    const found = await readCell(key, argOf('--sheet'));
    if (!argOf('--sheet')) writeFileSync(to, JSON.stringify(found));
  }
}
