import type {BuildingTools} from './cultural-builders';
import {poly, roofHeightAt, slab} from './nearbar-kit';
import {addPolys, flushFaces, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, retailBay, roofSlope, stripDormer, type Front, type P2, type Win} from './hand-block-kit';
import {type Shell} from './harmoniehof-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls, toRing} from './multi-pand-shell-prepare';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {mergeCoplanar} from '../pand-reference/union-footprint';
import waalSource from './nieuwen-amstel-waalstraat-footprints.json';
import oostSource from './nieuwen-amstel-churchill-oost-footprints.json';
import westSource from './nieuwen-amstel-churchill-west-footprints.json';
import maasSource from './nieuwen-amstel-maasstraat-footprints.json';

/**
 * B. van den Nieuwen Amstel jr.'s 1927 housing on the Churchill-laan between the Waalstraat and the Maasstraat (Rivierenbuurt,
 * Plan Zuid, Amsterdam-Zuid; ordekaart object 10821, orde 2, 42 BAG panden in artifacts/blocks/candidates.json). Split in four on
 * the whole complex's frame (block-complex-prepare --complex --surface-pand --party=shell):
 *  - nieuwen-amstel-waalstraat: Waalstraat 40-46, Jekerstraat 4-8 and Churchill-laan 41-45 (10 panden);
 *  - nieuwen-amstel-churchill-oost: Churchill-laan 47-75 (13 panden);
 *  - nieuwen-amstel-churchill-west: Churchill-laan 77-97 (8 panden);
 *  - nieuwen-amstel-maasstraat: Churchill-laan 99-113 and Maasstraat 27-31 (11 panden).
 * Read off the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of scripts/landmarks/nieuwen-amstel-*-brief.md (50 px per metre,
 * the crop's bottom row at the street), positions in `LAYOUTS` in metres from each crop's left end:
 *  - four storeys of purple-brown brick under steep red pantile roofs with small white dormers, the eaves at 12.2 m on a deep
 *    cream boarded overhang (fascia 12.2-12.55 m, 0.85 m out); a brick course under the top storey at 9.6 m;
 *  - the 12.6 m bays between the stair towers: six ground windows on a 1.94 m pitch, two storeys of a 1.4 m two-light window, two
 *    2.5 m four-light windows and a 1.4 m window, the top storey six 1.6 m windows under the eaves (oost w03-5);
 *  - the stair towers, 5.5 m wide and 1.6 m proud: four red-brown doors in a recess under a white canopy at 3.2 m, two slender
 *    strips of small lights from 4.5 to 12.05 m between toothed brick, a steep brick gable to 17.9 m over the eaves (oost w08-359).
 * Fronts no crop was read for (the court) take the storey rows on a plain grid.
 */
const C = {brick: 'brick', plinth: 'greyBrick', frame: 'frame', eaves: 'stone', canopy: 'concrete', door: 'dark', tile: 'red',
  flat: 'slate', glass: 'glass'} as const satisfies Record<string, Col>;

type Src = Shell & {bagId: string; extraBagIds: string[]; surfacePand: number[]; complexRings: number[][][]};
type Row = [number, number];

/** storey rows (oost w03-5): ground, first, second, top */
const G: Row = [1.24, 3.14], S1: Row = [4.34, 5.74], S2: Row = [7.26, 8.64], S3: Row = [10.12, 11.68];
const COURSE = 9.6, SOFFIT = 12.2, FASCIA = 12.55, EAVES_OUT = 0.85;
const WIN = (h: number, cols: number, o: Partial<OpenOpts> = {}): OpenOpts => ({depth: 0.18, edge: 0.08, bar: 0.06, frame: C.frame, cols, bars: [h * 0.72], ...o});

/**
 * An explicit front: `a`, `b` the crop's ends (hand-block-walls.ts --union), elements `kind:s[:...]` with s in metres from a.
 *  B:s        a whole 12.6 m bay from s (windows, dormers, eaves, the course);
 *  T:s        a whole 5.5 m stair tower from s (P, two L, the dentils, the canopy);
 *  P:s:w      the four-door recess at the tower foot (centre s, width w); L:s a slender strip of small lights (4.5-12.05 m);
 *  Z:s0:s1    toothed brick either side of a pair of strips (s0, s1 the two columns of teeth) with corbel and lintel;
 *  K:s0:s1:y[:out[:h]] a white concrete canopy slab with its top at y;
 *  R:s0:s1:y  a brick ledge 0.3 m out with its top at y (the projecting ground storeys);
 *  E:s0:s1[:soffit[:0]] the cream boarded eaves (default soffit 12.2 m; the pantile skirt up to the 3DBAG wall top unless 0) with
 *             the brick course under the top storey (default soffit only);
 *  g:s[:w] ground window; w:s[:w] window on both middle storeys; u:s[:w] top-storey window;
 *  x:s:w:y0:y1[:cols] any window; D:s:w a red-brown door (0.2-2.75 m); S:s:w[:y0:y1] a white-framed shop window (SB:s:w:y0:y1[:depth]: the same span as an open retail bay, live retail 2026-12-17); d:s:w[:out[:sill]]
 *             a dormer (its front `out` behind the wall line, default 0.35 m; its lights `sill` over its foot, default 0.15 m);
 *  Y:s:w:y0:y1 a loggia: an opening 1.1 m deep with its glazed back;
 *  M:s0:s1:y0:y1 a pantile panel 5 cm proud of the wall (the mansard storey of a corner block where the 3DBAG wall runs up);
 *  A:s:w an attic window in the mansard storey (10.4-11.7 m) with a broad white surround.
 */
/** `bands`: the front's colour bands bottom-up (top, slot) where it is not plinth-and-brick (the mansard storeys of the west part). */
type Layout = {tag: string; a: P2; b: P2; els: string; bands?: [number, string][]};
/** Elements read off a second crop of the same front line, moved by `ds` (its start on the first crop's line). */
const shift = (ds: number, els: string) => els.split(/\s+/).filter(Boolean).map(t => { const [k, ...v] = t.split(':'); return [k, ...v.map((x, i) => (i === 0 || (k === 'Z' || k === 'K' || k === 'R' || k === 'E') && i === 1 ? String(+(Number(x) + ds).toFixed(3)) : x))].join(':'); }).join(' ');
/** Waalstraat w01-95, read at 48.3 px/m and mapped onto the 3DBAG piece ends (the gable 6.29-11.0 m, the block's end 33.63 m). */
const WAAL = (() => {
  const m = (x: number) => +(6.29 + (x - 7.25) * 1.0247).toFixed(2);
  const t: string[] = [];
  for (const [c, w] of [[9.45, 2.45]]) for (const y of ['10.1:11.5', '7.1:8.5', '4.2:5.5', '1.1:2.5']) t.push(`x:${m(c)}:${w}:${y}:4`);
  t.push(`x:${m(9.4)}:0.5:13.8:15.0:1`);
  for (const [c, w] of [[13.4, 2.1], [16.4, 2.4], [19.0, 1.45], [21.2, 1.55], [23.3, 1.45], [25.4, 1.45], [28.2, 2.6], [31.2, 2.6]]) t.push(`x:${m(c)}:${w}:9.9:11.5`);
  for (const [c, w] of [[13.7, 1.45], [15.8, 1.45], [20.0, 2.6], [24.2, 2.5], [28.4, 1.5], [30.5, 1.45]]) t.push(`x:${m(c)}:${w}:4.45:5.5 x:${m(c)}:${w}:7.0:8.5`);
  for (const c of [12.3, 13.0, 16.4, 17.2, 26.85, 27.6]) t.push(`D:${m(c)}:0.65`);
  t.push(`D:${m(31.0)}:0.5`, `x:${m(20.1)}:2.5:1.0:2.5:4`, `x:${m(24.2)}:2.5:1.0:2.5:4`);
  t.push(`K:${m(10.9)}:33.6:3.15:0.6:0.15`, `R:${m(10.9)}:33.6:4.45`, `E:${m(11.6)}:33.6:12.4`);
  // the dormers (px / 48.3 on the crop, less the 0.5 m its windows read off): the one behind the tree at 19.9 m, the double at 24.8 m
  // and the two toward the corner (3DBAG's front slope runs straight on to the hip there, so they stand on it unchanged)
  for (const [c, w, o] of [[14.0, 1.0], [15.8, 1.0], [19.9, 1.0], [24.8, 2.2, 0.05], [29.1, 1.0], [31.3, 1.0]]) t.push(`d:${m(c)}:${w}${o ? `:${o}` : ''}`);
  return t.join(' ');
})();
const LAYOUTS: Record<string, Layout[]> = {
  'nieuwen-amstel-churchill-oost': [
    /** w03-5 (recording_2025-07-14_12-49-24_01482), w02-5 (_01486), w04-5 (_01490): the three whole bays. */
    {tag: 'w03', a: [60.88, -3.71], b: [48.35, -4.8], els: 'B:0'},
    {tag: 'w02', a: [79.75, -2.02], b: [67.22, -3.11], els: 'B:0'},
    {tag: 'w04', a: [98.68, -0.34], b: [86.22, -1.42], els: 'B:0'},
    /** w08-359 (_01484), w09-0 (_01480), w10-359 (_01488): the stair towers. */
    {tag: 'w08', a: [66.48, -5.01], b: [60.96, -4.93], els: 'T:0'},
    {tag: 'w09', a: [47.55, -6.69], b: [42.03, -6.73], els: 'T:0'},
    {tag: 'w10', a: [85.34, -3.32], b: [79.89, -3.25], els: 'T:0'},
    /** w05-8 (_01498): the end bay by the Waalstraat corner block over a projecting ground storey (its brick ledge at 4.3 m), read as
     * it lands on the crop's plane (the bay stands back of the tower: 0.88 of its size), and the narrower stair tower (4.4 m). */
    {tag: 'w05', a: [111.29, -0.48], b: [99.85, -2], els: 'x:1.7:2.5:1.24:2.7:3 x:5.08:1.44:1.24:2.7 x:2.22:2.16:4.44:5.36:3 x:4.73:1.26:4.44:5.36 '
      + 'x:2.22:2.16:6.64:7.9:3 x:4.73:1.26:6.64:7.9 x:1.23:1.46:9.16:10.5 x:3.06:1.4:9.16:10.5 x:5.1:1.8:9.16:10.5 R:0:6.85:4.3 E:0:6.4:10.9 '
      + 'd:1.8:1.4 d:4.8:1.2 P:8.85:3.1 L:8.9 L:9.73 Z:8.5:10.15 K:7.0:11.4:3.3'},
    /** w07-5 (_01479) and oost-b w03-5 (recording_2025-07-14_12-49-24_01477), one straight front: the narrow end bay at Churchill-laan
     * 61 running on into Churchill-laan 63-65, eight top windows over four four-light windows a storey and two door pairs (oost-b from
     * 6.94 m). */
    {tag: 'w07', a: [41.88, -5.4], b: [18.59, -7.44], els: 'g:1.44 g:3.38 g:5.33 w:1.08:1.44 w:4.21:2.5 u:1.2 u:3.24 u:5.31 d:0.8:1.2 d:4.0:2.0 E:0:23.35 '
      + shift(6.94, 'g:0.6 g:2.5 g:4.42 D:6.68:0.62 D:7.36:0.62 D:8.36:0.62 D:9.04:0.62 g:11.08 g:13.0 g:14.9 '
      + 'w:1.63:2.54 w:5.79:2.5 w:9.93:2.46 w:14.01:2.5 u:0.6 u:2.7 u:4.8 u:6.86 u:8.94 u:11.0 u:13.04 u:15.06 '
      + 'd:1.3:2.0 d:4.6:1.2 d:7.9:1.2 d:9.9:1.2 d:14.0:2.0')},
    /** oost-b w01-5 (recording_2025-07-14_12-49-24_01473): the centrepiece's east half, a steep brick gable over four storeys with its
     * white slab over the corner, the square tower to 21.8 m, and the block to 18.2 m over a white shop front. */
    {tag: 'b01', a: [19.22, -10.11], b: [0.9, -11.79], els: 'x:3.8:1.4:10.24:11.64 x:6.5:2.5:10.24:11.64 x:5.78:1.16:13.74:14.7 '
      + 'x:3.02:2.44:7.24:8.7:4 x:6.85:2.5:7.24:8.7 x:2.96:2.56:4.3:5.76:4 x:6.85:2.5:4.3:5.76 x:3.48:1.44:1.2:2.7 x:6.87:2.46:1.2:2.7:3 D:9.6:1.0 '
      + 'K:0:4.5:9.3:0.9:0.35 x:9.95:0.9:10.3:11.7 x:11.55:1.3:7.2:8.7 x:11.55:1.3:4.3:5.8 x:12.1:1.7:1.0:2.7 '
      + 'x:14.48:2.24:14.7:16.26:3 x:14.94:1.32:9.4:10.7 x:15.3:1.76:7.2:8.6 x:15.3:1.76:4.4:5.8 SB:16.3:3.9:0.4:3.2 K:14.7:18.4:13.3:1.0:0.5'},
    /** oost-b w05-5 (recording_2025-07-14_12-49-24_01471): Churchill-laan 75, white shop fronts and doors under a white canopy, a pent of
     * pantiles at 9.5 m and the top storey set back. */
    {tag: 'b05', a: [0.53, -7.41], b: [-8.32, -8.18], els: 'D:0.6:0.8 S:2.6:1.94:0.7:2.6 D:4.8:0.8 S:6.75:2.7:0.7:2.6 K:3.9:8.89:3.4 '
      + 'x:0.45:0.7:4.3:5.7 x:2.95:2.5:4.3:5.7:4 x:6.35:2.4:4.3:5.7:4 x:3.28:1.84:7.2:8.4:3 x:6.35:2.4:7.2:8.4:4 x:6.6:2.3:10.4:11.8:4'},
  ],
  'nieuwen-amstel-churchill-west': [
    /** w01-5 (recording_2025-07-14_12-49-24_01467): Churchill-laan 77-85, shops and a gate under a white canopy, two brick storeys, the
     * white eaves at 9.1 m and a pantile mansard storey (the 3DBAG wall runs to 12.56 m: tile above 9.45 m) with white-framed attic
     * windows. */
    {tag: 'w01', a: [-8.32, -8.18], b: [-34.54, -10.47], bands: [[0.1, C.plinth], [9.1, C.brick], [99, C.tile]],
      els: 'SB:2.9:3.4 D:5.8:0.8 D:8.25:2.4 D:10.7:0.7 SB:12.9:3.6 D:15.9:0.7 SB:18.6:3.6 x:22.1:1.8:0.9:2.7 D:24.2:0.7 D:25.0:0.7 K:0:21.1:3.3:0.3:0.25 '
      + [1.3, 4.7, 8.2, 11.6, 15.0, 18.4, 21.8].map(c => `x:${c}:2.5:4.3:5.6:4 x:${c}:2.5:7.2:8.5:4`).join(' ') + ' x:24.3:0.7:4.6:5.2 x:24.3:0.7:7.6:8.2 E:0:23.2:9.1:0 '
      + [[1.2, 1.8], [4.6, 2.4], [8.0, 1.6], [10.9, 1.3], [14.0, 1.4], [18.4, 2.6], [22.1, 2.4]].map(([c, w]) => `A:${c}:${w}`).join(' ')},
    /** w03-5 (recording_2025-07-14_12-49-24_01463): the centrepiece's west half, the square tower with its white slab at 13.6 m and the
     * steep gable (apex 17.7 m) with the white slab over its corner at 9.3 m; a shop front at the tower's foot. */
    {tag: 'w03', a: [-32.67, -14.8], b: [-50.85, -16.48], els: 'S:2.45:4.3:0.8:3.0 x:6.6:1.2:1.3:2.6 D:9.0:0.65 x:3.35:1.7:4.4:5.3:3 x:3.35:1.7:6.7:8.0:3 '
      + 'x:6.45:1.6:4.3:5.6 x:6.45:1.6:7.2:8.5 K:0.9:3.8:13.6:1.0:0.3 x:11.7:2.4:1.2:2.6:3 x:15.0:1.4:1.2:2.6 x:11.7:2.4:4.3:5.6:4 x:15.1:1.6:4.3:5.6 '
      + 'x:11.7:2.4:7.2:8.5:4 x:15.1:1.6:7.2:8.5 x:12.1:2.4:10.1:11.4:4 x:14.7:1.4:10.1:11.4 x:12.8:1.2:13.5:14.5 K:14.0:18.3:9.3:1.0:0.3'},
    /** w02-5 (recording_2025-07-14_12-49-24_01459): Churchill-laan 89-97, eleven top windows under the boarded eaves, two storeys of
     * four- and two-light windows, a door pair. */
    {tag: 'w02', a: [-51.69, -13.7], b: [-74.23, -15.75], els: [0.8, 2.8, 4.9, 7.0, 9.1, 11.2, 13.3, 15.4, 17.4, 19.6, 21.8].map(c => `u:${c}`).join(' ') + ' '
      + [[1.7, 2.4], [5.9, 2.4], [9.95, 2.5], [14.2, 2.4], [17.9, 2.4], [21.1, 1.4]].map(([c, w]) => `w:${c}:${w}`).join(' ') + ' '
      + [[0.85, 1.0], [2.8, 1.0], [4.7, 1.2], [11.4, 1.2], [12.8, 1.0], [14.3, 1.0], [16.1, 1.0], [17.9, 1.0], [20.6, 1.2]].map(([c, w]) => `x:${c}:${w}:1.3:2.9`).join(' ')
      + ' D:7.0:0.8 D:7.9:0.8 d:1.7:1.4 d:5.7:1.2 d:21.8:1.3 E:0:22.63'},
    /** w14-10 (recording_2025-07-14_12-49-24_01456): the stair tower west of Churchill-laan 97; w13-5 (_01454): the bay beyond it. */
    {tag: 'w14', a: [-74.08, -17.08], b: [-79.39, -18.01], els: 'T:-0.05'},
    {tag: 'w13', a: [-80.56, -16.35], b: [-87.99, -16.95], els: 'x:1.5:1.2:1.3:3.0 x:3.0:1.2:1.3:3.0 x:4.65:1.2:1.3:3.0 x:6.6:0.7:1.3:3.0 '
      + 'w:1.4:1.5 w:4.4:2.5 w:6.6:0.6 u:1.4:1.5 u:4.4:2.5 u:6.6:0.6 d:4.4:2.0 E:0:7.45'},
  ],
  'nieuwen-amstel-maasstraat': [
    /** maasstraat-b w03-5 (recording_2025-07-14_12-49-24_01453): the end of the Churchill-laan 99 bay; w04-6 (_01452): the stair tower;
     * w02-5 (_01450): the Churchill-laan 101-103 bay. */
    {tag: 'b03', a: [-87.99, -16.95], b: [-93.09, -17.43], els: 'u:0.6:0.9 u:2.1:1.6 u:4.2:1.6 w:0.9:1.8 w:4.0:1.4 g:2.0 g:4.0 d:4.3:1.2 E:0:5.1'},
    {tag: 'b04', a: [-93.9, -19.22], b: [-98.33, -19.7], els: 'T:-0.1'},
    {tag: 'b02', a: [-99.49, -18.03], b: [-112.03, -19.12], els: 'B:0'},
    /** the stair tower between Churchill-laan 103 and 105 (no crop reaches it; the 3DBAG prism and gable match b04-6): its fellow's dress. */
    {tag: 't1', a: [-113.03, -20.64], b: [-117.42, -21.03], els: 'T:-0.1'},
    /** w01-5 (recording_2025-07-14_12-49-24_01443, crop at 43.45 px/m): Churchill-laan 105-113, a lower block (eaves 11.2 m) over a
     * projecting ground storey (ledge 4.1 m), the corner stair tower to 18.9 m, and the corner block to the Maasstraat with a pantile
     * mansard storey over white eaves at 9.7 m, a brick balcony and a white shop front under a canopy. */
    {tag: 'w01', a: [-117.33, -20.94], b: [-164.39, -25.15], els: [[4.6, 1.85], [6.5, 1.4], [8.4, 1.4], [10.3, 1.4], [12.2, 1.4], [14.1, 1.4], [16.0, 1.4], [17.9, 1.4], [19.8, 1.4], [21.6, 1.4], [23.5, 1.4]].map(([c, w]) => `x:${c}:${w}:9.0:10.4:2`).join(' ')
      + ' ' + [[5.1, 1.3], [7.7, 2.1], [11.3, 2.1], [14.9, 2.1], [18.6, 2.1], [22.2, 2.1], [25.8, 1.9]].map(([c, w]) => `x:${c}:${w}:4.4:5.3 x:${c}:${w}:6.5:7.7`).join(' ')
      + ' x:5.6:1.3:1.0:2.4 x:9.5:2.0:1.0:2.4:3 x:12.8:1.5:1.0:2.4 D:14.6:0.65 D:15.3:0.65 D:17.3:0.7 x:19.0:1.5:1.0:2.4 x:22.0:2.0:1.0:2.4:3 x:25.8:1.9:9.1:10.2:3 x:25.8:1.5:1.0:2.4'
      + ' R:0.5:28:4.1 E:0:25.0:11.2 d:4.5:0.9 d:7.1:1.4 d:10.9:1.4 d:14.8:0.9 d:18.5:0.9 d:22.2:1.4'
      + ' x:29.2:1.1:10.1:11.4 x:29.2:1.1:7.1:8.5 x:30.7:0.5:13.5:14.7 K:28.3:30.8:5.8:0.6'
      + ' x:35.0:2.8:10.5:12.1:4 x:40.2:2.8:10.5:12.1:4 x:44.3:1.7:10.5:12.1 M:33.9:47.2:9.75:10.4 M:33.9:47.2:12.2:14.0 M:36.5:38.7:10.4:12.2 M:41.7:43.35:10.4:12.2 M:45.25:47.2:10.4:12.2'
      + ' K:33.9:47.25:9.75:0.4:0.4 ' + [34.0, 35.6, 38.8, 40.6, 43.7, 45.4].map((c, i) => `x:${c}:${i ? 1.4 : 1.0}:7.3:8.5 x:${c}:1.3:4.5:5.8`).join(' ')
      + ' R:37.6:46.3:4.4 D:34.3:0.8 x:36.1:1.3:1.3:2.8 x:39.8:2.4:1.3:2.8:4 SB:44.5:3.7:0.4:2.9 K:37:47.2:3.3:0.4'},
    /** w02-275 (recording_2025-07-15_08-32-06_01617): Maasstraat 27-31, shops under a white fascia, two brick storeys, white eaves at 9.6 m
     * and the pantile mansard storey (the 3DBAG wall runs to 13.9 m) with two attic windows and a dormer; the brick tower at its end.
     * The third shop (read 18.4-22.6) stops at the tower's wall piece (22.19), 0.75 m deep: run on past it, or deeper, its void
     * opened or buried the windows of the tower's side wall 0.4 m beside its end (z -2.7). */
    {tag: 'm02', a: [-164.39, -25.15], b: [-167.04, 4.1], els: 'SB:3.3:4.9:0.6:3.3 SB:9.0:5.0:0.6:3.3 D:16.5:0.7 D:17.6:0.7 SB:20.27:3.75:0.6:3.3:0.75 D:27.3:0.7 D:28.4:0.7 K:0:29.37:3.75:0.5:0.25 '
      + [[1.3, 1.4], [3.4, 1.4], [5.6, 1.4], [9.6, 2.4], [13.0, 1.5], [16.8, 1.4], [19.9, 2.4], [24.2, 1.4], [27.7, 1.4]].map(([c, w]) => `x:${c}:${w}:4.5:6.0 x:${c}:${w}:7.6:8.9`).join(' ')
      + ' E:0:22.2:9.6:0 x:12.7:1.6:10.8:12.3 x:17.7:2.5:10.8:12.3:4 M:0:22.2:9.95:10.7 M:0:22.2:12.4:13.95 M:0:11.85:10.7:12.4 M:13.55:16.45:10.7:12.4 M:19.05:22.2:10.7:12.4'
      + ' x:24.8:1.2:10.5:11.8 x:24.8:1.2:13.5:14.8 d:15.1:2.0:0.05'},
  ],
  'nieuwen-amstel-waalstraat': [
    /** w07-6 (recording_2025-07-14_12-49-24_01495): Churchill-laan 45, the end bay over a projecting ground storey (ledge 4.3 m), as
     * oost w05-8 drawn from its own crop. */
    {tag: 'w07', a: [119.94, 0.36], b: [111.29, -0.48], els: 'D:0.85:0.65 D:1.55:0.65 x:3.35:1.7:1.1:2.6:3 x:6.65:2.5:1.1:2.6:4 R:0:8.69:4.3 '
      + 'x:2.2:2.2:4.3:5.3:4 x:5.75:2.1:4.3:5.3:4 x:2.2:2.2:6.6:7.8:4 x:5.75:2.1:6.6:7.8:4 '
      + [[1.25, 1.35], [3.06, 1.4], [4.88, 1.36], [6.7, 1.4]].map(([c, w]) => `x:${c}:${w}:9.2:10.5`).join(' ') + ' E:0:8.69:11.6 d:2.15:0.9 d:5.7:1.6'},
    /** w08-2 (_01496): Churchill-laan 43, the corner block's front: two loggias over each other under white slabs, a white canopy over
     * the ground windows, a door pair. */
    {tag: 'w08', a: [128.45, 0.64], b: [119.94, 0.36], els: 'x:2.0:2.5:4.2:5.6:4 x:2.0:2.5:7.2:8.6:4 x:2.0:2.5:10.2:11.7:4 x:7.1:2.6:10.0:11.5:4 '
      + 'Y:6.3:3.4:4.2:5.5 Y:6.3:3.4:7.1:8.4 K:4.4:8.4:8.6:0.15:0.12 K:4.4:8.4:5.7:0.15:0.12 K:0.1:4.4:3.2:0.4 '
      + 'x:1.0:0.45:1.1:2.5 x:2.3:1.4:1.1:2.5 x:3.95:0.5:1.1:2.5 x:5.4:1.65:1.1:2.5 D:7.1:0.65 D:7.8:0.65 E:0:8.51:13.0 d:1.9:1.0'},
    /** w06-5 (_01498): Churchill-laan 41, four window columns, the top storey under the boarded eaves at 13 m. */
    {tag: 'w06', a: [139, 2.05], b: [128.31, 1.08], els: [[2.25, 1.5], [4.5, 1.6], [7.2, 1.6], [9.7, 1.4]].map(([c, w]) => `x:${c}:${w}:10.1:11.5 x:${c}:${w}:7.1:8.5 x:${c}:${w}:4.1:5.5`).join(' ')
      + ' x:3.85:2.5:1.1:2.5:4 x:7.15:1.1:1.1:2.5 D:9.2:0.7 E:0:10.73:13.0'},
    /** w05-95 (recording_2025-07-15_08-32-06_02145): Waalstraat 40, the corner block's Waalstraat return: the shop front under a white
     * canopy, three storeys of windows, the hipped roof with a wide dormer. */
    {tag: 'w05', a: [143.22, 13.65], b: [144.25, 2.53], els: 'SB:6.9:5.6:0.8:3.0 K:3.9:10.1:3.2:0.3 x:5.3:1.45:10.2:11.6 x:8.3:1.0:10.2:11.6 '
      + 'x:5.3:1.45:6.9:8.2 x:8.3:1.0:6.9:8.2 x:5.3:1.5:4.2:5.4 x:7.0:0.5:4.2:5.4 x:8.6:1.5:4.2:5.4 E:3.4:11.17:12.9'},
    /** w01-95 (recording_2025-07-15_08-32-06_02140): Waalstraat 42-46, the stair-tower gable (apex 17.2 m) and the long block under the
     * boarded eaves at 12.4 m over a projecting ground storey (brick parapet, white canopy) with door pairs. */
    {tag: 'w01', a: [139.25, 47.33], b: [142.27, 13.53], els: WAAL},
  ],
};
/** The 12.6 m bay module (oost w03-5), positions from the bay's left end. */
const BAY = {ground: [1.62, 3.55, 5.48, 7.42, 9.35, 11.26], mid: [[1.45, 1.4], [4.81, 2.5], [8.07, 2.5], [11.39, 1.4]], top: [1.3, 3.36, 5.41, 7.46, 9.49, 11.55],
  dormers: [[1.45, 1.2], [4.81, 2.0], [8.07, 2.0], [11.39, 1.2]]};

type Made = {F: Front; L: Layout; len: number; u: P2; dormers: [number, number, number?, number?][]; towers: number; eaves: [number, number, number, boolean][];
  dress: ((b: BuildingTools, FF: FR) => void)[]};

function makeFront(L: Layout): Made {
  const len = Math.hypot(L.b[0] - L.a[0], L.b[1] - L.a[1]), u: P2 = [(L.b[0] - L.a[0]) / len, (L.b[1] - L.a[1]) / len];
  const n: P2 = [-u[1], u[0]];
  const wins: Win[] = [], dormers: [number, number, number?, number?][] = [], eaves: [number, number, number, boolean][] = [], dress: Made['dress'] = [];
  let towers = 0;
  const x = (s: number, w: number, y: Row, cols: number) => wins.push({s, w, y, o: WIN(y[1] - y[0], cols)});
  const mid = (s: number, w: number) => { for (const y of [S1, S2]) x(s, w, y, w < 2 ? 2 : 4); };
  const top = (s: number, w = 1.6) => x(s, w, S3, 2);
  const ground = (s: number, w = 1.23) => x(s, w, G, w > 2 ? 3 : 1);
  const porch = (s: number, w: number) => wins.push({s, w, y: [0.2, 3.05], o: {depth: 0.45, edge: 0.08, bar: 0.1, frame: C.frame, back: C.door, cols: 4, bars: [2.55]}});
  const strip = (s: number) => wins.push({s, w: 0.4, y: [4.5, 12.05], o: {depth: 0.14, edge: 0.06, bar: 0.05, frame: C.frame, rows: 22}});
  const canopy = (s0: number, s1: number, y: number, out = 0.55, h = 0.2) => dress.push((b, FF) => slab(b, FF.f, (s0 + s1) / 2, y - h, s1 - s0, h, out, C.canopy));
  const teeth = (t0: number, t1: number) => dress.push((b, FF) => {
    for (const t of [t0, t1]) for (let y = 4.6; y < 11.95; y += 0.3) slab(b, FF.f, t, y, 0.12, 0.15, 0.08, C.brick);
    slab(b, FF.f, (t0 + t1) / 2, 4.05, t1 - t0 - 0.3, 0.4, 0.12, C.brick);
    slab(b, FF.f, (t0 + t1) / 2, 12.1, t1 - t0 + 0.1, 0.18, 0.12, C.brick);
  });
  for (const tok of L.els.split(/\s+/).filter(Boolean)) {
    const [k, ...v] = tok.split(':'), q = v.map(Number), s = q[0];
    if (k === 'B') {
      for (const g of BAY.ground) ground(s + g);
      for (const [m, mw] of BAY.mid) mid(s + m, mw);
      for (const t of BAY.top) top(s + t);
      for (const [d, dw] of BAY.dormers) dormers.push([s + d, dw]);
      eaves.push([s, s + 12.58, SOFFIT, true]);
    } else if (k === 'T') {
      towers++;
      porch(s + 2.51, 3.4); strip(s + 2.0); strip(s + 2.86); teeth(s + 1.62, s + 3.24); canopy(s + 0.11, s + 5.41, 3.32);
    } else if (k === 'P') { towers++; porch(s, q[1]); }
    else if (k === 'L') strip(s);
    else if (k === 'Z') teeth(s, q[1]);
    else if (k === 'K') canopy(s, q[1], q[2], q[3] ?? 0.55, q[4] ?? 0.2);
    else if (k === 'R') dress.push((b, FF) => longBand(b, FF, Math.max(0.05, s), Math.min(len - 0.05, q[1]), q[2] - 0.3, q[2], 0.3, C.brick));
    else if (k === 'E') eaves.push([s, q[1], q[2] || SOFFIT, q[3] !== 0]);
    else if (k === 'g') ground(s, q[1] || 1.23);
    else if (k === 'w') mid(s, q[1] || 1.4);
    else if (k === 'u') top(s, q[1] || 1.6);
    else if (k === 'x') x(s, q[1], [q[2], q[3]], q[4] ?? (q[1] < 1 ? 1 : q[1] < 2 ? 2 : q[1] < 2.4 ? 3 : 4));
    else if (k === 'D') wins.push({s, w: q[1], y: [0.2, 2.75], o: {depth: 0.25, edge: 0.08, bar: 0.08, frame: C.frame, back: C.door, cols: 1, bars: [2.2]}});
    else if (k === 'SB') wins.push(retailBay(s, q[1], [q[2] ?? 0.5, q[3] ?? 3.0], q[4] ? {depth: q[4]} : {}));
    else if (k === 'S') wins.push({s, w: q[1], y: [q[2] ?? 0.5, q[3] ?? 3.0], o: {depth: 0.2, edge: 0.1, bar: 0.08, frame: C.frame, cols: Math.max(1, Math.round(q[1] / 1.3))}});
    else if (k === 'Y') wins.push({s, w: q[1], y: [q[2], q[3]], o: {depth: 1.1, edge: 0.05, bar: 0.06, frame: C.frame, back: C.glass, cols: 4, bars: [(q[3] - q[2]) * 0.72]}});
    else if (k === 'M') dress.push((b, FF) => slab(b, FF.f, (s + q[1]) / 2, q[2], q[1] - s, q[3] - q[2], 0.05, C.tile));
    else if (k === 'A') wins.push({s, w: q[1], y: [10.4, 11.7], o: {...WIN(1.3, q[1] > 2 ? 4 : 2), edge: 0.18}});
    else if (k === 'd') dormers.push(q[2] ? [s, q[1] || 1.2, -q[2], q[3] || undefined] : [s, q[1] || 1.2]);
  }
  const F: Front = {tag: L.tag, a: L.a, b: L.b, n, ownEdge: true, segs: [{s: [0, len], bands: L.bands ?? (/(^|\s)[TPDS]:/.test(L.els) ? [[0.1, C.plinth], [99, C.brick]] : [[0.55, C.plinth], [99, C.brick]]), wins}]};
  return {F, L, len, u, dormers, towers, eaves, dress};
}

/**
 * The deep cream boarded eaves over a bay (oost w03-5): the soffit at the 12.2 m wall head, the fascia 12.2-12.55 m 0.85 m out, and
 * the pantile skirt from the fascia up to the 3DBAG roof's foot on the wall line (13.8 m: 3DBAG carries the 59 deg roof plane down to
 * the facade, the real roof runs on past it to the fascia), so the brick of the 3DBAG wall over the soffit is hidden as in the photo.
 */
function eaves(b: BuildingTools, FF: FR, s0: number, s1: number, wallTop: number, soffit = SOFFIT, skirt = true) {
  const fascia = soffit + FASCIA - SOFFIT;
  for (let a = s0; a < s1 - 0.01; a += 12) {
    const c = Math.min(s1, a + 12);
    slab(b, FF.f, (a + c) / 2, soffit - 0.08, c - a, 0.08, EAVES_OUT, C.eaves, 0);
    slab(b, FF.f, (a + c) / 2, soffit, c - a, fascia - soffit, 0.12, C.eaves, EAVES_OUT - 0.12);
    if (skirt && wallTop > fascia + 0.3) addPolys(b, FF.f, [{pts: [[a, fascia, EAVES_OUT], [c, fascia, EAVES_OUT], [c, wallTop + 0.02, -0.02], [a, wallTop + 0.02, -0.02]]}], C.tile);
  }
}

/** A small white dormer on the street slope (two lights; the wide ones paired): white front and cheeks, a flat cap. */
function dormer(b: BuildingTools, src: Shell, FF: FR, s: number, w: number, out = -0.35, sill = 0.15) {
  const roofAt = (t: number, o: number) => roofHeightAt(src.surfaces as never, FF.f.origin[0] + FF.f.tangent[0] * t + FF.f.n[0] * o, FF.f.origin[1] + FF.f.tangent[1] * t + FF.f.n[1] * o);
  const depth = 1.3, yF = roofAt(s, out);
  if (yF === null || yF < 10.8 || yF > 16.5) return;
  const y0 = yF - 0.05, y1 = yF + 1.05;
  const lights: Win[] = [{s, w: w - 0.3, y: [y0 + sill, y1 - 0.12], o: {depth: 0.08, edge: 0.06, frame: C.frame, cols: w > 1.6 ? 4 : 2}}];
  stripDormer(b, FF, {t0: s - w / 2, t1: s + w / 2, y0, y1, out, depth, wall: C.frame, cap: C.frame, cheek: C.frame, lights});
}

type Surf = {type: string; rings: number[][][]};
/**
 * One plane for a front 3DBAG cuts into pieces a few cm to 0.3 m apart at the BAG party lines (the stair towers: the party line
 * runs up the tower's middle, pieces at -0.16, -0.02 and +0.11 m): every vertex of every surface within `tol` of the front's
 * line and over its length moves onto the area-weighted mean plane of the front's wall pieces, so the door recess and the
 * strips cut one wall; the step walls between the pieces fold to nothing and go.
 */
export function flattenFront<S extends Surf>(surfs: S[], pands: number[], a: P2, b: P2, tol = 0.4): {surfaces: S[]; pands: number[]} {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u: P2 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n: P2 = [-u[1], u[0]];
  const sOf = (p: number[]) => (p[0] - a[0]) * u[0] + (p[2] - a[1]) * u[1], dOf = (p: number[]) => (p[0] - a[0]) * n[0] + (p[2] - a[1]) * n[1];
  let sum = 0, area = 0;
  for (const sf of surfs) {
    if (sf.type !== 'WallSurface') continue;
    const r = sf.rings[0], ds = r.map(dOf), ss = r.map(sOf), ys = r.map(p => p[1]);
    if (Math.max(...ds) - Math.min(...ds) > 0.05 || Math.abs(ds[0]) > tol || Math.max(...ss) < -0.1 || Math.min(...ss) > L + 0.1) continue;
    const w = (Math.max(...ss) - Math.min(...ss)) * (Math.max(...ys) - Math.min(...ys));
    sum += ds[0] * w; area += w;
  }
  if (!area) return {surfaces: surfs, pands};
  const d0 = sum / area, out: S[] = [], po: number[] = [], front: {s0: number; s1: number; foot: number; top: P2[]; pand: number}[] = [];
  surfs.forEach((sf, i) => {
    const rings = sf.rings.map(r => r.map(p => {
      const d = dOf(p), s = sOf(p);
      return Math.abs(d) <= tol && s > -0.1 && s < L + 0.1 ? [p[0] + n[0] * (d0 - d), p[1], p[2] + n[1] * (d0 - d)] : p;
    }));
    if (sf.type === 'WallSurface') {
      const r = rings[0], ys = r.map(p => p[1]);
      const span = Math.max(...r.map(p => Math.hypot(p[0] - r[0][0], p[2] - r[0][2])));
      if (span < 0.02 || Math.max(...ys) - Math.min(...ys) < 0.02) return;
      // a piece on the front plane standing on the ground: gathered into the one front wall below
      const ds = r.map(dOf), ss = r.map(sOf), foot = Math.min(...ys);
      if (ds.every(d => Math.abs(d - d0) < 0.01) && foot < 0.5 && Math.min(...ss) > -0.15 && Math.max(...ss) < L + 0.15) {
        const s0 = Math.min(...ss), s1 = Math.max(...ss);
        const top = r.filter(p => p[1] > foot + 0.5).map((p): P2 => [sOf(p), p[1]]).sort((x, y) => y[0] - x[0] || (x[0] > (s0 + s1) / 2 ? x[1] - y[1] : y[1] - x[1]));
        front.push({s0, s1, foot, top, pand: pands[i]});
        return;
      }
    }
    out.push({...sf, rings}); po.push(pands[i]);
  });
  // the front pieces as one wall: the foot from the first piece's start to the last's end, then the pieces' top edges right to left
  if (front.length) {
    front.sort((x, y) => y.s0 - x.s0);
    const foot = Math.min(...front.map(f => f.foot)), s0 = Math.min(...front.map(f => f.s0)), s1 = Math.max(...front.map(f => f.s1));
    const at = (s: number, y: number) => [a[0] + u[0] * s + n[0] * d0, y, a[1] + u[1] * s + n[1] * d0];
    const tops: P2[] = [];
    for (const f of front) for (const q of f.top) if (!tops.length || Math.hypot(q[0] - tops[tops.length - 1][0], q[1] - tops[tops.length - 1][1]) > 0.01) tops.push(q);
    out.push({type: 'WallSurface', rings: [[at(s0, foot), at(s1, foot), ...tops.map(([s, y]) => at(s, y))]]} as unknown as S);
    po.push(front[0].pand);
  }
  return {surfaces: out, pands: po};
}

/**
 * Free-standing low court pieces 3DBAG hangs on an addressed pand, left off (they read as nothing from the street and stand
 * 2-5 m clear of the block, so the GLB audit counts them far outside the main body): [minX, minZ, maxX, maxZ] native.
 * West: the 2.3 x 3.4 m, 2.5 m shed in the court behind Churchill-laan 95-97 (pand 0363100012127182).
 */
const COURT_SHEDS: Record<string, [number, number, number, number][]> = {'nieuwen-amstel-churchill-west': [[-82.6, -1.3, -79.9, 2.5]]};

function build(b: BuildingTools, id: string, raw0: Src) {
  const sheds = COURT_SHEDS[id] ?? [], inShed = (sf: Surf) => sheds.some(([x0, z0, x1, z1]) => sf.rings[0].every(p => p[0] > x0 && p[0] < x1 && p[2] > z0 && p[2] < z1 && p[1] < 3));
  const keep = raw0.surfaces.map(sf => !inShed(sf as Surf));
  let flat = {surfaces: (raw0.surfaces as Surf[]).filter((_, i) => keep[i]), pands: raw0.surfacePand.filter((_, i) => keep[i])};
  for (const L of LAYOUTS[id] ?? []) if (/(^|\s)[TP]:/.test(L.els)) flat = flattenFront(flat.surfaces, flat.pands, L.a, L.b);
  // coplanar wall pieces that meet at a party line become one wall, so a window over the line is one opening (bays: the 4th ground
  // window; towers: the door recess); a merged wall keeps the member index of a piece it shares a corner with
  // the Waalstraat part has no stair-tower front to join and merging its walls opens the Jekerstraat roof seam (78 m of open edge)
  const towersHere = (LAYOUTS[id] ?? []).some(L => /(^|\s)[TP]:/.test(L.els));
  const mc = {surfaces: towersHere ? mergeCoplanar(flat.surfaces).surfaces : flat.surfaces}, key = (p: number[]) => p.map(v => v.toFixed(3)).join(',');
  const pandAt = new Map<string, number>();
  flat.surfaces.forEach((sf, i) => { if (sf.type === 'WallSurface') for (const p of sf.rings[0]) pandAt.set(key(p), flat.pands[i]); });
  const idx = new Map(flat.surfaces.map((sf, i) => [sf, i]));
  const mpands = mc.surfaces.map(sf => (idx.has(sf) ? flat.pands[idx.get(sf)!] : sf.rings[0].map(p => pandAt.get(key(p))).find(v => v !== undefined) ?? flat.pands[0]));
  const raw: Src = {...raw0, surfaces: mc.surfaces as never, surfacePand: mpands};
  const dd = dropDoubledWalls(raw.surfaces as never, raw.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const split = feet.map(f => splitSteppedWalls([f as never])), pandOf = split.flatMap((l, i) => l.map(() => dd.pands[i]));
  const src: Shell = {...raw, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};
  // towers first: a 3DBAG tower piece that runs past the crop's end into the bay's reach is the tower's (frontOf takes the first)
  const made = (LAYOUTS[id] ?? []).map(makeFront).sort((p, q) => q.towers - p.towers);
  // the walls against another part of the complex stand on its outline: drawn plain
  const own = new Set(raw.nativeRings.map(r => JSON.stringify(r))), others = raw.complexRings.filter(r => !own.has(JSON.stringify(r)));
  const seam = (x: number, z: number) => others.some(r => toRing(r, x, z) < 0.3);
  const court = (top: number) => ({bands: [[0.55, C.plinth], [99, C.brick]] as [number, Col][], rows: [G, S1, S2, S3].filter(y => y[1] + 0.5 < top).map(y => ({y, pitch: 2.6, w: 1.4, o: WIN(y[1] - y[0], 2)}))});
  const topOf = (M: Made, s: number) => {
    const x = M.L.a[0] + M.u[0] * s, z = M.L.a[1] + M.u[1] * s;
    // the first roof 5 cm behind the wall, which stands up to 0.6 m back of the crop's line
    for (const o of [0.05, 0.2, 0.35, 0.5, 0.65]) { const y = roofHeightAt(src.surfaces as never, x - M.F.n[0] * o, z - M.F.n[1] * o); if (y !== null) return y; }
    return 13.8;
  };
  for (const M of made) {
    M.F.extra = (bb, FF) => {
      for (const [s0, s1, soffit, skirt] of M.eaves) {
        const a0 = Math.max(0, s0), a1 = Math.min(M.len, s1);
        eaves(bb, FF, a0, a1, topOf(M, (a0 + a1) / 2), soffit, skirt);
        if (soffit === SOFFIT) longBand(bb, FF, a0 + 0.1, a1 - 0.1, COURSE - 0.08, COURSE + 0.08, 0.05, C.brick);
      }
      for (const [s, w, out, sill] of M.dormers) dormer(bb, src, FF, s, w, out, sill);
      for (const d of M.dress) d(bb, FF);
    };
  }
  buildHandBlock(b, {
    src, fronts: made.map(m => m.F), wall: C.brick, roof: C.tile, ledge: C.brick, setbackAbove: 99, setbackColour: C.brick,
    gridDefaults: {depth: 0.18, edge: 0.08, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flat),
    zoned: w => (w.yt - w.yb > 8 && w.len > 2.4 && w.yb < 1 ? court(w.yt) : null),
    runGrid: {endClear: 0.5},
    plain: w => w.yt - w.yb < 2.6 || w.len < 1.8 || seam(w.cx, w.cz),
  });
  flushFaces(b);
  void poly;
}

const SOURCES: Record<string, unknown> = {
  'nieuwen-amstel-waalstraat': waalSource, 'nieuwen-amstel-churchill-oost': oostSource,
  'nieuwen-amstel-churchill-west': westSource, 'nieuwen-amstel-maasstraat': maasSource,
};
export const NIEUWEN_AMSTEL_IDS = ['nieuwen-amstel-waalstraat', 'nieuwen-amstel-churchill-oost', 'nieuwen-amstel-churchill-west', 'nieuwen-amstel-maasstraat'] as const;
export const buildNieuwenAmstel = (id: string) => (_w: number, _d: number, b: BuildingTools) => build(b, id, SOURCES[id] as Src);
