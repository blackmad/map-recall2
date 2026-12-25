/**
 * Which houses of 1945-2004 were built together, and the windows their photos show (2026-12-23, Potvisstraat, David:
 * "windows weird here").
 *
 * A row drew several designs because its seed (modernWindows.ts modernBlockSeed) changes at every 150 m grid line and at
 * every metre of height: 41,198 of the 48,459 homes of these years stand in a complex it splits, the 196 homes round the
 * Potvisstraat into 14 designs. The seed is now the building year and the grid square, and `housing-blocks.json` lists per
 * year the squares one complex runs across (one year, side by side, alike in height: scripts/look/complexes.ts), each
 * as `square>the square whose name they share`.
 *
 * The same file holds the window read by eye per complex of 1985-2004 (scripts/look/housing-blocks.ts). The readings
 * are packed ids (packedIds.ts). `?housingBlocks=0` restores the grid seed and draws no reading. Pure, no DOM.
 */
import { hashSeed } from '../wallBays.js';
import { modernBlockSeed } from './modernWindows.js';
import { pandDigits, unpackIds } from './packedIds.js';
import SET from './housing-blocks.json' with { type: 'json' };

type FlagGlobals = { __canalRecallHousingBlocks?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
export function housingBlocksOn(): boolean {
  const g = globalThis as FlagGlobals;
  if (typeof g.__canalRecallHousingBlocks === 'boolean') return g.__canalRecallHousingBlocks;
  try { return (new URLSearchParams(g.location?.search ?? '').get('housingBlocks') ?? g.process?.env?.HOUSING_BLOCKS) !== '0'; } catch { return true; }
}

/** What a complex's windows look like; the count is of the 473 complexes read. */
export const LATE_WINDOWS = {
  w: { count: 284, what: 'wider than high, pale frames' },
  W: { count: 82, what: 'wider than high, dark or coloured frames' },
  u: { count: 38, what: 'upright, pale frames' },
  U: { count: 6, what: 'upright, dark frames' },
  p: { count: 63, what: 'a house from before the war that was rebuilt inside: upright sashes' },
} as const;
/** The homes whose windows were read; 1945-84 and 2005 on have rules of their own. */
export const LATE_YEARS = { from: 1985, to: 2004 } as const;
export type LateWindow = keyof typeof LATE_WINDOWS;
export const isLateWindow = (code: string): code is LateWindow => Object.prototype.hasOwnProperty.call(LATE_WINDOWS, code);

let table: { squares: Map<string, string>; windows: Map<string, LateWindow> } | null = null;
function read() {
  if (table) return table;
  table = { squares: new Map(), windows: new Map() };
  const set = SET as { squares: Record<string, string>; windows: Record<string, string> };
  for (const [year, packed] of Object.entries(set.squares)) {
    let last = 0;
    for (const pair of packed.split(' ')) { const [d, to] = pair.split('>').map(n => parseInt(n, 36)); last += d; table.squares.set(`${year}|${last}`, `${year}|${last - to}`); }
  }
  for (const [code, packed] of Object.entries(set.windows)) if (isLateWindow(code)) for (const id of unpackIds(packed)) table.windows.set(id, code);
  return table;
}

export const SQUARE_M = 150;
/** The number of a point's grid square: west to east, 1,000 to a row. */
export function squareOf(lng: number, lat: number): number {
  return (Math.floor((lat - 52.2) * 111320 / SQUARE_M)) * 1000 + Math.floor((lng - 4.7) * 68000 / SQUARE_M);
}
/** The seed a complex shares. Without a place, or with the table off, the grid seed. */
export function housingBlockSeed(id: string, year: number | null, heightM: number, at?: readonly [number, number] | null): string {
  if (!at || year === null || year < 1945 || year > LATE_YEARS.to || !housingBlocksOn()) return modernBlockSeed(id, year, heightM, at);
  const own = `${year}|${squareOf(at[0], at[1])}`;
  return read().squares.get(own) ?? own;
}
/** The window of a home of 1985-2004: its complex's reading, else a draw in the shares of the read ones. */
export function lateWindow(id: string, blockSeed: string): LateWindow {
  const seen = housingBlocksOn() ? read().windows.get(pandDigits(id)) : undefined;
  if (seen) return seen;
  const codes = Object.entries(LATE_WINDOWS) as [LateWindow, { count: number }][];
  let at = (hashSeed(`late-window|${blockSeed}`) >>> 5) % codes.reduce((s, [, c]) => s + c.count, 0);
  for (const [code, { count }] of codes) if ((at -= count) < 0) return code;
  return 'w';
}
