/**
 * Shops drawn larger than they are, against the city register (BAG). Two ways it happened (David's notes of 2026-12-23):
 *  - one shop over two houses whose own register unit is far too small for that width (0e9cbce2, Akhi 'n Friends: "I really
 *    doubt this store is this long": 18.5 m of front on 64 m2, a shop 3.5 m deep);
 *  - an empty shop beside a named one in a building where the register knows a single shop (ca76dd0d, Suunsu: "why is there
 *    a ladder in the skincare store?": the ladder stood in the empty half).
 * Pure; scripts/retail-ground/settle-extents.ts applies it to the extract.
 */

/** A shop is at least this deep behind its whole front. */
export const MIN_SHOP_DEPTH_M = 4;
/** Whether a front of `frontM` over several houses can be one shop of `areaM2`. Unknown area (the register also writes 1 m2 for it): it stays. */
export const spanFits = (frontM: number, areaM2: number | null, shopUnits: number): boolean => areaM2 === null || areaM2 < 10 || shopUnits > 3 || areaM2 / frontM >= MIN_SHOP_DEPTH_M;

export type FitUnit = { template: string; name: string };
/** The tenant whose shop fills the building: one named unit beside empty ones, and one shop address in the register. */
export function soleTenant(units: readonly FitUnit[], shopAddresses: number): number | null {
  const named = units.flatMap((u, i) => (u.template !== 'vacant' && u.name ? [i] : []));
  return shopAddresses === 1 && named.length === 1 && units.length > 1 && units.every((u, i) => i === named[0] || u.template === 'vacant') ? named[0] : null;
}
