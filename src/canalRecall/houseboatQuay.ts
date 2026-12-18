// Houseboats tied to the quay (G5, pure).
//
// Until now every boat floated unattached: no gangway, no lines, no fenders. This module
// reads, per boat, which face of the hull lies against land (a quay wall or a jetty) and
// how far off, and draws the few things that tie it there:
//   - a gangway from the deck up (or down) to the quay: a plank with two handrails, run
//     obliquely along the hull when the quay stands so high over the deck that a plank
//     straight across would be steeper than GANGWAY_MAX_SLOPE;
//   - two mooring lines from deck bollards near the ends to rings on the quay edge;
//   - two or three fenders hung on the quay side (on the neighbour's side when rafted).
//
// Two halves:
//   1. `readBerth(frame, probe)` walks out from the hull at five stations on each long side
//      (and three across each end) through a probe of the ground the game draws: water,
//      land or a pier (with its top above the water), or another boat's outline. Offline
//      (scripts/houseboat-kinds/quays.ts) the probe is the own ground's water with the
//      berths opened (ownGround/moorings.ts), its relief and its piers, so the quay edge
//      found is the wall the game draws. `berthRecord` turns the reading into the compact,
//      origin-free record the extract carries per boat (`HouseboatQuay`).
//   2. `quayFittings(frame, quay, origin, deckZ)` turns that record into triangles in the
//      houseboat generator's flat-colour KitTri style, in the same local metres as
//      houseboatGeometry (x east, y north from `origin`, z up from the water). It needs no
//      ground at runtime: the building worker that builds boat chunks has only the extract.
//
// The data is imperfect: the water snapshot is generalised by a metre or more and OSM
// hulls are traced on the aerial. A face counts as the quay only when at least two of the
// five stations find land within QUAY_REACH_M; the gap is the median of those stations,
// floored at the berth margin the ground opens round every hull (MOORING_MARGIN_M).

import type { KitTri } from './landmarkKits.js';

type V2 = [number, number];
type V3 = [number, number, number];

/** What the ground is at a point: water, land or a pier deck (top: metres above the water there), or another boat. */
export type QuaySurface = { kind: 'water' } | { kind: 'land' | 'pier'; top: number } | { kind: 'boat'; id: string };
export type QuayProbe = (x: number, y: number) => QuaySurface;

/** The boat frame houseboats.ts's houseboatFrame returns (u along the length, v across, centred). */
export type QuayFrame = {
  local: readonly (readonly [number, number])[]; length: number; width: number;
  ux: number; uy: number; vx: number; vy: number; cx: number; cy: number;
};

/** Where a boat lies. */
export type BerthKind = 'alongside' | 'endOn' | 'rafted' | 'open' | 'onLand';

/** m — a face is searched this far out from the hull. */
export const QUAY_REACH_M = 6;
/** m — probe step. */
export const QUAY_STEP_M = 0.2;
/** m — an end-on berth: land this close past an end. */
export const END_REACH_M = 3;
/** m — no gangway past this gap (the boat lies off the quay, or the reading is a far bank). */
export const GANGWAY_MAX_GAP_M = 4;
/** rise / run — a plank steeper than this runs obliquely along the hull instead (about 30°). */
export const GANGWAY_MAX_SLOPE = 0.58;
/** m — the ground opens the berth this far round the hull (ownGround/moorings.ts MOORING_MARGIN_M). */
export const BERTH_MARGIN_M = 0.4;
/** m — quay top above the water when the relief is missing (elevation-v1 quayFreeboardM). */
export const DEFAULT_QUAY_TOP_M = 1.77;
/** Station positions along the hull, as shares of the length. */
export const SIDE_STATIONS = [-0.35, -0.175, 0, 0.175, 0.35] as const;
/** Station positions across an end, as shares of the beam. */
export const END_STATIONS = [-0.3, 0, 0.3] as const;
/** Stations that must find land for a face to be the quay. */
export const MIN_LAND_STATIONS = 2;

export type StationHit = { /** along the face (u for a side, v for an end) */ at: number; /** hull edge → first non-water, m */ gap: number; surface: QuaySurface };
export type BerthReading = {
  berth: BerthKind;
  /** alongside: the v sign of the quay side; rafted: the side the neighbour lies on. */
  side?: 1 | -1;
  /** endOn: the u sign of the end touching land. */
  end?: 1 | -1;
  /** The chosen face's stations that found land or a pier, in order along it. */
  stations: StationHit[];
  /** rafted: the neighbour boat. */
  raft?: string;
  /** Per face, how many stations found land / a boat (for reports). */
  faces: Record<'v+' | 'v-' | 'u+' | 'u-', { land: number; boat: number }>;
};

/** The record the extract carries per boat: origin-free, so the worker can use it at any origin. */
export type HouseboatQuay = {
  berth: BerthKind;
  /** The quay edge [lng, lat, top above water m] at the face's land stations, in order along the hull. */
  edge?: [number, number, number][];
  /** The edge is a jetty (pier) deck, not a quay wall. */
  pier?: true;
  /** rafted: the neighbour boat's id, and a point on the hull side it lies on [lng, lat]. */
  raft?: string; raftAt?: [number, number];
};

/** Extreme crossing of the outline along a line: `axis` 0 walks u (crossing at v = at), 1 walks v (crossing at u = at). */
function hullEdge(local: QuayFrame['local'], axis: 0 | 1, at: number, sign: 1 | -1): number | null {
  // axis 1: the outline's v-extent at u = at; axis 0: its u-extent at v = at.
  const a = axis === 1 ? 0 : 1, b = axis;
  let best: number | null = null;
  for (let i = 0; i < local.length; i++) {
    const p = local[i], q = local[(i + 1) % local.length];
    if ((p[a] <= at && q[a] > at) || (q[a] <= at && p[a] > at)) {
      const x = p[b] + (q[b] - p[b]) * (at - p[a]) / (q[a] - p[a]);
      if (best === null || x * sign > best * sign) best = x;
    }
  }
  return best === null ? null : Math.abs(best);
}

const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };

/**
 * Read a boat's berth through `probe` (in the frame's metres). Stations walk out from the
 * hull edge in QUAY_STEP_M steps; the first non-water point is the hit. A boat whose
 * centre is on land is `onLand` (a hauled-out hull, a boathouse in a yard).
 */
export function readBerth(frame: QuayFrame, probe: QuayProbe, selfId?: string): BerthReading {
  const { ux, uy, vx, vy, cx, cy, length: L, width: W } = frame;
  const world = (u: number, v: number): V2 => [cx + ux * u + vx * v, cy + uy * u + vy * v];
  const faces: BerthReading['faces'] = { 'v+': { land: 0, boat: 0 }, 'v-': { land: 0, boat: 0 }, 'u+': { land: 0, boat: 0 }, 'u-': { land: 0, boat: 0 } };
  const empty = { berth: 'onLand' as const, stations: [], faces };
  const centre = probe(cx, cy);
  if (centre.kind === 'land' || centre.kind === 'pier') return empty;
  const walk = (axis: 0 | 1, at: number, sign: 1 | -1, reach: number): StationHit | null => {
    const e = hullEdge(frame.local, axis, at, sign) ?? (axis === 1 ? W / 2 : L / 2);
    for (let d = QUAY_STEP_M / 2; d <= reach; d += QUAY_STEP_M) {
      const o = sign * (e + d), [x, y] = axis === 1 ? world(at, o) : world(o, at);
      const s = probe(x, y);
      if (s.kind === 'boat' && s.id === selfId) continue;
      if (s.kind !== 'water') return { at, gap: d, surface: s };
    }
    return null;
  };
  const side = (sign: 1 | -1) => SIDE_STATIONS.map(t => walk(1, t * L, sign, QUAY_REACH_M)).filter((h): h is StationHit => !!h);
  const sides = { 1: side(1), [-1]: side(-1) } as Record<1 | -1, StationHit[]>;
  const ends = { 1: END_STATIONS.map(t => walk(0, t * W, 1, END_REACH_M)).filter((h): h is StationHit => !!h), [-1]: END_STATIONS.map(t => walk(0, t * W, -1, END_REACH_M)).filter((h): h is StationHit => !!h) } as Record<1 | -1, StationHit[]>;
  const landOf = (hs: StationHit[]) => hs.filter(h => h.surface.kind === 'land' || h.surface.kind === 'pier');
  const boatOf = (hs: StationHit[]) => hs.filter(h => h.surface.kind === 'boat');
  for (const s of [1, -1] as const) {
    faces[s > 0 ? 'v+' : 'v-'] = { land: landOf(sides[s]).length, boat: boatOf(sides[s]).length };
    faces[s > 0 ? 'u+' : 'u-'] = { land: landOf(ends[s]).length, boat: boatOf(ends[s]).length };
  }
  // Alongside: the side with more land stations, then the smaller gap. A side whose nearer
  // stations hit a boat before land is rafted on that side, not moored to the quay behind.
  const cand = ([1, -1] as const).map(s => ({ s, land: landOf(sides[s]), boat: boatOf(sides[s]) }))
    .filter(c => c.land.length >= MIN_LAND_STATIONS && c.land.length >= c.boat.length)
    .sort((a, b) => b.land.length - a.land.length || median(a.land.map(h => h.gap)) - median(b.land.map(h => h.gap)));
  if (cand.length) return { berth: 'alongside', side: cand[0].s, stations: cand[0].land, faces };
  const endCand = ([1, -1] as const).map(s => ({ s, land: landOf(ends[s]) })).filter(c => c.land.length >= MIN_LAND_STATIONS)
    .sort((a, b) => b.land.length - a.land.length || median(a.land.map(h => h.gap)) - median(b.land.map(h => h.gap)));
  if (endCand.length) return { berth: 'endOn', end: endCand[0].s, stations: endCand[0].land, faces };
  const raft = ([1, -1] as const).map(s => ({ s, boat: boatOf(sides[s]) })).filter(c => c.boat.length >= MIN_LAND_STATIONS).sort((a, b) => b.boat.length - a.boat.length)[0];
  if (raft) {
    const ids = raft.boat.map(h => (h.surface as { id: string }).id);
    const id = ids.sort((a, b) => ids.filter(x => x === b).length - ids.filter(x => x === a).length)[0];
    return { berth: 'rafted', side: raft.s, stations: raft.boat, raft: id, faces };
  }
  return { berth: 'open', stations: [], faces };
}

/**
 * The extract record for a reading. `toLngLat` maps the frame's metres to [lng, lat];
 * the edge point of each land station is the quay edge (hull edge + gap) with the top
 * measured there.
 */
export function berthRecord(frame: QuayFrame, r: BerthReading, toLngLat: (x: number, y: number) => V2): HouseboatQuay {
  const { ux, uy, vx, vy, cx, cy } = frame;
  const world = (u: number, v: number): V2 => [cx + ux * u + vx * v, cy + uy * u + vy * v];
  const r7 = (x: number) => +x.toFixed(7), r2 = (x: number) => +x.toFixed(2);
  if (r.berth === 'alongside' || r.berth === 'endOn') {
    const sign = (r.side ?? r.end)!, axis = r.berth === 'alongside' ? 1 : 0;
    let pier = true;
    const edge = r.stations.map(h => {
      const e = hullEdge(frame.local, axis, h.at, sign) ?? (axis === 1 ? frame.width / 2 : frame.length / 2);
      const o = sign * (e + h.gap), [x, y] = axis === 1 ? world(h.at, o) : world(o, h.at), [lng, lat] = toLngLat(x, y);
      if (h.surface.kind !== 'pier') pier = false;
      return [r7(lng), r7(lat), r2((h.surface as { top: number }).top)] as [number, number, number];
    });
    return { berth: r.berth, edge, ...(pier ? { pier: true as const } : {}) };
  }
  if (r.berth === 'rafted') {
    const e = hullEdge(frame.local, 1, 0, r.side!) ?? frame.width / 2, [x, y] = world(0, r.side! * e), [lng, lat] = toLngLat(x, y);
    return { berth: 'rafted', raft: r.raft, raftAt: [r7(lng), r7(lat)] };
  }
  return { berth: r.berth };
}

/** The berth in the boat frame: which face, the quay edge per station (along, out = distance from centreline), the quay top. */
export type QuayPlan = {
  berth: BerthKind;
  /** 'v': a long side (sign = v sign); 'u': an end (sign = u sign). */
  axis: 'u' | 'v'; sign: 1 | -1;
  /** Quay edge per station: position along the face and distance out from the centreline (m). */
  edge: { along: number; out: number; top: number }[];
  /** Hull edge → quay edge, median over the stations, m (floored at BERTH_MARGIN_M). */
  gap: number;
  /** Quay top above the water, median, m. */
  top: number;
  pier: boolean;
  gangway: boolean;
};

const DEG = { kx: (lat: number) => 111_320 * Math.cos(lat * Math.PI / 180), ky: 110_540 };

/** The record in a boat frame built at `origin` (houseboatFrame's metres). Null when nothing ties the boat to a face. */
export function quayPlan(frame: QuayFrame, quay: HouseboatQuay | undefined, origin: { lng: number; lat: number }): QuayPlan | null {
  if (!quay) return null;
  const kx = DEG.kx(origin.lat), ky = DEG.ky;
  const { ux, uy, vx, vy, cx, cy } = frame;
  const toFrame = (lng: number, lat: number): V2 => { const x = (lng - origin.lng) * kx - cx, y = (lat - origin.lat) * ky - cy; return [x * ux + y * uy, x * vx + y * vy]; };
  if (quay.berth === 'rafted' && quay.raftAt) {
    const [, v] = toFrame(quay.raftAt[0], quay.raftAt[1]), sign = v >= 0 ? 1 : -1;
    const e = hullEdge(frame.local, 1, 0, sign) ?? frame.width / 2;
    return { berth: 'rafted', axis: 'v', sign, edge: [{ along: 0, out: e, top: 0 }], gap: 0, top: 0, pier: false, gangway: false };
  }
  if ((quay.berth !== 'alongside' && quay.berth !== 'endOn') || !quay.edge?.length) return null;
  const pts = quay.edge.map(([lng, lat, top]) => ({ uv: toFrame(lng, lat), top }));
  const axis = quay.berth === 'alongside' ? 'v' : 'u';
  const mean = pts.reduce((s, p) => s + (axis === 'v' ? p.uv[1] : p.uv[0]), 0) / pts.length, sign: 1 | -1 = mean >= 0 ? 1 : -1;
  const edge = pts.map(p => ({ along: axis === 'v' ? p.uv[0] : p.uv[1], out: Math.abs(axis === 'v' ? p.uv[1] : p.uv[0]), top: p.top })).sort((a, b) => a.along - b.along);
  const gaps = edge.map(p => p.out - (hullEdge(frame.local, axis === 'v' ? 1 : 0, p.along, sign) ?? (axis === 'v' ? frame.width / 2 : frame.length / 2)));
  const gap = Math.max(BERTH_MARGIN_M, median(gaps)), top = median(edge.map(p => p.top));
  return { berth: quay.berth, axis, sign, edge, gap, top, pier: !!quay.pier, gangway: gap <= GANGWAY_MAX_GAP_M };
}

/**
 * Which end of a ship is its bow, from its berth: a boat moored end-on lies with its stern
 * to the land and its bow to the water (the IJburg harbour, the TODO's "most IJburg bows
 * face the water"). Returns the u sign of the bow end, or null when the berth cannot tell
 * (alongside, rafted, open water): the caller keeps its own rule.
 */
export function bowEndFromBerth(plan: QuayPlan | null): 1 | -1 | null {
  if (!plan || plan.berth !== 'endOn') return null;
  return plan.sign > 0 ? -1 : 1;
}

/** Colours: weathered timber plank, galvanised rails, dark rope, black rubber fenders, cast iron bollards. */
export const QUAY_COLOURS = { plank: '#8a6a48', rail: '#c9ccc8', rope: '#3b3530', fender: '#26282b', bollard: '#2e3236' } as const;

export type FittingsOptions = {
  /** Deck height above the water at the face (the hull top), m. */
  deckZ: number;
  /** Where along the face the gangway should land on the boat (an ark's deck end, a barge's waist); default: the station nearest the face's middle. */
  gangwayAt?: number;
  /** Quay top override (m above the water); default the record's. */
  quayTop?: number;
};

/** Triangle counts per part (for budgets and reports). */
export const FITTINGS_TRIS = { plank: 8, rail: 8, post: 8, line: 8, bollard: 10, fender: 8 } as const;

/**
 * The gangway, mooring lines and fenders for a plan, in houseboatGeometry's coordinates
 * (x east, y north from the origin the frame was built at, z up from the water).
 * Alongside: gangway (when the gap allows), two lines and three fenders; end-on: gangway,
 * two lines, two fenders; rafted: two fenders between the hulls. At most 116 triangles.
 */
export function quayFittings(frame: QuayFrame, plan: QuayPlan | null, options: FittingsOptions): KitTri[] {
  if (!plan) return [];
  const out: KitTri[] = [];
  const { ux, uy, vx, vy, cx, cy, length: L, width: W } = frame;
  // Face coordinates: `along` the face and `out` from the centreline towards it.
  const toUV = (along: number, o: number): V2 => plan.axis === 'v' ? [along, plan.sign * o] : [plan.sign * o, along];
  const at = (along: number, o: number, z: number): V3 => { const [u, v] = toUV(along, o); return [cx + ux * u + vx * v, cy + uy * u + vy * v, z]; };
  const tri = (a: V3, b: V3, c: V3, hex: string, hint: V3) => {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n: V3 = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0) { [b, c] = [c, b]; n = [-n[0], -n[1], -n[2]]; }
    const l = Math.hypot(...n);
    if (l < 1e-9) return;
    out.push({ p: [a, b, c], uv: [[0, 0], [1, 0], [1, 1]], layer: 'flat', hex, n: [n[0] / l, n[1] / l, n[2] / l] });
  };
  const quad = (a: V3, b: V3, c: V3, d: V3, hex: string, hint: V3) => { tri(a, b, c, hex, hint); tri(a, c, d, hex, hint); };
  /** A beam of square section `t` from p to q (world), four long faces; `lid` adds the top end. */
  const beam = (p: V3, q: V3, t: number, hex: string, lid = false) => {
    const d: V3 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d);
    if (l < 1e-6) return;
    const f: V3 = [d[0] / l, d[1] / l, d[2] / l];
    // Two axes across the beam: horizontal ⟂ f, and f × that.
    let a: V3 = Math.abs(f[2]) > 0.95 ? [1, 0, 0] : [-f[1], f[0], 0];
    const al = Math.hypot(...a); a = [a[0] / al, a[1] / al, a[2] / al];
    const b: V3 = [f[1] * a[2] - f[2] * a[1], f[2] * a[0] - f[0] * a[2], f[0] * a[1] - f[1] * a[0]];
    const h = t / 2, c = (o: V3, s: number, r: number): V3 => [o[0] + (a[0] * s + b[0] * r) * h, o[1] + (a[1] * s + b[1] * r) * h, o[2] + (a[2] * s + b[2] * r) * h];
    const corners: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let k = 0; k < 4; k++) {
      const [s0, r0] = corners[k], [s1, r1] = corners[(k + 1) % 4], mid: V3 = [(a[0] * (s0 + s1) + b[0] * (r0 + r1)), (a[1] * (s0 + s1) + b[1] * (r0 + r1)), (a[2] * (s0 + s1) + b[2] * (r0 + r1))];
      quad(c(p, s0, r0), c(p, s1, r1), c(q, s1, r1), c(q, s0, r0), hex, mid);
    }
    if (lid) quad(c(q, -1, -1), c(q, 1, -1), c(q, 1, 1), c(q, -1, 1), hex, f);
  };
  const faceLen = plan.axis === 'v' ? L : W;
  const hullOut = (along: number) => hullEdge(frame.local, plan.axis === 'v' ? 1 : 0, along, plan.sign) ?? (plan.axis === 'v' ? W / 2 : L / 2);
  /** The quay edge's distance from the centreline at `along`, interpolated between stations (held past the ends). */
  const quayOut = (along: number) => {
    const e = plan.edge;
    if (!e.length) return hullOut(along) + plan.gap;
    if (along <= e[0].along) return e[0].out;
    for (let i = 1; i < e.length; i++) if (along <= e[i].along) { const t = (along - e[i - 1].along) / (e[i].along - e[i - 1].along || 1); return e[i - 1].out + (e[i].out - e[i - 1].out) * t; }
    return e[e.length - 1].out;
  };
  const deckZ = options.deckZ, top = options.quayTop ?? plan.top;
  const span = plan.axis === 'v' ? 0.35 * L : 0.3 * W;

  // Fenders: black rubber, hung from the gunwale to just above the water.
  const nF = plan.axis === 'v' && L > 9 ? 3 : 2;
  for (let k = 0; k < nF; k++) {
    const along = nF === 3 ? (k - 1) * span * 0.85 : (k ? 1 : -1) * Math.min(span, faceLen * 0.3);
    const o = hullOut(along) + 0.13, z0 = 0.05, z1 = Math.max(0.35, deckZ - 0.08);
    beam(at(along, o, z0), at(along, o, z1), 0.24, QUAY_COLOURS.fender);
  }
  if (plan.berth === 'rafted') return out;

  // Mooring lines: deck bollard near each end of the face to a ring on the quay edge, splayed out along the face.
  for (const s of [-1, 1] as const) {
    const along = s * Math.max(0.4, Math.min(faceLen / 2 - 0.8, plan.axis === 'v' ? faceLen / 2 - 1.2 : faceLen / 2 - 0.5));
    const bo = Math.max(0.2, hullOut(along) - 0.35), bz = deckZ;
    beam(at(along, bo, bz), at(along, bo, bz + 0.38), 0.2, QUAY_COLOURS.bollard, true);
    const qa = along + s * Math.min(2, faceLen * 0.1), qo = quayOut(qa) + 0.35;
    beam(at(along, bo, bz + 0.3), at(qa, qo, top + 0.06), 0.045, QUAY_COLOURS.rope);
  }

  // Gangway: a plank from the deck to the quay with a handrail on each side.
  if (!plan.gangway) return out;
  const limit = faceLen / 2 - 1;
  const g0 = Math.max(-limit, Math.min(limit, options.gangwayAt ?? (plan.edge.length ? plan.edge.reduce((best, p) => Math.abs(p.along) < Math.abs(best) ? p.along : best, plan.edge[0].along) : 0)));
  const deckOut = Math.max(0.2, hullOut(g0) - 0.5), rise = top - deckZ;
  // Across: from the deck point to 0.5 m onto the quay. Too steep: run along the face, away from the nearer end.
  const across = quayOut(g0) + 0.5 - deckOut, need = Math.abs(rise) / GANGWAY_MAX_SLOPE;
  const dir = g0 > 0 ? -1 : 1, slide = across >= need ? 0 : Math.min(Math.sqrt(need * need - across * across), Math.max(0, limit + Math.abs(g0)) * 0.8);
  const g1 = g0 + dir * slide;
  const p0 = at(g0, deckOut, deckZ + 0.02), p1 = at(g1, quayOut(g1) + 0.5, top + 0.02);
  const hz: V3 = [p1[0] - p0[0], p1[1] - p0[1], 0], hl = Math.hypot(hz[0], hz[1]) || 1;
  const side: V3 = [-hz[1] / hl, hz[0] / hl, 0], hw = 0.4, t = 0.06;
  const off = (p: V3, s: number, dz = 0): V3 => [p[0] + side[0] * s, p[1] + side[1] * s, p[2] + dz];
  const along3: V3 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
  const up: V3 = [side[1] * along3[2] - side[2] * along3[1], side[2] * along3[0] - side[0] * along3[2], side[0] * along3[1] - side[1] * along3[0]];
  const upHint: V3 = up[2] >= 0 ? up : [-up[0], -up[1], -up[2]];
  quad(off(p0, -hw), off(p0, hw), off(p1, hw), off(p1, -hw), QUAY_COLOURS.plank, upHint);
  quad(off(p0, -hw, -t), off(p0, hw, -t), off(p1, hw, -t), off(p1, -hw, -t), QUAY_COLOURS.plank, [-upHint[0], -upHint[1], -upHint[2]]);
  for (const s of [-1, 1]) quad(off(p0, s * hw), off(p1, s * hw), off(p1, s * hw, -t), off(p0, s * hw, -t), QUAY_COLOURS.plank, [side[0] * s, side[1] * s, 0]);
  for (const s of [-1, 1]) {
    const r = 0.9;
    beam(off(p0, s * (hw - 0.03)), off(p0, s * (hw - 0.03), r), 0.05, QUAY_COLOURS.rail);
    beam(off(p1, s * (hw - 0.03)), off(p1, s * (hw - 0.03), r), 0.05, QUAY_COLOURS.rail);
    beam(off(p0, s * (hw - 0.03), r), off(p1, s * (hw - 0.03), r), 0.05, QUAY_COLOURS.rail);
  }
  return out;
}
