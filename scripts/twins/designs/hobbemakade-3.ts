/**
 * The Hobbemakade, numbers 94 to 119: one long block of brown brick of the 1920s. Tall parts stand 1.35 m forward of lower-looking ones with an
 * arched landing, two outside stairs and doors under it; six-sided white windows between small square ones under the gutter, tall white stair
 * windows with pointed ends (photos Gemeente Amsterdam, CC BY 4.0). The outline follows the photo taken from across the water: the register
 * draws the terraces of the pavement storey, which fill the set-back parts.
 */
import {ARCH, House, LEAF, rect, SILL, WALL, WHITE, type Design, type Pt} from '../house.ts';
import {STONE, flatArch, quay} from './hobbemakade.ts';
import {pair} from './tweede-constantijn-2.ts';
import type {S} from './visscher.ts';

const E = 15.85, R = 1.35, ROWS: S[] = [[1.4, 2.75], [4.4, 5.95], [7.55, 9.05], [10.68, 12.2]];
const win = (h: House, a: number, z: number, [y0, y1]: S, posts: number[] = []) => h.casement(a, z, y0, y1, {posts, frame: WHITE, f: 0.1, sill: SILL});
/** Three windows beside each other, the middle one in two. */
const trio = (h: House, t: number, rows = ROWS) => { for (const r of rows) { for (const s of [-1, 1]) win(h, t + s * 1.18 - 0.32, t + s * 1.18 + 0.32, r); win(h, t - 0.63, t + 0.63, r, [t]); h.box(t - 1.55, t + 1.55, r[1] + 0.02, r[1] + 0.2, 0.014, ARCH); } };
/** One wide window with two narrow lights at its sides. */
const wide = (h: House, t: number, rows = ROWS, w = 2.0) => { for (const r of rows) { win(h, t - w / 2, t + w / 2, r, [t - w * 0.3, t, t + w * 0.3]); flatArch(h, t, w, r[1] + 0.02, 0.18); } };
const two = (h: House, t: number, w: number, r: S) => { win(h, t - w / 2, t + w / 2, r, [t]); flatArch(h, t, w, r[1] + 0.02, 0.18); };
const six = (t: number, y: number, a: number, b: number): Pt[] => [[t, y - b], [t + a, y - b * 0.52], [t + a, y + b * 0.52], [t, y + b], [t - a, y + b * 0.52], [t - a, y - b * 0.52]];
/** The six-sided white attic window, with small square ones beside it. */
const attic = (h: House, t: number, beside = [-0.84, 0.84], y = 14.2) => { const p = h.p; p.slab(six(t, y, 0.38, 0.6), 0, 0.05, STONE, [six(t, y, 0.27, 0.44)]); p.face(six(t, y, 0.27, 0.44), [], 0.014, 'glass'); for (const s of beside) { p.slab(rect(t + s - 0.23, t + s + 0.23, y - 0.25, y + 0.25), 0, 0.05, STONE, [rect(t + s - 0.12, t + s + 0.12, y - 0.14, y + 0.14)]); p.face(rect(t + s - 0.12, t + s + 0.12, y - 0.14, y + 0.14), [], 0.014, 'glass'); } };
/** The gutter on a course of standing bricks, with its short posts. */
const gutter = (h: House) => { const p = h.p, n = Math.round(h.W / 2.2); h.box(h.l, h.r, E - 0.62, E - 0.3, 0.03, ARCH); p.run([[0, E - 0.3], [0.3, E - 0.22], [0.36, E - 0.16], [0.36, E], [0, E]], h.l, h.r, 'slate'); for (let i = 0; i < n; i++) { const x = h.l + h.W * (i + 0.5) / n; p.box(x - 0.05, x + 0.05, E - 0.2, E + 0.22, 0.28, 0.42, 'slate'); } };
const beam = (h: House, t: number) => h.p.run([[0, E - 0.95], [0.1, E - 0.95], [1.7, E + 0.55], [1.7, E + 0.72], [1.55, E + 0.72], [0, E - 0.75]], t - 0.07, t + 0.07, WHITE);
/** The stair window: a white strip with pointed ends and three ladders of small panes. */
const strip = (h: House, t: number) => { const p = h.p; p.slab([[t, 3.85], [t + 0.28, 4.15], [t + 0.28, 12.5], [t, 12.82], [t - 0.28, 12.5], [t - 0.28, 4.15]], 0, 0.08, STONE); for (const [y, n] of [[4.15, 7], [7.1, 8], [10.15, 7]]) for (let i = 0; i < n; i++) { const s = i === 2; p.face(rect(t - (s ? 0.06 : 0.11), t + (s ? 0.06 : 0.11), y + i * 0.33 + (s ? 0.08 : 0), y + i * 0.33 + (s ? 0.22 : 0.3)), [], 0.095, 'glass'); } p.box(t - 0.07, t + 0.07, 3.55, 3.9, 0, 0.12, SILL); };
/** Two black front doors side by side in white, with a six-sided pane in each. */
const doors = (h: House, a: number, z: number) => { const m = (a + z) / 2; for (const [l, r] of [[a, m - 0.07], [m + 0.07, z]]) { h.door(l, r, 0.1, 2.32, {leaf: LEAF, frame: WHITE, panes: false}); h.p.face(six((l + r) / 2, 1.4, 0.15, 0.4), [], -0.1, 'glass'); } h.box(m - 0.07, m + 0.07, 0.1, 2.32, 0.03, WHITE); h.box(a - 0.05, z + 0.05, -0.6, 0.08, 0.3, SILL); };
/** A part that stands forward: windows in threes, the attic windows over them, a hoist beam over one. */
const tall = (ts: number[], beams: number[] = ts) => (h: House) => { for (const t of ts) { trio(h, t); attic(h, t); } for (const t of beams) beam(h, t); gutter(h); };
const side = (h: House) => gutter(h);
/** The part set back between two tall ones, 11.7 m wide. */
const back = (h: House) => { const p = h.p, c = h.W / 2, G = R;
  for (const r of [ROWS[2], ROWS[3]]) { for (const s of [-1, 1]) { two(h, c + s * 4.55, 1.5, r); wide(h, c + s * 1.2, [r], 1.95); } }
  for (const s of [-1, 1]) { attic(h, c + s * 1.2); attic(h, c + s * 4.5); two(h, c + s * 4.45, 1.4, [4.7, 5.9]); win(h, c + s * 2.75 - 0.3, c + s * 2.75 + 0.3, [4.2, 5.8]); win(h, c + s * 1.5 - 0.1, c + s * 1.5 + 0.1, [4.25, 4.9]); h.pipe(s < 0 ? 0.12 : h.r - 0.12);
    // the terrace on the pavement storey, with its window
    const [a, z] = s < 0 ? [0, c - 3.65] : [c + 3.65, h.r], t = c + s * 4.75, W = rect(t - 0.62, t + 0.62, 1.3, 2.65); p.box(a, z, -0.9, 4.5, 0, G, WALL); p.box(a, z, 4.5, 4.62, 0, G + 0.04, 'concrete'); p.face(W, [], G + 0.014, 'glass'); p.slab(W, G, G + 0.05, WHITE, [rect(t - 0.53, t - 0.04, 1.39, 2.56), rect(t + 0.04, t + 0.53, 1.39, 2.56)]); p.box(t - 0.68, t + 0.68, 1.2, 1.3, G, G + 0.1, SILL); p.box(t - 0.67, t + 0.67, 2.67, 2.85, G, G + 0.014, ARCH);
    // the stairs: in from the street, then up along the wall to the landing
    const [u, v] = s < 0 ? [c - 3.65, c - 2.2] : [c + 2.2, c + 3.65]; for (let i = 0; i < 7; i++) p.box(u, v, -0.9, 0.17 * (i + 1), 0, G + 1.0 - i * 0.28, SILL); for (let i = 0; i < 7; i++) { const x = c + s * (2.2 - i * 0.13); p.box(Math.min(x, c), Math.max(x, c), 1.19, 1.19 + 0.33 * (i + 1), 0, G - 0.25, SILL); }
    const w = s < 0 ? u - 0.24 : v; p.run([[G, 2.0], [G + 1.35, 0.75], [G + 1.35, -0.9], [G, -0.9]].reverse() as Pt[], w, w + 0.24, WALL); p.run([[G - 0.02, 2.0], [G - 0.02, 2.12], [G + 1.4, 0.84], [G + 1.4, 0.72]], w - 0.03, w + 0.27, 'concrete'); }
  // the landing with two doors under it, and two more in the arch
  p.slab([[c - 2.2, -0.9], [c + 2.2, -0.9], [c + 2.2, 1.75], [c + 1.25, 3.55], [c - 1.25, 3.55], [c - 2.2, 1.75]], G - 0.25, G, WALL); p.box(c - 1.28, c + 1.28, 3.5, 3.62, 0, G + 0.03, 'concrete');
  for (const s of [-1, 1]) { const [l, r] = s < 0 ? [c - 1.08, c - 0.1] : [c + 0.1, c + 1.08]; p.box(l - 0.08, r + 0.08, 0.02, 2.24, G, G + 0.02, WHITE); p.box(l, r, 0.04, 2.15, G, G + 0.045, LEAF); p.face(six((l + r) / 2, 1.35, 0.16, 0.42), [], G + 0.06, 'glass'); p.box((l + r) / 2 - 0.13, (l + r) / 2 + 0.13, 0.72, 0.78, G, G + 0.06, SILL); }
  pair(h, c - 0.98, c + 0.98, 3.62, 6.0, {rise: 0.9, D: 0.8, head: 5.05, foot: 3.62}); gutter(h); };

const tints = {brick: '#665448', greyBrick: '#584940', white: '#d8d6cc', stone: '#8d8a80', concrete: '#6e665c', slate: '#5a554f', bronze: '#1d2120', ochre: '#dedcd3'}, flat: Pt = [0.06, 0.4], empty = {home: () => {}};
const block = (o: Partial<Design> & Pick<Design, 'id' | 'from' | 'W' | 'draw'>): Design => quay({left: 0, base: 0, e: E, deep: 11.2, roof: flat, grounds: empty, tints, slots: {white: 'paint', greyBrick: 'brick', concrete: 'paint'}, ...o} as Parameters<typeof quay>[0]);
/** Tall ends round set-back parts: `cuts` are where each part starts and ends. */
const long = (id: string, from: string, cuts: number[], first: number, mids: number[][], deep: number): Design => { const ring: Pt[] = [], n = cuts.length; for (let i = 0; i + 1 < n; i += 2) ring.push([cuts[i], 0], [cuts[i + 1], 0], ...(i + 2 < n ? [[cuts[i + 1], -R], [cuts[i + 2], -R]] as Pt[] : [])); const draw: Record<number, (h: House) => void> = {}; for (let k = 1; k < ring.length - 1; k++) draw[k] = k % 4 === 0 ? tall(mids[k / 4 - 1]) : k % 4 === 2 ? back : side; ring.push([cuts[n - 1], -deep], [0, -deep]); return block({id, from, W: cuts[1], deep, fronts: n * 2 - 2, draw: tall([first]), outline: {ring, draw}}); };
/** A flat part beside a three-sided bay at the viewer's left. */
const bay = (id: string, from: string, W: number, end: number, t: number, a: number, s: number): Design => { const one = (w: number, hex: boolean) => (h: House) => { const c = h.W / 2; for (const r of ROWS) { win(h, c - w / 2, c + w / 2, r, hex ? [c] : []); flatArch(h, c, w, r[1] + 0.02, 0.18); } if (hex) { attic(h, c, []); beam(h, c); } else { h.p.slab(rect(c - 0.25, c + 0.25, 13.95, 14.45), 0, 0.05, STONE, [rect(c - 0.13, c + 0.13, 14.07, 14.33)]); h.p.face(rect(c - 0.13, c + 0.13, 14.07, 14.33), [], 0.014, 'glass'); } gutter(h); };
  const ring: Pt[] = [[0, 0], [W, 0], [W, -10.8], [end, -10.8], ...(end < -3.3 ? [[end, 0]] as Pt[] : []), [-3.23, 0], [-2.46, 0.75], [-0.7, 0.75]], n = ring.length;
  return block({id, from, W, deep: 10.8, fronts: 3, draw: h => { doors(h, a, a + 1.86); wide(h, t); attic(h, t); strip(h, s); gutter(h); h.pipe(0.1); }, outline: {ring, draw: {[n - 3]: one(0.64, false), [n - 2]: one(1.25, true), [n - 1]: one(0.64, false), ...(end < -3.3 ? {[n - 4]: side} : {})}}}); };
/** A window that goes round the corner of the wall, at its left or right end. */
const corner = (end: -1 | 1) => (h: House) => { const [a, z] = end < 0 ? [h.l + 0.11, h.l + 0.7] : [h.r - 0.7, h.r - 0.11]; for (const r of ROWS) win(h, a, z, r); h.p.slab(rect(a, z, 13.95, 14.45), 0, 0.05, STONE, [rect(a + 0.12, z - 0.12, 14.07, 14.33)]); h.p.face(rect(a + 0.12, z - 0.12, 14.07, 14.33), [], 0.014, 'glass'); };
type At = {trio?: number[]; wide?: number[]; /** windows in two halves */ two?: number[]; strip?: number; doors?: [number, number]; /** windows round a corner, at the left or the right */ corner?: (-1 | 1)[]; beam?: number[]; pipe?: number[]; slim?: number};
const face = (o: At) => (h: House) => { if (o.doors) { if (o.doors[1] - o.doors[0] > 1.4) doors(h, ...o.doors); else h.door(...o.doors, 0.1, 2.32, {leaf: LEAF, frame: WHITE, panes: false}); } for (const t of o.trio ?? []) { trio(h, t); attic(h, t); } for (const t of o.wide ?? []) { wide(h, t, ROWS, 1.9); attic(h, t); } for (const t of o.two ?? []) { for (const r of ROWS) two(h, t, 1.25, r); attic(h, t, h.W < 4.5 ? [] : undefined); } if (o.slim) { for (const r of ROWS) win(h, o.slim - 0.3, o.slim + 0.3, r); attic(h, o.slim, []); } for (const c of o.corner ?? []) corner(c)(h); if (o.strip) strip(h, o.strip); for (const t of o.beam ?? []) beam(h, t); for (const t of o.pipe ?? []) h.pipe(t); gutter(h); };
/** An outline in the register's own metres (east, north), the front first, turned to the front. */
const turned = (q: Pt[]): Pt[] => { const [a, b] = q, L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; return q.map(([x, y]): Pt => [+((x - a[0]) * u[0] + (y - a[1]) * u[1]).toFixed(2), +((x - a[0]) * u[1] - (y - a[1]) * u[0]).toFixed(2)]); };
const round = (id: string, from: string, q: Pt[], fronts: number, walls: At[], more: Record<number, At> = {}): Design => { const ring = turned(q); return block({id, from, W: ring[1][0], deep: 11, fronts, draw: face(walls[0]), outline: {ring, draw: Object.fromEntries([...walls.slice(1).map((w, i) => [i + 1, w] as const), ...Object.entries(more)].map(([i, w]) => [i, face(w)]))}}); };
export const hobbemakade3: Design[] = [
  round('block-corner-two-wings', '084325', [[-0.25, -115.49], [8.11, -108.1], [7.5, -107.31], [10.24, -105], [10.2, -101.21], [11.22, -101.22], [11.27, -94.1], [-1.13, -94.01], [-1.19, -102.8], [-7.08, -107.99]], 5, [{trio: [4.67], two: [8.05], strip: 1.35, doors: [0.45, 2.3], corner: [1], beam: [4.67], pipe: [6.7]}, {corner: [-1]}, {two: [1.75]}, {two: [2.2]}, {corner: [1]}, {two: [3.55], corner: [-1], strip: 6.45, doors: [5.1, 6.98], beam: [3.55]}]),
  block({id: 'block-threes-and-wide-windows', from: '109511', W: 11.09, deep: 11, fronts: 3, draw: face({trio: [2.37], wide: [9.0], strip: 5.58, doors: [4.6, 6.5], beam: [2.37], pipe: [0.12]})}),
  round('block-south-corner', '143077', [[-18.56, -131.39], [-8.62, -122.78], [-15.31, -115.17], [-18.47, -118.04], [-24.58, -115.66], [-32.67, -122.72], [-25.57, -130.9], [-22.9, -128.58], [-20.92, -128.7]], 5, [{wide: [2.5, 8.35, 11.75], beam: [11.75], pipe: [0.47]}], {5: {wide: [2.3, 7.7], beam: [7.7], pipe: [9.5]}, 6: {slim: 2.05}, 7: {strip: 1.0, doors: [0.5, 1.5]}, 8: {slim: 1.28}}),
  round('block-north-corner', '108217', [[12.33, 19.83], [12.42, 32.18], [9.42, 32.2], [8.21, 33.77], [9.11, 36.66], [3.33, 38.36], [3.12, 37.7], [-4.97, 40.09], [-7.83, 29.99], [-0.28, 27.82], [1.48, 26.58], [1.37, 20.02]], 5, [{trio: [2.55], wide: [6.0, 9.1], corner: [1], beam: [2.55], pipe: [10.8]}, {corner: [-1]}, {strip: 1.0, doors: [0.52, 1.48]}, {corner: [1]}, {corner: [-1], wide: [3.5]}, {}, {trio: [2.35], wide: [6.45], beam: [2.35]}]),
  long('block-two-arched-landings', '082864', [0, 4.5, 16.2, 25.05, 36.75, 41.0], 1.95, [[2.5, 6.35], [2.5]], 12),
  long('block-arched-landing', '071575', [0, 4.5, 16.2, 20.9], 1.8, [[2.5]], 12),
  long('block-arched-landing-north', '112080', [0, 4.14, 15.84, 20.03], 1.6, [[2.5]], 12),
  bay('block-bay-and-stair-window', '142316', 6.9, -3.8, 2.6, 4.5, 5.45), bay('block-bay-and-stair-window-narrow', '098496', 6.23, -3.3, 2.13, 3.95, 4.95),
  block({id: 'block-stair-window-between-threes', from: '113133', W: 10.57, deep: 10.8, fronts: 3, draw: h => { doors(h, 4.1, 5.98); for (const t of [1.75, 8.45]) { trio(h, t); attic(h, t); } beam(h, 8.45); strip(h, 5.05); gutter(h); }})];
