// The Funenpark's footpaths are laid in five-sided concrete tiles (look/pentagonScan.ts); the paving register only knows tiles.
// Read off the street panoramas of 2020: every path through the lawns between the blocks. The paths the road cells draw level
// with the grass (roadVerges.ts, toothedPaths) are these ones, so the look goes on them. Run after any other build of paving-v1:
//   npx tsx scripts/street-life/lay-pentagons.ts [--check]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { toLocal } from '../../src/canalRecall/ownGround/gameFrame.ts';
import { decodeRoadLine, type RoadCell } from '../../src/canalRecall/ownGround/roadCells.ts';
import { encodeLook, PENTAGON_LOOK, surfaceKey, type PavingCell } from '../../src/canalRecall/paving/looks.ts';

/** The park between the Cruquiuskade and the railway: its south-west and north-east corners. */
const [X0, Y0] = toLocal(4.9275, 52.3676), [X1, Y1] = toLocal(4.9324, 52.3706), CELLS = ['1_-1', '2_-1', '1_0', '2_0'];
const root = 'public/data/extracts/amsterdam', check = process.argv.includes('--check');
let laid = 0, stale = 0;
for (const key of CELLS) {
  const roads = `${root}/roads-v1/cells-v3/${key}.json.gz`, file = `${root}/paving-v1/cells/${key}.json.gz`;
  if (!existsSync(roads) || !existsSync(file)) continue;
  const looks = new Map<number, number[]>();
  for (const s of (JSON.parse(gunzipSync(readFileSync(roads)).toString()) as RoadCell).surfaces) {
    const ring = s.r[0] ? decodeRoadLine(s.r[0]) : [];
    if (!s.f || s.c !== 'foot' || s.k !== 'paving' || ring.length < 3 || !ring.every(([x, y]) => x > X0 && x < X1 && y > Y0 && y < Y1)) continue;
    const k = surfaceKey(ring); looks.set(k, encodeLook(k, PENTAGON_LOOK));
  }
  if (!looks.size) continue;
  laid += looks.size;
  const cell = JSON.parse(gunzipSync(readFileSync(file)).toString()) as PavingCell, own = new Map(cell.looks.map(l => [l[0], String(l)]));
  const changed = [...looks].filter(([k, l]) => own.get(k) !== String(l)).length;
  stale += changed;
  if (changed && !check) writeFileSync(file, gzipSync(JSON.stringify({ ...cell, looks: [...cell.looks.filter(l => !looks.has(l[0])), ...looks.values()] } satisfies PavingCell), { level: 9 }));
}
console.log(`${laid} paths in five-sided tiles, ${stale} ${check ? 'without them' : 'laid now'}`);
if (!laid || (check && stale)) process.exit(1);
