import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {letters, put, slab, type Frame} from './nearbar-kit';
import {addPolys, band, face, flushFaces, opening, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {longBand, type P2, type Win} from './hand-block-kit';
import {build, type Row, type Style} from './harmoniehof-flats-builder';
import {type Run, type Shell} from './harmoniehof-builder';
import {grounded, partyWall} from './epen-bertelman-builder';
import {planCorbel, planPrism} from './canted-bay-kit';
import polygonClipping, {type Polygon} from 'polygon-clipping';
import noordSource from './dunnebier-zwijgerlaan-noord-footprints.json';
import zuidSource from './dunnebier-zwijgerlaan-zuid-footprints.json';
import kadeSource from './dunnebier-geuzenkade-footprints.json';
import straatSource from './dunnebier-geuzenstraat-footprints.json';

/**
 * J. Dunnebier's Geuzenhof (1933-35, for the builder-developer H. van Saane; ordekaart object 15016, gemeentelijk monument
 * 200722): the long northern block between the Willem de Zwijgerlaan and the Geuzenkade / Geuzenstraat, north of the Adriaan van
 * Bergenstraat (Amsterdam-West, De Baarsjes), round Mien Ruys' first court garden. 46 BAG panden of the ordekaart object plus
 * Geuzenkade 82-83 (pand 0363100012077850, re-registered in 2023 and missing from the ordekaart list; it closes the north end
 * with the second gate and oriel the register describes). Split per front on the whole complex's frame (block-complex-prepare
 * --complex --surface-pand --party=shell --foot-to-ground, 47 panden):
 *  - dunnebier-zwijgerlaan-noord: Willem de Zwijgerlaan 108-150 and the north end, Geuzenkade 82-85 (13 panden);
 *  - dunnebier-zwijgerlaan-zuid: the GEUZENHOF chimney bay and Willem de Zwijgerlaan 70-106 with the Adriaan van Bergenstraat
 *    corner (11);
 *  - dunnebier-geuzenkade: Geuzenkade 54-81 with the swing-out at the Geuzenstraat (14);
 *  - dunnebier-geuzenstraat: Geuzenstraat 61-87 and Adriaan van Bergenstraat 2-6 (9).
 * Read off rectified Gemeente Amsterdam panoramas (CC BY 4.0, 2025-09-26, 50 px/m; listed in the briefs and inventories) and the
 * register text (200722): five storeys of yellow-brown brick in stretcher bond over a heavy blue-grey brick plinth, a broad white
 * timber eaves on a flat roof. The long fronts in traveeen of one portiek and eight flats, parted by chimneys set corner-on,
 * half out of the wall, from the top of the first storey on an artificial-stone console up through the eaves (which step back
 * round them); in each travee the portiek with its stone stair, and right of it a small canted oriel under one flat stone canopy;
 * broad three-part windows with narrow side lights beside, narrow two-light windows over the portiek and the oriel; six small
 * windows with stone sills in the top storey; small concrete six-pane storage windows just over the plinth. The ends (Adriaan
 * van Bergenstraat, Geuzenkade) are symmetric: two gated passages to the court, each under a canted oriel through three storeys,
 * a door either side. Halfway along the west front the GEUZENHOF bay: a double door under a stone lintel with bronze letters, a
 * broad flat chimney (the central heating's) rising far over the roof between two corner-on chimneys.
 */
const WIN = (o: Partial<OpenOpts>): OpenOpts => ({depth: 0.16, edge: 0.07, bar: 0.07, frame: 'frame', ...o});
/** Heights over the pavement (m): t1 crop of pand 24221 (WdZ 132-134, recording 2025_09_26_08_31_34_00557, 50 px/m). */
const H = {
  plinth: 1.05, store: [1.12, 1.46] as Row,
  wide: [[2.5, 4.5], [5.7, 7.56], [8.66, 10.56]] as Row[], narrow: [[5.9, 7.56], [8.94, 10.56]] as Row[], top: [11.84, 13.4] as Row,
  erker: [2.6, 3.9] as Row, erkerTop: 4.06, canopy: 0.18,
  /** the ends (south-w crop, recording _00602): rows of the narrow windows */ end: [[2.8, 4.7], [5.8, 7.64], [8.8, 10.7]] as Row[],
};
/** The three-part window: narrow side lights 0.45 m, a transom at 0.7 of the height (t1). */
const wide = (y: Row): OpenOpts => WIN({cols: 3, colsAt: [0.45, 2.2 - 0.45], bars: [0.7 * (y[1] - y[0])], sill: 'stone'});
const narrow = (y: Row): OpenOpts => WIN({cols: 2, bars: [0.7 * (y[1] - y[0])], sill: 'stone'});
/** The top storey's windows: a sash under a top light (three panes, drawn as one), stone sills (t1). */
const topWin = (y: Row): OpenOpts => WIN({cols: 1, bars: [0.55 * (y[1] - y[0])], sill: 'stone'});
const store: OpenOpts = {depth: 0.12, edge: 0.05, bar: 0.05, frame: 'concrete', cols: 3, rows: 2};

/** Offsets (m) of a travee from its chimney axis along the viewer's right (t1, stack crop, east1 crop). */
const M = {
  wideL: 1.76, wideR: 9.94, wideW: 2.2, portiek: [3.9, 5.7] as Row, erker: [5.8, 8.0] as Row, erkerFront: 0.46, erkerOut: 0.45,
  overPortiek: 4.85, overErker: 6.9, narrowW: 1.24, tops: [1.2, 2.88, 4.76, 6.66, 8.54, 10.18], topW: 1.06, pitch: 11.55,
  stores: [0.7, 1.72, 2.74, 8.98, 10.0, 11.0], canopy: [3.7, 8.45] as Row,
};
/** The corner travee next to an end (sw-corner, ne-corner crops): the oriel's place and the right-hand wide window are narrow
 * two-light windows on every storey. */
const CM = {narrows: [6.75, 8.6, 10.3], canopy: [3.7, 6.0] as Row};

type Op = {p: P2; n: P2; w: number; y: Row; o: OpenOpts};
type Mod = {c: P2; u: P2; n: P2; corner: boolean; mirror: boolean};
type Pass = {p: P2; u: P2; n: P2};
type Chamfer = {a: P2; b: P2; n: P2; shop: boolean};
type Plan = {mods: Mod[]; passes: Pass[]; chamfers: Chamfer[]; chimneys: {p: P2; u: P2; n: P2}[]; notches: P2[][]; stack: P2[] | null; ops: Op[]};

const sub2 = (a: P2, b: P2): P2 => [a[0] - b[0], a[1] - b[1]];
const add2 = (a: P2, b: P2, k = 1): P2 => [a[0] + b[0] * k, a[1] + b[1] * k];
const dot = (a: P2, b: P2) => a[0] * b[0] + a[1] * b[1];
const len2 = (a: P2) => Math.hypot(a[0], a[1]);
const unit = (a: P2): P2 => { const l = len2(a) || 1; return [a[0] / l, a[1] / l]; };
/** The viewer's right along a front whose outward normal is n (plan x east, z south). */
const rightOf = (n: P2): P2 => [n[1], -n[0]];
function inRing(ring: number[][], x: number, z: number): boolean {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if ((ring[i][1] > z) !== (ring[j][1] > z) && x < (ring[j][0] - ring[i][0]) * (z - ring[i][1]) / (ring[j][1] - ring[i][1]) + ring[i][0]) c = !c;
  return c;
}
/** True when a wall at m facing n looks at another wing of the complex within 50 m (the court, 30-40 m across; the streets are wider and their
 * far sides are not in the complex). */
function facesWing(rings: number[][][], m: P2, n: P2): boolean {
  for (let d = 1; d <= 50; d += 0.5) if (rings.some(r => inRing(r, m[0] + n[0] * d, m[1] + n[1] * d))) return true;
  return false;
}
/** A ring's edges with collinear neighbours merged (BAG splits some fronts, e.g. 71855 at 5.75 + 5.76 m). */
function edges(ring: number[][]): {a: P2; b: P2; len: number; n: P2}[] {
  const pts = ring.map(p => [p[0], p[1]] as P2), out: {a: P2; b: P2}[] = [];
  for (let i = 0; i < pts.length; i++) out.push({a: pts[i], b: pts[(i + 1) % pts.length]});
  const straight = (e: {a: P2; b: P2}, f: {a: P2; b: P2}) => len2(sub2(e.b, e.a)) > 0.3 && len2(sub2(f.b, f.a)) > 0.3 && dot(unit(sub2(e.b, e.a)), unit(sub2(f.b, f.a))) > 0.9985;
  for (let i = 0; i < out.length && out.length > 3;) {
    const j = (i + 1) % out.length;
    if (j !== i && straight(out[i], out[j])) {
      const m = {a: out[i].a, b: out[j].b};
      if (j > i) out.splice(i, 2, m); else { out.splice(i, 1, m); out.shift(); i = Math.max(0, i - 1); }
    } else i++;
  }
  return out.map(e => {
    const L = len2(sub2(e.b, e.a)), t = unit(sub2(e.b, e.a)), m: P2 = [(e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2];
    let n: P2 = [t[1], -t[0]];
    if (inRing(ring, m[0] + n[0] * 0.2, m[1] + n[1] * 0.2)) n = [-n[0], -n[1]];
    return {a: e.a, b: e.b, len: L, n};
  });
}

/**
 * The complex's design on its frame, from every member's BAG outline (`complexRings`):
 *  - the canted oriels of the west front: BAG draws each as a 0.66 / 1.29 / 0.66 m notch 0.45 m proud; the travee's chimney axis
 *    stands 5.8 m to the viewer's left of the oriel's base;
 *  - the east front's travees (BAG draws no oriels there): every street edge of 9-12 m facing the street, its chimney axis 0.7 m
 *    to the viewer's left of the pand's left end (east1 crop, Geuzenkade 70-71);
 *  - a travee whose pand touches a corner pand (a ring with a 1.3-1.7 m chamfer) is a corner travee, mirrored when the corner
 *    lies to its left;
 *  - the gated passages of the ends: the 2.1 m (south) and 2.9 m (north) pieces of the end fronts;
 *  - the chamfered corners; the AvB ones (south) hold the shops.
 */
function planOf(rings: number[][][]): Plan {
  const street = (e: {a: P2; b: P2; n: P2}) => { const m: P2 = [(e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2]; return !rings.some(r => inRing(r, m[0] + e.n[0] * 0.5, m[1] + e.n[1] * 0.5)) && !facesWing(rings, m, e.n); };
  const mods: Mod[] = [], passes: Pass[] = [], chamfers: Chamfer[] = [], notches: P2[][] = [];
  let stack: P2[] | null = null;
  const ringEdges = rings.map(edges);
  // chamfered corners: a 1.3-1.7 m street edge at ~45 deg to both neighbours
  ringEdges.forEach(es => es.forEach((e, i) => {
    if (e.len < 1.42 || e.len > 1.7 || !street(e)) return;
    const p = es[(i + es.length - 1) % es.length], q = es[(i + 1) % es.length], u = unit(sub2(e.b, e.a));
    if (p.len < 1.0 || q.len < 1.0) return;
    const cp = Math.abs(dot(u, unit(sub2(p.b, p.a)))), cq = Math.abs(dot(u, unit(sub2(q.b, q.a))));
    if (cp < 0.55 || cp > 0.85 || cq < 0.55 || cq > 0.85) return;
    chamfers.push({a: e.a, b: e.b, n: e.n, shop: (e.a[1] + e.b[1]) / 2 > 100});
  }));
  // the block's four corners (the swing-out at the Geuzenstraat is a chamfer too, but no corner travee)
  const cornerRing = new Set(rings.map((r, k) => k).filter(k => chamfers.some(c => Math.abs(c.a[1]) > 100 && rings[k].some(p => Math.hypot(p[0] - c.a[0], p[1] - c.a[1]) < 0.05))));
  rings.forEach((ring, k) => {
    const es = ringEdges[k];
    // west front oriels: the notch in the raw ring
    const pts = ring.map(p => [p[0], p[1]] as P2), N = pts.length;
    let found = false;
    for (let i = 0; i < N; i++) {
      const p0 = pts[i], p1 = pts[(i + 1) % N], p2 = pts[(i + 2) % N], p3 = pts[(i + 3) % N];
      const a = len2(sub2(p1, p0)), b = len2(sub2(p2, p1)), c = len2(sub2(p3, p2)), base = len2(sub2(p3, p0));
      if (a < 0.5 || a > 0.85 || c < 0.5 || c > 0.85 || b < 1.1 || b > 1.5 || base < 1.9 || base > 2.5) continue;
      const ub = unit(sub2(p3, p0)), off = Math.abs((p1[0] - p0[0]) * ub[1] - (p1[1] - p0[1]) * ub[0]);
      if (off < 0.3 || off > 0.6 || Math.abs(dot(unit(sub2(p2, p1)), ub)) < 0.99) continue;
      const mid: P2 = [(p0[0] + p3[0]) / 2, (p0[1] + p3[1]) / 2], top: P2 = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2], n = unit(sub2(top, mid)), u = rightOf(n);
      const left = dot(sub2(p0, p3), u) < 0 ? p0 : p3;
      mods.push({c: add2(left, u, -M.erker[0]), u, n, corner: false, mirror: false});
      notches.push([p0, p1, p2, p3]);
      found = true;
    }
    if (found) return;
    // the GEUZENHOF bay: a 3.2-3.6 m street edge of a ring 10-12 m deep, no chamfer
    const front = es.filter(e => street(e) && Math.abs(e.n[0]) > 0.9);
    if (front.length === 1 && front[0].len > 3.2 && front[0].len < 3.7 && !cornerRing.has(k)) { stack = [front[0].a, front[0].b]; return; }
    // travees without an oriel in BAG: a 9-12 m street edge facing east or west
    const swing = chamfers.filter(c => Math.abs(c.a[1]) < 100);
    for (const e of cornerRing.has(k) ? [] : front) {
      if (e.len < 9 || e.len > 12) continue;
      // the swing-out face at the Geuzenstraat takes the plain grid
      if (swing.some(c => [c.a, c.b].some(q => Math.min(len2(sub2(q, e.a)), len2(sub2(q, e.b))) < 0.1))) continue;
      const u = rightOf(e.n), left = dot(sub2(e.a, e.b), u) < 0 ? e.a : e.b, right = left === e.a ? e.b : e.a;
      const touches = (q: P2) => [...cornerRing].some(j => j !== k && rings[j].some(p => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.3));
      if (touches(right)) mods.push({c: add2(left, u, e.n[0] > 0 ? -0.7 : 0.2), u, n: e.n, corner: true, mirror: false});
      else if (touches(left)) mods.push({c: add2(right, u, e.n[0] > 0 ? -0.7 : 0.2), u, n: e.n, corner: true, mirror: true});
      else mods.push({c: add2(left, u, -0.7), u, n: e.n, corner: false, mirror: false});
    }
    // the ends' passages (raw ring edges: the passage piece is collinear with the front)
    for (const e of pts.map((a, i) => ({a, b: pts[(i + 1) % N]})).map(e => ({...e, len: len2(sub2(e.b, e.a)), n: es.find(f => Math.abs(dot(unit(sub2(f.b, f.a)), unit(sub2(e.b, e.a)))) > 0.998 && Math.abs(dot(sub2(e.a, f.a), f.n)) < 0.05)?.n ?? [0, 0] as P2}))) {
      if (!street(e) || Math.abs(e.n[1]) < 0.9) continue;
      if ((e.n[1] > 0 && Math.abs(e.len - 2.1) < 0.08) || (e.n[1] < 0 && Math.abs(e.len - 2.9) < 0.08)) passes.push({p: [(e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2], u: rightOf(e.n), n: e.n});
    }
  });
  // a corner travee shares its chimney with the travee it adjoins: snap its axis onto that travee's chimney
  for (const m of mods.filter(x => x.corner)) {
    const ref = mods.filter(o => !o.corner && dot(o.n, m.n) > 0.97).map(o => (m.mirror ? o.c : add2(o.c, o.u, M.pitch))).sort((p, q) => len2(sub2(p, m.c)) - len2(sub2(q, m.c)))[0];
    if (ref && len2(sub2(ref, m.c)) < 2.5) m.c = ref;
  }
  // chimneys: both axes of every travee, one where two travees meet; none at a corner travee's open end
  const chimneys: Plan['chimneys'] = [];
  const addChimney = (p: P2, m: Mod) => { if (!chimneys.some(c => len2(sub2(c.p, p)) < 1.2)) chimneys.push({p, u: m.u, n: m.n}); };
  for (const m of mods) {
    if (!m.corner || !m.mirror) addChimney(m.c, m);
    if (!m.corner) addChimney(add2(m.c, m.u, M.pitch), m);
    if (m.corner && m.mirror) addChimney(m.c, m);
  }
  return {mods, passes, chamfers, chimneys, notches, stack, ops: []};
}

/** The openings of the plan as world points on the fronts (each run takes those on its line). */
function opsOf(pl: Plan): Op[] {
  const ops: Op[] = [];
  const at = (m: {c?: P2; p?: P2; u: P2; n: P2}, s: number, w: number, y: Row, o: OpenOpts) => ops.push({p: add2((m.c ?? m.p)!, m.u, s), n: m.n, w, y, o});
  for (const m of pl.mods) {
    const k = m.mirror ? -1 : 1, s = (v: number) => k * v;
    at(m, s(M.wideL), M.wideW, H.wide[0], wide(H.wide[0]));
    for (const y of H.wide.slice(1)) at(m, s(M.wideL), M.wideW, y, wide(y));
    for (const y of H.narrow) at(m, s(M.overPortiek), M.narrowW, y, narrow(y));
    for (const t of M.tops) at(m, s(t), M.topW, H.top, topWin(H.top));
    for (const t of M.stores.slice(0, 3)) at(m, s(t), 0.62, H.store, store);
    // the portiek: an open recess 1.6 m deep, its sides in the plinth's blue-grey brick
    at(m, s((M.portiek[0] + M.portiek[1]) / 2), M.portiek[1] - M.portiek[0], [0.05, H.erkerTop - 0.06], {depth: 1.6, edge: 0, back: 'ochre', reveal: 'greyBrick', cols: 1});
    if (!m.corner) {
      for (const y of H.narrow) at(m, s(M.overErker), M.narrowW, y, narrow(y));
      for (const y of H.wide) at(m, s(M.wideR), M.wideW, y, wide(y));
      for (const t of M.stores.slice(3)) at(m, s(t), 0.62, H.store, store);
    } else {
      for (const t of CM.narrows) for (const y of [[2.6, 4.5] as Row, ...H.narrow]) at(m, s(t), M.narrowW, y, narrow(y));
      for (const t of CM.narrows) at(m, s(t), 0.62, H.store, store);
    }
  }
  for (const p of pl.passes) {
    // the gate: a 2 m passage under the stone lintel, closed by a wrought-iron gate (bars)
    at(p, 0, 1.96, [0.05, 2.1], {depth: 0.6, edge: 0.05, frame: 'bronze', back: 'dark', cols: 12, bar: 0.025, bars: [1.0]});
    for (const sg of [-1, 1]) {
      at(p, sg * 2.6, 0.95, [0.05, 2.02], {depth: 0.2, edge: 0.07, frame: 'frame', back: 'red', cols: 1});
      for (const y of [[2.85, 3.6], [5.85, 6.6], [8.75, 9.55]] as Row[]) at(p, sg * 2.1, 0.72, y, WIN({cols: 1, sill: 'stone'}));
      for (const t of [4.26, 6.06, 7.9]) {
        for (const y of H.end) at(p, sg * t, M.narrowW, y, narrow(y));
        at(p, sg * t, M.narrowW, H.top, topWin(H.top));
        at(p, sg * t, 0.9, [1.4, 1.74], {...store, cols: 4});
      }
      at(p, sg * 2.2, 1.3, H.top, topWin(H.top));
    }
    at(p, 0, 1.3, H.top, topWin(H.top));
  }
  // the corners: a narrow window column on the chamfer and one 0.95 m from it on each face; at the AvB the shop window box in
  // place of the first storey, three small square lights over it, and the shop door in the chamfer
  for (const c of pl.chamfers) {
    const mid: P2 = [(c.a[0] + c.b[0]) / 2, (c.a[1] + c.b[1]) / 2], cu = rightOf(c.n);
    const ch = {p: mid, u: cu, n: c.n};
    for (const y of [...(c.shop ? [] : [H.end[0]]), ...H.end.slice(1), H.top]) at(ch, 0, 0.75, y, WIN({cols: 1, sill: 'stone', bars: y === H.top ? [0.55 * (y[1] - y[0])] : []}));
    if (c.shop) at(ch, 0, 0.95, [0.1, 2.7], {depth: 0.22, edge: 0.08, frame: 'dark', back: 'glass', cols: 1, bars: [2.1]});
  }
  // the GEUZENHOF bay's blue double door, set in under its stone lintel (stack crop)
  if (pl.stack) {
    const [a, c] = pl.stack, t0 = unit(sub2(c, a)), n: P2 = t0[1] > 0 ? [-t0[1], t0[0]] : [t0[1], -t0[0]];
    at({p: [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], u: rightOf(n), n}, 0, 1.4, [0.05, 1.96], {depth: 0.14, edge: 0.06, frame: 'blue', back: 'blue', cols: 2});
  }
  return ops;
}

/** The corner columns on the faces next to each chamfer (they need the adjacent faces' normals: taken from the runs). */
function cornerOps(pl: Plan, e: Run, u: P2): Win[] {
  const out: Win[] = [];
  for (const c of pl.chamfers) {
    for (const q of [c.a, c.b]) {
      const s = dot(sub2(q, e.a), u), d = Math.abs(dot(sub2(q, e.a), e.n));
      if (d > 0.4 || s < -0.3 || s > e.len + 0.3) continue;
      const inward = s < e.len / 2 ? 1 : -1, t = s + inward * 1.0;
      const rows = c.shop ? [...H.end.slice(1), H.top] : [...H.end, H.top];
      for (const y of rows) out.push({s: t, w: 1.0, y, o: y === H.top ? topWin(y) : WIN({cols: 2, bars: [0.7 * (y[1] - y[0])], sill: 'stone'})});
      if (c.shop) for (const k of [-1, 0, 1]) out.push({s: t + inward * 0.9 + k * 0.75 * inward, w: 0.5, y: [3.2, 3.7], o: WIN({cols: 1})});
    }
  }
  return out;
}

const bearing = (n: P2) => (Math.atan2(n[0], -n[1]) * 180 / Math.PI + 360) % 360;
const runU = (e: Run): P2 => [(e.b[0] - e.a[0]) / e.len, (e.b[1] - e.a[1]) / e.len];
/** The plan's openings on run e (on its line, facing its way). */
function runWins(pl: Plan, e: Run, court: boolean): Win[] {
  const u = runU(e);
  if (court) return courtWins(e);
  const out: Win[] = [];
  for (const o of pl.ops) {
    if (dot(o.n, e.n) < 0.985) continue;
    const s = dot(sub2(o.p, e.a), u), d = Math.abs(dot(sub2(o.p, e.a), e.n));
    if (d > 0.4 || s < -0.5 || s > e.len + 0.5) continue;
    out.push({s, w: o.w, y: o.y, o: o.o});
  }
  out.push(...cornerOps(pl, e, u));
  // fronts no travee, passage or corner claims (the swing-out at the Geuzenstraat, short returns): narrow windows on a 1.9 m pitch
  const claimed = (s: number) => out.some(w => Math.abs(w.s - s) < w.w / 2 + 0.6 && w.y[0] > 2);
  if (e.len > 1.6 && (runTopOf(e) ?? 0) > 13) {
    const n = Math.max(1, Math.floor((e.len - 1.8) / 1.9));   // 0.9 m clear of each end: a return meets an inner corner
    for (let k = 0; k < n; k++) {
      const s = (e.len - n * 1.9) / 2 + (k + 0.5) * 1.9;
      if (claimed(s)) continue;
      // the GEUZENHOF stack's face is blind brick over its door (stack crop)
      const q = add2(e.a, u, s);
      if (pl.stack && Math.abs(dot(sub2(q, pl.stack[0]), e.n)) < 0.4 && dot(sub2(q, pl.stack[0]), sub2(pl.stack[1], pl.stack[0])) > -0.3 && dot(sub2(q, pl.stack[1]), sub2(pl.stack[0], pl.stack[1])) > -0.3) continue;
      for (const y of [...H.end, H.top]) out.push({s, w: Math.min(M.narrowW, e.len - 0.6), y, o: y === H.top ? topWin(y) : narrow(y)});
    }
  }
  return out;
}
/** The court side (no panorama reaches it: inferred from the register): windows on a 2.9 m pitch on every storey. */
function courtWins(e: Run): Win[] {
  const out: Win[] = [], n = Math.max(1, Math.round((e.len - 0.8) / 2.9)), p = e.len / n;
  if (e.len < 2.2) return out;
  for (let k = 0; k < n; k++) for (const y of [[1.2, 2.4] as Row, ...H.wide, H.top]) out.push({s: (k + 0.5) * p, w: Math.min(1.4, p - 0.8), y, o: WIN({cols: 2, bars: [0.7 * (y[1] - y[0])]})});
  return out;
}
const runTopOf = (e: Run) => { const ps = e.pieces ?? []; return ps.length ? Math.min(...ps.map(p => p[2])) : null; };

// ----- shell surgery: the west front's BAG oriel notches are taken out (the wall runs straight behind the hand-built oriel) -----
function planeOf(r: number[][]): (x: number, z: number) => number {
  let sx = 0, sz = 0, sy = 0, sxx = 0, szz = 0, sxz = 0, sxy = 0, szy = 0;
  const n = r.length;
  for (const [x, y, z] of r) { sx += x; sz += z; sy += y; sxx += x * x; szz += z * z; sxz += x * z; sxy += x * y; szy += z * y; }
  const A = [[sxx, sxz, sx], [sxz, szz, sz], [sx, sz, n]], v = [sxy, szy, sy];
  const det = (m: number[][]) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const D = det(A);
  if (Math.abs(D) < 1e-9) { const y = sy / n; return () => y; }
  const col = (k: number) => A.map((row, i) => row.map((x, j) => (j === k ? v[i] : x)));
  const a = det(col(0)) / D, b = det(col(1)) / D, c = det(col(2)) / D;
  return (x, z) => a * x + b * z + c;
}
const area2 = (r: number[][]) => { let s = 0; for (let i = 0; i < r.length; i++) { const a = r[i], c = r[(i + 1) % r.length]; s += a[0] * c[1] - c[0] * a[1]; } return s / 2; };
/**
 * Each notch (p0..p3) out of the shell: its three walls go, the roofs lose its plan, and one wall stands on its base p0 -> p3
 * to the height of the walls it replaces, wound as the notch's first wall was.
 */
export function flattenNotches(src: Shell, notches: P2[][]): Shell {
  if (!notches.length) return src;
  const onNotch = (q: number[], nt: P2[]) => [0, 1, 2].some(k => {
    const a = nt[k], b = nt[k + 1], L = len2(sub2(b, a)), t = ((q[0] - a[0]) * (b[0] - a[0]) + (q[2] - a[1]) * (b[1] - a[1])) / (L * L);
    return t > -0.02 && t < 1.02 && Math.abs((q[0] - a[0]) * (b[1] - a[1]) - (q[2] - a[1]) * (b[0] - a[0])) / L < 0.05;
  });
  const surfaces: Shell['surfaces'] = [], pandOf: number[] = [];
  const cut: Polygon[] = notches.map(nt => [[...nt, nt[0]]]);
  const firstWall = new Map<number, {ring: number[][]; pand: number}>();
  src.surfaces.forEach((sf, i) => {
    const pand = src.surfacePand?.[i] ?? 0;
    if (sf.type === 'WallSurface') {
      const r = sf.rings[0], k = notches.findIndex(nt => r.every(q => onNotch(q, nt)));
      if (k >= 0) {
        const nt = notches[k], onFirst = r.every(q => Math.min(len2(sub2([q[0], q[2]], nt[0])), len2(sub2([q[0], q[2]], nt[1]))) < 0.05);
        if (onFirst || !firstWall.has(k)) firstWall.set(k, {ring: r, pand});
        return;
      }
    }
    if (sf.type === 'RoofSurface') {
      const r = sf.rings[0], plane = planeOf(r), poly: Polygon = sf.rings.map(rr => rr.map(p => [p[0], p[2]] as [number, number]));
      const left = polygonClipping.difference(poly, ...cut);
      const same = left.length === 1 && left[0].length === sf.rings.length && Math.abs(Math.abs(area2(left[0][0])) - Math.abs(area2(poly[0]))) < 1e-4;
      if (same) { surfaces.push(sf); pandOf.push(pand); return; }
      const sign = Math.sign(area2(poly[0]));
      for (const lp of left) {
        const rings = lp.map((rr, j) => {
          const open = rr.slice(0, -1), want = j === 0 ? sign : -sign, ordered = Math.sign(area2(open)) === want ? open : [...open].reverse();
          return ordered.map(([x, z]) => [x, plane(x, z), z]);
        });
        surfaces.push({...sf, rings}); pandOf.push(pand);
      }
      return;
    }
    surfaces.push(sf); pandOf.push(pand);
  });
  notches.forEach((nt, k) => {
    const w = firstWall.get(k);
    if (!w) return;
    // the notch's wall from p0 (or p3) to its next corner, its far end moved to the other base end: same winding, same heights
    const near0 = (q: number[]) => len2(sub2([q[0], q[2]], nt[0])) < len2(sub2([q[0], q[2]], nt[3]));
    const top = Math.max(...w.ring.map(q => q[1]));
    const usesP0 = w.ring.some(q => len2(sub2([q[0], q[2]], nt[0])) < 0.05);
    // the base ends exactly at the shell's own vertices (the plan's corners are rounded a centimetre off)
    const snap = (c: P2): P2 => { let best = c, d = 0.05; for (const sf of src.surfaces) for (const q of sf.rings[0]) { const e = Math.hypot(q[0] - c[0], q[2] - c[1]); if (e < d) { d = e; best = [q[0], q[2]]; } } return best; };
    const [keep, far] = usesP0 ? [snap(nt[0]), snap(nt[3])] : [snap(nt[3]), snap(nt[0])];
    const ring = w.ring.map(q => {
      const isKeep = len2(sub2([q[0], q[2]], keep)) < 0.05, y = q[1] > 0.5 ? top : q[1];
      return isKeep ? [keep[0], y, keep[1]] : [far[0], y, far[1]];
    });
    void near0;
    surfaces.push({type: 'WallSurface', rings: [ring]} as Shell['surfaces'][number]); pandOf.push(w.pand);
  });
  // the footprint rings lose the notch's two inner corners, so the runs (and the plinth, the eaves) go straight across
  const inner = notches.flatMap(nt => [nt[1], nt[2]]);
  const flat = (rs?: number[][][]) => rs?.map(r => r.filter(q => !inner.some(c => Math.hypot(q[0] - c[0], q[1] - c[1]) < 0.05)));
  const o = src as Shell & {complexRings?: number[][][]};
  return {...src, surfaces, surfacePand: pandOf, nativeRings: flat(src.nativeRings)!, ...(o.complexRings ? {complexRings: flat(o.complexRings)} : {})} as Shell;
}

/**
 * 3DBAG draws a straight front as one wall per pand with a few centimetres of kink at each joint; the kit's runs average the
 * normal, and a piece standing 3 cm proud of the run reads as a wall in front of its windows (a blind 11 m of the court side).
 * Every vertex within 6 cm of the line through its neighbours (both edges over 1 m) moves onto that line, in the footprint
 * rings and in every surface that has it.
 */
export function straightenKinks(src: Shell): Shell {
  const o = src as Shell & {complexRings?: number[][][]};
  const key = (x: number, z: number) => `${Math.round(x * 100)},${Math.round(z * 100)}`;
  const move = new Map<string, P2>();
  for (let pass = 0; pass < 2; pass++) {
    const at = (q: number[]): P2 => move.get(key(q[0], q[1])) ?? [q[0], q[1]];
    for (const r of o.complexRings ?? src.nativeRings) {
      const N = r.length;
      for (let i = 0; i < N; i++) {
        const p = at(r[(i + N - 1) % N]), q = at(r[i]), nx = at(r[(i + 1) % N]);
        const L1 = len2(sub2(q, p)), L2 = len2(sub2(nx, q)), L = len2(sub2(nx, p));
        if (L1 < 1 || L2 < 1 || L < 0.1) continue;
        const u = unit(sub2(nx, p)), off = (q[0] - p[0]) * u[1] - (q[1] - p[1]) * u[0];
        if (Math.abs(off) < 1e-4 || Math.abs(off) > 0.06 || dot(sub2(q, p), u) <= 0 || dot(sub2(q, p), u) >= L) continue;
        move.set(key(r[i][0], r[i][1]), add2(p, u, dot(sub2(q, p), u)));
      }
    }
  }
  if (!move.size) return src;
  // the shell's vertices sit a few millimetres off the footprint's: match within 2 cm, not by key
  const olds = [...move.entries()].map(([k, to]) => ({at: k.split(',').map(v => Number(v) / 100), to}));
  const find = (x: number, z: number) => olds.find(m => Math.hypot(m.at[0] - x, m.at[1] - z) < 0.02)?.to;
  const mv2 = (q: number[]) => { const m = find(q[0], q[1]); return m ? [m[0], m[1]] : q; };
  const mv3 = (q: number[]) => { const m = find(q[0], q[2]); return m ? [m[0], q[1], m[1]] : q; };
  return {
    ...src, nativeRings: src.nativeRings.map(r => r.map(mv2)),
    ...(o.complexRings ? {complexRings: o.complexRings.map(r => r.map(mv2))} : {}),
    surfaces: src.surfaces.map(sf => ({...sf, rings: sf.rings.map(r => r.map(mv3))})),
  } as Shell;
}

const seams = (src: unknown): number[][][] => {
  const s = src as {complexRings?: number[][][]; nativeRings: number[][][]};
  const own = new Set(s.nativeRings.map(r => JSON.stringify(r)));
  return (s.complexRings ?? []).filter(r => !own.has(JSON.stringify(r)));
};
const part = (src: unknown): Shell => ({...(src as Shell), groundsNAP: undefined});

const style = (tag: string, raw: unknown, pl: Plan): Style => {
  const rings = (raw as {complexRings: number[][][]}).complexRings;
  // a wall whose centre falls on the joint of two panden is no party wall when the complex's outside is within 0.5 m of it
  // (a court front 3DBAG draws as one piece across the joint)
  const party = partyWall(rings);
  const open = (x: number, z: number) => Array.from({length: 8}, (_, k) => k * Math.PI / 4).some(t => !rings.some(r => inRing(r, x + 0.5 * Math.cos(t), z + 0.5 * Math.sin(t))));
  const court = (e: Run) => facesWing(rings, [(e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2], e.n);
  return {
    tag, brick: 'brick', plinth: 'greyBrick', frame: 'frame', groundFrame: 'frame', trim: 'stone', roof: 'slate',
    pitch: 3, winW: 1.2, cols: 2, groundW: 1.2, rows: [[0.1, 0.2], [0.3, 0.4]], towers: [], winDepth: 0.16, winEdge: 0.07,
    facetMin: 0.6, frontClear: 0.1, straddle: true, copingTop: 0.07, groundBand: 0.01, sill: 'stone',
    layout: () => ({cols: [], doors: []}),
    runWins: (e: Run) => runWins(pl, e, court(e)),
    bandsFor: () => [[99, 'brick']],
    decor: (b, F, at) => decorRun(b, F, at.top, court({a: F.f.origin, b: add2(F.f.origin, F.f.tangent, F.len), n: F.f.n, len: F.len} as Run), pl),
    roofFor: () => 'slate', seam: seams(raw), isCourt: () => false, plainAt: (x, z) => party(x, z) && !open(x, z),
  };
};

/** Along a run: the plinth (blue-grey brick, 1.05 m, 6 cm proud) broken at the portieken, passages, doors and shop; the white
 * eaves broken round the chimneys; on the court side a concrete gallery slab over the storage storey. */
function decorRun(b: BuildingTools, F: FR, top: number, court: boolean, pl: Plan) {
  const u = F.f.tangent, sOf = (p: P2) => dot(sub2(p, F.f.origin), u), onLine = (p: P2, n: P2) => dot(n, F.f.n) > 0.985 && Math.abs(dot(sub2(p, F.f.origin), F.f.n)) < 0.5;
  if (top < 12) return;
  const gaps: Row[] = [];
  for (const o of pl.ops) if (onLine(o.p, o.n) && o.y[0] < 0.5) gaps.push([sOf(o.p) - o.w / 2 - 0.05, sOf(o.p) + o.w / 2 + 0.05]);
  for (const m of pl.mods) if (onLine(m.c, m.n) && !m.corner) { const s = sOf(add2(m.c, m.u, M.erker[0])), s1 = sOf(add2(m.c, m.u, M.erker[1])); gaps.push([Math.min(s, s1), Math.max(s, s1)]); }
  for (const c of pl.chamfers) if (c.shop) for (const q of [c.a, c.b]) if (Math.abs(dot(sub2(q, F.f.origin), F.f.n)) < 0.4) { const s = sOf(q); gaps.push(s < F.len / 2 ? [s - 0.2, s + 4.2] : [s - 4.2, s + 0.2]); }
  const plinthTop = court ? 0.6 : pl.passes.some(p => onLine(p.p, p.n)) ? 1.3 : H.plinth;
  const spans = (t0: number, t1: number, holes: Row[]) => {
    const out: Row[] = []; let a = t0;
    for (const [g0, g1] of holes.filter(g => g[1] > t0 && g[0] < t1).sort((x, y) => x[0] - y[0])) { if (g0 - a > 0.15) out.push([a, g0]); a = Math.max(a, g1); }
    if (t1 - a > 0.15) out.push([a, t1]);
    return out;
  };
  for (const [a, c] of spans(0.1, F.len - 0.1, gaps)) longBand(b, F, a, c, 0, plinthTop, 0.06, 'greyBrick');
  // 1.2 m out and 1.3 m short of each end, clear of the slab on the next court run at an inside corner
  if (court && F.len > 5) longBand(b, F, 1.3, F.len - 1.3, 2.55, 2.75, 1.2, 'concrete');
  // the eaves: a white boarded soffit rising from the wall 0.85 m under the roof edge to a fascia 0.95 m out
  if (top > 16.5) return;
  const chim: Row[] = pl.chimneys.filter(c => onLine(c.p, c.n)).map(c => [sOf(c.p) - 0.62, sOf(c.p) + 0.62]);
  for (const [a, c] of spans(-0.05, F.len + 0.05, chim)) {
    // its top 4 cm under the roof edge: level with it, 3DBAG's roof skin reads as a z-fight with the fascia's top
    band(b, F, a, c, top - 0.5, top - 0.04, 0.95, 'pink');
    addPolys(b, F.f, [{pts: [[a, top - 0.9, 0], [c, top - 0.9, 0], [c, top - 0.5, 0.95], [a, top - 0.5, 0.95]]}], 'pink');
  }
}

/** One canted oriel's facets as faces with real openings (reveals into the bay): base [s0, s1] on frame F, front `front` wide
 * `out` proud, body from y0 to y1 in `body` over a `foot` band to yf; windows per facet row. */
function cantedFaces(b: BuildingTools, F: Frame, s0: number, s1: number, out: number, front: number, y0: number, y1: number, rows: {y: Row; cols: number}[], foot?: {y: number; c: Col}) {
  const cx = (s0 + s1) / 2, f0 = cx - front / 2, f1 = cx + front / 2;
  const P = (t: number, o: number): P2 => add2(add2(F.origin, F.tangent, t), F.n, o);
  const facets: [P2, P2][] = [[P(s0, 0), P(f0, out)], [P(f0, out), P(f1, out)], [P(f1, out), P(s1, 0)]];
  for (const [a, c] of facets) {
    const L = len2(sub2(c, a)), tg = unit(sub2(c, a)), n: P2 = [tg[1], -tg[0]];
    // n must point away from the wall
    const nn: P2 = dot(n, F.n) < 0 ? [-n[0], -n[1]] : n;
    const fr: FR = {f: {origin: a, tangent: tg, n: nn}, len: L};
    // the face frame must run left to right as seen from outside: flip when the tangent runs right to left
    const frm: FR = dot(rightOf(nn), tg) > 0 ? fr : {f: {origin: c, tangent: [-tg[0], -tg[1]], n: nn}, len: L};
    if (foot) face(frm, y0, foot.y, foot.c);
    const body = face(frm, foot ? foot.y : y0, y1, 'brick');
    for (const r of rows) {
      const w = L - 0.16;
      if (w < 0.3) continue;
      opening(b, body, L / 2, r.y[0], w, r.y[1] - r.y[0], WIN({depth: 0.1, edge: 0.06, cols: L > 1 ? r.cols : 1, bars: [0.72 * (r.y[1] - r.y[0])]}));
    }
  }
  return {f0, f1};
}

/** Pieces drawn on the plan's own fronts: chimneys, oriels, portiek stairs and canopies, the passage oriels, lintels and mailboxes,
 * the shop boxes and corner bands, the GEUZENHOF door and letters. */
function decorPlan(b: BuildingTools, pl: Plan, own: number[][][], roofY: number) {
  const mine = (p: P2) => own.some(r => edges(r).some(e => { const L = e.len, t = dot(sub2(p, e.a), unit(sub2(e.b, e.a))); return t > -0.3 && t < L + 0.3 && Math.abs(dot(sub2(p, e.a), e.n)) < 0.5; }));
  const frame = (o: P2, u: P2, n: P2): Frame => ({origin: o, tangent: u, n});
  const deferred: (() => void)[] = [];
  // chimneys set corner-on, half out of the wall, from a stone console at the first storey's head up through the eaves
  for (const c of pl.chimneys) {
    if (!mine(c.p)) continue;
    const F = frame(c.p, c.u, c.n), tri: [number, number][] = [[-0.6, 0], [0, 0.6], [0.6, 0]];
    planCorbel(b, F, tri, 3.0, 3.32, 0.45, 'stone');
    planPrism(b, F, tri, 3.32, roofY + 1.25 - 3.32, 'brick');
    planPrism(b, F, [[-0.66, 0], [0, 0.66], [0.66, 0]], roofY + 1.25, 0.1, 'stone');
  }
  for (const m of pl.mods) {
    if (!mine(add2(m.c, m.u, (m.mirror ? -1 : 1) * 5))) continue;
    const k = m.mirror ? -1 : 1, F = frame(m.c, m.u, m.n), s = (v: number) => k * v;
    // the portiek's natural-stone stair: seven steps up to the landing at 2.0 m (the stained doors are the recess's back)
    const pc = s((M.portiek[0] + M.portiek[1]) / 2), pw = M.portiek[1] - M.portiek[0] - 0.1;   // 5 cm clear of the reveals
    for (let i = 0; i < 7; i++) slab(b, F, pc, 0, pw, 0.29 * (i + 1), 1.6 - 0.2 * i - 0.05, 'stone', -1.6 + 0.01);
    // the flat stone canopy over portiek and oriel
    const cn = m.corner ? CM.canopy : M.canopy;
    slab(b, F, s((cn[0] + cn[1]) / 2), H.erkerTop, cn[1] - cn[0], H.canopy, m.corner ? 0.7 : 0.78, 'stone');
    if (m.corner) continue;
    // the canted oriel right of the portiek: blue-grey foot, brick body, a three-light window and a light on each cheek
    deferred.push(() => {
      const s0 = s(M.erker[0]), s1 = s(M.erker[1]);
      cantedFaces(b, F, Math.min(s0, s1), Math.max(s0, s1), M.erkerOut, 1.28, 0, H.erkerTop, [{y: H.erker, cols: 3}], {y: 0.75, c: 'greyBrick'});
      slab(b, F, s((M.erker[0] + M.erker[1]) / 2), 2.5, 1.3, 0.08, 0.5, 'stone', 0);
    });
  }
  // the ends' gates: the stone lintel, the mailboxes, the canted oriel over the passage through three storeys
  for (const p of pl.passes) {
    if (!mine(p.p)) continue;
    const F = frame(p.p, p.u, p.n);
    slab(b, F, 0, 2.1, 6.5, 0.22, 0.14, 'stone');
    for (const sg of [-1, 1]) slab(b, F, sg * 1.55, 0.75, 0.42, 0.65, 0.22, 'blue');
    deferred.push(() => {
      cantedFaces(b, F, -1.32, 1.32, 0.5, 1.9, 2.32, 11.15, [{y: [2.85, 4.7], cols: 3}, {y: [5.86, 7.8], cols: 3}, {y: [8.9, 11.0], cols: 3}]);
      // its flat cap and its soffit over the lintel
      const cap = [[-1.32, 0], [-0.95, 0.5], [0.95, 0.5], [1.32, 0]] as [number, number][];
      planPrism(b, F, cap, 11.15, 0.12, 'stone', 0.02);
      planPrism(b, F, cap, 2.32, 0.06, 'stone', 0.02);
    });
  }
  // the corners: four stone bands in the blind zone either side of the top-storey corner windows; the AvB shop window boxes
  for (const c of pl.chamfers) {
    if (!mine([(c.a[0] + c.b[0]) / 2, (c.a[1] + c.b[1]) / 2])) continue;
    const cu = unit(sub2(c.b, c.a));
    for (const q of [c.a, c.b]) {
      // the adjacent face: the outline edge leaving q that is not the chamfer; F runs along it with its outward normal
      const other = len2(sub2(q, c.a)) < 1e-6 ? c.b : c.a;
      let fu: P2 | null = null;
      for (const r of own) for (let i = 0; i < r.length; i++) {
        if (Math.hypot(r[i][0] - q[0], r[i][1] - q[1]) > 0.05) continue;
        for (const j of [(i + 1) % r.length, (i + r.length - 1) % r.length]) {
          const t: P2 = [r[j][0], r[j][1]];
          if (len2(sub2(t, other)) > 0.05) fu = unit(sub2(t, q));
        }
      }
      if (!fu) continue;
      let fn: P2 = [fu[1], -fu[0]];
      if (dot(fn, c.n) < 0) fn = [-fn[0], -fn[1]];
      const F = frame(q, rightOf(fn), fn), k = dot(fu, rightOf(fn)) > 0 ? 1 : -1, s = (v: number) => k * v;
      const [b0, b1] = k > 0 ? [0.05, 2.15] : [-2.15, -0.05];
      for (let i = 0; i < 4; i++) longBand(b, {f: F, len: 2.2}, b0, b1, 12.15 + i * 0.36, 12.27 + i * 0.36, 0.05, 'stone');
      if (c.shop) {
        // the shop window box: 0.35 m out, 3.8 m along the face from the corner, dark frames under a stone fascia
        slab(b, F, s(2.1), 0.1, 3.9, 0.45, 0.4, 'stone');
        slab(b, F, s(2.1), 0.58, 3.7, 2.14, 0.32, 'glass');   // between the end posts
        for (const t of [0.2, 1.4, 2.7, 4.0]) slab(b, F, s(t), 0.56, 0.08, 2.18, 0.36, 'dark');
        slab(b, F, s(2.1), 2.75, 4.0, 0.3, 0.45, 'stone');
      }
    }
  }
  // the GEUZENHOF bay: the blue double door under a projecting stone lintel and the bronze letters
  if (pl.stack && mine([(pl.stack[0][0] + pl.stack[1][0]) / 2, (pl.stack[0][1] + pl.stack[1][1]) / 2])) {
    const [a, c] = pl.stack, t0 = unit(sub2(c, a)), n: P2 = t0[1] > 0 ? [-t0[1], t0[0]] : [t0[1], -t0[0]], u = rightOf(n), o = dot(sub2(a, c), u) < 0 ? a : c, L = len2(sub2(c, a));
    const F = frame(o, u, n);
    slab(b, F, L / 2, 2.0, 2.0, 0.14, 0.22, 'stone');
    letters(b, F, 'GEUZENHOF', L / 2, 2.12, 0, 0.05, 0.03, 'bronze', 0.05);
  }
  for (const f of deferred) f();
  flushFaces(b);
}

const make = (tag: string, raw: unknown) => (_w: number, _d: number, b: BuildingTools) => {
  const rings = (raw as {complexRings: number[][][]}).complexRings;
  const pl = planOf(rings);
  pl.ops = opsOf(pl);
  const src = (straightenKinks(flattenNotches(grounded(part(raw)), pl.notches)));
  build(b, src, style(tag, raw, pl));
  const roofs = src.surfaces.filter(s => s.type === 'RoofSurface').map(s => Math.max(...s.rings[0].map(p => p[1]))).sort((x, y) => x - y);
  decorPlan(b, pl, (raw as Shell).nativeRings, roofs[roofs.length >> 1] ?? 15);
};

export const DUNNEBIER_IDS = ['dunnebier-zwijgerlaan-noord', 'dunnebier-zwijgerlaan-zuid', 'dunnebier-geuzenkade', 'dunnebier-geuzenstraat'] as const;
export const buildDunnebierGeuzenhof = (id: string) => (id === 'dunnebier-zwijgerlaan-noord' ? make('n', noordSource) : id === 'dunnebier-zwijgerlaan-zuid' ? make('z', zuidSource)
  : id === 'dunnebier-geuzenkade' ? make('k', kadeSource) : make('s', straatSource));
/** For tests and debugging: the complex's design read from a part's footprints. */
export const dunnebierPlan = (raw: unknown) => { const pl = planOf((raw as {complexRings: number[][][]}).complexRings); pl.ops = opsOf(pl); return pl; };
export {bearing as dunnebierBearing};
void T; void put;
