import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, retailBay, longBand, roofSlope, stripDormer, type Front, type P2, type Win, type Zone} from './hand-block-kit';
import {Bow, Front as Wall, outline, rect, round, roof, type Hole} from './masonry-front-kit';
import {clipSlab, houseShells, isParty, type HouseShell} from './canal-ensemble-kit';
import {frontOnLine} from './herengracht-174-184-builder';
import source from './raadhuisstraat-38-50-footprints.json';

/** An open retail bay from s0 to s1 (live retail, 2D sweep 2026-12-17): one void per shop opening; stone piers, sills and
 *  doors stay. */
const shopBay = (s0: number, s1: number, top: number): Win => retailBay((s0 + s1) / 2, s1 - s0, [0.1, top]);

/**
 * Raadhuisstraat 38-50 (4 BAG panden; anchored at BAG 0363100012169579, nos. 46-50), the north side of the Raadhuisstraat
 * between the Herengracht corner block (herengracht-174-184) and the Keizersgracht (monument ensembles pilot, lane
 * mon-herengracht-178-20261209). Order checked against BAG, west to east: 46-50 (pand 0), 44 (1), 42 (2), 38-40 (3).
 *
 * Fronts read off metric rectifications of Gemeente Amsterdam panoramas (CC BY 4.0) on the measured front lines: January 2019 and 2020,
 * December 2024 and, for the shopfronts, June 2025. The three western fronts are hand-placed with masonry-front-kit (one `Wall` per
 * front, curved bays as `Bow`s); 38-40 stays a hand block. `t` runs from each front's west end.
 *  - 46-50, 't Binnenhuis (Kropholler and Staal 1906-07, rijksmonument 518375): brown brick; lower corner bays standing 0.45 m
 *    before the middle, with round stone porches; two pointed brick gables with shoulders and an apex block; sashes grouped
 *    narrow-wide-narrow under stone corner blocks; the tile tableau; three arched shop windows with stone foot blocks;
 *  - 44 (Caron, gemeentelijk monument 203046): cream stone; a shopfront standing in a wide porch; three sashes behind two big
 *    consoles; a shallow round bay over the second floor with a balconette; a balcony on top before a columned loggia; three tall
 *    French windows;
 *  - 42 (Duncker 1910, gemeentelijk monument 203045): white-painted brick; two slim round bays from the pavement to small hoods; a basket-arched
 *    shop window between them; a round centre bay over two storeys with an iron balcony; a parapet with two finials;
 *  - 38-40 (Ouendag, 1930s, gemeentelijk monument 203044): grey-brown brick over a stone ground floor of shops, two
 *    storeys of white sashes, a wide white gutter under a tiled saddle with dormers, a taller west travee with a white
 *    three-cornered bay; east of it the low shop in the garden wall of Herengracht 182.
 * Roofs: one per house from its BAG lot (`houseShells`) for 46-50, 44 and 42; 38-40 keeps its 3DBAG saddle, hip and the
 * flat garden-wall shop, a clean three-part roof that matches the photo (the one-saddle shell would roof the garden shop).
 */
const C = {
  brick: 'brick',
  stone: 'stone',
  r44: 'ochre',
  r42: 'copper',
  dbrick: 'greyBrick',
  base: 'concrete',
  frame: 'frame',
  dark: 'dark',
  iron: 'bronze',
  tableau: 'green',
  letter: 'gold',
  tile: 'pink',
  flatRoof: 'slate',
  /** sign red and mahogany doors */ red: 'red',
  /** the blue-grey sills, labels, dado and doors of 42 */ trim: 'blue',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};
const line = (a: P2, b: P2): {a: P2; b: P2; n: P2} => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return {a, b, n: [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]}; };
const SASH = (cols = 2, rows = 2, frame: Col = C.frame): OpenOpts => ({depth: 0.18, edge: 0.07, bar: 0.045, frame, cols, rows});
const DOOR = (back: Col = C.dark): OpenOpts => ({depth: 0.26, edge: 0.07, bar: 0.05, frame: C.frame, back});
const cells = (ss: number[], w: number, ys: [number, number][], o: OpenOpts): Win[] => ys.flatMap(y => ss.map(s => ({s, w, y, o})));
const hole = (t: number, w: number, y0: number, y1: number, rise = 0): Hole => ({t, w, y0, y1, rise});

/** What a window is drawn on: a flat front or a curved bay. */
type Face = Pick<Wall, 'patch'>;
type SashOpts = {
  frame?: Col; glass?: Col; depth?: number; /** depth of the plane the wall stands on */ o?: number; edge?: number;
  /** height of the meeting rail or transom, its thickness */ split?: number; rail?: number;
  /** panes across and up, above and below the split */ upper?: [number, number]; lower?: [number, number];
};
/** A rectangular window in a cut hole: glass, a frame round it, a meeting rail, glazing bars above and below it. */
function sash(F: Face, h: Hole, g: SashOpts = {}) {
  const {frame = C.frame, glass = 'glass', depth = 0.18, o = 0, edge = 0.075, split, rail = 0.08, upper = [1, 1], lower = [1, 1]} = g;
  const a = h.t - h.w / 2, b = h.t + h.w / 2, z = o - depth, zf = z + 0.055, zb = z + 0.05;
  F.patch(a, b, h.y0, h.y1, z, glass);
  F.patch(a, a + edge, h.y0, h.y1, zf, frame); F.patch(b - edge, b, h.y0, h.y1, zf, frame);
  F.patch(a + edge, b - edge, h.y0, h.y0 + edge * 1.3, zf, frame); F.patch(a + edge, b - edge, h.y1 - edge, h.y1, zf, frame);
  const bars = (y0: number, y1: number, [nx, ny]: [number, number]) => {
    for (let i = 1; i < nx; i++) { const t = a + edge + (b - a - 2 * edge) * i / nx; F.patch(t - 0.018, t + 0.018, y0, y1, zb, frame); }
    for (let i = 1; i < ny; i++) { const y = y0 + (y1 - y0) * i / ny; F.patch(a + edge, b - edge, y - 0.018, y + 0.018, zb, frame); }
  };
  if (split === undefined) return bars(h.y0 + edge, h.y1 - edge, upper);
  F.patch(a + edge, b - edge, split - rail / 2, split + rail / 2, zf, frame);
  bars(split, h.y1 - edge, upper); bars(h.y0 + edge, split, lower);
}
/** A sill, label or string standing on a flat front. */
const ledge = (F: Wall, t: number, w: number, y0: number, y1: number, out: number, c: Col, o = 0) => F.box(t - w / 2, t + w / 2, y0, y1, o, o + out, c);
/** The rear face of a wall that stands free above the roofs. */
function back(F: Wall, ring: P2[], o: number, c: Col) {
  F.tris(T.ShapeUtils.triangulateShape(ring.map(p => new T.Vector2(...p)), []).flatMap(([i, j, k]) => [i, k, j].map(v => [ring[v][0], ring[v][1], o] as [number, number, number])), c);
}
/** Lettering on a front, its middle at t, `o` out. */
function sign(b: BuildingTools, F: Wall, text: string, t: number, y: number, o: number, px: number, c: Col, max: number) {
  const p = F.at(t, o); b.sign(text, p[0], y, p[1], px, c, max, Math.atan2(F.a[1] - F.e[1], F.e[0] - F.a[0]));
}
/** Straight iron railing before a flat front. */
function rails(F: Wall, t0: number, t1: number, y: number, h: number, out: number, pitch = 0.13) {
  F.box(t0, t1, y + h - 0.05, y + h, out, out + 0.05, C.iron); F.box(t0, t1, y + 0.04, y + 0.08, out, out + 0.05, C.iron);
  const n = Math.round((t1 - t0) / pitch);
  for (let i = 0; i <= n; i++) { const t = t0 + 0.015 + (t1 - t0 - 0.03) * i / n; F.box(t - 0.014, t + 0.014, y, y + h - 0.05, out + 0.012, out + 0.038, C.iron); }
}
/** A cast-iron panel: a frame with a ring and crossing bars, on a flat or curved face. */
function ironPanel(P: Face, t0: number, t1: number, y0: number, y1: number, o: number) {
  P.patch(t0, t1, y1 - 0.05, y1, o, C.iron); P.patch(t0, t1, y0, y0 + 0.05, o, C.iron);
  const n = Math.max(3, Math.round((t1 - t0) / 0.1)), m = (y0 + y1) / 2;
  for (let i = 0; i <= n; i++) { const t = t0 + 0.02 + (t1 - t0 - 0.04) * i / n; P.patch(t - 0.02, t + 0.02, y0 + 0.05, y1 - 0.05, o + 0.002, C.iron); }
  P.patch(t0, t1, m - 0.02, m + 0.02, o + 0.004, C.iron);
  for (let i = 0; i < n; i += 2) { const t = t0 + (t1 - t0) * (i + 0.5) / n; P.patch(t - 0.045, t + 0.045, m + 0.05, m + 0.16, o + 0.006, C.iron); P.patch(t - 0.045, t + 0.045, m - 0.16, m - 0.05, o + 0.006, C.iron); }
}
/** A panelled door leaf with a light in it, at the back of a hole. */
function leaf(F: Wall, t0: number, t1: number, y0: number, y1: number, o: number, c: Col, light: [number, number] | null = null, panel: Col = c) {
  F.box(t0, t1, y0, y1, o - 0.05, o, c);
  const w = t1 - t0;
  if (light) { F.patch(t0 + w * 0.2, t1 - w * 0.2, light[0], light[1], o + 0.05, 'glass'); for (const k of [0.2, 0.8]) F.box(t0 + w * k - 0.025, t0 + w * k + 0.025, light[0], light[1], o, o + 0.08, c); }
  const top = light ? light[0] - 0.12 : y1 - 0.15;
  for (const [a, b] of [[0.14, 0.47], [0.53, 0.86]]) F.box(t0 + w * a, t0 + w * b, y0 + 0.2, top, o, o + 0.05, panel);
}

// ---- 46-50, 't Binnenhuis ------------------------------------------------------------------------------------------------
function binnenhuis(b: BuildingTools, a: P2, e: P2) {
  const F = new Wall(b, a, e), L = F.len, B = C.brick, S = C.stone, M = -0.45, J0 = 2.27, J1 = 17.6;
  // the corner bays, on the street line, lower than the middle
  const TOP = 17.05;
  for (const [t0, t1, tw] of [[0, J0, 1.42], [J1, L, 18.6]] as [number, number, number][]) {
    const win = [[6.05, 8.45], [9.5, 11.95], [12.95, 15.1]].map(([y0, y1]) => hole(tw, 0.95, y0, y1)), small = hole(tw, 0.5, 4.05, 4.85), porch = round(tw - 0.08, 1.12, 0.22, 3.05);
    F.wall(rect(t0, t1, 0, TOP), [...win, small, porch], B, 0, 0.3);
    for (const h of win) {
      sash(F, h, {depth: 0.26, split: h.y1 - 0.85}); ledge(F, tw, 1.35, h.y0 - 0.13, h.y0, 0.1, S);
      for (const k of [-1, 1]) { ledge(F, tw + k * 0.63, 0.3, h.y1 - 0.12, h.y1 + 0.42, 0.05, S); ledge(F, tw + k * 0.72, 0.42, h.y1 - 0.12, h.y1 + 0.08, 0.052, S); }
    }
    sash(F, small, {depth: 0.26, upper: [2, 2]}); ledge(F, tw, 0.8, 3.93, 4.05, 0.1, S);
    for (const k of [-1, 1]) ledge(F, tw + k * 0.4, 0.28, 4.7, 5.15, 0.05, S);
    // the stone porch: a block standing out round the arch, a sill band over it, rounded imposts, a wooden door at the back
    const x0 = Math.max(t0 + 0.04, porch.t - 1.02), x1 = Math.min(t1 - 0.04, porch.t + 1.02);
    F.slab([[x0, 0], [porch.t - 0.56, 0], ...outline(porch).slice(2).reverse().map(p => p as P2), [porch.t + 0.56, 0], [x1, 0], [x1, 3.42], [x0, 3.42]], 0, 0.12, S);
    F.band(x0 - 0.02, x1 + 0.02, 3.42, 3.6, 0.2, S);
    for (const k of [-1, 1]) F.column(porch.t + k * 0.56, 0.06, 2.1, 2.42, 0.13, S, 8);
    F.box(porch.t - 0.56, porch.t + 0.56, 0, 0.27, -0.28, 0.14, S);
    F.face(rect(porch.t - 0.56, porch.t + 0.56, 0.22, 2.4), [], -0.24, C.red);
    { const lit = {...porch, y0: 2.4}; F.face(outline(lit), [], -0.24, 'glass'); F.face(outline(lit), [outline(round(porch.t, 0.94, 2.46, 2.97))], -0.19, C.red); }
    F.box(porch.t - 0.5, porch.t + 0.5, 2.36, 2.44, -0.24, -0.19, C.dark);
    F.box(porch.t - 0.16, porch.t + 0.16, 1.4, 1.95, -0.24, -0.2, C.dark);
    for (const x of [-0.38, -0.13, 0.13, 0.38]) F.box(porch.t + x - 0.015, porch.t + x + 0.015, 0.25, 2.34, -0.24, -0.215, C.dark);
    F.dentils(tw - 0.4, tw + 0.4, TOP - 0.55, TOP - 0.38, 0.27, 0.6, 0.05, C.dark);
    F.band(t0, t1, TOP - 0.08, TOP + 0.14, 0.1, S);
    F.box(t0 ? t1 - 0.45 : t0, t0 ? t1 : t0 + 0.45, TOP + 0.14, TOP + 0.4, -0.35, 0.1, S);
    F.box(t0, t1, TOP - 0.2, TOP + 0.13, -0.35, -0.02, B);
    // the return between the corner bay and the middle
    const r = t0 ? t0 : t1, lo = 0, hi = TOP + 0.1;
    if (t0) F.quad([r, lo, M - 0.05], [r, lo, 0], [r, hi, 0], [r, hi, M - 0.05], B); else F.quad([r, lo, 0], [r, lo, M - 0.05], [r, hi, M - 0.05], [r, hi, 0], B);
  }
  // the middle, set back: two gables over a parapet
  const ROW: [number, number][] = [[6.08, 8.45], [9.55, 11.95], [12.95, 15.2]], PAR = 18.15, SH = 18.85, AP = 21.75;
  const G = [{c: 4.45, a: J0, b: 6.86}, {c: 15.62, a: 13.2, b: J1}];
  const groups = [
    {t: [3.5, 4.48, 5.46], w: [0.44, 0.95, 0.44], ends: [2.95, 6.02]},
    {t: [7.7, 8.7, 10.02, 11.34, 12.34], w: [0.44, 1.05, 1.05, 1.05, 0.44], ends: [7.2, 12.85]},
    {t: [14.64, 15.62, 16.6], w: [0.44, 0.95, 0.44], ends: [14.1, 17.15]},
  ];
  const wins = groups.flatMap(g => ROW.flatMap(([y0, y1]) => g.t.map((t, i) => hole(t, g.w[i], y0, g.w[i] < 0.6 ? y1 - 0.22 : y1))));
  const top = G.map(g => hole(g.c, 0.95, 16.55, 17.6));
  const shops: Hole[] = [hole(4.57, 2.35, 0.3, 5.05, 0.5), hole(10.02, 5.0, 0.3, 5.15, 2.45), hole(15.47, 2.35, 0.3, 5.05, 0.5)];
  const gable = (g: {c: number; a: number; b: number}): P2[] => [[g.a, SH], [g.c - 1.62, SH], [g.c - 0.34, AP - 0.9], [g.c - 0.34, AP], [g.c + 0.34, AP], [g.c + 0.34, AP - 0.9], [g.c + 1.62, SH], [g.b, SH]];
  const sky = [...gable(G[0]), [G[0].b, PAR], [G[1].a, PAR], ...gable(G[1])] as P2[];
  const ring = sky.slice().reverse();
  F.wall([[J0, 0], [J1, 0], ...ring], [...wins, ...top, ...shops], B, M, 0.28);
  back(F, [[J0, 16.8], [J1, 16.8], ...ring], M - 0.4, B);
  for (const h of [...wins, ...top]) sash(F, h, {o: M, depth: 0.26, ...(h.y0 > 16 ? {upper: [2, 1]} : {split: h.y0 + 1.5})});
  for (const g of groups) for (const [y0, y1] of ROW) {
    F.band(g.ends[0], g.ends[1], y0 - 0.13, y0, 0.11, S, M);
    const edges = [g.ends[0] + 0.12, ...g.t.slice(1).map((t, i) => (t - g.w[i + 1] / 2 + g.t[i] + g.w[i] / 2) / 2), g.ends[1] - 0.12];
    edges.forEach((t, i) => { const out = i === 0 || i === edges.length - 1; ledge(F, t, out ? 0.36 : 0.28, y1 - (out ? 0.42 : 0.2), y1 + (out ? 0.02 : 0.42), 0.05, S, M); });
  }
  top.forEach(h => { ledge(F, h.t, 1.3, h.y0 - 0.12, h.y0, 0.1, S, M); for (const k of [-1, 1]) { ledge(F, h.t + k * 0.64, 0.3, h.y1 - 0.1, h.y1 + 0.4, 0.05, S, M); } });
  for (const g of G) {
    // stone copings over shoulders, slopes and apex; short stone teeth in the raking edges; the hoist beam
    F.box(g.a, g.c - 1.5, SH - 0.02, SH + 0.24, M - 0.42, M + 0.09, S); F.box(g.c + 1.5, g.b, SH - 0.02, SH + 0.24, M - 0.42, M + 0.09, S);
    for (const k of [-1, 1]) {
      const p: P2[] = [[g.c + k * 1.62, SH], [g.c + k * 0.34, AP - 0.9], [g.c + k * 0.34, AP - 0.58], [g.c + k * 1.85, SH + 0.02]];
      F.slab(k > 0 ? p.reverse() : p, M - 0.42, M + 0.09, S);
      for (const q of [0.25, 0.6]) { const t = g.c + k * (1.62 - 1.28 * q - 0.18); ledge(F, t, 0.4, SH + (AP - 0.9 - SH) * q - 0.12, SH + (AP - 0.9 - SH) * q + 0.06, 0.05, S, M); }
    }
    F.box(g.c - 0.42, g.c + 0.42, AP - 0.6, AP + 0.1, M - 0.45, M + 0.12, S);
    F.box(g.c - 0.08, g.c + 0.08, SH + 0.9, SH + 1.1, M, M + 1.1, C.dark);
    // back of the gable and its little roof, running back into the main slope
    const at = (t: number, y: number, o: number): [number, number, number] => { const q = F.at(t, o); return [q[0], y, q[1]]; };
    const deep = (y: number) => M - 0.1 - Math.max(0, (y - 16.9) / 1.196);
    for (const k of [-1, 1]) roof(b, [at(g.c, AP - 0.95, M - 0.05), at(g.c, AP - 0.95, deep(AP - 0.95)), at(g.c + k * 1.7, SH - 0.25, deep(SH - 0.25)), at(g.c + k * 1.7, SH - 0.25, M - 0.05)], C.tile);
  }
  // parapet of the centre: tableau, toothed frieze, coping
  F.box(G[0].b, G[1].a, PAR - 0.02, PAR + 0.18, M - 0.42, M + 0.14, S);
  F.dentils(G[0].b + 0.05, G[1].a - 0.05, PAR - 0.28, PAR - 0.04, 0.3, 0.55, 0.08, S, M);
  F.band(G[0].b, G[1].a, PAR - 0.36, PAR - 0.28, 0.05, S, M);
  F.box(6.98, 13.08, 16.75, 17.32, M, M + 0.035, C.letter); F.box(7.04, 13.02, 16.8, 17.27, M, M + 0.09, C.tableau);
  sign(b, F, 'T BINNENHUIS', 10.03, 16.86, M + 0.115, 0.045, C.red, 4.6);
  // downpipes with their hoppers
  for (const t of [6.55, 13.52]) { F.box(t - 0.06, t + 0.06, 0.2, 17.2, M + 0.03, M + 0.13, C.trim); F.box(t - 0.2, t + 0.2, 17.1, 17.55, M + 0.02, M + 0.24, C.trim); }
  // shop windows: dark steel frames, a transom, many panes above it; brick ring over the arch, stone blocks at the feet
  shops.forEach((h, i) => {
    const mid = i === 1, z = M - 0.24;
    F.glaze(h, {frame: C.dark, depth: 0.24, lights: mid ? 6 : 3, transoms: mid ? [2.85, 3.95] : [2.65, 3.75], bar: 0.07}, M);
    F.box(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y0 + 0.35, z, z + 0.1, C.dark);
    if (mid) { F.box(h.t - 2.4, h.t + 2.4, 2.78, 3.0, z, z + 0.11, C.dark); }
    F.hood(h, B, 0.34, 0.05, 0.02, M);
    for (const k of [-1, 1]) {
      const t = h.t + k * (h.w / 2 + (mid ? 0.42 : 0.3)); F.box(t - (mid ? 0.4 : 0.28), t + (mid ? 0.4 : 0.28), 0.62, 2.45, M, M + 0.05, S);
      if (!mid) ledge(F, h.t + k * (h.w / 2 + 0.28), 0.42, 4.55, 5.05, 0.06, S, M);
    }
  });
  for (const t of [7.35, 12.7]) { ledge(F, t, 0.52, 4.75, 5.3, 0.04, S, M); F.disc(t, 5.02, 0.17, M + 0.07, C.base, 10); }
  for (const [t0, t1] of [[J0, 3.39], [5.75, 7.52], [12.52, 14.29], [16.65, J1]]) F.band(t0, t1, 0, 0.62, 0.08, C.base, M);
  for (const h of shops) F.box(h.t - h.w / 2, h.t + h.w / 2, 0, 0.36, M - 0.27, M + 0.08, C.base);
}

// ---- 44 --------------------------------------------------------------------------------------------------------------------
function no44(b: BuildingTools, a: P2, e: P2) {
  const F = new Wall(b, a, e), L = F.len, W = C.r44, T3 = [1.62, 3.4, 5.18], TOP = 18.6;
  const first = T3.map(t => hole(t, 1.2, 4.72, 6.85)), top = T3.map(t => hole(t, 1.2, 14.8, 17.75));
  const porch = hole(3.38, 5.2, 0.02, 3.8), loggia = hole(3.4, 5.0, 11.2, 14.25), B0 = 0.62, B1 = 6.18, BB = 7.0, BT = 11.2;
  // wall in three lifts: the bay covers the middle one
  F.wall(rect(0, L, 0, BB), [porch, ...first], W, 0, 0.3);
  F.wall(rect(0, B0, BB, BT), [], W); F.wall(rect(B1, L, BB, BT), [], W);
  F.wall(rect(0, L, BT - 0.001, TOP), [{...loggia, y0: BT + 0.02}, ...top], W, 0, 0.28);
  // --- the porch with the shop in it (June 2025)
  F.face(outline(porch), [], -1.0, W); F.quad([0.78, 0.02, -1.0], [0.78, 0.02, -0.3], [5.98, 0.02, -0.3], [5.98, 0.02, -1.0], C.base);
  F.box(0.78, 0.8, 0.02, 3.8, -1.0, -0.25, W); F.box(5.96, 5.98, 0.02, 3.8, -1.0, -0.25, W); F.box(0.78, 5.98, 3.78, 3.8, -1.0, -0.25, W);
  leaf(F, 0.86, 1.62, 0.06, 2.55, -0.62, C.dark, [1.45, 2.4]); F.box(0.8, 1.7, 2.55, 2.68, -0.75, -0.56, C.frame);
  F.patch(0.86, 1.62, 2.68, 3.6, -0.62, 'glass'); F.box(0.8, 1.7, 3.6, 3.8, -0.75, -0.56, C.frame); F.box(0.8, 0.86, 0.06, 3.6, -0.75, -0.56, C.frame);
  F.box(5.16, 5.96, 2.5, 3.8, -0.98, -0.6, C.frame); F.patch(5.22, 5.9, 0.35, 2.5, -0.72, 'glass');
  for (const t of [5.16, 5.88]) F.box(t, t + 0.08, 0.06, 2.5, -0.98, -0.64, C.frame);
  F.box(5.24, 5.88, 0.06, 0.4, -0.9, -0.66, C.frame); F.box(5.24, 5.88, 1.1, 1.18, -0.9, -0.66, C.frame);
  const s0 = 1.72, s1 = 5.1, so = 0.04;
  F.box(s0 + 0.04, s1 - 0.04, 0.03, 0.5, -0.95, so - 0.02, C.dark); F.box(s0, s1, 0.5, 0.6, -0.95, so + 0.05, C.frame);
  F.patch(s0 + 0.06, s1 - 0.06, 0.6, 2.85, so - 0.03, 'glass');
  F.quad([s0 + 0.03, 0.6, -0.95], [s0 + 0.03, 0.6, so - 0.05], [s0 + 0.03, 2.85, so - 0.05], [s0 + 0.03, 2.85, -0.95], 'glass');
  F.quad([s1 - 0.03, 0.6, so - 0.05], [s1 - 0.03, 0.6, -0.95], [s1 - 0.03, 2.85, -0.95], [s1 - 0.03, 2.85, so - 0.05], 'glass');
  for (const t of [s0, s0 + 0.34, 2.75, 3.5, 4.25, s1 - 0.08]) F.box(t, t + 0.08, 0.6, 2.85, so - 0.08, so + 0.02, C.frame);
  F.box(s0 - 0.02, s1 + 0.02, 2.85, 3.78, -0.95, so + 0.04, C.frame); F.box(s0 - 0.05, s1 + 0.05, 2.82, 2.94, -0.95, so + 0.09, W);
  sign(b, F, 'SOUVENIR & GIFTSHOP', (s0 + s1) / 2, 3.3, so + 0.08, 0.04, C.red, 3.1);
  // rounded corbels in the porch's top corners
  for (const k of [-1, 1]) { const x = k < 0 ? 0.78 : 5.98, d = -k; const q: P2[] = [[x, 3.2], [x + d * 0.12, 3.25], [x + d * 0.3, 3.42], [x + d * 0.36, 3.6], [x + d * 0.36, 3.8], [x, 3.8]]; F.slab(d > 0 ? q : q.reverse(), -0.28, 0.06, W); }
  F.box(0, 0.78, 0, 0.5, 0, 0.06, C.base); F.box(5.98, L, 0, 0.5, 0, 0.06, C.base);
  F.run([[0, 4.25], [0.1, 4.28], [0.24, 4.42], [0.26, 4.52], [0, 4.6]], 0, L, W); F.band(0, L, 3.98, 4.05, 0.03, W);
  // --- first floor
  for (const h of first) { sash(F, h, {depth: 0.26, split: 6.05, edge: 0.09, rail: 0.09}); ledge(F, h.t, 1.36, 4.62, 4.72, 0.07, W); }
  // --- the round bay
  const Y = new Bow(F, B0, B1, 0.85), n = Y.len, P1 = Y.sAt(2.42), P2_ = Y.sAt(4.38);
  const side = (l: number, r: number): [Hole, Hole] => [hole((l + r) / 2, r - l, 7.78, 9.62), hole((l + r) / 2, r - l, 9.92, 10.72)];
  const panes = [side(0.32, P1 - 0.2), side(P1 + 0.2, P2_ - 0.2), side(P2_ + 0.2, n - 0.32)];
  panes[1][0].y0 = 7.3; 
  Y.plate(BB, 0, false, W); Y.wall(BB, BT, panes.flat(), W, 0.16);
  panes.forEach(([lo, hi], i) => { sash(Y, lo, {depth: 0.15, edge: 0.08, ...(i === 1 ? {upper: [2, 1]} : {})}); sash(Y, hi, {depth: 0.12, edge: 0.07, upper: [i === 1 ? 8 : 7, 3], glass: 'glass'}); });
  for (const [l, r] of [[0, P1 - 0.18], [P2_ + 0.18, n]]) Y.box(l, r, 7.64, 7.76, 0, 0.09, W);
  Y.box(0, n, 9.7, 9.84, 0, 0.09, W); Y.box(0.02, n - 0.02, 10.84, 10.92, 0, 0.06, W);
  Y.box(0, n, BB, BB + 0.16, 0, 0.07, W); Y.box(0, n, 7.16, 7.22, 0, 0.035, W);
  for (const s of [P1, P2_]) Y.box(s - 0.17, s + 0.17, 7.22, 10.95, 0, 0.12, W);
  // two big consoles under the bay's piers, curving out from the wall, and a small one at each end
  for (const t of [2.42, 4.38]) {
    const c: P2[] = [[0, 5.75], [0.16, 5.8], [0.2, 6.02], [0.28, 6.3], [0.48, 6.62], [0.8, 6.86], [1.0, 6.95], [1.0, 7.3], [0, 7.3]];
    F.run(c, t - 0.15, t + 0.15, W); F.box(t - 0.2, t + 0.2, 5.62, 5.8, 0, 0.22, W); F.box(t - 0.19, t + 0.19, 6.98, 7.3, 0.55, 1.06, W);
  }
  for (const t of [B0 + 0.14, B1 - 0.14]) F.run([[0, 6.1], [0.12, 6.2], [0.14, 6.6], [0.3, 6.95], [0.3, 7.02], [0, 7.02]], t - 0.15, t + 0.15, W);
  // the balconette before the middle window
  F.box(2.4, 4.4, 7.02, 7.2, 0.6, 1.2, W);
  for (const t of [2.46, 3.4, 4.34]) F.box(t - 0.08, t + 0.08, 7.2, 7.92, 1.02, 1.18, W);
  for (const [l, r] of [[2.54, 3.32], [3.48, 4.26]]) ironPanel(F, l, r, 7.24, 7.82, 1.1);
  F.box(2.4, 4.4, 7.86, 7.94, 1.0, 1.2, W); F.box(2.5, 4.3, 8.12, 8.17, 1.08, 1.13, C.iron); for (const t of [2.6, 3.4, 4.2]) F.box(t - 0.02, t + 0.02, 7.94, 8.12, 1.09, 1.12, C.iron);
  // --- the balcony on the bay: moulded edge, stone posts, iron panels, handrail
  Y.box(0, n, 10.96, 11.06, 0, 0.14, W); Y.box(-0.05, n + 0.05, 11.06, 11.14, -0.2, 0.24, W); Y.plate(BT, 0.0, true, C.base);
  const post = [0.1, P1 / 2 + 0.05, P1, n / 2, P2_, n - P1 / 2 - 0.05, n - 0.1];
  Y.box(0, n, BT, 11.3, -0.12, 0.06, W);
  for (const s of post) Y.box(s - 0.09, s + 0.09, 11.3, 11.86, -0.12, 0.07, W);
  for (let i = 1; i < post.length; i++) ironPanel(Y, post[i - 1] + 0.09, post[i] - 0.09, 11.32, 11.82, -0.02);
  Y.box(0, n, 11.86, 11.95, -0.14, 0.09, W);
  Y.box(0.1, n - 0.1, 12.1, 12.14, -0.04, 0, C.iron); for (const s of post) Y.box(s - 0.015, s + 0.015, 11.95, 12.1, -0.03, -0.01, C.iron);
  // --- the loggia: glazed doors at the back, columns on the balcony carrying two beams
  const LB = -0.75, doors = T3.map(t => hole(t, 1.18, BT + 0.05, 13.75));
  F.wall(rect(0.9, 5.9, BT + 0.02, 14.25), doors, W, LB, 0.12);
  for (const x of [0.9, 5.9]) { const q: [number, number, number][] = [[x, BT, -0.28], [x, BT, LB], [x, 14.25, LB], [x, 14.25, -0.28]]; if (x > 3) q.reverse(); F.quad(q[0], q[1], q[2], q[3], W); }
  F.quad([0.9, 14.25, LB], [5.9, 14.25, LB], [5.9, 14.25, -0.28], [0.9, 14.25, -0.28], W); F.quad([0.9, BT + 0.02, -0.28], [5.9, BT + 0.02, -0.28], [5.9, BT + 0.02, LB], [0.9, BT + 0.02, LB], C.base);
  for (const h of doors) sash(F, h, {o: LB, depth: 0.1, split: 13.05, upper: [1, 1], lower: [2, 1], edge: 0.09});
  for (const t of [2.42, 4.38]) {
    F.column(t, 0.74, 11.95, 13.75, 0.12, W, 10); F.box(t - 0.17, t + 0.17, 11.92, 12.12, 0.57, 0.91, W); F.box(t - 0.16, t + 0.16, 13.72, 13.86, 0.58, 0.9, W); F.box(t - 0.22, t + 0.22, 13.86, 14.02, 0.52, 0.96, W);
    F.box(t - 0.14, t + 0.14, 14.02, 14.36, -0.3, 1.02, W); F.box(t - 0.2, t + 0.2, 14.36, 14.44, 0.0, 1.06, W);
  }
  for (const t of [0.84, 5.96]) { F.column(t, 0.06, 11.95, 13.45, 0.13, W, 8); F.box(t - 0.2, t + 0.2, 13.45, 13.62, 0, 0.26, W); F.box(t - 0.15, t + 0.15, 13.62, 13.78, 0, 0.2, W); }
  F.band(0.6, 6.15, 14.25, 14.4, 0.08, W); F.band(0.5, 6.2, 14.6, 14.72, 0.1, W);
  // --- top floor: three tall recesses, French windows with low railings, a slim cornice
  for (const h of top) {
    F.patch(h.t - 0.6, h.t + 0.6, 17.2, 17.75, -0.14, W); F.quad([h.t - 0.6, 17.2, -0.24], [h.t + 0.6, 17.2, -0.24], [h.t + 0.6, 17.2, -0.14], [h.t - 0.6, 17.2, -0.14], W);
    sash(F, {...h, y1: 17.2}, {depth: 0.24, upper: [2, 1], edge: 0.1}); rails(F, h.t - 0.62, h.t + 0.62, 14.86, 0.9, 0.05);
  }
  for (const t of [2.51, 4.29]) ledge(F, t, 0.36, 14.72, 17.95, 0.05, W);
  F.band(0.95, 5.85, 17.9, 18.0, 0.07, W);
  F.run([[0, 18.32], [0.08, 18.34], [0.3, 18.5], [0.34, 18.66], [0, 18.72]], 0, L, W); F.box(0, L, 18.5, 18.7, -0.4, 0.0, W);
  F.box(3.05, 3.17, 18.05, 18.17, 0, 0.9, C.iron);
}

// ---- 42 --------------------------------------------------------------------------------------------------------------------
function no42(b: BuildingTools, a: P2, e: P2) {
  const F = new Wall(b, a, e), L = F.len, W = C.r42, G = C.trim, CX = 3.5, SIDE = [1.12, 5.9], HW = 0.68, HT = 7.95;
  const SASH42 = {upper: [4, 3] as [number, number], edge: 0.085};
  /** a label over a window: a thin slab with raised middle and dropped ends */
  const label = (P: {box: Wall['box']}, t: number, w: number, y: number) => { P.box(t - w / 2, t + w / 2, y, y + 0.09, 0, 0.09, G); P.box(t - w / 5, t + w / 5, y + 0.09, y + 0.16, 0, 0.09, G); for (const k of [-1, 1]) P.box(t + k * w / 2 - 0.05, t + k * w / 2 + 0.05, y - 0.13, y, 0, 0.075, G); };
  // flat wall: columns beside and above the slim bays, the arched shop between them
  const ROWS: [number, number][] = [[8.65, 10.7], [12.15, 14.15], [15.45, 17.2]], PAR = 18.7;
  const sideWins = SIDE.flatMap(t => ROWS.map(([y0, y1]) => hole(t, 0.95, y0, y1)));
  const m0 = SIDE[0] + HW, m1 = SIDE[1] - HW, trio = hole(CX, 2.6, 5.15, 7.42), shop = hole(CX, 2.95, 0.06, 4.28, 0.86), bDoor = hole(CX, 1.95, 14.6, 17.4, 0.3);
  F.wall(rect(0, SIDE[0] - HW, 0, HT), [], W); F.wall(rect(SIDE[1] + HW, L, 0, HT), [], W);
  F.wall(rect(m0, m1, 0, HT), [trio, shop], W, 0, 0.3);
  // parapet: shoulders swept up to two finials, a level coping between them
  const swoop = (t: number, d: number): P2[] => [[0.62, 18.75], [0.46, 18.88], [0.34, 19.1], [0.28, 19.35], [0.28, 19.75]].map(([x, y]) => [t + d * x, y]);
  const sky: P2[] = [[0, PAR], ...swoop(SIDE[0], -1), ...swoop(SIDE[0], 1).reverse().map(([x, y]): P2 => [x, Math.max(y, 19.15)]), ...swoop(SIDE[1], -1).map(([x, y]): P2 => [x, Math.max(y, 19.15)]), ...swoop(SIDE[1], 1).reverse(), [L, PAR]];
  F.wall([[0, HT], [L, HT], ...sky.slice().reverse()], [...sideWins, bDoor], W, 0, 0.2);
  back(F, [[0, 18.3], [L, 18.3], ...sky.slice().reverse()], -0.3, W);
  { // coping strips along the skyline, and the parapet's back
    for (let i = 1; i < sky.length; i++) {
      const [p, q] = [sky[i - 1], sky[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 0.02) continue;
      const nx = -(q[1] - p[1]) / l * 0.09, ny = (q[0] - p[0]) / l * 0.09; F.slab([p, q, [q[0] + nx, q[1] + ny], [p[0] + nx, p[1] + ny]], -0.34, 0.08, W);
    }
    for (const t of SIDE) { F.box(t - 0.36, t + 0.36, 19.75, 19.9, -0.4, 0.14, W); F.box(t - 0.27, t + 0.27, 19.9, 20.12, -0.34, 0.08, W); F.box(t - 0.06, t + 0.06, 18.35, 19.1, 0, 0.05, W); }
  }
  for (const h of sideWins) { sash(F, h, {...SASH42, split: h.y0 + (h.y1 - h.y0) * 0.55, depth: 0.16}); ledge(F, h.t, 1.25, h.y0 - 0.14, h.y0, 0.12, G); label(F, h.t, 1.12, h.y1 + 0.03); F.hood(hole(h.t, 1.2, h.y0, h.y1 + 0.34, 0.16), W, 0.07, 0.04); }
  // --- the slim round bays from pavement to hood
  for (const t of SIDE) {
    const Y = new Bow(F, t - HW, t + HW, 0.24), c = Y.len / 2, door = hole(c, 0.98, 0.42, 3.2, 0.14), fan = hole(c, 1.0, 3.42, 4.14, 0.5), win = hole(c, 0.92, 5.18, 7.25);
    Y.wall(0, HT, [door, fan, win], W, 0.24); Y.plate(HT, 0, true, W);
    for (const [l, r] of [[0, c - 0.49], [c + 0.49, Y.len]]) { Y.box(l, r, 0, 0.86, 0, 0.06, C.dark); Y.box(l, r, 0.86, 2.3, 0, 0.04, G); }
    // door up two steps, a dark light over it
    const d0 = t - 0.5, d1 = t + 0.5, zo = 0.24 - 0.34;
    F.box(d0, d1, 0.0, 0.46, -0.2, 0.3, C.base); F.box(d0, d1, 0.0, 0.2, -0.2, 0.52, C.base);
    leaf(F, d0 + 0.02, d1 - 0.02, 0.42, 2.55, zo, G, t < 2 ? [1.25, 2.35] : [1.75, 2.35]); F.patch(d0, d1, 2.55, 3.25, zo - 0.02, 'glass'); F.box(d0, d1, 2.55, 2.66, zo - 0.05, zo + 0.05, G);
    // the half-round light over it: glass behind two white posts
    Y.sheet(c - 0.49, c + 0.49, 3.43, Y.head(fan, -0.012), -0.19, 'glass', 0.09); for (const s of [-0.19, 0.19]) Y.box(c + s - 0.05, c + s + 0.05, 3.42, 4.08, -0.18, -0.02, W);
    Y.sheet(c - 0.5, c + 0.5, 3.42, 3.5, -0.12, G);
    Y.box(0.12, Y.len - 0.12, 4.36, 4.44, 0, 0.06, W);
    sash(Y, win, {...SASH42, split: 6.48, depth: 0.15}); Y.box(-0.06, Y.len + 0.06, 5.0, 5.15, -0.05, 0.1, G); label(Y, c, 1.12, 7.3);
    // the hood: grey cap, cream dentils
    Y.box(-0.08, Y.len + 0.08, HT - 0.14, HT, -0.1, 0.12, C.frame);
    for (let i = 0; i < 8; i++) { const s = 0.02 + (Y.len - 0.04) * i / 7; Y.box(s - 0.05, s + 0.05, HT - 0.3, HT - 0.14, 0, 0.16, C.frame); }
    Y.box(-0.18, Y.len + 0.18, HT, HT + 0.1, -0.3, 0.3, G); Y.box(c - 0.35, c + 0.35, HT + 0.1, HT + 0.18, -0.3, 0.26, G);
    F.box(t - 0.6, t + 0.6, HT, HT + 0.18, 0, 0.12, G);
  }
  // --- the shop: dado, stallriser, one big pane with the pizzeria's name on it, retracted awning, fan of lights under the arch
  F.box(m0, shop.t - shop.w / 2, 0, 0.86, 0, 0.06, C.dark); F.box(shop.t + shop.w / 2, m1, 0, 0.86, 0, 0.06, C.dark);
  F.box(m0, shop.t - shop.w / 2, 0.86, 2.3, 0, 0.04, G); F.box(shop.t + shop.w / 2, m1, 0.86, 2.3, 0, 0.04, G);
  for (const [t0, t1] of [[0, SIDE[0] - HW], [SIDE[1] + HW, L]]) { F.box(t0, t1, 0, 0.86, 0, 0.05, C.dark); F.box(t0, t1, 0.86, 2.3, 0, 0.035, G); }
  const x0 = shop.t - shop.w / 2, x1 = shop.t + shop.w / 2, z = -0.26;
  F.box(x0, x1, 0.08, 0.88, z - 0.02, z + 0.12, G); F.box(x0 + 0.15, x1 - 0.15, 0.24, 0.74, z + 0.12, z + 0.15, G); F.box(x0, x1, 0.88, 0.98, z, z + 0.2, G);
  F.face(outline({...shop, w: shop.w - 0.024, y0: 0.9, y1: shop.y1 - 0.012}), [], z - 0.03, 'glass');
  for (const t of [x0, x1 - 0.09]) F.box(t, t + 0.09, 0.98, 3.4, z - 0.02, z + 0.08, G);
  F.box(x0, x1, 3.02, 3.12, z - 0.02, z + 0.08, G); F.box(x0, x1, 3.36, 3.56, z - 0.02, z + 0.12, G);
  F.box(x0 - 0.1, x1 + 0.1, 3.3, 3.5, 0, 0.2, C.frame); F.box(SIDE[0] - 0.75, x0 - 0.16, 3.3, 3.5, 0.24, 0.42, C.frame);
  for (const [t, y] of [[-0.95, 4.02], [-0.32, 4.24], [0.32, 4.24], [0.95, 4.02]]) F.box(CX + t - 0.045, CX + t + 0.045, 3.56, y, z - 0.02, z + 0.07, G);
  F.box(CX - 0.95, CX + 0.95, 3.6, 3.68, z - 0.02, z + 0.07, G);
  { const inner = hole(CX, shop.w - 0.2, 3.5, shop.y1 - 0.1, 0.72); F.face(outline(hole(CX, shop.w, 3.42, shop.y1, shop.rise)), [outline(inner)], z + 0.05, G); }
  F.hood(shop, W, 0.16, 0.05, 0.03);
  sign(b, F, 'PIZZA', CX, 2.1, z + 0.03, 0.045, C.letter, 1.2); sign(b, F, 'BEPPE', CX, 1.62, z + 0.03, 0.045, C.letter, 1.2);
  // --- three sashes in one wide opening under the bay
  F.box(trio.t - 1.3, trio.t + 1.3, 5.15, 7.42, -0.34, -0.3, W);
  for (const k of [-1, 0, 1]) sash(F, hole(CX + k * 0.87, 0.74, 5.17, 7.2), {...SASH42, split: 6.45, depth: 0.24, upper: [4, 3]});
  for (const k of [-0.5, 0.5]) F.box(CX + k * 0.87 - 0.065, CX + k * 0.87 + 0.065, 5.15, 7.42, -0.28, -0.03, W);
  F.box(CX - 1.3, CX + 1.3, 7.2, 7.42, -0.28, -0.1, W); ledge(F, CX, 2.85, 5.0, 5.15, 0.13, G);
  // --- the round bay over two storeys
  const Y = new Bow(F, CX - 1.38, CX + 1.38, 0.66), n = Y.len, w = 0.78, gap = (n - 3 * w) / 4, cs = [0, 1, 2].map(i => gap + w / 2 + i * (w + gap)), BB = 7.62, BT = 14.62;
  const lights = [[8.72, 10.75], [12.15, 14.0]].flatMap(([y0, y1]) => cs.map((s, i) => hole(s, w, y0, y1 + (i === 1 ? 0.06 : 0))));
  Y.plate(BB, 0, false, W); Y.wall(BB, BT, lights, W, 0.14); Y.box(0, n, BB, BB + 0.1, 0, 0.04, W);
  for (const s of [n * 0.2, n * 0.4, n * 0.6, n * 0.8]) Y.box(s - 0.025, s + 0.025, BB + 0.1, 8.5, 0, 0.045, W);
  for (const h of lights) { sash(Y, h, {...SASH42, split: h.y0 + (h.y0 < 10 ? 1.22 : 1.08), depth: 0.13, edge: 0.075}); label(Y, h.t, w + 0.14, h.y1 + 0.02); }
  for (const y of [8.55, 11.98]) Y.box(-0.1, n + 0.1, y, y + 0.15, -0.1, 0.13, G);
  // --- its balcony: a wider rounded deck, a bowed iron railing, a door under a shallow arch
  const K = new Bow(F, CX - 1.5, CX + 1.5, 0.84); K.box(0, K.len, BT - 0.14, BT, -0.12, 0.04, G); K.plate(BT, 0.0, true, G); K.plate(BT - 0.14, 0, false, W);
  const rN = 30;
  for (const [y, h] of [[BT + 0.06, 0.05], [BT + 0.5, 0.03], [BT + 0.92, 0.06]]) K.box(0, K.len, y, y + h, -0.05, 0, C.iron);
  for (let i = 0; i <= rN; i++) { const s = 0.02 + (K.len - 0.04) * i / rN; K.patch(s - 0.02, s + 0.02, BT, BT + 0.92, -0.025, C.iron); if (i % 3 === 1) K.patch(s - 0.09, s + 0.09, BT + 0.22, BT + 0.4, -0.02, C.iron); }
  { const h = bDoor; F.glaze({...h, w: h.w - 0.024, y0: h.y0 + 0.01, y1: h.y1 - 0.012}, {frame: C.frame, depth: 0.2, lights: 1, transoms: [16.75], bar: 0.08}); for (const k of [-1, 1]) F.patch(CX + k * 0.33 - 0.04, CX + k * 0.33 + 0.04, 14.6, 17.22, -0.135, C.frame); F.hood(h, G, 0.09, 0.09, 0.02); }
}

export function buildRaadhuisstraat3850(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.45 ? [p[0], 0, p[2]] : p)))}));
  const P: P2[] = [[-13.76, 0.34], [2.92, 10.99], [7.73, 15.5], [12.92, 20.37], [26.47, 32.98], [38.43, 43.12]];
  // fronts snapped onto the measured lines, rounded as houseShells rounds; each house's street line runs through its own
  // rounded front corners, so the kit's front clip (1e-4 m) does not nick a front a few tenths of a millimetre off its line
  const r3 = (v: number) => Math.round(v * 1000) / 1000;
  const rings = raw0.nativeRings.map((r, i) => (i === 1 || i === 2 ? frontOnLine(r, P[i], P[i + 1], 0.6).map(p => [r3(p[0]), r3(p[1])]) : r));
  const near = (r: number[][], q: P2): P2 => { const p = r.reduce((m, x) => (Math.hypot(x[0] - q[0], x[1] - q[1]) < Math.hypot(m[0] - q[0], m[1] - q[1]) ? x : m)); return [p[0], p[1]]; };
  const st = (i: number, j = i, k = i + 1) => line(near(rings[j], P[i]), near(rings[j], P[k]));
  // 38-40 is one BAG pand of three roofs (3DBAG and the photo agree): the taller west travee, the long saddle, and east of
  // it the one-storey shop in Herengracht 182's garden wall. Its lot is cut across the front into three houses (lots 3, 5,
  // 6 here) so each gets its own houseShell; their walls and roofs are booked back to pand 3.
  const ua: P2 = [(P[4][0] - P[3][0]) / Math.hypot(P[4][0] - P[3][0], P[4][1] - P[3][1]), (P[4][1] - P[3][1]) / Math.hypot(P[4][0] - P[3][0], P[4][1] - P[3][1])];
  const sA = (q: P2) => (q[0] - P[3][0]) * ua[0] + (q[1] - P[3][1]) * ua[1];
  const r3840 = raw0.nativeRings[3].map(p => [p[0], p[1]] as [number, number]);
  const piece = (lo: number, hi: number) => clipSlab(r3840, sA, lo, hi)[0][0].map(p => [p[0], p[1]]);
  const travee = frontOnLine(piece(-1, 3.1), P[3], P[4], 0.3).map(p => [r3(p[0]), r3(p[1])]);
  const long = frontOnLine(piece(3.1, 22.5), P[3], P[4], 0.3).map(p => [r3(p[0]), r3(p[1])]);
  const low = piece(22.5, 40);
  rings[3] = travee; rings[5] = long; rings[6] = low;
  rings[4] = [];
  const PT: P2 = [P[3][0] + ua[0] * 3.1, P[3][1] + ua[1] * 3.1], PL: P2 = [P[3][0] + ua[0] * 22.5, P[3][1] + ua[1] * 22.5];
  const HOUSES: Record<number, HouseShell> = {
    0: {depth: 15, eaves: 16.9, ridge: 22.4, run: 4.6, rear: 20.0, street: line(P[0], P[1])},
    1: {depth: 18, eaves: 18.5, ridge: 19.7, run: 1.6, rear: 19.7, street: st(1)},
    2: {depth: 11.5, eaves: 18.5, ridge: 18.6, run: 0.5, rear: 15.2, street: st(2)},
    3: {depth: 7.4, eaves: 11.85, ridge: 15.6, run: 3.7, rear: 3.0, street: line(near(travee, P[3]), near(travee, PT))},
    5: {depth: 7.4, eaves: 11.0, ridge: 14.9, run: 3.7, rear: 3.0, street: line(near(long, PT), near(long, PL))},
    6: {depth: 30, eaves: 4.6, ridge: 4.65, run: 0.2, rear: 4.6, street: line(P[4], P[5])},
  };
  const shells0 = houseShells(feet, raw0.surfacePand, rings, line(P[0], P[1]), HOUSES);
  // 38-40's long roof ends in a hip over the garden shop (photo): its east ridge end moves in by the slope's run, the end wall
  // stops at the eaves and a third slope closes the end
  const EV = 11.0, RUN = 3.7, atEnd = (p: number[]) => Math.abs(sA([p[0], p[2]]) - 22.5) < 0.05;
  const eaves: number[][] = [];
  shells0.surfaces.forEach((f, i) => {
    if (shells0.pands[i] !== 5) return;
    f.rings = f.rings.map(q => q.map(v => {
      if (!atEnd(v)) return v;
      if (v[1] <= EV + 0.02) { if (Math.abs(v[1] - EV) < 0.02 && !eaves.some(e => Math.hypot(e[0] - v[0], e[2] - v[2]) < 0.05)) eaves.push(v); return v; }
      return f.type === 'WallSurface' ? [v[0], EV, v[2]] : [v[0] - ua[0] * RUN, v[1], v[2] - ua[1] * RUN];
    }));
  });
  const [e0, e1] = eaves, hipTop = [(e0[0] + e1[0]) / 2 - ua[0] * RUN, 14.9, (e0[2] + e1[2]) / 2 - ua[1] * RUN];
  const cross = (e1[0] - e0[0]) * (hipTop[2] - e0[2]) - (hipTop[0] - e0[0]) * (e1[2] - e0[2]);
  shells0.surfaces.push({type: 'RoofSurface', rings: [cross < 0 ? [e0, e1, hipTop] : [e0, hipTop, e1]]}); shells0.pands.push(5);
  const shells = {...shells0, pands: shells0.pands.map(k => (k > 3 ? 3 : k))};
  const party = isParty(shells.party);
  // the three western fronts are drawn by hand: their shell walls on the street (within 0.6 m of the front line) go
  const onFront = (s: Surface, pand: number) => {
    if (s.type !== 'WallSurface' || pand > 2) return false;
    const {a, n} = line(P[pand], P[pand + 1]); return s.rings[0].every(p => Math.abs((p[0] - a[0]) * n[0] + (p[2] - a[1]) * n[1]) < 0.6);
  };
  const keep = shells.surfaces.map((s, i) => !onFront(s, shells.pands[i]));
  const src: Src = {...raw0, surfacePand: shells.pands.filter((_, i) => keep[i]), surfaces: shells.surfaces.filter((_, i) => keep[i])};

  // ---- 38-40 --------------------------------------------------------------------------------------------------------------
  const COLS = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => 4.85 + 2.02 * k), R1: [number, number] = [4.65, 6.8], R2: [number, number] = [8.2, 9.6];
  const base: [number, Col][] = [[3.95, C.base], [99, C.dbrick]];
  const S1 = SASH(4, 5), S2 = SASH(4, 3);
  const rows = (cols: number[]): Win[] => [...cells(cols, 1.15, [R1], S1), ...cells(cols, 1.15, [R2], S2)];
  /** sills, the meeting rail and the middle post that part the small panes */
  const trim = (t: BuildingTools, F: FR, cols: number[]) => {
    for (const s of cols) {
      for (const y of [R1[0], R2[0]]) slab(t, F.f, s, y - 0.1, 1.32, 0.1, 0.09, C.dbrick, 0);
      slab(t, F.f, s, 5.92, 1.05, 0.09, 0.05, C.frame, -0.12); slab(t, F.f, s, R2[0], 0.1, R2[1] - R2[0], 0.05, C.frame, -0.12);
    }
  };
  /** the travee's three-cornered bay: two windowed faces meeting in a point, brick between the storeys */
  const prow = (t: BuildingTools, F: FR, s: number, w: number, d: number) => {
    const g = (x: number, o: number): P2 => [F.f.origin[0] + F.f.tangent[0] * x + F.f.n[0] * o, F.f.origin[1] + F.f.tangent[1] * x + F.f.n[1] * o];
    const tip = g(s, d), faces = [new Wall(t, g(s - w / 2, 0), tip), new Wall(t, tip, g(s + w / 2, 0))], front = new Wall(t, g(0, 0), g(3.1, 0));
    const wins: [number, number, number][] = [[4.72, 6.8, 5.85], [8.25, 9.65, 0]];
    for (const Q of faces) {
      const q = Q.len;
      Q.box(0, q, 6.95, 8.12, -0.02, 0, C.dbrick);
      for (const [y0, y1, sp] of wins) {
        const h: Hole = {t: q / 2, w: q - 0.16, y0, y1};
        Q.wall(rect(0, q, y0 - 0.13, y1 + 0.15), [h], C.frame, 0.02, 0.1); sash(Q, h, {depth: 0.09, edge: 0.05, upper: [2, sp ? 2 : 3], lower: [2, 3], ...(sp ? {split: sp} : {})});
        Q.box(-0.02, q + 0.02, y1 + 0.13, y1 + 0.22, -0.02, 0.09, C.frame); Q.box(-0.02, q + 0.02, y0 - 0.17, y0 - 0.09, -0.02, 0.06, C.frame);
      }
    }
    for (const [y, up, c] of [[9.87, true, C.frame], [8.08, false, C.frame], [7.02, true, C.frame], [4.55, false, C.frame]] as [number, boolean, Col][]) {
      const p: [number, number, number][] = [[s - w / 2 - 0.05, y, 0], [s, y, d + 0.06], [s + w / 2 + 0.05, y, 0]]; front.tris(up ? p : p.slice().reverse(), c);
    }
    for (let k = 0; k < 2; k++) slab(t, F.f, s, 4.22 + k * 0.16, 0.24 + k * 0.2, 0.17, 0.14 + k * 0.12, C.dbrick, 0);
  };
  /** white box gutter on a deep pale soffit, the tiles running down over it from the wall line (`top`) */
  const gutter = (t: BuildingTools, F: FR, s0: number, s1: number, y: number, top: number) => {
    longBand(t, F, s0, s1, y - 0.12, y - 0.02, 0.72, C.frame); longBand(t, F, s0, s1, y - 0.02, y + 0.2, 0.82, C.frame);
    const g = (x: number): P2 => [F.f.origin[0] + F.f.tangent[0] * x, F.f.origin[1] + F.f.tangent[1] * x];
    new Wall(t, g(0), g(1)).run([[0, y + 0.1], [0.74, y + 0.16], [0.74, y + 0.24], [0, top + 0.03]], s0, s1, C.tile);
  };
  /** a brick stack with a stone cap, its foot in the roof */
  const stack = (t: BuildingTools, F: FR, s: number, out: number, y0: number, y1: number) => { slab(t, F.f, s, y0, 0.75, y1 - y0, 0.55, C.dbrick, out); slab(t, F.f, s, y1, 0.87, 0.12, 0.67, C.base, out - 0.06); };
  const f3840a: Front = {
    tag: 'r3840a', ...line(P[3], PL), ownEdge: true,
    segs: [{s: [0, 22.5], bands: base, wins: [
      {s: 1.6, w: 1.7, y: [0.05, 2.35], o: DOOR(C.red)}, {s: 1.6, w: 1.7, y: [2.6, 3.55], o: {depth: 0.18, edge: 0.05, bar: 0.03, frame: C.base, back: C.dark, cols: 5, rows: 4}},
      ...rows(COLS),
      shopBay(4.0, 8.2, 3.05), shopBay(9.15, 13.5, 3.05),
      {s: 15.2, w: 1.55, y: [0.05, 2.75], o: DOOR(C.red)}, shopBay(17.2, 21.6, 3.05),
    ]}],
    extra: (t, F) => {
      prow(t, F, 1.6, 1.45, 0.5);
      gutter(t, F, 0, 3.1, 11.12, 11.85); gutter(t, F, 3.1, 22.5, 10.3, 11.0);
      trim(t, F, COLS);
      longBand(t, F, 0, 22.5, 3.9, 4.0, 0.06, C.base);
      longBand(t, F, 3.7, 13.8, 3.12, 3.24, 0.3, C.dark); longBand(t, F, 16.9, 21.9, 3.12, 3.24, 0.3, C.dark);
      // coursing of the stone piers
      for (const [a, c] of [[0.02, 0.7], [2.5, 3.95], [8.25, 9.1], [13.55, 14.38], [16.02, 17.15], [21.65, 22.45]]) for (const y of [0.55, 1.1, 1.65, 2.2, 2.75]) slab(t, F.f, (a + c) / 2, y, c - a, 0.45, 0.035, C.base, 0);
      // door leaves: glazed panels in the wood
      for (const s of [1.2, 2.0]) { slab(t, F.f, s, 1.0, 0.4, 1.1, 0.06, 'glass', -0.258); slab(t, F.f, s, 0.3, 0.45, 0.5, 0.05, C.red, -0.258); } slab(t, F.f, 1.6, 0.1, 0.08, 2.2, 0.06, C.red, -0.24);
      for (const s of [14.85, 15.55]) { slab(t, F.f, s, 1.0, 0.4, 1.4, 0.06, 'glass', -0.258); slab(t, F.f, s, 0.3, 0.45, 0.5, 0.05, C.red, -0.258); } slab(t, F.f, 15.2, 0.1, 0.08, 2.6, 0.06, C.red, -0.24);
      for (const s of [5.6, 11.0, 16.4]) stripDormer(t, F, {t0: s - 0.5, t1: s + 0.5, y0: 11.1, y1: 12.2, out: -0.25, depth: 1.5, wall: C.frame, cap: C.frame,
        lights: [{s, w: 0.6, y: [11.55, 12.1], o: SASH(2, 1)}]});
      stack(t, F, 2.3, -1.9, 13, 14.5); stack(t, F, 15.0, -2.6, 12.6, 14.6);
    },
  };
  const f3840b: Front = {
    tag: 'r3840b', ...line(P[4], P[5]), ownEdge: true,
    segs: [{s: [3.9, 15.68], bands: [[99, C.base]], wins: [shopBay(4.75, 9.1, 3.05), shopBay(11.2, 15.0, 3.0)]}],
    extra: (t, F) => {
      longBand(t, F, 4.0, 15.68, 4.3, 4.65, 0.12, C.base); longBand(t, F, 4.6, 9.3, 3.12, 3.24, 0.3, C.dark); longBand(t, F, 11.0, 15.3, 3.12, 3.24, 0.3, C.dark);
    },
  };

  const inside = (r: number[][], p: P2) => {
    let c = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const [xi, zi] = r[i], [xj, zj] = r[j];
      if ((zi > p[1]) !== (zj > p[1]) && p[0] < (xj - xi) * (p[1] - zi) / (zj - zi) + xi) c = !c;
    }
    return c;
  };
  const WALL: Record<number, Col> = {0: C.brick, 1: C.r44, 2: C.r42, 3: C.dbrick};
  const lotAt = (x: number, z: number) => raw0.nativeRings.findIndex(r => inside(r, [x, z]));
  const wallAt = (w: {n: P2; cx: number; cz: number}): Col => WALL[lotAt(w.cx - w.n[0] * 0.3, w.cz - w.n[1] * 0.3)] ?? C.brick;
  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) => party(w) || w.len < 3.4 || w.yt - w.yb < 3.4;
  // the backs face courts behind the block: a sash per storey
  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    // 38-40's east end, over the garden shop: two storeys of the front's sashes (seen from the Herengracht side, December 2024)
    if (w.n[0] * ua[0] + w.n[1] * ua[1] > 0.9 && Math.abs(sA([w.cx, w.cz]) - 22.5) < 0.6 && w.yt > 9) return {bands: [[99, C.dbrick]], rows: [{y: R1, pitch: 2.6, w: 1.0, o: S1}, {y: R2, pitch: 2.6, w: 1.0, o: S2}]};
    if (isPlain(w)) return null;
    const rows = ([[2.2, 4.2], [5.4, 7.4], [8.6, 10.4], [11.8, 13.6], [15.0, 16.8]] as [number, number][]).filter(y => y[1] < w.yt - 0.6);
    return {bands: [[99, wallAt(w)]], rows: rows.map(y => ({y, pitch: 2.6, w: 1.1, o: {...SASH(2, 2), depth: 0.15}}))};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [f3840a, f3840b],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    wallFor: w => (party(w) && lotAt(w.cx - w.n[0] * 0.3, w.cz - w.n[1] * 0.3) === 2 ? C.r44 : wallAt(w)),
    plain: w => isPlain(w) && !zoneForWall(w),
  });
  { // the gutter round 38-40's hipped end
    const front = Math.hypot(e0[0] - PL[0], e0[2] - PL[1]) < Math.hypot(e1[0] - PL[0], e1[2] - PL[1]) ? e0 : e1, rear = front === e0 ? e1 : e0;
    const E = new Wall(b, [front[0], front[2]], [rear[0], rear[2]]);
    E.box(-0.72, E.len, 10.18, 10.28, 0, 0.72, C.frame); E.box(-0.82, E.len, 10.28, 10.5, 0, 0.82, C.frame); E.run([[0, 10.4], [0.74, 10.46], [0.74, 10.54], [0, 11.03]], -0.74, E.len, C.tile);
  }
  binnenhuis(b, P[0], P[1]);
  no44(b, near(rings[1], P[1]), near(rings[1], P[2]));
  no42(b, near(rings[2], P[2]), near(rings[2], P[3]));
}
