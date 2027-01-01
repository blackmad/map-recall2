/**
 * Rode Kruisstraat 8, Amsterdam-Noord: school gym hall of 1978 (BAG pand 0363100012142124).
 *
 * Plan frame `P(u, v)` (`rode-kruisstraat-8-frame.ts`): `u` runs 0..28.87 m from the west end to the east end wall
 * along the south-west front; `v` runs 0..18.40 m from the low front wall back to the north-east rear of the hall.
 * Street level at the front is `y = 0`; the grass falls away towards the east end wall, so all grounded walls run
 * down to `y = -2.0`.
 *
 * What was read per wall and roof, and from which photo:
 *
 * 1. Low front wall, west stretch (`v = 0.00, u = -0.03..14.30`, top of coping `y = 3.16`), and 1.34 m east-facing
 *    step return (`u = 14.30, v = 0.00..1.34`), read from `rect/front.jpg`, `rect/front-2025.jpg` and
 *    `photos/front-far.jpg`:
 *    - Red-brick wall (`brick`) capped by a continuous pale metal coping (`stone`, `y = 3.05..3.16`, 5.5 cm proud).
 *    - Single white service door `u = 12.13..13.15` (`1.02 m` wide, matching BAG vertex `12.13`), `y = 0.00..2.12`,
 *      cut into the brick with a white frame, stone threshold step, left lever handle, and rectangular zinc louvred
 *      ventilation grille near the foot of the leaf (`u = 12.43..12.85, y = 0.16..0.56`). Graffiti omitted.
 *    - Three vertical zinc rainwater pipes (`copper`): near the west corner at `u = 0.35`, mid-wall behind the twin
 *      tree trunk at `u = 7.18`, and right of the door at `u = 13.78` (`0.52 m` before the `u = 14.30` step).
 *
 * 2. Low front wall, east setback stretch (`v = 1.34, u = 14.30..23.36`, top of coping `y = 3.16`), read from
 *    `rect/front.jpg`, `rect/front-2025.jpg` and `photos/front-far.jpg` (corrected for the 1.34 m setback behind the
 *    `v = 0` plane):
 *    - Red-brick wall with pale metal coping (`stone`, `y = 3.05..3.16`).
 *    - Double white flush technical doors `u = 14.77..16.67` (`1.90 m` wide, `y = 0.00..2.08`) in a white outer frame
 *      with centre meeting stile and stone threshold step.
 *    - Vertical zinc rainwater pipe (`copper`) near the east corner at `u = 23.02`.
 *
 * 3. Low east return wall (`u = 23.36, v = 1.34..5.38`, top of coping `y = 3.16`): no photo — plain red-brick wall
 *    meeting the hall front wall, topped by pale metal coping.
 *
 * 4. Hall south-west front wall (`v = 5.38, u = 7.57..28.45`), framed by the two 0.42 m proud pale grey-brick end
 *    piers (`u = 7.15..7.57` and `u = 28.45..28.87`, projecting out to `v = 4.99`, top `y = 6.46`), plus the square
 *    red-brick chimney (`u = 12.32..13.28, v = 4.42..5.38`), read from `rect/front.jpg`, `rect/front-2025.jpg`,
 *    `photos/front-far.jpg` and `aerial-north-up.jpg` (proportions read off the photos, true positions from BAG/AHN):
 *    - Six structural 3.48 m bays across the 20.88 m span, divided by five 0.28 m wide white posts (`u = 11.05,
 *      14.53, 18.01, 21.49, 24.97`). High window band `y = 4.00..5.21` over a continuous pale sill (`y = 3.92..4.00`):
 *      Bays 1, 3, 4, 5 and 6 hold two landscape lights (`2x1`) with inner casement sash frames and a 3 cm deep central
 *      mullion touching the glass; Bay 2 is split cleanly on either side of the chimney into two single lights
 *      (`u = 11.19..12.24` and `u = 13.36..14.39`, zero opening behind the chimney).
 *    - Below the window band: red brick above the low roof for `u = 7.57..23.36`, full-height red brick down to the
 *      grass for `u = 23.36..26.85`, and a 1.60 m column of four stacked white panels (`u = 26.85..28.45`, joints at
 *      `y = 1.00, 2.00, 3.00`) next to the east pale brick end wall, aligned with the mullion of Bay 6 above.
 *    - Deep dark green panelled roof edge (`green`, `y = 5.25..6.48`, projecting 0.355 m from `v = 5.38`) in ~2.41 m
 *      panels (`u` joints at `9.53, 11.94` left of the chimney and `14.35, 16.76, 19.17, 21.58, 23.99, 26.40` right
 *      of the chimney), plus two short zinc drainpipes at `u = 14.62` and `u = 21.58` onto the low roof.
 *    - Square red-brick chimney (`0.96 x 0.96 m`, `y = 3.11..7.36`) standing just before the hall wall, with base
 *      zinc flashing, overhanging metal cap (`y = 7.36..7.43`) and two round metal flue terminals (`top y = 7.69`).
 *
 * 5. Hall east end wall (`u = 28.87, v = 4.99..18.40`, `0.42 m` thick pale brick slab `u = 28.45..28.87`, top
 *    `y = 6.46`), read from `rect/east.jpg` and `photos/north-2025.jpg`:
 *    - Plain pale brick (`greyBrick`) with pale metal coping (`stone`, `y = 6.40..6.46`) and one full-height vertical
 *      zinc rainwater pipe (`copper`) near the south-east corner at `v = 5.47` (`t = 0.48`). Graffiti omitted.
 *
 * 6. Hall north-east rear wall (`v = 18.00, u = 28.45..7.57`), framed by the two 0.40 m proud pale brick end piers
 *    (`v = 18.00..18.40`), read from `rect/north.jpg`, `rect/north-2024.jpg`, `photos/north.jpg`,
 *    `photos/north-2025.jpg` and `photos/north-east.jpg`:
 *    - Six equal 3.48 m structural bays (`12` landscape lights `y = 4.00..5.21`, `2x1` per bay) separated by five
 *      0.28 m wide white structural posts (`u = 24.97, 21.49, 18.01, 14.53, 11.05`) over a continuous pale sill.
 *    - Four-panel stacked white cladding columns (`1.60 m` wide, ground to `y = 3.92`, joints at `y = 1.00, 2.00,
 *      3.00`) at both ends (`u = 26.85..28.45` and `u = 7.57..9.17`) aligned with the outer window mullions, with
 *      red brick (`brick`) between them (`u = 9.17..26.85`). Graffiti omitted.
 *    - Deep dark green panelled roof edge (`green`, `y = 5.25..6.48`, projecting 0.355 m) in nine panels (`u` joints
 *      at `26.40, 23.99, 21.58, 19.17, 16.76, 14.35, 11.94, 9.53`).
 *
 * 7. Low north-east rear wall (`v = 15.67, u = 7.15..-0.03`, top of coping `y = 3.16`), read from `rect/north.jpg`,
 *    `rect/north-2024.jpg`, `photos/north.jpg` and `photos/north-east.jpg`:
 *    - Plain red-brick wall (`brick`) with pale metal coping (`stone`) and a vertical zinc rainwater pipe near the
 *      north-west corner at `u = 0.35`. Graffiti omitted.
 *
 * 8. Low west walls (`u = -0.03` on `v = 0.00..5.29` and `v = 10.46..15.67`, stepping out to `u = -0.95` on the
 *    middle third `v = 5.29..10.46` per `FACTS.md` and `aerial-north-up.jpg`): no photo — plain red-brick walls with
 *    pale metal coping and no openings.
 *
 * 9. Hall west end wall (`u = 7.15..7.57, v = 4.99..18.40`, `0.42 m` pale brick slab): narrow north and south pier
 *    ends read from `rect/north.jpg` and `rect/front.jpg`; outer west face above the low roof and along
 *    `v = 15.67..18.40`: no photo — plain pale brick (`greyBrick`) with pale metal coping (`stone`, `y = 6.40..6.46`).
 *
 * 10. Flat roofs (`slate`), read from `aerial-north-up.jpg` and `FACTS.md` laser heights:
 *     - Hall flat roof (`y = 6.22..6.38`) with three circular skylight domes along `v = 11.69` (`u = 12.80, 18.01,
 *       23.23`) and a small zinc roof vent (`u = 20.60, v = 9.20`).
 *     - Low flat roof (`y = 2.98..3.11`) with five square curb skylights (`u = 2.40..3.45` and `4.95..6.00` at
 *       `v = 12.90..13.95`; `u = 4.75..5.75`, `8.15..9.15` and `11.45..12.45` at `v = 1.65..2.65`) and four small
 *       round zinc vents (`u = 4.20` at `v = 11.00, 9.80, 7.60`; `u = 10.30, v = 2.30`).
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, opening, outline, rect, type Col, type Hole, type P2} from './masonry-front-kit';
import {P} from './rode-kruisstraat-8-frame';
import {slabWall, solid} from './shell-front-kit';

type P3 = [number, number, number];

// Allowed palette names from FACTS.md only
const BRICK: Col = 'brick';
const PALE_BRICK: Col = 'greyBrick';
const FASCIA_GREEN: Col = 'green';
const WHITE: Col = 'white';
const COPING: Col = 'stone';
const ROOF_SLATE: Col = 'slate';
const ZINC: Col = 'copper';
const DARK: Col = 'dark';
const GLASS: Col = 'glass';

const FOOT = -2.0;
const WALL_THK = 0.35;

/** Openings are cut 6 mm deeper than their glass so frame and glass stay separate parts and do not weld to the wall. */
const REVEAL_BEHIND_GLASS = 0.006;
const WIN_DEPTH = 0.16;
const DOOR_DEPTH = 0.14;

// Plan coordinates in metres (u along south-west front, v from front to north-east rear)
const U_W_OUT = -0.95;
const U_W0 = -0.03;
const U_HALL_W0 = 7.15;
const U_HALL_W1 = 7.57;
const U_STEP = 14.30;
const U_LOW_E = 23.36;
const U_HALL_E0 = 28.45;
const U_HALL_E1 = 28.87;

const V_F0 = 0.00;
const V_F1 = 1.34;
const V_PIER_F = 4.99;
const V_W1 = 5.29;
const V_HALL_F = 5.38;
const V_W2 = 10.46;
const V_LOW_N = 15.67;
const V_HALL_N = 18.00;
const V_PIER_N = 18.40;

// Vertical levels in metres
const Y_LOW_WALL = 3.05;
const Y_LOW_ROOF0 = 2.98;
const Y_LOW_ROOF1 = 3.11;
const Y_LOW_COPING = 3.16;

const Y_SILL0 = 3.92;
const Y_WIN0 = 4.00;
const Y_WIN1 = 5.21;
const Y_FASCIA0 = 5.25;
const Y_HALL_ROOF0 = 6.22;
const Y_HALL_ROOF1 = 6.38;
const Y_PIER_TOP = 6.40;
const Y_PIER_COPING = 6.46;
const Y_FASCIA1 = 6.48;

// Structural bay centres and fascia panel joints along the hall (u = 7.57..28.45, 6 bays of 3.48 m)
const HALL_SPAN = U_HALL_E0 - U_HALL_W1; // 20.88
const POST_HALF = 0.14; // 0.28 m wide structural posts
const HALL_POST_US = [11.05, 14.53, 18.01, 21.49, 24.97] as const;
const FASCIA_JOINT_US = [9.53, 11.94, 14.35, 16.76, 19.17, 21.58, 23.99, 26.40] as const;

const CHIM_U0 = 12.32;
const CHIM_U1 = 13.28;

export function buildRodeKruisstraat8(b: BuildingTools) {
  buildHallEndWalls(b);
  buildHallRearWall(b);
  buildHallFrontWall(b);
  buildChimney(b);
  buildLowWingWalls(b);
  buildLowWingCoping(b);
  buildRoofsAndSkylights(b);
}

/** Closed cylinder or frustum (with top and bottom caps so zero open boundary loops remain). */
function closedCylinder(
  f: Front,
  t: number,
  o: number,
  y0: number,
  y1: number,
  rBottom: number,
  c: Col,
  seg = 12,
  rTop = rBottom,
) {
  f.put(new T.CylinderGeometry(rTop, rBottom, y1 - y0, seg, 1, false).translate(t, (y0 + y1) / 2, o), c);
}

/** Watertight horizontal prism over a native [x, z] ground ring in outward-Front order. */
function closedHorizontalSlab(b: BuildingTools, ring: P2[], y0: number, y1: number, c: Col) {
  const shapePts = ring.map(p => new T.Vector2(p[0], p[1]));
  const tris2d = T.ShapeUtils.triangulateShape(shapePts, []);
  const pos: number[] = [];
  const pushTri = (a: P3, d: P3, e: P3) => pos.push(...a, ...d, ...e);

  for (const [ia, ib, ic] of tris2d) {
    const p = ring[ia];
    const q = ring[ib];
    const r = ring[ic];
    const up = (q[1] - p[1]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[1] - p[1]) >= 0;
    const [u, v, w] = up ? [p, q, r] : [p, r, q];
    pushTri([u[0], y1, u[1]], [v[0], y1, v[1]], [w[0], y1, w[1]]);
    pushTri([u[0], y0, u[1]], [w[0], y0, w[1]], [v[0], y0, v[1]]);
  }
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i];
    const q = ring[(i + 1) % ring.length];
    const p0: P3 = [p[0], y0, p[1]];
    const q0: P3 = [q[0], y0, q[1]];
    const q1: P3 = [q[0], y1, q[1]];
    const p1: P3 = [p[0], y1, p[1]];
    pushTri(p0, q0, q1);
    pushTri(p0, q1, p1);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  b.add(g, c);
}

/** Four butt-jointed 6-sided frame bars inside `[t0..t1, y0..y1]` from `z0` to `z1` (shallower in z than `bar`). */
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

/**
 * Glazes one hall window bay (`2x1` lights divided at `splitT`, or `1x1` beside the chimney when `splitT === null`).
 * Outer frame is shallower than wide (`0.052 < 0.064`); central mullion and inner sash bars are `<= 3 cm` deep and
 * touch the glass at `-WIN_DEPTH`.
 */
function glazeHallBay(f: Front, h: Hole, splitT: number | null) {
  const outerBar = 0.064;
  const outerDepth = 0.052;
  const mulHalf = 0.038; // 0.076 m wide central mullion
  const barDepth = 0.030; // 3 cm deep, touching the glass
  const sashBar = 0.038;
  const sashDepth = 0.032; // < 0.038 m wide, touching the glass

  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  const zGlass = -WIN_DEPTH;

  f.face(outline(h), [], zGlass, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, outerBar, zGlass, zGlass + outerDepth, WHITE);

  const inL = t0 + outerBar;
  const inR = t1 - outerBar;
  const inB = h.y0 + outerBar;
  const inT = h.y1 - outerBar;

  if (splitT !== null) {
    solid(f, splitT - mulHalf, splitT + mulHalf, inB, inT, zGlass, zGlass + barDepth, WHITE);
    closedFrameRect(f, inL, splitT - mulHalf, inB, inT, sashBar, zGlass, zGlass + sashDepth, WHITE);
    closedFrameRect(f, splitT + mulHalf, inR, inB, inT, sashBar, zGlass, zGlass + sashDepth, WHITE);
  } else {
    closedFrameRect(f, inL, inR, inB, inT, sashBar, zGlass, zGlass + sashDepth, WHITE);
  }
}

/**
 * Column of four stacked white spandrel panels from ground (`y = -0.55`) up to the window sill (`y = 3.92`) next to a
 * pale brick end wall (`photos/north-2025.jpg`, `rect/north.jpg`, `rect/front.jpg`), with >= 5 cm layer steps.
 */
function buildWhitePanelColumn(f: Front, t0: number, t1: number, stileOnRight: boolean) {
  const backOut = 0.052;
  const panelOut = 0.105;
  const stileW = 0.065;
  const pt0 = stileOnRight ? t0 : t0 + stileW;
  const pt1 = stileOnRight ? t1 - stileW : t1;

  // Four white panels standing on the brick, with a shallower pale strip in each joint between them
  const bands: [number, number][] = [
    [-0.50, 0.96],
    [1.01, 1.96],
    [2.01, 2.96],
    [3.01, 3.90],
  ];
  bands.forEach(([y0, y1], i) => {
    solid(f, pt0, pt1, y0, y1, 0, panelOut, WHITE);
    if (i > 0) solid(f, pt0, pt1, bands[i - 1][1], y0, 0, backOut, COPING);
  });
  const st0 = stileOnRight ? t1 - stileW : t0;
  solid(f, st0, st0 + stileW, -0.55, Y_SILL0, 0, panelOut + 0.008, WHITE);
}

/**
 * Deep dark green panelled roof edge (`y = 5.25..6.48`) projecting 0.355 m out from a hall long wall.
 * Each ~2.4 m panel stands 5.5 cm proud of the recessed green fascia beam (`o = 0.30..0.355`) with 3.6 cm joints.
 */
function buildGreenFasciaSpan(f: Front, t0: number, t1: number, joints: readonly number[]) {
  solid(f, t0, t1, Y_FASCIA0, 6.44, -WALL_THK, 0.30, FASCIA_GREEN);
  const cuts = [t0, ...joints.filter(t => t > t0 + 0.08 && t < t1 - 0.08), t1];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const p0 = i === 0 ? cuts[i] : cuts[i] + 0.018;
    const p1 = i + 2 === cuts.length ? cuts[i + 1] : cuts[i + 1] - 0.018;
    solid(f, p0, p1, Y_FASCIA0, Y_FASCIA1, 0.30, 0.355, FASCIA_GREEN);
  }
}

/** Vertical zinc rainwater pipe (`copper`) with wall brackets and top outlet elbow. */
function zincDownpipe(
  f: Front,
  t: number,
  y0: number,
  y1: number,
  opts: {r?: number; o?: number; topReturn?: boolean} = {},
) {
  const {r = 0.045, o = 0.065, topReturn = true} = opts;
  closedCylinder(f, t, o, y0, y1, r, ZINC, 12);
  const n = Math.max(2, Math.round((y1 - y0) / 1.35));
  for (let i = 0; i <= n; i++) {
    const y = y0 + 0.32 + ((y1 - y0 - 0.64) * i) / n;
    solid(f, t - 0.034, t + 0.034, y - 0.022, y + 0.022, 0, o + r + 0.008, ZINC);
  }
  if (topReturn) {
    solid(f, t - 0.04, t + 0.04, y1 - 0.08, y1, 0, o + r, ZINC);
  }
}

/**
 * The two 0.42 m thick pale grey-brick hall end walls (`u = 7.15..7.57` and `u = 28.45..28.87`, `v = 4.99..18.40`),
 * standing ~0.40 m proud of both long walls, each closed with its pale metal coping (`y = 6.40..6.46`).
 */
function buildHallEndWalls(b: BuildingTools) {
  const pierLen = V_PIER_N - V_PIER_F; // 13.41
  const pierW = U_HALL_E1 - U_HALL_E0; // 0.42

  // East pale-brick end wall (`rect/east.jpg`, `photos/north-2025.jpg`)
  const east = new Front(b, P(U_HALL_E1, V_PIER_F), P(U_HALL_E1, V_PIER_N));
  solid(east, 0, pierLen, FOOT, Y_PIER_TOP, -pierW, 0, PALE_BRICK);
  solid(east, -0.055, pierLen + 0.055, Y_PIER_TOP, Y_PIER_COPING, -pierW, 0.055, COPING);
  // Full-height zinc downpipe near the south-east corner (`t = 0.48` on `rect/east.jpg`)
  zincDownpipe(east, 0.48, -1.65, Y_PIER_COPING + 0.01, {r: 0.05, o: 0.072, topReturn: true});

  // West pale-brick end wall: full height north of the low wing (`v = 15.67..18.40`), seated on the low wing south of it
  const west = new Front(b, P(U_HALL_W0, V_PIER_N), P(U_HALL_W0, V_PIER_F));
  const exposedNorth = V_PIER_N - V_LOW_N; // 2.73
  const westRing: P2[] = [
    [0, FOOT],
    [exposedNorth, FOOT],
    [exposedNorth, Y_LOW_WALL],
    [pierLen, Y_LOW_WALL],
    [pierLen, Y_PIER_TOP],
    [0, Y_PIER_TOP],
  ];
  west.prism(westRing, -pierW, 0, PALE_BRICK);
  solid(west, -0.055, pierLen + 0.055, Y_PIER_TOP, Y_PIER_COPING, -pierW, 0.055, COPING);
}

/**
 * Hall north-east rear wall (`v = 18.00, u = 28.45..7.57`): six 2-light window bays, five wide white structural posts,
 * stacked white panel columns at both ends, continuous pale sill and nine-panel dark green roof fascia.
 */
function buildHallRearWall(b: BuildingTools) {
  const f = new Front(b, P(U_HALL_E0, V_HALL_N), P(U_HALL_W1, V_HALL_N));
  const tAt = (u: number) => U_HALL_E0 - u;
  const postTs = HALL_POST_US.map(tAt).sort((a, d) => a - d); // 3.48, 6.96, 10.44, 13.92, 17.40

  const bays: {hole: Hole; splitT: number}[] = [
    {hole: opening(0.06, postTs[0] - POST_HALF, Y_WIN0, Y_WIN1), splitT: 1.60},
    {hole: opening(postTs[0] + POST_HALF, postTs[1] - POST_HALF, Y_WIN0, Y_WIN1), splitT: (postTs[0] + postTs[1]) / 2},
    {hole: opening(postTs[1] + POST_HALF, postTs[2] - POST_HALF, Y_WIN0, Y_WIN1), splitT: (postTs[1] + postTs[2]) / 2},
    {hole: opening(postTs[2] + POST_HALF, postTs[3] - POST_HALF, Y_WIN0, Y_WIN1), splitT: (postTs[2] + postTs[3]) / 2},
    {hole: opening(postTs[3] + POST_HALF, postTs[4] - POST_HALF, Y_WIN0, Y_WIN1), splitT: (postTs[3] + postTs[4]) / 2},
    {hole: opening(postTs[4] + POST_HALF, HALL_SPAN - 0.06, Y_WIN0, Y_WIN1), splitT: HALL_SPAN - 1.60},
  ];

  slabWall(f, rect(0, HALL_SPAN, FOOT, Y_FASCIA0), bays.map(x => x.hole), BRICK, WIN_DEPTH + REVEAL_BEHIND_GLASS);

  for (const {hole, splitT} of bays) {
    glazeHallBay(f, hole, splitT);
  }
  for (const pt of postTs) {
    solid(f, pt - POST_HALF, pt + POST_HALF, Y_WIN0, Y_FASCIA0, 0, 0.058, WHITE);
    solid(f, pt - POST_HALF, pt + POST_HALF, Y_FASCIA0 - 0.05, Y_FASCIA0, 0.058, 0.30, WHITE);
  }

  // Stacked white panel columns at east end (`t = 0..1.60`) and west end (`t = 19.28..20.88`), plus continuous sill
  buildWhitePanelColumn(f, 0, 1.60, true);
  buildWhitePanelColumn(f, HALL_SPAN - 1.60, HALL_SPAN, false);
  solid(f, 0, HALL_SPAN, Y_SILL0, Y_WIN0, 0, 0.115, COPING);

  const fasciaJoints = FASCIA_JOINT_US.map(tAt).sort((a, d) => a - d);
  buildGreenFasciaSpan(f, 0, HALL_SPAN, fasciaJoints);
}

/**
 * Hall south-west front wall (`v = 5.38, u = 7.57..28.45`): stepped bottom over the low wing (`u <= 23.36`), high
 * window band interrupted cleanly by the chimney (`u = 12.32..13.28`), east white panel column, green fascia and
 * two short roof drainpipes.
 */
function buildHallFrontWall(b: BuildingTools) {
  const f = new Front(b, P(U_HALL_W1, V_HALL_F), P(U_HALL_E0, V_HALL_F));
  const tAt = (u: number) => u - U_HALL_W1;
  const postTs = HALL_POST_US.map(tAt); // 3.48, 6.96, 10.44, 13.92, 17.40
  const tLowEnd = tAt(U_LOW_E); // 15.79
  const tChim0 = tAt(CHIM_U0); // 4.75
  const tChim1 = tAt(CHIM_U1); // 5.71

  const bays: {hole: Hole; splitT: number | null}[] = [
    {hole: opening(0.06, postTs[0] - POST_HALF, Y_WIN0, Y_WIN1), splitT: 1.68},
    // Bay 2 split into two 1x1 lights flanking the chimney with 8 cm solid brick clearance on each side
    {hole: opening(postTs[0] + POST_HALF, tChim0 - 0.08, Y_WIN0, Y_WIN1), splitT: null},
    {hole: opening(tChim1 + 0.08, postTs[1] - POST_HALF, Y_WIN0, Y_WIN1), splitT: null},
    {hole: opening(postTs[1] + POST_HALF, postTs[2] - POST_HALF, Y_WIN0, Y_WIN1), splitT: (postTs[1] + postTs[2]) / 2},
    {hole: opening(postTs[2] + POST_HALF, postTs[3] - POST_HALF, Y_WIN0, Y_WIN1), splitT: (postTs[2] + postTs[3]) / 2},
    {hole: opening(postTs[3] + POST_HALF, postTs[4] - POST_HALF, Y_WIN0, Y_WIN1), splitT: (postTs[3] + postTs[4]) / 2},
    {hole: opening(postTs[4] + POST_HALF, HALL_SPAN - 0.06, Y_WIN0, Y_WIN1), splitT: HALL_SPAN - 1.60},
  ];

  const frontRing: P2[] = [
    [0, Y_LOW_WALL],
    [tLowEnd, Y_LOW_WALL],
    [tLowEnd, FOOT],
    [HALL_SPAN, FOOT],
    [HALL_SPAN, Y_FASCIA0],
    [0, Y_FASCIA0],
  ];
  slabWall(f, frontRing, bays.map(x => x.hole), BRICK, WIN_DEPTH + REVEAL_BEHIND_GLASS);

  for (const {hole, splitT} of bays) {
    glazeHallBay(f, hole, splitT);
  }
  for (const pt of postTs) {
    solid(f, pt - POST_HALF, pt + POST_HALF, Y_WIN0, Y_FASCIA0, 0, 0.058, WHITE);
    solid(f, pt - POST_HALF, pt + POST_HALF, Y_FASCIA0 - 0.05, Y_FASCIA0, 0.058, 0.30, WHITE);
  }

  // Stacked white panel column at the full-height east end (`u = 26.85..28.45`) and sill split around chimney
  buildWhitePanelColumn(f, HALL_SPAN - 1.60, HALL_SPAN, false);
  solid(f, 0, tChim0, Y_SILL0, Y_WIN0, 0, 0.075, COPING);
  solid(f, tChim1, tLowEnd, Y_SILL0, Y_WIN0, 0, 0.075, COPING);
  solid(f, tLowEnd, HALL_SPAN, Y_SILL0, Y_WIN0, 0, 0.115, COPING);

  // Short zinc roof drainpipes dropping from the fascia soffit onto the low roof beside Posts 2 and 4 (`rect/front.jpg`)
  zincDownpipe(f, tAt(14.62), Y_LOW_ROOF1, Y_FASCIA0, {r: 0.038, o: 0.055, topReturn: false});
  zincDownpipe(f, tAt(21.58), Y_LOW_ROOF1, Y_FASCIA0, {r: 0.038, o: 0.055, topReturn: false});

  // Panelled dark green fascia split cleanly to either side of the chimney
  const fasciaJoints = FASCIA_JOINT_US.map(tAt);
  buildGreenFasciaSpan(f, 0, tChim0, fasciaJoints);
  buildGreenFasciaSpan(f, tChim1, HALL_SPAN, fasciaJoints);
}

/**
 * Square red-brick chimney (`u = 12.32..13.28, v = 4.42..5.38`) rising from the low roof (`y = 3.11`) to `y = 7.36`,
 * with base zinc flashing, overhanging metal cap (`y = 7.36..7.43`) and twin cylindrical metal flue terminals.
 */
function buildChimney(b: BuildingTools) {
  const f = new Front(b, P(U_HALL_W1, V_HALL_F), P(U_HALL_E0, V_HALL_F));
  const t0 = CHIM_U0 - U_HALL_W1; // 4.75
  const t1 = CHIM_U1 - U_HALL_W1; // 5.71
  const proj = 0.96; // v = 4.42..5.38

  solid(f, t0, t1, Y_LOW_ROOF1, 7.36, 0, proj, BRICK);

  // Three-sided zinc base flashing collar on the low roof (>= 5.5 cm proud, zero overlap with shaft)
  solid(f, t0 - 0.055, t0, Y_LOW_ROOF1, Y_LOW_ROOF1 + 0.09, 0, proj + 0.055, ZINC);
  solid(f, t1, t1 + 0.055, Y_LOW_ROOF1, Y_LOW_ROOF1 + 0.09, 0, proj + 0.055, ZINC);
  solid(f, t0, t1, Y_LOW_ROOF1, Y_LOW_ROOF1 + 0.09, proj, proj + 0.055, ZINC);

  // Overhanging metal cap plate and twin round metal flue terminals (`rect/front.jpg`, `rect/front-2025.jpg`)
  solid(f, t0 - 0.05, t1 + 0.05, 7.36, 7.43, -0.04, proj + 0.05, ZINC);
  closedCylinder(f, t0 + 0.24, proj * 0.5, 7.43, 7.56, 0.058, ZINC, 12);
  closedCylinder(f, t0 + 0.24, proj * 0.5, 7.56, 7.59, 0.082, COPING, 12);
  closedCylinder(f, t1 - 0.28, proj * 0.5, 7.43, 7.64, 0.105, ZINC, 16);
  closedCylinder(f, t1 - 0.28, proj * 0.5, 7.64, 7.69, 0.145, COPING, 16);
}

/** Single white door (`u = 12.13..13.15, y = 0.00..2.12`) with lower zinc louvre grille (`rect/front-2025.jpg`). */
function buildSingleServiceDoor(f: Front, h: Hole) {
  const bar = 0.065;
  const frameDepth = 0.048; // < 0.065 m wide
  const a = h.t - h.w / 2;
  const e = h.t + h.w / 2;
  const zBack = -DOOR_DEPTH;
  const zLeaf = zBack + 0.028;

  solid(f, a, a + bar, h.y0, h.y1, zBack, zBack + frameDepth, WHITE);
  solid(f, e - bar, e, h.y0, h.y1, zBack, zBack + frameDepth, WHITE);
  solid(f, a + bar, e - bar, h.y1 - bar, h.y1, zBack, zBack + frameDepth, WHITE);

  const inL = a + bar;
  const inR = e - bar;
  const inT = h.y1 - bar;

  // Split leaf cleanly around the rectangular lower ventilation grille (`w = 0.42 m, y = 0.16..0.56`)
  const gL = h.t - 0.21;
  const gR = h.t + 0.21;
  const gB = 0.16;
  const gT = 0.56;
  solid(f, inL, inR, h.y0, gB, zBack, zLeaf, WHITE);
  solid(f, inL, inR, gT, inT, zBack, zLeaf, WHITE);
  solid(f, inL, gL, gB, gT, zBack, zLeaf, WHITE);
  solid(f, gR, inR, gB, gT, zBack, zLeaf, WHITE);

  // Recessed grille cavity backing and 5.2 cm proud zinc louvre frame + slats (shallower than wide, zero overlap)
  solid(f, gL, gR, gB, gT, zBack, zBack + 0.012, DARK);
  closedFrameRect(f, gL, gR, gB, gT, 0.055, zBack + 0.012, zBack + 0.064, ZINC);
  for (let i = 0; i < 4; i++) {
    const sy = gB + 0.068 + i * 0.072;
    solid(f, gL + 0.055, gR - 0.055, sy, sy + 0.032, zBack + 0.012, zBack + 0.063, ZINC);
  }

  // Left door handle and stone threshold step
  solid(f, inL + 0.055, inL + 0.095, 0.98, 1.12, zLeaf, zLeaf + 0.055, ZINC);
  solid(f, a - 0.04, e + 0.04, -0.10, h.y0, 0, 0.055, COPING);
}

/**
 * The sheltered entrance in the step of the low front (`photos/front-s.jpg`): two tall lights in white frames under a dark green
 * panel, seen only from the south-east.
 */
function buildEntranceReturn(f: Front) {
  const h = opening(0.05, 0.93, 0.00, 2.30);
  slabWall(f, rect(0, f.len, FOOT, Y_LOW_WALL), [h], BRICK, DOOR_DEPTH + REVEAL_BEHIND_GLASS);
  f.face(outline(h), [], -DOOR_DEPTH, GLASS);
  closedFrameRect(f, 0.05, 0.93, 0.00, 2.30, 0.07, -DOOR_DEPTH, -DOOR_DEPTH + 0.05, WHITE);
  solid(f, h.t - 0.035, h.t + 0.035, 0.07, 2.23, -DOOR_DEPTH, -DOOR_DEPTH + 0.05, WHITE);
  solid(f, 0, 0.98, 2.36, Y_LOW_WALL, 0, 0.05, FASCIA_GREEN);
}

/** Double white flush doors (`u = 14.77..16.67, y = 0.00..2.08`) on the setback low front wall (`rect/front.jpg`). */
function buildDoubleServiceDoor(f: Front, h: Hole) {
  const bar = 0.068;
  const frameDepth = 0.048; // < 0.068 m wide
  const a = h.t - h.w / 2;
  const e = h.t + h.w / 2;
  const zBack = -DOOR_DEPTH;
  const zLeaf = zBack + 0.028;

  solid(f, a, a + bar, h.y0, h.y1, zBack, zBack + frameDepth, WHITE);
  solid(f, e - bar, e, h.y0, h.y1, zBack, zBack + frameDepth, WHITE);
  solid(f, a + bar, e - bar, h.y1 - bar, h.y1, zBack, zBack + frameDepth, WHITE);

  const inL = a + bar;
  const inR = e - bar;
  const inT = h.y1 - bar;
  const stileHalf = 0.027;

  // Twin door leaves butt-jointed to either side of a shallower-than-wide white centre meeting stile
  solid(f, inL, h.t - stileHalf, h.y0, inT, zBack, zLeaf, WHITE);
  solid(f, h.t + stileHalf, inR, h.y0, inT, zBack, zLeaf, WHITE);
  solid(f, h.t - stileHalf, h.t + stileHalf, h.y0, inT, zBack, zBack + 0.044, WHITE);

  solid(f, h.t - 0.10, h.t - 0.06, 0.98, 1.12, zLeaf, zLeaf + 0.055, ZINC);
  solid(f, a - 0.04, e + 0.04, -0.10, h.y0, 0, 0.055, COPING);
}

/**
 * All ten outer red-brick `slabWall` segments (`0.35 m` thick inward, `y = -2.0..3.05`) around the low flat-roofed
 * wing, butt-jointed by `0.35 m` at every corner so zero walls share a plane.
 */
function buildLowWingWalls(b: BuildingTools) {
  // 1. Low front wall, west stretch (`v = 0.00, u = -0.03..14.30`)
  const front1 = new Front(b, P(U_W0, V_F0), P(U_STEP, V_F0));
  const tF1 = (u: number) => u - U_W0;
  const singleDoor = opening(tF1(12.13), tF1(13.15), 0.00, 2.12);
  slabWall(front1, rect(0, front1.len, FOOT, Y_LOW_WALL), [singleDoor], BRICK, DOOR_DEPTH + REVEAL_BEHIND_GLASS);
  buildSingleServiceDoor(front1, singleDoor);
  zincDownpipe(front1, tF1(0.35), -0.45, Y_LOW_WALL);
  zincDownpipe(front1, tF1(7.18), -0.45, Y_LOW_WALL);
  zincDownpipe(front1, tF1(13.78), -0.45, Y_LOW_WALL);

  // 2. East-facing step return (`u = 14.30, v = 0.35..1.69`, sealing the re-entrant corner against front2)
  const frontStep = new Front(b, P(U_STEP, V_F0 + WALL_THK), P(U_STEP, V_F1 + WALL_THK));
  buildEntranceReturn(frontStep);

  // 3. Low front wall, east setback stretch (`v = 1.34, u = 14.30..23.36`)
  const front2 = new Front(b, P(U_STEP, V_F1), P(U_LOW_E, V_F1));
  const tF2 = (u: number) => u - U_STEP;
  const doubleDoor = opening(tF2(14.77), tF2(16.67), 0.00, 2.08);
  slabWall(front2, rect(0, front2.len, FOOT, Y_LOW_WALL), [doubleDoor], BRICK, DOOR_DEPTH + REVEAL_BEHIND_GLASS);
  buildDoubleServiceDoor(front2, doubleDoor);
  zincDownpipe(front2, tF2(23.02), -0.55, Y_LOW_WALL);

  // 4. Low east return wall (`u = 23.36, v = 1.69..5.38`; no photo)
  const lowEast = new Front(b, P(U_LOW_E, V_F1 + WALL_THK), P(U_LOW_E, V_HALL_F));
  slabWall(lowEast, rect(0, lowEast.len, FOOT, Y_LOW_WALL), [], BRICK, 0.16);

  // 5. Low north-east rear wall (`v = 15.67, u = 7.15..-0.03`; `rect/north.jpg`, `photos/north.jpg`)
  const lowRear = new Front(b, P(U_HALL_W0, V_LOW_N), P(U_W0, V_LOW_N));
  slabWall(lowRear, rect(0, lowRear.len, FOOT, Y_LOW_WALL), [], BRICK, 0.16);
  zincDownpipe(lowRear, U_HALL_W0 - 0.35, -0.50, Y_LOW_WALL);

  // 6-10. Stepped west low walls (`u = -0.03` at both ends, `u = -0.95` on middle bay `v = 5.29..10.46`; no photo)
  const westNorth = new Front(b, P(U_W0, V_LOW_N - WALL_THK), P(U_W0, V_W2 - WALL_THK));
  slabWall(westNorth, rect(0, westNorth.len, FOOT, Y_LOW_WALL), [], BRICK, 0.16);

  const westBayNorth = new Front(b, P(U_W0, V_W2), P(U_W_OUT, V_W2));
  slabWall(westBayNorth, rect(0, westBayNorth.len, FOOT, Y_LOW_WALL), [], BRICK, 0.16);

  const westBayMid = new Front(b, P(U_W_OUT, V_W2 - WALL_THK), P(U_W_OUT, V_W1 + WALL_THK));
  slabWall(westBayMid, rect(0, westBayMid.len, FOOT, Y_LOW_WALL), [], BRICK, 0.16);

  const westBaySouth = new Front(b, P(U_W_OUT, V_W1), P(U_W0, V_W1));
  slabWall(westBaySouth, rect(0, westBaySouth.len, FOOT, Y_LOW_WALL), [], BRICK, 0.16);

  const westSouth = new Front(b, P(U_W0, V_W1 + WALL_THK), P(U_W0, V_F0 + WALL_THK));
  slabWall(westSouth, rect(0, westSouth.len, FOOT, Y_LOW_WALL), [], BRICK, 0.16);
}

/**
 * Continuous pale metal coping (`stone`, `y = 3.05..3.16`, overhanging 5.5 cm outward and reaching `0.35 m` inward)
 * partitioned into ten non-overlapping closed boxes around all ten outer low-wing walls.
 */
function buildLowWingCoping(b: BuildingTools) {
  const ov = 0.055;
  // Use one master axis aligned with (u, v) so every `[u0..u1, v0..v1]` coping piece shares exact corner planes
  const uAxis = new Front(b, P(0, 0), P(1, 0));
  const putUVBox = (u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, c: Col) => {
    // On `uAxis`, `t = u` and `o = -v`
    solid(uAxis, u0, u1, y0, y1, -v1, -v0, c);
  };

  putUVBox(U_W0 - ov, U_STEP + ov, V_F0 - ov, V_F0 + WALL_THK, Y_LOW_WALL, Y_LOW_COPING, COPING);
  putUVBox(U_STEP - WALL_THK, U_STEP + ov, V_F0 + WALL_THK, V_F1 + WALL_THK, Y_LOW_WALL, Y_LOW_COPING, COPING);
  putUVBox(U_STEP + ov, U_LOW_E + ov, V_F1 - ov, V_F1 + WALL_THK, Y_LOW_WALL, Y_LOW_COPING, COPING);
  putUVBox(U_LOW_E - WALL_THK, U_LOW_E + ov, V_F1 + WALL_THK, V_HALL_F, Y_LOW_WALL, Y_LOW_COPING, COPING);
  putUVBox(U_W0 - ov, U_HALL_W0, V_LOW_N - WALL_THK, V_LOW_N + ov, Y_LOW_WALL, Y_LOW_COPING, COPING);
  putUVBox(U_W0 - ov, U_W0 + WALL_THK, V_W2 - WALL_THK, V_LOW_N - WALL_THK, Y_LOW_WALL, Y_LOW_COPING, COPING);
  putUVBox(U_W_OUT - ov, U_W0 - ov, V_W2 - WALL_THK, V_W2 + ov, Y_LOW_WALL, Y_LOW_COPING, COPING);
  putUVBox(U_W_OUT - ov, U_W_OUT + WALL_THK, V_W1 + WALL_THK, V_W2 - WALL_THK, Y_LOW_WALL, Y_LOW_COPING, COPING);
  putUVBox(U_W_OUT - ov, U_W0 - ov, V_W1 - ov, V_W1 + WALL_THK, Y_LOW_WALL, Y_LOW_COPING, COPING);
  putUVBox(U_W0 - ov, U_W0 + WALL_THK, V_F0 + WALL_THK, V_W1 + WALL_THK, Y_LOW_WALL, Y_LOW_COPING, COPING);
}

/** Closed 4-sided pyramid (`glass`) seated on a square skylight frame. */
function closedGlassPyramid(f: Front, t0: number, t1: number, o0: number, o1: number, y0: number, y1: number) {
  const bl: P3 = [t0, y0, o1];
  const br: P3 = [t1, y0, o1];
  const tr: P3 = [t1, y0, o0];
  const tl: P3 = [t0, y0, o0];
  const apex: P3 = [(t0 + t1) / 2, y1, (o0 + o1) / 2];
  f.tris(
    [
      bl, br, apex,
      br, tr, apex,
      tr, tl, apex,
      tl, bl, apex,
      bl, tl, tr,
      bl, tr, br,
    ],
    GLASS,
  );
}

/** Square roof skylight (`aerial-north-up.jpg`) seated cleanly on top of the low roof slab (`y = 3.11`). */
function putSquareSkylight(uAxis: Front, u0: number, u1: number, v0: number, v1: number, yRoof: number) {
  const o0 = -v1;
  const o1 = -v0;
  // Stone curb directly on the slate roof, white collar frame above, closed glass pyramid dome on top
  solid(uAxis, u0, u1, yRoof, yRoof + 0.15, o0, o1, COPING);
  solid(uAxis, u0 - 0.03, u1 + 0.03, yRoof + 0.15, yRoof + 0.21, o0 - 0.03, o1 + 0.03, WHITE);
  closedGlassPyramid(uAxis, u0 + 0.04, u1 - 0.04, o0 + 0.04, o1 - 0.04, yRoof + 0.21, yRoof + 0.31);
}

/** Circular roof skylight dome (`aerial-north-up.jpg`) seated on top of the hall flat roof (`y = 6.38`). */
function putCircularRoofDome(uAxis: Front, u: number, v: number, yRoof: number) {
  const o = -v;
  closedCylinder(uAxis, u, o, yRoof, yRoof + 0.12, 0.52, COPING, 20, 0.48);
  closedCylinder(uAxis, u, o, yRoof + 0.12, yRoof + 0.17, 0.50, WHITE, 20, 0.50);
  closedCylinder(uAxis, u, o, yRoof + 0.17, yRoof + 0.27, 0.45, GLASS, 20, 0.18);
}

/** Small round zinc roof vent pipe with cap (`aerial-north-up.jpg`). */
function putRoofVent(uAxis: Front, u: number, v: number, yRoof: number) {
  const o = -v;
  closedCylinder(uAxis, u, o, yRoof, yRoof + 0.06, 0.13, COPING, 12, 0.12);
  closedCylinder(uAxis, u, o, yRoof + 0.06, yRoof + 0.22, 0.065, ZINC, 12);
  closedCylinder(uAxis, u, o, yRoof + 0.22, yRoof + 0.26, 0.10, DARK, 12);
}

/**
 * Watertight flat `slate` roof slabs for both the tall hall (`y = 6.22..6.38`) and the stepped low wing
 * (`y = 2.98..3.11`), plus the roof domes, square skylights and vents read from `aerial-north-up.jpg`.
 */
function buildRoofsAndSkylights(b: BuildingTools) {
  const uAxis = new Front(b, P(0, 0), P(1, 0));

  // 1. Hall flat roof slab (`u = 7.57..28.45, v = 5.73..17.65`, sealed between both green fascia cores and end walls)
  solid(
    uAxis,
    U_HALL_W1,
    U_HALL_E0,
    Y_HALL_ROOF0,
    Y_HALL_ROOF1,
    -(V_HALL_N - WALL_THK),
    -(V_HALL_F + WALL_THK),
    ROOF_SLATE,
  );

  // Three circular roof domes down the hall centreline (`v = 11.69`) and one small vent (`aerial-north-up.jpg`)
  for (const u of [12.80, 18.01, 23.23]) {
    putCircularRoofDome(uAxis, u, 11.69, Y_HALL_ROOF1);
  }
  putRoofVent(uAxis, 20.60, 9.20, Y_HALL_ROOF1);

  // 2. Low-wing flat roof slab (`y = 2.98..3.11`), inset 0.35 m inside outer walls and meeting the hall cleanly
  const lowRoofRing: P2[] = [
    P(U_W0 + WALL_THK, V_F0 + WALL_THK),
    P(U_STEP - WALL_THK, V_F0 + WALL_THK),
    P(U_STEP - WALL_THK, V_F1 + WALL_THK),
    P(U_LOW_E - WALL_THK, V_F1 + WALL_THK),
    P(U_LOW_E - WALL_THK, V_HALL_F),
    P(U_HALL_W1, V_HALL_F),
    P(U_HALL_W1, V_PIER_F),
    P(U_HALL_W0, V_PIER_F),
    P(U_HALL_W0, V_LOW_N - WALL_THK),
    P(U_W0 + WALL_THK, V_LOW_N - WALL_THK),
    P(U_W0 + WALL_THK, V_W2 - WALL_THK),
    P(U_W_OUT + WALL_THK, V_W2 - WALL_THK),
    P(U_W_OUT + WALL_THK, V_W1 + WALL_THK),
    P(U_W0 + WALL_THK, V_W1 + WALL_THK),
  ];
  closedHorizontalSlab(b, lowRoofRing, Y_LOW_ROOF0, Y_LOW_ROOF1, ROOF_SLATE);

  // Five square skylights and four small round roof vents on the low flat roof (`aerial-north-up.jpg`)
  putSquareSkylight(uAxis, 2.40, 3.45, 12.90, 13.95, Y_LOW_ROOF1);
  putSquareSkylight(uAxis, 4.95, 6.00, 12.90, 13.95, Y_LOW_ROOF1);
  putSquareSkylight(uAxis, 4.75, 5.75, 1.65, 2.65, Y_LOW_ROOF1);
  putSquareSkylight(uAxis, 8.15, 9.15, 1.65, 2.65, Y_LOW_ROOF1);
  putSquareSkylight(uAxis, 11.45, 12.45, 1.65, 2.65, Y_LOW_ROOF1);

  for (const v of [11.00, 9.80, 7.60]) {
    putRoofVent(uAxis, 4.20, v, Y_LOW_ROOF1);
  }
  putRoofVent(uAxis, 10.30, 2.30, Y_LOW_ROOF1);
}
