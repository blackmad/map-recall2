import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import type {Col, FR} from './modern-front-kit';
import type {GothicWindow} from './gothic-wall';
import {SKIN, archBand, cutWall, disc, hole, poly, put, ringSlab, slab, type Pt} from './monument-front-kit';

/**
 * Pakhuis Wilhelmina on the Veemkade (BAG 0363100012118320, 1897), the hundred metres of warehouse front with the storytelling house Mezrab
 * in its middle. It is a brick skin with its openings cut in, standing in front of the installed large recipe
 * (recipe-large-waagdragerhof-198-118320), which keeps the tower, the roofs and the other sides and had left two thirds of this front blank.
 * Feedback 7a9a063c (2026-12-18) asked for the Mezrab bays; the rest was added on 23 December 2026.
 *
 * Every size was read off one flat picture of the whole front, put together from 21 Gemeente Amsterdam panoramas of 16 June 2025
 * (recording_2025-06-16_08-26-12_01545 to _01565, CC BY 4.0), each used only for the five metres straight before it.
 *
 * `s` runs along the front from the viewer's left (east) to right (west), 0 = the axis of the Mezrab bay, 52.5 m from the wall's east end.
 * The front has twenty bays 4.965 m wide. Guessed: the colour of the gables' backs and the depth of the loading quay.
 */
const TURN: Pt = [-0.9604, -0.2787], OUTWARD: Pt = [0.2787, -0.9604];   // model axes (east, south) of the front's run and of its outward normal
const S0 = -52.4, S1 = 47.8, LEN = S1 - S0, PITCH = 4.965, AXIS = 0.03;
/** The face of the recesses and the face of the piers, metres outside the BAG line. The recipe's brick stands 0.22 m behind that line. */
const RECESS = 0.16, PIER = 0.28;
const QUAY = 1.28, QUAY_OUT = 2.0;
const TOP = 12.4, BRICK: Col = 'brick', HEAD: Col = 'ochre', YELLOW: Col = 'gold', STEEL: Col = 'bronze', STONE: Col = 'stone', BLACK: Col = 'dark', PAINTED: Col = 'copper', SIGN: Col = 'pink', LETTER: Col = 'sandstone', PANEL: Col = 'slate';

type Kind = 'loading' | 'windows' | 'gable' | 'glass';
const kindOf = (k: number): Kind => k >= 5 ? 'glass' : k === -4 || k === 3 ? 'gable' : [-10, -8, -6, -2, 1].includes(k) ? 'windows' : 'loading';
/** Stretches of the front between the gables, which carry the cornice. */
const RUNS: Pt[] = [[S0, -22.63], [-16.97, 12.22], [17.87, S1]];

const frame = (out: number): FR => ({f: {origin: [TURN[0] * S0 + OUTWARD[0] * out, TURN[1] * S0 + OUTWARD[1] * out], tangent: TURN, n: OUTWARD}, len: LEN});
const IN = frame(RECESS), OUT = frame(PIER), t = (s: number) => s - S0;
/** Box from s0 to s1 and y0 to y1, `d` deep with its face at `out` before the wall plane. */
const box = (b: BuildingTools, F: FR, s0: number, s1: number, y0: number, y1: number, d: number, c: Col, out = 0) => put(b, F.f, new T.BoxGeometry(s1 - s0, y1 - y0, d), t((s0 + s1) / 2), (y0 + y1) / 2, out - d / 2, c);
const bar = (b: BuildingTools, F: FR, s: number, y: number, w: number, h: number, out: number, c: Col) => slab(b, F.f, t(s), y, w, h, 0.04, c, out, true);

/** Height of a segmental arch above its springing line, `x` from its middle. */
const arc = (half: number, rise: number, x: number) => { const r = (half * half + rise * rise) / (2 * rise); return rise - r + Math.sqrt(Math.max(0, r * r - x * x)); };
/** A curved band over an opening, from the arch's own line up to `h` above it. */
function header(b: BuildingTools, F: FR, s: number, spring: number, half: number, rise: number, h: number, d: number, c: Col, out = 0, over = 0) {
  const n = half > 1 ? 10 : 4, w = half + over, y = (x: number) => spring + arc(half, rise, Math.min(half, Math.abs(x)));
  const xs = Array.from({length: n + 1}, (_, i) => -w + 2 * w * i / n);
  poly(b, F.f, t(s), 0, [...xs.map((x): Pt => [x, y(x)]), ...xs.reverse().map((x): Pt => [x, y(x) + h])], d, c, out);
}

const GLASS_AT = -0.25, NEAR = GLASS_AT + 0.06;
/** A pair of french windows or doors before the glass of an opening: frame, two leaves, cross bars. */
function leaves(b: BuildingTools, F: FR, s: number, w: number, y0: number, y1: number, c: Col, bars: number[] = [], kick = 0) {
  const o = GLASS_AT;
  for (const x of [s - w / 2 + 0.06, s, s + w / 2 - 0.06]) slab(b, F.f, t(x), y0, x === s ? 0.16 : 0.12, y1 - y0, 0.09, c, o, 'post');
  for (const y of [y0, y1 - 0.12, ...bars]) slab(b, F.f, t(s), y, w, 0.1, 0.075, c, o, true);
  if (kick) slab(b, F.f, t(s), y0 + 0.08, w - 0.2, kick, 0.055, c, o, true);
}
function balconet(b: BuildingTools, F: FR, s: number, y0: number, y1: number, w = 1.95) {
  for (const y of [y0, y1 - 0.06]) slab(b, F.f, t(s), y, w, 0.06, 0.06, STEEL, -0.02);
  for (let x = -w / 2 + 0.05; x < w / 2; x += 0.155) slab(b, F.f, t(s + x), y0, 0.025, y1 - y0, 0.03, STEEL, -0.01, 'post');
}

/** Three storeys of loading doors in one steel column. `foot` is the sill of the lowest door. */
function loading(b: BuildingTools, k: number, s: number): GothicWindow[] {
  const F = IN, w = 2.05, foot = [-9, -7].includes(k) ? 0.12 : QUAY, o = GLASS_AT;
  for (const [y0, y1] of [[7.55, 8.36], [4.0, 5.42]]) box(b, F, s - w / 2, s + w / 2, y0, y1, 0.05, STEEL, 0.05);
  for (const y of [7.55, 7.95, 8.26, 4.72]) slab(b, F.f, t(s), y, w, 0.1, 0.05, STEEL, 0.05, true);
  for (let i = 0; i < 12; i++) slab(b, F.f, t(s - w / 2 + 0.1 + i * 0.168), 4.08, 0.05, 0.6, 0.04, BLACK, 0.05, 'post');
  leaves(b, F, s, w, 8.36, 10.3, STEEL); leaves(b, F, s, w, 5.42, 7.55, STEEL);
  balconet(b, F, s, 8.36, 9.15); balconet(b, F, s, 5.42, 6.2);
  if (k === -7) { box(b, F, s - w / 2, s + w / 2, 2.85, 3.99, 0.1, SIGN, o + 0.1); letters(b, F, 'TRAIN', s - 0.12, 3.58, o + 0.14, 0.34, LETTER); letters(b, F, 'MORE', s + 0.2, 3.12, o + 0.14, 0.34, LETTER); leaves(b, F, s, w, foot, 2.85, BLACK); }
  else leaves(b, F, s, w, foot, 4.0, BLACK, [k === -9 ? 2.75 : 3.0], 0.4);
  if (k === 0) {   // the folding scissor gate of Mezrab, with the doors showing behind it
    for (let i = 0; i < 11; i++) slab(b, F.f, t(s - 0.95 + i * 0.19), foot, 0.03, 2.62, 0.03, BLACK, -0.06, 'post');
    for (let i = 0; i < 5; i++) for (const d of [-1, 1]) put(b, F.f, new T.BoxGeometry(0.62, 0.025, 0.02).rotateZ(d * 0.9), t(s - 0.76 + i * 0.38), 3.4, -0.05, BLACK);
    slab(b, F.f, t(s), 3.9, w, 0.1, 0.12, STEEL, -0.12);
  }
  header(b, F, s, 10.33, w / 2, 0.22, 0.24, 0.05, HEAD, 0, 0.12);
  slab(b, F.f, t(s), 5.28, w + 0.2, 0.1, 0.1, STONE, 0, true);
  return [hole(t(s), foot, w, 4.0 - foot, {stone: BRICK}), hole(t(s), 5.42, w, 2.13, {stone: BRICK}), hole(t(s), 8.36, w, 2.19, {rise: 0.22, stone: BRICK})];
}

/** The small segmental-headed warehouse windows, two by two, and the round light or the door under them. */
function windows(b: BuildingTools, F: FR, k: number, s: number): GothicWindow[] {
  const out: GothicWindow[] = [], w = 0.78;
  for (const x of [s - 0.78, s + 0.78]) for (const [y0, y1] of [[8.95, 10.72], [6.1, 7.88]]) {
    out.push(hole(t(x), y0, w, y1 - y0, {rise: 0.13, stone: BRICK}));
    header(b, F, x, y1 - 0.13, w / 2, 0.13, 0.22, 0.05, HEAD, 0, 0.1); slab(b, F.f, t(x), y0 - 0.12, w + 0.24, 0.12, 0.12, YELLOW);
    for (const d of [-w / 2 + 0.04, 0, w / 2 - 0.04]) slab(b, F.f, t(x + d), y0, d ? 0.08 : 0.04, y1 - y0 - 0.1, 0.05, STEEL, GLASS_AT, 'post');
    for (let i = 0; i < 4; i++) slab(b, F.f, t(x), y0 + i * (y1 - y0 - 0.1) / 3.6, w, i ? 0.04 : 0.08, 0.045, STEEL, GLASS_AT, true);
  }
  if (k === -2 || k === 1) {
    const [c, w2, y0, y1] = k === 1 ? [5.08, 2.05, 0.35, 3.85] : [-9.83, 2.0, QUAY, 3.9];
    leaves(b, F, c, w2, y0, y1, BLACK, k === 1 ? [y0 + 2.35] : []); out.push(hole(t(c), y0, w2, y1 - y0, {stone: BLACK}));
  } else {
    ringSlab(b, F.f, t(s), 3.8, 0.33, 0.62, 0.05, HEAD, 0, 12); disc(b, F.f, t(s), 3.8, 0.33, 0.055, BLACK, 0, 12);
    for (const [dx, dy] of [[-0.49, 0], [0.49, 0], [0, 0.49], [0, -0.49]]) slab(b, F.f, t(s + dx), 3.8 + dy - (dx ? 0.14 : 0.17), dx ? 0.34 : 0.28, dx ? 0.28 : 0.34, 0.09, YELLOW);
  }
  if (k === -10 || k === -8) {
    out.push(hole(t(s), 0.12, 1.9, 2.3, {rise: 0.3, stone: BRICK})); leaves(b, F, s, 1.9, 0.12, 2.2, BLACK, [1.95]);
    header(b, F, s, 2.12, 0.95, 0.3, 0.24, 0.05, HEAD, 0, 0.12); slab(b, F.f, t(s), 2.4, 0.24, 0.32, 0.095, YELLOW);
  }
  return out;
}

/** One of the five bays that became shop windows: white frames three storeys high with dark bands between. */
function glassBay(b: BuildingTools, k: number, s: number): GothicWindow[] {
  const F = IN, w = 3.05, foot = k === 9 ? 1.9 : k === 6 ? 1.95 : QUAY, o = GLASS_AT;
  for (const x of [-w / 2 + 0.05, w / 2 - 0.05]) for (const [y0, y1] of [[foot, 4.8], [5.57, 7.7], [8.44, 10.3]]) slab(b, F.f, t(s + x), y0, 0.12, y1 - y0, 0.12, 'white', o, 'post');
  for (const y of [...(foot > QUAY ? [foot] : []), 3.85, 4.68, 5.57, 6.85, 7.58, 8.44, 9.6, 10.18]) slab(b, F.f, t(s), y, w, 0.12, 0.1, 'white', o, true);
  for (const [y0, y1] of [[4.8, 5.57], [7.7, 8.44]]) box(b, F, s - w / 2, s + w / 2, y0, y1, 0.05, STEEL, 0.05);
  header(b, F, s, 10.22, w / 2 - 0.02, 0.36, 0.09, 0.12, 'white', GLASS_AT + 0.12);
  if (k === 5) letters(b, F, 'LOSDOK', s, 4.3, GLASS_AT + 0.03, 0.44, LETTER);
  if (foot > QUAY) slab(b, F.f, t(s), 2.95, w, 0.1, 0.1, 'white', o, true);
  else leaves(b, F, s, w - 0.24, foot, 3.85, k === 7 ? BLACK : 'blue', [], 0.3);
  return [hole(t(s), foot, w, 4.8 - foot, {stone: PAINTED}), hole(t(s), 5.57, w, 2.13, {stone: PAINTED}), hole(t(s), 8.44, w, 2.26, {rise: 0.35, stone: PAINTED})];
}

/** The two gables with their round-headed loading door, stepped brickwork along the slopes and stone coping. */
function gable(b: BuildingTools, k: number, s: number) {
  const F = OUT, h = 2.82, shoulder = 14.3, peak = 17.05, flat = 0.42, c = s + (k === 3 ? 0.12 : 0.05), top = 13.3, r = 0.93;
  const wins = windows(b, F, k, s); wins.push(hole(t(c), 11.1, 2 * r, top - 11.1, {arch: 0.5, stone: BRICK}));
  cutWall(b, F, [[t(c - h), 0], [t(c + h), 0], [t(c + h), shoulder], [t(c + flat), peak], [t(c - flat), peak], [t(c - h), shoulder]], wins, BRICK);
  archBand(b, F.f, t(c), top - r, r, r + 0.32, 0.06, HEAD); for (const [x, y, w2, h2] of [[0, r, 0.26, 0.4], [-r - 0.17, 0, 0.36, 0.26], [r + 0.17, 0, 0.36, 0.26]]) slab(b, F.f, t(c + x), top - r + y, w2, h2, 0.1, YELLOW);
  leaves(b, F, c, 2 * r, 11.1, 12.95, STEEL); balconet(b, F, c, 11.1, 12.15, 1.8);
  slab(b, F.f, t(c), 10.98, 2.1, 0.12, 0.14, YELLOW);
  const run = h - flat, rise = peak - shoulder, l = Math.hypot(run, rise), a = Math.atan2(rise, run);
  for (const d of [-1, 1]) {
    put(b, F.f, new T.BoxGeometry(l + 0.1, 0.2, 0.62).rotateZ(-d * a), t(c + d * (flat + run / 2)), (shoulder + peak) / 2 + 0.08, -0.1, STONE);
    box(b, F, c + d * h - 0.24, c + d * h + 0.24, shoulder - 0.2, shoulder + 0.14, 0.7, STONE, 0.22);
    // the brick steps under the slope, orange with a yellow foot
    for (let i = 0; i < 7; i++) { const x = 0.42 + i * 0.32, y = peak - 0.62 - (x - flat) * rise / run; slab(b, F.f, t(c + d * x), y - 0.34, 0.2, 0.34, 0.07, HEAD); slab(b, F.f, t(c + d * x), y - 0.48, 0.2, 0.14, 0.1, YELLOW); }
  }
  box(b, F, c - flat - 0.1, c + flat + 0.1, peak - 0.05, peak + 0.2, 0.7, STONE, 0.22);
}

/** Stroke capitals flat on a wall, or standing out from it (`blade`), read from the street side. */
function letters(b: BuildingTools, F: FR, text: string, s: number, y: number, out: number, size: number, c: Col, blade = false) {
  const step = size * 1.05; let at = -(text.length * step - size * 0.25) / 2;
  for (const ch of text) {
    for (const line of GLYPHS[ch] ?? []) for (let i = 0; i < line.length - 1; i++) {
      const p = line[i], q = line[i + 1], dx = (q[0] - p[0]) * size * 0.8, dy = (q[1] - p[1]) * size, x = at + (p[0] + q[0]) * size * 0.4, h = y - size / 2 + (p[1] + q[1]) * size * 0.5;
      const g = new T.BoxGeometry(Math.hypot(dx, dy) + size * 0.14, size * 0.17, 0.014).rotateZ(Math.atan2(dy, dx));
      if (blade) for (const d of [-1, 1]) put(b, F.f, g.clone().rotateY(d * Math.PI / 2), t(s) + d * 0.062, h, out - d * x, c); else put(b, F.f, g, t(s) + x, h, out, c);
    }
    at += step;
  }
}

/** What belongs to Mezrab: the steps and the glass rail before its bay, the two blade signs and the flag. */
function mezrab(b: BuildingTools) {
  const F = OUT, edge = QUAY_OUT - PIER, s0 = -2.95, s1 = -1.25, n = 7, run = 0.3;
  for (let i = 0; i < n - 1; i++) { const o = edge - 0.9 + run * (n - 1 - i); box(b, F, s0, s1, i * QUAY / n, (i + 1) * QUAY / n, o - edge + 0.9, 'concrete', o); }
  for (const s of [s0 + 0.06, s1 - 0.06]) {
    const o0 = edge - 0.9, o1 = o0 + run * (n - 1); put(b, F.f, new T.BoxGeometry(0.05, 0.05, Math.hypot(o1 - o0, QUAY)).rotateX(Math.atan2(QUAY, o1 - o0)), t(s), QUAY / 2 + 0.95, (o0 + o1) / 2, STEEL);
    box(b, F, s - 0.025, s + 0.025, 0, 0.96, 0.05, STEEL, o1); box(b, F, s - 0.025, s + 0.025, QUAY, QUAY + 0.96, 0.05, STEEL, o0 + 0.05);
  }
  box(b, F, -1.15, 1.55, QUAY + 0.05, QUAY + 1.05, 0.025, PANEL, edge - 0.1); for (const s of [-1.2, 0.2, 1.6]) box(b, F, s - 0.025, s + 0.025, QUAY, QUAY + 1.12, 0.05, STEEL, edge - 0.08); box(b, F, -1.22, 1.62, QUAY + 1.08, QUAY + 1.13, 0.05, STEEL, edge - 0.08);
  const s = 1.5;
  box(b, F, s - 0.03, s + 0.03, 5.0, 5.06, 1.1, STEEL, 1.1);
  put(b, F.f, new T.CylinderGeometry(0.3, 0.3, 0.05, 20).rotateZ(Math.PI / 2), t(s), 4.66, 0.72, 'green'); put(b, F.f, new T.TorusGeometry(0.3, 0.025, 4, 20).rotateY(Math.PI / 2), t(s), 4.66, 0.72, 'white'); letters(b, F, 'GROLSCH', s, 4.66, 0.72, 0.07, LETTER, true);
  box(b, F, s - 0.025, s + 0.025, 4.05, 4.33, 0.75, STONE, 1.1); letters(b, F, 'MEZRAB', s, 4.19, 0.72, 0.1, SIGN, true);
  const p = 2.8, o = 0.95, top = 8.6;
  put(b, F.f, new T.CylinderGeometry(0.04, 0.06, top - QUAY, 8), t(p), (top + QUAY) / 2, o, 'white'); box(b, F, p - 0.95, p - 0.06, 5.2, top - 0.15, 0.02, SIGN, o + 0.01);
  [...'MEZRAB'].forEach((ch, i) => letters(b, F, ch, p - 0.5, top - 0.5 - i * 0.5, o + 0.045, 0.4, LETTER));
}

export function buildMezrabVeemkade(_w: number, _d: number, b: BuildingTools) {
  const half = 1.98, spring = 10.95, rise = 0.5, recesses: number[] = [];
  for (let k = -10; k <= 9; k++) {
    const s = AXIS + k * PITCH, kind = kindOf(k);
    if (kind === 'gable') { gable(b, k, s); continue; }
    recesses.push(s);
    const wins = kind === 'glass' ? glassBay(b, k, s) : kind === 'loading' ? loading(b, k, s) : windows(b, IN, k, s), e = half + 0.08;
    // the back of the recess runs 8 cm on behind the piers and the arch
    cutWall(b, IN, [[t(s - e), 0], [t(s + e), 0], [t(s + e), spring + rise + 0.1], [t(s - e), spring + rise + 0.1]], wins, kind === 'glass' ? PAINTED : BRICK);
    header(b, OUT, s, spring, half, rise, 0.38, 0.05, HEAD, 0, 0.2);
    // small brick teeth under the arch
    for (let i = -8; i <= 8; i++) { const x = i * 0.235; slab(b, IN.f, t(s + x), spring + arc(half, rise, x) - 0.2, 0.11, 0.2, 0.07, i % 2 ? HEAD : 'greyBrick', 0, true); }
    if (kind !== 'glass') for (const y of [5.0, 5.16]) for (const [a, c] of kind === 'loading' ? [[s - half, s - 1.12], [s + 1.12, s + half]] : [[s - half, s + half]]) bar(b, IN, (a + c) / 2, y, c - a, 0.06, 0, YELLOW);
  }
  // piers and spandrels in one sheet, the recesses cut out of it
  for (const [a, c] of RUNS) {
    const shape = new T.Shape([[a, 0], [c, 0], [c, TOP + 0.3], [a, TOP + 0.3]].map(p => new T.Vector2(t(p[0]), p[1]))), xs = Array.from({length: 11}, (_, i) => half - 2 * half * i / 10);
    const own = recesses.filter(s => s > a && s < c);
    for (const s of own) shape.holes.push(new T.Path([[-half, 0.001], ...xs.slice().reverse().map(x => [x, spring + arc(half, rise, x)]), [half, 0.001]].map(p => new T.Vector2(t(s) + p[0], p[1]))));
    put(b, OUT.f, new T.ExtrudeGeometry(shape, {depth: PIER - RECESS + 0.02, bevelEnabled: false}), 0, 0, RECESS - PIER - 0.02, BRICK);
    // cornice: white moulding on small blocks over a yellow line
    slab(b, OUT.f, t((a + c) / 2), 12.12, c - a, 0.09, 0.04, YELLOW, 0, true);
    box(b, OUT, a - (a === S0 ? 0.2 : 0), c + (c === S1 ? 0.2 : 0), 12.68, 13.0, 1.1, STONE, 0.34); box(b, OUT, a - (a === S0 ? 0.3 : 0), c + (c === S1 ? 0.3 : 0), 13.0, 13.22, 1.25, STONE, 0.48);
    const n = Math.round((c - a) / 0.7); for (let i = 0; i < n; i++) slab(b, OUT.f, t(a + (c - a) * (i + 0.5) / n), 12.42, 0.3, 0.26, 0.26, STONE);
    // piers: yellow lines and wall anchors
    const edges = [a, ...own.flatMap(s => [s - half, s + half]), c];
    for (let i = 0; i < edges.length; i += 2) {
      const [p, q] = [edges[i], edges[i + 1]], m = i === 0 && a !== S0 ? q - 0.3 : i === edges.length - 2 && c !== S1 ? p + 0.3 : (p + q) / 2;
      if (m < 22.4 && q - p > 0.1) for (const y of [5.0, 5.16]) bar(b, OUT, (p + q) / 2, y, q - p, 0.06, 0, YELLOW);
      for (const y of [10.5, 7.45, 4.4]) if (q - p > 0.5) { slab(b, OUT.f, t(m), y, 0.07, 0.85, 0.08, BLACK); slab(b, OUT.f, t(m), y + 0.36, 0.2, 0.12, 0.12, BLACK); }
    }
  }
  for (const [s, y] of [[-22.45, 12.6], [-16.75, 12.6], [12.05, 12.6], [17.95, 12.6], [-52.15, 12.5]]) put(b, OUT.f, new T.CylinderGeometry(0.06, 0.06, y - (s < -22 ? 0.05 : QUAY), 7), t(s), (y + (s < -22 ? 0.05 : QUAY)) / 2, 0.09, BLACK);
  // rail of the roof terrace between the gables
  for (const y of [13.55, 14.0]) box(b, OUT, -16.7, 12, y, y + 0.05, 0.05, STEEL, -0.45); box(b, OUT, -16.7, 12, 13.2, 13.5, 0.03, PANEL, -0.46);
  for (let i = 0; i <= 14; i++) { const s = -16.6 + i * 2.04; box(b, OUT, s - 0.03, s + 0.03, 13.2, 14.1, 0.06, STEEL, -0.44); }
  // the loading quay, left out before the door of 572-574, with the cellar lights in its face
  const edge = QUAY_OUT - PIER;
  for (const [a, c] of [[-33.1, 3.2], [7, 47.3]]) {
    // the steps of Mezrab are cut 0.9 m into the quay
    for (const [p, q, e] of a < 0 ? [[a, -2.95, edge], [-2.95, -1.25, edge - 0.9], [-1.25, c, edge]] : [[a, c, edge]]) {
      box(b, OUT, p, q, 0, QUAY - 0.12, e - 0.02, 'concrete', e); box(b, OUT, p, q, QUAY - 0.12, QUAY, e + 0.02, STONE, e + (e === edge ? 0.05 : 0));
    }
    for (const s of recesses) if (s - 1.2 > a && s + 1.2 < c && kindOf(Math.round((s - AXIS) / PITCH)) !== 'windows') { slab(b, OUT.f, t(s), 0.22, 2.1, 0.72, 0.05, BLACK, edge); for (let i = 0; i < 9; i++) slab(b, OUT.f, t(s - 0.92 + i * 0.23), 0.24, 0.035, 0.68, 0.045, STEEL, edge + 0.05, 'post'); }
  }
  box(b, OUT, 3.2, 7, 0, 0.3, edge - 0.02, 'concrete', edge);
  // the green steel steps up to the quay further on
  for (let i = 0; i < 6; i++) box(b, OUT, 20.0, 21.1, 0.17 + i * QUAY / 7, 0.21 + i * QUAY / 7, 0.26, 'green', edge + 0.34 + (5 - i) * 0.27);
  for (const s of [19.97, 21.13]) { put(b, OUT.f, new T.BoxGeometry(0.05, 0.16, 1.95).rotateX(Math.atan2(QUAY, 1.7)), t(s), QUAY / 2 + 0.07, edge + 0.9, 'green'); put(b, OUT.f, new T.BoxGeometry(0.05, 0.05, 2.1).rotateX(Math.atan2(QUAY, 1.7)), t(s), QUAY / 2 + 0.9, edge + 0.9, 'green'); for (const [o, y] of [[1.65, 0], [0.12, QUAY]]) box(b, OUT, s - 0.025, s + 0.025, y, y + 1, 0.05, 'green', edge + o + 0.025); }
  mezrab(b);
}

const oval=Array.from({length:17},(_,i)=>{const t=2*Math.PI*i/16;return[.5+.5*Math.cos(t),.5+.5*Math.sin(t)];});
const GLYPHS:Record<string,number[][][]>={
 D:[[[0,0],[0,1],[.6,1],[1,.75],[1,.25],[.6,0],[0,0]]],K:[[[0,0],[0,1]],[[1,1],[0,.42]],[[.3,.6],[1,0]]],
 T:[[[.5,0],[.5,1]],[[0,1],[1,1]]],I:[[[.5,0],[.5,1]]],N:[[[0,0],[0,1],[1,0],[1,1]]],
 M:[[[0,0],[0,1],[.5,.45],[1,1],[1,0]]],E:[[[1,0],[0,0],[0,1],[1,1]],[[0,.53],[.75,.53]]],Z:[[[0,1],[1,1],[0,0],[1,0]]],A:[[[0,0],[.5,1],[1,0]],[[.23,.45],[.77,.45]]],
 R:[[[0,0],[0,1],[.75,1],[1,.85],[1,.65],[.75,.5],[0,.5]],[[.45,.5],[1,0]]],B:[[[0,0],[0,1]],[[0,1],[.7,1],[1,.85],[1,.65],[.7,.52],[0,.52]],[[0,.52],[.8,.52],[1,.35],[1,.15],[.7,0],[0,0]]],
 G:[[...oval.slice(2,15),[1,.45],[.55,.45]]],O:[oval],L:[[[0,1],[0,0],[1,0]]],S:[[[1,.9],[.8,1],[.2,1],[0,.85],[0,.6],[.2,.5],[.8,.5],[1,.4],[1,.15],[.8,0],[.2,0],[0,.1]]],C:[oval.slice(2,15)],H:[[[0,0],[0,1]],[[1,0],[1,1]],[[0,.5],[1,.5]]],
};
