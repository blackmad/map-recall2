// Rail bridge structure (pure, no DOM): what stands under and beside a rail deck (lane rail-look round 3, 2026-10-31).
//
// Before: a rail deck was a level slab 1.1 m deep with nothing under it (railTracks.ts railMeshes `slab`). The
// panoramas (data.amsterdam.nl 2025) show two families on the city's lines:
//
//   viaduct    over streets and land (the Amstel approach viaduct, the Droogbak passage, the Oostertoegang over the
//              Piet Heinkade): a concrete deck with a dark edge beam, a steel railing on its edge, carried on rows of
//              slender concrete columns under a crosshead every ~12-15 m
//   girder     over water (the Dijksgracht, the Weespertrekvaart, the Amstel): steel plate girders along both deck
//              edges, their top over the ballast (a through girder, the side the passenger sees), on concrete piers on
//              the banks
//
// Rules, city-wide:
//   - A pier stands only where the land under its whole footprint is land: never in water (a fairway or any canal),
//     never on a carriageway, cycle track or footway (`blocked`), never on another track at grade.
//   - Piers greedily as far apart as the type's span allows (RAIL_PIER_SPAN_M); where no land lies within the span
//     (a long water crossing), the girder spans to the next land.
//   - A pier needs at least MIN_CLEAR_M from the land to the soffit: where the deck runs on its embankment there is none.
//   - A span with water under it is a girder span (through plate girders replace the railing); otherwise viaduct.
//   - Far ring (LOD 1): piers as single walls, girders as plain plates, no railing posts.
//
// A side that shares its slab with a neighbouring track (a yard on one deck, railTracks RAIL_MERGE) has no railing
// and no girder on that side; each track draws the piers under its own half.

import { archRoomAt } from '../archRoomSpots.js';
import { box, face, type RGB } from './bridgeKit.js';
import { pointInRing } from './decks.js';
import { emptyMesh, type MeshArrays } from './drape.js';
import { decodeRoadLine, type RoadCell } from './roadCells.js';
import type { HeightFn, Vec2 } from './surface.js';

type V3 = [number, number, number];

/** One station across a bridge deck: centre, left unit normal (with its miter scale), the slab top, its edges' offsets. */
export interface RailDeckStation {
  p: Vec2;
  n: Vec2;
  /** Miter scale of the normal (railTracks vertexNormals' k). */
  k: number;
  /** Distance along the way, metres. */
  s: number;
  /** Slab top (under the ballast), soffit. */
  top: number;
  soffit: number;
  /** Slab edges: left (+n) and right (−n) offsets. */
  left: number;
  right: number;
  /** The side is shared with a neighbouring track's slab (no railing, no girder there). */
  sharedL: boolean;
  sharedR: boolean;
}

export type UnderKind = 'water' | 'road' | 'rail' | 'land';
export type RailBridgeStyle = 'concrete' | 'masonry';

export interface RailBridgeInput {
  /** One run of consecutive deck stations along a way. */
  stations: readonly RailDeckStation[];
  /** Which pieces (station i → i + 1) are the cell's own. */
  own: readonly boolean[];
  ground: HeightFn;
  /** What lies at (x, y) under the deck. */
  under: (x: number, y: number) => UnderKind;
  /** The surveyed roadway or cycle path lies here (roads-v1 polygons at ground level): it can run metres beside the mapped line `under` knows. Read for concrete piers only. */
  surveyed?: (x: number, y: number) => boolean;
  /** Open under-deck spaces including pedestrian building passages (e.g. Amstel Julianapassage): keeps concrete piers and tight edge beams clear while leaving masonry viaduct arcades (De Bogen) untouched. */
  openUnder?: (x: number, y: number) => boolean;
  far: boolean;
  /** Viaduct structural style over land/road (default 'concrete'). */
  style?: RailBridgeStyle;
}

export interface RailBridgeStats { runs: number; piers: number; girderMetres: number; viaductMetres: number; railingMetres: number; triangles: number; /** Girder-span piers drawn as columns for the headroom under them (PIER_WALL_UNDER_M). */ pierColumns: number; /** Masonry arch openings (vaults) drawn. */ arches: number }

/** Greatest distance between piers, metres: concrete viaduct (column rows), masonry brick arches, and girder spans. */
export const RAIL_PIER_SPAN_M = { viaduct: 14, masonry: 7.2, girder: 30 } as const;
/** Least land-to-soffit clearance for a pier, metres (less: the deck is on its embankment there). */
export const MIN_CLEAR_M = 1.2;
/** Pier footprint along the track (half), and the margin round it that must be clear land, metres. */
export const PIER = { halfLen: 0.45, masonryHalfLen: 0.62, margin: 0.6, column: 0.35, columnStep: 4.2, crosshead: 0.7, archDrop: 0.70, impostH: 0.25, retailGapOutM: 0.40 } as const;
/**
 * A girder span's pier is a wall across the deck (a bank pier) unless a street or path passes under the deck beside it
 * (within PIER_PASSAGE_M along the track) with this much headroom (metres, ground to soffit; check:viaducts'
 * clearance): there it is a row of columns under a crosshead, as on the viaducts. Lane ij-viaduct-notes-20261218: the
 * steel deck over the Westerdokskade stands on riveted columns either side of the cycle path (panorama
 * recording_2025-06-16_03-46-32_00369), and its pier wall stood as a blank wall beside the path.
 */
export const PIER_WALL_UNDER_M = 2.5;
export const PIER_PASSAGE_M = 3;
/** A street at a masonry deck's edge this far both ways along the track runs beside the viaduct, not under it (metres). */
export const PIER_ALONG_M = 7;
/** Through plate girder: its top over the slab top, its bottom under the soffit, its half thickness, metres. */
export const GIRDER = { rise: 1.25, drop: 0.45, half: 0.22 } as const;
/** Edge railing: height over the slab top, rail and post half sections, post step, metres. */
export const RAIL_RAILING = { height: 1.1, rail: 0.04, post: 0.04, postStep: 3.0, upstand: 0.3, masonryParapet: 0.45, copingH: 0.12 } as const;
/** sRGB 0..1: concrete piers, steel girders (the NS grey-green), the railing, the viaduct's edge beam, and masonry brick-arch tones. */
export const RAIL_BRIDGE_COLOURS = {
  pier: [0.64, 0.62, 0.58] as RGB,
  girder: [0.36, 0.42, 0.42] as RGB,
  railing: [0.3, 0.31, 0.31] as RGB,
  edge: [0.42, 0.42, 0.41] as RGB,
  brick: [0.46, 0.25, 0.20] as RGB,
  archTrim: [0.68, 0.65, 0.59] as RGB,
  archShadow: [0.22, 0.17, 0.16] as RGB,
  /** The arch's infill seen through its opening (the shops' glazed fronts and lunettes in De Bogen's bays). */
  archInfill: [0.16, 0.18, 0.19] as RGB,
};

/**
 * A masonry arch's vault (lane ij-viaduct-notes-20261218, David's ride: "empty block walls", arches drawn as a 0.7 m
 * band under the deck over blank brick). De Bogen's bays are round arches about 5 m wide springing near 2.5 m
 * (panorama recording_2025-07-03_04-36-25_01782): the rise is half the clear span, the springing at least
 * ARCH_SPRING_MIN_M over the ground, the crown ARCH_CROWN_M under the soffit.
 */
export const ARCH_SPRING_MIN_M = 1.5;
export const ARCH_CROWN_M = 0.15;
/** The vault's rise (metres) for a clear span under a crown at `crown` over ground `ground`: never under the old 0.7 m band. */
export function archRise(clear: number, crown: number, ground: number): number {
  return Math.max(PIER.archDrop, Math.min(clear / 2, crown - (ground + ARCH_SPRING_MIN_M)));
}

const lerp = (a: number, b: number, f: number) => a + (b - a) * f;

/** The station at distance `s` along the run (linear between stations). */
/**
 * Shade painted into the structure (David, 2026-12-18: "the viaduct really needs some shading/texture"): the sun and sky
 * light every flat grey face alike and nothing casts a contact shade, so a pier ran into the paving and the deck without an
 * edge. `foot`: a pier at the ground, easing to its own colour `footM` up; `head`: under the crosshead or the soffit; `under`:
 * an edge beam's or girder's lower edge against its `lip`; `panel`: how far one precast length differs from the next.
 */
export const RAIL_SHADE = { foot: 0.5, footM: 0.7, head: 0.68, under: 0.66, lip: 1.16, panel: 0.07 } as const;
const tone = (c: RGB, k: number): RGB => [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)];
/** One length's own tone (1 +- RAIL_SHADE.panel), the same wherever it is built: from its place. */
const panelTone = (p: Vec2): number => { const h = Math.sin(Math.round(p[0] * 2) * 12.9898 + Math.round(p[1] * 2) * 78.233) * 43758.5453; return 1 + RAIL_SHADE.panel * 2 * (h - Math.floor(h) - 0.5); };
/** A pier's shaft: a box in three bands (contact shade, its own colour, the shade under the deck); one band in the far ring. */
function shaft(m: MeshArrays, c: Vec2, u: Vec2, halfLen: number, halfWid: number, z0: number, z1: number, col: RGB, far = false): void {
  const foot = z0 + 0.3 + RAIL_SHADE.footM, head = z1 - 0.8; // z0 lies 0.3 m in the ground
  if (far || head <= foot) { box(m, c, u, halfLen, halfWid, z0, z1, col, false); return; }
  const v: Vec2 = [-u[1], u[0]], at3 = (a: number, b: number, z: number): V3 => [c[0] + u[0] * a + v[0] * b, c[1] + u[1] * a + v[1] * b, z], L = halfLen, W = halfWid;
  for (const [a, b, n] of [[[L, -W], [L, W], u], [[-L, -W], [-L, W], [-u[0], -u[1]]], [[-L, W], [L, W], v], [[-L, -W], [L, -W], [-v[0], -v[1]]]] as const)
    for (const [za, zb, ka, kb] of [[z0, foot, RAIL_SHADE.foot, 1], [foot, head, 1, 1], [head, z1, 1, RAIL_SHADE.head]] as const) {
      const ca = tone(col, ka), cb = tone(col, kb);
      face(m, [at3(a[0], a[1], za), at3(b[0], b[1], za), at3(b[0], b[1], zb), at3(a[0], a[1], zb)], [ca, ca, cb, cb], [n[0], n[1], 0]);
    }
}
function at(st: readonly RailDeckStation[], s: number): RailDeckStation {
  let i = 0;
  while (i + 2 < st.length && st[i + 1].s < s) i++;
  const a = st[i], b = st[Math.min(i + 1, st.length - 1)], f = b.s > a.s ? Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s))) : 0;
  const nx = lerp(a.n[0], b.n[0], f), ny = lerp(a.n[1], b.n[1], f), nl = Math.hypot(nx, ny) || 1;
  return { p: [lerp(a.p[0], b.p[0], f), lerp(a.p[1], b.p[1], f)], n: [nx / nl, ny / nl], k: lerp(a.k, b.k, f), s, top: lerp(a.top, b.top, f), soffit: lerp(a.soffit, b.soffit, f), left: lerp(a.left, b.left, f), right: lerp(a.right, b.right, f), sharedL: a.sharedL && b.sharedL, sharedR: a.sharedR && b.sharedR };
}

/**
 * Where piers may stand along a run: every `step` metres, the distance where the land under the pier's footprint
 * (both edges and the centre, ± its half length plus margin) is land and clear of the soffit by MIN_CLEAR_M. `clear`:
 * it is land right across too, by the survey as well, so no path runs between the edges and the centre (Ganzenhoef, 2026-12-19: a pillar stood
 * in the cycle path under the metro). A site that is not clear still serves, its columns on the path left out.
 */
export function pierSites(input: RailBridgeInput, step = 1): { s: number; ground: number; clear: boolean }[] {
  const st = input.stations, out: { s: number; ground: number; clear: boolean }[] = [];
  if (st.length < 2) return out;
  // A pavement beside a brick viaduct touches its edge for its whole length (Tussen de Bogen: 150 m without one pier). It runs
  // along the face, so the piers stand beside it; a street that crosses is met at the deck's middle as well.
  const runsAlong = (x: number, y: number, t: Vec2): boolean => [-PIER_ALONG_M, PIER_ALONG_M].every(o => input.under(x + t[0] * o, y + t[1] * o) === 'road');
  const s0 = st[0].s, s1 = st[st.length - 1].s;
  for (let s = s0 + PIER.halfLen + PIER.margin; s <= s1 - PIER.halfLen - PIER.margin + 1e-9; s += step) {
    const c = at(st, s), j = st.findIndex((q, i) => i + 1 < st.length && st[i + 1].s >= s);
    const t: Vec2 = j >= 0 ? (() => { const a = st[j].p, b = st[j + 1].p, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l] as Vec2; })() : [-c.n[1], c.n[0]];
    let ok = true, low = Infinity;
    for (const along of [-(PIER.halfLen + PIER.margin), 0, PIER.halfLen + PIER.margin]) {
      for (const off of [c.left - 0.3, 0, -(c.right - 0.3)]) {
        const x = c.p[0] + c.n[0] * off * c.k + t[0] * along, y = c.p[1] + c.n[1] * off * c.k + t[1] * along;
        const kind = input.under(x, y);
        if (kind !== 'land' && !(kind === 'road' && off && input.style === 'masonry' && runsAlong(x, y, t))) { ok = false; break; }
        if (input.style !== 'masonry' && input.openUnder?.(x, y)) { ok = false; break; }
        low = Math.min(low, input.ground(x, y));
      }
      if (!ok) break;
    }
    if (!ok || c.soffit - low < MIN_CLEAR_M) continue;
    const a = c.left - 0.3, b = -(c.right - 0.3), n = Math.max(1, Math.ceil((a - b) / PIER_ACROSS_M));
    let clear = true;
    for (let i = 0; i <= n && clear; i++) clear = standsClear(input, [c.p[0] + c.n[0] * (a + (b - a) * i / n) * c.k, c.p[1] + c.n[1] * (a + (b - a) * i / n) * c.k], t, PIER.halfLen + PIER.margin);
    out.push({ s, ground: low, clear });
  }
  return out;
}

/** Between the edges and the centre a pier's footprint is tested at this spacing (a cycle path is 2 m and more wide). */
const PIER_ACROSS_M = 1;
/** No street, path, track or water at `p` nor `reach` metres either way along `t`. */
const standsClear = (input: RailBridgeInput, p: Vec2, t: Vec2, reach: number): boolean => [-reach, 0, reach].every(d => { const x = p[0] + t[0] * d, y = p[1] + t[1] * d; return input.under(x, y) === 'land' && !input.surveyed?.(x, y) && !(input.style !== 'masonry' && input.openUnder?.(x, y)); });

/**
 * Greedy spacing: from the run's start, the farthest site within `span`; none within it, the nearest beyond. In the
 * span's far half a site that is `clear` goes before one that is not.
 */
export function placePiers(sites: readonly { s: number; clear?: boolean }[], start: number, end: number, span: number): number[] {
  const out: number[] = [];
  let last = start;
  for (;;) {
    const within = sites.filter(q => q.s > last + 1 && q.s <= last + span);
    // The run's end is within the span: done (the abutment carries the deck).
    if (end - last <= span) break;
    const clear = within.filter(q => q.clear && q.s > last + span / 2);
    const next = clear.length ? clear[clear.length - 1].s : within.length ? within[within.length - 1].s : sites.find(q => q.s > last + span)?.s;
    if (next === undefined) break;
    out.push(next);
    last = next;
  }
  return out;
}

/**
 * A brick-arch viaduct's box (local metres). `eastTaperM`: the slab-top floor (railProfile.ts MASONRY_VIADUCT_MIN_Z)
 * holds only this far inside the box's east edge (maxX) and drops at the heavy-rail grade toward it, where the tracks
 * leave the viaduct onto an embankment lower than the floor.
 */
export interface MasonryViaductBox {
  id: string; label: string; minX: number; maxX: number; minY: number; maxY: number; eastTaperM?: number;
  /**
   * The brick arches end here (local x; default maxX): east of it the box holds only the floor's taper and the deck is
   * drawn as the city's other rail decks (railTracks.ts splits a run where its pieces change style). Lane
   * ij-viaduct-notes-20261218: De Bogen's box reached 80 m past the arches, over the Westerdok and the Westerdokskade,
   * where the tracks run on steel plate girders and riveted steel columns (panorama recording_2025-06-16_03-46-32_00369),
   * and drew brick arch pieces hanging over the cycle path, a wall beside it and arches over the water.
   */
  archMaxX?: number;
  /** The brick arches begin at this line (local metres, across the tracks, south end first; default minX): west of it the deck is drawn as the city's other rail decks. */
  archWest?: readonly [Vec2, Vec2];
  /** The decks stand on brick piers with a stone cap right across them, not on concrete columns under a crosshead. */
  brickPiers?: boolean;
}

/** Evidenced 19th-century brick-arch railway viaduct corridors (local metres). */
export const MASONRY_VIADUCT_BOXES: readonly MasonryViaductBox[] = [
  // Haarlemmer Houttuinen / Westerdok "De Bogen" (4.8840..4.8905, 52.3818..52.3858), including the Korte Prinsengracht span.
  // East end (lane 0, 2026-12-18, David's call on the two options): the tracks leave the box at x = -630 onto the
  // measured embankment (ballast 4.84, AHN relief 4.15 at 4.8907, 52.3822), 1.7 m under the 6.5 m floor; the floor
  // holds from 57 m inside the edge and drops at the heavy-rail grade to the embankment's level at the edge. Every
  // DE_BOGEN_PIER_HINTS bay (x <= -753.7) keeps the full floor.
  { id: 'haarlemmer-houttuinen-bogen', label: 'Haarlemmer Houttuinen brick-arch rail viaduct (De Bogen)', minX: -1088, maxX: -630, minY: 1300, maxY: 1747, eastTaperM: 80,
    // The Westerdok's west bank under the tracks (the water mask, x -710 at 4.88955, 52.38289): the arches end there.
    archMaxX: -710,
    // Tussen de Bogen's west end: the road through the viaduct (OSM way 7378459) passes under a flat concrete beam, and the
    // shops west of it stand in square concrete frames (street photos at 4.88485, 52.38495, 2022). The line runs 6 m east of
    // the road's middle.
    archWest: [[-1001.6, 1646], [-985.6, 1670]] },
  // Oostertoegang, east of Centraal (4.9015..4.9065, 52.3770..52.3792): steel decks on brick piers with stone caps and no
  // arch anywhere (panoramas TMX7316010203-002532_pano_0000_001849 and _001584, 2022). Drawn as arches until 2026-12-19,
  // with the shops' dark infill of De Bogen standing across the road.
  { id: 'oostertoegang-viaduct', label: 'Oostertoegang steel decks on brick piers', minX: 102, maxX: 442, minY: 774, maxY: 1017, archMaxX: 102, brickPiers: true },
];

/** Midpoints (local metres) of the ~1.1 m gaps between adjacent ~6 m under-viaduct retail bays along Haarlemmer Houttuinen (De Bogen). */
export const DE_BOGEN_PIER_HINTS: readonly Vec2[] = [
  [-989.24, 1641.6], [-984.06, 1636.89], [-978.85, 1632.15], [-973.63, 1627.4], [-968.38, 1622.6],
  [-963.1, 1617.79], [-958.03, 1613.2], [-952.78, 1608.42], [-947.31, 1603.44], [-942.09, 1598.68],
  [-936.92, 1593.99], [-931.71, 1589.25], [-926.46, 1584.47], [-921.21, 1579.67], [-915.96, 1574.89],
  [-910.71, 1570.12], [-905.45, 1565.33], [-900.17, 1560.52], [-894.9, 1555.73], [-889.66, 1550.95],
  [-879.37, 1541.57], [-873.85, 1536.53], [-868.59, 1531.75], [-863.34, 1526.97], [-858.1, 1522.18],
  [-852.87, 1517.38], [-847.6, 1512.56], [-842.33, 1507.75], [-837.11, 1502.98], [-831.88, 1498.22],
  [-827.2, 1492.94], [-822.64, 1487.31], [-816.94, 1482.72], [-810.74, 1478.49], [-805.56, 1473.44],
  [-800.19, 1468.75], [-765.85, 1444.95], [-759.83, 1440.97], [-753.71, 1437.63],
];

function nearestHintS(st: readonly RailDeckStation[], hint: Vec2): { s: number; dist: number } {
  let bestS = 0, bestD = Infinity;
  for (let i = 0; i + 1 < st.length; i++) {
    const a = st[i].p, b = st[i + 1].p, dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((hint[0] - a[0]) * dx + (hint[1] - a[1]) * dy) / l2)) : 0;
    const d = Math.hypot(a[0] + t * dx - hint[0], a[1] + t * dy - hint[1]);
    if (d < bestD) { bestD = d; bestS = st[i].s + t * (st[i + 1].s - st[i].s); }
  }
  return { s: bestS, dist: bestD };
}

/** Place masonry piers aligned to retail-bay gap hints where present, filling any remaining spans greedily. */
function placeMasonryPiers(sites: readonly { s: number }[], st: readonly RailDeckStation[], start: number, end: number, span: number): number[] {
  const anchored: number[] = [];
  for (const h of DE_BOGEN_PIER_HINTS) {
    const { s, dist } = nearestHintS(st, h);
    if (dist > 8 || s <= start + 1 || s >= end - 1) continue;
    let best: number | undefined, bestDiff = 1.6;
    for (const q of sites) { const d = Math.abs(q.s - s); if (d < bestDiff) { bestDiff = d; best = q.s; } }
    if (best !== undefined && !anchored.some(x => Math.abs(x - best!) < 2)) anchored.push(best);
  }
  anchored.sort((a, b) => a - b);
  const out: number[] = [];
  const bounds = [start, ...anchored, end];
  for (let i = 0; i + 1 < bounds.length; i++) {
    const segPiers = placePiers(sites, bounds[i], bounds[i + 1], span);
    out.push(...segPiers);
    if (i + 1 < bounds.length - 1) out.push(bounds[i + 1]);
  }
  return out;
}

/** A steel girder span's wall pier is brick by the Haarlemmer Houttuinen and the Westerdokskade (panorama Track14_Sphere_00114), where the corridor's arches have ended; concrete elsewhere. */
const brickPierAt = (p: Vec2): boolean => MASONRY_VIADUCT_BOXES.some(b => b.archMaxX !== undefined && p[0] >= b.archMaxX && p[0] <= b.maxX + 30 && p[1] >= b.minY && p[1] <= b.maxY);

/** Whether the pier at `p` is one of a box's brick piers (MasonryViaductBox.brickPiers). */
const brickPierBox = (p: Vec2): boolean => MASONRY_VIADUCT_BOXES.some(b => b.brickPiers && p[0] >= b.minX && p[0] <= b.maxX && p[1] >= b.minY && p[1] <= b.maxY);

/** The pier at an arch row's beginning stands within this of the row's end, metres. */
const ARCH_END_PIER_M = 10;
/** Whether an arch row begins at `p` (MasonryViaductBox.archWest). A run splits at a station, up to a piece's length from the line. */
const atArchWest = (p: Vec2): boolean => MASONRY_VIADUCT_BOXES.some(b => {
  if (!b.archWest) return false;
  const [[ax, ay], [cx, cy]] = b.archWest, dx = cx - ax, dy = cy - ay, t = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(ax + dx * t - p[0], ay + dy * t - p[1]) < 6;
});

export function isMasonryViaduct(x: number, y: number): boolean {
  const west = (l: readonly [Vec2, Vec2]) => (l[1][0] - l[0][0]) * (y - l[0][1]) - (l[1][1] - l[0][1]) * (x - l[0][0]) > 0;
  return MASONRY_VIADUCT_BOXES.some(b => !(b.archWest && west(b.archWest)) && x >= b.minX && x <= Math.min(b.maxX, b.archMaxX ?? b.maxX) && y >= b.minY && y <= b.maxY);
}

/**
 * The slab-top floor at (x, y): `floor` inside a masonry viaduct's box, less `grade` per metre short of its east
 * taper (MasonryViaductBox.eastTaperM); -Infinity outside every box.
 */
export function masonryViaductFloor(x: number, y: number, floor: number, grade: number): number {
  let z = -Infinity;
  for (const b of MASONRY_VIADUCT_BOXES) {
    if (x < b.minX || x > b.maxX || y < b.minY || y > b.maxY) continue;
    z = Math.max(z, floor - grade * Math.max(0, (b.eastTaperM ?? 0) - (b.maxX - x)));
  }
  return z;
}

/** The structure under and beside one run of a rail deck. */
export function railBridgeMesh(input: RailBridgeInput): { mesh: MeshArrays; stats: RailBridgeStats } {
  const mesh = emptyMesh(true), stats: RailBridgeStats = { runs: 0, piers: 0, girderMetres: 0, viaductMetres: 0, railingMetres: 0, triangles: 0, pierColumns: 0, arches: 0 };
  const st = input.stations;
  if (st.length < 2 || !input.own.some(Boolean)) return { mesh, stats };
  stats.runs = 1;
  const C = RAIL_BRIDGE_COLOURS;
  const edgePoint = (q: RailDeckStation, side: 1 | -1, inset = 0): Vec2 => { const o = side > 0 ? q.left - inset : -(q.right - inset); return [q.p[0] + q.n[0] * o * q.k, q.p[1] + q.n[1] * o * q.k]; };
  const segWater = st.slice(0, -1).map((_, i) => {
    const m = at(st, (st[i].s + st[i + 1].s) / 2);
    if (input.under(m.p[0], m.p[1]) !== 'water') return false;
    if (input.style !== 'masonry') return true;
    // On a masonry viaduct, require water across both edges so a track grazing a quay wall stays brick masonry.
    const pL = edgePoint(m, 1, 0), pR = edgePoint(m, -1, 0);
    return input.under(pL[0], pL[1]) === 'water' && input.under(pR[0], pR[1]) === 'water';
  });
  const waterM = segWater.reduce((acc, w, i) => acc + (w ? st[i + 1].s - st[i].s : 0), 0);
  const concreteGirder = input.style !== 'masonry' && waterM >= 4;
  const isMasonry = input.style === 'masonry';
  // Steel decks on brick piers (Oostertoegang) have their girders over the street too: the map splits the bridge in the
  // middle of the road, and the girder of the water's part stopped there, 0.45 m lower than the edge beam that went on.
  const steel = !isMasonry && brickPierBox(at(st, (st[0].s + st[st.length - 1].s) / 2).p);
  const isGirderSeg = (i: number) => concreteGirder || steel || (isMasonry && segWater[i]);
  const isMasonrySeg = (i: number) => isMasonry && !segWater[i];
  const ownAt = (s: number) => { for (let i = 0; i + 1 < st.length; i++) if (s >= st[i].s && s <= st[i + 1].s) return input.own[i]; return false; };
  // Piers.
  // Brick arches keep their even spacing: their piers stand where the photos show them.
  const sites = isMasonry ? pierSites(input, 0.5).map(q => ({ ...q, clear: false })) : pierSites(input);
  // A way's end is an abutment where the deck meets its land (no clearance under the soffit); elsewhere the deck runs on
  // as the next bridge way, whose own piers stand about half a span off (the greedy starts that far back).
  const span = concreteGirder ? RAIL_PIER_SPAN_M.girder : isMasonry ? RAIL_PIER_SPAN_M.masonry : RAIL_PIER_SPAN_M.viaduct;
  const abut = (q: RailDeckStation) => q.soffit - input.ground(q.p[0], q.p[1]) < MIN_CLEAR_M;
  const first = st[0], last = st[st.length - 1];
  // Where the arches begin beside a road through the viaduct, a pier carries the first one: without it half an arch hung there.
  const opens = isMasonry && atArchWest(first.p) ? sites.find(q => q.s <= first.s + ARCH_END_PIER_M)?.s : undefined;
  const closes = isMasonry && atArchWest(last.p) ? sites.filter(q => q.s >= last.s - ARCH_END_PIER_M).pop()?.s : undefined;
  const startS = opens ?? (abut(first) ? first.s : first.s - span / 2);
  const endS = closes ?? (abut(last) ? last.s : last.s + span / 2);
  const between = isMasonry ? placeMasonryPiers(sites, st, startS, endS, span) : placePiers(sites, startS, endS, span);
  const piers = [...(opens === undefined ? [] : [opens]), ...between, ...(closes === undefined ? [] : [closes])];
  // A street or path passes under the deck beside this pier (within PIER_PASSAGE_M along the track, on either side).
  const besidePassage = (q: RailDeckStation) => [1, -1].some(d => { const o = d * (PIER.halfLen + PIER_PASSAGE_M); return input.under(q.p[0] - q.n[1] * o, q.p[1] + q.n[0] * o) === 'road'; });
  for (const s of piers) {
    if (!ownAt(s)) continue;
    const q = at(st, s), site = sites.find(x => x.s === s)!, g = site.ground - 0.3, u: Vec2 = [-q.n[1], q.n[0]];
    const width = (q.left + q.right) * q.k, mid = (q.left - q.right) / 2 * q.k, c: Vec2 = [q.p[0] + q.n[0] * mid, q.p[1] + q.n[1] * mid];
    stats.piers++;
    if (isMasonry) {
      const hasHint = DE_BOGEN_PIER_HINTS.some(h => Math.hypot(h[0] - q.p[0], h[1] - q.p[1]) < 4);
      const extL = hasHint && !q.sharedL ? PIER.retailGapOutM : 0;
      const extR = hasHint && !q.sharedR ? PIER.retailGapOutM : 0;
      // A side shared with the next track's slab runs on to it (RAIL_MERGE overlap): the two tracks' piers meet in one
      // wall, not two with a lit slit between them (lane ij-viaduct-notes-20261218, the Haarlemmer Houttuinen passage).
      const sideL = q.left * q.k + extL + (q.sharedL ? 0.05 : -0.1), sideR = q.right * q.k + extR + (q.sharedR ? 0.05 : -0.1);
      const pMid = (sideL - sideR) / 2, pHalf = Math.max(0.5, (sideL + sideR) / 2);
      const pc: Vec2 = [q.p[0] + q.n[0] * pMid, q.p[1] + q.n[1] * pMid];
      if (input.far) {
        box(mesh, pc, q.n, pHalf, PIER.masonryHalfLen, g, q.soffit, C.brick, false);
      } else {
        // The impost at the springing of the narrower of the two arches it carries (archRise).
        const j = piers.indexOf(s), prevS = j > 0 ? piers[j - 1] : first.s, nextS = j + 1 < piers.length ? piers[j + 1] : last.s;
        const clear = Math.min(s - prevS, nextS - s) - 2 * PIER.masonryHalfLen, crown = q.soffit - ARCH_CROWN_M;
        const springZ = Math.max(g + 0.5, crown - archRise(clear, crown, g + 0.3));
        shaft(mesh, pc, q.n, pHalf, PIER.masonryHalfLen, g, springZ, C.brick);
        box(mesh, pc, q.n, pHalf + 0.05, PIER.masonryHalfLen + 0.06, springZ, springZ + PIER.impostH, C.archTrim, false);
        // Over the impost the pier runs on to the crown between its two arches' haunches (with the vaults' springing low,
        // an impost-high pier left a hole through the spandrel over every pier).
        box(mesh, pc, q.n, pHalf, PIER.masonryHalfLen, springZ + PIER.impostH, q.soffit - ARCH_CROWN_M, C.brick, false);
      }
    } else if (brickPierBox(q.p)) {
      // Brick right across the deck, its stone cap under the girders.
      const half = Math.max(0.5, width / 2 - 0.1), cap = input.far ? 0 : PIER.impostH;
      shaft(mesh, c, q.n, half, PIER.masonryHalfLen, g, q.soffit - cap, C.brick, input.far);
      if (cap) box(mesh, c, q.n, half + 0.05, PIER.masonryHalfLen + 0.06, q.soffit - cap, q.soffit, C.archTrim, false);
    } else if (input.far || (concreteGirder && site.clear && !(q.soffit - g >= PIER_WALL_UNDER_M && besidePassage(q)))) {
      // A pier wall across the deck (girder spans on the banks; the far ring's columns).
      shaft(mesh, c, q.n, Math.max(0.5, width / 2 - 0.4), PIER.halfLen, g, q.soffit, brickPierAt(q.p) ? C.brick : C.pier, input.far);
    } else {
      if (concreteGirder) stats.pierColumns++;
      // Columns under a crosshead (the Amstel viaduct): one per ~4 m of width.
      const n = Math.max(2, Math.round(width / PIER.columnStep) + 1), half = width / 2 - 0.7, columns: Vec2[] = [];
      for (let j = 0; j < n; j++) {
        const o = -half + (2 * half * j) / (n - 1), p: Vec2 = [c[0] + q.n[0] * o, c[1] + q.n[1] * o];
        // No column in a street or path that runs between the pier's ends; the crosshead carries over it.
        if (site.clear || [-PIER.column, 0, PIER.column].every(d => standsClear(input, [p[0] + q.n[0] * d, p[1] + q.n[1] * d], u, PIER.column))) columns.push(p);
      }
      if (!columns.length) { stats.piers--; if (concreteGirder) stats.pierColumns--; continue; }
      box(mesh, c, q.n, width / 2 - 0.2, PIER.halfLen, q.soffit - PIER.crosshead, q.soffit, tone(C.pier, 0.82), false);
      for (const p of columns) shaft(mesh, p, u, PIER.column, PIER.column, g, q.soffit - PIER.crosshead, C.pier);
    }
  }
  // Masonry arch spandrels between consecutive piers on outer sides.
  if (isMasonry && !input.far) {
    const N = 6;
    // Between the road and the pier at the row's beginning the deck is a flat beam.
    const archBounds = [...(opens === undefined ? [first.s] : []), ...piers, ...(closes === undefined ? [last.s] : [])];
    for (let k = 0; k + 1 < archBounds.length; k++) {
      const s0 = archBounds[k] + PIER.masonryHalfLen, s1 = archBounds[k + 1] - PIER.masonryHalfLen;
      if (s1 - s0 < 1.5) continue;
      const midS = (s0 + s1) / 2;
      if (!ownAt(midS) && !ownAt(s0 + 0.2) && !ownAt(s1 - 0.2)) continue;
      const mq = at(st, midS);
      if (input.under(mq.p[0], mq.p[1]) === 'water') continue;
      // The vault: a round arch over the clear span (archRise), from the higher ground at its two ends.
      const qs0 = at(st, s0), qs1 = at(st, s1), low = Math.max(input.ground(qs0.p[0], qs0.p[1]), input.ground(qs1.p[0], qs1.p[1]));
      const rise = archRise(s1 - s0, mq.soffit - ARCH_CROWN_M, low);
      stats.arches++;
      for (const side of [1, -1] as const) {
        if (side > 0 ? mq.sharedL : mq.sharedR) continue;
        const out: V3 = [mq.n[0] * side, mq.n[1] * side, 0];
        for (let m = 0; m < N; m++) {
          const t0 = m / N, t1 = (m + 1) / N;
          const qa = at(st, s0 + (s1 - s0) * t0), qb = at(st, s0 + (s1 - s0) * t1);
          const ao = edgePoint(qa, side, -0.02), bo = edgePoint(qb, side, -0.02);
          // The intrados reaches back to the infill (the backing wall's plane), so the opening reads as a vault.
          const ai = edgePoint(qa, side, 0.55), bi = edgePoint(qb, side, 0.55);
          const archTopA = qa.soffit - ARCH_CROWN_M, archTopB = qb.soffit - ARCH_CROWN_M;
          const springA = archTopA - rise, springB = archTopB - rise;
          const za = springA + (archTopA - springA) * Math.sin(Math.PI * t0);
          const zb = springB + (archTopB - springB) * Math.sin(Math.PI * t1);
          // Brick spandrel haunch above the arch curve.
          face(mesh, [[ao[0], ao[1], za], [bo[0], bo[1], zb], [bo[0], bo[1], archTopB], [ao[0], ao[1], archTopA]], C.brick, out);
          // Recessed arch intrados/soffit.
          face(mesh, [[ai[0], ai[1], za], [bi[0], bi[1], zb], [bo[0], bo[1], zb], [ao[0], ao[1], za]], C.archShadow, [0, 0, -1]);
        }
      }
    }
  }
  // Along the run: through girders (water) or the viaduct's edge beam and railing.
  for (let i = 0; i + 1 < st.length; i++) {
    if (!input.own[i]) continue;
    const a = st[i], b = st[i + 1], len = b.s - a.s;
    const girder = isGirderSeg(i), masonry = isMasonrySeg(i);
    if (girder) stats.girderMetres += len; else stats.viaductMetres += len;
    for (const side of [1, -1] as const) {
      if (side > 0 ? a.sharedL || b.sharedL : a.sharedR || b.sharedR) continue;
      // A bridge track passing under a higher plaza or street (e.g. Sloterdijk Orlyplein cycleway 4.83720,52.38759) has
      // its deck buried at or below the ground surface; omit its girder/parapet/railing there so it never walls off the path.
      const epA = edgePoint(a, side, 0), epB = edgePoint(b, side, 0), epM: Vec2 = [(epA[0] + epB[0]) / 2, (epA[1] + epB[1]) / 2];
      const gA = input.ground(epA[0], epA[1]), gB = input.ground(epB[0], epB[1]), gM = input.ground(epM[0], epM[1]);
      const buried = a.top <= gA + 0.35 && b.top <= gB + 0.35 && a.soffit < gA && b.soffit < gB && (a.top + b.top) / 2 <= gM + 0.35;
      const overRoad = input.under(epM[0], epM[1]) === 'road' || !!input.openUnder?.(epM[0], epM[1]) || !!input.surveyed?.(epM[0], epM[1]) || !!input.surveyed?.(epA[0], epA[1]) || !!input.surveyed?.(epB[0], epB[1]);
      if (buried && overRoad) continue;
      // On tight-clearance bridges over streets/paths (e.g. Cruquiuskade/Zeeburgerpad dive-under), stop the fascia flush
      // with the soffit instead of hanging a decorative 0.15 m lip down into the 2.5 m rider clearance envelope.
      const edgeDrop = overRoad && (a.soffit - gA < PIER_WALL_UNDER_M + 0.25 || b.soffit - gB < PIER_WALL_UNDER_M + 0.25) ? 0 : 0.15;
      const out: V3 = [a.n[0] * side, a.n[1] * side, 0];
      // Lower edge in shade, upper edge catching the light, each length its own tone.
      const pk = panelTone(a.p), lit = (c: RGB): RGB[] => { const lo = tone(c, pk * RAIL_SHADE.under), hi = tone(c, pk * RAIL_SHADE.lip); return [lo, lo, hi, hi]; };
      if (girder) {
        // A through plate girder on the slab's edge: outer face, top, inner face, underside.
        const ao = edgePoint(a, side, -GIRDER.half), bo = edgePoint(b, side, -GIRDER.half), ai = edgePoint(a, side, GIRDER.half), bi = edgePoint(b, side, GIRDER.half);
        const at0 = a.top + GIRDER.rise, bt0 = b.top + GIRDER.rise, ab = a.soffit - GIRDER.drop, bb = b.soffit - GIRDER.drop;
        face(mesh, [[ao[0], ao[1], ab], [bo[0], bo[1], bb], [bo[0], bo[1], bt0], [ao[0], ao[1], at0]], lit(C.girder), out);
        face(mesh, [[ai[0], ai[1], at0], [bi[0], bi[1], bt0], [bo[0], bo[1], bt0], [ao[0], ao[1], at0]], C.girder, [0, 0, 1]);
        if (!input.far) {
          face(mesh, [[ai[0], ai[1], a.top], [bi[0], bi[1], b.top], [bi[0], bi[1], bt0], [ai[0], ai[1], at0]], C.girder, [-out[0], -out[1], 0]);
          face(mesh, [[ai[0], ai[1], ab], [bi[0], bi[1], bb], [bo[0], bo[1], bb], [ao[0], ao[1], ab]], tone(C.girder, RAIL_SHADE.under), [0, 0, -1]);
        }
      } else if (masonry) {
        // Brick spandrel parapet with stone coping along the viaduct edge.
        const ao = edgePoint(a, side, -0.02), bo = edgePoint(b, side, -0.02), ai = edgePoint(a, side, 0.28), bi = edgePoint(b, side, 0.28);
        const au = a.top + RAIL_RAILING.masonryParapet, bu = b.top + RAIL_RAILING.masonryParapet;
        const ac = au + RAIL_RAILING.copingH, bc = bu + RAIL_RAILING.copingH;
        face(mesh, [[ao[0], ao[1], a.soffit - edgeDrop], [bo[0], bo[1], b.soffit - edgeDrop], [bo[0], bo[1], bu], [ao[0], ao[1], au]], C.brick, out);
        face(mesh, [[ao[0], ao[1], au], [bo[0], bo[1], bu], [bo[0], bo[1], bc], [ao[0], ao[1], ac]], C.archTrim, out);
        face(mesh, [[ai[0], ai[1], ac], [bi[0], bi[1], bc], [bo[0], bo[1], bc], [ao[0], ao[1], ac]], C.archTrim, [0, 0, 1]);
        face(mesh, [[ai[0], ai[1], a.top], [bi[0], bi[1], b.top], [bi[0], bi[1], bc], [ai[0], ai[1], ac]], C.brick, [-out[0], -out[1], 0]);
        // The arches' infill over land (recessed, dark: the shops' glazing seen through the openings), while roads/water stay open.
        const mx = (ao[0] + bo[0]) / 2, my = (ao[1] + bo[1]) / 2;
        // An arch shop's own room stands in the opening (archRoomSpots.ts): the infill would stand in front of it.
        if (!input.far && input.under(mx, my) === 'land' && !archRoomAt(mx, my)) {
          const gA = input.ground(ao[0], ao[1]), gB = input.ground(bo[0], bo[1]);
          if (a.soffit - gA >= MIN_CLEAR_M && b.soffit - gB >= MIN_CLEAR_M) {
            const ab0 = edgePoint(a, side, 0.55), bb0 = edgePoint(b, side, 0.55);
            const g = Math.min(gA, gB) - 0.3;
            face(mesh, [[ab0[0], ab0[1], g], [bb0[0], bb0[1], g], [bb0[0], bb0[1], b.soffit - 0.15], [ab0[0], ab0[1], a.soffit - 0.15]], C.archInfill, out);
          }
        }
      } else {
        // The viaduct: a dark edge beam over the slab's side, a low upstand and a steel railing on it.
        const ao = edgePoint(a, side, -0.02), bo = edgePoint(b, side, -0.02), ai = edgePoint(a, side, 0.25), bi = edgePoint(b, side, 0.25);
        const au = a.top + RAIL_RAILING.upstand, bu = b.top + RAIL_RAILING.upstand;
        face(mesh, [[ao[0], ao[1], a.soffit - edgeDrop], [bo[0], bo[1], b.soffit - edgeDrop], [bo[0], bo[1], bu], [ao[0], ao[1], au]], lit(C.edge), out);
        face(mesh, [[ai[0], ai[1], au], [bi[0], bi[1], bu], [bo[0], bo[1], bu], [ao[0], ao[1], au]], tone(C.edge, 1.35), [0, 0, 1]);
        face(mesh, [[ai[0], ai[1], a.top], [bi[0], bi[1], b.top], [bi[0], bi[1], bu], [ai[0], ai[1], au]], C.edge, [-out[0], -out[1], 0]);
        stats.railingMetres += len;
        if (!input.far) {
          // The handrail: a thin bar along the edge, posts every postStep metres.
          const ar = edgePoint(a, side, 0.12), br = edgePoint(b, side, 0.12), ah = a.top + RAIL_RAILING.height, bh = b.top + RAIL_RAILING.height;
          face(mesh, [[ar[0], ar[1], ah - 0.08], [br[0], br[1], bh - 0.08], [br[0], br[1], bh], [ar[0], ar[1], ah]], C.railing, out);
          face(mesh, [[ar[0], ar[1], ah - 0.08], [br[0], br[1], bh - 0.08], [br[0], br[1], bh], [ar[0], ar[1], ah]], C.railing, [-out[0], -out[1], 0]);
          const first = Math.ceil(a.s / RAIL_RAILING.postStep) * RAIL_RAILING.postStep;
          for (let s = first; s < b.s; s += RAIL_RAILING.postStep) {
            const q = at(st, s), p = edgePoint(q, side, 0.12), u: Vec2 = [-q.n[1], q.n[0]];
            box(mesh, p, u, RAIL_RAILING.post, RAIL_RAILING.post, q.top + RAIL_RAILING.upstand, q.top + RAIL_RAILING.height - 0.04, C.railing, false);
          }
        }
      }
    }
  }
  stats.triangles = mesh.indices.length / 3;
  return { mesh, stats };
}

/**
 * Whether a street runs at grade, so that a deck over it must leave it clear. A tunnel does not, but a carriageway's
 * `building_passage` is the street itself under the viaduct (Tussen de Bogen's west end, OSM way 7378459: a pier stood in it).
 * A walkway's is not counted: De Bogen's arcade (165287170) runs lengthwise through openings in every pier.
 */
export function passesAtGrade(tags: Readonly<Record<string, string | undefined>>): boolean {
  if (!tags.tunnel || tags.tunnel === 'no') return true;
  return tags.tunnel === 'building_passage' && !/^(pedestrian|footway|corridor|steps)$/.test(tags.highway ?? '');
}

/** Half widths (metres) of a street way's footprint for the pier test, from its cross-section's bands. */
export function streetHalfWidth(bands: readonly { offset: number; width: number }[]): number {
  return bands.reduce((m, b) => Math.max(m, Math.abs(b.offset) + b.width / 2), 0);
}

/**
 * Does this mapped OSM way carry traffic under a rail/metro viaduct where no pier column may stand?
 * Includes at-grade streets and lower-level road/footway bridges (layer <= 1, e.g. station concourses at Sloterdijk,
 * Duivendrecht, Spaklerweg, Diemen Zuid and the Strawinskylaan viaduct) while excluding tunnels and overhead overpasses (layer >= 2).
 */
export function isStreetUnderRail(tags: Record<string, string>): boolean {
  if (!tags.highway) return false;
  if (tags.tunnel && tags.tunnel !== 'no') return false;
  const bridge = !!tags.bridge && tags.bridge !== 'no';
  return !bridge || Number(tags.layer ?? 0) <= 1;
}

/**
 * The `under` test for a cell: water (the water mask), a street (within its half width + 0.5 m of a way at grade),
 * another track at grade (within RAIL_UNDER_M), else land. Segments are bucketed on a 32 m grid.
 */
export const RAIL_UNDER_M = 2.6;
export function underTest(water: (x: number, y: number) => boolean, streets: readonly { points: readonly Vec2[]; half: number }[], tracks: readonly (readonly Vec2[])[]): (x: number, y: number) => UnderKind {
  const G = 32, grid = new Map<string, { a: Vec2; b: Vec2; r: number; kind: UnderKind }[]>();
  const put = (a: Vec2, b: Vec2, r: number, kind: UnderKind) => {
    const gx0 = Math.floor((Math.min(a[0], b[0]) - r) / G), gx1 = Math.floor((Math.max(a[0], b[0]) + r) / G), gy0 = Math.floor((Math.min(a[1], b[1]) - r) / G), gy1 = Math.floor((Math.max(a[1], b[1]) + r) / G);
    if ((gx1 - gx0 + 1) * (gy1 - gy0 + 1) > 400) return;
    for (let gx = gx0; gx <= gx1; gx++) for (let gy = gy0; gy <= gy1; gy++) { const k = `${gx}:${gy}`; (grid.get(k) ?? grid.set(k, []).get(k)!).push({ a, b, r, kind }); }
  };
  for (const s of streets) for (let i = 0; i + 1 < s.points.length; i++) put(s.points[i], s.points[i + 1], s.half + 0.5, 'road');
  for (const t of tracks) for (let i = 0; i + 1 < t.length; i++) put(t[i], t[i + 1], RAIL_UNDER_M, 'rail');
  return (x, y) => {
    if (water(x, y)) return 'water';
    for (const e of grid.get(`${Math.floor(x / G)}:${Math.floor(y / G)}`) ?? []) {
      const dx = e.b[0] - e.a[0], dy = e.b[1] - e.a[1], l2 = dx * dx + dy * dy, t = l2 > 0 ? Math.max(0, Math.min(1, ((x - e.a[0]) * dx + (y - e.a[1]) * dy) / l2)) : 0;
      if (Math.hypot(e.a[0] + dx * t - x, e.a[1] + dy * t - y) <= e.r) return e.kind;
    }
    return 'land';
  };
}

/** RailBridgeInput.surveyed from the roads-v1 cells: the ground-level roadway and cycle polygons near `runs`, on a 32 m grid; undefined when there are none. */
export function surveyedStreets(cells: readonly (RoadCell | null | undefined)[], runs: readonly (readonly Vec2[])[]): ((x: number, y: number) => boolean) | undefined {
  const G = 32, PAD = 1, near = new Set<string>(), grid = new Map<string, Vec2[][][]>();
  for (const r of runs) for (let i = 0; i + 1 < r.length; i++) {
    const a = r[i], b = r[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / G));
    for (let j = 0; j <= n; j++) { const gx = Math.floor((a[0] + (b[0] - a[0]) * j / n) / G), gy = Math.floor((a[1] + (b[1] - a[1]) * j / n) / G); for (let u = -PAD; u <= PAD; u++) for (let v = -PAD; v <= PAD; v++) near.add(`${gx + u}:${gy + v}`); }
  }
  const seen = new Set<RoadCell>();
  for (const cell of cells) {
    if (!cell || seen.has(cell)) continue;
    seen.add(cell);
    for (const s of cell.surfaces) {
      // Gravel is the tram's bed, where the real pillars stand (Czaar Peterstraat, blind review 2026-12-19).
      if (s.h !== 0 || (s.c !== 'carriage' && s.c !== 'cycle') || s.k === 'gravel' || !s.r.length) continue;
      const rings = s.r.map(decodeRoadLine) as Vec2[][], xs = rings[0].map(p => p[0]), ys = rings[0].map(p => p[1]);
      for (let gx = Math.floor(Math.min(...xs) / G); gx <= Math.floor(Math.max(...xs) / G); gx++) for (let gy = Math.floor(Math.min(...ys) / G); gy <= Math.floor(Math.max(...ys) / G); gy++) {
        const k = `${gx}:${gy}`;
        if (near.has(k)) (grid.get(k) ?? grid.set(k, []).get(k)!).push(rings);
      }
    }
  }
  if (!grid.size) return undefined;
  return (x, y) => (grid.get(`${Math.floor(x / G)}:${Math.floor(y / G)}`) ?? []).some(([outer, ...holes]) => pointInRing(outer, x, y) && !holes.some(h => pointInRing(h, x, y)));
}
