// Plans src/canalRecall/ownGround/railBanks.json: the embankment behind a railway bridge, where the height survey sags and the track does not.
//
// AHN has no ground under a bridge, and its fill starts down 10 to 40 m before it. The track keeps its level (railProfile.ts), so it stood on a
// bare grey wall over a bank that dipped away (David 2026-12-22, Pablo Nerudalaan 52.32323,4.938993: "viaduct still looks weird on the left").
// Each strip holds the bank up to the track's bed (embankment.ts, as for the road bridges). The relief is only ever raised.
//
//   node --import tsx scripts/own-ground/stage-rail-banks.ts --shard=0/8 --out=<file>    # measures the built cells, one shard (--at=lat,lng: the cells there; --after: with the strips on)
//   node --import tsx scripts/own-ground/stage-rail-banks.ts --merge=<file>,<file>,… [--write]
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { GroundStore, fromLocal, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { buildCell } from '../../src/canalRecall/ownGround/groundCell.ts';
import { RoadIndex } from '../../src/canalRecall/ownGround/roadSurfaces.ts';
import { BANK_MAX_M, type Embankment } from '../../src/canalRecall/ownGround/embankment.ts';

/** Stations along the track (m); how far beside it the ground is read; the track this much over the ground on both sides counts. */
const STEP_M = 2, SIDE_M = 4, HIGH_M = 0.8;
/** A raised stretch longer than this is a viaduct the map does not call a bridge, not a sagging bank; it ends within NEAR_M of a bridge. */
const LONG_M = 80, NEAR_M = 8, LINK_M = 5;
/** The level bank: half the bed's foot and a little, this far under the bed's top. A piece of a strip keeps one width. */
const HALF_M = 2.7, UNDER_BED_M = 0.4, PIECE_M = 12;
/** The bank ends this far short of a street, a path or water beside it. */
const CLEAR_M = 0.5;
/** And short of a track this much lower. A stretch runs on up to RUN_ON_M while the track is still over the ground by its bed and a little. */
const LOWER_M = 0.5, RUN_ON_M = 10, FLUSH_M = 0.5;
const STREET = new Set(['carriage', 'parking', 'cycle', 'foot', 'pedestrian', 'driveway']);
/** x, y, the bed, the bank's room left and right of the way's direction (m from its middle), the way, its station there, bridge. */
interface Station { x: number; y: number; z: number; high: number; l: number; r: number; way: string; s: number; b: 0 | 1 }
const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const read = async (p: string) => { const b = readFileSync(`public/data/extracts/amsterdam/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const GROUND = ['land', 'lawn', 'park', 'wood', 'bed', 'shrub', 'bark', 'garden', 'bare', 'sand', 'paving', 'gravel', 'asphalt', 'klinker', 'brick', 'cycle', 'square', 'parking'];

type Mesh = { positions: ArrayLike<number>; indices: ArrayLike<number> };
/** The highest of some layers at a point. */
function heights(layers: Record<string, Mesh | undefined>, names: readonly string[]): (x: number, y: number) => number {
  const B = new Map<string, [Mesh, number][]>(), C = 8;
  for (const l of names) { const m = layers[l]; if (!m) continue; const p = m.positions, ix = m.indices;
    for (let t = 0; t < ix.length; t += 3) { const v = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3], xs = v.map(q => p[q]), ys = v.map(q => p[q + 1]);
      for (let i = Math.floor(Math.min(...xs) / C); i <= Math.floor(Math.max(...xs) / C); i++) for (let j = Math.floor(Math.min(...ys) / C); j <= Math.floor(Math.max(...ys) / C); j++) { const k = `${i},${j}`, q = B.get(k); if (q) q.push([m, t]); else B.set(k, [[m, t]]); } } }
  return (x, y) => { let z = NaN; for (const [m, t] of B.get(`${Math.floor(x / C)},${Math.floor(y / C)}`) ?? []) {
    const p = m.positions, a = m.indices[t] * 3, b = m.indices[t + 1] * 3, c = m.indices[t + 2] * 3, d = (p[b + 1] - p[c + 1]) * (p[a] - p[c]) + (p[c] - p[b]) * (p[a + 1] - p[c + 1]); if (Math.abs(d) < 1e-9) continue;
    const u = ((p[b + 1] - p[c + 1]) * (x - p[c]) + (p[c] - p[b]) * (y - p[c + 1])) / d, v = ((p[c + 1] - p[a + 1]) * (x - p[c]) + (p[a] - p[c]) * (y - p[c + 1])) / d; if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
    const h = u * p[a + 2] + v * p[b + 2] + (1 - u - v) * p[c + 2]; if (!(z >= h)) z = h; } return z; };
}
const inRing = (r: readonly (readonly number[])[], x: number, y: number): boolean => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };

async function measure(shard: number, of: number, out: string): Promise<void> {
  const store = new GroundStore(read, { parks: true, roads: true, rails: true, railBanks: process.argv.includes('--after') }); await store.init();
  const list: Station[] = [], datum = -store.sceneZ(0);
  const near = arg('at')?.split(',').map(Number), only = near && toLocal(near[1], near[0]);
  for (const key of [...store.railCells].sort().filter((k, i) => { if (!only) return i % of === shard; const [a, b, c, d] = store.cellRect(k); return only[0] > a - 60 && only[0] < c + 60 && only[1] > b - 60 && only[1] < d + 60; })) {
    const cell = buildCell(await store.cellInput(key, 0)), layers = cell.layers as unknown as Record<string, Mesh | undefined>, [x0, y0, x1, y1] = cell.rect;
    const bed = heights(layers, ['ballast']), ground = heights(layers, GROUND), road = new RoadIndex([await store.roadCell(key)], [x0, y0, x1, y1]), water = (await store.waterCell(key))?.polygons ?? [];
    const taken = (x: number, y: number) => { const c = road.classAt(x, y); return (!!c && STREET.has(c)) || water.some(p => inRing(p[0], x, y)); };
    for (const w of await store.railCell(key)) {
      if (w.kind === 'tram') continue;
      const P = w.points, id = `${P[0].map(v => Math.round(v)).join()}>${P[P.length - 1].map(v => Math.round(v)).join()}`; let s = 0;
      for (let i = 1; i < P.length; i++) {
        const dx = P[i][0] - P[i - 1][0], dy = P[i][1] - P[i - 1][1], L = Math.hypot(dx, dy); if (L < 0.01) continue;
        for (let q = 0; q < L; q += STEP_M) {
          const x = P[i - 1][0] + dx * q / L, y = P[i - 1][1] + dy * q / L; if (x < x0 || x >= x1 || y < y0 || y >= y1) continue;
          const z = bed(x, y); if (z !== z) continue;
          const nx = -dy / L, ny = dx / L, a = ground(x + nx * SIDE_M, y + ny * SIDE_M), b = ground(x - nx * SIDE_M, y - ny * SIDE_M), high = a === a && b === b ? z - Math.max(a, b) : 0;
          const room = (f: 1 | -1) => { for (let o = 0.5; o <= HALF_M + BANK_MAX_M; o += 0.5) if (taken(x + f * nx * o, y + f * ny * o) || (o > HALF_M && bed(x + f * nx * o, y + f * ny * o) < z - LOWER_M)) return o - CLEAR_M; return HALF_M + BANK_MAX_M; };
          list.push({ x, y, z: z + datum, high: w.bridge ? 0 : high, l: high > 0.3 ? room(1) : 0, r: high > 0.3 ? room(-1) : 0, way: id, s: s + q, b: w.bridge ? 1 : 0 });
        }
        s += L;
      }
    }
  }
  writeFileSync(out, JSON.stringify(list)); console.log(`${list.length} stations`);
}

function plan(all: Station[]): Embankment[] {
  const grid = <T extends Station>(l: T[], c: number) => { const g = new Map<string, T[]>(); for (const p of l) { const k = `${Math.floor(p.x / c)},${Math.floor(p.y / c)}`, q = g.get(k); if (q) q.push(p); else g.set(k, [p]); } return (x: number, y: number, d: number) => { const o: T[] = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of g.get(`${Math.floor(x / c) + i},${Math.floor(y / c) + j}`) ?? []) if (Math.hypot(p.x - x, p.y - y) <= d) o.push(p); return o; }; };
  const high = all.filter(p => p.high > HIGH_M), bridge = grid(all.filter(p => p.b), NEAR_M), near = grid(high, LINK_M), seen = new Set<Station>(), out: Embankment[] = [], stats = { places: 0, long: 0, lone: 0 };
  const byWay = new Map<string, Station[]>(); for (const p of all) { const q = byWay.get(p.way); if (q) q.push(p); else byWay.set(p.way, [p]); } for (const q of byWay.values()) q.sort((a, b) => a.s - b.s);
  for (const first of high) {
    if (seen.has(first)) continue;
    const group = [first]; seen.add(first);
    for (let i = 0; i < group.length; i++) for (const q of near(group[i].x, group[i].y, LINK_M)) if (!seen.has(q)) { seen.add(q); group.push(q); }
    const xs = group.map(p => p.x), ys = group.map(p => p.y), long = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    if (long > LONG_M) { stats.long++; continue; }
    if (!group.some(p => bridge(p.x, p.y, NEAR_M).length)) { stats.lone++; continue; }
    stats.places++;
    for (const way of new Set(group.map(p => p.way))) {
      const own = group.filter(p => p.way === way), from = Math.min(...own.map(p => p.s)), to = Math.max(...own.map(p => p.s)), line = byWay.get(way)!, run = [...own];
      for (const [side, edge] of [[-1, from], [1, to]] as const) for (const p of side < 0 ? [...line].reverse() : line) { const d = (p.s - edge) * side; if (d <= 0) continue; if (d > RUN_ON_M || !(p.high > FLUSH_M)) break; if (!own.includes(p)) run.push(p); }
      run.sort((a, b) => a.s - b.s);
      for (let i = 0; i < run.length;) {
        let j = i; while (j + 1 < run.length && run[j + 1].s - run[j].s <= 3 * STEP_M && run[j + 1].s - run[i].s <= PIECE_M) j++;
        const piece = run.slice(i, j + 1); i = j > i ? j : j + 1; // pieces share their station
        if (piece.length < 2) continue;
        if (j === run.length - 1) i = run.length;
        const l = Math.min(...piece.map(p => p.l)), r = Math.min(...piece.map(p => p.r)), wide = (v: number) => Math.round(Math.max(0, Math.min(HALF_M, v)) * 10) / 10, bank = (v: number) => Math.round(Math.max(0, Math.min(BANK_MAX_M, v - HALF_M)) * 10) / 10;
        const pts = piece.map(p => fromLocal(p.x, p.y).map(v => Math.round(v * 1e6) / 1e6) as [number, number]);
        out.push({ id: `rail@${pts[0].join()}`, pts, nap: piece.map(p => Math.round((p.z - UNDER_BED_M) * 100) / 100), l: wide(l), r: wide(r), bl: bank(l), br: bank(r) });
      }
    }
  }
  console.log(`${stats.places} sagging banks beside a bridge, ${out.length} strips; left alone: ${stats.long} longer than ${LONG_M} m, ${stats.lone} with no bridge near`);
  return out.sort((a, b) => (a.id < b.id ? -1 : 1));
}
if (arg('merge')) {
  const strips = plan(arg('merge')!.split(',').flatMap(f => JSON.parse(readFileSync(f, 'utf8')) as Station[]));
  if (process.argv.includes('--write')) writeFileSync('src/canalRecall/ownGround/railBanks.json', `[\n${strips.map(s => JSON.stringify(s)).join(',\n')}\n]\n`);
} else { const [i, n] = (arg('shard') ?? '0/1').split('/').map(Number); await measure(i, n, arg('out')!); }
