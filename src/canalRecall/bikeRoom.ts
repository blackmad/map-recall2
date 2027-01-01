/**
 * How much pavement lies before a bike shop's wall, measured on the city's map (BGT, the roads-v1 cells): from the wall
 * to the first cycle path, carriageway, parking place, green or water. Bikes stand square to the wall where a bike's
 * length fits (shopProps/layout.ts). scripts/retail-ground/build-bike-room.ts writes a row per wall of every bike shop
 * into shop-templates.json `bikeRoom`; the mesher reads the row of the wall its front is on. Before this the width was
 * the distance to the nearest street centre line less half a lane, which a cycle path along the pavement cut short.
 */
import type { RoadClass } from './ownGround/roadCells.js';

/** A wall's middle (lng, lat) and the metres of pavement before it. */
export type BikeRoomRow = [number, number, number];
/** Pavement is measured this far; more makes no difference to a parked bike. */
export const BIKE_ROOM_MAX_M = 5;
/** The survey's pavement may start this far from the wall (stoops, a wall line that differs from the survey's). */
export const BIKE_ROOM_START_M = 0.8;
/** A row belongs to the front's wall when their middles are this close. */
export const BIKE_ROOM_MATCH_M = 2.5;
const STAND: ReadonlySet<RoadClass> = new Set(['foot', 'pedestrian', 'square', 'berm', 'driveway', 'island']);
const STEP_M = 0.1, STATION_M = 0.5, END_M = 0.4;

export type WallLine = { x0: number; y0: number; x1: number; y1: number; nx: number; ny: number };

/** Metres of pavement from one point of a wall outward, or null where no pavement starts at the wall. */
function roomAt(x: number, y: number, nx: number, ny: number, classAt: (x: number, y: number) => RoadClass | null): number | null {
  const stands = (d: number) => { const c = classAt(x + nx * d, y + ny * d); return c !== null && STAND.has(c); };
  let d = STEP_M;
  while (!stands(d)) if ((d += STEP_M) > BIKE_ROOM_START_M) return null;
  // One missed step is a crack between two polygons, not a kerb.
  while (d < BIKE_ROOM_MAX_M && (stands(d + STEP_M) || stands(d + 2 * STEP_M))) d += STEP_M;
  return Math.min(BIKE_ROOM_MAX_M, d);
}

/** The narrowest pavement along a wall (its ends left out), or null where the survey shows none before most of it. */
export function bikeRoomOf(w: WallLine, classAt: (x: number, y: number) => RoadClass | null): number | null {
  const L = Math.hypot(w.x1 - w.x0, w.y1 - w.y0), n = Math.max(1, Math.round((L - 2 * END_M) / STATION_M));
  const seen: number[] = [];
  for (let i = 0; i <= n; i++) {
    const t = (END_M + ((L - 2 * END_M) * i) / n) / L, d = roomAt(w.x0 + (w.x1 - w.x0) * t, w.y0 + (w.y1 - w.y0) * t, w.nx, w.ny, classAt);
    if (d !== null) seen.push(d);
  }
  return seen.length * 2 > n + 1 ? +Math.min(...seen).toFixed(1) : null;
}

/** The measured pavement before the wall whose middle is `at`, or undefined where none was measured. */
export function bikeRoomFor(rows: readonly BikeRoomRow[] | undefined, at: readonly [number, number]): number | undefined {
  const kx = 111_320 * Math.cos(at[1] * Math.PI / 180);
  let best = BIKE_ROOM_MATCH_M, room: number | undefined;
  for (const [lng, lat, m] of rows ?? []) {
    const d = Math.hypot((lng - at[0]) * kx, (lat - at[1]) * 110_540);
    if (d <= best) { best = d; room = m; }
  }
  return room;
}

export const isBikeRoom = (v: unknown): v is BikeRoomRow[] => Array.isArray(v) && v.every(r => Array.isArray(r) && r.length === 3 && r.every(n => typeof n === 'number'));
