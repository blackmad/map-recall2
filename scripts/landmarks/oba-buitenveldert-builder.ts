import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Acc} from './tier-kit';
import {raisedLettering} from './ornament-kit';
import {bar, buildBlocks, rect, type Block, type Face, type Op} from './block-massing-kit';
import type {PlanPoint} from '../../src/canalRecall/landmarks/roofTiers';
import source from './oba-buitenveldert-footprints.json';

/**
 * OBA Buitenveldert (Willem van Weldammelaan 5, 1968; the building is shared with a church), BAG pand 0363100012135359.
 * Native east/south metres from the BAG ring vertex average (oba-buitenveldert-footprints.json), y above the 3DBAG ground.
 * From the rectified panoramas (scripts/landmarks/oba-buitenveldert-inventory.json):
 *  - w02-270 / w08-0 / w10-270 (2025, the street): a 9.6 m rendered block whose upper wall stands flush over a
 *    one-storey glazed library front (slim silver frames at 1.55 m, a red band with white "ob" logos below); narrow tall
 *    slit windows across the upper wall, a high three-light ribbon at its south end. (3DBAG puts a 2.86 m roof on the
 *    west 3 m; the oblique 2025 view w08-0 shows the upper wall flush over the glazing, so the block is drawn to the BAG line.)
 *  - w08-0 / w06-270: at the north-west corner an external steel stair climbs to a landing and a glazed door in the upper
 *    block; beige tiles in the recessed ground storey; the 2.8 m north annex.
 *  - w05-1 (2017): the north wall blank but for a long dark slit under the roof; glass-block panel and doors below.
 *  - w07-180 / w09-193: the south end, white render with an angled window, a cross in relief and high ribbon windows;
 *    a round tower in dark tiles (7.2 m) with a glazed slot; the entrance between the block and the one-storey
 *    pavilion (2.9 m, rounded south end) in grey stone bands with timber-framed glazing; w04-270 its banded west side
 *    with small square windows.
 *  - roof (3DBAG parts and w07-180): a corrugated plant penthouse to 13.5 m with a row of vents, plant boxes, a flue.
 * The east wall (w01-90) and the pavilion's east side (w03-90) have no panorama: inferred from the same systems.
 */
const TOP = 9.6;
const P = (pts: number[][]): PlanPoint[] => pts as PlanPoint[];
const FP = source.rings[0] as number[][];
/** BAG ring points from index i to j inclusive (the tower's and the pavilion's curves). */
const arc = (i: number, j: number) => FP.slice(i, j + 1);
const find = (x: number, z: number) => FP.findIndex(p => Math.hypot(p[0] - x, p[1] - z) < 0.01);

const MAIN = P([[1.54, 12.0], [15.02, 12.13], [17.96, 12.1], [18.179, -22.604], [17.338, -22.608], [17.338, -22.794], [15.48, -22.808], [15.48, -22.34],
  [11.8, -22.35], [11.8, -22.58], [2.18, -22.62], [2.18, -22.91], [-0.97, -22.93], [-0.95, -19.69], [-2.71, -19.7], [-2.7, -21.7], [-7.635, -21.714],
  [-7.719, -0.964], [-4.6, -0.951], [-4.615, 3.144], [-4.92, 3.143], [-5.04, 10.13], [-4.745, 10.13], [-4.752, 11.964]]);
const TOWER = P([[-4.92, 3.143], ...arc(find(-6.372, 3.142), find(-6.401, 10.142)), [-5.04, 10.13]]);
const PAVILION = P([...arc(find(1.538, 11.988), find(14.959, 26.73)), [14.961, 26.297], [15.002, 15.716], [15.016, 12.08]]);
const BLOCKS: Block[] = [
  {id: 'main', ring: MAIN, base: 0, top: TOP},
  {id: 'tower', ring: TOWER, base: 0, top: 7.2},
  {id: 'pavilion', ring: PAVILION, base: 0, top: 2.9},
  {id: 'annex', ring: P([[2.18, -22.91], [2.19, -25.85], [-0.99, -25.93], [-0.97, -22.93]]), base: 0, top: 2.8},
  {id: 'stair', ring: P([[15.37, -25.96], [17.53, -25.94], [17.52, -22.79], [15.48, -22.81]]), base: 0, top: 10.46},
  {id: 'pent', ring: P([[2.57, 4.55], [9.94, 5.02], [10.84, -3.0], [8.61, -2.96], [8.33, -5.88], [6.95, -6.12], [4.43, -5.51], [3.47, -2.86], [2.9, -2.85], [3.33, 2.89], [2.59, 2.94]]), base: TOP, top: 13.4},
  {id: 'plant1', ring: P([[1.71, 3.02], [1.4, -0.15], [-0.13, 0.01], [0.17, 3.14]]), base: TOP, top: 10.64},
  {id: 'plant2', ring: P([[6.95, -6.12], [8.33, -5.88], [7.89, -10.64], [8.29, -11.49], [6.24, -11.54]]), base: TOP, top: 10.74},
  {id: 'plant3', ring: P([[13.62, 6.46], [14.11, 5.52], [14.06, 4.16], [12.58, 4.54], [12.04, 5.66]]), base: TOP, top: 11.75},
];

const bearing = (f: Face) => (Math.atan2(f.n[0], -f.n[1]) * 180 / Math.PI + 360) % 360;
const facing = (f: Face, b: number, tol = 25) => Math.abs(((bearing(f) - b + 540) % 360) - 180) < tol;
const mid = (f: Face) => [(f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2];

const WIN = {back: 'glass' as const, rev: 'stone' as const};
/** Storefront (w02-270): bays at ~1.55 m between slim frames, 0.72-2.62 m over the red band. */
function storefront(t0: number, t1: number): Op[] {
  const n = Math.max(1, Math.round((t1 - t0) / 1.55)), w = (t1 - t0) / n, ops: Op[] = [];
  for (let i = 0; i < n; i++) ops.push({t0: t0 + i * w + 0.05, t1: t0 + (i + 1) * w - 0.05, y0: 0.72, y1: 2.62, depth: 0.12, ...WIN});
  return ops;
}
function storefrontDress(acc: Acc, b: BuildingTools, f: Face, t0: number, t1: number, logos = true) {
  bar(acc, 'red', f, t0, t1, 0, 0.72, 0, 0.1);
  bar(acc, 'stone', f, t0, t1, 2.62, 2.86, 0, 0.08);
  const n = Math.max(1, Math.round((t1 - t0) / 1.55)), w = (t1 - t0) / n;
  for (let i = 0; i <= n; i++) bar(acc, 'stone', f, t0 + i * w - 0.05, t0 + i * w + 0.05, 0.72, 2.62, 0, 0.07, {top: false, bottom: false});
  if (!logos) return;
  const ang = Math.atan2(f.n[0], f.n[1]);
  for (let i = 0; i < n; i += 2) {
    const L = raisedLettering({text: 'OB', heightM: 0.36, maxWidthM: 0.8, depthM: 0.03, sides: false});
    const p = f.P(t0 + (i + 0.5) * w, 0, 0.1);
    b.add(L.geometry, 'white', p[0], 0.36, p[2], ang);
  }
}
/** Narrow tall slit windows (w02-270) between t0 and t1, `n` of them. */
const slits = (t0: number, t1: number, n: number): Op[] => Array.from({length: n}, (_, i) => {
  const t = n === 1 ? (t0 + t1) / 2 : t0 + (t1 - t0) * i / (n - 1);
  return {t0: t - 0.17, t1: t + 0.17, y0: 3.6, y1: 5.5, depth: 0.18, ...WIN};
});
/** A high ribbon of lights (y 7.8-9.0) with frames every ~1.2 m. */
const ribbon = (t0: number, t1: number, y0 = 7.8, y1 = 9.0): Op[] => [{t0, t1, y0, y1, depth: 0.15, ...WIN}];
function frames(acc: Acc, f: Face, ops: Op[], c: 'stone' | 'ochre' = 'stone') {
  for (const o of ops) {
    if (o.back !== 'glass') continue;
    const w = o.t1 - o.t0, n = Math.max(1, Math.round(w / 1.3)), o0 = -o.depth + 0.03, o1 = -o.depth + 0.08;
    for (let k = 1; k < n; k++) bar(acc, c, f, o.t0 + w * k / n - 0.035, o.t0 + w * k / n + 0.035, o.y0, o.y1, o0, o1, {top: false, bottom: false});
    if (o.y1 - o.y0 > 1.5 && o.t1 - o.t0 < 0.5) bar(acc, c, f, o.t0, o.t1, o.y0 + 1.1, o.y0 + 1.16, o0, o1);
  }
}
const coping = (acc: Acc, f: Face, top: number, c: 'stone' | 'concrete' = 'stone') => bar(acc, c, f, -0.03, f.L + 0.03, top - 0.2, top, 0, 0.12);

/** The angled window of the south end (w07-180): a parallelogram opening turned about 12 degrees, deep reveal. */
function angledWindow(acc: Acc, f: Face, tc: number, yc: number) {
  const w = 1.9, h = 1.3, a = 0.21, d = 0.35, pts = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]
    .map(([x, y]) => [tc + x * Math.cos(a) - y * Math.sin(a), yc + x * Math.sin(a) + y * Math.cos(a)]);
  // a proud dark frame box around a glass pane (sides, front ring, pane), each face wound to face `want`
  const P3 = (t: number, y: number, o: number) => f.P(t, y, o);
  const face = (q: number[][], want: number[]) => {
    const u = q[1].map((v, i) => v - q[0][i]), v = q[2].map((x, i) => x - q[0][i]);
    const g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const ok = g[0] * want[0] + g[1] * want[1] + g[2] * want[2] > 0;
    const r = ok ? q : [q[0], q[3], q[2], q[1]];
    acc.tri(q === r ? 'dark' : 'dark', r[0], r[1], r[2]); acc.tri('dark', r[0], r[2], r[3]);
  };
  const out = [f.n[0], 0, f.n[1]], C = P3(tc, yc, 0);
  for (let i = 0; i < 4; i++) {
    const [t0, y0] = pts[i], [t1, y1] = pts[(i + 1) % 4], M = P3((t0 + t1) / 2, (y0 + y1) / 2, 0);
    face([P3(t0, y0, 0), P3(t1, y1, 0), P3(t1, y1, d), P3(t0, y0, d)], M.map((x, k) => x - C[k]));
  }
  const c = [tc, yc], inset = pts.map(([t, y]) => [c[0] + (t - c[0]) * 0.86, c[1] + (y - c[1]) * 0.86]);
  for (let i = 0; i < 4; i++) {
    const [t0, y0] = pts[i], [t1, y1] = pts[(i + 1) % 4], [u0, v0] = inset[i], [u1, v1] = inset[(i + 1) % 4];
    face([P3(t0, y0, d), P3(t1, y1, d), P3(u1, v1, d), P3(u0, v0, d)], out);
  }
  const gq = [0, 1, 2, 3].map(i => P3(inset[i][0], inset[i][1], d - 0.12));
  const u = gq[1].map((v, i) => v - gq[0][i]), v = gq[2].map((x, i) => x - gq[0][i]);
  const g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const r = g[0] * out[0] + g[2] * out[2] > 0 ? gq : [gq[0], gq[3], gq[2], gq[1]];
  acc.tri('glass', r[0], r[1], r[2]); acc.tri('glass', r[0], r[2], r[3]);
}

export function buildObaBuitenveldert(_w: number, _d: number, b: BuildingTools) {
  const acc = new Acc(b);
  let stairFace: Face | null = null;
  buildBlocks(b, acc, BLOCKS, (bl, f) => {
    const [mx, mz] = mid(f);
    if (bl.id.startsWith('plant')) return {wall: 'concrete', ops: f.L > 1.2 ? [{t0: 0.25, t1: f.L - 0.25, y0: TOP + 0.25, y1: bl.top - 0.25, depth: 0.06, back: 'slate', rev: 'concrete'}] : []};
    if (bl.id === 'pent') {
      // corrugated plant penthouse: vertical ribs, a louvre band
      const ops: Op[] = f.L > 3 ? [{t0: 0.6, t1: f.L - 0.6, y0: 12.3, y1: 12.9, depth: 0.08, back: 'slate', rev: 'concrete'}] : [];
      return {wall: 'concrete', ops, extra: (a, ff) => {
        const n = Math.floor(ff.L / 0.5);
        for (let k = 1; k < n; k++) { const t = ff.L * k / n; if (ops.some(o => t > o.t0 - 0.05 && t < o.t1 + 0.05)) bar(a, 'concrete', ff, t - 0.03, t + 0.03, TOP, 12.3, 0, 0.04, {top: false, bottom: false}); else bar(a, 'concrete', ff, t - 0.03, t + 0.03, TOP, 13.4, 0, 0.04, {top: false, bottom: false}); }
        coping(a, ff, 13.4, 'concrete');
      }};
    }
    if (bl.id === 'stair') {
      const ops = f.L > 2 ? [{t0: f.L / 2 - 0.35, t1: f.L / 2 + 0.35, y0: 0.4, y1: 10.0, depth: 0.2, ...WIN}] : [];
      return {wall: 'stone', ops, extra: (a, ff, k) => { frames(a, ff, k); coping(a, ff, 10.46); }};
    }
    if (bl.id === 'tower') {
      // dark tiles; the glazed slot on the south segment beside the white block
      const slot = mz > 9.9 && f.L > 1;
      const ops: Op[] = slot ? [{t0: 0.15, t1: f.L - 0.15, y0: 0.2, y1: 6.9, depth: 0.2, ...WIN}] : [];
      return {wall: 'dark', ops, extra: (a, ff, k) => {
        frames(a, ff, k);
        for (let y = 0.6; y < 7.2; y += 0.6) bar(a, 'slate', ff, 0, ff.L, y, y + 0.03, 0, 0.02, {top: false, bottom: false});   // tile courses
        bar(a, 'slate', ff, -0.02, ff.L + 0.02, 7.0, 7.2, 0, 0.06);
      }};
    }
    if (bl.id === 'pavilion') {
      const curve = mz > 26;
      if (curve || f.L < 6) {
        // rounded south end (w09-193): timber-framed glazing under a stone fascia
        const ops: Op[] = f.L > 0.8 ? [{t0: 0.06, t1: f.L - 0.06, y0: 0.3, y1: 2.25, depth: 0.12, back: 'glass', rev: 'ochre'}] : [];
        return {wall: 'concrete', ops, extra: (a, ff, k) => { frames(a, ff, k, 'ochre'); bar(a, 'greyBrick', ff, -0.02, ff.L + 0.02, 2.3, 2.9, 0, 0.06); }};
      }
      // the banded long sides (w04-270): small square windows every ~2.1 m, alternating tile bands
      const n = Math.max(1, Math.round((f.L - 1) / 2.1)), ops: Op[] = [];
      for (let i = 0; i < n; i++) { const t = 0.5 + (f.L - 1) * (i + 0.5) / n; ops.push({t0: t - 0.25, t1: t + 0.25, y0: 1.15, y1: 1.65, depth: 0.12, ...WIN}); }
      return {wall: 'concrete', ops, extra: (a, ff) => {
        for (const [y0, y1] of [[0.0, 0.45], [0.9, 1.1], [1.7, 1.95], [2.4, 2.9]]) bar(a, 'greyBrick', ff, 0, ff.L, y0, y1, 0, 0.1);
      }};
    }
    if (bl.id === 'annex') {
      // beige-tiled 2.8 m annex under the stair landing (w06-270): a door and a small window
      const ops: Op[] = f.L > 2.5 ? [{t0: 0.4, t1: 1.4, y0: 0.02, y1: 2.2, depth: 0.15, back: 'dark', rev: 'stone'}, {t0: 1.9, t1: f.L - 0.4, y0: 1.2, y1: 2.2, depth: 0.12, ...WIN}] : [];
      return {wall: 'stone', ops, extra: (a, ff, k) => { frames(a, ff, k); coping(a, ff, 2.8, 'concrete'); }};
    }
    // main block
    const top = (a: Acc, ff: Face) => coping(a, ff, TOP);
    if (facing(f, 270) && f.L > 15) {
      // west street front (w02-270), t from the north end: storefront, slits, the high ribbon at the south end
      const ops = [...storefront(0.1, f.L - 0.1), ...slits(2.4, f.L - 1.9, 8), ...ribbon(f.L - 4.7, f.L - 0.2)];
      return {wall: 'concrete', ops, extra: (a, ff, k) => { storefrontDress(a, b, ff, 0.1, ff.L - 0.1); frames(a, ff, k.filter(o => o.y0 > 3)); top(a, ff); }};
    }
    if (facing(f, 270) && mz > -2 && mz < 4) {
      // w10-270: the storefront continues under two slits
      const ops = [...storefront(0.1, f.L - 0.1), ...slits(1.0, f.L - 1.0, 2)];
      return {wall: 'concrete', ops, extra: (a, ff, k) => { storefrontDress(a, b, ff, 0.1, ff.L - 0.1, false); frames(a, ff, k.filter(o => o.y0 > 3)); top(a, ff); }};
    }
    if (facing(f, 0) && f.L > 4.5 && mx < -2) {
      // w08-0: the storefront wraps the corner at the west, beige tiles under the overhang, the stair door above
      stairFace = f;
      const ops: Op[] = [...storefront(f.L - 1.7, f.L - 0.1), {t0: 0.4, t1: 1.6, y0: 3.2, y1: 5.9, depth: 0.2, ...WIN}, {t0: 0.5, t1: 1.5, y0: 0.02, y1: 2.2, depth: 0.15, back: 'dark', rev: 'stone'}];
      return {wall: 'concrete', ops, extra: (a, ff, k) => {
        storefrontDress(a, b, ff, ff.L - 1.7, ff.L - 0.1, false);
        bar(a, 'stone', ff, 0.1, ff.L - 1.8, 0, 2.86, 0, 0.1);   // beige tiled ground storey
        frames(a, ff, k.filter(o => o.y0 > 3)); top(a, ff);
      }};
    }
    if (facing(f, 0) && f.L > 3) {
      // w05-1: blank render, the long dark slit under the roof; a glass-block panel and doors in the ground storey
      const ops: Op[] = [{t0: Math.min(1.9, f.L * 0.15), t1: f.L - 0.2, y0: 8.15, y1: 8.45, depth: 0.15, back: 'dark', rev: 'dark'}];
      if (f.L > 8) ops.push({t0: 0.3, t1: 3.6, y0: 0.15, y1: 2.7, depth: 0.25, back: 'glass', rev: 'stone'}, {t0: 5.5, t1: 7.3, y0: 0.02, y1: 2.4, depth: 0.2, back: 'dark', rev: 'dark'}, {t0: 8.0, t1: Math.min(f.L - 0.4, 9.8), y0: 0.02, y1: 2.4, depth: 0.2, back: 'dark', rev: 'dark'});
      else ops.push({t0: 0.4, t1: f.L - 0.4, y0: 0.02, y1: 2.4, depth: 0.2, back: 'dark', rev: 'dark'});
      return {wall: 'concrete', ops, extra: (a, ff, k) => {
        for (const o of k) if (o.back === 'glass' && o.y1 < 3) {   // glass-block grid
          for (let t = o.t0 + 0.3; t < o.t1 - 0.1; t += 0.3) bar(a, 'stone', ff, t - 0.02, t + 0.02, o.y0, o.y1, -o.depth + 0.02, -o.depth + 0.06, {top: false, bottom: false});
          for (let y = o.y0 + 0.3; y < o.y1 - 0.1; y += 0.3) bar(a, 'stone', ff, o.t0, o.t1, y - 0.02, y + 0.02, -o.depth + 0.06, -o.depth + 0.1);
        }
        top(a, ff);
      }};
    }
    if (facing(f, 180) && mx < 1.6 && f.L > 5) {
      // w07-180: the south end, entrance glazing below, the angled window, the cross, the high ribbon
      const ops: Op[] = [...storefront(0.2, f.L - 0.2).map(o => ({...o, y0: 0.05})), ...ribbon(0.4, f.L - 0.4, 7.7, 8.6)];
      return {wall: 'stone', ops, extra: (a, ff, k) => {
        frames(a, ff, k);
        bar(a, 'stone', ff, 0.2, ff.L - 0.2, 2.62, 2.9, 0, 0.1);
        bar(a, 'stone', ff, ff.L - 2.4, ff.L - 0.2, 2.9, 3.05, 0, 1.6);   // entrance canopy towards the pavilion
        angledWindow(a, ff, ff.L * 0.55, 5.0);
        bar(a, 'bronze', ff, 1.05, 1.25, 4.0, 6.6, 0, 0.12); bar(a, 'bronze', ff, 0.55, 1.75, 5.85, 6.05, 0, 0.12);   // the cross
        top(a, ff);
      }};
    }
    if (facing(f, 180) && f.L > 10) {
      // over the pavilion: high ribbon and a row of small square windows (w07-180 right)
      const sq: Op[] = [];
      for (let i = 0; i < 5; i++) { const t = 1.5 + i * 1.6; sq.push({t0: t, t1: t + 0.7, y0: 4.6, y1: 5.3, depth: 0.15, ...WIN}); }
      return {wall: 'stone', ops: [...ribbon(0.4, f.L - 0.4, 7.7, 8.6), ...sq], extra: (a, ff, k) => { frames(a, ff, k); top(a, ff); }};
    }
    if (facing(f, 90) && f.L > 20) {
      // east wall (inferred): ground-floor windows, slits above, the high ribbon at both ends
      const ops = [...storefront(1.0, f.L - 1.0), ...slits(1.5, f.L - 1.5, 13), ...ribbon(0.6, 5.0), ...ribbon(f.L - 5.0, f.L - 0.6)];
      return {wall: 'concrete', ops, extra: (a, ff, k) => { storefrontDress(a, b, ff, 1.0, ff.L - 1.0, false); frames(a, ff, k.filter(o => o.y0 > 3)); top(a, ff); }};
    }
    // short returns: one slit if there is room
    return {wall: 'concrete', ops: f.L > 1.4 ? slits(f.L / 2, f.L / 2, 1) : [], extra: (a, ff, k) => { frames(a, ff, k); top(a, ff); }};
  }, 'slate', 'concrete');

  // the external steel stair at the north-west corner (w08-0, w06-270): a landing in front of the upper door, one flight
  // running down westwards along the face, a raking strut
  if (stairFace) {
    const f: Face = stairFace, ang = Math.atan2(f.n[0], f.n[1]);
    const land = f.P(1.0, 0, 0.8);
    b.box(land[0], 3.05, land[2], 1.8, 0.12, 1.5, 'slate', ang);
    const steps = 16, rise = 3.05 / steps, run = 0.26;
    for (let s = 0; s < steps; s++) {
      const t = 1.9 + (steps - s) * run, p = f.P(t, 0, 1.2);
      b.box(p[0], s * rise + rise - 0.04, p[2], run + 0.02, 0.05, 0.9, 'slate', ang);
    }
    for (const o of [0.72, 1.68]) {
      // stringers: thin raking plates from the foot to the landing, both faces
      const tf = 1.9 + steps * run, q = [f.P(1.9, 3.05, o), f.P(tf, 0, o), f.P(tf, 0.3, o), f.P(1.9, 3.35, o)];
      acc.tri('slate', q[0], q[1], q[2]); acc.tri('slate', q[0], q[2], q[3]);
      acc.tri('slate', q[0], q[2], q[1]); acc.tri('slate', q[0], q[3], q[2]);
    }
    // raking strut from the landing's outer corner to the ground (w06-270)
    { const p = f.P(0.2, 0, 1.6); b.box(p[0], 0, p[2], 0.12, 3.05, 0.12, 'slate', ang); }
    // railings on the landing and the flight
    rect(acc, 'slate', f, 0.1, 1.9, 3.2, 4.15, 1.55);
    bar(acc, 'slate', f, 0.1, 1.9 + steps * run, 4.1, 4.16, 1.6, 1.66);
  }
  // roof vents on the penthouse (w07-180) and the flue
  for (let i = 0; i < 6; i++) b.box(4.5 + i * 0.9, 13.4, 0.5, 0.25, 0.45, 0.25, 'dark', 0);
  b.add(new T.CylinderGeometry(0.22, 0.22, 2.4, 10), 'stone', 13.1, 11.75 + 1.2, 5.3);
  acc.flush();
}
