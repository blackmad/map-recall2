// Every street and path under a rail deck (railDeckRings.json) or a reviewed crossing's deck (data/crossings/runtime.json), citywide: is it clear to
// ride (ride-clear.ts: rider width, 0.4 to 2.5 m over the height the game gives him, riderLevel.ts, both ways, from LEAD_M before the deck)? check-under-rail.ts judges the streets planned with a floor; this one finds
// the streets no plan knows. Only the part under the deck is judged. Bridges, steps and indoor ways are left out.
//   node --import tsx scripts/own-ground/check-under-decks.ts [--out=<json>] [--shard=<i>/<n>] [--ways=<id>,...] [--levels] [--registered: dryWayDecks]
//   VIADUCT_OPTS=<json>: GroundStore options over these (as check-viaducts.ts), e.g. {"defaultRoadDecks":[...]} to measure candidates
//   --merge=<json>,<json>,...: the shards' results as one list
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { buildCell, type BuiltCell } from '../../src/canalRecall/ownGround/groundCell.ts';
import { STACK_DECKS } from '../../src/canalRecall/ownGround/stackDecks.ts';
import { GroundStore, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { insideA10 } from '../ground-sheet/poses.ts';
import { RiderLevel } from '../../src/canalRecall/ownGround/riderLevel.ts';
import { acrossRider } from './ride-clear.ts';

type V = [number, number];
interface Way { id: number; tags: Record<string, string>; g: V[] }
/** The middle 8 m of a measured deck as a ring, 2 m short of its ends: the same strip whether the deck is drawn or not (VIADUCT_OPTS='{"stackDecks":false}' for the before). */
function band(p: readonly (readonly number[])[]): V[] {
  const q = p.map(v => [v[0] * 68000, v[1] * 111000]), l: V[] = [], r: V[] = [], n = q.length;
  q.forEach((v, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(n - 1, i + 1)], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / m, (b[1] - a[1]) / m], e = i === 0 ? 2 : i === n - 1 ? -2 : 0, x = v[0] + u[0] * e, y = v[1] + u[1] * e; l.push([(x - u[1] * 4) / 68000, (y + u[0] * 4) / 111000]); r.push([(x + u[1] * 4) / 68000, (y - u[0] * 4) / 111000]); });
  return [...l, ...r.reverse()];
}
export interface UnderDeck { way: number; name: string; highway: string; deck: string; kind: 'rail' | 'road'; at: V; ring: boolean; m: number; /** The most the game lifts him over the ground there, metres (over LIFT_M: onto the road above). */ lift: number; across: Record<string, { from: number; m: number }> }
const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const LEAD_M = 20, LIFT_M = 2;
const ROADS = /^(motorway|trunk|primary|secondary|tertiary|residential|unclassified|service|living_street|cycleway|pedestrian|footway|path|busway)(_link)?$/;

const inside = (r: readonly V[], x: number, y: number) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };

/** The heights the game gives a rider over `pts` after riding `lead`. */
function ride(store: GroundStore, lead: readonly V[], pts: readonly V[]): [number, number, number][] {
  const level = new RiderLevel(), all = [...lead, ...pts], out: [number, number, number][] = [];
  for (let i = 0; i < all.length; i++) {
    const [x, y] = all[i], a = all[Math.max(0, i - 1)], b = all[Math.min(all.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const z = level.heightFn(store.surface, x, y, [(b[0] - a[0]) / l, (b[1] - a[1]) / l], [], false)(x, y); level.settle(x, y, z);
    if (i >= lead.length) out.push([x, y, z]);
  }
  return out;
}

const group = (r: UnderDeck) => (/^(motorway|trunk)/.test(r.highway) ? 'motorway' : r.highway === 'cycleway' ? 'cycleway' : /^(footway|path|pedestrian)/.test(r.highway) ? 'foot' : 'street');
function report(rows: UnderDeck[]): void {
  const bad = rows.filter(r => Object.keys(r.across).length), n = (f: (r: UnderDeck) => boolean) => `${bad.filter(f).length} of ${rows.filter(f).length}`;
  console.log(`streets and paths under a deck with something across the rider: ${bad.length} of ${rows.length} | rail ${n(r => r.kind === 'rail')}, road ${n(r => r.kind === 'road')} | inside the ring ${n(r => r.ring)} | street ${n(r => group(r) === 'street')}, cycleway ${n(r => group(r) === 'cycleway')}, foot ${n(r => group(r) === 'foot')}, motorway ${n(r => group(r) === 'motorway')}`);
  const up = rows.filter(r => r.lift > LIFT_M && group(r) !== 'motorway'); console.log(`lifted over ${LIFT_M} m onto the deck above: ${up.length}`); for (const r of up) console.log(`  lift ${r.lift.toFixed(1)} m ${r.highway} ${r.name} w${r.way}@${r.at.map(v => v.toFixed(5)).join(',')} ${r.deck}`);
  for (const r of bad.sort((a, b) => Number(b.ring) - Number(a.ring) || Math.max(...Object.values(b.across).map(q => q.m)) - Math.max(...Object.values(a.across).map(q => q.m))))
    console.log(`  ${r.ring ? 'ring' : 'out '} ${r.kind} ${r.highway} ${r.name} w${r.way}@${r.at.map(v => v.toFixed(5)).join(',')} ${r.deck}: ${Object.entries(r.across).map(([l, q]) => `${l} from ${q.from.toFixed(1)} over ${q.m.toFixed(1)} of ${r.m.toFixed(0)} m`).join(', ')}`);
}

export interface Piece { row: UnderDeck; pts: V[]; cells: Set<string>; lead: [V[], V[]] }

/** Every piece of a street or path that lies under a deck, citywide. `only`: these way ids; `within`: only under the decks that touch these cells. */
export async function underDeckPieces(store: GroundStore, read: (p: string) => Promise<Uint8Array>, only?: readonly number[], within?: ReadonlySet<string>): Promise<{ decks: number; pieces: Piece[] }> {
  const runtime = JSON.parse(readFileSync('data/crossings/runtime.json', 'utf8')), records = (Array.isArray(runtime) ? runtime : runtime.records) as { id: string; reviewed?: boolean; plan: { decks: { ring: V[]; carries: string }[] } }[];
  const every = [
    ...(JSON.parse(readFileSync('src/canalRecall/ownGround/railDeckRings.json', 'utf8')) as { id: string; ring: V[] }[]).map(d => ({ id: d.id, kind: 'rail' as const, geo: d.ring })),
    ...records.filter(r => r.reviewed).flatMap(r => r.plan.decks.filter(d => !/rail|metro|subway|tram/.test(d.carries)).map(d => ({ id: r.id, kind: 'road' as const, geo: d.ring }))),
    ...STACK_DECKS.decks.map(d => ({ id: `measured-${d.id}`, kind: 'road' as const, geo: band(d.p) })),
  ].map(d => { const ring = d.geo.map(p => toLocal(p[0], p[1]) as V), xs = ring.map(p => p[0]), ys = ring.map(p => p[1]); return { ...d, ring, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] as const }; });
  const cellsOf = (d: { box: readonly [number, number, number, number] }) => { const out: string[] = []; for (let x = d.box[0]; ; x = Math.min(x + 200, d.box[2])) { for (let y = d.box[1]; ; y = Math.min(y + 200, d.box[3])) { out.push(store.cellAt(x, y)); if (y >= d.box[3]) break; } if (x >= d.box[2]) break; } return out; };
  const decks = within ? every.filter(d => cellsOf(d).some(k => within.has(k))) : every, keys = new Set(decks.flatMap(cellsOf));
  // A way is filed in the cells it was cut for: the whole city's reading finds it by a neighbour's deck, a short one has to ask.
  if (within) for (const k of [...keys]) for (const n of GroundStore.neighbours(k)) keys.add(n);
  const ways = new Map<number, Way>();
  for (const k of keys) { const o = await read(`own-ground-osm-v1/cells/${k}.json.gz`).then(b => JSON.parse(new TextDecoder().decode(b)) as { ways: Way[] }).catch(() => null); for (const w of o?.ways ?? []) if (!only || only.includes(w.id)) ways.set(w.id, w); }
  const pieces: Piece[] = [];
  for (const w of ways.values()) {
    const t = w.tags;
    if (!ROADS.test(t.highway ?? '') || (t.bridge && t.bridge !== 'no') || t.indoor === 'yes' || t.conveying || (t.level && t.level !== '0') || Number(t.layer ?? 0) > 0) continue;
    const ll: V[] = [], pts: V[] = [];
    for (let i = 0; i + 1 < w.g.length; i++) { const a = w.g[i], b = w.g[i + 1], p = toLocal(a[0], a[1]), q = toLocal(b[0], b[1]), m = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]))); for (let k = 0; k < m + (i + 2 === w.g.length ? 1 : 0); k++) { pts.push([p[0] + (q[0] - p[0]) * k / m, p[1] + (q[1] - p[1]) * k / m]); ll.push([a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m]); } }
    for (const d of decks) {
      let from = -1;
      for (let i = 0; i <= pts.length; i++) {
        const on = i < pts.length && pts[i][0] >= d.box[0] && pts[i][0] <= d.box[2] && pts[i][1] >= d.box[1] && pts[i][1] <= d.box[3] && inside(d.ring, pts[i][0], pts[i][1]);
        if (on && from < 0) from = i;
        if (!on && from >= 0) { const run = pts.slice(from, i), at = ll[(from + i) >> 1]; if (run.length >= 3) pieces.push({ row: { way: w.id, name: t.name ?? '', highway: t.highway, deck: d.id, kind: d.kind, at, ring: insideA10(at), m: run.length - 1, lift: 0, across: {} }, pts: run, cells: new Set(run.map(p => store.cellAt(p[0], p[1]))), lead: [pts.slice(Math.max(0, from - LEAD_M), from), pts.slice(i, i + LEAD_M)] }); from = -1; }
      }
    }
  }
  return { decks: decks.length, pieces };
}

/** What stands across the rider on the pieces through the built cell `k`, added to their rows. */
export function acrossCell(store: GroundStore, c: BuiltCell, k: string, pieces: readonly Piece[]): void {
  for (const p of pieces) {
    if (!p.cells.has(k)) continue;
    const x0 = Math.min(...p.pts.map(q => q[0])) - 1, x1 = Math.max(...p.pts.map(q => q[0])) + 1, y0 = Math.min(...p.pts.map(q => q[1])) - 1, y1 = Math.max(...p.pts.map(q => q[1])) + 1;
    const k0 = `@${k}`, seen = new Map<string, number>();
    const near = { ...c, layers: Object.fromEntries(Object.entries(c.layers).filter(([, m]) => m?.indices).map(([l, m]) => { const P = m!.positions, I = m!.indices, o: number[] = []; for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, e = I[t + 2] * 3; if (Math.max(P[a], P[b], P[e]) > x0 && Math.min(P[a], P[b], P[e]) < x1 && Math.max(P[a + 1], P[b + 1], P[e + 1]) > y0 && Math.min(P[a + 1], P[b + 1], P[e + 1]) < y1) o.push(I[t], I[t + 1], I[t + 2]); } return [l, { ...m!, indices: o }]; })) } as unknown as BuiltCell;
    for (const back of [false, true]) {
      const line = ride(store, back ? [...p.lead[1]].reverse() : p.lead[0], back ? [...p.pts].reverse() : p.pts), where = new Map<string, Set<number>>();
      for (const [x, y, z] of line) p.row.lift = Math.max(p.row.lift, z - store.surface.ground(x, y));
      for (const [l, from] of acrossRider([near], line, where)) { const had = p.row.across[l], m = where.get(l)!.size / 2, k = `${l}${k0}`, other = seen.get(k) ?? 0; p.row.across[l] = { from: Math.min(had?.from ?? 99, from), m: (had?.m ?? 0) - other + Math.max(other, m) }; seen.set(k, Math.max(other, m)); }
    }
  }
}

async function main(): Promise<void> {
  const merge = arg('merge');
  if (merge) { const rows = merge.split(',').flatMap(f => JSON.parse(readFileSync(f, 'utf8')) as UnderDeck[]), by = new Map<string, UnderDeck>(); for (const r of rows) { const k = `${r.way} ${r.deck} ${r.at}`, had = by.get(k); if (!had) { by.set(k, r); continue; } for (const [l, q] of Object.entries(r.across)) { had.lift = Math.max(had.lift, r.lift); const o = had.across[l]; had.across[l] = o ? { from: Math.min(o.from, q.from), m: o.m + q.m } : q; } } const all = [...by.values()]; if (arg('out')) writeFileSync(arg('out')!, JSON.stringify(all)); report(all); return; }
  const read = async (p: string) => { const b = readFileSync(`public/data/extracts/amsterdam/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
  const store = new GroundStore(read, { parks: true, roads: true, rails: true, ...(process.argv.includes('--levels') ? { levels: true } : {}), ...(process.argv.includes('--registered') ? { dryWayDecks: 'registered' as const } : {}), ...(process.env.VIADUCT_OPTS ? JSON.parse(process.env.VIADUCT_OPTS) as object : {}) });
  await store.init();
  const { decks, pieces } = await underDeckPieces(store, read, arg('ways')?.split(',').map(Number));
  const [i, n] = (arg('shard') ?? '0/1').split('/').map(Number), cells = [...new Set(pieces.flatMap(p => [...p.cells]))].sort().filter((_, k) => k % n === i);
  console.error(`${decks} decks, ${pieces.length} pieces, ${cells.length} cells`);
  for (const k of cells) {
    const c = buildCell(await store.cellInput(k, 0));
    acrossCell(store, c, k, pieces);
    store.forgetCells(new Set(GroundStore.neighbours(k)));
  }
  // A shard answers for the pieces with a cell of its own; a piece over two shards' cells is in both, and --merge adds them up.
  const mine = new Set(cells), rows = pieces.filter(p => [...p.cells].some(k => mine.has(k))).map(p => p.row);
  if (arg('out')) writeFileSync(arg('out')!, JSON.stringify(rows));
  report(rows);
}
if (process.argv[1]?.endsWith('check-under-decks.ts')) void main();
