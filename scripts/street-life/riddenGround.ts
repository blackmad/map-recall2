// What is ridden on near a place, from the game's road cells: carriageways and cycle paths (lane street-realism, 2026-12-23).
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { decodeRoadCell } from '../../src/canalRecall/ownGround/roadCells.ts';

export type P2 = readonly [number, number];
const ROADS = 'public/data/extracts/amsterdam/roads-v1/cells-v3', CELL = 1000;
const cells = new Map<string, { rings: P2[][]; box: number[] }[]>();
function riddenIn(key: string): { rings: P2[][]; box: number[] }[] {
  let l = cells.get(key); if (l) return l;
  const f = `${ROADS}/${key}.json.gz`;
  l = (existsSync(f) ? decodeRoadCell(JSON.parse(gunzipSync(readFileSync(f)).toString())).surfaces : []).filter(s => s?.rings[0]?.length && (s.c === 'carriage' || s.c === 'cycle')).map(s => { const xs = s.rings[0].map(p => p[0]), ys = s.rings[0].map(p => p[1]); return { rings: s.rings as unknown as P2[][], box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }; });
  cells.set(key, l); return l;
}
/** The surfaces ridden on within `reach` metres of (x, y), by their boxes. */
export const riddenNear = (x: number, y: number, reach: number): P2[][][] => [...new Set([-reach, reach].flatMap(u => [-reach, reach].map(v => `${Math.floor((x + u) / CELL)}_${Math.floor((y + v) / CELL)}`)))].flatMap(riddenIn).filter(({ box: b }) => x > b[0] - reach && x < b[2] + reach && y > b[1] - reach && y < b[3] + reach).map(r => r.rings);
/** The way to the nearest edge of a road and how far, radians ccw from east; null when there is none within `reach`. */
export function toRoad(p: P2, ridden: readonly P2[][][], reach: number): { angle: number; d: number } | null {
  let best: { angle: number; d: number } | null = null;
  for (const r of ridden) for (const g of r) for (let i = 0, j = g.length - 1; i < g.length; j = i++) { const ex = g[i][0] - g[j][0], ey = g[i][1] - g[j][1], l = ex * ex + ey * ey; if (l < 1e-6) continue; const t = Math.max(0, Math.min(1, ((p[0] - g[j][0]) * ex + (p[1] - g[j][1]) * ey) / l)), dx = g[j][0] + ex * t - p[0], dy = g[j][1] + ey * t - p[1], d = Math.hypot(dx, dy); if (d > 0.01 && d < (best?.d ?? reach)) best = { angle: Math.atan2(dy, dx), d }; }
  return best;
}
