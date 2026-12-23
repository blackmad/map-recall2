/**
 * The other names a business is listed under, for search (David 2026-12-23: "the plug" and "Muziekhandel Sacksioni" did
 * not find De Plug and Sacksioni Guitarshop, though another listing at the same door has exactly those names).
 *
 * A wrong name sends a rider to a neighbour, so a listing counts as the same business only on evidence: the same own
 * words ("Sacksioni") at the same door or a few metres off, or the same website at the same door. Pure.
 */
import { addressKey, type Listing } from './listings.js';

export interface KnownBusiness { name: string; address?: string; website?: string }
type Near = ReadonlyArray<{ listing: Listing; m: number }>;

/** Same own words, no address on one of the two: metres apart at most (a pin is often on the pavement or in the yard). */
const NAME_REACH_M = 45;
/** Same own words at two written doors: only a neighbouring door ("Ruysdaelstraat 5" and "7"). */
const DOORS_APART = 4;

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'`´]/g, '').replace(/&/g, ' en ');
/** Words that say what a business is, its form or its city, not which one. */
const GENERIC = new RegExp(`^(${[
  'de|het|een|t|the|a|an|en|and|of|van|in|bij|aan|op|at|by|bv|vof|nv|[a-z]|amsterdam|adam|nederland|netherlands|oost|west|noord|zuid|centrum|jordaan|pijp|ijburg|damrak|rokin|dam|leidseplein|rembrandtplein',
  'cafe|eetcafe|grandcafe|koffie|coffee|coffeeshop|koffiehuis|espresso|espressobar|bar|pub|restaurant|ristorante|trattoria|pizzeria|pizza|bistro|brasserie|snackbar|cafetaria|lunchroom|lunch|eethuis|proeflokaal|bodega|hotel|hostel|club|keuken|kitchen|food|sushi|grill',
  'shop|store|winkel|boutique|studio|atelier|gallery|galerie|salon|kapper|kappers|kapsalon|barber|barbershop|hair|hairstyling|haarstudio|nails|nail|beauty|schoonheidssalon|massage|spa|fashion|mode|kleding|clothing|shoes|schoenen',
  'bakkerij|bakery|bakker|banketbakkerij|patisserie|slagerij|slager|butcher|vishandel|viswinkel|groenten|fruit|supermarkt|supermarket|market|markt|minimarket|avondwinkel|slijterij|wijnhandel|wijn|wine|wines|drinks|kaas|cheese|deli|delicatessen|chocolate|ijs|ijssalon',
  'boekhandel|books|bookstore|bookshop|antiquariaat|muziek|muziekhandel|music|guitar|guitars|gitaar|guitarshop|records|fietsen|fietsenwinkel|fiets|bikes|bike|rijwielen|rijwielhandel|bloemen|bloemist|flowers|florist|optiek|opticien|optician|apotheek|pharmacy|drogist|drogisterij',
  'tandarts|tandartsen|tandartspraktijk|dental|kliniek|clinic|praktijk|fysiotherapie|fysio|juwelier|jewelry|jewellery|jewelers|juweliers|antiek|antiques|interieur|interiors|meubelen|design|lampen|tabak|tabakshop|tobacco|wasserette|stomerij|makelaar|makelaars|makelaardij|garage|autobedrijf|telecom|phone|souvenirs|gifts|cadeaus|toys|speelgoed|sport|sports|gym|fitness|yoga|dierenwinkel',
].join('|')})$`);
const tokens = (s: string) => fold(s).split(/[^a-z0-9]+/).filter(Boolean);
const own = (s: string, street: ReadonlySet<string>) => tokens(s).filter(w => !GENERIC.test(w) && !street.has(w));

/** The names carry the same own words: all of the shorter's are in the longer's, or they are one word glued or split.
 *  A word of the shop's own street (`address`) tells nothing: "Damrak Supermarket" is not "Intertoys Damrak". */
export function sameOwnWords(a: string, b: string, address = ''): boolean {
  const street = new Set(tokens(address)), x = own(a, street), y = own(b, street);
  if (!x.length || !y.length) {
    // Only trade words on both ("The Plug" has its own; "Coffee Bar" has none): the articles apart, the very same words.
    const bare = (s: string) => tokens(s).filter(w => !/^(de|het|een|t|the|a|an|en|and|amsterdam|bv|vof)$/.test(w)).sort().join(' ');
    return !!bare(a) && bare(a) === bare(b);
  }
  const [s, l] = x.length <= y.length ? [x, y] : [y, x];
  // One short word from the middle of the other name is chance: "Coffee Break" and "Snackpoint Break Even".
  if (s.length === 1 && l.length > 1 && s[0].length <= 5 && l[0] !== s[0]) return false;
  if (s.join('').length >= 3 && s.every(w => l.includes(w))) return true;
  const gs = s.join(''), gl = l.join('');
  return gs === gl || (gs.length >= 6 && gl.startsWith(gs));
}

const SHARED_HOSTS = /(^|\.)(facebook|instagram|linktr|google|wixsite|squarespace|business|tiktok|twitter|x)\.(com|ee|site)$/;
const host = (url: string | undefined) => { try { const h = new URL(url ?? '').hostname.replace(/^www\./, ''); return SHARED_HOSTS.test(h) ? '' : h; } catch { return ''; } };
const doorsApart = (a: string, b: string) => { const [s, n] = a.split('|'), [t, k] = b.split('|'); return s === t ? Math.abs(Number(n) - Number(k)) : Infinity; };

/** Whether `other` is a listing of the business itself. `chain` branches share name and website with the next branch. */
export function isSameBusiness(shop: KnownBusiness, other: Listing, m: number): boolean {
  const mine = addressKey(shop.address), theirs = addressKey(other.address);
  if (sameOwnWords(shop.name, other.name, shop.address)) return mine && theirs ? doorsApart(mine, theirs) <= DOORS_APART : m <= NAME_REACH_M;
  // Another name altogether: the same site at the same written door.
  return !!host(shop.website) && host(shop.website) === host(other.website) && !!mine && mine === theirs;
}

const key = (s: string) => tokens(s).join('');
/** Words a search drops by itself (placeSearch.ts), so a name that only adds them is no other name. */
const EMPTY = /^(amsterdam|bv|b|v|vof|the|de|het|en|and)$/;
/** Every other name of the shop, its own spelling first left out; at most `max`. A name that another shop near by goes by (`taken`) stays that shop's. */
export function otherNames(shop: KnownBusiness, near: Near, taken: ReadonlySet<string> = new Set(), max = 5): string[] {
  const said = new Set([...tokens(shop.name), ...tokens(shop.address ?? '')]), seen = new Set([key(shop.name)]), out: string[] = [];
  for (const { listing, m } of [...near].sort((a, b) => a.m - b.m)) {
    const name = listing.name.replace(/\s+/g, ' ').trim(), k = key(name);
    if (!k || seen.has(k) || taken.has(k) || name.length > 80 || tokens(name).every(w => EMPTY.test(w) || said.has(w)) || !isSameBusiness(shop, listing, m)) continue;
    seen.add(k); out.push(name);
    if (out.length === max) break;
  }
  return out;
}
/** The address another listing of the same business gives, for a shop whose own record has none. */
export function addressFromOthers(shop: KnownBusiness, near: Near): string {
  return [...near].sort((a, b) => a.m - b.m).find(c => c.listing.address && addressKey(c.listing.address) && isSameBusiness(shop, c.listing, c.m))?.listing.address ?? '';
}
export const nameKey = key;
