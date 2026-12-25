/**
 * Every end wall the post-war rule finds (src/canalRecall/postwarKit/endWalls.ts), for the photo reader
 * (end-wall-photos.ts): the longest per building, in artifacts/postwar-fronts/end-list-<part>.json.
 *
 *   node --import tsx scripts/postwar-fronts/end-walls-list.ts [--part=i/n]
 */
import '../world/useBrowserMath.ts';
import fs from 'node:fs';
import path from 'node:path';
import { PreviewSession } from '../house-preview/preview.ts';
import { lngLatToRd } from '../pand-reference/core.ts';
import { meshBuildingFor, ORIGIN } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { buildChunk, endWallProbe } from '../../src/canalRecall/threeBuildingMesh.ts';

export type EndWallItem = { id: string; /** RD metres, as seen from outside. */ left: { x: number; y: number }; right: { x: number; y: number }; lenM: number; topM: number; year: number | null };
const [part, parts] = (process.argv.find(a => a.startsWith('--part='))?.slice(7) ?? '0/1').split('/').map(Number);
const dir = path.resolve(import.meta.dirname, '../../public/data/extracts/amsterdam/building-tiles/14');
const tiles = fs.readdirSync(dir).flatMap(x => fs.readdirSync(path.join(dir, x)).map(f => `${x}/${f.split('.')[0]}`)).sort().filter((_, i) => i % parts === part);
const kx = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), rd = ([x, y]: [number, number]) => lngLatToRd([ORIGIN.lng + x / kx, ORIGIN.lat + y / 110_540]);
const years = new Map<string, number>();
const session = new PreviewSession('photo'), out = new Map<string, EndWallItem>();
endWallProbe.sink = (id, lenM, _look, wall) => {
  const had = out.get(id);
  if (lenM >= 4 && (!had || had.lenM < lenM)) out.set(id, { id, left: rd(wall.left), right: rd(wall.right), lenM, topM: wall.topM, year: years.get(id) ?? null });
};
for (const tile of tiles) {
  const built = [];
  for (const { styled } of await session.rows(tile)) { const b = meshBuildingFor(styled as never, 'photo'); if (b) { built.push(b); years.set(b.id, Number((styled as { properties: { constructionYear?: unknown } }).properties.constructionYear)); } }
  buildChunk(built, ORIGIN);
}
endWallProbe.sink = undefined;
const file = path.resolve(import.meta.dirname, `../../artifacts/postwar-fronts/end-list-${part}.json`);
fs.writeFileSync(file, JSON.stringify([...out.values()]));
console.log(`${out.size} end walls on ${tiles.length} tiles`);
