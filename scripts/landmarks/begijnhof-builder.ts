/**
 * Begijnhof: the houses round the closed court, each on its own BAG outline (begijnhof-source.json, with 3DBAG ridge heights).
 *
 * Read from Gemeente Amsterdam panoramas (CC BY 4.0) of 2019-01, 2020-04, 2023-01, 2025-01 and 2025-06, west to east along the Spui:
 * the white American Book Center with its glazed top floor, two white spout gables, the tall brown brick gatehouse with the arched
 * door, five more white gables, and the brick corner house at the Gedempte Begijnensloot; on the Nieuwezijds Voorburgwal the striped
 * brick shop front beside the book shop; along the alley the white and brick rear houses and the low house under orange pantiles.
 * All stand on a blue-grey painted plinth with small basement windows.
 *
 * The court itself is gated and no street panorama shows its fronts: they are plain brick gables on the same bays (inferred).
 * The Begijnhofkapel, the English Reformed Church and the Houten Huys are separate models. No trees, hedges or fences.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, roof, type Col, type Hole, type P2} from './masonry-front-kit';

type P3 = [number, number, number];
/** A window: centre, width, sill, head; `trio`: two lights beside a shutter; `pair`: two sashes in one frame; `bars`: iron bars. */
interface Win {t: number; w: number; y0: number; y1: number; kind?: 'trio' | 'pair' | 'shutter' | 'bars'; lights?: number; rows?: number}
const win = (t: number, w: number, y0: number, y1: number, kind?: Win['kind'], lights = 3): Win => ({t, w, y0, y1, kind, lights});
const DEPTH = 0.13;

/** Open lawn of the court (x east, z south). */
const LAWN: P2[] = [[-46, 24], [-37, 21], [-21, 16.5], [-14.5, 18.5], [-14.5, 22], [-20, 25.5], [-49, 36], [-50.5, 32], [-49.5, 28]];

/** Sheet over a ring at one height. */
function plate(b: BuildingTools, ring: P2[], y: number, up: boolean, c: Col) {
  const f: number[] = [];
  for (const t of T.ShapeUtils.triangulateShape(ring.map(p => new T.Vector2(...p)), [])) {
    const [p, q, r] = t.map(i => ring[i]), ny = (q[1] - p[1]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[1] - p[1]);
    for (const v of (ny >= 0) === up ? [p, q, r] : [p, r, q]) f.push(v[0], y, v[1]);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(f, 3)); g.computeVertexNormals(); b.add(g, c);
}
/** A flat slab over a ring; the ring runs so that its walls face out. */
function slab(b: BuildingTools, ring: P2[], y0: number, y1: number, c: Col, under: Col = c) {
  plate(b, ring, y1, true, c); plate(b, ring, y0, false, under);
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], F = new Front(b, p, q); F.face(rect(0, F.len, y0, y1), [], 0, c); });
}

function sash(F: Front, w: Win) {
  const h: Hole = {t: w.t, w: w.w, y0: w.y0, y1: w.y1}, tall = w.y1 - w.y0, n = w.lights ?? 3, z = -DEPTH;
  const mid = w.y0 + tall * 0.5, rows = w.rows ?? (tall > 1.4 ? 4 : 2);
  if (w.kind === 'shutter') { F.face(outline(h), [], z, 'dark'); F.box(w.t - 0.03, w.t + 0.03, w.y0, w.y1, z, z + 0.05, 'dark'); }
  else if (w.kind === 'trio') {
    F.face(outline(h), [], z, 'glass'); const s = w.w * 0.19;
    F.box(w.t - s, w.t + s, w.y0, w.y1, z, z + 0.08, 'dark');
    for (const k of [-1, 1]) {
      const a = w.t + k * s, e = w.t + k * w.w / 2, l = Math.min(a, e), r = Math.max(a, e);
      F.face(rect(l, r, w.y0, w.y1), [rect(l + 0.07, r - 0.07, w.y0 + 0.07, w.y1 - 0.07)], z + 0.07, 'frame');
      F.patch((l + r) / 2 - 0.02, (l + r) / 2 + 0.02, w.y0 + 0.07, w.y1 - 0.07, z + 0.05, 'frame'); F.patch(l + 0.07, r - 0.07, mid - 0.02, mid + 0.02, z + 0.055, 'frame');
    }
  } else {
    F.face(outline(h), [], z, 'glass');
    F.face(outline(h), [rect(w.t - w.w / 2 + 0.08, w.t + w.w / 2 - 0.08, w.y0 + 0.08, w.y1 - 0.08)], z + 0.07, 'frame');
    for (let i = 1; i < n; i++) { const t = w.t - w.w / 2 + w.w * i / n; F.patch(t - 0.022, t + 0.022, w.y0 + 0.08, w.y1 - 0.08, z + 0.05, 'frame'); }
    for (let i = 1; i < rows; i++) { const y = w.y0 + tall * i / rows, g = i * 2 === rows ? 0.05 : 0.022; F.patch(w.t - w.w / 2 + 0.08, w.t + w.w / 2 - 0.08, y - g, y + g, z + 0.055, 'frame'); }
    if (w.kind === 'pair') F.box(w.t - 0.07, w.t + 0.07, w.y0, w.y1, z + 0.02, z + 0.09, 'frame');
    if (w.kind === 'bars') for (let i = 0; i < 4; i++) { const t = w.t - w.w / 2 + w.w * (i + 0.5) / 4; F.box(t - 0.02, t + 0.02, w.y0 - 0.04, w.y1 + 0.04, 0, 0.05, 'gold'); }
  }
  F.box(w.t - w.w / 2 - 0.06, w.t + w.w / 2 + 0.06, w.y0 - 0.1, w.y0, 0, 0.09, 'sandstone');
}
const holesOf = (w: Win[]): Hole[] => w.map(({t, w, y0, y1}) => ({t, w, y0, y1}));

interface Side {wall: Col; wins?: Win[]; plinth?: number; door?: number; extra?: (F: Front) => void; holes?: Hole[]}
interface House {a: P2; e: P2; e2: P2; a2: P2; eave: number; apex: number; tiles: Col; front: Side; back: Side; right?: Side; left?: Side; stub?: number; coping?: Col; anchors?: number[]}

function side(b: BuildingTools, p: P2, q: P2, ring: (L: number) => P2[], s: Side): Front {
  const F = new Front(b, p, q), wins = s.wins ?? [], door: Hole | null = s.door === undefined ? null : {t: s.door, w: 1.05, y0: 0.02, y1: 2.75};
  F.wall(ring(F.len), [...holesOf(wins), ...(door ? [door] : []), ...(s.holes ?? [])], s.wall, 0, DEPTH);
  wins.forEach(w => sash(F, w));
  if (door) {
    F.patch(door.t - 0.525, door.t + 0.525, 0.02, 2.15, -DEPTH, 'green'); F.patch(door.t - 0.525, door.t + 0.525, 2.15, 2.75, -DEPTH, 'glass');
    F.box(door.t - 0.525, door.t + 0.525, 2.1, 2.2, -DEPTH, -0.05, 'frame'); F.surround(door, 'frame', 0.12, 0.05); F.box(door.t - 0.7, door.t + 0.7, 0, 0.16, 0, 0.45, 'stone');
  }
  if (s.plinth) {
    // the painted plinth, cut round the basement windows and doors
    const low = [...holesOf(wins), ...(s.holes ?? []), ...(door ? [{...door, w: 1.3}] : [])].filter(h => h.y0 < s.plinth!).sort((x, y) => x.t - y.t);
    let t = 0;
    for (const h of [...low, {t: F.len + 0.06, w: 0, y0: 0, y1: 0}]) { const r = Math.min(F.len, h.t - h.w / 2 - 0.06); if (r - t > 0.04) F.box(t, r, 0, s.plinth, 0, 0.05, 'greyBrick'); t = h.t + h.w / 2 + 0.06; }
    for (const h of low) { if (h.y0 > 0.16) F.box(h.t - h.w / 2 - 0.06, h.t + h.w / 2 + 0.06, 0, h.y0 - 0.1, 0, 0.05, 'greyBrick'); if (h.y1 + 0.04 < s.plinth) F.box(h.t - h.w / 2 - 0.06, h.t + h.w / 2 + 0.06, h.y1, s.plinth, 0, 0.05, 'greyBrick'); }
  }
  s.extra?.(F);
  return F;
}
/** One house under a saddle roof whose gables stand on a-e and e2-a2. */
function house(b: BuildingTools, h: House) {
  const {eave, apex} = h, stub = h.stub ?? 0.28, up = 0.3, cap = h.coping ?? 'sandstone';
  const gable = (L: number): P2[] => [[0, 0], [L, 0], [L, eave], [L / 2 + stub, apex - up], [L / 2 - stub, apex - up], [0, eave]];
  const box = (L: number): P2[] => [[0, 0], [L, 0], [L, eave], [0, eave]];
  const F = side(b, h.a, h.e, gable, h.front), B = side(b, h.e2, h.a2, gable, h.back);
  side(b, h.e, h.e2, box, h.right ?? {wall: h.back.wall}); side(b, h.a2, h.a, box, h.left ?? {wall: h.back.wall});
  for (const G of [F, B]) {
    const L = G.len, m = L / 2, c = G === F ? cap : 'stone';
    for (const s of [-1, 1]) {
      const p: P2[] = [[m + s * (m + 0.04), eave - 0.02], [m + s * stub, apex - up], [m + s * stub, apex - up + 0.16], [m + s * (m + 0.04), eave + 0.16]];
      G.prism(s < 0 ? [p[0], p[1], p[2], p[3]] : [p[1], p[0], p[3], p[2]], -0.28, 0.07, c);
    }
    G.prism(rect(m - stub - 0.03, m + stub + 0.03, apex - up - 0.05, apex + 0.14), -0.28, 0.07, c); G.prism(rect(m - stub - 0.1, m + stub + 0.1, apex + 0.14, apex + 0.24), -0.33, 0.12, c);
  }
  for (const t of h.anchors ?? []) for (const y of [4.95, 8.0]) if (y < eave) F.box(t - 0.03, t + 0.03, y - 0.35, y + 0.35, 0, 0.06, 'gold');
  const top = apex - up, mid = (p: P2, q: P2): P3 => [(p[0] + q[0]) / 2, top, (p[1] + q[1]) / 2], at = (p: P2): P3 => [p[0], eave, p[1]], rf = mid(h.a, h.e), rb = mid(h.e2, h.a2);
  roof(b, [at(h.a), rf, rb, at(h.a2)], h.tiles); roof(b, [at(h.e), at(h.e2), rb, rf], h.tiles);
  plate(b, [h.a, h.e, h.e2, h.a2], 0.01, false, 'stone');
}
function chimney(b: BuildingTools, x: number, z: number, y0: number, y1: number, angle = 0.42, w = 0.75, d = 1.1) { b.box(x, y0, z, w, y1 - y0, d, 'brick', angle); b.box(x, y1, z, w + 0.14, 0.14, d + 0.14, 'stone', angle); }

// ------------------------------------------------------------------------------------------------ lettering

const oval = (x: number, y: number, rx: number, ry: number, a0 = 0, a1 = 360, n = 8): P2[] => Array.from({length: n + 1}, (_, k) => { const a = (a0 + (a1 - a0) * k / n) * Math.PI / 180; return [x + rx * Math.cos(a), y + ry * Math.sin(a)]; });
const GLYPHS: Readonly<Record<string, P2[][]>> = {
  T: [[[0, 1], [0.6, 1]], [[0.3, 1], [0.3, 0]]], A: [[[0, 0], [0.32, 1], [0.64, 0]], [[0.12, 0.34], [0.52, 0.34]]], B: [[[0, 0], [0, 1], [0.36, 1], [0.5, 0.86], [0.5, 0.66], [0.36, 0.53], [0, 0.53]], [[0.36, 0.53], [0.55, 0.38], [0.55, 0.14], [0.38, 0], [0, 0]]],
  C: [oval(0.32, 0.5, 0.32, 0.5, 50, 310)], h: [[[0, 0], [0, 1]], [[0, 0.5], [0.2, 0.66], [0.42, 0.56], [0.46, 0]]], k: [[[0, 0], [0, 1]], [[0.42, 0.66], [0, 0.26]], [[0.16, 0.42], [0.46, 0]]], r: [[[0, 0], [0, 0.66]], [[0, 0.46], [0.16, 0.64], [0.32, 0.66]]],
  a: [oval(0.26, 0.33, 0.26, 0.33), [[0.52, 0.66], [0.52, 0]]], b: [oval(0.26, 0.33, 0.26, 0.33), [[0, 1], [0, 0]]], t: [[[0.16, 0.95], [0.16, 0.08], [0.36, 0]], [[0, 0.66], [0.36, 0.66]]], i: [[[0.06, 0], [0.06, 0.66]], [[0.06, 0.88], [0.06, 1]]],
  o: [oval(0.28, 0.33, 0.28, 0.33)], n: [[[0, 0], [0, 0.66]], [[0, 0.5], [0.2, 0.66], [0.42, 0.56], [0.46, 0]]], l: [[[0.06, 0], [0.06, 1]]], e: [[[0, 0.36], [0.52, 0.36], [0.44, 0.6], [0.24, 0.66], [0.04, 0.5], [0.04, 0.16], [0.24, 0], [0.5, 0.1]]],
  c: [oval(0.28, 0.33, 0.28, 0.33, 50, 310)], m: [[[0, 0], [0, 0.66]], [[0, 0.5], [0.18, 0.66], [0.36, 0.52], [0.36, 0]], [[0.36, 0.5], [0.54, 0.66], [0.72, 0.52], [0.72, 0]]], '.': [[[0.06, 0], [0.06, 0.12]]],
};
const glyphWidth = (ch: string) => ch === ' ' ? 0.3 : Math.max(0.12, ...GLYPHS[ch].flat().map(p => p[0]));
/** `text` from t0 to t1, its capitals `h` high, as strokes standing at depth `o`. */
function strokeLetters(f: Front, text: string, t0: number, t1: number, y: number, h: number, o: number, c: Col, w = 0.16) {
  const gap = 0.24, total = [...text].reduce((s, ch) => s + glyphWidth(ch) + gap, -gap), k = (t1 - t0) / total;
  let x = t0;
  for (const ch of text) {
    for (const line of GLYPHS[ch] ?? []) for (let i = 1; i < line.length; i++) {
      const p: P2 = [x + line[i - 1][0] * k, y + line[i - 1][1] * h], q: P2 = [x + line[i][0] * k, y + line[i][1] * h], l = Math.hypot(q[0] - p[0], q[1] - p[1]), r = w * h / 2;
      const ux = (q[0] - p[0]) / l * r, uy = (q[1] - p[1]) / l * r;
      f.face([[p[0] - ux + uy, p[1] - uy - ux], [q[0] + ux + uy, q[1] + uy - ux], [q[0] + ux - uy, q[1] + uy + ux], [p[0] - ux - uy, p[1] - uy + ux]], [], o, c);
    }
    x += (glyphWidth(ch) + gap) * k;
  }
}

// ------------------------------------------------------------------------------------------------ the American Book Center

function bookCenter(b: BuildingTools) {
  const top = 11.9, ring: P2[] = [[-71.6, 31.6], [-71.6, 37.2], [-72.3, 37.2], [-72.3, 48.3], [-71.7, 48.3], [-71.6, 53.9], [-57.2, 52.2], [-60.4, 44.1], [-61.6, 38.5], [-64.3, 38.4], [-64, 32.2]];
  const upper = (F: Front, centres: number[], split: boolean) => {
    const w: Win[] = centres.flatMap(t => split ? [win(t, 1.3, 4.6, 6.5), win(t, 1.3, 3.75, 4.42, undefined, 1), win(t, 1.3, 9.2, 10.9), win(t, 1.3, 8.3, 9.0, undefined, 1)].map(q => q.lights === 1 ? {...q, rows: 1} : q)
      : [win(t, 1.2, 4.45, 6.4), win(t, 1.2, 8.95, 10.8), {...win(t, 1.2, 8.15, 8.77, undefined, 1), rows: 1}]);
    return w;
  };
  /** A shop window in its timber frame; `glass` false: a timber door pair. */
  const shop = (F: Front, t0: number, t1: number, y0: number, y1: number, n: number) => {
    F.face(rect(t0, t1, y0, y1), [], -0.2, 'glass'); F.face(rect(t0, t1, y0, y1), [rect(t0 + 0.12, t1 - 0.12, y0 + 0.12, y1 - 0.12)], -0.1, 'copper');
    for (let i = 1; i < n; i++) { const t = t0 + (t1 - t0) * i / n; F.box(t - 0.05, t + 0.05, y0 + 0.12, y1 - 0.12, -0.2, -0.11, 'copper'); }
  };
  const doors = (F: Front, t0: number, t1: number) => { shop(F, t0, t1, 0.05, 2.75, 2); F.box(t0 + 0.12, t1 - 0.12, 0.05, 0.5, -0.2, -0.11, 'copper'); F.box(t0 + 0.12, t1 - 0.12, 2.15, 2.28, -0.2, -0.1, 'copper'); };
  ring.forEach((p, i) => {
    const F = new Front(b, p, ring[(i + 1) % ring.length]), L = F.len;
    const w = i === 0 ? upper(F, [1.6, 3.9], true).filter(q => q.y0 !== 3.75) : i === 2 ? upper(F, [1.9, 4.45, 7.0, 9.45], true) : i === 4 ? upper(F, [1.5, 3.95], true) : i === 5 ? upper(F, [1.5, 3.45, 5.45, 7.5, 9.7, 11.9], false) : i === 7 || i === 8 || i === 9 ? [win(L / 2, 1.2, 4.4, 6.2), win(L / 2, 1.2, 8.3, 10.2)] : [];
    const low: Hole[] = (i === 0 ? [[1.0, 2.0, 0.05, 2.75], [2.25, 5.25, 0.55, 2.75]] : i === 2 ? [[1.5, 2.8, 0.05, 2.3], [5.0, 6.6, 0.45, 2.35], [7.9, 9.5, 0.45, 2.35]] : i === 4 ? [[1.0, 5.0, 0.55, 2.75]] : i === 5 ? [[0.7, 4.5, 0.5, 2.75], [5.3, 7.5, 0.05, 2.75], [8.5, 13.4, 0.5, 2.75]] : []).map(([a, e, y0, y1]) => ({t: (a + e) / 2, w: e - a, y0, y1}));
    const street = i === 0 || i === 1 || i === 2 || i === 3 || i === 4 || i === 5;
    if (street) { F.wall(rect(0, L, 0, 3.1), low, 'gold', 0, 0.2); F.wall(rect(0, L, 3.1, top), holesOf(w), 'sandstone', 0, DEPTH); } else F.wall(rect(0, L, 0, top), holesOf(w), 'sandstone', 0, DEPTH);
    w.forEach(q => { sash(F, q); if (street) F.surround({t: q.t, w: q.w, y0: q.y0, y1: q.y1}, 'sandstone', 0.1, 0.05); });
    if (street) F.box(0, L, 3.02, 3.24, 0, i === 5 ? 0.75 : 0.4, 'gold');
    if (i === 0) { doors(F, 1.0, 2.0); shop(F, 2.25, 5.25, 0.55, 2.75, 3); strokeLetters(F, 'abc.nl', 2.0, 4.1, 3.5, 0.62, 0.06, 'blue', 0.17); }
    if (i === 2) { F.patch(1.5, 2.8, 0.05, 2.3, -0.2, 'dark'); F.box(2.13, 2.17, 0.05, 2.3, -0.2, -0.15, 'gold'); shop(F, 5.0, 6.6, 0.45, 2.35, 1); shop(F, 7.9, 9.5, 0.45, 2.35, 1); }
    if (i === 4) shop(F, 1.0, 5.0, 0.55, 2.75, 2);
    if (i === 5) { shop(F, 0.7, 4.5, 0.5, 2.75, 3); doors(F, 5.3, 7.5); shop(F, 8.5, 13.4, 0.5, 2.75, 4); strokeLetters(F, 'The American Book Center', 2.6, 10.6, 3.42, 0.62, 0.06, 'blue', 0.17); }
  });
  plate(b, ring, 0.01, false, 'stone'); plate(b, ring, top, true, 'concrete');
  // the thin oversailing roof edge along the Voorburgwal, and the glazed top floor over the Spui front under its own
  slab(b, [[-72.35, 31.65], [-72.35, 36.5], [-73.05, 36.6], [-73.05, 48.5], [-70.6, 48.5], [-70.6, 31.9]], top + 0.02, top + 0.26, 'sandstone');
  const up: P2[] = [[-71.66, 48.9], [-71.6, 53.86], [-57.24, 52.16], [-58.9, 48.0]];
  up.forEach((p, i) => {
    const F = new Front(b, p, up[(i + 1) % 4]), n = Math.round(F.len / 1.6), s = F.len / n, y1 = 14.05;
    const w = i === 3 ? [] : Array.from({length: n}, (_, j): Win => ({...win((j + 0.5) * s, s - 0.2, 12.45, 13.85, undefined, 1), rows: 1}));
    F.wall(rect(0, F.len, top, y1), holesOf(w), 'sandstone', 0, DEPTH); w.forEach(q => { F.face(rect(q.t - q.w / 2, q.t + q.w / 2, q.y0, q.y1), [], -DEPTH, 'glass'); F.face(rect(q.t - q.w / 2, q.t + q.w / 2, q.y0, q.y1), [rect(q.t - q.w / 2 + 0.07, q.t + q.w / 2 - 0.07, q.y0 + 0.07, q.y1 - 0.07)], -0.06, 'frame'); });
  });
  slab(b, [[-72.5, 48.3], [-72.4, 54.9], [-56.4, 53.0], [-58.3, 47.4]], 14.05, 14.4, 'sandstone');
}

// ------------------------------------------------------------------------------------------------ the brick fronts

/** Nieuwezijds Voorburgwal: striped brick over a stone-pilastered shop, a statue between the windows, a scrolled gable. */
function stripedFront(F: Front) {
  const L = F.len, m = L / 2;
  for (const y of [5.75, 6.55, 7.35, 9.0, 9.8, 10.6]) for (const [a, e] of [[0, 0.52], [2.28, 3.12], [4.88, L]]) F.box(a, e, y, y + 0.22, 0, 0.05, 'stone');
  F.box(0, L, 4.75, 5.45, 0, 0.08, 'stone'); F.box(0.7, L - 0.7, 4.88, 5.3, 0.08, 0.13, 'red'); F.run([[0, 4.3], [0.2, 4.3], [0.42, 4.55], [0.42, 4.75], [0, 4.78]], 0, L, 'gold');
  F.run([[0, 8.2], [0.12, 8.2], [0.2, 8.32], [0, 8.4]], 0, L, 'stone'); F.run([[0, 11.35], [0.16, 11.35], [0.34, 11.6], [0.34, 11.78], [0, 11.8]], 0, L, 'stone');
  for (const t of [0.24, L - 0.24]) { F.box(t - 0.22, t + 0.22, 0, 4.3, 0, 0.16, 'stone'); F.box(t - 0.27, t + 0.27, 3.85, 4.3, 0, 0.28, 'stone'); F.box(t - 0.27, t + 0.27, 0, 0.7, 0, 0.22, 'stone'); }
  // shop: dark timber, high glass, the door on the right
  F.face(rect(0.46, L - 0.46, 0.9, 4.2), [], -0.12, 'glass'); F.box(0.46, L - 0.46, 3.2, 3.36, -0.12, 0, 'gold'); for (const t of [0.5, 2.05, 3.65, L - 0.5]) F.box(t - 0.06, t + 0.06, 0.9, 4.3, -0.12, 0.02, 'gold');
  F.box(3.72, L - 0.56, 0.02, 1.35, -0.12, -0.04, 'gold');
  for (const t of [1.4, 4.0]) {
    for (const [y0, y1] of [[5.6, 8.0], [8.75, 10.9]]) { F.surround({t, w: 1.5, y0, y1}, 'stone', 0.14, 0.09); F.box(t - 0.75, t + 0.75, y0 + (y1 - y0) * 0.66, y0 + (y1 - y0) * 0.66 + 0.12, -DEPTH, 0.02, 'stone'); F.box(t - 0.06, t + 0.06, y0, y1, -DEPTH, 0.02, 'stone'); }
    F.hood({t, w: 1.5, y0: 8.75, y1: 10.98, rise: 0.3}, 'stone', 0.3, 0.1);
  }
  F.box(m - 0.24, m + 0.24, 5.75, 6.0, 0, 0.38, 'stone'); F.put(new T.CylinderGeometry(0.13, 0.19, 0.95, 8).translate(m, 6.47, 0.19), 'stone'); F.put(new T.SphereGeometry(0.12, 8, 6).translate(m, 7.05, 0.19), 'stone'); F.box(m - 0.26, m + 0.26, 7.45, 7.62, 0, 0.36, 'stone');
}
function stripedGable(F: Front) {
  const m = F.len / 2, w = win(m, 1.4, 12.4, 13.9, undefined, 2), h = holesOf([w]);
  const ring: P2[] = [[m - 1.55, 11.8], [m + 1.55, 11.8], [m + 1.55, 14.5], [m + 0.9, 14.5], [m + 0.9, 15.4], [m - 0.9, 15.4], [m - 0.9, 14.5], [m - 1.55, 14.5]];
  F.wall(ring, h, 'red', 0, DEPTH); F.rim(ring, -0.35, 0, 'red'); F.face(ring, [], -0.35, 'red'); sash(F, w); F.surround({t: w.t, w: w.w, y0: w.y0, y1: w.y1}, 'stone', 0.14, 0.08);
  F.prism(rect(m - 1.7, m + 1.7, 14.4, 14.6), -0.4, 0.1, 'stone'); F.prism(rect(m - 1.02, m + 1.02, 15.4, 15.6), -0.4, 0.1, 'stone'); F.prism([[m - 0.85, 15.6], [m + 0.85, 15.6], [m, 16.35]], -0.35, 0.06, 'stone');
  for (const s of [-1, 1]) {
    const q = Array.from({length: 6}, (_, i): P2 => { const a = i * Math.PI / 10; return [m + s * (2.68 - 1.13 * Math.sin(a)), 13.9 - 1.95 * Math.cos(a) + 0.05]; }), r: P2[] = [[m + s * 1.55, 11.8], [m + s * 2.68, 11.8], ...q];
    F.prism(s > 0 ? r : [...r].reverse(), -0.3, 0.05, 'stone');
  }
}
/** The gatehouse: stone bands, the arched door in its stone frame, two round lights beside the attic window. */
const GATE_DOOR: Hole = {t: 6.2, w: 1.45, y0: 0.05, y1: 2.95, rise: 0.725};
function gateFront(F: Front) {
  const L = F.len, d = GATE_DOOR;
  F.face(outline(d), [], -DEPTH, 'copper'); for (const s of [-0.24, 0.24]) F.box(d.t + s - 0.02, d.t + s + 0.02, 0.1, 2.5, -DEPTH, -DEPTH + 0.05, 'bronze'); F.box(d.t - 0.2, d.t + 0.2, 1.75, 2.15, -DEPTH, -DEPTH + 0.06, 'glass');
  F.surround(d, 'stone', 0.36, 0.12); F.keystone(d, 'stone', 0.34, 0, 0.5, 0.2);
  for (const [a, e] of [[0, d.t - 1.09], [d.t + 1.09, L]]) F.box(a, e, 0, 0.62, 0, 0.08, 'stone');
  F.box(0, L, 3.62, 3.8, 0, 0.07, 'stone'); F.box(0, L, 7.05, 7.17, 0, 0.05, 'stone'); F.box(0, L, 10.7, 10.82, 0, 0.05, 'stone'); F.box(0, L, 13.3, 13.5, 0, 0.07, 'stone');
  for (const s of [-1, 1]) { const o: Hole = {t: L / 2 + s * 1.55, w: 0.72, y0: 14.05, y1: 14.77, rise: 0.36}; const c = (r: number): P2[] => Array.from({length: 12}, (_, i) => [o.t + r * Math.cos(i * Math.PI / 6), 14.41 + r * Math.sin(i * Math.PI / 6)]); F.slab(c(0.46), 0, 0.07, 'frame', [c(0.34)]); F.face(c(0.34), [], 0.035, 'glass'); F.box(o.t - 0.02, o.t + 0.02, 14.08, 14.74, 0, 0.06, 'frame'); }
  for (const t of [1.25, 3.72, 6.18]) for (const y of [13.24, 9.76, 6.26]) F.box(t - 0.72, t + 0.72, y, y + 0.2, 0, 0.05, 'stone');
  F.box(L / 2 - 0.05, L / 2 + 0.05, 16.0, 16.9, 0, 0.07, 'gold'); F.box(L / 2 - 0.55, L / 2 + 0.55, 16.4, 16.48, 0, 0.07, 'gold');
}

// ------------------------------------------------------------------------------------------------ the court

const courtSide = (L: number, eave: number, apex: number, door: number): Side => {
  const n = L > 6.5 ? 3 : 2, wins: Win[] = [];
  for (let y = 0; 3.35 + y * 2.85 + 1.75 < eave - 0.1; y++) for (let i = 0; i < n; i++) wins.push(win(L * (i + 0.5) / n, 1.1, 3.35 + y * 2.85, 5.05 + y * 2.85));
  for (let i = 0; i < n; i++) if (i !== door) wins.push(win(L * (i + 0.5) / n, 1.1, 0.85, 2.7));
  if (apex - eave > 2.3) wins.push(win(L / 2, 0.8, eave + 0.35, eave + 1.35, undefined, 2));
  return {wall: 'bronze', wins, door: L * (door + 0.5) / n};
};

export function buildBegijnhof(_w: number, _d: number, b: BuildingTools) {
  bookCenter(b);
  const len = (p: P2, q: P2) => Math.hypot(p[0] - q[0], p[1] - q[1]), W: Col = 'sandstone', PL = 1.35;
  const spui = (a: P2, e: P2, e2: P2, a2: P2, eave: number, apex: number, tiles: Col, wins: Win[], door: number, anchors: number[]) =>
    house(b, {a, e, e2, a2, eave, apex, tiles, front: {wall: W, wins, plinth: PL}, back: courtSide(len(e2, a2), eave, apex, door), left: {wall: W}, right: {wall: W}, anchors});
  // Spui, west to east
  spui([-57.2, 52.2], [-51.2, 51.2], [-55.5, 41.9], [-60.4, 44.1], 9.2, 12.7, 'slate', [win(1.6, 1.15, 0.25, 1.2), win(4.55, 1.15, 0.25, 1.2), {...win(3.05, 1.6, 2.4, 4.7), rows: 4}, win(3.05, 1.45, 6.15, 7.85), win(3.05, 1.2, 8.7, 10.1), win(3.05, 0.55, 10.8, 11.55, undefined, 2)], 0, [1.0, 5.2]);
  spui([-51.2, 51.2], [-46.2, 49.1], [-50.4, 39.8], [-55.5, 41.9], 9.75, 14.6, 'slate', [win(1.55, 1.05, 0.2, 1.15), win(3.75, 1.05, 0.2, 1.15), ...[1.55, 3.75].flatMap(t => [win(t, 1.15, 2.0, 4.0), win(t, 1.15, 4.95, 6.55), win(t, 1.15, 7.35, 8.75)]), win(2.71, 1.45, 9.9, 11.2, undefined, 4), win(2.71, 0.6, 12.0, 12.75, undefined, 2)], 1, [0.45, 4.95]);
  {
    const a: P2 = [-46.2, 49.1], e: P2 = [-39.1, 46], e2: P2 = [-43.4, 36.7], a2: P2 = [-50.4, 39.8], cols = [1.25, 3.72, 6.18];
    const wins = [...cols.slice(0, 2).map(t => win(t, 1.15, 0.95, 2.95, undefined, 2)), ...[[4.2, 6.2], [7.7, 9.7], [11.2, 13.2]].flatMap(([y0, y1]) => cols.map(t => win(t, 1.2, y0, y1, undefined, 2))), win(len(a, e) / 2, 1.0, 13.8, 15.5)];
    house(b, {a, e, e2, a2, eave: 13.9, apex: 17.6, tiles: 'slate', stub: 0.3, coping: 'stone', front: {wall: 'brick', wins, holes: [GATE_DOOR], extra: gateFront}, back: courtSide(len(e2, a2), 13.9, 17.6, 1), left: {wall: 'brick'}, right: {wall: 'brick'}});
    chimney(b, -48.0, 46.0, 9, 16.4);
  }
  spui([-39.1, 46], [-34.4, 43.8], [-38.1, 36], [-42.7, 38.1], 9.7, 12.6, 'ochre', [win(1.45, 1.15, 0.3, 1.35), win(3.6, 1.15, 0.3, 1.35), ...[1.45, 3.6].flatMap(t => [win(t, 1.2, 2.85, 4.7), win(t, 1.2, 6.1, 7.75)]), win(2.6, 1.3, 9.0, 10.35), win(2.6, 0.5, 10.95, 11.5, undefined, 2)], 0, [0.4, 4.7]);
  spui([-34.4, 43.8], [-29.4, 41.6], [-33.2, 33.8], [-38.1, 36], 8.9, 12.4, 'slate', [win(1.6, 1.0, 0.3, 1.25), win(3.75, 1.0, 0.3, 1.25), ...[1.6, 3.75].flatMap(t => [win(t, 1.1, 2.3, 4.3, undefined, 2), win(t, 1.1, 5.5, 7.4, undefined, 2)]), win(2.72, 2.0, 8.4, 9.85, 'trio'), win(2.72, 0.5, 10.5, 11.05, undefined, 2)], 1, [0.4, 5.0]);
  spui([-29.4, 41.6], [-24.1, 38.8], [-27.9, 31.2], [-33.2, 33.8], 11.4, 15.2, 'ochre', [...[1.55, 4.4].flatMap(t => [win(t, 1.45, 0.75, 2.65, undefined, 4), win(t, 1.45, 3.7, 5.4), win(t, 1.45, 6.3, 7.95)]), win(3.0, 2.75, 8.85, 10.5, 'pair', 6), win(3.0, 2.7, 11.35, 12.75, 'trio'), win(3.0, 0.75, 13.3, 14.3, 'shutter')], 0, [0.4, 5.6]);
  spui([-24.1, 38.8], [-18.9, 36.45], [-22.8, 28.9], [-27.9, 31.2], 10.3, 13.4, 'ochre', [...[1.5, 4.2].flatMap(t => [win(t, 1.3, 0.75, 2.65), win(t, 1.3, 3.7, 5.4), win(t, 1.3, 6.3, 8.1)]), win(2.85, 2.5, 9.05, 10.3, 'trio'), win(2.85, 0.6, 11.3, 12.0, undefined, 2)], 1, [0.4, 5.3]);
  spui([-18.9, 36.45], [-14, 33.85], [-17.7, 26.5], [-22.8, 28.9], 8.0, 11.6, 'ochre', [win(1.5, 1.0, 0.2, 1.0, 'bars'), win(3.3, 1.0, 0.2, 1.0, 'bars'), win(4.9, 0.6, 0.4, 1.0, undefined, 2), win(1.5, 1.3, 1.95, 4.35), win(3.9, 1.3, 1.95, 4.35), win(2.75, 1.45, 5.2, 7.3), win(2.75, 0.9, 8.6, 9.7, undefined, 2)], 0, [0.35, 5.1]);
  for (const [x, z, y0, y1] of [[-59.6, 46.6, 9, 13.6], [-35.6, 41.2, 8, 13.2], [-30.6, 38.6, 8, 14.2], [-25.2, 36.4, 10, 14.7]]) chimney(b, x, z, y0, y1);
  // the brick corner house: a gable to the Spui, a lower wing with its gable to the alley
  {
    const c: P2 = [-9.5, 31.85], four: Win[] = [...[1.35, 3.45].flatMap(t => [win(t, 1.35, 0.85, 2.7), win(t, 1.35, 3.6, 5.55)]), win(2.45, 1.3, 6.4, 8.35), win(2.45, 0.6, 9.0, 9.6, undefined, 2)];
    house(b, {a: [-14, 33.8], e: c, e2: [-12.8, 23.8], a2: [-17.8, 26.3], eave: 6.4, apex: 11.4, tiles: 'ochre', coping: 'stone', front: {wall: 'brick', wins: four, plinth: 0.5}, back: courtSide(5.6, 6.4, 11.4, 0), left: {wall: 'brick'}, right: {wall: 'brick'}});
    house(b, {a: [-6.9, 30.7], e: [-7.1, 25.4], e2: [-12, 25.75], a2: c, eave: 6.3, apex: 9.7, tiles: 'ochre',
      front: {wall: W, plinth: PL, wins: [win(1.5, 0.8, 0.3, 1.2, 'bars', 2), win(3.8, 0.8, 0.3, 1.2, 'bars', 2), win(1.6, 1.0, 2.6, 4.4), win(3.8, 1.0, 2.6, 4.4), win(2.65, 1.1, 5.5, 7.0)]}, back: {wall: 'bronze'}, right: {wall: 'bronze', wins: [win(2.4, 1.1, 0.85, 2.7), win(2.4, 1.1, 3.6, 5.4)]},
      left: {wall: 'brick', plinth: 0.5, wins: [win(1.55, 1.35, 0.85, 2.7), win(1.55, 1.35, 3.6, 5.55)]}});
    const D = new Front(b, c, [-6.9, 30.7]), t = 1.4; // the dormer in the lower roof
    D.face(rect(t - 0.6, t + 0.6, 6.55, 7.85), [], -0.35, 'sandstone'); D.box(t - 0.42, t + 0.42, 6.75, 7.65, -0.35, -0.3, 'glass'); D.box(t - 0.03, t + 0.03, 6.75, 7.65, -0.35, -0.26, 'frame');
    for (const s of [-1, 1]) D.quad([t + s * 0.6, 6.5, -0.35], [t + s * 0.6, 6.5, -1.6], [t + s * 0.6, 7.85, -1.6], [t + s * 0.6, 7.85, -0.35], 'sandstone');
    D.prism(rect(t - 0.72, t + 0.72, 7.85, 7.97), -1.7, -0.22, 'stone');
  }
  // the alley, south to north: a white gable, two brick fronts, the low white house under orange pantiles
  house(b, {a: [-7.1, 25.4], e: [-6.9, 20.1], e2: [-12.6, 19.7], a2: [-11.7, 25.9], eave: 8.4, apex: 12.3, tiles: 'ochre', front: {wall: W, plinth: PL, wins: [win(1.5, 0.9, 0.3, 1.2, 'bars', 2), win(3.7, 0.9, 0.3, 1.2, 'bars', 2), ...[1.5, 3.7].flatMap(t => [win(t, 1.05, 2.6, 4.7, undefined, 2), win(t, 1.05, 5.9, 7.6, undefined, 2)]), win(2.65, 1.2, 8.7, 10.1)]}, back: {wall: 'bronze'}, left: {wall: W}, right: {wall: W}, anchors: [0.4, 4.9]});
  house(b, {a: [-6.9, 20.1], e: [-6.5, 16.2], e2: [-12.1, 15.6], a2: [-12.6, 19.7], eave: 9.4, apex: 12.8, tiles: 'ochre', coping: 'stone', front: {wall: 'brick', wins: [win(1.95, 0.9, 0.35, 1.4, 'bars', 2), ...[2.4, 5.2, 7.7].map(y => win(1.1, 1.2, y, y + 1.6)), ...[2.4, 5.2, 7.7].map(y => win(2.95, 0.9, y, y + 1.4, undefined, 2)), win(1.95, 0.9, 10.1, 11.1, undefined, 2)]}, back: courtSide(4.1, 9.4, 12.8, 0), left: {wall: 'brick'}, right: {wall: 'brick'}});
  house(b, {a: [-5.2, 11.1], e: [-11.4, 10.2], e2: [-12.1, 15.6], a2: [-6.5, 16.2], eave: 9.6, apex: 12.6, tiles: 'ochre', coping: 'stone', front: {wall: 'brick', wins: [win(3.1, 1.1, 9.4, 10.8)]}, back: {wall: 'brick'}, right: courtSide(5.4, 9.6, 10, 0), left: {wall: 'brick', wins: [win(1.4, 1.9, 0.4, 1.7, 'bars', 5), win(3.8, 1.9, 0.4, 1.7, 'bars', 5), ...[2.6, 6.3].flatMap(y => [win(1.45, 2.0, y, y + 2.3, 'pair', 6), win(3.85, 1.2, y, y + 2.1)])]}});
  house(b, {a: [-2.4, -0.5], e: [-6.8, -1.7], e2: [-9, 10.5], a2: [-5, 11], eave: 5.2, apex: 8.2, tiles: 'red', front: {wall: W, plinth: 0.9, wins: [win(2.3, 1.1, 2.4, 4.0)]}, back: {wall: W}, right: {wall: W, wins: [2.2, 5.6, 9.4].map(t => win(t, 1.1, 1.0, 2.8))},
    left: {wall: W, plinth: 0.9, wins: [2.2, 5.6, 9.2].map(t => win(t, 1.2, 1.05, 2.75, 'bars')), extra: F => { F.run([[0, 4.95], [0.22, 5.0], [0.26, 5.2], [0, 5.22]], 0, F.len, 'sandstone'); for (const t of [1, 4, 7.4, 10.8]) F.box(t - 0.03, t + 0.03, 3.5, 4.3, 0, 0.06, 'gold'); }}});
  // Nieuwezijds Voorburgwal beside the book shop
  {
    const a: P2 = [-71.15, 26.2], e: P2 = [-71.6, 31.58], e2: P2 = [-62.7, 32.35], a2: P2 = [-62.3, 27], F = new Front(b, a, e), L = F.len, top = 11.8;
    const wins = [1.4, 4.0].flatMap(t => [{...win(t, 1.5, 5.6, 8.0, undefined, 1), rows: 1}, {...win(t, 1.5, 8.75, 10.9, undefined, 1), rows: 1}]), shop: Hole = {t: L / 2, w: L - 0.92, y0: 0.02, y1: 4.2};
    F.wall(rect(0, L, 0, top), [...holesOf(wins), shop], 'red', 0, DEPTH); wins.forEach(w => sash(F, w)); stripedFront(F); stripedGable(F);
    F.box(0.46, 3.6, 0.02, 0.9, -0.12, 0.02, 'stone');
    side(b, e2, a2, l => rect(0, l, 0, top), {wall: 'bronze'}); side(b, e, e2, l => rect(0, l, 0, top), {wall: 'brick'}); side(b, a2, a, l => rect(0, l, 0, top), {wall: 'brick'});
    // a saddle between the side walls behind the gable
    const mf: P3 = [(a[0] + e[0]) / 2, 15.0, (a[1] + e[1]) / 2], mb: P3 = [(e2[0] + a2[0]) / 2, 15.0, (e2[1] + a2[1]) / 2], q = (p: P2): P3 => [p[0], top, p[1]], back0: P3 = [mf[0] + 1.2, 15, mf[2] + 0.1];
    roof(b, [q(a), back0, mb, q(a2)], 'slate'); roof(b, [q(e), q(e2), mb, back0], 'slate'); roof(b, [q(a), q(e), back0], 'slate'); { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([q(e2), q(a2), mb].flat(), 3)); g.computeVertexNormals(); b.add(g, 'bronze'); }
    plate(b, [a, e, e2, a2], 0.01, false, 'stone');
  }
  // court houses without a street front (inferred): two west of the lawn, two at the north side
  const court = (a: P2, e: P2, e2: P2, a2: P2, eave: number, apex: number, door: number, rear = false) => house(b, {a, e, e2, a2, eave, apex, tiles: 'ochre', coping: 'stone', front: courtSide(len(a, e), eave, apex, door), back: {wall: 'bronze', wins: rear ? [win(len(e2, a2) / 2, 1.1, 3.6, 5.3), win(len(e2, a2) / 2, 1.1, 6.6, 7.5)] : []}, left: {wall: 'bronze', wins: rear && eave > 10 ? [5.2, 8.0, 10.3].flatMap(y => [win(1.6, 1.1, y, y + 1.7), win(4.1, 1.1, y, y + 1.7)]) : []}});
  court([-51.5, 28.2], [-53.4, 23.3], [-62.3, 27], [-62.1, 32.4], 9.9, 13.2, 0);
  court([-53.4, 23.3], [-55.3, 16.7], [-61.8, 20.2], [-62.3, 27], 10.0, 13.4, 1);
  court([-62.1, -13.2], [-57, -11.2], [-56, -16.7], [-61.7, -19], 12.4, 15.6, 0, true);
  court([-57, -11.2], [-49.5, -8.3], [-47.4, -13.4], [-53.4, -15.7], 7.6, 11.0, 1, true);
  // the lawn and the stone Beguine on her plinth
  slab(b, LAWN, 0, 0.05, 'green');
  b.box(-19, 0.05, 23, 0.7, 0.4, 0.7, 'stone'); for (const [r0, r1, y0, y1] of [[0.3, 0.14, 0.45, 1.45], [0.14, 0.11, 1.45, 1.85]]) b.add(new T.CylinderGeometry(r1, r0, y1 - y0, 8), 'stone', -19, (y0 + y1) / 2, 23); b.add(new T.SphereGeometry(0.13, 8, 6), 'stone', -19, 1.92, 23);
}
