// Plants, benches and scooters along the fronts, from readings of the city panoramas (lane street-realism, 2026-12-22):
//
//   npx tsx scripts/street-life/build-front-greens.ts [--out dir]
//
// Reads every scripts/street-life/front-greens/*.json. An item is [bearing, model, options]: the compass bearing it is
// seen at from the panorama; it stands at the wall there, or `dist` metres away when it stands free. `turn` degrees off the
// wall's line, `scale`, `paint`. `face` (a compass bearing, with `dist`) sets the direction where no wall says it: hedges.
// A hedge read on the survey's pavement is set back behind it.
// Something that stands free with no wall behind it faces the camera. Walls are the game's own footprints (building-tiles). Stages to
// artifacts/street-life/staging/front-greens-v1; publishing is a copy after review.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { castWall, encodeGreens, type FrontGreen } from '../../src/canalRecall/frontGreens/extract.ts';
import { GREEN_MODEL_IDS, type GreenModelId } from '../../src/canalRecall/frontGreens/models.ts';
import type { CarPaint } from '../../src/canalRecall/parkedCars/extract.ts';
import { fromLocal, toLocal } from '../../src/canalRecall/terraces/extract.ts';
import { stepOffPaving } from './paved.ts';
import { wallsAt } from './walls.ts';

const o = process.argv.indexOf('--out'), OUT = o > 0 ? process.argv[o + 1] : 'artifacts/street-life/staging/front-greens-v1';
const DIR = 'scripts/street-life/front-greens';
const PROUD_M = 0.24;
/** Half a hedge's depth at its own size, and how far the survey's pavement edge may lie behind the one read by eye. */
const HEDGE_HALF_M = 0.4, HEDGE_STEP_M = 3;
type P2 = [number, number];
interface Reading { street: string; panos: { id: string; at: P2; items: [number, GreenModelId, { dist?: number; turn?: number; scale?: number; face?: number; paint?: CarPaint }?][] }[] }

const items: FrontGreen[] = [], seen: { pano: string; model: string; at: P2 }[] = []; let missed = 0, stepped = 0, onPaving = 0;
for (const f of readdirSync(DIR).filter(n => n.endsWith('.json')).sort()) {
  const reading = JSON.parse(readFileSync(`${DIR}/${f}`, 'utf8')) as Reading;
  for (const p of reading.panos) for (const [bearing, model, opt = {}] of p.items) {
    if (!GREEN_MODEL_IDS.includes(model)) throw new Error(`${f}: no model ${model}`);
    const face = opt.face === undefined || !opt.dist ? null : opt.face * Math.PI / 180;
    const from = toLocal(p.at[0], p.at[1]) as P2, t = bearing * Math.PI / 180, dir: P2 = [Math.sin(t), Math.cos(t)], met = castWall(from, dir, wallsAt(p.at[0], p.at[1])), wall = face === null ? met ?? (opt.dist ? { dist: Infinity, normal: [-dir[0], -dir[1]] as P2 } : null) : { dist: met?.dist ?? Infinity, normal: [Math.sin(face), Math.cos(face)] as P2 };
    if (!wall) { missed++; console.log(`no wall: ${p.id} ${bearing} ${model}`); continue; }
    // Models have +y off the wall, so +x is the normal turned a quarter clockwise.
    // The drawn wall stands proud of its footprint; the climber's own shape already allows for it.
    const d = opt.dist ?? wall.dist;
    let off = opt.dist || model.startsWith('climber') ? 0 : PROUD_M;
    if (model === 'hedge') {
      // A hedge edges a garden: it stands behind the pavement as the survey draws it, and never inside a wall.
      const at: P2 = [from[0] + dir[0] * d, from[1] + dir[1] * d], back: P2 = [-wall.normal[0], -wall.normal[1]], half = HEDGE_HALF_M * (opt.scale ?? 1);
      const step = stepOffPaving(at, back, half, HEDGE_STEP_M), room = castWall(at, back, wallsAt(p.at[0], p.at[1]))?.dist ?? Infinity;
      if (step === null || step + half > room) { onPaving++; continue; }
      if (step) stepped++;
      off = -step;
    }
    const [lng, lat] = fromLocal(from[0] + dir[0] * d + wall.normal[0] * off, from[1] + dir[1] * d + wall.normal[1] * off);
    if (opt.dist && opt.dist > wall.dist) console.log(`behind the wall: ${p.id} ${bearing} ${model} (${wall.dist.toFixed(1)} m)`);
    // One thing seen from two panoramas is written down once.
    const at: P2 = [from[0] + dir[0] * d, from[1] + dir[1] * d], twin = model.startsWith('climber') || model === 'hedge' ? null : seen.find(q => q.pano !== p.id && Math.hypot(q.at[0] - at[0], q.at[1] - at[1]) < 1.2);
    if (twin) console.log(`seen twice? ${p.id} ${bearing} ${model} and ${twin.pano} ${twin.model}`);
    if (!model.startsWith('climber') && model !== 'hedge') seen.push({ pano: p.id, model, at });
    items.push({ model, paint: opt.paint ?? 'black', lng, lat, yaw: Math.atan2(wall.normal[1], wall.normal[0]) - Math.PI / 2 + (opt.turn ?? 0) * Math.PI / 180, scale: opt.scale ?? 1 });
    if (process.argv.includes('--list')) console.log(p.id.slice(-3), bearing, model, wall.dist.toFixed(1), items[items.length - 1].yaw.toFixed(2));
  }
}
mkdirSync(OUT, { recursive: true });
const tiles = encodeGreens(items);
for (const [k, t] of tiles) writeFileSync(`${OUT}/${k}.json`, JSON.stringify(t));
writeFileSync(`${OUT}/index.json`, JSON.stringify({ version: 1, tiles: [...tiles.keys()].sort(), items: items.length, attribution: 'Read from panorama images © Gemeente Amsterdam' }));
console.log(`${items.length} items, ${tiles.size} tiles, ${missed} without a wall; hedges: ${stepped} set back off the pavement, ${onPaving} left out for want of room`);
