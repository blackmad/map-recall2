/**
 * RAPENBURGERSTRAAT 220-326 / Valkenburgerstraat (BAG pand 0363100012165616, 1998): a courtyard housing block drawn as a row of fronts in
 * different brick and render. Every wall is a masonry-front-kit `Front` with its openings cut in.
 *
 * Massing: BAG outline and 3DBAG LoD2.2 roof heights (ground +1.989 m NAP). Fronts measured on Gemeente Amsterdam panoramas (CC BY 4.0) by
 * camera position and angle, agreeing within 0.3 m between frames:
 *  - Valkenburgerstraat (NW): b_20241218_1119_Track05_Sphere_00059/_00062/_00064, sunlit colours TMX7316010203-001664_pano_0000_001486/_001490;
 *  - Rapenburgerstraat (SE): TMX7316010203-002933_pano_0011_000059 .. 000071;
 *  - east corner and passage (NE): TMX7316010203-001665_pano_0000_002016/_002018, north corner b_20241218_1119_Track04_Sphere_00054;
 *  - south-west side: b_20241210_1246_Track20_Sphere_00266, west corner b_20241218_1119_Track04_Sphere_00038.
 * The courtyard walls and the middle of the passage wall are in no panorama: plain bays.
 *
 * Plan frame: `s` along the Valkenburgerstraat from the north corner, `d` into the block. On each Front `t` runs from the viewer's left.
 */
import type {BuildingTools} from './cultural-builders';
import {Bow, Front as KitFront, openShop, rect, roof, strokeLetters, type Col, type Glazing, type Hole, type P2} from './masonry-front-kit';

type Row = [number, number];
const BRICK: Col = 'brick', MAUVE: Col = 'pink', GREYPANEL: Col = 'concrete', RENDER: Col = 'stone', SALMON: Col = 'red', GREYBROWN: Col = 'greyBrick', REDBROWN: Col = 'ochre', DARKBRICK: Col = 'blue';
const CREAM: Col = 'gold', LEDGE = 'sandstone' as string as Col, DARK: Col = 'dark', METAL: Col = 'bronze', FROST: Col = 'green', FLAT: Col = 'slate', NAVY: Col = 'copper', SHOP = DARKBRICK;
/** Upper storeys on the Valkenburgerstraat and on the Rapenburgerstraat. */
const NW_ROWS: Row[] = [[4.6, 5.9], [7.2, 8.6], [9.9, 11.2], [12.5, 13.8], [15.2, 16.5]], SE_ROWS: Row[] = [[4.3, 5.7], [6.8, 8.2], [9.3, 10.7], [12, 13.3]];

/** The kit's wall with 18 cm window reveals throughout, and boxes that are closed at the back when they stand free behind the wall line. */
class Front extends KitFront {
  override box(t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, c: Col) {
    super.box(t0, t1, y0, y1, o0, o1, c); if (o0 < 0) this.quad([t1, y0, o0], [t0, y0, o0], [t0, y1, o0], [t1, y1, o0], c);
  }
  override wall(ring: P2[], holes: Hole[], c: Col, o = 0, depth = 0.18) { super.wall(ring, holes, c, o, depth); }
  override glaze(h: Hole, g: Glazing = {}, o = 0) { super.glaze(h, {...g, depth: g.depth ?? 0.18}, o); }
}

export function buildRapenburgerstraat220(_w: number, _d: number, b: BuildingTools) {
  const P = (s: number, d: number): P2 => [0.89 - 0.854 * s + 0.5202 * d, -46.64 + 0.5202 * s + 0.854 * d];
  const V = (s: number, y: number, d: number): [number, number, number] => { const [x, z] = P(s, d); return [x, y, z]; };
  const front = (a: P2, e: P2) => new Front(b, P(...a), P(...e));
  const flat = (r: P2[], y: number, c: Col = FLAT) => roof(b, r.map(([s, d]) => V(s, y, d)), c);

  const C0 = 9, STRIP = 13.05;
  // --- pieces ------------------------------------------------------------------------------------------------------------------------------
  const win = (t0: number, t1: number, [y0, y1]: Row): Hole => ({t: (t0 + t1) / 2, w: t1 - t0, y0, y1});
  const sash = (f: Front, h: Hole, lights = 2, o = 0, transoms: number[] = [], c: Col = 'frame') => {
    f.glaze(h, {frame: c, lights, transoms, bar: 0.08, depth: 0.18}, o); f.box(h.t - h.w / 2 - 0.06, h.t + h.w / 2 + 0.06, h.y0 - 0.1, h.y0, o, o + 0.08, LEDGE);
  };
  /** A block standing `o` proud of the wall with its own openings. */
  const panel = (f: Front, t0: number, t1: number, y0: number, y1: number, o: number, c: Col, holes: Hole[], depth = 0.18) => { const r = rect(t0, t1, y0, y1); f.wall(r, holes, c, o, depth); f.rim(r, 0, o, c); };
  const coping = (f: Front, t0: number, t1: number, y: number, o = 0, c: Col = LEDGE) => { f.box(t0, t1, y, y + 0.12, o - 0.3, o + 0.08, c); };
  /** Tube rail: posts and bars along o. */
  const rail = (f: Front, t0: number, t1: number, y: number, o: number, bars = 4, h = 1.0) => { for (let k = 0; k < bars; k++) { const v = y + h - k * h / bars; f.box(t0, t1, v - 0.05, v, o - 0.05, o, METAL); } };
  /** Balcony with perforated steel sides, read as solid grey sheet. */
  const balcony = (f: Front, t0: number, t1: number, y: number, o: number) => {
    f.box(t0, t1, y - 0.22, y, 0, o, LEDGE); f.box(t0, t1, y + 0.08, y + 0.92, o - 0.08, o - 0.02, METAL); f.box(t0 - 0.02, t1 + 0.02, y + 0.96, y + 1.04, o - 0.1, o, METAL);
    for (const t of [t0 + 0.02, t1 - 0.08]) { f.box(t, t + 0.06, y + 0.08, y + 0.92, 0, o - 0.08, METAL); f.box(t, t + 0.06, y + 0.96, y + 1.04, 0, o - 0.1, METAL); }
  };
  /** Shop window: dark frame with a top light, door where asked. */
  const shop = (f: Front, h: Hole, lights: number, door?: number) => {
    f.glaze(h, {frame: DARK, lights, transoms: [2.6], bar: 0.09});
    if (door !== undefined) { const w = h.w / lights, t = h.t - h.w / 2 + (door + 0.5) * w; f.face([[t - w / 2, h.y0], [t + w / 2, h.y0], [t + w / 2, 2.6], [t - w / 2, 2.6]], [rect(t - w / 2 + 0.16, t + w / 2 - 0.16, 0.5, 2.45)], -0.08, DARK); }
  };
  const grid = (cols: number[], w: number, rows: Row[]) => rows.flatMap(r => cols.map(c => win(c - w / 2, c + w / 2, r)));

  // --- Valkenburgerstraat ---------------------------------------------------------------------------------------------------------------------
  const nw = front([0, 0], [64.86, 0]), TOP = 17.5, GF = 3.4;
  const G0 = 4.3, R0 = 12.4, B0 = 18.9, B1 = 40.4, D0 = 52.7, END = 64.86;
  const BAYS: Row[] = [[3.8, 5.95], [6.5, 8.6], [9.15, 11.25], [11.85, 14.0]];
  /**
   * Glazed bays stacked on a red-brown front, wedge-shaped in plan: the left edge stands 0.6 m out and the right edge meets the wall (parallax of both
   * edges against the neighbouring windows, recording_2025-06-17_08-04-10_03500 and recording_2025-06-19_06-21-49_00955 against pano_0000_001486).
   * Each is a white frame of two by two panes on a dark tapering slab; the lowest slab runs on past the bay.
   */
  const stack = (t0: number, t1: number) => {
    const O = 0.6, E = 0.05, face = new Front(b, nw.at(t0, O), nw.at(t1, E)), side = new Front(b, nw.at(t0, 0), nw.at(t0, O)), L = face.len, m = L / 2;
    const wedge = (a: number, z: number, y0: number, y1: number, o0: number, o1: number, c: Col) => {
      nw.quad([a, y1, o0], [z, y1, o1], [z, y1, 0], [a, y1, 0], c); nw.quad([a, y0, 0], [z, y0, 0], [z, y0, o1], [a, y0, o0], c);
    };
    BAYS.forEach(([y0, y1], k) => {
      const h = y0 + (y1 - y0) * 0.45, panes = [[0.17, m - 0.06], [m + 0.06, L - 0.17]].flatMap(([a, z]) => [win(a, z, [y0 + 0.14, h - 0.05]), win(a, z, [h + 0.05, y1 - 0.14])]);
      face.wall(rect(0, L, y0, y1), panes, 'frame', 0, 0.12); for (const p of panes) face.patch(p.t - p.w / 2, p.t + p.w / 2, p.y0, p.y1, -0.12, 'glass');
      side.face(rect(0, O, y0, y1), [], 0, 'frame'); wedge(t0, t1, y0, y1, O, E, 'frame');
      const a = t0 - 0.05, z = t1 + (k ? 0.15 : 0.9), s = y0 - 0.22, e = y0 - 0.02, slab = new Front(b, nw.at(a, O + 0.12), nw.at(z, 0.03));
      slab.face(rect(0, slab.len, s, e), [], 0, DARK); new Front(b, nw.at(a, 0), nw.at(a, O + 0.12)).face(rect(0, O + 0.12, s, e), [], 0, DARK); wedge(a, z, s, e, O + 0.12, 0.03, DARK);
    });
    // the loggia over the stack with its bowed brick lintel
    const lo = win(t0 - 0.05, t1 + 0.05, [14.45, 16.7]); sashDeep(lo, 2); balcony(nw, t0 - 0.2, t1 + 0.2, 14.4, 0.7);
    const lip = new Bow(nw, t0 - 0.4, t1 + 0.7, 0.75); lip.box(0, lip.len, 16.75, 17.4, -0.1, 0, REDBROWN); lip.plate(17.4, 0, true, REDBROWN); lip.plate(16.75, 0, false, REDBROWN);
    // the bays are part of the rooms: the brick wall is open behind them
    return [lo, ...BAYS.map(r => win(t0, t1, r))];
  };
  /** Side returns of an opening deeper than the wall's reveal. */
  const deepen = (f: Front, h: Hole, o0: number, o1: number, c: Col) => f.rim(rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1), o0, o1, c, true);
  /** Glazing at the back of a loggia, 0.9 m in, with a dark soffit line. */
  const sashDeep = (h: Hole, lights: number) => { deepen(nw, h, -0.9, -0.17, RENDER); nw.glaze(h, {frame: 'frame', lights, bar: 0.1, depth: 0.9, transoms: []}); };

  /** The underside of a flat slab over the block. */
  const soffit = (s0: number, d0: number, s1: number, d1: number, y: number, c: Col) => nw.quad([s0, y, -d1], [s1, y, -d1], [s1, y, -d0], [s0, y, -d0], c);

  // salmon brick: a loggia slot and a long window on every floor, steel lines between
  {
    const rows = NW_ROWS.map(([a, z]) => [a - 0.05, z + 0.1] as Row), slots = rows.map(r => win(5.9, 7.4, r)), wide = rows.map(r => win(7.4, 10.95, r));
    nw.wall(rect(G0, R0, GF, TOP), rows.map(r => win(5.9, 10.95, r)), SALMON, 0, 0.18);
    slots.forEach(h => { sashDeep(h, 1); rail(nw, h.t - 0.75, h.t + 0.75, h.y0 - 0.15, 0.02, 3, 0.9); });
    wide.forEach(h => { sash(nw, h, 3); nw.box(h.t - 1.82, h.t - 1.72, h.y0, h.y1, -0.9, 0.02, 'frame'); nw.box(h.t + 0.75, h.t + 1.75, h.y0 + 0.1, h.y1 - 0.1, -0.12, -0.06, 'frame'); });
    for (const y of [6.55, 9.25, 11.9, 14.55]) nw.box(G0, R0, y, y + 0.07, 0, 0.06, METAL);
  }
  // red-brown brick, twice: glazed stack, window column; the second with a balcony stack
  const single = (t0: number, t1: number) => NW_ROWS.map(r => win(t0, t1, r));
  {
    const col = single(16.7, 18.25), lo = stack(12.55, 15.6); nw.wall(rect(R0, B0, GF, TOP), [...col, ...lo], REDBROWN); col.forEach(h => sash(nw, h));
    const c2 = [...single(44.4, 45.95), ...single(50.85, 52.35)], l2 = stack(40.7, 43.4), bal = [3.75, 6.35, 9, 11.65, 14.3].map(y => win(47.05, 49.85, [y, y + 2.15]));
    nw.wall(rect(B1, D0, 0, TOP), [...c2, ...l2, ...bal, win(41.0, 43.2, [0.15, 2.9]), win(44.3, 46, [0.25, 2.9]), win(46.8, 49.4, [0.3, 3.1]), win(49.8, 52.3, [0.3, 3.1])], REDBROWN); c2.forEach(h => sash(nw, h));
    bal.forEach((h, k) => { sashDeep(h, 3); balcony(nw, 46.7, 50.1, h.y0, k === 4 ? 0.8 : 1.0); });
    shop(nw, win(46.8, 49.4, [0.3, 3.1]), 2, 1); shop(nw, win(49.8, 52.3, [0.3, 3.1]), 2); for (const [a, z] of [[46.75, 49.45], [49.75, 52.35]]) nw.box(a, z, 2.72, 3.12, -0.1, 0.06, FROST);
    nw.glaze(win(41.0, 43.2, [0.15, 2.9]), {frame: DARK, lights: 2, transoms: [2.3]}); nw.face(rect(44.3, 46, 0.25, 2.9), [], -0.18, METAL); for (let k = 1; k < 5; k++) nw.box(44.3, 46, 0.25 + k * 0.53, 0.29 + k * 0.53, -0.18, -0.14, DARK);
  }
  // grey-brown brick: two proud blocks either side of the glazed stair
  {
    const small = [19.85, 38.75].flatMap((t, k) => NW_ROWS.map(r => win(k ? 37.75 : t, k ? 38.7 : 20.85, r))), ribbons = [win(21.9, 27.8, [15.55, 16.6]), win(32.0, 37.3, [15.55, 16.6])], mezz = [win(21.9, 27.8, [4.05, 5.35]), win(32.0, 37.3, [4.05, 5.35])];
    const stairs = [win(28.95, 30.15, [15.4, 16.7]), win(28.95, 30.15, [12.3, 14.9]), win(28.95, 30.15, [5.8, 10.1]), win(28.95, 30.15, [3.1, 4.45])], entry = win(28.95, 30.15, [0.15, 3.0]);
    const agency = win(32.0, 38.4, [0.35, 2.75]), store = win(22.0, 28.0, [0.3, 3.05]);
    nw.wall(rect(B0, B1, 0, TOP), [...small, ...ribbons, ...mezz, ...stairs, entry, agency, store], GREYBROWN);
    small.forEach(h => sash(nw, h, 1)); ribbons.forEach(h => sash(nw, h, 6)); mezz.forEach(h => sash(nw, h, 5));
    stairs.forEach((h, k) => sash(nw, h, 1, 0, k === 2 ? [6.9, 7.95, 9.05] : k === 1 ? [13.6] : []));
    nw.glaze(entry, {frame: MAUVE, lights: 1, transoms: [2.4], bar: 0.12}); nw.box(30.3, 30.9, 0.9, 2.0, 0, 0.07, DARK);
    for (const [a, z] of [[21.6, 28.4], [30.95, 37.35]]) {
      const m = (a + z) / 2, hs = ([[6.7, 8.7], [9.9, 11.3], [12.65, 14.0]] as Row[]).map(r => win(m - 1.85, m + 1.85, r)); panel(nw, a, z, 5.6, 15.05, 0.5, GREYBROWN, hs);
      hs.forEach((h, k) => sash(nw, h, k ? 4 : 5, 0.5, k ? [] : [7.35])); nw.box(a - 0.06, z + 0.06, 15.05, 15.17, 0, 0.58, LEDGE); nw.box(a, z, 5.5, 5.6, 0, 0.5, DARK);
    }
    // store with its dark band, glass canopy; estate agent with the blue name board
    nw.box(B0, 29.0 - 0.15, 3.1, 3.95, 0, 0.09, SHOP); nw.box(B0, 21.95, 0, 3.1, 0, 0.08, SHOP); nw.box(28.05, 28.8, 0, 3.1, 0, 0.08, SHOP); shop(nw, store, 4, 2); nw.box(21.8, 30.3, 3.12, 3.2, 0.09, 1.1, METAL);
    shop(nw, agency, 5, 2); nw.box(31.9, 38.5, 2.85, 3.55, 0, 0.12, NAVY); strokeLetters(nw, 'VLIEG MAKELAARS', 35.1, 3.2, 0.14, 0.34, 'frame', 5.4);
    for (const t of [31.2, 39.2]) nw.box(t - 0.05, t + 0.05, 2.8, 3.6, 0, 0.6, NAVY);
  }
  // dark brick with a checkerboard of cream brick, two ribbons, a striped concrete band
  {
    const H = 20.1, cs = [53.4, 56.95, 59.05, 61.5, 64.3], rs = [9.25, 11.9, 14.45, 17.05, 19.6], wr: Row[] = [[9.9, 11.2], [12.5, 13.75], [15.1, 16.4], [17.7, 19.05]], wc: P2[] = [[53.75, 55.55], [57.05, 58.25], [59.2, 60.8], [61.7, 63.4]];
    const rib = [win(54.3, 64.0, [7.05, 8.5]), win(54.3, 64.86 - 0.5, [4.45, 5.9])];
    nw.wall(rect(D0, END, GF, rs[0]), rib, DARKBRICK); rib.forEach((h, k) => sash(nw, h, k ? 9 : 11, 0, [], k ? 'frame' : DARK));
    nw.wall(rect(D0, END, rs[4], H), [], DARKBRICK); nw.wall(rect(D0, cs[0], rs[0], rs[4]), [], DARKBRICK); nw.wall(rect(cs[4], END, rs[0], rs[4]), [], DARKBRICK);
    wr.forEach((r, i) => wc.forEach(([a, z], j) => { const h = win(a, z, r); nw.wall(rect(cs[j], cs[j + 1], rs[i], rs[i + 1]), [h], (i + j) % 2 || (i === 3 && j === 3) ? DARKBRICK : CREAM); sash(nw, h, j % 2 ? 1 : 2, 0, [], DARK); }));
    for (let k = 0; k < 5; k++) nw.box(54.2, END, GF + 0.12 + k * 0.17, GF + 0.23 + k * 0.17, 0, 0.14, CREAM);
    // restaurant: the live shop bay beside its fixed window and awning
    const bay: Hole = {t: 62, w: 4.2, y0: 0.4, y1: 3.2}, big = win(54.5, 59.6, [0.55, 3.0]);
    nw.wall(rect(D0, END, 0, GF), [bay, big], SHOP); openShop(nw, 59.9, 64.1, [0.4, 3.2], SHOP); shop(nw, big, 3);
    nw.quad([54.3, 3.1, 1.0], [59.7, 3.1, 1.0], [59.7, 3.42, 0.03], [54.3, 3.42, 0.03], SHOP); nw.quad([59.7, 3.07, 1.0], [54.3, 3.07, 1.0], [54.3, 3.39, 0.03], [59.7, 3.39, 0.03], SHOP); nw.box(54.3, 59.7, 3.02, 3.2, 0.96, 1.0, SHOP); strokeLetters(nw, 'OLIJFJE', 58.2, 3.11, 1.02, 0.14, CREAM, 1.2);
    coping(nw, D0, END, H);
  }
  // furniture shop under the first two fronts and the corner
  {
    const hs = [win(0.35, 3.0, [0.3, 3.0]), win(3.3, 5.6, [0.3, 3.0]), win(6.4, 10.8, [0.3, 3.0]), win(12.8, 18.0, [0.3, 3.0])]; nw.wall(rect(0, B0, 0, GF), hs, SHOP); hs.forEach((h, k) => shop(nw, h, [2, 2, 4, 4][k], k === 3 ? 1 : k === 0 ? 0 : undefined));
    strokeLetters(nw, 'BADEN BADEN', 8.6, 3.2, 0.02, 0.22, 'frame', 3.4);
  }
  coping(nw, G0, D0, TOP);

  // --- open north corner: balconies round a steel column under a flying roof ------------------------------------------------------------------------
  {
    const I = 1.9, inner = front([I, I], [G0, I]), innerNE = front([I, G0], [I, I]), side = front([G0, I], [G0, 0]), back = front([0, G0], [I, G0]), H = 20.2, floors = [GF, 6.35, 9, 11.65, 14.3, 17];
    for (const f of [inner, innerNE]) { const hs = floors.map(y => ({t: f.len / 2, w: f.len - 0.4, y0: y + 0.25, y1: y + 2.3})); f.wall(rect(0, f.len, GF, H), hs, GREYBROWN); hs.forEach(h => f.glaze(h, {frame: 'frame', lights: 2, bar: 0.1})); }
    side.face(rect(0, I, GF, TOP - 0.23), [], 0, SALMON); back.face(rect(0, I, GF, H), [], 0, GREYBROWN);
    const deck = (s0: number, d0: number, s1: number, d1: number, y0: number, y1: number, c: Col) => {
      const N = front([s0, d0], [s1, d0]), E = front([s0, d1], [s0, d0]), S = front([s1, d1], [s0, d1]), W = front([s1, d0], [s1, d1]);
      for (const f of [N, E, S, W]) f.face(rect(0, f.len, y0, y1), [], 0, c); flat([[s0, d0], [s1, d0], [s1, d1], [s0, d1]], y1, c); soffit(s0, d0, s1, d1, y0, c);
      return {N, E};
    };
    for (const y of floors) {
      const {N, E} = deck(-0.8, -0.7, G0 - 0.02, G0 - 0.02, y - 0.22, y, LEDGE);
      for (let k = 0; k < 4; k++) for (const f of [N, E]) f.box(0, f.len, y + 0.2 + k * 0.25, y + 0.26 + k * 0.25, -0.06, 0, METAL);
      for (const [f, n] of [[N, 4], [E, 4]] as const) for (let k = 0; k <= n; k++) f.box(k * (f.len - 0.06) / n, k * (f.len - 0.06) / n + 0.06, y, y + 0.95, -0.1, -0.06, METAL);
    }
    nw.box(0.75, 1.1, GF - 0.22, H, 0.7, 1.05, 'frame'); deck(-1.6, -1.6, 8.3, 7, H, H + 0.3, RENDER); nw.box(7.6, 7.95, TOP - 0.25, H, -0.6, -0.25, 'frame');
    // glazed top storey under the roof
    const top = front([G0, I], [7.9, I]), tw = {t: top.len / 2, w: top.len - 0.6, y0: TOP + 0.1, y1: 19.9}; top.wall(rect(0, top.len, TOP - 0.27, H), [tw], GREYBROWN); top.glaze(tw, {frame: 'frame', lights: 3, bar: 0.1});
  }

  // --- set-back top storey and the two glass penthouses ----------------------------------------------------------------------------------------------
  {
    const D = 3, H = 20.1, up = front([7.9, D], [D0, D]), ws = [12, 17, 31, 35, 48.5].map(s => ({t: s - 7.9, w: 1.9, y0: 17.9, y1: 19.4})); up.wall(rect(0, up.len, TOP - 0.27, H), ws, REDBROWN); ws.forEach(h => up.glaze(h, {frame: 'frame', lights: 2, bar: 0.09}));
    const rear = front([D0, 11], [C0, 11]), rw = grid(Array.from({length: 12}, (_, i) => rear.len * (i + 0.5) / 12), 1.8, [[14.1, 15.8], [17.3, 19]]); rear.wall(rect(0, rear.len, STRIP - 0.02, H), rw, GREYBROWN); rw.forEach(h => rear.glaze(h, {frame: 'frame', bar: 0.09}));
    front([C0, 11], [0, 11]).face(rect(0, C0, TOP - 0.27, H), [], 0, GREYBROWN); front([0, 11], [0, G0]).face(rect(0, 11 - G0, TOP, H), [], 0, GREYBROWN); front([7.9, I0], [7.9, D]).face(rect(0, D - I0, TOP - 0.27, H), [], 0, GREYBROWN);
    flat([[0, G0], [7.9, G0], [7.9, 11], [0, 11]], H); flat([[7.9, D], [D0, D], [D0, 11], [7.9, 11]], H); flat([[I0, I0], [7.9, I0], [7.9, G0], [I0, G0]], H);
    for (const [a, z] of [[21, 27.7], [39.6, 46.7]]) {
      const f = front([a, 0.9], [z, 0.9]), e = front([a, D], [a, 0.9]), w = front([z, 0.9], [z, D]), Y = 20.2;
      for (const g of [f, e, w]) { const h = {t: g.len / 2, w: g.len - 0.3, y0: TOP + 0.1, y1: Y - 0.15}; g.wall(rect(0, g.len, TOP - 0.27, Y), [h], RENDER, 0, 0.1); g.glaze(h, {frame: 'frame', lights: g === f ? 5 : 2, transoms: [TOP + 0.85], bar: 0.08, depth: 0.1}); }
      const r: P2[] = [[a - 0.5, 0.2], [z + 0.5, 0.2], [z + 0.5, 6], [a - 0.5, 6]]; r.forEach((p, i) => { const g = front(p, r[(i + 1) % 4]); g.face(rect(0, g.len, Y, Y + 0.4), [], 0, DARK); }); flat(r, Y + 0.4); soffit(a - 0.5, 0.2, z + 0.5, 6, Y, RENDER);
    }
    // terrace rail between them
    for (const [a, z] of [[28.4, 39], [47.4, D0]]) { rail(nw, a, z, TOP, -0.35, 3, 0.95); for (let k = 0; k <= 5; k++) { const x = a + k * (z - a - 0.05) / 5; nw.box(x, x + 0.05, TOP - 0.25, TOP + 0.95, -0.4, -0.35, METAL); } }
  }

  // --- Rapenburgerstraat ------------------------------------------------------------------------------------------------------------------------------
  const se = front([63.3, 56], [-1.5, 54.2]), SL = se.len, W1 = 12, E0 = 54.32, EH = 12.2, AT = 14.7;
  {
    const cols = [14.2, 16.7, 19.2, 21.8, 24.9], brick = grid(cols, 1.75, SE_ROWS), low = cols.slice(0, 4).map(c => win(c - 0.88, c + 0.88, [1.3, 3.2])), more = grid([39.2, 52.8], 1.75, SE_ROWS);
    const attic = [28.4, 31, 33.7, 36.2, 42.4, 45, 47.7, 50.2].map(c => win(c - 0.9, c + 0.9, [12.45, 13.55])), halls = [[23.7, 26.3], [37.9, 40.6]].map(([a, z]) => win(a, z, [0.12, 2.7]));
    const living = [[28.6, 31.9], [32.5, 35.7], [42.6, 45.9], [46.5, 49.6]].map(([a, z]) => win(a, z, [0.75, 3.1])), last = win(51.9, 53.65, [1.75, 3.1]);
    se.wall(rect(W1, E0, 0, AT), [...brick, ...low, ...more, ...attic, ...halls, ...living, last], BRICK);
    [...brick, ...more, last].forEach(h => sash(se, h)); attic.forEach(h => sash(se, h)); living.forEach(h => sash(se, h, 3));
    low.forEach(h => { sash(se, h, 2, 0, [2.0]); se.patch(h.t - h.w / 2 + 0.1, h.t + h.w / 2 - 0.1, h.y0 + 0.1, 1.95, -0.12, FROST); });
    halls.forEach(h => hall(h));
    for (const [a, z, c] of [[26.6, 37.5, MAUVE], [40.9, 51.4, GREYPANEL]] as [number, number, Col][]) {
      const m = (a + z) / 2, bays: [Hole, number][] = [[win(m - 3.65, m - 0.3, [4.45, 10.9]), 1], [win(m + 0.3, m + 3.65, [4.45, 10.9]), -1]], o = 0.45;
      panel(se, a, z, 3.3, 11.9, o, c, bays.map(x => x[0])); se.box(a - 0.05, z + 0.05, 11.9, 12.0, 0, o + 0.06, LEDGE); se.box(m - 0.02, m + 0.02, 3.3, 11.9, o, o + 0.05, SHOP);
      for (const [h, side] of bays) {
        // a wide light and a French door towards the middle, frosted panes at floor level
        const x0 = h.t - h.w / 2, x1 = h.t + h.w / 2, split = side > 0 ? x1 - 1.1 : x0 + 1.1, z = o - 0.12, n: Row = side > 0 ? [split, x1] : [x0, split], lines = [5.75, 7.15, 8.4, 9.65];
        se.glaze(h, {frame: 'frame', lights: 1, transoms: lines, bar: 0.09, depth: 0.18}, o); se.box(split - 0.05, split + 0.05, h.y0, h.y1, o - 0.18, z + 0.02, 'frame');
        for (const [y0, y1] of [[5.8, 7.1], [8.45, 9.6]]) se.patch(side > 0 ? x0 + 0.1 : split + 0.05, side > 0 ? split - 0.05 : x1 - 0.1, y0, y1, o - 0.12, FROST);
        for (const y of [5.0, 7.55, 10.05]) se.box(x0, x1, y, y + 0.05, o + 0.02, o + 0.07, METAL); for (const y of [6.65, 9.15]) se.box(n[0] + 0.05, n[1] - 0.05, y, y + 0.9, o + 0.02, o + 0.07, METAL);
        se.box(x0 - 0.06, x1 + 0.06, h.y0 - 0.1, h.y0, o, o + 0.1, DARK);
      }
    }
    se.box(W1, E0, AT, AT + 0.24, -0.4, 0.95, RENDER);
  }
  /** Shared stair entrance: glazed doors with red leaves behind a letter-box panel, a thin canopy. */
  function hall(h: Hole) {
    se.glaze(h, {frame: DARK, lights: 3, bar: 0.09}); const w = h.w / 3; se.patch(h.t - w / 2 + 0.06, h.t + w / 2 - 0.06, 0.6, 2.0, -0.1, DARK); for (let k = 0; k < 5; k++) se.box(h.t - w / 2 + 0.12, h.t + w / 2 - 0.12, 0.78 + k * 0.24, 0.84 + k * 0.24, -0.1, -0.06, METAL);
    for (const s of [-1, 1]) se.box(h.t + s * (h.w / 2 - 0.1) - 0.07, h.t + s * (h.w / 2 - 0.1) + 0.07, 0.12, 2.6, -0.2, -0.06, MAUVE);
    se.box(h.t - h.w / 2 - 0.35, h.t + h.w / 2 + 0.2, 2.78, 2.93, 0, 1.1, LEDGE); se.box(h.t - h.w / 2 - 0.35, h.t - h.w / 2 - 0.1, 0, 2.78, 0, 1.0, BRICK);
  }
  /** White rendered corner: small windows, balconies before a deep living-room opening, over a set-back dark ground floor. */
  const corner = (f: Front, a: number, z: number, top: number, bal: P2, floors: number[], small: number[], ground: Hole, extra: Hole[] = []) => {
    const o = 0.4, sm = floors.flatMap(y => small.map(c => win(c - 0.52, c + 0.52, [y + 0.85, y + 1.9]))), deep = floors.map(y => win(bal[0] + 0.35, bal[1] - 0.35, [y + 0.1, y + 2.1]));
    panel(f, a, z, 3.3, top, o, RENDER, [...sm, ...deep, ...extra], 0.18); sm.forEach(h => sash(f, h, 1, o));
    deep.forEach((h, k) => { deepen(f, h, o - 0.32, o - 0.17, RENDER); f.glaze(h, {frame: 'frame', lights: 3, bar: 0.1, depth: 0.32}, o); if (k) balcony(f, bal[0], bal[1], floors[k], 1.6); else for (const y of [0.5, 0.95]) f.box(h.t - h.w / 2, h.t + h.w / 2, floors[0] + y, floors[0] + y + 0.05, o + 0.02, o + 0.07, METAL); });
    f.box(a - 0.04, z + 0.04, top, top + 0.1, -0.3, o + 0.06, LEDGE); f.glaze(ground, {frame: 'frame', lights: 4, bar: 0.1});
  };
  {
    const g = win(1.0, 6.4, [0.35, 2.95]), h = win(8.9, 11.6, [0.12, 2.7]), t = win(7.1, 7.9, [1.9, 2.9]); se.wall(rect(0, W1, 0, AT), [g, h, t], BRICK); hall(h); sash(se, t, 1);
    corner(se, 0.05, W1, AT, [4.0, 9.2], [3.75, 6.35, 9, 11.65], [2.6, 10.6], g);
    for (const [a, z] of [[0.1, 7.6]]) { se.box(a, z, 0, 0.95, 1.2, 1.42, GREYBROWN); se.box(a, z, 1.2, 1.26, 1.28, 1.34, METAL); for (const k of [0, 0.5, 1]) { const x = a + 0.1 + k * (z - a - 0.25); se.box(x, x + 0.05, 0.95, 1.2, 1.28, 1.34, METAL); } for (const x of [a, z - 0.22]) se.box(x, x + 0.22, 0, 0.95, 0, 1.2, GREYBROWN); }
    const g2 = win(58.6, 63.6, [0.5, 2.95]), h2 = win(54.65, 57.2, [0.12, 2.7]), t2 = win(57.5, 58.2, [1.9, 2.9]); se.wall(rect(E0, SL, 0, EH), [g2, h2, t2], BRICK); hall(h2); sash(se, t2, 1);
    const cw = [3.75, 6.35, 9].map(y => win(SL - 2.5, SL - 0.1, [y + 0.85, y + 2.05])); corner(se, E0 + 0.05, SL + 0.4, EH, [57.4, 61.3], [3.75, 6.35, 9], [56], g2, cw); cw.forEach(x => sash(se, x, 2, 0.4));
    for (const [a, z] of [[57.9, SL]]) { se.box(a, z, 0, 0.95, 1.2, 1.42, GREYBROWN); se.box(a, z, 1.2, 1.26, 1.28, 1.34, METAL); for (const k of [0, 0.5, 1]) { const x = a + 0.1 + k * (z - a - 0.25); se.box(x, x + 0.05, 0.95, 1.2, 1.28, 1.34, METAL); } for (const x of [a, z - 0.22]) se.box(x, x + 0.22, 0, 0.95, 0, 1.2, GREYBROWN); }
  }

  // --- passage side (north-east) --------------------------------------------------------------------------------------------------------------------------
  {
    const ne = front([-1.5, 54.2], [0, 0]), NL = ne.len, o = 0.4, A = 12.2, C = 24.2, K = NL - G0;
    const tall = grid([7.9, 10.4], 1.15, [[4.4, 6.3], [7.05, 8.95], [9.7, 11.4]]), wrap = [3.75, 6.35, 9].map(y => win(0.02, 0.85, [y + 0.85, y + 2.05])), gf = grid([7.9, 10.4], 1.4, [[1.0, 2.9]]);
    ne.wall(rect(0, A, 0, EH), gf, DARKBRICK); gf.forEach(h => sash(ne, h)); panel(ne, -0.4, A, 3.3, EH, o, RENDER, [...tall, ...wrap]); tall.forEach(h => sash(ne, h, 2, o)); wrap.forEach(h => sash(ne, h, 1, o)); ne.box(-0.44, A + 0.04, EH, EH + 0.1, -0.3, o + 0.06, LEDGE);
    // town-house part: red doors and a dark boarded storey under the white wall
    const doors = [13.4, 17.6, 21.8].map(t => win(t - 0.5, t + 0.5, [0.1, 2.5])), lw = [15.4, 19.6, 23.1].map(t => win(t - 0.6, t + 0.6, [0.9, 2.5])), up = grid([13.9, 18, 22.1], 1.1, [[6.6, 8.4], [9.3, 11.1], [12.1, 13.6]]), slits = grid([16, 20.1], 0.9, [[7.6, 8.1], [10.3, 10.8], [12.8, 13.3]]);
    ne.wall(rect(A, C, 0, 14.7), [...doors, ...lw, ...up, ...slits], RENDER); doors.forEach(h => { ne.face([[h.t - 0.5, 0.1], [h.t + 0.5, 0.1], [h.t + 0.5, 2.5], [h.t - 0.5, 2.5]], [], -0.2, MAUVE); }); lw.forEach(h => sash(ne, h)); up.forEach(h => sash(ne, h)); slits.forEach(h => sash(ne, h, 1));
    const lit: Hole[] = [13.9, 18, 22.1].map(t => ({t, w: 1.5, y0: 3.95, y1: 5.15})), band = rect(A + 0.05, C, 2.75, 5.6); ne.wall(band, lit, SHOP, 0.18, 0.1); ne.rim(band, 0, 0.18, SHOP); for (const h of lit) ne.glaze(h, {frame: 'frame', depth: 0.1, lights: 1}, 0.18);
    // grey-brown brick up to the open corner
    const sm = grid([26.3, 29.5, 32.7, 35.9, 39.1, 42.3, 45.5, 48.4], 1.15, [[1.6, 2.8], ...NW_ROWS.map(([a, z]) => [a + 0.15, z] as Row)]); ne.wall(rect(C, K, 0, TOP), sm, GREYBROWN); sm.forEach(h => sash(ne, h, 1)); ne.wall(rect(K, NL, 0, GF), [win(K + 0.6, NL - 0.4, [0.3, 3.0])], SHOP); shop(ne, win(K + 0.6, NL - 0.4, [0.3, 3.0]), 3);
    coping(ne, C, K, TOP); coping(ne, A, C, 14.7);
  }

  // --- south-west side --------------------------------------------------------------------------------------------------------------------------------------
  {
    const sw = front([END, 0], [63.3, 56]), L = sw.len, H1 = 20.1, D1 = 12, D2 = 22, D3 = 44.4, o = 0.45, rows: Row[] = [[4.3, 5.7], [6.8, 8.2], [9.3, 10.7], [12, 13.3]];
    // dark brick end with rounded cream balconies on the corner
    const lights = grid([6.6, 9.6], 1.6, [[4.45, 5.9], [7.05, 8.5], [9.9, 11.2], [12.5, 13.75], [15.1, 16.4], [17.7, 19.05]]), loggias = [4.0, 6.65, 9.3, 11.95, 14.6, 17.25].map(y => win(0.7, 4.3, [y, y + 2.1])), sg = [win(0.6, 5.0, [0.3, 3.0]), win(5.9, 11, [0.3, 3.0])];
    sw.wall(rect(0, D1, GF, H1), [...lights, ...loggias], DARKBRICK); lights.forEach(h => sash(sw, h, 2, 0, [], DARK)); loggias.forEach(h => sw.glaze(h, {frame: 'frame', lights: 3, bar: 0.1, depth: 0.18}));
    for (const h of loggias) { const w = new Bow(sw, 0.45, 4.55, 1.3); w.box(0, w.len, h.y0 - 0.3, h.y0 + 0.95, -0.14, 0, CREAM); w.plate(h.y0 - 0.05, -0.14, true, LEDGE); w.plate(h.y0 - 0.3, -0.02, false, CREAM); }
    sw.wall(rect(0, D1, 0, GF), sg, SHOP); sg.forEach(h => shop(sw, h, 4, 3)); coping(sw, 0, D1, H1);
    // brick middle, half a metre proud: windows and open loggias by turns over cafe fronts
    const cs = [13.4, 18.6, 21.2, 26.4, 29, 34.2, 36.8, 42.4], ls = [16, 23.8, 31.6, 39.6], w = grid(cs, 1.7, rows), lg = rows.flatMap(([y]) => ls.map(c => win(c - 1.3, c + 1.3, [y - 0.45, y + 1.65]))), cafe = [[12.6, 17.4], [18.2, 23], [23.8, 28.6], [29.4, 34.2], [35, 39.8], [40.6, 43.8]].map(([a, z]) => win(a, z, [0.3, 3.0]));
    panel(sw, D1, D3, 0, 14.7, o, BRICK, [...w, ...lg, ...cafe]); w.forEach(h => sash(sw, h, 2, o)); lg.forEach(h => { deepen(sw, h, o - 0.36, o - 0.17, BRICK); sw.glaze(h, {frame: 'frame', lights: 2, bar: 0.1, depth: 0.36}, o); sw.box(h.t - 1.3, h.t + 1.3, h.y0 + 0.1, h.y0 + 0.95, o - 0.1, o + 0.03, METAL); });
    cafe.forEach(h => { sw.glaze(h, {frame: DARK, lights: 3, transoms: [2.5], bar: 0.1}, o); }); sw.box(D1 + 0.3, D3 - 0.3, 3.15, 3.4, o, o + 1.0, DARK);
    sw.box(D1, D3, 14.7, 14.82, o - 0.3, o + 0.08, LEDGE);
    const hi = grid([14.2, 17.4, 20.4], 1.6, [[15.6, 16.9]]); sw.wall(rect(D1, D2, 14.7, TOP), hi, BRICK, 0); hi.forEach(h => sash(sw, h)); coping(sw, D1, D2, TOP);
    // plain brick end on the Rapenburgerstraat corner
    const e: Row[] = [[1.9, 3.3], [4.6, 6], [7.3, 8.7], [9.9, 11.3], [12.6, 13.9]], ew = [...grid([D3 + 2.3, D3 + 4.5], 1.15, e), ...grid([D3 + 9.1], 1.75, e)]; sw.wall(rect(D3, L, 0, 14.7), ew, REDBROWN); ew.forEach(h => sash(sw, h)); coping(sw, D3, L, 14.7);
  }

  // --- courtyard and roofs ------------------------------------------------------------------------------------------------------------------------------------
  const C1 = D0, Q0 = 15.4, Q1 = 42, court = (f: Front, top: number, rows: Row[], c: Col) => { const n = Math.round(f.len / 3.4), hs = grid(Array.from({length: n}, (_, i) => f.len * (i + 0.5) / n), 1.7, rows); f.wall(rect(0, f.len, 0, top), hs, c); hs.forEach(h => f.glaze(h, {frame: 'frame', lights: 2, bar: 0.09})); coping(f, 0, f.len, top); };
  const yard: Row[] = [[0.9, 2.7], [4.3, 5.7], [6.8, 8.2], [9.3, 10.7]];
  court(front([C1, Q0], [C0, Q0]), 13.2, yard, GREYBROWN); court(front([C1, Q1], [C1, Q0]), 14.7, [...yard, [12, 13.3]], BRICK); court(front([C0, Q0], [C0, Q1]), 14.7, [...yard, [12, 13.3]], RENDER); court(front([C0, Q1], [C1, Q1]), 14.7, [...yard, [12, 13.3]], BRICK);
  // roof edges lie on the street walls: s on the south-west and passage walls at depth d, d on the Rapenburgerstraat at s
  const west = (d: number) => END - 1.56 * d / 56, east = (d: number) => -1.5 * d / 54.2, sd = (s: number) => 54.2 + (s + 1.5) * 0.0278, Y = 14.7, X = C0, T1 = TOP - 0.2, M = 42;
  const step = (a: P2, e: P2, y0: number, y1: number, c: Col) => { const f = front(a, e); f.face(rect(0, f.len, y0 - 0.02, y1), [], 0, c); };
  flat([[G0, 0], [D0, 0], [D0, 3], [G0, 3]], TOP - 0.25); flat([[C0, 11], [D0, 11], [D0, Q0], [C0, Q0]], STRIP);
  flat([[D0, 0], [END, 0], [west(12), 12], [D0, 12]], 20.1); step([D0, 3], [D0, 0], TOP - 0.25, 20.1, DARKBRICK); step([D0, 12], [D0, 11], STRIP, 20.1, DARKBRICK); step([west(12), 12], [D0, 12], T1, 20.1, DARKBRICK);
  flat([[C1, 12], [west(12), 12], [west(22), 22], [C1, 22]], T1); step([west(22), 22], [C1, 22], Y, T1, BRICK); step([C1, 22], [C1, Q0], Y, T1, BRICK); step([C1, Q0], [C1, 12], STRIP, T1, BRICK);
  flat([[C1, 22], [west(22), 22], [west(Q1), Q1], [C1, Q1]], Y); flat([[X, Q1], [west(Q1), Q1], [63.3, sd(63.3)], [X, sd(X)]], Y); flat([[east(M), M], [X, M], [X, sd(X)], [-1.5, 54.2]], EH);
  step([X, sd(X)], [X, M], EH, Y, BRICK); step([X, M], [east(M), M], EH, Y, RENDER); flat([[east(30), 30], [C0, 30], [C0, M], [east(M), M]], Y);
  flat([[east(11), 11], [C0, 11], [C0, 30], [east(30), 30]], T1); step([C0, 30], [east(30), 30], Y, T1, GREYBROWN); step([C0, Q0], [C0, 30], Y, T1, GREYBROWN); step([C0, 11], [C0, Q0], STRIP, T1, GREYBROWN);
}

/** Inner line of the open north corner (its two glazed walls). */
const I0 = 1.9;
