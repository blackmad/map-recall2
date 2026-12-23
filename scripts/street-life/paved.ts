// Where people walk and ride: what stands in a garden (hedges) must not be placed there.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { decodeRoadCell } from '../../src/canalRecall/ownGround/roadCells.ts';

type P2 = [number, number];
type Surface = ReturnType<typeof decodeRoadCell>['surfaces'][number];
const ROADS = 'public/data/extracts/amsterdam/roads-v1/cells-v3', CELL = 1000, STEP = 0.1;
const cells = new Map<string, { s: Surface; box: [number, number, number, number] }[]>();

const cell = (key: string) => {
  let c = cells.get(key);
  if (!c) {
    const f = `${ROADS}/${key}.json.gz`;
    c = (existsSync(f) ? decodeRoadCell(JSON.parse(gunzipSync(readFileSync(f)).toString())).surfaces : []).filter(s => s?.rings[0]?.length && s.c !== 'verge' && s.c !== 'square').map(s => {
      const xs = s.rings[0].map(p => p[0]), ys = s.rings[0].map(p => p[1]);
      return { s, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
    });
    cells.set(key, c);
  }
  return c;
};

/** Is this point (local metres) on a road, cycle path, bay or pavement? Verges and yards are not paving a hedge may not stand on. */
export const isPaved = (x: number, y: number) => cell(`${Math.floor(x / CELL)}_${Math.floor(y / CELL)}`).some(({ s, box }) => {
  if (x < box[0] || y < box[1] || x > box[2] || y > box[3]) return false;
  let odd = false;
  for (const g of s.rings) for (let i = 0, j = g.length - 1; i < g.length; j = i++) if (g[i][1] > y !== g[j][1] > y && x < (g[j][0] - g[i][0]) * (y - g[i][1]) / (g[j][1] - g[i][1]) + g[i][0]) odd = !odd;
  return odd;
});

/** How far a thing `half` metres deep must step along `back` to stand off the paving; null when `most` metres is not enough. */
export function stepOffPaving(at: P2, back: P2, half: number, most: number, paved = isPaved): number | null {
  for (let m = 0; m <= most + 1e-9; m += STEP) if (![-half, 0, half].some(d => paved(at[0] + back[0] * (m + d), at[1] + back[1] * (m + d)))) return +m.toFixed(2);
  return null;
}
