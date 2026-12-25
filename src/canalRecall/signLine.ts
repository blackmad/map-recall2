// One sign line per building (David 2026-12-22, De Clercqstraat 46: "why are the signs at different heights"). A template
// front (retailFront.ts) hangs its board from the ground storey's own height; the painted shop windows left beside it on
// the same building (bayTextures.ts puiAt) carry a painted band at fixed shares of their cell (retailTemplates.ts PUI), so
// one shop showed boards at two heights. The windows beside a front now carry its board on: same foot, same top, same
// stand-off, drawn over the painted band. `?signLine=0` (SIGN_LINE=0, `__canalRecallSignLine`) turns it off.
import { Builder, FRONT, calibrateFasciaHex, chainLook, frontFaceTop, shadeHex, unnamedBoard, type FrontTri, type RetailFrontInput, type WallFrame } from './retailFront.js';
import { noEmptyBoardOn } from './shopFixFlags.js';
import { PUI } from './retailTemplates.js';

/** A leftover shorter than this (m) is a pier, not a shop window. */
export const SIGN_LINE_MIN_M = 0.25;
let cached: boolean | undefined;
export function signLineOn(): boolean {
  const g = globalThis as { __canalRecallSignLine?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallSignLine === 'boolean') return g.__canalRecallSignLine;
  return (cached ??= !/[?&]signLine=0\b/.test(g.location?.search ?? '') && g.process?.env?.SIGN_LINE !== '0');
}

/** The board line of a front over a ground storey `groundM` tall on `base`: its foot and its top (m). */
export function frontSignLine(base: number, groundM: number): { foot: number; top: number } {
  const top = frontFaceTop({}, base, groundM);
  return { foot: top - FRONT.fasciaM, top };
}
/** The painted band of a shop cell over [z0, z1]: its foot and its top (m). */
export function paintedSignLine(z0: number, z1: number): { foot: number; top: number } {
  const h = z1 - z0;
  return { foot: z1 - h * PUI.fasciaBottom, top: z1 - h * PUI.fasciaTop };
}

export type SignLineRec = { id: string; lenM: number; /** On the wall a front stands on: that shop's front stops short (wholeFront.ts). */ onFront: boolean; front: { foot: number; top: number }; painted: { foot: number; top: number }; /** The line the game shows there. */ drawn: { foot: number; top: number } };
/** Census and check hook (scripts/sign-line/census.ts): every stretch of shop windows left beside a front. */
export const signLineProbe: { sink?: (r: SignLineRec) => void } = {};

/**
 * The board over the shop windows [a0, a1] beside a front, on the front's line; `blockHex` is the plain board of a
 * building with several businesses. A front with no board (an unnamed shop, letters on the wall) gets plain wall there.
 */
export function signLineTris(input: RetailFrontInput, e: WallFrame, a0: number, a1: number, base: number, groundM: number, z0: number, z1: number, blockHex: string | undefined, id: string, onFront = false): FrontTri[] {
  const front = frontSignLine(base, groundM), painted = paintedSignLine(z0, z1);
  signLineProbe.sink?.({ id, lenM: a1 - a0, onFront, front, painted, drawn: signLineOn() ? front : painted });
  if (!signLineOn()) return [];
  const look = chainLook(input), b = new Builder(e), wall = input.wallHex ?? '#cfc6b4';
  b.far = !!input.far;
  const bare = !blockHex && (look.mount === 'wall' || (noEmptyBoardOn() && unnamedBoard(input, look)));
  const raw = blockHex ?? (input.board && !input.logo ? input.board.fascia : look.board === 'frame' ? input.frameHex ?? input.paint ?? look.frame ?? '#2b2724' : input.paint && !input.logo ? input.paint : look.fascia);
  const board = calibrateFasciaHex(raw), cap = shadeHex(board, 0.72), top = front.top + FRONT.capM;
  if (bare) b.slab(a0, a1, 0.005, 0.02, Math.min(front.foot, painted.foot), Math.max(top, painted.top), wall, 'bottom', false);
  else {
    b.slab(a0, a1, 0.01, FRONT.fasciaOutM, front.foot, front.top, board, 'bottom');
    b.slab(a0, a1, 0.01, FRONT.capOutM, front.top, top, cap, 'bottom');
    // The painted band past the board: wall above it, the pui's frame under it.
    if (painted.top > top + 0.01) b.panel(a0, a1, 0.006, top, painted.top, wall);
    if (painted.foot < front.foot - 0.01) b.panel(a0, a1, 0.006, painted.foot - 0.02, front.foot, shadeHex(board, 0.6));
  }
  return b.out;
}
