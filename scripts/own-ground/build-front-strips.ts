// Paving from the pavement to the house fronts, where the survey has a paved yard (src/canalRecall/ownGround/frontStrips.ts).
//
//   npx tsx scripts/own-ground/build-front-strips.ts [--dir …/roads-v1/cells-v3] [--paving …/paving-v1/cells] [--check] [--json /tmp/strips.json]
//
// Reads the footprints of building-tiles and everything else the ground draws there (parks, courtyards, open ground, water).
// Run it after build-pavement-gaps.ts and before build-flush-verges.ts, build-road-tips.ts, build-paths-through.ts and
// build-overhangs.ts. Running it again adds nothing: a paved strip is a surveyed surface. --check writes nothing and fails
// when more than OPEN_MAX strips are open.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { frontStrips, paveFronts, type FrontPiece, type FrontStrip } from '../../src/canalRecall/ownGround/frontStrips.ts';
import { GroundStore } from '../../src/canalRecall/ownGround/groundStore.ts';
import { toLocal } from '../../src/canalRecall/ownGround/gameFrame.ts';
import type { RoadCell } from '../../src/canalRecall/ownGround/roadCells.ts';
import { readGz, readRoadCells, writeRoadPieces } from './roadPieces.ts';

type P = [number, number];
const argOf = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const ROOT = 'public/data/extracts/amsterdam', dir = argOf('--dir') ?? `${ROOT}/roads-v1/cells-v3`, paving = argOf('--paving') ?? `${ROOT}/paving-v1/cells`, check = process.argv.includes('--check');
/** Rounds of laying at most, and the strips that may be left open: a corner between two can open the odd new one. */
const ROUNDS = 3, OPEN_MAX = 400;
/** A building that starts this far up has a passage under it (built-raster.ts). */
const OPEN_BELOW_M = 2;

const dm = (lng: number, lat: number): P => { const [x, y] = toLocal(lng, lat); return [x * 10, y * 10]; };
const decode = (e: readonly number[]): P[] => { const out: P[] = []; let x = 0, y = 0; for (let i = 0; i + 1 < e.length; i += 2) { x += e[i]; y += e[i + 1]; out.push([x, y]); } return out; };
const usable = (rings: P[][]) => rings.filter(r => r.length >= 3);
const buildings: P[][][] = [], other: P[][][] = [], TILES = `${ROOT}/building-tiles/14`;
for (const x of readdirSync(TILES)) for (const f of readdirSync(`${TILES}/${x}`).filter(q => q.endsWith('.geojson.gz'))) {
  for (const b of (JSON.parse(gunzipSync(readFileSync(`${TILES}/${x}/${f}`)).toString()) as { features: { properties: { minHeight?: number }; geometry: { type: string; coordinates: unknown } }[] }).features) {
    if ((b.properties.minHeight ?? 0) > OPEN_BELOW_M) continue;
    for (const p of (b.geometry.type === 'Polygon' ? [b.geometry.coordinates] : b.geometry.coordinates) as [number, number][][][]) { const rings = usable(p.map(r => r.map(c => dm(c[0], c[1])))); if (rings.length) buildings.push(rings); }
  }
}
for (const [extract, list] of [['parks-v1', 'surfaces'], ['courtyards-v1', 'areas'], ['open-ground-v2', 'areas']] as const) for (const f of readdirSync(`${ROOT}/${extract}/cells`).filter(q => q.endsWith('.json.gz'))) {
  for (const a of readGz<Record<string, { r: number[][] }[]>>(`${ROOT}/${extract}/cells/${f}`)[list] ?? []) { const rings = usable(a.r.map(decode)); if (rings.length) other.push(rings); }
}
// The canals: a house that stands in the water has no yard.
const canals: P[][][] = [], WATER = `${ROOT}/elevation-v1`, frame = JSON.parse(readFileSync(`${WATER}/index.json`, 'utf8')) as { origin: P; metresPerDegree: P; cellSizeM: number; quantization: { xy: number } };
for (const f of readdirSync(`${WATER}/cells`).filter(q => q.endsWith('.json'))) {
  const { cell, water } = JSON.parse(readFileSync(`${WATER}/cells/${f}`, 'utf8')) as { cell: P; water: number[][][] };
  const at = (r: number[]) => { const out: P[] = []; for (let i = 0; i + 1 < r.length; i += 2) out.push(dm(...[0, 1].map(k => frame.origin[k] + (cell[k] * frame.cellSizeM + r[i + k] * frame.quantization.xy) / frame.metresPerDegree[k]) as P)); return out; };
  for (const w of water) { const rings = usable(w.map(at)); if (rings.length) canals.push(rings); }
}
const { files, cells: before } = readRoadCells(dir);
// Square by square, with what lies round it: the whole city at once is mostly waiting for memory.
type Box = [number, number, number, number];
const NEAR_DM = 60, boxOf = (rings: readonly (readonly P[])[]): Box => { const b: Box = [Infinity, Infinity, -Infinity, -Infinity]; for (const [x, y] of rings[0]) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } return b; };
const over = (a: Box, b: Box) => a[0] - NEAR_DM < b[2] && a[2] + NEAR_DM > b[0] && a[1] - NEAR_DM < b[3] && a[3] + NEAR_DM > b[1];
const boxed = (l: P[][][]) => l.map(rings => ({ rings, b: boxOf(rings) })), builtBoxes = boxed(buildings), otherBoxes = boxed(other), canalBoxes = boxed(canals);
// The land's height round a square. A fresh store now and then: one keeps every height tile it has read.
const read = async (f: string) => { const b = readFileSync(`${ROOT}/${f}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
let store: GroundStore | null = null;
async function groundOf(i: number, b: Box): Promise<(x: number, y: number) => number> {
  if (!store || i % 8 === 0) { store = new GroundStore(read, { roads: true }); await store.init(); }
  await store.ensureRelief([b[0] / 10 - 10, b[1] / 10 - 10, b[2] / 10 + 10, b[3] / 10 + 10]);
  const { surface } = store;
  return (x, y) => surface.relief(x / 10, y / 10);
}
async function lay(before: readonly RoadCell[]) {
  const roads = before.map(c => c.surfaces.map(s => boxOf(s.r.map(decode)))), all = roads.map(l => l.reduce<Box>((q, b) => [Math.min(q[0], b[0]), Math.min(q[1], b[1]), Math.max(q[2], b[2]), Math.max(q[3], b[3])], [Infinity, Infinity, -Infinity, -Infinity]));
  const strips: FrontStrip[] = [];
  for (const [i, cell] of before.entries()) {
    if (!cell.surfaces.length) continue;
    const near = before.flatMap((c, j) => (j !== i && over(all[i], all[j]) ? [{ ...c, surfaces: c.surfaces.filter((_, k) => over(all[i], roads[j][k])) }] : []));
    const of = (l: typeof builtBoxes) => l.filter(q => over(all[i], q.b)).map(q => q.rings), ground = await groundOf(i, all[i]);
    strips.push(...frontStrips([cell, ...near], of(builtBoxes), of(otherBoxes), ground, of(canalBoxes)).map(s => ({ ...s, cell: i })));
  }
  return { strips, ...paveFronts(before, strips) };
}
// The end of a strip can face the next wall, so a second round carries the paving on there. A check looks once.
let after: readonly RoadCell[] = before;
const strips: FrontStrip[] = [], made: FrontPiece[] = [];
for (let round = 0; round < (check ? 1 : ROUNDS); round++) {
  const q = await lay(after);
  after = q.cells; strips.push(...q.strips); made.push(...q.made);
  if (q.strips.length <= OPEN_MAX) break;
}
const out = argOf('--json');
if (out) writeFileSync(out, JSON.stringify(strips.map(s => ({ key: files[s.cell].split('.')[0], m2: s.m2, at: s.ring[0], metres: s.metres }))));
const { changed, looks } = writeRoadPieces({ dir, paving, files, before, after, made, check });
console.log(JSON.stringify({ cells: files.length, changed, strips: strips.length, m2: Math.round(strips.reduce((s, q) => s + q.m2, 0)), metres: Math.round(strips.reduce((s, q) => s + q.metres, 0)), looks }));
if (check && strips.length > OPEN_MAX) { console.error(`front strips: ${strips.length} strips between a pavement and a front are open (at most ${OPEN_MAX}). Run: npx tsx scripts/own-ground/build-front-strips.ts`); process.exitCode = 1; }
