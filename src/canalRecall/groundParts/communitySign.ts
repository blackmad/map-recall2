// A community centre's name sign (lane buurthuizen-20261122): the one part that makes a buurthuis, buurtkamer or Huis
// van de Wijk recognisable on a generated building, without replacing its ground storey with a shopfront.
//
// What the panoramas show (Gemeente Amsterdam Panoramabeelden, CC BY 4.0; 40 centres cut by
// scripts/retail-ground/front-photos.ts, sheets in the lane report): the buildings are ordinary blocks, former schools
// and small pavilions with no shared front; what they share is the house's name on the wall over or beside the entrance,
// either a light plaque with dark letters or channel letters straight on the wall (De Coenen: dark letters on pale
// brick; Archipel: lime letters on black cladding), and a smaller line naming what it is ("BUURTHUIS", "HUIS VAN DE
// WIJK") on some. So the part is:
//   - 'plaque' (default): a board standing a few centimetres off the wall, a dark edge round a pale face, the kicker line
//     small over the name;
//   - 'wall': the letters alone on the wall in the read ink (a per-pand read, data/buurthuizen/sign-reads.json).
// It sits over the entrance zone, its bottom no lower than the door heads (COMMUNITY_SIGN.minBottomM), its top under
// the ground storey's top; the wall behind is not cut and the generated ground storey stays.
//
// Drawn through a three-call sink (retailFront.ts Builder satisfies it): metres in the wall's frame, `a` along it left
// to right as seen, `o` out from the wall, `z` up from the pavement.
import { glyphLayout } from '../retailLogos.js';
import { centreSign } from '../communityCentres.js';

export interface CommunitySignSink {
  panel(a0: number, a1: number, o: number, z0: number, z1: number, hex: string, lit?: boolean): void;
  box(a0: number, a1: number, o0: number, o1: number, z0: number, z1: number, hex: string, lit?: boolean): void;
  word(text: string, a0: number, a1: number, zMid: number, o: number, maxH: number, hex: string, board: string, lit: boolean, layer: number | undefined): void;
}

/** A per-pand read of the sign; every field absent takes COMMUNITY_SIGN's default. */
export interface CommunitySignSpec {
  kind?: 'plaque' | 'wall';
  /** Letter colour. */
  ink?: string;
  /** The plaque's face, or (kind 'wall') the wall colour behind the letters. */
  board?: string;
  /** Draw the kicker line ("HUIS VAN DE WIJK") when the name has one; default true. */
  kicker?: boolean;
  /** Where along the front the sign's middle stands, as a share of the span (0 left, 1 right, seen from the street). */
  at?: number;
}

/** Proportions (m) and colours of the default plaque. */
export const COMMUNITY_SIGN = {
  board: '#f2f0e9', edge: '#2a2f35', ink: '#1d2733', kickerInk: '#a3262a',
  /** Name and kicker letter heights at most, the plaque's margin round the text, the gap between lines. Letters are
   *  never under `minLetterM` (retailFront.ts MIN_LETTER_H: smaller lettering does not read at riding distance), so a
   *  line too long for the plaque loses its tail words, as a fascia does. */
  nameM: 0.45, kickerM: 0.36, minLetterM: 0.35, padM: 0.14, gapM: 0.06,
  /** The plaque stands this far off the wall, its face inset from the edge by `rimM`. */
  depthM: 0.05, rimM: 0.035,
  /** The plaque's width at most, and the share of the front it may take. */
  maxWidthM: 5.2, maxShare: 0.92,
  /** The plaque's bottom no lower than this over the pavement (the door heads), its top this far under the storey top. */
  minBottomM: 2.3, topGapM: 0.1,
} as const;

/** The line as the lettering draws it (retailFront.ts fitWord): the most leading words that fit `availM` at a height of
 *  at least minLetterM, as tall as fits up to `maxH`; null when not even one word fits. */
export function fitLine(text: string, availM: number, maxH: number): { text: string; h: number; w: number } | null {
  const words = text.trim().split(/\s+/).filter(Boolean);
  for (let k = words.length; k >= 1; k--) {
    const t = words.slice(0, k).join(' '), unit = glyphLayout(t).width;
    if (unit <= 0) continue;
    const h = Math.min(maxH, availM / unit);
    if (h >= COMMUNITY_SIGN.minLetterM - 1e-9) return { text: t, h, w: unit * h };
  }
  return null;
}

/** The sign's lines for a staged word ("HUIS VAN DE WIJK DE PIJP"): the kicker and the name, upper case. */
export function communitySignLines(word: string, spec: CommunitySignSpec = {}): { kicker: string | null; name: string } {
  const s = centreSign(word);
  return spec.kicker === false ? { kicker: null, name: s.name } : s;
}

/**
 * The sign over [s0, s1] of the front, the ground storey from `base` to `top`. `layer`: the lettering layer (the
 * retail logo layer); without one only the plaque draws. Returns the sign's span, or null when nothing fits.
 */
export function drawCommunitySign(sink: CommunitySignSink, word: string, spec: CommunitySignSpec | undefined, s0: number, s1: number, base: number, top: number, layer: number | undefined): { a0: number; a1: number; z0: number; z1: number } | null {
  const K = COMMUNITY_SIGN, sp = spec ?? {}, { kicker, name } = communitySignLines(word, sp);
  if (!name.trim() || s1 - s0 < 1) return null;
  const avail = Math.min(K.maxWidthM, (s1 - s0) * K.maxShare) - 2 * K.padM;
  const line = fitLine(name, avail, K.nameM);
  if (!line) return null;
  // The kicker reads whole or not at all ("HUIS VAN DE" says nothing).
  const kick0 = kicker ? fitLine(kicker, avail, Math.min(K.kickerM, line.h)) : null, kick = kick0 && kick0.text === kicker ? kick0 : null;
  const w = Math.max(line.w, kick?.w ?? 0) + 2 * K.padM, h = line.h + (kick ? kick.h + K.gapM : 0) + 2 * K.padM;
  const at = Math.max(0, Math.min(1, sp.at ?? 0.5)), mid = Math.max(s0 + w / 2, Math.min(s1 - w / 2, s0 + (s1 - s0) * at));
  const a0 = mid - w / 2, a1 = mid + w / 2;
  const z1 = Math.max(base + K.minBottomM + h, top - K.topGapM), z0 = z1 - h;
  const wall = sp.kind === 'wall';
  const ink = sp.ink ?? K.ink, board = sp.board ?? K.board;
  let o = 0.006;
  if (!wall) {
    sink.box(a0, a1, 0, K.depthM, z0, z1, K.edge);
    sink.panel(a0 + K.rimM, a1 - K.rimM, K.depthM + 0.002, z0 + K.rimM, z1 - K.rimM, board);
    o = K.depthM + 0.006;
  }
  const nameMid = z0 + K.padM + line.h / 2;
  sink.word(line.text, a0 + K.padM, a1 - K.padM, nameMid, o, line.h, ink, board, false, layer);
  if (kick) sink.word(kick.text, a0 + K.padM, a1 - K.padM, nameMid + line.h / 2 + K.gapM + kick.h / 2, o, kick.h, wall || sp.ink ? ink : K.kickerInk, board, false, layer);
  return { a0, a1, z0, z1 };
}
