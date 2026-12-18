/**
 * Soft glass glare (owner notes 543b2193 Van Cleef & Arpels P.C. Hooftstraat, DESA Ceintuurbaan, 2026-12-18: "opaque
 * light-grey diagonal bar pairs across every pane"). A shop room behind glass carries the street's reflection as two
 * slanted pale streaks (retailFront.ts roomGlazing, blockFace/shopRoomTris.ts, kitRetail/bespokeRooms.ts glassStreaks).
 * The chunk has no blending, so each streak was an opaque light-grey bar from sill to head, a quarter of a metre wide on
 * a 3 m pane: it read as a sticker, not as glare.
 *
 * With the flag on the pair keeps its place, slope and seed but is a glint: only the top SOFT_GLARE.from..1 of the
 * pane, SOFT_GLARE.widthK as wide, in a blue-grey nearer the glass. Baked rooms (P.C. Hooftstraat's eight faces) are
 * softened where the chunk loads (glassGlareThree.ts), so no face needs a reinstall; a face compiled with the flag on
 * bakes the soft pair in its own colours, which the load pass leaves alone.
 *
 * `?softGlare=0` (SOFT_GLARE=0 in Node, `__canalRecallSoftGlare = false` in tests) draws the old streaks: byte-identical.
 */
import type {V3} from './shopProps/kit.ts';

export const SOFT_GLARE_DEFAULT = true;
export function softGlareEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]softGlare=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v === undefined ? SOFT_GLARE_DEFAULT : v === '1';
}
let cached: boolean | undefined;
export function softGlareOn(): boolean {
  const g = globalThis as {__canalRecallSoftGlare?: boolean; location?: {search?: string}; process?: {env?: Record<string, string | undefined>}};
  if (typeof g.__canalRecallSoftGlare === 'boolean') return g.__canalRecallSoftGlare;
  return (cached ??= softGlareEnabled(g.location?.search ?? null, g.process?.env?.SOFT_GLARE ?? null));
}

/** The old pair's colours (retailFront.ts ROOM_GLASS streakHex, streak2Hex) and the soft pair's. */
export const HARD_GLARE_HEX = ['#c4ced4', '#dfe5e8'] as const;
export const SOFT_GLARE = {
  /** The glint starts this share of the pane's height up (0 = sill). */
  from: 0.6,
  /** Its streaks are this share of the old widths (the gap too). */
  widthK: 0.4,
  hex: ['#a9b7bf', '#bcc8ce'] as const,
} as const;

export type P2 = [number, number];
/** One streak in (s along the glass, y up): bottom-left, bottom-right, top-right, top-left; triangles (0,1,2), (0,2,3). */
export interface GlareStreak { quad: [P2, P2, P2, P2]; hex: string }

/**
 * The two slanted streaks over the pane [s0, s1] x [y0, y1], `r01` placing them (a seeded 0..1). Flag off: exactly the
 * old pair (shopRoomTris, glassStreaks drew these numbers inline).
 */
export function glareStreaks(s0: number, s1: number, y0: number, y1: number, r01: number, soft: boolean = softGlareOn()): GlareStreak[] {
  const w = s1 - s0, h = y1 - y0;
  const lean = Math.min(h * 0.32, w * 0.35), w1 = Math.max(0.05, w * 0.075), w2 = Math.max(0.025, w * 0.03), gap = Math.max(0.04, w * 0.05);
  const room = w - lean - w1 - gap - w2;
  if (room <= 0.02) return [];
  const s = s0 + room * (0.15 + 0.7 * r01);
  const quad = (a: number, wd: number, yb: number, ln: number): [P2, P2, P2, P2] => [[a, yb], [a + wd, yb], [a + wd + ln, y1], [a + ln, y1]];
  if (!soft) return [{quad: quad(s, w1, y0, lean), hex: HARD_GLARE_HEX[0]}, {quad: quad(s + w1 + gap, w2, y0, lean), hex: HARD_GLARE_HEX[1]}];
  const k = SOFT_GLARE.widthK, f = SOFT_GLARE.from, yb = y0 + h * f, ln = lean * (1 - f), a = s + lean * f;
  return [{quad: quad(a, w1 * k, yb, ln), hex: SOFT_GLARE.hex[0]}, {quad: quad(a + (w1 + gap) * k, w2 * k, yb, ln), hex: SOFT_GLARE.hex[1]}];
}

/** A baked hard streak's soft colour, or null (not a hard streak colour). */
export function softHexOf(materialName: string | undefined | null): string | null {
  const m = /^([0-9a-f]{6})_paint_room$/i.exec(materialName ?? '');
  const i = m ? HARD_GLARE_HEX.indexOf(`#${m[1].toLowerCase()}` as (typeof HARD_GLARE_HEX)[number]) : -1;
  return i < 0 ? null : SOFT_GLARE.hex[i];
}

/**
 * A baked hard streak (one parallelogram, its four corners in any order, y up) as the soft glint: the top of the
 * streak from SOFT_GLARE.from up, SOFT_GLARE.widthK as wide about its own centre line. Null for anything that is not an
 * upright parallelogram (left as it is by the caller).
 */
export function softenStreakQuad(corners: readonly V3[]): [V3, V3, V3, V3] | null {
  if (corners.length !== 4) return null;
  const byY = [...corners].sort((p, q) => p[1] - q[1]);
  const lo = byY.slice(0, 2), hi = byY.slice(2);
  if (Math.abs(lo[0][1] - lo[1][1]) > 1e-3 || Math.abs(hi[0][1] - hi[1][1]) > 1e-3 || hi[0][1] - lo[0][1] < 0.05) return null;
  // Order each pair along the bottom edge's direction, so left pairs with left.
  const u = [lo[1][0] - lo[0][0], lo[1][2] - lo[0][2]];
  const along = (p: V3) => p[0] * u[0] + p[2] * u[1];
  const [bl, br] = lo, [tl, tr] = along(hi[0]) <= along(hi[1]) ? hi : [hi[1], hi[0]];
  const lerp = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const f = SOFT_GLARE.from, k = SOFT_GLARE.widthK;
  const nbl = lerp(bl, tl, f), nbr = lerp(br, tr, f);
  const narrow = (l: V3, r: V3): [V3, V3] => { const c = lerp(l, r, 0.5); return [lerp(c, l, k), lerp(c, r, k)]; };
  const [a, b] = narrow(nbl, nbr), [d, c] = narrow(tl, tr);
  return [a, b, c, d];
}
