// ground-walls-v1: the retaining walls the height scan smeared into a slope (src/canalRecall/ownGround/groundWalls.ts).
//
// Source: the city's survey (BGT `scheidingen`, type `muur`, current ones), as CSV from the Amsterdam data API:
//   curl -o muur.csv 'https://api.data.amsterdam.nl/v1/bgt/scheidingen?_format=csv&bgtType=muur&eindRegistratie[isnull]=true'
//   npx tsx scripts/own-ground/build-ground-walls.ts muur.csv [--write]
// A stretch is kept where the ground differs STEP_MIN_M or more across it, a street, path or square lies against it, and
// the height field runs up (or down) to it as a slope there. Without --write it only counts.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { rdToLngLat } from '../../src/canalRecall/rdCoordinates.js';
import { decodeRoadCell } from '../../src/canalRecall/ownGround/roadCells.js';
import { GroundStore, toLocal } from '../../src/canalRecall/ownGround/groundStore.js';
import { GROUND_WALLS_FILE, WALL_END_M, WallIndex, type GroundWall, type GroundWallsExtract } from '../../src/canalRecall/ownGround/groundWalls.js';
import { surfaceFinder } from '../../src/canalRecall/paving/applyLooks.js';
import { CROSSINGS } from '../../src/canalRecall/ownGround/crossings.js';

type P = [number, number];
/** The two levels differ this much at least, and the slope up to the wall hides this much of it, metres. */
const STEP_MIN_M = 0.6, SMEAR_MIN_M = 0.3;
/** Pieces shorter than this say nothing about a side; corners flatter than this off the chord go. */
const PIECE_MIN_M = 0.8, STRAIGHT_M = 0.12;
/** Two faces of one thick wall: the one with the other close before it on the low side goes. */
const THICK_M = 1.5;
/** Off the wall, where the field is level again: tried from the first to the second, metres. */
const LOW_M = [1.5, 5], HIGH_M = [1, 3];
const LEVEL_PER_M = 0.12;

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..'), EXTRACT = join(ROOT, 'public/data/extracts/amsterdam');
const read = async (path: string): Promise<Uint8Array> => {
  const f = join(EXTRACT, path);
  if (!existsSync(f)) throw new Error(`${path}: missing`);
  const b = readFileSync(f);
  return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b);
};

function simplify(line: readonly P[]): P[] {
  if (line.length < 3) return [...line];
  const [a, b] = [line[0], line[line.length - 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let far = 0, at = 0;
  for (let i = 1; i + 1 < line.length; i++) {
    const d = l < 1e-6 ? Math.hypot(line[i][0] - a[0], line[i][1] - a[1]) : Math.abs((b[0] - a[0]) * (line[i][1] - a[1]) - (b[1] - a[1]) * (line[i][0] - a[0])) / l;
    if (d > far) { far = d; at = i; }
  }
  return far <= STRAIGHT_M ? [a, b] : [...simplify(line.slice(0, at + 1)).slice(0, -1), ...simplify(line.slice(at))];
}

const file = process.argv[2];
if (!file || file.startsWith('--')) throw new Error('build-ground-walls: the CSV of the survey\'s walls first');
const store = new GroundStore(read, { roads: true, groundWalls: false });
await store.init();
const pieces: [P, P][] = [], cells = new Set<string>();
for (const row of readFileSync(file, 'utf8').split('\n').slice(1)) {
  // Only walls on the ground: relatieve hoogteligging 0.
  if (row.match(/,(?:J|N),(-?\d+),/)?.[1] !== '0') continue;
  const m = row.match(/SRID=28992;(?:LINESTRING|POLYGON) \(+([^)]*)\)/);
  if (!m) continue;
  const line = simplify(m[1].split(', ').map(q => { const [x, y] = q.split(' ').map(Number), g = rdToLngLat(x, y); return toLocal(g[0], g[1]) as P; }));
  for (let i = 1; i < line.length; i++) if (Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]) >= PIECE_MIN_M) { pieces.push([line[i - 1], line[i]]); cells.add(store.cellAt((line[i - 1][0] + line[i][0]) / 2, (line[i - 1][1] + line[i][1]) / 2)); }
}
for (const key of cells) await store.ensureRelief(store.cellRect(key));

const finders = new Map<string, ((x: number, y: number) => string) | null>();
async function loadRoads(key: string): Promise<void> {
  const f = `roads-v1/cells-v3/${key}.json.gz`;
  if (!existsSync(join(EXTRACT, f))) { finders.set(key, null); return; }
  const surfaces = decodeRoadCell(JSON.parse(new TextDecoder().decode(await read(f)))).surfaces.filter(s => s.h === 0), find = surfaceFinder(surfaces, new Map(surfaces.map((_, i) => [i, 1] as [number, number])));
  finders.set(key, (x, y) => { const i = find(x, y, -1); return i < 0 ? '' : surfaces[i].c; });
}
for (const key of cells) for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const [i, j] = key.split('_').map(Number), k = `${i + dx}_${j + dy}`; if (!finders.has(k)) await loadRoads(k); }
const paved = (x: number, y: number): boolean => { const [i, j] = store.cellAt(x, y).split('_').map(Number); for (const k of [`${i}_${j}`, `${i + 1}_${j}`, `${i - 1}_${j}`, `${i}_${j + 1}`, `${i}_${j - 1}`]) { const c = finders.get(k)?.(x, y); if (c) return c !== 'verge' && c !== 'berm'; } return false; };

const ground = store.surface.relief, zones = CROSSINGS.filter(r => r.reviewed && r.plan.decks.length).map(r => r.zone.map(p => toLocal(p[0], p[1]) as P)).map(z => ({ z, b: [Math.min(...z.map(p => p[0])) - 5, Math.min(...z.map(p => p[1])) - 5, Math.max(...z.map(p => p[0])) + 5, Math.max(...z.map(p => p[1])) + 5] }));
const inside = (r: readonly P[], x: number, y: number) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
/** A reviewed crossing record sets the ground in its zone itself. */
const recorded = (x: number, y: number) => zones.some(({ z, b }) => x > b[0] && x < b[2] && y > b[1] && y < b[3] && inside(z, x, y));

const walls: GroundWall[] = [], stats = { pieces: pieces.length, step: 0, recorded: 0, thick: 0, kept: 0, metres: 0, pavedM2: 0 };
for (let [a, b] of pieces) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  let nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;
  const at = (d: number) => ground(mx + nx * d, my + ny * d);
  if (at(4) > at(-4)) { [a, b] = [b, a]; nx = -nx; ny = -ny; }
  // Where each side is level: the first distance from which the next metre hardly climbs.
  const reach = ([from, to]: number[], side: 1 | -1, none: number) => { for (let d = from; d <= to; d += 0.5) if (Math.abs(at(side * d) - at(side * (d + 1))) < LEVEL_PER_M) return d; return none; };
  const low = reach(LOW_M, 1, 2), high = reach(HIGH_M, -1, 1.5), step = at(-high) - at(low);
  if (!(step >= STEP_MIN_M)) continue;
  stats.step++;
  const before = paved(mx + nx * 0.7, my + ny * 0.7) && at(0.5) - at(low) >= SMEAR_MIN_M, behind = paved(mx - nx * 0.7, my - ny * 0.7) && at(-high) - at(-0.5) >= SMEAR_MIN_M;
  if (!before && !behind) continue;
  if (recorded(mx, my)) { stats.recorded++; continue; }
  walls.push({ ax: a[0], ay: a[1], bx: b[0], by: b[1], low, high });
  if (before) stats.pavedM2 += l * low;
}
const all = new WallIndex(walls), kept = walls.filter(w => {
  const mx = (w.ax + w.bx) / 2, my = (w.ay + w.by) / 2;
  const front = (all.near(mx, my) ?? []).some(o => {
    if (o === w) return false;
    const p = WallIndex.at(o, mx, my), cos = ((o.bx - o.ax) * (w.bx - w.ax) + (o.by - o.ay) * (w.by - w.ay)) / Math.hypot(o.bx - o.ax, o.by - o.ay) / Math.hypot(w.bx - w.ax, w.by - w.ay);
    return cos > 0.9 && p.end > 1 - WALL_END_M && p.d < -0.02 && p.d > -THICK_M || cos > 0.99 && Math.abs(p.d) <= 0.02 && p.end === 1 && walls.indexOf(o) < walls.indexOf(w);
  });
  if (front) stats.thick++;
  return !front;
}).sort((p, q) => p.ax - q.ax || p.ay - q.ay || p.bx - q.bx || p.by - q.by);
stats.kept = kept.length;
stats.metres = Math.round(kept.reduce((s, w) => s + Math.hypot(w.bx - w.ax, w.by - w.ay), 0)); stats.pavedM2 = Math.round(stats.pavedM2);
const cm = (v: number) => Math.round(v * 100), out: GroundWallsExtract = { version: 1, source: 'BGT scheidingen, type muur, Gemeente Amsterdam', walls: kept.flatMap(w => [cm(w.ax), cm(w.ay), cm(w.bx) - cm(w.ax), cm(w.by) - cm(w.ay), Math.round(w.low * 10), Math.round(w.high * 10)]) };
const packed = gzipSync(JSON.stringify(out), { level: 9 });
console.log(JSON.stringify({ ...stats, kB: Math.round(packed.length / 1024) }));
if (process.argv.includes('--write')) { const f = join(EXTRACT, GROUND_WALLS_FILE); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, packed); console.log(`wrote ${GROUND_WALLS_FILE}`); }
