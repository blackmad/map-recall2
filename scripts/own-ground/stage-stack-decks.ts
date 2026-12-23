// The levels of the bridges check-undecked-bridges.ts finds lying on the street (stackDecks.ts reads the result).
//
// Seeds are the ways of check-undecked-bridges.known.json (`--ways` for some); the bridge ways joined to them end to end
// come along, so a viaduct is whole. Along each way, every STEP_M: the AHN4 surface model across the middle SIDE_M
// either side (a high quantile: OSM lines run beside a narrow bridge), left out where a higher bridge crosses over it,
// then a robust line through FIT_M either side (Theil-Sen), so lorries, lamps and trees fall away. Stretches nothing
// carries yet and that stand LIFT_M over the relief become pieces of at most PIECE_M.
//
//   node --import tsx scripts/own-ground/stage-stack-decks.ts [--ways=id,…] [--jobs=6] [--light] [--to=<file>] [--report=<file>]
//
// The ground is the game's, with the streets under these decks let down (stackDeckFloors.json): run stage-stack-floors.ts after
// a change here, then this once more, so a deck reaches the ground that is left at its ends.
//
// The surface model comes from PDOK (sources.ts, cached under CROSSINGS_RAW); a tile is fetched once.
import { fork } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GroundStore, fromLocal, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { claimSpan } from '../../src/canalRecall/ownGround/registeredDecks.ts';
import { LIGHT_HIGHWAY, wayDeckHighway } from '../../src/canalRecall/ownGround/wayDecks.ts';
import type { StackDeckFile } from '../../src/canalRecall/ownGround/stackDecks.ts';
import type { Vec2 } from '../../src/canalRecall/ownGround/surface.ts';
import { RoadIndex } from '../../src/canalRecall/ownGround/roadSurfaces.ts';
import type { RoadCell } from '../../src/canalRecall/ownGround/roadCells.ts';
import type { DeckProfile } from '../../src/canalRecall/elevation/bridgeDeck.ts';
import { ahn, type LngLat } from '../crossings/sources.ts';

export const STEP_M = 2, SIDE_M = 2, FIT_M = 20, LIFT_M = 0.3, LIFT_MIN_M = 0.6, GAP_M = 6, PAST_M = 4, PIECE_M = 120, MIN_RUN_M = 6, OVER_M = 9, MAX_GRADE = 0.1, CROSS_COS = 0.94, SMOOTH_M = 10, LOW_M = 2, BESIDE_M = 14, EXT_M = 300, EXT_TURN = 0.6, JOIN_Z_M = 2.5, JOIN_EASE_M = 30, RUN_OUT_M = 45, WAY_OFF_M = 0.8;
/** Under a roof the surface model shows the roof: no levels to read [w, s, e, n]. */
export const ROOFED: readonly { box: readonly [number, number, number, number]; what: string }[] = [{ box: [4.8965, 52.3785, 4.9045, 52.3815], what: 'the bus station on the IJ side of Centraal' }];
/** Ways left as they are: their deck would end metres up in the air (check-stack-ends.ts), each group with what is missing there. */
export const LEFT_OUT: ReadonlyMap<number, string> = new Map(([
  [[1245922252, 37614245], 'goes on into a building or a station'],
  [[7391533, 82951843], 'the raised drives of Schiphol, which go on beside the terminal without a bridge tag'],
  [[128818885, 128818880, 7051291, 7051288, 7051762, 7051767, 776070404, 686644154], 'the Burgemeester Stramanweg under the station: no surface to read under the tracks'],
  [[1175182752, 409282361, 39884823, 440995083], 'an older deck carries it, and its own would end in the air'],
  [[7375020, 1302354772, 37009942, 762535210], 'trees over the road where the bridge ends'],
  [[1353178320, 1353178315, 7043505, 38524657, 1217522734, 22146875, 259179435, 738357523, 817147839], 'joins the side of a wider bridge drawn short of it'],
  [[127556173, 9082072, 1268223855, 852430565], 'the surface model shows another bridge or a roof beside it'],
  [[7383476, 7383443, 7382919, 742235451, 7382935, 7382926, 7384510, 7384507, 7382949, 7382950, 673956733, 26956744], 'the tram or metro runs beside it at the same level: its deck would lie over the rails'],
  [[181175119, 181175212, 174273817, 46590552], 'its deck or ramp would come across the street or path beside it (check-under-decks.ts)'],
  [[1565876966, 1565876968, 1565876969, 94848140, 10211544, 10211542, 43281394], 'the Torontobrug over the Weesperzijde: a deck per lane, and holes between them'],
  [[49065734, 7051790, 9418902], 'the Burgemeester Stramanweg: its deck comes across the carriageway beside it (check-under-decks.ts)'],
  [[139155953, 139156018, 565513713, 1486896640, 1486896641, 1375575557, 1486901196, 1486901197, 1486901198, 1486901199, 33912477, 7044782, 7044784, 7044787, 7044795, 7046931], 'the A10 over the Gooiseweg: two decks share one surveyed outline, and the paving hangs between them'],
  [[35279864, 7038500], 'the Rijnkade: a bare trough across the road where its deck meets the drawbridge'],
  [[194902945, 270760758, 7370980], 'the Piet Heinkade beside the tram bridge: its piers and edges stand through the quay'],
  // check-under-decks.ts, 2026-12-22: with these on, a street or path under or beside them got something across the rider.
  [[1549630176, 7039650, 422941560, 324031775, 7362548, 1050601076, 1050601081, 584419987, 584419990, 792949606, 31427299, 319583938, 1377442868, 489637685, 28389856, 1233828601, 1566811034, 194345890, 7042879, 1136499565, 219528218, 73849938, 322903998, 7047777, 7049572, 325447127, 7051250, 194342218, 7385236, 531438246, 1221605945], 'blocks a street that joins it or passes under it'],
  [[7043170, 7043172, 1268223854, 1268223856, 1268223857, 762662220, 28658878, 604698474, 1489479680], 'the ground behind it climbs so slowly that no ramp is found'],
  [[7043151, 7043152, 707002638, 1142940877, 7041649, 1141513345, 26982270, 26982268, 7040584, 7040586, 852158263], 'a road or path beside it lies below: no room for its ramp'],
] as const).flatMap(([ids, why]) => ids.map(i => [i, why] as const)));
/** Viaducts kept to their own ends: run on for their far edge (SLANT_M), a triangle of the paving sags into the street below. */
const KEPT_SHORT = new Set([35949854]);
/** How far a way's end may lie past the surveyed deck and be trimmed to it. */
const SLANT_W = 12, SLANT_M = 14, SLANT_LOW_M = 0.8, TRIM_M = 20, TRIM_STEP_M = 0.35;
/** Viaducts whose road stands as high past the last bridge tag: the deck goes on to the ground there. */
const RUNS_ON = new Set([130106320, 140826822]);
interface Way { id: number; name?: string; light: boolean; layer: number; g: LngLat[] }
interface Report { id: number; name?: string; len: number; run: number; pieces: number; lift: number; grade: number; why?: string }

interface Staged { decks: StackDeckFile['decks']; report: Report[]; drop: string[]; /** The way decks that carry part of a way: gone, the way is staged once more. */ on: [number, string[]][] }

/** Theil-Sen through (s, z), read at `at`. */
export function robustAt(pts: readonly (readonly [number, number])[], at: number): number {
  const med = (v: number[]) => { v.sort((a, b) => a - b); return v.length % 2 ? v[v.length >> 1] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2; };
  if (pts.length < 3) return pts.length ? med(pts.map(p => p[1])) : NaN;
  const k: number[] = [];
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (pts[j][0] !== pts[i][0]) k.push((pts[j][1] - pts[i][1]) / (pts[j][0] - pts[i][0]));
  const m = med(k);
  return med(pts.map(p => p[1] - m * p[0])) + m * at;
}
/** Runs of `on`, gaps up to `gap` stations closed. */
export function runsOf(on: readonly boolean[], gap: number): [number, number][] {
  const out: [number, number][] = [];
  on.forEach((v, i) => { if (!v) return; const l = out[out.length - 1]; if (l && i - l[1] <= gap + 1) l[1] = i; else out.push([i, i]); });
  return out;
}
/** The stations a line needs to stay within `tol` of every one between, in (x, y) and z. */
export function simplify(p: readonly (readonly [number, number, number])[], tol = 0.05): number[] {
  const keep = new Set([0, p.length - 1]), stack: [number, number][] = [[0, p.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!; let worst = 0, at = -1;
    const L = Math.hypot(p[b][0] - p[a][0], p[b][1] - p[a][1]) || 1;
    for (let i = a + 1; i < b; i++) {
      const t = ((p[i][0] - p[a][0]) * (p[b][0] - p[a][0]) + (p[i][1] - p[a][1]) * (p[b][1] - p[a][1])) / (L * L);
      const d = Math.max(Math.hypot(p[a][0] + (p[b][0] - p[a][0]) * t - p[i][0], p[a][1] + (p[b][1] - p[a][1]) * t - p[i][1]), Math.abs(p[a][2] + (p[b][2] - p[a][2]) * t - p[i][2]));
      if (d > worst) { worst = d; at = i; }
    }
    if (worst > tol) { keep.add(at); stack.push([a, at], [at, b]); }
  }
  return [...keep].sort((a, b) => a - b);
}

/** A bridge way all under a higher one has no surface to read: between two pieces that end at its ends it runs straight. */
export function bridgeBlind(decks: StackDeckFile['decks'], ways: readonly { id: number; name?: string; g: readonly LngLat[] }[]): void {
  const m = (a: readonly number[], b: readonly number[]) => Math.hypot((b[0] - a[0]) * 68000, (b[1] - a[1]) * 111000), end = (p: LngLat) => decks.flatMap(d => [d.p[0], d.p[d.p.length - 1]]).find(q => m(q, p) < 1)?.[2];
  for (const w of ways) {
    const a = end(w.g[0]), b = end(w.g[w.g.length - 1]), s = [0]; if (a === undefined || b === undefined) continue;
    for (let i = 1; i < w.g.length; i++) s.push(s[i - 1] + m(w.g[i - 1], w.g[i]));
    decks.push({ id: `${w.id}-0`, ...(w.name ? { name: w.name } : {}), p: w.g.map((q, i) => [+q[0].toFixed(6), +q[1].toFixed(6), +(a + (b - a) * s[i] / s[s.length - 1]).toFixed(2)]) });
  }
}
/** Pieces that meet at a point (the next way of the same road) meet at one level, the mean, where they lie within JOIN_Z_M; each eases to it over JOIN_EASE_M. */
export function joinEnds(decks: StackDeckFile['decks']): void {
  const m = (a: readonly number[], b: readonly number[]) => Math.hypot((b[0] - a[0]) * 68000, (b[1] - a[1]) * 111000), ends = decks.flatMap(d => [{ d, end: 0 }, { d, end: 1 }]), at = (e: { d: { p: number[][] }; end: number }) => (e.end ? e.d.p[e.d.p.length - 1] : e.d.p[0]), done = new Set<unknown>(), shifts: { d: { p: number[][] }; end: number; by: number }[] = [];
  const cell = (p: readonly number[], i = 0, j = 0) => `${Math.floor(p[0] * 20000) + i},${Math.floor(p[1] * 20000) + j}`, by = new Map<string, typeof ends>();
  for (const e of ends) by.set(cell(at(e)), [...(by.get(cell(at(e))) ?? []), e]);
  for (const e of ends) {
    if (done.has(e)) continue;
    const l = [-1, 0, 1].flatMap(i => [-1, 0, 1].flatMap(j => by.get(cell(at(e), i, j)) ?? [])).filter(o => !done.has(o) && m(at(o), at(e)) < 0.5), z = l.map(o => at(o)[2]);
    if (l.length < 2 || Math.max(...z) - Math.min(...z) > JOIN_Z_M) continue;
    const mean = z.reduce((a, b) => a + b, 0) / z.length;
    for (const o of l) { done.add(o); if (Math.abs(mean - at(o)[2]) > 0.02) shifts.push({ d: o.d, end: o.end, by: mean - at(o)[2] }); }
  }
  for (const { d, end, by: dz } of shifts) {
    const p = end ? [...d.p].reverse() : d.p, out: number[][] = []; let s0 = 0;
    for (let i = 0; i < p.length; i++) {
      const l = i ? m(p[i - 1], p[i]) : 0;
      if (i && s0 < JOIN_EASE_M && s0 + l > JOIN_EASE_M + 1) { const f = (JOIN_EASE_M - s0) / l; out.push(p[i].map((v, k) => (k < 2 ? +(p[i - 1][k] + (v - p[i - 1][k]) * f).toFixed(6) : +(p[i - 1][k] + (v - p[i - 1][k]) * f).toFixed(2)))); }
      s0 += l; out.push([p[i][0], p[i][1], +(p[i][2] + dz * Math.max(0, 1 - s0 / JOIN_EASE_M)).toFixed(2)]);
    }
    d.p = end ? out.reverse() : out;
  }
}
/** The pieces of roads for cars, and of the cycle and foot ways that run along one of them (most of their points within BESIDE_M): bridges for bikes or feet alone stay out unless `--light`. */
export function withRoads(decks: readonly StackDeckFile['decks'][number][], light: (way: number) => boolean): StackDeckFile['decks'] {
  const wayOf = (d: { id: string }) => Number(d.id.split('-')[0]), at = (p: readonly number[]) => toLocal(p[0], p[1]) as Vec2, roads = decks.filter(d => !light(wayOf(d))).map(d => d.p.map(at));
  const near = ([x, y]: Vec2) => roads.some(r => r.some((a, i) => { const b = r[i + 1]; if (!b) return false; const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y) <= BESIDE_M; }));
  // A way comes along whole, or not at all. (Those that rode on a deck that goes count as roads: they keep one.)
  const beside = new Map<number, [number, number]>();
  for (const d of decks) if (light(wayOf(d))) { const p = d.p.map(at), mid = p.slice(1).map((b, i): Vec2 => [(p[i][0] + b[0]) / 2, (p[i][1] + b[1]) / 2]), all = [...p, ...mid], c = beside.get(wayOf(d)) ?? [0, 0]; beside.set(wayOf(d), [c[0] + all.filter(near).length, c[1] + all.length]); }
  return decks.filter(d => { const c = beside.get(wayOf(d)); return !c || c[0] > c[1] / 2; });
}

/** Does most of a line lie on the deck? */
function onDeck(q: DeckProfile, g: readonly Vec2[]): boolean {
  let on = 0, all = 0;
  for (let i = 0; i + 1 < g.length; i++) { const l = Math.hypot(g[i + 1][0] - g[i][0], g[i + 1][1] - g[i][1]), n = Math.max(1, Math.round(l / 2)); for (let j = 0; j < n; j++) { const x = g[i][0] + (g[i + 1][0] - g[i][0]) * (j + 0.5) / n, y = g[i][1] + (g[i + 1][1] - g[i][1]) * (j + 0.5) / n; all++; if (x >= q.bbox[0] && x <= q.bbox[2] && y >= q.bbox[1] && y <= q.bbox[3] && q.x.some((v, k) => q.s[k] >= q.deck[0] && q.s[k] <= q.deck[1] && Math.hypot(v - x, q.y[k] - y) <= Math.max(q.halfWidth[k], q.edges?.left[k] ?? 0, q.edges?.right[k] ?? 0))) on++; } }
  return on > all / 2;
}

const ROOT = 'public/data/extracts/amsterdam';
const newStore = async () => { const s = new GroundStore(async p => { const b = readFileSync(join(ROOT, p)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); }, { parks: true, roads: true, rails: true, stackDecks: false, stackFloors: true }); await s.init(); return s; };

async function bridges(store: GroundStore): Promise<Map<number, Way>> {
  const out = new Map<number, Way>();
  for (const k of store.osmCells) for (const w of (await store.osmCell(k))?.ways ?? []) {
    const t = w.tags;
    if (out.has(w.id) || !wayDeckHighway(t.highway) || !t.bridge || t.bridge === 'no' || t.tunnel) continue;
    out.set(w.id, { id: w.id, ...(t.name ? { name: t.name } : {}), light: LIGHT_HIGHWAY.has(t.highway!), layer: Number(t.layer ?? 1) || 0, g: w.g as LngLat[] });
  }
  return out;
}

/** Every road by its end nodes: where a bridge way stops, the road that goes on. */
async function roads(store: GroundStore): Promise<Map<string, Road[]>> {
  const out = new Map<string, Road[]>(), seen = new Set<number>();
  for (const k of store.osmCells) for (const w of (await store.osmCell(k))?.ways ?? []) {
    const t = w.tags;
    if (seen.has(w.id) || !wayDeckHighway(t.highway) || (t.tunnel && t.tunnel !== 'no')) continue;
    seen.add(w.id); const r: Road = { id: w.id, bridge: !!t.bridge && t.bridge !== 'no', g: w.g as LngLat[] };
    for (const p of [w.g[0], w.g[w.g.length - 1]] as LngLat[]) out.set(nodeKey(p), [...(out.get(nodeKey(p)) ?? []), r]);
  }
  return out;
}
interface Road { id: number; bridge: boolean; g: LngLat[] }
const nodeKey = (p: LngLat) => `${p[0].toFixed(6)},${p[1].toFixed(6)}`;
/** Past a bridge way's end, where no bridge way joins it: the road's own line on from there, at most EXT_M (an OSM bridge often stops short of the abutment). */
export function onFrom(g: readonly LngLat[], from: ReadonlyMap<string, readonly Road[]>, toXY: (p: LngLat) => Vec2, max = EXT_M): Vec2[] {
  const out: Vec2[] = [toXY(g[g.length - 1])], used = new Set<number>(); let prev = toXY(g[g.length - 2]), end = g[g.length - 1], left = max;
  while (left > 0) {
    const at = toXY(end), next = (from.get(nodeKey(end)) ?? []).filter(r => !used.has(r.id) && !(r.g.length === g.length && r.g.every((p, i) => p === g[i] || p === g[g.length - 1 - i])));
    if (next.some(r => r.bridge)) break;
    const dir = Math.atan2(at[1] - prev[1], at[0] - prev[0]), lines = next.map(r => { const l = nodeKey(r.g[0]) === nodeKey(end) ? r.g : [...r.g].reverse(), b = toXY(l[1]), t = Math.atan2(b[1] - at[1], b[0] - at[0]) - dir; return { r, l, turn: Math.abs(Math.atan2(Math.sin(t), Math.cos(t))) }; }).sort((a, b) => a.turn - b.turn), go = lines[0];
    if (!go || go.turn > EXT_TURN) break;
    used.add(go.r.id);
    for (let i = 1; i < go.l.length && left > 0; i++) { const a = out[out.length - 1], b = toXY(go.l[i]), l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!l) continue; const f = Math.min(1, left / l); prev = a; out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); left -= l; }
    end = go.l[go.l.length - 1];
  }
  return out.slice(1);
}
/** From the bridge's last station `e` on along `dir`, where the surface model shows trees or a roof (`bad`) before the ground comes up: the line to the first ground within reach of the deck's level. Null: nothing in the way, or no such ground within RUN_OUT_M. */
export function runOut(z: readonly number[], land: readonly number[], s: readonly number[], e: number, dir: 1 | -1, bad: readonly boolean[]): number[] | null {
  let blocked = false;
  for (let k = e; k >= 0 && k < z.length && Math.abs(s[k] - s[e]) <= RUN_OUT_M; k += dir) { if (k !== e && z[k] - land[k] < LIFT_M && !blocked) return null; blocked ||= bad[k] || bad[Math.max(0, k - 5)]; }
  if (!blocked) return null;
  for (let k = e + dir; k >= 0 && k < z.length && Math.abs(s[k] - s[e]) <= RUN_OUT_M; k += dir) {
    const d = Math.abs(s[k] - s[e]); if (Math.abs(land[k] - z[e]) > 0.2 + 0.05 * d) continue;
    return Array.from({ length: Math.abs(k - e) + 1 }, (_, i) => z[e] + (land[k] - z[e]) * Math.abs(s[e + dir * i] - s[e]) / d);
  }
  return null;
}
/**
 * The paving's level in one row of samples across a cycle or foot way, sorted. Its line may run beside a narrow bridge (the low samples
 * are water) or beside the steel of an arch (the high ones, up to 20 m on the Zuiderzeeweg's bridges: their cycle paths stood 1 m
 * over the road): the highest level that at least PAVED_N samples agree on within PAVED_M, else a high quantile.
 */
const PAVED_N = 4, PAVED_M = 0.15;
export function pathLevel(z: readonly number[]): number {
  for (let j = z.length - 1; j >= PAVED_N - 1; j--) if (z[j] - z[j - PAVED_N + 1] <= PAVED_M) return z[j - (PAVED_N >> 1)];
  return z[Math.floor(z.length * 0.7)];
}
/** Over a stretch no road could follow (a gantry, another bridge's rail): straight between what stands either side, as wide as it takes to stay under `grade`. Null: nothing firm on one side. */
export function overCliffs(z: readonly number[], s: readonly number[], bad: readonly boolean[], grade: number): number[] | null {
  const out = [...z];
  for (const [i, j] of runsOf(bad, 10)) {
    let a = i - 2, b = j + 7;
    while (a >= 0 && b < z.length && Math.abs(z[b] - z[a]) / (s[b] - s[a]) > grade) { a--; b++; }
    if (a < 0 || b >= z.length || s[b] - s[a] > 250) return null;
    for (let k = a + 1; k < b; k++) out[k] = z[a] + (z[b] - z[a]) * (s[k] - s[a]) / (s[b] - s[a]);
  }
  return out;
}

async function stage(ids: readonly number[], gone: ReadonlySet<string> = new Set()): Promise<Staged> {
  let store = await newStore(); const ways = await bridges(store), net = await roads(store), xy = (p: LngLat) => toLocal(p[0], p[1]) as Vec2, datum = store.relief.sceneDatumNAP, decks: StackDeckFile['decks'] = [], report: Report[] = [], prepared = new Set<string>(), votes = new Map<string, { low: number; level: number; deck: DeckProfile }>(), queue = [...ids], seen = new Set(ids), on = new Map<number, Set<string>>();
  const lines = [...ways.values()].map(w => { const g = w.g.map(p => toLocal(p[0], p[1]) as Vec2), xs = g.map(p => p[0]), ys = g.map(p => p[1]); return { w, g, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }; });
  for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
    if (prepared.size > 40) { store = await newStore(); prepared.clear(); }
    const w = ways.get(id)!, before = onFrom([...w.g].reverse(), net, xy).reverse(), g = [...before, ...w.g.map(xy), ...onFrom(w.g, net, xy)], st: { p: Vec2; n: Vec2; s: number }[] = [];
    let s0 = 0;
    for (let i = 0; i + 1 < g.length; i++) { const [a, b] = [g[i], g[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(l / STEP_M)); if (!l) continue; for (let j = st.length ? 1 : 0; j <= n; j++) st.push({ p: [a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n], n: [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], s: s0 + l * j / n }); s0 += l; }
    // The way itself: what lies before and after is the road that goes on from it.
    const lenOf = (v: readonly Vec2[]) => v.slice(1).reduce((q, b, i) => q + Math.hypot(b[0] - v[i][0], b[1] - v[i][1]), 0), own0 = before.length ? lenOf([...before, xy(w.g[0])]) : 0, own1 = own0 + lenOf(w.g.map(xy)), own = (i: number) => st[i].s > own0 - 1 && st[i].s < own1 + 1;
    const done = (why: string) => report.push({ id, ...(w.name ? { name: w.name } : {}), len: +s0.toFixed(0), run: 0, pieces: 0, lift: 0, grade: 0, why });
    if (st.length < 3) { done('too short'); continue; }
    if (ROOFED.some(({ box: b }) => w.g.some(p => p[0] > b[0] && p[1] > b[1] && p[0] < b[2] && p[1] < b[3]))) { done('under a roof'); continue; }
    const cells = new Set(st.map(q => store.cellAt(q.p[0], q.p[1])));
    for (const k of cells) if (store.osmCells.has(k) && !prepared.has(k)) { await store.cellInput(k, 0); prepared.add(k); }
    // Under a higher bridge (one that crosses: not the other carriageway beside it) the surface model shows that one.
    const over = lines.filter(o => o.w.layer > w.layer), under = st.map(({ p: [x, y], n }) => over.some(o => x > o.box[0] - OVER_M && x < o.box[2] + OVER_M && y > o.box[1] - OVER_M && y < o.box[3] + OVER_M && o.g.some((a, i) => { const b = o.g[i + 1]; if (!b) return false; const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y) < OVER_M && Math.abs(dx * n[1] - dy * n[0]) / (Math.hypot(dx, dy) || 1) < CROSS_COS; })));
    const raw: [number, number][] = [];
    for (let i = 0; i < st.length; i += 100) {
      const part = st.slice(i, i + 101), ll = part.map(q => fromLocal(q.p[0], q.p[1])), m = 0.0001;
      const dsm = await ahn('dsm_05m', [Math.min(...ll.map(q => q[0])) - m, Math.min(...ll.map(q => q[1])) - m, Math.max(...ll.map(q => q[0])) + m, Math.max(...ll.map(q => q[1])) + m]);
      part.slice(0, i + 100 < st.length ? 100 : undefined).forEach((q, j) => {
        if (under[i + j]) return;
        const z: number[] = [];
        for (let t = -SIDE_M; t <= SIDE_M; t += 0.5) { const v = dsm.at(fromLocal(q.p[0] + q.n[0] * t, q.p[1] + q.n[1] * t) as LngLat); if (v === v) z.push(v); }
        z.sort((a, b) => a - b); if (z.length >= 4) raw.push([q.s, w.light ? pathLevel(z) : z[Math.floor(z.length * 0.55)]]);
      });
    }
    if (raw.length < 3) { done('no surface model'); continue; }
    const fit = (from: [number, number][]) => st.map(q => { let r = FIT_M, v: [number, number][]; do { v = from.filter(p => Math.abs(p[0] - q.s) <= r); r *= 1.5; } while (v.length < 5 && r < 200); return robustAt(v, q.s); });
    let z = fit(raw);
    // Something long on the deck (a gantry, a roof, a tree row) or a gap in it: no road is that steep. Refit without it.
    const steep = (v: readonly number[]) => v.map((_, i) => { const j = Math.min(v.length - 1, i + 5), k = Math.max(0, j - 5); return Math.abs(v[j] - v[k]) / ((st[j].s - st[k].s) || 1) > MAX_GRADE; });
    for (let pass = 0; pass < 2 && steep(z).some(Boolean); pass++) {
      const bad = runsOf(steep(z), Math.round(40 / STEP_M)).map(([i, j]) => [st[i].s - 4, st[Math.min(st.length - 1, j + 5)].s + 4]), left = raw.filter(p => !bad.some(b => p[0] >= b[0] && p[0] <= b[1]));
      if (left.length < raw.length * 0.6) break;
      // Across the gap: straight between what stands either side.
      const zs = left.length ? fit(left) : z; z = st.map((q, i) => { const b = bad.find(v => q.s >= v[0] && q.s <= v[1]); if (!b) return zs[i]; const l = st.filter(v => v.s < b[0]).length - 1, r = st.findIndex(v => v.s > b[1]); return l < 0 ? zs[r] : r < 0 ? zs[l] : zs[l] + (zs[r] - zs[l]) * (q.s - st[l].s) / (st[r].s - st[l].s); });
    }
    const level = steep(z).some(Boolean) ? overCliffs(z, st.map(q => q.s), steep(z), MAX_GRADE * 0.7) : null; if (level) z = level;
    // Trees over the road beyond the bridge: there the deck runs on at its last level to the ground that meets it.
    const xs = st.map(q => q.p[0]), ys = st.map(q => q.p[1]); await store.ensureRelief([Math.min(...xs) - 20, Math.min(...ys) - 20, Math.max(...xs) + 20, Math.max(...ys) + 20]);
    const land = st.map(q => store.surface.relief(q.p[0], q.p[1]) + datum), mine = st.map((_, i) => own(i)), first = mine.indexOf(true), last = mine.lastIndexOf(true);
    for (const [e, dir, l] of [[last, 1, runOut(z, land, st.map(q => q.s), last, 1, steep(z))], [first, -1, runOut(z, land, st.map(q => q.s), first, -1, steep(z))]] as const) if (l) for (let k = e, i = 0; k >= 0 && k < z.length; k += dir, i++) z[k] = i < l.length ? l[i] : land[k];
    const cliff = steep(z);
    z = st.map((q, i) => { let v = 0, m = 0; for (let k = i; k < st.length && st[k].s - q.s <= SMOOTH_M; k++) { const j = 2 * i - k; if (j < 0) break; v += z[k] + z[j]; m += 2; } return v / m; });
    // Carried already: a deck at the measured level. One far under it (a way deck over a ditch, laid at the banks' level) goes.
    const near = [...new Set([...cells].flatMap(k => GroundStore.neighbours(k)))].flatMap(k => store.decks(k)), sunk: string[] = [], carried = st.map(({ p: [x, y], n }, i) => {
      let level = false;
      for (const d of near) {
        const q = d.profile, sp = claimSpan(q);
        if (gone.has(q.id) || x < q.bbox[0] || x > q.bbox[2] || y < q.bbox[1] || y > q.bbox[3]) continue;
        const at = q.x.findIndex((v, k) => q.s[k] >= sp[0] && q.s[k] <= sp[1] && Math.hypot(v - x, q.y[k] - y) <= Math.max(q.halfWidth[k], q.edges?.left[k] ?? 0, q.edges?.right[k] ?? 0));
        if (at < 0) continue;
        // One that crosses, over or under this way, carries another road.
        const b = Math.min(q.x.length - 1, at + 1), a = Math.max(0, b - 1), dx = q.x[b] - q.x[a], dy = q.y[b] - q.y[a], off = d.z[at] - (z[i] - datum);
        if (off > LOW_M || (off < -LOW_M && Math.abs(dx * n[1] - dy * n[0]) / (Math.hypot(dx, dy) || 1) < CROSS_COS)) continue;
        if (off < -LOW_M && q.family !== 'way-deck') { sunk.push(q.id); continue; }
        const v = votes.get(q.id) ?? { low: 0, level: 0, deck: q }; votes.set(q.id, v);
        if (Math.abs(off) > (q.family === 'way-deck' ? WAY_OFF_M : LOW_M)) v.low++; else { v.level++; level = true; if (q.family === 'way-deck') on.set(id, (on.get(id) ?? new Set()).add(q.id)); }
      }
      return level;
    });
    if (sunk.length > 2) { done(`a measured bridge lies lower: ${sunk[0]}`); continue; }
    // Still steep: another structure stands over the way there; that stretch is left alone.
    for (const [i, j] of runsOf(cliff, 0)) for (let k = Math.max(0, i - 3); k <= Math.min(z.length - 1, j + 8); k++) carried[k] = true;
    if (carried.every(Boolean) && cliff.some(Boolean)) { done('steep: the surface model shows no road'); continue; }
    // Beyond its own ends the deck goes as far as the survey's deck does; past that the road stands on its embankment (stackDeckRamps.json).
    const bx = [Math.min(...xs) - 5, Math.min(...ys) - 5, Math.max(...xs) + 5, Math.max(...ys) + 5] as [number, number, number, number], idx = await RoadIndex.paced([null, ...await Promise.all([...new Set([...cells].flatMap(k => GroundStore.neighbours(k)))].map(k => (store as unknown as { roadCell(k: string): Promise<RoadCell | null> }).roadCell(k)))], bx, async () => {}, false);
    if (!RUNS_ON.has(id)) for (const [e, dir] of [[first, -1], [last, 1]] as const) { let k = e + dir, gap = 0; for (; k >= 0 && k < st.length; k += dir) { if (idx.onDeck(st[k].p[0], st[k].p[1])) gap = 0; else if (++gap > 2) break; } for (let j = k - dir * (gap > 2 ? 2 : gap); j >= 0 && j < st.length; j += dir) if (!own(j)) carried[j] = true; }
    // The road's far edge may leave the embankment first (a bridge at a slant): on until its whole width stands on the ground.
    if (!RUNS_ON.has(id) && !KEPT_SHORT.has(id)) for (const [e, dir] of [[first, -1], [last, 1]] as const) {
      let k = e; while (st[k + dir] && !carried[k + dir]) k += dir;
      if (carried[k]) continue;
      const hangs = (j: number): boolean => { const { p: [x, y], n } = st[j]; for (const sg of [1, -1]) for (let t = 0; t <= SLANT_W; t += 1) { const u = x + n[0] * t * sg, v = y + n[1] * t * sg; if (!idx.onDeck(u, v) && idx.classAt(u, v) !== 'carriage') break; if (z[j] - datum - store.surface.relief(u, v) > SLANT_LOW_M) return true; } return false; };
      let to = k; for (let j = k + dir; st[j] && Math.abs(st[j].s - st[k].s) <= SLANT_M && hangs(j); j += dir) to = j;
      if (Math.abs(z[to] - land[to]) > TRIM_STEP_M) to = k;
      for (let j = k + dir; to !== k && j !== to + dir; j += dir) carried[j] = false;
    }
    // The mapped way often runs on past the surveyed deck onto the abutment: there the road's own paving shows, not a bare deck.
    const joins = (p: LngLat) => (net.get(nodeKey(p)) ?? []).some(r => r.id !== id && r.bridge);
    if (!RUNS_ON.has(id)) for (const [e, dir, p] of [[first, 1, w.g[0]], [last, -1, w.g[w.g.length - 1]]] as const) {
      if (joins(p)) continue;
      let k = e; while (k >= first && k <= last && Math.abs(st[k].s - st[e].s) <= TRIM_M && !idx.onDeck(st[k].p[0], st[k].p[1])) k += dir;
      if (k < first || k > last || Math.abs(st[k].s - st[e].s) > TRIM_M) continue;
      let level = true; for (let j = e; j !== k + dir; j += dir) level &&= Math.abs(z[j] - land[j]) < TRIM_STEP_M;
      if (level) for (let j = e; j !== k; j += dir) carried[j] = true;
    }
    const lift = z.map((v, i) => v - land[i]), step = s0 / (st.length - 1);
    let n = 0, total = 0, top = 0, grade = 0;
    for (const free of runsOf(carried.map(v => !v), 0)) for (const [a0, b0] of runsOf(lift.map((v, i) => v >= LIFT_M && i >= free[0] && i <= free[1]), Math.round(GAP_M / step))) {
      const a = Math.max(free[0], a0 - Math.round(PAST_M / step)), b = Math.min(free[1], b0 + Math.round(PAST_M / step));
      if (!st.slice(a0, b0 + 1).some((_, i) => own(a0 + i))) continue;
      if (st[b].s - st[a].s < MIN_RUN_M || Math.max(...lift.slice(a, b + 1)) < LIFT_MIN_M) continue;
      const parts = Math.ceil((st[b].s - st[a].s) / PIECE_M);
      for (let k = 0; k < parts; k++) {
        const i0 = a + Math.round((b - a) * k / parts), i1 = a + Math.round((b - a) * (k + 1) / parts), line = Array.from({ length: i1 - i0 + 1 }, (_, i) => [st[i0 + i].p[0], st[i0 + i].p[1], z[i0 + i]] as [number, number, number]);
        decks.push({ id: `${id}-${n++}`, ...(w.name ? { name: w.name } : {}), p: simplify(line).map(i => { const [lng, lat] = fromLocal(line[i][0], line[i][1]); return [+lng.toFixed(6), +lat.toFixed(6), +line[i][2].toFixed(2)]; }) });
        for (let i = i0; i + 5 <= i1; i++) grade = Math.max(grade, Math.abs(z[i + 5] - z[i]) / (st[i + 5].s - st[i].s));
      }
      total += st[b].s - st[a].s; top = Math.max(top, ...lift.slice(a, b + 1));
    }
    // What else rode on a deck that goes needs its own.
    if (!queue.length) for (const v of votes.values()) if (v.low > v.level) for (const o of lines) if (!seen.has(o.w.id) && !LEFT_OUT.has(o.w.id) && onDeck(v.deck, o.g)) { seen.add(o.w.id); queue.push(o.w.id); }
    if (!n) done(carried.every((v, i) => v || !own(i)) ? 'carried' : `at ground level (lift ${Math.max(...lift).toFixed(1)} m)`);
    else report.push({ id, ...(w.name ? { name: w.name } : {}), len: +s0.toFixed(0), run: +total.toFixed(0), pieces: n, lift: +top.toFixed(1), grade: +grade.toFixed(3) });
  }
  return { decks, report, drop: [...votes].filter(([, v]) => v.low > v.level).map(([k]) => k), on: [...on].map(([i, k]) => [i, [...k]]) };
}

async function main(): Promise<void> {
  const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
  if (process.send) { process.on('message', ({ ids, gone }: { ids: number[]; gone: string[] }) => { void stage(ids, new Set(gone)).then(r => process.send!(r, () => process.exit(0)), e => { console.error(e); process.exit(1); }); }); return; }
  const store = await newStore(), ways = await bridges(store), known = JSON.parse(readFileSync(new URL('./check-undecked-bridges.known.json', import.meta.url), 'utf8')) as { undecked: Record<string, number>; exceptions: Record<string, string> };
  const seeds = (arg('ways')?.split(',') ?? Object.keys(known.undecked)).map(Number).filter(i => ways.has(i) && !(i in known.exceptions) && !LEFT_OUT.has(i));
  // Joined end to end (OSM shares the node).
  const ends = new Map<string, number[]>(), key = (p: LngLat) => `${p[0].toFixed(6)},${p[1].toFixed(6)}`, all = new Set(seeds), queue = [...seeds];
  for (const w of ways.values()) for (const p of [w.g[0], w.g[w.g.length - 1]]) ends.set(key(p), [...(ends.get(key(p)) ?? []), w.id]);
  while (queue.length) { const w = ways.get(queue.pop()!)!; for (const p of [w.g[0], w.g[w.g.length - 1]]) for (const i of ends.get(key(p)) ?? []) if (!all.has(i) && !LEFT_OUT.has(i)) { all.add(i); queue.push(i); } }
  // Neighbours in one job: they share cells and tiles.
  const cell = (i: number) => { const w = ways.get(i)!, [x, y] = toLocal(w.g[0][0], w.g[0][1]); return store.cellAt(x, y); }, spread = (some: readonly number[]): number[][] => {
    const order = [...some].sort((a, b) => cell(a) < cell(b) ? -1 : cell(a) > cell(b) ? 1 : a - b), chunks: number[][] = Array.from({ length: Math.min(Number(arg('jobs') ?? 6), order.length) }, () => []);
    const groups = new Map<string, number[]>(); for (const i of order) groups.set(cell(i), [...(groups.get(cell(i)) ?? []), i]);
    for (const g of [...groups.values()].sort((a, b) => b.length - a.length)) chunks.sort((a, b) => a.length - b.length)[0].push(...g);
    return chunks;
  };
  const run = (some: readonly number[], gone: readonly string[]) => Promise.all(spread(some).map((ids, i) => new Promise<Staged>((ok, no) => {
    const c = fork(fileURLToPath(import.meta.url), [], { execArgv: ['--max-old-space-size=5000', '--import', 'tsx'] }); let got: Staged | null = null;
    c.on('message', m => { got = m as Staged; }); c.on('exit', code => { if (got) ok(got); else no(new Error(`job ${i} exited ${code}`)); }); c.send({ ids, gone });
  })));
  let parts = await run([...all], []);
  // A deck that goes carried some ways in part at their level: those once more, without it.
  // A way left out keeps the deck it has.
  for (const p of parts) p.drop = p.drop.filter(k => !k.slice(3).split(/[+-]/).some(i => LEFT_OUT.has(Number(i))));
  const low = new Set(parts.flatMap(p => p.drop)), again = [...new Set(parts.flatMap(p => p.on).filter(([, k]) => k.some(v => low.has(v))).map(([i]) => i))];
  if (again.length) { const more = await run(again, [...low]), redo = new Set(again); parts = [...parts.map(p => ({ ...p, decks: p.decks.filter(d => !redo.has(Number(d.id.split('-')[0]))), report: p.report.filter(q => !redo.has(q.id)) })), ...more]; console.log(`${again.length} ways again without the decks that go`); }
  const light = (i: number) => ways.get(i)?.light ?? false, decks = ((d: StackDeckFile['decks']) => (process.argv.includes('--light') ? d : withRoads(d, i => light(i) && !again.includes(i))))([...new Map(parts.flatMap(p => p.decks).map(d => [d.id, d])).values()].sort((a, b) => a.id < b.id ? -1 : 1)), report = [...new Map(parts.flatMap(p => p.report).map(r => [r.id, r])).values()], laid = new Set(decks.map(d => d.id.split('-')[0])), drop = [...new Set(parts.flatMap(p => p.drop))].filter(k => { const i = k.slice(3).split(/[+-]/)[0]; return laid.has(i); }).sort();
  bridgeBlind(decks, report.filter(q => q.why === 'no surface model').map(q => ways.get(q.id)!));
  joinEnds(decks);
  writeFileSync(arg('to') ?? 'src/canalRecall/ownGround/stackDecks.json', `{"note":"stage-stack-decks.ts; levels from AHN4 dsm_05m, m NAP","drop":${JSON.stringify(drop)},"decks":[\n${decks.map(d => JSON.stringify(d)).join(',\n')}\n]}\n`);
  if (arg('report')) writeFileSync(arg('report')!, JSON.stringify(report, null, 1));
  console.log(`${seeds.length} seeds, ${all.size} ways: ${report.filter(r => r.pieces).length} get a deck, ${decks.length} pieces, ${drop.length} low decks go, ${report.reduce((s, r) => s + r.run, 0)} m; steepest ${Math.max(0, ...report.map(r => r.grade))}`);
  const why = new Map<string, number>(); for (const r of report) if (r.why) { const k = r.why.replace(/ \(.*|: .*/, ''); why.set(k, (why.get(k) ?? 0) + 1); } console.log([...why].map(([k, n]) => `${k}: ${n}`).join(', '));
}
if (process.argv[1]?.endsWith('stage-stack-decks.ts')) void main();
