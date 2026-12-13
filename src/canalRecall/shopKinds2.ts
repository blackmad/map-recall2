// Lane shop-interiors-20261211 (default on since 2026-12-11; `?shopKinds2=0`, SHOP_KINDS2=0 turns it off): finer shop kinds than the published
// template, carried in the shop-templates extract's `refine` map (pand id -> template name) so every row's template
// index is unchanged and the flag off draws byte-identically.
//
// David's 12-11 ride notes: "coolblue is an appliance store, not a cellphone store" (8318be3f), "we should have an
// interior for lamp shops" (34fc9d56, Electro Walst), "pamela is not a sad brown bar" and "rainbow flags hanging
// outside explicit queer bars" (2011111c, 14c72c27). The `electronics` template meant phones for every shop=electronics.
//
//   lighting   shop=lighting | shop=electrical, and TYPE_FIXES below
//   appliance  shop=appliance, a Coolblue / MediaMarkt / Expert / BCC (appliance chains), shop=electronics + appliance=*
//   queerBar   amenity=bar|pub|nightclub|cafe with lgbtq=primary|only (OSM's explicit tag; `welcome` is not enough)
//
// Pure: the build script (scripts/retail-ground/build-shop-refine.ts) and the browser both import it.

export type RefinedTemplate = 'lighting' | 'appliance' | 'queerBar';

let cached: boolean | undefined;
/** The flag for this page, worker (engine/workerPool.ts forwards it) or process; a test sets `__canalRecallShopKinds2`. */
export function shopKinds2On(): boolean {
  const g = globalThis as { __canalRecallShopKinds2?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallShopKinds2 === 'boolean') return g.__canalRecallShopKinds2;
  return (cached ??= !/[?&]shopKinds2=0\b/.test(g.location?.search ?? '') && g.process?.env?.SHOP_KINDS2 !== '0');
}

/** Appliance chains by brand:wikidata (OSM tags them shop=electronics; ids read off the 2026-11 Overpass answer). */
const APPLIANCE_BRANDS: Readonly<Record<string, string>> = { Q4992516: 'Coolblue' };
const APPLIANCE_NAMES = /^(coolblue|media ?markt|expert|bcc|ep:|electro world|witgoed)/i;

/**
 * Sourced corrections where OSM's shop tag is wrong for the shop's trade (street-name policy: correct a clear error
 * only from a sourced fact, with its URL). Matched on name and street.
 */
export const TYPE_FIXES: ReadonlyArray<{ name: RegExp; street: string; refine: RefinedTemplate; source: string }> = [
  // OSM: shop=electronics. A lighting shop: its own site sells lamps and fittings; David's ride note 34fc9d56.
  { name: /^electro[- ]?walst$/i, street: 'Jan Pieter Heijestraat', refine: 'lighting', source: 'https://www.electrowalst.nl/ ; feedback 34fc9d56 (2026-12-11)' },
];

/** The refined template an OSM POI's tags ask for, or null (the row keeps its published template). */
export function refinedTemplateForTags(tags: Readonly<Record<string, string>>): RefinedTemplate | null {
  const name = (tags.name ?? '').trim();
  const fix = TYPE_FIXES.find(f => f.name.test(name) && (!tags['addr:street'] || tags['addr:street'] === f.street));
  if (fix) return fix.refine;
  const { amenity, shop } = tags;
  if (amenity && /^(bar|pub|nightclub|cafe)$/.test(amenity) && /^(primary|only)$/.test(tags.lgbtq ?? '')) return 'queerBar';
  if (shop === 'lighting' || shop === 'electrical') return 'lighting';
  if (shop === 'appliance') return 'appliance';
  // Lane fb-shop-extent-20261213 (note 8318be3f, Coolblue classified as cellphone instead of appliance):
  // match appliance chains across electronics, mobile_phone, computer, consumer_electronics, electrical, and generic shop=yes.
  const isApplianceBrand = !!(APPLIANCE_BRANDS[tags['brand:wikidata'] ?? ''] || APPLIANCE_NAMES.test(tags.brand ?? name) || APPLIANCE_NAMES.test(name));
  if (isApplianceBrand && (shop === 'electronics' || shop === 'mobile_phone' || shop === 'computer' || shop === 'consumer_electronics' || shop === 'electrical' || shop === 'yes')) return 'appliance';
  if (shop === 'electronics' && tags.appliance) return 'appliance';
  return null;
}

/** The template a row draws: its refinement with the flag on, else the published one. */
export function refinedTemplate(published: string, refine: string | undefined, on = shopKinds2On()): string {
  return on && refine ? refine : published;
}
