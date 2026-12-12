// Vertical ornaments stop at the shop board (lane facade-fits-20261212, feedback triage 2026-12-12b cluster E).
//
// Notes 62d018c1 (Overtoom, a grillroom: "what's this line cutting into the sign?") and a775e12d (Damstraat, Madame Blue:
// "ornaments shouldn't reach into signage"). facadeOrnaments.ts 'corner-pilasters' stands its pilasters from 15 cm under
// the first floor line (storeyZ(0) - 0.15) to the eaves, and on a wide front (9 m or more, one in three) on every pier; in
// the wall's own colour (look/pilasterTone.ts) they read as brick piers that run on into the shop's fascia, whose cap
// (shopCornice.ts shopBoardCapTop) is 3 cm under that line. 'brick-fins' (school, 30 cm under the line, 0.32 m proud)
// and 'vertical-fins' do the same, and the quoins of 'pale-masonry-accents' run from 0.25 m over the pavement through the
// shop window itself.
//
// Rule: on a shopfront wall, these parts start at the shop board's cap; a piece wholly under it is left out (the sink's
// floorZ, facadeExtraCore.ts). The cornice already stops there (shopCornice.ts corniceOverShopBoard / crownOverShopBoard).
// `?shopPilaster=0` (SHOP_PILASTER=0, `globalThis.__canalRecallShopPilaster = false`) draws them as before, byte for byte.
// A leaf module: engine/workerPool.ts forwards the page's query to the mesh workers.

/** The upper facade's vertical parts that would otherwise come down into a shop's board. */
export const SHOP_VERTICALS: ReadonlySet<string> = new Set(['corner-pilasters', 'brick-fins', 'vertical-fins', 'pale-masonry-accents']);

export const SHOP_PILASTER_DEFAULT = true;

/** Whether the rule is on for a query string / env value (`shopPilaster` / SHOP_PILASTER, 0 or 1). */
export function shopPilasterEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]shopPilaster=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v === undefined ? SHOP_PILASTER_DEFAULT : v === '1';
}
let cached: boolean | undefined;
/** The flag for this page or process (a test or the building worker may set `__canalRecallShopPilaster`). */
export function shopPilasterOn(): boolean {
  const g = globalThis as { __canalRecallShopPilaster?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallShopPilaster === 'boolean') return g.__canalRecallShopPilaster;
  return (cached ??= shopPilasterEnabled(g.location?.search ?? null, g.process?.env?.SHOP_PILASTER ?? null));
}

/** The floor (absolute z) a component `id` draws above on a wall, or null when it draws as before: a SHOP_VERTICALS part on
 *  a shopfront wall stops at the board's cap `capTop`. */
export function shopVerticalFloor(id: string, shopfront: boolean | undefined, capTop: number, on = shopPilasterOn()): number | null {
  return on && shopfront && SHOP_VERTICALS.has(id) ? capTop : null;
}
