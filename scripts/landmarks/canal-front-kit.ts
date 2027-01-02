import * as T from 'three';
import polygonClipping, {type Polygon as PcPolygon} from 'polygon-clipping';
import type {BuildingTools} from './cultural-builders';
import {poly, put, slab, type Frame} from './nearbar-kit';
import {nextStoopFront, stoopFrontWall, type StoopOpening} from './stoop-fronts';
import {balustrade as balustradeLayout} from '../../src/canalRecall/landmarks/balustrade';
import {paneGrid} from '../../src/canalRecall/landmarks/paneGrid';

/**
 * Classical canal-house front assemblies (2026-12-01, famous-houses lane: Herengracht 475 and 476, the Burgemeesterswoning
 * at Herengracht 502 and the Kleine Trippenhuis at Kloveniersburgwal 26). The Gouden Bocht fronts are sandstone or brick
 * lijstgevels under a crowning cornice, with an attic or balustrade over it, rusticated corner strips (geblokte
 * hoeklisenen), tall sash windows of many small panes in plain or eared surrounds, a raised bel-etage reached by a double
 * stoop, and sculpture concentrated on the entrance bay and the crown. Earlier builders each wrote these by hand
 * (Cromhouthuizen's stoop, the Trippenhuis cornice); this module holds them once, on the nearbar-kit wall frame:
 * t along the wall from the viewer's left, y up from the pavement, `out` metres in front of the wall plane.
 *
 * Every solid's back face sits at `out` (sunk behind it by nearbar-kit's sink), so trims never sit flush with a wall;
 * ornament stands 5 cm or more proud. The pure layout functions (`corniceProfile`, `quoinBlocks`, `stoopSteps`,
 * `festoonPoints`) are unit-tested in canal-front-kit.test.ts; nothing in the existing builders calls this module, so
 * every other model is byte-identical.
 */
type Col = Parameters<BuildingTools['add']>[1];

export interface Layer {y: number; h: number; d: number}

/**
 * Crowning cornice as stacked layers, bottom-up: architrave fascia, frieze bed, bed moulding, the corona (the deep
 * overhanging slab) and the cyma on top, which steps back a little. Heights sum to `h`; projections grow to `proj` at
 * the corona. Pure.
 */
export function corniceProfile(h: number, proj: number): Layer[] {
  if (!(h > 0 && proj > 0)) throw Error('corniceProfile: positive sizes required');
  const parts: [number, number][] = [[0.16, 0.18], [0.14, 0.38], [0.14, 0.6], [0.36, 1.0], [0.2, 0.86]];
  const out: Layer[] = [];
  let y = 0;
  for (const [fh, fd] of parts) { out.push({y, h: fh * h, d: fd * proj}); y += fh * h; }
  return out;
}

/** Draw a cornice from t0 to t1 with its foot at y; returns its top. */
export function cornice(b: BuildingTools, F: Frame, t0: number, t1: number, y: number, o: {h: number; proj: number; col: Col; out?: number; returns?: number}): number {
  const out = o.out ?? 0, ret = o.returns ?? 0;
  for (const L of corniceProfile(o.h, o.proj)) {
    // the upper layers return round the ends by their projection (the cornice overhangs the corners)
    const ext = ret > 0 ? Math.min(ret, L.d) : 0;
    slab(b, F, (t0 + t1) / 2, y + L.y, t1 - t0 + 2 * ext, L.h, L.d, o.col, out);
  }
  return y + o.h;
}

/** Rusticated corner blocks (quoins), bottom-up: alternately long and short courses of `course` height. Pure. */
export function quoinBlocks(y0: number, y1: number, course: number): {y: number; h: number; long: boolean}[] {
  if (!(y1 > y0 && course > 0)) return [];
  const n = Math.max(1, Math.round((y1 - y0) / course)), h = (y1 - y0) / n;
  return Array.from({length: n}, (_, i) => ({y: y0 + i * h, h: h - 0.04, long: i % 2 === 0}));
}

/**
 * A corner strip of quoins at t (the strip's outer edge on `side`: -1 = the wall's left end, +1 = its right end):
 * long blocks `long` wide, short ones `short`, each `d` proud.
 */
export function quoins(b: BuildingTools, F: Frame, t: number, y0: number, y1: number, o: {side: -1 | 1; long: number; short: number; course: number; d: number; col: Col; out?: number}) {
  for (const q of quoinBlocks(y0, y1, o.course)) {
    const w = q.long ? o.long : o.short;
    slab(b, F, t - o.side * w / 2, q.y, w, q.h, o.d, o.col, o.out ?? 0);
  }
}

/** Plain pilaster with a base and a capital block; `cap` 'corinthian' adds a bell of acanthus lumps and volutes. */
export function pilaster(b: BuildingTools, F: Frame, t: number, y0: number, y1: number, o: {w: number; d: number; col: Col; cap?: 'plain' | 'corinthian'; out?: number}) {
  const out = o.out ?? 0, capH = o.cap === 'corinthian' ? Math.min(0.9, o.w * 1.1) : 0.3;
  slab(b, F, t, y0, o.w + 0.12, 0.35, o.d + 0.05, o.col, out);
  slab(b, F, t, y0 + 0.35, o.w, y1 - y0 - 0.35 - capH, o.d, o.col, out);
  if (o.cap === 'corinthian') {
    slab(b, F, t, y1 - capH, o.w * 0.92, capH - 0.16, o.d + 0.03, o.col, out);
    for (const [dx, dy, r] of [[-0.3, 0.25, 0.11], [0, 0.22, 0.12], [0.3, 0.25, 0.11], [-0.2, 0.52, 0.1], [0.2, 0.52, 0.1]] as const) {
      put(b, F, new T.SphereGeometry(r * o.w / 0.8, 6, 4).scale(1, 1.2, 0.6), t + dx * o.w, y1 - capH + dy * capH / 0.75, out + o.d + 0.02, o.col);
    }
    for (const s of [-1, 1]) put(b, F, new T.CylinderGeometry(0.08 * o.w / 0.8 + 0.02, 0.08 * o.w / 0.8 + 0.02, 0.12, 8).rotateX(Math.PI / 2), t + s * o.w * 0.46, y1 - 0.26, out + o.d + 0.06, o.col);
    slab(b, F, t, y1 - 0.16, o.w + 0.16, 0.16, o.d + 0.1, o.col, out);
  } else slab(b, F, t, y1 - capH, o.w + 0.14, capH, o.d + 0.08, o.col, out);
}

export interface SashOpts {
  cols: number; rows: number; frame: Col; glass?: Col; bar?: number;
  /** Stone or painted surround (architrave) of width surW, d proud; `ears` adds the eared corners at the head. */
  surround?: Col; surW?: number; surD?: number; ears?: boolean;
  sill?: Col | false; out?: number;
  /** Row index (from the bottom) whose lower bar is the meeting rail between the two sashes. */
  meeting?: number;
}
/** Sash window of cols x rows small panes (roedenverdeling) in a timber frame, on the wall at t, sill y0, head y1. */
export function sash(b: BuildingTools, F: Frame, t: number, y0: number, y1: number, w: number, o: SashOpts) {
  const out = o.out ?? 0, h = y1 - y0;
  if (o.surround) {
    const sw = o.surW ?? 0.16, sd = o.surD ?? 0.08;
    for (const s of [-1, 1]) slab(b, F, t + s * (w / 2 + sw / 2), y0, sw, h, sd, o.surround, out);
    slab(b, F, t, y1, w + 2 * sw + (o.ears ? 0.2 : 0), sw, sd, o.surround, out);
    if (o.ears) for (const s of [-1, 1]) slab(b, F, t + s * (w / 2 + sw + 0.05), y1 - 0.22, 0.1, 0.22, sd, o.surround, out);
  }
  slab(b, F, t, y0, w, h, 0.06, o.glass ?? 'glass', out);
  const rects = paneGrid({width: w, height: h, cols: o.cols, rows: o.rows, bar: o.bar ?? 0.035, frame: 0.07,
    ...(o.meeting ? {transomRows: [o.meeting], transom: 0.07} : {})});
  for (const r of rects) slab(b, F, t + r.x, y0 + r.y, r.w, r.h, r.w > 0.06 && r.h > 0.06 ? 0.11 : 0.1, o.frame, out);
  if (o.sill !== false) slab(b, F, t, y0 - 0.12, w + 0.3, 0.12, 0.16, o.sill ?? 'stone', out);
}

/** Stone balustrade (plinth, turned balusters between dies, handrail) along the wall at height y. */
export function balustradeRun(b: BuildingTools, F: Frame, t0: number, t1: number, y: number, o: {h: number; col: Col; out: number; depth?: number; pitch?: number; bays?: number; post?: number; seg?: number; /** no caps on the balusters, whose ends stand in the plinth and the rail */ open?: boolean}) {
  const W = t1 - t0, d = o.depth ?? 0.32, mid = (t0 + t1) / 2;
  const L = balustradeLayout({width: W, height: o.h, post: o.post ?? 0.32, plinth: o.h * 0.16, rail: o.h * 0.14, baluster: 0.16, pitch: o.pitch ?? 0.26, bays: o.bays ?? 1});
  slab(b, F, mid, y + L.plinth.y, W, L.plinth.h, d + 0.04, o.col, o.out - 0.02);
  slab(b, F, mid, y + L.rail.y, W + 0.04, L.rail.h, d + 0.06, o.col, o.out - 0.03);
  for (const p of L.posts) slab(b, F, mid + p.x, y + p.y, p.w, p.h, d, o.col, o.out);
  for (const q of L.balusters) {
    const r = q.w / 2, hh = q.h;
    const prof = [[0.001, 0], [r * 0.8, 0], [r * 0.55, hh * 0.12], [r, hh * 0.4], [r * 0.45, hh * 0.78], [r * 0.7, hh * 0.9], [r * 0.7, hh], [0.001, hh]];
    put(b, F, new T.LatheGeometry((o.open ? prof.slice(1, -1) : prof).map(([x, yy]) => new T.Vector2(x, yy)), o.seg ?? 6), mid + q.x, y + q.y, o.out + d / 2, o.col);
  }
}

/** Turned urn / vase (finial on a pedestal or attic), total height h, standing at y, centred d/2 in front of `out`. */
export function urn(b: BuildingTools, F: Frame, t: number, y: number, h: number, col: Col, out: number, flame = false) {
  const r = h * 0.3;
  const prof = [[0.001, 0], [r * 0.7, 0], [r * 0.45, h * 0.12], [r, h * 0.42], [r * 0.6, h * 0.66], [r * 0.75, h * 0.74], [r * 0.3, h * 0.84], [0.001, h * (flame ? 1 : 0.86)]];
  put(b, F, new T.LatheGeometry(prof.map(([x, yy]) => new T.Vector2(x, yy)), 7), t, y, out + r, col);
}

export interface StoopFlight {
  /** t of the step nearest the landing, the direction the flight descends (+1 to the right, -1 left), step count. */
  t: number; dir: -1 | 1; n: number;
}
/** Step boxes of one stoop flight down from a landing at `top`: each step's centre t, its top y, its run. Pure. */
export function stoopSteps(top: number, f: StoopFlight, run = 0.28): {t: number; top: number; run: number}[] {
  const rise = top / (f.n + 1);
  return Array.from({length: f.n}, (_, i) => ({t: f.t + f.dir * run * (i + 0.5), top: +(top - rise * (i + 1)).toFixed(4), run}));
}
/**
 * Raised stoop (stoep): a landing from t0 to t1 at height `top`, `depth` deep, on a closed stone front; flights descending
 * sideways along the front; an iron railing (or a stone parapet) along the landing front and each flight.
 */
export function stoop(b: BuildingTools, F: Frame, o: {t0: number; t1: number; top: number; depth: number; flights: StoopFlight[]; stone: Col; rail: Col; parapet?: boolean; posts?: number[]; postCol?: Col; /** what stands in the front under the landing, instead of the list in stoop-fronts-data.ts */ under?: readonly StoopOpening[]}) {
  const {t0, t1, top, depth} = o;
  slab(b, F, (t0 + t1) / 2, top - 0.22, t1 - t0, 0.22, depth, o.stone, 0);
  // the landing stands on a stone front with its cellar door or light, as the photos show it (stoop-fronts-data.ts)
  stoopFrontWall(b, F, {t0, t1, top: top - 0.22, face: depth - 0.15, stone: o.stone}, o.under ?? nextStoopFront());
  const railY = top + 0.9;
  if (o.parapet) slab(b, F, (t0 + t1) / 2, top, t1 - t0, 0.75, 0.22, o.stone, depth - 0.22);
  else {
    const n = Math.max(2, Math.round((t1 - t0) / 0.14));
    for (let i = 0; i <= n; i++) slab(b, F, t0 + 0.04 + (t1 - t0 - 0.08) * i / n, top, 0.025, 0.9, 0.025, o.rail, depth - 0.08);
    slab(b, F, (t0 + t1) / 2, railY - 0.05, t1 - t0, 0.05, 0.05, o.rail, depth - 0.1);
  }
  for (const f of o.flights) {
    const steps = stoopSteps(top, f);
    for (const s of steps) slab(b, F, s.t, 0, s.run + 0.01, s.top, depth - 0.1, o.stone, 0);
    const len = f.n * 0.28, ang = Math.atan2(top, len + 0.28);
    // sloping rail along the outer edge of the flight, with balusters every second step
    const g = new T.BoxGeometry(Math.hypot(len + 0.28, top), 0.05, 0.05).rotateZ(-f.dir * ang);
    put(b, F, g, f.t + f.dir * (len + 0.28) / 2, top / 2 + 0.9, depth - 0.12, o.rail);
    for (let i = 0; i < steps.length; i += 2) slab(b, F, steps[i].t, steps[i].top, 0.025, 0.9, 0.025, o.rail, depth - 0.12);
  }
  for (const t of o.posts ?? []) { // free-standing stone posts (stoeppalen) at the pavement
    put(b, F, new T.CylinderGeometry(0.11, 0.13, 0.85, 8), t, 0.425, depth + 0.3, o.postCol ?? o.stone);
    put(b, F, new T.SphereGeometry(0.12, 8, 4), t, 0.88, depth + 0.3, o.postCol ?? o.stone);
  }
}

/** Step boxes of a stoop flight running straight out from the wall: a landing `depth` deep at `top`, then `n` steps each `run`
 * further out and one rise lower (each box stands from the ground to its tread, its back at the landing's front). Pure. */
export function frontFlightSteps(top: number, depth: number, n: number, run = 0.3): {out: number; top: number; run: number}[] {
  const rise = top / (n + 1);
  return Array.from({length: n}, (_, i) => ({out: +(depth + run * i).toFixed(4), top: +(top - rise * (i + 1)).toFixed(4), run}));
}
/**
 * Raised stoop whose flight runs straight out to the pavement (lane model-fixes-20261212, Prinsengracht 322): a landing `w`
 * wide centred on t at `top`, `depth` deep, and `n` steps descending away from the wall; an iron rail on both sides of the
 * landing and down the flight. The landing and steps are solid stone to the ground (the flight hides what is under it).
 */
export function stoopFront(b: BuildingTools, F: Frame, o: {t: number; w: number; top: number; depth: number; n: number; stone: Col; rail: Col; run?: number}) {
  const {t, w, top, depth, n} = o, run = o.run ?? 0.3;
  slab(b, F, t, 0, w, top, depth, o.stone, 0);
  const steps = frontFlightSteps(top, depth, n, run);
  for (const s of steps) slab(b, F, t, 0, w, s.top, s.run + 0.01, o.stone, s.out);
  const reach = depth + run * n, ang = Math.atan2(top, run * (n + 1));
  for (const side of [-1, 1]) {
    const ts = t + side * (w / 2 - 0.05);
    // the landing's rail, then the sloping rail down the flight with a post at every second step
    slab(b, F, ts, top + 0.85, 0.05, 0.05, depth, o.rail, 0);
    for (const d of [0.05, depth - 0.05]) slab(b, F, ts, top, 0.03, 0.9, 0.03, o.rail, d);
    const len = Math.hypot(reach - depth, top);
    put(b, F, new T.BoxGeometry(0.05, 0.05, len).rotateX(ang), ts, top / 2 + 0.88, (depth + reach) / 2, o.rail);
    for (let i = 0; i < steps.length; i += 2) slab(b, F, ts, steps[i].top, 0.03, 0.9, 0.03, o.rail, steps[i].out + steps[i].run / 2);
  }
}

/** Points of a festoon (swag) hanging between t0 and t1 at y with `drop` sag, n beads. Pure. */
export function festoonPoints(t0: number, t1: number, y: number, drop: number, n: number): [number, number][] {
  return Array.from({length: n + 1}, (_, i) => { const u = i / n, x = u * 2 - 1; return [t0 + (t1 - t0) * u, y - drop * (1 - x * x)] as [number, number]; });
}
/** A carved fruit swag: beads along `festoonPoints`, with tassel drops at both ends. */
export function festoon(b: BuildingTools, F: Frame, t0: number, t1: number, y: number, drop: number, col: Col, out: number, n = 6) {
  const pts = festoonPoints(t0, t1, y, drop, n), r = Math.max(0.05, Math.min(0.14, (t1 - t0) / n * 0.55));
  pts.forEach(([t, yy], i) => { const k = 1 - Math.abs(i / n - 0.5); put(b, F, new T.SphereGeometry(r * (0.7 + 0.5 * k), 6, 4).scale(1.2, 1, 0.6), t, yy, out + 0.04, col); });
  for (const t of [t0, t1]) put(b, F, new T.SphereGeometry(r * 0.7, 5, 4).scale(0.8, 2.2, 0.6), t, y - drop * 0.6, out + 0.04, col);
}

/** Sculpted mass built from ellipsoids [dt, dy, r, sx, sy, sz] about (t, y), each standing out of the wall at `out`. */
export function lumps(b: BuildingTools, F: Frame, t: number, y: number, out: number, parts: readonly (readonly number[])[], col: Col, seg = 6) {
  for (const [dt, dy, r, sx = 1, sy = 1, sz = 1] of parts) put(b, F, new T.SphereGeometry(r, seg, Math.max(3, seg - 2)).scale(sx, sy, sz), t + dt, y + dy, out + r * sz * 0.8, col);
}

/**
 * Cartouche: an oval shield (coat of arms field) in a scrolled frame, centred at (t, y), w x h: a frame ring 16 cm deep,
 * the field 10 cm, flat C-scroll plates rolling out of both sides and a shell plate on top.
 */
export function cartouche(b: BuildingTools, F: Frame, t: number, y: number, w: number, h: number, col: Col, out: number, field: Col = col) {
  const ring = new T.Shape(); ring.absellipse(0, 0, w / 2, h / 2, 0, Math.PI * 2, false, 0);
  const hole = new T.Path(); hole.absellipse(0, 0, w * 0.34, h * 0.36, 0, Math.PI * 2, true, 0); ring.holes.push(hole);
  put(b, F, new T.ExtrudeGeometry(ring, {depth: 0.16, bevelEnabled: false, curveSegments: 8}), t, y, out, col);
  const sh = new T.Shape(); sh.absellipse(0, 0, w * 0.36, h * 0.38, 0, Math.PI * 2, false, 0);
  put(b, F, new T.ExtrudeGeometry(sh, {depth: 0.1, bevelEnabled: false, curveSegments: 8}), t, y, out, field);
  // C-scrolls rolling out of the frame on both sides (flat plates), a shell plate on top
  for (const s of [-1, 1] as const) scrollPlate(b, F, t + s * w * 0.42, y - h * 0.42, w * 0.22, h * 0.7, Math.min(w, h) * 0.13, s, 0.08, col, out + 0.02);
  poly(b, F, t, y + h * 0.42, [[-w * 0.24, 0], [w * 0.24, 0], [w * 0.2, h * 0.12], [w * 0.1, h * 0.2], [0, h * 0.24], [-w * 0.1, h * 0.2], [-w * 0.2, h * 0.12]], 0.12, col, out + 0.02);
}

/** Round window (oeil-de-boeuf / oculus) with radial glazing bars and a moulded ring. */
export function oculus(b: BuildingTools, F: Frame, t: number, y: number, r: number, o: {ring: Col; frame: Col; glass?: Col; out?: number; spokes?: number}) {
  const out = o.out ?? 0;
  const ring = new T.Shape(); ring.absarc(0, 0, r + 0.14, 0, Math.PI * 2, false);
  const hole = new T.Path(); hole.absarc(0, 0, r, 0, Math.PI * 2, true); ring.holes.push(hole);
  put(b, F, new T.ExtrudeGeometry(ring, {depth: 0.14, bevelEnabled: false, curveSegments: 12}), t, y, out, o.ring);
  const disc = new T.Shape(); disc.absarc(0, 0, r, 0, Math.PI * 2, false);
  put(b, F, new T.ExtrudeGeometry(disc, {depth: 0.05, bevelEnabled: false, curveSegments: 12}), t, y, out, o.glass ?? 'glass');
  const n = o.spokes ?? 8;
  for (let i = 0; i < n / 2; i++) put(b, F, new T.BoxGeometry(2 * r, 0.035, 0.04).rotateZ(Math.PI * i / (n / 2)).translate(0, 0, 0.07), t, y, out, o.frame);
}

export type Surf = {type: string; rings: number[][][]};
/**
 * Weld T-junctions: insert into every ring edge of every surface the vertices of the other surfaces that lie on that edge's
 * interior (within `tol` m), so neighbouring 3DBAG pieces share their edges. LoD2.2 leaves a wall's 32 m edge whole where its
 * neighbour is split at a roof step; the mesh then has a zero-width crack the audit counts as a 64 m open boundary loop
 * (Oosterdokseiland, 2026-12-06). Only adds collinear vertices: a shell without T-junctions comes back with equal rings. Pure.
 */
export function weldTJunctions(surfaces: Surf[], tol = 0.002): Surf[] {
  const pts: number[][] = [];
  const seen = new Set<string>();
  for (const s of surfaces) for (const r of s.rings) for (const p of r) { const k = p.map(v => v.toFixed(4)).join(','); if (!seen.has(k)) { seen.add(k); pts.push(p); } }
  const onSeg = (a: number[], b: number[], p: number[]): number | null => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
    if (L2 < 1e-12) return null;
    const u = ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / L2, L = Math.sqrt(L2);
    if (u * L <= tol || (1 - u) * L <= tol) return null;
    const q = [a[0] + d[0] * u - p[0], a[1] + d[1] * u - p[1], a[2] + d[2] * u - p[2]];
    return Math.hypot(q[0], q[1], q[2]) <= tol ? u : null;
  };
  return surfaces.map(s => {
    let changed = false;
    const rings = s.rings.map(r => {
      const out: number[][] = [];
      const n = r.length, closed = n > 1 && r[0].every((v, i) => v === r[n - 1][i]);
      const m = closed ? n - 1 : n;
      for (let i = 0; i < m; i++) {
        const a = r[i], b = r[(i + 1) % m];
        out.push(a);
        const lo = [Math.min(a[0], b[0]) - tol, Math.min(a[1], b[1]) - tol, Math.min(a[2], b[2]) - tol], hi = [Math.max(a[0], b[0]) + tol, Math.max(a[1], b[1]) + tol, Math.max(a[2], b[2]) + tol];
        const ins: [number, number[]][] = [];
        for (const p of pts) {
          if (p[0] < lo[0] || p[0] > hi[0] || p[1] < lo[1] || p[1] > hi[1] || p[2] < lo[2] || p[2] > hi[2]) continue;
          const u = onSeg(a, b, p);
          if (u !== null) ins.push([u, p]);
        }
        ins.sort((x, y) => x[0] - y[0]);
        for (const [, p] of ins) out.push(p);
        if (ins.length) changed = true;
      }
      if (closed) out.push(out[0]);
      return out;
    });
    return changed ? {...s, rings} : s;
  });
}

/**
 * Cut every hole-free wall surface that crosses the vertical plane t = `t` of frame F into its two sides, so a 3DBAG front
 * spanning two houses of one pand can take a different colour per house (Herengracht 473 / 475). Roofs and walls that do
 * not cross are returned unchanged. Pure.
 */
export function splitWallsAt(surfaces: Surf[], F: Frame, t: number): Surf[] {
  const along = (p: number[]) => (p[0] - F.origin[0]) * F.tangent[0] + (p[2] - F.origin[1]) * F.tangent[1] - t;
  const out: Surf[] = [];
  for (const s of surfaces) {
    const r = s.rings[0];
    if (s.type !== 'WallSurface' || s.rings.length > 1 || !(r.some(p => along(p) < -1e-6) && r.some(p => along(p) > 1e-6))) { out.push(s); continue; }
    for (const side of [-1, 1]) {
      const ring: number[][] = [];
      for (let i = 0; i < r.length; i++) {
        const a = r[i], b = r[(i + 1) % r.length], da = side * along(a), db = side * along(b);
        if (da >= 0) ring.push(a);
        if ((da >= 0) !== (db >= 0)) { const u = da / (da - db); ring.push(a.map((v, k) => v + (b[k] - v) * u)); }
      }
      if (ring.length >= 3) out.push({...s, rings: [ring]});
    }
  }
  return out;
}

/** Half-plane clip of a planar ring: keep the points where f >= 0, interpolating every coordinate on crossing edges. */
export function clipRing(r: number[][], f: (p: number[]) => number): number[][] {
  const out: number[][] = [];
  for (let i = 0; i < r.length; i++) {
    const a = r[i], b = r[(i + 1) % r.length], da = f(a), db = f(b);
    if (da >= 0) out.push(a);
    if ((da >= 0) !== (db >= 0)) { const u = da / (da - db); out.push(a.map((v, k) => v + (b[k] - v) * u)); }
  }
  return out;
}

/** A wall piece that `cutWallBand` kept: which side of the removed band it lies on. */
export type CutSurf = Surf & {part?: 'left' | 'right' | 'below' | 'above'};

/**
 * Remove the band t0..t1 (along frame F) x y0..y1 from every hole-free 3DBAG wall that lies on F's plane (every vertex within
 * `maxOff` m of it), so a bespoke front with real openings can take that band's place and the shell keeps what lies outside
 * it: the walls round the corner, a gable or attic over the cut, the neighbouring part of a long wall. Pieces are tagged
 * `part` (left/right of the band, below/above it). Roofs, walls off the plane and walls with holes are returned unchanged.
 * Pure.
 *
 * Why (Paleis van Justitie, 2026-12-06): the courthouse's 125 m Prinsengracht front is ten 3DBAG wall pieces whose tops step
 * between the 19.0 m attic and the 20.5 m pavilion balustrades; the openings are drawn from the pavement to the attic and the
 * shell's own pieces above stay, so the roofs still meet a wall everywhere.
 */
export function cutWallBand(surfaces: Surf[], F: Frame, t0: number, t1: number, y0: number, y1: number, maxOff = 0.35): CutSurf[] {
  const along = (p: number[]) => (p[0] - F.origin[0]) * F.tangent[0] + (p[2] - F.origin[1]) * F.tangent[1];
  const off = (p: number[]) => (p[0] - F.origin[0]) * F.n[0] + (p[2] - F.origin[1]) * F.n[1];
  const out: CutSurf[] = [];
  const E = 1e-6;
  for (const s of surfaces) {
    const r = s.rings[0];
    const onPlane = s.type === 'WallSurface' && s.rings.length === 1 && r.every(p => Math.abs(off(p)) < maxOff);
    const touches = onPlane && r.some(p => along(p) > t0 + E) && r.some(p => along(p) < t1 - E) && r.some(p => p[1] > y0 + E) && r.some(p => p[1] < y1 - E);
    if (!touches) { out.push(s); continue; }
    const pieces: [CutSurf['part'], number[][]][] = [];
    pieces.push(['left', clipRing(r, p => t0 - along(p))], ['right', clipRing(r, p => along(p) - t1)]);
    const mid = clipRing(clipRing(r, p => along(p) - t0), p => t1 - along(p));
    if (mid.length >= 3) pieces.push(['below', clipRing(mid, p => y0 - p[1])], ['above', clipRing(mid, p => p[1] - y1)]);
    for (const [part, ring] of pieces) {
      if (ring.length < 3) continue;
      // drop slivers: a piece without area in the wall plane (either extent under a millimetre)
      const ts = ring.map(along), ys = ring.map(p => p[1]);
      if (Math.max(...ts) - Math.min(...ts) < 1e-3 || Math.max(...ys) - Math.min(...ys) < 1e-3) continue;
      out.push({...s, rings: [ring], part});
    }
  }
  return out;
}

/**
 * Merge the 3DBAG walls lying on F's plane (within `maxOff`, planar within `planeTol`; only walls whose mean offsets agree within
 * `groupTol` merge, so the parallel faces of a jogged front stay apart) into their union,
 * one wall per connected outline. LoD2.2 splits one facade at every roof-part boundary (IJdock's west front comes as seven
 * walls with T-junctions), so an opening across a split would fit no single wall; the union takes it. Walls on the plane that
 * stand alone are returned as they are; a group whose union has a hole keeps the hole (rings[1..]). Other surfaces untouched.
 */
export function mergePlaneWalls(surfaces: Surf[], F: Frame, o: {maxOff?: number; planeTol?: number; groupTol?: number} = {}): Surf[] {
  const maxOff = o.maxOff ?? 0.35, planeTol = o.planeTol ?? 0.06, groupTol = o.groupTol ?? 0.03;
  const along = (p: number[]) => (p[0] - F.origin[0]) * F.tangent[0] + (p[2] - F.origin[1]) * F.tangent[1];
  const offOf = (p: number[]) => (p[0] - F.origin[0]) * F.n[0] + (p[2] - F.origin[1]) * F.n[1];
  const out: Surf[] = [];
  const groups: {off: number; items: Surf[]}[] = [];
  for (const s of surfaces) {
    const r = s.rings[0];
    if (s.type !== 'WallSurface' || s.rings.length !== 1 || r.length < 3) { out.push(s); continue; }
    const offs = r.map(offOf), off = offs.reduce((a, b) => a + b, 0) / offs.length;
    if (Math.abs(off) > maxOff || offs.some(v => Math.abs(v - off) > planeTol)) { out.push(s); continue; }
    // a wall square to the plane (a jog's return, no width along t) has no area to unite: keep it
    const ts = r.map(along);
    if (Math.max(...ts) - Math.min(...ts) < 0.01) { out.push(s); continue; }
    const g = groups.find(x => Math.abs(x.off - off) < groupTol);
    if (g) g.items.push(s); else groups.push({off, items: [s]});
  }
  for (const g of groups) {
    if (g.items.length < 2) { out.push(...g.items); continue; }
    const polys: PcPolygon[] = g.items.map(s => { const ring = s.rings[0].map(p => [along(p), p[1]] as [number, number]); return [[...ring, ring[0]]]; });
    const merged = polygonClipping.union(polys[0], ...polys.slice(1));
    const [pa, pb, pc] = fitWallPlane(g.items.flatMap(s => s.rings[0].map(p => [along(p), p[1], offOf(p)] as [number, number, number])));
    const known = new Map<string, number>();
    for (const s of g.items) for (const p of s.rings[0]) known.set(`${Math.round(along(p) * 1000)},${Math.round(p[1] * 1000)}`, offOf(p));
    const to3 = ([t, y]: [number, number]) => { const o = known.get(`${Math.round(t * 1000)},${Math.round(y * 1000)}`) ?? pa + pb * t + pc * y; return [F.origin[0] + F.tangent[0] * t + F.n[0] * o, y, F.origin[1] + F.tangent[1] * t + F.n[1] * o]; };
    for (const poly of merged) out.push({type: 'WallSurface', rings: poly.map(ring => ring.slice(0, -1).map(p => to3(p as [number, number])))});
  }
  return out;
}

/** A rectangular opening in wall-local (t, y): t along F.tangent from F.origin, y up; `depth` m deep (glass back at o = -depth). */
export type ShellOpening = {t0: number; t1: number; y0: number; y1: number; depth: number};
/** Wall-local triangle (t, y, o), counter-clockwise seen from where it faces. */
export type LocalTri = [number, number, number][];
/**
 * One shell wall redrawn with openings: face, reveals and backs in (t, y, o) with o measured from F's plane (the wall's own
 * fitted plane included); `off` is the wall's mean offset from F, for reference.
 */
export type HoledShellWall = {surface: Surf; off: number; face: LocalTri[]; reveals: LocalTri[]; backs: {k: number; tris: LocalTri[]}[]};

/**
 * Least-squares plane o = a + b t + c y through wall points given as (t, y, o): a 3DBAG wall a few centimetres out of true
 * (tilted) is redrawn on its own plane, so its edges still meet the shell's neighbouring walls and roofs.
 */
export function fitWallPlane(pts: [number, number, number][]): [number, number, number] {
  const n = pts.length;
  const mt = pts.reduce((a, p) => a + p[0], 0) / n, my = pts.reduce((a, p) => a + p[1], 0) / n, mo = pts.reduce((a, p) => a + p[2], 0) / n;
  let stt = 0, sty = 0, syy = 0, sto = 0, syo = 0;
  for (const [t, y, o] of pts) { const dt = t - mt, dy = y - my, d = o - mo; stt += dt * dt; sty += dt * dy; syy += dy * dy; sto += dt * d; syo += dy * d; }
  const det = stt * syy - sty * sty;
  if (Math.abs(det) < 1e-9) return [mo, 0, 0];
  const b = (sto * syy - syo * sty) / det, c = (syo * stt - sto * sty) / det;
  return [mo - b * mt - c * my, b, c];
}

/** Point in polygon (even-odd), polygon in (t, y). */
function inPoly(poly: [number, number][], t: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ti, yi] = poly[i], [tj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && t < tj + ((y - yi) * (ti - tj)) / (yj - yi)) inside = !inside;
  }
  return inside;
}

/**
 * Cut rectangular openings into the 3DBAG walls lying on frame F's plane (within `maxOff` of it, parallel, planar within
 * `planeTol`), whatever their outline: a sloped top, a step, a gable. Each opening goes to the one wall polygon that holds it
 * with `margin` to spare (corners and edge midpoints inside, no polygon vertex inside it) and clear of openings already taken;
 * the others are dropped. A wall that takes an opening is removed from `rest` and returned triangulated with its holes (earcut),
 * with four reveals per opening and the back at -depth; walls that take none stay in `rest` unchanged, so a facade whose
 * openings all miss is byte-identical to the shell. `taken[k]` says whether opening k was cut.
 *
 * Why (2026-12-06, IJdock): modern shells step and slope (IJdock's court rises along a 45-degree roof face), and a rectangular
 * band cut (cutWallBand) would leave the sloped piece unwindowed or need the slope redrawn by hand.
 */
export function holeShellWalls(surfaces: Surf[], F: Frame, openings: ShellOpening[], o: {maxOff?: number; planeTol?: number; margin?: number} = {}):
    {rest: Surf[]; walls: HoledShellWall[]; taken: boolean[]} {
  const maxOff = o.maxOff ?? 0.35, planeTol = o.planeTol ?? 0.06, margin = o.margin ?? 0.1;
  const along = (p: number[]) => (p[0] - F.origin[0]) * F.tangent[0] + (p[2] - F.origin[1]) * F.tangent[1];
  const offOf = (p: number[]) => (p[0] - F.origin[0]) * F.n[0] + (p[2] - F.origin[1]) * F.n[1];
  const taken = openings.map(() => false);
  const rest: Surf[] = [], walls: HoledShellWall[] = [];
  for (const s of surfaces) {
    const r = s.rings[0];
    if (s.type !== 'WallSurface' || s.rings.length !== 1 || r.length < 3) { rest.push(s); continue; }
    const offs = r.map(offOf), off = offs.reduce((a, b) => a + b, 0) / offs.length;
    if (Math.abs(off) > maxOff || offs.some(v => Math.abs(v - off) > planeTol)) { rest.push(s); continue; }
    const poly: [number, number][] = r.map(p => [along(p), p[1]]);
    // drop a repeated closing vertex
    if (poly.length > 3 && Math.hypot(poly[0][0] - poly[poly.length - 1][0], poly[0][1] - poly[poly.length - 1][1]) < 1e-6) poly.pop();
    const mine: number[] = [];
    openings.forEach((op, k) => {
      if (taken[k]) return;
      const a = op.t0 - margin, c = op.t1 + margin, lo = op.y0 - margin, hi = op.y1 + margin;
      const probes: [number, number][] = [[a, lo], [c, lo], [c, hi], [a, hi], [(a + c) / 2, lo], [(a + c) / 2, hi], [a, (lo + hi) / 2], [c, (lo + hi) / 2]];
      if (!probes.every(([t, y]) => inPoly(poly, t, y))) return;
      if (poly.some(([t, y]) => t > a && t < c && y > lo && y < hi)) return;
      if (mine.some(j => openings[j].t0 < c && a < openings[j].t1 && openings[j].y0 < hi && lo < openings[j].y1)) return;
      mine.push(k); taken[k] = true;
    });
    if (!mine.length) { rest.push(s); continue; }
    const contour = poly.map(([t, y]) => new T.Vector2(t, y));
    const holes = mine.map(k => { const q = openings[k]; return [new T.Vector2(q.t0, q.y0), new T.Vector2(q.t1, q.y0), new T.Vector2(q.t1, q.y1), new T.Vector2(q.t0, q.y1)]; });
    const pts = [...contour, ...holes.flat()];
    // the wall's own plane (o = a + b t + c y); outline vertices keep their exact 3DBAG offset so the seams with the shell stay shut
    const [pa, pb, pc] = fitWallPlane(r.map(p => [along(p), p[1], offOf(p)] as [number, number, number]));
    const ov = (i: number) => i < contour.length ? offs[i] : pa + pb * pts[i].x + pc * pts[i].y;
    const face: LocalTri[] = T.ShapeUtils.triangulateShape(contour, holes).map(([i, j, k]) => {
      const A = pts[i], B = pts[j], C = pts[k];
      const ccw = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x) > 0;
      const tri: LocalTri = [[A.x, A.y, ov(i)], [B.x, B.y, ov(j)], [C.x, C.y, ov(k)]];
      return ccw ? tri : [tri[0], tri[2], tri[1]];
    });
    const reveals: LocalTri[] = [], backs: {k: number; tris: LocalTri[]}[] = [];
    const quad = (q: [number, number, number][]) => [[q[0], q[1], q[2]], [q[0], q[2], q[3]]] as LocalTri[];
    for (const k of mine) {
      const {t0, t1, y0, y1, depth: d} = openings[k];
      reveals.push(
        ...quad([[t0, y0, 0], [t0, y1, 0], [t0, y1, -d], [t0, y0, -d]]),   // left jamb, faces +t
        ...quad([[t1, y0, 0], [t1, y0, -d], [t1, y1, -d], [t1, y1, 0]]),   // right jamb, faces -t
        ...quad([[t0, y0, 0], [t0, y0, -d], [t1, y0, -d], [t1, y0, 0]]),   // sill, faces +y
        ...quad([[t0, y1, 0], [t1, y1, 0], [t1, y1, -d], [t0, y1, -d]]),   // head, faces -y
      );
      backs.push({k, tris: quad([[t0, y0, -d], [t1, y0, -d], [t1, y1, -d], [t0, y1, -d]])});
    }
    const lift = (tris: LocalTri[]) => tris.map(tr => tr.map(([t, y, o]) => [t, y, o + pa + pb * t + pc * y]) as LocalTri);
    walls.push({surface: s, off, face, reveals: lift(reveals), backs: backs.map(x => ({k: x.k, tris: lift(x.tris)}))});
  }
  return {rest, walls, taken};
}

/*
 * Low-relief carving as shaped plates (2026-12-01 review: ellipsoid clusters read as eggs or beads at street distance).
 * Carved stone on these fronts reads as a silhouette with one or two depth steps, so each ornament is an outline
 * extruded a few centimetres, with at most a raised inner plate. Outlines are pure and unit-tested.
 */
type P2 = [number, number];

/**
 * S-scroll band from (0, 0) to (w, h): a smoothstep centreline, the band `th` thick at the foot tapering to half at the
 * head, as one closed outline; `volutes` are the rolled ends [x, y, r]. Mirror x for the other side. Pure.
 */
export function scrollOutline(w: number, h: number, th: number, n = 12): {band: P2[]; volutes: [number, number, number][]} {
  const c = (u: number): P2 => [w * u, h * (3 * u * u - 2 * u * u * u)];
  const left: P2[] = [], right: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, [x, y] = c(u), [x2, y2] = c(Math.min(1, u + 1e-3)), [x1, y1] = c(Math.max(0, u - 1e-3));
    const tx = x2 - x1, ty = y2 - y1, L = Math.hypot(tx, ty) || 1, nx = -ty / L, ny = tx / L, k = th * (1 - 0.5 * u) / 2;
    left.push([x + nx * k, y + ny * k]); right.push([x - nx * k, y - ny * k]);
  }
  return {band: [...left, ...right.reverse()], volutes: [[0, 0, th * 0.8], [w, h, th * 0.5]]};
}

/** Crescent swag (carved garland) hanging from t0 to t1 (local x 0..span) with sag `drop`, `th` thick at the middle. Pure. */
export function swagOutline(span: number, drop: number, th: number, n = 12): P2[] {
  const top: P2[] = [], bot: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, x = span * u, s = 1 - (2 * u - 1) ** 2;
    top.push([x, -drop * s]); bot.push([x, -drop * s - th * s - 0.02]);
  }
  return [...top, ...bot.reverse()];
}

/** Pendant drop (hanging trophy, acanthus drop): knot of width w at the top (y 0) tapering to a point at -h. Pure. */
export function dropOutline(w: number, h: number): P2[] {
  const k: [number, number][] = [[0.5, 0], [0.5, -0.08], [0.32, -0.14], [0.42, -0.3], [0.36, -0.55], [0.22, -0.8], [0.06, -1]];
  return [...k.map(([x, y]) => [x * w, y * h] as P2), ...k.slice().reverse().map(([x, y]) => [-x * w, y * h] as P2)];
}

/** An S-scroll plate at (t, y) rising to (t + side * w, y + h), `d` deep, its volutes as discs 3 cm proud. */
export function scrollPlate(b: BuildingTools, F: Frame, t: number, y: number, w: number, h: number, th: number, side: -1 | 1, d: number, col: Col, out: number) {
  const s = scrollOutline(w, h, th);
  poly(b, F, t, y, s.band.map(([x, yy]) => [side * x, yy] as [number, number]), d, col, out);
  for (const [x, yy, r] of s.volutes) put(b, F, new T.CylinderGeometry(r, r, d + 0.03, 12).rotateX(Math.PI / 2).translate(0, 0, (d + 0.03) / 2), t + side * x, y + yy, out, col);
}

/** A carved swag plate from t0 to t1 hanging from y, with drop plates at both ends. */
export function swagPlate(b: BuildingTools, F: Frame, t0: number, t1: number, y: number, drop: number, th: number, d: number, col: Col, out: number) {
  poly(b, F, t0, y, swagOutline(t1 - t0, drop, th), d, col, out);
  for (const t of [t0, t1]) poly(b, F, t, y + 0.04, dropOutline(th * 1.1, drop * 1.6), d * 0.8, col, out);
}

/** Pendant drop plate at (t, y) hanging down by h, with a raised inner plate. */
export function dropPlate(b: BuildingTools, F: Frame, t: number, y: number, w: number, h: number, d: number, col: Col, out: number) {
  poly(b, F, t, y, dropOutline(w, h), d, col, out);
  poly(b, F, t, y - h * 0.12, dropOutline(w * 0.6, h * 0.7), d * 0.6, col, out + d - 0.01);
}
