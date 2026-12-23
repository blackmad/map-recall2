import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import type {Col} from './modern-front-kit';
import {offset, rect, round, slabOf, storeys as kitStoreys, type StoreyOptions} from './glass-storey-kit';
import type {Pt} from './monument-front-kit';

/**
 * Breitner Center (2001) on the Omval: a tower of three slabs and a long low wing that
 * ends in a curve. White floor edges run round dark glass; the east slab stands on round columns and has a loggia cut out of its top.
 *
 * Plan from the BAG outline and the national height survey (AHN). Floors, loggia, frames and columns read off flat pictures made from Gemeente
 * Amsterdam panoramas recording_2025-06-20_12-01-53_01682 (east), _01828 (west) and views _01670, _01701 (20 June 2025, CC BY 4.0). Guessed: the
 * north side, of which only the foot could be seen, and the depth of the loggia.
 *
 * Model axes: +x is compass 69.7 degrees, +z compass 159.7. Heights are above the pavement.
 */
const EDGE: Col = 'white', GLASS: Col = 'glass', PANEL: Col = 'stone', BAR: Col = 'bronze', DARK: Col = 'dark', ROOF: Col = 'slate';
const STEP = 3.56, BAND = 0.55;

const storeys = (b: BuildingTools, ring: Pt[], y0: number, y1: number, bands: number[], skip?: StoreyOptions['skip'], band = BAND) => kitStoreys(b, ring, y0, y1, bands, {skip, band, glass: GLASS, edge: EDGE, bar: BAR});
const levels = (y0: number, y1: number, from = 8.6) => { const out: number[] = []; for (let y = from; y < y1 - 0.1; y += STEP) if (y > y0 - 0.1) out.push(y); return out; };

/** The east slab on its columns, with the loggia at the top and the notch at its north corner. */
function east(b: BuildingTools) {
  const x0 = 6.2, x1 = 15.9, z0 = 19.9, z1 = 54.3, hidden = (x: number) => x < x0 + 0.1;
  storeys(b, rect(x0, x1, z0, z1), 8.0, 19.8, levels(8, 19.8), hidden); storeys(b, rect(x0, x1, 27.5, z1), 19.8, 33.5, levels(19.4, 33.4), hidden);
  storeys(b, rect(x0, x1, z0, z1), 33.5, 73.2, levels(33.4, 73), hidden); storeys(b, rect(x0, x1, 40.3, z1), 73.2, 80.2, levels(73, 79.7), hidden);
  slabOf(b, rect(x0, 9.2, z0 + 0.3, 27.5), 19.8, 33.5, GLASS); b.add(new T.CylinderGeometry(0.35, 0.35, 13.7, 12), EDGE, 14.7, 26.65, 21.3);
  slabOf(b, rect(x0, x1, z0, z1).map(([x, z]): Pt => [x === x0 ? x : x + 0.1, z + (z > 30 ? 0.1 : -0.1)]), 7.6, 8.0, EDGE);
  // loggia: a bowed glass wall, columns, the round window and the roof that runs over it
  const bow: Pt[] = [[x0, z0 + 0.6], [9, z0 + 0.6], [10.6, 24], [11.3, 30], [10.8, 36], [9.6, 40.3], [x0, 40.3]]; slabOf(b, bow, 73.2, 80.2, GLASS);
  for (const y of [75.6, 77.9]) slabOf(b, offset(bow, 0.08), y, y + 0.12, EDGE);
  slabOf(b, rect(x0, x1 + 0.25, z0 - 0.25, z1 + 0.25), 80.2, 80.95, EDGE);
  const posts = [51.0, 43.9, 36.8, 29.7, 22.6];
  for (const z of posts) {
    b.add(new T.CylinderGeometry(0.62, 0.62, 7.6, 16), PANEL, 14.4, 3.8, z); if (z < 40) b.add(new T.CylinderGeometry(0.36, 0.36, 7.0, 12), EDGE, 14.4, 76.7, z);
    b.box(14.4, 80.95, z, 0.7, 5.2, 0.7, EDGE); b.box(10.2, 86.0, z, 9.1, 0.65, 0.5, EDGE);
  }
  b.box(14.4, 86.1, 36.8, 0.7, 0.65, 29.1, EDGE);
  for (const y of [81.5, 82.0]) { b.box(x1, y, 37.1, 0.05, 0.05, 34.2, BAR); b.box(11, y, 54.3, 9.7, 0.05, 0.05, BAR); }
  // the hall under it, glass with thin rails, round at the south corner
  const hall: Pt[] = [[2, 20.3], [12.6, 20.3], [13.4, 48.6], [12.9, 50.9], [11.4, 52.4], [9.4, 52.9], [2, 52.6]]; slabOf(b, hall, 0, 7.6, GLASS);
  for (let y = 0.9; y < 7.4; y += 0.93) slabOf(b, offset(hall, 0.07), y, y + 0.09, BAR); slabOf(b, offset(hall, 0.1), 0, 0.35, DARK);
}

/** The middle slab, white panels with small windows, glass on the ends, and the higher wall on its west side. */
function middle(b: BuildingTools) {
  const x0 = -3.6, x1 = 6.2, z0 = 20.5, z1 = 52.9, seen = levels(8.6, 88);
  slabOf(b, rect(x0, 1.2, z0, z1), 0, 90, PANEL); storeys(b, rect(1.2, x1, z0 + 0.4, z1 - 0.4), 0.02, 89.4, seen, (_x, z) => z > z0 + 1 && z < z1 - 1);
  b.box(x0 + 1.2, 90, (z0 + z1) / 2, 2.4, 2.6, z1 - z0, PANEL); b.box(3, 89.4, 37, 6.4, 1.2, 28, ROOF); b.box(1.6, 90.4, 43, 3.8, 4.6, 6, PANEL);
  // square windows on the two ends, one a storey
  for (const y of seen) for (const [z, s] of [[z0, -1], [z1, 1]]) b.box(-1.5, y + 1.1, z + s * 0.02, 1.3, 1.4, 0.12, GLASS);
  // west side: a long window bay and rows of small windows above the lower slab
  slabOf(b, round(x0 - 1.4, x0 + 1, 20.9, 45, 1.1), 85.4, 86.3, EDGE); slabOf(b, round(x0 - 1.3, x0 + 1, 21, 44.9, 1.0), 86.3, 88.2, GLASS); slabOf(b, round(x0 - 1.4, x0 + 1, 20.9, 45, 1.1), 88.2, 89.0, EDGE);
  for (const y of [79.3, 75.7, 72.2, 68.6, 65.1]) for (const [z, w, h] of [[23.4, 4.2, 1.5], [33.7, 0.6, 2.3], [49.9, 1.4, 1.5]]) b.box(x0, y, z, 0.12, h, w, GLASS);
  slabOf(b, rect(-6, -1.8, 8.4, 20.5), 0, 62.6, PANEL); for (const y of seen.filter(v => v > 14 && v < 60)) b.box(-3.9, y + 0.9, 8.4, 2.4, 1.6, 0.12, GLASS);
}

/** The west slab with its round corners, an open floor at the top and a frame over the terrace. */
function west(b: BuildingTools) {
  const ring = round(-13, -3.6, 13.1, 48, 2.6), hidden = (x: number) => x > -3.7;
  storeys(b, ring, 5.0, 56, levels(5, 56, 5.04), hidden, 0.95); slabOf(b, offset(ring, -1.2), 0, 5.0, DARK);
  slabOf(b, round(-11.2, -3.6, 15, 46.5, 1.6), 56, 58.9, GLASS); slabOf(b, offset(ring, 0.35), 58.9, 59.5, EDGE);
  for (const z of [15.8, 23, 30.2, 37.4, 45]) { b.add(new T.CylinderGeometry(0.4, 0.4, 5, 12), PANEL, -12.2, 2.5, z); b.add(new T.CylinderGeometry(0.3, 0.3, 2.9, 10), EDGE, -12.1, 57.45, z); b.box(-11.6, 59.5, z, 0.55, 3.3, 0.55, EDGE); b.box(-7.6, 62.2, z, 7.6, 0.5, 0.4, EDGE); }
  b.box(-11.6, 62.3, 30.4, 0.55, 0.5, 29.75, EDGE);
}

/** The low wing: three glazed storeys with white edges over a ground floor set back behind columns. */
function wing(b: BuildingTools) {
  const ring: Pt[] = [[9.2, 9], [9.2, -29.6], [8.2, -31.4], [5.9, -31.5], [5.8, -34], [1.7, -34.2], [1.1, -40.7], [-0.4, -45.7], [-3.4, -51.2], [-6.5, -55.1], [-9, -57.4], [-10.6, -57.1], [-11.5, -55.5], [-11.5, -50.5], [-13.1, -50.4], [-13.1, -25.5], [-11.2, -25.4], [-11.2, -15.8], [-13.1, -15.7], [-13, 9.6], [-6, 9.6]];
  slabOf(b, offset(ring, -0.9), 0, 4.5, DARK); storeys(b, ring, 4.5, 13.8, [4.5, 8.05, 11.6], undefined, 0.75); slabOf(b, offset(ring, 0.18), 13.8, 14.8, EDGE); slabOf(b, offset(ring, -0.4), 14.8, 14.9, ROOF);
  for (const [x, z] of [[8.7, 6], [8.7, -1], [8.7, -8], [8.7, -15], [8.7, -22], [8.5, -28.6], [1.2, -36.4], [-0.4, -43.6], [-3.9, -50.2], [-8.6, -56.1], [-12.5, -48], [-12.5, -41], [-12.5, -34], [-12.5, -27], [-12.5, -13], [-12.5, -6], [-12.5, 1], [-12.5, 8]]) b.add(new T.CylinderGeometry(0.33, 0.33, 4.5, 10), EDGE, x, 2.25, z);
  // porch on the square and the link to the tower
  b.box(10.7, 4.6, -3.2, 2.7, 0.6, 24.4, EDGE); for (const z of [-15, -9, -3, 3, 8.6]) b.add(new T.CylinderGeometry(0.2, 0.2, 4.6, 8), BAR, 11.7, 2.3, z);
  storeys(b, rect(-1.8, 8.6, 9.1, 20.5), 4.6, 12.3, [4.6, 8.15, 11.6], (x, z) => x < 8.5 && z > 9.2, 0.75); b.box(3.4, 0, 14.8, 9.4, 4.6, 11.3, DARK);
  for (const [x, z] of [[-6, -38], [-7, -8], [2, -4], [2, -26]]) b.box(x, 14.8, z, 2.2, 1.5, 2.2, PANEL);
}

export function buildBreitnerTower(b: BuildingTools) { east(b); middle(b); west(b); wing(b); }
