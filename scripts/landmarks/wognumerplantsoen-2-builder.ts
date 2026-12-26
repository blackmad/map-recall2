/**
 * Wognumerplantsoen 2, Amsterdam-Noord: red-brick school of 1927 in the Amsterdam School manner,
 * now gym hall and school "Kairos" (BAG pand 0363100012145699).
 *
 * Plan frame `P(u, v)` (`wognumerplantsoen-2-frame.ts`): `u` runs 0..57.31 m from WEST to EAST along the street front;
 * `v` runs 0..19.22 m from NORTH (street) to SOUTH (gardens). All grounded walls run down to `y = -0.5`.
 *
 * What was read per wall and roof, and from which photo:
 *
 * 1. North-east entrance block, north face (`v = 5.00, u = 55.17..51.87`, `len = 3.30`), read from
 *    `rect/north-east.jpg`, `rect/north-east-2024.jpg`, `photos/east-entrance.jpg` and `photos/corner-ne.jpg`:
 *    - Brick wall to `y = 7.96` with overhanging stone coping (`y = 7.96..8.10`).
 *    - Ground-floor recessed double dark entrance doors (`u = 54.45..52.85`, `y = 0.04..2.20`), each leaf having a narrow
 *      1x3 vertical glazed light and vertical copper/zinc pull handle, stone threshold step, flanking projecting brick
 *      piers (`u = 55.17..54.55` and `52.75..52.12`) with stone caps (`y = 2.08..2.22`), and flat cantilevered concrete
 *      (`stone`) entrance canopy (`y = 2.22..2.40`, projecting `0.75 m`) wrapping the `u = 55.17` east corner.
 *    - Upper L-shaped white window strip (`u = 55.02..51.87`, 9 cm proud of brick, leaving a 15 cm bare brick margin at
 *      the north-east corner edge): dropped to `y = 4.66..6.44` across the left two columns (`u = 54.76..54.04` and
 *      `u = 53.86..53.14`, each holding a lower 1x2 window `y = 4.80..5.46` and an upper 1x2 window `y = 5.64..6.32`)
 *      and stepping up to `y = 5.52..6.44` on the third column (`u = 52.86..52.12`, upper 1x2 window `y = 5.64..6.32`),
 *      wrapping across the `0.60 m` west step return (`u = 51.87, v = 5.00..5.60`).
 *
 * 2. North-east classroom front and continuous set-back upper strip wall (`v = 5.60, u = 51.87..24.85`), read from
 *    `rect/north-east.jpg`, `rect/north-east-2024.jpg`, `rect/north-east-near.jpg`, `rect/north-middle.jpg`,
 *    `photos/east-entrance.jpg` and `photos/middle.jpg`:
 *    - Brick wall to `y = 7.96` with stone coping (`y = 7.96..8.10`); full height from `y = -0.50` over `u = 51.87..38.34`
 *      and starting above the one-storey projecting bay (`y = 4.60..7.96`) over `u = 38.34..24.85`.
 *    - Ground floor (`u = 51.87..38.34`): 13 small white-framed 1x3 windows (`w = 0.70 m`, `y = 1.40..2.58`, uneven start
 *      at `u = 51.48..50.78` then `1.02 m` pitch to `u = 39.24..38.54`) over a continuous projecting brick-and-stone sill
 *      course (`y = 1.18..1.40`), separated by 14 short projecting brick piers (`y = 1.18..2.70`) with dark caps (`2.70..2.79`).
 *    - Continuous upper white window strip (`u = 51.87..25.02`, `y = 5.52..6.44`, 9 cm proud): 22 windows of 1x2 panes
 *      (`w = 0.72 m`, `y = 5.64..6.32`, `1.02 m` pitch from `u = 51.32` to `u = 29.90`), followed by an uninterrupted
 *      `2.60 m` blind white panel (`u = 29.54..26.94`, with small dark round sensor dot at its left end) and one 1x2
 *      end window (`u = 26.58`, `u = 26.94..26.22`) before the `u = 24.85` step-forward cheek wall.
 *
 * 3. North-middle one-storey projecting hall/classroom bay (`v = 3.20, u = 38.34..24.85`, plus east return
 *    `u = 38.34, v = 5.60..3.20`), read from `rect/north-middle.jpg`, `photos/middle.jpg` and `photos/east-entrance.jpg`:
 *    - Brick wall `y = -0.50..4.76` with stone coping (`y = 4.76..4.88`).
 *    - East half (`u = 37.04..31.22`, `t = 1.30..7.12` on `rect/north-middle.jpg`): 5 tall white-framed 1x6 windows
 *      (`w = 0.86 m`, `y = 0.86..3.44`, `1.24 m` pitch: one tall lower pane `y <= 1.66` and five horizontal panes above
 *      with bolder transoms at `y = 1.70` and `2.74`) over a continuous brick-and-stone sill course (`y = 0.66..0.86`),
 *      between 6 tall projecting brick piers (`y = 0.66..3.55`) with dark caps (`y = 3.55..3.64`).
 *    - West half (`u = 29.88..25.10`, `t = 8.46..13.24` on `rect/north-middle.jpg`, separated by a `1.04 m` brick pier gap
 *      from the 5 tall windows): 5 small white-framed 1x3 windows (`w = 0.70 m`, `y = 1.40..2.58`, `1.02 m` pitch) between
 *      6 short projecting brick piers (`y = 1.18..2.70`) with dark caps (`2.70..2.79`), plus a zinc rainwater pipe (`copper`)
 *      at `u = 24.98` in the step-back corner.
 *
 * 4. North-west two-storey classroom front (`v = 3.20, u = 24.85..7.95`, plus east upper step cheek `u = 24.85, v = 5.60..3.20`
 *    and west full-height brick buttress pier `u = 7.95..7.30, v = 2.95..3.20`), read from `rect/north-west.jpg`,
 *    `rect/north-west-near.jpg`, `photos/west-half.jpg` and `photos/middle.jpg`:
 *    - Brick wall `y = -0.50..7.96` with stone coping (`y = 7.96..8.10`); buttress pier `u = 7.95..7.30` rising to `y = 8.14`
 *      with stone cap (`8.14..8.26`); zinc rainwater pipe (`copper`) at `u = 8.06`.
 *    - Ground floor: 16 small white-framed 1x3 windows (`w = 0.70 m`, `y = 1.40..2.58`, `1.02 m` pitch from `u = 24.34..23.64`
 *      to `u = 9.04..8.34`) over the continuous brick-and-stone sill course, between 17 short dark-capped brick piers.
 *    - Uneven upper white window strip (`u = 23.78..8.18`, `y = 5.52..6.42`, 9 cm proud, splayed right end cap):
 *      group of 7 windows (`1x2` panes, `w = 0.72 m`, `1.02 m` pitch from `u = 23.64..22.92` to `u = 17.52..16.80`),
 *      then a `1.28 m` solid blind white panel (`u = 16.80..15.52`), then a group of 4 windows (`1x2` panes, `1.04 m` pitch
 *      from `u = 15.52..14.80` to `u = 12.40..11.68`), then a `3.50 m` solid blind white panel (`u = 11.68..8.18`).
 *    - Three small square stone wall vents at `(u = 20.82, y = 2.95)`, `(u = 20.05, y = 4.68)` and `(u = 18.03, y = 4.71)`.
 *
 * 5. West entrance tower (`v = 2.28, u = 7.30..3.97`, top `y = 10.06`), read from `rect/north-west-near.jpg`,
 *    `rect/north-west.jpg`, `photos/west-half.jpg` and `FACTS.md`:
 *    - Brick tower `y = -0.50..9.92` with stone coping (`y = 9.92..10.06`) and east/west upper return walls.
 *    - Recessed double dark entrance doors (`u = 6.50..4.80`, `y = 0.04..2.32`) with 1x3 vertical glazed lights and copper
 *      handles, stone step, projecting brick stoop cheek blocks capped in stone (`y = 1.72..1.86` left, `1.86..2.02` right),
 *      and flat cantilevered concrete (`stone`) canopy (`y = 2.52..2.70`, projecting `0.95 m`).
 *    - Square stone wall vent (`y = 4.42..4.68`), first-floor white 2x2 casement window (`u = 6.65..4.61`, `y = 4.92..6.22`,
 *      divided by bold central post and transom into 4 casements of 1x2 panes = 2x4 panes), and high 4-slit brick relief.
 *
 * 6. West projecting stair block (`v = 0.00..5.55, u = 3.97..-0.02`, top `y = 8.36`), tall west tower
 *    (`v = 5.55..8.15, u = 4.50..-0.51`, top `y = 11.82`), and west chimney (`u = 3.60..4.85, v = 7.75..9.00`, top `y = 16.40`),
 *    read from `rect/north-west.jpg`, `rect/north-west-near.jpg`, `photos/west-half.jpg`, `aerial-north-up.jpg` and `FACTS.md`:
 *    - Stair block north face (`v = 0.00, u = 3.97..-0.02`) and east return (`u = 3.97, v = 2.28..0.00`): brick plinth
 *      (`y <= 0.55`), continuous stone band (`y = 1.86..2.02`), stone coping (`y = 8.22..8.36`), and centred tall vertical
 *      white staircase window (`u = 2.78..1.18`, `y = 2.02..7.52`, 3 columns across x 14 panes up).
 *    - Tall west tower (`y = 11.68`, stone coping `11.68..11.82`) stepping behind the stair block and west entrance tower,
 *      with small upper corner stone lug; west chimney rising to `y = 16.40` with asymmetric cantilevered east concrete
 *      (`stone`) collar slab (`y = 14.96..15.18`) and top dark flue vents.
 *
 * 7. East elevation: east tower (`u = 53.16..56.52 / 56.64, v = 10.43..16.22`, top `y = 12.26`), south-east corner pier
 *    (`u = 55.97..56.64, v = 16.22..17.11`, top `y = 9.58`), east balcony/porch box (`u = 55.17..57.30, v = 8.33..10.44`,
 *    top `y = 5.28` under `y = 6.36..6.56` cantilevered concrete canopy), north-east east return (`u = 55.17, v = 8.33..5.00`),
 *    and east chimney (`u = 52.05..53.30, v = 10.35..11.60`, top `y = 16.40`), read from `rect/east.jpg`, `rect/east-2025.jpg`,
 *    `photos/east-side.jpg`, `photos/corner-ne.jpg`, `photos/east-entrance.jpg` and `rect/north-east.jpg`:
 *    - SE corner pier (`v = 17.11..16.22`): solid brick to `y = 9.45`, stone coping `9.45..9.58`.
 *    - East tower stair pier (`u = 56.64, v = 16.22..14.77`, 12 cm proud of `u = 56.52` main tower face `v = 14.77..10.43`):
 *      brick to `y = 12.12`, stone coping `12.12..12.26`, tall vertical white staircase window (`v = 15.84..15.02`,
 *      `y = 1.98..8.82`, 2 panes across x 18 panes up) resting on wide overhanging stone sill (`v = 16.06..14.80, y = 1.82..1.98`);
 *      tower north face (`v = 10.43`) carries two upper stone corner relief blocks (`y = 11.20..11.68`).
 *    - East balcony box (`u = 55.17..57.30, v = 8.33..10.44`): brick parapet to `y = 5.16`, stone coping `5.16..5.28`, stone
 *      band `y = 1.86..2.02`, clean recessed white ground panel on its east face (`y = 0.05..1.80`, graffiti omitted),
 *      stone-framed white Kairos signboard on its north face (`u = 57.05..55.32, y = 3.55..4.55`), and thick cantilevered
 *      concrete (`stone`) canopy above (`y = 6.36..6.56, u = 55.17..57.42, v = 8.08..10.50`).
 *    - NE east return (`u = 55.17, v = 8.33..5.00`): L-shaped white window strip turning the corner (upper band `v = 8.20..6.05`
 *      with balcony transom light and 1x2 window `v = 6.82..6.12`; dropped band `v = 6.05..5.14` with 2 stacked 1x2 windows
 *      `v = 5.88..5.18`), lower concrete canopy return (`y = 2.22..2.40`), corner brick pier, and short zinc pipe (`v = 7.95`).
 *    - East chimney rising to `y = 16.40` with asymmetric cantilevered east concrete (`stone`) collar slab (`y = 14.96..15.18`)
 *      and top dark flue vents (`photos/east-entrance.jpg`).
 *
 * 8. Main hall upper north parapet (`v = 8.00, u = 53.16..7.30, y = 7.78..10.46`) and east return (`u = 53.16, v = 10.43..8.00`),
 *    read from `rect/north-east.jpg`, `rect/north-middle.jpg`, `rect/north-west-near.jpg` and `photos/corner-ne.jpg`:
 *    - Three projecting horizontal ribbed brick courses (`y = 9.56..9.66, 9.80..9.90, 10.04..10.14`) under overhanging stone
 *      coping (`y = 10.32..10.46`).
 *
 * 9. West side walls (`u = -0.02, v = 0.00..5.55`; `u = -0.51, v = 5.55..8.15`; `u = -0.06, v = 8.15..14.96`):
 *    no photo — kept simple and plausible with rows of white multi-pane windows and stone sills.
 *
 * 10. South garden walls (`v = 14.96, u = -0.06..29.58`; `u = 29.58, v = 14.96..19.20`; one-storey south bay
 *     `v = 19.20, u = 29.58..38.37`, top `y = 4.40`; main hall south wall `v = 17.40, u = 29.58..53.16`, top `y = 10.46`;
 *     east tower south wall `v = 16.22, u = 53.16..55.97`):
 *     no photo — kept simple and plausible with two storeys of white classroom windows, stone sills, ribbed brick courses
 *     and stone copings.
 *
 * 11. Flat roofs (`slate`), read from `FACTS.md` laser heights and `aerial-north-up.jpg`:
 *     sunken dark flat roof decks inside all brick parapets, small rooftop hatch on the `y = 4.88` bay, and 9 small low
 *     rooftop ventilator curbs along the `y = 9.90` main hall roof.
 */
import type {BuildingTools} from './cultural-builders';
import {Front, opening, outline, rect, type Col, type Hole, type P2} from './masonry-front-kit';
import {P} from './wognumerplantsoen-2-frame';
import {slabWall, solid} from './shell-front-kit';

const BRICK: Col = 'brick';
const STONE: Col = 'stone';
const WHITE: Col = 'white';
const DARK: Col = 'dark';
const GLASS: Col = 'glass';
const SLATE: Col = 'slate';
const COPPER: Col = 'copper';

const FOOT = -0.48;

/** Openings are cut 6 mm deeper than their glass so frame and glass stay separate parts and do not weld to the wall. */
const REVEAL_BEHIND_GLASS = 0.006;

export function buildWognumerplantsoen2(b: BuildingTools) {
  buildNorthEastEntranceAndEastReturn(b);
  buildEastBalconyAndTower(b);
  buildNorthEastAndMiddleFronts(b);
  buildNorthWestClassroomFront(b);
  buildWestEntranceTower(b);
  buildWestStairAndTallTower(b);
  buildMainHallAndSouthSide(b);
  buildChimneysAndRoofFeatures(b);
}

/** Cut a 0.35 m inward brick wall slab (`o = -0.35..0`) with reveal depth 6 mm deeper than `glassDepth`. */
function cutBrickWall(f: Front, ring: P2[], holes: Hole[], glassDepth = 0.18) {
  slabWall(f, ring, holes, BRICK, glassDepth + REVEAL_BEHIND_GLASS);
}

/** Closed flat roof deck (`slate`) spanning rectangle `[u0..u1] x [v0..v1]` from `y0` to `y1`. */
function flatRoofBox(b: BuildingTools, u0: number, u1: number, v0: number, v1: number, y0: number, y1: number) {
  const f = new Front(b, P(u0, v1), P(u1, v1));
  solid(f, 0, u1 - u0, y0, y1, -(v1 - v0), 0, SLATE);
}

/** Overhanging stone coping along a `Front` (`o = -0.38..+0.07`), with adjustable end offsets for clean non-overlapping corners. */
function wallCoping(f: Front, t0: number, t1: number, y0: number, y1: number, back = -0.38, out = 0.07) {
  solid(f, t0, t1, y0, y1, back, out, STONE);
}

/** Three projecting horizontal ribbed brick courses (`o = 0..0.06`) below the `y = 10.32..10.46` main hall coping. */
function hallRibbedCourses(f: Front, t0: number, t1: number) {
  for (const y of [9.56, 9.80, 10.04]) {
    f.band(t0, t1, y, y + 0.10, 0.06, BRICK);
  }
}

/** Four butt-jointed 6-sided frame bars inside `[t0..t1, y0..y1]` from `z0` to `z1`, always shallower than wide (`z1 - z0 < bar`). */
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
 * Recessed window with dark glass at `-depth`, white outer frame shallower than wide (`frameDepth < bar`),
 * and 3.1 cm deep non-overlapping glazing bars touching the glass (`-depth .. -depth + 0.031`).
 */
function glazeGridWindow(
  f: Front,
  h: Hole,
  cols: number,
  rows: number,
  opts: {depth?: number; bar?: number; frameDepth?: number; muntin?: number; sill?: boolean} = {},
) {
  const {depth = 0.18, bar = 0.072, frameDepth = 0.054, muntin = 0.028, sill = false} = opts;
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  f.face(outline(h), [], -depth, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, bar, -depth, -depth + frameDepth, WHITE);

  const it0 = t0 + bar;
  const it1 = t1 - bar;
  const iy0 = h.y0 + bar;
  const iy1 = h.y1 - bar;
  const barZ1 = -depth + 0.031;

  const rowCuts: number[] = [iy0];
  for (let j = 1; j < rows; j++) {
    const y = iy0 + ((iy1 - iy0) * j) / rows;
    solid(f, it0, it1, y - muntin / 2, y + muntin / 2, -depth, barZ1, WHITE);
    rowCuts.push(y);
  }
  rowCuts.push(iy1);

  if (cols > 1) {
    for (let j = 0; j < rows; j++) {
      const segY0 = j === 0 ? iy0 : rowCuts[j] + muntin / 2;
      const segY1 = j === rows - 1 ? iy1 : rowCuts[j + 1] - muntin / 2;
      for (let i = 1; i < cols; i++) {
        const t = it0 + ((it1 - it0) * i) / cols;
        solid(f, t - muntin / 2, t + muntin / 2, segY0, segY1, -depth, barZ1, WHITE);
      }
    }
  }

  if (sill) {
    solid(f, t0 - 0.05, t1 + 0.05, h.y0 - 0.09, h.y0, 0, 0.09, STONE);
  }
}

/** Ground-floor 1x3 small white street window (`y = 1.40..2.58`, bolder upper fanlight transom + lower glazing bar). */
function glazeSmallGroundWindow(f: Front, h: Hole, depth = 0.18) {
  const bar = 0.068;
  const frameDepth = 0.052;
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  f.face(outline(h), [], -depth, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, bar, -depth, -depth + frameDepth, WHITE);
  const it0 = t0 + bar;
  const it1 = t1 - bar;
  // Lower 3.1 cm glazing bar and upper 3.2 cm fanlight bar touching the glass
  solid(f, it0, it1, 1.775, 1.805, -depth, -depth + 0.031, WHITE);
  solid(f, it0, it1, 2.155, 2.195, -depth, -depth + 0.032, WHITE);
}

/** Upper white-strip 1x2 window (`w = 0.72..0.76 m`, recessed inside the white strip with 1 horizontal glazing bar). */
function glazeStrip1x2(f: Front, h: Hole, depth = 0.15) {
  glazeGridWindow(f, h, 1, 2, {depth, bar: 0.064, frameDepth: 0.048, muntin: 0.028});
}

/** Short projecting brick pier (`y = 1.18..2.70`) with dark cap (`y = 2.70..2.79`) between ground-floor windows. */
function shortGroundPier(f: Front, tc: number) {
  f.box(tc - 0.11, tc + 0.11, 1.12, 2.70, 0, 0.13, BRICK);
  f.box(tc - 0.125, tc + 0.125, 2.70, 2.79, 0, 0.15, DARK);
}

/** Continuous projecting brick-and-stone sill band running beneath a row of small ground-floor windows. */
function groundWindowSillCourse(f: Front, t0: number, t1: number) {
  f.band(t0, t1, 1.18, 1.30, 0.08, BRICK);
  f.band(t0, t1, 1.30, 1.40, 0.10, STONE);
}

/** Tall 1x6 north-middle hall window (`y = 0.86..3.44`: tall bottom pane + 5 upper horizontal panes). */
function glazeTallMiddleWindow(f: Front, h: Hole) {
  const depth = 0.18;
  const bar = 0.072;
  const frameDepth = 0.054;
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  f.face(outline(h), [], -depth, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, bar, -depth, -depth + frameDepth, WHITE);
  const it0 = t0 + bar;
  const it1 = t1 - bar;
  // Two bolder transoms (1.70 and 2.74) and three thinner glazing bars (2.06, 2.39, 3.07), all ~3.1-3.3 cm deep touching glass
  for (const [y, half, dz] of [
    [1.70, 0.022, 0.033],
    [2.06, 0.014, 0.031],
    [2.39, 0.014, 0.031],
    [2.74, 0.020, 0.033],
    [3.07, 0.014, 0.031],
  ] as const) {
    solid(f, it0, it1, y - half, y + half, -depth, -depth + dz, WHITE);
  }
}

/** Double dark entrance doors with recessed white outer frame, 1x3 vertical lights in each leaf, and copper pull handles. */
function buildDoubleEntranceDoor(f: Front, door: Hole) {
  const depth = 0.22;
  const bar = 0.075;
  const t0 = door.t - door.w / 2;
  const t1 = door.t + door.w / 2;
  f.face(outline(door), [], -depth, DARK);
  // White outer door frame (5.5 cm deep < 7.5 cm wide)
  solid(f, t0, t0 + bar, door.y0, door.y1, -depth, -depth + 0.055, WHITE);
  solid(f, t1 - bar, t1, door.y0, door.y1, -depth, -depth + 0.055, WHITE);
  solid(f, t0 + bar, t1 - bar, door.y1 - bar, door.y1, -depth, -depth + 0.055, WHITE);

  // Central dark meeting stile and leaf rail stiles around 1x3 narrow glazed lights, plus copper handles
  solid(f, door.t - 0.035, door.t + 0.035, door.y0, door.y1 - bar, -depth, -depth + 0.032, DARK);
  for (const s of [-1, 1]) {
    const lc = door.t + s * (door.w * 0.23);
    closedFrameRect(f, lc - 0.16, lc + 0.16, 0.48, 1.92, 0.038, -depth, -depth + 0.031, DARK);
    for (const y of [0.96, 1.44]) {
      solid(f, lc - 0.122, lc + 0.122, y - 0.014, y + 0.014, -depth, -depth + 0.031, DARK);
    }
    f.column(door.t + s * 0.085, -depth + 0.055, 0.90, 1.18, 0.016, COPPER, 8);
  }
}

/** Vertical zinc rainwater pipe (`copper`) with wall brackets. */
function zincPipe(f: Front, t: number, y0: number, y1: number, o = 0.065) {
  const r = 0.044;
  f.column(t, o, y0, y1, r, COPPER, 8);
  const steps = Math.max(2, Math.round((y1 - y0) / 1.9));
  for (let i = 0; i <= steps; i++) {
    const y = y0 + 0.25 + ((y1 - y0 - 0.50) * i) / steps;
    solid(f, t - 0.03, t + 0.03, y - 0.02, y + 0.02, 0, o + r + 0.008, COPPER);
  }
}

/**
 * 1 & 7d. North-east entrance block (`u = 51.87..55.17, v = 5.00..8.33`, roof extending to `v = 10.43` behind balcony):
 * north entrance front, east corner return with L-shaped white window strip, and 0.60 m west step return.
 */
function buildNorthEastEntranceAndEastReturn(b: BuildingTools) {
  // East return wall at u = 55.17, v = 8.33..5.00 (len = 3.33, t = 8.33 - v; occupies u = 54.82..55.17)
  const eastRet = new Front(b, P(55.17, 8.33), P(55.17, 5.00));
  const eBalcWin = opening(0.38, 1.18, 5.64, 6.32); // v = 7.95..7.15 (above y = 5.28 balcony coping)
  const eMidWin = opening(1.51, 2.21, 5.64, 6.32); // v = 6.82..6.12
  const eCornerLo = opening(2.45, 3.15, 4.80, 5.46); // v = 5.88..5.18
  const eCornerHi = opening(2.45, 3.15, 5.64, 6.32); // v = 5.88..5.18
  const eastHoles = [eBalcWin, eMidWin, eCornerLo, eCornerHi];

  cutBrickWall(eastRet, rect(0, 3.33, FOOT, 7.96), eastHoles, 0.16);
  for (const h of eastHoles) glazeStrip1x2(eastRet, h, 0.16);

  // L-shaped white strip cladding on east return (stops 14 cm before NE corner edge, matching photo)
  const eStripRing: P2[] = [
    [0.14, 5.52],
    [2.28, 5.52],
    [2.28, 4.66],
    [3.19, 4.66],
    [3.19, 6.44],
    [0.14, 6.44],
  ];
  eastRet.slab(eStripRing, 0, 0.09, WHITE, eastHoles.map(h => outline(h)));

  // Lower concrete canopy return along east face, corner brick entrance pier, and short zinc pipe at v = 7.95
  eastRet.box(2.75, 3.33, FOOT, 2.08, 0, 0.24, BRICK);
  eastRet.box(2.73, 3.33, 2.08, 2.22, 0, 0.27, STONE);
  solid(eastRet, 1.55, 3.33, 2.22, 2.40, 0, 0.44, STONE);
  zincPipe(eastRet, 0.38, 3.25, 4.85);
  wallCoping(eastRet, 0, 2.95, 7.96, 8.10, -0.38, 0.07);

  // North entrance wall at v = 5.00, u = 54.82..51.87 (len = 2.95, butt-jointed flush against eastRet's 0.35 m north rim!)
  // Local t runs 0..2.95 where u = 54.82 - t (so u = 55.17 is at t = -0.35, zero coplanar overlap at corner).
  const northEnt = new Front(b, P(54.82, 5.00), P(51.87, 5.00));
  const door = opening(0.37, 1.97, 0.04, 2.20); // u = 54.45..52.85
  const nCol1Lo = opening(0.06, 0.78, 4.80, 5.46); // u = 54.76..54.04
  const nCol1Hi = opening(0.06, 0.78, 5.64, 6.32);
  const nCol2Lo = opening(0.96, 1.68, 4.80, 5.46); // u = 53.86..53.14
  const nCol2Hi = opening(0.96, 1.68, 5.64, 6.32);
  const nCol3Hi = opening(1.96, 2.70, 5.64, 6.32); // u = 52.86..52.12
  const nStripWins = [nCol1Lo, nCol1Hi, nCol2Lo, nCol2Hi, nCol3Hi];

  cutBrickWall(northEnt, rect(0, 2.95, FOOT, 7.96), [door, ...nStripWins], 0.16);
  buildDoubleEntranceDoor(northEnt, door);
  for (const h of nStripWins) glazeStrip1x2(northEnt, h, 0.16);

  // Entrance threshold step, flanking stone-capped brick piers, porch lamp and cantilevered stone canopy
  northEnt.box(0.28, 2.06, FOOT, 0.04, 0, 0.34, STONE);
  northEnt.box(-0.59, 0.27, FOOT, 2.08, 0, 0.26, BRICK);
  northEnt.box(-0.62, 0.30, 2.08, 2.22, 0, 0.29, STONE);
  northEnt.box(2.07, 2.70, FOOT, 2.08, 0, 0.26, BRICK);
  northEnt.box(2.04, 2.73, 2.08, 2.22, 0, 0.29, STONE);
  solid(northEnt, -0.79, 2.95, 2.22, 2.40, 0, 0.75, STONE);
  solid(northEnt, 1.08, 1.26, 2.13, 2.22, 0.08, 0.24, WHITE);

  // L-shaped white window strip on north entrance block (starts 15 cm inside u = 55.17 corner: t = -0.20..2.95)
  const nStripRing: P2[] = [
    [-0.20, 4.66],
    [1.84, 4.66],
    [1.84, 5.52],
    [2.95, 5.52],
    [2.95, 6.44],
    [-0.20, 6.44],
  ];
  northEnt.slab(nStripRing, 0, 0.09, WHITE, nStripWins.map(h => outline(h)));
  wallCoping(northEnt, -0.42, 3.02, 7.96, 8.10, -0.38, 0.07);

  // West 0.60 m step return at u = 51.87, v = 5.35..5.60 (butt-jointed against northEnt's 0.35 m slab)
  const westStep = new Front(b, P(51.87, 5.35), P(51.87, 5.60));
  cutBrickWall(westStep, rect(0, 0.25, FOOT, 7.96), [], 0.16);
  westStep.box(-0.348, 0.158, 5.52, 6.44, 0, 0.09, WHITE);
  wallCoping(westStep, 0.03, 0.18, 7.96, 8.10, -0.35, 0.07);

  // Back wall above the y = 5.28 east balcony (`u = 55.17, v = 10.43..8.33, y = 5.04..7.96`) & flat slate roof
  const balcBack = new Front(b, P(55.17, 10.43), P(55.17, 8.33));
  cutBrickWall(balcBack, rect(0, 2.10, 5.04, 7.96), [], 0.16);
  wallCoping(balcBack, 0, 2.10, 7.96, 8.10, -0.38, 0.07);
  flatRoofBox(b, 51.87, 54.82, 5.35, 8.00, 7.60, 7.78);
  flatRoofBox(b, 53.16, 54.82, 8.00, 10.43, 7.60, 7.78);
}

/**
 * 7a-c. East balcony/porch box (`u = 55.17..57.30, v = 8.33..10.44`, top `y = 5.28` + cantilevered concrete canopy
 * `y = 6.36..6.56`), east tower (`u = 53.16..56.52 / 56.64, v = 10.43..16.22`, top `y = 12.26`), and south-east corner pier.
 */
function buildEastBalconyAndTower(b: BuildingTools) {
  // East balcony/porch box (u = 55.17..57.30, v = 8.33..10.44, brick parapet y = -0.50..5.16, stone coping 5.16..5.28)
  const balcN = new Front(b, P(57.30, 8.33), P(55.17, 8.33)); // len = 2.13
  cutBrickWall(balcN, rect(0, 2.13, FOOT, 5.16), [], 0.14);
  balcN.band(0, 2.13, 1.86, 2.02, 0.09, STONE);
  // Kairos signboard on north face of balcony box: non-overlapping stone border bars around white sign panel
  const sb0 = 0.25;
  const sb1 = 1.96;
  const sy0 = 3.55;
  const sy1 = 4.55;
  const rim = 0.08;
  solid(balcN, sb0 + rim, sb1 - rim, sy0 + rim, sy1 - rim, 0, 0.06, WHITE);
  closedFrameRect(balcN, sb0, sb1, sy0, sy1, rim, 0, 0.10, STONE);
  solid(balcN, 0.88, 1.32, 3.84, 4.26, 0.06, 0.11, STONE);
  wallCoping(balcN, -0.07, 2.13, 5.16, 5.28, -0.38, 0.07);

  // Balcony east face (u = 57.30, v = 10.09..8.68, butt-jointed between north and south balcony walls)
  const balcE = new Front(b, P(57.30, 10.09), P(57.30, 8.68)); // len = 1.41
  const cleanPanel = opening(0.10, 1.31, 0.06, 1.80);
  cutBrickWall(balcE, rect(0, 1.41, FOOT, 5.16), [cleanPanel], 0.08);
  balcE.face(outline(cleanPanel), [], -0.08, WHITE);
  balcE.band(-0.35, 1.76, 1.86, 2.02, 0.09, STONE);
  wallCoping(balcE, 0.03, 1.38, 5.16, 5.28, -0.38, 0.07);

  // Balcony south face (v = 10.44, u = 55.17..57.30; east 0.78 m projects clear of the u = 56.52 tower)
  const balcS = new Front(b, P(55.17, 10.44), P(57.30, 10.44)); // len = 2.13
  cutBrickWall(balcS, rect(0, 2.13, FOOT, 5.16), [], 0.14);
  balcS.band(1.35, 2.13, 1.86, 2.02, 0.09, STONE);
  wallCoping(balcS, 1.35, 2.20, 5.16, 5.28, -0.38, 0.07);
  flatRoofBox(b, 55.17, 56.95, 8.68, 10.09, 4.86, 5.04);

  // High cantilevered concrete (`stone`) canopy slab over the east balcony (`y = 6.36..6.56`)
  solid(balcN, -0.14, 2.13, 6.36, 6.56, -2.10, 0.24, STONE);

  // East Tower (`u = 53.16..56.52`, `v = 10.43..16.22`, plus 12 cm proud stair pier `u = 56.64, v = 14.77..16.22`, top `y = 12.26`)
  const towN = new Front(b, P(56.52, 10.43), P(53.16, 10.43)); // len = 3.36, rising above lower roofs from y = 7.78
  cutBrickWall(towN, rect(0, 3.36, 7.78, 12.12), [], 0.16);
  // Two symmetrical projecting stone relief lugs near top corners (`rect/north-east.jpg`)
  towN.box(0.32, 0.50, 11.20, 11.66, 0, 0.09, STONE);
  towN.box(2.86, 3.04, 11.20, 11.66, 0, 0.09, STONE);
  wallCoping(towN, -0.07, 3.43, 12.12, 12.26, -0.38, 0.07);

  // East Tower main east face (`u = 56.52, v = 14.77..10.78`, butt-jointed with towN at v = 10.78)
  const towE = new Front(b, P(56.52, 14.77), P(56.52, 10.78)); // len = 3.99
  cutBrickWall(towE, rect(0, 3.99, FOOT, 12.12), [], 0.16);
  wallCoping(towE, 0, 3.96, 12.12, 12.26, -0.38, 0.07);

  // East Tower 12 cm proud stair-window pier (`u = 56.64, v = 16.22..14.77`, len = 1.45, its 0.35 m slab forms the 12 cm north step)
  const towPierE = new Front(b, P(56.64, 16.22), P(56.64, 14.77)); // len = 1.45, t = 16.22 - v
  const eastStairWin = opening(0.38, 1.20, 1.98, 8.82); // v = 15.84..15.02, 2 panes wide x 18 panes high
  cutBrickWall(towPierE, rect(0, 1.45, FOOT, 12.12), [eastStairWin], 0.18);
  glazeEastStair2x18(towPierE, eastStairWin);
  // Wide overhanging weathered concrete (`stone`) sill slab (`rect/east.jpg`)
  solid(towPierE, 0.16, 1.42, 1.82, 1.98, 0, 0.16, STONE);
  wallCoping(towPierE, 0.38, 1.45, 12.12, 12.26, -0.50, 0.07);

  // East Tower south wall ("no photo", v = 16.22, u = 53.16..56.64: y = -0.50..12.12 on u <= 55.97, y = 9.45..12.12 over SE pier)
  const towS = new Front(b, P(53.16, 16.22), P(56.64, 16.22)); // len = 3.48
  const towSWins: Hole[] = [
    opening(1.00, 1.76, 5.00, 6.20),
    opening(1.00, 1.76, 8.20, 9.40),
  ];
  const towSRing: P2[] = [
    [0, FOOT],
    [2.81, FOOT],
    [2.81, 9.45],
    [3.48, 9.45],
    [3.48, 12.12],
    [0, 12.12],
  ];
  cutBrickWall(towS, towSRing, towSWins, 0.18);
  for (const h of towSWins) glazeGridWindow(towS, h, 1, 2, {sill: true});
  wallCoping(towS, -0.07, 3.55, 12.12, 12.26, -0.38, 0.07);

  // East Tower west upper wall above Main Hall (`u = 53.16, v = 10.78..15.87, y = 10.10..12.12`) & flat roof
  const towW = new Front(b, P(53.16, 10.78), P(53.16, 15.87));
  cutBrickWall(towW, rect(0, 5.09, 10.10, 12.12), [], 0.16);
  wallCoping(towW, 0.03, 5.06, 12.12, 12.26, -0.38, 0.07);
  flatRoofBox(b, 53.51, 56.17, 10.78, 15.87, 11.74, 11.94);

  // South-East Corner Pier (`u = 55.97..56.64, v = 16.22..17.11`, top `y = 9.58`, `rect/east.jpg` left edge)
  const seS = new Front(b, P(55.97, 17.11), P(56.64, 17.11));
  solid(seS, 0, 0.67, FOOT, 9.45, -0.89, 0, BRICK);
  solid(seS, -0.06, 0.73, 9.45, 9.58, -0.89, 0.06, STONE);
}

/** Tall 2x18 vertical white staircase window on the East Tower (`17` bold sash rails + thin central vertical muntin). */
function glazeEastStair2x18(f: Front, h: Hole) {
  const depth = 0.18;
  const bar = 0.076;
  const frameDepth = 0.056;
  const railH = 0.042;
  const muntin = 0.024;
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  f.face(outline(h), [], -depth, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, bar, -depth, -depth + frameDepth, WHITE);

  const it0 = t0 + bar;
  const it1 = t1 - bar;
  const iy0 = h.y0 + bar;
  const iy1 = h.y1 - bar;
  const rows = 18;
  for (let j = 1; j < rows; j++) {
    const y = iy0 + ((iy1 - iy0) * j) / rows;
    solid(f, it0, it1, y - railH / 2, y + railH / 2, -depth, -depth + 0.032, WHITE);
  }
  for (let j = 0; j < rows; j++) {
    const r0 = iy0 + ((iy1 - iy0) * j) / rows + (j === 0 ? 0 : railH / 2);
    const r1 = iy0 + ((iy1 - iy0) * (j + 1)) / rows - (j === rows - 1 ? 0 : railH / 2);
    solid(f, h.t - muntin / 2, h.t + muntin / 2, r0, r1, -depth, -depth + 0.030, WHITE);
  }
}

/**
 * 2 & 3. North-east classroom front + continuous set-back upper strip wall (`v = 5.60, u = 51.87..24.85`)
 * and one-storey projecting north-middle hall/classroom bay (`v = 3.20, u = 38.34..24.85`).
 */
function buildNorthEastAndMiddleFronts(b: BuildingTools) {
  // Unified L-shaped `v = 5.60` wall (`u = 51.87..24.85`, len = 27.02, t = 51.87 - u):
  // full height for u = 51.87..38.34 (t = 0..13.53), stepping above the 1-storey bay (y = 4.60..7.96) for t = 13.53..27.02.
  const neFront = new Front(b, P(51.87, 5.60), P(24.85, 5.60));

  // 13 ground-floor 1x3 small windows on u = 51.87..38.34 (t = 0.39..1.09 + k * 1.02)
  const neGroundHoles: Hole[] = Array.from({length: 13}, (_, k) => {
    const a = +(0.39 + k * 1.02).toFixed(3);
    return opening(a, +(a + 0.70).toFixed(3), 1.40, 2.58);
  });

  // 22 upper white-strip 1x2 windows (t = 0.55 + k * 1.02, u = 51.32..29.90) + 2.60 m blind white panel + 1 end window (u = 26.58)
  const neStripHoles: Hole[] = [
    ...Array.from({length: 22}, (_, k) => ({t: +(0.55 + k * 1.02).toFixed(3), w: 0.72, y0: 5.64, y1: 6.32})),
    {t: 25.29, w: 0.72, y0: 5.64, y1: 6.32},
  ];

  const neRing: P2[] = [
    [0, FOOT],
    [13.53, FOOT],
    [13.53, 4.60],
    [27.02, 4.60],
    [27.02, 7.96],
    [0, 7.96],
  ];
  cutBrickWall(neFront, neRing, [...neGroundHoles, ...neStripHoles], 0.18);

  for (const h of neGroundHoles) glazeSmallGroundWindow(neFront, h, 0.18);
  groundWindowSillCourse(neFront, 0.08, 13.48);
  for (let k = 0; k <= 13; k++) shortGroundPier(neFront, +(0.23 + k * 1.02).toFixed(3));

  // Continuous white window strip cladding (`t = 0..26.85`, 9 cm proud) + small dark round sensor dot on blind panel
  neFront.slab(rect(0, 26.85, 5.52, 6.44), 0, 0.09, WHITE, neStripHoles.map(h => outline(h)));
  solid(neFront, 22.52, 22.64, 6.08, 6.20, 0.09, 0.145, DARK);
  for (const h of neStripHoles) glazeStrip1x2(neFront, h, 0.15);

  wallCoping(neFront, 0.07, 26.95, 7.96, 8.10, -0.38, 0.07);
  flatRoofBox(b, 24.85, 51.87, 5.95, 8.00, 7.60, 7.78);

  // One-storey projecting north-middle bay (`v = 3.20, u = 38.34..24.85`, len = 13.49, t = 38.34 - u, top `y = 4.88`)
  const midBay = new Front(b, P(38.34, 3.20), P(24.85, 3.20));
  const tallHoles: Hole[] = Array.from({length: 5}, (_, k) => {
    const a = +(1.30 + k * 1.24).toFixed(3);
    return opening(a, +(a + 0.86).toFixed(3), 0.86, 3.44);
  });
  const midSmallHoles: Hole[] = Array.from({length: 5}, (_, k) => {
    const a = +(8.46 + k * 1.02).toFixed(3);
    return opening(a, +(a + 0.70).toFixed(3), 1.40, 2.58);
  });

  cutBrickWall(midBay, rect(0, 13.49, FOOT, 4.76), [...tallHoles, ...midSmallHoles], 0.18);

  // 5 tall 1x6 hall windows between 6 tall dark-capped brick piers + continuous sill course
  for (const h of tallHoles) glazeTallMiddleWindow(midBay, h);
  midBay.band(0.96, 7.44, 0.66, 0.76, 0.08, BRICK);
  midBay.band(0.96, 7.44, 0.76, 0.86, 0.10, STONE);
  for (let k = 0; k <= 5; k++) {
    const tc = +(1.10 + k * 1.24).toFixed(3);
    midBay.box(tc - 0.12, tc + 0.12, 0.66, 3.55, 0, 0.14, BRICK);
    midBay.box(tc - 0.135, tc + 0.135, 3.55, 3.64, 0, 0.16, DARK);
  }

  // 5 small 1x3 ground-floor windows on west half of 1-storey bay + 6 short piers + corner zinc drainpipe
  for (const h of midSmallHoles) glazeSmallGroundWindow(midBay, h, 0.18);
  groundWindowSillCourse(midBay, 8.16, 13.44);
  for (let k = 0; k <= 5; k++) shortGroundPier(midBay, +(8.30 + k * 1.02).toFixed(3));
  zincPipe(midBay, 13.36, -0.30, 4.74);
  wallCoping(midBay, -0.07, 13.49, 4.76, 4.88, -0.38, 0.07);

  // East return of 1-storey bay (`u = 38.34, v = 5.60..3.55`, butt-jointed against midBay's 0.35 m slab) & flat roof
  const midEastRet = new Front(b, P(38.34, 5.60), P(38.34, 3.55));
  cutBrickWall(midEastRet, rect(0, 2.05, FOOT, 4.76), [], 0.16);
  wallCoping(midEastRet, 0, 2.02, 4.76, 4.88, -0.38, 0.07);
  flatRoofBox(b, 24.85, 37.99, 3.55, 5.60, 4.42, 4.60);
}

/**
 * 4. North-west two-storey classroom front (`v = 3.20, u = 24.85..7.95`, len = 16.90),
 * east upper step-forward cheek (`u = 24.85, v = 5.60..3.55`), and west buttress pier (`u = 7.95..7.30, v = 2.95..3.20`).
 */
function buildNorthWestClassroomFront(b: BuildingTools) {
  const nwFront = new Front(b, P(24.85, 3.20), P(7.95, 3.20)); // len = 16.90, t = 24.85 - u

  // 16 small 1x3 ground-floor windows (`u = 24.34..23.64` to `u = 9.04..8.34`, i.e. t = 0.51..1.21 + k * 1.02)
  const nwGroundHoles: Hole[] = Array.from({length: 16}, (_, k) => {
    const a = +(0.51 + k * 1.02).toFixed(3);
    return opening(a, +(a + 0.70).toFixed(3), 1.40, 2.58);
  });

  // Uneven upper white strip windows read off `rect/north-west-near.jpg`:
  // 7 windows (`u = 23.64..16.80`, t = 1.21..8.05), 1.28 m blind gap, 4 windows (`u = 15.52..11.68`, t = 9.33..13.17), 3.50 m blind panel
  const nwStripHoles: Hole[] = [
    ...Array.from({length: 7}, (_, k) => {
      const a = +(1.21 + k * 1.02).toFixed(3);
      return opening(a, +(a + 0.72).toFixed(3), 5.64, 6.30);
    }),
    ...Array.from({length: 4}, (_, k) => {
      const a = +(9.33 + k * 1.04).toFixed(3);
      return opening(a, +(a + 0.72).toFixed(3), 5.64, 6.30);
    }),
  ];

  cutBrickWall(nwFront, rect(0, 16.90, FOOT, 7.96), [...nwGroundHoles, ...nwStripHoles], 0.18);

  for (const h of nwGroundHoles) glazeSmallGroundWindow(nwFront, h, 0.18);
  groundWindowSillCourse(nwFront, 0.20, 16.72);
  for (let k = 0; k <= 16; k++) shortGroundPier(nwFront, +(0.35 + k * 1.02).toFixed(3));

  // White strip cladding (`u = 23.78..8.18`, t = 1.07..16.67, 9 cm proud) with slight corbel flare at right end (`t = 16.52..16.69`)
  const nwStripRing: P2[] = [
    [1.07, 5.52],
    [16.52, 5.52],
    [16.68, 5.45],
    [16.68, 6.49],
    [16.52, 6.42],
    [1.07, 6.42],
  ];
  nwFront.slab(nwStripRing, 0, 0.09, WHITE, nwStripHoles.map(h => outline(h)));
  for (const h of nwStripHoles) glazeStrip1x2(nwFront, h, 0.15);

  // Three square stone wall vents (`rect/north-west-near.jpg`) and zinc rainwater pipe near west buttress pier
  for (const [ut, yc] of [
    [4.03, 2.95],
    [4.80, 4.68],
    [6.82, 4.71],
  ] as const) {
    nwFront.box(ut - 0.13, ut + 0.13, yc - 0.13, yc + 0.13, 0, 0.06, STONE);
  }
  zincPipe(nwFront, 16.79, -0.30, 7.94);
  wallCoping(nwFront, -0.07, 16.90, 7.96, 8.10, -0.38, 0.07);

  // East upper cheek wall at u = 24.85, v = 5.60..3.55, y = 4.60..7.96
  const nwCheekE = new Front(b, P(24.85, 5.60), P(24.85, 3.55));
  cutBrickWall(nwCheekE, rect(0, 2.05, 4.60, 7.96), [], 0.16);
  wallCoping(nwCheekE, -0.38, 2.02, 7.96, 8.10, -0.38, 0.07);

  // Full-height brick buttress pier dividing classroom wing from west entrance tower (`u = 7.95..7.30, v = 2.95..3.55`)
  const buttress = new Front(b, P(7.95, 2.95), P(7.30, 2.95));
  solid(buttress, 0, 0.65, FOOT, 8.14, -0.60, 0, BRICK);
  solid(buttress, -0.06, 0.65, 8.14, 8.26, -0.62, 0.06, STONE);

  flatRoofBox(b, 7.30, 24.50, 3.55, 8.00, 7.60, 7.78);
}

/**
 * 5. West entrance tower (`v = 2.28..8.00, u = 7.30..3.97`, top `y = 10.06`):
 * double dark entrance doors, cantilevered concrete canopy, stoop cheek blocks, and 2x2 casement window.
 */
function buildWestEntranceTower(b: BuildingTools) {
  const westEnt = new Front(b, P(7.30, 2.28), P(3.97, 2.28)); // len = 3.33, t = 7.30 - u
  const door = opening(0.80, 2.50, 0.04, 2.32); // u = 6.50..4.80
  const upperWin = opening(0.65, 2.69, 4.92, 6.22); // u = 6.65..4.61

  cutBrickWall(westEnt, rect(0, 3.33, FOOT, 9.92), [door, upperWin], 0.20);
  buildDoubleEntranceDoor(westEnt, door);
  glazeWestCasement2x2(westEnt, upperWin);

  // Stone threshold step, left and right stone-capped brick stoop cheek blocks, and cantilevered concrete canopy
  westEnt.box(0.72, 2.58, FOOT, 0.04, 0, 0.42, STONE);
  westEnt.box(0.00, 0.78, FOOT, 1.72, 0, 0.46, BRICK);
  westEnt.box(-0.03, 0.81, 1.72, 1.86, 0, 0.50, STONE);
  westEnt.box(0.00, 0.92, FOOT, 0.52, 0.46, 1.05, BRICK);
  westEnt.box(-0.03, 0.95, 0.52, 0.62, 0.46, 1.08, STONE);
  westEnt.box(2.52, 3.33, FOOT, 1.86, 0, 0.36, BRICK);
  westEnt.box(2.49, 3.33, 1.86, 2.02, 0, 0.40, STONE);
  solid(westEnt, -0.05, 3.33, 2.52, 2.70, 0, 0.95, STONE);
  solid(westEnt, 1.56, 1.74, 2.43, 2.52, 0.08, 0.24, WHITE);

  // Square stone wall vent below first-floor window and 4 tiny vertical brick vent ribs near tower top
  westEnt.box(1.54, 1.80, 4.42, 4.68, 0, 0.06, STONE);
  westEnt.dentils(1.48, 1.86, 9.10, 9.34, 0.095, 0.55, 0.05, STONE);
  wallCoping(westEnt, -0.07, 3.33, 9.92, 10.06, -0.38, 0.07);

  // East return wall of West Entrance Tower (`u = 7.30`: lower `v = 2.95..2.63` + upper `v = 8.00..2.63, y = 7.78..9.92`)
  const weEast = new Front(b, P(7.30, 8.00), P(7.30, 2.63)); // len = 5.37
  const weEastRing: P2[] = [
    [0, 7.78],
    [5.05, 7.78],
    [5.05, FOOT],
    [5.37, FOOT],
    [5.37, 9.92],
    [0, 9.92],
  ];
  cutBrickWall(weEast, weEastRing, [], 0.16);
  wallCoping(weEast, 0, 5.34, 9.92, 10.06, -0.38, 0.07);

  // West upper return wall above West Stair Block (`u = 3.97, v = 2.63..5.55, y = 8.05..9.92`) & flat roof
  const weWest = new Front(b, P(3.97, 2.63), P(3.97, 5.55));
  cutBrickWall(weWest, rect(0, 2.92, 8.05, 9.92), [], 0.16);
  wallCoping(weWest, 0.03, 2.92, 9.92, 10.06, -0.38, 0.07);
  flatRoofBox(b, 4.32, 6.95, 2.63, 8.00, 9.55, 9.75);
}

/** First-floor 2x2 casement window on the West Entrance Tower (4 white sash frames, each divided into 1x2 panes). */
function glazeWestCasement2x2(f: Front, h: Hole) {
  const depth = 0.20;
  const outer = 0.078;
  const postW = 0.105;
  const railH = 0.095;
  const sash = 0.044;
  const muntin = 0.026;

  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  f.face(outline(h), [], -depth, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, outer, -depth, -depth + 0.060, WHITE);

  const inL = t0 + outer;
  const inR = t1 - outer;
  const inB = h.y0 + outer;
  const inT = h.y1 - outer;
  const midT = (inL + inR) / 2;
  const midY = (inB + inT) / 2;

  solid(f, midT - postW / 2, midT + postW / 2, inB, inT, -depth, -depth + 0.058, WHITE);
  solid(f, inL, midT - postW / 2, midY - railH / 2, midY + railH / 2, -depth, -depth + 0.058, WHITE);
  solid(f, midT + postW / 2, inR, midY - railH / 2, midY + railH / 2, -depth, -depth + 0.058, WHITE);

  for (const [a, e] of [
    [inL, midT - postW / 2],
    [midT + postW / 2, inR],
  ] as const) {
    for (const [b0, b1] of [
      [inB, midY - railH / 2],
      [midY + railH / 2, inT],
    ] as const) {
      closedFrameRect(f, a, e, b0, b1, sash, -depth, -depth + 0.036, WHITE);
      const ym = (b0 + b1) / 2;
      solid(f, a + sash, e - sash, ym - muntin / 2, ym + muntin / 2, -depth, -depth + 0.030, WHITE);
    }
  }
}

/**
 * 6 & 9a-b. West projecting stair block (`u = -0.02..3.97, v = 0.00..5.55`, top `y = 8.36`) with tall 3x14 stair window,
 * and tall west tower (`u = -0.51..4.50, v = 5.55..8.15`, top `y = 11.82`).
 */
function buildWestStairAndTallTower(b: BuildingTools) {
  // North front of West Stair Block (`v = 0.00, u = 3.97..-0.02`, len = 3.99, t = 3.97 - u)
  const stairN = new Front(b, P(3.97, 0.00), P(-0.02, 0.00));
  const tallStairWin = opening(1.19, 2.79, 2.02, 7.52); // centred 1.60 m x 5.50 m, 3x14 panes
  cutBrickWall(stairN, rect(0, 3.99, FOOT, 8.22), [tallStairWin], 0.20);
  glazeWestStair3x14(stairN, tallStairWin);
  stairN.band(0, 3.99, FOOT, 0.55, 0.06, BRICK);
  stairN.band(-0.09, 4.05, 1.86, 2.02, 0.10, STONE);
  wallCoping(stairN, -0.07, 4.06, 8.22, 8.36, -0.38, 0.07);

  // East return of West Stair Block (`u = 3.97, v = 2.28..0.35`, butt-jointed against stairN's 0.35 m slab)
  const stairE = new Front(b, P(3.97, 2.28), P(3.97, 0.35));
  cutBrickWall(stairE, rect(0, 1.93, FOOT, 8.22), [], 0.16);
  stairE.band(0, 2.28, FOOT, 0.55, 0.06, BRICK);
  stairE.band(0, 2.28, 1.86, 2.02, 0.10, STONE);
  wallCoping(stairE, 0, 1.90, 8.22, 8.36, -0.38, 0.07);

  // West face of West Stair Block ("no photo", u = -0.02, v = 0.35..5.55, len = 5.20)
  const stairW = new Front(b, P(-0.02, 0.35), P(-0.02, 5.55));
  const stairWWins: Hole[] = [
    opening(1.15, 2.15, 1.40, 2.65),
    opening(3.15, 4.15, 1.40, 2.65),
    opening(1.15, 2.15, 5.00, 6.25),
    opening(3.15, 4.15, 5.00, 6.25),
  ];
  cutBrickWall(stairW, rect(0, 5.20, FOOT, 8.22), stairWWins, 0.18);
  for (const h of stairWWins) glazeGridWindow(stairW, h, 2, 2, {sill: true});
  wallCoping(stairW, 0.03, 5.20, 8.22, 8.36, -0.38, 0.07);
  flatRoofBox(b, 0.33, 3.97, 0.35, 5.55, 7.86, 8.04);

  // Tall West Tower (`u = -0.51..4.50, v = 5.55..8.15`, top `y = 11.82`)
  // North face at v = 5.55: full height on the 0.49 m west jut (`u = -0.02..-0.51`), y >= 8.05 over stair block, y >= 9.75 over entrance tower
  const wTowN = new Front(b, P(4.50, 5.55), P(-0.51, 5.55)); // len = 5.01
  const wTowNRing: P2[] = [
    [0, 9.75],
    [0.53, 9.75],
    [0.53, 8.05],
    [4.52, 8.05],
    [4.52, FOOT],
    [5.01, FOOT],
    [5.01, 11.68],
    [0, 11.68],
  ];
  cutBrickWall(wTowN, wTowNRing, [], 0.16);
  wTowN.box(0.24, 0.40, 10.96, 11.40, 0, 0.08, STONE);
  wallCoping(wTowN, -0.07, 5.08, 11.68, 11.82, -0.38, 0.07);

  // West face of Tall West Tower ("no photo", u = -0.51, v = 5.90..7.80, len = 1.90, butt-jointed between north & south tower walls)
  const wTowW = new Front(b, P(-0.51, 5.90), P(-0.51, 7.80));
  const wTowWWins: Hole[] = [
    opening(0.55, 1.35, 2.00, 3.20),
    opening(0.55, 1.35, 5.20, 6.40),
    opening(0.55, 1.35, 8.40, 9.60),
  ];
  cutBrickWall(wTowW, rect(0, 1.90, FOOT, 11.68), wTowWWins, 0.18);
  for (const h of wTowWWins) glazeGridWindow(wTowW, h, 1, 2, {sill: true});
  wallCoping(wTowW, 0.03, 1.87, 11.68, 11.82, -0.38, 0.07);

  // South face of Tall West Tower (`v = 8.15, u = -0.51..4.50`: full height on 0.45 m west jut `u = -0.51..-0.06`, y >= 10.10 over Main Hall)
  const wTowS = new Front(b, P(-0.51, 8.15), P(4.50, 8.15)); // len = 5.01
  const wTowSRing: P2[] = [
    [0, FOOT],
    [0.45, FOOT],
    [0.45, 10.10],
    [5.01, 10.10],
    [5.01, 11.68],
    [0, 11.68],
  ];
  cutBrickWall(wTowS, wTowSRing, [], 0.16);
  wallCoping(wTowS, -0.07, 5.08, 11.68, 11.82, -0.38, 0.07);

  // East upper face of Tall West Tower (`u = 4.50, v = 7.80..5.90, y = 9.75..11.68`) & flat roof
  const wTowE = new Front(b, P(4.50, 7.80), P(4.50, 5.90));
  cutBrickWall(wTowE, rect(0, 1.90, 9.75, 11.68), [], 0.16);
  wallCoping(wTowE, 0.03, 1.87, 11.68, 11.82, -0.38, 0.07);
  flatRoofBox(b, -0.16, 4.15, 5.90, 7.80, 11.30, 11.50);
}

/** Tall 3x14 vertical white staircase window on the West Stair Block (2 bold full-height mullions + 13 horizontal bars per bay). */
function glazeWestStair3x14(f: Front, h: Hole) {
  const depth = 0.20;
  const bar = 0.082;
  const frameDepth = 0.062;
  const mullionW = 0.072;
  const muntin = 0.030;

  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  f.face(outline(h), [], -depth, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, bar, -depth, -depth + frameDepth, WHITE);

  const inL = t0 + bar;
  const inR = t1 - bar;
  const inB = h.y0 + bar;
  const inT = h.y1 - bar;
  const bayW = (inR - inL - 2 * mullionW) / 3;

  for (const i of [1, 2]) {
    const p0 = inL + bayW * i + mullionW * (i - 1);
    solid(f, p0, p0 + mullionW, inB, inT, -depth, -depth + 0.054, WHITE);
  }
  const rows = 14;
  for (let bIdx = 0; bIdx < 3; bIdx++) {
    const a = inL + bIdx * (bayW + mullionW);
    const e = a + bayW;
    for (let j = 1; j < rows; j++) {
      const y = inB + ((inT - inB) * j) / rows;
      solid(f, a, e, y - muntin / 2, y + muntin / 2, -depth, -depth + 0.031, WHITE);
    }
  }
}

/**
 * 8, 9c & 10. Main hall block (`u = -0.06..53.16`, `v = 8.00..14.96` west / `v = 8.00..17.40` east, top `y = 10.46`)
 * and one-storey south garden annex (`u = 29.58..38.37, v = 17.40..19.20`, top `y = 4.40`).
 */
function buildMainHallAndSouthSide(b: BuildingTools) {
  // Main Hall upper north parapet (`v = 8.00, u = 53.16..4.50`: y = 7.78..10.32 to u = 7.30, y = 9.75..10.32 behind West Entrance Tower)
  const hallN = new Front(b, P(53.16, 8.00), P(4.50, 8.00)); // len = 48.66
  const hallNRing: P2[] = [
    [0, 7.78],
    [45.86, 7.78],
    [45.86, 9.75],
    [48.66, 9.75],
    [48.66, 10.32],
    [0, 10.32],
  ];
  cutBrickWall(hallN, hallNRing, [], 0.16);
  hallRibbedCourses(hallN, -0.06, 45.86);
  wallCoping(hallN, -0.07, 48.66, 10.32, 10.46, -0.38, 0.07);

  // Main Hall north-east upper return (`u = 53.16, v = 10.43..8.35, y = 7.78..10.32`, seen in `photos/corner-ne.jpg`)
  const hallNE = new Front(b, P(53.16, 10.43), P(53.16, 8.35)); // len = 2.08
  cutBrickWall(hallNE, rect(0, 2.08, 7.78, 10.32), [], 0.16);
  hallRibbedCourses(hallNE, 0, 2.43);
  wallCoping(hallNE, 0, 2.05, 10.32, 10.46, -0.38, 0.07);

  // Main Hall south-east return (`u = 53.16, v = 17.40..16.22, y = -0.50..10.32`)
  const hallSE = new Front(b, P(53.16, 17.40), P(53.16, 16.22));
  cutBrickWall(hallSE, rect(0, 1.18, FOOT, 10.32), [], 0.16);
  hallRibbedCourses(hallSE, 0, 1.18);
  wallCoping(hallSE, 0.35, 1.18, 10.32, 10.46, -0.38, 0.07);

  // Main Hall west end wall ("no photo", u = -0.06, v = 8.15..14.61, len = 6.46, butt-jointed at v = 14.61)
  const hallW = new Front(b, P(-0.06, 8.15), P(-0.06, 14.61));
  const hallWWins: Hole[] = [1.25, 3.25, 5.25].flatMap(tc => [
    {t: tc, w: 1.30, y0: 0.90, y1: 3.20},
    {t: tc, w: 1.30, y0: 5.00, y1: 7.30},
  ]);
  cutBrickWall(hallW, rect(0, 6.46, FOOT, 10.32), hallWWins, 0.18);
  for (const h of hallWWins) glazeGridWindow(hallW, h, 2, 3, {sill: true});
  hallRibbedCourses(hallW, 0, 6.81);
  wallCoping(hallW, 0.03, 6.43, 10.32, 10.46, -0.38, 0.07);

  // Main Hall south-west garden wall ("no photo", v = 14.96, u = -0.06..29.93, len = 29.99, closing the re-entrant corner at u = 29.58..29.93)
  const hallSW = new Front(b, P(-0.06, 14.96), P(29.93, 14.96));
  const swCols = Array.from({length: 9}, (_, k) => +(2.10 + k * 3.18).toFixed(2));
  const hallSWWins: Hole[] = swCols.flatMap(tc => [
    {t: tc, w: 1.76, y0: 0.90, y1: 3.30},
    {t: tc, w: 1.76, y0: 5.00, y1: 7.40},
  ]);
  cutBrickWall(hallSW, rect(0, 29.99, FOOT, 10.32), hallSWWins, 0.18);
  for (const h of hallSWWins) glazeGridWindow(hallSW, h, 2, 3, {sill: true});
  hallRibbedCourses(hallSW, 0, 29.64);
  wallCoping(hallSW, -0.07, 29.99, 10.32, 10.46, -0.38, 0.07);

  // Main Hall south step-out west return ("no photo", u = 29.58, v = 14.96..17.05, len = 2.09, butt-jointed at v = 17.05)
  const hallStepW = new Front(b, P(29.58, 14.96), P(29.58, 17.05));
  const stepWins: Hole[] = [
    {t: 1.05, w: 1.00, y0: 0.90, y1: 3.30},
    {t: 1.05, w: 1.00, y0: 5.00, y1: 7.40},
  ];
  cutBrickWall(hallStepW, rect(0, 2.09, FOOT, 10.32), stepWins, 0.18);
  for (const h of stepWins) glazeGridWindow(hallStepW, h, 1, 3, {sill: true});
  hallRibbedCourses(hallStepW, 0, 2.44);
  wallCoping(hallStepW, 0.07, 2.06, 10.32, 10.46, -0.38, 0.07);

  // Main Hall south-east L-shaped garden wall ("no photo", v = 17.40, u = 29.58..52.81, len = 23.23):
  // starts at y = 4.28 behind the 1-storey south annex (t = 0..8.79) and full height y = -0.50..10.32 for t = 8.79..23.23.
  const hallSEast = new Front(b, P(29.58, 17.40), P(52.81, 17.40));
  const seUpperBehindAnnex: Hole[] = [1.85, 4.40, 6.95].map(tc => ({t: tc, w: 1.72, y0: 5.00, y1: 7.40}));
  const seFullCols = [10.45, 13.15, 15.85, 18.55, 21.25];
  const seFullWins: Hole[] = seFullCols.flatMap(tc => [
    {t: tc, w: 1.66, y0: 0.90, y1: 3.30},
    {t: tc, w: 1.66, y0: 5.00, y1: 7.40},
  ]);
  const hallSERing: P2[] = [
    [0, 4.28],
    [8.79, 4.28],
    [8.79, FOOT],
    [23.23, FOOT],
    [23.23, 10.32],
    [0, 10.32],
  ];
  cutBrickWall(hallSEast, hallSERing, [...seUpperBehindAnnex, ...seFullWins], 0.18);
  for (const h of [...seUpperBehindAnnex, ...seFullWins]) glazeGridWindow(hallSEast, h, 2, 3, {sill: true});
  hallRibbedCourses(hallSEast, -0.06, 23.58);
  wallCoping(hallSEast, -0.07, 23.65, 10.32, 10.46, -0.38, 0.07);

  // Flat `slate` roof decks over Main Hall (sealing v = 8.15..14.61 across the whole hall and v = 14.61..17.05 on the SE hall wing)
  flatRoofBox(b, 0.29, 4.50, 8.15, 8.35, 9.92, 10.10);
  flatRoofBox(b, 0.29, 52.81, 8.35, 14.61, 9.92, 10.10);
  flatRoofBox(b, 29.93, 52.81, 14.61, 17.05, 9.92, 10.10);

  // South 1-Storey Annex ("no photo", u = 29.58..38.37, v = 17.40..19.20, top `y = 4.40`)
  const annexS = new Front(b, P(29.58, 19.20), P(38.37, 19.20)); // len = 8.79
  const annexWins: Hole[] = [1.35, 3.38, 5.41, 7.44].map(tc => ({t: tc, w: 1.32, y0: 0.90, y1: 2.80}));
  cutBrickWall(annexS, rect(0, 8.79, FOOT, 4.28), annexWins, 0.18);
  for (const h of annexWins) glazeGridWindow(annexS, h, 2, 2, {sill: true});
  wallCoping(annexS, -0.07, 8.86, 4.28, 4.40, -0.38, 0.07);

  const annexW = new Front(b, P(29.58, 17.05), P(29.58, 18.85));
  cutBrickWall(annexW, rect(0, 1.80, FOOT, 4.28), [], 0.16);
  wallCoping(annexW, 0.35, 1.77, 4.28, 4.40, -0.38, 0.07);

  const annexE = new Front(b, P(38.37, 18.85), P(38.37, 17.40));
  cutBrickWall(annexE, rect(0, 1.45, FOOT, 4.28), [], 0.16);
  wallCoping(annexE, 0.03, 1.45, 4.28, 4.40, -0.38, 0.07);

  flatRoofBox(b, 29.93, 38.02, 17.40, 18.85, 3.94, 4.12);
}

/**
 * 6, 7e & 11. East and west Amsterdam School chimneys (`y = 16.40`, each with asymmetric east-cantilevered concrete
 * collar slab and dark top smoke vents) plus small rooftop hatch and main-hall ventilator curbs (`aerial-north-up.jpg`).
 */
function buildChimneysAndRoofFeatures(b: BuildingTools) {
  for (const [u0, u1, v0, v1] of [
    [3.60, 4.85, 7.75, 9.00], // West chimney (`u = 4, v = 8.5`)
    [52.05, 53.30, 10.35, 11.60], // East chimney (`u = 52..53.3, v = 10.4..11.6`)
  ] as const) {
    const cf = new Front(b, P(u1, v0), P(u0, v0)); // facing north (-v), len = 1.25, t = u1 - u
    const w = u1 - u0;
    const d = v1 - v0;
    // Lower shaft seated into roofs (`y = 9.75..14.96`)
    solid(cf, 0, w, 9.75, 14.96, -d, 0, BRICK);
    // Asymmetric cantilevered concrete (`stone`) collar slab (`y = 14.96..15.18`, projecting 0.56 m east: t = -0.56)
    solid(cf, -0.56, w + 0.10, 14.96, 15.18, -d - 0.14, 0.10, STONE);
    // Upper brick crown (`y = 15.18..16.28`), dark smoke vent slots on north/east faces, and flat stone cap (`16.28..16.40`)
    solid(cf, 0, w, 15.18, 16.28, -d, 0, BRICK);
    for (const dt of [0.24, 0.72]) {
      for (const dy of [15.72, 15.98]) {
        solid(cf, dt, dt + 0.22, dy, dy + 0.16, 0, 0.055, DARK);
        solid(cf, -0.055, 0, dy, dy + 0.16, -(dt + 0.22), -dt, DARK);
      }
    }
    solid(cf, -0.06, w + 0.06, 16.28, 16.40, -d - 0.06, 0.06, STONE);
  }

  // Small square roof hatch on the `y = 4.60` north-middle 1-storey bay roof (`aerial-north-up.jpg`)
  const hatch = new Front(b, P(36.30, 4.00), P(35.40, 4.00));
  solid(hatch, 0, 0.90, 4.60, 4.74, -0.90, 0, STONE);
  solid(hatch, -0.05, 0.95, 4.74, 4.82, -0.95, 0.05, WHITE);

  // Low rooftop ventilator curbs along the `y = 10.10` main hall flat roof (`aerial-north-up.jpg`)
  for (const [u, v] of [
    [6.5, 11.4],
    [8.2, 11.1],
    [18.8, 10.2],
    [20.4, 10.0],
    [21.6, 13.8],
    [31.5, 11.4],
    [41.5, 11.2],
    [43.8, 11.0],
    [46.2, 10.8],
  ] as const) {
    const vf = new Front(b, P(u + 0.30, v - 0.30), P(u - 0.30, v - 0.30));
    solid(vf, 0, 0.60, 10.10, 10.24, -0.60, 0, STONE);
    solid(vf, -0.05, 0.65, 10.24, 10.32, -0.65, 0.05, WHITE);
  }
}
