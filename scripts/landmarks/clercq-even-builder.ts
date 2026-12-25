/**
 * De Clercqstraat 52-82, the sunny side (1906): sixteen houses in five designs. The commonest is a window, balcony doors and a window over a shop, set
 * in mirrored pairs that share an open stair porch (56|58, 64|66, 68|70); nos. 60 and 62 mirror each other round a porch under broad arched doors;
 * nos. 52, 60, 62 and 72 were built one storey higher, with a flat top. Nos. 74-82 are another builder's, with yellow bands and gabled dormers.
 * Built from amsterdam-1900/pieces.ts, the shop storey of clercq-95-builder.ts and the white eaves of clercq-79-builder.ts.
 *
 * Sizes were read off rectified panoramas of 2025-06-18 and 2025-07-31, no. 70 (scaffolded then) of 2022-05-02 (Gemeente Amsterdam, CC BY 4.0).
 * y = 0 is the pavement. Seen from the street the numbers fall from left to right.
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './hand-block-kit';
import {archedLight, balcony, balconyDoors, bands, blockBody, brickFront, dormer, downpipe, gable, glazingBars, hip, mansard, Pen, rect, roofLight, sashWindow, stairPorch,
  type Col, type HouseFrame, type Look, type Pt, type Slope} from './amsterdam-1900/pieces';
import {FOOT, ground, length, type Ground} from './clercq-95-builder';
import {attics, eaves} from './clercq-79-builder';
import high from './clercq-68-82-footprints.json';

const PALE: Look = {wall: 'brick', arch: 'greyBrick', frame: 'frame', sash: 'frame', sill: 'stone', iron: 'dark', trim: 'white', roof: 'slate', glass: 'glass'};
const DARK: Look = {...PALE, wall: 'greyBrick', arch: 'brick'};
/** The pale brick again, in the model whose `brick` is the red-brown of nos. 78-82. */
const SAND: Look = {...PALE, wall: 'sandstone'};
const STONE: Col = 'stone', PAINT: Col = 'white', GREY: Col = 'concrete', GLAZED: Col = 'blue', YELLOW: Col = 'gold';
const TRIM: Col = 'ochre';
type Floor = {sill: number; head: number; floor: number};
const S: Floor[] = [{sill: 4.55, head: 6.7, floor: 4.15}, {sill: 7.7, head: 9.8, floor: 7.35}, {sill: 10.9, head: 13.0, floor: 10.55}];
const U: Floor[] = [{sill: 4.85, head: 6.95, floor: 4.5}, {sill: 8.0, head: 10.05, floor: 7.62}, {sill: 11.15, head: 13.15, floor: 10.78}];
const E = 14.2, TOP = 16.95, ROOF: Slope = {eaves: E, roof: 15.7, lean: 0.8}, HOUSE = {eaves: E, roof: ROOF.roof, lean: ROOF.lean}, FLAT_TOP = {eaves: TOP, roof: TOP, lean: 0.01};
const FLAT = (w: number) => ({rise: 0.03, ring: {th: 0.34, reach: w / 2 + 0.04}});

function window(p: Pen, holes: Pt[][], k: Look, t: number, s: {sill: number; head: number}, w = 1.08, bars = true) {
  sashWindow(p, holes, k, {t, w, sill: s.sill, head: s.head, ...FLAT(w)});
  if (bars) glazingBars(p, k, {t, w, ...s});
}
function door(p: Pen, holes: Pt[][], k: Look, t: number, s: Floor, wide: number, bars = true, rise = 0.03) {
  balconyDoors(p, holes, k, {t, w: 1.08, foot: s.floor + 0.02, head: s.head, ...FLAT(1.08), rise});
  if (bars) glazingBars(p, k, {t, w: 1.08, sill: s.sill, head: s.head}, 0.7);
  balcony(p, k, {t, w: wide, top: s.floor, corbel: 'bracket'});
}
/** A wide white dormer with a flat top and a row of small windows. */
export function flatDormer(p: Pen, k: Look, t: number, w: number, n = 3, y0 = E + 0.18, y1 = E + 1.3) {
  const a = t - w / 2, z = t + w / 2, o = 0.02, g = (w - 0.1 * (n + 1)) / n, panes = Array.from({length: n}, (_, i) => rect(a + 0.1 + i * (g + 0.1), a + (i + 1) * (g + 0.1), y0 + 0.14, y1 - 0.12));
  p.slab(rect(a, z, y0, y1), o - 0.1, o, TRIM, panes); p.face(rect(a + 0.08, z - 0.08, y0 + 0.1, y1 - 0.1), [], o - 0.07, k.glass);
  p.box(a - 0.1, z + 0.1, y1, y1 + 0.1, -1.7, o + 0.14, TRIM);
  for (const x of [a, z - 0.05]) p.box(x, x + 0.05, y0 - 0.2, y1, -1.7, o - 0.1, TRIM);
}
type Porch = Parameters<typeof stairPorch>[3];
type Top = {kind: 'dormer'; t: number; w?: number} | {kind: 'attic'; t: number; h: number; y: number} | {kind: 'flat'; windows: number[]};
interface House {k: Look; floors: Floor[]; bandYs: number[]; band: Col; top: Top; porch?: Porch; lights?: number[]; wide?: {t: number; w: number}[]; g: Ground; pipe?: number}

/** What every house has round its openings: the brick sheet and its bands, the top, the porch, the shop storey, the body behind. */
function finish(b: BuildingTools, p: Pen, holes: Pt[][], o: House, ends = [0, 0]) {
  const {k, top} = o, W = length(p.f), attic: Pt[][] = [], open = o.porch ? stairPorch(p, holes, k, {...o.porch, glazed: true}) : [];
  let spans: Pt[] = [[0, W]], outline: Pt[] = [];
  if (top.kind === 'attic') {
    const l = top.t - top.h, r = top.t + top.h;
    window(p, attic, k, top.t, {sill: 14.05, head: 15.75});
    outline = [[l, E], [l, top.y], [r, top.y], [r, E]]; spans = [[0, l], [r, W]];
    gable(p, k, {top: outline, foot: 13.6, holes: attic, coping: STONE, hoist: {t: top.t, y: top.y - 0.5}});
    attics(p, l, r, top.y, E, k.wall);
  }
  if (top.kind === 'flat') {
    for (const t of top.windows) window(p, attic, k, t, {sill: 14.05, head: 16.05});
    brickFront(p, k, rect(0, W, FOOT, TOP), [...holes, ...attic]);
    p.box(0, W, TOP - 0.02, TOP + 0.12, -0.3, 0.07, TRIM);
    p.box(top.windows[0] - 0.08, top.windows[0] + 0.08, TOP - 0.5, TOP - 0.3, 0, 1.1, 'green');
    for (const e of [0, W]) p.box(Math.max(0, e - 0.02), Math.min(W, e + 0.02), E, TOP, -1.2, 0, k.wall);
  } else {
    brickFront(p, k, outline.length ? [[0, FOOT], [W, FOOT], [W, E], ...[...outline].reverse(), [0, E]] : rect(0, W, FOOT, E), [...holes, ...attic]);
    for (const [t0, t1] of spans) eaves(p, t0, t1, E);
    mansard(p, k, ROOF, spans.map(([t0, t1]) => [Math.max(t0, ends[0]), Math.min(t1, W - ends[1])]));
    if (top.kind === 'dormer' && top.t > 0) dormer(p, {...k, trim: TRIM}, ROOF, {t: top.t, w: top.w ?? 1.1, y0: E + 0.1, y1: E + 1.45});
    for (const t of o.lights ?? []) roofLight(p, {...k, trim: TRIM}, ROOF, t);
    for (const v of o.wide ?? []) flatDormer(p, k, v.t, v.w);
  }
  bands(p, o.band, o.bandYs, 0, W, holes, o.band === YELLOW ? 0.12 : 0.07, 0.008);
  ground(p, W, {...o.g, open, wall: k.wall, doors: o.g.doors?.map(d => ({...d, flat: true}))});
  if (o.pipe !== undefined) downpipe(p, k, o.pipe, 0.3, E - 0.4);
}
function body(b: BuildingTools, f: HouseFrame, o: House) {
  const l = length(f), d = 12.6, n: P2 = [-(f.b[1] - f.a[1]) / l * d, (f.b[0] - f.a[0]) / l * d], flat = o.top.kind === 'flat';
  blockBody(b, [f.a, f.b, [f.b[0] - n[0], f.b[1] - n[1]], [f.a[0] - n[0], f.a[1] - n[1]]], [0], flat ? FLAT_TOP : HOUSE, o.k.wall, 'copper', o.porch?.at === 'right' ? [1] : o.porch?.at === 'left' ? [3] : []);
}

const BLUE_BANDS = {bandYs: [5.85, 6.25, 8.95, 9.35, 12.1, 12.5], band: GLAZED}, YELLOW_BANDS = {bandYs: [5.55, 6.45, 8.65, 9.5, 11.8, 12.65], band: YELLOW};
/** The commonest house of 1906: a window, balcony doors, a window. Beside a porch the first floor's window is a narrow one. */
function common(b: BuildingTools, f: HouseFrame, o: Omit<House, 'floors' | 'band' | 'bandYs'> & {c: [number, number, number]; narrow?: number}) {
  const p = new Pen(b, f), holes: Pt[][] = [], [l, m, r] = o.c, h: House = {...o, floors: S, ...BLUE_BANDS};
  for (const [i, s] of S.entries()) {
    for (const [j, t] of [l, r].entries()) {
      const slim = !i && o.narrow === j;
      window(p, holes, o.k, slim ? t + (j ? -0.27 : 0.27) : t, s, slim ? 0.56 : 1.08, !slim);
    }
    door(p, holes, o.k, m, s, 1.8);
  }
  finish(b, p, holes, h); body(b, f, h);
}
/** Nos. 60 and 62: broad arched doors on a balcony, one window, the porch beside it. */
function broad(b: BuildingTools, f: HouseFrame, o: {m: number; win: number; porch: Porch; g: Ground}) {
  const p = new Pen(b, f), holes: Pt[][] = [], k = PALE, in1 = o.win < o.m ? 0.27 : -0.27;
  for (const [i, s] of S.entries()) {
    archedLight(p, holes, k, {t: o.m, w: 2.5, sill: s.floor + 0.05, spring: s.head - 0.1, crown: s.head + 0.3}, {posts: [o.m - 0.55, o.m, o.m + 0.55], ring: {th: 0.26}});
    p.box(o.m - 1.16, o.m + 1.16, s.head - 0.62, s.head - 0.54, -0.2, -0.07, k.frame);
    balcony(p, k, {t: o.m, w: 3.4, top: s.floor, corbel: 'bracket'});
    window(p, holes, k, i ? o.win : o.win + in1, s, i ? 1.08 : 0.56, !!i);
  }
  const h: House = {k, floors: S, ...BLUE_BANDS, top: {kind: 'flat', windows: [o.m, o.win]}, porch: o.porch, g: o.g};
  finish(b, p, holes, h); body(b, f, h);
}
/** Nos. 74 to 80: windows either side of balcony doors, shallow brick arches on two floors, a broad gabled dormer. */
function banded(b: BuildingTools, f: HouseFrame, o: {k: Look; c: [number, number, number]; arched: boolean; wide?: {t: number; w: number}[]; g: Ground; pipe?: number}) {
  const p = new Pen(b, f), holes: Pt[][] = [], [l, m, r] = o.c;
  for (const [i, s] of U.entries()) {
    for (const t of [l, r]) { if (o.arched && i < 2) sashWindow(p, holes, o.k, {t, w: 1.12, sill: s.sill, head: s.head - 0.05, rise: 0.2, ring: {th: 0.22}}); else window(p, holes, o.k, t, s, 1.12, false); }
    door(p, holes, o.k, m, s, 1.85, false, o.arched && i < 2 ? 0.2 : 0.03);
  }
  const h: House = {k: o.k, floors: U, ...YELLOW_BANDS, top: {kind: 'dormer', t: m, w: 1.35}, wide: o.wide, g: o.g, pipe: o.pipe};
  finish(b, p, holes, h); body(b, f, h);
}

export function buildClercq52Row(_w: number, _d: number, b: BuildingTools) {
  const v: P2[] = [[6.99, 6.18], [-0.49, 8.8], [-7.96, 11.41], [-13.63, 13.39], [-19.21, 15.41], [-24.87, 17.45], [-30.485, 19.5], [-36.08, 21.44], [-41.65, 23.43]];
  const f = (i: number): HouseFrame => ({a: v[i + 1], b: v[i]}), w = (i: number) => length(f(i));
  // no. 52, the hotel: two columns of balconies, one storey higher than its neighbours
  {
    const p = new Pen(b, f(0)), holes: Pt[][] = [], k = PALE;
    for (const s of S) { door(p, holes, k, 1.38, s, 1.8); window(p, holes, k, 3.32, s); door(p, holes, k, 5.36, s, 1.8); }
    const h: House = {k, floors: S, ...BLUE_BANDS, top: {kind: 'flat', windows: [3.32, 1.4, 5.36]}, g: {col: GREY, paint: [[0.05, 7.85]], shops: [{t0: 0.5, t1: 3.9, y0: 0.5, y1: 2.85, col: GREY, fascia: 0.75}],
      windows: [{t: 5.3, w: 1.0, sill: 0.6, head: 3.2, arch: false}], doors: [{t0: 6.5, t1: 7.3, leaf: PAINT}]}};
    finish(b, p, holes, h); body(b, p.f, h);
  }
  // no. 54, dark brick, a second window beside the common three
  {
    const p = new Pen(b, f(1)), holes: Pt[][] = [], k = DARK;
    for (const s of S) { window(p, holes, k, 0.86, s); door(p, holes, k, 2.5, s, 1.85); window(p, holes, k, 4.64, s); window(p, holes, k, 6.5, s, 0.9); }
    const h: House = {k, floors: S, ...BLUE_BANDS, top: {kind: 'dormer', t: 4.6, w: 1.15}, pipe: 0.1, g: {col: GREY, paint: [[0.1, 6.5]], shops: [{t0: 0.3, t1: 4.5, y0: 0.55, y1: 2.75, col: GREY, fascia: 0.7}],
      windows: [{t: 5.6, w: 1.05, sill: 0.95, head: 2.85, arch: false}], doors: [{t0: 6.75, t1: 7.55, leaf: 'bronze'}]}};
    finish(b, p, holes, h); body(b, p.f, h);
  }
  common(b, f(2), {k: DARK, c: [1.15, 2.87, 4.58], narrow: 0, top: {kind: 'attic', t: 2.86, h: 1.1, y: 16.55}, lights: [1.0, 4.75], porch: {at: 'left', t: 0, w: 1.25}, pipe: 5.9, g: {col: TRIM, paint: [[0.68, 5.9]], shops: [{t0: 0.95, t1: 5.5, y0: 0.6, y1: 2.65, col: TRIM, fascia: 0.7}]}});
  common(b, f(3), {k: PALE, c: [0.75, 2.55, 4.35], narrow: 1, top: {kind: 'dormer', t: 2.55}, lights: [1.35, 3.85], porch: {at: 'right', t: w(3), w: 1.25}, g: {col: GREY, paint: [[0.05, 5.1]], shops: [{t0: 0.35, t1: 4.8, y0: 0.55, y1: 2.8, col: GREY, fascia: 0.6}]}});
  broad(b, f(4), {m: 3.9, win: 1.3, porch: {at: 'left', t: 0, w: 1.25}, g: {col: GREY, paint: [[0.7, 5.95]], shops: [{t0: 2.35, t1: 5.5, y0: 0.6, y1: 2.8, col: GREY, fascia: 0.75}], doors: [{t0: 1.05, t1: 1.9, leaf: GREY}]}});
  broad(b, f(5), {m: 1.72, win: 4.2, porch: {at: 'right', t: w(5), w: 1.25}, g: {col: GREY, paint: [[0.05, 5.1]], shops: [{t0: 0.35, t1: 4.8, y0: 0.6, y1: 2.8, col: GREY, fascia: 0.75}]}});
  common(b, f(6), {k: PALE, c: [1.15, 3.1, 4.75], narrow: 0, top: {kind: 'dormer', t: 3.1}, porch: {at: 'left', t: 0, w: 1.25}, g: {col: GREY, paint: [[0.7, 5.85]], shops: [{t0: 0.95, t1: 5.55, y0: 0.55, y1: 2.75, col: GREY, fascia: 0.7}]}});
  common(b, f(7), {k: PALE, c: [0.66, 2.2, 4.2], narrow: 1, top: {kind: 'dormer', t: 2.2}, lights: [0.75, 4.35], porch: {at: 'right', t: w(7), w: 1.25}, g: {col: GREY, paint: [[0.05, 5.05]], shops: [{t0: 0.3, t1: 4.75, y0: 0.7, y1: 2.75, col: GREY, fascia: 0.7}]}});
}

export function buildClercq68Row(_w: number, _d: number, b: BuildingTools) {
  const R = high.nativeRings as unknown as P2[][];
  const v: P2[] = [[8.08, 13.46], [2.44, 15.46], [-3.2, 17.46], [-8.88, 19.49], [-14.59, 21.5], [-20.25, 23.49], [-25.96, 25.52], [-31.55, 27.54]];
  const f = (i: number): HouseFrame => ({a: v[i + 1], b: v[i]}), w = (i: number) => length(f(i));
  common(b, f(0), {k: SAND, c: [1.0, 2.98, 4.66], narrow: 0, top: {kind: 'attic', t: 2.98, h: 1.15, y: 16.2}, lights: [0.95, 4.95], porch: {at: 'left', t: 0, w: 1.25}, g: {col: GREY, paint: [[0.7, 5.9]], shops: [{t0: 0.95, t1: 5.6, y0: 0.7, y1: 2.75, col: GREY, fascia: 0.7}]}});
  common(b, f(1), {k: SAND, c: [0.66, 2.17, 4.2], narrow: 1, top: {kind: 'dormer', t: 2.17}, porch: {at: 'right', t: w(1), w: 1.25}, g: {col: GREY, paint: [[0.05, 5.1]], shops: [{t0: 0.35, t1: 4.8, y0: 0.4, y1: 2.65, col: GREY, fascia: 0.85}]}});
  common(b, f(2), {k: SAND, c: [1.17, 3.12, 4.78], narrow: 0, top: {kind: 'flat', windows: [3.12, 1.17]}, g: {col: GREY, paint: [[0.05, 5.95]], shops: [{t0: 1.35, t1: 5.45, y0: 0.45, y1: 2.65, col: GREY, fascia: 0.85}], doors: [{t0: 0.25, t1: 1.05, leaf: GREY}]}});
  const twoDoors = (l: Pt, r: Pt, leaf: Col): Ground['doors'] => [{t0: l[0], t1: l[1], leaf}, {t0: r[0], t1: r[1], leaf}];
  banded(b, f(3), {k: DARK, c: [0.66, 2.55, 4.55], arched: true, wide: [{t: 0.95, w: 1.5}], g: {col: GREY, paint: [[1.05, 4.25]], shops: [{t0: 1.2, t1: 4.1, y0: 0.75, y1: 3.3, col: GREY, fascia: 0.35}], doors: twoDoors([0.2, 0.95], [4.4, 5.15], 'bronze')}});
  banded(b, f(4), {k: DARK, c: [0.66, 2.66, 4.66], arched: true, wide: [{t: 5.0, w: 1.6}], g: {col: GREY, paint: [[1.0, 4.35]], shops: [{t0: 1.1, t1: 4.25, y0: 0.6, y1: 3.2, col: GREY, fascia: 0.45}], doors: twoDoors([0.12, 0.88], [4.5, 5.25], 'bronze')}, pipe: 5.95});
  banded(b, f(5), {k: PALE, c: [1.0, 2.95, 4.78], arched: false, g: {paint: [[0.05, 5.9]], shops: [{t0: 1.35, t1: 5.35, y0: 0.45, y1: 2.95, col: PAINT, fascia: 0.65}], doors: [{t0: 0.3, t1: 1.12, leaf: 'bronze'}]}, pipe: 5.95});
  banded(b, f(6), {k: PALE, c: [0.66, 2.5, 4.45], arched: false, wide: [{t: 5.05, w: 1.6}], g: {col: STONE, paint: [[0.05, 5.4]], shops: [{t0: 0.2, t1: 3.45, y0: 0.65, y1: 2.8, col: STONE, fascia: 0.75}], doors: twoDoors([3.6, 4.35], [4.55, 5.25], 'green')}, pipe: 0.1});
  // no. 82 and the Bilderdijkkade: the brewery's cafe on the corner, orange awnings all round
  {
    const back: P2 = R[7][1], c0: P2 = [-38.15, 28.49], c1: P2 = [-36.22, 29.3], k = PALE, AWN: Col = 'red', side = 'Bilderdijkkade';
    const col = (p: Pen, holes: Pt[][], t: number, w: number, twin = false) => { for (const [i, s] of U.entries()) for (const x of twin ? [t - w / 4, t + w / 4] : [t]) { const q = twin ? w / 2 - 0.02 : w; if (i < 2 && !twin) sashWindow(p, holes, k, {t: x, w: q, sill: s.sill, head: s.head - 0.05, rise: 0.2, ring: {th: 0.22}}); else window(p, holes, k, x, s, q, false); } };
    const awning = (p: Pen, t0: number, t1: number) => { p.run([[0, 3.75], [1.3, 3.15], [1.3, 3.05], [0, 3.65]], t0, t1, AWN); p.box(t0, t1, 2.85, 3.1, 1.26, 1.3, AWN); };
    const p = new Pen(b, {a: c1, b: v[7]}), W = length(p.f), holes: Pt[][] = [];
    col(p, holes, 1.5, 1.56, true); col(p, holes, 3.93, 1.12);
    finish(b, p, holes, {k, floors: U, ...YELLOW_BANDS, top: {kind: 'dormer', t: -9}, wide: [{t: 2.75, w: 1.9}], pipe: W - 0.1, g: {shops: [{t0: 0.35, t1: 3.25, y0: 0.7, y1: 2.8, col: STONE, fascia: 0.1}], doors: [{t0: 3.6, t1: 4.35}]}}, [ROOF.lean, 0]);
    hip(p, k, ROOF, 0, ROOF.lean); awning(p, 0.2, 3.4);
    const s = new Pen(b, {a: back, b: c0}), L = length(s.f), h: Pt[][] = [];
    col(s, h, 1.15, 1.08); col(s, h, 4.3, 1.56, true); col(s, h, 6.87, 1.12); col(s, h, 9.0, 0.66); col(s, h, 11.02, 0.66);
    finish(b, s, h, {k, floors: U, ...YELLOW_BANDS, top: {kind: 'dormer', t: -9}, wide: [{t: 4.45, w: 0.85}, {t: 6.85, w: 0.85}], pipe: 3.35, g: {street: side, piers: true, shops: [{t0: 3.5, t1: 5.1, y0: 0.7, y1: 2.8, col: STONE, fascia: 0.1}, {t0: 8.55, t1: 10.9, y0: 0.7, y1: 2.8, col: STONE, fascia: 0.1}],
      windows: [{t: 1.15, w: 1.05, sill: 0.95, head: 2.85, arch: false}], doors: [{t0: 6.45, t1: 7.3}]}}, [0, ROOF.lean]);
    hip(s, k, ROOF, L, L - ROOF.lean); awning(s, 0.2, L - 0.15);
    for (const [t0, t1] of [[1.88, 3.22], [9.5, 10.75]]) { s.box(t0, t1, E - 0.6, 17.0, -0.75, 0.03, k.wall); s.box(t0 - 0.05, t1 + 0.05, 17.0, 17.12, -0.8, 0.08, STONE); }
    // the cut-off corner; ironwork in the door green, as on the other narrow corners
    const c = new Pen(b, {a: c0, b: c1}), CW = length(c.f), t = CW / 2, q: Pt[][] = [], attic: Pt[][] = [], y = 16.25, outline: Pt[] = [[0, E], [0, y], [CW, y], [CW, E]];
    for (const x of U) { balconyDoors(c, q, k, {t, w: 1.05, foot: x.floor + 0.02, head: x.head, ...FLAT(1.05)}); balcony(c, {...k, iron: 'green', sill: 'green'}, {t, w: CW - 0.04, top: x.floor, corbel: 'bracket'}); }
    window(c, attic, k, t, {sill: 13.95, head: 15.35}, 1.0, false);
    brickFront(c, k, rect(0, CW, FOOT, y), [...q, ...attic]); bands(c, YELLOW, YELLOW_BANDS.bandYs, 0, CW, q, 0.12, 0.008);
    gable(c, k, {top: outline, foot: 13.5, holes: attic, coping: STONE, hoist: {t, y: 15.75}}); attics(c, 0, CW, y, E, k.wall);
    ground(c, CW, {doors: [{t0: t - 0.5, t1: t + 0.5}]}); awning(c, 0.1, CW - 0.1);
    blockBody(b, [back, c0, c1, v[7], [-35.86, 15.33]], [0, 1, 2], HOUSE, k.wall, 'copper');
  }
}
