/**
 * What furnishes a bespoke front's room (lane 2d-m; the runtime is kitRetail/bespokeRooms.ts, the driver
 * scripts/block-face/bespoke-rooms.ts). One record per pand whose ground shopfront the bespoke-slot sweep kept baked
 * (bespokeSlot.ts `keep`), in this order:
 *
 * - a face with baked display rooms (`continuity.shopRooms`, P.C. Hooftstraat): the baked rooms' own rule
 *   (shopRoomTris.ts shopRoomArchetype on the photo's category, its name and display colour), so the door light's room
 *   is the display rooms' room;
 * - the live tenant (shop-templates.json) when the front draws no logo or the logo names it (exactly, `liveMatches`, or
 *   under another spelling, `aliasMatches`): its template's archetype (or its brand's type), its name;
 * - otherwise the drawn logo's brand type (BRAND_ARCH: jewellers and watchmakers, luggage and leather houses), else the
 *   ground floor's photo category, with the logo's name;
 * - nothing (the front stays as it is) for a temporary front (hoarding, empty, to let), a vacant category, a protected
 *   building's name, or a front with no tenant, logo or category on record. Names are never invented.
 *
 * Pure: the driver supplies the live table lookups.
 */
import type {ShopfrontIntent} from '../buildingRecipe/intent.ts';
import {archetypeFor} from '../shopProps/archetypes/theme.ts';
import {isProtectedName} from '../retailBays/safeguard.ts';
import type {BespokeRoomShop} from '../kitRetail/bespokeRooms.ts';
import {aliasMatches, liveMatches, nameKey, TEMPORARY_FRONT} from './bespokeSlot.ts';
import {shopRoomArchetype} from './shopRoomTris.ts';

/** A brand whose type the live template does not say (a jeweller on a `clothes` row), by `nameKey`. */
export const BRAND_ARCH: Readonly<Record<string, string>> = {
  CARTIER: 'jeweller', TIFFANY: 'jeweller', 'TIFFANY CO': 'jeweller', 'TIFFANY COMPANY': 'jeweller', BVLGARI: 'jeweller', BULGARI: 'jeweller',
  CHOPARD: 'jeweller', 'CHOPARD BOUTIQUE': 'jeweller', 'VAN CLEEF ARPELS': 'jeweller', 'VAN CLEEF': 'jeweller', GASSAN: 'jeweller',
  'SCHAAP CITROEN': 'jeweller', 'TAG HEUER': 'jeweller', ROLEX: 'jeweller', OMEGA: 'jeweller', MONTBLANC: 'jeweller',
  RIMOWA: 'luggage', LONGCHAMP: 'luggage', MULBERRY: 'luggage', SAMSONITE: 'luggage', 'LOUIS VUITTON': 'luggage',
};
export const brandArch = (name?: string | null): string | undefined => (name ? BRAND_ARCH[nameKey(name)] : undefined);

const slug = (s?: string | null) => (s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const swatchHex = (s?: string | null) => (s && /^#[0-9a-f]{6}$/i.test(s) ? s.toLowerCase() : undefined);

export interface BespokeRoomInput {
  shopfront: Partial<ShopfrontIntent>;
  groundFloor?: {category?: string | null; use?: string | null; name?: string | null} | null;
  /** The face bakes display rooms (`continuity.shopRooms`). */
  bakedRooms: boolean;
  /** The live tenant's template (kitShop.ts kitShopOf) and word, or null; every live name on the pand (bespokeSlot.ts). */
  live: {template: string; word?: string} | null;
  liveNames: readonly string[];
  /** Names that must not take a shop room (the face id, the house's address and name). */
  names: readonly string[];
}

export type BespokeRoomDecision = {room: BespokeRoomShop; why: string} | {room: null; why: string};

export function decideBespokeRoom(x: BespokeRoomInput): BespokeRoomDecision {
  const sf = x.shopfront, gf = x.groundFloor ?? {};
  const prot = x.names.find(n => isProtectedName(n));
  if (prot) return {room: null, why: `protected building (${prot})`};
  const temporary = sf.evidence ? TEMPORARY_FRONT.exec(sf.evidence)?.[0] : undefined;
  if (temporary) return {room: null, why: `temporary front on the photo (${temporary}): no room`};
  const display = swatchHex(typeof sf.display === 'string' ? sf.display : undefined);
  const withDisplay = (r: BespokeRoomShop): BespokeRoomShop => (display ? {...r, display} : r);
  const vacant = (a: string) => a === 'vacant';
  if (x.bakedRooms) {
    const name = sf.name ?? gf.name ?? undefined;
    const arch = shopRoomArchetype({category: gf.category, use: gf.use, name});
    if (vacant(arch)) return {room: null, why: 'vacant ground floor'};
    return {room: withDisplay({arch, ...(name ? {name} : {}), source: 'baked'}), why: `the face's baked display rooms' archetype (${gf.category ?? gf.use ?? 'no category'})`};
  }
  const sign = sf.sign && typeof sf.sign === 'object' && sf.sign.text ? sf.sign.text : undefined;
  if (x.live && (!sign || liveMatches(sign, x.liveNames) || aliasMatches(sign, x.liveNames))) {
    const alias = !!sign && !liveMatches(sign, x.liveNames);
    const name = alias ? sign : x.live.word;
    const arch = brandArch(x.live.word) ?? brandArch(sign) ?? archetypeFor(x.live.template, slug(x.live.word));
    if (vacant(arch)) return {room: null, why: 'vacant live row'};
    return {room: withDisplay({arch, ...(name ? {name} : {}), source: alias ? 'alias' : 'live'}), why: `live tenant ${x.live.word ?? x.live.template} (${x.live.template})${alias ? `, logo ${sign} (alias)` : ''}`};
  }
  const brand = brandArch(sign);
  if (brand) return {room: withDisplay({arch: brand, name: sign!, source: 'brand'}), why: `logo ${sign}: a ${brand}`};
  if (gf.category || gf.use) {
    const arch = shopRoomArchetype({category: gf.category, use: gf.use, name: sign});
    if (vacant(arch)) return {room: null, why: 'vacant ground floor'};
    return {room: withDisplay({arch, ...(sign ? {name: sign} : {}), source: 'category'}), why: `photo category ${gf.category ?? gf.use}${sign ? `, logo ${sign}` : ''}${x.live ? ` (live ${x.live.word ?? x.live.template} differs from the logo)` : ''}`};
  }
  return {room: null, why: 'no live tenant, brand or category on record'};
}
