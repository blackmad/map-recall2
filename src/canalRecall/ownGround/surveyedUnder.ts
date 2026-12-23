// Does the survey have a street on the ground below a way deck's hole ranges? (2026-12-22)
//
// A canal bridge's way deck gets hole ranges (`under`, wayDecks.ts HOLE_M) both for a street that passes below it and for
// the climb of its own bank. Only the first may be carried on the street's level (groundCell carryLand). The survey tells
// them apart: over a street it has two polygons at one place, the bridge's (h >= 1) and the street's (h = 0); on a bank
// only one of them.

import type { DeckSurface } from './surface.js';
import type { RoadIndex } from './roadSurfaces.js';

/** Stations tested along a range, metres apart. */
const STEP_M = 1;
/** Metres of the ranges with a street below from which it counts: a cycle path crosses in 2 m or more. */
export const SURVEYED_UNDER_MIN_M = 2;
export const SURVEYED_STREETS: ReadonlySet<string> = new Set(['carriage', 'cycle', 'foot', 'pedestrian', 'parking']);

/** Lines tested, shares of the deck's half-width: a street may pass under one side alone, or the way's line lie in the median. */
const ACROSS = [0, -0.45, 0.45, -0.9, 0.9];

/** Whether ground-level street polygons lie under deck polygons on this line across the deck, at `q` along its profile. */
function streetBelow(deck: DeckSurface, roads: Pick<RoadIndex, 'findAll' | 'records'>, q: number, share: number): boolean {
  const { x, y, s, halfWidth, edges } = deck.profile;
  let i = 1;
  while (i < s.length - 1 && s[i] < q) i++;
  const t = (q - s[i - 1]) / (s[i] - s[i - 1]), dx = x[i] - x[i - 1], dy = y[i] - y[i - 1], l = Math.hypot(dx, dy) || 1;
  const off = share * (share > 0 ? edges?.left[i] ?? halfWidth[i] : edges?.right[i] ?? halfWidth[i]);
  const at = roads.findAll(x[i - 1] + dx * t - dy / l * off, y[i - 1] + dy * t + dx / l * off).map(k => roads.records[k]);
  return at.some(r => r.h >= 1) && at.some(r => r.h === 0 && SURVEYED_STREETS.has(r.c));
}

/** Whether a street passes under any of the lines across the deck at station `q`. */
export const surveyedUnderAt = (deck: DeckSurface, roads: Pick<RoadIndex, 'findAll' | 'records'>, q: number): boolean =>
  ACROSS.some(share => streetBelow(deck, roads, q, share));

/** True when the hole ranges of `deck` run over ground-level street polygons that lie under deck polygons. */
export function surveyedUnder(deck: DeckSurface, roads: Pick<RoadIndex, 'findAll' | 'records'>): boolean {
  return ACROSS.some(share => {
    let metres = 0;
    for (const [a, b] of deck.profile.under ?? []) for (let q = a + STEP_M / 2; q < b; q += STEP_M) {
      if (streetBelow(deck, roads, q, share)) metres += STEP_M;
      if (metres >= SURVEYED_UNDER_MIN_M) return true;
    }
    return false;
  });
}
