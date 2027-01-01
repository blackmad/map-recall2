// The drawn ground against the city survey (src/canalRecall/ownGround/groundSurvey.ts), and counters that may only fall.
//
//   npm run ground:survey -- --district=sneevlietweg     one district: numbers, worst spots, maps
//   npm run ground:survey -- --cells=<key>,…             chosen cells
//   npm run ground:survey                                the whole city (~25 min on 4 cores)
//   npm run check:ground-counters                        the panel cells against their ceilings (CI)
//   npm run check:ground-counters -- --all               every cell (nightly)
//   npm run check:ground-counters -- --all --shard=1/3   a third of the city, for machines side by side (nightly)
//   npm run check:ground-counters -- --all --update      lower the ceilings to what is measured; never raises one
//
// Options: --out=<dir> (default artifacts/ground-survey)  --jobs=<n>  --worst=<n>  --no-maps (--maps with --check)
//          --from=<cells.json>  judge or record a finished run's numbers, building nothing
//          --aerial   add PDOK's spring photo (network) to the maps, and count what is drawn paved where it shows grass
//
// Writes <out>/cells.json (every number per cell), <out>/spots.json (the worst places, with coordinates),
// <out>/pieces.json (every small broken piece), <out>/<cell>.jpg
// (survey | drawn | faults, and the photo with --aerial) and, for more than one cell, <out>/overview.png.
//
// The counters, per 1 km cell: `mismatch`, `deckless`, `steep`, `cut` in m² (groundSurvey.ts) and `blocked`, the streets and
// paths under a deck with something across the rider (check-under-decks.ts), then the small broken pieces of groundPieces.ts
// (PIECE_KINDS). check-ground-counters.known.json holds each
// cell's ceiling; over it by more than SLACK_M2 fails. A fix lowers it with --update. A ceiling that has to go up (a new
// survey extract) is edited by hand, with the reason in the commit.
import { fork } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { GroundStore, fromLocal, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { buildCell, type BuiltCell, type CellInput, type PackedMesh } from '../../src/canalRecall/ownGround/groundCell.ts';
import { CLASS_COLOUR, FAULT_COLOUR, STEPS_HALF_M, SURVEY_CLASSES, drawnRaster, fillRings, underNeighbours, judge, nearLines, pavedOnGrass, picture, rasterOf, surveyRaster, worstSpots, type DrawnRaster, type Raster } from '../../src/canalRecall/ownGround/groundSurvey.ts';
import { photoOf } from './aerial-photo.ts';
import { decodeRoadCell } from '../../src/canalRecall/ownGround/roadCells.ts';
import { groundPieces, PIECES_RES_M, type Piece as GroundPiece } from '../../src/canalRecall/ownGround/groundPieces.ts';
import { builtRaster } from './built-raster.ts';
import { acrossCell, underDeckPieces, type Piece } from './check-under-decks.ts';

const ROOT = 'public/data/extracts/amsterdam', KNOWN = fileURLToPath(new URL('./check-ground-counters.known.json', import.meta.url));
export const DISTRICTS: Record<string, string[]> = { sneevlietweg: ['-5_-3', '-5_-4', '-4_-3', '-4_-4'] };
/** The small broken pieces a rider sees (groundPieces.ts): m² for hole, shard, raised and red, metres for gap, hanging and verge, a number for needle. */
export const PIECE_KINDS = ['hole', 'gap', 'hanging', 'shard', 'raised', 'verge', 'needle', 'red'] as const satisfies readonly GroundPiece['kind'][];
export const COUNTERS = ['mismatch', 'deckless', 'steep', 'cut', 'blocked', ...PIECE_KINDS] as const;
export type Counters = Record<(typeof COUNTERS)[number], number>;
export const SLACK_M2 = 2;

export interface CellReport { key: string; counters: Counters; surveyed: Record<string, number>; pairs: Record<string, number>; byRule: Record<string, number>; disputed: Record<string, number>; roofs: number; /** m² drawn paved where the photo shows grass, and the part of it on a slope. */ grass?: { paved: number; steep: number }; spots: { fault: string; m2: number; at: [number, number]; what: string; cell: string }[]; /** Every small piece in the cell; `near`: within NEAR_M of a way one can ride. */ pieces?: SmallPiece[]; ms: number }
export interface SmallPiece { kind: string; size: number; at: [number, number]; what: string; near: boolean; cell: string }
export interface Known { note?: string; panel: string[]; cells: Record<string, Counters> }

/** The measured cells against their ceilings: the failures, what has fallen, and the ceilings as they could now be. */
export function judgeCounters(cells: readonly Pick<CellReport, 'key' | 'counters'>[], known: Known): { fails: string[]; lower: string[]; next: Known['cells'] } {
  const fails: string[] = [], lower: string[] = [], next = { ...known.cells };
  for (const { key, counters } of cells) {
    const was = known.cells[key];
    if (!was) { fails.push(`${key}: no ceiling yet`); continue; }
    const now = { ...was };
    for (const c of COUNTERS) {
      const slack = c === 'blocked' || c === 'needle' ? 0 : SLACK_M2;
      if (was[c] === undefined) { fails.push(`${key} ${c}: no ceiling yet`); continue; }
      if (counters[c] > was[c] + slack) fails.push(`${key} ${c}: ${counters[c]}, ceiling ${was[c]}`);
      else if (counters[c] < was[c] - slack) lower.push(`${key} ${c}: ${was[c]} -> ${counters[c]}`);
      now[c] = Math.min(was[c], counters[c]);
    }
    next[key] = now;
  }
  return { fails, lower, next };
}

const read = async (p: string) => { const b = readFileSync(join(ROOT, p)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3), has = (n: string) => process.argv.includes(`--${n}`);
/** Part `i` of `n` ('1/3'), neighbours together: a cell's bridges are then built once for the squares they reach into. */
export function shardOf<T>(all: readonly T[], part: string): T[] {
  const [i, n] = part.split('/').map(Number);
  if (!(Number.isInteger(i) && Number.isInteger(n) && i >= 1 && i <= n)) throw new Error(`--shard=${part}: like 1/3`);
  return all.slice(Math.round((i - 1) * all.length / n), Math.round(i * all.length / n));
}
interface Job { out: string; maps: boolean; aerial: boolean; worst: number }

const HALF_SIZE = 2;
async function writeMap(file: string, r: Raster, panels: readonly Uint8Array[]): Promise<void> {
  const { default: sharp } = await import('sharp'), w = Math.round(r.w / HALF_SIZE), h = Math.round(r.h / HALF_SIZE), gap = 8;
  const small = await Promise.all(panels.map(p => sharp(p, { raw: { width: r.w, height: r.h, channels: 3 } }).resize(w, h).raw().toBuffer()));
  await sharp({ create: { width: w * panels.length + gap * (panels.length - 1), height: h, channels: 3, background: '#fff' } })
    .composite(small.map((input, i) => ({ input, raw: { width: w, height: h, channels: 3 as const }, left: i * (w + gap), top: 0 }))).jpeg({ quality: 88 }).toFile(file);
}

/** The land grid of a cell at full detail (groundCell.ts). */
const LAND_GRID_M = 5;
const NEAR_M = 15, NOT_RIDDEN = /^(steps|footway|motorway|motorway_link|corridor|platform|proposed|construction)$/;
/**
 * The small pieces, on a raster twice as fine as the areas'. Only what stands in this cell counts for it, and no bridge
 * from next door: where one hides half a lawn, the half left over is not a broken piece. */
async function smallPieces(store: GroundStore, key: string, input: CellInput, cell: BuiltCell, steps: readonly (readonly [number, number][])[], fresh: () => Promise<GroundStore>): Promise<GroundPiece[]> {
  const r = rasterOf(store.cellRect(key), PIECES_RES_M), s = surveyRaster(input, r), d = drawnRaster(cell, r), relief = (x: number, y: number) => store.surface.relief(x, y);
  const q = judge(r, s, d, relief, nearLines(r, steps, STEPS_HALF_M)), own = input.roads ? decodeRoadCell(input.roads) : null;
  const around = [...new Map([input.roads, ...(input.roadsAround ?? [])].flatMap(c => (c ? [[c.key, c] as const] : []))).values()].flatMap(c => decodeRoadCell(c).surfaces);
  const elsewhere = new Uint8Array(r.w * r.h);
  for (const o of input.osmAround) for (const a of o.areas) for (const ring of a.rings) fillRings(r, [ring.map(p => toLocal(p[0], p[1]) as [number, number])], k => { elsewhere[k] = 1; });
  // A 5 m square of the land grid is drawn by the cell of its middle: along the cell's edge that is the neighbour's.
  const [ex0, ey0, ex1, ey1] = store.cellRect(key), mid = (v: number) => (Math.floor(v / LAND_GRID_M) + 0.5) * LAND_GRID_M;
  for (let j = 0; j < r.h; j++) for (let i = 0; i < r.w; i++) { const x = mid(r.x0 + (i + 0.5) * r.res), y = mid(r.y0 + (j + 0.5) * r.res); if (x < ex0 || x >= ex1 || y < ey0 || y >= ey1) elsewhere[j * r.w + i] = 1; }
  const built = builtRaster(r), count = (d: DrawnRaster, drawn: Uint8Array, wrong: Uint8Array) => groundPieces(cell, r, s, d, drawn, wrong, around, own?.kerbs ?? [], relief, built, elsewhere).filter(p => p.x >= r.x0 && p.y >= r.y0 && p.x < r.x0 + r.w * r.res && p.y < r.y0 + r.h * r.res);
  const pieces = count(d, q.drawn, q.fault.mismatch), over = await neighbourGround(key, input, pieces.filter(p => p.kind === 'shard'), fresh);
  if (!over.length) return pieces;
  const seen = underNeighbours(r, s, d, q.drawn, q.fault.mismatch, over);
  return [...pieces.filter(p => p.kind !== 'shard'), ...count(seen.d, seen.drawn, seen.wrong).filter(p => p.kind === 'shard')];
}

/** Metres round a loose patch in which a neighbour's ground is read; the largest patch is LOOSE_MAX_M2. */
const PATCH_WINDOW_M = 10;
/** The cell last built for each neighbour: the patches along an edge ask for the same ones. */
const builtNear = new Map<string, BuiltCell>();
/**
 * The ground that neighbours draw over this cell's loose patches. A street polygon is drawn whole by the cell of its middle, so
 * along an edge a neighbour's road can lie over what this cell draws, and the patch under it is not seen. A neighbour is
 * built only where one of its polygons reaches a patch.
 */
async function neighbourGround(key: string, input: CellInput, patches: readonly GroundPiece[], fresh: () => Promise<GroundStore>): Promise<{ r: Raster; d: DrawnRaster }[]> {
  const out: { r: Raster; d: DrawnRaster }[] = [];
  for (const c of input.roadsAround ?? []) {
    if (!c || c.key === key) continue;
    const boxes = decodeRoadCell(c).surfaces.map(q => q.rings[0]).filter(g => g.length).map(g => [Math.min(...g.map(p => p[0])), Math.min(...g.map(p => p[1])), Math.max(...g.map(p => p[0])), Math.max(...g.map(p => p[1]))]);
    const near = patches.filter(p => boxes.some(b => p.x > b[0] - 2 && p.x < b[2] + 2 && p.y > b[1] - 2 && p.y < b[3] + 2));
    if (!near.length) continue;
    let cell = builtNear.get(c.key);
    if (!cell) { cell = buildCell(await (await fresh()).cellInput(c.key, 0)); if (builtNear.size >= 3) builtNear.delete(builtNear.keys().next().value!); builtNear.set(c.key, cell); }
    const snap = (v: number) => Math.round(v / PIECES_RES_M) * PIECES_RES_M;
    for (const p of near) { const w = rasterOf([snap(p.x) - PATCH_WINDOW_M, snap(p.y) - PATCH_WINDOW_M, snap(p.x) + PATCH_WINDOW_M, snap(p.y) + PATCH_WINDOW_M], PIECES_RES_M); out.push({ r: w, d: drawnRaster(cell, w) }); }
  }
  return out;
}

/** Built once a process: a cell's bridges can reach into several others. */
const deckTops = new Map<string, PackedMesh | null>();
/**
 * The deck tops that neighbours draw over this cell. A bridge is built whole by the cell its first station lies in, so
 * without them a street under it reads as the open ground there (8_-5 under the A1: 359 m² of slope nobody sees).
 * Built in a store of their own: a cell comes out a little different after another one in the same store.
 */
async function decksFromNeighbours(store: GroundStore, key: string, fresh: () => Promise<GroundStore>): Promise<PackedMesh[]> {
  const [x0, y0, x1, y1] = store.cellRect(key), out: PackedMesh[] = [];
  const reaches = ([a, b, c, d]: readonly number[]) => c > x0 && a < x1 && d > y0 && b < y1;
  for (const k of GroundStore.neighbours(key)) {
    if (k === key || !store.decks(k).some(d => reaches(d.profile.bbox))) continue;
    if (!deckTops.has(k)) deckTops.set(k, buildCell(await (await fresh()).cellInput(k, 0)).layers.deckTop ?? null);
    const top = deckTops.get(k);
    if (top) out.push(top);
  }
  return out;
}

async function measure(store: GroundStore, key: string, pieces: readonly Piece[], job: Job, fresh: () => Promise<GroundStore>): Promise<CellReport> {
  const t0 = Date.now(), input = await store.cellInput(key, 0), cell = buildCell(input), r = rasterOf(store.cellRect(key));
  const decks = await decksFromNeighbours(store, key, fresh), s = surveyRaster(input, r), d = drawnRaster(cell, r, decks);
  const stepWays = [input.osm, ...input.osmAround].flatMap(o => o?.ways ?? []).filter(w => w.tags.highway === 'steps').map(w => w.g.map(p => toLocal(p[0], p[1]) as [number, number])), steps = nearLines(r, stepWays, STEPS_HALF_M);
  const q = judge(r, s, d, (x, y) => store.surface.relief(x, y), steps), round = (o: Record<string, number>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v)]));
  const photo = job.aerial ? await photoOf(r, key) : null, grass = photo ? pavedOnGrass(r, photo, q.drawn) : null;
  const area = (m: Uint8Array, and?: Uint8Array) => { let n = 0; for (let k = 0; k < m.length; k++) if (m[k] && (!and || and[k])) n++; return n * r.res * r.res; };
  // Fresh rows: only what stands in this cell counts for it.
  const mine = pieces.filter(p => p.cells.has(key)).map(p => ({ ...p, row: { ...p.row, across: {} as Piece['row']['across'] } }));
  acrossCell(store, cell, key, mine);
  const blocked = mine.filter(p => Object.keys(p.row.across).length);
  const at = (x: number, y: number): [number, number] => { const [lng, lat] = fromLocal(x, y); return [+lat.toFixed(6), +lng.toFixed(6)]; };
  const spots: CellReport['spots'] = worstSpots(r, s, d, { ...q.fault, ...(grass ? { grass } : {}) }, job.worst).map(w => ({ fault: w.fault, m2: Math.round(w.m2), at: at(w.x, w.y), what: w.what, cell: key }));
  for (const { row } of blocked) spots.push({ fault: 'blocked', m2: +Math.max(...Object.values(row.across).map(a => a.m)).toFixed(1), at: [+row.at[1].toFixed(6), +row.at[0].toFixed(6)], what: `${row.highway} ${row.name} w${row.way} under ${row.deck}: ${Object.keys(row.across).join(', ')}`, cell: key });
  const small = await smallPieces(store, key, input, cell, stepWays, fresh), sizes = Object.fromEntries(PIECE_KINDS.map(k => [k, Math.round(small.reduce((t, p) => t + (p.kind === k ? p.size : 0), 0))]));
  const rideable = nearLines(r, [input.osm, ...input.osmAround].flatMap(o => o?.ways ?? []).filter(w => w.tags.highway && !NOT_RIDDEN.test(w.tags.highway)).map(w => w.g.map(p => toLocal(p[0], p[1]) as [number, number])), NEAR_M);
  const list = small.map((p): SmallPiece => ({ kind: p.kind, size: +p.size.toFixed(2), at: at(p.x, p.y), what: p.what, near: rideable[Math.min(r.h - 1, Math.floor((p.y - r.y0) / r.res)) * r.w + Math.min(r.w - 1, Math.floor((p.x - r.x0) / r.res))] === 1, cell: key }));
  for (const k of PIECE_KINDS) for (const p of small.filter(q => q.kind === k).sort((a, b) => b.size - a.size).slice(0, job.worst)) spots.push({ fault: k, m2: +p.size.toFixed(1), at: at(p.x, p.y), what: p.what, cell: key });
  if (job.maps) await writeMap(join(job.out, `${key}.jpg`), r, [picture(r, s.cls), picture(r, q.drawn), picture(r, q.drawn, q.fault), ...(photo ? [photo] : [])]);
  return { key, counters: { ...round(q.m2), blocked: blocked.length, ...sizes } as Counters, surveyed: round(q.surveyed), pairs: round(q.pairs), byRule: round(q.byRule), disputed: round(q.disputed), roofs: Math.round(q.roofs), ...(photo ? { grass: { paved: Math.round(area(grass!)), steep: Math.round(area(grass!, q.fault.steep)) } } : {}), spots, pieces: list, ms: Date.now() - t0 };
}

/** A child process: one cell at a time as the parent hands them out. */
function serve(job: Job, within?: ReadonlySet<string>): void {
  // A store of its own for every cell: 5 of 291 cells came out up to 33 m² different with the cells their store had built
  // before them (two city runs, 2026-12-22), and a ceiling has to be the same number whoever measures.
  const fresh = async () => { const store = new GroundStore(read, { parks: true, roads: true, rails: true, ...(process.env.VIADUCT_OPTS ? JSON.parse(process.env.VIADUCT_OPTS) as object : {}) }); await store.init(); return store; };
  let ready: Promise<Piece[]> | null = null;
  process.on('message', (key: string) => {
    if (!key) process.exit(0);
    void (ready ??= fresh().then(async store => (await underDeckPieces(store, read, undefined, within)).pieces)).then(async pieces => { process.send!(await measure(await fresh(), key, pieces, job, fresh)); }).catch(e => { console.error(key, e); process.exit(1); });
  });
}

/** For a run this short the streets under the city's other decks are not read (26 s a process). */
const FEW_CELLS = 40;
async function survey(cells: readonly string[], jobs: number): Promise<CellReport[]> {
  const queue = [...cells], out: CellReport[] = [], t0 = Date.now();
  await Promise.all(Array.from({ length: Math.min(jobs, cells.length) }, () => new Promise<void>((ok, no) => {
    const c = fork(fileURLToPath(import.meta.url), [...process.argv.slice(2), '--child', ...(cells.length <= FEW_CELLS ? [`--within=${cells.join(',')}`] : [])], { execArgv: ['--max-old-space-size=3500', '--import', 'tsx'] }); let busy = false;
    const next = () => { const k = queue.shift(); busy = k !== undefined; c.send(k ?? ''); };
    c.on('message', m => { out.push(m as CellReport); if (out.length % 10 === 0) console.error(`${out.length} of ${cells.length} cells, ${((Date.now() - t0) / 1000).toFixed(0)} s`); next(); });
    c.on('exit', code => { if (code || busy) no(new Error(`a survey process exited ${code}`)); else ok(); });
    next();
  })));
  return out.sort((a, b) => (a.key < b.key ? -1 : 1));
}

const total = (cells: readonly CellReport[], f: (c: CellReport) => Record<string, number> | undefined) => { const o: Record<string, number> = {}; for (const c of cells) for (const [k, v] of Object.entries(f(c) ?? {})) o[k] = (o[k] ?? 0) + v; return o; };
function print(cells: readonly CellReport[], worst: number): void {
  const surveyed = total(cells, c => c.surveyed), pairs = total(cells, c => c.pairs), all = Object.values(surveyed).reduce((a, b) => a + b, 0), counters = total(cells, c => c.counters);
  console.log(`${cells.length} cells, ${(all / 1e6).toFixed(2)} km² surveyed\n\nsurveyed as     m²   drawn as something else`);
  for (const [k, v] of Object.entries(surveyed).sort((a, b) => b[1] - a[1])) {
    const to = Object.entries(pairs).filter(([p]) => p.startsWith(`${k}>`)).sort((a, b) => b[1] - a[1]), bad = to.reduce((a, [, m]) => a + m, 0);
    console.log(`${k.padEnd(8)} ${String(v).padStart(9)}   ${String(bad).padStart(7)} m² (${(100 * bad / v).toFixed(2)} %)   ${to.slice(0, 4).map(([p, m]) => `${p.split('>')[1] === 'none' ? 'nothing' : p.split('>')[1]} ${m}`).join(', ')}`);
  }
  console.log(`\nmismatch ${counters.mismatch} m² (${(100 * counters.mismatch / all).toFixed(2)} %) | bridge without its deck ${counters.deckless} m² | paving on a slope ${counters.steep} m² | layers crossing ${counters.cut} m² | blocked under a deck ${counters.blocked}`);
  console.log(`small pieces: ${PIECE_KINDS.map(k => `${k} ${counters[k]}${k === 'needle' ? '' : k === 'gap' || k === 'hanging' || k === 'verge' ? ' m' : ' m²'}`).join(' | ')}`);
  console.log(`drawn in another material by rule: ${Object.entries(total(cells, c => c.byRule)).sort((a, b) => b[1] - a[1]).map(([p, m]) => `${p} ${m} m²`).join(', ')}`);
  console.log(`two extracts overlap, not counted: ${Object.entries(total(cells, c => c.disputed)).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([p, m]) => `${p} ${m} m²`).join(', ')}`);
  console.log(`raised squares and car parks left to the buildings: ${total(cells, c => ({ m2: c.roofs })).m2 ?? 0} m²`);
  if (cells.some(c => c.grass)) { const g = total(cells, c => c.grass); console.log(`drawn paved where the photo shows grass: ${g.paved} m², ${g.steep} m² of it on a slope`); }
  const spots = cells.flatMap(c => c.spots);
  for (const f of [...COUNTERS, 'grass']) { const l = spots.filter(p => p.fault === f).sort((a, b) => b.m2 - a.m2).slice(0, worst); if (l.length) console.log(`\nworst ${f} (${['blocked', 'gap', 'hanging', 'verge'].includes(f) ? 'm' : (PIECE_KINDS as readonly string[]).includes(f) ? 'm² each' : 'm² in 25 m'})`); for (const p of l) console.log(`  ${String(p.m2).padStart(5)}  ${p.at.join(',')}  ${p.cell}  ${p.what}`); }
}

/** A dot per 1 km cell quarter would hide where it is: one block per cell, darker with more fault area. */
async function overview(file: string, cells: readonly CellReport[]): Promise<void> {
  const { default: sharp } = await import('sharp'), S = 46, xy = cells.map(c => c.key.split('_').map(Number)), x0 = Math.min(...xy.map(p => p[0])), x1 = Math.max(...xy.map(p => p[0])), y0 = Math.min(...xy.map(p => p[1])), y1 = Math.max(...xy.map(p => p[1])), W = (x1 - x0 + 1) * S, H = (y1 - y0 + 1) * S, top = 34;
  const label: Record<string, string> = { mismatch: 'wrong surface', deckless: 'bridge without its deck', steep: 'paving on a slope', cut: 'layers crossing' }, parts: string[] = [];
  Object.entries(label).forEach(([f, name], n) => {
    const ox = (n % 2) * (W + 20), oy = Math.floor(n / 2) * (H + top), max = Math.max(1, ...cells.map(c => c.counters[f as keyof Counters])), [r, g, b] = FAULT_COLOUR[f as keyof typeof FAULT_COLOUR];
    parts.push(`<text x="${ox + 4}" y="${oy + 23}" font-size="19" font-family="sans-serif" fill="#222">${name}, m² per km² cell (most: ${max})</text>`);
    cells.forEach((c, i) => { const v = c.counters[f as keyof Counters], x = ox + (xy[i][0] - x0) * S, y = oy + top + (y1 - xy[i][1]) * S; parts.push(`<rect x="${x}" y="${y}" width="${S - 1}" height="${S - 1}" fill="#eee"/><rect x="${x}" y="${y}" width="${S - 1}" height="${S - 1}" fill="rgb(${r},${g},${b})" fill-opacity="${Math.sqrt(v / max).toFixed(2)}"/><text x="${x + S / 2}" y="${y + S / 2 + 4}" text-anchor="middle" font-size="10" font-family="sans-serif" fill="#222">${c.key}</text>`); });
  });
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${2 * W + 20}" height="${2 * (H + top)}"><rect width="100%" height="100%" fill="#fff"/>${parts.join('')}</svg>`)).png().toFile(file);
}

async function main(): Promise<void> {
  const out = arg('out') ?? 'artifacts/ground-survey', check = has('check'), worst = Number(arg('worst') ?? (check ? 3 : 10)), job: Job = { out, maps: check ? has('maps') : !has('no-maps'), aerial: has('aerial'), worst: Math.max(worst, 10) };
  if (has('child')) { serve(job, arg('within') ? new Set(arg('within')!.split(',')) : undefined); return; }
  const city = (JSON.parse(readFileSync(join(ROOT, 'roads-v1/cells.json'), 'utf8')) as { cells: string[] }).cells.slice().sort((a, b) => { const [p, q] = a.split('_').map(Number), [r, s] = b.split('_').map(Number); return p - r || q - s; });
  const known: Known = existsSync(KNOWN) ? JSON.parse(readFileSync(KNOWN, 'utf8')) as Known : { panel: [], cells: {} }, district = arg('district');
  if (district && !DISTRICTS[district]) throw new Error(`--district: one of ${Object.keys(DISTRICTS).join(', ')}`);
  const chosen = arg('cells')?.split(',') ?? (district ? DISTRICTS[district] : check && !has('all') ? known.panel : city), cells = arg('shard') ? shardOf(chosen, arg('shard')!) : chosen;
  mkdirSync(out, { recursive: true });
  // --from=<cells.json>: a finished run's numbers, to judge or record them without building again.
  const from = arg('from'), t0 = Date.now(), done = from ? (JSON.parse(readFileSync(from, 'utf8')) as CellReport[]).map(c => ({ ...c, spots: [] })) : await survey(cells, Number(arg('jobs') ?? Math.min(4, availableParallelism())));
  if (!from) writeFileSync(join(out, 'cells.json'), JSON.stringify(done.map(({ spots: _, pieces: __, ...c }) => c), null, 1));
  if (!from) writeFileSync(join(out, 'spots.json'), JSON.stringify(done.flatMap(c => c.spots).sort((a, b) => b.m2 - a.m2), null, 1));
  if (!from) writeFileSync(join(out, 'pieces.json'), `[\n${done.flatMap(c => c.pieces ?? []).map(p => JSON.stringify(p)).join(',\n')}\n]\n`);
  if (job.maps && done.length > 1) await overview(join(out, 'overview.png'), done);
  print(done, worst);
  console.log(`\n${((Date.now() - t0) / 1000).toFixed(0)} s, written to ${out}${job.maps ? `; maps: survey | drawn | faults (${Object.entries(FAULT_COLOUR).map(([f, c]) => `${f} rgb ${c.join(' ')}`).join(', ')}; ${Object.keys(CLASS_COLOUR).length} classes)` : ''}`);
  if (!check) return;
  const { fails, lower, next } = judgeCounters(done, known);
  if (has('update')) {
    // The first run writes the list; after that a new cell is the only thing it may add.
    for (const c of done) next[c.key] = { ...c.counters, ...next[c.key] };
    writeFileSync(KNOWN, `${JSON.stringify({ ...known, cells: undefined }, null, 1).replace(/\n}$/, '')},\n "cells": {\n${Object.keys(next).sort().map(k => `  "${k}": ${JSON.stringify(next[k])}`).join(',\n')}\n }\n}\n`); console.log(`wrote ${done.length} cells' ceilings`);
  } else for (const l of lower) console.log(`lower: ${l} (--update records it)`);
  const left = has('update') ? fails.filter(f => !f.endsWith('no ceiling yet')) : fails;
  for (const f of left) console.log(`FAIL ${f}`);
  if (left.length) process.exitCode = 1; else console.log(`no counter over its ceiling in ${done.length} cells`);
}
if (process.argv[1]?.endsWith('ground-survey.ts')) void main();
