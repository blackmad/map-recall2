import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {face, flushFaces, geom, opening, resetFaces, type Col, type FR, type P2} from './modern-front-kit';
import {upwardRoofPlane} from './house-geometry';
import source from './sint-jacob-plantage-footprints.json';

/**
 * DE NIEUWE SINT JACOB, Plantage Middenlaan 50-54 (BAG pand 0363100012186093, 2022; de Architekten Cie.): a square ring of
 * flats round a court, with the front of the old Sint Jacob home standing in it behind an open colonnade.
 *
 * Rewritten 2026-12-22 from flattened (orthogonal) pictures of all four fronts made from the municipal panoramas (CC BY 4.0;
 * leaf-off runs of 2023-01-02 and 2023-01-13, colours from the sunlit 2025-06-19 run). What they show:
 *  - grey-brown brick everywhere; proud brick piers run from the pavement to the roof with narrow window strips between them
 *    (windows in pairs joined by a dark panel) and wide bays (2.6-3 m) that are open loggias;
 *  - every front is TOWER / low / TOWER / low / TOWER: the towers have six storeys over a crenellated parapet (22.4 m) and solid
 *    white stepped balconies; the low parts stand 0.4 m back, end in brick at 19.3 m under a zinc mansard, and have dark
 *    balconies with bar rails;
 *  - a white two-step band at 6.4-7.3 m that swells into a white balcony at every wide bay; under it a double-height base:
 *    dark front with windows below, an open loggia with a rail above, glazed doors in every other window strip;
 *  - on the Middenlaan (front 3) the colonnade: three wide and two narrow openings through to the court.
 * Heights: the 3DBAG wall top (22.4 m) scales the pictures. The plan is the BAG ring and the 3DBAG court outline.
 * Inferred (no panorama reaches them): the court fronts, the sides of the old home, the mansard on fronts 1, 2 and 4 (too
 * close to the street to be seen there; 3DBAG has the same flat 22.4 m roof behind all four fronts).
 */
const BRICK: Col = 'brick', OLD: Col = 'red', WHITE: Col = 'stone', PANEL: Col = 'bronze', RAIL: Col = 'copper', GLASS: Col = 'glass',
  SOFFIT: Col = 'concrete', TAN: Col = 'ochre', ZINC: Col = 'blue', PALE: Col = 'pink', ROOF: Col = 'green', PAVE: Col = 'gold', TILES: Col = 'slate';

const RING = (source as unknown as {facadeRing: P2[]}).facadeRing;
type V3 = [number, number, number];
/** A front: `len` along the street from the viewer's left; local points are (s along, y up, o out of the wall). */
type Fr = {a: P2; t: P2; n: P2; len: number};
const FRONTS: Fr[] = RING.map((a, i) => {
  const b = RING[(i + 1) % RING.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]), t: P2 = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  return {a, t, n: [-t[1], t[0]], len};
});

/** Triangles per colour, flushed as one part per colour. */
let SOUP = new Map<Col, number[]>();
const xyz = (F: Fr, [s, y, o]: V3): V3 => [F.a[0] + F.t[0] * s + F.n[0] * o, y, F.a[1] + F.t[1] * s + F.n[1] * o];
/** A flat convex polygon, counter-clockwise seen from its outside. */
function poly(F: Fr, c: Col, pts: V3[]) {
  let list = SOUP.get(c); if (!list) SOUP.set(c, list = []);
  const v = pts.map(p => xyz(F, p));
  for (let i = 1; i + 1 < v.length; i++) list.push(...v[0], ...v[i], ...v[i + 1]);
}
/** Upright rectangle facing the street at depth o. */
const front = (F: Fr, c: Col, s0: number, s1: number, y0: number, y1: number, o: number) => poly(F, c, [[s0, y0, o], [s1, y0, o], [s1, y1, o], [s0, y1, o]]);
const topFace = (F: Fr, c: Col, s0: number, s1: number, y: number, oIn: number, oOut: number) => poly(F, c, [[s0, y, oOut], [s1, y, oOut], [s1, y, oIn], [s0, y, oIn]]);
const under = (F: Fr, c: Col, s0: number, s1: number, y: number, oIn: number, oOut: number) => poly(F, c, [[s0, y, oIn], [s1, y, oIn], [s1, y, oOut], [s0, y, oOut]]);
/** Upright rectangle across the wall at s, facing the viewer's left (-1) or right (1). */
const side = (F: Fr, c: Col, s: number, y0: number, y1: number, oIn: number, oOut: number, dir: -1 | 1) =>
  poly(F, c, dir < 0 ? [[s, y0, oIn], [s, y0, oOut], [s, y1, oOut], [s, y1, oIn]] : [[s, y0, oOut], [s, y0, oIn], [s, y1, oIn], [s, y1, oOut]]);
type Sides = {l?: boolean; r?: boolean; top?: boolean; bottom?: Col | boolean; back?: boolean};
function boxAt(F: Fr, c: Col, s0: number, s1: number, y0: number, y1: number, oIn: number, oOut: number, x: Sides = {}) {
  front(F, c, s0, s1, y0, y1, oOut);
  if (x.l ?? true) side(F, c, s0, y0, y1, oIn, oOut, -1);
  if (x.r ?? true) side(F, c, s1, y0, y1, oIn, oOut, 1);
  if (x.top ?? true) topFace(F, c, s0, s1, y1, oIn, oOut);
  if (x.bottom ?? true) under(F, typeof x.bottom === 'string' ? x.bottom : c, s0, s1, y0, oIn, oOut);
  if (x.back) poly(F, c, [[s1, y0, oIn], [s0, y0, oIn], [s0, y1, oIn], [s1, y1, oIn]]);
}

/** What stands in the double-height base of an element: `glazed` a full window front under the loggia (halls on front 1), `corner` a flat
 * window band in place of the loggia (the bays next to the block's corners). */
type Ground = 'home' | 'door' | 'glazed' | 'corner' | 'lobby' | 'lobbyDoor' | 'garage' | 'open';
/** An opening strip between piers: `bay` a wide loggia bay, `slot` a window strip, `mid` the bay without balcony at the lower storey. */
type El = {s: number; w: number; k: 'bay' | 'slot' | 'mid'; g: Ground};
type Section = {s: [number, number]; kind: 'tower' | 'low' | 'tall'; els: El[]; base?: El[]};
const bay = (s: number, w = 2.65, g: Ground = 'home'): El => ({s, w, k: 'bay', g});
const slot = (s: number, w = 0.9, g: Ground = 'home'): El => ({s, w, k: 'slot', g});

/** Depths behind a section's pier face. */
const SPANDREL = -0.12, PANE = -0.29, BACK = -0.34, LOGGIA = -1.7;
const BAND: [number, number, number] = [6.4, 6.95, 7.3], LOW_SETBACK = -0.4, LOW_TOP = 19.3, TOWER_TOP = 22.4, PIER_TOP = 22.75, FLAT = 22.3, MANSARD_RUN = -2.4;
/** Window rows of the ordinary storeys (sill, head); between rows 1-2 and 3-4 a dark panel, elsewhere brick. */
const ROWS: [number, number][] = [[7.75, 9.45], [10.75, 12.4], [13.5, 15.2], [16.5, 18.2], [19.5, 21.4]];
const TALL_ROWS: [number, number][] = [[7.75, 10.3], [12.1, 15.4], [17.4, 21.2]];

/** Glass between s0 and s1 in `n` leaves, 5 cm before the backing that shows between them as frames, on a shared sill. */
function panes(F: Fr, s0: number, s1: number, y0: number, y1: number, o: number, n = 1, gap = 0.1, c: Col = GLASS, sill: Col | null = PANEL) {
  if (sill) topFace(F, sill, s0, s1, y0, o - 0.05, o + 0.02);
  const w = (s1 - s0 - gap * (n - 1)) / n;
  for (let k = 0; k < n; k++) front(F, c, s0 + k * (w + gap), s0 + k * (w + gap) + w, y0, y1, o);
}
/** A thin horizontal rail: its front and top. */
const bar = (F: Fr, c: Col, s0: number, s1: number, y: number, o: number, h = 0.05) => { front(F, c, s0, s1, y, y + h, o); topFace(F, c, s0, s1, y + h, o - 0.05, o); };

/** Bar railing round three sides of a balcony (or, with `flat`, only across the front). */
function railing(F: Fr, s0: number, s1: number, y: number, h: number, oIn: number, oOut: number, flat = false, step = 0.34) {
  for (const yy of [y + 0.06, y + h - 0.07]) {
    front(F, RAIL, s0, s1, yy, yy + 0.07, oOut);
    if (!flat) { side(F, RAIL, s0, yy, yy + 0.07, oIn, oOut, -1); side(F, RAIL, s1, yy, yy + 0.07, oIn, oOut, 1); }
  }
  topFace(F, RAIL, s0, s1, y + h, oOut - 0.05, oOut);
  const n = Math.round((s1 - s0) / step);
  for (let k = 0; k <= n; k++) { const s = s0 + 0.02 + (s1 - s0 - 0.04) * k / n; front(F, RAIL, s - 0.02, s + 0.02, y, y + h, oOut); }
  if (!flat) for (let k = 1, m = Math.round((oOut - oIn) / step); k < m; k++) { const o = oIn + (oOut - oIn) * k / m; side(F, RAIL, s0, y, y + h, o - 0.02, o + 0.02, -1); side(F, RAIL, s1, y, y + h, o - 0.02, o + 0.02, 1); }
}

/** The solid white balcony: three steps growing outwards to the top lip, with a strip of glass balustrade on it. */
function whiteBalcony(F: Fr, s0: number, s1: number, y0: number, y1: number, off: number) {
  const h = y1 - y0, steps: [number, number, number][] = [[y0, y0 + h * 0.52, 0.14], [y0 + h * 0.52, y0 + h * 0.78, 0.07], [y0 + h * 0.78, y1, 0]];
  steps.forEach(([a, b, inset], i) => boxAt(F, WHITE, s0 + inset, s1 - inset, a, b, off - 0.1, off + 0.95 - inset, {top: i === 2, bottom: i === 0 ? SOFFIT : true}));
  const o = off + 0.83, l = s0 + 0.12, r = s1 - 0.12, y = y1 + 0.32;
  boxAt(F, PALE, l, r, y1, y, o - 0.05, o, {bottom: false});
  for (const [s, d] of [[l, -1], [r, 1]] as [number, -1 | 1][]) side(F, PALE, s, y1, y, off, o - 0.05, d);
}

function darkBalcony(F: Fr, s0: number, s1: number, floor: number, off: number) {
  boxAt(F, RAIL, s0, s1, floor - 0.28, floor, off - 0.1, off + 0.95, {bottom: SOFFIT});
  railing(F, s0, s1, floor, 1.05, off, off + 0.93);
}

/** The open loggia of a wide bay between y0 and y1: back wall with glazed doors, cheeks, floors and ceilings. */
function loggia(F: Fr, e: El, off: number, y0: number, y1: number, floors: number[]) {
  const l = e.s - e.w / 2, r = e.s + e.w / 2, o = off + LOGGIA;
  front(F, PANEL, l, r, y0, y1, o);
  side(F, BRICK, l, y0, y1, o, off + BACK, 1); side(F, BRICK, r, y0, y1, o, off + BACK, -1);
  topFace(F, SOFFIT, l, r, y0, o, off - 0.12); under(F, SOFFIT, l, r, y1, o, off + SPANDREL);
  floors.forEach((f, i) => {
    const head = Math.min(f + 2.5, (floors[i + 1] ?? y1 + 0.3) - 0.45);
    panes(F, l + 0.12, r - 0.12, f + 0.15, head, o + 0.05, 3);
    if (f > y0 + 0.1) { topFace(F, SOFFIT, l, r, f, o, off - 0.1); under(F, SOFFIT, l, r, f - 0.28, o, off - 0.1); }
  });
}

function windowStrip(F: Fr, e: El, off: number, rows: [number, number][], top: number, joined: boolean) {
  const l = e.s - e.w / 2, r = e.s + e.w / 2, wide = e.w > 1.3, m = 0.08;
  front(F, PANEL, l, r, BAND[0], top, off + BACK);
  rows.forEach(([y0, y1], i) => {
    panes(F, l + m, r - m, y0 + 0.08, y1 - 0.06, off + PANE, wide ? 2 : 1);
    bar(F, RAIL, l, r, y0 + 0.3, off - 0.16);
    // brick between the storeys, except where a dark panel joins two windows
    const next = rows[i + 1]?.[0] ?? top;
    if (!joined || i % 2 === 1 || !rows[i + 1]) boxAt(F, BRICK, l, r, y1, next, off + BACK, off + SPANDREL, {l: false, r: false, top: !rows[i + 1]});
  });
  boxAt(F, BRICK, l, r, BAND[0] - 0.15, rows[0][0], off + BACK, off + SPANDREL, {l: false, r: false});
}

/** The double-height base under the band. */
function groundFill(F: Fr, e: El, off: number) {
  if (e.g === 'open') return;
  const l = e.s - e.w / 2, r = e.s + e.w / 2, m = 0.08, back = off + BACK, pane = off + PANE, head = BAND[0] - 0.15;
  if (e.g === 'lobby' || e.g === 'lobbyDoor') {
    const n = e.w > 2 ? 3 : 1;
    front(F, TAN, l, r, 0, BAND[0], back);
    boxAt(F, TAN, l, r, 0, 0.3, back, off - 0.2, {l: false, r: false, bottom: false});
    if (e.g === 'lobbyDoor') { panes(F, l + 0.14, r - 0.14, 0.35, 2.3, pane, 1, 0.1, GLASS, TAN); panes(F, l + m, r - m, 2.55, 3.55, pane, 1, 0.1, GLASS, TAN); } else panes(F, l + m, r - m, 0.36, 3.55, pane, n, 0.1, GLASS, TAN);
    panes(F, l + m, r - m, 3.65, 6.1, pane, n, 0.1, GLASS, TAN);
    return;
  }
  if (e.k === 'slot') {
    front(F, PANEL, l, r, 0, BAND[0], back);
    const n = e.w > 1.3 ? 2 : 1;
    panes(F, l + m, r - m, 4.6, head - 0.05, pane, n);
    bar(F, RAIL, l, r, 4.85, off - 0.16);
    if (e.g === 'door') {
      // glazed front door in a light frame at one side, a transom light over it
      const dr = Math.min(r - 0.04, l + 1.04);
      boxAt(F, TAN, l + 0.02, dr, 0.02, 2.4, back, off - 0.29, {bottom: false});
      panes(F, l + 0.12, dr - 0.1, 0.15, 2.3, off - 0.24, 1, 0, GLASS, TAN);
      if (n > 1) panes(F, dr + 0.08, r - m, 0.9, 2.4, pane);
      panes(F, l + m, r - m, 2.55, 3.5, pane, n);
    } else panes(F, l + m, r - m, 1.2, 3.4, pane, n);
    return;
  }
  // a wide bay: the dark house front below, an open loggia with a bar rail above it
  front(F, PANEL, l, r, 0, 3.6, back);
  const w = 0.95;
  if (e.g === 'garage') for (let k = 0, n = Math.round(e.w / 0.32); k < n; k++) boxAt(F, RAIL, l + 0.1 + k * e.w / n, l + 0.2 + k * e.w / n, 0.1, 3.0, back, off - 0.26, {top: false, bottom: false});
  else if (e.g === 'glazed') panes(F, l + 0.1, r - 0.1, 0.25, 3.35, pane, 3);
  else for (const s of [l + 0.12, r - 0.12 - w]) { panes(F, s, s + w, 1.2, 2.3, pane, 1, 0, PALE); front(F, GLASS, s, s + w, 2.3, 3.3, pane); }
  if (e.g === 'corner') {
    front(F, PANEL, l, r, 3.6, BAND[0], back); panes(F, l + 0.1, r - 0.1, 4.6, head - 0.05, pane, 4); bar(F, RAIL, l, r, 4.85, off - 0.16);
    return;
  }
  boxAt(F, RAIL, l, r, 3.6, 3.85, off + BACK, off - 0.06, {l: false, r: false, top: false});
  loggia(F, e, off, 3.85, head, [3.85]);
  railing(F, l + 0.02, r - 0.02, 3.85, 1.0, off - 0.2, off - 0.1, true, 0.28);
  boxAt(F, BRICK, l, r, head, BAND[0] + 0.05, off + BACK, off + SPANDREL, {l: false, r: false, top: false, bottom: SOFFIT});
}

function bayUpper(F: Fr, e: El, off: number, kind: Section['kind'], top: number) {
  const l = e.s - e.w / 2, r = e.s + e.w / 2, bl = l - 0.28, br = r + 0.28;
  if (kind === 'tall') {
    // the middle tower of the Muidergracht front: one ordinary storey under two double-height ones
    if (e.k === 'bay') { loggia(F, e, off, BAND[2], 10.75, [BAND[2]]); whiteBalcony(F, bl, br, BAND[0] - 0.05, 7.8, off); }
    else {
      front(F, PANEL, l, r, BAND[0], 10.75, off + BACK);
      for (const [a, c] of [[l, l + 0.8], [r - 0.8, r]]) panes(F, a + 0.08, c - 0.08, 7.85, 10.3, off + PANE);
      boxAt(F, SOFFIT, l + 0.85, r - 0.85, BAND[2], 10.75, off + BACK, off + SPANDREL, {top: false, bottom: false});
    }
    front(F, PANEL, l, r, 10.75, top, off + BACK);
    for (const [y0, y1] of [[12.0, 15.6], [17.4, 21.3]]) { panes(F, l + 0.1, r - 0.1, y0, y0 + 1, off + PANE, 4); panes(F, l + 0.1, r - 0.1, y0 + 1.1, y1, off + PANE, 4); }
    for (const [y0, y1] of [[10.75, 11.9], [15.7, 17.3], [21.4, top]]) boxAt(F, BRICK, l, r, y0, y1, off + BACK, off + SPANDREL, {l: false, r: false});
    for (const y of [12.0, 17.4]) whiteBalcony(F, bl, br, y - 1.15, y, off);
    return;
  }
  const head = kind === 'tower' ? 21.4 : 18.2, floors = kind === 'tower' ? [BAND[2], 10.0, 13.0, 16.0, 18.75] : [BAND[2], 10.0, 13.0, 16.0];
  loggia(F, e, off, BAND[2], head, floors);
  boxAt(F, BRICK, l, r, head, top, off + BACK, off + SPANDREL, {l: false, r: false, bottom: SOFFIT});
  whiteBalcony(F, bl, br, BAND[0] - 0.05, 7.8, off);
  for (const f of floors.slice(1)) if (kind === 'tower') whiteBalcony(F, bl, br, f - 0.25, f + 0.75, off); else darkBalcony(F, l - 0.12, r + 0.12, f, off);
}

/** Piers fill a section wherever no element stands. */
function piers(F: Fr, S: Section, els: El[], y0: number, y1: number, off: number, cap: boolean) {
  const list = [...els].sort((p, q) => p.s - q.s);
  for (let k = 0; k <= list.length; k++) {
    const L = list[k - 1], R = list[k], a = L ? L.s + L.w / 2 : S.s[0], c = R ? R.s - R.w / 2 : S.s[1];
    if (c - a < 0.05) throw Error(`sint-jacob: no pier at ${a.toFixed(2)}`);
    const deep = L?.g === 'open' || R?.g === 'open';
    front(F, BRICK, a, c, y0, y1, off);
    if (L) side(F, BRICK, c, y0, y1, off + (R?.g === 'open' ? -0.9 : BACK), off, 1);
    else if (R) side(F, BRICK, c, y0, y1, off + (R.g === 'open' ? -0.9 : BACK), off, 1);
    if (L && !R) side(F, BRICK, a, y0, y1, off + BACK, off, -1);
    else if (L) side(F, BRICK, a, y0, y1, off + (L.g === 'open' ? -0.9 : BACK), off, -1);
    // the dark front runs on behind the piers: one closed wall under the window strips of the base
    if (y0 === 0 && !deep) front(F, PANEL, a, c, y0, y1, off + BACK);
    if (deep) poly(F, BRICK, [[c, y0, off - 0.9], [a, y0, off - 0.9], [a, y1, off - 0.9], [c, y1, off - 0.9]]);
    if (cap) { topFace(F, BRICK, !L && S.s[0] < 0.01 ? a - BACK : a, c, y1, off + BACK, off); if (y1 > FLAT) poly(F, BRICK, [[c, FLAT, off + BACK], [a, FLAT, off + BACK], [a, y1, off + BACK], [c, y1, off + BACK]]); }
  }
}

/** The white band: two steps, mitred at the block's corners, closed where a tower stands proud of a low part. */
function bandRun(F: Fr, s0: number, s1: number, off: number, first: boolean, last: boolean) {
  for (const [y0, y1, p] of [[BAND[0], BAND[1], 0.12], [BAND[1], BAND[2], 0.22]]) {
    const o = off + p, i = off - 0.12, a = first ? s0 - p : s0, c = last ? s1 + p : s1, a1 = first ? s0 + 0.12 : s0, c1 = last ? s1 - 0.12 : s1;
    front(F, WHITE, a, c, y0, y1, o);
    poly(F, WHITE, [[a, y1, o], [c, y1, o], [c1, y1, i], [a1, y1, i]]);
    poly(F, WHITE, [[a1, y0, i], [c1, y0, i], [c, y0, o], [a, y0, o]]);
    poly(F, WHITE, [[c1, y0, i], [a1, y0, i], [a1, y1, i], [c1, y1, i]]);
    // end faces only in front of the wall: behind it the tower's brick flank stands in the same plane
    if (!first) side(F, WHITE, s0, y0, y1, off, o, -1);
    if (!last) side(F, WHITE, s1, y0, y1, off, o, 1);
  }
}

/** Zinc mansard over a low part: sloping sheet with roof windows over the window strips and cut-in terraces over the bays. */
function mansard(F: Fr, S: Section, off: number) {
  const o0 = off + BACK, o1 = MANSARD_RUN, y0 = LOW_TOP, y1 = FLAT;
  const at = (s: number, k: number, lift = 0): V3 => [s, y0 + (y1 - y0) * k + lift * 0.5, o0 + (o1 - o0) * k + lift];
  const sheet = (c: Col, a: number, b: number, k0: number, k1: number, lift = 0) => poly(F, c, [at(a, k0, lift), at(b, k0, lift), at(b, k1, lift), at(a, k1, lift)]);
  const bays = S.els.filter(e => e.k === 'bay').sort((p, q) => p.s - q.s), HEAD = 0.84;
  let from = S.s[0];
  for (const e of [...bays, null]) {
    const to = e ? e.s - e.w / 2 : S.s[1];
    sheet(ZINC, from, to, 0, 1);
    for (let k = 1, n = Math.max(1, Math.round((to - from) / 0.75)); k < n; k++) {
      const s = from + (to - from) * k / n; // standing seams
      sheet(ZINC, s - 0.03, s + 0.03, 0, 1, 0.06);
      poly(F, ZINC, [at(s - 0.03, 0), at(s - 0.03, 0, 0.06), at(s - 0.03, 1, 0.06), at(s - 0.03, 1)]); poly(F, ZINC, [at(s + 0.03, 0, 0.06), at(s + 0.03, 0), at(s + 0.03, 1), at(s + 0.03, 1, 0.06)]);
    }
    for (const w of S.els.filter(x => x.k === 'slot' && x.s > from && x.s < to)) {
      const a = w.s - w.w / 2, b = w.s + w.w / 2;
      sheet(PANEL, a, b, 0.14, 0.6, 0.1); sheet(PALE, a + 0.1, b - 0.1, 0.18, 0.56, 0.14);
      poly(F, PANEL, [at(a, 0.14), at(a, 0.14, 0.1), at(a, 0.6, 0.1), at(a, 0.6)]); poly(F, PANEL, [at(b, 0.14, 0.1), at(b, 0.14), at(b, 0.6), at(b, 0.6, 0.1)]);
      poly(F, PANEL, [at(a, 0.14), at(b, 0.14), at(b, 0.14, 0.1), at(a, 0.14, 0.1)]);
    }
    if (!e) break;
    const r = e.s + e.w / 2, yh = at(0, HEAD)[1], oh = at(0, HEAD)[2], ob = o1 - 0.5;
    sheet(ZINC, to, r, HEAD, 1);
    front(F, PANEL, to, r, y0, yh, ob); panes(F, to + 0.12, r - 0.12, y0 + 0.2, yh - 0.12, ob + 0.05, 3);
    topFace(F, SOFFIT, to, r, y0, ob, o0); under(F, ZINC, to, r, yh, ob, oh);
    poly(F, ZINC, [[to, y0, o0], [to, y0, ob], [to, yh, ob], [to, yh, oh]]); poly(F, ZINC, [[r, y0, ob], [r, y0, o0], [r, yh, oh], [r, yh, ob]]);
    from = r;
  }
}

function section(F: Fr, S: Section) {
  const low = S.kind === 'low', off = low ? LOW_SETBACK : 0, top = low ? LOW_TOP : TOWER_TOP, pierTop = low ? LOW_TOP : PIER_TOP;
  const first = S.s[0] < 0.01, last = S.s[1] > F.len - 0.01, base = S.base ?? S.els;
  piers(F, S, base, 0, BAND[0], off, false); piers(F, S, S.els, BAND[0], pierTop, off, true);
  bandRun(F, S.s[0], S.s[1], off, first, last);
  for (const e of base) groundFill(F, e, off);
  for (const e of S.els) {
    if (e.k === 'slot') windowStrip(F, e, off, S.kind === 'tall' ? TALL_ROWS : low ? ROWS.slice(0, 4) : ROWS, top, S.kind !== 'tall');
    else bayUpper(F, e, off, S.kind, top);
    // back of the parapet between the crenellations
    if (!low) { const l = e.s - e.w / 2, r = e.s + e.w / 2; poly(F, BRICK, [[r, FLAT, BACK], [l, FLAT, BACK], [l, top, BACK], [r, top, BACK]]); }
  }
  if (low) { mansard(F, S, off); return; }
  // the tower's flanks where the low part stands back from it and is lower
  for (const [s, end, d] of [[S.s[0], first, -1], [S.s[1], last, 1]] as [number, boolean, -1 | 1][]) if (!end) {
    side(F, BRICK, s, 0, LOW_TOP, LOW_SETBACK + BACK, 0, d); side(F, BRICK, s, LOW_TOP, PIER_TOP, BACK, 0, d); side(F, BRICK, s, LOW_TOP, TOWER_TOP, MANSARD_RUN - 0.1, BACK, d);
  }
}

/** Front 1, Plantage Muidergracht (read off the rectified 2023-01-02 run). */
const F1: Section[] = [
  {s: [0, 18.6], kind: 'tower', els: [slot(2.1), slot(3.8), bay(6.2, 2.65, 'corner'), slot(8.6), slot(10.3), bay(13.1, 2.65, 'garage'), slot(15.9), slot(17.55)]},
  {s: [18.6, 39.3], kind: 'low', els: [slot(19.8), bay(22.1, 2.65, 'glazed'), slot(24.6), slot(26.4), bay(28.9), slot(31.5, 0.9, 'door'), slot(33.6), bay(36.1), slot(38.4, 0.9, 'door')]},
  {s: [39.3, 69.3], kind: 'tall', els: [slot(40.6), bay(43.5, 2.65, 'glazed'), slot(46.2), slot(47.9), bay(50.5, 2.55), {s: 54.3, w: 2.6, k: 'mid', g: 'lobby'}, bay(58.1, 2.55), slot(60.7), slot(62.4), bay(65.1, 2.65, 'glazed'), slot(68)]},
  {s: [69.3, 90], kind: 'low', els: [slot(70.2), bay(72.5), slot(75, 0.9, 'door'), slot(77), bay(79.5), slot(82, 0.9, 'door'), slot(84), bay(86.5, 2.65, 'glazed'), slot(88.8)]},
  {s: [90, FRONTS[0].len], kind: 'tower', els: [slot(91.1), slot(92.8), bay(95.5, 2.65, 'garage'), slot(98.2), slot(99.9), bay(102.4, 2.65, 'corner'), slot(104.9), slot(106.7)]},
];
/** Front 2, Plantage Lepellaan. */
const F2: Section[] = [
  {s: [0, 14.3], kind: 'tower', els: [slot(1.5), bay(3.7, 2.2), slot(5.9), slot(7.7, 0.9, 'door'), bay(10.4), slot(13)]},
  {s: [14.3, 33.4], kind: 'low', els: [slot(15.3, 0.95, 'door'), bay(17.8, 2.85), slot(20.5, 1.7), bay(23.4, 2.85), slot(26.4, 1.7), bay(29.4, 2.85), slot(32.2, 1.6)]},
  {s: [33.4, 58], kind: 'tower', els: [slot(35.1, 1.7, 'door'), bay(38.1, 2.8), slot(41.1, 1.7), bay(44.1, 2.8), bay(47.7, 2.8), slot(50.6, 1.7), bay(53.7, 2.8), slot(56.5, 1.7, 'door')]},
  {s: [58, 76.7], kind: 'low', els: [slot(59.1, 1.6), bay(62, 2.8), slot(65.1, 1.7), bay(68.1, 2.8), slot(70.6, 1.1, 'door'), bay(73.3, 2.8), slot(75.8)]},
  {s: [76.7, FRONTS[1].len], kind: 'tower', els: [slot(78.1), bay(80.8), slot(83.6, 0.9, 'door'), bay(86.6, 2.65, 'corner'), slot(89.6)]},
];
/** Front 3, Plantage Middenlaan: wide bays every 7.2 m round the middle one at 54.3, the colonnade under the middle three. */
const MID = 54.3, P3 = 7.2;
const f3bay = (k: number, l: Ground = 'door', g: Ground = 'home', r: Ground = 'home'): El[] => [slot(MID + k * P3 - 2.68, 0.88, l), bay(MID + k * P3, 2.65, g), slot(MID + k * P3 + 2.68, 0.88, r)];
const open = (a: number, b: number): El => ({s: (a + b) / 2, w: b - a, k: 'bay', g: 'open'});
const COLONNADE: [number, number][] = [[45.8, 48.5], [49.4, 50.3], [51.2, 57.4], [58.3, 59.2], [60.1, 62.8]];
const F3: Section[] = [
  {s: [0, 15.1], kind: 'tower', els: [...f3bay(-7, 'home'), ...f3bay(-6)]},
  {s: [15.1, 43.2], kind: 'low', els: [...f3bay(-5), ...f3bay(-4), ...f3bay(-3), ...f3bay(-2, 'lobbyDoor', 'lobby', 'lobby')]},
  {s: [43.2, 65.4], kind: 'tower', els: [...f3bay(-1), ...f3bay(0), ...f3bay(1)], base: [slot(44.42, 0.88, 'lobby'), ...COLONNADE.map(([a, b]) => open(a, b)), slot(64.18, 0.88, 'lobby')]},
  {s: [65.4, 93.5], kind: 'low', els: [...f3bay(2, 'lobby', 'lobby', 'lobbyDoor'), ...f3bay(3), ...f3bay(4), ...f3bay(5)]},
  {s: [93.5, FRONTS[2].len], kind: 'tower', els: [...f3bay(6), ...f3bay(7)]},
];
/** Front 4, the west side. */
const F4: Section[] = [
  {s: [0, 13.7], kind: 'tower', els: [slot(1.4), bay(4, 2.9, 'corner'), slot(7, 1.1, 'door'), bay(9.7), slot(12.2)]},
  {s: [13.7, 31.5], kind: 'low', els: [slot(14.7), bay(17.3, 2.8), bay(21.7, 2.8), slot(25, 1.7), bay(28.1, 2.8), slot(30.6, 1.2)]},
  {s: [31.5, 57], kind: 'tower', els: [slot(33.5, 1.7, 'door'), bay(36.9, 2.8), slot(39.7), bay(42.3), bay(46.4, 2.8), slot(49.6, 1.7), bay(52.5, 2.7), slot(55.3, 1.7, 'door')]},
  {s: [57, 76.2], kind: 'low', els: [slot(58.2, 1.6), bay(61.1, 2.7), slot(63.9, 1.7), bay(67, 2.7), slot(69.9, 1.6), bay(72.7, 2.7), slot(75.3)]},
  {s: [76.2, FRONTS[3].len], kind: 'tower', els: [slot(77.4), bay(80, 2.6), slot(82.6), slot(84.4, 0.9, 'door'), bay(87.1, 2.6), slot(89.8)]},
];

/** Plan (u, v): u along front 1 from its left end, v into the block; the court and the old home are laid out in it. */
const A0 = FRONTS[0], at2 = (u: number, v: number): P2 => [A0.a[0] + A0.t[0] * u - A0.n[0] * v, A0.a[1] + A0.t[1] * u - A0.n[1] * v];
function wallFr(p: P2, q: P2): FR & Fr {
  const a = at2(...p), c = at2(...q), len = Math.hypot(c[0] - a[0], c[1] - a[1]), t: P2 = [(c[0] - a[0]) / len, (c[1] - a[1]) / len], n: P2 = [-t[1], t[0]];
  return {f: {origin: a, tangent: t, n}, len, a, t, n};
}
/** The court outline (3DBAG ground surface, squared), counter-clockwise walls facing the court; the notch behind the colonnade is 11.5 m deep. */
const COURT: P2[] = [[16.1, 15.2], [16.1, 70.9], [41.1, 70.9], [41.1, 79.9], [69.5, 79.9], [69.5, 70.9], [92.5, 70.9], [92.5, 15.2]];
/** The court lies about a metre above the street (steps and a ramp in the colonnade). */
const COURT_Y = 0.95, CEILING = 6.05;

function courtWalls(b: BuildingTools) {
  COURT.forEach((p, i) => {
    const F = wallFr(p, COURT[(i + 1) % COURT.length]), gate = i === 3;
    const wall = face(F, gate ? CEILING : 0, FLAT, BRICK), n = Math.max(1, Math.round(F.len / 3.7));
    for (let k = 0; k < n; k++) {
      const s = F.len * (k + 0.5) / n, y0 = gate ? 7.6 : 1.3;
      wall.holes.push({t0: s - 0.75, t1: s + 0.75, y0, y1: 21.3, depth: 0.3, back: PANEL});
      for (const y of [1.3, 4.5, 7.7, 10.6, 13.6, 16.6, 19.4]) if (y >= y0) panes(F, s - 0.75, s + 0.75, y + 0.1, y + 1.85, -0.25, 1, 0, GLASS, null);
    }
    // white gallery bands along the storeys
    // stacks of white balconies, seen from the street through the colonnade
    for (let k = 0, m = Math.max(1, Math.round(F.len / 7.4)); k < m; k++) for (const y of [6.5, 9.6, 12.6, 15.6, 18.5]) {
      const s = F.len * (k + 0.5) / m, w = Math.min(3.6, F.len - 0.6) / 2;
      boxAt(F, WHITE, s - w, s + w, y, y + 0.9, 0, 0.9, {bottom: SOFFIT});
    }
  });
}

/** The colonnade behind front 3: ramp and steps up to the court, side walls, ceiling, the inner columns and the beams at both ends. */
function colonnade() {
  const F = FRONTS[2], [l, r] = [COLONNADE[0][0], COLONNADE[4][1]], end = -11.5, y = COURT_Y, ml = COLONNADE[1][0] - 0.45, mr = COLONNADE[3][1] + 0.45;
  poly(F, SOFFIT, [[l, CEILING, end], [r, CEILING, end], [r, CEILING, -0.06], [l, CEILING, -0.06]]);
  front(F, TAN, l, r, CEILING, BAND[0], -0.06);
  poly(F, PAVE, [[ml, 0.06, 0], [mr, 0.06, 0], [mr, y, -9], [ml, y, -9]]); topFace(F, PAVE, ml, mr, y, end, -9);
  for (const [a, c, inner, d] of [[l, ml, ml, 1], [mr, r, mr, -1]] as [number, number, number, -1 | 1][]) {
    for (let k = 0; k < 4; k++) boxAt(F, PAVE, a, c, k * y / 4, (k + 1) * y / 4, k === 3 ? end : -0.95 - (k + 1) * 0.35, -0.95 - k * 0.35, {l: false, r: false, bottom: false});
    side(F, PAVE, inner, 0, y, -9, -2, d);
  }
  // glazed flanks between brick ends
  for (const [s, d] of [[l, 1], [r, -1]] as [number, -1 | 1][]) {
    side(F, BRICK, s, 0, CEILING, -2.2, -0.9, d); side(F, BRICK, s, 0, CEILING, end, end + 1.3, d); side(F, TAN, s, 0, CEILING, end + 1.3, -2.2, d);
    for (let k = 0; k < 4; k++) { const a = -2.3 - k * 1.95; for (const [y0, y1] of [[y + 0.2, 3.5], [3.65, 5.9]]) { side(F, GLASS, s + d * 0.05, y0, y1, a - 1.8, a, d); topFace(F, TAN, Math.min(s, s + d * 0.07), Math.max(s, s + d * 0.07), y0, a - 1.8, a); } }
  }
  for (const s of [46.9, 50.9, 57.7, 61.7]) boxAt(F, TAN, s - 0.3, s + 0.3, 0, CEILING, -10.6, -10, {top: false, bottom: false, back: true});
}

/** The front wing of the old Sint Jacob home in the court: brown-purple brick, tall windows, the stone portal opposite the colonnade. */
function oldHome(b: BuildingTools) {
  const u0 = 45.9, u1 = 64.5, v0 = 15.3, v1 = 68.7, eaves = 18.4, ridge = 24.1, uc = (u0 + u1) / 2;
  const win = {depth: 0.2, edge: 0, frame: TAN, cols: 2, back: GLASS, bar: 0.12} as const;
  const main = wallFr([u1, v1], [u0, v1]), mf = face(main, 0, eaves, OLD);
  for (const k of [-2, -1, 1, 2]) for (const [y, h] of [[COURT_Y + 0.3, 3.4], [6.3, 3], [10.6, 2.8], [14.4, 2.6]]) opening(b, mf, main.len / 2 + k * 3.6, y, 1.35, h, {...win, bars: [h * 0.7]});
  for (const [y, h] of [[8, 2], [11, 2.4], [14.4, 2.6]]) opening(b, mf, main.len / 2, y, 1.6, h, win);
  // the portal: two piers, an entablature and a broken pediment with a crest, the door and its fanlight between them
  const c = main.len / 2;
  front(main, PANEL, c - 1.1, c + 1.1, COURT_Y, 5.5, 0.06);
  for (const d of [-1, 1]) {
    boxAt(main, TAN, ...(d < 0 ? [c - 1.95, c - 1.1] : [c + 1.1, c + 1.95]) as [number, number], COURT_Y, 5.5, 0, 0.5, {bottom: false});
  }
  boxAt(main, TAN, c - 1.1, c + 1.1, 3.75, 4.05, 0, 0.25); panes(main, c - 0.95, c + 0.95, COURT_Y + 0.15, 3.7, 0.11, 2, 0.12); panes(main, c - 0.95, c + 0.95, 4.15, 5.35, 0.11);
  boxAt(main, TAN, c - 2.1, c + 2.1, 5.5, 5.9, 0, 0.65);
  const pts: [number, number][] = [[c - 2.2, 5.9], [c + 2.2, 5.9], [c, 7.1]];
  poly(main, TAN, pts.map(([s, y]) => [s, y, 0.6] as V3));
  poly(main, TAN, [[c - 2.2, 5.9, 0.6], [c, 7.1, 0.6], [c, 7.1, 0], [c - 2.2, 5.9, 0]]); poly(main, TAN, [[c, 7.1, 0.6], [c + 2.2, 5.9, 0.6], [c + 2.2, 5.9, 0], [c, 7.1, 0]]);
  boxAt(main, TAN, c - 0.55, c + 0.55, 6.2, 7.6, 0, 0.75);
  boxAt(main, TAN, 0, main.len, 9.75, 10.05, 0, 0.12); boxAt(main, TAN, 0, main.len, eaves - 0.35, eaves, 0, 0.25);
  // gable over the front, the long sides, and the two short cross wings
  poly(main, OLD, [[0, eaves, 0], [main.len, eaves, 0], [c, ridge, 0]]);
  const wings: [number, number, number][] = [[38.9, u0, -1], [u1, 71.9, 1]];
  for (const [p, q, blocked] of [[[u0, v1], [u0, v0], 0], [[u1, v0], [u1, v1], 1]] as [P2, P2, number][]) {
    const F = wallFr(p, q), wf = face(F, 0, eaves, OLD), n = 11;
    for (let k = 0; k < n; k++) {
      const s = F.len * (k + 0.5) / n, v = blocked ? v0 + s : v1 - s;
      if (v > 39.6 && v < 54.4) continue;
      for (const [y, h] of [[1.3, 3.3], [6.3, 3], [10.6, 2.8], [14.4, 2.6]]) opening(b, wf, s, y, 1.4, h, {depth: 0.2, edge: 0, back: GLASS});
    }
  }
  /** A roof plane over plan points (u, v, y), always turned to face up. */
  const roofQuad = (pp: V3[], c2: Col) => {
    const v = pp.map(([u, vv, y]) => { const a = at2(u, vv); return [a[0], y, a[1]]; }), pos: number[] = [];
    const up = (v[1][2] - v[0][2]) * (v[2][0] - v[0][0]) - (v[1][0] - v[0][0]) * (v[2][2] - v[0][2]);
    if (up < 0) v.reverse();
    for (let i = 1; i + 1 < v.length; i++) pos.push(...v[0], ...v[i], ...v[i + 1]);
    b.add(geom(pos), c2);
  };
  roofQuad([[u0, v0, eaves], [uc, v0, ridge], [uc, v1, ridge], [u0, v1, eaves]], TILES);
  roofQuad([[u1, v0, eaves], [uc, v0, ridge], [uc, v1, ridge], [u1, v1, eaves]], TILES);
  // the back gable, against the south wing and just over its roof
  const rear = wallFr([u0, v0], [u1, v0]);
  poly(rear, OLD, [[0, 0, 0], [rear.len, 0, 0], [rear.len, eaves, 0], [c, ridge, 0], [0, eaves, 0]]);
  for (const [a, c2, d] of wings) {
    const out = d < 0 ? a : c2, inn = d < 0 ? c2 : a, va = 40.5, vb = 53.6, vm = (va + vb) / 2, wy = 18.2, h = 20.5;
    const walls: [P2, P2][] = d < 0 ? [[[inn, vb], [out, vb]], [[out, vb], [out, va]], [[out, va], [inn, va]]] : [[[inn, va], [out, va]], [[out, va], [out, vb]], [[out, vb], [inn, vb]]];
    for (const [p, q] of walls) {
      const F = wallFr(p, q), wf = face(F, 0, wy, OLD), n = F.len > 9 ? 3 : 1;
      for (let k = 0; k < n; k++) for (const [y, hh] of [[1.3, 3.3], [6.3, 3], [10.6, 2.8], [14.4, 2.6]]) opening(b, wf, F.len * (k + 0.5) / n, y, 1.4, hh, {depth: 0.2, edge: 0, back: GLASS});
    }
    const up = (pp: V3[]) => roofQuad(pp, TILES), rid = d < 0 ? out + 2.6 : out - 2.6;
    up([[out, va, wy], [rid, vm - 3.5, h], [rid, vm + 3.5, h], [out, vb, wy]]);
    up([[inn, va, wy], [inn, vm - 3.5, h], [rid, vm - 3.5, h], [out, va, wy]]);
    up([[out, vb, wy], [rid, vm + 3.5, h], [inn, vm + 3.5, h], [inn, vb, wy]]);
    up([[rid, vm - 3.5, h], [inn, vm - 3.5, h], [inn, vm + 3.5, h], [rid, vm + 3.5, h]]);
  }
}

function roofs(b: BuildingTools, fronts: Section[][]) {
  const pts: P2[] = [];
  const add = (F: Fr, s: number, o: number) => { const p = xyz(F, [s, 0, o]); pts.push([p[0], p[2]]); };
  FRONTS.forEach((F, i) => fronts[i].forEach((S, k) => {
    const o = S.kind === 'low' ? MANSARD_RUN : BACK;
    add(F, k === 0 ? -BACK : S.s[0], o); if (k < fronts[i].length - 1) add(F, S.s[1], o);
  }));
  const shape = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  // the court, closed over the seam where the old home meets the south wing
  shape.holes.push(new T.Path(COURT.map(p => { const q = at2(...p); return new T.Vector2(q[0], q[1]); })));
  b.add(upwardRoofPlane(shape, FLAT), ROOF);
  // lift and stair heads (3DBAG): the tall one behind the Muidergracht middle tower, small ones along the ring
  for (const [u0, u1, v0, v1, top] of [[47.2, 62, 4.3, 14.8, 24.25], [15.8, 18.4, 12.6, 16.9 - 1.8, 24], [90.7, 92.9, 12.6, 14.9, 23.9], [36, 38.9, 73.3, 76.8, 24], [70.3, 72.8, 73.4, 76.6, 24.2], [4.5, 6.5, 82, 83.7, 23.9], [102.6, 104.7, 82, 83.6, 23.9]]) {
    const F = wallFr([u0, v0], [u1, v0]), d = v1 - v0;
    boxAt(F, ZINC, 0, u1 - u0, FLAT - 0.02, top, -d, 0, {back: true, bottom: false});
  }
  const court = new T.Shape(COURT.map(p => { const q = at2(...p); return new T.Vector2(q[0], q[1]); }));
  b.add(upwardRoofPlane(court, COURT_Y), PAVE);
}

export function buildSintJacobPlantage(_w: number, _d: number, b: BuildingTools) {
  SOUP = new Map(); resetFaces();
  const all = [F1, F2, F3, F4];
  all.forEach((secs, i) => secs.forEach(S => section(FRONTS[i], S)));
  colonnade(); courtWalls(b); oldHome(b); roofs(b, all);
  flushFaces(b);
  for (const [c, pos] of SOUP) b.add(geom(pos), c);
}
