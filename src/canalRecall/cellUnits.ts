// Note f80c544f (David 2026-12-18, "does happy bodies really take up the entire street?"; Eendrachtstraat, pand
// 0363100012064613): a pand's shop cells beyond its template fronts took the pand's own template for their 3D rooms, so
// on a pand of two businesses (a dental clinic and a gym) every cell showed the gym. With the rule on, a cell's room
// takes the business whose unit (shop-templates.json `units`, a piece of street wall) is nearest the cell, within
// CELL_UNIT_REACH_M; a cell no unit reaches keeps the pand's own business. `?cellUnits=0` (CELL_UNITS=0) turns it off.

export function cellUnitsOn(): boolean {
  const g = globalThis as { __canalRecallCellUnits?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallCellUnits === 'boolean') return g.__canalRecallCellUnits;
  return !/[?&]cellUnits=0\b/.test(g.location?.search ?? '') && g.process?.env?.CELL_UNITS !== '0';
}

/** Metres from a cell's middle to a unit's piece of wall within which the cell is that unit's. */
export const CELL_UNIT_REACH_M = 4;

export type CellUnit = { template: string; word?: string; s: readonly [number, number, number, number] };

/**
 * The unit a cell at local point (x, y) belongs to: the nearest unit piece within `reachM`, else null.
 * `toLocal` maps [lng, lat] to the same local metres as (x, y).
 */
export function unitOfCell<U extends CellUnit>(x: number, y: number, units: readonly U[] | undefined, toLocal: (lng: number, lat: number) => [number, number], reachM = CELL_UNIT_REACH_M): U | null {
  if (!units || units.length < 2) return null;
  let best: U | null = null, bestD = reachM;
  for (const u of units) {
    const [ax, ay] = toLocal(u.s[0], u.s[1]), [bx, by] = toLocal(u.s[2], u.s[3]);
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
    const t = L2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L2)) : 0;
    const d = Math.hypot(x - (ax + dx * t), y - (ay + dy * t));
    if (d <= bestD) { bestD = d; best = u; }
  }
  return best;
}
