import * as T from 'three';
import polygonClipping, {type Polygon} from 'polygon-clipping';
import type {BuildingTools} from './cultural-builders';
import {put, slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import type {Win} from './hand-block-kit';
import {build, columns, roofAt, type Row, type Style} from './harmoniehof-flats-builder';
import {type Run, type Shell} from './harmoniehof-builder';
import krusemanSource from './epen-krusemanstraat-footprints.json';
import bertelmanstraatSource from './epen-bertelmanstraat-footprints.json';
import bertelmanpleinSource from './epen-bertelmanplein-footprints.json';

/**
 * J.C. van Epen's housing block round the Bertelmanplein (Amsterdam-Zuid, Hoofddorppleinbuurt/Bertelmanpleinbuurt; ordekaart
 * object 10180, orde 1, 1921; 32 five-storey BAG panden, the 33 court sheds and the court building stay with the building
 * tiles). One closed ring of portiek flats split per front into three models on the whole complex's frame
 * (block-complex-prepare --complex --surface-pand --party=shell):
 *  - epen-krusemanstraat: the Cornelis Krusemanstraat front (12 panden, Amstelveenseweg corner to Des Présstraat corner);
 *  - epen-bertelmanstraat: the Bertelmanstraat front with the Des Présstraat corner (8 panden);
 *  - epen-bertelmanplein: the Bertelmanplein, Bernard Kochstraat and Amstelveenseweg fronts (12 panden).
 * The same architect's language as the Harmoniehof west block (harmoniehof-flats-builder): five storeys of red-brown brick
 * under a flat roof behind a parapet with a red tiled coping, cream three-light casements set in on a 2.4 m pitch with brick
 * soldier lintels, and portiek stairs: a single dark door under three narrow stair lights that sit half a storey between
 * the window rows, an iron lantern on a bracket beside the door. The fronts are broken by canted bays and bowed corners that
 * the 3DBAG outline already carries (each facet takes one window), and chimney stacks rise over the parapet.
 * Heights read off the rectified Gemeente Amsterdam panoramas (CC BY 4.0, 50 px/m): Bertelmanplein brief crops
 * w02-215 (recording_2025-07-30_07-40-42_00849) and w09-171 (_00949); rows in metres over the pavement, the photo's eaves 16.0 m.
 * Not modelled: the iron hoist hooks over the stair lights, the brick soldier lintels (the reveals carry the openings), the
 * downpipes, the letterbox panels beside the doors, ivy.
 */

const WIN = (o: Partial<OpenOpts>): OpenOpts => ({depth: 0.15, edge: 0.07, bar: 0.06, ...o});

/** Bertelmanplein w02-215 / w09-171: window rows as fractions of the photo's 16.0 m eaves (ground 1.0-2.6 m, then 4.15-5.65 m every 3.1 m;
 * the top row 13.6-14.8 m, shorter). */
export const ROWS: Row[] = [[1.0, 2.6], [4.15, 5.65], [7.25, 8.75], [10.35, 11.85], [13.6, 14.8]].map(([a, c]): Row => [a / 16, c / 16]);

/** The stair lights over a door column: 0.62 m wide, 1.5 m tall, centred half way between storey rows 1-2, 2-3 and 3-4
 * (w09-171: 5.7-7.3, 8.8-10.4, 11.9-13.5 m). */
export const stairLights = (frame: Col) => (c: number, _top: number, rows: Row[]): Win[] => {
  const out: Win[] = [];
  for (let k = 1; k <= 3 && k + 1 < rows.length; k++) {
    const m = ((rows[k][0] + rows[k][1]) / 2 + (rows[k + 1][0] + rows[k + 1][1]) / 2) / 2;
    out.push({s: c, w: 0.62, y: [m - 0.75, m + 0.75], o: WIN({frame, rows: 2, edge: 0.06})});
  }
  return out;
};

/** The two doors of a portiek pair stand this far apart, one either side of the party line (w02-215: 2.3 m). */
export const PAIR = 2.3;

/**
 * Window and door columns of a front run. The mirrored houses put their stairs side by side at the party line: at every
 * interior pand seam of the run a pair of doors, one 1.15 m either side of it, each under its own column of stair lights
 * (Bertelmanplein w02-215: the seam 3.1 m along the 12.4 m front, the doors at 1.9 and 4.2 m; w15-216). A run with no seam
 * between 6 and 7.5 m long takes one door at its middle (w09-171: window, stair, window on 6.6 m). The 1.6 m windows stand
 * on the centred 2.4 m grid, less the columns within 1.6 m of a door; a canted bay's 1.3-2.2 m facet takes one narrower window
 * (Bertelmanstraat w04-125: a light on every storey of each facet).
 */
export function portiekLayout(e: {len: number}, seams: number[]): {cols: number[]; doors: number[]} {
  const grid = columns(e.len, 2.4, 1.6, 1.3), doors: number[] = [];
  const fits = (d: number) => d - 0.5 >= 0.4 && d + 0.5 <= e.len - 0.4;
  for (const v of seams) if (fits(v - PAIR / 2) && fits(v + PAIR / 2)) doors.push(v - PAIR / 2, v + PAIR / 2);
  if (!seams.length && e.len >= 6 && e.len <= 7.5) doors.push(e.len / 2);
  const cols = [...grid.filter(c => doors.every(d => Math.abs(c - d) >= 1.6)), ...doors].sort((x, y) => x - y);
  return {cols, doors: doors.sort((x, y) => x - y)};
}

/** The iron lantern of each door (Bertelmanplein w01-125, w03-215, w15-216): an octagonal dark lamp on a bracket at 3.1 m beside the door, on
 * the outer side of a pair, on the left of a single door. */
const decor = (canopy: boolean) => (b: BuildingTools, F: FR, at: {len: number; doors: number[]; kept: Set<number>}) => {
  const br = (Math.atan2(F.f.n[0], -F.f.n[1]) * 180 / Math.PI + 360) % 360, canopied = canopy && ((br > 100 && br < 170) || (br > 230 && br < 260));
  for (const d of at.doors) {
    // the thin flat canopy over a pair of doors on the south-east and west-south-west fronts (Krusemanstraat w14-156,
    // Bertelmanstraat w03-246, w04-125; none on the north-west fronts, w01-337, w02-337): 3.6 m wide, 0.6 m deep, its top at
    // 2.7 m, drawn once from the pair's left door
    const right = at.doors.find(o => Math.abs(o - d - PAIR) < 0.05);
    if (canopied && right !== undefined && at.kept.has(Math.round(d * 100)) && at.kept.has(Math.round(right * 100))) slab(b, F.f, d + PAIR / 2, 2.55, 3.6, 0.15, 0.6, 'stone');
    if (!at.kept.has(Math.round(d * 100))) continue;
    const side = at.doors.some(o => Math.abs(o - d - PAIR) < 0.05) ? -1 : at.doors.some(o => Math.abs(d - o - PAIR) < 0.05) ? 1 : -1, x = d + side * 0.9;
    if (x < 0.4 || x > at.len - 0.4) continue;
    slab(b, F.f, x, 3.55, 0.06, 0.06, 0.32, 'dark');
    put(b, F.f, new T.CylinderGeometry(0.15, 0.1, 0.5, 8).translate(0, 0.25, 0), x, 3.05, 0.3, 'dark');
  }
};

/** Even-odd point in ring ([x, z] vertices). */
function inside(r: number[][], x: number, z: number): boolean {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
  return c;
}

/**
 * The court test of a perimeter block from all its members' outlines: a point in a hole of their union (outlines snapped to
 * 1 cm so touching BAG outlines weld). harmoniehof-builder's `enclosed` casts rays 80 m long, and this court is 100 m across:
 * from its east side the westward rays missed and the court walls were drawn as street fronts.
 */
export function courtOf(rings: number[][][]): (x: number, z: number) => boolean {
  const snap = (v: number) => Math.round(v * 100) / 100;
  const polys: Polygon[] = rings.map(r => [r.map(p => [snap(p[0]), snap(p[1])] as [number, number])]);
  const holes = polygonClipping.union(polys[0], ...polys.slice(1)).flatMap(p => p.slice(1));
  return (x, z) => holes.some(h => inside(h, x, z));
}

/** A part's shell on the complex's common ground (block-complex-prepare --complex): not levelled again. */
const part = (src: unknown): Shell => ({...(src as Shell), groundsNAP: undefined});
/** The other parts' outlines: walls on them are drawn plain. */
const seams = (src: unknown): number[][][] => {
  const s = src as {complexRings?: number[][][]; nativeRings: number[][][]};
  const own = new Set(s.nativeRings.map(r => JSON.stringify(r)));
  return (s.complexRings ?? []).filter(r => !own.has(JSON.stringify(r)));
};

const style = (tag: string, src: unknown, canopy: boolean): Style => {
  const court = courtOf((src as {complexRings: number[][][]}).complexRings);
  return {
    tag, brick: 'brick', plinth: 'greyBrick', frame: 'frame', groundFrame: 'frame', trim: 'stone', roof: 'concrete',
    pitch: 2.4, winW: 1.6, cols: 3, groundW: 1.6, rows: ROWS, towers: [], lean: true, winDepth: 0.16, winEdge: 0.08, facetMin: 1.3,
    stairBay: stairLights('frame'), door: {w: 1.0, cols: 1, back: 'dark', y: [0.15, 2.3]}, straddle: true,
    layout: (e: Run, s: number[]) => portiekLayout(e, s), decor: decor(canopy), roofFor: () => 'concrete',
    seam: seams(src), isCourt: court,
  };
};

/** Plan centroid of a ring (vertex mean). */
const centroid = (r: number[][]): [number, number] => [r.reduce((a, p) => a + p[0], 0) / r.length, r.reduce((a, p) => a + p[1], 0) / r.length];

/**
 * One brick chimney stack over each pand's roof (Bertelmanplein w02-215, Bertelmanstraat w02-67, Krusemanstraat w01-337: a 0.9 x 0.6 m stack rising about 1.2 m over the
 * parapet with a dark cap), at the pand outline's centroid: the stacks' own positions are not surveyed.
 */
function chimneys(b: BuildingTools, src: Shell) {
  for (const r of src.nativeRings) {
    const [x, z] = centroid(r), y = roofAt(src, x, z);
    if (!Number.isFinite(y) || y < 10) continue;
    b.add(new T.BoxGeometry(0.9, 1.75, 0.6).translate(x, y + 0.85, z), 'brick');
    b.add(new T.BoxGeometry(1.0, 0.1, 0.7).translate(x, y + 1.75, z), 'dark');
  }
}

const make = (tag: string, raw: unknown, canopy: boolean) => (_w: number, _d: number, b: BuildingTools) => {
  const src = part(raw);
  build(b, src, style(tag, raw, canopy));
  chimneys(b, src);
};
export const buildEpenKrusemanstraat = make('k', krusemanSource, true);
export const buildEpenBertelmanstraat = make('s', bertelmanstraatSource, true);
export const buildEpenBertelmanplein = make('p', bertelmanpleinSource, false);
