// Low-poly houseboats from OSM footprints.
//
// Amsterdam has ~3,000 houseboats mapped as `building=houseboat`, and they line the
// canals the player rides along, yet the building tiles carried almost none of them.
// Two kinds cover nearly all of them:
//   - an ark (woonark): a box-shaped floating house on a concrete pontoon, mapped as a
//     rectangle; a grey pontoon, a painted timber cabin with white-framed windows, a flat,
//     gabled or barrel roof, a stove pipe, and an open deck with potted plants at one end;
//   - a converted barge (woonschip): a long hull mapped by tracing its outline (bow curve
//     included); a dark hull with a pale gunwale stripe and a raised bow, a low cabin
//     amidships with plants on its roof, a wheelhouse aft and a Dutch flag at the stern.
// Real Amsterdam houseboats are cheerful: cream, sky blue, sage, ochre and barn red
// cabins, green roofs, bright doors. Dark hulls stay on the barges, where they are true.
// Each boat's form, cabin length, roof shape and roof colour come from the extract where a
// person read them off the orthophoto (scripts/houseboat-kinds/enrich.ts); what nobody could
// see is derived from the footprint (an ark's roof defaults to flat, as nearly every ark reads
// on the photo) and a hash of the id, so a boat keeps its look between sessions;
// `houseboatReceipt` says which. A ship mapped as a rectangle gets a synthetic hull plan
// (houseboatShipPlan.ts); an ark outline over OVERSIZE_ARK_M2 is a bare pontoon. Outlines over open water (a berth the boat has left) are not drawn. Flat colours only, recoloured per Building look by the caller.

import earcut from 'earcut';
import { fitRect } from './roofMesh.js';
import { ringArea, syntheticShipPlan } from './houseboatShipPlan.js';
import type { KitPartGeometry } from './landmarkKits.js';
import { houseboatDress, houseboatFormsOn, houseboatLookOn, luma, paneTone, type HouseboatColours } from './houseboatLook.js';
import { unpackShape, volumesIn, type PackedShape } from './houseboatShape.js';
import { houseboatWindowsOn, windowsIn, type PackedWindows } from './houseboatWindows.js';
import { boatFinish, BUSH_LEAF, BUSH_PLAIN, drawVolumes, placeVolumes, porthole, shrub, sideWall, type VolumeBoat } from './houseboatVolumes.js';
import { bowEndFromBerth, quayFittings, quayPlan, type HouseboatQuay } from './houseboatQuay.js';
import { TriSink, bike, bollard, box as partBox, camberedRoof, dinghy, drawOpening, loftedHull, planOpenings, prism, railing, rudder, sailingRig, sedum, solarPanels, strut, windlass, PART_COLOURS, type BoatXY, type Opening, type Tier, type WallVocab } from './houseboatParts.js';

export type HouseboatKind = 'ark' | 'barge' | 'hullbox';
export type Houseboat = {
  id: string; ring: [number, number][]; levels?: number; roof?: string; name?: string;
  /** OSM building tag when not `houseboat` (boathouse, apartments, ...). */
  kind?: string;
  /** Read off the orthophoto: the boat's form, an empty berth, the roofed share of the length, the roof colour. */
  form?: HouseboatKind; stale?: true; cabinShare?: number; roofHex?: string;
  /** An ark's roof read off the orthophoto (scripts/houseboat-kinds/rect-labels.json); OSM `roof` wins. */
  roofShape?: 'flat' | 'gable';
  /** Storeys measured on the AHN4 surface model (scripts/houseboat-kinds/storeys.ts); OSM `building:levels` wins. */
  levelsFrom?: 'ahn';
  /** The berth read ahead of time from the own ground (scripts/houseboat-kinds/quays.ts, houseboatQuay.ts). */
  quay?: HouseboatQuay;
  /** Wall and hull colour read off the photos from the water (houseboat-looks.json, houseboatLook.ts withLooks). */
  colours?: HouseboatColours;
  /** Cabins, roofs and heights read off the height model (houseboat-looks.json `shapes`, houseboatShape.ts). */
  shape?: PackedShape;
  /** The openings on the side a photo shows (houseboat-looks.json `windows`, houseboatWindows.ts). */
  windows?: PackedWindows;
};
type V3 = [number, number, number];

/** Concrete pontoons, a few painted. */
const ARK_HULLS = ['#9a9b96', '#a8a49a', '#8d9494', '#a3abae', '#6f8090'];
/** Barge steel: black-blue, bottle green, slate, oxblood, navy. */
const BARGE_HULLS = ['#2c3a4a', '#25443a', '#3a4148', '#6a2f29', '#24456b'];
const ARK_CABINS = ['#f3efe4', '#efe0b8', '#9fc4dc', '#a9c5a2', '#c4e1d2', '#f2cf73', '#dba24a', '#cf6f4f', '#b8473c', '#3f6f57', '#c99c6a', '#5f88b3', '#e9b7b0'];
/** Varnished timber, or painted green, blue, white and red. */
const BARGE_CABINS = ['#a8743f', '#c08a52', '#2f6b55', '#2f6696', '#f0ebde', '#9a3530', '#477a45'];
/** Hullbox cabins seen from above on the orthophoto sample: white and cream, dark grey,
 *  bottle green, varnished timber, slate blue, oxblood, and a few pale greens and blues. */
const HULLBOX_CABINS = ['#f0ebde', '#e6dcc4', '#45494c', '#2f4a3c', '#9a7448', '#5f7484', '#7a3b30', '#a9c5a2', '#9fc4dc', '#f2cf73'];
/** Their hulls: black-blue, slate, bottle green, and the red-brown many are painted. */
const HULLBOX_HULLS = ['#2c3a4a', '#3a4148', '#25443a', '#6a2f29', '#8a3a2c'];
/** Bitumen and zinc, and the sedum roofs many arks carry. */
/** The orthophoto's white roof class (scripts/houseboat-kinds/roofClass.ts) and white cabins. */
const WHITE_ROOF = '#efece4', WHITE_CABINS = ['#f0ebde', '#f4f1ea', '#e6dcc4'];
const ROOFS = ['#6a6e72', '#8a857c', '#9aa1a6', '#7c9a5e', '#8fae6a', '#a35d45', '#7d8a94'];
/** An ark's deck: planks, grey planks, concrete, green anti-slip paint. */
const ARK_DECKS = ['#a5835a', '#8f8a80', '#8f8a80', '#7d7f7b', '#6d5a45', '#5f7a68'];
/** The painted band along a ship's rail: cream, white, or a second colour. */
const STRIPES = ['#f1ece0', '#f1ece0', '#e0c25a', '#9c3f35', '#2f5f86', '#3f7a5c'], stripeHex = (hull: string, r: number) => r < 0.16 && luma(hull) < 0.6 ? hull : STRIPES[Math.floor(r * 7.1) % STRIPES.length];
const DOORS = ['#c0392b', '#2f6e4f', '#2d5d8c', '#efc24a', '#3d3d3d', '#7b4a8c'];
const FLOWERS = ['#e0475a', '#f08a3c', '#e86fa8', '#f4d54a', '#ffffff'];
const SKYLIGHT = '#b9c7cf', DECK = '#b08a5c', GLASS = '#4d687d', FRAME = '#f7f3ea', GUNWALE = '#f1ece0', LEAF = BUSH_LEAF, POT = '#b8643c', PIPE = '#2f2f2f';
const FLAG = ['#ae1c28', '#ffffff', '#21468b'];
/** Bitumen under a solar array, and a sailing barge's tarred hatch covers. */
const SOLAR_BED = '#55595d', HATCH_COVER = '#4a3b2c';
/** Water level is the map's ground plane; the hull's waterline sits just below it. */
const WATERLINE = -0.1;
/** The board round a cabin roof (houseboatLook.ts), m: out over the wall, down over it, up past the roof. */
const ROOF_EDGE = { out: 0.3, down: 0.12, up: 0.24, under: '#4a4640', trim: '#c3c6c4' } as const;
/** Share of arks whose roof runs on over the open deck. */
const VERANDA_SHARE = 0.35;

export function hash(text: string): number {
  let h = 2166136261;
  for (const c of text) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}
const pick = <T>(list: readonly T[], id: string, salt: string) => list[Math.floor(hash(`${id}:${salt}`) * list.length) % list.length];

/** The generator's triangle sink (houseboatParts.ts TriSink). */
const Sink = TriSink;

type P2 = readonly (readonly [number, number])[];
/** Width of the outline across the boat at `a` along it (max − min crossing), and the
 *  crossing midpoint; 0/0 where the line misses the outline. */
function crossSection(points: P2, a: number): { width: number; mid: number } {
  const hits: number[] = [];
  for (let i = 0; i < points.length; i++) {
    const p = points[i], q = points[(i + 1) % points.length];
    if ((p[0] <= a && q[0] > a) || (q[0] <= a && p[0] > a)) hits.push(p[1] + (q[1] - p[1]) * (a - p[0]) / (q[0] - p[0]));
  }
  if (hits.length < 2) return { width: 0, mid: 0 };
  const lo = Math.min(...hits), hi = Math.max(...hits);
  return { width: hi - lo, mid: (hi + lo) / 2 };
}

/** Distances (m) in from each tip at which an end's width is sampled. */
export const HULL_END_SAMPLES = [0.3, 1, 2.5] as const;
export type HullEnd = { /** width / body width at HULL_END_SAMPLES */ widths: number[]; /** |section midpoint − body midpoint| / body width, 0.3 m in */ offset: number };
export type HullProfile = { body: number; aspect: number; ends: [HullEnd, HullEnd] };

/** End shape of an outline in the boat frame (u along the length, centred). Body width
 *  is the median of five sections over the middle 40 %, so a gangway or a notch amidships
 *  does not set it. */
export function houseboatHullProfile(points: P2, length: number, width: number): HullProfile {
  const body = [-0.2, -0.1, 0, 0.1, 0.2].map(t => crossSection(points, t * length).width).sort((x, y) => x - y)[2];
  const centre = crossSection(points, 0).mid;
  const end = (s: 1 | -1): HullEnd => ({
    widths: HULL_END_SAMPLES.map(d => body > 0 ? crossSection(points, s * (length / 2 - d)).width / body : 1),
    offset: body > 0 ? Math.abs(crossSection(points, s * (length / 2 - 0.3)).mid - centre) / body : 0,
  });
  return { body, aspect: width > 0 ? length / width : 0, ends: [end(1), end(-1)] };
}

/** Ship ends measured on the orthophoto sample (scripts/houseboat-kinds/labels.json):
 *  traced ship hulls are ≤ 0.70 of the body 0.3 m from the tip and still narrower at
 *  1 m, with the narrowing centred: both sides curve in, so the section midpoint moves
 *  ≤ 0.13 of the lost width (scripts/houseboat-kinds/offsets.ts). A pontoon keeps ≥ 0.79
 *  at 0.3 m unless a corner is chamfered, which narrows one side only (0.4–0.5). */
export const SHIP_END = { at03: 0.72, at1: 0.97, symmetry: 0.3 } as const;
/** Canal ships measured 3.2–6.2 m in beam at 3.5–7.7 × as long; wider or squatter
 *  footprints with a curved end are pontoons (glasshouses, a rounded-corner ark),
 *  except the big ships (≥ 40 m), which reach 10 m. */
export const SHIP_MIN_ASPECT = 3.2, SHIP_MAX_BEAM = 7, BIG_SHIP_LENGTH = 40;

/** Ship hull or pontoon, from footprint evidence alone and independent of tracing
 *  density. A ship hull needs an elongated body and one end that curves in on both
 *  sides; chamfers, notches and four-corner mappings stay pontoons. Ambiguous outlines
 *  keep the simpler residential form. */
export function classifyHouseboatHull(points: P2, length: number, width: number): 'ark' | 'ship' {
  if (points.length < 5 || length <= 0 || width <= 0) return 'ark';
  const { body, aspect, ends } = houseboatHullProfile(points, length, width);
  if (body <= 0) return 'ark';
  if (length < BIG_SHIP_LENGTH && (aspect < SHIP_MIN_ASPECT || width > SHIP_MAX_BEAM)) return 'ark';
  return ends.some(e => e.widths[0] <= SHIP_END.at03 && e.widths[1] <= SHIP_END.at1 && e.offset <= SHIP_END.symmetry * (1 - e.widths[0])) ? 'ship' : 'ark';
}

/** Kinds pinned in code; the extract's `form` (read off the orthophoto) covers the rest. */
export const HOUSEBOAT_KIND_OVERRIDES: Readonly<Record<string, HouseboatKind>> = {
  w174999382: 'barge', // Hendrika Maria, the Houseboat Museum (Prinsengracht)
};
/**
 * What a boat without a photo label is drawn as. A pontoon outline is an ark. A ship
 * hull is either a converted barge with an open foredeck and a wheelhouse (`barge`) or a
 * hull under one box cabin over most of its length (`hullbox`); the outline cannot tell
 * them apart, so a hash of the id picks with the shares measured on the orthophoto
 * (164 labelled ship hulls, scripts/houseboat-kinds/shares.ts): above 28 m, 63 %
 * were open barges; up to 28 m, 42 % with a pointed end (≤ 0.75 of the body 1 m
 * in) and 22 % with rounded ends. The ring canals run lower (27 %).
 */
export const BARGE_SHARE = { long: 0.63, pointed: 0.42, rounded: 0.22 } as const;
export function houseboatKind(id: string, points: P2, length: number, width: number, overrides: Readonly<Record<string, HouseboatKind>> = HOUSEBOAT_KIND_OVERRIDES): HouseboatKind {
  const override = overrides[id];
  if (override) return override;
  if (classifyHouseboatHull(points, length, width) === 'ark') return 'ark';
  const { ends } = houseboatHullProfile(points, length, width);
  const pointed = Math.min(ends[0].widths[1], ends[1].widths[1]) <= 0.75;
  const share = length > 28 ? BARGE_SHARE.long : pointed ? BARGE_SHARE.pointed : BARGE_SHARE.rounded;
  return hash(`${id}:kind`) < share ? 'barge' : 'hullbox';
}

/** A boat's outline in its own frame: u along the length, v across, centred on the
 *  minimum-area rectangle, in metres. `pts` are metres east/north of `origin`
 *  (default: the ring's first vertex). Null for a degenerate outline. */
export function houseboatFrame(boat: Pick<Houseboat, 'ring'>, origin?: { lng: number; lat: number }) {
  const o = origin ?? { lng: boat.ring[0][0], lat: boat.ring[0][1] };
  const kx = 111_320 * Math.cos(o.lat * Math.PI / 180), ky = 110_540;
  let pts = boat.ring.map(([lng, lat]) => [(lng - o.lng) * kx, (lat - o.lat) * ky] as [number, number]);
  if (pts.length > 1 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1]) pts = pts.slice(0, -1);
  if (pts.length < 3) return null;
  const rect = fitRect([...pts, pts[0]], 256);
  if (!rect) return null;
  let ux = rect.ux, uy = rect.uy, length = rect.len, width = rect.wid;
  if (width > length) { [ux, uy] = [-uy, ux]; [length, width] = [width, length]; }
  const vx = -uy, vy = ux, cx = rect.cx, cy = rect.cy;
  const local = pts.map(([x, y]) => [(x - cx) * ux + (y - cy) * uy, (x - cx) * vx + (y - cy) * vy] as [number, number]);
  return { pts, local, length, width, ux, uy, vx, vy, cx, cy };
}

/** Keep the part of a polygon on one side of an axis-aligned line (Sutherland–Hodgman). */
function clipPlan(poly: [number, number][], axis: 0 | 1, value: number, above: boolean): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], inside = above ? p[axis] >= value : p[axis] <= value, next = above ? q[axis] >= value : q[axis] <= value;
    if (inside) out.push(p);
    if (inside !== next) { const t = (value - p[axis]) / (q[axis] - p[axis]); out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]); }
  }
  return out;
}

/**
 * m² — an ark outline larger than this is not one cabin box: the extract's arks run to
 * 418 m² (a 60 m ark) and then jump to 703 m² and beyond (Bunkerstation Slurink, floating
 * offices and pavilions up to 2,576 m²). Those draw as a bare pontoon until a bespoke
 * model exists (`npx tsx scripts/houseboat-kinds/oversize.ts` lists them). The same figure
 * as ownGround/moorings.ts's MOORING_MAX_AREA_M2.
 */
export const OVERSIZE_ARK_M2 = 600;

type Frame = NonNullable<ReturnType<typeof houseboatFrame>>;
export type HouseboatReceipt = {
  /** What is drawn: nothing, a bare pontoon, or a kind. */
  draw: 'hidden' | 'pontoon' | HouseboatKind;
  /** Where the kind came from: pinned in code, read off the photo, the footprint shape, or the hash split. */
  form: 'override' | 'photo' | 'footprint' | 'hash';
  /** Hull plan: the mapped outline, or a synthetic ship plan for a ship mapped as a rectangle. */
  hull: 'traced' | 'synthetic';
  /** An ark's roof: OSM's roof tag, read off the photo, or the flat default. Ships carry a flat cabin roof. */
  roof: 'osm' | 'photo' | 'default';
  /** Roof colour: the photo's roof class, or the hash palette. */
  roofColour: 'photo' | 'hash';
  /** G6: which long side of an ark or hullbox cabin faces the water (sliding doors, picture windows). Nothing
   *  in the extract says where the quay is yet, so a hash of the id picks the side ('none': barges, pontoons). */
  waterSide: 'quay' | 'hash' | 'none';
  /** Storeys: OSM's `building:levels`, measured on AHN (G7), or one. */
  levels: 'osm' | 'ahn' | 'default';
  /** G5: gangway, lines and fenders to the berth read from the own ground (near tier), or none. */
  quay: 'read' | 'none';
  /** G4: a sailing-barge rig (mast, boom, leeboards). No tag says a boat is rigged: an open barge moored in the
   *  Museumhaven box (MUSEUMHAVEN) gets one by location. */
  rig: 'location' | 'none';
  /** G8: the photo's roof class drawn as solar panels or sedum; `read-not-drawn` where the class is read but the
   *  roof cannot carry it (a gabled or barrel ark roof). */
  roofCover: 'solar' | 'sedum' | 'read-not-drawn' | 'none';
  /** G8: roof terrace, dinghy and bikes (near tier only) are not on the photo: a hash of the id draws them on a
   *  few boats (DECK_LIFE shares), so they are 'hash' on every boat that can carry them. */
  deckLife: 'hash' | 'none';
};

/** Museumhaven Amsterdam, Oosterdok between NEMO and the Scheepvaartmuseum: [west, south, east, north]. The
 *  historic fleet (tjalken, klippers, aken) is moored along the east quay; OSM tags none of them. */
export const MUSEUMHAVEN: readonly [number, number, number, number] = [4.9112, 52.3718, 4.9140, 52.3746];
/** Share of eligible boats that carry each deck-life part (near tier), by hash: sparing on purpose. */
export const DECK_LIFE = { terrace: 0.2, dinghy: 0.18, bikes: 0.3 } as const;
/** Roof classes (scripts/houseboat-kinds/roofClass.ts ROOF_CLASS_HEX) the roof cover reads. */
export const ROOF_CLASS = { solar: '#3b4a5e', sedum: '#7c9a5e', moss: '#5f7a4a' } as const;

export type HouseboatGeometryOptions = {
  /** `far` (default): the whole city's mesh. `near`: the richer mesh for boats near the rider (G3). */
  tier?: Tier;
  /** The G3-G8 parts (hold roofs, window vocabulary, roof cover, rig). Off: the pre-G3 mesh, byte-identical.
   *  Default: `houseboatPartsOn()`. */
  parts?: boolean;
  /** Photographed colours, boarded walls, deep roof edges (houseboatLook.ts); needs `parts`. Default: `houseboatLookOn()`. */
  look?: boolean;
  /** Cabins drawn from the measured shape (houseboatVolumes.ts); needs `look`. Default: `houseboatFormsOn()`. */
  forms?: boolean;
  /** Windows where the photo shows them; needs `forms`. Default: `houseboatWindowsOn()`. */
  windows?: boolean;
};

let partsCached: boolean | undefined;
/** Default on; `?houseboatParts=0` (HOUSEBOAT_PARTS=0, or the global `__canalRecallHouseboatParts` false) draws the pre-G3 boats. */
export function houseboatPartsOn(): boolean {
  const g = globalThis as { __canalRecallHouseboatParts?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallHouseboatParts === 'boolean') return g.__canalRecallHouseboatParts;
  return (partsCached ??= !/[?&]houseboatParts=0\b/.test(g.location?.search ?? '') && g.process?.env?.HOUSEBOAT_PARTS !== '0');
}

const inMuseumhaven = (boat: Pick<Houseboat, 'ring'>) => { const [lng, lat] = boat.ring[0]; return lng >= MUSEUMHAVEN[0] && lng <= MUSEUMHAVEN[2] && lat >= MUSEUMHAVEN[1] && lat <= MUSEUMHAVEN[3]; };

/** Which of a boat's drawn fields were read (OSM, photo) and which were defaulted or hashed. */
export function houseboatReceipt(boat: Houseboat, frame: Frame | null = houseboatFrame(boat)): HouseboatReceipt {
  const override = HOUSEBOAT_KIND_OVERRIDES[boat.id];
  const footprint = frame ? classifyHouseboatHull(frame.local, frame.length, frame.width) : 'ark';
  const kind: HouseboatKind = override ?? boat.form ?? (frame ? houseboatKind(boat.id, frame.local, frame.length, frame.width) : 'ark');
  const form = override ? 'override' : boat.form ? 'photo' : footprint === 'ark' ? 'footprint' : 'hash';
  const oversize = kind === 'ark' && !!frame && Math.abs(ringArea(frame.local)) > OVERSIZE_ARK_M2;
  const draw = boat.stale ? 'hidden' : oversize ? 'pontoon' : kind;
  const roof = kind !== 'ark' ? 'default' : boat.roof ? 'osm' : boat.roofShape ? 'photo' : 'default';
  const rig = draw === 'barge' && inMuseumhaven(boat) ? 'location' : 'none';
  const cover = boat.roofHex === ROOF_CLASS.solar ? 'solar' : boat.roofHex === ROOF_CLASS.sedum || boat.roofHex === ROOF_CLASS.moss ? 'sedum' : null;
  // Arks carry a cover on a flat roof only; a rigged barge's hatch covers carry none.
  const coverable = draw === 'hullbox' || (draw === 'barge' && rig === 'none') || (draw === 'ark' && arkRoof(boat) === 'flat');
  return {
    draw,
    form,
    hull: kind !== 'ark' && footprint === 'ark' ? 'synthetic' : 'traced',
    roof,
    roofColour: boat.roofHex ? 'photo' : 'hash',
    waterSide: draw === 'ark' || draw === 'hullbox' ? (quaySide(boat) ? 'quay' : 'hash') : 'none',
    levels: boat.levelsFrom === 'ahn' ? 'ahn' : boat.levels ? 'osm' : 'default',
    quay: draw !== 'hidden' && boat.quay && boat.quay.berth !== 'open' && boat.quay.berth !== 'onLand' ? 'read' : 'none',
    rig,
    roofCover: !cover || draw === 'hidden' || draw === 'pontoon' ? 'none' : coverable ? cover : 'read-not-drawn',
    deckLife: draw === 'hidden' || draw === 'pontoon' ? 'none' : 'hash',
  };
}

/** The water side (v sign) when the berth puts the quay along a long side. */
function quaySide(boat: Houseboat, origin?: { lng: number; lat: number }): 1 | -1 | null {
  if (!boat.quay) return null;
  const frame = houseboatFrame(boat, origin);
  const plan = frame ? quayPlan(frame, boat.quay, origin ?? { lng: boat.ring[0][0], lat: boat.ring[0][1] }) : null;
  return plan && plan.axis === 'v' ? (-plan.sign as 1 | -1) : null;
}

/** An ark's roof: OSM's tag first, then the photo, else flat. */
function arkRoof(boat: Houseboat): 'gable' | 'barrel' | 'flat' {
  if (boat.roof === 'gabled' || boat.roof === 'hipped') return 'gable';
  if (boat.roof === 'round') return 'barrel';
  if (boat.roof) return 'flat';
  return boat.roofShape === 'gable' ? 'gable' : 'flat';
}

/**
 * One boat's triangles in local metres from `origin` (x east, y north, z up). `options.tier`
 * `near` draws the richer mesh for boats close to the rider (lofted hulls, framed openings,
 * deck hardware, deck life); `options.parts` false draws the pre-G3 mesh byte for byte.
 */
export function houseboatGeometry(boat: Houseboat, origin: { lng: number; lat: number }, options: HouseboatGeometryOptions = {}): KitPartGeometry | null {
  if (boat.stale) return null;
  const frame = houseboatFrame(boat, origin);
  if (!frame) return null;
  const { ux, uy, vx, vy, cx, cy } = frame, L = frame.length, W = frame.width;
  const at = (a: number, b: number, z: number): V3 => [cx + ux * a + vx * b, cy + uy * a + vy * b, z];
  const receipt = houseboatReceipt(boat, frame);
  // A ship mapped as a rectangle: draw its hull from a synthetic ship plan (bow end by hash;
  // the rectangle cannot say which end it is).
  const P = options.parts ?? houseboatPartsOn();
  // G5: the berth read from the own ground. A ship moored end-on lies stern to the quay, so its bow end comes from the berth.
  const quayP = P ? quayPlan(frame, boat.quay, origin) : null;
  // The measured cabins; a barrel roof and a rigged barge keep their own drawing.
  const shape = P && (options.look ?? houseboatLookOn()) && (options.forms ?? houseboatFormsOn()) && receipt.rig === 'none' && boat.roof !== 'round' ? unpackShape(boat.shape) : null;
  const volumes = shape && volumesIn(shape, ux, uy);
  // A wheelhouse stands aft: it says which end of a rectangle is the stern.
  const helm = volumes && receipt.hull === 'synthetic' ? placeVolumes({ kind: 'barge', L, W, hullTop: 0.8, plan: syntheticShipPlan(L, W, 1) }, volumes).find(v => v.role === 'wheelhouse') : undefined;
  const bowAt = (helm && Math.abs(helm.a0 + helm.a1) > L * 0.2 ? (helm.a0 + helm.a1 > 0 ? -1 : 1) : null) ?? (P ? bowEndFromBerth(quayP) : null) ?? (hash(`${boat.id}:bow`) < 0.5 ? -1 : 1);
  const local = receipt.hull === 'synthetic' ? syntheticShipPlan(L, W, bowAt) : frame.local;
  const pts = receipt.hull === 'synthetic' ? local.map(([a, b]) => { const p = at(a, b, 0); return [p[0], p[1]] as [number, number]; }) : frame.pts;
  const dir = (a: number, b: number, z: number): V3 => [ux * a + vx * b, uy * a + vy * b, z];
  const sink = new Sink(), id = boat.id;
  // G3-G8 parts: `P` turns them on (far and near); `near` adds the near tier's detail.
  const tier: Tier = P && options.tier === 'near' ? 'near' : 'far', near = tier === 'near';
  const fr: BoatXY = { at, dir }, rnd = (salt: string) => hash(`${id}:${salt}`);
  const waterSide: 1 | -1 = (quayP && quayP.axis === 'v' ? (-quayP.sign as 1 | -1) : null) ?? (hash(`${id}:water`) < 0.5 ? -1 : 1);
  /** G5 (near tier): gangway, mooring lines and fenders to the quay, added to the boat's own triangles. */
  const moor = (deckZ: number, gangwayAt?: number) => { if (near && quayP) sink.tris.push(...quayFittings(frame, quayP, { deckZ, gangwayAt })); };
  /** The wall, frame and roof-edge colours of houseboatLook.ts; null draws the boats of before. */
  const dress = P && (options.look ?? houseboatLookOn()) && receipt.draw !== 'pontoon' && receipt.draw !== 'hidden' ? houseboatDress(boat, receipt.draw, rnd) : null;
  const frameHex = dress?.frame ?? FRAME;
  /** Openings planned along a side wall (G6) and drawn. */
  const wall = (start: number, end: number, wallB: number, floor: number, vocab: WallVocab, salt: string): Opening[] => {
    const plan = planOpenings(start, end, vocab, k => rnd(`${salt}:${k}`));
    // The number goes first: this hash hardly stirs its last letter, and a whole wall drew the same blind.
    for (const [k, o] of plan.entries()) drawOpening(sink, fr, o, wallB, floor, tier, frameHex, dress ? { pane: paneTone(rnd(`${k}:pane:${salt}`)), curtains: plan.length < 14 && rnd(`${k}:curtain:${salt}`) < 0.55 } : undefined);
    return plan;
  };
  /** An axis-aligned box in the boat frame; `hex` colours the lid (none when null), `side` the walls. */
  const box = (a0: number, a1: number, b0: number, b1: number, z0: number, z1: number, hex: string | null, bottom = false, side = hex ?? PIPE) => {
    if (hex) sink.quad(at(a0, b0, z1), at(a1, b0, z1), at(a1, b1, z1), at(a0, b1, z1), hex, [0, 0, 1]);
    sink.quad(at(a0, b0, z0), at(a1, b0, z0), at(a1, b0, z1), at(a0, b0, z1), side, dir(0, -1, 0));
    sink.quad(at(a0, b1, z0), at(a1, b1, z0), at(a1, b1, z1), at(a0, b1, z1), side, dir(0, 1, 0));
    sink.quad(at(a0, b0, z0), at(a0, b1, z0), at(a0, b1, z1), at(a0, b0, z1), side, dir(-1, 0, 0));
    sink.quad(at(a1, b0, z0), at(a1, b1, z0), at(a1, b1, z1), at(a1, b0, z1), side, dir(1, 0, 0));
    if (bottom) sink.quad(at(a0, b0, z0), at(a1, b0, z0), at(a1, b1, z0), at(a0, b1, z0), side, [0, 0, -1]);
  };
  /** The cabin's side walls round a closed plan (world x, y), boarded where the boat is. */
  const cabinWalls = (ring: readonly (readonly [number, number])[], base: number, top: number, hex: string) => {
    const area = ring.reduce((a, p, i) => { const q = ring[(i + 1) % ring.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0);
    let run = rnd('boards-run') * 3;
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % ring.length], hint: V3 = area > 0 ? [q[1] - p[1], p[0] - q[0], 0] : [p[1] - q[1], q[0] - p[0], 0];
      if (dress?.boards) sink.boarded([p[0], p[1], base], [q[0], q[1], base], base, top, hex, hint, run);
      else sink.quad([p[0], p[1], base], [q[0], q[1], base], [q[0], q[1], top], [p[0], p[1], top], hex, hint);
      run += Math.hypot(q[0] - p[0], q[1] - p[1]);
    });
  };
  /** Windows as panes just proud of a side wall (b < 0 or b > 0 picks the side). */
  const sideWindows = (a0: number, a1: number, b: number, z0: number, z1: number, every: number, width: number) => {
    const n = Math.max(1, Math.floor((a1 - a0) / every)), step = (a1 - a0) / n, out = Math.sign(b) * 0.04;
    for (let k = 0; k < n; k++) {
      const m = a0 + step * (k + 0.5);
      sink.quad(at(m - width / 2 - 0.1, b + out * 0.5, z0 - 0.1), at(m + width / 2 + 0.1, b + out * 0.5, z0 - 0.1), at(m + width / 2 + 0.1, b + out * 0.5, z1 + 0.1), at(m - width / 2 - 0.1, b + out * 0.5, z1 + 0.1), FRAME, dir(0, Math.sign(b), 0));
      sink.quad(at(m - width / 2, b + out, z0), at(m + width / 2, b + out, z0), at(m + width / 2, b + out, z1), at(m - width / 2, b + out, z1), GLASS, dir(0, Math.sign(b), 0));
    }
  };
  /** A terracotta pot with a shrub, or a flowering one, standing at (a, b) on a surface at z. */
  const plant = (a: number, b: number, z: number, salt: string) => {
    const r = 0.22 + hash(`${id}:${salt}:r`) * 0.08, h = 0.45 + hash(`${id}:${salt}:h`) * 0.35;
    if (volumes && near) { shrub(sink, fr, a, b, z, r, h, POT, hash(`${id}:${salt}:f`) < 0.5 ? pick(FLOWERS, id, `${salt}:c`) : BUSH_PLAIN); return; }
    box(a - r, a + r, b - r, b + r, z, z + 0.35, null, false, POT);
    const top = hash(`${id}:${salt}:f`) < 0.5 ? pick(FLOWERS, id, `${salt}:c`) : LEAF;
    box(a - r - 0.08, a + r + 0.08, b - r - 0.08, b + r + 0.08, z + 0.35, z + 0.35 + h, top, false, LEAF);
  };
  /** A stove pipe with a little cap. */
  const pipe = (a: number, b: number, z: number) => {
    box(a - 0.09, a + 0.09, b - 0.09, b + 0.09, z, z + 0.9, null);
    box(a - 0.16, a + 0.16, b - 0.16, b + 0.16, z + 0.9, z + 1.0, PIPE);
  };
  /** Preserve the mapped pontoon perimeter, including notches. */
  const pontoon=(ring: [number,number][],base:number,top:number,hex:string|null,side=hex??PIPE)=>{
    const index=hex?earcut(ring.flat()):[];
    for(let i=0;i<index.length;i+=3)sink.tri(...index.slice(i,i+3).map(k=>[ring[k][0],ring[k][1],top] as V3) as [V3,V3,V3],hex!,[0,0,1]);
    const area=ring.reduce((a,p,i)=>{const q=ring[(i+1)%ring.length];return a+p[0]*q[1]-q[0]*p[1];},0);
    for(let i=0;i<ring.length;i++){const p=ring[i],q=ring[(i+1)%ring.length];sink.quad([p[0],p[1],base],[q[0],q[1],base],[q[0],q[1],top],[p[0],p[1],top],side,area>0?[q[1]-p[1],p[0]-q[0],0]:[p[1]-q[1],q[0]-p[0],0]);}
  };
  /** The roof plate with a deep board round it, standing out over the wall: `plan` in the boat frame, `top` the wall's top. */
  const roofUp = dress ? ROOF_EDGE.up : 0.2;
  const roofEdge = (plan: [number, number][], top: number, lid: string) => {
    const zu = top - ROOF_EDGE.down, zt = top + ROOF_EDGE.up;
    prism(sink, fr, plan, zu, zt, lid, dress!.fascia);
    const index = earcut(plan.flat());
    // The underside, seen from the water and the deck.
    for (let i = 0; i < index.length; i += 3) sink.tri(...index.slice(i, i + 3).map(k => at(plan[k][0], plan[k][1], zu)) as [V3, V3, V3], ROOF_EDGE.under, [0, 0, -1]);
    if (near) for (let i = 0; i < plan.length; i++) {
      // A zinc trim along the top edge.
      const p = plan[i], q = plan[(i + 1) % plan.length];
      strut(sink, at(p[0], p[1], zt), at(q[0], q[1], zt), 0.07, ROOF_EDGE.trim);
    }
  };
  const roofHex = boat.roofHex ?? pick(ROOFS, id, 'roof'), doorHex = pick(DOORS, id, 'door');
  const form = receipt.draw;
  const share = boat.cabinShare;

  if (form === 'pontoon') {
    // Too big for one cabin box (OVERSIZE_ARK_M2): the mapped pontoon alone, decked.
    pontoon(pts, WATERLINE, 0.5, pick(ARK_HULLS, id, 'hull'));
    moor(0.5);
    return { id, tris: sink.tris };
  }
  /** The measured cabins on a deck at `hullTop`, or null for a boat without a shape. */
  const measured = (kind: HouseboatKind, hullTop: number, plan: readonly [number, number][]) => {
    if (!volumes || !dress) return null;
    const ctx: VolumeBoat = { f: fr, tier, kind, L, W, hullTop, plan, waterSide, dress, finish: boatFinish(kind, dress, rnd), roofHex: boat.roofHex, doorHex, cover: receipt.roofCover === 'solar' || receipt.roofCover === 'sedum' ? receipt.roofCover : null, windows: options.windows ?? houseboatWindowsOn() ? windowsIn(boat.windows, ux, uy) : null, rnd, plant, pipe };
    return placeVolumes(ctx, volumes).length ? () => drawVolumes(sink, ctx, volumes) : null;
  };
  const arkTop = 0.4 + 0.3 * rnd('pontoon-top'), arkCabins = form === 'ark' ? measured('ark', arkTop, local) : null;
  if (arkCabins && dress) {
    const deckHex = pick(ARK_DECKS, id, 'deck-hex');
    pontoon(pts, WATERLINE, arkTop, deckHex, dress.hull);
    const placed = arkCabins(), ends = [[-L / 2, Math.min(...placed.map(v => v.a0)), -1], [Math.max(...placed.map(v => v.a1)), L / 2, 1]] as const;
    for (const [e0, e1, e] of ends) {
      // What the open ends of the deck carry.
      const len = e1 - e0, mid = (e0 + e1) / 2;
      if (len < 1.1) continue;
      for (let k = 0, n = Math.min(near ? 5 : 2, Math.floor(len * W / 6)); k < n; k++) plant(e0 + 0.45 + (len - 0.9) * rnd(`${k}${e}:pa`), (k % 2 ? 1 : -1) * (W / 2 - 0.45) * (0.7 + 0.3 * rnd(`${k}${e}:pb`)), arkTop, `${k}${e}:deck`);
      // Many arks carry the roof on over the open deck, on two posts.
      const last = e > 0 ? placed[placed.length - 1] : placed[0];
      if (len >= 1.6 && last.roof === 'flat' && last.ridge - arkTop < 3.4 && rnd(`veranda${e}`) < VERANDA_SHARE) {
        const wallA = e > 0 ? last.a1 : last.a0, far = e * (L / 2 - 0.3), lo = Math.min(wallA, far), hi = Math.max(wallA, far), z = last.ridge - 0.02;
        partBox(sink, fr, lo, hi, last.b0 - 0.1, last.b1 + 0.1, z - 0.2, z, roofHex, dress.fascia);
        sink.quad(at(lo, last.b0 - 0.1, z - 0.2), at(hi, last.b0 - 0.1, z - 0.2), at(hi, last.b1 + 0.1, z - 0.2), at(lo, last.b1 + 0.1, z - 0.2), ROOF_EDGE.under, [0, 0, -1]);
        for (const b of [last.b0 + 0.15, last.b1 - 0.15]) partBox(sink, fr, far - e * 0.15 - 0.06, far - e * 0.15 + 0.06, b - 0.06, b + 0.06, arkTop, z - 0.2, null, frameHex);
      }
      if (!near) continue;
      const edge = e * (L / 2 - 0.12);
      if (rnd(`rail${e}`) < 0.55) { railing(sink, fr, edge, -W / 2 + 0.15, edge, W / 2 - 0.15, arkTop, rnd('rail-hex') < 0.5 ? frameHex : PART_COLOURS.rail); railing(sink, fr, edge, waterSide * (W / 2 - 0.15), e > 0 ? e0 : e1, waterSide * (W / 2 - 0.15), arkTop, rnd('rail-hex') < 0.5 ? frameHex : PART_COLOURS.rail); }
      if (len > 2 && W > 4 && rnd(`bikes${e}`) < DECK_LIFE.bikes) bike(sink, fr, mid, -waterSide * (W / 2 - 1.1), arkTop, pick(PART_COLOURS.bikeFrame, id, 'bike0'));
      if (len > 2.2 && W > 4 && rnd(`table${e}`) < 0.5) { partBox(sink, fr, mid - 0.4, mid + 0.4, waterSide * 0.8 - 0.4, waterSide * 0.8 + 0.4, arkTop + 0.68, arkTop + 0.73, '#8a6a43', '#8a6a43'); partBox(sink, fr, mid - 0.04, mid + 0.04, waterSide * 0.8 - 0.04, waterSide * 0.8 + 0.04, arkTop, arkTop + 0.68, null, PIPE); }
    }
    if (near) {
      const nF = Math.max(2, Math.min(5, Math.floor(L / 4)));
      for (let k = 0; k < nF; k++) { const fa = -L / 2 + L * (k + 0.5) / nF, fb = -waterSide * (W / 2 + 0.12); partBox(sink, fr, fa - 0.25, fa + 0.25, fb - 0.12, fb + 0.12, 0.05, 0.4, PART_COLOURS.fender, PART_COLOURS.fender); }
      if (W > 2.8) for (const sg of [-1, 1]) bollard(sink, fr, (ends[1][1] - ends[1][0] > ends[0][1] - ends[0][0] ? 1 : -1) * (L / 2 - 0.35), sg * (W / 2 - 0.35), arkTop);
      if (rnd('dinghy') < DECK_LIFE.dinghy) dinghy(sink, fr, 0, waterSide * (W / 2 + 0.85), Math.min(3.4, L * 0.3), pick(PART_COLOURS.dinghy, id, 'dinghy'), WATERLINE);
    }
    moor(arkTop);
    return { id, tris: sink.tris };
  }
  if (form === 'ark') {
    // An ark: pontoon, cabin over most of it, an open deck at one end.
    const cabinHex = dress?.wall ?? pick(ARK_CABINS, id, 'cabin'), hullHex = dress?.hull ?? pick(ARK_HULLS, id, 'hull');
    const hullTop = 0.5;
    pontoon(pts,WATERLINE,hullTop,hullHex);
    const deckLen = Math.min(3.5, Math.max(1.4, L * 0.14)), deckAtStart = hash(`${id}:deck`) < 0.5;
    const a0 = deckAtStart ? -L / 2 + deckLen : -L / 2 + 0.3, a1 = deckAtStart ? L / 2 - 0.3 : L / 2 - deckLen;
    const half = Math.max(1, W / 2 - 0.3), levels = Math.max(1,Math.min(3,boat.levels??1));
    const height = levels * 2.5 + hash(`${id}:height`) * 0.3, top = hullTop + height;
    // Clip the timber deck to the source outline as well; a rectangle would
    // refill the very pontoon notch retained by the hull below it.
    let deck=pts.map(([x,y])=>[(x-cx)*ux+(y-cy)*uy,(x-cx)*vx+(y-cy)*vy] as [number,number]);
    deck=clipPlan(clipPlan(clipPlan(clipPlan(deck,0,deckAtStart?-L/2:a1,true),0,deckAtStart?a0:L/2,false),1,-W/2+.05,true),1,W/2-.05,false);
    if(deck.length>=3)pontoon(deck.map(([a,b])=>{const p=at(a,b,0);return [p[0],p[1]];}),hullTop,hullTop+.08,DECK);
    if (dress) cabinWalls(([[a0, -half], [a1, -half], [a1, half], [a0, half]] as const).map(([a, b]) => { const p = at(a, b, 0); return [p[0], p[1]] as const; }), hullTop, top, cabinHex);
    else box(a0, a1, -half, half, hullTop, top, cabinHex);
    for (let level = 0; level < levels; level++) {
      if (P) {
        // G6: the water side opens up (a sliding door by the deck, picture windows); the quay side keeps
        // small windows and a blank utility stretch at the far end. Planned from the deck end.
        const from = deckAtStart ? a0 + 0.1 : a1 - 0.1, to = deckAtStart ? a1 - 0.1 : a0 + 0.1, floor = hullTop + level * 2.5;
        wall(from, to, waterSide * half, floor, level === 0 ? 'ark-water' : 'hullbox-water', `ark-w${level}`);
        wall(from, to, -waterSide * half, floor, 'ark-quay', `ark-q${level}`);
        continue;
      }
      const z0 = hullTop + level * 2.5 + 0.8, z1 = z0 + 1.2;
      sideWindows(a0 + 0.4, a1 - 0.4, -half, z0, z1, 2.3, 1.4);
      sideWindows(a0 + 0.4, a1 - 0.4, half, z0, z1, 2.3, 1.4);
    }
    // A bright door and a window on the deck end, and pots on the deck.
    const endA = deckAtStart ? a0 - 0.04 : a1 + 0.04, endDir = dir(deckAtStart ? -1 : 1, 0, 0), deckZ = hullTop + 0.08;
    sink.quad(at(endA - Math.sign(endDir[0] * ux + endDir[1] * uy) * 0.01, -0.55, hullTop + 0.02), at(endA, 0.55, hullTop + 0.02), at(endA, 0.55, hullTop + 2.15), at(endA, -0.55, hullTop + 2.15), FRAME, endDir);
    const doorA = endA + (deckAtStart ? -0.02 : 0.02);
    sink.quad(at(doorA, -0.45, hullTop + 0.05), at(doorA, 0.45, hullTop + 0.05), at(doorA, 0.45, hullTop + 2.05), at(doorA, -0.45, hullTop + 2.05), doorHex, endDir);
    if (half > 1.6) sink.quad(at(doorA, 0.8, hullTop + 0.9), at(doorA, Math.min(half - 0.3, 2.2), hullTop + 0.9), at(doorA, Math.min(half - 0.3, 2.2), hullTop + 1.9), at(doorA, 0.8, hullTop + 1.9), GLASS, endDir);
    const deckMid = deckAtStart ? -L / 2 + deckLen * 0.5 : L / 2 - deckLen * 0.5;
    moor(deckZ, deckMid);
    if (W > 2.6) plant(deckMid, -W / 2 + 0.55, deckZ, 'p1');
    if (W > 4 && hash(`${id}:p2`) < 0.7) plant(deckMid, W / 2 - 0.55, deckZ, 'p2');
    const roofKind = arkRoof(boat);
    // The stove pipe stands at the far end from the deck.
    const pipeA = deckAtStart ? a1 - 1.0 : a0 + 1.0, pipeB = half * 0.45;
    if (roofKind === 'gable') {
      // A low gabled roof along the length, with gable triangles in the cabin colour.
      const o = 0.2, rise = Math.min(1.6, half * 0.55), ridge = top + rise;
      sink.quad(at(a0 - o, -half - o, top), at(a1 + o, -half - o, top), at(a1 + o, 0, ridge), at(a0 - o, 0, ridge), roofHex, dir(0, -1, 1.5));
      sink.quad(at(a0 - o, half + o, top), at(a1 + o, half + o, top), at(a1 + o, 0, ridge), at(a0 - o, 0, ridge), roofHex, dir(0, 1, 1.5));
      sink.tri(at(a0, -half, top), at(a0, half, top), at(a0, 0, ridge), cabinHex, dir(-1, 0, 0));
      sink.tri(at(a1, -half, top), at(a1, half, top), at(a1, 0, ridge), cabinHex, dir(1, 0, 0));
      pipe(pipeA, pipeB, top + rise * (1 - pipeB / half) - 0.1);
    } else if (roofKind === 'barrel') {
      // A shallow barrel roof, the arched woonark roof, with white end arches.
      const rise = Math.min(1.1, half * 0.45), segs = 5;
      const arc = (k: number) => { const t = Math.PI * k / segs; return [-Math.cos(t) * (half + 0.1), top + Math.sin(t) * rise] as const; };
      for (let k = 0; k < segs; k++) {
        const [b0, z0] = arc(k), [b1, z1] = arc(k + 1), mid = (k + 0.5) / segs * Math.PI;
        sink.quad(at(a0 - 0.1, b0, z0), at(a1 + 0.1, b0, z0), at(a1 + 0.1, b1, z1), at(a0 - 0.1, b1, z1), roofHex, dir(0, -Math.cos(mid), Math.sin(mid)));
        sink.tri(at(a0 - 0.1, 0, top), at(a0 - 0.1, b0, z0), at(a0 - 0.1, b1, z1), FRAME, dir(-1, 0, 0));
        sink.tri(at(a1 + 0.1, 0, top), at(a1 + 0.1, b0, z0), at(a1 + 0.1, b1, z1), FRAME, dir(1, 0, 0));
      }
      pipe(pipeA, pipeB, top + rise * Math.sqrt(Math.max(0, 1 - (pipeB / half) ** 2)) - 0.1);
    } else {
      // Flat roof: a thin slab with a white fascia, often green.
      // G8: a roof the photo reads as solar is bitumen under its panels.
      const lid = P && receipt.roofCover === 'solar' ? SOLAR_BED : roofHex;
      // Many arks carry the roof on over the open deck, on two posts.
      const veranda = !!dress && deckLen >= 1.6 && W > 3 && rnd('veranda') < VERANDA_SHARE, edge = deckLen - 0.35;
      if (dress) {
        const r0 = a0 - ROOF_EDGE.out - (veranda && deckAtStart ? edge : 0), r1 = a1 + ROOF_EDGE.out + (veranda && !deckAtStart ? edge : 0), rb = half + ROOF_EDGE.out;
        roofEdge([[r0, -rb], [r1, -rb], [r1, rb], [r0, rb]], top, lid);
        const postA = deckAtStart ? r0 + 0.2 : r1 - 0.2;
        if (veranda) for (const sg of [-1, 1]) partBox(sink, fr, postA - 0.06, postA + 0.06, sg * (rb - 0.25) - 0.06, sg * (rb - 0.25) + 0.06, hullTop, top, null, frameHex);
        if (veranda && near) railing(sink, fr, postA, -rb + 0.25, postA, rb - 0.25, hullTop + 0.08, frameHex, 0.9);
        // Roof lights, where the photo reads no panels or plants.
        const lights = receipt.roofCover === 'none' && rnd('roof-lights') < 0.6 ? Math.min(3, Math.floor((a1 - a0) / 5)) : 0;
        for (let k = 0; k < lights; k++) { const m = a0 + (a1 - a0) * (k + 0.5) / lights, z = top + ROOF_EDGE.up; if (Math.abs(m - pipeA) > 1) partBox(sink, fr, m - 0.5, m + 0.5, -half * 0.35 - 0.4, -half * 0.35 + 0.4, z, z + 0.2, SKYLIGHT, frameHex); }
        // Rainwater pipes down the corners.
        if (near) for (const sg of [-1, 1]) { const pa = deckAtStart ? a1 - 0.35 : a0 + 0.35; partBox(sink, fr, pa - 0.045, pa + 0.045, sg * (half + 0.06) - 0.045, sg * (half + 0.06) + 0.045, hullTop, top, null, '#a9aca9'); }
      } else box(a0 - 0.15, a1 + 0.15, -half - 0.15, half + 0.15, top, top + 0.2, lid, true, FRAME);
      pipe(pipeA, pipeB, top + roofUp);
      if (P) {
        // A roof terrace (near, by hash) at the deck end: a railing round the last few metres, a pot or two.
        const terrace = near && receipt.roofCover !== 'solar' && L > 8 && rnd('terrace') < DECK_LIFE.terrace;
        const tLen = Math.min(4, (a1 - a0) * 0.4), t0 = deckAtStart ? a0 - 0.1 : a1 + 0.1 - tLen, t1 = t0 + tLen, zr = top + roofUp;
        const free0 = terrace && deckAtStart ? t1 + 0.2 : a0 + 0.2, free1 = terrace && !deckAtStart ? t0 - 0.2 : a1 - 0.2;
        // Keep the cover clear of the stove pipe's end.
        const c0 = deckAtStart ? free0 : Math.max(free0, a0 + 1.6), c1 = deckAtStart ? Math.min(free1, a1 - 1.6) : free1;
        if (receipt.roofCover === 'solar') solarPanels(sink, fr, c0, c1, -half, half, zr, tier);
        else if (receipt.roofCover === 'sedum') sedum(sink, fr, c0, c1, -half, half, zr, tier, rnd);
        if (terrace) {
          const e = deckAtStart ? t0 : t1, inner = deckAtStart ? t1 : t0;
          railing(sink, fr, e, -half, e, half, zr);
          for (const sg of [-1, 1]) railing(sink, fr, e, sg * half, inner, sg * half, zr);
          plant((t0 + t1) / 2, -waterSide * (half - 0.5), zr, 'tp1');
        }
      }
    }
    if (near) {
      // Cabin trim: white corner boards, a window in the far end wall; fenders along the quay side.
      for (const ea of [a0, a1]) for (const sg of [-1, 1]) partBox(sink, fr, ea - 0.07, ea + 0.07, sg * half - 0.07, sg * half + 0.07, hullTop, top, null, frameHex);
      const farEnd = deckAtStart ? a1 + 0.04 : a0 - 0.04, farDir = dir(deckAtStart ? 1 : -1, 0, 0);
      if (half > 1.3) for (let level = 0; level < levels; level++) {
        const z0 = hullTop + level * 2.5 + 1.0, z1 = z0 + 1.0, bw = Math.min(0.7, half - 0.5);
        sink.quad(at(farEnd, -bw - 0.1, z0 - 0.1), at(farEnd, bw + 0.1, z0 - 0.1), at(farEnd, bw + 0.1, z1 + 0.1), at(farEnd, -bw - 0.1, z1 + 0.1), FRAME, farDir);
        const fa = farEnd + (deckAtStart ? 0.02 : -0.02);
        sink.quad(at(fa, -bw, z0), at(fa, bw, z0), at(fa, bw, z1), at(fa, -bw, z1), GLASS, farDir);
      }
      const nF = Math.max(2, Math.min(5, Math.floor(L / 4)));
      for (let k = 0; k < nF; k++) { const fa = -L / 2 + L * (k + 0.5) / nF, fb = -waterSide * (W / 2 + 0.12); partBox(sink, fr, fa - 0.25, fa + 0.25, fb - 0.12, fb + 0.12, 0.05, 0.4, PART_COLOURS.fender, PART_COLOURS.fender); }
      // Deck hardware and life on the open deck: bollards at its corners, bikes, a dinghy on the water side.
      const dEnd = deckAtStart ? -L / 2 + 0.45 : L / 2 - 0.45;
      if (W > 2.8) for (const sg of [-1, 1]) bollard(sink, fr, dEnd, sg * (W / 2 - 0.35), deckZ);
      if (deckLen >= 2 && W > 4 && rnd('bikes') < DECK_LIFE.bikes) {
        const n = W > 5.5 && rnd('bike2') < 0.5 ? 2 : 1;
        for (let k = 0; k < n; k++) bike(sink, fr, deckMid, -waterSide * (W / 2 - 0.9 - k * 0.6), deckZ, pick(PART_COLOURS.bikeFrame, id, `bike${k}`));
      }
      if (rnd('dinghy') < DECK_LIFE.dinghy) dinghy(sink, fr, (a0 + a1) / 2, waterSide * (W / 2 + 0.85), Math.min(3.4, L * 0.3), pick(PART_COLOURS.dinghy, id, 'dinghy'), WATERLINE);
    }
  } else {
    // A ship hull: the traced outline is the hull, with a dark side, a pale gunwale and a
    // deck that sweeps up towards the bow (the pointed end); the stern is the squarer end.
    // A barge keeps an open foredeck, a low cabin amidships and a wheelhouse aft; a
    // hullbox carries one box cabin over most of its length (see `houseboatKind`).
    const barge = form === 'barge';
    // A hullbox whose roof reads white on the photo is a white-painted superstructure.
    const cabinHex = dress ? dress.wall : !barge && boat.roofHex === WHITE_ROOF ? pick(WHITE_CABINS, id, 'cabin') : pick(barge ? BARGE_CABINS : HULLBOX_CABINS, id, 'cabin'), hullHex = dress?.hull ?? pick(barge ? BARGE_HULLS : HULLBOX_HULLS, id, 'hull');
    // Beside the photos from the water a hull stands about a metre out of it, and its bow half as much again.
    const shipCabins = measured(barge ? 'barge' : 'hullbox', barge ? 1.05 : 0.95, local);
    const hullTop = shipCabins ? (barge ? 1.05 : 0.95) : barge ? 0.9 : 0.7, stripe = shipCabins ? 0.1 + 0.2 * rnd('stripe') : 0.16, gunwale = shipCabins ? stripeHex(hullHex, rnd('gunwale')) : GUNWALE, rise = shipCabins ? (barge ? 0.8 : 0.6) : barge ? 0.55 : 0.25;
    const widthAt = (a: number) => {
      let w = 0;
      for (const [x, y] of pts) { const pa = (x - cx) * ux + (y - cy) * uy; if (Math.abs(pa - a) < L * 0.08) w = Math.max(w, Math.abs((x - cx) * vx + (y - cy) * vy)); }
      return w;
    };
    const stern = widthAt(L * 0.42) >= widthAt(-L * 0.42) ? 1 : -1;
    let sheer = (x: number, y: number) => {
      const f = Math.max(0, Math.min(1, (-stern * ((x - cx) * ux + (y - cy) * uy) / (L / 2) - 0.55) / 0.45));
      return hullTop + rise * f * f;
    };
    // The bow and stern tips along a (where the outline ends), for the rudder, stem fittings and rig.
    const aMin = Math.min(...local.map(p => p[0])), aMax = Math.max(...local.map(p => p[0]));
    const sternTip = stern > 0 ? aMax : aMin, bowTip = stern > 0 ? aMin : aMax;
    /** Half-beam of the drawn hull plan at a (widthAt samples only outline vertices, coarse on long straight sides). */
    const halfAt = (a: number) => crossSection(local, a).width / 2;
    if (near) {
      // G4 near tier: a lofted hull (raked stem, bilge, sheer, rubbing strake) at a low station count.
      const hull = loftedHull(sink, fr, local, stern as 1 | -1, L, W, WATERLINE, hullTop, { hull: hullHex, gunwale, deck: DECK }, L > 30 ? 34 : 26, shipCabins ? { bowSheer: rise } : {});
      sheer = (x: number, y: number) => hull.deckAt((x - cx) * ux + (y - cy) * uy, (x - cx) * vx + (y - cy) * vy);
      rudder(sink, fr, sternTip - stern * 0.3, stern as 1 | -1, hullTop + 0.1, WATERLINE, hullHex);
      for (const [d, sg] of [[1.0, 1], [1.0, -1]] as const) bollard(sink, fr, sternTip - stern * d, sg * Math.min(W / 2 - 0.45, 1.6), sheer(cx + ux * (sternTip - stern * d), cy + uy * (sternTip - stern * d)));
      const fore = bowTip + stern * Math.min(2.2, L * 0.1), foreHalf = halfAt(fore);
      if (foreHalf > 0.9) for (const sg of [-1, 1]) bollard(sink, fr, fore, sg * Math.min(foreHalf - 0.45, 1.4), sheer(cx + ux * fore, cy + uy * fore));
    }
    const flat = pts.flat(), index = near ? [] : earcut(flat);
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = [index[i], index[i + 1], index[i + 2]].map(k => [pts[k][0], pts[k][1], sheer(pts[k][0], pts[k][1])] as V3);
      sink.tri(a, b, c, DECK, [0, 0, 1]);
    }
    let area2 = 0;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) area2 += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1];
    for (let i = 0; i < (near ? 0 : pts.length); i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length], t0 = sheer(x0, y0), t1 = sheer(x1, y1);
      // Outward is right of travel on a counter-clockwise ring.
      const nx = area2 > 0 ? y1 - y0 : y0 - y1, ny = area2 > 0 ? x0 - x1 : x1 - x0;
      sink.quad([x0, y0, WATERLINE], [x1, y1, WATERLINE], [x1, y1, t1 - stripe], [x0, y0, t0 - stripe], hullHex, [nx, ny, 0]);
      sink.quad([x0, y0, t0 - stripe], [x1, y1, t1 - stripe], [x1, y1, t1], [x0, y0, t0], gunwale, [nx, ny, 0]);
    }
    /** A Dutch flag on a staff at the stern, flying aft. */
    const flag = (clear: number) => {
      const staffA = stern * (L / 2 - 0.6);
      if (!(Math.abs(staffA) > clear + 0.4 && widthAt(staffA) > 0.4)) return;
      const z = sheer(cx + ux * staffA, cy + uy * staffA), poleTop = z + 2.4;
      box(staffA - 0.05, staffA + 0.05, -0.05, 0.05, z, poleTop, FRAME);
      for (let kFlag = 0; kFlag < 3; kFlag++) {
        const zt = poleTop - 0.05 - kFlag * 0.22, zb = zt - 0.22, a1 = staffA + stern * 1.0;
        for (const s of [-1, 1]) sink.quad(at(staffA, 0, zb), at(a1, 0, zb), at(a1, 0, zt), at(staffA, 0, zt), FLAG[kFlag], dir(0, s, 0));
      }
    };
    if (shipCabins) {
      const placed = shipCabins(), aft = Math.max(...placed.map(v => stern * (stern > 0 ? v.a1 : v.a0))), front = Math.max(...placed.map(v => -stern * (stern > 0 ? v.a0 : v.a1)));
      // Lights in the hull itself, where the beam is full.
      if (barge || rnd('hull-lights') < 0.45) {
        const n = Math.min(near ? 7 : 5, Math.floor(L / 4)), from = -L * 0.34, step = L * 0.68 / Math.max(1, n);
        for (const sg of [1, -1] as const) for (let k = 0; k < n; k++) { const a = from + step * (k + 0.5), b = halfAt(a); if (b > W / 2 - 0.12) porthole(sink, sideWall(fr, a - 1, a + 1, sg * (b + 0.02), sg), 1, hullTop - stripe - 0.26, 0.14, near); }
      }
      const bowFree = L / 2 - front, mid = -stern * (front + bowFree * 0.42), z = sheer(cx + ux * mid, cy + uy * mid);
      if (bowFree > 1.5 && widthAt(mid) > 0.9 && rnd('bowpot') < 0.65) plant(mid, waterSide * Math.min(0.7, halfAt(mid) * 0.4), z, 'bowpot');
      // A mast that stayed, or the derrick that worked the hold.
      if (barge && bowFree > 2 && rnd('mast') < 0.4) {
        const a = -stern * (front + 0.7), foot = sheer(cx + ux * a, cy + uy * a), high = 4 + 3.5 * rnd('mast-h'), wood = rnd('mast-hex') < 0.6 ? '#a9743f' : '#e9e6dc';
        strut(sink, at(a, 0, foot), at(a, 0, foot + high), 0.17, wood);
        if (near) { strut(sink, at(a, 0, foot + high * 0.92), at(stern * aft * 0.2, 0, Math.max(...placed.map(v => v.ridge)) + 0.5), 0.11, wood); strut(sink, at(a, 0, foot + high * 0.97), at(bowTip + stern * 0.4, 0, hullTop + rise), 0.03, PART_COLOURS.rail); }
      }
      if (near) {
        if (bowFree > 2) windlass(sink, fr, bowTip + stern * Math.min(1.4, L * 0.06), sheer(cx + ux * (bowTip + stern * Math.min(1.4, L * 0.06)), cy + uy * (bowTip + stern * Math.min(1.4, L * 0.06))));
        const bikeA = -stern * (front + 1.1);
        if (bowFree > 3 && halfAt(bikeA) > 1.6 && rnd('bikes') < DECK_LIFE.bikes) bike(sink, fr, bikeA, -waterSide * Math.min(1.1, halfAt(bikeA) - 0.6), sheer(cx + ux * bikeA, cy + uy * bikeA), pick(PART_COLOURS.bikeFrame, id, 'bike0'));
        if (rnd('dinghy') < DECK_LIFE.dinghy) dinghy(sink, fr, 0, waterSide * (W / 2 + 0.85), Math.min(3.4, L * 0.2), pick(PART_COLOURS.dinghy, id, 'dinghy'), WATERLINE);
      }
      if (barge) flag(aft);
      moor(hullTop);
      return { id, tris: sink.tris };
    }
    if (!barge) {
      // A hullbox: one cabin from a short stern deck to a foredeck at the bow, inset from
      // the gunwale and clipped to the hull, so a rounded end narrows the cabin with it.
      // A measured cabin share sets the foredeck; the stern deck stays short.
      const sternDeck = Math.min(1.2, Math.max(0.5, L * 0.03));
      const bowDeck = share ? Math.max(0.8, Math.min(L - sternDeck - 2, L * (1 - share) - sternDeck)) : Math.min(2.4, Math.max(1.2, L * 0.08));
      const c0 = stern > 0 ? -L / 2 + bowDeck : -L / 2 + sternDeck, c1 = stern > 0 ? L / 2 - sternDeck : L / 2 - bowDeck;
      // Scale the hull across about its centreline, so the walls stand 0.3 m inside the
      // gunwale amidships and follow a rounded end in, then cut at the two decks.
      const half = Math.max(0.8, W / 2 - 0.3), k = half / (W / 2);
      const plan = clipPlan(clipPlan(local.map(([a, b]) => [a, b * k] as [number, number]), 0, c0, true), 0, c1, false);
      if (plan.length >= 3) {
        const height = 2.1 + hash(`${id}:height`) * 0.35, top = hullTop + height;
        const world = plan.map(([a, b]) => { const p = at(a, b, 0); return [p[0], p[1]] as [number, number]; });
        if (dress) cabinWalls(world, hullTop, top, cabinHex); else pontoon(world, hullTop, top, null, cabinHex); // walls only: the roof slab caps it
        const cover = P ? receipt.roofCover : 'none';
        const capUp = dress ? ROOF_EDGE.up : 0.14;
        if (dress) {
          const ca = (c0 + c1) / 2, ka = 1 + 2 * ROOF_EDGE.out / (c1 - c0), kb = 1 + ROOF_EDGE.out / half;
          roofEdge(plan.map(([a, b]) => [ca + (a - ca) * ka, b * kb]), top, cover === 'solar' ? SOLAR_BED : roofHex);
        } else pontoon(world, top, top + 0.14, cover === 'solar' ? SOLAR_BED : roofHex, FRAME);
        // Windows only where the cabin side runs straight (full width).
        let w0 = c0 + 0.6, w1 = c1 - 0.6;
        while (w0 < w1 && crossSection(plan, w0).width < 2 * half * 0.97) w0 += 0.25;
        while (w1 > w0 && crossSection(plan, w1).width < 2 * half * 0.97) w1 -= 0.25;
        if (w1 - w0 > 1.6 && P) {
          // G6: mixed widths and one picture window on the water side, small windows and a blank stretch on the quay side.
          const from = stern > 0 ? w0 + 0.1 : w1 - 0.1, to = stern > 0 ? w1 - 0.1 : w0 + 0.1;
          wall(from, to, waterSide * half, hullTop - 0.15, 'hullbox-water', 'hb-w');
          wall(from, to, -waterSide * half, hullTop - 0.15, 'hullbox-quay', 'hb-q');
        } else if (w1 - w0 > 1.6) {
          sideWindows(w0 + 0.3, w1 - 0.3, -half, hullTop + 0.75, hullTop + 1.65, 1.9, 1.2);
          sideWindows(w0 + 0.3, w1 - 0.3, half, hullTop + 0.75, hullTop + 1.65, 1.9, 1.2);
        }
        // A door onto the foredeck in the cabin's bow end, skylights and a stove pipe on the roof.
        const bowEnd = stern > 0 ? c0 - 0.03 : c1 + 0.03, bowDir = dir(-stern, 0, 0);
        sink.quad(at(bowEnd, -0.45, hullTop + 0.05), at(bowEnd, 0.45, hullTop + 0.05), at(bowEnd, 0.45, hullTop + 1.95), at(bowEnd, -0.45, hullTop + 1.95), doorHex, bowDir);
        const roofZ = top + capUp, lights = Math.min(4, Math.floor((c1 - c0) / 4));
        if (cover !== 'none') {
          // G8: the photo's roof class over the cabin roof, clear of the stove pipe's end.
          const r0 = stern > 0 ? w0 : w0 + 1.3, r1 = stern > 0 ? w1 - 1.3 : w1;
          if (cover === 'solar') solarPanels(sink, fr, r0, r1, -half + 0.1, half - 0.1, roofZ, tier);
          else if (cover === 'sedum') sedum(sink, fr, r0, r1, -half + 0.2, half - 0.2, roofZ, tier, rnd);
        }
        for (let k = 0; k < (cover === 'solar' ? 0 : lights); k++) {
          const m = c0 + (c1 - c0) * (k + 0.5) / lights;
          if (hash(`${id}:sky${k}`) < 0.6) sink.quad(at(m - 0.45, -0.4, roofZ + 0.03), at(m + 0.45, -0.4, roofZ + 0.03), at(m + 0.45, 0.4, roofZ + 0.03), at(m - 0.45, 0.4, roofZ + 0.03), SKYLIGHT, [0, 0, 1]);
        }
        pipe(stern > 0 ? c1 - 0.7 : c0 + 0.7, half * 0.5, roofZ);
        const deckMid = stern > 0 ? -L / 2 + bowDeck * 0.55 : L / 2 - bowDeck * 0.55;
        if (hash(`${id}:bowpot`) < 0.6 && widthAt(deckMid) > 0.9) plant(deckMid, 0, sheer(cx + ux * deckMid, cy + uy * deckMid), 'bowpot');
        if (near) {
          // Deck life on the bow deck and alongside (by hash, DECK_LIFE).
          const bikeA = stern > 0 ? c0 - 0.9 : c1 + 0.9;
          if (bowDeck >= 2.2 && halfAt(bikeA) > 1.6 && rnd('bikes') < DECK_LIFE.bikes) bike(sink, fr, bikeA, -waterSide * Math.min(1.1, halfAt(bikeA) - 0.6), sheer(cx + ux * bikeA, cy + uy * bikeA), pick(PART_COLOURS.bikeFrame, id, 'bike0'));
          if (rnd('dinghy') < DECK_LIFE.dinghy) dinghy(sink, fr, (c0 + c1) / 2, waterSide * (W / 2 + 0.85), Math.min(3.4, L * 0.25), pick(PART_COLOURS.dinghy, id, 'dinghy'), WATERLINE);
        }
      }
      moor(hullTop);
      return { id, tris: sink.tris };
    }
    const half = Math.max(0.8, W / 2 - 0.55), k = half / (W / 2);
    // The cabin ends 0.28 L aft of centre; a measured roofed share (cabins + 2.2 m wheelhouse) sets where it starts.
    // Clip the cabin to the inset hull plan so a long cabin on a pointed hull (e.g. w847470320) never overhangs water.
    const rigged = P && receipt.rig === 'location';
    // G4: with no measured share, a woonschip's hold roof runs the full hold (to 0.40 L forward of centre).
    const fore = share ? Math.max(2, Math.min(0.72 * L, share * L - 2.2)) - 0.28 * L : P ? 0.40 * L : 0.34 * L;
    const c0 = Math.min(-fore * stern, 0.28 * L * stern), c1 = Math.max(-fore * stern, 0.28 * L * stern), cabinTop = hullTop + 1.85;
    const cabinPlan = clipPlan(clipPlan(local.map(([a, b]) => [a, b * k] as [number, number]), 0, c0, true), 0, c1, false);
    const roofZ = cabinTop + 0.12;
    // The sailing barge's mast, 0.28 L abaft the stem (Museumhaven tjalken and klippers).
    const aMast = bowTip + stern * 0.28 * L;
    if (cabinPlan.length >= 3 && P && !rigged) {
      // G4: the woonschip lives under its old hold: a low cambered roof the hold's full length on 0.95 m
      // walls, portholes along both sides, skylight hatches on the crown.
      const cover = receipt.roofCover, wallH = 0.95, roofRise = Math.min(0.42, half * 0.2), zE = hullTop + wallH;
      prism(sink, fr, cabinPlan, hullTop, zE, null, cabinHex);
      const roofAt = camberedRoof(sink, fr, cabinPlan, half, zE, roofRise, cover === 'solar' ? SOLAR_BED : roofHex, near ? 4 : 2);
      const crown = roofAt(0);
      let sw0 = c0 + 0.4, sw1 = c1 - 0.4;
      while (sw0 < sw1 && crossSection(cabinPlan, sw0).width < 2 * half * 0.96) sw0 += 0.25;
      while (sw1 > sw0 && crossSection(cabinPlan, sw1).width < 2 * half * 0.96) sw1 -= 0.25;
      if (sw1 - sw0 > 1.4) for (const sg of [-1, 1]) wall(stern > 0 ? sw0 : sw1, stern > 0 ? sw1 : sw0, sg * half, hullTop, 'hold', `hold${sg}`);
      if (cover === 'solar') solarPanels(sink, fr, sw0 + (stern > 0 ? 0 : 1.3), sw1 - (stern > 0 ? 1.3 : 0), -half * 0.75, half * 0.75, crown - 0.05, tier);
      else {
        if (cover === 'sedum') sedum(sink, fr, sw0, sw1, -half * 0.5, half * 0.5, crown - 0.04, tier, rnd);
        const hatches = Math.max(1, Math.floor((c1 - c0) / 4.5));
        for (let kH = 0; kH < hatches; kH++) {
          const m = c0 + (c1 - c0) * (kH + 0.5) / hatches;
          if (crossSection(cabinPlan, m).width < 1.8) continue;
          if (!near) { partBox(sink, fr, m - 0.5, m + 0.5, -0.42, 0.42, crown - 0.05, crown + 0.2, SKYLIGHT, cabinHex); continue; }
          // A pitched skylight (koekoek): coaming, two glazed flaps to a ridge.
          partBox(sink, fr, m - 0.55, m + 0.55, -0.45, 0.45, crown - 0.05, crown + 0.16, null, cabinHex);
          for (const sg of [-1, 1]) sink.quad(at(m - 0.55, sg * 0.45, crown + 0.16), at(m + 0.55, sg * 0.45, crown + 0.16), at(m + 0.55, 0, crown + 0.36), at(m - 0.55, 0, crown + 0.36), SKYLIGHT, dir(0, sg, 2));
          for (const e of [-1, 1]) sink.tri(at(m + e * 0.55, -0.45, crown + 0.16), at(m + e * 0.55, 0.45, crown + 0.16), at(m + e * 0.55, 0, crown + 0.36), cabinHex, dir(e, 0, 0));
        }
      }
      const pots = Math.min(2, Math.floor((c1 - c0) / 5));
      for (let kPot = 0; kPot < pots; kPot++) {
        const pa = c0 + (c1 - c0) * (kPot + 0.5) / (pots + 0.5);
        const cw = crossSection(cabinPlan, pa).width, pb = (kPot % 2 ? 1 : -1) * Math.min(half * 0.5, cw * 0.3);
        if (cw > 1.4 && hash(`${id}:roofpot${kPot}`) < 0.75) plant(pa, pb, roofAt(pb) - 0.05, `roofpot${kPot}`);
      }
      const pipeA = stern > 0 ? c1 - 0.8 : c0 + 0.8;
      const pipeW = crossSection(cabinPlan, pipeA).width, pipeB = Math.min(half * 0.5, pipeW * 0.3);
      if (pipeW > 1.0) pipe(pipeA, pipeB, roofAt(pipeB) - 0.05);
    } else if (cabinPlan.length >= 3 && rigged) {
      // G4 sailing barge: the hold under tarred hatch covers, from abaft the mast to the roef.
      const h0 = Math.min(aMast + stern * 1.2, stern * 0.27 * L), h1 = Math.max(aMast + stern * 1.2, stern * 0.27 * L);
      const hold = clipPlan(clipPlan(cabinPlan, 0, h0, true), 0, h1, false);
      if (hold.length >= 3) {
        prism(sink, fr, hold, hullTop, hullTop + 0.35, null, HATCH_COVER);
        camberedRoof(sink, fr, hold, half, hullTop + 0.35, 0.22, HATCH_COVER, near ? 3 : 2);
      }
    } else if (cabinPlan.length >= 3) {
      const world = cabinPlan.map(([a, b]) => { const p = at(a, b, 0); return [p[0], p[1]] as [number, number]; });
      pontoon(world, hullTop, cabinTop, null, cabinHex);
      pontoon(world, cabinTop, roofZ, roofHex, FRAME);
      let sw0 = c0 + 0.4, sw1 = c1 - 0.4;
      while (sw0 < sw1 && crossSection(cabinPlan, sw0).width < 2 * half * 0.96) sw0 += 0.25;
      while (sw1 > sw0 && crossSection(cabinPlan, sw1).width < 2 * half * 0.96) sw1 -= 0.25;
      if (sw1 - sw0 > 1.4) {
        sideWindows(sw0 + 0.25, sw1 - 0.25, -half, hullTop + 0.55, hullTop + 1.45, 2.1, 1.1);
        sideWindows(sw0 + 0.25, sw1 - 0.25, half, hullTop + 0.55, hullTop + 1.45, 2.1, 1.1);
      }
      // Pots along the cabin roof, the barge dweller's garden, and the stove pipe.
      const pots = Math.min(2, Math.floor((c1 - c0) / 5));
      for (let kPot = 0; kPot < pots; kPot++) {
        const pa = c0 + (c1 - c0) * (kPot + 0.5) / (pots + 0.5);
        const cw = crossSection(cabinPlan, pa).width;
        if (cw > 1.4 && hash(`${id}:roofpot${kPot}`) < 0.75) plant(pa, (kPot % 2 ? 1 : -1) * Math.min(half * 0.5, cw * 0.3), roofZ, `roofpot${kPot}`);
      }
      const pipeA = stern > 0 ? c1 - 0.8 : c0 + 0.8;
      const pipeW = crossSection(cabinPlan, pipeA).width;
      if (pipeW > 1.0) pipe(pipeA, Math.min(half * 0.5, pipeW * 0.3), roofZ);
    }
    const whEnd = Math.min(0.46 * L, 0.33 * L + 2.2), whStart = Math.max(0.29 * L, whEnd - 2.2);
    const w0 = Math.min(whStart * stern, whEnd * stern), w1 = Math.max(whStart * stern, whEnd * stern);
    const sternBeam = Math.min(widthAt(w0), widthAt(w1));
    const wh = Math.max(0.65, Math.min(half, 1.2, sternBeam > 0.8 ? sternBeam - 0.3 : half)), whTop = hullTop + 2.4;
    if (rigged) {
      // The roef: a low aft cabin under a cambered roof, two portholes a side, and the rig.
      const rw = Math.max(0.8, Math.min(half, sternBeam > 0.8 ? sternBeam - 0.25 : half));
      const roef: [number, number][] = [[w0 - 0.6, -rw], [w1, -rw], [w1, rw], [w0 - 0.6, rw]];
      prism(sink, fr, roef, hullTop, hullTop + 1.1, null, cabinHex);
      camberedRoof(sink, fr, roef, rw, hullTop + 1.1, 0.25, roofHex, near ? 3 : 2);
      for (const sg of [-1, 1]) for (const o of [0.3, 0.7]) drawOpening(sink, fr, { a: w0 - 0.6 + (w1 - w0 + 0.6) * o, w: 0.3, kind: 'porthole' }, sg * rw, hullTop, tier);
      const deckAtMast = sheer(cx + ux * aMast, cy + uy * aMast);
      sailingRig(sink, fr, aMast, bowTip + stern * 0.3, stern as 1 | -1, Math.max(0.8, halfAt(aMast), halfAt(aMast + stern * 2.2), halfAt(aMast + stern * 4.4)), deckAtMast, Math.min(16, 3 + 0.45 * L), tier);
    }
    if (near && !rigged) windlass(sink, fr, bowTip + stern * Math.min(1.4, L * 0.06), sheer(cx + ux * (bowTip + stern * Math.min(1.4, L * 0.06)), cy + uy * (bowTip + stern * Math.min(1.4, L * 0.06))));
    if (near && !rigged) {
      const bikeA = bowTip + stern * Math.min(3.4, L * 0.15);
      // A bike on the foredeck, clear of the hold roof (by hash, DECK_LIFE).
      if (halfAt(bikeA) > 1.6 && (stern > 0 ? bikeA < c0 - 0.8 : bikeA > c1 + 0.8) && rnd('bikes') < DECK_LIFE.bikes) bike(sink, fr, bikeA, -waterSide * Math.min(1.0, halfAt(bikeA) - 0.6), sheer(cx + ux * bikeA, cy + uy * bikeA), pick(PART_COLOURS.bikeFrame, id, 'bike0'));
      if (rnd('dinghy') < DECK_LIFE.dinghy) dinghy(sink, fr, (c0 + c1) / 2, waterSide * (W / 2 + 0.85), Math.min(3.4, L * 0.2), pick(PART_COLOURS.dinghy, id, 'dinghy'), WATERLINE);
    }
    if (!rigged) {
    box(w0, w1, -wh, wh, hullTop, whTop, cabinHex);
    box(w0 - 0.15, w1 + 0.15, -wh - 0.15, wh + 0.15, whTop, whTop + 0.12, roofHex, true, FRAME);
    sideWindows(w0 + 0.2, w1 - 0.2, -wh, hullTop + 1.25, hullTop + 2.1, 2.2, 1.5);
    sideWindows(w0 + 0.2, w1 - 0.2, wh, hullTop + 1.25, hullTop + 2.1, 2.2, 1.5);
    // Forward and aft wheelhouse windows so the stuurhut reads as a glazed helm rather than a solid box.
    const ww = Math.max(0.4, wh - 0.22);
    for (const [endA, sgn] of [[w0 - 0.04, -1], [w1 + 0.04, 1]] as const) {
      const fA = endA - sgn * 0.015, nDir = dir(sgn, 0, 0);
      sink.quad(at(fA, -ww - 0.08, hullTop + 1.18), at(fA, ww + 0.08, hullTop + 1.18), at(fA, ww + 0.08, hullTop + 2.18), at(fA, -ww - 0.08, hullTop + 2.18), FRAME, nDir);
      sink.quad(at(endA, -ww, hullTop + 1.26), at(endA, ww, hullTop + 1.26), at(endA, ww, hullTop + 2.1), at(endA, -ww, hullTop + 2.1), GLASS, nDir);
    }
    }
    flag(Math.max(Math.abs(w0), Math.abs(w1)));
    moor(hullTop);
  }
  return { id, tris: sink.tris };
}

/** Group boats by the z14 tile of their first vertex, the building layer's chunk key (z18 for the near tier, houseboatTiers.ts). */
export function houseboatsByTile(boats: readonly Houseboat[], zoom = 14): Map<string, Houseboat[]> {
  const out = new Map<string, Houseboat[]>();
  for (const boat of boats) {
    const [lng, lat] = boat.ring[0];
    const n = 2 ** zoom, rad = lat * Math.PI / 180;
    const key = `${Math.floor(((lng + 180) / 360) * n)}/${Math.floor(((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n)}`;
    let list = out.get(key);
    if (!list) out.set(key, list = []);
    list.push(boat);
  }
  return out;
}

/**
 * z14 boat-tile keys around `riderLngLat` (within `radiusTiles` in x and y) that exist in `boatTiles`.
 * Ensures waterfront and canal tiles near the rider still draw their houseboats even if a tile carries
 * no resident building features yet (or is mostly water).
 */
export function nearbyBoatTiles(
  boatTiles: ReadonlyMap<string, unknown>,
  riderLngLat: readonly [number, number] | null | undefined,
  radiusTiles = 1,
  zoom = 14,
): string[] {
  if (!boatTiles.size || !riderLngLat) return [];
  const [lng, lat] = riderLngLat;
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return [];
  const n = 2 ** zoom, rad = lat * Math.PI / 180;
  const cx = Math.floor(((lng + 180) / 360) * n);
  const cy = Math.floor(((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n);
  const out: string[] = [];
  for (let dx = -radiusTiles; dx <= radiusTiles; dx++) {
    for (let dy = -radiusTiles; dy <= radiusTiles; dy++) {
      const key = `${cx + dx}/${cy + dy}`;
      if (boatTiles.has(key)) out.push(key);
    }
  }
  return out;
}

/** Landmark types that can be aboard a boat. A crane, statue or memorial on
 *  the quay beside a moored boat is not the boat (Kraan 2868 stands 4 m from
 *  one). */
const ABOARD_TYPES = new Set(['museum', 'hotel', 'restaurant', 'cafe', 'bar', 'gallery', 'theatre', 'attraction']);
/** m — a landmark point this close to a hull's outline is on that boat. The
 *  Houseboat Museum's OSM node sits 1.8 m outside the Hendrika Maria's traced
 *  outline; the nearest quay-side landmark is 3.9 m from its boat. */
export const ABOARD_TOLERANCE_M = 3;

/**
 * The houseboat a landmark is, for a landmark with no building of its own:
 * the Houseboat Museum is a barge, so `landmark-buildings.json` (a join on
 * building ways) has nothing for it and the card lit nothing (user report
 * 2026-10-03, "houseboat museum doesn't light up yellow"). The point must lie
 * inside a boat's outline or within `ABOARD_TOLERANCE_M` of it, and the
 * landmark must be a kind of place a boat can be.
 */
export function boatForLandmark(boats: readonly Houseboat[], lngLat: readonly [number, number], type: string | undefined): string | null {
  if (!type || !ABOARD_TYPES.has(type)) return null;
  const [lng, lat] = lngLat;
  const mx = 111320 * Math.cos(lat * Math.PI / 180), my = 110540;
  let best: string | null = null, bestDistance = ABOARD_TOLERANCE_M;
  for (const boat of boats) {
    const ring = boat.ring;
    if (Math.abs((ring[0][0] - lng) * mx) > 200 || Math.abs((ring[0][1] - lat) * my) > 200) continue;
    let inside = false, nearest = Infinity;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const ax = (ring[j][0] - lng) * mx, ay = (ring[j][1] - lat) * my;
      const bx = (ring[i][0] - lng) * mx, by = (ring[i][1] - lat) * my;
      if ((ay > 0) !== (by > 0) && 0 < ax + (bx - ax) * (0 - ay) / (by - ay)) inside = !inside;
      const dx = bx - ax, dy = by - ay;
      const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
      nearest = Math.min(nearest, Math.hypot(ax + t * dx, ay + t * dy));
    }
    if (inside) return boat.id;
    if (nearest <= bestDistance) { best = boat.id; bestDistance = nearest; }
  }
  return best;
}
