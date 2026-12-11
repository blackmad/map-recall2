// Crowns over a shop board (feedback 78e22104, lane r23-a 2026-11-29: "why is the name
// obscured?", the souvenir kiosk on Paulus Potterstraat, pand 0363100012149861, 3.12 m tall).
//
// threeBuildingMesh.ts draws a projecting cornice under a flat lid: a sloped strip from the wall top less 5 cm, out
// 0.26 m and down 0.22 m, in the plain (wall) layer. A lidded building's wall top is its full height, so on a one-storey
// kiosk the strip hangs from 3.07 m to 2.85 m, 0.26 m proud: in front of the template's shop board (2.48-3.08 m, 0.12 m
// proud, its letters 0.15 m) and over the top half of SOUVENIRS. The museum shop's identical front on a 5.18 m pand
// draws cleanly because its cornice is two metres higher.
//
// The reported band itself is facadeOrnaments.ts 'white-fascia' (modern style, p 0.35): a white box 0.42 m tall and
// 0.22 m proud under the wall top, i.e. 2.70-3.12 m on the kiosk, in front of the board (0.12 m) and its letters
// (0.15 m). The flat-lid projecting cornice of threeBuildingMesh.ts would do the same on a c19/canal/school kiosk.
//
// Rule: on a shopfront wall (template, chain fascia, shop), a crown ornament or the flat-lid cornice is left out when it
// comes down over the board's cap. Taller buildings keep theirs byte for byte. `?shopCornice=0` (SHOP_CORNICE=0) draws it as
// before. A leaf module (no imports): engine/workerPool.ts forwards the page's query to the mesh workers.

/** The projecting cornice's shape (threeBuildingMesh.ts): it starts this far under the wall top and drops this much. */
export const CORNICE_TOP_GAP_M = 0.05;
export const CORNICE_DROP_M = 0.22;
/** The template board (retailFront.ts FRONT): under the ground storey top by this gap; its cap rises this much over it. */
const FASCIA_GAP_M = 0.12, CAP_M = 0.09; // capM 0.09 since the storefront lane (2cac273a9e); shopCornice.test.ts pins the match

/** The template board cap's top (m, absolute): retailFront.ts `top + FRONT.capM` for a ground storey of `groundM`. */
export function shopBoardCapTop(base: number, groundM: number): number {
  return base + Math.min(Math.max(2.8, groundM), 4.6) - FASCIA_GAP_M + CAP_M;
}

/** Whether the projecting cornice under a wall top `top` comes down over a shop board on a ground storey `groundM`. */
export function corniceOverShopBoard(top: number, base: number, groundM: number): boolean {
  return top - CORNICE_TOP_GAP_M - CORNICE_DROP_M < shopBoardCapTop(base, groundM);
}

/** Whether a crown ornament (facadeExtras 'crown' group: white fascia, cornice brackets, gutter...) whose triangles
 *  reach down to `lowZs` comes down over the shop board's cap on a ground storey `groundM`. */
export function crownOverShopBoard(lowZs: readonly number[], base: number, groundM: number): boolean {
  const cap = shopBoardCapTop(base, groundM);
  return lowZs.some(z => z < cap - 1e-6);
}

let cached: boolean | undefined;
/** False with `?shopCornice=0` (or SHOP_CORNICE=0, or `globalThis.__canalRecallShopCornice = false`). */
export function shopCorniceRuleOn(search?: string | null, env?: string | null): boolean {
  const read = (s?: string | null, e?: string | null) => {
    const q = s ? /[?&]shopCornice=([01])\b/.exec(s)?.[1] : undefined;
    const v = q ?? (e === '0' || e === '1' ? e : undefined);
    return v === undefined ? true : v === '1';
  };
  if (search !== undefined || env !== undefined) return read(search, env);
  const g = globalThis as Record<string, unknown> & { location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallShopCornice === 'boolean') return g.__canalRecallShopCornice as boolean;
  return (cached ??= read(g.location?.search ?? null, g.process?.env?.SHOP_CORNICE ?? null));
}
