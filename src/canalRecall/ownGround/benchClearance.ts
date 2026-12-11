// Park benches clear of the walls, fences and hedges they were mapped on (pure; lane street-fixes-20261211).
//
// Feedback 9a4d3e2c (2026-12-11, Wilhelminastraat by the Brede School De Kinkerbuurt, 52.36277 N 4.86783 E): "benches
// smashing into some other piece of street furniture". The parks-v1 cell -3_-1 carries an octagonal brick planter as a
// `wall` ring (twice: the same ring from two sources) and ten OSM benches whose points are the ring's own vertices: the
// mappers put each bench on the planter's edge, where the real ones stand with their backs to it. buildParks drew each
// bench centred on the wall line, so seat and back ran through the 0.75 m wall.
//
// The rule (`?benchClear=1`, GROUND_TRIALS): a bench closer than BENCH_CLEAR_M to a wall, fence or hedge line (or a
// hedge block's edge, or inside one) moves out along the line's normal to BENCH_CLEAR_M, to the open side (outside a
// closed ring; for an open line the side it already stood on), and turns its back to the line. Duplicate lines (the
// same kind over the same vertices, either direction) are drawn once. A bench clear of every line is untouched, so a
// cell without such a bench builds byte-identical.

import type { Vec2 } from './surface.js';

/** Bench centre to the line it backs onto: the wall's half width (0.3 m strip, the cap 1.15 x) plus the bench's back (0.24 m + 0.025 m) and a hand's gap. */
export const BENCH_CLEAR_M = 0.5;
/** Rounds of push-out (a bench at a ring's corner is cleared of both sides in two). */
const ROUNDS = 4;

export interface BenchPoint { p: Vec2; a: number }
/** A line a bench must keep clear of; `closed` rings have an inside. */
export interface ClearLine { pts: readonly Vec2[]; closed: boolean }

function nearestOn(line: readonly Vec2[], x: number, y: number): { d: number; q: Vec2; nx: number; ny: number } {
  let best = { d: Infinity, q: [x, y] as Vec2, nx: 0, ny: 0 };
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1], [bx, by] = line[i], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    if (l2 < 1e-6) continue;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)), qx = ax + t * dx, qy = ay + t * dy, d = Math.hypot(x - qx, y - qy);
    if (d < best.d - 1e-9) {
      // Off a segment's end the way out is radial from the vertex; along it (or on it) the segment's normal.
      const l = Math.sqrt(l2), end = (t === 0 || t === 1) && d > 1e-6;
      best = { d, q: [qx, qy], nx: end ? (x - qx) / d : -dy / l, ny: end ? (y - qy) / d : dx / l };
    }
  }
  return best;
}

function inRing(ring: readonly Vec2[], x: number, y: number): boolean {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

/**
 * The benches moved clear of `lines` (same order and count; an untouched bench is the same object). The push
 * direction is the segment normal toward the open side (outside a closed ring); a bench on an open line keeps its
 * side, or goes to the side its sitter faces when exactly on it. Its facing becomes the push direction (back to the line).
 */
export function clearBenches(benches: readonly BenchPoint[], lines: readonly ClearLine[], clear = BENCH_CLEAR_M): BenchPoint[] {
  if (!lines.length) return benches.slice();
  return benches.map(b => {
    let [x, y] = b.p, a = b.a, moved = false;
    for (let round = 0; round < ROUNDS; round++) {
      let hit: { d: number; q: Vec2; nx: number; ny: number; line: ClearLine; inside: boolean } | null = null;
      for (const line of lines) {
        if (line.pts.length < 2) continue;
        const n = nearestOn(line.pts, x, y), inside = line.closed && n.d > 1e-6 && inRing(line.pts, x, y);
        if (!inside && n.d >= clear - 1e-6) continue;
        // Inside a closed ring first (however far its edge), then the nearest line.
        if (!hit || (inside && !hit.inside) || (inside === hit.inside && n.d < hit.d)) hit = { ...n, line, inside };
      }
      if (!hit) break;
      let sx = hit.nx, sy = hit.ny;
      if (hit.line.closed) {
        // The open side: outside the ring.
        if (hit.inside || inRing(hit.line.pts, hit.q[0] + sx * 0.05, hit.q[1] + sy * 0.05)) {
          if (hit.inside && hit.d > 1e-6) { sx = (hit.q[0] - x) / hit.d; sy = (hit.q[1] - y) / hit.d; } else { sx = -sx; sy = -sy; }
          if (inRing(hit.line.pts, hit.q[0] + sx * 0.05, hit.q[1] + sy * 0.05)) { sx = -sx; sy = -sy; }
        }
      } else {
        const side = (x - hit.q[0]) * sx + (y - hit.q[1]) * sy;
        const ref = Math.abs(side) > 1e-6 ? side : Math.cos(a) * sx + Math.sin(a) * sy;
        if (ref < 0) { sx = -sx; sy = -sy; }
      }
      x = hit.q[0] + sx * clear; y = hit.q[1] + sy * clear; a = Math.atan2(sy, sx); moved = true;
    }
    return moved ? { p: [x, y] as Vec2, a } : b;
  });
}

/** Lines of one kind over the same vertices (either direction, any start on a ring), to 0.1 m: index of the first. */
export function duplicateLines(lines: readonly { k: string; pts: readonly Vec2[] }[]): Set<number> {
  const seen = new Map<string, number>(), dup = new Set<number>();
  lines.forEach((l, i) => {
    const keyPts = l.pts.map(([x, y]) => `${Math.round(x * 10)},${Math.round(y * 10)}`);
    const closed = keyPts.length > 2 && keyPts[0] === keyPts[keyPts.length - 1];
    const body = closed ? keyPts.slice(0, -1) : keyPts;
    const key = `${l.k}|${closed ? 'ring' : 'line'}|${[...body].sort().join(';')}`;
    if (seen.has(key)) dup.add(i); else seen.set(key, i);
  });
  return dup;
}
