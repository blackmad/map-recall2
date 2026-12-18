// Lane storefront-20261217 (feedback triage 2026-12-17, lane 1, class c: ddb99b55, 496de6ec, 1bf13ccb, e52afef2,
// f823b322): a drawn front's frame tone in the classes the panorama reader gives a pui (retailPuiPaint.ts PUI_GATE):
// pale (L >= 0.66, C <= 0.06), colour (C >= 0.07, L 0.22..0.85), else dark. Pure.
import { oklab, PUI_GATE } from './retailPuiPaint.js';

/** The pui frame a template without its own draws (retailFront.ts frontTris), a near-black timber. */
export const DEFAULT_FRAME_HEX = '#2b2724';

export function labOf(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return oklab((n >> 16) & 255, (n >> 8) & 255, n & 255);
}
/** OKLab lightness, 0..1. */
export const lightnessL = (hex: string): number => labOf(hex)[0];
export function frontToneClass(hex: string): 'pale' | 'colour' | 'dark' {
  const [L, a, b] = labOf(hex), C = Math.hypot(a, b), G = PUI_GATE;
  if (L >= G.pale.L && C <= G.pale.C) return 'pale';
  if (C >= G.colour.C && L >= G.colour.L0 && L <= G.colour.L1) return 'colour';
  return 'dark';
}

/**
 * The frame an unmeasured front draws when its template states none, in the proportions the panorama reader measured
 * on 1,711 pands (data/retail-ground/pui-paint.json, 2026-12-17 census scripts/storefronts/front-tone-census.ts): 25.2 %
 * pale, 2.9 % colour, 71.9 % dark (a dark reading is glass and dark paint together), each at its class's median drawn
 * paint (retailPuiPaint.ts drawnPaint): pale #dce7e7 (L 0.92), colour #a57a5a (L 0.61), dark #403c3a (L 0.36, the
 * DARK_PAINT_L floor). Before, all 9,797 unmeasured template fronts drew #2b2724 (L 0.30): 99 % dark against the
 * photos' 72 %, and darker than any measured dark paint. Stable per pand (`seed`).
 */
export const MEASURED_FRAME = { pale: { share: 0.252, hex: '#dce7e7' }, colour: { share: 0.029, hex: '#a57a5a' }, dark: { hex: '#403c3a' } } as const;
export function measuredDefaultFrame(seed: string): string {
  let h = 2166136261;
  const s = `${seed}:frame`;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  const u = (h >>> 0) / 4294967296, M = MEASURED_FRAME;
  return u < M.pale.share ? M.pale.hex : u < M.pale.share + M.colour.share ? M.colour.hex : M.dark.hex;
}
/** `?frontTone=0` (FRONT_TONE=0, the global false): every unmeasured front draws DEFAULT_FRAME_HEX as before. */
export function frontToneOn(): boolean {
  const g = globalThis as { __canalRecallFrontTone?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallFrontTone === 'boolean') return g.__canalRecallFrontTone;
  return !/[?&]frontTone=0\b/.test(g.location?.search ?? '') && g.process?.env?.FRONT_TONE !== '0';
}
