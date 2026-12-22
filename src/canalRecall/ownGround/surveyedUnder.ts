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
const STREETS: ReadonlySet<string> = new Set(['carriage', 'cycle', 'foot', 'pedestrian', 'parking']);

/** True when the hole ranges of `deck` run over ground-level street polygons that lie under deck polygons. */
export function surveyedUnder(deck: DeckSurface, roads: Pick<RoadIndex, 'findAll' | 'records'>): boolean {
  const { x, y, s, under } = deck.profile;
  let metres = 0, i = 1;
  for (const [a, b] of under ?? []) for (let q = a + STEP_M / 2; q < b; q += STEP_M) {
    if (i >= s.length || s[i - 1] > q) i = 1;
    while (i < s.length - 1 && s[i] < q) i++;
    const t = (q - s[i - 1]) / (s[i] - s[i - 1]);
    const at = roads.findAll(x[i - 1] + (x[i] - x[i - 1]) * t, y[i - 1] + (y[i] - y[i - 1]) * t).map(k => roads.records[k]);
    if (at.some(r => r.h >= 1) && at.some(r => r.h === 0 && STREETS.has(r.c))) metres += STEP_M;
    if (metres >= SURVEYED_UNDER_MIN_M) return true;
  }
  return false;
}
