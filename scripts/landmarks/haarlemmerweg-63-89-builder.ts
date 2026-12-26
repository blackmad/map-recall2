import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {turned} from './flat-block-kit';
import {deck, opening, rect, solidBox, type Col, type Front, type Hole, type P2} from './masonry-front-kit';
import source from './haarlemmerweg-63-89-footprints.json';

/**
 * Haarlemmerweg 63-89 with the corners of the Van Hallstraat and the Van der Duijnstraat (1983): one housing block round a yard, in buff brick with
 * white top storeys. It is its own mirror image about the middle of its front, so every part is stated once, by its distance `d` from that
 * middle, and drawn on both sides. Fronts are measured on panoramas of March 2021 and May 2022, the plan on the register, heights on the
 * national height scan. The yard side is seen between trees only (November 2019): its middle part is measured, the rest repeats it.
 *
 * Axes: `u` eastwards along the front, `v` northwards, y = 0 is the pavement of the Haarlemmerweg.
 */
const C = {brick: 'brick', white: 'white', panel: 'pink', glass: 'glass', dark: 'dark', metal: 'concrete', plinth: 'greyBrick', roof: 'slate', rail: 'red', barrel: 'copper', door: 'ochre'} as const;
const MID = 50.2, END = 50.2, BACK = -12.5;
/** Tops of the windows, storey by storey: the end blocks stand half a storey away from the middle. */
const HIGH = [13.73, 11.09, 8.42, 5.75], LOW = [10.98, 8.34, 5.7], FULL = [12.38, 9.7, 7.05, 4.35], SIDE = [10.85, 8.2, 5.55, 2.95];

/** A wall stated on the east half and drawn on either: `s` runs along it from its first point. */
interface Side {f: Front; q: (a: number, b: number) => [number, number]}

export function buildHaarlemmerweg6389(_w: number, _d: number, tools: BuildingTools) {
  const {wall, sheet, b, at} = turned(tools, source.anchorRD, [120136.6, 488735.85], -1.29);

  for (const m of [1, -1]) {
    const P = ([d, v]: P2): P2 => [MID + m * d, v];
    const mk = (p: P2, q: P2): Side => { const f = m > 0 ? wall(P(p), P(q)) : wall(P(q), P(p)); return {f, q: (x, y) => m > 0 ? [x, y] : [f.len - y, f.len - x]}; };
    const hole = (S: Side, s0: number, s1: number, y0: number, y1: number) => opening(...S.q(s0, s1), y0, y1);
    const box = (S: Side, s0: number, s1: number, y0: number, y1: number, o0: number, o1: number, c: Col) => S.f.box(...S.q(s0, s1), y0, y1, o0, o1, c);
    const lid = (y: number, c: Col, ...p: P2[]) => deck(b, p.map(x => at(...P(x))), y, c);

    interface Win {h: Hole; lights: number; transom?: number; sill: [number, number]}
    /** A window of two halves, one of them (`deep`) with a lower light under it. */
    const split = (S: Side, s0: number, s: number, s1: number, top: number, deep: 'a' | 'b'): Win[] => {
      const y = (k: 'a' | 'b') => top - (k === deep ? 1.8 : 1.4);
      return [{h: hole(S, s0, s - 0.03, y('a'), top), lights: 2, transom: deep === 'a' ? y('a') + 0.4 : undefined, sill: [s0, s]}, {h: hole(S, s + 0.03, s1, y('b'), top), lights: 2, transom: deep === 'b' ? y('b') + 0.4 : undefined, sill: [s, s1]}];
    };
    const plain = (S: Side, s0: number, s1: number, top: number, height = 1.4, lights = 2): Win => ({h: hole(S, s0, s1, top - height, top), lights, sill: [s0, s1]});
    /** Brick up to `yb`, white panels above; the line steps up over a window that crosses it. */
    const front = (S: Side, y1: number, yb: number, wins: Win[], extra: Hole[] = [], y0 = 0) => {
      const holes = wins.map(w => w.h), L = S.f.len, up = holes.filter(h => h.y0 < yb && h.y1 > yb).map(h => [Math.max(0, h.t - h.w / 2 - 0.05), Math.min(L, h.t + h.w / 2 + 0.05), h.y1 + 0.13] as const).sort((x, y) => x[0] - y[0]);
      const line: P2[] = []; let t = 0;
      for (const [p, q, y] of up) { if (p > t + 0.02) line.push([t, yb], [p, yb]); line.push([Math.max(p, t), y], [q, y]); t = q; }
      if (t < L - 0.02) line.push([t, yb], [L, yb]);
      if (yb > y0) S.f.wall([[0, y0], [L, y0], ...[...line].reverse()], [...[...holes, ...extra].filter(h => h.y0 < yb)], C.brick, 0, 0.12);
      if (y1 > yb) S.f.wall([...line, [L, y1], [0, y1]], [...holes, ...extra].filter(h => h.y0 >= yb), C.panel, 0, 0.12);
      for (const w of wins) {
        S.f.glaze(w.h, {frame: C.white, glass: C.glass, depth: 0.1, lights: w.lights, transoms: w.transom ? [w.transom] : [], bar: 0.07, rail: true});
        box(S, w.sill[0] - 0.04, w.sill[1] + 0.04, w.h.y0 - 0.09, w.h.y0 + 0.035, -0.05, 0.08, C.metal); box(S, w.sill[0] - 0.04, w.sill[1] + 0.04, w.h.y1 - 0.035, w.h.y1 + 0.11, -0.05, 0.07, C.metal);
      }
      if (y1 > yb) solidBox(S.f, 0, L, y1 - 0.1, y1 + 0.03, -0.1, 0.05, C.metal);
    };
    const pipe = (S: Side, s: number, y1: number) => box(S, s - 0.05, s + 0.05, 0, y1, 0, 0.1, C.metal);
    /** Short dark air slots in the brick. */
    const slots = (S: Side, at: number[], ys: number[]) => { for (const s of at) for (const y of ys) box(S, s - 0.25, s + 0.25, y, y + 0.07, 0, 0.012, C.dark); };
    /** Glazed stairwell at the back of a recess, landing by landing, with its door at the foot when it has one. */
    const stair = (S: Side, y0: number, y1: number, door: boolean) => {
      const L = S.f.len, foot = door ? 2.75 : y0, h = opening(0.06, L - 0.06, foot + 0.06, y1 - 0.06), dr = hole(S, L * 0.38, L * 0.38 + 0.92, 0.12, 2.35);
      S.f.wall(rect(0, L, 0, y1), door ? [h, dr] : [h], door ? C.panel : C.brick, 0, 0.1);
      const n = Math.round((h.y1 - h.y0) / 1.22); S.f.glaze(h, {frame: C.white, glass: C.glass, depth: 0.08, lights: 3, transoms: Array.from({length: n - 1}, (_, k) => h.y0 + (h.y1 - h.y0) * (k + 1) / n), bar: 0.09, rail: true});
      if (door) { S.f.blind(dr, C.door, 0.08); box(S, 0, L, 2.5, 2.72, 0, 0.3, C.metal); }
    };
    /** Round roof over a stairwell, closed at the front. */
    const barrel = (S: Side, y: number, deep: number) => { const L = S.f.len, r = L * 0.42; S.f.prism([[L / 2 - r, y], [L / 2 + r, y], ...Array.from({length: 9}, (_, k): P2 => [L / 2 + r * Math.cos(Math.PI * k / 8), y + 0.25 + r * 0.95 * Math.sin(Math.PI * k / 8)])], -deep, 0.02, C.barrel); };

    // ==== End block: windows round its corners, a balcony on three storeys of the side street
    const a = mk([END, 0], [40.4, 0]), s = END - 40.4;
    front(a, 14.4, 13.6, [...HIGH.flatMap(y => [...split(a, 0.12, 1.53, 2.45, y, 'b'), ...split(a, 7.3, 8.24, s - 0.12, y, 'a')]), plain(a, 0.12, 3, 2.95, 1.42, 4), plain(a, 6.7, s - 0.12, 2.95, 1.42, 4)]);
    pipe(a, 4.6, 13.6); slots(a, [4.2, 5.2], [12.6, 9.9, 7.2, 4.5]);
    const e = mk([END, -12.4], [END, 0]), doors = HIGH.slice(1).map(y => hole(e, 5, 7.25, y - 2.45, y - 0.15));
    front(e, 14.4, 13.6, [...HIGH.flatMap(y => split(e, 0.12, 1.45, 2.4, y, 'b')), plain(e, 5, 7.25, HIGH[0], 1.4, 4), ...HIGH.map(y => plain(e, 11.05, 12.28, y)), plain(e, 11.05, 12.28, 2.95, 1.42), plain(e, 5, 7.25, 2.95, 1.42, 3)], [...doors, hole(e, 0.75, 2.05, 0.2, 2.75), hole(e, 2.45, 3.7, 0.2, 2.75)]);
    pipe(e, 4.75, 13.6); slots(e, [3.7], [12.4, 9.7, 7, 4.3]); box(e, 0, 3.85, 2.95, 3.1, 0, 0.35, C.metal);
    for (const [k, x] of [0.75, 2.45].entries()) {
      const L = k ? 1.25 : 1.3, w = hole(e, x, x + L, 0.2, 2.75); e.f.blind(w, C.panel, 0.11);
      if (m < 0 && !k) for (const j of [0, 1]) box(e, x + 0.1 + j * 0.58, x + 0.62 + j * 0.58, 1.3, 2.65, -0.11, -0.06, C.glass);
      else { box(e, x + 0.42, x + L - 0.06, 0.25, 2.3, -0.11, -0.06, C.door); box(e, x + 0.06, x + L - 0.06, 2.36, 2.68, -0.11, -0.06, C.glass); }
    }
    for (const w of doors) {
      e.f.glaze(w, {frame: C.white, glass: C.glass, depth: 0.1, lights: 3, transoms: [w.y1 - 0.42], bar: 0.08, rail: true});
      const [t0, t1] = e.q(4.65, 8), r = (t1 - t0) / 2, t = (t0 + t1) / 2, y = w.y0 - 0.02, arc = (g: T.BufferGeometry) => g.scale(1, 1, 0.68).translate(t, 0, 0);
      e.f.put(arc(new T.CylinderGeometry(r, r, 0.26, 14, 1, false, -Math.PI / 2, Math.PI).translate(0, y - 0.13, 0)), C.metal);
      e.f.put(arc(new T.TorusGeometry(r - 0.06, 0.035, 4, 14, Math.PI).rotateX(Math.PI / 2).translate(0, y + 1.02, 0)), C.rail); e.f.put(arc(new T.TorusGeometry(r - 0.06, 0.025, 3, 14, Math.PI).rotateX(Math.PI / 2).translate(0, y + 0.1, 0)), C.rail);
      for (let k = 0; k <= 22; k++) { const g = Math.PI * k / 22, x = t + (r - 0.06) * Math.cos(g), o = 0.03 + (r - 0.06) * 0.68 * Math.sin(g); solidBox(e.f, x - 0.014, x + 0.014, y + 0.1, y + 1.02, o - 0.014, o + 0.014, C.rail); }
    }
    lid(14.38, C.roof, [END, 0], [40.4, 0], [40.4, -12.4], [END, -12.4]);
    front(mk([40.4, 0], [40.4, -1.05]), 14.4, 13.6, HIGH.map(y => plain(mk([40.4, 0], [40.4, -1.05]), 0.1, 0.9, y, 1.4, 1)));
    front(mk([40.4, -1.05], [40.4, -12.4]), 14.4, 13.6, [], [], 10.3); const back = mk([40.4, -12.4], [END, -12.4]); front(back, 14.4, 13.6, [], [], 10.2);
    // ... and its wing along the side street
    const w = mk([END, -20.6], [END, -14.6]); front(w, 11.6, 10.9, SIDE.flatMap(y => split(w, 3.1, 4.4, 5.88, y, 'a'))); slots(w, [0.75], [9.6, 6.9, 4.2]);
    const r1 = mk([49.2, -14.6], [49.2, -12.4]); stair(r1, 1.55, 10.2, false); barrel(r1, 10.2, 3); lid(10.2, C.roof, [49.2, -14.6], [49.2, -12.4], [38.2, -12.4], [38.2, -14.6]);
    front(mk([END, -14.6], [49.2, -14.6]), 11.6, 10.9, SIDE.map(y => plain(mk([END, -14.6], [49.2, -14.6]), 0.1, 0.85, y, 1.4, 1))); front(mk([49.2, -12.4], [END, -12.4]), 10.5, 10.5, HIGH.slice(1).map(y => plain(mk([49.2, -12.4], [END, -12.4]), 0.15, 0.9, y - 0.7, 1.4, 1)));
    front(mk([49.2, -14.6], [38.2, -14.6]), 11.6, 10.9, [], [], 10.2); lid(11.58, C.roof, [END, -20.6], [END, -14.6], [38.2, -14.6], [38.2, -20.6]);
    front(mk([38.2, BACK], [38.2, -14.6]), 10.2, 10.2, []); const yard = mk([38.2, -14.6], [38.2, -20.6]); front(yard, 11.6, 10.9, SIDE.flatMap(y => [plain(yard, 0.6, 1.8, y), plain(yard, 3.2, 5, y, 1.4, 3)])); front(mk([38.2, -20.6], [END, -20.6]), 11.6, 10.9, []);

    // ==== First stairwell, low link and tall block towards the Haarlemmerweg
    const r2 = mk([40.4, -1.05], [38.2, -1.05]); stair(r2, 1.55, 10.3, false); barrel(r2, 10.3, 3); lid(10.3, C.roof, [40.4, -1.05], [38.2, -1.05], [38.2, BACK], [40.4, BACK]);
    const l = mk([38.2, 0], [30.6, 0]); front(mk([38.2, -1.05], [38.2, 0]), 11.6, 10.85, []); front(mk([38.2, BACK], [38.2, -1.05]), 11.6, 10.85, [], [], 10.3);
    front(l, 11.6, 10.85, [...LOW.flatMap(y => [plain(l, 0.12, 1.15, y), ...split(l, 2.7, 3.93, 5.2, y, 'b')]), plain(l, 2.7, 5.2, 2.95, 1.42, 4)], [hole(l, 0.15, 2.2, 0.15, 2.75)]);
    { const h = hole(l, 0.15, 2.2, 0.15, 2.75); l.f.blind(h, C.panel, 0.11); box(l, 0.75, 1.65, 0.2, 2.3, -0.11, -0.05, C.door); box(l, 0.22, 2.13, 2.36, 2.7, -0.11, -0.06, C.glass); box(l, 0.02, 2.35, 2.78, 2.93, 0, 0.45, C.metal); }
    pipe(l, 2.5, 10.85); slots(l, [2, 5.9], [9.9, 7.2, 4.5]); lid(11.58, C.roof, [38.2, 0], [30.6, 0], [30.6, BACK], [38.2, BACK]);
    const base = (S: Side, s0: number, s1: number) => {
      box(S, s0, s1, 0, 1.72, 0, 0.05, C.plinth);
      const n = Math.max(1, Math.round((s1 - s0) / 1.35)), p = (s1 - s0) / n; for (let k = 0; k < n; k++) { box(S, s0 + k * p + 0.12, s0 + (k + 1) * p - 0.12, 1.2, 1.58, 0.05, 0.1, k % 3 === 1 ? C.metal : C.glass); }
    };
    const t1 = mk([30.6, 0], [23.4, 0]); front(t1, 15.7, 10.85, [...FULL.flatMap(y => split(t1, 3.2, 5.2, 7.08, y, 'a')), plain(t1, 0.12, 1.35, 15.08), plain(t1, 5.4, 7.08, 15.08)]); base(t1, 0, 7.2); slots(t1, [0.8], [8.6, 5.9, 3.2]);
    const corner = (p: P2, q: P2) => { const S = mk(p, q); front(S, 15.7, p[0] > 23 ? 10.85 : 12.2, [...FULL, 15.08].map(y => plain(S, 0.12, 0.93, y, 1.4, 1))); };
    corner([23.4, 0], [23.4, -1.05]); corner([21.8, -1.05], [21.8, 0]);
    const r3 = mk([23.4, -1.05], [21.8, -1.05]); stair(r3, 2.75, 11.7, true); barrel(r3, 11.7, 3); lid(11.7, C.roof, [23.4, -1.05], [21.8, -1.05], [21.8, -7], [23.4, -7]);
    const top = mk([30.6, -12.4], [30.6, 0]); front(top, 15.7, 11.6, [plain(top, 11.1, 12.28, 15.08)], [], 11.6);
    front(mk([23.4, -1.05], [23.4, BACK]), 15.7, 10, [], [], 10); front(mk([21.8, BACK], [21.8, -1.05]), 15.7, 10, [], [], 10); lid(10, C.roof, [23.4, -7], [21.8, -7], [21.8, BACK], [23.4, BACK]); front(mk([23.4, -7], [21.8, -7]), 11.7, 10, [], [], 10);

    // ==== Middle: white corner piece, then brick under a steep dark roof
    const t2 = mk([21.8, 0], [16.1, 0]); front(t2, 15.7, 12.2, [...FULL.flatMap(y => split(t2, 0.12, 1.3, 2.52, y, 'b')), plain(t2, 0.12, 1.3, 15.08), plain(t2, 4.3, 5.55, 15.08)]); base(t2, 0, 5.7); pipe(t2, 5.6, 12.2); slots(t2, [5, 3.4], [11.3, 8.6, 5.9, 3.2]);
    const n = mk([16.1, 0], [0, 0]), well = hole(n, 5.07, 7, 0.02, 9.55);
    front(n, 12.8, 12.2, [...split(n, 1.3, 2.5, 3.7, FULL[0], 'b'), ...split(n, 6.3, 7.5, 8.7, FULL[0], 'a'), ...split(n, 11.7, 12.9, 14.2, FULL[0], 'a'), ...FULL.slice(1).flatMap(y => [...split(n, 2.5, 3.77, 4.93, y, 'a'), plain(n, 7.14, 8.65, y), ...split(n, 10.5, 11.8, 13.05, y, 'b')])], [well]);
    n.f.rim(rect(well.t - well.w / 2, well.t + well.w / 2, well.y0, well.y1), -1, -0.12, C.brick, true);
    stair(mk([16.1 - 5.07, -1], [16.1 - 7, -1]), 2.75, 9.55, true); base(n, 0, 5.02); base(n, 7.05, 16.1); pipe(n, 15.7, 12.2); slots(n, [0.55, 5.5, 9.7, 14.9], [11.3]); slots(n, [0.55, 9.7, 14.9], [8.6, 5.9, 3.2]);
    mk([16.1, -2.6], [0, -2.6]).f.patch(0, 16.1, 12.8, 15.7, 0, C.panel); lid(12.8, C.metal, [16.1, 0], [0, 0], [0, -2.6], [16.1, -2.6]);
    sheet([[...P([16.1, 0.12]), 12.8], [...P([0, 0.12]), 12.8], [...P([0, -2.6]), 15.7], [...P([16.1, -2.6]), 15.7]] as [number, number, number][], C.roof, 0.12);
    for (const x of [13.4, 12.2, 8.7, 7.5, 3.4, 2.2]) { const g = (p: number, k: number): [number, number, number] => [...P([p, 0.12 - 2.72 * k + 0.05]), 12.8 + 2.9 * k + 0.07]; sheet([g(x, 0.12), g(x - 0.95, 0.12), g(x - 0.95, 0.42), g(x, 0.42)], C.glass, 0.05); }
    const step = mk([16.1, -2.6], [16.1, 0]); step.f.face((m > 0 ? [[0, 15.7], [2.6, 12.8], [2.6, 15.7]] : [[0, 12.8], [2.6, 15.7], [0, 15.7]]) as P2[], [], 0, C.panel);

    // ==== Yard side: brick with balconies up to a terrace, white storeys set back above it
    const TER = -11.2, floors = [9.85, 7.1, 4.35], balcony = (S: Side, x0: number, x1: number) => floors.map(y => ({y, h: hole(S, x0 + 0.25, x1 - 0.25, y - 2.15, y)}));
    const rear = (d0: number, d1: number, bal: [number, number][], wins: [number, number][], ground = true) => {
      const S = mk([d0, BACK], [d1, BACK]), z = (d: number) => d - d0, doorsets = bal.flatMap(([p, q]) => balcony(S, z(p), z(q)));
      front(S, 10, 10, wins.flatMap(([p, q]) => [...floors, ...(ground ? [1.62] : [])].filter(y => y > 2).map(y => plain(S, z(p), z(q), y))), doorsets.map(g => g.h));
      for (const g of doorsets) S.f.glaze(g.h, {frame: C.white, glass: C.glass, depth: 0.1, lights: 4, transoms: [g.y - 0.4], bar: 0.08, rail: true});
      for (const [p, q] of bal) for (const y of floors) {
        const lo = y - 2.2; const [t0, t1] = S.q(z(p), z(q)); solidBox(S.f, t0, t1, lo - 0.18, lo, 0, 1.3, C.metal);
        for (const h of [0.1, 1]) { solidBox(S.f, t0, t1, lo + h, lo + h + 0.05, 1.22, 1.27, C.rail); for (const t of [t0, t1 - 0.05]) solidBox(S.f, t, t + 0.05, lo + h, lo + h + 0.05, 0.01, 1.22, C.rail); }
        for (let k = 0; k <= 12; k++) { const t = t0 + 0.02 + (t1 - t0 - 0.04) * k / 12; solidBox(S.f, t - 0.014, t + 0.014, lo + 0.1, lo + 1, 1.23, 1.26, C.rail); }
      }
      solidBox(S.f, 0, S.f.len, 9.96, 10.12, -0.05, 0.12, C.metal); for (const h of [0.5, 1]) solidBox(S.f, 0, S.f.len, 10.1 + h, 10.15 + h, -0.02, 0.05, C.rail);
      for (let k = 0; k <= Math.floor(S.f.len / 2.4); k++) solidBox(S.f, k * 2.4 + 0.02, k * 2.4 + 0.07, 10.05, 11.12, -0.01, 0.04, C.rail);
    };
    const set = (d0: number, d1: number, y1: number, log: [number, number][], wins: [number, number][]) => {
      const S = mk([d0, TER], [d1, TER]), z = (d: number) => d - d0, hs = log.map(([p, q]) => hole(S, z(p), z(q), 10.15, 12.1));
      front(S, y1, 10, y1 > 13 ? wins.map(([p, q]) => plain(S, z(p), z(q), 14.75, 1.1)) : [], hs, 10); for (const h of hs) S.f.glaze(h, {frame: C.white, glass: C.glass, depth: 0.1, lights: 5, transoms: [], bar: 0.09, rail: true});
      lid(10, C.metal, [d0, TER], [d1, TER], [d1, BACK], [d0, BACK]);
    };
    rear(0, 21.8, [[0, 2.4], [14.9, 18.4]], [[5.8, 6.9], [9.4, 10.6], [18.8, 20], [21, 21.65]]); rear(23.4, 30.6, [], [[24.2, 25.4], [27.8, 29]]); rear(30.6, 38.2, [[31.4, 34.6]], [[35.2, 36.4]]);
    set(0, 21.8, 15.7, [[1.6, 8.2], [12, 18.6]], [[1, 1.9], [4.4, 5.3], [6, 6.9], [13, 14], [17, 18]]); set(23.4, 30.6, 15.7, [[24.6, 29.4]], [[24.8, 25.8], [28, 29]]);
    rear(21.8, 23.4, [], []); const low = mk([30.6, BACK], [38.2, BACK]); front(low, 11.6, 10.85, [], [], 10.1);
    lid(15.68, C.roof, [30.6, 0], [23.4, 0], [23.4, TER], [30.6, TER]); lid(15.68, C.roof, [21.8, 0], [16.1, 0], [16.1, -2.6], [0, -2.6], [0, TER], [21.8, TER]);
  }
}
