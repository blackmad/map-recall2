// Independent-business shopfront templates (lane retail-categories-20261128; David 2026-11-28: "I notice a lot of empty
// retail fronts - what other sorts of retail categories would we need to add to get better coverage on high streets?").
//
// The census of the fifteen ridden high streets (scripts/retail-ground/high-street-census.ts,
// docs/reports/retail-categories-20261128.md) found 947 shop ground floors drawn as the plain measured pui with no
// template; 669 of them have an OSM business whose category no template covers. The type templates for those
// categories existed only for chains (retailTemplates.ts CHAIN_TYPE_TEMPLATES, drawn under the chain's own board), so an
// independent restaurant, boutique, takeaway, salon or minimarket drew an empty window. These templates give the
// independents a front of their kind, lettered with the business's name, its window the existing goods cell of the
// kind (retailGoods.ts), so no texture layer is added.
//
// Looks read from 13-14 panorama cuts per category on those streets (data.amsterdam.nl panoramas, CC BY 4.0;
// scripts/retail-ground/front-photos.ts, contact sheets scripts/retail-ground/category-contact.ts):
//   eatery       restaurants: a dark charcoal board or none, cream letters, warm dim room with tables.
//   takeaway     fast food: a charcoal board, white letters, lit counter and menu.
//   boutique     clothes, shoes, bags: a pale board or plain surround, dark small letters, a lit room of racks.
//   beautySalon  beauty, nails, massage: white surrounds and board, small dark letters, the treatment chair.
//   minimarket   independent supermarkets and night shops: white board, red letters, packed lit shelves.
//   coffeeBar    cafés that are not brown cafés: a pale front, small letters, a warm room with tables.
//
// `?retailIndie=0` (RETAIL_INDIE=0 in Node) turns them off: templateForTags returns what it did before and a staged row
// of one of these templates is not drawn (the front is the plain pui, as before). Absent rows: nothing changes.
// Only templates in INDIE_ACCEPTED draw; a category that lost its blind A/B stays off.
import type { GoodsKind } from './retailGoods.js';

export const INDIE_TEMPLATES = ['eatery', 'takeaway', 'boutique', 'beautySalon', 'minimarket', 'coffeeBar'] as const;
export type IndieTemplate = (typeof INDIE_TEMPLATES)[number];

export const RETAIL_INDIE_DEFAULT = true;
export function retailIndieEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]retailIndie=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v === undefined ? RETAIL_INDIE_DEFAULT : v === '1';
}
let cached: boolean | undefined;
/** The flag for this page, worker (engine/workerPool.ts forwards it) or process; a test sets `__canalRecallRetailIndie`. */
export function retailIndieOn(): boolean {
  const g = globalThis as { __canalRecallRetailIndie?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallRetailIndie === 'boolean') return g.__canalRecallRetailIndie;
  return (cached ??= retailIndieEnabled(g.location?.search ?? null, g.process?.env?.RETAIL_INDIE ?? null));
}

/** The templates that won their blind photo A/B (photo | today | with, fresh opus judge, 4 fronts each on Javastraat, Van
 *  Woustraat, Utrechtsestraat, Albert Cuypstraat, Ferdinand Bolstraat, Jan Pieter Heijestraat; 2026-11-29, sheets from
 *  scripts/retail-ground/category-ab.ts). with : today : same-or-unjudgeable
 *    coffeeBar 3:0:1, takeaway 2:0:2, boutique 2:1:1, minimarket 2:1:1   accepted
 *    eatery 1:2:1, beautySalon 1:2:1                                      lost: many real restaurant and salon fronts are
 *      dark glass with no board, and a board and a room the photo lacks read worse than the plain pui. Their rows stay
 *      staged and undrawn; a later look (no board unless the photo has one) can re-run the A/B. */
export const INDIE_ACCEPTED: ReadonlySet<IndieTemplate> = new Set<IndieTemplate>(['takeaway', 'boutique', 'minimarket', 'coffeeBar']);
export const isIndieTemplate = (t: string): t is IndieTemplate => (INDIE_TEMPLATES as readonly string[]).includes(t);
/** An indie template draws: the flag is on and it won its A/B. */
export const indieDrawn = (t: string): boolean => isIndieTemplate(t) && retailIndieOn() && INDIE_ACCEPTED.has(t);

const has = (list: string | undefined, re: RegExp) => !!list && list.toLowerCase().split(/[;,]/).some(v => re.test(v.trim()));
/**
 * The independent template for an OSM business no other rule claims (retailTemplates.ts templateForTags calls this
 * last, so every chain and type rule keeps its pands), or null. Upper-floor businesses are the caller's to drop.
 */
export function indieTemplateForTags(tags: Record<string, string>): IndieTemplate | null {
  if (!retailIndieOn()) return null;
  const { amenity, shop } = tags;
  if (amenity === 'restaurant') return 'eatery';
  if (amenity === 'fast_food') return 'takeaway';
  if (amenity === 'cafe') return 'coffeeBar';
  if (shop === 'clothes' || shop === 'shoes' || shop === 'bag' || shop === 'boutique' || shop === 'fashion_accessories' || shop === 'fashion') return 'boutique';
  if (shop === 'beauty' || shop === 'massage' || shop === 'nails' || has(tags.beauty, /^nails$/)) return 'beautySalon';
  if (shop === 'convenience' || shop === 'supermarket') return 'minimarket';
  return null;
}

/** The looks (retailTemplates.ts TemplateLook fields; typed there to keep the import one way). */
export const INDIE_LOOKS: Record<IndieTemplate, { fascia: string; letters: string; word: 'name'; content: 'counter' | 'shelves' | 'salon'; lit: boolean; goods: GoodsKind; face: 'serif' | 'condensed' | 'script' }> = {
  eatery: { fascia: '#2b2724', letters: '#efe6d2', word: 'name', content: 'counter', lit: false, goods: 'cafe', face: 'serif' },
  takeaway: { fascia: '#232323', letters: '#ffffff', word: 'name', content: 'counter', lit: true, goods: 'fastfood', face: 'condensed' },
  boutique: { fascia: '#e9e6e0', letters: '#262626', word: 'name', content: 'shelves', lit: true, goods: 'clothing', face: 'serif' },
  beautySalon: { fascia: '#f1eeea', letters: '#4a3a40', word: 'name', content: 'salon', lit: true, goods: 'hair', face: 'script' },
  minimarket: { fascia: '#f4f2ee', letters: '#c4161c', word: 'name', content: 'shelves', lit: true, goods: 'aisles', face: 'condensed' },
  coffeeBar: { fascia: '#ece8df', letters: '#3a2e26', word: 'name', content: 'counter', lit: false, goods: 'cafe', face: 'script' },
};
