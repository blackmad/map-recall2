// The riding surface: AHN relief plus measured bridge decks, as one height
// function every ground mesh, overlay and model base samples (pure).
//
// Scene frame: the game's local metres (x east, y north) and z in metres above
// `sceneDatumNAP` (+1.37 m NAP: canal water −0.40 m NAP plus the 1.77 m quay
// freeboard the flat elevation layer uses), so the canal belt's quays stay near
// z = 0 and the water sits at z = −1.77 as before.
//
// Decks join the roads by construction. A measured profile stores the deck
// height relative to the straight line between its two approach ends; that
// line is re-based on *our* relief at those ends (which agrees with the bridge
// pipeline's AHN to ~0.1 m), so the crown lands at the measured height. The
// approach ramps are ground the DTM already carries, so only the deck span
// (`profile.deck`, the DSM-only part) lifts the surface, eased from the relief
// over DECK_EASE_M at each end. Where the deck starts the riding surface is
// the relief itself — no seam, no step — and the quay walls, street ribbons
// and route ribbon all sample this one function.

import { ChangeLog } from './changeLog.js';
import { applyLocalToRdInto, type GroundField, type LocalToRd } from './heightField.js';
import { fillAt, type Fill } from './streetDips.js';
import type { DeckProfile } from '../elevation/bridgeDeck.js';
import { coveredAt, cutDirAt, cutRelief, insideCut, locateCut, openInCut, type Cut } from './tunnels.js';

export type Vec2 = [number, number];
export type HeightFn = (x: number, y: number) => number;

/** Lateral blend from a deck edge back to the ground, metres. */
export const DECK_BLEND_M = 0.75;
/** A deck's box, and its weight with it, runs this far past its measured end, metres. */
const MEASURED_PAST_M = 2.75;
/**
 * Beside a way deck's bank-climb ranges (DeckProfile.banks, wayDecks.ts BANK_CLIMB_MAX_M, lane crossing-grade
 * 2026-11-14) the surface falls from the deck's edge to the relief as an embankment's side: over (deck top - relief) /
 * BANK_SIDE_GRADE (1:2, the smoothstep's steepest 1:1.33), at least DECK_BLEND_M, at most BANK_SIDE_MAX_M. The relief
 * there is the elevation model's interpolation under the abutment, metres under the real bank; over the 0.75 m blend the
 * deck stood on a wall with the ground beside it open.
 */
export const BANK_SIDE_GRADE = 0.5, BANK_SIDE_MAX_M = 8;
/** holeCarry's lateral column spacing and the carried stretch's padding along the deck, metres (bridgeGaps.ts holeCarry). */
export const HOLE_CARRY_COL_M = 1, HOLE_CARRY_PAD_M = 1;
/** Two lanes beside each other whose ends lie farther apart than this, metres, are no one slanted edge. */
const CARRY_SLANT_M = 4;
/** Longitudinal ease from the relief onto the deck at each deck end, metres. */
export const DECK_EASE_M = 2.5;
/**
 * Steepest grade the ease may make (smoothstep peaks at 1.5× its mean): where
 * the DTM approach ends well below the deck start (BRU0067: 0.5 m), the ease
 * lengthens to keep this grade instead of a 35 % kink in 0.5 m. Masonry arches
 * keep their short, steep hump.
 */
export const DECK_EASE_MAX_GRADE = 0.2;
const DECK_EASE_MAX_M = 6;
/**
 * The ramp up to a measured deck (approachRamps, 2026-12-22, David's notes abbe7440 and c972cefb "bad pavement", "broken
 * geometry here"). A measured span is the DSM-only part of the bridge; the ramps before it were taken to be ground the
 * relief carries. Beside a canal it often does not: the elevation model has no ground under the abutment, and the
 * relief drawn there is the quay's. On 535 of 1,122 measured bridges an end stood more than 0.3 m over the ground beside
 * it, and the whole climb was squeezed into the 2.5 m ease. The bridge's own measured heights go on over the ramps
 * (Bushuissluis: 0.04 to 0.95 m over 25 m), so the lift now starts further out: from the span's end down at
 * RAMP_GRADE, never over the measured height, to where it meets the ground.
 */
export const RAMP_GRADE = 0.1;
/** Past a declared end's line the ground takes over from the deck over this length, metres (DeckProfile.landing). */
export const LANDING_TAIL_M = 3;
/** An end less than this over the ground beside it needs no ramp; a ramp ends within RAMP_MEET_M of the ground (m). */
export const RAMP_MIN_JUMP_M = 0.1, RAMP_MEET_M = 0.02;
/** The most of a ramp's length its inside edge may lose in a bend (rampCrowding). */
export const RAMP_MAX_CROWDING = 0.45, RAMP_CROWDING_REACH_M = 3;
/** The bridge's side goes from a ramp's slope to its own over this long, metres. */
export const RAMP_SIDE_TAPER_M = 6;
/** Up to this height a ramp still leans with the street it starts on: level across from its first metre, it stood 30 cm over the low side of the quay (Kaasmarktsluis, 52.36481, 4.89606). */
export const RAMP_FOOT_RISE_M = 0.3, RAMP_LEAN_MAX_M = 0.5;
/**
 * Steepest grade a measured deck span may climb (1:8). The AHN DSM sees cars,
 * lamp posts and railings as deck; a lower envelope at this grade takes their
 * spikes out without lowering any crown (13 of 931 decks change by > 2 cm, no
 * crown by > 5 cm; lane bridges-elevation 2026-10-13).
 */
export const DECK_MAX_GRADE = 0.12;
/** A held deck (DeckProfile.voidHold) drops toward its void end at most this steeply past the tracks (DECK_MAX_GRADE). */
export const VOID_DROP_GRADE = DECK_MAX_GRADE;
const BUCKET_M = 25;
const bucketKey = (bx: number, by: number) => (bx + 1_048_576) * 2_097_152 + (by + 1_048_576);

/**
 * GroundSurface.locate's segment index for long profiles (lane rail-street-speed 2026-11-14: a 4,660-station viaduct
 * deck, OSM 130106320, took 4 M locates of 4,660 segments each in one Sloterdijk cell build, 90 % of it). Segments in
 * blocks of LOCATE_BLOCK consecutive ones, each block's point bbox; locate scans only the blocks whose bbox can hold a
 * segment as near as the nearest block's best, in index order with the same arithmetic, so it returns exactly what the
 * full scan returns (the first segment at the minimum distance). Keyed on the profile's `x` array; a profile whose
 * stations move in place (wayDecks.ts setDeckSides) must call forgetLocateIndex.
 */
const LOCATE_BLOCK = 8, LOCATE_GROUP = 8, LOCATE_INDEX_MIN_STATIONS = 4 * LOCATE_BLOCK;
interface LocateIndex { y: Float64Array; n: number; /** Block boxes x0, y0, x1, y1. */ boxes: Float64Array; /** Boxes of LOCATE_GROUP consecutive blocks. */ groups: Float64Array }
const locateIndexes = new WeakMap<Float64Array, LocateIndex>();
export function forgetLocateIndex(p: DeckProfile): void { locateIndexes.delete(p.x); foundX.fill(NaN); }
/**
 * The last few nearest-segment answers: one vertex asks for its deck weight, its height and its street height in a row,
 * each through `locate` for the same decks. Keyed on the stations' arrays, which only setDeckSides changes in place.
 */
const FOUND = 8, foundX = new Float64Array(FOUND).fill(NaN), foundY = new Float64Array(FOUND), foundD2 = new Float64Array(FOUND), foundT = new Float64Array(FOUND), foundI = new Int32Array(FOUND), foundIn: (Float64Array | null)[] = new Array(FOUND).fill(null);
let foundNext = 0;
function locateIndex(p: DeckProfile): LocateIndex {
  const n = p.x.length, hit = locateIndexes.get(p.x);
  if (hit && hit.y === p.y && hit.n === n) return hit;
  const nb = Math.ceil((n - 1) / LOCATE_BLOCK), boxes = new Float64Array(nb * 4), groups = new Float64Array(Math.ceil(nb / LOCATE_GROUP) * 4).fill(NaN);
  for (let b = 0; b < nb; b++) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    // A NaN station makes the box NaN: never skipped (NaN > bound is false).
    for (let i = b * LOCATE_BLOCK, end = Math.min((b + 1) * LOCATE_BLOCK, n - 1); i <= end; i++) {
      const x = p.x[i], y = p.y[i];
      if (x !== x || y !== y) { x0 = y0 = x1 = y1 = NaN; break; }
      x0 = x0 < x ? x0 : x; y0 = y0 < y ? y0 : y; x1 = x1 > x ? x1 : x; y1 = y1 > y ? y1 : y;
    }
    boxes[4 * b] = x0; boxes[4 * b + 1] = y0; boxes[4 * b + 2] = x1; boxes[4 * b + 3] = y1;
    const g = 4 * Math.floor(b / LOCATE_GROUP);
    if (b % LOCATE_GROUP === 0) { groups[g] = x0; groups[g + 1] = y0; groups[g + 2] = x1; groups[g + 3] = y1; }
    else if (groups[g] === groups[g] && x0 === x0) { groups[g] = Math.min(groups[g], x0); groups[g + 1] = Math.min(groups[g + 1], y0); groups[g + 2] = Math.max(groups[g + 2], x1); groups[g + 3] = Math.max(groups[g + 3], y1); }
    else groups[g] = groups[g + 1] = groups[g + 2] = groups[g + 3] = NaN;
  }
  const index = { y: p.y, n, boxes, groups };
  locateIndexes.set(p.x, index);
  return index;
}
/** Squared distance from (x, y) to box b (a lower bound of every segment's in it); NaN for a NaN box. */
function boxDist2(boxes: Float64Array, b: number, x: number, y: number): number {
  const x0 = boxes[4 * b], y0 = boxes[4 * b + 1], x1 = boxes[4 * b + 2], y1 = boxes[4 * b + 3];
  const dx = x < x0 ? x0 - x : x > x1 ? x - x1 : 0, dy = y < y0 ? y0 - y : y > y1 ? y - y1 : 0;
  return x0 !== x0 ? NaN : dx * dx + dy * dy;
}

export interface DeckSurface {
  profile: DeckProfile;
  /** Scene z of the deck top per station (on the centreline, ease included). */
  z: Float64Array;
  /** Relief z at the two approach ends the profile was re-based on. */
  ends: [number, number];
  /** The deck span in stations (the profile's `deck`, clamped to its stations). */
  span: [number, number];
  /** Ease length at each deck end, metres (DECK_EASE_M, longer where the step onto the deck is high). */
  ease: [number, number];
  /** Stations by smoothed bisector lines, continuous across the centreline's bends (`deckBisect`, BISECT_HALF_M; locate). */
  bisect?: true;
  /** Ramped decks: per station how much the surface keeps the cross slope of the street where the ramp starts (1 there, 0 once it stands RAMP_FOOT_RISE_M up), and per end of the deck that start: x, y, the normal, the relief. */
  foot?: { own: Float64Array; at: ([number, number, number, number, number] | null)[] };
}

/**
 * deckBisect (lane street-fixes-20261211, feedback 0052abb2, the Ryckerbrug BRU0167): a point's station is read between
 * the bisector lines of the stations either side of it, each station's tangent averaged over ±BISECT_HALF_M. The nearest
 * segment's station jumps on the inside of a bend by about 2·lateral·tan(θ/2): 1.6 m at 19 m from the Rozengracht's
 * centreline, where the survey widens the deck over the Lijnbaansgracht, so the deck's level and its end ease (both read
 * by station) stood as 0.6 m cliffs in the riding surface. Averaged tangents turn slowly enough that the bisector lines
 * do not cross within any deck's half-width.
 */
export const BISECT_HALF_M = 5;
const bisectTangents = new WeakMap<DeckProfile, { tx: Float64Array; ty: Float64Array }>();
function tangentsOf(p: DeckProfile): { tx: Float64Array; ty: Float64Array } {
  let t = bisectTangents.get(p);
  if (t) return t;
  const n = p.x.length, tx = new Float64Array(n), ty = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let a = i, b = i;
    while (a > 0 && p.s[i] - p.s[a] < BISECT_HALF_M) a--;
    while (b < n - 1 && p.s[b] - p.s[i] < BISECT_HALF_M) b++;
    const dx = p.x[b] - p.x[a], dy = p.y[b] - p.y[a], l = Math.hypot(dx, dy) || 1;
    tx[i] = dx / l; ty[i] = dy / l;
  }
  t = { tx, ty };
  bisectTangents.set(p, t);
  return t;
}
/** The segment and fraction whose bisector lines bracket (x, y), searched from the nearest segment `i`. */
function bisectAt(p: DeckProfile, x: number, y: number, i: number, t: number): [number, number] {
  const n = p.x.length;
  if (n < 3) return [i, t];
  const { tx, ty } = tangentsOf(p);
  const past = (k: number) => (x - p.x[k]) * tx[k] + (y - p.y[k]) * ty[k];
  let a = past(i), b = past(i + 1);
  for (let guard = n; guard > 0 && a < 0 && i > 0; guard--) { i--; b = a; a = past(i); }
  for (let guard = n; guard > 0 && b > 0 && i < n - 2; guard--) { i++; a = b; b = past(i + 1); }
  if (!(a - b > 1e-9)) return [i, a <= 0 ? 0 : 1];
  return [i, Math.max(0, Math.min(1, a / (a - b)))];
}

/** Lower envelope of `h` at `grade` within the deck span `[d0, d1]` (outside it, h is untouched: the relief carries the ramps). */
export function clampDeckGrade(s: Float64Array, h: Float64Array, deck: readonly [number, number], grade: number): Float64Array {
  const out = h.slice(), idx: number[] = [];
  for (let i = 0; i < s.length; i++) if (s[i] >= deck[0] && s[i] <= deck[1]) idx.push(i);
  for (let k = 1; k < idx.length; k++) { const i = idx[k], j = idx[k - 1]; out[i] = Math.min(out[i], out[j] + grade * (s[i] - s[j])); }
  for (let k = idx.length - 2; k >= 0; k--) { const i = idx[k], j = idx[k + 1]; out[i] = Math.min(out[i], out[j] + grade * (s[j] - s[i])); }
  return out;
}

const smoothstep = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** How far beside a deck's footprint it can reach the surface: its lateral blend, wider beside a bank climb. */
export const deckPad = (p: DeckProfile): number => (p.banks ? BANK_SIDE_MAX_M : DECK_BLEND_M);
/** Is station `s` inside one of the deck's bank-climb ranges (DeckProfile.banks)? */
const inBank = (p: DeckProfile, s: number): boolean => !!p.banks && p.banks.some(([a, b]) => s >= a && s <= b);
/** The lateral blend at station `s`, `rise` metres of deck over the relief (BANK_SIDE_GRADE beside a bank climb). */
const blendAt = (p: DeckProfile, s: number, rise: number): number => {
  if (!p.banks) return DECK_BLEND_M;
  const side = () => Math.min(BANK_SIDE_MAX_M, Math.max(DECK_BLEND_M, rise / BANK_SIDE_GRADE));
  if (inBank(p, s)) return side();
  if (!p.ramped) return DECK_BLEND_M;
  // Past the end of a ramp the bridge's own side is steep; from the one to the other in one step stood a wall.
  const past = Math.min(...p.banks.map(([a, b]) => (s < a ? a - s : s - b)));
  return past >= RAMP_SIDE_TAPER_M ? DECK_BLEND_M : side() + (DECK_BLEND_M - side()) * (past / RAMP_SIDE_TAPER_M);
};

/** How much shorter the climb at station `at` is along the bridge's inside edge than along its middle: turn per metre × half-width (0 straight, 1 no length left). */
function rampCrowding(p: DeckProfile, at: number, core: readonly [number, number]): number {
  const n = p.s.length, from = at === core[0] ? at - RAMP_CROWDING_REACH_M : at, to = from + RAMP_CROWDING_REACH_M;
  let half = 0, a = -1, b = -1;
  for (let i = 0; i < n; i++) {
    if (p.s[i] >= core[0] && p.s[i] <= core[1]) half = Math.max(half, p.halfWidth[i]);
    if (p.s[i] <= from) a = i;
    if (p.s[i] <= to) b = i;
  }
  a = Math.max(1, a); b = Math.min(n - 2, Math.max(b, a + 1));
  if (b <= a) return 0;
  const dir = (i: number) => Math.atan2(p.y[i + 1] - p.y[i - 1], p.x[i + 1] - p.x[i - 1]), turn = Math.abs(dir(b) - dir(a));
  return Math.min(turn, 2 * Math.PI - turn) / Math.max(1e-6, p.s[b] - p.s[a]) * half;
}

/** A street dip's fill this near a passage's mouth is not drawn (GroundSurface.atMouth), metres. */
const MOUTH_FILL_M = 8;

/** How far past the line of a held end the piece still has the point, metres: rounding on the line itself, and per metre
 *  beside the centreline the half of the sharpest bend between two pieces (5 degrees, OSM 82690380), with some to spare. */
export const HELD_LINE_M = 0.02, HELD_TURN = Math.tan(3 * Math.PI / 180);

export class GroundSurface {
  readonly decks: DeckSurface[] = [];
  /** Decks by BUCKET_M square, keyed bucketKey(bx, by) (a number: the template-string key allocated on every lookup). */
  private readonly buckets = new Map<number, DeckSurface[]>();
  /** Height used where the field has no tile (keeps a missing tile flat, not a hole). */
  fallbackZ = 0;
  /** Tunnel cuts (tunnels.ts): ramps into tunnels and slots through embankments, placed once each. */
  readonly cuts: Cut[] = [];
  private readonly cutBuckets = new Map<number, Cut[]>();
  private hasUnderFloor = false;

  /** applyLocalToRdInto's out pair (read at once, never held). */
  private readonly rdScratch = new Float64Array(2);
  /** deckBisect: decks placed from now on read stations by bisector lines (DeckSurface.bisect); default off. */
  bisectStations = false;
  constructor(readonly field: GroundField, readonly localToRd: LocalToRd, readonly datumNAP: number) {}

  /** The relief's measured sample spacing under a scene point, metres (2 m in the measured centre, 4 m on the coarse ring). */
  dataStepAt(x: number, y: number): number {
    const rd = applyLocalToRdInto(this.localToRd, x, y, this.rdScratch);
    return this.field.dataStepRd(rd[0], rd[1]);
  }

  /** How far a street floor under a rail bridge lowers the relief here (underRail.ts), metres; absent: no floors. The tracks keep the relief's own level. */
  floorDrop?: (x: number, y: number) => number;
  /** Beside the step where an embankment raised to its bridge ends (embankment.ts embankmentFront). */
  nearFront?: (x: number, y: number) => boolean;
  /** Beside a deck's declared end (stackDecks.ts deckEndsNear): AHN's hole under the bridge ends there, and the 5 m land grid would smear it over the road. */
  nearEnd?: (x: number, y: number) => number;

  /** The measured relief alone (no decks, no tunnel cuts), scene z. */
  relief = (x: number, y: number): number => {
    const rd = applyLocalToRdInto(this.localToRd, x, y, this.rdScratch);
    const h = this.field.heightRd(rd[0], rd[1]);
    return h === h ? h - this.datumNAP : this.fallbackZ;
  };

  /**
   * Relief (no decks), scene z: the measured relief, except where a tunnel cut says otherwise (tunnels.ts cutRelief:
   * the wall-top level over the cut's strip, the land behind its walls and over its portals lifted to their tops).
   */
  ground = (x: number, y: number): number => {
    const r0 = this.relief(x, y);
    // streetDips: the fills of short dips under streets (streetDips.ts), the higher of the relief and the fill.
    const r = this.fillBuckets.size ? this.filled(x, y, r0) : r0;
    let z = r;
    if (this.cutBuckets.size) {
      const list = this.cutBuckets.get(bucketKey(Math.floor(x / BUCKET_M), Math.floor(y / BUCKET_M)));
      if (list) {
        let cz = NaN;
        for (const c of list) {
          const [x0, y0, x1, y1] = c.bbox;
          if (x < x0 || x > x1 || y < y0 || y > y1) continue;
          const h = locateCut(c, x, y);
          if (!h) continue;
          const v = cutRelief(c, h, r);
          if (v === v) cz = cz === cz ? Math.max(cz, v) : v;
        }
        if (cz === cz) z = cz;
      }
    }
    if (this.hasUnderFloor) {
      const dlist = this.buckets.get(bucketKey(Math.floor(x / BUCKET_M), Math.floor(y / BUCKET_M)));
      if (dlist) {
        for (const deck of dlist) {
          const p = deck.profile;
          if (p.underFloorZ === undefined || !p.under?.length) continue;
          const [x0, y0, x1, y1] = p.bbox;
          if (x < x0 - 5 || x > x1 + 5 || y < y0 - 5 || y > y1 + 5) continue;
          const at = GroundSurface.locate(deck, x, y);
          if (at.d === Infinity) continue;
          // Extend 2.5 m behind each abutment wall so the 5 m land grid stays flat up to the wall face.
          if (!p.under.some(([a, b]) => at.s >= a - 2.5 && at.s <= b + 2.5)) continue;
          const excess = at.lateral - (at.halfWidth + 1.0);
          if (excess >= 3.0) continue;
          const w = excess <= 0 ? 1 : 1 - smoothstep(excess / 3.0);
          const cap = z + w * (p.underFloorZ - z);
          z = Math.min(z, cap);
        }
      }
    }
    return z;
  };

  /** Place a tunnel cut (tunnels.ts) and index it for `ground`, `height` and `cutFloor`. */
  /** Bumped by every addCut / removeCut (`ground` reads the cuts). */
  cutVersion = 0;
  /**
   * Every cut change and where (baseStamp.ts `?basesIdleSkip`): a deterministic re-plan swaps cuts at every ground cell
   * prepared, ~22 a minute riding the centre, and a base far from them is unchanged.
   */
  readonly cutLog = new ChangeLog();
  /** Whether a cut over the box [x0, x1] × [y0, y1] (scene metres) was placed or taken off after `cutLog.version` was `version`. */
  cutsChangedSince(version: number, x0: number, y0: number, x1: number, y1: number): boolean { return this.cutLog.changedSince(version, x0, y0, x1, y1); }
  private logCut(cut: Cut): void { this.cutLog.note(cut.bbox[0], cut.bbox[1], cut.bbox[2], cut.bbox[3]); }
  /** Every deck placed or widened, over the box its buckets cover (bridge-house seats read `decksIn`; baseStamp.ts). */
  readonly deckLog = new ChangeLog();
  addCut(cut: Cut): void {
    this.cutVersion++;
    this.logCut(cut);
    this.cuts.push(cut);
    const [x0, y0, x1, y1] = cut.bbox;
    for (let bx = Math.floor(x0 / BUCKET_M); bx <= Math.floor(x1 / BUCKET_M); bx++)
      for (let by = Math.floor(y0 / BUCKET_M); by <= Math.floor(y1 / BUCKET_M); by++) {
        const k = bucketKey(bx, by);
        (this.cutBuckets.get(k) ?? this.cutBuckets.set(k, []).get(k)!).push(cut);
      }
  }

  /** streetDips.ts fills (GROUND_TRIALS `streetDips`), by BUCKET_M square; empty unless the trial is on. */
  readonly fills: Fill[] = [];
  private readonly fillBuckets = new Map<number, Fill[]>();
  private readonly fillIds = new Set<string>();
  /** Place a street dip's fill (once per id) and index it for `ground`; logged as a cut is (the bases re-read the ground). */
  addFill(f: Fill): void {
    if (this.fillIds.has(f.id)) return;
    this.fillIds.add(f.id);
    this.cutVersion++;
    this.cutLog.note(f.bbox[0], f.bbox[1], f.bbox[2], f.bbox[3]);
    this.fills.push(f);
    const [x0, y0, x1, y1] = f.bbox;
    for (let bx = Math.floor(x0 / BUCKET_M); bx <= Math.floor(x1 / BUCKET_M); bx++)
      for (let by = Math.floor(y0 / BUCKET_M); by <= Math.floor(y1 / BUCKET_M); by++) {
        const k = bucketKey(bx, by);
        (this.fillBuckets.get(k) ?? this.fillBuckets.set(k, []).get(k)!).push(f);
      }
  }
  /**
   * Does a fill lie at the mouth of a passage with a foot side (tunnels.ts Cut.foot)? The street's dip there is the way down
   * into it, not a culvert: filled, it stood as a ridge 0.24 m high across the city end of the Cuyperspassage.
   */
  private atMouth(f: Fill): boolean {
    if (this.mouths.version !== this.cutVersion) this.mouths = { version: this.cutVersion, at: this.cuts.filter(c => c.foot).flatMap(c => [0, c.x.length - 1].map((i): Vec2 => [c.x[i], c.y[i]])), of: new WeakMap() };
    if (!this.mouths.at.length) return false;
    const was = this.mouths.of.get(f);
    if (was !== undefined) return was;
    const is = f.pts.some(p => this.mouths.at.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < MOUTH_FILL_M));
    this.mouths.of.set(f, is);
    return is;
  }
  private mouths: { version: number; at: Vec2[]; of: WeakMap<Fill, boolean> } = { version: -1, at: [], of: new WeakMap() };

  private filled(x: number, y: number, r: number): number {
    const list = this.fillBuckets.get(bucketKey(Math.floor(x / BUCKET_M), Math.floor(y / BUCKET_M)));
    if (!list) return r;
    let z = r;
    for (const f of list) { const v = fillAt(f, x, y, r); if (v === v && v > z && !this.atMouth(f)) z = v; }
    return z;
  }

  /** Take a placed cut off the surface again (groundStore's deterministic cut plans: a lower-keyed plan's cut replaces it). */
  removeCut(cut: Cut): void {
    this.cutVersion++;
    this.logCut(cut);
    const i = this.cuts.indexOf(cut);
    if (i < 0) return;
    this.cuts.splice(i, 1);
    const [x0, y0, x1, y1] = cut.bbox;
    for (let bx = Math.floor(x0 / BUCKET_M); bx <= Math.floor(x1 / BUCKET_M); bx++)
      for (let by = Math.floor(y0 / BUCKET_M); by <= Math.floor(y1 / BUCKET_M); by++) {
        const k = bucketKey(bx, by), list = this.cutBuckets.get(k);
        if (!list) continue;
        const j = list.indexOf(cut);
        if (j >= 0) list.splice(j, 1);
        if (!list.length) this.cutBuckets.delete(k);
      }
  }

  /**
   * The riding floor of a tunnel cut whose strip holds (x, y) where it is open to the sky, or NaN (the lowest where
   * strips overlap). `covered`: under a cut's cover too (tunnels.ts Cut.cover; the land and its drape lie on the top
   * there, so by default it is not the cut's).
   */
  cutFloor = (x: number, y: number, covered = false): number => {
    if (!this.cutBuckets.size) return NaN;
    const list = this.cutBuckets.get(bucketKey(Math.floor(x / BUCKET_M), Math.floor(y / BUCKET_M)));
    if (!list) return NaN;
    let z = NaN;
    for (const c of list) {
      const [x0, y0, x1, y1] = c.bbox;
      if (x < x0 || x > x1 || y < y0 || y > y1) continue;
      const h = locateCut(c, x, y);
      if (h && (covered ? insideCut(c, h) : openInCut(c, h))) z = z === z ? Math.min(z, h.floor) : h.floor;
    }
    return z;
  };

  /**
   * The floor of a covered passage (tunnels.ts Cut.cover) under its roof at (x, y), or NaN off every roof (its open
   * ends and every other cut too). The passage's own surfaces drape on it (lane covered-passages-20261218: the cycle
   * path through the Gooiseweg's embankment was painted across the roof's top). `reach`: metres past the strip's walls
   * and the roof's ends that still count (a drape's vertices on the strip's edge).
   */
  coverFloor = (x: number, y: number, reach = 0): number => {
    if (!this.cutBuckets.size) return NaN;
    const list = this.cutBuckets.get(bucketKey(Math.floor(x / BUCKET_M), Math.floor(y / BUCKET_M)));
    if (!list) return NaN;
    let z = NaN;
    for (const c of list) {
      if (!c.cover) continue;
      const [x0, y0, x1, y1] = c.bbox;
      if (x < x0 || x > x1 || y < y0 || y > y1) continue;
      const h = locateCut(c, x, y);
      if (h && h.lateral <= h.left + reach && h.lateral >= -h.right - reach && coveredAt(c, h, reach)) z = z === z ? Math.min(z, h.floor) : h.floor;
    }
    return z;
  };

  /**
   * The riding floor for a rider heading along unit `dir`: cutFloor, and under a cover (Cut.cover) the passage's floor
   * only for a rider heading along it (within 60° of its axis, as a deck's `under` span): one crossing over it stays on
   * the street on the embankment. `coveredOnly`: only the floor of a covered passage's cut, its open ends too, heading
   * along it (under a deck: the street over the passage drawn as a way deck reaches past the roof).
   */
  passageFloor = (x: number, y: number, dir: Vec2, coveredOnly = false): number => {
    if (!this.cutBuckets.size) return NaN;
    const list = this.cutBuckets.get(bucketKey(Math.floor(x / BUCKET_M), Math.floor(y / BUCKET_M)));
    if (!list) return NaN;
    let z = NaN;
    for (const c of list) {
      const [x0, y0, x1, y1] = c.bbox;
      if (x < x0 || x > x1 || y < y0 || y > y1) continue;
      const h = locateCut(c, x, y);
      if (!h || !insideCut(c, h)) continue;
      if (coveredAt(c, h) || (coveredOnly && c.cover)) { const t = cutDirAt(c, h); if (Math.abs(t[0] * dir[0] + t[1] * dir[1]) < 0.5) continue; } else if (coveredOnly) continue;
      z = z === z ? Math.min(z, h.floor) : h.floor;
    }
    return z;
  };

  /** Stations → (x, y, hump above the deck-end chord) at station s. */
  private static at(p: DeckProfile, s: number): { x: number; y: number; h: number } {
    const n = p.s.length;
    let i = 0;
    while (i < n - 2 && p.s[i + 1] < s) i++;
    const t = Math.max(0, Math.min(1, (s - p.s[i]) / ((p.s[i + 1] - p.s[i]) || 1)));
    return { x: p.x[i] + (p.x[i + 1] - p.x[i]) * t, y: p.y[i] + (p.y[i + 1] - p.y[i]) * t, h: p.h[i] + (p.h[i + 1] - p.h[i]) * t };
  }

  /** Deck-top z at station s on the centreline, before the ease: approach chord on the relief + measured height. */
  static deckZ(p: DeckProfile, ends: [number, number], s: number): number {
    const n = p.s.length, u = (s - p.s[0]) / ((p.s[n - 1] - p.s[0]) || 1);
    return ends[0] + (ends[1] - ends[0]) * u + GroundSurface.at(p, s).h;
  }

  /**
   * Place a measured profile's deck on the relief and index it for `height`. `ground`: what its ends and approaches
   * stand on (default the relief with the cuts placed so far; groundStore's deterministic mode passes the bare relief,
   * so a deck does not depend on which cuts were planned before it).
   */
  addDeck(measured: DeckProfile, ground: (x: number, y: number) => number = this.ground, ramps = false): DeckSurface {
    // Measured levels (heldEnds, stackDecks.ts) stand as they are: h is over the chord between two grounds that may lie metres apart.
    const profile: DeckProfile = { ...measured, h: measured.heldEnds ? measured.h : clampDeckGrade(measured.s, measured.h, measured.deck, DECK_MAX_GRADE) };
    const n = profile.x.length;
    // A void end meeting another piece's (DeckProfile.voidJoinZ): the deck runs to the end station.
    const joinV: 0 | 1 | null = profile.voidEnds && profile.voidEnds[0] !== profile.voidEnds[1] && profile.voidJoinZ !== undefined ? (profile.voidEnds[0] ? 0 : 1) : null;
    if (joinV !== null) profile.deck = joinV === 0 ? [profile.s[0], profile.deck[1]] : [profile.deck[0], profile.s[n - 1]];
    const span: [number, number] = [Math.max(profile.s[0], profile.deck[0]), Math.min(profile.s[n - 1], profile.deck[1])];
    const ends: [number, number] = [ground(profile.x[0], profile.y[0]), ground(profile.x[n - 1], profile.y[n - 1])];
    // An end in the DTM's void under the structure (DeckProfile.voidEnds) with tracks near it (voidHold): the deck stands
    // at least at the other end's level up to the hold station, then may drop at VOID_DROP_GRADE toward the void end,
    // which stays on its ground; the lift goes into the profile's measured heights, so every reader of deckZ sees it.
    if (ramps) this.rampEnds(profile, ends, span, ground);
    const v = profile.voidEnds, hold = v && v[0] !== v[1] ? profile.voidHold : undefined;
    if (joinV !== null) ends[joinV] = Math.max(ends[joinV], profile.voidJoinZ!);
    if (v && hold !== undefined) {
      const top = v[0] ? ends[1] : ends[0], h = Float64Array.from(profile.h);
      for (let i = 0; i < n; i++) {
        const s = profile.s[i], past = v[0] ? hold - s : s - hold, want = top - VOID_DROP_GRADE * Math.max(0, past);
        h[i] += Math.max(0, want - GroundSurface.deckZ(profile, ends, s));
      }
      profile.h = h;
    }
    const z = new Float64Array(n);
    const easeAt = (s: number) => {
      const p = GroundSurface.at(profile, s), jump = Math.abs(GroundSurface.deckZ(profile, ends, s) - ground(p.x, p.y));
      if (profile.family === 'masonry-arch') return DECK_EASE_M;
      return Math.min(Math.max(DECK_EASE_M, 1.5 * jump / DECK_EASE_MAX_GRADE), DECK_EASE_MAX_M, Math.max(DECK_EASE_M, (span[1] - span[0]) / 2));
    };
    // The void end's ease stays off the held stretch over the tracks.
    const ease: [number, number] = [easeAt(span[0]), easeAt(span[1])];
    if (v && hold !== undefined) { const k = v[0] ? 0 : 1; ease[k] = Math.max(DECK_EASE_M, Math.min(ease[k], Math.abs(hold - span[k]))); }
    // No ease down to the ground at a joined end: the other piece carries on at the same level.
    // Same for a registered deck whose end lies inside a ring over a lowered street (h > 0.5 at the line end):
    // easing it down to ground drops the deck into the street below (Europaboulevard OSM495530119).
    const holdStart = joinV === 0 || !!profile.heldEnds?.[0] || (!!profile.registered && span[0] <= 1e-6 && profile.h[0] > 0.5);
    const holdEnd = joinV === 1 || !!profile.heldEnds?.[1] || (!!profile.registered && span[1] >= profile.s[n - 1] - 1e-6 && profile.h[n - 1] > 0.5);
    if (holdStart) ease[0] = 1e-6;
    if (holdEnd) ease[1] = 1e-6;
    // Nor where an embankment is raised to the bridge (embankment.ts): the ground under the last metres of the deck is the street below.
    if (this.nearFront && profile.family === 'dry-way-deck' && !profile.registered) for (const i of [0, 1] as const) { const p = GroundSurface.at(profile, span[i]); if (this.nearFront(p.x, p.y)) ease[i] = 1e-6; }
    // A declared end: whole up to its line, and only past it, where the ground is sound, down onto that.
    for (const i of [0, 1] as const) if (profile.landing?.[i]) ease[i] = LANDING_TAIL_M;
    for (let i = 0; i < n; i++) {
      const s = profile.s[i];
      if ((holdStart && i === 0) || (holdEnd && i === n - 1)) { z[i] = GroundSurface.deckZ(profile, ends, s); continue; }
      if (s <= span[0] || s >= span[1]) { z[i] = ground(profile.x[i], profile.y[i]); continue; }
      const w = GroundSurface.easeWeight(s, span, ease);
      const g = ground(profile.x[i], profile.y[i]);
      z[i] = g + w * (GroundSurface.deckZ(profile, ends, s) - g);
    }
    // Where two measured pieces meet, the end is on the deck itself, line included (onHeldEnd): no ease at all.
    for (const i of [0, 1] as const) if (profile.heldEnds?.[i] && profile.joinedEnds?.[i]) ease[i] = 0;
    const deck: DeckSurface = { profile, z, ends, span, ease, ...(this.bisectStations ? { bisect: true as const } : {}) };
    if (profile.ramped) deck.foot = GroundSurface.rampFoot(deck, ground);
    this.decks.push(deck);
    if (profile.underFloorZ !== undefined) this.hasUnderFloor = true;
    const [x0, y0, x1, y1] = profile.bbox, pad = deckPad(profile);
    this.deckLog.note(x0 - pad, y0 - pad, x1 + pad, y1 + pad);
    for (let bx = Math.floor((x0 - pad) / BUCKET_M); bx <= Math.floor((x1 + pad) / BUCKET_M); bx++)
      for (let by = Math.floor((y0 - pad) / BUCKET_M); by <= Math.floor((y1 + pad) / BUCKET_M); by++) {
        const k = bucketKey(bx, by);
        (this.buckets.get(k) ?? this.buckets.set(k, []).get(k)!).push(deck);
      }
    return deck;
  }

  /** Carry a measured deck's lift out over its ramps (RAMP_GRADE): longer span, the bridge itself kept as `core`. */
  private rampEnds(profile: DeckProfile, ends: [number, number], span: [number, number], ground: (x: number, y: number) => number): void {
    const core: [number, number] = [span[0], span[1]], banks: [number, number][] = [], h = Float64Array.from(profile.h), n = h.length;
    for (const e of [0, 1] as const) {
      const p = GroundSurface.at(profile, core[e]), top = GroundSurface.deckZ(profile, ends, core[e]);
      if (top - ground(p.x, p.y) < RAMP_MIN_JUMP_M) continue;
      // In a bend a wide bridge's stations crowd together on the inside: there the climb would be a wall, so that end keeps its ease.
      if (rampCrowding(profile, core[e], core) > RAMP_MAX_CROWDING) continue;
      const step = e ? 1 : -1;
      const from = profile.s.findIndex(s => (e ? s > core[1] : s >= core[0]));
      let i = e ? from : from - 1, out = core[e];
      if (from < 0 || i < 0) continue;
      for (; i >= 0 && i < n; i += step) {
        const z = GroundSurface.deckZ(profile, ends, profile.s[i]), want = Math.min(z, top - RAMP_GRADE * Math.abs(profile.s[i] - core[e]));
        out = profile.s[i];
        h[i] += want - z;
        if (want - ground(profile.x[i], profile.y[i]) < RAMP_MEET_M) break;
      }
      // On along the ground for the length of the deck's end ease: with the ease on the ramp itself its first metres
      // climbed 1 in 5, a jagged sill across the street (Keizersgracht at the Hartenstraat, 52.37236, 4.88514).
      const met = out;
      for (i += step; i >= 0 && i < n && Math.abs(profile.s[i] - met) <= DECK_EASE_M + 1e-6; i += step) {
        h[i] += ground(profile.x[i], profile.y[i]) - GroundSurface.deckZ(profile, ends, profile.s[i]);
        out = profile.s[i];
      }
      if (out === core[e]) continue;
      span[e] = out;
      banks.push(e ? [core[1], out] : [out, core[0]]);
    }
    if (!banks.length) return;
    profile.h = h;
    profile.core = core;
    profile.deck = [span[0], span[1]];
    profile.banks = banks;
    profile.ramped = true;
  }

  /** DeckSurface.foot of a ramped deck. */
  private static rampFoot(deck: DeckSurface, ground: (x: number, y: number) => number): NonNullable<DeckSurface['foot']> {
    const p = deck.profile, n = p.s.length, own = new Float64Array(n), at: ([number, number, number, number, number] | null)[] = [null, null];
    for (const [a, b] of p.banks!) {
      const e = a <= deck.span[0] ? 0 : 1, foot = GroundSurface.at(p, e ? b : a), up = GroundSurface.at(p, e ? a : b), l = Math.hypot(up.x - foot.x, up.y - foot.y);
      if (!(l > 1e-6)) continue;
      at[e] = [foot.x, foot.y, -(up.y - foot.y) / l, (up.x - foot.x) / l, ground(foot.x, foot.y)];
      const rise = Math.min(RAMP_FOOT_RISE_M, Math.max(RAMP_MEET_M, GroundSurface.deckZ(p, deck.ends, e ? a : b) - ground(up.x, up.y)));
      for (let i = 0; i < n; i++) if (p.s[i] >= a && p.s[i] <= b) own[i] = 1 - smoothstep((deck.z[i] - ground(p.x[i], p.y[i])) / rise);
    }
    return { own, at };
  }

  /** The deck's riding top at a located point (x, y) whose own ground is `g`, before the blend beside it. */
  topAt(deck: DeckSurface, at: { z: number; s: number; own: number; lean?: number }, x: number, y: number, g: number): number {
    const e = GroundSurface.easeWeight(at.s, deck.span, deck.ease);
    // The ease toward each deck end uses this point's own relief, so the deck corners meet sloping ground as exactly
    // as the centreline does; the first metres of a ramp lean with the street they start on (DeckSurface.foot).
    let top = e >= 1 ? at.z : GroundSurface.deckZ(deck.profile, deck.ends, at.s) + (at.lean ?? 0);
    const f = at.own > 0 ? deck.foot!.at[at.s < (deck.span[0] + deck.span[1]) / 2 ? 0 : 1] : null;
    if (f) {
      const v = (x - f[0]) * f[2] + (y - f[1]) * f[3];
      top += at.own * Math.max(-RAMP_LEAN_MAX_M, Math.min(RAMP_LEAN_MAX_M, this.ground(f[0] + f[2] * v, f[1] + f[3] * v) - f[4]));
    }
    return e >= 1 ? top : g + e * (top - g);
  }

  /**
   * Give a placed deck its riding edges (DeckProfile.edges, bridgeGaps) and index it over its grown box. Called once,
   * before any cell built from this surface reads the deck (groundStore.ts prepareCell awaits it).
   */
  widenDeck(deck: DeckSurface, edges: { left: Float64Array; right: Float64Array }, bbox: [number, number, number, number], ride?: { edges: { left: Float64Array; right: Float64Array }; bbox: [number, number, number, number] }): void {
    deck.profile.edges = edges;
    deck.profile.bbox = bbox;
    if (ride) deck.profile.rideEdges = ride.edges;
    // The buckets cover the lift's reach: the tapered edges' box when there is one.
    const [x0, y0, x1, y1] = ride ? [Math.min(bbox[0], ride.bbox[0]), Math.min(bbox[1], ride.bbox[1]), Math.max(bbox[2], ride.bbox[2]), Math.max(bbox[3], ride.bbox[3])] : bbox, pad = deckPad(deck.profile);
    this.deckLog.note(x0 - pad, y0 - pad, x1 + pad, y1 + pad);
    for (let bx = Math.floor((x0 - pad) / BUCKET_M); bx <= Math.floor((x1 + pad) / BUCKET_M); bx++)
      for (let by = Math.floor((y0 - pad) / BUCKET_M); by <= Math.floor((y1 + pad) / BUCKET_M); by++) {
        const k = bucketKey(bx, by), list = this.buckets.get(k) ?? this.buckets.set(k, []).get(k)!;
        if (!list.includes(deck)) list.push(deck);
      }
  }

  /** 0 at either deck end → 1 once past that end's ease; an end without one (a held end) is 1 to its line. */
  static easeWeight(s: number, span: readonly [number, number], ease: readonly [number, number]): number {
    return Math.min(ease[0] ? smoothstep((s - span[0]) / ease[0]) : 1, ease[1] ? smoothstep((span[1] - s) / ease[1]) : 1);
  }

  /**
   * The deck span's footprint as a closed ring (left edge out, right edge back), scene coords. `range` (stations) widens
   * it along the axis, e.g. to the drawn reach onto the banks (decks.ts deckReach).
   */
  static footprint(deck: DeckSurface, range?: readonly [number, number]): Vec2[] {
    const p = deck.profile, left: Vec2[] = [], right: Vec2[] = [];
    const s0 = Math.min(deck.span[0], range?.[0] ?? Infinity), s1 = Math.max(deck.span[1], range?.[1] ?? -Infinity);
    for (let i = 0; i < p.s.length; i++) {
      if (p.s[i] < s0 - 0.5 || p.s[i] > s1 + 0.5) continue;
      const a = Math.max(0, i - 1), b = Math.min(p.s.length - 1, i + 1), dx = p.x[b] - p.x[a], dy = p.y[b] - p.y[a], l = Math.hypot(dx, dy) || 1;
      const nx = -dy / l, ny = dx / l, hw = p.halfWidth[i];
      // DeckProfile.edges (bridgeGaps): the riding width on each side, as the surface reads it.
      const hl = p.edges ? Math.max(hw, p.edges.left[i]) : hw, hr = p.edges ? Math.max(hw, p.edges.right[i]) : hw;
      left.push([p.x[i] + nx * hl, p.y[i] + ny * hl]); right.push([p.x[i] - nx * hr, p.y[i] - ny * hr]);
    }
    return [...left, ...right.reverse()];
  }

  /**
   * Is a point whose station is a joined end's (DeckProfile.joinedEnds) still on the piece? Up to the line across the end, the
   * line included, and beside the centreline a little past it: at a bend the two pieces leave a wedge between their lines on
   * its outside. An end that meets no other piece gives its line to the ground: street polygons have corners on it. Without this a point on the line of a joint lay on neither piece and fell to the ground.
   */
  private static onHeldEnd(p: DeckProfile, end: 0 | 1, x: number, y: number): boolean {
    const n = p.x.length, i = end ? n - 1 : 0, j = end ? n - 2 : 1, dx = p.x[i] - p.x[j], dy = p.y[i] - p.y[j], l = Math.hypot(dx, dy) || 1;
    const past = ((x - p.x[i]) * dx + (y - p.y[i]) * dy) / l, left = (end ? 1 : -1) * ((y - p.y[i]) * dx - (x - p.x[i]) * dy) / l;
    return past <= HELD_LINE_M + Math.abs(left) * HELD_TURN + Math.max(0, left * (p.joinTurns?.[end] ?? 0));
  }

  /** Where (x, y) sits relative to a deck: station index/fraction, lateral distance, deck z there. */
  static locate(deck: DeckSurface, x: number, y: number): { d: number; z: number; halfWidth: number; s: number; lateral: number; own: number; lean: number } {
    const p = deck.profile, n = p.x.length;
    let best = Infinity, bi = 0, bt = 0, known = -1;
    for (let k = 0; k < FOUND; k++) if (foundX[k] === x && foundY[k] === y && foundIn[k] === p.x) { known = k; break; }
    if (known >= 0) { best = foundD2[known]; bi = foundI[known]; bt = foundT[known]; } else if (n < LOCATE_INDEX_MIN_STATIONS) {
      for (let i = 0; i + 1 < n; i++) {
        const ax = p.x[i], ay = p.y[i], dx = p.x[i + 1] - ax, dy = p.y[i + 1] - ay, len2 = dx * dx + dy * dy || 1e-9;
        const tu = ((x - ax) * dx + (y - ay) * dy) / len2, t = tu < 0 ? 0 : tu > 1 ? 1 : tu;
        const ex = ax + dx * t - x, ey = ay + dy * t - y, d2 = ex * ex + ey * ey;
        if (d2 < best) { best = d2; bi = i; bt = t; }
      }
    } else {
      // The nearest box's block gives an upper bound; every block whose box lies within it (plus rounding slack) is
      // scanned in index order exactly as the full loop would, the others hold no segment at the minimum.
      const { boxes, groups } = locateIndex(p), nb = boxes.length >> 2, ng = groups.length >> 2;
      let firstGroup = 0, firstD2 = Infinity, first = 0, bound = Infinity;
      for (let g = 0; g < ng; g++) { const d2 = boxDist2(groups, g, x, y); if (d2 < firstD2) { firstD2 = d2; firstGroup = g; } }
      firstD2 = Infinity;
      first = firstGroup * LOCATE_GROUP;
      for (let b = first, end = Math.min(first + LOCATE_GROUP, nb); b < end; b++) { const d2 = boxDist2(boxes, b, x, y); if (d2 < firstD2) { firstD2 = d2; first = b; } }
      for (let i = first * LOCATE_BLOCK, end = Math.min((first + 1) * LOCATE_BLOCK, n - 1); i < end; i++) {
        const ax = p.x[i], ay = p.y[i], dx = p.x[i + 1] - ax, dy = p.y[i + 1] - ay, len2 = dx * dx + dy * dy || 1e-9;
        const tu = ((x - ax) * dx + (y - ay) * dy) / len2, t = tu < 0 ? 0 : tu > 1 ? 1 : tu;
        const ex = ax + dx * t - x, ey = ay + dy * t - y, d2 = ex * ex + ey * ey;
        if (d2 < bound) bound = d2;
      }
      bound += bound * 1e-9 + 1e-9;
      for (let g = 0; g < ng; g++) {
        if (boxDist2(groups, g, x, y) > bound) continue;
        for (let b = g * LOCATE_GROUP, bEnd = Math.min(b + LOCATE_GROUP, nb); b < bEnd; b++) {
          if (boxDist2(boxes, b, x, y) > bound) continue;
          for (let i = b * LOCATE_BLOCK, end = Math.min((b + 1) * LOCATE_BLOCK, n - 1); i < end; i++) {
            const ax = p.x[i], ay = p.y[i], dx = p.x[i + 1] - ax, dy = p.y[i + 1] - ay, len2 = dx * dx + dy * dy || 1e-9;
            const tu = ((x - ax) * dx + (y - ay) * dy) / len2, t = tu < 0 ? 0 : tu > 1 ? 1 : tu;
            const ex = ax + dx * t - x, ey = ay + dy * t - y, d2 = ex * ex + ey * ey;
            if (d2 < best) { best = d2; bi = i; bt = t; }
          }
        }
      }
    }
    if (known < 0) { const k = foundNext; foundNext = (k + 1) % FOUND; foundX[k] = x; foundY[k] = y; foundIn[k] = p.x; foundD2[k] = best; foundI[k] = bi; foundT[k] = bt; }
    if (deck.bisect) [bi, bt] = bisectAt(p, x, y, bi, bt);
    const lerp = (arr: Float64Array) => arr[bi] + (arr[Math.min(n - 1, bi + 1)] - arr[bi]) * bt;
    const s = lerp(p.s);
    // DeckProfile.edges (bridgeGaps): the half-width on the point's side of the road line.
    let halfWidth = lerp(p.halfWidth);
    // rideEdges (edgeTaper): the same edges with abrupt narrowings tapered, for the lift alone.
    const edges = p.rideEdges ?? p.edges;
    if (edges) {
      const j = Math.min(n - 1, bi + 1), left = (p.x[j] - p.x[bi]) * (y - p.y[bi]) - (p.y[j] - p.y[bi]) * (x - p.x[bi]) >= 0;
      halfWidth = Math.max(halfWidth, lerp(left ? edges.left : edges.right));
    }
    // Only the deck span lifts the surface; the approaches are relief.
    const off = (s <= deck.span[0] && !(p.heldEnds?.[0] && p.joinedEnds?.[0] && GroundSurface.onHeldEnd(p, 0, x, y))) || (s >= deck.span[1] && !(p.heldEnds?.[1] && p.joinedEnds?.[1] && GroundSurface.onHeldEnd(p, 1, x, y)));
    let lean = 0;
    if (p.leans) {
      const j = Math.min(n - 1, bi + 1), side = (p.x[j] - p.x[bi]) * (y - p.y[bi]) - (p.y[j] - p.y[bi]) * (x - p.x[bi]) >= 0 ? p.leans.left : p.leans.right, z = lerp(side.z);
      if (z) lean = z * Math.min(1, Math.sqrt(best) / Math.max(0.5, lerp(side.d)));
    }
    return { d: off ? Infinity : Math.sqrt(best), z: lerp(deck.z) + lean, halfWidth, s, lateral: Math.sqrt(best), own: deck.foot ? lerp(deck.foot.own) : 0, lean };
  }

  /** Is any measured deck's padded box bucketed over this box (deckSideFine's gate, roadSurfaces.ts)? Reads the same buckets as deckWeight. */
  decksIn(x0: number, y0: number, x1: number, y1: number): boolean {
    if (!this.buckets.size) return false;
    for (let bx = Math.floor(x0 / BUCKET_M); bx <= Math.floor(x1 / BUCKET_M); bx++)
      for (let by = Math.floor(y0 / BUCKET_M); by <= Math.floor(y1 / BUCKET_M); by++) if (this.buckets.has(bucketKey(bx, by))) return true;
    return false;
  }

  /** Riding-surface z: relief, lifted onto any measured deck within its width (blended over DECK_BLEND_M); a tunnel cut's floor in its strip. */
  height = (x: number, y: number): number => this.lifted(x, y, false);

  /**
   * Riding-surface z for a rider moving along unit vector `dir`: over a deck's `under` span (an overpass above a park
   * or street), a rider heading across the deck passes underneath at ground level while a rider heading along the deck
   * stays on the bridge.
   */
  heightForHeading = (x: number, y: number, dir: Vec2): number => this.lifted(x, y, false, dir);

  /**
   * The riding surface for a street passing under a way deck (lane F1b 2026-11-14, Lelylaan 07ec0473): as `height`,
   * except that a deck lifts nothing at a point whose station lies in one of its `under` ranges (wayDecks.ts HOLE_M: the
   * hole past the water where a street or cycle path runs beneath the deck). The survey's ground polygons there drape on
   * the relief instead of climbing to the deck's level at its edge in torn sheets.
   */
  streetHeight = (x: number, y: number): number => this.lifted(x, y, true);

  /** Is the deck's station `s` inside one of its hole ranges (DeckProfile.under)? */
  static inUnder(deck: DeckSurface, s: number): boolean {
    const u = deck.profile.under;
    return !!u && u.some(([a, b]) => s >= a && s <= b);
  }

  /**
   * inUnder, less the deck's own road carried on from its end (DeckProfile.underCarry, bridgeGaps.ts holeCarry, lane
   * f1b-jagged 2026-11-14): (x, y) at station `s` in the nearest lateral column's carried stretch is not under.
   */
  static inUnderStreets(deck: DeckSurface, s: number, x: number, y: number): boolean {
    if (!GroundSurface.inUnder(deck, s)) return false;
    const c = deck.profile.underCarry;
    if (!c) return true;
    const p = deck.profile, n = p.s.length;
    let lo = 0, hi = n - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (p.s[mid] < s) lo = mid + 1; else hi = mid; }
    const a = Math.max(0, lo - 1), b = Math.min(n - 1, lo + 1), dx = p.x[b] - p.x[a], dy = p.y[b] - p.y[a], l = Math.hypot(dx, dy) || 1;
    // Signed lateral (left positive, as holeCarry's columns).
    const t = (dx * (y - p.y[lo]) - dy * (x - p.x[lo])) / l, m = (c.cols.length - 1) >> 1;
    const lane = t / HOLE_CARRY_COL_M + m, k = Math.max(0, Math.min(c.cols.length - 1, Math.round(lane)));
    // On a slanted end a lane stepped a metre at a time: one side of it stood over the footway below (52.379472, 4.844330), the other fell short.
    const at = (v: Float64Array, edge?: Uint8Array, part?: Float64Array) => {
      const w = part?.[k] ?? 0; if (w && Math.abs(lane - (k + Math.sign(w))) <= Math.abs(w)) return v[k + Math.sign(w)];
      const a = Math.floor(lane), b = a + 1;
      return edge && a >= 0 && b < v.length && edge[a] && edge[b] && Math.abs(v[b] - v[a]) < CARRY_SLANT_M ? v[a] + (v[b] - v[a]) * (lane - a) : v[k];
    };
    return !(s <= at(c.lo, c.edgeLo, c.partLo) + HOLE_CARRY_PAD_M || s >= at(c.hi, c.edgeHi, c.partHi) - HOLE_CARRY_PAD_M);
  }

  /** Riding-surface z less the decks over the rider's head (riderLevel.ts); `along`: the covered passage he rides in. */
  heightOnLevel = (x: number, y: number, over: ReadonlySet<DeckSurface>, along: Vec2 | null): number => this.lifted(x, y, false, along ?? undefined, over);

  /** The decks lifting the surface at a point: each with its riding top there before the side blend, and whether `dir` heads across it over a street (the old heading rule). */
  decksOver(x: number, y: number, dir: Vec2): { deck: DeckSurface; top: number; crossed: boolean }[] {
    const out: { deck: DeckSurface; top: number; crossed: boolean }[] = [], list = this.buckets.get(bucketKey(Math.floor(x / BUCKET_M), Math.floor(y / BUCKET_M)));
    if (!list) return out;
    for (const deck of list) {
      const p = deck.profile, [x0, y0, x1, y1] = p.bbox, pad = deckPad(p);
      if (x < x0 - pad || x > x1 + pad || y < y0 - pad || y > y1 + pad) continue;
      const at = GroundSurface.locate(deck, x, y);
      if (at.d === Infinity) continue;
      const g = this.ground(x, y), top = this.topAt(deck, at, x, y, g);
      if (1 - smoothstep((at.d - at.halfWidth) / (p.banks ? blendAt(p, at.s, top - g) : DECK_BLEND_M)) <= 0) continue;
      out.push({ deck, top, crossed: GroundSurface.inUnderStreets(deck, at.s, x, y) && Math.abs(this.alongDeck(p, at.s, dir)) < 0.5 });
    }
    return out;
  }
  /** Does the deck stand over a street at the point (a hole range, less its own carried road)? */
  streetUnder(deck: DeckSurface, x: number, y: number): boolean { return GroundSurface.inUnderStreets(deck, GroundSurface.locate(deck, x, y).s, x, y); }
  /** The cosine between `dir` and the deck's axis at station `s`. */
  private alongDeck(p: DeckProfile, s: number, dir: Vec2): number {
    const n = p.s.length;
    let lo = 0, hi = n - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (p.s[mid] < s) lo = mid + 1; else hi = mid; }
    const a = Math.max(0, lo - 1), b = Math.min(n - 1, lo + 1), dx = p.x[b] - p.x[a], dy = p.y[b] - p.y[a], l = Math.hypot(dx, dy) || 1;
    return dir[0] * (dx / l) + dir[1] * (dy / l);
  }

  /**
   * The ground right beside a deck for the street that passes under it: on the tunnel's floor where one's mouth lies there, not on its rim
   * (the cycle tunnel at 52.311025, 5.045589). `over`: the decks over a rider's head; under those the floor counts wherever it lies.
   */
  groundBeside(x: number, y: number, g = this.ground(x, y), over?: ReadonlySet<DeckSurface>): number {
    const floor = this.cutFloor(x, y); if (!(floor < g)) return g;
    for (const d of this.buckets.get(bucketKey(Math.floor(x / BUCKET_M), Math.floor(y / BUCKET_M))) ?? []) {
      const at = GroundSurface.locate(d, x, y);
      if (at.d - at.halfWidth >= DECK_BLEND_M) continue;
      if (over ? !over.has(d) : at.d < at.halfWidth || !GroundSurface.inUnderStreets(d, at.s, x, y)) return g;
    }
    return floor;
  }

  private lifted(x: number, y: number, skipUnder: boolean, heading?: Vec2, over?: ReadonlySet<DeckSurface>): number {
    let g = this.ground(x, y);
    const list = this.buckets.get(bucketKey(Math.floor(x / BUCKET_M), Math.floor(y / BUCKET_M)));
    // In a tunnel cut's strip the floor, unless a deck crosses over it (a street bridged over a ramp keeps its deck).
    if (this.cutBuckets.size && !(list && this.deckWeight(x, y) > 0)) { const floor = heading ? this.passageFloor(x, y, heading) : this.cutFloor(x, y); if (floor === floor) return floor; }
    // Under a deck (the street over a covered passage drawn as a way deck: Cornelis Lelylaan, IJdoornlaan) a rider
    // heading along a covered passage still rides its floor (lane covered-passages 2026-12-18); across, the deck.
    else if (this.cutBuckets.size && heading) { const floor = this.passageFloor(x, y, heading, true); if (floor === floor) return floor; }
    else if (skipUnder || over) g = this.groundBeside(x, y, g, over);
    if (!list) return g;
    let z = g;
    for (const deck of list) {
      const [x0, y0, x1, y1] = deck.profile.bbox;
      const p = deck.profile, pad = deckPad(p);
      if (x < x0 - pad || x > x1 + pad || y < y0 - pad || y > y1 + pad) continue;
      const at = GroundSurface.locate(deck, x, y);
      if (at.d === Infinity) continue;
      if (over?.has(deck) || at.d - at.halfWidth >= BANK_SIDE_MAX_M) continue;
      if (skipUnder && GroundSurface.inUnderStreets(deck, at.s, x, y)) continue;
      if (!skipUnder && !over && heading && GroundSurface.inUnderStreets(deck, at.s, x, y)) {
        const n = p.s.length;
        let lo = 0, hi = n - 1;
        while (lo < hi) { const mid = (lo + hi) >> 1; if (p.s[mid] < at.s) lo = mid + 1; else hi = mid; }
        const a = Math.max(0, lo - 1), b = Math.min(n - 1, lo + 1);
        const dx = p.x[b] - p.x[a], dy = p.y[b] - p.y[a], l = Math.hypot(dx, dy) || 1;
        if (Math.abs(heading[0] * (dx / l) + heading[1] * (dy / l)) < 0.5) continue;
      }
      const top = this.topAt(deck, at, x, y, g);
      const w = 1 - smoothstep((at.d - at.halfWidth) / (p.banks ? blendAt(p, at.s, top - g) : DECK_BLEND_M));
      if (w <= 0) continue;
      // Never pull the surface below the relief: a deck only adds height.
      z = Math.max(z, g + w * (top - g));
    }
    return z;
  }

  /**
   * 1 within a measured deck span's footprint (+1 m past each span end), fading to 0 over DECK_BLEND_M beside it (0 off
   * every deck). `family`: only the decks of that profile family (e.g. 'dry-way-deck', the viaducts over land a track
   * passes under: railTracks' land, groundCell.ts).
   */
  deckWeight = (x: number, y: number, family?: string): number => this.weight(x, y, family, false);

  /** Is the point on a measured bridge's ramp over the street before it (rampEnds) or on the slope beside it, but not on the bridge itself? */
  onRamp(x: number, y: number): boolean {
    for (const deck of this.buckets.get(bucketKey(Math.floor(x / BUCKET_M), Math.floor(y / BUCKET_M))) ?? []) {
      if (!deck.profile.ramped) continue;
      const at = GroundSurface.locate(deck, x, y);
      if (inBank(deck.profile, at.s) && at.lateral - at.halfWidth < BANK_SIDE_MAX_M) return true;
    }
    return false;
  }

  /** Is the point on the ramp's own width, from where its end ease starts on the street (DECK_EASE_M before the climb)? The road there is still the street. */
  onRampRoad(x: number, y: number): boolean {
    for (const deck of this.buckets.get(bucketKey(Math.floor(x / BUCKET_M), Math.floor(y / BUCKET_M))) ?? []) {
      if (!deck.profile.ramped) continue;
      const at = GroundSurface.locate(deck, x, y);
      if (at.lateral <= at.halfWidth && deck.profile.banks?.some(([a, b]) => at.s >= a - DECK_EASE_M && at.s <= b + DECK_EASE_M)) return true;
    }
    return false;
  }

  /**
   * The ground as it is meant to lie: the relief, and beside a measured bridge its approach ramp and that ramp's slope
   * (rampEnds), which the relief leaves out. What the audits measure floating ground against.
   */
  meant = (x: number, y: number): number => {
    for (const deck of this.buckets.get(bucketKey(Math.floor(x / BUCKET_M), Math.floor(y / BUCKET_M))) ?? []) {
      if (!deck.profile.ramped) continue;
      const at = GroundSurface.locate(deck, x, y);
      if (deck.profile.banks!.some(([a, b]) => at.s > a - RAMP_SIDE_TAPER_M && at.s < b + RAMP_SIDE_TAPER_M) && at.lateral - at.halfWidth < BANK_SIDE_MAX_M) return Math.max(this.relief(x, y), this.height(x, y));
    }
    return this.relief(x, y);
  };

  /**
   * How far the drawn ground takes this surface instead of the land grid's own (groundCell.ts onLand): deckWeight, let out
   * over the ease at a deck's ends. The grid lies up to 5 cm off the relief, and where the one took over from the other in
   * one step the street had a lip across it at every bridge's end (Keizersgracht 52.37238, 4.88509).
   */
  gridWeight = (x: number, y: number): number => this.weight(x, y, undefined, false, true);
  /** gridWeight without the decks' hole ranges (streetHeight). */
  streetGridWeight = (x: number, y: number): number => this.weight(x, y, undefined, true, true);
  /**
   * deckWeight of the decks as measured, without the stretch to a declared end (DeckProfile.landing): whether a raised piece of the
   * survey over ground pieces has a deck to lie on. With that stretch counted, raised paving beside a bridge's end was drawn on the street (52.338185, 4.841257).
   */
  measuredDeckWeight = (x: number, y: number): number => this.weight(x, y, undefined, false, false, true);
  /** deckWeight without the decks' hole ranges (streetHeight). */
  streetDeckWeight = (x: number, y: number): number => this.weight(x, y, undefined, true);

  private weight(x: number, y: number, family: string | undefined, skipUnder: boolean, eased = false, measured = false): number {
    const list = this.buckets.get(bucketKey(Math.floor(x / BUCKET_M), Math.floor(y / BUCKET_M)));
    if (!list) return 0;
    let best = 0;
    for (const deck of list) {
      if (family !== undefined && deck.profile.family !== family) continue;
      const [x0, y0, x1, y1] = deck.profile.bbox, p = deck.profile, pad = deckPad(p);
      if (x < x0 - pad || x > x1 + pad || y < y0 - pad || y > y1 + pad) continue;
      const at = GroundSurface.locate(deck, x, y);
      if (at.s < deck.span[0] - 1 || at.s > deck.span[1] + 1) continue;
      if (skipUnder && GroundSurface.inUnderStreets(deck, at.s, x, y)) continue;
      // Beside a bank climb the weight falls over the embankment's side (blendAt), as the surface does.
      // On the deck's own width it is whole and past the widest side nothing, whatever the slope: the relief is dear to ask.
      // Past an end the station stays the end's, which a held end does not ease.
      const past = measured && p.landing ? Math.max(0, p.landing[0] - at.s, at.s - p.s[p.s.length - 1] + p.landing[1]) : 0;
      if (past > MEASURED_PAST_M) continue;
      const beside = (past ? Math.hypot(at.lateral, past) : at.lateral) - at.halfWidth, whole = eased ? (at.d === Infinity ? 0 : GroundSurface.easeWeight(at.s, deck.span, deck.ease)) : 1;
      if (beside >= BANK_SIDE_MAX_M || whole <= best) continue;
      if (beside <= 0) { best = whole; continue; }
      const blend = p.banks && (p.ramped || inBank(p, at.s)) ? blendAt(p, at.s, at.z - this.ground(x, y)) : DECK_BLEND_M;
      best = Math.max(best, (1 - smoothstep(beside / blend)) * whole);
    }
    return best;
  }

  /** Surface normal by central differences (scene metres). */
  normal(x: number, y: number, e = 0.5): [number, number, number] {
    const dx = (this.height(x + e, y) - this.height(x - e, y)) / (2 * e), dy = (this.height(x, y + e) - this.height(x, y - e)) / (2 * e);
    const l = Math.hypot(dx, dy, 1);
    return [-dx / l, -dy / l, 1 / l];
  }
}

/**
 * Pose of a two-wheeler on the surface: the height under it and its pitch from
 * the contact points `wheelbase/2` ahead and behind (radians, nose-up positive).
 */
export function riderPose(height: HeightFn, x: number, y: number, dir: Vec2, wheelbase = 1.2): { z: number; pitch: number } {
  const h = wheelbase / 2;
  const front = height(x + dir[0] * h, y + dir[1] * h), back = height(x - dir[0] * h, y - dir[1] * h);
  return { z: (front + back) / 2, pitch: Math.atan2(front - back, wheelbase) };
}
