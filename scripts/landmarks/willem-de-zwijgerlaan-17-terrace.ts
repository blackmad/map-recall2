import type {BuildingTools} from './cultural-builders';
import {band, face, geom, opening, planFrame, strut, sub, wall, type Col, type FR, type P2} from './modern-front-kit';
import {ledgeStrip, poly, slab} from './nearbar-kit';
import {faceRetailBay} from './hand-block-kit';
import {at, box} from './old-row-kit';

/**
 * The rest of the purple terrace of willem-de-zwijgerlaan-17: BAG panden 0363100012103717 and 0363100012081728, 23.5 m to the left of the
 * supermarket, one design with it. Every house is the next one's mirror image: pairs of sash windows behind a terrace over the shops, a round
 * oriel where two houses meet, and at the far end a flat front beside a round tower.
 *
 * Measured on Gemeente Amsterdam panoramas (CC BY 4.0) laid flat on the BAG outline: TMX7316010203-002024_pano_0000_002167, 002169 and 002171
 * (22 February 2021, no leaves) and recording_2025-07-31_11-43-48_00240. `u` runs along the front from the far left end. INFERRED: the yard side.
 */
const {fr, capUp, capDown} = planFrame([0, 0], [1, 0], [0, -1]);
const PURPLE: Col = 'red', WHITE: Col = 'stone', CONCRETE: Col = 'concrete', BLACK: Col = 'slate', GREEN: Col = 'copper', ROOF: Col = 'pink';
const LEN = 23.54, BACK = -1.1, DEEP = -13.45, BASE = 3.5, TOP = 15.9, ORIEL = 17.88, TOWER = 6.27, FLAT = 4.12;
const STOREYS: [number, number][] = [[4.18, 6.02], [7.2, 9.1], [10.3, 12.2]], pane = {depth: 0.17, edge: 0.08, frame: WHITE};
/** One half of a round oriel, from its middle outward: [along, off the plane]. */
const HALF: [number, number][] = [[0.32, 0.02], [1.13, -0.12], [2.2, -0.72], [2.53, BACK]];

export function buildTerrace(b: BuildingTools, front: FR) {
  const W = sub(front, -LEN, LEN), p = (u: number, o: number) => at(W, u, o);
  const P = face(sub(W, 7.2, LEN - 7.2, BACK), BASE, TOP, PURPLE), u = (v: number) => v - 7.2;
  for (const v of [9.6, 11.25, 12.9, 14.55, 21.21, 22.86]) {
    for (const [y0, y1] of STOREYS.slice(1)) { opening(b, P, u(v), y0 + 0.08, 1.2, y1 - y0 + 0.12, {...pane, bars: [1.02], bar: 0.08}); slab(b, P.f, u(v), y0, 1.3, 0.08, 0.07, WHITE); }
    opening(b, P, u(v), 3.62, 1.2, 2.58, {...pane, bars: [1.55], bar: 0.09});
  }
  // the attic windows, each a wide one with a low one at its side, and a hoisting beam over it
  for (const [v, s] of [[10.6, -1], [12.75, 1], [22.2, -1]]) {
    opening(b, P, u(v), 14.22, 1.3, 0.72, {...pane, cols: 2}); opening(b, P, u(v + s * 0.93), 14.42, 0.5, 0.5, pane); slab(b, P.f, u(v + s * 0.1), 15.15, 0.1, 0.14, 0.75, BLACK);
  }
  band(b, sub(W, 7.2, LEN - 7.2, BACK), 0, LEN - 7.2, 15.85, 16, 0.08, CONCRETE);

  terraces(b, W); oriel(b, W); tower(b, W); shops(b, W);

  // roofs, the end wall and the yard side
  capUp(b, [p(7.2, BACK), p(LEN, BACK), p(LEN, DEEP), p(0.05, DEEP), p(0.05, -4), p(7.2, -4)], TOP, ROOF);
  wall(b, fr(p(0.05, DEEP), p(0.05, 0)), -0.3, TOP, PURPLE); wall(b, fr(p(LEN, BACK), p(LEN, DEEP)), -0.3, TOP, PURPLE);
  const Y = face(fr(p(LEN, DEEP), p(0.05, DEEP)), -0.3, TOP, PURPLE);
  for (let k = 0; k < 8; k++) for (const y of [1, 4.2, 7.3, 10.4, 13.3]) opening(b, Y, 1.6 + k * 2.9, y, 1.3, 1.7, {depth: 0.12, cols: 2, frame: WHITE});
}

/** The terraces over the shops: a floor on the shops' heads and an iron rail between the orielled corners. */
function terraces(b: BuildingTools, W: FR) {
  const e = [at(W, FLAT, 0), at(W, LEN, 0), at(W, LEN, BACK), at(W, FLAT, BACK)];
  capUp(b, e, BASE, CONCRETE); wall(b, sub(W, 0.05, LEN - 0.05), 2.9, BASE, PURPLE); band(b, sub(W, FLAT, LEN - FLAT), 0, LEN - FLAT, 3.44, 3.56, 0.05, CONCRETE);
  for (const [a, z] of [[8.7, 15.5], [20.3, LEN]]) {
    for (const y of [3.66, 4.42]) ledgeStrip(b, W.f, (a + z) / 2, y, z - a, 0.05, 0.05, BLACK, -0.12);
    const n = Math.round((z - a) / 0.142); for (let k = 0; k <= n; k++) ledgeStrip(b, W.f, a + (z - a) * k / n, 3.56, 0.03, 0.88, 0.03, BLACK, -0.11);
  }
}

/** Windows round one strip of an oriel's plan. */
function glazed(b: BuildingTools, q: P2, r: P2, skip: number[] = [], blank = false) {
  const X = face(fr(q, r), 3.95, 13.05, PURPLE), wide = X.len > 0.95;
  for (const [i, [y0, y1]] of STOREYS.entries()) {
    if (skip.includes(i)) continue;
    if (blank) slab(b, X.f, X.len / 2, y0, X.len - 0.06, y1 - y0, 0.04, WHITE);
    else opening(b, X, X.len / 2, y0, X.len - 0.1, y1 - y0, {depth: 0.13, edge: 0.09, frame: WHITE, cols: wide ? 2 : 1, bar: 0.09});
  }
}

/** The round oriel in the middle, its two halves either side of a concrete post, with a stone arch and two posts on top. */
function oriel(b: BuildingTools, W: FR) {
  const left = HALF.map(([a, o]): P2 => at(W, ORIEL - a, o)).reverse(), right = HALF.map(([a, o]): P2 => at(W, ORIEL + a, o)), ring = [...left, ...right];
  left.slice(1).forEach((q, i) => i ? glazed(b, left[i], q) : wall(b, fr(left[i], q), 3.95, 13.05, PURPLE));
  right.slice(1).forEach((q, i) => i < 2 ? glazed(b, right[i], q) : wall(b, fr(right[i], q), 3.95, 13.05, PURPLE));
  box(b, W, ORIEL - 0.32, ORIEL + 0.32, BACK, -0.28, 3.95, 12.4, CONCRETE); wall(b, fr(left[3], right[0]), 12.4, 13.05, PURPLE);
  for (const y of [6.02, 9.1]) box(b, W, ORIEL - 0.32, ORIEL + 0.32, BACK, 0.02, y + 0.02, y + 1.16, PURPLE);
  capUp(b, ring, 13.05, CONCRETE); capDown(b, ring, 3.95, CONCRETE);
  box(b, W, ORIEL - 0.95, ORIEL + 0.95, BACK + 0.02, -0.08, 3.6, 3.93, CONCRETE); box(b, W, ORIEL - 0.22, ORIEL + 0.22, BACK + 0.02, 0.16, 3.3, 3.9, CONCRETE);
  const arch = (k: number): [number, number][] => Array.from({length: 13}, (_, i): [number, number] => { const s = -1 + i / 6; return [s * 1.95, 0.62 * Math.cos(s * Math.PI / 2) + k]; });
  const F = sub(W, 0, W.len, BACK + 0.06).f; poly(b, F, ORIEL, 13.05, [[-1.95, 0], [1.95, 0], ...arch(0).reverse()], 0.45, PURPLE); poly(b, F, ORIEL, 13.05, [...arch(0), ...arch(0.1).reverse()], 0.52, CONCRETE);
  for (const s of [-1, 1]) { box(b, W, ORIEL + s * 0.27 - 0.1, ORIEL + s * 0.27 + 0.1, BACK + 0.02, -0.6, 13.6, 14.85, CONCRETE); box(b, W, ORIEL + s * 2.2 - 0.3, ORIEL + s * 2.2 + 0.3, BACK + 0.02, -0.68, 12.6, 12.95, CONCRETE); }
}

/** The far end: a flat front of wide windows, and the round tower that turns from it into the last oriel. */
function tower(b: BuildingTools, W: FR) {
  const X = face(sub(W, 0.05, FLAT - 0.05), BASE, 17, PURPLE);
  for (const y of [4.25, 7.35, 10.45]) { opening(b, X, 2.12, y, 2.66, 2.05, {...pane, colsAt: [0.88, 1.76], bars: [1.42], bar: 0.1}); slab(b, X.f, 2.12, y - 0.08, 2.75, 0.08, 0.07, WHITE); }
  opening(b, X, 2.1, 14.1, 0.62, 0.95, pane); slab(b, X.f, 2.1, 15.5, 0.1, 0.14, 0.8, BLACK); band(b, X, 0, X.len, 16.95, 17.1, 0.05, CONCRETE);
  for (const v of [0.72, 3.52]) for (let k = 0; k < 9; k++) for (const y of [6.45, 9.55, 12.75]) slab(b, X.f, v, y + k * 0.1, 0.1, 0.05, 0.05, PURPLE);
  capUp(b, [at(W, 0.05, 0), at(W, FLAT, 0), at(W, FLAT, -4), at(W, 0.05, -4)], 17, ROOF);
  wall(b, fr(at(W, FLAT, -4), at(W, 0.05, -4)), TOP - 0.1, 17, PURPLE); wall(b, fr(at(W, 0.05, -4), at(W, 0.05, 0)), TOP - 0.1, 17, PURPLE);
  const bow: [number, number][] = [[FLAT, 0], [4.3, 0.22], [4.75, 0.38], [5.35, 0.4], [5.95, 0.24], [6.4, 0.06], [7.4, -0.12], [8.45, -0.72], [8.8, BACK]], q = bow.map(([a, o]) => at(W, a, o));
  bow.slice(1).forEach((_, i) => {
    if (i === 0 || i === 7) wall(b, fr(q[i], q[i + 1]), 3.95, 13.05, PURPLE);
    else glazed(b, q[i], q[i + 1], i === 1 ? [0, 1] : i === 3 || i === 4 || i === 5 ? [2] : [], i === 3 || i === 4 || i === 5);
  });
  const ring = [...q, at(W, FLAT, BACK)]; capDown(b, ring, 3.95, CONCRETE); capUp(b, [...q.slice(5), at(W, 6.4, BACK)], 13.05, CONCRETE);
  // the tower goes on above the roof
  const t = [...q.slice(0, 6), at(W, 6.4, -1.3), at(W, FLAT, -1.3)]; t.forEach((a, i) => wall(b, fr(a, t[(i + 1) % t.length]), i < 5 ? 13.05 : i === 5 ? 13.05 : BASE, 18, PURPLE)); capUp(b, t, 18, CONCRETE);
  slab(b, sub(W, 0, W.len, 0).f, 5.75, 13.7, 0.32, 0.75, 0.05, WHITE, 0.2);
  // the roof edge steps back to it, and the sloping stone from the tower to the oriel's end
  wall(b, fr(at(W, 6.4, BACK), at(W, 7.2, BACK)), BASE, TOP, PURPLE); capUp(b, [at(W, FLAT, -1.3), at(W, 7.2, -1.3), at(W, 7.2, -4), at(W, FLAT, -4)], TOP, ROOF);
  capUp(b, [at(W, 6.4, BACK), at(W, 7.2, BACK), at(W, 7.2, -1.3), at(W, 6.4, -1.3)], TOP, ROOF);
  const V = (a: number, o: number, y: number) => { const c = at(W, a, o); return [c[0], y, -c[1]]; }, up = [V(6.4, -0.1, 14.2), V(8.8, -0.7, 13.05), V(8.8, BACK, 13.05), V(6.4, BACK, 14.2)];
  b.add(geom([...up[0], ...up[1], ...up[2], ...up[0], ...up[2], ...up[3]]), CONCRETE); b.add(geom([...V(6.4, -0.1, 13.05), ...V(8.8, -0.7, 13.05), ...up[0]]), PURPLE);
  box(b, W, 8.3, 9, BACK + 0.02, -0.55, 12.6, 12.95, CONCRETE); box(b, W, 5.3, 7.6, BACK + 0.02, 0.05, 3.6, 3.93, CONCRETE); box(b, W, 5.9, 6.4, BACK + 0.02, 0.42, 3.3, 3.95, CONCRETE);
}

/** The shops: a concrete beam on round columns, stairs and doors set back between them, the shop windows and their stall risers. */
function shops(b: BuildingTools, W: FR) {
  const G = face(sub(W, 0.05, LEN - 0.05), -0.3, 2.9, CONCRETE), g = (v: number) => v - 0.05; band(b, W, 0.05, LEN, 2.9, 3.15, 0.06, CONCRETE);
  for (const [a, z, front] of [[0.75, 3.85, 'davoud'], [7.5, 11.0, 'davoud'], [12.3, 15.8, 'davoud'], [19.8, 22.85, 'gely']] as [number, number, string][]) faceRetailBay(b, G, g(a), g(z), [0.12, 2.88], {front, paint: front === 'davoud' ? '#1d2c66' : '#3f7a3a', door: front === 'gely' ? undefined : false});
  // two stairs to the flats, each beside a front door
  for (const [a, z] of [[5.15, 6.2], [18.1, 19.2]]) { opening(b, G, g((a + z) / 2), 0, z - a, 2.75, {depth: 1.5, edge: 0, back: BLACK, reveal: CONCRETE}); for (let k = 0; k < 7; k++) slab(b, W.f, (a + z) / 2, 0, z - a - 0.1, 0.19 * (k + 1), 0.19, 'greyBrick', -0.2 - 0.19 * k); }
  for (const [a, z] of [[6.65, 7.2], [16.7, 17.6]]) opening(b, G, g((a + z) / 2), 0.02, z - a, 2.6, {depth: 0.7, edge: 0.07, back: 'glass', frame: a < 9 ? BLACK : GREEN, bars: [0.8, 2.1], reveal: CONCRETE});
  for (const v of [4.95, 6.42, 7.35, 16.5, 17.85, 19.45]) { const c = at(W, v, 0); strut(b, [c[0], -0.1, -c[1]], [c[0], 2.92, -c[1]], 0.27, CONCRETE, 10); }
  slab(b, W.f, 21.2, 2.98, 5, 0.1, 0.22, WHITE, 0.07);
}
