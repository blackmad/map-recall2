// The level-first road model, migration step 1 (plan section 9, lane levels-step1-20261218): pure, typed, no DOM.
//
// Every road, path and track section gets an ordinal vertical level from OSM (tunnel below, bridge above, `layer`
// orders a stack, `covered` noted), cross-checked per station against the BGT surfaces under it; crossings are found
// by geometry; a structure kind is chosen by rule (a record can override). Only the order at a place matters: no
// heights here (step 2). Nothing in the game reads this yet: the levels audit (scripts/own-ground/levels-audit.ts,
// `npm run levels:audit`) is its only caller, and a runtime caller goes behind `?levels=1`.
//
// Coordinates are local metres (any planar frame; the audit uses the own-ground game frame).

export type Vec2 = [number, number];
export type WayClass = 'highway' | 'rail' | 'path';
export type Sign = -1 | 0 | 1;

export interface LevelWay { id: number; tags: Readonly<Record<string, string>>; points: readonly Vec2[] }

/**
 * One BGT surface: `h` relatieve_hoogteligging; `deck` an overbruggingsdeel (its `kind` dek, landhoofd, pijler, ...).
 * `bb` [x0, y0, x1, y1] is filled by SurfaceIndex when absent.
 */
export interface BgtSurface { id: string; h: number; deck: boolean; kind?: string; rings: readonly (readonly Vec2[])[]; bb?: readonly [number, number, number, number] }

// ------------------------------------------------------------------ OSM level

const PATHS = new Set(['footway', 'cycleway', 'path', 'pedestrian', 'steps', 'bridleway', 'corridor', 'track']);
const RAILS = new Set(['rail', 'light_rail', 'subway', 'narrow_gauge', 'tram']);
const yes = (v: string | undefined) => !!v && v !== 'no';

/** highway / rail / path, or null for a way the model does not order (a platform, a proposed road, an area). */
export function wayClass(tags: Readonly<Record<string, string>>): WayClass | null {
  if (tags.railway && RAILS.has(tags.railway)) return 'rail';
  const h = tags.highway;
  if (!h || h === 'proposed' || h === 'platform' || h === 'elevator' || tags.area === 'yes') return null;
  return PATHS.has(h) ? 'path' : 'highway';
}

export interface OsmLevel {
  /**
   * Ordinal against the ground: < 0 below (tunnel), 0 on the ground, ≥ 1 above (bridge). Only bridge and tunnel tags
   * move a way off 0: a bare `layer` is OSM's stacking order at a crossing, not a height (the audit found 1 in 3 of
   * the "bridge on BGT ground" ways were layer=1 embankments and dikes with no bridge tag, the A10 and the Gooilijn).
   */
  level: number;
  /** The order within a stack at a crossing: `level` for bridges and tunnels, else the layer (0 when absent). */
  rank: number;
  bridge: boolean;
  tunnel: boolean;
  covered: boolean;
  layer: number | null;
  /** bridge:structure (beam, truss, arch, ...), when tagged. */
  structure: string | null;
}

/**
 * The way's level from its tags. A bridge is at least 1 and a tunnel (tunnel=*, location=underground) at most −1,
 * whatever its layer says (a larger layer lifts a bridge, a smaller one sinks a tunnel); otherwise 0, `layer` ranking it. `covered=yes` keeps the layer's level (a road under a
 * building is on the ground) and is reported, since a covered track or street is the lower member of a stack.
 */
export function osmLevel(tags: Readonly<Record<string, string>>): OsmLevel {
  const layerRaw = tags.layer !== undefined ? Number(tags.layer) : NaN;
  const layer = Number.isFinite(layerRaw) ? Math.round(layerRaw) : null;
  const bridge = yes(tags.bridge), tunnel = yes(tags.tunnel) || tags.location === 'underground';
  const level = tunnel ? Math.min(layer ?? -1, -1) : bridge ? Math.max(layer ?? 1, 1) : 0;
  return { level, rank: tunnel || bridge ? level : (layer ?? 0), bridge, tunnel, covered: yes(tags.covered), layer, structure: tags['bridge:structure'] ?? null };
}

export const signOf = (level: number): Sign => (level > 0 ? 1 : level < 0 ? -1 : 0);

// ------------------------------------------------------------------ BGT surfaces

/** The level sign a BGT surface stands for, or null when it says nothing about the way on it (a pier, an abutment). */
export function surfaceSign(s: BgtSurface): Sign | null {
  if (s.deck) {
    // overbruggingsdeel: a dek (or an untyped part) at any recorded height is a deck; piers, abutments and beams under
    // it (pijler, landhoofd, sloof, mostly h 0) mark a structure, not the level of what is drawn on them.
    if (s.kind && s.kind !== 'dek' && s.kind !== '') return null;
    return s.h < 0 ? -1 : 1;
  }
  return signOf(s.h);
}

/** Grid index over BGT surfaces; `at` returns the surfaces whose polygon (holes respected) contains the point. */
export class SurfaceIndex {
  private readonly grid = new Map<number, BgtSurface[]>();
  constructor(readonly surfaces: readonly BgtSurface[], private readonly cell = 50) {
    for (const s of surfaces) {
      const bb = (s.bb ??= bboxOf(s.rings));
      for (let x = Math.floor(bb[0] / cell); x <= Math.floor(bb[2] / cell); x++)
        for (let y = Math.floor(bb[1] / cell); y <= Math.floor(bb[3] / cell); y++) {
          const k = x * 100003 + y;
          (this.grid.get(k) ?? this.grid.set(k, []).get(k)!).push(s);
        }
    }
  }
  at(p: Vec2): BgtSurface[] {
    const cands = this.grid.get(Math.floor(p[0] / this.cell) * 100003 + Math.floor(p[1] / this.cell));
    if (!cands) return [];
    return cands.filter(s => { const b = s.bb!; return p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3] && inPolygon(p, s.rings); });
  }
  /** The distinct level signs at a point. */
  signsAt(p: Vec2): Set<Sign> {
    const out = new Set<Sign>();
    for (const s of this.at(p)) { const g = surfaceSign(s); if (g !== null) out.add(g); }
    return out;
  }
}

// ------------------------------------------------------------------ cross-check

export type StationVerdict = 'agree' | 'disagree' | 'silent';
export type Verdict = 'agree' | 'disagree' | 'silent';

/**
 * One station: the way's sign is among the signs of every BGT surface at the station (a stack counts: a bridge way
 * over a street agrees with the deck polygon even though the street's h 0 polygon is there too) → agree; BGT has
 * surfaces there but none at the way's sign → disagree; none → silent.
 */
export function stationVerdict(level: number, signs: ReadonlySet<Sign>): StationVerdict {
  if (!signs.size) return 'silent';
  if (signs.has(signOf(level))) return 'agree';
  // BGT maps the top surface: a closed tunnel under a street has no polygon of its own, so a ground surface over a
  // tunnel way says nothing about it (only its open ramps and troughs carry h < 0).
  if (level < 0 && !signs.has(1)) return 'silent';
  return 'disagree';
}

/** The sampling rule (stated in the audit): stations every STATION_M along the way. */
export const STATION_M = 2;
/** A way is BGT-silent when under this share of its stations has any BGT surface. */
export const SILENT_BELOW = 0.25;
/** A way agrees when at least this share of its BGT-covered stations agree. */
export const AGREE_SHARE = 0.5;
/** Section runs shorter than this merge into the run before (a kerb gap, a polygon seam). */
export const SECTION_MIN_M = 6;

export interface Station { p: Vec2; s: number; t: Vec2 }

/** Stations every `step` metres from s = step/2, with the unit tangent. */
export function stations(points: readonly Vec2[], step = STATION_M): Station[] {
  const out: Station[] = [];
  let acc = 0, next = step / 2;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L === 0) continue;
    const t: Vec2 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    while (next <= acc + L) { const u = next - acc; out.push({ p: [a[0] + t[0] * u, a[1] + t[1] * u], s: next, t }); next += step; }
    acc += L;
  }
  if (!out.length && points.length) out.push({ p: [...points[0]] as Vec2, s: 0, t: [1, 0] });
  return out;
}

export interface Section {
  /** Metres along the way. */
  from: number;
  to: number;
  osmLevel: number;
  /** The BGT sign over the run (the way's own sign where BGT agrees), null where BGT is silent. */
  bgtSign: Sign | null;
  verdict: StationVerdict;
}

export interface WayLevels {
  id: number;
  cls: WayClass;
  osm: OsmLevel;
  /** Length sampled (metres): the stations passed in. */
  lengthM: number;
  stations: number;
  agree: number;
  disagree: number;
  silent: number;
  verdict: Verdict;
  sections: Section[];
}

/** The BGT sign a station reads for a way of `level`: its own where present, else the nearest to it. */
function bgtSignFor(level: number, signs: ReadonlySet<Sign>): Sign | null {
  if (!signs.size) return null;
  const own = signOf(level);
  if (signs.has(own)) return own;
  return [...signs].sort((a, b) => Math.abs(a - own) - Math.abs(b - own) || b - a)[0];
}

/**
 * Level and BGT verdict per way. `signsAt` gives the BGT signs at a station (SurfaceIndex.signsAt); `keep` clips the
 * stations (the audit keeps those inside the A10 ring).
 */
export function wayLevels(way: LevelWay, signsAt: (p: Vec2) => ReadonlySet<Sign>, keep: (p: Vec2) => boolean = () => true): WayLevels | null {
  const cls = wayClass(way.tags);
  if (!cls) return null;
  const osm = osmLevel(way.tags);
  const st = stations(way.points).filter(s => keep(s.p));
  if (!st.length) return null;
  let agree = 0, disagree = 0, silent = 0;
  const runs: Section[] = [];
  for (const s of st) {
    const signs = signsAt(s.p), v = stationVerdict(osm.level, signs), b = bgtSignFor(osm.level, signs);
    if (v === 'agree') agree++; else if (v === 'disagree') disagree++; else silent++;
    const last = runs[runs.length - 1];
    if (last && last.verdict === v && last.bgtSign === b) last.to = s.s + STATION_M / 2;
    else runs.push({ from: Math.max(0, s.s - STATION_M / 2), to: s.s + STATION_M / 2, osmLevel: osm.level, bgtSign: b, verdict: v });
  }
  const covered = agree + disagree;
  const verdict: Verdict = covered < SILENT_BELOW * st.length ? 'silent' : agree >= AGREE_SHARE * covered ? 'agree' : 'disagree';
  return { id: way.id, cls, osm, lengthM: st.length * STATION_M, stations: st.length, agree, disagree, silent, verdict, sections: mergeShort(runs) };
}

function mergeShort(runs: Section[]): Section[] {
  const out: Section[] = [];
  for (const r of runs) {
    const last = out[out.length - 1];
    if (last && (r.to - r.from < SECTION_MIN_M || (last.verdict === r.verdict && last.bgtSign === r.bgtSign))) { last.to = r.to; continue; }
    if (last && last.to - last.from < SECTION_MIN_M) { out[out.length - 1] = { ...r, from: last.from }; continue; }
    out.push({ ...r });
  }
  return out;
}

// ------------------------------------------------------------------ crossings

/** `untagged`: two ways crossing in plan at the same rank with no shared node and no BGT stack (plan section 13). */
export type CrossingSource = 'osm' | 'bgt' | 'osm+bgt' | 'untagged';

export interface Crossing {
  a: number;
  b: number;
  at: Vec2;
  /** The way on top and the way under it; null when the order is not decided (a BGT stack with no evidence either way). */
  upper: number | null;
  lower: number | null;
  /** osm: the tags order the ways; bgt: same OSM level, a BGT stack at the crossing orders them; osm+bgt: both. */
  source: CrossingSource;
  /** Which test ordered a `bgt` stack (StackRule), null when none did (the exception list; drawn as today). */
  rule?: StackRule | null;
  /** Acute angle between the ways, degrees. */
  angleDeg: number;
  /** An unexplained untagged pair: why no test decided it (the audit's exception list groups by it). */
  why?: 'no ground' | 'approaches 1–2.5 m apart' | 'DSM matches neither';
}

/** How far along each way (metres, both sides of the crossing) the BGT stack rule looks for which way is up. */
export const STACK_PROBE_M: readonly number[] = [6, 9, 12, 15];

interface Seg { w: number; i: number; a: Vec2; b: Vec2 }

/** Proper intersection of two segments (not at an end shared by both): the point, or null. */
export function segmentCross(a: Vec2, b: Vec2, c: Vec2, d: Vec2): Vec2 | null {
  const r: Vec2 = [b[0] - a[0], b[1] - a[1]], s: Vec2 = [d[0] - c[0], d[1] - c[1]];
  const den = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(den) < 1e-12) return null;
  const qp: Vec2 = [c[0] - a[0], c[1] - a[1]];
  const t = (qp[0] * s[1] - qp[1] * s[0]) / den, u = (qp[0] * r[1] - qp[1] * r[0]) / den;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return [a[0] + r[0] * t, a[1] + r[1] * t];
}

/** Point at distance `d` (signed) along a polyline from the point nearest `at`. */
export function alongFrom(points: readonly Vec2[], at: Vec2, d: number): Vec2 | null {
  let best = Infinity, bi = 0, bt = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
    const t = L2 ? Math.max(0, Math.min(1, ((at[0] - a[0]) * dx + (at[1] - a[1]) * dy) / L2)) : 0;
    const e = Math.hypot(a[0] + dx * t - at[0], a[1] + dy * t - at[1]);
    if (e < best) { best = e; bi = i; bt = t; }
  }
  if (!Number.isFinite(best)) return null;
  // Walk |d| from (bi-1 + bt) forward or backward.
  let i = bi, rem = Math.abs(d);
  let cur: Vec2 = [points[i - 1][0] + (points[i][0] - points[i - 1][0]) * bt, points[i - 1][1] + (points[i][1] - points[i - 1][1]) * bt];
  if (d >= 0) {
    for (; i < points.length; i++) {
      const nxt = points[i], L = Math.hypot(nxt[0] - cur[0], nxt[1] - cur[1]);
      if (L >= rem) return [cur[0] + (nxt[0] - cur[0]) * rem / (L || 1), cur[1] + (nxt[1] - cur[1]) * rem / (L || 1)];
      rem -= L; cur = nxt;
    }
  } else {
    for (i = i - 1; i >= 0; i--) {
      const nxt = points[i], L = Math.hypot(nxt[0] - cur[0], nxt[1] - cur[1]);
      if (L >= rem) return [cur[0] + (nxt[0] - cur[0]) * rem / (L || 1), cur[1] + (nxt[1] - cur[1]) * rem / (L || 1)];
      rem -= L; cur = nxt;
    }
  }
  return null;
}

/**
 * Evidence that a way is up (+), down (−) or on the ground near a crossing: at STACK_PROBE_M both sides along its
 * own line, count the stations whose BGT signs are a single sign (no stack there). The mean of those signs, or null.
 */
export function wayEvidence(points: readonly Vec2[], at: Vec2, signsAt: (p: Vec2) => ReadonlySet<Sign>): number | null {
  let sum = 0, n = 0;
  for (const d of STACK_PROBE_M) for (const side of [-1, 1]) {
    const p = alongFrom(points, at, side * d);
    if (!p) continue;
    const s = signsAt(p);
    if (s.size !== 1) continue;
    sum += [...s][0]; n++;
  }
  return n ? sum / n : null;
}

/**
 * Plan crossings between ways. Ways crossing at different OSM ranks (level, or layer off bridges and tunnels) cross by
 * their tags (`osm`). Ways at the same
 * level cross only where BGT stacks surfaces of two signs at the crossing point (a raised polygon over a ground one,
 * or a ground one over a tunnel); the way whose own line, away from the stack, reads the higher sign is on top
 * (`bgt`; null when neither way has unstacked evidence). Ways meeting at a shared node do not cross.
 */
export function findCrossings(ways: readonly LevelWay[], signsAt: (p: Vec2) => ReadonlySet<Sign>, opts: { cell?: number; near?: (p: Vec2) => boolean } & StackProbes = {}): Crossing[] {
  const cell = opts.cell ?? 40;
  const levels = new Map<number, number>(), byId = new Map<number, LevelWay>();
  for (const w of ways) { if (!wayClass(w.tags)) continue; levels.set(w.id, osmLevel(w.tags).rank); byId.set(w.id, w); }
  const grid = new Map<number, Seg[]>();
  for (const w of byId.values()) for (let i = 1; i < w.points.length; i++) {
    const a = w.points[i - 1], b = w.points[i];
    for (let x = Math.floor(Math.min(a[0], b[0]) / cell); x <= Math.floor(Math.max(a[0], b[0]) / cell); x++)
      for (let y = Math.floor(Math.min(a[1], b[1]) / cell); y <= Math.floor(Math.max(a[1], b[1]) / cell); y++) {
        const k = x * 100003 + y;
        (grid.get(k) ?? grid.set(k, []).get(k)!).push({ w: w.id, i, a, b });
      }
  }
  const out: Crossing[] = [], seen = new Set<string>();
  const key = (p: Vec2) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`;
  for (const segs of grid.values()) {
    for (let m = 0; m < segs.length; m++) for (let n = m + 1; n < segs.length; n++) {
      const s = segs[m], t = segs[n];
      if (s.w === t.w) continue;
      // A shared node is a junction, not a crossing.
      if (key(s.a) === key(t.a) || key(s.a) === key(t.b) || key(s.b) === key(t.a) || key(s.b) === key(t.b)) continue;
      const x = segmentCross(s.a, s.b, t.a, t.b);
      if (!x || (opts.near && !opts.near(x))) continue;
      const [lo, hi] = s.w < t.w ? [s, t] : [t, s];
      const id = `${lo.w}:${hi.w}:${Math.round(x[0])}:${Math.round(x[1])}`;
      if (seen.has(id)) continue;
      seen.add(id);
      const c = judgeCrossing(byId.get(lo.w)!, byId.get(hi.w)!, levels.get(lo.w)!, levels.get(hi.w)!, x, signsAt, opts);
      if (c) { c.angleDeg = angleBetween(lo.a, lo.b, hi.a, hi.b); out.push(c); }
    }
  }
  return out.sort((p, q) => p.a - q.a || p.b - q.b || p.at[0] - q.at[0]);
}

function angleBetween(a: Vec2, b: Vec2, c: Vec2, d: Vec2): number {
  const u = Math.atan2(b[1] - a[1], b[0] - a[0]), v = Math.atan2(d[1] - c[1], d[0] - c[0]);
  let g = Math.abs(u - v) * 180 / Math.PI % 180;
  if (g > 90) g = 180 - g;
  return Math.round(g);
}

/**
 * The order rule for a BGT stack whose ways share a rank (plan section 11), first test that decides wins:
 *   bgt-stack     a BGT raised surface lies over a ground one, and each way's own line away from it says which it is on
 *   tunnel-layer  the tunnel member goes below; then `layer` orders the rest
 *   approach      the ground under the two ways 20–40 m either side of the crossing differs by ≥ APPROACH_DIFF_M
 *   dsm           the DSM over the crossing lies within DSM_MATCH_M of one way's approach line and not the other's
 * Otherwise the stack is an exception and is drawn as today. Never guessed from road class.
 */
export type StackRule = 'same-level' | 'bgt-stack' | 'tunnel-layer' | 'approach' | 'dsm';
export const STACK_RULES: readonly StackRule[] = ['same-level', 'bgt-stack', 'tunnel-layer', 'approach', 'dsm'];
/** Two bridge members running within this angle of each other, approaches within SAME_LEVEL_DZ_M, are one level. */
export const SAME_LEVEL_ANGLE_DEG = 30, SAME_LEVEL_DZ_M = 1;
export const APPROACH_M: readonly [number, number] = [20, 40];
export const APPROACH_DIFF_M = 2.5;
export const DSM_MATCH_M = 0.5;

/** The heights the stack rule's tests 3 and 4 read (metres, any datum; NaN where unknown). Absent: those tests are skipped. */
export interface StackProbes { groundAt?: (p: Vec2) => number; dsmAt?: (p: Vec2) => number; /** The raised BGT surfaces (h > 0 or deck) at a point, by id. */ raisedAt?: (p: Vec2) => readonly string[] }

const bridgeTagged = (t: Readonly<Record<string, string>>) => !!t.bridge && t.bridge !== 'no';
/** The raised surfaces a way's own line stands on either side of `at` (off the stack). */
function raisedAlong(points: readonly Vec2[], at: Vec2, raisedAt: (p: Vec2) => readonly string[]): Set<string> {
  const out = new Set<string>();
  for (const d of [0, ...STACK_PROBE_M]) for (const side of [-1, 1]) { const p = alongFrom(points, at, side * d); if (p) for (const id of raisedAt(p)) out.add(id); }
  return out;
}
/** The way's direction at `at` (radians, unsigned: 0..π). */
function headingAt(points: readonly Vec2[], at: Vec2): number {
  const a = alongFrom(points, at, -5) ?? at, b = alongFrom(points, at, 5) ?? at;
  const t = Math.atan2(b[1] - a[1], b[0] - a[0]);
  return ((t % Math.PI) + Math.PI) % Math.PI;
}

/** The median ground under a way APPROACH_M either side of `at` (NaN with no sample). */
export function approachHeight(points: readonly Vec2[], at: Vec2, groundAt: (p: Vec2) => number): number {
  const z: number[] = [];
  for (const side of [-1, 1]) for (let d = APPROACH_M[0]; d <= APPROACH_M[1]; d += 4) {
    const p = alongFrom(points, at, side * d);
    if (!p) continue;
    const v = groundAt(p);
    if (v === v) z.push(v);
  }
  z.sort((a, b) => a - b);
  return z.length ? z[z.length >> 1] : NaN;
}

/** One plan crossing of ways A and B at X: by rank (tags), or a BGT stack ordered by the stack rule, or null (at grade). */
export function judgeCrossing(A: LevelWay, B: LevelWay, la: number, lb: number, x: Vec2, signsAt: (p: Vec2) => ReadonlySet<Sign>, probes: StackProbes = {}): Crossing | null {
  const stack = signsAt(x).size >= 2;
  if (la !== lb) {
    const [upper, lower] = la > lb ? [A.id, B.id] : [B.id, A.id];
    return { a: A.id, b: B.id, at: x, upper, lower, source: stack ? 'osm+bgt' : 'osm', angleDeg: 0 };
  }
  if (!stack) return judgeUntagged(A, B, x, signsAt, probes);
  // 0. Same level: two bridge members on one raised surface, or running together at the same approach height, are one
  // deck (a slip beside its carriageway, a split way), not a crossing.
  if (bridgeTagged(A.tags) && bridgeTagged(B.tags)) {
    const same = (): boolean => {
      if (probes.raisedAt) { const ra = raisedAlong(A.points, x, probes.raisedAt); for (const id of raisedAlong(B.points, x, probes.raisedAt)) if (ra.has(id)) return true; }
      if (probes.groundAt) {
        const d = Math.abs(headingAt(A.points, x) - headingAt(B.points, x)), ang = Math.min(d, Math.PI - d) * 180 / Math.PI;
        const za = approachHeight(A.points, x, probes.groundAt), zb = approachHeight(B.points, x, probes.groundAt);
        if (ang <= SAME_LEVEL_ANGLE_DEG && za === za && zb === zb && Math.abs(za - zb) <= SAME_LEVEL_DZ_M) return true;
      }
      return false;
    };
    if (same()) return { a: A.id, b: B.id, at: x, upper: null, lower: null, source: 'bgt', angleDeg: 0, rule: 'same-level' };
  }
  const order = (aUp: boolean, rule: Exclude<StackRule, 'same-level'>): Crossing => ({ a: A.id, b: B.id, at: x, upper: aUp ? A.id : B.id, lower: aUp ? B.id : A.id, source: 'bgt', angleDeg: 0, rule });
  // 1. The raised surface over the ground one: which way's own line, off the stack, is on it.
  const ea = wayEvidence(A.points, x, signsAt), eb = wayEvidence(B.points, x, signsAt);
  if (ea !== null && eb !== null && Math.abs(ea - eb) >= 0.5) return order(ea > eb, 'bgt-stack');
  if (ea !== null && eb === null && ea !== 0) return order(ea > 0, 'bgt-stack');
  if (eb !== null && ea === null && eb !== 0) return order(eb < 0, 'bgt-stack');
  // 2. The tunnel member below; then layer.
  const oa = osmLevel(A.tags), ob = osmLevel(B.tags);
  if (oa.tunnel !== ob.tunnel) return order(ob.tunnel, 'tunnel-layer');
  if ((oa.layer ?? 0) !== (ob.layer ?? 0)) return order((oa.layer ?? 0) > (ob.layer ?? 0), 'tunnel-layer');
  // 3. The approaches.
  if (probes.groundAt) {
    const za = approachHeight(A.points, x, probes.groundAt), zb = approachHeight(B.points, x, probes.groundAt);
    if (za === za && zb === zb && Math.abs(za - zb) >= APPROACH_DIFF_M) return order(za > zb, 'approach');
    // 4. The DSM over the crossing against each approach line.
    if (probes.dsmAt && za === za && zb === zb) {
      const d = probes.dsmAt(x);
      if (d === d) {
        const ma = Math.abs(d - za) <= DSM_MATCH_M, mb = Math.abs(d - zb) <= DSM_MATCH_M;
        if (ma !== mb) return order(ma, 'dsm');
      }
    }
  }
  return { a: A.id, b: B.id, at: x, upper: null, lower: null, source: 'bgt', angleDeg: 0, rule: null };
}

/**
 * Plan section 13: a same-rank pair crossing in plan with no shared node and no BGT stack is never silently flat. The
 * tests, first that decides wins: BGT raised (one way's line runs on a raised surface either side, the other on
 * ground), approach (APPROACH_DIFF_M), DSM (DSM_MATCH_M), same level (approaches within SAME_LEVEL_DZ_M: an at-grade
 * pair the map did not join), or the DSM on the ground at the crossing (nothing stands there: at grade on a slope); else
 * the exception list (rule null).
 */
function judgeUntagged(A: LevelWay, B: LevelWay, x: Vec2, signsAt: (p: Vec2) => ReadonlySet<Sign>, probes: StackProbes): Crossing {
  const order = (aUp: boolean, rule: Exclude<StackRule, 'same-level'>): Crossing => ({ a: A.id, b: B.id, at: x, upper: aUp ? A.id : B.id, lower: aUp ? B.id : A.id, source: 'untagged', angleDeg: 0, rule });
  const ea = wayEvidence(A.points, x, signsAt), eb = wayEvidence(B.points, x, signsAt);
  if (ea !== null && eb !== null && Math.abs(ea - eb) >= 0.5) return order(ea > eb, 'bgt-stack');
  if (probes.groundAt) {
    // A short way (a crossing stub, a tram track's piece) reaches no 20–40 m approach: its ground 3–10 m either side.
    // Still nothing (a stub under 3 m, or the DTM's void under a roof or over water there): the way's own ends within 40 m.
    const near = (pts: readonly Vec2[]) => {
      const z: number[] = [], add = (p: Vec2 | null | undefined) => { if (p) { const v = probes.groundAt!(p); if (v === v) z.push(v); } };
      for (const d of [3, 5, 7, 10]) for (const sd of [-1, 1]) add(alongFrom(pts, x, sd * d));
      if (!z.length) for (const e of [pts[0], pts[pts.length - 1]]) if (Math.hypot(e[0] - x[0], e[1] - x[1]) <= 40) add(e);
      z.sort((m, n) => m - n); return z.length ? z[z.length >> 1] : NaN;
    };
    let za = approachHeight(A.points, x, probes.groundAt), zb = approachHeight(B.points, x, probes.groundAt);
    if (!(za === za)) za = near(A.points);
    if (!(zb === zb)) zb = near(B.points);
    if (za === za && zb === zb) {
      if (Math.abs(za - zb) >= APPROACH_DIFF_M) return order(za > zb, 'approach');
      if (probes.dsmAt) {
        const d = probes.dsmAt(x);
        if (d === d) { const ma = Math.abs(d - za) <= DSM_MATCH_M, mb = Math.abs(d - zb) <= DSM_MATCH_M; if (ma !== mb && Math.abs(za - zb) > DSM_MATCH_M) return order(ma, 'dsm'); }
      }
      if (Math.abs(za - zb) <= SAME_LEVEL_DZ_M) return { a: A.id, b: B.id, at: x, upper: null, lower: null, source: 'untagged', angleDeg: 0, rule: 'same-level' };
      // At grade on a slope: the DSM at the crossing lies on the ground there, so nothing stands over it and no way passes over the other.
      const g = probes.groundAt(x), top = probes.dsmAt?.(x) ?? NaN;
      if (Math.abs(top - g) <= DSM_MATCH_M) return { a: A.id, b: B.id, at: x, upper: null, lower: null, source: 'untagged', angleDeg: 0, rule: 'same-level' };
      return { a: A.id, b: B.id, at: x, upper: null, lower: null, source: 'untagged', angleDeg: 0, rule: null, why: Math.abs(za - zb) > DSM_MATCH_M && probes.dsmAt && probes.dsmAt(x) === probes.dsmAt(x) ? 'DSM matches neither' : 'approaches 1–2.5 m apart' };
    }
  }
  return { a: A.id, b: B.id, at: x, upper: null, lower: null, source: 'untagged', angleDeg: 0, rule: null, why: 'no ground' };
}

// ------------------------------------------------------------------ structure kind

export type StructureKind = 'slab-abutments' | 'viaduct-piers' | 'roofed-passage' | 'embankment-portal' | 'steel-truss' | 'masonry-arches';

/** Rule thresholds (plan section 9). */
export const ROOFED_TRACKS = 3;
export const ROOFED_WIDTH_M = 20;
export const PORTAL_SPAN_M = 15;
export const PORTAL_EMBANKMENT_M = 2.5;
export const LONG_SPAN_M = 40;

export interface StructureInput {
  /** A record's kind (data/crossings `structure`); truss and masonry arches come only from here. */
  override?: StructureKind;
  /** bridge:structure values on the upper ways (reported; the kind never follows them, plan section 11). */
  upperStructures: readonly string[];
  /** Parallel rail tracks carried (distinct upper rail ways over the lower way). */
  tracks: number;
  /** What runs on top and what passes under: street or path (highway/path), track (rail), or unknown. */
  upperClass: WayClass | null;
  lowerClass: WayClass | null;
  /** highway=* of the upper and lower ways (a motorway deck is never a roofed passage). */
  upperHighway?: string;
  lowerHighway?: string;
  /** Deck width across the lower way, metres (the covered length of the passage along the lower way). */
  widthAcrossM: number | null;
  /** The opening's span along the upper way, metres (its bridge or raised run). */
  spanM: number | null;
  /** Embankment height either side (the lower of the two, metres above the lower way), when measured. */
  embankmentM: number | null;
}

export interface StructureChoice { kind: StructureKind; rule: string }

const MOTOR = /^(motorway|trunk)(_link)?$/;
export const isMotorway = (highway: string | undefined) => !!highway && MOTOR.test(highway);

/**
 * The structure kind by rule (plan section 11, over section 9), first match wins:
 *   1. a record's override (the only source of a steel truss or masonry arches);
 *   2. an embankment portal: span ≤ PORTAL_SPAN_M with ≥ PORTAL_EMBANKMENT_M of embankment either side;
 *   3. a motorway deck (the upper or the lower way is a motorway or trunk, or its link): on piers past LONG_SPAN_M, else
 *      a slab, whatever its width;
 *   4. a roofed passage on columns: rail over a (non-motorway) street, ≥ ROOFED_TRACKS tracks or wider than ROOFED_WIDTH_M;
 *   5. a viaduct on piers past LONG_SPAN_M; 6. a slab on abutments (the default).
 */
export function chooseStructure(i: StructureInput): StructureChoice {
  if (i.override) return { kind: i.override, rule: 'record' };
  if (i.spanM !== null && i.spanM <= PORTAL_SPAN_M && (i.embankmentM ?? -Infinity) >= PORTAL_EMBANKMENT_M) return { kind: 'embankment-portal', rule: `span ${Math.round(i.spanM)} m, embankment ${i.embankmentM!.toFixed(1)} m` };
  if (isMotorway(i.upperHighway) || isMotorway(i.lowerHighway)) {
    return i.spanM !== null && i.spanM > LONG_SPAN_M ? { kind: 'viaduct-piers', rule: `motorway deck, span ${Math.round(i.spanM)} m` } : { kind: 'slab-abutments', rule: 'motorway deck' };
  }
  const railOverStreet = i.upperClass === 'rail' && (i.lowerClass === 'highway' || i.lowerClass === 'path');
  if (railOverStreet && i.tracks >= ROOFED_TRACKS) return { kind: 'roofed-passage', rule: `${i.tracks} tracks over a street` };
  if (railOverStreet && (i.widthAcrossM ?? 0) > ROOFED_WIDTH_M) return { kind: 'roofed-passage', rule: `rail ${Math.round(i.widthAcrossM!)} m wide over a street` };
  if (i.spanM !== null && i.spanM > LONG_SPAN_M) return { kind: 'viaduct-piers', rule: `span ${Math.round(i.spanM)} m` };
  return { kind: 'slab-abutments', rule: 'default' };
}

// ------------------------------------------------------------------ exceptions

export type ExceptionKind = 'osm-up-bgt-ground' | 'osm-ground-bgt-up' | 'osm-below-bgt-not' | 'osm-ground-bgt-below' | 'other';

export interface LevelException { id: number; cls: WayClass; lengthM: number; osmLevel: number; kind: ExceptionKind; disagreeShare: number; name?: string }

/** The disagreeing ways, longest first. */
export function exceptions(ways: readonly WayLevels[], names: (id: number) => string | undefined = () => undefined): LevelException[] {
  const out: LevelException[] = [];
  for (const w of ways) {
    if (w.verdict !== 'disagree') continue;
    const bgt = majorityBgtSign(w), own = signOf(w.osm.level);
    const kind: ExceptionKind = own > 0 && bgt === 0 ? 'osm-up-bgt-ground' : own === 0 && bgt === 1 ? 'osm-ground-bgt-up' : own < 0 ? 'osm-below-bgt-not' : own === 0 && bgt === -1 ? 'osm-ground-bgt-below' : 'other';
    out.push({ id: w.id, cls: w.cls, lengthM: w.lengthM, osmLevel: w.osm.level, kind, disagreeShare: Math.round((w.disagree / Math.max(1, w.agree + w.disagree)) * 100) / 100, name: names(w.id) });
  }
  return out.sort((a, b) => b.lengthM - a.lengthM || a.id - b.id);
}

function majorityBgtSign(w: WayLevels): Sign | null {
  const len = new Map<Sign, number>();
  for (const s of w.sections) if (s.verdict === 'disagree' && s.bgtSign !== null) len.set(s.bgtSign, (len.get(s.bgtSign) ?? 0) + s.to - s.from);
  return [...len].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

// ------------------------------------------------------------------ geometry

export function bboxOf(rings: readonly (readonly Vec2[])[]): [number, number, number, number] {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const r of rings) for (const [x, y] of r) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return [x0, y0, x1, y1];
}

export function inRing(p: Vec2, r: readonly Vec2[]): boolean {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++)
    if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < ((r[j][0] - r[i][0]) * (p[1] - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
  return c;
}

/** Inside the outer ring and in no hole. */
export const inPolygon = (p: Vec2, rings: readonly (readonly Vec2[])[]) => inRing(p, rings[0]) && !rings.slice(1).some(h => inRing(p, h));
