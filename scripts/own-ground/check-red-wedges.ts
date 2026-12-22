// Red that the lane strips (laneStrips.ts) lay on the carriageway without carrying the lane across it (David 2026-12-21,
// Kinkerstraat / Nassaukade: "red wedges sticking into the asphalt"). A strip follows the OSM cycleway; the survey (BGT)
// draws the fietspad itself. What a strip lays on asphalt is right only where it carries the lane across a junction
// mouth: a piece that joins the fietspad at both its ends. Everything else is a wedge.
//
// Every strip is sampled on a GRID_M grid; the samples on class `carriage` form connected pieces. A piece is a mouth when
// it is at least MIN_WIDTH_M wide on average (a short gap in the survey's red that a full lane fills is no wedge), and red (the fietspad, or the strip
// itself running on over an island) touches it at both ends. A piece that brings the lane back to the width it has at the
// piece's two ends fills a pinch in the survey's polygon, and is no wedge either. A piece under NOISE_M2, or a seam along the fietspad's edge
// narrower than SEAM_M, is not seen from a bike and is not counted.
//
// `lanes` in check-red-wedges.known.json: places on a bend where the strip must keep its width; no red there fails.
// Known pieces (the same file: place, ceiling in m2, why) may shrink, never grow; any other one fails.
//
//   node --import tsx scripts/own-ground/check-red-wedges.ts [--cells=<key>,…] [--shard=i/n] [--json=<file>] [--worst=20]
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore, fromLocal, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { buildCell } from '../../src/canalRecall/ownGround/groundCell.ts';
import { RoadIndex } from '../../src/canalRecall/ownGround/roadSurfaces.ts';
import { setSourceTracing, sourceCode } from '../../src/canalRecall/ownGround/sourceTrace.ts';

export const GRID_M = 0.2, MIN_WIDTH_M = 1, NOISE_M2 = 0.4, SEAM_M = 0.25, PINCH_MIN_M = 3, PINCH_TOL_M = 0.25;
/** Ahead of a piece's end, in grid steps: a mouth may stop this short of a bridge's red (laneStrips.ts STRIP_MOUTH_SHORT). */
const AHEAD = [4, 6, 8, 10];
/** A known piece's place: this near, metres. */
export const KNOWN_REACH_M = 6;
interface Known { at: [number, number]; m2: number; why: string }
export interface Wedge { cell: string; at: [number, number]; m2: number; len: number; ends: number }

/** The pieces of `red` on the carriageway that carry no lane across it. */
export function redWedges(red: { positions: ArrayLike<number>; indices: ArrayLike<number> }, index: Pick<RoadIndex, 'classAt'>): { wedges: { x: number; y: number; m2: number; len: number; ends: number }[]; mouths: number; pinches: number } {
  const P = red.positions, I = red.indices, seen = new Map<string, [number, number]>(), off = new Set<string>();
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], d = (P[b + 1] - P[c + 1]) * (P[a] - P[c]) + (P[c] - P[b]) * (P[a + 1] - P[c + 1]);
    if (Math.abs(d) < 1e-9) continue;
    for (let i = Math.floor(Math.min(P[a], P[b], P[c]) / GRID_M); i <= Math.max(P[a], P[b], P[c]) / GRID_M; i++) for (let j = Math.floor(Math.min(P[a + 1], P[b + 1], P[c + 1]) / GRID_M); j <= Math.max(P[a + 1], P[b + 1], P[c + 1]) / GRID_M; j++) {
      const x = i * GRID_M, y = j * GRID_M, u = ((P[b + 1] - P[c + 1]) * (x - P[c]) + (P[c] - P[b]) * (y - P[c + 1])) / d, v = ((P[c + 1] - P[a + 1]) * (x - P[c]) + (P[a] - P[c]) * (y - P[c + 1])) / d;
      if (!(u >= 0 && v >= 0 && u + v <= 1) || seen.has(`${i},${j}`)) continue;
      if (index.classAt(x, y) === 'carriage') seen.set(`${i},${j}`, [i, j]); else off.add(`${i},${j}`);
    }
  }
  const wedges: { x: number; y: number; m2: number; len: number; ends: number }[] = [];
  let mouths = 0, pinches = 0;
  while (seen.size) {
    const first = seen.values().next().value as [number, number], stack = [first], piece: [number, number][] = [];
    seen.delete(`${first[0]},${first[1]}`);
    while (stack.length) {
      const [i, j] = stack.pop()!; piece.push([i, j]);
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = `${i + di},${j + dj}`, q = seen.get(k); if (q) { seen.delete(k); stack.push(q); } }
    }
    const m2 = piece.length * GRID_M * GRID_M;
    // Its long axis, and how much red touches each end's third.
    const n = piece.length, mx = piece.reduce((s, p) => s + p[0], 0) / n, my = piece.reduce((s, p) => s + p[1], 0) / n;
    let xx = 0, xy = 0, yy = 0; for (const [i, j] of piece) { xx += (i - mx) ** 2; xy += (i - mx) * (j - my); yy += (j - my) ** 2; }
    const th = 0.5 * Math.atan2(2 * xy, xx - yy), ux = Math.cos(th), uy = Math.sin(th), along = piece.map(([i, j]) => (i - mx) * ux + (j - my) * uy);
    const lo = Math.min(...along), hi = Math.max(...along), len = (hi - lo) * GRID_M + GRID_M, touch = [0, 0];
    piece.forEach(([i, j], q) => { const f = (along[q] - lo) / (hi - lo || 1), end = f < 1 / 3 ? 0 : f > 2 / 3 ? 1 : -1; if (end >= 0 && [[2, 0], [-2, 0], [0, 2], [0, -2], ...(end ? AHEAD : AHEAD.map(q => -q)).map(q => [Math.round(ux * q), Math.round(uy * q)])].some(([di, dj]) => off.has(`${i + di},${j + dj}`) || index.classAt((i + di) * GRID_M, (j + dj) * GRID_M) === 'cycle')) touch[end]++; });
    const ends = touch.filter(v => v > 0).length;
    if (m2 / len >= MIN_WIDTH_M && ends === 2) { mouths++; continue; }
    // Red at both ends, and with it the red is no wider than at the ends: the survey pinches the lane, the piece fills it.
    if (ends === 2 && len >= PINCH_MIN_M) {
      const nx = -uy, ny = ux, at = (a: number, o: number) => { const x = (mx + ux * a + nx * o) * GRID_M, y = (my + uy * a + ny * o) * GRID_M; return index.classAt(x, y) === 'cycle'; };
      const width = (a: number) => { let w = 0; for (const sg of [1, -1]) { let gap = 0; for (let o = 1; o < 25 && gap < 8; o++) if (at(a, o * sg)) { w++; gap = 0; } else if (w === 0) gap++; else break; } return w * GRID_M; };
      const middle = Math.max(width(0), width((lo + hi) / 2)), beside = Math.max(width(lo - 6), width(hi + 6));
      if (middle + m2 / len <= beside + PINCH_TOL_M) { pinches++; continue; }
    }
    if (m2 < NOISE_M2 || m2 / len < SEAM_M) continue;
    wedges.push({ x: mx * GRID_M, y: my * GRID_M, m2, len, ends });
  }
  return { wedges, mouths, pinches };
}

/** Does the red cover (x, y)? */
function redAt(m: { positions: ArrayLike<number>; indices: ArrayLike<number> }, x: number, y: number): boolean {
  const P = m.positions, I = m.indices;
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, d = (P[b + 1] - P[c + 1]) * (P[a] - P[c]) + (P[c] - P[b]) * (P[a + 1] - P[c + 1]);
    if (Math.abs(d) < 1e-9) continue;
    const u = ((P[b + 1] - P[c + 1]) * (x - P[c]) + (P[c] - P[b]) * (y - P[c + 1])) / d, v = ((P[c + 1] - P[a + 1]) * (x - P[c]) + (P[a] - P[c]) * (y - P[c + 1])) / d;
    if (u >= 0 && v >= 0 && u + v <= 1) return true;
  }
  return false;
}

async function main(): Promise<void> {
  const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3), ROOT = 'public/data/extracts/amsterdam';
  const store = new GroundStore(async p => { const b = readFileSync(join(ROOT, p)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); }, { parks: true, roads: true, rails: true });
  await store.init();
  const [i, n] = (arg('shard') ?? '0/1').split('/').map(Number), cells = (arg('cells')?.split(',') ?? [...store.osmCells].sort().filter(k => store.covers(k))).filter((_, k) => k % n === i);
  const file = JSON.parse(readFileSync(new URL('./check-red-wedges.known.json', import.meta.url), 'utf8')) as { known: Known[]; lanes: { at: [number, number]; why: string }[] }, lost: typeof file.lanes = [];
  const all: Wedge[] = []; let mouths = 0, pinches = 0, edge = 0;
  setSourceTracing(true);
  for (const key of cells) {
    const input = await store.cellInput(key, 0);
    if (input.roads?.surfaces.length) {
      const c = buildCell(input), m = c.layers.cycle, src = c.sources?.cycle, code = sourceCode('cycleThrough');
      if (m?.indices && src) {
        const red = { positions: m.positions, indices: [...m.indices].filter((_, q) => src[Math.floor(q / 3)] === code) }, [x0, y0, x1, y1] = c.rect; const r = redWedges(red, new RoadIndex([input.roads, ...(input.roadsAround ?? [])])); mouths += r.mouths; pinches += r.pinches; for (const k of file.lanes) { const [x, y] = toLocal(k.at[0], k.at[1]); if (x > x0 && x < x1 && y > y0 && y < y1 && !redAt(red, x, y)) lost.push(k); } for (const w of r.wedges) if (w.x - w.len / 2 < x0 + 1 || w.x + w.len / 2 > x1 - 1 || w.y - w.len / 2 < y0 + 1 || w.y + w.len / 2 > y1 - 1) edge++; else all.push({ cell: key, at: fromLocal(w.x, w.y).map(v => +v.toFixed(6)) as [number, number], m2: +w.m2.toFixed(2), len: +w.len.toFixed(1), ends: w.ends }); }
    }
    store.forgetCells(new Set(GroundStore.neighbours(key)));
  }
  all.sort((a, b) => b.m2 - a.m2);
  if (arg('json')) writeFileSync(arg('json')!, JSON.stringify({ cells: cells.length, mouths, pinches, wedges: all }));
  console.log(`${cells.length} cells: ${mouths} mouths carried across, ${pinches} pinches filled, ${edge} pieces cut by a cell's edge not judged, ${all.length} red wedges on the carriageway, ${all.reduce((s, w) => s + w.m2, 0).toFixed(0)} m2`);
  for (const w of all.slice(0, Number(arg('worst') ?? 12))) console.log(`  ${w.m2} m2, ${w.len} m, red at ${w.ends} ends: ${w.at.join(',')} (${w.cell})`);
  const known = file.known;
  const fresh = all.filter(w => { const p = toLocal(w.at[0], w.at[1]); return !known.some(k => { const q = toLocal(k.at[0], k.at[1]); return Math.hypot(p[0] - q[0], p[1] - q[1]) <= KNOWN_REACH_M && w.m2 <= k.m2; }); });
  for (const w of fresh) console.log(`FAIL new red wedge: ${w.m2} m2 at ${w.at.join(',')} (${w.cell})`);
  console.log(fresh.length ? `${fresh.length} not in check-red-wedges.known.json` : `none outside the ${known.length} known`);
  for (const k of lost) console.log(`FAIL no red at ${k.at.join(',')}: ${k.why}`);
  if (fresh.length || lost.length) process.exitCode = 1;
}
if (process.argv[1]?.endsWith('check-red-wedges.ts')) void main();
