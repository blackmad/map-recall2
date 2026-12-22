/**
 * De Clercqstraat 84-108, the sunny side beyond the canal (1906-1914): eleven houses and three street corners. Nos. 84-88 have shallow arches between
 * grey stone blocks, nos. 90-94 the same under a terracotta eaves and stepped gables, nos. 96-108 broad arched balcony doors and open stair porches.
 * Built from amsterdam-1900/pieces.ts, the shop storey of clercq-95-builder.ts and the white eaves of clercq-79-builder.ts.
 *
 * Sizes were read off rectified panoramas of 2025-06-18 to 2025-07-31, the side streets of 2024-12-11 and the canal side from across the water
 * (Gemeente Amsterdam, CC BY 4.0). A tree hides the left half of no. 98: two windows are taken there. Seen from the street the numbers fall from left to right.
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './hand-block-kit';
import {archedLight, archRing, balcony, balconyDoors, bayWindow, blockBody, brickEaves, brickFront, dormer, downpipe, gable, glazingBars, hip, mansard, Pen, rect, sashWindow, springers, stairPorch, tripleDoors,
  type Col, type HouseFrame, type Look, type Pt, type Slope} from './amsterdam-1900/pieces';
import {FOOT, ground, length, type Ground} from './clercq-95-builder';
import {eaves} from './clercq-79-builder';
import {flatDormer} from './clercq-even-builder';

const RED: Look = {wall: 'brick', arch: 'greyBrick', frame: 'frame', sash: 'frame', sill: 'stone', iron: 'dark', trim: 'white', roof: 'slate', glass: 'glass'};
const DARK: Look = {...RED, wall: 'greyBrick', arch: 'greyBrick'}, WARM: Look = {...RED, wall: 'sandstone'};
const STONE: Col = 'stone', PAINT: Col = 'white', GREY: Col = 'concrete', TRIM: Col = 'ochre', WOOD: Col = 'bronze', TERRA: Col = 'red';
export type Floor = {sill: number; head: number; floor: number};
const S: Floor[] = [{sill: 4.35, head: 6.5, floor: 3.98}, {sill: 7.5, head: 9.65, floor: 7.1}, {sill: 10.75, head: 12.9, floor: 10.4}];
const E = 14.2, ROOF: Slope = {eaves: E, roof: 15.75, lean: 0.8}, HOUSE = {eaves: E, roof: ROOF.roof, lean: ROOF.lean};
const BARE = {rise: 0.03, ring: {th: 0.02}};

/** Windows side by side under one shallow arch between stone blocks; `square` for the straight heads of a top floor. */
export function arched(p: Pen, holes: Pt[][], k: Look, t: number, w: number, s: {sill: number; head: number}, o: {n?: number; square?: boolean; bars?: boolean; ears?: Col} = {}) {
  const n = o.n ?? 1, g = w / n;
  for (let i = 0; i < n; i++) { const q = {t: t - w / 2 + g * (i + 0.5), w: g - (n > 1 ? 0.03 : 0), sill: s.sill, head: s.head}; sashWindow(p, holes, k, {...q, ...BARE}); if (o.bars) glazingBars(p, k, q); }
  crown(p, k, t, w, s.head, o.square, o.ears);
}
export function crown(p: Pen, k: Look, t: number, w: number, head: number, square = false, ears: Col = STONE) {
  if (square) { p.face(rect(t - w / 2 - 0.02, t + w / 2 + 0.02, head + 0.08, head + 0.4), [], 0.014, k.arch); for (const x of [t - w / 2 - 0.24, t + w / 2]) p.face(rect(x, x + 0.24, head - 0.05, head + 0.42), [], 0.02, ears); return; }
  const h = {t, w: w + 0.02, sill: head - 1, spring: head + 0.07, crown: head + 0.07 + Math.min(0.3, w * 0.17)};
  archRing(p, h, k.arch, {th: 0.24}); springers(p, h, ears);
}
/** Balcony doors: a single pair, or `wide` ones with side lights under a broad arch. */
function doors(p: Pen, holes: Pt[][], k: Look, t: number, s: Floor, o: {w?: number; wide: number; square?: boolean; bars?: boolean}) {
  const w = o.w ?? 1.08;
  if (w > 1.6 && !o.square) {
    archedLight(p, holes, k, {t, w, sill: s.floor + 0.05, spring: s.head - 0.08, crown: s.head + 0.28}, {posts: [t - w * 0.23, t, t + w * 0.23], ring: {th: 0.24}});
    p.box(t - w / 2 + 0.08, t + w / 2 - 0.08, s.head - 0.62, s.head - 0.54, -0.2, -0.07, k.frame);
    springers(p, {t, w, sill: s.sill, spring: s.head - 0.02, crown: s.head + 0.28}, STONE);
  } else if (w > 1.6) { tripleDoors(p, holes, k, {t, w, foot: s.floor + 0.05, head: s.head}); crown(p, k, t, w, s.head, true); }
  else { balconyDoors(p, holes, k, {t, w, foot: s.floor + 0.02, head: s.head, ...BARE}); if (o.bars) glazingBars(p, k, {t, w, sill: s.sill, head: s.head}, 0.7); crown(p, k, t, w, s.head, o.square); }
  balcony(p, k, {t, w: o.wide, top: s.floor, corbel: 'bracket'});
}

export interface Gable {l: number; r: number; shoulder: number; line: Pt[]; lights: (attic: Pt[][]) => void; hoist?: number; coping?: Col; /** where its highest point stands, halfway by default */ peak?: number}
/** Gable outlines between l and r: a point, a bell, a stepped crown. */
export const point = (l: number, r: number, sh: number, top: number, e = E): Pt[] => [[l, e], [l, sh], [(l + r) / 2 - 0.16, top], [(l + r) / 2 + 0.16, top], [r, sh], [r, e]];
const bell = (l: number, r: number, sh: number, top: number): Pt[] => { const m = (l + r) / 2, h = (r - l) / 2; return [[l, E], [l, sh - 0.5], ...([[0.86, sh], [0.66, sh + 0.45], [0.58, sh + 0.8], [0.2, top - 0.25], [0, top]] as Pt[]).flatMap(([u, y]) => u ? [[m - u * h, y] as Pt] : [[m, y] as Pt]), ...([[0.2, top - 0.25], [0.58, sh + 0.8], [0.66, sh + 0.45], [0.86, sh]] as Pt[]).map(([u, y]) => [m + u * h, y] as Pt), [r, sh - 0.5], [r, E]]; };
const stepped = (l: number, r: number, sh: number, top: number): Pt[] => { const m = (l + r) / 2, q = (r - l) * 0.27; return [[l, E], [l, sh], [m - q, sh + 0.85], [m - q, top], [m + q, top], [m + q, sh + 0.85], [r, sh], [r, E]]; };

export interface Rest {k: Look; /** another row's roof, eaves and the start of the upper wall */ slope?: Slope; lip?: (p: Pen, t0: number, t1: number) => void; from?: number; plainDormers?: boolean; gables?: Gable[]; dormers?: {t: number; w: number}[]; g: Ground; open?: Pt[][]; pipe?: number; terra?: boolean; ends?: [number, number]}
/** Everything round the openings: brick sheet, gables, eaves, roof, dormers, shop storey. */
export function finish(p: Pen, holes: Pt[][], o: Rest) {
  const {k} = o, slope = o.slope ?? ROOF, e = slope.eaves, x0 = o.from ?? 0, W = length(p.f), attic: Pt[][] = [], [e0, e1] = o.ends ?? [0, 0];
  let spans: Pt[] = [[x0, W]];
  const top: Pt[] = [];
  for (const q of o.gables ?? []) {
    q.lights(attic); top.push(...q.line);
    spans = spans.flatMap(([a, z]) => ([[a, Math.min(z, q.l)], [Math.max(a, q.r), z]] as Pt[]).filter(([u, v]) => v - u > 0.12));
  }
  const line = [...(top.length && top[0][0] < x0 + 0.02 ? [] : [[x0, e] as Pt]), ...top, ...(top.length && top[top.length - 1][0] > W - 0.02 ? [] : [[W, e] as Pt])];
  brickFront(p, k, [[x0, o.g.foot ?? FOOT], [W, o.g.foot ?? FOOT], ...line.reverse()], [...holes, ...attic]);
  for (const q of o.gables ?? []) {
    const own = attic.filter(h => h[0][0] > q.l && h[0][0] < q.r);
    gable(p, k, {top: q.line, foot: Math.min(e - 0.8, ...own.flat().map(v => v[1] - 0.15)), holes: own, coping: q.coping ?? STONE, ...(q.hoist ? {hoist: {t: (q.l + q.r) / 2, y: q.hoist}} : {})});
    const y = q.line[1][1], yr = q.line[q.line.length - 2][1];
    // cheeks and the roof behind, up to the ridge; at a street corner the next front closes the end, and a cheek would lie before its windows
    if (!(e0 && q.l < x0 + 0.12)) p.quad([q.l, e - 0.2, -2.2], [q.l, e - 0.2, 0], [q.l, y, 0], [q.l, y, -2.2], k.wall);
    if (!(e1 && q.r > W - 0.12)) p.quad([q.r, e - 0.2, 0], [q.r, e - 0.2, -2.2], [q.r, yr, -2.2], [q.r, yr, 0], k.wall);
    const m = q.peak ?? (q.l + q.r) / 2, ridge = Math.max(...q.line.map(v => v[1])) - 0.35;
    if (m > q.l + 0.05) p.quad([q.l, y, -0.3], [m, ridge, -0.3], [m, ridge, -2.2], [q.l, y, -2.2], 'slate');
    if (m < q.r - 0.05) p.quad([m, ridge, -0.3], [q.r, yr, -0.3], [q.r, yr, -2.2], [m, ridge, -2.2], 'slate');
  }
  for (const [t0, t1] of spans) {
    if (o.lip) o.lip(p, t0, t1); else if (o.terra) brickEaves(p, {...k, trim: TRIM, arch: TERRA}, t0, t1, e, 0.5); else eaves(p, t0, t1, e);
    const a = Math.max(t0, x0 + e0), z = Math.min(t1, W - e1);
    if (z > a) mansard(p, k, slope, [[a, z]]);
  }
  // a gable that runs up to the corner stands before the hip, which would cut through its windows
  if (e0 && !o.gables?.some(q => q.l < x0 + 0.12)) hip(p, k, slope, x0, x0 + e0);
  if (e1 && !o.gables?.some(q => q.r > W - 0.12)) hip(p, k, slope, W, W - e1);
  for (const v of o.dormers ?? []) if (o.plainDormers) flatDormer(p, k, v.t, v.w, 2, e + 0.15, e + 1.15); else dormer(p, {...k, trim: TRIM}, slope, {t: v.t, w: v.w, y0: e + 0.2, y1: e + 1.35});
  ground(p, W, {...o.g, open: o.open, wall: k.wall, doors: o.g.doors?.map(d => ({...d, flat: true}))});
  if (o.pipe !== undefined) downpipe(p, k, o.pipe, 0.3, e - 0.4);
}
export function body(b: BuildingTools, f: HouseFrame, k: Look, party: number[] = [], slope: Slope = ROOF, d = 11.5) {
  const l = length(f), n: P2 = [-(f.b[1] - f.a[1]) / l * d, (f.b[0] - f.a[0]) / l * d];
  blockBody(b, [f.a, f.b, [f.b[0] - n[0], f.b[1] - n[1]], [f.a[0] - n[0], f.a[1] - n[1]]], [0], {eaves: slope.eaves, roof: slope.roof, lean: slope.lean}, k.wall, 'copper', party);
}
export const light = (p: Pen, k: Look, t: number, w: number, sill = 14.1, head = 15.5, n = 1) => (attic: Pt[][]) => { for (let i = 0; i < n; i++) { const g = w / n; sashWindow(p, attic, k, {t: t - w / 2 + g * (i + 0.5), w: g - 0.02, sill, head, ...BARE}); } };
const win = (t: number, w: number, sill = 0.95, head = 3.1) => ({t, w, sill, head, arch: false});

export function buildClercq84Row(_w: number, _d: number, b: BuildingTools) {
  const mk = (a: P2, z: P2) => { const p = new Pen(b, {a, b: z}); return {p, W: length(p.f), holes: [] as Pt[][]}; };
  // no. 84, the corner on the Bilderdijkkade
  {
    const k = RED, west: P2 = [-1.07, 7.19], c0: P2 = [3.83, 5.55], c1: P2 = [4.59, 3.81], back: P2 = [-1.12, -9.93], F = mk(west, c0), C = mk(c0, c1), Z = mk(c1, back);
    for (const [i, s] of S.entries()) {
      for (const t of [0.85, 3.5]) arched(F.p, F.holes, k, t, 1.1, s, {square: i > 1});
      doors(C.p, C.holes, {...k, iron: 'green', sill: 'green'}, C.W / 2, s, {w: 1.0, wide: C.W - 0.04, square: i > 1});
      arched(Z.p, Z.holes, k, 2.1, 1.08, s, {square: i > 1}); arched(Z.p, Z.holes, k, 6.7, 1.95, s, {n: 2, square: i > 1}); arched(Z.p, Z.holes, k, 10.75, 1.6, s, {n: 2, square: i > 1}); arched(Z.p, Z.holes, k, 13.35, 1.05, s, {square: i > 1});
    }
    finish(F.p, F.holes, {k, dormers: [{t: 0.95, w: 0.85}], ends: [0, ROOF.lean], pipe: 0.08, g: {shops: [{t0: 1.55, t1: 4.35, y0: 0.5, y1: 2.85, col: GREY, fascia: 0.7}], doors: [{t0: 0.2, t1: 0.95}]}});
    finish(C.p, C.holes, {k, gables: [{l: 0, r: C.W, shoulder: 15.2, line: point(0, C.W, 15.2, 16.4), lights: light(C.p, k, C.W / 2, 0.95, 13.85, 15.0), hoist: 15.5}], g: {doors: [{t0: C.W / 2 - 0.48, t1: C.W / 2 + 0.48}]}});
    finish(Z.p, Z.holes, {k, dormers: [{t: 4.4, w: 0.85}, {t: 8.8, w: 0.85}], ends: [ROOF.lean, 0], pipe: 9.4, g: {street: 'Bilderdijkkade', piers: true, shops: [{t0: 0.8, t1: 3.4, y0: 0.5, y1: 2.85, col: GREY, fascia: 0.7}], windows: [win(6.2, 1.05), win(7.3, 1.05), win(10.75, 1.1), win(13.35, 1.05)]}});
    blockBody(b, [west, c0, c1, back, [-9.38, -6.49]], [0, 1, 2], HOUSE, k.wall, 'copper');
  }
  // no. 86, homes down to the pavement
  {
    const k = DARK, {p, holes} = mk([-8.62, 9.78], [-1.07, 7.19]);
    for (const [i, s] of S.entries()) { for (const t of [0.66, 4.72, 6.68]) arched(p, holes, k, t, 1.1, s, {square: i > 1}); doors(p, holes, k, 2.65, s, {wide: 1.95, square: i > 1}); }
    finish(p, holes, {k, gables: [{l: 1.55, r: 3.75, shoulder: 15.8, line: point(1.55, 3.75, 15.8, 16.75), lights: light(p, k, 2.65, 1.0), hoist: 15.85}], dormers: [{t: 6.6, w: 0.85}], pipe: 0.1, g: {windows: [win(0.75, 1.1), win(2.7, 1.1), win(5.65, 1.1)], doors: [{t0: 3.75, t1: 4.55}, {t0: 6.65, t1: 7.45}]}});
    body(b, p.f, k);
  }
  // no. 88, broad balcony doors under a broad gable
  {
    const k = DARK, {p, W, holes} = mk([-16.26, 12.53], [-8.62, 9.78]);
    for (const [i, s] of S.entries()) { for (const t of [0.95, 2.7]) arched(p, holes, k, t, 1.08, s, {square: i > 1}); doors(p, holes, k, 5.85, s, {w: 2.15, wide: 2.95, square: true}); }
    finish(p, holes, {k, gables: [{l: 4.35, r: 7.4, shoulder: 16.0, line: point(4.35, 7.4, 16.0, 16.9), lights: light(p, k, 5.87, 1.75, 14.1, 15.4, 3), hoist: 16.0}], pipe: W - 0.1, g: {windows: [win(2.2, 1.2), win(5.35, 1.05), win(6.42, 1.05)], doors: [{t0: 0.1, t1: 0.9}, {t0: 3.15, t1: 3.95}]}});
    body(b, p.f, k);
  }
  // nos. 90 and 92, terracotta eaves and stepped gables
  {
    const k = WARM, {p, holes} = mk([-23.83, 15.3], [-16.26, 12.53]);
    for (const s of S) { for (const t of [0.95, 2.6]) arched(p, holes, k, t, 1.15, s); doors(p, holes, k, 5.6, s, {w: 2.4, wide: 3.6}); }
    finish(p, holes, {k, terra: true, gables: [{l: 3.75, r: 7.5, shoulder: 16.2, line: stepped(3.75, 7.5, 16.2, 18.1), lights: light(p, k, 5.62, 2.0, 14.35, 16.0, 3), hoist: 17.2}], dormers: [{t: 1.75, w: 0.9}], pipe: 0.08, g: {col: WOOD, paint: [[0.1, 7.9]], shops: [{t0: 0.45, t1: 4.75, y0: 0.4, y1: 2.65, col: WOOD, fascia: 0.95}], doors: [{t0: 5.2, t1: 6.05, leaf: WOOD}, {t0: 6.2, t1: 7.05, leaf: WOOD}]}});
    body(b, p.f, k);
  }
  {
    const k = WARM, {p, W, holes} = mk([-31.42, 18.0], [-23.83, 15.3]);
    for (const s of S) { for (const t of [0.78, 2.9]) arched(p, holes, k, t, 1.2, s); doors(p, holes, k, 5.8, s, {w: 2.2, wide: 3.2}); }
    finish(p, holes, {k, terra: true, gables: [{l: 4.1, r: 7.6, shoulder: 16.2, line: stepped(4.1, 7.6, 16.2, 18.1), lights: light(p, k, 5.85, 1.8, 14.4, 15.8, 2), hoist: 17.2}], dormers: [{t: 1.9, w: 0.9}], g: {col: GREY, paint: [[0, W]], piers: true, shops: [{t0: 1.55, t1: 3.65, y0: 0.5, y1: 2.6, col: GREY, fascia: 0.2}, {t0: 4.4, t1: 7.4, y0: 0.5, y1: 2.6, col: GREY, fascia: 0.2}], doors: [{t0: 0.1, t1: 0.9}]}});
    body(b, p.f, k);
  }
  // no. 94, the corner on the Agatha Dekenstraat side: a white bay runs up the cut-off corner
  {
    const k = WARM, back: P2 = [-42.64, 7.58], c0: P2 = [-37.93, 19.01], c1: P2 = [-36.27, 19.74], east: P2 = [-31.42, 18.0], Z = mk(back, c0), C = mk(c0, c1), F = mk(c1, east), c = C.W / 2;
    for (const s of S) {
      arched(F.p, F.holes, k, 1.3, 2.0, s, {n: 2}); arched(F.p, F.holes, k, 3.7, 0.9, s);
      arched(Z.p, Z.holes, k, 1.9, 2.05, s, {n: 2}); doors(Z.p, Z.holes, k, 6.0, s, {w: 2.3, wide: 3.5}); arched(Z.p, Z.holes, k, 10.45, 2.05, s, {n: 2});
    }
    finish(F.p, F.holes, {k, terra: true, dormers: [{t: 1.5, w: 0.9}], ends: [ROOF.lean, 0], g: {col: GREY, paint: [[0, F.W]], shops: [{t0: 0.3, t1: 2.75, y0: 0.5, y1: 2.6, col: GREY, fascia: 0.2}], doors: [{t0: 3.35, t1: 4.15}]}});
    finish(Z.p, Z.holes, {k, terra: true, gables: [{l: 4.1, r: 7.85, shoulder: 16.4, line: stepped(4.1, 7.85, 16.4, 18.3), lights: light(Z.p, k, 5.97, 2.0, 14.5, 16.1, 3), hoist: 17.4}], dormers: [{t: 2.2, w: 0.9}, {t: 10.3, w: 0.9}], ends: [0, ROOF.lean],
      g: {street: 'Agatha Dekenstraat', paint: [[0, Z.W]], piers: true, shops: ([[0.7, 3.0], [4.8, 7.15], [8.8, 11.75]] as Pt[]).map(([t0, t1]) => ({t0, t1, y0: 0.5, y1: 2.6, col: PAINT, fascia: 0.2}))}});
    bayWindow(C.p, {...k, trim: TRIM}, {t: c, w: C.W - 0.1, foot: 3.95, depth: 0.5, storeys: [{sill: 4.75, head: 6.8, top: 7.4}, {sill: 8.0, head: 10.1, top: 10.8}, {sill: 11.4, head: 13.6, top: 14.6}]});
    const tower: Pt[] = [[0, E], [0, 17.0], [0.12, 17.0], [0.12, 18.2], [C.W - 0.12, 18.2], [C.W - 0.12, 17.0], [C.W, 17.0], [C.W, E]];
    finish(C.p, [], {k, gables: [{l: 0, r: C.W, shoulder: 17.0, line: tower, lights: a => archedLight(C.p, a, k, {t: c, w: 0.8, sill: 14.95, spring: 15.7, crown: 16.05}, {bars: 'post'})}], g: {paint: [[0, C.W]], doors: [{t0: c - 0.48, t1: c + 0.48}]}});
    blockBody(b, [back, c0, c1, east, [-36.25, 4.92]], [0, 1, 2], HOUSE, k.wall, 'copper');
  }
}

export function buildClercq96Row(_w: number, _d: number, b: BuildingTools) {
  const mk = (a: P2, z: P2) => { const p = new Pen(b, {a, b: z}); return {p, W: length(p.f), holes: [] as Pt[][]}; }, k = RED, bars = true;
  // nos. 96 and 98: a bell gable, and the cut-off corner with its balconies
  {
    const west: P2 = [-1.57, 7.58], c0: P2 = [5.61, 5.02], c1: P2 = [6.4, 3.29], back: P2 = [1.29, -8.94], F = mk(west, c0), C = mk(c0, c1), Z = mk(c1, back), c = C.W / 2;
    for (const s of S) {
      for (const t of [0.95, 2.35]) arched(F.p, F.holes, k, t, 1.02, s, {square: true}); arched(F.p, F.holes, k, 5.05, 1.25, s, {square: true});
      doors(C.p, C.holes, {...k, iron: 'green', sill: 'green'}, c, s, {w: 1.02, wide: C.W - 0.04, square: true});
      for (const t of [2.65, 6.3, 8.05]) arched(Z.p, Z.holes, k, t, 1.12, s, {square: true}); arched(Z.p, Z.holes, k, 11.2, 1.65, s, {n: 2, square: true});
    }
    finish(F.p, F.holes, {k, gables: [{l: 3.6, r: 6.5, shoulder: 15.3, line: bell(3.6, 6.5, 15.3, 17.0), lights: light(F.p, k, 5.05, 1.25, 13.9, 15.1), hoist: 16.0}], ends: [0, ROOF.lean], g: {paint: [[0, F.W]], shops: [{t0: 3.05, t1: 6.5, y0: 0.6, y1: 2.85, col: PAINT, fascia: 0.7}], windows: [win(0.95, 0.95, 1.7, 3.1), win(2.2, 0.95, 1.7, 3.1)]}});
    finish(C.p, C.holes, {k, g: {paint: [[0, C.W]], doors: [{t0: c - 0.48, t1: c + 0.48, leaf: PAINT}]}});
    finish(Z.p, Z.holes, {k, gables: [{l: 1.2, r: 4.1, shoulder: 15.3, line: bell(1.2, 4.1, 15.3, 17.0), lights: light(Z.p, k, 2.65, 1.12, 13.9, 15.1)}], dormers: [{t: 7.2, w: 0.75}, {t: 11.1, w: 0.75}], ends: [ROOF.lean, 0], pipe: 9.5,
      g: {street: 'Agatha Dekenstraat', paint: [[0, 4.7]], piers: true, shops: [{t0: 0.8, t1: 4.4, y0: 0.6, y1: 2.85, col: PAINT, fascia: 0.7}], windows: [win(6.3, 1.12), win(8.05, 1.12), win(10.78, 0.8), win(11.62, 0.8)]}});
    Z.p.box(4.15, 5.45, E - 0.6, 17.1, -0.75, 0.03, k.wall); Z.p.box(4.1, 5.5, 17.1, 17.22, -0.8, 0.08, STONE);
    blockBody(b, [west, c0, c1, back, [-6.73, -5.7]], [0, 1, 2], HOUSE, k.wall, 'copper');
  }
  // nos. 100 and 102: one front of 14 metres, the stairs in the middle
  {
    const {p, W, holes} = mk([-15.15, 12.36], [-1.57, 7.58]);
    for (const s of S) { doors(p, holes, k, 1.8, s, {w: 2.35, wide: 3.2}); arched(p, holes, k, 4.8, 1.4, s, {n: 2, bars}); arched(p, holes, k, 9.3, 1.35, s, {n: 2, bars}); doors(p, holes, k, 12.4, s, {w: 2.35, wide: 3.2}); }
    const open = stairPorch(p, holes, k, {at: 'middle', t: 7.05, w: 1.15});
    finish(p, holes, {k, open, gables: [{l: 10.9, r: 13.95, shoulder: 15.5, line: point(10.9, 13.95, 15.5, 16.95), lights: a => archedLight(p, a, k, {t: 12.42, w: 1.1, sill: 13.9, spring: 15.3, crown: 15.7}, {bars: 'post'}), hoist: 16.0}], dormers: [{t: 4.85, w: 1.45}], pipe: 0.08,
      g: {paint: [[0, 6.35], [7.75, W]], shops: [{t0: 0.4, t1: 4.4, y0: 0.55, y1: 2.85, col: PAINT, fascia: 0.7}, {t0: 9.45, t1: 13.4, y0: 0.55, y1: 2.85, col: PAINT, fascia: 0.7}], doors: [{t0: 4.95, t1: 5.8, leaf: PAINT}, {t0: 8.2, t1: 9.05, leaf: PAINT}]}});
    body(b, p.f, k);
  }
  // no. 104: a gable the width of the house
  {
    const {p, W, holes} = mk([-21.28, 14.54], [-15.15, 12.36]);
    for (const [i, s] of S.entries()) { if (i) arched(p, holes, k, 1.15, 1.5, s, {n: 2, bars}); else arched(p, holes, k, 1.5, 1.0, s, {bars}); doors(p, holes, k, 3.45, s, {wide: 1.9, bars}); arched(p, holes, k, 5.25, 1.1, s, {bars}); }
    const open = stairPorch(p, holes, k, {at: 'left', t: 0, w: 1.25});
    finish(p, holes, {k, open, gables: [{l: 0, r: W, shoulder: 15.0, line: point(0, W, 15.0, 17.5), lights: a => { archedLight(p, a, k, {t: W / 2, w: 1.05, sill: 13.75, spring: 15.4, crown: 15.8}, {bars: 'post'}); for (const t of [W / 2 - 1.25, W / 2 + 1.25]) sashWindow(p, a, k, {t, w: 0.55, sill: 13.75, head: 15.0, ...BARE}); }, hoist: 16.4}],
      g: {paint: [[0.7, W]], shops: [{t0: 1.95, t1: 6.1, y0: 0.6, y1: 2.85, col: PAINT, fascia: 0.7}], doors: [{t0: 0.95, t1: 1.7, leaf: PAINT}]}});
    body(b, p.f, k, [3]);
  }
  // no. 106: the same house the other way round, a broad white dormer
  {
    const {p, W, holes} = mk([-27.42, 16.72], [-21.28, 14.54]);
    for (const [i, s] of S.entries()) { arched(p, holes, k, 0.88, 1.12, s, {bars}); doors(p, holes, k, 2.8, s, {wide: 1.9, bars}); if (i) arched(p, holes, k, 4.95, 1.5, s, {n: 2, bars}); else arched(p, holes, k, 4.7, 1.0, s, {bars}); }
    const open = stairPorch(p, holes, k, {at: 'right', t: W, w: 1.25});
    finish(p, holes, {k, open, dormers: [{t: 1.85, w: 1.45}], pipe: 0.08, g: {paint: [[0, W - 0.7]], shops: [{t0: 0.35, t1: 5.1, y0: 0.55, y1: 2.85, col: PAINT, fascia: 0.7}]}});
    body(b, p.f, k, [1]);
  }
  // no. 108: its own stairs, the gable over the wide windows
  {
    const {p, W, holes} = mk([-33.55, 18.9], [-27.42, 16.72]);
    for (const [i, s] of S.entries()) { if (i) arched(p, holes, k, 1.15, 1.5, s, {n: 2, bars}); else arched(p, holes, k, 1.95, 1.0, s, {bars}); doors(p, holes, k, 3.67, s, {wide: 1.9, bars}); arched(p, holes, k, 5.3, 1.12, s, {bars}); }
    const open = stairPorch(p, holes, k, {at: 'middle', t: 0.62, w: 0.9});
    finish(p, holes, {k, open, gables: [{l: 0, r: 2.3, shoulder: 15.6, line: point(0, 2.3, 15.6, 16.9), lights: a => archedLight(p, a, k, {t: 1.15, w: 1.1, sill: 13.9, spring: 15.35, crown: 15.75}, {bars: 'post'}), hoist: 16.05}], pipe: W - 0.08,
      g: {paint: [[1.12, W]], shops: [{t0: 2.75, t1: 5.85, y0: 0.7, y1: 2.85, col: PAINT, fascia: 0.7}], doors: [{t0: 1.45, t1: 2.35, leaf: PAINT}]}});
    body(b, p.f, k);
  }
}
