import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import type {GothicWindow} from './gothic-wall';
import {addPolys, type Col, type FR} from './modern-front-kit';
import {BRICK, IRON, PALE, PLINTH, RELIEF, SKIN, SLATE, column, cutWall, disc, frustum, hole, poly, put, ringSlab, skin, slab, type Pt} from './monument-front-kit';

/**
 * De Bijenkorf (J.A. van Straaten, 1914), Dam 1. One pavilion design stands five times: at both ends of the Damrak front, in its middle, on the
 * Dam and on the Beursplein; two three-bay wings with dormers join them. Plan: the registered outline (retail-cinema-footprints.json). Roofs:
 * national height survey (corner roofs 34.6 m, wings 28.4, tower 43.5 beside its finial, courtyard 20.7 to 26.7). Fronts laid on the wall from
 * panoramas TMX7316010203-001658_pano_0000_002083, _002089 and _002097 (Damrak, 21 April 2020), TMX7316010203-002357_pano_0004_000014 (Dam,
 * 27 December 2021) and recording_2025-07-03_03-29-47_02692 (Beursplein, with the brick wing of the 1950s beside it).
 * Coordinates: +z to the Damrak, +x to the Dam. Guessed: the courtyard side, which no street shows.
 */
const SASH: Col = 'ochre', WOOD: Col = 'red', LEAD: Col = 'bronze', COPPER: Col = 'copper', DARK: Col = 'dark';
const BAY = 5.1;
type Shop = 'window' | 'entrance' | 'portal' | 'shutter';

/** A pair of sash windows either side of a stone mullion, cut into the wall. */
const pair = (t: number, y: number, h: number, w = 2.6): GothicWindow => hole(t, y, w, h);
function sashes(b: BuildingTools, F: FR, w: GothicWindow, plain = false) {
  const h = w.top - w.y, l = (w.w - 0.36) / 2, o = -0.17, q: {pts: [number, number, number][]}[] = [];
  const bar = (t0: number, t1: number, y0: number, y1: number) => q.push({pts: [[t0, y0, o], [t1, y0, o], [t1, y1, o], [t0, y1, o]]});
  slab(b, F.f, w.t, w.y, 0.36, h, 0.19, PALE, -0.25, 'post');
  for (const s of [-1, 1]) {
    const a = w.t + s * (0.18 + l / 2) - l / 2, c = a + l;
    bar(a, a + 0.09, w.y, w.top); bar(c - 0.09, c, w.y, w.top); bar(a, c, w.top - 0.09, w.top); bar(a, c, w.y, w.y + 0.1);
    if (!plain) { bar(a, c, w.y + h * 0.52, w.y + h * 0.52 + 0.1); bar((a + c) / 2 - 0.025, (a + c) / 2 + 0.025, w.y, w.top); bar(a, c, w.y + h * 0.77, w.y + h * 0.77 + 0.05); }
  }
  addPolys(b, F.f, q, SASH);
  slab(b, F.f, w.t, w.y - 0.16, w.w + 0.16, 0.16, 0.14, PALE, 0, true);
}
/** Ground floor of one bay: a shop window in a brown frame, an entrance with revolving doors, or a black shutter. */
function shopHole(t: number, k: Shop): GothicWindow { return hole(t, k === 'window' ? 0.8 : 0.16, 3.7, k === 'window' ? 3.8 : 4.44, {back: k === 'window' ? 'glass' : DARK}); }
function shop(b: BuildingTools, F: FR, w: GothicWindow, k: Shop) {
  const h = w.top - w.y;
  if (k === 'shutter') { for (let y = 0.5; y < 4.2; y += 0.6) slab(b, F.f, w.t, y, 3.6, 0.05, 0.05, IRON, -0.25, true); return; }
  if (k === 'portal') { // tall panelled door between dark glazing, stone shoulders under the lintel
    slab(b, F.f, w.t, 0.16, 2, 4.2, 0.12, WOOD, -0.3); slab(b, F.f, w.t, 0.16, 3.7, 0.14, 0.25, PALE, -0.3); for (const y of [1.1, 1.9, 2.7, 3.5]) slab(b, F.f, w.t, y, 2, 0.05, 0.05, DARK, -0.18, true);
    for (const s of [-1, 1]) { slab(b, F.f, w.t + s * 1.4, 0.3, 0.06, 4.1, 0.08, LEAD, -0.3); poly(b, F.f, w.t + s * 1.85, w.top - 0.45, s < 0 ? [[0, 0], [0.4, 0.45], [0, 0.45]] : [[0, 0], [0, 0.45], [-0.4, 0.45]], 0.28, PALE, -0.2); }
    return;
  }
  const c = k === 'window' ? WOOD : LEAD;
  for (const s of [-1, 1]) slab(b, F.f, w.t + s * 1.76, w.y, 0.18, h, 0.2, c, -0.22, 'post');
  slab(b, F.f, w.t, w.top - 0.2, 3.7, 0.2, 0.2, c, -0.22, true); if (k === 'window') { slab(b, F.f, w.t, w.y, 3.7, 0.16, 0.24, c, -0.22, true); return; }
  // brown lattice doors, folded open to either side of a glazed drum
  put(b, F.f, new T.CylinderGeometry(0.95, 0.95, 3.1, 10, 1, true, -Math.PI / 2, Math.PI), w.t, 1.7, -0.25, 'glass');
  for (const s of [-1, 1]) slab(b, F.f, w.t + s * 1.35, 0.12, 0.62, 3.3, 0.12, WOOD, -0.25);
  slab(b, F.f, w.t, 3.3, 2.1, 0.22, 0.95, LEAD, -0.25); for (const s of [-1, 0, 1]) slab(b, F.f, w.t + s * 0.9, 0.15, 0.08, 3.15, s ? 0.2 : 0.8, LEAD, -0.2);
}
/** A swag of carved fruit hung between two points. */
function swag(b: BuildingTools, F: FR, t: number, y: number, w = 1.7) {
  const n = 6, at = (i: number, k: number): Pt => { const u = i / n * 2 - 1; return [u * w / 2, -k * (1 - u * u) - 0.02]; };
  poly(b, F.f, t, y, [...Array.from({length: n + 1}, (_, i) => at(i, 0.42)), ...Array.from({length: n + 1}, (_, i): Pt => { const p = at(n - i, 0.14); return [p[0], p[1] + 0.12]; })], 0.13, RELIEF);
}
/** The white letters on the main cornice, as strokes in a 1 by 1 box. */
const STROKES: Record<string, Pt[][]> = {
  D: [[[0, 0], [0, 1], [0.55, 1], [0.92, 0.75], [0.92, 0.25], [0.55, 0], [0, 0]]], E: [[[0.85, 0], [0, 0], [0, 1], [0.85, 1]], [[0, 0.5], [0.75, 0.5]]], F: [[[0, 0], [0, 1], [0.85, 1]], [[0, 0.5], [0.75, 0.5]]],
  B: [[[0, 0], [0, 1], [0.6, 1], [0.82, 0.76], [0.6, 0.53], [0, 0.53]], [[0.6, 0.53], [0.92, 0.27], [0.65, 0], [0, 0]]], I: [[[0, 0], [0, 1]]], J: [[[0.5, 1], [0.5, 0.25], [0.3, 0], [0, 0.05]]],
  N: [[[0, 0], [0, 1], [0.85, 0], [0.85, 1]]], K: [[[0, 0], [0, 1]], [[0.85, 1], [0.05, 0.45]], [[0.3, 0.62], [0.9, 0]]], O: [[[0.3, 0], [0, 0.3], [0, 0.7], [0.3, 1], [0.65, 1], [0.95, 0.7], [0.95, 0.3], [0.65, 0], [0.3, 0]]],
  R: [[[0, 0], [0, 1], [0.6, 1], [0.86, 0.75], [0.6, 0.47], [0, 0.47]], [[0.45, 0.47], [0.9, 0]]],
};
const WIDTH: Record<string, number> = {I: 0.5, J: 0.88, ' ': 0.3};
function lettering(b: BuildingTools, F: FR, text: string, t: number, y: number, width: number, h: number, out: number) {
  const adv = (c: string) => WIDTH[c] ?? 1.28, sum = [...text].reduce((n, c) => n + adv(c), -0.33), k = width / sum; let u = t - width / 2;
  for (const c of text) {
    for (const line of STROKES[c] ?? []) for (let i = 1; i < line.length; i++) {
      const [p, q] = [line[i - 1], line[i]], dx = (q[0] - p[0]) * k, dy = (q[1] - p[1]) * h;
      put(b, F.f, new T.BoxGeometry(Math.hypot(dx, dy) + 0.2, 0.23, 0.16).rotateZ(Math.atan2(dy, dx)), u + (p[0] + q[0]) / 2 * k, y + (p[1] + q[1]) / 2 * h, out + 0.002 * i, SASH);
    }
    u += adv(c) * k;
  }
}
function dentils(b: BuildingTools, F: FR, t0: number, t1: number, y: number, out: number) {
  const n = Math.round((t1 - t0) / 0.5);
  for (let i = 0; i < n; i++) slab(b, F.f, t0 + (t1 - t0) * (i + 0.5) / n, y, 0.22, 0.32, out, RELIEF, 0);
}
/** Copper-green balcony on stone brackets. */
function balcony(b: BuildingTools, F: FR, t: number, y: number, w: number, d: number, c: Col) {
  slab(b, F.f, t, y - 0.2, w + 0.1, 0.22, d + 0.05, PALE); for (const s of [-1, 0, 1]) slab(b, F.f, t + s * (w / 2 - 0.25), y - 0.62, 0.24, 0.42, d * 0.8, RELIEF);
  for (const h of [0.08, 0.82]) { slab(b, F.f, t, y + h, w, 0.07, 0.07, c, d - 0.07); for (const s of [-1, 1]) slab(b, F.f, t + s * (w / 2 - 0.035), y + h, 0.07, 0.07, d - 0.07, c); }
  const q: {pts: [number, number, number][]}[] = [], add = (p: [number, number, number][]) => q.push({pts: p}, {pts: [...p].reverse()}), n = Math.round(w / 0.2);
  for (let i = 0; i <= n; i++) { const x = t - w / 2 + 0.04 + (w - 0.08) * i / n; add([[x - 0.02, y, d - 0.035], [x + 0.02, y, d - 0.035], [x + 0.02, y + 0.85, d - 0.035], [x - 0.02, y + 0.85, d - 0.035]]); }
  for (const s of [-1, 1]) for (let o = 0.15; o < d - 0.1; o += 0.2) { const x = t + s * (w / 2 - 0.035); add([[x, y, o], [x, y, o + 0.04], [x, y + 0.85, o + 0.04], [x, y + 0.85, o]]); }
  addPolys(b, F.f, q, c); ringSlab(b, F.f, t, y + 0.47, 0.16, 0.26, 0.05, c, d - 0.02, 8);
}
function urn(b: BuildingTools, F: FR, t: number, y: number, out: number, k = 1) {
  put(b, F.f, new T.LatheGeometry(([[0.2, 0], [0.16, 0.15], [0.42, 0.45], [0.4, 0.75], [0.25, 0.85], [0.3, 1.1], [0, 1.45]] as Pt[]).map(p => new T.Vector2(p[0] * k, p[1] * k)), 8), t, y, out, RELIEF);
}
const arc = (w: number, h: number, n: number): Pt[] => { const R = (w * w + h * h) / (2 * h), a = Math.asin(w / R); return Array.from({length: n + 1}, (_, i): Pt => { const q = a - 2 * a * i / n; return [R * Math.sin(q), h - R + R * Math.cos(q)]; }); };

/** The five-bay pavilion: three middle bays run up into an attic under a segmental pediment. */
function pavilion(b: BuildingTools, F: FR, o: {shops: Shop[]; name?: boolean; portal?: boolean; bay?: number}) {
  const f = F.f, L = F.len, m = L / 2, p = o.bay ?? BAY, at = (k: number) => m + (k - 2) * p, half = 1.5 * p + 0.75, r0 = m - half, r1 = m + half, floors = [6.5, 10.4, 14.25];
  const curve = arc(half - 1.15, 3.35, 14), wins: GothicWindow[] = [], shops = o.shops.map((k, i) => shopHole(at(i), k)), attic: GothicWindow[] = [];
  for (let k = 0; k < 5; k++) { for (const y of floors) wins.push(pair(at(k), y, 2.75)); attic.push(pair(at(k), 20, 1.05)); if (k > 0 && k < 4) wins.push(pair(at(k), 22.1, 1.85)); }
  cutWall(b, F, [[0, 0], [L, 0], [L, 21.6], [r1, 21.6], [r1, 26.2], ...curve.map(([x, y]): Pt => [m + x, 26.2 + y]), [r0, 26.2], [r0, 21.6], [0, 21.6]], [...shops, ...wins, ...attic].sort((x, y) => x.t - y.t || x.y - y.y), PALE);
  shops.forEach((w, i) => shop(b, F, w, o.shops[i])); wins.forEach(w => sashes(b, F, w)); attic.forEach(w => sashes(b, F, w, true));
  slab(b, f, m, 0, 0.01, 0.01, 0.01, PLINTH);
  for (let k = 0; k <= 5; k++) {
    // stone piers between the bays, wider at the foot
    const t = m + (k - 2.5) * p, edge = k === 0 ? Math.max(0.55, t) : k === 5 ? Math.min(L - 0.55, t) : t, inner = k === 2 || k === 3;
    slab(b, f, edge, 0.02, 1.15, 0.6, 0.16, RELIEF); slab(b, f, edge, 6, 1.1, 11.3, 0.2, PALE, 0, 'post'); slab(b, f, edge, 16.95, 1.2, 0.3, 0.27, PALE);
    if (inner) { slab(b, f, edge, 8.6, 0.42, 7.9, 0.27, RELIEF, 0, 'post'); for (let y = 8.9; y < 16.4; y += 0.72) put(b, f, new T.IcosahedronGeometry(0.25, 0).scale(1, 1.1, 0.5), edge, y, 0.28, RELIEF); }
    if (k > 0 && k < 5) { slab(b, f, k === 1 ? r0 + 0.5 : k === 4 ? r1 - 0.5 : t, 19.95, 0.95, 4.75, 0.18, PALE, 0, 'post'); }
    if (inner || o.portal && k > 0 && k < 5) { slab(b, f, t, 5, 1, 1.05, 0.85, RELIEF); slab(b, f, t, 6.02, 1, 0.9, 0.9, PALE); urn(b, F, t, 6.95, 0.5, 1.05); }
  }
  for (let k = 0; k < 5; k++) {
    const t = at(k), side = k !== 2;
    if (side) for (const s of [-1, 1]) { slab(b, f, t + s * 1.68, 6.1, 0.72, 11, 0.05, BRICK, 0, 'post'); if (k > 0 && k < 4) slab(b, f, t + s * 1.68, 21.35, 0.72, 2.85, 0.05, BRICK, 0, 'post'); }
    slab(b, f, t, 4.5, 0.62, 1.05, 0.2, RELIEF); for (const s of [-1, 1]) slab(b, f, t + s * 1.05, 4.62, 0.06, 0.85, 0.05, RELIEF, 0, true);
    if (k > 0 && k < 4) { if (side) for (const y of [10.05, 13.95]) swag(b, F, t, y); swag(b, F, t, 21.85); }
  }
  // the course over the shops, main entablature with its deep cornice, and the smaller one over the attic
  slab(b, f, m, 5.6, L + 0.2, 0.32, 0.36, PALE);
  slab(b, f, m, 17.35, L + 0.1, 0.35, 0.3, PALE); slab(b, f, m, 18.5, L + 0.3, 0.3, 0.4, PALE); slab(b, f, m, 19.15, L + 1.4, 0.3, 0.95, PALE); slab(b, f, m, 19.45, L + 1.7, 0.18, 1.1, LEAD);
  dentils(b, F, r0, r1, 18.82, 0.75);
  slab(b, f, m, 19.1, 2 * half + 0.5, 0.4, 1.2, PALE); slab(b, f, m, 19.5, 2 * half + 0.7, 0.2, 1.32, LEAD);
  slab(b, f, m, 24.7, 2 * half, 0.3, 0.26, PALE);
  for (const s of [-1, 1]) {
    const t0 = s < 0 ? r0 : m + 1.75, t1 = s < 0 ? m - 1.75 : r1; dentils(b, F, t0, t1, 25.35, 0.6); slab(b, f, (t0 + t1) / 2 + s * 0.35, 25.67, t1 - t0 + 0.7, 0.38, 0.85, PALE); slab(b, f, (t0 + t1) / 2 + s * 0.4, 26.05, t1 - t0 + 0.8, 0.14, 0.95, LEAD);
    slab(b, f, m + s * (half - 0.6), 26.19, 1.3, 0.5, 0.5, PALE, -0.4); urn(b, F, m + s * (half - 0.9), 26.6, -0.1, 0.6);
    // corner bays: balustrade between pedestals over the low attic
    const a = s < 0 ? 0 : r1, c = s < 0 ? r0 : L, w = c - a;
    slab(b, f, (a + c) / 2, 21.4, w, 0.35, 0.2, PALE); slab(b, f, (a + c) / 2, 22.55, w, 0.28, 0.42, PALE, -0.3); for (let i = 0; i < 9; i++) slab(b, f, a + w * (i + 0.5) / 9, 21.7, 0.2, 0.86, 0.2, RELIEF, -0.2);
    const e = s < 0 ? 0.55 : L - 0.55; slab(b, f, e, 19.7, 1.1, 3.2, 0.24, PALE); put(b, f, new T.BoxGeometry(1.25, 1.35, 0.95), e, 22.45, -0.2, PALE); urn(b, F, e, 23.1, -0.2, 0.9);
  }
  // curved cornice in short straight stones, each with its dentils
  for (let i = 0; i < 14; i++) {
    const [u, v] = [curve[i], curve[i + 1]], l = Math.hypot(u[0] - v[0], u[1] - v[1]), g = Math.atan2(u[1] - v[1], u[0] - v[0]), x = m + (u[0] + v[0]) / 2, y = 26.2 + (u[1] + v[1]) / 2;
    put(b, f, new T.BoxGeometry(l + 0.1, 0.42, 1.25).rotateZ(g), x, y - 0.05, 0.2, PALE); put(b, f, new T.BoxGeometry(l + 0.12, 0.12, 1.35).rotateZ(g), x, y + 0.21, 0.2, LEAD);
    for (const k of [-0.25, 0.25]) put(b, f, new T.BoxGeometry(0.22, 0.32, 0.6).translate(k * l, 0, 0).rotateZ(g), x + Math.sin(g) * 0.4, y - Math.cos(g) * 0.4, 0.3, RELIEF);
  }
  // round light in a carved wreath
  disc(b, f, m, 26.5, 0.66, 0.1, 'glass', 0, 14); ringSlab(b, f, m, 26.5, 0.64, 0.92, 0.35, PALE, 0, 14);
  for (let i = 0; i < 3; i++) put(b, f, new T.BoxGeometry(0.06, 1.3, 0.05).rotateZ(i * Math.PI / 3), m, 26.5, 0.14, SASH);
  for (let i = 0; i < 11; i++) { const a = -0.5 + (Math.PI + 1) * i / 10; put(b, f, new T.IcosahedronGeometry(0.4, 0).scale(1, 1, 0.5), m + 1.3 * Math.cos(a), 26.5 + 1.25 * Math.sin(a), 0.12, RELIEF); }
  slab(b, f, m, 25.1, 3, 0.45, 0.2, RELIEF);
  if (o.portal) for (const k of [1, 2, 3]) balcony(b, F, at(k), 6.1, p - 1.02, 0.95, IRON); else balcony(b, F, at(2), 6.1, p - 1.02, 0.95, COPPER);
  for (const y of [10.35, 14.2]) balcony(b, F, at(2), y, 3.2, 0.85, COPPER);
  if (o.name) lettering(b, F, 'DE BIJENKORF', m, 20.05, 14.2, 1.05, 0.95);
  // the attic runs back as one block under a lead barrel roof
  const s = new T.Shape([[-half, 21], [half, 21], [half, 26.1], ...curve.map(([x, y]): Pt => [x, 26.1 + y]), [-half, 26.1]].map(q => new T.Vector2(q[0], q[1])));
  put(b, f, new T.ExtrudeGeometry(s, {depth: 4.6, bevelEnabled: false}), m, 0, -4.95, PALE);
  put(b, f, new T.ExtrudeGeometry(new T.Shape([[-half - 0.1, 26.02], [half + 0.1, 26.02], ...curve.map(([x, y]): Pt => [x, 26.2 + y])].map(q => new T.Vector2(q[0], q[1]))), {depth: 4.3, bevelEnabled: false}), m, 0, -4.75, LEAD);
}

/** Three-bay wing between two pavilions: lower entablature, brick attic, white dormers in the slates. */
function wing(b: BuildingTools, F: FR) {
  const f = F.f, L = F.len, m = L / 2, p = 4.85, at = (k: number) => m + (k - 1) * p, wins: GothicWindow[] = [], attic: GothicWindow[] = [], shops = [0, 1, 2].map(k => shopHole(at(k), 'window'));
  for (let k = 0; k < 3; k++) { for (const y of [6.3, 9.85, 13.4]) wins.push(pair(at(k), y, 2.5, 2.45)); attic.push(pair(at(k), 18.55, 1.1, 2.45)); }
  cutWall(b, F, [[0, 0], [L, 0], [L, 18.1], [0, 18.1]], [...shops, ...wins].sort((x, y) => x.t - y.t || x.y - y.y), PALE); cutWall(b, F, [[0, 18.1], [L, 18.1], [L, 20.3], [0, 20.3]], attic, BRICK);
  shops.forEach(w => shop(b, F, w, 'window')); wins.forEach(w => sashes(b, F, w)); attic.forEach(w => sashes(b, F, w, true));
  for (let k = 0; k <= 3; k++) { const t = Math.min(L - 0.5, Math.max(0.5, m + (k - 1.5) * p)); slab(b, f, t, 0.02, 1.05, 0.55, 0.14, RELIEF); slab(b, f, t, 5.9, 1, 10.5, 0.16, PALE, 0, 'post'); }
  for (let k = 0; k < 3; k++) { for (const s of [-1, 1]) slab(b, f, at(k) + s * 1.55, 5.9, 0.62, 10.45, 0.05, BRICK, 0, 'post'); slab(b, f, at(k), 4.5, 0.55, 1.05, 0.18, RELIEF); }
  slab(b, f, m, 5.6, L, 0.32, 0.3, PALE); slab(b, f, m, 16.35, L, 0.3, 0.24, PALE); slab(b, f, m, 17.55, L, 0.4, 0.5, PALE); slab(b, f, m, 17.95, L, 0.14, 0.6, LEAD); slab(b, f, m, 20.05, L, 0.35, 0.24, PALE);
  for (let k = 0; k < 3; k++) {
    const t = at(k); put(b, f, new T.BoxGeometry(1.75, 1.5, 2.6), t, 21.15, -2, SASH); slab(b, f, t, 20.6, 1.2, 1.15, 0.04, DARK, -0.7); for (const q of [-0.62, 0, 0.62]) slab(b, f, t + q, 20.55, 0.11, 1.25, 0.09, SASH, -0.7);
    poly(b, f, t, 21.9, [[-1.05, 0], [1.05, 0], [0, 0.62]], 2.2, SASH, -2.8);
    if (k < 2) { put(b, f, new T.CylinderGeometry(0.5, 0.5, 1.2, 10).rotateX(Math.PI / 2), t + p / 2, 22.3, -1.9, LEAD); disc(b, f, t + p / 2, 22.3, 0.34, 0.05, DARK, -1.3, 10); }
  }
}

/** Steep corner roof with its small stacks. */
function cornerRoof(b: BuildingTools, x: number, z: number) {
  frustum(b, x, z, [12.75, 11.9, 21.5], [5.2, 3.6, 34.4]); b.box(x, 34.35, z, 10.7, 0.35, 7.5, LEAD);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    b.box(x + sx * 4.8, 34.1, z + sz * 3.2, 0.95, 2.6, 0.95, LEAD); b.box(x + sx * 4.8, 36.7, z + sz * 3.2, 1.3, 0.35, 1.3, PALE);
    const g = new T.BoxGeometry(0.32, 0.22, 1), a = new T.Vector3(x + sx * 12.7, 21.7, z + sz * 11.85), c = new T.Vector3(x + sx * 5.2, 34.4, z + sz * 3.6), d = c.clone().sub(a);
    g.scale(1, 1, d.length()).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), d.normalize())); const q = a.add(c).multiplyScalar(0.5); b.add(g, LEAD, q.x, q.y, q.z);
  }
}

/** Lead-clad tower over the main entrance: pedimented base, arched lantern with volutes, small dome. */
function tower(b: BuildingTools, x: number, z: number) {
  b.box(x, 27.5, z, 5.7, 8.6, 5.7, LEAD); b.box(x, 36.1, z, 6.7, 0.75, 6.7, PALE); b.box(x, 35.2, z, 6.1, 0.3, 6.1, PALE);
  b.box(x, 36.8, z, 3.5, 4.2, 3.5, LEAD); b.box(x, 41, z, 4.3, 0.4, 4.3, PALE); b.add(new T.SphereGeometry(1.75, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.25, 1), LEAD, x, 41.35, z);
  b.add(new T.CylinderGeometry(0.35, 0.45, 0.9, 8), PALE, x, 43.9, z); b.add(new T.ConeGeometry(0.25, 1.1, 6), LEAD, x, 44.85, z);
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2, n: Pt = [Math.sin(a), Math.cos(a)], t: Pt = [Math.cos(a), -Math.sin(a)], f = (d: number) => ({origin: [x + n[0] * d, z + n[1] * d] as Pt, tangent: t, n}), g = f(2.85), u = f(1.75);
    for (const s of [-2.3, -1.35, 1.35, 2.3]) slab(b, g, s, 29, 0.55, 6, 0.3, PALE); slab(b, g, 0, 29.5, 1.6, 4, 0.06, DARK); slab(b, g, 0, 33.6, 2.3, 0.3, 0.4, PALE); poly(b, g, 0, 33.9, [[-1.3, 0], [1.3, 0], [0, 0.85]], 0.4, PALE);
    poly(b, u, 0, 37.1, [[-0.55, 0], [0.55, 0], [0.55, 1.5], ...Array.from({length: 7}, (_, i): Pt => [0.55 * Math.cos(Math.PI * i / 6), 1.5 + 0.55 * Math.sin(Math.PI * i / 6)]).slice(1, 6), [-0.55, 1.5]], 0.06, DARK);
    for (const s of [-1, 1]) { slab(b, u, s * 0.85, 36.85, 0.3, 4.1, 0.16, PALE); slab(b, u, s * 1.55, 36.85, 0.4, 4.1, 0.2, PALE); }
    const c = a + Math.PI / 4, d = 3.35; b.add(new T.ConeGeometry(0.5, 2, 6), PALE, x + Math.sin(c) * d, 37.85, z + Math.cos(c) * d);
  }
}

/** Brick wing on the Beursplein: glass-brick stair in a rounded corner, shop front under a steel-blue fascia, dark overhanging top floor. */
function beurspleinWing(b: BuildingTools) {
  const x = -52.4, zs = -22, ze = -8.95, F = skin([x + SKIN, zs + 2.6], [x + SKIN, ze]), L = F.len, w = hole(L / 2 + 0.4, 0.3, 9.2, 4.3, {back: 'glass'});
  cutWall(b, F, [[0, 0], [L, 0], [L, 18.2], [0, 18.2]], [w], BRICK);
  for (const q of [-4.55, -1.5, 1.5, 4.55]) slab(b, F.f, w.t + q, 0.3, 0.1, 4.3, 0.14, IRON, -0.25, 'post');
  slab(b, F.f, L / 2, 4.6, L, 1.25, 0.2, PLINTH); slab(b, F.f, L / 2, 0, L, 0.3, 0.1, PLINTH);
  // rounded corner in glass bricks
  const r = 2.6, cx = x + r, cz = zs + r;
  b.add(new T.CylinderGeometry(r, r, 13.4, 16, 1, true, Math.PI, Math.PI / 2), 'canopyGlass', cx, 11.5, cz); b.add(new T.CylinderGeometry(r + 0.2, r + 0.2, 1.25, 16, 1, false, Math.PI, Math.PI / 2), PLINTH, cx, 5.2, cz); b.add(new T.CylinderGeometry(r - 0.5, r - 0.5, 4.6, 12, 1, true, Math.PI, Math.PI / 2), DARK, cx, 2.3, cz);
  for (const y of [6.6, 7.5, 8.4, 9.3, 10.2, 11.1, 12, 12.9, 13.8, 14.7, 15.6, 16.5, 17.4]) b.add(new T.CylinderGeometry(r + 0.05, r + 0.05, y === 10.2 ? 0.4 : 0.06, 16, 1, false, Math.PI, Math.PI / 2), LEAD, cx, y, cz);
  for (let i = 0; i <= 6; i++) { const a = Math.PI + Math.PI / 2 * i / 6; b.box(cx + Math.sin(a) * r, 5.8, cz + Math.cos(a) * r, 0.09, 12.4, 0.09, LEAD, a); }
  const plan = (k: number): Pt[] => [[-38, ze], [x - k, ze], ...Array.from({length: 7}, (_, i): Pt => { const a = Math.PI * 1.5 - Math.PI / 2 * i / 6; return [cx + Math.sin(a) * (r + k), cz + Math.cos(a) * (r + k)]; }), [-38, zs - k]];
  column(b, plan(0.15), 18.2, 0.3, LEAD); column(b, plan(-1), 18.5, 1.3, 'canopyGlass'); column(b, plan(0.1), 19.75, 1, IRON);
}

/** Pitched roof light in glazing bars, ridge along x. */
function glassRoof(b: BuildingTools, x: number, y: number, z: number, w: number, d: number, h: number) {
  b.add(new T.ExtrudeGeometry(new T.Shape([[-d / 2, 0], [d / 2, 0], [0, h]].map(q => new T.Vector2(q[0], q[1]))), {depth: w, bevelEnabled: false}).rotateY(Math.PI / 2).translate(-w / 2, 0, 0), 'canopyGlass', x, y - 0.03, z);
  b.box(x, y + h - 0.08, z, w, 0.12, 0.25, LEAD); const n = Math.round(w / 2.4), l = Math.hypot(d / 2, h), a = Math.atan2(h, d / 2);
  for (let i = 0; i <= n; i++) for (const s of [-1, 1]) b.add(new T.BoxGeometry(0.12, 0.08, l).rotateX(s * a), LEAD, x - w / 2 + 0.06 + (w - 0.12) * i / n, y + h / 2, z + s * d / 4);
}

export function buildBijenkorf(_w: number, _d: number, b: BuildingTools) {
  const i = SKIN, solid = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: Col = PALE) => b.box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, c);
  const ZL = 16.7, ZR = 17.1, ZM = 16.05, ZW = 15.35, XB = -52.45, XD = 58.55;
  solid(XB + i, -26.1, 0, 21.5, -8.9, ZL - i); solid(32.1, XD - i, 0, 21.5, -9.5 + i, ZR - i); solid(-11.5, 17.4, 0, 21.5, -6.9, ZM - i); solid(-26.2, 32.2, 0, 20.2, -7.3, ZW - i);
  solid(XB + 2.7, 45.6, 0, 20.65, -21.5, -7.1, BRICK);
  // the returns where a pavilion stands forward of its neighbour
  for (const [x, z, top] of [[-26.17, ZL, 21.5], [32.17, ZR, 21.5], [-11.43, ZM, 21.5], [17.33, ZM, 21.5]] as const) b.box(x, 0, z - 0.21, 0.14, top, 0.36, PALE);
  const five = (s: string): Shop[] => [...s].map(c => c === 'e' ? 'entrance' : c === 'p' ? 'portal' : c === 's' ? 'shutter' : 'window');
  pavilion(b, skin([XB + i, ZL - i], [-26.1, ZL - i], true, false), {shops: five('wwwww')});
  wing(b, skin([-26.1, ZW - i], [-11.5, ZW - i]));
  pavilion(b, skin([-11.5, ZM - i], [17.4, ZM - i]), {shops: five('wpppw'), name: true, portal: true, bay: 5.35});
  wing(b, skin([17.4, ZW - i], [32.1, ZW - i]));
  pavilion(b, skin([32.1, ZR - i], [XD - i, ZR - i], false, true), {shops: five('wwwww')});
  pavilion(b, skin([XD - i, ZR - i], [XD - i, -9.5 + i], true, true), {shops: five('wwees'), name: true});
  pavilion(b, skin([XB + i, -8.9], [XB + i, ZL - i], false, true), {shops: five('sweew'), name: true, bay: 5});
  beurspleinWing(b);
  // roofs: wings and middle under one long mansard, corner roofs, tower
  const s = new T.Shape(([[-14.75, 20.2], [-9.4, 28.3], [-6.4, 28.3], [-4, 26], [7.2, 25.4], [7.2, 20.2]] as Pt[]).map(q => new T.Vector2(q[0], q[1])));
  b.add(new T.ExtrudeGeometry(s, {depth: 60, bevelEnabled: false}).rotateY(Math.PI / 2), SLATE, -27, 0, 0); b.box(3, 28.25, 7.9, 60, 0.18, 3.3, LEAD);
  cornerRoof(b, -39.4, 3.9); cornerRoof(b, 45.4, 3.8); tower(b, 2.95, 10.2);
  for (const x of [-25.4, -12.3, 18.2, 31.4]) { b.box(x, 20.3, 13.1, 1.05, 5.1, 1.05, LEAD); b.box(x, 25.4, 13.1, 1.5, 0.35, 1.5, PALE); }
  // over the courtyard: the block of the light hall and a long roof light
  solid(-26.8, -8.2, 20.6, 26.6, -20.8, -7, 'concrete'); glassRoof(b, -18.4, 26.6, -14.6, 16, 11, 0.5); solid(-6.6, 33.6, 20.6, 22.4, -21, -12.6, LEAD); glassRoof(b, 13.5, 22.4, -16.8, 39.6, 8, 1.5);
}
