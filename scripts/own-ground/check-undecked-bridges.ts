// Bridges drawn lying on the street they cross (David 2026-12-21: "How do we still have missing viaducts"). Where an OSM
// bridge way runs over a survey (BGT) road surface at relative height >= 1 and a second one at height 0 lies under it, a
// deck must be drawn: the game has two levels there, the ground alone draws one.
//
// Every bridge way is sampled each STEP_M; a station counts when both levels lie under it (a stack). Steps are left out: they
// climb from one level to the other. A station is decked when a
// deck top is the uppermost thing drawn there, or two drawn surfaces stand DECK_OVER_GROUND_M apart, or the uppermost
// stands DECK_OVER_RELIEF_M over the relief. A way with MIN_UNDECKED_M of undecked stack or more is undecked.
//
// check-undecked-bridges.known.json holds what is still undecked, way by way, with its metres: `undecked` may only
// shrink (a way that is not in it fails, one that grows by more than SLACK_M fails, one that now has its deck fails until
// it is taken out: --update rewrites the list and refuses to add to it), and `exceptions` the ways that rightly have no
// deck, each with why.
//
//   node --import tsx scripts/own-ground/check-undecked-bridges.ts [--jobs=4] [--cells=<key>,…] [--json=<file>] [--worst=20] [--update]
import { fork } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GroundStore, fromLocal, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { buildCell, GROUND_LAYERS, type BuiltCell } from '../../src/canalRecall/ownGround/groundCell.ts';
import { decodeRoadCell, type DecodedRoadSurface } from '../../src/canalRecall/ownGround/roadCells.ts';
import { pointInRing } from '../../src/canalRecall/ownGround/decks.ts';
import { wayDeckHighway } from '../../src/canalRecall/ownGround/wayDecks.ts';
import type { Vec2 } from '../../src/canalRecall/ownGround/surface.ts';

export const STEP_M = 2, DECK_OVER_GROUND_M = 2, DECK_OVER_RELIEF_M = 1.5, MIN_STACK_M = 3, MIN_UNDECKED_M = 4, SLACK_M = 3, LEVEL_ON_M = 0.3;
/** Drawn on a surface, not one: these say nothing about where the road lies. */
const NOT_SURFACE: ReadonlySet<string> = new Set(['deckBody', 'paint', 'kerb', 'bollard', 'furniture', 'hedge', 'water', 'quay', 'track', 'tram']);

export interface BridgeWay { id: number; hw: string; name?: string; stack: number; bad: number; at: [number, number]; cells: string[] }
export interface Known { undecked: Record<string, number>; exceptions: Record<string, string> }
interface Station { x: number; y: number; way: number; d: number }

/** Do a raised survey surface and a ground-level one both lie under (x, y)? */
export function isStack(surfaces: readonly Pick<DecodedRoadSurface, 'h' | 'rings'>[], x: number, y: number): boolean {
  let high = false, low = false;
  for (const s of surfaces) {
    if (s.h >= 1 ? high : s.h !== 0 || low) continue;
    if (!pointInRing(s.rings[0], x, y) || s.rings.slice(1).some(r => pointInRing(r, x, y))) continue;
    if (s.h >= 1) high = true; else low = true;
    if (high && low) return true;
  }
  return false;
}

/** The uppermost and lowest surface drawn over each point, and the uppermost one's layer. */
export function drawnAt(layers: BuiltCell['layers'], pts: readonly { x: number; y: number }[]): { top: number; low: number; layer: string }[] {
  const out = pts.map(() => ({ top: -Infinity, low: Infinity, layer: '' })), bins = new Map<string, number[]>(), BIN = 4;
  pts.forEach((p, i) => { const k = `${Math.floor(p.x / BIN)},${Math.floor(p.y / BIN)}`, l = bins.get(k); if (l) l.push(i); else bins.set(k, [i]); });
  for (const layer of GROUND_LAYERS) {
    const m = layers[layer];
    if (!m?.indices || NOT_SURFACE.has(layer)) continue;
    const P = m.positions, I = m.indices;
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, det = (P[b + 1] - P[c + 1]) * (P[a] - P[c]) + (P[c] - P[b]) * (P[a + 1] - P[c + 1]);
      if (Math.abs(det) < 1e-9) continue;
      const i1 = Math.floor(Math.max(P[a], P[b], P[c]) / BIN), j0 = Math.floor(Math.min(P[a + 1], P[b + 1], P[c + 1]) / BIN), j1 = Math.floor(Math.max(P[a + 1], P[b + 1], P[c + 1]) / BIN);
      for (let i = Math.floor(Math.min(P[a], P[b], P[c]) / BIN); i <= i1; i++) for (let j = j0; j <= j1; j++) for (const k of bins.get(`${i},${j}`) ?? []) {
        const { x, y } = pts[k], u = ((P[b + 1] - P[c + 1]) * (x - P[c]) + (P[c] - P[b]) * (y - P[c + 1])) / det, v = ((P[c + 1] - P[a + 1]) * (x - P[c]) + (P[a] - P[c]) * (y - P[c + 1])) / det;
        if (u < 0 || v < 0 || u + v > 1) continue;
        const z = u * P[a + 2] + v * P[b + 2] + (1 - u - v) * P[c + 2], o = out[k];
        if (z > o.top) { o.top = z; o.layer = layer; }
        if (z < o.low) o.low = z;
      }
    }
  }
  return out;
}

export const isDecked = (d: { top: number; low: number; layer: string }, relief: number): boolean => d.layer === 'deckTop' || d.top - d.low >= DECK_OVER_GROUND_M || (Number.isFinite(relief) && d.top - relief >= DECK_OVER_RELIEF_M);

/**
 * The stations of one way without a deck, in the way's order. The road that runs on from a decked station at that
 * station's own level (LEVEL_ON_M) is on the bridge too: at an abutment the bank rises to the road, so the road stands less than
 * DECK_OVER_RELIEF_M over it (motorway link 7047878, 5.42 m on the deck and 5.42 m over a 4.35 m bank). Measured from the
 * decked station, not from one station to the next, so a road that slopes down to the street does not pass.
 */
export function undecked(stations: readonly { top: number; low: number; layer: string; relief: number }[]): boolean[] {
  const decked = stations.map(s => isDecked(s, s.relief)), on = decked.slice();
  for (const [from, step] of [[0, 1], [stations.length - 1, -1]] as const) {
    let level: number | null = null;
    for (let i = from; i >= 0 && i < stations.length; i += step) {
      if (decked[i]) level = stations[i].top;
      else if (level !== null && Math.abs(stations[i].top - level) <= LEVEL_ON_M) on[i] = true;
      else level = null;
    }
  }
  return on.map(v => !v);
}

/** What the known list says about the measured ways: the lines to print as failures, and the list as it could now be. */
export function judge(ways: readonly BridgeWay[], known: Known, measured: (id: string) => boolean = () => true): { fails: string[]; next: Record<string, number> } {
  const fails: string[] = [], next: Record<string, number> = {}, now = new Map(ways.filter(w => w.bad >= MIN_UNDECKED_M).map(w => [String(w.id), w]));
  for (const [id, w] of now) {
    if (id in known.exceptions) continue;
    const was = known.undecked[id];
    if (was === undefined) fails.push(`new undecked bridge: way ${id} ${w.hw} ${w.name ?? ''}, ${w.bad} m of ${w.stack} at ${w.at.join(',')}`);
    else if (w.bad > was + SLACK_M) fails.push(`way ${id} ${w.name ?? w.hw}: ${w.bad} m undecked, was ${was}`);
    if (was !== undefined) next[id] = Math.min(was, w.bad);
  }
  for (const id of Object.keys(known.undecked)) if (!now.has(id)) { if (measured(id)) fails.push(`way ${id} has its deck now: take it off the list (--update)`); else next[id] = known.undecked[id]; }
  return { fails, next };
}

const ROOT = 'public/data/extracts/amsterdam';
async function measure(cells: readonly string[]): Promise<BridgeWay[]> {
  const read = async (p: string) => { const b = readFileSync(join(ROOT, p)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
  const store = new GroundStore(read, { parks: true, roads: true, rails: true, ...(process.env.VIADUCT_OPTS ? JSON.parse(process.env.VIADUCT_OPTS) as object : {}) });
  await store.init();
  const out: BridgeWay[] = [];
  for (const key of cells) {
    const osm = await store.osmCell(key), road = await store.roadCell(key), r = store.cellRect(key), x0 = Math.min(r[0], r[2]), y0 = Math.min(r[1], r[3]), x1 = Math.max(r[0], r[2]), y1 = Math.max(r[1], r[3]);
    const surfaces = road ? decodeRoadCell(road).surfaces : [], boxed = surfaces.map(s => { const xs = s.rings[0].map(p => p[0]), ys = s.rings[0].map(p => p[1]); return { s, b: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }; });
    const st: Station[] = [], ways = new Map<number, { hw: string; name?: string }>();
    for (const w of osm?.ways ?? []) {
      const t = w.tags;
      if (!wayDeckHighway(t.highway) || !t.bridge || t.bridge === 'no' || t.tunnel) continue;
      const g = w.g.map(q => toLocal(q[0], q[1]) as Vec2); let hit = false;
      for (let i = 0; i + 1 < g.length; i++) {
        const [ax, ay] = g[i], [bx, by] = g[i + 1], l = Math.hypot(bx - ax, by - ay), m = Math.max(1, Math.round(l / STEP_M));
        for (let q = 0; q < m; q++) {
          const f = (q + 0.5) / m, x = ax + (bx - ax) * f, y = ay + (by - ay) * f;
          if (x < x0 || x >= x1 || y < y0 || y >= y1) continue;
          if (isStack(boxed.filter(({ b }) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]).map(v => v.s), x, y)) { st.push({ x, y, way: w.id, d: l / m }); hit = true; }
        }
      }
      if (hit) ways.set(w.id, { hw: t.highway!, ...(t.name ? { name: t.name } : {}) });
    }
    if (st.length) {
      const cell = buildCell(await store.cellInput(key, 0)), drawn = drawnAt(cell.layers, st);
      await store.ensureRelief([x0 - 20, y0 - 20, x1 + 20, y1 + 20]);
      for (const [id, w] of ways) {
        let stack = 0, bad = 0, at: Vec2 | null = null;
        const own = st.flatMap((s, i) => s.way === id ? [{ ...drawn[i], relief: store.surface.relief(s.x, s.y), s }] : []), without = undecked(own);
        own.forEach(({ s }, i) => { stack += s.d; if (without[i]) { bad += s.d; at ??= [s.x, s.y]; } });
        const p = at ?? [st.find(s => s.way === id)!.x, st.find(s => s.way === id)!.y], [lng, lat] = fromLocal(p[0], p[1]);
        out.push({ id, ...w, stack, bad, at: [+lat.toFixed(6), +lng.toFixed(6)], cells: [key] });
      }
    }
    store.forgetCells(new Set(GroundStore.neighbours(key)));
  }
  return out;
}

/** One entry per way: a way runs through several cells. */
export function mergeWays(parts: readonly BridgeWay[]): BridgeWay[] {
  const by = new Map<number, BridgeWay>();
  for (const w of parts) { const o = by.get(w.id); if (!o) { by.set(w.id, { ...w, cells: [...w.cells] }); continue; } if (!o.bad && w.bad) o.at = w.at; o.stack += w.stack; o.bad += w.bad; o.cells.push(...w.cells); }
  return [...by.values()].filter(w => w.stack >= MIN_STACK_M).map(w => ({ ...w, stack: +w.stack.toFixed(1), bad: +w.bad.toFixed(1), cells: w.cells.sort() })).sort((a, b) => b.bad - a.bad || a.id - b.id);
}

async function main(): Promise<void> {
  const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3), file = fileURLToPath(new URL('./check-undecked-bridges.known.json', import.meta.url));
  if (process.send) { process.on('message', (cells: string[]) => { void measure(cells).then(w => process.send!(w, () => process.exit(0)), e => { console.error(e); process.exit(1); }); }); return; }
  const cells = arg('cells')?.split(',') ?? (JSON.parse(readFileSync(join(ROOT, 'roads-v1/cells.json'), 'utf8')) as { cells: string[] }).cells.slice().sort(), jobs = Math.min(Number(arg('jobs') ?? 4), cells.length);
  const parts = await Promise.all(Array.from({ length: jobs }, (_, i) => new Promise<BridgeWay[]>((ok, no) => {
    const c = fork(fileURLToPath(import.meta.url), [], { execArgv: ['--max-old-space-size=5000', '--import', 'tsx'] }); let got: BridgeWay[] | null = null;
    c.on('message', m => { got = m as BridgeWay[]; }); c.on('exit', code => { if (got) ok(got); else no(new Error(`shard ${i} exited ${code}`)); });
    c.send(cells.filter((_, k) => k % jobs === i));
  })));
  const ways = mergeWays(parts.flat()), bad = ways.filter(w => w.bad >= MIN_UNDECKED_M), known: Known = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) as Known : { undecked: {}, exceptions: {} };
  if (arg('json')) writeFileSync(arg('json')!, JSON.stringify(ways, null, 1));
  console.log(`${cells.length} cells: ${ways.length} bridge ways over a street, ${bad.length} without a deck, ${bad.reduce((s, w) => s + w.bad, 0).toFixed(0)} m`);
  for (const w of bad.slice(0, Number(arg('worst') ?? 12))) console.log(`  ${w.bad} m of ${w.stack}: way ${w.id} ${w.hw} ${w.name ?? ''} at ${w.at.join(',')} (${w.cells.join(' ')})`);
  // Some cells only: a way that runs on into another cell is not judged.
  const part = !!arg('cells'), seen = new Set(ways.map(w => String(w.id))), { fails, next } = judge(ways, known, part ? id => seen.has(id) : undefined);
  if (process.argv.includes('--update')) {
    if (part) throw new Error('--update needs the whole city');
    const first = !Object.keys(known.undecked).length, list = first ? Object.fromEntries(bad.filter(w => !(w.id in known.exceptions)).map(w => [w.id, w.bad])) : next;
    writeFileSync(file, `${JSON.stringify({ ...known, undecked: list }, null, 1)}\n`); console.log(`wrote ${Object.keys(list).length} ways`);
    if (first) return;
  }
  const left = process.argv.includes('--update') ? fails.filter(f => !f.includes('take it off')) : fails;
  for (const f of left) console.log(`FAIL ${f}`);
  console.log(left.length ? `${left.length} against check-undecked-bridges.known.json` : `none outside the ${Object.keys(known.undecked).length} known and ${Object.keys(known.exceptions).length} exceptions`);
  if (left.length) process.exitCode = 1;
}
if (process.argv[1]?.endsWith('check-undecked-bridges.ts')) void main();
