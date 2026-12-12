/**
 * `?flatRoofs` (lane blank-walls, 2026-12-12; default on, owner approved 2026-12-12): an OSM `roof:shape=flat` on the tile is a tag, not an absence.
 *
 * Off (`?flatRoofs=0`, FLAT_ROOFS=0, `__canalRecallFlatRoofs = false`; the old behaviour): `decorateRoof` treats 'flat' like no tag, so the style's dice can put a school, mansard or pitched roof on
 * a mapped flat roof and lower the wall to that roof's eaves (Overtoom 0363100012062028: 18.2 m drawn as an 11.7 m wall
 * under a school roof). On: the pand keeps the flat lid planRoof draws when its dice say flat, at the tile height, and a
 * run seed (`?runDesign`) does not overrule it. Stronger sources still win (see decorateRoof): measured eaves, a register
 * or HouseSpec gable (`monumentGable`), and anything an earlier step already planned (row fronts, design units).
 *
 * On by default. Read: URL `flatRoofs`, page global `__canalRecallFlatRoofs`, env `FLAT_ROOFS`; '0' or '' is off, anything else on.
 */
export const FLAT_ROOFS_DEFAULT = true;

export function flatRoofsEnabled(search?: string | null, env?: string | null): boolean {
  const g = globalThis as { __canalRecallFlatRoofs?: boolean };
  if (search === undefined && typeof g.__canalRecallFlatRoofs === 'boolean') return g.__canalRecallFlatRoofs;
  let q: string | null = null;
  try { q = search ? new URLSearchParams(search).get('flatRoofs') : null; } catch { /* malformed */ }
  const v = q ?? env ?? null;
  return v === null || v === '' ? FLAT_ROOFS_DEFAULT : v !== '0';
}

let cached: boolean | undefined;
export function flatRoofsOn(): boolean {
  if (cached !== undefined) return cached;
  const g = globalThis as { __canalRecallFlatRoofs?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  const q = (() => { try { return g.location?.search ? new URLSearchParams(g.location.search).get('flatRoofs') : null; } catch { return null; } })();
  if (q === null && typeof g.__canalRecallFlatRoofs === 'boolean') return (cached = g.__canalRecallFlatRoofs);
  return (cached = flatRoofsEnabled(g.location?.search ?? null, g.process?.env?.FLAT_ROOFS ?? null));
}

/** Tests and reports: force the flag (undefined: read it again). */
export const resetFlatRoofs = (v?: boolean) => { cached = v; };
