// Live retail in custom buildings: on by default since the citywide flip (David approved the pilot 2026-12-17).
// `?retailBays=0` (RETAIL_BAYS=0 in Node, `__canalRecallRetailBays = false` in tests) turns it off: the models' bays then
// stay empty lined voids, since their baked shopfronts are gone.
export function retailBaysOn(): boolean {
  const g = globalThis as { __canalRecallRetailBays?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallRetailBays === 'boolean') return g.__canalRecallRetailBays;
  return !/[?&]retailBays=0\b/.test(g.location?.search ?? '') && g.process?.env?.RETAIL_BAYS !== '0';
}

/** Lane bay-tenants (2026-12-21, on by default; `?bayTenants=0`, BAY_TENANTS=0 in Node): on a pand with units each bay
 *  draws the units that reach it (stretched to the bay) and a bay no unit reaches is vacant, one sign per business, and
 *  a business's other bays are unlettered windows with no door (retailBays/mesh.ts quietFront). */
export function bayTenantsOn(): boolean {
  const g = globalThis as { __canalRecallBayTenants?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallBayTenants === 'boolean') return g.__canalRecallBayTenants;
  return !/[?&]bayTenants=0\b/.test(g.location?.search ?? '') && g.process?.env?.BAY_TENANTS !== '0';
}

/** A shop with several bays in a hand-made building is one shop (David 2026-12-22: "the bays don't look continuous"):
 *  one room runs on behind its piers, and the building's dark lining no longer stands between the bays. On by default;
 *  `?oneShop=0` (ONE_SHOP=0 in Node) gives each bay its own box again. */
export function oneShopOn(): boolean {
  const g = globalThis as { __canalRecallOneShop?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallOneShop === 'boolean') return g.__canalRecallOneShop;
  return !/[?&]oneShop=0\b/.test(g.location?.search ?? '') && g.process?.env?.ONE_SHOP !== '0';
}
