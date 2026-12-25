// After a road rebuild: a redrawn surface takes the look of the old surface it lies on (lane street-realism, 2026-12-23).
//
//   npx tsx scripts/street-life/carry-paving.ts --from <git revision whose roads paving-v1 was made for>
//
// A look belongs to one surface by its outline's key (looks.ts surfaceKey), so a road cell built again loses the look of
// every surface whose outline moved. This carries them over in seconds, without the register or the photos; surfaces with
// no old one under them keep the game's plain look until build-paving.ts reads them. read-red.ts goes after it.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { inRings } from '../../src/canalRecall/ownGround/parks.ts';
import { decodeRoadCell, type RoadCell } from '../../src/canalRecall/ownGround/roadCells.ts';
import { surfaceKey, type PavingCell } from '../../src/canalRecall/paving/looks.ts';

type Rings = Parameters<typeof inRings>[0];
export interface Surface { k: string; rings: Rings }
const SAMPLES = 9;
/** Places inside a surface, spread over its box. */
function inside(rings: Rings): [number, number][] {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const [x, y] of rings[0]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  for (let n = SAMPLES; n < SAMPLES * 8; n *= 2) {
    const out: [number, number][] = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = x0 + (i + 0.5) / n * (x1 - x0), y = y0 + (j + 0.5) / n * (y1 - y0); if (inRings(rings, x, y)) out.push([x, y]); }
    if (out.length >= SAMPLES) return out;
  }
  return [];
}
/** The looks for the surfaces as they are now: a surface that kept its outline keeps its own, a new one takes that of the old surface of its kind under most of it. */
export function carry(looks: readonly number[][], was: readonly Surface[], now: readonly Surface[]): { looks: number[][]; carried: number; bare: number; gone: number } {
  const own = new Map(looks.map(l => [l[0], l])), old = was.filter(s => s?.rings[0]?.length).map(s => { const x = s.rings[0].map(p => p[0]), y = s.rings[0].map(p => p[1]); return { s, key: surfaceKey(s.rings[0]), x0: Math.min(...x), x1: Math.max(...x), y0: Math.min(...y), y1: Math.max(...y) }; });
  const known = new Set(old.map(o => o.key)), out: number[][] = [], used = new Set<number>(); let carried = 0, bare = 0;
  for (const s of now) {
    if (!s?.rings[0]?.length) continue;
    const key = surfaceKey(s.rings[0]); if (used.has(key)) continue; used.add(key);
    if (known.has(key)) { const l = own.get(key); if (l) out.push(l); continue; }
    const at = inside(s.rings), votes = new Map<number, number>();
    for (const [x, y] of at) for (const o of old) if (o.s.k === s.k && x >= o.x0 && x <= o.x1 && y >= o.y0 && y <= o.y1 && inRings(o.s.rings, x, y)) { votes.set(o.key, (votes.get(o.key) ?? 0) + 1); break; }
    const best = [...votes].sort((a, b) => b[1] - a[1])[0], look = best && best[1] * 2 > at.length ? own.get(best[0]) : undefined;
    if (look) { out.push([key, ...look.slice(1)]); carried++; } else bare++;
  }
  return { looks: out, carried, bare, gone: looks.filter(l => !used.has(l[0])).length };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const from = process.argv[process.argv.indexOf('--from') + 1]; if (!process.argv.includes('--from') || !from) throw new Error('--from <git revision whose roads the looks were made for>');
  const root = 'public/data/extracts/amsterdam', read = (b: Buffer) => JSON.parse(gunzipSync(b).toString()), total = { cells: 0, carried: 0, bare: 0, gone: 0 };
  const changed = new Set(execFileSync('git', ['diff', '--name-only', from, '--', `${root}/roads-v1/cells-v3`]).toString().split('\n').map(f => f.split('/').at(-1)));
  for (const f of readdirSync(`${root}/roads-v1/cells-v3`)) {
    const file = `${root}/paving-v1/cells/${f}`; if (!changed.has(f) || !existsSync(file)) continue;
    let was: Buffer; try { was = execFileSync('git', ['show', `${from}:${root}/roads-v1/cells-v3/${f}`], { maxBuffer: 1 << 30, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { continue; }
    const cell = read(readFileSync(file)) as PavingCell, of = (b: Buffer) => decodeRoadCell(read(b) as RoadCell).surfaces as unknown as Surface[], r = carry(cell.looks, of(was), of(readFileSync(`${root}/roads-v1/cells-v3/${f}`)));
    if (!r.carried && !r.gone) continue;
    total.cells++; total.carried += r.carried; total.bare += r.bare; total.gone += r.gone;
    writeFileSync(file, gzipSync(JSON.stringify({ ...cell, looks: r.looks } satisfies PavingCell), { level: 9 }));
  }
  console.log(total);
}
