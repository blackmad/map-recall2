import type {BuildingTools} from './cultural-builders';
import {disc, letters, poly, ringSlab, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {front, windowKinds} from './canal-monument-row-kit';
import {gableFace, type V2} from './canal-gables';
import {archBand, at, doorLeaf, quayRow, ribbon, type RowSource} from './quay-row-kit';
import {hipBoxes, lump, raiseBoxes, sides, type HipBox} from './hip-block-kit';
import {archRing} from './amsterdam-1900/pieces';
import {loose, storeys} from './amsterdam-1870-row';
import source from './kloveniersburgwal-87-89-footprints.json';

/**
 * Kloveniersburgwal 87-89 (1883), the hall of the "Maatschappij voor den Werkenden Stand": red brick banded with stone, three round
 * arches at the street, three great arched windows behind a balustrade, and a stone-and-brick gable before a hipped roof. Measured from
 * across the canal (b_20250108_1041_Track21, January 2025, 42 m off) and from the quay before it (Track19). The hall behind it is a
 * plain block after the city's outline; its height is inferred.
 */
const C = {brick: 'red', stone: 'sandstone', foot: 'brick', sign: 'green', gilt: 'gold', light: 'ochre', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark), {DOOR} = windowKinds(C.dark, C.dark);
const arc = (r: number, n = 12): V2[] => Array.from({length: n + 1}, (_, k): V2 => [-r * Math.cos(k * Math.PI / n), r * Math.sin(k * Math.PI / n)]);

export function buildKloveniersburgwal8789(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, {P} = quayRow({...raw, nativeRings: []}, [-9.347, -12.686], [-14.975, -2.957]), LEN = 11.24, a = LEN / 2, top = 16.0;
  const main: HipBox = {s: [0, LEN], d: [0, -22.2], levels: [{y: top, in: [0, 0, 0, 0]}, {y: top, in: [0.45, 0, 0, 0]}, {y: 20.4, in: [0.45, 3.5, 3.5, 3.5]}]};
  const hall: HipBox = {s: [-0.5, 16.3], d: [-22.25, -46.9], levels: [{y: 11, in: [0, 0, 0, 0]}, {y: 13, in: [4, 4, 4, 4]}]};
  const [L0] = sides(P, main), bays = [a - 3.33, a, a + 3.33], halfs = [0.9, 1.0, 1.0];
  const round = (s: number, w: number, y: V2, o: Win['o']): Win => at(s, w, y, o, {head: {spring: y[1] - w / 2}} as Partial<Win>);
  const doors = bays.map((s, k) => at(s, halfs[k] * 2 - 0.1, [k ? 0.5 : 0.62, 3.02], DOOR()));
  const f = front('kb87', L0, [[0.72, C.hard], [1.4, C.foot], [99, C.brick]], [
    ...doors, ...bays.map((s, k) => round(s, halfs[k] * 2 - 0.1, [3.4, 3.42 + halfs[k]], SASH(k ? 4 : 2, 1))),
    ...bays.flatMap(s => [at(s - 0.6, 0.98, [6.94, 8.38], SASH(1, 1)), at(s + 0.6, 0.98, [6.94, 8.38], SASH(1, 1)), round(s - 0.6, 0.98, [8.66, 9.98], SASH(1, 1)), round(s + 0.6, 0.98, [8.66, 9.98], SASH(1, 1))]),
    ...bays.flatMap(s => [-0.5, 0.5].map(x => round(s + x, 0.68, [12.72, 14.66], SASH(1, 3)))),
  ], (t, F) => {
    const S = (s: number, y: number, w: number, h: number, d: number, c: Col, out = 0) => slab(t, F.f, s, y, w, h, d, c, out);
    // piers between the arches, banded with stone
    const gaps: V2[] = [[0, bays[0] - 1.08], [bays[0] + 1.08, a - 1.18], [a + 1.18, bays[2] - 1.18], [bays[2] + 1.18, LEN]];
    for (const [x0, x1] of gaps) for (const [y, h, d, c] of [[0, 0.72, 0.16, C.hard], [1.4, 0.24, 0.12, C.stone], [2.4, 0.22, 0.12, C.stone], [3.26, 0.24, 0.15, C.stone]] as [number, number, number, Col][]) S((x0 + x1) / 2, y, x1 - x0 - 0.02, h, d, c);
    bays.forEach((s, k) => {
      const r = halfs[k] + 0.02; doorLeaf(t, F, doors[k], C.iron); if (k) { for (const x of [-0.46, 0.46]) { S(s + x, 1.62, 0.6, 1.2, 0.05, C.light, -0.15); S(s + x, 1.69, 0.48, 1.06, 0.05, C.dark, -0.11); } S(s, 3.04, 2 * r, 0.32, 0.1, C.stone, -0.06); } else { S(s, 3.06, 2 * r, 0.14, 0.08, C.light, -0.12); S(s, 0, 2.3, 0.2, 0.9, C.hard, 0); S(s, 0.2, 2.1, 0.2, 0.6, C.hard, 0); S(s, 0.4, 1.9, 0.2, 0.3, C.hard, 0); }
      archBand(t, F, s, 3.42, 2 * r, r, C.brick, 0.44, 0.09); archBand(t, F, s, 3.42, 2 * r + 0.94, r + 0.47, C.stone, 0.09, 0.12);
      for (const u of [0.18, 0.34, 0.5, 0.66, 0.82]) { const g = u * Math.PI, c = -Math.cos(g), z = Math.sin(g), p = (rr: number, q: number): V2 => [s + c * rr - z * q, 3.42 + z * rr + c * q]; const key = u === 0.5; poly(t, F.f, 0, 0, [p(r + 0.06, 0.09), p(r + 0.06, -0.09), p(r + (key ? 0.72 : 0.58), -0.14), p(r + (key ? 0.72 : 0.58), 0.14)], 0.16, C.stone, 0); }
    });
    for (const s of [bays[0] - 1.72, a - 1.66, a + 1.66]) { S(s, 4.1, 0.3, 0.46, 0.2, C.iron); }
    // the sign with gilded letters, its cornice and the balustrade before the great windows
    longBand(t, F, 0, LEN, 5.08, 5.28, 0.14, C.stone); S(a, 5.32, LEN - 1.5, 0.6, 0.08, C.sign); for (const s of [0.38, LEN - 0.38]) S(s, 5.32, 0.72, 0.6, 0.14, C.stone); letters(t, F.f, 'MAATSCHAPPIJ VOOR DEN WERKENDEN STAND', a, 5.46, 0.08, 0.042, 0.02, C.gilt);
    longBand(t, F, 0, LEN, 5.94, 6.04, 0.2, C.hard); for (let k = 0; k < 44; k++) S(0.13 + k * (LEN - 0.26) / 43, 6.04, 0.12, 0.09, 0.26, C.stone); longBand(t, F, 0, LEN, 6.13, 6.3, 0.34, C.stone);
    for (const s of bays) { for (let k = 0; k < 9; k++) if (k !== 4) { S(s - 1.04 + k * 0.26, 6.3, 0.12, 0.44, 0.14, C.stone, 0.12); lump(t, F, s - 1.04 + k * 0.26, 6.46, 0.09, 0.12, 0.2, C.stone, 0.09); } S(s, 6.3, 0.26, 0.44, 0.3, C.stone); S(s, 6.74, 2.5, 0.14, 0.34, C.stone); }
    for (const [x0, x1] of [[0, bays[0] - 1.3], [bays[0] + 1.3, a - 1.3], [a + 1.3, bays[2] - 1.3], [bays[2] + 1.3, LEN]]) { const m = (x0 + x1) / 2, w = x1 - x0 - 0.02; S(m, 6.3, w, 0.58, 0.18, C.stone); S(m, 7.86, w, 0.16, 0.11, C.stone); S(m, 9.62, w, 0.34, 0.2, C.stone); S(m, 9.96, w + 0.04, 0.1, 0.27, C.stone); if (w > 0.8) S(m, 7.02, w * 0.62, 0.72, 0.06, C.brick); }
    // the three arched windows: stone posts, a transom, a round light in the arch
    for (const s of bays) {
      for (const x of [-1.19, 1.19]) S(s + x, 6.88, 0.2, 3.12, 0.13, C.stone); S(s, 6.88, 0.22, 3.2, 0.13, C.stone); S(s, 8.38, 2.2, 0.26, 0.11, C.stone); disc(t, F.f, s, 10.6, 0.3, 0.05, C.dark, 0.05); ringSlab(t, F.f, s, 10.6, 0.28, 0.4, 0.13, C.stone, 0.0);
      poly(t, F.f, s, 10.0, [...arc(1.2).reverse()], 0.05, C.hard, 0); for (const x of [-0.6, 0.6]) ribbon(t, F, arc(0.5, 8).map(([u, v]): V2 => [s + x + u, 9.5 + v]), 0.12, 0.14, C.stone, 0); for (const x of [-0.7, 0.7]) lump(t, F, s + x, 10.42, 0.13, 0.13, 0.12, C.stone, 0, 0);
      ribbon(t, F, arc(1.2, 14).map(([u, v]): V2 => [s + u, 10.0 + v]), 0.16, 0.17, C.stone, 0); for (const u of [0.1, 0.24, 0.37, 0.5, 0.63, 0.76, 0.9]) { const g = u * Math.PI, c = -Math.cos(g), z = Math.sin(g), p = (rr: number, q: number): V2 => [s + c * rr - z * q, 10.0 + z * rr + c * q]; poly(t, F.f, 0, 0, [p(1.36, 0.08), p(1.36, -0.08), p(1.62, -0.1), p(1.62, 0.1)], 0.12, C.stone, 0); }
    }
    for (const s of [0.75, 3.95, 7.29, 10.49]) disc(t, F.f, s, 11.3, 0.14, 0.07, C.stone);
    // the floor of paired lights between its two cornices
    longBand(t, F, 0, LEN, 12.06, 12.2, 0.12, C.stone); longBand(t, F, 0, LEN, 12.2, 12.36, 0.24, C.hard); longBand(t, F, 0, LEN, 12.36, 12.56, 0.38, C.stone);
    for (const s of bays) { for (const x of [-1.0, 0, 1.0]) { S(s + x, 12.56, 0.24, 2.5, 0.13, C.stone); S(s + x, 14.2, 0.32, 0.12, 0.18, C.stone); } for (const x of [-0.5, 0.5]) archBand(t, F, s + x, 14.32, 0.7, 0.35, C.stone, 0.16, 0.09); S(s, 14.98, 2.3, 0.14, 0.11, C.stone); }
    for (const s of [0.52, a - 1.66, a + 1.66, LEN - 0.52]) { for (const x of [-0.34, 0.34]) S(s + x, 12.56, 0.17, 2.7, 0.15, C.stone); for (const y of [12.62, 13.36, 14.24]) S(s, y, 0.5, 0.12, 0.1, C.stone); S(s, 15.12, 0.86, 0.3, 0.2, C.stone); }
    longBand(t, F, 0, LEN, 15.42, 15.58, 0.14, C.stone); for (let k = 0; k < 15; k++) S(0.24 + k * (LEN - 0.48) / 14, 15.3, 0.16, 0.34, 0.34, C.stone); longBand(t, F, 0, LEN, 15.64, 15.8, 0.42, C.hard); longBand(t, F, 0, LEN, 15.8, 16.02, 0.56, C.stone);
    // the gable: a brick field with stone steps and scrolls, corner blocks beside it
    const edge: V2[] = [[3.4, 15.9], [3.4, 17.2], [3.2, 17.9], [2.8, 18.3], [2.45, 18.8], [2.3, 19.4], [2.3, 20.2], [1.0, 20.2], [0.9, 20.8], [0.9, 21.2]];
    gableFace(t, F.f, [...edge.map(([s, y]): V2 => [a + s, y]), ...edge.slice().reverse().map(([s, y]): V2 => [a - s, y])], 0.42, C.brick, 0.05, [-0.38, 0.38].map(x => ({s: a + x, w: 0.5, y: [16.78, 18.16] as V2, head: 'round' as const, depth: 0.084, cols: 1, rows: 2, frame: C.frame, ring: {w: 0.1, c: C.stone}})), C.frame);
    for (const sg of [-1, 1]) { ribbon(t, F, (sg < 0 ? [[-3.4, 17.2], [-3.2, 17.9], [-2.8, 18.3], [-2.45, 18.8], [-2.3, 19.4], [-2.3, 20.2]] : [[2.3, 20.2], [2.3, 19.4], [2.45, 18.8], [2.8, 18.3], [3.2, 17.9], [3.4, 17.2]]).map(([s, y]): V2 => [a + s, y]), 0.1, 0.56, C.stone, -0.38);
      ringSlab(t, F.f, a + sg * 2.85, 17.4, 0.14, 0.34, 0.09, C.stone, 0.05); for (const [x, w] of [[1.1, 0.24], [1.95, 0.24]]) S(a + sg * x, 16.6, w, 2.4, 0.07, C.stone, 0.05); S(a + sg * 3.1, 16.6, 0.3, 0.6, 0.08, C.stone, 0.05); S(a + sg * 2.16, 20.22, 0.22, 0.5, 0.22, C.stone, -0.1); poly(t, F.f, a + sg * 2.16, 20.72, [[-0.12, 0], [0.12, 0], [0, 0.3]], 0.2, C.stone, -0.1);
      S(a + sg * 4.86, 16.02, 1.3, 0.5, 0.5, C.stone, -0.3); S(a + sg * 4.86, 16.52, 1.1, 0.4, 0.44, C.stone, -0.28); S(a + sg * 4.86, 16.92, 0.7, 0.3, 0.38, C.stone, -0.26); S(a + sg * 4.86, 17.22, 0.34, 0.3, 0.3, C.stone, -0.22); disc(t, F.f, a + sg * 4.86, 16.7, 0.17, 0.05, C.brick, 0.17); }
    for (const [y, w, h, d] of [[16.02, 6.76, 0.14, 0.1], [16.46, 6.76, 0.12, 0.12], [17.5, 4.6, 0.1, 0.1], [18.94, 4.8, 0.2, 0.16], [19.5, 4.5, 0.1, 0.1], [20.1, 4.6, 0.14, 0.2], [21.2, 2.0, 0.16, 0.22]] as [number, number, number, number][]) { if (y === 17.5) { for (const sg of [-1, 1]) S(a + sg * 1.52, y, 1.0, h, d, C.stone, 0.05); } else S(a, y, w, h, d, C.stone, 0.05); }
    for (let k = 0; k < 13; k++) S(a - 3.12 + k * 0.52, 16.2, 0.24, 0.24, 0.05, C.gilt, 0.05); archBand(t, F, a, 18.0, 1.3, 0.62, C.stone, 0.14, 0.09, 0.05); S(a, 19.62, 1.3, 0.46, 0.08, C.stone, 0.05); disc(t, F.f, a, 20.72, 0.28, 0.09, C.stone, 0.05);
    poly(t, F.f, a, 21.36, [[-1.0, 0], [1.0, 0], [0.86, 0.22], [0.4, 0.36], [0.14, 0.7], [0.06, 1.6], [-0.06, 1.6], [-0.14, 0.7], [-0.4, 0.36], [-0.86, 0.22]], 0.3, C.stone, -0.2);
  });
  raiseBoxes(b, raw, hipBoxes(P, [main, hall]), [f], {wall: C.brick, roof: C.slate, ledge: C.stone, frame: C.frame}, w => w.n[0] * L0.N[0] + w.n[1] * L0.N[1] > -0.9);
  // its gate on the Groenburgwal, no. 24: a narrow brick tower with stone bands, a deep round arch over two doors, a great arched window
  loose(b, 'Groenburgwal', [[[32.34, 24.61], [34.34, 21.31]]], [
    {k: {wall: C.brick, arch: C.stone, frame: C.frame, sash: C.frame, sill: C.stone, iron: C.iron, trim: C.white, roof: C.slate, glass: 'glass'}, S: storeys([5.6], [8.6]), e: 10.2, slope: {eaves: 10.2, roof: 11.6, lean: 1.4}, foot: 4.9, heads: ['round'], gutter: 'coping', deep: 6,
      bays: [{t: 1.93, w: 1.7}], tops: [{m: 1.93, half: [[1.85, 10.4], [1.4, 10.6], [1.4, 11.5], [0.75, 12.6], [0.3, 13.2]], w: 0.7, y: [10.6, 11.8], hoist: false, coping: C.stone}],
      more: (p, W) => { for (const y of [1.35, 2.85, 5.0, 7.6, 9.6]) for (const [a, z] of (y < 4 ? [[0, 0.72], [W - 0.72, W]] : y === 7.6 ? [[0, 0.9], [W - 0.9, W]] : [[0, W]])) p.box(a, z, y, y + 0.3, 0, 0.05, C.stone);
        const arch = Array.from({length: 13}, (_, k): V2 => [1.93 + 1.15 * Math.cos(k * Math.PI / 12), 3.15 + 1.15 * Math.sin(k * Math.PI / 12)]); p.face([[0.78, 3.15], [3.08, 3.15], ...arch], [], 0.02, C.slate); archRing(p, {t: 1.93, w: 2.3, sill: 0.1, spring: 3.15, crown: 4.3}, C.stone, {th: 0.24}); },
      g: {doors: [{t0: 0.98, t1: 1.78, leaf: C.dark}, {t0: 2.08, t1: 2.88, leaf: C.iron}]}, doorTop: 3.05},
  ]);
}
