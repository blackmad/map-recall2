// The drawn ground against the city survey, seen from straight above (pure, Node-only, no runtime import).
//
// One built cell (groundCell.ts BuiltCell) and the survey polygons it was built from (BGT roads, parks, courtyards, open ground,
// and the water) are laid on one raster of RES_M samples. Per sample: what the survey says lies on top, what a camera
// straight above sees (the water cut and the 2 cm draw-rank tie applied as the game does), and how the two compare. The
// survey is also the builder's input, so a mismatch is a drawing fault: a layer hidden by another, a hole, a fill over a
// street, a bridge without its deck. What the survey itself gets wrong only the aerial shows (AERIAL below).
//
//   mismatch   the class on top is not the survey's, nor the survey's class of a neighbouring sample (EDGE tolerance)
//   deckless   a raised survey surface over a street or water-free ground-level one, with nothing raised drawn there, and not the end of a deck that stands
//   steep      paving on a sustained slope of STEEP_DEG or more, outside mapped steps
//   cut        a layer showing through one that belongs over it (SURFACE_RANK), 2 cm to 1 m apart: two layers crossing
import earcut from 'earcut';
import { onRailway } from './underStanding.js';
import { CUT_CHANNEL, DRAW_RANK, GROUND_LAYERS, maskChannelAt, type BuiltCell, type CellInput, type GroundLayer, type PackedMesh } from './groundCell.js';
import { RAIL_ON_DECK, STREET_OVER_TOP_M, SURFACE_RANK } from './groundAudit.js';
import { decodeLine, flatten, SURFACE_LAYER } from './parks.js';
import { OPEN_GROUND_LAYER } from './groundSurface.js';
import { decodeRoadCell } from './roadCells.js';
import { ASPHALT_SQUARE_MIN_M2, RoadIndex, ringAreaM2, surfaceLayer } from './roadSurfaces.js';
import { darkLanes } from './darkLanes.js';
import type { OsmWay } from './osmGround.js';
import { prepareWays } from './streets.js';
import { GroundSurface } from './surface.js';

type Vec2 = [number, number];

export const RES_M = 0.5;
export const STEEP_DEG = 12;
/** A second drawn surface this far under the top, or the top this far over the relief, makes it raised (check-undecked-bridges.ts). */
export const RAISED_M = 2, RAISED_OVER_RELIEF_M = 1.5;
/** Layers within this of the topmost are ordered by draw rank, as the polygon offsets make them on screen (groundCell compareHits). */
const TIE_M = 0.02;
/** Layers further apart than this are two levels, not two layers crossing. */
const CUT_MAX_M = 1;
/** A verge on a deck is drawn at least this far above the deck's hidden top. Nearer, the two are crossing. */
export const VERGE_OVER_TOP_M = 0.1;
/** Mapped steps are steep by design: samples this close to their line are left out. */
export const STEPS_HALF_M = 3;

/** What a square metre is, for the comparison. `none`: the survey is silent (a building, an unmapped yard); drawn: a hole or the bare land grid. */
export const SURVEY_CLASSES = ['none', 'road', 'cycle', 'footway', 'grass', 'loose', 'water', 'rail', 'deck'] as const;
export type SurveyClass = (typeof SURVEY_CLASSES)[number];
const C = Object.fromEntries(SURVEY_CLASSES.map((c, i) => [c, i])) as Record<SurveyClass, number>;
/** The classes the survey polygons speak of (rail beds and bare deck tops are only ever drawn). */
export const JUDGED: readonly SurveyClass[] = ['road', 'cycle', 'footway', 'grass', 'loose', 'water'];

/** The class each drawn layer reads as from above. Absent: an overlay (kerb, paint, furniture), which says nothing about the ground. */
export const LAYER_CLASS: Partial<Record<GroundLayer, SurveyClass>> = {
  land: 'none', asphalt: 'road', klinker: 'road', brick: 'road', parking: 'road', cycle: 'cycle', paving: 'footway', square: 'footway',
  park: 'grass', wood: 'grass', lawn: 'grass', bed: 'grass', shrub: 'grass', bark: 'grass', garden: 'grass', turf: 'grass',
  gravel: 'loose', sand: 'loose', bare: 'loose', clay: 'loose', parkGravel: 'loose', parkPath: 'loose',
  pond: 'water', water: 'water', ballast: 'rail', track: 'rail', deckTop: 'deck',
};
const PAVED: ReadonlySet<string> = new Set<GroundLayer>(['asphalt', 'klinker', 'brick', 'cycle', 'paving', 'square', 'parking', 'gravel']);

export interface Raster { x0: number; y0: number; res: number; w: number; h: number }
export function rasterOf(rect: readonly [number, number, number, number], res = RES_M): Raster {
  const x0 = Math.min(rect[0], rect[2]), y0 = Math.min(rect[1], rect[3]);
  return { x0, y0, res, w: Math.round(Math.abs(rect[2] - rect[0]) / res), h: Math.round(Math.abs(rect[3] - rect[1]) / res) };
}

/** Calls `put` for every sample inside the rings (even-odd, outer first), row by row. */
export function fillRings(r: Raster, rings: readonly (readonly Vec2[])[], put: (k: number) => void): void {
  let y0 = Infinity, y1 = -Infinity;
  for (const p of rings[0] ?? []) { if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
  const j0 = Math.max(0, Math.ceil((y0 - r.y0) / r.res - 0.5)), j1 = Math.min(r.h - 1, Math.floor((y1 - r.y0) / r.res - 0.5)), xs: number[] = [];
  for (let j = j0; j <= j1; j++) {
    const y = r.y0 + (j + 0.5) * r.res; xs.length = 0;
    for (const ring of rings) for (let i = 0, q = ring.length - 1; i < ring.length; q = i++) { const a = ring[q], b = ring[i]; if ((a[1] > y) !== (b[1] > y)) xs.push(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])); }
    xs.sort((a, b) => a - b);
    for (let n = 0; n + 1 < xs.length; n += 2) {
      const i0 = Math.max(0, Math.ceil((xs[n] - r.x0) / r.res - 0.5)), i1 = Math.min(r.w - 1, Math.floor((xs[n + 1] - r.x0) / r.res - 0.5));
      for (let i = i0; i <= i1; i++) put(j * r.w + i);
    }
  }
}

export interface SurveyRaster {
  cls: Uint8Array;
  /** A raised road surface over a ground-level one. */
  stack: Uint8Array;
  /** The surface on top is filed in, and drawn by, the neighbouring cell: this cell's build says nothing about it (1). A raised square or car park (2) is most often a
   *  building's roof, which the ground does not draw: judged only where something is drawn on it. */
  other: Uint8Array;
  /** The survey's own material where the game's one-paving rule (roadSurfaces surfaceLayer) draws another; 0: as surveyed. */
  raw: Uint8Array;
  /** From the ground extracts (open ground, courtyards, parks), which overlap the roads and the water here and there: 1. */
  soft: Uint8Array;
}
/** What the survey says lies on top at every sample. A polygon is drawn whole by the cell of its interior point (roadCells.ts). */
export function surveyRaster(input: Pick<CellInput, 'key' | 'waterAround' | 'parksAround' | 'courtyardsAround' | 'openGroundAround' | 'roadsAround'> & Partial<Pick<CellInput, 'osm' | 'osmAround' | 'project' | 'railsAround' | 'decks'>>, r: Raster): SurveyRaster {
  const cls = new Uint8Array(r.w * r.h), low = new Uint8Array(r.w * r.h), stack = new Uint8Array(r.w * r.h), other = new Uint8Array(r.w * r.h), raw = new Uint8Array(r.w * r.h), soft = new Uint8Array(r.w * r.h);
  const paint = (rings: readonly (readonly Vec2[])[], c: SurveyClass, key = input.key) => { const o = key === input.key ? 0 : 1; fillRings(r, rings, k => { cls[k] = C[c]; other[k] = o; raw[k] = 0; soft[k] = c === 'water' ? 0 : 1; }); };
  for (const g of input.waterAround) for (const rings of g.polygons) paint(rings, 'water');
  const raw0 = Uint8Array.from(cls, c => (c === C.water ? 1 : 0));
  for (const c of input.openGroundAround ?? []) for (const a of c?.areas ?? []) paint(a.r.map(decodeLine), LAYER_CLASS[OPEN_GROUND_LAYER[a.k]]!, c!.key);
  for (const c of input.courtyardsAround ?? []) for (const a of c?.areas ?? []) paint(a.r.map(decodeLine), LAYER_CLASS[SURFACE_LAYER[a.k]]!, c!.key);
  for (const c of input.parksAround ?? []) for (const a of c?.surfaces ?? []) paint(a.r.map(decodeLine), LAYER_CLASS[SURFACE_LAYER[a.k]]!, c!.key);
  const roads = (input.roadsAround ?? []).flatMap(c => (c ? decodeRoadCell(c).surfaces.map(q => ({ ...q, o: c.key === input.key ? 0 : 1 })) : [])).sort((a, b) => a.h - b.h);
  // Paths up on a railway bridge are no surface of the street's (underStanding.ts): what lies below them is what should be drawn.
  const railway = onRailway(input.railsAround ?? []), carried = (x: number, y: number) => (input.decks ?? []).some(d => { const at = GroundSurface.locate(d, x, y); return at.d !== Infinity && at.lateral <= at.halfWidth; });
  const wet = (x: number, y: number) => { const i = Math.floor((x - r.x0) / r.res), j = Math.floor((y - r.y0) / r.res); return i >= 0 && j >= 0 && i < r.w && j < r.h && raw0[j * r.w + i] === 1; };
  for (const s of roads) {
    if (s.h >= 1 && input.railsAround?.length) { const f = flatten(s.rings as Vec2[][]); if (railway(f.flat, earcut(f.flat, f.holes), carried, wet)) continue; }
    const own = C[s.k === 'grass' ? 'grass' : LAYER_CLASS[s.k]!], layer = s.c === 'square' && s.k === 'asphalt' && ringAreaM2(s.rings[0]) >= ASPHALT_SQUARE_MIN_M2 ? 'asphalt' : surfaceLayer(s.c, s.k), c = C[LAYER_CLASS[layer as GroundLayer]!];
    fillRings(r, s.rings, k => { cls[k] = c; other[k] = s.o || (s.h >= 1 && (s.c === 'square' || s.c === 'parking') ? 2 : 0); raw[k] = own === c ? 0 : own; soft[k] = 0; if (s.h >= 1) { if (low[k]) stack[k] = 1; } else low[k] = 1; });
  }
  // A bike strip the street photos show in the street's own surface is no red path (darkLanes.ts): there the street is right.
  const ways = new Map<number, OsmWay>();
  for (const o of [input.osm, ...(input.osmAround ?? [])]) for (const w of o?.ways ?? []) ways.set(w.id, w);
  const lanes = input.project && ways.size ? darkLanes(prepareWays([...ways.values()], input.project)) : [];
  if (lanes.length) {
    const index = new RoadIndex(input.roadsAround ?? []), cycle = index.records.map((_, k) => index.mesh(k) === 'cycle');
    index.greyLanes(lanes);
    cycle.forEach((was, k) => { if (was && index.mesh(k) !== 'cycle') fillRings(r, index.ringsOf(k), i => { if (cls[i] === C.cycle) cls[i] = C.road; }); });
  }
  return { cls, stack, other, raw, soft };
}

export interface DrawnRaster {
  /** Index in GROUND_LAYERS of what is seen from above; 255: nothing. */
  layer: Uint8Array;
  /** Its height, and the lowest drawn surface's under it. */
  z: Float32Array; low: Float32Array;
  /** Index of the layer that belongs on top here but lies under the seen one; 255: none. */
  under: Uint8Array;
  /** How far that layer lies under the seen one, metres (the nearest, where it is there twice); 0 where there is none. */
  gap: Float32Array;
  /** Height of the highest deck top this cell draws here, seen or hidden; -Infinity: none. */
  deck: Float32Array;
}
/** Every sample of a drawn triangle: k, z. */
function eachSample(r: Raster, P: ArrayLike<number>, I: ArrayLike<number>, put: (k: number, z: number) => void): void {
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
    const ax = (P[a] - r.x0) / r.res - 0.5, ay = (P[a + 1] - r.y0) / r.res - 0.5, bx = (P[b] - r.x0) / r.res - 0.5, by = (P[b + 1] - r.y0) / r.res - 0.5, cx = (P[c] - r.x0) / r.res - 0.5, cy = (P[c + 1] - r.y0) / r.res - 0.5;
    const i0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx))), i1 = Math.min(r.w - 1, Math.floor(Math.max(ax, bx, cx))), j0 = Math.max(0, Math.ceil(Math.min(ay, by, cy))), j1 = Math.min(r.h - 1, Math.floor(Math.max(ay, by, cy)));
    if (i0 > i1 || j0 > j1) continue;
    const det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(det) < 1e-9) continue;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const u = ((by - cy) * (i - cx) + (cx - bx) * (j - cy)) / det, v = ((cy - ay) * (i - cx) + (ax - cx) * (j - cy)) / det;
      if (u < -1e-9 || v < -1e-9 || u + v > 1 + 1e-9) continue;
      put(j * r.w + i, u * P[a + 2] + v * P[b + 2] + (1 - u - v) * P[c + 2]);
    }
  }
}

/**
 * What the cell draws, from above. `neighbourDecks`: the deck tops the cells round it draw (a bridge is built whole by one cell). They
 * count only where they pass RAISED_M or more over this cell's own ground. Where such a deck lies level with this cell's street the two
 * can cross at the cells' edge; that is a fault of its own, which these counters do not hold.
 */
export function drawnRaster(cell: Pick<BuiltCell, 'layers' | 'mask'>, r: Raster, neighbourDecks: readonly PackedMesh[] = []): DrawnRaster {
  const n = r.w * r.h, top = new Float32Array(n).fill(-Infinity), low = new Float32Array(n).fill(Infinity), layer = new Uint8Array(n).fill(255), z = new Float32Array(n).fill(NaN), under = new Uint8Array(n).fill(255), gaps = new Float32Array(n), deck = new Float32Array(n).fill(-Infinity);
  // The water cut per channel, as the shader discards it: read where a layer it cuts is drawn, once a sample (1 kept, 2 cut).
  const mask = cell.mask, cut = [new Uint8Array(n), new Uint8Array(n)];
  const cutAt = (k: number, ch: 0 | 1): boolean => (cut[ch][k] ||= maskChannelAt(mask!, r.x0 + (k % r.w + 0.5) * r.res, r.y0 + (Math.floor(k / r.w) + 0.5) * r.res, ch) < 0.5 ? 2 : 1) === 2;
  const drawn = GROUND_LAYERS.flatMap((l, li) => { const m = cell.layers[l], ch = CUT_CHANNEL[l]; return m?.indices && LAYER_CLASS[l] ? [{ l, li, m, gone: ch === undefined || !mask ? null : (k: number) => cutAt(k, ch) }] : []; });
  for (const { l, m, gone } of drawn) eachSample(r, m.positions, m.indices, (k, h) => { if (gone?.(k)) return; if (h > top[k]) top[k] = h; if (l !== 'water' && h < low[k]) low[k] = h; if (l === 'deckTop' && h > deck[k]) deck[k] = h; });
  // Of the layers level with the top, the highest draw rank is seen.
  for (const { l, li, m, gone } of drawn) eachSample(r, m.positions, m.indices, (k, h) => {
    if (h < top[k] - TIE_M || gone?.(k)) return;
    if (layer[k] === 255 || (DRAW_RANK[l] ?? 0) > (DRAW_RANK[GROUND_LAYERS[layer[k]]] ?? 0)) { layer[k] = li; z[k] = h; }
  });
  // And of those just under it, one that belongs over the seen layer means the two cross here.
  for (const { l, li, m, gone } of drawn) {
    const rank = SURFACE_RANK[l];
    if (rank === undefined) continue;
    eachSample(r, m.positions, m.indices, (k, h) => {
      const gap = top[k] - h;
      if (gap <= TIE_M || gap > CUT_MAX_M || layer[k] === 255 || gone?.(k)) return;
      const seen = GROUND_LAYERS[layer[k]], had = SURFACE_RANK[seen];
      if (had === undefined || had >= rank || (l === 'gravel' && RAIL_ON_DECK.has(seen)) || (l === 'deckTop' && (RAIL_ON_DECK.has(seen) || (PAVED.has(seen) && gap <= STREET_OVER_TOP_M)))) return;
      if (under[k] === 255 || rank > SURFACE_RANK[GROUND_LAYERS[under[k]]]!) { under[k] = li; gaps[k] = gap; } else if (under[k] === li && gap < gaps[k]) gaps[k] = gap;
    });
  }
  // A bridge passing well over what this cell draws is what is seen from above.
  const deckTop = GROUND_LAYERS.indexOf('deckTop');
  for (const m of neighbourDecks) eachSample(r, m.positions, m.indices, (k, h) => { if (layer[k] !== 255 && h >= z[k] + RAISED_M) { layer[k] = deckTop; z[k] = h; under[k] = 255; } });
  return { layer, z, low, under, gap: gaps, deck };
}

/**
 * The cell as seen with its neighbours' ground over it: each part of `over` is a neighbour drawn on a small raster of the same
 * grid. Where it is level with this cell's ground or above it, it is what a rider sees, and it is held against the survey.
 */
export function underNeighbours(r: Raster, s: Pick<SurveyRaster, 'cls'>, d: DrawnRaster, drawn: Uint8Array, wrong: Uint8Array, over: readonly { r: Raster; d: DrawnRaster }[]): { d: DrawnRaster; drawn: Uint8Array; wrong: Uint8Array } {
  const out = { d: { ...d, layer: d.layer.slice(), z: d.z.slice() }, drawn: drawn.slice(), wrong: wrong.slice() };
  for (const o of over) {
    const di = Math.round((o.r.x0 - r.x0) / r.res), dj = Math.round((o.r.y0 - r.y0) / r.res);
    for (let j = 0; j < o.r.h; j++) for (let i = 0; i < o.r.w; i++) {
      const x = i + di, y = j + dj, q = j * o.r.w + i, k = y * r.w + x;
      if (x < 0 || y < 0 || x >= r.w || y >= r.h || o.d.layer[q] === 255 || (out.d.layer[k] !== 255 && o.d.z[q] < out.d.z[k] - TIE_M)) continue;
      const c = C[LAYER_CLASS[GROUND_LAYERS[o.d.layer[q]]]!];
      if (c === C.none) continue;
      out.d.layer[k] = o.d.layer[q]; out.d.z[k] = o.d.z[q]; out.drawn[k] = c;
      if (c === s.cls[k]) out.wrong[k] = 0;
    }
  }
  return out;
}

/** Samples within `half` of a line. */
export function nearLines(r: Raster, lines: readonly (readonly Vec2[])[], half: number): Uint8Array {
  const out = new Uint8Array(r.w * r.h);
  for (const l of lines) for (let i = 0; i + 1 < l.length; i++) {
    const [ax, ay] = l[i], [bx, by] = l[i + 1], L = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / L, uy = (by - ay) / L, p = (s: number, t: number): Vec2 => [ax + ux * s - uy * t, ay + uy * s + ux * t];
    fillRings(r, [[p(-half, -half), p(L + half, -half), p(L + half, half), p(-half, half)]], k => { out[k] = 1; });
  }
  return out;
}

export const FAULTS = ['ok', 'mismatch', 'deckless', 'steep', 'cut'] as const;
export type Fault = Exclude<(typeof FAULTS)[number], 'ok'>;
export interface Judged {
  /** Per fault its samples (1). A sample can have several. */
  fault: Record<Fault, Uint8Array>;
  /** The drawn class of every sample. */
  drawn: Uint8Array;
  /** m² per survey class: surveyed, and what is drawn there instead ("grass>footway"). */
  surveyed: Record<string, number>; pairs: Record<string, number>;
  /** m² drawn in another material by rule, not by fault: "road>footway" is surveyed asphalt or brick at pavement level, drawn pale. */
  byRule: Record<string, number>;
  /**
   * m² where a ground extract and the drawn road, path or water overlap: not a fault, two sources disagree. The photo sides with
   * the drawn one at most of the largest (52.379322,5.009427 is a lake, 52.327202,4.971158 a forecourt; 2026-12-22).
   */
  disputed: Record<string, number>;
  /** m² of raised squares and car parks the ground leaves to the buildings. */
  roofs: number;
  /** m² per fault. */
  m2: Record<Fault, number>;
}

/**
 * Samples of a surveyed verge that lies on a deck, clear above its hidden top all over: the grass between two carriageways (Daalwijkdreef,
 * 52.325633, 4.962258, 14 cm). A patch of grass that anywhere comes down to the top, or under it, crosses it and counts whole.
 */
function vergeOnDeck(r: Raster, s: SurveyRaster, d: DrawnRaster, drawn: Uint8Array): Uint8Array {
  const n = r.w * r.h, top = GROUND_LAYERS.indexOf('deckTop'), out = new Uint8Array(n), seen = new Uint8Array(n);
  const over = (k: number) => drawn[k] === C.grass && d.under[k] === top;
  // A steep bank goes from clear above the top to level with it or under it between two samples: the patch stops at `m`, beside `k`, and its slope leads into the top there.
  const into = (k: number, m: number) => !over(m) && over(2 * k - m) && 2 * d.gap[k] - d.gap[2 * k - m] <= TIE_M;
  for (let start = 0; start < n; start++) {
    if (seen[start] || !over(start)) continue;
    const patch = [start]; let clear = true; seen[start] = 1;
    for (let q = 0; q < patch.length; q++) {
      const k = patch[q], i = k % r.w;
      if (d.gap[k] < VERGE_OVER_TOP_M) clear = false;
      for (const m of [i > 0 ? k - 1 : -1, i < r.w - 1 ? k + 1 : -1, k - r.w, k + r.w]) {
        if (m < 0 || m >= n) continue;
        if (into(k, m)) clear = false;
        if (!seen[m] && over(m)) { seen[m] = 1; patch.push(m); }
      }
    }
    // Only the survey's own verge, from its road polygons: a park or a garden laid over a deck is not one.
    if (clear) for (const k of patch) if (s.cls[k] === C.grass && !s.soft[k] && d.gap[k] <= STREET_OVER_TOP_M) out[k] = 1;
  }
  return out;
}

/**
 * Samples that lie on a deck that stands: its top is drawn within STREET_OVER_TOP_M under them, and it goes on, unbroken, to where RAISED_M or more is
 * open below it. The end of such a bridge comes down to the ground (52.350616, 4.766749: 1.2 m over it, the rest 7.6 m) and has its deck all the
 * same. A deck that nowhere rises off the street it should cross is not one: that bridge is pressed flat.
 */
function onStandingDeck(r: Raster, d: DrawnRaster): Uint8Array {
  const n = r.w * r.h, out = new Uint8Array(n), on = (k: number) => d.layer[k] !== 255 && Math.abs(d.z[k] - d.deck[k]) <= STREET_OVER_TOP_M, queue: number[] = [];
  for (let k = 0; k < n; k++) if (on(k) && d.z[k] - d.low[k] >= RAISED_M) { out[k] = 1; queue.push(k); }
  for (let q = 0; q < queue.length; q++) {
    const k = queue[q], i = k % r.w;
    for (const m of [i > 0 ? k - 1 : -1, i < r.w - 1 ? k + 1 : -1, k - r.w, k + r.w]) if (m >= 0 && m < n && !out[m] && on(m)) { out[m] = 1; queue.push(m); }
  }
  return out;
}

/** The two rasters compared. `relief`: the ground's own height at a sample; `steps`: samples on mapped stairs. */
export function judge(r: Raster, s: SurveyRaster, d: DrawnRaster, relief: (x: number, y: number) => number, steps?: Uint8Array): Judged {
  const n = r.w * r.h, a = r.res * r.res, fault: Judged['fault'] = { mismatch: new Uint8Array(n), deckless: new Uint8Array(n), steep: new Uint8Array(n), cut: new Uint8Array(n) }, drawn = new Uint8Array(n);
  const surveyed: Record<string, number> = {}, pairs: Record<string, number> = {}, byRule: Record<string, number> = {}, disputed: Record<string, number> = {}, m2: Judged['m2'] = { mismatch: 0, deckless: 0, steep: 0, cut: 0 };
  let roofs = 0;
  const flag = (f: Fault, k: number) => { fault[f][k] = 1; m2[f] += a; };
  const reach = Math.max(1, Math.round(1 / r.res)), span = reach * r.res, steep = Math.tan(STEEP_DEG * Math.PI / 180);
  /** The slope along one axis where it goes on past a step: the smaller of the two sides' when both go the same way. */
  const along = (k: number, off: number) => { const f = (d.z[k + off] - d.z[k]) / span, b = (d.z[k] - d.z[k - off]) / span; return f * b > 0 ? Math.min(Math.abs(f), Math.abs(b)) : 0; };
  for (let k = 0; k < n; k++) drawn[k] = d.layer[k] === 255 ? C.none : C[LAYER_CLASS[GROUND_LAYERS[d.layer[k]]]!];
  const verge = vergeOnDeck(r, s, d, drawn), decked = onStandingDeck(r, d);
  for (let j = 0; j < r.h; j++) for (let i = 0; i < r.w; i++) {
    const k = j * r.w + i, seen = d.layer[k] === 255 ? null : GROUND_LAYERS[d.layer[k]], want = s.cls[k], has = drawn[k];
    const overLow = d.z[k] - d.low[k] >= RAISED_M;
    const roof = s.other[k] === 2 && has === C.none;
    if (roof) roofs += a;
    if (s.stack[k] && s.other[k] !== 1 && !roof && has !== C.deck && !overLow && !decked[k] && !(d.z[k] - relief(r.x0 + (i + 0.5) * r.res, r.y0 + (j + 0.5) * r.res) >= RAISED_OVER_RELIEF_M)) flag('deckless', k);
    if (want !== C.none && s.other[k] !== 1 && !roof) {
      const name = SURVEY_CLASSES[want]; surveyed[name] = (surveyed[name] ?? 0) + a;
      if (s.raw[k] && has === want) { const p = `${SURVEY_CLASSES[s.raw[k]]}>${name}`; byRule[p] = (byRule[p] ?? 0) + a; }
      // A structure over a street the extracts know only at ground level (a rail viaduct): what lies under it is not seen.
      // Jetties, footbridges and rail bridges over water come from other extracts than the water does; a track bed is surveyed as gravel.
      if (has !== want && !(overLow && !s.stack[k]) && !(want === C.water && (has === C.deck || has === C.rail)) && !(want === C.loose && has === C.rail)) {
        let edge = false;
        for (let y = Math.max(0, j - 1); y <= Math.min(r.h - 1, j + 1) && !edge; y++) for (let x = Math.max(0, i - 1); x <= Math.min(r.w - 1, i + 1); x++) if (s.cls[y * r.w + x] === has || drawn[y * r.w + x] === want) { edge = true; break; }
        if (!edge) { const p = `${name}>${SURVEY_CLASSES[has]}`; if (s.soft[k] && has !== C.none && has !== C.rail && has !== C.deck) disputed[p] = (disputed[p] ?? 0) + a; else { flag('mismatch', k); pairs[p] = (pairs[p] ?? 0) + a; } }
      }
    }
    if (seen && PAVED.has(seen) && !steps?.[k] && i >= reach && j >= reach && i < r.w - reach && j < r.h - reach && Math.hypot(along(k, 1 * reach), along(k, r.w * reach)) >= steep) flag('steep', k);
    if (d.under[k] !== 255 && !verge[k]) flag('cut', k);
  }
  return { fault, drawn, surveyed, pairs, byRule, disputed, roofs, m2 };
}

export interface Spot { fault: string; m2: number; x: number; y: number; what: string }
/** The tiles of `tile` metres with the most of each fault, worst first; `x, y`: the faulty samples' centre. `faults`: judge()'s, and any other mask of samples. */
export function worstSpots(r: Raster, s: SurveyRaster, d: DrawnRaster, faults: Readonly<Record<string, Uint8Array>>, top = 10, tile = 25): Spot[] {
  const out: Spot[] = [], t = Math.round(tile / r.res);
  for (const [f, mask] of Object.entries(faults)) {
    const list: Spot[] = [];
    for (let tj = 0; tj < r.h; tj += t) for (let ti = 0; ti < r.w; ti += t) {
      let n = 0, sx = 0, sy = 0; const what = new Map<string, number>();
      for (let j = tj; j < Math.min(r.h, tj + t); j++) for (let i = ti; i < Math.min(r.w, ti + t); i++) {
        const k = j * r.w + i;
        if (!mask[k]) continue;
        n++; sx += i; sy += j;
        const seen = d.layer[k] === 255 ? 'nothing' : GROUND_LAYERS[d.layer[k]], w = f === 'cut' ? `${seen} over ${GROUND_LAYERS[d.under[k]]}` : f === 'steep' ? seen : `${SURVEY_CLASSES[s.cls[k]]} drawn as ${seen}`;
        what.set(w, (what.get(w) ?? 0) + 1);
      }
      if (n) list.push({ fault: f, m2: n * r.res * r.res, x: r.x0 + (sx / n + 0.5) * r.res, y: r.y0 + (sy / n + 0.5) * r.res, what: [...what].sort((a, b) => b[1] - a[1])[0][0] });
    }
    out.push(...list.sort((a, b) => b.m2 - a.m2).slice(0, top));
  }
  return out;
}

/**
 * Grass in one pixel of the PDOK photo (Actueel_orthoHR, flown in spring before the leaves: a bare crown is grey, the grass
 * under and beside it green). Measured in the Rembrandtpark and round the Hoofddorpplein, 2026-12-22: grass has 2G-R-B of 25-44, in
 * shade 6-25; paving, bare trees, reed, roofs and shaded streets are at or under 13. The infrared photo is a summer one: there
 * a street tree reads as grass.
 */
export const GRASS_EXCESS = 18, DARK_SUM = 150;
export const pixelGrass = (r: number, g: number, b: number): boolean => 2 * g - r - b >= GRASS_EXCESS && r + g + b >= DARK_SUM;
/** Samples drawn paved in a patch, `size` metres across, that the photo (RGB, a pixel a sample, north up) shows as grass almost throughout. */
export function pavedOnGrass(r: Raster, rgb: Uint8Array, drawn: Uint8Array, size = 3, share = 0.9): Uint8Array {
  const out = new Uint8Array(r.w * r.h), half = Math.round(size / 2 / r.res), W = r.w + 1, sum = new Uint32Array(W * (r.h + 1)), least = share * (2 * half + 1) ** 2;
  for (let j = 0; j < r.h; j++) for (let i = 0, g = 0; i < r.w; i++) { const o = ((r.h - 1 - j) * r.w + i) * 3; if (pixelGrass(rgb[o], rgb[o + 1], rgb[o + 2])) g++; sum[(j + 1) * W + i + 1] = sum[j * W + i + 1] + g; }
  for (let j = half; j < r.h - half; j++) for (let i = half; i < r.w - half; i++) {
    const c = drawn[j * r.w + i];
    if ((c === C.road || c === C.cycle || c === C.footway) && sum[(j + half + 1) * W + i + half + 1] - sum[(j - half) * W + i + half + 1] - sum[(j + half + 1) * W + i - half] + sum[(j - half) * W + i - half] >= least) out[j * r.w + i] = 1;
  }
  return out;
}

export const CLASS_COLOUR: Record<SurveyClass, [number, number, number]> = {
  none: [178, 172, 150], road: [74, 74, 78], cycle: [205, 84, 74], footway: [214, 210, 202], grass: [118, 172, 84], loose: [196, 176, 128], water: [92, 142, 190], rail: [122, 100, 88], deck: [150, 120, 190],
};
export const FAULT_COLOUR: Record<Fault, [number, number, number]> = { mismatch: [230, 30, 30], deckless: [255, 0, 200], steep: [255, 150, 0], cut: [40, 60, 255] };
/** An RGB picture, north up: `cls` in its colours, or greyed with the faults on it. */
export function picture(r: Raster, cls: Uint8Array, faults?: Judged['fault']): Uint8Array {
  const out = new Uint8Array(r.w * r.h * 3);
  for (let j = 0; j < r.h; j++) for (let i = 0; i < r.w; i++) {
    const k = j * r.w + i, o = ((r.h - 1 - j) * r.w + i) * 3; let c: readonly number[] = CLASS_COLOUR[SURVEY_CLASSES[cls[k]]];
    if (faults) { const g = 205 + (c[0] + c[1] + c[2]) / 18; c = [g, g, g]; for (const f of ['cut', 'steep', 'deckless', 'mismatch'] as const) if (faults[f][k]) c = FAULT_COLOUR[f]; }
    out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2];
  }
  return out;
}
