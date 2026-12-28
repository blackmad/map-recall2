// Writes changed roads-v1 cells, and gives each new piece of road the paving look (paving-v1) of the piece it was cut from
// or copied after. Shared by build-paths-through.ts and build-pavement-gaps.ts.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { roadCellProblems, type RoadCell } from '../../src/canalRecall/ownGround/roadCells.ts';
import { surfaceKey, type PavingCell } from '../../src/canalRecall/paving/looks.ts';

type P = [number, number];
/** A new ring in cell `cell`, looking like `like` in cell `likeCell` (decimetres). */
export interface RoadPiece { cell: number; ring: P[]; likeCell: number; like: P[] }

export const readGz = <T>(f: string) => JSON.parse(gunzipSync(readFileSync(f)).toString()) as T;
const writeGz = (f: string, v: unknown) => writeFileSync(f, gzipSync(Buffer.from(JSON.stringify(v)), { level: 9 }));
const keyOf = (ring: P[]) => surfaceKey(ring.map(([x, y]) => [x / 10, y / 10] as P));

export function readRoadCells(dir: string): { files: string[]; cells: RoadCell[] } {
  const files = readdirSync(dir).filter(f => f.endsWith('.json.gz')).sort();
  return { files, cells: files.map(f => readGz<RoadCell>(`${dir}/${f}`)) };
}

/** Writes the cells of `after` that differ from `before` (not with `check`); how many changed, and how many looks were carried over. */
export function writeRoadPieces(o: { dir: string; paving: string; files: readonly string[]; before: readonly RoadCell[]; after: readonly RoadCell[]; made: readonly RoadPiece[]; check: boolean }): { changed: number; looks: number } {
  let changed = 0, looks = 0;
  o.after.forEach((cell, i) => {
    if (cell === o.before[i]) return;
    changed++;
    const problems = roadCellProblems(cell);
    if (problems.length) throw new Error(`${o.files[i]}: ${problems.join('; ')}`);
    if (!o.check) writeGz(`${o.dir}/${o.files[i]}`, cell);
  });
  const paving = new Map<number, PavingCell | null>(), written = new Set<number>();
  const pavingOf = (i: number) => { if (!paving.has(i)) { const f = `${o.paving}/${o.files[i]}`; paving.set(i, existsSync(f) ? readGz<PavingCell>(f) : null); } return paving.get(i)!; };
  // The looks of a cell by their key, the first where two share one.
  const byKey = new Map<number, Map<number, number[]>>();
  const looksOf = (i: number) => { let l = byKey.get(i); if (!l) { l = new Map(); for (const q of pavingOf(i)?.looks ?? []) if (!l.has(q[0])) l.set(q[0], q); byKey.set(i, l); } return l; };
  for (const m of o.made) {
    const look = looksOf(m.likeCell).get(keyOf(m.like)), to = pavingOf(m.cell), key = keyOf(m.ring);
    if (!look || !to || looksOf(m.cell).has(key)) continue;
    const as = [key, ...look.slice(1)];
    to.looks.push(as); looksOf(m.cell).set(key, as);
    looks++; written.add(m.cell);
  }
  if (!o.check) for (const i of written) writeGz(`${o.paving}/${o.files[i]}`, pavingOf(i));
  return { changed, looks };
}
