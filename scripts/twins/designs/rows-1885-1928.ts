/** Rows of 1885 to 1928 that were put up a street length at a time: arched canal-side fronts, a gabled block, and 1920s flats. */
import {FLAT, FRAME, IRON, PLINTH, rect, SILL, SLATE, WALL, WHITE, type Design, type House, type Pt} from '../house.ts';

const doors = (h: House, at: Pt[], foot: number, top: number, light = 0.5) => { for (const [a, z] of at) h.door(a, z, foot, top, {light, frame: FRAME}); };
const mid = (a: number, z: number) => [(a + z) / 2];

/** 1924: yellow brick, broad windows in two halves; at the end of a pair a glazed corner bay between two chimneys. */
const yellow = (id: string, from: string, corner: boolean): Design => ({
  id, from, W: 7.95, left: 0.1, base: 0.3, e: 15.5, deep: 10.3, roof: [0.1, 0.5], tints: {brick: '#7f6d5b', greyBrick: '#66564b', bronze: '#2d2b29'},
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
  id: 'grooved-square', from: '0363100012093645', W: 6.0, left: 0.1, base: 0.35, e: 15.95, deep: 11.4, roof: [0.1, 0.5], tints: {brick: '#6b544c', greyBrick: '#4c3c37', bronze: '#79a9b6'},
  draw: h => {
    for (const [a, z] of [[4.4, 6.1], [7.5, 9.22], [10.6, 12.32]]) { for (const t of [1.08, 3.08, 5.08]) h.casement(t - 0.67, t + 0.67, a, z, {bar: z - 0.42, f: 0.14, sill: FRAME}); h.course(a - 0.28, 0.07, 0.035, 'greyBrick'); h.course(z + 0.03, 0.07, 0.035, 'greyBrick'); }
    for (const t of [2.07, 4.07]) h.casement(t - 0.38, t + 0.38, 13.72, 14.45, {f: 0.13, sill: FRAME});
    h.course(15.55, 0.12, 0.05, 'greyBrick'); h.course(15.87, 0.09, 0.1, FLAT); h.p.box(3.05, 3.13, 15.0, 15.1, 0, 0.9, IRON);
  },
  grounds: {home: h => { doors(h, [[0.3, 1.08], [1.14, 1.95]], 0.5, 2.7, 0.1); for (const t of [3.08, 5.08]) h.casement(t - 0.67, t + 0.67, 1.15, 2.8, {bar: 2.4, f: 0.14, sill: FRAME}); h.box(h.l, 2.2, 2.75, 2.9, 0.3, SILL); h.box(2.0, 2.2, 0.35, 2.75, 0.25, 'greyBrick'); h.course(2.95, 0.07, 0.035, 'greyBrick'); }},
};

/** 1888: a long low block with flats round one stair, a stepped-in gable over the middle. */
const gabled: Design = {
  id: 'middle-gable', from: '0363100012174802', W: 13.75, left: 0.0, base: 0.2, e: 12.95, deep: 6.05, roof: [0.4, 1.4], tints: {brick: '#6a554c', greyBrick: '#57453e', gold: '#a08a5e', bronze: '#3a4a40'},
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
  id: 'three-balconies', from: '0363100012159910', W: 6.0, left: -0.2, base: 0.35, e: 15.3, deep: 14, roof: [1.4, 0.7], tints: {brick: '#94705f', greyBrick: '#7d5a4c', bronze: '#22262b'},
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
  id: 'concrete-strip', from: '0363100012072690', W: 7.55, left: 0.0, base: 0.35, e: 15.4, deep: 12.4, roof: [0.1, 0.5], tints: {brick: '#7f5347', greyBrick: '#53403b', sandstone: '#a39f97', bronze: '#2f2b29'},
  draw: h => {
    for (const [a, z] of [[7.2, 8.95], [10.2, 11.95]]) for (const l of [0.5, 4.22]) h.casement(l, l + 2.45, a, z, {posts: [l + 1.22], bar: a + 0.95, f: 0.12});
    for (const l of [0.1, 5.45]) h.casement(l, l + 1.65, 13.4, 14.2, {posts: [l + 0.83], f: 0.11});
    // the strip stands out, with a pale pier between every two windows
    h.p.box(h.l, h.r, 6.0, 6.42, 0, 0.4, 'sandstone'); h.p.box(h.l, h.r, 4.0, 4.28, 0, 0.32, 'sandstone'); h.p.box(h.l, h.r, 4.28, 6.0, 0, 0.12, FRAME);
    for (const t of [0.8, 2.75, 4.68, 6.55]) { h.p.face(rect(t - 0.6, t + 0.6, 4.4, 5.72), [], 0.125, 'glass'); for (const x of [t - 0.62, t - 0.04, t + 0.54]) h.p.box(x, x + 0.08, 4.35, 5.72, 0.12, 0.16, FRAME); h.p.box(t - 0.62, t + 0.62, 5.68, 5.95, 0.12, 0.18, FRAME); }
    for (const t of [h.l + 0.09, 1.78, 3.72, 5.62, h.r - 0.09]) h.p.box(t - 0.18 < h.l ? h.l : t - 0.18, Math.min(h.r, t + 0.18), 4.28, 6.0, 0.12, 0.3, 'sandstone');
    h.box(h.l, h.r, 3.02, 3.2, 0.35, WHITE); for (const t of [0.15, 3.75, 7.3]) h.box(t - 0.18 < h.l ? h.l : t - 0.18, Math.min(h.r, t + 0.18), 3.2, 3.42, 0.35, WHITE);
    h.course(15.18, 0.22, 0.6, FRAME); h.p.box(0.95, 1.05, 14.9, 15.0, 0, 0.8, IRON); h.zones = [[3.0, 'greyBrick']];
  },
  grounds: {porch: h => { for (const t of [0.92, 2.78, 4.6]) h.casement(t - 0.6, t + 0.6, 0.98, 2.9, {bar: 1.98, f: 0.11}); h.porch(5.75, 7.5, 0.35, 2.4, 0.5); h.box(5.55, h.r, 2.4, 3.02, 0.1, 'sandstone'); }},
};

/** 1888 to 1889, on the Marnixstraat's canal side: three arched windows wide under a heavy cornice and a hoist dormer. */
const arched: Design = {
  id: 'wide-arches', from: '0363100012169469', W: 6.0, left: 0.5, base: 0.55, e: 15.2, deep: 13, roof: [0.25, 3], tints: {brick: '#6d4c42', greyBrick: '#5a3d35', white: '#cbc4b2'},
  draw: h => {
    const T = [1.53, 3.5, 5.53];
    for (const [sill, head] of [[5.15, 7.0], [8.05, 9.85], [10.8, 12.6]]) h.win(T, 1.08, sill, head, {rise: 0.18, th: 0.24, post: true});
    h.cornice(13.35, {out: 0.7, blocks: [2.5, 4.5]}); h.box(2.45, 4.55, 13.55, 14.6, 0.16, WHITE); h.dormer(3.55, 1.4, 16.55);
  },
  grounds: {stair: h => { h.win([1.53, 3.5], 1.08, 2.2, 4.1, {rise: 0.16, th: 0.24, post: true}); for (const t of [1.53, 3.5]) { h.hole(rect(t - 0.45, t + 0.45, 0.65, 1.15)); h.p.face(rect(t - 0.45, t + 0.45, 0.65, 1.15), [], -0.22, 'glass'); } h.porch(4.98, 6.05, 0.55, 4.25, 1.7); h.box(h.l, 4.98, 1.3, 1.4, 0.05, 'greyBrick'); h.box(h.l, 4.98, 0, 0.55, 0.05, PLINTH); }},
};

/** Their neighbours with a white key over every window, some with a tiled frieze between the brackets. */
const keys = (id: string, from: string, frieze: boolean): Design => ({
  id, from, W: 6.05, left: 0.4, base: 0.3, e: 14.75, deep: 13, roof: [0.25, 3], tints: {brick: '#76564b', greyBrick: '#614238', red: '#a5705c', white: '#d2ccba'},
  draw: h => {
    const T = [1.62, 3.42, 5.22];
    for (const [sill, head] of [[4.55, 6.4], [7.4, 9.2], [10.2, 12.0]]) h.win(T, 1.08, sill, head, {rise: 0.14, th: 0.22, key: true, post: true, rail: true});
    if (frieze) { h.box(h.l, h.r, 12.98, 13.08, 0.1, WHITE); h.cornice(14.0, {out: 0.7, every: 0.45}); for (const t of [0.72, 2.52, 4.32, 6.12]) h.p.run([[0.03, 12.9], [0.12, 12.9], [0.2, 13.4], [0.5, 14.05], [0.03, 14.05]], t - 0.08, t + 0.08, WHITE); for (const t of T) h.box(t - 0.6, t + 0.6, 13.2, 13.55, 0.03, 'red'); h.dormer(3.42, 1.35, 15.85); }
    else { h.cornice(13.0, {out: 0.65, dentils: 0.25}); h.dormer(3.42, 1.35, 16.0); }
  },
  grounds: {stair: h => { h.win([3.42, 5.22], 1.08, 1.85, 3.65, {rise: 0.14, th: 0.22, key: true, post: true}); for (const t of [3.42, 5.22]) { h.hole(rect(t - 0.45, t + 0.45, 0.4, 0.95)); h.p.face(rect(t - 0.45, t + 0.45, 0.4, 0.95), [], -0.22, 'glass'); } h.porch(1.08, 2.16, 0.3, 3.75, 1.5); h.box(2.3, h.r, 1.55, 1.7, 0.07, WHITE); }},
});

export const rows1885: Design[] = [yellow('yellow-flat', '0363100012072787', false), yellow('yellow-corner-bay', '0363100012062016', true), grooved, gabled, slated, strip, arched, keys('white-keys', '0363100012173333', false), keys('white-keys-frieze', '0363100012173338', true)];
