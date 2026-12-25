// What the city's street panoramas show of the ground (lane street-realism, 2026-12-23): the colour of every road, bay and
// pavement near a camera, and the cross-section of the edges of asphalt roads (some have a strip of brick there, too narrow
// for the aerial photo and in no register).
//
//   npx tsx scripts/street-life/read-ground-photos.ts [--cells 0_0,0_1] [--shard 0/4] [--within 5000] [--sheet out.jpg]
//
// One recent panorama every SPACING_M. Its image is north-aligned and level with the camera 2.44 m over the road, so the
// ground from NEAR_M (the survey car hides what is closer) to FAR_M can be laid flat. Writes one file per ground cell to
// artifacts/street-life/ground-photos; nothing is judged here, so thresholds can move without fetching a photo again.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import sharp from 'sharp';
import { decodeRoadCell, type DecodedRoadCell } from '../../src/canalRecall/ownGround/roadCells.ts';
import { decodePaving, surfaceKey } from '../../src/canalRecall/paving/looks.ts';
import { lngLatToRd } from '../../src/canalRecall/rdCoordinates.ts';
import { fromLocal, toLocal } from '../../src/canalRecall/terraces/extract.ts';
import { captureYear, listPanosNear } from '../panoramas/pick.ts';

type P2 = readonly [number, number];
type RGB = [number, number, number];
export interface GutterPiece { line: [P2, P2]; beside: string; pano: string; dist: number; /** Metres of the piece where the road's asphalt lies bare. */ bare: number; /** The asphalt there. */ asphalt: RGB; /** Per offset from OUT_M outside the edge to IN_M inside it, STEP_M apart: [redness, lightness] beside the asphalt's, in percent. */ row: [number, number][] }
export const OUT_M = 1, IN_M = 1.4, STEP_M = 0.05, PIECE_M = 8;
const EYE_M = 2.44, CELL = 1000, ROADS = 'public/data/extracts/amsterdam/roads-v1/cells-v3', PAVING = 'public/data/extracts/amsterdam/paving-v1/cells', READ = 'artifacts/street-life/ground-photos';
const argOf = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const json = (f: string) => JSON.parse(gunzipSync(readFileSync(f)).toString());
const rdOf = (p: P2): P2 => { const g = fromLocal(p[0], p[1]); return lngLatToRd(g[0], g[1]) as unknown as P2; };
const median = (v: number[]) => { v.sort((a, b) => a - b); return v[v.length >> 1]; };
const SKIP: ReadonlySet<string> = new Set(['carriage', 'tram', 'rail', 'water']);

interface Edge { a: P2; b: P2; /** 1: the road lies left of a to b. */ side: 1 | -1; beside: string }
interface Here { edges: Edge[]; /** The ground-level surface at a point of this cell or its neighbours. */ at: (x: number, y: number) => { c: string; key: number } | undefined }
function groundOf(key: string): Here {
  const cells: { key: string; cell: DecodedRoadCell }[] = [], [ci, cj] = key.split('_').map(Number);
  for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { const k = `${ci + u}_${cj + v}`, f = `${ROADS}/${k}.json.gz`; if (existsSync(f)) cells.push({ key: k, cell: decodeRoadCell(json(f)) }); }
  const own = cells.find(c => c.key === key)?.cell; if (!own) return { edges: [], at: () => undefined };
  const pf = `${PAVING}/${key}.json.gz`, looks = existsSync(pf) ? decodePaving(json(pf), own.surfaces) : new Map();
  const BIN = 25, bins = new Map<string, DecodedRoadCell['surfaces']>();
  for (const { cell } of cells) for (const s of cell.surfaces) {
    if (s.h !== 0) continue;
    const xs = s.rings[0].map(p => p[0]), ys = s.rings[0].map(p => p[1]);
    for (let u = Math.floor(Math.min(...xs) / BIN); u <= Math.floor(Math.max(...xs) / BIN); u++) for (let v = Math.floor(Math.min(...ys) / BIN); v <= Math.floor(Math.max(...ys) / BIN); v++) { const k = `${u},${v}`, l = bins.get(k); if (l) l.push(s); else bins.set(k, [s]); }
  }
  const surfaceAt = (x: number, y: number) => bins.get(`${Math.floor(x / BIN)},${Math.floor(y / BIN)}`)?.find(s => { let odd = false; for (const g of s.rings) for (let i = 0, j = g.length - 1; i < g.length; j = i++) if (g[i][1] > y !== g[j][1] > y && x < (g[j][0] - g[i][0]) * (y - g[i][1]) / (g[j][1] - g[i][1]) + g[i][0]) odd = !odd; return odd; }), classAt = (x: number, y: number) => surfaceAt(x, y)?.c, keys = new Map<object, number>();
  const out: Edge[] = [];
  own.surfaces.forEach((s, n) => {
    if (s.c !== 'carriage' || s.h !== 0) return;
    const bond = looks.get(n)?.bond;
    if (bond ? bond !== 'asphalt' : s.k !== 'asphalt') return;
    s.rings.forEach((ring, r) => {
      const area = ring.reduce((a, p, i) => { const q = ring[(i + 1) % ring.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0), side = ((area > 0) === (r === 0) ? 1 : -1) as 1 | -1;
      ring.forEach((p, i) => {
        const q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 1) return;
        const c = classAt((p[0] + q[0]) / 2 + (q[1] - p[1]) / l * 0.4 * side, (p[1] + q[1]) / 2 - (q[0] - p[0]) / l * 0.4 * side);
        if (c && SKIP.has(c)) return;
        const m = Math.max(1, Math.round(l / PIECE_M)), at = (t: number): P2 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
        for (let k = 0; k < m; k++) out.push({ a: at(k / m), b: at((k + 1) / m), side, beside: c ?? '' });
      });
    });
  });
  return { edges: out, at: (x, y) => { const s = surfaceAt(x, y); if (!s) return undefined; let k = keys.get(s); if (k === undefined) keys.set(s, k = surfaceKey(s.rings[0])); return { c: s.c, key: k }; } };
}

interface Photo { data: Buffer; w: number; h: number }
const photos = new Map<string, Promise<Photo | null>>();
let bytes = 0;
function photo(url: string): Promise<Photo | null> {
  let p = photos.get(url); if (p) return p;
  if (photos.size > 14) photos.delete(photos.keys().next().value!);
  photos.set(url, p = (async () => {
    for (let t = 0; t < 4; t++) {
      const r = await fetch(url).catch(() => null);
      if (r?.ok) { const b = Buffer.from(await r.arrayBuffer()); bytes += b.length; const { data, info } = await sharp(b).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return { data, w: info.width, h: info.height }; }
      await new Promise(f => setTimeout(f, 1500 * 2 ** t));
    }
    return null;
  })());
  return p;
}
const luma = (c: RGB) => (c[0] + c[1] + c[2]) / 3, redness = (c: RGB) => (c[0] - c[1]) / Math.max(20, luma(c));
/** The piece's cross-section against its own asphalt, from the places along it where 0.7 to 1.3 m into the road looks like bare asphalt (not a car, a shadow's edge or paint). */
export function section(rows: readonly RGB[][]): Pick<GutterPiece, 'bare' | 'asphalt' | 'row'> | null {
  const i0 = Math.round((OUT_M + 0.7) / STEP_M), i1 = Math.round((OUT_M + 1.3) / STEP_M);
  const flat = rows.map(r => { const in_ = r.slice(i0, i1 + 1), l = in_.map(luma), lo = Math.min(...l), hi = Math.max(...l), c = [0, 1, 2].map(k => median(in_.map(p => p[k]))) as RGB; return { r, c, ok: lo > 28 && hi < 235 && hi - lo < 0.45 * luma(c) && Math.max(...c) - Math.min(...c) < 0.22 * luma(c) + 6 }; }).filter(q => q.ok);
  if (flat.length < 8) return null;
  const l = median(flat.map(q => luma(q.c))), keep = flat.filter(q => Math.abs(luma(q.c) - l) < 0.35 * l);
  if (keep.length * STEP_M < 1.2) return null;
  return { bare: +(keep.length * STEP_M).toFixed(1), asphalt: [0, 1, 2].map(k => median(keep.map(q => q.c[k]))) as RGB, row: rows[0].map((_, o) => [Math.round(100 * median(keep.map(q => redness(q.r[o]) - redness(q.c)))), Math.round(100 * median(keep.map(q => luma(q.r[o]) / luma(q.c) - 1)))]) };
}
/** The ground at (dx, dy) RD metres from under the camera. */
function look(ph: Photo, dx: number, dy: number): RGB {
  const x = (Math.atan2(dx, dy) / (2 * Math.PI) + 0.5) * ph.w, y = (0.5 + Math.atan2(EYE_M, Math.hypot(dx, dy)) / Math.PI) * ph.h, k = (Math.min(ph.h - 1, Math.floor(y)) * ph.w + (Math.floor(x) + ph.w) % ph.w) * 3;
  return [ph.data[k], ph.data[k + 1], ph.data[k + 2]];
}

/** One surface as one panorama shows it: its key (surfaceKey), class, samples, median r g b, and the share of samples within a fifth of the median's lightness, in percent. */
export type SeenSurface = [key: number, cls: string, samples: number, r: number, g: number, b: number, even: number];
export interface GroundPhotos { version: 1; key: string; panos: { id: string; at: P2; seen: SeenSurface[] }[]; edges: GutterPiece[] }
const NEAR_M = 3, FAR_M = 7, SPACING_M = 14, SAMPLE_M = 0.14, JOBS = 10;

async function readCell(key: string, sheet: RGB[][][] | null): Promise<GroundPhotos> {
  const ground = groundOf(key), out: GroundPhotos = { version: 1, key, panos: [], edges: [] }, [ci, cj] = key.split('_').map(Number), list = new Map<string, any>();
  // Four quarters: a page holds 500 and a query ten pages.
  for (const [u, v] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) { const g = fromLocal((ci + u) * CELL, (cj + v) * CELL); for (const p of await listPanosNear([g[0], g[1]], 365, { timestampAfter: '2023-01-01' })) if ((p.surface_type ?? 'L') === 'L') list.set(p.pano_id, p); }
  const cams = [...list.values()].map(p => ({ id: p.pano_id as string, url: p._links.equirectangular_small.href as string, year: captureYear(p), here: toLocal(p.geometry.coordinates[0], p.geometry.coordinates[1]) as P2, at: lngLatToRd(p.geometry.coordinates[0], p.geometry.coordinates[1]) as unknown as P2 }))
    .filter(c => Math.floor(c.here[0] / CELL) === ci && Math.floor(c.here[1] / CELL) === cj && ground.at(...c.here)).sort((a, b) => b.year - a.year || (a.id < b.id ? -1 : 1));
  const taken: typeof cams = [];
  for (const c of cams) if (taken.every(t => Math.hypot(t.here[0] - c.here[0], t.here[1] - c.here[1]) >= SPACING_M)) taken.push(c);
  const edges = ground.edges.map(e => { const a = rdOf(e.a), b = rdOf(e.b); return { e, a, b, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as P2 }; });
  const one = async (cam: typeof cams[number]) => {
    const ph = await photo(cam.url); if (!ph) return;
    const seen = new Map<number, { c: string; px: RGB[] }>();
    for (let d = NEAR_M; d <= FAR_M; d += SAMPLE_M) for (let t = 0, n = Math.round(2 * Math.PI * d / SAMPLE_M); t < n; t++) {
      const x = Math.sin(t / n * 2 * Math.PI) * d, y = Math.cos(t / n * 2 * Math.PI) * d, s = ground.at(cam.here[0] + x, cam.here[1] + y);
      if (!s) continue;
      const l = seen.get(s.key); if (l) l.px.push(look(ph, x, y)); else seen.set(s.key, { c: s.c, px: [look(ph, x, y)] });
    }
    out.panos.push({ id: cam.id, at: [Math.round(cam.here[0]), Math.round(cam.here[1])], seen: [...seen].filter(([, v]) => v.px.length >= 60).map(([k, v]) => { const m = [0, 1, 2].map(i => median(v.px.map(p => p[i]))) as RGB, l = luma(m); return [k, v.c, v.px.length, ...m, Math.round(100 * v.px.filter(p => Math.abs(luma(p) - l) < 0.2 * l).length / v.px.length)] as SeenSurface; }) });
    for (const { e, a, b, m } of edges) {
      const d = Math.hypot(cam.at[0] - m[0], cam.at[1] - m[1]); if (d < NEAR_M || d > FAR_M + 0.5) continue;
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, rows: RGB[][] = [];
      for (let s = STEP_M / 2; s < l; s += STEP_M) {
        const row: RGB[] = [];
        for (let o = -OUT_M; o <= IN_M + 1e-6; o += STEP_M) row.push(look(ph, a[0] + ux * s - uy * o * e.side - cam.at[0], a[1] + uy * s + ux * o * e.side - cam.at[1]));
        rows.push(row);
      }
      const cut = section(rows);
      if (cut) sheet?.push(rows), out.edges.push({ line: [e.a, e.b], beside: e.beside, pano: cam.id, dist: +d.toFixed(1), ...cut });
    }
  };
  let next = 0;
  await Promise.all(Array.from({ length: JOBS }, async () => { while (next < taken.length) await one(taken[next++]); }));
  console.log(`${key}: ${taken.length} of ${cams.length} panoramas, ${out.panos.reduce((a, p) => a + p.seen.length, 0)} sights of a surface, ${out.edges.length} edges, ${(bytes / 1e6).toFixed(0)} MB so far, ${(performance.now() / 1000).toFixed(0)} s`);
  return out;
}

if (process.argv[1]?.endsWith('read-ground-photos.ts')) {
  mkdirSync(READ, { recursive: true });
  const [shard, of] = (argOf('--shard') ?? '0/1').split('/').map(Number), sheetTo = argOf('--sheet'), within = Number(argOf('--within') ?? Infinity), far = (k: string) => { const [x, y] = k.split('_').map(Number); return Math.hypot(x + 0.5, y + 0.5) * CELL; };
  const keys = (argOf('--cells')?.split(',') ?? readdirSync(ROADS).filter(f => f.endsWith('.json.gz')).map(f => f.slice(0, -8)).filter(k => far(k) <= within).sort((a, b) => far(a) - far(b))).filter((_, i) => i % of === shard);
  for (const key of keys) {
    const to = `${READ}/${key}.json`;
    if (existsSync(to) && !argOf('--cells')) continue;
    const pics: RGB[][][] | null = sheetTo ? [] : null, found = await readCell(key, pics);
    if (!sheetTo) writeFileSync(to, JSON.stringify(found));
    else {
      // One strip per piece, outside of the road at the top.
      const W = 480, H = 49 * 3, comps = await Promise.all(pics!.map(async (rows, i) => { const h = rows[0].length, w = rows.length, buf = Buffer.alloc(w * h * 3); rows.forEach((r, x) => r.forEach((c, y) => { for (let k = 0; k < 3; k++) buf[(y * w + x) * 3 + k] = c[k]; })); return { input: await sharp(buf, { raw: { width: w, height: h, channels: 3 } }).resize(Math.min(W - 6, w * 3), H - 4, { fit: 'fill' }).png().toBuffer(), left: (i % 4) * W, top: Math.floor(i / 4) * H }; }));
      await sharp({ create: { width: W * 4, height: H * Math.ceil(pics!.length / 4), channels: 3, background: '#000' } }).composite(comps).jpeg({ quality: 88 }).toFile(sheetTo);
      found.edges.forEach((f, i) => console.log(`${i}:${f.beside} ${f.dist} ${f.bare} | ${f.row.map(q => q[0]).join(' ')} | ${f.row.map(q => q[1]).join(' ')}`));
    }
  }
}
