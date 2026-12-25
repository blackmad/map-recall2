// Flat fronts the register files as short pieces with tiny steps between them (pure).
//
// BAG draws some canal-house fronts as pieces of 0.4 to 1.9 m that step 7 to 13 cm out and back where a pilaster or a
// drainpipe was measured. Every step turns 90 degrees and ends the wall run (threeBuildingMesh wallRuns), so each piece is
// judged alone, is too narrow for a window, and the whole front draws as blank brick (Prinsengracht 126 and 114, pands
// 0363100012174969 and 0363100012169253, David's photo of 25 December 2026). Such a front is drawn as the straight line
// it is. A front with one piece wide enough for a window of its own keeps its steps: merging those lost a blind on 136-138
// (bentFrontFacets.ts mergeSteppedRuns).
import { ringCrossesItself } from './jaggedCurves.js';

type P = readonly [number, number];

/** Every piece is shorter than this: a longer one holds its own window. */
export const JOG_PIECE_M = 2.4;
/** The front runs at least this far, end to end. */
export const JOG_FRONT_MIN_M = 3;
/** No vertex lies further than this from the straight line: the outline moves by no more. */
export const JOG_MAX_OFF_M = 0.2;
/** A step turns at least this much; gentler joints never end a wall run (threeBuildingMesh RUN_TURN_DEG). */
export const JOG_BREAK_DEG = 25;
/** Two steps at least: one is where two houses meet. */
export const JOG_MIN_BREAKS = 2;
/** A vertex this close to a neighbour's outline stays: moving it would open a gap in the party wall. */
export const JOG_HELD_M = 0.05;

const DEG = 180 / Math.PI;

/** Whether the open chain is one flat front filed with steps, so that its two ends say all there is to draw. */
export function isJoggedFront(pts: readonly P[]): boolean {
  const n = pts.length;
  if (n < 4) return false;
  const [ax, ay] = pts[0], ux = pts[n - 1][0] - ax, uy = pts[n - 1][1] - ay, length = Math.hypot(ux, uy);
  if (length < JOG_FRONT_MIN_M) return false;
  let breaks = 0;
  for (let i = 1; i < n; i++) {
    const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1];
    if (Math.hypot(dx, dy) >= JOG_PIECE_M) return false;
    if (Math.abs((pts[i][0] - ax) * uy - (pts[i][1] - ay) * ux) / length > JOG_MAX_OFF_M) return false;
    if (i + 1 < n) {
      const ex = pts[i + 1][0] - pts[i][0], ey = pts[i + 1][1] - pts[i][1];
      if (Math.abs(Math.atan2(dx * ey - dy * ex, dx * ex + dy * ey)) * DEG >= JOG_BREAK_DEG) breaks++;
    }
  }
  return breaks >= JOG_MIN_BREAKS;
}

/** A closed ring in metres with its jogged fronts drawn straight; the same array when it has none. `held` vertices stay. */
export function straightenJoggedRing(ring: readonly P[], held?: (p: P) => boolean): readonly P[] {
  const last = ring.length - 1;
  if (last < 6 || ring[0][0] !== ring[last][0] || ring[0][1] !== ring[last][1]) return ring;
  const pts = ring.slice(0, -1), n = pts.length;
  const long = pts.findIndex((p, i) => Math.hypot(pts[(i + 1) % n][0] - p[0], pts[(i + 1) % n][1] - p[1]) >= JOG_PIECE_M);
  if (long < 0) return ring; // short pieces all the way round: a kiosk or a shed
  // From the end of a long wall, so no front is cut by where the ring starts.
  const at = (k: number) => pts[(long + 1 + k) % n];
  const out: P[] = []; let changed = false;
  for (let k = 0; k < n;) {
    let end = 0;
    for (let j = n - 1; j >= k + 3 && !end; j--) {
      const chain = Array.from({ length: j - k + 1 }, (_, i) => at(k + i));
      if (isJoggedFront(chain) && !(held && chain.slice(1, -1).some(held))) end = j;
    }
    out.push(at(k));
    if (end) { changed = true; k = end; } else k++;
  }
  if (!changed) return ring;
  const loop = [...out, out[0]];
  return loop.length < 4 || ringCrossesItself(loop) ? ring : loop;
}

const M_PER_DEG_LAT = 111_320;

/** The same over a pand's polygons in degrees: outer rings only, kept points exactly as filed. */
export function straightenJoggedPolygons(polygons: number[][][][], neighbours: () => readonly number[][][][][] = () => []): number[][][][] {
  let changed = false;
  const out = polygons.map(polygon => {
    const ring = polygon[0];
    if (!ring || ring.length < 7) return polygon;
    const [lng0, lat0] = ring[0], kx = M_PER_DEG_LAT * Math.cos(lat0 * Math.PI / 180), source = new Map<P, number[]>();
    const toMetres = (p: number[]): P => [(p[0] - lng0) * kx, (p[1] - lat0) * M_PER_DEG_LAT];
    const metres = ring.map(p => { const m = toMetres(p); source.set(m, p); return m; });
    // Only a ring with a jogged front pays for its neighbours.
    if (straightenJoggedRing(metres) === metres) return polygon;
    const near = neighbours().flatMap(q => q.flatMap(poly => poly.map(r => r.map(toMetres))));
    const straight = straightenJoggedRing(metres, p => near.some(r => onRing(r, p)));
    if (straight === metres) return polygon;
    changed = true;
    return [straight.map(m => source.get(m)!), ...polygon.slice(1)];
  });
  return changed ? out : polygons;
}

function onRing(ring: readonly P[], p: P): boolean {
  for (let i = 0; i + 1 < ring.length; i++) {
    const [x, y] = ring[i], dx = ring[i + 1][0] - x, dy = ring[i + 1][1] - y, l2 = dx * dx + dy * dy;
    const t = l2 ? Math.max(0, Math.min(1, ((p[0] - x) * dx + (p[1] - y) * dy) / l2)) : 0;
    if (Math.hypot(p[0] - x - dx * t, p[1] - y - dy * t) < JOG_HELD_M) return true;
  }
  return false;
}
