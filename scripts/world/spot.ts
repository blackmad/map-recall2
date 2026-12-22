/** world:compile --at: which cells a spot needs, which tiles those need, and putting a compiled directory in place. */
import fs from 'node:fs';
import path from 'node:path';
import { CELL_GRID } from '../../src/canalRecall/world/cellGrid.js';

/** Cell keys with any part within `radiusM` of one of the spots ([lat, lng]). */
export function cellsNear(spots: readonly (readonly [number, number])[], radiusM: number): string[] {
  const out = new Set<string>(), { cellSizeM: size, origin, metresPerDegree } = CELL_GRID;
  for (const [lat, lng] of spots) {
    const x = (lng - origin[0]) * metresPerDegree[0], y = (lat - origin[1]) * metresPerDegree[1];
    for (let i = Math.floor((x - radiusM) / size); i <= Math.floor((x + radiusM) / size); i++) for (let j = Math.floor((y - radiusM) / size); j <= Math.floor((y + radiusM) / size); j++) {
      const dx = Math.max(i * size - x, 0, x - (i + 1) * size), dy = Math.max(j * size - y, 0, y - (j + 1) * size);
      if (Math.hypot(dx, dy) <= radiusM) out.add(`${i}_${j}`);
    }
  }
  return [...out].sort();
}

/** The z14 tiles of these group tiles and the ring round them: a group's buildings can come from the next tile's file
 *  (the group is the tile of a building's first vertex), and so can the neighbours that share its walls. */
export function tilesAround(groups: Iterable<string>): Set<string> {
  const out = new Set<string>();
  for (const g of groups) { const [x, y] = g.split('/').map(Number); for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) out.add(`${x + dx}/${y + dy}`); }
  return out;
}

const DIRS = ['cells', 'shells', 'far'], FILES = ['strings.bin', 'index.json', 'tiles.json', 'units.json', 'report.json'];
/** Make `to` hold the compile in `from`: only files that differ are written, files the compile no longer has are removed. */
export function installWorld(from: string, to: string): void {
  const copy = (rel: string) => {
    const bytes = fs.readFileSync(path.join(from, rel)), target = path.join(to, rel);
    if (!fs.existsSync(target) || !bytes.equals(fs.readFileSync(target))) fs.writeFileSync(target, bytes);
  };
  for (const dir of DIRS) {
    if (!fs.existsSync(path.join(from, dir))) throw Error(`${from} has no ${dir}/: --install needs a --shell compile`);
    const files = new Set(fs.readdirSync(path.join(from, dir)));
    fs.mkdirSync(path.join(to, dir), { recursive: true });
    for (const f of files) copy(path.join(dir, f));
    for (const f of fs.readdirSync(path.join(to, dir))) if (!files.has(f)) fs.rmSync(path.join(to, dir, f));
  }
  for (const f of FILES) copy(f);
}
