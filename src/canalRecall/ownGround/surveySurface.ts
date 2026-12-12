// The carriageway material of an unsurveyed stretch from the survey around its own way (lane street-leftovers-20261211;
// feedback 3802ecd9, Brederodestraat, "are the streets actually this style of cobblestone in this neighbourhood?").
//
// Where BGT has a rijbaan polygon the surface is BGT's (roadCells.ts roadMesh: open paving → klinker, closed →
// asphalt; Brederodestraat is open paving, as the 2025 panorama shows). Where it has none under the way (a stretch the
// survey misses, a courtyard service road beside its polygon), the street band falls back to the class prior, and
// residential, unclassified, living-street and service ways default to klinker (osmGround.ts CARRIAGEWAY): 300 km of
// 4,668 ways in the 2026-12 extract, against 471 km surveyed klinker and 282 km surveyed asphalt on the same classes.
// `?surveySurface=1` (GROUND_TRIALS): such a band takes the material the survey gives the same way's carriageway within
// SURVEY_VOTE_REACH_M of its line (a vote over stations every SURVEY_VOTE_STEP_M), and keeps the prior only where the
// survey says nothing about the way.

import type { Vec2 } from './surface.js';

/** Probe offsets across the way, metres (its line, then out to a wide carriageway's edge). */
export const SURVEY_VOTE_OFFSETS_M = [0, 2.5, -2.5, 5, -5] as const;
export const SURVEY_VOTE_REACH_M = 5;
/** Station spacing along the way, metres. */
export const SURVEY_VOTE_STEP_M = 4;
/** The share of a way's surveyed carriageway votes a material needs. */
export const SURVEY_VOTE_SHARE = 0.6;

export interface SurveyProbe {
  classAt(x: number, y: number, bridge?: boolean): string | null;
  meshAt(x: number, y: number, bridge?: boolean): string | null;
}

/** The surveyed carriageway material of a way's surroundings ('klinker' or 'asphalt'), or null when the survey has no say. */
export function surveyedCarriageMesh(points: readonly Vec2[], index: SurveyProbe, bridge = false): 'klinker' | 'asphalt' | null {
  const votes = { klinker: 0, asphalt: 0 };
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1], [bx, by] = points[i], len = Math.hypot(bx - ax, by - ay);
    if (len < 1e-6) continue;
    const nx = -(by - ay) / len, ny = (bx - ax) / len, n = Math.max(1, Math.round(len / SURVEY_VOTE_STEP_M));
    for (let k = 0; k <= n; k++) {
      if (k === n && i < points.length - 1) continue;
      const x = ax + (bx - ax) * k / n, y = ay + (by - ay) * k / n;
      for (const o of SURVEY_VOTE_OFFSETS_M) {
        const px = x + nx * o, py = y + ny * o;
        if (index.classAt(px, py, bridge) !== 'carriage') continue;
        const m = index.meshAt(px, py, bridge);
        if (m === 'klinker' || m === 'asphalt') { votes[m]++; break; }
      }
    }
  }
  const total = votes.klinker + votes.asphalt;
  if (!total) return null;
  return votes.klinker / total >= SURVEY_VOTE_SHARE ? 'klinker' : votes.asphalt / total >= SURVEY_VOTE_SHARE ? 'asphalt' : null;
}
