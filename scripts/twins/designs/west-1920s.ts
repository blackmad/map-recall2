/** Blocks of flats of 1922 to 1928 in West, De Baarsjes and Zuid, each a front that was repeated down a whole street. */
import {FLAT, FRAME, IRON, LEAF, PLINTH, rect, SILL, WALL, WHITE, type Design, type House, type Pt} from '../house.ts';

const three = (a: number, z: number): number[] => [a + (z - a) / 3, a + (z - a) * 2 / 3];
/** Front doors side by side under one lintel, set back in the wall. */
const doors = (h: House, at: Pt[], foot: number, top: number, leaf: 'bronze' | 'red' = LEAF, light = 0.55) => { for (const [a, z] of at) h.door(a, z, foot, top, {light, leaf, frame: FRAME}); };
const foot = (h: House, y: number, gaps: Pt[], c: 'concrete' | 'greyBrick' = PLINTH) => { let a = h.l; for (const [l, r] of [...gaps, [h.r, h.r] as Pt]) { if (l - a > 0.05) h.box(a, l, 0, y, 0.04, c); a = r; } };

/** 1925: red brick, a canted white bay over three floors beside a window in three parts, small attic lights. */
const redRow = (id: string, from: string, bay: boolean): Design => ({
  id, from, W: 8.05, base: 0.75, e: 15.75, deep: 10, roof: [0.15, 0.6], tints: {brick: '#744f47', greyBrick: '#643f38', bronze: '#6a3a28', slate: '#5a5a58'},
  draw: h => {
    const S = [[4.45, 6.05], [7.42, 9.05], [10.5, 12.1]];
    for (const [a, z] of S) h.casement(5.15, 7.25, a, z, {posts: three(5.15, 7.25), bar: z - 0.5, small: 2});
    if (!bay) for (const [a, z] of S) h.casement(1.2, 3.3, a, z, {posts: three(1.2, 3.3), bar: z - 0.5, small: 2});
    else h.bay([[0.55, 0], [0.55, 0.12], [2.75, 0.62], [3.4, 0]], S.map(([a, z]) => ({sill: a + 0.1, head: z + 0.05, bar: z - 0.5})), {foot: 4.35, top: 12.6, between: WALL});
    if (bay) h.box(0.4, 3.5, 12.55, 12.72, 0.12, WHITE);
    for (const t of [3.25, 5.12, 7.0]) h.casement(t - 0.62, t + 0.62, 13.55, 14.35, {posts: [t]});
    h.course(15.55, 0.2, 0.08, 'greyBrick'); h.course(15.72, 0.08, 0.14, FLAT); h.course(4.05, 0.22, 0.12, SILL); h.box(h.l, h.r, 3.0, 3.16, 0.55, WHITE);
    h.p.box(0, 0.95, 14.5, 17.0, -0.9, 0.05, WALL); h.p.box(-0.02, 1.0, 17.0, 17.12, -0.95, 0.1, 'greyBrick'); h.p.box(2.55, 2.65, 15.2, 15.32, 0, 1.0, IRON);
  },
  grounds: {home: h => { h.casement(1.05, 3.45, 1.25, 2.92, {posts: three(1.05, 3.45), bar: 2.35, small: 2}); doors(h, [[4.05, 4.85], [6.98, 7.68]], 0.8, 2.92); h.casement(5.4, 6.4, 1.25, 2.92, {posts: [5.9], bar: 2.35, small: 2}); foot(h, 1.0, [[4.05, 4.85], [6.98, 7.68]]); }},
});

/** 1922-1923: yellow-brown brick, three windows and an open balcony behind a pointed arch on every floor. */
const loggia = (id: string, from: string, round: boolean): Design => ({
  id, from, W: 10.05, base: 0.8, e: 13.55, deep: 10.5, roof: [0.1, 0.5], tints: {brick: '#756455', greyBrick: '#4a4039', sandstone: '#b9b3a4', bronze: '#5b3a28'},
  draw: h => {
    for (const [a, z] of [[4.55, 6.55], [7.65, 9.65], [10.7, 12.65]]) {
      if (!round) { h.casement(0.38, 1.46, a, z, {bar: z - 0.65}); h.casement(1.86, 2.95, a, z, {bar: z - 0.65}); }
      h.casement(4.52, 5.92, a, z, {posts: [5.22], bar: z - 0.65});
      for (const [l, r] of round ? [[4.44, 6.0]] : [[0.3, 1.55], [1.78, 3.03], [4.44, 6.0]]) h.box(l, r, a - 0.24, a - 0.09, 0.05, 'greyBrick');
      // the balcony: a deep hole under a blunt point, a brick parapet with three cut diamonds on a pale slab
      const y = a - 0.7, m = 8.2, w = 0.72, ring: Pt[] = [[m - w, y], [m + w, y], [m + w, z - 0.28], [m + 0.4, z + 0.05], [m, z + 0.18], [m - 0.4, z + 0.05], [m - w, z - 0.28]];
      h.recess(ring, 1.15, 'greyBrick'); h.p.slab(rect(m - 0.42, m + 0.42, y + 0.05, z - 0.3), -1.15, -1.08, FRAME, [rect(m - 0.33, m + 0.33, y + 0.6, z - 0.4)]); h.p.face(rect(m - 0.35, m + 0.35, y + 0.55, z - 0.35), [], -1.13, 'glass');
      h.p.box(m - w - 0.08, m + w + 0.08, y - 0.02, y + 0.86, -0.12, 0.1, WALL); h.p.box(m - w - 0.12, m + w + 0.12, y + 0.84, y + 0.96, -0.14, 0.14, SILL); h.p.box(m - w - 0.2, m + w + 0.2, y - 0.24, y, 0, 0.42, SILL);
      for (const t of [-0.4, 0, 0.4]) h.p.face([[m + t, y + 0.2], [m + t + 0.12, y + 0.44], [m + t, y + 0.68], [m + t - 0.12, y + 0.44]], [], 0.105, IRON);
    }
    // a round white bay from the first floor up in place of the two windows
    if (round) { h.bay([[0.5, 0], [0.62, 0.38], [1.0, 0.68], [2.3, 0.68], [2.68, 0.38], [2.8, 0]], [[4.6, 6.4], [7.7, 9.5], [10.75, 12.5]].map(([sill, head]) => ({sill, head, bar: head - 0.6})), {foot: 4.0, top: 13.0, wall: WALL, between: WALL, posts: 2}); h.p.box(0.45, 2.85, 13.0, 13.14, -0.1, 0.8, FRAME); }
    h.course(3.72, 0.16, 0.08, SILL); h.course(13.3, 0.25, 0.32, FRAME); for (let t = 0.75; t < 10; t += 1.02) h.box(t - 0.05, t + 0.05, 13.12, 13.3, 0.26, FRAME);
  },
  grounds: {home: h => { h.casement(0.38, 1.46, 1.55, 3.45, {bar: 2.85}); h.casement(1.86, 2.95, 1.55, 3.45, {bar: 2.85}); h.casement(5.3, 6.48, 1.55, 3.45, {bar: 2.85}); doors(h, [[3.72, 4.5], [7.45, 8.5]], 0.9, 3.48); h.casement(8.6, 8.9, 1.5, 3.45, {}); foot(h, 1.15, [[3.72, 4.5], [7.45, 8.5]], 'greyBrick'); }},
});

/** 1926: orange-red brick, a small window and a broad one in three parts, a row of tiny crossed lights under the edge. */
const broad: Design = {
  id: 'orange-broad-window', from: '0363100012123814', W: 6.92, left: -0.42, base: 0.8, e: 16.1, deep: 10, roof: [0.1, 0.5], tints: {brick: '#7c5147', greyBrick: '#653f36', bronze: '#4a2f26'},
  draw: h => {
    for (const [a, z] of [[4.75, 6.5], [7.72, 9.45], [10.72, 12.45]]) { h.casement(-0.1, 1.14, a, z, {bar: z - 0.6, small: 4}); h.casement(3.08, 6.08, a, z, {posts: [3.78, 5.38], bar: z - 0.6, small: 4}); h.box(3.0, 6.16, a - 0.24, a - 0.09, 0.04, 'greyBrick'); h.box(-0.18, 1.22, a - 0.24, a - 0.09, 0.04, 'greyBrick'); }
    for (const t of [3.07, 4.45, 5.82]) { h.casement(t - 0.42, t + 0.42, 14.05, 14.85, {f: 0.13}); for (const s of [-1, 1]) h.p.quad([t - s * 0.28 - 0.03, 14.2, -0.14], [t - s * 0.28 + 0.03, 14.2, -0.14], [t + s * 0.28 + 0.03, 14.7, -0.14], [t + s * 0.28 - 0.03, 14.7, -0.14], FRAME); }
    h.box(2.15, 6.45, 13.9, 14.0, 0.07, 'greyBrick'); h.box(2.15, 2.28, 14.0, 14.85, 0.07, 'greyBrick'); h.course(15.5, 0.5, 0.03, 'greyBrick'); h.course(16.02, 0.09, 0.12, FLAT); h.p.box(4.45, 4.55, 15.45, 15.57, 0, 1.0, IRON);
  },
  grounds: {home: h => { for (const t of [3.65, 5.6]) h.casement(t - 0.58, t + 0.58, 1.12, 2.78, {bar: 2.2, small: 4}); doors(h, [[-0.25, 0.5], [0.58, 1.33]], 0.85, 2.7); h.box(-0.42, 1.45, 2.72, 2.95, 0.45, WHITE); foot(h, 1.0, [[-0.25, 0.5], [0.58, 1.33]], 'greyBrick'); }},
};

/** 1928: dark red brick under tiles; two tall strips of stair glass, a window, and a white bay that meets the next house's. */
const strips: Design = {
  id: 'stair-strips', from: '0363100012061272', W: 9.5, left: -0.2, base: 0.6, e: 11.75, deep: 9.5, roof: [2.9, 3.2], slots: {slate: 'roofTile'}, tints: {brick: '#6f473f', greyBrick: '#5e3c36', slate: '#5b5650', bronze: '#8a5730'},
  draw: h => {
    const S = [[4.35, 5.88], [7.05, 8.65], [9.8, 11.35]];
    h.casement(0.42, 1.02, 5.15, 11.45, {bar: 9.95, sill: FRAME}); for (const y of [6.0, 8.75]) h.box(0.42, 1.02, y, y + 0.72, 0, FRAME, -0.12); for (const y of [5.6, 7.3, 8.0, 10.8]) h.box(0.45, 0.99, y, y + 0.05, -0.08, FRAME, -0.14);
    for (const [a, z] of S) h.casement(2.9, 4.8, a, z, {posts: [3.85], bar: z - 0.72});
    h.bay([[5.75, 0], [6.55, 0.75], [9.3, 0.75], [9.3, 0]], S.map(([a, z]) => ({sill: a + 0.05, head: z + 0.1, bar: z - 0.6})), {foot: 3.75, top: 12.35, wall: WALL, between: WALL, posts: 2, boards: FRAME});
    h.box(h.l, 5.7, 11.5, 11.75, 0.4, FRAME); h.p.box(7.6, 8.9, 12.3, 14.6, -1.6, -0.6, WALL); h.p.box(5.9, 9.3, 12.3, 12.42, -0.3, 0.8, 'greyBrick'); h.p.box(7.2, 9.3, 12.4, 13.5, -1.4, -0.3, WALL); h.p.box(7.15, 9.3, 13.5, 13.62, -1.5, -0.2, FRAME);
  },
  grounds: {porch: h => {
    h.box(h.l, 3.75, 3.25, 3.4, 0.62, SILL); h.box(h.l, 3.75, 3.4, 4.4, 0.55, WALL); h.box(3.35, 3.75, 0.6, 3.3, 0.5, SILL);
    doors(h, [[0.0, 0.95], [1.05, 2.0], [2.1, 3.05]], 0.75, 2.9, LEAF, 0.25); h.casement(3.95, 5.3, 1.15, 2.7, {posts: [4.62], bar: 2.2, small: 2}); h.casement(6.75, 8.75, 1.15, 3.15, {posts: [7.75], bar: 2.45}); h.box(5.75, 9.3, 3.3, 3.75, 0.4, WALL); foot(h, 1.0, [[0.0, 3.3]]);
  }},
};

/** 1925: plain brown brick with three windows on every floor and three small square ones under the gutter. */
const squares: Design = {
  id: 'three-and-squares', from: '0363100012084431', W: 6.9, base: 0.8, e: 15.85, deep: 10, roof: [0.15, 0.5], tints: {brick: '#745c50', greyBrick: '#5f4a42', bronze: '#4a2c25'},
  draw: h => {
    for (const [a, z] of [[4.8, 6.55], [7.75, 9.5], [10.85, 12.6]]) for (const [l, r] of [[0.72, 2.18], [3.02, 4.36], [5.15, 6.5]]) h.casement(l, r, a, z, {bar: z - 0.6, low: [(l + r) / 2]});
    for (const t of [1.42, 3.7, 5.85]) h.casement(t - 0.36, t + 0.36, 14.3, 14.95, {}); h.course(15.6, 0.22, 0.06, 'greyBrick'); h.course(15.8, 0.1, 0.2, FLAT); h.p.box(3.75, 3.85, 15.2, 15.32, 0, 1.0, IRON);
  },
  grounds: {home: h => { h.zones = [[3.2, 'greyBrick']]; doors(h, [[0.15, 0.9], [0.98, 1.73], [1.81, 2.56]], 0.85, 3.05); h.box(0, 2.7, 3.05, 3.2, 0.4, WHITE); h.casement(4.0, 6.05, 1.75, 3.02, {posts: three(4.0, 6.05), bar: 2.6, small: 2}); }},
};

/** 1922: smooth brown brick, two broad windows on every floor and two low ones in the attic. */
const pairs: Design = {
  id: 'two-broad-windows', from: '0363100012099328', W: 8.63, left: 0.1, base: 0.7, e: 14.95, deep: 10, roof: [0.1, 0.5], tints: {brick: '#6c5c55', greyBrick: '#5a4d48', bronze: '#2f2a2c'},
  draw: h => {
    for (const [a, z] of [[4.35, 6.05], [7.35, 9.05], [10.3, 12.0]]) { h.casement(2.42, 4.62, a, z, {posts: three(2.42, 4.62), bar: z - 0.6}); h.casement(5.65, 7.82, a, z, {posts: [6.35, 7.15]}); }
    h.casement(3.52, 4.62, 13.35, 14.1, {}); h.casement(5.66, 6.75, 13.35, 14.1, {}); h.box(h.l, h.r, 14.72, 14.95, 0.3, FRAME); h.course(12.92, 0.1, 0.03, 'greyBrick'); h.box(8.55, 8.64, 1.0, 14.7, 0.12, 'pink');
  },
  grounds: {home: h => { doors(h, [[0.62, 1.42], [1.62, 2.38]], 0.85, 3.2); h.casement(3.52, 4.6, 1.35, 3.18, {posts: [], bar: 2.65}); h.casement(5.65, 7.82, 1.35, 3.18, {posts: [6.72]}); h.pane(3.55, 4.6, 0.72, 0.95, {frame: FRAME}); h.pane(6.2, 7.3, 0.72, 0.95, {frame: FRAME}); }},
};
export const west1920s: Design[] = [redRow('red-canted-bay', '0363100012061605', true), redRow('red-flat-windows', '0363100012116589', false), loggia('pointed-loggia', '0363100012148864', false), loggia('round-bay', '0363100012108809', true), broad, strips, squares, pairs];
