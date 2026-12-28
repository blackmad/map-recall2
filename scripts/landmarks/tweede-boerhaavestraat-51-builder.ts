/**
 * Tweede Boerhaavestraat 47 to 51, Amsterdam-Oost: former twin municipal school building of 1899
 * (BAG pand 0363100012236586), three brick storeys with yellow brick bands, grey stone plinth,
 * large white 2-sash classroom windows, wide white wooden street gutter at `y = 15.20`, and a
 * set-back glass-and-metal top storey rising to `y = 18.60` (lift box to `y = 21.62`).
 *
 * Plan frame `P(u, v)` (`tweede-boerhaavestraat-51-frame.ts`):
 * - `u` runs `0 .. 64.69 m` from the west party boundary to the east party boundary along the street.
 * - `v` runs `0 .. 20.80 m` from the street front (`v = 0`) northward into the rear garden.
 * - Ground is level at `y = 0`; every grounded wall and plinth runs down to `y = -0.48`.
 *
 * What was read per wall and roof, and from which photo:
 *
 * 1. Street front (south), stepped across nine bays along `u = 0.00 .. 64.66`:
 *    - Bay W0, west recessed narrow end block (`u = 0.00 .. 2.47, v = 0.74`, cornice top `y = 13.70`),
 *      read from `rect/front-1.jpg`, `rect/front-1-2022.jpg`, `photos/west-end.jpg`, `photos/west.jpg`:
 *      low grey stone base (`y <= 0.36`), small white wall plaque (`t = 0.42..0.82, y = 0.90..1.18`),
 *      narrow dark green glazed doorway (`t = 1.05..2.03, y = 0.02..3.16`) with white signboard
 *      transom panel (`y = 2.26..3.08`) under a shallow brick arch, continuous 1st- and 2nd-floor
 *      stone sill courses (`y = 6.04..6.16` and `10.82..10.94`), pale yellow-brick band (`y = 8.96..9.12`),
 *      two pairs of small square white windows (`t = 0.78..1.30` and `1.48..2.00`, at `y = 7.12..7.82`
 *      and `y = 11.78..12.46`) over recessed brick aprons, inner-corner zinc rainwater pipe (`t = 2.33`),
 *      and overhanging white cornice (`y = 13.38..13.70`) with metal top lip.
 *    - Bay S1, west recessed 2-window classroom bay (`u = 2.47 .. 9.31, v = 0.34`, gutter top `y = 15.20`),
 *      read from `rect/front-1.jpg`, `rect/front-1-2022.jpg`, `photos/west.jpg`, `photos/front-1.jpg`:
 *      grey stone base with dark subfloor vents, purple-brown brick dado (`y = 0.36..1.42`), bevelled grey
 *      stone foot line (`y = 1.42..1.56`), two columns of large white 2-sash classroom windows at
 *      `u = 3.24..5.48` and `u = 6.26..8.50` (`w = 2.24 m`, each sash 3x3 panes below the white cross bar
 *      and 3x2 panes above), ground floor `y = 1.56..4.72` and 1st floor `y = 6.16..9.40` under shallow
 *      red-brick segmental arches filled with smooth yellow (`ochre`) fields and grey stone springers and
 *      keystones, 2nd floor `y = 10.94..14.02` under shallow flat-cambered brick arches, narrow yellow-brick
 *      string bands on the piers, and stone sill courses under 1st and 2nd floors.
 *    - Bay S2, west projecting entrance risaliet (`u = 9.31 .. 16.51, v = 0.01`, gutter top `y = 15.20`),
 *      read from `rect/front-1.jpg`, `rect/front-1-2022.jpg`, `photos/front-1.jpg`, `photos/entrance-west.jpg`:
 *      left column (`u = 10.18..12.42`) holds the west entrance on the ground floor (`u = 10.47..12.43`,
 *      `y = 0.02..3.68`, dark green double glazed doors below a 3-light white transom window, flanked by
 *      the white school plaque, letterbox plate and right-hand dark plaque) sheltered by the open grey
 *      metal (`copper`) polygonal gable-arch truss canopy (`u = 9.85..13.05, y = 3.48..5.24`, projecting
 *      `1.04 m` with internal tie-bars, twin vertical struts and pitched glass sheets); right column
 *      (`u = 13.40..15.64`) holds a ground-floor classroom window, and both columns hold stepped-up
 *      risaliet classroom windows on the 1st floor (`y = 6.32..9.56`) and 2nd floor (`y = 11.24..14.32`).
 *    - Bay S3, west-central recessed 4-window bay (`u = 16.51 .. 30.21, v = 0.34`, gutter top `y = 15.20`),
 *      read from `rect/front-2.jpg`, `rect/front-2-2022.jpg`, `photos/front-1.jpg`, `photos/entrance-west.jpg`:
 *      four classroom window columns (`u = 17.36..19.60`, `20.38..22.62`, `24.10..26.34`, `27.12..29.36`)
 *      across three storeys (`y = 1.56..4.72`, `6.16..9.40`, `10.94..14.02`) with yellow-filled segmental
 *      arches on GF and 1F, flat-cambered arches on 2F, yellow brick pier bands, and central zinc downpipe
 *      with dark cast-iron lower boot at `u = 23.36`.
 *    - Bay S4, central deep-recessed double-door link bay (`u = 30.21 .. 34.58, v = 0.66`, gutter top `y = 15.20`),
 *      read from `rect/front-2.jpg`, `rect/front-2-2022.jpg`, `rect/front-3-2022.jpg`, `photos/middle.jpg`:
 *      twin narrow dark green glazed doorways (`u = 30.79..31.81` and `32.98..34.00`, `y = 0.02..2.38`),
 *      each topped above a thin brick course by twin square white transom lights (`y = 2.52..3.06`) under
 *      a shallow brick arch; central pier bank of six grey metal mailboxes (`y = 0.50..1.34`), plaques and
 *      oval bulkhead lamp; on both 1st floor (`y = 6.16..7.76`) and 2nd floor (`y = 10.94..12.54`), two
 *      paired white window assemblies each formed by a 2-light lower casement and twin separate upper
 *      square lights under a shallow arch.
 *    - Bay S5, east-central projecting 2-window risaliet (`u = 34.58 .. 41.76, v = 0.01`, gutter top `y = 15.20`),
 *      read from `rect/front-3.jpg`, `rect/front-3-2022.jpg`, `photos/middle.jpg`:
 *      two classroom window columns (`u = 35.44..37.68` and `38.66..40.90`) at the projecting-risaliet
 *      storey levels (`1.56..4.72`, `6.32..9.56`, `11.24..14.32`), with yellow-brick (`ochre`) arch rings,
 *      brick-and-ochre tympanum fields, stone springers and keystones.
 *    - Bay S6, east recessed 4-column classroom and entrance bay (`u = 41.76 .. 55.13, v = 0.34`, gutter top `y = 15.20`),
 *      read from `rect/front-3.jpg`, `rect/front-3-2022.jpg`, `rect/front-4.jpg`, `rect/front-4-2022.jpg`,
 *      `photos/east-half.jpg`, `photos/entrance-east.jpg`:
 *      columns 1 to 3 (`u = 42.54..44.78`, `45.52..47.76`, `49.13..51.37`) carry classroom windows on all
 *      three storeys with central zinc downpipe at `u = 48.45`; column 4 (`u = 52.11..54.35`, centre `53.23`)
 *      carries classroom windows on 1F and 2F and the east entrance on the ground floor: projecting brick
 *      cheek pilasters (`v = 0.23..0.34`) on stone plinth blocks with stone corbel caps, dark green double
 *      doors (`u = 52.51..53.95, y = 0.02..2.42`) and 3-pane glazed rectangular fanlight (`y = 2.54..3.40`),
 *      sheltered by the pointed white wooden chalet canopy on twin raking carved brackets with open front
 *      tracery, pitched grey metal (`copper`) roof, pyramidal peak hood and metal finial (`y <= 5.64`).
 *    - Bay S7, east projecting 2-window risaliet (`u = 55.13 .. 62.28, v = 0.00`, gutter top `y = 15.20`),
 *      read from `rect/front-4.jpg`, `rect/front-4-2022.jpg`, `photos/entrance-east.jpg`, `photos/east-far.jpg`:
 *      two classroom window columns (`u = 55.98..58.22` and `59.19..61.43`) across all three storeys with
 *      yellow-brick arch rings, twin-sub-arch tympanum fields on the ground floor, yellow jamb margins and
 *      continuous straight overhanging white wooden box gutter (`u = 2.22..62.53, v = -0.56..0.72, y = 14.76..15.20`).
 *    - Bay E0, east recessed narrow end block (`u = 62.28 .. 64.66, v = 0.66`, cornice top `y = 13.70`),
 *      read from `rect/front-4.jpg`, `rect/front-4-2022.jpg`, `photos/east-far.jpg`:
 *      inner-corner zinc downpipe (`u = 62.42`), narrow dark green glazed door (`u = 62.66..63.64, y = 0.02..3.16`)
 *      with 3-pane glazed rectangular fanlight (`y = 2.26..3.08`), stone sill courses, yellow brick band,
 *      two pairs of small square white windows on 1F and 2F, and white wooden cornice (`y = 13.38..13.70`).
 *
 * 2. Front step cheeks (`u = 2.47`, `u = 34.58`, `u = 62.29`), read from `photos/west.jpg`, `photos/middle.jpg`,
 *    `photos/east-far.jpg` (while the `0.33 m` steps at `u = 9.31, 16.51, 30.21, 41.76, 55.13` are closed by the
 *    `0.35 m` thickness of the projecting `slabWall`s).
 *
 * 3. Set-back L-shaped top storey (`u = 2.75..62.00, v = 1.65..10.20` and NW leg `u = 2.75..9.85, v = 10.20..17.40`
 *    plus inner corner `u = 9.85..12.50, v = 10.20..13.50`), lift overrun box (`u = 29.50..32.30, v = 8.70..11.40, y = 21.62`),
 *    central roof plant box (`u = 31.60..34.70, v = 2.60..5.60, y = 19.24`), and two long skylight strips, read from
 *    `FACTS.md` laser heights, `aerial-north-up.jpg`, `photos/west-end.jpg` (west/south-west top-storey metal cladding,
 *    ribbon windows and ladder) and `photos/east-far.jpg`; north/garden faces of the top storey: no photo.
 *
 * 4. West party wall (`u = 0.02..0.05, v = 0.74..13.54`, adjoining neighbour): no photo (party wall; free-standing
 *    NW garden end `u = 0.05, v = 13.54..17.55`: no photo, simple 3-storey white windows).
 * 5. West lightwell wall (`u = 2.47, v = 4.01..13.54` above the `y = 3.30` ground-floor link): no photo — simple white windows.
 * 6. East party walls (`u = 64.67, v = 0.66..4.01`, adjoining neighbour): no photo (party wall; free-standing
 *    NE garden end `u = 64.68, v = 13.75..17.60`: no photo, simple 3-storey white windows).
 * 7. East lightwell wall (`u = 62.29, v = 4.01..13.76`): no photo — simple white windows on the upper storeys.
 * 8. All north (garden / rear) walls and wing returns (`v = 10.57 .. 20.80` across `u = 0.05 .. 64.68`, only seen from
 *    `aerial-north-up.jpg` and `FACTS.md` laser heights): no photo — kept simple with rows of white 2x2 windows across
 *    the three storeys, closed slate roofs inset 9 cm inside outer walls, and stone parapet copings.
 */
import type {BuildingTools} from './cultural-builders';
import {Front, opening, outline, rect, type Col, type Hole, type P2} from './masonry-front-kit';
import {backFace, hull, solid} from './shell-front-kit';
import {P} from './tweede-boerhaavestraat-51-frame';

type P3 = [number, number, number];

// Strict FACTS.md palette names only
const BRICK: Col = 'brick';
const OCHRE: Col = 'ochre';
const PLINTH_BRICK: Col = 'greyBrick';
/** The west school's fronts are the same purple-brown brick as the foot; only its arch rings are red. */
const WEST_BRICK: Col = 'greyBrick';
const WHITE: Col = 'white';
const STONE: Col = 'stone';
/** Cream-painted timber of the east canopy and small plates: not `white`, which the checks read as a window frame. */
const TIMBER: Col = 'concrete';
const METAL: Col = 'copper';
const DOOR_GREEN: Col = 'green';
const ROOF_SLATE: Col = 'slate';
const DARK: Col = 'dark';
const GLASS: Col = 'glass';

const FOOT = -0.48;
const WALL_THK = 0.35;
const ROOF_INSET = 0.09; // >= 5 cm inside outer wall faces
const REVEAL_BEHIND_GLASS = 0.006;

const N = (u: number, v: number, y: number): P3 => {
  const [x, z] = P(u, v);
  return [x, y, z];
};

export function buildTweedeBoerhaavestraat51(b: BuildingTools) {
  const U = new Front(b, P(0, 0), P(1, 0));
  buildStreetFront(b);
  buildLightwellsAndEndWalls(b);
  buildGardenWings(b);
  buildBrickRoofsAndCopings(U);
  buildTopStoreyAndRoofPlant(b, U);
}

/** Closed 0.35 m `slabWall` towards the inside (`o = -0.35 .. 0`), with openings cut 6 mm deeper than the glass. */
function closedWall(
  f: Front,
  ring: P2[],
  holes: Hole[],
  c: Col,
  depth = 0.20,
  skipRim: (p: P2, q: P2) => boolean = () => false,
) {
  f.wall(ring, holes, c, 0, depth + REVEAL_BEHIND_GLASS);
  f.rim(ring, -WALL_THK, 0, c, false, skipRim);
  backFace(f, ring, -WALL_THK, c);
}

/** Closed 6-sided rectangular frame inside `[t0..t1, y0..y1]` from `z0` to `z1`, shallower than `bar` is wide. */
function closedFrameRect(
  f: Front,
  t0: number,
  t1: number,
  y0: number,
  y1: number,
  bar: number,
  z0: number,
  z1: number,
  c: Col = WHITE,
) {
  solid(f, t0, t0 + bar, y0, y1, z0, z1, c);
  solid(f, t1 - bar, t1, y0, y1, z0, z1, c);
  solid(f, t0 + bar, t1 - bar, y0, y0 + bar, z0, z1, c);
  solid(f, t0 + bar, t1 - bar, y1 - bar, y1, z0, z1, c);
}

/** Closed box in `(u, v, y)` plan coordinates using the orthonormal master front `U` (`t = u, o = -v`). */
function boxUV(U: Front, u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, c: Col) {
  solid(U, u0, u1, y0, y1, -v1, -v0, c);
}

/** Sunken flat `slate` roof slab (`yWallTop - 0.27 .. yWallTop - 0.12`), inset 9 cm (>= 5 cm) inside outer wall faces. */
function roofSlabUV(
  U: Front,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  yWallTop: number,
  inset: {w?: number; e?: number; s?: number; n?: number} = {},
) {
  const iw = inset.w ?? ROOF_INSET;
  const ie = inset.e ?? ROOF_INSET;
  const is = inset.s ?? ROOF_INSET;
  const inN = inset.n ?? ROOF_INSET;
  boxUV(U, u0 + iw, u1 - ie, v0 + is, v1 - inN, yWallTop - 0.27, yWallTop - 0.12, ROOF_SLATE);
}

/** Simple 2x2 white window for garden/lightwell walls ("no photo") and small square windows, with 3 cm glazing bars touching glass. */
function glazeSimpleWindow(f: Front, h: Hole, cols = 2, rows = 2, depth = 0.18, withSill = true) {
  const bar = 0.075; // frame depth 0.050 < 0.075 width
  const muntin = 0.032; // bar depth 0.028..0.030 <= 0.032 width
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  f.face(outline(h), [], -depth, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, bar, -depth, -depth + 0.050, WHITE);
  const it0 = t0 + bar;
  const it1 = t1 - bar;
  const iy0 = h.y0 + bar;
  const iy1 = h.y1 - bar;
  for (let i = 1; i < cols; i++) {
    const t = it0 + ((it1 - it0) * i) / cols;
    solid(f, t - muntin / 2, t + muntin / 2, iy0, iy1, -depth, -depth + 0.028, WHITE);
  }
  for (let j = 1; j < rows; j++) {
    const y = iy0 + ((iy1 - iy0) * j) / rows;
    solid(f, it0, it1, y - muntin / 2, y + muntin / 2, -depth, -depth + 0.030, WHITE);
  }
  if (withSill) {
    solid(f, t0 - 0.05, t1 + 0.05, h.y0 - 0.09, h.y0, 0, 0.07, STONE);
  }
}

/**
 * Large 2-sash white classroom window (`w = 2.24 m`):
 * - Bold white outer frame (`0.085 m` wide x `0.055 m` deep), central vertical post (`0.12 m` wide x `0.055 m` deep),
 *   and horizontal cross bar (`0.11 m` high x `0.050 m` deep).
 * - Each sash holds 3x3 small panes below the cross bar and 3x2 small panes above it, with 3 cm-deep glazing bars
 *   touching the recessed glass.
 */
function glazeClassroomWindow(f: Front, h: Hole, yCross: number, west: boolean, depth = 0.22) {
  const outer = 0.085;
  const postHalf = 0.060;
  const crossHalf = 0.055;
  const muntin = 0.032;
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;

  f.face(outline(h), [], -depth, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, outer, -depth, -depth + 0.055, WHITE);

  const inL = t0 + outer;
  const inR = t1 - outer;
  const inB = h.y0 + outer;
  const inT = h.y1 - outer;

  const loTop = yCross - crossHalf;
  const hiBot = yCross + crossHalf;
  solid(f, inL, inR, loTop, hiBot, -depth, -depth + 0.050, WHITE);

  // Two sashes below the cross bar; above it three lights in the west school, two in the east school.
  const row = (y0: number, y1: number, posts: number[], perLight: number) => {
    for (const t of posts) solid(f, t - postHalf, t + postHalf, y0, y1, -depth, -depth + 0.055, WHITE);
    const edges = [inL, ...posts.flatMap(t => [t - postHalf, t + postHalf]), inR];
    for (let k = 0; k < edges.length; k += 2) {
      for (let j = 1; j < perLight; j++) {
        const t = edges[k] + ((edges[k + 1] - edges[k]) * j) / perLight;
        solid(f, t - muntin / 2, t + muntin / 2, y0, y1, -depth, -depth + 0.028, WHITE);
      }
    }
    const y = (y0 + y1) / 2;
    solid(f, inL, inR, y - muntin / 2, y + muntin / 2, -depth, -depth + 0.030, WHITE);
  };
  row(inB, loTop, [h.t], 3);
  if (west) row(hiBot, inT, [inL + (inR - inL) / 3, inR - (inR - inL) / 3], 2);
  else row(hiBot, inT, [h.t], 3);
}

/** Rolled-up striped sun blind over a classroom window: white box with a dark stripe, on two thin side rails. */
function sunBlind(f: Front, h: Hole) {
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  solid(f, t0 - 0.17, t1 + 0.17, h.y1 - 0.02, h.y1 + 0.16, 0, 0.24, WHITE);
  solid(f, t0 - 0.15, t1 + 0.15, h.y1 + 0.05, h.y1 + 0.10, 0.24, 0.285, DARK);
  for (const t of [t0 - 0.13, t1 + 0.13]) solid(f, t - 0.015, t + 0.015, h.y1 - 1.75, h.y1 - 0.02, 0, 0.06, WHITE);
}

/**
 * Segmental brick arch over GF and 1F classroom windows (`seg = 6`), or shallow cambered flat arch over 2F (`seg = 4`).
 * West school (`S1..S3`) has smooth yellow (`ochre`) arch fields under red-brick rings; east school (`S5..S7`) has
 * yellow-brick (`ochre`) arch rings with grey stone springers and keystones.
 */
function classroomArch(f: Front, h: Hole, topStorey: boolean, eastHalf: boolean) {
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  if (topStorey) {
    const flatArch: Hole = {t: h.t, w: h.w + 0.04, y0: h.y1, y1: h.y1 + 0.11, rise: 0.10, seg: 4};
    f.hood(flatArch, eastHalf ? OCHRE : BRICK, 0.22, 0.070, 0.01, 0);
    solid(f, t0 - 0.14, t0 + 0.02, h.y1 - 0.04, h.y1 + 0.20, 0, 0.080, STONE);
    solid(f, t1 - 0.02, t1 + 0.14, h.y1 - 0.04, h.y1 + 0.20, 0, 0.080, STONE);
    return;
  }
  const lunette: Hole = {t: h.t, w: h.w - 0.06, y0: h.y1 + 0.03, y1: h.y1 + 0.51, rise: 0.48, seg: 6};
  f.slab(outline(lunette), 0, 0.052, eastHalf ? BRICK : OCHRE);
  f.hood(lunette, eastHalf ? OCHRE : BRICK, 0.22, 0.082, 0.01, 0);
  solid(f, t0 - 0.14, t0 + 0.04, h.y1 - 0.02, h.y1 + 0.20, 0, 0.095, STONE);
  solid(f, t1 - 0.04, t1 + 0.14, h.y1 - 0.02, h.y1 + 0.20, 0, 0.095, STONE);
}

/** Grey stone base plinth, purple-brown dado (`greyBrick`) and grey stone foot moulding on a pier span `[t0..t1]`. */
function streetPlinthSpan(f: Front, t0: number, t1: number, ventCentres: number[] = []) {
  solid(f, t0, t1, FOOT, 0.36, 0, 0.080, STONE);
  solid(f, t0, t1, 0.36, 1.42, 0, 0.055, PLINTH_BRICK);
  f.run([[0, 1.42], [0.095, 1.42], [0.095, 1.50], [0.065, 1.56], [0, 1.56]], t0, t1, STONE);
  for (const vt of ventCentres) {
    solid(f, vt - 0.13, vt + 0.13, 0.09, 0.20, 0.080, 0.132, DARK);
  }
}

/** Yellow brick (`ochre`) string bands across the solid piers between window openings on a classroom bay. */
function pierOchreBands(f: Front, bayLen: number, cols: readonly [number, number][], bandYs: readonly number[]) {
  const spans: [number, number][] = [];
  let cur = 0.02;
  for (const [a, e] of cols) {
    if (a - 0.02 > cur + 0.05) spans.push([cur, a - 0.02]);
    cur = e + 0.02;
  }
  if (bayLen - 0.02 > cur + 0.05) spans.push([cur, bayLen - 0.02]);
  for (const y of bandYs) {
    for (const [a, e] of spans) {
      f.band(a, e, y, y + 0.15, 0.052, OCHRE);
    }
  }
}

/** Zinc rainwater pipe (`copper`) with black cast-iron street boot (`dark`) and mounting brackets. */
function streetDownpipe(f: Front, t: number, yTop: number) {
  const o = 0.075;
  f.column(t, o, FOOT, 1.45, 0.052, DARK, 8);
  f.column(t, o, 1.45, yTop, 0.044, METAL, 8);
  for (let y = 1.9; y < yTop - 0.4; y += 2.6) {
    solid(f, t - 0.035, t + 0.035, y - 0.025, y + 0.025, 0, o + 0.05, METAL);
  }
}

/** Narrow dark green glazed door (`w ~ 1.00 m`) with either a white signboard transom (`W0`) or 3-pane glazed transom (`E0`). */
function buildEndRecessBay(b: BuildingTools, u0: number, u1: number, v: number, isWest: boolean) {
  const f = new Front(b, P(u0, v), P(u1, v));
  const door = isWest ? opening(1.05, 2.03, 0.02, 3.16) : opening(0.38, 1.36, 0.02, 3.16);
  const pairT: [number, number][] = isWest ? [[0.78, 1.30], [1.48, 2.00]] : [[0.38, 0.90], [1.08, 1.60]];
  const wins1F = pairT.map(([a, e]) => opening(a, e, 7.12, 7.82));
  const wins2F = pairT.map(([a, e]) => opening(a, e, 11.78, 12.46));

  closedWall(f, rect(0, f.len, FOOT, 13.48), [door, ...wins1F, ...wins2F], isWest ? WEST_BRICK : BRICK, 0.20);

  // Low grey stone plinth beside doorway and threshold step
  const d0 = door.t - door.w / 2;
  const d1 = door.t + door.w / 2;
  if (d0 > 0.08) solid(f, 0, d0 - 0.02, FOOT, 0.36, 0, 0.065, STONE);
  if (f.len - d1 > 0.08) solid(f, d1 + 0.02, f.len, FOOT, 0.36, 0, 0.065, STONE);
  solid(f, d0 - 0.04, d1 + 0.04, FOOT, 0.055, -0.20, 0.08, STONE);
  if (isWest) solid(f, 0.42, 0.82, 0.90, 1.18, 0, 0.052, TIMBER);

  // Door frame, dark green glazed leaf, transom (board on W0, 3-pane fanlight on E0) and shallow brick arch
  const depth = 0.20;
  const bar = 0.080;
  closedFrameRect(f, d0, d1, door.y0, door.y1, bar, -depth, -depth + 0.055, WHITE);
  solid(f, d0 + bar, d1 - bar, 2.18, 2.28, -depth, -depth + 0.055, WHITE);

  // Lower door leaf (`y = 0.02..2.18`): dark green stiles/rails around recessed glass lights
  const leaf = opening(d0 + bar, d1 - bar, door.y0, 2.18);
  const glassHi = opening(d0 + bar + 0.11, d1 - bar - 0.11, 1.02, 2.04);
  const glassLo = opening(d0 + bar + 0.11, d1 - bar - 0.11, 0.26, 0.88);
  f.face(outline(leaf), [outline(glassHi), outline(glassLo)], -depth + 0.02, DOOR_GREEN);
  f.face(outline(glassHi), [], -depth, GLASS);
  f.face(outline(glassLo), [], -depth, GLASS);
  solid(f, d0 + bar, d1 - bar, door.y0 + bar, 0.24, -depth, -depth + 0.055, DARK);

  // Upper transom (`y = 2.28..3.08`)
  if (isWest) {
    solid(f, d0 + bar, d1 - bar, 2.28, door.y1 - bar, -depth, -depth + 0.035, WHITE);
    f.band(d0 - 0.03, d1 + 0.03, 2.98, 3.10, 0.055, WHITE);
  } else {
    const tr = opening(d0 + bar, d1 - bar, 2.28, door.y1 - bar);
    f.face(outline(tr), [], -depth, GLASS);
    for (const i of [1, 2]) {
      const mt = d0 + bar + ((d1 - d0 - 2 * bar) * i) / 3;
      solid(f, mt - 0.016, mt + 0.016, 2.28, door.y1 - bar, -depth, -depth + 0.030, WHITE);
    }
  }
  const dArch: Hole = {t: door.t, w: door.w + 0.04, y0: door.y1, y1: door.y1 + 0.12, rise: 0.11, seg: 4};
  f.hood(dArch, BRICK, 0.18, 0.065, 0.01, 0);

  // Continuous stone sill courses, yellow brick band, and 1F/2F small paired windows
  f.band(0, f.len, 6.04, 6.16, 0.075, STONE);
  f.band(0, f.len, 8.96, 9.12, 0.052, OCHRE);
  f.band(0, f.len, 10.82, 10.94, 0.075, STONE);

  for (const h of [...wins1F, ...wins2F]) {
    glazeSimpleWindow(f, h, 1, 1, 0.18, true);
    const wArch: Hole = {t: h.t, w: h.w + 0.04, y0: h.y1, y1: h.y1 + 0.08, rise: 0.07, seg: 4};
    f.hood(wArch, BRICK, 0.15, 0.060, 0.01, 0);
    solid(f, h.t - h.w / 2 - 0.09, h.t - h.w / 2, h.y1 - 0.04, h.y1 + 0.10, 0, 0.070, STONE);
    solid(f, h.t + h.w / 2, h.t + h.w / 2 + 0.09, h.y1 - 0.04, h.y1 + 0.10, 0, 0.070, STONE);
  }

  // Overhanging white wooden cornice (`y = 13.36..13.70`) with metal top flashing and corner downpipe
  f.run([[0, 13.36], [0.10, 13.36], [0.10, 13.46], [0.34, 13.46], [0.38, 13.64], [-0.36, 13.64], [-0.36, 13.48], [0, 13.48]], 0, f.len, WHITE, true);
  f.band(0, f.len, 13.64, 13.70, 0.40, METAL);
  streetDownpipe(f, isWest ? 2.33 : 0.14, 13.36);
}

/** West Entrance (`S2`, `t = 1.16..3.12`) and its open grey metal (`copper`) polygonal gable-arch truss canopy. */
function buildWestEntranceAndCanopy(f: Front, doorHole: Hole) {
  const depth = 0.22;
  const bar = 0.085;
  const t0 = doorHole.t - doorHole.w / 2;
  const t1 = doorHole.t + doorHole.w / 2;

  // Threshold, outer white portal frame, and thick white transom bar at y = 2.50..2.62
  solid(f, t0 - 0.08, t1 + 0.08, FOOT, 0.055, -depth, 0.14, STONE);
  closedFrameRect(f, t0, t1, doorHole.y0, doorHole.y1, bar, -depth, -depth + 0.055, WHITE);
  solid(f, t0 + bar, t1 - bar, 2.50, 2.62, -depth, -depth + 0.055, WHITE);

  // Double dark green glazed doors (`y = 0.02..2.50`) with black kickplates, centre stile and metal handles
  const inL = t0 + bar;
  const inR = t1 - bar;
  const leafSpan = opening(inL, inR, doorHole.y0 + bar, 2.50);
  const leftLight = opening(inL + 0.13, doorHole.t - 0.13, 0.30, 2.34);
  const rightLight = opening(doorHole.t + 0.13, inR - 0.13, 0.30, 2.34);
  f.face(outline(leafSpan), [outline(leftLight), outline(rightLight)], -depth + 0.02, DOOR_GREEN);
  for (const l of [leftLight, rightLight]) {
    f.face(outline(l), [], -depth, GLASS);
    for (const y of [1.15, 1.74]) {
      solid(f, l.t - l.w / 2, l.t + l.w / 2, y - 0.016, y + 0.016, -depth, -depth + 0.030, DARK);
    }
  }
  // Glass runs down to a low kickplate, with one broad rail at the height of the handle (photos of 2022)
  solid(f, inL, inR, doorHole.y0 + bar, 0.24, -depth, -depth + 0.055, DARK);
  solid(f, inL, inR, 0.92, 1.04, -depth, -depth + 0.055, DARK);
  solid(f, doorHole.t - 0.025, doorHole.t + 0.025, doorHole.y0 + bar, 2.50, -depth, -depth + 0.055, DARK);
  for (const s of [-1, 1]) f.column(doorHole.t + s * 0.09, -depth + 0.055, 1.02, 1.32, 0.016, METAL, 6);

  // 3-light rectangular transom fanlight (`y = 2.62..3.595`, narrow-wide-narrow panes)
  const trTop = doorHole.y1 - bar;
  f.face(rect(inL, inR, 2.62, trTop), [], -depth, GLASS);
  for (const mt of [inL + 0.44, inR - 0.44]) {
    solid(f, mt - 0.032, mt + 0.032, 2.62, trTop, -depth, -depth + 0.048, WHITE);
  }

  // Flanking school plaque, letterbox slot, house-number tile and right-hand dark sign
  solid(f, 0.34, 0.92, 2.04, 2.38, 0, 0.052, WHITE);
  solid(f, 0.66, 0.84, 0.92, 1.34, 0, 0.10, STONE);
  solid(f, 0.96, 1.10, 2.18, 2.30, 0, 0.052, WHITE);
  solid(f, 3.36, 3.64, 1.76, 2.34, 0, 0.052, PLINTH_BRICK);

  // Open grey metal (`copper`) polygonal gable-arch canopy (`t = 0.54..3.74, y = 3.48..5.24, o = 0.06..1.04`)
  const tc = doorHole.t; // 2.14
  const beam = (a: P2, e: P2, w: number, o0: number, o1: number) => {
    const dx = e[0] - a[0];
    const dy = e[1] - a[1];
    const L = Math.hypot(dx, dy);
    const nx = (-dy / L) * (w / 2);
    const ny = (dx / L) * (w / 2);
    f.prism([[a[0] - nx, a[1] - ny], [e[0] - nx, e[1] - ny], [e[0] + nx, e[1] + ny], [a[0] + nx, a[1] + ny]], o0, o1, METAL);
  };

  for (const [o0, o1] of [[0.08, 0.15], [0.95, 1.03]] as const) {
    // Foot brackets, steep lower legs, upper gable rafters, horizontal tie-beams and twin vertical struts
    solid(f, tc - 1.62, tc - 1.18, 3.46, 3.55, o0, o1, METAL);
    solid(f, tc + 1.18, tc + 1.62, 3.46, 3.55, o0, o1, METAL);
    beam([tc - 1.42, 3.50], [tc - 0.84, 4.72], 0.09, o0, o1);
    beam([tc + 1.42, 3.50], [tc + 0.84, 4.72], 0.09, o0, o1);
    beam([tc - 0.86, 4.70], [tc, 5.22], 0.09, o0, o1);
    beam([tc, 5.22], [tc + 0.86, 4.70], 0.09, o0, o1);
    solid(f, tc - 1.04, tc + 1.04, 4.28, 4.36, o0, o1, METAL);
    solid(f, tc - 0.84, tc + 0.84, 4.68, 4.75, o0, o1, METAL);
    for (const s of [-0.30, 0.30]) {
      solid(f, tc + s - 0.035, tc + s + 0.035, 4.36, 5.02, o0, o1, METAL);
    }
  }
  // Longitudinal steel purlins tying wall to front truss + pitched translucent glass canopy sheets
  for (const [pt, py] of [[tc - 1.42, 3.50], [tc + 1.42, 3.50], [tc - 0.85, 4.71], [tc + 0.85, 4.71], [tc, 5.21]] as const) {
    solid(f, pt - 0.045, pt + 0.045, py - 0.04, py + 0.04, 0, 1.05, METAL);
  }
  f.prism([[tc - 0.90, 4.77], [tc, 5.31], [tc, 5.34], [tc - 0.90, 4.80]], 0.07, 1.04, GLASS);
  f.prism([[tc, 5.31], [tc + 0.90, 4.77], [tc + 0.90, 4.80], [tc, 5.34]], 0.07, 1.04, GLASS);
}

/** East Entrance (`S6`, `t = 10.75..12.19`) and its pointed white wooden canopy on carved raking brackets with zinc roof. */
function buildEastEntranceAndCanopy(b: BuildingTools, f: Front, doorHole: Hole, uBay0: number, vBay: number) {
  const depth = 0.22;
  const bar = 0.080;
  const t0 = doorHole.t - doorHole.w / 2; // 10.75
  const t1 = doorHole.t + doorHole.w / 2; // 12.19
  const tc = doorHole.t; // 11.47

  // Projecting stone plinth blocks, brick portal cheek pilasters (`o = 0..0.11`), and stone impost corbels (`y = 2.76..2.92`)
  for (const [p0, p1] of [[t0 - 0.38, t0 - 0.01], [t1 + 0.01, t1 + 0.38]] as const) {
    solid(f, p0 - 0.03, p1 + 0.03, FOOT, 0.44, 0, 0.14, STONE);
    solid(f, p0, p1, 0.44, 2.76, 0, 0.11, BRICK);
    solid(f, p0 - 0.03, p1 + 0.03, 2.76, 2.92, 0, 0.16, STONE);
  }
  solid(f, t0 - 0.04, t1 + 0.04, FOOT, 0.055, -depth, 0.14, STONE);
  solid(f, t1 + 0.10, t1 + 0.26, 2.18, 2.30, 0.11, 0.162, WHITE);
  solid(f, t1 + 0.46, t1 + 0.62, 0.90, 1.32, 0, 0.10, STONE);

  // Outer white frame, white transom bar (`y = 2.42..2.54`), dark green double doors and 3-pane glazed fanlight
  closedFrameRect(f, t0, t1, doorHole.y0, doorHole.y1, bar, -depth, -depth + 0.055, WHITE);
  solid(f, t0 + bar, t1 - bar, 2.42, 2.54, -depth, -depth + 0.055, WHITE);

  const inL = t0 + bar;
  const inR = t1 - bar;
  const leafSpan = opening(inL, inR, doorHole.y0 + bar, 2.42);
  const leftLight = opening(inL + 0.10, tc - 0.10, 0.30, 2.26);
  const rightLight = opening(tc + 0.10, inR - 0.10, 0.30, 2.26);
  f.face(outline(leafSpan), [outline(leftLight), outline(rightLight)], -depth + 0.02, DOOR_GREEN);
  for (const l of [leftLight, rightLight]) {
    f.face(outline(l), [], -depth, GLASS);
    solid(f, l.t - l.w / 2, l.t + l.w / 2, 1.40, 1.432, -depth, -depth + 0.030, DARK);
  }
  // Glass runs down to a low kickplate, with one broad rail at the height of the handle (photos of 2022)
  solid(f, inL, inR, doorHole.y0 + bar, 0.24, -depth, -depth + 0.055, DARK);
  solid(f, inL, inR, 0.92, 1.04, -depth, -depth + 0.055, DARK);
  solid(f, tc - 0.022, tc + 0.022, doorHole.y0 + bar, 2.42, -depth, -depth + 0.055, DARK);
  for (const s of [-1, 1]) f.column(tc + s * 0.08, -depth + 0.055, 1.00, 1.28, 0.015, METAL, 6);

  const trTop = doorHole.y1 - bar;
  f.face(rect(inL, inR, 2.54, trTop), [], -depth, GLASS);
  for (const i of [1, 2]) {
    const mt = inL + ((inR - inL) * i) / 3;
    solid(f, mt - 0.018, mt + 0.018, 2.54, trTop, -depth, -depth + 0.032, DOOR_GREEN);
  }

  // Carved white wooden brackets: horizontal hammer-beams + twin angled struts on each side
  for (const bt of [t0 - 0.19, t1 + 0.19]) {
    solid(f, bt - 0.06, bt + 0.06, 3.34, 3.46, 0, 0.92, TIMBER);
    solid(f, bt - 0.06, bt + 0.06, 2.92, 3.34, 0.04, 0.13, TIMBER);
    const side = new Front(b, P(uBay0 + bt, vBay), P(uBay0 + bt, vBay - 1));
    side.prism([[0.13, 2.94], [0.48, 3.34], [0.38, 3.34], [0.13, 3.05]], -0.055, 0.055, TIMBER);
    side.prism([[0.13, 2.92], [0.86, 3.34], [0.74, 3.34], [0.13, 2.99]], -0.055, 0.055, TIMBER);
  }

  // Open white wooden tracery gable (`o = 0.80..0.89`) and raking bargeboards (`t = 9.95..12.99, y = 3.20..4.64`)
  for (const [o0, o1] of [[0.06, 0.13], [0.80, 0.89]] as const) {
    f.prism([[tc - 1.44, 3.16], [tc - 0.36, 4.52], [tc - 0.36, 4.64], [tc - 1.52, 3.20]], o0, o1, TIMBER);
    f.prism([[tc + 0.36, 4.52], [tc + 1.44, 3.16], [tc + 1.52, 3.20], [tc + 0.36, 4.64]], o0, o1, TIMBER);
    solid(f, tc - 0.40, tc + 0.40, 4.54, 4.64, o0, o1, TIMBER);
  }
  solid(f, tc - 0.88, tc + 0.88, 3.98, 4.07, 0.80, 0.89, TIMBER);
  for (const dt of [-0.44, 0, 0.44]) {
    solid(f, tc + dt - 0.035, tc + dt + 0.035, 3.84, 4.54, 0.81, 0.88, TIMBER);
  }

  // Pitched grey metal (`copper`) canopy roof slopes, pyramidal bell-cast peak hood (`y = 4.64..5.26`) and finial spike
  f.prism([[tc - 1.49, 3.17], [tc - 0.32, 4.62], [tc - 0.38, 4.74], [tc - 1.60, 3.27]], 0.02, 0.95, METAL);
  f.prism([[tc + 0.32, 4.62], [tc + 1.49, 3.17], [tc + 1.60, 3.27], [tc + 0.38, 4.74]], 0.02, 0.95, METAL);

  const uC = uBay0 + tc;
  const vW = vBay - 0.02;
  const vF = vBay - 0.96;
  const bL = N(uC - 0.38, vW, 4.64);
  const bR = N(uC + 0.38, vW, 4.64);
  const fR = N(uC + 0.38, vF, 4.64);
  const fL = N(uC - 0.38, vF, 4.64);
  const apex = N(uC, (vW + vF) / 2, 5.26);
  hull(b, [
    [[bL, bR, fR, fL], METAL],
    [[bL, fL, apex], METAL],
    [[fL, fR, apex], METAL],
    [[fR, bR, apex], METAL],
    [[bR, bL, apex], METAL],
  ]);
  f.column(tc, 0.49, 5.22, 5.64, 0.022, METAL, 6);
}

/** Central deep-recessed double-door bay `S4` (`u = 30.21 .. 34.58, v = 0.66`), read from `photos/middle.jpg`. */
function buildCentralLinkBay(b: BuildingTools) {
  const f = new Front(b, P(30.21, 0.66), P(34.62, 0.66)); // runs 4 cm into the cheek of S5
  const cols: [number, number][] = [[0.58, 1.60], [2.77, 3.79]];
  const doors = cols.map(([a, e]) => opening(a, e, 0.02, 2.38));

  const splitLights = (a: number, e: number, y0: number, y1: number): Hole[] => [
    opening(a, a + 0.44, y0, y1),
    opening(e - 0.44, e, y0, y1),
  ];
  const doorTransoms = cols.flatMap(([a, e]) => splitLights(a, e, 2.52, 3.06));
  const lo1F = cols.map(([a, e]) => opening(a, e, 6.16, 7.08));
  const hi1F = cols.flatMap(([a, e]) => splitLights(a, e, 7.22, 7.76));
  const lo2F = cols.map(([a, e]) => opening(a, e, 10.94, 11.86));
  const hi2F = cols.flatMap(([a, e]) => splitLights(a, e, 12.00, 12.54));

  const allHoles = [...doors, ...doorTransoms, ...lo1F, ...hi1F, ...lo2F, ...hi2F];
  closedWall(f, rect(0, f.len, FOOT, 14.76), allHoles, WEST_BRICK, 0.20);

  // Outer pier plinths, central pier stone base + 6-box silver/grey mailbox bank (`photos/middle.jpg`)
  streetPlinthSpan(f, 0, 0.54);
  streetPlinthSpan(f, 3.83, f.len);
  solid(f, 1.64, 2.73, FOOT, 0.36, 0, 0.080, STONE);
  solid(f, 1.64, 2.73, 0.36, 1.42, 0, 0.055, PLINTH_BRICK);
  f.run([[0, 1.42], [0.095, 1.42], [0.095, 1.50], [0.065, 1.56], [0, 1.56]], 1.64, 2.73, STONE);
  solid(f, 1.72, 2.48, 0.50, 1.34, 0.055, 0.19, STONE);
  solid(f, 2.50, 2.65, 0.78, 1.28, 0.055, 0.14, METAL);
  solid(f, 2.04, 2.33, 2.20, 2.32, 0, 0.10, TIMBER);
  solid(f, 1.98, 2.24, 1.84, 2.02, 0, 0.052, TIMBER);

  // Twin narrow doors
  for (const d of doors) {
    const a = d.t - d.w / 2;
    const e = d.t + d.w / 2;
    const bar = 0.075;
    solid(f, a - 0.04, e + 0.04, FOOT, 0.055, -0.20, 0.08, STONE);
    closedFrameRect(f, a, e, d.y0, d.y1, bar, -0.20, -0.145, WHITE);
    const leaf = opening(a + bar, e - bar, d.y0 + bar, d.y1 - bar);
    const hiG = opening(a + bar + 0.10, e - bar - 0.10, 1.08, 2.18);
    const loG = opening(a + bar + 0.10, e - bar - 0.10, 0.28, 0.94);
    f.face(outline(leaf), [outline(hiG), outline(loG)], -0.18, DOOR_GREEN);
    f.face(outline(hiG), [], -0.20, GLASS);
    f.face(outline(loG), [], -0.20, GLASS);
    solid(f, a + bar, e - bar, d.y0 + bar, 0.24, -0.20, -0.145, DARK);
  }

  // Twin square lights above doors and on 1F/2F, plus 2-light lower casements on 1F/2F
  for (const h of [...doorTransoms, ...hi1F, ...hi2F]) glazeSimpleWindow(f, h, 1, 1, 0.18, false);
  for (const h of [...lo1F, ...lo2F]) glazeSimpleWindow(f, h, 2, 1, 0.18, false);

  // Shallow brick arches with stone springer ears and central keystones over all 6 twin-light groups
  for (const yTop of [3.06, 7.76, 12.54]) {
    for (const [a, e] of cols) {
      const grp: Hole = {t: (a + e) / 2, w: e - a + 0.04, y0: yTop, y1: yTop + 0.10, rise: 0.09, seg: 4};
      f.hood(grp, BRICK, 0.18, 0.065, 0.01, 0);
      solid(f, a - 0.10, a, yTop - 0.04, yTop + 0.12, 0, 0.075, STONE);
      solid(f, e, e + 0.10, yTop - 0.04, yTop + 0.12, 0, 0.075, STONE);
      solid(f, (a + e) / 2 - 0.06, (a + e) / 2 + 0.06, yTop + 0.04, yTop + 0.24, 0, 0.078, STONE);
    }
  }

  // Continuous horizontal stone sill bands and yellow brick courses
  f.band(0, f.len, 4.66, 4.81, 0.052, OCHRE);
  f.band(0, f.len, 6.04, 6.16, 0.080, STONE);
  f.band(0, f.len, 9.32, 9.47, 0.052, OCHRE);
  f.band(0, f.len, 10.82, 10.94, 0.080, STONE);
  f.band(0, f.len, 14.64, 14.76, 0.070, WHITE);
}

/** One multi-column classroom street bay (`S1, S2, S3, S5, S6, S7`). */
function buildClassroomBay(
  b: BuildingTools,
  opts: {
    u0: number;
    u1: number;
    v: number;
    risaliet: boolean;
    eastHalf: boolean;
    cols: readonly [number, number][];
    westDoorCol?: number;
    eastDoorCol?: number;
    pipeT?: number;
  },
) {
  const {u0, u1, v, risaliet, eastHalf, cols, westDoorCol = -1, eastDoorCol = -1, pipeT} = opts;
  const f = new Front(b, P(u0, v), P(u1, v));

  const y1F0 = risaliet ? 6.32 : 6.16;
  const y1F1 = risaliet ? 9.56 : 9.40;
  const y1FC = risaliet ? 8.40 : 8.24;
  const y2F0 = risaliet ? 11.24 : 10.94;
  const y2F1 = risaliet ? 14.32 : 14.02;
  const y2FC = risaliet ? 13.18 : 12.88;

  const gfWins: Hole[] = [];
  const w1F: Hole[] = [];
  const w2F: Hole[] = [];
  let westDoor: Hole | undefined;
  let eastDoor: Hole | undefined;

  cols.forEach(([a, e], idx) => {
    const mid = (a + e) / 2;
    if (idx === westDoorCol) {
      westDoor = opening(mid - 0.98, mid + 0.98, 0.02, 3.68);
    } else if (idx === eastDoorCol) {
      eastDoor = opening(mid - 0.72, mid + 0.72, 0.02, 3.44);
    } else {
      gfWins.push(opening(a, e, 1.56, 4.72));
    }
    w1F.push(opening(a, e, y1F0, y1F1));
    w2F.push(opening(a, e, y2F0, y2F1));
  });

  const holes = [...gfWins, ...w1F, ...w2F, ...(westDoor ? [westDoor] : []), ...(eastDoor ? [eastDoor] : [])];
  closedWall(f, rect(0, f.len, FOOT, 14.76), holes, eastHalf ? BRICK : WEST_BRICK, 0.22);

  // Plinth spans (stopping cleanly at entrance portals) and subfloor dark vents under GF windows
  const vents = gfWins.map(h => h.t);
  if (westDoor) {
    const d0 = westDoor.t - westDoor.w / 2 - 0.04;
    const d1 = westDoor.t + westDoor.w / 2 + 0.04;
    streetPlinthSpan(f, 0, d0);
    streetPlinthSpan(f, d1, f.len, vents);
  } else if (eastDoor) {
    const d0 = eastDoor.t - eastDoor.w / 2 - 0.42;
    const d1 = eastDoor.t + eastDoor.w / 2 + 0.42;
    streetPlinthSpan(f, 0, d0, vents);
    streetPlinthSpan(f, d1, f.len);
  } else {
    streetPlinthSpan(f, 0, f.len, vents);
  }

  // Continuous 1st- and 2nd-floor stone sill courses, white frieze fillet, and yellow brick pier bands
  f.band(0, f.len, y1F0 - 0.12, y1F0, 0.085, STONE);
  f.band(0, f.len, y2F0 - 0.12, y2F0, 0.085, STONE);
  f.band(0, f.len, 14.64, 14.76, 0.070, WHITE);
  pierOchreBands(f, f.len, cols, [4.66, y1FC - 0.07, y1F1 - 0.08, y2FC - 0.07, y2F1 - 0.08]);

  // Windows and arches across all three storeys
  for (const h of gfWins) {
    glazeClassroomWindow(f, h, 3.58, !eastHalf, 0.22);
    classroomArch(f, h, false, eastHalf);
    if (u0 < 55) sunBlind(f, h);
  }
  for (const h of w1F) {
    glazeClassroomWindow(f, h, y1FC, !eastHalf, 0.22);
    classroomArch(f, h, false, eastHalf);
    sunBlind(f, h);
  }
  for (const h of w2F) {
    glazeClassroomWindow(f, h, y2FC, !eastHalf, 0.22);
    classroomArch(f, h, true, eastHalf);
  }

  if (westDoor) buildWestEntranceAndCanopy(f, westDoor);
  if (eastDoor) buildEastEntranceAndCanopy(b, f, eastDoor, u0, v);
  if (pipeT !== undefined) streetDownpipe(f, pipeT, 14.64);
}

/** Complete 64.66 m stepped street front (`W0, S1..S7, E0`), deep step cheek at `u = 34.58`, and continuous white wooden gutter. */
function buildStreetFront(b: BuildingTools) {
  buildEndRecessBay(b, 0.07, 2.50, 0.69, true);
  buildClassroomBay(b, {
    u0: 2.47, u1: 9.31, v: 0.34, risaliet: false, eastHalf: false,
    cols: [[0.77, 3.01], [3.79, 6.03]],
  });
  buildClassroomBay(b, {
    u0: 9.31, u1: 16.51, v: 0.01, risaliet: true, eastHalf: false,
    cols: [[0.87, 3.11], [4.09, 6.33]], westDoorCol: 0,
  });
  buildClassroomBay(b, {
    u0: 16.51, u1: 30.21, v: 0.34, risaliet: false, eastHalf: false,
    cols: [[0.85, 3.09], [3.87, 6.11], [7.59, 9.83], [10.61, 12.85]], pipeT: 6.85,
  });
  buildCentralLinkBay(b);

  // 0.65 m west return cheek of projecting risaliet S5 at u = 34.58 (`v = 0.01..0.68`)
  const s5Cheek = new Front(b, P(34.58, 0.74), P(34.58, 0.01));
  closedWall(s5Cheek, rect(0, s5Cheek.len, FOOT, 14.76), [], BRICK, 0.18);
  streetPlinthSpan(s5Cheek, 0.02, s5Cheek.len);

  buildClassroomBay(b, {
    u0: 34.58, u1: 41.76, v: 0.01, risaliet: true, eastHalf: true,
    cols: [[0.86, 3.10], [4.08, 6.32]],
  });
  buildClassroomBay(b, {
    u0: 41.76, u1: 55.13, v: 0.34, risaliet: false, eastHalf: true,
    cols: [[0.78, 3.02], [3.76, 6.00], [7.37, 9.61], [10.35, 12.59]], eastDoorCol: 3, pipeT: 6.685,
  });
  buildClassroomBay(b, {
    u0: 55.13, u1: 62.29, v: 0.00, risaliet: true, eastHalf: true,
    cols: [[0.85, 3.09], [4.06, 6.30]],
  });
  buildEndRecessBay(b, 62.29, 64.67, 0.66, false);

  // Continuous straight wide white wooden street gutter (`u = 2.22 .. 62.54`, `v = -0.58 .. 0.78`, `y = 14.76 .. 15.20`)
  const gFront = new Front(b, P(2.22, 0.00), P(62.54, 0.00));
  gFront.run(
    [
      [-0.78, 14.76],
      [0.48, 14.76],
      [0.52, 14.94],
      [0.58, 15.02],
      [0.58, 15.20],
      [0.46, 15.20],
      [0.46, 15.04],
      [-0.66, 15.04],
      [-0.66, 15.20],
      [-0.78, 15.20],
    ],
    0,
    gFront.len,
    WHITE,
    true,
  );
}

/** West and east party walls, lightwell walls (`u = 2.47` and `u = 62.29`), and front end-block rear returns (`v = 4.01`). */
function buildLightwellsAndEndWalls(b: BuildingTools) {
  // 1. West party wall (`u = 0.02..0.05`): party segments `v = 0.74..13.54` (no photo) + NW garden end `v = 13.54..17.55` (no photo)
  const westParty = new Front(b, P(0.03, 17.55), P(0.03, 0.74)); // len = 16.81, t = 17.55 - v
  const westRing: P2[] = [
    [0, FOOT],
    [16.81, FOOT],
    [16.81, 13.48],
    [13.54, 13.48],
    [13.54, 3.18],
    [4.01, 3.18],
    [4.01, 13.56],
    [0, 13.56],
  ];
  const nwEndWins = [1.80, 6.20, 10.90].map(y0 => ({t: 2.00, w: 1.25, y0, y1: y0 + 2.15}));
  closedWall(westParty, westRing, nwEndWins, BRICK, 0.18);
  for (const h of nwEndWins) glazeSimpleWindow(westParty, h);

  // Rear wall of W0 (`v = 4.01, u = 0.03..2.47`, above y = 3.18 link roof; no photo) & front wall of B3 (`v = 13.54, u = 0.03..2.47`)
  const w0Back = new Front(b, P(2.47, 4.01), P(0.03, 4.01));
  closedWall(w0Back, rect(0, w0Back.len, 3.10, 13.48), [], BRICK, 0.18);
  const b3South = new Front(b, P(0.03, 13.54), P(2.47, 13.54));
  closedWall(b3South, rect(0, b3South.len, 3.10, 13.56), [], BRICK, 0.18);

  // 2. Main west wall (`u = 2.47, v = 0.34..13.54`): S1 cheek (`0.34..0.74`) + west lightwell wall (`4.01..13.54`; no photo)
  const mainWest = new Front(b, P(2.47, 13.54), P(2.47, 0.34)); // len = 13.20, t = 13.54 - v
  const mwRing: P2[] = [
    [0, 3.10],
    [9.53, 3.10],
    [9.53, 13.38],
    [12.84, 13.38],
    [12.84, 14.76],
    [2.97, 14.76],
    [2.97, 13.56],
    [0, 13.56],
  ];
  const mwWins = [1.50, 4.80, 7.80].flatMap(t => [
    {t, w: 1.35, y0: 6.20, y1: 8.50},
    {t, w: 1.35, y0: 10.90, y1: 13.00},
  ]);
  closedWall(mainWest, mwRing, mwWins, BRICK, 0.18);
  for (const h of mwWins) glazeSimpleWindow(mainWest, h);

  // Short NW step (`u = 2.47, v = 17.55..18.14`; no photo)
  const nwStep = new Front(b, P(2.47, 18.14), P(2.47, 17.55));
  closedWall(nwStep, rect(0, nwStep.len, FOOT, 13.56), [], BRICK, 0.18);

  // 3. East end blocks (`u = 64.67`): front party wall `v = 0.66..4.01` (no photo), E0 rear wall `v = 4.01` (no photo),
  //    NE block south wall `v = 13.75` (no photo) and NE garden east wall `v = 13.75..17.60` (no photo)
  const e0East = new Front(b, P(64.67, 0.66), P(64.67, 4.01));
  closedWall(e0East, rect(0, e0East.len, FOOT, 13.48), [], BRICK, 0.18);
  const e0Back = new Front(b, P(64.67, 4.01), P(62.29, 4.01));
  closedWall(e0Back, rect(0, e0Back.len, FOOT, 13.48), [], BRICK, 0.18);

  const neSouth = new Front(b, P(62.29, 13.75), P(64.68, 13.75));
  closedWall(neSouth, rect(0, neSouth.len, FOOT, 13.56), [], BRICK, 0.18);
  const neEast = new Front(b, P(64.68, 13.75), P(64.68, 17.60));
  const neWins = [1.80, 6.20, 10.90].map(y0 => ({t: 1.92, w: 1.25, y0, y1: y0 + 2.15}));
  closedWall(neEast, rect(0, neEast.len, FOOT, 13.56), neWins, BRICK, 0.18);
  for (const h of neWins) glazeSimpleWindow(neEast, h);

  // 4. Main east wall (`u = 62.29, v = 0.00..18.21`): S7 cheek (`0.00..0.66`), east lightwell (`4.01..13.75`; no photo) & NE step
  const mainEast = new Front(b, P(62.29, 0.00), P(62.29, 18.21)); // len = 18.21, t = v
  const meRing: P2[] = [
    [0, FOOT],
    [0.66, FOOT],
    [0.66, 13.38],
    [4.01, 13.38],
    [4.01, FOOT],
    [13.75, FOOT],
    [13.75, 13.50],
    [17.60, 13.50],
    [17.60, FOOT],
    [18.21, FOOT],
    [18.21, 13.96],
    [10.57, 13.96],
    [10.57, 15.06],
    [0.66, 15.06],
    [0.66, 14.76],
    [0, 14.76],
  ];
  const meWins = [5.60, 8.80, 12.10].flatMap(t => [
    {t, w: 1.35, y0: 6.20, y1: 8.50},
    {t, w: 1.35, y0: 10.90, y1: 13.00},
  ]);
  closedWall(mainEast, meRing, meWins, BRICK, 0.18);
  for (const h of meWins) glazeSimpleWindow(mainEast, h);
  streetPlinthSpan(mainEast, 0.02, 0.66);
}

/** North (garden) walls and wing returns across `u = 0.05 .. 64.68`: no photo — simple 3-storey rows of 2x2 white windows. */
function buildGardenWings(b: BuildingTools) {
  const gardenWall = (
    p0: P2,
    p1: P2,
    y0: number,
    y1: number,
    colTs: readonly number[],
    rowY0s: readonly number[] = [1.75, 6.20, 10.85],
    winW = 1.45,
    winH = 2.25,
  ) => {
    const f = new Front(b, p0, p1);
    const holes: Hole[] = colTs.flatMap(t => rowY0s.map(ry => ({t, w: winW, y0: ry, y1: ry + winH})));
    closedWall(f, rect(0, f.len, y0, y1), holes, BRICK, 0.18);
    for (const h of holes) glazeSimpleWindow(f, h);
  };

  // NW garden blocks: B3 (`u = 0.03..2.47, v = 17.55`) and B5 (`u = 2.47..10.01, v = 18.14` + east return `u = 10.01`)
  gardenWall(P(2.47, 17.55), P(0.03, 17.55), FOOT, 13.56, []);
  gardenWall(P(10.01, 18.14), P(2.47, 18.14), FOOT, 13.56, [2.10, 5.44]);
  gardenWall(P(10.01, 15.38), P(10.01, 18.14), FOOT, 13.56, []);

  // Rear Wing 2 (`u = 10.01..16.55, v = 15.38` + east return `u = 16.55`) and Recess 1 (`v = 12.01` & `v = 10.57`)
  gardenWall(P(16.55, 15.38), P(10.01, 15.38), FOOT, 13.56, [1.85, 4.69]);
  gardenWall(P(16.55, 12.01), P(16.55, 15.38), FOOT, 13.56, [1.68], [6.20, 10.85], 1.25);
  gardenWall(P(20.48, 12.01), P(16.55, 12.01), FOOT, 13.56, [1.96]);
  gardenWall(P(20.48, 10.57), P(20.48, 12.01), FOOT, 13.56, []);
  gardenWall(P(23.06, 10.57), P(20.48, 10.57), FOOT, 15.06, [1.29], [1.75, 6.20, 10.85], 1.20);

  // Rear Wing 3 (`u = 23.06..30.26`): tall wing (`v = 10.57..17.61, y = 15.06`) + low north annex (`v = 17.61..20.80, y = 5.36`)
  gardenWall(P(23.06, 17.61), P(23.06, 10.57), FOOT, 15.06, [2.05, 5.00]);
  gardenWall(P(30.26, 17.61), P(23.06, 17.61), 5.25, 15.06, [2.10, 5.10], [6.20, 10.85]);
  gardenWall(P(23.06, 20.80), P(23.06, 17.61), FOOT, 5.36, []);
  gardenWall(P(30.26, 20.80), P(23.06, 20.80), FOOT, 5.36, [2.10, 5.10], [1.65], 1.40, 2.20);
  gardenWall(P(30.26, 17.61), P(30.26, 20.80), FOOT, 5.36, []);

  // East step of Wing 3 over central neck B8 (`u = 30.26, v = 10.57..17.61`)
  const w3East = new Front(b, P(30.26, 10.57), P(30.26, 17.61));
  closedWall(
    w3East,
    [[0, 10.00], [3.23, 10.00], [3.23, 13.50], [7.04, 13.50], [7.04, 15.06], [0, 15.06]],
    [],
    BRICK,
    0.18,
  );

  // Central neck B8 (`u = 30.26..34.61`): north wall at `v = 17.60` (`y = 13.56`) + inner lightwell step at `v = 13.80`
  gardenWall(P(34.61, 17.60), P(30.26, 17.60), FOOT, 13.56, [2.18]);
  const b8Inner = new Front(b, P(30.26, 13.80), P(34.61, 13.80));
  closedWall(b8Inner, rect(0, b8Inner.len, 10.00, 13.56), [], BRICK, 0.18);

  // West step of Wing 4 over central neck B8 (`u = 34.61, v = 10.57..17.70`)
  const w4West = new Front(b, P(34.61, 17.70), P(34.61, 10.57));
  closedWall(
    w4West,
    [[0, FOOT], [0.10, FOOT], [0.10, 13.50], [3.90, 13.50], [3.90, 10.00], [7.13, 10.00], [7.13, 13.96], [0, 13.96]],
    [],
    BRICK,
    0.18,
  );

  // Rear Wing 4 (`u = 34.61..41.79`): tall wing (`v = 10.57..17.70, y = 13.96`) + low north annex (`v = 17.70..20.79, y = 5.36`)
  gardenWall(P(41.79, 17.70), P(34.61, 17.70), 5.25, 13.96, [2.10, 5.08], [6.20, 10.85]);
  gardenWall(P(41.79, 11.90), P(41.79, 17.70), FOOT, 13.96, [4.15]);
  gardenWall(P(34.61, 20.79), P(34.61, 17.70), FOOT, 5.36, []);
  gardenWall(P(41.79, 20.79), P(34.61, 20.79), FOOT, 5.36, [2.10, 5.08], [1.65], 1.40, 2.20);
  gardenWall(P(41.79, 17.70), P(41.79, 20.79), FOOT, 5.36, []);

  // Rear Recess 2 (`u = 41.79..48.47, v = 11.90`), Wing 5 (`u = 48.47..55.20, v = 15.44`) & NE Wing (`u = 55.20..62.29, v = 18.21`)
  gardenWall(P(48.47, 11.90), P(41.79, 11.90), FOOT, 13.56, [1.85, 4.83]);
  gardenWall(P(48.47, 15.44), P(48.47, 11.90), FOOT, 13.56, []);
  gardenWall(P(55.20, 15.44), P(48.47, 15.44), FOOT, 13.56, [1.90, 4.83]);

  const neWest = new Front(b, P(55.20, 18.21), P(55.20, 10.57));
  const neWestWins = [6.20, 10.85].map(y0 => ({t: 1.38, w: 1.20, y0, y1: y0 + 2.25}));
  closedWall(
    neWest,
    [[0, FOOT], [2.77, FOOT], [2.77, 13.50], [7.64, 13.50], [7.64, 13.96], [0, 13.96]],
    neWestWins,
    BRICK,
    0.18,
  );
  for (const h of neWestWins) glazeSimpleWindow(neWest, h);

  gardenWall(P(62.29, 18.21), P(55.20, 18.21), FOOT, 13.96, [2.00, 5.09]);
  gardenWall(P(64.68, 17.60), P(62.29, 17.60), FOOT, 13.56, [1.20], [6.20, 10.85], 1.10);

  // Upper step walls along `v = 10.57` where the main front corps B4 (`y = 15.06`) rises above lower rear wings
  const step1 = new Front(b, P(20.48, 10.57), P(12.40, 10.57));
  closedWall(step1, rect(0, step1.len, 13.48, 15.06), [], BRICK, 0.18);
  const step1W = new Front(b, P(2.85, 10.57), P(2.47, 10.57));
  closedWall(step1W, rect(0, step1W.len, 13.48, 15.06), [], BRICK, 0.18);
  const stepMid = new Front(b, P(34.61, 10.57), P(30.26, 10.57));
  closedWall(stepMid, rect(0, stepMid.len, FOOT, 15.06), [], BRICK, 0.18);
  const stepE1 = new Front(b, P(41.79, 10.57), P(34.61, 10.57));
  closedWall(stepE1, rect(0, stepE1.len, 13.90, 15.06), [], BRICK, 0.18);
  const stepE2 = new Front(b, P(55.20, 10.57), P(41.79, 10.57));
  closedWall(stepE2, rect(0, stepE2.len, 13.48, 15.06), [], BRICK, 0.18);
  const stepE3 = new Front(b, P(62.29, 10.57), P(55.20, 10.57));
  closedWall(stepE3, rect(0, stepE3.len, 13.90, 15.06), [], BRICK, 0.18);
}

/** Closed `slate` roof slabs (inset 9 cm >= 5 cm inside outer walls) and `stone` parapet copings on every brick block. */
function buildBrickRoofsAndCopings(U: Front) {
  // Flat slate roof slabs (butt-jointed at internal shared levels, inset 9 cm at all outer walls)
  roofSlabUV(U, 0.03, 2.47, 0.74, 4.01, 13.48, {e: 0});
  roofSlabUV(U, 0.03, 2.47, 4.01, 13.54, 3.18, {e: 0, s: 0, n: 0});
  roofSlabUV(U, 0.03, 2.47, 13.54, 17.55, 13.56, {e: 0});

  // Main front corps B4 (`u = 2.47..62.29, v = 0.78..10.57`, butt-jointed against back of street box gutter at `v = 0.78`)
  roofSlabUV(U, 2.47, 23.06, 0.66, 10.57, 15.06, {e: 0, s: 0.12});
  roofSlabUV(U, 23.06, 30.26, 0.66, 10.57, 15.06, {w: 0, e: 0, n: 0, s: 0.12});
  roofSlabUV(U, 30.26, 62.29, 0.66, 10.57, 15.06, {w: 0, s: 0.12});

  // Western rear wings B5 & B6 (`yWallTop = 13.56`)
  roofSlabUV(U, 2.47, 10.01, 10.57, 18.14, 13.56, {s: 0});
  roofSlabUV(U, 10.01, 16.55, 10.57, 15.38, 13.56, {w: -ROOF_INSET, s: 0});
  roofSlabUV(U, 16.55, 20.48, 10.57, 12.01, 13.56, {w: 0, s: 0});

  // Central rear wings B7 (`15.06` + `5.36`), B8 (`10.06` + `13.56`), B9 (`13.96` + `5.36`)
  roofSlabUV(U, 23.06, 30.26, 10.57, 17.61, 15.06, {s: 0});
  roofSlabUV(U, 23.06, 30.26, 17.61, 20.80, 5.36, {s: 0});
  roofSlabUV(U, 30.26, 34.61, 10.57, 13.80, 10.06, {w: 0, e: 0, s: 0, n: 0});
  roofSlabUV(U, 30.26, 34.61, 13.80, 17.60, 13.56, {w: 0, e: 0});
  roofSlabUV(U, 34.61, 41.79, 10.57, 17.70, 13.96, {s: 0});
  roofSlabUV(U, 34.61, 41.79, 17.70, 20.79, 5.36, {s: 0});

  // Eastern rear wings & E0 front block
  roofSlabUV(U, 41.79, 48.47, 10.57, 11.90, 13.56, {w: 0, e: 0, s: 0});
  roofSlabUV(U, 48.47, 55.20, 10.57, 15.44, 13.56, {e: 0, s: 0});
  roofSlabUV(U, 55.20, 62.29, 10.57, 18.21, 13.96, {s: 0});
  roofSlabUV(U, 62.29, 64.68, 13.75, 17.60, 13.56, {w: 0});
  roofSlabUV(U, 62.29, 64.67, 0.66, 4.01, 13.48, {w: 0});

  // Stone parapet copings (`0.14 m` high, `0.42 m` wide) capping every non-gutter brick wall top
  const copeU = (u0: number, u1: number, vEdge: number, inwardNorth: boolean, yW: number) => {
    const v0 = inwardNorth ? vEdge - 0.06 : vEdge - 0.37;
    const v1 = inwardNorth ? vEdge + 0.37 : vEdge + 0.06;
    boxUV(U, u0, u1, v0, v1, yW, yW + 0.14, STONE);
  };
  const copeV = (uEdge: number, v0: number, v1: number, inwardEast: boolean, yW: number) => {
    const u0 = inwardEast ? uEdge - 0.06 : uEdge - 0.37;
    const u1 = inwardEast ? uEdge + 0.37 : uEdge + 0.06;
    boxUV(U, u0, u1, v0, v1, yW, yW + 0.14, STONE);
  };

  // West & NW copings
  copeV(0.03, 1.10, 4.01, true, 13.48);
  copeU(0.40, 2.47, 4.01, false, 13.48);
  copeV(0.03, 4.01, 13.54, true, 3.18);
  copeV(0.03, 13.54, 17.55, true, 13.56);
  copeU(0.40, 2.47, 13.54, true, 13.56);
  copeU(0.03, 2.47, 17.55, false, 13.56);
  copeV(2.47, 0.66, 10.57, true, 15.06);
  copeU(2.47, 10.07, 18.14, false, 13.56);
  copeV(10.01, 15.38, 18.08, false, 13.56);

  // Rear Wing 2, Recess 1 & B4 north copings
  copeU(10.01, 16.61, 15.38, false, 13.56);
  copeV(16.55, 12.01, 15.32, false, 13.56);
  copeU(16.55, 20.54, 12.01, false, 13.56);
  copeV(20.48, 10.57, 11.95, false, 13.56);
  copeU(12.40, 30.26, 10.57, false, 15.06);
  copeU(32.30, 62.29, 10.57, false, 15.06);

  // Rear Wing 3, Central Neck B8 & Rear Wing 4 copings
  copeV(23.06, 10.63, 17.55, true, 15.06);
  copeU(23.00, 30.32, 17.61, false, 15.06);
  copeV(30.26, 10.63, 17.55, false, 15.06);
  copeV(23.06, 17.61, 20.74, true, 5.36);
  copeU(23.00, 30.32, 20.80, false, 5.36);
  copeV(30.26, 17.61, 20.74, false, 5.36);

  copeU(30.26, 34.61, 13.80, true, 13.56);
  copeU(30.26, 34.61, 17.60, false, 13.56);

  copeV(34.61, 10.57, 17.64, true, 13.96);
  copeU(34.55, 41.85, 17.70, false, 13.96);
  copeV(41.79, 10.57, 17.64, false, 13.96);
  copeV(34.61, 17.70, 20.73, true, 5.36);
  copeU(34.55, 41.85, 20.79, false, 5.36);
  copeV(41.79, 17.70, 20.73, false, 5.36);

  // Eastern rear & E0 copings
  copeU(41.79, 48.47, 11.90, false, 13.56);
  copeV(48.47, 11.90, 15.38, true, 13.56);
  copeU(48.41, 55.20, 15.44, false, 13.56);
  copeV(55.20, 10.57, 18.15, true, 13.96);
  copeU(55.14, 62.35, 18.21, false, 13.96);
  copeV(62.29, 0.66, 10.57, false, 15.06);
  copeV(62.29, 10.57, 18.15, false, 13.96);

  copeU(62.29, 64.74, 13.75, true, 13.56);
  copeV(64.68, 13.81, 17.54, false, 13.56);
  copeU(62.29, 64.74, 17.60, false, 13.56);

  copeV(64.67, 1.06, 3.95, false, 13.48);
  copeU(62.29, 64.73, 4.01, false, 13.48);
}

/**
 * Set-back modern glass-and-metal top storey (`copper`, `white`, `glass`), two long skylight strips,
 * central dark roof plant box (`y = 19.24`), and rear lift overrun tower (`y = 21.62`).
 */
function buildTopStoreyAndRoofPlant(b: BuildingTools, U: Front) {
  const topWin = (f: Front, h: Hole) => glazeSimpleWindow(f, h, 3, 1, 0.14, false);
  const isPentSlope = (p: P2, q: P2) => Math.abs(p[1] - q[1]) > 0.15 && Math.abs(p[0] - q[0]) > 1.0;

  // 1. Main east-west top-storey bar (`u = 2.75 .. 62.00, v = 1.65 .. 10.20`, eaves `18.12`, ridge `18.60` at `v = 5.80`)
  const south = new Front(b, P(2.75, 1.65), P(62.00, 1.65)); // len = 59.25
  const sWins = Array.from({length: 10}, (_, i) => ({t: 3.10 + i * 5.90, w: 3.40, y0: 15.65, y1: 17.65}));
  closedWall(south, rect(0, south.len, 14.90, 18.12), sWins, METAL, 0.14);
  for (const h of sWins) topWin(south, h);

  const northMain = new Front(b, P(62.00, 10.20), P(12.50, 10.20)); // len = 49.50 (no photo)
  const nWins = [4.2, 11.2, 18.2, 25.2, 36.5, 44.0].map(t => ({t, w: 3.20, y0: 15.65, y1: 17.65}));
  closedWall(northMain, rect(0, northMain.len, 14.90, 18.12), nWins, METAL, 0.14);
  for (const h of nWins) topWin(northMain, h);

  // East pent-gable end (`u = 62.00, v = 1.65 .. 10.20`; `photos/east-far.jpg`)
  const eastEnd = new Front(b, P(62.00, 1.65), P(62.00, 10.20)); // len = 8.55
  const ePent: P2[] = [[0, 14.90], [8.55, 14.90], [8.55, 18.12], [4.15, 18.58], [0, 18.12]];
  const eWin: Hole = {t: 2.30, w: 2.40, y0: 15.65, y1: 17.65};
  closedWall(eastEnd, ePent, [eWin], METAL, 0.14, isPentSlope);
  topWin(eastEnd, eWin);

  // Closed dual-pitched `slate` roof slab (`18.08 -> 18.56 -> 18.08`), inset 9 cm inside all four walls of the main bar
  eastEnd.prism(
    [[0.09, 17.90], [8.46, 17.90], [8.46, 18.08], [4.15, 18.56], [0.09, 18.08]],
    -(59.25 - 0.09),
    -0.09,
    ROOF_SLATE,
  );

  // 2. NW L-leg of top storey (`u = 2.75 .. 9.85, v = 1.65 .. 17.40`, plus inner corner `u = 9.85 .. 12.50, v = 10.20 .. 13.50`)
  const westTop = new Front(b, P(2.75, 17.40), P(2.75, 1.65)); // len = 15.75, t = 17.40 - v (`photos/west-end.jpg`)
  const wRing: P2[] = [
    [0, 13.42],
    [7.00, 13.42],
    [7.00, 14.90],
    [15.75, 14.90],
    [15.75, 18.12],
    [11.60, 18.58],
    [7.20, 18.96],
    [0, 18.96],
  ];
  const wWins: Hole[] = [
    {t: 13.40, w: 2.40, y0: 15.65, y1: 17.65},
    {t: 3.60, w: 2.60, y0: 15.65, y1: 17.65},
  ];
  closedWall(westTop, wRing, wWins, METAL, 0.14, isPentSlope);
  for (const h of wWins) topWin(westTop, h);

  // External grey steel roof-access ladder at SW corner (`photos/west-end.jpg`)
  for (const lt of [14.95, 15.35]) westTop.column(lt, 0.12, 14.90, 18.30, 0.024, METAL, 6);
  for (let y = 15.30; y <= 18.05; y += 0.45) solid(westTop, 14.95, 15.35, y - 0.015, y + 0.015, 0.10, 0.14, METAL);

  const nwNorth = new Front(b, P(9.85, 17.40), P(2.75, 17.40)); // no photo
  const nwWin: Hole = {t: 3.55, w: 2.80, y0: 15.65, y1: 17.65};
  closedWall(nwNorth, rect(0, nwNorth.len, 13.42, 18.96), [nwWin], METAL, 0.14);
  topWin(nwNorth, nwWin);

  const nwEast = new Front(b, P(9.85, 10.20), P(9.85, 17.40)); // no photo
  closedWall(
    nwEast,
    [[0, 18.06], [3.30, 18.06], [3.30, 13.42], [7.20, 13.42], [7.20, 18.96], [0, 18.96]],
    [],
    METAL,
    0.14,
  );
  roofSlabUV(U, 2.75, 9.85, 10.20, 17.40, 18.96, {s: 0});

  // Inner corner box (`u = 9.85 .. 12.50, v = 10.20 .. 13.50, y = 13.42 .. 18.12`; `aerial-north-up.jpg`)
  const inNorth = new Front(b, P(12.50, 13.50), P(9.85, 13.50));
  closedWall(inNorth, rect(0, inNorth.len, 13.42, 18.12), [], METAL, 0.14);
  const inEast = new Front(b, P(12.50, 10.20), P(12.50, 13.50));
  closedWall(inEast, rect(0, inEast.len, 13.42, 18.12), [], METAL, 0.14);
  roofSlabUV(U, 9.85, 12.50, 10.20, 13.50, 18.12, {w: 0, s: 0});

  // Metal parapet/fascia copings around top storey
  boxUV(U, 2.69, 62.06, 1.58, 2.02, 18.12, 18.24, METAL);
  boxUV(U, 12.44, 62.06, 9.83, 10.27, 18.12, 18.24, METAL);
  boxUV(U, 2.69, 9.91, 17.03, 17.47, 18.96, 19.08, METAL);
  boxUV(U, 9.48, 9.91, 10.20, 17.03, 18.96, 19.08, METAL);
  boxUV(U, 2.69, 3.12, 10.20, 17.03, 18.96, 19.08, METAL);
  boxUV(U, 9.85, 12.56, 13.13, 13.56, 18.12, 18.24, METAL);
  boxUV(U, 12.13, 12.56, 10.20, 13.13, 18.12, 18.24, METAL);
  eastEnd.prism([[0, 18.12], [4.15, 18.58], [8.55, 18.12], [8.55, 18.24], [4.15, 18.70], [0, 18.24]], -0.37, 0.06, METAL);
  westTop.prism([[7.20, 18.96], [11.60, 18.58], [15.75, 18.12], [15.75, 18.24], [11.60, 18.70], [7.20, 19.08]], -0.37, 0.06, METAL);

  // 3. Two long rooftop skylight strips (`u = 12.60..28.60` and `37.40..53.40`, `v = 3.65..4.65`; `aerial-north-up.jpg`)
  for (const [su0, su1] of [[12.60, 28.60], [37.40, 53.40]] as const) {
    boxUV(U, su0, su1, 3.65, 4.65, 18.22, 18.46, METAL);
    boxUV(U, su0 + 0.08, su1 - 0.08, 3.73, 4.57, 18.46, 18.57, GLASS);
    for (let i = 0; i <= 8; i++) {
      const mu = su0 + 0.08 + ((su1 - su0 - 0.16) * i) / 8;
      boxUV(U, mu - 0.035, mu + 0.035, 3.71, 4.59, 18.57, 18.60, WHITE);
    }
  }

  // 4. Central roof plant box (`u = 31.60..34.70, v = 2.60..5.60, y <= 19.24`)
  const pS = new Front(b, P(31.60, 2.60), P(34.70, 2.60));
  const pE = new Front(b, P(34.70, 2.60), P(34.70, 5.60));
  const pN = new Front(b, P(34.70, 5.60), P(31.60, 5.60));
  const pW = new Front(b, P(31.60, 5.60), P(31.60, 2.60));
  for (const pf of [pS, pE, pN, pW]) closedWall(pf, rect(0, pf.len, 18.10, 19.12), [], METAL, 0.12);
  roofSlabUV(U, 31.60, 34.70, 2.60, 5.60, 19.12);
  boxUV(U, 31.54, 34.76, 2.54, 2.96, 19.12, 19.24, METAL);
  boxUV(U, 31.54, 34.76, 5.24, 5.66, 19.12, 19.24, METAL);
  boxUV(U, 31.54, 31.96, 2.96, 5.24, 19.12, 19.24, METAL);
  boxUV(U, 34.34, 34.76, 2.96, 5.24, 19.12, 19.24, METAL);

  // 5. Lift overrun box (`u = 29.50..32.30, v = 8.70..11.40, y <= 21.62`; `FACTS.md` & `aerial-north-up.jpg`)
  const lS = new Front(b, P(29.50, 8.70), P(32.30, 8.70));
  const lE = new Front(b, P(32.30, 8.70), P(32.30, 11.40));
  const lN = new Front(b, P(32.30, 11.40), P(29.50, 11.40));
  const lW = new Front(b, P(29.50, 11.40), P(29.50, 8.70));
  closedWall(lS, rect(0, lS.len, 18.00, 21.50), [], METAL, 0.12);
  closedWall(lE, [[0, 18.00], [1.50, 18.00], [1.50, 10.00], [2.70, 10.00], [2.70, 21.50], [0, 21.50]], [], METAL, 0.12);
  closedWall(lN, rect(0, lN.len, 10.00, 21.50), [], METAL, 0.12);
  closedWall(lW, [[0, 14.90], [1.20, 14.90], [1.20, 18.00], [2.70, 18.00], [2.70, 21.50], [0, 21.50]], [], METAL, 0.12);
  roofSlabUV(U, 29.50, 32.30, 8.70, 11.40, 21.50);
  boxUV(U, 29.44, 32.36, 8.64, 9.06, 21.50, 21.62, METAL);
  boxUV(U, 29.44, 32.36, 11.04, 11.46, 21.50, 21.62, METAL);
  boxUV(U, 29.44, 29.86, 9.06, 11.04, 21.50, 21.62, METAL);
  boxUV(U, 31.94, 32.36, 9.06, 11.04, 21.50, 21.62, METAL);
}
