// `own-map-v1/overview.json`: the whole-city flat map, from our own extracts.
// Built by scripts/own-map/build-own-map.ts. Coordinates are integers in
// `unit` metres in the ownMap frame (frame.ts), each line/ring delta-coded
// (first pair absolute), so the JSON gzips small.

import type { Vec2 } from './frame';
import type { Box, PolygonSource } from './geometry';
import { MadeOnRead, type Listed } from '../rendererShared/packedLine';

export const STREET_CLASSES = ['major', 'secondary', 'tertiary', 'minor', 'service', 'cycle', 'path'] as const;
export type StreetClass = typeof STREET_CLASSES[number];

/** OSM `highway` → drawing class. Busways are drawn like service roads. */
export function streetClassOf(highway: string | undefined): StreetClass | null {
  switch (highway) {
    case 'motorway': case 'motorway_link': case 'trunk': case 'trunk_link': case 'primary': case 'primary_link': return 'major';
    case 'secondary': case 'secondary_link': return 'secondary';
    case 'tertiary': case 'tertiary_link': return 'tertiary';
    case 'residential': case 'unclassified': case 'living_street': case 'pedestrian': case 'road': return 'minor';
    case 'service': case 'busway': return 'service';
    case 'cycleway': return 'cycle';
    case 'footway': case 'path': case 'steps': case 'track': case 'bridleway': return 'path';
    default: return null;
  }
}

/** Landuse drawing classes (v2). OSM landuse/natural/leisure values map onto these (`landuseClassOf`). */
export const LANDUSE_CLASSES = ['green', 'wood', 'wetland', 'sport', 'cemetery', 'allotments', 'farmland', 'industrial', 'construction', 'sand'] as const;
export type LanduseClass = typeof LANDUSE_CLASSES[number];

export function landuseClassOf(kind: string | undefined): LanduseClass | null {
  switch (kind) {
    case 'grass': case 'meadow': case 'recreation_ground': case 'village_green': case 'grassland': case 'dog_park': return 'green';
    case 'forest': case 'wood': case 'scrub': case 'heath': return 'wood';
    case 'wetland': return 'wetland';
    case 'pitch': case 'sports_centre': case 'stadium': case 'golf_course': case 'track': case 'playground': return 'sport';
    case 'cemetery': return 'cemetery';
    case 'allotments': return 'allotments';
    case 'farmland': case 'orchard': case 'greenhouse_horticulture': case 'plant_nursery': return 'farmland';
    case 'industrial': case 'commercial': case 'retail': case 'railway': case 'port': case 'military': case 'brownfield': return 'industrial';
    case 'construction': return 'construction';
    case 'beach': case 'sand': return 'sand';
    default: return null;
  }
}

/** Track kinds (v2), OSM `railway` values. */
export const RAIL_KINDS = ['rail', 'light_rail', 'subway', 'tram', 'narrow_gauge', 'monorail', 'funicular'] as const;
export type RailKind = typeof RAIL_KINDS[number];
export const RAIL_TUNNEL = 1, RAIL_BRIDGE = 2, RAIL_SERVICE = 4;

export interface OverviewFile {
  version: 1 | 2;
  frame: { origin: [number, number]; kx: number; ky: number };
  unit: number;
  bounds: [number, number, number, number];
  names: string[];
  /** Polygons; each ring delta-coded. */
  water: number[][][];
  /** [nameIndex | -1, ...rings] */
  parks: Array<[number, ...number[][]]>;
  /** [classIndex, nameIndex | -1, ...delta-coded line] */
  streets: number[][];
  /** Named water centrelines, for water labels: [nameIndex, ...line] */
  waterLines: number[][];
  /** Neighbourhoods: [nameIndex, labelX, labelY] (unit integers, absolute). */
  hoods: number[][];
  /** v2: [classIndex, ...rings] (LANDUSE_CLASSES). */
  landuse?: number[][][];
  /** v2: [kindIndex, flags, ...line] (RAIL_KINDS; flags RAIL_TUNNEL | RAIL_BRIDGE | RAIL_SERVICE). */
  rail?: number[][];
  /** v2: pier areas (one ring each) and pier lines. */
  piers?: number[][];
  pierLines?: number[][];
  /** v2: neighbourhood outlines (closed rings), for the dashed boundaries. */
  hoodRings?: number[][];
  /** The channels under bridges that `water` leaves out (underBridges.ts), one ring each: read by `isWater`, never drawn. */
  underBridges?: number[][];
  sources: string[];
}

export function encodeLine(points: readonly Vec2[], unit: number): number[] {
  const out: number[] = [];
  let px = 0, py = 0;
  points.forEach(([x, y], i) => {
    const qx = Math.round(x / unit), qy = Math.round(y / unit);
    if (i > 0 && qx === px && qy === py) return;
    out.push(i === 0 ? qx : qx - px, i === 0 ? qy : qy - py);
    px = qx; py = qy;
  });
  return out;
}

export function decodeLine(data: readonly number[], unit: number, start = 0): Vec2[] {
  const out: Vec2[] = [];
  let x = 0, y = 0;
  for (let i = start; i + 1 < data.length; i += 2) {
    x += data[i]; y += data[i + 1];
    out.push([x * unit, y * unit]);
  }
  return out;
}

export interface OverviewStreet { cls: StreetClass; name: string; points: Vec2[] }

/** Plain arrays, so a worker can hand them over (overviewPool.ts). */
export interface PackedLines { coords: Int32Array; starts: Int32Array }
/** `first`: each polygon's first ring among the lines, and the total. */
export interface PackedPolygons { rings: PackedLines; first: Int32Array }

/**
 * Many lines or rings as quantised coordinates in one Int32Array (running sums of the file's deltas, so `x * unit`
 * gives exactly the doubles `decodeLine` gives). The overview lives as long as the ride: held as `Vec2[]` its streets,
 * water and landuse were 35 MB of the page on a phone, packed they are 6 MB, and a ride reads only what is near it.
 */
export class LineStore {
  readonly coords: Int32Array;
  readonly starts: Int32Array;
  constructor(packed: PackedLines, readonly unit: number) { this.coords = packed.coords; this.starts = packed.starts; }
  /** Delta-coded rows; each line starts `skip` numbers into its row. */
  static pack(rows: readonly (readonly number[])[], skip = 0): PackedLines {
    let total = 0;
    for (const row of rows) total += Math.max(0, (row.length - skip) >> 1) * 2;
    const coords = new Int32Array(total), starts = new Int32Array(rows.length + 1);
    let at = 0;
    rows.forEach((row, r) => {
      starts[r] = at;
      let x = 0, y = 0;
      for (let i = skip; i + 1 < row.length; i += 2) { x += row[i]; y += row[i + 1]; coords[at++] = x; coords[at++] = y; }
    });
    starts[rows.length] = at;
    return { coords, starts };
  }
  get length(): number { return this.starts.length - 1; }
  /** Line `i` as points, made afresh on every call. */
  line(i: number): Vec2[] {
    const out: Vec2[] = [], u = this.unit, c = this.coords;
    for (let k = this.starts[i], end = this.starts[i + 1]; k < end; k += 2) out.push([c[k] * u, c[k + 1] * u]);
    return out;
  }
  lines(): Vec2[][] { return Array.from({ length: this.length }, (_, i) => this.line(i)); }
  /** `boxOf(line(i))` without the points. */
  box(i: number): Box {
    const u = this.unit, c = this.coords;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let k = this.starts[i], end = this.starts[i + 1]; k < end; k += 2) {
      const x = c[k] * u, y = c[k + 1] * u;
      if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y;
    }
    return [x0, y0, x1, y1];
  }
  /** `pointInRing(x, y, line(i))` without the points. */
  ringContains(i: number, x: number, y: number): boolean {
    const u = this.unit, c = this.coords, a = this.starts[i], b = this.starts[i + 1];
    let inside = false;
    for (let k = a, j = b - 2; k < b; j = k, k += 2) {
      const xi = c[k] * u, yi = c[k + 1] * u, xj = c[j] * u, yj = c[j + 1] * u;
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }
}

/** Polygons (ring 0 outer, the rest holes) over a LineStore: what `isWater` reads for the whole ride. */
export class PolygonStore implements PolygonSource {
  private readonly rings: LineStore;
  private readonly first: Int32Array;
  constructor(packed: PackedPolygons, unit: number) { this.rings = new LineStore(packed.rings, unit); this.first = packed.first; }
  static pack(polygons: readonly (readonly (readonly number[])[])[]): PackedPolygons {
    const first = new Int32Array(polygons.length + 1);
    polygons.forEach((p, i) => { first[i + 1] = first[i] + p.length; });
    return { rings: LineStore.pack(polygons.flat()), first };
  }
  get length(): number { return this.first.length - 1; }
  polygon(i: number): Vec2[][] {
    const out: Vec2[][] = [];
    for (let r = this.first[i]; r < this.first[i + 1]; r++) out.push(this.rings.line(r));
    return out;
  }
  polygons(): Vec2[][][] { return Array.from({ length: this.length }, (_, i) => this.polygon(i)); }
  box(i: number): Box { return this.first[i] < this.first[i + 1] ? this.rings.box(this.first[i]) : [Infinity, Infinity, -Infinity, -Infinity]; }
  contains(i: number, x: number, y: number): boolean {
    const a = this.first[i], b = this.first[i + 1];
    if (a === b || !this.rings.ringContains(a, x, y)) return false;
    for (let r = a + 1; r < b; r++) if (this.rings.ringContains(r, x, y)) return false;
    return true;
  }
}

/** A street whose points are decoded from the packed store on every read. */
class PackedStreet implements OverviewStreet {
  constructor(readonly cls: StreetClass, readonly name: string, private readonly store: LineStore, private readonly index: number) {}
  get points(): Vec2[] { return this.store.line(this.index); }
}

export interface OverviewTrack { kind: RailKind; tunnel: boolean; bridge: boolean; service: boolean; points: Vec2[] }
export interface OverviewPark { name: string; rings: Vec2[][] }
/**
 * The overview, decoded on read: every `points`, `rings` and whole-city list below is made afresh from packed
 * coordinates each time it is read (LineStore), so read it once where it is used and don't hold on to it. The lists
 * make their items on read too: the city's 86,000 streets are no objects on the page.
 */
export interface OverviewData {
  bounds: [number, number, number, number];
  readonly water: Vec2[][][];
  /** `water` packed, for whoever needs it all ride long (engine/waterIndex.ts). */
  waterStore: PolygonStore;
  parks: Listed<OverviewPark>;
  streets: Listed<OverviewStreet>;
  waterLines: Listed<{ name: string; points: Vec2[] }>;
  hoods: Array<{ name: string; at: Vec2 }>;
  landuse: Listed<{ cls: LanduseClass; rings: Vec2[][] }>;
  rail: Listed<OverviewTrack>;
  readonly piers: Vec2[][];
  readonly pierLines: Vec2[][];
  readonly hoodRings: Vec2[][];
  underBridges: PolygonStore;
}

/** The overview file with every coordinate in a few flat arrays and every class and name as numbers beside them. */
export interface PackedOverview {
  bounds: [number, number, number, number]; unit: number; names: string[]; hoods: number[][];
  streets: PackedLines; streetKinds: Uint8Array; streetNames: Int32Array;
  water: PackedPolygons; underBridges: PackedPolygons;
  parks: PackedPolygons; parkNames: Int32Array;
  landuse: PackedPolygons; landuseKinds: Uint8Array;
  waterLines: PackedLines; waterNames: Int32Array;
  rail: PackedLines; railKinds: Uint8Array; railFlags: Uint8Array;
  piers: PackedLines; pierLines: PackedLines; hoodRings: PackedLines;
}

export function packOverview(file: OverviewFile): PackedOverview {
  if (file.version !== 1 && file.version !== 2) throw new Error(`own-map overview: unsupported version ${file.version}`);
  const landuse = file.landuse ?? [], rail = file.rail ?? [];
  return {
    bounds: file.bounds, unit: file.unit, names: file.names, hoods: file.hoods,
    streets: LineStore.pack(file.streets, 2), streetKinds: Uint8Array.from(file.streets, r => r[0]), streetNames: Int32Array.from(file.streets, r => r[1]),
    water: PolygonStore.pack(file.water), underBridges: PolygonStore.pack((file.underBridges ?? []).map(r => [r])),
    parks: PolygonStore.pack(file.parks.map(([, ...rings]) => rings as number[][])), parkNames: Int32Array.from(file.parks, r => r[0]),
    landuse: PolygonStore.pack(landuse.map(([, ...rings]) => rings)), landuseKinds: Uint8Array.from(landuse, r => r[0][0]),
    waterLines: LineStore.pack(file.waterLines, 1), waterNames: Int32Array.from(file.waterLines, r => r[0]),
    rail: LineStore.pack(rail, 2), railKinds: Uint8Array.from(rail, r => r[0]), railFlags: Uint8Array.from(rail, r => r[1]),
    piers: LineStore.pack(file.piers ?? []), pierLines: LineStore.pack(file.pierLines ?? []), hoodRings: LineStore.pack(file.hoodRings ?? []),
  };
}

export function openOverview(p: PackedOverview): OverviewData {
  const u = p.unit, name = (i: number) => (i >= 0 ? p.names[i] ?? '' : '');
  const lines = (packed: PackedLines) => new LineStore(packed, u), polygons = (packed: PackedPolygons) => new PolygonStore(packed, u);
  const waterStore = polygons(p.water), streets = lines(p.streets), parks = polygons(p.parks), landuse = polygons(p.landuse);
  const waterLines = lines(p.waterLines), rail = lines(p.rail), piers = lines(p.piers), pierLines = lines(p.pierLines), hoodRings = lines(p.hoodRings);
  return {
    bounds: p.bounds,
    get water() { return waterStore.polygons(); },
    waterStore,
    parks: new MadeOnRead(p.parkNames.length, i => ({ name: name(p.parkNames[i]), get rings() { return parks.polygon(i); } })),
    streets: new MadeOnRead(p.streetNames.length, i => new PackedStreet(STREET_CLASSES[p.streetKinds[i]], name(p.streetNames[i]), streets, i)),
    waterLines: new MadeOnRead(p.waterNames.length, i => ({ name: name(p.waterNames[i]), get points() { return waterLines.line(i); } })),
    hoods: p.hoods.map(([n, x, y]) => ({ name: name(n), at: [x * u, y * u] as Vec2 })),
    landuse: new MadeOnRead(p.landuseKinds.length, i => ({ cls: LANDUSE_CLASSES[p.landuseKinds[i]], get rings() { return landuse.polygon(i); } })),
    rail: new MadeOnRead(p.railKinds.length, i => {
      const flags = p.railFlags[i];
      return { kind: RAIL_KINDS[p.railKinds[i]], tunnel: !!(flags & RAIL_TUNNEL), bridge: !!(flags & RAIL_BRIDGE), service: !!(flags & RAIL_SERVICE), get points() { return rail.line(i); } };
    }),
    get piers() { return piers.lines(); },
    get pierLines() { return pierLines.lines(); },
    get hoodRings() { return hoodRings.lines(); },
    underBridges: polygons(p.underBridges),
  };
}

export const decodeOverview = (file: OverviewFile): OverviewData => openOverview(packOverview(file));
