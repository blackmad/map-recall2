/**
 * Robert Scottstraat 28, Amsterdam-West: three-storey school of 1957 (Bredeschool El Kadisia,
 * BAG pand 0363100012097934 and 0363100012183900, built as one continuous building).
 *
 * Plan frame `P(u, v)` (`robert-scottstraat-28-frame.ts`): `u` runs along the west-facing street
 * front from its north end (`u = -30.70`, viewer's left) to its south end (`u = 61.74`, viewer's
 * right, total length `92.44 m`); `v` runs eastward from the street (`v = 0`) into the yard
 * (`v = 12.45` on the main block, `16.41` on the middle addition, `17.19` on the two stairwell
 * additions). The ground is level; all walls run down to `y = -0.48`.
 *
 * What was read per wall and roof, and from which photo:
 *
 * 1. Street front (west, `u = -30.70..61.74`, concrete frame at `v = 0.00`, upper wall at `v = 0.35`,
 *    ground-floor wall set back to `v = 1.05`), read from `rect/front-1-2024.jpg` to
 *    `rect/front-6-2024.jpg`, `rect/front-1-2022.jpg`, `rect/front-3-2022.jpg`,
 *    `rect/front-4-2022.jpg`, `rect/front-6-2022.jpg`, and `photos/front-1.jpg` to `photos/front-4.jpg`:
 *    - Protruding white concrete portal frame around the upper two storeys: `0.56 m` end posts at
 *      `u = -30.70..-30.14` and `u = 61.18..61.74`, projecting floor beam `y = 2.76..3.24`, and
 *      overhanging roof edge `y = 10.28..10.75` (`0.47 m` high).
 *    - Twelve equal bays of `7.335 m` clear width (`7.635 m` centre-to-centre pitch) divided by
 *      eleven pale turquoise (`blue`) vertical posts `0.30 m` wide (`y = 3.24..10.28`), standing
 *      `0.31 m` proud of the recessed upper wall (`v = 0.04..0.35`).
 *    - Upper two storeys in every bay: dark brown brick spandrel bands (`y = 3.24..3.82` on 1st
 *      floor except in the two sign bays, and `y = 6.60..7.18` on 2nd floor); wide bright-yellow
 *      (`gold`) window bands (`y = 3.82..6.32` on 1st floor, `y = 7.18..9.98` on 2nd floor), each
 *      having 9 equal-width lights across divided `5 + 4` by a stronger yellow post at `5/9` of the
 *      bay width, and 3 rows up (low bottom vent row, tall main middle row, medium upper row), with
 *      a thin yellow sill lip, an overhanging yellow sunblind pelmet hood (`y = 6.32..6.46` and
 *      `y = 9.98..10.13`), and a white concrete floor strip (`y = 6.46..6.60`) above the 1st-floor
 *      pelmet. (Dark roller sunscreens are omitted. The sign boards use the name `stone`, for `white` counts as a window part.)
 *    - Ground floor recessed to `v = 1.05` under the white floor beam soffit (with one small dark
 *      soffit lamp centered under each bay): thirteen slanting pale turquoise (`blue`) blade legs
 *      (`0.34 m` thick in `u`, `1.00 m` deep in `v` at `y = 2.76` tapering to `0.55 m` at `y = 0.00`)
 *      standing at the bay divisions in front of the ground-floor glass plane, and a low dark brown
 *      brick foot (`y = -0.48..0.22`) under the windows:
 *      - Bays 1, 2, 3, 6, 7, 11, 12: `4 + 4 = 8` lights across around a central yellow post x 3 rows
 *        up (`y = 0.22..2.70`, two tall lower rows plus a shallow top fanlight row).
 *      - Bay 4 (north entrance, `u = -7.795..-0.16`, `rect/front-2-2024.jpg` right half): white sign
 *        board (`y = 3.26..3.80`) over the full bay with a green/yellow flower mark at left, raised
 *        5 cm green stroke letters `"El Kadisia"`, green underline, and a round red mark with a
 *        turquoise wedge at right; below, a 4-light x 2-row window with solid yellow top fascia on
 *        the left (`t = 0.31..3.55`) and the yellow double entrance doors (`1.54 m` wide, two glazed
 *        leaves with round yellow push-disc handles) flanked by yellow-panelled sidelights under 4
 *        top transom lights on the right (`t = 3.69..7.02`).
 *      - Bay 5 (`u = -0.16..7.475`, `rect/front-3-2024.jpg` left half): asymmetric ground floor with
 *        a 6-light x 2-row window under a yellow top fascia on the left, a `0.35 m` solid yellow
 *        vertical panel (`t = 4.95..5.30`), and a 2-light x 3-row window on the right.
 *      - Bay 8 (`u = 22.745..30.38`, `rect/front-4-2024.jpg` right half): mirror of Bay 5 (2-light x
 *        3-row window on the left, `0.35 m` solid yellow panel `t = 2.03..2.38`, 6-light x 2-row
 *        window under a yellow top fascia on the right).
 *      - Bay 9 (south entrance, `u = 30.38..38.015`, `rect/front-5-2024.jpg` left half and
 *        `photos/front-1.jpg`, `photos/front-2.jpg`): white sign board (`y = 3.26..3.80`) over the
 *        full bay with a green/yellow flower mark at left, green bottom stripe, and raised 5 cm
 *        stroke letters `"Bredeschool"` (yellow) `"El Kadisia"` (green) `"2"` (yellow); below, the
 *        mirror of Bay 4 with yellow double entrance doors (round yellow push-disc handles), left
 *        full-height yellow panel and right lower yellow panel under 4 transom lights (`t = 0.31..3.64`),
 *        and a 4-light x 2-row window under a yellow top fascia on the right (`t = 3.78..7.02`).
 *      - Bay 10 (`u = 38.015..45.65`, `rect/front-5-2024.jpg` right half and `photos/front-1.jpg`):
 *        `3 + 3 = 6` wider lights across x 3 rows up.
 *
 * 2. South end wall (`u = 61.74` upper frame, `61.66` recessed brick, `61.39` recessed ground floor,
 *    `v = 0.00..12.45`), read from `rect/south-end-2022.jpg` and `rect/south-end-2024.jpg`:
 *    - Wide white concrete corner posts left and right (`1.65 m` wide: `v = 0.00..1.65` and
 *      `v = 10.80..12.45`), white floor beam (`y = 2.76..3.24`), and thin white roof edge
 *      (`y = 10.52..10.75`).
 *    - Recessed dark brown brick panel (`v = 1.65..10.80, y = 3.24..10.52`) carrying staggered rows
 *      of protruding brick header blocks, a square white picture board (`t = 2.60..5.45, y = 6.95..9.72`)
 *      in a thin dark frame, and a white flagpole (`y = 7.80..16.40`) mounted on a white console
 *      bracket and upper clamp on the street-side white concrete post (`t = 0.58`).
 *    - Ground floor recessed to `u = 61.39` between the southmost street and yard slanting turquoise
 *      legs and `0.35 m` turquoise corner jambs, with one wide `5 + 5 = 10`-light x 3-row yellow
 *      window band (`v = 1.40..11.05, y = 0.22..2.70`) on a low brick foot.
 *
 * 3. North end wall (`u = -30.70` upper frame, `-30.62` recessed brick, `-30.35` ground floor,
 *    `v = 12.45..0.00`): no photo (`rect/north-end-2024.jpg` is blurred apart from the top edge) —
 *    built like the south end without the white picture board or flagpole.
 *
 * 4. Main block yard wall (east, `v = 12.45` frame, `12.10` upper wall, `11.40` ground floor on the
 *    exposed south bays `u = 61.74..38.72` and north bays `u = -7.70..-30.70`, plus upper brick/beam
 *    steps above the stairwell wings): no photo — repeats the street-side rhythm in a simplified way
 *    (turquoise posts and slanting legs, brick bands, and `3 + 3 = 6`-light x 2-row yellow windows).
 *
 * 5. Rear yard additions (massing and heights from `FACTS.md` land register, laser survey and
 *    `aerial-north-up.jpg`):
 *    - North stairwell wing (`u = -7.70..0.32, v = 12.45..17.19, y = 9.55` coping): no photo — plain
 *      dark brown brick with white roof coping, yellow 2x2 stairwell windows and a yard door.
 *    - Middle four-bay wing (`u = 0.32..30.70, v = 12.45..16.41, y = 10.75` coping): no photo — plain
 *      dark brown brick with white roof coping and sparse yellow 2x2 windows across three storeys.
 *    - South stairwell wing (`u = 30.70..38.72, v = 12.45..17.19, y = 9.45` coping): no photo — plain
 *      dark brown brick with white roof coping, yellow 2x2 stairwell windows and a yard door.
 *
 * 6. Roofs and roof plant (`FACTS.md` laser survey, `aerial-north-up.jpg`, `rect/south-end-2024.jpg`):
 *    - Closed `slate` flat roof slabs ending 5 cm inside outer wall faces (`y = 10.58` on main block
 *      and middle addition behind `y = 10.75` white copings; `y = 9.38` and `y = 9.28` on the north
 *      and south stairwell additions behind `y = 9.55` and `y = 9.45` white copings).
 *    - Low long raised gully parapet strip (`v = 3.00..3.60, y = 10.58..11.30`) in `white`, seven
 *      grey metal air-handling boxes (`copper`, `v = 6.95..8.55, y = 10.58..12.00`) spaced ~13.5 m
 *      apart along the main roof, and one narrow `copper` duct strip on the middle rear addition.
 */
import type {BuildingTools} from './cultural-builders';
import {Front, opening, outline, rect, type Col, type Hole, type P2} from './masonry-front-kit';
import {P} from './robert-scottstraat-28-frame';
import {backFace, solid} from './shell-front-kit';

// Allowed palette names from FACTS.md
const BRICK: Col = 'brick';
const WHITE: Col = 'white';
const TURQ: Col = 'blue';
const YELLOW: Col = 'gold';
const GREEN: Col = 'green';
const RED: Col = 'red';
const METAL: Col = 'copper';
const ROOF: Col = 'slate';
const DARK: Col = 'dark';
const BOARD: Col = 'stone';
const GLASS: Col = 'glass';

const FOOT = -0.48;
const REVEAL_BEHIND_GLASS = 0.006;

// Main block plan coordinates (metres)
const U_NORTH = -30.70;
const U_SOUTH = 61.74;
const V_STREET = 0.00;
const V_UPPER = 0.35;
const V_GF = 1.05;
const V_YARD = 12.45;
const V_YARD_UPPER = 12.10;
const V_YARD_GF = 11.40;

// Rear addition plan coordinates
const U_ADD_N0 = -7.70;
const U_ADD_M0 = 0.32;
const U_ADD_M1 = 30.70;
const U_ADD_S1 = 38.72;
const V_ADD_MID = 16.41;
const V_ADD_STAIR = 17.19;

// Street bay rhythm: 0.56 m white end posts, 12 bays of 7.335 m clear width, 11 turquoise posts of 0.30 m
const END_POST_U = 0.56;
const END_POST_V = 1.65;
const BAY_POST_W = 0.30;
const BAY_COUNT = 12;
const BAY_CLEAR = (U_SOUTH - U_NORTH - 2 * END_POST_U - (BAY_COUNT - 1) * BAY_POST_W) / BAY_COUNT; // 7.335
const BAY_PITCH = BAY_CLEAR + BAY_POST_W; // 7.635

// Key vertical levels (metres)
const Y_PLINTH = 0.22;
const Y_GF_HEAD = 2.70;
const Y_BEAM_BOT = 2.76;
const Y_BEAM_TOP = 3.24;
const Y_W1_SILL = 3.82;
const Y_W1_HEAD = 6.32;
const Y_PELMET1_TOP = 6.46;
const Y_STRIP_TOP = 6.60;
const Y_W2_SILL = 7.18;
const Y_W2_HEAD = 9.98;
const Y_PELMET2_TOP = 10.13;
const Y_ROOF_BEAM = 10.28;
const Y_END_BEAM = 10.52;
const Y_TOP = 10.75;
const Y_ROOF_SLAB = 10.58;

type BayKind = 'std8' | 'std6' | 'splitR' | 'splitL' | 'entNorth' | 'entSouth';

const STREET_BAYS: readonly BayKind[] = [
  'std8',     // Bay 1 (u = -30.14..-22.805)
  'std8',     // Bay 2 (u = -22.505..-15.17)
  'std8',     // Bay 3 (u = -14.87..-7.535)
  'entNorth', // Bay 4 (u = -7.235..0.10): North entrance + "El Kadisia" sign
  'splitR',   // Bay 5 (u = 0.40..7.735): 6 lights + yellow panel + 2 lights
  'std8',     // Bay 6 (u = 8.035..15.37)
  'std8',     // Bay 7 (u = 15.67..23.005)
  'splitL',   // Bay 8 (u = 23.305..30.64): 2 lights + yellow panel + 6 lights
  'entSouth', // Bay 9 (u = 30.94..38.275): South entrance + "Bredeschool El Kadisia 2" sign
  'std6',     // Bay 10 (u = 38.575..45.91): 3 + 3 wider lights
  'std8',     // Bay 11 (u = 46.21..53.545)
  'std8',     // Bay 12 (u = 53.845..61.18)
];

export function buildRobertScottstraat28(b: BuildingTools) {
  buildMainConcreteFrame(b);
  buildStreetFront(b);
  buildEndWall(b, true);
  buildEndWall(b, false);
  buildYardMainWalls(b);
  buildRearAdditions(b);
  buildRoofsAndPlant(b);
}

/** Closed 6-sided box spanning [u0..u1, v0..v1, y0..y1] in plan coordinates (u1 > u0, v1 > v0). */
function planBox(b: BuildingTools, u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, c: Col) {
  const f = new Front(b, P(u0, v0), P(u1, v0));
  solid(f, 0, u1 - u0, y0, y1, -(v1 - v0), 0, c);
}

/** Closed 0.35 m wall slab inward (`o = -thk..0`), cutting `holes` 6 mm deeper than `depth` so glass does not weld to brick. */
function closedWall(f: Front, ring: P2[], holes: Hole[], c: Col, depth = 0.15, thk = 0.35) {
  f.wall(ring, holes, c, 0, depth + REVEAL_BEHIND_GLASS);
  f.rim(ring, -thk, 0, c);
  backFace(f, ring, -thk, c);
}

/** Four butt-jointed closed frame bars inside `[t0..t1, y0..y1]` from `z0` to `z1`, always shallower than `bar`. */
function closedFrameRect(f: Front, t0: number, t1: number, y0: number, y1: number, bar: number, z0: number, z1: number, c: Col = YELLOW) {
  solid(f, t0, t0 + bar, y0, y1, z0, z1, c);
  solid(f, t1 - bar, t1, y0, y1, z0, z1, c);
  solid(f, t0 + bar, t1 - bar, y0, y0 + bar, z0, z1, c);
  solid(f, t0 + bar, t1 - bar, y1 - bar, y1, z0, z1, c);
}

/**
 * Yellow-framed multi-light window band divided into `leftCols + rightCols` around a stronger yellow post
 * (or `leftCols` single grid when `rightCols = 0`), with horizontal transoms at fractional heights `rowFracs`.
 * Frame bars are shallower than wide; glazing bars are 3 cm deep and touch the recessed `glass` plane.
 */
function glazeSplitBand(
  f: Front,
  h: Hole,
  leftCols: number,
  rightCols: number,
  rowFracs: readonly number[],
  depth = 0.15,
  sillOut = 0.06,
) {
  const bar = 0.075;
  const postW = 0.095;
  const mullion = 0.044;
  const transom = 0.046;

  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  f.face(outline(h), [], -depth, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, bar, -depth, -depth + 0.055, YELLOW);

  const inL = t0 + bar;
  const inR = t1 - bar;
  const inB = h.y0 + bar;
  const inT = h.y1 - bar;

  const fillHalf = (a: number, e: number, cols: number) => {
    for (let i = 1; i < cols; i++) {
      const tm = a + ((e - a) * i) / cols;
      solid(f, tm - mullion / 2, tm + mullion / 2, inB, inT, -depth, -depth + 0.042, YELLOW);
    }
    for (const frac of rowFracs) {
      const ym = inB + (inT - inB) * frac;
      solid(f, a, e, ym - transom / 2, ym + transom / 2, -depth, -depth + 0.042, YELLOW);
    }
  };

  if (rightCols > 0) {
    const totalCols = leftCols + rightCols;
    const usable = inR - inL - postW;
    const postL = inL + (usable * leftCols) / totalCols;
    const postR = postL + postW;
    solid(f, postL, postR, inB, inT, -depth, -depth + 0.060, YELLOW);
    fillHalf(inL, postL, leftCols);
    fillHalf(postR, inR, rightCols);
  } else {
    fillHalf(inL, inR, leftCols);
  }

  if (sillOut > 0) {
    solid(f, t0 - 0.02, t1 + 0.02, h.y0 - 0.05, h.y0, 0, sillOut, YELLOW);
  }
}

/** Slanting pale turquoise ground-floor blade leg (`1.00 m` deep at `y = 2.76`, `0.55 m` deep at `y <= 0`). */
function buildSlantingLeg(b: BuildingTools, uCenter: number, streetSide: boolean) {
  const half = 0.17;
  if (streetSide) {
    const f = new Front(b, P(uCenter + half, V_STREET), P(uCenter + half, V_GF));
    const ring: P2[] = [
      [0.50, FOOT],
      [1.05, FOOT],
      [1.05, Y_BEAM_BOT],
      [0.05, Y_BEAM_BOT],
      [0.50, 0.00],
    ];
    f.prism(ring, -2 * half, 0, TURQ);
  } else {
    const f = new Front(b, P(uCenter + half, V_YARD_GF), P(uCenter + half, V_YARD));
    const ring: P2[] = [
      [0.00, FOOT],
      [0.55, FOOT],
      [0.55, 0.00],
      [1.00, Y_BEAM_BOT],
      [0.00, Y_BEAM_BOT],
    ];
    f.prism(ring, -2 * half, 0, TURQ);
  }
}

/** Overhanging white concrete portal frame of the main block: floor plate beam, end portals, and roof beams. */
function buildMainConcreteFrame(b: BuildingTools) {
  // Continuous 1st-floor concrete beam and overhang soffit plate around all four sides of the main block
  planBox(b, U_NORTH, U_SOUTH, V_STREET, V_YARD, Y_BEAM_BOT, Y_BEAM_TOP, WHITE);

  // Unified U-shaped south and north white concrete end portals (1.65 m side posts + 0.23 m top edge, 0.56 m deep)
  const archRing: P2[] = [
    [0, Y_BEAM_TOP],
    [END_POST_V, Y_BEAM_TOP],
    [END_POST_V, Y_END_BEAM],
    [V_YARD - END_POST_V, Y_END_BEAM],
    [V_YARD - END_POST_V, Y_BEAM_TOP],
    [V_YARD, Y_BEAM_TOP],
    [V_YARD, Y_TOP],
    [0, Y_TOP],
  ];
  const southPortal = new Front(b, P(U_SOUTH, V_STREET), P(U_SOUTH, V_YARD));
  southPortal.prism(archRing, -END_POST_U, 0, WHITE);

  const northPortal = new Front(b, P(U_NORTH, V_YARD), P(U_NORTH, V_STREET));
  northPortal.prism(archRing, -END_POST_U, 0, WHITE);

  // Street overhanging white concrete roof beam (`y = 10.28..10.75`, butt-jointed between north and south end portals)
  planBox(b, U_NORTH + END_POST_U, U_SOUTH - END_POST_U, V_STREET, V_UPPER + 0.35, Y_ROOF_BEAM, Y_TOP, WHITE);

  // Yard overhanging white concrete roof beam on the south and north stretches (and over the stairwell step walls)
  planBox(b, U_ADD_M1, U_SOUTH - END_POST_U, V_YARD_UPPER - 0.35, V_YARD, Y_ROOF_BEAM, Y_TOP, WHITE);
  planBox(b, U_NORTH + END_POST_U, U_ADD_M0, V_YARD_UPPER - 0.35, V_YARD, Y_ROOF_BEAM, Y_TOP, WHITE);
}

/**
 * Street front (west): builds the upper wall, ground-floor wall, 11 turquoise posts, 13 slanting legs,
 * and calls ONE `populateStreetBay` function across all 12 bays.
 */
function buildStreetFront(b: BuildingTools) {
  const uUpper0 = U_NORTH + END_POST_U; // -30.14
  const uUpper1 = U_SOUTH - END_POST_U; // 61.18
  const upperF = new Front(b, P(uUpper0, V_UPPER), P(uUpper1, V_UPPER));

  const uGf0 = U_NORTH + 0.70; // -30.00 (butt-joints inside northGround v = 1.05..11.40, u = -30.35..-30.00)
  const uGf1 = U_SOUTH - 0.70; // 61.04 (butt-joints inside southGround v = 1.05..11.40, u = 61.04..61.39)
  const gfShift = uUpper0 - uGf0; // -0.14 m: bay k left edge on groundF is k * BAY_PITCH + gfShift
  const groundF = new Front(b, P(uGf0, V_GF), P(uGf1, V_GF));

  const upperHoles: Hole[] = [];
  const groundHoles: Hole[] = [];

  // Collect cut openings for every bay before cutting the two continuous walls
  for (let k = 0; k < BAY_COUNT; k++) {
    const tU = k * BAY_PITCH;
    upperHoles.push(
      opening(tU + 0.06, tU + BAY_CLEAR - 0.06, Y_W1_SILL, Y_W1_HEAD),
      opening(tU + 0.06, tU + BAY_CLEAR - 0.06, Y_W2_SILL, Y_W2_HEAD),
    );
    const tG = tU + gfShift;
    collectGroundBayHoles(STREET_BAYS[k], tG, groundHoles);
  }

  closedWall(upperF, rect(0, upperF.len, Y_BEAM_TOP, Y_ROOF_BEAM), upperHoles, BRICK, 0.15, 0.35);
  closedWall(groundF, rect(0, groundF.len, FOOT, Y_BEAM_BOT), groundHoles, BRICK, 0.15, 0.35);

  // 11 pale turquoise vertical posts between upper bays (`0.30 m` wide, `0.31 m` proud of upperF)
  for (let k = 1; k < BAY_COUNT; k++) {
    const p0 = k * BAY_PITCH - BAY_POST_W;
    solid(upperF, p0, p0 + BAY_POST_W, Y_BEAM_TOP, Y_ROOF_BEAM, 0, 0.31, TURQ);
  }

  // 13 slanting pale turquoise ground-floor legs (north corner, 11 bay dividers, south corner)
  buildSlantingLeg(b, U_NORTH + 0.36, true);
  for (let k = 1; k < BAY_COUNT; k++) {
    buildSlantingLeg(b, uUpper0 + k * BAY_PITCH - BAY_POST_W / 2, true);
  }
  buildSlantingLeg(b, U_SOUTH - 0.36, true);

  // Populate all 12 bays through one shared bay builder
  for (let k = 0; k < BAY_COUNT; k++) {
    populateStreetBay(upperF, groundF, k, STREET_BAYS[k], k * BAY_PITCH, k * BAY_PITCH + gfShift);
  }
}

/** Appends the cut ground-floor window and entrance holes of one bay (`tG` = bay left edge on `groundF`). */
function collectGroundBayHoles(kind: BayKind, tG: number, out: Hole[]) {
  const a = tG + 0.31;
  const e = tG + BAY_CLEAR - 0.31;
  if (kind === 'std8' || kind === 'std6') {
    out.push(opening(a, e, Y_PLINTH, Y_GF_HEAD));
  } else if (kind === 'splitR') {
    out.push(opening(a, tG + 4.95, Y_PLINTH, Y_GF_HEAD), opening(tG + 5.30, e, Y_PLINTH, Y_GF_HEAD));
  } else if (kind === 'splitL') {
    out.push(opening(a, tG + 2.03, Y_PLINTH, Y_GF_HEAD), opening(tG + 2.38, e, Y_PLINTH, Y_GF_HEAD));
  } else if (kind === 'entNorth') {
    out.push(opening(a, tG + 3.55, Y_PLINTH, Y_GF_HEAD), opening(tG + 3.69, e, 0.00, Y_GF_HEAD));
  } else {
    out.push(opening(a, tG + 3.64, 0.00, Y_GF_HEAD), opening(tG + 3.78, e, Y_PLINTH, Y_GF_HEAD));
  }
}

/** Builds one 7.335 m street bay: upper 5+4 windows, pelmets, white strip, soffit lamp, optional sign, and ground floor. */
function populateStreetBay(
  upperF: Front,
  groundF: Front,
  _bayIndex: number,
  kind: BayKind,
  tU: number,
  tG: number,
) {
  const w1 = opening(tU + 0.06, tU + BAY_CLEAR - 0.06, Y_W1_SILL, Y_W1_HEAD);
  const w2 = opening(tU + 0.06, tU + BAY_CLEAR - 0.06, Y_W2_SILL, Y_W2_HEAD);

  // Upper 1st and 2nd floor window bands: 5 + 4 = 9 lights across, 3 rows up (low, high, medium)
  glazeSplitBand(upperF, w1, 5, 4, [0.21, 0.66]);
  glazeSplitBand(upperF, w2, 5, 4, [0.20, 0.65]);

  // Projecting yellow sunblind pelmet hoods above both upper windows, plus white floor strip above 1st-floor pelmet
  solid(upperF, tU + 0.01, tU + BAY_CLEAR - 0.01, Y_W1_HEAD, Y_PELMET1_TOP, 0, 0.14, YELLOW);
  solid(upperF, tU + 0.01, tU + BAY_CLEAR - 0.01, Y_PELMET1_TOP, Y_STRIP_TOP, 0, 0.11, WHITE);
  solid(upperF, tU + 0.01, tU + BAY_CLEAR - 0.01, Y_W2_HEAD, Y_PELMET2_TOP, 0, 0.14, YELLOW);

  // Small dark soffit lamp centered under the concrete floor beam overhang (`v ≈ 0.55`, i.e. `o = 0.50` on groundF)
  const tMidG = tG + BAY_CLEAR / 2;
  solid(groundF, tMidG - 0.14, tMidG + 0.14, Y_BEAM_BOT - 0.05, Y_BEAM_BOT, 0.41, 0.59, DARK);

  // Sign boards replacing the 1st-floor brick spandrel in the two entrance bays
  if (kind === 'entNorth') {
    buildNorthSignBoard(upperF, tU);
  } else if (kind === 'entSouth') {
    buildSouthSignBoard(upperF, tU);
  }

  // Ground-floor window or entrance glazing
  const a = tG + 0.31;
  const e = tG + BAY_CLEAR - 0.31;
  if (kind === 'std8') {
    glazeSplitBand(groundF, opening(a, e, Y_PLINTH, Y_GF_HEAD), 4, 4, [0.40, 0.83]);
  } else if (kind === 'std6') {
    glazeSplitBand(groundF, opening(a, e, Y_PLINTH, Y_GF_HEAD), 3, 3, [0.40, 0.83]);
  } else if (kind === 'splitR') {
    buildFasciaWindow(groundF, opening(a, tG + 4.95, Y_PLINTH, Y_GF_HEAD), 6);
    solid(groundF, tG + 4.95, tG + 5.30, Y_PLINTH - 0.05, Y_GF_HEAD, 0, 0.055, YELLOW);
    glazeSplitBand(groundF, opening(tG + 5.30, e, Y_PLINTH, Y_GF_HEAD), 2, 0, [0.36, 0.77]);
  } else if (kind === 'splitL') {
    glazeSplitBand(groundF, opening(a, tG + 2.03, Y_PLINTH, Y_GF_HEAD), 2, 0, [0.36, 0.77]);
    solid(groundF, tG + 2.03, tG + 2.38, Y_PLINTH - 0.05, Y_GF_HEAD, 0, 0.055, YELLOW);
    buildFasciaWindow(groundF, opening(tG + 2.38, e, Y_PLINTH, Y_GF_HEAD), 6);
  } else if (kind === 'entNorth') {
    buildFasciaWindow(groundF, opening(a, tG + 3.55, Y_PLINTH, Y_GF_HEAD), 4);
    solid(groundF, tG + 3.55, tG + 3.69, 0.00, Y_GF_HEAD, 0, 0.055, YELLOW);
    buildEntrancePortal(groundF, opening(tG + 3.69, e, 0.00, Y_GF_HEAD), false);
  } else {
    buildEntrancePortal(groundF, opening(a, tG + 3.64, 0.00, Y_GF_HEAD), true);
    solid(groundF, tG + 3.64, tG + 3.78, 0.00, Y_GF_HEAD, 0, 0.055, YELLOW);
    buildFasciaWindow(groundF, opening(tG + 3.78, e, Y_PLINTH, Y_GF_HEAD), 4);
  }
}

/** Ground-floor window unit carrying a solid yellow top fascia panel (`y = 2.15..2.625`) above `cols x 2` panes. */
function buildFasciaWindow(f: Front, h: Hole, cols: number) {
  const depth = 0.15;
  const bar = 0.075;
  const mullion = 0.044;
  const transom = 0.046;
  const yFascia = 2.14;
  const yLowBar = 0.84;

  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  closedFrameRect(f, t0, t1, h.y0, h.y1, bar, -depth, -depth + 0.055, YELLOW);

  const inL = t0 + bar;
  const inR = t1 - bar;
  const inB = h.y0 + bar;
  const inT = h.y1 - bar;

  // Solid yellow top fascia panel and transom rail; glass only in the actual glazed lower part
  solid(f, inL, inR, yFascia + 0.05, inT, -depth, -depth + 0.045, YELLOW);
  solid(f, inL, inR, yFascia, yFascia + 0.05, -depth, -depth + 0.055, YELLOW);
  f.face(rect(inL, inR, inB, yFascia), [], -depth, GLASS);

  for (let i = 1; i < cols; i++) {
    const tm = inL + ((inR - inL) * i) / cols;
    solid(f, tm - mullion / 2, tm + mullion / 2, inB, yFascia, -depth, -depth + 0.042, YELLOW);
  }
  solid(f, inL, inR, yLowBar - transom / 2, yLowBar + transom / 2, -depth, -depth + 0.042, YELLOW);
  solid(f, t0 - 0.02, t1 + 0.02, h.y0 - 0.05, h.y0, 0, 0.06, YELLOW);
}

/**
 * Yellow double-door school entrance with sidelight panels, 4 top transom lights, and round yellow push-disc handles.
 * `tallLeftPanel` is true on the south entrance (`rect/front-5-2024.jpg`) and false on the north (`rect/front-2-2024.jpg`).
 */
function buildEntrancePortal(f: Front, h: Hole, tallLeftPanel: boolean) {
  const depth = 0.15;
  const bar = 0.075;
  const jamb = 0.080;
  const yTransom = 2.13;
  const yPanelTop = 0.94;

  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  closedFrameRect(f, t0, t1, h.y0, h.y1, bar, -depth, -depth + 0.055, YELLOW);

  const inL = t0 + bar;
  const inR = t1 - bar;
  const inB = h.y0 + bar;
  const inT = h.y1 - bar;

  const sideW = 0.78;
  const jL0 = inL + sideW;
  const jL1 = jL0 + jamb;
  const jR1 = inR - sideW;
  const jR0 = jR1 - jamb;
  const doorMid = (jL1 + jR0) / 2;

  // Transom bar and two full-height door jamb posts
  solid(f, inL, inR, yTransom, yTransom + 0.055, -depth, -depth + 0.055, YELLOW);
  solid(f, jL0, jL1, inB, yTransom, -depth, -depth + 0.055, YELLOW);
  solid(f, jR0, jR1, inB, yTransom, -depth, -depth + 0.055, YELLOW);
  solid(f, jL0, jL1, yTransom + 0.055, inT, -depth, -depth + 0.045, YELLOW);
  solid(f, jR0, jR1, yTransom + 0.055, inT, -depth, -depth + 0.045, YELLOW);
  solid(f, doorMid - 0.02, doorMid + 0.02, yTransom + 0.055, inT, -depth, -depth + 0.042, YELLOW);

  // Top 4 transom glass panes (no opaque backing behind them)
  const trY0 = yTransom + 0.055;
  f.face(rect(inL, jL0, trY0, inT), [], -depth, GLASS);
  f.face(rect(jL1, jR0, trY0, inT), [], -depth, GLASS);
  f.face(rect(jR1, inR, trY0, inT), [], -depth, GLASS);

  // Left sidelight: full-height yellow panel on south entrance, half-height yellow panel + glass on north entrance
  if (tallLeftPanel) {
    solid(f, inL, jL0, inB, yTransom, -depth, -depth + 0.042, YELLOW);
  } else {
    solid(f, inL, jL0, inB, yPanelTop, -depth, -depth + 0.042, YELLOW);
    solid(f, inL, jL0, yPanelTop, yPanelTop + 0.04, -depth, -depth + 0.048, YELLOW);
    f.face(rect(inL, jL0, yPanelTop + 0.04, yTransom), [], -depth, GLASS);
  }

  // Right sidelight: lower yellow panel + upper glass pane (with small mail-slot plate on south entrance)
  solid(f, jR1, inR, inB, yPanelTop, -depth, -depth + 0.042, YELLOW);
  solid(f, jR1, inR, yPanelTop, yPanelTop + 0.04, -depth, -depth + 0.048, YELLOW);
  f.face(rect(jR1, inR, yPanelTop + 0.04, yTransom), [], -depth, GLASS);
  if (tallLeftPanel) {
    const sm = (jR1 + inR) / 2;
    solid(f, sm - 0.13, sm + 0.13, 0.56, 0.63, -depth + 0.042, -depth + 0.095, METAL);
  }

  // Two yellow glazed door leaves (`jL1..doorMid` and `doorMid..jR0`)
  const stile = 0.082;
  for (const [la, le, discSign] of [
    [jL1, doorMid - 0.008, -1],
    [doorMid + 0.008, jR0, 1],
  ] as const) {
    solid(f, la, la + stile, inB, yTransom, -depth, -depth + 0.045, YELLOW);
    solid(f, le - stile, le, inB, yTransom, -depth, -depth + 0.045, YELLOW);
    solid(f, la + stile, le - stile, inB, 0.34, -depth, -depth + 0.045, YELLOW);
    solid(f, la + stile, le - stile, 0.88, 1.06, -depth, -depth + 0.045, YELLOW);
    solid(f, la + stile, le - stile, yTransom - 0.12, yTransom, -depth, -depth + 0.045, YELLOW);
    f.face(rect(la + stile, le - stile, 0.34, 0.88), [], -depth, GLASS);
    f.face(rect(la + stile, le - stile, 1.06, yTransom - 0.12), [], -depth, GLASS);

    // Round yellow push-disc handle standing 5 cm proud of the door leaf
    const dt = doorMid + discSign * 0.105;
    regularDiscPrism(f, dt, 0.97, 0.082, 10, -depth + 0.045, -depth + 0.096, YELLOW);
  }
  solid(f, doorMid - 0.008, doorMid + 0.008, inB, yTransom, -depth, -depth + 0.042, DARK);

  // Concrete threshold slab plate
  solid(f, t0 - 0.04, t1 + 0.04, -0.12, 0.05, -0.35, 0.22, WHITE);
}

/** Closed `seg`-sided circular prism standing from `o0` to `o1` around `(tc, yc)`. */
function regularDiscPrism(f: Front, tc: number, yc: number, r: number, seg: number, o0: number, o1: number, c: Col) {
  const ring: P2[] = Array.from({length: seg}, (_, i) => {
    const a = (2 * Math.PI * i) / seg;
    return [tc + r * Math.cos(a), yc + r * Math.sin(a)];
  });
  f.prism(ring, o0, o1, c);
}

/** Disjoint `[x0, x1, y0, y1]` rectangles per glyph on a unit cell (`y = 0` baseline, `1` cap height, `0.68` x-height). */
const GLYPH_BOXES: Record<string, {w: number; bars: readonly [number, number, number, number][]}> = {
  B: {w: 0.66, bars: [[0, 0.22, 0, 1], [0.22, 0.84, 0.82, 1], [0.22, 0.80, 0.43, 0.59], [0.22, 0.86, 0, 0.18], [0.76, 0.98, 0.59, 0.82], [0.78, 1, 0.18, 0.43]]},
  E: {w: 0.60, bars: [[0, 0.23, 0, 1], [0.23, 1, 0.82, 1], [0.23, 0.86, 0.43, 0.60], [0.23, 1, 0, 0.18]]},
  d: {w: 0.58, bars: [[0.76, 1, 0, 1], [0.16, 0.76, 0.52, 0.68], [0.16, 0.76, 0, 0.16], [0, 0.22, 0.16, 0.52]]},
  e: {w: 0.56, bars: [[0, 0.22, 0.14, 0.54], [0.16, 0.86, 0.54, 0.68], [0.22, 1, 0.30, 0.43], [0.78, 1, 0.43, 0.54], [0.16, 0.94, 0, 0.14]]},
  r: {w: 0.40, bars: [[0, 0.34, 0, 0.68], [0.34, 1, 0.52, 0.68]]},
  s: {w: 0.52, bars: [[0.14, 0.96, 0.53, 0.68], [0, 0.24, 0.38, 0.53], [0.14, 0.86, 0.27, 0.40], [0.76, 1, 0.14, 0.27], [0.04, 0.86, 0, 0.15]]},
  c: {w: 0.52, bars: [[0, 0.24, 0.15, 0.53], [0.20, 0.96, 0.53, 0.68], [0.20, 0.96, 0, 0.15]]},
  h: {w: 0.58, bars: [[0, 0.23, 0, 1], [0.23, 0.84, 0.52, 0.68], [0.77, 1, 0, 0.52]]},
  o: {w: 0.58, bars: [[0, 0.23, 0.15, 0.53], [0.77, 1, 0.15, 0.53], [0.18, 0.82, 0.53, 0.68], [0.18, 0.82, 0, 0.15]]},
  l: {w: 0.22, bars: [[0.15, 0.85, 0, 1]]},
  i: {w: 0.22, bars: [[0.15, 0.85, 0, 0.68], [0.12, 0.88, 0.80, 0.98]]},
  a: {w: 0.56, bars: [[0.14, 0.84, 0.53, 0.68], [0.77, 1, 0, 0.53], [0.16, 0.77, 0.28, 0.41], [0, 0.22, 0.13, 0.28], [0.14, 0.77, 0, 0.14]]},
  '2': {w: 0.58, bars: [[0.06, 0.86, 0.82, 1], [0.76, 1, 0.54, 0.82], [0.14, 0.86, 0.41, 0.57], [0, 0.24, 0.18, 0.41], [0, 1, 0, 0.18]]},
};

/** Renders raised 5 cm thick stroke letters (`oBoard` to `oBoard + 0.05`) left-aligned at `tStart`, returning end `t`. */
function drawRaisedText(f: Front, text: string, tStart: number, yFoot: number, capH: number, oBoard: number, c: Col): number {
  let cursor = tStart;
  const o0 = oBoard - 0.01;
  const o1 = oBoard + 0.05;
  const gap = capH * 0.14;

  for (const ch of text) {
    if (ch === ' ') {
      cursor += capH * 0.32;
      continue;
    }
    if (ch === 'K') {
      const gw = capH * 0.64;
      solid(f, cursor, cursor + gw * 0.24, yFoot, yFoot + capH, o0, o1, c);
      f.prism(
        [
          [cursor + gw * 0.24, yFoot + capH * 0.44],
          [cursor + gw * 0.24, yFoot + capH * 0.62],
          [cursor + gw, yFoot + capH],
          [cursor + gw, yFoot + capH * 0.80],
        ],
        o0,
        o1,
        c,
      );
      f.prism(
        [
          [cursor + gw * 0.34, yFoot + capH * 0.52],
          [cursor + gw, yFoot + capH * 0.18],
          [cursor + gw, yFoot],
          [cursor + gw * 0.24, yFoot + capH * 0.40],
        ],
        o0,
        o1,
        c,
      );
      cursor += gw + gap;
      continue;
    }
    const g = GLYPH_BOXES[ch];
    if (!g) continue;
    const gw = capH * g.w;
    for (const [x0, x1, b0, b1] of g.bars) {
      solid(f, cursor + x0 * gw, cursor + x1 * gw, yFoot + b0 * capH, yFoot + b1 * capH, o0, o1, c);
    }
    cursor += gw + gap;
  }
  return cursor;
}

/** Small 7-petal green and yellow school flower rosette standing 5 cm proud of a white sign board. */
function drawFlowerMark(f: Front, tc: number, yc: number, r: number, oBoard: number) {
  const o0 = oBoard - 0.01;
  const o1 = oBoard + 0.05;
  const petals = 7;
  for (let i = 0; i < petals; i++) {
    const a = (2 * Math.PI * i) / petals;
    const da = 0.26;
    const rIn = r * 0.34;
    const p0: P2 = [tc + rIn * Math.cos(a), yc + rIn * Math.sin(a)];
    const p1: P2 = [tc + r * Math.cos(a - da), yc + r * Math.sin(a - da)];
    const p2: P2 = [tc + r * Math.cos(a + da), yc + r * Math.sin(a + da)];
    const col: Col = i === 1 || i === 2 ? YELLOW : GREEN;
    f.prism([p0, p1, p2], o0, o1, col);
  }
}

/** South entrance white sign board (`Bay 9`): flower mark + `"Bredeschool El Kadisia 2"` in yellow and green 5 cm strokes. */
function buildSouthSignBoard(upperF: Front, tU: number) {
  const oBoard = 0.08;
  solid(upperF, tU + 0.02, tU + BAY_CLEAR - 0.02, 3.26, 3.76, 0, oBoard, BOARD);
  solid(upperF, tU + 0.02, tU + BAY_CLEAR - 0.02, 3.26, 3.315, oBoard - 0.01, oBoard + 0.05, GREEN);

  drawFlowerMark(upperF, tU + 0.88, 3.55, 0.165, oBoard);
  let cur = drawRaisedText(upperF, 'Bredeschool ', tU + 1.15, 3.41, 0.25, oBoard, YELLOW);
  cur = drawRaisedText(upperF, 'El Kadisia ', cur, 3.41, 0.27, oBoard, GREEN);
  drawRaisedText(upperF, '2', cur, 3.41, 0.25, oBoard, YELLOW);
}

/** North entrance white sign board (`Bay 4`): flower mark + `"El Kadisia"` at left, round red mark + turquoise wedge at right. */
function buildNorthSignBoard(upperF: Front, tU: number) {
  const oBoard = 0.08;
  solid(upperF, tU + 0.02, tU + BAY_CLEAR - 0.02, 3.26, 3.76, 0, oBoard, BOARD);
  solid(upperF, tU + 0.02, tU + 2.45, 3.26, 3.315, oBoard - 0.01, oBoard + 0.05, GREEN);

  drawFlowerMark(upperF, tU + 0.42, 3.55, 0.155, oBoard);
  drawRaisedText(upperF, 'El Kadisia', tU + 0.68, 3.40, 0.23, oBoard, GREEN);

  // Round red Impuls disc and turquoise corner wedge at the right end (`rect/front-2-2024.jpg`)
  regularDiscPrism(upperF, tU + 5.48, 3.52, 0.2, 12, oBoard - 0.01, oBoard + 0.05, RED);
  upperF.prism(
    [
      [tU + 5.68, 3.74],
      [tU + 5.95, 3.34],
      [tU + 6.32, 3.74],
    ],
    oBoard - 0.01,
    oBoard + 0.05,
    TURQ,
  );
}

/**
 * Builds the south end (`isSouth = true`, `rect/south-end-2022.jpg`) or north end (`isSouth = false`, no photo):
 * recessed dark brown brick with relief header blocks, optional white picture board and flagpole on south end,
 * and recessed ground-floor 10x3 yellow window band between turquoise corner jambs.
 */
function buildEndWall(b: BuildingTools, isSouth: boolean) {
  // Upper recessed brick wall (`v = 1.65..10.80`, recessed 8 cm inside `u = 61.74` / `-30.70`)
  const uBrick = isSouth ? U_SOUTH - 0.08 : U_NORTH + 0.08;
  const upperEnd = isSouth
    ? new Front(b, P(uBrick, END_POST_V), P(uBrick, V_YARD - END_POST_V))
    : new Front(b, P(uBrick, V_YARD - END_POST_V), P(uBrick, END_POST_V));

  closedWall(upperEnd, rect(0, upperEnd.len, Y_BEAM_TOP, Y_END_BEAM), [], BRICK, 0.15, 0.35);

  // Staggered protruding brick relief blocks (`o = 0..0.055`, skipping the picture board zone on the south end)
  const rows = [3.75, 4.85, 5.95, 7.05, 8.15, 9.25, 10.15];
  rows.forEach((y, rIdx) => {
    const start = rIdx % 2 === 0 ? 0.65 : 1.60;
    for (let t = start; t < upperEnd.len - 0.55; t += 1.90) {
      const worldV = isSouth ? END_POST_V + t : V_YARD - END_POST_V - t;
      if (isSouth && worldV > 2.35 && worldV < 5.70 && y > 6.70 && y < 9.95) continue;
      solid(upperEnd, t - 0.09, t + 0.09, y - 0.07, y + 0.07, 0, 0.055, BRICK);
    }
  });

  if (isSouth) {
    // Outer south-end plane (`u = 61.74`, `t = v`) for the picture board and corner flagpole
    const southOuter = new Front(b, P(U_SOUTH, V_STREET), P(U_SOUTH, V_YARD));

    // Square white picture board (`t = 2.60..5.45, y = 6.95..9.72`) in a thin dark frame standing proud of the brick (`o = -0.08`)
    closedFrameRect(southOuter, 2.60, 5.45, 6.95, 9.72, 0.13, -0.08, 0.04, DARK);
    solid(southOuter, 2.73, 5.32, 7.08, 9.59, -0.08, 0.02, WHITE);

    // White flagpole (`y = 7.90..16.40`) on its white wall console bracket (`t = 0.58`) at the street corner
    solid(southOuter, 0.31, 0.85, 7.78, 7.90, -0.22, 0.34, WHITE);
    solid(southOuter, 0.32, 0.84, 10.20, 10.32, -0.24, 0.28, WHITE);
    southOuter.column(0.58, 0.24, 7.90, 16.38, 0.046, WHITE, 8);
    solid(southOuter, 0.52, 0.64, 16.38, 16.44, 0.18, 0.30, WHITE);
  }

  // Ground-floor recessed wall (`u = 61.39` or `-30.35`, `v = 1.05..11.40`, `len = 10.35 m`)
  const uGfEnd = isSouth ? U_SOUTH - 0.35 : U_NORTH + 0.35;
  const gfEnd = isSouth
    ? new Front(b, P(uGfEnd, V_GF), P(uGfEnd, V_YARD_GF))
    : new Front(b, P(uGfEnd, V_YARD_GF), P(uGfEnd, V_GF));

  const endWin = opening(0.35, gfEnd.len - 0.35, Y_PLINTH, Y_GF_HEAD); // 9.65 m wide (v = 1.40..11.05)
  closedWall(gfEnd, rect(0, gfEnd.len, FOOT, Y_BEAM_BOT), [endWin], BRICK, 0.15, 0.35);
  glazeSplitBand(gfEnd, endWin, 5, 5, [0.33, 0.67]);

  // Pale turquoise 0.35 m corner jamb pilasters flanking the 10-light ground-floor window
  solid(gfEnd, 0.00, 0.35, FOOT, Y_BEAM_BOT, 0, 0.055, TURQ);
  solid(gfEnd, gfEnd.len - 0.35, gfEnd.len, FOOT, Y_BEAM_BOT, 0, 0.055, TURQ);
}

/**
 * Main block yard side (east, no photo): simplified street rhythm on the three exposed south bays
 * (`u = 61.18..38.72`) and three exposed north bays (`u = -7.70..-30.14`), plus brick steps over the stairwell roofs.
 */
function buildYardMainWalls(b: BuildingTools) {
  buildYardThreeBayStretch(b, U_SOUTH - END_POST_U, U_ADD_S1, U_SOUTH - 0.70, U_ADD_S1, true);
  buildYardThreeBayStretch(b, U_ADD_N0, U_NORTH + END_POST_U, U_ADD_N0, U_NORTH + 0.70, false);

  // Upper brick step walls at `v = 12.10..12.45` closing the main block above the two lower stairwell addition roofs
  planBox(b, U_ADD_M1, U_ADD_S1, V_YARD_UPPER, V_YARD, 9.28, Y_ROOF_BEAM, BRICK);
  planBox(b, U_ADD_N0, U_ADD_M0, V_YARD_UPPER, V_YARD, 9.38, Y_ROOF_BEAM, BRICK);
}

/** One 3-bay exposed yard stretch (`v = 12.10` upper, `v = 11.40` ground floor) with turquoise posts/legs and 6x2 yellow windows. */
function buildYardThreeBayStretch(
  b: BuildingTools,
  uUpHigh: number,
  uUpLow: number,
  uGfHigh: number,
  uGfLow: number,
  isSouthStretch: boolean,
) {
  const upF = new Front(b, P(uUpHigh, V_YARD_UPPER), P(uUpLow, V_YARD_UPPER));
  const gfF = new Front(b, P(uGfHigh, V_YARD_GF), P(uGfLow, V_YARD_GF));

  const nBays = 3;
  const baySpan = (upF.len - (nBays - 1) * BAY_POST_W) / nBays;
  const pitch = baySpan + BAY_POST_W;
  const gfShift = uUpHigh - uGfHigh;

  const upHoles: Hole[] = [];
  const gfHoles: Hole[] = [];
  for (let i = 0; i < nBays; i++) {
    const t0 = i * pitch;
    upHoles.push(
      opening(t0 + 0.14, t0 + baySpan - 0.14, Y_W1_SILL, Y_W1_HEAD),
      opening(t0 + 0.14, t0 + baySpan - 0.14, Y_W2_SILL, Y_W2_HEAD),
    );
    const g0 = t0 - gfShift;
    gfHoles.push(opening(g0 + 0.6, g0 + baySpan - 0.6, 0.95, Y_GF_HEAD));
  }

  closedWall(upF, rect(0, upF.len, Y_BEAM_TOP, Y_ROOF_BEAM), upHoles, BRICK, 0.15, 0.35);
  closedWall(gfF, rect(0, gfF.len, FOOT, Y_BEAM_BOT), gfHoles, BRICK, 0.15, 0.35);

  for (let i = 1; i < nBays; i++) {
    const p0 = i * pitch - BAY_POST_W;
    solid(upF, p0, p0 + BAY_POST_W, Y_BEAM_TOP, Y_ROOF_BEAM, 0, 0.31, TURQ);
    buildSlantingLeg(b, uUpHigh - (p0 + BAY_POST_W / 2), false);
  }
  buildSlantingLeg(b, isSouthStretch ? U_SOUTH - 0.36 : U_NORTH + 0.36, false);

  for (let i = 0; i < nBays; i++) {
    const t0 = i * pitch;
    glazeSplitBand(upF, upHoles[2 * i], 3, 3, [0.35]);
    glazeSplitBand(upF, upHoles[2 * i + 1], 3, 3, [0.35]);
    solid(upF, t0 + 0.02, t0 + baySpan - 0.02, Y_W1_HEAD, Y_PELMET1_TOP, 0, 0.12, YELLOW);
    solid(upF, t0 + 0.02, t0 + baySpan - 0.02, Y_PELMET1_TOP, Y_STRIP_TOP, 0, 0.10, WHITE);
    solid(upF, t0 + 0.02, t0 + baySpan - 0.02, Y_W2_HEAD, Y_PELMET2_TOP, 0, 0.12, YELLOW);
    glazeSplitBand(gfF, gfHoles[i], 3, 3, [0.45]);
  }
}

/** Simple recessed yard door (a yellow leaf with a glass light above, "no photo") for the two stairwell wings. */
function glazeYardDoor(f: Front, h: Hole) {
  const depth = 0.15;
  const bar = 0.075;
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  solid(f, t0, t0 + bar, h.y0, h.y1, -depth, -depth + 0.055, YELLOW);
  solid(f, t1 - bar, t1, h.y0, h.y1, -depth, -depth + 0.055, YELLOW);
  solid(f, t0 + bar, t1 - bar, h.y1 - bar, h.y1, -depth, -depth + 0.055, YELLOW);

  const inL = t0 + bar;
  const inR = t1 - bar;
  solid(f, inL, inR, h.y0, 1.15, -depth, -depth + 0.042, YELLOW);
  solid(f, inL, inL + 0.08, 1.15, h.y1 - bar, -depth, -depth + 0.042, YELLOW);
  solid(f, inR - 0.08, inR, 1.15, h.y1 - bar, -depth, -depth + 0.042, YELLOW);
  solid(f, inL + 0.08, inR - 0.08, h.y1 - bar - 0.08, h.y1 - bar, -depth, -depth + 0.042, YELLOW);
  f.face(rect(inL + 0.08, inR - 0.08, 1.15, h.y1 - bar - 0.08), [], -depth, GLASS);
  solid(f, t0 - 0.04, t1 + 0.04, -0.12, h.y0 + 0.05, -0.35, 0.20, WHITE);
}

/**
 * Builds the three rear yard additions (north stairwell `y = 9.55`, middle 4-bay wing `y = 10.75`,
 * south stairwell `y = 9.45`; all "no photo"): plain dark brown brick, white copings, and sparse yellow windows.
 */
function buildRearAdditions(b: BuildingTools) {
  // 1. Middle 4-bay rear addition (`u = 0.32..30.70, v = 12.45..16.41, y = 10.75`)
  const midEast = new Front(b, P(U_ADD_M1, V_ADD_MID), P(U_ADD_M0, V_ADD_MID));
  const midCols = [2.4, 6.1, 9.9, 13.6, 17.3, 21.0, 24.7, 28.1];
  const midRows: readonly [number, number][] = [[0.80, 2.35], [3.95, 5.80], [7.25, 9.10]];
  const midHoles: Hole[] = midRows.flatMap(([y0, y1]) => midCols.map(t => ({t, w: 1.60, y0, y1})));
  closedWall(midEast, rect(0, midEast.len, FOOT, 10.60), midHoles, BRICK, 0.15, 0.35);
  for (const h of midHoles) glazeSplitBand(midEast, h, 2, 0, [0.50]);
  planBox(b, U_ADD_M0 - 0.06, U_ADD_M1 + 0.06, V_ADD_MID - 0.46, V_ADD_MID + 0.06, 10.60, Y_TOP, WHITE);

  // Upper step returns of middle addition above south (`y = 9.28`) and north (`y = 9.38`) stairwell roofs
  planBox(b, U_ADD_M1 - 0.35, U_ADD_M1, V_YARD, V_ADD_MID - 0.35, 9.28, 10.60, BRICK);
  planBox(b, U_ADD_M0, U_ADD_M0 + 0.35, V_YARD, V_ADD_MID - 0.35, 9.38, 10.60, BRICK);
  planBox(b, U_ADD_M1 - 0.46, U_ADD_M1 + 0.06, V_YARD, V_ADD_MID - 0.46, 10.60, Y_TOP, WHITE);
  planBox(b, U_ADD_M0 - 0.06, U_ADD_M0 + 0.46, V_YARD, V_ADD_MID - 0.46, 10.60, Y_TOP, WHITE);

  // 2. South stairwell addition (`u = 30.70..38.72, v = 12.45..17.19, y = 9.45`)
  buildStairwellAddition(b, U_ADD_M1, U_ADD_S1, 9.45, true);

  // 3. North stairwell addition (`u = -7.70..0.32, v = 12.45..17.19, y = 9.55`)
  buildStairwellAddition(b, U_ADD_N0, U_ADD_M0, 9.55, false);
}

/** Builds one projecting rear stairwell wing (`v = 12.45..17.19`), butt-jointing cleanly into the main block and middle wing. */
function buildStairwellAddition(b: BuildingTools, u0: number, u1: number, yTop: number, isSouth: boolean) {
  const yWallTop = yTop - 0.15;

  // East wall (`v = 17.19`, `len = 8.02 m`)
  const east = new Front(b, P(u1, V_ADD_STAIR), P(u0, V_ADD_STAIR));
  const door = opening(3.51, 4.51, 0.02, 2.22);
  const eastWins: Hole[] = [
    {t: 1.85, w: 1.45, y0: 0.85, y1: 2.30},
    {t: 6.17, w: 1.45, y0: 0.85, y1: 2.30},
    {t: 1.85, w: 1.45, y0: 3.85, y1: 5.45},
    {t: 6.17, w: 1.45, y0: 3.85, y1: 5.45},
    {t: 1.85, w: 1.45, y0: 6.80, y1: 8.40},
    {t: 6.17, w: 1.45, y0: 6.80, y1: 8.40},
  ];
  closedWall(east, rect(0, east.len, FOOT, yWallTop), [door, ...eastWins], BRICK, 0.15, 0.35);
  glazeYardDoor(east, door);
  for (const h of eastWins) glazeSplitBand(east, h, 2, 0, [0.50]);
  planBox(b, u0 - 0.06, u1 + 0.06, V_ADD_STAIR - 0.46, V_ADD_STAIR + 0.06, yWallTop, yTop, WHITE);

  // Outer flank wall (`u = 38.72` facing south, or `u = -7.70` facing north, `v = 12.45..16.84`, `len = 4.39 m`)
  const flank = isSouth
    ? new Front(b, P(u1, V_YARD), P(u1, V_ADD_STAIR - 0.35))
    : new Front(b, P(u0, V_ADD_STAIR - 0.35), P(u0, V_YARD));
  const flankWins: Hole[] = [
    {t: 2.20, w: 1.35, y0: 0.85, y1: 2.30},
    {t: 2.20, w: 1.35, y0: 3.85, y1: 5.45},
    {t: 2.20, w: 1.35, y0: 6.80, y1: 8.40},
  ];
  closedWall(flank, rect(0, flank.len, FOOT, yWallTop), flankWins, BRICK, 0.15, 0.35);
  for (const h of flankWins) glazeSplitBand(flank, h, 2, 0, [0.50]);

  // Cheek pieces closing the `1.05 m` ground-floor and `0.35 m` upper yard recesses, plus butt-jointed white roof copings
  if (isSouth) {
    planBox(b, u1 - 0.35, u1, V_YARD_GF, V_YARD, FOOT, Y_BEAM_BOT, BRICK);
    planBox(b, u1 - 0.35, u1, V_YARD_UPPER, V_YARD, Y_BEAM_TOP, yTop - 0.17, BRICK);
    planBox(b, u0, u0 + 0.35, V_ADD_MID, V_ADD_STAIR - 0.35, FOOT, yWallTop, BRICK);
    planBox(b, u1 - 0.46, u1 + 0.06, V_YARD, V_ADD_STAIR - 0.46, yWallTop, yTop, WHITE);
    planBox(b, u0 - 0.06, u0 + 0.46, V_ADD_MID, V_ADD_STAIR - 0.46, yWallTop, yTop, WHITE);
  } else {
    planBox(b, u0, u0 + 0.35, V_YARD_GF, V_YARD, FOOT, Y_BEAM_BOT, BRICK);
    planBox(b, u0, u0 + 0.35, V_YARD_UPPER, V_YARD, Y_BEAM_TOP, yTop - 0.17, BRICK);
    planBox(b, u1 - 0.35, u1, V_ADD_MID, V_ADD_STAIR - 0.35, FOOT, yWallTop, BRICK);
    planBox(b, u0 - 0.06, u0 + 0.46, V_YARD, V_ADD_STAIR - 0.46, yWallTop, yTop, WHITE);
    planBox(b, u1 - 0.46, u1 + 0.06, V_ADD_MID, V_ADD_STAIR - 0.46, yWallTop, yTop, WHITE);
  }
}

/** Closed `slate` flat roof slabs (5 cm inside outer walls), raised gully parapet strip, and 7 `copper` HVAC boxes. */
function buildRoofsAndPlant(b: BuildingTools) {
  // Flat roof slabs ending 5 cm inside every outer wall face and 17 cm below parapet copings
  planBox(b, U_NORTH + 0.2, U_SOUTH - 0.2, V_STREET + 0.05, V_YARD - 0.05, 10.42, Y_ROOF_SLAB, ROOF);
  planBox(b, U_ADD_M0 + 0.05, U_ADD_M1 - 0.05, V_YARD - 0.05, V_ADD_MID - 0.05, 10.42, Y_ROOF_SLAB, ROOF);
  planBox(b, U_ADD_M1 + 0.05, U_ADD_S1 - 0.05, V_YARD - 0.10, V_ADD_STAIR - 0.05, 9.12, 9.28, ROOF);
  planBox(b, U_ADD_N0 + 0.05, U_ADD_M0 - 0.05, V_YARD - 0.10, V_ADD_STAIR - 0.05, 9.22, 9.38, ROOF);

  // Low long raised gully parapet strip (`v = 3.00..3.60, y = 11.30`, `FACTS.md` and `aerial-north-up.jpg`)
  planBox(b, -27.50, 58.50, 3.00, 3.60, Y_ROOF_SLAB, 11.30, WHITE);

  // Seven grey metal HVAC air boxes (`copper`, ~1.4 m high at `v = 6.95..8.55`, one per ~13.5 m)
  for (const u of [-25.5, -12.0, 1.5, 15.0, 28.5, 42.0, 55.5]) {
    planBox(b, u - 1.85, u + 1.85, 6.95, 8.55, Y_ROOF_SLAB, 12.00, METAL);
  }

  // Narrow ventilation duct along the middle rear addition roof (`aerial-north-up.jpg` and laser survey `y = 11.3`)
  planBox(b, 3.00, 28.00, 13.65, 14.45, Y_ROOF_SLAB, 11.28, METAL);
}
