// Lane shop-host-fit (R1, "one owner per ground floor"): a pand whose ground floor holds several businesses gets one
// unit per business along its street wall, split by the tenants' positions, instead of one template row per pand
// (Maracuyá and Dolores del Dia on corner pand 0363100012092757 lost to JP Hairstyling, note e5e8bbab).

import { clampStretch } from '../shopExtent.js';

/** A unit narrower than minM (m) is no shop front: the lowest-priority tenant whose unit is that narrow gives way. */
export const UNIT = { minM: 2.5 } as const;

export type UnitTenant<K> = { key: K; /** Position along the wall (m from its start). */ s: number; /** Optional max frontage cap (m) for this tenant's trade category (shopExtent.ts). */ maxM?: number };
export type Unit<K> = { key: K; s0: number; s1: number };

/**
 * Split a wall of `lenM` among `tenants`, listed by priority (first = the pand's own template row): each tenant owns
 * the stretch closer to it than to its neighbours (boundaries at the midpoints between sorted positions, clamped to
 * the wall, and when `maxM` is set, clamped around `s` to at most `maxM`). While a unit is narrower than UNIT.minM or
 * two tenants stand closer than minM, the lowest-priority tenant among the narrow ones is dropped and
 * the wall split again, so the first tenant always keeps a unit when the wall is at least minM long. Returns the
 * units in wall order; empty when the wall is shorter than minM.
 */
export function splitFrontage<K>(lenM: number, tenants: readonly UnitTenant<K>[], minM: number = UNIT.minM): Unit<K>[] {
  if (!(lenM >= minM) || !tenants.length) return [];
  let live = tenants.map((t, rank) => ({ ...t, rank, s: Math.min(lenM, Math.max(0, t.s)) }));
  for (;;) {
    const sorted = [...live].sort((a, b) => a.s - b.s || a.rank - b.rank);
    const units = sorted.map((t, i) => ({
      key: t.key, rank: t.rank, s: t.s, maxM: t.maxM,
      s0: i === 0 ? 0 : (sorted[i - 1].s + t.s) / 2,
      s1: i === sorted.length - 1 ? lenM : (t.s + sorted[i + 1].s) / 2,
    }));
    // Two tenants closer than minM along the wall read as one doorway: the pair counts as narrow too.
    const narrow = units.filter((u, i) => u.s1 - u.s0 < minM - 1e-9 || (i > 0 && sorted[i].s - sorted[i - 1].s < minM) || (i < units.length - 1 && sorted[i + 1].s - sorted[i].s < minM));
    if (!narrow.length) return units.map(({ key, s0, s1, s, maxM }) => {
      const [c0, c1] = maxM !== undefined ? clampStretch(s0, s1, s, maxM) : [s0, s1];
      return { key, s0: c0, s1: c1 };
    });
    const drop = narrow.reduce((a, b) => (b.rank > a.rank ? b : a));
    live = live.filter(t => t.rank !== drop.rank);
  }
}
