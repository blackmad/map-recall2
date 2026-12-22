// Petrol stations (feedback 06126adc, "is there really a petrol station here?", Marnixstraat): the register knows the
// kiosk but not the roof over the pumps, so every station was a small house beside an empty yard. The city map (BGT) has the
// roof's outline; scripts/build-fuel-stations.ts writes them with their AHN height to fuel-stations.json, and this turns
// each into tile features: a thin roof with the brand's bands, posts, islands and pumps. As features they go through the
// same mesh, baking and far tiers as houses. Pure, no DOM.
//
// Real: outline, height, livery (read from street photos). Assumed: where the posts and pumps stand (no source has them),
// so they sit on a regular grid under the roof. `?fuelStations=0` turns the stations off.

export type Pt = [number, number];
/** One band of a roof edge, top down: share of the edge's height and colour. */
export type Band = readonly [share: number, hex: string];
export interface Livery { bands: readonly Band[]; pump: string; /** Lower half of the pump, where it is not the usual pale grey. */ skirt?: string }

const WHITE = '#eceae4';
/** Read by eye from the city's street panoramas, 2024-25 where there is one (scripts/data/fuel-stations/canopies.json). */
export const LIVERIES: Readonly<Record<string, Livery>> = {
  // Measured on the street photos of Marnixstraat 250.
  esso: { bands: [[0.06, '#eceeea'], [0.6, '#d8323a'], [0.34, '#eceeea']], pump: '#c6cac9', skirt: '#1d57b0' },
  shell: { bands: [[0.35, WHITE], [0.45, '#f7c31c'], [0.2, '#d42a1e']], pump: '#f2bd18' },
  bp: { bands: [[0.25, WHITE], [0.55, '#1f8a45'], [0.2, WHITE]], pump: '#1c7a3e' },
  total: { bands: [[0.18, '#cf3a34'], [0.82, '#d9d8d3']], pump: '#d8d7d2' },
  tango: { bands: [[1, '#d6d9dc']], pump: '#26418f' },
  tinq: { bands: [[0.2, WHITE], [0.55, '#1f62b5'], [0.25, WHITE]], pump: '#1f62b5' },
  avia: { bands: [[0.35, '#cc2a2a'], [0.65, WHITE]], pump: '#c62a2a' },
  argos: { bands: [[0.45, WHITE], [0.55, '#2456a4']], pump: '#2456a4' },
  makro: { bands: [[1, '#24479a']], pump: '#e9e7e1' },
  loogman: { bands: [[1, '#2c3f86']], pump: '#7fb241' },
  texaco: { bands: [[1, '#2a2a2c']], pump: '#b8262b' },
  autoradam: { bands: [[1, '#7fae4e']], pump: '#7fae4e' },
  og: { bands: [[0.6, '#9ccb4a'], [0.4, WHITE]], pump: WHITE },
  red: { bands: [[1, '#b92a2e']], pump: '#b92a2e' },
  plain: { bands: [[1, '#7d8583']], pump: '#d8d7d2' },
};

export interface FuelStation { id: string; look: string; /** Outer ring, lng/lat, not closed. */ ring: Pt[]; /** Top of the roof over the ground, m. */ top: number; /** Tile features this roof replaces (a slab or a solid block under the same outline). */ replaces?: string[] }
export interface FuelStationTable { version: 1; source?: string; tiles: Record<string, FuelStation[]> }
export const FUEL_STATIONS_FILE = 'fuel-stations.json';
export const isFuelStationTable = (t: unknown): t is FuelStationTable => !!t && typeof t === 'object' && (t as FuelStationTable).version === 1 && typeof (t as FuelStationTable).tiles === 'object';

export const FUEL = {
  edgeM: 0.9, bandOutM: 0.05, minClearM: 3.4,
  postM: 0.34, postGapM: 7.5, postInsetM: 1.6, rowGapM: 8.5, rowInsetM: 2.6,
  island: { long: 4.6, wide: 1.1, high: 0.16 }, pump: { long: 0.95, wide: 0.55, high: 1.8, bodyM: 1.05, offM: 1.35, screen: [1.25, 1.55] }, maxIslands: 8, ceilingM: 0.04,
  postHex: '#dddbd4', ceilingHex: '#e6e4de', bodyHex: '#dcdad5', screenHex: '#25282b', kerbHex: '#b3b1aa', capHex: '#c9c7c1',
} as const;

const M_LAT = 111_320;
const inRing = (p: Pt, r: readonly Pt[]): boolean => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < ((r[j][0] - r[i][0]) * (p[1] - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
  return c;
};
/** Direction (rad) of the ring's longest straight side: the way the pump rows run. */
export function longSide(r: readonly Pt[]): number {
  let best = 0, a = 0;
  r.forEach((p, i) => { const q = r[(i + 1) % r.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > best + 1e-6) { best = l; a = Math.atan2(q[1] - p[1], q[0] - p[0]); } });
  return a;
}
/** Evenly spaced places along [a, b], `inset` from the ends and at most `gap` apart; one in the middle when it is short. */
export function spaced(a: number, b: number, gap: number, inset: number): number[] {
  const s = a + inset, e = b - inset;
  if (e - s < gap * 0.45) return [(a + b) / 2];
  const n = Math.max(1, Math.round((e - s) / gap));
  return Array.from({ length: n + 1 }, (_, i) => s + ((e - s) * i) / n);
}
/** A ring moved out by `d` m (mitred, the mitre capped): only ever a few centimetres. */
export function grown(r: readonly Pt[], d: number): Pt[] {
  let area = 0;
  r.forEach((p, i) => { const q = r[(i + 1) % r.length]; area += p[0] * q[1] - q[0] * p[1]; });
  const s = area > 0 ? 1 : -1;
  return r.map((p, i) => {
    const a = r[(i + r.length - 1) % r.length], b = r[(i + 1) % r.length];
    const n = (u: Pt, v: Pt): Pt => { const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [(s * (v[1] - u[1])) / l, (-s * (v[0] - u[0])) / l]; };
    const m = n(a as Pt, p as Pt), k = n(p as Pt, b as Pt), x = m[0] + k[0], y = m[1] + k[1], f = Math.min(2, 2 / Math.max(0.2, x * x + y * y));
    return [p[0] + x * f * d, p[1] + y * f * d] as Pt;
  });
}

export interface StationPart { kind: 'roof' | 'band' | 'post' | 'island' | 'pump' | 'screen'; ring: Pt[]; from: number; to: number; hex: string }

/** A station's solid parts, metres round its first corner (x east, y north). */
export function stationParts(ring: readonly Pt[], top: number, look: string): StationPart[] {
  const livery = LIVERIES[look] ?? LIVERIES.plain, base = Math.max(FUEL.minClearM, top - FUEL.edgeM), roofTop = Math.max(top, base + 0.5), edge = roofTop - base, out: StationPart[] = [];
  // A hand lower than the bands, so the ceiling is white and not the lowest band's colour.
  out.push({ kind: 'roof', ring: [...ring], from: +(base - FUEL.ceilingM).toFixed(3), to: roofTop, hex: FUEL.ceilingHex });
  const outer = grown(ring, FUEL.bandOutM);
  let z = roofTop;
  livery.bands.forEach(([share, hex], i) => { const lo = i === livery.bands.length - 1 ? base : z - share * edge; out.push({ kind: 'band', ring: outer, from: +lo.toFixed(3), to: +z.toFixed(3), hex }); z = lo; });
  const a = longSide(ring), cos = Math.cos(a), sin = Math.sin(a), uv = ring.map(([x, y]) => [x * cos + y * sin, -x * sin + y * cos]);
  const u0 = Math.min(...uv.map(p => p[0])), u1 = Math.max(...uv.map(p => p[0])), v0 = Math.min(...uv.map(p => p[1])), v1 = Math.max(...uv.map(p => p[1]));
  const box = (u: number, v: number, l: number, w: number): Pt[] => [[-l, -w], [l, -w], [l, w], [-l, w]].map(([du, dv]) => { const p = u + du / 2, q = v + dv / 2; return [p * cos - q * sin, p * sin + q * cos] as Pt; });
  const posts: Pt[] = [];
  for (const v of spaced(v0, v1, FUEL.rowGapM, FUEL.rowInsetM)) for (const u of spaced(u0, u1, FUEL.postGapM, Math.max(FUEL.postInsetM, FUEL.island.long / 2 + 0.2))) {
    const post = box(u, v, FUEL.postM, FUEL.postM);
    if (!grown(post, 0.4).every(p => inRing(p, ring))) continue; // the notch of an L-shaped roof
    posts.push([u, v]);
    out.push({ kind: 'post', ring: post, from: 0, to: base, hex: FUEL.postHex });
  }
  // Four islands or fewer have a pump at both ends, more have one each; a very long roof has an island at every second post.
  const every = Math.ceil(posts.length / FUEL.maxIslands), sides = posts.length <= 4 ? [-1, 1] : [1];
  posts.forEach(([u, v], i) => {
    const isle = box(u, v, FUEL.island.long, FUEL.island.wide);
    if (i % every || !isle.every(p => inRing(p, ring))) return;
    out.push({ kind: 'island', ring: isle, from: 0, to: FUEL.island.high, hex: FUEL.kerbHex });
    for (const side of sides) {
      const at = u + side * FUEL.pump.offM, { long, wide, high, bodyM, screen } = FUEL.pump;
      out.push({ kind: 'pump', ring: box(at, v, long, wide), from: 0, to: bodyM, hex: livery.skirt ?? FUEL.bodyHex }, { kind: 'pump', ring: box(at, v, long, wide), from: bodyM, to: high, hex: livery.pump });
      out.push({ kind: 'screen', ring: box(at, v, long * 0.6, wide + 0.06), from: screen[0], to: screen[1], hex: FUEL.screenHex });
    }
  });
  return out;
}

interface Feature { type?: string; properties: Record<string, unknown>; geometry: { type: string; coordinates: unknown } | null }
/** The station as tile features on the 1e-7 degree grid the baked cells store (kitWall 'flat': bare walls in one colour, no windows). */
export function stationFeatures(s: FuelStation): Feature[] {
  const [lng0, lat0] = s.ring[0], kx = M_LAT * Math.cos((lat0 * Math.PI) / 180);
  const local = s.ring.map(([x, y]) => [(x - lng0) * kx, (y - lat0) * M_LAT] as Pt);
  return stationParts(local, s.top, s.look).map((p, i) => {
    const r = p.ring.map(([x, y]) => [+(lng0 + x / kx).toFixed(7), +(lat0 + y / M_LAT).toFixed(7)]), cap = p.kind === 'roof' ? FUEL.capHex : p.hex;
    return { type: 'Feature', properties: { id: `fuel:${s.id}:${i}`, tier: 0, minHeight: +p.from.toFixed(3), height: +p.to.toFixed(3), fuelStation: p.kind, kitWall: 'flat', kitWallHex: p.hex, roofColour: cap, colour: p.hex }, geometry: { type: 'Polygon', coordinates: [[...r, r[0]]] } };
  });
}

export function fuelStationsEnabled(search?: string | null): boolean { return !/[?&]fuelStations=0\b/.test(search ?? (globalThis as { location?: { search?: string } }).location?.search ?? ''); }

type Enricher = (tile: { z: number; x: number; y: number }, signal: AbortSignal) => Promise<((features: Feature[]) => void) | undefined | void>;
/** Adds each tile's stations (the table is fetched once; missing or malformed: no change). */
export function fuelStationEnricher(extractPath: string, fetchJson: (url: string) => Promise<unknown> = url => fetch(url).then(r => (r.ok ? r.json() : null))): Enricher {
  let table: Promise<FuelStationTable | null> | null = null;
  return async tile => {
    table ??= fetchJson(`${extractPath.replace(/\/$/, '')}/${FUEL_STATIONS_FILE}`).then(t => (isFuelStationTable(t) ? t : null)).catch(() => null);
    const list = (await table)?.tiles[`${tile.x}/${tile.y}`];
    if (!list?.length) return undefined;
    return (features: Feature[]) => {
      const gone = new Set(list.flatMap(s => s.replaces ?? []));
      if (gone.size) for (let i = features.length - 1; i >= 0; i--) if (gone.has(String(features[i].properties.id))) features.splice(i, 1);
      for (const s of list) features.push(...stationFeatures(s));
    };
  };
}
