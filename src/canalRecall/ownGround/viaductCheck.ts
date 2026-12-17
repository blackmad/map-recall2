// check:viaducts measures and limits (lane viaduct-decks-20261217; scripts/own-ground/check-viaducts.ts runs them on the
// built cells of every reviewed crossing record with a dry deck). Pure: the script samples, these judge.

/** The limits, metres. */
export const VIADUCT_LIMITS = {
  /** The relief under a deck over the record's street level (AHN interpolated across the hole under it). */
  saddleM: 0.15,
  /** Drawn headroom where a street passes under a deck whose record says it is a real underpass (>= this). */
  clearanceM: 2.5,
  /** A jump in the drawn carried surface at a deck end, over a grade of END_GRADE. */
  endStepM: 0.05,
  /** Share of the carried way's stations on the deck with its road drawn at the deck's level. */
  roadShare: 0.9,
  /** Deck-level survey road (h >= 1) drawn at ground level inside the deck ring: samples allowed. */
  groundedDeckRoad: 0,
} as const;
/** End steps are read every END_STEP_SPACING_M along the way; a grade up to END_GRADE is no step. */
export const END_STEP_SPACING_M = 0.1, END_GRADE = 0.2;
/** A deck-level road sample counts as left at ground level when drawn within this of the relief, and the deck is this high over it. */
export const GROUNDED_M = 0.5;

/** The worst saddle: the highest relief sample over the street level (scene z); null without samples or a street level. */
export function saddle(relief: readonly number[], streetZ: number | undefined): number | null {
  if (streetZ === undefined || !relief.length) return null;
  return Math.max(...relief) - streetZ;
}

/** The largest step along a sampled profile (z every `spacing` metres; NaN: nothing drawn), less what `grade` explains. */
export function endStep(zs: readonly number[], spacing = END_STEP_SPACING_M, grade = END_GRADE): number | null {
  let worst: number | null = null;
  for (let i = 1; i < zs.length; i++) {
    const a = zs[i - 1], b = zs[i];
    if (a !== a || b !== b) continue;
    worst = Math.max(worst ?? 0, Math.abs(b - a) - spacing * grade);
  }
  return worst;
}

/** Drawn clearance at a crossing: the carried surface's top over the lowest surface drawn there (null: nothing drawn). */
export function clearance(top: number | null, low: number | null): number | null {
  return top === null || low === null ? null : top - low;
}

export interface ViaductMeasures {
  saddleM: number | null;
  /** Per crossing where the record's headroom (deckTop - streetUnder) is >= VIADUCT_LIMITS.clearanceM. */
  clearancesM: (number | null)[];
  endStepsM: (number | null)[];
  /** Road decks only: stations on the deck with the road drawn at its level, of all. */
  road: { drawn: number; of: number } | null;
  groundedDeckRoad: number;
}

/** What fails, one reason each (empty: passes). Unmeasurable parts are reasons too, never passes. */
export function viaductFailures(m: ViaductMeasures, o: { streetUnder: boolean; roadDeck: boolean }): string[] {
  const out: string[] = [];
  const f = (v: number) => v.toFixed(2);
  if (!o.streetUnder) out.push('no heights.streetUnder: the saddle cannot be measured (the record needs a street level)');
  else if (m.saddleM === null) out.push('saddle: no relief sampled inside the deck rings');
  else if (m.saddleM > VIADUCT_LIMITS.saddleM) out.push(`saddle ${f(m.saddleM)} m > ${VIADUCT_LIMITS.saddleM}`);
  const low = m.clearancesM.filter(c => c === null || c < VIADUCT_LIMITS.clearanceM);
  if (low.length) out.push(`clearance ${low.map(c => (c === null ? 'none drawn' : f(c))).join(', ')} m < ${VIADUCT_LIMITS.clearanceM} at ${low.length} of ${m.clearancesM.length} crossings`);
  const steps = m.endStepsM.filter((s): s is number => s !== null && s > VIADUCT_LIMITS.endStepM);
  if (steps.length) out.push(`deck-end step ${steps.map(f).join(', ')} m > ${VIADUCT_LIMITS.endStepM}`);
  if (o.roadDeck) {
    if (!m.road || !m.road.of) out.push('road: no carried bridge way found on the deck');
    else if (m.road.drawn / m.road.of < VIADUCT_LIMITS.roadShare) out.push(`road drawn on the deck at ${m.road.drawn} of ${m.road.of} stations (< ${VIADUCT_LIMITS.roadShare * 100} %)`);
  }
  if (m.groundedDeckRoad > VIADUCT_LIMITS.groundedDeckRoad) out.push(`${m.groundedDeckRoad} deck-level road samples drawn at ground level`);
  return out;
}

/**
 * Edge faults (lane viaduct-decks-20261217 round 2, David's ride 2026-12-17 at the Jan van Galenstraat: "still lots of
 * weirdness at the edges"): groundAudit.ts auditCell over a band of EDGE_BAND_M either side of every deck ring edge of
 * the record (its abutments and the cap's edges), m2 at the audit's 0.5 m raster:
 *   poke, zfight  by layer pair (auditCell `pairs`), leaving out a road carried on its deck (a road layer over deckTop:
 *                 deckCarry draws it there, as auditCell's railOnDeck leaves out a rail bed on its deck) and the rail
 *                 bed (ballast / track: railProfile's own level beside the street, not ground)
 *   crack         no surface at all in a hole at most 6 m wide
 *   floatS        natural ground more than 0.3 m over the relief
 *   thin          torn slivers (aspect > 20, under 0.5 m high)
 * `total` is their sum; check:viaducts holds each record's under its recorded reading (check-viaducts.edges.json) + 5 %.
 */
export const EDGE_BAND_M = 10;
const EDGE_ROAD = new Set(['asphalt', 'paving', 'cycle', 'klinker', 'brick', 'gravel']);
const EDGE_RAIL = new Set(['ballast', 'track']);
/** Does a `kind:lower<higher` pair count as an edge fault? */
export function edgePair(key: string): boolean {
  const [kind, pair] = key.split(':'), [lo, hi] = (pair ?? '').split('<');
  if (EDGE_RAIL.has(lo) || EDGE_RAIL.has(hi)) return false;
  return !(kind === 'poke' && hi === 'deckTop' && EDGE_ROAD.has(lo));
}
export interface EdgeFaults { poke: number; zfight: number; crack: number; floatS: number; thin: number; total: number }
export function edgeFaults(pairs: Readonly<Record<string, number>>, d: { crackM2: number; floatSevereM2: number; thinM2: number }): EdgeFaults {
  let poke = 0, zfight = 0;
  for (const [k, v] of Object.entries(pairs)) if (edgePair(k)) { if (k.startsWith('poke:')) poke += v; else if (k.startsWith('zfight:')) zfight += v; }
  const r = (v: number) => Math.round(v * 10) / 10;
  return { poke: r(poke), zfight: r(zfight), crack: r(d.crackM2), floatS: r(d.floatSevereM2), thin: r(d.thinM2), total: r(poke + zfight + d.crackM2 + d.floatSevereM2 + d.thinM2) };
}
