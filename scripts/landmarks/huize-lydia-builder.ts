/**
 * Huize Lydia, Roelof Hartplein 2 (J. Boterenbrood, 1922-1927; BAG 0363100012119530).
 *
 * An Amsterdam School girls' residence in grey-brown brick round an open court: a five-storey front on the square with a round glazed drum
 * high on its corner, a seven-storey tower with hanging piers, a black-tiled wing along the Johannes M. Coenenstraat with a pale spire, and
 * a long side on the Bronckhorststraat. Outline and roof heights: BAG and 3DBAG LoD2.2. Every opening was placed by casting the photo's
 * pixel onto the BAG wall line (Gemeente Amsterdam panoramas, CC BY 4.0): square recording_2025-07-30_09-09-11_00068 and _00063,
 * TMX7316010203-002456_pano_0002_000059/_000066; Coenenstraat recording_2025-07-30_09-59-09_00839/_00842, recording_2025-07-30_09-09-11_00331;
 * Bronckhorststraat TMX7316010203-002411_pano_0021_000002/_000005/_000007/_000009, recording_2025-09-29_08-09-56_00199/_00206/_00207.
 * The front is straight in plan: the bow it shows in a panorama is the picture's projection.
 *
 * Native metres from the anchor: x along the front to the viewer's right, z out to the square. Walls run front, right, back, left.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, roof, strokeLetters, type Col, type Hole, type P2} from './masonry-front-kit';

const DECK = 19.55, TOP = 20.1, TOWER = 23.2, LOW = 15.8;
/** The storeys' window sills and heads. */
const R0: P2 = [17.05, 18.6], R1: P2 = [13.95, 15.5], R2: P2 = [10.75, 12.3], R3: P2 = [7.65, 9.2];
/** One light of a casement: its share of the width, sash bars down and across; `p` a white panel. */
type Light = [share: number, down: number, across: number] | [share: number, 'p'];
const SINGLE: Light[] = [[1, 1, 2], [1, 1, 2]], SMALL: Light[] = [[1, 0, 1]], DOUBLE: Light[] = [[0.42, 0, 2], [1, 2, 2], [0.72, 'p'], [1, 2, 2], [0.42, 0, 2]];

export function buildHuizeLydia(b: BuildingTools) {
  const deck = (ring: P2[], y: number, c: Col = 'slate') => { for (const t of T.ShapeUtils.triangulateShape(ring.map(p => new T.Vector2(...p)), [])) roof(b, t.map(i => [ring[i][0], y, ring[i][1]] as [number, number, number]), c); };
  /** Underside of a projecting slab. */
  const under = (ring: P2[], y: number, c: Col) => { for (const t of T.ShapeUtils.triangulateShape(ring.map(p => new T.Vector2(...p)), [])) { const [p, q, r] = t.map(i => ring[i]), up = (q[1] - p[1]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[1] - p[1]) > 0, g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute((up ? [p, r, q] : [p, q, r]).flatMap(v => [v[0], y, v[1]]), 3)); g.computeVertexNormals(); b.add(g, c); } };
  const walls = (pts: P2[], y0: number, y1: number, c: Col = 'brick', closed = false) => { for (let i = 0; i + (closed ? 0 : 1) < pts.length; i++) { const f = new Front(b, pts[i], pts[(i + 1) % pts.length]); f.patch(0, f.len, y0, y1, 0, c); } };
  /** A white-framed window standing just proud of the brick, its lights set back. */
  const sash = (f: Front, h: Hole, lights: Light[] = SINGLE, trim = 0.11, o = 0) => {
    const t0 = h.t - h.w / 2, t1 = h.t + h.w / 2, z = o - 0.16, sum = lights.reduce((s, l) => s + l[0], 0), post = 0.09, inner = h.w - post;
    f.patch(t0, t1, h.y0, h.y1, z, 'glass');
    let at = t0 + post / 2;
    lights.forEach((l, i) => {
      const w = inner * l[0] / sum, a = i ? at + post / 2 : t0, e = i < lights.length - 1 ? at + w - post / 2 : t1; at += w;
      if (i) f.box(a - post, a, h.y0, h.y1, z, z + 0.1, 'white');
      if (l[1] === 'p') { f.patch(a, e, h.y0, h.y1, z + 0.1, 'white'); return; }
      for (let k = 1; k <= l[1]; k++) { const t = a + (e - a) * k / (l[1] + 1); f.patch(t - 0.022, t + 0.022, h.y0, h.y1, z + 0.055, 'white'); }
      for (let k = 1; k <= l[2]; k++) { const y = h.y0 + (h.y1 - h.y0) * k / (l[2] + 1); f.patch(a, e, y - 0.022, y + 0.022, z + 0.06, 'white'); }
    });
    if (trim > 0) { f.slab(rect(t0 - trim, t1 + trim, h.y0 - trim, h.y1 + trim), o, o + 0.06, 'white', [rect(t0, t1, h.y0, h.y1)]); f.box(t0 - trim - 0.04, t1 + trim + 0.04, h.y0 - trim - 0.08, h.y0 - trim, o, o + 0.12, 'white'); }
  };
  /** A coping stone along a wall's top, closed all round. */
  const cope = (f: Front, t0 = 0, t1 = f.len, y = TOP) => f.prism(rect(t0, t1, y, y + 0.1), -0.05, 0.06, 'concrete');
  const hole = (t0: number, t1: number, [y0, y1]: P2): Hole => ({t: (t0 + t1) / 2, w: t1 - t0, y0, y1});
  type Win = [t0: number, t1: number, y: P2, lights?: Light[]];
  /** A wall sheet with its windows and any other holes cut in. */
  const wall = (f: Front, ring: P2[], wins: Win[], extra: P2[][] = [], c: Col = 'brick') => {
    const hs = wins.map(w => hole(w[0], w[1], w[2])), rings = [...hs.map(h => outline(h)), ...extra];
    f.face(ring, rings, 0, c); for (const r of rings) f.rim(r, -0.16, 0, c, true); hs.forEach((h, i) => sash(f, h, wins[i][3]));
  };
  /** The parabolic lights with a sunburst over one wide pane. */
  const parabola = (t: number, w: number, y0: number, y1: number, spring: number): P2[] => [[t - w / 2, y0], [t + w / 2, y0], ...Array.from({length: 11}, (_, k) => { const u = 1 - k / 5; return [t + u * w / 2, spring + (y1 - spring) * (1 - Math.abs(u) ** 2.3)] as P2; })];
  const sunburst = (f: Front, t: number, w: number, y0: number, y1: number, mid: number) => {
    const ring = parabola(t, w, y0, y1, mid + 0.1), slim = parabola(t, w - 0.3, y0 + 0.16, y1 - 0.16, mid + 0.1), H = y1 - mid;
    f.face(ring, [], -0.16, 'glass'); f.slab(ring, -0.08, 0.05, 'white', [slim]);
    f.patch(t - w / 2 + 0.1, t + w / 2 - 0.1, mid - 0.13, mid + 0.06, -0.02, 'white');
    for (const s of [-1, 1]) { f.patch(t + s * w * 0.36 - 0.04, t + s * w * 0.36 + 0.04, y0 + 0.1, mid - 0.1, -0.09, 'white'); f.patch(t + s * 0.17 - 0.035, t + s * 0.17 + 0.035, mid, y1 - 0.1, -0.085, 'white'); }
    for (let k = 1; k < 5; k++) f.patch(t - 0.17, t + 0.17, mid + H * k * 0.18, mid + H * k * 0.18 + 0.05, -0.08, 'white');
    for (const s of [-1, 1]) for (const [dt, dy] of [[0.42, 0.18], [0.39, 0.48], [0.27, 0.76]]) {
      const p: P2 = [t + s * 0.17, mid + 0.08 + dy * H * 0.25], q: P2 = [t + s * w * dt, mid + 0.06 + dy * H], L = Math.hypot(q[0] - p[0], q[1] - p[1]), x = -(q[1] - p[1]) / L * 0.028, y = (q[0] - p[0]) / L * 0.028;
      f.face([[p[0] - x, p[1] - y], [q[0] - x, q[1] - y], [q[0] + x, q[1] + y], [p[0] + x, p[1] + y]], [], -0.09, 'white');
    }
    f.box(t - w / 2 - 0.12, t + w / 2 + 0.12, y0 - 0.12, y0, 0, 0.16, 'white');
    return ring;
  };
  const lintel = (f: Front, t0: number, t1: number, y: number) => f.box(t0, t1, y, y + 0.13, 0, 0.05, 'greyBrick');
  /** White attic: narrow lights in groups between panels, a thin projecting eave, a brick parapet. */
  const attic = (f: Front, t0: number, t1: number, y0: number, groups: Win[], out = 0.45) => {
    const hs = groups.map(g => hole(g[0], g[1], g[2]));
    f.wall(rect(t0, t1, y0, 18.45), hs, 'white', 0.03, 0.19); hs.forEach((h, i) => sash(f, h, groups[i][3] ?? [[1, 1, 1], [1, 1, 1], [1, 1, 1]], 0)); f.rim(rect(t0, t1, y0, 18.45), 0, 0.03, 'white');
    f.box(t0 - 0.02, t1, 18.45, 18.68, 0, out, 'ochre'); f.patch(t0, t1, 18.68, TOP, 0, 'brick'); cope(f, t0, t1);
  };

  // --- the front on the square ------------------------------------------------------------------------------------------------------------
  const F = new Front(b, [-23.37, 17.3], [7.75, 17.3]), D0 = 4.0, D1 = 8.02;
  const upper: Win[] = [
    [8.75, 10.15, R1], [11.55, 14.65, R1, DOUBLE], [16.45, 19.55, R1, DOUBLE], [21.35, 24.5, R1, DOUBLE], [25.85, 27.25, R1], [28.55, 29.95, R1],
    [1.85, 3.15, R2], [8.65, 10.05, R2], [11.55, 14.65, R2, DOUBLE], [16.45, 19.55, R2, DOUBLE], [21.35, 24.5, R2, DOUBLE], [26.15, 29.35, R2, DOUBLE],
    [4.45, 7.75, [11.0, 12.0], [[1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1]]],
    [1.85, 3.25, R3], [3.9, 5.3, R3], [6.8, 8.15, R3], [8.7, 10.1, R3], [11.55, 14.65, R3, DOUBLE], [16.45, 19.55, R3, DOUBLE], [21.35, 24.5, R3, DOUBLE], [26.15, 29.35, R3, DOUBLE],
  ];
  const bays = Array.from({length: 7}, (_, i) => 9.5 + i * 2.42), wide = bays.map(t => hole(t - 0.8, t + 0.8, [2.65, 4.3])), door = rect(25.75, 29.75, 1.4, 4.35), arch = parabola(6.0, 2.2, 3.05, 6.2, 4.75);
  wall(F, [[0, 0], [31.12, 0], [31.12, 16.8], [8.02, 16.8], [8.02, TOP], [D0, TOP], [D0, LOW], [0, LOW]], upper, [arch, door, ...wide.map(h => outline(h))]);
  sunburst(F, 6.0, 2.2, 3.05, 6.2, 4.65);
  wide.forEach(h => { sash(F, h, [[1, 0, 0]], 0.12); });
  // the leaded clerestory hung over the big panes, on brick corbels
  F.box(8.2, 25.35, 4.45, 5.5, 0, 0.4, 'ochre'); F.box(8.1, 25.45, 5.5, 5.62, 0, 0.55, 'ochre');
  for (const t of bays) { F.patch(t - 0.88, t + 0.88, 4.62, 5.28, 0.45, 'glass'); for (const y of [4.84, 5.06]) F.patch(t - 0.88, t + 0.88, y - 0.025, y + 0.025, 0.505, 'white'); for (const [d, lo, hi] of [[-0.5, 4.62, 5.06], [0.5, 4.62, 5.06], [-0.3, 5.06, 5.28], [0.3, 5.06, 5.28], [0, 4.84, 5.06]]) F.patch(t + d - 0.025, t + d + 0.025, lo, hi, 0.51, 'white'); F.slab(rect(t - 0.96, t + 0.96, 4.54, 5.36), 0.4, 0.5, 'white', [rect(t - 0.88, t + 0.88, 4.62, 5.28)]); F.box(t - 0.55, t + 0.55, 0.75, 1.02, 0, 0.05, 'dark'); }
  for (let i = 0; i <= 7; i++) { const t = 8.29 + i * 2.42; F.box(t - 0.13, t + 0.13, 3.95, 4.45, 0, 0.34, 'greyBrick'); }
  // corner cellar lights under a concrete beam
  F.box(0, 1.75, 1.35, 2.25, 0, 0.05, 'concrete'); for (let i = 0; i < 3; i++) F.box(0.15 + i * 0.54, 0.57 + i * 0.54, 1.42, 2.18, 0.05, 0.1, 'dark');
  // entrance up eight steps: blue doors between white posts, brick consoles, the name over it
  F.patch(25.75, 29.75, 1.4, 4.35, -0.5, 'ochre'); F.rim(door, -0.5, -0.16, 'brick', true);
  for (const [a, c] of [[26.95, 28.1], [28.45, 29.6]]) { F.box(a, c, 1.55, 3.75, -0.5, -0.42, 'blue'); F.box((a + c) / 2 - 0.02, (a + c) / 2 + 0.02, 1.55, 3.75, -0.42, -0.39, 'dark'); for (const s of [-0.29, 0.29]) F.box((a + c) / 2 + s - 0.15, (a + c) / 2 + s + 0.15, 2.75, 3.5, -0.42, -0.38, 'glass'); F.box(a, c, 3.87, 4.2, -0.5, -0.44, 'glass'); }
  F.box(25.95, 26.6, 2.45, 4.1, -0.5, -0.44, 'glass'); for (let k = 1; k < 5; k++) F.box(25.95, 26.6, 2.42 + k * 0.33, 2.47 + k * 0.33, -0.44, -0.39, 'white');
  F.box(25.4, 30.1, 4.35, 4.75, 0, 0.75, 'greyBrick'); F.box(25.3, 30.2, 4.75, 4.87, 0, 0.85, 'concrete');
  for (const t of [25.62, 29.88]) { F.box(t - 0.2, t + 0.2, 3.35, 4.35, 0, 0.6, 'greyBrick'); F.box(t - 0.26, t + 0.26, 4.87, 5.3, 0, 0.55, 'concrete'); }
  F.box(26.75, 28.75, 4.98, 5.6, 0, 0.1, 'white'); strokeLetters(F, 'LYDIA', 27.75, 5.29, 0.15, 0.38, 'blue', 1.7);
  F.box(27.1, 28.35, 5.95, 6.35, 0, 0.06, 'dark');
  for (let i = 0; i < 8; i++) F.box(26.6, 29.7, i * 0.19, (i + 1) * 0.19, i === 7 ? -0.5 : 0, 2.9 - i * 0.29, 'concrete');
  for (const t of [26.45, 29.85]) { F.box(t - 0.15, t + 0.15, 0, 1.65, 0, 1.6, 'brick'); F.box(t - 0.04, t + 0.04, 2.4, 2.48, 0, 1.55, 'copper'); for (const o of [0.1, 0.8, 1.45]) F.box(t - 0.03, t + 0.03, 1.65, 2.4, o, o + 0.06, 'copper'); }
  attic(F, D1, 31.12, 16.8, [[8.55, 10.35], [10.98, 12.8], [13.4, 15.17], [15.81, 17.64], [18.29, 20.04], [20.66, 22.5], [23.11, 23.73], [24.35, 24.95], [25.63, 27.47], [28.16, 30.02]].map(([a, c], i): Win => [a, c, [17.15, 18.12], i === 6 || i === 7 ? [[1, 1, 1]] : undefined]));
  cope(F, 0, D0, LOW);

  // the glazed drum on the corner: brick skirt, a ring of tall lights, a deep brick cap
  const C: P2 = [-17.37, 17.75], RR = 2.03, N = 18, ang = (k: number) => -Math.PI / 2 - 0.222 + (Math.PI + 0.444) * k / N;
  const rim = (k: number, r: number): P2 => [C[0] + r * Math.sin(ang(k)), C[1] + r * Math.cos(ang(k))];
  for (let k = 0; k < N; k++) {
    const f = new Front(b, rim(k, RR), rim(k + 1, RR)), L = f.len;
    f.patch(0, L, 12.5, 14.35, 0, 'brick'); f.patch(0, L, 18.2, 20.45, 0, 'brick'); f.box(0, L, 14.25, 14.5, 0, 0.07, 'white'); f.box(0, L, 17.98, 18.2, 0, 0.07, 'white');
    f.patch(0, L, 14.35, 18.2, -0.1, 'glass');
    if (k % 2 === 0) f.box(0, 0.12, 14.5, 17.98, -0.1, 0.03, 'white'); else f.box(L - 0.12, L, 14.5, 17.98, -0.1, 0.03, 'white');
    f.patch(0, L, 15.72, 15.86, -0.04, 'white');
    f.box(0, L, 20.45, 20.55, 0, 0.05, 'concrete');
  }
  const disc: P2[] = Array.from({length: N + 1}, (_, k) => rim(k, RR));
  under(disc, 12.5, 'ochre'); deck(disc, 20.5); F.patch(D0, D1, TOP, 20.5, 0, 'brick');
  new Front(b, [D1 - 23.37, 17.25], [D0 - 23.37, 17.25]).patch(0, D1 - D0, DECK, 20.5, 0, 'brick');

  // --- the wing on the Johannes M. Coenenstraat --------------------------------------------------------------------------------------------
  const W0: P2 = [-25.4, -8.14], W1: P2 = [-24.06, 16.66], W = new Front(b, W0, W1), WL = W.len, GE = 18.75, EA = 20.3, RI = 24.6, rx = 2.35, cx = 5.7, at = (t: number, y: number, o = 0) => { const p = W.at(t, o); return [p[0], y, p[1]] as [number, number, number]; };
  const cols: P2[] = [[6.05, 7.45], [8.73, 10.14], [11.4, 12.8]], pair: Light[] = [[1, 1, 2], [0.62, 1, 2]], shop: Light[] = [[0.8, 0, 0], [1, 0, 0], [1, 0, 0], [1, 0, 0], [0.8, 0, 0]];
  const wing: Win[] = [
    ...cols.flatMap(c => [R0, R1, R2, R3].map((r): Win => [c[0], c[1], r, c[0] < 7 ? pair : SINGLE])), [3.7, 4.95, R0], ...[R1, R2, R3].map((r): Win => [1.4, 4.7, r, DOUBLE]),
    [14.45, 17.7, R0, DOUBLE], [14.45, 17.7, R1, DOUBLE], [14.05, 15.4, R2], [14.05, 15.4, R3], [16.75, 18.1, R2], [16.75, 18.1, R3],
    [19.8, 20.85, [10.9, 13.5], [[1, 0, 3], [1, 0, 3]]], [21.6, 22.6, [10.9, 13.5], [[1, 0, 3], [1, 0, 3]]], [19.4, 19.9, [8.6, 9.25], SMALL], [22.55, 23.05, [8.6, 9.25], SMALL], [15.4, 16.45, [5.0, 5.6], [[1, 1, 0], [1, 1, 0]]], [6.25, 7.25, [3.85, 4.85]],
  ];
  const big: P2[] = [[1.2, 4.75], [8.8, 13.05], [19.05, 23.3]], bigH = big.map(([a, c]) => rect(a, c, 3.95, 6.05));
  const oculus = Array.from({length: 12}, (_, k) => [6.75 + 0.42 * Math.cos(k * Math.PI / 6), 5.62 + 0.42 * Math.sin(k * Math.PI / 6)] as P2);
  wall(W, [[0, 3.7], [WL, 3.7], [WL, LOW], [GE, LOW], [GE, EA], [0, EA]], wing, [...bigH, oculus]);
  big.forEach(([a, c]) => {
    const n = c - a > 4 ? 6 : 5; sash(W, hole(a, c, [5.12, 6.05]), Array.from({length: n}, (): Light => [1, 0, 0]), 0); sash(W, hole(a, c, [3.95, 5.12]), [shop[0], [3.2, 0, 0], shop[4]], 0);
    W.slab(rect(a - 0.13, c + 0.13, 3.82, 6.18), 0, 0.08, 'white', [rect(a, c, 3.95, 6.05)]); W.box(a, c, 5.03, 5.2, -0.16, 0.02, 'white'); W.box(a - 0.2, c + 0.2, 6.18, 6.28, 0, 0.16, 'white');
  });
  W.face(oculus, [], -0.16, 'glass'); W.slab(oculus.map(([t, y]) => [6.75 + (t - 6.75) * 1.3, 5.62 + (y - 5.62) * 1.3] as P2), 0, 0.06, 'white', [oculus]);
  W.box(20.2, 22.4, 7.7, 9.1, 0, 0.35, 'ochre'); W.patch(20.4, 22.2, 7.95, 8.9, 0.4, 'glass'); W.slab(rect(20.2, 22.4, 7.75, 9.05), 0.35, 0.45, 'white', [rect(20.4, 22.2, 7.95, 8.9)]);
  // ground storey in paler brick, its lights in rows between brick piers
  const strips: [number, number, number][] = [[0.9, 4.85, 7], [8.65, 13.35, 8], [15.75, WL, 14]], doorW: Hole = {t: 6.75, w: 1.25, y0: 0.05, y1: 2.6, rise: 0.625};
  W.face(rect(0, WL, 0, 3.7), [...strips.map(([a, c]) => rect(a, Math.min(c, WL - 0.02), 1.02, 2.42)), outline(doorW)], 0, 'bronze');
  for (const [a, c0, n] of strips) { const c = Math.min(c0, WL - 0.02), p = (c - a) / n; W.rim(rect(a, c, 1.02, 2.42), -0.3, 0, 'bronze', true); W.patch(a, c, 1.02, 2.42, -0.3, 'glass'); for (let i = 0; i < n; i++) { const t = a + i * p; if (i) W.box(t - 0.1, t + 0.1, 1.02, 2.42, -0.3, 0, 'bronze'); W.slab(rect(t + 0.1, t + p - 0.1, 1.02, 2.42), -0.3, -0.2, 'white', [rect(t + 0.155, t + p - 0.155, 1.09, 2.35)]); } W.dentils(a, c, 2.5, 2.66, 0.34, 0.4, 0.05, 'greyBrick'); if (n < 9) for (const y of [1.25, 1.5]) W.box(a, c, y, y + 0.05, 0.06, 0.1, 'dark'); if (n < 9) for (const t of [a + 0.03, (a + c) / 2, c - 0.07]) W.box(t, t + 0.05, 1.25, 1.55, 0, 0.1, 'dark'); }
  W.rim(outline(doorW), -0.45, 0, 'bronze', true); W.face(outline(doorW), [], -0.45, 'dark'); W.face(outline({...doorW, w: 0.9, y0: 0.3, y1: 2.4, rise: 0.45}), [], -0.4, 'glass'); W.box(6.73, 6.77, 0.1, 2.5, -0.45, -0.36, 'dark'); W.box(6.3, 7.2, 1.2, 1.28, -0.45, -0.36, 'dark'); W.hood(doorW, 'greyBrick', 0.24, 0.06);
  W.box(0, WL, 3.66, 3.74, 0, 0.04, 'greyBrick');
  // eaves, black tiled roof and the white corner oriel under its brick block
  W.box(2.3, GE + 0.1, 20.0, EA, 0, 0.55, 'ochre');
  W.box(-0.35, 1.95, 16.85, 18.5, 0, 0.6, 'ochre'); W.box(-0.55, 2.15, 18.5, 18.7, 0, 0.85, 'ochre'); W.box(-0.55, 2.15, 16.65, 16.85, 0, 0.85, 'ochre'); W.box(-0.1, 2.3, 18.7, 21.3, 0, 0.3, 'brick'); W.patch(0.12, 1.75, 17.15, 18.25, 0.65, 'glass'); W.slab(rect(0.02, 1.85, 17.05, 18.35), 0.6, 0.7, 'white', [rect(0.12, 1.75, 17.15, 18.25)]); for (let i = 1; i < 4; i++) W.box(0.12 + i * 0.41 - 0.04, 0.12 + i * 0.41 + 0.04, 17.15, 18.25, 0.6, 0.71, 'white');
  // ring order: Coenenstraat eaves, ridge, court eaves
  roof(b, [at(0, EA), at(GE, EA), at(GE, RI, -rx), at(0, RI, -rx)], 'red'); roof(b, [at(0, EA, -cx), at(GE, EA, -cx), at(GE, RI, -rx), at(0, RI, -rx)], 'red');
  deck([W.at(0), W.at(GE), W.at(GE, -cx), W.at(0, -cx)], EA - 0.02, 'concrete');
  const gableN = new Front(b, W.at(GE, 0), W.at(GE, -cx)), gableS = new Front(b, W.at(0, -cx), W.at(0, 0));
  for (const [f, y] of [[gableN, LOW - 0.6], [gableS, 0]] as const) { const m = f === gableN ? rx : cx - rx; wall(f, [[0, y], [cx, y], [cx, EA], [m, RI], [0, EA]], f === gableS ? [[3.1, 3.55, [22.4, 22.95], SMALL]] : []); }
  // small dormer in the street slope
  { const f = new Front(b, W.at(9.4, -0.45), W.at(10.5, -0.45)); f.face(rect(0, 1.1, 20.9, 21.75), [rect(0.12, 0.98, 21.02, 21.63)], 0, 'white'); f.face(rect(0.12, 0.98, 21.02, 21.63), [], -0.08, 'glass'); f.patch(0.53, 0.57, 21.02, 21.63, -0.03, 'white'); f.box(-0.08, 1.18, 21.75, 21.85, -0.65, 0.1, 'ochre'); f.quad([0, 20.9, -0.6], [0, 20.9, 0], [0, 21.75, 0], [0, 21.75, -0.6], 'white'); f.quad([1.1, 20.9, 0], [1.1, 20.9, -0.6], [1.1, 21.75, -0.6], [1.1, 21.75, 0], 'white'); }
  // second gable on the south side with a cross roof, and the pale spire
  { const f = new Front(b, [-16.57, -8.6], [-19.72, -8.42]), L = f.len, q = (t: number, y: number, o: number) => { const p = f.at(t, o); return [p[0], y, p[1]] as [number, number, number]; }, rid = 23.2;
    wall(f, [[0, 0], [L, 0], [L, EA], [L / 2, rid], [0, EA]], [[L / 2 - 0.25, L / 2 + 0.25, [21.0, 21.6], SMALL]]);
    for (const t of [0, L]) roof(b, [q(t, EA, 0), q(t, EA, -6.4), q(L / 2, rid, -6.4), q(L / 2, rid, 0)], 'red');
    const e0 = f.at(0, 0), e1 = f.at(0, -6.4), e2 = f.at(L, -6.4), east = new Front(b, e0, e1), back = new Front(b, e1, e2); east.patch(0, east.len, 0, EA, 0, 'brick'); new Front(b, e2, f.at(L, 0)).patch(0, 6.4, EA - 0.6, EA, 0, 'brick'); back.face([[0, EA - 0.6], [back.len, EA - 0.6], [back.len, EA], [back.len / 2, rid], [0, EA]], [], 0, 'brick'); deck([f.at(0), f.at(L), f.at(L, -6.4), f.at(0, -6.4)], EA - 0.02, 'concrete'); }
  const SP: P2 = [-18.4, -5.5];
  { const prof: P2[] = [[0, 31.6], [0.26, 30.6], [0.48, 29.3], [0.64, 27.8], [0.72, 26.2], [0.74, 24.6], [0.95, 24.5], [0.95, 24.2], [0.85, 24.1], [0.85, 22.0]]; const g = new T.LatheGeometry(prof.map(([r, y]) => new T.Vector2(r, y)).reverse(), 12); g.translate(SP[0], 0, SP[1]); const n = g.toNonIndexed(); n.deleteAttribute('uv'); n.computeVertexNormals(); b.add(n, 'stone'); }

  // --- the low corner block between the two ------------------------------------------------------------------------------------------------
  const K = new Front(b, W1, [-23.37, 17.3]); K.face(rect(0, K.len, 0, LOW), [], 0, 'brick'); K.box(0, K.len, 1.35, 2.25, 0, 0.05, 'concrete'); K.box(0.15, K.len - 0.15, 1.42, 2.18, 0.05, 0.1, 'dark'); cope(K, 0, K.len, LOW); K.box(-0.02, K.len + 0.02, 13.0, 13.7, 0, 0.12, 'white'); K.box(0.12, K.len - 0.12, 13.12, 13.58, 0.12, 0.17, 'glass'); W.box(WL - 0.7, WL, 13.0, 13.7, 0, 0.12, 'white'); W.box(WL - 0.58, WL - 0.12, 13.12, 13.58, 0.12, 0.17, 'glass'); F.box(0, 0.7, 13.0, 13.7, 0, 0.12, 'white'); F.box(0.12, 0.58, 13.12, 13.58, 0.12, 0.17, 'glass');
  cope(W, GE, WL, LOW);
  const g1 = W.at(GE, 0), g2 = W.at(GE, -cx);
  deck([g1, W1, [-23.37, 17.3], [-19.37, 17.3], g2], LOW - 0.35); new Front(b, g2, [-19.37, 17.3]).patch(0, Math.hypot(g2[0] + 19.37, g2[1] - 17.3), LOW - 0.6, TOP, 0, 'brick');

  // --- the tower --------------------------------------------------------------------------------------------------------------------------------
  const S = new Front(b, [7.75, 17.3], [7.75, 20.96]), Q = new Front(b, [7.75, 20.96], [17.5, 20.96]), E = new Front(b, [17.5, 20.96], [17.5, 10.0]);
  const three: Light[] = [[1, 0, 2], [1, 0, 2], [1, 0, 2]];
  wall(S, rect(0, S.len, 0, TOWER), [[19.95, 21.45], [16.95, 18.45], [13.95, 15.45], [10.8, 12.3]].map((y): Win => [1.0, 2.2, y as P2]).concat([[0.98, 2.75, [7.55, 9.05], three], [1.2, 2.75, [3.75, 5.2], three]]), []);
  S.box(2.0, 2.95, 0, 2.2, 0, 0.06, 'white'); S.box(2.1, 2.85, 0.05, 2.1, 0.06, 0.11, 'blue');
  const fan = parabola(5.85, 1.7, 3.3, 6.25, 4.9), mid = 5.0;
  wall(Q, rect(0, Q.len, 0, TOWER), [
    [3.15, 6.7, [20.05, 20.95], [[1, 'p'], [1.1, 0, 1], [1.1, 0, 1], [1.1, 0, 1]]], [3.85, 6.0, [17.2, 18.5], [[1, 1, 2], [0.95, 'p'], [1, 1, 2]]], [3.85, 6.0, [14.1, 15.4], [[1, 1, 2], [0.95, 'p'], [1, 1, 2]]], [4.2, 5.6, [10.4, 12.45], [[1, 1, 3], [1, 1, 3]]],
    [3.65, 4.65, [7.95, 9.15]], [5.1, 6.1, [7.95, 9.15]], [8.45, 9.3, [7.75, 9.2]], [1.25, 2.1, [14.0, 15.35]], [1.3, 2.1, [10.95, 12.3]], [7.7, 8.55, [10.95, 12.25]],
  ], [fan, rect(6.95, 9.55, 3.3, 5.0)]);
  sunburst(Q, 5.85, 1.7, 3.3, 6.25, mid - 0.1); Q.hood({t: 5.85, w: 1.8, y0: 4, y1: 6.3, rise: 0.9}, 'greyBrick', 0.24, 0.06, 0.02);
  /** Tall lights between brick piers, as on the tower's corner. */
  const piers = (f: Front, a: number, c: number, y0: number, y1: number, n: number) => { const p = (c - a) / n; f.rim(rect(a, c, y0, y1), -0.3, -0.16, 'brick', true); f.patch(a, c, y0, y1, -0.3, 'glass'); for (let i = 0; i < n; i++) { const t = a + i * p; if (i) f.box(t - 0.1, t + 0.1, y0, y1, -0.3, 0.06, 'greyBrick'); f.slab(rect(t + 0.1, t + p - 0.1, y0, y1), -0.3, -0.2, 'white', [rect(t + 0.18, t + p - 0.18, y0 + 0.08, y1 - 0.08)]); } f.dentils(a, c, y1 + 0.06, y1 + 0.26, 0.4, 0.45, 0.06, 'greyBrick'); };
  piers(Q, 6.95, 9.55, 3.3, 5.0, 3); Q.box(6.9, 9.75, 3.12, 3.3, 0, 0.12, 'greyBrick'); Q.box(8.05, 9.75, 7.3, 7.6, 0, 0.45, 'ochre');
  Q.box(0.25, 1.05, 21.45, 21.6, 0, 0.12, 'ochre');
  /** A brick pier hung on the wall, with a glazed box and a white slab under it. */
  const pier = (t0: number, t1: number, y0: number, rows: P2[], out = 0.7) => {
    const soff: P2[] = [Q.at(t0, 0), Q.at(t0, out), Q.at(t1, out), Q.at(t1, 0)];
    const fr = new Front(b, Q.at(t0, out), Q.at(t1, out)), l = new Front(b, Q.at(t0, 0), Q.at(t0, out)), r = new Front(b, Q.at(t1, out), Q.at(t1, 0));
    for (const f of [l, fr, r]) {
      let y = y0; for (const [a, c] of [...rows].sort((u, v) => u[0] - v[0])) { f.patch(0, f.len, y, a - 0.12, 0, 'brick'); f.patch(0, f.len, a - 0.12, c + 0.12, 0, 'white'); const n = f === fr ? 2 : 1, w = f.len / n; for (let i = 0; i < n; i++) { const g: P2 = [i * w + 0.12, (i + 1) * w - 0.12]; f.patch(g[0], g[1], a, c, 0.05, 'glass'); f.slab(rect(i * w + 0.02, (i + 1) * w - 0.02, a - 0.1, c + 0.1), 0, 0.09, 'white', [rect(g[0], g[1], a, c)]); f.patch((g[0] + g[1]) / 2 - 0.02, (g[0] + g[1]) / 2 + 0.02, a, c, 0.1, 'white'); for (const k of [1, 2]) f.patch(g[0], g[1], a + (c - a) * k / 3 - 0.02, a + (c - a) * k / 3 + 0.02, 0.105, 'white'); } y = c + 0.12; }
      f.patch(0, f.len, y, TOWER + 0.25, 0, 'brick'); f.box(-0.02, f.len + 0.02, TOWER + 0.25, TOWER + 0.35, 0, 0.05, 'concrete');
    }
    deck([...soff, Q.at(t1, -0.3), Q.at(t0, -0.3)], TOWER + 0.3); Q.box(t0 - 0.14, t1 + 0.14, y0 - 0.18, y0, 0, out + 0.16, 'ochre');
  };
  pier(1.05, 2.4, 15.95, [[17.45, 18.7]]); pier(7.4, 8.85, 12.75, [[17.45, 18.7], [14.4, 15.65]]);
  const side = (a: number, c: number, y: P2, l: Light[] = SINGLE): Win => [a, c, y, l];
  wall(E, rect(0, E.len, 0, TOWER), [...[18.85, 15.75, 12.8, 9.95].map(y => side(3.95, 5.3, [y, y + 1.35])), side(3.95, 4.55, [7.85, 8.8], SMALL), side(0.5, 1.75, [13.15, 14.45]), side(0.25, 2.15, [10.25, 11.55], three), side(0.3, 1.05, [7.6, 8.95]), side(0.6, 2.6, [16.4, 17.7], three)], [rect(0.15, 2.3, 3.3, 5.0)]);
  piers(E, 0.15, 2.3, 3.3, 5.0, 3); E.box(0, 3.4, 3.12, 3.3, 0, 0.12, 'greyBrick'); E.box(0.2, 3.4, 1.85, 2.55, 0, 0.06, 'white'); for (let i = 0; i < 5; i++) E.box(0.35 + i * 0.6, 0.77 + i * 0.6, 1.98, 2.42, 0.06, 0.11, i === 3 ? 'concrete' : 'glass'); lintel(E, 0, 4.6, 5.3);
  const Tw: P2[] = [[7.75, 10.0], [7.75, 20.96], [17.5, 20.96], [17.5, 10.0]];
  walls([[17.5, 10.0], [7.75, 10.0], [7.75, 17.3]], DECK - 0.2, TOWER);
  deck(Tw, TOWER - 0.45); for (const [p, q] of [[Tw[0], Tw[1]], [Tw[1], Tw[2]], [Tw[2], Tw[3]], [Tw[3], Tw[0]]]) { const f = new Front(b, p, q); cope(f, 0, f.len, TOWER); const i = new Front(b, q, p); i.patch(0, i.len, TOWER - 0.45, TOWER, -0.04, 'brick'); }
  // the round stair drum in the angle, with its white cap
  { const n = 12, c: P2 = [8.42, 21.02], r = 0.76, a = (k: number) => -Math.PI / 2 - 0.35 + (Math.PI + 0.45) * k / n, p = (k: number, q = r): P2 => [c[0] + q * Math.sin(a(k)), c[1] + q * Math.cos(a(k))];
    for (let k = 0; k < n; k++) { const f = new Front(b, p(k), p(k + 1)); f.patch(0, f.len, 0, 9.3, 0, 'brick'); f.box(-0.02, f.len + 0.02, 9.3, 9.72, 0, 0.1, 'ochre'); }
    deck(Array.from({length: n + 1}, (_, k) => p(k, r + 0.1)), 9.72, 'ochre'); Q.box(1.75, 2.02, 8.35, 9.95, 0, 0.4, 'ochre'); for (let i = 0; i < 4; i++) Q.box(1.78, 1.99, 8.5 + i * 0.32, 8.68 + i * 0.32, 0.4, 0.45, 'dark'); }
  // the glass pavilion on the roof against the tower
  { const ring: P2[] = [[4.4, 11.0], [4.4, 15.2], [6.0, 16.9], [7.75, 16.9]];
    for (let i = 0; i < 3; i++) { const f = new Front(b, ring[i], ring[i + 1]), n = Math.max(2, Math.round(f.len / 0.9)); f.patch(0, f.len, DECK - 0.05, 21.6, 0, 'ochre'); for (let k = 0; k < n; k++) { const w = f.len / n; f.box(k * w + 0.12, (k + 1) * w - 0.12, 20.35, 21.35, 0, 0.05, 'glass'); f.box((k + 0.5) * w - 0.025, (k + 0.5) * w + 0.025, 20.35, 21.35, 0.05, 0.1, 'white'); } }
    const back = new Front(b, [7.75, 11.0], [4.4, 11.0]); back.patch(0, back.len, DECK - 0.05, 21.6, 0, 'ochre');
    const lid: P2[] = [[3.9, 10.6], [3.9, 15.4], [5.8, 17.35], [7.75, 17.35], [7.75, 10.6]]; deck(lid, 21.85, 'ochre'); under(lid, 21.6, 'ochre'); walls(lid.slice(0, 4), 21.6, 21.85, 'ochre'); walls([lid[4], lid[0]], 21.6, 21.85, 'ochre'); }

  // --- Bronckhorststraat: the bumps at the corner -----------------------------------------------------------------------------------------------
  const B0: P2 = [17.5, 16.28], B1: P2 = [19.75, 16.42], B2: P2 = [19.95, 13.9], B3: P2 = [20.0, 9.75], B4: P2 = [17.75, 9.75], BT = 16.5;
  walls([B0, B1, B2], 0, 7.65); for (const [p, q] of [[B0, B1], [B1, B2]]) { const f = new Front(b, p, q); cope(f, 0, f.len, 7.65); } deck([B0, B1, B2, [17.5, 13.9]], 7.4);
  const X = new Front(b, [17.5, 13.9], B2), Y = new Front(b, B2, B3); wall(X, rect(0, X.len, 7.0, BT), [[1.2, 1.95, [7.8, 9.0], SMALL]]);
  wall(Y, rect(0, Y.len, 0, BT), [[0.35, 1.7, [10.3, 11.7], three]], [parabola(1.2, 1.95, 1.75, 4.6, 3.6)]);
  sunburst(Y, 1.2, 1.95, 1.75, 4.6, 3.0); Y.hood({t: 1.2, w: 2.05, y0: 3, y1: 4.65, rise: 1.02}, 'greyBrick', 0.24, 0.08, 0.02); for (const t of [0.0, 2.24]) Y.box(t, t + 0.24, 2.95, 3.55, 0, 0.2, 'concrete');
  Y.box(0, 3.4, 14.3, 15.2, 0, 0.1, 'white'); for (let i = 0; i < 5; i++) { Y.patch(0.15 + i * 0.62, 0.62 + i * 0.62, 14.45, 15.05, 0.15, 'glass'); Y.patch(0.365 + i * 0.62, 0.405 + i * 0.62, 14.45, 15.05, 0.2, 'white'); }
  walls([B3, B4], 0, BT); for (const f of [X, Y, new Front(b, B3, B4)]) cope(f, 0, f.len, BT);
  deck([[17.5, 13.9], B2, B3, B4], BT - 0.02);
  { const n = 14, c: P2 = [19.3, 10.4], p = (k: number, q: number): P2 => { const g = 2 * Math.PI * k / n; return [c[0] + q * Math.sin(g), c[1] + q * Math.cos(g)]; };
    for (let k = 0; k < n; k++) { const f = new Front(b, p(k, 1.05), p(k + 1, 1.05)), L = f.len, white = (y0: number, y1: number) => { f.box(-0.02, L + 0.02, y0, y1, 0, 0.16, 'ochre'); if (k > 1 && k < 7) f.box(0.06, L - 0.06, y0 + 0.2, y1 - 0.2, 0.16, 0.21, 'glass'); };
      f.patch(0, L, 7.75, BT + 0.35, 0, 'brick'); f.box(0, L, BT + 0.35, BT + 0.45, 0, 0.05, 'concrete'); white(7.7, 8.95); white(14.25, 15.25); }
    under(Array.from({length: n}, (_, k) => p(k, 1.21)), 7.7, 'ochre'); deck(Array.from({length: n}, (_, k) => p(k, 1.05)), BT + 0.4);
    const stub: P2[] = Array.from({length: 8}, (_, k) => [c[0] + 0.75 + 0.32 * Math.sin(-k * Math.PI / 4), c[1] - 0.55 + 0.32 * Math.cos(-k * Math.PI / 4)] as P2).reverse(); walls(stub, 7.0, 7.7, 'greyBrick', true); under(stub, 7.0, 'greyBrick'); }

  // the long wall: attic and three ribbons of small lights over the tiled lean-to
  const U = new Front(b, [17.75, 13.9], [17.75, -12.6]), ribbon = (t0: number, t1: number, y: P2, groups: number): Win => [t0, t1, y, Array.from({length: groups * 4 - 1}, (_, i): Light => (i % 4 === 3 ? [0.9, 'p'] : [1, 0, 1]))];
  wall(U, [[0, 0], [U.len, 0], [U.len, 17.2], [0, 17.2]], [
    ribbon(10.5, 20.6, [14.15, 14.8], 5), ribbon(9.1, 16.8, [11.05, 11.7], 4), ribbon(9.1, 16.8, [8.05, 8.7], 4), ...[13.65, 10.55, 7.55].map((y): Win => [6.45, 7.45, [y, y + 1.4]]), [5.7, 6.25, [14.4, 15.0], SMALL], [7.7, 8.3, [14.4, 15.0], SMALL],
    ...[5.0, 7.35, 9.7, 12.05, 14.4, 16.75].map((t): Win => [t, t + 1.4, [4.9, 5.55], [[1, 0, 0]]]), ...[14.0, 10.9, 7.75].map((y): Win => [24.1, 25.15, [y, y + 1.45]]), [23.2, 23.8, [14.8, 15.4], SMALL],
  ]);
  attic(U, 0, U.len, 17.2, Array.from({length: 8}, (_, i): Win => [1.0 + i * 3.1, 3.4 + i * 3.1, [17.55, 18.15], [[1, 0, 1], [0.4, 'p'], [1, 0, 1], [0.4, 'p'], [1, 0, 1]]]), 0.5);
  const Z = new Front(b, [19.38, 9.75], [19.36, -7.56]), gl: P2[] = [[0.55, 2.4], [2.95, 4.75], [5.25, 7.05], [7.6, 9.4], [9.95, 11.8], [12.35, 14.0]];
  wall(Z, rect(0, 14.3, 0, 3.8), gl.map(([a, c]): Win => [a, c, [1.6, 3.05], [[0.25, 0, 0], [1.6, 0, 0], [0.25, 0, 0]]])); Z.box(0, 14.3, 3.48, 3.8, 0, 0.3, 'ochre');
  roof(b, [[19.7, 3.8, 9.75], [19.7, 3.8, -4.55], [17.75, 4.7, -4.55], [17.75, 4.7, 9.75]], 'red'); deck([[19.7, 9.75], [19.7, -4.55], [17.75, -4.55], [17.75, 9.75]], 3.79, 'ochre');
  // the little gabled stair house
  { const h0: P2 = [19.4, -4.55], h1: P2 = [19.4, -7.3], f = new Front(b, h0, h1), l = new Front(b, [17.75, -4.55], h0), r = new Front(b, h1, [17.75, -7.3]), m = f.len / 2;
    wall(f, [[0, 0], [f.len, 0], [f.len, 11.4], [m, 13.75], [0, 11.4]], [[m - 0.55, m + 0.55, [7.9, 8.75]], [m - 0.13, m + 0.13, [11.2, 11.9], [[1, 0, 0]]], [0.5, 1.4, [1.7, 3.5]]]);
    for (const k of [l, r]) { k.patch(0, k.len, 0, 11.4, 0, 'brick'); k.box(0, k.len, 11.25, 11.45, 0, 0.14, 'ochre'); }
    for (const z of [h0[1] + 0.14, h1[1] - 0.14]) roof(b, [[19.45, 11.42, z], [17.75, 11.42, z], [17.75, 13.8, h0[1] - m], [19.45, 13.8, h0[1] - m]], 'red'); deck([[17.75, h0[1] + 0.14], [19.4, h0[1] + 0.14], [19.4, h1[1] - 0.14], [17.75, h1[1] - 0.14]], 11.38, 'ochre'); }

  // the pre-school's pavilion and its covered door
  const A: P2[] = [[17.75, -7.4], [22.74, -7.58], [23.25, -10.4], [22.9, -12.7], [22.45, -13.65], [19.0, -13.65]], a1 = new Front(b, A[0], A[1]), a2 = new Front(b, A[1], A[2]), a3 = new Front(b, A[2], A[3]), six: Light[] = [[1, 1, 1], [1, 1, 1], [1, 1, 1]];
  wall(a1, rect(0, a1.len, 0, 5.15), [[2.9, 4.8, [3.55, 4.65], six], [3.5, 4.75, [1.9, 3.35], [[1, 1, 3], [1, 1, 3]]]]); wall(a2, rect(0, a2.len, 0, 5.15), [[0.12, 2.72, [3.55, 4.65], six], [0.15, 1.7, [1.9, 3.35], [[1, 1, 3], [1, 1, 3]]]]); wall(a3, rect(0, a3.len, 0, 5.15), [[0.12, 1.1, [3.55, 4.65], [[1, 1, 1]]]]); walls([A[3], A[4], A[5]], 0, 5.15);
  { const lid: P2[] = [[17.75, -6.95], [23.2, -7.0], [23.85, -10.4], [23.45, -12.95], [22.8, -14.2], [18.8, -14.2]]; deck(lid, 5.42); under(lid, 5.15, 'ochre'); walls(lid, 5.15, 5.42, 'ochre'); }
  const V = new Front(b, [21.25, -13.65], [21.17, -17.47]); wall(V, rect(0, V.len, 0, 3.05), [[0.3, 2.7, [2.3, 2.8], [[1, 0, 0], [1, 0, 0], [1, 0, 0]]]]); V.box(2.85, 3.75, 0, 2.85, 0, 0.08, 'white'); V.box(2.93, 3.67, 0.05, 2.15, 0.08, 0.13, 'blue'); V.box(2.93, 3.67, 2.3, 2.75, 0.08, 0.13, 'glass'); V.box(0.1, 2.75, 0, 1.0, 0, 0.3, 'brick');
  { const lid: P2[] = [[22.35, -13.65], [22.3, -17.5], [19.6, -17.4], [19.0, -13.65]]; deck(lid, 3.35, 'ochre'); under(lid, 3.05, 'ochre'); walls([lid[0], lid[1], lid[2]], 3.05, 3.35, 'ochre'); walls([[21.17, -17.47], [19.7, -17.4]], 0, 3.05); }
  const c0: P2 = [17.75, -12.6], c1: P2 = [19.2, -14.9], c2: P2 = [19.7, -17.4]; const v1 = new Front(b, c0, c1), v2 = new Front(b, c1, c2), v3 = new Front(b, c2, [11.8, -17.0]);
  for (const f of [v1, v3]) { f.patch(0, f.len, 0, TOP, 0, 'brick'); cope(f); }
  wall(v2, rect(0, v2.len, 0, TOP), [15.0, 11.9, 8.7].map((y): Win => [0.25, 2.3, [y, y + 0.75], [[1, 0, 1], [1, 0, 1], [1, 0, 1]]]), [rect(0.2, 2.35, 3.6, 5.2)]); piers(v2, 0.2, 2.35, 3.6, 5.2, 5); cope(v2);
  { const p: P2[] = [[18.75, -14.2], [19.75, -14.35], [19.85, -14.95], [18.85, -15.0]]; walls(p, 0, 21.3, 'brick', true); deck(p, 21.3, 'concrete'); }

  // --- the court ------------------------------------------------------------------------------------------------------------------------------------
  const inner: P2[] = [[11.8, -17.0], [11.8, 8.25], [-19.25, 8.25]], J = new Front(b, inner[0], inner[1]), G = new Front(b, inner[1], inner[2]);
  wall(J, rect(0, J.len, 0, TOP), [6, 10, 14, 18].flatMap(t => [R1, R2, R3].map((r): Win => [t, t + 1.4, r]))); wall(G, rect(0, G.len, 0, TOP), [6, 10, 14, 18, 22].flatMap(t => [R1, R2, R3].map((r): Win => [t, t + 1.4, r])));
  cope(J); cope(G);
  const line = (p: P2, q: P2, y: number, y0 = 0) => { const f = new Front(b, p, q); f.patch(0, f.len, y0, y, 0, 'brick'); return f; };
  line([-16.2, -2.2], [-15.9, 0.5], EA); line([-15.9, 0.5], [-15.9, 8.25], 13.45); line([-15.9, 0.5], [-19.0, 0.5], EA, 13.0);
  deck([[-16.2, -2.2], [-15.9, 0.5], [-19.6, 0.5], [-19.6, -2.2]], EA - 0.02); deck([[-15.9, 0.5], [-15.9, 8.25], [-19.6, 8.25], [-19.6, 0.5]], 13.3); { const f = new Front(b, W.at(0, -cx), W.at(GE, -cx)); f.patch(0, f.len, 12.8, EA, 0, 'brick'); }
  { const p = new Front(b, [9.86, -12.7], [9.86, 6.84]); p.patch(0, p.len, 0, 4.2, 0, 'brick'); walls([[11.8, -12.7], [9.86, -12.7]], 0, 4.3); walls([[9.86, 6.84], [11.8, 6.84]], 0, 4.3); roof(b, [[9.7, 4.2, -12.7], [9.7, 4.2, 6.84], [11.8, 5.3, 6.84], [11.8, 5.3, -12.7]], 'slate'); deck([[9.7, -12.7], [9.7, 6.84], [11.8, 6.84], [11.8, -12.7]], 4.18, 'ochre'); }

  // flat roofs
  deck([[-19.37, 17.3], [7.75, 17.3], [7.75, 8.25], [-19.25, 8.25]], DECK); deck([[7.75, 8.25], [7.75, 10.05], [17.75, 10.05], [17.75, -12.6], c1, c2, [11.8, -17.0], [11.8, 8.25]], DECK);
  { const parapets: [P2, P2][] = [[[-23.37 + D1, 17.3], [7.75, 17.3]], [[17.75, 10], [17.75, -12.6]], [c0, c1], [c1, c2], [c2, inner[0]], [inner[0], inner[1]], [inner[1], inner[2]]]; for (const [p, q] of parapets) { const f = new Front(b, q, p); f.patch(0, f.len, DECK, TOP + 0.1, -0.04, 'brick'); } }
}
