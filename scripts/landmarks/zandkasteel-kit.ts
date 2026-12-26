import type {BuildingTools} from './cultural-builders';
import {opening, outline, rect, solidBox, strokeLetters, type Col, type Front, type Hole, type P2} from './masonry-front-kit';
import {hallKit} from './plain-hall-kit';

/**
 * Het Zandkasteel, the former head office of a bank in Amsterdam Zuidoost (Alberts and Van Huut, 1987): ten brick towers that are one design, turned
 * and set down in a chain, each with a flared nose under a glazed hood, two wings, gables along both sides and stacked bay windows. This file holds that one tower and
 * what stands between the towers: stair towers, bridges, sloping copper roofs and the brick deck with the gardens.
 *
 * Measured on the national height scan (the ten towers laid over each other) and on panoramas of 1 September 2025 laid flat. Axes: `u` east and `v` north of
 * RD 125000, 480000; y = 0 is the square on the north side, 2.8 m below NAP. A tower has its own axes: from the nose along the middle, and to the left of that.
 */
export const C = {brick: 'brick', foot: 'greyBrick', band: 'sandstone', frame: 'white', glass: 'glass', copper: 'copper', roof: 'slate', louvre: 'blue', gate: 'bronze', garden: 'pink'} as const;
export const NAP = 2.8, STOREY = 3.55;
export const DECK = 5.5;
/** Outline of a tower, anticlockwise: nose a, b; side; wing c, d, e; back f, g, h and the same mirrored. */
const A: P2 = [-9.1, 4.8], B: P2 = [-9.1, -4.8], RIGHT: P2[] = [[10.2, -10.2], [12.3, -16.9], [20.6, -16.9], [22.4, -8.4], [24.7, -7]], LEFT = RIGHT.map(([u, v]): P2 => [u, -v]).reverse();
const OUTLINE: P2[] = [A, B, ...RIGHT, [25.5, 0], ...LEFT];

export interface TowerSpec {
  /** Where the middle of the nose stands, and which way (degrees, anticlockwise from east) the body lies. */
  nose: P2; turn: number;
  /** Height of the flat roof above NAP. */
  roof: number;
  /** Lowest y at which the wall shows: over the whole tower, or on its left or right side. */
  low?: number; left?: number; right?: number;
  /** A glazed arch at the foot of the nose, or of the left or right wing. */
  arches?: ('nose' | 'left' | 'right')[];
  chimney?: boolean;
  /** Sides with tall windows over doors at street level. */
  street?: ('left' | 'right')[];
  /** The left side stands on the square: arched doors under arched windows (panoramas of 31 January 2020). */
  square?: boolean;
  /** Red glazed entrance in the outer flank of the left wing. */
  entrance?: boolean;
  /** Letters over the arch of the left wing. */
  name?: string;
}
/** Middle of the tall chimney, at the outer corner of the left wing. */
const STACK: P2 = [20.1, 18.6];
/** An opening with its own frame colour, and a door instead of glass if `shut`. */
interface Opening extends Hole {frame?: Col; shut?: boolean; lights?: number; bars?: number[]}
export interface Solid {ring: P2[]; top: number; /** Underside, for a bridge. */ foot?: number}

const inside = ([x, y]: P2, r: P2[]) => { let hit = false; r.forEach(([a, b], i) => { const [c, d] = r[(i + 1) % r.length]; if (b > y !== d > y && x < a + (c - a) * (y - b) / (d - b)) hit = !hit; }); return hit; };
const ccw = (r: P2[]) => r.reduce((s, [x, y], i) => { const [p, q] = r[(i + 1) % r.length]; return s + x * q - p * y; }, 0) > 0 ? r : [...r].reverse();
const place = (s: TowerSpec) => { const d = s.turn * Math.PI / 180; return ([u, v]: P2): P2 => [s.nose[0] + u * Math.cos(d) - v * Math.sin(d), s.nose[1] + u * Math.sin(d) + v * Math.cos(d)]; };
/** Windows above the ground floor are drawn lighter: a flat frame just inside the wall face, glass behind it and one bar in a wide window. */
const plainOne = (h: Hole) => h.y0 > 7.5;
export const simple = (f: Front, h: Hole, frame: Col, glass: Col = C.glass) => { const l = h.t - h.w / 2, q = h.t + h.w / 2, g = 0.09; f.patch(l, q, h.y0, h.y1, -0.055, glass); f.face(outline(h), [rect(l + g, q - g, h.y0 + g, h.y1 - g)], -0.01, frame); f.quad([l, h.y0, -0.01], [q, h.y0, -0.01], [q, h.y0, -0.055], [l, h.y0, -0.055], frame); if (h.w > 1.4) f.patch(h.t - 0.05, h.t + 0.05, h.y0 + g, h.y1 - g, -0.01, frame); };
/** A band on a wall without its two short ends. */
export const ledge = (f: Front, t0: number, t1: number, y0: number, y1: number, o: number, c: Col) => { f.quad([t0, y0, o], [t1, y0, o], [t1, y1, o], [t0, y1, o], c); f.quad([t0, y1, o], [t1, y1, o], [t1, y1, 0], [t0, y1, 0], c); f.quad([t0, y0, 0], [t1, y0, 0], [t1, y0, o], [t0, y0, o], c); };
export const towerSolids = (s: TowerSpec): Solid[] => [{ring: OUTLINE.map(place(s)), top: s.roof + NAP}, ...(s.chimney ? [{ring: Array.from({length: 8}, (_, i) => place(s)([STACK[0] + 2.6 * Math.cos(i * Math.PI / 4), STACK[1] + 2.6 * Math.sin(i * Math.PI / 4)])), top: 45}] : [])];
/** A point of a roof edge with its height above NAP. */
export type Eave = [P2, number];
export type Apron = [pairs: [P2, P2][], lo: number, hi: number, from?: number];
export const apronSolid = ([pairs, , hi]: Apron): Solid => ({ring: [...pairs.map(p => p[0]), ...pairs.map(p => p[1]).reverse()], top: hi + NAP - 0.2});

/** `solids` are all volumes that stand against each other: a window that would look into one of them is left out. */
export function zandkasteelKit(tools: BuildingTools, anchorRD: readonly number[], solids: Solid[]) {
  const k = hallKit(tools, anchorRD, [125000, 480000], 0, C.brick), {wall, tri, sheet, cut, pane, plain, flat} = k;
  type V3 = [number, number, number];

  /** Is the wall from p to q free of the other volumes round this opening, and a metre out from it? */
  const free = (p: P2, q: P2, h: Hole) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), x = (q[0] - p[0]) / l, z = (q[1] - p[1]) / l; return [-1, 0, 1].every(s => [0.06, 0.5, 1].every(o => { const t = h.t + s * (h.w / 2 + 0.3), at: P2 = [p[0] + x * t + z * o, p[1] + z * t - x * o]; return !solids.some(v => h.y0 < v.top + 0.3 && h.y1 > (v.foot ?? 0) && inside(at, v.ring)); })); };
  const window = (f: Front, h: Opening) => {
    if (h.frame) { pane(f, h, {frame: h.frame, glass: h.shut ? h.frame : C.glass, depth: 0.16, lights: h.lights ?? 2, transoms: h.bars ?? [], bar: 0.08}); return; }
    if (!plainOne(h)) pane(f, h, {frame: C.frame, glass: C.glass, depth: 0.16, lights: h.w > 1.4 ? 2 : 1, transoms: h.y1 - h.y0 > 1.8 ? [h.y1 - 0.65] : [], bar: 0.09});
    else simple(f, h, C.frame);
  };
  /** Wall from p to q up to `top` with the openings in it, and light lintels over the groups of windows. */
  const front = (p: P2, q: P2, y0: number, top: number, holes: Opening[], lintels = true) => {
    const f = wall(p, q), ok = holes.filter(h => free(p, q, h)); f.face(rect(0, f.len, y0, top), ok.map(h => outline(h)), 0, C.brick); ok.filter(h => !plainOne(h)).forEach(h => f.rim(outline(h), -0.18, 0, C.brick, true)); ok.forEach(h => window(f, h));
    const rows = new Map<string, Hole[]>(); ok.filter(h => !h.rise).forEach(h => { const id = h.y1.toFixed(2), r = rows.get(id) ?? []; r.push(h); rows.set(id, r); });
    if (lintels) for (const r of rows.values()) { let g: Hole[] = []; const put = () => { if (g.length) ledge(f, Math.max(0.02, g[0].t - g[0].w / 2 - 0.22), Math.min(f.len - 0.02, g[g.length - 1].t + g[g.length - 1].w / 2 + 0.22), g[0].y1 + 0.03, g[0].y1 + 0.38, 0.07, C.band); g = []; }; r.sort((a, b) => a.t - b.t).forEach(h => { const last = g[g.length - 1]; if (last && h.t - h.w / 2 - last.t - last.w / 2 > 1) put(); g.push(h); }); put(); }
    return f;
  };
  /** Raised edge of a roof: the wall above `y`, 0.3 m thick, with a light coping along its top line. */
  const parapet = (p: P2, q: P2, y: number, top: P2[], holes: Hole[] = [], thick = 0.3) => {
    const f = wall(p, q), n = top.length, ring: P2[] = [[0, y], [f.len, y], ...[...top].reverse()]; if (holes.length) { f.slab(ring, -thick, 0, C.brick, holes.map(h => [[h.t - h.w / 2, h.y0], [h.t + h.w / 2, h.y0], [h.t + h.w / 2, h.y1 - 0.4], [h.t + h.w / 4, h.y1], [h.t - h.w / 4, h.y1], [h.t - h.w / 2, h.y1 - 0.4]])); const g = wall(q, p), m = ([t, h]: P2): P2 => [f.len - t, h]; g.face(ring.map(m).reverse(), holes.map(h => rect(f.len - h.t - h.w / 2, f.len - h.t + h.w / 2, h.y0, h.y1)), thick, C.brick); } else f.prism(ring, -thick, 0, C.brick);
    for (let i = 1; i < n; i++) { const [a, b] = [top[i - 1], top[i]]; f.prism([[a[0], a[1] - 0.16], [b[0], b[1] - 0.16], [b[0], b[1] + 0.1], [a[0], a[1] + 0.1]], -thick - 0.05, 0.08, C.band); }
  };

  /** Brick thickened towards the ground round the corner of a wall: `l` before the corner, `r` after it, leaning out `out` metres at the bottom. */
  const batter = (p: P2, c: P2, q: P2, l: number, r: number, high: number, out: number, y0 = 0) => {
    const un = (a: P2, b: P2): P2 => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; }, e1 = un(p, c), e2 = un(c, q), n1: P2 = [e1[1], -e1[0]], n2: P2 = [e2[1], -e2[0]], dot = n1[0] * n2[0] + n1[1] * n2[1];
    const w0: P2 = [c[0] - e1[0] * l, c[1] - e1[1] * l], w2: P2 = [c[0] + e2[0] * r, c[1] + e2[1] * r], o = (a: P2, n: P2, d = out): P2 => [a[0] + n[0] * d, a[1] + n[1] * d], mid: P2 = [c[0] + (n1[0] + n2[0]) * out / (1 + dot), c[1] + (n1[1] + n2[1]) * out / (1 + dot)], top = (a: P2, n: P2): V3 => [...o(a, n, 0.06), high], b0: V3 = [...o(w0, n1), y0], b1: V3 = [...mid, y0], b2: V3 = [...o(w2, n2), y0], t0 = top(w0, n1), t1: V3 = [c[0] + (mid[0] - c[0]) * 0.06 / out, c[1] + (mid[1] - c[1]) * 0.06 / out, high], t2 = top(w2, n2);
    for (const [a, b, c2, d] of [[b0, b1, t1, t0], [b1, b2, t2, t1]]) { tri([a, b, c2], C.brick); tri([a, c2, d], C.brick); }
    const i0: V3 = [...o(w0, n1, -0.02), y0], j0: V3 = [...o(w0, n1, -0.02), high], i2: V3 = [...o(w2, n2, -0.02), y0], j2: V3 = [...o(w2, n2, -0.02), high]; tri([i0, b0, t0], C.brick); tri([i0, t0, j0], C.brick); tri([b2, i2, j2], C.brick); tri([b2, j2, t2], C.brick); tri([j0, t0, t1], C.brick); tri([j2, t1, t2], C.brick); tri([j0, t1, j2], C.brick);
  };

  function tower(s: TowerSpec) {
    const w = place(s), R = s.roof + NAP, low = s.low ?? 0, sill = (n: number, tall: number) => R - 1.8 - tall - n * STOREY, storeys = (from: number) => Array.from({length: 9}, (_, n) => n).filter(n => sill(n, 1.9) > from + 0.6);
    const holes = (at: number[][], from: number, y0 = from) => storeys(y0).flatMap(n => at.map(([a, b]) => opening(a, b, sill(n, 1.9), R - 1.8 - n * STOREY)));
    const slope = (pts: P2[], y: (u: number, v: number) => number, c: Col, keep: number[] = []) => { const q = pts.map(w), back = (x: number, z: number) => { const i = q.findIndex(p => Math.hypot(p[0] - x, p[1] - z) < 1e-6); return y(...pts[i]); }; sheet(q, back, c, keep); };

    // ---- Nose: one window to a storey, wider lower down; the blue louvres; the horns at the corners
    const a = w(A), b = w(B), arch = s.arches?.includes('nose'), noseLow = arch ? 5.4 : low, N = 9.6, m = N / 2, nose = storeys(noseLow).map(n => { const half = n < 2 ? 0.8 : n < 5 ? 1.1 : 1.6; return opening(m - half, m + half, sill(n, n > 4 ? 2.4 : 1.9), R - 1.8 - n * STOREY); });
    const entry: Hole = {t: m, w: 5.4, y0: 0.12, y1: 4.1, rise: 0.9, seg: 4}, f = front(a, b, 0, R, arch ? [...nose, entry] : nose);
    if (arch) f.surround(entry, C.band, 0.4, 0.1);
    solidBox(f, m - 2.7, m + 2.7, R - 1.42, R + 0.1, -0.1, 0.05, C.louvre); for (let y = R - 1.3; y < R; y += 0.36) solidBox(f, m - 2.6, m + 2.6, y, y + 0.12, 0.02, 0.12, C.louvre);
    for (const [t0, t1] of [[0, 1.15], [N - 1.15, N]]) { solidBox(f, t0, t1, R - 0.02, R + 1.5, -1.1, 0.03, C.brick); solidBox(f, t0 - 0.06, t1 + 0.06, R + 1.5, R + 1.72, -1.16, 0.09, C.band); }
    for (const sgn of [-1, 1]) f.prism([[m + sgn * 2.7, R - 1.5], [m + sgn * 3.6, R - 0.4], [m + sgn * 3.6, R + 0.1], [m + sgn * 2.7, R + 0.1]], -0.05, 0.07, C.band);

    // ---- The two sides, drawn from the wing to the nose on the left and the other way on the right
    const SIDE = [[0.45, 1.25], [2.4, 3.3], [3.9, 4.9], [5.6, 6.4], [12.7, 13.5], [14, 14.9], [15.7, 16.5]], TOP3 = [[7.6, 8.4], [9, 10.1], [10.6, 11.4]], L = 20.05;
    const crest: P2[] = [[0, R + 2.6], [4.7, R + 1], [7.5, R + 1], [14.7, R + 4.8], [L, R + 1.2]];
    const flip = (h: Opening): Opening => ({...h, t: L - h.t});
    for (const left of [true, false]) {
      const from = (left ? s.left : s.right) ?? low, c = w([10.2, left ? 10.2 : -10.2]), n = left ? a : b, shop = s.street?.includes(left ? 'left' : 'right'), square = left && s.square, [p, q] = left ? [c, n] : [n, c], turned = (h: Opening) => left ? h : flip(h);
      const base: Opening[] = shop ? [opening(2.5, 5, 5, 7.8), opening(12.9, 15.5, 5, 7.8), {...opening(13.2, 15.2, 0.12, 2.8), frame: C.gate, shut: true}, {...opening(2.5, 5, 0.9, 3.2), frame: C.gate, bars: [2.4]}, {...opening(16.6, 18, 0.12, 2.8), frame: C.gate, shut: true}] : square ? [{t: 1.8, w: 1, y0: 0.12, y1: 3}, {t: 4.6, w: 3.2, y0: 0.12, y1: 3.6, rise: 0.8, seg: 4}, opening(3.3, 5.9, 5, 7.7), {t: 14.3, w: 2.8, y0: 0.12, y1: 3.6, rise: 0.7, seg: 4}, opening(13, 15.6, 5, 7.7)] : [], all = [...base, ...holes(SIDE, shop || square ? 9 : from), ...TOP3.map(([t0, t1]) => opening(t0, t1, R - 3.7, R - 1.8))].map(turned); front(p, q, 0, R, all);
      const eye = turned(opening(13, 13.8, R + 0.5, R + 1.8)); parapet(p, q, R, left ? crest : crest.map(([t, y]): P2 => [L - t, y]).reverse(), []); const g = wall(p, q); solidBox(g, eye.t - 0.4, eye.t + 0.4, eye.y0, eye.y1, -0.02, 0.05, C.frame); g.patch(eye.t - 0.3, eye.t + 0.3, eye.y0 + 0.1, eye.y1 - 0.1, 0.1, C.glass);
      // the stacked bay window under its slanting cap
      const top = R - 4.1, foot = Math.max(from + 0.02, sill(Math.max(0, storeys(from + 2).length - 1), 1.9) - 0.7); if (top - foot > 2) { const pt = (t: number, o: number): P2 => { const [x, z] = g.at(left ? t : L - t, o), [ox, oz] = k.at(0, 0); return [x - ox, oz - z]; }, r: P2[] = [pt(7.9, -0.02), pt(8.6, 1.35), pt(11.2, 1.35), pt(11.9, -0.02)], e = left ? r : [...r].reverse(); for (let i = 0; i < 3; i++) front(e[i], e[i + 1], foot, top, i === 1 ? storeys(from).filter(n2 => n2 > 0 && sill(n2, 1.9) > foot + 0.2).map(n2 => opening(0.7, 1.9, sill(n2, 1.9), R - 1.8 - n2 * STOREY - 0.2)) : [], false); const cap = (x: number, z: number) => { const i = r.findIndex(v => Math.hypot(v[0] - x, v[1] - z) < 1e-6); return (i === 0 || i === 3 ? R - 3.65 : top) + 0.07; }; sheet(r, cap, C.band, [0, 1, 2]); tri([[...e[0], top], [...e[1], top], [...e[0], R - 3.65]], C.brick); tri([[...e[2], top], [...e[3], top], [...e[3], R - 3.65]], C.brick); sheet(r, () => foot, C.band, [0, 1, 2], 0.3); }
      // wing: inner flank, end, outer flank, and the back up to the middle
      const at = ([u, v]: P2) => w([u, left ? v : -v]), [d, e2, f2, g2, h] = [[12.3, 16.9], [20.6, 16.9], [22.4, 8.4], [24.7, 7], [25.5, 0]].map(v => at(v as P2)), run = (x: P2, y: P2, hs: number[][], rise: P2, extra: Opening[] = [], eyes: Hole[] = []) => { const [i, j] = left ? [y, x] : [x, y], len = Math.hypot(i[0] - j[0], i[1] - j[1]), turn2 = (o: Opening) => left ? {...o, t: len - o.t} : o; const fr = front(i, j, 0, R, [...holes(hs, extra.length > 1 ? 9 : extra.length ? 6 : from), ...extra].map(turn2)); parapet(i, j, R, [[0, R + rise[left ? 1 : 0]], [len, R + rise[left ? 0 : 1]]], eyes.map(turn2)); return fr; };
      const smoke = s.chimney && left; run(c, d, [[1.1, 1.9], [2.6, 3.4], [4.1, 4.9]], smoke ? [2.6, 5] : [2.6, 3.9]);
      const gate = s.arches?.includes(left ? 'left' : 'right'), door: Hole = {t: 4.15, w: 4.4, y0: 0.12, y1: 3.4, rise: 0.8, seg: 4}, end = run(d, e2, s.roof > 20 ? [[1.2, 2], [2.7, 3.5], [5, 5.8], [6.5, 7.3]] : [[2.4, 3.3], [4.6, 5.5]], smoke ? [5, 8.6] : [3.9, 3.9], gate ? [door, opening(2.8, 5.5, 5.6, 8.3)] : [], smoke ? [opening(2, 2.9, R + 1.2, R + 3), opening(4.2, 5.2, R + 1.6, R + 4)] : []); if (gate) end.surround({...door, t: 4.15}, C.band, 0.35, 0.1); if (left && s.name) strokeLetters(end, s.name, 4.15, 4.35, 0.1, 0.42, C.band, 7.8, 0.1, 0.14);
      if (!smoke) { solidBox(end, 3.65, 4.65, R + 0.7, R + 2.5, -0.02, 0.05, C.frame); end.patch(3.76, 4.54, R + 0.81, R + 2.39, 0.1, C.glass); }
      run(e2, f2, [[1.4, 2.2], [3, 3.8], [5.2, 6], [6.6, 7.4]], smoke ? [5, 1.2] : [3.9, 1.2], left && s.entrance ? [{...opening(2, 6.8, 0.12, 5), frame: C.gate, lights: 4, bars: [2.5, 3.8]}] : []); run(f2, g2, [], [1.2, 1.2]); run(g2, h, [[1.2, 2], [2.8, 3.6], [4.6, 5.4]], [1.2, 1.2]);
      // the feet of nose and wing lean out
      const skirt = Math.min(R - 6, Math.max(low + 5, 10.5)); const heel = shop ? 1.8 : 3.1; if (left) batter(c, a, b, heel, 1.9, skirt, 1.7); else batter(a, b, c, 1.9, heel, skirt, 1.7);
      if (left) batter(e2, d, c, 1.1, 1, 7.5 + low / 2, 0.8); else batter(c, d, e2, 1, 1.1, 7.5 + low / 2, 0.8);
    }

    // ---- Roofs: the flat one, the hood over the nose with its glass, the spine behind it and the skylight
    flat(OUTLINE.map(w), R + 0.095, 0.06, C.roof, C.roof, OUTLINE.map((_, i) => i));
    const top: P2 = [-2, 0], P = (v: number): P2 => [-3.9, v * 6.1], Q = (v: number): P2 => [1, v * 7.4], S = (v: number): P2 => [1, v * 2.3], hood = (u: number, v: number) => u < -8 ? R + 0.15 : u < -3 ? R + 4.75 : u < 0 ? R + 7.5 : Math.abs(v) > 5 ? R + 2.3 : R + 5.9;
    slope([[-9, 4.7], [-9, -4.7], top], hood, C.copper, [0]); for (const v of [-1, 1]) { slope([[-9, v * 4.7], top, P(v)], hood, C.copper); slope([P(v), top, Q(v)], hood, C.copper); slope([Q(v), top, S(v)], hood, C.copper, []); }
    slope([top, S(1), S(-1)], hood, C.copper);
    { const q = (u: number, v: number, up = 0.1): V3 => [...w([u, v]), R + 0.15 + (u + 9) / 7 * 7.35 + up]; const g: V3[] = [q(-8.4, 2.9), q(-8.4, -2.9), q(-3.2, -0.5), q(-3.2, 0.5)]; tri([g[0], g[1], g[2]], C.glass); tri([g[0], g[2], g[3]], C.glass); g.forEach((e, i) => { const n = g[(i + 1) % 4], d: V3 = [e[0], e[1], e[2] - 0.14], z: V3 = [n[0], n[1], n[2] - 0.14]; tri([d, z, n], C.frame); tri([d, n, e], C.frame); }); for (const v of [-1.1, 0, 1.1]) { const x = (u: number, o: number): V3 => q(u, v * (u < -5 ? 1 : 0.3) + o, 0.16); tri([x(-8.4, 0.05), x(-8.4, -0.05), x(-3.2, -0.05)], C.frame); tri([x(-8.4, 0.05), x(-3.2, -0.05), x(-3.2, 0.05)], C.frame); } }
    const y = (v: P2, z: number): V3 => [...w(v), z], face = (p: V3[], c: Col) => { for (let i = 1; i + 1 < p.length; i++) tri([p[0], p[i], p[i + 1]], c); };
    face([y(Q(-1), R), y(Q(1), R), y(Q(1), R + 2.3), y(S(1), R + 5.9), y(S(-1), R + 5.9), y(Q(-1), R + 2.3)], C.brick);
    const spine = (u0: number, u1: number, y0: number, y1: number, c: Col) => { slope([[u0, -2.3], [u1, -2.3], [u1, 2.3], [u0, 2.3]], u => u < (u0 + u1) / 2 ? y0 : y1, c, []); face([y([u0, -2.3], R), y([u1, -2.3], R), y([u1, -2.3], y1), y([u0, -2.3], y0)], C.brick); face([y([u1, 2.3], R), y([u0, 2.3], R), y([u0, 2.3], y0), y([u1, 2.3], y1)], C.brick); };
    spine(1, 6.5, R + 5.9, R + 2, C.copper); spine(6.5, 12, R + 2, R + 6.2, C.glass); spine(12, 16.5, R + 6.2, R + 2.8, C.glass); face([y([16.5, -2.3], R), y([16.5, 2.3], R), y([16.5, 2.3], R + 2.8), y([16.5, -2.3], R + 2.8)], C.brick);
    for (const [u0, u1, y0, y1] of [[6.5, 12, R + 2, R + 6.2], [12, 16.5, R + 6.2, R + 2.8]]) for (const v of [-2.25, -1.15, 0, 1.15, 2.25]) { const x = (u: number, o: number, z: number): V3 => y([u, v + o], z + 0.06); tri([x(u0, -0.06, y0), x(u1, -0.06, y1), x(u1, 0.06, y1)], C.frame); tri([x(u0, -0.06, y0), x(u1, 0.06, y1), x(u0, 0.06, y0)], C.frame); }
    if (s.chimney) { const c0 = STACK, at = (r: number, z: number) => Array.from({length: 8}, (_, i): V3 => { const g = (i + 0.5) * Math.PI / 4; return [...w([c0[0] + r * Math.cos(g), c0[1] + r * Math.sin(g)]), z]; }); const rings = [at(2.7, 0), at(2.1, 14), at(1.75, 34), at(1.55, 44.2)]; for (let j = 1; j < rings.length; j++) rings[j].forEach((_, i) => { const n = (i + 1) % 8; face([rings[j - 1][i], rings[j - 1][n], rings[j][n], rings[j][i]], C.brick); }); const lip = [at(1.75, 44.2), at(1.75, 45.1)]; lip[0].forEach((_, i) => { const n = (i + 1) % 8; face([lip[0][i], lip[0][n], lip[1][n], lip[1][i]], C.band); }); face(lip[1], C.band); face([...lip[0]].reverse(), C.band); }
  }

  /** Stair tower or other lean brick volume under a copper roof that runs up from `lo` to one point at `hi` (both above NAP). Narrow windows where it is free. */
  const stair = (ring: P2[], lo: number, hi: number, from = DECK) => {
    const r = ccw(ring), y = lo + NAP, mid: P2 = [r.reduce((a, p) => a + p[0], 0) / r.length, r.reduce((a, p) => a + p[1], 0) / r.length];
    r.forEach((p, i) => { const q = r[(i + 1) % r.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]); front(p, q, 0, y, len > 3 ? Array.from({length: 8}, (_, n) => y - 2.2 - n * STOREY).filter(t => t - 1.6 > from).map(t => opening(len / 2 - 0.35, len / 2 + 0.35, t - 1.4, t)) : []); parapet(p, q, y, [[0, y + 0.35], [len, y + 0.35]], [], 0.2); });
    r.forEach((p, i) => { const q = r[(i + 1) % r.length]; tri([[...p, y + 0.1], [...q, y + 0.1], [...mid, hi + NAP + 0.4]], C.copper); });
  };
  /** Office wing between two towers: rows of windows [bottom, top] at a steady pace; `under` is its underside where a street runs below. */
  const link = (ring: P2[], roof: number, rows: P2[], under = 0) => {
    const r = ccw(ring), y = roof + NAP; r.forEach((p, i) => { const q = r[(i + 1) % r.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.floor((len - 1) / 1.45); front(p, q, under, y, len > 5 ? rows.flatMap(([y0, y1]) => Array.from({length: n}, (_, j) => opening((len - n * 1.45) / 2 + j * 1.45 + 0.28, (len - n * 1.45) / 2 + j * 1.45 + 1.17, y0, y1))) : []); parapet(p, q, y, [[0, y + 0.5], [len, y + 0.5]]); });
    flat(r, y + 0.095, 0.06, C.roof, C.roof, r.map((_, i) => i)); if (under) sheet(r, () => under + 0.06, C.band, []);
  };
  /** Low rooms round the foot of a tower under a sloping copper roof: pairs of an outer point (roof at `lo`) and a point on the tower (roof at `hi`), heights above NAP. */
  const apron = ([pairs, lo, hi, from = DECK]: Apron) => {
    const y0 = lo + NAP, y1 = hi + NAP; for (let i = 1; i < pairs.length; i++) { const [[p, a], [q, b]] = [pairs[i - 1], pairs[i]], f = wall(p, q), n = Math.floor(f.len / 2.6);
      const hs = y0 - from > 1.9 ? Array.from({length: n}, (_, j) => opening((f.len - n * 2.6) / 2 + j * 2.6 + 0.3, (f.len - n * 2.6) / 2 + j * 2.6 + 2.3, from + 0.75, y0 - 0.55)).filter(h => free(p, q, h)) : []; const under = (x: P2, z: P2) => { const l = Math.hypot(x[0] - z[0], x[1] - z[1]); return y0 - 0.1 + (y1 - y0 + 0.1) * 0.5 / (l + 0.5) - 0.27; }; cut(f, [[0, 0], [f.len, 0], [f.len, under(q, b)], [0, under(p, a)]], hs, C.brick, 0.18); hs.forEach(h => pane(f, h, {frame: C.frame, glass: C.glass, depth: 0.16, lights: 2, bar: 0.09}));
      const o = 0.5, d = (x: P2, z: P2): P2 => { const l = Math.hypot(x[0] - z[0], x[1] - z[1]); return [x[0] + (x[0] - z[0]) / l * o, x[1] + (x[1] - z[1]) / l * o]; }, P0 = d(p, a), Q0 = d(q, b), e = y0 - 0.1; const h = (x: number, z: number) => [P0, Q0].some(v => Math.hypot(v[0] - x, v[1] - z) < 1e-6) ? e : y1;
      sheet([P0, Q0, b], h, C.copper, undefined, 0.28); sheet([P0, b, a], h, C.copper, undefined, 0.28); }
    const [f0, f1] = [pairs[0], pairs[pairs.length - 1]]; for (const [p, q] of [[f0[1], f0[0]], [f1[0], f1[1]]]) { const g = wall(p, q), up = p === f0[1], small = from >= 2 && g.len > 6 ? [up ? 0.35 : 0.65].map(k => opening(g.len * k - 0.85, g.len * k + 0.85, from + 1.1, from + 2.3)).filter(h => free(p, q, h)) : from < 2 && g.len > 7 ? [0.35, 0.6].map(k => opening(g.len * k - 0.5, g.len * k + 0.5, 3, 4.3)).filter(h => free(p, q, h)) : []; small.forEach(h => pane(g, h, {frame: from < 2 ? C.gate : C.frame, glass: C.glass, depth: 0.16, lights: 1, bar: 0.08})); g.wall([[0, 0], [g.len, 0], [g.len, up ? y0 - 0.37 + (y1 - y0 + 0.1) * 0.5 / (g.len + 0.5) : y1 - 0.31], [0, up ? y1 - 0.31 : y0 - 0.37 + (y1 - y0 + 0.1) * 0.5 / (g.len + 0.5)]], small, C.brick); }
  };
  /** The brick deck the gardens lie on, with red-brown louvres in its longer walls; edges in `bare` have no louvres, those in `skip` stand against a building and `fronts` have doors, one blue door or a car park's portal at street level. */
  const deck = (ring: P2[], skip: number[] = [], bare: number[] = [], fronts: Record<number, 'doors' | 'portal' | 'door'> = {}) => {
    ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], kind = fronts[i]; if (skip.includes(i)) { plain(p, q, 0, DECK, C.brick); return; } const f = wall(p, q), n = kind || bare.includes(i) ? 0 : Math.floor(f.len / 6.5);
      const m = Math.max(1, Math.floor(f.len / (kind === 'portal' ? 5.6 : 2.8))), w = f.len / m, holes: Opening[] = !kind ? [] : kind === 'door' ? [{...opening(f.len / 2 - 0.9, f.len / 2 + 0.9, 0.12, 2.7), frame: C.frame, shut: true}] : Array.from({length: m}, (_, j) => { const t = (j + 0.5) * w; return kind === 'portal' ? {...opening(t - w / 2 + 0.45, t + w / 2 - 0.45, 0.12, 4.4), frame: C.gate, lights: 3, bars: [2.6]} : j % 3 === 1 ? {...opening(t - 0.95, t + 0.95, 0.12, 3.1), frame: C.gate, shut: true, bars: [2.3]} : {...opening(t - 0.75, t + 0.75, 1.1, 3.6), frame: C.gate, bars: [1.7, 2.3, 2.9]}; }).filter(h => free(p, q, h));
      cut(f, rect(0, f.len, 0, DECK), holes, C.foot); holes.forEach(h => window(f, h));
      for (let j = 0; j < n; j++) { const t = (j + 0.5) * f.len / n; f.box(t - 1.8, t + 1.8, 3.5, 5.1, 0, 0.06, C.gate); for (const y of [4, 4.55]) f.box(t - 1.8, t + 1.8, y - 0.06, y + 0.06, 0, 0.13, C.gate); }
      solidBox(f, 0, f.len, DECK, DECK + 0.4, -0.35, 0, C.brick); solidBox(f, -0.05, f.len + 0.05, DECK + 0.4, DECK + 0.58, -0.4, 0.07, C.band); });
    flat(ring, DECK + 0.09, 0.06, C.garden, C.garden, ring.map((_, i) => i));
  };
  /** Two edges of an open copper roof, from outer to inner, each point with its height above NAP; the outer edge runs with the outside on its right. */
  const canopy = (outer: Eave[], inner: Eave[], piers: P2[], foot: number, small = 0.5) => {
    const tris: [Eave, Eave, Eave][] = [], area = ([[a], [b], [c]]: [Eave, Eave, Eave]) => Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
    const add = (t: [Eave, Eave, Eave], keep: number[]) => { if (area(t) < small) return; tris.push(t); sheet(t.map(e => e[0]), (x, z) => NAP + t.find(e => Math.hypot(e[0][0] - x, e[0][1] - z) < 1e-6)![1], C.copper, keep, 0.28); };
    for (let i = 1; i < outer.length; i++) { const last = i === outer.length - 1; add([outer[i - 1], outer[i], inner[i]], last ? [0, 1] : [0]); add([outer[i - 1], inner[i], inner[i - 1]], i === 1 ? [1, 2] : [1]); }
    /** Underside of the roof at a point, y. */
    const under = ([x, z]: P2) => { for (const [a, b, c] of tris) { const d = (b[0][1] - c[0][1]) * (a[0][0] - c[0][0]) + (c[0][0] - b[0][0]) * (a[0][1] - c[0][1]), l = ((b[0][1] - c[0][1]) * (x - c[0][0]) + (c[0][0] - b[0][0]) * (z - c[0][1])) / d, m = ((c[0][1] - a[0][1]) * (x - c[0][0]) + (a[0][0] - c[0][0]) * (z - c[0][1])) / d; if (l > -0.02 && m > -0.02 && l + m < 1.02) return NAP - 0.28 + l * a[1] + m * b[1] + (1 - l - m) * c[1]; } throw new Error(`no roof over ${x}, ${z}`); };
    for (const [x, z] of piers) { const top = Math.min(...[[-0.4, -0.4], [0.4, -0.4], [0.4, 0.4], [-0.4, 0.4], [0, 0]].map(([a, b]) => { try { return under([x + a, z + b]); } catch { return Infinity; } })), f = wall([x - 0.45, z - 0.45], [x + 0.45, z - 0.45]); solidBox(f, 0, 0.9, foot, top + 0.12, -0.9, 0, C.brick); }
    return under;
  };
  return {...k, tower, stair, link, apron, canopy, deck, front, parapet, free, plain};
}
