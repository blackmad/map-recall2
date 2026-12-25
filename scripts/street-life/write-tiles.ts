// Writes a street set's tiles as packs with their index (src/canalRecall/parkedCars/tilePacks.ts).
// An extract of single tiles is packed in place with: node --import tsx scripts/street-life/write-tiles.ts <extract folder> …
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { TILE_PACK, packTiles } from '../../src/canalRecall/parkedCars/tilePacks.js';

/** Replaces `out`; returns the bytes of the packs. */
export function writeTiles(out: string, tiles: ReadonlyMap<string, unknown>, about: Record<string, unknown>): number {
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  let bytes = 0;
  for (const [k, p] of packTiles(tiles)) { const s = JSON.stringify(p); bytes += s.length; writeFileSync(`${out}/pack-${k}.json`, s); }
  writeFileSync(`${out}/index.json`, `${JSON.stringify({ version: 1, pack: TILE_PACK, tiles: [...tiles.keys()].sort(), ...about })}\n`);
  return bytes;
}

if (import.meta.url === `file://${process.argv[1]}`) for (const dir of process.argv.slice(2)) {
  const { version, pack, tiles, ...about } = JSON.parse(readFileSync(`${dir}/index.json`, 'utf8')) as { version: number; pack?: number; tiles: string[] };
  if (version !== 1 || pack) { console.log(`${dir}: packed already, or not version 1`); continue; }
  const before = readdirSync(dir).length, bytes = writeTiles(dir, new Map(tiles.map(k => [k, JSON.parse(readFileSync(`${dir}/${k}.json`, 'utf8')) as unknown])), about);
  console.log(`${dir}: ${before} files to ${readdirSync(dir).length}, ${Math.round(bytes / 1024)} KB`);
}
