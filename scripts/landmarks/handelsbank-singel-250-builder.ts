import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {ringFrame, setSink, getSink} from './nearbar-kit';
import {inPart} from './pand-part-shell';
import {frameCoords, reshapeShell} from './shell-gable-fit';
import {rowFront, storeysUnder} from './row-front';
import {Front, outline, rect, round, strokeLetters, type Col, type Hole, type P2} from './masonry-front-kit';
import {fullPand, type PandPart} from '../../src/canalRecall/landmarks/pandParts';
import source from './handelsbank-singel-250-footprints.json';
import spec from './handelsbank-singel-250-spec.json';

/** Palette colour outside the shared `Colour` union. */
const SAND = 'sandstone' as unknown as Col;

/**
 * FORMER NEDERLANDSCH-INDISCHE HANDELSBANK, Singel 250 (Van Rossem & Vuyk 1910-1912, extended south by A.D.N. van Gendt
 * 1925; nl.wikipedia Singel 250, CC BY-SA 4.0). BAG pand 0363100012167627 also holds the white stucco house Singel 258 and a
 * narrow brick wing that comes out on the Herengracht; the model draws the whole pand on its 3DBAG LoD2.2 shell.
 *
 * Fronts read from Gemeente Amsterdam panoramas (CC BY 4.0), rectified onto the BAG lines:
 * - Singel: TMX7316010203-001975_pano_0000_001432 to _001434 (canal, 2021), b_20241211_1256_Track20 spheres 00111 and 00114;
 * - Raadhuisstraat: recording_2025-06-16_03-46-32_00724, b_20241216_0911_Track30_Sphere_00061;
 * - Singel 258: the same canal panoramas; Herengracht wing: b_20241203_0939_Track01_Sphere_00353.
 *
 * The Singel front is ONE straight wall of sixteen bays with the round-arched entrance under the pilaster in the middle (the small
 * jog in the BAG ring is the entrance recess). Both fronts: a coursed ground floor on a grey plinth, giant Corinthian pilasters through
 * two floors with festoons between the windows, architrave, block cornice and balustrade, whose middle parts stand 0.2 m forward.
 */
const TOP = 17.5;
const COURSE = {y0: 2.62, step: 0.5, n: 7};
const CORNER = 1.07; // mitre of the two fronts (they meet at 94 degrees)

/** A moulding whose ends may be mitred: an end point moves out by `m` times its projection. */
function moulding(f: Front, profile: P2[], t0: number, t1: number, c: Col, m0 = 0, m1 = 0) {
  const p: [number, number, number][] = [], L = (q: P2) => t0 - m0 * Math.max(0, q[0]), R = (q: P2) => t1 + m1 * Math.max(0, q[0]);
  profile.forEach((a, i) => {
    const q = profile[(i + 1) % profile.length]; if (a[0] <= 0 && q[0] <= 0) return;
    p.push([L(a), a[1], a[0]], [R(a), a[1], a[0]], [R(q), q[1], q[0]], [L(a), a[1], a[0]], [R(q), q[1], q[0]], [L(q), q[1], q[0]]);
  });
  const tri = T.ShapeUtils.triangulateShape(profile.map(q => new T.Vector2(...q)), []);
  if (!m0) for (const k of tri) p.push(...k.map(i => [t0, profile[i][1], profile[i][0]] as [number, number, number]));
  if (!m1) for (const k of tri) p.push(...[...k].reverse().map(i => [t1, profile[i][1], profile[i][0]] as [number, number, number]));
  f.tris(p, c);
}
const bar = (o0: number, o1: number, y0: number, y1: number): P2[] => [[o0, y0], [o1, y0], [o1, y1], [o0, y1]];
const boss = (f: Front, t: number, y: number, o: number, r: number, c: Col) => f.put(new T.IcosahedronGeometry(r, 0).scale(1, 1, 0.7).translate(t, y, o), c);

/** Oak sash: upper light of two rows of three panes, a transom, a tall lower light with its meeting stile. */
function sash(f: Front, h: Hole, o = 0, depth = 0.3) {
  const w = h.w, ty = h.y0 + (h.y1 - h.y0) * 0.66, z = o - depth;
  f.glaze(h, {frame: 'frame', glass: 'glass', depth, lights: 1, bar: 0.085}, o);
  f.box(h.t - w / 2 + 0.08, h.t + w / 2 - 0.08, ty - 0.07, ty + 0.07, z, z + 0.12, 'frame');
  for (const k of [-1, 1]) f.patch(h.t + k * w / 6 - 0.022, h.t + k * w / 6 + 0.022, ty + 0.06, h.y1 - 0.1, z + 0.066, 'frame');
  f.patch(h.t - w / 2 + 0.1, h.t + w / 2 - 0.1, (ty + h.y1) / 2 - 0.03, (ty + h.y1) / 2 + 0.03, z + 0.07, 'frame');
  f.patch(h.t - 0.028, h.t + 0.028, h.y0 + 0.1, ty - 0.06, z + 0.066, 'frame');
}

/** Festoon with its end drops, or the low relief of leaves the end bays carry. */
function relief(f: Front, t: number, w: number, y: number, festoon: boolean) {
  f.box(t - w / 2, t + w / 2, y, y + 0.92, 0, 0.05, 'stone');
  if (!festoon) { f.box(t - w / 2 + 0.08, t + w / 2 - 0.08, y + 0.2, y + 0.72, 0.05, 0.1, SAND); for (let k = -2; k <= 2; k++) boss(f, t + k * w * 0.17, y + 0.46, 0.1, k % 2 ? 0.13 : 0.18, SAND); return; }
  const n = 6, W = w / 2 - 0.2, sag = (u: number) => y + 0.24 + 0.5 * u * u, hi: P2[] = [], lo: P2[] = [];
  for (let i = 0; i <= n; i++) { const u = -1 + 2 * i / n, th = 0.1 + 0.13 * (1 - u * u); hi.push([t + u * W, sag(u) + th]); lo.push([t + u * W, sag(u) - th]); }
  f.slab([...lo, ...hi.reverse()], 0.05, 0.17, SAND);
  for (const s of [-1, 1]) { boss(f, t + s * W, y + 0.76, 0.14, 0.15, SAND); f.box(t + s * W - 0.07, t + s * W + 0.07, y + 0.14, y + 0.66, 0.05, 0.14, SAND); }
}

/** A giant pilaster on its pedestal with a leafy capital, standing `q` further forward in the projecting parts. */
function pilaster(f: Front, t: number, q: number) {
  const s = SAND, b = (w: number, y0: number, y1: number, o: number) => f.box(t - w / 2, t + w / 2, y0, y1, 0, o + q, s);
  b(1.24, 7.42, 7.92, 0.44); b(1.12, 7.92, 8.04, 0.4); b(1.02, 8.04, 8.16, 0.34); b(0.94, 8.16, 14.4, 0.27); b(1.02, 14.4, 14.5, 0.33);
  // bell of the capital, flaring to the abacus
  const [a, c, o0, o1, y0, y1] = [0.47, 0.6, 0.27 + q, 0.44 + q, 14.5, 15.38];
  f.quad([t - a, y0, o0], [t + a, y0, o0], [t + c, y1, o1], [t - c, y1, o1], s);
  f.quad([t - a, y0, 0], [t - a, y0, o0], [t - c, y1, o1], [t - c, y1, 0], s); f.quad([t + a, y0, o0], [t + a, y0, 0], [t + c, y1, 0], [t + c, y1, o1], s);
  for (const k of [-1, 0, 1]) f.quad([t + k * 0.32 - 0.13, y0, o0 + 0.05], [t + k * 0.32 + 0.13, y0, o0 + 0.05], [t + k * 0.34 + 0.1, y0 + 0.42, o0 + 0.2], [t + k * 0.34 - 0.1, y0 + 0.42, o0 + 0.2], s);
  for (const k of [-1, 1]) f.quad([t + k * 0.18 - 0.12, y0 + 0.36, o0 + 0.09], [t + k * 0.18 + 0.12, y0 + 0.36, o0 + 0.09], [t + k * 0.2 + 0.09, y0 + 0.72, o0 + 0.24], [t + k * 0.2 - 0.09, y0 + 0.72, o0 + 0.24], s);
  for (const k of [-1, 1]) f.put(new T.CylinderGeometry(0.15, 0.15, 0.24, 8).rotateX(Math.PI / 2).translate(t + k * 0.52, 15.26, o1 + 0.02), s);
  b(1.36, 15.38, 15.6, 0.5);
}

interface BankFront {
  bays: number[]; piers: number[];
  /** Where the entablature stands forward. */
  proud: [number, number][];
  /** Bays with a leaf relief instead of a festoon. */
  leaf: number[];
  /** Centre of the round-arched entrance. */
  door?: number;
  cellar: Hole[];
  corner: 'left' | 'right';
}
const DOOR_W = 2.4, DOOR_H = 5.3;

function bankFront(f: Front, B: BankFront) {
  const L = f.len, m = (t: number) => (t < 0.01 && B.corner === 'left') || (t > L - 0.01 && B.corner === 'right') ? CORNER : 0;
  const q = (t: number) => (B.proud.some(([a, b]) => t > a && t < b) ? 0.2 : 0);
  const door = B.door === undefined ? null : round(B.door, DOOR_W, 0, DOOR_H);
  const ground: Hole[] = B.bays.filter(t => !door || Math.abs(t - door.t) > 2.4).map(t => ({t, w: 1.56, y0: 2.62, y1: 6.12}));
  const upper: Hole[] = B.bays.flatMap(t => [{t, w: 1.5, y0: 7.78, y1: 10.5}, {t, w: 1.5, y0: 12.05, y1: 14.85}]);
  // ground floor, in pieces so that the entrance reaches the pavement
  const cuts: [number, number][] = door ? [[0, door.t - 1.7], [door.t + 1.7, L]] : [[0, L]];
  for (const [a, b] of cuts) {
    const hs = [...ground, ...B.cellar].filter(h => h.t > a && h.t < b);
    f.face(rect(a, b, 0, 6.9), hs.map(h => outline(h)), 0, 'stone');
    const pl = B.cellar.filter(h => h.t > a && h.t < b), ring = rect(a, b, 0, 2.1);
    f.slab(ring, 0, 0.18, 'stone', pl.map(h => outline(h)));
    moulding(f, [[0, 2.1], [0.24, 2.1], [0.24, 2.2], [0.1, 2.34], [0, 2.34]], a, b, SAND, a === 0 ? m(0) : 0, b === L ? m(L) : 0);
  }
  if (m(0)) f.box(-0.18, 0, 0, 2.1, 0, 0.18, 'stone');
  if (door) {
    const [ol, or, ...arc] = outline(door, 0, 14);
    f.face([[door.t - 1.7, 0], ol, ...arc.reverse(), or, [door.t + 1.7, 0], [door.t + 1.7, 6.9], [door.t - 1.7, 6.9]], [], 0, 'stone');
    entrance(f, door);
  }
  for (const h of ground) { f.rim(outline(h), -0.3, 0.08, SAND, true); sash(f, h, 0); f.box(h.t - h.w / 2, h.t + h.w / 2, 2.4, 2.62, 0, 0.16, SAND); }
  for (const h of B.cellar) {
    f.rim(outline(h), -0.25, 0, 'stone', true); f.face(outline(h), [], -0.25, h.y0 > 0.3 ? 'glass' : 'frame');
    if (h.y0 > 0.3) for (let k = 1; k < 6; k++) f.box(h.t - h.w / 2 + h.w * k / 6 - 0.025, h.t - h.w / 2 + h.w * k / 6 + 0.025, h.y0, h.y1, -0.12, -0.07, 'dark');
    else { f.box(h.t - 0.03, h.t + 0.03, h.y0, h.y1, -0.25, -0.19, 'dark'); }
  }
  // courses of the ground floor between the openings, every other one split in the middle of its pier
  for (let k = 0; k < COURSE.n; k++) {
    const y0 = COURSE.y0 + k * COURSE.step, y1 = y0 + COURSE.step - 0.055;
    const gaps: [number, number][] = ground.map(h => [h.t - h.w / 2, h.t + h.w / 2]);
    if (door) { const dy = Math.max(0, y0 - (DOOR_H - DOOR_W / 2)), R = DOOR_W / 2 + 0.36, r = dy < R ? Math.sqrt(R * R - dy * dy) : 0; if (r) gaps.push([door.t - r, door.t + r]); }
    gaps.sort((a, b) => a[0] - b[0]);
    let a = 0;
    for (const g of [...gaps, [L, L] as [number, number]]) {
      const end = g[0], n = Math.max(1, Math.round((end - a) / 1.5)), parts = k % 2 ? n : n === 1 ? 2 : n + 1, w = (end - a) / parts;
      for (let i = 0; i < parts; i++) f.box(a + i * w + (i ? 0.025 : 0), a + (i + 1) * w - (i < parts - 1 ? 0.025 : 0), y0, y1, 0, 0.08, SAND);
      a = g[1];
    }
  }
  if (m(0)) f.box(-0.08, 0, 2.34, 6.12, 0, 0.08, SAND);
  moulding(f, bar(0, 0.08, 6.12, 6.76), 0, L, SAND, m(0), m(L));
  moulding(f, [[0, 6.76], [0.12, 6.76], [0.36, 6.98], [0.36, 7.12], [0.1, 7.42], [0, 7.42]], 0, L, SAND, m(0), m(L));
  // two upper floors
  f.wall(rect(0, L, 6.9, TOP), upper, SAND, 0, 0.3);
  for (const h of upper) sash(f, h);
  B.bays.forEach((t, i) => {
    const w = 1.78;
    f.box(t - w / 2, t + w / 2, 7.42, 7.78, 0, 0.09, SAND); f.box(t - w / 2, t + w / 2, 10.5, 10.74, 0, 0.12, SAND); f.box(t - w / 2, t + w / 2, 11.84, 12.05, 0, 0.14, SAND);
    f.box(t - w / 2, t + w / 2, 15.0, 15.2, 0, 0.12, SAND); relief(f, t, w, 10.84, !B.leaf.includes(i));
  });
  for (const t of B.piers) pilaster(f, t, q(t));
  // architrave, frieze, block cornice and balustrade
  const ends = [0, ...B.proud.flat(), L];
  for (let i = 1; i < ends.length; i++) {
    const [a, b] = [ends[i - 1], ends[i]], z = q((a + b) / 2), ma = m(a), mb = m(b), run = (p: P2[], c: Col = SAND) => moulding(f, p, a, b, c, ma, mb);
    run([[0, 15.6], [z + 0.34, 15.6], [z + 0.34, 16.0], [z + 0.42, 16.0], [z + 0.42, 16.12], [z + 0.3, 16.12], [z + 0.3, 16.86], [z + 0.4, 16.94], [z + 0.4, 17.28], [z + 0.84, 17.34], [z + 0.84, 17.56], [z + 0.95, 17.76], [z + 0.95, 17.86], [z + 0.2, 17.96], [0.01, 17.96], [0.01, TOP]]);
    f.dentils(a - ma * 0.4 + 0.1, b + mb * 0.4 - 0.1, 17.02, 17.27, 0.42, 0.52, 0.28, SAND, z + 0.4);
    run(bar(0.06, z + 0.44, 17.94, 18.12)); run(bar(0.04, z + 0.48, 18.92, 19.1));
    const dies = B.piers.filter(t => t > a && t < b), o = (0.06 + z + 0.44) / 2;
    if (a === 0 && ma) f.box(-ma * (z + 0.42), 0.5, 18.12, 18.92, 0.08, z + 0.42, SAND);
    for (const t of dies) f.box(Math.max(a, t - 0.44), Math.min(b, t + 0.44), 18.12, 18.92, 0.08, z + 0.42, SAND);
    const stops = [a, ...dies.flatMap(t => [t - 0.44, t + 0.44]), b];
    for (let k = 0; k < stops.length; k += 2) {
      const [u, v] = [stops[k], stops[k + 1]], n = Math.round((v - u) / 0.27); if (v - u < 0.5) continue;
      for (let j = 0; j < n; j++) f.put(new T.LatheGeometry([[0.055, 0], [0.1, 0.2], [0.045, 0.5], [0.075, 0.8]].map(p => new T.Vector2(p[0], p[1])), 5).translate(u + (j + 0.5) * (v - u) / n, 18.12, o), SAND);
    }
  }
}

/** The round-arched entrance: plain jambs, garland and mask over the arch, oak doors under a spoked fanlight. */
function entrance(f: Front, h: Hole) {
  const z = -0.55, sy = h.y1 - h.w / 2, r = h.w / 2;
  f.rim(outline(h, 0, 14), z, 0, SAND, true, (p, n) => p[1] < 0.01 && n[1] < 0.01);
  f.hood(h, SAND, 0.34, 0.12);
  for (const s of [-1, 1]) f.box(Math.min(h.t + s * r, h.t + s * (r + 0.34)), Math.max(h.t + s * r, h.t + s * (r + 0.34)), 0, sy, 0, 0.12, SAND);
  for (const s of [-1, 1]) f.box(Math.min(h.t + s * (r + 0.04), h.t + s * 1.95), Math.max(h.t + s * (r + 0.04), h.t + s * 1.95), 0, 2.2, 0, 0.26, 'stone');
  // garland
  f.hood(h, SAND, 0.36, 0.14, 0.4);
  for (let i = 0; i <= 40; i++) { const a = (-88 + 176 * i / 40) * Math.PI / 180, R = r + 0.58 + [-0.1, 0.12, 0][i % 3]; boss(f, h.t + R * Math.sin(a), sy + R * Math.cos(a), 0.14, 0.13, i % 2 ? SAND : 'stone'); }
  boss(f, h.t, h.y1 + 0.62, 0.16, 0.32, SAND); boss(f, h.t, h.y1 + 1.0, 0.12, 0.24, SAND);
  for (const s of [-1, 1]) for (const [d, y] of [[0.42, 0.92], [0.7, 1.02], [0.95, 1.08]]) boss(f, h.t + s * d, h.y1 + y, 0.08, 0.14, SAND);
  // fanlight and doors
  const fan: Hole = {...h, y0: sy - 0.25};
  f.face(outline(fan, 0, 14), [], z, 'glass'); f.face(outline(fan, 0, 14), [outline({t: h.t, w: h.w - 0.26, y0: sy - 0.12, y1: h.y1 - 0.13, rise: r - 0.13}, 0, 14)], z + 0.06, 'frame');
  for (const a of [-60, -30, 0, 30, 60]) { const u = a * Math.PI / 180, S = Math.sin(u), C = Math.cos(u), k = 0.03; f.face([[h.t - k * C, sy + k * S], [h.t + k * C, sy - k * S], [h.t + 1.1 * S + k * C, sy + 1.1 * C - k * S], [h.t + 1.1 * S - k * C, sy + 1.1 * C + k * S]], [], z + 0.065, 'frame'); }
  f.box(h.t - r, h.t + r, sy - 0.5, sy - 0.2, z, z + 0.22, 'frame');
  f.face(rect(h.t - r, h.t + r, 0.3, sy - 0.45), [], z, 'frame');
  for (const s of [-1, 1]) for (const [y0, y1, c] of [[0.5, 1.35, 'frame'], [1.55, 3.4, 'glass']] as const) { const t = h.t + s * r / 2; f.slab(rect(t - 0.42, t + 0.42, y0, y1), z, z + 0.11, 'frame', [rect(t - 0.32, t + 0.32, y0 + 0.1, y1 - 0.1)]); if (c === 'glass') f.face(rect(t - 0.32, t + 0.32, y0 + 0.1, y1 - 0.1), [], z + 0.055, c); }
  f.box(h.t - 0.03, h.t + 0.03, 0.3, sy - 0.5, z, z + 0.15, 'dark');
  f.box(h.t - r, h.t + r, 0, 0.3, z, 0.05, 'stone'); f.box(h.t - r - 0.2, h.t + r + 0.2, 0, 0.15, 0.05, 0.4, 'stone');
  // flagpole on the pilaster above
  const a = [h.t, 8.3, 0.55], c = [h.t, 15.9, 2.5], w = 0.07, e = [[w, 0], [0, w], [-w, 0], [0, -w]];
  e.forEach((u, i) => { const v = e[(i + 1) % 4]; f.quad([a[0] + v[0], a[1], a[2] + v[1]], [a[0] + u[0], a[1], a[2] + u[1]], [c[0] + u[0], c[1], c[2] + u[1]], [c[0] + v[0], c[1], c[2] + v[1]], 'white'); });
  f.box(h.t - 0.09, h.t + 0.09, 8.2, 8.45, 0.27, 0.65, 'dark');
}

/** The rear of a free-standing gable or cornice, `depth` behind the wall. */
function back(f: Front, ring: P2[], depth: number) {
  const p = T.ShapeUtils.triangulateShape(ring.map(q => new T.Vector2(...q)), []);
  f.tris(p.flatMap(k => [...k].reverse().map(i => [ring[i][0], ring[i][1], -depth] as [number, number, number])), 'pink');
}

/** Singel 258: the white stucco house with its neck gable, reliefs between the floors and a high stoop. */
function whiteHouse(f: Front) {
  const L = f.len, w = 'pink', x = [1.25, 3.0, 4.72], T0 = 14.1;
  const wins: Hole[] = [{t: x[0], w: 1.25, y0: 2.55, y1: 6.15}, {t: x[1], w: 1.25, y0: 2.55, y1: 6.15}, ...x.flatMap(t => [{t, w: 1.25, y0: 7.2, y1: 9.85}, {t, w: 1.25, y0: 10.9, y1: 12.75}])];
  const doorway: Hole = {t: x[2], w: 1.25, y0: 1.95, y1: 6.15}, cellar: Hole[] = [{t: x[0], w: 1.2, y0: 0.35, y1: 1.75}];
  f.wall(rect(0, L, 0, T0), [...wins, doorway, ...cellar], w, 0, 0.22);
  for (const h of wins) { f.glaze(h, {frame: 'white', lights: h.y0 < 3 ? 2 : 2, transoms: [h.y0 + (h.y1 - h.y0) * 0.56], bar: 0.07, depth: 0.22}); f.box(h.t - 0.72, h.t + 0.72, h.y0 - 0.12, h.y0, 0, 0.12, 'white'); }
  for (const h of cellar) { f.face(outline(h), [], -0.22, 'dark'); }
  f.face(rect(4.095, 5.345, 1.95, 4.4), [], -0.22, 'dark'); for (const [y0, y1] of [[2.1, 2.9], [3.05, 4.25]]) f.box(x[2] - 0.45, x[2] + 0.45, y0, y1, -0.22, -0.16, 'bronze');
  f.glaze({t: x[2], w: 1.25, y0: 4.55, y1: 6.15}, {frame: 'white', lights: 1, depth: 0.22}); f.box(4.095, 5.345, 4.4, 4.58, -0.22, 0.06, 'white');
  f.put(new T.TorusGeometry(0.42, 0.04, 4, 12).scale(1, 1.4, 1).translate(x[2], 5.35, -0.14), 'dark');
  // carved panels between the floors
  for (const t of x) for (const y of [6.68, 10.35]) if (y < 7 || t === x[2]) { f.box(t - 0.6, t + 0.6, y - 0.22, y + 0.2, 0, 0.06, 'white'); for (const k of [-0.36, 0, 0.36]) boss(f, t + k, y + (k ? 0.05 : -0.06), 0.07, 0.17, 'white'); }
  f.band(0, L, 0, 2.2, 0.06, 'white'); f.band(0, L, 2.2, 2.34, 0.12, 'white');
  f.run([[0, 13.75], [0.12, 13.75], [0.3, 14.0], [0.3, 14.12], [0, 14.2]], 0, L, 'white');
  // neck gable between carved claws
  const M = L / 2, n = 1.42, claw = (s: number): P2[] => { const c: P2[] = Array.from({length: 8}, (_, i) => { const u = i / 7 * Math.PI / 2; return [M + s * (n + (M - n - 0.12) * (1 - Math.sin(u))), 14.95 + 3.0 * (1 - Math.cos(u))] as P2; }); return c; };
  const right = claw(1), left = claw(-1), gw: Hole = {t: M, w: 0.72, y0: 14.45, y1: 15.95}, eye = Array.from({length: 12}, (_, k) => [M + 0.27 * Math.cos(k * Math.PI / 6), 17.0 + 0.27 * Math.sin(k * Math.PI / 6)] as P2);
  const body: P2[] = [[0.12, T0], [L - 0.12, T0], ...right, [M + n, 18.7], [M - n, 18.7], ...[...left].reverse()];
  f.slab(body, -0.35, 0, w, [outline(gw), eye]); back(f, body, 0.35);
  f.glaze(gw, {frame: 'white', lights: 1, transoms: [15.2], depth: 0.2}); f.face(eye, [], -0.12, 'glass');
  for (const s of [-1, 1]) { f.box(M + s * 0.62 - 0.22, M + s * 0.62 + 0.22, 14.45, 15.95, 0, 0.07, 'dark'); for (let i = 0; i < 4; i++) boss(f, M + s * (1.65 + i * 0.27), 16.3 - i * 0.42, 0.05, 0.24, 'pink'); boss(f, M + s * (M - 0.3), 15.2, -0.1, 0.24, 'pink'); }
  f.box(M - 0.95, M + 0.95, 16.1, 16.25, 0, 0.12, 'white'); f.put(new T.TorusGeometry(0.33, 0.07, 4, 12).translate(M, 17.0, 0.04), 'white');
  for (const s of [-1, 1]) f.box(M + s * 1.2 - 0.17, M + s * 1.2 + 0.17, 14.3, 18.3, 0, 0.1, 'pink');
  f.box(M - n - 0.25, M + n + 0.25, 18.4, 18.75, -0.4, 0.28, 'pink');
  const ped = Array.from({length: 9}, (_, i) => { const u = 1 - i / 4; return [M + u * (n + 0.3), 18.75 + 0.85 * (1 - u * u)] as P2; });
  f.slab(ped, -0.4, 0.22, 'pink'); back(f, ped, 0.4); boss(f, M, 19.75, -0.05, 0.22, 'gold'); boss(f, M, 20.05, -0.05, 0.13, 'gold');
  // stoop: steps up from the left to a landing before the door
  f.box(3.75, 5.6, 0, 1.95, 0.06, 1.35, 'stone'); f.box(4.3, 5.2, 0.7, 1.4, 1.35, 1.41, 'white');
  for (let i = 0; i < 8; i++) f.box(1.75 + i * 0.25, 3.75, i * 0.235, (i + 1) * 0.235, 0.06, 1.35, 'stone');
  for (const t of [3.75, 4.65, 5.55]) f.box(t - 0.03, t + 0.03, 1.95, 2.95, 1.25, 1.31, 'bronze');
  f.box(3.72, 5.58, 2.9, 2.96, 1.25, 1.31, 'bronze'); f.slab([[1.8, 1.15], [1.8, 1.09], [3.75, 2.9], [3.75, 2.96]], 1.25, 1.31, 'bronze'); f.box(1.8, 1.86, 0.1, 1.12, 1.25, 1.31, 'bronze');
}

/** The wing on the Herengracht: brown brick piers, tile pictures at street level, a round balcony and a glazed top. */
function herengracht(f: Front) {
  const L = f.len, B: [number, number][] = [[0.48, 1.8], [2.3, 3.45], [3.95, 5.27]], br = 'brick';
  const lights: Hole[] = [], tiles: Hole[] = [], cell: Hole[] = [], glassTop: Hole[] = [];
  B.forEach(([a, b], i) => {
    const t = (a + b) / 2, w = b - a;
    cell.push({t, w, y0: 1.12, y1: 1.6}); tiles.push({t, w: w - 0.1, y0: 1.85, y1: 3.55});
    if (i !== 1) lights.push({t, w, y0: 5.62, y1: 7.25}, {t, w, y0: 9.2, y1: 10.9});
    glassTop.push({t, w, y0: i === 1 ? 12.05 : 12.6, y1: 17.1});
  });
  const louvre: Hole = {t: B[1][0] + 0.575, w: 1.15, y0: 5.6, y1: 7.3}, french: Hole = {t: louvre.t, w: 1.15, y0: 9.15, y1: 11.7};
  f.wall(rect(0, L, 0, 18.1), [...lights, ...tiles, ...cell, ...glassTop, louvre, french], br, 0, 0.2);
  for (const h of cell) { f.glaze(h, {frame: 'white', lights: 3, depth: 0.12}); }
  for (const h of lights) { f.glaze(h, {frame: 'white', lights: 1, bar: 0.09, depth: 0.12}); f.box(h.t - h.w / 2, h.t + h.w / 2, h.y0 - 0.1, h.y0, 0, 0.06, 'white'); }
  tiles.forEach((h, i) => {
    f.face(outline(h), [], -0.2, 'white'); f.surround(h, 'stone', 0.1, 0.05);
    const p = (a: number, b: number, y0: number, y1: number, c: Col, o = -0.14) => f.box(h.t + a * h.w, h.t + b * h.w, y0, y1, -0.2, o, c);
    p(-0.5, 0.5, 1.85, 2.02, 'red'); p(-0.5, 0.5, 2.02, 2.25, 'ochre'); p(-0.5, 0.5, 3.0, 3.12, 'ochre'); p(-0.5, 0.5, 3.45, 3.55, 'red');
    if (i === 1) { p(-0.5, 0.5, 2.25, 3.0, 'red'); p(-0.5, 0.5, 3.12, 3.45, 'red'); for (const k of [-0.32, 0, 0.32]) { f.face(outline(round(h.t + k * h.w, 0.2, 2.32, 2.92), 0, 6), [], -0.09, 'white'); p(k - 0.09, k + 0.09, 3.18, 3.4, 'white', -0.09); } }
  });
  // shutters of the plant room, brick piers either side of the middle
  f.face(outline(louvre), [], -0.2, 'dark'); for (let y = 5.75; y < 7.2; y += 0.2) f.box(louvre.t - 0.56, louvre.t + 0.56, y, y + 0.07, -0.2, -0.08, 'bronze');
  f.glaze(french, {frame: 'dark', lights: 3, transoms: [11.0], depth: 0.2});
  for (const t of [0.16, 2.05, 3.7, L - 0.16]) f.box(t - 0.16, t + 0.16, 0, 12.4, 0, 0.12, br);
  // round balcony on a tapering foot
  const R = 0.72, ct = louvre.t, half = (y0: number, y1: number, r0: number, r1: number, c: Col) => f.put(new T.CylinderGeometry(r1, r0, y1 - y0, 10, 1, true, -Math.PI / 2, Math.PI).translate(ct, (y0 + y1) / 2, 0), c);
  half(8.5, 8.95, 0.45, R, br); half(8.95, 9.15, R, R, 'white'); f.put(new T.CircleGeometry(R, 10, 0, Math.PI).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(ct, 9.15, 0), 'stone'); f.put(new T.CircleGeometry(0.45, 10, 0, Math.PI).rotateX(Math.PI / 2).translate(ct, 8.5, 0), br);
  for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + Math.PI * i / 10; f.put(new T.BoxGeometry(0.035, 0.9, 0.035).translate(ct + (R - 0.04) * Math.sin(a), 9.6, (R - 0.04) * Math.cos(a)), 'dark'); }
  half(10.05, 10.11, R, R, 'dark'); half(10.05, 10.11, R - 0.06, R - 0.06, 'dark');
  // glazed upper floors with white bars, a white cornice breaking up in the middle
  for (const h of glassTop) f.glaze(h, {frame: 'white', lights: h.w > 1.2 ? 2 : 3, transoms: [13.3, 14.7, 15.4, 16.2], bar: 0.08, depth: 0.12});
  for (const t of [0.4, 1.88, 2.22, 3.53, 3.87, 5.35]) f.box(t - 0.06, t + 0.06, 12.5, 17.3, 0, 0.1, 'white');
  f.box(2.2, 3.55, 11.75, 12.02, 0, 0.12, 'white');
  const lo: P2[] = [[0, 17.3], [L, 17.3], [L, 18.15], [3.95, 18.0], [L / 2, 18.85], [1.8, 18.0], [0, 18.15]];
  f.slab(lo, -0.3, 0.3, 'pink'); back(f, lo, 0.3);
}

const SINGEL_BAYS = [2.23, 4.85, 7.45, 10.07, 12.79, 15.4, 18.06, 20.79, 23.72, 26.76, 29.68, 32.73, 35.65, 38.6, 41.4, 44.3];
const RAADHUIS_BAYS = [2.55, 5.65, 8.68, 11.7, 14.7, 17.72, 20.75, 23.75];
const between = (b: number[], first: number, last: number) => [first, ...b.slice(1).map((t, i) => (t + b[i]) / 2), last];

export function buildHandelsbank(_w: number, _d: number, b: BuildingTools) {
  const src = source as unknown as {facadeRing: number[][]; surfaces: Surface[]; nativeRing: number[][]; anchorRD: [number, number]; bagId: string};
  const part: PandPart = {pand: fullPand(String(src.bagId)), ring: (spec as unknown as {landmarkShare: {ring: [number, number][]}}).landmarkShare.ring};
  const isBank = inPart(src, part), ring0 = src.facadeRing, at = (i: number) => ring0[i] as P2;
  const restWall = (sf: Surface) => {
    const pts = sf.rings[0], cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cz = pts.reduce((a, p) => a + p[2], 0) / pts.length;
    for (const H of REST) { const {f, len} = ringFrame(ring0, H.e), {t, d} = frameCoords(f, cx, cz); if (t > -0.2 && t < len + 0.2 && Math.abs(d) < 0.5) return H.wall; }
    return 'brick';
  };
  const singel = new Front(b, at(31), at(36)), raadhuis = new Front(b, at(36), at(37)), white = new Front(b, at(27), at(31)), west = new Front(b, at(4), at(5));
  // The walls this file draws itself, and the 3DBAG volume over the stoop of Singel 258, leave the shell.
  const local = (f: Front, p: number[]) => { const dx = p[0] - f.a[0], dz = p[2] - f.a[1], tx = (f.e[0] - f.a[0]) / f.len, tz = (f.e[1] - f.a[1]) / f.len; return {t: dx * tx + dz * tz, o: -dx * tz + dz * tx}; };
  const drawn = (sf: Surface) => sf.type === 'WallSurface' && sf.rings[0].every(p => p[1] < 19.3) && (Math.min(...sf.rings[0].map(p => p[1])) < 0.1 || sf.rings[0].every(p => { const l = local(white, p); return l.t > 0 && l.t < white.len + 0.5 && l.o > -0.62; }))
    && [singel, raadhuis, white, west].some(f => sf.rings[0].every(p => { const l = local(f, p); return l.t > -0.45 && l.t < f.len + 0.45 && l.o > -0.62 && (l.o < 0.5 || f === white); }));
  // A 3DBAG shard (one vertex at 23.4 m over an 18.1 m eaves) is clamped to the eaves.
  const surfaces = reshapeShell(src.surfaces, {compress: [{inside: (x, z) => x < -26 && z > -13.6 && z < -12.2, y0: 18.1, s: 0}]})
    .map(sf => (sf.type === 'RoofSurface' ? {...sf, rings: sf.rings.map(r => r.filter(p => !(local(white, p).o > 0.35 && local(white, p).t > 0 && local(white, p).t < white.len + 0.5)))} : sf));
  addShell(b, {surfaces, nativeRing: src.nativeRing}, {
    wall: SAND, roof: 'slate', skip: drawn,
    wallFor: sf => (isBank(sf) ? SAND : restWall(sf)),
    roofFor: sf => (isBank(sf) && Math.min(...sf.rings[0].map(p => p[1])) > 21.8 ? 'concrete' : 'slate'),
  });
  restFronts(b, ring0);
  whiteHouse(white); herengracht(west);

  const sp = between(SINGEL_BAYS, 0.72, singel.len - 0.25), rp = between(RAADHUIS_BAYS, 0.25, 25.2);
  bankFront(singel, {
    bays: SINGEL_BAYS, piers: sp, proud: [[sp[2] - 0.7, sp[7] + 0.7], [sp[9] - 0.7, sp[14] + 0.7]], leaf: [0, 1, 7, 8, 14, 15], door: 22.2, corner: 'right',
    cellar: SINGEL_BAYS.slice(0, 7).map((t, i): Hole => (i === 0 || i === 2 ? {t, w: 1.5, y0: 0.12, y1: 1.85} : {t, w: 1.5, y0: 0.55, y1: 1.85})),
  });
  // blue-stone panels under the windows north of the entrance
  for (const t of SINGEL_BAYS.slice(9, 13)) for (let k = 0; k < 4; k++) singel.box(t - 0.78, t + 0.78, 0.1 + k * 0.48, 0.34 + k * 0.48, 0.18, 0.235, 'greyBrick');
  bankFront(raadhuis, {bays: RAADHUIS_BAYS, piers: rp, proud: [[rp[2] - 0.7, rp[6] + 0.7]], leaf: [0, 1, 6, 7], corner: 'left', cellar: []});
  strokeLetters(raadhuis, 'TRAINMORE', 3.0, 6.45, 0.135, 0.5, 'white', 3.1);
  // stone chimney-like finials on the corners of the mansard
  const free = new Front(b, [0, 0], [1, 0]);
  for (const [x, z] of [[15.9, -23.4], [1.9, -25.9], [8.4, 9.6]]) {
    const post = (r: number, y0: number, y1: number, c: Col, r1 = r, n = 4) => free.put(new T.CylinderGeometry(r1, r, y1 - y0, n).rotateY(Math.PI / n).translate(x, (y0 + y1) / 2, z), c);
    post(0.62, 22.8, 24.7, SAND); post(0.78, 24.7, 24.9, SAND); post(0.28, 24.9, 25.2, 'stone', 0.5, 8); post(0.5, 25.2, 25.5, 'stone', 0.42, 8); post(0.42, 25.5, 25.95, 'stone', 0.05, 8);
  }
}

type RestHouse = {e: number; t?: [number, number]; wall: string; top: number; bays: number; floor?: number};
/**
 * The walls round the inner courts, per ring edge: brown or dark brick behind the Herengracht houses, seen only from above, with a plain
 * window grid (inferred; no panorama sees them). Heights are the 3DBAG wall tops along each edge.
 */
const REST: RestHouse[] = [
  {e: 22, wall: 'brick', top: 12.1, bays: 4}, {e: 18, t: [0.9, 7.9], wall: 'brick', top: 11.4, bays: 3}, {e: 26, wall: 'brick', top: 13.3, bays: 6}, {e: 24, wall: 'brick', top: 7.3, bays: 2},
  {e: 7, wall: 'brick', top: 4.6, bays: 2, floor: 3.2}, {e: 14, wall: 'brick', top: 5.5, bays: 3}, {e: 17, t: [0.3, 4.6], wall: 'brick', top: 12.0, bays: 2}, {e: 3, wall: 'brick', top: 9.1, bays: 10},
  {e: 5, t: [0, 12.5], wall: 'brick', top: 13.0, bays: 4},
];

function restFronts(b: BuildingTools, ring: number[][]) {
  const sink0 = getSink();
  setSink(0.12, true);
  for (const H of REST) {
    const {f, len} = ringFrame(ring, H.e), t0 = H.t?.[0] ?? 0, t1 = H.t?.[1] ?? len;
    rowFront(b, f, {
      t0, t1, top: H.top, bays: H.bays, storeys: storeysUnder(H.top, {ground: 0.8, floor: H.floor ?? 3.6, winH: 2.2, attic: 0.7}), margin: 0.5, winW: Math.min(1.4, (t1 - t0 - 1) / H.bays * 0.6),
      doors: [], frame: 'white', glass: 'glass', sill: 'stone', door: 'dark', stone: 'stone',
    });
  }
  setSink(sink0);
}
