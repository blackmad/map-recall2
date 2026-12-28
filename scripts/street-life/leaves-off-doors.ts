// Takes the leaves off house doors that moved after the plants were read, in the published front-leaves-v1:
//
//   npx tsx scripts/street-life/front-doors.ts --masks && npx tsx scripts/street-life/leaves-off-doors.ts <places.json>
//
// places.json: [lng, lat, reach in metres][], the fronts whose doors moved; every other front stays as it is, byte for byte.
// A full build (build-front-leaves.ts) also moves a plant aside; it needs the readings of the whole city. Doors of custom
// models, block faces and shop fronts are not in front-doors-city.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { decodeLeaves, type LeafTile } from '../../src/canalRecall/frontGreens/leaves.ts';
import { toLocal } from '../../src/canalRecall/terraces/extract.ts';

const LEAVES = 'public/data/extracts/amsterdam/front-leaves-v1', DOORS = 'artifacts/street-life/front-doors-city';
/** Leaves below this cover a door; a tuft is about 0.35 m from its middle to its edge along the wall, and stands this far off it. */
const DOOR_TOP_M = 2.25, TUFT_M = 0.15, OFF_M = 0.8, BIN_M = 12;
type Spot = { x: number; y: number; r: number };
const near = (spots: readonly Spot[]) => {
  const bins = new Map<string, Spot[]>();
  for (const s of spots) { const k = `${Math.floor(s.x / BIN_M)},${Math.floor(s.y / BIN_M)}`; (bins.get(k) ?? bins.set(k, []).get(k)!).push(s); }
  return (x: number, y: number): Spot[] => [-1, 0, 1].flatMap(i => [-1, 0, 1].flatMap(j => bins.get(`${Math.floor(x / BIN_M) + i},${Math.floor(y / BIN_M) + j}`) ?? []));
};
const spot = ([lng, lat, r]: readonly number[]): Spot => { const [x, y] = toLocal(lng, lat); return { x, y, r }; };
const json = (file: string) => JSON.parse(readFileSync(file, 'utf8'));
const places = near((json(process.argv[2]) as number[][]).map(spot));
const doors = near(readdirSync(DOORS).flatMap(f => (json(`${DOORS}/${f}`).doors as number[][]).map(spot)));

let taken = 0; const cleared = new Set<Spot>();
for (const name of readdirSync(LEAVES).filter(f => f.startsWith('pack-'))) {
  const pack = json(`${LEAVES}/${name}`) as { tiles: Record<string, LeafTile> }; let changed = false;
  for (const [key, tile] of Object.entries(pack.tiles)) {
    tile.fronts = tile.fronts.flatMap(front => {
      const yaw = front[2] * Math.PI / 1800, dx = Math.cos(yaw), dy = Math.sin(yaw), bytes = Buffer.from(front[3], 'base64');
      const keep = decodeLeaves(key, { version: 1, fronts: [front] }).map(leaf => {
        const [x, y] = toLocal(leaf.lng, leaf.lat);
        if (leaf.z > DOOR_TOP_M || !places(x, y).some(p => Math.hypot(p.x - x, p.y - y) < p.r)) return true;
        const door = doors(x, y).find(d => Math.abs((d.x - x) * dx + (d.y - y) * dy) < d.r + TUFT_M && Math.abs((d.y - y) * dx - (d.x - x) * dy) < OFF_M);
        if (door) cleared.add(door);
        return !door;
      });
      if (keep.every(Boolean)) return [front];
      changed = true; taken += keep.filter(k => !k).length;
      const left = bytes.filter((_, i) => keep[Math.floor(i / 3)]);
      return left.length ? [[front[0], front[1], front[2], left.toString('base64')]] as LeafTile['fronts'] : [];
    });
  }
  if (changed) writeFileSync(`${LEAVES}/${name}`, JSON.stringify(pack));
}
console.log(`${taken} leaf tufts off ${cleared.size} doors`);
