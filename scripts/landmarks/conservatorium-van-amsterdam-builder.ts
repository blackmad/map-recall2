import type {BuildingTools} from './cultural-builders';
import {offset, slabOf} from './glass-storey-kit';
import type {Col, FR} from './modern-front-kit';
import {cutWall, disc, hole, skin, slab, type Pt} from './monument-front-kit';
import {lettering} from './stroke-lettering';

/**
 * CONSERVATORIUM VAN AMSTERDAM, Oosterdokskade 151 (Frits van Dongen, 2008; BAG pand 0363100012164965). Metres east (x) and south (z) of the
 * anchor. Outline from the register, roofs from the national height survey: 35.8 m along the square, 39.2 and 42.6 behind it, and a low
 * concrete wing of 14.2 at the north end. Fronts laid flat with a metre grid from the street panoramas of 17 June 2025
 * (recording_2025-06-17_09-10-34_00583 and 00585 square, 00634, 00629 and 00624 lane, 00603 the side of the library, 00455 low wing).
 * The glass hangs in panes 2.17 m wide that each stand a little askew, so every wall is a row of shallow teeth; so does the crown above the dark ledge.
 */
const GLASS: Col = 'glass', DEEP: Col = 'slate', BAR: Col = 'greyBrick', WOOD: Col = 'bronze', PANEL: Col = 'concrete', RED: Col = 'red', YELLOW: Col = 'ochre', NAME: Col = 'white', BLUE: Col = 'blue';
const BASE = 14.1, LEDGE = 32.2, BAY = 2.17;
const west = (z: number) => -15.6 + (z + 66.5) * 5.6 / 72.8, east = (z: number) => 6.2 + (z + 67.4) * 5.5 / 73.5;
const NORTH = -61.4, WING = -29.6, FRONT = 8.5;

/** The frame on a wall line, left to right as seen from outside. */
function side(a: Pt, c: Pt): FR {
  const l = Math.hypot(c[0] - a[0], c[1] - a[1]), t: Pt = [(c[0] - a[0]) / l, (c[1] - a[1]) / l];
  return {f: {origin: a, tangent: t, n: [-t[1], t[0]]}, len: l};
}
/** Points along a wall whose panes stand askew: each starts on the line and ends `d` in front of it. */
function teeth(a: Pt, c: Pt, d: number): Pt[] {
  const F = side(a, c), n = Math.max(1, Math.round(F.len / BAY)), out: Pt[] = [], at = (t: number, o: number): Pt => [F.f.origin[0] + F.f.tangent[0] * t + F.f.n[0] * o, F.f.origin[1] + F.f.tangent[1] * t + F.f.n[1] * o];
  for (let i = 0; i < n; i++) out.push(at(F.len * i / n + 0.01, 0), at(F.len * (i + 1) / n - 0.01, d));
  return out;
}
/** The outline between two depths, with askew panes on the sides that are asked for. */
function outline(z0: number, z1: number, d: number): Pt[] {
  return [...teeth([west(z1), z1], [east(z1), z1], z1 === FRONT ? d : 0), ...teeth([east(z1), z1], [east(z0), z0], d), [east(z0), z0], [west(z0), z0], ...teeth([west(z0), z0], [west(z1), z1], d)];
}

function upper(b: BuildingTools) {
  const ring = outline(NORTH, FRONT, 0.24), inner = offset(ring, -0.12); slabOf(b, ring, BASE + 0.4, LEDGE, GLASS);
  for (const y of [18.7, 23.2, 27.7]) slabOf(b, offset(ring, 0.05), y, y + 0.16, BAR); slabOf(b, inner, BASE + 0.35, BASE + 0.45, DEEP);
  const ledge: Pt[] = [[west(FRONT) - 0.4, FRONT + 0.45], [east(FRONT) + 0.45, FRONT + 0.45], [east(NORTH) + 0.45, NORTH - 0.1], [west(NORTH) - 0.45, NORTH - 0.1]];
  slabOf(b, ledge, LEDGE, LEDGE + 0.35, DEEP); slabOf(b, ledge, BASE, BASE + 0.4, DEEP);
  // a dark post in every step between two panes
  const posts = (F: FR, y0: number, y1: number) => { const n = Math.round(F.len / BAY); for (let i = 1; i < n; i++) slab(b, F.f, F.len * i / n, y0, 0.12, y1 - y0, 0.34, DEEP, 0, 'post'); };
  const S = side([west(FRONT), FRONT], [east(FRONT), FRONT]), E = side([east(FRONT), FRONT], [east(NORTH), NORTH]), W = side([west(NORTH), NORTH], [west(FRONT), FRONT]);
  posts(S, BASE + 0.4, LEDGE); posts(E, BASE + 0.4, LEDGE);
  // the crown, three steps high
  for (const [z0, z1, top] of [[-2, FRONT, 35.8], [-20, -2, 39.2], [NORTH, -20, 42.6]]) {
    const r = outline(z0, z1, 0.3); slabOf(b, r, LEDGE + 0.34, top, GLASS); slabOf(b, offset(r, 0.05), (LEDGE + top) / 2 + (top > 40 ? -1.5 : 0.1), (LEDGE + top) / 2 + (top > 40 ? -1.36 : 0.24), BAR); if (top > 40) slabOf(b, offset(r, 0.05), 39.2, 39.34, BAR);
    slabOf(b, offset(r, -0.4), top - 0.02, top + 0.1, PANEL);
    if (z1 < FRONT) posts(side([west(z1), z1], [east(z1), z1]), top - 3.3, top);
  }
  // plain metal sheets on the north end, over the low wing
  const N = side([east(NORTH), NORTH], [west(NORTH), NORTH]); slab(b, N.f, N.len / 2, BASE, N.len, 42.5 - BASE, 0.25, PANEL); for (let y = BASE + 1.5; y < 42; y += 1.55) slab(b, N.f, N.len / 2, y, N.len - 0.1, 0.05, 0.05, BAR, 0.25);
  screen(b, W);
  // the name over two lines, with a white and a blue disc beside it
  lettering(b, S.f, 'Conservatorium', 10.75, 20.95, 16, 1.55, 0.2, NAME, 0.3); lettering(b, S.f, 'van Amsterdam', 10.75, 18.95, 16, 1.55, 0.2, NAME, 0.3);
  disc(b, S.f, 1.62, 20.9, 1.55, 0.42, NAME, 0, 24); disc(b, S.f, 19.85, 20.9, 1.5, 0.42, BLUE, 0, 24);
}

/** The side of the library: a screen of upright slats before the glass, red and yellow, that jump sideways at every floor. */
function screen(b: BuildingTools, W: FR) {
  const n = Math.round(W.len / BAY); let k = 0;
  for (const [y0, y1] of [[14.7, 18.6], [18.9, 23.1], [23.4, 27.6], [27.9, 32]]) for (let i = 0; i < n * 2; i++, k++) {
    const t = W.len * (i + 0.5 + 0.22 * ((k * 7 + Math.round(y0)) % 3 - 1)) / (n * 2), half = (y0 + y1) / 2;
    slab(b, W.f, t, y0, 0.3, half - y0, 0.09, (k * 5 + i) % 7 < 5 ? RED : YELLOW, 0.52, 'post'); slab(b, W.f, t + 0.32, half, 0.3, y1 - half, 0.09, (k * 3 + i) % 5 < 4 ? RED : YELLOW, 0.52, 'post');
  }
  for (const y of [14.6, 18.7, 23.2, 27.7, 31.95]) slab(b, W.f, W.len / 2, y, W.len, 0.1, 0.45, BAR, 0.1);
}

function base(b: BuildingTools) {
  // the glass foyers with their tall wooden fins, set back behind the entrance on the square
  const hall: Pt[] = [[west(FRONT) + 0.6, FRONT - 0.5], [east(FRONT) - 0.6, FRONT - 0.5], [east(WING) - 0.6, WING], [west(WING) + 0.6, WING]];
  slabOf(b, [[west(6) + 0.6, 6], [east(6) - 0.6, 6], hall[2], hall[3]], 0, 6.3, GLASS); slabOf(b, hall, 6.3, BASE, GLASS); slabOf(b, offset(hall, 0.12), 6.15, 6.45, DEEP); slabOf(b, offset([[west(6) + 0.6, 6], [east(6) - 0.6, 6], hall[2], hall[3]], 0.16), 0, 0.75, DEEP);
  const S = side(hall[0], hall[1]), foot = side([west(6) + 0.6, 6], [east(6) - 0.6, 6]);
  for (let i = 0; i <= 9; i++) { const t = Math.min(S.len - 0.1, Math.max(0.1, S.len * i / 9)); slab(b, S.f, t, 6.4, 0.16, BASE - 6.4, 0.42, WOOD, 0, 'post'); slab(b, foot.f, t, 0.7, 0.1, 5.5, 0.14, BAR, 0, 'post'); }
  slab(b, S.f, S.len / 2, 10.3, S.len, 0.1, 0.1, BAR); slab(b, foot.f, foot.len / 2, 2.9, foot.len, 0.16, 0.12, BAR);
  for (const t of [7.6, 9, 10.4]) slab(b, foot.f, t, 0.1, 1.2, 2.75, 0.22, DEEP); disc(b, foot.f, 9, 3.9, 0.45, 0.1, BLUE, 0.1, 16);
  for (const [F, s] of [[side(hall[1], hall[2]), 1], [side(hall[3], hall[0]), -1]] as [FR, number][]) {
    const n = Math.round(F.len / BAY); for (let i = 1; i < n; i++) slab(b, F.f, F.len * i / n, (s > 0 ? i : n - i) < 2 ? 6.4 : 0.7, 0.2, BASE - ((s > 0 ? i : n - i) < 2 ? 6.4 : 0.7), 0.55, WOOD, 0, 'post'); slab(b, F.f, F.len / 2, 9.4, F.len, 0.1, 0.12, BAR); slab(b, F.f, F.len / 2 + s * 1.1, 4.6, F.len - 2.3, 0.1, 0.12, BAR);
  }
  // the concrete wing: sheets of 2.17 m, one row of windows, a strip of shop glass at the foot
  const ends = {n0: -66.9}, wing: Pt[] = [[west(WING), WING], [east(WING), WING], [east(ends.n0), -67.2], [west(ends.n0), -66.7]]; slabOf(b, offset(wing, -0.05), 0, BASE + 0.02, DEEP); slabOf(b, offset(wing, 0.5), BASE - 0.02, BASE + 0.38, DEEP);
  const wall = (a: Pt, c: Pt, at: number[], strip: [number, number]) => {
    const F = skin(a, c, true, true), low: number[] = []; for (let t = strip[0]; t < strip[1]; t += BAY) low.push(t);
    cutWall(b, F, [[0, 0], [F.len, 0], [F.len, BASE], [0, BASE]], [...at.map(t => hole(t, 8.3, 1.95, 2.7, {depth: 0.3})), ...low.map(t => hole(t, 0.75, 1.85, 1.75, {depth: 0.3}))], PANEL);
    for (const y of [5.4, 8.15, 11.1]) slab(b, F.f, F.len / 2, y, F.len, 0.05, 0.05, BAR); for (let t = BAY * 1.5; t < F.len - 0.5; t += BAY * 2) slab(b, F.f, t, 2.8, 0.05, BASE - 2.9, 0.05, BAR, 0, 'post');
    for (const t of low) slab(b, F.f, t + BAY / 2, 0.7, 0.18, 1.85, 0.1, WOOD, 0, 'post');
  };
  const run = (x: number) => 0.35 + x - 38;
  wall([east(WING), WING], [east(ends.n0), -67.2], [45, 49.5, 53.7, 58, 62, 66.3, 70.5].map(run), [run(46.2), run(73.5)]);
  wall([east(ends.n0), -67.2], [west(ends.n0), -66.7], [], [4, 21]); wall([west(ends.n0), -66.7], [west(WING), WING], [6, 11, 16, 21, 26, 31], [2, 34]);
  slab(b, side([east(ends.n0), -67.2], [west(ends.n0), -66.7]).f, 14, 2.7, 1.1, 11.2, 0.08, BAR, 0.35, 'post');
}

export function buildConservatoriumVanAmsterdam(_w: number, _d: number, b: BuildingTools) { upper(b); base(b); }
