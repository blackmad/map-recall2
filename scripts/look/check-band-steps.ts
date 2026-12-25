// Pale floor bands that stop or step at a party wall inside one terrace (bandSteps.ts), counted on the walls the game
// itself dresses: buildFeatureChunk's extras pass, per z14 tile. check-band-steps.known.json holds the count per tile
// (scripts/lib/ratchet.ts: it may only fall). The gate runs GATE_TILES; the whole city is a command to run by hand.
//
//   npm run check:band-steps [-- --tiles=8418/5385,… | --all] [--each] [--update]
import '../world/useBrowserMath.ts';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ROOT, EXTRACT, gameChain, loadTile, type Feature } from '../world/pipeline.ts';
import { shellProfiles, shellStreets } from '../world/shellBake.ts';
import { buildFeatureChunk } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { extraUsage } from '../../src/canalRecall/facadeExtras.ts';
import { modelCoveredIds } from './modelCovered.ts';
import { ratchet } from '../lib/ratchet.ts';
import { bandSteps, type BandWall } from './bandSteps.ts';

/** The parts that draw a floor-line band along a whole wall. */
export const BAND_IDS: ReadonlySet<string> = new Set(['floor-cornices', 'string-courses', 'floor-slab-edges', 'ribbon-bands', 'postwar-floor-bands']);
/** IJburg, the Kinkerbuurt, Slotermeer and Buitenveldert: modern, 19th-century and post-war rows. */
export const GATE_TILES = ['8418/5385', '8413/5384', '8411/5383', '8413/5387'];

/** Every street-side wall of a generated house on the tile, with the bands drawn on it. */
export async function bandWalls(tile: string, chain = gameChain()): Promise<BandWall[]> {
  const covered = modelCoveredIds(ROOT), features = (await loadTile(tile, chain)).map(r => r.styled) as Feature[];
  const short = (id: unknown) => String(id).replace(/^.*\./, ''), run = new Map<string, string>();
  for (const f of features) { const r = f.properties.wallRun, id = short(f.properties.id); if (typeof r === 'string' && r && !covered.has(id)) run.set(id, r); }
  const walls: BandWall[] = [];
  // A building's parts are all built before its walls are recorded, so a part goes to the wall it stands on.
  let parts: Array<{ id: string; x: number; y: number; z: number }> = [], recorded = false;
  extraUsage.built = (id, _group, tris) => {
    if (recorded) { parts = []; recorded = false; }
    if (BAND_IDS.has(id)) for (const t of tris) parts.push({ id, x: (t.p[0][0] + t.p[1][0] + t.p[2][0]) / 3, y: (t.p[0][1] + t.p[1][1] + t.p[2][1]) / 3, z: Math.min(t.p[0][2], t.p[1][2], t.p[2][2]) });
  };
  extraUsage.record = (c, used) => {
    recorded = true;
    const r = run.get(short(c.id)), f = c.f, bands: Record<string, number[]> = {};
    if (covered.has(short(c.id)) || f.len <= 2.5 || !c.streetSide) return;
    if (used.some(id => BAND_IDS.has(id))) for (const q of parts) {
      const along = (q.x - f.x0) * f.ux + (q.y - f.y0) * f.uy, out = (q.x - f.x0) * f.nx + (q.y - f.y0) * f.ny;
      if (along > 0 && along < f.len && Math.abs(out) < 0.4) (bands[q.id] ??= []).push(q.z);
    }
    walls.push({ pand: short(c.id), run: r ?? '', x0: f.x0, y0: f.y0, x1: f.x0 + f.ux * f.len, y1: f.y0 + f.uy * f.len, nx: f.nx, ny: f.ny, top: c.top, bands });
  };
  try { buildFeatureChunk(features, 'photo', 'extras', shellStreets(ROOT, features), shellProfiles(ROOT), features); } finally { extraUsage.built = null; extraUsage.record = null; }
  return walls;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3), has = (k: string) => process.argv.includes(`--${k}`);
  const all = has('all') ? fs.readdirSync(`${EXTRACT}/building-tiles/14`, { recursive: true }).map(String).filter(f => f.endsWith('.geojson.gz')).map(f => f.replace('.geojson.gz', '')) : null;
  const tiles = all ?? arg('tiles')?.split(',') ?? GATE_TILES, file = fileURLToPath(new URL('./check-band-steps.known.json', import.meta.url));
  const known = JSON.parse(fs.readFileSync(file, 'utf8')) as { note: string; steps: Record<string, number> }, now: Record<string, number> = {};
  const chain = gameChain();
  let pairs = 0, total = 0;
  for (const tile of tiles) {
    const t0 = Date.now(), r = bandSteps(await bandWalls(tile, chain));
    now[tile] = r.steps.length; pairs += r.pairs; total += r.steps.length;
    console.log(`${tile}: ${r.steps.length} band steps at ${r.pairs} party walls (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
    if (has('each')) for (const s of r.steps) console.log(`  ${s.a} | ${s.b} ${s.band}: ${s.detail}`);
  }
  console.log(`${total} band steps at ${pairs} party walls on ${tiles.length} tiles`);
  if (has('update')) { for (const [t, n] of Object.entries(now)) known.steps[t] = Math.min(n, known.steps[t] ?? Infinity); fs.writeFileSync(file, `${JSON.stringify(known, null, 1)}\n`); }
  const held = Object.fromEntries(Object.entries(known.steps).filter(([t]) => t in now)), left = ratchet(held, now).fails.filter(f => f.kind !== 'new' || now[f.key] > 0);
  for (const f of left) console.log(`FAIL ${f.key}: ${f.why}`);
  if (left.length) process.exitCode = 1;
}
