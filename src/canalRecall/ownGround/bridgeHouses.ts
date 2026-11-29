// Houses on bridges (pure; lane r24-c-20261129, player note c361c847 on build bc4ad8a: "this building is on a bridge
// and should probably render differently"). The Kinkerbrug's bridgekeeper's house stood at street level on a thin
// paved ledge with the open canal around it: its base came from the relief the DTM interpolates there, its walls draped
// to that relief, and the only thing under it was the plain quay face a metre or two out.
//
// Panoramas (recording_2025-07-31_12-19-21_00206, heading 197, and the play-area cases listed in bridgeHouseRegressions.ts)
// show two kinds:
//   - 'pier': beside the deck at the water (bridgekeeper's and machine houses: the Kinkerbrug, the Mandelahuisje). A
//     solid pier in the bridge's abutment material rises from the water to deck height and the house stands on it. The
//     base is the deck top at the nearest station of the span; a pier prism is drawn from under the water up to it,
//     each wall pushed out to the water's edge where the water lies within PIER_REACH_M (the OSM water and the BAG
//     footprint disagree by a metre or two here), with a coping cap over the ledge between.
//   - 'deck': on the deck footprint (kiosks, herring and fish stalls, shelters). The base is the deck top under it, the
//     lowest of its on-deck samples (it may sink a little at the crown's low side, never float), with no pier.
// Both keep their wall feet at the base (no drape down to the relief under a deck or the canal).
// Everything else (houseboats, quay buildings, booths on a straight quay, anything bigger than a booth) is left alone.
// The class is geometric: footprint samples inside a deck's footprint (station within the span, lateral within the
// riding half-width) versus beside it, over the water mask or with water close on two sides. Off: `?bridgeHouses=0`.

import earcut from 'earcut';
import type { DeckSurface, Vec2 } from './surface.js';
import { GroundSurface } from './surface.js';
import { emptyMesh, vertex, type MeshArrays } from './drape.js';
import { KIT_COLOURS, registerHint, flatHintAt, type BridgeMaterial } from './bridgeKit.js';

/** Only booth-sized footprints, m² (measured: the play-area kiosks 5–37 m², the Kinkerbrug house 26 m², the Mandelahuisje 37 m²). */
export const BRIDGE_HOUSE_MAX_AREA_M2 = 40;
/** 'deck' with at least this share of its samples on a deck's footprint. */
export const BRIDGE_HOUSE_DECK_SHARE = 0.5;
/** 'pier' over the water: at least this share of its samples over water. */
export const BRIDGE_HOUSE_WET_SHARE = 0.5;
/** 'pier' when the footprint comes within this of a deck's footprint, metres (the Kinkerbrug house: 2.6 m, the Mandelahuisje 2.5 m). */
export const BRIDGE_HOUSE_BESIDE_M = 4;
/**
 * …and stands at least this clear of it, metres. Kiosks on a wide bridge (Stubbe's Haring on BRU0014 1.5 m, the
 * Vishuisje on BRU0075 1.2 m, the Koningsplein kiosk on BRU0029 part on the deck) stand on the bridge's surveyed
 * sidewalk at street level: they keep the relief rule.
 */
export const PIER_MIN_GAP_M = 2;
/** A pier house's base may rise this far over the deck top to meet the street beside it (the relief rule's base), metres. */
export const PIER_STREET_RAISE_M = 0.3;
/** Water within this outside a wall reaches it: the pier is pushed out to the water's edge, metres. */
export const PIER_REACH_M = 2;
/** The water-side walls must face at least this far apart, degrees (a pier into the water, not a booth on a straight quay). */
export const PIER_SIDES_DEG = 60;
/** The pier's bottom sits this far under the water surface, metres (no seam at the waterline). */
export const PIER_SINK_M = 0.3;
/** The pier's walls stand at least this far outside the house's walls, metres: the house's walls stay inside (no z-fight). */
export const PIER_OUTSET_M = 0.05;
/** The coping cap over the ledge stands this far above the base, metres (over the paved ledge under it). */
export const PIER_CAP_M = 0.04;
/** A stone band at the waterline this tall, metres (the Kinkerbrug pier's light course above the water). */
export const PIER_BAND_M = 0.6;
/** The probe step outward from a wall for the water's edge, metres. */
const REACH_STEP_M = 0.1;
/** Decks of these families are not bridges over water. */
const DRY_FAMILIES: ReadonlySet<string> = new Set(['dry-way-deck']);

export type BridgeHouseKind = 'pier' | 'deck';
export interface BridgeHouseSeat {
  kind: BridgeHouseKind;
  /** The house's base, scene z (the deck top). */
  base: number;
  /** Water surface under it, scene z (the pier's foot stands PIER_SINK_M lower). */
  waterZ: number;
  /** The deck it belongs to. */
  deck: string;
  /** Shares of its samples over water and on a deck's footprint. */
  wet: number;
  onDeck: number;
  /** Nearest gap between a footprint sample and the deck's footprint, metres (0 on it). */
  gapM: number;
  /** 'pier': how far each wall (ring order, from vertex i to i+1) is pushed out to the water's edge, metres (0: not toward water). */
  reach?: number[];
  /** The pier's material, from the deck's register hint (masonry when unknown). */
  material: BridgeMaterial;
}

export interface BridgeHouseEnv {
  /** Is (x, y) over water? */
  wet(x: number, y: number): boolean;
  /** Measured and way decks (only those whose boxes come near are read). */
  decks: readonly DeckSurface[];
  /** Water surface (scene z) at (x, y). */
  waterZ(x: number, y: number): number;
}

const open = (ring: readonly Vec2[]): readonly Vec2[] =>
  ring.length > 1 && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1] ? ring.slice(0, -1) : ring;

/** Signed shoelace area (positive: counter-clockwise). */
export function ringArea(ring: readonly Vec2[]): number {
  const pts = open(ring);
  let a = 0;
  for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; }
  return a / 2;
}

/** Footprint samples: the centroid, each vertex and each edge midpoint pulled 10 % toward the centroid (just inside). */
export function footprintSamples(ring: readonly Vec2[]): Vec2[] {
  const pts = open(ring), n = pts.length;
  const cx = pts.reduce((s, p) => s + p[0], 0) / n, cy = pts.reduce((s, p) => s + p[1], 0) / n;
  const out: Vec2[] = [[cx, cy]];
  const pull = (x: number, y: number): Vec2 => [x + (cx - x) * 0.1, y + (cy - y) * 0.1];
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    out.push(pull(a[0], a[1]), pull((a[0] + b[0]) / 2, (a[1] + b[1]) / 2));
  }
  return out;
}

/** Gap from (x, y) to the deck's footprint (the span, the riding half-width), metres, and the span station it is nearest. */
function deckGap(deck: DeckSurface, x: number, y: number): { gap: number; s: number } {
  const at = GroundSurface.locate(deck, x, y);
  const lat = Math.max(0, at.lateral - at.halfWidth);
  const along = at.s < deck.span[0] ? deck.span[0] - at.s : at.s > deck.span[1] ? at.s - deck.span[1] : 0;
  return { gap: Math.hypot(lat, along), s: Math.max(deck.span[0], Math.min(deck.span[1], at.s)) };
}

/** Deck top (scene z, centreline) at station `s`. */
export function deckZAt(deck: DeckSurface, s: number): number {
  const p = deck.profile, n = p.s.length;
  if (s <= p.s[0]) return deck.z[0];
  if (s >= p.s[n - 1]) return deck.z[n - 1];
  let lo = 0, hi = n - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (p.s[mid] <= s) lo = mid; else hi = mid; }
  const t = (s - p.s[lo]) / ((p.s[hi] - p.s[lo]) || 1);
  return deck.z[lo] + (deck.z[hi] - deck.z[lo]) * t;
}

function materialOfDeck(deck: DeckSurface, x: number, y: number): BridgeMaterial {
  return (registerHint(deck.profile.id) ?? flatHintAt(x, y)?.hint)?.material ?? 'masonry';
}

/** Outward unit normal of wall i (ring order), for a ring of the given orientation. */
function outward(pts: readonly Vec2[], i: number, ccw: boolean): Vec2 {
  const a = pts[i], b = pts[(i + 1) % pts.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
  return ccw ? [uy, -ux] : [-uy, ux];
}

/** Per wall: the distance out to the water's edge (the first probe wet at two of its quarter points and midpoint; 0 at the wall), or -1 beyond PIER_REACH_M. */
export function wallReach(ring: readonly Vec2[], wet: (x: number, y: number) => boolean): number[] {
  const pts = open(ring), ccw = ringArea(pts) > 0;
  return pts.map((a, i) => {
    const b = pts[(i + 1) % pts.length], [nx, ny] = outward(pts, i, ccw);
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.5) return -1;
    for (let d = REACH_STEP_M; d <= PIER_REACH_M + 1e-9; d += REACH_STEP_M) {
      const hits = [0.25, 0.5, 0.75].filter(t => wet(a[0] + (b[0] - a[0]) * t + nx * d, a[1] + (b[1] - a[1]) * t + ny * d)).length;
      // Wet at the first probe: the wall stands on the water's edge or over it (no push).
      if (hits >= 2) return d <= REACH_STEP_M + 1e-9 ? 0 : d;
    }
    return -1;
  });
}

/**
 * The seat of a footprint (game-frame metres) on or beside a bridge, or null when it is not a bridge house.
 * `streetBase`: the relief rule's base (placement.ts frontBase), which a 'pier' base may rise to by PIER_STREET_RAISE_M.
 */
export function bridgeHouseSeat(ring: readonly Vec2[], env: BridgeHouseEnv, streetBase?: number): BridgeHouseSeat | null {
  const pts = open(ring);
  if (pts.length < 3) return null;
  const area = ringArea(pts);
  if (Math.abs(area) > BRIDGE_HOUSE_MAX_AREA_M2) return null;
  const samples = footprintSamples(pts);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const pad = BRIDGE_HOUSE_BESIDE_M + 1;
  const decks = env.decks.filter(d => !DRY_FAMILIES.has(d.profile.family) && d.span[1] > d.span[0]
    && d.profile.bbox[0] - 20 <= x1 + pad && d.profile.bbox[2] + 20 >= x0 - pad && d.profile.bbox[1] - 20 <= y1 + pad && d.profile.bbox[3] + 20 >= y0 - pad);
  if (!decks.length) return null;
  let on = 0, wetN = 0, best: { deck: DeckSurface; gap: number; s: number } | null = null, onDeck: DeckSurface | null = null;
  let low = Infinity;
  for (const [x, y] of samples) {
    let here: { deck: DeckSurface; gap: number; s: number } | null = null;
    for (const deck of decks) { const g = deckGap(deck, x, y); if (!here || g.gap < here.gap) here = { deck, ...g }; }
    if (!here) continue;
    if (here.gap === 0) { on++; low = Math.min(low, deckZAt(here.deck, here.s)); onDeck ??= here.deck; }
    else if (env.wet(x, y)) wetN++;
    if (!best || here.gap < best.gap) best = here;
  }
  if (!best) return null;
  const n = samples.length, [cx, cy] = samples[0];
  const common = { waterZ: env.waterZ(cx, cy), wet: wetN / n, onDeck: on / n };
  if (on / n >= BRIDGE_HOUSE_DECK_SHARE && onDeck) {
    return { kind: 'deck', base: low, deck: onDeck.profile.id, gapM: 0, material: materialOfDeck(onDeck, cx, cy), ...common };
  }
  if (on > 0 || best.gap > BRIDGE_HOUSE_BESIDE_M || best.gap < PIER_MIN_GAP_M) return null;
  const reach = wallReach(pts, env.wet);
  if (wetN / n < BRIDGE_HOUSE_WET_SHARE) {
    // On a ledge into the water: water close outside walls facing at least PIER_SIDES_DEG apart.
    const ccw = area > 0, normals = reach.map((r, i) => (r >= 0 ? outward(pts, i, ccw) : null)).filter((v): v is Vec2 => !!v);
    const cos = Math.cos(PIER_SIDES_DEG * Math.PI / 180);
    if (!normals.some((a, i) => normals.some((b, j) => j > i && a[0] * b[0] + a[1] * b[1] <= cos))) return null;
  }
  const deckTop = deckZAt(best.deck, best.s);
  const base = streetBase !== undefined && Number.isFinite(streetBase) ? deckTop + Math.max(0, Math.min(PIER_STREET_RAISE_M, streetBase - deckTop)) : deckTop;
  if (base - common.waterZ < 0.5) return null;
  return { kind: 'pier', base, deck: best.deck.profile.id, gapM: best.gap, reach: reach.map(r => Math.max(0, r)), material: materialOfDeck(best.deck, cx, cy), ...common };
}

type RGB = [number, number, number];
// Masonry: the kit's abutment brown (blind A/B 2026-11-29: the brighter kit brick read redder than the Kinkerbrug pier,
// which is the house's own brown brick), a stone band at the water and a stone coping.
const pierColours = (m: BridgeMaterial): { body: RGB; band: RGB; cap: RGB } =>
  m === 'masonry' ? { body: [...KIT_COLOURS.abutment] as RGB, band: [...KIT_COLOURS.stone] as RGB, cap: [...KIT_COLOURS.stone] as RGB }
    : m === 'wood' ? { body: [...KIT_COLOURS.wood] as RGB, band: [...KIT_COLOURS.wood] as RGB, cap: [...KIT_COLOURS.wood] as RGB }
      : { body: [...KIT_COLOURS.concrete] as RGB, band: [...KIT_COLOURS.concrete] as RGB, cap: [...KIT_COLOURS.concrete] as RGB };

/** The pier's outline: each wall pushed out by its reach plus PIER_OUTSET_M (mitred at the corners). */
export function pierRing(ring: readonly Vec2[], reach: readonly number[]): Vec2[] {
  const pts = open(ring), n = pts.length, ccw = ringArea(pts) > 0;
  const off = (i: number) => (reach[i] ?? 0) + PIER_OUTSET_M;
  return pts.map((p, i) => {
    const j = (i + n - 1) % n, nj = outward(pts, j, ccw), ni = outward(pts, i, ccw);
    // Lines: (x - (p + nj*dj)) · nj = 0 and (x - (p + ni*di)) · ni = 0, through p moved along each normal.
    const dj = off(j), di = off(i), det = nj[0] * ni[1] - nj[1] * ni[0];
    if (Math.abs(det) < 0.15) { const d = Math.max(dj, di), mx = nj[0] + ni[0], my = nj[1] + ni[1], l = Math.hypot(mx, my) || 1; return [p[0] + mx / l * d, p[1] + my / l * d]; }
    // Solve nj·v = dj, ni·v = di for the offset v.
    const vx = (dj * ni[1] - di * nj[1]) / det, vy = (nj[0] * di - ni[0] * dj) / det;
    return [p[0] + vx, p[1] + vy];
  });
}

/**
 * A pier prism under a 'pier' house: its outline (pierRing) walled from PIER_SINK_M under the water to the base, a
 * stone band PIER_BAND_M over the water (masonry), a coping cap PIER_CAP_M over the base (the house covers its middle).
 * Vertex colours.
 */
export function pierMesh(ring: readonly Vec2[], seat: BridgeHouseSeat, out: MeshArrays = emptyMesh(true)): MeshArrays {
  if (seat.kind !== 'pier' || open(ring).length < 3) return out;
  const outline = pierRing(ring, seat.reach ?? []), n = outline.length, ccw = ringArea(outline) > 0;
  const { body, band, cap } = pierColours(seat.material);
  const foot = seat.waterZ - PIER_SINK_M, top = seat.base + PIER_CAP_M;
  const bandTop = seat.material === 'masonry' ? Math.min(top, seat.waterZ + PIER_BAND_M) : foot;
  const course = (z0: number, z1: number, c: RGB) => {
    if (z1 <= z0) return;
    for (let i = 0; i < n; i++) {
      const a = outline[i], b = outline[(i + 1) % n];
      const v0 = vertex(out, a[0], a[1], z0, c), v1 = vertex(out, b[0], b[1], z0, c), v2 = vertex(out, b[0], b[1], z1, c), v3 = vertex(out, a[0], a[1], z1, c);
      // Front faces outward (counter-clockwise seen from outside).
      if (ccw) out.indices.push(v0, v1, v2, v0, v2, v3); else out.indices.push(v0, v2, v1, v0, v3, v2);
    }
  };
  course(foot, bandTop, band);
  course(bandTop, top, body);
  // Coping cap (up-facing).
  const flat = outline.flatMap(p => p), tris = earcut(flat), first = out.positions.length / 3;
  for (const p of outline) vertex(out, p[0], p[1], top, cap);
  for (let t = 0; t < tris.length; t += 3) {
    const i = tris[t], j = tris[t + 1], k = tris[t + 2], [p, q, r] = [outline[i], outline[j], outline[k]];
    const up = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0;
    if (up) out.indices.push(first + i, first + j, first + k); else out.indices.push(first + i, first + k, first + j);
  }
  return out;
}

/** `?bridgeHouses=0` (or `__canalRecallBridgeHouses = false`) keeps every bridge house on the relief rule. */
export function bridgeHousesOn(): boolean {
  const g = globalThis as { __canalRecallBridgeHouses?: unknown; location?: { search?: string } };
  if (typeof g.__canalRecallBridgeHouses === 'boolean') return g.__canalRecallBridgeHouses;
  const search = g.location?.search ?? '';
  if (search !== query.search) { query.search = search; query.off = /[?&]bridgeHouses=(0|false|off)\b/.test(search); }
  return !query.off;
}
const query: { search: string | null; off: boolean } = { search: null, off: false };
