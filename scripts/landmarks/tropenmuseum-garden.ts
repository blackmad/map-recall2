import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import type {Col, FR} from './modern-front-kit';
import {arched, cutWall, finial, hole, poly, ringSlab, skin, slab, type Pt} from './monument-front-kit';
import type {GothicWindow} from './gothic-wall';

/**
 * The Tropenmuseum seen from the Oosterpark: the museum's long garden front between two towers, the curved gable of the middle wing with its
 * stair turret, and the ceremonial entrance of the institute between two octagonal turrets under a tall stepped gable.
 *
 * The rest of the model comes from 3DBAG with windows in groups, which left these three fronts nearly blank. Here each gets a brick skin 35 cm
 * before the mapped wall with its windows cut through. Read off flat pictures of the walls made from Gemeente Amsterdam panoramas
 * TMX7316010203-002468_pano_0001_000381, _000382, _000385, _000388 and _000389 (23 March 2022, CC BY 4.0). A board covers the middle columns of the
 * curved gable in one picture and branches in the other, so its fourth and fifth columns are taken to be like their neighbours.
 *
 * Same axes as the rest of the model: x east, z south, metres.
 */
const BRICK: Col = 'brick', PALE: Col = 'stone', BAR: Col = 'white', SLATE: Col = 'slate', IRON: Col = 'paintBlack', DOOR: Col = 'green';

/** Surfaces of 3DBAG that stand behind these skins: the window groups there are left out. */
export const GARDEN_SURFACES = [562, 685, 719, 842, 900, 1187, 280, 496, 541, 542, 119, 776, 68, 432, 431, 51, 65, 74, 491, 913];

/** A line along the museum's garden front, u from its north end, and the distance before it (towards the garden). */
const MU: {o: Pt; t: Pt; n: Pt} = {o: [27.6, -18], t: [0.4999, 0.8661], n: [-0.8661, 0.4999]};
const TURRET: Pt = [19.9, -12.9];
const ENTRANCE_TURRETS: Pt[] = [[-20.1, 40.2], [-10.3, 34.8]];
/**
 * 3DBAG draws tree crowns on the terrace as wedges against the garden front and the stair turret as a block without its spire. Presses the wedges
 * back to the wall and cuts the block off under the eaves; every triangle keeps its neighbours, so the shell stays closed.
 */
export function pressShell(x: number, y: number, z: number): [number, number, number] {
  const u = (x - MU.o[0]) * MU.t[0] + (z - MU.o[1]) * MU.t[1], d = (x - MU.o[0]) * MU.n[0] + (z - MU.o[1]) * MU.n[1];
  const wall = u > 10.5 && u < 33.2 ? -1.7 : -0.5;
  if (u > 0 && u < 45.6 && y > (d < 1 ? 2.1 : 3.1) && y < 21.8 && d > wall && d < 3.5) return [x - MU.n[0] * (d - wall), y, z - MU.n[1] * (d - wall)];
  if (u > 33.5 && u < 45.7 && y <= 3.1 && d > -0.5 && d < (u > 37.9 ? 1.2 : 0.6)) return [x - MU.n[0] * (d + 0.5), y, z - MU.n[1] * (d + 0.5)]; // foot of the south tower
  // one stray survey point drew a 45 m brick needle beside the south-east pavilion
  if (y > 20 && Math.hypot(x - 98, z - 0.6) < 0.8) return [x, 15.7, z];
  if (y > 18.8 && Math.hypot(x - TURRET[0], z - TURRET[1]) < 3) return [x, 18.8, z];
  return [x, y, z];
}

/** True where a skin or a new turret stands: windows and trim the shell carries there would sit buried behind it. */
export function behindSkin(x: number, y: number, z: number): boolean {
  const u = (x - MU.o[0]) * MU.t[0] + (z - MU.o[1]) * MU.t[1], d = (x - MU.o[0]) * MU.n[0] + (z - MU.o[1]) * MU.n[1];
  return (u > 0 && u < 45.6 && y > 3.1 && y < 21.8 && d > -2 && d < 3.5) || ENTRANCE_TURRETS.some(c => y < 11 && Math.hypot(x - c[0], z - c[1]) < 2.4);
}

const on = (u: number, d: number): Pt => [MU.o[0] + MU.t[0] * u + MU.n[0] * d, MU.o[1] + MU.t[1] * u + MU.n[1] * d];
type Bars = {v?: number; h?: number[]; accents?: boolean; sill?: boolean};
/** White bars in a cut window, a pale sill, and the small pale stones at its head and shoulders. */
function sash(b: BuildingTools, F: FR, w: GothicWindow, o: Bars = {}) {
  const n = o.v ?? 1, x0 = w.t - w.w / 2, round = !!w.arch, spring = round ? w.top - w.w / 2 : w.top;
  for (let i = 1; i <= n; i++) { const x = x0 + w.w * i / (n + 1), dx = Math.abs(x - w.t), top = round ? spring + Math.sqrt(Math.max(0, (w.w / 2) ** 2 - dx * dx)) - 0.03 : w.top; slab(b, F.f, x, w.y, 0.09, top - w.y, 0.09, BAR, -0.24, 'post'); }
  for (const y of o.h ?? []) slab(b, F.f, w.t, y - 0.05, w.w, 0.1, 0.12, BAR, -0.24, true);
  if (o.sill !== false) slab(b, F.f, w.t, w.y - 0.16, w.w + 0.3, 0.16, 0.12, PALE);
  if (o.accents === false) return;
  if (round) { slab(b, F.f, w.t, w.top + 0.04, 0.24, 0.36, 0.05, PALE); for (const s of [-1, 1]) slab(b, F.f, w.t + s * (w.w / 2 + 0.17), spring, 0.3, 0.24, 0.05, PALE); }
  else slab(b, F.f, w.t, w.top, w.w + 0.24, 0.2, 0.06, PALE);
}
/** A wrought-iron wall anchor. */
const anchor = (b: BuildingTools, F: FR, t: number, y: number, h = 1) => { slab(b, F.f, t, y, 0.09, h, 0.06, IRON, 0, 'post'); slab(b, F.f, t, y + h * 0.62, 0.42, 0.1, 0.06, IRON); };

/** A small slate dormer with a white window, its face at `d` on the museum's line. */
function dormer(b: BuildingTools, u: number, d: number, y: number) {
  const p = on(u, d - 1.6), a = -Math.atan2(MU.t[1], MU.t[0]), front = skin(on(u - 0.55, d - 0.35), on(u + 0.55, d - 0.35));
  b.box(p[0], y, p[1], 1.0, 1.3, 3.1, SLATE, a); slab(b, front.f, 0.55, y + 0.12, 0.96, 1.12, 0.08, BAR, 0); slab(b, front.f, 0.55, y + 0.24, 0.66, 0.88, 0.06, 'glass', 0.07);
  const q = on(u, d - 1.5); b.add(new T.ConeGeometry(1.0, 1.25, 4).rotateY(Math.PI / 4 + a), SLATE, q[0], y + 1.9, q[1]);
}

const THIRDS = {v: 2} as const;
function museum(b: BuildingTools) {
  // towers: three window columns on four floors, a row of small arched windows under the eaves
  for (const [u0, u1, single, mid, wide] of [[0, 10.35, [1.55, 8.1], 4.85, 2.5], [33.3, 45.6, [35.75, 42.65], 39.2, 2.8]] as [number, number, number[], number, number][]) {
    if (u0 > 30) { const c = on((u0 + u1) / 2 + 0.05, -0.75); b.box(c[0], 3, c[1], u1 - u0 - 0.3, 18.9, 1.4, BRICK, -Math.atan2(MU.t[1], MU.t[0])); }
    const F = skin(on(u0, 0), on(u1, 0)), wins: GothicWindow[] = [], rest: Bars[] = [];
    for (const [y, top, bar] of [[4.1, 7.05, 6], [8.85, 12.35, 11.05], [14.1, 17.3, 16.05]]) {
      for (const u of single) { wins.push(hole(u - u0, y, 0.95, top - y)); rest.push({v: 1, h: [bar]}); }
      wins.push(hole(mid - u0, y, wide, top - y)); rest.push({...THIRDS, h: [bar]});
    }
    for (const u of [...single, mid - 1.12, mid, mid + 1.12]) { wins.push(arched(u - u0, 19.35, 0.78, 1.65)); rest.push({v: 0, h: [20.2]}); }
    const low = u0 > 30 ? [39.9, 42.65].map(u => arched(u - u0, 0.1, 1.15, 2.2)) : [], y0 = u0 > 30 ? 0 : 3.2;
    cutWall(b, F, [[0, y0], [F.len, y0], [F.len, 21.85], [0, 21.85]], [...wins, ...low], BRICK); wins.forEach((w, i) => sash(b, F, w, rest[i])); low.forEach(w => sash(b, F, w, {v: 1, sill: false}));
    slab(b, F.f, F.len / 2, 18.95, F.len, 0.2, 0.1, PALE); slab(b, F.f, F.len / 2, 21.6, F.len + 0.5, 0.32, 0.5, SLATE); for (let t = 0.5; t < F.len; t += 0.92) slab(b, F.f, t, 21.25, 0.2, 0.3, 0.2, PALE);
    for (const y of [7.7, 12.95, 17.95]) for (const s of [-1, 1]) anchor(b, F, mid - u0 + s * 2.15, y); dormer(b, mid, -0.2, 23.2);
  }
  // six bays of round-headed windows between them
  const M = skin(on(10.35, -1.2), on(33.3, -1.2)), wins: GothicWindow[] = [];
  for (let i = 0; i < 6; i++) for (const [y, top] of [[4.05, 7.1], [8.9, 12.45], [14.25, 17.5]]) wins.push(arched(1.75 + 3.82 * i, y, 2.55, top - y));
  cutWall(b, M, [[0, 3.2], [M.len, 3.2], [M.len, 18.9], [0, 18.9]], wins, BRICK); wins.forEach(w => sash(b, M, w, {v: 3, h: [w.top - 1.25], sill: false}));
  for (const y of [3.75, 8.6, 13.95]) slab(b, M.f, M.len / 2, y, M.len, 0.2, 0.1, PALE);
  slab(b, M.f, M.len / 2, 18.65, M.len, 0.45, 0.55, PALE); for (let t = 0.3; t < M.len; t += 0.96) slab(b, M.f, t, 18.2, 0.24, 0.42, 0.34, PALE);
  for (const i of [1, 5]) slab(b, M.f, 3.82 * i - 0.16, 3.3, 0.12, 14.9, 0.12, IRON, 0, 'post'); for (const i of [2, 3, 4]) for (const y of [7.6, 12.95]) anchor(b, M, 3.82 * i - 0.16, y);
  for (const u of [15.2, 22.5, 29.8]) dormer(b, u, -1.3, 19.25);
  // the terrace in front, with pairs of small arched windows
  const G = skin([22.4, -11.4], [38, 16.6]), low: GothicWindow[] = []; for (let u = 4.6; u < 31; u += 3.82) for (const v of [0, 1.35]) low.push(arched(u + v, 0.25, 0.88, 1.9));
  cutWall(b, G, [[0, 0], [G.len, 0], [G.len, 3.3], [0, 3.3]], low, BRICK); low.forEach(w => sash(b, G, w, {v: 1, sill: false})); slab(b, G.f, G.len / 2, 3.25, G.len, 0.16, 0.12, PALE);
}

/** Mirrors half an outline, given from the foot up as [half width, height]. */
const both = (c: number, half: Pt[]): Pt[] => [...half.map(([h, y]): Pt => [c + h, y]), ...half.slice().reverse().filter(p => p[0] > 0).map(([h, y]): Pt => [c - h, y])];
/** A pale coping along an outline. */
function coping(b: BuildingTools, F: FR, pts: Pt[], w = 0.24) {
  for (let i = 1; i < pts.length; i++) { const [p, q] = [pts[i - 1], pts[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 0.25 || Math.abs(q[0] - p[0]) < 0.05) continue; const k = w / l, nx = -(q[1] - p[1]) * k, ny = (q[0] - p[0]) * k, s = ny > 0 ? 1 : -1; poly(b, F.f, 0, 0, s > 0 ? [p, q, [q[0] + nx, q[1] + ny], [p[0] + nx, p[1] + ny]] : [q, p, [p[0] - nx, p[1] - ny], [q[0] - nx, q[1] - ny]], 0.2, PALE, -0.1); }
}

/** An octagonal turret of brick with a slate spire; `faces` lists the window columns' sides (0 looks along `n`). */
function turret(b: BuildingTools, c: Pt, n: Pt, r: number, y0: number, eave: number, tip: number, faces: number[], wins: (len: number) => GothicWindow[]) {
  const base = Math.atan2(n[1], n[0]);
  for (let k = 0; k < 8; k++) {
    const a = base + k * Math.PI / 4, p = (s: number): Pt => [c[0] + r * Math.cos(a + s * Math.PI / 8), c[1] + r * Math.sin(a + s * Math.PI / 8)];
    // left to right as seen from outside runs against the angle in these axes
    const A = p(1), B = p(-1), l = Math.hypot(A[0] - B[0], A[1] - B[1]), t: Pt = [(B[0] - A[0]) / l, (B[1] - A[1]) / l], F: FR = {f: {origin: A, tangent: t, n: [-t[1], t[0]]}, len: l};
    const cut = faces.includes(k) ? wins(l) : []; cutWall(b, F, [[0, y0], [l, y0], [l, eave], [0, eave]], cut, BRICK); cut.forEach(w => sash(b, F, w, {v: w.w > 0.75 ? 1 : 0, h: w.top - w.y > 1.4 ? [w.y + (w.top - w.y) * 0.6] : []}));
  }
  const turn = -base - Math.PI / 8 + Math.PI / 2; b.add(new T.CylinderGeometry(r + 0.42, r + 0.3, 0.28, 8).rotateY(turn), IRON, c[0], eave + 0.1, c[1]);
  b.add(new T.CylinderGeometry(r * 0.62, r + 0.45, 1.5, 8).rotateY(turn), SLATE, c[0], eave + 0.95, c[1]); b.add(new T.ConeGeometry(r * 0.62, tip - eave - 1.65, 8).rotateY(turn), SLATE, c[0], (tip + eave + 1.65) / 2, c[1]); finial(b, c[0], tip - 0.15, c[1], 0.9, 'stone');
}

function middleGable(b: BuildingTools) {
  const F = skin([5.9, -2], [20.2, -9.9]), c = 9.5, wins: GothicWindow[] = [], bars: Bars[] = [];
  const add = (w: GothicWindow, o: Bars) => { wins.push(w); bars.push(o); };
  for (let i = 0; i < 6; i++) { const t = 1.6 + 2.5 * i; add(hole(t, 0.7, 1.7, 1.7), {v: 1, h: [1.75]}); add(hole(t, 3.95, 1.7, 2.9), {v: 1, h: [6]}); if (i) add(hole(t, 8.6, 1.7, 3.1), {v: 1, h: [10.8]}); }
  for (const s of [-1, 0, 1]) { add(hole(c + 2.4 * s, 13.1, 1.35, 3.2), {v: 1, h: [15.1]}); add(hole(c + 1.05 * s, 18, 0.62, 1.3), {v: 0}); } add(hole(c, 19.75, 0.72, 1), {v: 0});
  const half: Pt[] = [[6.7, 8.7], [6.7, 13.1], [5.6, 13.3], [5.1, 14.2], [4.35, 14.9], [4.2, 17], [4.15, 18], [3.95, 18.8], [3.5, 19.6], [2.9, 20.2], [2.2, 20.55], [2, 20.6], [2, 21.9], [1.3, 22], [1.3, 23.2], [1.5, 23.25], [0, 24.1]], right = half.map(([h, y]): Pt => [c + h, y]), left = half.slice(0, -1).reverse().map(([h, y]): Pt => [c - h, y]);
  cutWall(b, F, [[0, 0], [F.len, 0], [F.len, 8.7], ...right, ...left, [0, 8.7]], wins, BRICK); wins.forEach((w, i) => sash(b, F, w, bars[i]));
  coping(b, F, right.slice(1)); coping(b, F, left.slice(0, -1).reverse()); poly(b, F.f, c, 23.3, [[-1.3, 0], [1.3, 0], [0, 0.68]], 0.16, PALE);
  slab(b, F.f, c, 12.6, 13.2, 0.2, 0.1, PALE); slab(b, F.f, c, 16.75, 8.2, 0.2, 0.1, PALE); for (let i = 1; i < 6; i++) anchor(b, F, 0.35 + 2.5 * i, 7.15); for (const s of [-1, 1]) for (const [h, y] of [[1.25, 13.6], [3.6, 13.6], [2.4, 17.6]]) anchor(b, F, c + s * h, y);
  turret(b, TURRET, F.f.n, 2, 13, 19, 25.2, [0, 1, 7], l => [arched(l / 2, 16.7, 0.7, 1.5)]);
}

function entrance(b: BuildingTools) {
  // the tall gable behind the porch
  const back = skin([-23.9, 37.8], [-10.5, 29.9]), c = 7.78, five = [-2.2, -1.1, 0, 1.1, 2.2].map(d => arched(c + d, 16.4, 0.78, 2.3));
  const half: Pt[] = [[7.6, 15.4], [5.6, 18.1], [5.6, 19.2], [4.9, 19.2], [1.6, 23.4], [1.6, 24], [0.95, 24], [0.95, 25.3]], out = both(c, half);
  cutWall(b, back, [[c - 7.6, 9.4], [c + 7.6, 9.4], ...out], five, BRICK); five.forEach(w => sash(b, back, w, {v: 1, sill: false})); slab(b, back.f, c, 16.15, 5.6, 0.2, 0.1, PALE);
  coping(b, back, half.map(([h, y]): Pt => [c + h, y])); coping(b, back, half.map(([h, y]): Pt => [c - h, y])); slab(b, back.f, c, 25.3, 2.1, 0.24, 0.2, PALE, -0.1);
  for (const [h, y] of [[0, 22.6], [1.45, 20.6], [2.75, 19.2], [4.2, 17.3], [5.7, 15.4]]) for (const s of h ? [-1, 1] : [0]) anchor(b, back, c + s * h, y, 1.2);
  // the porch: three green doors up a flight of steps, a stone-framed group of windows, a scrolled gable
  const F = skin([-18.3, 38.8], [-12.2, 35.4]), m = 3.5, fan = arched(m, 1.2, 1.55, 3.75, {back: 'dark'}), sides = [-2.4, 2.4].map(d => arched(m + d, 1.2, 1, 2.3, {back: 'dark'})), group: GothicWindow[] = [];
  for (const d of [-1.44, -0.48, 0.48, 1.44]) { group.push(hole(m + d, 6.85, 0.68, 1.25)); group.push(hole(m + d, 8.45, 0.68, 0.95)); if (Math.abs(d) < 1) group.push(hole(m + d, 9.7, 0.68, 0.85)); }
  const edge: Pt[] = [[3.5, 9.2], [3.25, 9.8], [2.8, 10.15], [2.35, 10.2], [2.35, 11.2], [1.8, 11.6], [1.45, 12.3], [1.2, 12.7], [0.95, 12.75], [0.95, 13.6], [1.05, 13.65], [0, 14.2]];
  cutWall(b, F, [[0, 0], [F.len, 0], ...both(m, edge)], [fan, ...sides, ...group, ...[-2.4, 2.4].map(d => hole(m + d, 4.36, 0.68, 0.68))], BRICK); coping(b, F, edge.map(([h, y]): Pt => [m + h, y]), 0.18); coping(b, F, edge.map(([h, y]): Pt => [m - h, y]), 0.18);
  for (const w of group) sash(b, F, w, {v: 1, h: [w.y + (w.top - w.y) / 2], accents: false, sill: false}); for (const y of [6.6, 8.2, 9.48]) slab(b, F.f, m, y, y > 9 ? 1.9 : 3.9, 0.18, 0.1, PALE);
  for (const w of [fan, ...sides]) { slab(b, F.f, w.t, 1.2, w.w - 0.1, w === fan ? 2.55 : 1.75, 0.1, DOOR, -0.24); const y = w === fan ? 3.8 : 3; sash(b, F, {...w, y}, {v: w === fan ? 3 : 1, h: [y], sill: false}); }
  // round windows: the ring covers the corners of a square hole
  for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) slab(b, F.f, m + s * 0.98, 1.3 + i * 0.68, 0.36, 0.32, 0.08, PALE); ringSlab(b, F.f, m + s * 2.4, 4.7, 0.34, 0.48, 0.1, PALE); anchor(b, F, m + s * 1.4, 5.3); anchor(b, F, m + s * 1.95, 9.9); slab(b, F.f, m + s * 2.6, 10.2, 0.22, 1.7, 0.22, PALE, -0.1); }
  for (let i = 0; i < 6; i++) slab(b, F.f, m, 0.2 * i, 7.6 - 0.35 * i, 0.2, 2.6 - 0.36 * i, PALE, 0);
  for (const p of ENTRANCE_TURRETS) turret(b, p, F.f.n, 2.55, 0, 10.85, 15.3, [0, 1, 7], l => [hole(l / 2, 2, 0.72, 1), hole(l / 2, 4.8, 0.72, 1.8), hole(l / 2, 7.1, 0.72, 1.3), arched(l / 2, 9.55, 0.6, 0.75)]);
}

export function gardenSide(b: BuildingTools) { museum(b); middleGable(b); entrance(b); }
