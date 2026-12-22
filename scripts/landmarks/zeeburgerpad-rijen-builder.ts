/**
 * The other workshops, studios and homes along the Zeeburgerpad, all facing south, each one table in plain-front-kit.ts. Fronts are given
 * in RD (metres east of 124000, north of 486600), west end first, so a table can be checked against the BAG outline:
 *  - rij: panden 0363100012 170568, 180831, 180830, 180829, 180828, 246879, 102416;
 *  - studios: 066697, 098028, 140052, 125352, 094001, 240312, 131435;
 *  - hallen: 163722, 162384, 239866, 093771, 119968, 079078;
 *  - bedrijven: 093735 (one hundred metres), 139563, 106273, 122848, 062709, 145763, 156667.
 *
 * Plan and roof heights: BAG and 3DBAG. Fronts laid flat with front-photo.ts on city panoramas (CC BY 4.0) of 2016 to 2024, the newest
 * clear one of each. Heights in the tables are the photo grid's; `sunk` takes off the step to the pavement. Back walls, which no street
 * sees, are plain with a few windows. Shop names older than 2020 are left off the boards.
 */
import type {BuildingTools} from './cultural-builders';
import {wallLetters} from './houthavens-shell';
import {face, flushFaces, opening, resetFaces, slab, type Col, type P2} from './modern-front-kit';
import {each, extrude, plain, row, span, sunk, type Light, type Plain} from './plain-front-kit';

type Slab = [number, number, number, number, number, Col];
/** Front ends in RD to the model's own frame, whose origin is `base`. */
const rd = (base: P2) => (x: number, y: number): P2 => [124000 + x - base[0], base[1] - 486600 - y];
const back: Light[] = row(2, 3.2, 3, [1.7], {w: 1.7, h: 1.1, cols: 2}), DARK: Partial<Light> = {frame: 'bronze'};
const gate = (t0: number, t1: number, y: number, h: number, c: Col, frame: Col = 'bronze'): Light => span(t0, t1, y, h, {back: c, frame, edge: 0.1, bar: 0.04, bars: [0.25, 0.5, 0.75].map(k => k * h)});
const door = (t0: number, t1: number, y: number, h: number, c: Col, frame: Col = 'frame'): Light => span(t0, t1, y, h, {back: c, frame});
const open = (t0: number, t1: number, y: number, h: number, frame: Col = 'bronze'): Light => span(t0, t1, y, h, {back: 'bronze', frame, depth: 0.5});
const flat = (edge: Col, edgeH = 0.25): Plain['roof'] => ({kind: 'flat', edge, edgeH});

export function buildZeeburgerpadRij(tools: BuildingTools) {
  const P = rd([123883.583, 486659.249]), b = sunk(tools, 0.65);
  plain(b, {a: P(-158.9, 52.05), c: P(-145.95, 52.1), depth: 20.4, top: 4.1, wall: 'stone', roofing: 'slate', roof: flat('concrete', 0.3), back,
    front: [span(0.1, 0.95, 1.85, 1.8, {cols: 2, bars: [0.9]}), span(5.1, 6.0, 1.85, 1.8, {cols: 2, bars: [0.9]}), span(6.75, 7.7, 1.85, 1.8, {cols: 2, bars: [0.9]}), span(11.6, 12.5, 1.85, 1.8, {cols: 2, bars: [0.9]}), gate(1.8, 4.4, 0.68, 3.0, 'bronze'), gate(8.4, 10.8, 0.68, 3.0, 'bronze')]});
  plain(b, {a: P(-145.82, 52.1), c: P(-133.05, 52.25), depth: 20.4, top: 5.15, wall: 'greyBrick', roofing: 'slate', roof: flat('stone', 0.2), back,
    front: [span(1.45, 2.3, 2.3, 2.0, {bars: [0.65, 1.3]}), span(9.95, 10.9, 2.3, 2.0, {bars: [0.65, 1.3]}), gate(3.05, 9.35, 0.68, 3.6, 'stone')], slabs: [[6.15, 4.42, 9.5, 0.08, 0.06, 'stone'], [6.15, 4.95, 9.5, 0.08, 0.06, 'stone']]});
  // the house over its garage, with the slanted bay
  const h = plain(b, {a: P(-133.0, 52.25), c: P(-126.55, 52.3), depth: 10.6, top: 10.75, wall: 'brick', roofing: 'slate', roof: flat('sandstone', 0.3), foot: {h: 4.85, c: 'green'}, back: each([1.6, 4.6], [5.8, 8.8], {w: 1.4, h: 1.5}), left: each([3, 7], [8.7], {w: 1, h: 1.4}),
    front: [span(0.45, 1.75, 8.75, 1.55, {edge: 0.14, sill: 'bronze'}), span(2.3, 3.65, 8.75, 1.55, {edge: 0.14, sill: 'bronze'}), span(4.65, 6.0, 8.75, 1.55, {edge: 0.14, sill: 'bronze'}), span(0.45, 1.75, 5.65, 1.55, {edge: 0.14, sill: 'bronze'}), span(0.4, 1.45, 0.72, 2.9, {back: 'ochre', bars: [2.2], edge: 0.12}), span(2.3, 5.8, 0.68, 3.65, {back: 'sandstone', frame: 'bronze', at: [0.85], bars: [2.95]})]});
  extrude(b, h.G, [[-0.05, 10.75], [-0.05, 10.9], [-0.95, 11.35], [-0.95, 11.2]], 'u', -0.1, 6.55, 'sandstone');
  const bay: P2[] = [[2.2, -0.02], [2.95, -0.8], [5.45, -0.8], [6.1, -0.02]];
  resetFaces();
  for (const i of [0, 1, 2]) { const f = face(h.G.fr(bay[i], bay[i + 1]), 4.95, 8.35, 'brick'); opening(b, f, f.len / 2, 6.05, f.len - 0.1, 1.95, {depth: 0.1, frame: 'frame', edge: 0.13, bars: [1.3], bar: 0.09}); slab(b, f.f, f.len / 2, 8.02, f.len + 0.06, 0.36, 0.1, 'stone', -0.03); }
  flushFaces(b); h.G.capUp(b, bay, 8.35, 'slate'); h.G.capDown(b, bay, 4.95, 'bronze');
  h.G.prism(b, [[0, 10.65], [6.45, 10.65], [6.45, 20.4], [0, 20.4]], 0, 4.8, 'greyBrick', 'slate');
  const sash: Partial<Light> = {bars: [1.35], edge: 0.12, sill: 'stone'};
  const s = plain(b, {a: P(-126.5, 52.3), c: P(-106.05, 52.45), depth: 20.4, top: 4.7, wall: 'greyBrick', roofing: 'slate', roof: flat('stone', 0.22), back,
    front: [door(2.0, 4.65, 0.68, 2.9, 'stone', 'stone'), ...[7.95, 9.4, 10.85, 12.25, 17.55, 19.0].map(t => span(t, t + 0.95, 1.65, 1.95, sash)), span(14.35, 16.95, 0.68, 2.9, {cols: 4, bars: [2.3]})]});
  slab(b, s.F.f, 13.95, 3.95, 0.14, 0.7, 1.1, 'bronze');
  plain(b, {a: P(-106, 52.5), c: P(-93.12, 52.6), depth: 10.2, top: 8, wall: 'greyBrick', roofing: 'slate', roof: flat('concrete', 0.3), back: row(2, 3, 4, [5.05], {w: 1.5, h: 1.3, cols: 2}),
    front: [span(0.9, 1.85, 5.02, 1.4), span(2.2, 4.95, 5.02, 1.45, {cols: 5}), span(5.3, 6.3, 5.02, 1.4), span(6.75, 7.75, 5.02, 1.4), span(8.05, 10.8, 5.02, 1.45, {cols: 5}), span(11.3, 12.2, 5.02, 1.4), span(0.8, 1.7, 1.75, 1.85), span(2.4, 5.2, 0.68, 2.85, {shop: true, cols: 3, bars: [2.2]}), span(5.4, 7.6, 0.68, 2.85, {shop: true, cols: 2, bars: [2.2]}), span(8.05, 10.8, 0.68, 2.95, {shop: true, frame: 'bronze'}), span(11.35, 12.1, 1.75, 1.85)],
    slabs: [[6.45, 3.8, 12.8, 0.6, 0.14, 'blue'], [3.8, 3.58, 2.9, 0.16, 0.5, 'stone']]}).G.prism(b, [[0, 10.25], [12.88, 10.25], [12.88, 20.6], [0, 20.6]], 0, 4.7, 'greyBrick', 'slate');
  const pane: Partial<Light> = {frame: 'sandstone', bars: [0.5, 1.6], edge: 0.1};
  plain(b, {a: P(-69.1, 52.9), c: P(-59.05, 53), depth: 20.1, top: 7.85, wall: 'concrete', roofing: 'slate', roof: flat('sandstone', 0.3), back: row(2, 3, 3, [1.7, 5.1], {w: 1.7, h: 1.2, cols: 2}), left: each([4, 9, 14], [5.1], {w: 1.6, h: 1.3, cols: 2}),
    front: [span(0.3, 3.2, 4.95, 2.35, {...pane, cols: 4}), span(3.35, 6.15, 4.95, 2.35, {...pane, cols: 4}), span(6.3, 9.5, 4.95, 2.35, {...pane, cols: 4}), gate(3.15, 5.85, 0.68, 2.9, 'blue'), door(0.9, 1.75, 0.68, 2.6, 'sandstone', 'concrete'), door(1.85, 2.5, 0.68, 2.6, 'concrete', 'sandstone'), door(6.15, 7.0, 0.68, 2.5, 'ochre', 'concrete')], slabs: [[5.0, 3.85, 10, 0.95, 0.06, 'stone']]});
  // the flats of 2018: tall windows two storeys high in a dark brick frame
  const w = {frame: 'bronze', depth: 0.22, edge: 0.09} as const, L3 = [0.42, 3.12] as const, L2 = [3.36, 5.08] as const, R2 = [8.1, 9.82] as const, R3 = [10.06, 12.65] as const, c = sunk(tools, 0.8);
  plain(c, {a: P(55.3, 55.4), c: P(68.8, 55.55), depth: 20.8, top: 16.4, wall: 'red', roofing: 'slate', roof: flat('concrete', 0.12), back: row(2, 3.2, 4, [1.7, 6.4, 11.4, 13.6], {w: 2, h: 1.7, cols: 2, ...w}),
    front: [[L3, 3], [L2, 2], [R2, 2], [R3, 3]].flatMap(([s2, n], i) => { const [p, q] = s2 as readonly [number, number], cols = n as number; return [i < 2 ? span(p, q, 0.83, 4.1, {...w, cols, bars: [2.0]}) : span(p, q, 2.75, 2.2, {...w, cols}), span(p, q, 6.25, 3.6, {...w, cols, bars: [1.5]}), span(p, q, 11.25, 1.7, {...w, cols}), span(p, q, 13.35, 2.5, {...w, cols})]; })
      .concat([span(8.1, 9.8, 0.83, 1.6, {...w, back: 'concrete'}), span(10.06, 12.65, 0.83, 1.6, {...w, cols: 2}), span(5.6, 7.45, 0.83, 2.4, {...w, back: 'blue', cols: 2}), span(5.6, 7.45, 3.6, 1.35, w)]),
    slabs: [...[3.24, 9.94].flatMap(t => [[t, 0.8, 0.14, 4.15, 0.06, 'sandstone'], [t, 6.25, 0.14, 3.6, 0.06, 'sandstone'], [t, 11.25, 0.14, 4.6, 0.06, 'sandstone']] as Slab[]), [2.75, 13.02, 4.7, 0.26, 0.1, 'sandstone'], [10.38, 13.02, 4.6, 0.26, 0.1, 'sandstone'], [10.38, 2.46, 4.6, 0.26, 0.1, 'sandstone'], [6.52, 3.28, 1.9, 0.28, 0.12, 'sandstone']], pipes: [[0.12, 'concrete']]});
  const v = plain(b, {a: P(205, 55.8), c: P(212.98, 55.9), depth: 21.6, top: 7.9, wall: 'greyBrick', roofing: 'slate', roof: flat('bronze', 0.16), back: each([2, 5.5], [1.7, 5], {w: 1.6, h: 1.2}),
    front: [span(1.3, 5.2, 0.68, 2.75, {shop: true, cols: 4, bars: [2.1], frame: 'sandstone'}), door(5.6, 6.8, 0.68, 2.0, 'blue', 'bronze')], slabs: [[3.95, 3.5, 6.9, 1.2, 0.05, 'bronze'], [3.95, 4.8, 7.9, 0.1, 0.12, 'bronze']]});
  for (let t = 0.3; t < 7.9; t += 0.45) slab(b, v.F.f, t, 4.92, 0.07, 2.75, 0.045, 'greyBrick');
}

export function buildZeeburgerpadStudios(tools: BuildingTools) {
  const P = rd([124482.398, 486672.108]), b = sunk(tools, 0.65);
  plain(b, {a: P(340.45, 57.25), c: P(353.75, 57.3), depth: 22, top: 4.15, wall: 'ochre', roofing: 'slate', roof: flat('stone', 0.35), back,
    front: [span(0.4, 2.2, 1.85, 1.7, {edge: 0.12}), span(3.8, 5.6, 1.85, 1.7, {edge: 0.12}), door(6.2, 7.05, 0.68, 2.35, 'blue'), door(7.3, 10.0, 0.68, 2.85, 'blue')], slabs: [[11.4, 2.7, 0.3, 0.9, 0.05, 'stone'], [12.5, 2.7, 0.3, 0.9, 0.05, 'stone']]});
  plain(b, {a: P(353.8, 57.3), c: P(368.85, 57.5), depth: 22, top: 4.25, wall: 'brick', roofing: 'slate', roof: flat('bronze', 0.2), back,
    front: [...[5.85, 6.85, 7.75, 8.65].map(t => span(t, t + 0.55, 2.75, 0.95, {frame: 'blue'})), door(7.0, 8.1, 0.68, 1.95, 'blue', 'blue')], slabs: [[2.6, 1.4, 2.2, 2.1, 0.06, 'stone'], [12.1, 1.4, 2.2, 2.0, 0.06, 'green'], [5.6, 0.68, 0.4, 3.0, 0.05, 'blue'], [9.35, 0.68, 0.2, 3.0, 0.05, 'blue'], [7.45, 3.76, 4.1, 0.2, 0.08, 'blue']]});
  // the house of 2022: brick below, a white box leaning open above
  const w = {frame: 'bronze', edge: 0.12, depth: 0.2} as const, t2 = sunk(tools, 0.7), n = plain(t2, {a: P(422.95, 58.15), c: P(432.85, 58.4), depth: 20.3, top: 8.05, wall: 'red', roofing: 'slate', back: row(2, 3, 3, [1.7, 5], {w: 2, h: 1.7, cols: 2}),
    front: [span(1.9, 4.55, 4.3, 2.3, {...w, at: [1.25]}), span(5.2, 7.65, 4.3, 2.3, {...w, at: [1.25]}), span(1.9, 4.55, 0.73, 2.75, {...w, shop: true, cols: 4}), span(5.2, 7.65, 0.73, 2.75, {...w, shop: true, cols: 4}), open(0.2, 1.15, 0.73, 2.75), open(8.45, 9.4, 0.73, 2.75)],
    slabs: [[1.77, 0.72, 0.2, 6.2, 0.06, 'stone'], [7.79, 0.72, 0.2, 6.2, 0.06, 'stone'], [4.78, 6.68, 5.8, 0.24, 0.06, 'stone'], [4.78, 3.62, 5.8, 0.55, 0.06, 'stone']]});
  const [q0, q1] = [n.G.A(0.05, 1.3), n.G.A(9.85, 1.3)];
  plain(t2, {a: q0, c: q1, depth: 9.4, top: 11.0, wall: 'stone', roofing: 'slate', front: [span(1.05, 4.75, 8.35, 2.35, {...w, cols: 4}), span(4.95, 8.7, 8.35, 2.35, {...w, cols: 4})], back: row(2, 3, 3, [8.4], {w: 2, h: 1.7, cols: 2})});
  extrude(t2, n.G, [[0, 12.85], [0, 13.05], [10.8, 13.05], [10.8, 11.03], [1.35, 11.03]], 'u', 0, 9.9, 'stone');
  for (const [u0, u1] of [[0, 0.18], [9.72, 9.9]]) extrude(t2, n.G, [[0, 8.1], [0, 12.83], [1.25, 11.0], [1.25, 8.1]], 'u', u0, u1, 'stone');
  slab(t2, n.F.f, 4.95, 8.42, 9.4, 0.05, 0.05, 'bronze', -0.1);
  const g = sunk(tools, 0.8), pan: Partial<Light> = {bars: [1.38], edge: 0.1};
  const o = plain(g, {a: P(432.9, 58.45), c: P(448.85, 59), depth: 13.4, top: 7.85, wall: 'stone', roofing: 'slate', roof: flat('concrete', 0.12), back: row(2.4, 3.6, 4, [5], {w: 2, h: 1.4, cols: 2}),
    front: [span(0.15, 3.6, 4.85, 1.85, {...pan, cols: 3}), span(4.05, 7.55, 4.85, 1.85, {...pan, cols: 4}), span(7.98, 11.5, 4.85, 1.85, {...pan, cols: 4}), span(12.0, 15.5, 4.85, 1.85, {...pan, cols: 4}), span(0.6, 3.65, 1.8, 1.7, {at: [0.55, 2.5]}), span(4.1, 6.5, 1.8, 1.7, {at: [1.75]}), door(7.0, 9.0, 0.83, 1.95, 'bronze', 'concrete'), span(9.15, 11.2, 0.83, 1.95, {cols: 2, frame: 'concrete'}), gate(12.2, 15.4, 0.83, 2.5, 'concrete')],
    slabs: [...[3.83, 7.77, 11.73, 15.8].map(t => [t, 3.85, 0.24, 3.85, 0.06, 'bronze'] as Slab), [9.3, 2.85, 5.5, 0.85, 0.7, 'concrete'], [7.95, 6.85, 15.9, 0.08, 0.14, 'stone']]});
  o.G.prism(g, [[0, 13.45], [15.95, 13.45], [15.95, 21.6], [0, 21.6]], 0, 4.4, 'brick', 'slate');
  const a = plain(b, {a: P(448.9, 59.05), c: P(456.35, 59.3), depth: 21, top: 7.75, wall: 'stone', roofing: 'slate', roof: flat('concrete', 0.12), back: each([2, 5], [1.7, 5], {w: 1.6, h: 1.3}),
    front: [span(0.7, 3.0, 5.55, 1.05, {cols: 2, frame: 'bronze'}), span(4.2, 6.6, 5.55, 1.05, {cols: 2, frame: 'bronze'}), span(0.75, 2.15, 0.68, 2.3, {...DARK, back: 'bronze'}), span(2.25, 3.2, 0.68, 2.3, DARK), door(3.3, 4.4, 0.68, 2.3, 'concrete', 'bronze'), span(4.5, 6.35, 0.68, 2.3, {...DARK, shop: true, cols: 2})],
    slabs: [[0.12, 4.0, 0.2, 3.7, 0.06, 'bronze'], [3.6, 4.0, 0.2, 3.7, 0.06, 'bronze'], [7.3, 4.0, 0.2, 3.7, 0.06, 'bronze'], [3.7, 3.05, 7.3, 0.92, 0.12, 'concrete']]});
  a.G.prism(b, [[7.5, 15.1], [22.5, 14.8], [22.5, 21.1], [7.5, 21.1]], 0, 7.9, 'brick', 'slate');
  // number 54, six storeys of dark red brick
  const two = {w: 1.45, h: 1.55, cols: 2, edge: 0.12, sill: 'bronze'} as const, three = {...two, w: 2.4, cols: 3}, hi = sunk(tools, 0.95), Y = [5.15, 8.35, 11.5, 14.7, 17.9];
  const m = plain(hi, {a: P(471.75, 60), c: P(491.7, 60.4), depth: 20.4, top: 21.6, wall: 'pink', roofing: 'slate', roof: flat('bronze', 0.12), back: [...each([3, 8, 13, 17.5], Y, three)], left: each([4, 9, 14], Y.slice(1), two), right: each([4, 9, 14], Y.slice(1), two),
    front: [...each([1.0, 6.85], Y, two), ...each([4.05, 11.15, 14.6, 17.8], Y, three), gate(1.9, 5.15, 0.98, 2.5, 'bronze'), door(6.2, 7.55, 0.98, 2.5, 'bronze', 'bronze'), span(9.9, 12.4, 0.98, 2.6, {...DARK, shop: true, at: [1.1], bars: [2.0]}), span(13.4, 15.8, 1.0, 2.5, {...DARK, shop: true, cols: 2}), span(16.6, 18.7, 1.0, 2.5, {...DARK, shop: true})], slabs: [[11.15, 3.72, 2.6, 1.2, 0.06, 'bronze']]});
  wallLetters(hi, m.F.f, '54', 11.1, 3.9, 0.85, 1.7, 'concrete', 0.07, 0.05);
  const mint = {wall: 'concrete', roofing: 'slate'} as const;
  const l = plain(b, {...mint, a: P(566.25, 59.65), c: P(572.85, 59.6), depth: 20.4, top: 5.2, roof: flat('bronze', 0.1), back: each([2, 4.8], [1.7], {w: 1.7, h: 1.1, cols: 2}), front: [span(1.6, 3.75, 0.68, 2.95, {...DARK, shop: true, cols: 2}), span(5.35, 6.5, 0.68, 3.0, DARK)]});
  l.G.prism(b, [[0, 2.6], [6.6, 2.6], [6.6, 20.4], [0, 20.4]], 5.15, 7.9, 'concrete', 'slate');
  const r = plain(b, {...mint, a: P(572.9, 59.6), c: P(580.35, 59.45), depth: 20.4, top: 7.85, roof: flat('bronze', 0.25), back: each([2, 5.2], [1.7, 5], {w: 1.7, h: 1.1, cols: 2}), front: [span(1.55, 3.8, 5.12, 1.85, {...DARK, cols: 2}), span(4.8, 7.05, 5.12, 1.85, {...DARK, cols: 2}), span(0.1, 3.75, 0.68, 3.0, {...DARK, shop: true, cols: 3, bars: [2.3]}), span(4.85, 6.95, 0.9, 2.75, {...DARK, shop: true})]});
  slab(b, r.F.f, 1.2, 3.72, 6.6, 0.1, 0.55, 'bronze'); wallLetters(b, r.F.f, 'STUDIO ZEEBURG', 1.6, 4.2, 0.34, 3.3, 'bronze', 0.02, 0.05);
}

export function buildZeeburgerpadHallen(tools: BuildingTools) {
  const P = rd([124600.262, 486665.39]), b = sunk(tools, 0.7), small: Partial<Light> = {bars: [0.65, 1.3], frame: 'sandstone', edge: 0.08, bar: 0.05};
  const A = plain(b, {a: P(580.45, 59.4), c: P(595.4, 59.4), depth: 22.6, top: 8.2, wall: 'blue', roofing: 'slate', roof: flat('blue', 0.12), foot: {h: 5.2, c: 'greyBrick'}, back: row(2.5, 4.5, 3, [2], {w: 2.4, h: 1.2, cols: 2}), left: each([5, 11, 17], [5.8], {w: 2, h: 1}), front: [gate(4.6, 10.1, 0.73, 4.2, 'sandstone')]});
  for (let t = 0.3; t < 14.9; t += 0.6) slab(b, A.F.f, t, 5.25, 0.08, 2.75, 0.045, 'blue');
  plain(b, {a: P(595.45, 59.4), c: P(631.45, 59.4), depth: 22.7, top: 7.1, wall: 'greyBrick', roofing: 'slate', roof: {kind: 'pitched', ridge: 10.4, c: 'slate', over: 0.2, gutter: 'sandstone'}, back: row(3, 5, 7, [2, 5], {w: 2.4, h: 1.2, cols: 3}),
    front: [span(1.6, 4.2, 4.8, 1.55, {cols: 3}), span(5.7, 7.75, 4.9, 1.9, {cols: 2}), span(1.05, 2.85, 0.73, 2.85, {cols: 2}), span(3.0, 4.9, 0.73, 2.85, {cols: 2}), span(6.4, 7.5, 1.65, 1.2), span(8.0, 12.65, 4.95, 1.95, {...small, cols: 7}), span(12.8, 17.45, 4.95, 1.95, {...small, cols: 7}), door(9.85, 11.75, 0.73, 2.65, 'stone', 'concrete'), gate(17.95, 24.3, 0.73, 4.3, 'sandstone'), span(26.8, 31.3, 5.1, 1.7, {...small, cols: 6}), span(31.45, 35.8, 5.1, 1.7, {...small, cols: 6})],
    slabs: [[22, 5.55, 8.7, 0.45, 1.0, 'concrete'], [30.4, 0.7, 0.18, 4.3, 0.1, 'concrete']]});
  plain(b, {a: P(631.5, 59.4), c: P(650.25, 59.5), depth: 22.9, top: 4.95, wall: 'bronze', roofing: 'slate', roof: {kind: 'pitched', ridge: 8.3, c: 'slate', over: 0.2}, back: row(3, 4.2, 4, [2], {w: 2.4, h: 1.2, cols: 3}),
    front: [span(0.1, 5.5, 3.3, 1.2, {cols: 7, bars: [0.6], frame: 'sandstone'}), span(5.82, 11.2, 3.3, 1.2, {cols: 7, bars: [0.6], frame: 'sandstone'}), span(11.55, 17.3, 3.3, 1.2, {cols: 8, bars: [0.6], frame: 'sandstone'}), door(17.75, 18.6, 0.73, 1.95, 'concrete', 'greyBrick')], slabs: [5.66, 11.38, 17.5].map(t => [t, 0.7, 0.2, 4.1, 0.05, 'greyBrick'] as Slab)});
  const d = plain(b, {a: P(650.3, 59.7), c: P(653.9, 59.7), depth: 17.2, top: 4.3, wall: 'blue', roofing: 'slate', back: [], front: [door(0.15, 1.6, 0.73, 1.95, 'blue', 'bronze'), door(1.75, 3.4, 0.73, 1.95, 'blue', 'bronze')]});
  for (let t = 0.25; t < 3.6; t += 0.4) slab(b, d.F.f, t, 2.75, 0.07, 1.5, 0.045, 'blue');
  // the narrow house with its deep balcony
  plain(b, {a: P(695.9, 60.45), c: P(700.45, 60.55), depth: 19, top: 9.4, wall: 'bronze', roofing: 'slate', back: [{t: 2.2, y: 5, w: 2, h: 1.6, cols: 2}, {t: 2.2, y: 1.6, w: 2, h: 1.6, cols: 2}], left: each([5, 12], [5.2], {w: 1.2, h: 1.4}), right: each([5, 12], [5.6], {w: 1.2, h: 1.4}),
    front: [gate(0.65, 3.75, 0.73, 3.0, 'stone', 'stone'), span(0.9, 3.75, 5.3, 1.9, {cols: 3})], slabs: [[2.25, 3.8, 4.5, 0.5, 0.06, 'stone'], [0.28, 0.7, 0.5, 3.1, 0.06, 'stone'], [4.2, 0.7, 0.6, 3.1, 0.06, 'stone'], [2.27, 7.35, 4.5, 1.85, 0.5, 'greyBrick']], balconies: [{t0: 0.05, w: 4.45, d: 1.1, y: 5.15, slab: 'concrete', rail: 'concrete'}]});
  const c = plain(b, {a: P(704.45, 59.5), c: P(720.35, 59.6), depth: 20, top: 3.75, wall: 'stone', roofing: 'slate', roof: flat('stone', 0.3), foot: {h: 0.98, c: 'bronze'}, back, left: each([2.5], [1.4], {w: 1.4, h: 1.3}),
    front: [span(0.45, 2.2, 1.3, 1.55), span(2.95, 4.75, 1.3, 1.55, {at: [1.1]}), span(5.45, 6.55, 1.3, 1.55), door(7.1, 8.45, 0.73, 2.1, 'sandstone', 'sandstone'), span(9.3, 10.4, 1.3, 1.55), span(11.4, 12.6, 1.3, 1.55), span(13.55, 15.3, 1.3, 1.55)], slabs: [[7.77, 2.88, 1.7, 0.16, 0.12, 'bronze']]});
  c.G.prism(b, [[-3.9, 5], [-0.05, 5], [-0.05, 20], [-3.9, 20]], 0, 3.7, 'stone', 'slate');
  plain(b, {a: P(720.4, 59.6), c: P(737.25, 59.65), depth: 20, top: 4.85, wall: 'greyBrick', roofing: 'slate', back,
    front: [span(0.75, 3.95, 0.73, 2.85, {cols: 3, frame: 'greyBrick'}), span(4.85, 7.0, 1.6, 1.75, {frame: 'greyBrick'}), door(7.9, 8.7, 0.73, 2.55, 'greyBrick', 'bronze'), span(9.6, 11.75, 1.6, 1.75, {frame: 'greyBrick', bars: [0.35, 0.7, 1.05, 1.4], bar: 0.03}), span(12.7, 15.9, 1.1, 2.4, {cols: 4, frame: 'greyBrick', edge: 0.14})], slabs: [[8.45, 4.72, 16.8, 0.25, 0.55, 'bronze'], [6.5, 3.75, 6.0, 0.1, 0.5, 'concrete'], [2.1, 3.7, 2.2, 0.6, 0.08, 'concrete']]});
  plain(b, {a: P(737.3, 59.7), c: P(755.65, 59.85), depth: 20, top: 5.0, wall: 'sandstone', roofing: 'slate', back,
    front: [span(2.4, 5.4, 0.73, 3.2, {cols: 3, bars: [2.1], frame: 'red', edge: 0.12}), gate(5.75, 9.0, 0.73, 3.25, 'concrete'), gate(9.4, 12.4, 0.73, 3.25, 'concrete'), span(12.75, 13.8, 0.73, 2.0, {frame: 'stone', cols: 2, bars: [0.5, 1, 1.5]}), door(14.0, 16.0, 0.73, 2.0, 'sandstone', 'stone'), gate(16.4, 18.1, 0.73, 3.25, 'concrete'), gate(0.2, 2.1, 0.73, 3.25, 'concrete')], slabs: [[9.17, 4.78, 18.3, 0.3, 0.6, 'concrete'], [14.9, 2.85, 2.2, 1.1, 0.06, 'stone']]});
}

export function buildZeeburgerpadBedrijven(tools: BuildingTools) {
  const P = rd([124795.088, 486664.269]), b = sunk(tools, 0.8);
  // a hundred metres under one wall: the store in the west, the long two-storey front in the east
  plain(b, {a: P(755.75, 59.85), c: P(759.15, 59.75), depth: 24, top: 5.05, wall: 'bronze', roofing: 'slate', back: [], front: [gate(0.15, 3.2, 0.83, 3.05, 'concrete')]});
  const W = plain(b, {a: P(759.2, 59.75), c: P(793.3, 59.8), depth: 21, top: 6.0, wall: 'bronze', roofing: 'slate', back: row(4, 6.5, 5, [2], {w: 3, h: 1.4, cols: 3}),
    front: [door(2.05, 3.0, 0.95, 2.1, 'concrete', 'bronze'), gate(9.05, 12.55, 0.83, 2.85, 'concrete'), gate(22.35, 25.75, 0.83, 2.85, 'concrete')], slabs: [[17.05, 5.5, 34.1, 0.52, 0.18, 'greyBrick'], ...[4.55, 13.2, 21.8, 30.4].map(t => [t, 4.2, 0.18, 2.5, 0.22, 'stone'] as Slab), ...[2.2, 15.4, 19.4, 28.3, 33].map(t => [t, 4.3, 0.2, 0.6, 0.14, 'concrete'] as Slab)]});
  W.G.prism(b, [[0, 21.05], [96.9, 21.05], [96.9, 24.9], [0, 23.9]], 0, 4.8, 'greyBrick', 'slate');
  const x0 = 37.6, up = [39.45, 41.7, 44.05, 46.25, 48.5, 50.75, 57.3, 59.6, 61.7, 63.8, 66.05, 68.35, 70.4, 72.6, 74.8, 77.1, 79.3, 81.5, 83.65, 85.85, 88.15, 90.3, 92.4, 94.6, 96.85, 99.1], s = (p: number, q: number) => [p - x0, q - x0] as const;
  const E = plain(b, {a: P(793.35, 59.8), c: P(856.05, 60), depth: 12.4, top: 9.05, wall: 'bronze', roofing: 'slate', back: row(3, 5, 12, [6.3], {w: 1.8, h: 1.5, cols: 2}), left: each([4, 8], [6.4], {w: 1.7, h: 1.6, cols: 2}), right: each([4, 8], [6.4], {w: 1.7, h: 1.6, cols: 2}),
    front: [...each(up.map(t => t - x0), [6.15], {w: 1.78, h: 1.95, cols: 2, edge: 0.12}), ...each([52.3, 53.4, 54.5, 55.6].map(t => t - x0), [7.4], {w: 0.7, h: 0.8, frame: 'bronze'}), ...each([42.25, 43.3, 44.45, 45.6, 46.7].map(t => t - x0), [2.7], {w: 0.68, h: 0.75, frame: 'bronze'}),
      span(...s(47.65, 50.95), 0.83, 2.75, {cols: 3, frame: 'concrete'}), gate(...s(56.8, 60.3), 0.83, 2.85, 'concrete'), span(...s(61.0, 64.2), 1.3, 1.95, {cols: 4, frame: 'concrete'}), door(...s(68.0, 69.0), 0.95, 2.2, 'stone'), gate(...s(74.15, 77.7), 0.83, 2.85, 'concrete'), door(...s(85.5, 86.5), 0.95, 2.2, 'stone'), gate(...s(87.4, 91.0), 0.83, 2.85, 'concrete')],
    slabs: [[31.35, 8.68, 62.8, 0.45, 0.2, 'concrete'], [48.7 - x0, 3.72, 14.6, 1.3, 0.04, 'greyBrick'], [44.4 - x0, 0.8, 6.0, 1.85, 0.04, 'greyBrick'], [53.6 - x0, 0.8, 4.9, 2.92, 0.04, 'greyBrick'], [49.4 - x0, 3.95, 8.8, 0.5, 0.95, 'concrete'], ...[42.9, 47.5, 56.1, 60.8, 65, 69.6, 73.9, 78.4, 82.8, 87, 91.3, 95.8].map(t => [t - x0, 6.9, 0.12, 1.5, 0.14, 'stone'] as Slab)]});
  slab(b, E.F.f, 73.1 - x0, 5.1, 0.14, 1.4, 0.7, 'greyBrick');
  E.G.prism(b, [[0, 12.45], [62.7, 12.45], [62.7, 21.2], [0, 21.2]], 0, 6, 'greyBrick', 'slate');
  const dark = {depth: 24.7, wall: 'bronze', roofing: 'slate'} as const;
  plain(b, {...dark, a: P(856.15, 60), c: P(869.75, 60), top: 5.95, back, front: [gate(0.45, 3.35, 0.83, 4.0, 'concrete'), door(4.3, 5.1, 0.83, 1.95, 'concrete', 'bronze')], slabs: [[6.8, 5.3, 13.6, 0.6, 0.2, 'greyBrick'], ...[3.6, 12.95].map(t => [t, 4.3, 0.18, 2.6, 0.22, 'stone'] as Slab)]});
  plain(b, {...dark, a: P(869.8, 60), c: P(882.35, 60.1), top: 5.6, back, front: [gate(0.15, 3.2, 0.83, 3.8, 'concrete'), door(10.25, 11.2, 0.83, 2.2, 'concrete', 'bronze')], slabs: [[6.3, 5.0, 12.5, 0.6, 0.2, 'greyBrick'], [8.2, 4.1, 0.18, 2.4, 0.22, 'stone']]});
  plain(b, {...dark, a: P(882.4, 60.1), c: P(889.35, 60.1), depth: 21, top: 5.35, back: each([2, 5], [1.7], {w: 1.6, h: 1.1}), front: [span(0.35, 1.4, 0.83, 3.5, {back: 'sandstone', bars: [0.6, 1.2, 1.8, 2.4, 2.95]}), gate(1.65, 6.6, 0.83, 3.55, 'concrete')], slabs: [[3.47, 4.85, 6.9, 0.5, 0.2, 'greyBrick'], [6.78, 0.8, 0.2, 5.6, 0.3, 'bronze']]});
  const p = {frame: 'sandstone', bars: [1.2], edge: 0.1} as const;
  plain(b, {a: P(889.45, 60.1), c: P(921.2, 60.1), depth: 24.9, top: 5.7, wall: 'concrete', roofing: 'slate', back: row(3, 5, 6, [1.8], {w: 2.4, h: 1.2, cols: 3}),
    front: [gate(0.15, 2.5, 0.83, 3.1, 'sandstone', 'sandstone'), span(2.7, 3.8, 0.83, 3.3, {frame: 'sandstone', bars: [2.2]}), span(4.0, 6.95, 1.75, 2.35, {...p, at: [1.7]}), open(7.95, 10.75, 0.83, 3.05, 'sandstone'), door(10.95, 11.85, 0.83, 2.3, 'blue', 'sandstone'), span(12.0, 15.3, 1.6, 2.55, {...p, at: [2.2]}), span(15.95, 19.25, 1.6, 2.55, {...p, at: [1.1]}), door(19.45, 20.4, 0.83, 2.3, 'blue', 'sandstone'), gate(20.95, 23.55, 0.83, 3.05, 'sandstone', 'sandstone'), door(23.85, 24.85, 0.83, 2.1, 'blue', 'sandstone'), span(25.0, 27.6, 1.75, 2.35, {...p, cols: 2}), door(27.8, 28.7, 0.83, 2.3, 'blue', 'sandstone'), gate(29.05, 31.35, 0.83, 3.1, 'sandstone', 'sandstone')],
    slabs: [[15.87, 4.25, 31.7, 1.42, 0.35, 'blue'], ...[7.45, 15.62, 20.68, 28.88].map(t => [t, 0.8, 0.3, 3.42, 0.1, 'greyBrick'] as Slab), [26.5, 1.85, 2.0, 0.4, 0.08, 'stone']]});
  // the steel-slatted building of 1998
  const z = {cols: 3, frame: 'bronze'} as const, S = plain(b, {a: P(921.3, 60.15), c: P(941.55, 60.2), depth: 24.6, top: 9.3, wall: 'pink', roofing: 'slate', roof: flat('bronze', 0.1), back: row(2.5, 4, 5, [2, 6], {w: 2.4, h: 1.2, cols: 2}), left: each([4, 9, 14, 19], [6.1], {w: 3.4, h: 0.9, ...z}), right: each([4, 9, 14, 19], [6.1], {w: 3.4, h: 0.9, ...z}),
    front: [span(0.25, 4.85, 6.08, 0.9, z), span(5.1, 9.75, 6.08, 0.9, z), span(9.95, 14.6, 6.08, 0.9, z), span(14.8, 19.9, 6.08, 0.9, z), span(5.1, 9.75, 7.62, 0.4, z), span(9.95, 14.6, 7.62, 0.4, z), span(14.8, 19.0, 7.62, 0.4, z), door(1.2, 4.3, 0.83, 3.3, 'bronze', 'bronze'), door(4.4, 7.6, 0.83, 3.3, 'bronze', 'bronze'), span(7.85, 9.85, 0.83, 2.1, {...DARK, cols: 2}), span(12.05, 14.95, 0.95, 2.45, {...DARK, cols: 2}), span(15.15, 19.0, 0.95, 2.45, {...DARK, cols: 2})], slabs: [[10.12, 7.08, 20.2, 0.42, 0.3, 'concrete']]});
  for (let y = 4.45; y < 6; y += 0.3) slab(b, S.F.f, 10.12, y, 20.1, 0.1, 0.05, 'bronze');
  for (let y = 8.25; y < 9.1; y += 0.3) slab(b, S.F.f, 10.12, y, 20.1, 0.1, 0.05, 'bronze');
  const G = plain(b, {a: P(992, 60.35), c: P(1000.05, 60.35), depth: 13.9, top: 4.4, wall: 'stone', roofing: 'slate', roof: {kind: 'pitched', ridge: 6.2, c: 'green', over: 0.2, across: true}, back: each([4], [2], {w: 2, h: 1.2}), left: each([4, 9], [2], {w: 1.6, h: 1}), right: each([4, 9], [2], {w: 1.6, h: 1}),
    front: [door(3.0, 3.85, 0.83, 2.1, 'concrete', 'concrete')], slabs: [[4.05, 3.4, 4.3, 0.1, 0.08, 'concrete'], [2.0, 0.8, 0.07, 2.6, 0.05, 'concrete'], [6.05, 0.8, 0.07, 2.6, 0.05, 'concrete'], [0.95, 2.2, 1.5, 0.72, 0.06, 'green']]});
  for (let t = 0.3; t < 8; t += 0.45) if (t < 1.9 || t > 6.2) slab(b, G.F.f, t, t < 1.9 ? 3.0 : 0.82, 0.07, t < 1.9 ? 1.35 : 3.5, 0.045, 'stone');
}
