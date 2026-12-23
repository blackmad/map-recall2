// The water under bridges. The map's water polygons stop at some bridges and start again behind them, so `isWater` said
// "land" under 314 of the 1,340 places where a street crosses a named water: a rider sailing under the Wielingenstraat
// bridge was put ashore on it, back on the bike (feedback b1da7fb7). This finds each dry stretch of a waterway's
// centreline with water at both ends and a bridge over it, and gives the channel between them as a polygon. Pure;
// scripts/own-map/under-bridges.ts writes them into overview.json.gz (`underBridges`), engine/waterIndex.ts reads them.
import type { Vec2 } from './frame.js';

export const UNDER = { stepM: 1, maxGapM: 120, maxHalfM: 25, minHalfM: 2, intoM: 1.5 } as const;
type Wet = (x: number, y: number) => boolean;

/** Do segments ab and cd cross? */
export function segmentsCross(a: Vec2, b: Vec2, c: Vec2, d: Vec2): boolean {
  const s = (p: Vec2, q: Vec2, r: Vec2) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  return s(a, b, c) !== s(a, b, d) && s(c, d, a) !== s(c, d, b);
}
/** Points every `step` along a line, both ends included. */
export function walked(line: readonly Vec2[], step: number): Vec2[] {
  const out: Vec2[] = line.length ? [line[0]] : [];
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1], [bx, by] = line[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / step));
    for (let k = 1; k <= n; k++) out.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]);
  }
  return out;
}

/** Bridge segments near a point: the caller's lookup (any superset will do). */
export type BridgesNear = (box: [number, number, number, number]) => Iterable<readonly [Vec2, Vec2]>;

/** Every channel under a bridge that `wet` calls dry, as a ring. Dry stretches with no bridge (a dam, a culvert) stay land. */
export function underBridgeRings(lines: Iterable<readonly Vec2[]>, wet: Wet, bridges: BridgesNear): Vec2[][] {
  const rings: Vec2[][] = [];
  for (const line of lines) {
    const p = walked(line, UNDER.stepM);
    for (let i = 1; i < p.length; i++) {
      if (!wet(...p[i - 1]) || wet(...p[i])) continue;
      let j = i;
      while (j < p.length && !wet(...p[j]) && j - i <= UNDER.maxGapM / UNDER.stepM) j++;
      if (j >= p.length || !wet(...p[j])) { i = j; continue; }
      const gap = p.slice(i - 1, j + 1);
      i = j;
      if (!crossed(gap, bridges)) continue;
      rings.push(channel(gap, wet));
    }
  }
  return rings;
}
function crossed(gap: readonly Vec2[], bridges: BridgesNear): boolean {
  const xs = gap.map(q => q[0]), ys = gap.map(q => q[1]);
  for (const [c, d] of bridges([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)])) for (let k = 1; k < gap.length; k++) if (segmentsCross(gap[k - 1], gap[k], c, d)) return true;
  return false;
}
/** The gap widened to the channel: each side as wide as the water beside that end, evenly from one end to the other. */
function channel(gap: readonly Vec2[], wet: Wet): Vec2[] {
  const dir = (k: number): Vec2 => { const a = gap[Math.max(0, k - 2)], b = gap[Math.min(gap.length - 1, k + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const half = (k: number, back: 1 | -1, side: 1 | -1) => {
    const [dx, dy] = dir(k), x = gap[k][0] + back * dx * UNDER.intoM, y = gap[k][1] + back * dy * UNDER.intoM;
    let w = 0;
    while (w < UNDER.maxHalfM && wet(x - side * dy * (w + 0.5), y + side * dx * (w + 0.5))) w += 0.5;
    return Math.max(UNDER.minHalfM, w);
  };
  const n = gap.length - 1, L0 = half(0, -1, 1), L1 = half(n, 1, 1), R0 = half(0, -1, -1), R1 = half(n, 1, -1);
  const edge = (side: 1 | -1, a: number, b: number) => gap.map((q, k): Vec2 => { const [dx, dy] = dir(k), w = side * (a + ((b - a) * k) / n); return [q[0] - dy * w, q[1] + dx * w]; }).filter((_, k) => k % 6 === 0 || k === n);
  return [...edge(1, L0, L1), ...edge(-1, R0, R1).reverse()];
}
