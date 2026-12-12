/**
 * The shop a kit-dress room stands for (lane shop-tenant-data-20261211, note 3ae2d40e: Manoto, a restaurant on a kit
 * face, drew shop shelves). kitDressThree.ts took the published row template alone, so the kit room skipped every
 * correction the street front makes: the successor that replaced a stale row (`stale`, `?shopStale`), the trade the
 * category table assigns (`trade`, `?shopTrades`), the shopKinds2 refinement (`refine`), and the template's goods kind,
 * which roomFamilyForTemplate reads (a gelato counter is a warm bakery room, eatery `dining`). This resolves the row the
 * way shopfronts.ts decorateShopTemplate does, so a kit room and a street room of the same pand are the same family.
 *
 * Restaurants get tables (the `diningRoom` family) where the room atlas paints them: the second room block,
 * `?shopRooms2=1`. Pure; flags default to the page's.
 */
import { refinedTemplate } from '../shopKinds2.ts';
import { tradedTemplate } from '../shopTrades.ts';
import { shopStaleAllows, sureTierOf } from '../retailStaleness.ts';
import { TEMPLATE_LOOKS, type RetailTemplate } from '../retailTemplates.ts';
import { pandKey, type ShopTemplateTable } from './kitRetail.ts';
import type { KitShop } from './kitDress.ts';

export interface KitShopTable extends ShopTemplateTable {
  trade?: Record<string, string>;
  refine?: Record<string, string>;
  stale?: Record<string, [string, number, number, string?, (0 | 1)?]>;
  staleSure?: string[];
  gapSure?: string[];
}

const sureSets = new WeakMap<KitShopTable, Set<string>>();

/** The template and goods kind the street front of pand `pandId` draws, or null when the table has no business there. */
export function kitShopOf(table: KitShopTable, pandId: string, opts: { trades?: boolean; kinds2?: boolean; stale?: (id: string, sure: ReadonlySet<string>) => boolean } = {}): KitShop | null {
  const key = pandKey(pandId), row = table.buildings[key];
  if (!row) return null;
  const published = table.templates[row[0]];
  if (!published) return null;
  let sure = sureSets.get(table);
  if (!sure) sureSets.set(table, sure = sureTierOf(table));
  const succ = table.stale?.[key] && (opts.stale ?? shopStaleAllows)(key, sure) ? table.stale[key] : undefined;
  const template = succ?.[0] ?? refinedTemplate(tradedTemplate(published, table.trade?.[key], opts.trades), table.refine?.[key], opts.kinds2);
  const goods = (TEMPLATE_LOOKS as Record<string, { goods?: string } | undefined>)[template as RetailTemplate]?.goods;
  return { template, ...(goods ? { goods } : {}) };
}
