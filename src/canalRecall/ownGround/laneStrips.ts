// The red cycle lane as one strip per cycleway (lane street-leftovers-20261211 round 2, cause 4: David 2026-12-11 "why
// still breaks in bike lane?" 696a0b23, "bike lane sweeping into the road" cb5129dd / 31e521ff).
//
// Before, the lane was drawn as pieces: the BGT fietspad polygons draped one by one, and across every junction mouth the
// survey calls rijbaan a separate band (cycleThrough.ts) clipped to the carriageway. Where a band met its fietspad it
// met it with a seam: a strip of klinker where it stopped short of the polygon, a jog where the OSM way lay off the
// polygon's centre (laneAlign re-laid 470 of those), a step in width, and 221 bands with no fietspad read at one end.
//
// Here each OSM cycleway chain (ways joined end to end where they run on within THROUGH_MAX_TURN_DEG) is walked every
// STRIP_STEP_M. At each station the BGT fietspad's extent across the way gives the lane's centre and width; a run of
// stations off the fietspad (carriageway, parking, a raised berm or island) of at most STRIP_MOUTH_MAX_M with at most
// THROUGH_MAX_M of carriageway, between fietspad on both sides and straight across, is a junction mouth: the lane runs
// on across it, centre and width carried straight from one side to the other. Anything else ends the strip: a crossing
// (a way tagged a signalled, marked or zebra crossing, STRIP_CROSSING), a wider road, a pavement, a mouth the survey's
// own red crossing already owns (surveyMarkings, redDedupe), the chain's end. The strip's centre is
// smoothed along the run and its width is a running median, so it holds one line and one width through the mouths.
// It lies ROAD_MARK_LIFT.lane over the surface (over the fietspad polygon at ROAD_LIFT.cycle, so the polygon's ragged
// edge at a mouth is covered), at the sidewalk top over raised mouth pieces, each station's level taken at its centre
// and ramped over one station, never a kerb across the lane. Pure; the cell build calls it in cycleThrough's place.
//
// `?laneStrips=1` (groundFixes.ts GROUND_TRIALS); off, cycleThrough's bands are drawn as before.
import { stations, pointAt, vertex, type MeshArrays } from './drape.js';
import type { HeightFn, Vec2 } from './surface.js';
import { SIDEWALK_TOP, type RoadIndex } from './roadSurfaces.js';
import { LIFT, ROAD_MARK_LIFT, isBridgeWay, type LocalWay } from './streets.js';
import { BGT_WIDTH_MAX_M, BGT_WIDTH_MIN_M, THROUGH_MAX_M, THROUGH_MAX_TURN_DEG, THROUGH_RAISED_M, THROUGH_SOLID_M, fietspadSpanAt } from './cycleThrough.js';

export const STRIP_STEP_M = 1;
/** The longest run off the fietspad a strip bridges: cycleThrough's carriage run plus its raised mouth pieces either side. */
export const STRIP_MOUTH_MAX_M = THROUGH_MAX_M + 2 * THROUGH_RAISED_M;
/** A strip shorter than this is not drawn (a fietspad sliver at a junction). */
export const STRIP_MIN_M = 4;
/** Centre smoothing: a moving average over this many stations either side. */
export const STRIP_SMOOTH = 2;
/** Width: a running median over this many stations either side. */
export const STRIP_WIDTH_HALF = 4;
/** A mouth is the survey crossing's when this share of its stations lie on the survey's red. */
export const STRIP_OWNED_SHARE = 0.25;
/** Stations either side of a mouth where the strip keeps its own width: the fietspad's corner is rounded or tapered there. */
export const STRIP_MOUTH_EASE = 2;
/** A mouth may stop this many segments short where a bridge's own red takes the lane on. */
export const STRIP_MOUTH_SHORT = 2;
/** The most a strip's side widens from one station to the next on its way into a mouth, metres. */
export const STRIP_TAPER = 0.35;
/**
 * Where the survey's red across the lane is narrower than STRIP_PINCH of the lane's usual width for STRIP_PINCH_MIN stations
 * or more, or beside a mouth of STRIP_PINCH_MOUTH, the polygon pinches the lane, the lane does not stray: the strip keeps its full width (the Overtoom's end,
 * 4.870817,52.356135: held there, a smooth edge came out with a lump in it).
 */
export const STRIP_PINCH = 0.85, STRIP_PINCH_MIN = 5, STRIP_PINCH_LOOK_M = 2, STRIP_PINCH_MOUTH = 6, STRIP_PINCH_SPAN = 15;
/** A strip held to a fietspad narrower than this at a station ends there, metres. */
export const STRIP_HELD_MIN_M = 0.4;
/** Crossing tags that end a strip (the road crossing's own marking takes over). */
export const STRIP_CROSSING = new Set(['traffic_signals', 'marked', 'zebra', 'uncontrolled']);
/** Classes a mouth may cross. */
const MOUTH = new Set(['carriage', 'parking', 'berm', 'island']);
const RAISED = new Set(['berm', 'island']);

export interface StripStats { chains: number; strips: number; metres: number; mouths: number; mouthMetres: number; /** Mouths not bridged: too long, bent, a pavement or other class in them, or the survey crossing's red. */ ends: { long: number; bent: number; other: number; owned: number; crossing: number; /** Mouths under a way deck's blend (offLimits). */ deck?: number } }
export const emptyStripStats = (): StripStats => ({ chains: 0, strips: 0, metres: 0, mouths: 0, mouthMetres: 0, ends: { long: 0, bent: 0, other: 0, owned: 0, crossing: 0 } });

const key = (p: Vec2) => `${Math.round(p[0] * 10)}:${Math.round(p[1] * 10)}`;
const norm = (v: Vec2): Vec2 => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
/** A cycleway at ground level: not a bridge, tunnel, building passage, covered run (an underpass, Cornelis Lelylaan by
 * BRU0386: drawn on the road over it) or a negative layer. */
const isStripWay = (w: LocalWay) => w.tags.highway === 'cycleway' && w.points.length >= 2 && !isBridgeWay(w) && w.tags.tunnel !== 'yes'
  && w.tags.tunnel !== 'building_passage' && w.tags.covered !== 'yes' && !(Number(w.tags.layer) < 0);

/** One station of a chain: its point, unit direction, the way it lies on. */
interface Station { p: Vec2; d: Vec2; way: number }

/**
 * Chains of cycleways joined end to end: at a node the straightest continuation within THROUGH_MAX_TURN_DEG, each way
 * in one chain. Ways in id order, so every cell that sees the same ways builds the same chains.
 */
export function cycleChains(ways: readonly LocalWay[]): LocalWay[][] {
  const cyc = ways.filter(isStripWay).sort((a, b) => a.id - b.id);
  const ends = new Map<string, LocalWay[]>();
  for (const w of cyc) for (const p of [w.points[0], w.points[w.points.length - 1]]) (ends.get(key(p)) ?? ends.set(key(p), []).get(key(p))!).push(w);
  const used = new Set<number>(), cos = Math.cos(THROUGH_MAX_TURN_DEG * Math.PI / 180), out: LocalWay[][] = [];
  // The next way past `p` leaving in direction `out` (points oriented away from p), or null.
  const next = (p: Vec2, dir: Vec2): LocalWay | null => {
    let best: LocalWay | null = null, bestC = cos;
    for (const o of ends.get(key(p)) ?? []) {
      if (used.has(o.id)) continue;
      const pts = key(o.points[0]) === key(p) ? o.points : [...o.points].reverse();
      const d = norm([pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]]), c = d[0] * dir[0] + d[1] * dir[1];
      if (c >= bestC) { bestC = c; best = o; }
    }
    return best;
  };
  const oriented = (w: LocalWay, from: Vec2): LocalWay => (key(w.points[0]) === key(from) ? w : { ...w, points: [...w.points].reverse() });
  for (const w of cyc) {
    if (used.has(w.id)) continue;
    used.add(w.id);
    const chain: LocalWay[] = [w];
    for (;;) { // forward
      const last = chain[chain.length - 1], n = last.points.length, p = last.points[n - 1];
      const o = next(p, norm([p[0] - last.points[n - 2][0], p[1] - last.points[n - 2][1]]));
      if (!o) break; used.add(o.id); chain.push(oriented(o, p));
    }
    for (;;) { // backward
      const first = chain[0], p = first.points[0];
      const o = next(p, norm([p[0] - first.points[1][0], p[1] - first.points[1][1]]));
      if (!o) break; used.add(o.id);
      const r = oriented(o, p); chain.unshift({ ...r, points: [...r.points].reverse() });
    }
    out.push(chain);
  }
  return out;
}

/** Stations every STRIP_STEP_M along each way of a chain, each way from its own first point (the same in every cell). */
function chainStations(chain: readonly LocalWay[]): Station[] {
  const out: Station[] = [];
  for (const w of chain) {
    const st = stations(w.points), total = st[st.length - 1];
    const n = Math.max(1, Math.round(total / STRIP_STEP_M));
    for (let i = out.length && chain[0] !== w ? 1 : 0; i <= n; i++) {
      const s = (i / n) * total, p = pointAt(w.points, st, s), q = pointAt(w.points, st, Math.min(total, s + 0.5)), r = pointAt(w.points, st, Math.max(0, s - 0.5));
      out.push({ p, d: norm([q[0] - r[0], q[1] - r[1]]), way: w.id });
    }
  }
  return out;
}

export interface StripOptions {
  /** Points the survey's cycle crossing red covers (surveyMarkings): a mouth on it is the crossing's, not the strip's. */
  owned?: (x: number, y: number) => boolean;
  /** Only stations inside this test emit (the cell's own square); all of them are read. */
  emits?: (p: Vec2) => boolean;
  /**
   * Plan only the stations within STRIP_WINDOW_M of this rectangle [x0, y0, x1, y1] (the cell's square): a mouth is at
   * most STRIP_MOUTH_MAX_M long and the smoothing a few stations, so a strip inside the rectangle comes out the same.
   */
  window?: readonly [number, number, number, number];
  /**
   * Points a mouth may not cross (groundCell: a way deck's lateral blend, where the street surface climbs toward the deck
   * over it; a strip carried across a berm there stood 1-1.8 m over the relief under the Ringweg-West, 07ec0473).
   */
  offLimits?: (x: number, y: number) => boolean;
}
/** The margin a planning window keeps round its rectangle, metres (> STRIP_MOUTH_MAX_M + the smoothing). */
export const STRIP_WINDOW_M = 40;

/**
 * Lay the strips of every chain of `ways` into `m` (the cell's `cycle` layer). `height`: the surface the markings lie on.
 */
export function laneStrips(m: MeshArrays, ways: readonly LocalWay[], index: RoadIndex, height: HeightFn, opts: StripOptions = {}): StripStats {
  const { strips, stats } = planLaneStrips(ways, index, opts);
  for (const st of strips) {
    const drawn = emit(m, st, height, index, opts.emits, opts.offLimits);
    if (drawn > 0) { stats.strips++; stats.metres += drawn; }
  }
  return stats;
}

/** One strip: its smoothed centre stations, the width and the lift over the surface at each. */
export interface Strip { pts: Vec2[]; wid: number[]; lift: number[]; /** Off a mouth (more than STRIP_MOUTH_EASE stations): the strip is held inside the surveyed fietspad there (emit `reach`). */ held: boolean[]; /** On the fietspad itself; false: carried across a mouth. */ on: boolean[]; /** The OSM cycleways it runs along. */ ways: number[] }

/** The strips of every chain of `ways` (stats without `strips` and `metres`, which count what a cell emits). */
export function planLaneStrips(ways: readonly LocalWay[], index: RoadIndex, opts: Pick<StripOptions, 'owned' | 'window' | 'offLimits'> = {}): { strips: Strip[]; stats: StripStats } {
  const stats = emptyStripStats(), raisedLift = SIDEWALK_TOP - LIFT.carriageway, out: Strip[] = [];
  const cosMax = Math.cos(THROUGH_MAX_TURN_DEG * Math.PI / 180);
  const crossings = new Set(ways.filter(w => STRIP_CROSSING.has(w.tags.crossing ?? '') || ((w.tags.cycleway === 'crossing' || w.tags.footway === 'crossing') && w.tags.crossing !== 'unmarked' && w.tags.crossing !== 'no')).map(w => w.id));
  const win = opts.window, inWin = (q: Vec2) => !win || (q[0] >= win[0] - STRIP_WINDOW_M && q[0] <= win[2] + STRIP_WINDOW_M && q[1] >= win[1] - STRIP_WINDOW_M && q[1] <= win[3] + STRIP_WINDOW_M);
  // The chains' stations, cut to the window's runs (the stations keep their places along the chain).
  const runs: Station[][] = [];
  for (const chain of cycleChains(ways)) {
    const all = chainStations(chain);
    if (!win) { runs.push(all); continue; }
    for (let i = 0; i < all.length;) {
      if (!inWin(all[i].p)) { i++; continue; }
      let j = i; while (j + 1 < all.length && inWin(all[j + 1].p)) j++;
      runs.push(all.slice(i, j + 1)); i = j + 1;
    }
  }
  for (const S of runs) {
    const n = S.length;
    if (n < 2) continue;
    stats.chains++;
    const cls = S.map(s => index.classAt(s.p[0], s.p[1]));
    const span = S.map(s => fietspadSpanAt(index, s.p, s.d));
    // F: on the fietspad (its extent read across the way).
    const onF = span.map(v => v !== null);
    // A fietspad run shorter than THROUGH_SOLID_M between two runs off it is a sliver inside a junction, not a bracket.
    for (let i = 0; i < n;) {
      if (!onF[i]) { i++; continue; }
      let j = i; while (j + 1 < n && onF[j + 1]) j++;
      if (i > 0 && j < n - 1 && j - i + 1 < THROUGH_SOLID_M) for (let k = i; k <= j; k++) onF[k] = false;
      i = j + 1;
    }
    // Centre and width on the fietspad first, so mouth bridging can check the actual chord between C[a - 1] and C[b + 1].
    const C: Vec2[] = new Array(n), W = new Float64Array(n);
    for (let i = 0; i < n; i++) if (onF[i]) {
      const [lo, hi] = span[i]!, c = (lo + hi) / 2, nx = -S[i].d[1], ny = S[i].d[0];
      C[i] = [S[i].p[0] + nx * c, S[i].p[1] + ny * c]; W[i] = hi - lo;
    }
    // Runs off the fietspad: a mouth when bridged, else the strip ends there.
    const inStrip = onF.slice();
    for (let i = 0; i < n;) {
      if (onF[i]) { i++; continue; }
      let j = i; while (j + 1 < n && !onF[j + 1]) j++;
      const a = i, b = j; i = j + 1;
      if (a === 0 || b === n - 1) continue; // the chain's end: no fietspad beyond
      const len = (b - a + 1) * STRIP_STEP_M;
      if (len > STRIP_MOUTH_MAX_M) { stats.ends.long++; continue; }
      let other = false, owned = 0, carriage = 0, crossing = false;
      for (let k = a; k <= b; k++) {
        if (cls[k] !== null && !MOUTH.has(cls[k]!)) other = true;
        if (cls[k] === 'carriage' || cls[k] === 'parking') carriage++;
        if (opts.owned?.(S[k].p[0], S[k].p[1])) owned++;
        if (crossings.has(S[k].way)) crossing = true;
      }
      if (other) { stats.ends.other++; continue; }
      if (opts.offLimits) { let blocked = false; for (let k = a; k <= b && !blocked; k++) blocked = opts.offLimits(S[k].p[0], S[k].p[1]); if (blocked) { stats.ends.deck = (stats.ends.deck ?? 0) + 1; continue; } }
      // A crossing of a road (the way tagged a signalled or marked crossing) or a carriageway run longer than a
      // side street's mouth ends the strip: the lane meets the crossing's own marking there.
      if (crossing) { stats.ends.crossing++; continue; }
      if (carriage * STRIP_STEP_M > THROUGH_MAX_M) { stats.ends.long++; continue; }
      const da = a >= 2 && onF[a - 2] ? S[a - 2].d : S[a - 1].d;
      const db = b + 2 < n && onF[b + 2] ? S[b + 2].d : S[b + 1].d;
      if (da[0] * db[0] + da[1] * db[1] < cosMax) { stats.ends.bent++; continue; }
      // Also check the actual bridged chord between the two fietspad centres so parallel but laterally offset lanes
      // never sweep diagonally across the carriageway.
      const cdx = C[b + 1][0] - C[a - 1][0], cdy = C[b + 1][1] - C[a - 1][1], cl = Math.hypot(cdx, cdy);
      if (cl > 1e-4) {
        const chx = cdx / cl, chy = cdy / cl;
        if (chx * da[0] + chy * da[1] < cosMax || chx * db[0] + chy * db[1] < cosMax) { stats.ends.bent++; continue; }
      }
      if (owned >= STRIP_OWNED_SHARE * (b - a + 1)) { stats.ends.owned++; continue; }
      for (let k = a; k <= b; k++) inStrip[k] = true;
      stats.mouths++; stats.mouthMetres += len;
    }
    // Carry centre and width straight across each bridged mouth. Anchor on the interior fietspad width behind each
    // mouth edge (not the single outermost station, which clips obliquely against tapered BGT polygon corners and
    // pinched mouths down to BGT_WIDTH_MIN_M, e.g. Leidseplein cbb6c708).
    const anchorWidth = (edge: number, step: -1 | 1): number => {
      const ws: number[] = [];
      for (let t = 1; t <= STRIP_WIDTH_HALF; t++) {
        const q = edge + t * step;
        if (q < 0 || q >= n || !onF[q]) break;
        ws.push(W[q]);
      }
      if (ws.length < 2) ws.push(W[edge]);
      ws.sort((x, y) => x - y);
      return ws[ws.length >> 1];
    };
    for (let i = 0; i < n;) {
      if (!inStrip[i] || onF[i]) { i++; continue; }
      let j = i; while (j + 1 < n && inStrip[j + 1] && !onF[j + 1]) j++;
      const a = i - 1, b = j + 1; i = j + 1;
      const wA = anchorWidth(a, -1), wB = anchorWidth(b, 1);
      if (W[a] < 0.8 * wA) {
        W[a] = wA;
        if (a - 1 >= 0 && onF[a - 1]) {
          const sl = Math.hypot(S[a].p[0] - S[a - 1].p[0], S[a].p[1] - S[a - 1].p[1]);
          C[a] = [C[a - 1][0] + S[a - 1].d[0] * sl, C[a - 1][1] + S[a - 1].d[1] * sl];
        }
      }
      if (W[b] < 0.8 * wB) {
        W[b] = wB;
        if (b + 1 < n && onF[b + 1]) {
          const sl = Math.hypot(S[b + 1].p[0] - S[b].p[0], S[b + 1].p[1] - S[b].p[1]);
          C[b] = [C[b + 1][0] - S[b + 1].d[0] * sl, C[b + 1][1] - S[b + 1].d[1] * sl];
        }
      }
      for (let k = a + 1; k < b; k++) { const t = (k - a) / (b - a); C[k] = [C[a][0] + (C[b][0] - C[a][0]) * t, C[a][1] + (C[b][1] - C[a][1]) * t]; W[k] = wA + (wB - wA) * t; }
    }
    // Strips: maximal runs in the strip, smoothed, drawn.
    for (let i = 0; i < n;) {
      if (!inStrip[i]) { i++; continue; }
      let j = i; while (j + 1 < n && inStrip[j + 1]) j++;
      const a = i, b = j; i = j + 1;
      if ((b - a) * STRIP_STEP_M < STRIP_MIN_M) continue;
      const pts: Vec2[] = [], medW: number[] = [], lift: number[] = [], held: boolean[] = [], on: boolean[] = [];
      for (let k = a; k <= b; k++) {
        // Symmetric window tapers to 0 at the ends so k = a + 1 / b - 1 stay centred instead of jumping longitudinally.
        const h = Math.min(STRIP_SMOOTH, k - a, b - k);
        let sx = 0, sy = 0, c = 0;
        for (let q = k - h; q <= k + h; q++) { sx += C[q][0]; sy += C[q][1]; c++; }
        pts.push([sx / c, sy / c]);
        const ws: number[] = [];
        for (let q = Math.max(a, k - STRIP_WIDTH_HALF); q <= Math.min(b, k + STRIP_WIDTH_HALF); q++) ws.push(W[q]);
        ws.sort((x, y) => x - y);
        medW.push(Math.max(BGT_WIDTH_MIN_M, Math.min(BGT_WIDTH_MAX_M, ws[ws.length >> 1])));
        const at = index.classAt(pts[pts.length - 1][0], pts[pts.length - 1][1]);
        let mouth = false; for (let q = Math.max(a, k - STRIP_MOUTH_EASE); q <= Math.min(b, k + STRIP_MOUTH_EASE); q++) if (!onF[q]) mouth = true;
        held.push(!mouth); on.push(onF[k]);
        lift.push(ROAD_MARK_LIFT.lane + (at !== null && RAISED.has(at) ? raisedLift : 0));
      }
      // Smooth the running-median widths symmetrically so flares and mouth transitions taper without sawtooth steps.
      const wid: number[] = [];
      for (let idx = 0; idx < medW.length; idx++) {
        const h = Math.min(STRIP_SMOOTH, idx, medW.length - 1 - idx);
        let sw = 0, c = 0;
        for (let q = idx - h; q <= idx + h; q++) { sw += medW[q]; c++; }
        wid.push(sw / c);
      }
      out.push({ pts, wid, lift, held, on, ways: [...new Set(S.slice(a, b + 1).map(q => q.way))] });
    }
  }
  return { strips: out, stats };
}

/** Quads between consecutive stations (a segment emits when `emits` takes its midpoint); returns the metres drawn. */
function emit(m: MeshArrays, strip: Strip, height: HeightFn, index: RoadIndex, emits?: (p: Vec2) => boolean, offLimits?: (x: number, y: number) => boolean): number {
  const { pts, wid, lift } = strip, n = pts.length;
  // Mitred normals per station.
  const nrm: Vec2[] = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], d = norm([b[0] - a[0], b[1] - a[1]]);
    return [-d[1], d[0]];
  });
  // The row's reach to the left and right of its centre: off a mouth no farther than the surveyed fietspad (David
  // 2026-12-21, Kinkerstraat / Nassaukade: the cycleway lies some dm off the survey's edge, and the strip's part outside
  // it stood in the asphalt as red wedges), and only where that fietspad is drawn red. Beside grass, a pavement or nothing
  // at all the same part lay there as loose red scraps (2026-12-22, about three in four of 958). In a mouth it lies on the
  // carriageway and its raised pieces too, never on the rest. Null: no fietspad to lie on.
  const reachAt = (p: Vec2, i: number, held: boolean): readonly [number, number] | null => {
    const h = wid[i] / 2;
    const red = (x: number, y: number): boolean => { const c = index.classAt(x, y); return c === 'cycle' ? index.meshAt(x, y) === 'cycle' : !held && c !== null && MOUTH.has(c); };
    // Read halfway to the stations either side too: the quads between them stay off the asphalt where the edge bends.
    const [nx, ny] = nrm[i], at = (t: number) => (held ? [0, 0.5, -0.5] : [0]).every(o => red(p[0] + nx * t + ny * o * STRIP_STEP_M, p[1] + ny * t - nx * o * STRIP_STEP_M));
    if (!at(0)) return null;
    let l = 0, r = 0;
    while (l < h && at(Math.min(h, l + 0.05))) l = Math.min(h, l + 0.05);
    while (r < h && at(-Math.min(h, r + 0.05))) r = Math.min(h, r + 0.05);
    return l + r < STRIP_HELD_MIN_M ? null : [l, r];
  };
  const reach = pts.map((p, i) => reachAt(p, i, strip.held[i]));
  const redAcross = (i: number): number => {
    const [p, [nx, ny]] = [pts[i], nrm[i]], far = wid[i] / 2 + STRIP_PINCH_LOOK_M; let w = 0;
    if (index.classAt(p[0], p[1]) !== 'cycle') return Infinity;
    for (const sg of [1, -1]) for (let t = 0.05; t <= far && index.classAt(p[0] + nx * t * sg, p[1] + ny * t * sg) === 'cycle'; t += 0.05) w += 0.05;
    return w;
  };
  // The width the survey draws hereabouts: a strip wider than that (a lane's first metres, two lanes merging) is no measure.
  const short = pts.map((_, i) => strip.held[i] && !!reach[i] && reach[i]![0] + reach[i]![1] < wid[i] * 0.98), red = short.some(Boolean) ? pts.map((_, i) => redAcross(i)) : [];
  const usual = (i: number): number => { const v = red.slice(Math.max(0, i - STRIP_PINCH_SPAN), i + STRIP_PINCH_SPAN + 1).filter(Number.isFinite).sort((a, b) => a - b); return v.length ? v[v.length >> 1] : Infinity; };
  const pinched = short.map((v, i) => v && red[i] < STRIP_PINCH * Math.min(wid[i], usual(i)));
  const longMouth = (from: number, dir: 1 | -1): boolean => { let k = from; while (k >= 0 && k < n && !strip.held[k]) k += dir; return Math.abs(k - from) >= STRIP_PINCH_MOUTH; };
  for (let i = 0; i < n; i++) {
    if (!pinched[i]) continue;
    let j = i; while (j + 1 < n && (pinched[j + 1] || (j + 2 < n && pinched[j + 2]))) j++;
    if (j - i + 1 >= STRIP_PINCH_MIN || longMouth(i - 1, -1) || longMouth(j + 1, 1)) for (let k = i; k <= j; k++) reach[k] = reachAt(pts[k], k, false);
    i = j;
  }
  // Three vertices per row (left, centre, right) cut transverse chord sag/float by 4x so wide strips hug road crowns
  // and hollows without poking through zebra paint (+6 mm above) or dipping under the asphalt/fietspad surface.
  const row = (i: number): [number, number, number] => {
    const p = pts[i], [hl, hr] = reach[i]!, [nx, ny] = nrm[i];
    const lx = p[0] + nx * hl, ly = p[1] + ny * hl, rx = p[0] - nx * hr, ry = p[1] - ny * hr;
    return [
      vertex(m, lx, ly, height(lx, ly) + lift[i]),
      vertex(m, p[0], p[1], height(p[0], p[1]) + lift[i]),
      vertex(m, rx, ry, height(rx, ry) + lift[i]),
    ];
  };
  // Segments not drawn. A corner in a way deck's blend: the survey's own fietspad is drawn there (the strip's corner would
  // climb with the blend). A mouth is drawn whole but for its last STRIP_MOUTH_SHORT segments against that blend (the
  // lane goes on there on the bridge's own red: Jan van Galenstraat 4.84154,52.37196), or not at all: its red stopped in
  // the middle of the road. Where a mouth goes, the stations beside it are held to the fietspad again.
  const blend = pts.map((p, k) => { if (!offLimits) return false; const h = wid[k] / 2, [nx, ny] = nrm[k]; return offLimits(p[0] + nx * h, p[1] + ny * h) || offLimits(p[0] - nx * h, p[1] - ny * h); });
  // A grey fietspad (roads-v1 `asphalt`) gets no red strip, and a mouth is red only between two red stretches.
  const grey: boolean[] = pts.map((p, i) => strip.on[i] && index.classAt(p[0], p[1]) === 'cycle' && index.meshAt(p[0], p[1]) !== 'cycle');
  for (let i = 0; i < n;) {
    if (strip.on[i]) { i++; continue; }
    let j = i; while (j + 1 < n && !strip.on[j + 1]) j++;
    if ((i > 0 && grey[i - 1]) || (j + 1 < n && grey[j + 1])) grey.fill(true, i, j + 1);
    i = j + 1;
  }
  const segments = () => pts.map((_, i) => i + 1 >= n || !reach[i] || !reach[i + 1] || blend[i] || blend[i + 1] || grey[i] || grey[i + 1]);
  let cut = segments();
  const gone: [number, number][] = [];
  for (let i = 0; i < n;) {
    if (strip.on[i]) { i++; continue; }
    let j = i; while (j + 1 < n && !strip.on[j + 1]) j++;
    // Its red must meet the drawn strip on both sides too.
    const a = Math.max(0, i - STRIP_MOUTH_EASE), b = Math.min(n - 2, j + STRIP_MOUTH_EASE - 1), first = cut.indexOf(false, a), last = cut.lastIndexOf(false, b);
    if (first < 0 || first > b || last < a || first - a + (b - last) > STRIP_MOUTH_SHORT || cut.slice(first, last + 1).includes(true)) gone.push([Math.max(0, i - 1), Math.min(n - 2, j)]);
    i = j + 1;
  }
  if (gone.length) {
    for (const [a, b] of gone) for (let k = Math.max(0, a - STRIP_MOUTH_EASE); k <= Math.min(n - 1, b + 1 + STRIP_MOUTH_EASE); k++) if (strip.on[k]) reach[k] = reachAt(pts[k], k, true);
    cut = segments();
    for (const [a, b] of gone) for (let k = a; k <= b; k++) cut[k] = true;
  }
  // From a held row into a mouth each side widens by at most STRIP_TAPER a station: at an island's nose the full width
  // stood beside the held one as a tooth (Jan van Galenstraat, blind review 2026-12-22).
  for (const step of [1, -1]) for (let i = step > 0 ? 1 : n - 2; i >= 0 && i < n; i += step) {
    const q = reach[i], w = reach[i - step];
    if (!q || !w || (strip.held[i] && strip.on[i])) continue;
    reach[i] = [Math.min(q[0], w[0] + STRIP_TAPER), Math.min(q[1], w[1] + STRIP_TAPER)];
  }
  let metres = 0, prev: [number, number, number] | null = null, prevI = -1;
  for (let i = 0; i + 1 < n; i++) {
    const mid: Vec2 = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2];
    if (emits && !emits(mid)) { prev = null; continue; }
    if (cut[i]) { prev = null; continue; }
    const a = prev && prevI === i ? prev : row(i), b = row(i + 1);
    // a = start (left, centre, right), b = end; CCW seen from above, as drape.ts ribbon.
    m.indices.push(a[2], b[2], b[1], a[2], b[1], a[1], a[1], b[1], b[0], a[1], b[0], a[0]);
    metres += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    prev = b; prevI = i + 1;
  }
  return metres;
}
