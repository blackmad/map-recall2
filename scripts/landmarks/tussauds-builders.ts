/**
 * Madame Tussauds / Peek & Cloppenburg, Dam 20 (A.J. Joling, 1914-17). Rebuilt December 2026 from the 2025 street panoramas
 * (recording_2025-06-16_06-42-40_02339 Dam, _01809 Rokin, _02356 the Dam/Kalverstraat corner), rectified onto the BAG outline.
 *
 * Model metres: x west, z north (the Dam side is +z), y up. Walls run Rokin (south to north), Dam (east to west), Kalverstraat
 * (north to south), so `t` on each Front keeps growing round the building. Roof heights are the AHN5 ones the first model measured.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, rect, roof, strokeLetters, type Col, type Hole, type P2} from './masonry-front-kit';

type P3 = [number, number, number];

const SE: P2 = [-22.0, -15.18], NE: P2 = [-21.3, 14.85], NW: P2 = [21.95, 14.85], SW: P2 = [21.95, -1.84];
const EAVE = 21.8, RIDGE = 31.3, RIDGE_Z = 6.73, RIDGE_E = -13.2, RIDGE_W = 13.85, RIDGE_S = -7.6, CUT = 1.5;
/** Where the middle gable starts on the Dam front, that front's length, and the width of the gabled end on the Rokin. */
const G0 = 15.05, DAM = NW[0] - NE[0], ROKIN_STEP = 7.4;
/** Sill and head of the four window storeys; the second one starts lower behind a balcony. */
const STOREYS: P2[] = [[6.0, 8.6], [10.2, 12.15], [13.3, 15.55], [16.75, 19.0]];
const BAY: P2 = [5.98, 19.75], DEEP = 0.28;
const WALL: Col = 'stone', PIER: Col = 'concrete', RELIEF: Col = 'greyBrick', TRIM: Col = 'ochre', SHOP: Col = 'bronze', SASH: Col = 'dark', SIGN: Col = 'green';

/** A rectangle with rounded upper corners, counter-clockwise from its lower left. */
function shopRing(t: number, w: number, y0: number, y1: number, r = 0.42): P2[] {
  const a = t - w / 2, e = t + w / 2, arc = (cx: number, from: number) => [0, 1, 2, 3].map(k => { const g = from + k * Math.PI / 6; return [cx + r * Math.cos(g), y1 - r + r * Math.sin(g)] as P2; });
  return [[a, y0], [e, y0], ...arc(e - r, 0), ...arc(a + r, Math.PI / 2)];
}

/** A moulding swept along a path of wall corners, mitred; `prof` is [out, y] from its lower wall edge round to its upper one. */
function sweep(b: BuildingTools, path: P2[], prof: P2[], c: Col) {
  const n = path.slice(1).map((q, i) => { const p = path[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l] as P2; });
  const at = (i: number, o: number, y: number): P3 => {
    const u = n[Math.max(0, i - 1)], v = n[Math.min(n.length - 1, i)], k = o / (1 + u[0] * v[0] + u[1] * v[1]);
    return [path[i][0] + (u[0] + v[0]) * k, y, path[i][1] + (u[1] + v[1]) * k];
  };
  const f: number[] = [], tri = (...p: P3[]) => p.forEach(v => f.push(...v));
  for (let i = 0; i + 1 < path.length; i++) for (let k = 0; k + 1 < prof.length; k++) {
    const [p, q] = [prof[k], prof[k + 1]], a = at(i, ...p), d = at(i + 1, ...p), e = at(i + 1, ...q), g = at(i, ...q);
    tri(a, d, e); tri(a, e, g);
  }
  const cap = T.ShapeUtils.triangulateShape(prof.map(p => new T.Vector2(...p)), []);
  for (const k of cap) { tri(...k.map(j => at(0, ...prof[j])).reverse() as [P3, P3, P3]); tri(...k.map(j => at(path.length - 1, ...prof[j])) as [P3, P3, P3]); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(f, 3)); g.computeVertexNormals(); b.add(g, c);
}
const CORNICE: P2[] = [[0, 20.2], [0.1, 20.25], [0.1, 20.55], [0.2, 20.7], [0.2, 21.15], [0.42, 21.3], [0.5, 21.6], [0.5, 21.82], [0, 21.82]];
const STRING_LOW: P2[] = [[0, 4.72], [0.18, 4.86], [0.18, 5.0], [0, 5.08]], STRING_HIGH: P2[] = [[0, 5.68], [0.14, 5.78], [0.14, 5.92], [0, 5.97]];

/** One sash: a transom under a two-pane top light, set back in its reveal. */
function sash(f: Front, h: Hole, o: number, depth = 0.22) {
  const z = o - depth, m = 0.06, y = h.y0 + (h.y1 - h.y0) * 0.68, a = h.t - h.w / 2, e = h.t + h.w / 2;
  f.patch(a, e, h.y0, h.y1, z, 'glass');
  f.face(rect(a, e, h.y0, h.y1), [rect(a + m, e - m, h.y0 + m, h.y1 - m)], z + 0.05, SASH);
  f.patch(a + m, e - m, y - 0.035, y + 0.035, z + 0.055, SASH);
  f.patch(h.t - 0.02, h.t + 0.02, y + 0.035, h.y1 - m, z + 0.055, SASH);
}
/** Lights standing in a row round t with stone mullions between them. */
const row = (t: number, n: number, w: number, y0: number, y1: number, mull = 0.17): Hole[] => Array.from({length: n}, (_, i) => ({t: t + (i - (n - 1) / 2) * (w + mull), w, y0, y1}));
const sill = (f: Front, hs: Hole[], o: number) => f.box(hs[0].t - hs[0].w / 2 - 0.12, hs[hs.length - 1].t + hs[0].w / 2 + 0.12, hs[0].y0 - 0.16, hs[0].y0, o, o + 0.13, TRIM);

/** The pierced stone balcony in front of a bay's second storey. */
function balcony(f: Front, t: number, w: number, y0 = 9.0) {
  const a = t - w / 2, e = t + w / 2, o0 = 0.38, o1 = 0.52;
  f.box(a, e, y0, y0 + 0.2, -DEEP, o1 + 0.06, WALL);
  f.box(a + 0.1, e - 0.1, y0 - 0.16, y0, -DEEP, o1 - 0.12, TRIM);
  f.box(a, e, y0 + 0.98, y0 + 1.14, o0 - 0.04, o1 + 0.05, WALL);
  f.box(a, e, y0 + 0.55, y0 + 0.65, o0 + 0.01, o1 - 0.02, WALL);
  const n = 9;
  for (let k = 0; k <= n; k++) { const u = a + 0.07 + (w - 0.14) * k / n; f.box(u - 0.06, u + 0.06, y0 + 0.2, y0 + 0.98, o0, o1, WALL); }
  for (const u of [a, e - 0.14]) f.box(u, u + 0.14, y0 + 0.2, y0 + 1.1, 0, o0, WALL);
}

/** A recessed bay between two pilasters: four storeys of two lights, gold light frames on the Dam side. */
function bay(f: Front, t: number, w: number, gold: boolean) {
  const lw = (w - 0.62) / 2, holes = STOREYS.map(([y0, y1], i) => row(t, 2, i ? lw - 0.06 : lw, i === 1 ? 9.75 : y0, y1));
  f.face(rect(t - w / 2, t + w / 2, ...BAY), holes.flat().map(h => rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1)), -DEEP, WALL);
  for (const hs of holes) for (const h of hs) { f.rim(rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1), -DEEP - 0.22, -DEEP, TRIM, true); sash(f, h, -DEEP); }
  for (const i of [0, 2, 3]) {
    const hs = holes[i], a = hs[0].t - hs[0].w / 2, e = hs[1].t + hs[1].w / 2;
    if (i) sill(f, hs, -DEEP);
    f.box(a - 0.14, e + 0.14, hs[0].y1, hs[0].y1 + 0.13, -DEEP, -DEEP + 0.08, TRIM);
    for (const u of [a - 0.14, e]) f.box(u, u + 0.14, hs[0].y0, hs[0].y1, -DEEP, -DEEP + 0.08, TRIM);
  }
  balcony(f, t, w + 0.24);
  if (gold) {
    const a = t - w / 2 + 0.22, e = t + w / 2 - 0.22, o = -DEEP;
    f.box(a, e, 15.93, 16.0, o, o + 0.06, 'gold');
    for (const u of [a, e - 0.07]) f.box(u, u + 0.07, 16.0, 16.5, o, o + 0.06, 'gold');
  }
}

/** The narrow single windows beside a corner. */
function single(f: Front, t: number): Hole[] {
  const hs = STOREYS.map(([y0, y1]) => ({t, w: 0.95, y0, y1}));
  hs.forEach((h, i) => { sash(f, h, 0); if (i) sill(f, [h], 0); });
  f.box(t - 0.55, t + 0.55, 8.98, 9.12, 0, 0.12, WALL); f.box(t - 0.5, t + 0.5, 9.12, 10.04, 0, 0.09, RELIEF);
  return hs;
}

interface Opening {t: number; w: number; y1: number; kind: 'shop' | 'door' | 'steel' | 'red' | 'redDoor'}
/** Ground storey from t0 to t1: granite piers to 2.9 m, limestone with round-cornered heads above, a front in each opening. */
function ground(f: Front, t0: number, t1: number, list: Opening[], top = 5.0) {
  const s = 2.9, up: P2[] = [[t0, s]]; let u = t0;
  for (const o of list) {
    const a = o.t - o.w / 2, e = o.t + o.w / 2, ring = shopRing(o.t, o.w, s, o.y1);
    f.patch(u, a, 0, s, 0, PIER); u = e; up.push([a, s], ...ring.slice(2).reverse(), [e, s]);
  }
  f.patch(u, t1, 0, s, 0, PIER); up.push([t1, s], [t1, top], [t0, top]);
  f.face(up.filter((p, i) => i === 0 || Math.hypot(p[0] - up[i - 1][0], p[1] - up[i - 1][1]) > 1e-4), [], 0, WALL);
  u = t0;
  for (const o of [...list, null]) { const a = o ? o.t - o.w / 2 : t1; if (a - u > 0.2) f.box(u, a, 0, 0.32, 0, 0.05, PIER); if (o) u = o.t + o.w / 2; }
  for (const o of list) { f.patch(o.t - o.w / 2, o.t + o.w / 2, 0, 0.14, 0, PIER); front(f, o); }
}
function front(f: Front, {t, w, y1, kind}: Opening) {
  const D = 0.34, a = t - w / 2, e = t + w / 2, ring = shopRing(t, w, 0.14, y1), m = 0.13, y = 2.95, red = kind === 'red' || kind === 'redDoor', frame: Col = red ? 'white' : SHOP;
  f.rim(ring, -D, 0, WALL, true);
  // the moulding that follows the head and stops on the pier
  const outer = shopRing(t, w + 0.24, 0, y1 + 0.12, 0.5).slice(2), inner = shopRing(t, w, 0, y1).slice(2), s = 2.75;
  const band: P2[] = [[e, s], [e + 0.12, s], ...outer, [a - 0.12, s], [a, s], ...[...inner].reverse()];
  f.face(band, [], 0.07, WALL); f.rim(band, 0, 0.07, WALL);
  if (kind === 'steel') { f.face(ring, [], -D, SHOP); f.box(a + 0.1, e - 0.1, y - 0.06, y + 0.06, -D, -D + 0.07, SASH); f.box(t - 0.03, t + 0.03, 0.3, y - 0.06, -D, -D + 0.05, SASH); return; }
  const door = kind === 'door' || kind === 'redDoor', base = door ? 0.14 : 0.42;
  f.face(shopRing(t, w, base, y1), [], -D, 'glass');
  if (!door) f.box(a, e, 0.14, base, -D, -0.08, PIER);
  f.face(shopRing(t, w, base, y1), [rect(a + m, e - m, base + 0.1, y - 0.06), rect(a + m, e - m, y + 0.06, y1 - 0.42)], -D + 0.08, frame);
  f.rim(rect(a + m, e - m, base + 0.1, y - 0.06), -D, -D + 0.08, frame, true); f.rim(rect(a + m, e - m, y + 0.06, y1 - 0.42), -D, -D + 0.08, frame, true);
  if (red) f.patch(a + m, e - m, y + 0.06, y1 - 0.42, -D + 0.05, 'red');
  if (kind === 'red') { f.patch(t - 0.78, t - 0.05, 0.75, 2.6, -D + 0.05, 'pink'); f.patch(t + 0.05, t + 0.78, 0.95, 2.4, -D + 0.05, 'white'); }
  if (door) for (const u of [t - w / 4, t, t + w / 4]) f.box(u - 0.05, u + 0.05, base + 0.1, y - 0.06, -D, -D + 0.1, frame);
}

/** A dormer standing on a roof plane that rises `slope` per metre from the wall line. */
function dormer(f: Front, t: number, yb: number, w: number, h: number, slope: number) {
  const back = (y: number) => 0.5 - (y - EAVE) / slope, o = back(yb), top = yb + h, k = 0.18, a = t - w / 2, e = t + w / 2, hole = rect(a + k, e - k, yb + 0.22, top - 0.12);
  f.face(rect(a, e, yb, top), [hole], o, SHOP); f.rim(hole, o - 0.14, o, SHOP, true);
  f.face(hole, [], o - 0.14, 'glass'); f.box(t - 0.05, t + 0.05, yb + 0.22, top - 0.12, o - 0.14, o - 0.06, SHOP);
  const z = back(top);
  f.tris([[a, yb, o], [a, top, o], [a, top, z]], SHOP); f.tris([[e, yb, o], [e, top, z], [e, top, o]], SHOP);
  const r = 0.2, y1 = top + 0.14, zb = back(y1), peak = top + 0.6, zp = back(peak), A: P3 = [a - r, y1, o + r], E: P3 = [e + r, y1, o + r], ze = back(top) ;
  f.box(a - r, e + r, top, y1, ze, o + r, SHOP);
  const P: P3 = [t, peak, o - w * 0.35];
  f.tris([A, E, P], 'slate'); f.tris([E, [e + r, y1, zb], [t, peak, zp], E, [t, peak, zp], P], 'slate'); f.tris([[a - r, y1, zb], A, P, [a - r, y1, zb], P, [t, peak, zp]], 'slate');
  f.box(t - 0.05, t + 0.05, peak - 0.1, peak + 0.3, P[2] - 0.05, P[2] + 0.05, 'copper');
}

/** A gable standing on the wall line: its saddle roof and cheeks run back into the main roof plane. */
function gable(f: Front, t0: number, t1: number, o: number, shoulder: number, apex: number, slope: number) {
  const m = (t0 + t1) / 2, back = (y: number) => 0.5 - (y - EAVE) / slope - 0.01, zs = back(shoulder), za = back(apex), zf = o - 0.3;
  f.tris([[t0, shoulder, zf], [m, apex, zf], [m, apex, za], [t0, shoulder, zf], [m, apex, za], [t0, shoulder, zs]], 'slate');
  f.tris([[m, apex, zf], [t1, shoulder, zf], [t1, shoulder, zs], [m, apex, zf], [t1, shoulder, zs], [m, apex, za]], 'slate');
  if (shoulder > EAVE + 0.5) for (const [t, s] of [[t0, 1], [t1, -1]] as const) {
    const q: P3[] = [[t, EAVE - 0.1, zf], [t, shoulder, zf], [t, shoulder, zs], [t, EAVE - 0.1, zf], [t, shoulder, zs], [t, EAVE - 0.1, 0.3]];
    f.tris(s > 0 ? q : q.reverse(), WALL);
  }
  // coping
  for (const s of [-1, 1]) {
    const e = s < 0 ? t0 - 0.18 : t1 + 0.18, th = 0.3, ring: P2[] = s < 0 ? [[e, shoulder - 0.1], [m, apex], [m, apex + th], [e, shoulder - 0.1 + th]] : [[m, apex], [e, shoulder - 0.1], [e, shoulder - 0.1 + th], [m, apex + th]];
    f.prism(ring, zf - 0.02, o + 0.2, WALL);
  }
  // back of the standing wall, seen from the roof side
  f.tris([[t1, EAVE, zf], [t0, EAVE, zf], [t0, shoulder, zf], [t1, EAVE, zf], [t0, shoulder, zf], [t1, shoulder, zf], [t1, shoulder, zf], [t0, shoulder, zf], [m, apex, zf]], WALL);
}

/** A waxwork standing guard: trousers, coat, sash, head and hat. */
function figure(f: Front, t: number, y: number, o: number, s: number, coat: Col, legs: Col, hat: boolean) {
  const bx = (a: number, e: number, y0: number, y1: number, d0: number, d1: number, c: Col) => f.box(t + a * s, t + e * s, y + y0 * s, y + y1 * s, o + d0 * s, o + d1 * s, c);
  bx(-0.24, -0.03, 0, 0.85, 0.12, 0.38, legs); bx(0.03, 0.24, 0, 0.85, 0.12, 0.38, legs);
  bx(-0.3, 0.3, 0.8, 1.5, 0.06, 0.44, coat); bx(-0.44, -0.3, 0.75, 1.45, 0.14, 0.36, coat); bx(0.3, 0.44, 0.75, 1.45, 0.14, 0.36, coat);
  bx(-0.13, 0.13, 1.5, 1.8, 0.12, 0.38, 'ochre');
  if (hat) { bx(-0.34, 0.34, 1.78, 1.85, -0.06, 0.56, SIGN); bx(-0.16, 0.16, 1.85, 2.05, 0.1, 0.4, SIGN); bx(-0.3, 0.3, 0.98, 1.14, 0.06, 0.48, 'red'); bx(-0.26, 0.26, 1.42, 1.52, 0.08, 0.46, 'white'); }
}

/** The canted shop door under a corner, with its stepped stone hood. */
function cantedCorner(b: BuildingTools, from: P2, to: P2, corner: P2) {
  const f = new Front(b, from, to), L = f.len, h: Hole = {t: L / 2, w: L - 0.5, y0: 0.02, y1: 3.0}, top = 4.85;
  f.wall(rect(0, L, 0, top), [h], PIER, 0, 0.3); f.patch(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1, -0.3, 'glass');
  f.face(rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1), [rect(h.t - h.w / 2 + 0.12, h.t - 0.06, 0.15, 2.2), rect(h.t + 0.06, h.t + h.w / 2 - 0.12, 0.15, 2.2), rect(h.t - h.w / 2 + 0.12, h.t + h.w / 2 - 0.12, 2.35, 2.88)], -0.22, SHOP);
  const c = [corner[0], corner[1]], tri = (y: number, k: number, up: boolean) => {
    const m = f.at(L / 2), p = f.at(L / 2 - L / 2 * k), q = f.at(L / 2 + L / 2 * k), v = [m[0] + (c[0] - m[0]) * k, m[1] + (c[1] - m[1]) * k];
    return {p, q, v, y, up};
  };
  const steps: [number, number, number][] = [[3.08, 3.3, 1], [3.3, 3.55, 0.84], [3.55, 3.85, 0.66], [3.85, 4.2, 0.5], [4.2, top, 0.36]];
  for (const [y0, y1, k] of steps) {
    const {p, q, v} = tri(y0, k, false), g = (l: P3[]) => { const x = new T.BufferGeometry(); x.setAttribute('position', new T.Float32BufferAttribute(l.flat(), 3)); x.computeVertexNormals(); b.add(x, WALL); };
    const at = (n: number[], y: number): P3 => [n[0], y, n[1]];
    g([at(p, y0), at(v, y0), at(v, y1), at(p, y0), at(v, y1), at(p, y1), at(v, y0), at(q, y0), at(q, y1), at(v, y0), at(q, y1), at(v, y1)]);
    g([at(p, y1), at(v, y1), at(q, y1)]); if (y0 < 3.1) g([at(p, y0), at(q, y0), at(v, y0)]);
  }
  // underside of the square corner above the cut
  const s = new T.BufferGeometry(); s.setAttribute('position', new T.Float32BufferAttribute([from[0], top, from[1], to[0], top, to[1], corner[0], top, corner[1]], 3)); s.computeVertexNormals(); b.add(s, WALL);
  return f;
}

/** Upper wall of a front from the string course to the eaves, its bays and single windows cut out. */
function upper(f: Front, t0: number, t1: number, bays: {t: number; w: number}[], singles: Hole[]) {
  const rings = bays.map(q => rect(q.t - q.w / 2, q.t + q.w / 2, ...BAY));
  f.face(rect(t0, t1, 4.85, EAVE), [...rings, ...singles.map(h => rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1))], 0, WALL);
  for (const r of rings) f.rim(r, -DEEP, 0, WALL, true);
  for (const h of singles) f.rim(rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1), -0.22, 0, WALL, true);
}
/** Carved capitals on the pilasters, at the head of the bays and beside the second storey. */
function capitals(f: Front, ts: number[]) { for (const t of ts) { f.box(t - 0.34, t + 0.34, 19.35, 19.8, 0, 0.09, RELIEF); f.box(t - 0.27, t + 0.27, 10.5, 11.2, 0, 0.06, RELIEF); } }

export function buildTussaudsLandmark(_id: string, _w: number, _d: number, b: BuildingTools) {
  const R = new Front(b, SE, NE), D = new Front(b, NE, NW), K = new Front(b, NW, SW), mid = D.len / 2, mirror = (t: number) => D.len - t;
  const slopeD = (RIDGE - EAVE) / (NE[1] + 0.5 - RIDGE_Z), slopeR = (RIDGE - EAVE) / 8.6, slopeK = (RIDGE - EAVE) / (NW[0] + 0.5 - RIDGE_W);

  // Rokin
  const rb = [8.9, 12.1, 15.45, 18.85, 22.3, 25.75].map(t => ({t, w: 2.62})), step = ROKIN_STEP;
  upper(R, step, R.len, rb, single(R, 28.7)); rb.forEach(q => bay(R, q.t, q.w, false)); capitals(R, [10.5, 13.77, 17.15, 20.57, 24.02, 27.4]);
  ground(R, step, R.len - CUT, rb.map((q, i) => ({t: q.t, w: 2.6, y1: 4.15, kind: (['steel', 'shop', 'shop', 'red', 'redDoor', 'red'] as const)[i]})));
  rokinGable(b, R, step, slopeR);
  // Dam
  const left = [3.66, 7.0, 10.33, 13.45], ps = [5.33, 8.67, 11.9], db = [...left, ...left.map(mirror)].map(t => ({t, w: 2.55}));
  upper(D, 0, G0, db.slice(0, 4), single(D, 1.4)); upper(D, mirror(G0), D.len, db.slice(4), single(D, mirror(1.4)));
  db.forEach(q => bay(D, q.t, q.w, true)); capitals(D, [...ps, ...ps.map(mirror)]);
  ground(D, CUT, G0, left.map((t, i) => ({t, w: 2.5, y1: 4.15, kind: (['redDoor', 'red', 'shop', 'shop'] as const)[i]})));
  ground(D, mirror(G0), D.len - CUT, [...left].reverse().map((t, i) => ({t: mirror(t), w: 2.5, y1: 4.15, kind: i === 3 ? 'door' : 'shop'})));
  damGable(b, D, G0, mirror(G0), slopeD);
  // Kalverstraat
  const kb = [3.9, 7.2, 10.5, 13.8].map(t => ({t, w: 2.55}));
  upper(K, 0, K.len, kb, single(K, 1.4)); kb.forEach(q => bay(K, q.t, q.w, false)); capitals(K, [5.55, 8.85, 12.15, 15.45]);
  ground(K, CUT, K.len, kb.map((q, i) => ({t: q.t, w: 2.5, y1: 4.15, kind: i === 0 ? 'door' : i === 3 ? 'steel' : 'shop'})));

  const ne = cantedCorner(b, R.at(R.len - CUT), D.at(CUT), NE); cantedCorner(b, D.at(D.len - CUT), K.at(CUT), NW);
  for (const p of [[R.at(step), NE, D.at(G0)], [D.at(mirror(G0)), NW, SW]] as P2[][]) { sweep(b, p, STRING_LOW, WALL); sweep(b, p, STRING_HIGH, WALL); sweep(b, p, CORNICE, WALL); }
  R.dentils(step, R.len, 20.8, 21.1, 0.5, 0.5, 0.12, TRIM, 0.2); D.dentils(0, G0, 20.8, 21.1, 0.5, 0.5, 0.12, TRIM, 0.2); D.dentils(mirror(G0), D.len, 20.8, 21.1, 0.5, 0.5, 0.12, TRIM, 0.2); K.dentils(0, K.len, 20.8, 21.1, 0.5, 0.5, 0.12, TRIM, 0.2);

  backs(b);
  roofs(b);
  for (const [t, y] of [[12.1, 0], [18.85, 0], [25.75, 0], [9.9, 1], [15.45, 1], [22.3, 1]]) dormer(R, t, y ? 25.1 : 22.6, y ? 1.05 : 1.45, y ? 1.15 : 1.45, slopeR);
  for (const t of [3.66, 10.33, mirror(10.33), mirror(3.66)]) dormer(D, t, 22.6, 1.45, 1.45, slopeD);
  for (const t of [7.0, 12.0, mirror(12.0), mirror(7.0)]) dormer(D, t, 25.1, 1.05, 1.15, slopeD);
  for (const t of [3.9, 11.6]) dormer(K, t, 22.6, 1.45, 1.45, slopeK);
  for (const [x, z] of [[RIDGE_W - 0.4, RIDGE_Z], [RIDGE_E, RIDGE_Z], [RIDGE_E, RIDGE_S]]) vent(b, x, z);
  signs(b, R, D, K, ne, mid);
}

/** The three-bay middle of the Dam front: arched entrance, relief panels, round window in a gold arch, broad gable. */
function damGable(b: BuildingTools, D: Front, t0: number, t1: number, slope: number) {
  const m = (t0 + t1) / 2, o = 0.25, sh = 25.7, apex = 29.0, side = 3.95, holes: Hole[] = [];
  for (const [y0, y1] of STOREYS) for (const [t, n] of [[m - side, 2], [m, 3], [m + side, 2]]) { const hs = row(t, n, 0.93, y0, y1); holes.push(...hs); if (y0 > 7) sill(D, hs, o); D.box(hs[0].t - 0.6, hs[n - 1].t + 0.6, y1, y1 + 0.12, o, o + 0.07, TRIM); }
  const attic = [-side, side].map(u => ({t: m + u, w: 1.05, y0: 22.0, y1: 23.45})); holes.push(...attic); attic.forEach(h => { sill(D, [h], o); D.box(h.t - 0.75, h.t + 0.75, h.y1 + 0.25, h.y1 + 0.42, o, o + 0.14, WALL); });
  const slots = [-3.15, 3.15].map(u => ({t: m + u, w: 0.24, y0: 25.0, y1: 25.8}));
  const disc = (r: number): P2[] => Array.from({length: 24}, (_, k) => [m + r * Math.cos(k * Math.PI / 12), 22.6 + r * Math.sin(k * Math.PI / 12)] as P2);
  const portal: Hole = {t: m, w: 3.7, y0: 0, y1: 4.35, rise: 1.75, seg: 14}, shops = [-side, side].map(u => ({t: m + u, w: 2.0, y0: 0, y1: 3.0}));
  const cut = (h: Hole) => rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1);
  D.face([[t0, 5], [t1, 5], [t1, sh], [m, apex], [t0, sh]], [...[...holes, ...slots].map(cut), disc(1.42)], o, WALL);
  for (const h of holes) { D.rim(cut(h), o - 0.25, o, TRIM, true); sash(D, h, o, 0.25); }
  for (const h of slots) { D.rim(cut(h), o - 0.2, o, WALL, true); D.face(cut(h), [], o - 0.2, SASH); }
  for (const [t, s] of [[t0, -1], [t1, 1]] as const) { const q: P3[] = [[t, 0, o], [t, 0, 0], [t, EAVE + 0.1, 0], [t, 0, o], [t, EAVE + 0.1, 0], [t, EAVE + 0.1, o]]; D.tris(s > 0 ? q : q.reverse(), WALL); D.box(s < 0 ? t : t - 0.05, s < 0 ? t + 0.05 : t, EAVE - 0.1, sh - 0.12, -0.05, o, WALL); }
  D.rim(disc(1.42), o - 0.2, o, 'gold', true); D.face(disc(1.42), [], o - 0.2, 'blue');
  for (const [k, c] of [[-0.55, 'copper'], [0, 'gold'], [0.5, 'red']] as const) D.slab([[m - 0.95, 22.4 + k], [m + 0.95, 22.65 + k], [m + 0.95, 22.85 + k], [m - 0.95, 22.6 + k]], o - 0.2, o - 0.14, c);
  D.slab(disc(1.6), o, o + 0.09, 'gold', [disc(1.42)]);
  for (const [w, y1] of [[5.3, 25.35], [4.05, 24.72]]) D.surround({t: m, w, y0: 17, y1, rise: w / 2, seg: 14}, 'gold', 0.1, 0.12, o);
  D.slab([[m - 2.1, 26.05], [m + 2.1, 26.05], [m + 2.1, 26.7], [m, 27.95], [m - 2.1, 26.7]], o, o + 0.1, RELIEF);
  D.dentils(m - 1.9, m + 1.9, 26.2, 26.75, 0.62, 0.6, 0.08, WALL, o + 0.1);
  for (const [t, w] of [[m - side, 2.0], [m, 3.1], [m + side, 2.0]]) { D.box(t - w / 2, t + w / 2, 8.95, 9.85, o, o + 0.06, RELIEF); D.dentils(t - w / 2 + 0.1, t + w / 2 - 0.1, 9.1, 9.7, 0.42, 0.6, 0.05, WALL, o + 0.06); }
  // ground storey
  const s = 2.9, spans = [t0, ...[shops[0], portal, shops[1]].flatMap(h => [h.t - h.w / 2, h.t + h.w / 2]), t1];
  for (let i = 0; i < spans.length; i += 2) { D.patch(spans[i], spans[i + 1], 0, s, o, PIER); D.box(spans[i], spans[i + 1], 0, 0.32, o, o + 0.05, PIER); }
  const arc: P2[] = Array.from({length: 15}, (_, k) => { const r = (1.85 ** 2 + 1.75 ** 2) / 3.5, half = Math.asin(1.85 / r), a = -half + 2 * half * k / 14; return [m + r * Math.sin(a), 4.35 - r + r * Math.cos(a)]; });
  const head = (h: Hole): P2[] => [[h.t - 1, s], [h.t - 1, h.y1], [h.t + 1, h.y1], [h.t + 1, s]];
  D.face([[t0, s], ...head(shops[0]), [m - 1.85, s], ...arc, [m + 1.85, s], ...head(shops[1]), [t1, s], [t1, 5], [t0, 5]], [], o, WALL);
  D.rim([[m - 1.85, 0], [m + 1.85, 0], ...[...arc].reverse()], o - 0.5, o, WALL, true);
  const P: Hole = {...portal, y0: 0.42};
  D.glaze(P, {frame: SHOP, lights: 3, transoms: [2.6], bar: 0.11, depth: 0.5}, o); D.box(m - 1.85, m + 1.85, 0, 0.42, -0.2, o, PIER);
  D.hood(portal, RELIEF, 0.24, 0.12, 0.02, o);
  for (const h of shops) {
    D.rim(cut(h), o - 0.36, o, WALL, true); const g = {...h, y0: 0.42}; D.box(h.t - 1, h.t + 1, 0, 0.42, o - 0.36, o, PIER);
    D.glaze(g, {frame: SHOP, lights: 1, bar: 0.14, depth: 0.36}, o); D.box(h.t - 1.15, h.t + 1.15, 3.0, 3.12, o, o + 0.1, WALL);
    D.box(h.t - 1.05, h.t + 1.05, 3.3, 4.4, o, o + 0.08, RELIEF); D.dentils(h.t - 0.85, h.t + 0.85, 3.5, 4.2, 0.57, 0.62, 0.07, WALL, o + 0.08);
  }
  const p: P2[] = [D.at(t0, o), D.at(t1, o)]; sweep(b, p, STRING_LOW, WALL); sweep(b, p, STRING_HIGH, WALL);
  gable(D, t0, t1, o, sh, apex, slope);
}

/** The plain gabled house front that ends the Rokin side: three narrow lights a storey, the staff door with its slit lights. */
function rokinGable(b: BuildingTools, R: Front, t1: number, slope: number) {
  const o = 0.1, ts = [2.2, 3.7, 5.2], m = t1 / 2, sh = 21.9, apex = 25.75, holes: Hole[] = STOREYS.flatMap(([y0, y1]) => ts.map(t => ({t, w: 0.88, y0, y1})));
  const attic: Hole = {t: m, w: 0.95, y0: 21.75, y1: 23.05}, door: Hole = {t: 5.2, w: 1.3, y0: 0, y1: 2.45}, slits = row(5.2, 3, 0.3, 2.75, 3.75, 0.14), cross = [...row(2.15, 2, 0.58, 1.35, 2.45, 0.14), ...row(2.15, 2, 0.58, 2.6, 3.75, 0.14)];
  const cut = (h: Hole) => rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1), all = [...holes, attic, ...slits, ...cross];
  const lo = door.t - door.w / 2, hi = door.t + door.w / 2;
  R.face([[0, 0], [lo, 0], [lo, door.y1], [hi, door.y1], [hi, 0], [t1, 0], [t1, sh], [m, apex], [0, sh]], all.map(cut), o, WALL);
  for (const h of [...holes, attic]) { R.rim(cut(h), o - 0.24, o, TRIM, true); sash(R, h, o, 0.24); }
  for (const [i, h] of holes.entries()) if (i > 2) sill(R, [h], o);
  for (const h of [...slits, ...cross]) { R.rim(cut(h), o - 0.2, o, WALL, true); R.face(cut(h), [], o - 0.2, 'glass'); }
  R.rim(cut(door), o - 0.4, o, WALL, true); R.face(cut(door), [], o - 0.4, SHOP); R.box(door.t - 0.03, door.t + 0.03, 0.1, 2.3, o - 0.4, o - 0.34, SASH);
  R.box(4.3, 6.1, 3.95, 4.1, o, o + 0.18, WALL); R.box(1.3, 3.0, 1.18, 1.35, o, o + 0.1, TRIM);
  for (const t of ts) { R.box(t - 0.42, t + 0.42, 9.0, 9.9, o, o + 0.05, RELIEF); }
  R.box(1.5, 5.9, 20.1, 20.75, o, o + 0.08, RELIEF); R.box(1.2, 6.2, 20.75, 20.87, o, o + 0.12, WALL);
  R.slab(Array.from({length: 12}, (_, k) => [m + 0.55 * Math.cos(k * Math.PI / 6), 24.0 + 0.4 * Math.sin(k * Math.PI / 6)] as P2), o, o + 0.07, RELIEF);
  R.patch(0, lo, 0, 0.5, o + 0.04, PIER); R.rim(rect(0, lo, 0, 0.5), o, o + 0.04, PIER); R.box(hi, t1, 0, 0.5, o, o + 0.04, PIER);
  for (const [t, s] of [[0, -1], [t1, 1]] as const) { const q: P3[] = [[t, 0, o], [t, 0, -0.02], [t, sh, -0.02], [t, 0, o], [t, sh, -0.02], [t, sh, o]]; R.tris(s > 0 ? q : q.reverse(), WALL); }
  const p: P2[] = [R.at(0, o), R.at(t1, o)]; sweep(b, p, STRING_LOW, WALL); sweep(b, p, STRING_HIGH, WALL);
  gable(R, 0, t1, o, sh, apex, slope); R.prism(rect(m - 0.45, m + 0.45, apex - 0.2, apex + 0.6), o - 0.4, o + 0.28, WALL);
}

/** Alley and court walls, with the low rooms in the inner corner (AHN5 13.85 and 17.25 m). */
function backs(b: BuildingTools) {
  const windows = (f: Front, t0: number, t1: number, ts: number[], y0: number, y1: number, ys: P2[]) => {
    const hs = ys.flatMap(([a, e]) => ts.map(t => ({t, w: 1.35, y0: a, y1: e})));
    f.wall(rect(t0, t1, y0, y1), hs, WALL, 0, 0.2); for (const h of hs) { sash(f, h, 0, 0.2); sill(f, [h], 0); }
  };
  const IN: P2 = [1.64, -1.84], EAST: P2 = [-9.6, -14.42], ALLEY: P2 = [-15.5, -15.23], C: P2 = [-9.6, -1.84], ys: P2[] = [[1.6, 3.9], ...STOREYS];
  const A = new Front(b, SW, IN), n = 6; windows(A, 0, A.len, Array.from({length: n}, (_, i) => A.len * (i + 0.5) / n), 0, EAVE, ys);
  const B = new Front(b, IN, C); B.patch(0, B.len, 17.25, EAVE, 0, WALL);
  const curve: P2[] = [IN, [1.36, -4.7], [0.92, -6.4], [0.0, -8.3], [-1.3, -10.2], [-3.2, -12.0], [-5.5, -13.4], [-8.47, -14.13], EAST];
  curve.slice(1).forEach((q, i) => { const f = new Front(b, curve[i], q), h = i === 0 ? 17.25 : 13.85; f.patch(0, f.len, 0, h, 0, WALL); f.box(0, f.len, h - 0.01, h + 0.3, -0.25, 0.04, WALL); });
  // the 17.25 m room steps down to the 13.85 m one along x = 1.36
  const S = new Front(b, curve[1], [-9.6, -4.7]); S.patch(0, S.len, 13.85, 17.25, 0, WALL);
  roof(b, [[IN[0], 17.25, IN[1]], [1.36, 17.25, -4.7], [-9.6, 17.25, -4.7], [-9.6, 17.25, -1.84]], 'bronze');
  roof(b, [[-9.6, 13.85, -4.7], ...curve.slice(1).map(p => [p[0], 13.85, p[1]] as P3)], 'bronze');
  const E = new Front(b, C, EAST); E.patch(0, 2.86, 17.25, EAVE, 0, WALL); windows(E, 2.86, E.len, [4.6, 7.4, 10.2], 13.85, EAVE, [[14.6, 16.3], [18.2, 20.2]]);
  const F = new Front(b, EAST, ALLEY); windows(F, 0, F.len, [1.6, 4.4], 0, EAVE, ys);
  const G = new Front(b, ALLEY, SE); windows(G, 0, G.len, [2.0, 4.6], 0, EAVE, ys);
  for (const f of [A, B, E, F, G]) f.box(0, f.len, EAVE - 0.4, EAVE, 0, 0.3, WALL);
}

function roofs(b: BuildingTools) {
  const e = 0.5, y = EAVE, ne: P3 = [NE[0] - e, y, NE[1] + e], nw: P3 = [NW[0] + e, y, NW[1] + e], sw: P3 = [SW[0] + e, y, SW[1] - 0.3], se: P3 = [SE[0], y, SE[1] - 0.3], inn: P3 = [-9.3, y, SW[1] - 0.3], es: P3 = [-9.3, y, -14.72];
  const W: P3 = [RIDGE_W, RIDGE, RIDGE_Z], E: P3 = [RIDGE_E, RIDGE, RIDGE_Z], S: P3 = [RIDGE_E, RIDGE, RIDGE_S];
  // the slopes stop behind the two gables, whose walls stand above the eaves
  const dam = (t: number, o: number, h: number): P3 => { const x = NE[0] + (NW[0] - NE[0]) * t / DAM; return [x, h, NE[1] + o]; }, lift = EAVE + 0.8 * (RIDGE - EAVE) / (NE[1] + e - RIDGE_Z);
  const g0 = dam(G0, e, y), g1 = dam(DAM - G0, e, y), n0 = dam(G0, -0.3, lift), n1 = dam(DAM - G0, -0.3, lift), r0: P3 = [g0[0], RIDGE, RIDGE_Z], r1: P3 = [g1[0], RIDGE, RIDGE_Z];
  const rok = (t: number, o: number, h: number): P3 => { const L = Math.hypot(NE[0] - SE[0], NE[1] - SE[1]), u = [(NE[0] - SE[0]) / L, (NE[1] - SE[1]) / L]; return [SE[0] + u[0] * t - u[1] * o, h, SE[1] + u[1] * t + u[0] * o]; }, liftR = EAVE + 0.8 * (RIDGE - EAVE) / 8.6;
  const k0 = rok(ROKIN_STEP, e, y), k1 = rok(ROKIN_STEP, -0.3, liftR), s1 = rok(0, -0.3, liftR), sLow = rok(0, 0, y), sEave: P3 = [sLow[0], y, se[2]];
  for (const r of [[ne, g0, r0, E], [n0, n1, r1, r0], [g1, nw, W, r1], [nw, sw, W], [sw, inn, E, W], [ne, E, S, k0], [k1, s1, S], [sEave, es, S, s1], [es, inn, E, S]] as P3[][]) roof(b, r, 'slate');
  // floor under the roof edge
  const ring = [ne, g0, dam(G0, 0.2, y), dam(DAM - G0, 0.2, y), g1, nw, sw, inn, es, sEave, sLow, rok(ROKIN_STEP, 0, y), k0].map(v => new T.Vector2(v[0], v[2]));
  const f = T.ShapeUtils.triangulateShape(ring, []).flatMap(t => { const [p, q, r] = t.map(i => ring[i]), up = (q.y - p.y) * (r.x - p.x) - (q.x - p.x) * (r.y - p.y) > 0; return (up ? [p, r, q] : [p, q, r]).flatMap(v => [v.x, y - 0.02, v.y]); });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(f, 3)); g.computeVertexNormals();
  b.add(g, WALL);
}

/** One of the green copper ventilators on the ridge ends. */
function vent(b: BuildingTools, x: number, z: number) {
  const y = RIDGE - 0.7;
  b.box(x, y, z, 1.5, 0.95, 1.5, 'copper'); b.box(x, y + 0.95, z, 1.1, 1.25, 1.1, SASH);
  for (const s of [-1, 1]) for (const u of [-1, 1]) b.box(x + s * 0.55, y + 0.95, z + u * 0.55, 0.24, 1.25, 0.24, 'copper');
  for (const k of [0.3, 0.6, 0.9]) { b.box(x, y + 0.95 + k, z, 1.22, 0.1, 1.22, 'copper'); }
  b.box(x, y + 2.2, z, 1.75, 0.16, 1.75, 'copper'); b.hip(x, y + 2.36, z, 1.75, 1.75, 0.6, 'copper'); b.box(x, y + 2.9, z, 0.14, 0.5, 0.14, 'copper');
}

function signs(b: BuildingTools, R: Front, D: Front, K: Front, ne: Front, mid: number) {
  const m = mid, o = 0.25;
  // gold letters on their steel frame, two waxworks standing on it
  const y = 16.25, z = o + 0.55;
  for (const h of [y - 0.52, y + 0.46]) D.box(m - 5.3, m + 5.3, h, h + 0.06, z - 0.12, z - 0.04, SIGN);
  for (const u of [-5.1, -2.9, 0, 2.9, 5.1]) for (const h of [y - 0.51, y + 0.47]) D.box(m + u - 0.03, m + u + 0.03, h, h + 0.04, o, z - 0.06, SIGN);
  for (const u of [-5.1, -2.9, 0, 2.9, 5.1]) D.box(m + u - 0.03, m + u + 0.03, y - 0.5, y + 0.5, z - 0.11, z - 0.05, SIGN);
  strokeLetters(D, 'MADAME TUSSAUDS', m, y, z, 0.95, 'gold', 10.6, 0.1);
  for (const [u, c, l, h] of [[-1.75, 'blue', 'green', true], [2.75, 'green', 'blue', false]] as const) { D.box(m + u - 0.5, m + u + 0.5, y + 0.52, y + 0.6, o, z + 0.3, SIGN); figure(D, m + u, y + 0.6, o + 0.1, 1.35, c, l, h); }
  // the shop's name over the arch and along the ridge
  D.box(m - 6.0, m + 6.0, 5.36, 5.44, o, o + 0.22, RELIEF);
  strokeLetters(D, 'PEEK & CLOPPENBURG', m, 5.4, o + 0.28, 0.62, SIGN, 11.8, 0.12);
  const back = RIDGE_Z - NE[1];
  for (const h of [RIDGE + 0.3, RIDGE + 1.1]) D.box(m - 11.6, m + 11.6, h, h + 0.06, back + 0.02, back + 0.1, SIGN);
  for (let u = -11.4; u < 11.5; u += 3.8) D.box(m + u - 0.05, m + u + 0.05, RIDGE - 0.15, RIDGE + 1.16, back - 0.04, back + 0.03, SIGN);
  strokeLetters(D, 'PEEK & CLOPPENBURG', m, RIDGE + 0.75, back + 0.16, 1.1, SHOP, 23, 0.12);
  // the awning frame with the museum's name on both sides of the corner
  for (const [f, t0, t1] of [[R, 20.9, R.len - 0.4], [D, 0.4, 10.6]] as const) {
    f.box(t0, t1, 3.55, 4.2, 1.15, 1.25, SIGN); for (const h of [3.5, 4.2]) f.box(t0, t1, h, h + 0.07, 1.12, 1.3, 'gold');
    for (const t of [t0 + 0.05, (t0 + t1) / 2, t1 - 0.12]) f.box(t, t + 0.07, 4.18, 4.25, 0, 1.2, 'gold');
    const e = f === R ? t0 : t1 - 0.1; f.box(e, e + 0.1, 3.55, 4.18, 0, 1.15, SIGN);
    for (const [h, d, c] of [[4.55, 0.8, 'red'], [4.45, 1.0, 'blue']] as const) f.box(t0, t1, h, h + 0.05, d, d + 0.05, c);
    for (const t of [t0 + 0.1, t1 - 0.15]) { f.box(t, t + 0.05, 4.26, 4.46, 0.98, 1.04, 'gold'); f.box(t, t + 0.05, 4.5, 4.56, 0, 1.0, 'gold'); }
    strokeLetters(f, 'MADAME TUSSAUDS', (t0 + t1) / 2, 3.88, 1.29, 0.46, 'gold', 6, 0.1);
  }
  // the round shield and the guardsman on the corner
  const c = ne.len / 2, ring = (r: number, y0: number): P2[] => Array.from({length: 24}, (_, k) => [c + r * Math.cos(k * Math.PI / 12), y0 + r * Math.sin(k * Math.PI / 12)] as P2);
  ne.prism(ring(1.05, 4.35), 0.95, 2.2, SIGN); for (const [r, q] of [[1.05, 0.96], [0.72, 0.65]]) ne.slab(ring(r, 4.35), 2.2, 2.25, 'gold', [ring(q, 4.35)]);
  ne.slab([[c - 0.24, 4.08], [c, 3.92], [c + 0.24, 4.08], [c + 0.24, 4.7], [c - 0.24, 4.7]], 2.2, 2.26, 'red'); for (const h of [4.18, 4.36, 4.54]) ne.box(c - 0.07, c + 0.07, h, h + 0.1, 2.2, 2.29, 'white');
  const arch: Hole = {t: c, w: 2.2, y0: 5.3, y1: 8.7, rise: 1.1, seg: 12}, pts: P2[] = [[c - 1.1, 5.3], [c + 1.1, 5.3], ...Array.from({length: 13}, (_, k) => [c + 1.1 * Math.cos(k * Math.PI / 12), 7.6 + 1.1 * Math.sin(k * Math.PI / 12)] as P2)];
  ne.prism(pts, 0.95, 1.3, SIGN); ne.surround(arch, 'red', 0.1, 0.12, 1.2); ne.surround({...arch, w: 2.4, y1: 8.8, rise: 1.2}, 'blue', 0.08, 0.1, 1.2);
  ne.box(c - 0.7, c + 0.7, 5.36, 5.5, 1.3, 2.05, SIGN); figure(ne, c, 5.5, 1.35, 1.3, 'blue', 'bronze', true);
  // red flag signs, one pair on each side street
  for (const [f, t] of [[R, 17.2], [K, 5.55]] as const) for (const h of [6.9, 8.2]) {
    f.box(t - 0.1, t + 0.1, h, h + 1.15, 0.12, 1.45, 'pink'); f.box(t - 0.04, t + 0.04, h + 0.5, h + 0.62, 0, 0.12, SIGN);
    const s: [P2, P2][] = [[f.at(t - 0.1, 0.12), f.at(t - 0.1, 1.45)], [f.at(t + 0.1, 1.45), f.at(t + 0.1, 0.12)]];
    for (const [p, q] of s) strokeLetters(new Front(b, p, q), 'P&C', 0.665, h + 0.575, 0.03, 0.6, 'white', 1.15, 0.09);
  }
}
