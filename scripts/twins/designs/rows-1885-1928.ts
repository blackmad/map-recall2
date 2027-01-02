/** Rows of 1885 to 1928 that were put up a street length at a time: arched canal-side fronts, a gabled block, and 1920s flats. */
import {FLAT, FRAME, IRON, PLINTH, rect, SILL, SLATE, WALL, WHITE, type Design, type House, type Pt} from '../house.ts';

const doors = (h: House, at: Pt[], foot: number, top: number, light = 0.5) => { for (const [a, z] of at) h.door(a, z, foot, top, {light, frame: FRAME}); };
const railing = (h: House, a: number, z: number, y: number) => { h.p.box(a, z, y + 0.95, y + 1.0, 0.86, 0.91, IRON); for (let t = a; t < z; t += 0.16) h.p.box(t, t + 0.025, y, y + 0.95, 0.875, 0.9, IRON); };
const foot = (h: House, y: number, gaps: Pt[]) => { let a = h.l; for (const [l, r] of [...gaps, [h.r, h.r] as Pt]) { if (l - a > 0.05) h.box(a, l, 0, y, 0.04, PLINTH); a = r; } };
const mid = (a: number, z: number) => [(a + z) / 2];

/** 1924: yellow brick, broad windows in two halves; at the end of a pair a glazed corner bay between two chimneys. */
const yellow = (id: string, from: string, corner: boolean): Design => ({
  id, from, W: 7.95, left: 0.1, base: 0.3, e: 15.5, deep: 10.3, roof: [0.1, 0.5], tints: {brick: '#7f7166', greyBrick: '#665954', bronze: '#2d2b29'},
  draw: h => {
    const S = [[4.3, 5.95], [7.3, 8.95], [10.3, 11.95]];
    for (const [a, z] of S) h.casement(1.38, 3.5, a, z, {posts: mid(1.38, 3.5), bar: z - 0.6});
    if (corner) {
      h.bay([[5.35, 0], [6.45, 0.62], [7.5, 0]], [[4.2, 5.95], [7.25, 9.0]].map(([sill, head]) => ({sill, head, bar: head - 0.6})), {foot: 3.2, top: 10.2, wall: WALL, between: WALL, posts: 1});
      h.box(5.35, 8.05, 3.0, 3.25, 0.5, WHITE); h.box(5.3, 7.5, 9.0, 9.25, 0.04, WHITE); h.casement(5.75, 7.05, 10.35, 11.85, {posts: mid(5.75, 7.05), bar: 11.3}); h.casement(6.6, 7.45, 13.4, 14.5, {bar: 13.95});
      h.p.box(7.5, 8.05, 12.6, 16.3, -0.9, 0.35, WALL); h.p.box(7.45, 8.05, 11.9, 12.6, 0, 0.42, WHITE); h.p.box(7.45, 8.05, 16.3, 16.42, -0.95, 0.4, 'greyBrick'); h.pipe(7.85);
    } else { for (const [a, z] of S) h.casement(5.3, 7.42, a, z, {posts: mid(5.3, 7.42), bar: z - 0.6}); h.casement(5.3, 7.42, 13.65, 14.7, {posts: mid(5.3, 7.42), bar: 14.3}); }
    h.course(12.72, 0.1, 0.03, 'greyBrick'); h.course(15.42, 0.09, 0.12, FLAT); h.p.box(2.35, 2.45, 13.05, 13.17, 0, 0.7, IRON);
    h.zones = [[3.0, 'greyBrick']];
  },
  grounds: {home: h => { doors(h, [[0.12, 0.38], [0.68, 1.42], [1.5, 2.24]], 0.32, 3.0); h.casement(3.08, 4.1, 1.35, 2.95, {bar: 2.4}); h.casement(5.3, 7.42, 1.35, 2.95, {posts: mid(5.3, 7.42), bar: 2.4}); }},
});

/** 1925: dark brick with a groove over and under every row of windows; white frames nearly square, light blue doors. */
const grooved: Design = {
  id: 'grooved-square', from: '0363100012093645', W: 6.0, left: 0.1, base: 0.35, e: 15.95, deep: 11.4, roof: [0.1, 0.5], tints: {brick: '#6b5755', greyBrick: '#4c3e3e', bronze: '#1f6a70'},
  draw: h => {
    for (const [a, z] of [[4.4, 6.1], [7.5, 9.22], [10.6, 12.32]]) { for (const t of [1.08, 3.08, 5.08]) h.casement(t - 0.67, t + 0.67, a, z, {bar: z - 0.42, f: 0.14, sill: FRAME}); h.course(a - 0.28, 0.07, 0.035, 'greyBrick'); h.course(z + 0.03, 0.07, 0.035, 'greyBrick'); }
    for (const t of [2.07, 4.07]) h.casement(t - 0.38, t + 0.38, 13.72, 14.45, {f: 0.13, sill: FRAME});
    h.course(15.55, 0.12, 0.05, 'greyBrick'); h.course(15.87, 0.09, 0.1, FLAT); h.p.box(3.05, 3.13, 15.0, 15.1, 0, 0.9, IRON);
  },
  grounds: {home: h => { doors(h, [[0.3, 1.08], [1.14, 1.95]], 0.5, 2.7, 0.1); for (const t of [3.08, 5.08]) h.casement(t - 0.67, t + 0.67, 1.15, 2.8, {bar: 2.4, f: 0.14, sill: FRAME}); h.box(h.l, 2.2, 2.75, 2.9, 0.3, SILL); h.box(2.0, 2.2, 0.35, 2.75, 0.25, 'greyBrick'); h.course(2.95, 0.07, 0.035, 'greyBrick'); }},
};

/** 1888: a long low block with flats round one stair, a stepped-in gable over the middle. */
const gabled: Design = {
  id: 'middle-gable', from: '0363100012174802', W: 13.75, left: 0.0, base: 0.2, e: 12.95, deep: 6.05, roof: [0.4, 1.4], tints: {brick: '#6a5855', greyBrick: '#574845', gold: '#a08a5e', bronze: '#3a4a40'},
  draw: h => {
    const S = [[3.92, 5.8], [6.85, 8.8], [9.85, 11.8]], M = [3.93, 7.65, 11.35];
    for (const [a, z] of S) { for (const t of M) h.casement(t - 0.92, t + 0.92, a, z, {posts: [t], bar: z - 0.68}); for (const t of [0.35, 1.35, 13.45]) h.hole(rect(t - 0.11, t + 0.11, a + 1.0, z - 0.2)); for (const t of [0.35, 1.35, 13.45]) h.p.face(rect(t - 0.11, t + 0.11, a + 1.0, z - 0.2), [], -0.22, 'glass'); for (const t of M) h.box(t - 0.22, t + 0.22, z + 0.28, z + 0.5, 0.05, 'gold'); h.course(a - 0.98, 0.07, 0.03, 'greyBrick'); }
    h.course(12.25, 0.22, 0.08, 'greyBrick'); h.course(12.8, 0.16, 0.16, 'greyBrick');
    for (const [l, r] of [[h.l, 0.6], [1.0, 2.1], [13.0, h.r]]) h.box(l, r, 12.8, 13.12, 0.22, 'greyBrick');
    // the gable stands a little before the wall, over the stair
    const g: Pt[] = [[5.95, 12.6], [9.35, 12.6], [9.35, 14.25], [8.95, 14.35], [8.05, 15.75], [8.05, 16.4], [7.3, 16.4], [7.3, 15.75], [6.35, 14.35], [5.95, 14.25]];
    h.p.slab(g, -0.3, 0.12, WALL, [rect(7.25, 8.05, 12.85, 13.9)]); h.p.face(rect(7.2, 8.1, 12.8, 13.95), [], -0.06, 'glass'); h.p.box(7.25, 8.05, 13.3, 13.38, -0.05, 0.02, FRAME); h.p.box(7.62, 7.68, 12.85, 13.35, -0.05, 0.02, FRAME);
    h.p.face([...g].reverse(), [], -0.31, WALL); h.p.box(5.9, 9.4, 14.2, 14.32, -0.32, 0.18, SILL); h.p.box(7.25, 8.1, 16.36, 16.46, -0.32, 0.18, SILL); h.pipe(0.8);
  },
  grounds: {home: h => { for (const t of [3.93, 11.35]) h.casement(t - 0.92, t + 0.92, 0.95, 2.9, {posts: [t], bar: 2.25}); doors(h, [[6.75, 7.62], [7.68, 8.55]], 0.3, 2.9, 0.5); h.box(6.5, 8.8, 3.0, 3.3, 0.08, 'gold'); h.course(0.85, 0.07, 0.03, 'greyBrick'); }},
};

/** 1896: pale red fronts with a balcony before the middle doors of every floor, a slated top storey and a white hoist dormer. */
const slated: Design = {
  id: 'three-balconies', from: '0363100012159910', W: 6.0, left: -0.2, base: 0.35, e: 15.3, deep: 14, roof: [1.4, 0.7], tints: {brick: '#94746a', greyBrick: '#7d5e55', bronze: '#22262b'},
  draw: h => {
    for (const [a, z] of [[6.05, 8.22], [9.0, 11.2], [11.95, 14.1]]) {
      for (const t of [0.84, 4.5]) h.casement(t - 0.56, t + 0.56, a, z, {bar: z - 0.72}); h.casement(2.12, 3.25, a - 0.3, z, {low: [2.68], bar: z - 0.72});
      for (const t of [0.84, 2.68, 4.5]) h.box(t - 0.62, t + 0.62, z + 0.02, z + 0.24, 0.03, 'greyBrick'); h.juliet(2.68, a > 11 ? 1.35 : 1.75, a - 0.32, 1.0);
    }
    h.course(14.72, 0.14, 0.08, 'greyBrick'); h.course(14.95, 0.35, 0.4, WHITE);
    for (const t of [0.9, 4.6]) { h.p.slab(rect(t - 0.45, t + 0.45, 15.35, 16.45), -0.35, -0.05, FRAME, [rect(t - 0.36, t + 0.36, 15.45, 16.35)]); h.p.face(rect(t - 0.38, t + 0.38, 15.42, 16.38), [], -0.1, 'glass'); h.p.box(t - 0.5, t + 0.5, 16.45, 16.52, -0.8, 0.0, SLATE); }
    h.p.box(h.l, h.r, 16.65, 16.78, -0.95, -0.5, WHITE); h.dormer(2.62, 1.5, 17.05);
  },
  grounds: Object.fromEntries([false, true].map(arch => [arch ? 'arch' : 'stair', (h: House) => { for (const t of [0.84, 2.68]) { h.casement(t - 0.56, t + 0.56, 3.05, 5.35, {bar: 4.6}); h.casement(t - 0.56, t + 0.56, 1.05, 2.15, {posts: [t]}); h.box(t - 0.62, t + 0.62, 5.37, 5.55, 0.03, 'greyBrick'); } h.porch(3.75, 5.15, 0.35, 5.25, 2.2, {arch}); }])),
};

/** 1923: red-brown brick over a strip of windows in pale concrete that runs along the whole row. */
const strip: Design = {
  id: 'concrete-strip', from: '0363100012072690', W: 7.55, left: 0.0, base: 0.35, e: 15.4, deep: 12.4, roof: [0.1, 0.5], slots: {blue: 'stucco'}, tints: {brick: '#7f5650', greyBrick: '#534342', blue: '#a39f97', bronze: '#2f2b29'},
  draw: h => {
    for (const [a, z] of [[7.2, 8.95], [10.2, 11.95]]) for (const l of [0.5, 4.22]) h.casement(l, l + 2.45, a, z, {posts: [l + 1.22], bar: a + 0.95, f: 0.12});
    for (const l of [0.1, 5.45]) h.casement(l, l + 1.65, 13.4, 14.2, {posts: [l + 0.83], f: 0.11});
    // the strip stands out, with a pale pier between every two windows
    h.p.box(h.l, h.r, 6.0, 6.42, 0, 0.4, 'blue'); h.p.box(h.l, h.r, 4.0, 4.28, 0, 0.32, 'blue'); h.p.box(h.l, h.r, 4.28, 6.0, 0, 0.12, FRAME);
    for (const t of [0.8, 2.75, 4.68, 6.55]) { h.p.face(rect(t - 0.6, t + 0.6, 4.4, 5.72), [], 0.125, 'glass'); for (const x of [t - 0.62, t - 0.04, t + 0.54]) h.p.box(x, x + 0.08, 4.35, 5.72, 0.12, 0.16, FRAME); h.p.box(t - 0.62, t + 0.62, 5.68, 5.95, 0.12, 0.18, FRAME); }
    for (const t of [h.l + 0.09, 1.78, 3.72, 5.62, h.r - 0.09]) h.p.box(t - 0.18 < h.l ? h.l : t - 0.18, Math.min(h.r, t + 0.18), 4.28, 6.0, 0.12, 0.3, 'blue');
    h.box(h.l, h.r, 3.02, 3.2, 0.35, WHITE); for (const t of [0.15, 3.75, 7.3]) h.box(t - 0.18 < h.l ? h.l : t - 0.18, Math.min(h.r, t + 0.18), 3.2, 3.42, 0.35, WHITE);
    h.course(15.18, 0.22, 0.6, FRAME); h.p.box(0.95, 1.05, 14.9, 15.0, 0, 0.8, IRON); h.zones = [[3.0, 'greyBrick']];
  },
  grounds: {porch: h => { for (const t of [0.92, 2.78, 4.6]) h.casement(t - 0.6, t + 0.6, 0.98, 2.9, {bar: 1.98, f: 0.11}); h.porch(5.75, 7.5, 0.35, 2.4, 0.5); h.box(5.55, h.r, 2.4, 3.02, 0.1, 'blue'); }},
};

/** 1888 to 1889, on the Marnixstraat's canal side: three arched windows wide under a heavy cornice and a hoist dormer. */
const arched: Design = {
  id: 'wide-arches', from: '0363100012169469', W: 6.0, left: 0.5, base: 0.55, e: 15.2, deep: 13, roof: [0.25, 3], tints: {brick: '#6d4f4a', greyBrick: '#5a3f3b', ochre: '#cbc4b2'},
  draw: h => {
    const T = [1.53, 3.5, 5.53];
    for (const [sill, head] of [[5.15, 7.0], [8.05, 9.85], [10.8, 12.6]]) h.win(T, 1.08, sill, head, {rise: 0.18, th: 0.24, post: true});
    h.cornice(13.35, {out: 0.7, blocks: [2.5, 4.5]}); h.box(2.45, 4.55, 13.55, 14.6, 0.16, WHITE); h.dormer(3.55, 1.4, 16.55);
  },
  grounds: {stair: h => { h.win([1.53, 3.5], 1.08, 2.2, 4.1, {rise: 0.16, th: 0.24, post: true}); for (const t of [1.53, 3.5]) { h.hole(rect(t - 0.45, t + 0.45, 0.65, 1.15)); h.p.face(rect(t - 0.45, t + 0.45, 0.65, 1.15), [], -0.22, 'glass'); } h.porch(4.98, 6.05, 0.55, 4.25, 1.7); h.box(h.l, 4.98, 1.3, 1.4, 0.05, 'greyBrick'); h.box(h.l, 4.98, 0, 0.55, 0.05, PLINTH); }},
};

/** Their neighbours with a white key over every window, some with a tiled frieze between the brackets. */
const keys = (id: string, from: string, frieze: boolean): Design => ({
  id, from, W: 6.05, left: 0.4, base: 0.3, e: 14.75, deep: 13, roof: [0.25, 3], tints: {brick: '#765954', greyBrick: '#61453f', red: '#a5705c', ochre: '#d2ccba'},
  draw: h => {
    const T = [1.62, 3.42, 5.22];
    for (const [sill, head] of [[4.55, 6.4], [7.4, 9.2], [10.2, 12.0]]) h.win(T, 1.08, sill, head, {rise: 0.14, th: 0.22, key: true, post: true, rail: true});
    if (frieze) { h.box(h.l, h.r, 12.98, 13.08, 0.1, WHITE); h.cornice(14.0, {out: 0.7, every: 0.45}); for (const t of [0.72, 2.52, 4.32, 6.12]) h.p.run([[0.03, 12.9], [0.12, 12.9], [0.2, 13.4], [0.5, 14.05], [0.03, 14.05]], t - 0.08, t + 0.08, WHITE); for (const t of T) h.box(t - 0.6, t + 0.6, 13.2, 13.55, 0.03, 'red'); h.dormer(3.42, 1.35, 15.85); }
    else { h.cornice(13.0, {out: 0.65, dentils: 0.25}); h.dormer(3.42, 1.35, 16.0); }
  },
  grounds: {stair: h => { h.win([3.42, 5.22], 1.08, 1.85, 3.65, {rise: 0.14, th: 0.22, key: true, post: true}); for (const t of [3.42, 5.22]) { h.hole(rect(t - 0.45, t + 0.45, 0.4, 0.95)); h.p.face(rect(t - 0.45, t + 0.45, 0.4, 0.95), [], -0.22, 'glass'); } h.porch(1.08, 2.16, 0.3, 3.75, 1.5); h.box(2.3, h.r, 1.55, 1.7, 0.07, WHITE); }},
});

/** 1886: plain red-brown fronts, a deep smooth cornice, two dark front doors beside two windows. */
const smooth: Design = {
  id: 'smooth-cornice', from: '0363100012156379', W: 5.5, left: 0.45, base: 0.55, e: 14.95, deep: 12, roof: [0.25, 3], tints: {brick: '#644f50', greyBrick: '#544343', ochre: '#bdb7aa', bronze: '#262425'},
  draw: h => {
    for (const [a, z] of [[4.3, 6.42], [7.45, 9.55], [10.6, 12.6]]) { h.win([1.67, 3.25, 4.82], 1.1, a, z, {rise: 0.06, th: 0.24}); }
    h.cornice(13.35, {out: 0.6}); h.dormer(3.22, 1.4, 16.8);
  },
  grounds: {home: h => { doors(h, [[0.8, 1.6], [1.66, 2.44]], 0.65, 3.3, 0.5); for (const t of [3.38, 4.88]) h.casement(t - 0.54, t + 0.54, 1.25, 3.3, {bar: 2.6}); foot(h, 0.95, [[0.8, 2.44]]); }},
};

/** 1925: brown brick with a row of little attic windows in a chequered band, a balcony along the first floor. */
const chequered: Design = {
  id: 'chequered-attic', from: '0363100012065225', W: 6.27, left: -0.05, base: 0.75, e: 15.15, deep: 11, roof: [0.6, 1.4], slots: {slate: 'roofTile'}, tints: {brick: '#6b5048', greyBrick: '#4d3c38', slate: '#6d5a4c', bronze: '#7a4a2c', gold: '#a3947a'},
  draw: h => {
    for (const [a, z] of [[7.6, 9.35], [10.7, 12.45]]) { h.casement(1.42, 2.68, a, z, {posts: [2.05], bar: z - 0.2}); h.casement(3.65, 6.0, a, z, {posts: [4.05, 5.6]}); }
    h.casement(1.42, 2.68, 3.95, 6.1, {posts: [2.05]}); h.casement(3.65, 6.0, 3.95, 6.1, {posts: [4.12, 4.82, 5.52]});
    h.box(h.l, h.r, 3.68, 3.86, 0.95, SILL); railing(h, 1.2, h.r - 0.05, 3.86); for (const t of [0.42, 0.78]) { h.hole(rect(t - 0.1, t + 0.1, 4.1, 6.2)); h.p.face(rect(t - 0.1, t + 0.1, 4.1, 6.2), [], -0.22, 'glass'); }
    for (let i = 0; i < 5; i++) { const t = 0.55 + i * 1.28; h.casement(t - 0.36, t + 0.36, 13.8, 14.6, {f: 0.07, sill: FRAME}); if (i < 4) for (let k = 0; k < 9; k++) h.box(t + 0.42 + (k % 3) * 0.15, t + 0.53 + (k % 3) * 0.15, 13.86 + Math.floor(k / 3) * 0.25, 14.0 + Math.floor(k / 3) * 0.25, 0.03, 'gold'); }
    h.course(13.62, 0.1, 0.05, 'greyBrick'); h.course(15.0, 0.15, 0.35, WHITE);
  },
  grounds: {home: h => { doors(h, [[1.52, 2.42]], 1.0, 3.1, 0.35); h.porch(0.05, 0.98, 0.75, 3.4, 1.9); h.casement(2.95, 6.0, 1.5, 3.35, {posts: [3.55, 5.4], bar: 2.85, small: 2}); }},
};

/** 1927: windows and white boards joined into one strip a floor, under a deep tiled roof with a long dormer. */
const boards: Design = {
  id: 'white-strips', from: '0363100012082971', W: 6.87, left: 0.0, base: 0.35, e: 12.85, deep: 11, roof: [2.5, 2.2], slots: {slate: 'roofTile'}, tints: {brick: '#6b5351', greyBrick: '#543e44', slate: '#6e5049', bronze: '#5c3226'},
  draw: h => {
    for (const [i, a] of [4.22, 7.25, 10.3].entries()) {
      const z = a + 1.6; h.casement(1.42, 2.32, a, z, {sill: FRAME}); h.casement(0.88, 1.42, z - 0.95, z, {sill: FRAME}); h.casement(3.05, 6.4, a, z, {posts: [3.9, 4.72, 5.55], sill: FRAME});
      h.box(2.32, 3.05, a, z, 0.02, FRAME); for (let t = 2.42; t < 3.0; t += 0.16) h.box(t, t + 0.05, a + 0.06, z - 0.06, 0.05, FRAME); h.box(6.4, h.r, a, z, 0.02, FRAME);
      if (i === 2) h.box(h.l, 0.88, z - 0.95, z, 0.03, FRAME);
    }
    h.box(h.l, h.r, 12.05, 12.35, 0.05, FRAME); h.course(12.6, 0.28, 0.75, WHITE);
    const p = h.p; p.box(2.95, 6.87, 13.55, 14.75, -1.9, -0.45, FRAME); p.box(2.8, 6.87, 14.75, 14.9, -2.0, -0.2, WHITE);
    for (let k = 0; k < 4; k++) p.face(rect(3.12 + k * 0.92, 3.94 + k * 0.92, 13.7, 14.6), [], -0.44, 'glass');
  },
  grounds: {arch: h => { h.porch(h.l + 0.02, 0.98, 0.35, 2.45, 0.5, {arch: true}); h.casement(3.0, 6.6, 0.95, 2.45, {posts: [3.72, 4.44, 5.16, 5.88], sill: FRAME}); h.box(2.45, h.r, 2.52, 2.68, 0.6, WHITE); for (const y of [0.95, 1.35, 1.75, 2.15]) h.box(2.35, 2.95, y, y + 0.2, 0.05, SILL); }},
};

/** 1925: pale brick with cream frames, a small window beside three square ones, a ladder of raised bricks at the edge. */
const ladder: Design = {
  id: 'brick-ladder', from: '0363100012142762', W: 8.68, left: -0.35, base: 0.35, e: 15.85, deep: 11, roof: [0.1, 0.5], tints: {brick: '#8c7d79', greyBrick: '#5d4e4b', frame: '#ddd8bf', bronze: '#27453b'},
  draw: h => {
    const T = [3.2, 5.12, 7.03];
    for (const [a, z] of [[4.35, 6.0], [7.45, 9.08], [10.55, 12.18]]) { for (const t of T) h.casement(t - 0.66, t + 0.66, a, z, {bar: z - 0.35, f: 0.13, sill: FRAME}); h.casement(0.92, 1.95, a - 0.05, a + 0.88, {f: 0.12, sill: FRAME}); h.box(2.4, 7.8, a - 0.3, a - 0.22, 0.05, 'greyBrick'); h.box(0.8, 2.05, a - 0.2, a - 0.13, 0.04, 'greyBrick'); h.box(2.4, 7.8, z + 0.05, z + 0.11, 0.04, 'greyBrick'); }
    for (const t of T) h.casement(t - 0.38, t + 0.38, 13.62, 14.35, {f: 0.12, sill: FRAME});
    for (let y = 3.5; y < 12; y += 0.42) h.box(-0.28, 0.15, y, y + 0.2, 0.09, 'greyBrick');
    h.course(13.38, 0.06, 0.03, 'greyBrick'); h.course(15.4, 0.14, 0.06, 'greyBrick'); h.course(15.77, 0.09, 0.1, FLAT); h.p.box(4.07, 4.15, 15.3, 15.4, 0, 0.9, IRON);
  },
  grounds: {home: h => { doors(h, [[0.22, 1.1], [1.16, 2.04]], 0.5, 2.7, 0.15); h.box(h.l, 2.35, 2.72, 2.9, 0.55, SILL); for (const t of [3.2, 5.12, 7.03]) h.casement(t - 0.66, t + 0.66, 1.15, 2.62, {bar: 2.25, f: 0.13, sill: FRAME}); }},
};

/** 1905: orange-brown brick with bands of yellow, a boarded gutter on blocks and a broad hoist dormer. */
const banded: Design = {
  id: 'yellow-bands', from: '0363100012106023', W: 6.58, left: 0.0, base: 0.4, e: 13.6, deep: 11, roof: [0.4, 2.4], tints: {brick: '#80675f', greyBrick: '#6f5044', gold: '#b08a4c', bronze: '#2a2928'},
  draw: h => {
    const T = [1.53, 3.38, 5.22];
    for (const [a, z] of [[4.05, 6.05], [7.15, 9.15], [10.3, 12.3]]) { for (const t of T) { h.casement(t - 0.55, t + 0.55, a, z, {bar: z - 0.65, sill: WHITE}); h.box(t - 0.62, t + 0.62, z + 0.02, z + 0.22, 0.02, 'greyBrick'); if (a < 10) h.box(t - 0.09, t + 0.09, z + 0.4, z + 0.58, 0.02, 'gold'); } for (const y of [a + 0.1, z - 0.65]) h.stripes(T, 1.2, [y], 0.08, 'gold'); }
    h.course(13.38, 0.22, 0.6, WHITE); for (let t = 0.3; t < 6.5; t += 0.62) h.p.run([[0.03, 12.85], [0.1, 12.85], [0.5, 13.38], [0.03, 13.38]], t - 0.05, t + 0.05, WHITE);
    h.dormer(3.4, 1.9, 14.9, {out: 0.5});
  },
  grounds: {home: h => { doors(h, [[0.12, 0.98], [1.18, 2.04]], 0.6, 2.8, 0.35); h.box(0.02, 2.2, 2.85, 3.02, 0.12, WHITE); for (const t of [3.38, 5.22]) { h.casement(t - 0.55, t + 0.55, 1.2, 2.95, {bar: 2.4, sill: WHITE}); h.box(t - 0.62, t + 0.62, 2.97, 3.17, 0.02, 'greyBrick'); } h.course(3.72, 0.08, 0.02, 'gold'); }},
};

/** 1893: narrow brown fronts, three windows side by side, a door at either end of a broad ground-floor window. */
const twoEnds: Design = {
  id: 'door-each-side', from: '0363100012169792', W: 5.6, left: -0.3, base: 0.5, e: 14.1, deep: 11, roof: [0.25, 3], tints: {brick: '#745d58', greyBrick: '#5e4945', ochre: '#bcb6a9', bronze: '#2c2a2a'},
  draw: h => { for (const [a, z] of [[4.55, 6.62], [7.45, 9.5], [10.4, 12.35]]) h.win([0.85, 2.4, 3.95], 1.1, a, z, {rise: 0.06, th: 0.22}); h.cornice(13.0, {out: 0.5, dentils: 0.2}); h.dormer(2.4, 1.3, 15.35); h.course(4.0, 0.14, 0.05, 'greyBrick'); },
  grounds: {home: h => { doors(h, [[0.02, 0.72], [3.92, 4.66]], 0.6, 3.6, 0.65); h.casement(1.25, 3.4, 1.3, 3.55, {posts: [2.32], bar: 2.9}); foot(h, 0.9, [[0.02, 0.72], [3.92, 4.66]]); }},
};

/** 1926: dark brick under tiles, cream strips of windows and a broad dormer; a timber shaft beside them. */
const cream: Design = {
  id: 'cream-strips', from: '0363100012099167', W: 6.05, left: -0.1, base: 0.45, e: 9.6, deep: 11, roof: [3.1, 2.4], slots: {slate: 'roofTile'}, tints: {brick: '#5f4d48', greyBrick: '#4a3c39', slate: '#70503f', frame: '#cfc5a2', ochre: '#d0c7a6', bronze: '#26302a', concrete: '#4c3f37'},
  draw: h => {
    for (const [a, z] of [[4.22, 5.88], [7.22, 8.72]]) h.casement(1.32, 5.5, a, z, {posts: [2.55, 3.55, 4.5], bar: z - 0.5, f: 0.12, sill: FRAME});
    h.box(0.85, h.r, 9.2, 9.55, 0.6, WHITE); h.box(h.l, 0.75, 6.0, 9.95, 0.3, 'concrete'); h.pipe(0.25);
    const p = h.p; p.box(-0.1, 5.35, 10.35, 12.0, -1.9, -0.3, FRAME); p.box(-0.1, 5.45, 12.0, 12.14, -2.0, -0.15, WHITE);
    for (const [a, z] of [[0.62, 1.42], [1.52, 2.32], [2.68, 3.45], [3.55, 4.3], [4.4, 5.15]]) { p.face(rect(a, z, 10.5, 11.32), [], -0.29, 'glass'); p.face(rect(a, z, 11.4, 11.88), [], -0.29, 'glass'); }
  },
  grounds: {home: h => { h.casement(1.32, 3.88, 1.25, 3.05, {posts: [2.17, 3.02], bar: 2.5, f: 0.12, sill: FRAME}); doors(h, [[4.15, 4.98], [5.1, 5.9]], 0.5, 3.0, 0.65); h.box(4.02, h.r, 2.98, 3.1, 0.06, FRAME); }},
};

/** 1928: dark brick, two broad windows in three parts a floor, a white strip of attic lights under the eaves. */
const attic: Design = {
  id: 'white-attic-strip', from: '0363100012094417', W: 9.55, left: -0.95, base: 0.4, e: 15.2, deep: 11, roof: [0.4, 1.2], tints: {brick: '#5a4948', greyBrick: '#453735', slate: '#56504a', bronze: '#5f3027'},
  draw: h => {
    for (const [a, z] of [[4.25, 5.95], [7.3, 9.0], [10.25, 11.92]]) for (const l of [0.18, 4.86]) h.casement(l, l + 2.72, a, z, {posts: [l + 0.6, l + 2.12], bar: z - 0.6});
    h.box(h.l, h.r, 13.5, 14.45, 0.05, FRAME); for (let t = h.l + 0.35; t < h.r - 0.4; t += 0.68) h.p.face(rect(t, t + 0.48, 13.68, 14.3), [], 0.055, 'glass');
    h.course(15.0, 0.2, 0.55, SILL); h.course(3.0, 0.1, 0.05, 'greyBrick'); h.p.box(-0.3, 0.55, 15.3, 17.0, -1.6, -0.7, WALL); h.pipe(8.45);
  },
  grounds: {home: h => { doors(h, [[-0.6, 0.28], [0.4, 1.28], [3.68, 4.5]], 0.6, 2.95, 0.45); h.casement(1.9, 3.02, 1.15, 2.9, {bar: 2.35, small: 4}); h.casement(5.1, 7.6, 1.15, 2.9, {posts: [5.7, 7.0], bar: 2.35, small: 3}); for (const [l, r] of [[3.1, 3.6], [4.58, 5.02], [7.7, h.r]]) for (const y of [1.0, 1.55, 2.1]) h.box(l, r, y, y + 0.24, 0.02, SILL); }},
};

/** 1927: brown brick under a tiled roof: two square windows and a tall broad one with narrow side lights on every floor. */
const tall: Design = {
  id: 'square-and-tall', from: '0363100012102769', W: 8.43, left: 0.2, base: 0.95, e: 13.4, deep: 10, roof: [1.6, 1.9], slots: {slate: 'roofTile'}, tints: {brick: '#5f4e4b', greyBrick: '#4d3d3b', slate: '#573c3a', bronze: '#22332c'},
  draw: h => {
    for (const a of [4.62, 7.65, 10.62]) { for (const l of [0.68, 2.68]) h.casement(l, l + 1.36, a, a + 1.54, {bar: a + 1.3, f: 0.12, sill: FRAME}); h.casement(5.05, 7.22, a - 0.24, a + 1.8, {posts: [5.52, 6.75], sill: FRAME}); }
    h.course(13.25, 0.15, 0.4, SILL); h.p.box(5.6, 6.55, 13.6, 14.6, -1.5, -0.2, FRAME); h.p.face(rect(5.78, 6.37, 13.75, 14.4), [], -0.19, 'glass'); h.p.box(5.5, 6.65, 14.6, 14.7, -1.6, -0.05, SILL);
  },
  grounds: {home: h => { doors(h, [[0.42, 1.28], [3.68, 4.5]], 1.0, 2.95, 0.3); h.casement(1.85, 3.12, 1.45, 2.9, {f: 0.12, sill: FRAME}); h.casement(5.05, 7.22, 1.45, 3.4, {posts: [5.52, 6.75], sill: FRAME}); foot(h, 1.4, [[0.42, 1.28], [3.68, 4.5]]); }},
};

/** 1884 to 1890: two windows wide, brick striped with white, every arch with white ends and a key, a plastered top under the cornice. */
const striped: Design = {
  id: 'striped-two-wide', from: '0363100012163461', W: 4.0, left: 0.4, base: 0.3, e: 15.2, deep: 12, roof: [0.25, 3], tints: {brick: '#7a5452', greyBrick: '#64423f', ochre: '#d6cfbd', gold: '#7a5149', pink: '#87939a', dark: '#2b3034'},
  draw: h => {
    const T = [1.6, 3.45];
    for (const [a, z] of [[5.3, 7.0], [8.2, 9.9]]) h.win(T, 1.04, a, z, {rise: 0.12, th: 0.32, key: true, blocks: true, rail: true});
    h.win(T, 1.04, 11.15, 12.85, {rise: 0.12, th: 0.2, rail: true}); h.stripes(T, 1.12, [5.75, 6.5, 8.65, 9.4, 11.6, 12.3], 0.12);
    // the plaster comes down between the arches of the top floor
    h.box(h.l, h.r, 13.3, 14.4, 0.03, WHITE); let a = h.l; for (const t of [...T, 99]) { const z = Math.min(h.r, t - 0.6); if (z - a > 0.05) h.box(a, z, 12.75, 13.3, 0.03, WHITE); a = t + 0.6; }
    for (const y of [8.0, 10.95]) for (let t = h.l + 0.12; t < h.r - 0.1; t += 0.24) h.box(t, t + 0.1, y, y + 0.13, 0.06, WHITE);
    h.box(0.42, 0.8, 5.0, 14.2, 0.09, WALL); for (let y = 5.2; y < 13; y += 0.55) h.box(0.4, 0.82, y, y + 0.12, 0.1, WHITE);
    h.cornice(14.3, {out: 0.6, blocks: [0.6, 4.2]}); h.dormer(2.55, 1.3, 16.35); h.course(4.88, 0.12, 0.08, 'greyBrick');
  },
  grounds: {
    stair: h => { h.casement(0.88, 2.52, 2.25, 4.2, {posts: [1.7], bar: 3.5}); h.arch(1.7, 1.7, 4.22, 4.42, 'greyBrick', 0.25); h.porch(3.12, 4.32, 0.3, 4.4, 1.9); h.box(h.l, 3.05, 0, 1.45, 0.05, SILL); h.casement(1.15, 2.1, 0.55, 1.2, {}); },
    front: h => { h.box(h.l, h.r, 4.25, 4.8, 0.12, WHITE); h.box(h.l, h.r, 4.8, 4.92, 0.3, WHITE); for (const [l, r] of [[0.55, 1.35], [3.45, 4.25]]) h.door(l, r, 0.4, 4.1, {light: 1.5, leaf: 'bronze', frame: WHITE}); h.pane(1.5, 3.3, 1.0, 4.1, {cols: 1, bar: 2.7, tops: 4}); for (const t of [0.46, 1.42, 3.38, 4.34]) h.box(t - 0.07, t + 0.07, 0.3, 4.25, 0.08, WHITE); },
    /** a grey plastered front with three lights over a door and a glazed pair of doors */
    studio: h => { h.zones.push([4.86, 'pink']); h.casement(1.02, 1.98, 2.5, 4.15, {bar: 3.55, frame: WHITE}); h.casement(2.14, 4.14, 2.5, 4.15, {posts: [3.14], bar: 3.55, frame: WHITE}); h.box(0.96, 4.2, 2.18, 2.42, 0.05, WHITE); h.door(1.02, 1.98, 0.36, 2.15, {leaf: 'bronze', frame: WHITE}); h.casement(2.14, 4.14, 0.4, 2.15, {posts: [3.14], frame: WHITE, f: 0.16}); },
    /** a black timber front, five small lights over a wide window, its door on the left */
    black: h => { h.zones.push([4.4, 'dark']); h.box(h.l, h.r, 4.34, 4.44, 0.14, WHITE); h.box(h.l, h.r, 2.3, 2.48, 0.1, 'dark'); h.casement(0.95, 3.95, 2.65, 3.55, {posts: [1.55, 2.15, 2.75, 3.35], frame: 'dark', sill: 'dark'}); h.door(0.72, 1.55, 0.36, 2.24, {leaf: 'bronze', frame: 'dark'}); h.casement(1.68, 4.12, 0.75, 2.24, {posts: [2.9], frame: 'dark', sill: 'dark'}); },
  },
};

/** 1885: tall red fronts with three plain windows, an arched stair porch with white blocks, a patterned band and a slated top storey. */
const porched: Design = {
  id: 'arched-porch', from: '0363100012160463', W: 4.85, left: 0.05, base: 0.35, e: 15.1, deep: 12, roof: [1.1, 0.7], tints: {brick: '#7b5e58', greyBrick: '#694641', gold: '#a88b70'},
  draw: h => {
    const T = [1.12, 2.53, 3.93];
    for (const [a, z] of [[5.7, 7.65], [8.52, 10.5], [11.42, 13.2]]) for (const t of T) { h.casement(t - 0.47, t + 0.47, a, z, {bar: z - 0.62}); h.box(t - 0.52, t + 0.52, z + 0.02, z + 0.22, 0.02, 'greyBrick'); h.rail(t, 0.8, a + 0.05); }
    h.course(13.78, 0.08, 0.05, 'gold'); h.course(14.4, 0.08, 0.05, 'gold'); for (let t = 0.25; t < 4.8; t += 0.36) h.p.slab([[t, 14.0], [t + 0.13, 14.13], [t, 14.26], [t - 0.13, 14.13]], 0, 0.03, 'gold');
    h.cornice(14.55, {out: 0.5, every: 0.8}); h.dormer(2.53, 1.15, 16.45);
    for (const t of [0.8, 4.25]) { h.p.slab(rect(t - 0.32, t + 0.32, 15.2, 16.0), -0.35, -0.05, FRAME, [rect(t - 0.25, t + 0.25, 15.28, 15.92)]); h.p.face(rect(t - 0.27, t + 0.27, 15.25, 15.95), [], -0.1, 'glass'); h.p.box(t - 0.36, t + 0.36, 16.0, 16.07, -0.7, 0, SLATE); }
  },
  grounds: {stair: h => {
    for (const t of [1.12, 2.53]) { h.casement(t - 0.47, t + 0.47, 2.92, 4.85, {bar: 4.2}); h.box(t - 0.52, t + 0.52, 4.87, 5.07, 0.02, 'greyBrick'); h.casement(t - 0.47, t + 0.47, 0.75, 1.95, {bar: 1.55}); }
    h.porch(3.4, 4.5, 0.35, 4.75, 2.0, {arch: true}); h.arch(3.95, 1.1, 4.2, 4.75, 'greyBrick', 0.2); for (const t of [3.3, 4.6]) { h.box(t - 0.12, t + 0.12, 4.05, 4.3, 0.06, WHITE); h.box(t - 0.12, t + 0.12, 2.85, 3.05, 0.06, WHITE); }
  }},
};

export const rows1885: Design[] = [yellow('yellow-flat', '0363100012072787', false), yellow('yellow-corner-bay', '0363100012062016', true), grooved, gabled, slated, strip, arched, keys('white-keys', '0363100012173333', false), keys('white-keys-frieze', '0363100012173338', true),
  smooth, chequered, boards, ladder, banded, twoEnds, cream, attic, tall, striped, porched];
