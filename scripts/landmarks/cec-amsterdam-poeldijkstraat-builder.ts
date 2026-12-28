import type {BuildingTools} from './cultural-builders';
import {opening, outline, rect, solidBox, strokeLetters, type Front, type Hole, type P2} from './masonry-front-kit';
import {hallKit} from './plain-hall-kit';
import source from './cec-amsterdam-poeldijkstraat-footprints.json';

/**
 * C.E.C. Amsterdam, the Chinese evangelical church at Poeldijkstraat 8 (1998): a block of yellow brick with dark brick bands round its foot, yellow windows and one tall front of
 * brown boards round the door. It stands half under the office Heemstede Veste, whose two upper floors run over it on columns, so that wing of the office is drawn here too: the register
 * outline of the office is a solid block to the ground and swallowed half the church. Behind it lies the hall. Its north wall shows through the car park: brick with the same dark bands
 * up to 2.3 m. No photo shows more of it, nor its west wall; both have the hall windows of the south side, as an assumption. Measured on panoramas laid flat (2018 to 2021) and the national height scan. The Chinese name on the door boards is left out: the letter kit has no Chinese signs.
 *
 * Axes: `v` to the street on the east, `u` to the south; y = 0 is the pavement.
 */
const C = {brick: 'brick', band: 'dark', frame: 'ochre', glass: 'glass', boards: 'bronze', sill: 'greyBrick', roof: 'slate', pale: 'stone', clad: 'concrete', panel: 'green', soffit: 'red', garage: 'sandstone'} as const;
const TOP = 8.6, BACK = 7.2, L = 3.39, R = 14.61, V = 32.1, MID = 16.9, REAR = 10.99;
/** The office over it: its two upper floors, the ends along the street, and the line of the glass front below. */
const N0 = -6.2, S0 = 16.6, W0 = 10.76, E0 = 25.64, UNDER = 8.95, ROOF = 17.8, SCREEN = 21.6;
interface Win {h: Hole; lights: number; transoms?: number[]; door?: boolean}
const win = (t0: number, t1: number, y0: number, y1: number, lights = 1, transoms: number[] = []): Win => ({h: opening(t0, t1, y0, y1), lights, transoms});

export function buildCecAmsterdamPoeldijkstraat(_w: number, _d: number, tools: BuildingTools) {
  const {wall, cut, pane, plain, flat, sheet} = hallKit(tools, source.anchorRD, [117940.93, 484904.531], 89.76, C.brick);
  const windows = (f: Front, list: Win[]) => list.forEach(({h, lights, transoms}) => { pane(f, h, {frame: C.frame, glass: C.glass, depth: 0.16, lights, transoms, bar: Math.min(h.w, h.y1 - h.y0) < 1 ? 0.06 : 0.1}); solidBox(f, h.t - h.w / 2 - 0.05, h.t + h.w / 2 + 0.05, h.y0 - 0.08, h.y0 - 0.005, -0.1, 0.05, C.sill); });
  /** Six bands of dark brick round the foot, left open where a door or window stands. */
  const bands = (f: Front, t0: number, t1: number, gaps: Hole[]) => { for (const y of [0.12, 0.62, 1.03, 1.44, 1.85, 2.26]) { let t = t0; for (const g of gaps.filter(h => h.y0 - 0.1 < y + 0.13 && h.y1 > y - 0.02).sort((a, b) => a.t - b.t)) { solidBox(f, t, g.t - g.w / 2 - 0.06, y, y + 0.13, -0.05, 0.012, C.band); t = g.t + g.w / 2 + 0.06; } solidBox(f, t, t1, y, y + 0.13, -0.05, 0.012, C.band); } };

  // ==== Street front: three windows over two, and between those the tall front of brown boards with the double door in it
  const front = wall([R, V], [L, V]), high = [win(1.65, 3.1, 5.9, 7.25, 1, [6.62]), win(4.9, 6.35, 5.9, 7.25, 1, [6.62]), win(8.1, 9.55, 5.9, 7.25, 1, [6.62])], low = [win(1.65, 3.1, 2.62, 4.7, 2), win(8.1, 9.55, 2.62, 4.7, 2)], gate = opening(4.5, 6.8, 0.04, 4.72);
  cut(front, rect(0, front.len, 0, TOP), [...high, ...low].map(w => w.h).concat(gate)); windows(front, [...high, ...low]); bands(front, 0, front.len, [gate]);
  for (const {h} of low) { solidBox(front, h.t - h.w / 2, h.t + h.w / 2, 3.5, 3.55, -0.02, 0.03, C.sill); }
  front.face(outline(gate), [], -0.16, C.boards); for (let y = 2.5; y < 4.7; y += 0.2) solidBox(front, 4.53, 6.77, y, y + 0.02, -0.17, -0.145, C.band);
  solidBox(front, 4.5, 6.8, 2.26, 2.31, -0.2, -0.12, C.band); solidBox(front, 5.635, 5.665, 0.06, 2.26, -0.2, -0.14, C.band); solidBox(front, 5.74, 5.77, 0.95, 1.25, -0.16, -0.08, C.pale);
  strokeLetters(front, 'C.E.C. AMSTERDAM', 5.65, 3.66, -0.1, 0.17, C.pale, 1.95, 0.1, 0.05);
  // the iron cross over the door, with a small bar across each arm
  for (const [t0, t1, y0, y1] of [[5.6, 5.68, 4.93, 5.67], [5.27, 6.01, 5.26, 5.34], [5.5, 5.78, 5.52, 5.57], [5.5, 5.78, 5.03, 5.08], [5.4, 5.45, 5.16, 5.44], [5.83, 5.88, 5.16, 5.44]]) solidBox(front, t0, t1, y0, y1, 0, 0.06, C.band);
  solidBox(front, 2.75, 3.2, 1.25, 1.6, 0.005, 0.05, C.pale); solidBox(front, 8.1, 8.55, 1.25, 1.6, 0.005, 0.05, C.band);

  // ==== North side with the large cross; south side with the hall windows
  const north = wall([L, V], [L, MID]), four = [win(1.9, 2.6, 6.2, 7.6, 1, [6.9]), win(1.9, 2.6, 3.65, 5.05, 1, [4.35]), win(4.65, 6.1, 6.9, 7.6), win(4.65, 6.1, 4.3, 5.05)];
  cut(north, rect(0, north.len, 0, TOP), four.map(w => w.h)); windows(north, four); bands(north, 0, north.len, []); solidBox(north, 3.32, 3.5, 3, 7.05, 0, 0.09, C.sill); solidBox(north, 2.75, 4.5, 5.62, 5.8, 0, 0.09, C.sill);
  const south = wall([R, REAR], [R, V]), S = south.len - 22.1, more = [win(18.8 + S, 19.6 + S, 5.9, 7.3, 1, [6.5]), win(18.8 + S, 19.6 + S, 3.35, 4.75, 1, [4]), win(14.6 + S, 16.1 + S, 6.55, 7.3), win(14.6 + S, 16.1 + S, 4, 4.75), win(18.2 + S, 19.75 + S, 1.32, 2.1), win(9.6 + S, 12 + S, 3.9, 6.4, 2, [4.75, 5.55]), win(6.9 + S, 8.9 + S, 0.5, 6.4, 2, [2.3, 3.9, 4.75, 5.55]), win(2.8 + S, 5.2 + S, 3.9, 6.4, 2, [4.75, 5.55])], side = opening(15.4 + S, 16.35 + S, 0.05, 2.2);
  cut(south, rect(0, south.len, 0, TOP), [...more.map(w => w.h), side]); windows(south, more); south.face(outline(side), [], -0.16, C.pale); bands(south, 0, south.len, [side, more[4].h, more[6].h]); solidBox(south, 9.3 + S, 12.3 + S, 3.42, 3.72, 0, 0.04, C.pale);

  // ==== The part under and behind the office
  plain([L, MID], [-0.04, MID], 0, TOP); plain([-0.04, MID], [-0.04, REAR], 0, TOP); plain([-0.04, REAR], [R, REAR], BACK - 0.4, TOP); flat([[-0.04, REAR], [R, REAR], [R, V], [L, V], [L, MID], [-0.04, MID]], TOP + 0.12, 0.14, C.band, C.roof, [], 0.05);
  const yard = wall([0, REAR], [0, 0]), high2 = [3.2, 7.6].map(t => win(t - 1.2, t + 1.2, 3.9, 6.4, 2, [4.75, 5.55])), west = wall([0, 0], [18, 0]), hall = [4, 9, 14].map(t => win(t - 1.2, t + 1.2, 3.9, 6.4, 2, [4.75, 5.55]));
  cut(yard, rect(0, yard.len, 0, BACK), high2.map(w => w.h)); windows(yard, high2); bands(yard, 0, yard.len, []); cut(west, rect(0, 18, 0, BACK), hall.map(w => w.h)); windows(west, hall); bands(west, 0, 18, []); plain([18, 0], [18, REAR], 0, BACK); plain([18, REAR], [R, REAR], 0, BACK); flat([[0, 0], [18, 0], [18, REAR], [0, REAR]], BACK + 0.12, 0.14, C.band, C.roof, [2], 0.05);
  // the raised light on the rear roof, seen on the air photo and the height scan
  for (const [p, q] of [[[6.2, 9.9], [6.2, 7.9]], [[6.2, 7.9], [12.2, 7.9]], [[12.2, 7.9], [12.2, 9.9]], [[12.2, 9.9], [6.2, 9.9]]] as [P2, P2][]) plain(p, q, BACK, BACK + 0.9, C.pale); flat([[6.2, 7.9], [12.2, 7.9], [12.2, 9.9], [6.2, 9.9]], BACK + 1, 0.14, C.pale, C.roof, [], 0.04);

  // ==== The office over the church: grey boards with two strips of windows, on round columns, under a brown ceiling
  const upper: [P2, P2][] = [[[S0, E0], [N0, E0]], [[N0, E0], [N0, W0]], [[N0, W0], [S0, W0]], [[S0, W0], [S0, E0]]];
  for (const [p, q] of upper) {
    const f = wall(p, q), n = Math.round((f.len - 1.2) / 2.16), k = (f.len - 1.2) / n;
    const strips = [10.85, 14.4].flatMap(y => Array.from({length: n}, (_, i) => opening(0.6 + i * k + 0.12, 0.6 + (i + 1) * k - 0.12, y, y + 1.25)));
    cut(f, rect(0, f.len, UNDER, ROOF), strips, C.clad); strips.forEach(h => pane(f, h, {frame: C.sill, glass: C.glass, depth: 0.14, lights: 2, bar: 0.07}));
  }
  const over: P2[] = [[N0, W0], [S0, W0], [S0, E0], [N0, E0]];
  sheet(over, () => UNDER + 0.05, C.soffit, [], 0.05); flat(over, ROOF + 0.12, 0.14, C.sill, C.roof, [], 0.04);
  const column = (u: number, v: number) => { const c = Array.from({length: 10}, (_, i): P2 => [u + 0.3 * Math.cos(i * Math.PI / 5), v + 0.3 * Math.sin(i * Math.PI / 5)]); c.forEach((p, i) => plain(p, c[(i + 1) % 10], -0.1, UNDER, C.pale)); };
  column(2.4, 25.1); column(-3.9, 25.1); column(16.1, 25.1);
  plain([N0, SCREEN], [N0, W0 + 0.1], 0, UNDER, C.clad); // against the rest of the office
  // the glass front set back beside the church, over the open car park
  for (const [p, q] of [[[L, SCREEN], [N0, SCREEN]], [[N0, W0 + 0.1], [-0.04, W0 + 0.1]]] as [P2, P2][]) {
    const f = wall(p, q), n = Math.round(f.len / 1.6), k = f.len / n, clear = [4.35, 7.65].flatMap(y => Array.from({length: n}, (_, i) => opening(i * k + 0.05, (i + 1) * k - 0.05, y, y + 1.05)));
    cut(f, rect(0, f.len, 3.2, UNDER), clear, C.panel, 0.1); clear.forEach(h => pane(f, h, {frame: C.sill, glass: C.glass, depth: 0.06, lights: 1, bar: 0.06}));
    for (let i = 1; i < n; i++) solidBox(f, i * k - 0.03, i * k + 0.03, 3.2, UNDER, -0.03, 0.05, C.sill); for (const y of [5.42, 6.5]) solidBox(f, 0, f.len, y, y + 0.06, -0.03, 0.047, C.sill);
    f.wall(rect(0, f.len, 2.3, 3.2), [], C.clad); f.wall(rect(0, f.len, 0, 2.3), [], C.garage);
  }
}
