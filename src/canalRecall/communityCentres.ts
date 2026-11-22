// Community centres (lane buurthuizen-20261122): which OSM features are buurthuizen, and the name their sign carries.
//
// Sources are the municipality's Maatschappelijke voorzieningen ("Huis van de wijk", "Buurtkamer") and OSM
// amenity=community_centre|social_centre (scripts/buurthuizen/build-list.ts). OSM's community_centre also tags sports
// club houses, scouting huts, cultural venues and family centres; those are not buurthuizen and keep their own look.
import type { CommunitySignSpec } from './groundParts/communitySign.js';

/** OSM community_centre subtypes that are not neighbourhood houses. */
const NOT_BUURTHUIS_SUBTYPES = new Set(['club_home', 'cultural_centre', 'events_venue', 'family_centre', 'youth_centre']);
/** Names that mark a club, school, church or venue mapped as a community centre. */
const NOT_BUURTHUIS_NAME = /scouting|vereniging|tennis|hockey|voetbal|kano|watersport|\bclub\b|escola|chabad|beurs van berlage|felix meritis|congres|nft |ouder- en kindteam|buurtteam/i;
const BUURTHUIS_NAME = /buurthuis|buurtcentrum|huis van de (wijk|buurt)|wijkcentrum|buurtkamer|buurthuiskamer|buurtsalon/i;

/** True when OSM tags describe a neighbourhood house (a buurthuis, buurtkamer, Huis van de Wijk). */
export function isCommunityCentreTags(tags: Record<string, string>): boolean {
  const name = tags.name ?? '';
  if (NOT_BUURTHUIS_NAME.test(name)) return false;
  if (BUURTHUIS_NAME.test(name)) return true;
  if (tags.amenity !== 'community_centre' && tags.amenity !== 'social_centre') return false;
  return !NOT_BUURTHUIS_SUBTYPES.has(tags.community_centre ?? '');
}

export type CentreKind = 'huis-van-de-wijk' | 'buurtkamer' | 'osm';

/**
 * The name a centre's sign carries: the register's abbreviations spelled out ("HvdW" is "Huis van de Wijk"), quotes and
 * backticks made apostrophes, the register's bookkeeping dropped ("Zelfbeheer", "(bestaand)", "(renovatie)", a
 * trailing record id like "3517:1"), "BK" spelled "Buurtkamer", a neighbourhood prefix before "buurtkamer" / "huis van de wijk" dropped when the house has its own name after
 * it, else moved behind it ("Bos en Lommer Gibraltarstraat buurtkamer" is "Buurtkamer Bos en Lommer Gibraltarstraat"),
 * whitespace collapsed.
 */
export function centreName(raw: string, kind: CentreKind = 'osm'): string {
  let s = raw.replace(/[`´‘’]/g, "'").replace(/["“”]/g, '').replace(/\s+/g, ' ').trim();
  s = s.replace(/\((bestaand|renovatie|nieuw)\)/gi, '').replace(/^zelfbeheer\s+/i, '').replace(/^HvdW\b\.?/i, 'Huis van de Wijk').replace(/^BK\b/, 'Buurtkamer');
  s = s.replace(/\s+\d+:\d+$/, '').replace(/\s*\/\s*/g, ' ').replace(/\s+/g, ' ').trim();
  const kick = /^(.*?)\s*:?\s*\b(huis van de wijk|buurtkamer|buurthuiskamer)\b\s*(.*)$/i.exec(s);
  if (kick && kick[1]) s = kick[3] ? `${kick[2]} ${kick[3]}` : `${kick[2]} ${kick[1]}`;
  s = s.replace(/^huis van de wijk/i, 'Huis van de Wijk').replace(/^buurtkamer/i, 'Buurtkamer').replace(/^buurthuiskamer/i, 'Buurtkamer');
  if (!s) s = kind === 'buurtkamer' ? 'Buurtkamer' : 'Buurthuis';
  return s;
}

/**
 * The sign's two lines: a kicker ("HUIS VAN DE WIJK", "BUURTHUIS", "BUURTCENTRUM", "BUURTKAMER" or "WIJKCENTRUM") and
 * the house's own name, or the name alone when it has no such word. Upper case, as the fascia letters are drawn.
 */
export function centreSign(name: string): { kicker: string | null; name: string } {
  const m = /^(huis van de wijk|huis van de buurt|buurthuis|buurtcentrum|buurtkamer|wijkcentrum|activiteitencentrum)\s*(.*)$/i.exec(name.trim());
  if (!m) return { kicker: null, name: name.trim().toUpperCase() };
  const rest = m[2].trim();
  return rest ? { kicker: m[1].toUpperCase(), name: rest.toUpperCase() } : { kicker: null, name: m[1].toUpperCase() };
}

/** Longest sign word staged (characters); a longer name drops its kicker, then its tail words. */
export const SIGN_WORD_MAX = 30;
/**
 * The word staged with the template row (scripts/retail-ground/build-templates.ts): the display name in the lettering
 * alphabet (A-Z, 0-9, space; accents folded, apostrophes dropped), at most SIGN_WORD_MAX characters.
 */
export function communitySignWord(name: string): string {
  const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/’/g, "'").replace(/[^A-Z0-9&' ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const full = fold(name);
  if (full.length <= SIGN_WORD_MAX) return full;
  const own = fold(centreSign(name).name);
  if (own.length <= SIGN_WORD_MAX) return own;
  let out = '';
  for (const w of own.split(' ')) { const next = out ? `${out} ${w}` : w; if (next.length > SIGN_WORD_MAX) break; out = next; }
  return out || own.slice(0, SIGN_WORD_MAX);
}

const HEX = /^#[0-9a-f]{6}$/i;
/** The read sign from a template row's sixth field (`{cs: {...}}`), checked; undefined when absent or malformed. */
export function communitySignOf(extra: unknown): CommunitySignSpec | undefined {
  const cs = extra && typeof extra === 'object' ? (extra as { cs?: Record<string, unknown> }).cs : undefined;
  if (!cs || typeof cs !== 'object') return undefined;
  const out: CommunitySignSpec = {};
  if (cs.kind === 'plaque' || cs.kind === 'wall') out.kind = cs.kind;
  if (typeof cs.ink === 'string' && HEX.test(cs.ink)) out.ink = cs.ink;
  if (typeof cs.board === 'string' && HEX.test(cs.board)) out.board = cs.board;
  if (cs.kicker === false) out.kicker = false;
  if (typeof cs.at === 'number' && cs.at >= 0 && cs.at <= 1) out.at = cs.at;
  return Object.keys(out).length ? out : undefined;
}

/** `?buurthuis=0` (BUURTHUIS=0 in Node) leaves community centres unsigned, for before/after frames; default on. */
export function communityCentresEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]buurthuis=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v === undefined ? true : v === '1';
}
let cached: boolean | undefined;
/** The flag for this page or process (a test may set `__canalRecallBuurthuis`). */
export function communityCentresOn(): boolean {
  const g = globalThis as { __canalRecallBuurthuis?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallBuurthuis === 'boolean') return g.__canalRecallBuurthuis;
  return (cached ??= communityCentresEnabled(g.location?.search ?? null, g.process?.env?.BUURTHUIS ?? null));
}
