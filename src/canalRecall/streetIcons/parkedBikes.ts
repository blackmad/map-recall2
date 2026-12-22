// The city's bike racks and the bikes in them. Pure: OpenStreetMap's bicycle parkings become rows (the builder,
// scripts/parked-bikes/build-parked-bikes.ts), rows become bikes, and two small models: a Dutch city bike and one rack hoop.
// Bike frame: x along it, front wheel towards +x, z up, origin on the ground between the wheels.
import { IconSoup, type IconArrays, type V } from './soup';

export const PARKED_BIKES_EXTRACT = 'parked-bikes-v1.json';
/** Middle of the row, the bearing the row runs, the bearing its bikes point is a quarter turn on; places, metres between places. */
export type BikeRow = [lng: number, lat: number, bearing: number, places: number, pitch: number, /** On a deck over the water. */ deck?: 1];
export interface ParkedBikesExtract { version: 1; source: string; built: string; rows: BikeRow[] }

export const PLACE_M = 0.5, MAX_PITCH_M = 0.8, BIKE_M = 1.8, ROW_DEPTH_M = 2.3, NODE_PLACES = 8, NODE_MAX = 20;
type XY = [number, number];
export interface Parking { tags: Record<string, string>; /** Metres; one point, an open line or a closed ring. */ shape: XY[]; closed: boolean }
export interface LocalRow { at: XY; /** Bearing the row runs, degrees. */ bearing: number; places: number; pitch: number }

/** Racks in a building, a shed or below ground are not in the street. */
export function outdoors(t: Record<string, string>): boolean {
  return !/building|shed|lockers|underground|two-tier-indoor/.test(t.bicycle_parking ?? '') && t.indoor !== 'yes' && t.covered !== 'yes'
    && t.location !== 'underground' && t.access !== 'private' && !(Number(t.layer ?? 0) !== 0) && !/^-/.test(t.level ?? '') && t.building === undefined;
}
const inside = (p: XY, ring: XY[]): boolean => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = [ring[i], ring[j]];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit;
  }
  return hit;
};
/** The smallest rectangle round a ring that lies along one of its edges: middle, long axis, long and short side. */
export function boxOf(ring: XY[]): { mid: XY; axis: XY; long: number; short: number } {
  let best = { mid: [0, 0] as XY, axis: [1, 0] as XY, long: 0, short: Infinity }, area = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 0.3) continue;
    const u: XY = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], s = ring.map(p => p[0] * u[0] + p[1] * u[1]), t = ring.map(p => -p[0] * u[1] + p[1] * u[0]);
    const s0 = Math.min(...s), s1 = Math.max(...s), t0 = Math.min(...t), t1 = Math.max(...t), size = (s1 - s0) * (t1 - t0);
    if (size >= area) continue;
    area = size;
    const sm = (s0 + s1) / 2, tm = (t0 + t1) / 2, along = s1 - s0 >= t1 - t0;
    best = { mid: [sm * u[0] - tm * u[1], sm * u[1] + tm * u[0]], axis: along ? u : [-u[1], u[0]], long: Math.max(s1 - s0, t1 - t0), short: Math.min(s1 - s0, t1 - t0) };
  }
  return best;
}

/** The rows of one parking. `streetAxis` answers for a parking mapped as a point: the way the nearest street runs and where beside it the row stands, or null to leave it out. */
export function rowsOf(p: Parking, streetAxis: (at: XY) => { bearing: number; at: XY } | null): LocalRow[] {
  const cap = /^\d+$/.test(p.tags.capacity ?? '') ? Number(p.tags.capacity) : 0, bearing = (u: XY) => ((Math.atan2(u[0], u[1]) * 180 / Math.PI) % 180 + 180) % 180;
  if (p.shape.length === 1) {
    const beside = streetAxis(p.shape[0]); if (!beside) return [];
    return [{ ...beside, places: Math.min(cap || NODE_PLACES, NODE_MAX), pitch: PLACE_M }];
  }
  if (!p.closed) {
    const segs = p.shape.slice(1).map((b, i) => ({ a: p.shape[i], b, l: Math.hypot(b[0] - p.shape[i][0], b[1] - p.shape[i][1]) })).filter(s => s.l > 1.2), all = segs.reduce((n, s) => n + s.l, 0);
    return segs.map(s => fit([(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2], bearing([s.b[0] - s.a[0], s.b[1] - s.a[1]]), s.l, cap ? cap * s.l / all : 0)).filter(r => r.places > 0);
  }
  const box = boxOf(p.shape), n = Math.max(1, Math.floor((box.short + 0.5) / ROW_DEPTH_M)), out: LocalRow[] = [], across: XY = [-box.axis[1], box.axis[0]], runs: { at: XY; len: number }[] = [];
  for (let k = 0; k < n; k++) {
    // A bent or L-shaped parking: only the stretches of the row that lie in it.
    const d = (k - (n - 1) / 2) * box.short / n, at = (s: number): XY => [box.mid[0] + box.axis[0] * s + across[0] * d, box.mid[1] + box.axis[1] * s + across[1] * d];
    let from: number | null = null;
    for (let s = -box.long / 2 + PLACE_M / 2; s <= box.long / 2 + PLACE_M; s += PLACE_M) {
      const on = s <= box.long / 2 && inside(at(s), p.shape);
      if (on && from === null) from = s;
      if (!on && from !== null) { const len = s - from; if (len >= 1) runs.push({ at: at((from + s - PLACE_M) / 2), len }); from = null; }
    }
  }
  const total = runs.reduce((m, r) => m + r.len, 0);
  for (const r of runs) out.push(fit(r.at, bearing(box.axis), r.len, cap ? cap * r.len / total : 0));
  return out.filter(r => r.places > 0);
}
/** As many places as the length holds, or as the tag counts; a short count spreads them, up to MAX_PITCH_M. */
function fit(at: XY, bearing: number, length: number, cap: number): LocalRow {
  const room = Math.floor(length / PLACE_M), places = cap ? Math.min(room, Math.max(2, Math.round(cap))) : room;
  return { at, bearing, places, pitch: Math.min(MAX_PITCH_M, Math.max(PLACE_M, length / Math.max(1, places))) };
}

export const hash = (s: number): number => { let h = Math.imul(s ^ 0x9e3779b9, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Dutch street bikes: mostly black, some old paint, now and then a loud one. */
export const BIKE_PAINT = ['#24262a', '#24262a', '#2b2d33', '#3a3f45', '#24262a', '#1f2124', '#2e3136', '#24262a', '#44494e', '#1f2124', '#8d9296', '#33506e', '#7c2f2f', '#5d6b4a', '#c9c2ae', '#2f7f86', '#d8792e', '#e0b52c', '#c84b6a', '#5fa0c8'];
export interface ParkedBike { /** Metres along the row from its middle, and across. */ s: number; t: number; /** Turned round: head to tail. */ back: boolean; skew: number; lean: number; paint: number; crate: boolean }
/** About three places in four are taken; every bike sits a little askew. */
export function bikesIn(places: number, pitch: number, seed: number): ParkedBike[] {
  const out: ParkedBike[] = [];
  for (let i = 0; i < places; i++) {
    const r = (k: number) => hash(seed * 7919 + i * 31 + k);
    if (r(0) > 0.76) continue;
    out.push({ s: (i - (places - 1) / 2) * pitch + (r(1) - 0.5) * 0.12, t: (r(2) - 0.5) * 0.3, back: r(3) < 0.3, skew: (r(4) - 0.5) * 0.22, lean: (r(5) - 0.5) * 0.16, paint: Math.floor(r(6) * BIKE_PAINT.length), crate: r(7) < 0.35 });
  }
  return out;
}

const TYRE = '#17181a', RACK = '#33363a', METAL = '#b9bec2', PAINT = '#ffffff';
/** `near` has round tubes; the far one is the same bike in flat strips. Faces painted white take the bike's own colour. */
export function bikeModel(near: boolean, crate: boolean): IconArrays {
  const s = new IconSoup(), R = 0.34, B = 0.55, n = near ? 12 : 7;
  for (const x of [-B, B]) for (let k = 0; k < n; k++) {
    const p = (a: number, r: number): V => [x + Math.cos(a) * r, 0, R + Math.sin(a) * r], a = k / n * Math.PI * 2, b = (k + 1) / n * Math.PI * 2;
    s.sheet(p(a, R), p(b, R), p(b, R - 0.05), p(a, R - 0.05), TYRE);
    if (near && k % 2 === 0) s.tri([x - 0.006, 0.004, R], p(a, R - 0.05), [x + 0.006, 0.004, R], METAL);
  }
  const flat = (a: V, b: V, w: number, hex: string) => { const l = Math.hypot(b[0] - a[0], b[2] - a[2]), u = -(b[2] - a[2]) / l * w / 2, v = (b[0] - a[0]) / l * w / 2; s.sheet([a[0] - u, 0, a[2] - v], [b[0] - u, 0, b[2] - v], [b[0] + u, 0, b[2] + v], [a[0] + u, 0, a[2] + v], hex); };
  const tube = (a: V, b: V, w: number, hex: string) => near ? s.bar(a, b, w * 0.62, hex, 3) : flat(a, b, w, hex);
  const crank: V = [-0.08, 0, 0.3], seat: V = [-0.24, 0, 0.82], head: V = [0.36, 0, 0.86], neck: V = [0.4, 0, 0.64];
  tube(crank, seat, 0.045, PAINT); tube(crank, neck, 0.05, PAINT); tube([-0.17, 0, 0.6], [0.385, 0, 0.74], 0.04, PAINT); tube(neck, head, 0.05, PAINT);
  tube([-B, 0, R], crank, 0.04, TYRE); tube([-B, 0, R], [-0.2, 0, 0.7], 0.035, PAINT); tube(neck, [B, 0, R], 0.045, PAINT);
  // Mudguard and carrier over the back wheel, saddle, upright handlebar, lamp.
  tube([-0.92, 0, 0.5], [-0.66, 0, 0.74], 0.05, PAINT); if (near) s.box(-0.9, -0.06, 0.755, -0.34, 0.06, 0.775, RACK); else s.sheet([-0.9, -0.06, 0.765], [-0.34, -0.06, 0.765], [-0.34, 0.06, 0.765], [-0.9, 0.06, 0.765], TYRE);
  if (near) s.box(-0.38, -0.08, 0.86, -0.12, 0.08, 0.93, '#3a2a20'); else s.sheet([-0.38, -0.08, 0.92], [-0.12, -0.08, 0.92], [-0.12, 0.08, 0.92], [-0.38, 0.08, 0.92], '#3a2a20');
  tube([0.35, 0, 0.86], [0.32, 0, 1.06], 0.035, METAL); s.box(0.27, -0.28, 1.04, 0.31, 0.28, 1.075, RACK);
  for (const y of [-1, 1]) if (near) s.bar([0.29, y * 0.28, 1.055], [0.12, y * 0.3, 1.02], 0.03, TYRE, 3);
  if (crate) {
    const [x0, x1, y, z0, z1] = [0.42, 0.78, 0.2, 0.78, 1.02], c = '#8a6a44';
    s.box(x0, -y, z0, x1, y, z0 + 0.03, c);
    s.sheet([x0, -y, z0], [x1, -y, z0], [x1, -y, z1], [x0, -y, z1], c); s.sheet([x1, y, z0], [x0, y, z0], [x0, y, z1], [x1, y, z1], c);
    s.sheet([x1, -y, z0], [x1, y, z0], [x1, y, z1], [x1, -y, z1], c); s.sheet([x0, y, z0], [x0, -y, z0], [x0, -y, z1], [x0, y, z1], c);
  }
  return s.done();
}
/** One steel "nietje", standing along the bikes. */
export function rackHoop(): IconArrays {
  const s = new IconSoup(), w = 0.36, h = 0.72, r = 0.12, c = '#9ea4a6', p: V[] = [[-w, 0, 0], [-w, 0, h - r], [-w + r, 0, h], [w - r, 0, h], [w, 0, h - r], [w, 0, 0]];
  p.slice(1).forEach((b, i) => s.bar(p[i], b, 0.05, c, 4));
  return s.done();
}
/** A metre of the deck a rack over the water stands on; the bikes stand across it. */
export function rackDeck(): IconArrays {
  const s = new IconSoup(); s.box(-1.2, -0.5, -0.45, 1.2, 0.5, -0.02, '#5a564c', '#a8a08e'); return s.done();
}
