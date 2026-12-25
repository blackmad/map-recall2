// Containers off the road (note b82e5627 "why are these in the road?"): the register gives a point per container, good to a
// metre or so, and a plate 1.7 m long round it often hung over the kerb or lay on the cycle path. A row moves sideways as
// one, by the least that takes every plate off the road; what the survey itself puts in a road stays where it is.

/** Half a floor plate, metres (streetFurniture/models.ts: 1.55 x 1.55 m). */
export const PLATE_HALF_M = 0.78;
/** Rows move at most this far, in steps of STEP_M. */
export const MAX_SHIFT_M = 2, STEP_M = 0.1;
/** A plate on a strip too narrow for it (0.95 m of paving between a cycle path and the parking) may go on to the next paving. */
export const MAX_OWN_SHIFT_M = 3;

export interface PlatePoint { x: number; y: number }
/** True where a rider or a car goes (carriageway, parking bay, cycle path). */
export type OnRoad = (x: number, y: number) => boolean;

/** How many of a plate's nine points (corners, edge middles, centre) are on the road; `u` is the unit row axis. */
export function roadPoints(p: PlatePoint, u: readonly [number, number], onRoad: OnRoad, half = PLATE_HALF_M): number {
  let n = 0;
  for (const a of [-half, 0, half]) for (const b of [-half, 0, half]) if (onRoad(p.x + u[0] * a - u[1] * b, p.y + u[1] * a + u[0] * b)) n++;
  return n;
}

/** The shift (metres, across the row) that leaves the fewest plate points on the road; the smallest of equals, 0 when clear. */
export function rowShift(row: readonly PlatePoint[], u: readonly [number, number], onRoad: OnRoad, max = MAX_SHIFT_M): number {
  const count = (s: number) => row.reduce((n, p) => n + roadPoints({ x: p.x - u[1] * s, y: p.y + u[0] * s }, u, onRoad), 0);
  let best = 0, least = count(0);
  const start = least;
  for (let k = 1; least > 0 && k * STEP_M <= max + 1e-9; k++) for (const s of [k * STEP_M, -k * STEP_M]) {
    const n = count(s);
    if (n < least) { least = n; best = s; }
  }
  // Half a job (from one wrong side to the other) is not worth a move.
  return least <= start / 3 ? best : 0;
}

/** Each plate's shift: the row's own, and where that leaves a plate on the road, its own on top (two strips of paving side by side). */
export function plateShifts(row: readonly PlatePoint[], u: readonly [number, number], onRoad: OnRoad): { shift: number; own: boolean }[] {
  const s = rowShift(row, u, onRoad), at = (p: PlatePoint, d: number) => ({ x: p.x - u[1] * d, y: p.y + u[0] * d });
  return row.map(p => {
    if (!roadPoints(at(p, s), u, onRoad)) return { shift: s, own: false };
    const own = rowShift([p], u, onRoad, MAX_OWN_SHIFT_M);
    return roadPoints(at(p, own), u, onRoad) < roadPoints(at(p, s), u, onRoad) ? { shift: own, own: true } : { shift: s, own: false };
  });
}

/** A plate that moved on its own leaves its cluster's line (placement.ts alignContainerRows would put it back), but keeps the cluster's name before the mark. */
export const OWN_ROW_MARK = '~';
export const clusterName = (cluster: string): string => cluster.split(OWN_ROW_MARK)[0];

export interface RowPlacement { u: [number, number]; shifts: { shift: number; own: boolean }[]; onRoadPoints: number }

/**
 * The row's axis and shifts: along `u` (the register's), unless it stands on the road there and does better along the
 * kerb beside it. A cluster's axis is the line through its containers, and two of them on two strips make it a diagonal.
 */
export function placeRow(row: readonly PlatePoint[], u: [number, number], kerb: [number, number] | null, onRoad: OnRoad): RowPlacement {
  const along = (axis: [number, number]): RowPlacement => {
    const shifts = plateShifts(row, axis, onRoad);
    return { u: axis, shifts, onRoadPoints: row.reduce((n, p, i) => n + roadPoints({ x: p.x - axis[1] * shifts[i].shift, y: p.y + axis[0] * shifts[i].shift }, axis, onRoad), 0) };
  };
  const own = along(u);
  if (!kerb || !row.some(p => roadPoints(p, u, onRoad))) return own;
  const turned = along(kerb);
  return turned.onRoadPoints < own.onRoadPoints ? turned : own;
}
