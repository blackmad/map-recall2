import * as T from 'three';
import polygonClipping, {type Polygon} from 'polygon-clipping';
import type {BuildingTools} from './cultural-builders';
import {put, slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import type {Win} from './hand-block-kit';
import {build, columns, roofAt, runSeams, runTop, type Row, type Style} from './harmoniehof-flats-builder';
import {type Run, type Shell} from './harmoniehof-builder';
import krusemanSource from './epen-krusemanstraat-footprints.json';
import bertelmanstraatSource from './epen-bertelmanstraat-footprints.json';
import bertelmanpleinSource from './epen-bertelmanplein-footprints.json';
import amstelveenSource from './epen-amstelveenseweg-footprints.json';
import kochSource from './epen-bernard-kochstraat-footprints.json';
import willaertSource from './epen-willaertstraat-footprints.json';
import lastmanSource from './epen-lastmankade-footprints.json';
import desPresSource from './epen-des-presstraat-footprints.json';
import pleinWestSource from './epen-bertelmanplein-west-footprints.json';
import hartSource from './epen-roelof-hartstraat-footprints.json';
import hobbemaSource from './epen-hobbemakade-footprints.json';
import terborgSource from './epen-gerard-terborgstraat-footprints.json';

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

type Decor = NonNullable<Style['decor']>;
const style = (tag: string, src: unknown, canopy: boolean, dec?: Decor, extra?: Partial<Style>): Style => {
  const court = courtOf((src as {complexRings: number[][][]}).complexRings);
  return {
    tag, brick: 'brick', plinth: 'greyBrick', frame: 'frame', groundFrame: 'frame', trim: 'stone', roof: 'concrete',
    pitch: 2.4, winW: 1.6, cols: 3, groundW: 1.6, rows: ROWS, towers: [], lean: true, winDepth: 0.16, winEdge: 0.08, facetMin: 1.3,
    stairBay: stairLights('frame'), door: {w: 1.0, cols: 1, back: 'dark', y: [0.15, 2.3]}, straddle: true,
    layout: (e: Run, s: number[]) => portiekLayout(e, s), decor: dec ?? decor(canopy), roofFor: () => 'concrete',
    seam: seams(src), isCourt: court, ...extra,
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

/* ---------------------------------------------------------------------------------------------------------------------------
 * Lane blocks-epen-bertelman2-20261207: the two Van Epen complexes beside the Bertelmanplein block. Everything below is new;
 * the three 1921 models above draw unchanged (their decor is the default of `style`).
 * ------------------------------------------------------------------------------------------------------------------------- */

/** The compass bearing (degrees from north, clockwise) of a front's outward normal. */
const bearingOf = (F: FR) => (Math.atan2(F.f.n[0], -F.f.n[1]) * 180 / Math.PI + 360) % 360;

/**
 * Van Epen's six-sided iron lantern hung flat on the wall over each portiek door of ordekaart 10182 (Amstelveenseweg w16-269,
 * w19-268: a pair over the paired doors, standing on the canopy; Bertelmanstraat w11-125: over the doors, no canopy): a dark
 * elongated hexagonal lamp 0.36 m wide and 0.8 m tall, its pointed ends tapering over 0.18 m, centred 3.75 m up, 12 cm off
 * the wall on a short bracket.
 */
export function hexLantern(b: BuildingTools, F: FR, s: number, yc: number) {
  const W = 0.36, H = 0.8, t = 0.18;
  put(b, F.f, new T.CylinderGeometry(W / 2, W / 2, H - 2 * t, 6).translate(0, -(H - 2 * t) / 2, 0), s, yc + (H - 2 * t) / 2, 0.14, 'dark');
  put(b, F.f, new T.ConeGeometry(W / 2, t, 6).translate(0, t / 2, 0), s, yc + H / 2 - t, 0.14, 'dark');
  put(b, F.f, new T.ConeGeometry(W / 2, t, 6).rotateX(Math.PI).translate(0, -t / 2, 0), s, yc - H / 2 + t, 0.14, 'dark');
  slab(b, F.f, s, yc + H / 2 - 0.05, 0.05, 0.05, 0.16, 'dark');
}

/**
 * The 1921 complex 10182's door parts: the hexagonal lantern over every kept door, and on the Amstelveenseweg front (facing
 * west, 255-285 degrees; w14-269 to w21-270) the thin flat canopy over each door pair, as on the Bertelmanplein block's
 * south-east fronts (3.6 m wide, 0.6 m deep, its top at 2.7 m). The Bertelmanstraat and Willaertstraat doors have none
 * (w11-125, w06-125).
 */
const decor1921 = (b: BuildingTools, F: FR, at: {len: number; doors: number[]; kept: Set<number>}) => {
  const br = bearingOf(F), canopied = br > 255 && br < 285;
  for (const d of at.doors) {
    const right = at.doors.find(o => Math.abs(o - d - PAIR) < 0.05);
    if (canopied && right !== undefined && at.kept.has(Math.round(d * 100)) && at.kept.has(Math.round(right * 100))) slab(b, F.f, d + PAIR / 2, 2.55, 3.6, 0.15, 0.6, 'stone');
    if (at.kept.has(Math.round(d * 100)) && d > 0.4 && d < at.len - 0.4) hexLantern(b, F, d, 3.75);
  }
};

const make1921 = (tag: string, raw: unknown, extra?: Partial<Style>) => (_w: number, _d: number, b: BuildingTools) => {
  const src = part(raw);
  build(b, src, style(tag, raw, false, decor1921, extra));
  chimneys(b, src);
};
/** Ordekaart 10182 (1921): the Amstelveenseweg front 173-197 with the Bernard Kochstraat corner (13 panden). */
export const buildEpenAmstelveenseweg = make1921('a', amstelveenSource);
/** Ordekaart 10182: the Bernard Kochstraat front 2-38 (5 panden). */
export const buildEpenBernardKochstraat = make1921('b', kochSource, {
  // the diagonal court wall (11.7, -26.6)-(17.4, -34.7) of Bernard Kochstraat 26-30 (3DBAG piece 53), where 34-38's lower 13.3 m
  // roof piece leans on it: its top window pierced that roof
  plainAt: (x, z) => Math.hypot(x - 14.55, z + 30.65) < 0.5,
});
/** Ordekaart 10182: Bertelmanplein 100-136, Bertelmanstraat 76-104 and the Willaertstraat front (9 panden). */
export const buildEpenWillaertstraat = make1921('w', willaertSource, {
  // the 1.6 m jog between Bertelmanplein 132 and 124 (two 3DBAG pieces 0.5 m out of line): its window stack stood past the wall
  holdOn: [[[21.4, 6.8], [22.9, 7.8]]],
});

/**
 * Ordekaart 10179 (J.C. van Epen, 1926; rijksmonument 504924): the closed block between Bertelmanstraat, Des Presstraat,
 * Pieter Lastmankade, Bernard Kochstraat and Bertelmanplein. The register: three storeys under saddle roofs of red pantiles with
 * brick chimneys at regular intervals, a darker brick ground storey, round-arched portieken at some entrances on the short
 * sides, windows set regularly, some with ladder-divided side lights. A different language from the 1921 blocks beside it:
 * not five storeys under a flat roof but three under a pitched roof, eaves at 8.4 m (rectified crop w01-305 of
 * epen-des-presstraat, 50 px/m), bowed corners, no stair lights.
 * Rows over the pavement in metres (w01-305, Lastmankade-brief w09-305 and w10-306 of the Bertelmanstraat front, the 2025
 * Lastmankade panoramas): the ground openings 0.5-2.25 m, the first-storey windows 3.6-5.15 m, the second 6.35-7.6 m, the same
 * on every run. Each run gets them as fractions of its own 3DBAG top (rows1926): fractions of one 8.4 m eaves put the ground
 * openings over the 2.45 m dark band on the 9.9 m corner houses of Lastmankade 69-70, and the kit dropped them (a blank ground
 * floor on the corner), while the storey lines stepped between houses that stand in one row in the photo.
 */
export const ROWS_1926: Row[] = [[0.5, 2.25], [3.6, 5.15], [6.35, 7.6]];
export const rows1926 = (top: number): Row[] => ROWS_1926.map(([a, c]): Row => [a / top, c / top]);

/**
 * Columns of a 1926 front run (w01-305, w09-305, w10-306, the 2025 Lastmankade panoramas): the mirrored houses put their doors
 * together at each party line, a pair of dark doors in one dark-brick surround, each door on its own house's side under a narrow
 * light on each storey; between two party lines one wide window per storey in the middle of the free wall (1.95 m, side lights
 * either side of a casement pair). A run with no interior seam takes windows on a 2.9 m grid (the 8.6 m Bernard Kochstraat end
 * of Lastmankade 70, crop 0157 w215: three a storey); a short facet (a bowed corner) one window.
 *
 * Each door stands DOOR_HALF either side of the party line: two 0.85 m doors with a 0.35 m pier between, each on its own house's
 * 3DBAG piece (an opening across two pieces cut both and their reveals z-fought, audit:glb on Lastmankade).
 */
export const DOOR_HALF = 0.6;
const DOOR_W = 0.85, GROUP = DOOR_HALF + DOOR_W / 2;
export function layout1926(e: {len: number}, seams: number[]): {cols: number[]; doors: number[]} {
  const fits = (v: number) => v - GROUP >= 0.5 && v + GROUP <= e.len - 0.5;
  const pairs = seams.filter(fits), doors = pairs.flatMap(v => [v - DOOR_HALF, v + DOOR_HALF]);
  if (!seams.length) return {cols: columns(e.len, 2.9, 1.95, 1.3), doors: []};
  // the wide window in the middle of the free wall between two door groups (or a group and the run's end), a 0.3 m pier clear
  const cuts = [0, ...seams, e.len], mids: number[] = [];
  for (let k = 0; k + 1 < cuts.length; k++) {
    const lo = pairs.includes(cuts[k]) ? cuts[k] + GROUP + 0.3 : cuts[k] + 0.3;
    const hi = pairs.includes(cuts[k + 1]) ? cuts[k + 1] - GROUP - 0.3 : cuts[k + 1] - 0.3;
    if (hi - lo >= 1.95) mids.push((lo + hi) / 2);
  }
  return {cols: [...mids, ...doors].sort((x, y) => x - y), doors};
}

/** The narrow window over each 1926 door, one per storey: a pair of 0.7 m lights over the door pair, each on its own
 * house's wall (Lastmankade 2025 panoramas; the earlier single 1.15 m light over the party line could not stand on one piece). */
const overDoor = (c: number, _top: number, rows: Row[]): Win[] => rows.slice(1).map(y => ({s: c, w: 0.7, y, o: WIN({frame: 'frame', cols: 1, edge: 0.1, bar: 0.08, bars: [0.74 * (y[1] - y[0])], sill: 'greyBrick'})}));

/**
 * The 1926 door parts: the dark-brick surround of each door group (jambs and a head 0.25 m wide, w01-305), and on
 * the short sides (Des Presstraat, facing 20-50 degrees, and Bernard Kochstraat, 200-230) the round-arched portiek head over the
 * group: a dark-brick half-ring over the surround (Lastmankade-brief w03-127).
 */
/** A closed half-annulus (radii r0-r1, `depth` thick out of the wall) standing on its diameter at y = 0. */
export function halfRing(r0: number, r1: number, depth: number, n = 12): T.BufferGeometry {
  const sh = new T.Shape();
  sh.moveTo(r1, 0);
  for (let k = 1; k <= n; k++) sh.lineTo(r1 * Math.cos(Math.PI * k / n), r1 * Math.sin(Math.PI * k / n));
  for (let k = n; k >= 0; k--) sh.lineTo(r0 * Math.cos(Math.PI * k / n), r0 * Math.sin(Math.PI * k / n));
  return new T.ExtrudeGeometry(sh, {depth, bevelEnabled: false, curveSegments: 1});
}

const decor1926 = (b: BuildingTools, F: FR, at: {len: number; doors: number[]; kept: Set<number>}) => {
  const br = bearingOf(F), short = (br > 20 && br < 50) || (br > 200 && br < 230);
  for (const d of at.doors) {
    const r = at.doors.find(o => Math.abs(o - d - 2 * DOOR_HALF) < 0.02);
    if (r === undefined || !at.kept.has(Math.round(d * 100)) || !at.kept.has(Math.round(r * 100))) continue;
    // jambs up to the head (or the arch's springing), so no two surround pieces share a face (audit:glb coplanar overlap);
    // 10 cm proud: at 3 cm the surround lay within 2-3 cm of 3DBAG pieces standing a few cm off the run line (z-fight)
    const c = d + DOOR_HALF, hw = GROUP + 0.125, spring = short ? 2.4 : 2.25;
    for (const sg of [-1, 1]) slab(b, F.f, c + sg * hw, 0.1, 0.25, spring - 0.1, 0.1, 'greyBrick');
    if (short) put(b, F.f, halfRing(hw - 0.125, hw + 0.125, 0.1), c, spring, 0, 'greyBrick');
    else slab(b, F.f, c, spring, 2 * hw + 0.25, 0.3, 0.1, 'greyBrick');
  }
};

/** Distance from (x, z) to a closed ring's outline. */
const toOutline = (r: number[][], x: number, z: number) => Math.min(...r.map((a, i) => {
  const c = r[(i + 1) % r.length], dx = c[0] - a[0], dz = c[1] - a[1], L2 = dx * dx + dz * dz || 1e-9;
  const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
  return Math.hypot(x - a[0] - u * dx, z - a[1] - u * dz);
}));
/** A wall on the line between two members (a party wall --party=shell keeps where the neighbour's gable stands higher):
 * plain. With the court windows' bars its lights read inside the coincident wall of the neighbour (openings gate: poke). */
export const partyWall = (rings: number[][][]) => (x: number, z: number) => rings.filter(r => toOutline(r, x, z) < 0.3).length > 1;

const style1926 = (tag: string, src: unknown, extra?: Partial<Style>): Style => ({
  tag, brick: 'brick', plinth: 'greyBrick', frame: 'frame', groundFrame: 'frame', trim: 'stone', roof: 'slate',
  pitch: 3.3, winW: 1.95, cols: 3, groundW: 1.95, rows: rows1926(8.4), towers: [], winDepth: 0.16, winEdge: 0.1, transom: 0.74, mullion: 0.08,
  sill: 'greyBrick', gardenRow: {pitch: 3.3, w: 1.4, o: y => ({cols: 2, edge: 0.05, bar: 0.08, bars: [0.74 * (y[1] - y[0])]})},
  facetMin: 1.3, groundBand: 2.45, stairBay: overDoor, door: {w: DOOR_W, cols: 1, back: 'dark', y: [0.15, 2.25]}, stepW: 0.95,
  layout: (e: Run, s: number[]) => layout1926(e, s), variant: (e: Run) => ({rows: rows1926(runTop(e) ?? 8.4)}), decor: decor1926, roofFor: () => 'slate',
  seam: seams(src), isCourt: courtOf((src as {complexRings: number[][][]}).complexRings),
  plainAt: partyWall((src as {complexRings: number[][][]}).complexRings), ...extra,
});

/**
 * The 1926 chimneys: one brick stack per house on the street slope, 1.4 m in from the front (w01-305, w02-37: 0.6 x 0.5 m,
 * their caps about 1.2 m over the eaves line from the pavement), at the middle of the house's longest street edge.
 */
function chimneys1926(b: BuildingTools, src: Shell, court: (x: number, z: number) => boolean, members: number[][][]) {
  for (const r of src.nativeRings) {
    const cx = r.reduce((a, p) => a + p[0], 0) / r.length, cz = r.reduce((a, p) => a + p[1], 0) / r.length;
    let best: {x: number; z: number; len: number} | null = null;
    for (let i = 0; i < r.length; i++) {
      const p = r[i], q = r[(i + 1) % r.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (len < 3) continue;
      const mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, ix = (cx - mx), iz = (cz - mz), il = Math.hypot(ix, iz) || 1;
      // a street edge: outside it neither court nor any member of the complex (a party wall's far side is the neighbour)
      const ox = mx - ix / il * 1.5, oz = mz - iz / il * 1.5;
      if (court(ox, oz) || members.some(m => inside(m, ox, oz))) continue;
      if (!best || len > best.len) best = {x: mx + ix / il * 1.4, z: mz + iz / il * 1.4, len};
    }
    if (!best) continue;
    const y = roofAt(src, best.x, best.z);
    if (!Number.isFinite(y) || y < 6) continue;
    b.add(new T.BoxGeometry(0.6, 1.6, 0.5).translate(best.x, y + 0.6, best.z), 'brick');
    b.add(new T.BoxGeometry(0.7, 0.1, 0.6).translate(best.x, y + 1.45, best.z), 'dark');
  }
}

/**
 * The complex's ground surfaces brought down to y = 0. block-complex-prepare --foot-to-ground lowers only the walls' feet of a
 * member standing over the complex's mean ground (Lastmankade 69-70: 0.8 and 1.1 m in 3DBAG); its ground surface stayed up,
 * the T-junction weld cut every wall over it at that height, and the runs read a 1.06 m eaves: no storey windows, 0.2 m slits.
 */
export function grounded<S extends {surfaces: {type: string; rings: number[][][]}[]}>(src: S): S {
  return {...src, surfaces: src.surfaces.map(f => (f.type === 'GroundSurface' && f.rings.every(r => r.every(p => p[1] > 0)) ? {...f, rings: f.rings.map(r => r.map(p => [p[0], 0, p[2]]))} : f))};
}

const make1926 = (tag: string, raw: unknown, extra?: Partial<Style>) => (_w: number, _d: number, b: BuildingTools) => {
  const src = grounded(part(raw)), st = style1926(tag, raw, extra);
  build(b, src, st);
  chimneys1926(b, src, st.isCourt!, (raw as {complexRings: number[][][]}).complexRings);
};
/** Ordekaart 10179 (1926): the Pieter Lastmankade front 43-70 with both corners (17 panden). */
export const buildEpenLastmankade = make1926('l', lastmanSource);
/** Ordekaart 10179: Des Presstraat 20-30 and Bertelmanstraat 1-17 (9 panden). */
export const buildEpenDesPresstraat = make1926('d', desPresSource);
/** Ordekaart 10179: Bertelmanstraat 19-33, Bertelmanplein 1-13 and Bernard Kochstraat 15-21 (14 panden). */
export const buildEpenBertelmanpleinWest = make1926('e', pleinWestSource);

/* ---------------------------------------------------------------------------------------------------------------------------
 * Lane blocks-epen-lippits-hart-20261207: Van Epen's woon/winkelblok on the Roelof Hartstraat, Hobbemakade and Gerard
 * Terborgstraat (ordekaart 10111, orde 1, J.C. van Epen with M.J.E. Lippits 1920-23 for 'De Samenwerking'; rijksmonument
 * 527823, the north-east block of the Harmoniehof complex; 23 BAG panden). Everything below is new; the models above draw
 * unchanged. Split per front on the whole complex's frame (block-complex-prepare --complex --surface-pand --party=shell
 * [--foot-to-ground]):
 *  - epen-roelof-hartstraat: the Roelof Hartstraat front (N, 29 window axes over shops) with the octagonal corner tower
 *    (6 panden);
 *  - epen-hobbemakade: the Hobbemakade front (O) from the tower to the Gerard Terborgstraat corner and the Terborgstraat's
 *    east end with the set-back part round the gate (6 panden);
 *  - epen-gerard-terborgstraat: the rest of the long Gerard Terborgstraat front (Z, 11 panden).
 * The register 527823 (verbatim in the briefs): five storeys of red/grey brick in cross bond under a flat roof; straight
 * windows of one height and unequal width, single or coupled in twos, threes or fours; the stairs lit by tall, pointed
 * window strips with horizontal glazing bars; the attic storey has small square windows with a six-sided pivot window in the
 * middle under a hoist beam; the doors paired; on the Roelof Hartstraat a fifth full storey over the shops, the window
 * rhythm three, two, two, three lights, and beside each stair strip three steps of brick corbelled out at 45 degrees that
 * break through the eaves.
 * Heights read off the rectified Gemeente Amsterdam panoramas (CC BY 4.0): epen-gerard-terborgstraat w01-197
 * (recording_2025-07-30_09-09-11_00358, 50 px/m) and epen-roelof-hartstraat w01-7 (recording_2025-07-30_09-09-11_00111,
 * 30.7 px/m); the rows agree to 0.1 m on both fronts.
 */

/** Storey rows over the pavement (m): ground, then storeys 1-3 (Terborgstraat w01-197, Roelof Hartstraat w01-7). */
export const ROWS_HART: Row[] = [[1.2, 2.8], [4.5, 6.0], [7.6, 9.1], [10.7, 12.2]];
/** The Roelof Hartstraat's full fifth storey (w01-7: 13.8-15.0 m). */
const FIFTH: Row = [13.8, 15.0];
/** The attic storey's small windows elsewhere (w01-197, epen-hobbemakade w03-196: 13.95-14.55 m). */
const ATTIC: Row = [13.95, 14.55];
/** The older four-storey house at the Roelof Hartstraat's west end inside pand 076662 (w02-13: a shop under three storeys of
 * paired sashes, cornice 13.2 m): rows in metres. */
const ROWS_OLD: Row[] = [[0.6, 2.8], [4.0, 5.6], [6.9, 8.4], [9.7, 11.2]];
const W3 = 1.75, PAIR_H = 1.55, DOOR2 = 1.9;

type Face = 'roelof' | 'kade' | 'terborg' | 'other';
const faceOf = (e: {n: number[]}): Face => {
  const br = (Math.atan2(e.n[0], -e.n[1]) * 180 / Math.PI + 360) % 360;
  return br >= 340 || br < 40 ? 'roelof' : br >= 60 && br < 130 ? 'kade' : br >= 160 && br < 235 ? 'terborg' : 'other';
};

/** Centres of `w`-wide windows on a `pitch` grid centred in [lo, hi] (window edges inside). */
export function fillCols(lo: number, hi: number, w: number, pitch: number): number[] {
  if (hi - lo < w) return [];
  const n = Math.floor((hi - lo - w) / pitch) + 1, s0 = (lo + hi) / 2 - (n - 1) * pitch / 2;
  return Array.from({length: n}, (_, k) => s0 + k * pitch);
}

/** What a door column of this complex carries: a portiek pair under a pointed strip (Terborgstraat), a red house door under a
 * Roelof Hartstraat strip, a single door under a pointed strip (Hobbemakade), the ground door under an outside stair whose
 * landing serves an arched door (`dir`: the side the flight descends to), or the round-arched gate. */
type DoorKind = {kind: 'pair' | 'roelof' | 'single' | 'gate'} | {kind: 'flight'; dir: 1 | -1; strip: number};
type ColInfo = {w: number; cols: number; attic: 'squares' | 'hex' | 'one' | 'none'; upper?: boolean};
export type HartLayout = {cols: number[]; doors: number[]; info: Map<number, ColInfo>; kinds: Map<number, DoorKind>; bay?: boolean; old?: boolean};
type RunLike = {a: number[]; b: number[]; n: number[]; len: number};

/** The Roelof Hartstraat stairs, complex x (w01-7 at 30.7 px/m, the 83.9 m crop from x = -14.5; the fifth behind the tree,
 * where its piers show over the roof): one at the middle of each pand's front but the tower's. */
const ROELOF_X = [-5.5, 11.2, 27.8, 44.5, 61.1], BAY = 16.65;
/** The outside stairs (register: "twee paar monumentale buitentrappen", evenwijdig aan de gevel): each landing at the end of a
 * front beside a recess 1.24 m deep, the flight descending across the recess (epen-gerard-terborgstraat w06-196, w09-196,
 * w10-196; epen-hobbemakade w06-196, w07-196). Keyed by the run's middle (complex x, z) and the end that has the door. */
const FLIGHTS: {x: number; z: number; end: 'a' | 'b'}[] = [{x: -17.1, z: 16.5, end: 'b'}, {x: -1.8, z: 21.0, end: 'a'}, {x: 50.4, z: 36.6, end: 'b'}, {x: 71.3, z: 43.0, end: 'a'}];
/** The recesses between them: two four-light windows (w09-196: 2.0 m, 2.4 m from each end). */
const RECESSES: {x: number; z: number}[] = [{x: -8.6, z: 17.7}, {x: 57.8, z: 37.5}];
/** The set-back front round the gate in the axis of the Cornelis van der Lindenstraat (epen-hobbemakade w03-196). */
const GATE = {x: 26.1, z: 22.9};
/** Hobbemakade: a single pointed strip over a door 0.9 m from the north end (epen-hobbemakade w09-90), and in the chamfered
 * Gerard Terborgstraat corner (register: "in de afgeschuinde hoek een vensterstrook van het trappenhuis boven de toegang"). */
const SINGLES: {x: number; z: number; at: 'b' | 'mid'}[] = [{x: 85.05, z: 6.15, at: 'b'}, {x: 79.7, z: 43.35, at: 'mid'}];
/** Fronts whose party line falls in a jog, not inside the front: one strip over a pair of doors this far from the front's
 * start (a) or end (b) (epen-gerard-terborgstraat w05-196 at Terborgstraat 2.4 m from the west end, w08-196 at the block's west
 * end 1.9 m; epen-hobbemakade w04-196 2.0 m from the east end). */
const END_PAIRS: {x: number; z: number; from: 'a' | 'b'; at: number}[] = [{x: 7.6, z: 21.25, from: 'a', at: 2.4}, {x: -109.0, z: -11.75, from: 'a', at: 1.9}, {x: 42.4, z: 31.65, from: 'b', at: 2.0}];

export function hartLayout(e: RunLike, seams: number[]): HartLayout {
  const info = new Map<number, ColInfo>(), kinds = new Map<number, DoorKind>(), key = (v: number) => Math.round(v * 100);
  const cols: number[] = [], doors: number[] = [];
  const add = (c: number, w: number, n: number, attic: ColInfo['attic'], upper = true) => {
    if (c - w / 2 >= 0.4 && c + w / 2 <= e.len - 0.4 && cols.every(o => Math.abs(o - c) > 0.3)) { cols.push(c); info.set(key(c), {w, cols: n, attic, ...(upper ? {} : {upper: false})}); }
  };
  const door = (d: number, k: DoorKind) => { doors.push(d); kinds.set(key(d), k); };
  const mx = (e.a[0] + e.b[0]) / 2, mz = (e.a[1] + e.b[1]) / 2, at = (p: {x: number; z: number}) => Math.hypot(p.x - mx, p.z - mz) < 1.5;
  const face = faceOf(e), done = () => ({cols: [...cols, ...doors].sort((x, y) => x - y), doors: doors.sort((x, y) => x - y), info, kinds});
  if (face === 'roelof') {
    if (mx < -14.3) {   // the older house: paired sashes on a 1.9 m pitch
      for (const c of fillCols(0.5, e.len - 0.5, 1.1, 1.9)) add(c, 1.1, 2, 'none');
      return {...done(), old: true};
    }
    const ux = (e.b[0] - e.a[0]) / e.len, sOf = (x: number) => (x - e.a[0]) / ux;
    const stairs = ROELOF_X.map(sOf).filter(s => s > 0.8 && s < e.len - 0.8 && mx < 68.5);
    for (const d of stairs) door(d, {kind: 'roelof'});
    for (let k = -2; k <= 7; k++) {
      const x0 = ROELOF_X[0] + k * BAY, s0 = sOf(x0);
      if (!stairs.some(d => Math.abs(d - s0) < 0.5) && !(k >= 0 && k < ROELOF_X.length && mx < 68.5)) add(s0, 2.1, 3, 'none');
      for (const [o, w, n] of [[4.5, 2.1, 3], [7.55, 1.3, 2], [9.05, 1.3, 2], [12.15, 2.1, 3]] as const) add(sOf(x0 + o), w, n, 'none');
    }
    for (let k = cols.length - 1; k >= 0; k--) if (doors.some(d => Math.abs(cols[k] - d) < 1.0 + info.get(key(cols[k]))!.w / 2)) cols.splice(k, 1);
    return done();
  }
  const fl = FLIGHTS.find(at);
  if (fl) {
    // the ground door and the arched landing door 1.9 m from the end, the strip 0.8 m from it, one big four-light window
    // 4.85 m from that end (w06-196: 2.5 m wide), the rest of the front on the 2.6 m grid
    const fromEnd = (v: number) => (fl.end === 'a' ? v : e.len - v), dir: 1 | -1 = fl.end === 'a' ? -1 : 1;
    door(fromEnd(1.9), {kind: 'flight', dir, strip: fromEnd(0.8)});
    add(fromEnd(4.85), 2.5, 4, 'hex');
    const lo = fl.end === 'a' ? 6.4 : 0.4, hi = fl.end === 'a' ? e.len - 0.4 : e.len - 6.4;
    for (const c of fillCols(lo, hi, 1.3, 1.9)) add(c, 1.3, 2, 'one');
    return done();
  }
  if (RECESSES.some(at)) { add(2.4, 2.0, 4, 'hex'); add(e.len - 2.4, 2.0, 4, 'hex'); return done(); }
  const sg = SINGLES.find(at);
  if (sg) door(sg.at === 'b' ? e.len - 0.9 : e.len / 2, {kind: 'single'});
  const ep = END_PAIRS.find(at);
  if (ep) door(ep.from === 'a' ? ep.at : e.len - ep.at, {kind: 'pair'});
  if (at(GATE)) {
    door(e.len / 2, {kind: 'gate'});
    door(e.len / 2 - 3.0, {kind: 'pair'}); door(e.len / 2 + 3.0, {kind: 'pair'});
  } else if (face !== 'kade' && e.len >= 9 && !ep) for (const v of seams) {
    const fits = (d: number) => d - DOOR2 / 2 >= 0.4 && d + DOOR2 / 2 <= e.len - 0.4;
    if (fits(v - PAIR_H) && fits(v + PAIR_H)) { door(v - PAIR_H, {kind: 'pair'}); door(v + PAIR_H, {kind: 'pair'}); }
  }
  // Terborgstraat 5-6.2 m runs without a door: the front of a full-height canted bay (3DBAG draws it, 0.77 m out, with 1.07 m
  // canted cheeks either side). Gerard Terborgstraat 080-082 (w19-196, 50 px/m) and its three twins (w16-197 .. w18-196): on
  // every storey, the ground included, a two-light window, a single, a gap, a single and a two-light window, mirrored
  // (window edges 0.2-1.44, 1.74-2.36 m from each end); white flower-box ledges under the first-storey pairs; no attic lights.
  // Lane gap-bays2-20261208: before, a 0.6 m oriel box from 3.6 m stood on this front (doubling the projection) and
  // 080-082 had two plain three-light windows; the cheeks were blank.
  if (face === 'terborg' && e.len >= 5 && e.len <= 6.2 && !doors.length) {
    for (const [o, w, n] of [[0.82, 1.24, 2], [2.05, 0.62, 1]] as const) for (const c of [o, e.len - o]) { cols.push(c); info.set(key(c), {w, cols: n, attic: 'none'}); }
    return {...done(), bay: true};
  }
  // a canted cheek of such a bay (1.07 m, about 56 degrees off the front): one narrow light on every storey (w19-196 thumb)
  const off = Math.abs(((Math.atan2(e.n[0], -e.n[1]) * 180 / Math.PI + 360) % 360) - 197);
  if (e.len >= 0.9 && e.len <= 1.25 && off >= 40 && off <= 72 && Math.hypot(mx + 30, mz - 6) < 80) {
    cols.push(e.len / 2); info.set(key(e.len / 2), {w: 0.45, cols: 1, attic: 'none'});
    return done();
  }
  doors.sort((x, y) => x - y);
  const free: [number, number][] = [];
  let lo = 0.4;
  for (const d of doors) { const half = kinds.get(key(d))!.kind === 'single' ? 0.5 : DOOR2 / 2; const l = d - half - 1.25; if (l > lo) free.push([lo, l]); lo = Math.max(lo, d + half + 1.25); }
  if (e.len - 0.4 > lo) free.push([lo, e.len - 0.4]);
  for (const [a, b] of free) for (const c of fillCols(a, b, W3, 2.6)) add(c, W3, 3, 'squares');
  if (!cols.length && !doors.length && e.len >= 1.3) add(e.len / 2, Math.min(W3, e.len - 0.8), e.len - 0.8 >= 1.5 ? 3 : 2, 'none');
  return done();
}

/** A pointed end of a stair strip: a white diamond `w` across, its centre `y`, standing 4 cm proud. */
const pointEnd = (b: BuildingTools, F: FR, s: number, y: number, w: number) => put(b, F.f, new T.BoxGeometry(w / Math.SQRT2, w / Math.SQRT2, 0.04).rotateZ(Math.PI / 4).translate(0, 0, 0.02), s, y, 0, 'frame');
/** A pointed strip's panes (two stacked openings with horizontal bars). */
const stripWins = (s: number, w: number, y0: number, y1: number): Win[] => {
  const m = (y0 + y1) / 2, rows = Math.max(3, Math.round((m - y0) / 0.45));
  return [[y0, m - 0.1], [m + 0.1, y1]].map(y => ({s, w, y: y as Row, o: WIN({frame: 'frame', rows, edge: 0.06})}));
};
/** A half disc (radius r) standing in the wall plane, `depth` thick: the dark head of an arched door. */
const halfDisc = (r: number, depth: number) => new T.ExtrudeGeometry(new T.Shape(Array.from({length: 13}, (_, k) => new T.Vector2(r * Math.cos(Math.PI * k / 12), r * Math.sin(Math.PI * k / 12)))), {depth, bevelEnabled: false, curveSegments: 1});

const hartStyle = (tag: string, raw: unknown): Style => {
  const rings = (raw as {nativeRings: number[][][]}).nativeRings;
  const runs: {e: Run; L: HartLayout}[] = [];
  const lay = (e: Run) => {
    let r = runs.find(x => x.e.a[0] === e.a[0] && x.e.a[1] === e.a[1] && x.e.len === e.len);
    if (!r) { r = {e, L: hartLayout(e, runSeams(rings, e))}; runs.push(r); }
    return r.L;
  };
  const layF = (F: FR) => runs.find(x => Math.hypot(x.e.a[0] - F.f.origin[0], x.e.a[1] - F.f.origin[1]) < 0.3 && Math.abs(x.e.len - F.len) < 0.3 && x.e.n[0] * F.f.n[0] + x.e.n[1] * F.f.n[1] > 0.99)?.L;
  const kindAt = (L: HartLayout | undefined, d: number) => L?.kinds.get(Math.round(d * 100));
  const rowsFor = (top: number, five: boolean, old: boolean): Row[] => (old ? ROWS_OLD.filter(r => r[1] < top - 0.6) : [...ROWS_HART, ...(five && top > FIFTH[1] + 0.6 ? [FIFTH] : [])]).map(([a, c]): Row => [a / top, c / top]);
  return {
    tag, brick: 'brick', plinth: 'greyBrick', frame: 'frame', groundFrame: 'frame', trim: 'stone', roof: 'concrete',
    pitch: 2.6, winW: W3, cols: 3, groundW: W3, rows: rowsFor(15.8, false, false), towers: [], winDepth: 0.16, winEdge: 0.07, mullion: 0.07,
    transom: 0.7, sill: 'greyBrick', facetMin: 1.3, straddle: true, stepW: 2.3, copingTop: 0.07,
    door: {w: DOOR2, cols: 2, back: 'dark', y: [0.2, 2.4]},
    layout: (e: Run) => lay(e),
    doorAt: (d, e) => {
      const k = kindAt(lay(e), d)?.kind;
      return k === 'roelof' ? {w: 1.05, cols: 1, back: 'red', y: [0.15, 2.5]} : k === 'single' || k === 'flight' ? {w: 1.0, cols: 1, back: 'dark', y: [0.2, 2.4]}
        : k === 'gate' ? {w: 2.0, cols: 1, back: 'dark', y: [0.05, 2.6]} : undefined;
    },
    column: (c, e, top) => {
      const L = lay(e), inf = L.info.get(Math.round(c * 100));
      if (!inf) return undefined;
      const sq = (s: number): Win => ({s, w: 0.42, y: ATTIC, o: WIN({frame: 'frame', edge: 0.05})});
      const extra: Win[] = top < ATTIC[1] + 0.6 ? [] : inf.attic === 'squares' ? [sq(c - 0.6), sq(c + 0.6)] : inf.attic === 'one' ? [sq(c)]
        : inf.attic === 'hex' ? [sq(c - 0.85), sq(c + 0.85), {s: c, w: 0.55, y: [13.9, 14.6], o: WIN({frame: 'frame', edge: 0.05})}] : [];
      return {w: inf.w, cols: inf.cols, gw: faceOf(e) === 'roelof' && !L.old ? Math.max(inf.w, 1.9) : inf.w, extra, ...(inf.upper === false ? {upper: false} : {})};
    },
    variant: (e: Run) => {
      const top = runTop(e) ?? 15.8, L = lay(e), roelof = faceOf(e) === 'roelof' && !L.old;
      return {
        rows: rowsFor(top, roelof, !!L.old),
        ...(roelof ? {groundBand: 3.25} : {}),
        stairBay: (c: number): Win[] => {
          const k = kindAt(L, c);
          if (!k || k.kind === 'gate') return [];
          if (k.kind === 'roelof') return [...stripWins(c, 0.45, 3.9, 12.9), ...(top > 15.6 ? [{s: c, w: 0.5, y: [14.3, 14.8] as Row, o: WIN({frame: 'frame', edge: 0.05})}] : [])];
          if (k.kind === 'single') return stripWins(c, 0.5, 4.0, 10.4);
          if (k.kind === 'flight') return [...stripWins(k.strip, 0.5, 5.7, 12.4), {s: c, w: 0.9, y: [3.65, 5.25], o: {depth: 0.25, frame: 'stone', edge: 0.08, back: 'dark', cols: 1, bar: 0.1}}];
          const out = stripWins(c, 0.55, 4.0, 10.4);
          // the attic over a pair (left door only): the six-sided pivot window at the party line, a small square either side
          const r = L.doors.find(d => Math.abs(d - c - 2 * PAIR_H) < 0.05 && kindAt(L, d)?.kind === 'pair');
          if (r !== undefined && top > ATTIC[1] + 0.6) { const v = c + PAIR_H; out.push({s: v, w: 0.55, y: [13.9, 14.6], o: WIN({frame: 'frame', edge: 0.05})}, ...[-0.8, 0.8].map(o => ({s: v + o, w: 0.42, y: ATTIC, o: WIN({frame: 'frame', edge: 0.05})}))); }
          return out;
        },
      };
    },
    decor: (b, F, at) => {
      const L = layF(F), roelof = faceOf(F.f) === 'roelof';
      for (const d of at.doors) {
        if (!at.kept.has(Math.round(d * 100))) continue;
        const k = kindAt(L, d);
        if (k?.kind === 'roelof') {
          // the stepped brick either side of the stair strip, corbelled out in three steps and rising 1.0 m through the
          // eaves as pointed piers (w01-7: 0.6 m wide, 0.75 m off the strip's axis, from 9.4 m; the first step 0.22 m proud, clear of the 0.14 m coping)
          for (const sg of [-1, 1]) {
            const x = d + sg * 0.75;
            // each step stops under the coping and starts again over it (a step through the coping band z-fought its faces)
            for (const [y0, dd] of [[9.4, 0.22], [10.3, 0.32], [11.2, 0.42]] as const) { slab(b, F.f, x, y0, 0.6, at.top - 0.25 - y0, dd, 'brick'); slab(b, F.f, x, at.top + 0.12, 0.6, 0.88, dd, 'brick'); }
            put(b, F.f, new T.ConeGeometry(0.42, 0.9, 4).rotateY(Math.PI / 4).translate(0, 0.45, 0), x, at.top + 1.0, 0.21, 'brick');
          }
          if (at.top > 15.6) put(b, F.f, polyRingHex(0.36, 0.08, 0.05), d, 14.55, 0, 'frame');
        } else if (k?.kind === 'gate') {
          // the round-arched gate: a dark head over the opening and a brick arch ring round it
          put(b, F.f, halfDisc(1.0, 0.09), d, 2.6, 0.005, 'dark');
          put(b, F.f, halfRing(1.0, 1.25, 0.08), d, 2.6, 0, 'greyBrick');
        } else if (k?.kind === 'flight') {
          pointEnd(b, F, k.strip, 5.65, 0.5); pointEnd(b, F, k.strip, 12.45, 0.5);
          put(b, F.f, halfDisc(0.45, 0.09), d, 5.25, 0.005, 'dark');
          put(b, F.f, halfRing(0.45, 0.62, 0.06), d, 5.25, 0, 'greyBrick');
          // the flight: a solid brick stair parallel to the front, 1.25 m deep, from the landing at the door (3.55 m, over the
          // ground door) down 3.5 m to the pavement; the landing slab spans the ground door
          const t = (v: number) => d + k.dir * v, sh = new T.Shape([[t(-0.55), 3.55], [t(0.75), 3.55], [t(4.3), 0.1], [t(4.3), 0], [t(1.05), 0], [t(1.05), 2.75], [t(-0.55), 3.1]].map(([x, y]) => new T.Vector2(x, y)));
          put(b, F.f, new T.ExtrudeGeometry(sh, {depth: 1.25, bevelEnabled: false}), 0, 0, 0, 'brick');
          // the dark brick coping along the flight's top
          const len = Math.hypot(3.55, 3.45);
          put(b, F.f, new T.BoxGeometry(len, 0.12, 1.3).rotateZ(-k.dir * Math.atan2(3.45, 3.55)).translate(0, 0, 0.625), t(0.75 + 3.55 / 2), 3.55 / 2 + 0.15, 0, 'greyBrick');
        } else if (k?.kind === 'single' || k?.kind === 'pair') {
          pointEnd(b, F, d, 3.95, k.kind === 'pair' ? 0.55 : 0.5);
          pointEnd(b, F, d, 10.45, k.kind === 'pair' ? 0.55 : 0.5);
        }
      }
      if (!roelof) for (let k = 0; k + 1 < at.doors.length; k++) {
        const v = (at.doors[k] + at.doors[k + 1]) / 2;
        if (kindAt(L, at.doors[k])?.kind !== 'pair' || Math.abs(at.doors[k + 1] - at.doors[k] - 2 * PAIR_H) > 0.05 || at.top < ATTIC[1] + 0.6) continue;
        // the six-sided surround of the attic pivot window and the hoist beam over it (register 527823)
        put(b, F.f, polyRingHex(0.42, 0.09, 0.05), v, 14.25, 0, 'frame');
        slab(b, F.f, v, at.top - 0.62, 0.16, 0.18, 0.6, 'dark');
      }
      if (L) for (const c of at.cols) if (L.info.get(Math.round(c * 100))?.attic === 'hex' && at.top > ATTIC[1] + 0.6 && at.kept.has(Math.round(c * 100))) {
        put(b, F.f, polyRingHex(0.42, 0.09, 0.05), c, 14.25, 0, 'frame');
        slab(b, F.f, c, at.top - 0.62, 0.16, 0.18, 0.6, 'dark');
      }
      // the bay front's white flower-box ledges under the first-storey window pairs (w19-196: 0.1 m proud of the sills' line,
      // 0.25 m out; the small brackets under them left off: audit:glb reads a loose white block as an opening off its wall)
      if (L?.bay) for (const [p, q] of [[0.25, 2.42], [F.len - 2.42, F.len - 0.25]]) {
        slab(b, F.f, (p + q) / 2, ROWS_HART[1][0] - 0.22, q - p, 0.12, 0.25, 'frame');
      }
    },
    roofFor: () => 'concrete', seam: seams(raw), isCourt: hartCourt((raw as {complexRings: number[][][]}).complexRings),
    // a 4.9 m garden wall at the west end whose window row ran past their 3DBAG silhouette (openings gate: outside)
    plainAt: (x, z) => partyWall((raw as {complexRings: number[][][]}).complexRings)(x, z) || [[-105.2, -20.0]].some(([px, pz]) => Math.hypot(x - px, z - pz) < 2.6),
  };
};

/**
 * The block's garden: the wedge between the Gerard Terborgstraat row, the Roelof Hartstraat row and the Hobbemakade row (complex
 * frame). It is closed on the west by the older buildings of the block (register: "in de aansluiting op de oudere bebouwing van
 * het bouwblok een poort"), so the members' union has no hole and courtOf alone reads the garden sides as street fronts. A point
 * north of the Terborgstraat row's court face (z < -20.2 + 0.2746 (x + 107), east of x = 15 z < 13.3 + 0.353 (x - 15): the face line plus 0.8 m), west of the Hobbemakade row (x < 76) and south of
 * the middle of the Roelof Hartstraat row (z > -26.5 + 0.07 x, east of x = -34) is in the garden.
 */
export const hartCourt = (rings: number[][][]) => {
  const hole = courtOf(rings);
  return (x: number, z: number) => hole(x, z) || (x > -118 && x < 76 && z < (x < 15 ? -20.2 + 0.2746 * (x + 107) : 13.3 + 0.353 * (x - 15)) && z > (x > -34 ? -26.5 + 0.07 * x : -45));
};

/** A six-sided ring (outer radius r, band wb) standing in the wall plane, `depth` proud: a hexagonal window surround. */
function polyRingHex(r: number, wb: number, depth: number): T.BufferGeometry {
  const pt = (rr: number, k: number) => new T.Vector2(rr * Math.sin(k * Math.PI / 3), rr * Math.cos(k * Math.PI / 3));
  const outer = new T.Shape(Array.from({length: 6}, (_, k) => pt(r, k)));
  outer.holes.push(new T.Path(Array.from({length: 6}, (_, k) => pt(r - wb, 6 - k))));
  return new T.ExtrudeGeometry(outer, {depth, bevelEnabled: false});
}

const makeHart = (tag: string, raw: unknown) => (_w: number, _d: number, b: BuildingTools) => {
  const src = grounded(part(raw));
  // the gate's paired doors split 0.2 m from the end of a wall piece: without its jamb there the threshold sinks behind the brick
  build(b, src, tag === 'h' ? {...hartStyle(tag, raw), joinSplit: false} : hartStyle(tag, raw));
};
/** Ordekaart 10111: the Roelof Hartstraat front with the octagonal tower on the Hobbemakade corner (6 panden). */
export const buildEpenRoelofHartstraat = makeHart('r', hartSource);
/** Ordekaart 10111: the Hobbemakade front and the Gerard Terborgstraat's east end round the gate (6 panden). */
export const buildEpenHobbemakade = makeHart('h', hobbemaSource);
/** Ordekaart 10111: the Gerard Terborgstraat front west of the gate (11 panden). */
export const buildEpenGerardTerborgstraat = makeHart('g', terborgSource);
