/** Parts of the Weteringschans and Vondelstraat fronts that the row kits did not have, for a line in designs/. */
import type {Piece} from '../landmarks/amsterdam-1870-row';
import {hoistDormer} from '../landmarks/amsterdam-plaster-row';
import {BRICK, TRIM} from '../landmarks/amsterdam-1910-row';
import {archPoints, rect, type Col, type Look, type Pt} from '../landmarks/amsterdam-1900/pieces';
import type {Roof} from '../landmarks/java-builder';
import {brown, read, shade, type LineHouse, type Read} from './line.ts';

/** Plaster and timber as the game has to be given them to come out white. */
export const WHITE: NonNullable<LineHouse['tints']> = {ochre: '#e9ebe9', white: '#e6e8e6', frame: '#eceded', pink: '#a9a8a2'};
/** A house off its photo; its brick is browner than the photo unless `sun` says how much of the sun to take out. */
export const house = (id: string, pand: string, brick: string, o: Read, tints: LineHouse['tints'] = {}, sun?: number): LineHouse => { const k = brown(brick, sun); return read(id, `0363100012${pand}`, k, o, {...WHITE, greyBrick: shade(k, 0.86), ...tints}); };

/** A white light over the front doors: arched panes side by side under a pointed or flat lid. */
export const shrine = (t: number, w: number, y: number, h = 1.0, n = 2, point = true): Piece => p => {
  const a = t - w / 2, z = t + w / 2, s = (w - 0.3) / n, holes = Array.from({length: n}, (_, i): Pt[] => { const m = a + 0.15 + s * (i + 0.5), q = s - 0.12; return [[m - q / 2, y + 0.14], [m + q / 2, y + 0.14], ...archPoints(m, q, y + h - 0.14 - q / 2, y + h - 0.12).reverse()]; });
  p.slab(rect(a, z, y, y + h), 0.02, 0.12, TRIM, holes); p.face(rect(a + 0.08, z - 0.08, y + 0.08, y + h - 0.08), [], 0.03, 'glass');
  p.box(a - 0.14, z + 0.14, y - 0.12, y + 0.06, 0, 0.24, TRIM); p.box(a - 0.12, z + 0.12, y + h, y + h + 0.12, 0, 0.24, TRIM); if (point) p.slab([[a - 0.12, y + h + 0.12], [z + 0.12, y + h + 0.12], [t, y + h + 0.62]], 0, 0.2, TRIM); };
/** A white dormer with scrolled sides on the cornice. */
export const scrolled = (up: number, w = 1.2, top: 'point' | 'bow' = 'point'): Roof => (m, e) => ({more: p => { const y0 = e + 0.1, y1 = e + up - 0.28; hoistDormer(m, w + 0.2, y0, y1, top)(p, 0); p.box(m - w / 2, m + w / 2, y1 - 0.18 - (y1 - y0) * 0.24, y1, 0, 0.05, TRIM); for (const s of [-1, 1]) { const x = m + s * w / 2, q: Pt[] = [[x, y0], [x + s * 0.52, y0], [x + s * 0.5, y0 + 0.3], [x + s * 0.24, y0 + 0.5], [x + s * 0.14, y1 - 0.4], [x, y1 - 0.2]]; p.slab(s > 0 ? q : [...q].reverse(), -0.08, 0.03, TRIM); } }});
/** A white dormer straight up from the cornice. */
export const boxed = (up: number, w = 1.4, top: 'point' | 'bow' | 'flat' = 'flat'): Roof => (m, e) => ({more: hoistDormer(m, w, e + 0.1, e + up - 0.2, top)});
/** Short white stones on both sides of the windows. */
export const stubs = (ts: number[], ys: number[], w: number, c: Col = TRIM): Piece => p => { for (const y of ys) for (const t of ts) for (const s of [-1, 1]) { const x = t + s * (w / 2 + 0.16); p.face(rect(x - 0.12, x + 0.12, y, y + 0.18), [], 0.04, c); } };
/** A white ring over a round window head. */
export const rings = (ts: number[], w: number, head: number, c: Col = TRIM, th = 0.2, flat = c === 'greyBrick'): Piece => p => { for (const t of ts) { const s = head - w / 2, a = archPoints(t, w + 0.04, s, head + 0.02), z = archPoints(t, w + 0.04 + 2 * th, s, head + 0.02 + th); const band = [...a, ...z.reverse()]; if (flat) p.face(band, [], 0.03, c); else p.slab(band, 0, 0.09, c); } };
/** Corner stones flat on the wall, long and short by turns. */
export const flatQuoins = (ts: number[], y0: number, y1: number): Piece => p => { const n = Math.round((y1 - y0) / 0.5), h = (y1 - y0) / n; for (const t of ts) for (let i = 0; i < n; i++) { const w = i % 2 ? 0.2 : 0.3; p.face(rect(t - w, t + w, y0 + i * h + 0.03, y0 + (i + 1) * h - 0.03), [], 0.05, TRIM); } };
/** Every other pane of a wide window, side by side: [middle, width of one, sill, head] for each. */
export const panes = (m: number, n: number, w: number, sill: number, head: number): [number, number, number, number][] => Array.from({length: n}, (_, i) => [m + (i - (n - 1) / 2) * w, w - 0.08, sill, head]);
/** A white lid on two scrolls over a window. */
export const hoods = (ts: number[], w: number, y: number, kind: 'flat' | 'point' | 'bow' = 'flat'): Piece => p => { for (const t of ts) { const a = t - w / 2 - 0.2, z = t + w / 2 + 0.2; for (const x of [a + 0.06, z - 0.18]) p.box(x, x + 0.12, y - 0.1, y + 0.16, 0, 0.16, TRIM); p.box(a, z, y + 0.16, y + 0.3, 0, 0.26, TRIM);
  if (kind === 'point') p.slab([[a, y + 0.3], [z, y + 0.3], [t, y + 0.62]], 0, 0.22, TRIM); if (kind === 'bow') p.slab([[a, y + 0.3], [z, y + 0.3], ...[0.8, 0.5, 0.2].map((f): Pt => [a + (z - a) * f, y + 0.3 + 0.32 * Math.sin(Math.PI * f)])], 0, 0.22, TRIM); } };
/** A front of smooth paint: plaster has no bricks. */
export const SMOOTH: Look = {...BRICK, wall: 'white', arch: 'white'};
/** A hoist that breaks through the cornice: its wall `c` from y0 to y1 with a window of two lights, and a lid. */
export const through = (t: number, w: number, y0: number, y1: number, glass: Pt, c: Col, lid: 'point' | 'flat'): Piece => p => { const g = Math.min(w - 0.4, 1.25) / 2, o = 0.6;
  p.box(t - w / 2, t + w / 2, y0, y1, -0.6, o, c); p.face(rect(t - g - 0.08, t + g + 0.08, glass[0] - 0.08, glass[1] + 0.08), [], o + 0.012, TRIM); for (const s of [-1, 1]) p.face(rect(t + s * (g / 2 + 0.02) - g / 2 + 0.04, t + s * (g / 2 + 0.02) + g / 2 - 0.04, glass[0], glass[1]), [], o + 0.024, 'glass');
  const a = t - w / 2 - 0.4, z = t + w / 2 + 0.4; p.slab(lid === 'flat' ? rect(a + 0.15, z - 0.15, y1, y1 + 0.3) : [[a, y1 - 0.1], [z, y1 - 0.1], [z, y1 + 0.35], [t, y1 + 1.15], [a, y1 + 0.35]], -0.8, o + 0.4, TRIM); };
/** A white roof edge that sticks out over a gable: its line from left to right, how wide the board is and how far it comes forward. */
export const overhang = (line: Pt[], h = 0.45, out = 0.75, c: Col = TRIM): Piece => p => { for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]]; p.slab([[a[0], a[1] - h], [b[0], b[1] - h], b, a], -0.3, out, c); } };
