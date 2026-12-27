/**
 * Tweede Boerhaavestraat 22, Amsterdam-Oost: two-storey Amsterdam School school building
 * of brown-yellow and blue-grey brick with a central three-faced stone entrance bay,
 * higher flanking end blocks, and a steep glass-tile roof strip (BAG pand 0363100012152781).
 *
 * Plan frame `P(u, v)` (`tweede-boerhaavestraat-22-frame.ts`): `u` runs 0..42.54 m from EAST
 * (viewer's left looking at the north street front) to WEST (viewer's right); `v` runs
 * 0..14.31 m from NORTH (street) to SOUTH (schoolyard). All grounded walls run to `y = -0.48`.
 *
 * What was read per wall and roof, and from which photo:
 *
 * 1. East end block, north street wall (`u = 0.00..7.76, v = 0.54..0.53`, top `y = 10.70`),
 *    and its west step-back return cheek (`u = 7.76, v = 0.53..1.90`), read from
 *    `rect/front-left-2024.jpg`, `rect/front-left-2022.jpg`, `photos/east-2024.jpg`,
 *    `photos/east-far-2022.jpg` and `photos/front-1-2024.jpg`:
 *    - Foot of blue-grey brick (`greyBrick`) from `y = -0.48` to `2.42` with seven thin
 *      `dark` brick courses (5 cm high, about 0.3 m apart),
 *      brown-yellow `brick` body from `y = 2.42` to `7.76`, toothed corbel course (`y = 7.68..7.78`),
 *      and blue-grey brick (`greyBrick`) upper surround and attic (`y = 7.78..10.60`) capped by
 *      a soldier band and `stone` coping (`y = 10.60..10.70`), plus `stone` corner trim on the
 *      `u = 7.76` inner step-back return and upper side-parapet cheek rising above the sloping roof.
 *    - Central shallow recess (`u = 1.28..6.46, y = -0.48..9.04`) framed by proud outer piers
 *      (`u = 0.00..1.28` and `6.46..7.76`), a `stone` upper portal surround (`y = 7.78..9.20`),
 *      and two narrow vertical pilasters (`u = 2.75..3.13` and `4.61..4.99`) that transition at
 *      `y = 7.76..9.04` into brown `stone` posts with sculpted capitals (`y = 8.54..9.04`).
 *    - Three tall white-framed windows on the ground floor (`u = 1.30..2.73, 3.15..4.59, 5.01..6.44`,
 *      `w = 1.43..1.44 m`, `y = 1.02..3.98`: heavy central transom at `y = 2.34..2.44`, bolder
 *      central vertical mullion, 4 panes across x 3 rows below and 4 across x 3 rows above,
 *      projecting `greyBrick` sills `y = 0.89..1.02` and upright `brick` lintels `y = 3.98..4.24`).
 *    - Three square patterned brick spandrel fields between the storeys (`y = 4.68..5.30`, 5.5 cm
 *      proud frame strips: `stone` on outer bays, `brick` on middle bay).
 *    - Three tall white-framed windows on the first floor (`u = 1.30..2.73, 3.15..4.59, 5.01..6.44`,
 *      `y = 5.98..8.96`: heavy transom at `y = 7.42..7.52`, bolder central mullion, 4 panes across
 *      x 6 rows total, projecting `greyBrick` sills `y = 5.86..5.98`) and three tiny `red` diamond tile
 *      motifs centred above them in the attic (`y = 9.74..10.02`).
 *
 * 2. East middle classroom wing, north street wall (`u = 7.76..19.17, v = 0.75..0.76`, eaves `y = 8.92`),
 *    read from `rect/front-left-2024.jpg`, `rect/front-middle-2024.jpg`, `rect/front-left-2022.jpg`,
 *    `rect/front-middle-2022.jpg`, `photos/front-1-2024.jpg` and `photos/entrance-2024.jpg`:
 *    - `greyBrick` foot (`y = -0.48..2.42`) with seven thin `dark` brick lines, `brick`
 *      main wall (`y = 2.42..7.46`), fine corbel dentils (`y = 7.38..7.46`), proud `greyBrick`
 *      top frieze (`y = 7.46..8.85`), row of bold brick teeth under the eaves (`y = 8.48..8.74`,
 *      0.40 m pitch), and thin `dark` eaves trim (`y = 8.85..8.92`).
 *    - Two narrow vertical `white` slotted wall vents near the east step (`u = 8.16..8.28`,
 *      `y = 1.62..2.28` and `y = 6.22..6.90`) and a small `stone` frieze lug (`u = 8.38..8.56, y = 7.55..7.75`).
 *    - Five tall white-framed ground-floor classroom windows (`w = 1.12 m`, `y = 1.50..3.94`, read at
 *      `u = 9.25..10.37, 11.08..12.20, 12.92..14.04, 14.78..15.90, 16.63..17.75`: heavy transom at
 *      `y = 2.34..2.43`, bolder central mullion, 4 panes across x 2 rows below and 4 across x 3 rows
 *      above, projecting `greyBrick` sills and upright `brick` soldier lintels).
 *    - Five white-framed first-floor windows directly above (`w = 1.12 m`, `y = 5.90..7.20` on the
 *      same five centres: bold upper transom at `y = 6.73..6.80`, central mullion, 4 panes across x
 *      2 rows below and 4 across x 1 fanlight row above, `greyBrick` sills and upright `brick` lintels).
 *
 * 3. Central entrance bay (`u = 19.17..23.56`: flanking piers at `v = 0.54` to `y = 9.22`, recessed
 *    porch doors at `v = 0.88`, and three-faced projecting `stone` bay `u = 19.77..22.97` out to
 *    `v = 0.00..0.03` from `y = 2.35` to `9.70`), read from `rect/front-middle-2024.jpg`,
 *    `rect/front-middle-2022.jpg`, `photos/entrance-2024.jpg` and `photos/entrance-2022.jpg`:
 *    - Lower pier bases (`u = 19.17..20.32` and `22.37..23.56, v = 0.54, y = -0.48..2.28`) of
 *      `greyBrick` and `stone` courses; `white` school signboard on the left (`u = 19.21..20.28,
 *      y = 0.86..1.58`) with a small `red` emblem, and flat orange-red (`red`) sign strip on the
 *      right (`u = 22.40..23.52, y = 1.24..1.42`).
 *    - Recessed dark `red` double entrance doors and right leaf (`u = 20.32..22.37, y = 0.04..2.28`
 *      at `v = 0.88`) with three narrow vertical `glass` vision panels, `red` side reveals,
 *      `stone` threshold step, and `stone` soffit (`y = 2.28..2.35`) under the overhanging bay.
 *    - Three-faced `stone` bay (`(19.77, 0.54) -> (20.35, 0.00) -> (22.34, 0.03) -> (22.97, 0.54)`):
 *      lower window row (`y = 2.68..4.12`, 1 window on each canted face and 3 separated by `stone`
 *      posts on the front face, each 2 panes across x 4 rows high), smooth `stone` spandrel
 *      (`y = 4.12..6.16`) with a raised carved diamond shield relief on the front face and sculpted
 *      corner ribs, upper window row (`y = 6.16..7.54`, 1 + 3 + 1 windows, each 2 panes across x
 *      3 rows high), `stone` cornice (`y = 7.62..7.82`), and `greyBrick` parapet crown (`y = 7.82..9.60`)
 *      with `stone` coping (`y = 9.60..9.70`) and `dark` interior backing set > 0.5 m behind all glass.
 *    - Flanking left and right piers (`u = 19.17..19.77` and `22.97..23.56, v = 0.54`) of `brick`
 *      alternating with nine thin `dark` horizontal stripes (`y = 2.35..7.62`), `stone` cornice,
 *      `greyBrick` upper tops (`y = 7.82..9.14`) with `stone` coping (`9.14..9.22`), carved `dark`
 *      brackets (`y = 8.05..8.95`), and two 0.08 m wide `white` flagpoles rising to `y = 12.50`.
 *
 * 4. West middle classroom wing, north street wall (`u = 23.56..34.94, v = 0.76..0.74`, eaves `y = 8.92`),
 *    read from `rect/front-middle-2024.jpg`, `rect/front-right-2024.jpg`, `rect/front-whole-from-far-2022.jpg`,
 *    `photos/front-2-2024.jpg` and `photos/west-end-2022.jpg`:
 *    - Mirrors the east middle wing's masonry courses, frieze teeth and eaves; five ground-floor
 *      4x5 windows (`w = 1.12 m, y = 1.50..3.94`) and five first-floor 4x3 windows (`y = 5.90..7.20`)
 *      measured at `u = 24.98..26.10, 26.83..27.95, 28.68..29.80, 30.52..31.64, 32.36..33.48`, plus
 *      two vertical `white` slotted wall vents (`u = 34.39..34.51, y = 1.62..2.28` and `6.22..6.90`)
 *      and `stone` frieze lug (`u = 34.18..34.36, y = 7.55..7.75`).
 *
 * 5. West end block, north street wall (`u = 34.94..42.54, v = 0.50..0.54`, top `y = 10.70`),
 *    and its east step-forward return cheek (`u = 34.94, v = 0.50..1.90`), read from
 *    `rect/front-right-2024.jpg`, `rect/front-right-2022.jpg`, `rect/front-whole-from-far-2022.jpg`,
 *    `photos/front-2-2024.jpg` and `photos/west-end-2022.jpg`:
 *    - Same recessed 3-bay composition as the east end block across `len = 7.60 m`: three tall 4x6
 *      ground-floor windows (`t = 1.28..2.70, 3.11..4.53, 4.94..6.36`, `y = 1.02..3.98`), three
 *      square patterned brick spandrel fields (`y = 4.68..5.30`), three tall 4x6 first-floor windows
 *      (`y = 5.98..8.96`) separated by sculpted brown `stone` posts (`y = 7.76..9.04`), `greyBrick`
 *      upper surround with `stone` portal frame and corner pilaster, three tiny `red` diamond tiles
 *      (`y = 9.74..10.02`), and `stone` coping (`y = 10.60..10.70`).
 *
 * 6. East party wall (`u = 0.00..0.02, v = 12.75..0.54`) and West party wall (`u = 42.54..42.36,
 *    v = 0.54..12.74`): no photo (stand against neighbours; small top corner seen in
 *    `photos/east-2024.jpg` and `photos/west-end-2022.jpg`) — blank `brick` walls with `stone` coping.
 *
 * 7. South schoolyard walls (`v = 12.74..12.75` main rear line plus three shallow full-height yard
 *    projections to `y = 10.70`: west `u = 28.27..35.74, v = 13.66`, middle `u = 17.91..25.46,
 *    v = 14.31`, east `u = 7.61..14.84, v = 13.66`): no photo — two storeys of simple white-framed
 *    classroom windows with `stone` sills, `greyBrick` base, `brick` body, `greyBrick` top band
 *    and `stone` coping.
 *
 * 8. Sloping glass-tile roof strip (`copper`, `u = 7.76..34.94, v = 0.96..1.90, y = 8.88..10.60`
 *    with one raised longitudinal rib and transverse ribs every `0.9 m`) and flat `slate` roofs
 *    (`y = 10.54`, inset 5 cm inside all walls, with the `2.3 x 2.3 m` rooftop curb at `u = 31.4..33.7,
 *    v = 7.4..9.7, y = 10.54..11.40` and small ventilator curbs), read from `rect/front-left-2024.jpg`,
 *    `rect/front-middle-2024.jpg`, `rect/front-right-2024.jpg`, `rect/front-whole-from-far-2022.jpg`,
 *    `aerial-north-up.jpg` and `FACTS.md`.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {deck, Front, opening, outline, rect, ringWalls, type Hole, type P2} from './masonry-front-kit';
import {backFace, slabWall, solid} from './shell-front-kit';
import {P} from './tweede-boerhaavestraat-22-frame';

type AllowedCol = 'brick' | 'greyBrick' | 'white' | 'stone' | 'red' | 'copper' | 'slate' | 'dark' | 'glass';

const BRICK: AllowedCol = 'brick';
const GREY_BRICK: AllowedCol = 'greyBrick';
const WHITE: AllowedCol = 'white';
const STONE: AllowedCol = 'stone';
const RED: AllowedCol = 'red';
const COPPER: AllowedCol = 'copper';
const SLATE: AllowedCol = 'slate';
const DARK: AllowedCol = 'dark';
const GLASS: AllowedCol = 'glass';

const FOOT = -0.48;

/** Openings are cut 6 mm deeper than their glass so frame and glass stay separate from the wall reveal. */
const REVEAL_BEHIND_GLASS = 0.006;

interface WallBand {
  y0: number;
  y1: number;
  col: AllowedCol;
  o?: number;
}

/** Flush blue-grey brick foot (`y = -0.48..2.42`) with seven thin dark brick courses. */
const PLINTH_BANDS: readonly WallBand[] = [
  {y0: FOOT, y1: 0.36, col: GREY_BRICK},
  {y0: 0.36, y1: 0.41, col: DARK},
  {y0: 0.41, y1: 0.66, col: GREY_BRICK},
  {y0: 0.66, y1: 0.71, col: DARK},
  {y0: 0.71, y1: 0.96, col: GREY_BRICK},
  {y0: 0.96, y1: 1.01, col: DARK},
  {y0: 1.01, y1: 1.26, col: GREY_BRICK},
  {y0: 1.26, y1: 1.31, col: DARK},
  {y0: 1.31, y1: 1.56, col: GREY_BRICK},
  {y0: 1.56, y1: 1.61, col: DARK},
  {y0: 1.61, y1: 1.86, col: GREY_BRICK},
  {y0: 1.86, y1: 1.91, col: DARK},
  {y0: 1.91, y1: 2.10, col: GREY_BRICK},
  {y0: 2.10, y1: 2.15, col: DARK},
  {y0: 2.15, y1: 2.42, col: GREY_BRICK},
];

export function buildTweedeBoerhaavestraat22(b: BuildingTools) {
  buildEndBlockFront(b, P(0.00, 0.54), P(7.76, 0.53), [1.30, 3.15, 5.01], 1.435, 'east');
  buildMiddleClassroomWing(
    b,
    P(7.76, 0.75),
    P(19.17, 0.76),
    [9.25 - 7.76, 11.08 - 7.76, 12.92 - 7.76, 14.78 - 7.76, 16.63 - 7.76],
    8.22 - 7.76,
    8.47 - 7.76,
  );
  buildCentralEntranceBay(b);
  buildMiddleClassroomWing(
    b,
    P(23.56, 0.76),
    P(34.94, 0.74),
    [24.98 - 23.56, 26.83 - 23.56, 28.68 - 23.56, 30.52 - 23.56, 32.36 - 23.56],
    34.45 - 23.56,
    34.27 - 23.56,
  );
  buildEndBlockFront(b, P(34.94, 0.50), P(42.54, 0.54), [1.28, 3.11, 4.94], 1.42, 'west');
  buildPartyAndYardWalls(b);
  buildSlopingGlassTileRoof(b);
  buildMainFlatRoofAndCurbs(b);
}

/**
 * Cut a 0.35 m inward multi-band masonry wall (`o = -0.35 .. band.o`) with disjoint flush horizontal
 * colour bands and rectangular openings cut 6 mm deeper than `glassDepth`.
 */
function cutBandedWall(
  f: Front,
  len: number,
  bands: readonly WallBand[],
  holes: readonly Hole[],
  glassDepth = 0.18,
  opts: {leftRim?: boolean; rightRim?: boolean; topRim?: boolean} = {},
) {
  const {leftRim = false, rightRim = false, topRim = false} = opts;
  const revealDepth = glassDepth + REVEAL_BEHIND_GLASS;
  const zBack = -revealDepth;
  const yMin = bands[0].y0;
  const yMax = bands[bands.length - 1].y1;

  const xs = [
    ...new Set([0, len, ...holes.flatMap(h => [h.t - h.w / 2, h.t + h.w / 2])].map(v => Math.round(v * 1e4) / 1e4)),
  ].sort((a, b) => a - b);

  for (let i = 1; i < xs.length; i++) {
    const x0 = xs[i - 1];
    const x1 = xs[i];
    const xm = (x0 + x1) / 2;
    const colHoles = holes.filter(h => xm > h.t - h.w / 2 && xm < h.t + h.w / 2);
    for (const band of bands) {
      let segs: [number, number][] = [[band.y0, band.y1]];
      for (const h of colHoles) {
        segs = segs.flatMap(([s0, s1]): [number, number][] => {
          if (h.y1 <= s0 + 1e-5 || h.y0 >= s1 - 1e-5) return [[s0, s1]];
          const next: [number, number][] = [];
          if (h.y0 > s0 + 1e-5) next.push([s0, h.y0]);
          if (h.y1 < s1 - 1e-5) next.push([h.y1, s1]);
          return next;
        });
      }
      const oFace = band.o ?? 0;
      for (const [s0, s1] of segs) {
        if (s1 - s0 > 1e-5) f.patch(x0, x1, s0, s1, oFace, band.col);
      }
    }
  }

  // Close horizontal step ledges where an upper frieze band stands proud of the band below
  for (let k = 1; k < bands.length; k++) {
    const oPrev = bands[k - 1].o ?? 0;
    const oCurr = bands[k].o ?? 0;
    const yStep = bands[k].y0;
    if (oCurr > oPrev + 1e-5) {
      f.quad([0, yStep, oPrev], [len, yStep, oPrev], [len, yStep, oCurr], [0, yStep, oCurr], bands[k].col);
    } else if (oPrev > oCurr + 1e-5) {
      f.quad([0, yStep, oCurr], [len, yStep, oCurr], [len, yStep, oPrev], [0, yStep, oPrev], bands[k - 1].col);
    }
  }

  // Window reveals split cleanly by masonry band
  const bandAt = (y: number): WallBand =>
    bands.find(bd => y >= bd.y0 - 1e-4 && y <= bd.y1 + 1e-4) ?? bands[bands.length - 1];

  for (const h of holes) {
    const a = h.t - h.w / 2;
    const e = h.t + h.w / 2;
    const sb = bandAt(h.y0 + 0.01);
    const hb = bandAt(h.y1 - 0.01);
    const oS = sb.o ?? 0;
    const oH = hb.o ?? 0;
    f.quad([a, h.y0, oS], [e, h.y0, oS], [e, h.y0, zBack], [a, h.y0, zBack], sb.col);
    f.quad([e, h.y1, oH], [a, h.y1, oH], [a, h.y1, zBack], [e, h.y1, zBack], hb.col);
    for (const band of bands) {
      const jy0 = Math.max(h.y0, band.y0);
      const jy1 = Math.min(h.y1, band.y1);
      if (jy1 - jy0 > 1e-5) {
        const oB = band.o ?? 0;
        f.quad([a, jy1, oB], [a, jy0, oB], [a, jy0, zBack], [a, jy1, zBack], band.col);
        f.quad([e, jy0, oB], [e, jy1, oB], [e, jy1, zBack], [e, jy0, zBack], band.col);
      }
    }
  }

  // Outer 0.35 m slab perimeter rims and inward back face
  const oBot = bands[0].o ?? 0;
  f.quad([0, yMin, -0.35], [len, yMin, -0.35], [len, yMin, oBot], [0, yMin, oBot], bands[0].col);
  if (topRim) {
    const topB = bands[bands.length - 1];
    const oTop = topB.o ?? 0;
    f.quad([0, yMax, oTop], [len, yMax, oTop], [len, yMax, -0.35], [0, yMax, -0.35], topB.col);
  }
  if (leftRim) {
    for (const band of bands) {
      const oB = band.o ?? 0;
      f.quad([0, band.y0, -0.35], [0, band.y0, oB], [0, band.y1, oB], [0, band.y1, -0.35], band.col);
    }
  }
  if (rightRim) {
    for (const band of bands) {
      const oB = band.o ?? 0;
      f.quad([len, band.y0, oB], [len, band.y0, -0.35], [len, band.y1, -0.35], [len, band.y1, oB], band.col);
    }
  }
  backFace(f, rect(0, len, yMin, yMax), -0.35, BRICK);
}

/** Overhanging stone or dark coping slab (`o = back .. out`). */
function wallCoping(
  f: Front,
  t0: number,
  t1: number,
  y0: number,
  y1: number,
  col: AllowedCol = STONE,
  back = -0.38,
  out = 0.08,
) {
  solid(f, t0, t1, y0, y1, back, out, col);
}

/** Four non-overlapping 6-sided frame bars inside `[t0..t1, y0..y1]`, always shallower than wide (`z1 - z0 < bar`). */
function closedFrameRect(
  f: Front,
  t0: number,
  t1: number,
  y0: number,
  y1: number,
  bar: number,
  z0: number,
  z1: number,
  c: AllowedCol = WHITE,
) {
  solid(f, t0, t0 + bar, y0, y1, z0, z1, c);
  solid(f, t1 - bar, t1, y0, y1, z0, z1, c);
  solid(f, t0 + bar, t1 - bar, y0, y0 + bar, z0, z1, c);
  solid(f, t0 + bar, t1 - bar, y1 - bar, y1, z0, z1, c);
}

/** Fill a sub-pane `[t0..t1, y0..y1]` with non-overlapping 3 cm deep glazing bars touching the glass at `-depth`. */
function fillPaneGrid(
  f: Front,
  t0: number,
  t1: number,
  y0: number,
  y1: number,
  cols: number,
  rows: number,
  depth: number,
  muntin = 0.026,
  col: AllowedCol = WHITE,
) {
  const z0 = -depth;
  const z1 = -depth + 0.030;
  const rowCuts: number[] = [y0];
  for (let r = 1; r < rows; r++) {
    const y = y0 + ((y1 - y0) * r) / rows;
    solid(f, t0, t1, y - muntin / 2, y + muntin / 2, z0, z1, col);
    rowCuts.push(y);
  }
  rowCuts.push(y1);

  if (cols > 1) {
    for (let r = 0; r < rows; r++) {
      const sy0 = r === 0 ? y0 : rowCuts[r] + muntin / 2;
      const sy1 = r === rows - 1 ? y1 : rowCuts[r + 1] - muntin / 2;
      for (let c = 1; c < cols; c++) {
        const t = t0 + ((t1 - t0) * c) / cols;
        solid(f, t - muntin / 2, t + muntin / 2, sy0, sy1, z0, z1, col);
      }
    }
  }
}

/**
 * Classroom and end-block 4-column window with `glass` at `-depth`, outer `white` frame (`frameDepth < bar`),
 * heavy horizontal transom, bolder central vertical mullion, and 3 cm deep glazing bars touching the glass.
 */
function glazeSplitFourColWindow(
  f: Front,
  h: Hole,
  transomY: number,
  transomH: number,
  lowerRows: number,
  upperRows: number,
  opts: {depth?: number; bar?: number; frameDepth?: number; mullionW?: number; sillCol?: AllowedCol; lintelH?: number} = {},
) {
  const {
    depth = 0.18,
    bar = 0.072,
    frameDepth = 0.052,
    mullionW = 0.060,
    sillCol = GREY_BRICK,
    lintelH = 0,
  } = opts;
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;

  f.face(outline(h), [], -depth, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, bar, -depth, -depth + frameDepth, WHITE);

  const inL = t0 + bar;
  const inR = t1 - bar;
  const inB = h.y0 + bar;
  const inT = h.y1 - bar;
  const tr0 = transomY - transomH / 2;
  const tr1 = transomY + transomH / 2;
  const mulDepth = Math.min(0.044, mullionW - 0.014);

  // Heavy horizontal transom and central vertical mullion (both shallower than wide)
  solid(f, inL, inR, tr0, tr1, -depth, -depth + Math.min(0.050, transomH - 0.016), WHITE);
  solid(f, h.t - mullionW / 2, h.t + mullionW / 2, inB, tr0, -depth, -depth + mulDepth, WHITE);
  solid(f, h.t - mullionW / 2, h.t + mullionW / 2, tr1, inT, -depth, -depth + mulDepth, WHITE);

  // 2 columns in left half + 2 columns in right half = 4 panes across, 3 cm deep bars touching glass
  fillPaneGrid(f, inL, h.t - mullionW / 2, inB, tr0, 2, lowerRows, depth, 0.026);
  fillPaneGrid(f, h.t + mullionW / 2, inR, inB, tr0, 2, lowerRows, depth, 0.026);
  fillPaneGrid(f, inL, h.t - mullionW / 2, tr1, inT, 2, upperRows, depth, 0.026);
  fillPaneGrid(f, h.t + mullionW / 2, inR, tr1, inT, 2, upperRows, depth, 0.026);

  // Projecting masonry sill (>= 5 cm proud, no back face on wall plane) and upright brick lintel
  f.box(t0 - 0.05, t1 + 0.05, h.y0 - 0.13, h.y0, 0, 0.075, sillCol);
  if (lintelH > 0) {
    f.box(t0 - 0.04, t1 + 0.04, h.y1, h.y1 + lintelH, 0, 0.055, BRICK);
  }
}

/** Simple rectangular multi-pane window for the stone bay and the unphotographed yard walls. */
function glazeSimpleGridWindow(
  f: Front,
  h: Hole,
  cols: number,
  rows: number,
  opts: {depth?: number; bar?: number; frameDepth?: number; frameCol?: AllowedCol; sillCol?: AllowedCol | null} = {},
) {
  const {depth = 0.18, bar = 0.068, frameDepth = 0.050, frameCol = WHITE, sillCol = STONE} = opts;
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  f.face(outline(h), [], -depth, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, bar, -depth, -depth + frameDepth, frameCol);
  fillPaneGrid(f, t0 + bar, t1 - bar, h.y0 + bar, h.y1 - bar, cols, rows, depth, 0.024, frameCol);
  if (sillCol) {
    f.box(t0 - 0.05, t1 + 0.05, h.y0 - 0.11, h.y0, 0, 0.08, sillCol);
  }
}

/**
 * 1 & 5. Higher east (`u = 0..7.76`) and west (`u = 34.94..42.54`) end blocks (`y = 10.70`),
 * including recessed 3-window bay, brown stone posts with carved tops, patterned spandrel squares,
 * three tiny red tiles, and the upper side-parapet cheek rising above the sloping glass-tile roof.
 */
function buildEndBlockFront(
  b: BuildingTools,
  leftPt: P2,
  rightPt: P2,
  winStarts: readonly [number, number, number],
  winW: number,
  side: 'east' | 'west',
) {
  const f = new Front(b, leftPt, rightPt);
  const L = f.len;

  const groundWins: Hole[] = winStarts.map(a => opening(a, a + winW, 1.02, 3.98));
  const firstWins: Hole[] = winStarts.map(a => opening(a, a + winW, 5.98, 8.96));
  const allWins = [...groundWins, ...firstWins];

  const bands: WallBand[] = [
    ...PLINTH_BANDS,
    {y0: 2.42, y1: 7.78, col: BRICK},
    {y0: 7.78, y1: 10.60, col: GREY_BRICK},
  ];
  cutBandedWall(f, L, bands, allWins, 0.18, {
    leftRim: side === 'west',
    rightRim: side === 'east',
  });

  for (const h of groundWins) {
    glazeSplitFourColWindow(f, h, 2.39, 0.10, 3, 3, {
      bar: 0.076,
      frameDepth: 0.056,
      mullionW: 0.064,
      sillCol: GREY_BRICK,
      lintelH: 0.25,
    });
  }
  for (const h of firstWins) {
    glazeSplitFourColWindow(f, h, 7.47, 0.10, 3, 3, {
      bar: 0.076,
      frameDepth: 0.056,
      mullionW: 0.064,
      sillCol: GREY_BRICK,
      lintelH: 0,
    });
  }

  // Proud flanking piers and upper greyBrick header forming the shallow 3-window recess (`o = 0..0.06`)
  const recL = winStarts[0] - 0.02;
  const recR = winStarts[2] + winW + 0.02;
  for (const [p0, p1] of [
    [0, recL],
    [recR, L],
  ] as const) {
    for (const bd of PLINTH_BANDS) {
      f.box(p0, p1, bd.y0, bd.y1, 0, 0.06, bd.col);
    }
    f.box(p0, p1, 2.42, 7.68, 0, 0.06, BRICK);
    f.dentils(p0 + 0.04, p1 - 0.04, 7.68, 7.78, 0.16, 0.55, 0.055, STONE, 0.06);
    f.box(p0, p1, 7.78, 9.04, 0, 0.06, GREY_BRICK);
  }
  f.box(0, L, 9.04, 10.60, 0, 0.06, GREY_BRICK);
  f.band(0, L, 10.34, 10.60, 0.055, GREY_BRICK, 0.06);

  // Stone portal frame outlining the top and upper jambs of the 3-window recess (`o = 0.06..0.12`)
  f.slab(
    [
      [recL - 0.16, 7.78],
      [recL, 7.78],
      [recL, 9.04],
      [recR, 9.04],
      [recR, 7.78],
      [recR + 0.16, 7.78],
      [recR + 0.16, 9.20],
      [recL - 0.16, 9.20],
    ],
    0.06,
    0.12,
    STONE,
  );

  // Stone corner trim pilaster at the inner step-out corner next to the lower middle wing
  if (side === 'east') {
    f.slab(rect(L - 0.26, L, 7.78, 10.60), 0.06, 0.115, STONE);
  } else {
    f.slab(rect(0, 0.26, 7.78, 10.60), 0.06, 0.115, STONE);
  }

  // Two narrow intermediate piers: brick pilasters below y = 7.78, brown stone posts with carved capitals above
  for (const idx of [0, 1] as const) {
    const m0 = winStarts[idx] + winW + 0.02;
    const m1 = winStarts[idx + 1] - 0.02;
    const mc = (m0 + m1) / 2;
    for (const bd of PLINTH_BANDS) {
      f.box(m0, m1, bd.y0, bd.y1, 0, 0.055, bd.col);
    }
    f.box(m0, m1, 2.42, 7.76, 0, 0.055, BRICK);
    // Brown stone post (`y = 7.76..8.54`) and sculpted stone capital block (`y = 8.54..9.04`)
    f.box(m0 - 0.01, m1 + 0.01, 7.76, 8.54, 0, 0.09, STONE);
    f.box(m0 - 0.02, m1 + 0.02, 8.54, 9.04, 0, 0.125, STONE);
    for (const s of [-0.11, 0, 0.11]) {
      f.slab(rect(mc + s - 0.028, mc + s + 0.028, 8.60, 8.98), 0.125, 0.18, STONE);
    }
  }

  // Small square patterned brick fields between storeys (`y = 4.68..5.28`, 5.5 cm proud strips)
  // and three tiny red tile diamond accents high in the attic (`y = 9.74..10.02`)
  winStarts.forEach((a, idx) => {
    const tc = a + winW / 2;
    const patCol: AllowedCol = idx === 1 ? BRICK : STONE;
    const s = 0.28;
    const st = 0.052;
    f.box(tc - s, tc + s, 4.98 + s - st, 4.98 + s, 0, 0.055, patCol);
    f.box(tc - s, tc + s, 4.98 - s, 4.98 - s + st, 0, 0.055, patCol);
    f.box(tc - s, tc - s + st, 4.98 - s + st, 4.98 + s - st, 0, 0.055, patCol);
    f.box(tc + s - st, tc + s, 4.98 - s + st, 4.98 + s - st, 0, 0.055, patCol);
    f.box(tc - st / 2, tc + st / 2, 4.98 - s + st, 4.98 + s - st, 0, 0.055, patCol);

    // Three tiny red tiles arranged vertically above each window axis
    for (const yc of [9.77, 9.88, 9.99]) {
      f.slab(
        [
          [tc, yc - 0.045],
          [tc + 0.045, yc],
          [tc, yc + 0.045],
          [tc - 0.045, yc],
        ],
        0.06,
        0.115,
        RED,
      );
    }
  });

  wallCoping(f, -0.07, L + 0.07, 10.60, 10.70, STONE, -0.38, 0.13);

  // Upper side-parapet return cheek rising above the adjacent middle wing's sloping glass-tile roof
  if (side === 'east') {
    const cheek = new Front(b, P(7.76, 0.88), P(7.76, 1.92));
    slabWall(cheek, rect(0, cheek.len, 8.70, 10.60), [], GREY_BRICK, 0.14);
    cheek.box(0, 0.22, 8.70, 10.60, 0, 0.055, STONE);
    wallCoping(cheek, 0.03, cheek.len + 0.05, 10.60, 10.70, STONE, -0.38, 0.08);
  } else {
    const cheek = new Front(b, P(34.94, 1.92), P(34.94, 0.85));
    slabWall(cheek, rect(0, cheek.len, 8.70, 10.60), [], GREY_BRICK, 0.14);
    cheek.box(cheek.len - 0.22, cheek.len, 8.70, 10.60, 0, 0.055, STONE);
    wallCoping(cheek, -0.05, cheek.len - 0.03, 10.60, 10.70, STONE, -0.38, 0.08);
  }
}

/**
 * 2 & 4. East (`u = 7.76..19.17`) and west (`u = 23.56..34.94`) middle classroom street walls (`v = 0.75`),
 * each with five tall 4x5 ground-floor windows, five 4x3 first-floor windows, two slotted vents,
 * overhanging blue-grey brick top frieze, brick eaves teeth, and dark eaves edge (`y = 8.92`).
 */
function buildMiddleClassroomWing(
  b: BuildingTools,
  leftPt: P2,
  rightPt: P2,
  winStarts: readonly number[],
  ventT: number,
  lugT: number,
) {
  const f = new Front(b, leftPt, rightPt);
  const L = f.len;
  const winW = 1.12;

  const groundWins: Hole[] = winStarts.map(a => opening(a, a + winW, 1.50, 3.94));
  const firstWins: Hole[] = winStarts.map(a => opening(a, a + winW, 5.90, 7.20));

  const bands: WallBand[] = [
    ...PLINTH_BANDS,
    {y0: 2.42, y1: 7.46, col: BRICK},
    {y0: 7.46, y1: 8.85, col: GREY_BRICK, o: 0.055},
  ];
  cutBandedWall(f, L, bands, [...groundWins, ...firstWins], 0.18);

  for (const h of groundWins) {
    glazeSplitFourColWindow(f, h, 2.385, 0.09, 2, 3, {
      bar: 0.070,
      frameDepth: 0.052,
      mullionW: 0.058,
      sillCol: GREY_BRICK,
      lintelH: 0.24,
    });
  }
  for (const h of firstWins) {
    glazeSplitFourColWindow(f, h, 6.765, 0.072, 2, 1, {
      bar: 0.068,
      frameDepth: 0.050,
      mullionW: 0.056,
      sillCol: GREY_BRICK,
      lintelH: 0.24,
    });
  }

  // Two vertical white slotted wall ventilator grilles and small projecting stone frieze block
  f.box(ventT - 0.065, ventT + 0.065, 1.62, 2.28, 0, 0.055, WHITE);
  f.box(ventT - 0.065, ventT + 0.065, 6.22, 6.90, 0, 0.055, WHITE);
  f.slab(rect(lugT - 0.09, lugT + 0.09, 7.55, 7.75), 0.055, 0.115, STONE);

  // Fine brick corbels under the greyBrick frieze, bold brick teeth under the eaves, and thin dark top edge
  f.dentils(0.08, L - 0.08, 7.37, 7.46, 0.18, 0.55, 0.055, BRICK);
  f.dentils(0.10, L - 0.10, 8.48, 8.74, 0.40, 0.46, 0.06, GREY_BRICK, 0.055);
  f.slab(rect(0, L, 8.74, 8.85), 0.055, 0.115, GREY_BRICK);
  wallCoping(f, 0, L, 8.85, 8.92, DARK, -0.35, 0.14);
}

/**
 * 3. Central entrance bay (`u = 19.17..23.56`): striped flanking piers with carved dark flagpole brackets
 * and white flagpoles (`y = 12.50`), signboards, recessed dark red entrance doors with narrow glass,
 * and overhanging three-faced stone bay (`y = 2.35..9.70`) with carved shield and clear dark backing.
 */
function buildCentralEntranceBay(b: BuildingTools) {
  // Lower pier bases (`y = -0.48..2.28`) at v = 0.54 flanking the recessed 2.05 m wide doorway
  buildEntranceLowerPier(b, 19.17, 20.32, 'left');
  buildEntranceLowerPier(b, 22.37, 23.56, 'right');

  // Recessed porch (`u = 20.32..22.37, v = 0.54..0.88, y = -0.48..2.28`): stone threshold, red reveals, red doors
  const porchBack = new Front(b, P(20.32, 0.88), P(22.37, 0.88)); // len = 2.05
  const doorLights: Hole[] = [
    opening(0.24, 0.52, 0.36, 1.98),
    opening(0.86, 1.14, 0.36, 1.98),
    opening(1.58, 1.80, 0.36, 1.98),
  ];
  slabWall(porchBack, rect(0, 2.05, FOOT, 2.28), doorLights, RED, 0.08 + REVEAL_BEHIND_GLASS);
  for (const h of doorLights) {
    glazeSimpleGridWindow(porchBack, h, 1, 2, {
      depth: 0.08,
      bar: 0.044,
      frameDepth: 0.032,
      frameCol: RED,
      sillCol: null,
    });
  }
  // Raised red door frame stiles, mullion post, stone handles and stone threshold step
  porchBack.box(0, 0.09, 0.04, 2.28, 0, 0.055, RED);
  porchBack.box(1.96, 2.05, 0.04, 2.28, 0, 0.055, RED);
  porchBack.box(0.09, 1.96, 2.16, 2.28, 0, 0.055, RED);
  porchBack.box(0.65, 0.73, 0.04, 2.16, 0, 0.055, DARK);
  porchBack.box(1.33, 1.43, 0.04, 2.16, 0, 0.06, STONE);
  porchBack.box(0.58, 0.62, 0.92, 1.24, 0, 0.075, STONE);
  porchBack.box(0.76, 0.80, 0.92, 1.24, 0, 0.075, STONE);
  porchBack.box(0, 2.05, FOOT, 0.04, 0, 0.40, STONE);

  // Red porch side reveal panels (`v = 0.54..0.88`)
  const revealL = new Front(b, P(20.32, 0.54), P(20.32, 0.88));
  revealL.box(0, 0.34, 0.04, 2.28, -0.02, 0.045, RED);
  const revealR = new Front(b, P(22.37, 0.88), P(22.37, 0.54));
  revealR.box(0, 0.34, 0.04, 2.28, -0.02, 0.045, RED);

  // Upper striped flanking brick piers (`u = 19.17..19.77` and `u = 22.97..23.56`, `y = 2.28..9.22`) + flagpoles
  buildUpperStripedPier(b, 19.17, 19.77, 'left');
  buildUpperStripedPier(b, 22.97, 23.56, 'right');

  // Stone soffit slab closing the entire underside of the overhanging 3-faced bay (`y = 2.28..2.36`)
  const baySoffitPts = [
    P(19.77, 0.54),
    P(20.35, 0.00),
    P(22.34, 0.03),
    P(22.97, 0.54),
    P(22.97, 1.05),
    P(19.77, 1.05),
  ];
  closedPolySlab(b, baySoffitPts, 2.28, 2.36, STONE);

  // Three-faced projecting stone bay (`y = 2.36..9.70`), open behind glass to a dark wall at v = 1.08 (> 0.55 m back)
  const bayL = new Front(b, P(19.77, 0.54), P(20.35, 0.00)); // len = 0.792
  const bayF = new Front(b, P(20.35, 0.00), P(22.34, 0.03)); // len = 1.990
  const bayR = new Front(b, P(22.34, 0.03), P(22.97, 0.54)); // len = 0.811

  buildStoneBayFace(bayL, [0.18], 0.43, false);
  buildStoneBayFace(bayF, [0.17, 0.78, 1.39], 0.43, true);
  buildStoneBayFace(bayR, [0.19], 0.43, false);

  // Side return cheeks of the higher bay crown (`y = 9.14..9.70`) back to the sloping roof (`v = 1.41`)
  const crownCheekL = new Front(b, P(19.77, 1.41), P(19.77, 0.54));
  slabWall(crownCheekL, rect(0, crownCheekL.len, 9.14, 9.60), [], GREY_BRICK, 0.12);
  wallCoping(crownCheekL, 0, crownCheekL.len, 9.60, 9.70, STONE, -0.22, 0.06);

  const crownCheekR = new Front(b, P(22.97, 0.54), P(22.97, 1.41));
  slabWall(crownCheekR, rect(0, crownCheekR.len, 9.14, 9.60), [], GREY_BRICK, 0.12);
  wallCoping(crownCheekR, 0, crownCheekR.len, 9.60, 9.70, STONE, -0.22, 0.06);

  // Closed flat `slate` roof inside the 3-faced bay crown (`y = 9.38..9.52`), inset 5 cm inside every bay wall
  const bayRoofPts = [
    P(19.82, 0.56),
    P(20.37, 0.055),
    P(22.32, 0.085),
    P(22.92, 0.56),
    P(22.92, 1.41),
    P(19.82, 1.41),
  ];
  closedPolySlab(b, bayRoofPts, 9.38, 9.52, SLATE);

  // Dark interior backing wall behind the entire 3-faced bay at v = 1.08 (>= 0.55 m behind all bay window glass)
  const bayBack = new Front(b, P(19.77, 1.08), P(22.97, 1.08));
  solid(bayBack, 0, bayBack.len, 2.36, 9.38, -0.18, 0, DARK);
}

/** Ground-level striped grey-brick & stone entrance pier base (`y = -0.48..2.28`) with school signs. */
function buildEntranceLowerPier(b: BuildingTools, u0: number, u1: number, side: 'left' | 'right') {
  const f = new Front(b, P(u0, 0.54), P(u1, 0.54));
  const L = f.len;
  const bands: WallBand[] = [
    {y0: FOOT, y1: 0.34, col: GREY_BRICK},
    {y0: 0.34, y1: 0.48, col: STONE},
    {y0: 0.48, y1: 0.80, col: GREY_BRICK},
    {y0: 0.80, y1: 0.94, col: STONE},
    {y0: 0.94, y1: 1.26, col: GREY_BRICK},
    {y0: 1.26, y1: 1.40, col: STONE},
    {y0: 1.40, y1: 1.68, col: GREY_BRICK},
    {y0: 1.68, y1: 2.28, col: STONE},
  ];
  cutBandedWall(f, L, bands, [], 0.14, {
    leftRim: side === 'left',
    rightRim: side === 'right',
  });

  if (side === 'left') {
    // White signboard left of entrance door (`u = 19.21..20.28, y = 0.86..1.58`) + small red motif
    f.box(0.04, L - 0.04, 0.86, 1.58, 0, 0.06, WHITE);
    f.slab(rect(0.14, 0.38, 1.12, 1.34), 0.06, 0.115, RED);
  } else {
    // Flat orange-red sign strip right of entrance door (`u = 22.40..23.52, y = 1.24..1.42`)
    f.box(0.03, L - 0.04, 1.24, 1.42, 0, 0.06, RED);
  }
}

/** Upper striped brick entrance pier (`y = 2.28..9.22`) with carved dark flagpole block and closed white flagpole. */
function buildUpperStripedPier(b: BuildingTools, u0: number, u1: number, side: 'left' | 'right') {
  const f = new Front(b, P(u0, 0.54), P(u1, 0.54));
  const L = f.len;
  const bands: WallBand[] = [
    {y0: 2.28, y1: 2.66, col: BRICK},
    {y0: 2.66, y1: 2.78, col: DARK},
    {y0: 2.78, y1: 3.20, col: BRICK},
    {y0: 3.20, y1: 3.32, col: DARK},
    {y0: 3.32, y1: 3.74, col: BRICK},
    {y0: 3.74, y1: 3.86, col: DARK},
    {y0: 3.86, y1: 4.28, col: BRICK},
    {y0: 4.28, y1: 4.40, col: DARK},
    {y0: 4.40, y1: 4.82, col: BRICK},
    {y0: 4.82, y1: 4.94, col: DARK},
    {y0: 4.94, y1: 5.36, col: BRICK},
    {y0: 5.36, y1: 5.48, col: DARK},
    {y0: 5.48, y1: 5.90, col: BRICK},
    {y0: 5.90, y1: 6.02, col: DARK},
    {y0: 6.02, y1: 6.44, col: BRICK},
    {y0: 6.44, y1: 6.56, col: DARK},
    {y0: 6.56, y1: 6.98, col: BRICK},
    {y0: 6.98, y1: 7.10, col: DARK},
    {y0: 7.10, y1: 7.62, col: BRICK},
    {y0: 7.62, y1: 7.82, col: STONE, o: 0.055},
    {y0: 7.82, y1: 9.14, col: GREY_BRICK},
  ];
  cutBandedWall(f, L, bands, [], 0.14, {
    leftRim: side === 'left',
    rightRim: side === 'right',
  });

  // Close the top of the pier back to the sloping roof (`v = 0.54..1.16`) above `y = 8.85`
  if (side === 'left') {
    const outerSide = new Front(b, P(u0, 1.16), P(u0, 0.89));
    slabWall(outerSide, rect(0, outerSide.len, 8.70, 9.14), [], GREY_BRICK, 0.12);
  } else {
    const outerSide = new Front(b, P(u1, 0.89), P(u1, 1.16));
    slabWall(outerSide, rect(0, outerSide.len, 8.70, 9.14), [], GREY_BRICK, 0.12);
  }
  wallCoping(f, side === 'left' ? -0.05 : 0, side === 'right' ? L + 0.05 : L, 9.14, 9.22, STONE, -0.62, 0.07);

  // Carved dark block (`y = 8.05..8.95`) and closed 0.08 m wide white flagpole (`y = 8.55..12.50`)
  const mc = L / 2;
  f.box(mc - 0.14, mc + 0.14, 8.05, 8.95, 0, 0.12, DARK);
  f.slab(rect(mc - 0.08, mc + 0.08, 8.15, 8.85), 0.12, 0.175, DARK);
  const pole = new T.CylinderGeometry(0.034, 0.042, 12.50 - 8.55, 8, 1, false);
  pole.translate(mc, (8.55 + 12.50) / 2, 0.06);
  f.put(pole, WHITE);
}

/**
 * One face of the three-faced overhanging stone bay (`y = 2.36..9.70`), left open behind its
 * window glass (no opaque back face right behind glass) so rays see the `v = 1.08` dark interior.
 */
function buildStoneBayFace(f: Front, winStarts: readonly number[], winW: number, isFront: boolean) {
  const L = f.len;
  const depth = 0.13;
  const reveal = depth + REVEAL_BEHIND_GLASS;

  const lowerWins: Hole[] = winStarts.map(a => opening(a, a + winW, 2.68, 4.12));
  const upperWins: Hole[] = winStarts.map(a => opening(a, a + winW, 6.16, 7.54));
  const holes = [...lowerWins, ...upperWins];

  // Stone wall (`y = 2.36..7.62`) with holes cut completely through (`o = -reveal..0`, no backFace)
  f.wall(rect(0, L, 2.36, 7.62), holes, STONE, 0, reveal);
  for (const h of lowerWins) {
    glazeSimpleGridWindow(f, h, 2, 4, {depth, bar: 0.046, frameDepth: 0.034, frameCol: WHITE, sillCol: null});
  }
  for (const h of upperWins) {
    glazeSimpleGridWindow(f, h, 2, 3, {depth, bar: 0.046, frameDepth: 0.034, frameCol: WHITE, sillCol: null});
  }

  // Moulded stone sill band (`y = 2.48..2.68`), stone cornice (`7.62..7.82`), and greyBrick crown (`7.82..9.60`)
  f.band(0, L, 2.48, 2.66, 0.055, STONE);
  f.band(0, L, 7.62, 7.82, 0.065, STONE);
  f.face(rect(0, L, 7.82, 9.60), [], 0, GREY_BRICK);
  f.dentils(0.08, L - 0.08, 9.36, 9.54, 0.18, 0.55, 0.055, GREY_BRICK);
  wallCoping(f, -0.04, L + 0.04, 9.60, 9.70, STONE, -0.18, 0.075);

  if (isFront) {
    // Carved stone shield relief and corner foliage ribs on the smooth stone spandrel (`y = 4.18..6.10`)
    const mc = L / 2;
    f.slab(
      [
        [mc, 4.58],
        [mc + 0.36, 5.14],
        [mc + 0.24, 5.72],
        [mc - 0.24, 5.72],
        [mc - 0.36, 5.14],
      ],
      0,
      0.06,
      STONE,
    );
    f.slab(rect(mc - 0.24, mc + 0.24, 4.98, 5.34), 0.06, 0.115, STONE);
    f.box(mc - 0.11, mc + 0.11, 4.34, 4.52, 0, 0.055, STONE);
    f.box(0.03, 0.15, 4.24, 6.06, 0, 0.055, STONE);
    f.box(L - 0.15, L - 0.03, 4.24, 6.06, 0, 0.055, STONE);
  }
}

/**
 * 6 & 7. Blank east and west party walls ("no photo") and all 13 segments of the south schoolyard
 * elevation (`v = 12.74..14.31`, "no photo"), butt-jointed with zero corner overlap up to `y = 10.70`.
 */
function buildPartyAndYardWalls(b: BuildingTools) {
  // East party wall (`u = 0.02..0.00, v = 12.40..0.89`, butt-jointed between front and rear 0.35 m slabs): no photo
  const eastParty = new Front(b, P(0.019, 12.40), P(0.001, 0.89));
  slabWall(eastParty, rect(0, eastParty.len, FOOT, 10.60), [], BRICK, 0.14);
  wallCoping(eastParty, 0.05, eastParty.len - 0.05, 10.60, 10.70, STONE, -0.35, 0.05);

  // West party wall (`u = 42.535..42.365, v = 0.89..12.39`, butt-jointed): no photo
  const westParty = new Front(b, P(42.535, 0.89), P(42.365, 12.39));
  slabWall(westParty, rect(0, westParty.len, FOOT, 10.60), [], BRICK, 0.14);
  wallCoping(westParty, 0.05, westParty.len - 0.05, 10.60, 10.70, STONE, -0.35, 0.05);

  // Yard main and projecting south walls ("no photo"): two storeys of simple white windows
  buildYardWindowWall(b, P(42.36, 12.74), P(35.74, 12.75), [1.35, 3.31, 5.27], 1.18, 2, true, false);
  buildYardReturnCheek(b, P(35.74, 12.75), P(35.74, 13.31));
  buildYardWindowWall(b, P(35.74, 13.66), P(28.27, 13.66), [1.52, 3.74, 5.96], 1.28, 3, true, true);
  buildYardReturnCheek(b, P(28.27, 13.31), P(28.27, 12.75));

  buildYardWindowWall(b, P(28.27, 12.75), P(25.46, 12.75), [1.40], 1.10, 2, false, false);
  buildYardReturnCheek(b, P(25.46, 12.75), P(25.46, 13.96));
  buildYardWindowWall(b, P(25.46, 14.31), P(17.92, 14.31), [1.55, 3.77, 5.99], 1.28, 3, true, true);
  buildYardReturnCheek(b, P(17.92, 13.96), P(17.91, 12.75));

  buildYardWindowWall(b, P(17.91, 12.75), P(14.84, 12.75), [1.53], 1.10, 2, false, false);
  buildYardReturnCheek(b, P(14.84, 12.75), P(14.84, 13.31));
  buildYardWindowWall(b, P(14.84, 13.66), P(7.61, 13.66), [1.48, 3.62, 5.75], 1.28, 3, true, true);
  buildYardReturnCheek(b, P(7.61, 13.31), P(7.61, 12.75));

  buildYardWindowWall(b, P(7.61, 12.75), P(0.02, 12.75), [1.55, 3.80, 6.05], 1.18, 2, false, true);
}

/** Simple two-storey yard wall ("no photo") with `greyBrick` base, `brick` body, white windows and `stone` coping. */
function buildYardWindowWall(
  b: BuildingTools,
  leftPt: P2,
  rightPt: P2,
  centres: readonly number[],
  winW: number,
  cols: number,
  leftRim: boolean,
  rightRim: boolean,
) {
  const f = new Front(b, leftPt, rightPt);
  const L = f.len;
  const holes: Hole[] = centres.flatMap(tc => [
    {t: tc, w: winW, y0: 1.20, y1: 3.82},
    {t: tc, w: winW, y0: 5.85, y1: 8.45},
  ]);
  const bands: WallBand[] = [
    {y0: FOOT, y1: 2.42, col: GREY_BRICK},
    {y0: 2.42, y1: 9.40, col: BRICK},
    {y0: 9.40, y1: 10.60, col: GREY_BRICK, o: 0.055},
  ];
  cutBandedWall(f, L, bands, holes, 0.18, {leftRim, rightRim});
  for (const h of holes) {
    glazeSimpleGridWindow(f, h, cols, 3, {depth: 0.18, bar: 0.070, frameDepth: 0.052, sillCol: STONE});
  }
  wallCoping(f, leftRim ? -0.07 : 0.03, rightRim ? L + 0.07 : L - 0.03, 10.60, 10.70, STONE, -0.38, 0.08);
}

/** Narrow blank return cheek wall of a shallow yard projection ("no photo"). */
function buildYardReturnCheek(b: BuildingTools, leftPt: P2, rightPt: P2) {
  const f = new Front(b, leftPt, rightPt);
  const bands: WallBand[] = [
    {y0: FOOT, y1: 2.42, col: GREY_BRICK},
    {y0: 2.42, y1: 9.40, col: BRICK},
    {y0: 9.40, y1: 10.60, col: GREY_BRICK, o: 0.055},
  ];
  cutBandedWall(f, f.len, bands, [], 0.14);
  wallCoping(f, 0.03, f.len - 0.03, 10.60, 10.70, STONE, -0.35, 0.08);
}

/**
 * 8a. Steep sloping glass-tile strip (`copper`, `u = 7.76..34.94`) climbing from `(v = 0.96, y = 8.88)`
 * to `(v = 1.90, y = 10.60)`, stepped cleanly behind the entrance piers and bay crown, with one
 * longitudinal raised grid line and transverse raised lines every `0.9 m`.
 */
function buildSlopingGlassTileRoof(b: BuildingTools) {
  const uStart = 7.76;
  const uEnd = 34.94;
  const f = new Front(b, P(uStart, 0), P(uEnd, 0)); // local t = u - 7.76, local o = -v
  const ySlope = (v: number) => 8.88 + ((v - 0.96) / (1.90 - 0.96)) * (10.60 - 8.88);

  const segments: readonly [number, number, number][] = [
    [7.76, 19.17, 0.96],
    [19.17, 19.77, 1.15],
    [19.77, 22.97, 1.41],
    [22.97, 23.56, 1.15],
    [23.56, 34.94, 0.96],
  ];

  for (const [ua, ub, v0] of segments) {
    const v1 = 1.90;
    const y0 = ySlope(v0);
    const y1 = ySlope(v1);
    const profile: P2[] = [
      [-v0, y0 - 0.22],
      [-v0, y0],
      [-v1, y1],
      [-v1, 10.34],
    ];
    f.run(profile, ua - uStart, ub - uStart, COPPER, true);
  }

  // One continuous longitudinal raised line along the slope (`v = 1.43..1.48`, standing 6 cm proud)
  const vMid0 = 1.43;
  const vMid1 = 1.48;
  const longProfile: P2[] = [
    [-vMid0, ySlope(vMid0) - 0.03],
    [-vMid0, ySlope(vMid0) + 0.06],
    [-vMid1, ySlope(vMid1) + 0.06],
    [-vMid1, ySlope(vMid1) - 0.03],
  ];
  f.run(longProfile, 0.02, uEnd - uStart - 0.02, COPPER, true);

  // Transverse raised lines across the slope every 0.9 m (segmented cleanly around the longitudinal line)
  const totalLen = uEnd - uStart;
  const nDiv = Math.round(totalLen / 0.9);
  for (let i = 1; i < nDiv; i++) {
    const u = uStart + (totalLen * i) / nDiv;
    const t = u - uStart;
    const vLow = u > 19.75 && u < 22.99 ? 1.41 : u > 19.15 && u < 23.58 ? 1.15 : 0.98;
    if (vMid0 - vLow > 0.06) {
      const lowRib: P2[] = [
        [-vLow, ySlope(vLow) - 0.03],
        [-vLow, ySlope(vLow) + 0.058],
        [-vMid0 + 0.005, ySlope(vMid0 - 0.005) + 0.058],
        [-vMid0 + 0.005, ySlope(vMid0 - 0.005) - 0.03],
      ];
      f.run(lowRib, t - 0.026, t + 0.026, COPPER, true);
    }
    const highRib: P2[] = [
      [-(vMid1 + 0.005), ySlope(vMid1 + 0.005) - 0.03],
      [-(vMid1 + 0.005), ySlope(vMid1 + 0.005) + 0.058],
      [-1.89, ySlope(1.89) + 0.058],
      [-1.89, ySlope(1.89) - 0.03],
    ];
    f.run(highRib, t - 0.026, t + 0.026, COPPER, true);
  }
}

/**
 * 8b. Closed main flat `slate` roof slab (`y = 10.34..10.54`) ending 5 cm inside the outer face of
 * every surrounding wall, plus the `2.3 x 2.3 m` rooftop skylight/penthouse curb and small vents.
 */
function buildMainFlatRoofAndCurbs(b: BuildingTools) {
  const roofUV: readonly P2[] = [
    [0.05, 0.59],
    [7.71, 0.58],
    [7.71, 1.90],
    [34.99, 1.90],
    [34.99, 0.55],
    [42.49, 0.59],
    [42.31, 12.69],
    [35.69, 12.70],
    [35.69, 13.61],
    [28.32, 13.61],
    [28.32, 12.70],
    [25.41, 12.70],
    [25.41, 14.26],
    [17.97, 14.26],
    [17.96, 12.70],
    [14.79, 12.70],
    [14.79, 13.61],
    [7.66, 13.61],
    [7.66, 12.70],
    [0.07, 12.70],
  ];
  // Skip edge index 2 (`(7.71, 1.90) -> (34.99, 1.90)`) where the flat roof butts directly against the sloping copper slab
  closedPolySlab(b, roofUV.map(([u, v]) => P(u, v)), 10.34, 10.54, SLATE, [2]);

  // Square rooftop hatch / penthouse curb (`u = 31.4..33.7, v = 7.4..9.7, y = 10.50..11.40`) from aerial & laser survey
  const curb = new Front(b, P(31.40, 7.40), P(33.70, 7.40));
  solid(curb, 0, 2.30, 10.50, 11.28, -2.30, 0, STONE);
  solid(curb, -0.06, 2.36, 11.28, 11.40, -2.36, 0.06, DARK);

  // Small rooftop ventilator curbs seen on `aerial-north-up.jpg`
  for (const [u, v] of [
    [10.8, 6.4],
    [11.4, 7.6],
    [12.2, 8.3],
    [25.8, 7.8],
  ] as const) {
    const vf = new Front(b, P(u - 0.25, v), P(u + 0.25, v));
    solid(vf, 0, 0.50, 10.50, 10.82, -0.50, 0, STONE);
    solid(vf, -0.04, 0.54, 10.82, 10.90, -0.54, 0.04, DARK);
  }
}

/** Closed horizontal polygonal slab from `y0` to `y1` over native ground points in BAG order. */
function closedPolySlab(b: BuildingTools, pts: P2[], y0: number, y1: number, col: AllowedCol, skipRim: number[] = []) {
  deck(b, pts, y1, col);
  ringWalls(b, pts, y1, col, skipRim, y0);
  const at = pts.map(p => new T.Vector2(...p));
  const tris = T.ShapeUtils.triangulateShape(at, []).flatMap(k => {
    const [p, q, r] = k.map(i => pts[i]);
    const up = (q[1] - p[1]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[1] - p[1]) >= 0;
    return (up ? [p, r, q] : [p, q, r]).map(v => [v[0], y0, v[1]]);
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(tris.flat(), 3));
  g.computeVertexNormals();
  b.add(g, col);
}
