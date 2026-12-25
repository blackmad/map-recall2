// rail-v1: railway tracks on their own corridor (pure, dependency-free; shared by scripts/own-ground/build-rail-tracks.ts,
// the ground store and groundCell.ts).
//
// The own-ground OSM extract carries highways only, so the raised rail corridors (Dijksgracht - Piet Heinkade east of
// Centraal, the Muiderpoort and Amstel embankments, the metro viaducts) drew as empty beige land (user 2026-10-30,
// issue #124: "we need to draw train tracks especially where they are separated otherwise it looks incorrectly empty").
// Source: the archived OpenStreetMap Amsterdam extract (.cache/osm-source/Amsterdam.osm.pbf, © OpenStreetMap
// contributors, ODbL), railway=rail / light_rail / subway / narrow_gauge / tram ways, filtered with osmium at build
// time; the game never calls an API. Tunnels (any tunnel tag but `no`, and layer < 0 off a bridge) are dropped at build
// time; a tram way is kept only where it runs on its own bed (not on a street that draws its embedded rails already).
//
// Cell file: { version: 1, key, w: [code, n, x0, y0, x1, y1, ...] } per way, flattened: the KIND code plus BRIDGE
// flag, the point count, then the points in the game's local frame in whole decimetres (groundStore toLocal). A way
// is listed in every own-ground cell it passes through; the mesh keeps only the pieces whose middle lies in the cell.
//
// Mesh (one track = one way): a ballast bed (a 3.1 m top carrying the sleepers as a texture, shoulders sloping to the
// ground 0.75 m further out) and two rails at standard gauge. The bed's level comes from railProfile.ts (`levels`: the
// relief's envelope at the track's grade, bridge decks between their approaches); a bridge way's bed rides on a
// concrete slab, and so does a track the envelope lifts clear of the relief (an approach over the fill's dip). Where
// the track crosses a street at grade (a level crossing) the bed is flat with the road and only the rails show.
//
// Never under the ground (lane rail-look 2026-10-31, "train tracks buried by surface" at the Piet Heinkade): the bed
// is a chord between stations 12 m apart (24 m far), the land a 5 m (10 m) grid, so where the land bulged between
// two stations, or rose across the bed on an embankment's flank, it drew over the ballast and the rails. The level
// (railProfile.ts) is already the highest land across the bed every 4 m; each piece's chord is then checked against
// the land sampled every FLOOR_SAMPLE_M along it (centre and both top edges) and both its stations raised by the
// worst deficit, and each toe stands `toeLift` over the highest land along its edge.

import { toLocal } from './gameFrame.js';
import earcut from 'earcut';
import { emptyMesh, vertex, vertexNormals, type MeshArrays } from './drape.js';
import { ABUTMENT_M, levelAt, RAIL_GRADE, type WayLevel } from './railProfile.js';
import { inSpan, type RailSpan } from './railSpans.js';
import { isMasonryViaduct, railBridgeMesh, type RailBridgeStats, type RailDeckStation, type UnderKind } from './railBridge.js';
import { railDeckFill } from './railDecks.js';
import type { HeightFn, Vec2 } from './surface.js';

export const RAIL_VERSION = 1 as const;
export const RAIL_EXTRACT = 'rail-v1';
export const RAIL_ATTRIBUTION = '© OpenStreetMap contributors (ODbL)';

export const RAIL_KIND = { rail: 1, subway: 2, light_rail: 3, narrow_gauge: 4, tram: 5 } as const;
export type RailKind = keyof typeof RAIL_KIND;
/** Added to the kind code of a way on a bridge (bridge=* but `no`). */
export const RAIL_BRIDGE = 16;
/** Added to the kind code of a siding, yard track, spur or crossover (drawn a hair lower, under the running lines). */
export const RAIL_SERVICE = 32;

/** `p` (optional): the cell's railway platforms (railPlatforms below), each `n, x0, y0, …` in decimetres. */
export interface RailCell { version: typeof RAIL_VERSION; key: string; w: number[]; p?: number[] }
export interface RailManifest { version: typeof RAIL_VERSION; cells: string[]; source: string; attribution: string; counts?: Record<string, number> }
export interface RailWay { kind: RailKind; bridge: boolean; service: boolean; points: Vec2[] }

const KIND_OF: Record<number, RailKind> = Object.fromEntries(Object.entries(RAIL_KIND).map(([k, v]) => [v, k as RailKind]));

/** The way's class from its OSM tags; null when it is not drawn (tunnel, underground, abandoned, another railway value). */
export function railOf(tags: Record<string, string>): { kind: RailKind; bridge: boolean; service: boolean } | null {
  const kind = tags.railway as RailKind;
  if (!(kind in RAIL_KIND)) return null;
  const bridge = !!tags.bridge && tags.bridge !== 'no';
  if (tags.tunnel && tags.tunnel !== 'no') return null;
  if (tags.covered === 'yes' && !bridge) return null;
  if (!bridge && Number(tags.layer ?? 0) < 0) return null;
  if (tags.location === 'underground') return null;
  const service = ['siding', 'yard', 'spur', 'crossover'].includes(tags.service ?? '');
  return { kind, bridge, service };
}

export function encodeRail(ways: readonly RailWay[]): number[] {
  const out: number[] = [];
  for (const w of ways) {
    out.push(RAIL_KIND[w.kind] + (w.bridge ? RAIL_BRIDGE : 0) + (w.service ? RAIL_SERVICE : 0), w.points.length);
    for (const [x, y] of w.points) out.push(Math.round(x * 10), Math.round(y * 10));
  }
  return out;
}

/**
 * Tracks OSM has as bridges that lie on flat, dry ground at the level of the street they cross: level crossings. As decks
 * their slab stood 0.6 m over the road. Named, as a deck over a hole AHN filled looks the same in the relief.
 */
const NOT_BRIDGES: readonly { name: string; at: Vec2; reach: number }[] = [
  // Three harbour sidings over the Contactweg: track -1.1 to -0.6 m over their whole 27 m, the road between them the same.
  { name: 'Contactweg', at: toLocal(4.85547, 52.39771), reach: 30 },
];
export function decodeRail(cell: RailCell): RailWay[] {
  const out: RailWay[] = [], w = cell.w;
  for (let i = 0; i + 1 < w.length;) {
    const code = w[i], n = w[i + 1];
    const points: Vec2[] = [];
    for (let j = 0; j < n; j++) points.push([w[i + 2 + 2 * j] / 10, w[i + 3 + 2 * j] / 10]);
    i += 2 + 2 * n;
    const kind = KIND_OF[code & 15];
    if (kind && points.length >= 2) out.push({ kind, bridge: (code & RAIL_BRIDGE) !== 0 && !NOT_BRIDGES.some(b => points.every(p => Math.hypot(p[0] - b.at[0], p[1] - b.at[1]) <= b.reach)), service: (code & RAIL_SERVICE) !== 0, points });
  }
  return out;
}

/**
 * A railway platform above ground (OSM railway=platform area, outer ring, game frame). Under a station roof AHN has no
 * ground and the 2 m field is a fill from the rim (Centraal's hall: the quay's +1.2 against platforms at +4.5); the
 * platforms say where the tracks stand at the station's level (railProfile.ts) and are drawn as blocks (platformMeshes).
 */
export interface RailPlatform { ring: Vec2[] }

/** The platform's tags kept: an area railway=platform not underground (layer or level below 0, location underground, a tunnel). */
export function isRailPlatform(tags: Record<string, string>): boolean {
  if (tags.railway !== 'platform') return false;
  if (tags.location === 'underground' || (tags.tunnel && tags.tunnel !== 'no')) return false;
  const low = (v: string | undefined) => (v ?? '0').split(';').some(x => Number(x) < 0);
  return !low(tags.layer) && !low(tags.level);
}

export function encodePlatforms(platforms: readonly RailPlatform[]): number[] {
  const out: number[] = [];
  for (const p of platforms) { out.push(p.ring.length); for (const [x, y] of p.ring) out.push(Math.round(x * 10), Math.round(y * 10)); }
  return out;
}

export function decodePlatforms(cell: RailCell): RailPlatform[] {
  const out: RailPlatform[] = [], w = cell.p ?? [];
  for (let i = 0; i < w.length;) {
    const n = w[i], ring: Vec2[] = [];
    for (let j = 0; j < n; j++) ring.push([w[i + 1 + 2 * j] / 10, w[i + 2 + 2 * j] / 10]);
    i += 1 + 2 * n;
    if (ring.length >= 3) out.push({ ring });
  }
  return out;
}

export const isRailCell = (c: unknown): c is RailCell => !!c && typeof c === 'object' && (c as RailCell).version === RAIL_VERSION && Array.isArray((c as RailCell).w);

/** Cross-section (metres): half the bed's top, the shoulder's toe, the top over the ground, the rails. */
// serviceDrop 0 (issue #145): the 3 cm step under the yard tracks drew dark ridges across Centraal's throat.
export const RAIL_SECTION = { topHalf: 1.55, toeHalf: 2.3, topLift: 0.32, serviceDrop: 0, toeLift: 0.03, gauge: 1.435, railWidth: 0.14, railHeight: 0.16, flatLift: 0.05, slabDepth: 1.1, slabHalf: 2.45 } as const;
/** Minimum structural deck slab depth (metres) when headroom over an open street/concourse is tight (< slabDepth + SLAB_CLEAR_TARGET_M). */
export const MIN_SLAB_DEPTH_M = 0.55;
/** Target soffit clearance (metres) over an open street/concourse before thinning the default 1.1 m box-girder slab. */
export const SLAB_CLEAR_TARGET_M = 2.75;
/** Soffit elevation for a deck over an open street/concourse: default `st - slabDepth`, trimmed down to `MIN_SLAB_DEPTH_M` only when needed to clear `SLAB_CLEAR_TARGET_M` above `groundZ`. */
export function tightSoffit(st: number, groundZ: number): number {
  const def = st - RAIL_SECTION.slabDepth;
  if (def - groundZ >= SLAB_CLEAR_TARGET_M) return def;
  if (st - MIN_SLAB_DEPTH_M - groundZ < SLAB_CLEAR_TARGET_M) return def;
  return Math.min(st - MIN_SLAB_DEPTH_M, groundZ + SLAB_CLEAR_TARGET_M);
}
/** A level crossing's ramp reaches at most this far along the track each side, metres (railMeshes `ramps`). */
export const CROSSING_RAMP_MAX_M = 60;
/** Max piece length along a track (metres): fine and far builds. Fine 6 (was 12, issue #145): a 12 m chord sagged under the 5 m land grid on the embankment crowns and the land drew over the bed (4.2 % of the Oostertoegang bed samples, 0.6 % at 6 m). */
export const RAIL_STEP_M = { fine: 6, far: 24 } as const;
/** rail-v1 as it shipped (build 04e3c88): 12 m fine pieces, the bed on the centreline's relief (`legacy`, the regressions' pre-fix build). */
export const RAIL_STEP_V1_M = 12;
/** A track this far over the relief (metres, the envelope's lift) stands on a slab whose sides reach down to the ground. */
export const RAISED_M = 0.8;
/** A piece takes the level's stations where the level leaves its chord by more than this (metres): fine and far builds. */
export const LEVEL_TOL_M = { fine: 0.1, far: 0.3 } as const;
/** Spacing of the land samples under a piece (metres) for the never-under-the-ground floor (the land grid is 5 m). */
export const FLOOR_SAMPLE_M = 2;
/** The sleeper texture's tile (metres): the bed top's u runs 0..2·topHalf across it, v along the track. */
export const SLEEPER_TILE_M = 3.1;
/** Tram rails set into a paved street: the rail's foot and head over the ground (the street's own rails lie at ROAD_MARK_LIFT.rail, 6.6 cm), and how far the track's level may stand over the ground before it is a bank after all, m; `maxBridge`: the same for a bridge piece over the street drawn there (without a deck of its own that street sags to the relief); `maxSpan`: the longest bridge laid straight from street to street; `gapM`: the longest stretch between two paved pieces taken as street (half of it at a track's end); `maxEnd`: `maxRise` near a bridge's end, where the track still climbs to a deck it no longer has. */
export const PAVED_RAIL = { foot: 0.05, head: 0.095, maxRise: 0.6, maxBridge: 1.2, maxSpan: 40, gapM: 9, maxEnd: 1.6 } as const;

/** Tones (sRGB 0..255): the ballast's grey-brown gravel, the concrete sleepers on it, the rails (also the flat overview tones). */
// Issue #145: the sleepers were +44 levels over the ballast and read as a grey hatch from the chase camera (5-10 px a
// sleeper at 40-80 m); now +16, a texture up close that the mips average away, and the rails are what stays dark.
export const RAIL_TONES = { ballast: [126, 117, 106] as const, sleeper: [142, 136, 127] as const, track: [88, 82, 77] as const };
/**
 * The rails painted into the bed's texture (issue #145): a dark stripe per rail at the gauge, `half` m each side of the
 * rail's centre (head, foot and its shadow), in `tone`. Constant along the track, so the mips keep it a continuous
 * dark line far past where the 0.14 m ridge rail is a pixel (it broke into dashes there, or vanished).
 */
export const RAIL_STRIPE = { half: 0.12, tone: [62, 56, 52] as const };
/** The stripes' u ranges across the bed's top (u 0..2·topHalf = one SLEEPER_TILE_M tile). */
export function railStripes(): [number, number][] {
  const c = RAIL_SECTION.topHalf, g = RAIL_SECTION.gauge / 2;
  return [c - g, c + g].map(u => [u - RAIL_STRIPE.half, u + RAIL_STRIPE.half] as [number, number]);
}
/** Colours (sRGB): the bridge slab's concrete sides and soffit. */
/**
 * Vertex colours (linear) of the slab: its sides, its soffit, and the deck top under the beds' toes. The deck top is
 * the ballast's tone (RAIL_TONES.ballast as the vertex colour reads it), not the slab's concrete (lane rails-uncover 2026-11-10,
 * feedback 3ddc4cbf "minor surface issues in rail bridge", the Hemboog viaduct by the Sloterdijkerweg 4.8509,52.3892):
 * in the V where two beds part at a switch, and along the 0.15 m past each toe, the concrete read as pale wedges and
 * stripes on the ballast; on a real viaduct the ballast covers the deck from parapet to parapet.
 */
export const RAIL_COLOURS = { slab: [0.6, 0.59, 0.56] as [number, number, number], /** Darker than its sides: no sky reaches it (stations alternate with `rib`, the cross girders' rhythm). */ soffit: [0.25, 0.25, 0.24] as [number, number, number], rib: [0.35, 0.35, 0.33] as [number, number, number], /** A side's lower edge. */ foot: [0.4, 0.39, 0.37] as [number, number, number], deckTop: [0.494, 0.459, 0.416] as [number, number, number] };

/**
 * Yard beds (issue #145, Oostertoegang / Dijksgracht: separate beds with beige sand and water between them read as
 * ribbons, not a railway). Where another track of the same deck (both on a bridge, or both not) runs within
 * `maxM` metres centre to centre on one side, roughly parallel (within `maxDeg`), the bed's top runs on as plain ballast
 * to the midpoint (plus `overlap`) and that side has no shoulder: adjacent tracks share one bed, one shoulder pair
 * for the group. Real yard and main-line centres are 4.0-6.5 m; separate corridors are 10 m+ apart.
 */
export const RAIL_MERGE = { maxM: 7, maxDeg: 25, overlap: 0.05, /** A bridge track and one off the bridges share a bed where their levels differ by at most this (sideGap crossDeck). */ levelM: 0.5 } as const;

/** Segments of every way, bucketed for the side-gap ray test. */
export interface RailSegIndex { grid: Map<string, { way: number; a: Vec2; b: Vec2; /** Metres along the way to `a`. */ s: number }[]>; cellM: number }
export function railSegIndex(ways: readonly RailWay[], cellM = 16): RailSegIndex {
  const grid = new Map<string, { way: number; a: Vec2; b: Vec2; s: number }[]>();
  ways.forEach((w, way) => {
    for (let i = 0, s = 0; i + 1 < w.points.length; s += Math.hypot(w.points[i + 1][0] - w.points[i][0], w.points[i + 1][1] - w.points[i][1]), i++) {
      const a = w.points[i], b = w.points[i + 1];
      const gx0 = Math.floor(Math.min(a[0], b[0]) / cellM), gx1 = Math.floor(Math.max(a[0], b[0]) / cellM);
      const gy0 = Math.floor(Math.min(a[1], b[1]) / cellM), gy1 = Math.floor(Math.max(a[1], b[1]) / cellM);
      if ((gx1 - gx0 + 1) * (gy1 - gy0 + 1) > 400) continue;
      for (let gx = gx0; gx <= gx1; gx++) for (let gy = gy0; gy <= gy1; gy++) { const k = `${gx}:${gy}`; (grid.get(k) ?? grid.set(k, []).get(k)!).push({ way, a, b, s }); }
    }
  });
  return { grid, cellM };
}

/**
 * Distance (m) from `p` along the unit direction `dir` to the nearest segment of another way of the same deck that
 * runs within RAIL_MERGE.maxDeg of `tangent`; Infinity when none lies within RAIL_MERGE.maxM. With `crossDeck`, a way
 * of the other deck (a bridge track beside one off the bridges) counts too where crossDeck(way, metres along it at the
 * hit) says the two beds stand level there (lane rails-uncover 2026-11-10, feedback 3ddc4cbf: on the Hemboog viaduct by
 * the Sloterdijkerweg a bridge track and a track off the bridges run 4-6 m apart on one deck, and the V between their
 * separate beds showed the bridge deck's pale top as a wedge on the ballast).
 */
export function sideGap(index: RailSegIndex, ways: readonly RailWay[], self: number, p: Vec2, dir: Vec2, tangent: Vec2, crossDeck?: (way: number, s: number) => boolean): number {
  const max = RAIL_MERGE.maxM, cos = Math.cos(RAIL_MERGE.maxDeg * Math.PI / 180), c = index.cellM;
  const q: Vec2 = [p[0] + dir[0] * max, p[1] + dir[1] * max];
  const gx0 = Math.floor(Math.min(p[0], q[0]) / c), gx1 = Math.floor(Math.max(p[0], q[0]) / c);
  const gy0 = Math.floor(Math.min(p[1], q[1]) / c), gy1 = Math.floor(Math.max(p[1], q[1]) / c);
  let best = Infinity;
  for (let gx = gx0; gx <= gx1; gx++) for (let gy = gy0; gy <= gy1; gy++) for (const s of index.grid.get(`${gx}:${gy}`) ?? []) {
    const cross = ways[s.way].bridge !== ways[self].bridge;
    if (s.way === self || (cross && !crossDeck)) continue;
    const ex = s.b[0] - s.a[0], ey = s.b[1] - s.a[1], el = Math.hypot(ex, ey);
    if (el < 1e-6 || Math.abs((ex * tangent[0] + ey * tangent[1]) / el) < cos) continue;
    // p + t·dir = a + u·e
    const den = dir[0] * ey - dir[1] * ex;
    if (Math.abs(den) < 1e-9) continue;
    const wx = s.a[0] - p[0], wy = s.a[1] - p[1];
    const t = (wx * ey - wy * ex) / den, u = (wx * dir[1] - wy * dir[0]) / den;
    if (t > 0.01 && t < best && u >= 0 && u <= 1 && (!cross || crossDeck!(s.way, s.s + u * el))) best = t;
  }
  return best <= max ? best : Infinity;
}

/** How far the bed's top reaches on one side (m from the centreline) for a side gap: the midpoint, never under topHalf. */
export function yardReach(gap: number): number | null {
  return gap < RAIL_MERGE.maxM ? Math.max(RAIL_SECTION.topHalf, gap / 2 + RAIL_MERGE.overlap) : null;
}

/** Is a place within `reach` metres of a railway's bridge (a tram's lies in its street)? Undefined where there is none. */
export function nearRailBridge(ways: readonly RailWay[], reach: number): ((x: number, y: number) => boolean) | undefined {
  const bridges = ways.filter(w => w.bridge && w.kind !== 'tram');
  if (!bridges.length) return undefined;
  const { grid, cellM } = railSegIndex(bridges), r = Math.ceil(reach / cellM), reach2 = reach * reach;
  return (x, y) => {
    const gx = Math.floor(x / cellM), gy = Math.floor(y / cellM);
    for (let i = gx - r; i <= gx + r; i++) for (let j = gy - r; j <= gy + r; j++) for (const { a, b } of grid.get(`${i}:${j}`) ?? []) {
      const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
      if ((x - a[0] - t * dx) ** 2 + (y - a[1] - t * dy) ** 2 <= reach2) return true;
    }
    return false;
  };
}

export interface RailMeshes { ballast: MeshArrays; track: MeshArrays; slab: MeshArrays; /** Piers, girders and railings under and beside the bridge decks (railBridge.ts; empty without `under`). */ structure: MeshArrays; stats: RailBuildStats }
export interface RailBuildStats {
  /** The decks' closed area between the slabs and their outline's own edge (railDecks.ts). */
  deckFillM2?: number;
  deckEdgeM?: number;
 /** Bridge runs split where their pieces change structural style (railBridge.ts MasonryViaductBox.archMaxX). */ styleSplits?: number; ways: number; metres: number; bridgeMetres: number; levelCrossingMetres: number; /** Tram metres laid in a paved street, without a bed. */ inStreetMetres?: number; byKind: Record<string, number>; /** Bridge metres drawn on the relief without a slab (railProfile.ts `plain`: no approach places the deck). */ plainBridgeMetres?: number; /** Metres on a slab off a bridge (the envelope lifted the track over RAISED_M). */ raisedMetres?: number; /** railProfile.ts stats. */ profile?: import('./railProfile.js').RailProfileStats; /** platformMeshes stats. */ platforms?: PlatformBuildStats; /** railBridge.ts stats, summed over the runs. */ structure?: RailBridgeStats; /** railSpans.ts: deck spans over streets on tracks off the bridges, their own metres. */ spans?: number; spanMetres?: number; /** groundCell.ts: the deck spans whose street crossing is the cell's own: where, the street's clearance under the floor, the span's length. */ spanList?: { at: Vec2; clear: number; length: number }[] }

export interface RailBuildInput {
  ways: readonly RailWay[];
  /** Is this point the cell's own (pieces are kept by their middle)? */
  inCell: (x: number, y: number) => boolean;
  /** The riding surface (land grid, decks). */
  height: HeightFn;
  /** The land the tracks stand on where it differs from `height`: a street's floor under a rail bridge lowers the land, not the bed (underRail.ts). */
  bedLand?: HeightFn;
  /** In a tunnel's bore (tunnels.ts slots). A slab's piece over one keeps the deck's depth: between a station over the bore and one beside it, whose foot stands in the ground, it hung through the passage (Cuyperspassage 313016874). */
  inBore?: (x: number, y: number) => boolean;
  /** On the street's side of a drawn wall under a rail bridge (underRail.ts beforeWalls). A raised track's side ends at its deck's depth there, as the bridge beside it does; down to the street it slanted across the Bijlmerdreef's wall. */
  beforeWall?: (x: number, y: number) => boolean;
  /** Is this point a bridge way's end (a deck meets the track there)? A flat end there keeps the bed's lift. */
  bridgeEnd?: (p: Vec2) => boolean;
  /** Does this piece of track cross a street at grade (a level crossing): flat bed, rails only, at both its ends. `za`, `zb`: the bed's floor (the profile's level) at its ends, so a street far under it is not a crossing (UNDER_STREET_M). */
  atGrade?: AtGradeTest;
  /** Is this point a paved street surface of the survey (asphalt, clinkers, slabs)? A tram's piece lying on one draws only its rails, set into the street (PAVED_RAIL). */
  paved?: (x: number, y: number) => boolean;
  /** The riding height of a paved street (its deck, or the ground where it has none) at this point, null where there is no such street: a tram's bridge piece on one draws only its rails, on that street. */
  pavedDeck?: (x: number, y: number) => number | null;
  /** Far build (LOD 1): coarser pieces, no rails. */
  far?: boolean;
  /** Draw the rails (default true; off far away on touch devices). */
  rails?: boolean;
  /** The beds' levels (railProfile.ts railLevels); a way without one rides the relief (a bridge: the line between its ends). */
  levels?: ReadonlyMap<RailWay, WayLevel>;
  /** The bed never under the land along its pieces (default true; false: issue #145's per-station ridge only). */
  floor?: boolean;
  /** rail-v1 as it shipped in build 04e3c88 (12 m pieces, bed on the centreline's relief, bridges on their ends' line): the regressions' pre-fix build only. */
  legacy?: boolean;
  /** Level crossings ramp the bed down at the track's grade (CROSSING_RAMP_MAX_M), not in one piece (default true; false: the V of lane rails-classb's before). */
  ramps?: boolean;
  /** Points whose floor is measured (a tunnel cut's box): no floor raise there (the trench's sides are not under the bed). */
  measured?: (x: number, y: number) => boolean;
  /** Points on a platform (railProfile.ts platformTest): AHN's ground there is the platform's top, not land under the bed. */
  onPlatform?: (x: number, y: number) => boolean;
  /** What lies under a bridge deck (railBridge.ts underTest): with it, the decks get piers, girders and railings. */
  under?: (x: number, y: number) => UnderKind;
  /** Open under-deck spaces including pedestrian building passages (e.g. station concourses): keeps raised slabs open and tight soffits clear. */
  openUnder?: (x: number, y: number) => boolean;
  /** RailBridgeInput.surveyed. */
  surveyed?: (x: number, y: number) => boolean;
  /** Deck spans of tracks off the bridges where a street passes under the bed (railSpans.ts underpassSpans): drawn as a bridge there. */
  spans?: ReadonlyMap<RailWay, readonly RailSpan[]>;
  /** The `under` test for the spans' structure (the promoted tracks themselves left out of its tracks at grade); default `under`. */
  spanUnder?: (x: number, y: number) => UnderKind;
}

/** Split every segment into equal pieces of at most `step` metres (deterministic per way, so neighbour cells meet). */
function densifyEven(pts: readonly Vec2[], step: number): Vec2[] {
  const out: Vec2[] = [pts[0]];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / step));
    for (let k = 1; k <= n; k++) out.push([ax + (bx - ax) * k / n, ay + (by - ay) * k / n]);
  }
  return out;
}

function quad(m: MeshArrays, a: number, b: number, c: number, d: number): void { m.indices.push(a, b, c, a, c, d); }
function appendMesh(into: MeshArrays, m: MeshArrays): void {
  const base = into.positions.length / 3;
  for (const x of m.positions) into.positions.push(x);
  for (const x of m.uvs) into.uvs.push(x);
  if (into.colors && m.colors) for (const x of m.colors) into.colors.push(x);
  for (const i of m.indices) into.indices.push(base + i);
}
function v(m: MeshArrays, x: number, y: number, z: number, u: number, w: number, colour?: [number, number, number]): number {
  m.positions.push(x, y, z); m.uvs.push(u, w);
  if (m.colors) m.colors.push(...(colour ?? [1, 1, 1]));
  return m.positions.length / 3 - 1;
}

/** The tracks' meshes for one cell. */
/** What a build notes about a tram way's end: the height of its rail heads there, and of the ones set into a street within SET_IN_JOIN.reachM. */
interface TramBed { /** Metres of the street's way. */ m: number; /** The bridge keeps its bed too. */ both: boolean; /** The level of the bridge's own set-in rails there. */ level?: number }
interface TramEnd { head: number; /** The rails at the end itself are set in. */ sunk: boolean; setIn: { d: number; head: number }[]; bridge: boolean; length: number }
const pointKey = (p: Vec2): string => `${Math.round(p[0] * 10)},${Math.round(p[1] * 10)}`;
/** The map leaves up to this much between a tram bridge's end and the track it goes on in (52.35633, 4.79080: 2.2 m). */
const SPLIT_END_M = 2.5;
/** The name of a tram way's end: one for all that meet there, a bridge's end by a split in the map included. */
function tramEndKeys(ways: readonly RailWay[]): (p: Vec2) => string {
  const ends = ways.filter(w => w.kind === 'tram' && w.points.length > 1).flatMap((w, wi) => [w.points[0], w.points[w.points.length - 1]].map(p => ({ p, wi, bridge: w.bridge, key: pointKey(p) })));
  const met = new Map<string, number>(), alias = new Map<string, string>();
  for (const e of ends) met.set(e.key, (met.get(e.key) ?? 0) + 1);
  for (const e of ends) if (e.bridge && met.get(e.key) === 1) {
    let best = SPLIT_END_M, to = '';
    for (const o of ends) { const d = Math.hypot(o.p[0] - e.p[0], o.p[1] - e.p[1]); if (o.wi !== e.wi && !o.bridge && met.get(o.key) === 1 && d < best) { best = d; to = o.key; } }
    if (to) alias.set(e.key, to);
  }
  return p => alias.get(pointKey(p)) ?? pointKey(p);
}
/**
 * Rails set into the street may stand this much off a bridge's where the two meet, and `grade` more per metre before it,
 * looked at over `reachM`. Else the street keeps its bed past the last rail that does; if both must, as far as a tram climbs the difference at its grade.
 */
export const SET_IN_JOIN = { stepM: 0.12, grade: 0.05, reachM: 20, leastM: 6, shortM: 10 } as const;

/**
 * The rail meshes of a cell. Where a tram's rails set into a paved street would meet a bridge's at another height (the
 * street is drawn 0.4-0.9 m under the tram's own deck: Cornelis Lelylaan, 52.35815, 4.84286), that join keeps its bed
 * on the street's side, rising from the bridge's rails; only where they still do not meet, on the bridge too, which
 * covers its street with gravel from end to end (200 m² at that bridge, 2026-12-25). The profile brings the two beds together (unless a stub of bed on the street's side makes the step: that goes,
 * 52.37815, 4.90476); the ways are then built again, at most a few times.
 */
export function railMeshes(input: RailBuildInput): RailMeshes {
  const keepBed = new Map<string, TramBed>(), closed = new Set<string>(), endKey = tramEndKeys(input.ways);
  const meets = !!(input.paved || input.pavedDeck) && input.ways.some(w => w.kind === 'tram' && w.bridge);
  for (let pass = 0; ; pass++) {
    // Only the tram ways' ends are looked at until nothing changes any more; the meshes are built once, last.
    const ends = new Map<string, TramEnd[]>(), before = keepBed.size + closed.size;
    let widened = false;
    if (pass < 7 && meets) buildRailMeshes(input, keepBed, closed, endKey, ends);
    for (const [k, list] of ends) {
      if (list.length < 2 || !list.some(e => e.bridge)) continue;
      const far = (q: { d: number; head: number }, o: TramEnd) => Math.abs(q.head - o.head) > SET_IN_JOIN.stepM + SET_IN_JOIN.grade * q.d;
      const apart = list.some(e => e.setIn.some(q => list.some(o => o !== e && far(q, o))))
        || (list.some(e => e.setIn.length) && Math.max(...list.map(e => e.head)) - Math.min(...list.map(e => e.head)) > SET_IN_JOIN.stepM);
      if (!apart) continue;
      // First the cheap way: a bridge set in on its side makes a stub of bed on the other a gap between two set-in stretches.
      if (!closed.has(k) && list.some(e => e.bridge && e.sunk) && list.some(e => !e.sunk)) closed.add(k); else if (!keepBed.get(k)?.both) {
        const had = keepBed.get(k), on = list.find(e => e.bridge && e.sunk);
        // A bridge too short for a bed to come down to its rails at both ends keeps its own, as before (52.35478, 4.99605: 8 m).
        if (had || list.some(e => e.bridge && e.length < SET_IN_JOIN.shortM)) {
          const heads = list.flatMap(e => [e.head, ...e.setIn.map(q => q.head)]);
          keepBed.set(k, { m: Math.min(SET_IN_JOIN.reachM, Math.max(SET_IN_JOIN.leastM, (Math.max(...heads) - Math.min(...heads)) / RAIL_GRADE.tram)), both: true });
        } else {
          // Past the last rail in the street that the bridge's cannot be reached from, and no farther: the rest stays paved.
          const off = list.filter(e => !e.bridge).flatMap(e => e.setIn.filter(q => list.some(o => o.bridge && far(q, o))).map(q => q.d));
          keepBed.set(k, { m: Math.min(SET_IN_JOIN.reachM, Math.max(SET_IN_JOIN.leastM, ...off.map(d => d + 0.1))), both: false, ...(on ? { level: on.head - PAVED_RAIL.head } : {}) });
        }
        widened ||= !!had;
      }
    }
    if (keepBed.size + closed.size === before && !widened) return buildRailMeshes(input, keepBed, closed, endKey);
  }
}

/** The meshes; with `ends` only the tram ways' ends are worked out, into it, and nothing is drawn. */
function buildRailMeshes(input: RailBuildInput, keepBed: ReadonlyMap<string, TramBed>, closed: ReadonlySet<string>, endKey: (p: Vec2) => string, ends?: Map<string, TramEnd[]>): RailMeshes {
  const S = RAIL_SECTION;
  const ballast = emptyMesh(), track = emptyMesh(), slab = emptyMesh(true), structure = emptyMesh(true);
  const stats: RailBuildStats = { ways: 0, metres: 0, bridgeMetres: 0, levelCrossingMetres: 0, byKind: {} };
  const drawRails = input.rails !== false && !input.far;
  const segs = railSegIndex(input.ways), deckRuns: RailDeckStation[][] = [];
  for (let wi = 0; wi < input.ways.length; wi++) {
    const way = input.ways[wi];
    if (ends && way.kind !== 'tram') continue;
    const coarse = densifyEven(way.points, input.far ? RAIL_STEP_M.far : input.legacy ? RAIL_STEP_V1_M : RAIL_STEP_M.fine);
    // Which pieces are the cell's own (by the even piece's middle); nothing to do when none is.
    const coarseOwn: boolean[] = [];
    let any = false;
    for (let i = 0; i + 1 < coarse.length; i++) { const o = input.inCell((coarse[i][0] + coarse[i + 1][0]) / 2, (coarse[i][1] + coarse[i + 1][1]) / 2); coarseOwn.push(o); any ||= o; }
    if (!any) continue;
    stats.ways++;
    // Where the level bends inside a piece (a deck meeting its approach, a ramp's foot), the piece takes the level's
    // own stations, so the bed follows it and two ways meeting there meet at one height.
    const level = input.levels?.get(way);
    // A deck span's ends are stations of their own (the slab starts and ends there, railSpans.ts).
    const spans = way.bridge ? undefined : input.spans?.get(way);
    const pts: Vec2[] = [coarse[0]], own: boolean[] = [];
    for (let i = 0, s0 = 0; i + 1 < coarse.length; i++) {
      const a = coarse[i], b = coarse[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), s1 = s0 + len;
      const cuts: number[] = [];
      if (level) {
        const inner = level.s.map((s, j) => j).filter(j => level.s[j] > s0 + 0.05 && level.s[j] < s1 - 0.05);
        const za = levelAt(level, s0), zb = levelAt(level, s1);
        if (inner.some(j => Math.abs(level.z[j] - (za + (zb - za) * (level.s[j] - s0) / (len || 1))) > (input.far ? LEVEL_TOL_M.far : LEVEL_TOL_M.fine))) {
          for (const j of inner) cuts.push(level.s[j]);
        }
      }
      if (spans?.length) {
        for (const r of spans) for (const e of [r.s0, r.s1]) if (e > s0 + 0.05 && e < s1 - 0.05 && !cuts.some(c => Math.abs(c - e) < 0.05)) cuts.push(e);
        cuts.sort((p, q) => p - q);
      }
      for (const c of cuts) { const f = (c - s0) / (len || 1); pts.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); own.push(coarseOwn[i]); }
      pts.push(b); own.push(coarseOwn[i]);
      s0 = s1;
    }
    const n = pts.length;
    const normals = vertexNormals(pts, 1.6);
    const along: number[] = [0];
    for (let i = 1; i < n; i++) along.push(along[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const total = along[n - 1];
    // Ground under the centreline; the bed's level from the profile (a bridge without one rides the straight line
    // between its ends' heights, never under the surface it crosses).
    const bedLand = input.bedLand ?? input.height, ground = pts.map(p => bedLand(p[0], p[1]));
    const bridge = way.bridge && !level?.plain;
    // A station on a deck: the bridge way's, or one inside a deck span over a street (railSpans.ts).
    const onSpan = spans?.length ? along.map(s => inSpan(spans, s)) : null;
    const decked = (i: number) => bridge || (!!onSpan && onSpan[i]);
    const z = level ? along.map(s => levelAt(level, s)) : way.bridge ? ground.map((g, i) => Math.max(g, ground[0] + (ground[n - 1] - ground[0]) * (total > 0 ? along[i] / total : 0))) : ground;
    const flat = pts.map(() => false);
    // A flat station's floor: the relief under it, or near a deck's end the street's level where that stands higher
    // (lane R2-A: the Cornelis Lelylaan tram in its median, the carriageway beside it on the embankment at +3.8 and the fill under the viaduct's end at +0.2 under the track; the bed fell 1.5 m onto the fill).
    const flatZ = ground.slice();
    // Only near a deck's end: elsewhere the street's sampled level is no better than the relief (the Radarweg trench's
    // yard crossings took a level 1.4 m over their bed and lifted the track under the road bridge).
    const streetLevel = (i: number, g: boolean | number, deck: boolean) => { if (deck && typeof g === 'number' && g > ground[i]) flatZ[i] = Math.max(flatZ[i], g); };
    // Within ABUTMENT_M of a deck's end the relief and the streets beside it are AHN's fill under the deck (lane R2-A,
    // the Cornelis Lelylaan carriageway's own fill at +2.5 beside the tram's +3.7): a street under
    // the bed's level there is not crossed at grade (more than DECK_END_FLAT_M: a crossing at a deck's end is level with
    // the deck); the profile's level (held to the deck, railProfile.ts abutments) stands, and a crossing there takes the
    // street's level wherever it stands over the relief under the track.
    const deckAt = [0, n - 1].filter(i => !way.bridge && !!input.bridgeEnd?.(pts[i])).map(i => along[i]);
    const nearDeck = (i: number) => deckAt.some(s => Math.min(Math.abs(along[i] - s), Math.abs(along[i + 1] - s)) <= ABUTMENT_M);
    const grade = (i: number): boolean | number => {
      // The floor levels go to the test (a street far under them passes under) only on an island levelled with the
      // decks and near a deck's end: elsewhere a profile lifted 2.5 m over a street at grade is the profile's error
      // (the Sloterdijk trench's service roads, the Kranenbergpad siding), and the street wins.
      // When the bed stands >= 3.0 m above a street (e.g. a heavy-rail embankment approach with a cycleway running
      // along its foot, Muiderpoort w161975529 at 4.1 m below), the street passes below, not at grade (well above the
      // 1.5–2.5 m profile lift over flat crossings at Sloterdijk / Kranenbergpad).
      const guard = !!level?.island || nearDeck(i);
      const g = input.atGrade!(pts[i], pts[i + 1], guard ? z[i] : undefined, guard ? z[i + 1] : undefined);
      if (g !== false && typeof g === 'number') {
        if (nearDeck(i) && Math.min(z[i], z[i + 1]) - g > DECK_END_FLAT_M) return false;
        if (!guard && Math.min(z[i], z[i + 1]) - g >= 3.0) return false;
      }
      return g;
    };
    if (!way.bridge && input.atGrade) for (let i = 0; i + 1 < n; i++) {
      if (onSpan && onSpan[i] && onSpan[i + 1]) continue;
      if (!(own[i] || (i > 0 && own[i - 1]) || (i + 2 < n && own[i + 1]))) continue;
      const g = grade(i);
      if (g === false) continue;
      flat[i] = flat[i + 1] = true;
      const deck = nearDeck(i);
      streetLevel(i, g, deck); streetLevel(i + 1, g, deck);
    }
    // Tram track in a paved street (a junction's connecting curve, a stop on asphalt): no bed of its own. rail-v1 keeps
    // these pieces where no street beside them carries `embedded_rails`, and each drew a gravel bank that stopped dead in
    // the asphalt (Frederik Hendrikplantsoen; 14 km at 299 places, 2026-12-22).
    const inStreet = pts.map(() => false), onDeck = pts.map(() => false);
    const maxRise = (i: number) => (nearDeck(i) ? PAVED_RAIL.maxEnd : PAVED_RAIL.maxRise);
    // An end where the street and the bridge do not meet (SET_IN_JOIN) keeps its bed for a stretch.
    const bedEnds = way.kind === 'tram' && keepBed.size ? [0, n - 1].filter(e => (way.bridge ? keepBed.get(endKey(pts[e]))?.both : keepBed.has(endKey(pts[e])))) : [];
    const keepsBed = (i: number) => bedEnds.some(e => Math.min(Math.abs(along[i] - along[e]), Math.abs(along[i + 1] - along[e])) < keepBed.get(endKey(pts[e]))!.m);
    const setIn = (i: number) => {
      inStreet[i] = flat[i] = flat[i + 1] = true;
    };
    if (input.paved && way.kind === 'tram' && !way.bridge) for (let i = 0; i + 1 < n; i++) {
      if (keepsBed(i) || (onSpan && (onSpan[i] || onSpan[i + 1]))) continue;
      if (Math.max(z[i] - ground[i], z[i + 1] - ground[i + 1]) > maxRise(i)) continue;
      const [a, b] = [pts[i], pts[i + 1]];
      if (!input.paved(a[0], a[1]) || !input.paved(b[0], b[1]) || !input.paved((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) continue;
      setIn(i);
    }
    // A few metres between two such pieces (an island's nose, a kerb stone, a seam of the survey) are street too: a stub of
    // bed there stood up out of the paving as a dark splinter.
    if (input.paved && way.kind === 'tram' && !way.bridge && inStreet.some(Boolean)) for (let i = 0; i + 1 < n; i++) {
      if (inStreet[i]) continue;
      let j = i;
      while (j + 1 < n && !inStreet[j]) j++;
      const open = (i === 0 && !closed.has(endKey(pts[0]))) || (j === n - 1 && !closed.has(endKey(pts[n - 1]))), len = along[j] - along[i];
      let rise = 0, spanned = false;
      for (let q = i; q <= j; q++) { rise = Math.max(rise, z[q] - ground[q] - maxRise(Math.min(q, n - 2))); spanned ||= !!onSpan && onSpan[q]; }
      if (len <= (open ? PAVED_RAIL.gapM / 2 : PAVED_RAIL.gapM) && rise <= 0 && !spanned) for (let q = i; q < j; q++) if (!keepsBed(q)) setIn(q);
      i = j - 1;
    }
    // On a bridge the street's deck carries the rails: a second deck with its own bed stood 0.3-0.5 m over the street and
    // ended in a step at both quays (the Plantage bridge, 52.36738,4.90690).
    if (input.pavedDeck && way.kind === 'tram' && way.bridge && !bedEnds.length) {
      const deck = pts.map(p => input.pavedDeck!(p[0], p[1]));
      // The way may end on the quay's coping, a step short of the street behind it.
      for (const [e, q] of [[0, 1], [n - 1, n - 2]]) { const d = Math.hypot(pts[e][0] - pts[q][0], pts[e][1] - pts[q][1]) || 1; for (const m of [1, 2, 3]) deck[e] ??= input.pavedDeck!(pts[e][0] + (pts[e][0] - pts[q][0]) / d * m, pts[e][1] + (pts[e][1] - pts[q][1]) / d * m); }
      const on = (i: number) => deck[i] !== null && Math.abs(deck[i]! - z[i]) <= PAVED_RAIL.maxBridge;
      for (let i = 0; i + 1 < n; i++) onDeck[i] = on(i) && on(i + 1) && input.pavedDeck((pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2) !== null;
      // A bridge from street to street (the water between has no street of its own): its deck spans straight between the
      // two, the rails set in it. A longer one keeps its bed where no street carries it.
      const whole = on(0) && on(n - 1) && total <= PAVED_RAIL.maxSpan;
      for (let i = 0; i + 1 < n; i++) inStreet[i] = onDeck[i] || whole;
      const line = (i: number) => deck[0]! + (deck[n - 1]! - deck[0]!) * (total > 0 ? along[i] / total : 0);
      // Flat, as on the street: where only part of the bridge is set in, the next piece of bed rises from the rails there
      // instead of standing 0.4 m over them (52.35077, 4.79362).
      for (let i = 0; i < n; i++) if (inStreet[i] || (i > 0 && inStreet[i - 1])) {
        z[i] = flatZ[i] = whole ? Math.max(line(i), on(i) ? deck[i]! : -Infinity) : deck[i]!;
        flat[i] = true;
      }
    }
    /** Is this station's rail set into a street, on either side of it? */
    // An end whose bed rises from the rails set into the bridge it meets (TramBed.level).
    const fromBridge = (i: number) => (way.bridge || (i !== 0 && i !== n - 1) || !bedEnds.includes(i) ? undefined : keepBed.get(endKey(pts[i]))!.level);
    const sunk = (i: number) => inStreet[i] || (i > 0 && inStreet[i - 1]) || fromBridge(i) !== undefined;
    // Set into the street means at the street's drawn height, not at the level a deck's end lent the station (`streetLevel`).
    // A deck far over the track is a road bridge it passes under (52.33656, 4.89007: the rails lay on that bridge, 6 m up).
    if (!way.bridge) for (let i = 0; i < n; i++) if (sunk(i)) {
      const deck = input.pavedDeck?.(pts[i][0], pts[i][1]) ?? null;
      flatZ[i] = deck !== null && deck - Math.max(z[i], ground[i]) <= PAVED_RAIL.maxBridge ? deck : ground[i];
    }
    for (const e of bedEnds) { const l = fromBridge(e); if (l !== undefined) { flat[e] = true; flatZ[e] = l; } }
    if (onSpan) for (let i = 0; i < n; i++) if (onSpan[i]) flat[i] = false;
    // Crossing ramps (lane rails-uncover 2026-11-10): a level crossing pulls the bed onto the street (`flat`); the pieces
    // either side come down to it at the track's grade (RAIL_GRADE) instead of in one 6 m piece, which drew a V up to
    // 1.6 m deep where the profile lifted the bed (the Piet Kranenbergpad siding, the Arlandabrug footway). Every
    // crossing of the way counts, owned here or not, so neighbouring cells ramp alike. Only lowers; the floor rule below
    // still keeps the bed over the land along it.
    if (!way.bridge && input.atGrade && input.ramps !== false && !input.legacy) {
      const src: number[] = [];
      for (let i = 0; i + 1 < n; i++) if (!(onSpan && onSpan[i] && onSpan[i + 1]) && grade(i) !== false) src.push(i, i + 1);
      if (src.length) {
        const g = RAIL_GRADE[way.kind];
        for (let i = 0; i < n; i++) {
          if (flat[i] || (onSpan && onSpan[i])) continue;
          let cap = Infinity;
          for (const j of src) { const d = Math.abs(along[i] - along[j]); if (d <= CROSSING_RAMP_MAX_M) cap = Math.min(cap, flatZ[j] + g * d); }
          if (cap < z[i]) z[i] = Math.max(ground[i], cap);
        }
      }
    }
    // Never under the ground: each piece's chord (centre and both top edges) stays over the land sampled along it,
    // both its stations raised by the piece's worst deficit; each toe over the highest land along its edge.
    // Read after the ramps above: a set-in stretch a few metres off pulls the bed at the deck down with it.
    if (ends) for (const e of [0, n - 1]) {
      const k = endKey(pts[e]), headAt = (i: number) => (sunk(i) ? (way.bridge ? z[i] : flatZ[i]) + PAVED_RAIL.head : z[i] + S.topLift + S.railHeight);
      const setIn = pts.map((_, i) => ({ i, d: Math.abs(along[i] - along[e]) })).filter(q => sunk(q.i) && q.d < SET_IN_JOIN.reachM).map(q => ({ d: q.d, head: headAt(q.i) }));
      ends.set(k, [...(ends.get(k) ?? []), { head: headAt(e), sunk: sunk(e), setIn, bridge: way.bridge, length: total }]);
    }
    if (ends) continue;
    const needed = (i: number) => (i > 0 && own[i - 1]) || (i < n - 1 && own[i]);
    const raise = new Float64Array(n), toeL = new Float64Array(n - 1).fill(-Infinity), toeR = new Float64Array(n - 1).fill(-Infinity);
    const zb = (i: number) => (flat[i] ? flatZ[i] : z[i]);
    const isHeavy = way.kind === 'rail' || way.kind === 'subway' || way.kind === 'narrow_gauge';
    if (input.floor !== false && !input.legacy) for (let i = 0; i + 1 < n; i++) {
      if ((!needed(i) && !needed(i + 1)) || (!isHeavy && (input.measured?.(pts[i][0], pts[i][1]) || input.measured?.(pts[i + 1][0], pts[i + 1][1])))) continue;
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1], len = along[i + 1] - along[i], nx = -(by - ay) / (len || 1), ny = (bx - ax) / (len || 1);
      const k = Math.max(1, Math.ceil(len / FLOOR_SAMPLE_M));
      let deficit = 0;
      for (let j = 0; j <= k; j++) {
        const f = j / k, x = ax + (bx - ax) * f, y = ay + (by - ay) * f, chord = zb(i) * (1 - f) + zb(i + 1) * f;
        const landBy = (h: HeightFn) => (o: number) => { const px = x + nx * o, py = y + ny * o; return o && input.onPlatform?.(px, py) ? -Infinity : h(px, py); }, land = landBy(input.height), under = landBy(bedLand);
        for (const o of [-S.topHalf, 0, S.topHalf]) deficit = Math.max(deficit, under(o) - chord);
        toeL[i] = Math.max(toeL[i], land(S.toeHalf));
        toeR[i] = Math.max(toeR[i], land(-S.toeHalf));
      }
      if (!flat[i]) raise[i] = Math.max(raise[i], deficit);
      if (!flat[i + 1]) raise[i + 1] = Math.max(raise[i + 1], deficit);
    }
    const both = (a: Float64Array, i: number) => Math.max(i > 0 ? a[i - 1] : -Infinity, i < n - 1 ? a[i] : -Infinity);
    // Without the floor (`floor: false`, the build of issue #145) the bed stands topLift over the highest land under its
    // top at each station (centre and both edges); rail-v1 (`legacy`) on the centreline's relief alone.
    const ridge = (i: number) => (way.bridge || flat[i] ? z[i] : Math.max(z[i], ...[S.topHalf, -S.topHalf].map(o => { const [nx, ny, k] = normals[i]; return input.height(pts[i][0] + nx * o * k, pts[i][1] + ny * o * k); })));
    const base = (i: number) => (input.legacy ? zb(i) : input.floor === false ? ridge(i) : zb(i) + raise[i]);
    // A flat end meeting a bridge's deck keeps the bed's full lift (lane R2-A): the deck's bed stands topLift over its
    // floor, and the two beds meet at one top instead of a 0.27 m lip.
    const deckEnd = (i: number) => !way.bridge && fromBridge(i) === undefined && (i === 0 || i === n - 1) && !!input.bridgeEnd?.(pts[i]);
    const lift = (i: number) => (flat[i] && !deckEnd(i) ? S.flatLift : S.topLift - (way.service ? S.serviceDrop : 0));
    const top = (i: number) => base(i) + lift(i);
    // On a slab: a bridge, or a track lifted clear of the land across its bed (an approach over the fill's dip).
    // Extend by one station at every slab transition so the slab + soffit run continuously into the embankment instead of
    // dropping the transition segment (leaving one-sided ballast invisible from below with sky between the rails).
    const across = (i: number) => { const [nx, ny, k] = normals[i]; return Math.max(input.height(pts[i][0], pts[i][1]), input.height(pts[i][0] + nx * S.topHalf * k, pts[i][1] + ny * S.topHalf * k), input.height(pts[i][0] - nx * S.topHalf * k, pts[i][1] - ny * S.topHalf * k)); };
    const rawSlab = Array.from({ length: n }, (_, i) => decked(i) || (zb(i) - across(i) > RAISED_M));
    const slabbed = (i: number) => rawSlab[i] || (i > 0 && rawSlab[i - 1]) || (i + 1 < n && rawSlab[i + 1]);
    const at = (i: number, off: number): Vec2 => { const [nx, ny, k] = normals[i]; return [pts[i][0] + nx * off * k, pts[i][1] + ny * off * k]; };
    // Yard beds: the top runs on to the midpoint where a neighbouring track lies within RAIL_MERGE.maxM (not at a level crossing).
    const reach = (i: number, side: 1 | -1): number | null => {
      if (flat[i]) return null;
      const [nx, ny] = normals[i], j = Math.min(i, n - 2), tx = pts[j + 1][0] - pts[j][0], ty = pts[j + 1][1] - pts[j][1], tl = Math.hypot(tx, ty) || 1;
      // Across decks only on the profile's levels (both ways have one; the legacy build keeps its separate beds).
      const crossDeck = level && !input.legacy ? (other: number, s: number) => { const l = input.levels!.get(input.ways[other]); return !!l && Math.abs(levelAt(l, s) - z[i]) <= RAIL_MERGE.levelM; } : undefined;
      return yardReach(sideGap(segs, input.ways, wi, pts[i], [nx * side, ny * side], [tx / tl, ty / tl], crossDeck));
    };
    // Per station: the bed's five vertices (toe, top edge, top edge, toe) and the rails.
    const bedReach: [number | null, number | null][] = [];
    const bedIdx: number[][] = [], railIdx: number[][] = [], slabIdx: number[][] = [], onStreetSide = new Set<number>();
    for (let i = 0; i < n; i++) {
      if (!needed(i)) { bedReach.push([null, null]); bedIdx.push([]); railIdx.push([]); slabIdx.push([]); continue; }
      const t = top(i), vv = along[i], onSlab = slabbed(i);
      const toeZ = (p: Vec2, edge: Float64Array) => (onSlab ? t - S.topLift + S.toeLift : flat[i] ? t : Math.min(t, Math.max(input.height(p[0], p[1]), both(edge, i)) + S.toeLift));
      const le = at(i, S.topHalf), re = at(i, -S.topHalf);
      // Yard bed: the top's plain-ballast run to the midpoint (its height there the neighbour's, so the two meet),
      // and no shoulder on that side (the toe sits on the run's edge).
      const lr = reach(i, 1), rr = reach(i, -1);
      const lx = at(i, lr ?? S.topHalf), rx = at(i, -(rr ?? S.topHalf));
      const runZ = (p: Vec2) => (onSlab ? t : Math.max(t - 0.25, input.height(p[0], p[1]) + S.topLift));
      const lxz = lr == null ? t : runZ(lx), rxz = rr == null ? t : runZ(rx);
      const lt = lr == null ? at(i, S.toeHalf) : lx, rt = rr == null ? at(i, -S.toeHalf) : rx;
      // u: the shoulders sample the gravel column at the tile's edge, the top runs across the sleepers.
      bedIdx.push([
        v(ballast, lt[0], lt[1], lr == null ? toeZ(lt, toeL) : lxz, 0.05, vv),
        v(ballast, le[0], le[1], t, 0, vv),
        v(ballast, re[0], re[1], t, 2 * S.topHalf, vv),
        v(ballast, rt[0], rt[1], rr == null ? toeZ(rt, toeR) : rxz, 2 * S.topHalf - 0.05, vv),
        // The shoulders' own copies of the top edges (u in the gravel column, so no sleeper ends smear down the slope).
        v(ballast, le[0], le[1], t, 0.05, vv),
        v(ballast, re[0], re[1], t, 2 * S.topHalf - 0.05, vv),
        // The yard runs' outer edges (on the top edge when the side has no neighbour).
        v(ballast, lx[0], lx[1], lxz, 0.05, vv),
        v(ballast, rx[0], rx[1], rxz, 2 * S.topHalf - 0.05, vv),
      ]);
      bedReach.push([lr, rr]);
      if (drawRails) {
        const r: number[] = [];
        // In a paved street on either side of the station: the rail lies in the surface, the next piece of bed starts from it.
        const foot = sunk(i) ? t - lift(i) + PAVED_RAIL.foot : t, head = sunk(i) ? t - lift(i) + PAVED_RAIL.head : t + S.railHeight;
        for (const c of [S.gauge / 2, -S.gauge / 2]) {
          // A low-poly rail: a ridge (two faces) over the bed, its head at the centre.
          const o = at(i, c + S.railWidth / 2), m = at(i, c), ii = at(i, c - S.railWidth / 2);
          r.push(v(track, o[0], o[1], foot, 0, vv), v(track, m[0], m[1], head, 0, vv), v(track, ii[0], ii[1], foot, 0, vv));
        }
        railIdx.push(r);
      } else railIdx.push([]);
      if (onSlab) {
        // A yard of bridge tracks shares one deck: the slab runs on under the bed's yard run (no water between tracks).
        // A bridge's slab is slabDepth deep; a raised track's reaches down into the ground beside it, EXCEPT where a
        // street, water, or lowered under-rail floor lies underneath (e.g. a skew street at a bridge's end: w739107380,
        // w30768416), where dropping to `input.height` walls off the underpass.
        const sl = at(i, lr == null ? S.slabHalf : lr + RAIL_MERGE.overlap), sr = at(i, -(rr == null ? S.slabHalf : rr + RAIL_MERGE.overlap)), st = t - S.topLift;
        const openAt = (p: Vec2) => {
          if (input.openUnder?.(p[0], p[1])) return true;
          const u = input.under?.(p[0], p[1]);
          if (u === 'road' || u === 'water' || input.surveyed?.(p[0], p[1])) return true;
          return !!input.bedLand && input.bedLand(p[0], p[1]) - input.height(p[0], p[1]) > 0.4;
        };
        const overOpen = openAt(pts[i]) || openAt(sl) || openAt(sr);
        const openSlab = decked(i) || !rawSlab[i] || overOpen;
        // A side with an under-rail wall before it is that wall's to close, not the slab's.
        const open = [sl, sr].filter(p => !input.beforeWall?.(p[0], p[1]));
        const groundUnder = Math.max(input.height(pts[i][0], pts[i][1]), input.height(sl[0], sl[1]), input.height(sr[0], sr[1]));
        const slabSoffit = overOpen ? tightSoffit(st, groundUnder) : st - S.slabDepth;
        const sb = openSlab ? slabSoffit : Math.min(st - S.slabDepth, ...open.map(p => input.height(p[0], p[1]))) - 0.2;
        if (open.length < 2) onStreetSide.add(i);
        slabIdx.push([
          v(slab, sl[0], sl[1], st, 0, vv, RAIL_COLOURS.slab), v(slab, sl[0], sl[1], sb, 0, vv, RAIL_COLOURS.foot),
          v(slab, sr[0], sr[1], st, 0, vv, RAIL_COLOURS.slab), v(slab, sr[0], sr[1], sb, 0, vv, RAIL_COLOURS.foot),
          v(slab, sl[0], sl[1], sb, 0, vv, i % 2 ? RAIL_COLOURS.rib : RAIL_COLOURS.soffit), v(slab, sr[0], sr[1], sb, 0, vv, i % 2 ? RAIL_COLOURS.rib : RAIL_COLOURS.soffit),
          // A deck top on the slab under the bed's toes (the bed's shoulders end on it).
          v(slab, sl[0], sl[1], st + 0.01, 0, vv, RAIL_COLOURS.deckTop), v(slab, sr[0], sr[1], st + 0.01, 0, vv, RAIL_COLOURS.deckTop),
        ]);
      } else slabIdx.push([]);
    }
    // The deck's structure (railBridge.ts): the whole way's stations, so neighbouring cells place the same piers; a deck
    // span's (railSpans.ts) from its first station to its last.
    // A run whose pieces change style (railBridge.ts MasonryViaductBox.archMaxX: De Bogen's arches end at the Westerdok)
    // is drawn as one run per style, each piece styled by its middle (lane ij-viaduct-notes-20261218).
    const pieceStyle = (i: number) => (way.kind === 'rail' && isMasonryViaduct((pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2) ? 'masonry' : 'concrete');
    const structureRun = (from: number, to: number, under: (x: number, y: number) => UnderKind) => {
      for (let i = from + 1; i < to; i++) if (pieceStyle(i) !== pieceStyle(i - 1)) { stats.styleSplits = (stats.styleSplits ?? 0) + 1; structureRun(from, i, under); structureRun(i, to, under); return; }
      const runOwn = own.slice(from, to);
      if (!runOwn.some(Boolean)) return;
      const deck: RailDeckStation[] = [];
      for (let i = from; i <= to; i++) {
        const [nx, ny, k] = normals[i], st = top(i) - S.topLift, lr = needed(i) ? bedReach[i][0] : reach(i, 1), rr = needed(i) ? bedReach[i][1] : reach(i, -1);
        const left = lr == null ? S.slabHalf : lr + RAIL_MERGE.overlap, right = rr == null ? S.slabHalf : rr + RAIL_MERGE.overlap;
        const pL: Vec2 = [pts[i][0] + nx * left * k, pts[i][1] + ny * left * k], pR: Vec2 = [pts[i][0] - nx * right * k, pts[i][1] - ny * right * k];
        const overOpen = !!input.openUnder?.(pts[i][0], pts[i][1]) || under(pts[i][0], pts[i][1]) === 'road' || under(pL[0], pL[1]) === 'road' || under(pR[0], pR[1]) === 'road' || !!input.surveyed?.(pts[i][0], pts[i][1]);
        const groundUnder = Math.max(input.height(pts[i][0], pts[i][1]), input.height(pL[0], pL[1]), input.height(pR[0], pR[1]));
        const soffit = overOpen ? tightSoffit(st, groundUnder) : st - S.slabDepth;
        deck.push({ p: pts[i], n: [nx, ny], k, s: along[i], top: st, soffit, left, right, sharedL: lr != null, sharedR: rr != null });
      }
      deckRuns.push(deck);
      const style = pieceStyle(from);
      const b = railBridgeMesh({ stations: deck, own: runOwn, ground: input.height, under, far: !!input.far, style, ...(input.surveyed ? { surveyed: input.surveyed } : {}), ...(input.openUnder ? { openUnder: input.openUnder } : {}) });
      if (b.stats.runs) {
        appendMesh(structure, b.mesh);
        const t = stats.structure ??= { runs: 0, piers: 0, girderMetres: 0, viaductMetres: 0, railingMetres: 0, triangles: 0, pierColumns: 0, arches: 0 };
        for (const key of Object.keys(t) as (keyof RailBridgeStats)[]) t[key] += b.stats[key];
      }
    };
    if (bridge && input.under) structureRun(0, n - 1, input.under);
    else if (onSpan) {
      const under = input.spanUnder ?? input.under;
      for (let i = 0; i < n; i++) {
        if (!onSpan[i]) continue;
        let j = i;
        while (j + 1 < n && onSpan[j + 1]) j++;
        if (j > i) {
          if (under) structureRun(i, j, under);
          let m = 0;
          for (let q = i; q < j; q++) if (own[q]) m += along[q + 1] - along[q];
          if (m > 0) { stats.spans = (stats.spans ?? 0) + 1; stats.spanMetres = (stats.spanMetres ?? 0) + m; }
        }
        i = j;
      }
    }
    for (let i = 0; i + 1 < n; i++) {
      if (!own[i]) continue;
      const len = along[i + 1] - along[i];
      stats.metres += len;
      stats.byKind[way.kind] = (stats.byKind[way.kind] ?? 0) + len;
      if (way.bridge) stats.bridgeMetres += len;
      if (way.bridge && !bridge) stats.plainBridgeMetres = (stats.plainBridgeMetres ?? 0) + len;
      if (!bridge && slabbed(i) && slabbed(i + 1)) stats.raisedMetres = (stats.raisedMetres ?? 0) + len;
      if (flat[i] && flat[i + 1]) stats.levelCrossingMetres += len;
      const a = bedIdx[i], b = bedIdx[i + 1];
      // Left normal is +offset: a[0] toe left, a[1] top left, a[2] top right, a[3] toe right. CCW from above.
      // Left: the yard run (top edge → run edge), then the shoulder (run edge → toe); right mirrored. A run or
      // shoulder that is degenerate at both ends (no neighbour / merged on that side) is skipped.
      if (inStreet[i]) stats.inStreetMetres = (stats.inStreetMetres ?? 0) + len;
      else {
        quad(ballast, a[2], b[2], b[1], a[1]);
        const [ra0, rb0] = [bedReach[i], bedReach[i + 1]];
        if (ra0[0] != null || rb0[0] != null) quad(ballast, a[4], b[4], b[6], a[6]);
        if (ra0[0] == null || rb0[0] == null) quad(ballast, a[6], b[6], b[0], a[0]);
        if (ra0[1] != null || rb0[1] != null) quad(ballast, a[7], b[7], b[5], a[5]);
        if (ra0[1] == null || rb0[1] == null) quad(ballast, a[3], b[3], b[7], a[7]);
      }
      const ra = railIdx[i], rb = railIdx[i + 1];
      if (ra.length && rb.length) for (const o of [0, 3]) {
        // Per rail: the face towards +normal, the face towards -normal.
        quad(track, ra[o], rb[o], rb[o + 1], ra[o + 1]);
        quad(track, ra[o + 1], rb[o + 1], rb[o + 2], ra[o + 2]);
      }
      // The piece that crosses a wall under the bridge keeps the deck's depth to its far end: sloping down to the bank behind
      // the wall, it came out through the wall's top.
      const level = (k: number, s: number[]) => {
        if (!s.length || decked(k) || onStreetSide.has(k)) return s;
        if (slab.positions[s[1] * 3 + 2] >= slab.positions[s[0] * 3 + 2] - S.slabDepth - 0.2) return s;
        const P = slab.positions, z = P[s[0] * 3 + 2] - S.slabDepth - 0.2, low = (q: number, c: [number, number, number]) => v(slab, P[q * 3], P[q * 3 + 1], z, 0, along[k], c), c = k % 2 ? RAIL_COLOURS.rib : RAIL_COLOURS.soffit;
        return [s[0], low(s[1], RAIL_COLOURS.foot), s[2], low(s[3], RAIL_COLOURS.foot), low(s[4], c), low(s[5], c), ...s.slice(6)];
      };
      const overBore = (): boolean => {
        const P = slab.positions, [p, q] = [slabIdx[i], slabIdx[i + 1]], m = Math.max(2, Math.ceil(len));
        for (let j = 0; j <= m; j++) for (const c of [0, 0.5, 1]) {
          const f = j / m, xy = [0, 1].map(e => { const at = (w: number[]) => P[w[0] * 3 + e] * (1 - c) + P[w[2] * 3 + e] * c; return at(p) * (1 - f) + at(q) * f; });
          if (input.inBore!(xy[0], xy[1])) return true;
        }
        return false;
      };
      const crosses = onStreetSide.has(i) !== onStreetSide.has(i + 1) || (!!input.inBore && !!slabIdx[i].length && !!slabIdx[i + 1].length && overBore()), sa = crosses ? level(i, slabIdx[i]) : slabIdx[i], sb = crosses ? level(i + 1, slabIdx[i + 1]) : slabIdx[i + 1];
      if (sa.length && sb.length && !onDeck[i]) {
        quad(slab, sa[0], sa[1], sb[1], sb[0]); // left side (faces +normal)
        quad(slab, sa[3], sa[2], sb[2], sb[3]); // right side
        quad(slab, sa[4], sb[4], sb[5], sa[5]); // soffit: wound to face down (until 2026-12-19 it faced up, and from below the sky showed through every slab)
        quad(slab, sa[7], sb[7], sb[6], sa[6]); // top
      }
    }
  }
  // The decks closed between the tracks' slabs, out to the surveyed outline (railDecks.ts).
  if (deckRuns.length && !input.legacy) { const f = railDeckFill(deckRuns, input.inCell, !!input.far); appendMesh(structure, f.mesh); if (f.areaM2) { stats.deckFillM2 = Math.round(f.areaM2); stats.deckEdgeM = Math.round(f.edgeM); } }
  return { ballast, track, slab, structure, stats };
}

/**
 * A level-crossing test for a piece of track a→b (its floor za, zb when known): false, or the crossing. With a street
 * height (`streetZ`) it is the street's level there (the highest street the piece meets), else true.
 */
export type AtGradeTest = (a: Vec2, b: Vec2, za?: number, zb?: number) => boolean | number;
/** Within ABUTMENT_M of a deck's end, a street more than this under the bed's level is not crossed at grade (metres). */
export const DECK_END_FLAT_M = 0.2;

/**
 * A street this far (metres) or more under the bed's floor passes under the track (a bridge or a viaduct over it), not
 * across it at grade (lane R2-A 2026-11-13, player note bc28e25e "rails don't connect to bridges"): at the Cornelis
 * Lelylaan tram viaduct over the Ringweg-West the last 6 m piece of each ground approach came within the motorway's
 * strip, was taken for a level crossing and pulled onto the motorway's relief 4.6 m under its level, a 1.5 m step
 * at the deck's end. A level crossing's street lies at the bed's floor give or take the profile's lift over a fill
 * (the Kranenbergpad siding 1.5 m, the Frans de Wollantstraat tram 1.9 m: both crossings, check-rail-street pins);
 * nothing passes under a deck with less than 2.5 m between floor and street.
 */
export const UNDER_STREET_M = 2.5;
const passesUnder = (floor: number, street: number) => floor - street >= UNDER_STREET_M;

/**
 * A segment-crossing grid for the level-crossing test: does a piece of track cross any of these street segments? With
 * `streetZ` and the piece's floor levels, a street UNDER_STREET_M or more under the floor is not crossed at grade.
 */
export function crossingTest(segments: readonly [Vec2, Vec2][], cellM = 32, streetZ?: HeightFn): AtGradeTest {
  const grid = new Map<string, [Vec2, Vec2][]>();
  const cells = (a: Vec2, b: Vec2, f: (k: string) => void) => {
    const gx0 = Math.floor(Math.min(a[0], b[0]) / cellM), gx1 = Math.floor(Math.max(a[0], b[0]) / cellM);
    const gy0 = Math.floor(Math.min(a[1], b[1]) / cellM), gy1 = Math.floor(Math.max(a[1], b[1]) / cellM);
    if ((gx1 - gx0 + 1) * (gy1 - gy0 + 1) > 400) return;
    for (let gx = gx0; gx <= gx1; gx++) for (let gy = gy0; gy <= gy1; gy++) f(`${gx}:${gy}`);
  };
  for (const s of segments) cells(s[0], s[1], k => { (grid.get(k) ?? grid.set(k, []).get(k)!).push(s); });
  const cross = (o: Vec2, a: Vec2, b: Vec2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  return (a, b, za, zb) => {
    let hit: boolean | number = false;
    cells(a, b, k => {
      for (const [c, d] of grid.get(k) ?? []) {
        const d1 = cross(c, d, a), d2 = cross(c, d, b), d3 = cross(a, b, c), d4 = cross(a, b, d);
        if (!(((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0)))) continue;
        if (!streetZ) { hit = true; return; }
        const t = d1 / (d1 - d2), sz = streetZ(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t);
        if (za !== undefined && zb !== undefined && passesUnder(za + (zb - za) * t, sz)) continue;
        hit = hit === false ? sz : Math.max(hit as number, sz);
      }
    });
    return hit;
  };
}

/** A street's drawn strip: its centreline segment and half width (metres). */
export type StreetStrip = [Vec2, Vec2, number];

/** Distance (m) between two segments (0 where they cross). */
export function segmentDistance(a: Vec2, b: Vec2, c: Vec2, d: Vec2): number {
  const cross = (o: Vec2, p: Vec2, q: Vec2) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
  if (((cross(c, d, a) > 0) !== (cross(c, d, b) > 0)) && ((cross(a, b, c) > 0) !== (cross(a, b, d) > 0))) return 0;
  const pt = (p: Vec2, s: Vec2, e: Vec2) => {
    const dx = e[0] - s[0], dy = e[1] - s[1], l2 = dx * dx + dy * dy || 1e-12, t = Math.max(0, Math.min(1, ((p[0] - s[0]) * dx + (p[1] - s[1]) * dy) / l2));
    return Math.hypot(s[0] + dx * t - p[0], s[1] + dy * t - p[1]);
  };
  return Math.min(pt(a, c, d), pt(b, c, d), pt(c, a, b), pt(d, a, b));
}

/**
 * Rails on the street surface (lane rails-class 2026-11-10, feedback "road and rail looks very broken", Arlandabrug
 * and Kimpoweg): the level-crossing test above flattens only the pieces whose own segment crosses a street's
 * centreline. A 6 m piece ending 2 m short of a 7 m carriageway (or a tram laid along the street) kept the bed's
 * 0.32 m topLift over the road, so the ballast stood as a mound across the asphalt: 717 such runs city-wide,
 * 278 of them 0.2-0.4 m high over a 2-16 m crossing. A piece is "on the street" where its segment comes within the
 * strip's half width plus `reachM` (the bed's top half width by default) of a street's centreline: the bed lies flat
 * on the surface there, as at a level crossing.
 */
export function onStreetTest(strips: readonly StreetStrip[], reachM: number = RAIL_SECTION.topHalf, cellM = 32, streetZ?: HeightFn): AtGradeTest {
  const grid = new Map<string, StreetStrip[]>();
  const cells = (a: Vec2, b: Vec2, pad: number, f: (k: string) => void) => {
    const gx0 = Math.floor((Math.min(a[0], b[0]) - pad) / cellM), gx1 = Math.floor((Math.max(a[0], b[0]) + pad) / cellM);
    const gy0 = Math.floor((Math.min(a[1], b[1]) - pad) / cellM), gy1 = Math.floor((Math.max(a[1], b[1]) + pad) / cellM);
    if ((gx1 - gx0 + 1) * (gy1 - gy0 + 1) > 400) return;
    for (let gx = gx0; gx <= gx1; gx++) for (let gy = gy0; gy <= gy1; gy++) f(`${gx}:${gy}`);
  };
  for (const s of strips) cells(s[0], s[1], s[2] + reachM, k => { (grid.get(k) ?? grid.set(k, []).get(k)!).push(s); });
  return (a, b, za, zb) => {
    let hit: boolean | number = false;
    cells(a, b, 0, k => {
      if (hit === true) return;
      for (const [c, d, half] of grid.get(k) ?? []) {
        if (segmentDistance(a, b, c, d) > half + reachM) continue;
        if (!streetZ) { hit = true; return; }
        // The street's centre nearest the piece's middle, against the piece's lower floor.
        const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = d[0] - c[0], dy = d[1] - c[1], l2 = dx * dx + dy * dy || 1e-12, t = Math.max(0, Math.min(1, ((mx - c[0]) * dx + (my - c[1]) * dy) / l2));
        const sz = streetZ(c[0] + dx * t, c[1] + dy * t);
        if (za !== undefined && zb !== undefined && passesUnder(Math.min(za, zb), sz)) continue;
        hit = hit === false ? sz : Math.max(hit as number, sz);
      }
    });
    return hit;
  };
}

/** Highway classes whose surface a track crosses at grade (a level crossing): carriageways and the paths beside them. */
export const AT_GRADE_HIGHWAYS: ReadonlySet<string> = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'service', 'road', 'busway', 'pedestrian', 'cycleway', 'footway', 'path', 'motorway_link', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link']);

/** NS platform height over the top of rail, metres (ProRail standard 0.76 m). */
export const PLATFORM_HEIGHT_M = 0.76;
/** A platform outline point takes the level of the heavy-rail track within this distance, metres (centre to edge 1.65-1.75 m, plus a wide platform's far side seen from its own track). */
export const PLATFORM_TRACK_M = 12;
/** Outline points every this many metres at most, so the top follows the track's level. */
export const PLATFORM_STEP_M = 10;
/** Concrete platform top, its edge band and the wall under it (sRGB). */
export const PLATFORM_COLOURS = { top: [0.64, 0.63, 0.6] as [number, number, number], wall: [0.5, 0.49, 0.47] as [number, number, number] };

export interface PlatformBuildStats { platforms: number; skipped: number; /** Platforms with a stretch over open ground (PLATFORM_OPEN_M). */ open?: number }
/** Least headroom under a platform beside a track on a bridge for it to be a slab there, metres (the rider's clearance, check:under-rail). */
export const PLATFORM_OPEN_M = 2.5;

/**
 * Railway platforms beside heavy-rail track as blocks (vertex-coloured, the deckBody layer): the top `PLATFORM_HEIGHT_M`
 * over the rails of the nearest track (its level from railProfile.ts), walls down into the land. A platform with no
 * heavy-rail track beside it (a metro or tram stop: their heights differ and are not surveyed here) is left out.
 * A platform belongs to the cell holding its outline's mean point.
 * Beside a track on a bridge (`onDeck`) with PLATFORM_OPEN_M of headroom it is a slab as deep as the track's deck, with an underside:
 * its walls ran down to the street, 8 to 13 m, and stood across every path under a station (check:under-rail, 2026-12-19).
 */
export function platformMeshes(
  platforms: readonly RailPlatform[],
  ways: readonly RailWay[],
  levels: ReadonlyMap<RailWay, WayLevel>,
  height: HeightFn,
  inCell: (x: number, y: number) => boolean,
  onDeck: (way: RailWay, s: number) => boolean = w => !!w.bridge,
  opts: {
    /** Skip platform faces inside a plaza lid over the railway (railProfile.ts underRailLid). */
    skip?: (x: number, y: number) => boolean;
    /** Open under-platform spaces (streets, footpaths, water): never drop a solid curtain wall to the ground across them. */
    openUnder?: (x: number, y: number) => boolean;
  } = {},
): { mesh: MeshArrays; stats: PlatformBuildStats } {
  const mesh = emptyMesh(true), stats: PlatformBuildStats = { platforms: 0, skipped: 0 };
  const isHeavyRail = (w: RailWay) => w.kind === 'rail' || w.kind === 'narrow_gauge';
  const heavy = ways.filter(w => isHeavyRail(w) && levels.has(w));
  const nonHeavy = ways.filter(w => !isHeavyRail(w) && levels.has(w));
  const rise = RAIL_SECTION.topLift + RAIL_SECTION.railHeight + PLATFORM_HEIGHT_M;
  // The nearest heavy-rail track's rail level at p, or null.
  const trackTop = (p: Vec2): { z: number; d: number; deck: boolean } | null => {
    let best: { z: number; d: number; deck: boolean } | null = null;
    for (const w of heavy) {
      let acc = 0;
      for (let i = 0; i + 1 < w.points.length; i++) {
        const a = w.points[i], b = w.points[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
        if (l > 0 && Math.min(a[0], b[0]) - PLATFORM_TRACK_M <= p[0] && p[0] <= Math.max(a[0], b[0]) + PLATFORM_TRACK_M && Math.min(a[1], b[1]) - PLATFORM_TRACK_M <= p[1] && p[1] <= Math.max(a[1], b[1]) + PLATFORM_TRACK_M) {
          const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (l * l))), d = Math.hypot(a[0] + dx * t - p[0], a[1] + dy * t - p[1]);
          if (d <= PLATFORM_TRACK_M && (!best || d < best.d)) best = { z: levelAt(levels.get(w)!, acc + t * l) + rise, d, deck: onDeck(w, acc + t * l) };
        }
        acc += l;
      }
    }
    return best;
  };
  const nearestOtherDist = (p: Vec2): number => {
    let best = Infinity;
    for (const w of nonHeavy) {
      for (let i = 0; i + 1 < w.points.length; i++) {
        const a = w.points[i], b = w.points[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
        if (l2 > 0 && Math.min(a[0], b[0]) - PLATFORM_TRACK_M <= p[0] && p[0] <= Math.max(a[0], b[0]) + PLATFORM_TRACK_M && Math.min(a[1], b[1]) - PLATFORM_TRACK_M <= p[1] && p[1] <= Math.max(a[1], b[1]) + PLATFORM_TRACK_M) {
          const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)), d = Math.hypot(a[0] + dx * t - p[0], a[1] + dy * t - p[1]);
          if (d <= PLATFORM_TRACK_M && d < best) best = d;
        }
      }
    }
    return best;
  };
  // A bridge of any track beside p: a platform of the heavy rail may stand next to the metro's viaduct.
  const bridges = ways.filter(w => w.bridge);
  const byBridge = (p: Vec2) => bridges.some(w => w.points.some((a, i) => {
    const b = w.points[i + 1];
    if (!b) return false;
    const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1e-9)));
    return Math.hypot(a[0] + dx * t - p[0], a[1] + dy * t - p[1]) <= PLATFORM_TRACK_M;
  }));
  for (const p of platforms) {
    const r = p.ring;
    const cx = r.reduce((s, q) => s + q[0], 0) / r.length, cy = r.reduce((s, q) => s + q[1], 0) / r.length;
    if (!inCell(cx, cy)) continue;
    // Counter-clockwise, densified.
    const area = r.reduce((s, q, i) => { const n = r[(i + 1) % r.length]; return s + q[0] * n[1] - n[0] * q[1]; }, 0);
    const ring0 = area < 0 ? [...r].reverse() : r, ring: Vec2[] = [];
    for (let i = 0; i < ring0.length; i++) {
      const a = ring0[i], b = ring0[(i + 1) % ring0.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / PLATFORM_STEP_M));
      for (let k = 0; k < n; k++) ring.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
    }
    const tops = ring.map(trackTop);
    // A metro or tram platform that merely crosses over a heavy-rail track at one point (Sloterdijk metro viaduct over
    // the low Haarlem/Zaandam line) must not be drawn at the lower heavy-rail track's height.
    let heavyNear = 0, otherNear = 0;
    for (let i = 0; i < ring.length; i++) {
      const td = tops[i]?.d ?? Infinity, od = nearestOtherDist(ring[i]);
      if (td <= PLATFORM_TRACK_M && td <= od) heavyNear++;
      else if (od <= PLATFORM_TRACK_M) otherNear++;
    }
    if (!tops.some(Boolean) || heavyNear * 2 < otherNear) { stats.skipped++; continue; }
    // A point with no track near takes its nearest neighbour's along the outline.
    const z = tops.map((t, i) => {
      if (t) return t.z;
      for (let k = 1; k < ring.length; k++) { const a = tops[(i + k) % ring.length], b = tops[(i - k + ring.length) % ring.length]; if (a || b) return (a ?? b)!.z; }
      return 0;
    });
    stats.platforms++;
    const top = ring.map((q, i) => vertex(mesh, q[0], q[1], z[i], PLATFORM_COLOURS.top));
    const tris = earcut(ring.flat());
    for (let t = 0; t < tris.length; t += 3) {
      const [a, b, c] = [tris[t], tris[t + 1], tris[t + 2]], [pa, pb, pc] = [ring[a], ring[b], ring[c]];
      if (opts.skip?.((pa[0] + pb[0] + pc[0]) / 3, (pa[1] + pb[1] + pc[1]) / 3)) continue;
      const ccw = (pb[0] - pa[0]) * (pc[1] - pa[1]) - (pb[1] - pa[1]) * (pc[0] - pa[0]) > 0;
      mesh.indices.push(top[a], ccw ? top[b] : top[c], ccw ? top[c] : top[b]);
    }
    // The slab's underside, where any of the platform is open below: in the ground elsewhere.
    const depth = rise + RAIL_SECTION.slabDepth;
    const soffitAt = (q: Vec2, zq: number) => (opts.openUnder?.(q[0], q[1]) ? tightSoffit(zq - rise, height(q[0], q[1])) : zq - depth);
    const open = (q: Vec2, zq: number) => (!!opts.openUnder?.(q[0], q[1]) && zq - rise - MIN_SLAB_DEPTH_M - height(q[0], q[1]) >= PLATFORM_OPEN_M) || ((!!trackTop(q)?.deck || byBridge(q)) && (zq - depth - height(q[0], q[1]) >= PLATFORM_OPEN_M || !!opts.openUnder?.(q[0], q[1])));
    const opens = ring.map((q, i) => open(q, z[i])), raised = opens.some(Boolean);
    if (raised) {
      stats.open = (stats.open ?? 0) + 1;
      // Use the highest soffit needed along openUnder edges so the flat underside never dips into a tight station concourse.
      let soffitLift = 0;
      for (let i = 0; i < ring.length; i++) if (opens[i]) soffitLift = Math.max(soffitLift, soffitAt(ring[i], z[i]) - (z[i] - depth));
      const under = ring.map((q, i) => vertex(mesh, q[0], q[1], z[i] - depth + soffitLift, PLATFORM_COLOURS.wall));
      for (let t = 0; t < tris.length; t += 3) {
        const [a, b, c] = [tris[t], tris[t + 1], tris[t + 2]], [pa, pb, pc] = [ring[a], ring[b], ring[c]];
        if (opts.skip?.((pa[0] + pb[0] + pc[0]) / 3, (pa[1] + pb[1] + pc[1]) / 3)) continue;
        const ccw = (pb[0] - pa[0]) * (pc[1] - pa[1]) - (pb[1] - pa[1]) * (pc[0] - pa[0]) > 0;
        mesh.indices.push(under[a], ccw ? under[c] : under[b], ccw ? under[b] : under[c]);
      }
    }
    // Walls, outward (the ring runs counter-clockwise: outside on the right). On a raised platform in 1 m pieces, each to the slab's
    // underside or down to the land.
    const wall: { a: Vec2; b: Vec2; za: number; zb: number; slab: boolean }[] = [];
    for (let i = 0; i < ring.length; i++) {
      const j = (i + 1) % ring.length, [a, b] = [ring[i], ring[j]], n = raised ? Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]))) : 1;
      for (let k = 0; k < n; k++) {
        const mix = (f: number): Vec2 => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], f0 = k / n, f1 = (k + 1) / n, za = z[i] + (z[j] - z[i]) * f0, zb = z[i] + (z[j] - z[i]) * f1;
        const mid = mix((f0 + f1) / 2);
        if (opts.skip?.(mid[0], mid[1])) continue;
        const slab = raised && open(mid, (za + zb) / 2), last = wall[wall.length - 1];
        if (k && last && last.slab === slab && last.b[0] === mix(f0)[0] && last.b[1] === mix(f0)[1]) { last.b = mix(f1); last.zb = zb; } else wall.push({ a: mix(f0), b: mix(f1), za, zb, slab });
      }
    }
    for (const { a, b, za, zb, slab } of wall) {
      const land = Math.min(height(a[0], a[1]), height(b[0], b[1]), height((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) - 0.3, ba = slab ? soffitAt(a, za) : land, bb0 = slab ? soffitAt(b, zb) : land;
      if (!slab && land >= Math.max(za, zb)) continue;
      const at = vertex(mesh, a[0], a[1], za, PLATFORM_COLOURS.wall), ab = vertex(mesh, a[0], a[1], ba, PLATFORM_COLOURS.wall);
      const bt = vertex(mesh, b[0], b[1], zb, PLATFORM_COLOURS.wall), bb = vertex(mesh, b[0], b[1], bb0, PLATFORM_COLOURS.wall);
      mesh.indices.push(ab, bb, bt, ab, bt, at);
    }
  }
  return { mesh, stats };
}

/**
 * Thresholds for deciding whether an OSM `railway=tram` way is already drawn by a street's embedded tram rails
 * (feedback 3a303a05 @ 52.36188, 4.88205, Leidsebosje / Stadhouderskade / Hobbemastraat: "why do the rails just stop here?").
 * Only streets that actually carry `embedded_rails=tram` draw rails; matching plain carriageways or crossing streets
 * perpendicular to the track dropped short junction tram ways and left rails abruptly stopping at intersections.
 */
export const TRAM_EMBEDDED_MATCH = {
  maxDistM: 5,
  minParallelCos: Math.cos((35 * Math.PI) / 180),
  maxCoveredShare: 1 / 3,
  sampleStepM: 5,
} as const;

/** True when an OSM street way actually draws embedded tram rails. */
export function hasEmbeddedTramTag(tags: Readonly<Record<string, string | undefined>>): boolean {
  return (tags.embedded_rails ?? '').split(';').includes('tram');
}

function pointToSegDist(p: Vec2, a: Vec2, b: Vec2): number {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
  return Math.hypot(a[0] + dx * t - p[0], a[1] + dy * t - p[1]);
}

/**
 * True when a `railway=tram` polyline is already represented by a parallel embedded-tram street (so rail-v1 should
 * skip it to avoid doubling rails). A tram crossing a plain carriageway (no `embedded_rails=tram`) or crossing an
 * embedded-tram street at a junction angle (> 35°) returns false and stays continuous in rail-v1.
 */
export function isTramCoveredByEmbeddedStreet(
  points: readonly Vec2[],
  lookupEmbeddedSegments: (p: Vec2) => readonly (readonly [Vec2, Vec2])[],
  opts: Partial<typeof TRAM_EMBEDDED_MATCH> = {},
): boolean {
  const maxDistM = opts.maxDistM ?? TRAM_EMBEDDED_MATCH.maxDistM;
  const minParallelCos = opts.minParallelCos ?? TRAM_EMBEDDED_MATCH.minParallelCos;
  const maxCoveredShare = opts.maxCoveredShare ?? TRAM_EMBEDDED_MATCH.maxCoveredShare;
  const sampleStepM = opts.sampleStepM ?? TRAM_EMBEDDED_MATCH.sampleStepM;
  let total = 0;
  let covered = 0;
  for (let i = 0; i + 1 < points.length; i++) {
    const a = points[i], b = points[i + 1];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    if (len < 1e-6) continue;
    const tx = dx / len, ty = dy / len;
    const n = Math.max(1, Math.ceil(len / sampleStepM));
    for (let k = 0; k < n; k++) {
      const f = (k + 0.5) / n;
      const p: Vec2 = [a[0] + dx * f, a[1] + dy * f];
      total++;
      let hit = false;
      for (const [sa, sb] of lookupEmbeddedSegments(p)) {
        if (pointToSegDist(p, sa, sb) >= maxDistM) continue;
        const sx = sb[0] - sa[0], sy = sb[1] - sa[1], sl = Math.hypot(sx, sy);
        if (sl < 1e-6) continue;
        if (Math.abs((tx * sx + ty * sy) / sl) >= minParallelCos) { hit = true; break; }
      }
      if (hit) covered++;
    }
  }
  return total > 0 && covered > total * maxCoveredShare;
}
