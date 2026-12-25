// Plants, benches and scooters along the fronts, from readings of the city panoramas (lane street-realism, 2026-12-22):
//
//   npx tsx scripts/street-life/build-front-greens.ts [--out dir]
//
// Reads every scripts/street-life/front-greens/*.json. An item is [bearing, model, options]: the compass bearing it is
// seen at from the panorama; it stands at the wall there, or `dist` metres away when it stands free. `turn` degrees off the
// wall's line, `scale`, `paint`. `face` (a compass bearing, with `dist`) sets the direction where no wall says it: hedges.
// A hedge read on the survey's pavement is set back behind it.
// A plant or bench in front of a door the game draws (front-doors.ts) moves beside it, or is left out.
// Something that stands free with no wall behind it faces the camera. Walls are the game's own footprints (building-tiles). Stages to
// artifacts/street-life/staging/front-greens-v1; publishing is a copy after review.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { castWall, encodeGreens, type FrontGreen } from '../../src/canalRecall/frontGreens/extract.ts';
import { GREEN_MODEL_IDS, greenModel, type GreenModelId } from '../../src/canalRecall/frontGreens/models.ts';
import type { CarPaint } from '../../src/canalRecall/parkedCars/extract.ts';
import { fromLocal, toLocal } from '../../src/canalRecall/terraces/extract.ts';
import { moveOffDoors, type Door } from './offDoors.ts';
import { stepOffPaving } from './paved.ts';
import { wallsAt } from './walls.ts';

const o = process.argv.indexOf('--out'), OUT = o > 0 ? process.argv[o + 1] : 'artifacts/street-life/staging/front-greens-v1';
const DIR = 'scripts/street-life/front-greens';
const PROUD_M = 0.24;
const SHRINK = [1, 0.8, 0.6, 0.45] as const;
/** Half a hedge's depth at its own size, and how far the survey's pavement edge may lie behind the one read by eye. */
const HEDGE_HALF_M = 0.4, HEDGE_STEP_M = 3;
type P2 = [number, number];
const doors: Door[] = (JSON.parse(readFileSync('scripts/street-life/front-doors.json', 'utf8')) as { doors: [number, number, number][] }).doors.map(d => ({ at: toLocal(d[0], d[1]) as P2, hw: d[2] }));
/** A model's reach along the wall below the top of a door, in metres at its own size. */
const reach = new Map<GreenModelId, [number, number]>(), reachOf = (id: GreenModelId): [number, number] => {
  let r = reach.get(id);
  if (!r) {
    const p = greenModel(id).positions, xs: number[] = [];
    for (let i = 0; i < p.length; i += 3) if (p[i + 2] < 2.1) xs.push(p[i]);
    reach.set(id, r = [Math.min(...xs), Math.max(...xs)]);
  }
  return r;
};
interface Reading { street: string; panos: { id: string; at: P2; items: [number, GreenModelId, { dist?: number; turn?: number; scale?: number; face?: number; paint?: CarPaint }?][] }[] }

const items: FrontGreen[] = [], seen: { pano: string; model: string; at: P2 }[] = []; let missed = 0, stepped = 0, onPaving = 0, moved = 0, atDoor = 0, smaller = 0;
const standing: { at: P2; half: number }[] = [];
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
    const yaw = Math.atan2(wall.normal[1], wall.normal[0]) - Math.PI / 2 + (opt.turn ?? 0) * Math.PI / 180;
    let scale = opt.scale ?? 1;
    let spot: P2 = [from[0] + dir[0] * d + wall.normal[0] * off, from[1] + dir[1] * d + wall.normal[1] * off];
    if (model !== 'hedge') {
      const [x0, x1] = reachOf(model), here = spot, along = (m: number): P2 => [here[0] + Math.cos(yaw) * m, here[1] + Math.sin(yaw) * m];
      const climbs = model.startsWith('climber');
      // Beside the door there must still be wall behind it, and nothing that already stands there.
      const free = (z: number) => (m: number) => [x0 * z * 0.8, x1 * z * 0.8].every(x => { const q = along(m + x); return (castWall([q[0] + wall.normal[0], q[1] + wall.normal[1]], [-wall.normal[0], -wall.normal[1]], wallsAt(p.at[0], p.at[1]))?.dist ?? Infinity) < 2; })
        && (climbs || standing.every(o => Math.hypot(o.at[0] - along(m)[0], o.at[1] - along(m)[1]) > 0.7 * (o.half + (x1 - x0) * z / 2)));
      let move: number | null = null;
      // A plant between two doors is drawn as small as its piece of wall.
      for (const z of model.startsWith('shrub') || climbs || model === 'bed' ? SHRINK : [1]) {
        move = moveOffDoors({ at: here, yaw, x0: x0 * scale * z, x1: x1 * scale * z }, doors, free(scale * z));
        if (move !== null) { if (z < 1) { smaller++; scale *= z; } break; }
      }
      if (move === null) { atDoor++; if (process.argv.includes('--list')) console.log(`only room at a door: ${p.id} ${bearing} ${model}`); continue; }
      if (move) { moved++; spot = along(move); }
      if (!climbs) standing.push({ at: spot, half: (x1 - x0) * scale / 2 });
    }
    const [lng, lat] = fromLocal(spot[0], spot[1]);
    if (opt.dist && opt.dist > wall.dist) console.log(`behind the wall: ${p.id} ${bearing} ${model} (${wall.dist.toFixed(1)} m)`);
    // One thing seen from two panoramas is written down once.
    const at: P2 = [from[0] + dir[0] * d, from[1] + dir[1] * d], twin = model.startsWith('climber') || model === 'hedge' ? null : seen.find(q => q.pano !== p.id && Math.hypot(q.at[0] - at[0], q.at[1] - at[1]) < 1.2);
    if (twin) console.log(`seen twice? ${p.id} ${bearing} ${model} and ${twin.pano} ${twin.model}`);
    if (!model.startsWith('climber') && model !== 'hedge') seen.push({ pano: p.id, model, at });
    items.push({ model, paint: opt.paint ?? 'black', lng, lat, yaw, scale });
    if (process.argv.includes('--list')) console.log(p.id.slice(-3), bearing, model, wall.dist.toFixed(1), items[items.length - 1].yaw.toFixed(2));
  }
}
mkdirSync(OUT, { recursive: true });
const tiles = encodeGreens(items);
for (const [k, t] of tiles) writeFileSync(`${OUT}/${k}.json`, JSON.stringify(t));
writeFileSync(`${OUT}/index.json`, JSON.stringify({ version: 1, tiles: [...tiles.keys()].sort(), items: items.length, attribution: 'Read from panorama images © Gemeente Amsterdam' }));
console.log(`${items.length} items, ${tiles.size} tiles, ${missed} without a wall; hedges: ${stepped} set back off the pavement, ${onPaving} left out for want of room; doors: ${moved} moved beside one, ${smaller} drawn smaller, ${atDoor} left out`);
