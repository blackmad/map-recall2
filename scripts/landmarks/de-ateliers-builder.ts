import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addShell, type ShellSource} from './worship-shell';
import {Front, outline, rect, type Col, type Hole, type P2} from './masonry-front-kit';
import {archSlab, getSink, poly, ringFrame, setSink, slab, type Frame} from './nearbar-kit';
import {letters, slabWall, solid} from './shell-front-kit';
import source from './de-ateliers-footprints.json';

/**
 * De Ateliers, Stadhouderskade 86 (BAG pand 0363100012119240, 1883): the former Quellinusschool, a brick school of six tall bays on the
 * Singelgracht, three on either side of a middle that stands forward with the entrance under a pediment.
 *
 * The canal front was rebuilt on 2026-12-23 after a rider's note that the doors look weird: the entrance had been three strips of glass
 * without a door, and the big window over it was cut into eight narrow ones. Read from straightened Gemeente Amsterdam panoramas (CC BY 4.0),
 * x east and z south of the anchor in metres: b_20241121_0951_Track23_Sphere_00057 (middle), 00054 and 00061 (the bays). The two sides:
 * TMX7316010203-001674_pano_0000_003199 and _003222 (2020). Massing: the 3DBAG LoD2.2 shell (bag-shell-prepare.ts).
 */
const BRICK: Col = 'brick', STONE: Col = 'stone', WHITE: Col = 'sandstone', SASH: Col = 'white', METAL: Col = 'bronze';
/** The middle, and each bay between the outer ends of its two pilasters: left and right as seen from the canal, and how many vases stand on it. */
const MIDDLE: [P2, P2] = [[5.1, -3.664], [-6, -4.778]];
const BAYS: [P2, P2][] = [[[29.62, 0.436], [20.52, -0.477]], [[20.52, -0.126], [12.32, -0.949]], [[12.32, -0.949], [4.9, -1.692]], [[-6.1, -2.797], [-13.52, -3.541]], [[-13.52, -3.541], [-21.8, -4.371]], [[-21.8, -4.77], [-30.74, -5.667]]];
/** Middle of each bay's windows along it; and the pilasters [from, to] that stand on it. */
const AXIS = [4.95, 4.2, 4.02, 3.48, 4.05, 4.05], PILASTERS: [number, number][][] = [[[0.02, 1.5], [8.35, 9.14]], [[0, 0.42], [7.62, 8.24]], [[0, 0.6]], [[6.88, 7.47]], [[0, 0.6], [7.72, 8.32]], [[0.02, 0.62], [7.45, 8.98]]];
const inward = 0.36;

/** Shell corner pulled back behind the drawn front, so that shell and front are both closed. */
function behind(p: number[]): number[] {
  const [x, y, z] = p; if (z > 0.5) return p;
  const mid = x > -6.2 && x < 5.2 && z < (x > 0 ? -2.05 : -3), i = x > 20.52 ? 0 : x > 12.32 ? 1 : x > 0 ? 2 : x > -13.52 ? 3 : x > -21.8 ? 4 : 5, [[ax, az], [ex, ez]] = mid ? MIDDLE : BAYS[i];
  const l = Math.hypot(ex - ax, ez - az), nx = -(ez - az) / l, nz = (ex - ax) / l, o = (x - ax) * nx + (z - az) * nz, move = Math.min(0, -inward - o);
  return [x + nx * move, y, z + nz * move];
}
const hole = (t: number, w: number, y0: number, y1: number, rise = 0): Hole => ({t, w, y0, y1, ...(rise ? {rise, seg: 8} : {})});

/** Wooden window of three lights: the frame, a heavy transom, and thin bars between the panes. */
function sash(f: Front, h: Hole, transom: number, bars: number[]) {
  f.glaze(h, {frame: SASH, depth: 0.24, lights: 3, transoms: [transom], bar: 0.12, rail: true});
  for (const y of bars) f.face(rect(h.t - h.w / 2 + 0.12, h.t + h.w / 2 - 0.12, y - 0.02, y + 0.02), [], -0.185, SASH);
  for (const k of [1, 3, 5]) { const t = h.t - h.w / 2 + h.w * k / 6; f.face(rect(t - 0.02, t + 0.02, h.y0 + 0.12, h.y1 - 0.12), [], -0.183, SASH); }
}
/** White plaster frame of an upper window: apron with reliefs, jambs, an arched hood with a scroll at each end. */
function plaster(f: Front, h: Hole, apron: number, reliefs: boolean) {
  const a = h.t - h.w / 2, e = h.t + h.w / 2, w = 0.48, spring = h.y1 - (h.rise ?? 0);
  solid(f, a - w, e + w, apron, h.y0 - 0.12, -0.02, 0.12, WHITE); solid(f, a - w - 0.06, e + w + 0.06, h.y0 - 0.12, h.y0, -0.02, 0.18, STONE);
  if (reliefs) for (const [k, r] of [[-1, 0.24], [0, 0.42], [1, 0.24]]) { solid(f, h.t + k * h.w * 0.36 - r, h.t + k * h.w * 0.36 + r, apron + 0.2, h.y0 - 0.28, 0.1, 0.17, SASH); f.disc(h.t + k * h.w * 0.36, (apron + h.y0) / 2, r * 0.55, 0.215, WHITE, 8); }
  const n = 10, arc = (half: number, y: number, rise: number) => Array.from({length: n + 1}, (_, k) => { const u = -1 + 2 * k / n; return [h.t + u * half, y + rise * (1 - u * u)] as P2; });
  // jambs and arch in one piece, then the hood that stands out over it
  f.slab([[a - w, h.y0], [a, h.y0], ...arc(h.w / 2, spring, h.rise ?? 0), [e, h.y0], [e + w, h.y0], ...arc(h.w / 2 + w, spring + 0.32, 0.5).reverse()].map(p => p as P2), 0, 0.12, WHITE);
  f.slab([...arc(h.w / 2 + w + 0.12, spring + 0.34, 0.52), ...arc(h.w / 2 + w + 0.12, spring + 0.8, 0.58).reverse()], 0, 0.26, WHITE); f.slab([...arc(h.w / 2 + w + 0.2, spring + 0.8, 0.58), ...arc(h.w / 2 + w + 0.2, spring + 0.96, 0.6).reverse()], 0, 0.4, WHITE);
  for (const s of [-1, 1]) { const t = h.t + s * (h.w / 2 + w + 0.02); solid(f, t - 0.13, t + 0.13, spring - 0.35, spring + 0.8, 0, 0.3, WHITE); f.slab([[t - 0.16, spring + 0.96], [t + 0.16, spring + 0.96], [t + s * 0.16, spring + 1.4]] as P2[], 0, 0.36, WHITE); }
}
/** Garland between two consoles. */
function garland(f: Front, t0: number, t1: number, y: number) {
  const n = 7, at = (k: number, sag: number): P2 => [t0 + (t1 - t0) * k / n, y - sag * Math.sin(Math.PI * k / n)];
  f.slab([...Array.from({length: n + 1}, (_, k) => at(k, 0.42)), ...Array.from({length: n + 1}, (_, k) => at(n - k, 0.2)).map(([t, v]): P2 => [t, v + 0.05])], 0.02, 0.12, WHITE);
}
/** White frieze between two mouldings, with garlands between scrolled consoles, a row of teeth and the deep cornice. */
function crown(f: Front, t0: number, t1: number, y: number, top: number, consoles: number[], o = 0) {
  solid(f, t0, t1, y, y + 0.24, -0.05, o + 0.14, WHITE); solid(f, t0, t1, y + 0.24, y + 0.42, -0.05, o + 0.08, WHITE);
  for (const t of consoles) { solid(f, t - 0.19, t + 0.19, y - 0.12, y + 0.72, o, o + 0.26, WHITE); solid(f, t - 0.22, t + 0.22, y + 0.72, y + 1.3, o, o + 0.46, WHITE); }
  const ends = [t0, ...consoles, t1]; if (consoles.length) ends.slice(0, -1).forEach((a, i) => { const p = a + 0.3, q = ends[i + 1] - 0.3; if (q - p > 0.5) garland(f, p, q, y + 1.02); });
  solid(f, t0, t1, y + 1.12, y + 1.24, o, o + 0.12, WHITE); f.dentils(t0 + 0.05, t1 - 0.05, y + 1.24, y + 1.4, 0.3, 0.55, 0.22, WHITE, o);
  solid(f, t0, t1, y + 1.4, y + 1.62, -0.36, o + 0.42, WHITE); solid(f, t0, t1, y + 1.62, top - 0.14, -0.36, o + 0.62, WHITE); solid(f, t0, t1, top - 0.14, top, -0.36, o + 0.7, WHITE);
}
/** Grey stone band between the floors, with its cornice. */
function belt(f: Front, t0: number, t1: number, o: number, y = 6.75) { solid(f, t0, t1, y, y + 0.5, -0.05, o + 0.07, STONE); solid(f, t0, t1, y + 0.5, y + 0.66, -0.05, o + 0.28, STONE); solid(f, t0, t1, y + 0.66, y + 0.8, -0.05, o + 0.4, STONE); }
/** Brick pilaster or pier on its stone foot, with a stone band and three sunk joints below it. */
function pilaster(f: Front, t0: number, t1: number, y1: number, o: number) {
  solid(f, t0, t1, 0, y1, 0.005, o, BRICK); solid(f, t0 - 0.1, t1 + 0.1, 0, 0.82, 0.005, o + 0.13, STONE); solid(f, t0 - 0.05, t1 + 0.05, 0.82, 1.3, 0.005, o + 0.07, STONE); solid(f, t0 - 0.06, t1 + 0.06, 2.6, 2.82, 0.005, o + 0.08, STONE);
  if (t1 - t0 > 0.7) for (const y of [1.72, 2.16]) solid(f, t0 + 0.02, t1 - 0.02, y, y + 0.06, o - 0.02, o + 0.045, STONE);
}
/** Stone vase on a block, seen from all sides. */
function vase(f: Front, t: number, o: number, y: number) {
  solid(f, t - 0.42, t + 0.42, y, y + 0.32, o - 0.42, o + 0.42, WHITE);
  f.put(new T.LatheGeometry([[0.26, 0], [0.18, 0.16], [0.34, 0.32], [0.42, 0.6], [0.36, 0.86], [0.24, 0.96], [0, 1.02]].map(([r, v]) => new T.Vector2(r, v)), 10).translate(t, y + 0.32, o), WHITE);
}

function bay(b: BuildingTools, i: number) {
  const f = new Front(b, ...BAYS[i]), W = f.len, c = AXIS[i], low = hole(c, 2.75, 2.86, 6.5), up = hole(c, 2.75, 8.95, 13, 0.45), blinds = [-1, 1].map(s => hole(c + s * 2.32, 1, 3.45, 6.35));
  slabWall(f, rect(0.01, W - 0.01, 0, 16.2), [low, up, ...blinds], BRICK, 0.3); blinds.forEach(h => f.blind(h, BRICK, 0.07));
  sash(f, low, 5.15, [3.65, 4.4, 5.8]); sash(f, up, 11.4, [9.75, 10.55, 12.2]); plaster(f, up, 7.68, true);
  solid(f, 0.02, W - 0.02, 0, 1.25, -0.05, 0.06, STONE); solid(f, 0.02, W - 0.02, 2.6, 2.82, -0.05, 0.1, STONE); belt(f, 0.02, W - 0.02, 0); for (const s of [-1, 1]) solid(f, c + s * 1.62 - 0.15, c + s * 1.62 + 0.15, 6.4, 6.76, 0, 0.3, STONE);
  for (const [p, q] of [[0.05, c - 1.95], [c + 1.95, W - 0.05]]) solid(f, p, q, 8.8, 8.93, 0, 0.08, STONE);
  crown(f, 0.02, W - 0.02, 14.78, 16.95, [c - 1.85, c, c + 1.85]);
  for (const [p, q] of PILASTERS[i]) { pilaster(f, p, q, 15, 0.39); belt(f, p - 0.07, q + 0.07, 0.39); crown(f, p - 0.07, q + 0.07, 14.78, 17.12, [], 0.39); }
  if (i === 0) vase(f, 0.75, -0.1, 17.12); if (i === 5) vase(f, W - 0.75, -0.1, 17.12);
}

function middle(b: BuildingTools) {
  const f = new Front(b, ...MIDDLE), W = f.len, c = 5.53, sides = [2.27, 8.84].map(t => hole(t, 1.36, 1.33, 6.62)), entry = hole(c, 2.86, 0, 6.74), up = hole(c, 2.95, 8.95, 13.05, 0.5), blinds = [2.27, 8.84].map(t => hole(t, 0.95, 9.4, 13.9));
  slabWall(f, rect(0.01, W - 0.01, 0, 16.5), [...sides, entry, up, ...blinds], BRICK, 0.3); blinds.forEach(h => f.blind(h, BRICK, 0.07));
  // tall metal windows beside the piers: a closed panel at floor height
  const metal = (outer: Hole, panes: [Hole, number, number[]][]) => { // a metal wall with windows cut in
    f.face(outline(outer), panes.map(([h]) => outline(h)), -0.16, METAL); for (const [h, lights, transoms] of panes) { f.rim(outline(h), -0.22, -0.16, METAL, true); f.glaze(h, {frame: METAL, depth: 0.22, lights, transoms, bar: 0.045}); }
  };
  for (const h of sides) { metal(h, [[1.45, 3.3], [4.65, 6.45]].map(([y0, y1]) => [hole(h.t, h.w - 0.14, y0, y1), 3, [y0 + 0.62, y0 + 1.24]])); solid(f, h.t - 0.62, h.t + 0.62, 3.42, 4.52, -0.17, -0.11, METAL); }
  // the entrance: a double door in a metal surround, the name above it, windows over that
  f.blind(hole(c, 2.86, 0, 4.5), METAL, 0.3); f.box(c - 1.43, c + 1.43, 4.44, 4.5, -0.3, -0.16, METAL); const door = (t0: number, t1: number, y0: number, y1: number, o: number, col: Col = METAL) => solid(f, t0, t1, y0, y1, -0.29, o, col);
  door(c - 1.41, c - 0.98, 0, 0.8, -0.02, STONE); door(c + 0.98, c + 1.41, 0, 0.8, -0.02, STONE); door(c - 1.38, c - 1.02, 0.86, 3.15, -0.2); door(c + 1.02, c + 1.38, 0.86, 3.15, -0.2);
  for (const s of [-1, 1]) door(c + s * 0.93 - 0.06, c + s * 0.93 + 0.06, 0.02, 3.12, -0.1); door(c - 1.41, c + 1.41, 3.12, 3.36, -0.1); door(c - 0.87, c + 0.87, 2.82, 3.12, -0.2);
  for (const s of [-1, 1]) { const m = c + s * 0.435; const g = hole(m - s * 0.08, 0.3, 0.9, 2.72); door(m - 0.415, m + 0.415, 0.05, 2.8, -0.22); f.face(rect(g.t - 0.15, g.t + 0.15, g.y0, g.y1), [], -0.17, 'glass'); for (let k = 0; k <= 5; k++) solid(f, g.t - 0.17, g.t + 0.17, g.y0 + k * 0.364 - 0.02, g.y0 + k * 0.364 + 0.02, -0.22, -0.15, METAL); for (const k of [-1, 1]) solid(f, g.t + k * 0.16 - 0.02, g.t + k * 0.16 + 0.02, g.y0, g.y1, -0.22, -0.15, METAL); solid(f, c + s * 0.09 - 0.025, c + s * 0.09 + 0.025, 1.05, 1.5, -0.22, -0.12, WHITE); }
  solid(f, c - 1.41, c + 1.41, 0, 0.05, -0.29, 0.12, STONE); for (const y of [3.72, 3.9, 4.08]) solid(f, c - 1.41, c + 1.41, y, y + 0.08, -0.29, -0.16, METAL); letters(f, 'ateliers', c + 0.18, 3.76, 0.42, 1.85, -0.16, -0.08, WHITE); letters(f, 'de', c - 0.95, 4.02, 0.2, 0.26, -0.16, -0.08, WHITE);
  metal(hole(c, 2.86, 4.5, 6.74), [[c - 1.13, 0.46, 1], [c, 1.42, 3], [c + 1.13, 0.46, 1]].map(([t, w, n]) => [hole(t, w, 4.62, 6.45), n, [5.2, 5.83]]));
  // stone foot, piers, band between the floors
  for (const h of sides) solid(f, h.t - 0.72, h.t + 0.72, 0, 1.3, -0.05, 0.06, STONE);
  for (const [p, q] of [[2.98, 4.09], [6.97, 8.07]]) { solid(f, p, q, 0, 6.75, 0.005, 0.31, BRICK); solid(f, p - 0.08, q + 0.08, 0, 0.9, 0.005, 0.4, STONE); }
  for (const [p, q] of [[0.06, 1.48], [9.62, W - 0.06]]) { pilaster(f, p, q, 15, 0.31); solid(f, p + 0.35, q - 0.35, 3.3, 6.3, 0.3, 0.36, BRICK); solid(f, p + 0.35, q - 0.35, 8.3, 14.1, 0.3, 0.36, BRICK); belt(f, p - 0.05, q + 0.05, 0.31); }
  belt(f, 1.5, 9.6, 0); belt(f, 2.95, 8.1, 0.31); for (const [p, q] of [[1.5, c - 2.05], [c + 2.05, 9.6]]) solid(f, p, q, 8.8, 8.93, 0, 0.08, STONE);
  sash(f, up, 11.4, [9.75, 10.55, 12.2]); plaster(f, up, 7.68, false); f.slab([[c - 0.42, 14.05], [c + 0.42, 14.05], [c + 0.2, 14.6], [c, 14.85], [c - 0.2, 14.6]], 0, 0.42, WHITE);
  // frieze, cornice and pediment between the two outer piers, which carry a vase
  crown(f, 1.5, 9.6, 14.85, 17.05, [c - 1.95, c + 1.95]); for (const [p, q, t] of [[-0.05, 1.53, 0.74], [9.57, W + 0.05, W - 0.74]]) { crown(f, p, q, 14.85, 17.35, [], 0.31); vase(f, t, -0.05, 17.35); }
  const low = 17.05, apex = 18, half = 3.1; f.slab([[c - half, low], [c + half, low], [c, apex]], -0.36, 0.3, BRICK); for (const s of [-1, 1]) { const p: P2 = [c + s * (half + 0.15), low], q: P2 = [c, apex + 0.02], up2 = ([t, y]: P2): P2 => [t, y + 0.26]; f.slab(s > 0 ? [p, up2(p), up2(q), q] : [p, q, up2(q), up2(p)], -0.4, 0.68, WHITE); }
}

export function buildDeAteliers(_w: number, _d: number, b: BuildingTools & {mark?: (n: string) => void}) {
  const whole = source as never as ShellSource & {facadeRing: number[][]}, ring = whole.facadeRing;
  addShell(b, {...whole, surfaces: whole.surfaces.map(s => ({...s, rings: s.rings.map(r => r.map(behind))}))}, {wall: BRICK, roof: 'slate'}); b.mark?.('shell');
  BAYS.forEach((_, i) => bay(b, i)); middle(b); sides(b, ring);
}

/** The two long sides: round-headed windows over plain ones, under the same frieze and cornice. */
function sides(b: BuildingTools, ring: number[][]) {
  const sink0 = getSink();
  setSink(0.05, true);

  /** The frieze of garlands between consoles and the cornice, over [a, z] on frame f; `top` is the wall top. */
  const sideCrown = (f: Frame, a: number, z: number, top: number, consoles: number[]) => {
    const mid = (a + z) / 2, W = z - a, c0 = top - 0.95, f0 = c0 - 1.0;
    slab(b, f, mid, f0 - 0.2, W, 0.2, 0.1, 'sandstone');
    slab(b, f, mid, f0, W, 1.0, 0.05, 'stone');
    for (const t of consoles) if (t > a + 0.15 && t < z - 0.15) slab(b, f, t, f0, 0.3, 1.0, 0.2, 'sandstone');
    // garlands: a hanging swag between each pair of consoles
    const cs = [a, ...consoles.filter(t => t > a + 0.15 && t < z - 0.15), z];
    for (let i = 0; i < cs.length - 1; i++) {
      const p = cs[i] + 0.2, q = cs[i + 1] - 0.2;
      if (q - p < 0.5) continue;
      swag(b, f, (p + q) / 2, f0 + 0.85, q - p, 0.45, 0.12);
    }
    slab(b, f, mid, c0, W, 0.25, 0.25, 'sandstone');
    slab(b, f, mid, c0 + 0.25, W - 0.06, 0.6, 0.55, 'sandstone'); // ends 8 cm short of the joints
  };
  /** A white-framed window with glazing bars: frame 5 cm, glass 10 cm, bars 15 cm. */
  const win = (f: Frame, t: number, y0: number, y1: number, w: number, cols: number, rows: number[], out = 0, frame = 'white') => {
    slab(b, f, t, y0 - 0.1, w + 0.24, y1 - y0 + 0.2, 0.05, frame, out);
    slab(b, f, t, y0, w, y1 - y0, 0.1, 'glass', out);
    for (let i = 1; i < cols; i++) slab(b, f, t - w / 2 + (i * w) / cols, y0, 0.07, y1 - y0, 0.15, 'sandstone', out);
    for (const y of rows) slab(b, f, t, y, w, 0.07, 0.15, 'sandstone', out);
  };

  // ================= the side wings (edges 29 west and 35 east) =================
  for (const [e, top] of [[29, 16.05], [35, 16.35]] as [number, number][]) {
    const {f, len} = ringFrame(ring, e);
    slab(b, f, len / 2, 0, len - 0.1, 1.1, 0.08, 'stone');
    slab(b, f, len / 2, 6.5, len - 0.1, 0.9, 0.15, 'stone');
    const n = Math.round((len - 2) / 3.9), p = (len - 2) / n;
    for (let i = 0; i < n; i++) {
      const t = 1 + p * (i + 0.5);
      win(f, t, 2.9, 6.1, 1.7, 2, [4.7]);
      slab(b, f, t, 7.9, 2.3, 5.4, 0.05, 'white');
      archSlab(b, f, t, 8.1, 1.7, 5.0, 0.1, 'glass', 0, 8);
      slab(b, f, t, 8.1, 0.07, 4.1, 0.15, 'sandstone');
      slab(b, f, t, 10.6, 1.7, 0.07, 0.15, 'sandstone');
    }
    sideCrown(f, 0.05, len - 0.05, top, Array.from({length: n + 1}, (_, i) => 1 + p * i));
  }
  setSink(sink0);
}

/** A hanging garland: a crescent whose top edge is at y, sagging `sag` at its middle, `th` thick. */
function swag(b: BuildingTools, f: Frame, t: number, y: number, w: number, sag: number, th: number) {
  const pts: [number, number][] = [];
  const n = 8;
  for (let i = 0; i <= n; i++) { const x = -w / 2 + (w * i) / n, s = Math.sin((Math.PI * i) / n); pts.push([x, -sag * s]); }
  for (let i = n; i >= 0; i--) { const x = -w / 2 + (w * i) / n, s = Math.sin((Math.PI * i) / n); pts.push([x, -sag * s + th + 0.06 * (1 - s)]); }
  poly(b, f, t, y, pts, 0.1, 'sandstone', 0.04);
}
