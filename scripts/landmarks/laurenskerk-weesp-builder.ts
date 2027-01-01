import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {turned} from './flat-block-kit';
import {deck, opening, outline, rect, solidBox, type Col, type Front, type Hole, type P2} from './masonry-front-kit';
import source from './laurenskerk-weesp-footprints.json';

/**
 * Grote of Sint-Laurenskerk, Nieuwstraat 31, Weesp (1462): a brick Gothic church with a high nave, lower aisles behind buttresses, a
 * five-sided choir with tall windows, a west tower with rows of small arches under every string course and an open lantern on its
 * slate spire, a sacristy, a round-cornered brick store and a verger's house against its south side. West, north and east sides are
 * measured on panoramas of June 2019 and September 2020, the plan on the register, heights on the national height scan; the south
 * aisle stands behind trees and repeats the bays of the north one, whose buttresses the register shows on both sides.
 *
 * `plain` leaves out what nobody sees from afar (tracery, stones, string courses, arches) and lays the glass flat on the walls: the source of
 * the far models (scripts/landmarks/lod1-sources.ts), which otherwise spend their triangles on some 400 loose stones.
 *
 * Axes: `u` eastwards along the church, `v` northwards, y = 0 is the square before the tower.
 */
const C = {brick: 'brick', house: 'greyBrick', stone: 'stone', cream: 'white', glass: 'glass', dark: 'dark', slate: 'slate', lead: 'concrete', tile: 'red', gold: 'gold', dial: 'blue', door: 'bronze'} as const;
const MID = 3.4, EAVE = 17.9, RIDGE = 27.1, HALF = 6.05, AISLE = 8.9, BAYS = [7.7, 12.6, 17.5, 22.3, 27.1, 32, 36.9, 41.6];
const point = (t: number, w: number, y0: number, y1: number, rise: number): Hole => ({t, w, y0, y1, rise, pointed: true, seg: 8});

export function buildLaurenskerkWeesp(_w: number, _d: number, tools: BuildingTools, plain = false) {
  const {wall, sheet, b, at: xy} = turned(tools, source.anchorRD, [131471, 479974], -14.6);
  const lid = (y: number, c: Col, ...p: P2[]) => deck(b, p.map(q => xy(...q)), y, c);
  const S = MID - HALF, N = MID + HALF, SA = -7.2, NA = 15;
  /** Leaded Gothic window: cream stone tracery whose lights end in points of their own. */
  const tracery = (f: Front, h: Hole, n: number) => {
    const spring = h.y1 - (h.rise ?? 0), rows = Math.max(2, Math.round((spring - h.y0) / 1.5)), w = h.w / n;
    f.glaze(h, {frame: C.cream, glass: C.glass, depth: 0.28, lights: n, transoms: Array.from({length: rows - 1}, (_, k) => h.y0 + (spring - h.y0) * (k + 1) / rows), bar: 0.06, rail: true});
    for (let k = 0; k < n; k++) f.hood(point(h.t - h.w / 2 + (k + 0.5) * w, w - 0.12, h.y0, spring + w * 0.55, w * 0.62), C.cream, 0.07, 0.09, 0, -0.28);
    f.quad([h.t - h.w / 2 - 0.05, h.y0 - 0.02, 0.06], [h.t + h.w / 2 + 0.05, h.y0 - 0.02, 0.06], [h.t + h.w / 2 + 0.05, h.y0 + 0.24, -0.26], [h.t - h.w / 2 - 0.05, h.y0 + 0.24, -0.26], C.stone);
  };
  const flat = (f: Front, h: Hole, c: Col = C.glass) => f.patch(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1 - (h.rise ?? 0) * 0.4, 0.06, c);
  const lit = (f: Front, hs: Hole[], y1: number, n = 3, y0 = 0) => {
    if (plain) { f.patch(0, f.len, y0, y1, 0, C.brick); hs.forEach(h => flat(f, h)); return f; }
    f.wall(rect(0, f.len, y0, y1), hs, C.brick, 0, 0.28); hs.forEach(h => { tracery(f, h, n); f.hood(h, C.tile, 0.16, 0.05, 0.05); }); return f; };
  /** Stepped buttress with stone blocks on its edges; it ends in a sloping cap or, on the choir, in a small stone gable. */
  const buttress = (f: Front, t: number, w: number, d: number, top: number, gabled = false, foot = 0) => {
    if (plain) { solidBox(f, t - w / 2, t + w / 2, foot, top + 0.4, -0.15, d - 0.1, C.brick); return; }
    const a = t - w / 2, z = t + w / 2, steps = gabled ? [3.2, 10.2] : [3.2], o = [d, d - 0.14, d - 0.34];
    [foot, ...steps].forEach((y, k) => {
      const end = steps[k] ?? top; if (end <= y) return; solidBox(f, a, z, y, end, -0.15, o[k], C.brick);
      if (steps[k] && steps[k] > foot) f.prism([[a - 0.05, end - 0.02], [z + 0.05, end - 0.02], [z + 0.05, end + 0.14], [a - 0.05, end + 0.14]], o[k + 1] - 0.05, o[k] + 0.06, C.stone);
    });
    const last = o[steps.length];
    for (let y = Math.max(foot, 3.2) + 0.7, k = 0; y < top - 0.5; y += 1.15, k++) { const q = y < 10 || !gabled ? o[1] : o[2], s = k % 2 ? 0.24 : 0.38; if (Math.abs(y - 10.2) < 0.4) continue; for (const [p, r] of [[a - 0.05, a + s], [z - s, z + 0.05]]) f.box(p, r, y, y + 0.27, q - 0.5 + s, q + 0.05, C.stone); }
    if (gabled) f.prism([[a - 0.07, top], [z + 0.07, top], [z + 0.07, top + 0.12], [t, top + 0.95], [a - 0.07, top + 0.12]], -0.1, last + 0.08, C.stone);
    else { f.quad([a - 0.05, top, last + 0.06], [z + 0.05, top, last + 0.06], [z + 0.05, top + 0.75, 0], [a - 0.05, top + 0.75, 0], C.stone); for (const [s, r] of [[a - 0.05, 0], [z + 0.05, 1]]) f.tris(r ? [[s, top, last + 0.06], [s, top, 0], [s, top + 0.75, 0]] : [[s, top, 0], [s, top, last + 0.06], [s, top + 0.75, 0]], C.stone); }
  };
  const string = (f: Front, y: number, a = 0, z = f.len, out = 0.1) => { if (!plain) f.box(a, z, y, y + 0.16, 0, out, C.stone); };

  // ==== Aisles: eight bays of three-light windows, slate lean-to roofs against the nave
  const north = wall([43.9, NA], [4.7, NA]), south = wall([4.7, SA], [43.9, SA]), high: [Front, (u: number) => number][] = [[wall([44, N], [4.7, N]), u => 44 - u], [wall([4.7, S], [44, S]), u => u - 4.7]];
  const shut = [22.3, 27.1]; // two south bays stand behind the verger's house
  lit(north, BAYS.map(u => point(43.9 - u, 1.95, 3.65, 8.2, 1.5)), AISLE); lit(south, BAYS.filter(u => !shut.includes(u)).map(u => point(u - 4.7, 1.95, 3.65, 8.2, 1.5)), AISLE);
  lid(AISLE, C.lead, [5.1, SA], [43.9, SA], [43.9, NA], [5.1, NA]);
  for (const u of [9.95, 15, 20, 24.65, 29.55, 34.45, 39.3]) buttress(north, 43.9 - u, 0.88, 0.9, 7.6); buttress(north, 0.45, 0.8, 0.5, 7.6); for (const u of [9.95, 15, 34.3, 38.9]) buttress(south, u - 4.7, 0.88, 0.85, 7.6);
  string(north, 3.2); string(south, 3.2, 0, 14.6); string(south, 3.2, 27.3, 34.1);
  for (const [f, v, w] of [[north, NA, 1], [south, SA, -1]] as const) { solidBox(f, 0, f.len, AISLE - 0.2, AISLE + 0.04, -0.1, 0.38, C.lead); const e = v + w * 0.45, i = w > 0 ? N - 0.05 : S + 0.05, pts: [number, number, number][] = [[5.02, e, AISLE], [43.58, e, AISLE], [43.58, i, 13.9], [5.02, i, 13.9]]; sheet(w > 0 ? pts : [pts[1], pts[0], pts[3], pts[2]], C.slate, 0.14); }
  for (const [p, q, k] of [[[4.7, NA], [4.7, N], 2], [[4.7, S], [4.7, SA], 3], [[43.9, SA], [43.9, S], 0], [[43.9, N], [43.9, NA], 1]] as [P2, P2, number][]) {
    const f = wall(p, q), lo = AISLE + 0.15, hi = 14.35, west = k > 1, f0 = k % 2; // the west ends have a window of their own
    if (west) {
      const t = f0 ? 1.42 : 3.1, h = point(t, 1.95, 4.1, 9.75, 1.55);
      f.wall([[0, 0], [f.len, 0], [f.len, f0 ? lo : hi], [0, f0 ? hi : lo]], plain ? [] : [h], C.brick, 0, 0.28); if (plain) flat(f, h); else { tracery(f, h, 3); f.hood(h, C.tile, 0.16, 0.05, 0.05); }
      string(f, 3.55, f0 ? -3.65 : 0, f0 ? f.len : f.len + 0.6); buttress(f, f0 ? -1.36 : f.len + 0.18, 0.92, 0.82, 9.3);
    } else f.slab([[0, 0], [f.len, 0], [f.len, f0 ? lo : hi], [0, f0 ? hi : lo]], -0.25, 0, C.brick);
    const y = (t: number) => f0 ? hi + (lo - hi) * t / f.len : lo + (hi - lo) * t / f.len; f.prism([[-0.05, y(0)], [f.len + 0.05, y(f.len)], [f.len + 0.05, y(f.len) + 0.16], [-0.05, y(0) + 0.16]], -0.3, 0.07, C.stone);
  }
  for (const v of [NA - 0.45, SA + 0.45]) { buttress(wall([4.7, v + 0.45], [4.7, v - 0.45]), 0.45, 0.88, 0.85, 8.1); }

  // ==== Nave above the aisles, and the choir on tall windows
  for (const [f, t] of high) { lit(f, BAYS.map(u => point(t(u), 1.6, 14.3, 16.7, 1.1)), EAVE, 3, 12.6); }
  const ring: P2[] = [[44, S], [60.6, S + 0.35], [64, 1.75], [64, 5.85], [61.1, N - 0.1], [44, N]];
  const choir = ring.slice(0, -1).map((p, i) => wall(p, ring[i + 1])), at = (u: number) => u - 44, apse = (f: Front, w: number) => [point(f.len / 2, w, 4.1, 16.5, w * 0.85)];
  lit(choir[0], [point(at(47), 2.2, 11.6, 16.5, 1.7), point(at(53.2), 2.2, 10.2, 16.5, 1.7), point(at(58.6), 1.9, 4.6, 16.5, 1.6)], EAVE);
  lit(choir[1], apse(choir[1], 2.15), EAVE); lit(choir[2], apse(choir[2], 2.05), EAVE); lit(choir[3], apse(choir[3], 2.05), EAVE);
  lit(choir[4], [point(61.1 - 58.6, 2.1, 4.6, 16.5, 1.7), point(61.1 - 53.1, 2.4, 4.6, 16.5, 1.8), point(61.1 - 46.9, 2.2, 8.4, 16.5, 1.7)], EAVE);
  const corner = (u: number, v: number, deg: number, d: number) => { const a = deg * Math.PI / 180, x = Math.sin(a) * 0.46, z = Math.cos(a) * 0.46; buttress(wall([u + x, v - z], [u - x, v + z]), 0.46, 0.92, d, 17.6, true); };
  corner(60.6, S + 0.35, -66, 1.35); corner(64, 1.75, -22, 1.4); corner(64, 5.85, 22, 1.5); corner(61.1, N - 0.1, 66, 1.4);
  buttress(choir[0], at(50), 0.9, 1, 17.6, true, 8.4); buttress(choir[0], at(56), 0.9, 1, 17.6, true); buttress(choir[4], 61.1 - 56, 1.05, 1.7, 17.6, true); buttress(choir[4], 61.1 - 50.2, 1.05, 1.5, 17.6, true); buttress(choir[4], 61.1 - 44.5, 0.9, 1.2, 17.6, true, 6);
  choir.forEach((f, i) => { string(f, 3.55, i ? 0 : at(57)); }); for (const f of [...choir, ...high.map(h => h[0])]) f.box(0, f.len, EAVE - 0.34, EAVE - 0.04, 0, 0.2, C.lead);
  lid(EAVE, C.lead, ...ring); lid(EAVE, C.lead, [4.95, S], [44, S], [44, N], [4.95, N]);
  // Slate roof with a five-sided end, a gable to the west and a small open turret where the choir begins.
  const e = HALF + 0.35, apex: [number, number, number] = [58.2, MID, RIDGE];
  sheet([[5.17, MID - e, EAVE], [60.75, MID - e + 0.3, EAVE], apex, [5.17, MID, RIDGE]].map(p => p as [number, number, number]), C.slate, 0.14); sheet([[61.25, MID + e - 0.15, EAVE], [5.17, MID + e, EAVE], [5.17, MID, RIDGE], apex], C.slate, 0.14);
  const rim: P2[] = [[60.75, MID - e + 0.3], [64.38, 1.6], [64.38, 6], [61.25, MID + e - 0.15]]; for (let i = 0; i < 3; i++) sheet([[...rim[i], EAVE], [...rim[i + 1], EAVE], apex], C.slate, 0.14);
  const west = wall([4.7, N], [4.7, S]), gable: P2[] = [[0, 0], [2 * HALF, 0], [2 * HALF, EAVE + 0.1], [HALF, RIDGE + 0.45], [0, EAVE + 0.1]]; west.slab(gable, -0.4, 0, C.brick);
  for (const s of [0, 1]) { const p: P2 = s ? [HALF, RIDGE + 0.4] : [-0.1, EAVE], q: P2 = s ? [2 * HALF + 0.1, EAVE] : [HALF, RIDGE + 0.4]; west.prism([p, q, [q[0], q[1] + 0.2], [p[0], p[1] + 0.2]], -0.45, 0.07, C.stone); }
  /** Eight-sided ring of half-width `a` round (u, v). */
  const eight = (u: number, v: number, a: number): P2[] => { const s = a * Math.tan(Math.PI / 8); return [[u - a, v - s], [u - s, v - a], [u + s, v - a], [u + a, v - s], [u + a, v + s], [u + s, v + a], [u - s, v + a], [u - a, v + s]]; };
  const loft = (p: P2[], y0: number, q: P2[], y1: number, c: Col) => p.forEach((m, i) => { const n = (i + 1) % p.length; sheet([[...m, y0], [...p[n], y0], [...q[n], y1], [...q[i], y1]], c); });
  const cone = (p: P2[], y0: number, u: number, v: number, y1: number, c: Col) => p.forEach((m, i) => sheet([[...m, y0], [...p[(i + 1) % p.length], y0], [u, v, y1]], c));
  const rod = (u: number, v: number, y0: number, y1: number, r: number, c: Col) => solidBox(wall([u - r, v], [u + r, v]), 0, 2 * r, y0, y1, -r, r, c);
  const lantern = (u: number, v: number, a: number, y0: number, y1: number, r: number, c: Col) => {
    if (plain) { loft(eight(u, v, a * 0.8), y0, eight(u, v, a * 0.8), y1, c); return; }
    for (const [x, z] of eight(u, v, a)) rod(x, z, y0, y1, r, c); };
  { const u = 43.9, r8 = eight(u, MID, 1.15), q8 = eight(u, MID, 0.95); loft(eight(u, MID, 1.3), RIDGE - 1.6, r8, 27.9, C.slate); lid(27.9, C.lead, ...r8); lantern(u, MID, 0.85, 27.9, 30.1, 0.1, C.cream); loft(q8, 30.1, q8, 30.35, C.lead); lid(30.1, C.lead, ...[...q8].reverse()); loft(eight(u, MID, 1.1), 30.3, eight(u, MID, 0.75), 31, C.lead); cone(eight(u, MID, 0.75), 31, u, MID, 31.6, C.lead); lid(30.32, C.lead, ...[...eight(u, MID, 1.1)].reverse()); rod(u, MID, 31.4, 33.6, 0.05, C.lead); solidBox(wall([u, MID], [u + 0.5, MID]), 0, 0.5, 33, 33.3, -0.03, 0.03, C.gold); }
  rod(58.2, MID, RIDGE - 0.1, RIDGE + 1.9, 0.05, C.lead); solidBox(wall([58.2, MID], [58.7, MID]), 0, 0.45, 28.5, 28.75, -0.03, 0.03, C.gold);
  // Stair turret in the south corner between nave and choir
  { const r = eight(43.6, S - 0.75, 0.95); r.forEach((p, i) => { const f = wall(p, r[(i + 1) % 8]); f.patch(0, f.len, 7, 20.4, 0, C.brick); f.box(-0.03, f.len + 0.03, 20.2, 20.5, 0, 0.1, C.stone); if (i === 1) f.box(f.len / 2 - 0.08, f.len / 2 + 0.08, 18.4, 19.2, 0, 0.05, C.stone); }); lid(20.5, C.stone, ...r); cone(eight(43.6, S - 0.75, 1.06), 20.5, 43.6, S - 0.75, 22.6, C.stone); }

  // Stair turret in the north corner between tower and nave, with a small door on steps
  { const r: P2[] = [[4.7, 8.79], [3.2, 8.79], [2.8, 8.4], [2.8, 7]], apex: [number, number, number] = [4.75, 6.95, 11.6], out: P2[] = [[4.75, 8.95], [3.13, 8.95], [2.64, 8.47], [2.64, 6.95]];
    for (let i = 0; i < 3; i++) {
      const f = wall(r[i], r[i + 1]), door: Hole = {t: f.len - 0.5, w: 0.68, y0: 0.9, y1: 3.05, rise: 0.12}, slots = [6.8, 9].map(y => opening(0.45, 0.65, y, y + 0.4)), hs = i === 2 ? [door, ...slots] : [];
      f.wall(rect(0, f.len, 0, 10), hs, C.brick, 0, 0.2); slots.forEach(h => { if (i === 2) f.blind(h, C.dark, 0.18); }); sheet([[...out[i], 9.95], [...out[i + 1], 9.95], apex], C.slate, 0.12);
      if (i === 2) { f.blind(door, C.door, 0.18); [[0.9, 0.28], [0.6, 0.56], [0.3, 0.82]].forEach(([o, y], n) => solidBox(f, f.len - 1.1 + n * 0.1, f.len - 0.02, 0, y, -0.1, o, C.stone)); }
    }
    lid(9.9, C.lead, ...r, [4.7, 7]);
  }

  // ==== Tower
  const u0 = -0.8, u1 = 5.3, v0 = 1, v1 = 7, mu = 2.25, mv = 4, TOP = 24.9, floors = [5.4, 10, 14.8, 20.1];
  const sides = [wall([u0, v1], [u0, v0]), wall([u0, v0], [u1, v0]), wall([u1, v0], [u1, v1]), wall([u1, v1], [u0, v1])];
  sides.forEach((f, i) => {
    const m = f.len / 2, bell = point(m, 1.35, 20.75, 23.2, 1.1), niche = point(m, 1.35, 15.55, 18.5, 1.15), pane = opening(m - 0.6, m + 0.6, 15.6, 17.2), door: Hole = {t: m, w: 1.75, y0: 1.2, y1: 4, rise: 0.55}, slit = i === 3 ? m + 0.95 : m - 0.75, slits = [5.95, 10.75].map(y => opening(slit, slit + 0.15, y, y + 1));
    if (plain) { f.patch(0, f.len, i === 2 ? 14 : 0, TOP, 0, C.brick); flat(f, bell, C.dark); if (i !== 2) flat(f, pane); if (!i) flat(f, door, C.door); return; }
    if (i === 2) { f.wall(rect(0, f.len, 14, TOP), [bell], C.brick, 0, 0.3); } else f.wall(rect(0, f.len, 0, TOP), [bell, niche, ...(i ? slits : [door, ...slits])], C.brick, 0, 0.3);
    f.blind(bell, C.dark, 0.3); f.box(m - 0.1, m + 0.1, 20.75, 22.3, -0.3, -0.05, C.brick); for (const s of [-1, 1]) f.hood(point(m + s * 0.33, 0.46, 20.8, 22.6, 0.5), C.stone, 0.08, 0.2, 0, -0.3); f.hood(bell, C.tile, 0.16, 0.05, 0.03);
    if (i !== 2) {
      f.wall(outline(niche), [pane], C.brick, -0.14, 0.12); f.glaze(pane, {frame: C.cream, glass: C.glass, depth: 0.1, lights: 2, bar: 0.1, rail: true}, -0.14); f.hood(niche, C.tile, 0.16, 0.05, 0.03); slits.forEach(h => f.blind(h, C.dark, 0.25));
      if (!i) { f.blind(door, C.door, 0.25); for (const x of [-0.42, 0, 0.42]) f.box(m + x - 0.02, m + x + 0.02, 1.25, 3.5, -0.25, -0.2, C.dark); f.hood(door, C.tile, 0.45, 0.06, 0.03); [[1.5, 0.3], [1.15, 0.6], [0.8, 0.9], [0.45, 1.12]].forEach(([o, y], n) => solidBox(f, m - 1.7 + n * 0.12, m + 1.7 - n * 0.12, 0, y, -0.1, o, C.stone)); }
    }
    for (const y of floors) if (i !== 2 || y > 14) { string(f, y, -0.12, f.len + 0.12, 0.2); }
    [...floors.slice(1), 24.6].forEach((y, n) => { if (i === 2 && n < 2) return; const lo = [floors[0] + 0.16, floors[1] + 0.16, floors[2] + 0.16, floors[3] + 0.16][n], two: [number, number][] = n < 2 ? [[0.55, m - 0.2], [m + 0.2, f.len - 0.55]] : [[0.55, f.len - 0.55]];
      for (const [a, z] of two) f.corbelArches(a, z, y - 0.5, y, 0.62, C.brick, null, 0.14); for (const [a, z] of [[0, 0.55], [f.len - 0.55, f.len], ...(n < 2 ? [[m - 0.2, m + 0.2]] : [])]) f.box(a, z, lo, y, 0, 0.14, C.brick); });
    solidBox(f, -0.2, f.len + 0.2, 24.6, TOP, -0.2, 0.3, C.lead);
  });
  // Slate spire: from square to eight sides, clocks on the slanting sides, an open lantern under an iron crown
  const h = 3.35, square: P2[] = [[mu - h, mv - h], [mu + h, mv - h], [mu + h, mv + h], [mu - h, mv + h]], oct = eight(mu, mv, 2.45), neck = eight(mu, mv, 1.2), Y0 = 26.4, Y1 = 36.6;
  square.forEach((p, i) => { const q = square[(i + 1) % 4], o = (i * 2 + 1) % 8; sheet([[...p, TOP], [...q, TOP], [...oct[(o + 1) % 8], Y0], [...oct[o], Y0]], C.slate); sheet([[...q, TOP], [...oct[(o + 2) % 8], Y0], [...oct[(o + 1) % 8], Y0]], C.slate); });
  loft(oct, Y0, neck, Y1, C.slate); lid(Y1 + 0.02, C.lead, ...eight(mu, mv, 1.4)); lid(Y1 - 0.14, C.lead, ...[...eight(mu, mv, 1.4)].reverse()); loft(eight(mu, mv, 1.4), Y1 - 0.14, eight(mu, mv, 1.4), Y1 + 0.02, C.lead);
  const rad = (y: number) => 2.45 + (1.2 - 2.45) * (y - Y0) / (Y1 - Y0), facing = (deg: number, o: number, w: number) => { const a = deg * Math.PI / 180, x = Math.cos(a), z = Math.sin(a); return wall([mu + x * o + z * w / 2, mv + z * o - x * w / 2], [mu + x * o - z * w / 2, mv + z * o + x * w / 2]); };
  for (const g of [45, 135, 225, 315]) {
    const f = facing(g, rad(27.2) + 0.12, 2.1), c = 28.1, disc = (r: number): P2[] => Array.from({length: 16}, (_, n) => [1.05 + r * Math.cos(n * Math.PI / 8), c + r * Math.sin(n * Math.PI / 8)]);
    f.prism([[0, 26.9], [2.1, 26.9], [2.1, 29.15], [1.05, 29.7], [0, 29.15]], -1.1, 0, C.slate); f.slab(disc(0.98), 0, 0.06, C.dial); f.slab(disc(0.98), 0.06, 0.11, C.gold, [disc(0.84)]); f.box(1.01, 1.09, c, c + 0.72, 0.06, 0.12, C.gold); f.slab([[1.05, c - 0.05], [1.5, c + 0.24], [1.45, c + 0.32], [1.02, c + 0.05]], 0.06, 0.12, C.gold);
    for (let n = 0; n < 12; n++) { const a = n * Math.PI / 6, x = 1.05 + 0.7 * Math.cos(a), y = c + 0.7 * Math.sin(a); f.box(x - 0.045, x + 0.045, y - 0.045, y + 0.045, 0.06, 0.11, C.gold); }
  }
  for (const g of [0, 90, 180, 270]) for (const [y, w, hh] of [[27, 0.85, 1.25], [31.6, 0.6, 0.95]]) { const f = facing(g, rad(y) + 0.1, w); f.prism([[0, y], [w, y], [w, y + hh], [0, y + hh]], -0.55, 0, C.lead); f.box(0.1, w - 0.1, y + 0.12, y + hh - 0.12, 0, 0.05, C.dark); f.prism([[-0.08, y + hh], [w + 0.08, y + hh], [w + 0.08, y + hh + 0.1], [-0.08, y + hh + 0.1]], -0.55, 0.12, C.cream); }
  lantern(mu, mv, 1.12, Y1, 39.2, 0.11, C.stone); { const c8 = eight(mu, mv, 1.38); loft(c8, 39.2, c8, 39.5, C.lead); lid(39.5, C.lead, ...c8); lid(39.2, C.lead, ...[...c8].reverse()); c8.forEach((p, i) => { const f = wall(p, c8[(i + 1) % 8]); f.box(0, f.len, 38.75, 39.2, -0.32, -0.24, C.stone); }); }
  const o = wall([mu, mv], [mu + 1, mv]); if (plain) cone(eight(mu, mv, 1.2), 39.5, mu, mv, 41.5, C.lead); else for (let n = 0; n < 4; n++) { const a = n * Math.PI / 4 + Math.PI / 8, p = (r: number, y: number) => new T.Vector3(r * Math.cos(a), y, r * Math.sin(a)); o.put(new T.TubeGeometry(new T.CatmullRomCurve3([p(1.2, 39.5), p(1.35, 40.2), p(0.75, 41), p(0, 41.5), p(-0.75, 41), p(-1.35, 40.2), p(-1.2, 39.5)]), 14, 0.055, 4, false), C.lead); }
  rod(mu, mv, 39.4, 43.6, 0.055, C.lead); o.put(new T.SphereGeometry(0.2, 8, 6).translate(0, 42, 0), C.gold); solidBox(wall([mu - 0.35, mv], [mu + 0.45, mv]), 0, 0.8, 42.9, 43.3, -0.03, 0.03, C.gold);

  // ==== Against the walls: north porch with a lead dome, sacristy, brick store, verger's house
  { const r = eight(46.9, N + 1.9, 2.15); r.forEach((p, i) => { const f = wall(p, r[(i + 1) % 8]), d: Hole = {t: f.len / 2, w: 1.05, y0: 0.45, y1: 2.9, rise: 0.525}; if (i === 4) { f.wall(rect(0, f.len, 0, 4.3), [d], C.brick, 0, 0.2); f.blind(d, C.dark, 0.2); f.surround(d, C.stone, 0.16, 0.07); } else f.patch(0, f.len, 0, 4.3, 0, C.brick); solidBox(f, -0.05, f.len + 0.05, 4.1, 4.4, -0.2, 0.2, C.stone); }); const s = [2.2, 2.05, 1.5, 0.5], y = [4.4, 5.2, 6, 6.45]; for (let n = 0; n < 3; n++) loft(eight(46.9, N + 1.9, s[n]), y[n], eight(46.9, N + 1.9, s[n + 1]), y[n + 1], C.lead); cone(eight(46.9, N + 1.9, 0.5), 6.45, 46.9, N + 1.9, 7.1, C.lead); }
  {
    const p1 = wall([44.5, -7.1], [51.5, -7]), p2 = wall([51.5, -6.6], [56.45, -6.3]), big = opening(1.6, 3.7, 2.4, 5.4), small = [opening(1.3, 1.85, 6.5, 7.1), opening(5.1, 5.65, 6.5, 7.1)], low = opening(1.5, 3.3, 1.9, 4), eyes = [0.9, 2.4, 3.9].map((t): Hole => ({t, w: 0.62, y0: 5, y1: 5.65, rise: 0.25}));
    p1.wall(rect(0, p1.len, 0, 8), [big, ...small], C.brick, 0, 0.22); p1.glaze(big, {frame: C.cream, glass: C.glass, depth: 0.18, lights: 4, transoms: [3, 3.6, 4.2, 4.8], bar: 0.07, rail: true}); small.forEach(q => p1.blind(q, C.dark, 0.2)); p2.wall(rect(0, p2.len, 0, 6.4), [low, ...eyes], C.brick, 0, 0.22); p2.glaze(low, {frame: C.cream, glass: C.glass, depth: 0.18, lights: 4, transoms: [2.6, 3.3], bar: 0.07, rail: true}); eyes.forEach(q => p2.blind(q, C.dark, 0.2));
    wall([44.5, S], [44.5, -7.1]).slab([[0, 0], [7.1 + S, 0], [7.1 + S, 8], [0, 10.6]], -0.2, 0, C.brick); wall([51.5, -7], [51.5, S]).slab([[0, 0], [7 + S, 0], [7 + S, 10.6], [0, 8]], -0.2, 0, C.brick); wall([56.45, -6.3], [56.45, S]).slab([[0, 0], [6.3 + S, 0], [6.3 + S, 8.7], [0, 6.4]], -0.2, 0, C.brick);
    sheet([[44.35, -7.45, 7.8], [51.65, -7.35, 7.8], [51.65, S, 10.75], [44.35, S, 10.75]], C.tile, 0.14); sheet([[51.5, -7, 6.25], [56.6, -6.65, 6.25], [56.6, S + 0.05, 8.85], [51.5, S + 0.05, 8.85]], C.tile, 0.14);
  }
  { const r: P2[] = [[39.1, SA], [39.1, -9.6], [39.9, -10.9], [41.9, -11.2], [43.8, -10.8], [44.45, -9.6], [44.45, SA]]; r.slice(0, -1).forEach((p, i) => { const f = wall(p, r[i + 1]); f.patch(0, f.len, 0, 3.2, 0, C.house); solidBox(f, -0.03, f.len + 0.03, 3.2, 3.5, -0.2, 0.1, C.lead); }); lid(3.42, C.lead, ...r); }
  {
    const f = wall([19.4, -12.9], [24, -12.9]), w: Hole = opening(1.4, 2.9, 4.3, 6.5), arch: Hole = {t: 1.75, w: 2.3, y0: 0.1, y1: 3.9, rise: 1.15}, dr = opening(1.35, 2.25, 0.15, 2.45), L: P2[] = [[0, 0], [4.6, 0], [4.6, 5.2], [2.75, 8.3], [2.75, 9.6], [1.85, 9.6], [1.85, 8.3], [0, 5.2]];
    f.wall(L, [w, arch], C.house, 0, 0.3); f.wall(outline(arch), [dr, {t: 1.8, w: 0.6, y0: 2.7, y1: 3.3, rise: 0.3}], C.house, -0.3, 0.12); f.blind(dr, C.dark, 0.12, -0.3); f.glaze({t: 1.8, w: 0.6, y0: 2.7, y1: 3.3, rise: 0.3}, {frame: C.cream, glass: C.glass, depth: 0.12, lights: 1, bar: 0.05}, -0.3); f.glaze(w, {frame: C.cream, glass: C.glass, depth: 0.14, lights: 2, transoms: [5.8], bar: 0.08, rail: true});
    f.rim(L, -0.35, 0, C.house); for (const s of [0, 1]) { const g = s ? wall([24, -12.9], [24, SA]) : wall([19.4, SA], [19.4, -12.9]); g.patch(0, g.len, 0, 5.1, 0, C.house); solidBox(g, 0, g.len - 0.05, 4.95, 5.15, -0.1, 0.25, C.cream); }
    sheet([[19.1, SA, 5.05], [19.1, -12.6, 5.05], [21.7, -12.6, 8.85], [21.7, SA, 8.85]], C.slate, 0.12); sheet([[24.3, -12.6, 5.05], [24.3, SA, 5.05], [21.7, SA, 8.85], [21.7, -12.6, 8.85]], C.slate, 0.12);
    const g = wall([24, -13], [31.9, -12.95]), d2 = opening(0.75, 1.75, 0.15, 3.05), ws = [opening(3, 4.75, 0.75, 3), opening(5.75, 7.4, 0.75, 3)]; g.wall(rect(0, g.len, 0, 3.6), [d2, ...ws], C.house, 0, 0.16); g.blind(d2, C.door, 0.14); g.box(0.75, 1.75, 2.3, 2.42, -0.14, -0.05, C.cream); for (const q of [d2, ...ws]) g.surround(q, C.cream, 0.13, 0.06); ws.forEach(q => g.glaze(q, {frame: C.cream, glass: C.glass, depth: 0.14, lights: 4, transoms: [1.3, 1.85, 2.4], bar: 0.05, rail: true}));
    solidBox(g, 0, g.len + 0.2, 3.55, 3.8, -0.1, 0.35, C.cream); wall([31.9, -12.95], [31.9, SA]).patch(0, 5.75, 0, 3.6, 0, C.house); solidBox(wall([31.9, -12.95], [31.9, SA]), 0, 5.7, 3.55, 3.8, -0.1, 0.3, C.cream);
    sheet([[24, -13.45, 3.94], [32.32, -13.42, 3.94], [29.6, -10.1, 6.8], [24, -10.1, 6.8]], C.slate, 0.12); sheet([[32.32, SA, 3.94], [24, SA, 3.94], [24, -10.1, 6.8], [29.6, -10.1, 6.8]], C.slate, 0.12); sheet([[32.32, -13.42, 3.94], [32.32, SA, 3.94], [29.6, -10.1, 6.8]], C.slate, 0.12);
  }
}
