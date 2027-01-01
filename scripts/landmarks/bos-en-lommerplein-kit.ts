import type {BuildingTools} from './cultural-builders';
import {band, face, opening, planFrame, sub, wall, type Col, type Face, type FR, type P2} from './modern-front-kit';
import {facePanel, ledgeStrip, slab} from './nearbar-kit';
import {faceRetailBay} from './hand-block-kit';
import {box} from './old-row-kit';

/**
 * What the three blocks round the Bos en Lommerplein (2003) share: dark brick homes with a balcony along every floor, the red brick front on the
 * square with a glass wall of narrow panes over a line of shops under a timber board, and a roof edge of steel slats.
 *
 * Plan: native east/south metres. y = 0 is 0.70 m NAP, the pavement of the Leeuwendalersweg and the Gulden Winckelplantsoen. The square lies 4.05 m
 * higher, on the roof of its car park, and the Bos en Lommerweg climbs from 1.1 m in the east to 3.3 m in the west (AHN DTM).
 */
export type Span = [number, number];
export const PLAN = planFrame([0, 0], [1, 0], [0, 1]), SQUARE = 4.05, HOMES = [8.55, 11.25, 13.95, 16.65];
export const mid = ([p, q]: Span) => (p + q) / 2;
/** A point `t` metres along a wall from p to q. */
export const on = (p: P2, q: P2, t: number): P2 => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) * t / l, p[1] + (q[1] - p[1]) * t / l]; };
export const pane = {depth: 0.13, edge: 0.08, frame: 'frame' as Col, bar: 0.07};

export type Mass = {ring: P2[]; h: number; c: Col; /** Its own foot (a volume that hangs over a passage); absent: the ground. */ foot?: number; /** Floors with windows on walls nobody photographed. */ floors?: number[]; /** Draws the walls itself (the red office). */ skin?: (F: FR, y0: number, y1: number) => void};
const inside = (ring: P2[], u: number, v: number) => ring.reduce((c, [a, b], i) => { const [p, q] = ring[(i + ring.length - 1) % ring.length]; return b > v !== q > v && u < (p - a) * (v - b) / (q - b) + a ? !c : c; }, false);
/**
 * The masses of a block: rings that run left to right as seen from outside, each with a flat roof. A wall stands where its mass ends, from the ground
 * or from the lower roof beside it. `byHand` walls are left to the caller; the others get plain windows on the mass's `floors` (inferred walls).
 */
export function shell(b: BuildingTools, masses: Mass[], ground: number, byHand: (m: P2, y0: number, M: Mass) => boolean, blank: (m: P2) => boolean = () => false) {
  for (const M of masses) {
    PLAN.capUp(b, M.ring, M.h, 'concrete'); if (M.foot !== undefined) PLAN.capDown(b, M.ring, M.foot, 'slate');
    M.ring.forEach((p, i) => {
      const q = M.ring[(i + 1) % M.ring.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]), d: P2 = [(q[0] - p[0]) / len, (q[1] - p[1]) / len], cuts = [0, len];
      for (const N of masses) if (N !== M) for (const [u, v] of N.ring) { const s = (u - p[0]) * d[0] + (v - p[1]) * d[1], o = Math.abs((u - p[0]) * d[1] - (v - p[1]) * d[0]); if (o < 0.12 && s > 0.05 && s < len - 0.05) cuts.push(s); }
      cuts.sort((x, y) => x - y);
      for (let k = 0; k + 1 < cuts.length; k++) {
        const s0 = cuts[k], s1 = cuts[k + 1]; if (s1 - s0 < 0.04) continue;
        const m = (s0 + s1) / 2, c: P2 = [p[0] + d[0] * m, p[1] + d[1] * m], beside = masses.filter(N => N !== M && inside(N.ring, c[0] - d[1] * 0.2, c[1] + d[0] * 0.2));
        const low = Math.max(M.foot ?? ground, ...beside.filter(N => N.foot === undefined).map(N => N.h)), hung = beside.find(N => N.foot !== undefined);
        // a volume that hangs over a passage hides the wall behind it, not the wall under it
        for (const [y0, y1] of hung ? [[low, Math.min(M.h, hung.foot!)], [Math.max(low, hung.h), M.h]] : [[low, M.h]]) {
          if (y0 >= y1 - 0.01 || byHand(c, y0, M)) continue;
          const W = PLAN.fr([p[0] + d[0] * s0, p[1] + d[1] * s0], [p[0] + d[0] * s1, p[1] + d[1] * s1]); if (M.skin) { M.skin(W, y0, y1); continue; }
          const F = face(W, y0, y1, M.c), n = Math.floor((s1 - s0) / 3.6); if (blank(c)) continue;
          for (let j = 0; j < n; j++) for (const y of M.floors ?? []) if (y > y0 + 0.3 && y + 1.7 < y1 - 0.3) opening(b, F, (s1 - s0) * (j + 0.5) / n, y, 1.7, 1.6, {...pane, cols: 2});
        }
      }
    });
  }
}

/** A French window of a home: n one light, m two, w three with a broad white post; L a sunk balcony behind the same rail. */
export type Win = readonly [number, 'n' | 'm' | 'w' | 'L'];
export function homeWindows(b: BuildingTools, F: Face, off: number, y: number, ws: readonly Win[]) {
  for (const [t, k] of ws) {
    if (k === 'L') opening(b, F, t - off, y + 0.04, 4.1, 2.32, {depth: 1.15, edge: 0.1, frame: 'frame', cols: 3, bar: 0.08});
    else opening(b, F, t - off, y + 0.04, {n: 0.95, m: 2.0, w: 3.1}[k], 2.22, {...pane, ...(k === 'm' ? {colsAt: [0.98]} : k === 'w' ? {colsAt: [0.95, 1.12, 2.08]} : {})});
  }
}
/** The balcony along a floor: a concrete edge and a steel rail of thin bars. */
export function balcony(b: BuildingTools, F: FR, [t0, t1]: Span, y: number, d = 0.85) {
  box(b, F, t0, t1, 0, d, y - 0.24, y, 'sandstone'); const L = t1 - t0, n = Math.round(L / 0.17), o = d - 0.05;
  for (const r of [0.1, 0.98]) ledgeStrip(b, F.f, (t0 + t1) / 2, y + r, L, 0.05, 0.045, 'pink', o); for (let k = 0; k <= n; k++) facePanel(b, F.f, t0 + 0.02 + (L - 0.04) * k / n, y + 0.1, 0.03, 0.9, 'pink', o + 0.01);
  for (const t of [t0 + 0.02, t1 - 0.02]) for (const r of [0.1, 0.98]) slab(b, F.f, t, y + r, 0.045, 0.05, d - 0.06, 'pink');
}
/** A window in a white box frame that stands out of the brick (the towers). */
export function boxWindow(b: BuildingTools, F: Face, t: number, y: number, w: number, h: number, cols: number) {
  opening(b, F, t, y, w, h, {depth: 0.1, edge: 0.07, frame: 'stone', cols, bar: 0.1});
  for (const s of [-1, 1]) slab(b, F.f, t + s * (w / 2 + 0.07), y - 0.14, 0.14, h + 0.28, 0.2, 'stone'); for (const v of [y - 0.14, y + h]) slab(b, F.f, t, v, w, 0.14, 0.2, 'stone');
}
/** The glass wall over the shops: posts 0.88 m apart from foot to head, grey panels between the floors, here and there a panel for a pane. */
export function glassWall(b: BuildingTools, F: Face, off: number, [t0, t1]: Span, seed: number, post: Col, y0 = 9.5, y1 = 16.4) {
  const w = t1 - t0, n = Math.round(w / 0.88), p = w / n, D = 0.24, at = (k: number) => t0 - off + p * k, sills = [y0 + 2.75, y0 + 4.75];
  opening(b, F, (t0 + t1) / 2 - off, y0, w, y1 - y0, {depth: D, edge: 0.09, frame: 'slate'});
  for (const y of [sills[0], sills[0] + 0.2, sills[1], y1 - 0.62]) if (y < y1 - 0.2) ledgeStrip(b, F.f, (t0 + t1) / 2 - off, y, w - 0.18, 0.07, 0.13, 'slate', -D);
  for (let k = 1; k < n; k++) ledgeStrip(b, F.f, at(k), y0 + 0.02, 0.085, y1 - y0 - 0.04, D + 0.06, post, -D);
  for (let k = 0, r = seed; k < n; k++) {
    r = (r * 1103515245 + 12345) % 2147483648; const v = r / 2147483648, c = at(k) + p / 2;
    facePanel(b, F.f, c, sills[0] + 0.25, p - 0.1, sills[1] - sills[0] - 0.25, 'blue', -0.19);
    if (v < 0.16) facePanel(b, F.f, c, y0 + 0.1, p - 0.1, 2.55, 'blue', -0.19); else if (v < 0.55) ledgeStrip(b, F.f, c, y0 + (v < 0.34 ? 0.85 : 1.35), p - 0.08, 0.06, 0.1, 'slate', -D);
    if (v > 0.84 && y1 > 16) facePanel(b, F.f, c, sills[1] + 0.09, p - 0.1, 1.4, 'blue', -0.19);
  }
}
/** The steel slats that stand out of the roof edge on brackets. */
export function slatEdge(b: BuildingTools, F: FR, [t0, t1]: Span, y: number) {
  const L = t1 - t0, c = (t0 + t1) / 2; band(b, F, t0, t1, y - 0.12, y, 0.08, 'slate');
  for (const o of [0.25, 0.5, 0.75, 1]) box(b, F, t0, t1, o - 0.07, o + 0.05, y + 0.1 + o * 0.28, y + 0.14 + o * 0.28, 'slate');
  const n = Math.max(2, Math.round(L / 4)); for (let k = 0; k <= n; k++) slab(b, F.f, c - L / 2 + 0.05 + (L - 0.1) * k / n, y + 0.02, 0.07, 0.3, 1, 'slate');
}
export type Shop = {s: Span; front?: string; paint?: string; /** Lettering the model draws itself: no live sign. */ mute?: boolean; door?: false};
/**
 * The line of shops on the square: grey stone piers and beam, glass between them, a timber board with the names over it. A shop with `front` is an
 * open bay for the live tenant; without it (a tenant no photo names) a plain glass front.
 */
export function shopLine(b: BuildingTools, F: FR, t0: number, len: number, shops: Shop[], ground: number, foot = SQUARE - 0.45) {
  // under the square the wall runs on down to the streets round it: the garage
  wall(b, F, ground, foot, 'slate', t0, t0 + len);
  const G = face(sub(F, t0, len), foot, 7.3, 'slate');
  for (const {s, front, paint, mute, door} of shops) {
    if (front) faceRetailBay(b, G, s[0] - t0, s[1] - t0, [SQUARE + 0.06, 6.8], {front, paint: paint ?? '#3f4447', pavementM: SQUARE, signs: mute ? {} : {main: {y0: 7.34, y1: 7.86, outM: 0.1, mount: 'board'}}, ...(door === false ? {door} : {}), glass: {headM: 2.15, frame: '#3f4447'}});
    else opening(b, G, mid(s) - t0, SQUARE + 0.06, s[1] - s[0], 2.72, {depth: 0.2, edge: 0.08, frame: 'slate', cols: Math.max(2, Math.round((s[1] - s[0]) / 1.5)), bars: [2.1]});
  }
  band(b, F, t0 + 0.02, t0 + len - 0.02, 7.3, 7.9, 0.09, 'copper'); band(b, F, t0 + 0.02, t0 + len - 0.02, 7.9, 7.98, 0.12, 'slate');
  const cuts = [t0, ...shops.flatMap(x => x.s), t0 + len].sort((p, q) => p - q);
  for (let i = 0; i < cuts.length; i += 2) { const w = cuts[i + 1] - cuts[i]; if (w > 0.5 && w < 1.6) for (let k = 0; k < 6; k++) ledgeStrip(b, F.f, (cuts[i] + cuts[i + 1]) / 2, SQUARE + 0.3 + k * 0.42, w - 0.08, 0.07, 0.035, 'concrete'); }
}
