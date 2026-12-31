/**
 * DANZIGERKADE 2 (BAG pand 0363100012242103, 2015): offices in a frame of rust-red steel under a saw-tooth roof of six sheds, with strips of
 * glass, open terraces cut out of the front, a tall glass lobby and red slats along the ground. The end walls are plain red panels. Read from
 * straightened Gemeente Amsterdam panoramas of 2024-2025 (CC BY 4.0) with 3DBAG heights.
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './modern-front-kit';
import {beginParts, box, buildMass, crest, endParts, front, placer, type Item} from './newbuild-kit';
import {sheet, strip, type Gap} from './glass-office-parts';
import source from './danzigerkade-2-footprints.json';

const SE: P2 = [-443.7, 247.48], NE: P2 = [-452.24, 277.98], NW: P2 = [-479.46, 270.32], SW: P2 = [-470.86, 239.82], L = 31.67;
const open = (a: number, z: number, y0: number, y1: number, deep: number): Item => ({t: (a + z) / 2, w: z - a, y: [y0, y1], kind: 'loggia', deep, rail: 'glass', railC: 'bronze', c: 'bronze'});
const line = (y0: number, y1: number, gaps: Gap[] = []): Item[] => strip(0.5, L - 0.5, y0, y1, 1.55, {gaps});
/** Saw-tooth: the high side of every shed looks north. */
const teeth = (north: boolean): [number, number][] => Array.from({length: 6}, (_, k): [number, number][] => { const a = L * k / 6, z = L * (k + 1) / 6; return north ? [[a + (k ? 0.01 : 0), 30.2], [z, 28.4]] : [[a + (k ? 0.01 : 0), 28.4], [z, 30.2]]; }).flat();
const floors = (ys: number[]): [number, number, number, number, number, 'brick'][] => ys.map(y => [0, L, y - 0.3, y + 0.3, 0.14, 'brick']);

const EAST = sheet('brick', [
  {t: 6.1, w: 10.8, y: [0.08, 3.3], kind: 'gate'}, ...strip(0.7, 11.5, 3.7, 7.3, 1.8),
  {t: 16.7, w: 9, y: [0.08, 6.7], kind: 'hollow', deep: 1.2, c: 'dark'}, {t: 26.35, w: 9.4, y: [0.08, 6.7], kind: 'hollow', deep: 1.2, c: 'dark'},
  ...line(8.5, 11.5, [[9.7, 20.5]]), open(9.8, 20.4, 8.4, 11.5, 2.3), ...line(12.1, 15.2, [[9.7, 20.5]]), open(9.8, 20.4, 12.1, 15.2, 2.3),
  open(0.6, 10.5, 16.3, 19.3, 2.2), open(10.8, 20.8, 16.3, 19.3, 2.2), open(21.1, 31, 16.3, 19.3, 2.2),
  ...line(20, 23, [[9.5, 21.5]]), open(9.6, 21.4, 20, 23, 2.3), ...line(23.6, 27.2, [[9.5, 21.5]]), open(9.6, 21.4, 23.6, 27.2, 2.3)],
{gate: 'bronze', boxes: floors([7.85, 11.8, 15.75, 19.65, 23.3])});
const WEST = sheet('brick', [
  ...[0, 1, 2, 3, 4, 5].map((k): Item => ({t: 2.9 + k * 5.17, w: 4.5, y: [0.08, 3], kind: 'gate'})),
  ...line(4.2, 7.4, [[0.5, 5.3]]), open(0.6, 5.2, 4.2, 7.4, 1.8), ...line(8.3, 11.2, [[19.7, 24.8]]), open(19.8, 24.7, 8.3, 11.2, 1.8), ...line(12.1, 15),
  ...line(15.8, 18.8, [[0.4, 7.4]]), open(0.6, 7.3, 15.8, 18.8, 1.8), ...line(19.7, 22.5, [[12.4, 20.1]]), open(12.5, 20, 19.7, 22.5, 2.2), ...line(23.3, 27.2, [[12.4, 20.1]]), open(12.5, 20, 23.3, 27.2, 2.2)],
{gate: 'bronze', boxes: floors([3.7, 7.85, 11.65, 15.4, 19.25, 22.9])});

export function buildDanzigerkade2(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor); beginParts();
  buildMass(b, at, {ring: [SE, NE, NW, SW], sink: 0, top: 28.4, c: 'brick', walls: [EAST, 'plain', WEST, 'plain'], roof: 'slate'});
  const E = front(at, SE, NE), W = front(at, NW, SW);
  crest(b, E, 28.4, teeth(false), 14.1, 'brick'); crest(b, W, 28.4, teeth(true).map(([t, y], k): [number, number] => [t, k % 2 ? 28.4 : 30.2] as [number, number]), 14.1, 'brick');
  // the lobby: glass behind the columns, a door in the middle
  for (const [a, z] of [[12.2, 21.2], [21.65, 31.05]]) {
    box(b, E, a + 0.05, z - 0.05, 0.1, 6.6, -1.15, -1.0, 'glass');
    for (let k = 0; k <= 5; k++) { const t = a + 0.1 + (z - a - 0.3) * k / 5; box(b, E, t, t + 0.1, 0.1, 6.6, -1.0, -0.9, 'dark'); }
    box(b, E, a + 0.1, z - 0.1, 2.75, 2.9, -1.0, -0.9, 'dark');
  }
  // joints between the panels of the end walls
  for (const F of [front(at, NE, NW), front(at, SW, SE)]) box(b, F, 0.1, F.len - 0.1, 16.9, 16.98, 0, 0.045, 'bronze');
  endParts(b);
}
