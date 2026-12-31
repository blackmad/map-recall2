// The verdict over scripts/perf/pop-in.ts: how early a ride asks for house detail, what jumps in, and what work is wasted. Pure.
//
// Only what reads the same on any machine is judged. How far ahead detail is ready depends on the processor, so it is
// printed for comparing two versions on one machine, never failed on.

/** One arrival on the screen: metres from the rider, whether it dissolved in, and how long it was waited for. */
export interface Arrival { tier: string; on: boolean; faded: boolean; m: number | null; waitMs: number | null }
export interface Job { key: string; ms: number; vertices: number }
export interface Ride { arrivals: Arrival[]; askedM: number[]; jobs: Job[]; rodeM: number; wantedM: number }

/** Windows are asked for at least this far ahead at riding speed (the middle square of a ride): 232 m before the distance grew with speed, about 320 m since. */
export const ASKED_MIN_M = 270;
/** Things that appear on the screen without dissolving in. The few there are were counted on 31 December 2026. */
export const HARD_MAX = 2;
/** The share of the shop room jobs that may come back empty (80 % before roomGate.ts). */
export const EMPTY_MAX = 0.25;

export const middle = (a: readonly number[]): number | null => a.length ? [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) / 2)] : null;

export function tiers(ride: Ride): { tier: string; shown: number; readyM: number | null; waitS: number | null }[] {
  return [...new Set(ride.arrivals.map(a => a.tier))].sort().map(tier => {
    const on = ride.arrivals.filter(a => a.tier === tier && a.on), wait = middle(on.flatMap(a => a.waitMs ?? []));
    return { tier, shown: on.length, readyM: middle(on.flatMap(a => a.m ?? [])), waitS: wait === null ? null : Math.round(wait / 100) / 10 };
  });
}

export function judgePopIn(ride: Ride): { faults: string[]; emptyRooms: number; roomJobs: number; askedM: number | null; hard: number } {
  const rooms = ride.jobs.filter(j => /^(cell)?rooms:/.test(j.key)), emptyRooms = rooms.filter(j => !j.vertices).length;
  const hard = ride.arrivals.filter(a => a.on && !a.faded).length, askedM = middle(ride.askedM), faults: string[] = [];
  if (ride.rodeM < ride.wantedM * 0.9) faults.push(`the ride covered ${Math.round(ride.rodeM)} of ${Math.round(ride.wantedM)} m: not judged`);
  if (!ride.arrivals.length || askedM === null) faults.push('nothing arrived: the ride was not seen');
  else if (askedM < ASKED_MIN_M) faults.push(`house detail is asked for ${Math.round(askedM)} m ahead, at least ${ASKED_MIN_M} m is needed at riding speed`);
  if (hard > HARD_MAX) faults.push(`${hard} things jumped in without dissolving, at most ${HARD_MAX}`);
  if (rooms.length && emptyRooms / rooms.length > EMPTY_MAX) faults.push(`${emptyRooms} of ${rooms.length} shop room jobs came back empty`);
  return { faults, emptyRooms, roomJobs: rooms.length, askedM, hard };
}
