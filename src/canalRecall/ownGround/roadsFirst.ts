// Roads first (lane roads-first 2026-11-30). David: "I really want us to page in the road faster, it really seems like
// that should be easier than buildings"; earlier "roads take a while to pop in and I see water first".
//
// A ground cell draws only once its whole build installs: the cell and its 3x3 neighbourhood's relief, OSM, roads,
// water, parks, decks and cuts loaded and planned in a ground worker, ~1-4 s of worker time a cell, one cell per worker
// at a time. Until then the view shows the flat overview (or, from the air, a far block whose streets the budget
// thinned). A stand-in is the far ring's build of that one cell's streets (farRing.ts buildFarBlock `streetsOnly`):
// every street and cycle path as a band of its mapped width draped on the relief, from the cell's own OSM and relief
// only, over land and water cut on the full cell's shoreline (standInLand.ts). It is drawn as soon as it is built and dissolves under the full cell like a far part does: the full
// cell fades in over it, then the stand-in goes. Bridge ways ride at least the lower of their ends (bank height)
// so there is no gap over canals while waiting for the full cell, and `service` roads are included. No tunnels,
// nothing at a street-name level (no labels).
//
// `?roadsFirst=0` turns it off: no stand-in is asked, built or drawn (today's ground exactly).

import { STAND_IN_WATER_Z } from './standInLand.js';
import { buildFarBlock, FAR_COLOURS, FAR_GRID_M, type BuiltFar, type FarBlockInput, type FarColours } from './farRing.js';

/** `?roadsFirst=0` (or `window.__canalRecallRoadsFirst = false`) turns the stand-ins off. */
export function roadsFirstFlag(search?: string): boolean {
  const g = globalThis as { __canalRecallRoadsFirst?: boolean; location?: { search?: string } };
  if (g.__canalRecallRoadsFirst === false) return false;
  return !/[?&]roadsFirst=0\b/.test(search ?? g.location?.search ?? '');
}

/**
 * A stand-in: the far build of one cell's streets and cycle paths (every tier including service, bridges at bank
 * height, draped on the relief) and its rails, on ground of its own (standInLand.ts, 2026-12-23): land and green cut on
 * the full cell's shoreline and the water at its level. Without it the overview's water, 12 m lower, showed over the
 * quays. (The far ring's land grid is no use here: it stood over narrow water, ~60 m of the Singelgracht at Ferdinand
 * Bolstraat.)
 */
export function buildRoadsStandIn(input: FarBlockInput, colours: FarColours = FAR_COLOURS): BuiltFar {
  return buildFarBlock(input, colours, { budget: Infinity, drapeStreets: true, streetsOnly: true, includeService: true, shoreLand: { waterZ: STAND_IN_WATER_Z } });
}

/**
 * Stand-ins asked and not answered, at most (all workers together). A worker runs a stand-in before any cell it has
 * not started, so a deep queue would hold back the full cells; replies ask for more (gameGround.ts onStandIn).
 */
export const STAND_IN_IN_FLIGHT = 6;

/**
 * The cells to ask a stand-in for now, best first: wanted (`order`, the ring's rank order) and not drawn yet (no
 * installed cell, no stand-in drawn, asked or known empty), up to `room` of them.
 */
export function standInAsks(order: readonly string[], drawn: (key: string) => boolean, room = Infinity): string[] {
  const out: string[] = [];
  for (const key of order) { if (out.length >= room) break; if (!drawn(key)) out.push(key); }
  return out;
}

/** The worker for the next stand-in: the one with the fewest stand-ins asked and not answered (lowest index on a tie). */
export function standInWorker(loads: readonly number[]): number {
  let w = 0;
  for (let i = 1; i < loads.length; i++) if (loads[i] < loads[w]) w = i;
  return w;
}

/**
 * How far a stand-in goes down once its own cell is in, metres: under that cell's streets and pavements, which its own
 * bands and simpler land would otherwise poke through.
 */
export const STAND_IN_SINK_M = 1.5;

/**
 * What to do with a cell's stand-in when the residency changes: `keep` drawing it (no full cell, or the full cell
 * still dissolving in over it), `sink` it under its full cell while a neighbour is still on its way (`alone`), or
 * `drop` it. The full cell leaves its land out under streets that a neighbour's file holds: until that one is in, the
 * overview's water showed through the gap (Prins Hendrikkade, 2026-12-23).
 */
export function standInFate(wanted: boolean, resident: boolean, fading: boolean, alone = false): 'keep' | 'sink' | 'drop' {
  if (!wanted) return 'drop';
  return !resident || fading ? 'keep' : alone ? 'sink' : 'drop';
}

/**
 * The boxes (groundMaterial.ts sinkInBoxes) in which the stand-ins go down under the patches drawn around the rider:
 * each patch grown by a cell of the stand-in's land grid, so that a triangle reaching under the patch goes down whole.
 * One flat list of numbers, as three.js takes a vec4 array.
 */
export function sinkBoxes(patches: Iterable<readonly [number, number, number, number]>, most: number): number[] {
  const out = [...patches].slice(0, most).flatMap(([x0, y0, x1, y1]) => [x0 - FAR_GRID_M, y0 - FAR_GRID_M, x1 + FAR_GRID_M, y1 + FAR_GRID_M]);
  while (out.length < most * 4) out.push(1, 1, 0, 0);
  return out;
}
