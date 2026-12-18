// Poses for the blind ground sheets (Lane L, the looks gate, 2026-12-18): where the rider stands under and on top of a
// place's deck, and where the oblique aerial looks from. Node only: reads the OSM cells of the local extract.
//
//   under  the rider ~32 m before the deck on a way that passes under it (not a bridge), looking at it
//   top    the rider ~32 m before the deck on the deck's own road (a bridge way inside a road deck ring), looking along it
//   air    north-up, AIR_HEIGHT_M over the place's street level, pitched AIR_PITCH_DEG, aimed at the deck's centre
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { fromLocal, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';

export type LngLat = [number, number];
type V = [number, number];
/** A rider pose: where, and the heading (degrees clockwise from north). */
export interface RiderPose { at: LngLat; heading: number; via: string }
/** The aerial: the point looked at (with its scene elevation) and the eye's height over it and pitch. */
export interface AirPose { centre: LngLat; elevation: number; heightM: number; pitch: number; bearing: number }
export interface Poses { under?: RiderPose; top?: RiderPose; air: AirPose }

export const STAND_M = 32;
export const AIR_HEIGHT_M = 70;
export const AIR_PITCH_DEG = 50;
const OSM_ROOT = 'public/data/extracts/amsterdam/own-ground-osm-v1/cells';
const DATUM_NAP: number = (JSON.parse(readFileSync('public/data/extracts/amsterdam/ground-height-v1/index.json', 'utf8')) as { sceneDatumNAP: number }).sceneDatumNAP;
/** Scene z of a height in metres NAP. */
export const sceneZ = (nap: number) => nap - DATUM_NAP;

interface Way { id: number; tags: Record<string, string>; g: LngLat[] }
const cells = new Map<string, Way[]>();
function waysNear(p: LngLat): Way[] {
  const [x, y] = toLocal(p[0], p[1]), out = new Map<number, Way>();
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const k = `${Math.floor(x / 1000) + i}_${Math.floor(y / 1000) + j}`;
    if (!cells.has(k)) { const f = join(OSM_ROOT, `${k}.json.gz`); cells.set(k, existsSync(f) ? (JSON.parse(gunzipSync(readFileSync(f)).toString()) as { ways: Way[] }).ways : []); }
    for (const w of cells.get(k)!) out.set(w.id, w);
  }
  return [...out.values()];
}

/** The A10 ring (Ringweg), traced by hand through the census's A10 crossings (Coenplein, Jan van Galenstraat, Lelylaan, Overschiestraat, Europaboulevard); insideA10 also takes a band around it. */
const A10: LngLat[] = [
  [4.8445, 52.3990], [4.8445, 52.3860], [4.8425, 52.3720], [4.8425, 52.3560], [4.8410, 52.3440], [4.8480, 52.3385],
  [4.8800, 52.3360], [4.9050, 52.3345], [4.9270, 52.3370], [4.9450, 52.3440], [4.9545, 52.3560], [4.9600, 52.3680],
  [4.9720, 52.3800], [4.9690, 52.3960], [4.9480, 52.4040], [4.9150, 52.4060], [4.8850, 52.4040], [4.8560, 52.4010],
];
const loc = (p: LngLat): V => toLocal(p[0], p[1]) as V;
export function insideRing(ring: readonly V[], [x, y]: V): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function segDist(p: V, a: V, b: V): number {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}
/** Inside the A10 ring, or within `bandM` of it (the A10 itself). */
export function insideA10(p: LngLat, bandM = 400): boolean {
  const r = A10.map(loc), q = loc(p);
  if (insideRing(r, q)) return true;
  return r.some((a, i) => segDist(q, a, r[(i + 1) % r.length]) <= bandM);
}

const bearing = (a: V, b: V) => ((Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI + 360) % 360;
const ll = (v: V): LngLat => { const [lng, lat] = fromLocal(v[0], v[1]); return [+lng.toFixed(7), +lat.toFixed(7)]; };
const RIDEABLE = new Set(['cycleway', 'footway', 'path', 'pedestrian', 'living_street', 'residential', 'service', 'unclassified', 'tertiary', 'secondary', 'primary', 'tertiary_link', 'secondary_link', 'primary_link', 'track', 'steps']);
const FOOT = new Set(['footway', 'path', 'pedestrian', 'steps']);
const ROADS = new Set([...RIDEABLE, 'trunk', 'trunk_link', 'motorway', 'motorway_link']);

/** Where a polyline first enters any of `rings`: the index of the segment and the point, walking in its own direction. */
function entry(line: V[], rings: V[][]): { i: number; p: V } | null {
  const inAny = (p: V) => rings.some(r => insideRing(r, p));
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i], b = line[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5));
    for (let k = 0; k <= n; k++) { const p: V = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]; if (inAny(p)) return i === 0 && k === 0 ? null : { i, p }; }
  }
  return null;
}
/** Walk back `m` metres along the line from point p on segment i (past the start: straight on along the first segment). */
function walkBack(line: V[], i: number, p: V, m: number): V {
  let cur = p, left = m;
  for (let j = i; j >= 0; j--) {
    const a = line[j], d = Math.hypot(cur[0] - a[0], cur[1] - a[1]);
    if (d >= left) return [cur[0] + ((a[0] - cur[0]) * left) / d, cur[1] + ((a[1] - cur[1]) * left) / d];
    left -= d; cur = a;
  }
  const a = line[0], b = line[1] ?? p, d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
  return [a[0] + ((a[0] - b[0]) * left) / d, a[1] + ((a[1] - b[1]) * left) / d];
}
/** The point `m` metres on from p along segment i onwards. */
function walkOn(line: V[], i: number, p: V, m: number): V {
  let cur = p, left = m;
  for (let j = i + 1; j < line.length; j++) {
    const b = line[j], d = Math.hypot(b[0] - cur[0], b[1] - cur[1]);
    if (d >= left) return [cur[0] + ((b[0] - cur[0]) * left) / d, cur[1] + ((b[1] - cur[1]) * left) / d];
    left -= d; cur = b;
  }
  return cur;
}

let deckRings: V[][] | undefined;
/** Every reviewed record's deck rings (data/crossings/runtime.json), in the local frame. */
function allDeckRings(): V[][] {
  return (deckRings ??= (JSON.parse(readFileSync('data/crossings/runtime.json', 'utf8')) as { records: { reviewed?: boolean; plan: { decks: { ring: LngLat[] }[] } }[] }).records
    .filter(r => r.reviewed).flatMap(r => r.plan.decks.map(d => d.ring.map(loc))));
}
/** The most an under pose walks back past STAND_M to stand clear of every deck, metres. */
export const STAND_MAX_M = 80;
/**
 * The rider's standing point STAND_M back from the entry; an under pose that would stand under another record's deck
 * walks on back (8 m steps, at most STAND_MAX_M) until no deck is over it: the game's riding surface there is the deck
 * (surface.height), so the rider spawned on top or under at random (blind v3, place 15 Vlaardingenlaan: the A10
 * slip's deck over the stand at 32 m).
 */
function standClear(line: V[], i: number, p: V, via: string): V {
  let stand = walkBack(line, i, p, STAND_M);
  if (via !== 'under') return stand;
  for (let m = STAND_M + 8; m <= STAND_MAX_M && allDeckRings().some(r => insideRing(r, stand)); m += 8) stand = walkBack(line, i, p, m);
  return stand;
}

/**
 * The best approach along `ways` into `rings`: each way in both directions, the entry nearest the rings' centre wins
 * (rideable ways first). The rider stands STAND_M back from the entry and looks at the point 10 m inside.
 */
function approach(ways: Way[], rings: V[][], centre: V, via: string): RiderPose | undefined {
  let best: { score: number; pose: RiderPose } | undefined;
  for (const w of ways) {
    const g = w.g.map(loc);
    for (const line of [g, [...g].reverse()]) {
      const e = entry(line, rings);
      if (!e) continue;
      const stand = standClear(line, e.i, e.p, via), look = walkOn(line, e.i, e.p, 10);
      // Streets and cycleways first: a footway's furniture (ad columns, shelters) stands in front of the rider.
      const score = segDist(centre, e.p, look) + (RIDEABLE.has(w.tags.highway) ? 0 : 40) + (FOOT.has(w.tags.highway) ? 25 : 0) + (w.tags.highway === 'steps' ? 30 : 0);
      if (!best || score < best.score) best = { score, pose: { at: ll(stand), heading: Math.round(bearing(stand, look)), via: `${via} ${w.tags.highway} ${w.tags.name ?? ''} w${w.id}`.replace(/\s+/g, ' ').trim() } };
    }
  }
  return best?.pose;
}

export interface PlaceGeometry {
  at: LngLat;
  /** Deck rings (any carried kind), and whether each carries a road. */
  decks?: { ring: LngLat[]; road: boolean }[];
  /** Street level under the decks, metres NAP (the aerial's aim). */
  streetNAP?: number;
}

/** Poses for a place: under and top from the decks and the OSM ways, else an approach to `at` along the nearest way. */
export function posesFor(p: PlaceGeometry): Poses {
  const ways = waysNear(p.at).filter(w => ROADS.has(w.tags.highway));
  const decks = p.decks ?? [];
  const rings = decks.map(d => d.ring.map(loc));
  const all = rings.flat(), centre: V = all.length ? [all.reduce((s, q) => s + q[0], 0) / all.length, all.reduce((s, q) => s + q[1], 0) / all.length] : loc(p.at);
  const raised = (w: Way) => !!w.tags.bridge || Number(w.tags.layer) > 0;
  let under: RiderPose | undefined, top: RiderPose | undefined;
  if (rings.length) {
    under = approach(ways.filter(w => !raised(w) && !w.tags.tunnel), rings, centre, 'under');
    const roadRings = decks.filter(d => d.road).map(d => d.ring.map(loc));
    if (roadRings.length) top = approach(ways.filter(raised), roadRings, centre, 'top');
  } else {
    // No deck: a disc of 12 m round the place stands in for it (the rider rides up to the spot, through a covered
    // passage too); a bridge or raised way through the disc gives the pose on top.
    const disc: V[] = Array.from({ length: 16 }, (_, k) => [centre[0] + 12 * Math.sin((k * Math.PI) / 8), centre[1] + 12 * Math.cos((k * Math.PI) / 8)]);
    under = approach(ways.filter(w => !raised(w)), [disc], centre, 'approach');
    top = approach(ways.filter(raised), [disc], centre, 'top');
  }
  if (!under) {
    // Nothing passes under: stand off the centre, south of it, looking north at it.
    const r = all.length ? Math.max(...all.map(q => Math.hypot(q[0] - centre[0], q[1] - centre[1]))) : 0, stand: V = [centre[0], centre[1] - r - STAND_M];
    under = { at: ll(stand), heading: 0, via: 'fallback: south of the centre' };
  }
  const elevation = +sceneZ(p.streetNAP ?? DATUM_NAP).toFixed(2);
  return { under, ...(top ? { top } : {}), air: { centre: ll(centre), elevation, heightM: AIR_HEIGHT_M, pitch: AIR_PITCH_DEG, bearing: 0 } };
}
