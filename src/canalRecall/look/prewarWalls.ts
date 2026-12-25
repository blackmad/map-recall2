/**
 * The brick of homes built 1870-1944, read by eye off street photos, one reading a row (scripts/look/prewar-fronts.ts).
 * An unmeasured house drew its brick from its area's mix; on 900 photographed rows (2026-12-22) brown fronts drew
 * brown 39 % of the time (38 % of all did), red ones red 51 % (45 %), yellow ones never yellow.
 *
 * A house nobody read takes the brick of the nearest read one: right for 66 % of 4,327 read houses tried that way, where
 * the area's mix was right for 70 of 212 (2026-12-23). A house's own measurement or description comes first.
 *
 * `prewar-walls.json`: per code the packed ids of its homes. `B`, `R`, `Y`, `D` name the brick family; a digit after it
 * is the row's own swatch, so a row of 1906-1944, one builder's brick, draws one colour. `?prewarWalls=0` draws the mix.
 */
import { unpackIds } from './packedIds.js';
import SET from './prewar-walls.json' with { type: 'json' };

type FlagGlobals = { __canalRecallPrewarWalls?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
export function prewarWallsOn(): boolean {
  const g = globalThis as FlagGlobals;
  if (typeof g.__canalRecallPrewarWalls === 'boolean') return g.__canalRecallPrewarWalls;
  try { return (new URLSearchParams(g.location?.search ?? '').get('prewarWalls') ?? g.process?.env?.PREWAR_WALLS) !== '0'; } catch { return true; }
}
export const PREWAR_FAMILIES = { B: 'brown-brick', R: 'red-brick', Y: 'buff-brick', D: 'dark-brick' } as const;
export interface PrewarWall { family: typeof PREWAR_FAMILIES[keyof typeof PREWAR_FAMILIES]; swatch: number | null }

let walls: Map<string, PrewarWall> | null = null;
function table(): Map<string, PrewarWall> {
  if (walls) return walls;
  walls = new Map();
  for (const [code, packed] of Object.entries((SET as { walls: Record<string, string> }).walls)) {
    const family = PREWAR_FAMILIES[code[0] as keyof typeof PREWAR_FAMILIES];
    if (!family) continue;
    const wall: PrewarWall = { family, swatch: code.length > 1 ? Number(code.slice(1)) : null };
    for (const id of unpackIds(packed)) walls.set(id, wall);
  }
  return walls;
}
/** The read brick of a home, or null. Accepts a full `NL.IMBAG.Pand.` id or its 16 digits. */
export const prewarWall = (id: string): PrewarWall | null => (prewarWallsOn() ? table().get(id.slice(-16)) ?? null : null);
