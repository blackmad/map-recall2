// Lane shop-tenant-data-20261211 (triage cause 2, "tenant category -> template/room family too coarse"): the one typed
// route from a business's categories to what the ride draws, in the order the game applies it:
//
//   OSM tags --templateForTags--> template --shopTrades (registers, trades)--> --shopKinds2 (refine)--> template
//            --TEMPLATE_FAMILY--> pui family --roomFamilyForTemplate--> room family
//
// The rules themselves stay where the game reads them (retailTemplates.ts, retailIndependents.ts, shopTrades.ts,
// shopKinds2.ts, look/shopRoomAtlas.ts); this module composes them into one record per business and says when a
// category falls through: it has a trade (shop, amenity, craft, office, healthcare) but lands on a family front (fam*)
// or on no template at all. scripts/retail-ground/category-census.ts counts the fall-throughs city-wide.

import { RETAIL_TEMPLATES, templateForTags, type RetailTemplate } from './retailTemplates.js';
import { CHAIN_TEMPLATES } from './retailTemplates.js';
import { refinedTemplate, refinedTemplateForTags } from './shopKinds2.js';
import { tradeTemplateForTags, tradedTemplate } from './shopTrades.js';
import { roomFamilyForTemplate, type ShopRoomFamily } from './look/shopRoomAtlas.js';

/** The pui family a template belongs to (what the front says the business is, at a glance). */
export type PuiFamily = 'chain' | 'food' | 'horeca' | 'goods' | 'services' | 'health' | 'beauty' | 'redLight' | 'vacant' | 'generic';

/** Every template's pui family; a `fam*` template is the generic front of its family (a fall-through). */
export const TEMPLATE_FAMILY: Readonly<Record<RetailTemplate, PuiFamily>> = Object.fromEntries(RETAIL_TEMPLATES.map(t => [t, familyOf(t)])) as Record<RetailTemplate, PuiFamily>;
function familyOf(t: RetailTemplate): PuiFamily {
  if ((CHAIN_TEMPLATES as readonly string[]).includes(t)) return 'chain';
  if (/^fam/.test(t)) return 'generic';
  if (t === 'redLight') return 'redLight';
  if (t === 'vacant') return 'vacant';
  if (/^(brownBar|coffeeshop|cafe|coffeeBar|eatery|restaurant|cocktailBar|queerBar|hotel|pancake|pizza|pizzeria|japanese|asian|indian|steakhouse|mexican)$/.test(t)) return 'horeca';
  if (/^(doner|toko|frites|snackbar|takeaway|fastFood|butcher|greengrocer|bakery|turkishBakery|nuts|cheese|waffle|gelato|chocolatier|deli|fishmonger|minimarket|supermarket)$/.test(t)) return 'food';
  if (/^(hairdresser|beautySalon|tattoo|cosmetics|drugstore)$/.test(t)) return 'beauty';
  if (/^(apotheek|chemist|optician|opticien|dentalClinic|veterinary|fitness|practice)$/.test(t)) return 'health';
  if (/^(moneyTransfer|exchange|phone|telecom|laundry|tailor|locksmith|estateAgent|travelAgency|garage|copyShop|bike|office)$/.test(t)) return 'services';
  return 'goods';
}

/** One business's route: its template under each stage, its pui and room family, and whether it fell through. */
export type CategoryRoute = { base: RetailTemplate | null; template: string | null; family: PuiFamily | null; room: ShopRoomFamily | null; fellThrough: boolean };

/** Amenities that are street furniture or institutions, not a ground-floor tenant with a shopfront. */
const NOT_A_TENANT = /^(bench|parking|parking_space|parking_entrance|bicycle_parking|motorcycle_parking|waste_basket|waste_disposal|recycling|charging_station|vending_machine|drinking_water|atm|post_box|toilets|shelter|clock|fountain|car_sharing|taxi|telephone|public_bookcase|place_of_worship|school|kindergarten|university|college|library|theatre|cinema|community_centre|social_facility|townhall|police|fire_station|marketplace|grave_yard|bicycle_repair_station|compressed_air|water_point|bbq|letter_box|loading_dock|ferry_terminal|bus_station|boat_rental|boat_sharing|bicycle_rental|parcel_locker|give_box|dog_toilet|hunting_stand|lounger|table|picnic_table|smoking_area|ticket_validator|sanitary_dump_station|events_venue|conference_centre|arts_centre|prison|courthouse|embassy|public_building|hospital|nursing_home)$/;
/** The trade key a census groups by: the first of shop, amenity, craft, office, healthcare that is set, for a named
 *  business (an unnamed office or amenity is no tenant a front can show); null for street furniture and institutions. */
export function tradeKey(tags: Readonly<Record<string, string>>): string | null {
  if (tags.amenity && NOT_A_TENANT.test(tags.amenity)) return null;
  for (const k of ['shop', 'amenity', 'craft', 'office', 'healthcare'] as const) if (tags[k]) return k === 'shop' || tags.name ? `${k}=${tags[k]}` : null;
  return null;
}

/**
 * The route for an OSM POI's tags. `trades` and `kinds2` switch the two refining stages (default: their flags), so a
 * census can count before and after. Registers (the horeca licence, Foursquare) refine rows in the extract only
 * (build-shop-trades.ts); a POI-level route sees the tag stages.
 */
export function routeTags(tags: Readonly<Record<string, string>>, opts: { trades?: boolean; kinds2?: boolean } = {}): CategoryRoute {
  const base = templateForTags(tags as Record<string, string>);
  const trade = tradeTemplateForTags(tags);
  // A trade only replaces a family front or no template (shopTrades.ts; the registers' café/snack rules need a row).
  const traded = trade && (!base || /^fam/.test(base)) ? tradedTemplate(base ?? '', trade, opts.trades) || null : base;
  const template = traded ? refinedTemplate(traded, refinedTemplateForTags(tags) ?? undefined, opts.kinds2) : null;
  const family = template ? TEMPLATE_FAMILY[template as RetailTemplate] ?? 'goods' : null;
  const key = tradeKey(tags);
  const vacant = tags.shop === 'vacant' || !!tags['disused:shop'];
  return { base, template, family, room: template ? roomFamilyForTemplate(template) : null, fellThrough: !!key && !vacant && (!template || family === 'generic') };
}
