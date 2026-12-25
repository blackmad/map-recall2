// Windows of generated houses that end at the edge of their wall: half a window over a lower neighbour's roof, under a
// passage's deck or beside a neighbour that ends part-way along the wall (David 2026-12-23 on Potvisstraat, "windows
// weird here"). Counted on the walls the game itself builds, per z14 tile; check-cut-house-windows.known.json holds the
// houses per tile (scripts/lib/ratchet.ts: it may only fall). Models have a count of their own (check:cut-windows).
//
//   npm run check:cut-house-windows [-- --tiles=8414/5380,… | --all [--shard=0/3]] [--each] [--before] [--update]
//
// --before counts them with the rule off (partyWallStoreys.ts wholeWindowsOn).
import '../world/useBrowserMath.ts';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ROOT, EXTRACT, gameChain, loadTile, type Feature } from '../world/pipeline.ts';
import { shellProfiles, shellStreets } from '../world/shellBake.ts';
import { buildFeatureChunk } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { pieceOwnerId } from '../../src/canalRecall/buildingFacts.ts';
import { cutWindowProbe } from '../../src/canalRecall/partyWallStoreys.ts';
import { modelCoveredIds } from './modelCovered.ts';
import { ratchet } from '../lib/ratchet.ts';

/** Oostzanerwerf (the Potvisstraat passage), IJburg, the Kinkerbuurt and Slotermeer. */
export const GATE_TILES = ['8414/5380', '8418/5385', '8413/5384', '8411/5383'];

/** The generated houses on a tile with a cut window, and where it is cut. */
export async function cutHouses(tile: string, chain = gameChain()): Promise<Map<string, Set<string>>> {
  const covered = modelCoveredIds(ROOT), features = (await loadTile(tile, chain)).map(r => r.styled) as Feature[], out = new Map<string, Set<string>>();
  cutWindowProbe.sink = (id, side) => { const pand = pieceOwnerId(id).replace(/^NL\.IMBAG\.Pand\./, ''); if (!covered.has(pand)) out.set(pand, (out.get(pand) ?? new Set()).add(side)); };
  try { buildFeatureChunk(features, 'photo', 'walls', shellStreets(ROOT, features), shellProfiles(ROOT), features); } finally { cutWindowProbe.sink = null; }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3), has = (k: string) => process.argv.includes(`--${k}`);
  if (has('before')) (globalThis as { __canalRecallWholeWindows?: boolean }).__canalRecallWholeWindows = false;
  const [shard, of] = (arg('shard') ?? '0/1').split('/').map(Number);
  const all = has('all') ? fs.readdirSync(`${EXTRACT}/building-tiles/14`, { recursive: true }).map(String).filter(f => f.endsWith('.geojson.gz')).map(f => f.replace('.geojson.gz', '')).filter((_, i) => i % of === shard) : null;
  const tiles = all ?? arg('tiles')?.split(',') ?? GATE_TILES, file = fileURLToPath(new URL('./check-cut-house-windows.known.json', import.meta.url));
  const known = (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { houses: {} }) as { note?: string; houses: Record<string, number> }, now: Record<string, number> = {};
  const chain = gameChain(), sides: Record<string, number> = {}, houses = new Set<string>();
  for (const tile of tiles) {
    const t0 = Date.now(), cut = await cutHouses(tile, chain);
    now[tile] = cut.size;
    for (const [pand, where] of cut) { houses.add(pand); for (const w of where) sides[w] = (sides[w] ?? 0) + 1; }
    if (!all) console.log(`${tile}: ${cut.size} houses with a cut window (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
    if (has('each')) for (const [pand, where] of cut) console.log(`  ${pand} ${[...where].join(' ')}`);
  }
  console.log(`${houses.size} houses with a cut window on ${tiles.length} tiles ${JSON.stringify(sides)}`);
  if (has('update')) { for (const [t, n] of Object.entries(now)) known.houses[t] = Math.min(n, known.houses[t] ?? Infinity); fs.writeFileSync(file, `${JSON.stringify(known, null, 1)}\n`); }
  if (!has('before')) {
    const held = Object.fromEntries(Object.entries(known.houses).filter(([t]) => t in now)), left = all ? [] : ratchet(held, now).fails.filter(f => f.kind !== 'new' || now[f.key] > 0);
    for (const f of left) console.log(`FAIL ${f.key}: ${f.why}`);
    if (left.length) process.exitCode = 1;
  }
}
