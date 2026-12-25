/**
 * Puts the city's numbered pitches (scripts/data/markets/pitches.json) on a market's kerb lines: `side.pitches` in
 * market-lines.json, metres along the kerb, in the order they stand. The kerb line grows where pitches lie past its ends.
 *
 *   npx tsx scripts/markets/real-pitches.ts            print what would change
 *   npx tsx scripts/markets/real-pitches.ts --publish  write market-lines.json and its copy in the extract
 */
import fs from 'node:fs';
import { STALL } from '../../src/canalRecall/markets/stallKit.ts';
import { STALL_GAP_M, localLine, nearestS, type LngLat, type MarketLinesFile, type MarketSide } from '../../src/canalRecall/markets/placer.ts';

const LINES = 'scripts/data/markets/market-lines.json', EXTRACT = 'public/data/extracts/amsterdam/markets/market-lines.json';
type Pitch = [number: number, lng: number, lat: number];
const KY = 110540, kx = (lat: number): number => 111320 * Math.cos(lat * Math.PI / 180);
const metres = (a: LngLat, b: LngLat): number => Math.hypot((a[0] - b[0]) * kx(a[1]), (a[1] - b[1]) * KY);

/** Pitches that touch on the map: one block of stalls. */
const TOUCH_M = 4.5;
/** Past the measured kerb the row runs on straight, along its pitches and at the kerb's own distance from them. */
function grown(kerb: readonly LngLat[], row: readonly LngLat[]): LngLat[] {
  const out = [...kerb];
  for (const end of [0, 1] as const) {
    const l = localLine(out), K = kx(l.lat0), xy = (p: LngLat): [number, number] => [(p[0] - l.lng0) * K, (p[1] - l.lat0) * KY], tip = xy(end ? out.at(-1)! : out[0]), back = xy(end ? out.at(-9)! : out[8]);
    const d = [tip[0] - back[0], tip[1] - back[1]], len = Math.hypot(...d), t: [number, number] = [d[0] / len, d[1] / len];
    const past = row.map(xy).map(p => ({ along: (p[0] - tip[0]) * t[0] + (p[1] - tip[1]) * t[1], off: (p[1] - tip[1]) * t[0] - (p[0] - tip[0]) * t[1] })).filter(p => p.along > 0).sort((a, b) => a.along - b.along);
    if (!past.length || past.at(-1)!.along < 1) continue;
    // Half a pitch and the kerb's usual step from the front of the pitches.
    const far = past.at(-1)!, near = past[0], side = Math.sign(near.off), set = (p: { off: number }): number => p.off - side * (STALL.length / 2 + KERB_STEP);
    const at = (p: { along: number; off: number }, along: number): LngLat => { const o = set(p); return [+(l.lng0 + (tip[0] + t[0] * along - t[1] * o) / K).toFixed(7), +(l.lat0 + (tip[1] + t[1] * along + t[0] * o) / KY).toFixed(7)]; };
    const add = [at(near, Math.max(0.3, near.along - 2.5)), at(far, far.along + 3)];
    if (end) out.push(...add); else out.unshift(...add.reverse());
  }
  return out;
}
/** The published kerbs run this far before the pitches' own front edge, on average. */
const KERB_STEP = 0.1;

/**
 * Blocks set aside a little, by their first pitch (m along the kerb), inside the gap the map leaves beside them: the maps
 * are drawn to the half metre, and our frames stand 4.3 m apart where the pitches are 4 m. Albert Cuyp: the way riders are
 * led along beside the Eerste van der Helststraat. Ten Kate: the street trees, which the map draws in those same gaps.
 */
const STEP: Readonly<Record<string, Readonly<Record<number, number>>>> = {
  'albert-cuyp': { 77: 0.55, 78: 0.57 },
  'ten-kate': { 3: 0.3, 8: 0.25, 10: 0.25, 36: 1.35, 81: 0.35, 72: 0.85, 86: 0.85, 66: -0.2 },
};

function lay(id: string, side: MarketSide, row: readonly Pitch[]): MarketSide {
  const spots = row.map(([, lng, lat]) => [lng, lat] as LngLat), kerb = grown(side.kerb, spots), line = localLine(kerb);
  const blocks: number[][] = [];
  row.forEach((_, i) => { if (i && metres(spots[i - 1], spots[i]) < TOUCH_M) blocks.at(-1)!.push(i); else blocks.push([i]); });
  // Our frames are STALL_GAP_M further apart than the painted 4 m: a block keeps its middle.
  const pitches: [number, number][] = [], runs: [number, number][] = [];
  for (const b of blocks) {
    const mid = b.reduce((a, i) => a + nearestS(line, spots[i]), 0) / b.length + (STEP[id]?.[row[b[0]][0]] ?? 0), pitch = STALL.length + STALL_GAP_M;
    b.forEach((i, k) => pitches.push([row[i][0], +(mid + (k - (b.length - 1) / 2) * pitch).toFixed(2)]));
    runs.push([+(mid - (b.length * pitch - STALL_GAP_M) / 2).toFixed(2), +(mid + (b.length * pitch - STALL_GAP_M) / 2).toFixed(2)]);
  }
  const { vans: _vans, ...rest } = side;
  return { ...rest, kerb, runs, pitches };
}

const file = JSON.parse(fs.readFileSync(LINES, 'utf8')) as MarketLinesFile;
const plan = JSON.parse(fs.readFileSync('scripts/data/markets/pitches.json', 'utf8')) as { sources: Record<string, string>; markets: Record<string, Record<string, Pitch[]>> };
for (const [id, rows] of Object.entries(plan.markets)) {
  const m = file.markets.find(x => x.id === id)!;
  m.sides = m.sides.map(s => rows[s.side] ? lay(id, s, rows[s.side]) : s);
  if (!file.sources.includes(plan.sources[id])) file.sources.push(plan.sources[id]);
  for (const s of m.sides) {
    const gaps = s.pitches!.slice(1).map((p, i) => p[1] - s.pitches![i][1]);
    console.log(id, s.side, `${s.pitches!.length} pitches in ${s.runs.length} blocks, s ${s.pitches![0][1]} to ${s.pitches!.at(-1)![1]}, closest ${Math.min(...gaps).toFixed(2)} m, kerb ${localLine(s.kerb).cum.at(-1)!.toFixed(1)} m`);
  }
}
if (process.argv.includes('--publish')) for (const f of [LINES, EXTRACT]) fs.writeFileSync(f, `${JSON.stringify(file)}\n`);
