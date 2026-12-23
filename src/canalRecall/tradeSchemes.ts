/**
 * Every deli in the city had the same green front, every bookshop another green one, 600 clothes shops one beige board. A
 * street has two or three of a trade in it, so a trade without a measured colour picks one of a few fronts that shops of
 * its kind have, by the business's own name and building: the same shop always draws the same front. A colour read off a
 * photo, a chain's own, or a board survey still wins (retailFront.ts). `?tradeSchemes=0`, TRADE_SCHEMES=0 in Node: off.
 */
import type { TypeFace } from './retailTypeFaces.js';

export type TradeScheme = { fascia: string; letters: string; frame: string; face?: TypeFace };
const s = (fascia: string, letters: string, frame: string, face?: TypeFace): TradeScheme => ({ fascia, letters, frame, ...(face ? { face } : {}) });

export const TRADE_SCHEMES: Readonly<Record<string, readonly TradeScheme[]>> = {
  boutique: [s('#e9e6e0', '#262626', '#33302d'), s('#2a2a2c', '#f2eee6', '#2a2a2c', 'condensed'), s('#d9c3b0', '#3a2a24', '#6b4a3a'), s('#33473f', '#f0e8d8', '#2b3c35'), s('#f1efe9', '#7a3a34', '#e6e2d9', 'script'), s('#38465a', '#f3efe6', '#2f3b4c'), s('#c9d2cc', '#26332f', '#5d6d66', 'condensed'), s('#8e4a3c', '#f7eee2', '#4a2c26')],
  secondHand: [s('#d8923a', '#2c1f16', '#5a3a24', 'script'), s('#2f6a64', '#f4ead2', '#27544f'), s('#efe2c4', '#8a3a2c', '#7a5236', 'condensed'), s('#6a3f58', '#f4e3cc', '#4a2e40', 'script'), s('#3f5f86', '#f6ecd6', '#33496a', 'condensed')],
  kidsClothes: [s('#f3c65a', '#2c3a5a', '#e9e3d6', 'script'), s('#8cc3cc', '#26384a', '#eef0ea', 'script'), s('#c04f3c', '#fff6ea', '#efe8dc', 'script'), s('#a9c79a', '#2c3f30', '#f0ece0', 'script')],
  lingerie: [s('#f0d9d2', '#6a2a3c', '#e6d2c8', 'script'), s('#4a2838', '#f0d2c4', '#3c2230'), s('#efeae4', '#3a3236', '#d9cfc6'), s('#2c2a30', '#e8b8b4', '#2a272d', 'script')],
  bags: [s('#7a4a2e', '#f4e8d4', '#5a3622'), s('#2b2b2d', '#e2c088', '#262527'), s('#ece4d6', '#4a2f20', '#6a4a34'), s('#2f4c52', '#f2e9da', '#283f44', 'condensed')],
  shoeShop: [s('#2a2826', '#f2ede4', '#2a2826', 'condensed'), s('#ebe5da', '#3a2c24', '#4e3a2e'), s('#5a2f2a', '#f3e6d4', '#46261f'), s('#3c4f48', '#f1ead9', '#32423c')],
  butcher: [s('#7c2026', '#f6f2ea', '#24352d'), s('#f1ede4', '#a3262c', '#8a2a2c'), s('#24405e', '#f4efe4', '#e7e2d8'), s('#2e2a28', '#e9d3a8', '#2e2a28'), s('#a83a30', '#fff6ea', '#efe9dd', 'condensed')],
  deli: [s('#293d31', '#f4ebd8', '#25352b'), s('#e9dcc0', '#5a2f20', '#6a4630'), s('#8a3a2c', '#f6e9d2', '#5a2a22'), s('#22384c', '#f1e4c6', '#1f3040'), s('#c9963c', '#2c2018', '#4a3422'), s('#efece2', '#2f4a3a', '#dcd8cc', 'script')],
  wineShop: [s('#1f302a', '#f0e7d6', '#1f302a'), s('#4a1f2a', '#efdcc0', '#3c1a23'), s('#eae3d3', '#5a2230', '#6e5038'), s('#26262a', '#d9b878', '#26262a'), s('#5c6a4a', '#f3ecd8', '#48543a')],
  books: [s('#1e382e', '#f4ede0', '#22362e'), s('#26384e', '#f2e9d6', '#213044'), s('#5a2228', '#f3e6cc', '#481c21'), s('#e8dfcc', '#33261e', '#5a4030'), s('#c8922e', '#26201a', '#3a2c20'), s('#2a2a2c', '#f1ebdf', '#2a2a2c', 'condensed'), s('#a5482f', '#f8ecd8', '#6a3224')],
  jeweller: [s('#262022', '#d9b56a', '#262022'), s('#1f3340', '#e6cf9a', '#1c2c38'), s('#ece7de', '#4a3a2a', '#8a744e'), s('#2f3f36', '#e3c88a', '#28362f')],
  gallery: [s('#ebe8e2', '#2a2a2a', '#d8d4cb'), s('#2c2d30', '#f0ede6', '#2c2d30', 'condensed'), s('#c8cfd0', '#2a3238', '#565f64'), s('#e4d8c4', '#4a2c22', '#4a3a30')],
};

export function tradeSchemesOn(): boolean {
  const g = globalThis as { __canalRecallTradeSchemes?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallTradeSchemes === 'boolean') return g.__canalRecallTradeSchemes;
  return !/[?&]tradeSchemes=0\b/.test(g.location?.search ?? '') && g.process?.env?.TRADE_SCHEMES !== '0';
}

/** The front a business of this trade has; undefined for a trade with one look. */
export function tradeScheme(template: string, seed: string, word = ''): TradeScheme | undefined {
  const list = TRADE_SCHEMES[template]; if (!list || !tradeSchemesOn()) return undefined;
  let h = 2166136261; for (const c of `${seed}|${word.toLowerCase()}|scheme`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12;
  return list[(h >>> 0) % list.length];
}
