/**
 * Soft glass glare (owner notes 543b2193 Van Cleef & Arpels P.C. Hooftstraat, DESA Ceintuurbaan, 2026-12-18: "opaque
 * light-grey diagonal bar pairs across every pane"). A shop room behind glass carries the street's reflection as two
 * slanted pale streaks (retailFront.ts roomGlazing, blockFace/shopRoomTris.ts, kitRetail/bespokeRooms.ts glassStreaks).
 * The chunk has no blending, so each streak was an opaque light-grey bar from sill to head, a quarter of a metre wide on
 * a 3 m pane: it read as a sticker, not as glare.
 *
 * A first fix kept a thin glint at the top of the pane; the owner still read it as baked bars (2026-12-18, "why baked
 * glare bars on PC hooftstraat?"). With the flag on there are no streaks at all: the glass is the bead and the room.
 * Live fronts (retailFront.ts roomGlazing), compiled rooms (shopRoomTris) and bespoke rooms draw none; streaks already
 * baked into a chunk (P.C. Hooftstraat's eight faces) are hidden where the chunk loads (glassGlareThree.ts), so no face
 * needs a reinstall.
 *
 * `?softGlare=0` (SOFT_GLARE=0 in Node, `__canalRecallSoftGlare = false` in tests) draws the old streaks: byte-identical.
 */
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

/** The old pair's colours (retailFront.ts ROOM_GLASS streakHex, streak2Hex). */
export const HARD_GLARE_HEX = ['#c4ced4', '#dfe5e8'] as const;

export type P2 = [number, number];
/** One streak in (s along the glass, y up): bottom-left, bottom-right, top-right, top-left; triangles (0,1,2), (0,2,3). */
export interface GlareStreak { quad: [P2, P2, P2, P2]; hex: string }

/**
 * The two slanted streaks over the pane [s0, s1] x [y0, y1], `r01` placing them (a seeded 0..1). Flag on: none. Flag
 * off: exactly the old pair (shopRoomTris, glassStreaks drew these numbers inline).
 */
export function glareStreaks(s0: number, s1: number, y0: number, y1: number, r01: number, soft: boolean = softGlareOn()): GlareStreak[] {
  if (soft) return [];
  const w = s1 - s0, h = y1 - y0;
  const lean = Math.min(h * 0.32, w * 0.35), w1 = Math.max(0.05, w * 0.075), w2 = Math.max(0.025, w * 0.03), gap = Math.max(0.04, w * 0.05);
  const room = w - lean - w1 - gap - w2;
  if (room <= 0.02) return [];
  const s = s0 + room * (0.15 + 0.7 * r01);
  const quad = (a: number, wd: number, yb: number, ln: number): [P2, P2, P2, P2] => [[a, yb], [a + wd, yb], [a + wd + ln, y1], [a + ln, y1]];
  return [{quad: quad(s, w1, y0, lean), hex: HARD_GLARE_HEX[0]}, {quad: quad(s + w1 + gap, w2, y0, lean), hex: HARD_GLARE_HEX[1]}];
}

/** A baked hard streak's material (`c4ced4_paint_room`, `dfe5e8_paint_room`). */
export function isHardGlareMaterial(materialName: string | undefined | null): boolean {
  const m = /^([0-9a-f]{6})_paint_room$/i.exec(materialName ?? '');
  return !!m && (HARD_GLARE_HEX as readonly string[]).includes(`#${m[1].toLowerCase()}`);
}
