/**
 * The Vrijheidslaan: Michel de Klerk's rows of 1921 and 1922, drawn from straight photos of 2021 to 2025 (Gemeente Amsterdam, CC BY 4.0).
 * North side: buff brick under a wavy top, curved balconies of dark brick, and pointed windows like a boat's bow. South side: brown brick
 * round a blue painted stair front.
 */
import {FRAME, IRON, rect, SILL, SLATE, WALL, type Col, type Design, type House, type Pt} from '../house.ts';
import {doors, stack} from './rows-1920-1939.ts';

const DARK: Col = 'greyBrick', F = 0.1;
const BUFF = {brick: '#7d7060', greyBrick: '#463e43', slate: '#37373a', bronze: '#22302c', frame: '#e9e8e2', stone: '#b9ae8f', dark: '#26282a', pink: '#8a5052'};
const shutter = (h: House, a: number, z: number, y0: number, y1: number) => h.p.box(a, z, y0 - 0.06, y1 + 0.06, 0, 0.08, FRAME);

/** A pointed window with curved sides in a thick white frame, and the little spike on its tip. */
const bow = (h: House, t: number, y: number) => {
  const side = (w: number, r: number, b: number): Pt[] => { const q: Pt[] = []; for (let i = 0; i <= 5; i++) { const u = i / 5; q.push([w * (1 - u ** 1.7), b + r * u]); } return q; };
  const ring = (w: number, r: number, b: number): Pt[] => { const s = side(w, r, b); return [[t - w, y + b], ...s.map(([x, v]): Pt => [t + x, y + v]), ...s.slice(1, -1).reverse().map(([x, v]): Pt => [t - x, y + v])]; };
  const inner = ring(0.52, 1.02, 0.1); h.hole(ring(0.6, 1.2, 0.03)); h.p.face(ring(0.6, 1.2, 0.03), [], -0.14, 'glass'); h.p.slab(ring(0.68, 1.34, 0), -0.14, 0.05, FRAME, [inner]);
  h.p.box(t - 0.04, t + 0.04, y + 1.3, y + 1.56, 0, 0.06, FRAME); h.p.box(t - 0.72, t + 0.72, y - 0.06, y + 0.03, 0, 0.1, FRAME); for (const s of [-0.62, 0.62]) h.p.box(t + s - 0.07, t + s + 0.07, y - 0.16, y - 0.06, 0, 0.07, DARK);
};
type Turn = (a: number, z: number) => Pt;
/** The stair of balconies on one side of the front, against the dark pier that the next house shares. `m` lays it left or right. */
const balconies = (h: House, m: Turn, pier: number) => {
  const p = h.p, flip = m(0, 1)[0] > m(1, 2)[0], turn = (q: Pt[]): Pt[] => flip ? q.map(([t, o]): Pt => [m(t, t)[0], o]).reverse() : q, box = (a: number, z: number, y0: number, y1: number, b: number, o: number, c: Col) => p.box(...m(a, z), y0, y1, b, o, c);
  const edge = pier; // the party wall
  // the recess behind the balconies, each floor with a glazed door between two lights
  h.recess(rect(...m(1.0, 3.66), 3.9, 13.36), 0.6, WALL); const bar = (a: number, z: number, y0: number, y1: number, o = -0.5) => box(a, z, y0, y1, -0.6, o, FRAME), pane = (a: number, z: number, y0: number, y1: number, c: Col = 'glass') => p.face(rect(...m(a, z), y0, y1), [], -0.49, c);
  for (const y of [4.05, 7.25, 10.5]) { const top = y + 2.42; bar(1.4, 3.62, y, top, -0.5); pane(1.5, 1.93, top - 0.55, top - 0.12); pane(2.05, 3.5, top - 0.55, top - 0.12); pane(1.5, 1.9, y + 0.3, top - 0.72); pane(2.08, 2.72, y + 0.3, top - 0.72); pane(2.9, 3.5, y + 0.3, top - 0.72); }
  // curved parapets of dark brick on white slabs, one end curling up; the lowest runs on over the pier
  const plan = turn([[0.98, 0], [1.02, 0.42], [1.7, 0.72], [2.6, 0.82], [3.4, 0.66], [3.95, 0.34], [4.12, 0]]), wide = turn([[0.92, 0], [0.95, 0.48], [1.66, 0.8], [2.6, 0.91], [3.45, 0.74], [4.04, 0.38], [4.2, 0]]);
  for (const y of [7.02, 10.22]) { h.bay(wide, [], {foot: y - 0.14, top: y + 0.06, wall: FRAME, boards: FRAME}); h.bay(plan, [], {foot: y + 0.06, top: y + 1.14, wall: DARK, boards: DARK}); box(3.72, 4.1, y + 1.0, y + 1.42, 0, 0.36, DARK); }
  const low = turn([[edge, 0.5], [3.55, 0.5], [3.98, 0.3], [4.12, 0]]), slab = turn([[edge, 0], [edge, 0.84], [edge + 0.3, 0.78], [1.06, 0.6], [3.6, 0.58], [4.08, 0.34], [4.2, 0]]); h.bay(slab, [], {foot: 3.66, top: 3.84, wall: FRAME, boards: FRAME}); h.bay(low, [], {foot: 3.84, top: 5.0, wall: DARK, boards: DARK}); box(3.72, 4.08, 4.9, 5.16, 0, 0.32, DARK);
  // the half-round pier that two houses share, and the horn of buff brick that grows out of it
  const round = (o: number): Pt[] => turn([[edge, 0], [edge, 0.74 + o], [edge + (1 - edge) * 0.35, 0.69 + o], [edge + (1 - edge) * 0.68, 0.5 + o], [edge + (1 - edge) * 0.9, 0.26 + o], [1.0 + o, 0]]); h.bay(round(0), [], {foot: 3.84, top: 14.5, wall: DARK, boards: DARK}); h.bay(round(0.04), [], {foot: 14.36, top: 14.56, wall: DARK, boards: DARK}); h.bay(round(-0.02), [], {foot: 14.56, top: 16.3, wall: WALL, boards: WALL});
  p.slab(flip ? ([[edge, 14.5], [1.0, 14.5], [1.02, 16.2], [1.1, 17.4], [1.3, 18.02], [1.12, 18.4], [0.8, 18.66], [edge, 18.74]] as Pt[]).map(([t, y]): Pt => [m(t, t)[0], y]).reverse() : [[edge, 14.5], [1.0, 14.5], [1.02, 16.2], [1.1, 17.4], [1.3, 18.02], [1.12, 18.4], [0.8, 18.66], [edge, 18.74]], -0.9, 0.3, WALL);
  const wave: Pt[] = [[1.2, 17.3], [4.0, 17.3], [4.0, 17.5], [3.2, 17.54], [2.4, 17.68], [1.8, 17.86], [1.2, 18.12]], up = (q: Pt[]): Pt[] => flip ? q.map(([t, y]): Pt => [m(t, t)[0], y]).reverse() : q; p.slab(up(wave), -0.34, 0.002, WALL);
  for (let i = 3; i + 1 < wave.length; i++) { const [a, b] = [wave[i + 1], wave[i]]; p.slab(up([[a[0], a[1]], [b[0], b[1]], [b[0], b[1] + 0.1], [a[0], a[1] + 0.1]]), -0.36, 0.06, SLATE); }
  const at = m(1.7, 3.6); h.casement(at[0], at[1], 14.75, 16.05, {posts: [(at[0] + at[1]) / 2], f: 0.14, sill: FRAME}); box(2.6, 2.74, 16.25, 16.5, -0.2, 0.8, FRAME);
};
const coping = (h: House, a: number, z: number, y: number) => h.p.box(a, z, y - 0.02, y + 0.1, -0.36, 0.06, SLATE);
const ground = (h: House) => { h.zones = [[3.7, DARK]]; h.box(h.l, h.r, 3.56, 3.7, 0.03, DARK); };
const pair = (h: House, a: number) => { h.box(a - 0.08, a + 2.0, 3.0, 3.12, 0.05, FRAME); h.box(a - 0.08, a, 0.5, 3.0, 0.05, FRAME); h.box(a + 0.9, a + 1.02, 0.5, 3.0, 0.05, FRAME); h.box(a + 1.92, a + 2.0, 0.5, 3.0, 0.05, FRAME); doors(h, [[a, a + 0.9], [a + 1.02, a + 1.92]], 0.5, 2.98, 0.2); for (const [q, r] of [[a - 0.42, a - 0.1], [a + 2.02, a + 2.36]]) h.box(q, r, 2.95, 3.2, 0.1, SILL); };

const curl: Design = { id: 'vrijheid-balconies-shutters', from: '0363100012110738', W: 8.6, left: 0.5, base: 0.45, e: 17.5, deep: 11, roof: [0.03, 0.3], tints: BUFF,
  draw: h => { balconies(h, (a, z) => [a, z], h.l); coping(h, 3.2, h.r, 17.5); for (const y of [5.25, 8.52, 11.8]) bow(h, 5.2, y); for (const [y0, y1] of [[5.35, 6.9], [8.6, 10.15], [11.9, 13.45]]) { h.casement(6.9, 8.66, y0, y1, {posts: [7.78], f: 0.13, sill: FRAME}); shutter(h, 8.66, h.r, y0, y1); } studs(h, 34); },
  grounds: {home: h => { ground(h); h.casement(1.25, 3.5, 1.6, 3.58, {posts: [1.95], bar: 2.64, f: F, sill: FRAME}); pair(h, 4.1); h.casement(7.4, 8.62, 1.6, 3.58, {bar: 2.64, f: F, sill: FRAME}); shutter(h, 8.62, h.r, 1.6, 3.58); }},
};
const R = 8.7; // the same balconies on the right, counted from the party wall there
const sashes: Design = { id: 'vrijheid-balconies-sashes', from: '0363100012121153', W: 8.6, left: 0.1, base: 0.45, e: 17.5, deep: 11, roof: [0.03, 0.3], tints: BUFF,
  draw: h => { balconies(h, (a, z) => [R + 0.3 - z, R + 0.3 - a], 0.3); coping(h, h.l, R + 0.3 - 3.2, 17.5); for (const y of [5.3, 8.55, 11.82]) bow(h, 0.88, y); stack(h, 2.7, 4.4, [[4.85, 6.95], [8.02, 10.06], [11.25, 13.36]], (a, z) => ({bar: (a + z) / 2, f: 0.15, sill: FRAME})); studs(h, 26); },
  grounds: {home: h => { ground(h); pair(h, 0.3); h.casement(2.7, 4.4, 1.62, 3.66, {bar: 2.66, f: 0.15, sill: FRAME}); h.casement(5.4, 7.68, 1.62, 3.62, {posts: [6.95], bar: 2.66, f: 0.13, sill: FRAME}); }},
};

/* ---- the row's east end: taller and plainer, studded with black bricks, a white shelf over the dark ground storey ---- */
const three = (h: House, a: number, z: number, y0: number, y1: number) => { const w = (z - a) / 3, two = z - a < 1.8; h.casement(a, z, y0, y1, {posts: two ? [(a + z) / 2] : [a + w, a + 2 * w], bar: y1 - 0.5, small: 2, f: 0.11, sill: FRAME}); h.p.box(a + 0.1, z - 0.1, y0 + 0.42, y0 + 0.47, -0.16, -0.1, FRAME); };
const studs = (h: House, n: number) => { for (let i = 0; i < n; i++) { const t = h.l + 0.3 + ((i * 0.7549 + 0.3) % 1) * (h.r - h.l - 0.6), y = 5.3 + ((i * 0.5698 + 0.1) % 1) * (h.e - 6.3); if (!h.holes.some(q => t > Math.min(...q.map(v => v[0])) - 0.2 && t < Math.max(...q.map(v => v[0])) + 0.2 && y > Math.min(...q.map(v => v[1])) - 0.25 && y < Math.max(...q.map(v => v[1])) + 0.25)) h.p.face(rect(t - 0.06, t + 0.06, y - 0.04, y + 0.04), [], 0.012, 'dark'); } };
const shelf = (h: House, a: number, z: number) => { h.p.box(a, z, 3.66, 4.04, 0, 0.72, FRAME); h.p.box(a, z, 4.04, 4.95, 0, 0.62, WALL); };
const lead = (h: House, a: number, ys: number[]) => { for (const y of ys) { h.casement(a, a + 0.5, y, y + 0.64, {posts: [a + 0.25], bar: y + 0.34, f: 0.05, frame: IRON, sill: DARK}); } };
const U: Pt[] = [[11.3, 12.95], [8.05, 9.7], [5.0, 6.52]];
const tallLeft: Design = { id: 'vrijheid-tall-horn', from: '0363100012082915', W: 8.62, left: 0.73, base: 0.45, e: 19.45, deep: 11, roof: [0.03, 0.3], tints: BUFF,
  draw: h => { for (const [a, z] of U) { three(h, 2.0, 4.25, a, z); three(h, 7.5, 9.05, a, z); shutter(h, 9.05, h.r, a, z); } lead(h, 5.5, [12.26, 9.0, 5.76]); for (const a of [2.6, 6.36]) h.casement(a, a + 1.05, 14.8, 15.45, {posts: [a + 0.52], f: 0.1, sill: FRAME}); h.box(1.85, 4.38, 9.82, 9.92, 0.16, FRAME); h.box(7.25, 9.2, 9.82, 9.92, 0.16, FRAME);
    for (const s of [-1, 1]) h.p.slab(s < 0 ? [[2.96, 15.95], [3.0, 15.95], [3.42, 16.65], [3.38, 16.65]] : [[3.98, 15.95], [4.02, 15.95], [3.42, 16.65], [3.38, 16.65]], 0, 0.05, IRON);
    // where the lower row's horn leans against it: a swelling in the wall, and the broad chimney over it
    h.bay([[h.l, 0.3], [1.45, 0.3], [1.85, 0]], [], {foot: 13.4, top: 17.6, wall: WALL, boards: WALL}); h.bay([[h.l, 0.36], [1.5, 0.36], [1.92, 0]], [], {foot: 13.32, top: 13.42, wall: DARK, boards: DARK}); h.p.box(h.l, 2.8, 19.3, 20.2, -1.6, 0.06, DARK); coping(h, 2.8, h.r, 19.45); shelf(h, 1.75, h.r); studs(h, 46); },
  grounds: {home: h => { ground(h); h.casement(1.85, 3.55, 1.55, 3.15, {posts: [2.65], bar: 2.6, f: F, sill: FRAME}); pair(h, 4.7); three(h, 7.45, 9.1, 1.6, 3.15); }},
};
const tallRight: Design = { id: 'vrijheid-tall-shelf', from: '0363100012089015', W: 9.93, left: 0.5, base: 0.45, e: 19.5, deep: 11, roof: [0.03, 0.3], tints: BUFF,
  draw: h => { for (const [a, z] of U) { shutter(h, h.l, 0.96, a, z); three(h, 0.96, 3.08, a, z); three(h, 4.75, 7.0, a, z); } lead(h, 9.8, [12.2, 8.95, 5.6]); for (const a of [1.45, 5.4]) h.casement(a, a + 1.05, 14.85, 15.52, {posts: [a + 0.52], f: 0.1, sill: FRAME}); coping(h, h.l, h.r, 19.5); shelf(h, h.l, h.r); studs(h, 50); },
  grounds: {home: h => { ground(h); three(h, 1.0, 3.1, 1.6, 3.2); three(h, 4.72, 6.98, 1.6, 3.2); h.box(8.1, 10.2, 2.75, 3.66, 0.015, WALL); doors(h, [[8.2, 9.06], [9.24, 10.08]], 0.5, 2.72, 0.2); h.box(9.06, 9.24, 0.5, 2.72, 0.04, FRAME); }},
};

/* ---- the south side: brown brick round a stair front in blue paint, with a pointed light over two tall lattices ---- */
const BLUE: Col = 'concrete';
const blueStair: Design = { id: 'vrijheid-mast', from: '0363100012126990', W: 8.75, left: 0.95, base: 0.45, e: 15.1, deep: 11, roof: [0.03, 0.3], tints: {brick: '#62554c', greyBrick: '#4a403c', slate: '#37373a', concrete: '#6f7e90', bronze: '#7c2a28', frame: '#e6e9ea', stone: '#6f7e90', dark: '#26282a'},
  draw: h => { const p = h.p, l = h.l; coping(h, l, h.r, 15.1); const S: Pt[] = [[11.68, 13.55], [8.27, 10.15], [4.88, 6.75]]; stack(h, 3.97, 5.32, S, () => ({posts: [4.65], f: 0.12, sill: FRAME})); stack(h, 6.4, 8.95, S, () => ({posts: [7.0, 7.65, 8.35], f: 0.12, sill: FRAME}));
    // the painted front with its lattice of small panes
    p.slab([[l, 4.3], [2.75, 4.3], [2.75, 10.45], [l, 10.45]], 0, 0.14, BLUE, [rect(1.52, 2.42, 4.38, 10.14)]); p.box(2.6, 2.9, 4.05, 4.5, 0, 0.2, BLUE); p.box(2.36, 2.86, 10.38, 10.5, 0, 0.2, BLUE);
    p.face(rect(1.52, 2.42, 4.38, 10.14), [], 0.02, FRAME); for (let i = 0; i < 17; i++) for (const t of [1.6, 1.99]) { const y = 4.45 + i * 0.334; p.face(rect(t, t + 0.35, y, y + 0.28), [], 0.03, 'glass'); }
    // half of the pointed light, and the post that carries it
    p.box(l, 1.2, 9.86, 12.75, 0, 0.42, BLUE); p.box(l, 1.34, 10.3, 10.75, 0, 0.36, BLUE); p.slab([[1.2, 11.55], [2.22, 11.93], [2.22, 12.08], [1.2, 12.48]], 0, 0.2, BLUE); p.face([[1.24, 11.72], [1.98, 12.0], [1.24, 12.3]], [], 0.21, FRAME); p.face([[1.28, 11.8], [1.84, 12.0], [1.28, 12.21]], [], 0.22, 'glass'); p.slab([[2.14, 11.9], [2.4, 11.84], [2.4, 12.18], [2.14, 12.1]], 0, 0.16, BLUE);
    p.box(l, 5.3, 3.36, 4.34, 0, 0.16, BLUE); for (let i = 0; i < 4; i++) p.box(5.3, 5.52 + (i % 2) * 0.1, 3.36 + i * 0.25, 3.56 + i * 0.25, 0, 0.16, BLUE); },
  grounds: {home: h => { h.zones = [[3.34, BLUE]]; doors(h, [[1.4, 2.2], [2.32, 3.12]], 0.5, 2.9, 0.22); h.casement(3.95, 5.3, 1.55, 2.95, {posts: [4.62], f: F, sill: FRAME}); h.casement(6.35, 8.88, 1.22, 2.95, {posts: [6.9, 8.3], f: 0.12, sill: FRAME}); }},
};

/* ---- the long row: balconies that run from house to house and end in a curve round a glass bay, one storey up with every pair of houses.
 * Each house is written down as its own photo shows it, 0.5 m of its neighbours included, and cut off at its party walls. ---- */
type Light = [a: number, z: number, panes: number];
type Run = {/** where it begins or ends on this photo; left out where it runs on next door */ from?: number; to?: number; y: number; /** top of the brick */ top: number; rail?: number};
interface Long {id: string; W?: number; e?: number; attic: number[]; /** windows by storey, from the first floor up; `low` stands on a balcony */ f: {w: Light[]; y: [number, number]; panel?: [number, number][]; brick?: boolean}[]; runs: Run[]; /** glass bays: left edge and the glass's sill and head, and the brick above and below */ bays?: [a: number, sill: number, head: number, foot: number, top: number][]; /** the pairs of small stair windows: left edge and head */ stairs?: [number, number][]; doors: Pt[]; piers: Pt[]; low: Light[]; pipe?: [number, number]; old?: number[]; /** how far the low roof edge runs, where a part of the house is higher */ edge?: Pt; more?: (h: House) => void}
const OUT = 0.86, ROW = {brick: '#726455', concrete: '#584d44', greyBrick: '#55454a', red: '#84543f', slate: '#37373a', bronze: '#232a28', frame: '#e8e6de', stone: '#a5957b', dark: '#26282a'};
const long = (s: Long): Design => {
  const light = (h: House, [a, z, n]: Light, y0: number, y1: number, old: boolean) => { const l = Math.max(a, h.l), r = Math.min(z, h.r), posts = Array.from({length: n - 1}, (_, i) => a + (z - a) * (i + 1) / n).filter(t => t > l + 0.25 && t < r - 0.25); if (r - l < 0.3) return;
    h.casement(l, r, y0, y1, {posts, bar: y1 - 0.46, f: 0.11, sill: FRAME, ...(old ? {small: 2} : {})}); if (old) { for (const t of [0.34, 0.66]) h.p.box(l + 0.1, r - 0.1, y0 + (y1 - y0 - 0.5) * t, y0 + (y1 - y0 - 0.5) * t + 0.04, -0.16, -0.1, FRAME); } };
  const run = (h: House, {from, to, y, top, rail}: Run) => { const p = h.p, l = from ?? h.l, r = to ?? h.r, plan = (o: number): Pt[] => [...(from === undefined ? [[l, 0], [l, OUT + o]] as Pt[] : [[l - o, 0], [l - o, 0.3], [l + 0.12, 0.6 + o], [l + 0.4, 0.8 + o], [l + 0.8, OUT + o]] as Pt[]), ...(to === undefined ? [[r, OUT + o], [r, 0]] as Pt[] : [[r - 0.8, OUT + o], [r - 0.4, 0.8 + o], [r - 0.12, 0.6 + o], [r + o, 0.3], [r + o, 0]] as Pt[])];
    h.bay(plan(0.07), [], {foot: y, top: y + 0.4, wall: FRAME, boards: FRAME}); h.bay(plan(0), [], {foot: y + 0.4, top, wall: WALL, boards: WALL});
    if (rail) { const a = from === undefined ? l : l + 0.7, z = to === undefined ? r : r - 0.7; p.box(a, z, rail - 0.04, rail, OUT - 0.14, OUT - 0.1, IRON); for (let t = a + 0.3; t < z; t += 1.3) p.box(t, t + 0.03, top, rail - 0.04, OUT - 0.14, OUT - 0.11, IRON); } };
  return {id: `vrijheid-long-${s.id}`, from: `0363100012${s.id}`, W: s.W ?? 7.84, left: 0.5, base: 0.5, e: s.e ?? 16.95, deep: 10, roof: [0.03, 0.3], tints: ROW,
    draw: h => { const p = h.p; coping(h, ...(s.edge ?? [h.l, h.r] as Pt), h.e);
      s.f.forEach((f, i) => { for (const w of f.w) light(h, w, ...f.y, !!s.old?.includes(i + 1)); for (const [a, z] of f.panel ?? []) p.box(Math.max(a, h.l), Math.min(z, h.r), f.y[0] - 0.04, f.y[1] + 0.02, 0, f.brick ? 0.015 : 0.06, f.brick ? 'red' : FRAME); });
      for (const a of s.attic) h.casement(a, a + 1.04, 14.55, 15.2, {f: 0.13, sill: FRAME});
      const t = (s.attic[1] ?? 0) + 0.02; if (s.attic.length) for (const q of [[[t - 0.06, 15.62], [t - 0.01, 15.62], [t + 0.52, 16.34], [t + 0.48, 16.38]], [[t + 1.02, 15.62], [t + 1.07, 15.62], [t + 0.53, 16.38], [t + 0.49, 16.34]]] as Pt[][]) p.slab(q, 0, 0.05, IRON);
      for (const r of s.runs) run(h, r);
      for (const [a, sill, head, foot, top] of s.bays ?? []) { const l = Math.max(a, h.l + 0.02); h.bay([[l, 0], [l, 0.42], [l + 0.16, 0.66], [l + 0.5, 0.8], [a + 1.3, 0.8], [a + 1.62, 0.66], [a + 1.78, 0.42], [a + 1.8, 0]], [{sill, head, bar: head - 0.42}], {foot, top, wall: WALL, apron: WALL, boards: FRAME}); }
      for (const [a, y] of s.stairs ?? []) { h.casement(a, a + 0.52, y - 0.62, y, {posts: [a + 0.26], f: 0.05, frame: IRON, sill: DARK}); h.casement(a + 0.78, Math.min(a + 1.3, h.r - 0.03), y - 0.62, y, {f: 0.05, frame: IRON, sill: DARK}); p.box(a + 0.52, a + 0.78, y - 0.64, y + 0.02, 0, 0.05, FRAME); }
      if (s.pipe) p.box(s.pipe[0], s.pipe[0] + 0.08, 0.5, s.pipe[1], 0.02, 0.1, 'concrete');
      s.more?.(h); },
    grounds: {home: h => { for (const w of s.low) light(h, w, 1.62, 3.02, !!s.old?.includes(0)); doors(h, s.doors as [number, number][], 0.5, 2.72, 0.3); for (const [a, z] of s.piers) h.box(Math.max(a, h.l), Math.min(z, h.r), 0.5, 2.78, 0.05, SILL); }}};
};
const TALL3: Pt = [10.88, 12.85], TALL2: Pt = [7.7, 9.66], TALL1: Pt = [4.48, 6.42], ON3: Pt = [11.2, 12.85], ON2: Pt = [8.0, 9.66], ON1: Pt = [4.55, 6.42];
const Y1 = 3.68, Y2 = 6.96, Y3 = 10.2, LD: Pt[] = [[0.62, 1.44]], LP: Pt[] = [[1.5, 2.02]], RD: Pt[] = [[5.68, 6.36], [6.5, 7.18], [7.66, 8.3]], RP: Pt[] = [[5.2, 5.6], [7.24, 7.58]];
const STAIRS: [number, number][] = [[6.82, 12.85], [6.82, 9.66], [6.82, 6.42]];
const longRow: Design[] = [
  long({id: '086655', e: 19.12, attic: [2.1, 6.02], old: [0, 1, 2, 3], f: [{w: [[1.8, 3.1, 2], [4.25, 6.45, 3]], y: [4.92, 6.45]}, {w: [[2.05, 3.32, 2], [4.92, 7.08, 3], [7.55, 9.7, 3]], y: [8.05, 9.66], panel: [[7.08, 7.55]]}, {w: [[2.05, 3.32, 2], [4.92, 7.08, 3], [7.55, 9.7, 3]], y: [11.2, 12.85], panel: [[7.08, 7.55]]}],
    runs: [{y: Y1, top: 4.95}], stairs: [[7.2, 5.95]], doors: [[0.98, 1.84]], piers: [[0.5, 0.9], [1.9, 2.3]], low: [[2.5, 3.44, 2], [3.75, 5.98, 3]], pipe: [3.52, Y1]}),
  long({id: '111488', edge: [7.42, 8.34], attic: [0.88, 4.82], old: [1, 2, 3], f: [{w: [[3.6, 5.2, 2]], y: TALL1}, {w: [[-0.25, 1.9, 3], [3.6, 5.24, 2]], y: [8.22, 9.66]}, {w: [[-0.25, 1.9, 3], [3.6, 5.24, 2]], y: [11.25, 12.85]}],
    runs: [{to: 2.25, y: Y1, top: 4.98}, {from: 0.55, y: Y2, top: 8.2}], bays: [[0.5, 5.1, 6.34, 4.9, Y2]], stairs: [[6.72, 12.85], [6.72, 9.3], [6.72, 6.45]], doors: RD, piers: RP, low: [[1.0, 3.1, 3], [3.45, 5.02, 2]], pipe: [3.15, Y2],
    more: h => { h.p.box(h.l, 7.42, 16.94, 19.12, -9.9, 0, WALL); h.p.box(h.l, 7.46, 19.1, 19.22, -0.36, 0.06, SLATE); }}),
  long({id: '127248', W: 7.88, attic: [0.96, 4.9], old: [3], f: [{w: [[0.52, 2.05, 2], [5.0, 7.26, 3]], y: TALL1}, {w: [[5.0, 7.2, 3], [7.68, 9.85, 3]], y: TALL2, panel: [[7.2, 7.68]]}, {w: [[1.68, 3.26, 2], [3.78, 5.92, 3]], y: [11.55, 12.85], panel: [[3.26, 3.78]]}],
    runs: [{from: 4.85, y: Y1, top: 4.5, rail: 4.92}, {to: 2.25, y: Y2, top: 8.2}, {from: 0.55, y: Y3, top: 11.52}], bays: [[0.5, 8.3, 9.55, 8.1, Y3]], doors: LD, piers: LP, low: [[2.12, 3.42, 2], [3.82, 6.02, 3]], pipe: [3.5, Y3]}),
  long({id: '078797', attic: [1.0, 4.94], f: [{w: [[1.0, 3.26, 3], [3.56, 5.22, 2]], y: ON1, panel: [[3.26, 3.56]]}, {w: [[-0.2, 1.95, 3], [3.52, 5.22, 2]], y: TALL2}, {w: [[4.1, 5.8, 2]], y: TALL3}],
    runs: [{y: Y1, top: 4.5, rail: 4.92}, {to: 2.62, y: Y3, top: 11.52}], bays: [[0.8, 11.55, 12.75, 11.4, 12.9]], stairs: STAIRS, doors: RD, piers: RP, low: [[1.02, 3.22, 3], [3.66, 4.98, 2]], pipe: [3.36, Y1], more: h => { h.p.box(6.1, 6.4, 4.5, 4.95, 0.55, OUT, WALL); }}),
  long({id: '121036', attic: [1.06, 5.0], f: [{w: [[5.1, 7.24, 3], [7.76, 9.9, 3]], y: TALL1, panel: [[7.24, 7.76]]}, {w: [[1.76, 3.42, 2], [3.92, 6.08, 3]], y: ON2, panel: [[3.42, 3.92]]}, {w: [[1.76, 3.42, 2], [5.0, 7.16, 3], [7.7, 9.86, 3]], y: TALL3, panel: [[7.16, 7.7]]}],
    runs: [{to: 2.1, y: Y1, top: 4.92}, {from: 0.55, y: Y2, top: 7.9, rail: 8.24}], bays: [[0.3, 5.1, 6.22, 4.9, Y2]], doors: LD, piers: LP, low: [[2.15, 3.45, 2], [3.82, 6.05, 3]], pipe: [3.64, Y2]}),
  long({id: '069086', W: 7.9, attic: [1.06, 5.0], f: [{w: [[-0.14, 2.06, 3], [3.56, 5.26, 2]], y: TALL1}, {w: [[1.0, 3.18, 3], [3.66, 5.28, 2]], y: ON2, panel: [[3.18, 3.66]]}, {w: [[-0.14, 2.02, 3], [3.56, 5.22, 2]], y: TALL3}],
    runs: [{y: Y2, top: 7.9, rail: 8.24}], stairs: STAIRS, doors: RD, piers: RP, low: [[1.02, 3.26, 3], [3.66, 5.06, 2]], pipe: [3.4, Y2]}),
  long({id: '092357', attic: [1.04, 4.98], f: [{w: [[0.64, 2.24, 2], [4.38, 6.6, 3]], y: TALL1}, {w: [[5.04, 7.2, 3], [7.7, 9.85, 3]], y: TALL2, panel: [[7.2, 7.7]]}, {w: [[1.84, 3.42, 2], [3.9, 6.04, 3]], y: ON3, panel: [[3.42, 3.9]]}],
    runs: [{to: 2.3, y: Y2, top: 8.16}, {from: 0.55, y: Y3, top: 11.1, rail: 11.46}], bays: [[0.5, 8.3, 9.55, 8.1, Y3]], doors: LD, piers: LP, low: [[2.14, 3.44, 2], [3.8, 6.02, 3]], pipe: [3.55, Y3], more: h => { h.p.box(6.06, 6.34, 11.1, 11.6, 0.5, OUT, WALL); }}),
  long({id: '139039', W: 7.81, attic: [1.06, 5.0], f: [{w: [[1.06, 3.22, 3], [3.64, 5.24, 2]], y: ON1, panel: [[3.22, 3.64]]}, {w: [[-0.14, 2.02, 3], [3.6, 5.26, 2]], y: TALL2}, {w: [[1.02, 3.2, 3], [3.66, 5.28, 2]], y: ON3, panel: [[3.2, 3.66]]}],
    runs: [{from: 0.84, y: Y1, top: 4.5, rail: 4.92}, {y: Y3, top: 11.1, rail: 11.46}], stairs: STAIRS, doors: RD, piers: RP, low: [[1.06, 3.24, 3], [3.68, 4.98, 2]], pipe: [3.3, Y3], more: h => { h.p.box(5.5, 5.8, 4.5, 4.95, 0.55, OUT, WALL); h.p.box(6.5, 6.8, 11.1, 11.6, 0.5, OUT, WALL); }}),
  long({id: '063023', attic: [1.14, 5.08], f: [{w: [[1.9, 3.48, 2], [3.96, 6.12, 3]], y: ON1, panel: [[3.48, 3.96]]}, {w: [[1.2, 2.84, 2], [4.5, 6.72, 3]], y: TALL2}, {w: [[5.12, 7.28, 3], [7.84, 10, 3]], y: TALL3, panel: [[7.28, 7.84]]}],
    runs: [{y: Y1, top: 4.5, rail: 4.92}, {to: 2.62, y: Y3, top: 11.3}], bays: [[0.8, 11.5, 12.7, 11.2, 12.9]], doors: LD, piers: LP, low: [[2.24, 3.52, 2], [3.94, 6.12, 3]], pipe: [3.74, Y1], more: h => { h.p.box(6.2, 6.5, 4.5, 4.98, 0.55, OUT, WALL); }}),
  long({id: '125991', W: 7.9, attic: [1.18, 5.1], f: [{w: [[2.56, 3.44, 1], [3.98, 5.56, 2]], y: TALL1}, {w: [[1.22, 3.42, 3], [3.82, 5.46, 2]], y: ON2, panel: [[3.42, 3.82]], brick: true}, {w: [[-0.04, 2.14, 3], [4.12, 5.76, 2]], y: TALL3}],
    runs: [{to: 2.44, y: Y1, top: 4.92}, {from: 0.62, y: Y2, top: 7.92, rail: 8.24}], bays: [[0.62, 5.1, 6.22, 4.9, Y2]], stairs: STAIRS, doors: RD, piers: RP, low: [[1.16, 3.38, 3], [3.84, 5.1, 2]], pipe: [3.66, Y2]}),
  long({id: '069742', W: 7.81, attic: [1.16, 5.1], f: [{w: [[1.52, 3.14, 2], [5.18, 7.36, 3], [7.86, 10.0, 3]], y: TALL1, panel: [[7.36, 7.86]]}, {w: [[1.88, 3.5, 2], [3.94, 6.08, 3]], y: ON2, panel: [[3.5, 3.94]], brick: true}, {w: [[1.88, 3.5, 2], [3.94, 6.1, 3]], y: TALL3, panel: [[3.5, 3.94]], brick: true}],
    runs: [{y: Y2, top: 7.92, rail: 8.24}], doors: LD, piers: LP, low: [[2.28, 3.58, 2], [3.98, 6.16, 3]], pipe: [3.74, Y2], more: h => { h.p.box(6.3, 6.6, 7.9, 8.4, 0.5, OUT, WALL); }}),
  long({id: '083085', attic: [1.28, 5.24], f: [{w: [[-0.02, 2.2, 3], [4.08, 5.72, 2]], y: TALL1}, {w: [[2.58, 3.44, 1], [4.08, 5.72, 2]], y: TALL2}, {w: [[1.36, 3.56, 3], [3.96, 5.58, 2]], y: ON3, panel: [[3.56, 3.96]], brick: true}],
    runs: [{to: 2.52, y: Y2, top: 8.14}, {from: 0.7, y: Y3, top: 11.1, rail: 11.46}], bays: [[0.7, 8.3, 9.52, 8.1, Y3]], stairs: [[7.02, 12.85], [7.02, 9.66], [7.02, 6.42]], doors: RD, piers: RP, low: [[1.22, 3.42, 3], [3.9, 5.1, 2]], pipe: [3.6, Y3]}),
  long({id: '136805', W: 16.43, attic: [1.3, 5.24, 10.82, 14.18], f: [{w: [[1.6, 3.24, 2], [5.36, 7.6, 3], [8.0, 10.24, 3], [12.58, 14.2, 2]], y: ON1, panel: [[7.6, 8.0]]}, {w: [[2.02, 3.66, 2], [4.0, 6.26, 3], [7.98, 10.24, 3], [11.82, 13.2, 2]], y: TALL2, panel: [[3.66, 4.0]], brick: true}, {w: [[2.02, 3.66, 2], [4.0, 6.26, 3], [7.95, 8.9, 1]], y: ON3, panel: [[3.66, 4.0]], brick: true}, {w: [[10.82, 11.64, 1], [12.56, 13.92, 2]], y: TALL3}],
    runs: [{from: 0.84, y: Y1, top: 4.5, rail: 4.92}, {to: 10.66, y: Y3, top: 11.1, rail: 11.46}], bays: [[8.98, 11.5, 12.75, 11.1, 12.9]], stairs: [[15.5, 12.85], [15.5, 9.66]], doors: [[0.62, 1.4], [14.2, 14.98], [15.12, 15.9]], piers: [[1.5, 2.0], [13.5, 14.1], [15.98, 16.5]], low: [[2.42, 3.72, 2], [4.18, 6.4, 3], [9.36, 11.62, 3], [12.0, 13.3, 2]], pipe: [7.68, Y3],
    more: h => { h.p.box(7.45, 7.75, 11.1, 11.6, 0.4, OUT, WALL); h.p.box(15.6, 15.9, 4.5, 4.95, 0.55, OUT, WALL); }}),
  long({id: '066524', edge: [0.5, 10.9], W: 11.4, e: 13.85, attic: [], old: [0, 1, 2, 3], f: [{w: [[1.6, 3.86, 3], [6.15, 8.42, 3]], y: [4.9, 6.45]}, {w: [[1.74, 3.98, 3], [5.4, 7.68, 3]], y: [8.02, 9.66]}, {w: [[1.6, 3.86, 3], [6.15, 8.44, 3]], y: [11.18, 12.85]}],
    runs: [{y: Y1, top: 4.9}], stairs: [[10.4, 6.1]], doors: [[9.02, 9.78], [9.94, 10.7], [11.2, 11.86]], piers: [[8.5, 8.94], [10.78, 11.1]], low: [[0.6, 1.52, 2], [3.5, 4.3, 1], [4.7, 7.0, 3]],
    more: h => { h.p.box(10.9, h.r, 13.84, 19.12, -9.9, 0, WALL); h.p.box(10.86, h.r, 19.1, 19.22, -0.36, 0.06, SLATE); h.p.box(9.6, 10.9, 13.84, 19.12, -7, -2.2, DARK); h.bay([[10.2, 0], [10.28, 0.5], [10.8, 0.66], [11.35, 0.5], [11.5, 0]], [{sill: 8.75, head: 9.7}], {foot: 8.05, top: 9.98, wall: WALL, apron: WALL, boards: FRAME}); h.p.box(10.14, 11.56, 9.96, 10.08, 0, 0.72, DARK); h.casement(11.18, 11.68, 12.2, 12.8, {posts: [11.43], f: 0.05, frame: IRON, sill: DARK}); }}),
  long({id: '086642', W: 8.53, attic: [1.05, 4.44], f: [{w: [[3.0, 4.15, 2], [6.15, 8.4, 3], [8.8, 10.95, 3]], y: TALL1, panel: [[8.4, 8.8]]}, {w: [[3.1, 4.4, 2], [4.9, 7.06, 3]], y: ON2, panel: [[4.4, 4.9]]}, {w: [[2.5, 3.84, 2], [6.12, 8.28, 3], [8.84, 10.98, 3]], y: TALL3, panel: [[8.28, 8.84]]}],
    runs: [{to: 2.8, y: Y1, top: 4.92}, {from: 1.0, y: Y2, top: 7.84, rail: 8.2}], bays: [[1.0, 5.1, 6.25, 4.9, Y2]], doors: [[0.58, 1.22], [1.38, 2.08]], piers: [[2.12, 2.6]], low: [[3.1, 4.38, 2], [4.74, 6.98, 3]], pipe: [4.5, Y2]}),
  long({id: '093354', W: 8.59, attic: [3.02, 6.42], f: [{w: [[0.27, 2.42, 3], [4.06, 5.36, 2]], y: TALL1}, {w: [[1.48, 3.66, 3], [4.08, 5.38, 2]], y: ON2, panel: [[3.66, 4.08]]}, {w: [[0.28, 2.42, 3], [4.62, 5.96, 2]], y: TALL3}],
    runs: [{y: Y2, top: 7.84, rail: 8.2}], stairs: [[7.7, 12.85], [7.7, 6.35]], doors: [[6.44, 7.14], [7.44, 8.14], [8.3, 8.96]], piers: [[5.9, 6.34], [7.18, 7.4]], low: [[1.5, 3.7, 3], [4.1, 5.38, 2]], pipe: [5.5, Y2], more: h => { h.p.box(7.7, 8.0, 7.84, 8.8, 0, OUT, WALL); h.p.box(1.15, 1.45, 7.84, 8.8, 0, OUT, WALL); }}),
  long({id: '130114', W: 8.53, attic: [1.14, 4.48], f: [{w: [[3.14, 4.34, 2], [6.04, 8.3, 3]], y: TALL1}, {w: [[3.16, 4.42, 2], [4.88, 7.08, 3]], y: TALL2, panel: [[4.42, 4.88]]}, {w: [[2.68, 4.0, 2], [6.06, 8.36, 3]], y: ON3}],
    runs: [{to: 2.78, y: Y2, top: 8.16}, {from: 1.0, y: Y3, top: 11.1}], bays: [[1.0, 8.3, 9.5, 8.1, Y3]], doors: [[0.58, 1.28], [1.42, 2.1]], piers: [[2.14, 2.6]], low: [[3.14, 4.42, 2], [4.88, 7.06, 3]],
    more: h => { h.bay([[8.36, 0], [8.42, 0.34], [8.7, 0.56], [h.r, 0.6], [h.r, 0]], [], {foot: 0.5, top: 7.9, wall: DARK, boards: DARK}); h.bay([[8.3, 0], [8.36, 0.4], [8.68, 0.64], [h.r, 0.68], [h.r, 0]], [], {foot: 7.9, top: 8.06, wall: 'red', boards: 'red'}); }}),
  long({id: '076778', W: 8.62, attic: [0.76, 3.96], edge: [0.5, 5.9], f: [{w: [[2.65, 3.98, 2], [5.26, 7.48, 3]], y: TALL1}, {w: [[3.24, 4.56, 2], [4.98, 7.14, 3]], y: [7.9, 9.66], panel: [[4.56, 4.98]]}, {w: [[2.66, 3.98, 2]], y: ON3}],
    runs: [{to: 7.72, y: Y3, top: 11.1}], bays: [[5.86, 11.5, 12.8, 11.1, 12.95]], doors: [[0.9, 1.62], [1.76, 2.44]], piers: [[2.48, 2.8]], low: [[3.2, 4.38, 2], [4.84, 7.1, 3]],
    // purple brick below and on the last pier; over the glass bay the wall goes up in a curve to a higher roof
    more: h => { h.zones = [[7.6, DARK]]; const p = h.p; p.box(h.l, 7.7, 7.6, 7.76, 0, 0.08, 'red'); h.bay([[h.l, 0], [h.l, 0.6], [0.86, 0.54], [1.14, 0.3], [1.2, 0]], [], {foot: 2.85, top: 7.9, wall: DARK, boards: DARK}); p.box(7.68, h.r, 0.5, 17.4, -1.5, 0.3, DARK); h.bay([[5.88, 0], [6.0, 0.4], [6.36, 0.72], [7.16, 0.8], [7.5, 0.62], [7.68, 0.3], [7.68, 0]], [], {foot: 12.95, top: 17.3, wall: WALL, boards: WALL}); p.slab([[5.0, 16.9], [7.7, 16.9], [7.7, 17.3], [6.6, 17.24], [5.8, 17.05], [5.0, 16.95]], -1.5, 0.002, WALL); }}),
];
export const vrijheidslaan: Design[] = [curl, sashes, tallLeft, tallRight, blueStair, ...longRow];
