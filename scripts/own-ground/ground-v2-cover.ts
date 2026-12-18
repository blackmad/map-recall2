// What a camera straight above sees around the ground v2 places, the default build against the baked runtimes
// (lane ground-v2-reland-20261217: the frames' regressions at deck ends, ramps, cuts and caps, measured in Node).
// Every place window is rasterised at --res: the topmost drawn surface (the shader's mask discard applied, water left
// out) and the lowest one, with their layers, from each place's cells built four ways:
//   main  buildCell(input)                                   (no ?groundV2: the before)
//   g2a   full build + applyGroundV2                          (round 1/2: the swap within V2_REPLACE_DZ_M)
//   g2b   bakedSurface: true + applyGroundV2                  (G2b before this lane's fix)
//   v2    the worker's path now: own zone (groundV2Keep.ts), bakedSurface: keep, applyGroundV2 with keep
// `caps` (worker relief with the register's floor caps, as ?groundV2=1 set it before this lane) can be added.
// Against main, per place and variant: hole (main drew, nothing does), up / down (the top moved over 0.3 m),
// loHole / loUp (the lowest surface: a deck over ground no longer drawn shows as loUp), layer changes by pair.
//   npx tsx scripts/own-ground/ground-v2-cover.ts [--dir=artifacts/ground-v2/staging] [--places=a,b] [--variants=main,g2a,g2b,v2]
//     [--r=60] [--res=0.25] [--json=out.json] [--ppm=dir] [--touch=a,b]
// --touch: those cells at touch detail, as the phone has them, never baked (the runtime bakes full-detail LOD 0 only):
// the seams of a baked cell against a worker-built neighbour.
import '../world/useBrowserMath.js';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { MeshoptDecoder } from 'meshoptimizer';
import { GroundStore, GAME_FRAME_SCALE, GAME_ORIGIN, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { buildCell, CUT_CHANNEL, DRAW_RANK, maskChannelAt, type BuiltCell, type PackedMesh } from '../../src/canalRecall/ownGround/groundCell.ts';
import { applyGroundV2, readGroundV2 } from '../../src/canalRecall/ownGround/groundV2Loader.ts';
import { groundV2Keep, v2OwnZone } from '../../src/canalRecall/ownGround/groundV2Keep.ts';
import { floorCapsNear } from '../../src/canalRecall/ownGround/groundV2Caps.ts';
import { CROSSINGS } from '../../src/canalRecall/ownGround/crossings.ts';
import { FLAG_WORKER_SURFACE, frameOf } from '../../src/canalRecall/ownGround/groundV2Format.ts';
import { bakeInput } from './groundV2BakeCell.ts';
import { setSourceTracing } from '../../src/canalRecall/ownGround/sourceTrace.ts';
import { GROUND_V2_EXTRA_PLACES, GROUND_V2_G2C_PLACES, GROUND_V2_PLACES } from '../../src/canalRecall/ownGround/groundV2Places.ts';
import type { GroundLayer } from '../../src/canalRecall/ownGround/groundCell.ts';

const HELP = `npx tsx scripts/own-ground/ground-v2-cover.ts [--dir=artifacts/ground-v2/staging] [--places=a,b] [--variants=main,g2a,g2b,v2[,caps]]
    [--r=60] [--res=0.25] [--json=out.json] [--ppm=dir] [--touch=a,b] [--g2c-zone] [--covered]
--covered: the 24 covered passages (data/crossings/covered.json, overschiestraat-underpass) instead of the places.
--g2c-zone: G2c files take the G2c own zone (the runtime's \`?groundV2Zone=g2c\`), else the G2a zone (the default).
Top-down cover at the ground v2 places (the ten and the two extra), each variant against main: holes, tops moved
over 0.3 m, lowest surfaces lifted over 0.5 m, layer changes. --ppm writes a diff map per place and variant
(grey same, yellow layer, red up, blue down, black hole, light blue nothing in main).`;
const args = process.argv.slice(2);
if (args.includes('--help')) { console.log(HELP); process.exit(0); }
const opt = (n: string) => args.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const RAD = Number(opt('r') ?? 60), RES = Number(opt('res') ?? 0.25);
const dir = opt('dir') ?? 'artifacts/ground-v2/staging';
const only = opt('places')?.split(',');
// --covered: the covered passages instead (data/crossings/covered.json and the Overschiestraat underpass), each at its record's point.
const coveredPlaces = () => [...(JSON.parse(readFileSync('data/crossings/covered.json', 'utf8')) as { records: { id: string; label: string; at: [number, number] }[] }).records, ...(JSON.parse(readFileSync('data/crossings/named.json', 'utf8')) as { records: { id: string; label: string; at: [number, number] }[] }).records.filter(r => r.id === 'overschiestraat-underpass')].map(r => ({ id: r.id, label: r.label, at: r.at, cell: '', bearing: 0 }));
const PLACES = (args.includes('--covered') ? coveredPlaces() : [...GROUND_V2_PLACES, ...GROUND_V2_EXTRA_PLACES, ...GROUND_V2_G2C_PLACES]).filter(p => !only || only.includes(p.id));
const touch = new Set(opt('touch')?.split(',') ?? []);
const variants = (opt('variants') ?? 'main,g2a,g2b,v2').split(',');
const ROOT = 'public/data/extracts/amsterdam';
const read = async (p: string) => { const f = join(ROOT, p); if (!existsSync(f)) throw new Error(`${p}: missing`); const b = readFileSync(f); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const base = { parks: true, roads: true, rails: true, deterministic: true };
const store = new GroundStore(read, base); await store.init();
const capsStore = variants.includes('caps') ? new GroundStore(read, { ...base, floorCaps: true }) : null; await capsStore?.init();
await MeshoptDecoder.ready;
const frame = frameOf(GAME_ORIGIN, GAME_FRAME_SCALE);
const index = JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8')).cells as Record<string, { lod0?: unknown }>;

const built = new Map<string, BuiltCell>();
async function cell(v: string, key: string): Promise<BuiltCell> {
  const k = `${v}|${key}`, have = built.get(k);
  if (have) return have;
  const s = v === 'caps' ? capsStore! : store, input = await s.cellInput(key, 0, touch.has(key) ? 'touch' : 'full'), rect = s.cellRect(key);
  const bytes = index[key]?.lod0 && !touch.has(key) && v !== 'main' && v !== 'caps' ? new Uint8Array(gunzipSync(readFileSync(join(dir, `${key}.lod0.bin.gz`)))) : null;
  let c: BuiltCell;
  if (!bytes) c = buildCell(input);
  else {
    const r = readGroundV2(bytes, MeshoptDecoder, frame, rect);
    if ('reason' in r) throw new Error(`${key}: ${r.reason}`);
    // The runtime's default, the G2a zone; --g2c-zone gives G2c files (FLAG_WORKER_SURFACE) the G2c zone (`?groundV2Zone=g2c`).
    const zone = v === 'v2' ? v2OwnZone(input, floorCapsNear(CROSSINGS, input.project, input.surface.datumNAP, input.rect, 2), (r.decoded.header.flags & FLAG_WORKER_SURFACE) !== 0 && args.includes('--g2c-zone')) : null;
    const keep = zone ? groundV2Keep(r.decoded, rect, zone) : null;
    setSourceTracing(true);
    try { c = buildCell(v === 'g2a' ? input : { ...input, bakedSurface: keep ? keep.keep : true }); } finally { setSourceTracing(false); }
    c = applyGroundV2(c, r.decoded, MeshoptDecoder, frame, rect, keep).cell;
  }
  built.set(k, c);
  return c;
}

const LAYERS: string[] = [];
const lid = (l: string) => { let i = LAYERS.indexOf(l); if (i < 0) { LAYERS.push(l); i = LAYERS.length - 1; } return i; };
interface Raster { top: Float32Array; lo: Float32Array; layer: Int16Array }
function raster(cells: BuiltCell[], cx: number, cy: number): Raster {
  const n = Math.round(2 * RAD / RES), top = new Float32Array(n * n).fill(NaN), lo = new Float32Array(n * n).fill(NaN), layer = new Int16Array(n * n).fill(-1), rank = new Float32Array(n * n);
  const x0 = cx - RAD, y0 = cy - RAD;
  for (const c of cells) for (const [name, m] of Object.entries(c.layers) as [GroundLayer, PackedMesh][]) {
    if (!m || name === 'water') continue;
    const p = m.positions, idx = m.indices, ch = CUT_CHANNEL[name], L = lid(name), rk = DRAW_RANK[name] ?? 0;
    for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t] * 3, b = idx[t + 1] * 3, q = idx[t + 2] * 3;
      const ax = p[a], ay = p[a + 1], bx = p[b], by = p[b + 1], qx = p[q], qy = p[q + 1];
      if (Math.max(ax, bx, qx) < x0 || Math.min(ax, bx, qx) > x0 + 2 * RAD || Math.max(ay, by, qy) < y0 || Math.min(ay, by, qy) > y0 + 2 * RAD) continue;
      const d = (by - qy) * (ax - qx) + (qx - bx) * (ay - qy);
      if (Math.abs(d) < 1e-9) continue;
      const i0 = Math.max(0, Math.ceil((Math.min(ax, bx, qx) - x0) / RES - 0.5)), i1 = Math.min(n - 1, Math.floor((Math.max(ax, bx, qx) - x0) / RES - 0.5));
      const j0 = Math.max(0, Math.ceil((Math.min(ay, by, qy) - y0) / RES - 0.5)), j1 = Math.min(n - 1, Math.floor((Math.max(ay, by, qy) - y0) / RES - 0.5));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = x0 + (i + 0.5) * RES, y = y0 + (j + 0.5) * RES;
        const u = ((by - qy) * (x - qx) + (qx - bx) * (y - qy)) / d, w = ((qy - ay) * (x - qx) + (ax - qx) * (y - qy)) / d;
        if (u < -1e-6 || w < -1e-6 || u + w > 1 + 1e-6) continue;
        if (ch !== undefined && c.mask && maskChannelAt(c.mask, x, y, ch) < 0.5) continue;
        const z = u * p[a + 2] + w * p[b + 2] + (1 - u - w) * p[q + 2], k = j * n + i, cur = top[k];
        if (!(lo[k] <= z)) lo[k] = z;
        if (!(cur === cur) || z > cur + 0.02 || (Math.abs(z - cur) <= 0.02 && rk >= rank[k])) { top[k] = z; layer[k] = L; rank[k] = rk; }
      }
    }
  }
  return { top, lo, layer };
}

// Every variant stands on the same cuts: the 5×5 around each cell planned first, as the G2c bake does (bakeInput).
for (const pl of PLACES) { const [cx, cy] = toLocal(pl.at[0], pl.at[1]); for (const dx of [-RAD, 0, RAD]) for (const dy of [-RAD, 0, RAD]) { const k = store.cellAt(cx + dx, cy + dy); await bakeInput(store, k); if (capsStore) await bakeInput(capsStore, k); } }
const out: Record<string, Record<string, unknown>> = {};
for (const pl of PLACES) {
  const [cx, cy] = toLocal(pl.at[0], pl.at[1]);
  const keys = new Set<string>();
  for (const dx of [-RAD, 0, RAD]) for (const dy of [-RAD, 0, RAD]) keys.add(store.cellAt(cx + dx, cy + dy));
  const ras: Record<string, Raster> = {};
  for (const v of new Set(['main', ...variants])) { const cs: BuiltCell[] = []; for (const k of keys) cs.push(await cell(v, k)); ras[v] = raster(cs, cx, cy); }
  const A = ras.main, n = Math.round(2 * RAD / RES), m2 = RES * RES, row: Record<string, unknown> = { cells: [...keys] };
  for (const v of variants) {
    if (v === 'main') continue;
    const B = ras[v], pairs: Record<string, number> = {};
    let hole = 0, up = 0, down = 0, chg = 0, loHole = 0, loUp = 0;
    const ppm = opt('ppm') ? Buffer.alloc(n * n * 3) : null;
    for (let k = 0; k < A.top.length; k++) {
      const a = A.top[k], b = B.top[k];
      let c = [200, 200, 200];
      if (!(a === a)) c = [120, 160, 220];
      else if (!(b === b)) { hole++; c = [0, 0, 0]; }
      else if (b > a + 0.3) { up++; c = [230, 30, 30]; }
      else if (b < a - 0.3) { down++; c = [30, 30, 230]; }
      else if (A.layer[k] !== B.layer[k]) { chg++; const p = `${LAYERS[A.layer[k]]}>${LAYERS[B.layer[k]]}`; pairs[p] = (pairs[p] ?? 0) + m2; c = [230, 200, 60]; }
      const la = A.lo[k], lb = B.lo[k];
      if (la === la && !(lb === lb)) loHole++; else if (la === la && lb > la + 0.5) loUp++;
      if (ppm) { const i = k % n, j = Math.floor(k / n), o = ((n - 1 - j) * n + i) * 3; ppm[o] = c[0]; ppm[o + 1] = c[1]; ppm[o + 2] = c[2]; }
    }
    const r1 = (x: number) => +(x * m2).toFixed(1);
    const stats = { holeM2: r1(hole), upM2: r1(up), downM2: r1(down), loHoleM2: r1(loHole), loUpM2: r1(loUp), layerChangeM2: r1(chg), topPairs: Object.entries(pairs).sort((p, q) => q[1] - p[1]).slice(0, 6).map(([p, a]) => `${p}:${a.toFixed(0)}`) };
    row[v] = stats;
    console.log(`${pl.id.padEnd(32)} ${v.padEnd(5)} hole ${String(stats.holeM2).padStart(6)}  up ${String(stats.upM2).padStart(6)}  down ${String(stats.downM2).padStart(7)}  loHole ${String(stats.loHoleM2).padStart(5)}  loUp ${String(stats.loUpM2).padStart(6)}  layer ${String(stats.layerChangeM2).padStart(6)} m²  ${stats.topPairs.slice(0, 3).join(' ')}`);
    if (ppm) mkdirSync(opt('ppm')!, { recursive: true });
    if (ppm) writeFileSync(join(opt('ppm')!, `${pl.id}-${v}.ppm`), Buffer.concat([Buffer.from(`P6 ${n} ${n} 255\n`), ppm]));
  }
  out[pl.id] = row;
}
if (opt('json')) writeFileSync(opt('json')!, JSON.stringify(out, null, 1));
