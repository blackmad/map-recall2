/**
 * How many buildings the post-war rules reach: every pand of the city's building tiles through the game's own chain
 * (the counting half of c19-window-census.ts), counted by what its block's front draws.
 *
 *   node --import tsx scripts/postwar-fronts/census.ts [--part=i/n]
 *
 * Prints one JSON line; run the parts side by side and add them up.
 */
import '../world/useBrowserMath.ts';
import fs from 'node:fs';
import path from 'node:path';
import { PreviewSession } from '../house-preview/preview.ts';
import { officeFront } from '../../src/canalRecall/industrial/officeFronts.ts';
import { levelRunBands } from '../../src/canalRecall/postwarKit/fronts.ts';
import { postwarStoreys } from '../../src/canalRecall/look/postwarWindows.ts';
import { meshBuildingFor } from '../../src/canalRecall/threeBuildingFeatures.ts';

const [part, parts] = (process.argv.find(a => a.startsWith('--part='))?.slice(7) ?? '0/1').split('/').map(Number);
const dir = path.resolve(import.meta.dirname, '../../public/data/extracts/amsterdam/building-tiles/14');
const tiles = fs.readdirSync(dir).flatMap(x => fs.readdirSync(path.join(dir, x)).map(f => `${x}/${f.split('.')[0]}`)).sort().filter((_, i) => i % parts === part);
const session = new PreviewSession('photo'), seen = new Set<string>(), n: Record<string, number> = { tiles: tiles.length, pands: 0, years: 0, windows: 0 };
const add = (key: string) => { n[key] = (n[key] ?? 0) + 1; };
for (const tile of tiles) { const rows = await session.rows(tile), built: NonNullable<ReturnType<typeof meshBuildingFor>>[] = [], runs = new Map<string, string>(); for (const { styled } of rows) {
  const p = styled.properties as Record<string, unknown>, id = String(p.id), year = Number(p.constructionYear);
  // A pand on a tile edge is in both tiles.
  if (seen.has(id)) continue;
  seen.add(id); add('pands');
  if (!(year >= 1945 && year <= 1984)) continue;
  add('years');
  const b = meshBuildingFor(styled as never, 'photo');
  if (b) { built.push(b); if (typeof p.wallRun === 'string' && p.wallRun) runs.set(b.id, p.wallRun); }
  if (!b?.postwarGrid) continue;
  // A shed or garage draws no window: it keeps a bare wall, so nothing of it changes.
  if (b.bare || b.plainWalls || p.gardenShed) { add('bare'); continue; }
  add('windows');
  // An office read off its photo (industrial/officeFronts.ts) keeps its own windows: this stays absent.
  if (officeFront(id)) add('read offices');
  if (b.heightM - b.minHeightM < 4.5) add('one storey');
  if (b.readBalconies) add('readBalconies');
  if (b.postwarFront?.balcony) add(`balcony ${b.postwarFront.balcony}`);
  if (b.postwarFront?.panelHex) add('panels');
  if (b.postwarFront?.ground) add(`ground ${b.postwarFront.ground}`);
}
  // A terrace shares its bands or has none: known only once the whole tile is built.
  for (const b of levelRunBands(built, b => runs.get(b.id) ?? null, b => postwarStoreys(b.heightM - b.minHeightM))) if (b.postwarFront?.bands && !b.bare && !b.plainWalls) add('bands');
}
console.log(JSON.stringify(n));
