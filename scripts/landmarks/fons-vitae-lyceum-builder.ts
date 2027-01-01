import type {BuildingTools} from './cultural-builders';
import {turned} from './flat-block-kit';
import {deck, opening, rect, solidBox, strokeLetters, type Col, type Front, type Hole, type P2} from './masonry-front-kit';
import source from './fons-vitae-lyceum-footprints.json';

/**
 * Fons Vitae Lyceum, Reijnier Vinkeleskade 53 (1926): a girls' school and convent of purple-brown brick, three storeys of large
 * white windows under steep slate roofs with a deep white eave, a taller entrance block on the canal, a chapel with a small spire
 * in the yard and a low wing of the 1950s with a green top storey. The canal front is measured on panoramas from a boat (January
 * 2021), the west front on March 2022 ones laid flat on it, the north-west wing on January 2022 ones; roofs on the national height
 * scan. Of the yard only the chapel's end and the backs beside it are on a photo; its other windows are inferred.
 *
 * Axes: `u` eastwards along the canal, `v` northwards away from it, y = 0 is the pavement.
 */
const C = {brick: 'brick', base: 'stone', band: 'sandstone', white: 'white', cheek: 'pink', glass: 'glass', slate: 'slate', lead: 'concrete', new: 'red', copper: 'green', door: 'ochre', gold: 'gold'} as const;
const EAVE = 15.2, RIDGE = 21.5, ROWS: [number, number][] = [[2.15, 4.95], [6.45, 9.3], [10.75, 13.6]];
type Win = {t: number; w: number; y0: number; y1: number};

export function buildFonsVitaeLyceum(_w: number, _d: number, tools: BuildingTools) {
  const {wall, sheet, b, at: xy} = turned(tools, source.anchorRD, [120290.5, 484999], 16.66);
  /** A white window: a thick cross between four sashes of small panes. */
  const window = (f: Front, h: Hole, o = 0) => {
    const wide = Math.max(1, Math.round(h.w / 0.95)), mid = h.y0 + (h.y1 - h.y0) * 0.5, tall = h.y1 - h.y0 > 2;
    f.glaze(h, {frame: C.white, glass: C.glass, depth: 0.2, bar: 0.09, lights: wide * 2, transoms: tall ? [(h.y0 + mid) / 2, (h.y1 + mid) / 2] : [], rail: true}, o);
    for (let k = 1; k < wide; k++) { const t = h.t - h.w / 2 + h.w * k / wide; f.box(t - 0.09, t + 0.09, h.y0 + 0.08, h.y1 - 0.08, o - 0.14, o - 0.06, C.white); }
    if (tall) f.box(h.t - h.w / 2 + 0.08, h.t + h.w / 2 - 0.08, mid - 0.08, mid + 0.08, o - 0.14, o - 0.07, C.white);
    f.box(h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, h.y0 - 0.14, h.y0 - 0.02, o, o + 0.1, C.lead);
  };
  const hole = (w: Win): Hole => opening(w.t - w.w / 2, w.t + w.w / 2, w.y0, w.y1);
  const face = (f: Front, wins: Win[], y1 = EAVE, y0 = 0, c: Col = C.brick, extra: Hole[] = []) => { const hs = wins.map(hole); f.wall(rect(0, f.len, y0, y1), [...hs, ...extra], c, 0, 0.2); hs.forEach(h => window(f, h)); return f; };
  const grid = (ts: number[], w = 1.95, rows = ROWS): Win[] => rows.flatMap(([y0, y1]) => ts.map(t => ({t, w, y0, y1})));
  /** Grey plinth and stone band of the street fronts, left open where a door or a low window comes. */
  const foot = (f: Front, gaps: [number, number][] = [], t0 = 0, t1 = f.len) => {
    const cuts = [t0, ...gaps.flat(), t1]; for (let i = 0; i < cuts.length; i += 2) if (cuts[i + 1] - cuts[i] > 0.1) { f.box(cuts[i], cuts[i + 1], 0, 0.45, 0, 0.08, C.base); for (const y of [0.75, 1.15, 1.55]) f.box(cuts[i], cuts[i + 1], y, y + 0.09, 0, 0.05, C.lead); f.box(cuts[i], cuts[i + 1], 1.86, 2, 0, 0.05, C.band); }
  };
  /** The deep white eave on its row of brackets. */
  const eave = (f: Front, t0 = 0, t1 = f.len, r0 = 0.85, r1 = 0.85) => { f.dentils(t0 + 0.8, t1 - 0.8, EAVE - 0.62, EAVE - 0.24, 0.68, 0.3, 0.62, C.white); solidBox(f, t0 - r0, t1 + r1, EAVE - 0.24, EAVE + 0.1, -0.3, 0.85, C.white); f.box(t0, t1, EAVE - 1.02, EAVE - 0.9, 0, 0.05, C.lead); };
  const pipe = (f: Front, t: number) => f.box(t - 0.06, t + 0.06, 0.4, EAVE - 0.3, 0, 0.17, C.lead);
  /** Long low dormer: white box with a row of small windows, `n` lights. */
  const dormer = (f: Front, t: number, w: number, n: number) => { const y = EAVE + 0.45, o = -0.42; solidBox(f, t - w / 2, t + w / 2, y, y + 1.45, -2.2, o, C.cheek); f.box(t - w / 2 - 0.12, t + w / 2 + 0.12, y + 1.45, y + 1.6, -2.2, o + 0.14, C.white); const s = (w - 0.4) / n; for (let k = 0; k < n; k++) f.box(t - w / 2 + 0.2 + k * s + 0.07, t - w / 2 + 0.2 + (k + 1) * s - 0.07, y + 0.25, y + 1.15, o, o + 0.04, C.glass); };
  /** Six-sided window in a white frame, as the front has them under its parapet. */
  const hexagon = (f: Front, t: number, y: number, o: number) => { const ring = (r: number): P2[] => Array.from({length: 6}, (_, k) => { const a = Math.PI / 2 + k * Math.PI / 3; return [t + r * Math.cos(a), y + r * Math.sin(a)]; }); f.slab(ring(0.6), o, o + 0.1, C.white, [ring(0.4)]); f.slab(ring(0.4), o, o + 0.04, C.glass); };

  /** A slate roof over the rectangle u0..u1, v0..v1: slopes follow `prof` (in, up) from every eave whose side is hipped. */
  const slates = (u0: number, u1: number, v0: number, v1: number, prof: P2[], hip: {w?: boolean; e?: boolean; s?: boolean; n?: boolean}) => {
    const ring = (i: number, y: number): [number, number, number][] => [[u0 + (hip.w ? i : 0), v0 + (hip.s ? i : 0), y], [u1 - (hip.e ? i : 0), v0 + (hip.s ? i : 0), y], [u1 - (hip.e ? i : 0), v1 - (hip.n ? i : 0), y], [u0 + (hip.w ? i : 0), v1 - (hip.n ? i : 0), y]], on = [hip.s, hip.e, hip.n, hip.w];
    for (let k = 0; k + 1 < prof.length; k++) { const a = ring(...prof[k]), b = ring(...prof[k + 1]); on.forEach((h, j) => { if (h) sheet([a[j], a[(j + 1) % 4], b[(j + 1) % 4], b[j]], C.slate, 0.12); }); }
    sheet(ring(...prof[prof.length - 1]), C.slate, 0.12);
  };
  /** Closes a shell at the top of its walls. */
  const lid = (y: number, ...p: P2[]) => deck(b, p.map(q => xy(...q)), y, C.lead);
  const steep: P2[] = [[0.1, EAVE + 0.08], [1.25, 18.45], [3, RIDGE]];

  // ==== West wing along the street, its two ends hipped, and the pavilion of the canal corner
  const west = wall([0, 48.5], [0, 0]), at = (v: number) => 48.5 - v, W = [46.6, 43.5, 40.3, 34.6, 31.7, 26.8, 23.7, 18.9, 16.1, 11.3, 8.3, 3.45].map(at);
  face(west, grid(W)); foot(west); eave(west); for (const v of [38, 21.5, 5.6]) pipe(west, at(v)); for (const [v, w, n] of [[43.9, 4.9, 4], [33.2, 3.6, 3], [21.7, 8.6, 7], [11.4, 8.6, 7], [4.8, 3.6, 3]]) dormer(west, at(v), w, n);
  for (const v of [48.2, 45.05, 41.9, 38.7]) west.box(at(v) - 0.28, at(v) + 0.28, 5.9, 14.1, 0, 0.1, C.brick);
  const south = wall([0, 0], [11.5, 0]), side = opening(4.85, 6.75, 0.05, 2.35), over = opening(4.65, 6.95, 2.85, 4.15); face(south, [...grid([2.7, 5.8, 8.9], 1.95, ROWS.slice(1)), ...grid([2.7, 8.9], 1.95, [ROWS[0]])], EAVE, 0, C.brick, [side, over]);
  foot(south, [[4.55, 7.05]]); eave(south, 0, 11.5, 0.85, 0.85); dormer(south, 5.25, 3, 3); const entry = (f: Front, h: Hole, up: Hole) => { f.glaze(up, {frame: C.white, glass: C.glass, depth: 0.2, bar: 0.1, lights: 7, rail: true}); f.box(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1, -0.2, -0.1, C.door); f.box(h.t - 0.03, h.t + 0.03, h.y0, h.y1, -0.1, -0.06, C.lead); f.box(h.t - h.w / 2 - 0.35, h.t + h.w / 2 + 0.35, h.y1 + 0.12, h.y1 + 0.32, 0, 0.8, C.white); };
  entry(south, side, over); for (const t of [4.65, 6.95]) south.box(t - 0.12, t + 0.12, 0, 2.47, 0, 0.12, C.base);
  slates(0, 10.5, 0, 48.5, steep, {w: true, e: true, s: true, n: true});
  // Dormers on the school yard, as the aerial photo shows them: two on the west wing, a long one behind the canal front (three small ones in the corner of the yard are left out).
  const yard = wall([10.5, 13.8], [10.5, 48.5]); const north = wall([10.5, 48.5], [0, 48.5]); eave(north); dormer(north, 5.25, 4.4, 4); eave(yard); for (const [v, w, n] of [[43.6, 4.6, 4], [32, 7.4, 6]]) dormer(yard, v - 13.8, w, n);
  const back0 = wall([17, 13.8], [10.5, 13.8]), back1 = wall([40.6, 13.8], [31.6, 13.8]); eave(back0); eave(back1); dormer(back1, 4.5, 7, 7);

  // ==== The middle of the canal front, set back behind the pavilion
  face(wall([11.5, 0], [11.5, 3.3]), []); const mid = wall([11.5, 3.3], [32.9, 3.3]), M = [13.7, 17.1, 20.5, 23.9, 27.3, 30.7].map(u => u - 11.5); face(mid, grid(M)); foot(mid); eave(mid, 0, mid.len, -0.9, 0); pipe(mid, 0.3); for (const u of [16.1, 22.5, 28.9]) dormer(mid, u - 11.5, 3.3, 4);
  slates(7.5, 36, 3.3, 13.8, steep.map(([i, y]): P2 => [i, y - 0.03]), {s: true, n: true});

  // ==== Entrance block: shoulders of narrow windows, the front raised in the middle to a brick parapet
  const V = 2.05, main = wall([32.9, V], [60.6, V]), m = (u: number) => u - 32.9, door = opening(m(45.85), m(47.65), 0.05, 2.35), bars = opening(m(45.6), m(47.9), 2.9, 4.2);
  const slim = [35.1, 36.55, 38, 55.5, 56.95, 58.4].map(m), pair = [42.2, 43.6, 49.95, 51.4].map(m), big = [42.8, 46.7, 50.6].map(m), low = [36.55, 56.95].map(m);
  face(main, [...grid(slim, 1.02, ROWS.slice(1)), ...low.map((t): Win => ({t, w: 3.3, y0: 2.2, y1: 4.95})), ...pair.map((t): Win => ({t, w: 0.98, y0: 1.2, y1: 3.4}))], EAVE, 0, C.brick, [door, bars, ...grid(big, 2.65, ROWS.slice(1)).map(hole)]); grid(big, 2.65, ROWS.slice(1)).map(hole).forEach(h => window(main, h));
  foot(main, pair.slice(0, 2).map((t): [number, number] => [t - 0.6, t + 0.6]).concat([[m(45.05), m(48.45)]], pair.slice(2).map((t): [number, number] => [t - 0.6, t + 0.6]))); entry(main, door, bars);
  for (const u of [45.35, 48.15]) solidBox(main, m(u) - 0.28, m(u) + 0.28, 0, 2.47, 0, 0.55, C.base);
  for (const t of slim) for (const g of [-0.72, 0.72]) main.box(t + g - 0.12, t + g + 0.12, 6.1, 13.9, 0, 0.07, C.brick);
  const P0 = m(39.7), P1 = m(54); solidBox(main, P0, P1, EAVE, 18.1, -1.6, 0, C.brick); solidBox(main, P0 - 0.06, P1 + 0.06, 18.1, 18.3, -1.66, 0.1, C.lead); main.dentils(P0, P1, 17.5, 17.75, 0.5, 0.25, 0.07, C.brick); for (const u of [42.8, 44.75, 46.7, 48.65, 50.6]) hexagon(main, m(u), 16.35, 0);
  for (const t of big) main.box(t - 1.45, t + 1.45, 14, 14.12, 0, 0.06, C.lead); eave(main, 0, P0, 0, 0); eave(main, P1, main.len, 0, 0); strokeLetters(main, 'Fons Vitae Lyceum', m(47.2), 5.4, 0.07, 0.62, C.gold, 9.2, 0.07, 0.07);
  slates(32.9, 60.6, V, 12.7, [[0.1, EAVE + 0.08], [1.3, 18.5], [4.2, 23.1]], {s: true, n: true, w: true, e: true}); for (const u of [36.3, 57.2]) { const f = wall([u - 0.7, V + 0.18], [u + 0.7, V + 0.18]); solidBox(f, 0, 1.4, 15.7, 17.15, -2, 0, C.slate); hexagon(f, 0.7, 16.42, 0); }
  face(wall([32.9, 3.3], [32.9, V]), []); face(wall([60.6, V], [60.6, 12.7]), []); face(wall([60.6, 12.7], [40.6, 12.7]), grid([2, 5.4])); face(wall([40.6, 12.7], [40.6, 13.8]), []);
  lid(EAVE, [0, 48.5], [0, 0], [11.5, 0], [11.5, 3.3], [32.9, 3.3], [32.9, V], [60.6, V], [60.6, 12.7], [40.6, 12.7], [40.6, 13.8], [31.6, 13.8], [31.6, 20], [17, 20], [17, 13.8], [10.5, 13.8], [10.5, 48.5]);

  // ==== Backs on the yard
  face(wall([10.5, 13.8], [10.5, 48.5]), grid([4, 7.2, 12, 15.2, 20, 23.2, 28, 31.2])); face(north, []);
  face(wall([40.6, 13.8], [31.6, 13.8]), grid([4.5])); face(wall([31.6, 13.8], [31.6, 20]), grid([3.2])); face(wall([31.6, 20], [17, 20]), [...grid([7.3], 2.65), ...grid([2.4, 12.2], 1)]); face(wall([17, 20], [17, 13.8]), []); face(wall([17, 13.8], [10.5, 13.8]), grid([3.2]));
  slates(17, 31.6, 11, 20, [[0.1, EAVE + 0.08], [1.25, 18.45], [3, RIDGE + 0.06]], {w: true, e: true, n: true}); const attic = wall([31.6, 20], [17, 20]); dormer(attic, 7.3, 3, 3); solidBox(attic, 0, attic.len, EAVE - 0.24, EAVE + 0.1, -0.3, 0.6, C.white);

  // ==== Chapel: a steep nave over low aisles, a polygonal choir and a spire on the ridge
  const NE = 13.2, top = 18.9, nave = (y: number, u: number): [number, number, number][] => [[u, 12.8, y], [u, 38.5, y]];
  face(wall([52.3, 12.7], [52.3, 38.5]), [4.4, 8.4, 12.4, 16.4, 20.4].flatMap((t): Win[] => [...[-1, 0, 1].map((g): Win => ({t: t + g * 0.95, w: 0.62, y0: 3.7, y1: 5.7})), {t, w: 1.3, y0: 8.2, y1: 11.2}]), NE); face(wall([40.6, 38.5], [40.6, 13.8]), [4.2, 8.2, 12.2, 16.2, 20.2].map((t): Win => ({t, w: 1.3, y0: 6, y1: 9})), 10);
  const [l0, l1] = nave(NE + 0.1, 52.5), [r0, r1] = nave(top, 47), [w0, w1] = nave(10, 40.4); sheet([l0, l1, r1, r0], C.slate, 0.12); sheet([r0, r1, w1, w0], C.slate, 0.12);
  const front = wall([52.3, 38.5], [40.6, 38.5]); front.slab([[0, 0], [front.len, 0], [front.len, 9.95], [5.3, top - 0.12], [0, NE]], -0.3, 0, C.brick);
  const choir: P2[] = [[50.6, 38.5], [50.6, 42.8], [48.9, 45.6], [44.9, 45.6], [43.2, 42.8], [43.2, 38.5]], CH = 12.2; choir.slice(0, -1).forEach((p, i) => {
    const f = wall(p, choir[i + 1]); if (i === 2) { f.wall(rect(0, f.len, 0, CH), [], C.brick, 0, 0.2); const rg = (r: number): P2[] => Array.from({length: 14}, (_, k) => [2 + r * Math.cos(k * Math.PI / 7), 9.4 + r * Math.sin(k * Math.PI / 7)]); f.slab(rg(1.15), 0, 0.1, C.white, [rg(0.95)]); f.slab(rg(0.95), 0, 0.04, C.glass); for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3, d: P2 = [Math.cos(a), Math.sin(a)], n: P2 = [-d[1] * 0.04, d[0] * 0.04]; f.slab([[2 - d[0] - n[0], 9.4 - d[1] - n[1]], [2 + d[0] - n[0], 9.4 + d[1] - n[1]], [2 + d[0] + n[0], 9.4 + d[1] + n[1]], [2 - d[0] + n[0], 9.4 - d[1] + n[1]]], 0.04, 0.08 + k * 0.004, C.white); } }
    else face(f, i % 4 ? [{t: f.len / 2, w: 0.75, y0: 9.4, y1: 10.8}] : [], CH); solidBox(f, 0.06, f.len - 0.06, CH - 0.2, CH + 0.12, -0.03, 0.35, C.white); sheet([[...p, CH + 0.24], [...choir[i + 1], CH + 0.24], [47, 38.7, 18.4]], C.slate, 0.1);
  });
  lid(CH, ...choir);
  for (const [a, b] of [[50.6, 54.3], [39.2, 43.2]]) { const w = b - a; lid(8, [a, 38.5], [b, 38.5], [b, 44], [a, 44]); face(wall([b, 44], [a, 44]), [{t: w / 2, w: 1.9, y0: 5.6, y1: 6.9}], 8); face(a > 45 ? wall([b, 38.5], [b, 44]) : wall([a, 44], [a, 38.5]), [{t: 2.7, w: 1, y0: 5.4, y1: 6.9}], 8); const f = a > 45 ? wall([b, 38.5], [b, 44]) : wall([a, 44], [a, 38.5]); f.tris(a > 45 ? [[0, 8, 0], [f.len, 8, 0], [0, 11.4, 0]] : [[0, 8, 0], [f.len, 8, 0], [f.len, 11.4, 0]], C.brick); sheet([[a - 0.2, 38.3, 11.65], [b + 0.2, 38.3, 11.65], [b + 0.2, 44.3, 7.95], [a - 0.2, 44.3, 7.95]], C.slate, 0.12); solidBox(wall([b, 44], [a, 44]), -0.15, w + 0.15, 7.7, 7.9, 0, 0.35, C.white); }
  const spire = (r: number, y0: number, y1: number, c: Col, u = 47, v = 36.8) => { const s: P2[] = [[u - r, v - r], [u + r, v - r], [u + r, v + r], [u - r, v + r]]; s.forEach((p, i) => { const f = wall(p, s[(i + 1) % 4]); if (c === C.slate) sheet([[...p, y0], [...s[(i + 1) % 4], y0], [u, v, y1]], c, 0.05); else f.box(0, f.len, y0, y1, -0.1, 0, c); }); };
  spire(0.85, 17.6, 19.4, C.lead); for (const [x, z] of [[-0.68, -0.68], [0.68, -0.68], [0.68, 0.68], [-0.68, 0.68]]) solidBox(wall([47 + x - 0.12, 36.8 + z], [47 + x + 0.12, 36.8 + z]), 0, 0.24, 19.3, 20.6, -0.12, 0.12, C.white); spire(1.05, 20.5, 25, C.slate); sheet([[45.95, 35.75, 20.52], [48.05, 35.75, 20.52], [48.05, 37.85, 20.52], [45.95, 37.85, 20.52]], C.lead, 0.1);
  // the low flat rooms between the chapel and the yard
  face(wall([40.6, 38.4], [34.8, 38.4]), [{t: 2.9, w: 3, y0: 1, y1: 3}], 4.35); face(wall([34.8, 38.4], [32, 20]), [3, 7.5, 12, 16.5].map((t): Win => ({t, w: 2.4, y0: 1, y1: 3})), 4.35); sheet([[40.6, 38.4, 4.45], [34.8, 38.4, 4.45], [32, 20, 4.45], [31.6, 13.8, 4.45], [40.6, 13.8, 4.45]], C.lead, 0.1);

  // ==== The wing of the 1950s: a gym and classrooms with a green top storey, then a lower range of small windows
  const S = 23.3, L = 8, H = 11.3, G0: P2 = [31.2, 100.1], G1: P2 = [-0.4, 61.4], k = S / Math.hypot(G0[0] - G1[0], G0[1] - G1[1]), GS: P2 = [G0[0] + (G1[0] - G0[0]) * k, G0[1] + (G1[1] - G0[1]) * k];
  const low50 = wall(G0, GS), gym = wall(GS, G1), small = [2, 4, 6.1, 8.15, 10.2, 12.2, 14.25, 16.3, 18.3, 20.35], tall = [38.2, 40.55, 42.95, 45.3, 47.7].map(t => t - S), attics = [35.85 - S, ...tall];
  face(low50, small.flatMap((t): Win[] => [{t, w: 1.15, y0: 4.9, y1: 6.45}, {t, w: 1.15, y0: 1.5, y1: 3.1}]), L, 0, C.new); for (const t of small) low50.slab([[t, 3.55], [t + 0.28, 3.87], [t, 4.2], [t - 0.28, 3.87]], 0, 0.05, C.band);
  low50.box(0, S, L - 0.28, L - 0.05, 0, 0.14, C.white); low50.box(0, S, 0.75, 0.87, 0, 0.06, C.band);
  face(gym, [...tall.map((t): Win => ({t, w: 1.15, y0: 3.55, y1: 6.2})), ...[3, 10.2, ...attics].map((t): Win => ({t, w: 1.15, y0: 0.95, y1: 2.15}))], L, 0, C.new); face(gym, attics.map((t): Win => ({t, w: 1.15, y0: 8.35, y1: 9.6})), H, L, C.copper);
  gym.box(0, gym.len, 2.4, 2.5, 0, 0.05, C.white); gym.box(0, gym.len, L - 0.05, L + 0.12, 0, 0.08, C.white); for (const t of tall.slice(1)) gym.box(t - 1.73, t - 0.63, 3.6, 6.15, 0, 0.05, C.lead);
  const end = (a: P2, b: P2, h: number, n: number, c: Col = C.new) => { const f = wall(a, b), s = f.len / n; return face(f, Array.from({length: n}, (_, k) => [[1.3, 2.9], [5, 6.6], ...(h > 10 ? [[8.4, 9.7]] : [])].map(([y0, y1]): Win => ({t: (k + 0.5) * s, w: Math.min(1.5, s * 0.6), y0, y1}))).flat(), h, 0, c); };
  end([15.1, 55.2], [28.2, 71.1], H, 7); end([13.2, 53.2], [15.1, 55.2], H, 1); end([13.2, 48.5], [13.2, 53.2], H, 1); end([-0.4, 61.4], [3.7, 55.6], H, 2); face(wall([3.7, 55.6], [10.5, 55.5]), [{t: 3.4, w: 2, y0: 8.5, y1: 9.7}], H, 7.4, C.new); face(wall([10.5, 55.5], [10.5, 48.5]), [], H, 7.4, C.new); face(wall([10.5, 48.5], [13.2, 48.5]), [], H, 0, C.new);
  lid(H, GS, G1, [3.7, 55.6], [10.5, 55.5], [10.5, 48.5], [13.2, 48.5], [13.2, 53.2], [15.1, 55.2], [28.2, 71.1]);
  // glass entrance hall between the old school and the new wing
  for (const [p, q, n] of [[[3.7, 55.6], [1.6, 54.2], 3], [[1.6, 54.2], [1.6, 48.5], 6]] as [P2, P2, number][]) {
    const f = wall(p, q), w = (f.len - 0.12) / n, way = n > 3 ? [opening(2.5, 4.1, 0.05, 2.55)] : [];
    const panes = Array.from({length: n}, (_, k) => [[0.35, 3.05], [3.15, 6.3], [6.4, 7.05]].map(([y0, y1]) => opening(0.12 + k * w, (k + 1) * w, y0, y1))).flat().filter(h => !way.some(d => h.y0 < 1 && Math.abs(h.t - d.t) < 1.05 + h.w / 2));
    f.wall(rect(0, f.len, 0, 7.4), panes, C.cheek, 0, 0.1); panes.forEach(h => f.glaze(h, {frame: C.white, glass: C.glass, depth: 0.1, lights: 1, bar: 0.03}));
    for (const h of way) { f.slab([[h.t - 1.05, 0], [h.t + 1.05, 0], [h.t + 1.05, 2.95], [h.t - 1.05, 2.95]], -0.1, 0.12, C.base); f.box(h.t - 0.8, h.t + 0.8, 0.05, 2.55, 0.12, 0.17, C.lead); for (const x of [-0.4, 0.4]) f.box(h.t + x - 0.33, h.t + x + 0.33, 0.35, 2.4, 0.17, 0.22, C.glass); }
  } lid(7.4, [3.7, 55.6], [10.5, 55.5], [10.5, 48.5], [1.6, 48.5], [1.6, 54.2]);
  end([28.2, 71.1], [30, 69.6], L, 1); end([30, 69.6], [34.3, 69], L, 1); end([34.3, 69], [48.2, 86.1], L, 8); end([48.2, 86.1], [31.2, 100.1], L, 5); face(wall([28.2, 71.1], GS), [], H, L, C.new); lid(L, G0, GS, [28.2, 71.1], [30, 69.6], [34.3, 69], [48.2, 86.1]);
  const X = (a: P2, b: P2, k: number, y: number): [number, number, number] => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, y], g0: P2 = [31.2, 100.1], g1: P2 = [48.2, 86.1], h0: P2 = [16.75, 82.15], h1: P2 = [34.4, 69.15];
  const ra = X(g0, g1, 0.5, 9.1), rb = X(h0, h1, 0.5, 9.1); sheet([X(g0, g1, 0, L + 0.15), ra, rb, X(h0, h1, 0, L + 0.15)], C.lead, 0.12); sheet([ra, X(g0, g1, 1, L + 0.15), X(h0, h1, 1, L + 0.15), rb], C.lead, 0.12); const gf = wall(g1, g0); gf.tris([[0.1, L - 0.02, -0.12], [gf.len - 0.1, L - 0.02, -0.12], [gf.len / 2, 9.02, -0.12]], C.new);
}
