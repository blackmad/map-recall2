/** The words and links of a shop's card (overlay/ShopCard.tsx draws them). Only what the data says; unknown lines are absent. */
import type { ShopEntry } from './format.ts';
import { hoursToday, type HoursToday } from './hours.ts';

export type ShopLinkId = 'website' | 'wikipedia' | 'maps' | 'osm';
export interface ShopLink {
  id: ShopLinkId;
  href: string;
  /** A name to print as it stands ("hetkoffiecultuurcentrum.nl", "Instagram"). */
  site?: string;
  /** The link is about the chain, not this branch. */
  chain?: boolean;
}
export interface ShopCardModel {
  key: string;
  name: string;
  /** "coffee shop", without its article; '' when no source says. */
  kind: string;
  address: string;
  line: string;
  hours: HoursToday | null;
  links: ShopLink[];
  /** Why the address and the map links are held back: the ride may still ask for this street, or finding an address is the game. */
  held: '' | 'street' | 'delivery';
  building: { text: string; href: string } | null;
  compact: boolean;
}

const SOCIAL: ReadonlyArray<[RegExp, string]> = [[/(^|\.)(facebook\.com|fb\.com)$/, 'Facebook'], [/(^|\.)instagram\.com$/, 'Instagram'], [/(^|\.)linktr\.ee$/, 'Linktree']];
function siteName(href: string): string {
  const host = new URL(href).hostname.replace(/^www\./, '');
  return SOCIAL.find(([re]) => re.test(host))?.[1] ?? host;
}

/** Google Maps' own search link (no key): the name and address, else the name at the front's point. */
export function googleMapsUrl(shop: Pick<ShopEntry, 'key' | 'name' | 'address' | 'at'>): string {
  // Panden outside the municipality (another number than 0363) keep the point: their town is not in the data.
  if (shop.address && shop.key.startsWith('0363')) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${shop.name}, ${shop.address}, Amsterdam`)}`;
  return `https://www.google.com/maps/search/${encodeURIComponent(shop.name)}/@${shop.at[1]},${shop.at[0]},19z`;
}
const OSM_TYPES: Readonly<Record<string, string>> = { n: 'node', w: 'way', r: 'relation' };
export function osmPage(id: string | undefined): string {
  const m = /^([nwr])(\d+)$/.exec(id ?? '');
  return m ? `https://www.openstreetmap.org/${OSM_TYPES[m[1]]}/${m[2]}` : '';
}

export interface ShopCardOptions {
  now: Date;
  compact: boolean;
  /** Set: say nothing that places the shop on a street. */
  held: ShopCardModel['held'];
  /** Hides a street that is being asked or may be next, wherever it stands in a text. */
  mask: (text: string) => string;
  building: { text: string; href: string } | null;
}

export function shopCardModel(shop: ShopEntry, o: ShopCardOptions): ShopCardModel {
  const name = o.mask(shop.name), spoilt = name !== shop.name, links: ShopLink[] = [];
  // A shop named for the street under question: its site and article say the name too.
  if (shop.website && !spoilt) links.push({ id: 'website', href: shop.website, site: siteName(shop.website), ...(shop.chainSite ? { chain: true } : {}) });
  if (shop.wikipedia && !spoilt) links.push({ id: 'wikipedia', href: shop.wikipedia, ...(shop.chainArticle ? { chain: true } : {}) });
  if (!o.held) {
    links.push({ id: 'maps', href: googleMapsUrl(shop) });
    const osm = osmPage(shop.osm);
    if (osm) links.push({ id: 'osm', href: osm });
  }
  return {
    key: shop.key, name, kind: shop.kind.replace(/^an? /, ''), address: o.held ? '' : shop.address, line: o.mask(shop.line ?? ''),
    hours: hoursToday(shop.hours, o.now), links, held: o.held, compact: o.compact,
    building: o.building?.text ? { text: o.mask(o.building.text), href: o.held ? '' : o.building.href } : null,
  };
}
