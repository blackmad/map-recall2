// Shops of a chain drawn in colours nobody stated (David 2026-12-22, the Domino's painted blue). Counted by
// scripts/retail-ground/check-brand-looks.ts, whose list may only shrink. Pure.
import { effectiveChainLook } from './retailChainLook.js';
import { measuredBoard } from './retailChainBoards.js';
import { chainLogo } from './retailChainLogos.js';
import { RETAIL_CHAINS } from './retailChains.js';

export interface BrandFront { pand: string; /** The word on its sign: '@<key>' for a chain. */ word: string }
export interface BrandFault {
  /** `trade`: a chain with a colour of its own drawn in its trade's look. `unknown`: a chain on the table's black default,
   *  with no logo, override or read behind it. */
  kind: 'trade' | 'unknown';
  name: string; fronts: number; detail: string;
}
/** build-chain-logos.ts's board and letters where it found neither logo nor stated colour. */
const DEFAULT_BOARD = '#1d1d1b';

/** What is wrong with one chain's colours, or null. `stated`: chain-overrides.json gives its board. */
export function chainColourFault(key: string, stated: boolean): Pick<BrandFault, 'kind' | 'detail'> | null {
  const row = RETAIL_CHAINS[key], look = effectiveChainLook(key);
  if (!row || !look) return { kind: 'unknown', detail: 'no row in the chain table' };
  if (row.fascia === DEFAULT_BOARD && !stated && !chainLogo(key) && !measuredBoard(key)) return { kind: 'unknown', detail: 'black board by default' };
  if (look.drawn !== 'chain') return { kind: 'trade', detail: `drawn ${look.board}, its own is ${row.fascia}` };
  return null;
}

/** Every chain whose shops draw in a colour that is not its own, most shops first. */
export function brandFaults(fronts: Iterable<BrandFront>, stated: ReadonlySet<string>): BrandFault[] {
  const count = new Map<string, number>();
  for (const f of fronts) if (f.word.startsWith('@')) count.set(f.word, (count.get(f.word) ?? 0) + 1);
  const out: BrandFault[] = [];
  for (const [name, n] of count) {
    const fault = chainColourFault(name.slice(1), stated.has(name.slice(1)));
    if (fault) out.push({ ...fault, name, fronts: n });
  }
  return out.sort((a, b) => b.fronts - a.fronts || (a.name < b.name ? -1 : 1));
}
