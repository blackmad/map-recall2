// Hand-read fronts that became live shop fronts (David 2026-12-25: "brut de mer looks weird").
//
// The specs of storefrontSpecs.ts were drawn as a relief of boxes over the house wall: panes in one dark colour, a door that is
// a box, letters of small squares, and only where the wall line met the footprint a room behind the glass. The live fronts
// (retailFront.ts) have since got set-back doors, lit rooms, real lettering and doors for the homes above. So a spec whose
// business the live data also has now only says what it read off the photo: the colours of its frame, board, letters and awning.
//
// Kept as a relief: whole facades, and fronts whose look is something the live front has no word for (`cannotSay`); and
// a business the live data does not have on that pand. `scripts/storefronts/build-live.ts` writes the list.
// Pure. `?specLive=0` (SPEC_LIVE=0) draws the reliefs of before.
import type { StorefrontSpec } from './storefronts.js';

export interface LiveLook { slug: string; paint: string; /** Fascia and letters, `#rrggbb/#rrggbb` as the shop extract writes boards. */ board: string; awning?: string;
  /** The painted wall of the house above. */ wall?: string;
  /** The house's own street doors in the front, [lng, lat] of each (homeDoors.ts). */ doors?: [number, number][] }

export function specLiveOn(): boolean {
  const g = globalThis as { __canalRecallSpecLive?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallSpecLive === 'boolean') return g.__canalRecallSpecLive;
  return !/[?&]specLive=0\b/.test(g.location?.search ?? '') && g.process?.env?.SPEC_LIVE !== '0';
}

/** What of a spec's look a live front has no part for, or null. Shutters that were down in the photo, a second line of text and an awning cut in lengths are let go. */
export function cannotSay(s: StorefrontSpec): string | null {
  if (s.facade) return 'a whole facade';
  if (s.pattern) return 'a painted pattern';
  if (s.logo) return 'a round logo on the board';
  if (s.archSign) return 'an arched sign';
  if ((s.signs ?? []).some(g => g.tiles)) return 'a tile for each letter';
  return null;
}

const luma = (hex: string): number => { const n = parseInt(hex.slice(1), 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255); };
/** Letters that can be read on their board: the ones the photo gave where they differ enough, else dark or white. */
export function lettersOn(board: string, read?: string): string {
  return read && Math.abs(luma(read) - luma(board)) >= 45 ? read : luma(board) < 120 ? '#f4f1ea' : '#2a2c2e';
}
export function liveLook(slug: string, s: StorefrontSpec): LiveLook {
  const named = (s.signs ?? []).find(g => g.text), board = typeof s.fascia === 'string' ? s.fascia : named?.board ?? s.frame;
  const awning = s.awning && s.awning !== 'none' ? s.awningHex ?? s.frame : undefined;
  return { slug, paint: s.frame, board: `${board}/${lettersOn(board, s.letters ?? named?.letters)}`, ...(awning ? { awning } : {}), ...(s.buildingHex ? { wall: s.buildingHex } : {}) };
}

/** Same business: the names share a word of three letters or more, or one runs on in the other. */
export function sameBusiness(spec: string, live: string): boolean {
  const flat = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), key = (t: string) => flat(t).replace(/[^a-z0-9]/g, '');
  const a = key(spec), b = key(live);
  if (!a || !b) return false;
  if (a === b || (Math.min(a.length, b.length) >= 4 && (a.includes(b) || b.includes(a)))) return true;
  const COMMON = new Set(['bar', 'cafe', 'coffee', 'coffeeshop', 'restaurant', 'ristorante', 'pizzeria', 'pizza', 'eetcafe', 'bakkerij', 'the', 'het', 'van', 'den', 'der', 'and', 'thai', 'sushi', 'shop', 'amsterdam', 'brasserie', 'bistro', 'bistrot', 'trattoria', 'kitchen', 'food', 'grill', 'wok', 'indian', 'surinaamse']);
  const words = (t: string) => flat(t).split(/[^a-z0-9]+/).filter(w => w.length >= 3 && !COMMON.has(w)), of = new Set(words(live));
  return words(spec).some(w => of.has(w));
}
