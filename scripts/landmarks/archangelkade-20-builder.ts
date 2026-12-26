/**
 * THE STUDENT HOTEL, Archangelkade 20 and Moermanskkade 71 (BAG pand 0363100012252532, 2020): rooms round a high court, clad in slate-dark panels of three
 * tones laid at random, stepping up a storey at a time from the north-east corner to nine storeys on the west side. The rooms hang
 * over a glass ground floor whose ceiling steps up too, to three storeys high at the north-east corner, where a steel frame stands on the roof. Read
 * from straightened Gemeente Amsterdam panoramas of 2021-2025 (CC BY 4.0), the steps from 3DBAG; replaces a shell with blank walls. The
 * operator's name is left out.
 */
import type {BuildingTools} from './cultural-builders';
import {beginParts, box, buildMass, endParts, front, placer, plot, slab, type Design, type Item, type MassWall} from './newbuild-kit';
import source from './archangelkade-20-footprints.json';

type Boxes = NonNullable<Design['boxes']>;
/** t west along the north front, v south into the block. */
const H = plot([-859.13, 489.89], [-935.77, 463.3]), W = 81.12, D = 56.85, IN = 1.5;
/** Room windows 3.5 m apart and, between them, panels in the other two tones. */
const rooms = (L: number, from: number, top: number, seed: number, court = false): Design => {
  const n = Math.max(1, Math.round(L / 3.5)), s = L / n, items: Item[] = [], boxes: Boxes = [];
  for (let r = 0; r < 9; r++) {
    const c = 7.2 + 2.97 * r; if (c - 0.95 < from + 0.1 || c + 0.95 > top - 0.35) continue;
    for (let k = 0; k < n; k++) {
      const j = (k * 7 + r * 5 + seed * 3 + k * r) % 11, t = s * (k + 0.5) + ((r + k) % 2 ? 0.14 : -0.14); if (t - 0.85 < 0.1 || t + 0.85 > L - 0.1) continue;
      items.push({t, w: 1.6, y: [c - 0.85, c + 0.8], cols: 1, bars: [0.27]});
      if (!court && j < 8) { const a = t + 0.95, z = Math.min(L - 0.05, t + s - 1.1); if (z - a > 0.5) boxes.push([a, z, c - 0.85 + (j % 4) * 0.35, c - 0.85 + (j % 4) * 0.35 + (j % 3 ? 0.62 : 0.95), 0.045, j % 2 ? 'greyBrick' : 'blue']); }
    }
  }
  return {wall: court ? 'greyBrick' : 'brick', floors: [0], cols: [], frame: 'dark', edge: 0.12, depth: 0.16, items, boxes, coping: [0.12, 0.05, 'dark']};
};
/** The glass foot: tall panes with slim light mullions; `solid` stretches are pale brick, `doors` white frames. */
const foot = (L: number, top: number, solid: [number, number][] = [], doors: number[] = []): Design => {
  const h = top - 0.34 - 0.15, m = Math.max(1, Math.round(h / 3.9)), rows = Array.from({length: m}, (_, k): [number, number] => [0.15 + h * k / m + (k ? 0.18 : 0), 0.15 + h * (k + 1) / m]);
  const items: Item[] = [], walls = [...solid, [L, L] as [number, number]]; let s = 0.15;
  for (const [a, z] of walls) {
    if (a - s > 1) { const n = Math.max(1, Math.round((a - s) / 6)), w = (a - s) / n; for (let k = 0; k < n; k++) {
      const p = s + w * k, d = doors.find(x => x > p + 1.1 && x < p + w - 1.1), run = (x: number, y: number) => { if (y - x > 0.5) items.push({t: (x + y) / 2, w: y - x - 0.18, y: rows[0], cols: Math.max(1, Math.round((y - x) / 1.35))}, ...rows.slice(1).map(r => ({t: (x + y) / 2, w: y - x - 0.18, y: r, cols: Math.max(1, Math.round((y - x) / 1.35))}))); };
      if (d) { run(p, d - 1); items.push({t: d, w: 1.88, y: [0.06, 2.75], cols: 2, frame: 'white', edge: 0.14}, {t: d, w: 1.88, y: [2.92, top - 0.34], cols: 1}); run(d + 1, p + w); } else run(p, p + w);
    } }
    s = z;
  }
  return {wall: 'stone', floors: [0], cols: [], frame: 'frame', edge: 0.06, depth: 0.12, items};
};

export function buildArchangelkade20(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor); beginParts(); let seed = 0;
  /** A block of rooms; for each side (north, west, south, east) the height its wall shows from, or null where another block stands. A `c` marks the court. */
  const block = (t0: number, t1: number, v0: number, v1: number, y0: number, top: number, s: (number | null | ['c', number])[]) => buildMass(b, at, {ring: slab(H, t0, t1, v0, v1), y0, top, c: 'brick', soffit: 'pink', walls: s.map((f, i): MassWall => {
    const L = i % 2 ? v1 - v0 : t1 - t0; seed++; if (f === null) return 'none'; const court = Array.isArray(f), from = Array.isArray(f) ? f[1] : f;
    return {d: rooms(L, from, top, seed, court), from};
  })});
  const c = (y: number): ['c', number] => ['c', y];
  // the north-east corner and the east wing
  block(0, 7.2, 0, 14, 11.2, 18.1, [11.2, null, null, 11.2]); block(7.2, 16, 0, 14, 8.1, 18.1, [8.1, 15, null, null]); block(0, 16, 14, 28.3, 8.1, 18.1, [null, c(8.1), 15, 8.1]);
  buildMass(b, at, {ring: slab(H, 0, 7.2, 13.98, 14.1), y0: 8.1, top: 11.3, c: 'brick', walls: ['plain', 'none', 'none', 'none']}); buildMass(b, at, {ring: slab(H, 7.1, 7.22, 0, 14), y0: 8.1, top: 11.3, c: 'brick', walls: ['none', 'none', 'none', 'plain']});
  block(0, 16, 28.3, 49, 5, 15, [5, c(5), null, 5]); block(0, 9.3, 49, D, 5, 15, [null, null, 5, 5]);
  // the north range, a storey higher at every step to the west, higher again behind
  block(16, 22.6, 0, 16, 5, 15, [5, null, c(5), 5]);
  for (const [t0, t1, top] of [[22.6, 36.8, 18.1], [36.8, 50.8, 21], [50.8, 65, 24]] as const) { block(t0, t1, 0, 7.5, 5, top, [5, null, null, top - 3]); block(t0, t1, 7.5, 16, 5, top + 3, [top, null, c(5), top - (t0 < 30 ? 3 : 0)]); }
  // the west wing
  block(65, W, 0, 21, 4.6, 27, [4.6, 4.6, null, 24]); block(65, W, 21, 28.5, 4.6, 30, [27, 4.6, null, c(5)]); block(65, W, 28.5, D, 7.6, 30, [7.6, 7.6, 7.6, c(7.6)]);
  buildMass(b, at, {ring: slab(H, 65, 65.12, 28.4, 40.5), y0: 5, top: 7.7, c: 'greyBrick', walls: ['none', 'none', 'none', 'plain']});
  buildMass(b, at, {ring: slab(H, 65, W, 28.38, 28.5), y0: 4.6, top: 7.7, c: 'brick', soffit: 'pink', walls: ['none', 'none', 'plain', 'none']});
  // the south range
  for (const [t0, t1, top] of [[50.8, 65, 27], [36.8, 50.8, 24], [23, 36.8, 21], [9.3, 23, 18.1]] as const) { block(t0, t1, 49, D, 5, top, [null, null, 5, top - 3]); block(t0, t1, 40.3, 49, 5, top + 3, [c(5), null, top, top - (t0 < 10 ? 3 : 0)]); }
  buildMass(b, at, {ring: slab(H, 15.9, 65.1, 15.9, 40.4), y0: 4.8, top: 5.02, c: 'stone', roof: 'green', walls: ['none', 'none', 'none', 'none']});
  // the glass foot, one length for every height of the ceiling over it
  const strip = (side: 'N' | 'W' | 'S' | 'E', a: number, z: number, top: number, d: Design) => {
    const deep = 2.5, r = side === 'N' ? slab(H, a, z, IN, IN + deep) : side === 'S' ? [H(z, D - IN), H(a, D - IN), H(a, D - IN - deep), H(z, D - IN - deep)] : side === 'W' ? [H(W - IN, a), H(W - IN, z), H(W - IN - deep, z), H(W - IN - deep, a)] : [H(IN, z), H(IN, a), H(IN + deep, a), H(IN + deep, z)];
    buildMass(b, at, {ring: r, top: top + 0.01, c: 'stone', walls: [d, 'none', 'none', 'none']});
  };
  strip('N', IN, 7.2, 11.2, foot(5.7, 11.2)); strip('N', 7.2, 16, 8.1, foot(8.8, 8.1)); strip('N', 16, 40, 5, foot(24, 5, [[7, 8.5], [15.5, 17]]));
  strip('N', 40, 65, 5, {wall: 'concrete', floors: [0], cols: [], frame: 'dark', items: [{t: 13.5, w: 3.6, y: [0.06, 3], kind: 'hollow', deep: 0.7, c: 'dark'}, {t: 21, w: 5, y: [0.06, 4], kind: 'gate'}, {t: 5, w: 5.4, y: [0.4, 4.2], cols: 4}]}); strip('N', 65, W - IN, 4.6, foot(14.6, 4.6, [[0, 6.5]]));
  strip('W', IN, 28.5, 4.6, foot(27, 4.6, [[0, 6.2]], [9.6, 22.6])); strip('W', 28.5, D - IN, 7.6, foot(26.85, 7.6, [], [9.5, 20.5]));
  strip('S', 65, W - IN, 7.6, foot(14.6, 7.6, [], [6])); strip('S', IN, 65, 5, foot(63.5, 5, [[0, 9], [17, 18.5], [39, 45], [52, 53.5]], [12, 58]));
  strip('E', 28.3, D - IN, 5, foot(27, 5, [[4, 5.6]], [8, 15.5])); strip('E', 14, 28.3, 8.1, foot(14.3, 8.1, [], [8.5])); strip('E', IN, 14, 11.2, foot(12.5, 11.2, [], [7.5]));
  // the steel frame round the court on the north-east roof
  const F = front(at, H(0, D), H(0, 0)), t0 = D - 26, t1 = D - 3, n = 5, y0 = 18.1, y1 = 24.5, d = 13.6, w = 0.32;
  for (const o of [0, -d]) { for (let k = 0; k <= n; k++) { const t = t0 + (t1 - t0 - w) * k / n; box(b, F, t, t + w, y0, y1 - w, o - w - 0.25, o - 0.25, 'bronze'); } box(b, F, t0, t1, y1 - w, y1, o - w - 0.25, o - 0.25, 'bronze'); }
  for (const t of [t0, t1 - w]) { box(b, F, t, t + w, y1 - w, y1, -d - 0.25, -w - 0.25, 'bronze'); for (const o of [-4.8, -9.3]) box(b, F, t, t + w, y0, y1 - w, o - w, o, 'bronze'); }
  endParts(b);
}
