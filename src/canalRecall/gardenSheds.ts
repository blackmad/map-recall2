/**
 * Garden sheds: the small back-garden pands (a quarter of the BAG, 108k of 347k footprints are under 25 m2).
 *
 * User 2026-10-13, Willem de Zwijgerlaan: "does every one of these houses have an auxiliary building?" Mostly yes:
 * BAG holds them as pands, 6 m2 boxes 2.2-2.6 m tall, and the city drew each as a full building in a random
 * bright side colour. A shed is a pand that is
 *   - small: under 25 m2, or under 40 m2 with eaves under 3.2 m, and
 *   - not street-facing: no street that can carry a front door (streetFronts.ts FRONT_HIGHWAYS) within 6 m of any
 *     footprint edge. A kiosk or a corner shop on a street is small too, but it stands on one.
 * and it is drawn as a low flat-roofed box in a muted weathered colour, no windows, at its own 3DBAG height (the
 * tile's `height` is the 3DBAG roof height; a shed with no height is 2.6 m, not the 5 m storey default), and not
 * at all below the near tier.
 *
 * Pure: the chunk builder gives it the streets it already has. Without streets nothing is classified.
 */

import type { SegmentGrid } from './streetFronts.js';

export const SHED_MAX_AREA_M2 = 25;
export const SHED_LOW_MAX_AREA_M2 = 40;
export const SHED_LOW_EAVES_M = 3.2;
/** A street this close to any footprint edge makes the pand street-facing. */
export const SHED_STREET_REACH_M = 6;
/** The height of a shed whose pand carries none (the generic default is 5 m, a storey and a half too much). */
export const SHED_DEFAULT_HEIGHT_M = 2.6;
/**
 * Lane bare-walls-20261211 (default on since the ?world=live frames of 2026-12-11; `?shedEaves=0` / SHED_EAVES=0 off; feedback a31904f5): a small footprint alone made a shed,
 * whatever its height, so an 11.5 m stair tower beside a 1986 block (pand 0363100012218959, 14 m2) drew as a bare
 * shed box. Now a pand whose eaves stand above this is never a shed (2,939 such pands drew as sheds). `=0`: as before.
 */
export const SHED_MAX_EAVES_M = 4.5;
export function shedEavesEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]shedEaves=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v !== '0';
}
let shedEavesCached: boolean | undefined;
/** The flag for this page, worker (withWorkerFlags forwards it) or process; a test may set `__canalRecallShedEaves`. */
export function shedEavesOn(): boolean {
  const g = globalThis as { __canalRecallShedEaves?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallShedEaves === 'boolean') return g.__canalRecallShedEaves;
  return (shedEavesCached ??= shedEavesEnabled(g.location?.search ?? null, g.process?.env?.SHED_EAVES ?? null));
}

/** Weathered timber, tarred board, grey render and moss green: nothing a wall palette would pick. */
export const SHED_WALL_HEXES: readonly string[] = ['#8a8274', '#7b7568', '#6f7a70', '#857a69', '#767a7c', '#8d8576'];
/** A tarred flat roof, darker than every wall above. */
export const SHED_LID_HEX = '#4d4f4f';

const M_PER_DEG_LAT = 110_540;

export type ShedFacts = { areaM2: number; eavesM: number | null | undefined };

/** Small enough to be a shed, whatever it stands next to. */
export function isShedSized({ areaM2, eavesM }: ShedFacts): boolean {
  if (!(areaM2 > 0)) return false;
  if (areaM2 < SHED_MAX_AREA_M2) return true;
  return areaM2 < SHED_LOW_MAX_AREA_M2 && typeof eavesM === 'number' && eavesM < SHED_LOW_EAVES_M;
}

/** Outer-ring area in square metres of a footprint given as [lng, lat] rings (first ring outer; holes ignored). */
export function ringAreaM2(ring: ReadonlyArray<readonly number[]>): number {
  if (ring.length < 4) return 0;
  const lat0 = ring[0][1], kx = 111_320 * Math.cos(lat0 * Math.PI / 180);
  let s = 0;
  for (let i = 0; i + 1 < ring.length; i++) {
    const ax = (ring[i][0] - ring[0][0]) * kx, ay = (ring[i][1] - lat0) * M_PER_DEG_LAT;
    const bx = (ring[i + 1][0] - ring[0][0]) * kx, by = (ring[i + 1][1] - lat0) * M_PER_DEG_LAT;
    s += ax * by - bx * ay;
  }
  return Math.abs(s) / 2;
}

const segSegDist = (a: [number, number], b: [number, number], c: [number, number], d: [number, number]): number => {
  const point = (p: [number, number], s: [number, number], t: [number, number]) => {
    const dx = t[0] - s[0], dy = t[1] - s[1], l2 = dx * dx + dy * dy, u = l2 ? Math.max(0, Math.min(1, ((p[0] - s[0]) * dx + (p[1] - s[1]) * dy) / l2)) : 0;
    return Math.hypot(p[0] - s[0] - u * dx, p[1] - s[1] - u * dy);
  };
  const cross = (p: [number, number], q: [number, number], r: [number, number]) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  if (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0) return 0;
  return Math.min(point(a, c, d), point(b, c, d), point(c, a, b), point(d, a, b));
};

/**
 * Is a street within `reach` metres of any footprint edge? `ring` is the outer ring in metres from the same origin
 * as the grid's segments.
 */
export function streetWithin(ring: ReadonlyArray<readonly [number, number]>, streets: SegmentGrid, reach = SHED_STREET_REACH_M): boolean {
  if (ring.length < 3) return false;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  for (const s of streets.near(x0 - reach, y0 - reach, x1 + reach, y1 + reach)) {
    const a: [number, number] = [streets.segs[s * 4], streets.segs[s * 4 + 1]], b: [number, number] = [streets.segs[s * 4 + 2], streets.segs[s * 4 + 3]];
    for (let i = 0; i < ring.length; i++) {
      const c = ring[i] as [number, number], d = ring[(i + 1) % ring.length] as [number, number];
      if (segSegDist(a, b, c, d) <= reach) return true;
    }
  }
  return false;
}

type ShedFeature = { properties: Record<string, unknown>; geometry: unknown };

/** The outer ring of a one-polygon feature as [lng, lat]; null for multipolygons and anything else. */
function outerRing(geometry: unknown): number[][] | null {
  const g = geometry as { type?: string; coordinates?: number[][][] | number[][][][] } | null;
  const polygon = g?.type === 'Polygon' ? g.coordinates as number[][][] : g?.type === 'MultiPolygon' && (g.coordinates as number[][][][]).length === 1 ? (g.coordinates as number[][][][])[0] : null;
  return polygon?.[0] && polygon[0].length >= 4 ? polygon[0] : null;
}

/** A tile feature's eaves: the 3DBAG eave when the tile carries it, the planned eave, else the roof height. */
export function eavesOf(properties: Record<string, unknown>): number | null {
  for (const key of ['eaves', 'roofEavesHeightM', 'height'] as const) {
    const v = properties[key];
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) return v;
  }
  return null;
}

/**
 * Holiday parks: rows of real cabins of 14 to 45 m2 on the water, with a door, windows and mostly a pitched roof. By size
 * they are sheds, so each drew as a blank box; from the Uitdammerdijk they read as grey towers (52.38660, 5.01845,
 * 2026-12-25). Found by grouping free-standing pands of that size where many roofs are pitched, then each group checked on
 * the PDOK aerial photo. The other groups were garages and allotment huts (allotments keep their plain huts, David
 * 2026-10-13). [west, south, east, north]; `tiled`: red tiles among the grey roofs. Drawn by allotmentHouses.ts.
 */
export const HOLIDAY_PARKS: ReadonlyArray<{ name: string; box: readonly [number, number, number, number]; tiled?: boolean }> = [
  { name: 'Uitdammerdijk, campsite', box: [5.0128, 52.38446, 5.01868, 52.38675] },
  { name: 'Uitdammerdijk, west', box: [5.01026, 52.38597, 5.01161, 52.38638] },
  { name: 'Uitdammerdijk, north', box: [5.01292, 52.39474, 5.01397, 52.39551] },
  { name: 'Muiderberg, cabins round the green', box: [5.12063, 52.32641, 5.12193, 52.32743], tiled: true },
  { name: 'Nieuwe Meer, cabins round the harbour', box: [4.8514, 52.33419, 4.85249, 52.33523] },
];
export const CABIN_MIN_AREA_M2 = 14, CABIN_MAX_AREA_M2 = 45, CABIN_MIN_HEIGHT_M = 2.2;

/** The holiday park this pand is a cabin of, else null. A cabin draws as a small wooden house, not as a shed. */
export function holidayPark(feature: ShedFeature): (typeof HOLIDAY_PARKS)[number] | null {
  const ring = outerRing(feature.geometry);
  if (!ring) return null;
  const [lng, lat] = ring[0], park = HOLIDAY_PARKS.find(({ box: [w, s, e, n] }) => lng >= w && lng <= e && lat >= s && lat <= n);
  if (!park) return null;
  const area = ringAreaM2(ring), height = Number(feature.properties.height);
  return area >= CABIN_MIN_AREA_M2 && area < CABIN_MAX_AREA_M2 && height >= CABIN_MIN_HEIGHT_M && height <= SHED_MAX_EAVES_M ? park : null;
}
export const isHolidayCabin = (feature: ShedFeature): boolean => holidayPark(feature) !== null;

/**
 * Is this feature a garden shed? Needs the streets near it (flat segments in metres from `origin`, the chunk
 * builder's own); with none known it is never a shed, so a kiosk is never lost to a missing street file.
 * A building with a mapped facade, a shop, a landmark role or a min height is not a shed.
 */
export function isGardenShed(feature: ShedFeature, streets: SegmentGrid | null, origin: { lng: number; lat: number }): boolean {
  if (!streets) return false;
  const p = feature.properties;
  if (p.allotmentHouse || p.kitWall || p.kitRoof || p.frontCarrier || p.largeTier || p.monumentGable || p.shopTemplate || p.shopKind || p.shopSignature || p.shopChain) return false;
  // A transformer house stands in public space, not in a garden (industrial/industrialKit.ts `utility`).
  if (p.industrial === 'utility') return false;
  // House rows: a chunk-owned pand's street wall slab (houseLine/rowFront.ts rowWallSlab) is a house front, never a shed.
  if (p.rowWallOnly) return false;
  if (Number(p.minHeight) > 0.5) return false;
  const ring = outerRing(feature.geometry);
  if (!ring) return false;
  if (!isShedSized({ areaM2: ringAreaM2(ring), eavesM: eavesOf(p) })) return false;
  if (shedEavesOn() && (eavesOf(p) ?? 0) > SHED_MAX_EAVES_M) return false;
  if (isHolidayCabin(feature)) return false;
  const kx = 111_320 * Math.cos(origin.lat * Math.PI / 180);
  const local = ring.slice(0, -1).map(([lng, lat]) => [(lng - origin.lng) * kx, (lat - origin.lat) * M_PER_DEG_LAT] as [number, number]);
  return !streetWithin(local, streets);
}

/**
 * A shed that stands on a street: shed-sized and low, but isGardenShed keeps it whole because a street runs within
 * SHED_STREET_REACH_M (it could be a kiosk). Nothing read says it is one, so it is the back of a garden: in the new-town
 * rows of the south-east and the north the brick storage sheds of a whole terrace line the cycle path. Each drew as a
 * building of its own, in green, white, red and yellow brick from the identity palette (random ride 9, Vreeswijkpad,
 * 2026-12-22). It takes the wall of the house it belongs to (look/annexes.ts houseNear). One with a measured wall, a shop,
 * a kit or a stated front keeps what it has.
 */
export function isStreetShed(feature: ShedFeature, streets: SegmentGrid | null): boolean {
  if (!streets) return false;
  const p = feature.properties, eaves = eavesOf(p);
  if (p.allotmentHouse || p.kitWall || p.kitRoof || p.frontCarrier || p.largeTier || p.industrial || p.monumentGable || p.rowWallOnly || p.gardenRoom || p.retailFront
    || p.shop || p.shopTemplate || p.shopKind || p.shopSignature || p.shopChain) return false;
  // A facade named `*-prior*` is a guess from the year; any other was read.
  if (typeof p.facade === 'string' ? !/-prior/.test(p.facade) : p.facadeStyle) return false;
  if (Number(p.minHeight) > 0.5 || wallMeasured(p) || isHolidayCabin(feature)) return false;
  const ring = outerRing(feature.geometry);
  return !!ring && eaves !== null && eaves <= SHED_LOW_EAVES_M && isShedSized({ areaM2: ringAreaM2(ring), eavesM: eaves });
}

const hash = (text: string): number => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
};
export const shedWallHex = (id: string): string => SHED_WALL_HEXES[Math.floor(hash(`${id}:shed`) * SHED_WALL_HEXES.length)];

/** A shed's height: its own, or the shed default when the pand carries none (or a storey default). */
export const shedHeightM = (properties: Record<string, unknown>): number => {
  const h = Number(properties.height);
  return Number.isFinite(h) && h > 0 ? h : SHED_DEFAULT_HEIGHT_M;
};

/**
 * Street annexes (lane shops-ride-review-20261211, pose `postwar-row`: Theodorus Dobbestraat, Slotermeer, rider
 * [4.833002, 52.379227], heading 284). The 1953-54 flats Burgemeester De Vlugtlaan 51-59 have a row of brick storage
 * annexes (bergingen, pands 0363100012202158-173, 2.6-3.5 m, one yellow door each) along their back street. The street
 * is wide (pavement and a parking lane), so its centreline lies 8-10 m off, past SHED_STREET_REACH_M, and each annex
 * drew as a back-garden shed: a windowless box in a hashed weathered colour. A shed-sized pand is a street annex when
 * it stands against a much taller building (within ANNEX.touchM of a footprint at least ANNEX.ratio times its eaves and
 * ANNEX.minParentM tall) and a street lies within ANNEX.reachM: it takes the parent's wall and one door
 * (utilityKiosk.ts asUtilityKiosk), not a shed's colour. A pand with a shop keeps its own front (never an annex).
 * `?streetAnnex=0` (env STREET_ANNEX=0): every such pand a shed, as before.
 */
export const ANNEX = { reachM: 12, touchM: 0.5, minParentM: 6, ratio: 2 } as const;
export function streetAnnexEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]streetAnnex=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v !== '0';
}
let streetAnnexCached: boolean | undefined;
/** The flag for this page, worker (engine/workerPool.ts forwards it) or process; a test may set `__canalRecallStreetAnnex`. */
export function streetAnnexOn(): boolean {
  const g = globalThis as { __canalRecallStreetAnnex?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallStreetAnnex === 'boolean') return g.__canalRecallStreetAnnex;
  return (streetAnnexCached ??= streetAnnexEnabled(g.location?.search ?? null, g.process?.env?.STREET_ANNEX ?? null));
}

type LocalRing = Array<[number, number]>;
/** The least distance between two rings' edges (metres), 0 when they cross. */
function ringGap(a: LocalRing, b: LocalRing): number {
  let best = Infinity;
  for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) {
    const d = segSegDist(a[i], a[(i + 1) % a.length], b[j], b[(j + 1) % b.length]);
    if (d < best) best = d;
    if (best === 0) return 0;
  }
  return best;
}

/**
 * The id of the building a shed-sized `feature` is a street annex of, or null: called for the pands isGardenShed has
 * made sheds. `others` are the chunk's and its context's features (the parent may stand in the next tile).
 */
export function streetAnnexParent(feature: ShedFeature, others: readonly ShedFeature[], streets: SegmentGrid | null, origin: { lng: number; lat: number }): string | null {
  if (!streets) return null;
  const p = feature.properties;
  if (p.shopTemplate || p.shopKind || p.shopSignature || p.shopChain || p.gardenRoom) return null;
  const ring = outerRing(feature.geometry);
  if (!ring) return null;
  const kx = 111_320 * Math.cos(origin.lat * Math.PI / 180);
  const local = (r: number[][]): LocalRing => r.slice(0, -1).map(([lng, lat]) => [(lng - origin.lng) * kx, (lat - origin.lat) * M_PER_DEG_LAT] as [number, number]);
  const mine = local(ring);
  if (!streetWithin(mine, streets, ANNEX.reachM)) return null;
  const tall = Math.max(ANNEX.minParentM, ANNEX.ratio * (eavesOf(p) ?? SHED_DEFAULT_HEIGHT_M));
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of mine) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  let best: { id: string; h: number } | null = null;
  for (const o of others) {
    if (o === feature || o.properties.id === p.id) continue;
    const h = Number(o.properties.height);
    if (!(h >= tall) || Number(o.properties.minHeight) > 0.5) continue;
    const r = outerRing(o.geometry);
    if (!r) continue;
    const theirs = local(r);
    const m = ANNEX.touchM;
    if (theirs.every(([x]) => x < x0 - m) || theirs.every(([x]) => x > x1 + m) || theirs.every(([, y]) => y < y0 - m) || theirs.every(([, y]) => y > y1 + m)) continue;
    if (ringGap(mine, theirs) > ANNEX.touchM) continue;
    if (!best || h > best.h) best = { id: String(o.properties.id), h };
  }
  return best?.id ?? null;
}

const HEX = /^#[0-9a-f]{6}$/i;
/** The first mapped wall hex (sideColour, colour, color), measured or not. */
export function mappedWallHex(p: Record<string, unknown>): string | undefined {
  return [p.sideColour, p.colour, p.color].find(v => typeof v === 'string' && HEX.test(v)) as string | undefined;
}
/**
 * Whether a pand's wall colour is measured: its wall source is not a `*not-measured` prior (the citywide identity
 * palette buildingTilesBrowser.ts fills in when a pand has no colour and no material). No source stated is mapped data.
 */
export function wallMeasured(p: Record<string, unknown>): boolean {
  const src = [p.wallAppearanceStyleSource, p.appearanceStyleSource].find(v => typeof v === 'string') as string | undefined;
  return !src || !/not-measured$/.test(src);
}
