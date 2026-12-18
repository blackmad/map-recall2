// Undeclared steps (Lane 0 A1, 2026-12-18; pure, Node-only, no runtime import).
//
// The ground audit (groundAudit.ts) measures layers fighting in plan. It ranked David's reported places 500th to
// 9,000th: what he reports ("broken terrain", "the ground looks broken") is a step in the ground he can see from the
// saddle. This measures that.
//
// An undeclared step is
//   - an edge: a surface layer's boundary edge whose neighbour just outside it (PROBE_M off the edge, any surface layer
//     or the water) stands STEP_M or more lower, with no declared structure within DECLARED_REACH_M; or
//   - a steep face: a surface triangle steeper than steepDeg (60°) rising stepM or more, or a paved one (PAVED_LAYERS)
//     steeper than rampDeg (15°) rising rampMinRiseM or more, with no declared structure within declaredReachM of its
//     centroid;
// that is not a declared kerb, quay, wall, abutment, portal, deck fascia or step strip. The cell build already tags
// those by layer: kerb faces are `kerb`; quay walls `quay`; bridge bodies, abutments, deck fascias, rail viaduct walls,
// tunnel walls and portals, platforms are `deckBody` (groundCell.ts). Ground v2's step strips (GRD2 group kind 1) come
// in through `declaredTriangles`, a side channel: the drawing is not touched.
//
// Each step is reported once, from its upper side (the lower side's probe finds the surface above and is skipped).
// A probe that finds no surface (a building, the cell's edge) is not a step. An edge whose lower neighbour is the water
// is a bank without a quay wall: counted apart (bankM), not in the riser area (it ranked every IJ bank above David's
// places, and the quay walls have their own owner), except within deckNearM of a deck, where it is a deck end over the
// water. Ranking: STEPS.tileM tiles by riser area, as the ground audit ranks its tiles. Units: metres and m² in the game frame.

import type { BuiltCell, GroundLayer, PackedMesh } from './groundCell.js';
import { sourceOfCode } from './sourceTrace.js';

export const STEPS = { stepM: 0.15, steepDeg: 60, probeM: 0.1, declaredReachM: 0.3, sampleM: 0.5, maxGapM: 30, binM: 2, spotM: 25, riserCapM: 3, deckNearM: 15, rampDeg: 15, rampMinRiseM: 0.05, tileM: 125 } as const;
/** Height bins, metres: [lo, hi). */
export const STEP_BINS = [[0.15, 0.5], [0.5, 1], [1, 3], [3, Infinity]] as const;
export const BIN_NAMES = ['0.15-0.5', '0.5-1', '1-3', '>3'] as const;

/** Layers that are a declared vertical: a step at or beside them is meant. */
export const DECLARED_LAYERS: readonly GroundLayer[] = ['kerb', 'quay', 'deckBody'];
/**
 * Paved layers: a rider's surface, never steeper than a bridge ramp (Amsterdam's steepest canal bridges are 7–8°). A
 * paved face steeper than STEPS.rampDeg is a step to the eye ("the pavement ramp onto the bridge breaks into a step":
 * at David's bridge places the measure first missed, the defect is paving and klinker at 15–60°, not a vertical).
 */
export const PAVED_LAYERS: readonly GroundLayer[] = ['asphalt', 'klinker', 'brick', 'cycle', 'paving', 'gravel', 'square', 'parking', 'deckTop'];
/** Overlays and objects: neither a surface nor a declared step (they sit on a surface or stand on it; track is the rails' steel). */
export const IGNORED_LAYERS: readonly GroundLayer[] = ['paint', 'tram', 'track', 'bollard', 'furniture', 'hedge'];
/** Water: a neighbour (a road edge 1.7 m over the canal without a quay is a step) but never a step's upper side. */
const NEIGHBOUR_ONLY: readonly GroundLayer[] = ['water'];

/**
 * Fault classes (David's deck sheet review, 2026-12-18), assigned per offending edge or face from the build around it:
 *   a-sawtooth      carriageway (asphalt, klinker, brick) within 10 m of a road deck top, no rail within 40 m: teeth
 *                   along a deck end where carriageways meet a deck over a motorway
 *   b-under-rail    under a deck top (2 m or more above) with rail within 20 m, or a rail bed step within 30 m of a deck:
 *                   shards and folds around the path under a rail bridge, smeared ballast
 *   c-slope-paving  a sloped face of paving or ground within 3 m of a deck body (an abutment wall): crumpled embankment
 *   d-deck-joint    a paved-to-paved step with a deck top on one side: slabs that do not line up across a deck end
 *   e-ragged-end    as a-sawtooth with rail within 40 m: the end of a road deck over a railway meeting its approach
 *   other           the rest
 * Ridden steps (paved to paved, or a paved face too steep to ride) that none of a-e names are sorted further (frames of the
 * worst 40 tiles, 2026-12-18; artifacts/ground-steps/contact):
 *   f-quay-slope    within 3 m of a quay wall or the water: the paving's lip sloping into the canal (real geometry, a quay edge)
 *   g-kerb-ramp     within 1 m of a kerb: a kerb or dropped kerb drawn as a paved slope (mostly real)
 *   h-paved-seam    a paved-to-paved edge step: slabs or carriageway pieces at different heights, no wall (a drawing seam)
 *   i-deck-approach within 10 m of a deck top, not a-e: an approach ramp or the slope beside a deck end (real, rough)
 *   j-cut-fill-slope  a paved face rising 1 m or more away from all of those: a road or path polygon draped over an embankment
 *                   or cutting (A10 ramps, rail cuttings): the road is drawn up the slope (artifact of the polygon, the slope is real)
 *   k-shallow-slope a paved face of 15-60° rising under 1 m: DTM relief under paving, berms, driveway ramps (mixed; small risers)
 */
export const STEP_CLASSES = ['a-sawtooth', 'b-under-rail', 'c-slope-paving', 'd-deck-joint', 'e-ragged-end', 'f-quay-slope', 'g-kerb-ramp', 'h-paved-seam', 'i-deck-approach', 'j-cut-fill-slope', 'k-shallow-slope', 'other'] as const;
export type StepClass = (typeof STEP_CLASSES)[number];
const CARRIAGEWAY: readonly GroundLayer[] = ['asphalt', 'klinker', 'brick'];
const SLOPE_GROUND: readonly GroundLayer[] = ['paving', 'land', 'lawn', 'park', 'garden', 'shrub', 'bare', 'cycle'];
export interface StepContext { kind: 'edge' | 'steep'; layer: GroundLayer; lower: string; /** deck top within 10 m */ nearDeckTop: boolean; /** deck top 2 m or more above */ underDeck: boolean; /** ballast or track within 20 / 30 / 40 m */ rail20: boolean; rail40: boolean; /** deck body within 3 m */ nearAbutment: boolean; nearDeck30: boolean; /** Optional (older callers): the step's height, metres; distance to a quay / kerb / water triangle (capped 10); deck top within 10 m */ gapM?: number; quayM?: number; kerbM?: number; waterM?: number; deckM?: number }
export function stepClass(c: StepContext): StepClass {
  const paved = (l: string) => PAVED_LAYERS.includes(l as GroundLayer);
  if (c.kind === 'edge' && paved(c.layer) && paved(c.lower) && (c.layer === 'deckTop' || c.lower === 'deckTop')) return 'd-deck-joint';
  if ((c.underDeck && c.rail20) || (c.layer === 'ballast' && c.nearDeck30)) return 'b-under-rail';
  if (CARRIAGEWAY.includes(c.layer) && c.nearDeckTop && !c.underDeck) return c.rail40 ? 'e-ragged-end' : 'a-sawtooth';
  if (c.kind === 'steep' && c.nearAbutment && SLOPE_GROUND.includes(c.layer)) return 'c-slope-paving';
  const ridden = paved(c.layer) && (c.kind === 'steep' || paved(c.lower));
  if (!ridden || c.gapM === undefined) return 'other';
  if (c.kind === 'edge') return 'h-paved-seam';
  if ((c.quayM ?? 99) <= 3 || (c.waterM ?? 99) <= 3) return 'f-quay-slope';
  if ((c.kerbM ?? 99) <= 1) return 'g-kerb-ramp';
  if ((c.deckM ?? 99) <= 10) return 'i-deck-approach';
  return c.gapM >= 1 ? 'j-cut-fill-slope' : 'k-shallow-slope';
}

export interface StepSpot { x: number; y: number; /** Riser area, m² (edge metres × gap capped at riserCapM, plus steep face m²). */ riserM2: number; edgeM: number; steepM2: number; worstGapM: number; layer: string; /** Bank riser m² (edges over the water × gap, capped), not in riserM2. */ bankM2: number; /** Of riserM2, across the ridden surface (StepTally.riddenM2). */ riddenM2: number; /** Riser m² per fault class (STEP_CLASSES). */ byClass: Partial<Record<StepClass, number>>; /** Of bankM2, within deckNearM of a deck. */ bankDeckM2: number; /** Riser m² within deckNearM of a deck (deckTop / deckBody): bridge and viaduct ends. */ nearDeckM2: number }
export interface StepTally { edgeM: number[]; steepM2: number[]; /** Edge metres over the water (a bank without a quay wall): reported, not in the riser area (the quay walls' owner). */ bankM: number; /** Of riserM2: steps across the ridden surface (paved to paved, or a paved face too steep to ride). */ riddenM2: number; /** Σ edge m × min(gap, riserCapM) + steep m²: the riser area a rider sees. */ riserM2: number }
export interface StepResult {
  total: StepTally;
  byLayer: Record<string, StepTally>;
  /** Riser m² per "upper>lower" layer pair of the edges ("layer>steep" for faces): what the step is between. */
  pairs: Record<string, number>;
  /** Per STEPS.spotM bin (x, y its centre), riser area: for ranking places and the worst spots. */
  spots: StepSpot[];
  /** Per fault class: riser m², items, and riser m² by the source that drew the offending triangle (sourceTrace.ts; 'untraced' without sources). */
  classes: Record<string, { riserM2: number; n: number; bySource: Record<string, number> }>;
  /** Triangles and boundary edges looked at. */
  triangles: number; edges: number;
}

export interface StepInput {
  cell: Pick<BuiltCell, 'rect' | 'layers'>;
  /** Extra declared triangles (ground v2 step strips): per layer, triangle indices into that layer's mesh. */
  declaredTriangles?: Partial<Record<GroundLayer, Set<number>>>;
  /** BuiltCell.sources (setSourceTracing on): per layer, a source code per triangle. */
  sources?: BuiltCell['sources'];
  /** Only count steps whose point lies inside (default: the cell rect). */
  inside?: (x: number, y: number) => boolean;
  /** Diagnostics: called once per counted step item (not banks) with its context; the measure is unchanged by it. */
  onItem?: (it: StepItem) => void;
}
/** One counted step item, for diagnostics (undeclared-steps-unclassed.ts). Distances are to the nearest declared / water triangle, capped. */
export interface StepItem { x: number; y: number; kind: 'edge' | 'steep'; layer: string; lower: string; riserM2: number; gapM: number; cls: StepClass; ridden: boolean; quayM: number; kerbM: number; waterM: number; deckM: number }

const emptyTally = (): StepTally => ({ edgeM: STEP_BINS.map(() => 0), steepM2: STEP_BINS.map(() => 0), bankM: 0, riddenM2: 0, riserM2: 0 });
export const binOf = (h: number): number => { for (let i = 0; i < STEP_BINS.length; i++) if (h >= STEP_BINS[i][0] && h < STEP_BINS[i][1]) return i; return -1; };
export const tallyEdgeM = (t: StepTally): number => t.edgeM.reduce((s, v) => s + v, 0);
export const tallySteepM2 = (t: StepTally): number => t.steepM2.reduce((s, v) => s + v, 0);

/** A uniform grid of triangle ids (CSR) over a set of meshes, for point queries. */
class TriGrid {
  readonly x0: number; readonly y0: number; readonly nx: number; readonly ny: number; readonly bin: number;
  start!: Uint32Array; items!: Uint32Array;
  /** Flat triangle store: 9 floats per triangle. */
  readonly tri: Float32Array;
  constructor(tris: Float32Array, rect: readonly number[], bin: number, pad: number) {
    this.tri = tris; this.bin = bin;
    this.x0 = rect[0] - pad; this.y0 = rect[1] - pad;
    this.nx = Math.max(1, Math.ceil((rect[2] - rect[0] + 2 * pad) / bin)); this.ny = Math.max(1, Math.ceil((rect[3] - rect[1] + 2 * pad) / bin));
    const n = tris.length / 9, count = new Uint32Array(this.nx * this.ny + 1);
    const range = (t: number, f: (k: number) => void) => {
      const o = t * 9, xs = [tris[o], tris[o + 3], tris[o + 6]], ys = [tris[o + 1], tris[o + 4], tris[o + 7]];
      const i0 = Math.max(0, Math.floor((Math.min(...xs) - this.x0) / bin)), i1 = Math.min(this.nx - 1, Math.floor((Math.max(...xs) - this.x0) / bin));
      const j0 = Math.max(0, Math.floor((Math.min(...ys) - this.y0) / bin)), j1 = Math.min(this.ny - 1, Math.floor((Math.max(...ys) - this.y0) / bin));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(j * this.nx + i);
    };
    for (let t = 0; t < n; t++) range(t, k => count[k + 1]++);
    for (let k = 0; k < this.nx * this.ny; k++) count[k + 1] += count[k];
    this.start = count; this.items = new Uint32Array(count[this.nx * this.ny]);
    const fill = count.slice(0, -1);
    for (let t = 0; t < n; t++) range(t, k => { this.items[fill[k]++] = t; });
  }
  /** Triangle ids in the bins a disc of radius r about (x, y) touches. */
  each(x: number, y: number, r: number, f: (t: number) => boolean | void): void {
    const i0 = Math.max(0, Math.floor((x - r - this.x0) / this.bin)), i1 = Math.min(this.nx - 1, Math.floor((x + r - this.x0) / this.bin));
    const j0 = Math.max(0, Math.floor((y - r - this.y0) / this.bin)), j1 = Math.min(this.ny - 1, Math.floor((y + r - this.y0) / this.bin));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * this.nx + i; for (let q = this.start[k]; q < this.start[k + 1]; q++) if (f(this.items[q]) === true) return; }
  }
}

/** z of triangle t at (x, y) if (x, y) lies in its plan (and the plan is not degenerate); NaN otherwise. */
function zAt(tri: Float32Array, t: number, x: number, y: number): number {
  const o = t * 9, ax = tri[o], ay = tri[o + 1], bx = tri[o + 3], by = tri[o + 4], cx = tri[o + 6], cy = tri[o + 7];
  const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
  if (Math.abs(d) < 1e-6) return NaN;
  const l1 = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d, l2 = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d, l3 = 1 - l1 - l2;
  if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) return NaN;
  return l1 * tri[o + 2] + l2 * tri[o + 5] + l3 * tri[o + 8];
}
const segDist2 = (px: number, py: number, ax: number, ay: number, bx: number, by: number) => {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)) : 0;
  return (ax + t * dx - px) ** 2 + (ay + t * dy - py) ** 2;
};
/** Is (x, y) within r of triangle t's plan? */
function nearTri(tri: Float32Array, t: number, x: number, y: number, r: number): boolean {
  const o = t * 9, r2 = r * r;
  const ax = tri[o], ay = tri[o + 1], bx = tri[o + 3], by = tri[o + 4], cx = tri[o + 6], cy = tri[o + 7];
  const s1 = (bx - ax) * (y - ay) - (by - ay) * (x - ax), s2 = (cx - bx) * (y - by) - (cy - by) * (x - bx), s3 = (ax - cx) * (y - cy) - (ay - cy) * (x - cx);
  if ((s1 >= 0 && s2 >= 0 && s3 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0)) return true;
  return segDist2(x, y, ax, ay, bx, by) <= r2 || segDist2(x, y, bx, by, cx, cy) <= r2 || segDist2(x, y, cx, cy, ax, ay) <= r2;
}

const flatten = (meshes: { m: PackedMesh; skip?: Set<number> }[], only?: Set<number>[]): Float32Array => {
  let n = 0;
  meshes.forEach((e, k) => { const T = e.m.indices.length / 3; for (let t = 0; t < T; t++) if (only ? only[k].has(t) : !e.skip?.has(t)) n++; });
  const out = new Float32Array(n * 9); let w = 0;
  meshes.forEach((e, k) => {
    const p = e.m.positions, ix = e.m.indices, T = ix.length / 3;
    for (let t = 0; t < T; t++) {
      if (only ? !only[k].has(t) : e.skip?.has(t)) continue;
      for (let v = 0; v < 3; v++) { const a = ix[3 * t + v] * 3; out[w++] = p[a]; out[w++] = p[a + 1]; out[w++] = p[a + 2]; }
    }
  });
  return out;
};

/** Measure one built cell. */
export function undeclaredSteps(input: StepInput): StepResult {
  const { cell } = input, rect = cell.rect;
  const inside = input.inside ?? ((x: number, y: number) => x >= rect[0] && x < rect[2] && y >= rect[1] && y < rect[3]);
  const extra = input.declaredTriangles ?? {};
  const layers = Object.entries(cell.layers).filter(([, m]) => !!m && m.indices.length) as [GroundLayer, PackedMesh][];
  const surface = layers.filter(([l]) => !DECLARED_LAYERS.includes(l) && !IGNORED_LAYERS.includes(l));
  const sources = surface.filter(([l]) => !NEIGHBOUR_ONLY.includes(l));
  const declared = layers.filter(([l]) => DECLARED_LAYERS.includes(l));
  const pad = 20;
  const surfTris = flatten(surface.map(([l, m]) => ({ m, skip: extra[l] })));
  const surfLayer: GroundLayer[] = surface.flatMap(([l, m]) => Array.from({ length: m.indices.length / 3 - (extra[l]?.size ?? 0) }, () => l));
  // Two declaring sets: kerbs, quays and step strips declare any step; the deck body (abutments, fascias, walls, portals)
  // declares a step off the ridden surface, never one across it: a paved surface meeting a paved deck top (or another
  // paved surface) at a step, or a paved ramp too steep to ride, beside a deck end is the deck end standing proud.
  const hardTris = new Float32Array([...flatten(declared.filter(([l]) => l !== 'deckBody').map(([, m]) => ({ m }))), ...flatten(surface.filter(([l]) => extra[l]?.size).map(([, m]) => ({ m })), surface.filter(([l]) => extra[l]?.size).map(([l]) => extra[l]!))]);
  const deckBodyTris = flatten(declared.filter(([l]) => l === 'deckBody').map(([, m]) => ({ m })));
  const surf = new TriGrid(surfTris, rect, STEPS.binM, pad), hard = new TriGrid(hardTris, rect, STEPS.binM, pad), body = new TriGrid(deckBodyTris, rect, STEPS.binM, pad);
  const deckTris = flatten(layers.filter(([l]) => l === 'deckTop' || l === 'deckBody').map(([, m]) => ({ m }))), decks = new TriGrid(deckTris, rect, 8, pad);
  const nearDeck = (x: number, y: number) => { let hit = false; decks.each(x, y, STEPS.deckNearM, t => { if (nearTri(deckTris, t, x, y, STEPS.deckNearM)) return (hit = true); }); return hit; };
  const topTris = flatten(layers.filter(([l]) => l === 'deckTop').map(([, m]) => ({ m }))), tops = new TriGrid(topTris, rect, 8, pad);
  const railTris = flatten(layers.filter(([l]) => l === 'ballast' || l === 'track').map(([, m]) => ({ m }))), rails = new TriGrid(railTris, rect, 8, pad + 40);
  const within = (g: TriGrid, tris: Float32Array, x: number, y: number, r: number) => { let hit = false; g.each(x, y, r, t => { if (nearTri(tris, t, x, y, r)) return (hit = true); }); return hit; };
  const under = (x: number, y: number, z: number) => { let hit = false; tops.each(x, y, 0, t => { const zt = zAt(topTris, t, x, y); if (zt === zt && zt >= z + 2) return (hit = true); }); return hit; };
  const classes: StepResult['classes'] = {};
  const probe = (name: GroundLayer) => { const m = cell.layers[name]; if (!m?.indices.length) return null; const tris = flatten([{ m }]); return { tris, g: new TriGrid(tris, rect, STEPS.binM, pad) }; };
  const quayG = probe('quay'), kerbG = probe('kerb'), waterG = probe('water');
  const distTo = (e: { tris: Float32Array; g: TriGrid } | null, x: number, y: number, cap: number) => { if (!e) return cap; for (const r of [0.3, 1, 3, 10]) { if (r > cap) break; let hit = false; e.g.each(x, y, r, t => { if (nearTri(e.tris, t, x, y, r)) return (hit = true); }); if (hit) return r; } return cap; };
  let item = { tri: -1, z: 0 };
  const near = (g: TriGrid, tris: Float32Array, x: number, y: number) => { let hit = false; g.each(x, y, STEPS.declaredReachM, t => { if (nearTri(tris, t, x, y, STEPS.declaredReachM)) return (hit = true); }); return hit; };
  const isDeclared = (x: number, y: number, ridden: boolean) => near(hard, hardTris, x, y) || (!ridden && near(body, deckBodyTris, x, y));

  const total = emptyTally(), byLayer: Record<string, StepTally> = {}, pairs: Record<string, number> = {}, spots = new Map<string, StepSpot>();
  /** amount: edge metres, or face m²; riserIn: a face's riser m² (its area × sin of its slope). */
  const note = (layer: string, x: number, y: number, kind: 'edge' | 'steep', amount: number, h: number, lower = 'steep', riserIn = amount) => {
    const b = binOf(h); if (b < 0) return;
    const riser = kind === 'edge' ? amount * Math.min(h, STEPS.riserCapM) : riserIn;
    const spot = () => { const sx = Math.floor(x / STEPS.spotM), sy = Math.floor(y / STEPS.spotM), k = `${sx}_${sy}`; return spots.get(k) ?? (spots.set(k, { x: (sx + 0.5) * STEPS.spotM, y: (sy + 0.5) * STEPS.spotM, riserM2: 0, edgeM: 0, steepM2: 0, worstGapM: 0, layer, bankM2: 0, bankDeckM2: 0, nearDeckM2: 0, riddenM2: 0, byClass: {} }), spots.get(k)!); };
    if (lower === 'water') {
      // Within deckNearM of a deck it is a deck end over the water (the pavement stops short of the bridge): a step.
      if (nearDeck(x, y)) spot().bankDeckM2 += riser;
      else { total.bankM += amount; (byLayer[layer] ??= emptyTally()).bankM += amount; spot().bankM2 += riser; return; }
    }
    pairs[`${layer}>${lower}`] = (pairs[`${layer}>${lower}`] ?? 0) + riser;
    const ridden = PAVED_LAYERS.includes(layer as GroundLayer) && (kind === 'steep' || PAVED_LAYERS.includes(lower as GroundLayer));
    const quayM = distTo(quayG, x, y, 10), kerbM = distTo(kerbG, x, y, 10), waterM = distTo(waterG, x, y, 10), deckM = within(tops, topTris, x, y, 10) ? 10 : 99;
    const cls = stepClass({ gapM: h, quayM, kerbM, waterM, deckM, kind, layer: layer as GroundLayer, lower, nearDeckTop: within(tops, topTris, x, y, 10), underDeck: under(x, y, item.z), rail20: within(rails, railTris, x, y, 20), rail40: within(rails, railTris, x, y, 40), nearAbutment: within(body, deckBodyTris, x, y, 3), nearDeck30: within(tops, topTris, x, y, 30) });
    const code = input.sources?.[layer as GroundLayer]?.[item.tri], src = input.sources ? sourceOfCode(code ?? 0) ?? 'untraced' : 'untraced';
    const ce = (classes[cls] ??= { riserM2: 0, n: 0, bySource: {} }); ce.riserM2 += riser; ce.n++; ce.bySource[src] = (ce.bySource[src] ?? 0) + riser;
    for (const t of [total, (byLayer[layer] ??= emptyTally())]) { (kind === 'edge' ? t.edgeM : t.steepM2)[b] += amount; t.riserM2 += riser; if (ridden) t.riddenM2 += riser; }
    input.onItem?.({ x, y, kind, layer, lower, riserM2: riser, gapM: h, cls, ridden, quayM, kerbM, waterM, deckM });
    const s = spot();
    s.riserM2 += riser; if (nearDeck(x, y)) s.nearDeckM2 += riser; if (ridden) s.riddenM2 += riser; s.byClass[cls] = (s.byClass[cls] ?? 0) + riser; if (kind === 'edge') s.edgeM += amount; else s.steepM2 += amount;
    if (h > s.worstGapM) { s.worstGapM = h; s.layer = layer; }
  };

  let triangles = 0, edges = 0;
  const cosSteep = Math.cos((STEPS.steepDeg * Math.PI) / 180), cosRamp = Math.cos((STEPS.rampDeg * Math.PI) / 180);
  for (const [layer, m] of sources) {
    const paved = PAVED_LAYERS.includes(layer), cosMax = paved ? cosRamp : cosSteep;
    const p = m.positions, ix = m.indices, T = ix.length / 3, skip = extra[layer];
    // Edges by rounded (mm) plan position: a boundary edge is used by one triangle of the layer.
    const key = (a: number) => `${Math.round(p[a] * 1000)},${Math.round(p[a + 1] * 1000)}`;
    const use = new Map<string, number>();
    const vk: string[] = new Array(ix.length);
    for (let i = 0; i < ix.length; i++) vk[i] = key(ix[i] * 3);
    const ek = (i: number, j: number) => (vk[i] < vk[j] ? `${vk[i]}|${vk[j]}` : `${vk[j]}|${vk[i]}`);
    for (let t = 0; t < T; t++) {
      if (skip?.has(t)) continue;
      for (let e = 0; e < 3; e++) { const k = ek(3 * t + e, 3 * t + ((e + 1) % 3)); use.set(k, (use.get(k) ?? 0) + 1); }
    }
    for (let t = 0; t < T; t++) {
      if (skip?.has(t)) continue;
      triangles++;
      const A = ix[3 * t] * 3, B = ix[3 * t + 1] * 3, C = ix[3 * t + 2] * 3;
      // Steep face.
      const ux = p[B] - p[A], uy = p[B + 1] - p[A + 1], uz = p[B + 2] - p[A + 2], vx = p[C] - p[A], vy = p[C + 1] - p[A + 1], vz = p[C + 2] - p[A + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, nl = Math.hypot(nx, ny, nz);
      if (nl > 0 && Math.abs(nz) / nl < cosMax) {
        const h = Math.max(p[A + 2], p[B + 2], p[C + 2]) - Math.min(p[A + 2], p[B + 2], p[C + 2]);
        const cx = (p[A] + p[B] + p[C]) / 3, cy = (p[A + 1] + p[B + 1] + p[C + 1]) / 3;
        const vertical = Math.abs(nz) / nl < cosSteep, sin = Math.sqrt(1 - (nz / nl) ** 2);
        // A paved ramp's triangles may each rise little: from rampMinRiseM, binned at least in the first bin.
        item = { tri: t, z: Math.min(p[A + 2], p[B + 2], p[C + 2]) };
        if ((vertical ? h >= STEPS.stepM : h >= STEPS.rampMinRiseM) && inside(cx, cy) && !isDeclared(cx, cy, paved)) note(layer, cx, cy, 'steep', nl / 2, Math.max(h, STEPS.stepM), 'steep', (nl / 2) * sin);
        if (vertical) continue; // a vertical face's edges are not ground edges
      }
      for (let e = 0; e < 3; e++) {
        const i = 3 * t + e, j = 3 * t + ((e + 1) % 3), o = 3 * t + ((e + 2) % 3);
        if (use.get(ek(i, j)) !== 1) continue;
        edges++;
        const a = ix[i] * 3, b = ix[j] * 3, c = ix[o] * 3;
        const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], L = Math.hypot(dx, dy);
        if (L < 1e-3) continue;
        // Outward normal: away from the third vertex.
        let ox = dy / L, oy = -dx / L;
        if ((p[c] - p[a]) * ox + (p[c + 1] - p[a + 1]) * oy > 0) { ox = -ox; oy = -oy; }
        const n = Math.max(1, Math.round(L / STEPS.sampleM)), w = L / n;
        for (let s = 0; s < n; s++) {
          const f = (s + 0.5) / n, x = p[a] + f * dx, y = p[a + 1] + f * dy, z = p[a + 2] + f * (p[b + 2] - p[a + 2]);
          if (!inside(x, y)) continue;
          const qx = x + ox * STEPS.probeM, qy = y + oy * STEPS.probeM;
          let best = Infinity, found = false, lower = '';
          surf.each(qx, qy, 0, q => { const zq = zAt(surfTris, q, qx, qy); if (zq === zq) { found = true; const d = z - zq; if (Math.abs(d) < Math.abs(best)) { best = d; lower = surfLayer[q]; } } });
          if (!found || best < STEPS.stepM || best > STEPS.maxGapM) continue; // continuous, the upper side reports it, or no ground there
          const ridden = paved && PAVED_LAYERS.includes(lower as GroundLayer);
          if (isDeclared(x, y, ridden) || isDeclared(qx, qy, ridden)) continue;
          item = { tri: t, z: z - best };
          note(layer, x, y, 'edge', w, best, lower);
        }
      }
    }
  }
  return { total, byLayer, pairs, classes, spots: [...spots.values()], triangles, edges };
}

/** Round a tally for json. */
export const tallyJson = (t: StepTally) => ({ edgeM: t.edgeM.map(v => +v.toFixed(1)), steepM2: t.steepM2.map(v => +v.toFixed(1)), bankM: +t.bankM.toFixed(1), riddenM2: +t.riddenM2.toFixed(1), riserM2: +t.riserM2.toFixed(1) });

/**
 * The A10 ring (Lane 0 scope, David 2026-12-18): the outer carriageway of the Ringweg (OSM highway=motorway named
 * Ringweg-*, Coentunnel), one point per 6° about the Dam, lng/lat. "Inside the ring" includes the A10 itself.
 */
export const A10_RING: readonly [number, number][] = [[4.8421, 52.3691], [4.8422, 52.3654], [4.8422, 52.3626], [4.8424, 52.3585], [4.8425, 52.3542], [4.8419, 52.3499], [4.8409, 52.3434], [4.8406, 52.3374], [4.8422, 52.3371], [4.8522, 52.3375], [4.8611, 52.3379], [4.8688, 52.3383], [4.8763, 52.3386], [4.8871, 52.3378], [4.8924, 52.3354], [4.8999, 52.3317], [4.9075, 52.3288], [4.9133, 52.3283], [4.9365, 52.3349], [4.9435, 52.3374], [4.9512, 52.3397], [4.9525, 52.3406], [4.9567, 52.3447], [4.9622, 52.3502], [4.9645, 52.3534], [4.9686, 52.3606], [4.9715, 52.3658], [4.9739, 52.3717], [4.9741, 52.3769], [4.9738, 52.3788], [4.9723, 52.3829], [4.9693, 52.3873], [4.9646, 52.3929], [4.9614, 52.3964], [4.956, 52.4006], [4.9495, 52.404], [4.9431, 52.4064], [4.9304, 52.4107], [4.9243, 52.4138], [4.9178, 52.4167], [4.9107, 52.4194], [4.9022, 52.4231], [4.8936, 52.4249], [4.8879, 52.4251], [4.8837, 52.4247], [4.8677, 52.4181], [4.8609, 52.411], [4.8582, 52.4084], [4.8534, 52.4049], [4.8491, 52.4013], [4.8452, 52.3978], [4.844, 52.3932], [4.8443, 52.3888], [4.8445, 52.3852], [4.8447, 52.3807], [4.843, 52.3756], [4.842, 52.3722]];
export function inPolygon(x: number, y: number, ring: readonly (readonly [number, number])[]): boolean {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; }
  return c;
}
