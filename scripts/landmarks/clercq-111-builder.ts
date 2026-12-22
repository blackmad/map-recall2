/**
 * De Clercqstraat 111-129 (1911): nine houses and the two street corners. Nos. 115, 119 and 123 are one design, 117 and 121 another; the houses above
 * the shops are reached by open stairs behind brick arches, most of them shared by two neighbours. No. 111 and 113 are one design of double balcony doors.
 * Built from amsterdam-1900/pieces.ts, the shop storey of clercq-95-builder.ts and the white eaves of clercq-79-builder.ts.
 *
 * Sizes were read off rectified panoramas of 2025-06-18 and 2025-07-31 (Gemeente Amsterdam, CC BY 4.0); a street tree hides no. 117, whose upper floors
 * follow its twin no. 121. y = 0 is the pavement.
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './hand-block-kit';
import {archedLight, archPoints, archRing, balcony, balconyDoors, blockBody, brickFront, curvedCornice, dormer, downpipe, gable, glazingBars, hip, mansard, Pen, rect, roofLight, sashWindow, stairPorch, tripleDoors,
  type Col, type HouseFrame, type Look, type Pt, type Slope} from './amsterdam-1900/pieces';
import {FOOT, ground, length, type Ground} from './clercq-95-builder';
import {attics, eaves} from './clercq-79-builder';
import source from './clercq-111-129-footprints.json';

const BROWN: Look = {wall: 'brick', arch: 'greyBrick', frame: 'frame', sash: 'frame', sill: 'stone', iron: 'dark', trim: 'white', roof: 'slate', glass: 'glass'};
const DARK: Look = {...BROWN, wall: 'greyBrick', arch: 'brick'};
const STONE: Col = 'stone', YELLOW: Col = 'gold', PAINT: Col = 'white', GREY: Col = 'concrete';
// 'ochre' is the off-white of eaves, dormers and gable tops: 'white' and 'frame' are read as windows by the openings check
const TRIM: Col = 'ochre';
const S = [{sill: 4.4, head: 6.5, floor: 4.02}, {sill: 7.55, head: 9.7, floor: 7.1}, {sill: 10.8, head: 12.95, floor: 10.45}];
const E = 14.2, ROOF: Slope = {eaves: E, roof: 15.75, lean: 0.8}, HOUSE = {eaves: E, roof: ROOF.roof, lean: ROOF.lean};

/** The lintel of this row: a flat brick course between two stone blocks, with a touch of yellow brick beside the glass. */
function lintel(p: Pen, a: number, z: number, head: number, sill: number) {
  for (const x of [a - 0.2, z]) {
    p.face(rect(x, x + 0.2, head - 0.02, head + 0.36), [], 0.02, STONE);
    for (const y of [sill + 0.1, head - 0.75]) p.face(rect(x - 0.04, x + 0.24, y, y + 0.09), [], 0.008, YELLOW);
  }
}
const FLAT = (w: number) => ({rise: 0.03, ring: {th: 0.3, reach: w / 2}});
/** One column of windows, small panes in the upper light. */
function windows(p: Pen, holes: Pt[][], k: Look, t: number, w = 1.04, floors = S, edges = true) {
  for (const s of floors) { sashWindow(p, holes, k, {t, w, ...s, ...FLAT(w)}); glazingBars(p, k, {t, w, ...s}); if (edges) lintel(p, t - w / 2, t + w / 2, s.head, s.sill); }
}
/** Two windows side by side under one lintel. */
function twins(p: Pen, holes: Pt[][], k: Look, l: number, r: number, w = 0.9, floors = S) {
  windows(p, holes, k, l, w, floors, false); windows(p, holes, k, r, w, floors, false);
  for (const s of floors) lintel(p, l - w / 2, r + w / 2, s.head, s.sill);
}
/** Single balcony doors on every floor. */
function doors(p: Pen, holes: Pt[][], k: Look, t: number, w = 1.08, wide = 1.85) {
  for (const s of S) { balconyDoors(p, holes, k, {t, w, foot: s.floor + 0.02, head: s.head, ...FLAT(w)}); glazingBars(p, k, {t, w, sill: s.sill, head: s.head}, 0.7); lintel(p, t - w / 2, t + w / 2, s.head, s.sill + 0.6); balcony(p, k, {t, w: wide, top: s.floor, corbel: 'bracket'}); }
}
/** Two pairs of doors sharing a balcony; the balcony above stands on two small brick arches. `from` is the first floor with a balcony. */
function pairs(p: Pen, holes: Pt[][], k: Look, l: number, r: number, o: {from: number; arches: boolean}) {
  const w = 0.92, m = (l + r) / 2, half = (r - l) / 2 + w / 2 + 0.38;
  for (const [i, s] of S.entries()) {
    for (const t of [l, r]) {
      if (i < o.from) sashWindow(p, holes, k, {t, w, ...s, ...FLAT(w)}); else balconyDoors(p, holes, k, {t, w, foot: s.floor + 0.02, head: s.head, ...FLAT(w)});
      glazingBars(p, k, {t, w, sill: s.sill, head: s.head}, i < o.from ? undefined : 0.7);
    }
    if (i >= o.from) balcony(p, k, {t: m, w: 2 * half, top: s.floor, corbel: 'bracket'});
    const up = S[i + 1]?.floor;
    if (!up || !o.arches) { lintel(p, l - w / 2, r + w / 2, s.head, s.sill + 0.6); continue; }
    const y0 = s.head - 0.05, y1 = up - 0.22, spring = s.head + 0.02, crown = spring + 0.28, g = r - l - w;
    p.slab([[m - half + 0.05, y0], [l - w / 2, y0], ...archPoints(l, w, spring, crown), [l + w / 2, y0], [r - w / 2, y0], ...archPoints(r, w, spring, crown), [r + w / 2, y0], [m + half - 0.05, y0], [m + half - 0.05, y1], [m - half + 0.05, y1]], 0, 0.42, k.arch);
    for (const [a, z] of [[m - half + 0.07, l - w / 2 - 0.02], [m - g / 2 + 0.02, m + g / 2 - 0.02], [r + w / 2 + 0.02, m + half - 0.07]] as Pt[]) { p.box(a, z, y0 - 0.22, y0, 0, 0.3, k.arch); p.box(a, z, y0 - 0.42, y0 - 0.22, 0, 0.16, k.arch); }
  }
}

interface Top {t: number; h: number; side: number; crown: number; lights: {t: number; w: number}[]}
/** The front's brick up to the eaves, or with a gable under a curved white cornice standing on it. */
function sheet(p: Pen, k: Look, W: number, holes: Pt[][], roof: Col, top?: Top, end = W) {
  const attic: Pt[][] = [], [l, r] = top ? [top.t - top.h, top.t + top.h] : [0, 0];
  const outline: Pt[] = top ? [[l, E], [l, top.side], ...archPoints(top.t, 2 * top.h, top.side, top.crown).slice(1, -1), [r, top.side], [r, E]] : [];
  if (top) for (const v of top.lights) { sashWindow(p, attic, k, {...v, sill: 13.8, head: 15.2, ...FLAT(v.w)}); glazingBars(p, k, {...v, sill: 13.8, head: 15.2}); }
  brickFront(p, k, top ? [[0, FOOT], [W, FOOT], [W, E], ...[...outline].reverse(), [0, E]] : rect(0, W, FOOT, E), [...holes, ...attic]);
  if (top) {
    gable(p, k, {top: outline, foot: 13.4, holes: attic, coping: k.arch, hoist: {t: top.t, y: top.side - 0.15}});
    attics(p, l, r, top.side, E, k.wall);
    curvedCornice(p, TRIM, {t: top.t, w: 2 * top.h, side: top.side, crown: top.crown});
  }
  const spans: Pt[] = top ? [[0, l], [r, W]] : [[0, W]];
  for (const [t0, t1] of spans) eaves(p, t0, t1, E);
  mansard(p, {...k, roof}, ROOF, spans.map(([t0, t1]) => [t0, Math.min(t1, end)]));
}
const loft = (p: Pen, k: Look, t: number, w = 1.05) => dormer(p, {...k, trim: TRIM}, ROOF, {t, w, y0: 14.3, y1: 15.5});
function body(b: BuildingTools, f: HouseFrame, k: Look, depth: number, party: number[] = []) {
  const l = length(f), n: P2 = [-(f.b[1] - f.a[1]) / l * depth, (f.b[0] - f.a[0]) / l * depth];
  blockBody(b, [f.a, f.b, [f.b[0] - n[0], f.b[1] - n[1]], [f.a[0] - n[0], f.a[1] - n[1]]], [0], HOUSE, k.wall, 'copper', party);
}
type Porch = Parameters<typeof stairPorch>[3];

/** Nos. 115, 119 and 123: a window, balcony doors, a window, a narrow gable with a curved top over the doors. */
function curved(b: BuildingTools, f: HouseFrame, o: {c: [number, number, number]; roof: Col; porch: Porch; loft?: number; g: Ground; pipe?: number}) {
  const p = new Pen(b, f), W = length(f), holes: Pt[][] = [], [l, m, r] = o.c, k = BROWN;
  windows(p, holes, k, l); doors(p, holes, k, m); windows(p, holes, k, r);
  const open = stairPorch(p, holes, k, o.porch);
  sheet(p, k, W, holes, o.roof, {t: m, h: 1.0, side: 16.15, crown: 16.55, lights: [{t: m, w: 1.04}]});
  if (o.loft) roofLight(p, {...k, trim: TRIM}, ROOF, o.loft);
  ground(p, W, {...o.g, open});
  if (o.pipe !== undefined) downpipe(p, k, o.pipe, 0.3, E - 0.4);
  body(b, f, k, 12.4, o.porch.at === 'right' ? [1] : o.porch.at === 'left' ? [3] : []);
}
/** Nos. 117 and 121: a window and a pair of balcony doors, a white dormer over the doors. */
function paired(b: BuildingTools, f: HouseFrame, o: {win: number; l: number; r: number; porch: Porch; g: Ground; pipe?: number}) {
  const p = new Pen(b, f), W = length(f), holes: Pt[][] = [], k = BROWN;
  windows(p, holes, k, o.win); pairs(p, holes, k, o.l, o.r, {from: 0, arches: false});
  const open = stairPorch(p, holes, k, o.porch);
  sheet(p, k, W, holes, 'slate');
  loft(p, k, (o.l + o.r) / 2, 1.35); roofLight(p, {...k, trim: TRIM}, ROOF, o.win);
  ground(p, W, {...o.g, open});
  if (o.pipe !== undefined) downpipe(p, k, o.pipe, 0.3, E - 0.4);
  body(b, f, k, 12.4, o.porch.at === 'right' ? [1] : o.porch.at === 'left' ? [3] : []);
}

/** No. 125: broad arched doors on a balcony, twin windows, a pointed gable. */
function pointed(b: BuildingTools, f: HouseFrame) {
  const p = new Pen(b, f), W = length(f), holes: Pt[][] = [], attic: Pt[][] = [], k = DARK, m = 2.3, r = 5.1;
  for (const [i, s] of S.entries()) {
    archedLight(p, holes, k, {t: m, w: 2.4, sill: s.floor + 0.05, spring: s.head - 0.12, crown: s.head + 0.28}, {posts: [m - 0.62, m, m + 0.62], ring: {th: 0.24}});
    p.box(m - 1.1, m + 1.1, s.head - 0.62, s.head - 0.54, -0.2, -0.07, k.frame);
    balcony(p, k, {t: m, w: 2.95, top: s.floor, corbel: 'bracket'});
    if (i < 2) { for (const t of [r - 0.44, r + 0.44]) { sashWindow(p, holes, k, {t, w: 0.84, ...s, rise: 0.03, ring: {th: 0.02}}); glazingBars(p, k, {t, w: 0.84, ...s}); } archRing(p, {t: r, w: 1.8, sill: s.sill, spring: s.head + 0.08, crown: s.head + 0.32}, k.arch, {th: 0.22}); }
    else windows(p, holes, k, r, 1.22, [s], false);
  }
  const l = 0.72, z = 3.92, outline: Pt[] = [[l, E], [l, 15.45], [m, 16.45], [z, 15.45], [z, E]];
  archedLight(p, attic, k, {t: m, w: 2.05, sill: 13.55, spring: 14.95, crown: 15.3}, {posts: [m - 0.5, m + 0.5], ring: {th: 0.2}});
  p.box(m - 0.95, m + 0.95, 14.58, 14.66, -0.2, -0.07, k.frame);
  brickFront(p, k, [[0, FOOT], [W, FOOT], [W, E], ...[...outline].reverse(), [0, E]], [...holes, ...attic]);
  gable(p, k, {top: outline, foot: 13.3, holes: attic, coping: 'green', hoist: {t: m, y: 15.75}});
  attics(p, l, z, 15.45, E, k.wall);
  p.quad([l, 15.45, 0], [m, 16.45, 0], [m, 16.45, -2.2], [l, 15.45, -2.2], 'slate'); p.quad([m, 16.45, 0], [z, 15.45, 0], [z, 15.45, -2.2], [m, 16.45, -2.2], 'slate');
  for (const [t0, t1] of [[0, l], [z, W]] as Pt[]) { eaves(p, t0, t1, E); mansard(p, k, ROOF, [[t0, t1]]); }
  loft(p, k, 5.0, 0.95);
  ground(p, W, {col: GREY, paint: [[0.1, W - 0.1]], shops: [{t0: 0.65, t1: 3.95, y0: 0.75, y1: 2.6, col: 'red', fascia: 1.0}], doors: [{t0: 4.45, t1: 5.1, leaf: 'red', flat: true}, {t0: 5.2, t1: 6.0, leaf: 'red', flat: true}], wall: k.wall});
  downpipe(p, k, W - 0.08, 0.3, E - 0.4);
  body(b, f, k, 13);
}

export function buildClercq111Row(_w: number, _d: number, b: BuildingTools) {
  const R = source.nativeRings as unknown as P2[][];
  // no. 111 and Agatha Dekenstraat: one shop front of brown timber round the corner
  {
    const back: P2 = R[0][6], corner: P2 = R[0][1], k = DARK, WOOD: Col = 'sandstone';
    const p = new Pen(b, {a: corner, b: R[0][3]}), W = length(p.f), holes: Pt[][] = [];
    pairs(p, holes, k, 1.88, 3.07, {from: 1, arches: true}); windows(p, holes, k, 5.9);
    brickFront(p, k, rect(0, W, FOOT, E), holes); eaves(p, 0, W, E); mansard(p, k, ROOF, [[ROOF.lean, W]]); hip(p, k, ROOF, 0, ROOF.lean); loft(p, k, 4.87);
    ground(p, W, {paint: [[0, 5.6]], col: WOOD, shops: [{t0: 2.05, t1: 5.4, y0: 0.55, y1: 2.75, col: WOOD, fascia: 1.2}], doors: [{t0: 0.6, t1: 1.4, leaf: WOOD}, {t0: 5.98, t1: 6.8, leaf: WOOD}], wall: k.wall});
    downpipe(p, k, W - 0.08, 0.3, E - 0.4);
    const s = new Pen(b, {a: back, b: corner}), L = length(s.f), v: Pt[][] = [];
    windows(s, v, k, 1.87); pairs(s, v, k, 5.06, 6.14, {from: 1, arches: true}); windows(s, v, k, 9.2);
    sheet(s, k, L, v, 'slate', {t: 5.6, h: 1.4, side: 16.0, crown: 16.75, lights: [{t: 5.1, w: 0.86}, {t: 6.1, w: 0.86}]}, L - ROOF.lean);
    hip(s, k, ROOF, L, L - ROOF.lean); loft(s, k, 2.0); loft(s, k, 9.1);
    ground(s, L, {street: 'Agatha Dekenstraat', paint: [[0.3, L]], col: WOOD, shops: ([[0.8, 4.05], [4.35, 7.25], [7.55, 10.9]] as Pt[]).map(([t0, t1]) => ({t0, t1, y0: 0.6, y1: 2.75, col: WOOD, fascia: 1.2}))});
    blockBody(b, [back, corner, R[0][3], R[0][4], R[0][5]], [0, 1], HOUSE, k.wall, 'copper');
  }
  const f = (i: number): HouseFrame => i === 1 ? {a: R[1][0], b: R[1][1]} : {a: R[i][0], b: R[i][1]};
  // no. 113, the broad house
  {
    const p = new Pen(b, f(1)), W = length(p.f), holes: Pt[][] = [], k = DARK;
    pairs(p, holes, k, 1.56, 2.74, {from: 0, arches: true}); twins(p, holes, k, 5.2, 6.32);
    sheet(p, k, W, holes, 'bronze', {t: 2.14, h: 1.82, side: 16.1, crown: 16.75, lights: [{t: 1.58, w: 0.92}, {t: 2.72, w: 0.92}]});
    loft(p, k, 5.75);
    ground(p, W, {col: GREY, paint: [[0.45, 5.2]], shops: [{t0: 0.7, t1: 4.95, y0: 0.5, y1: 2.55, col: GREY, fascia: 1.0}], doors: [{t0: 5.42, t1: 6.28, flat: true}, {t0: 6.42, t1: 7.24, flat: true}], wall: k.wall});
    downpipe(p, k, W - 0.08, 0.3, E - 0.4);
    body(b, p.f, k, 11.5);
  }
  const w = (i: number) => length(f(i));
  curved(b, f(2), {c: [1.4, 3.1, 4.8], roof: 'bronze', porch: {at: 'right', t: w(2), w: 1.25}, g: {shops: [{t0: 0.8, t1: 5.15, y0: 0.55, y1: 3.05, col: PAINT, fascia: 0.5}]}});
  paired(b, f(3), {win: 1.93, l: 4.05, r: 5.2, porch: {at: 'left', t: 0, w: 1.25}, pipe: w(3) - 0.08, g: {paint: [[1.3, 5.95]], shops: [{t0: 2.6, t1: 5.75, y0: 0.6, y1: 2.65, col: PAINT, fascia: 0.7}], doors: [{t0: 1.5, t1: 2.3, leaf: PAINT, flat: true}]}});
  curved(b, f(4), {c: [1.35, 3.1, 4.7], roof: 'slate', porch: {at: 'right', t: w(4), w: 1.25}, loft: 1.4, g: {shops: [{t0: 0.8, t1: 5.1, y0: 0.7, y1: 3.1, col: GREY, fascia: 0.45}]}});
  paired(b, f(5), {win: 1.92, l: 4.05, r: 5.25, porch: {at: 'left', t: 0, w: 1.25}, pipe: w(5) - 0.08, g: {shops: [{t0: 1.35, t1: 6.05, y0: 0.6, y1: 3.0, col: PAINT, fascia: 0.45}]}});
  curved(b, f(6), {c: [1.29, 3.02, 4.62], roof: 'slate', porch: {at: 'middle', t: 5.68, w: 0.9}, loft: 1.2, pipe: 0.1, g: {shops: [{t0: 0.72, t1: 4.72, y0: 0.6, y1: 3.05, col: PAINT, fascia: 0.45}]}});
  pointed(b, f(7));
  // nos. 127 and 129, Cafe Thuys: the row bends round to the quay in four short fronts
  {
    const q: P2[] = R[8].slice(0, 6), k = BROWN, L = {...k, wall: 'brick' as Col};
    const front = (i: number) => { const p = new Pen(b, {a: q[i], b: q[i + 1]}); return {p, W: length(p.f), holes: [] as Pt[][]}; };
    /** The cafe's striped awning, along a whole front. */
    const awning = (p: Pen, W: number) => { const n = Math.max(2, Math.round(W / 0.85)); for (let i = 0; i < n; i++) p.run([[0, 3.72], [1.25, 3.3], [1.25, 3.22], [0, 3.64]], W * i / n, W * (i + 1) / n, i % 2 ? 'red' : 'blue'); p.box(0, W, 3.0, 3.24, 1.2, 1.25, 'red'); };
    const flatTop = (p: Pen, l: number, r: number, top: number, v: {t: number; w: number}, W: number, holes: Pt[][]) => {
      const attic: Pt[][] = [], outline: Pt[] = [[l, E], [l, top], [r, top], [r, E]];
      sashWindow(p, attic, L, {...v, sill: 13.75, head: 15.3, ...FLAT(v.w)}); glazingBars(p, L, {...v, sill: 13.75, head: 15.3}, undefined, v.w > 1.5 ? 5 : 2);
      brickFront(p, L, [[0, FOOT], [W, FOOT], [W, E], ...[...outline].reverse(), [0, E]], [...holes, ...attic]);
      gable(p, L, {top: outline, foot: 13.3, holes: attic, coping: STONE, hoist: {t: v.t, y: top - 0.55}});
      attics(p, l, r, top, E, L.wall);
      p.box(l - 0.08, r + 0.08, top - 0.22, top + 0.06, 0, 0.25, TRIM);
    };
    const A = front(0), B = front(1), C = front(2), D = front(3), F = front(4);
    windows(A.p, A.holes, L, 1.6, 1.05, S, false); windows(A.p, A.holes, L, 3.3, 1.05, S, false); windows(A.p, A.holes, L, 5.1, 1.05, S, false);
    flatTop(A.p, 0.3, 4.2, 16.6, {t: 2.25, w: 2.0}, A.W, A.holes);
    ground(A.p, A.W, {windows: [1.55, 3.25].map(t => ({t, w: 1.05, sill: 0.95, head: 3.2, arch: false})), doors: [{t0: 4.9, t1: 5.75, flat: true}]}); downpipe(A.p, L, A.W - 0.1, 0.3, E - 0.4);
    for (const s of S) { tripleDoors(B.p, B.holes, L, {t: 2.28, w: 2.25, foot: s.floor + 0.05, head: s.head}); balcony(B.p, L, {t: 2.28, w: 3.05, top: s.floor, corbel: 'bracket'}); }
    ground(B.p, B.W, {piers: true, shops: [{t0: 1.3, t1: 3.75, y0: 0.6, y1: 2.85, col: 'green', fascia: 0.15}]}); awning(B.p, B.W);
    archRing(C.p, {t: 1.95, w: 2.0, sill: 4.4, spring: 11.6, crown: 12.5}, L.arch, {th: 0.24}); C.p.box(0.85, 0.95, 4.4, 11.6, 0, 0.04, L.arch); C.p.box(2.95, 3.05, 4.4, 11.6, 0, 0.04, L.arch);
    ground(C.p, C.W, {piers: true, shops: [{t0: 0.95, t1: 2.95, y0: 0.7, y1: 2.85, col: 'green', fascia: 0.15}]}); awning(C.p, C.W);
    // ironwork in the door green on the narrow corner: in frame black the openings check takes balcony and doors for one window
    const c = D.W / 2;
    for (const s of S) { balconyDoors(D.p, D.holes, L, {t: c, w: 1.04, foot: s.floor + 0.02, head: s.head, ...FLAT(1.04)}); balcony(D.p, {...L, iron: 'green', sill: 'green'}, {t: c, w: D.W - 0.04, top: s.floor, corbel: 'bracket'}); }
    flatTop(D.p, 0, D.W, 16.1, {t: c, w: 1.04}, D.W, D.holes);
    ground(D.p, D.W, {doors: [{t0: c - 0.48, t1: c + 0.48}]});
    twins(F.p, F.holes, L, 1.1, 1.95, 0.84); windows(F.p, F.holes, L, 4.5, 1.05, S, false);
    ground(F.p, F.W, {street: 'De Clercqstraat', piers: true, shops: [{t0: 1.25, t1: 4.15, y0: 0.7, y1: 2.85, col: 'green', fascia: 0.15}]}); awning(F.p, F.W);
    // the quay falls away from the bridge: the plinth goes on below the pavement line there
    for (const v of [C, D, F]) v.p.face(rect(0, v.W, -0.4, 0), [], 0.04, GREY);
    for (const v of [B, C, F]) brickFront(v.p, L, rect(0, v.W, FOOT, E), v.holes);
    for (const [v, t0, t1] of [[A, 0, 0.3], [A, 4.2, A.W], [B, 0, B.W], [C, 0, C.W], [F, 0, F.W]] as const) { eaves(v.p, t0, t1, E); mansard(v.p, L, ROOF, [[t0, t1]]); }
    blockBody(b, [...q, R[8][6], R[8][7], R[8][10]], [0, 1, 2, 3, 4], HOUSE, L.wall, 'copper');
  }
}
