/**
 * Floraweg 170, Amsterdam-Noord: two-storey flat-roofed secondary school of 1980 with dark brown brick piers,
 * recessed painted mural panels in pale blue, fresh green and off-white carrying large relief and cut-out flowers,
 * and a taller rear sports hall (BAG pand 0363100012117753).
 *
 * Plan frame `P(u, v)` (`floraweg-170-frame.ts`): `u` runs west to east along the Floraweg (`u = 21.20..64.97` on the
 * south street front, `u = 9.28` on the main west wall, `u = 0.00` on the sports hall's west locker wing); `v` runs
 * south to north from the Floraweg (`v = 0.00`) to the sports hall's north wall (`v = 65.25`). All grounded walls run
 * down to `y = -0.48`.
 *
 * What was read per wall and roof, and from which photo:
 *
 * 1. Main south front — west stretch (`v = 0.00, u = 21.20..53.00`, `len = 31.80 m`, `y = 7.50`), read from
 *    `rect/south-left.jpg`, `rect/south-left-2.jpg`, `rect/south-left-2020.jpg`, `rect/south-left-2021.jpg` (`t = u - 21.2`),
 *    `rect/south-right.jpg`, `rect/south-right-2020.jpg` (`t = u - 43.0`), `photos/south-1.jpg` and `photos/south-west.jpg`:
 *    - Five brown brick piers standing ~0.28 m proud of four recessed panel-and-window bays, topped by a 0.12 m white
 *      roof coping (`y = 7.38..7.50`):
 *      - Pier S1 (`u = 21.20..22.75`, `1.55 m`): white rainwater pipe at `u = 21.75`.
 *      - Bay S1 (`u = 22.75..28.98`, `6.23 m`): low brick base (`y <= 0.63`) and grey stone sill; 3-section ground window
 *        (`y = 0.63..2.76`: left 2.33 m with two dark-blue lower casements under one wide transom pane, middle 2.58 m
 *        picture pane, right 1.08 m two stacked dark-blue casements); spandrel (`y = 2.77..4.32`) green on left, white in
 *        middle, pale blue on right, with a cut-out green flower overlapping Pier S1 (`u = 22.85, y = 3.12`) and a large
 *        cut-out pale-blue flower overlapping Pier S2 (`u = 28.82, y = 3.88`); stepped L-shaped first-floor window
 *        (left 2 dark-blue casements `y = 4.38..5.74` under a green/white drop panel `y = 5.75..7.38` with green leaf
 *        relief, middle picture pane and right 2-stacked dark-blue casements `y = 4.38..6.64` under a pale-blue header).
 *      - Pier S2 (`u = 28.98..31.32`, `2.34 m`): plain brown brick.
 *      - Bay S2 (`u = 31.32..35.92`, `4.60 m`): 2-section windows on both storeys (`y = 0.63..2.76` and `y = 4.38..6.64`,
 *        left half having two dark-blue lower casements under a wide glass transom light, right half an undivided picture
 *        pane); spandrel and top header pale blue on the left and fresh green on the right, with a blue spandrel blossom,
 *        a cut-out green spandrel flower at the right edge (`u = 35.75, y = 3.85`, `photos/south-1.jpg`), and a cut-out
 *        5-petal green flower at the top-right (`u = 35.52, y = 7.06`) rising slightly above the roof line to `y = 7.64`.
 *      - Pier S3 (`u = 35.92..38.12`, `2.20 m`): white rainwater pipe near its right edge at `u = 37.90`.
 *      - Bay S3 (`u = 38.12..42.85`, `4.73 m`): same 2-section ground and first-floor window assemblies as Bay S2; spandrel
 *        fresh green on the left half and off-white on the right half with green flower and leaf reliefs; green top header
 *        with white blossom accent.
 *      - Pier S4 (`u = 42.85..45.05`, `2.20 m`): plain brown brick.
 *      - Bay S4 (`u = 45.05..51.30`, `6.25 m`): same 3-section ground window and stepped L-shaped first-floor window as
 *        Bay S1; pale-blue spandrel and L-shaped upper panel with blue leaf spray and two large white-and-blue flowers
 *        (`u = 50.30, y = 3.62` and `u = 46.35, y = 6.55`).
 *      - Pier S5 (`u = 51.30..53.00`, `1.70 m`): white rainwater pipe at `u = 52.45`.
 *
 * 2. Recessed south entrance (`v = 1.30, u = 53.00..57.19`, `1.30 m` step back, `y = 7.50`), with brick side cheeks at
 *    `u = 53.00` and `u = 57.19`, read from `rect/south-right.jpg`, `rect/south-right-2020.jpg`, `photos/south-2.jpg` and
 *    `photos/south-east.jpg`:
 *    - Full-height painted mural wall (green around the lower right and door, off-white at mid-left, pale blue across the
 *      upper half) holding dark-blue double entrance doors (`u = 54.45..56.02, y = 0.00..2.24`) with white outer frame,
 *      letterplate and small white lamp above, plus a square-ish 2-pane white-framed upper window (`u = 54.45..56.02,
 *      y = 4.58..6.20`) and three large green, blue and white flowers.
 *
 * 3. Main south front — east stretch (`v = 0.00, u = 57.19..64.97`, `len = 7.78 m`, `y = 7.50`), read from
 *    `rect/south-right.jpg`, `photos/south-2.jpg` and `photos/south-east.jpg`:
 *    - Wide solid brown brick Pier S6 (`u = 57.19..61.48`, `4.29 m`); recessed 1.80 m door bay (`u = 61.48..63.28`) with
 *      dark-blue double doors (`y = 0.00..2.22`) below a tall green, off-white and pale-blue mural panel carrying a small
 *      grey vent and two blue flowers; south-east corner Pier S7 (`u = 63.28..64.97`, `1.69 m`) with white rainwater pipe
 *      and dark lower boot at `u = 64.30`.
 *
 * 4. East wall of the two-storey main block (`u = 64.97, v = 0.00..31.40`, `len = 31.40 m`, `y = 7.50`), read from
 *    `rect/east.jpg`, `rect/east-2020.jpg`, `rect/east-2021.jpg` and `photos/east.jpg`:
 *    - Corner Pier E1 (`v = 0.00..2.75`) carrying a bold pale-blue curved U-mark on its upper brickwork (`y = 5.45..7.12`).
 *    - Bay E1 (`v = 2.75..7.45`, `4.70 m`): 2-section ground window (`y = 0.63..2.76`), green/white spandrel with green
 *      blossom and leaf reliefs, stepped L-shaped first-floor window (`y = 4.38..5.74` left, `4.38..6.64` right), and a
 *      giant ~2.2 m cut-out green flower at `v = 3.55, y = 6.92` overlapping Pier E1 and rising to `y = 8.07`.
 *    - Pier E2 (`v = 7.45..9.95`, `2.50 m`) with white rainwater pipe at `v = 8.55`.
 *    - Bay E2 (`v = 9.95..16.25`, `6.30 m`): ground-floor dark-blue single door with glazed fanlight (`v = 10.01..11.11,
 *      y = 0.00..2.76`), 1.28 m recessed brown brick pillar, and 2-section right window (`v = 12.39..16.20`); pale-blue
 *      spandrel and L-shaped upper panel with a large cut-out pale-blue flower at `v = 10.15, y = 6.55` overlapping Pier E2.
 *    - Pier E3 (`v = 16.25..18.75`, `2.50 m`): plain brown brick.
 *    - Bay E3 (`v = 18.75..22.35`, `3.60 m`): ground-floor dark-blue single door with fanlight (`v = 18.81..19.87`) beside
 *      an undivided picture window (`v = 19.95..22.30`); pale-blue/white spandrel; first-floor 2-stacked dark-blue casements
 *      beside a tall picture window (`y = 4.38..6.64`); pale-blue header.
 *    - Narrow Pier E4 (`v = 22.35..23.80`, `1.45 m`) with white rainwater pipe and dark lower boot at `v = 23.10`.
 *    - Bay E4 (`v = 23.80..29.45`, `5.65 m`): mirrored classroom bay (2-stacked dark-blue casements on left, picture pane in
 *      middle, 2 lower dark-blue casements on right; first-floor right half stepped down to `y = 5.74` under a green drop
 *      panel); blue-to-green spandrel and green upper panel with two large green flowers.
 *    - Pier E5 (`v = 29.45..31.40`, `1.95 m`): north-east corner pier of the two-storey block.
 *
 * 5. East wall of the one-storey north-east wing (`u = 64.97, v = 31.40..46.12`, `len = 14.72 m`, `y = 3.90`), read from
 *    `photos/east.jpg` and `FACTS.md`:
 *    - Three brown brick piers (middle pier with white rainwater pipe at `v = 38.85`) and two recessed classroom window
 *      bays (`y = 0.63..2.76`) under pale-blue painted header panels (`y = 2.77..3.78`) and a white roof coping (`3.78..3.90`).
 *
 * 6. South-west step-back walls (`v = 12.02, u = 9.28..22.54`; pocket `v = 7.82..12.02, u = 21.20..22.54`; west brick flank
 *    `u = 21.20, v = 0.00..7.82`, `y = 7.50`), read from `photos/south-west.jpg`, `photos/south-west-far.jpg` and
 *    `photos/west.jpg`:
 *    - Solid brown brick flank `u = 21.20, v = 0.00..7.82`; 1.34 m pocket with pale-blue corridor window bay at `u = 22.54`;
 *      corner Pier SW1 (`u = 9.28..12.08`) carrying the square white sign board (`1.30 x 1.50 m`) with its blue P/J mark;
 *      recessed green-and-blue classroom bay (`u = 12.08..20.64`) with a large white-and-green flower beside Pier SW1 and
 *      4-pane horizontal window strips; right brick Pier SW2 (`u = 20.64..22.54`).
 *
 * 7. West wall of the two-storey main block (`u = 9.28, v = 31.40..12.02`, `len = 19.38 m`, `y = 7.50`) and one-storey
 *    north-west block (`u = 9.27..10.21, v = 31.40..43.80`, `y = 5.10`), read from `photos/west.jpg`, `photos/west-far.jpg`
 *    and `aerial-north-up.jpg`:
 *    - Two-storey west wall: three brown brick piers (white rainwater pipes at `v = 22.85` and `v = 12.95`) flanking two
 *      6.50 m recessed classroom bays (north bay green-and-blue, south bay pale blue, with relief flowers).
 *    - One-storey north-west block (`y = 5.10`): 0.94 m recessed schoolyard entrance (`u = 10.21, v = 31.77..35.99`) with
 *      dark-blue double doors, plus a green/blue classroom window bay (`v = 35.99..43.80`).
 *
 * 8. Sports hall (`u = 4.30..29.21, v = 43.80..65.25`, `y = 9.30`) and its west (`u = 0.00..4.30, v = 48.50..60.20`) and
 *    east (`u = 29.21..33.51, v = 48.41..60.20`) one-storey wings (`y = 5.20`):
 *    - North wall (`v = 65.25`), read from `photos/north.jpg`: dark brown brick base (`y <= 3.50`) and corner piers,
 *      four pale grey-green metal panel bays (`copper`, `y = 3.50..9.18`) divided by three vertical recessed pipe channels
 *      with metal downpipes, and metal roof coping (`y = 9.18..9.30`).
 *    - South and west upper walls of the sports hall, read from `photos/west-far.jpg`, `photos/west.jpg` and
 *      `aerial-north-up.jpg`: brown brick corner pier at `u = 4.30`, white-and-blue south mural panels above `y = 5.10`,
 *      and west horizontal clerestory window strip (`y = 5.42..6.22`) under a green-and-blue upper fascia.
 *    - East wall of the sports hall and the one-storey west and east locker wings: no photo (seen only from the air in
 *      `aerial-north-up.jpg`) — kept simple with matching clerestory/locker windows and brick walls.
 *
 * 9. Rear north walls and upper step-up walls of the main, north-east and north-west blocks (`v = 46.12`, `v = 43.80`,
 *    `v = 31.40`, `u = 53.00`, `u = 34.80`): no photo — plain brown brick with simple recessed windows and stone sills.
 *
 * 10. Roofs (`FACTS.md` laser survey and `aerial-north-up.jpg`):
 *     - Flat `slate` roof slabs ending 5 cm inside every outer wall face behind 0.12 m `white` (or `copper`) copings;
 *       two-stepped grey-green metal plant room (`u = 32.0..46.8, v = 14.5..17.2`, `y = 10.00` and `11.20`), three simple
 *       0.8 m `copper` air duct boxes, and five low square roof skylights on the main roof.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, opening, outline, rect, type Col, type Hole, type P2} from './masonry-front-kit';
import {P} from './floraweg-170-frame';
import {backFace, solid} from './shell-front-kit';

// Allowed palette names from FACTS.md only
const BRICK: Col = 'brick';
const WHITE: Col = 'white';
const BLUE: Col = 'blue';
const GREEN: Col = 'green';
const MURAL: Col = 'concrete'; // the white ground of the painted sheets
const PALE_BLUE: Col = 'pink'; // palette name only: thin blue wash
const PALE_GREEN: Col = 'ochre'; // palette name only: thin green wash
const BLUE_INK: Col = 'gold'; // palette name only: drawn flowers on blue and white
const GREEN_INK: Col = 'bronze'; // palette name only: drawn flowers on green
const NAVY: Col = 'red'; // DARK BLUE (#263257): doors, inner casement frames, logo stem
const STONE: Col = 'stone';
const METAL: Col = 'copper'; // Pale grey-green metal of sports hall, plant room, pipes and ducts
const ROOF: Col = 'slate';
const DARK: Col = 'dark';
const GLASS: Col = 'glass';

const FOOT = -0.48;
const REVEAL_BEHIND_GLASS = 0.006;

/** Depth of recessed bay brick wall behind outer face of brick piers (5.5 cm proud panels stand ~0.28 m behind piers). */
const BAY_RECESS = 0.33;
const PIER_DEPTH = BAY_RECESS + 0.35; // 0.68 m total pier depth so back face aligns with 0.35 m bay walls

const Y_MAIN = 7.50;
const Y_NE = 3.90;
const Y_NW = 5.10;
const Y_GYM = 9.30;
const Y_WING = 5.20;
const COPING_H = 0.12;

export function buildFloraweg170(b: BuildingTools) {
  buildSouthWestStretch(b);
  buildSouthEntranceRecess(b);
  buildSouthEastStretch(b);
  buildEastMainWall(b);
  buildEastNorthEastWing(b);
  buildSouthWestStepBack(b);
  buildWestMainAndNorthWestWalls(b);
  buildRearAndStepWalls(b);
  buildSportsHallAndWings(b);
  buildAllRoofsAndPlant(b);
}

// ---------------------------------------------------------------------------------------------------------------
// Shared wall, window, door, pipe, coping, roof and flower primitives

/** Closed 0.35 m thick wall slab towards the inside, cutting openings 6 mm deeper than the glass plane. */
function closedWall(f: Front, ring: P2[], holes: Hole[], c: Col, depth = 0.14, thk = 0.35) {
  f.wall(ring, holes, c, 0, depth + REVEAL_BEHIND_GLASS);
  f.rim(ring, -thk, 0, c);
  backFace(f, ring, -thk, c);
}

/** Four butt-jointed closed frame bars inside [t0..t1, y0..y1] from z0 to z1, always shallower than wide. */
function closedFrameRect(
  f: Front,
  t0: number,
  t1: number,
  y0: number,
  y1: number,
  bar: number,
  z0: number,
  z1: number,
  c: Col,
) {
  solid(f, t0, t0 + bar, y0, y1, z0, z1, c);
  solid(f, t1 - bar, t1, y0, y1, z0, z1, c);
  solid(f, t0 + bar, t1 - bar, y0, y0 + bar, z0, z1, c);
  solid(f, t0 + bar, t1 - bar, y1 - bar, y1, z0, z1, c);
}

/** Projecting grey stone sill under an opening, standing >= 5 cm proud of the wall or spandrel below it. */
function stoneSill(f: Front, t0: number, t1: number, y0: number, out = 0.085) {
  solid(f, t0 - 0.03, t1 + 0.03, y0 - 0.065, y0, 0, out, STONE);
}

/** Simple multi-pane window for rear/clerestory/locker walls (white outer frame, 3 cm glazing bars touching glass, stone sill). */
function glazeSimpleGrid(f: Front, h: Hole, cols: number, rows: number, depth = 0.14, withSill = true) {
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  const outer = 0.068;
  const bar = 0.038;
  f.face(outline(h), [], -depth, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, outer, -depth, -depth + 0.050, WHITE);
  const inL = t0 + outer;
  const inR = t1 - outer;
  const inB = h.y0 + outer;
  const inT = h.y1 - outer;
  for (let i = 1; i < cols; i++) {
    const t = inL + ((inR - inL) * i) / cols;
    solid(f, t - bar / 2, t + bar / 2, inB, inT, -depth, -depth + 0.036, WHITE);
  }
  for (let j = 1; j < rows; j++) {
    const y = inB + ((inT - inB) * j) / rows;
    solid(f, inL, inR, y - bar / 2, y + bar / 2, -depth, -depth + 0.036, WHITE);
  }
  if (withSill) stoneSill(f, t0, t1, h.y0, 0.080);
}

/**
 * Classroom window sub-unit helper inside an already-glazed opening at `-depth`:
 * - `'splitLower'`: two side-by-side dark-blue (`NAVY`) casements below `yTransom`, one wide undivided pane above.
 * - `'pairOnly'`: two side-by-side dark-blue (`NAVY`) casements filling the full height (lower half of a stepped L-window).
 * - `'picture'`: single undivided glass light inside the white frame.
 * - `'stacked'`: two dark-blue (`NAVY`) casements stacked below and above `yTransom`.
 */
type BayColKind = 'splitLower' | 'pairOnly' | 'picture' | 'stacked';

function glazeClassroomHole(
  f: Front,
  h: Hole,
  cols: readonly {w: number; kind: BayColKind}[],
  yTransom: number,
  sillOut = 0.085,
  depth = 0.14,
) {
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  const outer = 0.072; // 7.2 cm wide, 5.2 cm deep (shallower than wide)
  const post = 0.068; // 6.8 cm wide, 5.0 cm deep
  const sash = 0.052; // 5.2 cm wide dark-blue inner casement frame, 3.0 cm deep touching glass

  f.face(outline(h), [], -depth, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, outer, -depth, -depth + 0.052, WHITE);

  const inL = t0 + outer;
  const inR = t1 - outer;
  const inB = h.y0 + outer;
  const inT = h.y1 - outer;
  const totalSpecW = cols.reduce((s, c) => s + c.w, 0);
  const availW = inR - inL - post * (cols.length - 1);

  let cur = inL;
  cols.forEach((col, idx) => {
    const cw = (availW * col.w) / totalSpecW;
    const a = cur;
    const e = cur + cw;
    if (idx > 0) {
      solid(f, a - post, a, inB, inT, -depth, -depth + 0.050, WHITE);
    }
    if (col.kind === 'splitLower') {
      const tr0 = yTransom - 0.032;
      const tr1 = yTransom + 0.032;
      solid(f, a, e, tr0, tr1, -depth, -depth + 0.048, WHITE);
      const mid = (a + e) / 2;
      solid(f, mid - 0.028, mid + 0.028, inB, tr0, -depth, -depth + 0.046, WHITE);
      closedFrameRect(f, a, mid - 0.028, inB, tr0, sash, -depth, -depth + 0.042, NAVY);
      closedFrameRect(f, mid + 0.028, e, inB, tr0, sash, -depth, -depth + 0.042, NAVY);
    } else if (col.kind === 'pairOnly') {
      const mid = (a + e) / 2;
      solid(f, mid - 0.028, mid + 0.028, inB, inT, -depth, -depth + 0.046, WHITE);
      closedFrameRect(f, a, mid - 0.028, inB, inT, sash, -depth, -depth + 0.042, NAVY);
      closedFrameRect(f, mid + 0.028, e, inB, inT, sash, -depth, -depth + 0.042, NAVY);
    } else if (col.kind === 'stacked') {
      const tr0 = yTransom - 0.032;
      const tr1 = yTransom + 0.032;
      solid(f, a, e, tr0, tr1, -depth, -depth + 0.048, WHITE);
      closedFrameRect(f, a, e, inB, tr0, sash, -depth, -depth + 0.042, NAVY);
      closedFrameRect(f, a, e, tr1, inT, sash, -depth, -depth + 0.042, NAVY);
    }
    cur = e + post;
  });

  stoneSill(f, t0, t1, h.y0, sillOut);
}

/** Dark-blue (`NAVY`) double entrance or service doors set in a cut Hole with white outer frame and stone threshold. */
function buildDoubleDoor(f: Front, h: Hole, depth = 0.16, withLetterplate = false) {
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  const bar = 0.068;
  solid(f, t0, t0 + bar, h.y0, h.y1, -depth, -depth + 0.052, WHITE);
  solid(f, t1 - bar, t1, h.y0, h.y1, -depth, -depth + 0.052, WHITE);
  solid(f, t0 + bar, t1 - bar, h.y1 - bar, h.y1, -depth, -depth + 0.052, WHITE);

  const inL = t0 + bar;
  const inR = t1 - bar;
  const inT = h.y1 - bar;
  f.face(rect(inL, inR, h.y0 + 0.12, inT), [], -depth, NAVY);
  // Dark kickplate, centre meeting seam, and handle/letterplate details
  solid(f, inL, inR, h.y0, h.y0 + 0.12, -depth, -depth + 0.040, DARK);
  solid(f, h.t - 0.018, h.t + 0.018, h.y0 + 0.12, inT, -depth, -depth + 0.050, WHITE);
  if (withLetterplate) {
    solid(f, inL + 0.18, h.t - 0.16, 1.13, 1.20, -depth, -depth + 0.050, WHITE);
  } else {
    solid(f, h.t + 0.08, h.t + 0.18, 1.02, 1.07, -depth, -depth + 0.050, METAL);
  }
  solid(f, t0 - 0.04, t1 + 0.04, FOOT, h.y0, 0, 0.10, STONE);
}

/** Dark-blue (`NAVY`) single door (`y = 0..2.10`) with glazed fanlight above (`y = 2.10..2.76`) on the east facade. */
function buildSingleDoorWithFanlight(f: Front, h: Hole, depth = 0.15) {
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  const bar = 0.065;
  const yDoorTop = 2.08;
  const yFanBot = 2.15;

  solid(f, t0, t0 + bar, h.y0, h.y1, -depth, -depth + 0.050, WHITE);
  solid(f, t1 - bar, t1, h.y0, h.y1, -depth, -depth + 0.050, WHITE);
  solid(f, t0 + bar, t1 - bar, h.y1 - bar, h.y1, -depth, -depth + 0.050, WHITE);
  solid(f, t0 + bar, t1 - bar, yDoorTop, yFanBot, -depth, -depth + 0.050, WHITE);

  const inL = t0 + bar;
  const inR = t1 - bar;
  // Lower opaque dark-blue door leaf + dark kickplate + handle
  f.face(rect(inL, inR, h.y0 + 0.12, yDoorTop), [], -depth, NAVY);
  solid(f, inL, inR, h.y0, h.y0 + 0.12, -depth, -depth + 0.040, DARK);
  solid(f, inR - 0.16, inR - 0.07, 1.02, 1.07, -depth, -depth + 0.050, METAL);

  // Upper glazed fanlight with dark-blue inner casement frame
  f.face(rect(inL, inR, yFanBot, h.y1 - bar), [], -depth, GLASS);
  closedFrameRect(f, inL, inR, yFanBot, h.y1 - bar, 0.045, -depth, -depth + 0.042, NAVY);
  solid(f, t0 - 0.04, t1 + 0.04, FOOT, h.y0, 0, 0.10, STONE);
}

/** Plain single exit door without fanlight for the rear locker wings. */
function buildPlainSingleDoor(f: Front, h: Hole, depth = 0.15) {
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  const bar = 0.065;
  solid(f, t0, t0 + bar, h.y0, h.y1, -depth, -depth + 0.050, WHITE);
  solid(f, t1 - bar, t1, h.y0, h.y1, -depth, -depth + 0.050, WHITE);
  solid(f, t0 + bar, t1 - bar, h.y1 - bar, h.y1, -depth, -depth + 0.050, WHITE);
  f.face(rect(t0 + bar, t1 - bar, h.y0 + 0.12, h.y1 - bar), [], -depth, NAVY);
  solid(f, t0 + bar, t1 - bar, h.y0, h.y0 + 0.12, -depth, -depth + 0.040, DARK);
  solid(f, t0 - 0.04, t1 + 0.04, FOOT, h.y0, 0, 0.09, STONE);
}

/** Rainwater downpipe (`WHITE` on brick piers, `METAL` on sports hall) with brackets and optional dark cast-iron boot. */
function rainPipe(f: Front, t: number, yTop: number, c: Col = WHITE, darkBoot = false, o = 0.062) {
  const r = 0.044;
  const yStart = darkBoot ? 1.35 : -0.20;
  if (darkBoot) {
    f.column(t, o, -0.20, 1.35, r * 1.12, STONE, 8);
  }
  f.column(t, o, yStart, yTop, r, c, 8);
  for (const frac of [0.22, 0.55, 0.86]) {
    const y = 0.25 + (yTop - 0.50) * frac;
    solid(f, t - 0.032, t + 0.032, y - 0.022, y + 0.022, 0, o + r + 0.008, c);
  }
}

/** Small rectangular downlight box mounted under the white roof coping in the middle of a bay. */
function bayTopLamp(f: Front, t: number, yWallTop: number) {
  solid(f, t - 0.14, t + 0.14, yWallTop - 0.09, yWallTop - 0.01, 0.055, 0.14, STONE);
}

/** Panels and what is drawn on them: the sheet stands 5.5 cm off the bay wall, the ink 4.5 cm off the sheet. */
const PANEL_O = 0.055;
const INK_O = PANEL_O + 0.045;

/** Where two washes of colour meet: an uneven line round `at`, the same for every panel that shares it. */
const washEdge = (at: number, s: number): number => at + 0.17 * Math.sin(s * 3.7 + at * 2.3) + 0.09 * Math.sin(s * 9.1 + at);

/** The paler washes that lie between two colours, or inside one long stretch of one colour. */
const paler = (c: Col): Col => (c === BLUE ? PALE_BLUE : c === GREEN ? PALE_GREEN : MURAL);

/** Colour stretches with their paler washes put in; every stop is `[where it ends, colour]`. */
function washes(from: number, stops: readonly (readonly [number, Col])[]): [number, Col][] {
  const res: [number, Col][] = [];
  let a = from;
  stops.forEach(([e, c], i) => {
    const next = stops[i + 1]?.[1], prev = stops[i - 1]?.[1], w = e - a;
    const pale = Math.min(0.62, w * 0.3);
    let lo = a, hi = e;
    if (prev !== undefined && c !== MURAL && w > 0.7) { lo = a + pale; res.push([lo, paler(c)]); }
    if (next !== undefined && c !== MURAL && w > 0.7) hi = e - pale;
    if (c !== MURAL && hi - lo > 2.2) {
      const mid = lo + (hi - lo) * (0.42 + 0.12 * Math.sin(a * 5.3 + e)), half = Math.min(0.75, (hi - lo) * 0.17);
      res.push([mid - half, c], [mid, paler(c)], [mid + half * 0.55, MURAL], [mid + half * 1.2, paler(c)]);
    }
    res.push([hi, c]);
    if (hi < e) res.push([e, paler(c)]);
    a = e;
  });
  return res;
}

/**
 * One painted sheet, `t0` to the last stop and `y0..y1`, washed in colours that run into each other along `t`
 * (or up the wall with `upright`). Every piece lies on one plane and shares its uneven edge with the next.
 */
function mural(f: Front, t0: number, y0: number, y1: number, stops: readonly (readonly [number, Col])[]) {
  const t1 = stops[stops.length - 1][0], n = 6;
  const line = (at: number): P2[] => Array.from({length: n + 1}, (_, i) => {
    const y = y0 + ((y1 - y0) * i) / n;
    return [Math.min(t1 - 0.02, Math.max(t0 + 0.02, washEdge(at, y))), y];
  });
  washedPieces(f, washes(t0, stops), [[t0, y0], [t0, y1]], [[t1, y0], [t1, y1]], line, false);
  f.rim(rect(t0, t1, y0, y1), 0, PANEL_O, MURAL);
}

/** The same sheet with its colours stacked up the wall; the stops are heights. */
function muralUp(f: Front, t0: number, t1: number, y0: number, stops: readonly (readonly [number, Col])[]) {
  const y1 = stops[stops.length - 1][0], n = 6;
  const line = (at: number): P2[] => Array.from({length: n + 1}, (_, i) => {
    const t = t0 + ((t1 - t0) * i) / n;
    return [t, Math.min(y1 - 0.02, Math.max(y0 + 0.02, washEdge(at, t)))];
  });
  washedPieces(f, washes(y0, stops), [[t0, y0], [t1, y0]], [[t0, y1], [t1, y1]], line, true);
  f.rim(rect(t0, t1, y0, y1), 0, PANEL_O, MURAL);
}

function washedPieces(f: Front, stops: [number, Col][], first: P2[], last: P2[], line: (at: number) => P2[], up: boolean) {
  let a = first;
  stops.forEach(([at, c], i) => {
    const e = i === stops.length - 1 ? last : line(at);
    f.face(up ? [...a, ...[...e].reverse()] : [...e, ...[...a].reverse()], [], PANEL_O, c);
    a = e;
  });
}

/** A line of ink along `pts`, `w` wide: its face only, because it is drawn on the sheet and not cut out. */
function inkLine(f: Front, pts: P2[], w: number, col: Col, closed = false) {
  const n = pts.length, side = (k: number): P2 => {
    const p = pts[closed ? (k + n - 1) % n : Math.max(0, k - 1)], q = pts[closed ? (k + 1) % n : Math.min(n - 1, k + 1)];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [(-(q[1] - p[1]) / l) * (w / 2), ((q[0] - p[0]) / l) * (w / 2)];
  };
  const tris: [number, number, number][] = [];
  for (let k = 0; k < (closed ? n : n - 1); k++) {
    const m = (k + 1) % n, [a, e] = [pts[k], pts[m]], [sa, se] = [side(k), side(m)];
    const v = (p: P2, s: P2, d: number): [number, number, number] => [p[0] + s[0] * d, p[1] + s[1] * d, INK_O];
    tris.push(v(a, sa, -1), v(e, se, -1), v(e, se, 1), v(a, sa, -1), v(e, se, 1), v(a, sa, 1));
  }
  f.tris(tris, col);
}

/** A big open blossom in ink: five wide petals with a dented edge, a vein in each and a small heart. */
function drawnFlower(f: Front, tc: number, yc: number, r: number, ink: Col, rot = 0.2) {
  const step = (Math.PI * 2) / 5;
  const at = (a: number, d: number): P2 => [tc + Math.cos(a) * d * r, yc + Math.sin(a) * d * r];
  for (let i = 0; i < 5; i++) {
    const m = rot + i * step, grow = i % 2 ? 0.88 : 1;
    inkLine(f, [[-0.12, 0.16], [-0.42, 0.50], [-0.50, 0.80], [-0.26, 1.0], [0, 0.90], [0.26, 1.0], [0.50, 0.80], [0.42, 0.50], [0.12, 0.16]]
      .map(([da, d]) => at(m + da * step, d * grow)), 0.028, ink);
    inkLine(f, [at(m, 0.22), at(m + 0.06, 0.62 * grow)], 0.02, ink);
  }
  inkLine(f, Array.from({length: 6}, (_, k) => at(rot + (k * Math.PI) / 3, 0.13)), 0.025, ink, true);
}

/** A spray in ink: one bent stem with pointed leaves on both sides. */
function drawnSpray(f: Front, tc: number, yc: number, r: number, ink: Col, tilt = 0.25) {
  const cs = Math.cos(tilt - 0.5), sn = Math.sin(tilt - 0.5);
  const at = ([x, y]: P2): P2 => [tc + r * (x * cs - y * sn), yc + r * (x * sn + y * cs)];
  inkLine(f, ([[0, -1], [0.05, -0.4], [0.02, 0.2], [-0.06, 0.75]] as P2[]).map(at), 0.025, ink);
  for (const [y, s] of [[-0.55, 1], [-0.3, -1], [0, 1], [0.25, -1], [0.5, 1], [0.75, 0]] as const) {
    const leaf: P2[] = s === 0 ? [[-0.06, y], [0.04, y + 0.12], [-0.08, y + 0.3], [-0.18, y + 0.12]]
      : [[0.03, y], [s * 0.24, y + 0.02], [s * 0.5, y + 0.24], [s * 0.2, y + 0.22]];
    inkLine(f, leaf.map(at), 0.024, ink, true);
  }
}

/** A blossom cut out of sheet that hangs over a pier: a scalloped plate with a smaller one on it and drawn petals. */
function cutOutFlower(f: Front, tc: number, yc: number, r: number, col: Col) {
  const plate = (n: number, d: number, dent: number, rot: number): P2[] => Array.from({length: n * 3}, (_, k) => {
    const a = rot + (k * Math.PI * 2) / (n * 3), q = r * (k % 3 === 0 ? d * dent : d);
    return [tc + Math.cos(a) * q, yc + Math.sin(a) * q];
  });
  f.prism(plate(7, 1, 0.8, 0.2), 0, 0.055, paler(col));
  f.prism(plate(6, 0.68, 0.78, 0.5), 0.055, 0.105, col);
  f.prism(plate(5, 0.36, 0.76, 0.9), 0.105, 0.155, paler(col));
}

/** Closed 0.12 m tall roof coping bar (depth >= 0.40 m so vert/total < 0.30, exempt from opening checks). */
function copingBar(f: Front, t0: number, t1: number, yTop: number, oBack: number, oFront: number, c: Col = WHITE) {
  solid(f, t0, t1, yTop - COPING_H, yTop, oBack, oFront, c);
}

/** Closed watertight flat roof slab over a ground polygon `ring` (in native [x, z] coordinates) from y0 to y1. */
function closedRoofDeck(b: BuildingTools, ring: P2[], y0: number, y1: number, c: Col = ROOF) {
  // Drop duplicate or collinear consecutive vertices so earcut and rim emit zero degenerate triangles
  const clean: P2[] = [];
  for (const p of ring) {
    const prev = clean[clean.length - 1];
    if (!prev || Math.hypot(p[0] - prev[0], p[1] - prev[1]) > 0.005) clean.push(p);
  }
  while (clean.length > 3 && Math.hypot(clean[0][0] - clean[clean.length - 1][0], clean[0][1] - clean[clean.length - 1][1]) <= 0.005) {
    clean.pop();
  }
  const simp: P2[] = [];
  for (let i = 0; i < clean.length; i++) {
    const a = clean[(i + clean.length - 1) % clean.length];
    const m = clean[i];
    const e = clean[(i + 1) % clean.length];
    const cross = Math.abs((m[0] - a[0]) * (e[1] - m[1]) - (m[1] - a[1]) * (e[0] - m[0]));
    const scale = Math.hypot(m[0] - a[0], m[1] - a[1]) * Math.hypot(e[0] - m[0], e[1] - m[1]);
    if (scale > 1e-6 && cross / scale > 1e-4) simp.push(m);
  }

  // Ensure signed area in (x, z) is negative (counter-clockwise in east/north u/v) so perimeter quads face outward
  let s2 = 0;
  for (let i = 0; i < simp.length; i++) {
    const p = simp[i];
    const q = simp[(i + 1) % simp.length];
    s2 += p[0] * q[1] - q[0] * p[1];
  }
  const pts = s2 <= 0 ? simp : [...simp].reverse();
  const tris2d = T.ShapeUtils.triangulateShape(pts.map(p => new T.Vector2(p[0], p[1])), []);
  const out: number[] = [];

  for (const [ia, ib, ic] of tris2d) {
    const [p, q, r] = [pts[ia], pts[ib], pts[ic]];
    const up = (q[1] - p[1]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[1] - p[1]) >= 0;
    const top = up ? [p, q, r] : [p, r, q];
    const bot = up ? [p, r, q] : [p, q, r];
    for (const v of top) out.push(v[0], y1, v[1]);
    for (const v of bot) out.push(v[0], y0, v[1]);
  }
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    out.push(
      p[0], y0, p[1], q[0], y0, q[1], q[0], y1, q[1],
      p[0], y0, p[1], q[0], y1, q[1], p[0], y1, p[1],
    );
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(out, 3));
  g.computeVertexNormals();
  b.add(g, c);
}

// ---------------------------------------------------------------------------------------------------------------
// 1. Main south front — west stretch (v = 0.00, u = 21.20..53.00, len = 31.80 m)

function buildSouthWestStretch(b: BuildingTools) {
  const f = new Front(b, P(21.20, 0.00), P(53.00, 0.00));
  const yWall = Y_MAIN - COPING_H; // 7.38

  // Five brown brick piers (o = -0.68..0.00) and their white roof copings
  const piers: [number, number][] = [
    [0.00, 1.55],
    [7.78, 10.12],
    [14.72, 16.92],
    [21.65, 23.85],
    [30.10, 31.80],
  ];
  piers.forEach(([p0, p1], idx) => {
    solid(f, p0, p1, FOOT, yWall, -PIER_DEPTH, 0, BRICK);
    const cL = idx === 0 ? p0 - 0.05 : p0;
    const cR = idx === piers.length - 1 ? p1 + 0.05 : p1;
    copingBar(f, cL, cR, Y_MAIN, -PIER_DEPTH, 0.05, WHITE);
  });

  // Three white rainwater pipes on Piers S1, S3 and S5 (rect/south-left.jpg, rect/south-right.jpg)
  rainPipe(f, 0.55, 7.42, WHITE);
  rainPipe(f, 16.70, 7.42, WHITE);
  rainPipe(f, 31.25, 7.42, WHITE);

  // --- Bay S1 (t = 1.55..7.78, w = 6.23 m): 3-col ground window + stepped L-shaped first-floor window ---
  {
    const bay = f.sub([1.55, -BAY_RECESS], [7.78, -BAY_RECESS]);
    const W = 6.23;
    const lo = opening(0.05, W - 0.05, 0.63, 2.76);
    const hiL = opening(0.05, 2.38, 4.38, 5.74);
    const hiR = opening(2.46, W - 0.05, 4.38, 6.64);
    closedWall(bay, rect(0, W, FOOT, yWall), [lo, hiL, hiR], BRICK, 0.14, 0.35);

    glazeClassroomHole(bay, lo, [{w: 2.33, kind: 'splitLower'}, {w: 2.60, kind: 'picture'}, {w: 1.10, kind: 'stacked'}], 1.98);
    glazeClassroomHole(bay, hiL, [{w: 2.33, kind: 'pairOnly'}], 5.10, 0.095);
    glazeClassroomHole(bay, hiR, [{w: 2.60, kind: 'picture'}, {w: 1.10, kind: 'stacked'}], 5.88, 0.095);
    // Continuous white post covering the 8 cm masonry bridge between hiL and hiR
    solid(bay, 2.37, 2.47, 4.38, 5.75, -0.14, -0.082, WHITE);

    // Spandrel (green left, white middle, pale blue right) and L-shaped upper panels
    mural(bay, 0.00, 2.77, 4.31, [[1.65, GREEN], [3.25, MURAL], [W, BLUE]]);

    mural(bay, 0.00, 5.75, yWall, [[1.80, GREEN], [2.45, MURAL]]);
    mural(bay, 2.45, 6.65, yWall, [[W, BLUE]]);

    drawnSpray(bay, 0.92, 6.56, 0.58, GREEN_INK, 0.30);
    drawnFlower(bay, 5.35, 7.01, 0.31, BLUE_INK, 0.12);
    bayTopLamp(bay, 3.20, yWall);
    copingBar(bay, 0, W, Y_MAIN, -0.35, 0.105, WHITE);

    // Cut-out flowers overlapping Piers S1 and S2 (mounted 5.5 cm proud of the pier plane)
    cutOutFlower(f, 1.65, 3.12, 0.48, GREEN);
    cutOutFlower(f, 7.62, 3.88, 0.68, BLUE);
  }

  // --- Bay S2 (t = 10.12..14.72, w = 4.60 m): 2-col blue/green bay with two right-edge cut-out green flowers ---
  {
    const bay = f.sub([10.12, -BAY_RECESS], [14.72, -BAY_RECESS]);
    const W = 4.60;
    const lo = opening(0.05, W - 0.05, 0.63, 2.76);
    const hi = opening(0.05, W - 0.05, 4.38, 6.64);
    closedWall(bay, rect(0, W, FOOT, yWall), [lo, hi], BRICK, 0.14, 0.35);

    const cols2: {w: number; kind: BayColKind}[] = [{w: 2.25, kind: 'splitLower'}, {w: 2.25, kind: 'picture'}];
    glazeClassroomHole(bay, lo, cols2, 1.98);
    glazeClassroomHole(bay, hi, cols2, 5.75, 0.095);

    mural(bay, 0.00, 2.77, 4.31, [[2.05, BLUE], [W, GREEN]]);
    mural(bay, 0.00, 6.65, yWall, [[2.10, BLUE], [W, GREEN]]);

    drawnFlower(bay, 0.92, 3.55, 0.54, BLUE_INK, 0.40);
    bayTopLamp(bay, 2.30, yWall);
    copingBar(bay, 0, W, Y_MAIN, -0.35, 0.105, WHITE);

    // Two cut-out green flowers on the right edge overlapping Pier S3 (upper one rises to y = 7.64)
    cutOutFlower(f, 14.55, 3.85, 0.56, GREEN);
    cutOutFlower(f, 14.35, 7.06, 0.58, GREEN);
  }

  // --- Bay S3 (t = 16.92..21.65, w = 4.73 m): 2-col green/white spandrel and green header ---
  {
    const bay = f.sub([16.92, -BAY_RECESS], [21.65, -BAY_RECESS]);
    const W = 4.73;
    const lo = opening(0.05, W - 0.05, 0.63, 2.76);
    const hi = opening(0.05, W - 0.05, 4.38, 6.64);
    closedWall(bay, rect(0, W, FOOT, yWall), [lo, hi], BRICK, 0.14, 0.35);

    const cols2: {w: number; kind: BayColKind}[] = [{w: 2.31, kind: 'splitLower'}, {w: 2.32, kind: 'picture'}];
    glazeClassroomHole(bay, lo, cols2, 1.98);
    glazeClassroomHole(bay, hi, cols2, 5.75, 0.095);

    mural(bay, 0.00, 2.77, 4.31, [[1.85, GREEN], [W, MURAL]]);
    mural(bay, 0.00, 6.65, yWall, [[W, GREEN]]);

    drawnFlower(bay, 0.95, 3.55, 0.55, GREEN_INK, 0.10);
    drawnSpray(bay, 3.75, 3.55, 0.54, GREEN_INK, -0.25);
    drawnFlower(bay, 2.36, 7.01, 0.29, BLUE_INK, 0.22);
    bayTopLamp(bay, 1.40, yWall);
    copingBar(bay, 0, W, Y_MAIN, -0.35, 0.105, WHITE);
  }

  // --- Bay S4 (t = 23.85..30.10, w = 6.25 m): 3-col pale-blue classroom bay with stepped L-window ---
  {
    const bay = f.sub([23.85, -BAY_RECESS], [30.10, -BAY_RECESS]);
    const W = 6.25;
    const lo = opening(0.05, W - 0.05, 0.63, 2.76);
    const hiL = opening(0.05, 2.37, 4.38, 5.74);
    const hiR = opening(2.45, W - 0.05, 4.38, 6.64);
    closedWall(bay, rect(0, W, FOOT, yWall), [lo, hiL, hiR], BRICK, 0.14, 0.35);

    glazeClassroomHole(bay, lo, [{w: 2.32, kind: 'splitLower'}, {w: 2.65, kind: 'picture'}, {w: 1.10, kind: 'stacked'}], 1.98);
    glazeClassroomHole(bay, hiL, [{w: 2.32, kind: 'pairOnly'}], 5.10, 0.095);
    glazeClassroomHole(bay, hiR, [{w: 2.65, kind: 'picture'}, {w: 1.10, kind: 'stacked'}], 5.88, 0.095);
    solid(bay, 2.36, 2.46, 4.38, 5.75, -0.14, -0.082, WHITE);

    mural(bay, 0.00, 2.77, 4.31, [[1.40, MURAL], [W, BLUE]]);
    mural(bay, 0.00, 5.75, yWall, [[2.45, BLUE]]);
    mural(bay, 2.45, 6.65, yWall, [[W, BLUE]]);

    drawnSpray(bay, 1.25, 3.55, 0.56, BLUE_INK, 0.35);
    drawnFlower(bay, 5.25, 3.62, 0.58, BLUE_INK, 0.25);
    drawnFlower(bay, 1.30, 6.55, 0.64, BLUE_INK, 0.45);
    bayTopLamp(bay, 3.30, yWall);
    copingBar(bay, 0, W, Y_MAIN, -0.35, 0.105, WHITE);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// 2. Recessed south entrance bay (v = 1.30, u = 53.00..57.19, 1.30 m step back)

function buildSouthEntranceRecess(b: BuildingTools) {
  const yWall = Y_MAIN - COPING_H;

  // Brick side return cheeks (butt-jointed behind the 0.68 m deep flanking brick piers S5 and S6)
  const westCheek = new Front(b, P(53.00, 0.00), P(53.00, 1.30));
  solid(westCheek, PIER_DEPTH, 1.30, FOOT, yWall, -0.35, 0, BRICK);
  copingBar(westCheek, PIER_DEPTH, 1.30 - 0.055, Y_MAIN, -0.35, 0.05, WHITE);

  const eastCheek = new Front(b, P(57.19, 1.30), P(57.19, 0.00));
  solid(eastCheek, 0, 1.30 - PIER_DEPTH, FOOT, yWall, -0.35, 0, BRICK);
  copingBar(eastCheek, 0.055, 1.30 - PIER_DEPTH, Y_MAIN, -0.35, 0.05, WHITE);

  // Recessed full-height mural panel wall with double dark-blue entrance doors and upper 2-pane window
  const ent = new Front(b, P(53.00, 1.30), P(57.19, 1.30));
  const W = ent.len; // 4.19
  const door = opening(1.45, 3.02, 0.00, 2.24);
  const upWin = opening(1.45, 3.02, 4.58, 6.20);
  closedWall(ent, rect(0, W, FOOT, yWall), [door, upWin], BLUE, 0.16, 0.35);

  buildDoubleDoor(ent, door, 0.16, true);
  glazeSimpleGrid(ent, upWin, 2, 1, 0.14, true);

  // Lower green and mid-left white mural zones (5.2 cm proud around the door and window)
  const upWall: [number, Col][] = [[2.55, GREEN], [4.60, MURAL], [yWall, BLUE]];
  muralUp(ent, 0.00, 1.41, -0.10, upWall);
  muralUp(ent, 3.06, W, -0.10, upWall);
  muralUp(ent, 1.41, 3.06, 2.26, [[2.75, PALE_GREEN], [4.49, MURAL]]);
  muralUp(ent, 1.41, 3.06, 6.24, [[yWall, BLUE]]);
  // Small white exit/porch lamp over the double doors
  solid(ent, 2.10, 2.37, 2.28, 2.40, 0.052, 0.13, WHITE);

  drawnFlower(ent, 3.62, 1.15, 0.48, GREEN_INK, 0.20);
  drawnFlower(ent, 3.55, 5.20, 0.56, BLUE_INK, 0.30);
  drawnFlower(ent, 2.15, 6.79, 0.50, BLUE_INK, 0.15);

  copingBar(ent, -0.35, W + 0.35, Y_MAIN, -0.35, 0.055, WHITE);
}

// ---------------------------------------------------------------------------------------------------------------
// 3. Main south front — east stretch (v = 0.00, u = 57.19..64.97, len = 7.78 m)

function buildSouthEastStretch(b: BuildingTools) {
  const f = new Front(b, P(57.19, 0.00), P(64.97, 0.00));
  const yWall = Y_MAIN - COPING_H;

  // Wide solid brown brick Pier S6 (u = 57.19..61.48) and corner Pier S7 (u = 63.28..64.97)
  solid(f, 0.00, 4.29, FOOT, yWall, -PIER_DEPTH, 0, BRICK);
  copingBar(f, -0.05, 4.29, Y_MAIN, -PIER_DEPTH, 0.05, WHITE);
  solid(f, 0.24, 0.37, 1.62, 1.72, 0, 0.052, WHITE);

  solid(f, 6.09, 7.78, FOOT, yWall, -PIER_DEPTH, 0, BRICK);
  copingBar(f, 6.09, 7.78 + 0.05, Y_MAIN, -PIER_DEPTH, 0.05, WHITE);
  rainPipe(f, 7.11, 7.42, WHITE, true);

  // Narrow tall Bay S5 (t = 4.29..6.09, w = 1.80 m): dark-blue double doors + tall painted mural panel
  const bay = f.sub([4.29, -BAY_RECESS], [6.09, -BAY_RECESS]);
  const W = 1.80;
  const door = opening(0.05, W - 0.05, 0.00, 2.22);
  closedWall(bay, rect(0, W, FOOT, yWall), [door], BRICK, 0.16, 0.35);
  buildDoubleDoor(bay, door, 0.16, false);

  muralUp(bay, 0, W, 2.24, [[3.06, GREEN], [5.20, MURAL], [yWall, BLUE]]);
  solid(bay, 1.24, 1.56, 2.86, 3.02, 0.055, 0.108, STONE); // small rectangular wall vent

  drawnFlower(bay, 0.52, 4.50, 0.44, BLUE_INK, 0.28);
  drawnFlower(bay, 1.28, 6.52, 0.42, BLUE_INK, 0.50);
  bayTopLamp(bay, 0.90, yWall);
  copingBar(bay, 0, W, Y_MAIN, -0.35, 0.105, WHITE);
}

// ---------------------------------------------------------------------------------------------------------------
// 4. East wall of the two-storey main block (u = 64.97, v = 0.00..31.40, len = 31.40 m)

function buildEastMainWall(b: BuildingTools) {
  const f = new Front(b, P(64.97, 0.00), P(64.97, 31.40));
  const yWall = Y_MAIN - COPING_H;

  // Five brown brick piers (Pier E1 butt-joints South Pier S7 at t = 0.68)
  const piers: [number, number][] = [
    [PIER_DEPTH, 2.75],
    [7.45, 9.95],
    [16.25, 18.75],
    [22.35, 23.80],
    [29.45, 31.40],
  ];
  piers.forEach(([p0, p1], idx) => {
    solid(f, p0, p1, FOOT, yWall, -PIER_DEPTH, 0, BRICK);
    const cR = idx === piers.length - 1 ? p1 + 0.05 : p1;
    copingBar(f, p0, cR, Y_MAIN, -PIER_DEPTH, 0.05, WHITE);
  });

  // Signature pale-blue U/J curved school mark on corner Pier E1 (rect/east.jpg, photos/east.jpg)
  const uMark: P2[] = [
    [0.85, 5.50], [1.95, 5.50], [2.42, 5.95], [2.45, 7.08], [1.92, 7.08],
    [1.90, 6.12], [1.65, 5.95], [0.85, 5.95],
  ];
  f.prism(uMark, 0, 0.055, BLUE);
  solid(f, 0.85, 1.32, 6.35, 7.08, 0, 0.055, BLUE);

  // White rainwater pipes on Piers E2 and E4
  rainPipe(f, 8.55, 7.42, WHITE, false);
  rainPipe(f, 23.10, 7.42, WHITE, true);

  // --- Bay E1 (t = 2.75..7.45, w = 4.70 m): green bay with stepped L-window & giant top-left green flower ---
  {
    const bay = f.sub([2.75, -BAY_RECESS], [7.45, -BAY_RECESS]);
    const W = 4.70;
    const lo = opening(0.05, W - 0.05, 0.63, 2.76);
    const hiL = opening(0.05, 2.28, 4.38, 5.74);
    const hiR = opening(2.36, W - 0.05, 4.38, 6.64);
    closedWall(bay, rect(0, W, FOOT, yWall), [lo, hiL, hiR], BRICK, 0.14, 0.35);

    glazeClassroomHole(bay, lo, [{w: 2.28, kind: 'splitLower'}, {w: 2.28, kind: 'picture'}], 1.98);
    glazeClassroomHole(bay, hiL, [{w: 2.23, kind: 'pairOnly'}], 5.10, 0.095);
    glazeClassroomHole(bay, hiR, [{w: 2.29, kind: 'picture'}], 5.88, 0.095);
    solid(bay, 2.27, 2.37, 4.38, 5.75, -0.14, -0.082, WHITE);

    mural(bay, 0.00, 2.77, 4.31, [[1.90, GREEN], [2.65, MURAL], [W, GREEN]]);
    mural(bay, 0.00, 5.75, yWall, [[2.35, GREEN]]);
    mural(bay, 2.35, 6.65, yWall, [[W, GREEN]]);

    drawnFlower(bay, 0.85, 3.55, 0.56, GREEN_INK, 0.22);
    drawnSpray(bay, 3.72, 3.58, 0.56, GREEN_INK, -0.20);
    copingBar(bay, 0, W, Y_MAIN, -0.35, 0.105, WHITE);

    // Giant ~2.2 m cut-out green flower overlapping Pier E1 and rising to y = 8.07 (rect/east-2021.jpg, photos/east.jpg)
    cutOutFlower(f, 3.55, 6.92, 1.15, GREEN);
  }

  // --- Bay E2 (t = 9.95..16.25, w = 6.30 m): left single navy door + brick pillar + window, blue mural, cut-out flower ---
  {
    const bay = f.sub([9.95, -BAY_RECESS], [16.25, -BAY_RECESS]);
    const W = 6.30;
    const door = opening(0.06, 1.16, 0.00, 2.76);
    const loWin = opening(2.44, W - 0.05, 0.63, 2.76);
    const hiL = opening(0.06, 2.38, 4.38, 5.74);
    const hiR = opening(2.46, W - 0.05, 4.38, 6.64);
    closedWall(bay, rect(0, W, FOOT, yWall), [door, loWin, hiL, hiR], BRICK, 0.15, 0.35);

    buildSingleDoorWithFanlight(bay, door, 0.15);
    glazeClassroomHole(bay, loWin, [{w: 2.55, kind: 'picture'}, {w: 1.12, kind: 'stacked'}], 1.98);
    glazeClassroomHole(bay, hiL, [{w: 2.32, kind: 'pairOnly'}], 5.10, 0.095);
    glazeClassroomHole(bay, hiR, [{w: 2.55, kind: 'picture'}, {w: 1.12, kind: 'stacked'}], 5.88, 0.095);
    solid(bay, 2.37, 2.47, 4.38, 5.75, -0.14, -0.082, WHITE);

    mural(bay, 0, 2.77, 4.31, [[W, BLUE]]);
    mural(bay, 0.00, 5.75, yWall, [[2.45, BLUE]]);
    mural(bay, 2.45, 6.65, yWall, [[W, BLUE]]);

    drawnSpray(bay, 1.12, 3.55, 0.56, BLUE_INK, 0.30);
    drawnFlower(bay, 5.30, 3.58, 0.56, BLUE_INK, 0.18);
    bayTopLamp(bay, 3.70, yWall);
    copingBar(bay, 0, W, Y_MAIN, -0.35, 0.105, WHITE);

    // Large cut-out pale-blue flower overlapping left onto Pier E2
    cutOutFlower(f, 10.15, 6.55, 0.72, BLUE);
  }

  // --- Bay E3 (t = 18.75..22.35, w = 3.60 m): narrow bay with single navy door + picture window ---
  {
    const bay = f.sub([18.75, -BAY_RECESS], [22.35, -BAY_RECESS]);
    const W = 3.60;
    const door = opening(0.06, 1.12, 0.00, 2.76);
    const loWin = opening(1.20, W - 0.05, 0.63, 2.76);
    const hiWin = opening(0.06, W - 0.05, 4.38, 6.64);
    closedWall(bay, rect(0, W, FOOT, yWall), [door, loWin, hiWin], BRICK, 0.15, 0.35);

    buildSingleDoorWithFanlight(bay, door, 0.15);
    glazeClassroomHole(bay, loWin, [{w: 2.35, kind: 'picture'}], 1.98);
    solid(bay, 1.11, 1.21, 0.63, 2.76, -0.14, -0.082, WHITE);
    glazeClassroomHole(bay, hiWin, [{w: 1.06, kind: 'stacked'}, {w: 2.35, kind: 'picture'}], 5.88, 0.095);

    mural(bay, 0.00, 2.77, 4.31, [[1.20, MURAL], [W, BLUE]]);
    mural(bay, 0.00, 6.65, yWall, [[W, BLUE]]);

    drawnFlower(bay, 2.60, 3.55, 0.52, BLUE_INK, 0.35);
    copingBar(bay, 0, W, Y_MAIN, -0.35, 0.105, WHITE);
  }

  // --- Bay E4 (t = 23.80..29.45, w = 5.65 m): mirrored green classroom bay ---
  {
    const bay = f.sub([23.80, -BAY_RECESS], [29.45, -BAY_RECESS]);
    const W = 5.65;
    const lo = opening(0.05, W - 0.05, 0.63, 2.76);
    const hiL = opening(0.05, 3.42, 4.38, 6.64);
    const hiR = opening(3.50, W - 0.05, 4.38, 5.74);
    closedWall(bay, rect(0, W, FOOT, yWall), [lo, hiL, hiR], BRICK, 0.14, 0.35);

    glazeClassroomHole(bay, lo, [{w: 1.08, kind: 'stacked'}, {w: 2.25, kind: 'picture'}, {w: 2.10, kind: 'splitLower'}], 1.98);
    glazeClassroomHole(bay, hiL, [{w: 1.08, kind: 'stacked'}, {w: 2.20, kind: 'picture'}], 5.88, 0.095);
    glazeClassroomHole(bay, hiR, [{w: 2.10, kind: 'pairOnly'}], 5.10, 0.095);
    solid(bay, 3.41, 3.51, 4.38, 5.75, -0.14, -0.082, WHITE);

    mural(bay, 0.00, 2.77, 4.31, [[1.45, BLUE], [W, GREEN]]);
    mural(bay, 0.00, 6.65, yWall, [[3.48, GREEN]]);
    mural(bay, 3.48, 5.75, yWall, [[W, GREEN]]);

    drawnFlower(bay, 1.70, 3.52, 0.58, GREEN_INK, 0.18);
    drawnFlower(bay, 4.55, 6.55, 0.60, GREEN_INK, 0.42);
    bayTopLamp(bay, 2.20, yWall);
    copingBar(bay, 0, W, Y_MAIN, -0.35, 0.105, WHITE);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// 5. East wall of the one-storey north-east wing (u = 64.97, v = 31.40..46.12, len = 14.72 m, y = 3.90)

function buildEastNorthEastWing(b: BuildingTools) {
  const f = new Front(b, P(64.97, 31.40), P(64.97, 46.12));
  const yWall = Y_NE - COPING_H; // 3.78

  const piers: [number, number][] = [
    [0.00, 1.25],
    [6.45, 8.45],
    [13.25, 14.72],
  ];
  piers.forEach(([p0, p1], idx) => {
    solid(f, p0, p1, FOOT, yWall, -PIER_DEPTH, 0, BRICK);
    const cR = idx === piers.length - 1 ? p1 + 0.05 : p1;
    copingBar(f, p0, cR, Y_NE, -PIER_DEPTH, 0.05, WHITE);
  });
  rainPipe(f, 7.45, 3.82, WHITE, false);

  for (const [b0, b1, flCol] of [[1.25, 6.45, BLUE], [8.45, 13.25, GREEN]] as [number, number, Col][]) {
    const bay = f.sub([b0, -BAY_RECESS], [b1, -BAY_RECESS]);
    const W = b1 - b0;
    const win = opening(0.05, W - 0.05, 0.63, 2.76);
    closedWall(bay, rect(0, W, FOOT, yWall), [win], BRICK, 0.14, 0.35);
    glazeClassroomHole(bay, win, [{w: 2.1, kind: 'splitLower'}, {w: 1.9, kind: 'picture'}, {w: 1.0, kind: 'stacked'}], 1.98);
    mural(bay, 0, 2.77, yWall, [[W, BLUE]]);
    drawnFlower(bay, W * 0.52, 3.28, 0.38, flCol === GREEN ? GREEN_INK : BLUE_INK, 0.25);
    copingBar(bay, 0, W, Y_NE, -0.35, 0.105, WHITE);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// 6. South-west step-back front, pocket and west brick flank (y = 7.50)

function buildSouthWestStepBack(b: BuildingTools) {
  const yWall = Y_MAIN - COPING_H;

  // Solid brown brick west flank of the south-west wing (u = 21.20, v = 0.00..7.82; butt-jointed to Pier S1 at v = 0.68)
  const flank = new Front(b, P(21.20, 7.82), P(21.20, 0.00));
  solid(flank, 0.00, 7.82 - PIER_DEPTH, FOOT, yWall, -0.35, 0, BRICK);
  copingBar(flank, -0.05, 7.82 - PIER_DEPTH, Y_MAIN, -0.35, 0.05, WHITE);

  // 1.34 m pocket north-facing return (v = 7.82, u = 22.54..21.20) and pale-blue west corridor wall (u = 22.54, v = 12.02..7.82)
  const pRet = new Front(b, P(22.54, 7.82), P(21.20, 7.82));
  solid(pRet, -0.35, pRet.len - 0.35, FOOT, yWall, -0.35, 0, BRICK);
  copingBar(pRet, -0.35, pRet.len - 0.35, Y_MAIN, -0.35, 0.05, WHITE);

  const pWest = new Front(b, P(22.54, 12.02), P(22.54, 7.82));
  const pLo = opening(0.95, 3.25, 0.75, 2.65);
  const pHi = opening(0.95, 3.25, 4.38, 6.25);
  closedWall(pWest, rect(0, pWest.len, FOOT, yWall), [pLo, pHi], BLUE, 0.14, 0.35);
  glazeSimpleGrid(pWest, pLo, 2, 2, 0.14, true);
  glazeSimpleGrid(pWest, pHi, 2, 2, 0.14, true);
  copingBar(pWest, 0, pWest.len, Y_MAIN, -0.35, 0.05, WHITE);

  // South-west step-back front (v = 12.02, u = 9.28..22.54, len = 13.26 m)
  const f = new Front(b, P(9.28, 12.02), P(22.54, 12.02));

  // Corner Pier SW1 (u = 9.28..12.08, 2.80 m) with white sign board and blue P/J school mark (photos/south-west.jpg)
  solid(f, 0.00, 2.80, FOOT, yWall, -PIER_DEPTH, 0, BRICK);
  copingBar(f, -0.05, 2.80, Y_MAIN, -PIER_DEPTH, 0.05, WHITE);
  solid(f, 0.28, 0.66, 4.65, 4.85, 0, 0.052, BLUE); // small blue address plaque
  solid(f, 0.85, 2.15, 3.65, 5.15, 0, 0.055, WHITE); // square white sign board
  // Simple blue P/J-like mark on the white board
  solid(f, 1.05, 1.24, 3.92, 4.92, 0.055, 0.108, NAVY);
  const pLoop: P2[] = [
    [1.26, 4.18], [1.78, 4.18], [1.96, 4.38], [1.96, 4.92],
    [1.68, 4.92], [1.68, 4.44], [1.26, 4.44],
  ];
  f.prism(pLoop, 0.055, 0.108, BLUE);

  // Right Pier SW2 (u = 20.64..22.54, extended +0.35 m behind pWest to close the inner corner cleanly)
  solid(f, 11.36, 13.26 + 0.35, FOOT, yWall, -PIER_DEPTH, 0, BRICK);
  copingBar(f, 11.36, 13.26 + 0.35, Y_MAIN, -PIER_DEPTH, 0.05, WHITE);

  // Recessed Bay SW1 (t = 2.80..11.36, w = 8.56 m): green mural left strip + 4-light blue classroom window strip
  const bay = f.sub([2.80, -BAY_RECESS], [11.36, -BAY_RECESS]);
  const W = 8.56;
  const lo = opening(2.10, W - 0.06, 0.63, 2.76);
  const hi = opening(2.10, W - 0.06, 4.38, 5.88);
  closedWall(bay, rect(0, W, FOOT, yWall), [lo, hi], BRICK, 0.14, 0.35);

  const cols4: {w: number; kind: BayColKind}[] = [
    {w: 1.6, kind: 'splitLower'},
    {w: 1.6, kind: 'picture'},
    {w: 1.6, kind: 'picture'},
    {w: 1.4, kind: 'stacked'},
  ];
  glazeClassroomHole(bay, lo, cols4, 1.98);
  glazeClassroomHole(bay, hi, [
    {w: 1.55, kind: 'pairOnly'},
    {w: 1.65, kind: 'picture'},
    {w: 1.65, kind: 'picture'},
    {w: 1.35, kind: 'stacked'},
  ], 5.25, 0.095);

  mural(bay, 0.00, 0.63, yWall, [[2.04, GREEN]]);
  mural(bay, 2.04, 2.77, 4.31, [[W, BLUE]]);
  mural(bay, 2.04, 5.89, yWall, [[W, BLUE]]);

  drawnFlower(bay, 1.02, 4.55, 0.72, GREEN_INK, 0.25);
  drawnFlower(bay, 7.35, 3.55, 0.56, BLUE_INK, 0.18);
  copingBar(bay, 0, W, Y_MAIN, -0.35, 0.105, WHITE);
}

// ---------------------------------------------------------------------------------------------------------------
// 7. West wall of two-storey main block (u = 9.28, v = 31.40..12.02) & one-storey NW block (y = 5.10)

function buildWestMainAndNorthWestWalls(b: BuildingTools) {
  // --- Two-storey west wall (u = 9.28, v = 31.40..12.02, len = 19.38 m) ---
  const f = new Front(b, P(9.28, 31.40), P(9.28, 12.02));
  const yWall = Y_MAIN - COPING_H;

  const piers: [number, number][] = [
    [0.00, 1.65],
    [8.15, 10.55],
    [17.05, 19.38 - PIER_DEPTH], // butt-joints Pier SW1 at t = 18.70
  ];
  piers.forEach(([p0, p1], idx) => {
    solid(f, p0, p1, FOOT, yWall, -PIER_DEPTH, 0, BRICK);
    const cL = idx === 0 ? p0 - 0.05 : p0;
    copingBar(f, cL, p1, Y_MAIN, -PIER_DEPTH, 0.05, WHITE);
  });
  rainPipe(f, 8.55, 7.42, WHITE, false);
  rainPipe(f, 18.42, 7.42, WHITE, false);

  // Bay W1 (t = 1.65..8.15, w = 6.50 m, green/blue) and Bay W2 (t = 10.55..17.05, w = 6.50 m, pale blue)
  for (const [b0, b1, leftCol, rightCol] of [
    [1.65, 8.15, GREEN, BLUE],
    [10.55, 17.05, BLUE, BLUE],
  ] as [number, number, Col, Col][]) {
    const bay = f.sub([b0, -BAY_RECESS], [b1, -BAY_RECESS]);
    const W = b1 - b0;
    const lo = opening(0.05, W - 0.05, 0.63, 2.76);
    const hi = opening(0.05, W - 0.05, 4.38, 6.55);
    closedWall(bay, rect(0, W, FOOT, yWall), [lo, hi], BRICK, 0.14, 0.35);

    const cols3: {w: number; kind: BayColKind}[] = [
      {w: 2.35, kind: 'splitLower'},
      {w: 2.70, kind: 'picture'},
      {w: 1.15, kind: 'stacked'},
    ];
    glazeClassroomHole(bay, lo, cols3, 1.98);
    glazeClassroomHole(bay, hi, cols3, 5.75, 0.095);

    solid(bay, 0.00, 3.90, 2.77, 4.31, 0, 0.055, leftCol);
    solid(bay, 3.90, W, 2.77, 4.31, 0, 0.055, rightCol);
    solid(bay, 0.00, 3.90, 6.56, yWall, 0, 0.055, leftCol);
    solid(bay, 3.90, W, 6.56, yWall, 0, 0.055, rightCol);

    drawnFlower(bay, 1.45, 3.55, 0.56, leftCol === GREEN ? GREEN_INK : BLUE_INK, 0.20);
    if (leftCol === BLUE) {
      drawnFlower(bay, 5.25, 3.58, 0.55, BLUE_INK, 0.45);
    }
    copingBar(bay, 0, W, Y_MAIN, -0.35, 0.105, WHITE);
  }

  // --- One-storey north-west block west front (v = 43.80..31.40, y = 5.10) ---
  const yNwWall = Y_NW - COPING_H; // 4.98

  // North stretch (u = 9.28, v = 43.80..35.99, len = 7.81 m): two brick piers flanking a 5.11 m recessed green/blue bay
  const nwN = new Front(b, P(9.28, 43.80), P(9.28, 35.99));
  solid(nwN, 0.00, 1.35, FOOT, yNwWall, -PIER_DEPTH, 0, BRICK);
  copingBar(nwN, 0.00, 1.35, Y_NW, -PIER_DEPTH, 0.05, WHITE);
  solid(nwN, 6.46, 7.81, FOOT, yNwWall, -PIER_DEPTH, 0, BRICK);
  copingBar(nwN, 6.46, 7.81 + 0.05, Y_NW, -PIER_DEPTH, 0.05, WHITE);

  const nwBay = nwN.sub([1.35, -BAY_RECESS], [6.46, -BAY_RECESS]);
  const nwWin = opening(0.05, nwBay.len - 0.05, 0.75, 2.78);
  closedWall(nwBay, rect(0, nwBay.len, FOOT, yNwWall), [nwWin], BRICK, 0.14, 0.35);
  glazeClassroomHole(nwBay, nwWin, [{w: 2.2, kind: 'splitLower'}, {w: 1.8, kind: 'picture'}, {w: 1.0, kind: 'stacked'}], 1.98);
  mural(nwBay, 0, 2.79, yNwWall, [[2.60, GREEN], [nwBay.len, BLUE]]);
  drawnFlower(nwBay, 1.30, 3.88, 0.56, GREEN_INK, 0.25);
  copingBar(nwBay, 0, nwBay.len, Y_NW, -0.35, 0.105, WHITE);

  // Recessed schoolyard entrance porch (u = 10.22, v = 35.99..31.77, 0.94 m step back) and brick cheeks
  const porchN = new Front(b, P(9.28, 35.99), P(10.22, 35.99));
  solid(porchN, PIER_DEPTH, 0.94, FOOT, yNwWall, -0.35, 0, BRICK);
  copingBar(porchN, PIER_DEPTH, 0.94, Y_NW, -0.35, 0.05, WHITE);

  const porchW = new Front(b, P(10.22, 35.99), P(10.22, 31.77));
  const pDoor = opening(0.45, 2.02, 0.00, 2.22);
  const pSideWin = opening(2.35, 3.85, 0.75, 2.76);
  closedWall(porchW, rect(0, porchW.len, FOOT, yNwWall), [pDoor, pSideWin], BLUE, 0.15, 0.35);
  buildDoubleDoor(porchW, pDoor, 0.15, false);
  glazeSimpleGrid(porchW, pSideWin, 2, 2, 0.14, true);
  mural(porchW, 2.15, 2.78, yNwWall, [[porchW.len, GREEN]]);
  copingBar(porchW, -0.35, porchW.len + 0.35, Y_NW, -0.35, 0.055, WHITE);

  const porchS = new Front(b, P(10.22, 31.77), P(9.28, 31.77));
  solid(porchS, 0, 0.94 - 0.35, FOOT, yNwWall, -0.35, 0, BRICK);
  copingBar(porchS, 0, 0.94 - 0.35, Y_NW, -0.35, 0.05, WHITE);

  const linkS = new Front(b, P(9.28, 31.77), P(9.28, 31.40));
  solid(linkS, 0, linkS.len, FOOT, yNwWall, -0.35, 0, BRICK);
  copingBar(linkS, -0.05, linkS.len, Y_NW, -0.35, 0.05, WHITE);
}

// ---------------------------------------------------------------------------------------------------------------
// 8. Rear north walls and upper step-up walls (no photo — plain brown brick with simple windows)

function buildRearAndStepWalls(b: BuildingTools) {
  const yMainWall = Y_MAIN - COPING_H;
  const yNeWall = Y_NE - COPING_H;
  const yNwWall = Y_NW - COPING_H;

  // 1-storey NE wing rear north wall (v = 46.12, u = 64.97..54.96), west return (u = 54.96, v = 46.12..43.80) & inner link
  const neNorth = new Front(b, P(64.97, 46.12), P(54.96, 46.12));
  const neHoles = [opening(1.80, 4.20, 0.85, 2.65), opening(5.80, 8.20, 0.85, 2.65)];
  closedWall(neNorth, rect(PIER_DEPTH, neNorth.len, FOOT, yNeWall), neHoles, BRICK, 0.14, 0.35);
  for (const h of neHoles) glazeSimpleGrid(neNorth, h, 2, 2);
  copingBar(neNorth, PIER_DEPTH, neNorth.len + 0.05, Y_NE, -0.35, 0.05, WHITE);

  const neRet = new Front(b, P(54.96, 46.12), P(54.96, 43.80));
  closedWall(neRet, rect(0.35, neRet.len, FOOT, yNeWall), [], BRICK, 0.14, 0.35);
  copingBar(neRet, 0.35, neRet.len, Y_NE, -0.35, 0.05, WHITE);

  const neLink = new Front(b, P(54.96, 43.80), P(53.00, 43.80));
  closedWall(neLink, rect(0, neLink.len, FOOT, yNeWall), [], BRICK, 0.14, 0.35);
  copingBar(neLink, -0.35, neLink.len, Y_NE, -0.35, 0.05, WHITE);

  // 2-storey northern wing exterior north wall (v = 43.80, u = 53.00..34.80, len = 18.20 m; no photo)
  const mainNorth = new Front(b, P(53.00, 43.80), P(34.80, 43.80));
  const mnCols = [3.10, 9.10, 15.10];
  const mnHoles: Hole[] = [
    ...mnCols.map(t => ({t, w: 3.20, y0: 0.75, y1: 2.65})),
    ...mnCols.map(t => ({t, w: 3.20, y0: 4.38, y1: 6.35})),
  ];
  closedWall(mainNorth, rect(0, mainNorth.len, FOOT, yMainWall), mnHoles, BRICK, 0.14, 0.35);
  for (const h of mnHoles) glazeSimpleGrid(mainNorth, h, 3, 2);
  copingBar(mainNorth, -0.05, mainNorth.len + 0.05, Y_MAIN, -0.35, 0.05, WHITE);

  // 1-storey NW link exposed north wall between northern 2-storey wing and sports hall (v = 43.80, u = 34.80..29.21; no photo)
  const nwNorth = new Front(b, P(34.80, 43.80), P(29.21, 43.80));
  const nwNHole = opening(1.35, 4.25, 0.85, 2.75);
  closedWall(nwNorth, rect(0, nwNorth.len, FOOT, yNwWall), [nwNHole], BRICK, 0.14, 0.35);
  glazeSimpleGrid(nwNorth, nwNHole, 2, 2);
  copingBar(nwNorth, 0, nwNorth.len, Y_NW, -0.35, 0.05, WHITE);

  // Upper step-up walls of the 2-storey main block above the 1-storey NE (y = 3.73) and NW (y = 4.93) roofs (no photo)
  const stepNE1 = new Front(b, P(64.97, 31.40), P(53.00, 31.40)); // faces north over NE wing
  const sNe1Holes = [opening(2.20, 5.20, 4.38, 6.35), opening(7.00, 10.00, 4.38, 6.35)];
  closedWall(stepNE1, rect(PIER_DEPTH, stepNE1.len, 3.73, yMainWall), sNe1Holes, BRICK, 0.14, 0.35);
  for (const h of sNe1Holes) glazeSimpleGrid(stepNE1, h, 2, 2);
  copingBar(stepNE1, PIER_DEPTH, stepNE1.len, Y_MAIN, -0.35, 0.05, WHITE);

  const stepNE2 = new Front(b, P(53.00, 31.40), P(53.00, 43.80)); // faces east over NE wing
  const sNe2Holes = [opening(2.00, 5.00, 4.38, 6.35), opening(7.20, 10.20, 4.38, 6.35)];
  closedWall(stepNE2, rect(0, stepNE2.len - 0.35, 3.73, yMainWall), sNe2Holes, BRICK, 0.14, 0.35);
  for (const h of sNe2Holes) glazeSimpleGrid(stepNE2, h, 2, 2);
  copingBar(stepNE2, 0, stepNE2.len - 0.35, Y_MAIN, -0.35, 0.05, WHITE);

  const stepNW1 = new Front(b, P(34.80, 43.80), P(34.80, 31.40)); // faces west over NW roof
  const sNw1Holes = [opening(2.00, 5.20, 5.38, 6.55), opening(7.20, 10.40, 5.38, 6.55)];
  closedWall(stepNW1, rect(0.35, stepNW1.len, 4.93, yMainWall), sNw1Holes, BRICK, 0.14, 0.35);
  for (const h of sNw1Holes) glazeSimpleGrid(stepNW1, h, 3, 1);
  copingBar(stepNW1, 0.35, stepNW1.len, Y_MAIN, -0.35, 0.05, WHITE);

  const stepNW2 = new Front(b, P(34.80, 31.40), P(9.28, 31.40)); // faces north over NW roof
  const sNw2Holes = [3.6, 9.4, 15.2, 21.0].map(t => ({t, w: 3.40, y0: 5.38, y1: 6.55}));
  closedWall(stepNW2, rect(0, stepNW2.len - PIER_DEPTH, 4.93, yMainWall), sNw2Holes, BRICK, 0.14, 0.35);
  for (const h of sNw2Holes) glazeSimpleGrid(stepNW2, h, 3, 1);
  copingBar(stepNW2, -0.35, stepNW2.len - PIER_DEPTH, Y_MAIN, -0.35, 0.05, WHITE);
}

// ---------------------------------------------------------------------------------------------------------------
// 9. Sports hall (u = 4.30..29.21, v = 43.80..65.25, y = 9.30) and its two one-storey wings (y = 5.20)

function buildSportsHallAndWings(b: BuildingTools) {
  const yGymWall = Y_GYM - COPING_H; // 9.18
  const yWingWall = Y_WING - COPING_H; // 5.08

  // --- North wall of sports hall (v = 65.25, u = 29.21..4.30, len = 24.91 m; read from photos/north.jpg) ---
  const north = new Front(b, P(29.21, 65.25), P(4.30, 65.25));
  const exitDoors = [opening(4.20, 5.75, 0.00, 2.15), opening(19.16, 20.71, 0.00, 2.15)];
  closedWall(north, rect(0, north.len, FOOT, yGymWall), exitDoors, BRICK, 0.16, 0.35);
  for (const d of exitDoors) buildDoubleDoor(north, d, 0.16, false);

  // Four pale grey-green metal panel bays (y = 3.50..9.18) between brick corner piers, divided by 3 vertical pipe channels
  const bayEdges: [number, number][] = [
    [1.25, 6.45],
    [6.73, 12.31],
    [12.59, 18.17],
    [18.45, 23.66],
  ];
  for (const [a, e] of bayEdges) {
    // Three horizontal metal cladding courses standing 10.5 cm proud of brick (5.3 cm proud of the stone pipe channels)
    solid(north, a, e, 3.50, 3.96, 0, 0.105, METAL);
    solid(north, a, e, 4.00, 6.56, 0, 0.105, METAL);
    solid(north, a, e, 6.60, yGymWall, 0, 0.105, METAL);
  }
  for (const pt of [6.59, 12.45, 18.31]) {
    solid(north, pt - 0.14, pt + 0.14, 3.50, yGymWall, 0, 0.052, STONE);
    rainPipe(north, pt, 9.20, METAL, false, 0.115);
  }
  copingBar(north, -0.05, north.len + 0.05, Y_GYM, -0.35, 0.155, METAL);

  // --- South wall of sports hall (v = 43.80, u = 4.30..29.21; read from photos/west-far.jpg, photos/west.jpg, aerial) ---
  const south = new Front(b, P(4.30, 43.80), P(29.21, 43.80));
  const southRing: P2[] = [
    [0.00, FOOT],
    [4.98, FOOT],
    [4.98, 4.93],
    [south.len, 4.93],
    [south.len, yGymWall],
    [0.00, yGymWall],
  ];
  const swDoor = opening(2.75, 3.85, 0.00, 2.15);
  closedWall(south, southRing, [swDoor], BRICK, 0.15, 0.35);
  buildPlainSingleDoor(south, swDoor, 0.15);
  // White and pale-blue mural panels between the west (0..2.25) and east (23.10..24.91) brown brick corner piers
  mural(south, 2.25, 2.40, 5.20, [[4.98, BLUE]]);
  mural(south, 2.25, 5.20, yGymWall, [[23.10, MURAL]]);
  drawnSpray(south, 5.80, 6.20, 0.85, BLUE_INK, 0.25);
  drawnFlower(south, 11.50, 6.40, 0.80, BLUE_INK, 0.15);
  copingBar(south, -0.05, south.len + 0.05, Y_GYM, -0.35, 0.06, METAL);

  // --- West wall of sports hall (u = 4.30, v = 65.25..43.80, len = 21.45 m; read from photos/west-far.jpg) ---
  const west = new Front(b, P(4.30, 65.25), P(4.30, 43.80));
  const westRing: P2[] = [
    [0.35, FOOT],
    [5.05, FOOT],
    [5.05, 5.03],
    [16.75, 5.03],
    [16.75, FOOT],
    [west.len - 0.35, FOOT],
    [west.len - 0.35, yGymWall],
    [0.35, yGymWall],
  ];
  const wClerestory = opening(5.45, 16.35, 5.42, 6.22);
  closedWall(west, westRing, [wClerestory], BRICK, 0.14, 0.35);
  glazeSimpleGrid(west, wClerestory, 6, 1, 0.14, true);
  // Metal cladding wrapping north-west corner (t = 1.25..5.05) and green/blue upper fascia over west wing (t = 5.05..19.20)
  solid(west, 1.25, 5.05, 3.50, yGymWall, 0, 0.055, METAL);
  mural(west, 5.05, 6.24, yGymWall, [[12.20, GREEN], [19.20, BLUE]]);
  drawnFlower(west, 15.60, 7.60, 0.72, BLUE_INK, 0.22);
  copingBar(west, 0.35, west.len - 0.35, Y_GYM, -0.35, 0.06, METAL);

  // --- East wall of sports hall (u = 29.21, v = 43.80..65.25, len = 21.45 m; no street photo) ---
  const east = new Front(b, P(29.21, 43.80), P(29.21, 65.25));
  const eastRing: P2[] = [
    [0.35, FOOT],
    [4.61, FOOT],
    [4.61, 5.03],
    [16.40, 5.03],
    [16.40, FOOT],
    [east.len - 0.35, FOOT],
    [east.len - 0.35, yGymWall],
    [0.35, yGymWall],
  ];
  const eClerestory = opening(5.05, 15.95, 5.42, 6.22);
  closedWall(east, eastRing, [eClerestory], BRICK, 0.14, 0.35);
  glazeSimpleGrid(east, eClerestory, 6, 1, 0.14, true);
  solid(east, 1.25, 4.95, 3.50, yGymWall, 0, 0.055, METAL);
  solid(east, 4.95, 16.05, 6.24, yGymWall, 0, 0.055, METAL);
  solid(east, 16.05, east.len - 1.25, 3.50, yGymWall, 0, 0.055, METAL);
  rainPipe(east, 4.80, 9.20, METAL, false, 0.075);
  rainPipe(east, 16.20, 9.20, METAL, false, 0.075);
  copingBar(east, 0.35, east.len - 0.35, Y_GYM, -0.35, 0.06, METAL);

  // --- One-storey West Locker Wing (u = 0.00..4.30, v = 48.50..60.20, y = 5.20) ---
  const wwN = new Front(b, P(4.30, 60.20), P(0.00, 60.20));
  const wwNHole = opening(1.30, 3.00, 2.85, 3.75);
  closedWall(wwN, rect(0, wwN.len, FOOT, yWingWall), [wwNHole], BRICK, 0.14, 0.35);
  glazeSimpleGrid(wwN, wwNHole, 2, 1);
  copingBar(wwN, 0, wwN.len + 0.05, Y_WING, -0.35, 0.05, WHITE);

  const wwW = new Front(b, P(0.00, 60.20), P(0.00, 48.50));
  const wwDoor = opening(1.10, 2.15, 0.00, 2.15);
  const wwWins = [3.60, 6.10, 8.60, 10.50].map(t => ({t, w: 1.45, y0: 2.85, y1: 3.75}));
  closedWall(wwW, rect(0.35, wwW.len - 0.35, FOOT, yWingWall), [wwDoor, ...wwWins], BRICK, 0.14, 0.35);
  buildPlainSingleDoor(wwW, wwDoor, 0.14);
  for (const h of wwWins) glazeSimpleGrid(wwW, h, 2, 1);
  copingBar(wwW, 0.35, wwW.len - 0.35, Y_WING, -0.35, 0.05, WHITE);

  const wwS = new Front(b, P(0.00, 48.50), P(4.30, 48.50));
  const wwSHole = opening(1.30, 3.00, 2.85, 3.75);
  closedWall(wwS, rect(0, wwS.len, FOOT, yWingWall), [wwSHole], BRICK, 0.14, 0.35);
  glazeSimpleGrid(wwS, wwSHole, 2, 1);
  copingBar(wwS, -0.05, wwS.len, Y_WING, -0.35, 0.05, WHITE);

  // --- One-storey East Locker Wing (u = 29.21..33.51, v = 48.41..60.20, y = 5.20; no photo) ---
  const ewS = new Front(b, P(29.21, 48.41), P(33.51, 48.41));
  const ewSHole = opening(1.30, 3.00, 2.85, 3.75);
  closedWall(ewS, rect(0, ewS.len, FOOT, yWingWall), [ewSHole], BRICK, 0.14, 0.35);
  glazeSimpleGrid(ewS, ewSHole, 2, 1);
  copingBar(ewS, 0, ewS.len + 0.05, Y_WING, -0.35, 0.05, WHITE);

  const ewE = new Front(b, P(33.51, 48.41), P(33.51, 60.20));
  const ewDoor = opening(1.10, 2.15, 0.00, 2.15);
  const ewWins = [3.65, 6.15, 8.65, 10.55].map(t => ({t, w: 1.45, y0: 2.85, y1: 3.75}));
  closedWall(ewE, rect(0.35, ewE.len - 0.35, FOOT, yWingWall), [ewDoor, ...ewWins], BRICK, 0.14, 0.35);
  buildPlainSingleDoor(ewE, ewDoor, 0.14);
  for (const h of ewWins) glazeSimpleGrid(ewE, h, 2, 1);
  copingBar(ewE, 0.35, ewE.len - 0.35, Y_WING, -0.35, 0.05, WHITE);

  const ewN = new Front(b, P(33.51, 60.20), P(29.21, 60.20));
  const ewNHole = opening(1.30, 3.00, 2.85, 3.75);
  closedWall(ewN, rect(0, ewN.len, FOOT, yWingWall), [ewNHole], BRICK, 0.14, 0.35);
  glazeSimpleGrid(ewN, ewNHole, 2, 1);
  copingBar(ewN, -0.05, ewN.len, Y_WING, -0.35, 0.05, WHITE);
}

// ---------------------------------------------------------------------------------------------------------------
// 10. Closed flat roof slabs (always 5 cm inside outer wall faces) and rooftop plant room, ducts & skylights

/** Append 5 cm-inset vertices along a stepped pier-and-recessed-bay facade so no roof edge touches a wall or cheek plane. */
function pushSteppedInset(
  pts: P2[],
  bays: readonly [number, number][],
  sStart: number,
  sEnd: number,
  toUv: (s: number, inset: number) => P2,
) {
  const dir = sEnd >= sStart ? 1 : -1;
  const pierIn = 0.05;
  const bayIn = BAY_RECESS + 0.05; // 0.38 m
  pts.push(toUv(sStart, pierIn));
  for (const [b0, b1] of bays) {
    const enter = b0 - dir * 0.05;
    const leave = b1 + dir * 0.05;
    pts.push(toUv(enter, pierIn), toUv(enter, bayIn), toUv(leave, bayIn), toUv(leave, pierIn));
  }
  pts.push(toUv(sEnd, pierIn));
}

function buildAllRoofsAndPlant(b: BuildingTools) {
  // 1. Two-storey Main Block flat roof (y = 7.20..7.33, 5 cm inside every pier, bay wall, recess and step wall)
  const mainUv: P2[] = [];
  // South west stretch (u = 21.25..52.95)
  pushSteppedInset(
    mainUv,
    [[22.75, 28.98], [31.32, 35.92], [38.12, 42.85], [45.05, 51.30]],
    21.25,
    52.95,
    (u, ins) => [u, ins],
  );
  // South entrance recess (u = 53.00..57.19, v = 1.30)
  mainUv.push([52.95, 1.35], [57.24, 1.35]);
  // South east stretch (u = 57.24..64.92)
  pushSteppedInset(mainUv, [[61.48, 63.28]], 57.24, 64.92, (u, ins) => [u, ins]);
  // East 2-storey wall (v = 0.05..31.35)
  pushSteppedInset(
    mainUv,
    [[2.75, 7.45], [9.95, 16.25], [18.75, 22.35], [23.80, 29.45]],
    0.05,
    31.35,
    (v, ins) => [64.97 - ins, v],
  );
  // Northern 2-storey wing & step walls (5 cm inside every step wall)
  mainUv.push(
    [52.95, 31.35],
    [52.95, 43.75],
    [34.85, 43.75],
    [34.85, 31.35],
  );
  // West 2-storey wall (v = 31.35..12.07)
  pushSteppedInset(
    mainUv,
    [[29.75, 23.25], [20.85, 14.35]],
    31.35,
    12.07,
    (v, ins) => [9.28 + ins, v],
  );
  // South-west step-back front (u = 9.33..22.49 at v = 12.02) and pocket (v = 7.82..12.02)
  pushSteppedInset(mainUv, [[12.08, 20.64]], 9.33, 22.49, (u, ins) => [u, 12.02 + ins]);
  mainUv.push([22.59, 12.07], [22.59, 7.77], [21.25, 7.77]);

  closedRoofDeck(b, mainUv.map(([u, v]) => P(u, v)), 7.20, 7.33, ROOF);

  // 2. One-storey NE wing roof (y = 3.60..3.73, 5 cm inside outer walls, tucked 15 cm under Volume 1 step walls)
  const neUv: P2[] = [[52.85, 31.25]];
  pushSteppedInset(neUv, [[32.65, 37.85], [39.85, 44.65]], 31.25, 46.07, (v, ins) => [64.97 - ins, v]);
  neUv.push([55.01, 46.07], [55.01, 43.75], [52.85, 43.75]);
  closedRoofDeck(b, neUv.map(([u, v]) => P(u, v)), 3.60, 3.73, ROOF);

  // 3. One-storey NW block roof (y = 4.80..4.93, 5 cm inside outer walls, tucked 15 cm under Main Block & Sports Hall)
  const nwUv: P2[] = [
    [34.95, 31.25],
    [34.95, 43.75],
    [29.15, 43.75],
    [29.15, 43.95],
    [9.33, 43.95],
  ];
  pushSteppedInset(nwUv, [[42.45, 37.34]], 43.75, 36.04, (v, ins) => [9.28 + ins, v]);
  nwUv.push([10.27, 36.04], [10.27, 31.72], [9.33, 31.72], [9.33, 31.25]);
  closedRoofDeck(b, nwUv.map(([u, v]) => P(u, v)), 4.80, 4.93, ROOF);

  // 4. Sports hall roof (y = 9.00..9.13) and its West & East one-storey wing roofs (y = 4.90..5.03)
  const rectDeck = (u0: number, u1: number, v0: number, v1: number, y0: number, y1: number) =>
    closedRoofDeck(b, [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], y0, y1, ROOF);

  rectDeck(4.35, 29.16, 43.85, 65.20, 9.00, 9.13);
  rectDeck(0.05, 4.45, 48.55, 60.15, 4.90, 5.03);
  rectDeck(29.06, 33.46, 48.46, 60.15, 4.90, 5.03);

  // 5. Main roof plant room (u = 32.0..46.8, v = 14.5..17.2, y = 10.00 / 11.20) & three simple 0.8 m air duct boxes
  const roofAxis = new Front(b, P(0, 0), P(65, 0));
  // Lower west plant housing (u = 32.0..40.5, y = 7.33..10.00) and taller east tower (u = 40.5..46.8, y = 7.33..11.20)
  solid(roofAxis, 32.0, 40.5, 7.33, 9.94, -17.2, -14.5, METAL);
  solid(roofAxis, 32.05, 40.45, 9.94, 10.02, -17.15, -14.55, ROOF);
  solid(roofAxis, 40.5, 46.8, 7.33, 11.14, -17.2, -14.5, METAL);
  solid(roofAxis, 40.55, 46.75, 11.14, 11.22, -17.15, -14.55, ROOF);

  // Three simple 0.8 m high metal air duct trunks on the main roof + one on the NW roof (aerial-north-up.jpg, FACTS.md)
  solid(roofAxis, 33.8, 35.1, 7.33, 8.15, -30.5, -17.2, METAL);
  solid(roofAxis, 35.1, 45.4, 7.33, 8.15, -22.1, -21.0, METAL);
  solid(roofAxis, 36.2, 43.2, 7.33, 8.08, -10.3, -9.3, METAL);
  solid(roofAxis, 14.5, 24.5, 4.93, 5.58, -38.4, -37.5, METAL);

  // Five low square roof skylights visible on the main flat roof in aerial-north-up.jpg
  for (const [uc, vc] of [[32.5, 6.5], [50.8, 7.8], [50.5, 17.5], [45.2, 23.8], [39.8, 28.2]] as [number, number][]) {
    solid(roofAxis, uc - 0.62, uc + 0.62, 7.33, 7.46, -(vc + 0.62), -(vc - 0.62), STONE);
    solid(roofAxis, uc - 0.54, uc + 0.54, 7.46, 7.52, -(vc + 0.54), -(vc - 0.54), GLASS);
  }
}
