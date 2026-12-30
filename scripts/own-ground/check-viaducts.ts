// check:viaducts (lane viaduct-decks-20261217): every reviewed crossing record with a dry deck, built as the worker
// builds it (GroundStore.cellInput + buildCell) with `dryWayDecks: 'registered'` (the after) and with today's defaults
// (the before), measured against viaductCheck.ts VIADUCT_LIMITS:
//
//   saddle      the relief (what streets and land drape on) inside the record's deck rings over heights.streetUnder, less
//               what the abutments' taper allows there (groundV2Caps.ts capAllowance: CAP_GRADE down from the ground
//               outside a ring's edge, in either state)
//   clearance   where a street (OSM, not a bridge) crosses a carried way inside the rings and the record's headroom
//               (deckTop - streetUnder) is >= 2.5 m: the carried surface drawn there over the lowest surface drawn there
//   end step    along each carried way, 6 m either side of where it leaves the rings: the largest jump in its drawn
//               surface every 0.1 m, less a 20 % grade
//   road        road decks: the carried way's stations inside the rings with a road surface drawn at the deck's level
//   grounded    road decks: survey deck-level road (h >= 1) inside the rings drawn within 0.5 m of the relief (or of the
//               street level, where the abutments' taper lifts the relief) where the record's deck stands >= 2.5 m over
//               its street
//   edges       (registered state) viaductCheck.ts edgeFaults in a band of EDGE_BAND_M either side of the rings' edges:
//               poke, z-fight, crack, severe float and torn slivers where the capped floor meets the ground around it.
//               Held under check-viaducts.edges.json (the reading + 5 %, a ratchet: lower it when a record gets better)
//
// The registered state is the gate: a record that fails and is not in KNOWN_FAILING (with its reason) fails the check,
// and so does one in KNOWN_FAILING that now passes (take it off the list). Thresholds are not loosened to pass a record.
//
//   node --import tsx scripts/own-ground/check-viaducts.ts                 # both states, the gate on the registered one
//   … --records=a10-basisweg,overschiestraat-underpass   --json=out.json   --registered-only
//   … --drafts=data/crossings/viaducts-auto.json   measure that file's drafts held out of the runtime by check:viaducts
//       (no review, notes "Out of the runtime: check:viaducts fails"), added to the register as auto records for the
//       run, and only them: how the records lane's drawfail rows draw today (scripts/crossings/auto.ts re-admits them
//       from this run's --json)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { dirname, join } from 'node:path';
import { GroundStore, fromLocal, toLocal, waterTest } from '../../src/canalRecall/ownGround/groundStore.ts';
import { buildCell, GROUND_LAYERS, type BuiltCell, type GroundLayer } from '../../src/canalRecall/ownGround/groundCell.ts';
import { LEVELS_HEIGHTS_PATH, withLevelHeights, type LevelHeightsFile } from '../../src/canalRecall/ownGround/levels/levelHeights.ts';
import { CROSSINGS, insideRing, slopeOf, runtimeOf, type CrossingFile, type CrossingRuntime } from '../../src/canalRecall/ownGround/crossings.ts';
import { RoadIndex } from '../../src/canalRecall/ownGround/roadSurfaces.ts';
import { carriedStretches, ROAD_CARRIES, registeredRoadDecks } from '../../src/canalRecall/ownGround/registeredDecks.ts';
import { wayDeckHighway } from '../../src/canalRecall/ownGround/wayDecks.ts';
import { clearance, EDGE_BAND_M, edgeFaults, endStep, END_STEP_SPACING_M, GROUNDED_M, saddle, VIADUCT_LIMITS, viaductFailures, type EdgeFaults, type ViaductMeasures } from '../../src/canalRecall/ownGround/viaductCheck.ts';
import { auditCell } from '../../src/canalRecall/ownGround/groundAudit.ts';
import { capAllowance, floorCapsNear } from '../../src/canalRecall/ownGround/groundV2Caps.ts';
import type { Vec2 } from '../../src/canalRecall/ownGround/surface.ts';

const ROOT = 'public/data/extracts/amsterdam';
const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const read = async (p: string) => { const f = join(ROOT, p); if (!existsSync(f)) throw new Error(`${p}: missing`); const b = readFileSync(f); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };

/**
 * Records that fail with the registered state on today, and why (measured 2026-12-17; see the hand-back). A record
 * here that passes, or one failing that is not here, fails the check.
 */
export const KNOWN_FAILING: Readonly<Record<string, string>> = JSON.parse(readFileSync(new URL('./check-viaducts.known.json', import.meta.url), 'utf8')) as Record<string, string>;

/**
 * Named places (reported on the ride, Lane 0): each must be among the measured records, and prints its verdict by name.
 * Overschiestraat: the A10 over the Overschiestraat underpass (feedback 2026-12-17); Changiweg: the A10's ramps over the
 * rail at the Changiweg. Neither carriageway is bridge-tagged in OSM: registered decks carry them by levels.
 */
export const NAMED_PLACES: readonly { record: string; name: string; at: [number, number]; note?: string }[] = [
  { record: 'overschiestraat-underpass', name: 'Overschiestraat under the A10', at: [4.84109, 52.34334] },
  { record: 'a10-changiweg-over-rail', name: 'Changiweg ramps over the rail', at: [4.84428, 52.38927] },
  // David's ride 2026-12-17 (build 4167d0c, ?dryWayDecks=registered&at=52.37313,4.83341,90, looking east along the cycle
  // path under the ring decks): torn paving and grass up the abutment slope, grass through the paving between the
  // piers, the far deck on a sliver of wall. Its edge faults are pinned (check-viaducts.edges.json) like every record's.
  { record: 'jan-van-galenstraat-ring-rail', name: 'Jan van Galenstraat edges', at: [4.83341, 52.37313], note: 'David ride 2026-12-17 Jan van Galenstraat edges' },
];

/** The edge-fault ceilings per record (m2; viaductCheck.ts edgeFaults total), measured on the registered state. */
export const EDGE_CEILINGS: Readonly<Record<string, number>> = JSON.parse(readFileSync(new URL('./check-viaducts.edges.json', import.meta.url), 'utf8')) as Record<string, number>;
/**
 * Deck ends (lane deck-ends-20261218, David's registered-deck blind sheet: (a) sawtooth teeth where the carriageways
 * meet a road deck over a motorway, (d) road pieces that do not line up across the deck-end joint, (e) ragged ends of a
 * road deck over rail). Per record, at every carried road's ring exit:
 *   teethM     metres of road drawn on the lines DECK_END_LINES_M outside the exit, beside the carried road (walked out
 *              while road, outside the rings, the relief DECK_END_LEVEL_AT_M out level with the line's), more than
 *              DECK_END_TOOTH_M under the carried road on that line
 *   jointM     metres across the exit line where the road 0.5 m inside stands at the deck's level and the road 0.5 m
 *              outside is more than 0.15 m off it; jointMaxM the largest offset
 * DECK_END_PINS holds named places to ceilings (measured on lane/deck-ends-20261218; each fails on 1bcfa9949e).
 */
export const DECK_END_LINES_M = [1, 2, 3, 4, 5, 6], DECK_END_REACH_M = 12, DECK_END_TOOTH_M = 0.5, DECK_END_LEVEL_AT_M = 14;
interface DeckEnds { teethM: number; jointM: number; jointMaxM: number; worst: [number, number, number] | null }
export const DECK_END_PINS: Readonly<Record<string, { cls: 'a' | 'd' | 'e'; teethM?: number; jointM?: number; why: string }>> = JSON.parse(readFileSync(new URL('./check-viaducts.deck-ends.json', import.meta.url), 'utf8')) as Record<string, { cls: 'a' | 'd' | 'e'; teethM?: number; jointM?: number; why: string }>;
/** How far along a way from its crossing with a carried way approachAt looks for its relief outside the rings, metres. */
const APPROACH_REACH_M = 15;
const EDGE_SLACK = 1.05;

const NOT_SURFACE = new Set<GroundLayer>(['deckBody', 'paint', 'kerb', 'bollard', 'furniture', 'hedge', 'water', 'quay', 'track']);
const SURFACE = GROUND_LAYERS.filter(l => !NOT_SURFACE.has(l));
const RAIL_LAYERS = new Set<GroundLayer>(['ballast', 'track', 'deckTop']);
const ROAD_LAYERS = new Set<GroundLayer>(['asphalt', 'klinker', 'brick', 'cycle', 'paving', 'gravel', 'tram', 'deckTop', 'parking', 'square']);
const RAIL_KINDS = new Set(['rail', 'metro', 'tram']);

class MeshIndex {
  private readonly b = new Map<number, { layer: GroundLayer; a: number; c: number; d: number; pos: Float32Array }[]>();
  constructor(cell: BuiltCell) {
    for (const layer of SURFACE.concat(['track'] as GroundLayer[])) {
      const m = cell.layers[layer]; if (!m) continue;
      const pos = m.positions, idx = m.indices;
      for (let t = 0; t < idx.length; t += 3) {
        const a = idx[t] * 3, c = idx[t + 1] * 3, d = idx[t + 2] * 3;
        const bx0 = Math.floor(Math.min(pos[a], pos[c], pos[d]) / 4), bx1 = Math.floor(Math.max(pos[a], pos[c], pos[d]) / 4);
        const by0 = Math.floor(Math.min(pos[a + 1], pos[c + 1], pos[d + 1]) / 4), by1 = Math.floor(Math.max(pos[a + 1], pos[c + 1], pos[d + 1]) / 4);
        if ((bx1 - bx0 + 1) * (by1 - by0 + 1) > 400) continue;
        for (let bx = bx0; bx <= bx1; bx++) for (let by = by0; by <= by1; by++) { const k = bx * 100003 + by; (this.b.get(k) ?? this.b.set(k, []).get(k)!).push({ layer, a, c, d, pos }); }
      }
    }
  }
  at(x: number, y: number): { layer: GroundLayer; z: number }[] {
    const out: { layer: GroundLayer; z: number }[] = [];
    for (const { layer, a, c: b, d: c, pos } of this.b.get(Math.floor(x / 4) * 100003 + Math.floor(y / 4)) ?? []) {
      const det = (pos[b + 1] - pos[c + 1]) * (pos[a] - pos[c]) + (pos[c] - pos[b]) * (pos[a + 1] - pos[c + 1]); if (Math.abs(det) < 1e-12) continue;
      const u = ((pos[b + 1] - pos[c + 1]) * (x - pos[c]) + (pos[c] - pos[b]) * (y - pos[c + 1])) / det, v = ((pos[c + 1] - pos[a + 1]) * (x - pos[c]) + (pos[a] - pos[c]) * (y - pos[c + 1])) / det;
      if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
      out.push({ layer, z: u * pos[a + 2] + v * pos[b + 2] + (1 - u - v) * pos[c + 2] });
    }
    return out;
  }
}

const segX = (a: Vec2, b: Vec2, c: Vec2, d: Vec2): Vec2 | null => {
  const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], den = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(den) < 1e-9) return null;
  const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + r[0] * t, a[1] + r[1] * t] : null;
};
/** Points every `step` metres along a polyline, with the unit heading. */
function stations(pts: readonly Vec2[], step: number): { p: Vec2; u: Vec2 }[] {
  const out: { p: Vec2; u: Vec2 }[] = [];
  let carry = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], l = Math.hypot(bx - ax, by - ay); if (l < 1e-6) continue;
    const u: Vec2 = [(bx - ax) / l, (by - ay) / l];
    for (let d = carry; d < l; d += step) out.push({ p: [ax + u[0] * d, ay + u[1] * d], u });
    carry = (carry - l) % step; if (carry < 0) carry += step;
  }
  return out;
}

interface Carried { pts: Vec2[]; rail: boolean; name?: string; what?: string }
interface Result { id: string; kind: string; at: [number, number]; roadDeck: boolean; measures: ViaductMeasures; edges: EdgeFaults | null; saddleAt: [number, number] | null; failures: string[]; crossings: { what: string; by?: string; at: [number, number]; top: number | null; low: number | null; ground: number; layers: string }[]; ends: { at: [number, number]; stepM: number | null; from: number; to: number; rail: boolean; what?: string }[]; grounded: [number, number, number][]; deckEnds: DeckEnds }

async function measureState(registered: boolean, records: readonly CrossingRuntime[]): Promise<Result[]> {
  const store = new GroundStore(read, { parks: true, roads: true, rails: true, ...(process.env.GROUND_TRIALS ? { trials: JSON.parse(process.env.GROUND_TRIALS) as Record<string, boolean> } : {}), ...(registered ? { dryWayDecks: 'registered' as const, ...(process.argv.includes('--levels') ? { levels: true, ...(process.argv.includes('--no-levels-smooth') ? { levelsSmooth: false } : {}), ...(process.argv.includes('--levels-hold') ? { levelsHold: true } : {}) } : {}) } : {}), ...(process.env.VIADUCT_OPTS ? JSON.parse(process.env.VIADUCT_OPTS) as object : {}) });
  await store.init();
  const S = store.surface, datum = store.relief.sceneDatumNAP;
  // The carried ways by the registered rule (registeredDecks.ts carriedVerdict), in both states: what a deck should carry.
  const regDecks = registeredRoadDecks(CROSSINGS, p => toLocal(p[0], p[1]), datum);
  const MAX_BUILT_CELLS = 12; // 24 took a shard past 8 GB in a 15 GB container (gate, 30 Dec)
  const built = new Map<string, { index: MeshIndex; cell: BuiltCell }>();
  const builtOf = async (key: string) => {
    const cached = built.get(key);
    if (cached) {
      built.delete(key);
      built.set(key, cached);
      return cached;
    }
    const cell = buildCell(await store.cellInput(key, 0));
    const m = { index: new MeshIndex(cell), cell };
    built.set(key, m);
    if (built.size > MAX_BUILT_CELLS) built.delete(built.keys().next().value!);
    return m;
  };
  const meshOf = async (key: string) => (await builtOf(key)).index;
  // The cell at the point and the owners of the decks over it: a deck is drawn whole by the cell its first station lies
  // in (groundStore decksByCell), so its top overhangs into the next cell's area (the Ringweg-West fly-over's second half).
  const hitsAt = async (x: number, y: number) => {
    const keys = new Set([store.cellAt(x, y)]);
    for (const d of S.decks) { const b = d.profile.bbox; if (x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]) keys.add(store.cellAt(d.profile.x[0], d.profile.y[0])); }
    const out: { layer: GroundLayer; z: number }[] = [];
    for (const k of keys) if (store.covers(k)) out.push(...(await meshOf(k)).at(x, y));
    return out;
  };
  const topOf = (hits: { layer: GroundLayer; z: number }[], rail: boolean) => { const zs = hits.filter(h => (rail ? RAIL_LAYERS.has(h.layer) : ROAD_LAYERS.has(h.layer))).map(h => h.z); return zs.length ? Math.max(...zs) : null; };
  const lowOf = (hits: { layer: GroundLayer; z: number }[]) => { const zs = hits.filter(h => h.layer !== 'track').map(h => h.z); return zs.length ? Math.min(...zs) : null; };

  // Visit records in spatial cell order so adjacent viaducts along the same motorway/rail corridor reuse the 12-cell
  // BuiltCell + MeshIndex LRU, while returning results in the caller's exact `records` order.
  const ordered = records.map((r, index) => {
    const [lx, ly] = toLocal(r.at[0], r.at[1]);
    const [cx, cy] = store.cellAt(lx, ly).split('_').map(Number);
    const band = Number.isFinite(cx) ? Math.floor(cx / 2) : 0;
    const sweepY = Number.isFinite(cy) ? (Math.abs(band) % 2 === 0 ? cy : -cy) : 0;
    return { r, index, band, sweepY, cx: Number.isFinite(cx) ? cx : 0 };
  }).sort((a, b) => a.band - b.band || a.sweepY - b.sweepY || a.cx - b.cx || a.index - b.index);

  const out = new Array<Result>(records.length);
  for (const { r, index: recordIndex } of ordered) {
    const decks = r.plan.decks.map(d => ({ ring: d.ring.map(p => toLocal(p[0], p[1])) as Vec2[], rail: RAIL_KINDS.has(d.carries), road: ROAD_CARRIES.has(d.carries) }));
    const pts = decks.flatMap(d => d.ring), keys = [...new Set(pts.map(p => store.cellAt(p[0], p[1])))].filter(k => store.covers(k));
    const around = [...new Set(keys.flatMap(k => GroundStore.neighbours(k)))].filter(k => store.covers(k));
    const inRings = (x: number, y: number, which?: 'rail' | 'road') => decks.some(d => (!which || d[which]) && insideRing(d.ring, x, y));
    // Prepare the record's cells (decks, way decks and caps placed) before reading the surface.
    for (const k of keys) await meshOf(k);
    // The street levels under the decks: each heights.streetsUnder polygon at its own, elsewhere streetUnder (else the
    // lowest of them, as the caps take it: crossings.ts floorCaps).
    // A level with from/to (levels step 2) slopes along its street, as its floor cap does (crossings.ts slopeOf).
    const levels = (r.heights.streetsUnder ?? []).map(s => ({ ring: s.ring.map(p => toLocal(p[0], p[1])) as Vec2[], z: s.nap - datum, grad: s.from && s.to ? slopeOf(toLocal(s.from[0], s.from[1]), s.nap, toLocal(s.to.at[0], s.to.at[1]), s.to.nap) : undefined })).sort((a, b) => a.z - b.z); // lowest first, as crossings.ts floorCaps
    const streetNAP = r.heights.streetUnder ?? (levels.length ? Math.min(...r.heights.streetsUnder!.map(s => s.nap)) : undefined);
    const streetZ = streetNAP !== undefined ? streetNAP - datum : undefined;
    const levelAt = (x: number, y: number): number | undefined => { const l = levels.find(q => insideRing(q.ring, x, y)); return l ? l.z + (l.grad ? (x - l.grad[0]) * l.grad[2] + (y - l.grad[1]) * l.grad[3] : 0) : streetZ; };
    const headroomAt = (x: number, y: number) => { const z = levelAt(x, y); return r.heights.deckTop !== undefined && z !== undefined ? r.heights.deckTop - datum - z : 0; };
    const headroom = r.heights.deckTop !== undefined && streetNAP !== undefined ? r.heights.deckTop - Math.min(streetNAP, ...levels.map(l => l.z + datum)) : 0;
    // Saddle: the relief every 2 m inside the rings, less the taper's allowance from the ground outside the abutments.
    const relief: number[] = [];
    const allow = capAllowance(floorCapsNear([r], p => toLocal(p[0], p[1]), datum, [-Infinity, -Infinity, Infinity, Infinity]), S.relief);
    let saddleAt: [number, number] | null = null, saddleZ = -Infinity;
    for (const d of decks) {
      const xs = d.ring.map(p => p[0]), ys = d.ring.map(p => p[1]);
      for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x += 2) for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y += 2) if (insideRing(d.ring, x + 1, y + 1)) { const z = S.ground(x + 1, y + 1) - Math.max(0, allow(x + 1, y + 1) ?? 0) - (levelAt(x + 1, y + 1) ?? 0) + (streetZ ?? 0); relief.push(z); if (z > saddleZ) { saddleZ = z; saddleAt = fromLocal(x + 1, y + 1).map(v => +v.toFixed(6)) as [number, number]; } }
    }
    // Carried ways and the ways that may pass under.
    const carried: Carried[] = [], under: { pts: Vec2[]; what: string; name?: string }[] = [];
    for (const k of around) {
      for (const w of (await store.osmCell(k))?.ways ?? []) {
        if (!w.tags.highway) continue;
        const p = w.g.map(g => toLocal(g[0], g[1])) as Vec2[];
        if (p.length < 2) continue;
        const bridge = !!w.tags.bridge && w.tags.bridge !== 'no', tunnel = !!w.tags.tunnel && w.tags.tunnel !== 'no';
        // This record's stretch of the way (a way through two records has a verdict in each).
        const layer = Number.parseFloat(w.tags.layer ?? '0'), vs = carriedStretches({ id: w.id, points: p, bridge, tunnel, layer: Number.isFinite(layer) ? layer : 0 }, regDecks, S.relief);
        const v = vs.find(q => q.record === r.id) ?? vs[0] ?? { carried: false, why: 'outside' as const };
        // A way the decks are built for (wayDecks.ts wayDeckHighway: not steps, a platform or one under construction).
        if (bridge) { if (v.why !== 'drop' && wayDeckHighway(w.tags.highway) && (p.some(q => inRings(q[0], q[1], 'road')) || stations(p, 2).some(s => inRings(s.p[0], s.p[1], 'road')))) carried.push({ pts: p, rail: false, what: `w${w.id} bridge`, ...(w.tags.name ? { name: w.tags.name } : {}) }); }
        // Carried without the bridge tag (levels, layer, the record's `add`): on the deck, not under it.
        else if (v.carried && wayDeckHighway(w.tags.highway)) carried.push({ pts: p, rail: false, what: `w${w.id} ${v.why}`, ...(w.tags.name ? { name: w.tags.name } : {}) });
        else if (!tunnel && w.tags.highway !== 'steps') under.push({ pts: p, ...(w.tags.name ? { name: w.tags.name } : {}), what: `w${w.id} ${w.tags.highway}${w.tags.name ? ` ${w.tags.name}` : ''}${w.tags.layer ? ` layer=${w.tags.layer}` : ''}` });
      }
      for (const t of await store.railCell(k).catch(() => [])) {
        if (t.bridge && stations(t.points, 2).some(s => inRings(s.p[0], s.p[1], 'rail'))) carried.push({ pts: t.points.slice(), rail: true });
      }
    }
    // De-duplicate (a way in two cells).
    const seen = new Set<string>(), ways = carried.filter(c => { const k = `${c.rail}|${c.pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(';')}`; if (seen.has(k)) return false; seen.add(k); return true; });
    // An approach, not a street under the deck: the way, within APPROACH_REACH_M of the crossing outside the rings, stands
    // on relief at the deck's underside or higher (Jan van Galenstraat over the A10 West: the embankment cycle paths
    // 1389367258 and 118449744 at the deck's ends). A street under the deck leaves the rings at the street level.
    const soffitZ = (r.heights.soffit ?? (r.heights.deckTop !== undefined ? r.heights.deckTop - 1 : Infinity)) - datum;
    const approachAt = (pts: readonly Vec2[], x: Vec2): boolean => {
      let top = -Infinity;
      for (const s of stations(pts, 1)) if (Math.hypot(s.p[0] - x[0], s.p[1] - x[1]) <= APPROACH_REACH_M && !inRings(s.p[0], s.p[1])) top = Math.max(top, S.relief(s.p[0], s.p[1]));
      return top >= soffitZ;
    };
    // Index overhanging decks near the record's probe box once so surface queries run synchronously out of `built`
    // without speculative cell builds, per-10 cm async microtasks or full S.decks scans; if a probe ever touches an
    // unbuilt neighbour/owner cell, falling back once to `await hitsAt(...)` populates `built` for all following probes.
    const PROBE_PAD_M = 32;
    let px0 = Infinity, py0 = Infinity, px1 = -Infinity, py1 = -Infinity;
    for (const [x, y] of pts) { px0 = Math.min(px0, x); py0 = Math.min(py0, y); px1 = Math.max(px1, x); py1 = Math.max(py1, y); }
    px0 -= PROBE_PAD_M; py0 -= PROBE_PAD_M; px1 += PROBE_PAD_M; py1 += PROBE_PAD_M;
    const nearDecks: { b0: number; b1: number; b2: number; b3: number; owner: string }[] = [];
    for (const d of S.decks) {
      const [b0, b1, b2, b3] = d.profile.bbox;
      if (b2 < px0 || b0 > px1 || b3 < py0 || b1 > py1) continue;
      const owner = store.cellAt(d.profile.x[0], d.profile.y[0]);
      if (store.covers(owner)) nearDecks.push({ b0, b1, b2, b3, owner });
    }
    const hitsAtSync = (x: number, y: number): { layer: GroundLayer; z: number }[] | null => {
      if (x < px0 || x > px1 || y < py0 || y > py1) return null;
      const c0 = store.cellAt(x, y);
      let m0: MeshIndex | undefined;
      if (store.covers(c0)) {
        m0 = built.get(c0)?.index;
        if (!m0) return null;
      }
      const hits = m0 ? m0.at(x, y) : [];
      let seenExtra: Set<string> | null = null;
      for (let i = 0; i < nearDecks.length; i++) {
        const d = nearDecks[i];
        if (x >= d.b0 && x <= d.b2 && y >= d.b1 && y <= d.b3 && d.owner !== c0) {
          if (seenExtra) { if (seenExtra.has(d.owner)) continue; seenExtra.add(d.owner); }
          else seenExtra = new Set([d.owner]);
          const md = built.get(d.owner)?.index;
          if (!md) return null;
          hits.push(...md.at(x, y));
        }
      }
      return hits;
    };
    const probeHits = (x: number, y: number) => hitsAtSync(x, y) ?? hitsAt(x, y);

    const roadDeck = decks.some(d => d.road), clearancesM: (number | null)[] = [], endStepsM: (number | null)[] = [], crossings: Result['crossings'] = [], ends: Result['ends'] = [];
    let drawn = 0, of = 0;
    for (const c of ways) {
      const which = c.rail ? 'rail' : 'road';
      // Clearance at the streets crossing under it inside the rings.
      if (headroom >= VIADUCT_LIMITS.clearanceM) for (let i = 0; i + 1 < c.pts.length; i++) for (const u of under) for (let j = 0; j + 1 < u.pts.length; j++) {
        const x = segX(c.pts[i], c.pts[i + 1], u.pts[j], u.pts[j + 1]);
        // The carried road's own pieces off the bridge (a motorway merging at the deck's end) do not pass under it; nor
        // does a path on the embankment at the deck's end that rises to the deck (an approach: approachAt).
        if (!x || !inRings(x[0], x[1], which) || (u.name && u.name === c.name) || headroomAt(x[0], x[1]) < VIADUCT_LIMITS.clearanceM || approachAt(u.pts, x)) continue;
        const hits = await probeHits(x[0], x[1]), top = topOf(hits, c.rail), low = lowOf(hits);
        clearancesM.push(clearance(top, low));
        crossings.push({ what: u.what, ...(c.what ? { by: c.what } : {}), at: fromLocal(x[0], x[1]).map(v => +v.toFixed(6)) as [number, number], top, low, ground: +S.ground(x[0], x[1]).toFixed(2), layers: [...new Set(hits.map(h => h.layer))].join(',') });
      }
      // The stretch inside the rings: road drawn, and its ends' steps.
      const st = stations(c.pts, 1), inside = st.map(s => inRings(s.p[0], s.p[1], which));
      for (let i = 0; i < st.length; i++) {
        if (!inside[i] || c.rail) continue;
        of++;
        const maybe = hitsAtSync(st[i].p[0], st[i].p[1]);
        const z = topOf(maybe ?? await hitsAt(...st[i].p), false);
        if (z !== null && Math.abs(z - S.height(...st[i].p)) <= 0.3) drawn++;
      }
      for (let i = 0; i < st.length; i++) {
        const edge = (i > 0 && inside[i] !== inside[i - 1]);
        if (!edge) continue;
        const { p, u } = st[i], zs: number[] = [];
        for (let d = -6; d <= 6 + 1e-9; d += END_STEP_SPACING_M) {
          const qx = p[0] + u[0] * d, qy = p[1] + u[1] * d;
          const maybe = hitsAtSync(qx, qy);
          zs.push(topOf(maybe ?? await hitsAt(qx, qy), c.rail) ?? NaN);
        }
        const step = endStep(zs);
        endStepsM.push(step);
        let k = 1; for (let j = 2; j < zs.length; j++) if (Math.abs(zs[j] - zs[j - 1]) > Math.abs(zs[k] - zs[k - 1]) || zs[k] !== zs[k] || zs[k - 1] !== zs[k - 1]) k = j;
        const q: Vec2 = [p[0] + u[0] * (-6 + k * END_STEP_SPACING_M), p[1] + u[1] * (-6 + k * END_STEP_SPACING_M)];
        ends.push({ at: fromLocal(q[0], q[1]).map(v => +v.toFixed(6)) as [number, number], stepM: step === null ? null : +step.toFixed(2), from: +zs[k - 1].toFixed(2), to: +zs[k].toFixed(2), rail: c.rail, ...(c.what ? { what: c.what } : {}) });
      }
    }
    // Deck ends (lane deck-ends-20261218): across each carried road's ring exit, the road drawn beside it.
    const deckEnds: DeckEnds = { teethM: 0, jointM: 0, jointMaxM: 0, worst: null };
    for (const c of ways) {
      if (c.rail) continue;
      const st = stations(c.pts, 1), inside = st.map(s => inRings(s.p[0], s.p[1], 'road'));
      for (let i = 1; i < st.length; i++) {
        if (inside[i] === inside[i - 1]) continue;
        const { p, u } = st[i], o: Vec2 = inside[i] ? [-u[0], -u[1]] : u, n: Vec2 = [-u[1], u[0]];
        const at = (k: number, t: number): Vec2 => [p[0] + o[0] * k + n[0] * t, p[1] + o[1] * k + n[1] * t];
        const roadSync = (q: Vec2): number | null | undefined => { const h = hitsAtSync(q[0], q[1]); return h ? topOf(h, false) : undefined; };
        const road = async (q: Vec2) => { const s = roadSync(q); return s !== undefined ? s : topOf(await hitsAt(q[0], q[1]), false); };
        // Teeth: the road on lines DECK_END_LINES_M outside the exit, walked out from the line while it is road (gaps <= 1.5 m)
        // and outside every ring, more than DECK_END_TOOTH_M under the carried road on the line; only where the relief
        // DECK_END_LEVEL_AT_M out stands within 1 m of the line's (the same embankment, not a lower street beside it).
        for (const k of DECK_END_LINES_M) {
          const zc = await road(at(k, 0));
          if (zc === null) continue;
          const far = S.relief(...at(DECK_END_LEVEL_AT_M, 0));
          for (const sg of [1, -1]) {
            let gap = 0;
            for (let t = 0.5; t <= DECK_END_REACH_M && gap <= 1.5; t += 0.5) {
              const q = at(k, sg * t);
              if (inRings(q[0], q[1])) break;
              const syncZ = roadSync(q);
              const z = syncZ !== undefined ? syncZ : await road(q);
              if (z === null) { gap += 0.5; continue; }
              gap = 0;
              if (Math.abs(S.relief(...at(DECK_END_LEVEL_AT_M, sg * t)) - far) > 1) break;
              if (zc - z > DECK_END_TOOTH_M) { deckEnds.teethM += 0.5; if (!deckEnds.worst || zc - z > deckEnds.worst[2]) deckEnds.worst = [...fromLocal(q[0], q[1]).map(v => +v.toFixed(6)), +(zc - z).toFixed(2)] as [number, number, number]; }
            }
          }
        }
        // Joint: across the exit line, 0.5 m in and 0.5 m out, where the road inside is at the deck's level (within 0.3 m
        // of the carried road's), the road outside more than 0.15 m off it.
        const zin0 = await road(at(-0.5, 0));
        if (zin0 === null) continue;
        for (const sg of [1, -1]) {
          let gap = 0;
          for (let t = 0; t <= DECK_END_REACH_M && gap <= 1.5; t += 0.5) {
            const qa = at(-0.5, sg * t), qb = at(0.5, sg * t);
            const sa = roadSync(qa), sb = roadSync(qb);
            const a = sa !== undefined ? sa : await road(qa);
            const b = sb !== undefined ? sb : await road(qb);
            if (a === null || b === null || Math.abs(a - zin0) > 0.3) { gap += 0.5; continue; }
            gap = 0;
            const d = Math.abs(a - b);
            if (d > 0.15) { deckEnds.jointM += 0.5; deckEnds.jointMaxM = Math.max(deckEnds.jointMaxM, +d.toFixed(2)); }
          }
        }
      }
    }
    // Deck-level survey road left at ground level inside road deck rings.
    let groundedDeckRoad = 0;
    const grounded: Result['grounded'] = [];
    if (roadDeck && headroom >= VIADUCT_LIMITS.clearanceM) {
      const cells = await Promise.all(around.map(k => store.roadCell(k)));
      const idx = new RoadIndex([null, ...cells]);
      for (const d of decks.filter(q => q.road)) {
        const xs = d.ring.map(p => p[0]), ys = d.ring.map(p => p[1]);
        for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x += 2) for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y += 2) {
          const px = x + 1, py = y + 1;
          if (!insideRing(d.ring, px, py) || !idx.onDeck(px, py)) continue;
          const maybe = hitsAtSync(px, py);
          const z = topOf(maybe ?? await hitsAt(px, py), false);
          if (z !== null && z - Math.min(S.ground(px, py), levelAt(px, py) ?? Infinity) < GROUNDED_M) { groundedDeckRoad++; if (grounded.length < 40) grounded.push([...fromLocal(px, py).map(v => +v.toFixed(6)), +z.toFixed(2)] as [number, number, number]); }
        }
      }
    }
    // Edge faults: the audit over the band along the rings' edges, in every cell the band touches (registered state).
    let edges: EdgeFaults | null = null;
    if (registered) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      const B = EDGE_BAND_M, near = (x: number, y: number) => {
        if (x < x0 - B || x > x1 + B || y < y0 - B || y > y1 + B) return false;
        for (const d of decks) for (let i = 0, j = d.ring.length - 1; i < d.ring.length; j = i++) {
          const [ax, ay] = d.ring[j], [bx, by] = d.ring[i], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1e-12, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2));
          if (Math.hypot(ax + dx * t - x, ay + dy * t - y) <= B) return true;
        }
        return false;
      };
      const band = new Set<string>();
      for (let x = x0 - B; x <= x1 + B + 20; x += 20) for (let y = y0 - B; y <= y1 + B + 20; y += 20) band.add(store.cellAt(Math.min(x, x1 + B), Math.min(y, y1 + B)));
      const pairs: Record<string, number> = {}, d = { crackM2: 0, floatSevereM2: 0, thinM2: 0 };
      for (const k of [...band].sort()) {
        if (!store.covers(k)) continue;
        const w = auditCell({ cell: (await builtOf(k)).cell, dtm: S.relief, windows: [{ id: 'band', x: (x0 + x1) / 2, y: (y0 + y1) / 2, r: Math.hypot(x1 - x0, y1 - y0) / 2 + B, test: near }], pairs: true, noTJunctions: true }).windows.band;
        for (const [pk, v] of Object.entries(w.pairs ?? {})) pairs[pk] = (pairs[pk] ?? 0) + v;
        d.crackM2 += w.d.crackM2; d.floatSevereM2 += w.d.floatSevereM2; d.thinM2 += w.d.thinM2;
      }
      edges = edgeFaults(pairs, d);
    }
    const measures: ViaductMeasures = { saddleM: saddle(relief, streetZ), clearancesM, endStepsM, road: roadDeck ? { drawn, of } : null, groundedDeckRoad };
    const result: Result = { id: r.id, kind: r.kind, at: r.at, roadDeck, measures, edges, saddleAt, crossings, ends, grounded, deckEnds, failures: viaductFailures(measures, { streetUnder: streetZ !== undefined, roadDeck }) };
    out[recordIndex] = result;
    const e = result.edges;
    console.log(`${registered ? 'registered' : 'off       '} ${r.id}: ${result.failures.length ? result.failures.join('; ') : 'pass'} | deck ends: teeth ${deckEnds.teethM} m, joint ${deckEnds.jointM} m (max ${deckEnds.jointMaxM} m)${e ? ` | edges ${e.total} m2 (poke ${e.poke}, z-fight ${e.zfight}, crack ${e.crack}, float > 0.3 m ${e.floatS}, thin ${e.thin})` : ''}`);
    const keepCells = new Set<string>();
    for (const k of built.keys()) for (const n of GroundStore.neighbours(k)) keepCells.add(n);
    store.forgetCells(keepCells);
  }
  return out;
}

/**
 * --drafts=<file>: the file's records held out of the runtime by a check:viaducts failure, added to the register (the
 * array every module reads: crossings.ts CROSSINGS) as auto records before any store is made. Returns their ids.
 */
function addDrafts(file: string): string[] {
  const f = JSON.parse(readFileSync(file, 'utf8')) as CrossingFile;
  const held = f.records.filter(r => !r.reviewed && !r.review && /Out of the runtime: check:viaducts fails/.test(r.evidence?.notes ?? ''));
  const have = new Set(CROSSINGS.map(r => r.id));
  const rt = runtimeOf(held.filter(r => !have.has(r.id)).map(r => ({ ...r, review: { by: 'auto' as const, checks: ['draft'], at: 'draft' } }))).records;
  (CROSSINGS as CrossingRuntime[]).push(...rt);
  return rt.map(r => r.id);
}

/**
 * `--levels` (levels step 2): the register at the level model's heights (levels/levelHeights.ts, the array every
 * module reads, as --drafts does) and the registered state built with `levels: true` (?levels=1): the checks then
 * measure the model's floor and decks against the model's own levels. Use with --registered-only.
 */
function useLevels(): number {
  const file = JSON.parse(readFileSync(join(ROOT, LEVELS_HEIGHTS_PATH), 'utf8')) as LevelHeightsFile;
  const swapped = withLevelHeights(CROSSINGS, file);
  for (let i = 0; i < swapped.length; i++) (CROSSINGS as CrossingRuntime[])[i] = swapped[i];
  return Object.keys(file.records).length;
}

async function main(): Promise<void> {
  if (process.argv.includes('--levels')) console.log(`levels: ${useLevels()} records at the model's heights`);
  const draftsFile = arg('drafts'), drafts = draftsFile ? addDrafts(draftsFile) : null;
  if (drafts) console.log(`${drafts.length} drafts from ${draftsFile} added to the register for this run`);
  const only = arg('records')?.split(',') ?? drafts ?? undefined;
  // Every reviewed record with a dry deck: a deck ring whose centre is not over water (the store's water cells).
  const probe = new GroundStore(read, { parks: false, roads: false, rails: false });
  await probe.init();
  const records: CrossingRuntime[] = [];
  // With --levels the records marked game.levelsOff are drawn by today's default, so the registered limits do not apply:
  // they are named here with their reasons, not measured (levels/levelsOff.test.ts holds them to the default's drawing).
  const off = new Set(process.argv.includes('--levels') ? CROSSINGS.filter(r => r.game?.levelsOff).map(r => r.id) : []);
  for (const r of CROSSINGS) {
    if (off.has(r.id)) { console.log(`left as the default draws it: ${r.id} (${r.game!.levelsOff})`); continue; }
    if (!r.reviewed || r.kind === 'level' || r.kind === 'none' || !r.plan.decks.length || (only && !only.includes(r.id))) continue;
    const centres = r.plan.decks.map(d => { const p = d.ring.map(q => toLocal(q[0], q[1])); return [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length] as Vec2; });
    const polys = (await Promise.all([...new Set(centres.map(c => probe.cellAt(c[0], c[1])))].map(k => probe.waterCell(k)))).flatMap(w => w?.polygons ?? []);
    const wet = waterTest(polys as Vec2[][][]);
    if (centres.some(c => !wet(c[0], c[1]))) records.push(r);
  }
  // --shard=i/n: every nth record, for runs side by side; together the shards check all of them.
  const shard = arg('shard')?.split('/').map(Number), whole = records.map(r => r.id);
  if (shard) records.splice(0, records.length, ...records.filter((_, i) => i % shard[1] === shard[0]));
  const mine = (id: string) => !shard || records.some(r => r.id === id) || (!whole.includes(id) && shard[0] === 0);
  console.log(`${records.length} reviewed records with a dry deck`);
  const after = await measureState(true, records), before = process.argv.includes('--registered-only') ? [] : await measureState(false, records);
  const problems: string[] = [];
  for (const r of after) {
    const known = KNOWN_FAILING[r.id];
    if (r.failures.length && !known) problems.push(`${r.id}: fails (${r.failures.join('; ')}) and is not in check-viaducts.known.json`);
    // The known list is the default's: one the level model mends is said, and stays on the list while the default fails it.
    if (!r.failures.length && known && !only) { if (process.argv.includes('--levels')) console.log(`mended by the level model: ${r.id} (known to fail without it)`); else problems.push(`${r.id}: passes now: take it off check-viaducts.known.json`); }
  }
  // Edge faults: a ratchet on every measured record's reading (check-viaducts.edges.json).
  for (const r of after) {
    if (!r.edges) continue;
    const cap = EDGE_CEILINGS[r.id];
    if (cap === undefined) { problems.push(`${r.id}: edge faults ${r.edges.total} m2 and no ceiling in check-viaducts.edges.json (add its reading)`); continue; }
    if (r.edges.total > cap * EDGE_SLACK) problems.push(`${r.id}: edge faults ${r.edges.total} m2 > ${cap} + 5 % (check-viaducts.edges.json): the ground at its deck edges got worse`);
    else if (r.edges.total < cap * 0.8) console.log(`edges ${r.id}: ${r.edges.total} m2, 20 % under its ceiling ${cap}: lower it in check-viaducts.edges.json`);
  }
  if (!only) for (const id of Object.keys(KNOWN_FAILING)) if (mine(id) && !off.has(id) && !after.some(r => r.id === id)) problems.push(`${id}: in check-viaducts.known.json but not checked (no such reviewed dry record)`);
  for (const n of NAMED_PLACES) {
    const r = after.find(q => q.id === n.record);
    if (!r) { if (mine(n.record) && !off.has(n.record) && (!only || only.includes(n.record))) problems.push(`${n.record} (${n.name}): named place not measured (no reviewed dry record)`); continue; }
    console.log(`named ${n.name} (${n.at.join(',')}${n.note ? `; ${n.note}` : ''}): ${r.failures.length ? `fails, ${KNOWN_FAILING[n.record] ? 'known' : 'NOT known'}: ${r.failures.join('; ')}` : 'pass'}${r.edges ? `; edges ${r.edges.total} m2 (ceiling ${EDGE_CEILINGS[n.record] ?? 'none'})` : ''}`);
  }
  for (const [id, pin] of Object.entries(DECK_END_PINS)) {
    const r = after.find(q => q.id === id);
    if (!r) { if (mine(id) && !off.has(id) && (!only || only.includes(id))) problems.push(`${id}: deck-end pin (${pin.cls}) not measured`); continue; }
    const e = r.deckEnds, bad: string[] = [];
    if (pin.teethM !== undefined && e.teethM > pin.teethM) bad.push(`teeth ${e.teethM} m > ${pin.teethM}`);
    if (pin.jointM !== undefined && e.jointM > pin.jointM) bad.push(`joint ${e.jointM} m > ${pin.jointM}`);
    console.log(`deck ends ${id} (${pin.cls}): teeth ${e.teethM} m, joint ${e.jointM} m (max ${e.jointMaxM} m)${e.worst ? `, worst ${e.worst.join(',')}` : ''}: ${bad.length ? 'FAIL' : 'pass'}`);
    if (bad.length) problems.push(`${id}: deck ends (${pin.cls}, ${pin.why}): ${bad.join('; ')} (check-viaducts.deck-ends.json)`);
  }
  const json = arg('json') ?? `artifacts/viaducts/check-viaducts${shard ? `-${shard[0]}` : ''}.json`;
  mkdirSync(dirname(json), { recursive: true });
  writeFileSync(json, JSON.stringify({ limits: VIADUCT_LIMITS, registered: after, off: before }, null, 1) + '\n');
  console.log(`\n${after.filter(r => !r.failures.length).length} of ${after.length} records pass with dryWayDecks=registered${before.length ? `, ${before.filter(r => !r.failures.length).length} with today's default` : ''}; ${json}`);
  if (problems.length) { console.error(problems.map(p => `FAIL ${p}`).join('\n')); process.exit(1); }
  console.log('check:viaducts: ok');
}

main().catch(e => { console.error(e); process.exit(1); });
