/**
 * Two building firms' rows in the Frederik Hendrikbuurt: 31 houses of 1887 and 26 of 1898, three windows wide with red front doors.
 * Each firm repeated one house and changed its top or its white stones, so two readings make all seven designs and the one corner house. The front doors stand
 * at the viewer's left; the other half of the houses is the mirror image (rows.ts). Photos: Gemeente Amsterdam, CC BY 4.0.
 */
import {cornice, stripes, type Piece} from '../../landmarks/amsterdam-1870-row';
import {tall, top} from '../../landmarks/amsterdam-1890-row';
import {TRIM} from '../../landmarks/amsterdam-1910-row';
import {archPoints} from '../../landmarks/amsterdam-1900/pieces';
import {box, lid, type Roof} from '../../landmarks/java-builder';
import {brown, keys, read, shade, wedges, type LineHouse, type Read} from '../line.ts';

const TINTS = {ochre: '#e9ebe9', white: '#e6e8e6', frame: '#eceded', pink: '#a9a8a2', red: '#861a24'};
type Pane = [number, number, number, number];

/** The hoisting beam that sticks out over the street. */
const beam = (t: number, y: number): Piece => p => p.box(t - 0.08, t + 0.08, y, y + 0.2, -0.3, 1.5, 'stone');
/** Black wall anchors between the windows. */
const anchors = (ts: number[], ys: number[]): Piece => p => { for (const y of ys) for (const t of ts) p.box(t - 0.07, t + 0.07, y, y + 0.36, 0, 0.05, 'dark'); };
/** White courses only at the two ends of the front, outside the windows. */
const ends = (a: number, z: number, ys: number[]): Piece => (p, W) => { for (const y of ys) { p.box(0, a, y, y + 0.16, 0, 0.04, TRIM); p.box(z, W, y, y + 0.16, 0, 0.04, TRIM); } };
/** A shallow patterned arch over a wide opening. */
const fan = (t: number, w: number, y: number): Piece => p => p.face([[t + w / 2, y], ...archPoints(t, w, y, y + 0.28).reverse()], [], 0.03, 'gold');
/** The red tile band with its row of diamonds. */
const tiles = (y0: number, y1: number): Piece => (p, W) => { p.box(0, W, y0, y1, 0, 0.04, 'gold'); const n = Math.round(W / 0.62), m = (y0 + y1) / 2; for (let i = 0; i < n; i++) { const t = W * (i + 0.5) / n; p.face([[t - 0.2, m], [t, m - 0.2], [t + 0.2, m], [t, m + 0.2]], [], 0.055, 'canopyGlass'); } };

const house = (id: string, pand: string, brick: string, o: Read, tints: LineHouse['tints'] = {}): LineHouse => { const k = brown(brick); return read(id, pand, k, o, {...TINTS, greyBrick: shade(k, 0.86), ...tints}); };

/** 1887, Van Houweningenstraat and round it. */
const of1887 = (id: string, pand: string, at: [number, number], o: {white: boolean; gable?: boolean; /** front doors side by side */ doors?: number}): LineHouse => {
  const t = [0.92, 2.34, 3.74], s: Read['s'] = [[4.45, 6.25], [7.35, 9.15], [10.25, 12.0]], g: Pane[] = [[2.92, 0.82, 1.35, 3.4], [3.84, 0.82, 1.35, 3.4]];
  const roof: [Roof, number] = o.gable ? [top([[2.3, 0.0], [2.2, 0.55], [0.32, 3.55], [0.32, 3.9]], [0.25, 1.35], {w: 0.75, n: 1, coping: 'greyBrick'}), 2.34] : [tall(2.1, 1.3), 2.34];
  return house(id, pand, '#6d5648', {at, W: 4.7, t, w: 0.86, s, e: o.gable ? 13.9 : 14.65, ...(o.gable ? {} : {h: 1.85, gap: 0}), up: 0.4, foot: 3.9, r: [roof], leaf: 'red', doors: [[0.28, o.doors ?? 2, 0.78]], doorTop: 3.4, g, plinth: 1.05,
    ...(o.white ? {wedges: [0, 1, 2]} : {}),
    more: (x, y) => [beam(x(2.34), y(o.gable ? 16.9 : 16.1)), anchors([0.18, 1.63, 3.04, 4.5].map(x), [6.55, 9.45, 12.25].map(y)),
      ...(o.white ? [ends(x(0.4), x(4.26), [5.65, 8.55, 11.4].map(y)), wedges([x(1.1), x(3.38)], [y(3.45)], 1.7)] : []),
      ...(o.gable ? [keys(t.map(x), s.map(q => y(q[1])), 1.0), wedges([x(1.1), x(3.38)], [y(3.45)], 1.7)] : [])]});
};
/** 1898, all in the metres of the first photo; `left` is where the house stands on its own. Gillis van Ledenberchstraat and Rombout Hogerbeetsstraat. */
const of1898 = (id: string, pand: string, left: number, o: {tiles: boolean; roof: Roof}): LineHouse => {
  const t = [1.2, 2.7, 4.18], s: Read['s'] = [[4.6, 6.4], [7.5, 9.3], [10.35, 12.2]];
  return {...house(id, pand, '#6a5049', {at: [0.15, 0.6], W: 4.95, t, w: 0.98, s, e: 14.65, up: 0.4, heads: ['field', 'field', 'flat'], ...(o.tiles ? {} : {h: 1.7, gap: 1.55}), foot: 4.0, r: [[o.roof, 2.65]], leaf: 'red', doors: [[0.5, 2, 0.78]], doorTop: 3.4,
    wedges: [2], g: [[3.24, 0.86, 1.45, 3.4], [4.2, 0.86, 1.45, 3.4]], plinth: 1.05,
    more: (x, y) => [stripes(t.map(x), [4.42, 5.6, 7.3, 8.5, 10.2, 11.6].map(y), 1.2), keys(t.map(x), [6.42, 9.32].map(y), 1.0, 0.27), fan(x(1.35), 1.75, y(3.46)), fan(x(3.72), 1.85, y(3.46)), keys([x(1.35), x(3.72)], [y(3.46)], 1.8, 0.28),
      anchors([0.42, 1.95, 3.44, 4.88].map(x), [6.75, 9.65, 12.5].map(y)), beam(x(2.65), y(16.1)), ...(o.tiles ? [cornice(y(14.65), 0.62, 0), tiles(y(13.0), y(14.03))] : [])]},
  {gold: '#8f5a42', canopyGlass: '#c9a677'}), left};
};
const gable1898 = house('fh-1898-gable', '0363100012157716', '#6a5049', {at: [0.17, 0.6], W: 5.15, t: [1.05, 2.72, 4.42], w: 1.05, s: [[4.6, 6.4], [7.5, 9.3], [10.35, 12.2]], e: 14.0, up: 0.9, heads: ['field', 'field', 'field'], foot: 4.1, paint: 'concrete', leaf: 'red', doors: [[3.3, 2, 0.78]], doorTop: 3.4, g: [[1.1, 1.0, 1.5, 3.4], [2.6, 1.0, 1.5, 3.4]], plinth: 1.05,
  r: [[top([[2.5, 0.0], [2.35, 0.8], [0.85, 4.1], [0.85, 4.4]], [0.15, 1.3], {w: 1.0, n: 2, coping: 'greyBrick'}), 2.72]],
  more: (x, y) => [stripes([1.05, 2.72, 4.42].map(x), [4.42, 5.6, 7.3, 8.5, 10.2, 11.6].map(y), 1.25), keys([1.05, 2.72, 4.42].map(x), [6.42, 9.32, 12.22].map(y), 1.05, 0.27), fan(x(2.72), 1.0, y(15.45)), keys([x(2.72)], [y(15.45)], 1.0, 0.28), beam(x(2.72), y(17.4)),
    p => { p.box(0, 5.15, y(13.55), y(14.0), 0, 0.08, 'canopyGlass'); for (const t of [0.22, 4.93]) p.box(t - 0.22, t + 0.22, y(13.3), y(14.9), 0, 0.25, 'greyBrick'); }]}, {gold: '#8f5a42', canopyGlass: '#c9a677', concrete: '#8d8c85'});

/** The corner house: three windows a storey in the other wall, bricked-up ones beside them. */
const side1887 = read('fh-1887-corner', '', '#000000', {at: [0, 0.75], W: 8.4, t: [3.85, 5.25, 6.65], w: 0.9, s: [[4.45, 6.25], [7.35, 9.15], [10.25, 12.0]], e: 14.65, h: 1.85, gap: 0, foot: 3.9, g: [3.85, 5.25, 6.65].map((t): Pane => [t, 0.9, 1.5, 3.3]), plinth: 1.05,
  more: (x, y) => [anchors([0.3, 1.8, 3.1, 4.55, 5.95, 7.3].map(x), [3.75, 6.55, 9.45, 12.25].map(y))]}).line;

export const frederikHendrik: LineHouse[] = [
  {...of1887('fh-1887-corner', '0363100012165776', [0, 0.75], {white: false, doors: 1}), W: 5.2, deep: 8.4, side: {end: 1, line: side1887}},
  of1887('fh-1887-white-stones', '0363100012157692', [0, 0.75], {white: true}),
  of1887('fh-1887-plain', '0363100012159135', [0, 0.75], {white: false}),
  of1887('fh-1887-gable', '0363100012159954', [0, 0.75], {white: false, gable: true}),
  of1898('fh-1898-tiles', '0363100012156097', 0.15, {tiles: true, roof: lid(1.75, 1.05)}),
  of1898('fh-1898-white-cornice', '0363100012162901', -0.55, {tiles: false, roof: lid(1.75, 1.05)}),
  of1898('fh-1898-brick-hoist', '0363100012155828', 0.15, {tiles: true, roof: box(2.4, 1.0)}),
  gable1898,
];
