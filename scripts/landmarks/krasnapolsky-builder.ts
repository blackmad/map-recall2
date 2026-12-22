import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addShell, planarPolygon} from './worship-shell';
import {wallsOf} from './worship-walls';
import type {Wall} from './worship-walls';
import {frameOf, setSink, slab} from './nearbar-kit';
import type {Frame} from './nearbar-kit';
import {face, flushFaces, opening, resetFaces, type Col} from './modern-front-kit';
import {roundedGlassJamb} from './glazing-systems-kit';
import {buildBrownWing, buildDamFront, buildStoneBay} from './krasnapolsky-dam-front';
import {buildBrownWarmoes, buildServiceBay, buildShopHouse, buildWhiteRoom} from './krasnapolsky-warmoesstraat';
import source from './krasnapolsky-footprints.json';

/**
 * Grand Hotel Krasnapolsky (Dam 9-15), BAG pand 0363100012165293: one 3DBAG shell for the whole hotel block (about 130 m across), with its
 * street fronts cut as masonry walls in front of it. The Pijlsteeg and the courtyards are plain shell.
 *  - The Damstraat corner house and the Sint Jansstraat hotel rooms: PHOTO_WALLS below; its low wing with fins: finWing().
 *  - The Dam (walls 63, 68, 64, 72, 73, 74): krasnapolsky-dam-front.ts.
 *  - The Warmoesstraat (walls 36 to 194): krasnapolsky-warmoesstraat.ts. Until 2026-12-22 these 47 m carried the grey granite wing with the
 *    names Majestic and Euro Pub, which is the building across the street.
 *  - The Damstraat wing (wall 129): below.
 * t runs along each wall to the viewer's right (towards the south-west).
 *
 * The Damstraat wing (wall 129, 46.1 m facing 208 degrees; Damstraat 9-31, the hotel's shop-and-room wing on the Damstraat; added
 * 2026-12-06, lane blocks-centre-20261206) is measured off the rectified 2025 panorama recording_2025-06-16_06-42-40_02261
 * (Gemeente Amsterdam, CC BY 4.0; 41.5 px/m, heights scaled to the 17.9 m 3DBAG wall top): ten tall glass bays on a 4.1 m axis
 * between pale grey brick piers, their glazing curving round the jamb that faces the middle of the front (both jambs on the
 * middle three), nine transoms; deep weathered-concrete fascias over the mezzanine and over the bays; a low attic with a row
 * of small windows and concrete brackets standing over the parapet at every pier; dark granite columns under the piers with
 * shopfronts, a sign band and a glazed mezzanine between them; the passage into the block (fifth bay) under a concrete
 * canopy. Walls 129 is rebuilt as a holed face so the bays are real recesses; the rest of the wing's walls stay shell.
 */
const GLASS_FROM = 20.2;
/** The 3DBAG wall of the Damstraat wing's front (46.1 m, 0..17.9 m). */
const DAMSTRAAT = 129;
/** The low concrete wing on the Sint Jansstraat (7.8 m high), behind upright fins. */
const FIN_WALLS = [109, 106];
/** Rows of windows read off flat photos: `n` windows of `w` metres on an even pitch, or doors and shop glass at the pavement. */
type Row = {y: number; h: number; w: number; n: number; door?: true};
const cornerRows = (w: number[], n: number): Row[] => [{y: 0.3, h: 3.5, w: w[0], n}, {y: 5.7, h: 3.2, w: w[1], n}, {y: 9.7, h: 3.2, w: w[1], n}, {y: 14.2, h: 1.7, w: 1.5, n}];
const PHOTO_WALLS: Readonly<Record<number, {frame: Col; rows: Row[]}>> = {
  // the corner house of Damstraat and Oudezijds Voorburgwal: recording_2025-06-16_06-42-40_02117 and _02255
  576: {frame: 'dark', rows: cornerRows([2.3, 2.1], 3)}, 296: {frame: 'dark', rows: cornerRows([2.8, 2.5], 4)}, 237: {frame: 'dark', rows: cornerRows([2.2, 1.7], 1)},
  // hotel rooms over the service doors on the Sint Jansstraat: TMX7316010203-000717_pano_0000_001130 and _001133 (2018)
  615: {frame: 'white', rows: [{y: 0.3, h: 3.7, w: 1.3, n: 12, door: true}, {y: 5.7, h: 1.8, w: 1.55, n: 12}, {y: 8.4, h: 2.4, w: 1.55, n: 12}]},
  24: {frame: 'white', rows: [{y: 0.3, h: 2, w: 1.5, n: 2, door: true}, {y: 8.6, h: 1.9, w: 1.4, n: 2}, {y: 11.2, h: 1.7, w: 1.4, n: 2}]},
};
/** 3DBAG walls drawn as cut masonry fronts instead of shell, with the slivers between them (69, 71, 255). */
const DAM_WALLS = new Set([63, 68, 64, 72, 73, 74, 69, 71, 255, 62, 65, 36, 27, 30, 361, 32, 33, 259, 39, 194, 34, 35, 37, 38, 40, 41, 42, 43, 44, 45, 46, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 110, 269, 280, 281, 507]);
export function buildKrasnapolsky(_w: number, _d: number, b: BuildingTools & {mark?: (n: string) => void}) {
  setSink(0.1);
  const high = (s: {type: string; rings: number[][][]}) => s.type === 'WallSurface' && Math.min(...s.rings[0].map(p => p[1])) >= GLASS_FROM && Math.max(...s.rings[0].map(p => p[1])) - Math.min(...s.rings[0].map(p => p[1])) >= 1.5;
  addShell(b, source as never, {wall: 'stone', roof: 'slate', skip: (s: {type: string; rings: number[][][]}, i: number) => high(s) || i === DAMSTRAAT || FIN_WALLS.includes(i) || i in PHOTO_WALLS || DAM_WALLS.has(i)});
  for (const s of source.surfaces as never as {type: string; rings: number[][][]}[]) {
    if (!high(s)) continue;
    const g = planarPolygon(s.rings);
    if (g) b.add(g, 'glass' as never);
  }
  b.mark?.('shell');
  const walls = new Map(wallsOf(source as never).map(w => [w.index, w]));
  const W = (i: number): Wall => walls.get(i)!;

  // ============ the old front and the two narrow houses beside it (krasnapolsky-dam-front.ts) ============
  const start = (i: number): [number, number] => [W(i).origin[0], W(i).origin[1]];
  const end = (i: number): [number, number] => [W(i).origin[0] + W(i).tangent[0] * W(i).length, W(i).origin[1] + W(i).tangent[1] * W(i).length];
  buildDamFront(b, start(73), end(74));
  buildStoneBay(b, start(64), start(73));
  buildBrownWing(b, start(63), start(64));

  // ============ the Warmoesstraat, north-east of the brown wing (krasnapolsky-warmoesstraat.ts) ============
  // points on the 3DBAG wall line, `s` metres from the alley corner and `o` out of the straight line to the Dam corner
  const line = (s: number, o: number): [number, number] => [2.21 - 0.6819 * s - 0.7314 * o, -58.4 + 0.7314 * s - 0.6819 * o];
  buildShopHouse(b, line(0, 0), line(14.54, 0.72));
  buildServiceBay(b, line(14.54, 0.55), line(17.15, 0.66));
  buildWhiteRoom(b, line(17.15, 0.86), line(37.23, 0.98));
  buildBrownWarmoes(b, line(37.23, 0.82), start(63));

  for (const i of FIN_WALLS) finWing(b, frameOf(W(i)), W(i).length);
  for (const [i, spec] of Object.entries(PHOTO_WALLS)) photoWall(b, W(+i), spec);

  // ============ Damstraat wing (wall 129): glass bays with rounded jambs, concrete fascias, shopfronts ============
  damstraatWing(b, frameOf(W(DAMSTRAAT)), W(DAMSTRAAT).length);
}

/**
 * The hotel's low wing on the Sint Jansstraat, read off panoramas TMX7316010203-000717_pano_0000_001134 to 001139 (2018) laid flat: dark
 * openings along the pavement, two rows of windows and a pale roof edge, with concrete fins standing before the wall in three staggered rows.
 */
function finWing(b: BuildingTools, f: Frame, len: number) {
  const TOP = 7.8, n = Math.max(2, Math.round(len / 1.87)), p = len / n;
  resetFaces();
  const wall = face({f, len}, 0, TOP, 'stone');
  for (let i = 0; i < n; i++) {
    const t = p * (i + 0.5);
    opening(b, wall, t, 0.05, p - 0.45, 2.2, {depth: 0.25, frame: 'dark', edge: 0.07});
    opening(b, wall, t, 3.3, p - 0.45, 1.5, {depth: 0.25, frame: 'dark', edge: 0.07});
    opening(b, wall, t, 5.6, p - 0.45, 1.75, {depth: 0.25, frame: 'dark', edge: 0.07, bars: [1.25]});
  }
  for (let i = 1; i < n; i++) {
    slab(b, f, p * i, 0, 0.22, 2.45, 0.3, 'concrete');
    slab(b, f, p * i, 2.55, 0.22, 2.75, 0.5, 'concrete');
    slab(b, f, p * i, 5.4, 0.22, i % 2 ? 2.4 : 2.0, 0.4, 'concrete');
  }
  slab(b, f, len / 2, 2.45, len, 0.1, 0.12, 'concrete');
  setSink(0); // flush at the back: a back face inside the wall reads as a second wall behind the top windows
  slab(b, f, len / 2, 7.5, len, 0.35, 0.25, 'concrete');
  setSink(0.1);
  flushFaces(b);
}

function photoWall(b: BuildingTools, w: Wall, {frame, rows}: {frame: Col; rows: Row[]}) {
  resetFaces();
  const wall = face({f: frameOf(w), len: w.length}, 0, Math.max(...w.poly.map(p => p[1])), 'stone');
  for (const r of rows) for (let i = 0; i < r.n; i++) opening(b, wall, w.length * (i + 0.5) / r.n, r.y, r.w, r.h, r.door ? {depth: 0.25, back: 'dark', frame: 'dark', edge: 0.08} : {depth: 0.2, frame, edge: 0.08, bars: r.h > 1.9 ? [r.h * 0.68] : []});
  flushFaces(b);
}

/** Bay axes of the Damstraat wing, metres from the wall's left end (photo: 41.5 px/m, first bay centred at 165 px). */
const DS_AXIS0 = 3.98, DS_PITCH = 4.1, DS_BAYS = 10;
/** Which jambs of glass bay k are rounded: those facing the middle of the front. */
const dsRound = (k: number): {left: boolean; right: boolean} => ({left: k >= 3, right: k <= 5});

function damstraatWing(b: BuildingTools, f: Frame, len: number) {
  const F = {f, len}, axis = (k: number) => DS_AXIS0 + DS_PITCH * k, pier = (j: number) => axis(j) + DS_PITCH / 2;
  const TOP = 17.86, BAY: [number, number] = [6.75, 13.95], BAY_W = 3.0, DEPTH = 0.7, ROWS = 9;
  resetFaces();
  // ground and mezzanine between dark granite columns (0.8 m, under the brick piers): shop glass, a sign band, mezzanine glass
  const ground = face(F, 0, 5.1, 'bronze');
  for (let k = 0; k < DS_BAYS; k++) {
    const t = axis(k), w = DS_PITCH - 0.8;
    if (k === 4) {
      // the passage into the block, under a concrete canopy; glazed mezzanine over it
      opening(b, ground, t, 0.05, w, 2.95, {depth: 4.0, back: 'dark', frame: 'dark', edge: 0.08});
      opening(b, ground, t, 3.25, w, 1.7, {depth: 0.35, frame: 'dark', cols: 3});
      slab(b, f, t, 2.95, w + 0.5, 0.3, 1.3, 'concrete');
      continue;
    }
    opening(b, ground, t, 0.05, w, 4.9, {depth: 0.35, frame: 'dark', cols: 3, bars: [2.8, 3.1]});
    slab(b, f, t, 2.75, w - 0.1, 0.4, 0.3, 'dark');
  }
  // fascia over the mezzanine: a deep weathered-concrete band
  face(F, 5.1, 6.7, 'concrete');
  slab(b, f, 22.4, 5.1, 44.8, 1.6, 0.55, 'concrete');
  // the glass bays between pale grey brick piers
  const bays = face(F, 6.7, 14.0, 'greyBrick'), r = DEPTH - 0.02;
  const transoms = Array.from({length: ROWS - 1}, (_, i) => BAY[0] + (BAY[1] - BAY[0]) * (i + 1) / ROWS);
  for (let k = 0; k < DS_BAYS; k++) {
    const t = axis(k), rd = dsRound(k);
    const colsAt = rd.left && rd.right ? [BAY_W / 2] : rd.right ? [0.95] : [BAY_W - 0.95];
    opening(b, bays, t, BAY[0], BAY_W, BAY[1] - BAY[0], {depth: DEPTH, frame: 'dark', rows: ROWS, colsAt, edge: 0.07});
    if (rd.left) roundedGlassJamb(b, f, {t: t - BAY_W / 2, side: 1, y0: BAY[0] + 0.07, y1: BAY[1] - 0.07, depth: DEPTH, r, transoms, glass: 'glass', frame: 'dark'});
    if (rd.right) roundedGlassJamb(b, f, {t: t + BAY_W / 2, side: -1, y0: BAY[0] + 0.07, y1: BAY[1] - 0.07, depth: DEPTH, r, transoms, glass: 'glass', frame: 'dark'});
  }
  // upper fascia, the attic with its row of small windows, and the concrete brackets over every pier
  const attic = face(F, 14.0, TOP, 'greyBrick');
  slab(b, f, 22.4, 14.0, 44.8, 1.5, 0.9, 'concrete');
  for (let k = 0; k < DS_BAYS; k++) opening(b, attic, axis(k), 15.6, 2.8, 0.55, {depth: 0.25, frame: 'dark', cols: 3});
  for (let j = -1; j < DS_BAYS - 1; j++) {
    slab(b, f, pier(j), 15.5, 0.45, 3.2, 0.35, 'concrete');
    slab(b, f, pier(j), 18.45, 0.75, 0.3, 0.55, 'concrete');
  }
  flushFaces(b);
}
