// Lane shop-tenant-data-20261211 (R6b, David's notes 2d5109da "this store is out of date - how can we detect that in
// advance?" and 9d0e94b4): a staleness score per shopfront row, from the open sources already in the repo, so an
// out-of-date OSM shop goes to a review list (and, with `?shopStale=1`, to the business now at its address) instead of
// being lettered on the front for years. Nothing is dropped silently.
//
// Each row is the OSM business (name, address, check_date, last edit) plus the source records near it:
//   fsq        Foursquare OS Places, open, with date_refreshed
//   fsqClosed  Foursquare OS Places with date_closed (fsq-places.py --closed)
//   overture   Overture Maps places (status, confidence, the datasets behind it)
//   horeca       Amsterdam's horeca licence register (status, begin, end)
//   gemeenteblad Amsterdam Gemeenteblad "(Nieuw)" exploitatievergunning notices (public domain)
//   read         a sign read off a dated street panorama (sign-reads.json)
// Signals raise the score (the shop is gone, or another business holds its address); confirmations lower it (a
// same-name record at its address refreshed since, an OSM check_date, a valid licence, a panorama read). A record
// confirms only a row whose address it shares (or, with no address, one within CONFIRM_M), so a chain branch round
// the corner does not keep a closed one alive. Pure: Node scripts (scripts/retail-ground/staleness.ts) and tests.

import { sameName, MATCH_M } from './retailSources.js';
import { signWord } from './retailTemplates.js';

export type StaleSource = 'fsq' | 'fsqClosed' | 'overture' | 'horeca' | 'gemeenteblad' | 'read';
export type Evidence = {
  source: StaleSource; id: string; name: string; d: number;
  /** "Street 12-H" as the source writes it. */
  addr?: string | null;
  /** fsq: date_refreshed; fsqClosed: date_closed; horeca: begin; gemeenteblad: publication date; read: the panorama's date. */
  date?: string | null;
  /** horeca: licence end. */
  end?: string | null;
  /** overture: open / permanently_closed / null; horeca: Verleend / ...; gemeenteblad: Verleend / Aanvraag / ...; read: its verdict. */
  status?: string | null;
  /** overture: confidence; read: conf. */
  conf?: number;
  /** overture: the datasets behind the record. */
  via?: readonly string[];
  /** Whether the record is a business that keeps a street-level shopfront (the caller's category test). */
  front?: boolean;
  /** OSM-style tags for a successor (fsqTags, the licence category, the notice category, the read's tag). */
  tags?: Record<string, string>;
  /** Normalized BAG unit key ("street|nr|letter") when resolved against BAG units. */
  unitKey?: string | null;
  /** BAG 16-digit pand IDs (no prefix) holding this record's BAG unit, when resolved. */
  pands?: readonly string[];
};
export type StaleRow = {
  name: string; street?: string; housenumber?: string;
  /** BAG 16-digit pand ID (with or without NL.IMBAG.Pand. prefix) for BAG-unit bay matching. */
  pand?: string;
  /** Normalized BAG unit key ("street|nr|letter") for this row's bay, when resolved. */
  unitKey?: string | null;
  /** OSM check_date (or check_date:opening_hours / survey:date, the newest). */
  checkDate?: string;
  /** OSM node's last edit (Overpass `out meta`), YYYY-MM-DD. */
  edited?: string;
  /** The OSM node was deleted after the Overpass cache the extract was built from. */
  deleted?: boolean;
  /** A chain branch: reads `stale` only on evidence about its own address (verdictOf). */
  chain?: boolean;
  /** amenity restaurant / cafe / bar / pub / fast_food: the licence register should list it. */
  horeca?: boolean;
  near: readonly Evidence[];
};
export type SignalKind =
  | 'osmDeleted' | 'fsqClosed' | 'overtureClosed' | 'superseded' | 'moved' | 'licenceEnded' | 'readOther' | 'noSource' | 'fsqOld' | 'osmOld' | 'duplicate'
  | 'fsqFresh' | 'overtureOpen' | 'licenceValid' | 'gemeentebladValid' | 'readMatch' | 'osmChecked' | 'osmEdited';
export type Signal = { kind: SignalKind; w: number; ref?: string; date?: string };
export type StaleVerdict = 'stale' | 'check' | 'ok';
export type StaleScore = { score: number; verdict: StaleVerdict; signals: Signal[]; successor?: Evidence };

/** Score at or above: listed `stale` (and swapped for its successor under `?shopStale=1`). */
export const STALE_AT = 3;
/** Score at or above: listed `check` (review only). */
export const CHECK_AT = 2;
/** A record with no address confirms a row only this close (m). */
export const CONFIRM_M = 15;
/** A record of another business at the row's address counts only this close (m): addresses repeat across the city,
 *  and a record further off with this address has a wrong address or point (Gall & Gall 'at 95', 37 m away). */
export const ADDRESS_M = 25;
/** Fresh: fallback cutoff when no rolling date is supplied; OSM checks/edits use this floor. */
export const FRESH_FROM = '2025-01-01';
/** FSQ recency rule: a place refreshed within the last 18 months beats OSM (when the BAG unit matches). */
export const FSQ_RECENCY_MONTHS = 18;
/** Two fresh FSQ records refreshed within this many days of each other are treated as co-existing neighbours
 *  (e.g. Dubble and Monks at Bilderdijkstraat 46, refreshed 5 days apart) rather than one superseding the other. */
export const FSQ_COEXIST_DAYS = 90;
/** Old: an FSQ refresh or OSM edit before this, with nothing newer. */
export const OLD_BEFORE = '2022-01-01';
/** Overture records count from this confidence; records only from business registers (BrightQuery) say where a company
 *  is registered, not that it keeps a shopfront, so they never supersede. */
export const OVERTURE_CONF = 0.8;

/** Return ISO YYYY-MM-DD `months` calendar months before `today` (clamping month-end days). */
export function monthsBefore(today: string, months: number): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(today);
  if (!m) return FRESH_FROM;
  const y = Number(m[1]), mo = Number(m[2]) - 1 - months, d = Number(m[3]);
  const targetY = y + Math.floor(mo / 12), targetMo = ((mo % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(targetY, targetMo + 1, 0)).getUTCDate();
  return new Date(Date.UTC(targetY, targetMo, Math.min(d, lastDay))).toISOString().slice(0, 10);
}

/** Whether an FSQ `date_refreshed` falls within the last FSQ_RECENCY_MONTHS (18 months) of `today`. */
export function isFsqRecent(date: string | null | undefined, today: string): boolean {
  return !!date && date >= monthsBefore(today, FSQ_RECENCY_MONTHS);
}

/** Days elapsed from ISO date `a` to ISO date `b` (positive when `b` is later than `a`). */
function daysBetween(a: string, b: string): number {
  return (Date.parse(b) - Date.parse(a)) / 864e5;
}

const stripPandPrefix = (p: string) => p.replace(/^NL\.IMBAG\.Pand\./, '');

/**
 * Whether `e` can occupy `row`'s BAG bay:
 * - If both carry a normalized `unitKey`, they must match.
 * - If `row.pand` and `e.pands` (non-empty) are both known, `e.pands` must include `row.pand`.
 * When BAG unit metadata is absent on either side, returns true (address matching still applies).
 */
export function sameBagBay(row: Pick<StaleRow, 'pand' | 'unitKey'>, e: Pick<Evidence, 'pands' | 'unitKey'>): boolean {
  if (row.unitKey && e.unitKey && row.unitKey !== e.unitKey) return false;
  if (row.pand && e.pands?.length) {
    const rp = stripPandPrefix(row.pand);
    if (!e.pands.some(p => stripPandPrefix(p) === rp)) return false;
  }
  return true;
}

const isGemeentebladActive = (e: Evidence) => e.source === 'gemeenteblad' && /^(Verleend|Aanvraag)$/i.test(e.status ?? '');

const streetNorm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\b(eerste)\b/, '1e').replace(/\b(tweede)\b/, '2e').replace(/\b(derde)\b/, '3e').replace(/[^a-z0-9]/g, '');
export type GroundAddress = { street: string; nr: number; letter: string; upper: boolean };
/** Parse "De Clercqstraat 24-H", "Jan Pieter Heijestraat 119A", "De Clercqstraat 34-3" (a floor). The H, hs, huis
 *  suffix is the ground floor; a number, I-IV or "1e"-style suffix an upper one. */
export function parseGroundAddress(street: string | undefined | null, housenumber?: string | null): GroundAddress | null {
  let st = street ?? '', hn = housenumber ?? '';
  if (!housenumber) {
    // One string: the street is everything before the first number, the rest the number (city and postcode cut).
    const m = /^\s*(.*?\D)\s*(\d+.*)$/.exec((street ?? '').replace(/,.*$/, '').replace(/\s+amsterdam\s*$/i, '').replace(/\b\d{4}\s?[A-Z]{2}\b.*$/, ''));
    if (!m) return null;
    st = m[1]; hn = m[2];
  }
  const m = /^\s*(\d+)\s*(?:([a-gi-zA-GI-Z])(?![a-zA-Z]))?\s*(?:[-\s/,]*\s*(.*))?$/.exec(hn);
  if (!m || !st.trim()) return null;
  const add = (m[3] ?? '').trim().toLowerCase();
  const upper = /^(\d{1,2}|[1-9]\s*(e|de|ste|hoog)?|i{1,3}|iv|b\d|boven|[1-9]\s*hg)$/.test(add) && !/^h(s|uis)?$/.test(add);
  return { street: streetNorm(st), nr: Number(m[1]), letter: (m[2] ?? '').toUpperCase(), upper };
}
/** Same ground-floor address: same street and number; a letter both state must agree. */
export function sameGroundAddress(a: GroundAddress | null, b: GroundAddress | null, strictLetter = false): boolean {
  if (!a || !b || a.street !== b.street || a.nr !== b.nr) return false;
  // Strict (another business's claim on this front): 18 and 18A are two units (Pita Queen at Utrechtsestraat 18 is not
  // the successor of Property Of... at 18A; In de Wildeman at Kolksteeg 3B is not the shop at 3).
  return strictLetter ? a.letter === b.letter : !a.letter || !b.letter || a.letter === b.letter;
}

// Trade words that say what a business is: two names sharing only these are not one business.
const TRADE = new Set(['steak', 'steakhouse', 'house', 'food', 'foods', 'kitchen', 'pizza', 'pizzeria', 'sushi', 'grill', 'shop', 'store', 'coffee', 'wine', 'deli', 'bakery', 'bakkerij', 'bakker', 'kapper', 'kapsalon', 'hair', 'salon', 'studio', 'beauty', 'nails', 'fashion', 'market', 'markt', 'supermarkt', 'supermarket', 'snack', 'snackbar', 'lunch', 'lounge', 'kebab', 'shoarma', 'burger', 'burgers', 'noodle', 'noodles', 'thai', 'turkish', 'italian', 'indian', 'china', 'chinese', 'japanese', 'restaurant', 'eethuis', 'cafe', 'bar', 'amsterdam', 'west', 'oost', 'noord', 'zuid', 'centrum', 'firma', 'store', 'boutique', 'mode', 'optiek', 'fietsen', 'bikes', 'dental', 'tandarts', 'apotheek', 'drogist', 'slagerij', 'groente', 'fruit', 'bloemen', 'flowers', 'tattoo', 'barber', 'barbershop', 'nail', 'spa', 'yoga', 'gym', 'fitness', 'smoke', 'tabak', 'phone', 'repair', 'telecom', 'travel', 'reizen', 'makelaar', 'makelaardij', 'company', 'group', 'design', 'art', 'gallery', 'galerie', 'van', 'den', 'der', 'la', 'le', 'el', 'il']);
const tokens = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['\u2019`´]/g, '').split(/[^a-z0-9]+/).filter(Boolean);
function editWithin(a: string, b: string, k: number): boolean {
  if (Math.abs(a.length - b.length) > k) return false;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length] <= k;
}
/** One business under two spellings (Angus Steak House / Angus American Steakhouse, Firma Stroop / Fa. Stroop
 *  Stroopwafels, Attila / Atilla, Louf / Loof): sameName, or a shared distinctive word of 4+ letters, or names within two edits.
 *  Used so a renamed record of the same business never reads as a successor. */
export function looseSameName(a: string, b: string): boolean {
  if (sameName(a, b)) return true;
  const x = tokens(a).filter(t => t.length >= 4 && !TRADE.has(t)), y = new Set(tokens(b).filter(t => t.length >= 4 && !TRADE.has(t)));
  if (x.some(t => y.has(t) || [...y].some(u => t.length >= 4 && u.length >= 4 && t[0] === u[0] && editWithin(t, u, 1)) || [...y].some(u => (u.startsWith(t) || t.startsWith(u)) && Math.min(t.length, u.length) >= 5))) return true;
  // A short one-word name (Roz, Mook) is the business when the other names it among trade words (Grillroom Shoarma "ROZ").
  const short = (p: string, q: string) => { const w = tokens(p).filter(t => !TRADE.has(t)); return w.length === 1 && w[0].length >= 3 && tokens(q).includes(w[0]); };
  if (short(a, b) || short(b, a)) return true;
  const ja = tokens(a).join(''), jb = tokens(b).join('');
  return ja.length >= 5 && jb.length >= 5 && editWithin(ja, jb, 2);
}

/** Longest board word a successor keeps whole (signWord stops at 14, which cut "Jan Pieter IJsje" to "JAN PIETER"). */
export const SUCCESSOR_WORD_MAX = 18;
/**
 * The board word for a successor (only the `stale` map, so `?shopStale=1`; signWord's own output is unchanged): the
 * whole name when it fits SUCCESSOR_WORD_MAX, else its own (non-trade) words, whole words only. A possessive 's joins
 * its word (CHEECH CHONGS), an elided l' goes (ANTICA DA MICHELE), a branch number ("2e") and filler words go.
 */
const WORD_STOP = /^(COFFEESHOP|COFFEE|SHOP|CAFE|EETCAFE|AMSTERDAM|BV|THE|DE|HET|IN|EN|VAN|AND|\d+E)$/;
// Trade words a long name sheds first (the board letters the business, not what it is).
const WORD_TRADE = new Set(['RESTAURANT', 'RISTORANTE', 'KITCHEN', 'KEUKEN', 'BAR', 'GRILL', 'BISTRO', 'BRASSERIE', 'PIZZERIA', 'SNACKBAR', 'CAFETARIA', 'PROEFLOKAAL', 'BIERPROEFLOKAAL', 'BURGERHOUSE', 'JAPANSE', 'JAPANESE', 'SUSHI', 'TRATTORIA', 'LUNCHROOM', 'ESPRESSO']);
export function successorWord(name: string): string {
  const clean = name.replace(/['’]s\b/gi, 's').replace(/\s+\d+e$/i, '').replace(/\s*\(.*\)\s*$/, '').replace(/\b[ldLD]['’](?=\w)/g, '');
  const words = clean.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9 ]+/g, ' ').split(/\s+/).filter(w => w && !WORD_STOP.test(w));
  if (words.join(' ').length <= SUCCESSOR_WORD_MAX) return words.join(' ');
  // Too long: the business's own words, whole words only up to the limit (BIERPROEFLOKAAL IN DE WILDEMAN -> WILDEMAN).
  const own = words.filter(w => !WORD_TRADE.has(w)), use = own.length ? own : words;
  let out = '';
  for (const w of use) { const next = out ? `${out} ${w}` : w; if (next.length > SUCCESSOR_WORD_MAX) break; out = next; }
  return out || (use[0] ?? '').slice(0, SUCCESSOR_WORD_MAX);
}

const newest = (...ds: Array<string | null | undefined>) => ds.filter((d): d is string => !!d).sort().pop();
const SUCCESSOR_RANK: Record<StaleSource, number> = { read: 0, gemeenteblad: 1, horeca: 2, fsq: 3, overture: 4, fsqClosed: 9 };

/**
 * The row's staleness. `today` is the licence-end and 18-month FSQ recency comparison (YYYY-MM-DD).
 */
export function scoreStaleness(row: StaleRow, today: string): StaleScore {
  const own = parseGroundAddress(row.street, row.housenumber);
  const fsqCutoff = monthsBefore(today, FSQ_RECENCY_MONTHS);
  const signals: Signal[] = [];
  const add = (kind: SignalKind, w: number, e?: Evidence, date?: string | null) => signals.push({ kind, w, ...(e ? { ref: `${e.source}:${e.id}` } : {}), ...(date ? { date } : {}) });
  const near = row.near.filter(e => e.d <= MATCH_M);
  const same = near.filter(e => sameName(row.name, e.name));
  // Where a same-name record says the business is: at this row's address, else (no address on either side) close by.
  // Addresses are sloppy (Klopper & Stolk at 93 in FSQ, 95 in OSM), so a record this close confirms whatever it says.
  const here = (e: Evidence) => { const a = e.addr ? parseGroundAddress(e.addr) : null; return e.d <= CONFIRM_M || (!!own && !!a && sameGroundAddress(own, a)); };
  // At its own front the looser match confirms too: the register's 'Grillroom Shoarma "ROZ"' is OSM's Roz.
  const sameHere = near.filter(e => looseSameName(row.name, e.name)).filter(here);

  // Confirmations: the newest evidence that this business is at this front.
  const fsqHere = sameHere.filter(e => e.source === 'fsq');
  const fsqNew = newest(...fsqHere.map(e => e.date));
  if (fsqNew && fsqNew >= fsqCutoff) add('fsqFresh', -2, fsqHere.find(e => e.date === fsqNew), fsqNew);
  const lic = sameHere.filter(e => e.source === 'horeca');
  const licValid = lic.find(e => /^(Deels )?verleend$/i.test(e.status ?? '') && (!e.end || e.end >= today));
  if (licValid) add('licenceValid', -2, licValid, licValid.date);
  else if (row.horeca && lic.length && lic.every(e => e.end && e.end < today)) add('licenceEnded', 2, lic[0], lic[0].end);
  const gmbHere = sameHere.filter(isGemeentebladActive);
  const gmbValid = gmbHere.sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))[0];
  if (gmbValid) add('gemeentebladValid', -2, gmbValid, gmbValid.date);
  const ovOpen = sameHere.find(e => e.source === 'overture' && e.status === 'open' && (e.conf ?? 0) >= 0.9 && e.via?.some(v => v !== 'BrightQuery' && v !== 'Overture'));
  if (ovOpen) add('overtureOpen', -1, ovOpen);
  const read = row.near.find(e => e.source === 'read');
  if (read && read.status === 'match' && (read.conf ?? 0) >= 0.6) add('readMatch', -3, read, read.date);
  if (read && /^(other|vacant|noShop)$/.test(read.status ?? '') && (read.conf ?? 0) >= 0.6) add('readOther', 3, read, read.date);
  if (row.checkDate && row.checkDate >= FRESH_FROM) add('osmChecked', -2, undefined, row.checkDate);
  else if (row.edited && row.edited >= FRESH_FROM) add('osmEdited', -1, undefined, row.edited);
  const confirmedOn = newest(fsqNew, licValid?.date, gmbValid?.date, read?.status === 'match' ? read.date : undefined, row.checkDate, row.edited && row.edited >= FRESH_FROM ? row.edited : undefined);

  if (row.deleted) add('osmDeleted', 3);
  // Closed: FSQ's closed record at this front, newer than every confirmation.
  const closed = sameHere.filter(e => e.source === 'fsqClosed' && e.date && (!confirmedOn || e.date > confirmedOn));
  if (closed.length && !(fsqNew && closed.every(e => e.date! < fsqNew))) add('fsqClosed', 3, closed[0], closed[0].date);
  const ovSame = same.filter(e => e.source === 'overture');
  if (ovSame.length && ovSame.every(e => e.status === 'permanently_closed') && !(row.checkDate && row.checkDate >= FRESH_FROM)) add('overtureClosed', 2, ovSame[0]);

  // Superseded: another business that keeps a shopfront holds this ground-floor address (and BAG bay), seen after every confirmation.
  let successor: Evidence | undefined;
  if (own && !own.upper) {
    // Two live neighbours refreshed in the same FSQ crawl (e.g. Dubble & Monks at Bilderdijkstraat 46, 5 days apart)
    // do not supersede each other on FSQ recency alone.
    const fsqCoexists = (d: string) => !!fsqNew && fsqNew >= fsqCutoff && daysBetween(fsqNew, d) <= FSQ_COEXIST_DAYS;
    const rivals = row.near.filter(e => e.d <= ADDRESS_M && e.front !== false && e.source !== 'fsqClosed' && e.source !== 'read' && !looseSameName(row.name, e.name))
      .filter(e => { const a = e.addr ? parseGroundAddress(e.addr) : null; return !!a && !a.upper && sameGroundAddress(own, a, true) && sameBagBay(row, e); })
      .filter(e => e.source === 'fsq' ? !!e.date && e.date >= fsqCutoff && (!confirmedOn || e.date > confirmedOn) && !fsqCoexists(e.date)
        : e.source === 'gemeenteblad' ? isGemeentebladActive(e) && !!e.date && e.date >= OLD_BEFORE && (!confirmedOn || e.date > confirmedOn)
          // A licence granted before OLD_BEFORE with no end is the old operator's (Pieter Kors Cafébedrijf, 2009, is 't Helletje's).
          : e.source === 'horeca' ? /^(Deels )?verleend$/i.test(e.status ?? '') && (!e.end || e.end >= today) && !!e.date && e.date >= OLD_BEFORE && (!confirmedOn || e.date > confirmedOn)
            : e.status !== 'permanently_closed' && (e.conf ?? 0) >= OVERTURE_CONF && !!e.via?.some(v => v !== 'BrightQuery' && v !== 'Overture'));
    // Overture gives the address but no date: a rival it places here that FSQ, Gemeenteblad or the register saw near by
    // after every confirmation (the FSQ record may lack the address) is dated by that sighting.
    const sighted = (u: Evidence) => row.near.find(e =>
      ((e.source === 'fsq' && !!e.date && e.date >= fsqCutoff && !fsqCoexists(e.date))
        || (e.source === 'horeca' && !!e.date && e.date >= FRESH_FROM)
        || (isGemeentebladActive(e) && !!e.date && e.date >= FRESH_FROM))
      && e.d <= MATCH_M && sameName(u.name, e.name) && (!confirmedOn || e.date! > confirmedOn));
    // A building many businesses share one address with (a hotel's restaurants, a mall) says nothing about this one.
    // Names count once per business (looseSameName: "Second Cheech and Chong's" is "Cheech & Chong's 2e").
    const businesses: string[] = [];
    for (const e of rivals) if (!businesses.some(b => looseSameName(b, e.name))) businesses.push(e.name);
    if (businesses.length >= 3) rivals.length = 0;
    const dated = [...rivals.filter(e => e.source !== 'overture'), ...rivals.filter(e => e.source === 'overture' && sighted(e)).map(e => ({ ...e, date: sighted(e)!.date }))];
    const undated = rivals.filter(e => e.source === 'overture' && !sighted(e));
    // A dated rival is the strong signal; Overture (no date) alone only says "check", unless a dated one agrees.
    if (dated.length) add('superseded', 3, dated[0], dated[0].date);
    else if (undated.length) add('superseded', 1, undated[0]);
    if (dated.length && undated.some(u => dated.some(d => sameName(d.name, u.name)))) add('superseded', 1, undated.find(u => dated.some(d => sameName(d.name, u.name))));
    // Newest evidence wins: a confirmation dated before the dated rival was seen no longer offsets it. A valid licence
    // stays: its date is when it was granted, and it is still in force today (Roz, JPH 119, beside a newer bar at 119D).
    const seen = newest(...dated.map(e => e.date));
    if (seen) for (let i = signals.length - 1; i >= 0; i--) if (signals[i].w < 0 && signals[i].kind !== 'licenceValid' && signals[i].date && signals[i].date! < seen) signals.splice(i, 1);
    // A company's registered name (Geldersekade BV) or a bare address says another business is there, but not what to letter.
    const nameable = (e: Evidence) => !/\b(b\.?\s?v\.?|v\.?o\.?f\.?|holding|beheer)\s*$/i.test(e.name.trim()) && !(own && tokens(e.name).join('').startsWith(own.street.slice(0, 8)));
    const pick = [...rivals].filter(nameable).sort((a, b) => SUCCESSOR_RANK[a.source] - SUCCESSOR_RANK[b.source] || (b.date ?? '').localeCompare(a.date ?? ''))[0];
    if (pick) successor = pick;
  }
  // A panorama read that names another business with its kind is the best successor there is (it was seen there).
  const readSucc = read && read.status === 'other' && (read.conf ?? 0) >= 0.6 && read.tags && read.name.trim() ? { ...read, name: read.name.replace(/\s*\(.*\)\s*$/, '') } : undefined;
  if (readSucc) successor = readSucc;
  // A licence or Gemeenteblad notice says only café / restaurant / bar / fastfood: the same business in FSQ or Overture
  // may carry a richer cuisine tag (Maijard Smashburgers is licensed as a café; Pita Queen as alcohol-free).
  if (successor?.source === 'horeca' || successor?.source === 'gemeenteblad') {
    // Same name, at this front (Bordello A Parigi, a record shop 40 m off, is not Bordello Aperitivo).
    const richer = row.near.find(e => (e.source === 'fsq' || e.source === 'overture') && e.tags && e.d <= ADDRESS_M && sameName(e.name, successor!.name));
    if (richer?.tags) successor = { ...successor, tags: { ...richer.tags, name: successor.name } };
  }
  // The city's coffeeshop register types a successor its sources call a café or a "coffee shop" (FSQ and Overture use
  // that for espresso bars too): a licensed coffeeshop at its address, or at this row's, is what is there.
  if (successor && successor.tags && successor.tags.shop !== 'cannabis') {
    const sa = successor.addr ? parseGroundAddress(successor.addr) : null;
    const reg = row.near.find(e => e.source === 'horeca' && e.tags?.shop === 'cannabis' && /^(Deels )?verleend$/i.test(e.status ?? '') && (!e.end || e.end >= today)
      && [sa, own].some(a => !!a && !a.upper && sameGroundAddress(a, e.addr ? parseGroundAddress(e.addr) : null)));
    if (reg) successor = { ...successor, tags: { ...successor.tags, shop: 'cannabis', name: successor.name } };
  }

  // Moved: the same business is listed (fresh) at another address near by, and nowhere at this one.
  if (own && !sameHere.some(e => e.source !== 'fsqClosed')) {
    const elsewhere = same.find(e => e.source !== 'fsqClosed' && e.source !== 'read' && e.addr && parseGroundAddress(e.addr) && !here(e)
      && (e.source === 'fsq' ? (e.date ?? '') >= fsqCutoff : e.source === 'gemeenteblad' ? isGemeentebladActive(e) : e.source === 'horeca' ? /^(Deels )?verleend$/i.test(e.status ?? '') : e.status !== 'permanently_closed' && (e.conf ?? 0) >= OVERTURE_CONF));
    if (elsewhere) add('moved', 2, elsewhere, elsewhere.date);
  }
  // No open source lists it at all (weak: independents are missing from every source).
  const listed = same.some(e => e.source === 'fsq' || e.source === 'horeca' || isGemeentebladActive(e) || (e.source === 'overture' && e.status !== 'permanently_closed'));
  if (!listed && !row.chain) add('noSource', 1);
  // FSQ lists it here, but nobody has refreshed that record in years.
  if (fsqHere.length && fsqNew && fsqNew < OLD_BEFORE && !confirmedOn) add('fsqOld', 1, fsqHere[0], fsqNew);
  if (!row.checkDate && row.edited && row.edited < OLD_BEFORE && !confirmedOn) add('osmOld', 1, undefined, row.edited);

  const score = signals.reduce((s, v) => s + v.w, 0);
  const verdict = verdictOf(score, !!row.chain, signals);
  return { score, verdict, signals, ...(successor && signals.some(s => s.kind === 'superseded' || (s.kind === 'readOther' && successor!.source === 'read')) ? { successor } : {}) };
}

/** A chain branch reads `stale` only on evidence about its own address (another business there, a closed or moved
 *  record of it): Overture's closed flag and "no source lists it" were wrong on chains (retailSources.ts round 5). */
const ADDRESS_SIGNALS: ReadonlySet<SignalKind> = new Set(['osmDeleted', 'moved', 'fsqClosed', 'duplicate', 'readOther']);
function verdictOf(score: number, chain: boolean, signals: readonly Signal[]): StaleVerdict {
  const own = signals.some(s => ADDRESS_SIGNALS.has(s.kind) || (s.kind === 'superseded' && s.w >= 3));
  return score >= STALE_AT && (!chain || own) ? 'stale' : score >= CHECK_AT ? 'check' : 'ok';
}

/** Two rows of one business near each other (the same name on two pands within MATCH_M): the one with the weaker
 *  evidence gets `duplicate` (+2), unless both are chain branches. Mutates and re-verdicts the scores. */
export function markDuplicates(rows: ReadonlyArray<{ name: string; chain?: boolean; at: [number, number]; score: StaleScore }>, dist: (a: [number, number], b: [number, number]) => number): void {
  // Sorted by longitude, so each row meets only the rows within MATCH_M east-west of it (a degree of longitude is
  // more than 60 km here: 0.001 deg > MATCH_M).
  const order = rows.map((_, i) => i).sort((i, j) => rows[i].at[0] - rows[j].at[0]);
  for (let ii = 0; ii < order.length; ii++) for (let jj = ii + 1; jj < order.length && rows[order[jj]].at[0] - rows[order[ii]].at[0] < 0.001; jj++) {
    const a = rows[order[ii]], b = rows[order[jj]];
    if (a.chain || b.chain || !a.name || dist(a.at, b.at) > MATCH_M || !sameName(a.name, b.name)) continue;
    const conf = (r: typeof a) => r.score.signals.filter(s => s.w < 0).reduce((s, v) => s + v.w, 0);
    const weaker = conf(a) === conf(b) ? (a.score.score >= b.score.score ? a : b) : conf(a) > conf(b) ? a : b;
    if (weaker.score.signals.some(s => s.kind === 'duplicate')) continue;
    weaker.score.signals.push({ kind: 'duplicate', w: 2 });
    weaker.score.score += 2;
    weaker.score.verdict = verdictOf(weaker.score.score, !!weaker.chain, weaker.score.signals);
  }
}

// R6d (David's 4c8f913e "why no name/sign?"): a row with no business name (an unnamed OSM shop, or the BAG fill's
// generic front) takes the business a current source puts on its front: the nearest record within GAP_M that keeps a
// shopfront, seen since FSQ_FRESH (FSQ, the rule retailFsq.ts uses), a valid licence, or Overture from a consumer source
// at OVERTURE_CONF; never one OSM or another row already names near by (it is drawn, or hosted, elsewhere).
export const GAP_M = 6;
export const GAP_FSQ_FROM = '2024-01-01';
export function gapTenant(near: readonly Evidence[], taken: (name: string) => boolean, today: string): Evidence | undefined {
  const ok = (e: Evidence) => e.d <= GAP_M && e.front !== false && !!e.tags && !taken(e.name) && (
    e.source === 'fsq' ? !!e.date && e.date >= GAP_FSQ_FROM
      : e.source === 'gemeenteblad' ? isGemeentebladActive(e)
        : e.source === 'horeca' ? /^(Deels )?verleend$/i.test(e.status ?? '') && (!e.end || e.end >= today)
          : e.source === 'overture' ? e.status !== 'permanently_closed' && (e.conf ?? 0) >= OVERTURE_CONF && !!e.via?.some(v => v !== 'BrightQuery' && v !== 'Overture') : false);
  return near.filter(ok).sort((a, b) => a.d - b.d || SUCCESSOR_RANK[a.source] - SUCCESSOR_RANK[b.source])[0];
}

/**
 * Lane shop-tenant-data-20261211 (note 4c8f913e, "why no name/sign?" at Jan Pieter IJsje): a gap fill (an unnamed row a
 * current source names, gapTenant) stood only on `?shopStale=all`, so a real shop drew a blank board. Its OSM node lost
 * its tags in an October StreetComplete "does this shop still exist" survey (an ice-cream shop shut for the season), so
 * the 2026-11-14 Overpass row is unnamed. The default tier takes a gap fill that two independent sources name: a
 * Foursquare sighting since GAP_FSQ_FROM and an open Overture place (any dataset, conf >= OVERTURE_CONF), the same
 * name, both within GAP_M of the row. Filling a blank board replaces no one's name, so this is the bar, not sureSuccessor's.
 */
export function sureGap(tenant: Evidence, near: readonly Evidence[]): boolean {
  const here = (e: Evidence) => e.d <= GAP_M && sameName(e.name, tenant.name);
  const fsq = near.some(e => here(e) && e.source === 'fsq' && !!e.date && e.date >= GAP_FSQ_FROM);
  const ov = near.some(e => here(e) && e.source === 'overture' && e.status !== 'permanently_closed' && (e.conf ?? 0) >= OVERTURE_CONF);
  return fsq && ov;
}

/** `?shopGapSure=0` (SHOP_GAP_SURE=0): the extract's `gapSure` gap fills leave the default tier (back to `?shopStale=all`). */
export function shopGapSureEnabled(search?: string | null, env?: string | null): boolean {
  const v = (search ? /[?&]shopGapSure=([01])\b/.exec(search)?.[1] : undefined) ?? (env === '0' || env === '1' ? env : undefined);
  return v !== '0';
}
export function shopGapSureOn(): boolean {
  const g = globalThis as { __canalRecallShopGapSure?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallShopGapSure === 'boolean') return g.__canalRecallShopGapSure;
  return shopGapSureEnabled(g.location?.search ?? null, g.process?.env?.SHOP_GAP_SURE ?? null);
}
/** The default tier's pands: `staleSure`, plus `gapSure` unless `?shopGapSure=0`. */
export function sureTierOf(table: { staleSure?: readonly string[]; gapSure?: readonly string[] }, gapOn = shopGapSureOn()): Set<string> {
  return new Set([...(table.staleSure ?? []), ...(gapOn ? table.gapSure ?? [] : [])]);
}

// `?shopStale=1` (default off): a row the score lists `stale` that has a successor (the business a dated source now
// puts at its address), and an unnamed row a current source names (gapTenant), draw that business's row from the
// extract's `stale` map; every other row is unchanged.
/** A map label within this of a retired row's point names that row's business (m). */
export const RETIRED_LABEL_M = 30;
/** Whether a map name label is a business whose front a successor took: one of `gone` ([lng, lat, its old board word])
 *  within RETIRED_LABEL_M whose word is the label's sign word or the same name. */
export function retiredLabel(text: string, at: [number, number], gone: ReadonlyArray<[number, number, string]>): boolean {
  const word = signWord(text);
  return gone.some(([lng, lat, w]) => Math.hypot((lng - at[0]) * 67967, (lat - at[1]) * 111320) <= RETIRED_LABEL_M && (w === word || looseSameName(w, text)));
}

/**
 * `?shopStale` (lane shop-tenant-data):
 *   sure (the default; `=1` too): swap only rows the staleness script lists in the extract's `staleSure` (sureSuccessor);
 *   all: every successor in the `stale` map (the review list);  0: none, the extract's rows as they are.
 * The `stale` map ships only when the integrator stages it (staleness.ts --stage), so the default changes nothing before.
 */
export type ShopStaleMode = 'off' | 'sure' | 'all';
export const SHOP_STALE_DEFAULT: ShopStaleMode = 'sure';
export function shopStaleMode(search?: string | null, env?: string | null): ShopStaleMode {
  const v = (search ? /[?&]shopStale=(0|1|sure|all)\b/.exec(search)?.[1] : undefined) ?? (env && /^(0|1|sure|all)$/.test(env) ? env : undefined);
  return v === undefined ? SHOP_STALE_DEFAULT : v === '0' ? 'off' : v === 'all' ? 'all' : 'sure';
}
/** Whether any swap can happen (labels, re-push): not `?shopStale=0`. */
export function shopStaleEnabled(search?: string | null, env?: string | null): boolean {
  return shopStaleMode(search, env) !== 'off';
}
let cached: ShopStaleMode | undefined;
/** The mode for this page, worker or process; a test sets `__canalRecallShopStale` (true = all, false = off, or a mode). */
export function shopStaleModeNow(): ShopStaleMode {
  const g = globalThis as { __canalRecallShopStale?: boolean | ShopStaleMode; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  const o = g.__canalRecallShopStale;
  if (o !== undefined) return o === true ? 'all' : o === false ? 'off' : o;
  return (cached ??= shopStaleMode(g.location?.search ?? null, g.process?.env?.SHOP_STALE ?? null));
}
export function shopStaleOn(): boolean { return shopStaleModeNow() !== 'off'; }
/** Whether pand `id`'s successor draws: every one under `all`, the sure tier's under `sure`. */
export function shopStaleAllows(id: string, sure: ReadonlySet<string>): boolean {
  const m = shopStaleModeNow();
  return m === 'all' || (m === 'sure' && sure.has(id));
}

/** A licence from this date on can stand for the successor in the default tier. */
export const SURE_LICENCE_FROM = '2022-01-01';
/**
 * The default-on tier (`staleSure`): a successor resting on evidence someone could check at the door:
 * - a panorama read naming it;
 * - an active Gemeenteblad "(Nieuw)" exploitatievergunning notice since SURE_LICENCE_FROM at the row's own address & BAG bay;
 * - a horeca licence granted since SURE_LICENCE_FROM at the row's own address & BAG bay, letter for letter;
 * - an FSQ place refreshed within the last 18 months (FSQ recency rule) at the row's own address & BAG bay;
 * - or an FSQ sighting within 18 months that Overture places (open, same name) at the row's own address, letter for letter.
 * Everything else stays on the review list (`?shopStale=all`).
 */
export function sureSuccessor(row: StaleRow, s: StaleScore, today?: string): boolean {
  const su = s.successor;
  if (!su || s.verdict !== 'stale') return false;
  if (su.source === 'read') return true;
  const own = parseGroundAddress(row.street, row.housenumber);
  if (!own || own.upper) return false;
  if (!sameBagBay(row, su)) return false;
  const at = (addr?: string | null) => { const a = addr ? parseGroundAddress(addr) : null; return !!a && !a.upper && sameGroundAddress(own, a, true); };
  if (su.source === 'gemeenteblad') return isGemeentebladActive(su) && !!su.date && su.date >= SURE_LICENCE_FROM && at(su.addr);
  if (su.source === 'horeca') return !!su.date && su.date >= SURE_LICENCE_FROM && at(su.addr);
  const fsqCutoff = today ? monthsBefore(today, FSQ_RECENCY_MONTHS) : FRESH_FROM;
  // FSQ recency rule: a place refreshed in the last 18 months at this exact ground-floor address & BAG bay beats OSM.
  if (su.source === 'fsq' && !!su.date && su.date >= fsqCutoff && at(su.addr)) return true;
  // FSQ (even without its own address) and Overture together: an open Overture place at this address backed by a fresh FSQ sighting.
  if (su.source === 'fsq' || su.source === 'overture') {
    const fsqSeen = row.near.some(e => e.source === 'fsq' && e.d <= MATCH_M && !!e.date && e.date >= fsqCutoff && sameName(e.name, su.name));
    const ovHere = row.near.some(e => e.source === 'overture' && e.status !== 'permanently_closed' && sameName(e.name, su.name) && at(e.addr) && sameBagBay(row, e));
    return fsqSeen && ovHere;
  }
  return false;
}
