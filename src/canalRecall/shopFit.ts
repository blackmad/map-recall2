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

/** How deep a shop usually is; its register area over this is about its width. */
export const USUAL_SHOP_DEPTH_M = 7;
/**
 * How much street wall (m) the one named shop of a building with other shop addresses may fill; the painted shop windows
 * past that are other people's, and we do not know whose, so they draw as the house (note 0e9cbce2: Akhi 'n Friends stood
 * behind every window of a block with three shops). Null: a building with one shop address, which the shop may fill.
 */
export const shopReachM = (areaM2: number | null, shopAddresses: number): number | null => (shopAddresses < 2 ? null : areaM2 === null || areaM2 < 10 ? 9 : Math.round(Math.max(6, Math.min(16, areaM2 / USUAL_SHOP_DEPTH_M)) * 10) / 10);
/**
 * Pieces of a ground quad whose shop cells lie past the shop's reach: whole cells (at whole values of u), each `[along0, along1, u0, u1, beyond]`.
 * `front`: the shop's own front on this wall (m), or null when it stands on another; `at`: the shop's point along the wall and its distance off it.
 */
export function reachPieces(q: { along0: number; along1: number; u0: number; u1: number }, lenM: number, reachM: number, front: readonly [number, number] | null, at: readonly [number, number]): Array<[number, number, number, number, boolean]> {
  const du = q.u1 - q.u0, n = Math.max(1, Math.round(Math.abs(du))), out: Array<[number, number, number, number, boolean]> = [];
  // Cells begin at whole u; a piece the front cut starts inside one.
  const cuts = [0, ...Array.from({ length: n + 2 }, (_, i) => (Math.floor(Math.min(q.u0, q.u1)) + i - q.u0) / (du || 1)).filter(t => t > 0.02 && t < 0.98).sort((a, b) => a - b), 1];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const t0 = cuts[i], t1 = cuts[i + 1], a0 = q.along0 + (q.along1 - q.along0) * t0, a1 = q.along0 + (q.along1 - q.along0) * t1, m0 = Math.min(a0, a1) * lenM, m1 = Math.max(a0, a1) * lenM;
    const beyond = front ? Math.max(front[1], m1) - Math.min(front[0], m0) > reachM + 0.5 : Math.hypot((m0 + m1) / 2 - at[0], at[1]) > reachM;
    const last = out[out.length - 1];
    if (last && last[4] === beyond) { last[1] = a1; last[3] = q.u0 + du * t1; } else out.push([a0, a1, q.u0 + du * t0, q.u0 + du * t1, beyond]);
  }
  return out;
}
