// Shop frontage extent clamping (lane fb-shop-extent-20261213):
// Feedback f3fd3d12 (Kinkerstraat, GSM West: "I don't think GSM West takes up this entire block") and
// 228f57ec (Kinkerstraat, HEMA: "I don't think hema goes all the way to this corner").
//
// A single small POI on a long multi-bay pand/block edge should never flood 16-40 m of street frontage.
// Each trade category has a realistic Amsterdam frontage cap:
//   - micro/single-bay trades (phone repair, barber, tobacco, locksmith, florist, butcher, gelato, etc.): 6.5 m
//   - standard retail & hospitality (bakery, cafe, restaurant, boutique, bike, bookstore, etc.): 9.0 m
//   - anchor / large-format trades (supermarkets, HEMA, Action, furniture, hardware, sports, appliance): 16.0 m
//
// Pure: imported by groundFloor/units.ts, scripts/retail-ground/template-units.ts, threeBuildingMesh.ts, and tests.

/** Realistic single-bay cap (m) for narrow/micro Amsterdam trades (phone repair, hairdresser, butcher, etc.). */
export const MICRO_SHOP_MAX_M = 6.5;
/** Standard single-shop frontage cap (m), aligned with retailFront.ts FRONT.maxSpanM. */
export const STANDARD_SHOP_MAX_M = 9;
/** Anchor / large-format shop frontage cap (m), aligned with groundFloor/synth.ts HOST_LONG_RUN_M. */
export const ANCHOR_SHOP_MAX_M = 16;

/** Narrow / single-bay trades that rarely exceed 1-1.5 Amsterdam bays (~6.5 m) on their own. */
export const MICRO_TRADES: ReadonlySet<string> = new Set([
  'phone', 'tobacco', 'locksmith', 'exchange', 'moneyTransfer', 'gelato', 'frites', 'waffle',
  'copyShop', 'tattoo', 'hairdresser', 'beautySalon', 'butcher', 'florist', 'greengrocer',
  'cheese', 'nuts', 'laundry', 'practice', 'office', 'vacant',
]);

/** Large-format / anchor trades that legitimately span multiple bays on a single block edge (up to 16 m). */
export const ANCHOR_TRADES: ReadonlySet<string> = new Set([
  'ah', 'jumbo', 'dirk', 'hema', 'action', 'supermarket', 'variety',
  'furnishing', 'sportsShop', 'hardware', 'garage', 'appliance',
]);

export type FrontageCapOpts = {
  /** Number of BAG ground-floor shop/horeca units in the pand, when known. */
  bagShopUnits?: number;
  /** True when the pand is a member of an explicit multi-pand business span (shopSpan.ts). */
  isSpan?: boolean;
};

/**
 * Maximum realistic frontage width (m) for a single POI of `template` along one wall run.
 * When a pand is known to hold multiple BAG shop units (`bagShopUnits >= 2`), non-anchor trades
 * are capped to at most STANDARD_SHOP_MAX_M (micro trades remain MICRO_SHOP_MAX_M).
 */
export function maxFrontageM(template: string, opts?: FrontageCapOpts): number {
  if (MICRO_TRADES.has(template)) return MICRO_SHOP_MAX_M;
  if (ANCHOR_TRADES.has(template)) return ANCHOR_SHOP_MAX_M;
  if (opts?.bagShopUnits !== undefined && opts.bagShopUnits >= 2) return STANDARD_SHOP_MAX_M;
  return STANDARD_SHOP_MAX_M;
}

/**
 * Maximum wall length (m) that a single unsplit shop of `template` may fill end-to-end without
 * being clamped around its POI point. Micro trades only fill narrow single-pand walls (<= 6.5 m);
 * standard shops fill up to 9 m; anchors up to 16 m (never a 40 m housing block).
 */
export function fillRunMaxM(template: string, opts?: FrontageCapOpts): number {
  return Math.min(ANCHOR_SHOP_MAX_M, maxFrontageM(template, opts));
}

/**
 * Clamp a wall stretch `[u0, u1]` around anchor position `s` to at most `maxM`, staying inside `[u0, u1]`.
 * Generalises `retailFsqUnits.ts fsqStretch` to every retail unit.
 */
export function clampStretch(u0: number, u1: number, s: number, maxM: number): [number, number] {
  if (!(maxM > 0) || u1 - u0 <= maxM) return [u0, u1];
  const half = maxM / 2;
  const c = Math.min(u1 - half, Math.max(u0 + half, s));
  return [c - half, c + half];
}
