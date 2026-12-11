/**
 * Inferred rear facades for block-face chunks.
 *
 * A face models only the street side. On a straight row the backs then form one blank plane (a 91 x 13.5 m wall with no
 * opening), which is wrong (real rears are windowed) and visible from courtyards, side streets and the intro flight.
 * Without a rear photo we add a plain window grid per pand from what is known: the surveyed rear edges of its own
 * footprint, its storey heights and its eaves. Everything here is INFERRED and reported as such (report.json `rears`,
 * strip sheet); a rear photo would replace the grid, not the mechanism.
 *
 * Rules (each is a regression in blockFace.test.ts):
 *  - a rear edge faces away from the street (outward normal within ~37 degrees of the reverse frontage normal) and is
 *    at least `minEdgeM` long;
 *  - never on a party wall or a wall shared with a neighbour: a window whose centre lies on a neighbour footprint edge
 *    (within `partyTolM`), or whose outside is inside a neighbour footprint, is not placed;
 *  - windows are attached and never z-fight (rearZFight.test.ts): a sloped frame ring whose outer edge stands on the wall
 *    and whose inner edge is `paneM` (4 cm) proud, around a glass pane in that inner plane. Nothing lies parallel within
 *    3 cm of the wall or of another part (the GLB audit's coplanar and 2-3 cm "tight" bands bleed through at distance;
 *    the old full frame plate 3 cm proud under a pane 1.5 cm in front of it was 187 m2 of z-fight on kinker-1-29), and
 *    nothing is more than 5 cm from the wall;
 *  - modest cost: 10 triangles per window (frame ring 8 + pane 2).
 */
import * as T from 'three';
import type {BuildingFacts} from '../buildingRecipe/facts.ts';
import {pointInRing} from '../buildingRecipe/facts.ts';

export interface RearOptions {
  minEdgeM?: number;
  /** Window pitch along an edge (m). */
  pitchM?: number;
  windowWidthM?: number;
  /** Margin kept free at each end of an edge and around shared spans (m). */
  marginM?: number;
  partyTolM?: number;
  /** Triangles the pand may still spend (its house budget minus what it already has). A grid that does not fit loses whole
   *  storeys from the ground floor up (yard walls and extensions hide those first); the loss is reported. */
  maxTriangles?: number;
  /** Lane bare-walls (flankNeighbours.ts, `KIT_FLANKS=1`): also grid the side edges (normal within ~60 degrees of square to
   *  the frontage), upper storeys only, kept off `outside` footprints (RD rings of buildings not in the face). Absent =
   *  rears only, byte-identical. */
  flanks?: {outside: readonly (readonly number[])[][]};
}

export interface RearEdgeReport { lengthM: number; windowsPerStorey: number; skippedShared: number;
  /** A side (flank) edge (`flanks` option), absent on rear edges. */
  flank?: true;
  /** Window columns with no single wall plane under the whole frame (no wall within 6 cm, or one stepped > 1 cm). */
  skippedOffWall?: number }
export interface RearReport {
  pandId: string;
  source: 'inferred';
  edges: RearEdgeReport[];
  windows: number;
  triangles: number;
  /** Storey heights the grid used (floor to floor, m). */
  storeys: number[];
  maxProudM: number;
  /** Windows left out to stay inside `maxTriangles` (absent when none). */
  droppedForBudget?: number;
}

/** Triangles per inferred window: sloped frame ring (8) + glass pane (2). */
export const REAR_WINDOW_TRIANGLES = 10;

export const REAR_DEFAULTS = {minEdgeM: 2.2, pitchM: 2.5, windowWidthM: 1.05, marginM: 0.9, partyTolM: 0.12, paneM: 0.04, frameM: 0.09};

/** A flank edge: |cos| of its normal against the frontage normal at most this (within ~60 degrees of square). */
export const FLANK_MAX_DOT = 0.5;
/** Flank edges shorter than this get no grid (a corner chamfer or a jog). */
export const FLANK_MIN_EDGE_M = 3;

const sub = (a: number[], b: number[]) => [a[0] - b[0], a[1] - b[1]];

/** Distance from point to segment, in the plane. */
function segDistance(p: number[], a: number[], b: number[]): number {
  const ab = sub(b, a), ap = sub(p, a), len2 = ab[0] * ab[0] + ab[1] * ab[1] || 1, t = Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1]) / len2));
  return Math.hypot(p[0] - (a[0] + ab[0] * t), p[1] - (a[1] + ab[1] * t));
}

/** Rear edges of the main outer ring in RD: [a, b, outwardNormal(unit)]. */
export function rearEdges(facts: BuildingFacts, opts: RearOptions = {}): {a: number[]; b: number[]; n: number[]; flank?: true}[] {
  const minEdge = opts.minEdgeM ?? REAR_DEFAULTS.minEdgeM, front = facts.fronts[0].outwardNormalRD, fl = Math.hypot(front[0], front[1]);
  const out: {a: number[]; b: number[]; n: number[]; flank?: true}[] = [];
  for (const poly of facts.surveyFootprintPolygonsRD) {
    const ring = poly[0], area = ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), sign = area > 0 ? 1 : -1;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length], d = sub(b, a), len = Math.hypot(d[0], d[1]);
      if (len < minEdge) continue;
      // CCW ring (positive shoelace): outward normal of direction (dx, dy) is (dy, -dx).
      const n = [sign * d[1] / len, -sign * d[0] / len];
      const dot = (n[0] * front[0] + n[1] * front[1]) / fl;
      if (opts.flanks && Math.abs(dot) <= FLANK_MAX_DOT) continue; // flanks come from the straightened ring below
      if (dot > -0.8) continue;
      out.push({a, b, n});
    }
    if (!opts.flanks) continue;
    // A side wall is often surveyed as several collinear pieces (Mensink, Bilderdijkstraat 169-171: its Kinkerstraat
    // front is 1.15 + 2.54 + 2.12 m, each under FLANK_MIN_EDGE_M); a flank is judged and gridded on the whole straight run.
    const flat = straightRing(ring);
    for (let i = 0; i < flat.length; i++) {
      const a = flat[i], b = flat[(i + 1) % flat.length], d = sub(b, a), len = Math.hypot(d[0], d[1]);
      if (len < Math.max(minEdge, FLANK_MIN_EDGE_M)) continue;
      const n = [sign * d[1] / len, -sign * d[0] / len];
      if (Math.abs((n[0] * front[0] + n[1] * front[1]) / fl) <= FLANK_MAX_DOT) out.push({a, b, n, flank: true});
    }
  }
  return out;
}

/** Tolerances for straightening a ring: a vertex goes when the turn there is under 6 degrees and it sits within 0.15 m of
 *  the line through its neighbours (survey jitter, not a corner). */
export const STRAIGHT_MAX_TURN_DEG = 6, STRAIGHT_MAX_OFFSET_M = 0.15;
/** The ring with its near-collinear vertices removed (repeatedly, so a run of pieces becomes one edge). */
export function straightRing(ring: readonly number[][]): number[][] {
  let pts = ring.slice(0, ring.length > 1 && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1] ? -1 : undefined).map(p => [p[0], p[1]]);
  for (let changed = true; changed && pts.length > 3;) {
    changed = false;
    for (let i = 0; i < pts.length && pts.length > 3; i++) {
      const p = pts[(i + pts.length - 1) % pts.length], c = pts[i], q = pts[(i + 1) % pts.length];
      const d1 = sub(c, p), d2 = sub(q, c), l1 = Math.hypot(d1[0], d1[1]), l2 = Math.hypot(d2[0], d2[1]);
      if (l1 < 1e-6 || l2 < 1e-6) { pts.splice(i, 1); changed = true; i--; continue; }
      const turn = Math.acos(Math.max(-1, Math.min(1, (d1[0] * d2[0] + d1[1] * d2[1]) / (l1 * l2)))) * 180 / Math.PI;
      if (turn < STRAIGHT_MAX_TURN_DEG && segDistance(c, p, q) <= STRAIGHT_MAX_OFFSET_M) { pts.splice(i, 1); changed = true; i--; }
    }
  }
  return pts;
}

/**
 * Height of the masonry wall standing at a rear edge point (m): the highest crossing, at the point, of a shell/roof-closure
 * wall triangle facing `n` (recipe-local x,z) whose plane lies within 6 cm of the point and whose span along the edge covers it. A low rear wing
 * has a lower wall than the main body, and a window above it would hover in the air.
 */
export function wallTopAt(group: T.Group, c: [number, number], n: [number, number]): number {
  return wallAt(group, c, n).top;
}

/**
 * The wall standing at a rear edge point: its top (as `wallTopAt`) and the measured offset of its plane along `n` from
 * the footprint point (m; the 3DBAG/recipe shell can stand a few cm off the BAG edge). The plane is the one of the
 * highest wall triangle there; `NaN` when no wall stands within 6 cm.
 */
export function wallAt(group: T.Group, c: [number, number], n: [number, number]): {top: number; off: number} {
  group.updateMatrixWorld(true);
  const t: [number, number] = [n[1], -n[0]], a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3();
  let top = 0, plane = NaN;
  group.traverse(o => {
    if (!(o instanceof T.Mesh) || o.userData.surface !== 'wall' || !/^shell\//.test(o.name)) return;
    const g = o.geometry as T.BufferGeometry, pos = g.getAttribute('position'), idx = g.index, count = idx ? idx.count : pos.count;
    for (let k = 0; k < count; k += 3) {
      const v = [0, 1, 2].map(j => new T.Vector3().fromBufferAttribute(pos, idx ? idx.getX(k + j) : k + j).applyMatrix4(o.matrixWorld));
      a.subVectors(v[1], v[0]); b.subVectors(v[2], v[0]); d.crossVectors(a, b).normalize();
      if (d.x * n[0] + d.z * n[1] < 0.9) continue;
      const off = v.map(q => (q.x - c[0]) * n[0] + (q.z - c[1]) * n[1]);
      if (off.some(q => Math.abs(q) > 0.06)) continue;
      const along = v.map(q => (q.x - c[0]) * t[0] + (q.z - c[1]) * t[1]);
      if (Math.min(...along) > 0.05 || Math.max(...along) < -0.05) continue;
      // The wall's height AT this point (a gable or a roof-cut wall top slopes): the triangle's highest crossing of the
      // vertical line through the point, not its highest corner, or a frame reaches over the sloped top onto the roof.
      const sAt = Math.max(Math.min(...along), Math.min(Math.max(...along), 0));
      let high = -Infinity;
      for (let j = 0; j < 3; j++) {
        const s0 = along[j], s1 = along[(j + 1) % 3], y0 = v[j].y, y1 = v[(j + 1) % 3].y;
        if (Math.abs(s1 - s0) < 1e-9) { if (Math.abs(s0 - sAt) < 1e-6) high = Math.max(high, y0, y1); continue; }
        const u = (sAt - s0) / (s1 - s0);
        if (u >= -1e-9 && u <= 1 + 1e-9) high = Math.max(high, y0 + (y1 - y0) * u);
      }
      if (high > top) { top = high; plane = (off[0] + off[1] + off[2]) / 3; }
    }
  });
  return {top, off: plane};
}

/**
 * Add the inferred rear windows of one pand to its compiled group (recipe-local coordinates: x east, z south of the
 * anchor, y up). `neighbours` are the other pands' facts of the same face.
 */
export function addInferredRear(group: T.Group, facts: BuildingFacts, anchorRD: [number, number], storeyHeightsM: number[], eavesM: number, glass: string, trim: string, neighbours: BuildingFacts[], opts: RearOptions = {}): RearReport {
  const o = {...REAR_DEFAULTS, ...opts}, local = (p: number[]): [number, number] => [p[0] - anchorRD[0], anchorRD[1] - p[1]];
  const neighbourRings = neighbours.flatMap(f => f.surveyFootprintPolygonsRD.map(poly => poly[0]));
  const neighbourEdges = neighbourRings.flatMap(r => r.map((p, i) => [p, r[(i + 1) % r.length]] as [number[], number[]]));
  const shared = (c: number[], n: number[]) => neighbourEdges.some(([p, q]) => segDistance(c, p, q) <= o.partyTolM) || neighbourRings.some(r => pointInRing([c[0] + n[0] * 0.15, c[1] + n[1] * 0.15], r as any));
  // Flanks: a building outside the face standing on the wall (a party wall the face does not know) or within a metre of it.
  const outside = opts.flanks?.outside ?? [], outsideEdges = outside.flatMap(r => r.map((p, i) => [p, r[(i + 1) % r.length]] as [readonly number[], readonly number[]]));
  const blocked = (c: number[], n: number[]) => outsideEdges.some(([p, q]) => segDistance(c, p as number[], q as number[]) <= o.partyTolM) || outside.some(r => [0.15, 1].some(k => pointInRing([c[0] + n[0] * k, c[1] + n[1] * k], r as any)));
  // Floors: skip a sub-1.5 m basement storey and anything too low to hold a window.
  const floors: {y0: number; y1: number}[] = [];
  let y = 0;
  for (const h of storeyHeightsM) { if (h >= 2.3 && y + h <= eavesM + 0.3) floors.push({y0: y, y1: Math.min(y + h, eavesM)}); y += h; }
  const trimPos: number[] = [], glassPos: number[] = [], edges: RearEdgeReport[] = [];
  // Corners bl, br, tr, tl in this order face +n (up x n = (n_z, 0, -n_x) in (x, z)).
  const quad = (pos: number[], bl: number[], br: number[], tr: number[], tl: number[]) => pos.push(...bl, ...br, ...tr, ...bl, ...tr, ...tl);
  const at = (c: [number, number], t: [number, number], n: [number, number], s: number, y: number, off: number) => [c[0] + t[0] * s + n[0] * off, y, c[1] + t[1] * s + n[1] * off];
  /** Glass pane `paneM` proud, framed by a ring sloping from the wall (outer edge, frame width out) to the pane's edge. */
  const windowAt = (c: [number, number], t: [number, number], n: [number, number], sill: number, head: number) => {
    const w = o.windowWidthM / 2, W = w + o.frameM, f = o.frameM, p = o.paneM;
    const iBL = at(c, t, n, -w, sill, p), iBR = at(c, t, n, w, sill, p), iTR = at(c, t, n, w, head, p), iTL = at(c, t, n, -w, head, p);
    const oBL = at(c, t, n, -W, sill - f, 0), oBR = at(c, t, n, W, sill - f, 0), oTR = at(c, t, n, W, head + f, 0), oTL = at(c, t, n, -W, head + f, 0);
    quad(glassPos, iBL, iBR, iTR, iTL);
    quad(trimPos, oBL, oBR, iBR, iBL); quad(trimPos, oBR, oTR, iTR, iBR); quad(trimPos, oTR, oTL, iTL, iTR); quad(trimPos, oTL, oBL, iBL, iTL);
  };
  const planned: {c: [number, number]; t: [number, number]; n: [number, number]; sill: number; head: number; floor: number}[] = [];
  for (const e of rearEdges(facts, opts)) {
    const la = local(e.a), lb = local(e.b), len = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]);
    const nLocal: [number, number] = [e.n[0], -e.n[1]], t: [number, number] = [nLocal[1], -nLocal[0]];
    const usable = len - 2 * o.marginM, count = Math.max(0, Math.round(usable / o.pitchM) + (usable >= 0 ? 1 : 0));
    if (usable < 0 || !count) { edges.push({lengthM: +len.toFixed(2), windowsPerStorey: 0, skippedShared: 0, ...(e.flank ? {flank: true as const} : {})}); continue; }
    const step = count > 1 ? usable / (count - 1) : 0, along = count > 1 ? (i: number) => o.marginM + i * step : () => len / 2;
    let skipped = 0, placed = 0, offWall = 0;
    for (let i = 0; i < count; i++) {
      const s = along(i), rd = [e.a[0] + (e.b[0] - e.a[0]) * s / len, e.a[1] + (e.b[1] - e.a[1]) * s / len];
      // The whole window width must stay clear of shared spans.
      const ends = [-o.windowWidthM / 2 - 0.2, 0, o.windowWidthM / 2 + 0.2].map(k => [rd[0] + (e.b[0] - e.a[0]) / len * k, rd[1] + (e.b[1] - e.a[1]) / len * k]);
      if (ends.some(p => shared(p, e.n) || (e.flank && blocked(p, e.n)))) { skipped++; continue; }
      const c: [number, number] = [la[0] + (lb[0] - la[0]) * s / len, la[1] + (lb[1] - la[1]) * s / len];
      // Measured on the wall that stands there: the window sits on its plane, not on the BAG line, so the frame neither
      // floats off nor sinks into a shell a few cm away; a wall stepped across the window width (> 1 cm) gets none.
      const walls = [-o.windowWidthM / 2 - o.frameM, 0, o.windowWidthM / 2 + o.frameM].map(k => wallAt(group, [c[0] + t[0] * k, c[1] + t[1] * k], nLocal));
      const offs = walls.map(w => w.off), wallTop = Math.min(...walls.map(w => w.top));
      if (offs.some(Number.isNaN) || Math.max(...offs) - Math.min(...offs) > 0.01) { offWall++; continue; }
      const off = (offs[0] + offs[1] + offs[2]) / 3;
      c[0] += nLocal[0] * off; c[1] += nLocal[1] * off;
      for (const [floor, f] of floors.entries()) {
        // A flank's ground storey is the corner shop's (cornerShop.ts) or a plain plinth: uppers only.
        if (e.flank && floor === 0) continue;
        const sill = f.y0 + 0.9, head = Math.min(f.y1 - 0.45, sill + 1.8, wallTop - 0.3);
        if (head - sill < 1.0) continue;
        planned.push({c, t, n: nLocal, sill, head, floor});
      }
      placed++;
    }
    edges.push({lengthM: +len.toFixed(2), windowsPerStorey: placed, skippedShared: skipped, ...(offWall ? {skippedOffWall: offWall} : {}), ...(e.flank ? {flank: true as const} : {})});
  }
  let kept = planned, dropped = 0;
  for (let floor = 0; opts.maxTriangles !== undefined && kept.length * REAR_WINDOW_TRIANGLES > opts.maxTriangles && floor < floors.length; floor++) kept = kept.filter(w => w.floor > floor);
  dropped = planned.length - kept.length;
  for (const w of kept) windowAt(w.c, w.t, w.n, w.sill, w.head);
  const windows = kept.length;
  const add = (pos: number[], colour: string, surface: 'trim' | 'glass') => {
    if (!pos.length) return;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    const m = new T.Mesh(g, new T.MeshStandardMaterial({color: colour, roughness: 1}));
    m.name = `rear/inferred-${surface}`; m.userData = {component: 'rear', surface, inferred: true, pandId: facts.pandId};
    group.add(m);
  };
  add(trimPos, trim, 'trim'); add(glassPos, glass, 'glass');
  return {pandId: facts.pandId, source: 'inferred', edges, windows, triangles: (trimPos.length + glassPos.length) / 9, storeys: floors.map(f => +(f.y1 - f.y0).toFixed(2)), maxProudM: windows ? o.paneM : 0, ...(dropped ? {droppedForBudget: dropped} : {})};
}
