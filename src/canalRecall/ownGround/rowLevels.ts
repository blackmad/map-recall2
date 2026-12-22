// Houses that stand on their neighbour's level (pure).
//
// A building takes its base from the high ground round all its walls (placement.ts frontBase). At a corner where the side
// street climbs, that lifts the end house of a row over its neighbours: Jan Evertsenstraat 52-56 rose with the
// Admiralengracht quay beside it and broke the one canopy that runs from 64 to 52 (2026-12-22). A house listed here takes
// the base of the neighbour it shares its front line with; the side street then meets a taller or shorter plinth.
import { toLocal } from './gameFrame.js';
import type { Vec2 } from './surface.js';

export interface RowLevel {
  id: string;
  /** What the photo shows level. */
  evidence: string;
  pand: string;
  /** A point well inside the house, by which any copy of its outline is known (lng, lat). */
  at: readonly [number, number];
  /** The neighbour whose base it takes, and that neighbour's outline (lng, lat). */
  like: string;
  ring: readonly (readonly [number, number])[];
}

export const ROW_LEVELS: readonly RowLevel[] = [
  { id: 'evertsen-52-56', pand: '0363100012147483', at: [4.855932, 52.371217], like: '0363100012134101',
    evidence: 'panoramas 2024-12-06 and 2025-09-26: the canopy, the glass-block band and the window rows run level from 64 to 52, on a flat pavement',
    ring: [[4.855827, 52.371266], [4.855795, 52.371261], [4.855802, 52.371245], [4.855749, 52.371236], [4.855799, 52.37113], [4.855884, 52.371145]] },
];

let local: { at: Vec2; ring: Vec2[] }[] | undefined;
const inside = (p: Vec2, ring: readonly Vec2[]): boolean => {
  let odd = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) odd = !odd;
  }
  return odd;
};

/** The outline whose base a footprint (own ground metres) takes: its neighbour's when it is listed, else its own. */
export function levelRing(ring: readonly Vec2[]): readonly Vec2[] {
  local ??= ROW_LEVELS.map(r => ({ at: toLocal(r.at[0], r.at[1]) as Vec2, ring: r.ring.map(p => toLocal(p[0], p[1]) as Vec2) }));
  for (const r of local) if (Math.abs(ring[0][0] - r.at[0]) < 60 && Math.abs(ring[0][1] - r.at[1]) < 60 && inside(r.at, ring)) return r.ring;
  return ring;
}
