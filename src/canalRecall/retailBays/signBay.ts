/**
 * Sign bays (David 2026-12-21: "in addition to store bays, can we make sign bays so signs slot in naturally in places like
 * this?"): the tenant's sign drawn where the building keeps it, not on a fascia inside the shop opening. The model declares
 * the slots beside its store bay (types.ts SignSlots); this file sizes the sign to the tenant's name or logo and draws it:
 *
 *  - `main`, mount `board`: a box sign on legs on a canopy's roof (Jan Evertsenstraat), as wide as its lettering needs;
 *  - `main`, mount `letters`: loose letters or the logo on the building's own beam (HEMA, Kinkerstraat);
 *  - `under`: the small sign under the canopy's edge or beside an entrance.
 *
 * Pure: the front (retailFront.ts) hands in its pen and the look it resolved, so nothing here knows templates or atlases.
 */
import type {SignSlot, SignSlots} from './types.ts';

/** What a bay piece carries. `quiet`: another bay of the same shop has the sign; this one only leaves its fascia out. */
export interface SignBayIn extends SignSlots { quiet?: true }

export const SIGN_BAY = {
  /** The shop front's head under the soffit in place of a lettered fascia: the gap over it and the timber's height. */
  headGapM: 0.02, headM: 0.08,
  /** Board: depth, margin round the lettering, narrowest, room kept to the shop's ends (margin and room when the name fits no other way), legs. */
  depthM: 0.14, padM: 0.28, padZM: 0.09, minWidthM: 1.6, endM: 0.25, tightPadM: 0.1, tightEndM: 0.08, legM: 0.05, legInM: 0.35, legBackM: 0.45,
  /** The smallest small print on a main board: caps of 10 cm, larger than the plates under a canopy (`under`). */
  smallLetterM: 0.14,
  /** Narrower than this and the piece takes no board. */
  minSpanM: 1.2,
  under: {maxWidthM: 1.5, padM: 0.1, letterMinM: 0.09, depthM: 0.05},
} as const;
const LEG_HEX = '#4b4f4e';

/** The room over and under a board's lettering: less on a low slot, where 9 cm twice would leave no legible letter. */
export const boardPadZ = (h: number) => (h < 0.55 ? Math.min(SIGN_BAY.padZM, h * 0.12) : SIGN_BAY.padZM);

/** The lowest board that still holds a legible name: its lettering fills it, the letters' own lead is the margin. */
export const LOW_BOARD_M = 0.25;

export interface SignPen {
  box(a0: number, a1: number, o0: number, o1: number, z0: number, z1: number, hex: string, lit?: boolean, bottom?: boolean): void;
}
export interface SignContent {
  /** The sign's size at a letter/logo height of at most `maxH` in at most `availM`; null: nothing legible fits. */
  fit(availM: number, maxH: number): {widthM: number; heightM: number} | null;
  /** Draws it over [a0, a1], centred on `zMid`, `o` out from the wall. */
  draw(a0: number, a1: number, zMid: number, o: number, maxH: number): void;
  /** The whole name in small print, for a sign no wider than one old shop window; null under SIGN_BAY.smallLetterM. */
  small?: Pick<SignContent, 'fit' | 'draw'>;
  boardHex: string; lit?: boolean;
}
export interface SignBoard {a0: number; a1: number; /** margin beside the lettering */ padM: number; /** height left to the lettering */ letterM: number; z0: number; z1: number; o0: number; o1: number; legs: number[]}

/** The main board over the piece [s0, s1], its heights over `base`: no wider than the sign needs, centred on the shop. */
export function signBoard(slot: SignSlot, s0: number, s1: number, base: number, fit: SignContent['fit'], tight = false): SignBoard | null {
  const S = SIGN_BAY, span = s1 - s0;
  if (span < S.minSpanM) return null;
  const h = slot.y1 - slot.y0;
  let z0 = slot.y0, z1 = slot.y1, letterM = h - boardPadZ(h) * 2;
  // a long name on a narrow old house (2.5 m of shop) gets the board to the shop's ends before it gets none
  let maxW = span - S.endM * 2, padM: number = S.padM, size = tight ? null : fit(maxW - padM * 2, letterM);
  if (!size) { maxW = span - S.tightEndM * 2; padM = S.tightPadM; size = fit(maxW - padM * 2, letterM); }
  // the narrow fascias of old shop fronts (16 to 31 cm on the Haarlemmerdijk) lost every name: the lettering takes the whole
  // board there, and a board under LOW_BOARD_M grows a few centimetres round its middle
  if (!size && h < 0.35) {
    letterM = Math.max(h, LOW_BOARD_M); const mid = (z0 + z1) / 2; z0 = mid - letterM / 2; z1 = mid + letterM / 2;
    maxW = span - S.endM * 2; padM = S.padM; size = fit(maxW - padM * 2, letterM);
    if (!size) { maxW = span - S.tightEndM * 2; padM = S.tightPadM; size = fit(maxW - padM * 2, letterM); }
  }
  if (!size) return null;
  const w = Math.min(maxW, Math.max(S.minWidthM, size.widthM + padM * 2)), mid = (s0 + s1) / 2, a0 = mid - w / 2, a1 = mid + w / 2;
  const inM = Math.min(S.legInM, w / 4);
  return {a0, a1, padM, letterM, z0: base + z0, z1: base + z1, o0: slot.outM, o1: slot.outM + S.depthM, legs: slot.footM !== undefined && slot.footM < slot.y0 - 0.02 ? [a0 + inM, a1 - inM] : []};
}

/** Where loose letters stand on the piece [s0, s1]: its widest clear stretch, the nearest to its middle among equals. */
export function clearStretch(slot: SignSlot, s0: number, s1: number): [number, number] {
  const off = (c: [number, number]) => Math.abs(c[0] + c[1] - s0 - s1) / 2;
  const free = (slot.clearM ?? []).map(([a, b]): [number, number] => [Math.max(a, s0), Math.min(b, s1)]).filter(([a, b]) => b > a);
  return free.sort((p, q) => { const d = (q[1] - q[0]) - (p[1] - p[0]); return Math.abs(d) > 0.3 ? d : off(p) - off(q); })[0] ?? [s0, s1];
}

/** Draws the main sign; its extent along the wall, or null when the slot stays empty (no name, or none that fits). */
export function drawMainSign(pen: SignPen, slot: SignSlot, content: SignContent, s0: number, s1: number, base: number): [number, number] | null {
  const S = SIGN_BAY;
  if (slot.mount === 'letters') {
    [s0, s1] = clearStretch(slot, s0, s1);
    const h = slot.y1 - slot.y0, avail = s1 - s0 - S.endM * 2, size = avail > 0.4 ? content.fit(avail, h) : null;
    if (!size) return null;
    const mid = (s0 + s1) / 2;
    content.draw(s0 + S.endM, s1 - S.endM, base + (slot.y0 + slot.y1) / 2, slot.outM + 0.02, h);
    return [mid - size.widthM / 2, mid + size.widthM / 2];
  }
  // Prinsengracht 122 (2026-12-25): DUIJN HORECAMAKELAARS over a 2.5 m window fitted at no shop-front letter size, so the
  // board stayed away altogether, as on 70 of the city's 352 such signs. The whole name then goes on in small print.
  const full = signBoard(slot, s0, s1, base, content.fit), b = full ?? (content.small ? signBoard(slot, s0, s1, base, content.small.fit, true) : null);
  if (!b) return null;
  pen.box(b.a0, b.a1, b.o0, b.o1, b.z0, b.z1, content.boardHex, content.lit, true);
  const foot = base + (slot.footM ?? slot.y0), w = S.legM / 2;
  for (const x of b.legs) {
    pen.box(x - w, x + w, b.o0 + 0.02, b.o0 + 0.02 + S.legM, foot, b.z0, LEG_HEX);
    // The stay behind it on the slab, so the board reads as standing there and not as floating.
    pen.box(x - w, x + w, b.o0 - S.legBackM, b.o0 + 0.02, foot, foot + S.legM, LEG_HEX);
  }
  (full ? content : content.small!).draw(b.a0 + b.padM, b.a1 - b.padM, (b.z0 + b.z1) / 2, b.o1 + 0.012, b.letterM);
  return [b.a0, b.a1];
}

/** The small sign's box: `widthOf(h)` is the lettering's width at height h. Null when it would be illegible. */
export function underSign(slot: SignSlot, s0: number, s1: number, base: number, widthPerM: number): {a0: number; a1: number; z0: number; z1: number; letterM: number} | null {
  const U = SIGN_BAY.under, maxW = Math.min(U.maxWidthM, (s1 - s0) * 0.5), h = slot.y1 - slot.y0;
  if (!(widthPerM > 0)) return null;
  const letterM = Math.min(h - 0.05, (maxW - U.padM * 2) / widthPerM);
  if (letterM < U.letterMinM) return null;
  const w = Math.min(maxW, letterM * widthPerM + U.padM * 2), mid = (s0 + s1) / 2;
  return {a0: mid - w / 2, a1: mid + w / 2, z0: base + slot.y0, z1: base + slot.y1, letterM};
}

/** A slot must be a real place for a sign: over the bay's door, not behind the wall by more than a set-back, not a sliver. */
export function signSlotProblems(signs: SignSlots | undefined, at: string): string[] {
  const p: string[] = [];
  for (const [k, s] of Object.entries(signs ?? {}) as [string, SignSlot][]) {
    if (!(s.y1 - s.y0 >= 0.12 && s.y1 - s.y0 <= 1.6)) p.push(`${at}: signs.${k} is ${(s.y1 - s.y0).toFixed(2)} m high`);
    if (!(s.y0 >= 1.9 && s.y1 <= 9)) p.push(`${at}: signs.${k} at ${s.y0}-${s.y1} m (a rider's head, or over the shop storey)`);
    if (!(s.outM >= -0.5 && s.outM <= 5)) p.push(`${at}: signs.${k} stands ${s.outM} m out`);
    if (s.footM !== undefined && s.footM > s.y0 + 1e-6) p.push(`${at}: signs.${k} foot over its board`);
  }
  return p;
}
