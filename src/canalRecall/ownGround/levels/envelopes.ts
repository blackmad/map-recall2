// Clear envelopes under the decks (levels step 3a, lane levels-step1-20261218). Pure, no DOM. Behind `?levels=1`.
//
// Every lower section under a model record's deck keeps a clear envelope: its own BGT road footprint (roads-v1
// polygons at h 0, carriageway / cycle / foot / pedestrian, inside the record's deck rings) extruded from its floor
// (the record's street level there, a sloped level where the model has one) to the clearance height (CLEAR_ROAD_M over
// a carriageway, CLEAR_PATH_M over a path, never higher than the deck's soffit: DECK_DEPTH_M under a road deck's top,
// RAIL_DECK_DEPTH_M under a rail deck's). Inside it nothing solid
// stands: no abutment wall, pier, deck skirt, embankment fill or rail-track plate. The deck stays a slab whose soffit is
// seen from the street (its flat underside lies over the envelope).
//
// clearEnvelope (groundCell.ts, before a layer is packed):
//   solid layers (deck body, ballast, track, quay, furniture, bollards, hedges): a steep triangle (a wall, a pier face,
//     a skirt) whose centroid lies in an envelope and whose height range enters it goes; a flat plate wholly inside the
//     band (a track plate at ground under the viaduct) goes too. The deck's flat slab is never dropped.
//   fill layers (land, greens; FILL_LAYERS): a vertex in an envelope standing inside the band is set down onto the
//     floor (an embankment's fill flattened to the street). Road surfaces and every other layer stay as drawn.
// scripts/own-ground/levels-envelope.ts measures the solid area left inside the envelopes (ratcheted toward zero).
import type { MeshArrays } from '../drape.js';
import type { Vec2 } from './levels.js';

/** The envelope starts this far over the floor (the road's own surfaces, kerbs and paint lie under it), metres. */
export const ENVELOPE_FLOOR_M = 0.3;
/** Clearance over a carriageway, over a cycle or foot path; never higher than DECK_DEPTH_M under the deck top, metres. */
export const CLEAR_ROAD_M = 4.2, CLEAR_PATH_M = 2.5, DECK_DEPTH_M = 1.0;
/**
 * A rail deck's depth from its top (the record's deckTop, the rail level) to its soffit: railTracks.ts RAIL_SECTION's
 * slab (1.1 m) under the bed's lift (0.32 m) and the rail (0.16 m). The slab is the deck, not a solid in its envelope.
 */
export const RAIL_DECK_DEPTH_M = 1.6;
/**
 * A deck's body overhangs its surveyed outline (parapets, a wider kit): a pier standing in the street lost its sides to the envelope and
 * kept its end face, 1.5 m outside the ring, as a strip across the road (Overschiestraat, 2026-12-20). A deck face this close outside a
 * ring and itself over a road polygon is judged by the envelope at the ring, metres.
 */
export const ENVELOPE_EDGE_M = 2;
/** A triangle whose normal's vertical part is under this is steep (a wall, a face), not a plate. */
export const STEEP_NZ = 0.7;
export const ENVELOPE_CLASSES: ReadonlySet<string> = new Set(['carriage', 'cycle', 'foot', 'pedestrian']);
/** Layers whose triangles are solid structure (dropped inside an envelope); every other layer drapes (set down). */
export const SOLID_LAYERS: ReadonlySet<string> = new Set(['deckBody', 'ballast', 'track', 'quay', 'furniture', 'bollard', 'hedge']);
/**
 * The fill layers set down onto the floor (an embankment's ground and greens). Road surfaces are not: inside an
 * envelope they already lie on the floor cap, and a carried road's ramp beside the abutment set down made the land
 * poke through it (check:viaducts edge faults, 19 records worse, 2026-12-18).
 */
export const FILL_LAYERS: ReadonlySet<string> = new Set(['land', 'park', 'wood', 'lawn', 'bed', 'shrub', 'bark', 'sand', 'garden', 'bare', 'turf', 'clay', 'parkGravel', 'parkPath']);

/** One record's envelope input, in the scene frame (CellInput.levelsEnvelopes). */
export interface EnvelopeRecord {
  id: string;
  rings: Vec2[][];
  /** The lower sections' levels: a ring at z, sloped by grad ([ox, oy, gx, gy], groundV2Caps.ts FloorCap.grad). */
  levels: { ring: Vec2[]; z: number; grad?: readonly [number, number, number, number] }[];
  /** The record's street level elsewhere in its rings (undefined: only on its levels). */
  streetZ?: number;
  top: number;
  /** The deck's depth under `top` (DECK_DEPTH_M, a rail deck RAIL_DECK_DEPTH_M). */
  depth?: number;
}

/** levels-v1/envelopes.json (scripts/own-ground/levels-envelopes-model.ts): the ordered crossings no record holds. */
export const MODEL_ENVELOPES_PATH = 'levels-v1/envelopes.json';
export interface ModelEnvelopesFile { version: 1; envelopes: { id: string; ring: [number, number][]; nap: number; from: [number, number]; to: { at: [number, number]; nap: number }; top: number; rail?: true; /** Meets a reviewed record's deck ring: an envelope, never a floor cap. */ /** The OSM way over it. */ upper?: number; onRecord?: true }[] }

/** The road footprint test: the h-0 road class at a point (null: no road polygon there). */
export type RoadClassAt = (x: number, y: number) => string | null;

export interface Envelope { floor: number; top: number }

function inside(ring: readonly Vec2[], x: number, y: number): boolean {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j];
    if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}

/** The point just inside the nearest ring within ENVELOPE_EDGE_M of a point outside them all, or null. */
function overEdge(rings: readonly (readonly Vec2[])[], x: number, y: number): Vec2 | null {
  let best = ENVELOPE_EDGE_M, at: Vec2 | null = null;
  for (const g of rings) for (let i = 0, j = g.length - 1; i < g.length; j = i++) {
    const a = g[j], dx = g[i][0] - a[0], dy = g[i][1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1e-9)));
    const px = a[0] + dx * t, py = a[1] + dy * t, d = Math.hypot(px - x, py - y);
    if (d > 1e-6 && d < best) { best = d; at = [px + (px - x) / d * 0.2, py + (py - y) / d * 0.2]; }
  }
  return at && rings.some(g => inside(g, at[0], at[1])) ? at : null;
}

/** The envelope at (x, y): its floor and clearance top, or null outside every envelope. `edge`: reached ENVELOPE_EDGE_M past the rings too. */
export type EnvelopeAt = (x: number, y: number, edge?: boolean) => Envelope | null;
export function envelopeAt(records: readonly EnvelopeRecord[], roadClassAt: RoadClassAt): EnvelopeAt {
  const boxes = records.map(r => { const all = r.rings.flat(); return [Math.min(...all.map(p => p[0])), Math.min(...all.map(p => p[1])), Math.max(...all.map(p => p[0])), Math.max(...all.map(p => p[1]))]; });
  const judge = (r: EnvelopeRecord, cls: string | null, x: number, y: number): Envelope | null => {
    if (!cls || !ENVELOPE_CLASSES.has(cls)) return null;
    const l = r.levels.find(q => inside(q.ring, x, y));
    const floor = l ? l.z + (l.grad ? (x - l.grad[0]) * l.grad[2] + (y - l.grad[1]) * l.grad[3] : 0) : r.levels.length ? NaN : r.streetZ ?? NaN;
    if (!(floor === floor)) return null;
    const top = Math.min(floor + (cls === 'carriage' ? CLEAR_ROAD_M : CLEAR_PATH_M), r.top - (r.depth ?? DECK_DEPTH_M));
    if (top <= floor + ENVELOPE_FLOOR_M) return null;
    return { floor, top };
  };
  return (x, y, edge) => {
    for (let i = 0; i < records.length; i++) {
      const b = boxes[i];
      if (x < b[0] || x > b[2] || y < b[1] || y > b[3] || !records[i].rings.some(g => inside(g, x, y))) continue;
      return judge(records[i], roadClassAt(x, y), x, y);
    }
    if (edge) for (let i = 0; i < records.length; i++) {
      const b = boxes[i], M = ENVELOPE_EDGE_M;
      if (x < b[0] - M || x > b[2] + M || y < b[1] - M || y > b[3] + M) continue;
      const q = overEdge(records[i].rings, x, y), e = q && judge(records[i], roadClassAt(x, y), q[0], q[1]);
      if (e) return e;
    }
    return null;
  };
}

export interface ClearStats { dropped: number; lowered: number }

/** A layer's mesh with the envelopes kept clear (module comment); the same mesh when nothing is inside. */
export function clearEnvelope(m: MeshArrays, layer: string, at: EnvelopeAt, stats: ClearStats): MeshArrays {
  const P = m.positions, I = m.indices;
  if (SOLID_LAYERS.has(layer)) {
    const keep: number[] = [];
    let dropped = 0;
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
      const cx = (P[a] + P[b] + P[c]) / 3, cy = (P[a + 1] + P[b + 1] + P[c + 1]) / 3;
      const e = at(cx, cy, layer === 'deckBody');
      let drop = false;
      if (e) {
        const z0 = Math.min(P[a + 2], P[b + 2], P[c + 2]), z1 = Math.max(P[a + 2], P[b + 2], P[c + 2]);
        const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, len = Math.hypot(nx, ny, nz) || 1;
        const steep = Math.abs(nz) / len < STEEP_NZ;
        const floorBand = e.floor + ENVELOPE_FLOOR_M;
        if (steep) drop = z1 > floorBand && z0 < e.top;
        else drop = layer !== 'deckBody' && z0 > floorBand && z1 < e.top;
      }
      if (drop) dropped++; else keep.push(I[t], I[t + 1], I[t + 2]);
    }
    if (!dropped) return m;
    stats.dropped += dropped;
    return { ...m, indices: keep };
  }
  if (!FILL_LAYERS.has(layer)) return m;
  let positions: number[] | null = null;
  for (let v = 0; v < P.length; v += 3) {
    const z = P[v + 2];
    const e = at(P[v], P[v + 1]);
    if (!e || z <= e.floor + ENVELOPE_FLOOR_M || z >= e.top) continue;
    positions ??= P.slice();
    positions[v + 2] = e.floor;
    stats.lowered++;
  }
  return positions ? { ...m, positions } : m;
}
