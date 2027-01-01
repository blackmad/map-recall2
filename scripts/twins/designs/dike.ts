/**
 * The low houses of the Nieuwendammerdijk between its finished rows: 14 houses of 1900 to 1939, each read off its straight photo of 2020 to
 * 2025 (Gemeente Amsterdam, CC BY 4.0). Tiled roofs are drawn steeper than the photo shows, because they lie behind the front.
 */
import {ARCH, FLAT, FRAME, IRON, PLINTH, rect, SASH, SILL, SLATE, WALL, WHITE, archPoints, type Col, type Design, type House, type Pt} from '../house.ts';
import {brown} from '../line.ts';
import {chimney, eave, foot} from './rows-1920-1939.ts';

const TILE = {slate: 'roofTile'} as const, MUTED = {frame: '#dcd8cc', ochre: '#d9d4c6', stone: '#a19f97'};
type Spans = [number, number][];

/** A dark sash in a broad white frame. */
const lined = (h: House, a: number, z: number, y0: number, y1: number, bar: number, posts: number[] = []) => { const f = 0.085; h.p.slab(rect(a, z, y0, y1), -0.05, 0.03, FRAME, [rect(a + f, z - f, y0 + f, y1 - f)]); h.casement(a + f * 0.9, z - f * 0.9, y0 + f * 0.9, y1 - f * 0.9, {bar, posts, frame: SASH, f: 0.06, sill: SASH}); h.box(a - 0.05, z + 0.05, y0 - 0.1, y0, 0.08, FRAME); };
/** White marks at these places: from, to, foot, top. */
const marks = (h: House, at: [number, number, number, number][], out = 0.04, c: Col = WHITE) => { for (const [a, z, y0, y1] of at) h.box(a, z, y0, y1, out, c); };
/** White keys that widen upward. */
const keys = (h: House, ts: number[], y0: number, y1: number, c: Col = WHITE) => { for (const t of ts) h.p.slab([[t - 0.08, y0], [t + 0.08, y0], [t + 0.12, y1], [t - 0.12, y1]], 0, 0.06, c); };
/** Little white balusters in a hollow of the wall. */
const balusters = (h: House, a: number, z: number, y0: number, y1: number, n: number) => { h.p.face(rect(a, z, y0, y1), [], 0.012, ARCH); h.box(a - 0.03, z + 0.03, y1, y1 + 0.07, 0.07, WHITE); for (let i = 0; i < n; i++) { const t = a + (z - a) * (i + 0.5) / n, H = y1 - y0; h.p.slab([[t - 0.05, y0], [t + 0.05, y0], [t + 0.05, y0 + H * 0.12], [t + 0.085, y0 + H * 0.34], [t + 0.04, y0 + H * 0.72], [t + 0.07, y1], [t - 0.07, y1], [t - 0.04, y0 + H * 0.72], [t - 0.085, y0 + H * 0.34], [t - 0.05, y0 + H * 0.12]], 0.012, 0.07, WHITE); } };
/** The brick front carried up over the gutter as a loft, flush with the wall. */
const loft = (h: House, a: number, z: number, y1: number, win: [number, number, number, number], draw: () => void) => { const p = h.p, y0 = h.e - 0.01, B = -2.9;
  p.face(rect(a, z, y0, y1), [rect(...win)], 0, WALL); p.quad([a, y0, B], [a, y0, 0], [a, y1, 0], [a, y1, B], WALL); p.quad([z, y0, 0], [z, y0, B], [z, y1, B], [z, y1, 0], WALL); p.quad([a, y1, 0], [z, y1, 0], [z, y1, B], [a, y1, B], FLAT);
  const [l, r, s, t] = win, D = 0.2; p.quad([l, s, 0], [r, s, 0], [r, s, -D], [l, s, -D], WALL); p.quad([l, s, -D], [l, t, -D], [l, t, 0], [l, s, 0], WALL); p.quad([r, s, 0], [r, t, 0], [r, t, -D], [r, s, -D], WALL);
  h.box(a - 0.03, z + 0.03, y1 - 0.02, y1 + 0.06, 0.05, IRON, -0.12); draw(); };
/** A window in the slope of the roof. */
const skylight = (h: House, a: number, z: number, y0: number, y1: number, [rise, lean]: Pt) => { const at = (y: number, o: number) => -(y - h.e) * lean / rise + o; for (const [d, o, c] of [[0, 0.07, IRON], [0.07, 0.09, 'glass']] as [number, number, Col][]) h.p.quad([a + d, y0 + d, at(y0 + d, o)], [z - d, y0 + d, at(y0 + d, o)], [z - d, y1 - d, at(y1 - d, o)], [a + d, y1 - d, at(y1 - d, o)], c); };
/** A white timber dormer under a wide pointed roof, with a spike on it. */
const pointed = (h: House, m: number, half: number, y0: number, y1: number, win: [number, number, number, number], bar: number, wide = 0.3) => { const p = h.p, B = -2.6, F = -0.1, up = half * 0.85, v = wide * 0.85;
  p.box(m - half, m + half, y0, y1, B, F, FRAME); p.slab([[m - half, y1], [m + half, y1], [m, y1 + up]], B, F, WHITE);
  for (const s of [-1, 1]) { const q: Pt[] = [[m, y1 + up + 0.28], [m, y1 + up], [m + s * (half + wide), y1 - v], [m + s * (half + wide), y1 - v + 0.28]]; p.slab(s > 0 ? [...q].reverse() : q, B, 0.3, FRAME); }
  p.slab(rect(...win), F, F + 0.05, WHITE, [rect(win[0] + 0.07, win[1] - 0.07, win[2] + 0.07, bar - 0.03), rect(win[0] + 0.07, win[1] - 0.07, bar + 0.03, win[3] - 0.07)]); p.face(rect(...win), [], F + 0.012, 'glass');
  p.box(m - 0.03, m + 0.03, y1 + up + 0.2, y1 + up + 0.75, 0.24, 0.3, FRAME); };

/** A white boarded dormer under a flat lid, with one window of two lights. */
const boarded = (h: House, a: number, z: number, y0: number, y1: number, [l, r, s, t]: [number, number, number, number]) => { const p = h.p, F = -0.45, m = (l + r) / 2; p.box(a, z, y0 - 0.6, y1, -3, F, FRAME); for (let y = y0 + 0.35; y < y1 - 0.1; y += 0.17) for (const [q, v] of [[a, l - 0.08], [r + 0.08, z]]) p.box(q, v, y, y + 0.015, F, F + 0.012, SILL);
  p.slab(rect(l - 0.06, r + 0.06, s - 0.06, t + 0.06), F, F + 0.05, WHITE, [rect(l, m - 0.03, s, t), rect(m + 0.03, r, s, t)]); p.face(rect(l, r, s, t), [], F + 0.014, 'glass'); p.box(a - 0.16, z + 0.16, y1, y1 + 0.2, -3, F + 0.28, FRAME); };

/* The south side, 1935: a loft of brick over the door, balusters below its window, tiles beside it. */
const blackLoft: Design = {
  id: 'dike-black-loft', from: '0363100012163241', W: 4.79, left: 0.35, base: 0.35, e: 3.92, deep: 8, roof: [2.5, 3.1], slots: TILE, tints: {...MUTED, brick: '#3b3a3c', greyBrick: '#323134', slate: '#5d5a53', bronze: '#8a4f24', green: '#26302d'},
  draw: h => { loft(h, 0.36, 2.0, 5.98, [0.62, 1.6, 4.25, 5.55], () => { lined(h, 0.62, 1.6, 4.25, 5.55, 5.5, [1.11]); }); balusters(h, 0.62, 1.55, 3.48, 3.88, 4);
    h.cornice(3.6, {l: 1.65, r: 5.14, out: 0.4, blocks: []}); for (const t of [2.0, 3.25, 4.7]) h.p.run([[0, 3.28], [0.08, 3.28], [0.14, 3.42], [0.24, 3.62], [0, 3.62]], t - 0.07, t + 0.07, WHITE); skylight(h, 3.1, 3.85, 4.9, 5.8, [2.5, 3.1]); },
  grounds: {home: h => { lined(h, 1.98, 2.98, 1.0, 2.9, 2.3); lined(h, 3.65, 4.72, 1.0, 2.9, 2.3); h.door(0.42, 1.02, 0.5, 2.85, {light: 0.38}); keys(h, [0.72, 2.47, 4.18], 3.02, 3.3);
    marks(h, [[1.08, 1.94, 2.22, 2.4], [3.02, 3.6, 2.22, 2.4], [4.77, 5.14, 2.22, 2.4], [1.08, 1.9, 2.98, 3.12], [3.06, 3.56, 2.98, 3.12], [4.8, 5.14, 2.98, 3.12]]); }},
};
const pinkLoft: Design = {
  id: 'dike-pink-loft', from: '0363100012162650', W: 4.78, left: 0.35, base: 0.35, e: 4.0, deep: 8, roof: [2.5, 3.1], slots: TILE, tints: {...MUTED, brick: '#8c6f61', greyBrick: '#75594d', slate: '#45474b', bronze: '#2c3a38'},
  draw: h => { loft(h, 0.36, 1.75, 5.65, [0.48, 1.62, 4.35, 5.55], () => h.casement(0.48, 1.62, 4.35, 5.55, {f: 0.12, sill: FRAME})); h.box(0.34, 1.86, 5.62, 5.9, 0.16, FRAME, -2.9); balusters(h, 0.48, 1.28, 3.52, 3.95, 4);
    h.box(1.42, 5.13, 3.82, 4.02, 0.36, FRAME); h.box(1.42, 5.13, 3.66, 3.82, 0.1, FRAME); h.pipe(1.62); skylight(h, 3.0, 4.1, 4.8, 5.7, [2.5, 3.1]); },
  grounds: {home: h => { h.casement(1.8, 4.66, 0.95, 2.9, {posts: [2.82, 3.58], bar: 2.24, f: 0.12, sill: FRAME}); h.porch(0.4, 0.96, 0.4, 2.85, 0.55); marks(h, [[1.0, 1.72, 2.18, 2.32], [4.74, 5.13, 2.18, 2.32], [1.0, 1.72, 2.93, 3.06], [4.74, 5.13, 2.93, 3.06]], 0.025); h.p.face(rect(1.74, 4.72, 2.93, 3.2), [], 0.014, ARCH); h.box(1.62, 1.72, 0.95, 2.9, 0.02, FRAME); }},
};
/* 1932: a white timber room that stands out over the ground floor, and a brick strip over the porch. */
const whiteRoom: Design = {
  id: 'dike-white-room', from: '0363100012162139', W: 5.05, left: 0.5, base: 0.35, e: 6.32, deep: 8, roof: [0.04, 0.3], tints: {...MUTED, brick: '#845f52', greyBrick: '#6c4b41', concrete: '#8b8880', bronze: '#3a3d3a'},
  draw: h => { const p = h.p, O = 0.5; p.box(0.5, 3.92, 4.02, 6.05, 0, O, FRAME); p.box(0.45, 3.97, 3.96, 4.08, 0, O + 0.1, FRAME); const cuts = [0.62, 1.42, 2.22, 3.02, 3.82]; for (let i = 0; i < 4; i++) { p.face(rect(cuts[i] + 0.05, cuts[i + 1] - 0.05, 4.3, 5.85), [], O + 0.012, 'glass'); p.box(cuts[i + 1] - 0.035, cuts[i + 1] + 0.035, 4.25, 5.9, O, O + 0.05, FRAME); } p.box(0.5, 3.92, 4.18, 4.28, O, O + 0.07, FRAME);
    h.box(0.44, 5.6, 6.02, 6.36, O + 0.18, FRAME, -0.3); h.casement(4.3, 5.25, 4.42, 5.85, {posts: [4.78], sill: SILL}); balusters(h, 4.35, 5.2, 3.82, 4.22, 4); h.pipe(5.42); },
  grounds: {home: h => { h.casement(0.92, 1.92, 1.05, 3.05, {bar: 2.45, sill: FRAME}); h.casement(2.32, 3.62, 1.05, 3.05, {bar: 2.45, sill: FRAME}); h.porch(4.22, 4.98, 0.4, 3.08, 0.55); keys(h, [4.6], 3.14, 3.5); marks(h, [[3.98, 4.18, 3.0, 3.2], [5.02, 5.3, 3.0, 3.2], [1.98, 2.26, 2.4, 2.54], [5.02, 5.55, 2.4, 2.54], [3.7, 4.18, 2.4, 2.54]]); h.p.face(rect(0.86, 3.68, 3.1, 3.38), [], 0.014, ARCH); foot(h, 0.6, [[4.22, 4.98]], ARCH); }},
};
/* The north side: one storey and a white gutter. */
const greyPaint: Design = {
  id: 'dike-grey-half-dormer', from: '0363100012163962', W: 5.36, left: 0.55, base: 0.35, e: 4.05, deep: 8, roof: [2.5, 3.2], slots: TILE, tints: {...MUTED, brick: '#5d6168', greyBrick: '#54585f', slate: '#4c4b4c', bronze: '#8a2f26', green: '#2a3030'},
  draw: h => { const p = h.p, B = -2.9; h.cornice(3.56, {out: 0.35, blocks: []});
    p.box(4.86, 5.91, 4.05, 5.9, B, -0.06, FRAME); p.slab([[4.86, 5.9], [5.91, 5.9], [5.91, 6.55]], B, -0.06, FRAME); for (const y of [5.78, 5.96, 6.14, 6.32]) p.box(Math.max(4.9, 4.9 + (y - 5.9) * 1.6), 5.91, y, y + 0.02, -0.06, -0.045, PLINTH);
    p.slab([[4.72, 5.85], [5.91, 6.58], [5.91, 6.84], [4.72, 6.1]], B, 0.2, FRAME); for (const [a, z] of [[5.02, 5.44], [5.47, 5.89]]) { p.face(rect(a, z, 4.15, 5.05), [], -0.045, 'glass'); p.face(rect(a, z, 5.15, 5.62), [], -0.045, 'glass'); }
    skylight(h, 1.9, 3.1, 4.75, 5.6, [2.5, 3.2]); skylight(h, 3.7, 4.35, 5.2, 5.7, [2.5, 3.2]); },
  grounds: {home: h => { lined(h, 1.45, 2.5, 0.95, 3.05, 2.45); lined(h, 3.2, 4.25, 0.95, 3.05, 2.45); h.p.slab(rect(5.0, 5.8, 0.38, 3.05), -0.1, 0.03, FRAME, [rect(5.07, 5.73, 0.4, 2.98)]); h.door(5.07, 5.73, 0.4, 2.98, {light: 0.38, panes: true}); }},
};
const endLoft: Design = {
  id: 'dike-dark-loft', from: '0363100012153078', W: 5.23, left: 0.8, base: 0.35, e: 4.32, deep: 8, roof: [2.4, 3.2], slots: TILE, tints: {...MUTED, brick: '#5f4a43', greyBrick: '#4d3a35', slate: '#4d4a49', bronze: '#242627', concrete: '#c9c6bc', green: '#232927'},
  draw: h => { loft(h, 4.02, 6.02, 6.35, [4.6, 5.55, 4.42, 6.0], () => h.casement(4.6, 5.55, 4.42, 6.0, {bar: 5.52, low: [5.07], f: 0.11, sill: FRAME})); h.p.face(rect(4.54, 5.61, 6.02, 6.25), [], 0.014, ARCH); h.box(0.62, 4.32, 4.0, 4.36, 0.32, FRAME); h.box(0.8, 4.2, 3.88, 4.0, 0.14, FRAME); },
  grounds: {home: h => { lined(h, 1.48, 2.52, 1.15, 3.2, 2.58); lined(h, 3.08, 4.05, 1.15, 3.2, 2.58); h.p.slab(rect(4.58, 5.55, 0.45, 3.2), -0.1, 0.03, FRAME, [rect(4.67, 5.46, 0.5, 3.12)]); h.door(4.67, 5.46, 0.5, 3.12, {light: 0.4, panes: true}); for (const t of [2.0, 3.56, 5.07]) h.p.face([[t - 0.5, 3.23], [t + 0.5, 3.23], [t + 0.62, 3.52], [t - 0.62, 3.52]], [], 0.014, ARCH); keys(h, [2.0, 3.56, 5.07], 3.23, 3.54); foot(h, 0.72, [[4.58, 6.1]]); }},
};
/* 1939: five wide, with a frieze of white crosses and a flat arch over each opening. */
const crosses = (id: string, from: string, tints: NonNullable<Design['tints']>, white: boolean): Design => ({
  id, from, W: 8.1, left: 0, base: 0.35, e: 4.62, deep: 8, roof: [2.3, 3.0], slots: TILE, tints: {...MUTED, slate: '#9c725a', bronze: '#2d4640', ...tints},
  draw: h => { const n = 18, p = h.p; for (let i = 0; i < n; i++) { const t = 0.22 + i * (8.1 - 0.44) / (n - 1), y = 4.05; h.box(t - 0.11, t + 0.11, y - 0.04, y + 0.04, 0.03); h.box(t - 0.04, t + 0.04, y - 0.1, y + 0.1, 0.032); }
    h.box(0, 8.1, 4.24, 4.3, 0.05, ARCH); eave(h, 4.34, 4.66, 0.4); p.box(3.4, 4.62, 4.3, 6.05, -2.6, -0.02, FRAME); p.box(3.34, 4.68, 6.02, 6.14, -2.6, 0.06, FRAME); p.face(rect(3.64, 4.4, 4.72, 5.9), [], -0.005, 'glass'); p.slab(rect(3.58, 4.46, 4.66, 5.96), -0.02, 0.02, white ? FRAME : SASH, [rect(3.66, 4.38, 4.74, 5.88)]); chimney(h, 1.35, 5.8, 7.3, 2.2); chimney(h, 6.75, 5.8, 7.3, 2.2); },
  grounds: {home: h => { const S: Spans = [[0.45, 1.48], [2.08, 3.06], [4.86, 5.92], [6.55, 7.6]], W: Spans = [...S.slice(0, 2), [3.56, 4.42], ...S.slice(2)]; for (const [a, z] of S) lined(h, a, z, 1.4, 3.48, 2.82);
    h.p.slab(rect(3.56, 4.42, 0.4, 3.48), -0.1, 0.03, FRAME, [rect(3.64, 4.34, 0.45, 3.4)]); h.door(3.64, 4.34, 0.45, 3.4, {light: 0.6});
    for (const [a, z] of W) h.p.face([[a - 0.02, 3.5], [z + 0.02, 3.5], [z + 0.14, 3.9], [a - 0.14, 3.9]], [], 0.014, ARCH); keys(h, W.map(([a, z]) => (a + z) / 2), 3.5, 3.95);
    const gaps: Spans = []; let q = 0; for (const [a, z] of [...W, [8.1, 8.1]] as Spans) { if (a - q > 0.05) gaps.push([q, a]); q = z; }
    for (const [a, z] of gaps) { const m = Math.min(0.1, (z - a) / 4); h.box(a + (a ? 0.02 : 0), z - 0.02, 2.82, 2.98, 0.035); h.p.slab([[a + (a ? 0.03 : 0), 3.5], [z - 0.03, 3.5], [z - 0.03 - m, 3.72], [a + (a ? 0.03 + m : 0), 3.72]], 0, 0.04, WHITE); }
    for (const [a, z] of [[0, 3.5], [4.48, 8.1]]) { if (white) h.box(a, z, -0.2, 1.3, 0.045); else h.box(a, z, 1.22, 1.36, 0.05); } }},
});
/* About 1900: brown brick, little tiled fields over the windows, a pointed dormer. */
const twoDoors: Design = {
  id: 'dike-two-doors', from: '0363100012166444', W: 5.53, left: 0.25, base: 0.7, e: 4.58, deep: 7.5, roof: [2.6, 3.2], slots: TILE, tints: {...MUTED, brick: '#6b524a', greyBrick: '#573f38', slate: '#55524d', bronze: '#34496b', gold: '#8f7a5a', concrete: '#9a9892'},
  draw: h => { h.cornice(4.05, {out: 0.38, blocks: []}); const p = h.p; p.box(0.32, 1.88, 4.58, 6.35, -2.8, -0.04, FRAME); for (const s of [-1, 1]) p.face(rect(1.1 + s * 0.34 - 0.2, 1.1 + s * 0.34 + 0.2, 5.05, 5.92), [], -0.028, 'glass'); p.box(0.45, 1.75, 4.94, 5.02, -0.04, 0.04, FRAME); for (const t of [0.42, 1.1, 1.78]) p.box(t - 0.05, t + 0.05, 4.7, 6.1, -0.04, 0.01, WHITE);
    p.box(0.16, 2.04, 6.25, 6.42, -2.8, 0.2, FRAME); p.slab([[0.16, 6.42], [2.04, 6.42], [1.1, 7.25]], -2.8, 0.1, FRAME); p.face([[0.5, 6.52], [1.7, 6.52], [1.1, 7.05]], [], 0.112, WHITE); chimney(h, 3.9, 6.3, 7.9, 2.4); },
  grounds: {home: h => { for (const t of [3.15, 4.87]) { h.casement(t - 0.52, t + 0.52, 1.62, 3.55, {bar: 2.98, low: [t], f: 0.11, sill: SILL}); } h.door(0.42, 1.05, 0.92, 3.45, {light: 0.42, leaf: PLINTH, panes: true}); h.door(1.3, 1.95, 0.92, 3.45, {light: 0.42, panes: true}); h.box(1.06, 1.29, 0.9, 3.5, 0.06, FRAME);
    for (const [t, w] of [[1.18, 1.62], [3.15, 1.04], [4.87, 1.04]]) { h.p.face([...archPoints(t, w, 3.58, 3.76)].reverse(), [], 0.014, 'gold'); h.arch(t, w, 3.58, 3.76); } keys(h, [1.18, 3.15, 4.87], 3.78, 4.03); foot(h, 1.08, [[0.36, 2.0]]); }},
};
const plainFront = (leaf: Col) => (h: House) => { for (const t of [1.93, 3.43]) { h.casement(t - 0.48, t + 0.48, 1.55, 3.45, {bar: 2.92, sill: FRAME}); } h.door(4.72, 5.52, 0.95, 3.45, {light: 0.45, leaf}); h.p.slab(rect(4.66, 5.58, 0.95, 3.51), 0, 0.03, FRAME, [rect(4.72, 5.52, 0.95, 3.45)]); for (const t of [1.93, 3.43, 5.12]) { h.p.face([...archPoints(t, 0.96, 3.48, 3.66)].reverse(), [], 0.014, 'gold'); h.arch(t, 0.96, 3.48, 3.66); } foot(h, 0.95, [[4.66, 5.58]], leaf === IRON ? WALL : WHITE); };
const sideDormer: Design = {
  id: 'dike-side-dormer', from: '0363100012162237', W: 5.22, left: 0.75, base: 0.7, e: 4.5, deep: 8, roof: [2.5, 3.2], slots: TILE, tints: {...MUTED, brick: '#6d534a', greyBrick: '#594139', slate: '#4b4947', bronze: '#99592a', gold: '#8a7860', concrete: '#877868'},
  draw: h => { eave(h, 4.3, 4.52, 0.42, FRAME); for (let i = 0; i < 5; i++) { const t = 1.15 + i * 1.12; h.p.run([[0, 4.08], [0.07, 4.08], [0.3, 4.3], [0, 4.3]], t - 0.05, t + 0.05, FRAME); } pointed(h, 4.28, 0.55, 4.5, 6.05, [3.86, 4.7, 4.72, 5.95], 5.6); },
  grounds: {home: plainFront('bronze')},
};
/** The same house painted dark, its dormer in the middle. Drawn in mirror image, like its neighbour. */
const centreDormer: Design = {
  id: 'dike-centre-dormer', from: '0363100012161844', W: 5.22, left: 0.75, base: 0.7, e: 4.5, deep: 8, roof: [2.5, 3.2], slots: TILE, tints: {...MUTED, brick: '#3b3c41', greyBrick: '#5a4a40', slate: '#4b4947', bronze: '#99592a', gold: '#8a7860', concrete: '#877868'},
  draw: h => { eave(h, 4.3, 4.52, 0.42, FRAME); for (let i = 0; i < 5; i++) { const t = 1.15 + i * 1.12; h.p.run([[0, 4.08], [0.07, 4.08], [0.3, 4.3], [0, 4.3]], t - 0.05, t + 0.05, FRAME); } pointed(h, 3.3, 0.55, 4.5, 6.05, [2.88, 3.72, 4.72, 5.95], 5.6); },
  grounds: {home: plainFront(IRON)},
};
/* 1934 to 1937: two storeys. */
const eaveDormer: Design = {
  id: 'dike-wide-eave', from: '0363100012148472', W: 4.99, left: 0.3, base: 0.4, e: 6.68, deep: 9, roof: [2.2, 3.0], slots: TILE, tints: {...MUTED, brick: '#6f5c4f', greyBrick: '#594840', slate: '#6a4a3e', bronze: '#2b3331'},
  draw: h => { h.casement(1.25, 3.2, 4.95, 6.1, {posts: [2.22], sill: ARCH}); h.casement(4.22, 5.16, 4.95, 6.1, {sill: ARCH}); h.p.face(rect(1.2, 3.25, 6.12, 6.34), [], 0.012, ARCH); eave(h, 6.34, 6.7, 0.62); boarded(h, 1.85, 3.95, 6.72, 8.15, [2.25, 3.55, 7.0, 7.92]); h.pipe(5.24); h.course(4.32, 0.03, 0.012, ARCH); },
  grounds: {home: h => { h.casement(1.08, 3.52, 1.58, 3.48, {posts: [1.92, 2.72], bar: 3.02, sill: FRAME}); h.door(4.32, 5.08, 0.62, 3.48, {light: 0.38, panes: true}); h.p.face(rect(1.02, 3.58, 3.5, 3.72), [], 0.014, ARCH); h.p.face(rect(4.26, 5.14, 3.5, 3.72), [], 0.014, ARCH); h.box(4.2, 5.2, 0.3, 0.5, 0.45, SILL); foot(h, 0.75, [[4.32, 5.08]], ARCH); }},
};
const orangeRoof: Design = {
  id: 'dike-orange-roof', from: '0363100012104663', W: 5.34, left: 0.6, base: 0.7, e: 6.42, deep: 9, roof: [2.9, 3.2], slots: TILE, tints: {...MUTED, brick: '#56473f', greyBrick: '#473934', slate: '#b87a55', bronze: '#6a4226', concrete: '#4a3e39'},
  draw: h => { h.casement(1.28, 3.62, 4.92, 6.08, {posts: [2.0, 2.88], sill: ARCH}); h.casement(4.62, 5.42, 4.92, 6.08, {sill: ARCH}); eave(h, 6.16, 6.44, 0.42); h.pipe(0.66); chimney(h, 5.5, 8.6, 9.9, 2.6); },
  grounds: {home: h => { h.casement(0.98, 3.88, 1.65, 3.62, {posts: [1.92, 2.9], bar: 3.1, sill: ARCH}); h.box(0.88, 3.98, 3.02, 3.12, 0.16, FRAME); h.p.face(rect(0.92, 3.94, 3.64, 3.88), [], 0.014, ARCH); h.recess(rect(4.72, 5.94, 0.75, 3.5), 0.9, WALL); h.p.slab(rect(4.9, 5.66, 0.85, 3.3), -0.9, -0.84, FRAME, [rect(4.97, 5.59, 0.88, 2.9), rect(4.97, 5.59, 2.98, 3.22)]); h.p.face(rect(4.97, 5.59, 0.88, 2.9), [], -0.87, 'bronze'); h.p.face(rect(4.97, 5.59, 2.98, 3.22), [], -0.87, 'glass'); foot(h, 1.08, [[4.72, 5.94]]); }},
};
const PLASTER = {brick: 'paint', greyBrick: 'paint'} as const;
const cream: Design = {
  id: 'dike-cream-plaster', from: '0363100012164308', W: 4.83, left: 0.3, base: 0.35, e: 7.55, deep: 8, roof: [0.02, 0.2], slots: PLASTER, tints: {...MUTED, brick: '#cdbb8c', greyBrick: '#a89a78', concrete: '#a89f8c', bronze: '#525c66', stone: '#8d9395'},
  draw: h => { h.casement(1.22, 3.94, 4.65, 6.3, {posts: [2.18, 3.02], f: 0.2, sill: ARCH}); h.box(1.16, 4.0, 6.3, 6.36, 0.05, ARCH); for (const y of [6.85, 5.6, 4.9, 4.2, 3.58]) h.stripes(y > 4.6 && y < 6.3 ? [2.58] : [], 2.95, [y], 0.022, ARCH); h.course(7.12, 0.07, 0.07, ARCH); h.box(0.26, 5.17, 7.48, 7.62, 0.1, FRAME, -0.3); },
  grounds: {home: h => { h.casement(0.46, 3.18, 0.9, 3.42, {posts: [1.38, 2.26], bar: 2.58, sill: SILL}); h.door(3.58, 4.5, 0.45, 3.42, {light: 0.8}); marks(h, [[0.3, 0.42, 2.5, 2.7], [3.22, 3.54, 2.5, 2.7], [4.54, 5.13, 2.5, 2.7]], 0.03, SILL); foot(h, 0.62, [[3.58, 4.5]], SILL); }},
};
const whitePlaster: Design = {
  id: 'dike-white-plaster', from: '0363100012162864', W: 5.34, left: 0.15, base: 0.35, e: 6.88, deep: 8, roof: [0.02, 0.2], slots: PLASTER, tints: {...MUTED, brick: '#dbd8cf', greyBrick: '#8d8f8e', concrete: '#8d979b', bronze: '#8a3a30', stone: '#8c9092', green: '#33393a'},
  draw: h => { for (const [a, z] of [[0.15, 1.05], [4.62, 5.49]]) { h.p.box(a, z, 6.87, 7.28, -0.25, 0, WALL); h.box(a - 0.03, z + 0.03, 7.28, 7.38, 0.08, FRAME, -0.3); } h.box(1.05, 4.62, 6.84, 6.96, 0.08, FRAME, -0.3); h.casement(0.88, 1.92, 4.15, 6.0, {bar: 5.45, sill: ARCH}); h.casement(2.28, 4.72, 4.15, 6.0, {posts: [3.12, 3.92], bar: 5.45, sill: ARCH}); h.box(0.8, 4.82, 6.02, 6.07, 0.06, ARCH); },
  grounds: {home: h => { lined(h, 2.32, 4.62, 0.98, 2.98, 2.5, [3.5]); h.box(2.2, 4.75, 3.02, 3.07, 0.05, ARCH); h.door(0.58, 1.42, 0.45, 3.02, {light: 0.55, panes: true}); h.p.slab([...archPoints(1.0, 0.6, 2.72, 2.9).reverse(), ...archPoints(1.0, 0.6, 2.72, 2.54)], -0.2, -0.16, FRAME, [[...archPoints(1.0, 0.46, 2.72, 2.84).reverse(), ...archPoints(1.0, 0.46, 2.72, 2.6)]]); foot(h, 0.48, [[0.58, 1.42]]); }},
};
/** Photos in the sun are redder than the wall. */
const calm = (d: Design): Design => d.slots?.brick ? d : {...d, tints: {...d.tints, brick: brown(d.tints!.brick!, 0.3), greyBrick: brown(d.tints!.greyBrick!, 0.3)}};
export const dike: Design[] = [blackLoft, pinkLoft, whiteRoom, greyPaint, endLoft, crosses('dike-crosses-dark', '0363100012165657', {brick: '#4d3d38', greyBrick: '#5e5450', green: '#24302d'}, false), crosses('dike-crosses-red', '0363100012166720', {brick: '#835f52', greyBrick: '#6e4d43', green: '#5f2a33', bronze: '#4b4a45'}, true), twoDoors, sideDormer, centreDormer, eaveDormer, orangeRoof, cream, whitePlaster].map(calm);
