// Lane shops-onesource-20261211: what the game actually draws for a chain's front, in one place, so the Shopfronts
// gallery (shopfronts.html, through the buildings bundle's lookupRetailChainLook) shows the game's colours instead of
// keeping its own copies. threeBuildingFeatures.ts decides a chain row's front with `chainFrontParts`, and
// `effectiveChainLook` resolves the same parts into the board, letters, frame, awning and logo-or-lettering a card
// draws. Pure: the mesh worker reads it.
import { chainBoardFix, chainBoardOn, pandBoardFor } from './retailChainBoards.js';
import { chainLogo, templateLogoKey } from './retailChainLogos.js';
import { RETAIL_CHAINS, chainOwnFront, type RetailChain } from './retailChains.js';
import { logoFor } from './retailLogos.js';
import { chainFrontStyle, chainInteriorLight, chainPuiParts, type ChainFrontStyle, type PuiLayout } from './retailChainFront.js';
import { retailRealOn } from './retailPages.js';
import { CHAIN_TEMPLATES, REAL_ONLY_TEMPLATES, TEMPLATE_LOOKS, realAccepted, type RetailTemplate } from './retailTemplates.js';
import { bestsellerPaletteFor } from './bestsellerPalette.js';
import { frontToneOn } from './frontTone.js';

/** retailFront.ts's frame when neither the chain, the pand nor the template states one. */
export const DEFAULT_FRAME_HEX = '#2b2724';

/** A chain row's front, as threeBuildingFeatures.ts draws it: the chain whose colours apply (only where its template's
 *  real look won, or the chain has its own front), else the word lettered under the template's own look; the measured
 *  board that replaces the table's (retailChainBoards.ts, which drops the logo); and the chain-page logo key. */
export function chainFrontParts(chainKey: string | null, template: string, opts: { real?: boolean; chainBoard?: boolean; pand?: string | null } = {}): {
  retailChain?: RetailChain; chainWord?: string; boardFix?: { fascia: string; letters: string }; ownBoard?: { fascia: string; letters: string }; logoKey: string | null;
} {
  const real = opts.real ?? retailRealOn(), chainRow = chainKey ? RETAIL_CHAINS[chainKey] : undefined;
  const retailChain = chainRow && real && (realAccepted(template) || chainOwnFront(chainKey!)) ? chainRow : undefined;
  const chainWord = chainRow && !retailChain ? chainRow.word : undefined;
  const boardOn = opts.chainBoard ?? chainBoardOn();
  // Lane shops-onesource-20261211: the branch's own measured board (retailChainBoards.ts MEASURED_PAND_BOARDS) outranks
  // the chain's measured board and its table board; on a chain template row (FEBO) it is the front's own board.
  const pandBoard = boardOn ? pandBoardFor(opts.pand, chainKey ?? template) : undefined;
  const boardFix = retailChain && chainKey && boardOn ? pandBoard ?? chainBoardFix(chainKey, retailChain) : undefined;
  const ownBoard = !retailChain && pandBoard ? pandBoard : undefined;
  const tk = templateLogoKey(template, real, realAccepted(template));
  const logoKey = boardFix || ownBoard ? null : retailChain && chainKey ? (chainLogo(chainKey) ? chainKey : null) : tk && chainLogo(tk) ? tk : null;
  return { ...(retailChain ? { retailChain } : {}), ...(chainWord ? { chainWord } : {}), ...(boardFix ? { boardFix } : {}), ...(ownBoard ? { ownBoard } : {}), logoKey };
}

export type EffectiveChainLook = {
  key: string;
  template: RetailTemplate;
  /** 'chain': the chain's own board; 'template': its name lettered under the template's look (the template's real look
   *  has not won and the chain has no own front); 'none': a real-only template that has not won draws no front. */
  drawn: 'chain' | 'template' | 'none';
  board: string; letters: string; word: string; frame: string; awning?: string;
  /** The logo the board carries, or null when the word is lettered. `chainPage`: a chain-logo page cell (the key in
   *  CHAIN_LOGO_PACK); `atlas`: the round-6 template atlas. */
  logo: { kind: 'chainPage'; key: string } | { kind: 'atlas'; template: RetailTemplate } | null;
  /** Where the board colour came from: the chain table, a measured board (chainBoardFix), or the template's look. */
  boardSource: 'table' | 'measured' | 'template';
  /** Lane retail-bays-e (retailChainFront.ts): the chain's own pui as read off its fronts, and its parts for a front
   *  `spanM` wide (the gallery draws them; the board takes this look's board colour). Absent: the one template front. */
  front?: { style: ChainFrontStyle; light: { k: number; hex: number }; parts: (spanM: number, opts?: { pierM?: number; topM?: number }) => PuiLayout };
};

function withFront(key: string, board: string): { front?: EffectiveChainLook['front'] } {
  const front = frontOf(key, board);
  return front ? { front } : {};
}
function frontOf(key: string, board: string): EffectiveChainLook['front'] | undefined {
  const style = chainFrontStyle(key);
  return style ? { style, light: chainInteriorLight(style.interior.light), parts: (spanM, opts = {}) => chainPuiParts(style, spanM, { ...opts, boardHex: board }) } : undefined;
}

/** What the game draws for a chain (a RETAIL_CHAINS key, or a round-6 chain template such as 'ah' or 'jumbo'), or null
 *  for neither; with `pand`, at that branch (its MEASURED_PAND_BOARDS board). Flags default to the page's (retailReal, chainBoard); a pand's own measured paint or awning, which the
 *  game draws over a non-chain front only, never applies. */
export function effectiveChainLook(id: string, opts: { real?: boolean; chainBoard?: boolean; pand?: string | null } = {}): EffectiveChainLook | null {
  const row = id ? RETAIL_CHAINS[id] : undefined;
  const real = opts.real ?? retailRealOn();
  if (row) {
    const template = row.template, look = TEMPLATE_LOOKS[template];
    const parts = chainFrontParts(id, template, { ...opts, real });
    const shown = !(REAL_ONLY_TEMPLATES as readonly string[]).includes(template) || (real && (realAccepted(template) || !!parts.retailChain));
    const c = parts.retailChain;
    const logo = parts.logoKey ? { kind: 'chainPage' as const, key: parts.logoKey } : !parts.boardFix && logoFor(template) ? { kind: 'atlas' as const, template } : null;
    return {
      key: id, template, drawn: !shown ? 'none' : c ? 'chain' : 'template',
      board: parts.boardFix?.fascia ?? c?.fascia ?? look.fascia,
      letters: parts.boardFix?.letters ?? c?.letters ?? look.letters,
      word: row.word,
      frame: c?.frame ?? look.frame ?? DEFAULT_FRAME_HEX,
      ...((c?.awning ?? look.awning) ? { awning: c?.awning ?? look.awning } : {}),
      logo: shown ? logo : null,
      boardSource: parts.boardFix ? 'measured' : c ? 'table' : 'template',
      ...(shown ? withFront(id, parts.boardFix?.fascia ?? c?.fascia ?? look.fascia) : {}),
    };
  }
  if ((CHAIN_TEMPLATES as readonly string[]).includes(id)) {
    const template = id as RetailTemplate, baseLook = TEMPLATE_LOOKS[template];
    const bp = template === 'bestseller' && opts.pand && frontToneOn() ? bestsellerPaletteFor(opts.pand) : null;
    const look = bp ? { ...baseLook, fascia: bp.fascia, letters: bp.letters, frame: bp.frame, ...(bp.awning ? { awning: bp.awning } : {}) } : baseLook;
    const { logoKey, ownBoard } = chainFrontParts(null, template, { ...opts, real });
    const logo = logoKey ? { kind: 'chainPage' as const, key: logoKey } : !ownBoard && logoFor(template) ? { kind: 'atlas' as const, template } : null;
    return {
      key: id, template, drawn: 'chain', board: ownBoard?.fascia ?? look.fascia, letters: ownBoard?.letters ?? look.letters, word: typeof look.word === 'string' && look.word !== 'name' ? look.word : id,
      frame: look.frame ?? DEFAULT_FRAME_HEX, ...(look.awning ? { awning: look.awning } : {}), logo, boardSource: ownBoard ? 'measured' : 'template',
      ...withFront(id, ownBoard?.fascia ?? look.fascia),
    };
  }
  return null;
}
