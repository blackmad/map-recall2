/**
 * Koninklijk Theater Carré, Amstel 115-125 (J.P.F. van Rossem and W.J. Vuyk, 1887; stage house and rear 1991-1993; BAG 0363100012165489).
 *
 * The cream circus front on the Amstel with its columned portal, the zinc dome behind it, and the modern stage house: grey-brown brick
 * on piers over the Onbekendegracht, fins and a glass wall to the Nieuwe Achtergracht, a glazed round lodge, the white rehearsal block.
 * Plan: BAG outline; heights: 3DBAG LoD2.2 and rays through the panoramas. Fronts read from Gemeente Amsterdam panoramas (CC BY 4.0):
 * TMX7316010203-001984_pano_0000_000384/_000386/_000388 (river front, 2021), recording_2025-06-19_04-38-42_00275/_00276/_00279 (front close
 * by), _00384 and TMX7316010203-001975_pano_0000_000944 (rear), TMX7316010203-002544_pano_0000_002289 (south side with the fins),
 * TMX7316010203-001975_pano_0000_000938/_000939 (lodge), _000946/_000947 (north side).
 *
 * Native metres: x along the river front towards the south, z towards the Amstel. The rear stands on the canal at z = -28.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import spec from './carre-spec.json';
import {Front, outline, rect, roof, round, strokeLetters, type Col, type Glazing, type Hole, type P2} from './masonry-front-kit';

const X0 = -15, X1 = 22.02, FZ = 30.3, BZ = -5.6, MID = 3.49, EAVE = 19.1;
const flatHole = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1});

export function buildCarreLandmark(id: string, _w: number, _d: number, b: BuildingTools) {
  if (id !== spec.id) throw new Error(`No Carré builder for ${id}`);
  riverFront(b); flanks(b); dome(b); stageHouse(b); rear(b); lodge(b); northSide(b);
}

// ---------------------------------------------------------------------------------------------------------------------------------------------

/** Wrought-iron balcony railing along a front at depth o: rails, posts, bars and a row of scroll rings. */
function railing(f: Front, t0: number, t1: number, y: number, o: number) {
  const c: Col = 'green';
  f.box(t0, t1, y + 0.98, y + 1.05, o - 0.03, o + 0.03, c); f.box(t0, t1, y + 0.06, y + 0.11, o - 0.02, o + 0.02, c);
  const n = Math.max(1, Math.round((t1 - t0) / 0.9)), p = (t1 - t0) / n;
  for (let i = 0; i <= n; i++) f.box(t0 + i * p - 0.03, t0 + i * p + 0.03, y, y + 1.05, o - 0.03, o + 0.03, c);
  for (let i = 0; i < 2 * n; i++) {
    const t = t0 + (i + 0.5) * p / 2, ring = (r: number, cy: number) => Array.from({length: 8}, (_, k) => [t + r * Math.cos(k * Math.PI / 4), cy + r * Math.sin(k * Math.PI / 4)] as P2);
    for (const cy of [y + 0.33, y + 0.76]) f.face(ring(0.2, cy), [ring(0.155, cy).reverse()], o, c);
    f.patch(t + p / 4 - 0.018, t + p / 4 + 0.018, y + 0.1, y + 1.0, o, c);
  }
}

/** The mouldings shared by the front and the first metres of its sides. */
function cornices(f: Front, t0: number, t1: number, o = 0) {
  f.band(t0, t1, 12.15, 12.5, 0.12, 'stone', o); f.band(t0, t1, 12.5, 13.4, 0.08, 'stone', o);
  f.dentils(t0, t1, 13.42, 13.62, 0.36, 0.55, 0.3, 'stone', o);
  f.run([[o, 13.4], [o + 0.14, 13.4], [o + 0.14, 13.62], [o + 0.5, 13.66], [o + 0.6, 13.9], [o + 0.6, 13.98], [o, 14.12]], t0, t1, 'stone');
  f.band(t0, t1, 17.2, 17.42, 0.16, 'stone', o); f.band(t0, t1, 17.42, 18.34, 0.06, 'stone', o);
  f.run([[o, 18.34], [o + 0.2, 18.34], [o + 0.3, 18.5], [o + 0.72, 18.62], [o + 0.8, 18.98], [o + 0.8, EAVE], [o, EAVE]], t0, t1, 'stone');
}
/** Trailing ornament in the top frieze. */
function scrolls(f: Front, t0: number, t1: number, o: number) {
  const n = Math.max(2, Math.round((t1 - t0) / 0.72)), p = (t1 - t0) / n;
  for (let i = 0; i < n; i++) {
    const t = t0 + (i + 0.5) * p, y = 17.88 + (i % 2 ? 0.1 : -0.1), r = 0.23, ring = (q: number) => Array.from({length: 7}, (_, k) => [t + q * Math.cos(k * Math.PI * 2 / 7), y + q * Math.sin(k * Math.PI * 2 / 7)] as P2);
    f.face(ring(r), [ring(r - 0.09).reverse()], o + 0.04, 'ochre');
    f.face([[t + 0.1, y - 0.28], [t + p * 0.7, y - 0.05], [t + p * 0.55, y + 0.12]], [], o + 0.045, 'ochre');
  }
}
/** Pilaster over two storeys on its grey pedestal: carved foot, fluted shaft, leafy capital. */
function pilaster(f: Front, t: number, o = 0, w = 0.78) {
  const h = w / 2;
  f.box(t - h - 0.12, t + h + 0.12, 4.5, 5.72, o, o + 0.32, 'bronze'); f.box(t - h - 0.18, t + h + 0.18, 5.72, 5.9, o, o + 0.38, 'bronze');
  f.box(t - h, t + h, 5.9, 8.1, o, o + 0.2, 'stone'); f.slab(rect(t - h + 0.16, t + h - 0.16, 6.15, 7.85), o + 0.2, o + 0.25, 'ochre');
  f.disc(t, 7.45, 0.17, o + 0.3, 'stone', 7); f.face([[t - 0.06, 6.35], [t + 0.06, 6.35], [t + 0.17, 7.0], [t, 7.2], [t - 0.17, 7.0]], [], o + 0.3, 'stone');
  f.box(t - h - 0.07, t + h + 0.07, 8.1, 8.34, o, o + 0.27, 'stone');
  f.box(t - h + 0.03, t + h - 0.03, 8.34, 11.5, o, o + 0.17, 'stone');
  for (let k = 0; k < 4; k++) { const x = t - h + 0.12 + (w - 0.24) * (k + 0.5) / 4; f.box(x - 0.045, x + 0.045, 8.5, 11.35, o + 0.17, o + 0.23, 'pink'); }
  f.slab([[t - h + 0.03, 11.5], [t + h - 0.03, 11.5], [t + h + 0.12, 12.02], [t - h - 0.12, 12.02]], o, o + 0.28, 'stone'); f.box(t - h - 0.14, t + h + 0.14, 12.02, 12.15, o, o + 0.34, 'stone');
  for (const s of [-0.24, 0, 0.24]) f.face([[t + s - 0.09, 11.55], [t + s + 0.09, 11.55], [t + s + 0.12, 11.85], [t + s, 11.96], [t + s - 0.12, 11.85]], [], o + 0.33, 'ochre');
}
/** Short upper pilaster with a hanging garland. */
function upperPilaster(f: Front, t: number, o = 0, w = 0.74) {
  const h = w / 2;
  f.box(t - h - 0.06, t + h + 0.06, 14.1, 14.8, o, o + 0.24, 'stone'); f.box(t - h, t + h, 14.8, 17.0, o, o + 0.17, 'stone'); f.box(t - h - 0.08, t + h + 0.08, 16.98, 17.2, o, o + 0.26, 'stone');
  f.slab(rect(t - 0.17, t + 0.17, 15.0, 16.75), o + 0.17, o + 0.22, 'ochre'); f.disc(t, 16.35, 0.14, o + 0.27, 'stone', 6); f.disc(t, 15.75, 0.12, o + 0.27, 'stone', 6); f.disc(t, 15.25, 0.1, o + 0.27, 'stone', 6);
}
const WINDOW: Glazing = {frame: 'frame', depth: 0.26, lights: 2, bar: 0.1};
/** The three windows of one bay above the ground floor, `w` wide, with their sills, ears, brackets and pediment. */
function bayDress(f: Front, [door, mid, top]: Hole[], o = 0, lights = 2, segmental = false) {
  const g = {...WINDOW, lights}, {t, w} = door, h = w / 2;
  f.glaze(door, {...g, transoms: lights > 2 ? [6.75] : []}, o); f.glaze(mid, {...g, transoms: lights > 2 ? [10.9] : []}, o); f.glaze(top, g, o);
  f.surround(door, 'stone', 0.24, 0.07, o); f.surround(mid, 'stone', 0.24, 0.07, o); f.surround(top, 'stone', 0.2, 0.07, o);
  // first floor: entablature on brackets under a pediment
  for (const s of [-1, 1]) { f.box(t + s * (h + 0.34) - 0.1, t + s * (h + 0.34) + 0.1, 6.9, 7.72, o, o + 0.05, 'stone'); f.slab([[t + s * (h + 0.06) - 0.13, 7.72], [t + s * (h + 0.06) + 0.13, 7.72], [t + s * (h + 0.06) + 0.16, 8.22], [t + s * (h + 0.06) - 0.16, 8.22]], o, o + 0.26, 'stone'); }
  f.box(t - 0.38, t + 0.38, 7.84, 8.08, o, o + 0.08, 'ochre');
  const e = h + 0.42, rise = segmental ? 0.62 : 0.55, line: P2[] = segmental ? Array.from({length: 9}, (_, k) => { const u = -1 + k / 4; return [t - u * e, 8.42 + rise * (1 - u * u)] as P2; }) : [[t + e, 8.42], [t, 8.42 + rise], [t - e, 8.42]];
  f.box(t - e, t + e, 8.22, 8.42, o, o + 0.36, 'stone');
  f.slab([[t - e, 8.42], [t + e, 8.42], ...line.slice(1, -1)], o, o + 0.12, 'ochre');
  for (let i = 1; i < line.length; i++) { const [p, q] = [line[i - 1], line[i]]; f.slab([[q[0], q[1] - 0.02], [p[0], p[1] - 0.02], [p[0], p[1] + 0.14], [q[0], q[1] + 0.14]], o, o + 0.38, 'stone'); }
  if (segmental) { f.disc(t, 8.72, 0.2, o + 0.17, 'gold', 8); f.disc(t, 8.72, 0.11, o + 0.21, 'bronze', 8); } else f.disc(t, 8.62, 0.13, o + 0.17, 'stone', 7);
  // second floor sill on two brackets, third floor sill panel
  const sill = (y: number, k: number) => { f.box(t - h - k, t + h + k, y - 0.14, y, o, o + 0.24, 'stone'); };
  sill(mid.y0, 0.34); for (const s of [-1, 1]) f.box(t + s * (h + 0.1) - 0.13, t + s * (h + 0.1) + 0.13, mid.y0 - 0.42, mid.y0 - 0.14, o, o + 0.18, 'stone');
  sill(top.y0, 0.34); f.box(t - h, t + h, 14.72, top.y0 - 0.14, o, o + 0.07, 'stone'); for (const s of [-1, 0, 1]) f.box(t + s * h - 0.1, t + s * h + 0.1, 14.55, top.y0 - 0.14, o, o + 0.15, 'stone');
}

function riverFront(b: BuildingTools) {
  const F = new Front(b, [X0, FZ], [X1, FZ]), L = F.len, T0 = (x: number) => x - X0, C0 = T0(-0.54), C1 = T0(7.52), M = T0(MID), PO = 1.8;
  const mirror = (t: number) => 2 * M - t, bays = [-12.75, -9.2, -5.65, -2.1].map(T0), piers = [-14.5, -10.97, -7.42, -3.87].map(T0);
  for (const right of [false, true]) {
    const x = (t: number) => (right ? mirror(t) : t), lo = right ? C1 : 0, hi = right ? L : C0;
    const arches = bays.map(t => round(x(t), 1.86, 0.12, 3.42)), win = bays.map(t => [flatHole(x(t), 1.5, 4.62, 7.45), flatHole(x(t), 1.5, 9.55, 11.4), flatHole(x(t), 1.45, 15.2, 16.55)]);
    // ground floor of grey rusticated stucco with round-headed black doors
    F.wall(rect(lo, hi, 0, 4.2), arches, 'bronze', 0.1, 0.34);
    F.wall(rect(lo, hi, 4.2, EAVE), win.flat(), 'pink', 0, 0.26);
    for (const h of arches) {
      F.glaze(h, {frame: 'dark', depth: 0.44, lights: 2, transoms: [2.45], bar: 0.13}, 0.1); F.face(rect(h.t - 0.93, h.t + 0.93, 0.12, 0.85), [], -0.24, 'dark');
      F.surround(h, 'bronze', 0.2, 0.05, 0.1);
      // a carved head on the keystone
      F.slab([[h.t - 0.15, 3.4], [h.t + 0.15, 3.4], [h.t + 0.27, 4.12], [h.t - 0.27, 4.12]], 0.1, 0.34, 'ochre'); F.slab([[h.t - 0.12, 3.52], [h.t + 0.12, 3.52], [h.t + 0.17, 3.8], [h.t + 0.1, 4.0], [h.t - 0.1, 4.0], [h.t - 0.17, 3.8]], 0.34, 0.42, 'stone');
      // voussoir joints beside the arch
      for (const s of [-1, 1]) for (const a of [0.45, 0.85, 1.25]) { const r0 = 1.2, r1 = 1.62, u = Math.sin(a), v = Math.cos(a), p: P2 = [h.t + s * r0 * u, 2.49 + r0 * v], q: P2 = [h.t + s * r1 * u, 2.49 + r1 * v], nx = v * 0.025, ny = -s * u * 0.025; if (q[1] > 4.1) continue; F.face([[p[0] - nx, p[1] - ny], [p[0] + nx, p[1] + ny], [q[0] + nx, q[1] + ny], [q[0] - nx, q[1] - ny]].sort((m, n) => Math.atan2(m[1] - (p[1] + q[1]) / 2, m[0] - (p[0] + q[0]) / 2) - Math.atan2(n[1] - (p[1] + q[1]) / 2, n[0] - (p[0] + q[0]) / 2)) as P2[], [], 0.13, 'green'); }
    }
    const pier = (t: number, w: number) => { for (let y = 0.55; y < 2.6; y += 0.42) F.box(t - w / 2, t + w / 2, y, y + 0.35, 0.1, 0.16, 'bronze'); F.box(t - w / 2 - 0.04, t + w / 2 + 0.04, 0, 0.5, 0.1, 0.24, 'concrete'); };
    piers.forEach((t, i) => {
      const w = i ? 1.2 : 0.85; pier(x(t), w);
      if (i) { F.slab(rect(x(t) - 0.5, x(t) + 0.5, 1.15, 2.95), 0.1, 0.24, 'gold'); F.slab(rect(x(t) - 0.38, x(t) + 0.38, 1.27, 2.62), 0.24, 0.29, i % 2 ? 'paintBlack' : 'red'); strokeLetters(F, 'CARRE', x(t), 2.78, 0.29, 0.17, 'red', 0.8, 0.11); }
      for (const s of i ? [-1, 1] : [1]) { const u = x(t) + s * 0.27; F.slab([[u - 0.12, 3.2], [u + 0.12, 3.2], [u + 0.15, 3.5], [u + 0.18, 4.12], [u - 0.18, 4.12], [u - 0.15, 3.5]], 0.1, 0.42, 'ochre'); F.box(u - 0.17, u + 0.17, 3.86, 4.12, 0.1, 0.8, 'ochre'); F.slab([[u - 0.09, 3.42], [u + 0.09, 3.42], [u + 0.12, 3.66], [u, 3.82], [u - 0.12, 3.66]], 0.42, 0.5, 'stone'); }
      pilaster(F, x(t)); upperPilaster(F, x(t));
    });
    win.forEach(h => bayDress(F, h));
    cornices(F, lo, hi); scrolls(F, lo + 0.2, hi - 0.2, 0.06);
    strokeLetters(F, 'KONINKLIJK', x(bays[right ? 3 : 0]) + (right ? 1.75 : 0.75), 12.95, 0.13, 0.52, 'ochre', 5.4, 0.1); strokeLetters(F, 'THEATER', x(bays[right ? 1 : 2]) + (right ? 1.4 : 1.9), 12.95, 0.13, 0.52, 'ochre', 4.2, 0.1);
    // balcony along the first floor
    F.box(lo - (right ? 0 : 0.1), hi + (right ? 0.1 : 0), 4.12, 4.34, 0, 0.98, 'bronze'); F.box(lo - (right ? 0 : 0.14), hi + (right ? 0.14 : 0), 4.34, 4.5, 0, 1.08, 'concrete');
    railing(F, lo + (right ? 0.05 : 0), hi - (right ? 0 : 0.05), 4.5, 0.98);
  }

  // --- the portal -------------------------------------------------------------------------------------------------------------------------------
  const P = PO, west = new Front(b, F.at(C0, 0), F.at(C0, P)), east = new Front(b, F.at(C1, P), F.at(C1, 0)), door = flatHole(M, 4.3, 0.05, 3.45);
  F.wall(rect(C0, C1, 0, 4.5), [door], 'bronze', P, 0.35); for (const f of [west, east]) { f.face(rect(0, P, 0, 4.5), [], 0, 'bronze'); f.box(0, P, 0, 0.5, 0, 0.1, 'concrete'); }
  // entrance hall: brass revolving door between glass
  const V = -0.6; F.patch(M - 2.15, M + 2.15, 0.05, 3.45, V, 'bronze'); F.quad([M - 2.15, 0.05, V], [M - 2.15, 0.05, P - 0.35], [M - 2.15, 3.45, P - 0.35], [M - 2.15, 3.45, V], 'bronze'); F.quad([M + 2.15, 0.05, P - 0.35], [M + 2.15, 0.05, V], [M + 2.15, 3.45, V], [M + 2.15, 3.45, P - 0.35], 'bronze'); F.quad([M - 2.15, 3.45, P - 0.35], [M + 2.15, 3.45, P - 0.35], [M + 2.15, 3.45, V], [M - 2.15, 3.45, V], 'concrete'); F.quad([M - 2.15, 0.05, V], [M + 2.15, 0.05, V], [M + 2.15, 0.05, P], [M - 2.15, 0.05, P], 'concrete');
  F.put(new T.CylinderGeometry(1.25, 1.25, 0.42, 14, 1, true).translate(M, 2.66, P - 1.6), 'gold'); F.put(new T.CylinderGeometry(1.18, 1.18, 2.4, 14, 1, true).translate(M, 1.25, P - 1.6), 'glass'); F.put(new T.CircleGeometry(1.25, 14).rotateX(-Math.PI / 2).translate(M, 2.87, P - 1.6), 'gold');
  for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + Math.PI * k / 6; F.box(M + 1.2 * Math.sin(a) - 0.04, M + 1.2 * Math.sin(a) + 0.04, 0.05, 2.45, P - 1.6 + 1.2 * Math.cos(a) - 0.04, P - 1.6 + 1.2 * Math.cos(a) + 0.04, 'gold'); }
  strokeLetters(F, 'CARRE', M, 2.66, P - 0.3, 0.26, 'red', 1.3, 0.1);
  for (const s of [-1, 1]) {
    const t = M + s * 3.09; F.box(t - 0.94, t + 0.94, 0, 0.5, P, P + 0.12, 'concrete');
    F.slab(rect(t - 0.72, t + 0.72, 0.7, 3.2), P, P + 0.08, 'concrete'); F.slab(outline(round(t, 1.1, 3.2, 3.8)), P, P + 0.08, 'concrete'); F.slab(rect(t - 0.55, t + 0.55, 0.85, 3.0), P + 0.08, P + 0.2, 'gold'); F.slab(rect(t - 0.42, t + 0.42, 0.98, 2.55), P + 0.2, P + 0.25, s < 0 ? 'red' : 'paintBlack'); strokeLetters(F, 'CARRE', t, 2.78, P + 0.25, 0.22, 'red', 0.95, 0.11);
  }
  // iron and glass canopy on brackets
  const c0 = C0 - 0.35, c1 = C1 + 0.35; F.quad([c0, 3.86, P + 2.0], [c1, 3.86, P + 2.0], [c1, 4.24, P + 0.02], [c0, 4.24, P + 0.02], 'canopyGlass'); F.quad([c0, 4.16, P + 0.02], [c1, 4.16, P + 0.02], [c1, 3.78, P + 2.0], [c0, 3.78, P + 2.0], 'green'); F.box(c0, c1, 3.66, 3.88, P + 1.96, P + 2.06, 'green');
  for (let i = 0; i <= 8; i++) { const t = c0 + 0.04 + (c1 - c0 - 0.08) * i / 8; F.quad([t - 0.04, 3.9, P + 2.0], [t + 0.04, 3.9, P + 2.0], [t + 0.04, 4.28, P + 0.02], [t - 0.04, 4.28, P + 0.02], 'green'); }
  for (let i = 0; i < 26; i++) F.box(c0 + 0.2 + i * (c1 - c0 - 0.4) / 25 - 0.03, c0 + 0.2 + i * (c1 - c0 - 0.4) / 25 + 0.03, 3.59, 3.66, P + 1.98, P + 2.04, 'gold');
  // loggia floor and the wall behind the columns
  F.box(C0 - 0.1, C1 + 0.1, 4.12, 4.34, P, P + 0.28, 'bronze'); F.box(C0 - 0.14, C1 + 0.14, 4.34, 4.5, P, P + 0.38, 'concrete'); F.quad([C0, 4.5, P], [C1, 4.5, P], [C1, 4.5, 0], [C0, 4.5, 0], 'concrete');
  const back = [flatHole(M, 2.75, 4.6, 7.45), flatHole(M, 2.75, 9.55, 11.4)], top = flatHole(M, 2.6, 15.2, 16.6);
  F.wall(rect(C0, C1, 4.5, 14.1), back, 'pink', 0, 0.26);
  const P3 = P - 0.12; F.wall(rect(C0, C1, 14.1, EAVE), [top], 'pink', P3, 0.26);
  F.glaze(back[0], {...WINDOW, lights: 4, transoms: [6.75]}); F.glaze(back[1], {...WINDOW, lights: 4, transoms: [10.95]}); for (const h of back) F.surround(h, 'stone', 0.24, 0.07);
  F.box(M - 1.85, M + 1.85, 8.22, 8.42, 0, 0.36, 'stone'); { const arc = Array.from({length: 11}, (_, k) => { const u = 1 - k / 5; return [M + u * 1.85, 8.42 + 0.7 * (1 - u * u)] as P2; }); F.slab([[M - 1.85, 8.42], [M + 1.85, 8.42], ...arc.slice(1, -1)], 0, 0.14, 'ochre'); for (let i = 1; i < arc.length; i++) F.slab([[arc[i][0], arc[i][1]], arc[i - 1], [arc[i - 1][0], arc[i - 1][1] + 0.15], [arc[i][0], arc[i][1] + 0.15]], 0, 0.4, 'stone'); F.disc(M, 8.75, 0.22, 0.19, 'gold', 10); }
  for (const s of [-1, 1]) F.box(M + s * 1.5 - 0.15, M + s * 1.5 + 0.15, 7.72, 8.22, 0, 0.26, 'stone'); F.box(M - 1.75, M + 1.75, 9.41, 9.55, 0, 0.24, 'stone');
  F.glaze(top, {...WINDOW, lights: 4}, P3); F.surround(top, 'stone', 0.22, 0.07, P3); F.box(M - 1.7, M + 1.7, 15.06, 15.2, P3, P3 + 0.24, 'stone'); F.box(M - 1.3, M + 1.3, 14.6, 15.06, P3, P3 + 0.07, 'stone'); for (let i = 0; i < 5; i++) F.box(M - 1.4 + i * 0.7 - 0.1, M - 1.4 + i * 0.7 + 0.1, 14.55, 15.06, P3, P3 + 0.15, 'stone');
  for (const s of [-1, 1]) {
    const e = M + s * 4.03, p0 = Math.min(e, e - s * 2.0), p1 = p0 + 2.0;
    // grey pedestal carrying two columns
    F.box(p0, p1, 4.5, 5.1, 0, P + 0.2, 'concrete'); F.box(p0 + 0.03, p1 - 0.03, 5.1, 5.8, 0, P + 0.17, 'bronze'); F.box(p0 - 0.06, p1 + 0.06, 5.8, 5.98, 0, P + 0.26, 'bronze');
    for (const k of [0.5, 1.5]) {
      const t = e - s * k, o = P - 0.38, cyl = (r0: number, r1: number, y0: number, y1: number, c: Col, seg = 12) => F.put(new T.CylinderGeometry(r1, r0, y1 - y0, seg, 1, true).translate(t, (y0 + y1) / 2, o), c);
      F.box(t - 0.48, t + 0.48, 5.98, 6.14, o - 0.48, o + 0.48, 'stone'); cyl(0.45, 0.4, 6.14, 6.36, 'stone');
      cyl(0.36, 0.39, 6.36, 8.05, 'stone'); cyl(0.45, 0.45, 8.05, 8.25, 'stone'); F.put(new T.RingGeometry(0.3, 0.45, 12).rotateX(-Math.PI / 2).translate(t, 8.25, o), 'stone');
      for (let q = 0; q < 14; q++) { const a = (q % 7) * Math.PI * 2 / 7 + (q < 7 ? 0 : 0.45), g = new T.OctahedronGeometry(0.19).scale(1, q < 7 ? 1.7 : 1.3, 0.45).rotateY(a).translate(t + 0.365 * Math.sin(a), q < 7 ? 6.85 : 7.55, o + 0.365 * Math.cos(a)); F.put(g, 'ochre'); }
      cyl(0.34, 0.29, 8.25, 11.45, 'stone', 14); for (let q = 0; q < 10; q++) { const a = q * Math.PI / 5; F.put(new T.BoxGeometry(0.07, 3.0, 0.05).rotateY(a).translate(t + 0.325 * Math.sin(a), 9.86, o + 0.325 * Math.cos(a)), 'pink'); }
      cyl(0.3, 0.46, 11.45, 12.0, 'ochre', 8); F.box(t - 0.46, t + 0.46, 12.0, 12.15, o - 0.46, o + 0.46, 'stone');
      // answering pilaster on the wall
      F.box(t - 0.3, t + 0.3, 5.98, 12.15, 0, 0.12, 'stone');
    }
    for (const k of [0.45, 1.6]) upperPilaster(F, e - s * k, P3, 0.66);
    // winged lions stand on the corners of the entablature
    { const c = e - s * 0.95; for (const k of [-1, 1]) { const wing: P2[] = [[c + k * 0.12, 12.75], [c + k * 0.62, 13.1], [c + k * 0.78, 13.42], [c + k * 0.4, 13.36], [c + k * 0.1, 13.2]]; F.slab(k > 0 ? wing : [...wing].reverse(), P + 0.1, P + 0.24, 'copper'); }
      F.slab([[c - 0.2, 12.45], [c + 0.2, 12.45], [c + 0.24, 12.95], [c + 0.14, 13.3], [c - 0.14, 13.3], [c - 0.24, 12.95]], P + 0.1, P + 0.42, 'copper'); }
  }
  railing(F, C0 + 2.0, C1 - 2.0, 4.5, P + 0.16);
  // entablature over the columns, its ceiling and ends
  const lintel = (f: Front, t0: number, t1: number, o: number) => { f.face(rect(t0, t1, 12.15, 14.1), [], o, 'stone'); cornices(f, t0, t1, o); };
  lintel(F, C0, C1, P); F.quad([C0, 12.15, 0], [C0, 12.15, P], [C1, 12.15, P], [C1, 12.15, 0], 'pink');
  F.quad([C0, 14.1, P + 0.02], [C1, 14.1, P + 0.02], [C1, 14.1, P3], [C0, 14.1, P3], 'stone');
  for (const f of [west, east]) { f.face(rect(0, P, 12.15, EAVE), [], 0, 'stone'); const a = f === west ? 0.55 : 0, z = f === west ? P + 0.1 : P - 0.55; f.band(a, z, 12.5, 13.4, 0.08, 'stone'); f.run([[0, 13.4], [0.14, 13.4], [0.5, 13.66], [0.6, 13.98], [0, 14.12]], f === west ? 0 : -0.5, f === west ? P + 0.5 : P, 'stone'); f.run([[0, 18.34], [0.2, 18.34], [0.72, 18.62], [0.8, EAVE], [0, EAVE]], f === west ? 0 : -0.72, f === west ? P + 0.72 : P, 'stone'); f.box(0, P, 16.98, 17.42, 0, 0.14, 'stone'); }
  strokeLetters(F, 'CARRE', M, 12.95, P + 0.13, 0.56, 'ochre', 3.4, 0.1); { const e = M + 1.36; F.slab([[e - 0.12, 13.28], [e + 0.02, 13.28], [e + 0.14, 13.42], [e + 0.02, 13.42]], P + 0.08, P + 0.13, 'ochre'); }
  scrolls(F, C0 + 0.15, C1 - 0.15, P + 0.06); F.slab([[M - 0.75, 17.6], [M + 0.75, 17.6], [M + 0.75, 18.2], [M - 0.75, 18.2]], P + 0.06, P + 0.16, 'copper'); strokeLetters(F, '&', M, 17.9, P + 0.21, 0.32, 'gold', 0.6, 0.1);
  // pediment with the crowned red coat of arms
  const a0 = C0 - 0.8, a1 = C1 + 0.8, apex = 22.3, sl = (apex - EAVE - 0.35) / (M - a0), y = (t: number) => EAVE + (t < M ? t - a0 : a1 - t) * sl;
  F.face([[a0 + 0.3, EAVE], [a1 - 0.3, EAVE], [M, y(M)]], [], P + 0.1, 'stone'); F.slab([[a0 + 1.7, EAVE + 0.22], [a1 - 1.7, EAVE + 0.22], [M, y(M) - 0.36]], P + 0.1, P + 0.15, 'copper');
  for (const s of [-1, 1]) { const e = s < 0 ? a0 : a1, r: P2[] = [[e, EAVE], [M, y(M)], [M, y(M) + 0.35], [e, EAVE + 0.35]]; F.slab(s < 0 ? r : [...r].reverse(), P - 0.4, P + 0.9, 'stone'); const q: P2[] = [[e + (M - e) * 0.1, EAVE + 0.02], [M, y(M) - 0.3], [M, y(M)], [e, EAVE + 0.02]]; F.slab(s < 0 ? q : [...q].reverse(), P + 0.1, P + 0.45, 'stone'); }
  F.slab([[M, 19.55], [M + 0.5, 19.95], [M + 0.55, 20.6], [M, 20.75], [M - 0.55, 20.6], [M - 0.5, 19.95]], P + 0.15, P + 0.36, 'red'); F.slab([[M - 0.1, 19.72], [M + 0.1, 19.72], [M + 0.1, 20.55], [M - 0.1, 20.55]], P + 0.36, P + 0.41, 'paintBlack'); F.slab([[M - 0.34, 20.78], [M + 0.34, 20.78], [M + 0.44, 21.2], [M + 0.2, 21.08], [M, 21.36], [M - 0.2, 21.08], [M - 0.44, 21.2]], P + 0.15, P + 0.36, 'gold');
  for (const s of [-1, 1]) for (const [k, yy, r] of [[1.0, 19.95, 0.34], [1.6, 19.75, 0.27], [2.15, 19.6, 0.2], [0.85, 20.45, 0.2]]) F.slab(Array.from({length: 7}, (_, i) => [M + s * k + r * Math.cos(i * Math.PI * 2 / 7), yy + r * Math.sin(i * Math.PI * 2 / 7)] as P2), P + 0.15, P + 0.26, 'stone');
  // the pediment's little saddle roof runs back into the dome
  for (const s of [-1, 1]) { const e = s < 0 ? a0 : a1, f0 = F.at(e, P - 0.39), f1 = F.at(M, P - 0.39), k0 = F.at(e, -1.2), k1 = F.at(M, -5.2); roof(b, [[f0[0], EAVE + 0.36, f0[1]], [f1[0], apex + 0.01, f1[1]], [k1[0], apex + 0.01, k1[1]], [k0[0], EAVE + 0.36, k0[1]]], 'slate'); }
  F.quad([C0, EAVE, 0], [C0, EAVE, P], [C1, EAVE, P], [C1, EAVE, 0], 'stone');
}

/** The cream sides of the circus building: the front's cornices turn the corner and run on plain. */
function flanks(b: BuildingTools) {
  for (const north of [true, false]) {
    const f = north ? new Front(b, [X0, BZ], [X0, FZ]) : new Front(b, [X1, FZ], [X1, BZ]), L = f.len, t = (z: number) => (north ? z - BZ : FZ - z);
    const zs = [28.2, 24.65, 21.1, 17.55, 14.0, 10.45, 6.9, 3.35, -0.2], holes: Hole[] = [];
    for (const z of zs) {
      if (z > 16 || !north) holes.push(flatHole(t(z), 1.4, 5.0, 7.45));
      if (z > 6 || !north) holes.push(flatHole(t(z), 1.4, 9.55, 11.4)); else if (z > -1) holes.push(flatHole(t(z), 1.4, 9.75, 11.4));
      holes.push(flatHole(t(z), 1.4, 15.2, 16.55));
    }
    f.wall(rect(0, L, 0, EAVE), holes, 'pink', 0, 0.26);
    for (const h of holes) { f.glaze(h, WINDOW); f.surround(h, 'stone', 0.2, 0.06); f.box(h.t - 1.0, h.t + 1.0, h.y0 - 0.14, h.y0, 0, 0.2, 'stone'); }
    f.box(0, L, 0, 4.2, 0, 0.06, 'bronze'); f.box(0, L, 4.12, 4.5, 0, 0.2, 'concrete');
    const o0 = north ? 0 : -0.6, o1 = north ? L + 0.6 : L; f.band(0, L, 12.5, 13.4, 0.08, 'stone'); f.run([[0, 13.4], [0.14, 13.4], [0.14, 13.62], [0.5, 13.66], [0.6, 13.98], [0, 14.12]], o0, o1, 'stone');
    f.band(0, L, 17.2, 17.42, 0.12, 'stone'); f.band(0, L, 17.42, 18.34, 0.06, 'stone'); f.run([[0, 18.34], [0.2, 18.34], [0.3, 18.5], [0.72, 18.62], [0.8, 18.98], [0.8, EAVE], [0, EAVE]], north ? 0 : -0.8, north ? L + 0.8 : L, 'stone');
  }
}

/** The zinc cloister dome with its standing seams, the roof lights beside the pediment and the lantern with the red name. */
function dome(b: BuildingTools) {
  const N = 9, y = (t: number) => EAVE + 0.02 + 9.55 * Math.sin(t * Math.PI / 2), e = 0.72;
  const x0 = (t: number) => X0 - e + (8.6 + e) * t, x1 = (t: number) => X1 + e - (8.6 + e) * t, zf = (t: number) => FZ + e - (15 + e) * t, zb = (t: number) => BZ + 9.5 * t, G0 = -4.7, G1 = 11.7;
  const quad = (p: number[], q: number[], r: number[], s: number[], c: Col) => roof(b, [p, q, r, s] as [number, number, number][], c);
  for (let i = 0; i < N; i++) {
    const a = i / N, c = (i + 1) / N, ya = y(a), yc = y(c), lit = i >= 1 && i <= 4;
    if (lit) { quad([x0(a), ya, zf(a)], [G0, ya, zf(a)], [G0, yc, zf(c)], [x0(c), yc, zf(c)], 'slate'); quad([G1, ya, zf(a)], [x1(a), ya, zf(a)], [x1(c), yc, zf(c)], [G1, yc, zf(c)], 'slate'); quad([G0, ya, zf(a)], [G1, ya, zf(a)], [G1, yc, zf(c)], [G0, yc, zf(c)], 'blue'); }
    else quad([x0(a), ya, zf(a)], [x1(a), ya, zf(a)], [x1(c), yc, zf(c)], [x0(c), yc, zf(c)], 'slate');
    quad([x0(a), ya, zb(a)], [x0(a), ya, zf(a)], [x0(c), yc, zf(c)], [x0(c), yc, zb(c)], 'slate'); quad([x1(a), ya, zb(a)], [x1(a), ya, zf(a)], [x1(c), yc, zf(c)], [x1(c), yc, zb(c)], 'slate');
    quad([x0(a), ya, zb(a)], [x1(a), ya, zb(a)], [x1(c), yc, zb(c)], [x0(c), yc, zb(c)], 'slate');
    // seams: thin ridges standing on the zinc
    const h = 0.09, w = 0.035, ridge = (p: number[], q: number[], ax: 0 | 2, col: Col) => { const s = (v: number[], d: number, up: number) => { const r = [...v]; r[ax] += d; r[1] += up; return r; }; quad(s(p, -w, 0), s(p, 0, h), s(q, 0, h), s(q, -w, 0), col); quad(s(p, 0, h), s(p, w, 0), s(q, w, 0), s(q, 0, h), col); };
    for (let x = X0 + 0.6; x < X1; x += 1.2) if (x > x0(c) && x < x1(c)) ridge([x, ya, zf(a)], [x, yc, zf(c)], 0, lit && x > G0 && x < G1 ? 'white' : 'copper');
    for (let z = BZ + 1; z < FZ; z += 1.2) if (z > zb(c) && z < zf(c)) { ridge([x0(a), ya, z], [x0(c), yc, z], 2, 'copper'); ridge([x1(a), ya, z], [x1(c), yc, z], 2, 'copper'); }
    if (lit) quad([G0, ya + 0.02, zf(a) + 0.01], [G1, ya + 0.02, zf(a) + 0.01], [G1, ya + 0.09, zf(a) - 0.06], [G0, ya + 0.09, zf(a) - 0.06], 'copper');
  }
  roof(b, [[x0(1), y(1), zb(1)], [x1(1), y(1), zb(1)], [x1(1), y(1), zf(1)], [x0(1), y(1), zf(1)]], 'slate');
  roof(b, [[X0 - 0.78, EAVE + 0.01, BZ], [X1 + 0.78, EAVE + 0.01, BZ], [X1 + 0.78, EAVE + 0.01, FZ + 0.78], [X0 - 0.78, EAVE + 0.01, FZ + 0.78]], 'stone');
  // lantern: louvred box, low pyramid roof, CARRÉ in red on every side
  const l0 = -1.6, l1 = 8.6, k0 = 1.4, k1 = 8.0, top = 31.0, c: P2[] = [[l0, k1], [l1, k1], [l1, k0], [l0, k0]];
  c.forEach((p, i) => {
    const q = c[(i + 1) % 4], f = new Front(b, p, q); f.face(rect(0, f.len, 28.5, top), [], 0, 'copper'); for (let k = 0; k < 6; k++) f.box(0, f.len, 28.75 + k * 0.36, 28.87 + k * 0.36, 0, 0.05, 'concrete');
    strokeLetters(f, 'CARRE', f.len / 2, 29.75, 0.12, 1.55, 'red', f.len - 0.9, 0.1); const e2 = f.len / 2 + (Math.min(0.95 * 1.55, (f.len - 0.9) / 5)) * 2; f.face([[e2 - 0.15, 30.6], [e2 + 0.1, 30.6], [e2 + 0.32, 30.85], [e2 + 0.08, 30.85]], [], 0.12, 'red');
    f.box(-0.3, f.len + 0.3, top, top + 0.2, -0.3, 0.3, 'concrete');
  });
  const m = [(l0 + l1) / 2, 32.55, (k0 + k1) / 2]; c.forEach((p, i) => { const q = c[(i + 1) % 4], g = (v: P2) => [v[0] + (v[0] < m[0] ? -0.3 : 0.3), top + 0.2, v[1] + (v[1] < m[2] ? -0.3 : 0.3)]; roof(b, [g(p), g(q), m] as [number, number, number][], 'slate'); });
}

// --- the stage house of 1993 -------------------------------------------------------------------------------------------------------------------

const RZ = -28, SX = 22.35, NX = -16.75, SZ = -22, KZ = -23.9,  BRICK = 18, GLASS = 22.5, STAGE = 28.6;

/** Curtain wall: glass set back in one thin-edged hole, bars across it. */
function curtain(f: Front, t0: number, t1: number, y0: number, y1: number, lights: number, rows: number, frame: Col = 'copper', glass: Col = 'blue', edge = 0.08) {
  const h = flatHole((t0 + t1) / 2, t1 - t0 - 2 * edge, y0 + edge, y1 - edge); f.wall(rect(t0, t1, y0, y1), [h], frame, 0, 0.12);
  f.glaze(h, {frame, glass, depth: 0.12, lights, bar: 0.06, transoms: Array.from({length: rows - 1}, (_, i) => y0 + (y1 - y0) * (i + 1) / rows)});
}
/** Joints of the grey cladding panels. */
function joints(f: Front, t0: number, t1: number, y0: number, y1: number, dt: number, dy: number) {
  for (let y = y0 + dy; y < y1 - 0.3; y += dy) f.patch(t0, t1, y - 0.02, y + 0.02, 0.05, 'bronze');
  const n = Math.round((t1 - t0) / dt); for (let i = 1; i < n; i++) f.patch(t0 + (t1 - t0) * i / n - 0.02, t0 + (t1 - t0) * i / n + 0.02, y0, y1, 0.05, 'bronze');
}

function stageHouse(b: BuildingTools) {
  const S = new Front(b, [SX, BZ], [SX, RZ]), t = (z: number) => BZ - z, L = S.len, gb0 = t(-22.1), gb1 = t(-23.7);
  // south side: brick below, glass between six concrete fins above
  const doors = [flatHole(t(-11.35), 3.0, 0.1, 5.2), flatHole(t(-15.2), 3.05, 0.1, 5.2)], small = flatHole(t(-7.85), 1.2, 0.05, 2.35);
  S.wall(rect(0, gb0, 0, 13.4), [...doors, small], 'greyBrick', 0, 0.3); S.face(outline(small), [], -0.3, 'bronze'); S.box(small.t - 0.02, small.t + 0.02, 0.05, 2.35, -0.3, -0.26, 'green');
  for (const d of doors) {
    S.face(outline(d), [], -0.3, 'bronze'); for (let k = 1; k < 6; k++) S.box(d.t - 1.5, d.t + 1.5, 0.1 + k * 0.85 - 0.02, 0.1 + k * 0.85 + 0.02, -0.3, -0.26, 'green');
    for (const s of [-1, 1]) S.box(d.t + s * 1.66 - 0.14, d.t + s * 1.66 + 0.14, 0, 5.2, 0, 0.5, 'copper'); S.box(d.t - 1.8, d.t + 1.8, 5.2, 5.6, 0, 0.7, 'copper'); S.box(d.t - 0.35, d.t + 0.35, 5.12, 5.2, 0.2, 0.5, 'white');
  }
  S.patch(gb0, gb1, 0, 7.8, 0, 'greyBrick'); curtain(S, gb0, gb1, 7.8, 21.5, 6, 34, 'copper', 'canopyGlass', 0.06);
  S.face(rect(gb1, L, 0, BRICK), [], 0, 'greyBrick'); S.band(gb1, L, 13.9, 13.98, 0.05, 'greyBrick'); curtain(S, t(KZ), L, BRICK, GLASS, 5, 4); S.patch(gb1, t(KZ), BRICK, 21.5, 0, 'copper');
  const fins = [-5.0, -8.45, -11.75, -15.05, -18.35, -21.65].map(t);
  S.patch(0, fins[0] - 0.25, 13.4, STAGE, 0, 'copper'); S.patch(fins[5] + 0.25, t(SZ), 13.4, STAGE, 0, 'copper');
  for (let i = 0; i < 5; i++) curtain(S, fins[i] + 0.2, fins[i + 1] - 0.2, 13.4, STAGE, 4, 13);
  for (const p of fins) { S.box(p - 0.25, p + 0.25, 7.3, 29.4, 0, 1.15, 'concrete'); for (let y = 9; y < 29; y += 1.75) S.box(p - 0.265, p + 0.265, y, y + 0.04, 0, 1.165, 'copper'); S.box(p - 0.25, p + 0.25, STAGE, 29.4, -1.2, 0, 'concrete'); }
  // the tower above the lower roofs
  const E = new Front(b, [SX, SZ], [NX + 0.2, SZ]), N = new Front(b, [NX + 0.2, SZ], [NX + 0.2, BZ]), W = new Front(b, [NX + 0.2, BZ], [SX, BZ]);
  for (const [f, y0] of [[E, 21.4], [N, 21.0], [W, 19]] as const) { f.face(rect(0, f.len, y0, STAGE), [], 0, 'copper'); f.box(0, f.len, STAGE - 0.25, STAGE - 0.04, 0, 0.1, 'concrete'); }
  joints(E, 0, E.len, 21.4, STAGE - 0.3, 2.2, 1.75); joints(N, 0, N.len, 21.4, STAGE - 0.3, 2.2, 1.75);
  roof(b, [[NX + 0.2, STAGE, SZ], [SX, STAGE, SZ], [SX, STAGE, BZ], [NX + 0.2, STAGE, BZ]], 'slate');
  roof(b, [[NX, 21.5, KZ], [SX, 21.5, KZ], [SX, 21.5, SZ], [NX, 21.5, SZ]], 'slate');
}

function rear(b: BuildingTools) {
  const R = new Front(b, [SX, RZ], [NX, RZ]), bayT = (i: number) => i * 5.745, W = 4.63, D = 3.2, IN = -D;
  // red brick wall behind the piers, its small louvred windows, and the ceiling over the water
  const wins: Hole[] = []; for (let i = 0; i < 7; i++) for (const s of i === 0 || i === 6 ? [0] : [-0.56, 0.56]) wins.push(flatHole(bayT(i) + W / 2 + s, 0.78, 0.75, 2.3));
  R.wall(rect(0, R.len, 0, 5.5), wins, 'brick', IN, 0.16);
  for (const h of wins) { R.glaze(h, {frame: 'bronze', depth: 0.16, lights: 1, transoms: [1.72, 1.95, 2.1], bar: 0.09}, IN); }
  R.quad([0, 5.5, IN], [0, 5.5, 0], [R.len, 5.5, 0], [R.len, 5.5, IN], 'concrete');
  for (let i = 0; i < 7; i++) {
    const t0 = bayT(i), t1 = i === 6 ? R.len : t0 + W, end = i === 0 || i === 6, gate = flatHole((t0 + t1) / 2, t1 - t0 - 1.3, 0, end ? 2.9 : 4.9);
    // panel on two piers, a soldier course over the opening
    R.wall([[t0, 0], [t1, 0], [t1, BRICK], [t0, BRICK]], [gate], 'greyBrick', 0, 0.65); R.box(t0 + 0.65, t1 - 0.65, gate.y1, gate.y1 + 0.28, 0, 0.04, 'greyBrick');
    R.patch(t0, t1, 7.75, 7.8, 0.04, 'bronze'); R.patch(t0, t1, 12.85, 12.9, 0.04, 'bronze');
    if (i === 3 || i === 4) for (const yy of i === 3 ? [7.0, 9.9] : [7.0]) { R.slab(rect(t0 + 0.35, t0 + 0.95, yy, yy + 0.85), 0, 0.05, 'bronze'); R.face(rect(t0 + 0.43, t0 + 0.87, yy + 0.08, yy + 0.77), [], 0.09, 'paintBlack'); }
    // backs of the piers and panel above the ceiling
    for (const [a, c] of [[t0, t0 + 0.65], [t1 - 0.65, t1]]) R.quad([c, 0, -0.65], [a, 0, -0.65], [a, 5.5, -0.65], [c, 5.5, -0.65], 'greyBrick');
    curtain(R, t0, t1, BRICK, GLASS, 5, 4);
    R.quad([t0, GLASS, 0], [t1, GLASS, 0], [t1, GLASS, RZ - KZ], [t0, GLASS, RZ - KZ], 'slate');
    for (const [tt, left] of [[t0, true], [t1, false]] as const) {
      if ((left && i === 0) || (!left && i === 6)) continue;
      const f = left ? new Front(b, R.at(tt, -1.05), R.at(tt, 0)) : new Front(b, R.at(tt, 0), R.at(tt, -1.05));
      f.face(rect(0, 1.05, 5.5, BRICK), [], 0, 'greyBrick'); f.face(rect(left ? 0.4 : 0, left ? 1.05 : 0.65, 0, 5.5), [], 0, 'greyBrick'); curtain(f, 0, 1.05, BRICK, GLASS, 1, 4);
      const g = left ? new Front(b, R.at(tt, RZ - KZ), R.at(tt, -1.05)) : new Front(b, R.at(tt, -1.05), R.at(tt, RZ - KZ)); g.face(rect(0, g.len, 21.4, GLASS), [], 0, 'copper');
    }
    // the narrow glazed strip in the slot between two panels
    if (i < 6) {
      const s = new Front(b, R.at(t1, -1.05), R.at(bayT(i + 1), -1.05)), w = s.len, panes = 11, dy = (21.5 - 5.7) / panes, hs: Hole[] = [];
      for (let k = 0; k < panes; k += 2) hs.push(flatHole(w / 2, w - 0.16, 5.7 + k * dy + 0.05, 5.7 + (k + 1) * dy - 0.05));
      s.wall(rect(0, w, 5.45, 21.5), hs, 'copper', 0, 0.1); for (const h of hs) s.glaze(h, {frame: 'bronze', depth: 0.1, lights: 1, bar: 0.05}); s.box(0, w, 5.35, 5.6, 0, 0.1, 'bronze'); R.quad([t1, 21.5, -1.05], [bayT(i + 1), 21.5, -1.05], [bayT(i + 1), 21.5, RZ - KZ], [t1, 21.5, RZ - KZ], 'slate');
    }
  }
  // the end walls over the water and the north return with its strip of glass bricks
  const n = new Front(b, [NX, RZ], [NX, SZ + 1.2]), t = (z: number) => z - RZ, side = flatHole(t(-26.2), 2.3, 0, 2.9);
  n.wall(rect(0, t(KZ), 0, BRICK), [side], 'greyBrick', 0, 0.4); curtain(n, 0, t(KZ), BRICK, GLASS, 5, 4);
  n.patch(t(KZ), t(-20.8), 0, 6.3, 0, 'greyBrick'); curtain(n, t(KZ), t(-22.4), 6.3, 21.5, 6, 36, 'copper', 'canopyGlass', 0.06); n.box(t(-22.4), t(-20.8), 6.3, 21.5, 0, 0.5, 'copper');
  const back = new Front(b, R.at(R.len, RZ - KZ), R.at(0, RZ - KZ)); back.face(rect(0, back.len, 21.4, GLASS), [], 0, 'copper');
}

/** The glazed half-round lodge at the stage door, with its stairs. */
function lodge(b: BuildingTools) {
  const C: P2 = [23.9, -21.64], N = 12, arc = (r: number): P2[] => Array.from({length: N + 1}, (_, k) => { const a = Math.PI / 2 - Math.PI * k / N; return [C[0] + r * Math.cos(a), C[1] + r * Math.sin(a)] as P2; });
  const ring = (r: number): P2[] => [[SX, C[1] + r], ...arc(r), [SX, C[1] - r]];
  const drum = (r: number, y0: number, y1: number, c: Col) => { const p = ring(r); for (let i = 1; i < p.length; i++) { const f = new Front(b, p[i - 1], p[i]); f.face(rect(0, f.len, y0, y1), [], 0, c); } };
  const plate = (r: number, y: number, c: Col, up: boolean) => { const p = ring(r), s = new T.ShapeGeometry(new T.Shape(p.map(q => new T.Vector2(q[0], -q[1])))).rotateX(-Math.PI / 2).translate(0, y, 0); if (!up) { const ix = s.getIndex()!; for (let i = 0; i < ix.count; i += 3) { const v = ix.getX(i); ix.setX(i, ix.getX(i + 2)); ix.setX(i + 2, v); } s.computeVertexNormals(); } b.add(s, c); };
  drum(3.7, 0, 1.75, 'brick'); plate(4.2, 1.72, 'concrete', false); drum(4.2, 1.72, 2.35, 'concrete'); plate(4.2, 2.35, 'concrete', true);
  const p = ring(4.1); for (let i = 1; i < p.length; i++) { const f = new Front(b, p[i - 1], p[i]); curtain(f, 0, f.len, 2.35, 5.45, i === 1 || i === p.length - 1 ? 2 : 1, 2, 'concrete', 'glass', 0.05); }
  plate(5.0, 5.45, 'concrete', false); drum(5.0, 5.45, 5.75, 'copper'); plate(5.0, 5.75, 'slate', true); drum(4.0, 5.75, 6.2, 'copper'); plate(4.0, 6.2, 'slate', true);
  // landing and steps down to the quay
  const s = new Front(b, [23.2, -25.75], [29.2, -25.75]), w = 1.25;
  s.box(0, 1.6, 0, 2.3, -w, 0, 'brick'); s.quad([1.6, 0, -w], [0, 0, -w], [0, 2.3, -w], [1.6, 2.3, -w], 'brick'); s.box(0, 1.65, 2.3, 2.4, -w - 0.05, 0.05, 'concrete');
  for (let i = 0; i < 11; i++) { const y = 2.3 - (i + 1) * 0.19, x = 1.65 + i * 0.3; s.box(x, x + 0.3, 0, y, -w, 0, 'concrete'); s.quad([x + 0.3, 0, -w], [x, 0, -w], [x, y, -w], [x + 0.3, y, -w], 'concrete'); }
  for (const o of [-w + 0.03, -0.03]) { for (const k of [0.5, 0.95]) { s.quad([0, 2.4 + k, o], [1.65, 2.4 + k, o], [1.65, 2.45 + k, o], [0, 2.45 + k, o], 'green'); s.quad([1.65, 2.4 + k, o], [4.95, 0.31 + k, o], [4.95, 0.36 + k, o], [1.65, 2.45 + k, o], 'green'); } for (const [x, y] of [[0.05, 2.4], [1.6, 2.4], [3.2, 1.35], [4.9, 0.25]]) s.box(x - 0.025, x + 0.025, y - 0.1, y + 1.0, o - 0.025, o + 0.025, 'green'); }
}

/** White rehearsal block over a red brick foot, and the lower wings behind the neighbours on the north side. */
function northSide(b: BuildingTools) {
  const X = -23.52, Z = -25.02, T1 = 6.2, WZ = -20.75, TOP = 21.4;
  const pane: Glazing = {frame: 'bronze', depth: 0.18, lights: 1, bar: 0.09};
  // brick foot on the canal
  const e = new Front(b, [NX, Z], [X, Z]), et = (x: number) => NX - x, ew = [-18.7, -19.95].flatMap(x => [flatHole(et(x), 0.85, 0.5, 1.6), flatHole(et(x), 0.85, 3.5, 4.55)]);
  e.wall(rect(0, e.len, 0, T1), ew, 'brick', 0, 0.18); ew.forEach(h => e.glaze(h, pane)); e.box(0, e.len, T1 - 0.05, T1 + 0.08, 0, 0.06, 'copper'); e.slab(rect(et(-21.9), et(-22.3), 5.0, 5.4), 0, 0.05, 'bronze');
  const n = new Front(b, [X, Z], [X, 6.45]), t = (z: number) => z - Z;
  n.face(rect(0, t(-9.6), 0, T1), [], 0, 'brick'); n.face(rect(t(-9.6), t(0.4), 0, T1), [], 0, 'greyBrick'); n.box(0, t(WZ), T1 - 0.05, T1 + 0.08, 0, 0.06, 'copper');
  n.box(1.6, t(-9.8), 0.1, 3.9, 0, 0.05, 'concrete');
  roof(b, [[X, T1, Z], [NX, T1, Z], [NX, T1, WZ], [X, T1, WZ]], 'slate');
  // terrace rail
  for (const [f, a, c] of [[e, 0.1, e.len - 0.05], [n, 0.05, t(WZ)]] as const) { for (const y of [0.35, 0.65, 0.95]) f.box(a, c, T1 + y, T1 + y + 0.045, -0.12, -0.075, 'green'); const k = Math.round((c - a) / 1.4); for (let i = 0; i <= k; i++) f.box(a + (c - a) * i / k - 0.025, a + (c - a) * i / k + 0.025, T1, T1 + 1.0, -0.125, -0.07, 'green'); }
  // white block, canal side: studio window, four small ones and the open corner loggia at the top
  const w = new Front(b, [NX, WZ], [X, WZ]), big = flatHole(et(-20.25), 4.6, T1 + 0.3, 12.0), four = [-18.35, -19.2, -21.0, -21.9].map(x => flatHole(et(x), 0.68, 14.2, 15.2)), log = flatHole(et(-20.4), 4.9, 17.4, 20.9);
  w.wall(rect(0, w.len, T1, TOP), [big, ...four, log], 'white', 0, 0.2); w.glaze(big, {frame: 'bronze', depth: 0.2, lights: 5, bar: 0.1, transoms: [7.95, 9.35, 10.7]}); four.forEach(h => w.glaze(h, pane));
  const m = new Front(b, [X, WZ], [X, -5.1]), mt = (z: number) => z - WZ, sm = (z: number, y: number, ww = 0.75, h = 1.05) => flatHole(mt(z), ww, y, y + h);
  const small = [sm(-18.2, 13.6), sm(-15.9, 10.0), sm(-18.75, 6.75, 0.85, 1.15), sm(-17.55, 6.75, 0.85, 1.15), sm(-11.1, 10.3), sm(-9.95, 10.3), sm(-11.1, 6.8), sm(-9.95, 6.8), sm(-6.95, 14.0), sm(-5.75, 14.0), sm(-6.6, 18.8)], tall = flatHole(mt(-10.6), 2.55, 13.8, 17.1), lg = flatHole(mt(-19.0), 2.2, 17.4, 20.9);
  m.wall(rect(0, m.len, T1, TOP), [...small, tall, lg], 'white', 0, 0.2); small.forEach(h => m.glaze(h, pane)); m.glaze(tall, {frame: 'bronze', depth: 0.2, lights: 3, bar: 0.08, transoms: [14.65, 15.45, 16.3]});
  m.patch(0, m.len, 12.55, 12.59, 0.04, 'copper');
  // loggia room: floor, back walls, ceiling beams
  { const a: P2 = [NX - 1.0, WZ + 2.9], c: P2 = [X + 0.2, WZ + 2.9], back = new Front(b, a, c); back.wall(rect(0, back.len, 17.4, 20.9), [flatHole(back.len / 2, 4.2, 17.5, 20.0)], 'concrete', 0, 0.15); back.glaze(flatHole(back.len / 2, 4.2, 17.5, 20.0), {frame: 'bronze', depth: 0.15, lights: 4, transoms: [18.8]});
    new Front(b, [NX - 1.0, WZ + 0.2], [NX - 1.0, WZ + 2.9]).face(rect(0, 2.7, 17.4, 20.9), [], 0, 'concrete');
    roof(b, [[X + 0.1, 17.45, WZ + 0.1], [NX - 0.9, 17.45, WZ + 0.1], [NX - 0.9, 17.45, WZ + 3], [X + 0.1, 17.45, WZ + 3]], 'concrete'); for (let i = 0; i < 7; i++) w.box(1.3 + i * 0.72, 1.36 + i * 0.72, 20.72, 20.9, -2.9, -0.2, 'bronze'); w.box(1.1, 6.0, 18.35, 18.4, -0.12, -0.08, 'green'); m.box(0.65, 2.85, 18.35, 18.4, -0.12, -0.08, 'green'); }
  roof(b, [[X, TOP, WZ], [NX, TOP, WZ], [NX, TOP, -5.1], [X, TOP, -5.1]], 'slate');
  for (const f of [w, m]) f.box(0, f.len, TOP - 0.02, TOP + 0.12, -0.2, 0.05, 'copper');
  new Front(b, [X, -5.1], [NX, -5.1]).face(rect(0, NX - X, T1, TOP), [], 0, 'white'); new Front(b, [NX, -5.1], [NX, WZ]).face(rect(0, WZ * -1 - 5.1, T1, TOP), [], 0, 'white');
  // the lower white part and the yard buildings behind the houses
  const lowTop = 18.2, q = new Front(b, [X, -5.1], [X, -1.0]), qh = [flatHole(1.0, 0.75, 14.0, 15.05), flatHole(2.6, 0.75, 10.3, 11.35)]; q.wall(rect(0, q.len, T1, lowTop), qh, 'white', 0, 0.18); qh.forEach(h => q.glaze(h, pane));
  const r = new Front(b, [X, -1.0], [X0, -1.0]), rh = [2.0, 4.6].flatMap(x => [flatHole(x, 1.1, 10.4, 12.2), flatHole(x, 1.1, 14.2, 16.0)]); r.wall(rect(0, r.len, 6, lowTop), rh, 'white', 0, 0.18); rh.forEach(h => r.glaze(h, {...pane, lights: 2}));
  roof(b, [[X, lowTop, -5.1], [X0, lowTop, -5.1], [X0, lowTop, -1.0], [X, lowTop, -1.0]], 'slate'); for (const f of [q, r]) f.box(0, f.len, lowTop - 0.02, lowTop + 0.1, -0.1, 0.05, 'copper');
  n.face(rect(t(0.4), t(6.45), 0, 9.0), [], 0, 'concrete'); n.face(rect(t(-1.0), t(0.4), T1, 9.0), [], 0, 'concrete');
  const y1 = new Front(b, [X, 6.45], [-18.4, 6.42]), yh = [flatHole(1.4, 1.1, 5.4, 7.2), flatHole(3.7, 1.1, 5.4, 7.2)]; y1.wall(rect(0, y1.len, 0, 9.0), yh, 'concrete', 0, 0.18); yh.forEach(h => y1.glaze(h, {...pane, lights: 2}));
  roof(b, [[X, 9.0, -1.0], [X0, 9.0, -1.0], [X0, 9.0, 6.43], [X, 9.0, 6.45]], 'slate');
  const g1 = new Front(b, [-18.4, 6.4], [-18.4, 15.45]), gh = [1.6, 4.5, 7.4].map(x => flatHole(x, 1.1, 5.6, 7.4)); g1.wall(rect(0, g1.len, 0, 10.4), gh, 'brick', 0, 0.18); gh.forEach(h => g1.glaze(h, {...pane, lights: 2}));
  const g2 = new Front(b, [-18.4, 15.45], [X0, 15.48]); g2.face(rect(0, g2.len, 0, 10.4), [], 0, 'brick'); new Front(b, [X0, 6.4], [-18.4, 6.4]).face(rect(0, 3.4, 8.8, 10.4), [], 0, 'brick');
  roof(b, [[-18.4, 10.4, 6.4], [X0, 10.4, 6.4], [X0, 10.4, 15.48], [-18.4, 10.4, 15.45]], 'slate');
}
