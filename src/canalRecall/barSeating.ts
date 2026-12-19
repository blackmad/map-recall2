/**
 * Bar seating (owner notes b3794688 Kalkhoven "looks even more like a shooting gallery", 679bbcfd Westermarkt: "the
 * secondary windows of a bar should show tables, not the back-bar repeated"). A shop front draws one 3D room per bay
 * (retailFront.ts shopRoom3d), each furnished from the same archetype and variant: a bar with six bays showed its back
 * bar, a tiered pyramid of small bottles, six times. With the flag on a bar's first room (bay 0 of its front, cell 0 of
 * its cells) keeps the bar; every other room of the front is the seating a bar's other windows show: the bistro's
 * tables (archetype `bistro`, layout 0: tables laid with linen, benches), in the bar's own room shell and colours.
 *
 * `?barSeating=0` (BAR_SEATING=0 in Node, `__canalRecallBarSeating = false` in tests) furnishes every bay as before.
 */
export const BAR_SEATING_DEFAULT = true;
export function barSeatingEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]barSeating=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v === undefined ? BAR_SEATING_DEFAULT : v === '1';
}
let cached: boolean | undefined;
export function barSeatingOn(): boolean {
  const g = globalThis as {__canalRecallBarSeating?: boolean; location?: {search?: string}; process?: {env?: Record<string, string | undefined>}};
  if (typeof g.__canalRecallBarSeating === 'boolean') return g.__canalRecallBarSeating;
  return (cached ??= barSeatingEnabled(g.location?.search ?? null, g.process?.env?.BAR_SEATING ?? null));
}

/** Archetypes whose room is a bar counter and back bar (shopProps/archetypes). */
export const BAR_ARCHETYPES: ReadonlySet<string> = new Set(['brownBar', 'cocktailBar', 'queerBar']);
/** The archetype and variant a bar's secondary room takes. */
export const BAR_SEATING = {arch: 'bistro', variant: 0} as const;
/** The first room of a front: bay 0 (shopRoom3d's bay numbering), the first cell (100 + cell). */
export const firstBarRoom = (bay: number): boolean => bay === 0 || bay === 100;

/** The archetype and variant room `bay` of a front furnishes: a bar's secondary rooms seat, everything else as given. */
export function roomFurnishing(arch: string, variant: number, bay: number, on: boolean = barSeatingOn()): {arch: string; variant: number} {
  return on && BAR_ARCHETYPES.has(arch) && !firstBarRoom(bay) ? {arch: BAR_SEATING.arch, variant: BAR_SEATING.variant} : {arch, variant};
}
