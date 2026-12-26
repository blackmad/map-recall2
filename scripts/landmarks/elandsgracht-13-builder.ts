import type {BuildingTools} from './cultural-builders';
import {addPolys, band, face, flushFaces, opening, planFrame, resetFaces, sub, wall, type Col, type Face, type FR, type P2} from './modern-front-kit';
import {archBand, disc, ledgeStrip, poly, slab} from './nearbar-kit';
import {faceRetailBay} from './hand-block-kit';
import {box} from './old-row-kit';
import {ribbon} from './quay-row-kit';
import {boardSign, type Decal} from './store-sign-kit';

/**
 * Elandsgracht 7-13, Prinsengracht 300-302 and the lane behind at 6-8: BAG pand 0363100012173863, one Albert Heijn behind five houses. Three plastered
 * gables and a dark house of five floors on the Elandsgracht, a house under a white cornice and a tall neck gable on the Prinsengracht, a brick house
 * with garage doors and an arched stair in the lane, and the flat roof of the shop hall between them.
 *
 * Plan frame: (east, north) metres from RD 120594, 486990; planFrame moves it to the vertex average of the pand (4.548 m east, 3.324 m north). y = 0 is the pavement, 0.65 m NAP (AHN).
 * Fronts laid flat from Gemeente Amsterdam panoramas (CC BY 4.0) of 3 July and 16 June 2025, 16 December and 21 November 2024; heights fitted to
 * 3DBAG LoD2.2 (CC BY 4.0). Roofs from the PDOK aerial photo (CC BY 4.0).
 * INFERRED: the walls round the yard, which no street photo shows, are left plain.
 */
const {fr, capUp, capDown} = planFrame([-4.548, 3.324], [1, 0], [0, -1]);
const BRICK: Col = 'brick', DARK: Col = 'greyBrick', PLASTER: Col = 'white', GROUND: Col = 'concrete', CREAM: Col = 'stone', TILE: Col = 'red', FLAT: Col = 'copper', BLACK: Col = 'slate', TRIM: Col = 'sandstone', RED: Col = 'bronze', GREEN: Col = 'green', BLUE: Col = 'blue', ARCH: Col = 'ochre';
const LOW = -0.35, HALL = 4.15;
const RING: P2[] = [[23.644, 5.452], [23.696, 5.479], [24.081, 11.581], [23.925, 11.973], [24.308, 18.517], [5.952, 8.797], [4.29, 7.917], [2.508, 11.28], [-2.734, 21.176], [-12.813, 15.887], [-14.412, 15.048], [-19.837, 12.312], [-10.984, -4.399], [-9.709, -3.724], [0.771, -23.714], [9.415, -19.249], [7.09, -14.814], [4.856, -10.552], [2.371, -5.812]];
/** A front from ring corner i to k, and the plan point `t` along it, `d` metres behind it. */
const row = (i: number, k: number) => {
  const F = fr(RING[i], RING[k]), a = RING[i], c = RING[k], x = (c[0] - a[0]) / F.len, y = (c[1] - a[1]) / F.len;
  return {F, at: (t: number, d: number): P2 => [a[0] + x * t - y * d, a[1] + y * t + x * d]};
};
const G = row(8, 11), L = row(14, 15), PL = row(0, 2), PR = row(3, 4);
/** A roof plane on a front's own frame: points (t, y, metres behind the front), counter-clockwise seen from above with the street at the bottom. */
const sheet = (b: BuildingTools, F: FR, pts: [number, number, number][], c: Col) => addPolys(b, F.f, [{pts: pts.map(([t, y, d]) => [t, y, -d])}], c);
/** The wall over the plan line p to q, seen with p on the left. */
const side = (b: BuildingTools, p: P2, q: P2, y0: number, y1: number, c: Col) => wall(b, fr(p, q), y0, y1, c);
/** A rail `h` high and 0.25 m thick along the inside of a flat roof's edge. */
const rail = (b: BuildingTools, F: FR, y: number, h: number, c: Col, t0 = 0, t1 = F.len) => box(b, F, t0, t1, -0.25, 0, y, y + h, c);

const wood = {depth: 0.12, edge: 0.07, frame: CREAM, bar: 0.045}, white = {depth: 0.14, edge: 0.09, frame: CREAM, bar: 0.05};

/** The three plastered houses: a brown brick panel with two pairs of windows between plaster piers, brick arches stepping up under the gable. */
const HALF = 2.18, AXES = [2.38, 6.7, 11.02], VALLEY = 9.45;
function gables(b: BuildingTools) {
  const X = face(sub(G.F, 0, 13.18), 4, 8.35, BRICK), top: [number, number][] = [];
  for (const c of AXES) {
    for (const s of [-1, 1]) {
      const t = c + s * 0.85; opening(b, X, t, 4.2, 1.34, 2.2, {...wood, cols: 2, bars: [0.72, 1.45], mid: 0.07}); opening(b, X, t, 7, 1.34, 1.25, {...wood, cols: 2, stile: 0.1});
      band(b, X, t - 0.76, t + 0.76, 4.02, 4.18, 0.09, PLASTER); band(b, X, t - 0.74, t + 0.74, 6.86, 6.97, 0.08, PLASTER); for (const y of [7.22, 7.52]) ledgeStrip(b, X.f, t, y, 1.3, 0.03, 0.03, PLASTER);
      band(b, X, t - 0.72, t + 0.72, 6.44, 6.7, 0.02, BRICK);
    }
    for (const o of [-1.72, 0, 1.72]) disc(b, X.f, c + o, 6.83, 0.1, 0.1, PLASTER);
    top.push([c - HALF, VALLEY], [c - 1.15, 9.86], [c - 0.36, 10.36], [c - 0.36, 10.82], [c + 0.36, 10.82], [c + 0.36, 10.36], [c + 1.15, 9.86]);
  }
  top[0][0] = 0; top.push([13.18, VALLEY]);
  for (const [p, q] of [[0, 0.62], [4.18, 4.9], [8.5, 9.22], [12.78, 13.18]]) band(b, X, p, q, 4, 8.3, 0.06, PLASTER);
  poly(b, G.F.f, 0, 0, [[0, 8.3], [13.18, 8.3], ...top.slice().reverse()], 0.36, PLASTER, -0.3); ribbon(b, G.F, top.slice().reverse(), -0.07, 0.42, GROUND, -0.32);
  for (const c of AXES) {
    for (const [o, y] of [[-1.62, 8.78], [-1.08, 9.08], [-0.55, 9.42], [0, 9.76], [0.55, 9.42], [1.08, 9.08], [1.62, 8.78]]) { archBand(b, G.F.f, c + o, y, 0.52, 0.26, 0.1, 0.03, ARCH, 0.06); disc(b, G.F.f, c + o, y, 0.06, 0.05, CREAM, 0.06); }
    box(b, G.F, c - 0.09, c + 0.09, 0.05, 0.62, 9.42, 9.68, CREAM);
  }
  // behind the gables: pitched tile roofs, the flat piece between the first two, plain walls to the yard
  const cut = 8.55, eaves = [[0, 9.1], [AXES[0], 10.55], [4.55, 9.15], [AXES[1], 10.55], [cut, 9.15], [AXES[2], 10.65], [13.18, 9.15]];
  for (let i = 0; i < 6; i++) { const [p, y] = eaves[i], [q, z] = eaves[i + 1], d = i < 4 ? 12.3 : 19.2; sheet(b, G.F, [[p, y, 0.3], [q, z, 0.3], [q, z, d], [p, y, d]], TILE); }
  const flat = fr(G.at(3.45, 2.6), G.at(5.7, 2.6)); box(b, flat, 0, flat.len, -8.2, 0, 9.3, 9.88, FLAT); for (const d of [1.2, 3.3, 5]) box(b, flat, 0.7, 1.6, -d - 0.8, -d, 9.88, 10.3, CREAM);
  const back = (s0: number, s1: number, d: number, y0: number, line: number[][]) => { const B = fr(G.at(s1, d), G.at(s0, d)); addPolys(b, B.f, [{pts: [[0, y0, 0], [s1 - s0, y0, 0], ...line.map(([s, y]): [number, number, number] => [s1 - s, y, 0])]}], BRICK); ribbon(b, B, line.map(([s, y]): [number, number] => [s1 - s, y]).reverse(), 0.09, 0.3, CREAM, -0.24); };
  back(0, 4.55, 12.3, 7, eaves.slice(0, 3)); back(4.55, cut, 12.3, 7, eaves.slice(2, 5)); back(cut, 13.18, 19.2, HALL, eaves.slice(4));
  side(b, G.at(cut, 19.2), G.at(cut, 12.3), HALL, 9.15, BRICK); side(b, G.at(0, 12.3), G.at(0, 0.3), HALL, 9.1, BRICK);
  capUp(b, [G.at(0.2, 12.3), G.at(cut, 12.3), G.at(cut, 15.2), G.at(0.2, 15.2)], 6.95, FLAT); side(b, G.at(cut, 15.2), G.at(0.2, 15.2), HALL, 7.1, PLASTER); side(b, G.at(0.2, 15.2), G.at(0.2, 12.3), HALL, 7.1, BRICK);
}
/** The dark house over the entrance: three windows a floor, a row of slits under a white cornice. */
function darkHouse(b: BuildingTools) {
  const s0 = 13.18, W = G.F.len - s0, X = face(sub(G.F, s0, W), 3.55, 15.05, DARK), D = 17;
  for (const y of [4.7, 7.5, 10.3]) for (const t of [1.6, 3.32, 5.08]) { opening(b, X, t, y, 1.16, 1.78, {...white, sill: BLACK}); for (const r of [0.12, 0.36]) ledgeStrip(b, X.f, t, y + r, 1.36, 0.035, 0.03, BLACK, 0.05); for (const s of [-1, 1]) slab(b, X.f, t + s * 0.66, y + 0.08, 0.035, 0.32, 0.08, BLACK); }
  for (let k = 0; k < 6; k++) opening(b, X, 0.78 + k * 0.92, 13.1, 0.46, 1.72, {...white, edge: 0.05});
  box(b, G.F, s0, G.F.len, -0.3, 0.28, 15.05, 15.8, PLASTER); box(b, G.F, s0, G.F.len, -0.34, 0.34, 15.8, 15.9, BLACK);
  capUp(b, [G.at(s0, 0.3), G.at(G.F.len, 0.3), G.at(G.F.len, D), G.at(s0, D)], 15.65, FLAT); capDown(b, [G.at(s0, 0.3), G.at(G.F.len, 0.3), G.at(G.F.len, D), G.at(s0, D)], HALL, DARK);
  const E = fr(G.at(s0, D), G.at(s0, 0.3)), R = fr(G.at(G.F.len, D), G.at(s0, D)), Q = fr(G.at(G.F.len, 0.3), G.at(G.F.len, D));
  // the side over the gables is plastered pale (panorama of 30 June 2025)
  for (const F of [E, R, Q]) { wall(b, F, HALL, 15.65, F === E ? PLASTER : DARK); rail(b, F, 15.65, 0.22, PLASTER); }
  // lift housing and the cooling unit
  const H = fr(G.at(15.2, 5.4), G.at(17.7, 5.4)), K = fr(G.at(15.7, 11), G.at(18.2, 11)); box(b, H, 0, 2.5, -2.4, 0, 15.65, 17, DARK); box(b, K, 0, 2.5, -4, 0, 15.6, 16.8, GROUND); for (const t of [0.7, 1.8]) for (const d of [0.8, 2, 3.2]) box(b, K, t - 0.36, t + 0.36, -d - 0.36, -d + 0.36, 16.8, 16.9, BLACK);
  capUp(b, [G.at(s0 + 0.05, D), G.at(G.F.len, D), G.at(G.F.len, 18.9), G.at(s0 + 0.05, 18.9)], 9.9, FLAT); side(b, G.at(G.F.len, 18.9), G.at(s0 + 0.05, 18.9), HALL, 10.05, PLASTER); side(b, G.at(G.F.len, D), G.at(G.F.len, 18.9), HALL, 10.05, DARK);
}
/** Ground floor on the Elandsgracht: grey plaster with three wide shop windows and two dark red doors, then the dark entrance. */
function elandsShop(b: BuildingTools, decal: Decal) {
  const X = face(sub(G.F, 0, 13.18), LOW, 4, GROUND), ah = {front: 'ah', paint: '#33373b', signs: {}, depth: 2.6};
  for (const [p, q] of [[0.6, 3.3], [4.95, 7.95], [10.3, 12.75]]) { faceRetailBay(b, X, p, q, [0.2, 2.85], {...ah, door: false, glass: {paneM: 2.2, headM: 2.72, riserM: 0.08, lights: '#343a3e', frame: '#2d3133'}}); ledgeStrip(b, X.f, (p + q) / 2, 0.78, q - p + 0.1, 0.07, 0.05, CREAM, 0.02); }
  for (const t of [4.05, 9.08]) { opening(b, X, t, 0.1, 0.92, 2.72, {depth: 0.25, edge: 0.05, frame: BLACK, bars: [2.05]}); slab(b, X.f, t, 0.14, 0.82, 1.95, 0.06, RED, -0.2); slab(b, X.f, t, 1.02, 0.26, 0.06, 0.03, CREAM, -0.14); }
  band(b, X, 0, 13.18, 3.7, 3.88, 0.1, GROUND); band(b, X, 0, 13.18, 3.88, 4, 0.18, GROUND);
  const s0 = 13.18, Y = face(sub(G.F, s0, G.F.len - s0, -0.06), LOW, 3.55, BLACK);
  faceRetailBay(b, Y, 0.35, 3.45, [0.05, 2.25], {...ah, glass: {paneM: 1.05, headM: 2.13, riserM: 0.05, lights: '#343a3e', frame: '#2d3133'}, depth: 3.2}); opening(b, Y, 1.9, 2.34, 3.1, 0.38, {depth: 0.1, edge: 0.04, frame: BLACK, cols: 3});
  boardSign(decal, 'albert-heijn', '#2f9ad6', G.F.f, s0 + 1.95, [2.96, 3.5], 3.1, 0.06, 0.05); slab(b, G.F.f, s0 + 1.95, 2.78, 3.1, 0.12, 0.08, BLUE, -0.04);
  opening(b, Y, 4.85, 0.1, 1.95, 3.25, {depth: 0.2, edge: 0.06, frame: BLACK, bars: [2.3]}); for (const s of [-1, 1]) { slab(b, Y.f, 4.85 + s * 0.46, 0.14, 0.86, 2.18, 0.06, RED, -0.16); slab(b, Y.f, 4.85 + s * 0.46, 0.16, 0.8, 0.28, 0.02, GROUND, -0.1); }
}

/** A sash window of the Prinsengracht: three lights over two, black in a white surround under a flat brick arch. */
function sash(b: BuildingTools, X: Face, t: number, y: number, w: number, h: number, below = 2, lights = 3) {
  opening(b, X, t, y, w, h, {depth: 0.12, edge: 0.09, frame: CREAM, bars: []});
  const g = w - 0.18, m = y + h * 0.64, bar = (at: number, y0: number, wd: number, hh: number) => ledgeStrip(b, X.f, at, y0, wd, hh, 0.05, BLACK, -0.1);
  bar(t, m, g, 0.08); bar(t, y + 0.1, g, 0.05); for (const s of [-1, 1]) bar(t + s * (g / 2 - 0.025), y + 0.1, 0.05, h - 0.19); for (let k = 1; k < lights; k++) bar(t - g / 2 + g * k / lights, m, 0.035, y + h - 0.09 - m); for (let k = 1; k < below; k++) bar(t - g / 2 + g * k / below, y + 0.12, 0.035, m - y - 0.12);
  band(b, X, t - w / 2 - 0.06, t + w / 2 + 0.06, y - 0.08, y, 0.08, CREAM); band(b, X, t - w / 2 - 0.04, t + w / 2 + 0.04, y + h + 0.03, y + h + 0.22, 0.02, ARCH);
}
/** Prinsengracht, left: two floors under a wide white cornice, a tall white bay with black doors between two narrow ones. */
function corniceHouse(b: BuildingTools) {
  const F = PL.F, W = F.len, X = face(F, LOW, 9.6, BRICK), T = 10.15;
  for (const t of [1, 2.88, 4.68]) { sash(b, X, t, 4.5, 1.2, 1.88, 1); sash(b, X, t, 7.36, 1.2, 1.8, 3); ledgeStrip(b, X.f, t, 7.86, 1, 0.035, 0.05, BLACK, -0.1); }
  box(b, F, 0, W, -0.3, 0.12, 9.6, 9.95, CREAM); box(b, F, 0, W, -0.3, 0.3, 9.95, 10.45, CREAM); box(b, F, 0, W, -0.3, 0.5, 10.45, 10.72, CREAM); box(b, F, 2.6, 2.74, 0.5, 1.15, 10.2, 10.42, CREAM);
  band(b, X, 0, 0.12, LOW, 1.4, 0.03, GROUND); band(b, X, 4.27, 4.66, LOW, 1.4, 0.03, GROUND); band(b, X, 5.62, W, LOW, 1.4, 0.03, GROUND);
  for (const t of [0.62, 5.14]) { opening(b, X, t, 0.05, 0.9, 1.98, {depth: 0.16, edge: 0.06, frame: CREAM, back: BLACK}); opening(b, X, t, 2.62, 0.36, 0.76, {depth: 0.12, edge: 0.05, frame: CREAM}); }
  // the bay: frosted lights over folding doors with glass in their upper half
  opening(b, X, 2.83, 0.02, 2.75, 3.62, {depth: 0.2, edge: 0.12, frame: CREAM, cols: 3, bar: 0.07}); slab(b, X.f, 2.83, 0.06, 2.5, 0.86, 0.12, BLACK, -0.19); for (let k = 0; k < 4; k++) slab(b, X.f, 1.63 + k * 0.8, 0.92, 0.14, 1.06, 0.12, BLACK, -0.19); slab(b, X.f, 2.83, 1.86, 2.5, 0.1, 0.12, BLACK, -0.19); slab(b, X.f, 2.83, 1.96, 2.5, 0.12, 0.13, CREAM, -0.19); slab(b, X.f, 2.83, 2.08, 2.5, 1.44, 0.05, GROUND, -0.19);
  for (const s of [-1, 1]) slab(b, X.f, 2.83 + s * 0.42, 2.08, 0.07, 1.44, 0.1, CREAM, -0.19); band(b, X, 1.38, 4.28, 3.64, 3.78, 0.1, CREAM); band(b, X, 1.3, 4.36, 3.78, 3.9, 0.22, CREAM);
  const r: P2[] = [RING[0], RING[2], RING[3], [14.9, 7.7], [12.1, 6.3], [14.45, 0.62]]; capUp(b, r, T, FLAT);
  for (const [p, q] of [[3, 4], [4, 5], [5, 0]]) { const S = fr(r[p], r[q]); wall(b, S, HALL, T, BRICK); rail(b, S, T, 0.25, CREAM, p === 3 ? 0 : 0, S.len); }
}
/** Prinsengracht, right: a tall brown neck gable with sandstone scrolls over a white fascia and a wide glass front of black doors. */
function neckGable(b: BuildingTools) {
  const F = PR.F, W = F.len, c = W / 2 - 0.02, X = face(F, LOW, 13, BRICK), N0 = c - 1.55, N = face(sub(F, N0, 3.1), 13, 15.85, BRICK);
  for (const t of [1.4, 3.35, 5.45]) { sash(b, X, t, 4.35, 1.18, 1.78); sash(b, X, t, 7.4, 1.18, 1.72); }
  for (const t of [2.45, 4.35]) sash(b, X, t, 10.32, 1.02, 1.22, 2, 3); opening(b, N, 1.55, 13.08, 0.94, 0.8, {depth: 0.12, edge: 0.08, frame: CREAM, cols: 2}); band(b, N, 1, 2.1, 13.92, 14.1, 0.02, ARCH);
  box(b, F, c - 0.1, c + 0.1, 0, 1.15, 14.75, 15, CREAM);
  // the neck's sides and back, the shoulders with their scrolls, the cap with its round head
  const back = fr(PR.at(N0 + 3.1, 0.4), PR.at(N0, 0.4)); wall(b, back, 13, 15.85, BRICK); for (const [t, s] of [[N0, 1], [N0 + 3.1, 0]]) side(b, PR.at(t, s ? 0.4 : 0), PR.at(t, s ? 0 : 0.4), 13, 15.85, BRICK);
  for (const s of [-1, 1]) {
    const e = s < 0 ? c : W - c, wing: [number, number][] = [[1.56, 0], [e, 0], [e, 0.12], [2.5, 0.3], [2.05, 0.75], [1.8, 1.4], [1.74, 2.1], [1.56, 2.35]];
    poly(b, F.f, c, 13, wing.map(([x, y]): [number, number] => [x * s, y]), 0.3, TRIM, -0.24); band(b, X, s < 0 ? 0 : N0 + 3.1, s < 0 ? N0 : W, 12.84, 13, 0.1, TRIM);
    for (const [x, y, r] of [[e - 0.34, 0.42, 0.3], [2.2, 0.42, 0.2], [1.83, 1.75, 0.17], [1.8, 1.25, 0.15]]) disc(b, F.f, c + s * x, 13 + y, r, 0.36, TRIM, -0.24); disc(b, F.f, c + s * (e - 0.34), 13.42, 0.12, 0.05, CREAM, 0.12);
    box(b, F, s < 0 ? c - 1.72 : c + 0.95, s < 0 ? c - 0.95 : c + 1.72, -0.42, 0.22, 16.15, 16.5, TRIM);
  }
  box(b, F, c - 1.6, c + 1.6, -0.41, 0.1, 15.85, 16.15, TRIM); const head = Array.from({length: 13}, (_, k): [number, number] => [0.98 * Math.cos(Math.PI * k / 12), 0.32 + 0.6 * Math.sin(Math.PI * k / 12)]);
  poly(b, F.f, c, 16.15, [[-0.98, 0], [0.98, 0], ...head], 0.42, TRIM, -0.36); ribbon(b, F, head.map(([x, y]): [number, number] => [c + x, 16.15 + y]), -0.12, 0.58, TRIM, -0.38); disc(b, F.f, c, 16.52, 0.26, 0.08, CREAM, 0.06);
  // ground floor
  faceRetailBay(b, X, 0.48, 4.82, [0.12, 3.25], {front: 'ah', paint: '#20282a', signs: {}, depth: 2.8, door: false, glass: {paneM: 0.72, headM: 2.1, riserM: 0.2, lights: '#5b6468', frame: '#20282a'}});
  for (let k = 1; k < 6; k++) ledgeStrip(b, X.f, 0.48 + 4.34 * k / 6, 0.12, k % 2 ? 0.14 : 0.18, 3.13, 0.05, BLACK); for (const y of [0.12, 1.2, 2.1]) ledgeStrip(b, X.f, 2.65, y, 4.34, y < 1 ? 0.3 : 0.1, 0.045, BLACK);
  opening(b, X, 5.5, 0.1, 0.92, 3.15, {depth: 0.18, edge: 0.06, frame: CREAM, bars: [2.28]}); slab(b, X.f, 5.5, 0.2, 0.8, 2.1, 0.06, BLACK, -0.16);
  for (const [p, q] of [[0, 0.44], [4.86, 5.02], [5.98, W]]) band(b, X, p, q, LOW, 3.35, 0.05, CREAM); band(b, X, 0, W, 3.35, 3.78, 0.09, CREAM); band(b, X, 0, W, 3.78, 3.95, 0.24, CREAM);
  // the pitched roof runs back from the gable; a lower piece stands behind it
  const A: P2 = [14.9, 7.7], B: P2 = [12.6, 12.3], M: P2 = [13.72, 10.05], m = PR.at(c, 0.38), a = PR.at(0, 0.3), z = PR.at(W, 0.3), E = 11.7, R = 16.3, tri = (pts: [P2, number][], col: Col) => addPolys(b, fr([0, 0], [1, 0]).f, [{pts: pts.map(([p, y]) => [p[0], y, -p[1]])}], col);
  tri([[a, E], [m, R], [M, R], [A, E]].map(x => x as [P2, number]).reverse(), TILE); tri([[m, R], [z, E], [B, E], [M, R]].map(x => x as [P2, number]).reverse(), TILE); tri([[B, HALL], [B, E], [M, R], [A, E], [A, HALL]].map(x => x as [P2, number]).reverse(), BRICK);
  side(b, A, a, HALL, E, BRICK); side(b, z, B, HALL, E, BRICK); const w = fr(PR.at(W, 0.3), PR.at(0, 0.3)); wall(b, w, 11.7, 13, BRICK); capUp(b, [PR.at(0, 0), PR.at(W, 0), PR.at(W, 0.3), PR.at(0, 0.3)], 13, TRIM);
  for (const [p, q] of [[A, a], [B, z]]) for (const u of [0.35, 0.75]) { const y = (1 - 0.55) * E + 0.55 * R, e = [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u], o = [M[0] + (m[0] - M[0]) * u, M[1] + (m[1] - M[1]) * u], h: P2 = [e[0] + (o[0] - e[0]) * 0.75, e[1] + (o[1] - e[1]) * 0.75]; const C = fr([h[0] - 0.35, h[1] - 0.3], [h[0] + 0.35, h[1] - 0.05]); box(b, C, 0, C.len, -0.5, 0, y, 16.6, BRICK, CREAM); }
  const K: P2[] = [M, [12.6, 12.3], [9.3, 10.5], [10.35, 8.35]]; capUp(b, K, 10.4, FLAT); for (const [p, q] of [[1, 2], [2, 3], [3, 0]]) side(b, K[p], K[q], HALL, 10.4, BRICK);
}

/** The lane: brown brick, an arched stair in the middle, green garage doors under stone lintels, white windows in threes. */
function laneHouse(b: BuildingTools) {
  const F = L.F, W = F.len, X = face(F, LOW, 11.1, BRICK), D = 8.3, EAVE = 11.4, TOP = 14.85;
  for (const y of [6.4, 9.1]) for (const t of [0.88, 2.24, 3.64, 5.2, 6.56, 7.94]) opening(b, X, t, y, 1.16, 1.52, {...white, bars: [0.9], sill: BLACK});
  for (const [t, w] of [[1.68, 2.78], [7.18, 2.86]]) { opening(b, X, t, 3.62, w, 1.76, {...white, colsAt: [w * 0.42, w * 0.58], bars: [1.12], sill: BLACK}); }
  for (const [t, w] of [[1.62, 2.75], [7.18, 2.82]]) {
    opening(b, X, t, 0, w, 2.44, {depth: 0.18, edge: 0.08, frame: CREAM, back: GREEN}); for (const s of [-0.25, 0, 0.25]) slab(b, X.f, t + s * w, 0.1, 0.03, 2.24, 0.03, BLACK, -0.18); for (const y of [0.05, 1.42]) slab(b, X.f, t, y, w - 0.18, 0.1, 0.04, GREEN, -0.18);
    band(b, X, t - w / 2 - 0.16, t + w / 2 + 0.16, 2.5, 2.66, 0.14, TRIM); for (const s of [-1, 1]) band(b, X, t + s * (w / 2 + 0.09) - 0.08, t + s * (w / 2 + 0.09) + 0.08, 2.05, 2.5, 0.08, TRIM);
  }
  // the arched passage with its stair behind an iron gate
  const c = 4.48, r = 0.56, spring = 3.9, arc = Array.from({length: 13}, (_, k): [number, number] => [r * Math.cos(Math.PI * k / 12), r * Math.sin(Math.PI * k / 12)]);
  X.holes.push({t0: c - r, t1: c + r, y0: 0, y1: spring + r + 0.02, depth: 1.5, back: BLACK}); for (const s of [1, -1]) poly(b, F.f, c, spring, ([[r, r + 0.02], [r, 0], ...arc.slice(1, 7), [0, r + 0.02]] as [number, number][]).map(([x, y]) => [x * s, y]), 0.3, BRICK, -0.3);
  for (let k = 0; k < 7; k++) slab(b, F.f, c, k * 0.2, 2 * r, 0.2, 1.3 - k * 0.18, GROUND, -1.5); for (let k = 0; k < 7; k++) slab(b, F.f, c - r + 0.08 + k * 0.16, 0.06, 0.025, 1.95, 0.025, BLACK, -0.12); for (const y of [0.1, 1.95]) ledgeStrip(b, F.f, c, y, 2 * r, 0.04, 0.04, BLACK, -0.12);
  for (const s of [-1, 1]) band(b, X, c + s * 0.75 - 0.13, c + s * 0.75 + 0.13, 2.05, 2.3, 0.05, TRIM); slab(b, F.f, 9.5, 0, 0.09, 11.1, 0.09, CREAM);
  // the cornice, a steep roof on three sides round a flat top, the lower rear wing
  box(b, F, 0, W, -0.2, 0.42, 11.1, EAVE, CREAM); const i0 = 1.5, i1 = W - 1.55, k = 3.4;
  sheet(b, F, [[0, EAVE, 0.05], [W, EAVE, 0.05], [i1, TOP, k], [i0, TOP, k]], BLACK); sheet(b, F, [[0, EAVE, 0.05], [i0, TOP, k], [i0, TOP, D], [0, EAVE, D]], BLACK); sheet(b, F, [[i1, TOP, k], [W, EAVE, 0.05], [W, EAVE, D], [i1, TOP, D]], BLACK);
  capUp(b, [L.at(i0, k), L.at(i1, k), L.at(i1, D), L.at(i0, D)], TOP, FLAT); const B = fr(L.at(W, D), L.at(0, D)); addPolys(b, B.f, [{pts: [[0, EAVE, 0], [W, EAVE, 0], [W - i0, TOP, 0], [W - i1, TOP, 0]]}], BRICK);
  for (const [t, d] of [[3.2, 5.3], [6.2, 6.3]]) { const S = fr(L.at(t, d), L.at(t + 1.4, d)); box(b, S, 0, 1.4, -1.3, 0, TOP, TOP + 0.3, CREAM, 'glass'); } for (const t of [3.2, 4.9, 6.5]) sheet(b, F, [[t, 13.02, 1.55], [t + 0.5, 13.02, 1.55], [t + 0.5, 13.75, 2.25], [t, 13.75, 2.25]], 'glass');
  const w: P2[] = [L.at(0, D), L.at(W, D), L.at(W, 12.8), L.at(6.8, 12.8), L.at(6.8, 15.4), L.at(2.6, 15.4), L.at(2.6, 12.4), L.at(0, 12.4)]; capUp(b, w, 12.2, FLAT);
  w.forEach((p, n) => { if (!n) return; const S = fr(p, w[(n + 1) % 8]); wall(b, S, HALL, 12.2, BRICK); rail(b, S, 12.2, 0.18, CREAM); });
  side(b, L.at(W, 0), L.at(W, D), HALL, EAVE, BRICK); side(b, L.at(0, D), L.at(0, 0), HALL, EAVE, BRICK);
}
function hall(b: BuildingTools) {
  for (const [n, [i, k]] of [[2, 3], [4, 5], [5, 6], [6, 8], [11, 12], [12, 13], [13, 14], [15, 18], [18, 0]].entries()) wall(b, fr(RING[i], RING[k]), LOW - 0.02 * (n % 2), HALL + 0.02 * (n % 2), BRICK);
  capUp(b, [RING[5], RING[6], G.at(0.3, 12.2), G.at(13, 12.2), G.at(13.3, 16.9), RING[12], RING[13], L.at(0, 12.2), L.at(W0, 12.2), RING[18], [14.6, 0.75], [14.8, 8], [12.7, 12.25]], HALL - 0.03, FLAT);
  const Q: P2[] = [[2.42, -5.72], [4.6, -4.56], [3.02, -1.1], [1, -2.1]]; capUp(b, Q, 6.3, FLAT); Q.forEach((p, i) => side(b, p, Q[(i + 1) % 4], HALL - 0.03, 6.3, GROUND));
}
const W0 = L.F.len;
export function buildElandsgracht13(b: BuildingTools, decal: Decal) {
  resetFaces(); gables(b); darkHouse(b); elandsShop(b, decal); corniceHouse(b); neckGable(b); laneHouse(b); hall(b); flushFaces(b);
}
