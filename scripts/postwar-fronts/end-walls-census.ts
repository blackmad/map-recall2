/**
 * How many end walls the post-war rule draws (src/canalRecall/postwarKit/endWalls.ts), and what it does with the walls
 * read by eye in end-walls.json: every building tile through the game's own mesher.
 *
 *   node --import tsx scripts/postwar-fronts/end-walls-census.ts [--part=i/n] [--readings]
 *
 * Prints one JSON line; run the parts side by side and add them up. `--readings` prints a line for each read wall instead.
 */
import '../world/useBrowserMath.ts';
import fs from 'node:fs';
import path from 'node:path';
import { PreviewSession } from '../house-preview/preview.ts';
import { meshBuildingFor, ORIGIN } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { buildChunk, endWallProbe } from '../../src/canalRecall/threeBuildingMesh.ts';

const [part, parts] = (process.argv.find(a => a.startsWith('--part='))?.slice(7) ?? '0/1').split('/').map(Number);
const dir = path.resolve(import.meta.dirname, '../../public/data/extracts/amsterdam/building-tiles/14');
const tiles = fs.readdirSync(dir).flatMap(x => fs.readdirSync(path.join(dir, x)).map(f => `${x}/${f.split('.')[0]}`)).sort().filter((_, i) => i % parts === part);
type Reading = { id: string; stratum: string; front?: boolean; shop?: boolean; hidden?: boolean; columns?: number };
const readings = new Map((JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'end-walls.json'), 'utf8')) as { walls: Reading[] }).walls.map(w => [w.id.replace(/\D/g, '').padStart(16, '0'), w]));
const session = new PreviewSession('photo'), n: Record<string, number> = {}, seen = new Map<string, string>(), present = new Set<string>();
const add = (key: string) => { n[key] = (n[key] ?? 0) + 1; };
for (const tile of tiles) {
  const built: NonNullable<ReturnType<typeof meshBuildingFor>>[] = [];
  for (const { styled } of await session.rows(tile)) { const b = meshBuildingFor(styled as never, 'photo'); if (b) { built.push(b); present.add(b.id.replace(/\D/g, '')); } }
  const inTile = new Map<string, string>();
  endWallProbe.sink = (id, _len, look) => { inTile.set(id, !look.at.length ? 'blank' : look.groundOnly ? 'one window' : look.at.length === 1 ? 'one column' : 'two columns'); if (!seen.has(id)) add('walls'); };
  buildChunk(built, ORIGIN);
  for (const [id, look] of inTile) if (!seen.has(id)) { seen.set(id, look); add('buildings'); add(look); }
}
endWallProbe.sink = undefined;
if (!process.argv.includes('--readings')) console.log(JSON.stringify(n));
else for (const [id, w] of readings) if (present.has(id)) console.log(w.front ? 'front' : w.shop ? 'shop' : w.hidden ? 'hidden' : `end:${w.columns}`, seen.get([...seen.keys()].find(k => k.replace(/\D/g, '') === id) ?? '') ?? '-', w.stratum, id);
