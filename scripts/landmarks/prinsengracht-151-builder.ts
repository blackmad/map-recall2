/**
 * Prinsengracht 151: BAG pand 0363100012167720. The pink plaster front of the former Louise nursery school (Louise-bewaarschool), kept when the
 * building behind it became flats by Sjoerd Soeters, about 1980. Windows leaded in diamonds, an open arch on the first floor and an open
 * gateway below it, both looking into a yard, and a heavy stone balustrade along the roof.
 *
 * Outline from the BAG (CC0). The front is measured on Gemeente Amsterdam panoramas (CC BY 4.0) laid flat on it: from the other quay
 * (TMX7316010203-002985_pano_0022_000048) and from the road (TMX7316010203-002985_pano_0023_000100), both 27 February 2023; roof heights
 * from the AHN surface model (CC0). Metres over the street, 0.6 m NAP. t runs from the viewer's left.
 * INFERRED: everything behind the gateway and the roof terrace; no street photo shows the walls at the back.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, rect, round, type Col, type Hole, type P2} from './masonry-front-kit';
import {block, sheet} from './plan-solids';
import {solid} from './shell-front-kit';
import footprint from './prinsengracht-151-footprints.json';

const PINK: Col = 'brick', WHITE: Col = 'stone', SASH: Col = 'frame', BRICK: Col = 'greyBrick', YELLOW: Col = 'ochre', DECK: Col = 'slate', STONE: Col = 'concrete', LEAD: Col = 'copper', PLINTH: Col = 'bronze', PLAIN: Col = 'pink';
const FOOT = -0.3, ROOF = 12.3, MID = 5.42, BACK = -0.35;
const R = footprint.nativeRings[0] as P2[];
/** From the left end of the front, along it and round the back. */
const ring: P2[] = [R[11], R[12], R[13], R[14], R[15], R[1], R[3], R[4], R[5], R[8]];
const span = (a: number, e: number, y0: number, y1: number): Hole => ({t: (a + e) / 2, w: e - a, y0, y1});
/** The same opening on the other side of the middle. */
const mirror = (h: Hole): Hole => ({...h, t: 2 * MID - h.t});

const GROUND = [span(1, 1.66, 1.62, 5.4), span(1.78, 3.16, 1.62, 5.4), span(3.28, 3.95, 0.2, 5.4)], UPPER = [span(1.05, 1.75, 7.28, 10.05), span(1.87, 3.05, 7.28, 10.6), span(3.17, 3.87, 7.28, 10.05)];
const LOW = [...GROUND, ...GROUND.map(mirror)], HIGH = [...UPPER, ...UPPER.map(mirror)];
const ARCH = round(MID, 1.36, 7.35, 10.15), GATE = span(MID - 0.83, MID + 0.83, 0.06, 5.25), EYES = [1.27, 3.47, 5.42, 7.37, 9.57];

/** White leading in a light: diamonds on a string, tied to the sides at their waists; a wide light has an upright on either side too. */
function diamonds(f: Front, x0: number, x1: number, y0: number, y1: number, n: number, o: number) {
  const m = (x0 + x1) / 2, wide = x1 - x0 > 0.85, w = wide ? 0.26 : (x1 - x0) * 0.34, step = (y1 - y0) / n, up = step * 0.37, k = 0.017;
  const line = (p: P2, q: P2) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), d: P2 = [-(q[1] - p[1]) / l * k, (q[0] - p[0]) / l * k]; f.face([[p[0] - d[0], p[1] - d[1]], [q[0] - d[0], q[1] - d[1]], [q[0] + d[0], q[1] + d[1]], [p[0] + d[0], p[1] + d[1]]], [], o, SASH); };
  for (let i = 0; i < n; i++) {
    const y = y0 + (i + 0.5) * step, c: P2[] = [[m, y - up], [m + w, y], [m, y + up], [m - w, y]]; c.forEach((p, j) => line(p, c[(j + 1) % 4]));
    line([x0, y], [m - w, y]); line([m + w, y], [x1, y]); line([m, y0 + i * step], [m, y - up]); line([m, y + up], [m, y0 + (i + 1) * step]);
  }
  if (wide) for (const s of [-1, 1]) line([m + s * (w + 0.09), y0], [m + s * (w + 0.09), y1]);
}
/** A light in its white frame, split by a transom, with so many diamonds under and over it. */
function light(f: Front, h: Hole, transom: number, under: number, over: number) {
  const bar = 0.065, d = 0.13; f.glaze(h, {frame: SASH, depth: d, bar, lights: 1, transoms: [transom], rail: true});
  const x0 = h.t - h.w / 2 + bar, x1 = h.t + h.w / 2 - bar;
  if (under) diamonds(f, x0, x1, h.y0 + bar, transom - bar / 2, under, 0.04 - d); diamonds(f, x0, x1, transom + bar / 2, h.y1 - bar, over, 0.04 - d);
}
/** White posts and head of a group of three lights. */
function casing(f: Front, hs: Hole[], sill: number) {
  const s = [...hs].sort((p, q) => p.t - q.t), l = (h: Hole) => h.t - h.w / 2, r = (h: Hole) => h.t + h.w / 2;
  solid(f, l(s[0]) - 0.11, l(s[0]), s[0].y0, s[0].y1 + 0.11, 0, 0.05, WHITE); solid(f, r(s[2]), r(s[2]) + 0.11, s[2].y0, s[2].y1 + 0.11, 0, 0.05, WHITE);
  for (let i = 0; i < 2; i++) solid(f, r(s[i]), l(s[i + 1]), Math.max(s[i].y0, s[i + 1].y0), Math.max(s[i].y1, s[i + 1].y1), 0, 0.07, WHITE);
  s.forEach((h, i) => solid(f, l(h) - (i === 1 ? 0.12 : 0), r(h) + (i === 1 ? 0.12 : 0), h.y1, h.y1 + 0.11, 0, 0.055 + (i === 1 ? 0.01 : 0), WHITE));
  const low = s.filter(h => Math.abs(h.y0 - sill) < 0.01); solid(f, l(low[0]) - (low.length < 3 && l(low[0]) > MID ? 0.06 : 0.2), r(low.at(-1)!) + (low.length < 3 && r(low.at(-1)!) < MID ? 0.06 : 0.2), sill - 0.14, sill, 0, 0.16, WHITE);
}
/** Yellow door with a glass pane, for the flats on either side of the gateway. */
function sideDoor(f: Front, h: Hole) {
  const a = h.t - h.w / 2, e = h.t + h.w / 2; f.face(rect(a, e, h.y0, h.y1), [], -0.2, 'glass');
  const pane = rect(a + 0.13, e - 0.13, 0.5, 2.3); f.face(rect(a, e, h.y0, 2.46), [pane], -0.13, YELLOW); f.rim(pane, -0.2, -0.13, YELLOW, true);
  solid(f, a, e, 2.46, 2.6, -0.2, -0.05, WHITE); solid(f, a, e, 4.22, 4.34, -0.2, -0.02, WHITE); solid(f, a, e, h.y1 - 0.06, h.y1, -0.2, -0.05, WHITE);
  for (const t of [a, e - 0.05]) solid(f, t, t + 0.05, 2.6, h.y1, -0.2, -0.05, WHITE); diamonds(f, a + 0.05, e - 0.05, 4.34, h.y1 - 0.06, 1, -0.15);
}

function front(b: BuildingTools, f: Front) {
  const W = f.len, eye = (t: number): P2[] => Array.from({length: 14}, (_, k): P2 => [t + 0.14 * Math.cos(k * Math.PI / 7), 6.5 + 0.14 * Math.sin(k * Math.PI / 7)]);
  const wall = rect(0, W, FOOT, ROOF + 0.5), arch: P2[] = [[MID - 0.68, 7.35], [MID + 0.68, 7.35], ...Array.from({length: 13}, (_, k): P2 => [MID + 0.68 * Math.cos(k * Math.PI / 12), 9.47 + 0.68 * Math.sin(k * Math.PI / 12)])];
  const box = (h: Hole) => rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1), cuts = [...LOW, ...HIGH].map(box);
  f.face(wall, [...cuts, box(GATE), arch, ...EYES.map(eye)], 0, PINK); cuts.forEach(r => f.rim(r, -0.2, 0, WHITE, true)); for (const r of [box(GATE), arch]) f.rim(r, BACK, 0, WHITE, true);
  const inner = new Front(b, f.at(W, BACK), f.at(0, BACK)), flip = (r: P2[]): P2[] => r.map(([t, y]): P2 => [W - t, y]).reverse(); inner.face(wall, [flip(box(GATE)), flip(arch)], 0, PLAIN);
  // round eyes in a plaster ring
  for (const t of EYES) { f.rim(eye(t), -0.12, 0, PINK, true); f.face(eye(t), [], -0.12, LEAD); f.put(new T.TorusGeometry(0.22, 0.05, 5, 18).scale(1, 1, 0.8).translate(t, 6.5, 0), PINK); }
  [[LOW, 4.28, 3, 1], [HIGH, 9.03, 2, 1]].forEach(([hs, y, u, v]) => (hs as Hole[]).forEach(h => h.y0 < 1 ? sideDoor(f, h) : light(f, h, y as number, u as number, v as number)));
  casing(f, GROUND, 1.62); casing(f, GROUND.map(mirror), 1.62); casing(f, UPPER, 7.28); casing(f, UPPER.map(mirror), 7.28);
  // smooth piers at both ends with joints, and the band over the ground floor that breaks round them
  for (const [a, e] of [[0, 0.7], [W - 0.7, W]]) { f.box(a, e, 0.3, 5.82, 0, 0.1, PINK); f.box(a, e, 6.12, 12, 0, 0.1, PINK); for (const y of [1.2, 2.3, 3.5, 4.7, 7.4, 8.5, 9.6, 10.7]) f.box(a, e, y - 0.012, y + 0.012, 0.1, 0.104, PLAIN); solid(f, a, e, 5.82, 6.12, 0, 0.2, WHITE); solid(f, a, e, 6.04, 6.12, 0.1, 0.27, WHITE); }
  for (const [a, e] of [[0.7, MID - 1.42], [MID + 1.42, W - 0.7]]) { solid(f, a, e, 5.85, 6.05, 0, 0.1, WHITE); solid(f, a, e, 6.05, 6.12, 0, 0.17, WHITE); }
  for (const [a, e] of [[0, 3.16], [MID + 2.26, W]]) f.box(a, e, FOOT, 0.3, 0, 0.12, PLINTH);
  // gateway: two white piers with capitals under a beam and a lead-covered cornice
  for (const s of [-1, 1]) { const p = MID + s * 1.1, w = 0.27; solid(f, p - w - 0.02, p + w + 0.02, FOOT, 0.35, 0, 0.26, PLINTH); solid(f, p - w, p + w, 0.35, 5.06, 0, 0.22, WHITE); solid(f, p - w - 0.04, p + w + 0.04, 5.06, 5.14, 0, 0.28, WHITE); solid(f, p - w, p + w, 5.14, 5.24, 0, 0.24, WHITE); solid(f, p - w - 0.05, p + w + 0.05, 5.24, 5.38, 0, 0.31, WHITE); }
  solid(f, MID - 0.84, MID + 0.84, 5.22, 5.4, 0, 0.2, WHITE); solid(f, MID - 1.38, MID + 1.38, 5.38, 5.86, 0, 0.24, WHITE); solid(f, MID - 1.44, MID + 1.44, 5.86, 5.97, 0, 0.34, WHITE); solid(f, MID - 1.55, MID + 1.55, 5.97, 6.13, 0, 0.46, WHITE); solid(f, MID - 1.6, MID + 1.6, 6.13, 6.2, 0, 0.5, LEAD);
  // open leaded light in the top of the gateway
  const a = GATE.t - GATE.w / 2, e = GATE.t + GATE.w / 2; solid(f, a, e, 4.2, 4.32, -0.16, -0.02, WHITE); solid(f, a, e, 5.17, 5.25, -0.16, -0.02, WHITE);
  const bar = (p: P2, q: P2) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), d: P2 = [-(q[1] - p[1]) / l * 0.02, (q[0] - p[0]) / l * 0.02]; f.prism([[p[0] - d[0], p[1] - d[1]], [q[0] - d[0], q[1] - d[1]], [q[0] + d[0], q[1] + d[1]], [p[0] + d[0], p[1] + d[1]]], -0.11, -0.07, WHITE); };
  const y = 4.745, c: P2[] = [[MID, y - 0.3], [MID + 0.36, y], [MID, y + 0.3], [MID - 0.36, y]]; c.forEach((p, i) => bar(p, c[(i + 1) % 4])); bar([a, y], c[3]); bar(c[1], [e, y]); bar([MID, 4.32], c[0]); bar(c[2], [MID, 5.17]); for (const t of [a + 0.25, e - 0.25]) bar([t, 4.32], [t, 5.17]);
  // arch on the first floor in a square white frame
  const sq = rect(MID - 0.95, MID + 0.95, 7.3, 10.42); f.face(sq, [arch], 0.07, WHITE); f.rim(sq, 0, 0.07, WHITE); f.rim(arch, 0, 0.07, WHITE, true); solid(f, MID - 1.03, MID + 1.03, 7.2, 7.35, -0.1, 0.17, WHITE); f.hood({...ARCH}, WHITE, 0.09, 0.05, 0.02, 0.07);
  // hanging arches under the white frieze
  const n = 13, x0 = 0.7, x1 = W - 0.7, p = (x1 - x0) / n, edge: P2[] = [[x0, 12]]; for (let i = 0; i < n; i++) for (let k = 0; k <= 6; k++) { const g = Math.PI - k * Math.PI / 6; edge.push([x0 + (i + 0.5) * p + (p / 2 - 0.05) * Math.cos(g), 11.5 + 0.26 * Math.sin(g)]); } edge.push([x1, 12]);
  const band = [...edge.slice(1, -1), [x1, 12] as P2, [x0, 12] as P2]; f.face(band, [], 0.1, PINK); f.rim(band, 0, 0.1, PINK);
  solid(f, 0, W, 12, 12.42, BACK, 0.14, WHITE); solid(f, 0, W, 12.42, 12.5, BACK, 0.2, WHITE); solid(f, 0, W, 12.5, 12.78, BACK, 0.16, WHITE); solid(f, 0, W, 12.78, 12.92, BACK, 0.34, WHITE); solid(f, 0, W, 12.92, 13.05, BACK, 0.5, WHITE);
  // balustrade: nine big-bellied balusters between two heavy rails
  solid(f, 0, W, 13.05, 13.2, -0.28, 0.3, STONE); solid(f, 0, W, 14.6, 14.72, -0.24, 0.26, STONE); solid(f, 0, W, 14.72, 14.92, -0.3, 0.32, STONE);
  const shape = [[0.3, 0], [0.3, 0.1], [0.24, 0.14], [0.4, 0.3], [0.45, 0.46], [0.4, 0.62], [0.27, 0.82], [0.19, 1.02], [0.17, 1.14], [0.24, 1.2], [0.27, 1.3], [0.3, 1.32], [0.3, 1.4]].map(([r, h]) => new T.Vector2(r, h));
  for (let i = 0; i < 9; i++) f.put(new T.LatheGeometry(shape, 12).scale(1, 1, 0.55).translate((i + 0.5) * W / 9, 13.2, 0.01), STONE);
}

/** The open yard behind the gateway and the arch: brick below, yellow doors and balconies above, open to the sky. */
function yard(b: BuildingTools, f: Front, plan: P2[]) {
  const [t0, t1] = [MID - 1.25, MID + 1.35], d = -3.3;
  f.patch(t0, t1, 0, 2.75, d, BRICK); f.patch(t0, t1, 2.75, 6.1, d, WHITE); f.patch(t0, t1, 6.1, ROOF, d, WHITE);
  // the side walls look at each other, so each runs the other way
  for (const [p, q] of [[[t0, BACK], [t0, d]], [[t1, d], [t1, BACK]]] as [P2, P2][]) { const g = new Front(b, f.at(...p), f.at(...q)); g.patch(0, g.len, 0, 2.75, 0, BRICK); g.patch(0, g.len, 2.75, ROOF, 0, WHITE); }
  sheet(b, plan, 0.08, BRICK);
  // white slatted gate in the brick
  const a = MID + 0.1, e = MID + 1.1; for (const t of [a, e - 0.07]) solid(f, t, t + 0.07, 0.1, 2.55, d, d + 0.08, WHITE); solid(f, a, e, 2.48, 2.55, d, d + 0.08, WHITE); solid(f, a, e, 0.1, 0.17, d, d + 0.08, WHITE); f.patch(a, e, 0.1, 2.5, d + 0.02, PLINTH);
  const slope = 0.95, lo = 0.17, hi = 2.48; // white slats from upper left to lower right, cut off at the frame
  for (let y = -0.7; y < 2.4; y += 0.36) { const at = (v: number) => Math.min(e, Math.max(a, e - (v - y) / slope)), p = at(hi), q = at(lo + 0.1); if (q - p > 0.05) { const Y = (t: number) => y + (e - t) * slope; f.face([[p, Y(p) - 0.1], [q, Y(q) - 0.1], [q, Y(q)], [p, Y(p)]], [], d + 0.07, WHITE); } }
  for (const y of [2.95, 6.2, 9.4]) {
    for (const s of [-1, 1]) { const h = span(MID + 0.05 + s * 0.6 - 0.45, MID + 0.05 + s * 0.6 + 0.45, y, y + 2.25); const panes = [-1, 1].map(k => rect(h.t + k * 0.21 - 0.14, h.t + k * 0.21 + 0.14, y + 0.35, y + 2.1)), leaf = rect(h.t - 0.45, h.t + 0.45, h.y0, h.y1); f.face(leaf, panes, d + 0.08, YELLOW); f.rim(leaf, d, d + 0.08, YELLOW); for (const r of panes) { f.rim(r, d + 0.035, d + 0.08, YELLOW, true); f.face(r, [], d + 0.035, 'glass'); } }
    solid(f, t0, t1, y - 0.2, y, d, d + 0.75, WHITE); solid(f, t0, t1, y + 0.95, y + 1.01, d + 0.68, d + 0.74, WHITE); for (let t = t0 + 0.1; t < t1; t += 0.16) f.box(t - 0.012, t + 0.012, y, y + 0.95, d + 0.7, d + 0.72, WHITE);
  }
}

export function buildPrinsengracht151(b: BuildingTools) {
  const f = new Front(b, ring[0], ring[1]), W = f.len; front(b, f);
  ring.slice(1).forEach((p, i) => { const g = new Front(b, p, ring[(i + 2) % ring.length]); g.patch(0, g.len, FOOT, ROOF, 0, PLAIN); });
  const at = (t: number, o: number) => f.at(t, o), well = [at(MID - 1.25, BACK), at(MID + 1.35, BACK), at(MID + 1.35, -3.3), at(MID - 1.25, -3.3)], court = [at(2, -12.2), at(9.4, -12.2), at(9.4, -19.4), at(2, -19.4)];
  yard(b, f, well); sheet(b, [at(0, BACK), at(W, BACK), ...ring.slice(2)], ROOF, DECK, {holes: [well, court]});
  // glass-roofed court in the middle of the block
  sheet(b, court, 6.4, LEAD); court.forEach((p, i) => { const g = new Front(b, court[(i + 1) % 4], p); g.patch(0, g.len, 6.4, ROOF, 0, WHITE); });
  // the set-back top floor behind the right half of the balustrade
  const top = [at(MID + 1.5, -1), at(W - 0.1, -1), at(W - 0.1, -5.9), at(MID + 1.5, -5.9)]; block(b, top, ROOF - 0.02, 14.75, STONE); const g = new Front(b, top[0], top[1]), h = span(0.4, g.len - 0.4, ROOF + 0.3, 14.3); f.box(MID + 1.9, W - 0.5, h.y0, h.y1, -1, -0.95, LEAD);
}
