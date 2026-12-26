import type {BuildingTools} from './cultural-builders';
import {turned} from './flat-block-kit';
import {opening, outline, solidBox, strokeLetters, type Col, type Front, type Hole, type P2} from './masonry-front-kit';
import source from './metis-montessori-mauritskade-footprints.json';

/**
 * Metis Montessori Lyceum, Mauritskade 58 (1904, built as the city's third higher burgher school): red-brown brick on a grey stone
 * plinth, five gabled pavilions and a bevelled entrance corner. The canal, corner, west and south fronts are measured on panoramas laid
 * flat on them (January and December 2021, March 2022, October 2024); the east end on oblique ones (January 2023, June 2025), roofs on
 * the national height scan. The yard is on no photo: its windows are inferred.
 *
 * Axes: `u` eastwards along the canal front, `v` northwards towards the canal, y = 0 is the pavement at the corner.
 */
const C = {brick: 'brick', stone: 'stone', plinth: 'sandstone', white: 'white', glass: 'glass', dark: 'dark', slate: 'slate', lead: 'concrete', awning: 'ochre', red: 'red', sign: 'gold'} as const;
/** Foot and head of the three rows of windows. */
const ROWS: [number, number][] = [[2.75, 5.8], [7.5, 10.5], [12.2, 15.15]], EAVE = 17.3, RIDGE = 21.3, BACK = 15.4;
type V3 = [number, number, number];
/** A window: middle, width, row; `blind` ones are bricked up, `awn` ones carry a rolled-up sunshade. */
type Win = {t: number; w: number; r: number; blind?: boolean; awn?: boolean};

export function buildMetisMontessoriMauritskade(_w: number, _d: number, tools: BuildingTools) {
  const {wall, sheet} = turned(tools, source.anchorRD, [123051, 486096.2], -18);
  const hole = ({t, w, r}: Win, dy = 0): Hole => ({t, w, y0: ROWS[r][0] + dy, y1: ROWS[r][1] + dy, rise: 0.17 * w, seg: 6});
  /** White window under a low arch; a wide one has a broad middle between two narrow lights. */
  const window = (f: Front, h: Hole, o = 0) => {
    const wide = h.w > 1.9, tr = h.y0 + (h.y1 - h.y0) * 0.62;
    f.glaze(h, {frame: C.white, glass: C.glass, depth: 0.22, bar: 0.1, lights: wide ? 1 : 2, transoms: [tr], rail: true}, o);
    if (wide) for (const g of [-1, 1]) f.box(h.t + g * h.w * 0.27 - 0.06, h.t + g * h.w * 0.27 + 0.06, h.y0 + 0.08, h.y1 - 0.12, o - 0.16, o - 0.1, C.white);
  };
  const sunshade = (f: Front, h: Hole, o = 0) => { const a = h.t - h.w / 2 - 0.2, z = h.t + h.w / 2 + 0.2, y = h.y1 + 0.12; f.box(a, z, y, y + 0.24, o, o + 0.34, C.awning); for (const t of [a, z - 0.12]) f.box(t, t + 0.12, y - 1.25, y, o, o + 0.13, C.awning); };
  /** One stretch of front from the plinth to the eaves, with its windows, stone bands and sills. */
  const stretch = (f: Front, t0: number, t1: number, wins: Win[], o = 0, extra: Hole[] = [], top = EAVE) => {
    const hs = wins.filter(w => !w.blind).map(w => hole(w));
    f.wall([[t0, 0], [t1, 0], [t1, top], [t0, top]], [...hs, ...extra], C.brick, o, 0.22); hs.forEach(h => window(f, h, o)); wins.forEach(w => { if (w.awn) sunshade(f, hole(w), o); if (w.blind) f.surround(hole(w), C.brick, 0.1, 0.06, o); });
    f.box(t0, t1, 0, 1.72, o, o + 0.12, C.plinth); f.box(t0, t1, 1.72, 1.84, o, o + 0.17, C.stone);
    for (const r of [0, 1, 2]) {
      const row = wins.filter(w => w.r === r).sort((a, b) => a.t - b.t), y = ROWS[r][1] - 0.62, cuts = [t0, ...row.flatMap(w => [w.t - w.w / 2 - 0.1, w.t + w.w / 2 + 0.1]), t1];
      for (let i = 0; i < cuts.length; i += 2) if (cuts[i + 1] - cuts[i] > 0.12) f.box(cuts[i], cuts[i + 1], y, y + 0.28, o, o + 0.05, C.stone);
      if (row.length) f.box(Math.max(t0, row[0].t - row[0].w / 2 - 0.35), Math.min(t1, row[row.length - 1].t + row[row.length - 1].w / 2 + 0.35), ROWS[r][0] - 0.2, ROWS[r][0] - 0.05, o, o + 0.12, C.lead);
    }
  };
  const bays = (ts: number[], w: number, rows = [0, 1, 2], more: Partial<Win> = {}): Win[] => rows.flatMap(r => ts.map(t => ({t, w, r, ...more})));
  const cellar = (f: Front, ts: number[], o = 0) => { for (const t of ts) { f.box(t - 0.5, t + 0.5, 0.45, 1.25, o + 0.12, o + 0.16, C.white); f.box(t - 0.4, t + 0.4, 0.55, 1.15, o + 0.16, o + 0.2, C.dark); } };
  /** Brick corbels under a white gutter. */
  const eave = (f: Front, t0: number, t1: number, o = 0) => { f.dentils(t0, t1, EAVE - 1.05, EAVE - 0.62, 0.75, 0.42, 0.14, C.brick, o); f.box(t0, t1, EAVE - 0.62, EAVE - 0.4, o, o + 0.18, C.brick); solidBox(f, t0, t1, EAVE - 0.38, EAVE, o - 0.5, o + 0.5, C.white); };
  const pipe = (f: Front, t: number) => f.box(t - 0.07, t + 0.07, 0.3, EAVE - 0.4, 0, 0.24, C.lead);

  /** The gable of a pavilion: shoulders with posts, slopes, a step and a short neck with a stone knob. */
  const crown = (f: Front, c: number, h: number, o: number) => {
    const k = h / 3.85, side: P2[] = [[h, EAVE - 0.1], [h, 17.9], [3.2 * k, 17.9], [1.9 * k, 19.9], [1.9 * k, 20.5], [1.35 * k, 20.5], [0.75 * k, 21.1], [0.5 * k, 21.9]];
    const ring: P2[] = [...side.map(([t, y]): P2 => [c + t, y]), ...[...side].reverse().map(([t, y]): P2 => [c - t, y])], arch: Hole = {t: c, w: 2.3, y0: 17.35, y1: 18.95, rise: 1.15, seg: 10};
    f.slab(ring, o - 0.4, o, C.brick, [outline(arch)]); f.tris([[c - h, EAVE - 0.1], [c, 21.9], [c + h, EAVE - 0.1]].map(([t, y]) => [t, y, o - 0.4]), C.brick);
    f.glaze(arch, {frame: C.white, glass: C.glass, depth: 0.22, bar: 0.1, lights: 4, transoms: [18.05], rail: true}, o); f.box(c - 1.35, c + 1.35, 17.1, 17.3, o, o + 0.14, C.lead);
    for (const g of [-1, 1]) {
      solidBox(f, c + g * (h - 0.35) - 0.38, c + g * (h - 0.35) + 0.38, 16.6, 18.7, o - 0.4, o + 0.16, C.brick); solidBox(f, c + g * (h - 0.35) - 0.46, c + g * (h - 0.35) + 0.46, 18.7, 18.95, o - 0.48, o + 0.24, C.stone); solidBox(f, c + g * (h - 0.35) - 0.25, c + g * (h - 0.35) + 0.25, 18.95, 19.4, o - 0.36, o + 0.1, C.stone);
      const s: P2[] = [[c + g * 3.25 * k, 17.95], [c + g * 1.95 * k, 19.95], [c + g * 1.95 * k, 20.15], [c + g * 3.45 * k, 17.95]]; f.prism(g > 0 ? s.reverse() : s, o - 0.45, o + 0.08, C.lead); solidBox(f, c + g * 1.62 * k - 0.36, c + g * 1.62 * k + 0.36, 20.5, 20.66, o - 0.46, o + 0.1, C.lead); f.box(c + g * 1.55 * k - 0.2, c + g * 1.55 * k + 0.2, 19.95, 20.35, o, o + 0.06, C.stone);
    }
    solidBox(f, c - 0.62, c + 0.62, 21.9, 22.1, o - 0.5, o + 0.12, C.stone); solidBox(f, c - 0.36, c + 0.36, 22.1, 22.95, o - 0.42, o + 0.02, C.stone); solidBox(f, c - 0.2, c + 0.2, 22.95, 23.2, o - 0.3, o - 0.1, C.stone);
  };
  /** A pavilion: it stands a little forward, three narrow windows a storey, a stone sill board on corbels and its gable. */
  const pavilion = (f: Front, t0: number, t1: number, awn = false) => {
    const o = 0.2, c = (t0 + t1) / 2; stretch(f, t0, t1, bays([c - 1.87, c, c + 1.87], 1.4, [0, 1, 2], {awn}), o); cellar(f, [c], o);
    for (const t of [t0, t1]) solidBox(f, t === t0 ? t : t - 0.04, t === t0 ? t + 0.04 : t, 0, EAVE - 0.1, -0.05, o - 0.002, C.brick);
    f.box(c - 2.8, c + 2.8, 6.45, 7, o, o + 0.1, C.brick); f.dentils(c - 3, c + 3, 15.85, 16.25, 0.75, 0.42, 0.16, C.brick, o); f.box(c - 3.1, c + 3.1, 16.25, 16.45, o, o + 0.2, C.brick);
    for (const g of [-1, 1]) f.box(c + g * (t1 - t0) / 2 - g * 0.36 - 0.36, c + g * (t1 - t0) / 2 - g * 0.36 + 0.36, 1.84, 16.6, o, o + 0.1, C.brick);
    f.box(c - 0.35, c + 0.35, 11.2, 11.75, o, o + 0.1, C.red); crown(f, c, (t1 - t0) / 2, o);
    return c;
  };

  // ==== Fronts, each from the viewer's left
  const north = wall([33.7, 0], [0.4, 0]), west = wall([-6.75, -7.9], [-3.1, -45]), south = wall([-3.1, -45], [15, -43]), east = wall([33.6, -17.7], [33.6, 0]);
  const nc = [pavilion(north, 0, 7.8), pavilion(north, 22.1, 29.8)]; stretch(north, 7.8, 22.1, bays([10, 13.25, 16.5, 19.8], 2.25)); stretch(north, 29.8, north.len, bays([31.3], 1.4)); cellar(north, [10, 13.25, 16.5, 19.8, 31.5]);
  const wc = [pavilion(west, 3.6, 11.35, true), pavilion(west, 29.6, west.len, true)]; stretch(west, 0, 3.6, bays([1.65], 1.4)); stretch(west, 11.35, 29.6, bays([13.55, 17, 20.5, 23.95, 27.4], 2.25, [0, 1, 2], {awn: true})); cellar(west, [1.65, 13.55, 17, 20.5, 23.95, 27.4]);
  for (const [f, t0, t1] of [[north, 7.8, 22.1], [north, 29.8, north.len], [west, 0, 3.6], [west, 11.35, 29.6]] as const) { eave(f, t0, t1); pipe(f, t0 + 0.2); }
  strokeLetters(north, 'METIS MONTESSORI LYCEUM', 15, 6.4, 0.05, 0.66, C.white, 12.4, 0.07, 0.05); strokeLetters(west, 'METIS MONTESSORI LYCEUM', 20.5, 6.4, 0.05, 0.66, C.white, 12.9, 0.07, 0.05);
  // south front: a door up a few steps, two bricked-up windows, a small gable
  const S = [2.2, 5.5, 8.75, 12.05, 15.35], small: Hole = {t: 8.75, w: 2.35, y0: 1.95, y1: 5.8, rise: 0.4, seg: 6};
  stretch(south, 0, south.len, [...bays([S[0], S[1], S[3], S[4]], 2.35, [0, 1], {awn: true}), ...bays([S[2]], 2.35, [1], {awn: true}), ...bays([S[2]], 2.35, [2]), ...bays([S[3], S[4]], 2.35, [2], {awn: true}), ...bays([S[0], S[1]], 2.35, [2], {blind: true})], 0, [small]);
  south.glaze(small, {frame: C.white, glass: C.glass, depth: 0.22, bar: 0.1, lights: 1, transoms: [4.45], rail: true}); south.box(8.25, 9.25, 1.95, 4.4, -0.18, -0.1, C.dark); for (const g of [-1, 1]) { south.box(8.75 + g * 0.58 - 0.07, 8.75 + g * 0.58 + 0.07, 1.95, 5.5, -0.17, -0.08, C.white); south.box(8.75 + g * 0.87 - 0.22, 8.75 + g * 0.87 + 0.22, 1.95, 2.9, -0.18, -0.12, C.white); }
  for (let i = 0; i < 7; i++) solidBox(south, 8, 9.5, 0, 1.9 - i * 0.27, 0.05, 0.5 + i * 0.28, C.stone); for (const t of [7.95, 9.55]) { south.box(t - 0.03, t + 0.03, 0.9, 2.95, 1.2, 1.26, C.lead); south.box(t - 0.03, t + 0.03, 2.88, 2.95, 0.12, 1.26, C.lead); }
  cellar(south, [2.2, 5.5, 12.05, 15.35]); eave(south, -0.3, 6.6); eave(south, 10.9, south.len + 0.2); pipe(south, 17.3);
  /** The little gable of the south and east fronts. */
  const lesser = (f: Front, c: number) => {
    const ring: P2[] = [[c + 2.1, 16.7], [c + 2.1, 17.7], [c + 1.5, 18.2], [c + 0.45, 20.3], [c - 0.45, 20.3], [c - 1.5, 18.2], [c - 2.1, 17.7], [c - 2.1, 16.7]], arch: Hole = {t: c, w: 1.7, y0: 17.4, y1: 18.8, rise: 0.85, seg: 10};
    f.slab(ring, -0.35, 0.12, C.brick, [outline(arch)]); f.tris([[c - 2.1, 16.7], [c, 20.3], [c + 2.1, 16.7]].map(([t, y]) => [t, y, -0.35]), C.brick); f.glaze(arch, {frame: C.white, glass: C.glass, depth: 0.2, bar: 0.09, lights: 4, transoms: [18.05], rail: true}, 0.12); f.box(c - 1, c + 1, 17.18, 17.35, 0.12, 0.24, C.stone);
    for (const g of [-1, 1]) { const s: P2[] = [[c + g * 1.5, 18.25], [c + g * 0.45, 20.35], [c + g * 0.45, 20.55], [c + g * 1.7, 18.25]]; f.prism(g > 0 ? s.reverse() : s, -0.4, 0.2, C.lead); } solidBox(f, c - 0.5, c + 0.5, 20.3, 20.5, -0.42, 0.22, C.stone); solidBox(f, c - 0.24, c + 0.24, 20.5, 21.1, -0.3, 0.06, C.stone);
  };
  lesser(south, 8.75);
  const F = [2.2, 5.5, 8.8, 12.1, 15.5]; stretch(east, 0, east.len, [...bays(F, 2.1, [0, 2]), ...bays([F[0], F[1], F[3], F[4]], 2.1, [1], {blind: true}), ...bays([F[2]], 2.1, [1])]); cellar(east, F); eave(east, -0.2, 6.7); eave(east, 10.9, east.len); lesser(east, 8.8); pipe(east, 17.2);

  // ==== The entrance corner: a wide porch, over it a three-sided bay under a curved gable
  const A: P2 = [0.4, 0], B: P2 = [-6.75, -7.9], corner = wall(A, B), K = corner.len / 2; stretch(corner, 0, corner.len, []); eave(corner, 0, 1.4); eave(corner, corner.len - 1.4, corner.len);
  const po = 1.5, porch: Hole = {t: K, w: 4.3, y0: 0.05, y1: 6.45, rise: 1.45, seg: 12}, block: P2[] = [[K - 3.5, 0], [K + 3.5, 0], [K + 3.5, 5.9], [K + 2.5, 7.3], [K - 2.5, 7.3], [K - 3.5, 5.9]];
  corner.slab(block, 0, po, C.brick, [outline(porch)]); corner.hood(porch, C.stone, 0.4, 0.12, 0, po); for (const g of [-1, 1]) { const a = Math.min(K + g * 0.96, K + g * 2.15), z = Math.max(K + g * 0.96, K + g * 2.15); solidBox(corner, a, z, 0, 1.75, po - 0.4, po - 0.17, C.plinth); solidBox(corner, a, z, 1.75, 2.95, po - 0.4, po - 0.21, C.brick); solidBox(corner, a, z, 2.95, 3.08, po - 0.4, po - 0.06, C.lead); }
  corner.face(outline(porch), [], po - 0.35, C.dark); for (const [a, z] of [[K - 3.5, K - 2.15], [K + 2.15, K + 3.5]]) { corner.box(a, z, 0, 1.72, po, po + 0.12, C.plinth); for (const y of [2.1, 3.1, 4.1]) corner.box(a < K ? z - 0.45 : a, a < K ? z : a + 0.45, y, y + 0.5, po, po + 0.08, C.stone); }
  for (const g of [-1, 1]) { corner.box(K + g * 1.05 - 0.13, K + g * 1.05 + 0.13, 0.05, 6.3, po - 0.35, po - 0.12, C.stone); corner.box(K + g * 1.64 - 0.44, K + g * 1.64 + 0.44, 4.75, 5.55, po - 0.35, po - 0.28, C.glass); corner.box(K + g * 1.64 - 0.46, K + g * 1.64 + 0.46, 3.1, 4.36, po - 0.35, po - 0.28, C.glass); const s: P2[] = [[K + g * 3.6, 5.9], [K + g * 2.5, 7.45], [K + g * 2.5, 7.65], [K + g * 3.8, 5.9]]; corner.prism(g > 0 ? s.reverse() : s, 0, po + 0.1, C.stone); }
  corner.box(K - 2.1, K + 2.1, 4.38, 4.66, po - 0.35, po - 0.14, C.stone); corner.box(K - 0.88, K + 0.88, 4.72, 6.1, po - 0.3, po - 0.2, C.sign); strokeLetters(corner, 'HOOGERE', K, 5.62, po - 0.17, 0.24, C.dark, 1.4, 0.09); strokeLetters(corner, 'BURGERSCHOOL', K, 5.2, po - 0.17, 0.24, C.dark, 1.55, 0.09); corner.box(K - 0.9, K + 0.9, 0.05, 3.5, po - 0.35, po - 0.3, C.dark); corner.box(K - 0.9, K + 0.9, 3.5, 3.6, po - 0.35, po - 0.24, C.stone);
  const at2 = (t: number, o: number): P2 => { const l = corner.len, d: P2 = [(B[0] - A[0]) / l, (B[1] - A[1]) / l]; return [A[0] + d[0] * t + d[1] * o, A[1] + d[1] * t - d[0] * o]; };
  const bay: P2[] = [at2(K - 3.1, 0), at2(K - 1.75, 1.45), at2(K + 1.75, 1.45), at2(K + 3.1, 0)], CAP = 17.2;
  bay.slice(0, -1).forEach((p, i) => {
    const f = wall(p, bay[i + 1]), m = f.len / 2, wins: Hole[] = i === 1 ? [{t: m, w: 2.3, y0: 7.75, y1: 10.75, rise: 0.4, seg: 6}, {t: m - 0.66, w: 0.98, y0: 12.4, y1: 14.35, rise: 0.17, seg: 5}, {t: m + 0.66, w: 0.98, y0: 12.4, y1: 14.35, rise: 0.17, seg: 5}] : [{t: m, w: 0.72, y0: 7.75, y1: 10.6, rise: 0.15, seg: 5}, {t: m, w: 0.72, y0: 12.4, y1: 14.35, rise: 0.15, seg: 5}];
    f.wall([[0, 7], [f.len, 7], [f.len, CAP], [0, CAP]], wins, C.brick, 0, 0.22);
    wins.forEach(h => { f.glaze(h, {frame: C.white, glass: C.glass, depth: 0.22, bar: 0.09, lights: i === 1 ? 2 : 1, transoms: [h.y0 + (h.y1 - h.y0) * 0.6], rail: true}); f.box(h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, h.y0 - 0.18, h.y0 - 0.05, 0, 0.1, C.lead); });
    for (const y of [11.9, 14.9]) f.box(0, f.len, y, y + 0.2, 0, 0.06, C.stone); f.dentils(0.05, f.len - 0.05, 15.4, 15.75, 0.5, 0.3, 0.12, C.brick); if (i !== 1) solidBox(f, i ? 0 : 0.3, i ? f.len - 0.3 : f.len, CAP - 0.3, CAP, -0.15, 0.4, C.white);
    if (i === 1) {
      const top = Array.from({length: 11}, (_, k): P2 => { const x = -1 + k / 5; return [m + x * f.len / 2, 17.2 + 1.35 * Math.cos(x * Math.PI / 2) ** 0.8]; }); f.prism([[0, 16.9], [f.len, 16.9], ...[...top].reverse()], -0.3, 0.02, C.brick);
      f.prism([...top.map(([t, y]): P2 => [t, y - 0.02]), ...[...top].reverse().map(([t, y]): P2 => [t, y + 0.26])].reverse(), -0.35, 0.42, C.white); const d = Array.from({length: 16}, (_, k): P2 => [m + 0.62 * Math.cos(k * Math.PI / 8), 16.95 + 0.62 * Math.sin(k * Math.PI / 8)]); f.slab(d, 0.02, 0.09, C.sign);
      f.box(m - 0.35, m + 0.35, 11.3, 11.8, 0, 0.08, C.red); sheet([at2(K - 2.9, 0.05), at2(K - 1.65, 1.3), at2(K + 1.65, 1.3), at2(K + 2.9, 0.05)].map(([u, v]): V3 => [u, v, CAP + 0.08]), C.lead, 0.1);
    }
  });
  // the tall gable behind the bay
  const big: P2[] = [[4.4, 17.1], [4.4, 17.9], [2.3, 19.9], [2.3, 20.6], [1.4, 20.6], [0.75, 21.4], [0.55, 22]], gr: P2[] = [...big.map(([t, y]): P2 => [K + t, y]), ...Array.from({length: 7}, (_, k): P2 => { const a = -0.35 + k * (Math.PI + 0.7) / 6; return [K + 0.62 * Math.cos(a), 22.4 + 0.62 * Math.sin(a)]; }), ...[...big].reverse().map(([t, y]): P2 => [K - t, y])];
  corner.prism(gr, -0.4, 0.05, C.brick); solidBox(corner, K - 1.35, K + 1.35, 19.4, 20.2, -0.2, 0.2, C.stone);
  for (const g of [-1, 1]) { const s: P2[] = [[K + g * 4.4, 17.95], [K + g * 2.3, 19.95], [K + g * 2.3, 20.15], [K + g * 4.6, 17.95]]; corner.prism(g > 0 ? s.reverse() : s, -0.45, 0.14, C.lead); solidBox(corner, K + g * 4.4 - 0.4, K + g * 4.4 + 0.4, 16.7, 18.9, -0.4, 0.3, C.brick); solidBox(corner, K + g * 4.4 - 0.48, K + g * 4.4 + 0.48, 18.9, 19.15, -0.48, 0.38, C.stone); }

  // ==== Yard: a lower corridor round the inside of the three wings
  const yard: P2[] = [[33.6, -17.7], [26.5, -17.7], [26.5, -15.2], [20.8, -15.2], [19.3, -13.6], [19.3, -10.3], [10, -10.3], [10.3, -13.9], [7.5, -16.7], [4.1, -16.4], [5.3, -27.7], [9.6, -27.4], [11.6, -29], [12.1, -34.8], [14.1, -34.6], [15, -43]];
  yard.slice(0, -1).forEach((p, i) => {
    const q = yard[i + 1], f = wall(q, p), top = i % (yard.length - 2) ? BACK : EAVE - 0.16, n = Math.floor(f.len / 2.9), hs = Array.from({length: n}, (_, k) => (k + 0.5) * f.len / n).flatMap(t => ROWS.map(([y0, y1]): Hole => ({t, w: 1.4, y0, y1: Math.min(y1, 14.6), rise: 0.2, seg: 4})));
    f.wall([[0, 0], [f.len, 0], [f.len, top], [0, top]], hs, C.brick, 0, 0.2); for (const h of hs) f.glaze(h, {frame: C.white, glass: C.glass, depth: 0.2, bar: 0.1, lights: 2, transoms: [h.y0 + (h.y1 - h.y0) * 0.62], rail: true});
  });
  const part = (...p: P2[]) => sheet(p.map(([u, v]): V3 => [u, v, BACK + 0.15]), C.lead, 0.15); part([33.5, -17.6], [26.6, -17.6], [26.5, -15.2], [20.8, -15.2], [19.3, -13.6], [19.3, -5], [33.5, -5]); part([19.3, -10.3], [10, -10.3], [0, -10.3], [0, -5], [19.3, -5]); part([10, -10.3], [10.3, -13.9], [7.5, -16.7], [4.1, -16.4], [0, -16.4], [0, -10.3]);
  part([4.1, -16.4], [5.3, -27.7], [0, -27.7], [0, -16.4]); part([5.3, -27.7], [9.6, -27.4], [11.6, -29], [12.1, -34.8], [0, -34.8], [0, -27.7]); part([13.95, -34.7], [14.85, -42.9], [0, -42.9], [0, -34.8], [12.1, -34.8]);

  // ==== Roofs: slates up to a ridge near the front, a shorter slope behind it and a low wall down to the corridor
  const range = (p: P2, q: P2, h0: number, h1: number, deep = 7) => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), d: P2 = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], X = (t: number, i: number, y: number): V3 => [p[0] + d[0] * t - d[1] * i, p[1] + d[1] * t + d[0] * i, y];
    const fa = X(h0 ? 0.5 : 0, 0.45, EAVE - 0.04), fb = X(l - (h1 ? 0.5 : 0), 0.45, EAVE - 0.04), ra = X(h0, 3.7, RIDGE), rb = X(l - h1, 3.7, RIDGE), ba = X(h0 ? 0.5 : 0, deep, 18.7), bb = X(l - (h1 ? 0.5 : 0), deep, 18.7);
    sheet([fa, fb, rb, ra], C.slate, 0.12); sheet([ra, rb, bb, ba], C.slate, 0.12);
    if (h0) sheet([fa, ra, ba], C.slate, 0.12); if (h1) sheet([fb, rb, bb], C.slate, 0.12);
    const bw = wall([bb[0], bb[1]], [ba[0], ba[1]]); solidBox(bw, 0.06, bw.len - 0.06, BACK - 0.1, 18.62, -0.2, 0.06, C.brick);
  };
  range([33.7, 0], [-1, 0], 3.7, 0, 7); range([33.6, -17.7], [33.6, 0], 3, 3.7, 7.5); range([-6.9, -6], [-3.1, -45], 0, 3.7, 7.5); range([-3.1, -45], [15, -43], 3.7, 3.7, 7.5);
  const tip: V3 = [0.6, -5.4, 23]; sheet([[0.1, -0.35, 17.27], [-6.45, -7.6, 17.27], tip], C.slate, 0.12); sheet([[0.4, 0, 17.3], tip, [5, -3.7, RIDGE]], C.slate, 0.12); sheet([[-6.75, -7.9, 17.3], [-2.2, -11.5, RIDGE], tip], C.slate, 0.12); sheet([[5, -3.7, RIDGE], tip, [5, -7, 18.7]], C.slate, 0.12); sheet([[-2.2, -11.5, RIDGE], [1.3, -11.2, 18.7], tip], C.slate, 0.12); sheet([[5, -7, 18.7], [1.3, -11.2, 18.7], tip], C.slate, 0.12);
  solidBox(wall([1.3, -11.2], [5, -7]), 0.1, 5.4, BACK - 0.1, 18.58, -0.2, 0.06, C.brick);
  /** Small roofs running back from the gables. */
  const behind = (f: Front, c: number, h: number, y0: number, y1: number, deep: number) => { for (const g of [-1, 1]) { const s: P2[] = [[c + g * h, y0], [c, y1], [c, y1 - 0.14], [c + g * h, y0 - 0.14]]; f.prism(g < 0 ? s.reverse() : s, -deep, -0.36, C.slate); } };
  for (const c of nc) behind(north, c, 3.3, 17.6, 20.9, 3.6); for (const c of wc) behind(west, c, 3.3, 17.6, 20.9, 3.6); behind(south, 8.75, 1.9, 17.6, 19.9, 2.6); behind(east, 8.8, 1.9, 17.6, 19.9, 2.6);
  const chimney = (u: number, v: number, y0: number, y1: number, w = 0.9) => { const f = wall([u - w / 2, v], [u + w / 2, v]); solidBox(f, 0, w, y0, y1, -w, 0, C.brick); solidBox(f, -0.12, w + 0.12, y1, y1 + 0.2, -w - 0.12, 0.12, C.stone); solidBox(f, 0.12, w - 0.12, y1 + 0.2, y1 + 0.55, -w + 0.12, -0.12, C.dark); };
  chimney(14.1, -42.4, 17, 22.4, 1); chimney(7, -38.5, 19, 22.6); chimney(26, -6.8, 17, 22.8); chimney(12, -6.4, 17, 22.4); chimney(1.4, -22, 17, 22.4); chimney(2.6, -33, 17, 22.4);
}
