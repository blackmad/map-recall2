/**
 * Corantijnstraat 2, Amsterdam-West: yellow-brick primary school of 1924 in the Amsterdam School manner,
 * almost symmetric left to right about `u = 26.22`, with two sculpted end fronts on Hoofdweg (east) and
 * Corantijnstraat (west) (BAG pand 0363100012080308).
 *
 * Plan frame `P(u, v)` (`corantijnstraat-2-frame.ts`): `u` runs `0.06..52.38 m` from WEST (Corantijnstraat) to EAST
 * (Hoofdweg) along the south playground side; `v` runs `0.00..15.13 m` from SOUTH (playground) to NORTH (rear courtyard
 * and abutting perimeter housing). Street level is `y = 0`; all grounded walls run down to `y = -0.48`.
 *
 * What was read per wall and roof, and from which photo:
 *
 * 1. East sculpted end front on Hoofdweg (`u = 52.38` ground wall, `u = 52.26` upper flanks, `u = 51.78` stair slot,
 *    `u = 50.40` south and north set-back corners, `v = 0.00..15.13`), read from `rect/east-2021.jpg`, `rect/east.jpg`,
 *    `rect/east-2024.jpg`, `photos/east.jpg`, `photos/east-far.jpg`, `photos/north-east.jpg` and `photos/south-east.jpg`:
 *    - Asymmetric north/south corner margins around composition centre `v = 8.16`: wide `2.35 m` south corner podium
 *      (`v = 0.00..2.35`) and narrow `1.18 m` north corner step-back (`v = 13.95..15.13`) beside the brown neighbour.
 *    - Stepped brown clinker foot (`greyBrick`, 5.5 cm proud): `y = -0.48..0.68` on outer wings (`v = 0.00..3.40` and
 *      `12.60..15.13`), stepping up to `y = 2.28` across `v = 3.40..6.64` and `9.68..12.60`, and `y = -0.48..0.80`
 *      beneath the central ground-floor window. Graffiti omitted.
 *    - Central wide white ground-floor window (`v = 6.72..9.60`, `y = 0.88..2.88`): 3 columns (`0.56 | 1.52 | 0.56 m`,
 *      narrow-wide-narrow) x 5 horizontal panes high (4 horizontal glazing bars), with stone sill.
 *    - Recessed brown-red door (`red`, `v = 10.32..11.36`, `y = 0.02..2.20`) sheltered under the north curved box
 *      (`photos/east-far.jpg`); corresponding south bay under the south curved box is solid brown brick (`rect/east-2021.jpg`).
 *    - Two D-shaped curved yellow-brick boxes (`v = 4.68..6.28` and `10.04..11.64`, `y = 2.28..3.82`) capped in dark
 *      `stone` (`y = 3.82..3.98`), projecting in front of the heavy overhanging yellow-brick band (`y = 3.20..5.14`,
 *      standing `0.38 m` proud of the ground wall and `0.50 m` proud of the upper flanks, wrapping around the `v = 0`
 *      south corner to `u = 50.35` with a dark `stone` cap `y = 5.14..5.30` and terminal `stone` blocks at `v = 6.12..6.38`,
 *      `v = 9.94..10.20` and `u = 50.12..50.40`).
 *    - Between the two fins (`v = 6.32..10.00`), the yellow-brick breastwork rises above `y = 5.14` to a concave-curved
 *      `stone`-capped sill (`y = 6.96` at shoulders with dark `stone` shoulder blocks, dipping to `y = 6.22` at `v = 8.16`).
 *    - Two splayed `31 deg` rectangular yellow-brick fins (`y = 5.30..15.42`, flat `stone` caps `15.42..15.52`) flanking
 *      the stair slot with sharp vertical prows at `(u = 52.66, v = 6.32)` and `(u = 52.66, v = 10.00)`, confirmed flat-topped
 *      and rotated in plan from `aerial-north-up.jpg`, `photos/north-east.jpg` and `photos/east-far.jpg`.
 *    - Deep central stair slot (`u = 51.78`, `v = 6.32..10.00`, parapet `y = 12.82..12.95`): two stacked 4-column
 *      (`wide-narrow-narrow-wide`) white stair windows (`v = 7.16..9.16`): lower 4-row window (`y = 6.26..8.62`) resting
 *      above the concave sill curve, masonry spandrel (`y = 8.62..9.08`), and upper 6-row window (`y = 9.08..12.28`).
 *    - South and north upper flank walls (`u = 52.26`, `v = 2.35..6.10` and `10.22..13.95`, parapet `y = 14.14..14.28`
 *      with vertical `stone` blocks beside each fin) and their south/north step-back cheeks (`v = 2.35` and `v = 13.95`,
 *      `u = 50.40..52.26`):
 *      - Lower corner windows (`y = 5.62..6.60`): `2x1` white casements on the east face (`v = 2.68..3.96` and `12.36..13.64`),
 *        dark `stone` corner mullions on the brick corners, `2x1` white return window on the south cheek (`photos/south-east.jpg`)
 *        and `1x1` white return window on the north cheek (`photos/north-east.jpg`).
 *      - Projecting white corner box windows / oriels (`y = 9.85..11.42`, `STONE` top cap `11.42..11.50` with corner
 *        `stone` lugs): projecting `0.42 m` east and `0.38 m` past the north/south brick corners (`v = 1.97..4.57` and
 *        `11.75..14.33`), with 4 vertical lights (`narrow-wide-wide-narrow`) on the east face and 2 vertical lights on
 *        the north/south return (`photos/south-east.jpg`, `photos/north-east.jpg`), open corner brick reveals and recessed
 *        `dark` interior chamber, plus small `stone` sensor lug (`v = 4.95..5.25`) and grey `copper` bracket (`v = 12.90,
 *        y = 11.95..12.65`).
 *    - Set-back east corner walls at `u = 50.40`: south return (`v = 0.00..2.35`, `y = 5.22..13.88`) and north corner pier
 *      (`v = 13.95..15.13`, `y = 5.22..13.18`, `photos/north-east.jpg`).
 *
 * 2. West sculpted end front on Corantijnstraat (`u = 0.06` ground wall, `u = 0.18` upper flanks, `u = 0.66` stair slot,
 *    `u = 2.04` south and north set-back corners, `v = 15.13..0.00`), read from `rect/west.jpg`, `rect/west-2021-12.jpg`,
 *    `rect/west-2024.jpg`, `photos/west.jpg`, `photos/south-west.jpg` and `photos/south-west-far.jpg`:
 *    - True mirror of the east sculpted end front across `u = 26.22` (same `v = 8.16` centre, `2.35 m` south playground
 *      terrace, `1.18 m` north neighbour step-back, `greyBrick` stepped foot, `2.88 m` wide 3x5 ground window, two curved
 *      brick boxes, heavy `y = 3.20..5.30` band wrapping onto the south wall with `stone` corbel lug, concave sill, two
 *      `31 deg` flat-topped `y = 15.52` fins, 4x4 + 4x6 central stair windows, corner `y = 5.62..6.60` windows and
 *      projecting `y = 9.85..11.42` white corner box windows), with TWO recessed brown-red (`red`) doors (`v = 10.32..11.36`
 *      and `v = 4.96..6.00`, `y = 0.02..2.20`), small white house-number plaque (`v = 4.55..4.75, y = 1.66..1.80`), and
 *      south-west corner `stone` pilaster (`u = 1.25..1.45, y = -0.48..1.85`, `photos/south-west.jpg`).
 *
 * 3. South playground classroom wings (`v = 0.00`, west `u = 2.04..18.64` and east `u = 33.80..50.40`, parapet `y = 13.88`),
 *    read from `rect/south-right.jpg`, `rect/south-right-2.jpg`, `rect/south-left.jpg`, `photos/south-east.jpg`,
 *    `photos/south-east-far.jpg`, `photos/south-west.jpg` and `photos/south-west-far.jpg`:
 *    - Yellow-brick three-storey walls (`y = -0.48..13.75`, `stone` coping `13.75..13.88`) over a `greyBrick` foot
 *      (`y = -0.48..0.68`).
 *    - Per wing and per storey, two `5.10 m` wide white windows (`u = 4.49..9.59` and `11.49..16.59` on the west wing;
 *      `u = 35.85..40.95` and `42.85..47.95` on the east wing; sills at `y = 1.05, 5.45, 9.80`, heads at `y = 3.85, 8.20,
 *      12.50`), each divided by two heavy posts into three groups (`1.14 | 2.49 | 1.14 m`, middle group split into two
 *      columns, 3 rows high, outer bottom lights subdivided) with `stone` sills and crisp `white` top lintels; sunscreens
 *      omitted. Vertical `copper` rainwater pipes at the inner corners (`u = 18.50` and `u = 33.94`).
 *
 * 4. South prow towers (`u = 18.64..23.40` west, `u = 29.04..33.80` east, `v = 0.00..3.85`, top `y = 15.34`) and stepped
 *    middle playground entrance (`u = 23.40..29.04`: `y = 9.28` front parapet at `v = 0.55..3.20`, `y = 13.88` upper wall
 *    at `v = 3.20`), read from `aerial-north-up.jpg`, `rect/south-right.jpg`, `rect/south-right-2.jpg`,
 *    `photos/south-east.jpg`, `photos/south-east-far.jpg`, `photos/south-west-far.jpg` and `FACTS.md`:
 *    - Shield-plan yellow-brick towers sweeping forward to sharp vertical prows at `(21.22, 0.00)` and `(31.22, 0.00)`,
 *      flat horizontal roofs (`y = 15.02`, `stone` coping `15.20..15.34`), `1x2` white windows on their outer angled south
 *      faces (`y = 1.35..2.85` and `5.65..7.45`, `rect/south-right-2.jpg`), `y = 5.28` re-entrant corner blocks, and
 *      curved `greyBrick` ground-floor entrance drums (`y = -0.48..3.54`, `photos/south-east.jpg`).
 *    - Middle playground front (`v = 0.55, u = 23.40..29.04`): continuous `stone` entrance canopy (`y = 3.40..3.56`),
 *      ground-floor white `2x4` window on the west half (`u = 23.95..25.75, y = 0.88..2.88`) and recessed brown-red (`red`)
 *      double entrance doors with glazed fanlight on the east half (`u = 26.69..28.49, y = 0.02..2.88`,
 *      `photos/south-east-far.jpg`), paired `2x3` white windows on the first floor (`y = 5.45..8.15`, `rect/south-right.jpg`),
 *      and paired `2x3` white windows on the set-back second-floor wall (`v = 3.20, y = 9.80..12.50`).
 *
 * 5. North-west party wall (`v = 15.13, u = 3.46..0.06`) and north-east party wall (`v = 15.13, u = 52.38..48.98`):
 *    no photo (party walls against adjacent 4-storey housing seen in `aerial-north-up.jpg`, `photos/west.jpg` and
 *    `photos/north-east.jpg`) — closed solid brick walls without openings.
 *
 * 6. North courtyard walls (`v = 7.20` upper spine step walls; `v = 11.73` corridor strips `u = 18.11..3.46` and
 *    `u = 48.98..34.33`, parapet `y = 12.65`; end-block inner courtyard cheeks `u = 3.46` and `u = 48.98, v = 11.73..15.13`;
 *    north rear stair wings `u = 18.11..22.39` and `u = 30.05..34.33, v = 11.73..15.10`, parapet `y = 12.65`; central
 *    upper north wall `v = 10.20, u = 30.05..22.39, y = 4.90..13.88`; low rear annex `v = 15.10, u = 30.05..22.39`,
 *    parapet `y = 5.26`):
 *    no photo — kept simple and closed on the BAG outline and AHN laser heights (`13.5, 12.2, 4.9 m`), with three storeys
 *    of small white `2x2` and `1x2` windows, vertical `2x8` stair windows, `stone` sills and copings, `greyBrick` foot,
 *    and a rear brown-red (`red`) courtyard door.
 *
 * 7. Flat roofs (`slate`) and rooftop curbs, read from `FACTS.md` laser heights and `aerial-north-up.jpg`:
 *    sunken `slate` flat roofs inset inside every parapet, three long rooftop skylight curbs (`y = 13.50` east/west
 *    classroom roofs and `y = 8.90` middle roof), and small vent hatches on the prow towers and low rear annex.
 */
import type {BuildingTools} from './cultural-builders';
import {Bow, Front, opening, outline, rect, type Col, type Hole, type P2} from './masonry-front-kit';
import {P} from './corantijnstraat-2-frame';
import {backFace, hull, slabWall, solid} from './shell-front-kit';

const BRICK: Col = 'brick';
const GREY_BRICK: Col = 'greyBrick';
const WHITE: Col = 'white';
const STONE: Col = 'stone';
/** The white-painted timber boxes of the corner windows: a wall, so not `white`, which the checks read as a window frame. */
const CONCRETE: Col = 'concrete';
const RED: Col = 'red';
const COPPER: Col = 'copper';
const SLATE: Col = 'slate';
const DARK: Col = 'dark';
const GLASS: Col = 'glass';

const FOOT = -0.48;
const U_MIRROR_SUM = 52.44; // u_west = 0.06 <-> u_east = 52.38 (mirror axis u = 26.22)

/** Openings are cut 6 mm deeper than their glass so frame and glass stay separate parts and do not weld to the wall. */
const REVEAL_BEHIND_GLASS = 0.006;

type P3 = [number, number, number];

export function buildCorantijnstraat2(b: BuildingTools) {
  buildSculptedEndBlock(b, false); // East end front (Hoofdweg)
  buildSculptedEndBlock(b, true);  // West end front (Corantijnstraat)
  buildSouthClassroomWing(b, false); // East playground classroom wing
  buildSouthClassroomWing(b, true);  // West playground classroom wing
  buildSouthProwTower(b, false); // East shield/prow tower
  buildSouthProwTower(b, true);  // West shield/prow tower
  buildMiddlePlaygroundAndSpine(b);
  buildNorthCourtyardSides(b);
  buildMainRoofsAndSkylights(b);
}

/** Mirror an east-side `u` coordinate across `u = 26.22` when `west` is true. */
const mu = (west: boolean, u: number): number => (west ? +(U_MIRROR_SUM - u).toFixed(4) : u);

/** Create a `Front` from `(uA, vA)` to `(uB, vB)`, or its true 3D mirror across `u = 26.22` when `west` is true. */
function sideFront(b: BuildingTools, west: boolean, uA: number, vA: number, uB: number, vB: number): Front {
  return west ? new Front(b, P(mu(true, uB), vB), P(mu(true, uA), vA)) : new Front(b, P(uA, vA), P(uB, vB));
}

/** Mirror a `[t0, t1]` span (`t0 < t1`) along a `Front` of length `len` so `t0 < t1` always holds. */
const mSpan = (west: boolean, len: number, t0: number, t1: number): [number, number] =>
  west ? [+(len - t1).toFixed(4), +(len - t0).toFixed(4)] : [t0, t1];

/** Mirror a counter-clockwise `P2[]` polygon along `len`, reversing vertex order so it stays counter-clockwise. */
const mRing = (west: boolean, len: number, ring: P2[]): P2[] =>
  west ? ring.map(([t, y]): P2 => [+(len - t).toFixed(4), y]).reverse() : ring;

/** Build an `opening` on a `Front` of length `len`, mirrored when `west` is true. */
function mOpening(west: boolean, len: number, t0: number, t1: number, y0: number, y1: number): Hole {
  const [a, e] = mSpan(west, len, t0, t1);
  return opening(a, e, y0, y1);
}

/** Cut a 0.35 m inward brick wall slab (`o = -0.35..0`) with reveal depth 6 mm deeper than `glassDepth`. */
function cutBrickWall(f: Front, ring: P2[], holes: Hole[], glassDepth = 0.18) {
  slabWall(f, ring, holes, BRICK, glassDepth + REVEAL_BEHIND_GLASS);
}

/** Closed flat roof deck (`slate`) spanning `[u0..u1] x [v0..v1]` from `y0` to `y1` (`u0 < u1, v0 < v1`). */
function flatRoofBox(b: BuildingTools, u0: number, u1: number, v0: number, v1: number, y0: number, y1: number) {
  const a = Math.min(u0, u1);
  const e = Math.max(u0, u1);
  const f = new Front(b, P(a, v0), P(e, v0));
  solid(f, 0, e - a, y0, y1, -(v1 - v0), 0, SLATE);
}

/** Closed horizontal prism (`y0..y1`) over a convex ground polygon `pts` in native `(x, z)` metres. */
function convexHorizontalSlab(b: BuildingTools, pts: P2[], y0: number, y1: number, c: Col) {
  const top: P3[] = pts.map(([x, z]) => [x, y1, z]);
  const bot: P3[] = pts.map(([x, z]) => [x, y0, z]);
  const sides: (readonly [P3[], Col])[] = pts.map((p, i) => {
    const q = pts[(i + 1) % pts.length];
    return [[[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], c] as const;
  });
  hull(b, [[top, c], [bot, c], ...sides]);
}

/** Overhanging stone coping along a `Front` (`o = back..out`). */
function wallCoping(f: Front, t0: number, t1: number, y0: number, y1: number, back = -0.38, out = 0.07) {
  solid(f, t0, t1, y0, y1, back, out, STONE);
}

/** Four butt-jointed 6-sided frame bars inside `[t0..t1, y0..y1]` from `z0` to `z1` (`z1 - z0 < bar`). */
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
 * Recessed multi-pane window with `glass` at `-depth`, white outer frame shallower than wide (`frameDepth < bar`),
 * and 3.1 cm deep non-overlapping glazing bars touching the glass (`-depth .. -depth + 0.031`).
 */
function glazeGridWindow(
  f: Front,
  h: Hole,
  cols: number,
  rows: number,
  opts: {depth?: number; bar?: number; frameDepth?: number; muntin?: number; sill?: boolean; lintel?: boolean} = {},
) {
  const {depth = 0.18, bar = 0.072, frameDepth = 0.054, muntin = 0.028, sill = false, lintel = false} = opts;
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
    solid(f, t0 - 0.05, t1 + 0.05, h.y0 - 0.09, h.y0, 0, 0.085, STONE);
  }
  if (lintel) {
    solid(f, t0 - 0.04, t1 + 0.04, h.y1, h.y1 + 0.07, 0, 0.065, WHITE);
  }
}

/**
 * Window with custom relative column weights (e.g. `[0.56, 1.52, 0.56]` or `[0.56, 0.34, 0.34, 0.56]`)
 * and `rows` equal horizontal pane bands, with 3.1 cm glazing bars touching the glass.
 */
function glazeWeightedColsWindow(
  f: Front,
  h: Hole,
  colWeights: readonly number[],
  rows: number,
  opts: {depth?: number; bar?: number; frameDepth?: number; postW?: number; muntin?: number; sill?: boolean} = {},
) {
  const {depth = 0.18, bar = 0.074, frameDepth = 0.055, postW = 0.058, muntin = 0.030, sill = false} = opts;
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  f.face(outline(h), [], -depth, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, bar, -depth, -depth + frameDepth, WHITE);

  const inL = t0 + bar;
  const inR = t1 - bar;
  const inB = h.y0 + bar;
  const inT = h.y1 - bar;
  const nCols = colWeights.length;
  const totalW = colWeights.reduce((s, w) => s + w, 0);
  const clearW = inR - inL - (nCols - 1) * postW;

  const colSpans: [number, number][] = [];
  let cur = inL;
  for (let i = 0; i < nCols; i++) {
    const w = (clearW * colWeights[i]) / totalW;
    colSpans.push([cur, cur + w]);
    if (i + 1 < nCols) {
      solid(f, cur + w, cur + w + postW, inB, inT, -depth, -depth + 0.042, WHITE);
    }
    cur += w + postW;
  }

  for (const [ca, ce] of colSpans) {
    for (let j = 1; j < rows; j++) {
      const y = inB + ((inT - inB) * j) / rows;
      solid(f, ca, ce, y - muntin / 2, y + muntin / 2, -depth, -depth + 0.031, WHITE);
    }
  }

  if (sill) {
    solid(f, t0 - 0.04, t1 + 0.04, h.y0 - 0.08, h.y0, 0, 0.08, STONE);
  }
}

/** Recessed single brown-red (`red`) door with white frame, stone threshold step, panel rails and `copper` pull handle. */
function buildSingleRedDoor(f: Front, door: Hole, handleLeft = false) {
  const depth = 0.18;
  const bar = 0.065;
  const t0 = door.t - door.w / 2;
  const t1 = door.t + door.w / 2;
  f.face(outline(door), [], -depth, RED);
  solid(f, t0 - 0.04, t1 + 0.04, FOOT, door.y0, 0, 0.14, STONE);
  solid(f, t0, t0 + bar, door.y0, door.y1, -depth, -depth + 0.048, WHITE);
  solid(f, t1 - bar, t1, door.y0, door.y1, -depth, -depth + 0.048, WHITE);
  solid(f, t0 + bar, t1 - bar, door.y1 - bar, door.y1, -depth, -depth + 0.048, WHITE);

  for (const y of [0.55, 1.10, 1.65]) {
    solid(f, t0 + bar + 0.04, t1 - bar - 0.04, y - 0.018, y + 0.018, -depth, -depth + 0.028, RED);
  }
  const ht = handleLeft ? t0 + bar + 0.08 : t1 - bar - 0.08;
  f.column(ht, -depth + 0.045, 0.94, 1.16, 0.015, COPPER, 8);
}

/** Double brown-red (`red`) playground entrance doors with upper glazed `white`-framed fanlight (`glass`). */
function buildDoublePlaygroundDoor(f: Front, whole: Hole) {
  const depth = 0.20;
  const bar = 0.072;
  const transomY = 2.26;
  const t0 = whole.t - whole.w / 2;
  const t1 = whole.t + whole.w / 2;

  // Lower double door leaves (`red`) and upper transom fanlight (`glass`)
  f.patch(t0, t1, whole.y0, transomY, -depth, RED);
  f.patch(t0, t1, transomY, whole.y1, -depth, GLASS);
  solid(f, t0 - 0.05, t1 + 0.05, FOOT, whole.y0, 0, 0.22, STONE);

  // Outer white frame + transom bar (all shallower than wide)
  solid(f, t0, t0 + bar, whole.y0, whole.y1, -depth, -depth + 0.054, WHITE);
  solid(f, t1 - bar, t1, whole.y0, whole.y1, -depth, -depth + 0.054, WHITE);
  solid(f, t0 + bar, t1 - bar, whole.y1 - bar, whole.y1, -depth, -depth + 0.054, WHITE);
  solid(f, t0 + bar, t1 - bar, transomY - 0.036, transomY + 0.036, -depth, -depth + 0.052, WHITE);
  // Central vertical bar in glazed fanlight
  solid(f, whole.t - 0.016, whole.t + 0.016, transomY + 0.036, whole.y1 - bar, -depth, -depth + 0.031, WHITE);

  // Central dark meeting stile and copper pull handles on the brown-red leaves
  solid(f, whole.t - 0.028, whole.t + 0.028, whole.y0, transomY - 0.036, -depth, -depth + 0.030, DARK);
  for (const s of [-1, 1]) {
    f.column(whole.t + s * 0.085, -depth + 0.052, 0.92, 1.18, 0.016, COPPER, 8);
  }
}

/** Vertical grey rainwater pipe (`copper`) with wall brackets. */
function greyPipe(f: Front, t: number, y0: number, y1: number, o = 0.065) {
  const r = 0.042;
  f.column(t, o, y0, y1, r, COPPER, 8);
  const steps = Math.max(2, Math.round((y1 - y0) / 2.2));
  for (let i = 0; i <= steps; i++) {
    const y = y0 + 0.25 + ((y1 - y0 - 0.50) * i) / steps;
    solid(f, t - 0.028, t + 0.028, y - 0.018, y + 0.018, 0, o + r + 0.008, COPPER);
  }
}

/** Concave curve of the central stair-window sill breastwork (`v` in `6.32..10.00`, symmetric about `v = 8.16`). */
function stairSillCurveY(v: number): number {
  const clamped = Math.max(-1, Math.min(1, (v - 8.16) / 1.56));
  return +(6.12 + 0.74 * clamped * clamped).toFixed(4);
}

/**
 * 1 & 2. Sculpted East (`west = false`, Hoofdweg) and West (`west = true`, Corantijnstraat) End Blocks
 * (`u = 48.98..52.38` on East, `u = 0.06..3.46` on West, `v = 0.00..15.13`).
 */
function buildSculptedEndBlock(b: BuildingTools, west: boolean) {
  // --- A. Ground-floor street wall (`u = 52.38`, `v = 0.00..15.13`, `y = -0.48..3.20`) ---
  const streetGround = sideFront(b, west, 52.38, 0.00, 52.38, 15.13); // len = 15.13
  const L = 15.13;
  const wideGroundWin = mOpening(west, L, 6.72, 9.60, 0.88, 2.88);
  const northDoor = mOpening(west, L, 10.32, 11.36, 0.02, 2.20);
  const bookCupboard = mOpening(west, L, 5.03, 5.67, 0.02, 2.05);
  const groundHoles = west ? [wideGroundWin, bookCupboard] : [wideGroundWin, northDoor];

  cutBrickWall(streetGround, rect(0, L, FOOT, 3.20), groundHoles, 0.18);
  glazeWeightedColsWindow(streetGround, wideGroundWin, [0.56, 1.52, 0.56], 5, {depth: 0.18, sill: true});
  if (!west) buildSingleRedDoor(streetGround, northDoor, false);
  else {
    // Both old doorways are bricked up in red-brown; the south one holds a white-framed book cupboard (`west.jpg`, 2025).
    glazeGridWindow(streetGround, bookCupboard, 1, 4, {depth: 0.18});
    for (const [v0, v1] of [[10.24, 11.44], [4.88, 5.03], [5.67, 6.08]] as const) {
      const [a, e] = mSpan(true, L, v0, v1);
      streetGround.box(a, e, FOOT, 2.28, 0, 0.055, RED);
    }
    // Small white house-number plaque next to south door on Corantijnstraat (`rect/west.jpg`)
    const [pa, pe] = mSpan(true, L, 4.55, 4.75);
    solid(streetGround, pa, pe, 1.66, 1.80, 0.055, 0.11, WHITE);
  }

  // Stepped 5.5 cm proud `greyBrick` clinker foot across the street ground wall (non-overlapping boxes clear of holes)
  const plinthBoxes: [number, number, number, number][] = [
    [0.00, 3.40, FOOT, 0.68],
    ...(west
      ? ([
          [3.40, 4.88, FOOT, 2.28],
          [6.08, 6.64, FOOT, 2.28],
        ] as [number, number, number, number][])
      : ([[3.40, 6.64, FOOT, 2.28]] as [number, number, number, number][])),
    [6.64, 9.68, FOOT, 0.80],
    [9.68, 10.24, FOOT, 2.28],
    [11.44, 12.60, FOOT, 2.28],
    [12.60, 15.13, FOOT, 0.68],
  ];
  for (const [v0, v1, y0, y1] of plinthBoxes) {
    const [ta, te] = mSpan(west, L, v0, v1);
    streetGround.box(ta, te, y0, y1, 0, 0.055, GREY_BRICK);
  }

  // South ground return of the corner podium (`v = 0.00`, `u = 50.40..52.03`, butt-jointed against streetGround)
  const podSouth = sideFront(b, west, 50.40, 0.00, 52.03, 0.00); // len = 1.63
  cutBrickWall(podSouth, rect(0, 1.63, FOOT, 3.20), [], 0.16);
  const [psA, psE] = mSpan(west, 1.63, 0.00, 2.035);
  podSouth.box(psA, psE, FOOT, 0.68, 0, 0.055, GREY_BRICK);
  if (west) {
    // Corner `stone` pilaster lug at south-west playground wall junction (`photos/south-west.jpg`)
    const [la, le] = mSpan(true, 1.63, 0.59, 0.79);
    podSouth.box(la, le, FOOT, 1.85, 0, 0.095, STONE);
  } else {
    // Small dark street-name plate on south-east corner (`photos/south-east.jpg`)
    streetGround.box(0.32, 0.92, 2.86, 3.04, 0, 0.06, STONE);
  }

  // --- B. Heavy overhanging brick band (`y = 3.20..5.14`, `stone` cap `5.14..5.30`) & two curved brick boxes ---
  // Street heavy band (`u = 52.03..52.76`, `v = -0.38..15.13`, `y = 3.20..5.14`)
  const [hbA, hbE] = mSpan(west, L, -0.38, 15.13);
  solid(streetGround, hbA, hbE, 3.20, 5.14, -0.35, 0.38, BRICK);

  // South corner heavy band return (`u = 50.40..52.03`, `v = -0.38..0.35`, `y = 3.20..5.14`, butt-jointed at `u = 52.03`)
  solid(podSouth, 0, 1.63, 3.20, 5.14, -0.35, 0.38, BRICK);

  // Dark `stone` coping (`y = 5.14..5.30`) + terminal `stone` blocks on the heavy band
  const [scSA, scSE] = mSpan(west, 1.63, 0.00, 1.63);
  solid(podSouth, scSA, scSE, 5.14, 5.30, -0.35, 0.44, STONE);
  // Stepped dark `stone` corbel terminal block on the `v = 0` south wall (`u = 50.12..50.40`)
  const [lugSA, lugSE] = mSpan(west, 1.63, -0.28, 0.02);
  solid(podSouth, lugSA, lugSE, 4.86, 5.32, 0, 0.46, STONE);

  for (const [v0, v1] of [
    [-0.44, 6.22],
    [10.10, 15.13],
  ] as const) {
    const [ca, ce] = mSpan(west, L, v0, v1);
    solid(streetGround, ca, ce, 5.14, 5.30, -0.35, 0.44, STONE);
  }
  for (const [v0, v1] of [
    [6.12, 6.38],
    [9.94, 10.20],
  ] as const) {
    const [la, le] = mSpan(west, L, v0, v1);
    solid(streetGround, la, le, 4.88, 5.56, 0.28, 0.50, STONE);
  }

  // Sunken `slate` terrace decks (`y = 5.14..5.22`) behind the south (`v = 0..2.35`) & north (`v = 13.95..15.13`) podiums
  flatRoofBox(b, mu(west, 50.28), mu(west, 52.02), 0.36, 2.48, 5.14, 5.22);
  flatRoofBox(b, mu(west, 50.28), mu(west, 52.02), 13.82, 14.95, 5.14, 5.22);

  // Two D-shaped curved yellow-brick boxes (`y = 2.28..3.82`, curved `stone` cap `3.82..3.98`)
  for (const [v0, v1] of [
    [4.68, 6.28],
    [10.04, 11.64],
  ] as const) {
    const [ba, be] = mSpan(west, L, v0, v1);
    // Straight brick root projecting out to `o = 0.54` (`0.16 m` proud of the `o = 0.38` heavy band)
    solid(streetGround, ba, be, 2.28, 3.82, 0, 0.54, BRICK);
    solid(streetGround, ba - 0.05, be + 0.05, 3.82, 3.98, 0, 0.54, STONE);
    // Curved `Bow` front bulging another `0.20 m` forward (`o = 0.54..0.74`)
    const bow = new Bow(streetGround, ba, be, 0.20, 0.54);
    bow.sheet(0, bow.len, 2.28, 3.82, 0, BRICK);
    bow.plate(2.28, 0, false, BRICK);
    bow.plate(3.82, 0, true, BRICK);
    bow.box(0, bow.len, 3.82, 3.98, -0.02, 0.06, STONE);
    bow.plate(3.98, 0.06, true, STONE);
  }

  // --- C. Central concave-curved breastwork (`u = 52.66`) & recessed stair slot (`u = 51.78`, `v = 6.32..10.00`) ---
  const slotLen = 3.68; // v = 6.32..10.00
  const breastFront = sideFront(b, west, 52.66, 6.32, 52.66, 10.00);
  const curveSamples = 14;
  const eastTopCurve: P2[] = Array.from({length: curveSamples + 1}, (_, k) => {
    const v = 6.32 + (slotLen * k) / curveSamples;
    return [+(v - 6.32).toFixed(4), stairSillCurveY(v)];
  });
  const eastBreastRing: P2[] = [[0, 5.14], [slotLen, 5.14], ...[...eastTopCurve].reverse()];
  breastFront.prism(mRing(west, slotLen, eastBreastRing), -0.88, 0, BRICK);

  // Curved `stone` coping along the concave sill (`+0.10 m` high, `6 cm` proud) + two `stone` shoulder cap blocks
  const eastSillCapRing: P2[] = [
    ...eastTopCurve,
    ...[...eastTopCurve].reverse().map(([t, y]): P2 => [t, +(y + 0.10).toFixed(4)]),
  ];
  breastFront.prism(mRing(west, slotLen, eastSillCapRing), -0.88, 0.06, STONE);
  for (const [v0, v1] of [
    [0.00, 0.30],
    [3.38, 3.68],
  ] as const) {
    const [sa, se] = mSpan(west, slotLen, v0, v1);
    solid(breastFront, sa, se, 6.72, 7.02, -0.16, 0.08, STONE);
  }

  // Recessed central stair slot wall (`u = 51.78`, `v = 6.32..10.00`, rising from `stairSillCurveY + 0.10` to `12.82`)
  const stairSlot = sideFront(b, west, 51.78, 6.32, 51.78, 10.00);
  const eastSlotWallRing: P2[] = [
    ...eastTopCurve.map(([t, y]): P2 => [t, +(y + 0.10).toFixed(4)]),
    [slotLen, 12.82],
    [0, 12.82],
  ];
  // Lower curved-sill stair window (`v = 7.16..9.16`, i.e. `t = 0.84..2.84`, bottom following `stairSillCurveY + 0.15` to `8.62`)
  const winSegs = 10;
  const eastLoBottom: P2[] = Array.from({length: winSegs + 1}, (_, k) => {
    const t = 0.84 + (2.00 * k) / winSegs;
    return [+t.toFixed(4), +(stairSillCurveY(6.32 + t) + 0.15).toFixed(4)];
  });
  const eastLoHoleRing: P2[] = [...eastLoBottom, [2.84, 8.62], [0.84, 8.62]];
  const loHoleRing = mRing(west, slotLen, eastLoHoleRing);
  const hiStairHole = mOpening(west, slotLen, 0.84, 2.84, 9.08, 12.28);
  const slotWallRing = mRing(west, slotLen, eastSlotWallRing);

  // Emit 0.35 m stair slot wall with both the curved-bottom lower hole and rectangular upper hole cut cleanly
  const slotDepth = 0.18 + REVEAL_BEHIND_GLASS;
  const allSlotHoles: P2[][] = [loHoleRing, outline(hiStairHole)];
  stairSlot.face(slotWallRing, allSlotHoles, 0, BRICK);
  for (const hr of allSlotHoles) stairSlot.rim(hr, -slotDepth, 0, BRICK, true);
  stairSlot.rim(slotWallRing, -0.35, 0, BRICK);
  backFace(stairSlot, slotWallRing, -0.35, BRICK);
  glazeCurvedBottomStairWindow(stairSlot, loHoleRing, mSpan(west, slotLen, 0.84, 2.84), west, slotLen);
  glazeWeightedColsWindow(stairSlot, hiStairHole, [0.56, 0.34, 0.34, 0.56], 6, {depth: 0.18, sill: true});
  wallCoping(stairSlot, 0, slotLen, 12.82, 12.95, -0.38, 0.07);

  // --- D. Two `31 deg` splayed flat-topped brick fins (`y = 5.30..15.42`, `stone` cap `15.42..15.52`) ---
  // South fin: prow `(52.66, 6.32)` -> outer-back `(51.96, 5.15)` (`len = 1.364 m`), inner thickness `0.862 m`
  const southFin = sideFront(b, west, 51.96, 5.15, 52.66, 6.32);
  solid(southFin, 0, southFin.len, 5.30, 15.42, -0.862, 0, BRICK);
  solid(southFin, -0.05, southFin.len + 0.05, 15.42, 15.52, -0.912, 0.05, STONE);

  // North fin (mirror about `v = 8.16`): prow `(52.66, 10.00)` -> outer-back `(51.96, 11.17)`
  const northFin = sideFront(b, west, 52.66, 10.00, 51.96, 11.17);
  solid(northFin, 0, northFin.len, 5.30, 15.42, -0.862, 0, BRICK);
  solid(northFin, -0.05, northFin.len + 0.05, 15.42, 15.52, -0.912, 0.05, STONE);

  // --- E. South & North upper flank towers (`u = 52.26`, `y = 5.30..14.14`) and projecting white corner box windows ---
  buildEndFlankAndOriel(b, west, false); // South flank (`v = 2.35..6.10`)
  buildEndFlankAndOriel(b, west, true);  // North flank (`v = 10.22..13.95`)

  // --- F. Set-back corner walls (`u = 50.40`), north party wall (`v = 15.13`), inner courtyard cheek (`u = 48.98`) & roofs ---
  // South-east / south-west set-back upper wall facing street over the `y = 5.22` south terrace (`u = 50.40, v = 0.35..2.35`)
  // plus upper step-down cheek (`u = 50.40, v = 5.95..7.20, y = 12.42..13.75`) onto the `y = 12.42` stair slot roof
  const seSetBack = sideFront(b, west, 50.40, 0.35, 50.40, 2.35); // len = 2.00, butt-jointed at `v = 0.35`
  cutBrickWall(seSetBack, rect(0, 2.00, 5.22, 13.75), [], 0.16);
  const [seCopA, seCopE] = mSpan(west, 2.00, 0.03, 2.00);
  wallCoping(seSetBack, seCopA, seCopE, 13.75, 13.88, -0.38, 0.07);

  const spineEastStep = sideFront(b, west, 50.40, 5.95, 50.40, 7.20); // len = 1.25
  cutBrickWall(spineEastStep, rect(0, 1.25, 12.42, 13.75), [], 0.16);
  wallCoping(spineEastStep, 0, 1.25, 13.75, 13.88, -0.38, 0.07);

  // North-east / north-west set-back corner pier facing street (`u = 50.40, v = 13.95..15.13`, `y = 5.22..13.05`)
  const neSetBack = sideFront(b, west, 50.40, 13.95, 50.40, 15.13); // len = 1.18
  cutBrickWall(neSetBack, rect(0, 1.18, 5.22, 13.05), [], 0.16);
  wallCoping(neSetBack, 0, 1.18, 13.05, 13.18, -0.38, 0.07);

  // North party wall against abutting 4-storey neighbour (`v = 15.13, u = 52.03..48.98`, "no photo", solid brick)
  const partyN = sideFront(b, west, 52.03, 15.13, 48.98, 15.13); // len = 3.05
  const eastPartyRing: P2[] = [
    [0, FOOT],
    [3.05, FOOT],
    [3.05, 13.05],
    [1.63, 13.05],
    [1.63, 5.14],
    [0, 5.14],
  ];
  cutBrickWall(partyN, mRing(west, 3.05, eastPartyRing), [], 0.16);
  const [pnCopA, pnCopE] = mSpan(west, 3.05, 1.98, 3.12);
  wallCoping(partyN, pnCopA, pnCopE, 13.05, 13.18, -0.38, 0.07);

  // Inner courtyard-facing cheek of end block (`u = 48.98, v = 14.78..11.73`, "no photo", 3 stacked 1x2 white windows)
  const innerCheek = sideFront(b, west, 48.98, 14.78, 48.98, 11.73); // len = 3.05, butt-jointed at `v = 14.78`
  const cheekWins: Hole[] = [
    mOpening(west, 3.05, 1.05, 1.95, 1.30, 2.70),
    mOpening(west, 3.05, 1.05, 1.95, 5.35, 6.75),
    mOpening(west, 3.05, 1.05, 1.95, 9.35, 10.75),
  ];
  cutBrickWall(innerCheek, rect(0, 3.05, FOOT, 13.05), cheekWins, 0.18);
  for (const h of cheekWins) glazeGridWindow(innerCheek, h, 1, 2, {sill: true});
  innerCheek.box(0, 3.05, FOOT, 0.68, 0, 0.055, GREY_BRICK);
  const [icCopA, icCopE] = mSpan(west, 3.05, 0.03, 3.05);
  wallCoping(innerCheek, icCopA, icCopE, 13.05, 13.18, -0.38, 0.07);

  // Upper back parapet walls of the two `y = 14.28` flank towers (`u = 50.05..50.40`) & central stair slot (`u = 48.98`)
  const sFlankBack = sideFront(b, west, 50.05, 5.95, 50.05, 2.70); // len = 3.25, above `y = 13.50` classroom roof
  cutBrickWall(sFlankBack, rect(0, 3.25, 13.50, 14.14), [], 0.16);
  wallCoping(sFlankBack, 0, 3.25, 14.14, 14.28, -0.38, 0.07);

  const nFlankBack = sideFront(b, west, 50.40, 13.60, 50.40, 10.35); // len = 3.25, above `y = 12.75` north-end roof
  cutBrickWall(nFlankBack, rect(0, 3.25, 12.75, 14.14), [], 0.16);
  wallCoping(nFlankBack, 0, 3.25, 14.14, 14.28, -0.38, 0.07);

  const slotBack = sideFront(b, west, 48.98, 11.73, 48.98, 7.20); // above `y = 12.20` corridor roof up to `12.82`
  cutBrickWall(slotBack, rect(0, 4.53, 12.20, 12.82), [], 0.16);
  wallCoping(slotBack, 0, 4.53, 12.82, 12.95, -0.38, 0.07);

  // Flat `slate` roofs inside the end block parapets (inset >= 12 cm inside all outer wall faces)
  flatRoofBox(b, mu(west, 50.20), mu(west, 52.14), 2.47, 5.98, 13.55, 13.75);   // South flank tower roof
  flatRoofBox(b, mu(west, 50.52), mu(west, 52.14), 10.34, 13.83, 13.55, 13.75); // North flank tower roof
  flatRoofBox(b, mu(west, 49.10), mu(west, 51.48), 6.10, 10.34, 12.30, 12.42);  // Central stair slot roof
  flatRoofBox(b, mu(west, 49.10), mu(west, 50.55), 10.34, 15.01, 12.55, 12.75); // North-corner `y = 13.18` roof
}

/** Glaze the lower 4-column (`wide-narrow-narrow-wide`) stair window whose bottom rail follows the concave sill curve. */
function glazeCurvedBottomStairWindow(
  f: Front,
  holeRing: P2[],
  [t0, t1]: [number, number],
  west: boolean,
  slotLen: number,
) {
  const depth = 0.18;
  const bar = 0.074;
  const frameDepth = 0.055;
  const postW = 0.058;
  const muntin = 0.030;
  const yTop = 8.62;

  // Glass sheet at `-depth`
  f.face(holeRing, [], -depth, GLASS);

  // Curved bottom frame bar, jambs and top head bar (all `5.5 cm` deep < `7.4 cm` wide)
  const segs = 10;
  const eastBotOuter: P2[] = Array.from({length: segs + 1}, (_, k) => {
    const t = 0.84 + (2.00 * k) / segs;
    return [+t.toFixed(4), +(stairSillCurveY(6.32 + t) + 0.15).toFixed(4)];
  });
  const eastBotInner: P2[] = eastBotOuter.map(([t, y]): P2 => [t, +(y + bar).toFixed(4)]);
  const botBarRing = mRing(west, slotLen, [...eastBotOuter, ...[...eastBotInner].reverse()]);
  f.prism(botBarRing, -depth, -depth + frameDepth, WHITE);

  const sideSillY = +(stairSillCurveY(6.32 + 0.84) + 0.15 + bar).toFixed(4);
  solid(f, t0, t0 + bar, sideSillY, yTop, -depth, -depth + frameDepth, WHITE);
  solid(f, t1 - bar, t1, sideSillY, yTop, -depth, -depth + frameDepth, WHITE);
  solid(f, t0 + bar, t1 - bar, yTop - bar, yTop, -depth, -depth + frameDepth, WHITE);

  // 3 vertical posts (`wide - narrow - narrow - wide`) reaching down to the curved bottom bar + 3 horizontal bars
  const weights = [0.56, 0.34, 0.34, 0.56];
  const inL = t0 + bar;
  const inR = t1 - bar;
  const inT = yTop - bar;
  const totalW = weights.reduce((s, w) => s + w, 0);
  const clearW = inR - inL - 3 * postW;

  const colSpans: [number, number][] = [];
  let cur = inL;
  for (let i = 0; i < 4; i++) {
    const w = (clearW * weights[i]) / totalW;
    colSpans.push([cur, cur + w]);
    if (i < 3) {
      const postCenterT = cur + w + postW / 2;
      const eastT = west ? slotLen - postCenterT : postCenterT;
      const yFoot = +(stairSillCurveY(6.32 + eastT) + 0.15 + bar * 0.85).toFixed(4);
      solid(f, cur + w, cur + w + postW, yFoot, inT, -depth, -depth + 0.042, WHITE);
    }
    cur += w + postW;
  }

  for (const [ca, ce] of colSpans) {
    for (const y of [6.96, 7.51, 8.06]) {
      solid(f, ca, ce, y - muntin / 2, y + muntin / 2, -depth, -depth + 0.031, WHITE);
    }
  }
}

/**
 * Build one upper flank tower (`north = false`: south flank `v = 2.35..6.10`; `north = true`: north flank `v = 10.22..13.95`),
 * its `v = 2.35 / 13.95` step-back cheek, its corner `y = 5.62..6.60` window, and its projecting `y = 9.85..11.42` white
 * corner box window with notched open corner brick reveals and recessed dark interior chamber (`>= 0.68 m` behind glass).
 */
function buildEndFlankAndOriel(b: BuildingTools, west: boolean, north: boolean) {
  if (!north) {
    // --- South Flank (`v = 2.35..6.10`, street face at `u = 52.26`, south cheek at `v = 2.35, u = 50.40..51.91`) ---
    const flankE = sideFront(b, west, 52.26, 2.35, 52.26, 6.10); // len = 3.75
    const eastNotchedRing: P2[] = [
      [0, 5.30],
      [3.75, 5.30],
      [3.75, 14.14],
      [0, 14.14],
      [0, 11.36],
      [2.10, 11.36],
      [2.10, 9.92],
      [0, 9.92],
    ];
    const smallE = mOpening(west, 3.75, 0.33, 1.61, 5.62, 6.60); // v = 2.68..3.96 (2x1 white window)
    cutBrickWall(flankE, mRing(west, 3.75, eastNotchedRing), [smallE], 0.16);
    glazeGridWindow(flankE, smallE, 2, 1, {depth: 0.16, bar: 0.068, frameDepth: 0.050});
    // Dark `stone` corner mullion block at `v = 2.35..2.68, y = 5.60..6.62`
    const [cmA, cmE] = mSpan(west, 3.75, 0.00, 0.33);
    flankE.box(cmA, cmE, 5.60, 6.62, 0, 0.06, STONE);

    // Parapet coping + vertical dark `stone` finial block beside the south fin + upper `stone` wall lugs
    const [cpA, cpE] = mSpan(west, 3.75, -0.07, 3.45);
    wallCoping(flankE, cpA, cpE, 14.14, 14.28, -0.38, 0.07);
    const [fnA, fnE] = mSpan(west, 3.75, 2.95, 3.18);
    solid(flankE, fnA, fnE, 14.00, 14.56, -0.10, 0.10, STONE);
    for (const [lt0, lt1, ly0, ly1] of [
      [0.00, 0.30, 11.50, 11.76],
      [2.22, 2.40, 11.20, 11.42],
      [2.22, 2.40, 9.80, 10.02],
    ] as const) {
      const [la, le] = mSpan(west, 3.75, lt0, lt1);
      flankE.box(la, le, ly0, ly1, 0, 0.07, STONE);
    }
    if (!west) {
      // Small `stone` alarm/sensor box between south box window and south fin on Hoofdweg (`rect/east-2021.jpg`)
      flankE.box(2.60, 2.90, 11.22, 11.42, 0, 0.09, STONE);
    }

    // South step-back cheek (`v = 2.35, u = 50.40..51.91`, len = 1.51, notched `u = 51.12..51.91` for `y = 9.92..11.36`)
    const cheekS = sideFront(b, west, 50.40, 2.35, 51.91, 2.35);
    const southCheekRing: P2[] = [
      [0, 5.22],
      [1.51, 5.22],
      [1.51, 9.92],
      [0.72, 9.92],
      [0.72, 11.36],
      [1.51, 11.36],
      [1.51, 14.14],
      [0, 14.14],
    ];
    const smallRetS = mOpening(west, 1.51, 0.42, 1.48, 5.62, 6.60); // 2x1 return window (`photos/south-east.jpg`)
    cutBrickWall(cheekS, mRing(west, 1.51, southCheekRing), [smallRetS], 0.16);
    glazeGridWindow(cheekS, smallRetS, 2, 1, {depth: 0.16, bar: 0.068, frameDepth: 0.050});
    const [csA, csE] = mSpan(west, 1.51, 1.48, 1.86);
    cheekS.box(csA, csE, 5.60, 6.62, 0, 0.06, STONE);
    const [ccA, ccE] = mSpan(west, 1.51, 0.00, 1.48);
    wallCoping(cheekS, ccA, ccE, 14.14, 14.28, -0.38, 0.07);

    // Recessed `dark` interior chamber (`>= 0.68 m` behind both front and side oriel glass) + white corner box window
    const darkChamber = sideFront(b, west, 50.85, 2.75, 51.78, 2.75);
    solid(darkChamber, 0, 0.93, 9.86, 11.40, -1.80, 0.06, GREY_BRICK);
    buildProjectingCornerBoxWindow(b, west, false);
  } else {
    // --- North Flank (`v = 10.22..13.95`, street face at `u = 52.26`, north cheek at `v = 13.95, u = 51.91..50.40`) ---
    const flankE = sideFront(b, west, 52.26, 10.22, 52.26, 13.95); // len = 3.73
    const eastNotchedRing: P2[] = [
      [0, 5.30],
      [3.73, 5.30],
      [3.73, 9.92],
      [1.63, 9.92],
      [1.63, 11.36],
      [3.73, 11.36],
      [3.73, 14.14],
      [0, 14.14],
    ];
    const smallE = mOpening(west, 3.73, 2.14, 3.42, 5.62, 6.60); // v = 12.36..13.64 (2x1 white window)
    cutBrickWall(flankE, mRing(west, 3.73, eastNotchedRing), [smallE], 0.16);
    glazeGridWindow(flankE, smallE, 2, 1, {depth: 0.16, bar: 0.068, frameDepth: 0.050});
    const [cmA, cmE] = mSpan(west, 3.73, 3.42, 3.73);
    flankE.box(cmA, cmE, 5.60, 6.62, 0, 0.06, STONE);

    const [cpA, cpE] = mSpan(west, 3.73, 0.28, 3.80);
    wallCoping(flankE, cpA, cpE, 14.14, 14.28, -0.38, 0.07);
    const [fnA, fnE] = mSpan(west, 3.73, 0.55, 0.78);
    solid(flankE, fnA, fnE, 14.00, 14.56, -0.10, 0.10, STONE);
    for (const [lt0, lt1, ly0, ly1] of [
      [3.43, 3.73, 11.50, 11.76],
      [1.33, 1.51, 11.20, 11.42],
      [1.33, 1.51, 9.80, 10.02],
    ] as const) {
      const [la, le] = mSpan(west, 3.73, lt0, lt1);
      flankE.box(la, le, ly0, ly1, 0, 0.07, STONE);
    }
    if (!west) {
      // Angled grey `copper` wall bracket above right box window on Hoofdweg (`rect/east-2021.jpg`)
      solid(flankE, 2.64, 2.74, 11.95, 12.45, 0, 0.10, COPPER);
      solid(flankE, 2.64, 2.74, 12.35, 12.48, 0.10, 0.42, COPPER);
    }

    // North step-back cheek (`v = 13.95, u = 51.91..50.40`, len = 1.51, notched `u = 51.91..51.12` for `y = 9.92..11.36`)
    const cheekN = sideFront(b, west, 51.91, 13.95, 50.40, 13.95);
    const northCheekRing: P2[] = [
      [0, 5.22],
      [1.51, 5.22],
      [1.51, 14.14],
      [0, 14.14],
      [0, 11.36],
      [0.79, 11.36],
      [0.79, 9.92],
      [0, 9.92],
    ];
    const smallRetN = mOpening(west, 1.51, 0.04, 0.74, 5.62, 6.60); // 1x1 return window (`photos/north-east.jpg`)
    cutBrickWall(cheekN, mRing(west, 1.51, northCheekRing), [smallRetN], 0.16);
    glazeGridWindow(cheekN, smallRetN, 1, 1, {depth: 0.16, bar: 0.068, frameDepth: 0.050});
    const [cnA, cnE] = mSpan(west, 1.51, -0.35, 0.04);
    cheekN.box(cnA, cnE, 5.60, 6.62, 0, 0.06, STONE);
    const [ccA, ccE] = mSpan(west, 1.51, 0.03, 1.51);
    wallCoping(cheekN, ccA, ccE, 14.14, 14.28, -0.38, 0.07);

    // Recessed `dark` interior chamber + white corner box window
    const darkChamber = sideFront(b, west, 51.78, 13.55, 50.85, 13.55);
    solid(darkChamber, 0, 0.93, 9.86, 11.40, -1.80, 0.06, GREY_BRICK);
    buildProjectingCornerBoxWindow(b, west, true);
  }
}

/**
 * Projecting white corner box window (`y = 9.85..11.42`, `stone` top cap `11.42..11.50`):
 * 4 vertical lights (`narrow - wide - wide - narrow`) on the street face and 2 vertical lights on the side return.
 * Built with `Front.slab` (no opaque back face behind the glass).
 */
function buildProjectingCornerBoxWindow(b: BuildingTools, west: boolean, north: boolean) {
  const v0 = north ? 11.75 : 1.97;
  const v1 = north ? 14.35 : 4.57; // len = 2.60 m on street face (`u = 52.68`)
  const streetF = sideFront(b, west, 52.68, v0, 52.68, v1);

  const frontHoles: Hole[] = [
    mOpening(west, 2.60, 0.14, 0.46, 10.03, 11.26),
    mOpening(west, 2.60, 0.58, 1.24, 10.03, 11.26),
    mOpening(west, 2.60, 1.36, 2.02, 10.03, 11.26),
    mOpening(west, 2.60, 2.14, 2.46, 10.03, 11.26),
  ];
  streetF.slab(rect(0, 2.60, 9.85, 11.42), -0.12, 0, CONCRETE, frontHoles.map(h => outline(h)));
  for (const h of frontHoles) {
    streetF.face(outline(h), [], -0.09, GLASS);
    closedFrameRect(streetF, h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1, 0.044, -0.09, -0.056, WHITE);
  }

  // Outer side return (`u = 51.05..52.56`, len = 1.51, butt-jointed against the `0.12 m` street face)
  const sideF = north
    ? sideFront(b, west, 52.56, 14.35, 51.05, 14.35)
    : sideFront(b, west, 51.05, 1.97, 52.56, 1.97);
  const sideHoles: Hole[] = [
    mOpening(west, 1.51, 0.16, 0.70, 10.03, 11.26),
    mOpening(west, 1.51, 0.82, 1.36, 10.03, 11.26),
  ];
  sideF.slab(rect(0, 1.51, 9.85, 11.42), -0.12, 0, CONCRETE, sideHoles.map(h => outline(h)));
  for (const h of sideHoles) {
    sideF.face(outline(h), [], -0.09, GLASS);
    closedFrameRect(sideF, h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1, 0.044, -0.09, -0.056, WHITE);
  }

  // Inner `0.30 m` solid white cheek back to `u = 52.26`, L-shaped white bottom soffit, and L-shaped `stone` top cap
  const [inA, inE] = mSpan(west, 2.60, north ? 0.00 : 2.48, north ? 0.12 : 2.60);
  solid(streetF, inA, inE, 9.85, 11.42, -0.42, -0.12, CONCRETE);
  solid(streetF, 0.12, 2.48, 9.85, 9.95, -0.42, -0.12, CONCRETE);
  solid(streetF, -0.05, 2.65, 11.42, 11.50, -0.42, 0.05, STONE);
  const [sideExtA, sideExtE] = mSpan(west, 1.51, north ? 0.30 : 0.00, north ? 1.51 : 1.21);
  solid(sideF, sideExtA, sideExtE, 9.85, 9.95, -0.38, -0.12, CONCRETE);
  const [capExtA, capExtE] = mSpan(west, 1.51, north ? 0.30 : -0.04, north ? 1.55 : 1.21);
  solid(sideF, capExtA, capExtE, 11.42, 11.50, -0.38, 0.05, STONE);
}

/**
 * 3. South Playground Three-Storey Classroom Wing (`v = 0.00`, `u = 33.80..50.40` East / `u = 2.04..18.64` West).
 * Per storey two `5.10 m` wide three-group white classroom windows (`sills y = 1.05, 5.45, 9.80`).
 */
function buildSouthClassroomWing(b: BuildingTools, west: boolean) {
  const southF = sideFront(b, west, 33.80, 0.00, 50.40, 0.00); // len = 16.60
  const L = 16.60;
  const storeys: [number, number][] = [
    [1.05, 3.85],
    [5.45, 8.20],
    [9.80, 12.50],
  ];
  const cols: [number, number][] = [
    [2.05, 7.15],  // u = 35.85..40.95 (width 5.10 m)
    [9.05, 14.15], // u = 42.85..47.95 (width 5.10 m)
  ];
  const holes: Hole[] = [];
  for (const [y0, y1] of storeys) {
    for (const [t0, t1] of cols) {
      holes.push(mOpening(west, L, t0, t1, y0, y1));
    }
  }

  cutBrickWall(southF, rect(0, L, FOOT, 13.75), holes, 0.20);
  for (const h of holes) glazeWideClassroomWindow(southF, h);

  // `greyBrick` proud clinker plinth (`y = -0.48..0.68`) + `stone` coping (`y = 13.75..13.88`) + `copper` pipe
  southF.box(0, L, FOOT, 0.68, 0, 0.055, GREY_BRICK);
  const [copA, copE] = mSpan(west, L, 0.00, L + 0.07);
  wallCoping(southF, copA, copE, 13.75, 13.88, -0.38, 0.07);
  const [pipeT] = mSpan(west, L, 0.16, 0.16);
  greyPipe(southF, pipeT, -0.25, 13.70);
}

/**
 * Glaze one `5.10 m x 2.75 m` three-group south classroom window (`1.14 | 2.49 | 1.14 m`, middle group divided into
 * 2 columns, 3 horizontal rows, outer bottom lights subdivided into paired casements), with `stone` sill and `white` lintel.
 */
function glazeWideClassroomWindow(f: Front, h: Hole) {
  const depth = 0.20;
  const bar = 0.080;
  const frameDepth = 0.060;
  const postW = 0.084;
  const midPostW = 0.048;
  const muntin = 0.032;

  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  f.face(outline(h), [], -depth, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, bar, -depth, -depth + frameDepth, WHITE);

  const inL = t0 + bar;
  const inR = t1 - bar;
  const inB = h.y0 + bar;
  const inT = h.y1 - bar;
  const sideW = 1.14;
  const p1 = inL + sideW;
  const p2 = inR - sideW - postW;
  const midC = (p1 + postW + p2) / 2;

  // Two heavy primary vertical mullions + central post in middle group
  solid(f, p1, p1 + postW, inB, inT, -depth, -depth + 0.056, WHITE);
  solid(f, p2, p2 + postW, inB, inT, -depth, -depth + 0.056, WHITE);
  solid(f, midC - midPostW / 2, midC + midPostW / 2, inB, inT, -depth, -depth + 0.042, WHITE);

  const inH = inT - inB;
  const r1 = inB + inH * 0.36;
  const r2 = inB + inH * 0.72;

  for (const [ca, ce, splitBottom] of [
    [inL, p1, true],
    [p1 + postW, midC - midPostW / 2, false],
    [midC + midPostW / 2, p2, false],
    [p2 + postW, inR, true],
  ] as const) {
    solid(f, ca, ce, r1 - muntin / 2, r1 + muntin / 2, -depth, -depth + 0.032, WHITE);
    solid(f, ca, ce, r2 - muntin / 2, r2 + muntin / 2, -depth, -depth + 0.032, WHITE);
    if (splitBottom) {
      const mc = (ca + ce) / 2;
      solid(f, mc - 0.015, mc + 0.015, inB, r1 - muntin / 2, -depth, -depth + 0.031, WHITE);
    }
  }

  solid(f, t0 - 0.05, t1 + 0.05, h.y0 - 0.09, h.y0, 0, 0.085, STONE);
  solid(f, t0 - 0.04, t1 + 0.04, h.y1, h.y1 + 0.07, 0, 0.065, WHITE);
}

/**
 * 4a. South Shield-Plan Prow Tower (`u = 29.04..33.80` East, `u = 18.64..23.40` West, `v = 0.00..3.85`, top `y = 15.34`),
 * re-entrant `y = 5.28` corner block, and curved `greyBrick` ground-floor entrance drum (`y = -0.48..3.54`).
 */
function buildSouthProwTower(b: BuildingTools, west: boolean) {
  // Outer angled prow face: `(31.22, 0.00) -> (33.80, 1.55)` (`len = 3.01 m`), with ground & 1st-floor `1x2` white windows
  const prowOuter = sideFront(b, west, 31.22, 0.00, 33.80, 1.55);
  const poLoWin = mOpening(west, prowOuter.len, 0.92, 1.78, 1.35, 2.85);
  const poHiWin = mOpening(west, prowOuter.len, 0.92, 1.78, 5.65, 7.45);
  cutBrickWall(prowOuter, rect(0, prowOuter.len, FOOT, 15.20), [poLoWin, poHiWin], 0.18);
  glazeGridWindow(prowOuter, poLoWin, 1, 2, {sill: true});
  glazeGridWindow(prowOuter, poHiWin, 1, 2, {sill: true});
  prowOuter.box(0, prowOuter.len, FOOT, 0.68, 0, 0.055, GREY_BRICK);

  // Inner angled prow face: `(29.04, 1.55) -> (31.22, 0.00)` (`len = 2.675 m`)
  const prowInner = sideFront(b, west, 29.04, 1.55, 31.22, 0.00);
  cutBrickWall(prowInner, rect(0, prowInner.len, FOOT, 15.20), [], 0.16);
  prowInner.box(0, prowInner.len, FOOT, 0.68, 0, 0.055, GREY_BRICK);

  // Outer side wall `(33.80, 1.55) -> (33.80, 3.85)`: lower `y <= 1.55` re-entrant cheek + upper `y = 13.50..15.20` above wing roof
  const towOuterSide = sideFront(b, west, 33.80, 0.35, 33.80, 1.55); // closes `v = 0.35..1.55` notch up to `y = 13.75`
  cutBrickWall(towOuterSide, rect(0, 1.20, FOOT, 13.75), [], 0.16);
  // Lower `y = 5.28` corner buttress block in the `(33.80, 0..1.55)` re-entrant corner (`rect/south-right-2.jpg`)
  const cornerBlk = sideFront(b, west, 33.15, 0.25, 33.80, 0.25);
  solid(cornerBlk, 0, 0.65, FOOT, 5.14, -1.10, 0, BRICK);
  solid(cornerBlk, -0.05, 0.65, 5.14, 5.28, -1.10, 0.06, STONE);

  const towUpperE = sideFront(b, west, 33.80, 1.55, 33.80, 3.85);
  cutBrickWall(towUpperE, rect(0, 2.30, 13.50, 15.20), [], 0.16);

  // North back wall `(33.80, 3.85) -> (29.04, 3.85)` above `y = 13.50` roof
  const towNorth = sideFront(b, west, 33.80, 3.85, 29.04, 3.85);
  cutBrickWall(towNorth, rect(0, 4.76, 13.50, 15.20), [], 0.16);

  // Inner side wall `(29.04, 3.85) -> (29.04, 1.55)` above `y = 8.90` middle front roof (`y = 8.90..13.50` on `3.20..3.85` inside spine)
  const towInnerW = sideFront(b, west, 29.04, 3.85, 29.04, 1.55);
  const eastInnerRing: P2[] = [
    [0, 13.50],
    [0.65, 13.50],
    [0.65, 8.90],
    [2.30, 8.90],
    [2.30, 15.20],
    [0, 15.20],
  ];
  cutBrickWall(towInnerW, mRing(west, 2.30, eastInnerRing), [], 0.16);

  // Mitered 5-segment `stone` coping (`y = 15.20..15.34`) around the pentagonal shield tower + sunken `slate` roof & hatch
  const outerPts: P2[] = [
    P(mu(west, 31.22), -0.08),
    P(mu(west, 33.87), 1.51),
    P(mu(west, 33.87), 3.92),
    P(mu(west, 28.97), 3.92),
    P(mu(west, 28.97), 1.51),
  ];
  const innerPts: P2[] = [
    P(mu(west, 31.22), 0.36),
    P(mu(west, 33.44), 1.72),
    P(mu(west, 33.44), 3.48),
    P(mu(west, 29.40), 3.48),
    P(mu(west, 29.40), 1.72),
  ];
  for (let i = 0; i < 5; i++) {
    const j = (i + 1) % 5;
    convexHorizontalSlab(b, [outerPts[i], outerPts[j], innerPts[j], innerPts[i]], 15.20, 15.34, STONE);
  }
  const roofPts: P2[] = [
    P(mu(west, 31.22), 0.20),
    P(mu(west, 33.64), 1.66),
    P(mu(west, 33.64), 3.68),
    P(mu(west, 29.20), 3.68),
    P(mu(west, 29.20), 1.66),
  ];
  convexHorizontalSlab(b, roofPts, 14.82, 15.02, SLATE);
  // Small rooftop ventilator hatch seen inside each shield tower in `aerial-north-up.jpg`
  const hatchF = sideFront(b, west, 30.90, 2.35, 31.85, 2.35);
  solid(hatchF, 0, 0.95, 15.02, 15.18, -0.65, 0, STONE);
  solid(hatchF, -0.04, 0.99, 15.18, 15.25, -0.69, 0.04, WHITE);

  // Curved dark-brown `greyBrick` ground-floor drum (`y = -0.48..3.40`, `stone` cap `3.40..3.54`) flanking the middle entrance
  const drumF = sideFront(b, west, 28.96, 0.55, 30.66, 0.55); // len = 1.70
  solid(drumF, 0, 1.70, FOOT, 3.40, -1.00, 0.25, GREY_BRICK);
  solid(drumF, -0.04, 1.74, 3.40, 3.54, -1.00, 0.25, STONE);
  const drumBow = new Bow(drumF, 0, 1.70, 0.45, 0.25);
  drumBow.sheet(0, drumBow.len, FOOT, 3.40, 0, GREY_BRICK);
  drumBow.plate(FOOT, 0, false, GREY_BRICK);
  drumBow.plate(3.40, 0, true, GREY_BRICK);
  drumBow.box(0, drumBow.len, 3.40, 3.54, -0.02, 0.06, STONE);
  drumBow.plate(3.54, 0.06, true, STONE);
}

/**
 * 4b. Middle Playground Entrance Block (`u = 23.40..29.04`: two-storey front at `v = 0.55`, roof `y = 8.90`, parapet `9.28`;
 * third-storey set-back wall at `v = 3.20`, parapet `13.88`).
 */
function buildMiddlePlaygroundAndSpine(b: BuildingTools) {
  // Lower 2-storey middle south front (`v = 0.55, u = 23.40..29.04`, len = 5.64, `t = u - 23.40`)
  const midLo = new Front(b, P(23.40, 0.55), P(29.04, 0.55));
  const groundLeftWin = opening(0.65, 2.35, 0.88, 2.88);   // u = 24.05..25.75 (`2x4` white window)
  const groundRightDoor = opening(3.29, 4.99, 0.02, 2.88); // u = 26.69..28.39 (`red` double doors + fanlight)
  const firstLeftWin = opening(0.55, 2.52, 5.45, 8.15);    // u = 23.95..25.92 (`2x3` white window)
  const firstRightWin = opening(3.12, 5.09, 5.45, 8.15);   // u = 26.52..28.49 (`2x3` white window)

  cutBrickWall(midLo, rect(0, 5.64, FOOT, 9.15), [groundLeftWin, groundRightDoor, firstLeftWin, firstRightWin], 0.20);
  glazeGridWindow(midLo, groundLeftWin, 2, 4, {depth: 0.20, sill: true});
  buildDoublePlaygroundDoor(midLo, groundRightDoor);
  glazeGridWindow(midLo, firstLeftWin, 2, 3, {depth: 0.20, sill: true, lintel: true});
  glazeGridWindow(midLo, firstRightWin, 2, 3, {depth: 0.20, sill: true, lintel: true});

  // `greyBrick` plinth under west half + continuous `stone` entrance canopy (`y = 3.40..3.56`) + `stone` coping
  midLo.box(0.00, 3.21, FOOT, 0.80, 0, 0.055, GREY_BRICK);
  midLo.box(5.07, 5.64, FOOT, 0.80, 0, 0.055, GREY_BRICK);
  solid(midLo, 0.00, 5.64, 3.40, 3.56, 0, 0.36, STONE);
  wallCoping(midLo, 0, 5.64, 9.15, 9.28, -0.38, 0.07);

  // Flat `slate` roof at `y = 8.90` + narrow rectangular skylight curb (`aerial-north-up.jpg`)
  flatRoofBox(b, 23.22, 29.22, 0.67, 3.38, 8.70, 8.90);
  const loSky = new Front(b, P(24.40, 1.65), P(28.04, 1.65));
  solid(loSky, 0, 3.64, 8.90, 9.10, -0.70, 0, STONE);
  solid(loSky, -0.05, 3.69, 9.10, 9.18, -0.75, 0.05, WHITE);

  // Third-storey set-back south wall (`v = 3.20, u = 23.40..29.04`, `y = 8.90..13.75`)
  const midHi = new Front(b, P(23.40, 3.20), P(29.04, 3.20));
  const secLeftWin = opening(0.55, 2.52, 9.80, 12.50);
  const secRightWin = opening(3.12, 5.09, 9.80, 12.50);
  cutBrickWall(midHi, rect(0, 5.64, 8.90, 13.75), [secLeftWin, secRightWin], 0.20);
  glazeGridWindow(midHi, secLeftWin, 2, 3, {depth: 0.20, sill: true, lintel: true});
  glazeGridWindow(midHi, secRightWin, 2, 3, {depth: 0.20, sill: true, lintel: true});
  wallCoping(midHi, 0, 5.64, 13.75, 13.88, -0.38, 0.07);
}

/**
 * 6. North Courtyard Walls ("no photo"):
 * `v = 7.20` upper spine step-down walls; `v = 11.73` three-storey corridor strips (`y = 12.65`);
 * two north rear stair wings (`u = 18.11..22.39` and `u = 30.05..34.33, v = 11.73..15.10`, `y = 12.65`);
 * central upper north wall (`v = 10.20, y = 4.90..13.88`); and 1-storey low rear annex (`v = 15.10, y = 5.26`).
 */
function buildNorthCourtyardSides(b: BuildingTools) {
  for (const west of [false, true]) {
    // Upper spine step-down wall at `v = 7.20` (`u = 48.98..30.05` East / `u = 22.39..3.46` West, `y = 12.20..13.75`)
    // plus `v = 7.20..10.20` side step-down cheek (`u = 30.05` East / `u = 22.39` West) of the central `y = 13.50` spine
    const spineStep = sideFront(b, west, 48.98, 7.20, 30.05, 7.20); // len = 18.93
    cutBrickWall(spineStep, rect(0, 18.93, 12.20, 13.75), [], 0.16);
    wallCoping(spineStep, 0, 18.93, 13.75, 13.88, -0.38, 0.07);

    const midSideStep = sideFront(b, west, 30.05, 7.55, 30.05, 10.20); // len = 2.65, butt-jointed at `v = 7.55`
    cutBrickWall(midSideStep, rect(0, 2.65, 12.20, 13.75), [], 0.16);
    const [msCopA, msCopE] = mSpan(west, 2.65, 0.03, 2.65);
    wallCoping(midSideStep, msCopA, msCopE, 13.75, 13.88, -0.38, 0.07);

    // Three-storey north corridor wall (`v = 11.73, u = 48.98..34.33`, len = 14.65, "no photo")
    const corrN = sideFront(b, west, 48.98, 11.73, 34.33, 11.73);
    const corrCols = [1.35, 3.75, 6.15, 8.55, 10.95, 13.30];
    const corrWins: Hole[] = [];
    for (const tc of corrCols) {
      for (const [y0, y1] of [
        [1.25, 2.85],
        [5.35, 6.95],
        [9.35, 10.95],
      ] as const) {
        corrWins.push(mOpening(west, 14.65, tc - 0.58, tc + 0.58, y0, y1));
      }
    }
    cutBrickWall(corrN, rect(0, 14.65, FOOT, 12.52), corrWins, 0.18);
    for (const h of corrWins) glazeGridWindow(corrN, h, 2, 2, {sill: true});
    corrN.box(0, 14.65, FOOT, 0.68, 0, 0.055, GREY_BRICK);
    wallCoping(corrN, 0, 14.65, 12.52, 12.65, -0.38, 0.07);

    // North Rear Stair Wing (`u = 30.05..34.33, v = 11.73..15.10`, "no photo"):
    // North face (`v = 15.10`, len = 4.28) with tall `2x8` staircase window
    const stairN = sideFront(b, west, 34.33, 15.10, 30.05, 15.10);
    const rearStairWin = mOpening(west, 4.28, 1.39, 2.89, 2.00, 10.70);
    cutBrickWall(stairN, rect(0, 4.28, FOOT, 12.52), [rearStairWin], 0.18);
    glazeGridWindow(stairN, rearStairWin, 2, 8, {sill: true});
    stairN.box(0, 4.28, FOOT, 0.68, 0, 0.055, GREY_BRICK);
    wallCoping(stairN, -0.07, 4.35, 12.52, 12.65, -0.38, 0.07);

    // Outer cheek of Rear Stair Wing (`u = 34.33, v = 11.73..14.75`, len = 3.02, butt-jointed at `v = 14.75`)
    const stairOuter = sideFront(b, west, 34.33, 11.73, 34.33, 14.75);
    const soWins: Hole[] = [
      mOpening(west, 3.02, 1.08, 1.94, 1.35, 2.65),
      mOpening(west, 3.02, 1.08, 1.94, 5.35, 6.65),
      mOpening(west, 3.02, 1.08, 1.94, 9.35, 10.65),
    ];
    cutBrickWall(stairOuter, rect(0, 3.02, FOOT, 12.52), soWins, 0.18);
    for (const h of soWins) glazeGridWindow(stairOuter, h, 1, 2, {sill: true});
    stairOuter.box(0, 3.02, FOOT, 0.68, 0, 0.055, GREY_BRICK);
    const [soCopA, soCopE] = mSpan(west, 3.02, 0.00, 2.99);
    wallCoping(stairOuter, soCopA, soCopE, 12.52, 12.65, -0.38, 0.07);

    // Inner cheek of Rear Stair Wing above the `y = 4.90` annex (`u = 30.05, v = 14.75..10.20`, len = 4.55, `y = 4.90..12.52`)
    const stairInner = sideFront(b, west, 30.05, 14.75, 30.05, 10.20);
    const siWins: Hole[] = [
      mOpening(west, 4.55, 1.75, 2.61, 5.65, 6.95),
      mOpening(west, 4.55, 1.75, 2.61, 9.35, 10.65),
    ];
    cutBrickWall(stairInner, rect(0, 4.55, 4.90, 12.52), siWins, 0.18);
    for (const h of siWins) glazeGridWindow(stairInner, h, 1, 2, {sill: true});
    const [siCopA, siCopE] = mSpan(west, 4.55, 0.03, 4.55);
    wallCoping(stairInner, siCopA, siCopE, 12.52, 12.65, -0.38, 0.07);

    // Flat `slate` roofs of North Corridor Strip & Rear Stair Wing (`y = 12.00..12.20`, non-overlapping)
    flatRoofBox(b, mu(west, 34.45), mu(west, 49.16), 7.05, 11.61, 12.00, 12.20);
    flatRoofBox(b, mu(west, 29.88), mu(west, 34.45), 7.05, 10.20, 12.00, 12.20);
    flatRoofBox(b, mu(west, 30.17), mu(west, 34.45), 10.20, 14.98, 12.00, 12.20);
  }

  // Central upper north wall (`v = 10.20, u = 30.05..22.39`, len = 7.66, `y = 4.90..13.75`, "no photo")
  const midNorthHi = new Front(b, P(30.05, 10.20), P(22.39, 10.20));
  const mnhWins: Hole[] = [1.53, 3.83, 6.13].flatMap(tc => [
    opening(tc - 0.65, tc + 0.65, 5.60, 7.60),
    opening(tc - 0.65, tc + 0.65, 9.80, 11.80),
  ]);
  cutBrickWall(midNorthHi, rect(0, 7.66, 4.90, 13.75), mnhWins, 0.18);
  for (const h of mnhWins) glazeGridWindow(midNorthHi, h, 2, 2, {sill: true});
  wallCoping(midNorthHi, -0.07, 7.73, 13.75, 13.88, -0.38, 0.07);

  // Low 1-storey rear middle annex (`v = 15.10, u = 30.05..22.39`, len = 7.66, roof `y = 4.90`, parapet `5.26`, "no photo")
  const annexN = new Front(b, P(30.05, 15.10), P(22.39, 15.10));
  const annexDoor = opening(3.28, 4.38, 0.02, 2.25);
  const annexW1 = opening(1.10, 2.50, 1.20, 2.85);
  const annexW2 = opening(5.16, 6.56, 1.20, 2.85);
  cutBrickWall(annexN, rect(0, 7.66, FOOT, 5.14), [annexDoor, annexW1, annexW2], 0.18);
  buildSingleRedDoor(annexN, annexDoor, false);
  glazeGridWindow(annexN, annexW1, 2, 2, {sill: true});
  glazeGridWindow(annexN, annexW2, 2, 2, {sill: true});
  annexN.box(0.00, 3.20, FOOT, 0.68, 0, 0.055, GREY_BRICK);
  annexN.box(4.46, 7.66, FOOT, 0.68, 0, 0.055, GREY_BRICK);
  wallCoping(annexN, 0, 7.66, 5.14, 5.26, -0.38, 0.07);

  flatRoofBox(b, 22.25, 30.19, 10.05, 14.98, 4.70, 4.90);
  const rearHatch = new Front(b, P(26.68, 12.20), P(25.78, 12.20));
  solid(rearHatch, 0, 0.90, 4.90, 5.04, -0.90, 0, STONE);
  solid(rearHatch, -0.04, 0.94, 5.04, 5.12, -0.94, 0.04, WHITE);
}

/**
 * 7. Main `y = 13.50` South Classroom Spine Roofs (`slate`) and Rooftop Skylight Curbs (`aerial-north-up.jpg` & AHN).
 */
function buildMainRoofsAndSkylights(b: BuildingTools) {
  // Five non-overlapping `y = 13.30..13.50` `slate` roof slabs inset >= 12 cm inside all outer parapet faces
  // and stepping behind the two `v = 0.00..3.85` shield-plan prow towers so nothing pokes out in front of them
  flatRoofBox(b, 2.16, 18.52, 0.12, 7.08, 13.30, 13.50);
  flatRoofBox(b, 18.52, 22.51, 3.68, 7.08, 13.30, 13.50);
  flatRoofBox(b, 22.51, 29.93, 3.32, 10.08, 13.30, 13.50);
  flatRoofBox(b, 29.93, 33.92, 3.68, 7.08, 13.30, 13.50);
  flatRoofBox(b, 33.92, 50.28, 0.12, 7.08, 13.30, 13.50);

  // Two long rooftop skylight curbs (`y = 13.50..14.32`) along the `v = 6.2` ridge (`aerial-north-up.jpg` & AHN `14.3-14.7`)
  for (const [u0, u1] of [
    [9.60, 15.00],
    [37.44, 42.84],
  ] as const) {
    const sf = new Front(b, P(u0, 5.75), P(u1, 5.75));
    solid(sf, 0, u1 - u0, 13.50, 14.20, -0.90, 0, STONE);
    solid(sf, -0.06, u1 - u0 + 0.06, 14.20, 14.32, -0.96, 0.06, WHITE);
  }

  // Small rooftop vent boxes on the `y = 13.50` central middle roof (`aerial-north-up.jpg`)
  for (const [u, v] of [
    [25.9, 4.9],
    [25.9, 6.8],
    [28.6, 6.5],
  ] as const) {
    const vf = new Front(b, P(u - 0.32, v - 0.32), P(u + 0.32, v - 0.32));
    solid(vf, 0, 0.64, 13.50, 13.68, -0.64, 0, STONE);
    solid(vf, -0.04, 0.68, 13.68, 13.76, -0.68, 0.04, WHITE);
  }
}
