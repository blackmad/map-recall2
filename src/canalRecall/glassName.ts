// Lane generic-refine-20261218 (David 12-18: "for some stores the name is written on the windows, not over the
// business - some businesses in the city are like that"). An independent shop letters its name on the window glass
// instead of the fascia, chosen per shop by a seeded hash so a shop always looks the same, at a rate by trade: cafés,
// bakeries, barbers and salons do it most often (gilt or white film on the glass), a goods shop seldom. A chain, a
// brand, a measured board or a logo keeps its fascia. `?glassName=0` (GLASS_NAME=0 in Node) turns it off, and the
// fronts draw as before.

import { maxFrontageM } from './shopExtent.js';
import { wholeFrontOn } from './wholeFront.js';

/** The trades that letter the glass, and how often (share of shops). Others: DEFAULT_RATE. */
export const GLASS_NAME_RATE: Readonly<Record<string, number>> = {
  coffeeBar: 0.4, eatery: 0.3, brownBar: 0.3, cocktailBar: 0.25, bakery: 0.4, turkishBakery: 0.45, chocolatier: 0.35, deli: 0.3,
  hairdresser: 0.45, beautySalon: 0.35, tattoo: 0.4, tailor: 0.35, locksmith: 0.3, gallery: 0.45, boutique: 0.2, secondHand: 0.25,
  jeweller: 0.25, opticien: 0.2, recordShop: 0.3, books: 0.3, stationery: 0.2, florist: 0.2, practice: 0.35, estateAgent: 0.3,
  office: 0.4, travelAgency: 0.25, laundry: 0.25,
};
export const DEFAULT_RATE = 0.1;
/** A letter's width on the glass (m) and the front taken by the door and posts, for the fits test. */
export const GLASS_LETTER_W = 0.32, GLASS_DOOR_M = 2.4;
/** Templates that never letter the glass: a fixed-look chain front, the red-light windows, an empty unit, a trade-less shop,
 *  a sports shop (big solid letters over the door, Gymshark on the Kalverstraat). */
const NEVER = /^(vacant|sportsShop|redLight|famGoods|famServices|famFood|famHealth|famHoreca|coffeeshop|smartshop)$/;

/** Gilt on dark glass, or white film; picked with the same hash. */
const STYLES = [
  { ink: '#d8b452', ground: '#3a3e42', at: 0.62 },
  { ink: '#f2efe8', ground: '#4a5056', at: 0.66 },
  { ink: '#e8c870', ground: '#2e3236', at: 0.5 },
] as const;

function hash01(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 100000) / 100000;
}

/** Shops a street photo shows with their name on the board, by pand: O My Bag, Ceintuurbaan 117 (panorama June 2025). */
export const NAME_ON_BOARD: ReadonlySet<string> = new Set(['0363100012164424']);

let cached: boolean | undefined;
export function glassNameOn(): boolean {
  const g = globalThis as { __canalRecallGlassName?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallGlassName === 'boolean') return g.__canalRecallGlassName;
  return (cached ??= !/[?&]glassName=0\b/.test(g.location?.search ?? '') && g.process?.env?.GLASS_NAME !== '0');
}

/** The glass lettering for an independent shop's front, or null (its name stays on the fascia). */
export function glassNameFor(template: string, seed: string, opts: { word?: string; chain?: boolean; fixed?: boolean; spanM?: number } = {}, on = glassNameOn()): { ink: string; ground: string; at: number } | null {
  if (!on || !opts.word || opts.chain || opts.fixed || NEVER.test(template) || NAME_ON_BOARD.has(/\d{16}/.exec(seed)?.[0] ?? '')) return null;
  // The glass must hold the whole name beside the door (a bay of the front, about 0.32 m a letter at the glass's
  // letter height), or the name stays on the fascia: a name chosen for glass that no pane holds would go unlettered.
  if (opts.spanM !== undefined && opts.word.trim().length * GLASS_LETTER_W > opts.spanM - GLASS_DOOR_M) return null;
  // A front that runs on past its trade's usual width (wholeFront.ts) has a long board, which must not stand empty
  // (Captain Candy, Kalverstraat: 9 m where a sweet shop has 6.5).
  if (wholeFrontOn() && opts.spanM !== undefined && opts.spanM > maxFrontageM(template) + 0.05) return null;
  if (hash01(`${seed}:glassName`) >= (GLASS_NAME_RATE[template] ?? DEFAULT_RATE)) return null;
  return { ...STYLES[Math.floor(hash01(`${seed}:glassStyle`) * STYLES.length)] };
}
