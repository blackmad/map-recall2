// Systemic browse analysis (audit lane systemic-browse-20261201): reads what scripts/audit/systemic-browse.mjs wrote per
// place and measures, place by place and in total:
//   flicker   pixels that change colour when only the clip depth is remapped (<name>-still.png vs <name>-jitter.png,
//             d' = 0.9 d + 0.05: same screen positions, shading and shadows; only depth quantization moves): surfaces
//             within depth precision of each other swap winners, i.e. z-fights. <name>.png vs <name>-still.png (no
//             change at all) is the temporal floor. Writes <name>-flicker.png (hits in red) and hit clusters' boxes;
//   bases     footprint base vs the relief under each ring vertex: `float` = base above the lowest vertex relief (the
//             wall foot drapes down at most FRONT_MAX_RAISE_M = 3 m on fronts), `buried` = relief above the base;
//   wet       trees and street furniture whose point the ground draws as water;
//   heights   the drawn mesh (buildFeatureChunk, the worker's builder, on the in-game features) vs 3DBAG eaves/ridge in
//             bag-tiles: drawn top minus ridge, drawn wall top minus eaves.
//   node --import tsx scripts/audit/systemicBrowse.ts <outdir> [--no-heights]
//   node --import tsx scripts/audit/systemicBrowse.ts <tier-split outdir> --tiers   (tier shares, colours, tier maps)
import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import sharp from 'sharp';
import { buildFeatureChunk } from '../../src/canalRecall/threeBuildingFeatures.ts';

export type Raw = { data: Buffer; width: number; height: number };
export async function readRgb(file: string): Promise<Raw> {
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

/** Flat-area flicker between two frames of a sub-pixel camera move. A pixel counts when frame A is flat around it (every
 *  pixel within `r` within `flat` per channel of it) and frame B moved it by more than `jump` (sum of channel deltas).
 *  The HUD corners are masked (title card, minimap, buttons, key strip). */
export function flickerMap(a: Raw, b: Raw, opts: { r?: number; flat?: number; jump?: number } = {}): { hits: Uint8Array; count: number; flatPixels: number; clusters: { box: [number, number, number, number]; n: number }[] } {
  const { width: W, height: H } = a, r = opts.r ?? 2, flat = opts.flat ?? 10, jump = opts.jump ?? 60;
  const hits = new Uint8Array(W * H);
  const masked = (x: number, y: number) => (x < 350 && y < 110) || (x < 215 && y > 530) || (x > 1170 && y < 115) || (y > 715) || (y > 705 && x > 360 && x < 990) || (x > 910 && y > 520 && y < 655); // + the neighbourhood card that slides in bottom-right
  let count = 0, flatPixels = 0;
  for (let y = r; y < H - r; y++) for (let x = r; x < W - r; x++) {
    if (masked(x, y)) continue;
    const i = (y * W + x) * 3;
    let isFlat = true;
    for (let dy = -r; dy <= r && isFlat; dy++) for (let dx = -r; dx <= r; dx++) {
      const j = ((y + dy) * W + x + dx) * 3;
      if (Math.abs(a.data[j] - a.data[i]) > flat || Math.abs(a.data[j + 1] - a.data[i + 1]) > flat || Math.abs(a.data[j + 2] - a.data[i + 2]) > flat) { isFlat = false; break; }
    }
    if (!isFlat) continue;
    flatPixels++;
    const d = Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]);
    if (d > jump) { hits[y * W + x] = 1; count++; }
  }
  // Clusters on a 16 px grid: cells with >= 6 hits, joined 8-connected.
  const G = 16, gw = Math.ceil(W / G), gh = Math.ceil(H / G), cell = new Uint16Array(gw * gh);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (hits[y * W + x]) cell[Math.floor(y / G) * gw + Math.floor(x / G)]++;
  const seen = new Uint8Array(gw * gh), clusters: { box: [number, number, number, number]; n: number }[] = [];
  for (let k = 0; k < gw * gh; k++) {
    if (seen[k] || cell[k] < 6) continue;
    const stack = [k]; seen[k] = 1; let n = 0, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    while (stack.length) {
      const c = stack.pop()!, cx = c % gw, cy = Math.floor(c / gw); n += cell[c];
      x0 = Math.min(x0, cx); y0 = Math.min(y0, cy); x1 = Math.max(x1, cx); y1 = Math.max(y1, cy);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = cx + dx, ny = cy + dy, q = ny * gw + nx;
        if (nx >= 0 && ny >= 0 && nx < gw && ny < gh && !seen[q] && cell[q] >= 6) { seen[q] = 1; stack.push(q); }
      }
    }
    if (n >= 40) clusters.push({ box: [x0 * G, y0 * G, (x1 + 1) * G, (y1 + 1) * G], n });
  }
  clusters.sort((p, q) => q.n - p.n);
  return { hits, count, flatPixels, clusters };
}

export async function writeFlickerPng(a: Raw, hits: Uint8Array, file: string): Promise<void> {
  const out = Buffer.from(a.data);
  for (let p = 0; p < hits.length; p++) {
    const i = p * 3;
    if (hits[p]) { out[i] = 255; out[i + 1] = 0; out[i + 2] = 0; } else { out[i] = out[i] * 0.55 + 100; out[i + 1] = out[i + 1] * 0.55 + 100; out[i + 2] = out[i + 2] * 0.55 + 100; }
  }
  await sharp(out, { raw: { width: a.width, height: a.height, channels: 3 } }).png().toFile(file);
}

type Base = { id: string; base: number | string; gmin?: number; gmax?: number; h?: number; minH?: number; c?: [number, number]; polys?: number; hidden?: boolean };
export function baseStats(bases: readonly Base[]) {
  const ok = bases.filter((b): b is Base & { base: number; gmin: number; gmax: number } => typeof b.base === 'number' && typeof b.gmin === 'number' && !(b.minH && b.minH > 0));
  const float = ok.map(b => ({ id: b.id, c: b.c, v: +(b.base - b.gmin).toFixed(2) })).sort((p, q) => q.v - p.v);
  const buried = ok.map(b => ({ id: b.id, c: b.c, v: +(b.gmax - b.base).toFixed(2) })).sort((p, q) => q.v - p.v);
  return {
    n: ok.length, unresolved: bases.length - ok.length,
    float1: float.filter(f => f.v > 1).length, float3: float.filter(f => f.v > 3).length, buried1: buried.filter(f => f.v > 1).length, buried3: buried.filter(f => f.v > 3).length,
    multiPolygon: bases.filter(b => (b.polys ?? 1) > 1).length,
    worstFloat: float.slice(0, 5), worstBuried: buried.slice(0, 5),
  };
}

// bag-tiles: z14 tile of a lng/lat, loaded once.
const bagCache = new Map<string, Map<string, any>>();
function bagTileOf(lng: number, lat: number): Map<string, any> {
  const n = 2 ** 14, x = Math.floor((lng + 180) / 360 * n), r = lat * Math.PI / 180, y = Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n);
  const key = `${x}/${y}`;
  let m = bagCache.get(key);
  if (!m) {
    m = new Map();
    const file = `public/data/extracts/amsterdam/bag-tiles/14/${key}.geojson.gz`;
    if (fs.existsSync(file)) for (const f of JSON.parse(gunzipSync(fs.readFileSync(file)).toString()).features) { const g = f.geometry, ring = g?.type === 'Polygon' ? g.coordinates[0] : g?.coordinates?.[0]?.[0]; m.set(f.properties.id, { ...f.properties, __c: ring?.[0] }); }
    bagCache.set(key, m);
  }
  return m;
}

/** BAG pands (bag-tiles) whose first ring vertex is within `r` m of the rider but which the game's feature list lacks. */
export function missingVsBag(at: [number, number], features: readonly any[], r = 220) {
  const kx = 111320 * Math.cos(52.37 * Math.PI / 180), ky = 110540, [lat, lng] = at;
  const have = new Set(features.map(f => f.properties?.id));
  const seen = new Set<string>(), missing: { id: string; c: number[]; h: number; year?: number }[] = [];
  let n = 0;
  for (const dl of [-0.003, 0, 0.003]) for (const dn of [-0.002, 0, 0.002]) for (const [id, p] of bagTileOf(lng + dl, lat + dn)) {
    if (seen.has(id)) continue; seen.add(id);
    const c = p.__c; if (!c) continue;
    if (Math.hypot((c[0] - lng) * kx, (c[1] - lat) * ky) >= r) continue;
    n++;
    if (!have.has(id)) missing.push({ id, c, h: p.height, year: p.year });
  }
  return { bagN: n, missing: missing.length, sample: missing.slice(0, 8) };
}

/** Drawn top / wall top per id (the worker's builder on the in-game features, walls mode) vs 3DBAG ridge / eaves. */
export function heightCheck(features: readonly any[]) {
  const rows: { id: string; drawnTop: number; ridge: number; eaves: number; h: number; dTop: number; shape?: string; c: number[] }[] = [];
  const BATCH = 60;
  for (let s = 0; s < features.length; s += BATCH) {
    const batch = features.slice(s, s + BATCH).filter(f => /^NL\.IMBAG\.Pand\./.test(f.properties?.id));
    if (!batch.length) continue;
    let chunk;
    try { chunk = buildFeatureChunk(batch, 'photo', 'walls'); } catch { continue; }
    for (const r of chunk.ranges) {
      let top = -Infinity;
      for (let v = r.start; v < r.start + r.count; v++) top = Math.max(top, chunk.positions[v * 3 + 2]);
      const f = batch.find(b => b.properties.id === r.id); if (!f) continue;
      const ring = f.geometry.type === 'Polygon' ? f.geometry.coordinates[0] : f.geometry.coordinates[0][0];
      const bag = bagTileOf(ring[0][0], ring[0][1]).get(r.id);
      if (!bag || !Number.isFinite(bag.ridge)) continue;
      const minH = f.properties.minHeight ?? 0;
      rows.push({ id: r.id, drawnTop: +top.toFixed(2), ridge: bag.ridge, eaves: bag.eaves, h: f.properties.height, dTop: +(top - (bag.ridge - minH * 0)).toFixed(2), shape: f.properties.roofShape, c: ring[0] });
    }
  }
  const d = rows.map(r => r.dTop).sort((p, q) => p - q), q = (k: number) => d.length ? d[Math.min(d.length - 1, Math.floor(k * d.length))] : null;
  return { n: rows.length, median: q(0.5), p10: q(0.1), p90: q(0.9), low2: rows.filter(r => r.dTop < -2).length, high2: rows.filter(r => r.dTop > 2).length, worstLow: [...rows].sort((p, q2) => p.dTop - q2.dTop).slice(0, 6), worstHigh: [...rows].sort((p, q2) => q2.dTop - p.dTop).slice(0, 6), byShape: Object.entries(rows.reduce((m: Record<string, number[]>, r) => ((m[r.shape ?? 'none'] ??= []).push(r.dTop), m), {})).map(([k, v]) => [k, v.length, +(v.sort((p, q2) => p - q2)[Math.floor(v.length / 2)]).toFixed(2)]) };
}

if (process.argv[1]?.endsWith('systemicBrowse.ts') && !process.argv.includes('--tiers')) {
  const dir = process.argv[2], noHeights = process.argv.includes('--no-heights');
  const names = fs.readdirSync(dir).filter(f => f.endsWith('.json') && f !== 'summary.json' && f !== 'analysis.json').map(f => f.slice(0, -5));
  const report: any[] = [];
  for (const name of names) {
    const m = JSON.parse(fs.readFileSync(path.join(dir, `${name}.json`), 'utf8'));
    const row: any = { name, kind: m.kind, at: m.at, settled: m.settled?.settled, settleS: m.settleS };
    const a = path.join(dir, `${name}-still.png`), b = path.join(dir, `${name}-jitter.png`);
    if (fs.existsSync(a) && fs.existsSync(b)) {
      // Depth-remap pair: every changed pixel counts (no flatness test); the still pair (frame vs still) is the floor.
      const A = await readRgb(a), B = await readRgb(b), f = flickerMap(A, B, { flat: 255, jump: 30 });
      const S = await readRgb(path.join(dir, `${name}.png`)), floor = flickerMap(S, A, { flat: 255, jump: 30 });
      row.flicker = { hits: f.count, stillHits: floor.count, pixels: f.flatPixels, perMille: +(f.count / Math.max(1, f.flatPixels) * 1000).toFixed(2), clusters: f.clusters.slice(0, 6) };
      await writeFlickerPng(A, f.hits, path.join(dir, `${name}-flicker.png`));
    }
    row.bases = baseStats(m.bases ?? []);
    row.wet = { trees: m.trees && { n: m.trees.n, water: m.trees.water, hits: m.trees.hits?.slice(0, 5) }, furniture: m.furniture && { n: m.furniture.n, water: m.furniture.water, hits: m.furniture.hits?.slice(0, 5) } };
    row.hidden = m.tb?.hidden;
    row.missing = missingVsBag(m.at, m.features ?? []);
    if (!noHeights) row.heights = heightCheck(m.features ?? []);
    report.push(row);
    console.log(JSON.stringify({ name, flicker: row.flicker?.perMille, still: row.flicker?.stillHits, clusters: row.flicker?.clusters?.length, float3: row.bases.float3, buried3: row.bases.buried3, trees: row.wet.trees?.water, missing: row.missing.missing, bagN: row.missing.bagN, furn: row.wet.furniture?.water, h: row.heights && { n: row.heights.n, med: row.heights.median, low2: row.heights.low2, high2: row.heights.high2 } }));
  }
  fs.writeFileSync(path.join(dir, 'analysis.json'), JSON.stringify(report, null, 1));
}

/** Tier split (scripts/audit/tier-split.mjs output): per place, each tier's pixels (all vs no-<tier>), its share of the
 *  frame and its mean colour in the full frame (sRGB and luma), and a tier map (near red, baked green, far blue,
 *  landmarks yellow). Wall colour drift between tiers shows as a luma / chroma gap between their means. */
export async function tierSplit(dir: string) {
  const out: any[] = [];
  const names = fs.readdirSync(dir).filter(f => f.endsWith('-all.png')).map(f => f.slice(0, -8));
  const COL: Record<string, [number, number, number]> = { near: [230, 40, 40], baked: [40, 200, 60], far: [50, 90, 240], landmarks: [240, 210, 30], trees: [200, 40, 220] };
  for (const name of names) {
    const all = await readRgb(path.join(dir, `${name}-all.png`)), n = all.width * all.height;
    const map = Buffer.alloc(n * 3, 0), row: any = { name, tiers: {} };
    for (const tier of Object.keys(COL)) {
      const file = path.join(dir, `${name}-no-${tier}.png`);
      if (!fs.existsSync(file)) continue;
      const b = await readRgb(file);
      let k = 0, r = 0, g = 0, bl = 0, revealedBuilding = 0;
      for (let p = 0; p < n; p++) {
        const i = p * 3, d = Math.abs(all.data[i] - b.data[i]) + Math.abs(all.data[i + 1] - b.data[i + 1]) + Math.abs(all.data[i + 2] - b.data[i + 2]);
        if (d <= 24) continue;
        k++; r += all.data[i]; g += all.data[i + 1]; bl += all.data[i + 2];
        map[i] = COL[tier][0]; map[i + 1] = COL[tier][1]; map[i + 2] = COL[tier][2];
      }
      const mean = k ? [r / k, g / k, bl / k].map(v => Math.round(v)) : null;
      row.tiers[tier] = { share: +(k / n * 100).toFixed(1), mean, luma: mean ? Math.round(0.2126 * mean[0] + 0.7152 * mean[1] + 0.0722 * mean[2]) : null, chroma: mean ? Math.max(...mean) - Math.min(...mean) : null };
    }
    for (let p = 0; p < n; p++) { const i = p * 3; if (!map[i] && !map[i + 1] && !map[i + 2]) { const v = (all.data[i] + all.data[i + 1] + all.data[i + 2]) / 6 + 60; map[i] = map[i + 1] = map[i + 2] = v; } }
    await sharp(map, { raw: { width: all.width, height: all.height, channels: 3 } }).png().toFile(path.join(dir, `${name}-tiermap.png`));
    out.push(row);
    console.log(JSON.stringify(row));
  }
  fs.writeFileSync(path.join(dir, 'tiers.json'), JSON.stringify(out, null, 1));
  return out;
}
if (process.argv[1]?.endsWith('systemicBrowse.ts') && process.argv.includes('--tiers')) await tierSplit(process.argv[2]);
