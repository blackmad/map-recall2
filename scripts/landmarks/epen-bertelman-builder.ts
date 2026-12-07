import * as T from 'three';
import polygonClipping, {type Polygon} from 'polygon-clipping';
import type {BuildingTools} from './cultural-builders';
import {put, slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import type {Win} from './hand-block-kit';
import {build, columns, roofAt, runTop, type Row, type Style} from './harmoniehof-flats-builder';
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
