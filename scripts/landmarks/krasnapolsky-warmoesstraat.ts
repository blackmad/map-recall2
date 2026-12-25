/**
 * Grand Hotel Krasnapolsky along the Warmoesstraat, from the alley to the Dam: the 1950s-looking shop building with its travertine ground floor, a
 * brown brick service bay, the ochre-brick front of The White Room (four arches between two entrances under balconies) and the dark-brown
 * brick wing. Read from Gemeente Amsterdam panoramas (CC BY 4.0) recording_2025-07-03_03-29-47_02654 to _02665: positions are bearings from those
 * camera points met with the 3DBAG wall line, heights the elevation angles on the same rays; the arch and pier widths are 3DBAG's own.
 *
 * `t` runs from the viewer's left, which is the north-east end.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, rect, round, type Hole, type P2} from './masonry-front-kit';
import type {Frame} from './nearbar-kit';
import {lettering} from './venue-kit';

const frameAt = (f: Front): Frame => {
  const [p, q, n] = [f.at(0), f.at(1), f.at(0, 1)];
  return {origin: p, tangent: [q[0] - p[0], q[1] - p[1]], n: [n[0] - p[0], n[1] - p[1]]};
};
const flat = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1});

/** Four shop bays in pale travertine under two floors of wide white windows between dark brick piers. */
export function buildShopHouse(b: BuildingTools, a: P2, e: P2) {
  const f = new Front(b, a, e), L = f.len, TOP = 16.3, axes = [1.86, 5.5, 9.12, 12.62];
  const shops = axes.map(t => flat(t, 2.62, 0.12, 4.25)), low = axes.map(t => flat(t, 2.8, 5.45, 8.55)), high = axes.map(t => flat(t, 2.8, 9.9, 14.75));
  f.wall(rect(0, L, 0, 5.0), shops, 'red', 0, 0.3); f.wall(rect(0, L, 5.0, TOP), [...low, ...high], 'copper', 0, 0.2);
  shops.forEach((h, k) => {
    f.glaze(h, {frame: 'dark', depth: 0.3, bar: 0.12, lights: k === 0 ? 1 : 2, transoms: [2.75]}); f.surround(h, 'dark', 0.12, 0.05);
    f.box(h.t - h.w / 2 + 0.1, h.t + h.w / 2 - 0.1, 2.8, 3.02, -0.24, -0.12, 'pink');
  });
  f.box(0, L, 4.93, 5.1, 0, 0.14, 'green');
  for (const h of low) { f.glaze(h, {frame: 'white', depth: 0.16, bar: 0.11, lights: 1, transoms: [6.3]}); f.box(h.t - 0.62, h.t - 0.5, h.y0 + 0.1, h.y1 - 0.1, -0.16, -0.06, 'white'); f.surround(h, 'white', 0.08, 0.05); }
  for (const h of high) {
    f.glaze(h, {frame: 'white', depth: 0.16, bar: 0.11, lights: 1, transoms: [11.3, 13.5]}); f.surround(h, 'white', 0.08, 0.05);
    f.box(h.t - 0.62, h.t - 0.5, h.y0 + 0.1, h.y1 - 0.1, -0.16, -0.06, 'white'); f.box(h.t - h.w / 2, h.t + h.w / 2, 12.15, 12.5, -0.16, 0.06, 'white');
  }
  // the slatted sun shelf under the roof line
  f.box(0, L, TOP - 0.28, TOP - 0.1, 0.62, 0.74, 'green'); f.box(0, L, TOP - 0.28, TOP - 0.1, 0, 0.1, 'green');
  for (let t = 0.2; t < L; t += 0.62) f.box(t - 0.09, t + 0.09, TOP - 0.25, TOP - 0.13, 0.1, 0.62, 'green');
}

/** The narrow brown bay with the staff door. */
export function buildServiceBay(b: BuildingTools, a: P2, e: P2) {
  const f = new Front(b, a, e), L = f.len, t = L * 0.62, TOP = 16.2;
  const door = flat(L * 0.62, 1.45, 0.05, 2.45), wins = [flat(t, 1.0, 6.0, 7.85), flat(t, 1.0, 9.5, 11.3), flat(t, 1.0, 12.9, 14.3)], vent = flat(t + 0.1, 0.9, 3.25, 4.0);
  f.wall(rect(0, L, 0, TOP), [door, ...wins, vent], 'copper', 0, 0.16);
  f.blind(door, 'green', 0.14); f.box(door.t - 0.02, door.t + 0.02, 0.05, 2.45, -0.14, -0.1, 'dark'); f.blind(vent, 'green', 0.1);
  for (const h of wins) f.glaze(h, {frame: 'white', depth: 0.14, bar: 0.09, lights: 1});
  f.box(0, L, 5.25, 5.4, 0, 0.08, 'copper'); f.box(0, L, TOP - 0.2, TOP, 0, 0.12, 'stone'); f.column(0.12, 0.12, 0, TOP - 0.3, 0.07, 'pink', 6);
}

/** Axes of the White Room front: two entrances, four arches; widths from the 3DBAG piers. */
const DOORS = [2.67, 17.88], ARCHES: [number, number][] = [[6.4, 2.3], [9.13, 1.98], [11.67, 1.98], [14.4, 2.3]], PIERS = [0.4, 4.9, 16.15, 19.68];

export function buildWhiteRoom(b: BuildingTools, a: P2, e: P2) {
  const f = new Front(b, a, e), L = f.len, TOP = 20.45, spring = 3.05;
  const arch = [...DOORS.map(t => round(t, 2.4, 0.06, spring + 1.2)), ...ARCHES.map(([t, w]) => round(t, w, 0.06, spring + w / 2))];
  const ax = ARCHES.map(q => q[0]), first = [...ax.map(t => flat(t, 1.3, 6.75, 9.0)), ...DOORS.map(t => flat(t, 1.5, 6.3, 9.1))];
  const pairs = DOORS.flatMap(t => [flat(t - 0.72, 0.95, 11.7, 13.4), flat(t + 0.72, 0.95, 11.7, 13.4)]), second = ax.map(t => flat(t, 1.3, 11.7, 13.4)), third = [...ax, ...DOORS].map(t => flat(t, 1.5, 15.4, 16.9));
  f.wall(rect(0, L, 0, 5.35), arch, 'sandstone', 0, 0.42); f.rim(rect(0, L, 0, TOP), -0.9, 0, 'copper', false, (p, q) => p[1] === q[1]);
  f.wall(rect(0, L, 5.35, TOP), [...first, ...second, ...pairs, ...third], 'gold', 0, 0.24);

  // --- ground floor: wooden doors under round blinds, granite columns, quoins with red bands ------------------------------------------------------
  arch.forEach((h, k) => {
    const w = h.w, dome = new T.SphereGeometry(1, 12, 5, 0, Math.PI, 0, Math.PI / 2).scale(w / 2 - 0.02, h.y1 - 2.86, 0.85).translate(h.t, 2.8, -0.1);
    f.glaze({...h, y1: 2.8, rise: 0}, {frame: 'ochre', depth: 0.4, bar: 0.14, lights: 2}); f.box(h.t - w / 2 + 0.06, h.t + w / 2 - 0.06, 0.12, 0.85, -0.34, -0.28, 'ochre');
    f.put(dome, 'green');
    const rim: P2[] = Array.from({length: 11}, (_, i) => { const u = Math.PI * i / 10; return [h.t - Math.cos(u) * (w / 2 - 0.02), Math.sin(u) * 0.85 - 0.1]; });
    for (let i = 0; i < 10; i++) { const [p, q] = [rim[i], rim[i + 1]]; f.quad([p[0], 2.55, p[1]], [q[0], 2.55, q[1]], [q[0], 2.81, q[1]], [p[0], 2.81, p[1]], 'green'); f.quad([q[0], 2.55, q[1]], [p[0], 2.55, p[1]], [p[0], 2.81, p[1]], [q[0], 2.81, q[1]], 'green'); }
    f.hood(h, 'sandstone', 0.2, 0.07); f.keystone(h, 'sandstone', 0.34, -0.05, 0.62, k < 2 ? 0.3 : 0.2);
  });
  const columns = [...DOORS.flatMap(t => [t - 1.42, t + 1.42]), ...ARCHES.slice(1).map(([t], i) => (t - ARCHES[i + 1][1] / 2 + ARCHES[i][0] + ARCHES[i][1] / 2) / 2)];
  for (const t of columns) {
    f.box(t - 0.23, t + 0.23, 0, 0.5, 0, 0.4, 'blue'); f.column(t, 0.19, 0.5, 2.55, 0.15, 'bronze', 8); f.box(t - 0.21, t + 0.21, 2.55, 2.8, 0, 0.38, 'stone'); f.box(t - 0.25, t + 0.25, 2.8, 3.05, 0, 0.34, 'blue');
  }
  for (const t of PIERS) {
    f.box(t - 0.36, t + 0.36, 0, 5.35, 0, 0.12, 'sandstone'); f.box(t - 0.42, t + 0.42, 0, 0.55, 0, 0.22, 'blue');
    for (let y = 0.95; y < 5.1; y += 0.62) f.box(t - 0.39, t + 0.39, y, y + 0.17, 0, 0.2, 'blue');
  }
  f.dentils(0.8, L - 0.8, 5.0, 5.3, 0.3, 0.5, 0.08, 'stone');
  f.run([[0, 5.35], [0.14, 5.35], [0.42, 5.72], [0.42, 5.88], [0, 5.98]], 0, L, 'blue');

  // --- first floor: balustrades and pediments; a shell balcony over each entrance ------------------------------------------------------------------------
  for (const t of ax) {
    f.box(t - 0.95, t + 0.95, 6.58, 6.7, 0, 0.26, 'sandstone'); for (let k = 0; k < 6; k++) f.column(t - 0.72 + k * 0.288, 0.15, 5.96, 6.58, 0.075, 'stone', 6); for (const s of [-1, 1]) f.box(t + s * 0.95 - 0.12, t + s * 0.95 + 0.12, 5.96, 6.7, 0, 0.28, 'sandstone');
  }
  const gable = (t: number, w: number, y: number, h: number) => {
    const x = w / 2 + 0.04;
    f.box(t - w / 2, t + w / 2, y - 0.2, y, 0, 0.3, 'sandstone'); f.slab([[t - w / 2, y], [t + w / 2, y], [t, y + h]], 0, 0.16, 'sandstone');
    f.slab([[t - x, y], [t, y + h], [t, y + h + 0.16], [t - x, y + 0.16]], 0, 0.32, 'sandstone'); f.slab([[t, y + h], [t + x, y], [t + x, y + 0.16], [t, y + h + 0.16]], 0, 0.32, 'sandstone');
  };
  for (const h of first) {
    const door = DOORS.includes(h.t);
    f.glaze(h, {frame: 'white', depth: 0.24, bar: 0.09, lights: 2, transoms: [h.y0 + (h.y1 - h.y0) * 0.68]}); f.surround(h, 'sandstone', door ? 0.42 : 0.25, 0.1);
    gable(h.t, door ? 3.4 : 2.3, 9.62, door ? 0.8 : 0.62);
  }
  for (const t of DOORS) {
    const R = 1.4, bowl: [number, number][] = [[0.12, 4.55], [0.5, 4.75], [0.95, 5.15], [1.15, 5.5]];
    f.put(new T.LatheGeometry(bowl.map(p => new T.Vector2(...p)), 10, -Math.PI / 2, Math.PI).translate(t, 0, 0), 'stone');
    f.put(new T.CylinderGeometry(R, R - 0.2, 0.42, 14, 1, false, -Math.PI / 2, Math.PI).translate(t, 5.76, 0), 'blue');
    for (let k = 0; k < 14; k++) { const p = (u: number, y: number, r = R - 0.1): [number, number, number] => [t - Math.cos(u) * r, y, Math.sin(u) * r], u0 = Math.PI * k / 14, u1 = Math.PI * (k + 1) / 14, bar = (y0: number, y1: number, r: number) => { f.quad(p(u0, y0, r), p(u1, y0, r), p(u1, y1, r), p(u0, y1, r), 'green'); f.quad(p(u1, y0, r), p(u0, y0, r), p(u0, y1, r), p(u1, y1, r), 'green'); }; bar(6.72, 6.8, R - 0.1); bar(6.05, 6.1, R - 0.1); const m = p((u0 + u1) / 2, 0); f.box(m[0] - 0.02, m[0] + 0.02, 5.96, 6.75, m[2] - 0.02, m[2] + 0.02, 'green'); }
  }

  // --- second and third floor, pilasters, eave -------------------------------------------------------------------------------------------------------------
  for (const h of [...second, ...pairs, ...third]) { f.glaze(h, {frame: 'white', depth: 0.24, bar: 0.08, lights: 2}); f.surround(h, 'sandstone', 0.17, 0.07); f.box(h.t - h.w / 2 - 0.22, h.t + h.w / 2 + 0.22, h.y0 - 0.14, h.y0, 0, 0.14, 'sandstone'); }
  for (const y of [7.6, 8.7, 12.4, 14.6]) for (const [t0, t1] of [[4.0, 5.6], [15.2, 16.55]]) f.box(t0, t1, y, y + 0.1, 0, 0.03, 'sandstone');
  f.box(0, L, 11.2, 11.45, 0, 0.2, 'sandstone'); f.box(0, L, 14.75, 14.95, 0, 0.14, 'sandstone');
  for (const t of PIERS) for (const [y0, y1] of [[5.98, 11.2], [11.45, 17.3]] as const) {
    f.box(t - 0.36, t + 0.36, y0, y1, 0, 0.14, 'sandstone'); f.box(t - 0.42, t + 0.42, y1 - 0.4, y1, 0, 0.24, 'stone'); for (let y = y0 + 1.0; y < y1 - 0.9; y += 0.5) f.box(t - 0.3, t + 0.3, y, y + 0.16, 0.14, 0.18, 'stone');
  }
  f.box(0, L, 17.3, 17.55, 0, 0.16, 'sandstone'); f.box(0, L, 17.55, 18.9, 0, 0.06, 'stone'); for (let t = 0.4; t < L; t += 1.02) f.box(t - 0.12, t + 0.12, 18.35, 19.05, 0, 0.5, 'stone');
  f.run([[0, 18.95], [0.3, 18.95], [0.72, 19.4], [0.72, 19.75], [0, TOP]], 0, L, 'stone');
  lettering(b, frameAt(f), 'THE WHITE ROOM', DOORS[1], 2.62, 0.022, 0.02, 'white', 0.78);
}

/** The dark-brown wing up to the tall shop windows on the Dam corner. */
export function buildBrownWarmoes(b: BuildingTools, a: P2, e: P2) {
  const f = new Front(b, a, e), L = f.len, TOP = 20.3, axes = [2.27, 5.5, 8.72].map(t => Math.min(t, L - 1.25));
  const shops = axes.map(t => flat(t, 2.2, 0.75, 3.55)), rows = ([[5.5, 8.05], [9.9, 11.7], [13.2, 15.0], [16.9, 18.6]] as const).map(([y0, y1]) => axes.map(t => flat(t, 2.25, y0, y1)));
  f.wall(rect(0, L, 0, 3.75), shops, 'stone', 0, 0.26); f.wall(rect(0, L, 3.75, TOP), rows.flat(), 'copper', 0, 0.2); f.rim(rect(0, L, 0, TOP), -0.9, 0, 'copper', false, (p, q) => p[1] === q[1]);
  for (const h of shops) { f.glaze(h, {frame: 'white', depth: 0.22, bar: 0.12, lights: 1, transoms: [2.35, 2.95]}); f.box(h.t - 1.3, h.t + 1.3, 0.5, 0.72, 0, 0.16, 'stone'); }
  f.box(0, L, 3.72, 4.0, 0, 0.07, 'copper'); f.box(0, L, 5.1, 5.24, 0, 0.12, 'stone'); f.box(0, L, TOP - 0.25, TOP, 0, 0.14, 'stone');
  rows.forEach((row, i) => { for (const h of row) {
    f.glaze(h, {frame: 'white', depth: 0.14, bar: 0.08, lights: i ? 3 : 2, transoms: i ? [] : [7.35]}); f.surround(h, 'white', 0.09, 0.05); f.box(h.t - 1.22, h.t + 1.22, h.y0 - 0.11, h.y0, 0, 0.1, 'white');
    if (i === 0) { for (const y of [5.75, 6.05, 6.35]) f.box(h.t - 1.2, h.t + 1.2, y, y + 0.05, 0.2, 0.25, 'green'); for (const d of [-1.2, -0.4, 0.4, 1.2]) f.box(h.t + d - 0.025, h.t + d + 0.025, 5.5, 6.4, 0.05, 0.25, 'green'); }
  } });
}
