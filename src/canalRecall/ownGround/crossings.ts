// The crossing register (lane G3, 2026-11-10): evidenced records for every vertical crossing, which the ground treats
// as truth where inference from tags and terrain has failed (pure, no DOM).
//
// User 2026-11-10, on the ring corridor ("I think you need to make some larger manual changes to the source data to
// model this correctly, yes?"): crossings guessed from OSM tags and the 2 m DTM drew a false 73 m rail span over the
// Piet Kranenbergpad, tunnel-portal boxes standing on grass at the Overschiestraat and Anthony Fokkerweg, and saddles
// under every deck. railViaducts.ts already carried one authored record (the Droogbak, BGT + AHN + panoramas); this
// generalises it: one record per vertical crossing in `data/crossings/<area>.json`, drafted from BGT, OSM and AHN by
// `scripts/crossings/draft.ts` and reviewed by eye against the PDOK orthophoto and a city panorama
// (`scripts/crossings/review-sheet.ts`), with the source ids and image ids kept as evidence.
//
// What the game takes from a record (`crossingIndex`, behind `?crossings=0`; byte-identical where no record lies):
//
//   spans    railSpans.ts infers a deck where a street passes under a track off the bridges. Inside a record's zone the
//            inferred spans go; the record's decks that carry rail, metro or tram become the spans instead (the track's
//            stretch inside such a deck polygon; a road deck with a tram on it, Delflandlaan over the Cornelis Lelylaan,
//            carries 'tram'). A `level`, `none` or `road-under` record makes none: the track stays on the ground.
//   cuts     tunnels.ts infers ramps and slots from OSM tunnel ways and a DTM scan. A record with `game.cuts: 'none'`
//            removes the cut stations inside its zone (a cut wholly inside goes); `'keep'` leaves them.
//   portals  `game.portals: 'listed'` keeps only the inferred mouths within PORTAL_MATCH_M of a listed portal, `'none'`
//            drops every mouth in the zone (the open sides of a slot stay open), `'keep'` leaves them.
//   caps     `heights.streetUnder` (NAP) with the deck polygons is the floor G1's deck caps flatten the relief to
//            (`floorCaps`); the runtime here does not cap (the relief is the published ground-height extract).
//   grade    `heights.gradeSides` is the rail or road level on each side (NAP), for railProfile.ts to follow (`OPEN`:
//            a1's rails lane owns the profile; the record carries the numbers).
//
// Heights are NAP metres (scene z = NAP − the relief's sceneDatumNAP). Coordinates are WGS84 [lng, lat].

import polygonClipping, { type Polygon } from 'polygon-clipping';
import type { Vec2 } from './surface.js';
import { coverSlot, cutBox, passageCut, type Cut, type CutWay } from './tunnels.js';
import type { RailSpan } from './railSpans.js';
import type { StructureKind } from './levels/levels.js';
// The runtime reads only the compact extract (`runtimeOf`, written by `scripts/crossings/compose.ts --runtime`): the
// authored files carry piers, evidence and binds (6.5 MB for the ring railway) the game never reads. The authored
// files are in crossingFiles.ts, for the scripts and tests.
import RUNTIME from '../../../data/crossings/runtime.json' with { type: 'json' };

export type LngLat = [number, number];

/**
 * rail-over-road   a rail (train, metro, tram) deck over a street, path or water-and-street passage
 * road-over-road   a road or path deck over another street or path
 * road-over-rail   a road or path deck over track (the track runs on the ground under it)
 * road-under       a street or path that dives under an embankment or a deck in a slot or tunnel (walls, portals)
 * level            the ways meet at the same level (a level crossing, a path beside a deck at grade)
 * none             no crossing at all: inference drew one that the photos show is not there
 */
export type CrossingKind = 'rail-over-road' | 'road-over-road' | 'road-over-rail' | 'road-under' | 'level' | 'none';
export const CROSSING_KINDS: readonly CrossingKind[] = ['rail-over-road', 'road-over-road', 'road-over-rail', 'road-under', 'level', 'none'];
export type Carries = 'rail' | 'metro' | 'tram' | 'road' | 'motorway' | 'cycle' | 'foot';

export interface CrossingDeck {
  ring: LngLat[];
  carries: Carries;
  /**
   * The carried way's heading over the deck, degrees clockwise from north, 0..180 (a line, not a direction). A track
   * becomes a span on a rail deck only where it runs within AXIS_TOL_DEG of this: a track crossing under the deck (the
   * museum tram under the ring decks at the Piet Kranenbergpad) lies inside the polygon in plan but is not on it.
   */
  axisDeg?: number;
  /** BGT overbruggingsdeel lokaal_ids the ring is the union of. */
  bgt?: string[];
}
export interface CrossingPortal { at: LngLat; /** Heading into the tunnel, degrees clockwise from north. */ headingDeg: number; /** A slot's open end: a headwall, no dark mouth. */ open?: boolean }

export interface CrossingRecord {
  id: string;
  label: string;
  /** The register file it lives in (data/crossings/<area>.json). */
  area: string;
  kind: CrossingKind;
  /**
   * The structure the levels model draws here when the rules (levels/levels.ts chooseStructure) would choose another:
   * the only source of a steel truss or masonry arches (plan section 11). Read by the levels tooling only.
   */
  structure?: StructureKind;
  /** The crossing's centre (where the ways cross). */
  at: LngLat;
  /** The region the record governs: inferred spans, cuts and portals inside it are replaced by the record. */
  zone: LngLat[];
  plan: {
    decks: CrossingDeck[];
    /** Piers and columns (BGT overbruggingsdeel pijler, kunstwerkdeel), polygons. */
    piers?: { ring: LngLat[]; bgt?: string }[];
    /** Retaining and wing walls not at a deck end (BGT scheiding_lijn muur), lines. */
    walls?: { line: LngLat[]; bgt?: string }[];
    /**
     * The deck's abutments: where the embankment or approach ends at the deck. A `line` is the wall face (BGT
     * scheiding_lijn muur) with the street on the deck's side; a `ring` is the abutment body (BGT overbruggingsdeel at
     * hoogteligging 0 beside the deck, or landhoofd). G1's caps stop at them; G2c makes each a step breakline
     * (high: `heights.gradeSides`, low: `heights.streetUnder`).
     */
    abutments?: { line?: LngLat[]; ring?: LngLat[]; bgt?: string }[];
    /** Tunnel parts (BGT tunneldeel, kunstwerkdeel), polygons. */
    tunnels?: { ring: LngLat[]; bgt?: string }[];
    portals?: CrossingPortal[];
  };
  /** NAP metres; absent: not measured (AHN has no data there or it is not meaningful for the kind). */
  heights: {
    /** The street or path level under the deck (AHN DTM just outside the open sides). With `streetsUnder`, the
     *  fallback and minimum for consumers that take one level. */
    streetUnder?: number;
    /** Every ground surface under the deck at its own level (2026-12-17, agreed with the deck lane): one entry per BGT
     *  ground polygon at hoogteligging 0 (wegdeel, ondersteunendWegdeel, begroeidTerreindeel, onbegroeidTerreindeel)
     *  that the deck covers, `ring` its part under the deck, `nap` the AHN DTM median read where AHN does not
     *  interpolate (outside the deck shadow), `source` the BGT id and how it was read. Approaches that rise to the
     *  deck at its ends are not streets under it. */
    streetsUnder?: { ring: LngLat[]; nap: number; source: string }[];
    /** The underside of the deck: estimated as deckTop − deckDepth where no measurement exists (`soffitEstimated`). */
    soffit?: number;
    soffitEstimated?: boolean;
    /** The deck's top (AHN DSM on the deck, rail or road surface). */
    deckTop?: number;
    /** The carried way's level just past each end (AHN DTM/DSM on the bed or the road). */
    gradeSides?: { at: LngLat; z: number }[];
  };
  /** OSM way ids over and under the crossing, and every BGT id the record rests on. */
  binds: { over: number[]; under: number[]; bgt: string[] };
  /** How the game treats inference in the zone (defaults by kind: `gameDefaults`). */
  game?: {
    cuts?: 'keep' | 'none';
    portals?: 'keep' | 'listed' | 'none';
    /**
     * Registered decks (`?dryWayDecks=registered`, registeredDecks.ts carriedVerdict): which OSM ways the record's road
     * decks carry where the rule (a road way inside the deck ring whose approaches stand at the deck's level, or tagged
     * bridge / layer >= 1) gets it wrong. `add`: carried whatever the tags and levels say; `drop`: never carried, even a
     * bridge-tagged way. OSM way ids; a way in both is invalid.
     */
    carriedWays?: { add?: number[]; drop?: number[] };
    /**
     * A `road-under` record's slot is a covered passage between its first two listed portals (tunnels.ts coverSlot):
     * the embankment and the street on it stay over the slot, which runs on under a roof with open lintels at the
     * portals (lane ground-tunnel-joins 2026-12-17, the Jan van Galenstraat cycle tunnel at A10 West). Absent: the slot
     * stays open over its whole length, as inferred.
     */
    covered?: boolean;
    /**
     * With `covered`: OSM way ids of the paths through the passage, the first its axis (lane covered-passages
     * 2026-12-18). No tunnel tag opens a slot there, so the record makes one (tunnels.ts passageCut) along the axis
     * between its first two portals, wide enough for the others, its floor at `heights.gradeSides` (the levels nearest
     * each portal) and its roof under `heights.deckTop` at least (a sunken road's street over the passage).
     */
    passage?: number[];
    /**
     * Drawn only with the store's `coveredPassages` (CrossingIndexOptions; the page's `?coveredPassages=1`, default off;
     * lane covered-passages-20261218 round 3): 'record', the whole record (one this lane added); 'covered', only its
     * `covered` and `passage` (a record that stood before the lane). Off, the place draws as before the lane.
     */
    coveredPassages?: 'record' | 'covered';
    /**
     * The record's heights.streetsUnder levels stay in the record but are left out of the runtime (runtimeOf): the
     * reason, who holds it and since when (e.g. `david-2026-12-17 level steps`). The street level is then streetUnder
     * alone (none without it). Lane viaduct-draw 2026-12-17: four hand records whose levels drew kerb-height steps
     * under the deck that tore the draped ground into slivers, held until David decides drawn or smoothed.
     */
    levelsHeld?: string;
    /**
     * The floor caps lay the record's whole region at its lowest level (heights.streetUnder or the lowest streetsUnder
     * polygon), not each polygon at its own (floorCaps): the reason (e.g. `david-2026-12-18 level steps smoothed`). The
     * levels stay in the runtime and in check:viaducts' saddle, which they can only lower. Lane viaduct-levels
     * 2026-12-18: the 0.1–0.3 m steps between the polygons tore the ground draped across them into slivers; ramps
     * between them tore it at their creases, so no general smoothing passed (see the lane's report), only this per record.
     */
    levelsFlat?: string;
    /**
     * The level model (`?levels=1`) leaves this record as today's default draws it: no registered deck, floor cap,
     * rail grade or envelope from it (levels/levelHeights.ts levelsDrawn, outsideLevelsOff). The record, its zone rules
     * and its pins stay. The reason (a lost blind review, a failing check). Nothing else reads it.
     */
    levelsOff?: string;
  };
  evidence: {
    /** Source descriptions with ids (BGT, OSM, AHN requests). */
    sources: string[];
    /** Orthophoto crops checked (scripts/crossings/review-sheet.ts output names, PDOK Actueel_orthoHR). */
    ortho: string[];
    /** City panorama ids checked (api.data.amsterdam.nl/panorama). */
    panoramas: string[];
    /** What the photos show, and why the record says what it says. */
    notes: string;
  };
  /** Where tags, the survey and the terrain disagree (from the draft), and how the review settled it. */
  disagreements?: string[];
  reviewed: { by: string; on: string; verdict: 'confirmed' | 'corrected' } | null;
  /**
   * Machine provenance (lane 0-B2, 2026-12-17): drafted and checked by scripts/crossings/auto.ts with no eye on the
   * photos; `checks` names every check it passed. Such a record acts like a reviewed one and carries `auto` in the
   * runtime extract, so auto records can be told apart, filtered or pulled back.
   */
  review?: { by: 'auto'; checks: string[]; at: string };
}

export interface CrossingFile { version: 1; area: string; description: string; records: CrossingRecord[] }

/** An inferred mouth within this of a listed portal is the record's portal, metres. */
export const PORTAL_MATCH_M = 15;
/** A record-made span reaches this far past the rail deck's polygon at each end (the fascia, the abutment's face), metres. */
export const RECORD_SPAN_PAD_M = 0;
/** A track within this of a rail deck's axis runs on the deck, degrees. */
export const AXIS_TOL_DEG = 30;
/** A cut with at least this share of its stations inside a `cuts: 'none'` zone goes whole. */
/** Scene z = NAP − 1.37 (groundStore.ts WATER_Z: canal −0.40 NAP); records carry NAP heights. */
export const SCENE_NAP_M = 1.37;
export const CUT_DROP_SHARE = 0.5;

export function gameDefaults(kind: CrossingKind): { cuts: 'keep' | 'none'; portals: 'keep' | 'listed' | 'none' } {
  switch (kind) {
    case 'road-under': return { cuts: 'keep', portals: 'listed' };
    case 'level': case 'none': return { cuts: 'none', portals: 'none' };
    // Under a deck a street runs on at grade: a cut there is the DTM's hole under the deck, not a trench.
    default: return { cuts: 'none', portals: 'none' };
  }
}

/** Problems with a record (empty: valid). */
export function validateRecord(r: CrossingRecord): string[] {
  const e: string[] = [];
  const ll = (p: unknown) => Array.isArray(p) && p.length === 2 && p.every(v => typeof v === 'number' && Number.isFinite(v)) && (p as number[])[0] > 4.6 && (p as number[])[0] < 5.2 && (p as number[])[1] > 52.2 && (p as number[])[1] < 52.5;
  const ring = (rg: unknown, min = 3) => Array.isArray(rg) && rg.length >= min && rg.every(ll);
  if (!/^[a-z0-9][a-z0-9-]*$/.test(r.id)) e.push(`${r.id}: id must be kebab-case`);
  if (!CROSSING_KINDS.includes(r.kind)) e.push(`${r.id}: unknown kind ${r.kind}`);
  if (!ll(r.at)) e.push(`${r.id}: at is not an Amsterdam [lng, lat]`);
  if (!ring(r.zone)) e.push(`${r.id}: zone needs at least 3 [lng, lat] points`);
  else if (!insideRing(r.zone.map(p => [p[0], p[1]] as Vec2), r.at[0], r.at[1])) e.push(`${r.id}: at lies outside its zone`);
  for (const d of r.plan.decks) { if (!ring(d.ring)) e.push(`${r.id}: a deck ring is not a polygon`); }
  for (const a of r.plan.abutments ?? []) if (!(a.line ? a.line.length >= 2 && a.line.every(ll) : a.ring ? ring(a.ring) : false)) e.push(`${r.id}: an abutment needs a line or a ring`);
  for (const p of r.plan.portals ?? []) if (!ll(p.at) || !(p.headingDeg >= 0 && p.headingDeg < 360)) e.push(`${r.id}: bad portal`);
  if ((r.kind === 'rail-over-road') && !r.plan.decks.some(d => d.carries === 'rail' || d.carries === 'metro' || d.carries === 'tram')) e.push(`${r.id}: a rail-over-road record needs a deck that carries rail`);
  for (const d of r.plan.decks) if ((d.carries === 'rail' || d.carries === 'metro' || d.carries === 'tram') && !(d.axisDeg !== undefined && d.axisDeg >= 0 && d.axisDeg < 180)) e.push(`${r.id}: a deck carrying ${d.carries} needs axisDeg (0..180)`);
  if ((r.kind === 'road-over-road' || r.kind === 'road-over-rail') && !r.plan.decks.length) e.push(`${r.id}: a ${r.kind} record needs its deck`);
  const h = r.heights;
  for (const [k, v] of Object.entries(h)) if (typeof v === 'number' && !(v > -20 && v < 40)) e.push(`${r.id}: heights.${k} ${v} is not a NAP level here`);
  if (h.soffit !== undefined && h.deckTop !== undefined && !(h.soffit < h.deckTop)) e.push(`${r.id}: soffit above the deck top`);
  if (h.soffit !== undefined && h.streetUnder !== undefined && !(h.soffit > h.streetUnder)) e.push(`${r.id}: soffit under the street`);
  for (const [i, su] of (h.streetsUnder ?? []).entries()) {
    if (!ring(su.ring)) e.push(`${r.id}: streetsUnder[${i}] ring is not a polygon`);
    if (!(typeof su.nap === 'number' && su.nap > -20 && su.nap < 40)) e.push(`${r.id}: streetsUnder[${i}].nap ${su.nap} is not a NAP level here`);
    else if (h.soffit !== undefined && !(su.nap < h.soffit)) e.push(`${r.id}: streetsUnder[${i}] at ${su.nap} is not under the soffit ${h.soffit}`);
    if (!su.source) e.push(`${r.id}: streetsUnder[${i}] needs its source`);
  }
  if (h.streetsUnder && !h.streetsUnder.length) e.push(`${r.id}: streetsUnder empty (leave it out)`);
  if (!r.evidence?.sources?.length) e.push(`${r.id}: no evidence sources`);
  if (r.reviewed && (!r.evidence.ortho.length || !r.evidence.panoramas.length)) e.push(`${r.id}: reviewed without an orthophoto and a panorama`);
  if (r.reviewed && !/^\d{4}-\d{2}-\d{2}$/.test(r.reviewed.on)) e.push(`${r.id}: reviewed.on must be YYYY-MM-DD`);
  const cw = r.game?.carriedWays;
  if (cw) {
    const ids = (v: unknown) => v === undefined || (Array.isArray(v) && v.every(n => Number.isInteger(n) && n > 0));
    if (!ids(cw.add) || !ids(cw.drop)) e.push(`${r.id}: game.carriedWays add/drop must be lists of OSM way ids`);
    else if ((cw.add ?? []).some(n => (cw.drop ?? []).includes(n))) e.push(`${r.id}: game.carriedWays lists a way in both add and drop`);
    if (!r.plan.decks.some(d => d.carries === 'road' || d.carries === 'motorway' || d.carries === 'cycle' || d.carries === 'foot')) e.push(`${r.id}: game.carriedWays on a record without a road deck`);
  }
  if (r.game?.levelsFlat !== undefined && (typeof r.game.levelsFlat !== 'string' || !r.game.levelsFlat.trim() || !r.heights.streetsUnder?.length || r.game.levelsHeld !== undefined)) e.push(`${r.id}: game.levelsFlat needs a reason and heights.streetsUnder, and not with levelsHeld`);
  if (r.game?.levelsHeld !== undefined && (typeof r.game.levelsHeld !== 'string' || !r.game.levelsHeld.trim() || !r.heights.streetsUnder?.length)) e.push(`${r.id}: game.levelsHeld needs a reason and heights.streetsUnder to hold`);
  if (r.game?.levelsOff !== undefined && (typeof r.game.levelsOff !== 'string' || !r.game.levelsOff.trim())) e.push(`${r.id}: game.levelsOff needs a reason`);
  if (r.game?.covered && (r.kind !== 'road-under' || (r.plan.portals?.length ?? 0) < 2)) e.push(`${r.id}: game.covered needs a road-under record with two portals`);
  if (r.game?.passage && (!r.game.covered || !r.game.passage.length)) e.push(`${r.id}: game.passage needs game.covered and at least one way`);
  if (r.game?.coveredPassages !== undefined && ((r.game.coveredPassages !== 'record' && r.game.coveredPassages !== 'covered') || !r.game.covered)) e.push(`${r.id}: game.coveredPassages is 'record' or 'covered', on a game.covered record`);
  if (r.review && (r.review.by !== 'auto' || !r.review.checks?.length || !/^\d{4}-\d{2}-\d{2}$/.test(r.review.at))) e.push(`${r.id}: review must be { by: 'auto', checks: [...], at: YYYY-MM-DD }`);
  if (r.review && r.reviewed) e.push(`${r.id}: reviewed by eye and auto at once (drop review)`);
  return e;
}

export function validateFile(f: CrossingFile): string[] {
  const e: string[] = [];
  if (f.version !== 1) e.push(`${f.area}: version must be 1`);
  const ids = new Set<string>();
  for (const r of f.records) {
    if (ids.has(r.id)) e.push(`${r.id}: duplicate id`);
    ids.add(r.id);
    if (r.area !== f.area) e.push(`${r.id}: area ${r.area} in file ${f.area}`);
    e.push(...validateRecord(r));
  }
  return e;
}

/**
 * What the runtime reads of a record (`crossingIndex`, `floorCaps`): a CrossingRecord without its label, piers,
 * walls, tunnels, binds, evidence and disagreements. A CrossingRecord is one. The tunnel polygons (93 KB of the
 * 118 KB extract) are left out: nothing at runtime reads them; G2's offline bake reads the authored files.
 */
export interface CrossingRuntime {
  id: string;
  kind: CrossingKind;
  at: LngLat;
  zone: LngLat[];
  plan: {
    decks: Pick<CrossingDeck, 'ring' | 'carries' | 'axisDeg'>[];
    abutments?: { line?: LngLat[]; ring?: LngLat[] }[];
    portals?: CrossingPortal[];
  };
  /** The record's heights; streetsUnder without its sources and with touching entries merged (`mergeStreetsUnder`). */
  heights: Omit<CrossingRecord['heights'], 'streetsUnder'> & { streetsUnder?: RuntimeStreetUnder[] };
  game?: CrossingRecord['game'];
  reviewed: CrossingRecord['reviewed'] | true;
  /** An auto-checked record (CrossingRecord.review), not read by eye. */
  auto?: true;
}
export interface CrossingRuntimeFile { version: 1; records: CrossingRuntime[] }

/** Runtime coordinates: 6 decimals of a degree (≤ 0.11 m). Heights: centimetres. */
const rd = (v: number) => Math.round(v * 1e6) / 1e6, rh = (v: number) => Math.round(v * 100) / 100;
const rp = (p: LngLat): LngLat => [rd(p[0]), rd(p[1])];
const rr = (ring: readonly LngLat[]): LngLat[] => {
  const out: LngLat[] = [];
  for (const p of ring) { const q = rp(p), l = out[out.length - 1]; if (!l || l[0] !== q[0] || l[1] !== q[1]) out.push(q); }
  return out;
};
/** The compact runtime extract of the authored records: reviewed and auto-checked ones only, the fields the game reads, rounded. */
/**
 * `to` (levels step 2, only in the levels heights, levels/levelHeights.ts; never in runtime.json): the level runs
 * linearly from `nap` at `from` to `to.nap` at `to.at` along the line between them (the street's own long profile
 * under the deck). Absent: flat at `nap`.
 */
export interface RuntimeStreetUnder { ring: LngLat[]; nap: number; from?: LngLat; to?: { at: LngLat; nap: number } }
/** Entries whose levels lie within this of each other and whose rings touch merge into one in the runtime. */
export const STREETS_MERGE_M = 0.1;
const ringArea = (r: readonly LngLat[]) => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a / 2); };
/**
 * The runtime's streetsUnder for one record: touching entries (their union one polygon without holes) whose levels
 * all lie within STREETS_MERGE_M merge into one, at the area-weighted mean level. Greedy, largest first; an entry
 * that would widen a group past the limit or open a hole in it stays apart. Sources are left to the register.
 */
export function mergeStreetsUnder(entries: readonly { ring: readonly LngLat[]; nap: number }[]): RuntimeStreetUnder[] {
  const items = entries.map(e => ({ ring: e.ring.map(p => [p[0], p[1]] as LngLat), nap: e.nap, area: ringArea(e.ring) })).sort((a, b) => b.area - a.area);
  const groups: { ring: LngLat[]; lo: number; hi: number; sum: number; area: number }[] = [];
  for (const it of items) {
    let merged = false;
    for (const g of groups) {
      const lo = Math.min(g.lo, it.nap), hi = Math.max(g.hi, it.nap);
      if (hi - lo > STREETS_MERGE_M + 1e-9) continue;
      let u: ReturnType<typeof polygonClipping.union>;
      try { u = polygonClipping.union([[...g.ring, g.ring[0]]] as Polygon, [[...it.ring, it.ring[0]]] as Polygon); } catch { continue; }
      if (u.length !== 1 || u[0].length !== 1) continue;
      g.ring = u[0][0].slice(0, -1) as LngLat[]; g.lo = lo; g.hi = hi; g.sum += it.nap * it.area; g.area += it.area; merged = true; break;
    }
    if (!merged) groups.push({ ring: it.ring, lo: it.nap, hi: it.nap, sum: it.nap * it.area, area: it.area });
  }
  return groups.map(g => ({ ring: g.ring, nap: g.area > 0 ? g.sum / g.area : g.lo }));
}

export function runtimeOf(records: readonly CrossingRecord[]): CrossingRuntimeFile {
  return {
    version: 1,
    records: records.filter(r => r.reviewed || r.review?.by === 'auto').map(r => {
      const h = r.heights, pl = r.plan;
      const heights: CrossingRuntime['heights'] = {
        ...(h.streetUnder !== undefined ? { streetUnder: rh(h.streetUnder) } : {}),
        ...(h.streetsUnder?.length && !r.game?.levelsHeld ? { streetsUnder: mergeStreetsUnder(h.streetsUnder).map(su => ({ ring: rr(su.ring), nap: rh(su.nap) || 0 })) } : {}),
        ...(h.soffit !== undefined ? { soffit: rh(h.soffit) } : {}),
        ...(h.soffitEstimated ? { soffitEstimated: true } : {}),
        ...(h.deckTop !== undefined ? { deckTop: rh(h.deckTop) } : {}),
        ...(h.gradeSides?.length ? { gradeSides: h.gradeSides.map(g => ({ at: rp(g.at), z: rh(g.z) })) } : {}),
      };
      return {
        id: r.id, kind: r.kind, at: rp(r.at), zone: rr(r.zone),
        plan: {
          decks: pl.decks.map(d => ({ ring: rr(d.ring), carries: d.carries, ...(d.axisDeg !== undefined ? { axisDeg: d.axisDeg } : {}) })),
          ...(pl.abutments?.length ? { abutments: pl.abutments.map(a => ({ ...(a.line ? { line: rr(a.line) } : {}), ...(a.ring ? { ring: rr(a.ring) } : {}) })) } : {}),
          ...(pl.portals?.length ? { portals: pl.portals.map(p => ({ at: rp(p.at), headingDeg: p.headingDeg, ...(p.open ? { open: true } : {}) })) } : {}),
        },
        heights, ...(r.game ? { game: r.game } : {}), reviewed: true as const, ...(!r.reviewed ? { auto: true as const } : {}),
      };
    }),
  };
}

/** The records the game reads (data/crossings/runtime.json; reviewed records only take effect: `crossingIndex`). */
// JSON imports widen tuples to number[]; crossings.test.ts checks the extract equals runtimeOf(the authored files).
export const CROSSINGS: readonly CrossingRuntime[] = (RUNTIME as unknown as CrossingRuntimeFile).records;

/** Two line headings (0..180) within AXIS_TOL_DEG. */
const alongAxis = (a: number, b: number) => { const d = Math.abs(a - b) % 180; return Math.min(d, 180 - d) <= AXIS_TOL_DEG; };

/** Even-odd point in polygon. */
export function insideRing(ring: readonly Vec2[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

const RAIL_CARRIES: ReadonlySet<Carries> = new Set(['rail', 'metro', 'tram']);

interface Placed { r: CrossingRuntime; zone: Vec2[]; box: [number, number, number, number]; railDecks: { ring: Vec2[]; axis: number }[]; portals: Vec2[]; game: { cuts: 'keep' | 'none'; portals: 'keep' | 'listed' | 'none' } }

export interface CrossingIndex {
  /** Records placed (reviewed ones; `drafts` adds the rest, for diagnostics). */
  readonly size: number;
  /** The record whose zone holds (x, y), local frame. */
  at(x: number, y: number): CrossingRuntime | null;
  /**
   * The spans of one track: inferred spans whose trigger lies in a zone go, and a rail-over-road record's rail decks
   * the track runs through become spans (s along the track's points, `clear` from the record's heights or the
   * inferred span it replaces). `points` is the track's polyline in the local frame. `levelAt(s)` (the track's bed,
   * scene z) keeps a track at street level under the deck from becoming a span: a station counts as on the deck only
   * when its level is nearer the record's deck top than its street (the Kimpoweg tram under the Sloterdijk metro
   * viaduct, user report #13).
   */
  spans(points: readonly Vec2[], inferred: readonly RailSpan[], bridge: boolean, levelAt?: (s: number) => number): RailSpan[];
  /**
   * The cuts with the records applied (zones with `cuts: 'none'` cut out, portals filtered). Stats in `stats`. With
   * `relief` (the bare relief), a slot in a `game.covered` zone is covered between the record's portals (coverSlot).
   */
  cuts(cuts: readonly Cut[], stats?: CrossingCutStats, relief?: (x: number, y: number) => number): Cut[];
  /**
   * The covered passages (`game.passage`) whose first portal lies `within`: a slot along the record's axis way
   * (tunnels.ts passageCut) covered between its portals (coverSlot), the roof at least the record's deckTop. `ways`
   * are the planner's candidate roads (cutWays), `relief` the bare relief, `datum` the scene's NAP datum.
   */
  passages(ways: readonly CutWay[], within: (p: Vec2) => boolean, relief: (x: number, y: number) => number, datum: number): Cut[];
  /** A covered passage's first portal lies in this box (local frame): its cell plans cuts even with no tunnel way. */
  passageIn(box: readonly [number, number, number, number]): boolean;
}
export interface CrossingCutStats { dropped: number; sliced: number; portalsDropped: number }

/**
 * Place the records in the local frame (`project`). Only reviewed records act unless `drafts` (a draft is a guess like
 * the inference it would replace). An empty index changes nothing: `spans` and `cuts` return their input.
 */
/**
 * Options of the crossing index. `coveredPassages` (lane covered-passages-20261218 round 3; default off, the page's
 * `?coveredPassages=1` on): the records marked `game.coveredPassages` (the lane's covered passages) count. Off, a
 * 'record' one is left out of the index and a 'covered' one loses its covered and passage, so those places draw as
 * before the lane.
 */
export interface CrossingIndexOptions { drafts?: boolean; coveredPassages?: boolean }

export function crossingIndex(records: readonly CrossingRuntime[], project: (p: LngLat) => Vec2, opts: CrossingIndexOptions = {}): CrossingIndex {
  const optIn = (r: CrossingRuntime): CrossingRuntime | null => {
    const g = r.game?.coveredPassages;
    if (!g || opts.coveredPassages) return r;
    if (g === 'record') return null;
    const { covered: _c, passage: _p, coveredPassages: _o, ...game } = r.game!;
    return { ...r, game };
  };
  const placed: Placed[] = records.filter(r => opts.drafts || r.reviewed).map(optIn).filter((r): r is CrossingRuntime => !!r).map(r => {
    const zone = r.zone.map(project), xs = zone.map(p => p[0]), ys = zone.map(p => p[1]);
    return {
      r, zone, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
      railDecks: r.kind !== 'level' && r.kind !== 'none' && r.kind !== 'road-under' ? r.plan.decks.filter(d => RAIL_CARRIES.has(d.carries) && d.axisDeg !== undefined).map(d => ({ ring: d.ring.map(project), axis: d.axisDeg! })) : [],
      portals: (r.plan.portals ?? []).map(p => project(p.at)),
      game: { ...gameDefaults(r.kind), ...(r.game ?? {}) },
    };
  });
  const find = (x: number, y: number): Placed | null => placed.find(p => x >= p.box[0] && x <= p.box[2] && y >= p.box[1] && y <= p.box[3] && insideRing(p.zone, x, y)) ?? null;
  return {
    size: placed.length,
    at(x, y) { return find(x, y)?.r ?? null; },
    spans(points, inferred, bridge, levelAt) {
      if (!placed.length || points.length < 2) return inferred.slice();
      const kept = inferred.filter(sp => !find(sp.at[0], sp.at[1]));
      if (bridge) return kept;
      // The track's stretch inside each rail deck: stations every metre, runs of inside stations.
      const cum = [0];
      for (let i = 1; i < points.length; i++) cum.push(cum[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
      const total = cum[cum.length - 1];
      const at = (s: number): Vec2 => {
        let i = 0;
        while (i + 2 < points.length && cum[i + 1] < s) i++;
        const a = points[i], b = points[i + 1], f = Math.max(0, Math.min(1, (s - cum[i]) / (cum[i + 1] - cum[i] || 1)));
        return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
      };
      // The track's heading at s (degrees clockwise from north, a line: 0..180), in the local frame (x east, y north).
      const headingAt = (s: number) => {
        let i = 0;
        while (i + 2 < points.length && cum[i + 1] < s) i++;
        const dx = points[i + 1][0] - points[i][0], dy = points[i + 1][1] - points[i][1];
        return ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 180;
      };
      const made: RailSpan[] = [];
      for (const p of placed) {
        if (!p.railDecks.length) continue;
        // Track level vs the record's deck: above the midway between street and deck top (NAP, scene z + SCENE_NAP_M).
        const h0 = p.r.heights, mid = h0.deckTop !== undefined && h0.streetUnder !== undefined ? (h0.deckTop + h0.streetUnder) / 2 : null;
        const onDeckLevel = (s: number) => !levelAt || mid === null || levelAt(s) + SCENE_NAP_M > mid;
        let run: [number, number] | null = null;
        const close = () => {
          if (!run) return;
          const [s0, s1] = run, mid = at((s0 + s1) / 2), h = p.r.heights;
          const clear = h.deckTop !== undefined && h.streetUnder !== undefined ? +(h.deckTop - h.streetUnder).toFixed(2) : (inferred.find(sp => find(sp.at[0], sp.at[1]) === p)?.clear ?? 0);
          if (s1 - s0 >= 2) made.push({ s0: Math.max(0, s0 - RECORD_SPAN_PAD_M), s1: Math.min(total, s1 + RECORD_SPAN_PAD_M), clear, at: mid });
          run = null;
        };
        for (let s = 0; s <= total + 1e-9; s += 1) {
          const q = at(Math.min(s, total));
          const inside = q[0] >= p.box[0] && q[0] <= p.box[2] && q[1] >= p.box[1] && q[1] <= p.box[3] && p.railDecks.some(d => insideRing(d.ring, q[0], q[1]) && alongAxis(headingAt(Math.min(s, total)), d.axis)) && onDeckLevel(Math.min(s, total));
          if (inside) run = run ? [run[0], Math.min(s, total)] : [Math.min(s, total), Math.min(s, total)];
          else close();
        }
        close();
      }
      return [...kept, ...made].sort((a, b) => a.s0 - b.s0);
    },
    passages(ways, within, relief, datum) {
      const out: Cut[] = [];
      for (const p of placed) {
        const ids = p.r.game?.passage;
        if (!ids?.length || !p.r.game?.covered || p.portals.length < 2 || !within(p.portals[0])) continue;
        const axis = ways.find(w => w.id === ids[0]);
        if (!axis) continue;
        const others = ids.slice(1).map(id => ways.find(w => w.id === id)).filter((w): w is CutWay => !!w);
        const ends: [Vec2, Vec2] = [p.portals[0], p.portals[1]], gs = p.r.heights.gradeSides ?? [];
        // The floor level at each portal: the record's grade side nearest it (NAP), within 15 m.
        const levelAt = (q: Vec2) => { let best: number | null = null, d = 15; for (const g of gs) { const [gx, gy] = project(g.at); const e = Math.hypot(gx - q[0], gy - q[1]); if (e < d) { d = e; best = g.z - datum; } } return best; };
        const la = levelAt(ends[0]), lb = levelAt(ends[1]);
        const slot = passageCut(axis, others, ends, relief, la !== null && lb !== null ? [la, lb] : undefined);
        if (!slot) continue;
        const top = p.r.heights.deckTop !== undefined ? p.r.heights.deckTop - datum : -Infinity;
        const covered = coverSlot(slot, ends, relief, top);
        if (covered) out.push(covered);
      }
      return out;
    },
    passageIn(box) {
      return placed.some(p => !!p.r.game?.passage?.length && p.portals.length >= 2 && p.portals[0][0] >= box[0] && p.portals[0][0] < box[2] && p.portals[0][1] >= box[1] && p.portals[0][1] < box[3]);
    },
    cuts(cuts, stats, relief) {
      if (!placed.length) return cuts.slice();
      const out: Cut[] = [];
      for (const c of cuts) {
        const box = c.bbox, near = placed.filter(p => p.box[0] <= box[2] && box[0] <= p.box[2] && p.box[1] <= box[3] && box[1] <= p.box[3]);
        if (!near.length) { out.push(c); continue; }
        const zoneOf = (i: number) => near.find(p => insideRing(p.zone, c.x[i], c.y[i])) ?? null;
        const zones = c.x.map((_, i) => zoneOf(i));
        const cutOut = zones.map(z => !!z && z.game.cuts === 'none');
        const n = cutOut.filter(Boolean).length;
        let pieces: Cut[];
        if (!n) pieces = [c];
        else if (n >= CUT_DROP_SHARE * c.x.length) { if (stats) stats.dropped++; continue; }
        else {
          pieces = [];
          for (let i = 0; i < cutOut.length;) {
            if (cutOut[i]) { i++; continue; }
            let j = i;
            while (j + 1 < cutOut.length && !cutOut[j + 1]) j++;
            if (j > i) pieces.push(slice(c, i, j));
            i = j + 1;
          }
          if (stats) stats.sliced++;
        }
        for (const piece of pieces) {
          const keepPortal = (pt: Cut['portals'][number]) => {
            const x = piece.x[pt.at], y = piece.y[pt.at], z = near.find(p => insideRing(p.zone, x, y));
            if (!z || z.game.portals === 'keep') return true;
            if (z.game.portals === 'none') return false;
            return z.portals.some(q => Math.hypot(q[0] - x, q[1] - y) <= PORTAL_MATCH_M);
          };
          const portals = piece.portals.filter(keepPortal);
          if (stats) stats.portalsDropped += piece.portals.length - portals.length;
          const kept = portals.length === piece.portals.length ? piece : { ...piece, portals };
          // A covered passage (game.covered): the slot's stations nearest the record's first two portals bound its roof.
          const mid = kept.x.length >> 1, zone = relief && kept.kind === 'slot' ? near.find(p => p.r.game?.covered && p.portals.length >= 2 && insideRing(p.zone, kept.x[mid], kept.y[mid])) : undefined;
          const covered = zone ? coverSlot(kept, [zone.portals[0], zone.portals[1]], relief!) : null;
          out.push(covered ?? kept);
        }
      }
      return out;
    },
  };
}

/** A cut's stations [i, j] as its own cut (tunnels.ts sliceCut, plus the median arrays). */
function slice(c: Cut, i: number, j: number): Cut {
  const pick = <T>(a: T[]) => a.slice(i, j + 1);
  const out: Cut = {
    ...c, id: `${c.id}/x${i}`, x: pick(c.x), y: pick(c.y), s: pick(c.s).map(v => v - c.s[i]), floor: pick(c.floor), left: pick(c.left), right: pick(c.right),
    wallL: pick(c.wallL), wallR: pick(c.wallR), rimL: pick(c.rimL), rimR: pick(c.rimR),
    ...(c.gapL ? { gapL: pick(c.gapL), gapR: pick(c.gapR!), nfL: pick(c.nfL!), nfR: pick(c.nfR!) } : {}),
    ...(c.medL ? { medL: pick(c.medL), medR: pick(c.medR!) } : {}),
    portals: c.portals.filter(p => p.at >= i && p.at <= j).map(p => ({ ...p, at: p.at - i })),
  };
  out.bbox = cutBox(out);
  return out;
}

/**
 * The floor caps a record implies (G1 item 1 reads these): each deck polygon over land with the street level under it.
 * Planar rings in `project`'s frame, NAP levels. Records without a measured street level give none. `levels`: the
 * record's `heights.streetsUnder` (each ground polygon under the deck at its own level; absent without them): inside
 * one the cap is its level, elsewhere in the rings `streetNAP` (streetUnder, else the lowest of the levels). Lowest
 * first: where two survey polygons overlap (a sliver, Amstelveenseweg 0.45 / 0.70 NAP) the first holding a point, the
 * lower, is its level, in the bake, the runtime caps and check:viaducts alike (caps only lower).
 */
/** The gradient [ox, oy, gx, gy] of a level running from z0 at a to z1 at b (along the line a→b; flat across it). */
/** A sloped level's gradient from `from` (z0) to `to` (z1): [ox, oy, gx, gy] (groundV2Caps.ts FloorCap.grad). */
export function slopeOf(a: Vec2, z0: number, b: Vec2, z1: number): readonly [number, number, number, number] {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1;
  return [a[0], a[1], (z1 - z0) * dx / l2, (z1 - z0) * dy / l2];
}

export function floorCaps(records: readonly CrossingRuntime[], project: (p: LngLat) => Vec2): { id: string; rings: Vec2[][]; streetNAP: number; levels?: { ring: Vec2[]; nap: number; grad?: readonly [number, number, number, number] }[] }[] {
  return records.filter(r => r.reviewed && (r.heights.streetUnder !== undefined || r.heights.streetsUnder?.length) && r.plan.decks.length && r.kind !== 'level' && r.kind !== 'none')
    .map(r => {
      const su = r.heights.streetsUnder;
      // game.levelsFlat: the whole region at the lowest level, no level polygons (no steps).
      if (r.game?.levelsFlat && su?.length) return { id: r.id, rings: r.plan.decks.map(d => d.ring.map(project)), streetNAP: Math.min(r.heights.streetUnder ?? Infinity, ...su.map(s => s.nap)) };
      return {
        id: r.id, rings: r.plan.decks.map(d => d.ring.map(project)), streetNAP: r.heights.streetUnder ?? Math.min(...su!.map(s => s.nap)),
        ...(su?.length ? { levels: su.map(s => ({ ring: s.ring.map(project), nap: s.nap, ...(s.to && s.from ? { grad: slopeOf(project(s.from), s.nap, project(s.to.at), s.to.nap) } : {}) })).sort((a, b) => a.nap - b.nap) } : {}),
      };
    });
}
