// Tunnels in the own ground: the open cuts that lead into them and the slots that ride through them (pure, no DOM).
//
// The ground drew no tunnel way (osmGround crossSection), and the relief carried the rest as AHN measured it:
//
//   ramps   A motor tunnel's approach is a cut with vertical retaining walls. The 2 m DTM smears each wall into a
//           2-4 m slope, and the 5 m land grid drew it as green verges running down to an ordinary road: at
//           Foeliestraat the IJ-tunnel's ramp toward NEMO read as a street the rider could take (user report
//           2026-10-30; bikes are banned there, bikeAccess.ts). Cycle and road underpasses have the same sunken
//           approaches (Molukkenstraat, Mauritskade).
//   slots   A short underpass through a rail embankment or a dike: the DTM measures the embankment over it, so a
//           rider on the routed way climbed 3-4 m over the embankment and down again (Wibautstraat cycle tunnel
//           +3.6 m, Overschiestraat +3.9 m, Molukkenstraat +5.5 m).
//
// One mechanism serves both, a *cut*: a strip along a way where the riding surface is a floor below the land, with a
// wall wherever the land stands above it. Ramps are measured from the DTM (no list of sites): from every tunnel
// portal the connected ways are scanned across, and a wall stands where the relief rises steeply at least
// MIN_RISE_M above the road within a few metres of its edge. Slots are rideable tunnel runs at most SLOT_MAX_M long
// whose relief rises SLOT_MIN_EXCESS_M over the line between their two portal levels; their floor is that line.
//
// The cut acts on the shared surface (surface.ts addCut): the riding height is the floor; the relief inside the
// strip is the wall-top level (the land grid stays flat across the wall line, and the cell's mask discards it inside
// the strip, as the water mask does at a quay), and in DIP_M behind each wall it is lifted to the wall top (the
// DTM's smear). The cell draws the walls (concrete face, coping, a parapet), a floor under the bands, and where a
// motor-only tunnel's roof begins a portal: a dark mouth under a concrete headwall.

import { crossSection, type OsmWay } from './osmGround.js';
import earcut from 'earcut';
import polygonClipping, { type MultiPolygon, type Polygon } from 'polygon-clipping';
import { emptyMesh, vertex, type MeshArrays } from './drape.js';
import type { Vec2 } from './surface.js';
import { isBicycleRestricted, isBikeRoutingHighway, isMotorOnlyHighway } from '../routing/bikeAccess.js';

type HeightFn = (x: number, y: number) => number;
type RGB = [number, number, number];

/** Station spacing along a scanned way, metres. */
export const STATION_M = 2;
/** Lateral scan reach from the centreline, metres, and its step. */
export const SCAN_M = 24;
const SCAN_STEP_M = 0.5;
/** A wall needs the relief to rise at least this far above the road (metres) beside it. */
export const MIN_RISE_M = 0.45;
/** A run of cut stations is kept only if somewhere along it the walls stand at least this high (metres). */
export const MIN_RUN_DEPTH_M = 1.2;
/** And only if it is at least this long, metres. */
export const MIN_RUN_M = 10;
/** The rise must begin within this distance of the road's edge (metres): a dike or a mound farther off is no wall. */
export const WALL_REACH_M = 6;
/**
 * …and for a motor road, within this (metres): motorway and trunk cuts carry shoulders and verges inside the walls
 * (Piet Hein east, the A10 at Watergraafsmeer: the wall foot 12-15 m from the carriageway's centreline).
 */
export const WALL_REACH_MOTOR_M = 10;
/** A rise lower than this (metres) that the relief falls back from is a kerb island or barrier, not a wall. */
export const BUMP_MAX_M = 1;
/** A covered span: a motor ramp ending where the relief steps up at least the portal height, a motor tunnel's portal this far beyond it at most (metres; the IJsei bus station over the Michiel de Ruijtertunnel). */
export const COVER_REACH_M = 40;
/** A wall's DTM rise (foot to top) spans at most this plus `WALL_SPAN_PER_M` per metre of height; wider is a sloped bank (talud). */
export const WALL_SPAN_M = 4;
export const WALL_SPAN_PER_M = 1.5;
/** Behind a wall, the relief is lifted to its top over this width (the DTM's smear of the wall), metres. */
export const DIP_M = 4;
/** Past a portal the relief over the tunnel is lifted to the headwall's top over this length, metres. */
export const LID_M = 6;
/** Ramps are scanned this far from their portal at most, metres (the IJ-tunnel's south ramp: ~330 m). */
export const RAMP_REACH_M = 500;
/** A road open to the rider is scanned this far from a portal at most, metres. */
export const RIDE_RAMP_REACH_M = 120;
/** …and only where bounded on both sides for at least this share of the run. */
export const BOTH_SIDES_MIN = 0.5;
/**
 * The wall line is smoothed by a running median over REACH_MEDIAN_R stations either side and a mean over
 * REACH_MEAN_R (~30 m in all): a retaining wall is straight or gently curved, while the DTM's half-height line
 * wanders with steps, stairs and planters beside it (the IJ ramp's east wall drew a sinuous coping line).
 */
export const REACH_MEDIAN_R = 8;
export const REACH_MEAN_R = 6;
/** A tunnel way is scanned this far from its own portals at most (its DTM-open, louvred stretch), metres. */
export const TUNNEL_SCAN_M = 200;
/** A rideable tunnel run this long at most may be opened as a slot, metres (probe-slot-lengths.ts: no rideable run over it climbs). */
export const SLOT_MAX_M = 150;
/** A slot opens where the relief over the run rises at least this far above the line between its portal levels, metres. */
export const SLOT_MIN_EXCESS_M = 1;
/** A slot runs on this far past each portal (the DTM's smear of the embankment face lies over the road there), metres. */
export const SLOT_EXT_M = 6, FOOT_EXT_MAX_M = 16, FOOT_EXT_MIN_M = 1;
/** A slot's walls stand this far outside the way's drawn half-width (metres), at least SLOT_MIN_HALF_M from the centre. */
export const SLOT_MARGIN_M = 0.5;
export const SLOT_MIN_HALF_M = 1.6;
/** A run on a tunnel way continues a ramp only if its floor at the portal is within this of the open road's (metres). */
export const TUNNEL_FLOOR_TOL_M = 1;
/** Parapet on the wall top, metres high and thick. */
export const PARAPET_M = 1.0;
export const PARAPET_T = 0.45;
/**
 * The shade band on the floor along a wall (the wall's own shadow and the occlusion of its corner): this share of the
 * wall's depth wide, within [SHADE_MIN_M, SHADE_MAX_M], darkest at the foot. It lies over the carriageway's bands (at
 * SHADE_LIFT_M over the floor, above their 0.03 m), which otherwise cover the foot to the wall (round 3's gutter did not
 * show on the phone frame for that reason).
 */
export const SHADE_PER_M = 0.35;
export const SHADE_MIN_M = 0.6;
export const SHADE_MAX_M = 2.5;
export const SHADE_LIFT_M = 0.06;
/** Clear height of a portal's mouth (motor tunnel), metres. */
export const PORTAL_CLEAR_M = 4.6;
/** A slot's portal lintel: the embankment must stand this far over the floor at the tunnel's end, metres; its clear height. */
export const SLOT_PORTAL_MIN_M = 3;
export const SLOT_CLEAR_M = 2.8;
/** Floor under the bands: lift over the floor (the carriageway's 0.03 stays on top). */
export const FLOOR_LIFT_M = 0.012;

/** A run is carried on past its ends while a side still shows a rise of at least this (metres): the ramp's shallow taper. */
export const TAPER_RISE_M = 0.15;
/** …for this far at most, metres: the last 0.45 m of a ramp at 2-4 % is 11-23 m; farther, a 0.15 m rise is a kerb. */
export const TAPER_MAX_M = 30;
/** Two cuts side by side (the carriageways of one ramp) merge across a gap this wide at most (metres)… */
export const MERGE_GAP_M = 12;
/** …when their floors agree within this (metres)… */
export const MERGE_FLOOR_M = 1.2;
/** …and the relief between them stands at most this over the higher floor (a median island or barrier, not a berm). */
export const MERGE_BERM_M = 1.6;
/** A wider gap (up to this, metres) merges only when its relief lies flat on the floors (within MERGE_FLAT_M): a
 *  sunken verge where the carriageways part toward the portal (the IJ-tunnel south ramp's 12-14 m wedge, round 4). */
export const MERGE_WIDE_GAP_M = 20;
export const MERGE_FLAT_M = 0.5;
/** Coping lip on the trench face, metres, and its overhang. */
export const COPING_LIP_M = 0.18;
export const COPING_OVER_M = 0.08;

/**
 * Colours (sRGB): weathered in-situ concrete, stained dark at the foot (run-off, tyre spray) and paler toward the
 * top, under a dark grey coping. The panoramas (data.amsterdam.nl, IJ-tunnel south ramp) show a paler face in
 * sunlight, but at the chase camera's distance on a phone the cut reads only by contrast with the pale pavement around
 * it, so the face and coping are kept darker than the photo. The land-side face of the parapet is the paler concrete;
 * the mouth is dark.
 */
export const TUNNEL_COLOURS = {
  wallFoot: [0.2, 0.195, 0.185] as RGB, wallTop: [0.38, 0.375, 0.36] as RGB, coping: [0.42, 0.415, 0.4] as RGB, parapet: [0.64, 0.63, 0.6] as RGB,
  /** The parapet's top: dark weathered grey. From the chase camera the wall nearest it shows only its top, so the
   *  coping and cap draw the trench's edge as a dark line against the pale pavement (round 4: a pale coping and a
   *  pale face vanished into the quay on the phone frame). */
  cap: [0.34, 0.335, 0.32] as RGB,
  /** The shade band: darkest at the wall's foot, its outer edge still darker than the carriageway. */
  shadeFoot: [0.07, 0.07, 0.08] as RGB, shadeEdge: [0.2, 0.2, 0.21] as RGB,
  mouth: [0.04, 0.045, 0.05] as RGB, headwall: [0.52, 0.515, 0.495] as RGB,
  /** A covered passage's roof from below (Cut.cover): pale concrete in the shade (panoramas 00199 / 00267, Jan van Galenstraat). */
  soffit: [0.36, 0.355, 0.34] as RGB,
};

/** Highways that are no way through a tunnel's portal for this purpose (indoor, vertical, or not built). */
const NOT_A_ROAD = new Set(['steps', 'corridor', 'elevator', 'platform', 'proposed', 'construction', 'bus_stop', 'raceway', 'abandoned', 'disused', 'razed']);

/** Open underpasses under rail embankments where OSM omits `tunnel=yes` on the road/busway (id -> min half-width, m). */
const UNDERPASS_CUT_WAYS = new Map<number, number>([[143073718, 9.5]]); // Oostertoegang busway/tram underpass

export const isTunnelTags = (t: Record<string, string>): boolean => !!t.tunnel && t.tunnel !== 'no' && t.tunnel !== 'building_passage' && t.tunnel !== 'culvert';
const isBridgeTags = (t: Record<string, string>): boolean => !!t.bridge && t.bridge !== 'no';
const roadLike = (t: Record<string, string>): boolean => !!t.highway && !NOT_A_ROAD.has(t.highway) && t.area !== 'yes';

/** Closed to bikes by law (motorways, trunk autowegen) or by a `bicycle=no` on a road. */
export function motorOnlyTags(t: Record<string, string>): boolean {
  return isMotorOnlyHighway(t.highway) || (t.bicycle === 'no' && !['cycleway', 'path', 'footway', 'pedestrian'].includes(t.highway));
}

/** The rider may take it (street mode's graph): slots are opened only for these. */
export function rideableTags(t: Record<string, string>): boolean {
  return isBikeRoutingHighway(t) && !motorOnlyTags(t) && !isBicycleRestricted(t);
}

/** Half-width the ground would draw for this way (tunnel tags dropped: a tunnel way draws no bands of its own). */
export function drawnHalfWidth(t: Record<string, string>): number {
  const { tunnel: _t, layer: _l, level: _v, ...open } = t;
  return crossSection(open)?.halfWidth ?? 2;
}

export interface CutPortal {
  /** Station index of the portal (0 or the last). */
  at: number;
  /** Unit direction into the tunnel. */
  dir: Vec2;
  /** Ground level over the tunnel just past the portal (the headwall's top), scene z. */
  top: number;
  /** A slot's portal: the passage runs on open-topped through the embankment, so a headwall spans it with no dark mouth. */
  open?: boolean;
  /**
   * How far past the mouth the ground over the tunnel lies at `top`, metres (absent: LID_M). A covered span (#269: the
   * Prins Hendrikkade junction over the IJ-tunnel, 47 m between facing mouths) is measured by the DTM, which drops
   * bridges and decks, as a trench that climbs back to the street over 10-18 m: the lid runs on to where it does.
   */
  lid?: number;
}

/** Planner options. `portalEnds` (#269, default off here; the stores turn it on, `?portalEnds=0` off): a mouth's top is the street's plateau within COVER_LID_MAX_M and its lid runs on to it. */
export interface PlanOptions { /** The ground with the streets under decks let down (underRail.ts): a slot's floor starts from a street let down at its mouth. */ floored?: HeightFn; /** The roads on bridges around, asked for only by a passage with a foot side (slotCut). */ over?: () => readonly BridgeRoad[]; /** Yield inside a way's scan too (scanWaySteps; lane load-stretch, the page with `?loadSlice` ground). */ fine?: boolean; portalEnds?: boolean; /** #270 (default off here; the stores turn it on, `?rampGaps=0` off): scanWay bridges a long same-side wall gap where the bank carries on (bridgeBankGaps). */ rampGaps?: boolean; /** Lane G1 (#376; default off here, the stores turn it on, `?portalSanity=0` off): portal sanity (PORTAL_SANITY): a dark mouth only with a tunnel way ahead and both sides bounded, motor ramps bounded on both sides, parallel tunnel ways one slot, the slot floor the median of its samples. */ portalSanity?: boolean; /** Railway track polylines in the neighbourhood: non-tunnel roads crossing under a rail embankment get a slot cut. */ rails?: readonly (readonly Vec2[])[] }

/**
 * Portal sanity (lane G1 of the Ground v2 plan, issue #376). G0's audit found closed mouths with no tunnel way within
 * 25 m ahead (cells 2_3, -3_4, -4_-4: a motor ramp's end under a crossing street, the Jachthavenweg ramp), an A10 strip
 * beside the rail embankment read as a cut, and Overschiestraat's three tunnel ways (road, cycleway, footway, 6 m
 * apart) each drew a slot with walls, lintels and a floor. A closed mouth needs a tunnel-tagged way within
 * MOUTH_TUNNEL_M ahead and a wall, merged gap or median on both sides within MOUTH_WALL_STATIONS of it; parallel tunnel
 * runs within SLOT_PARALLEL_M are one slot; a slot's portal level is the median of its four samples, not the lowest (a
 * ditch beside the portal pulled the floor down).
 */
export const PORTAL_SANITY = { mouthTunnelM: 25, mouthWallStations: 2, slotParallelM: 10 } as const;

/** The farthest a mouth's lid runs on past it (a covered span's smear in the DTM), metres. */
export const COVER_LID_MAX_M = 20;
/** A mouth's top is raised to the plateau ahead by at most this, metres (a mound or a building's plinth is no street). */
const COVER_TOP_RAISE_MAX_M = 3;

/** One cut: a polyline with per-station floor, reach and walls either side (left = counter-clockwise of the direction). */
export interface Cut {
  id: string;
  /** The OSM way scanned (ramps), or the first of the run (slots). */
  way: number;
  kind: 'ramp' | 'slot';
  /** The way is closed to bikes (portal mouths and parapets read as a motor road). */
  motor: boolean;
  x: number[]; y: number[]; s: number[];
  /** Riding level, scene z. */
  floor: number[];
  /** The strip's reach from the centreline each side, metres. */
  left: number[]; right: number[];
  /** 1: a wall stands at that edge; 0: the strip runs on into a neighbouring cut way's strip there. */
  wallL: number[]; wallR: number[];
  /** Wall tops (the land level beside the cut), scene z. */
  rimL: number[]; rimR: number[];
  /**
   * Merged with a neighbouring cut across that side (mergeNeighbours): the gap to the neighbour's strip, metres (0: not
   * merged), and the neighbour's floor there. The gap (a median between carriageways) lies on the floors.
   */
  gapL?: number[]; gapR?: number[]; nfL?: number[]; nfR?: number[];
  /**
   * A raised median toward a neighbouring cut of the same trench that did not merge (its relief stands over
   * MERGE_BERM_M): the width from this strip's edge to the neighbour's, metres (0: none). Drawn as grass on the land
   * between the two walls (cutMedianQuads).
   */
  medL?: number[]; medR?: number[];
  portals: CutPortal[];
  /**
   * A covered passage (coverSlot: a crossing record's `game.covered`, the Jan van Galenstraat cycle tunnel at A10 West):
   * between stations `from` and `to` (its two portals) the embankment and the street on it stay over the slot at `top`
   * (scene z), and the slot runs on under a roof `clear` metres over its floor. The rider follows the floor there only
   * heading along the passage (surface.ts passageFloor); everything draped on the land lies on the top.
   */
  cover?: CutCover;
  /** The raised foot side of a cycle passage (footBeside): the side it lies on and how far off the line it starts, metres. */
  foot?: { side: 1 | -1; from: number; /** The run past each mouth, metres. */ ext: [number, number] };
  bbox: [number, number, number, number];
}

/** In front of a cut's mouth the road lies on the measured ground this far out, then runs over to the land grid's level (a 5 m quad reaches 7 m), metres. */
const MOUTH_REACH_M = 5, MOUTH_FADE_M = 2;
/** Triangles are cut on the mouth's line (clipMeshAtCuts), so points this near it count as before it, metres. */
const MOUTH_LINE_M = 0.3;
/** Ground this near the mouth's floor is the road running in; from the second on it is the land beside, which keeps its level, metres. */
const MOUTH_LEVEL_M: readonly [number, number] = [0.6, 1.2];
export interface CutMouths { height: (x: number, y: number, z: number) => number; touches: (x0: number, y0: number, x1: number, y1: number) => boolean; inside: (x: number, y: number) => boolean }
/**
 * The road in front of the cuts' mouths. In a cut's strip the land counts as standing on its wall tops, and the 5 m land grid smeared that over
 * the road that runs in: 754 m2 at 143 of the 362 mouths, up to 5 m too high (52.403358, 4.933092). `height`: the land's level
 * `z` there with the measured ground worked in; `touches`: does a box reach such a place? `inside`: in the first metre of the strip, where the land ends under the road.
 */
export function cutMouths(cuts: readonly Cut[], ground: (x: number, y: number) => number): CutMouths | null {
  const R = MOUTH_REACH_M + MOUTH_FADE_M;
  const ends = cuts.flatMap(c => [0, c.x.length - 1].map(e => {
    const j = e ? e - 1 : 1, dx = c.x[e] - c.x[j], dy = c.y[e] - c.y[j], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
    return { ax: c.x[e] - uy * c.left[e], ay: c.y[e] + ux * c.left[e], bx: c.x[e] + uy * c.right[e], by: c.y[e] - ux * c.right[e], ux, uy, z: c.floor[e] };
  }));
  if (!ends.length) return null;
  const off = (f: typeof ends[number], x: number, y: number) => {
    const gx = f.bx - f.ax, gy = f.by - f.ay, t = Math.max(0, Math.min(1, ((x - f.ax) * gx + (y - f.ay) * gy) / (gx * gx + gy * gy || 1)));
    return Math.hypot(x - f.ax - gx * t, y - f.ay - gy * t);
  };
  const out = (f: typeof ends[number], x: number, y: number) => (x - f.ax) * f.ux + (y - f.ay) * f.uy;
  return {
    height: (x, y, z) => {
      let w = 0, h = z;
      for (const f of ends) {
        if (x < Math.min(f.ax, f.bx) - R || x > Math.max(f.ax, f.bx) + R || y < Math.min(f.ay, f.by) - R || y > Math.max(f.ay, f.by) + R) continue;
        const o = out(f, x, y), d = off(f, x, y);
        if (o < -MOUTH_LINE_M || d >= R) continue;
        // On the line itself the ground already reads as the wall tops: the road just before it.
        const m = Math.max(0, MOUTH_LINE_M - o), g = ground(x + f.ux * m, y + f.uy * m);
        const v = Math.min(1, (R - d) / MOUTH_FADE_M) * Math.max(0, Math.min(1, (MOUTH_LEVEL_M[1] - Math.abs(g - f.z)) / (MOUTH_LEVEL_M[1] - MOUTH_LEVEL_M[0])));
        if (v > w) { w = v; h = z + (g - z) * v; }
      }
      return h;
    },
    touches: (x0, y0, x1, y1) => ends.some(f => x1 > Math.min(f.ax, f.bx) - R && x0 < Math.max(f.ax, f.bx) + R && y1 > Math.min(f.ay, f.by) - R && y0 < Math.max(f.ay, f.by) + R),
    inside: (x, y) => ends.some(f => { const o = out(f, x, y); return o < 0 && o > -1 && off(f, x, y) < 1; }),
  };
}
/** The foot side's pavement over the passage's floor, its kerb's width, metres. */
export const FOOT_SIDE_M = 0.13, FOOT_KERB_M = 0.2;
/** Under a yard of tracks (at least UNDER_TRACKS of them over it) a slot's walls reach the decks, this high over its floor: the height grid has the street's level there. */
export const UNDER_TRACKS = 3, UNDER_TRACKS_WALL_M = 3.4;
/** Passages whose foot side has a wall of pale tiles: the Cuyperspassage (Irma Boom's tile tableau along the footway). */
const TILED = new Set([313016874]), TILE: RGB = [0.74, 0.78, 0.82];
export function wallsToDecks(c: Cut, tracks: readonly (readonly Vec2[])[]): Cut {
  if (c.kind !== 'slot' || c.cover) return c;
  const n = c.x.length, over = tracks.filter(t => t.some((p, i) => i > 0 && c.x.some((_, k) => k > 0 && segmentsMeet(t[i - 1], p, [c.x[k - 1], c.y[k - 1]], [c.x[k], c.y[k]])))).length;
  if (over < UNDER_TRACKS) return c;
  const L = c.s[n - 1], ext = c.foot?.ext ?? [SLOT_EXT_M, SLOT_EXT_M], rim = (r: readonly number[]) => r.map((z, i) => (c.s[i] >= ext[0] && c.s[i] <= L - ext[1] ? Math.max(z, c.floor[i] + UNDER_TRACKS_WALL_M - PARAPET_M) : z));
  return { ...c, rimL: rim(c.rimL), rimR: rim(c.rimR) };
}
const segmentsMeet = (a: Vec2, b: Vec2, c: Vec2, d: Vec2): boolean => {
  const o = (p: Vec2, q: Vec2, r: Vec2) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return o(a, b, c) > 0 !== o(a, b, d) > 0 && o(c, d, a) > 0 !== o(c, d, b) > 0;
};

export interface CutCover { from: number; to: number; top: number; clear: number }

const median = (v: number[]): number => { const s = v.filter(x => x === x).sort((a, b) => a - b); return s.length ? s[s.length >> 1] : NaN; };

/** Running median over `r` stations either side (NaN entries ignored), then a 3-tap mean. */
export function smoothRun(v: readonly number[], r = 2): number[] {
  const m = v.map((_, i) => median(v.slice(Math.max(0, i - r), i + r + 1) as number[]));
  return m.map((x, i) => (x === x ? ((m[i - 1] ?? x) === (m[i - 1] ?? x) ? (m[i - 1] ?? x) : x) + x + ((m[i + 1] ?? x) === (m[i + 1] ?? x) ? (m[i + 1] ?? x) : x) : NaN) / 3);
}

/** Mean over `r` stations either side (NaN entries ignored; the window shrinks at the ends so they stay put). */
export function boxMean(v: readonly number[], r: number): number[] {
  return v.map((x, i) => {
    const w = Math.min(r, i, v.length - 1 - i);
    let s = 0, c = 0;
    for (let k = i - w; k <= i + w; k++) if (v[k] === v[k]) { s += v[k]; c++; }
    return c ? s / c : x;
  });
}

/** Points every `step` along a polyline with their stations and unit tangents. */
export function stationsAlong(pts: readonly Vec2[], step: number): { p: Vec2[]; s: number[]; t: Vec2[] } {
  const p: Vec2[] = [], s: number[] = [], t: Vec2[] = [];
  let acc = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
    if (l < 1e-6) continue;
    const n = Math.max(1, Math.round(l / step));
    for (let k = 0; k < n; k++) { const f = k / n; p.push([a[0] + dx * f, a[1] + dy * f]); s.push(acc + l * f); t.push([dx / l, dy / l]); }
    acc += l;
  }
  const last = pts[pts.length - 1], a = pts[pts.length - 2];
  const l = Math.hypot(last[0] - a[0], last[1] - a[1]) || 1;
  p.push([last[0], last[1]]); s.push(acc); t.push([(last[0] - a[0]) / l, (last[1] - a[1]) / l]);
  return { p, s, t };
}

/** Distance from (x, y) to a polyline. */
function polylineDistance(pts: readonly Vec2[], x: number, y: number): number {
  let best = Infinity;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i], dx = pts[i + 1][0] - ax, dy = pts[i + 1][1] - ay, l2 = dx * dx + dy * dy || 1e-9;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2));
    best = Math.min(best, Math.hypot(ax + dx * t - x, ay + dy * t - y));
  }
  return best;
}

export interface SideScan { reach: number; wall: boolean; rim: number; depth: number }

/**
 * Scan one side of a station: the relief `g(t)` at t = SCAN_STEP_M … SCAN_M from the centreline. A wall is where the
 * relief rises from the floor by at least MIN_RISE_M, its foot within WALL_REACH_M of the edge `half` and its rise
 * steep (WALL_SPAN_M + WALL_SPAN_PER_M per metre); it stands at the half-height crossing, its top the rise's plateau.
 * Before any rise, a neighbouring road `shared(t)` on the floor (within 0.5 m) ends the side without a wall: the strip
 * runs on into that road's own cut. Null: neither (the side is not a cut).
 */
export function scanSide(g: (t: number) => number, floor: number, half: number, shared: ((t: number) => boolean) | null, minRise = MIN_RISE_M, wallReach = WALL_REACH_M, skipBumps = true, spanScale = 1): SideScan | null {
  let foot = 0, skipped = false;
  for (let t = SCAN_STEP_M; t <= SCAN_M; t += SCAN_STEP_M) {
    const z = g(t);
    if (z === z && z - floor <= (minRise >= MIN_RISE_M ? 0.25 : minRise * 0.5)) {
      foot = t;
      // Past the reach with no neighbouring road to meet: any rise from here has its foot too far off (exact exit).
      if (!shared && foot > half + wallReach) return skipped ? rescanSide(g, floor, half, shared, minRise, wallReach, spanScale) : null;
    }
    if (t > 1 && shared && Math.abs(z - floor) < 0.5 && shared(t)) return skipped ? rescanSide(g, floor, half, shared, minRise, wallReach, spanScale) : { reach: t, wall: false, rim: z, depth: 0 };
    if (!(z - floor >= minRise)) continue;
    if (foot > half + wallReach) return skipped ? rescanSide(g, floor, half, shared, minRise, wallReach, spanScale) : null;
    // The plateau: keep climbing while the relief still rises.
    let top = t, zt = z;
    for (let u = t + SCAN_STEP_M; u <= Math.min(SCAN_M + 6, t + 8); u += SCAN_STEP_M) { const zu = g(u); if (!(zu > zt + 0.04)) break; top = u; zt = zu; }
    const depth = zt - floor;
    // A low rise the relief falls back from within a few metres (a kerb island, a barrier, a planter between the
    // carriageway and the wall) is no wall: the scan carries on past it (Piet Hein east: a 0.5 m island 4-8 m out hid
    // the 8 m wall at 14-18 m). With no wall behind it after all (a taper's end), or the neighbouring carriageway behind it
    // (a median kerb: the strips merge over it), the low rise is the side's wall.
    // The least of the relief 2..6 m past the plateau (sampled in that order; a NaN carries, as Math.min of them did).
    let after = Infinity;
    if (skipBumps && depth < BUMP_MAX_M) for (let m = 2; m <= 6; m++) after = Math.min(after, g(top + m));
    if (skipBumps && depth < BUMP_MAX_M && after - floor < depth * 0.8) {
      let back = top + 2;
      while (back < top + 6 && g(back) - floor >= depth * 0.8) back += SCAN_STEP_M;
      foot = back; t = foot - SCAN_STEP_M; skipped = true; continue;
    }
    if (top - foot > (WALL_SPAN_M + WALL_SPAN_PER_M * depth) * spanScale) return skipped ? rescanSide(g, floor, half, shared, minRise, wallReach, spanScale) : null;
    // Half-height crossing between the foot and the plateau.
    const mid = floor + depth / 2;
    let at = foot;
    for (let u = foot; u <= top; u += SCAN_STEP_M) { if (g(u) >= mid) { const z0 = g(u - SCAN_STEP_M); at = u - SCAN_STEP_M + SCAN_STEP_M * Math.max(0, Math.min(1, (mid - z0) / ((g(u) - z0) || 1))); break; } }
    // The rim: the land a little past the plateau (the median of a few samples, so a kerb or a hedge does not count).
    const rim = median([0, 1, 2, 3].map(k => g(top + k * SCAN_STEP_M)));
    return { reach: Math.max(Math.min(half, 1), at), wall: true, rim: Math.max(rim, mid), depth: Math.max(rim, mid) - floor };
  }
  return skipped ? rescanSide(g, floor, half, shared, minRise, wallReach, spanScale) : null;
}

/**
 * A side that skipped a low rise and then found no wall behind it: scanned again without skipping, so the low rise
 * is the side's wall. A function, not a closure made per probe (lane LS 2026-11-13: scanSide's closure and its
 * spread-map minimum were the second-largest source of ride garbage on the main thread).
 */
function rescanSide(g: (t: number) => number, floor: number, half: number, shared: ((t: number) => boolean) | null, minRise: number, wallReach: number, spanScale: number): SideScan | null {
  return scanSide(g, floor, half, shared, minRise, wallReach, false, spanScale);
}

/** A road on a bridge (its centre line and drawn half-width): never a cut's own road (cutWays leaves it out). */
export interface BridgeRoad { points: Vec2[]; half: number }
export function bridgeRoads(ways: readonly OsmWay[], project: (p: [number, number]) => Vec2): BridgeRoad[] {
  return ways.filter(w => w.g.length > 1 && roadLike(w.tags) && isBridgeTags(w.tags)).map(w => ({ points: w.g.map(project), half: drawnHalfWidth(w.tags) }));
}

export interface CutWay { id: number; tags: Record<string, string>; points: Vec2[]; half: number; tunnel: boolean }

/**
 * Is a planned cut a ramp up a bank? That has a wall on one side as well, but on the other the ground falls away: its floor hung up to 4 m over the
 * slope (a car-park ramp, 52.390585, 4.91563: 104 m2 of floor hanging, 1 m2 of ground standing over it). Asked over the whole strip, for a trench
 * beside a lower one hangs over that one at its edge and is a trench all the same.
 */
export function onBank(c: Pick<Cut, 'x' | 'y' | 's' | 'floor' | 'left' | 'right'>, ground: HeightFn): boolean {
  let hangs = 0, stands = 0;
  for (let i = 0, n = c.x.length; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = c.x[b] - c.x[a], dy = c.y[b] - c.y[a], l = Math.hypot(dx, dy) || 1;
    for (let t = -c.right[i]; t <= c.left[i]; t += 0.5) { const d = ground(c.x[i] - dy / l * t, c.y[i] + dx / l * t) - c.floor[i]; if (d < -1) hangs++; else if (d > 0.5) stands++; }
  }
  return hangs > stands;
}

/**
 * Scan a way for ramp cuts: stations every STATION_M, each side scanned (scanSide), runs of stations with a wall on
 * either side kept when at least MIN_RUN_M long and MIN_RUN_DEPTH_M deep somewhere. `others` are the candidate roads
 * around (their centrelines end a side as shared), `ground` the raw relief.
 */
export function scanWay(way: CutWay, ground: HeightFn, others: readonly CutWay[], motor: boolean, box?: readonly [number, number, number, number], reach?: (p: Vec2) => boolean, opts?: ScanWayOptions): Cut[] {
  const steps = scanWaySteps(way, ground, others, motor, box, reach, opts);
  for (;;) { const r = steps.next(); if (r.done) return r.value; }
}
/**
 * scanWay a station at a time (lane load-stretch 2026-12-01, `?loadSlice` ground; PlanOptions.fine): it yields after
 * every SCAN_STEP_STATIONS stations it scanned, so the page's pacer can end the task inside a long way. One way's scan
 * was one `cuts-plan` slice of up to 18-20 ms at David's pose. The same scan in the same order: the result is identical.
 */
export const SCAN_STEP_STATIONS = 2;
// eslint-disable-next-line require-yield
function* scanWayAll(...a: Parameters<typeof scanWay>): Generator<void, Cut[], void> { return scanWay(...a); }
export function* scanWaySteps(way: CutWay, ground: HeightFn, others: readonly CutWay[], motor: boolean, box?: readonly [number, number, number, number], reach?: (p: Vec2) => boolean, opts?: ScanWayOptions): Generator<void, Cut[], void> {
  const trace = opts?.trace;
  const inBox = (p: Vec2) => (!box || (p[0] >= box[0] && p[0] <= box[2] && p[1] >= box[1] && p[1] <= box[3])) && (!reach || reach(p));
  const st = stationsAlong(way.points, STATION_M), n = st.p.length;
  const near = others.filter(o => o.id !== way.id);
  const bb = way.points.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [Infinity, Infinity, -Infinity, -Infinity]);
  const close = near.filter(o => o.points.some(p => p[0] > bb[0] - SCAN_M - 5 && p[0] < bb[2] + SCAN_M + 5 && p[1] > bb[1] - SCAN_M - 5 && p[1] < bb[3] + SCAN_M + 5));
  // The neighbours' segments, each with its box: a station tests only those within reach of its scan line (the same
  // answer as testing every polyline, at a fraction of the cost on a dense road graph).
  const segs: [number, number, number, number][] = [];
  for (const o of close) for (let k = 0; k + 1 < o.points.length; k++) segs.push([o.points[k][0], o.points[k][1], o.points[k + 1][0], o.points[k + 1][1]]);
  const R = SCAN_M + 1;
  const floor: number[] = [], sides: [SideScan | null, SideScan | null][] = [];
  const scanAt = (i: number, minRise: number, spanScale = 1): [SideScan | null, SideScan | null] => {
    const [cx, cy] = st.p[i], [tx, ty] = st.t[i], nx = -ty, ny = tx, f = floor[i];
    // By index: taking each of a few hundred segments apart at every station made an iterator and its answers each time.
    const local = segs.filter(s => Math.max(s[0], s[2]) > cx - R && Math.min(s[0], s[2]) < cx + R && Math.max(s[1], s[3]) > cy - R && Math.min(s[1], s[3]) < cy + R);
    // Most samples lie nowhere near a segment: its box says so, and no pair of points is made to ask.
    const onNeighbour = (x: number, y: number) => {
      for (const q of local) {
        if ((x < q[0] - 0.76 && x < q[2] - 0.76) || (x > q[0] + 0.76 && x > q[2] + 0.76) || (y < q[1] - 0.76 && y < q[3] - 0.76) || (y > q[1] + 0.76 && y > q[3] + 0.76)) continue;
        if (polylineDistance([[q[0], q[1]], [q[2], q[3]]], x, y) < 0.75) return true;
      }
      return false;
    };
    const side = (sg: 1 | -1) => scanSide(t => ground(cx + nx * sg * t, cy + ny * sg * t), f, way.half, local.length ? t => onNeighbour(cx + nx * sg * t, cy + ny * sg * t) : null, minRise, motor ? WALL_REACH_MOTOR_M : WALL_REACH_M, true, spanScale);
    return [side(1), side(-1)];
  };
  for (let i = 0; i < n; i++) {
    if (!inBox(st.p[i])) { floor.push(NaN); sides.push([null, null]); continue; }
    const [cx, cy] = st.p[i], [tx, ty] = st.t[i], nx = -ty, ny = tx;
    const fs: number[] = [];
    for (let t = -way.half * 0.5; t <= way.half * 0.5 + 1e-6; t += Math.max(0.5, way.half * 0.25)) fs.push(ground(cx + nx * t, cy + ny * t));
    floor.push(median(fs));
    sides.push(scanAt(i, MIN_RISE_M));
    if (i % SCAN_STEP_STATIONS === SCAN_STEP_STATIONS - 1) yield;
  }
  trace?.('scanned', st, floor, sides.map(sd => [sd[0] && { ...sd[0] }, sd[1] && { ...sd[1] }]));
  fillWallGaps(sides, floor, GAP_STATIONS);
  // Then the long gaps between the (filled) wall runs. Motor ramps only: a path at the foot of an embankment has one
  // long bank and open land (Westerpark), and bridging its gaps made it a cut (#270).
  if (opts?.rampGaps && motor) bridgeBankGaps(sides, floor, (i, k) => scanAt(i, MIN_RISE_M, BANK_SPAN_SCALE)[k]);
  trace?.('filled', st, floor, sides);
  // Runs of stations with a wall on at least one side.
  const isCut = (k: number) => inBox(st.p[k]) && !!(sides[k][0]?.wall || sides[k][1]?.wall);
  const runs: [number, number][] = [];
  for (let i = 0; i < n;) {
    if (!isCut(i)) { i++; continue; }
    let j = i;
    while (j + 1 < n && isCut(j + 1)) j++;
    const idx = Array.from({ length: j - i + 1 }, (_, k) => i + k);
    const deepest = Math.max(...idx.map(k => Math.max(sides[k][0]?.depth ?? 0, sides[k][1]?.depth ?? 0)));
    // A road open to the rider is a ramp only where it is bounded on both sides (a wall, or a neighbouring road on the
    // floor) for at least BOTH_SIDES_MIN of its run: a path at the foot of a rail embankment or a dike has its "wall" on
    // one side and open land on the other (Westerpark, 2026-10-30).
    const both = idx.filter(k => sides[k][0] && sides[k][1]).length / idx.length;
    // Portal sanity (lane G1): a motor ramp too, or an A10 strip at the foot of the rail embankment is a cut (one bank, open land).
    if (st.s[j] - st.s[i] >= MIN_RUN_M && deepest >= MIN_RUN_DEPTH_M && ((motor && !opts?.bothSides) || both >= BOTH_SIDES_MIN)) runs.push([i, j]);
    i = j + 1;
  }
  // A kept run carries on past its ends while a side still rises TAPER_RISE_M (the ramp's shallow start, where the
  // walls sink to nothing); only from a run already deep enough, so no new cut starts from a shallow dip.
  const taken = new Set<number>();
  for (const r of runs) for (let k = r[0]; k <= r[1]; k++) taken.add(k);
  for (const r of runs) {
    for (const dir of [-1, 1] as const) {
      const from = dir < 0 ? r[0] : r[1];
      for (let k = from + dir; k >= 0 && k < n && !taken.has(k) && inBox(st.p[k]) && floor[k] === floor[k] && Math.abs(st.s[k] - st.s[from]) <= TAPER_MAX_M; k += dir) {
        const sd = scanAt(k, TAPER_RISE_M);
        if (!sd[0]?.wall && !sd[1]?.wall) break;
        sides[k] = sd; taken.add(k);
        if (dir < 0) r[0] = k; else r[1] = k;
      }
    }
  }
  return runs.map(([i, j]) => {
    const idx = Array.from({ length: j - i + 1 }, (_, k) => i + k);
    return buildCut(`ramp:${way.id}:${i}`, 'ramp', motor, idx.map(k => st.p[k]), idx.map(k => st.s[k]), idx.map(k => floor[k]), idx.map(k => sides[k]), way.half);
  });
}

/** scanWay options. `rampGaps` (#270, default off here; the stores turn it on, `?rampGaps=0` off): bridgeBankGaps. `trace`: the stations' side scans before (`scanned`) and after (`filled`) the gap fills (probes). */
export interface ScanWayOptions { rampGaps?: boolean; /** Portal sanity (lane G1): motor ramps too must be bounded on both sides for BOTH_SIDES_MIN of their run. */ bothSides?: boolean; trace?: (stage: 'scanned' | 'filled', st: { p: Vec2[]; s: number[] }, floor: readonly number[], sides: readonly [SideScan | null, SideScan | null][]) => void }

/** A same-side wall gap longer than GAP_STATIONS is re-scanned up to this many stations (60 m; #270's gap is 24). */
export const BANK_GAP_STATIONS = 30;
/** Each end of a bridged bank gap is a wall run at least this many stations long. */
export const BANK_ANCHOR_STATIONS = 3;
/** The re-scan's span test is this much wider (scanSide `spanScale`): the bank a wall run's own scan just missed. */
export const BANK_SPAN_SCALE = 1.5;

/**
 * Bridge a long gap in one side's walls where the bank carries on (issue #270, the IJ-tunnel west ramp: the right
 * bank's DTM rise spans 9.0 m on both sides of the station where its shrinking WALL_SPAN_M limit drops under it, so
 * 24 stations fell out and the trench split into two cuts with the land draped over both ends). A gap of more than
 * GAP_STATIONS and at most `maxGap` stations between two walled stations on the same side is re-scanned (`rescan`,
 * the side at a wider span); only when both ends are wall runs of BANK_ANCHOR_STATIONS and every gap station then finds a
 * wall at least MIN_RUN_DEPTH_M deep does the gap take those scans. A real
 * opening (a junction mouth, a slip road, open land) has no rise at all there and stays open. scanWay runs it on motor
 * ramps only.
 */
export function bridgeBankGaps(sides: [SideScan | null, SideScan | null][], floor: readonly number[], rescan: (i: number, k: 0 | 1) => SideScan | null, maxGap = BANK_GAP_STATIONS): void {
  for (const k of [0, 1] as const) {
    let last = -1;
    for (let i = 0; i < sides.length; i++) {
      if (!sides[i][k]?.wall) continue;
      if (last >= 0 && i - last > GAP_STATIONS + 1 && i - last <= maxGap + 1) {
        const got: (SideScan | null)[] = [];
        // Both ends anchored by a wall run of BANK_ANCHOR_STATIONS, not a one-station blip.
        const anchored = (from: number, dir: 1 | -1) => { for (let m = 0; m < BANK_ANCHOR_STATIONS; m++) if (!sides[from + dir * m]?.[k]?.wall) return false; return true; };
        if (anchored(last, -1) && anchored(i, 1)) for (let j = last + 1; j < i; j++) { if (!(floor[j] === floor[j])) break; const sd = rescan(j, k); if (!sd?.wall || sd.depth < MIN_RUN_DEPTH_M) break; got.push(sd); }
        if (got.length === i - last - 1) got.forEach((sd, m) => { sides[last + 1 + m][k] = sd; });
      }
      last = i;
    }
  }
}

/** Wall gaps up to this many stations between two walled stations on the same side are bridged (a junction mouth, a lamp post, a DTM hole). */
export const GAP_STATIONS = 6;

/**
 * Bridge short gaps in each side's walls: stations between two walled stations at most `gap` apart get a wall
 * interpolated between them (reach and rim), so one bad DTM sample or a gully does not split the cut.
 */
export function fillWallGaps(sides: [SideScan | null, SideScan | null][], floor: readonly number[], gap: number): void {
  for (const k of [0, 1] as const) {
    let last = -1;
    for (let i = 0; i < sides.length; i++) {
      if (!sides[i][k]?.wall) continue;
      if (last >= 0 && i - last > 1 && i - last <= gap + 1) {
        const a = sides[last][k]!, b = sides[i][k]!;
        for (let j = last + 1; j < i; j++) {
          if (sides[j][k]?.wall || !(floor[j] === floor[j])) continue;
          const f = (j - last) / (i - last), rim = a.rim + (b.rim - a.rim) * f;
          sides[j][k] = { reach: a.reach + (b.reach - a.reach) * f, wall: true, rim, depth: Math.max(0, rim - floor[j]) };
        }
      }
      last = i;
    }
  }
}

function buildCut(id: string, kind: Cut['kind'], motor: boolean, p: Vec2[], s: number[], floorRaw: number[], sides: [SideScan | null, SideScan | null][], half: number): Cut {
  // A side with neither wall nor shared neighbour at a station keeps the way's own edge (the bands cover it).
  // The wall line: a wider running median and a box mean (the DTM's half-height line wanders ±0.5 m station to station,
  // which drew a wobbling wall).
  // Walled and open stations are smoothed apart: a wall's line follows only its own stations (the open side's reach
  // runs to the next road's centreline, and mixing it in bulged the IJ ramp's east wall out at the foot, 2026-10-30).
  const wall = (k: 0 | 1) => { const w = sides.map(sd => (sd[k]?.wall ? 1 : 0)); return w.map((v, i) => (median([w[i - 1] ?? v, v, w[i + 1] ?? v]) >= 0.5 ? 1 : 0)); };
  const reach = (k: 0 | 1) => {
    const w = wall(k), raw = sides.map(sd => sd[k]?.reach ?? half);
    const part = (on: number) => boxMean(smoothRun(raw.map((v, i) => (w[i] === on ? v : NaN)), REACH_MEDIAN_R), REACH_MEAN_R);
    const walled = part(1), open = part(0);
    return raw.map((v, i) => { const r = w[i] ? walled[i] : open[i]; return r === r ? r : v; });
  };
  const rim = (k: 0 | 1) => smoothRun(sides.map((sd, i) => (sd[k]?.wall ? sd[k]!.rim : NaN)));
  const floor = smoothRun(floorRaw, 1);
  const rimL = rim(0), rimR = rim(1);
  const cut: Cut = {
    id, way: Number(id.split(':')[1].split('+')[0]), kind, motor, x: p.map(q => q[0]), y: p.map(q => q[1]), s: s.map(v => v - s[0]), floor,
    left: reach(0), right: reach(1), wallL: wall(0), wallR: wall(1),
    rimL: rimL.map((v, i) => (v === v ? Math.max(v, floor[i]) : floor[i])), rimR: rimR.map((v, i) => (v === v ? Math.max(v, floor[i]) : floor[i])),
    portals: [], bbox: [0, 0, 0, 0],
  };
  cut.bbox = cutBox(cut);
  return cut;
}

export function cutBox(c: Cut): [number, number, number, number] {
  const r = Math.max(...c.left, ...c.right) + Math.max(DIP_M + PARAPET_T + Math.max(LID_M, ...c.portals.map(p => p.lid ?? 0)), ...(c.gapL ?? []), ...(c.gapR ?? []));
  return [Math.min(...c.x) - r, Math.min(...c.y) - r, Math.max(...c.x) + r, Math.max(...c.y) + r];
}

/** A cut's stations [i, j] as a cut of its own (s re-based to 0). */
export function sliceCut(c: Cut, i: number, j: number): Cut {
  const pick = <T>(a: T[]) => a.slice(i, j + 1);
  const out: Cut = { ...c, id: i === 0 && j === c.x.length - 1 ? c.id : `${c.id}/${i}`, x: pick(c.x), y: pick(c.y), s: pick(c.s).map(v => v - c.s[i]), floor: pick(c.floor), left: pick(c.left), right: pick(c.right), wallL: pick(c.wallL), wallR: pick(c.wallR), rimL: pick(c.rimL), rimR: pick(c.rimR), ...(c.gapL ? { gapL: pick(c.gapL), gapR: pick(c.gapR!), nfL: pick(c.nfL!), nfR: pick(c.nfR!) } : {}), portals: c.portals.filter(p => p.at >= i && p.at <= j).map(p => ({ ...p, at: p.at - i })) };
  out.bbox = cutBox(out);
  return out;
}

/** Where `w` crosses the polyline (x, y): stations along it and the sine of the crossing angle. */
function crossings(c: Cut, w: readonly Vec2[]): { s: number; sin: number }[] {
  const out: { s: number; sin: number }[] = [];
  for (let i = 0; i + 1 < c.x.length; i++) {
    const ax = c.x[i], ay = c.y[i], bx = c.x[i + 1], by = c.y[i + 1], ux = bx - ax, uy = by - ay, lu = Math.hypot(ux, uy) || 1;
    for (let k = 0; k + 1 < w.length; k++) {
      const [px, py] = w[k], vx = w[k + 1][0] - px, vy = w[k + 1][1] - py, den = ux * vy - uy * vx;
      if (Math.abs(den) < 1e-9) continue;
      const t = ((px - ax) * vy - (py - ay) * vx) / den, u = ((px - ax) * uy - (py - ay) * ux) / den;
      if (t < 0 || t > 1 || u < 0 || u > 1) continue;
      out.push({ s: c.s[i] + t * lu, sin: Math.abs(den) / (lu * (Math.hypot(vx, vy) || 1)) });
    }
  }
  return out;
}

/**
 * Break a cut where a street at the land's level crosses its centreline (`over`: roads that are neither tunnels nor
 * cut themselves): the stations within the street's half-width (+1 m, along the crossing angle) go; each piece says
 * which of its ends lies under a crossing.
 */
export function splitAtCrossings(c: Cut, over: readonly CutWay[]): { cut: Cut; crossed: [boolean, boolean] }[] {
  const gaps: [number, number][] = [];
  const [x0, y0, x1, y1] = c.bbox;
  for (const w of over) {
    let wx0 = Infinity, wy0 = Infinity, wx1 = -Infinity, wy1 = -Infinity;
    for (const [px, py] of w.points) { wx0 = Math.min(wx0, px); wy0 = Math.min(wy0, py); wx1 = Math.max(wx1, px); wy1 = Math.max(wy1, py); }
    if (wx1 < x0 || wx0 > x1 || wy1 < y0 || wy0 > y1) continue;
    for (const k of crossings(c, w.points)) { const r = (w.half + 1) / Math.max(0.3, k.sin); gaps.push([k.s - r, k.s + r]); }
  }
  if (!gaps.length) return [{ cut: c, crossed: [false, false] }];
  const keep = c.s.map(s => !gaps.some(([a, b]) => s >= a && s <= b));
  const out: { cut: Cut; crossed: [boolean, boolean] }[] = [];
  for (let i = 0; i < keep.length;) {
    if (!keep[i]) { i++; continue; }
    let j = i;
    while (j + 1 < keep.length && keep[j + 1]) j++;
    if (j > i) out.push({ cut: sliceCut(c, i, j), crossed: [i > 0, j < keep.length - 1] });
    i = j + 1;
  }
  return out;
}

/** Rounded key of a point (0.1 m), for portal and junction matching. */
const pkey = (p: Vec2): number => (Math.round(p[0] * 10) + 4194304) * 8388608 + (Math.round(p[1] * 10) + 4194304);

/** The tunnel ways' end vertices that are also vertices of an open (non-tunnel) road: where portals can be. */
function openEnds(ways: readonly CutWay[]): Set<number> {
  const ends = new Set<number>();
  for (const w of ways) if (w.tunnel) { ends.add(pkey(w.points[0])); ends.add(pkey(w.points[w.points.length - 1])); }
  const open = new Set<number>();
  if (!ends.size) return open;
  for (const w of ways) if (!w.tunnel) for (const p of w.points) { const k = pkey(p); if (ends.has(k)) open.add(k); }
  return open;
}

export interface Portal { at: Vec2; /** Unit direction into the tunnel. */ dir: Vec2; tunnel: CutWay; motor: boolean }

/** Where a tunnel way ends at a vertex of an open (non-tunnel) road: the portals. */
export function findPortals(ways: readonly CutWay[]): Portal[] {
  const open = openEnds(ways);
  const out: Portal[] = [];
  for (const w of ways) {
    if (!w.tunnel) continue;
    for (const end of [0, w.points.length - 1]) {
      const p = w.points[end], q = w.points[end === 0 ? 1 : end - 1];
      if (!open.has(pkey(p))) continue;
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      out.push({ at: p, dir: [(q[0] - p[0]) / l, (q[1] - p[1]) / l], tunnel: w, motor: motorOnlyTags(w.tags) });
    }
  }
  return out;
}

/** Candidate roads from OSM ways: road-like, not bridges, with their drawn half-widths. */
export function cutWays(ways: readonly OsmWay[], project: (p: [number, number]) => Vec2): CutWay[] {
  const out: CutWay[] = [];
  const seen = new Set<number>();
  for (const w of ways) {
    if (seen.has(w.id) || w.g.length < 2 || !roadLike(w.tags) || isBridgeTags(w.tags)) continue;
    seen.add(w.id);
    out.push({ id: w.id, tags: w.tags, points: w.g.map(project), half: Math.max(drawnHalfWidth(w.tags), UNDERPASS_CUT_WAYS.get(w.id) ?? 0), tunnel: isTunnelTags(w.tags) || UNDERPASS_CUT_WAYS.has(w.id) });
  }
  return out;
}

/**
 * Tunnel runs: tunnel ways chained end to end (same rideability), with the portal at each end if there is one.
 */
export function tunnelRuns(ways: readonly CutWay[]): { ways: CutWay[]; points: Vec2[]; ends: [boolean, boolean] }[] {
  const tunnels = ways.filter(w => w.tunnel);
  const open = openEnds(ways);
  const byEnd = new Map<number, CutWay[]>();
  for (const w of tunnels) for (const p of [w.points[0], w.points[w.points.length - 1]]) (byEnd.get(pkey(p)) ?? byEnd.set(pkey(p), []).get(pkey(p))!).push(w);
  const used = new Set<number>(), runs: { ways: CutWay[]; points: Vec2[]; ends: [boolean, boolean] }[] = [];
  for (const w of tunnels) {
    if (used.has(w.id)) continue;
    used.add(w.id);
    let pts = w.points.slice();
    const chain = [w];
    // Grow at both ends while exactly one other tunnel way of the same rideability continues there.
    for (const atStart of [false, true]) {
      for (;;) {
        const end = atStart ? pts[0] : pts[pts.length - 1];
        const next = (byEnd.get(pkey(end)) ?? []).filter(q => !used.has(q.id) && rideableTags(q.tags) === rideableTags(w.tags));
        if (next.length !== 1 || open.has(pkey(end))) break;
        const q = next[0];
        used.add(q.id); chain.push(q);
        const fwd = pkey(q.points[0]) === pkey(end), seg = fwd ? q.points : q.points.slice().reverse();
        pts = atStart ? [...seg.slice().reverse(), ...pts.slice(1)] : [...pts, ...seg.slice(1)];
      }
    }
    runs.push({ ways: chain, points: pts, ends: [open.has(pkey(pts[0])), open.has(pkey(pts[pts.length - 1]))] });
  }
  return runs;
}

const lengthOf = (pts: readonly Vec2[]) => pts.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);

/** A street let down this much at a portal, metres, is a floor of its own there. */
const LET_DOWN_M = 0.15;
/**
 * A slot through a rideable tunnel run (both ends portals, at most SLOT_MAX_M): the floor is the line between the
 * relief just outside its two portals, and it opens where the relief over the run rises SLOT_MIN_EXCESS_M over it.
 */
export function slotCut(run: { ways: CutWay[]; points: Vec2[]; ends: [boolean, boolean] }, ground: HeightFn, sanity?: { cover: readonly { ways: CutWay[]; points: Vec2[] }[]; median: boolean; /** PlanOptions.floored. */ floored?: HeightFn; /** The roads on bridges around: no foot side's bore runs on under one. */ over?: () => readonly BridgeRoad[] }): Cut | null {
  if (!run.ends[0] || !run.ends[1] || !run.ways.every(w => rideableTags(w.tags) || UNDERPASS_CUT_WAYS.has(w.id))) return null;
  const L = lengthOf(run.points);
  if (L > SLOT_MAX_M || L < 4) return null;
  // A foot side widens the slot on its own side only.
  const foot = (sanity?.cover ?? []).filter(o => !rideableTags(o.ways[0].tags)), cover = (sanity?.cover ?? []).filter(o => rideableTags(o.ways[0].tags));
  // The run on SLOT_EXT_M past each portal: the DTM smears the embankment's face over the road outside it.
  const p0 = run.points[0], p1 = run.points[1], q0 = run.points[run.points.length - 1], q1 = run.points[run.points.length - 2];
  const l0 = Math.hypot(p0[0] - p1[0], p0[1] - p1[1]) || 1, l1 = Math.hypot(q0[0] - q1[0], q0[1] - q1[1]) || 1;
  // With a foot side the bore is as wide as the bank's smear is long: it runs on to where the street is level (FOOT_EXT_MAX_M at
  // most) and eases to it, or the paving and the land it cuts stood up in shards at its ends.
  // It stops short of a bridge's road past the mouth: the De Ruijterkade busway crosses there, and the bore's end put a wall
  // over its lanes and took the paving from under them (way 326971930, 52.38015, 4.89912).
  const wide = foot.length ? Math.max(...foot.map(o => Math.max(...o.points.map(q => polylineDistance(run.points, q[0], q[1]))) + Math.max(...o.ways.map(w => w.half)))) + SLOT_MARGIN_M : 0;
  const over = foot.length ? (sanity?.over?.() ?? []).filter(b => b.points.some((q, i) => i > 0 && polylineDistance([b.points[i - 1], q], (p0[0] + q0[0]) / 2, (p0[1] + q0[1]) / 2) < L)) : [];
  const clearOf = (p: Vec2, dx: number, dy: number): number => {
    for (let m = 1; m <= FOOT_EXT_MAX_M; m++) for (let o = -wide; o <= wide; o += 1) {
      const x = p[0] + dx * m - dy * o, y = p[1] + dy * m + dx * o;
      if (over.some(b => polylineDistance(b.points, x, y) < b.half)) return Math.max(FOOT_EXT_MIN_M, m - 1);
    }
    return FOOT_EXT_MAX_M;
  };
  const runOn = (p: Vec2, dx: number, dy: number): number => {
    const z = (m: number) => ground(p[0] + dx * m, p[1] + dy * m), most = clearOf(p, dx, dy);
    if (most <= SLOT_EXT_M) return most;
    for (let m = SLOT_EXT_M; m < most; m += 2) if (Math.max(z(m - 2), z(m), z(m + 2), z(m + 4)) - Math.min(z(m - 2), z(m), z(m + 2), z(m + 4)) < 0.12) return m;
    return most;
  };
  const xa = foot.length ? runOn(p0, (p0[0] - p1[0]) / l0, (p0[1] - p1[1]) / l0) : SLOT_EXT_M, xb = foot.length ? runOn(q0, (q0[0] - q1[0]) / l1, (q0[1] - q1[1]) / l1) : SLOT_EXT_M;
  const a: Vec2 = [p0[0] + (p0[0] - p1[0]) / l0 * xa, p0[1] + (p0[1] - p1[1]) / l0 * xa], b: Vec2 = [q0[0] + (q0[0] - q1[0]) / l1 * xb, q0[1] + (q0[1] - q1[1]) / l1 * xb];
  const st = stationsAlong([a, ...run.points, b], STATION_M), n = st.p.length, Lx = st.s[n - 1];
  // Portal levels: the lowest relief at the portal and 3, 6, 9 m outside it, along the run's axis.
  const levelOn = (g: HeightFn, p: Vec2, d: Vec2) => { const z = [0, 3, 6, 9].map(m => g(p[0] + d[0] * m, p[1] + d[1] * m)); return sanity?.median ? lowerMedian(z) : Math.min(...z); };
  const plain = (p: Vec2, q: Vec2, l: number) => levelOn(ground, p, [(p[0] - q[0]) / l, (p[1] - q[1]) / l]);
  // Where a street let down under a deck comes to the portal, its own level: a step of 0.7 m stood across the cycle path there (52.311025, 5.045585).
  const level = (p: Vec2, d: Vec2) => {
    const z = levelOn(ground, p, d), f = sanity?.floored;
    return f && ground(p[0], p[1]) - f(p[0], p[1]) > LET_DOWN_M ? Math.min(z, levelOn(f, p, d)) : z;
  };
  const za = level(p0, [(p0[0] - p1[0]) / l0, (p0[1] - p1[1]) / l0]), zb = level(q0, [(q0[0] - q1[0]) / l1, (q0[1] - q1[1]) / l1]);
  const e0 = foot.length ? ground(a[0], a[1]) : za, e1 = foot.length ? ground(b[0], b[1]) : zb;
  const floor = st.s.map(s => s < xa ? za + (e0 - za) * (xa - s) / xa : s > xa + L ? zb + (e1 - zb) * Math.min(1, (s - xa - L) / xb) : za + (zb - za) * Math.max(0, Math.min(1, (s - xa) / (L || 1))));
  void Lx;
  // Deep enough for a slot by the relief alone: a lower street at its mouth makes none.
  const down = Math.max(plain(p0, p1, l0) - za, plain(q0, q1, l1) - zb, 0), excess = Math.max(...st.p.map((p, i) => ground(p[0], p[1]) - floor[i])) - down;
  if (excess < SLOT_MIN_EXCESS_M) return null;
  // Portal sanity: the parallel runs merged into this slot lie inside it (their farthest point off the axis plus their half).
  const coverHalf = cover.length ? Math.max(...cover.map(o => Math.max(...o.points.map(q => polylineDistance(run.points, q[0], q[1]))) + Math.max(...o.ways.map(w => w.half)))) : 0;
  const half = Math.max(SLOT_MIN_HALF_M, Math.max(...run.ways.map(w => w.half)) + SLOT_MARGIN_M, coverHalf + SLOT_MARGIN_M);
  const reach = { 1: half, [-1]: half } as Record<number, number>;
  let footSide: { side: 1 | -1; from: number } | undefined;
  for (const o of foot) { const w = Math.max(...o.ways.map(q => q.half)); for (const q of o.points) { let k = 0; for (let i = 1; i < n; i++) if (Math.hypot(st.p[i][0] - q[0], st.p[i][1] - q[1]) < Math.hypot(st.p[k][0] - q[0], st.p[k][1] - q[1])) k = i; const off = (q[0] - st.p[k][0]) * -st.t[k][1] + (q[1] - st.p[k][1]) * st.t[k][0], sg = off > 0 ? 1 : -1; reach[sg] = Math.max(reach[sg], Math.min(PASSAGE_MAX_HALF_M, Math.abs(off) + w + SLOT_MARGIN_M)); const from = Math.max(Math.abs(off) - w, Math.max(...run.ways.map(r => r.half))); if (!footSide || from > footSide.from) footSide = { side: sg, from }; } }
  const sides: [SideScan | null, SideScan | null][] = st.p.map((p, i) => {
    const nx = -st.t[i][1], ny = st.t[i][0];
    const side = (sg: number): SideScan => {
      const rim = median([1, 1.5, 2, 3].map(d => ground(p[0] + nx * sg * (reach[sg] + d), p[1] + ny * sg * (reach[sg] + d))));
      return { reach: reach[sg], wall: true, rim: Math.max(rim, floor[i]), depth: Math.max(0, rim - floor[i]) };
    };
    return [side(1), side(-1)];
  });
  const cut = buildCut(`slot:${run.ways.map(w => w.id).join('+')}`, 'slot', false, st.p, st.s, floor, sides, half);
  // A slot's floor is the line, unsmoothed; its reach the fixed half.
  cut.floor = floor; cut.left = cut.left.map(() => reach[1]); cut.right = cut.right.map(() => reach[-1]);
  if (footSide && reach[footSide.side] - footSide.from > 1) cut.foot = { ...footSide, ext: [xa, xb] };
  // Its portals: where the embankment over the tunnel's end stands a real headwall above the floor, a lintel spans
  // the slot there (open: no dark mouth, the passage stays in view).
  for (const [sAt, sg] of [[xa, 1], [xa + L, -1]] as const) {
    let at = 0;
    for (let i = 0; i < n; i++) if (Math.abs(st.s[i] - sAt) < Math.abs(st.s[at] - sAt)) at = i;
    const d: Vec2 = [st.t[at][0] * sg, st.t[at][1] * sg];
    const top = median([2, 3, 4, 5].map(m => ground(st.p[at][0] + d[0] * m, st.p[at][1] + d[1] * m)));
    if (top - floor[at] >= SLOT_PORTAL_MIN_M) cut.portals.push({ at, dir: d, top, open: true });
  }
  return cut;
}

/** The lower median of a few samples (two middle values: the lower), so one ditch sample does not set the level. */
const lowerMedian = (v: number[]): number => { const s = v.filter(x => x === x).sort((a, b) => a - b); return s.length ? s[(s.length - 1) >> 1] : NaN; };

type Run = ReturnType<typeof tunnelRuns>[number];
/** A foot tunnel on the same level as the cycle passage beside it: its pavement (`footway=sidewalk`) or of its name. Not a road's: the Overschiestraat's slot holds its footway already, and a foot side laid paving over the road. */
const footBeside = (ride: Run, foot: Run): boolean => {
  const a = ride.ways[0].tags, b = foot.ways[0].tags;
  return a.highway === 'cycleway' && !rideableTags(b) && (b.highway === 'footway' || b.highway === 'pedestrian' || b.highway === 'path') && (a.layer ?? '0') === (b.layer ?? '0')
    && (b.footway === 'sidewalk' || (!!a.name && a.name === b.name));
};
/**
 * Portal sanity: tunnel runs side by side (Overschiestraat's road, cycleway and footway, 6 m apart) grouped: a run joins
 * the widest run's group when every one of its points lies within PORTAL_SANITY.slotParallelM of that run and its
 * length agrees within half. Each group draws one slot. The foot side of a cycle passage joins it too (`footBeside`), as
 * the Cuyperspassage's: without a bore of its own the bank stood 4 m high right beside the cycle path (David 2026-12-22,
 * "a lot of walls when you go through the tunnel"), and the question street's band lay on top of it.
 */
export function parallelRuns(runs: readonly Run[]): { run: Run; others: Run[] }[] {
  const order = runs.map((r, i) => ({ r, i, half: Math.max(...r.ways.map(w => w.half)), len: lengthOf(r.points) })).sort((a, b) => Number(rideableTags(b.r.ways[0].tags)) - Number(rideableTags(a.r.ways[0].tags)) || b.half - a.half || b.len - a.len || a.i - b.i);
  const taken = new Set<number>(), out: { run: Run; others: Run[] }[] = [];
  for (const a of order) {
    if (taken.has(a.i)) continue;
    taken.add(a.i);
    const others: Run[] = [];
    for (const b of order) {
      if (taken.has(b.i) || !a.len || Math.abs(b.len - a.len) > a.len / 2 || (rideableTags(a.r.ways[0].tags) !== rideableTags(b.r.ways[0].tags) && !footBeside(a.r, b.r))) continue;
      if (b.r.points.every(q => polylineDistance(a.r.points, q[0], q[1]) <= PORTAL_SANITY.slotParallelM)) { taken.add(b.i); others.push(b.r); }
    }
    out.push({ run: a.r, others });
  }
  // The input order (a slot's id and the plan's yields stay as before where nothing merged).
  return out.sort((x, y) => runs.indexOf(x.run) - runs.indexOf(y.run));
}

/**
 * Portal sanity: a closed portal (a dark mouth under a headwall) stays only where a tunnel-tagged way lies within
 * PORTAL_SANITY.mouthTunnelM ahead of it and both sides of the strip are bounded near it (a wall, a merged gap or a
 * median within mouthWallStations). Otherwise the mouth goes and the strip's end stays open. Returns the mouths dropped.
 */
export function saneMouths(cuts: Cut[], ways: readonly CutWay[]): number {
  const tunnels = ways.filter(w => w.tunnel);
  let dropped = 0;
  for (const c of cuts) {
    const keep = c.portals.filter(p => {
      if (p.open) return true;
      const ahead = tunnels.some(w => {
        for (let m = 0; m <= PORTAL_SANITY.mouthTunnelM; m += 1) if (polylineDistance(w.points, c.x[p.at] + p.dir[0] * m, c.y[p.at] + p.dir[1] * m) < Math.max(2, w.half)) return true;
        return false;
      });
      const bounded = (sg: 1 | -1) => {
        const wall = sg > 0 ? c.wallL : c.wallR, gap = sg > 0 ? c.gapL : c.gapR, med = sg > 0 ? c.medL : c.medR;
        for (let k = Math.max(0, p.at - PORTAL_SANITY.mouthWallStations); k <= Math.min(c.x.length - 1, p.at + PORTAL_SANITY.mouthWallStations); k++) if (wall[k] || gap?.[k] || med?.[k]) return true;
        return false;
      };
      return ahead && bounded(1) && bounded(-1);
    });
    if (keep.length !== c.portals.length) { dropped += c.portals.length - keep.length; c.portals = keep; c.bbox = cutBox(c); }
  }
  return dropped;
}

/** Slot cuts for non-tunnel roads passing under a railway embankment whose DTM relief spikes >=2 m over both sides. */
function railUnderpassCuts(ways: readonly CutWay[], rails: readonly (readonly Vec2[])[], ground: HeightFn, within: (p: Vec2) => boolean, existing: readonly Cut[]): Cut[] {
  const out: Cut[] = [];
  const crossPt = (a: Vec2, b: Vec2, c: Vec2, d: Vec2): number | null => {
    const rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1], den = rx * sy - ry * sx;
    if (Math.abs(den) < 1e-12) return null;
    const qx = c[0] - a[0], qy = c[1] - a[1], t = (qx * sy - qy * sx) / den, u = (qx * ry - qy * rx) / den;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : null;
  };
  // Boxes with a hair of room: a segment pair whose boxes are apart cannot cross (each way met every rail segment of the
  // 3×3 before, a fifth of a cell's build).
  const boxOf = (pts: readonly Vec2[]) => pts.reduce((b, [x, y]) => [Math.min(b[0], x - 1e-3), Math.min(b[1], y - 1e-3), Math.max(b[2], x + 1e-3), Math.max(b[3], y + 1e-3)], [Infinity, Infinity, -Infinity, -Infinity]);
  const apart = (a: readonly number[], b: readonly number[]) => a[2] < b[0] || b[2] < a[0] || a[3] < b[1] || b[3] < a[1];
  const lines = rails.map(r => ({ box: boxOf(r), segs: r.slice(1).map((d, j) => ({ c: r[j], d, box: boxOf([r[j], d]) })) }));
  for (const w of ways) {
    if (w.tunnel || !rideableTags(w.tags) || existing.some(c => c.way === w.id)) continue;
    const wayBox = boxOf(w.points), near = lines.filter(l => !apart(wayBox, l.box)).flatMap(l => l.segs.filter(q => !apart(wayBox, q.box)));
    if (!near.length) continue;
    const hits: { s: number; p: Vec2 }[] = [];
    let sAcc = 0;
    for (let i = 0; i + 1 < w.points.length; i++) {
      const a = w.points[i], b = w.points[i + 1], segL = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (const q of near) {
        const t = crossPt(a, b, q.c, q.d);
        if (t === null) continue;
        const p: Vec2 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        if (!within(p)) continue;
        const s = sAcc + segL * t;
        if (!hits.some(h => Math.abs(h.s - s) < 30)) hits.push({ s, p });
      }
      sAcc += segL;
    }
    if (!hits.length) continue;
    const st = stationsAlong(w.points, STATION_M);
    for (const h of hits) {
      const gx = ground(h.p[0], h.p[1]);
      const before = st.s.map((s, idx) => ({ s, idx, z: ground(st.p[idx][0], st.p[idx][1]) })).filter(q => q.s >= h.s - 45 && q.s <= h.s - 4);
      const after = st.s.map((s, idx) => ({ s, idx, z: ground(st.p[idx][0], st.p[idx][1]) })).filter(q => q.s >= h.s + 4 && q.s <= h.s + 45);
      if (!before.length || !after.length) continue;
      let minB = Infinity, iB = before[0].idx, minA = Infinity, iA = after[0].idx;
      for (const q of before) if (q.z < minB) { minB = q.z; iB = q.idx; }
      for (const q of after) if (q.z < minA) { minA = q.z; iA = q.idx; }
      if (gx - minB < 2.0 || gx - minA < 2.0 || Math.abs(minB - minA) > 2.5) continue;
      // Trim outward ends to where ground first drops within 0.4 m of each side's low floor (+2 m margin).
      let startIdx = iB, endIdx = iA;
      for (let k = before.length - 1; k >= 0; k--) if (before[k].z <= minB + 0.4) { startIdx = Math.max(0, before[k].idx - 1); break; }
      for (let k = 0; k < after.length; k++) if (after[k].z <= minA + 0.4) { endIdx = Math.min(st.p.length - 1, after[k].idx + 1); break; }
      if (endIdx - startIdx < 2) continue;
      const pSub = st.p.slice(startIdx, endIdx + 1), tSub = st.t.slice(startIdx, endIdx + 1);
      const s0 = st.s[startIdx], sSub = st.s.slice(startIdx, endIdx + 1).map(s => s - s0), L = sSub[sSub.length - 1] || 1;
      const za = ground(pSub[0][0], pSub[0][1]), zb = ground(pSub[pSub.length - 1][0], pSub[pSub.length - 1][1]);
      const floor = sSub.map(s => za + (zb - za) * (s / L));
      const half = Math.max(w.half + 3.5, 6.5);
      const sides: [SideScan | null, SideScan | null][] = pSub.map((p, i) => {
        const nx = -tSub[i][1], ny = tSub[i][0];
        const side = (sg: number): SideScan => {
          const rim = median([1, 1.5, 2, 3].map(d => ground(p[0] + nx * sg * (half + d), p[1] + ny * sg * (half + d))));
          return { reach: half, wall: true, rim: Math.max(rim, floor[i]), depth: Math.max(0, rim - floor[i]) };
        };
        return [side(1), side(-1)];
      });
      const cut = buildCut(`underpass:${w.id}:${Math.round(h.s)}`, 'slot', motorOnlyTags(w.tags), pSub, sSub, floor, sides, half);
      cut.floor = floor; cut.left = cut.left.map(() => half); cut.right = cut.right.map(() => half);
      for (const [at, sg] of [[0, 1], [pSub.length - 1, -1]] as const) {
        const d: Vec2 = [tSub[at][0] * sg, tSub[at][1] * sg];
        const top = median([2, 3, 4, 5].map(m => ground(pSub[at][0] + d[0] * m, pSub[at][1] + d[1] * m)));
        if (top - floor[at] >= SLOT_PORTAL_MIN_M) cut.portals.push({ at, dir: d, top, open: true });
      }
      out.push(cut);
    }
  }
  return out;
}

/**
 * Plan every cut around a set of portals. `ways` are the candidate roads of the neighbourhood (cutWays), `ground` the
 * raw relief (no cuts). Ramps: the open ways at each portal and the tunnel ways themselves (open in the DTM where a
 * louvred roof lets it see the road) are scanned, then every candidate road near a found cut, three rounds at most;
 * `skip` holds way ids scanned by an earlier plan (each way is scanned once). Slots: rideable tunnel runs (slotCut).
 * Motor-only tunnels get a portal where a ramp cut ends against the tunnel's roof.
 */
export function planCuts(ways: readonly CutWay[], ground: HeightFn, within: (p: Vec2) => boolean, skip: Set<number> = new Set(), box?: readonly [number, number, number, number], opts?: PlanOptions): Cut[] {
  const steps = planCutsSteps(ways, ground, within, skip, box, opts);
  for (;;) { const r = steps.next(); if (r.done) return r.value; }
}

/**
 * planCuts as steps: the same plan, pausing (a bare `yield`) after each way scanned and each piece finished, so the
 * page can end its task there (groundStore planCutsFor, #129: one plan was a 60-120 ms task while riding). Drained
 * without pausing it is planCuts; the caller keeps `ways`, `ground` and `skip` unchanged until it finishes.
 */
export function* planCutsSteps(ways: readonly CutWay[], ground: HeightFn, within: (p: Vec2) => boolean, skip: Set<number> = new Set(), box?: readonly [number, number, number, number], opts?: PlanOptions): Generator<void, Cut[], void> {
  const portals = findPortals(ways).filter(p => within(p.at));
  const cuts: Cut[] = [];
  // Only stations within RAMP_REACH_M of one of these portals are scanned: a ramp is never longer, and a long trunk
  // way through the neighbourhood is not scanned end to end.
  const nearPortal = (q: Vec2) => portals.some(p => (q[0] - p.at[0]) ** 2 + (q[1] - p.at[1]) ** 2 <= RAMP_REACH_M * RAMP_REACH_M);
  // A road the rider may take is scanned only near a portal (a cycle or street underpass's ramp is short; farther on, a
  // path at the foot of a dike or a rail embankment has a "wall" on one side: Westerpark, 2026-10-30).
  const nearPortalRide = (q: Vec2) => portals.some(p => (q[0] - p.at[0]) ** 2 + (q[1] - p.at[1]) ** 2 <= RIDE_RAMP_REACH_M * RIDE_RAMP_REACH_M);
  const motorAt = (w: CutWay) => motorOnlyTags(w.tags);
  // Seeds: ways with a vertex at a portal, and the tunnel ways themselves.
  const keys = new Set(portals.map(p => pkey(p.at)));
  let queue = ways.filter(w => !skip.has(w.id) && (w.points.some(p => keys.has(pkey(p)))));
  for (let round = 0; round < 4 && queue.length; round++) {
    const found: Cut[] = [];
    for (const w of queue) {
      if (skip.has(w.id)) continue;
      skip.add(w.id);
      // A tunnel way is scanned only near its own portals (a run on it must start at one: TUNNEL_SCAN_M covers the
      // longest louvred open stretch, Piet Hein east).
      const own = w.tunnel ? portals.filter(p => p.tunnel.id === w.id) : [];
      const reach = w.tunnel ? (q: Vec2) => own.some(p => (q[0] - p.at[0]) ** 2 + (q[1] - p.at[1]) ** 2 <= TUNNEL_SCAN_M * TUNNEL_SCAN_M) : motorAt(w) ? nearPortal : nearPortalRide;
      const scanned = yield* (opts?.fine ? scanWaySteps : scanWayAll)(w, ground, ways, motorAt(w) || (w.tunnel && portals.some(p => p.tunnel.id === w.id && p.motor)), box, reach, opts?.rampGaps || opts?.portalSanity ? { ...(opts?.rampGaps ? { rampGaps: true } : {}), ...(opts?.portalSanity ? { bothSides: true } : {}) } : undefined);
      // On a tunnel way only the part the DTM sees open (a louvred roof) continues a ramp: a run that starts at one of
      // its portals, on the floor of the open road just outside (within TUNNEL_FLOOR_TOL_M). Elsewhere the DTM over a
      // tunnel is the ground over it (a quay, a plaza, NEMO's stairs), and stays.
      found.push(...(w.tunnel ? scanned.filter(c => portals.some(p => {
        if (p.tunnel.id !== w.id) return false;
        const open = ground(p.at[0] - p.dir[0] * 4, p.at[1] - p.dir[1] * 4);
        // Every station stays on (or under) the open road's level: a run climbing onto the embankment over the tunnel is its roof.
        return [0, c.x.length - 1].some(e => Math.hypot(c.x[e] - p.at[0], c.y[e] - p.at[1]) < 3 && Math.abs(c.floor[e] - open) < TUNNEL_FLOOR_TOL_M)
          && c.floor.every(f => f <= open + TUNNEL_FLOOR_TOL_M);
      })) : scanned));
      yield;
    }
    cuts.push(...found);
    // Next round: candidate roads with a vertex on a found cut's strip (a neighbouring carriageway, a slip road
    // merging into the ramp) or at its ends (the way continuing past a junction).
    queue = found.length ? ways.filter(w => !skip.has(w.id) && found.some(c => w.points.some(p => {
      if (p[0] < c.bbox[0] || p[0] > c.bbox[2] || p[1] < c.bbox[1] || p[1] > c.bbox[3]) return false;
      const h = locateCut(c, p[0], p[1]);
      return !!h && h.s >= -1 && h.s <= c.s[c.s.length - 1] + 1 && h.lateral <= h.left + 1 && h.lateral >= -h.right - 1;
    }))) : [];
    yield;
  }
  // A street crossing the strip at the land's level (not a bridge, not in a cut itself) passes over the ramp: the strip
  // breaks under it (the ground under a road over a sunken trunk is the DTM's view under its deck, Prins Hendrikkade).
  const cutIds = new Set(cuts.map(c => c.way));
  const pieces: ReturnType<typeof splitAtCrossings> = [];
  for (const c of cuts) { pieces.push(...splitAtCrossings(c, ways.filter(w => !w.tunnel && !cutIds.has(w.id)))); yield; }
  // Portals: a motor tunnel's portal (or the end of its DTM-open part) where a ramp cut ends against the roof, and
  // a motor ramp's end under a crossing street.
  for (const { cut: c, crossed } of pieces) {
    if (c.kind !== 'ramp') continue;
    for (const at of [0, c.x.length - 1]) {
      const k = at === 0 ? 1 : at - 1, dx = c.x[at] - c.x[k], dy = c.y[at] - c.y[k], l = Math.hypot(dx, dy) || 1, d: Vec2 = [dx / l, dy / l];
      // The motor tunnel just beyond the end, or (a covered span: the ramp runs on under a deck or a station roof that
      // the DTM measures as ground) its portal up to COVER_REACH_M beyond, the relief stepping up at the end.
      const tunnelAt = (m: number) => { const q: Vec2 = [c.x[at] + d[0] * m, c.y[at] + d[1] * m]; return ways.find(w => w.tunnel && motorOnlyTags(w.tags) && polylineDistance(w.points, q[0], q[1]) < Math.max(2, w.half)); };
      let tunnel = tunnelAt(4), coverM = 0;
      for (let m = 8; !tunnel && c.motor && m <= COVER_REACH_M; m += 4) { tunnel = tunnelAt(m); if (tunnel) coverM = m; }
      const under = crossed[at === 0 ? 0 : 1];
      if (!tunnel && !(under && c.motor)) continue;
      // The ramp runs on past this end as another cut (OSM splits a ramp's way short of the mouth): the mouth is that
      // cut's, not a headwall over the open trench here (eaf0aa, the Spaarndammertunnel: way 852161466 ends 15 m short
      // of the portal and 751641351 carries the ramp on; the covered-span search put a second headwall across the trench).
      if (!under && rampContinues(pieces.map(p => p.cut), c, at, d)) continue;
      const ahead = (m: number) => ground(c.x[at] + d[0] * m, c.y[at] + d[1] * m);
      let top = under ? Math.max(c.rimL[at], c.rimR[at]) : coverM ? NaN : median([3, 4, 5, 6].map(ahead));
      // The roof further on: a sun screen or truss over the carriageway (Piet Hein east: OSM's tunnel starts 10 m
      // before the DTM's roof edge) or a covered span: the mouth stands at the cut's end at the level of the roof
      // where the relief first steps up within COVER_REACH_M.
      if (!under && !(top - c.floor[at] > 2.5)) {
        for (let m = 4; m <= COVER_REACH_M; m += 2) if (ahead(m) - c.floor[at] > 2.5) { top = Math.max(...[0, 2, 4, 6, 8].map(k => ahead(m + k))); break; }
      }
      if (!(top - c.floor[at] > 2.5)) continue;
      // #269: the DTM drops the deck over a covered span, so the relief past the mouth climbs back to the street over
      // 10-18 m and the top measured 3-6 m ahead sits in that smear (the IJ-tunnel's mouths at Prins Hendrikkade: +2.6 m
      // where the street stands +4.7 m over the floor). The top is the plateau within COVER_LID_MAX_M (raised at most
      // COVER_TOP_RAISE_MAX_M) and the lid runs on to where the relief reaches it.
      let lid: number | undefined;
      if (opts?.portalEnds && !coverM) {
        const prof = Array.from({ length: COVER_LID_MAX_M }, (_, k) => ahead(k + 1));
        const plateau = Math.max(...prof.slice(2).map((_, k) => median(prof.slice(k + 2, k + 5))));
        if (plateau > top) top = Math.min(plateau, top + COVER_TOP_RAISE_MAX_M);
        const reach = prof.findIndex(z => z >= top - 0.3);
        lid = Math.max(LID_M, Math.min(COVER_LID_MAX_M, (reach < 0 ? COVER_LID_MAX_M : reach + 1) + 2));
      }
      c.portals.push({ at, dir: d, top, ...(lid !== undefined && lid > LID_M ? { lid } : {}) });
      // The box reaches over the lid (cutBox): the surface indexes the cut by it.
      if (lid !== undefined && lid > LID_M) c.bbox = cutBox(c);
      c.motor = true;
    }
    yield;
  }
  cuts.length = 0;
  cuts.push(...pieces.map(p => p.cut).filter(c => c.s[c.s.length - 1] >= 4));
  // Slots. Portal sanity: parallel runs within SLOT_PARALLEL_M are one slot, on the widest run's axis.
  const runs = tunnelRuns(ways), groups = opts?.portalSanity ? parallelRuns(runs) : runs.map(r => ({ run: r, others: [] as typeof runs }));
  for (const { run, others } of groups) {
    if ([run, ...others].some(r => r.ways.some(w => skip.has(-w.id))) || ![run, ...others].some(r => r.points.some(within))) continue;
    const slot = slotCut(run, ground, opts?.portalSanity ? { cover: others, median: true, ...(opts.floored ? { floored: opts.floored } : {}), ...(opts.over ? { over: opts.over } : {}) } : undefined);
    for (const r of [run, ...others]) for (const w of r.ways) skip.add(-w.id);
    if (slot) cuts.push(slot);
    yield;
  }
  if (opts?.rails?.length) cuts.push(...railUnderpassCuts(ways, opts.rails, ground, within, cuts));
  if (opts?.fine) yield;
  mergeNeighbours(cuts, ground);
  if (opts?.fine) yield;
  // Only one that stands alone: before the merge a real trench beside a lower one looks the same.
  const alone = (c: Cut) => c.kind === 'ramp' && !c.portals.length && !c.gapL?.some(g => g > 0) && !c.gapR?.some(g => g > 0);
  for (let i = cuts.length - 1; i >= 0; i--) if (alone(cuts[i]) && onBank(cuts[i], ground)) cuts.splice(i, 1);
  if (opts?.portalSanity) saneMouths(cuts, ways);
  return cuts;
}

/** Two cut ends this close (metres) are one ramp carried on (rampContinues). */
export const RAMP_CHAIN_M = 1.5;

/**
 * Another cut carries the ramp on past `c`'s end `at` (direction `d`, into the tunnel): one of its ends lies within
 * RAMP_CHAIN_M of this end and the cut runs on from there along `d` (its far end at least 2 m ahead).
 */
export function rampContinues(cuts: readonly Cut[], c: Cut, at: number, d: Vec2): boolean {
  const ex = c.x[at], ey = c.y[at];
  return cuts.some(o => {
    if (o === c) return false;
    const n = o.x.length;
    for (const [e, f] of [[0, n - 1], [n - 1, 0]] as const) {
      if (Math.hypot(o.x[e] - ex, o.y[e] - ey) > RAMP_CHAIN_M) continue;
      if ((o.x[f] - ex) * d[0] + (o.y[f] - ey) * d[1] >= 2) return true;
    }
    return false;
  });
}

/** Ground between two cuts this far below both their floors, metres, is a road of its own. */
const MERGE_DIP_M = 0.8, LOW_RIM_M = 0.5;
/**
 * Cuts side by side (two carriageways of one ramp, a road tunnel beside its cycle tunnel) are one trench: across each
 * side, the nearest other strip within MERGE_GAP_M whose floor agrees within MERGE_FLOOR_M, over relief standing at
 * most MERGE_BERM_M above the floors (a median island, a barrier: the DTM measures them, and they drew a ridge between
 * the carriageways), merges with it. The wall on that side goes, and the gap is recorded (gapL/gapR, the neighbour's
 * floor nfL/nfR) so the relief there lies on the floors (cutRelief). Single stations are smoothed out of either state.
 * `ground` is the raw relief. Returns the stations merged.
 */
export function mergeNeighbours(cuts: readonly Cut[], ground?: HeightFn): number {
  let merged = 0;
  for (const c of cuts) {
    const G = MERGE_WIDE_GAP_M, n = c.x.length, others = cuts.filter(o => o !== c && o.bbox[0] <= c.bbox[2] + G && o.bbox[2] >= c.bbox[0] - G && o.bbox[1] <= c.bbox[3] + G && o.bbox[3] >= c.bbox[1] - G);
    c.gapL = new Array(n).fill(0); c.gapR = new Array(n).fill(0); c.nfL = c.floor.slice(); c.nfR = c.floor.slice();
    c.medL = new Array(n).fill(0); c.medR = new Array(n).fill(0);
    if (!others.length) continue;
    for (const sg of [1, -1] as const) {
      const gap = sg > 0 ? c.gapL : c.gapR, nf = sg > 0 ? c.nfL : c.nfR, med = sg > 0 ? c.medL : c.medR, lower = new Uint8Array(n);
      for (let i = 0; i < n; i++) {
        const [nx, ny] = normalAt(c, i), r = sg > 0 ? c.left[i] : c.right[i];
        for (let d = 0.25; d <= MERGE_WIDE_GAP_M; d += 0.5) {
          const px = c.x[i] + nx * sg * (r + d), py = c.y[i] + ny * sg * (r + d);
          let hit: CutHit | null = null;
          for (const o of others) {
            if (px < o.bbox[0] || px > o.bbox[2] || py < o.bbox[1] || py > o.bbox[3]) continue;
            const h = locateCut(o, px, py);
            if (h && insideCut(o, h)) { hit = h; break; }
          }
          if (!hit) continue;
          if (Math.abs(hit.floor - c.floor[i]) > MERGE_FLOOR_M) break;
          let rise = 0;
          if (ground) for (let e = 0.5; e < d; e += 1) rise = Math.max(rise, ground(c.x[i] + nx * sg * (r + e), c.y[i] + ny * sg * (r + e)) - Math.max(hit.floor, c.floor[i]));
          // A road between the two that lies deeper: no one trench. It was filled up to the cycle paths on both its sides (52.311088, 5.045567).
          let dip = 0;
          if (ground) for (let e = 0.5; e < d; e += 1) dip = Math.max(dip, Math.min(hit.floor, c.floor[i]) - ground(c.x[i] + nx * sg * (r + e), c.y[i] + ny * sg * (r + e)));
          if (dip > MERGE_DIP_M) { lower[i] = 1; break; }
          if (rise > (d > MERGE_GAP_M ? MERGE_FLAT_M : MERGE_BERM_M)) { if (d <= MERGE_GAP_M) med[i] = d; break; }
          gap[i] = Math.max(d, 0.01); nf[i] = hit.floor;
          break;
        }
      }
      // One station alone in either state follows its neighbours (a gap interpolated, a lone merge dropped).
      for (let i = 1; i + 1 < n; i++) {
        if (!gap[i] && gap[i - 1] && gap[i + 1]) { gap[i] = (gap[i - 1] + gap[i + 1]) / 2; nf[i] = (nf[i - 1] + nf[i + 1]) / 2; }
        else if (gap[i] && !gap[i - 1] && !gap[i + 1]) gap[i] = 0;
      }
      const wall = sg > 0 ? c.wallL : c.wallR, rim = sg > 0 ? c.rimL : c.rimR;
      for (let i = 0; i < n; i++) if (gap[i]) { wall[i] = 0; merged++; }
      // No wall stands towards the lower road either, where its top is the path itself: it held the road up as well. A station beside one goes with it.
      for (let i = 0; i < n; i++) if (!gap[i] && (lower[i] || lower[i - 1] || lower[i + 1]) && rim[i] - c.floor[i] < LOW_RIM_M) wall[i] = 0;
    }
    c.bbox = cutBox(c);
  }
  return merged;
}

// ------------------------------------------------------------------ queries

export interface CutHit {
  /** Station (metres along) and the segment's interpolation. */
  s: number; i: number; f: number;
  /** Signed lateral offset (+ left). */
  lateral: number;
  floor: number; left: number; right: number; rimL: number; rimR: number; wallL: number; wallR: number;
}

/** Nearest point of the cut's centreline to (x, y), with the interpolated cross-section there (null past either end). */
export function locateCut(c: Cut, x: number, y: number): CutHit | null {
  const n = c.x.length;
  let best = Infinity, bi = -1, bt = 0, side = 0;
  for (let i = 0; i + 1 < n; i++) {
    const ax = c.x[i], ay = c.y[i], dx = c.x[i + 1] - ax, dy = c.y[i + 1] - ay, l2 = dx * dx + dy * dy || 1e-9;
    const t = ((x - ax) * dx + (y - ay) * dy) / l2;
    const tc = Math.max(0, Math.min(1, t)), ex = x - ax - dx * tc, ey = y - ay - dy * tc, d2 = ex * ex + ey * ey;
    if (d2 < best) { best = d2; bi = i; bt = t; side = dx * ey - dy * ex; }
  }
  if (bi < 0) return null;
  const f = Math.max(0, Math.min(1, bt)), lerp = (a: number[]) => a[bi] + (a[bi + 1] - a[bi]) * f;
  const seg = Math.hypot(c.x[bi + 1] - c.x[bi], c.y[bi + 1] - c.y[bi]);
  // Past an end (only the end segments extrapolate): s outside [0, length].
  const s = c.s[bi] + seg * ((bi === 0 && bt < 0) || (bi === n - 2 && bt > 1) ? bt : f);
  return { s, i: bi, f, lateral: Math.sign(side) * Math.sqrt(best), floor: lerp(c.floor), left: lerp(c.left), right: lerp(c.right), rimL: lerp(c.rimL), rimR: lerp(c.rimR), wallL: lerp(c.wallL), wallR: lerp(c.wallR) };
}

/** Is a hit inside the strip (between its edges, within its stations)? */
export const insideCut = (c: Cut, h: CutHit): boolean => h.s >= 0 && h.s <= c.s[c.s.length - 1] && h.lateral <= h.left && h.lateral >= -h.right;

/** Does a hit's station lie under the cut's cover (Cut.cover), `pad` metres either way? */
export const coveredAt = (c: Cut, h: CutHit, pad = 0): boolean => !!c.cover && h.s >= c.s[c.cover.from] - pad && h.s <= c.s[c.cover.to] + pad;

/** Inside the strip where it is open to the sky (insideCut, off the cover): what the land's drape and the mask treat as the cut. */
export const openInCut = (c: Cut, h: CutHit): boolean => insideCut(c, h) && !coveredAt(c, h);

/** The unit direction along the cut at hit `h` (increasing s). */
export function cutDirAt(c: Cut, h: CutHit): Vec2 {
  const dx = c.x[h.i + 1] - c.x[h.i], dy = c.y[h.i + 1] - c.y[h.i], l = Math.hypot(dx, dy) || 1;
  return [dx / l, dy / l];
}

/**
 * Cover a slot between two portal points (crossings.ts, a record's `game.covered`): the stations nearest `ends` are
 * its portals, the top is the highest relief along the centreline between them (the DTM has no ground under the
 * deck and interpolates the void down to the portals' floors, so the highest sample is the street over it), the roof
 * the open lintel's clear height (SLOT_CLEAR_M, at most the top less 0.6 m of deck over the highest floor). Open
 * lintels at both ends face out of the passage; any other portal of the slot inside the cover goes. Null when the
 * ends fall on one station or leave under 1.5 m of headroom.
 */
export function coverSlot(c: Cut, ends: readonly [Vec2, Vec2], relief: HeightFn, minTop = -Infinity): Cut | null {
  if (c.kind !== 'slot' || c.x.length < 3) return null;
  const nearest = (p: Vec2) => { let k = 0; for (let i = 1; i < c.x.length; i++) if (Math.hypot(c.x[i] - p[0], c.y[i] - p[1]) < Math.hypot(c.x[k] - p[0], c.y[k] - p[1])) k = i; return k; };
  const a = Math.min(nearest(ends[0]), nearest(ends[1])), b = Math.max(nearest(ends[0]), nearest(ends[1]));
  if (b - a < 2) return null;
  // `minTop` (a passage record's street over it, passageCut): the DTM's void under a sunken road's deck interpolates
  // down toward the cutting's floor, so the highest relief along the centreline can lie under the street.
  let top = minTop, floorHi = -Infinity;
  for (let i = a; i <= b; i++) { top = Math.max(top, relief(c.x[i], c.y[i])); floorHi = Math.max(floorHi, c.floor[i]); }
  const clear = Math.min(SLOT_CLEAR_M, top - floorHi - 0.6);
  if (!(clear >= 1.5)) return null;
  const dirAt = (i: number): Vec2 => { const [nx, ny] = normalAt(c, i); return [ny, -nx]; };
  const da = dirAt(a), db = dirAt(b);
  const portals: CutPortal[] = [
    ...c.portals.filter(p => p.at < a || p.at > b),
    { at: a, dir: da, top, open: true },
    { at: b, dir: [-db[0], -db[1]] as Vec2, top, open: true },
  ].sort((p, q) => p.at - q.at);
  const out: Cut = { ...c, portals, cover: { from: a, to: b, top, clear } };
  out.bbox = cutBox(out);
  return out;
}

/** A passage slot's half-width at most, metres (a path and its footway beside it; never a whole square). */
export const PASSAGE_MAX_HALF_M = 8;
/**
 * A passage slot runs on this far past each portal, metres (SLOT_EXT_M for a tunnel-tagged slot): the street over a
 * passage, drawn as a way deck where OSM tags it a bridge, reaches past the roof's edge (IJdoornlaan over the
 * B. Merkelbachsingel: 7 m), and the floor eases to the relief over this run.
 */
export const PASSAGE_EXT_M = 10;

/**
 * A slot for a covered passage that no tunnel tag opens (crossings.ts `game.passage`, lane covered-passages
 * 2026-12-18): cycle and foot paths through a road embankment or under a sunken road's deck, which OSM maps as plain
 * ways (no tunnel=yes, so slotCut never sees them) and over which the rider climbed the DTM's smear of the street.
 * The strip follows `axis` between its nearest points to the two portals `ends`, PASSAGE_EXT_M on past each; `others`
 * (the parallel paths of the same passage) widen it to hold them. The floor is the line between the portal `levels`
 * (scene z; absent: the lower median of the relief at the portal and 3, 6, 9 m outside, as slotCut) and past each
 * portal it eases to the relief at the strip's end (a cutting's ramp or the embankment's smear), so the rider meets
 * the drawn ground with no step. No portals: coverSlot lays the roof and the open lintels. Null when the portals
 * lie under 4 m or over SLOT_MAX_M apart along the way.
 */
export function passageCut(axis: CutWay, others: readonly CutWay[], ends: readonly [Vec2, Vec2], ground: HeightFn, levels?: readonly [number, number]): Cut | null {
  const g = axis.points, cum = [0];
  for (let i = 1; i < g.length; i++) cum.push(cum[i - 1] + Math.hypot(g[i][0] - g[i - 1][0], g[i][1] - g[i - 1][1]));
  const sOf = (p: Vec2) => {
    let best = Infinity, s = 0;
    for (let i = 0; i + 1 < g.length; i++) {
      const [ax, ay] = g[i], dx = g[i + 1][0] - ax, dy = g[i + 1][1] - ay, l2 = dx * dx + dy * dy || 1e-9;
      const t = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / l2)), d = Math.hypot(ax + dx * t - p[0], ay + dy * t - p[1]);
      if (d < best) { best = d; s = cum[i] + Math.sqrt(l2) * t; }
    }
    return s;
  };
  // A point at station s, run on straight past the way's ends.
  const at = (s: number): Vec2 => {
    let i = 0;
    while (i + 2 < g.length && cum[i + 1] < s) i++;
    const a = g[i], b = g[i + 1], l = cum[i + 1] - cum[i] || 1e-9, f = (s - cum[i]) / l;
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  };
  let sa = sOf(ends[0]), sb = sOf(ends[1]), lv = levels;
  if (sb < sa) { [sa, sb] = [sb, sa]; lv = levels && [levels[1], levels[0]]; }
  const L = sb - sa;
  if (L < 4 || L > SLOT_MAX_M) return null;
  const s0 = sa - PASSAGE_EXT_M, s1 = sb + PASSAGE_EXT_M;
  const pts: Vec2[] = [at(s0), ...g.filter((_, i) => cum[i] > s0 + 0.5 && cum[i] < s1 - 0.5), at(s1)];
  const st = stationsAlong(pts, STATION_M), n = st.p.length;
  // Stations on the axis way's own s (the polyline may start before the way's first vertex).
  const ss = st.s.map(v => v + s0);
  const outward = (s: number, sg: number) => { const p = at(s), q = at(s + sg); const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / l, (q[1] - p[1]) / l] as Vec2; };
  const level = (s: number, sg: number) => { const p = at(s), d = outward(s, sg); return lowerMedian([0, 3, 6, 9].map(m => ground(p[0] + d[0] * m, p[1] + d[1] * m))); };
  const za = lv ? lv[0] : level(sa, -1), zb = lv ? lv[1] : level(sb, 1);
  if (!(za === za) || !(zb === zb)) return null;
  const g0 = Math.max(za, ground(st.p[0][0], st.p[0][1])), g1 = Math.max(zb, ground(st.p[n - 1][0], st.p[n - 1][1]));
  const floor = ss.map(s => s < sa ? za + (g0 - za) * Math.min(1, (sa - s) / PASSAGE_EXT_M) : s > sb ? zb + (g1 - zb) * Math.min(1, (s - sb) / PASSAGE_EXT_M) : za + (zb - za) * (s - sa) / (L || 1));
  // The other paths' points along the passage, off the axis, plus their own half-width.
  const run = st.p;
  let coverHalf = 0;
  for (const o of others) for (const q of o.points) { const s = sOf(q); if (s >= s0 && s <= s1) coverHalf = Math.max(coverHalf, polylineDistance(run, q[0], q[1]) + o.half); }
  const half = Math.min(PASSAGE_MAX_HALF_M, Math.max(SLOT_MIN_HALF_M, axis.half + SLOT_MARGIN_M, coverHalf + SLOT_MARGIN_M));
  const sides: [SideScan | null, SideScan | null][] = st.p.map((p, i) => {
    const nx = -st.t[i][1], ny = st.t[i][0];
    const side = (sg: number): SideScan => {
      const rim = median([1, 1.5, 2, 3].map(d => ground(p[0] + nx * sg * (half + d), p[1] + ny * sg * (half + d))));
      return { reach: half, wall: true, rim: Math.max(rim, floor[i]), depth: Math.max(0, rim - floor[i]) };
    };
    return [side(1), side(-1)];
  });
  const cut = buildCut(`passage:${axis.id}`, 'slot', false, st.p, st.s, floor, sides, half);
  cut.floor = floor; cut.left = cut.left.map(() => half); cut.right = cut.right.map(() => half);
  cut.bbox = cutBox(cut);
  return cut;
}

/** The offset across a cut's line of a point `past` metres beyond its end whose locateCut lateral (the distance to the end point, signed) is `lateral`. */
export const acrossPast = (lateral: number, past: number): number => (past > 0 ? Math.sign(lateral) * Math.sqrt(Math.max(0, lateral * lateral - past * past)) : lateral);

/**
 * The relief a cut implies at a point, or NaN where it says nothing: inside the strip the wall-top level of the
 * nearer side (the raw relief on a side without a wall); behind a wall, over DIP_M, at least its top; past a portal,
 * over LID_M, at least the headwall's top. `pad` (ground v2 G2c, groundV2Height.ts; default 0, the worker's): every bound
 * that much wider, so a baked vertex a few mm past the region's ring still reads the region's side.
 */
export function cutRelief(c: Cut, h: CutHit, raw: number, pad = 0): number {
  const end = c.s[c.s.length - 1];
  for (const p of c.portals) {
    if (p.open) continue;
    const past = p.at === 0 ? -h.s : h.s - end;
    // Past the end locateCut's lateral is the distance to the end point; a measured lid (#269) runs on far enough for
    // that to matter, so it takes the offset across the line instead.
    const lat = p.lid !== undefined ? acrossPast(h.lateral, past) : h.lateral;
    if (past >= -pad && past <= (p.lid ?? LID_M) + pad && lat <= h.left + DIP_M + pad && lat >= -h.right - DIP_M - pad) return Math.max(raw, p.top);
  }
  if (h.s < -pad || h.s > end + pad) return NaN;
  // Over a covered passage the embankment stays: the strip and DIP_M beside it at least the top.
  if (c.cover && coveredAt(c, h, pad) && h.lateral <= h.left + DIP_M + pad && h.lateral >= -h.right - DIP_M - pad) return Math.max(raw, c.cover.top);
  // A merged side: the strip's half and the gap to the neighbour lie on the floors (the neighbour's own cut answers
  // the same across the gap, so the median meets both).
  if (c.gapL && c.gapR && c.nfL && c.nfR) {
    const gl = (a: number[]) => a[h.i] + (a[h.i + 1] - a[h.i]) * h.f;
    const sideGap = h.lateral >= 0 ? gl(c.gapL) : gl(c.gapR), edge = h.lateral >= 0 ? h.left : h.right, off = Math.abs(h.lateral);
    if (sideGap > 0.005 && off <= edge + sideGap + pad) {
      if (off <= edge) return h.floor;
      const nf = h.lateral >= 0 ? gl(c.nfL) : gl(c.nfR);
      return h.floor + (nf - h.floor) * Math.min(1, (off - edge) / sideGap);
    }
  }
  if (h.lateral >= 0) {
    if (h.lateral <= h.left) return h.wallL >= 0.5 ? h.rimL : NaN;
    return h.wallL >= 0.5 && h.lateral <= h.left + DIP_M + pad ? Math.max(raw, h.rimL) : NaN;
  }
  if (-h.lateral <= h.right) return h.wallR >= 0.5 ? h.rimR : NaN;
  return h.wallR >= 0.5 && -h.lateral <= h.right + DIP_M + pad ? Math.max(raw, h.rimR) : NaN;
}

// ------------------------------------------------------------------ meshes

/** The strip's outline (left edge out, right edge back), for the cell's land mask. */
export function cutRing(c: Cut, i0 = 0, i1 = c.x.length - 1): Vec2[] {
  const left: Vec2[] = [], right: Vec2[] = [];
  for (let i = i0; i <= i1; i++) {
    const [nx, ny] = normalAt(c, i);
    left.push([c.x[i] + nx * c.left[i], c.y[i] + ny * c.left[i]]);
    right.push([c.x[i] - nx * c.right[i], c.y[i] - ny * c.right[i]]);
  }
  return [...left, ...right.reverse()];
}

/** The strip's outlines where it is open to the sky (cutRing, less a cover's stations): the land's mask and the portal clip. */
export function cutOpenRings(c: Cut): Vec2[][] {
  if (!c.cover) return [cutRing(c)];
  const out: Vec2[][] = [];
  if (c.cover.from >= 1) out.push(cutRing(c, 0, c.cover.from));
  if (c.cover.to <= c.x.length - 2) out.push(cutRing(c, c.cover.to, c.x.length - 1));
  return out;
}

/**
 * Where cutRelief answers, as rings (ground v2 G2c, groundConstraints.ts cutConstraints): the stations' band out to the
 * walls' DIP_M (the cover's too) or a merged side's gap (at least the strip), and past each closed portal its lid's
 * rectangle (lid metres along the end segment, DIP_M either side of the strip). An unmeasured lid answers within a
 * radius of the end point only; its rectangle's corners then read the raw relief, as outside.
 */
export function cutReliefRings(c: Cut): Vec2[][] {
  const n = c.x.length, left: Vec2[] = [], right: Vec2[] = [];
  const covered = (i: number) => !!c.cover && i >= c.cover.from && i <= c.cover.to;
  for (let i = 0; i < n; i++) {
    const [nx, ny] = normalAt(c, i);
    const wl = Math.max(c.left[i], c.left[i] + Math.max(c.wallL[i] >= 0.5 || covered(i) ? DIP_M : 0, (c.gapL?.[i] ?? 0) > 0.005 ? c.gapL![i] : 0));
    const wr = Math.max(c.right[i], c.right[i] + Math.max(c.wallR[i] >= 0.5 || covered(i) ? DIP_M : 0, (c.gapR?.[i] ?? 0) > 0.005 ? c.gapR![i] : 0));
    left.push([c.x[i] + nx * wl, c.y[i] + ny * wl]); right.push([c.x[i] - nx * wr, c.y[i] - ny * wr]);
  }
  const out: Vec2[][] = [[...left, ...right.reverse()]];
  for (const p of c.portals) {
    if (p.open || n < 2) continue;
    const i = p.at === 0 ? 0 : n - 1, j = p.at === 0 ? 1 : n - 2;
    const dx = c.x[i] - c.x[j], dy = c.y[i] - c.y[j], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
    // The cut's left normal (increasing s) at the end, and the lid's reach out past it.
    const [nx, ny] = normalAt(c, i), L = p.lid ?? LID_M, wl = c.left[i] + DIP_M, wr = c.right[i] + DIP_M;
    const a: Vec2 = [c.x[i] + nx * wl, c.y[i] + ny * wl], b: Vec2 = [c.x[i] - nx * wr, c.y[i] - ny * wr];
    out.push([a, [a[0] + ux * L, a[1] + uy * L], [b[0] + ux * L, b[1] + uy * L], b]);
  }
  return out;
}

/** The strip's outline under its cover (Cut.cover), or null: the roof's footprint over a covered passage. */
export function cutCoverRing(c: Cut): Vec2[] | null {
  return c.cover ? cutRing(c, c.cover.from, c.cover.to) : null;
}

/** Unit left normal at station i (mean of the adjacent segments' directions). */
function normalAt(c: Cut, i: number): Vec2 {
  const a = Math.max(0, i - 1), b = Math.min(c.x.length - 1, i + 1), dx = c.x[b] - c.x[a], dy = c.y[b] - c.y[a], l = Math.hypot(dx, dy) || 1;
  return [-dy / l, dx / l];
}

function quad(m: MeshArrays, p: [number, number, number][], toward: [number, number, number], colour: RGB | RGB[]): void {
  const ux = p[1][0] - p[0][0], uy = p[1][1] - p[0][1], uz = p[1][2] - p[0][2], vx = p[2][0] - p[0][0], vy = p[2][1] - p[0][1], vz = p[2][2] - p[0][2];
  const nrm = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], flip = nrm[0] * toward[0] + nrm[1] * toward[1] + nrm[2] * toward[2] < 0;
  const k = p.map((q, j) => vertex(m, q[0], q[1], q[2], Array.isArray(colour[0]) ? (colour as RGB[])[j] : (colour as RGB)));
  if (flip) m.indices.push(k[0], k[2], k[1], k[0], k[3], k[2]); else m.indices.push(k[0], k[1], k[2], k[0], k[2], k[3]);
}

/** The wall face's colour at height `z` over a wall from `foot` to `top`: stained at the foot, paler upward. */
function wallTint(z: number, foot: number, top: number): RGB {
  const C = TUNNEL_COLOURS, t = Math.max(0, Math.min(1, (z - foot) / Math.max(0.5, top - foot)));
  const u = Math.sqrt(t);
  return [0, 1, 2].map(k => C.wallFoot[k] + (C.wallTop[k] - C.wallFoot[k]) * u) as RGB;
}

/** A merged gap at least this wide (metres) is a verge and draws as grass; narrower, a barrier on the ground. */
export const MEDIAN_GRASS_MIN_M = 1.5;

/**
 * The cut's half of each merged gap (mergeNeighbours) at least MEDIAN_GRASS_MIN_M wide, as quads per segment whose
 * midpoint `owns` accepts: the verges between the carriageways of one trench (the IJ-tunnel's south ramp: grass
 * wedges tapering to the portal). The neighbour's cut draws the other half. The cell drapes them on the land, which
 * lies on the floors there (cutRelief).
 */
export function cutMedianQuads(c: Cut, owns: (x: number, y: number) => boolean): Vec2[][] {
  const out: Vec2[][] = [];
  if (!c.gapL || !c.gapR) return out;
  for (const sg of [1, -1] as const) {
    const gap = sg > 0 ? c.gapL : c.gapR, med = (sg > 0 ? c.medL : c.medR) ?? [], wall = sg > 0 ? c.wallL : c.wallR, reach = sg > 0 ? c.left : c.right;
    for (let i = 0; i + 1 < c.x.length; i++) {
      if (!owns((c.x[i] + c.x[i + 1]) / 2, (c.y[i] + c.y[i + 1]) / 2)) continue;
      const at = (k: number, extra: number): Vec2 => { const [nx, ny] = normalAt(c, k), r = reach[k] + extra; return [c.x[k] + nx * sg * r, c.y[k] + ny * sg * r]; };
      if (gap[i] >= MEDIAN_GRASS_MIN_M && gap[i + 1] >= MEDIAN_GRASS_MIN_M) out.push([at(i, 0), at(i + 1, 0), at(i + 1, gap[i + 1] / 2 + 0.05), at(i, gap[i] / 2 + 0.05)]);
      // A raised median between two walls: grass from behind this wall's parapet to the middle.
      else if (wall[i] && wall[i + 1] && Math.min(med[i] ?? 0, med[i + 1] ?? 0) / 2 - PARAPET_T >= MEDIAN_GRASS_MIN_M / 2) out.push([at(i, PARAPET_T), at(i + 1, PARAPET_T), at(i + 1, med[i + 1] / 2 + 0.05), at(i, med[i] / 2 + 0.05)]);
    }
  }
  return out;
}

export interface CutMeshes { walls: MeshArrays; floor: MeshArrays; /** The foot side's pavement (Cut.foot). */ foot: MeshArrays; walled: number; portals: number }

/**
 * A cut's geometry for one cell (`owns(x, y)`: the segment midpoints it draws): per walled side a concrete face from
 * under the floor to under the coping (stained at the foot, paler upward), a pale coping over the parapet with a lip
 * overhanging the trench (the edge reads as a line at chase distance), and the parapet's land face; a floor strip edge
 * to edge just under the bands; a portal where one was found: a motor tunnel's dark mouth under a concrete headwall,
 * or over a slot an open lintel. A portal on a merged side spans the gap to the neighbour's strip. Walls are
 * vertex-coloured (deckBody), the floor plain (asphalt).
 */
export function cutMeshes(c: Cut, owns: (x: number, y: number) => boolean): CutMeshes {
  const walls = emptyMesh(true), floor = emptyMesh(), foot = emptyMesh();
  const C = TUNNEL_COLOURS, n = c.x.length, parapet = PARAPET_M;
  let walled = 0;
  const edge = (i: number, sg: 1 | -1, extra = 0): Vec2 => { const [nx, ny] = normalAt(c, i), r = (sg > 0 ? c.left[i] : c.right[i]) + extra; return [c.x[i] + nx * sg * r, c.y[i] + ny * sg * r]; };
  const gapAt = (i: number, sg: 1 | -1) => ((sg > 0 ? c.gapL : c.gapR)?.[i] ?? 0);
  for (let i = 0; i + 1 < n; i++) {
    const mx = (c.x[i] + c.x[i + 1]) / 2, my = (c.y[i] + c.y[i + 1]) / 2;
    if (!owns(mx, my)) continue;
    // Floor: edge to edge at the floor (the bands' own lifts sit above it).
    // On the foot side it stops at the kerb: that pavement is its own floor.
    const raised = !!c.foot && c.s[i] >= c.foot.ext[0] - 0.1 && c.s[i + 1] <= c.s[n - 1] - c.foot.ext[1] + 0.1, stop = (j: number, sg: 1 | -1) => (c.foot?.side === sg ? edge(j, sg, c.foot.from + FOOT_KERB_M / 2 - (sg > 0 ? c.left : c.right)[j]) : edge(j, sg));
    const fl = [stop(i, 1), stop(i + 1, 1), stop(i + 1, -1), stop(i, -1)];
    const zf = [c.floor[i], c.floor[i + 1], c.floor[i + 1], c.floor[i]].map(z => z + FLOOR_LIFT_M);
    const k = fl.map((p, q) => vertex(floor, p[0], p[1], zf[q]));
    // Up-facing: left edge (a, b) then right edge (b', a'): a, b, b', a' runs clockwise from above when the left normal is left.
    floor.indices.push(k[0], k[2], k[1], k[0], k[3], k[2]);
    // Past the mouths the pavement lies level with the ride: its floor is paving too.
    if (c.foot && !raised) {
      const sg = c.foot.side, q = [stop(i, sg), stop(i + 1, sg), edge(i + 1, sg), edge(i, sg)].map((e, j) => vertex(foot, e[0], e[1], zf[j] - FLOOR_LIFT_M - 0.02)); // under the street's own layers
      if (sg > 0) foot.indices.push(q[0], q[1], q[2], q[0], q[2], q[3]); else foot.indices.push(q[0], q[2], q[1], q[0], q[3], q[2]);
    }
    if (raised && c.foot) {
      const sg = c.foot.side, reach = sg > 0 ? c.left : c.right, at = (j: number, o: number) => edge(j, sg, o - reach[j]), f0 = c.foot.from, f1 = f0 + FOOT_KERB_M;
      const za = c.floor[i] + FOOT_SIDE_M, zb = c.floor[i + 1] + FOOT_SIDE_M, a0 = at(i, f0), b0 = at(i + 1, f0), a1 = at(i, f1), b1 = at(i + 1, f1), a2 = edge(i, sg), b2 = edge(i + 1, sg), nm = normalAt(c, i);
      quad(walls, [[a0[0], a0[1], c.floor[i]], [b0[0], b0[1], c.floor[i + 1]], [b0[0], b0[1], zb], [a0[0], a0[1], za]], [-nm[0] * sg, -nm[1] * sg, 0], C.parapet);
      quad(walls, [[a0[0], a0[1], za], [b0[0], b0[1], zb], [b1[0], b1[1], zb], [a1[0], a1[1], za]], [0, 0, 1], C.parapet);
      const v = [[a1, za], [b1, zb], [b2, zb], [a2, za]].map(([p, z]) => vertex(foot, (p as Vec2)[0], (p as Vec2)[1], z as number));
      if (sg > 0) foot.indices.push(v[0], v[1], v[2], v[0], v[2], v[3]); else foot.indices.push(v[0], v[2], v[1], v[0], v[3], v[2]);
    }
    // Under a cover (Cut.cover): the side walls up to the roof and the roof's soffit, edge to edge; the land is the top.
    if (c.cover && i >= c.cover.from && i + 1 <= c.cover.to) {
      const cl = c.cover.clear, ra = c.floor[i] + cl, rb = c.floor[i + 1] + cl;
      for (const sg of [1, -1] as const) {
        const a = edge(i, sg), b = edge(i + 1, sg), into: [number, number, number] = [-(normalAt(c, i)[0]) * sg, -(normalAt(c, i)[1]) * sg, 0];
        const fa = c.floor[i] - 0.3, fb = c.floor[i + 1] - 0.3;
        quad(walls, [[a[0], a[1], fa], [b[0], b[1], fb], [b[0], b[1], rb], [a[0], a[1], ra]], into,
          [wallTint(fa, c.floor[i], ra), wallTint(fb, c.floor[i + 1], rb), wallTint(rb, c.floor[i + 1], rb), wallTint(ra, c.floor[i], ra)]);
        const wa = Math.max(SHADE_MIN_M, Math.min(SHADE_MAX_M, SHADE_PER_M * cl)), ag = edge(i, sg, -wa), bg = edge(i + 1, sg, -wa), za = c.floor[i] + SHADE_LIFT_M, zb = c.floor[i + 1] + SHADE_LIFT_M;
        quad(walls, [[ag[0], ag[1], za], [bg[0], bg[1], zb], [b[0], b[1], zb], [a[0], a[1], za]], [0, 0, 1], [C.shadeEdge, C.shadeEdge, C.shadeFoot, C.shadeFoot]);
        walled++;
      }
      const l0 = edge(i, 1, 0.05), l1 = edge(i + 1, 1, 0.05), r1 = edge(i + 1, -1, 0.05), r0 = edge(i, -1, 0.05);
      quad(walls, [[l0[0], l0[1], ra], [l1[0], l1[1], rb], [r1[0], r1[1], rb], [r0[0], r0[1], ra]], [0, 0, -1], C.soffit);
      continue;
    }
    for (const sg of [1, -1] as const) {
      const w = sg > 0 ? c.wallL : c.wallR, rim = sg > 0 ? c.rimL : c.rimR;
      if (!w[i] || !w[i + 1]) continue;
      if (rim[i] - c.floor[i] < 0.15 && rim[i + 1] - c.floor[i + 1] < 0.15) continue;
      const a = edge(i, sg), b = edge(i + 1, sg), into: [number, number, number] = [-(normalAt(c, i)[0]) * sg, -(normalAt(c, i)[1]) * sg, 0];
      // A passage with a foot side: its parapets rise with the wall under them, from nothing at the level street.
      const over = (j: number) => (c.foot ? parapet * Math.max(0, Math.min(1, (rim[j] - c.floor[j] - 0.15) / 0.85)) : parapet);
      const ta = rim[i] + over(i), tb = rim[i + 1] + over(i + 1), la = ta - COPING_LIP_M, lb = tb - COPING_LIP_M;
      const fa = c.floor[i] - 0.3, fb = c.floor[i + 1] - 0.3;
      // Face: from under the floor up to the coping's lip, stained at the foot.
      quad(walls, [[a[0], a[1], fa], [b[0], b[1], fb], [b[0], b[1], lb], [a[0], a[1], la]], into,
        c.foot?.side === sg && TILED.has(c.way) ? TILE : [wallTint(fa, c.floor[i], ta), wallTint(fb, c.floor[i + 1], tb), wallTint(lb, c.floor[i + 1], tb), wallTint(la, c.floor[i], ta)]);
      // The coping: a pale lip over the trench, its top across the parapet, and the parapet's land face.
      const ao = edge(i, sg, -COPING_OVER_M), bo = edge(i + 1, sg, -COPING_OVER_M);
      quad(walls, [[ao[0], ao[1], la], [bo[0], bo[1], lb], [bo[0], bo[1], tb], [ao[0], ao[1], ta]], into, C.coping);
      const a2 = edge(i, sg, PARAPET_T), b2 = edge(i + 1, sg, PARAPET_T);
      const am = edge(i, sg, 0.06), bm = edge(i + 1, sg, 0.06);
      quad(walls, [[ao[0], ao[1], ta], [bo[0], bo[1], tb], [bm[0], bm[1], tb], [am[0], am[1], ta]], [0, 0, 1], C.coping);
      quad(walls, [[am[0], am[1], ta], [bm[0], bm[1], tb], [b2[0], b2[1], tb], [a2[0], a2[1], ta]], [0, 0, 1], C.cap);
      quad(walls, [[a2[0], a2[1], ta], [b2[0], b2[1], tb], [b2[0], b2[1], rim[i + 1] - 0.4], [a2[0], a2[1], rim[i] - 0.4]], [-into[0], -into[1], 0], C.parapet);
      // The shade band: on the floor along the foot, over the carriageway's bands, as wide as a share of the depth.
      // A passage with a foot side is lit: its pavement gets none (on pale paving the band read as a hole along the wall), the ride a narrow one.
      if (c.foot?.side === sg) { walled++; continue; }
      const most = c.foot ? SHADE_MIN_M : SHADE_MAX_M;
      const wa = Math.max(SHADE_MIN_M, Math.min(most, SHADE_PER_M * (rim[i] - c.floor[i]))), wb = Math.max(SHADE_MIN_M, Math.min(most, SHADE_PER_M * (rim[i + 1] - c.floor[i + 1])));
      const ag = edge(i, sg, -wa), bg = edge(i + 1, sg, -wb), up = SHADE_LIFT_M, za = c.floor[i] + up, zb = c.floor[i + 1] + up;
      quad(walls, [[ag[0], ag[1], za], [bg[0], bg[1], zb], [b[0], b[1], zb], [a[0], a[1], za]], [0, 0, 1], [C.shadeEdge, C.shadeEdge, C.shadeFoot, C.shadeFoot]);
      walled++;
    }
  }
  let portals = 0;
  for (const p of c.portals) {
    const i = p.at;
    if (!owns(c.x[i], c.y[i])) continue;
    // Across a merged side the portal runs on over half the gap, and on a side shared with a neighbouring road (no
    // wall: the strip reaches that road's centreline) to the midpoint between the two; the neighbour's portal meets it
    // there (a headwall spanning the next carriageway drew staggered pieces beside the IJ-tunnel's mouths).
    const walledAt = (sg: 1 | -1) => !!(sg > 0 ? c.wallL : c.wallR)[i], reachAt = (sg: 1 | -1) => (sg > 0 ? c.left : c.right)[i];
    const reachOut = (sg: 1 | -1) => (gapAt(i, sg) > 0 ? gapAt(i, sg) / 2 + 0.05 : walledAt(sg) ? PARAPET_T : -reachAt(sg) / 2 + 0.05);
    const reachIn = (sg: 1 | -1) => (gapAt(i, sg) > 0 ? gapAt(i, sg) / 2 + 0.05 : walledAt(sg) ? 0 : -reachAt(sg) / 2 + 0.05);
    const l = edge(i, 1, reachOut(1)), r = edge(i, -1, reachOut(-1)), out: [number, number, number] = [-p.dir[0], -p.dir[1], 0];
    const f = c.floor[i];
    const atCover = !!c.cover && (i === c.cover.from || i === c.cover.to);
    const clear = atCover ? c.cover!.clear : p.open ? Math.min(SLOT_CLEAR_M, p.top - f - 0.6) : Math.min(PORTAL_CLEAR_M, p.top - f - 0.6);
    const top = Math.max(p.top, c.rimL[i], c.rimR[i]) + (p.open ? 0.4 : parapet);
    if (clear < 1.5) continue;
    const back = (q: Vec2, d: number): Vec2 => [q[0] + p.dir[0] * d, q[1] + p.dir[1] * d];
    if (!p.open) {
      // The mouth: a dark face a little inside the portal (the tunnel's interior), its soffit and reveals.
      const lm = edge(i, 1, reachIn(1)), rm = edge(i, -1, reachIn(-1));
      const li = back(lm, 0.6), ri = back(rm, 0.6);
      quad(walls, [[li[0], li[1], f - 0.3], [ri[0], ri[1], f - 0.3], [ri[0], ri[1], f + clear], [li[0], li[1], f + clear]], out, C.mouth);
      quad(walls, [[lm[0], lm[1], f + clear], [rm[0], rm[1], f + clear], [ri[0], ri[1], f + clear], [li[0], li[1], f + clear]], [0, 0, -1], C.mouth);
      for (const [q, qi, sg] of [[lm, li, 1], [rm, ri, -1]] as [Vec2, Vec2, number][]) {
        const nrm = normalAt(c, i);
        quad(walls, [[q[0], q[1], f - 0.3], [qi[0], qi[1], f - 0.3], [qi[0], qi[1], f + clear], [q[0], q[1], f + clear]], [-nrm[0] * sg, -nrm[1] * sg, 0], C.mouth);
      }
    }
    // The headwall over the mouth (or the lintel over a slot): its face, coping, back face and, over a slot, its soffit.
    const depth = p.open ? 0.7 : PARAPET_T;
    const lb = back(l, depth), rb = back(r, depth);
    quad(walls, [[l[0], l[1], f + clear], [r[0], r[1], f + clear], [r[0], r[1], top - COPING_LIP_M], [l[0], l[1], top - COPING_LIP_M]], out,
      [wallTint(f + clear, f, top), wallTint(f + clear, f, top), wallTint(top, f, top), wallTint(top, f, top)].map(t => t.map((v, k) => (v + C.headwall[k]) / 2) as RGB));
    quad(walls, [[l[0], l[1], top - COPING_LIP_M], [r[0], r[1], top - COPING_LIP_M], [r[0], r[1], top], [l[0], l[1], top]], out, C.coping);
    quad(walls, [[l[0], l[1], top], [r[0], r[1], top], [rb[0], rb[1], top], [lb[0], lb[1], top]], [0, 0, 1], C.coping);
    quad(walls, [[lb[0], lb[1], top], [rb[0], rb[1], top], [rb[0], rb[1], p.open ? f + clear : p.top - 0.4], [lb[0], lb[1], p.open ? f + clear : p.top - 0.4]], [p.dir[0], p.dir[1], 0], C.parapet);
    if (p.open) quad(walls, [[l[0], l[1], f + clear], [r[0], r[1], f + clear], [rb[0], rb[1], f + clear], [lb[0], lb[1], f + clear]], [0, 0, -1], C.headwall);
    portals++;
  }
  return { walls, floor, foot, walled, portals };
}

// ------------------------------------------------------------------ portal clip (engine round 5, R5-C2, issue #263)

/** A ground triangle spanning a wall line by more than this (metres of height) is clipped there. */
export const PORTAL_CLIP_SPAN_M = 0.3, FOOT_CLIP_SPAN_M = 0.12;
/** A vertex this far (metres) inside or outside a strip's edge counts as on that side; nearer is on the line. */
const PORTAL_CLIP_EPS_M = 0.05;
/** Lift kept over the side's level by a clipped piece, clamped (metres). */
const PORTAL_CLIP_LIFT_MAX_M = 0.5;
/** Within this of a strip's ends (metres) nothing is clipped: no wall closes the step there (a ramp's top, a portal). */
const PORTAL_CLIP_END_M = 3;

/**
 * Options of the portal clip. `ends` (lane #269, default on; off: `?portalEnds=0`, R5-C2's clip byte for byte): a
 * strip's end at a closed portal (a motor tunnel's mouth under its headwall) is a walled boundary like a side wall, and
 * the side walls clip right up to it. Ends without a mouth (a ramp's top at grade, a gap between two runs of one ramp)
 * stay open: nothing closes the step there (R5-C2's first try opened sky holes).
 */
export interface PortalClipOptions { ends?: boolean }

/** Has the cut a closed portal (a mouth under a headwall: cutMeshes draws it from below the floor to the lid) at station `at`? */
const mouthAt = (c: Cut, at: number): boolean => c.portals.some(p => p.at === at && !p.open);

/**
 * The lid past a mouth (#269): the headwall's top when (x, y) lies over a closed portal's tunnel within LID_M past
 * the end line (from `-on` metres before it, so a clipped piece's vertex on the line counts) and between the strip's
 * edges, else NaN. cutRelief lifts the ground there to the same top; the land grid smears it across the end line.
 */
export function mouthLid(cuts: readonly Cut[], x: number, y: number, on = PORTAL_CLIP_EPS_M): number {
  let top = NaN;
  for (const c of cuts) {
    if (!c.cover && !c.portals.some(p => !p.open)) continue;
    const [x0, y0, x1, y1] = c.bbox;
    if (x < x0 - COVER_LID_MAX_M - 30 || x > x1 + COVER_LID_MAX_M + 30 || y < y0 - COVER_LID_MAX_M - 30 || y > y1 + COVER_LID_MAX_M + 30) continue;
    const h = locateCut(c, x, y);
    if (!h) continue;
    // Over a covered passage (Cut.cover) the land lies at its top, as over a mouth's lid.
    if (c.cover && coveredAt(c, h, on) && h.lateral <= h.left + 0.05 && h.lateral >= -h.right - 0.05 && !(c.cover.top <= top)) top = c.cover.top;
    const len = c.s[c.s.length - 1];
    for (const p of c.portals) {
      if (p.open) continue;
      const past = p.at === 0 ? -h.s : h.s - len, lat = acrossPast(h.lateral, past);
      if (lat > h.left + 0.05 || lat < -h.right - 0.05) continue;
      if (past >= -on && past <= (p.lid ?? LID_M) && !(p.top <= top)) top = p.top;
    }
  }
  return top;
}

/** How far (x, y) lies inside the nearest strip among `cuts` (+ inside, − outside; −Infinity beyond every strip's ends) and that strip's floor. */
export function cutMargin(cuts: readonly Cut[], x: number, y: number, opts?: PortalClipOptions): { margin: number; floor: number; walled: boolean } {
  let best = -Infinity, floor = NaN, walled = false;
  const ends = opts?.ends === true;
  for (const c of cuts) {
    const [x0, y0, x1, y1] = c.bbox;
    if (x < x0 - 30 || x > x1 + 30 || y < y0 - 30 || y > y1 + 30) continue;
    const h = locateCut(c, x, y);
    const len = c.s[c.s.length - 1];
    if (!h || h.s < 0 || h.s > len) continue;
    const mL = h.left - h.lateral, mR = h.lateral + h.right;
    // A mouth end bounds the strip like a wall (#269): its distance counts toward the margin. A cover's portals
    // (Cut.cover) bound the open strip the same way, headwall over lintel; under the cover the point is outside it.
    let m0 = ends && mouthAt(c, 0) ? h.s : Infinity, m1 = ends && mouthAt(c, c.x.length - 1) ? len - h.s : Infinity;
    if (c.cover) {
      const sa = c.s[c.cover.from], sb = c.s[c.cover.to];
      if (h.s <= sa) m1 = Math.min(m1, sa - h.s);
      else if (h.s >= sb) m0 = Math.min(m0, h.s - sb);
      else m0 = -Math.min(h.s - sa, sb - h.s);
    }
    const m = Math.min(mL, mR, m0, m1);
    if (m > best) {
      best = m; floor = h.floor;
      if (m === m0 || m === m1) { walled = true; continue; }
      // The nearer edge stands as a wall there (cutMeshes draws it), away from the strip's open ends (up to a mouth: the
      // headwall closes the corner).
      const wall = mL <= mR ? h.wallL >= 0.5 && h.rimL - h.floor >= 0.15 : h.wallR >= 0.5 && h.rimR - h.floor >= 0.15;
      walled = wall && (h.s >= PORTAL_CLIP_END_M || m0 < Infinity) && (h.s <= len - PORTAL_CLIP_END_M || m1 < Infinity);
    }
  }
  return { margin: best, floor, walled };
}

export interface PortalClipStats { split: number; pieces: number; dropped: number; failed: number }

/**
 * Clip a ground mesh at the tunnel cuts' strip edges in vector form (the wall line): a triangle with vertices both
 * inside a strip and outside it whose height spans more than PORTAL_CLIP_SPAN_M (it hangs from the rim to the floor
 * across the wall: the pale shards over the IJ-tunnel ramp walls, user shot U3 2026-11-08) is replaced by its pieces
 * either side, each at its own side's level: inside at the strip's floor, outside at `outside(x, y)` (the land beside,
 * lifted to the wall top), each with the lift the triangle's own vertices on that side carried. `keepInside` false
 * drops the inside pieces (layers the land's cut mask discards there anyway: the land and the green fills). Vertical
 * triangles (kerb faces, no plan area) are left alone. `opts.ends` also clips across a mouth's end line and along the
 * walls up to it (#269). Returns a new mesh when anything changed, else `m` itself.
 */
export function clipMeshAtCuts(m: MeshArrays, cuts: readonly Cut[], outside: (x: number, y: number) => number, keepInside: boolean, stats?: PortalClipStats, opts?: PortalClipOptions): MeshArrays {
  if (!cuts.length || !m.indices.length) return m;
  // The ring's own box (a cut's bbox may be its centreline's: the strip reaches past it).
  const rings = cuts.flatMap(cutOpenRings).map(r => { return { ring: [r.map(q => [q[0], q[1]] as [number, number])] as Polygon, bbox: [Math.min(...r.map(q => q[0])), Math.min(...r.map(q => q[1])), Math.max(...r.map(q => q[0])), Math.max(...r.map(q => q[1]))] }; });
  // A foot side's bore is as wide as the street: its shallow ends (an ankle's depth) are cut at the wall too.
  const footCuts = cuts.filter(c => c.foot), nearFoot = (b: readonly number[]) => footCuts.some(c => b[0] <= c.bbox[2] && b[2] >= c.bbox[0] && b[1] <= c.bbox[3] && b[3] >= c.bbox[1]);
  const p = m.positions, keep: number[] = [], added: number[] = [];
  let out: MeshArrays | null = null;
  const st = stats ?? { split: 0, pieces: 0, dropped: 0, failed: 0 };
  const ends = opts?.ends === true;
  // The outside level: the land, and over a mouth's lid at least its top (the land grid smears the step across the end line).
  const outZ = ends ? (x: number, y: number) => { const z = outside(x, y), top = mouthLid(cuts, x, y); return top === top ? Math.max(z, top) : z; } : outside;
  for (let t = 0; t < m.indices.length; t += 3) {
    const v = [m.indices[t], m.indices[t + 1], m.indices[t + 2]];
    const xs = v.map(i => p[i * 3]), ys = v.map(i => p[i * 3 + 1]), zs = v.map(i => p[i * 3 + 2]);
    const span = Math.max(...zs) - Math.min(...zs);
    const area2 = Math.abs((xs[1] - xs[0]) * (ys[2] - ys[0]) - (ys[1] - ys[0]) * (xs[2] - xs[0]));
    if (area2 < 1e-4) { keep.push(...v); continue; }
    const tb = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    const local = rings.filter(r => !(r.bbox[2] < tb[0] || r.bbox[0] > tb[2] || r.bbox[3] < tb[1] || r.bbox[1] > tb[3])).map(r => r.ring);
    if (!local.length || (keepInside && span <= (footCuts.length && nearFoot(tb) ? FOOT_CLIP_SPAN_M : PORTAL_CLIP_SPAN_M))) { keep.push(...v); continue; }
    const side = v.map((_, j) => cutMargin(cuts, xs[j], ys[j], opts));
    const ins = side.filter(s => s.margin > PORTAL_CLIP_EPS_M).length, outs = side.filter(s => s.margin < -PORTAL_CLIP_EPS_M).length;
    // A !keepInside layer (land, park fills: masked out inside open tunnel slots anyway) whose triangle lies entirely
    // inside an open slot is dropped instead of hanging above the lowered road (Overschiestraat w7381205, w224504154).
    if (!keepInside && ins === 3 && !outs) { out ??= { positions: m.positions.slice(), uvs: m.uvs.slice(), indices: [], ...(m.colors ? { colors: m.colors.slice() } : {}) }; st.dropped++; continue; }
    // Only across a wall: an open side (a merged neighbour's strip, the ramp's top, a portal) has no face to close the step.
    // With `ends` (#269): a triangle whose outside vertices all lie over a mouth's lid crosses only the end line (the
    // headwall closes it), however near an open side its inside vertices are.
    const lid = ends ? v.map((_, j) => (side[j].margin < -PORTAL_CLIP_EPS_M ? mouthLid(cuts, xs[j], ys[j]) : NaN)) : null;
    const overLid = !!lid && side.every((q, j) => !(q.margin < -PORTAL_CLIP_EPS_M) || lid[j] === lid[j]);
    // A corner on the wall line itself belongs to the side the others lie on: the drape gave it the other side's level, and
    // the triangle stood up along the wall (the paving spikes at the Cuyperspassage's ends, 2026-12-23).
    if (keepInside && !ins !== !outs) {
      const wrong = v.map((_, j) => { if (Math.abs(side[j].margin) > PORTAL_CLIP_EPS_M || !side[j].walled) return NaN; const z = ins ? side[j].floor : outZ(xs[j], ys[j]); return Math.abs(zs[j] - z) > PORTAL_CLIP_LIFT_MAX_M && (ins ? zs[j] > z : zs[j] < z) ? z : NaN; });
      if (wrong.some(z => z === z)) {
        const lifts = v.flatMap((_, j) => (Math.abs(side[j].margin) > PORTAL_CLIP_EPS_M ? [zs[j] - (ins ? side[j].floor : outZ(xs[j], ys[j]))] : [])), lift = Math.max(0, Math.min(PORTAL_CLIP_LIFT_MAX_M, lifts.reduce((a, b) => a + b, 0) / lifts.length));
        out ??= { positions: m.positions.slice(), uvs: m.uvs.slice(), indices: [], ...(m.colors ? { colors: m.colors.slice() } : {}) };
        const o = out;
        added.push(...v.map((q, j) => (wrong[j] === wrong[j] ? vertex(o, xs[j], ys[j], wrong[j] + lift, m.colors ? [m.colors[q * 3], m.colors[q * 3 + 1], m.colors[q * 3 + 2]] : undefined) : q)));
        st.split++; st.pieces++;
        continue;
      }
    }
    if (!ins || !outs || (!overLid && side.some(q => !q.walled && Math.abs(q.margin) < 6))) { keep.push(...v); continue; }
    const tri: Polygon = [[[xs[0], ys[0]], [xs[1], ys[1]], [xs[2], ys[2]], [xs[0], ys[0]]]];
    let outer: MultiPolygon, inner: MultiPolygon;
    try { outer = polygonClipping.difference(tri, ...local); inner = keepInside ? polygonClipping.difference(tri, outer) : []; } catch { st.failed++; keep.push(...v); continue; }
    // The lift each side's own vertices carried over that side's level (a footway's 14 cm, a fill's few mm).
    const liftOf = (inside: boolean): number => {
      const l = v.flatMap((_, j) => (inside ? side[j].margin > PORTAL_CLIP_EPS_M : side[j].margin < -PORTAL_CLIP_EPS_M) ? [zs[j] - (inside ? side[j].floor : outZ(xs[j], ys[j]))] : []);
      const mean = l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0;
      return Math.max(0, Math.min(PORTAL_CLIP_LIFT_MAX_M, mean));
    };
    out ??= { positions: m.positions.slice(), uvs: m.uvs.slice(), indices: [], ...(m.colors ? { colors: m.colors.slice() } : {}) };
    const colour = m.colors ? [m.colors[v[0] * 3], m.colors[v[0] * 3 + 1], m.colors[v[0] * 3 + 2]] as [number, number, number] : undefined;
    const emit = (pieces: MultiPolygon, z: (x: number, y: number) => number) => {
      for (const poly of pieces) {
        const flat: number[] = [], holes: number[] = [];
        poly.forEach((r, k) => { if (k) holes.push(flat.length / 2); for (let q = 0; q + 1 < r.length; q++) flat.push(r[q][0], r[q][1]); });
        const tris = earcut(flat, holes.length ? holes : undefined);
        if (!tris.length) continue;
        const ids: number[] = [];
        for (let q = 0; q < flat.length; q += 2) ids.push(vertex(out!, flat[q], flat[q + 1], z(flat[q], flat[q + 1]), colour));
        // earcut keeps the input winding: the triangle's own (up-facing) winding is restored from its sign.
        const flip = ((xs[1] - xs[0]) * (ys[2] - ys[0]) - (ys[1] - ys[0]) * (xs[2] - xs[0])) < 0;
        for (let q = 0; q < tris.length; q += 3) {
          const a = ids[tris[q]], b = ids[tris[q + 1]], c = ids[tris[q + 2]];
          const ax = out!.positions[a * 3], ay = out!.positions[a * 3 + 1], cross = (out!.positions[b * 3] - ax) * (out!.positions[c * 3 + 1] - ay) - (out!.positions[b * 3 + 1] - ay) * (out!.positions[c * 3] - ax);
          if ((cross < 0) === flip) added.push(a, b, c); else added.push(a, c, b);
        }
        st.pieces++;
      }
    };
    const liftOut = liftOf(false), liftIn = liftOf(true);
    emit(outer, (x, y) => outZ(x, y) + liftOut);
    // An inside piece's vertex on the end line can fall just past the strip's last station (the ring's end and the
    // centreline's projection disagree by centimetres): with `ends` it takes the inside vertices' floor, not the lid.
    const insideFloor = ends ? side.filter(q => q.margin > PORTAL_CLIP_EPS_M).reduce((a, q, _, l) => a + q.floor / l.length, 0) : NaN;
    if (keepInside) emit(inner, (x, y) => { const s = cutMargin(cuts, x, y, opts); return (s.floor === s.floor ? s.floor : insideFloor === insideFloor ? insideFloor : outZ(x, y)) + liftIn; });
    else st.dropped++;
    st.split++;
  }
  if (!out) return m;
  out.indices = keep.concat(added);
  return out;
}
