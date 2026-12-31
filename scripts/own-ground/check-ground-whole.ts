// Is the ground whole? Every built cell against the rules of the gaps-and-flicker plan (src/canalRecall/ownGround/groundValidator.ts),
// with the coordinates of every fault. It counts; it fixes nothing and holds no ceilings.
//
//   node --import tsx scripts/own-ground/check-ground-whole.ts                      the whole city
//   … --cells=<key>,…  --jobs=<n> (3)  --out=<dir> (artifacts/ground-whole)  --resume
//   … --near=<lat>,<lng>[,<metres>];…                                              the faults round these places
//   … --opts='<GroundStore options as JSON>'                                       another ground, for a before and after
//
// Writes <out>/cells.json (per cell the totals and the pairs of layers) and <out>/<cell>.json.gz: rows of
// [kind, size, height difference, lat, lng, what], largest first. Kinds and units: groundValidator.ts.
// `border` (m) is measured here: along the line between two cells, each side as its own cell draws it.
// A hole near another cell is only certain when that cell is counted too: it may draw there (an area belongs whole to one cell).
// Rule 5, bridges without a deck, is check-undecked-bridges.ts.
import { fork } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { GroundStore, fromLocal, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { buildCell, CUT_CHANNEL, layersAt, maskChannelAt, type BuiltCell } from '../../src/canalRecall/ownGround/groundCell.ts';
import type { DeckSurface } from '../../src/canalRecall/ownGround/surface.ts';
import { rasterOf } from '../../src/canalRecall/ownGround/groundSurvey.ts';
import { EDGE_OUT_M, EDGE_STEP_M, FAULT_KINDS, GROUND_SURFACES, LEVEL_M, STEP_M, STONES, validateGround, type DeckEnd, type FaultKind } from '../../src/canalRecall/ownGround/groundValidator.ts';
import { builtRaster } from './built-raster.ts';

const ROOT = 'public/data/extracts/amsterdam';
export type Kind = FaultKind | 'border';
export const KINDS: readonly Kind[] = [...FAULT_KINDS, 'border'];
export type Row = [kind: Kind, size: number, dz: number, lat: number, lng: number, what: string];
/** Along one side of a cell, every EDGE_STEP_M: the top it draws just inside and just past the line (null: nothing). */
type Rim = [number | null, number | null, boolean][];
export interface CellWhole { key: string; buildMs: number; ms: number; total: Record<string, number>; pairs: Record<string, Record<string, number>>; rims: { w: Rim; e: Rim; s: Rim; n: Rim } }

/** The two ends of a deck, on the lines where its span stops. */
export function deckEnds(d: DeckSurface): DeckEnd[] {
  const p = d.profile, n = p.s.length;
  return [0, 1].map(side => {
    const s = p.deck[side]; let i = 0; while (i < n - 2 && p.s[i + 1] < s) i++;
    const f = Math.max(0, Math.min(1, (s - p.s[i]) / (p.s[i + 1] - p.s[i] || 1))), dx = p.x[i + 1] - p.x[i], dy = p.y[i + 1] - p.y[i], l = Math.hypot(dx, dy) || 1, out = side ? 1 : -1;
    // The ridden edges where they are measured: on a way deck halfWidth is its narrow core.
    const e = p.rideEdges ?? p.edges, at = (a: ArrayLike<number>) => a[i] + (a[i + 1] - a[i]) * f, l0 = Math.max(at(p.halfWidth), e ? at(e.left) : 0), r0 = Math.max(at(p.halfWidth), e ? at(e.right) : 0);
    return { id: p.id, x: p.x[i] + dx * f, y: p.y[i] + dy * f, ox: out * dx / l, oy: out * dy / l, left: side ? l0 : r0, right: side ? r0 : l0, z: d.z[i] + (d.z[i + 1] - d.z[i]) * f };
  });
}

const read = async (p: string) => { const b = readFileSync(join(ROOT, p)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const round = (o: Record<string, number>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v >= 0.05).map(([k, v]) => [k, +v.toFixed(1)]));

function rim(cell: BuiltCell, hidden: (x: number, y: number) => boolean): CellWhole['rims'] {
  const [x0, y0, x1, y1] = cell.rect, top = (x: number, y: number): number | null => { const h = layersAt(cell, x, y).hits.find(q => !q.cut); return h ? h.z : null; };
  const side = (x: (t: number) => number, y: (t: number) => number, ix: number, iy: number, len: number): Rim => Array.from({ length: Math.floor(len / EDGE_STEP_M) }, (_, k) => { const t = (k + 0.5) * EDGE_STEP_M, X = x(t), Y = y(t); return [top(X + ix * EDGE_OUT_M, Y + iy * EDGE_OUT_M), top(X - ix * EDGE_OUT_M, Y - iy * EDGE_OUT_M), hidden(X, Y)]; });
  return { w: side(() => x0, t => y0 + t, 1, 0, y1 - y0), e: side(() => x1, t => y0 + t, -1, 0, y1 - y0), s: side(t => x0 + t, () => y0, 0, 1, x1 - x0), n: side(t => x0 + t, () => y1, 0, -1, x1 - x0) };
}

/** What a cell draws outside its own square, for the cells whose square that is: per cell, spots of COVER_M. */
const COVER_M = 0.25;
type Hole = [x: number, y: number, ox: number, oy: number, len: number, layer: string];
export function coverOutside(cell: BuiltCell, cellAt: (x: number, y: number) => string, key: string): Record<string, number[]> {
  const out = new Map<string, Set<number>>(), [x0, y0, x1, y1] = cell.rect;
  for (const name of [...GROUND_SURFACES, ...STONES]) {
    const m = cell.layers[name]; if (!m) continue; const p = m.positions, ix = m.indices, ch = CUT_CHANNEL[name];
    for (let t = 0; t < ix.length; t += 3) {
      const [ax, ay, bx, by, cx, cy] = [0, 1, 2].flatMap(e => [p[ix[t + e] * 3], p[ix[t + e] * 3 + 1]]), l = Math.min(ax, bx, cx), r = Math.max(ax, bx, cx), b = Math.min(ay, by, cy), u = Math.max(ay, by, cy);
      if (l >= x0 && r <= x1 && b >= y0 && u <= y1) continue;
      const det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(det) < 1e-6) continue;
      for (let i = Math.floor(l / COVER_M); i * COVER_M <= r; i++) for (let j = Math.floor(b / COVER_M); j * COVER_M <= u; j++) {
        const x = (i + 0.5) * COVER_M, y = (j + 0.5) * COVER_M; if (x > x0 && x < x1 && y > y0 && y < y1) continue;
        const f = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / det, g = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / det;
        if (f < 0 || g < 0 || f + g > 1 || cell.mask && ch !== undefined && maskChannelAt(cell.mask, x, y, ch) < 0.5) continue;
        const k = cellAt(x, y); if (k === key) continue; let s = out.get(k); if (!s) out.set(k, s = new Set()); s.add(spot(i, j));
      }
    }
  }
  return Object.fromEntries([...out].map(([k, s]) => [k, [...s]]));
}
const spot = (i: number, j: number): number => (i + 2 ** 20) * 2 ** 21 + j + 2 ** 20;
/** Does a neighbour draw beside this edge? */
export const covered = (h: Hole, cover: ReadonlySet<number>): boolean => { const i = Math.floor((h[0] + h[2] * COVER_M / 2) / COVER_M), j = Math.floor((h[1] + h[3] * COVER_M / 2) / COVER_M); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (cover.has(spot(i + a, j + b))) return true; return false; };

async function measure(key: string, out: string): Promise<CellWhole> {
  // A store of its own for every cell, as the ground survey does: a cell has to measure the same whoever measured before it.
  const store = new GroundStore(read, { parks: true, roads: true, rails: true, ...(arg('opts') ? JSON.parse(arg('opts')!) as object : {}) }); await store.init();
  const input = await store.cellInput(key, 0), t0 = Date.now(), cell = buildCell(input), t1 = Date.now();
  const r = rasterOf(store.cellRect(key)), built = builtRaster(r);
  const hidden = (x: number, y: number) => built[Math.max(0, Math.min(r.h - 1, Math.floor((y - r.y0) / r.res))) * r.w + Math.max(0, Math.min(r.w - 1, Math.floor((x - r.x0) / r.res)))] === 1;
  const holes: Hole[] = [], v = validateGround(cell.layers, cell.rect, { mask: cell.mask, hidden, ends: input.decks.flatMap(deckEnds), onHole: (...h) => { holes.push(h); } });
  writeFileSync(join(out, `${key}.edges.gz`), gzipSync(JSON.stringify({ holes, cover: coverOutside(cell, (x, y) => store.cellAt(x, y), key) }), { level: 1 }));
  const rows: Row[] = v.faults.filter(f => f.kind !== 'hole').map(f => { const [lng, lat] = fromLocal(f.x, f.y); return [f.kind, +f.size.toFixed(2), +f.dz.toFixed(3), +lat.toFixed(6), +lng.toFixed(6), f.what]; });
  writeFileSync(join(out, `${key}.json.gz`), gzipSync(JSON.stringify(rows)));
  const cellWhole: CellWhole = { key, buildMs: t1 - t0, ms: Date.now() - t1, total: round(v.total), pairs: Object.fromEntries(Object.entries(v.pairs).map(([k, o]) => [k, round(o)])), rims: rim(cell, hidden) };
  writeFileSync(join(out, `${key}.part.json`), JSON.stringify(cellWhole)); return cellWhole;
}

/** Where two cells meet: the higher of what both draw on each side of the line, a step or nothing at all on one side. */
export function borderFaults(a: Rim, b: Rim): { k: number; dz: number }[] {
  const top = (...z: (number | null)[]) => z.reduce<number | null>((m, q) => (q === null ? m : m === null || q > m ? q : m), null), out: { k: number; dz: number }[] = [];
  for (let k = 0; k < Math.min(a.length, b.length); k++) {
    if (a[k][2] || b[k][2]) continue;
    const l = top(a[k][0], b[k][1]), r = top(a[k][1], b[k][0]);
    if (l === null && r === null) continue;
    const dz = l === null || r === null ? 0 : Math.abs(l - r);
    if (l === null || r === null || dz > STEP_M && dz < LEVEL_M) out.push({ k, dz });
  }
  return out;
}

async function city(cells: readonly string[], jobs: number, out: string): Promise<CellWhole[]> {
  // --resume goes on with a count that was cut short: the cells it has measured are not measured again.
  const part = (k: string) => join(out, `${k}.part.json`), had = process.argv.includes('--resume') ? cells.filter(k => existsSync(part(k))) : [];
  const queue = cells.filter(k => !had.includes(k)), done = had.map(k => JSON.parse(readFileSync(part(k), 'utf8')) as CellWhole), t0 = Date.now();
  await Promise.all(Array.from({ length: Math.min(jobs, cells.length) }, () => new Promise<void>((ok, no) => {
    const c = fork(fileURLToPath(import.meta.url), [...process.argv.slice(2), `--out=${out}`], { execArgv: ['--max-old-space-size=3500', '--import', 'tsx'] }); let busy = false;
    const next = () => { const k = queue.shift(); busy = k !== undefined; c.send(k ?? ''); };
    c.on('message', m => { done.push(m as CellWhole); if (done.length % 10 === 0) console.error(`${done.length} of ${cells.length} cells, ${((Date.now() - t0) / 1000).toFixed(0)} s`); next(); });
    c.on('exit', code => { if (code || busy) no(new Error(`a process exited ${code}`)); else ok(); });
    next();
  })));
  const by = new Map(done.map(c => [c.key, c])), store = new GroundStore(read, {}); await store.init();
  // A hole counts where no neighbour that was built draws either.
  // Kept as plain numbers and made a set for one cell at a time: as sets the whole city's took 8 GB.
  const cover = new Map<string, Float64Array[]>(), edges = (key: string) => JSON.parse(gunzipSync(readFileSync(join(out, `${key}.edges.gz`))).toString()) as { holes: Hole[]; cover: Record<string, number[]> };
  for (const c of done) for (const [k, l] of Object.entries(edges(c.key).cover)) if (by.has(k)) cover.set(k, [...(cover.get(k) ?? []), Float64Array.from(l)]);
  for (const c of done) {
    const spots = new Map<string, Row>(), over = new Set<number>(); for (const l of cover.get(c.key) ?? []) for (const q of l) over.add(q);
    cover.delete(c.key); c.total.hole = 0; c.pairs.hole = {};
    for (const h of edges(c.key).holes) {
      if (over.size && covered(h, over)) continue;
      c.total.hole += h[4]; c.pairs.hole[h[5]] = (c.pairs.hole[h[5]] ?? 0) + h[4];
      const k = `${h[5]} ${Math.floor(h[0] / 2)} ${Math.floor(h[1] / 2)}`, s = spots.get(k); if (s) { s[1] = +(s[1] + h[4]).toFixed(2); continue; }
      const [lng, lat] = fromLocal(h[0], h[1]); spots.set(k, ['hole', +h[4].toFixed(2), 0, +lat.toFixed(6), +lng.toFixed(6), h[5]]);
    }
    c.pairs.hole = round(c.pairs.hole); 
    const file = join(out, `${c.key}.json.gz`); writeFileSync(file, gzipSync(JSON.stringify([...[...spots.values()].sort((a, b) => b[1] - a[1]), ...JSON.parse(gunzipSync(readFileSync(file)).toString()) as Row[]])));
  }
  for (const c of done) {
    const [i, j] = c.key.split('_').map(Number), [x0, y0, x1, y1] = store.cellRect(c.key), rows: Row[] = [];
    for (const [other, mine, theirs, at] of [[by.get(`${i + 1}_${j}`), 'e', 'w', (t: number) => [x1, y0 + t]], [by.get(`${i}_${j + 1}`), 'n', 's', (t: number) => [x0 + t, y1]]] as const) {
      if (!other) continue;
      for (const f of borderFaults(c.rims[mine], other.rims[theirs])) { const [x, y] = at((f.k + 0.5) * EDGE_STEP_M), [lng, lat] = fromLocal(x, y); rows.push(['border', EDGE_STEP_M, +f.dz.toFixed(3), +lat.toFixed(6), +lng.toFixed(6), `${c.key}/${other.key}`]); }
    }
    if (!rows.length) continue;
    c.total.border = rows.length * EDGE_STEP_M;
    const file = join(out, `${c.key}.json.gz`); writeFileSync(file, gzipSync(JSON.stringify([...rows, ...JSON.parse(gunzipSync(readFileSync(file)).toString()) as Row[]])));
  }
  for (const c of done) { rmSync(join(out, `${c.key}.edges.gz`)); rmSync(part(c.key)); }
  return done.sort((a, b) => (a.key < b.key ? -1 : 1));
}

async function main(): Promise<void> {
  const out = arg('out') ?? 'artifacts/ground-whole'; mkdirSync(out, { recursive: true });
  if (process.send) { process.on('message', (key: string) => { if (!key) process.exit(0); void measure(key, out).then(c => process.send!(c), e => { console.error(key, e); process.exit(1); }); }); return; }
  const store = new GroundStore(read, { roads: true }); await store.init();
  const places = (arg('near') ?? '').split(';').filter(Boolean).map(p => p.split(',').map(Number)).map(([lat, lng, m = 15]) => { const [x, y] = toLocal(lng, lat); return { lat, lng, m, x, y, key: store.cellAt(x, y) }; });
  const cells = arg('cells')?.split(',') ?? (places.length ? [...new Set(places.map(p => p.key))] : (JSON.parse(readFileSync(join(ROOT, 'roads-v1/cells.json'), 'utf8')) as { cells: string[] }).cells.slice().sort());
  const done = await city(cells, Number(arg('jobs') ?? 3), out);
  writeFileSync(join(out, 'cells.json'), JSON.stringify(done.map(({ rims: _r, ...c }) => c)));
  const sum = (f: (c: CellWhole) => Record<string, number> | undefined) => { const o: Record<string, number> = {}; for (const c of done) for (const [k, v] of Object.entries(f(c) ?? {})) o[k] = (o[k] ?? 0) + v; return o; };
  const total = sum(c => c.total), unit = (k: Kind) => (k === 'overlap' || k === 'crossing' || k === 'cliff' ? 'm²' : 'm');
  console.log(`${done.length} cells; built in ${(done.reduce((s, c) => s + c.buildMs, 0) / 1000).toFixed(0)} s, checked in ${(done.reduce((s, c) => s + c.ms, 0) / 1000).toFixed(0)} s`);
  for (const k of KINDS) console.log(`${k.padEnd(9)}${Math.round(total[k] ?? 0).toLocaleString('en').padStart(12)} ${unit(k).padEnd(3)} ${Object.entries(sum(c => c.pairs[k])).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([w, v]) => `${w} ${Math.round(v)}`).join(', ')}`);
  for (const p of places) {
    const rows = (JSON.parse(gunzipSync(readFileSync(join(out, `${p.key}.json.gz`))).toString()) as Row[]).map(r => { const [x, y] = toLocal(r[4], r[3]); return { r, d: Math.hypot(x - p.x, y - p.y) }; }).filter(q => q.d <= p.m && q.r[0] !== 'overlap' && q.r[0] !== 'weld');
    console.log(`\n${p.lat},${p.lng} (${p.key}), ${rows.length} spots within ${p.m} m`);
    for (const { r, d } of rows.sort((a, b) => b.r[1] - a.r[1]).slice(0, 12)) console.log(`  ${r[0].padEnd(9)}${String(r[1]).padStart(6)} ${unit(r[0]).padEnd(3)} height ${r[2]}  ${r[5]}  ${r[3]},${r[4]} (${d.toFixed(0)} m off)`);
  }
}
if (process.argv[1]?.endsWith('check-ground-whole.ts')) void main();
