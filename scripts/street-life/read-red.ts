// Cycle paths seen to be red on the street or aerial photos (scripts/own-ground/cycle-paths-read-red.json) keep their red:
// the register's colour, or a dark spot on the photo, would lay grey asphalt over them. build-paving.ts asks this file while
// it merges; run by itself it takes those looks out of the installed extract:
//   npx tsx scripts/street-life/read-red.ts
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { toLocal } from '../../src/canalRecall/ownGround/gameFrame.ts';
import { inRings } from '../../src/canalRecall/ownGround/parks.ts';
import { decodeRoadCell, type RoadCell } from '../../src/canalRecall/ownGround/roadCells.ts';
import { BONDS, surfaceKey, type PavingCell } from '../../src/canalRecall/paving/looks.ts';

const LIST = JSON.parse(readFileSync(new URL('../own-ground/cycle-paths-read-red.json', import.meta.url), 'utf8')) as Record<'street' | 'aerial' | 'road', [number, number][]>;
const POINTS = [...LIST.street, ...LIST.aerial, ...LIST.road].map(([lat, lng]) => toLocal(lng, lat));

/** The keys (surfaceKey) of a cell's surfaces drawn red that hold a point read as red. */
export function readRedKeys(surfaces: readonly { k: string; rings: Parameters<typeof inRings>[0] }[], points: readonly (readonly [number, number])[] = POINTS): Set<number> {
  const out = new Set<number>();
  for (const s of surfaces) if (s?.k === 'cycle' && s.rings[0]?.length && points.some(([x, y]) => inRings(s.rings, x, y))) out.add(surfaceKey(s.rings[0]));
  return out;
}

/** The looks without the grey asphalt on those surfaces. */
export const withoutGrey = (looks: readonly number[][], red: ReadonlySet<number>): number[][] => looks.filter(l => !(red.has(l[0]) && BONDS[l[5]] === 'asphalt'));

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = 'public/data/extracts/amsterdam';
  let gone = 0;
  for (const f of readdirSync(`${root}/roads-v1/cells-v3`)) {
    const file = `${root}/paving-v1/cells/${f}`;
    if (!existsSync(file)) continue;
    const red = readRedKeys(decodeRoadCell(JSON.parse(gunzipSync(readFileSync(`${root}/roads-v1/cells-v3/${f}`)).toString()) as RoadCell).surfaces as unknown as Parameters<typeof readRedKeys>[0]);
    if (!red.size) continue;
    const cell = JSON.parse(gunzipSync(readFileSync(file)).toString()) as PavingCell, looks = withoutGrey(cell.looks, red);
    if (looks.length === cell.looks.length) continue;
    gone += cell.looks.length - looks.length;
    writeFileSync(file, gzipSync(JSON.stringify({ ...cell, looks } satisfies PavingCell), { level: 9 }));
  }
  console.log(`${gone} looks of grey asphalt taken off cycle paths read as red`);
}
