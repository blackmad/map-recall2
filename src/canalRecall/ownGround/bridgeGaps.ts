// Road continuity across bridges (lane road-bridge-gaps 2026-11-01, issue #178; user: "there are probably some systemic
// issues with gaps in drawing roads, especially across bridges"). What a camera straight above sees along an OSM bridge
// way and its approaches, sampled on the centreline and across the carriageway, read against the riding surface:
// where the road colour stops (and why: no road triangle there, a road triangle under another surface, or one the
// water mask discards), where the deck or the land shows instead, coplanar ties, and steps in the drawn surface.
//
// Pure measurement over built cells (groundCell.ts buildCell); scripts/roads/probe-bridge-gaps.ts walks the city.
import { CUT_CHANNEL, DRAW_RANK, maskChannelAt, type BuiltCell, type GroundLayer } from './groundCell.js';
import { HOLE_CARRY_COL_M, HOLE_CARRY_PAD_M, type DeckSurface, type Vec2 } from './surface.js';
import type { DeckProfile } from '../elevation/bridgeDeck.js';

/** Layers that read as road from above (the surfaces a rider expects under the wheels; paint and rails on top of one). */
export const ROAD_LAYERS: ReadonlySet<GroundLayer> = new Set<GroundLayer>(['asphalt', 'klinker', 'brick', 'cycle', 'paving', 'gravel', 'kerb', 'paint', 'tram', 'parkPath', 'parkGravel', 'track']);
/** What the top of a sample is: road, the bare deck top, a grey patch (land, square, parking, green), a hole (water, quay, nothing), the bridge body (parapet, abutment). */
export type TopClass = 'road' | 'deck' | 'land' | 'hole' | 'body';
export function topClass(layer: GroundLayer | null): TopClass {
  if (!layer || layer === 'water' || layer === 'quay') return 'hole';
  if (ROAD_LAYERS.has(layer)) return 'road';
  if (layer === 'deckTop') return 'deck';
  if (layer === 'deckBody') return 'body';
  return 'land';
}
/** Why a non-road sample is not road: no road triangle under it at all, one buried under another surface, or one the water mask discards. */
export type GapCause = 'missing' | 'buried' | 'masked';

export interface Hit { layer: GroundLayer; z: number; cut: boolean }

/** Triangles of a set of built cells binned on a grid, so a probe reads the hits under a point without walking every triangle (groundCell.ts layersAt). */
export class HitIndex {
  private readonly bins = new Map<number, number[]>();
  /** Per triangle: cell index, layer index, triangle offset. */
  private readonly tris: number[] = [];
  constructor(private readonly cells: readonly BuiltCell[], private readonly bin = 2, layers: readonly GroundLayer[] = ALL_LAYERS, box?: readonly [number, number, number, number]) {
    for (let ci = 0; ci < cells.length; ci++) {
      for (let li = 0; li < layers.length; li++) {
        const m = cells[ci].layers[layers[li]];
        if (!m) continue;
        const pos = m.positions, idx = m.indices;
        for (let t = 0; t < idx.length; t += 3) {
          const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
          const x0 = Math.min(pos[a], pos[b], pos[c]), x1 = Math.max(pos[a], pos[b], pos[c]), y0 = Math.min(pos[a + 1], pos[b + 1], pos[c + 1]), y1 = Math.max(pos[a + 1], pos[b + 1], pos[c + 1]);
          if (box && (x1 < box[0] || x0 > box[2] || y1 < box[1] || y0 > box[3])) continue;
          const id = this.tris.length / 3;
          this.tris.push(ci, li, t);
          for (let i = Math.floor(x0 / bin); i <= Math.floor(x1 / bin); i++) for (let j = Math.floor(y0 / bin); j <= Math.floor(y1 / bin); j++) {
            const k = HitIndex.key(i, j);
            let list = this.bins.get(k);
            if (!list) this.bins.set(k, list = []);
            list.push(id);
          }
        }
      }
    }
    this.layers = layers;
  }
  private readonly layers: readonly GroundLayer[];
  private static key(i: number, j: number): number { return (i + 50000) * 100000 + (j + 50000); }

  /** Every triangle under (x, y), mask discard applied as the shader does, topmost first (groundCell.ts compareHits). */
  at(x: number, y: number): Hit[] {
    const list = this.bins.get(HitIndex.key(Math.floor(x / this.bin), Math.floor(y / this.bin)));
    const hits: (Hit & { rank: number })[] = [];
    for (const id of list ?? []) {
      const cell = this.cells[this.tris[id * 3]], layer = this.layers[this.tris[id * 3 + 1]], t = this.tris[id * 3 + 2];
      const m = cell.layers[layer]!, pos = m.positions, idx = m.indices;
      const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
      const d = (pos[b + 1] - pos[c + 1]) * (pos[a] - pos[c]) + (pos[c] - pos[b]) * (pos[a + 1] - pos[c + 1]);
      if (Math.abs(d) < 1e-12) continue;
      const u = ((pos[b + 1] - pos[c + 1]) * (x - pos[c]) + (pos[c] - pos[b]) * (y - pos[c + 1])) / d;
      const v = ((pos[c + 1] - pos[a + 1]) * (x - pos[c]) + (pos[a] - pos[c]) * (y - pos[c + 1])) / d;
      if (u < -1e-9 || v < -1e-9 || u + v > 1 + 1e-9) continue;
      const ch = CUT_CHANNEL[layer];
      const cut = ch !== undefined && !!cell.mask && maskChannelAt(cell.mask, x, y, ch) < 0.5;
      hits.push({ layer, z: u * pos[a + 2] + v * pos[b + 2] + (1 - u - v) * pos[c + 2], cut, rank: DRAW_RANK[layer] ?? 0 });
    }
    hits.sort((p, q) => Math.abs(p.z - q.z) > 0.02 ? q.z - p.z : q.rank - p.rank);
    return hits.map(({ layer, z, cut }) => ({ layer, z, cut }));
  }
}

/** Layers a camera above can see a road through or instead of (vertical-only layers are left out: bollards, furniture, hedges). */
const ALL_LAYERS: readonly GroundLayer[] = ['land', 'park', 'wood', 'square', 'parking', 'lawn', 'bed', 'shrub', 'bark', 'sand', 'parkGravel', 'parkPath', 'pond', 'garden', 'asphalt', 'klinker', 'brick', 'cycle', 'paving', 'gravel', 'kerb', 'paint', 'tram', 'water', 'quay', 'deckBody', 'deckTop', 'ballast', 'track', 'bare'];

/** One probe point. */
export interface Sample { s: number; lateral: number; x: number; y: number; top: GroundLayer | null; topZ: number; cls: TopClass; cause: GapCause | null; ride: number; /** Second visible hit is a different layer within 5 mm at the same draw rank: the GPU picks per pixel. */ tie: boolean; deck: string | null; /** The road survey under the point (roads-v1): a deck-level polygon (h ≥ 1), a ground one, or none. */ survey: 'deck' | 'ground' | null }

export interface WayProbeOptions {
  /** Metres probed past each end of the bridge way, along its end segment (the abutment and the approach). */
  approachM?: number;
  stepM?: number;
  /** Lateral offsets as fractions of the carriageway half-width (0 = centreline). */
  lateral?: readonly number[];
}
export const APPROACH_M = 8, STEP_M = 0.5, LATERAL: readonly number[] = [-0.85, -0.45, 0, 0.45, 0.85];

/** Stations along a polyline extended `approach` metres past both ends: s from −approach (start) to length + approach. */
export function stations(points: readonly Vec2[], step: number, approach: number): { s: number; x: number; y: number; nx: number; ny: number; inWay: boolean }[] {
  const out: { s: number; x: number; y: number; nx: number; ny: number; inWay: boolean }[] = [];
  const segs: { ax: number; ay: number; ux: number; uy: number; l: number; s0: number }[] = [];
  let len = 0;
  for (let i = 0; i + 1 < points.length; i++) {
    const [ax, ay] = points[i], [bx, by] = points[i + 1], l = Math.hypot(bx - ax, by - ay);
    if (l < 1e-6) continue;
    segs.push({ ax, ay, ux: (bx - ax) / l, uy: (by - ay) / l, l, s0: len });
    len += l;
  }
  if (!segs.length) return out;
  const n = Math.round((len + 2 * approach) / step);
  for (let k = 0; k <= n; k++) {
    const s = -approach + (len + 2 * approach) * k / n;
    let g = segs[0];
    for (const q of segs) if (s >= q.s0) g = q;
    const t = s - g.s0;
    out.push({ s, x: g.ax + g.ux * t, y: g.ay + g.uy * t, nx: -g.uy, ny: g.ux, inWay: s >= 0 && s <= len });
  }
  return out;
}

/** The non-road cause of a sample from its sorted hits: a road triangle under it (buried), one cut by the mask (masked), or none (missing). */
export function gapCause(hits: readonly Hit[]): GapCause {
  if (hits.some(h => !h.cut && ROAD_LAYERS.has(h.layer))) return 'buried';
  if (hits.some(h => h.cut && ROAD_LAYERS.has(h.layer))) return 'masked';
  return 'missing';
}

/** Probe one way: samples on the stations × lateral offsets. `deckAt` names the deck carrying a point (null: none). */
export function probeWay(index: HitIndex, points: readonly Vec2[], halfWidth: number, ride: (x: number, y: number) => number, deckAt: (x: number, y: number) => string | null, opts: WayProbeOptions = {}, surveyAt: (x: number, y: number) => 'deck' | 'ground' | null = () => null): { length: number; samples: Sample[] } {
  const step = opts.stepM ?? STEP_M, approach = opts.approachM ?? APPROACH_M, lateral = opts.lateral ?? LATERAL;
  const st = stations(points, step, approach), samples: Sample[] = [];
  for (const p of st) for (const f of lateral) {
    const x = p.x + p.nx * f * halfWidth, y = p.y + p.ny * f * halfWidth;
    const hits = index.at(x, y).filter(h => !h.cut || ROAD_LAYERS.has(h.layer));
    const visible = hits.filter(h => !h.cut), top = visible[0] ?? null, cls = topClass(top?.layer ?? null);
    const second = visible[1];
    const tie = !!top && !!second && second.layer !== top.layer && Math.abs(second.z - top.z) < 0.005 && (DRAW_RANK[second.layer] ?? 0) === (DRAW_RANK[top.layer] ?? 0) && topClass(second.layer) !== topClass(top.layer);
    samples.push({ s: p.s, lateral: f, x, y, top: top?.layer ?? null, topZ: top ? top.z : NaN, cls, cause: cls === 'road' ? null : gapCause(hits), ride: ride(x, y), tie, deck: deckAt(x, y), survey: surveyAt(x, y) });
  }
  return { length: st.length ? st[st.length - 1].s - approach : 0, samples };
}

/** Per-way summary (one table row). */
export interface WayGapSummary {
  /** Total centreline metres whose top is not road. */
  centreGapM: number;
  /** Longest run of non-road centreline samples, metres. */
  longestGapM: number;
  /** Carriageway area (all lateral samples, each standing for its share of the width) whose top is not road, m². */
  bandGapM2: number;
  /** Non-road samples by what shows: the deck top, land/grey, a hole, the bridge body. */
  shows: Record<Exclude<TopClass, 'road'>, number>;
  /** Non-road samples by cause. */
  causes: Record<GapCause, number>;
  /** Non-road samples on a deck / off any deck (the deck narrower or shorter than the road). */
  onDeck: number; offDeck: number;
  /** Non-road samples by what carries them (deckRelation's kind: measured, side, claim, way, flat, none). */
  carriers: Record<string, number>;
  /** Non-road samples by carrier kind and survey level (`<kind>/<deck|ground|none>`): a deck-level survey polygon there that was not drawn is the survey's bridge dropped. */
  bySurvey: Record<string, number>;
  /** Samples where the top is a coplanar tie between different classes at the same draw rank (z-fight). */
  ties: number;
  /** Largest jump of the drawn top between neighbouring centreline samples, m (an abutment step), and where (s, m from the way's start). */
  maxStepM: number; maxStepAt: number;
  /** Largest gap between the drawn top and the riding surface on the centreline, m (positive: drawn above the wheels). */
  maxRideOffM: number;
  samples: number;
}

export function summarise(samples: readonly Sample[], halfWidth: number, step = STEP_M, lateral: readonly number[] = LATERAL): WayGapSummary {
  const shows = { deck: 0, land: 0, hole: 0, body: 0 }, causes = { missing: 0, buried: 0, masked: 0 };
  let onDeck = 0, offDeck = 0, ties = 0, bandGapM2 = 0;
  const carriers: Record<string, number> = {}, bySurvey: Record<string, number> = {};
  const share = (2 * halfWidth) / lateral.length;
  for (const q of samples) {
    if (q.tie) ties++;
    if (q.cls === 'road') continue;
    shows[q.cls]++;
    causes[q.cause!]++;
    if (q.deck && !/^(side|claim):/.test(q.deck)) onDeck++; else offDeck++;
    const kind = carrierKind(q.deck);
    carriers[kind] = (carriers[kind] ?? 0) + 1;
    const sk = `${kind}/${q.survey ?? 'none'}`;
    bySurvey[sk] = (bySurvey[sk] ?? 0) + 1;
    bandGapM2 += step * share;
  }
  const centre = samples.filter(q => q.lateral === 0);
  let centreGapM = 0, run = 0, longestGapM = 0, maxStepM = 0, maxStepAt = 0, maxRideOffM = 0;
  for (let i = 0; i < centre.length; i++) {
    const q = centre[i];
    if (q.cls !== 'road') { centreGapM += step; run += step; longestGapM = Math.max(longestGapM, run); } else run = 0;
    if (q.cls !== 'hole' && Number.isFinite(q.topZ) && Math.abs(q.topZ - q.ride) > Math.abs(maxRideOffM)) maxRideOffM = q.topZ - q.ride;
    const p = centre[i - 1];
    if (p && Number.isFinite(p.topZ) && Number.isFinite(q.topZ) && p.cls !== 'hole' && q.cls !== 'hole') {
      const d = Math.abs(q.topZ - p.topZ);
      if (d > maxStepM) { maxStepM = d; maxStepAt = q.s; }
    }
  }
  return { centreGapM, longestGapM, bandGapM2: +bandGapM2.toFixed(1), shows, causes, onDeck, offDeck, carriers, bySurvey, ties, maxStepM: +maxStepM.toFixed(3), maxStepAt: +maxStepAt.toFixed(1), maxRideOffM: +maxRideOffM.toFixed(3), samples: samples.length };
}

/** The kind of a deckRelation value: measured, side, claim, way, flat or none. */
export const carrierKind = (deck: string | null): string => !deck ? 'none' : deck === 'flat' ? 'flat' : /^BRU|^[^:]+$/.test(deck) ? 'measured' : deck.split(':')[0];

/** Counts of values in [edges[i], edges[i+1]); the last bin is open-ended. */
export function histogram(values: readonly number[], edges: readonly number[]): { from: number; to: number | null; count: number }[] {
  const bins = edges.map((e, i) => ({ from: e, to: i + 1 < edges.length ? edges[i + 1] : null, count: 0 }));
  for (const v of values) {
    for (let i = bins.length - 1; i >= 0; i--) if (v >= bins[i].from) { bins[i].count++; break; }
  }
  return bins;
}

/** The claim zone past a measured deck's widest side within which no way deck is placed (groundStore.ts claimedBy, wayDecks.ts WAY_DECK_CLEAR_M). */
export const CLAIM_CLEAR_M = 4;

/**
 * What carries a point, for the probe: a measured deck's id within its riding half-width over its span; `side:<id>` within
 * the outline's wider side (DeckProfile.sides) but past the riding half-width; `claim:<id>` within the zone where that
 * deck keeps a way deck out (its widest side + CLAIM_CLEAR_M) but outside the outline; `way:<id>` a way deck; `flat` an
 * unmeasured footprint; null nothing.
 */
export function deckRelation(decks: readonly DeckSurface[], flats: readonly (readonly Vec2[])[], x: number, y: number): string | null {
  let side: string | null = null, claim: string | null = null;
  for (const d of decks) {
    const p = d.profile, [x0, y0, x1, y1] = p.bbox, reach = Math.max(...(p.sides ?? [0])) + CLAIM_CLEAR_M + 1;
    if (x < x0 - reach || x > x1 + reach || y < y0 - reach || y > y1 + reach) continue;
    const at = signedLocate(d, x, y);
    if (at.s < d.span[0] - 1 || at.s > d.span[1] + 1) continue;
    const id = p.family === 'way-deck' || p.family === 'dry-way-deck' ? `way:${p.id}` : p.id, hw = at.halfWidth, abs = Math.abs(at.lateral);
    if (abs <= hw && at.s >= d.span[0] && at.s <= d.span[1]) return id;
    const sideHw = p.sides ? p.sides[at.lateral >= 0 ? 0 : 1] : hw;
    if (abs <= Math.max(hw, sideHw)) side ??= `side:${id}`;
    else if (p.family !== 'way-deck' && p.family !== 'dry-way-deck' && abs <= Math.max(hw, ...(p.sides ?? [])) + CLAIM_CLEAR_M) claim ??= `claim:${id}`;
  }
  for (const r of flats) if (inRing(r, x, y)) return 'flat';
  return side ?? claim;
}

/** GroundSurface.locate with the lateral signed: positive to the left of the deck line (the +normal, DeckProfile.sides[0]). */
export function signedLocate(deck: DeckSurface, x: number, y: number): { s: number; lateral: number; halfWidth: number } {
  const p = deck.profile, n = p.x.length;
  let best = Infinity, bi = 0, bt = 0;
  for (let i = 0; i + 1 < n; i++) {
    const ax = p.x[i], ay = p.y[i], dx = p.x[i + 1] - ax, dy = p.y[i + 1] - ay, len2 = dx * dx + dy * dy || 1e-9;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len2));
    const ex = ax + dx * t - x, ey = ay + dy * t - y, d2 = ex * ex + ey * ey;
    if (d2 < best) { best = d2; bi = i; bt = t; }
  }
  const j = Math.min(n - 1, bi + 1), dx = p.x[j] - p.x[bi], dy = p.y[j] - p.y[bi];
  const sign = dx * (y - p.y[bi]) - dy * (x - p.x[bi]) >= 0 ? 1 : -1;
  return { s: p.s[bi] + (p.s[j] - p.s[bi]) * bt, lateral: sign * Math.sqrt(best), halfWidth: p.halfWidth[bi] + (p.halfWidth[j] - p.halfWidth[bi]) * bt };
}

function inRing(ring: readonly Vec2[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// ------------------------------------------------------------------ the fix: one width per deck side (bridgeGaps)

/** Survey edge walk: step across, the largest gap between deck-level polygons crossed, the margin past the last hit. */
export const EDGE_STEP_M = 0.5, EDGE_GAP_M = 1.5;
/** A deck whose survey reaches less than this past its half-width on both sides keeps no edges (unchanged). */
export const EDGE_MIN_WIDEN_M = 0.3;
/** Without an outline side (DeckProfile.sides: the outline is not OUTLINE_WIDER_M wider), the survey may widen a side by at most this. */
export const EDGE_NO_OUTLINE_M = 2;
/** Along the deck a station takes the widest edge within this (one skewed polygon corner does not notch the parapet). */
export const EDGE_SPREAD_M = 1;
/** How far a dry way deck's edges may reach for the survey's deck polygon (polish 2026-11-02: Nieuwe Leeuwarderweg 7042467 was a strip on a wide viaduct). */
export const DRY_EDGE_M = 20;

/**
 * The riding half-widths left and right of a deck's road line from the road survey's deck-level polygons (h ≥ 1,
 * `onDeckPoly`), per station over the deck span (issue #178): each side walks out from the line in EDGE_STEP_M steps,
 * across gaps of at most EDGE_GAP_M, to the last deck-level point, capped at the outline's side (DeckProfile.sides)
 * plus a step, or the half-width plus EDGE_NO_OUTLINE_M. Never narrower than the half-width; outside the span the
 * half-width. Null when no station widens by EDGE_MIN_WIDEN_M (the deck is left as it was).
 */
/**
 * `groundRoad` (polish 2026-11-02, integrator: the widened deck covered road past the deck, Leidsestraat BRU0043,
 * Gooiseweg): past the half-width a point where `groundRoad` holds (the survey draws it at ground level and not at
 * deck level; for a dry way deck also nearer another one) stops the walk, so a widened deck never reaches over
 * ground-level street, path or quay. `capM`: the walk reaches at least this far (a dry way deck takes the
 * survey's whole deck polygon, DRY_EDGE_M).
 */
/**
 * `median` (lane F1b 2026-11-14, Ringweg-Noord OSM 7376770 / 7376548): a gap between deck-level polygons inside the
 * half-width does not end the walk. A bundled way deck (wayDecks.ts bridgeWayBundles) lies on the median of two
 * carriageways, each its own deck polygon across a 4 m median strip with none: the walk stopped in the median, the
 * side kept the half-width (15.7 m) and the parapet stood 2 m inside the outer carriageway's hard shoulder, over 53 m
 * once the hole climb ran the deck on over the bank. Off: `?medianEdges=0` (the before).
 */
/** taperDeckEdges: a survey edge narrows at most this many metres per metre along the deck. */
export const DECK_EDGE_TAPER = 0.5;
/**
 * Survey edges that narrow abruptly along the deck taper instead (`edgeTaper`, lane fb-ground2-20261120, feedback
 * 3b8ca68b). At De Clercqstraat over the Da Costagracht (BRU0108) the left edge walk reached 20.7 m at s = 51 and 6.3 m
 * at s = 52: the deck's footprint, and so the riding surface's lift (0.25 m over the relief there), ended in a line
 * across the carriageway, drawn as a ledge with a crack through it. Each edge is widened to no less than its neighbours
 * minus DECK_EDGE_TAPER per metre (forward and back), so the lift falls along the deck's side blend at a slant; it
 * never narrows an edge. The result is DeckProfile.rideEdges, read by the riding surface alone: the kit, deck body and
 * footprint keep the survey's edges. New arrays; equal to the input where no edge narrows faster than the taper.
 */
export function taperDeckEdges(s: ArrayLike<number>, edges: { left: Float64Array; right: Float64Array }, rate = DECK_EDGE_TAPER): { left: Float64Array; right: Float64Array } {
  const run = (e: Float64Array) => {
    const out = Float64Array.from(e), n = out.length;
    for (let i = 1; i < n; i++) out[i] = Math.max(out[i], out[i - 1] - rate * (s[i] - s[i - 1]));
    for (let i = n - 2; i >= 0; i--) out[i] = Math.max(out[i], out[i + 1] - rate * (s[i + 1] - s[i]));
    return out;
  };
  return { left: run(edges.left), right: run(edges.right) };
}

export function surveyDeckEdges(p: Pick<DeckProfile, 'x' | 'y' | 's' | 'halfWidth' | 'deck' | 'sides'>, onDeckPoly: (x: number, y: number) => boolean, groundRoad?: (x: number, y: number) => boolean, capM = 0, median = false): { left: Float64Array; right: Float64Array } | null {
  const steps = surveyDeckEdgesSteps(p, onDeckPoly, groundRoad, capM, median);
  for (;;) { const r = steps.next(); if (r.done) return r.value; }
}
/**
 * surveyDeckEdges one deck station at a time (lane load-stretch 2026-12-01, `?loadSlice` ground): it yields after each
 * station it walked, so the page's pacer can end the task between stations. A long deck's walk was one 20-27 ms
 * `waydecks-survey` slice at David's pose. The same walk in the same order: the result is identical.
 */
export function* surveyDeckEdgesSteps(p: Pick<DeckProfile, 'x' | 'y' | 's' | 'halfWidth' | 'deck' | 'sides'>, onDeckPoly: (x: number, y: number) => boolean, groundRoad?: (x: number, y: number) => boolean, capM = 0, median = false): Generator<void, { left: Float64Array; right: Float64Array } | null, void> {
  const n = p.s.length, raw = [new Float64Array(n), new Float64Array(n)], hwMax = Math.max(...p.halfWidth);
  let widened = false;
  for (let i = 0; i < n; i++) {
    const hw = p.halfWidth[i];
    raw[0][i] = raw[1][i] = hw;
    if (p.s[i] < p.deck[0] || p.s[i] > p.deck[1]) continue;
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = p.x[b] - p.x[a], dy = p.y[b] - p.y[a], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    for (const side of [0, 1] as const) {
      const sg = side === 0 ? 1 : -1, cap = Math.max(capM, p.sides ? Math.max(hw, p.sides[side]) + EDGE_STEP_M : hwMax + EDGE_NO_OUTLINE_M);
      let last = -1;
      for (let t = 0; t <= cap + 1e-9 && (t - Math.max(0, last) <= EDGE_GAP_M || (median && t <= hw + 1e-9)); t += EDGE_STEP_M) {
        const x = p.x[i] + nx * sg * t, y = p.y[i] + ny * sg * t;
        if (groundRoad && t > hw && groundRoad(x, y)) break;
        if (onDeckPoly(x, y)) last = t;
      }
      if (last >= 0) raw[side][i] = Math.max(hw, Math.min(cap, last + EDGE_STEP_M / 2));
    }
    yield;
  }
  const out = [new Float64Array(n), new Float64Array(n)];
  for (const side of [0, 1] as const) for (let i = 0; i < n; i++) {
    let v = raw[side][i];
    if (p.s[i] >= p.deck[0] && p.s[i] <= p.deck[1]) {
      for (let j = i - 1; j >= 0 && p.s[i] - p.s[j] <= EDGE_SPREAD_M; j--) if (p.s[j] >= p.deck[0]) v = Math.max(v, raw[side][j]);
      for (let j = i + 1; j < n && p.s[j] - p.s[i] <= EDGE_SPREAD_M; j++) if (p.s[j] <= p.deck[1]) v = Math.max(v, raw[side][j]);
    }
    out[side][i] = v;
    if (v - p.halfWidth[i] >= EDGE_MIN_WIDEN_M) widened = true;
  }
  return widened ? { left: out[0], right: out[1] } : null;
}

/**
 * holeCarried (lane f1b-jagged 2026-11-14; user "this is almost worse - before there was just a seam line, now there's
 * jagged texture", Ringweg-Noord OSM 7376770 / 7376548): holeStreets drapes the ground under a way deck's hole ranges on
 * the relief, meant for a street or cycle path passing beneath (Lelylaan 07ec0473). Where the survey draws the deck's
 * own carriageway and verges at ground level running on from the deck end into the hole range (7376548 over its whole
 * 25 m range, 7376770's far verge for 9 m) those sank 0.5-5 m and the pale deck top showed through in a ragged shard at
 * the deck end. Where the road line itself is ground-level survey at a hole range's deck end, per lateral column
 * (HOLE_CARRY_COL_M apart, signed, left positive) from that side, the
 * walk along the deck reaches as far as the ground-level (and not deck-level) survey runs on unbroken (gaps up to
 * HOLE_CARRY_GAP_M); those stations, padded by HOLE_CARRY_PAD_M, keep the deck's lift (GroundSurface.inUnderStreets).
 * A path crossing under the deck mid-range is not connected to the deck end and still drapes. Off: `?holeCarried=0`.
 *
 * `crossers` (the real ground-level network, lane f1b-jagged round 2: check:rail-joins tram crossings 51265,-42181 /
 * 51271,-42150 / 51272,-42144 at the Provincialeweg OSM 7040533, where the Weesperstraat runs along the quay under the
 * road and tram bridges): a non-bridge highway or railway OSM line crossing the road line inside a hole range (at more
 * than HOLE_CARRY_CROSS_ANGLE to it) is a street under the deck, not the deck's own road; the carry stops
 * HOLE_CARRY_CROSS_M short of it, so the survey drawing that street continuous with the approach no longer lifts it.
 */
export const HOLE_CARRY_GAP_M = 1, HOLE_CARRY_CROSS_M = 5, HOLE_CARRY_CROSS_ANGLE = 0.5;
export interface HoleCarry { cols: Float64Array; lo: Float64Array; hi: Float64Array; /** Lanes that end on the surveyed deck's own edge (endCarry): between two of them the end follows that edge, however slanted. */ edgeLo?: Uint8Array; edgeHi?: Uint8Array; /** How much of a lane goes with the one beside it, metres from that one's middle; the sign says which: + the next, - the one before. */ partLo?: Float64Array; partHi?: Float64Array }
export const END_CARRY_M = 20, END_CARRY_GAP = 2, END_CARRY_LANES = 4, /** Shorter, and the lifted road is a fin at the deck's end. */ END_CARRY_MIN_M = 1.5;
/** Past the surveyed deck a measured deck kept only its narrow core, with railings of its own: it keeps the width it has where the survey's deck carries its line, out to its end. */
export function squareEnds(p: Pick<DeckProfile, 'x' | 'y' | 's' | 'landing'>, e: { left: Float64Array; right: Float64Array }, onDeck: (x: number, y: number) => boolean): { left: Float64Array; right: Float64Array } {
  const n = p.s.length, left = Float64Array.from(e.left), right = Float64Array.from(e.right);
  for (const [end, dir] of [[0, 1], [n - 1, -1]] as const) {
    const most = END_CARRY_M + (p.landing?.[end ? 1 : 0] ?? 0);
    let i = end; while (i >= 0 && i < n && Math.abs(p.s[i] - p.s[end]) <= most && !onDeck(p.x[i], p.y[i])) i += dir;
    if (i === end || i < 0 || i >= n || Math.abs(p.s[i] - p.s[end]) > most) continue;
    // The survey's own end may cut the corner of the deck: its width a little further in.
    let k = i; while (k + dir >= 0 && k + dir < n && Math.abs(p.s[k] - p.s[i]) < 6) k += dir;
    for (let j = end; j !== k; j += dir) { left[j] = Math.max(left[j], e.left[k]); right[j] = Math.max(right[j], e.right[k]); }
  }
  return { left, right };
}
/** The carried road reaches this far onto the surveyed deck, and over a strip this wide before it, metres. */
const EDGE_IN_M = 0.1, STRIP_MAX_M = 1.25, /** The same for the bridge's own footway, the one that comes over its end line. */ OWN_STRIP_M = 2.5;
/** The road's own edge is looked for over the last metres before it meets the deck. */
const EDGE_PART_M = 2.5;
/**
 * A measured deck (stackDecks.ts) is cut off square at its ends, the surveyed deck under it often at a slant: between the two the survey still
 * draws the road as ground level (`road`), and it stayed on the slope under the deck. Per lane column, from each end in, that road is
 * carried on the deck up to where the surveyed deck (`onDeck`) begins, at most END_CARRY_M; a column that never meets it carries nothing.
 * `below`: a surveyed street or path clear under the deck there (a verge is no reason to stop: it left a ragged metre at slanted ends, 52.405859, 4.922171). At a declared end (DeckProfile.landing) the carry stops right before it, without the
 * pad: that lifted the first metre of the path under the Karspeldreef to the bridge's level (52.311478,4.965833).
 */
export function endCarry(p: Pick<DeckProfile, 'x' | 'y' | 's' | 'halfWidth' | 'edges' | 'under' | 'landing'>, road: (x: number, y: number, station: number) => boolean, onDeck: (x: number, y: number) => boolean, below?: (x: number, y: number, station: number) => boolean, /** A street or path, no bank: the part of a lane it reaches into goes with it. */ paved: (x: number, y: number) => boolean = () => true, /** On a footway that comes over the line of this end (footwaysAtEnd). */ ownFoot?: (x: number, y: number, end: 0 | 1) => boolean): HoleCarry | undefined {
  if (!p.under?.length) return undefined;
  const n = p.s.length;
  let reach = 0, any = false, gap = 0;
  for (let i = 0; i < n; i++) reach = Math.max(reach, p.halfWidth[i], p.edges ? Math.max(p.edges.left[i], p.edges.right[i]) : 0);
  const m = Math.floor(reach / HOLE_CARRY_COL_M), cols = Float64Array.from({ length: 2 * m + 1 }, (_, c) => (c - m) * HOLE_CARRY_COL_M), lo = new Float64Array(2 * m + 1).fill(-Infinity), hi = new Float64Array(2 * m + 1).fill(Infinity);
  // Where a lane's road ends beside the deck, at a declared end.
  const endLo = lo.slice(), endHi = hi.slice(), edgeLo = new Uint8Array(2 * m + 1), edgeHi = new Uint8Array(2 * m + 1);
  for (const [e, dir] of [[0, 1], [n - 1, -1]] as const) for (let c = 0; c < cols.length; c++) for (let i = e; i >= 0 && i < n && Math.abs(p.s[i] - p.s[e]) <= END_CARRY_M + (p.landing?.[e ? 1 : 0] ?? 0); i += dir) {
    if (i === e) gap = 0;
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = p.x[b] - p.x[a], dy = p.y[b] - p.y[a], l = Math.hypot(dx, dy) || 1, x = p.x[i] - dy / l * cols[c], y = p.y[i] + dx / l * cols[c];
    const stop = i !== e && !!p.landing?.[e ? 1 : 0] && !!below?.(x, y, i), edge = (p.s[i] + p.s[i === e ? i : i - dir]) / 2;
    // A strip this narrow before the surveyed deck is the road's own, no path below: the road stopped a metre short of its bridge (52.409314, 4.915388).
    // The footway bridge at 52.405857, 4.922163: its own paving ended 0.8 m before it, over the hole AHN has there.
    const strip = () => { const most = ownFoot?.(x, y, e ? 1 : 0) ? OWN_STRIP_M : STRIP_MAX_M; for (let j = i + dir; j >= 0 && j < n && Math.abs(p.s[j] - p.s[i]) <= most; j += dir) if (onDeck(p.x[j] - dy / l * cols[c], p.y[j] + dx / l * cols[c])) return true; return false; };
    const exact = () => {
      const px = p.x[i - dir] - dy / l * cols[c], py = p.y[i - dir] + dx / l * cols[c], on = (t: number) => onDeck(px + (x - px) * t, py + (y - py) * t);
      let out = 0, inn = 1;
      if (on(0)) inn = 0; else for (let k = 0; k < 6; k++) { const t = (out + inn) / 2; if (on(t)) inn = t; else out = t; }
      return p.s[i - dir] + (p.s[i] - p.s[i - dir]) * inn + dir * EDGE_IN_M;
    };
    if (stop && (onDeck(x, y) || (!road(x, y, i) && !strip()))) {
      // The surveyed deck's own edge, between this station and the last: halfway, the road's corners on that edge fell to the street (52.390579, 4.916088).
      let at = edge;
      if (onDeck(x, y)) {
        at = exact();
        (dir > 0 ? edgeLo : edgeHi)[c] = 1;
      }
      any = true; if (dir > 0) lo[c] = at - HOLE_CARRY_PAD_M; else hi[c] = at + HOLE_CARRY_PAD_M; break;
    }
    if (onDeck(x, y)) { if (Math.abs(p.s[i] - p.s[e]) > END_CARRY_MIN_M) {
        any = true;
        // The pad stops where a street below begins: the bridge's end stood 45 cm over the edge of the Oeverlandenweg (52.338720, 4.821674).
        let at = p.s[i] + dir * HOLE_CARRY_PAD_M;
        if (i !== e && p.landing?.[e ? 1 : 0] && below) for (let j = i + dir; j >= 0 && j < n && Math.abs(p.s[j] - p.s[i]) <= HOLE_CARRY_PAD_M + 0.5; j += dir) {
          const u = p.x[j] - dy / l * cols[c], v = p.y[j] + dx / l * cols[c];
          if (!below(u, v, j)) continue;
          // Under the deck it is a path of its own, right behind the edge; beside it the bridge's own road, low on the measured ground.
          if (onDeck(u, v)) { at = exact(); (dir > 0 ? edgeLo : edgeHi)[c] = 1; } else at = dir > 0 ? Math.min(at, p.s[j - dir]) : Math.max(at, p.s[j - dir]);
          break;
        }
        if (dir > 0) lo[c] = at - HOLE_CARRY_PAD_M; else hi[c] = at + HOLE_CARRY_PAD_M;
      } break; }
    // On the stretch to a declared line nothing ends the walk: the road's edge lanes cross a verge there, and gave up before the deck (52.351578, 4.767777).
    if (road(x, y, i) || Math.abs(p.s[i] - p.s[e]) < (p.landing?.[e ? 1 : 0] ?? 0) || (ownFoot?.(x, y, e ? 1 : 0) && strip())) gap = 0;
    else if (++gap > END_CARRY_GAP) { if (p.landing?.[e ? 1 : 0]) (dir > 0 ? endLo : endHi)[c] = p.s[i - dir * gap]; break; }
  }
  if (!any) return undefined;
  // A lane with a hole in its survey goes with the lanes on both sides of it.
  for (const [v, none, less] of [[lo, -Infinity, Math.min], [hi, Infinity, Math.max]] as const) for (let c = 0; c < v.length; c++) {
    if (v[c] !== none) continue;
    let b = c; while (b < v.length && v[b] === none) b++;
    if (c > 0 && b < v.length && b - c <= END_CARRY_LANES) v.fill(less(v[c - 1], v[b]), c, b);
    c = b;
  }
  // The road's edge may lie in a lane whose middle has no road: that part goes with the lane beside it, or a corner of the road fell to the street (52.398421, 4.947848).
  const partLo = new Float64Array(cols.length), partHi = new Float64Array(cols.length);
  for (const [v, none, part, dir] of [[lo, -Infinity, partLo, 1], [hi, Infinity, partHi, -1]] as const) for (let c = 0; c < cols.length; c++) for (const to of [1, -1]) {
    const from = c + to; if (v[c] !== none || !(from >= 0 && from < cols.length) || v[from] === none) continue;
    const end = v[from] + dir * HOLE_CARRY_PAD_M; let wide = 0;
    for (let i = 0; i < n; i++) {
      if ((end - p.s[i]) * dir < 0 || (end - p.s[i]) * dir > EDGE_PART_M) continue;
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = p.x[b] - p.x[a], dy = p.y[b] - p.y[a], l = Math.hypot(dx, dy) || 1;
      for (let o = 0.9; o > wide; o -= 0.1) { const q = cols[from] - to * o; const x = p.x[i] - dy / l * q, y = p.y[i] + dx / l * q; if (road(x, y, i) && paved(x, y)) wide = o; }
    }
    if (wide) part[c] = to * Math.min(1, wide + 0.1);
  }
  // A lane that never met the deck keeps the deck's level up to where its road ends.
  for (let c = 0; c < cols.length; c++) { if (lo[c] === -Infinity) lo[c] = endLo[c]; if (hi[c] === Infinity) hi[c] = endHi[c]; }
  return { cols, lo, hi, edgeLo, edgeHi, partLo, partHi };
}
/** Nobody walks under a deck this low, metres. A footway that is up at the deck's level at its line, within LEVEL_AT_LINE_M, does not pass below either, down to LEVEL_DOWN_M. */
export const WALK_UNDER_M = 2, LEVEL_AT_LINE_M = 0.5, LEVEL_DOWN_M = 3.5;
/** The surveyed footways at a deck's end line, a sample each half metre across it. `foot`: the footway on the ground at a point, or -1. */
export function footwaysAtEnd(p: Pick<DeckProfile, 'x' | 'y' | 's' | 'halfWidth' | 'edges'>, end: 0 | 1, foot: (x: number, y: number) => number): Set<number> {
  const n = p.s.length, e = end ? n - 1 : 0, j = end ? n - 2 : 1, out = new Set<number>(), dx = (p.x[e] - p.x[j]) * (end ? 1 : -1), dy = (p.y[e] - p.y[j]) * (end ? 1 : -1), l = Math.hypot(dx, dy) || 1;
  const left = Math.max(p.halfWidth[e], p.edges?.left[e] ?? 0), right = Math.max(p.halfWidth[e], p.edges?.right[e] ?? 0);
  for (let c = -right; c <= left; c += 0.5) { const k = foot(p.x[e] - dy / l * c, p.y[e] + dx / l * c); if (k >= 0) out.add(k); }
  return out;
}
/** Stations of the road line where a crosser line crosses it at more than HOLE_CARRY_CROSS_ANGLE (sine). */
export function holeCrossStations(p: Pick<DeckProfile, 'x' | 'y' | 's'>, crossers: readonly (readonly (readonly [number, number])[])[]): number[] {
  const out: number[] = [], n = p.s.length;
  for (const line of crossers) for (let j = 0; j + 1 < line.length; j++) {
    const [cx, cy] = line[j], [dx, dy] = line[j + 1], ex = dx - cx, ey = dy - cy, el = Math.hypot(ex, ey);
    if (el < 1e-9) continue;
    const x0 = Math.min(cx, dx) - 1e-3, y0 = Math.min(cy, dy) - 1e-3, x1 = Math.max(cx, dx) + 1e-3, y1 = Math.max(cy, dy) + 1e-3;
    for (let i = 0; i + 1 < n; i++) {
      const px = p.x[i], qx = p.x[i + 1], py = p.y[i], qy = p.y[i + 1];
      if ((px < x0 && qx < x0) || (px > x1 && qx > x1) || (py < y0 && qy < y0) || (py > y1 && qy > y1)) continue;
      const ax = p.x[i], ay = p.y[i], rx = p.x[i + 1] - ax, ry = p.y[i + 1] - ay, rl = Math.hypot(rx, ry), den = rx * ey - ry * ex;
      if (rl < 1e-9 || Math.abs(den) / (rl * el) < HOLE_CARRY_CROSS_ANGLE) continue;
      const t = ((cx - ax) * ey - (cy - ay) * ex) / den, u = ((cx - ax) * ry - (cy - ay) * rx) / den;
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1) out.push(p.s[i] + t * (p.s[i + 1] - p.s[i]));
    }
  }
  return out;
}
export function holeCarry(p: Pick<DeckProfile, 'x' | 'y' | 's' | 'halfWidth' | 'edges' | 'deck' | 'under' | 'water'>, groundRoad: (x: number, y: number) => boolean, crossers: readonly (readonly (readonly [number, number])[])[] = [], approaches = false, empty?: (x: number, y: number) => boolean): HoleCarry | undefined {
  if (!p.under?.length) return undefined;
  const n = p.s.length;
  let reach = 0;
  for (let i = 0; i < n; i++) reach = Math.max(reach, p.halfWidth[i], p.edges ? Math.max(p.edges.left[i], p.edges.right[i]) : 0);
  const m = Math.floor(reach / HOLE_CARRY_COL_M), cols = new Float64Array(2 * m + 1), lo = new Float64Array(2 * m + 1).fill(-Infinity), hi = new Float64Array(2 * m + 1).fill(Infinity);
  for (let c = 0; c <= 2 * m; c++) cols[c] = (c - m) * HOLE_CARRY_COL_M;
  const at = (i: number, t: number): [number, number] => {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = p.x[b] - p.x[a], dy = p.y[b] - p.y[a], l = Math.hypot(dx, dy) || 1;
    return [p.x[i] - dy / l * t, p.y[i] + dx / l * t];
  };
  let any = false;
  const crossStations = crossers.length ? holeCrossStations(p, crossers) : [];
  for (const [a, b] of p.under) {
    // A hole range runs from its land end to the water (wayDecks.ts runs: [lo, first] before it, [last, hi] after it).
    const fromStart = p.water ? Math.abs(b - p.water[0]) < 1 : Math.abs(a - p.deck[0]) < 1, fromEnd = (approaches || !fromStart) && (p.water ? Math.abs(a - p.water[1]) < 1 : Math.abs(b - p.deck[1]) < 1);
    // `approaches`: a range over the whole stretch (a registered deck) has an approach at both ends, each walked from its own.
    for (const start of [true, false]) {
      if (!(start ? fromStart : fromEnd)) continue;
      const idx: number[] = [];
      for (let i = 0; i < n; i++) if (p.s[i] >= a - 1e-6 && p.s[i] <= b + 1e-6) idx.push(i);
      if (!start) idx.reverse();
      // Only where the deck's road line itself is still ground-level survey at the deck end (the bridge's survey starts
      // inside the range): a deck whose road is deck-level from its end (Lelylaan 7382981) carries nothing at ground level.
      if (!idx.length || !groundRoad(p.x[idx[0]], p.y[idx[0]])) continue;
      // A street crossing under the deck in this range: the carry stops HOLE_CARRY_CROSS_M short of it.
      const cross = crossStations.filter(v => v >= a - HOLE_CARRY_CROSS_M && v <= b + HOLE_CARRY_CROSS_M);
      let stop = start ? Math.min(Infinity, ...cross) - HOLE_CARRY_CROSS_M : Math.max(-Infinity, ...cross) + HOLE_CARRY_CROSS_M;
      // `approaches`: where the road line leaves the ground-level survey before that street, the approach is a piece of
      // its own up to there: stopped short of its end it dived to the street under the deck top (Ringweg-Zuid 7381715: 2 m
      // of bare deck across the carriageway at both abutments).
      if (approaches && cross.length) {
        const k = idx.findIndex(i => !groundRoad(p.x[i], p.y[i])), ends = k > 0 ? p.s[idx[k - 1]] : NaN;
        if (start ? ends > stop && ends < Math.min(...cross) : ends < stop && ends > Math.max(...cross)) stop = ends;
      }
      for (let c = 0; c < cols.length; c++) {
        let last = -1, gapFrom = -1;
        for (let k = 0; k < idx.length; k++) {
          const i = idx[k];
          if (start ? p.s[i] > stop : p.s[i] < stop) break;
          if (groundRoad(...at(i, cols[c]))) { last = k; gapFrom = -1; continue; }
          // `empty` (a deck with an open bank): nothing surveyed there, so no street to lift by walking on across it.
          if (empty?.(...at(i, cols[c]))) continue;
          if (last < 0) break;
          if (gapFrom < 0) gapFrom = k;
          if (Math.abs(p.s[i] - p.s[idx[gapFrom]]) > HOLE_CARRY_GAP_M) break;
        }
        if (last < 0) continue;
        any = true;
        const sReach = p.s[idx[last]];
        if (start) lo[c] = Math.max(lo[c], sReach); else hi[c] = Math.min(hi[c], sReach);
      }
    }
  }
  return any ? { cols, lo, hi } : undefined;
}

/**
 * A registered deck's approaches (2026-12-22, Ringweg-Zuid slip 7381715): at a station whose road line is ground-level survey
 * the deck only lifts the road that runs up to it. Drawn at the way's own width, its top showed as a grey strip 1-3 m
 * wide over the verge, and where the survey's carriageway is wider than the way (14 m there) the rest of it fell off
 * the lift, down to the street. Each side of such a station takes the deck's edge at the nearest station that is on the
 * structure (`edges`: the lift), and the drawn deck stops where the paving does (`caps`; gaps up to EDGE_GAP_M). `stop`: another
 * deck's half. Null when the deck has no station on the structure, or no approach.
 */
export function approachSides(p: Pick<DeckProfile, 'x' | 'y' | 's' | 'halfWidth' | 'edges' | 'deck'>, onDeckPoly: (x: number, y: number) => boolean, paved: (x: number, y: number) => boolean, stop: (x: number, y: number) => boolean = () => false): { edges: { left: Float64Array; right: Float64Array }; caps: { left: Float64Array; right: Float64Array } } | null {
  const n = p.x.length, copy = () => ({ left: Float64Array.from(p.edges?.left ?? p.halfWidth), right: Float64Array.from(p.edges?.right ?? p.halfWidth) });
  const edges = copy(), caps = copy(), on: number[] = [], approach: number[] = [];
  for (let i = 0; i < n; i++) if (p.s[i] >= p.deck[0] && p.s[i] <= p.deck[1]) { if (onDeckPoly(p.x[i], p.y[i])) on.push(i); else if (paved(p.x[i], p.y[i])) approach.push(i); }
  if (!on.length || !approach.length) return null;
  for (const i of approach) {
    const near = on.reduce((m, j) => (Math.abs(j - i) < Math.abs(m - i) ? j : m)), a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = p.x[b] - p.x[a], dy = p.y[b] - p.y[a], l = Math.hypot(dx, dy) || 1;
    for (const side of ['left', 'right'] as const) {
      const sg = side === 'left' ? 1 : -1, reach = Math.max(edges[side][i], p.edges?.[side][near] ?? 0);
      let last = 0;
      for (let t = EDGE_STEP_M; t <= reach + 1e-9 && t - last <= EDGE_GAP_M; t += EDGE_STEP_M) {
        const x = p.x[i] - dy / l * sg * t, y = p.y[i] + dx / l * sg * t;
        if (t > p.halfWidth[i] && stop(x, y)) break;
        if (paved(x, y)) last = t;
      }
      caps[side][i] = Math.min(reach, last + EDGE_STEP_M / 2);
      edges[side][i] = Math.max(edges[side][i], caps[side][i]);
    }
  }
  return { edges, caps };
}

/**
 * Survey caps (lane fb-bridges 2026-11-13, user notes 8b91c88c "is this extra extrusion real?" at the Rijckerbrug BRU0167
 * and c5313f12 "weird protrusion?" at the Machineslootbrug BRU0358): the elevation profile's road half-width ran 11.9 m
 * and 14.1 m each side of an off-centre road line, while the survey's deck-level polygons stop 6 m and 8.5 m out on the
 * right; past them the survey has nothing (open water). The kit and the deck top drew the extra 5-6 m as a grey slab
 * sloping with the deck over the canal, its brick face and parapet standing in the water beside the real railing.
 *
 * Per station over the deck span and per side: walk out from the road line (EDGE_STEP_M steps, gaps up to EDGE_GAP_M) to
 * the last deck-level point; where that lies more than CAP_MIN_M inside `halfWidth` and the survey has no polygon at all
 * (`surveyed` false) for CAP_OPEN_M past it, the side is capped at the last hit plus EDGE_STEP_M; a station as short
 * whose outside meets the quay survey takes a capped station's cap within CAP_FILL_M. Stations take the widest cap
 * within EDGE_SPREAD_M along the deck. Uncapped stations are Infinity. Null when nothing is capped (every
 * other deck: byte-identical).
 */
export const CAP_MIN_M = 2, CAP_OPEN_M = 2, CAP_FILL_M = 2.5;
/**
 * `smooth` (lane F1b 2026-11-14; BRU0407, 0831, 0415, 0664, 1696, 2114, 0299, 0388): the caps follow the survey polygon
 * station by station, so a lamp pier's bay in the deck polygon (BRU0407: 9.0 m, 10.5 m over 2.5 m, 9.0 m) or a capped
 * stretch of a couple of metres at a slanted corner (BRU0299: 9.5 m against the 11 m half-width over 2 m) stepped the
 * parapet out and back across the deck: 1.5-3 m "turns". Each side's caps take the median over CAP_SMOOTH_M either side
 * along the deck span (an uncapped station counts as Infinity), so a bay or a capped run shorter than CAP_SMOOTH_M goes
 * and the railing runs straight on the capped edge. On a side with caps, the stations the survey's deck polygon
 * reaches to within CAP_MIN_M of the half-width follow its edge too (BRU0415: a polygon cut at a slant runs from 14.4 m
 * to 12.5 m; the cap alone stepped there). Where a capped run still begins or ends mid-span (BRU0831: 3.5 to 2.0 m) the
 * cap eases in at CAP_TAPER metres across per metre along, from the capped side (the lower envelope: never wider than
 * a cap), so the railing bends along the narrowing instead of turning across it.
 * Off: `?capSmooth=0` (the before).
 */
export const CAP_SMOOTH_M = 3, CAP_TAPER = 0.5;
export function surveyDeckCaps(p: Pick<DeckProfile, 'x' | 'y' | 's' | 'halfWidth' | 'deck'>, onDeckPoly: (x: number, y: number) => boolean, surveyed: (x: number, y: number) => boolean, smooth = false): { left: Float64Array; right: Float64Array } | null {
  const n = p.s.length, raw = [new Float64Array(n).fill(Infinity), new Float64Array(n).fill(Infinity)], short = [new Float64Array(n).fill(Infinity), new Float64Array(n).fill(Infinity)];
  // capSmooth: the survey's edge where it lies within CAP_MIN_M inside the half-width (not capped on its own).
  const near = [new Float64Array(n).fill(Infinity), new Float64Array(n).fill(Infinity)];
  let any = false;
  for (let i = 0; i < n; i++) {
    if (p.s[i] < p.deck[0] || p.s[i] > p.deck[1]) continue;
    const hw = p.halfWidth[i], a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = p.x[b] - p.x[a], dy = p.y[b] - p.y[a], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    for (const side of [0, 1] as const) {
      const sg = side === 0 ? 1 : -1;
      let last = -1;
      for (let t = 0; t <= hw + 1e-9 && t - Math.max(0, last) <= EDGE_GAP_M; t += EDGE_STEP_M) if (onDeckPoly(p.x[i] + nx * sg * t, p.y[i] + ny * sg * t)) last = t;
      // No deck polygon near the road line (an end station on the quay survey): short, any neighbour's cap holds.
      if (last < 0) { short[side][i] = 0; continue; }
      if (hw - last <= CAP_MIN_M) { if (smooth && last + EDGE_STEP_M < hw) near[side][i] = last + EDGE_STEP_M; continue; }
      // Deck-level survey farther out within the half-width (a second carriageway's bridge across a gap of water, BRU0420):
      // the profile spans both; no cap.
      let farther = false;
      for (let t = last + EDGE_GAP_M + EDGE_STEP_M; t <= hw + 1e-9 && !farther; t += EDGE_STEP_M) farther = onDeckPoly(p.x[i] + nx * sg * t, p.y[i] + ny * sg * t);
      if (farther) continue;
      short[side][i] = last + EDGE_STEP_M;
      let open = true;
      for (let t = last + EDGE_STEP_M; t <= last + CAP_OPEN_M + 1e-9 && open; t += EDGE_STEP_M) open = !surveyed(p.x[i] + nx * sg * t, p.y[i] + ny * sg * t);
      if (open) { raw[side][i] = last + EDGE_STEP_M; any = true; }
    }
  }
  if (!any) return null;
  // A station as short whose outside meets the quay's survey (the span's last metres) takes the cap of a capped station
  // within CAP_FILL_M along the deck: the slab's corner over the quay goes with the slab.
  for (const side of [0, 1] as const) {
    const fill = Float64Array.from(raw[side]);
    for (let i = 0; i < n; i++) {
      if (raw[side][i] !== Infinity || short[side][i] === Infinity) continue;
      for (let j = 0; j < n; j++) if (raw[side][j] !== Infinity && Math.abs(p.s[j] - p.s[i]) <= CAP_FILL_M) fill[i] = Math.min(fill[i], Math.max(short[side][i], raw[side][j]));
    }
    raw[side] = fill;
  }
  // capSmooth: on a side with caps the uncapped stations follow the survey's edge where it lies inside the half-width
  // (BRU0415: a deck polygon cut at a slant, 14.4 m to 12.5 m), then the median over CAP_SMOOTH_M either side along the
  // span, before the spread below (which would widen a bay).
  if (smooth) for (const side of [0, 1] as const) {
    if (raw[side].some(v => v !== Infinity)) for (let i = 0; i < n; i++) raw[side][i] = Math.min(raw[side][i], near[side][i]);
    const src = raw[side], res = Float64Array.from(src);
    for (let i = 0; i < n; i++) {
      if (p.s[i] < p.deck[0] || p.s[i] > p.deck[1]) continue;
      const win: number[] = [];
      for (let j = 0; j < n; j++) if (p.s[j] >= p.deck[0] && p.s[j] <= p.deck[1] && Math.abs(p.s[j] - p.s[i]) <= CAP_SMOOTH_M + 1e-9) win.push(src[j]);
      win.sort((a, b) => a - b);
      res[i] = win[win.length >> 1];
    }
    raw[side] = res;
  }
  if (smooth && raw.every(r => r.every(v => v === Infinity))) return null;
  const out = [new Float64Array(n), new Float64Array(n)];
  for (const side of [0, 1] as const) for (let i = 0; i < n; i++) {
    let v = raw[side][i];
    if (v !== Infinity) {
      for (let j = i - 1; j >= 0 && p.s[i] - p.s[j] <= EDGE_SPREAD_M; j--) if (p.s[j] >= p.deck[0]) v = Math.max(v, raw[side][j]);
      for (let j = i + 1; j < n && p.s[j] - p.s[i] <= EDGE_SPREAD_M; j++) if (p.s[j] <= p.deck[1]) v = Math.max(v, raw[side][j]);
    }
    out[side][i] = v;
  }
  if (!smooth) return { left: out[0], right: out[1] };
  // The taper: each span station takes the lowest cap + CAP_TAPER × the distance along the deck to it.
  for (const side of [0, 1] as const) {
    const res = out[side], tapered = Float64Array.from(res);
    for (let i = 0; i < n; i++) {
      if (p.s[i] < p.deck[0] || p.s[i] > p.deck[1]) continue;
      for (let j = 0; j < n; j++) if (res[j] !== Infinity && p.s[j] >= p.deck[0] && p.s[j] <= p.deck[1]) tapered[i] = Math.min(tapered[i], res[j] + CAP_TAPER * Math.abs(p.s[j] - p.s[i]));
    }
    out[side] = tapered;
  }
  return { left: out[0], right: out[1] };
}

/** A deck profile's box grown to its edges (DeckProfile.edges). */
export function edgesBox(p: Pick<DeckProfile, 'bbox' | 'halfWidth'>, edges: { left: Float64Array; right: Float64Array }): [number, number, number, number] {
  let r = 0;
  for (let i = 0; i < edges.left.length; i++) r = Math.max(r, edges.left[i] - p.halfWidth[i], edges.right[i] - p.halfWidth[i]);
  const [x0, y0, x1, y1] = p.bbox;
  return [x0 - r, y0 - r, x1 + r, y1 + r];
}
