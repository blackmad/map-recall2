/**
 * Nieuwe Uilenburgerstraat 96, Amsterdam-Centrum: dark-brown brick Amsterdam School primary school
 * with a rounded corner on the Uilenburgergracht canal (BAG pand 0363100012165625).
 *
 * Plan frame `P(u, v)` (`nieuwe-uilenburgerstraat-96-frame.ts`): `u` runs 0..23.60 m from WEST to EAST
 * along Nieuwe Uilenburgerstraat (south front, `v = 0..0.28`); `v` runs 0..49.58 m from SOUTH (street)
 * to NORTH (canal). All grounded walls run down to `y = -0.48` (`FOOT`).
 *
 * What was read per wall and roof, and from which photo:
 *
 * 1. South front on Nieuwe Uilenburgerstraat (`v = 0.24 / 0.00 / 0.28, u = 0.47..23.48`), read from
 *    `rect/south-2021.jpg`, `rect/south-2020.jpg`, `rect/south-2025.jpg`, `photos/south.jpg`,
 *    `photos/south-west.jpg` and `photos/south-east.jpg`:
 *    - Three-part composition: symmetrical west (`u = 0.47..7.72, v = 0.24`) and east (`u = 15.75..23.48, v = 0.28`)
 *      classroom wings rising to brick `y = 14.72` with stone coping (`y = 14.72..14.86`), flanking a taller
 *      central entrance bay (`u = 7.72..15.75, v = 0.00`) standing `0.24..0.28 m` forward and rising to brick
 *      `y = 15.28` with stone coping (`y = 15.28..15.42`). Full-height zinc/steel rainwater pipes (`copper`) near
 *      both outer corners (`u = 0.85` and `u = 23.10`), plus dark blue (`blue`) street-name plate near the SE corner.
 *    - West and east wings: on each of the three storeys (`y = 0.96..4.06`, `y = 6.00..9.16`, `y = 10.92..14.02`),
 *      one large `4.32 m` wide white grid window (`u = 2.03..6.35` west; `u = 17.23..21.55` east) divided by 2 bold
 *      white mullions and 2 bold white transoms into 3x3 casements, each casement split by 2 thin vertical glazing
 *      bars into 3 narrow panes (`9` panes across x `3` rows), capped by a projecting `stone` lintel hood and thin
 *      outer side guide strips, over a `stone` sill; subtle `greyBrick` upper corner bands at `y = 13.15..13.28`.
 *    - Central bay ground floor: deep recessed entrance porch (`u = 10.54..12.93, y = 0.00..2.22`) with `stone`
 *      threshold step and recessed dark blue (`blue`) double doors + glazed sidelights (`glass` with `dark` hall
 *      backing set 0.45 m behind) and `copper` pull handles, flanked by two small white windows (`u = 9.47..10.07`
 *      and `u = 13.40..14.00, y = 1.18..2.10`) and a small `dark` wall plaque on the left pier.
 *    - Projecting ground-floor window bay between two cantilevered `stone` concrete slabs (lower slab
 *      `u = 8.42..15.05, y = 2.22..2.40, o = 0..0.48`; upper slab `u = 7.60..15.87, y = 4.06..4.28, o = 0..0.62`):
 *      wide white 6-light x 2-row window strip (`u = 8.90..14.57, y = 2.40..4.06`, standing `0.24 m` proud with
 *      glazed/white return cheeks, main `v = 0` wall left open behind the glass and `dark` backing 0.94 m behind).
 *    - Entrance wall sculptures: grey steel (`copper`) bent square tube (about `0.27 m` across, a smooth curve through 12 points)
 *      forming an open loop below the first-floor sill (`u = 11.06..12.96, y = 2.98..5.88`) with a diagonal hanging
 *      tail descending along the 4th/5th mullion, plus the small twisted dark blue (`blue`) ribbon piece (4 connected
 *      segments, `u = 10.80..11.47, y = 2.40..4.06`) anchored between the two concrete slabs left of the loop.
 *    - Central bay upper storeys: first-floor large white `9x3`-pane grid window (`u = 9.34..14.13, y = 6.00..9.18`)
 *      with projecting `stone` lintel hood and sill; second-floor row of 5 small horizontal white windows (`w = 0.90 m`,
 *      `y = 10.76..11.32`); top T-shaped shallow panel (`y = 12.28..15.24` middle, stepping to `y = 13.68..15.24` at
 *      the sides) bordered in `greyBrick` with dentil corbels, vertical brick strips and a grid of small square
 *      `greyBrick` blocks around a central small 3-light white window (`u = 10.44..13.03, y = 13.45..14.25`).
 *
 * 2. East side of South Block (`u = 23.48..23.51, v = 0.28..12.60`), read from `rect/east-south-half.jpg`,
 *    `rect/east-south-half-2023.jpg` and `photos/south-east.jpg`:
 *    - Front mass (`v = 0.28..6.35`) rising to `y = 14.72` (stone coping `14.72..14.86`) with `greyBrick` corner
 *      pilasters and a top patterned `greyBrick` panel (`v = 0.68..5.95, y = 12.28..14.66`: dentil sill, vertical
 *      strips and square block grid).
 *    - Rear mass (`v = 6.35..12.60`) stepping down to `y = 13.42` (stone coping `13.42..13.55`), with a projecting
 *      `greyBrick` band at `v = 9.75..12.60, y = 9.90..10.04`, three stacked white `4x3`-pane windows on one line
 *      (`v = 8.00..9.06` at `y = 1.78..3.32`, `y = 5.90..7.48`, `y = 10.76..12.38`), one wider ground-floor 2-casement
 *      white window (`v = 10.52..11.82, y = 2.08..3.32`), and stepped brick corbels onto the Low Link parapet.
 *
 * 3. Low Link east front (`u = 23.51..23.57, v = 12.60..34.83`), read from `rect/east-south-half.jpg`,
 *    `rect/east-south-half-2023.jpg`, `rect/east-north-half.jpg`, `rect/east-north-half-2025.jpg`,
 *    `photos/south-east.jpg` and `photos/canal-corner.jpg`:
 *    - One-storey brown brick wall (`y = -0.48..5.03`) with thin overhanging `stone` cap (`y = 5.03..5.15`) and subtle
 *      upper brick band (`y = 4.48..4.58`).
 *    - Uneven row of 9 tall white `3x3`-pane classroom windows (`w = 1.36 m, y = 1.68..4.28`, stone sills): south group
 *      of 3 (`v = 13.42, 15.30, 17.18`), wide pier, middle pair (`v = 20.68, 22.56`) plus 1 apart (`v = 25.55`), wide
 *      pier, and north group of 3 (`v = 29.00, 30.88, 32.76`).
 *
 * 4. North Block east side (`u = 23.57..23.60, v = 34.83..45.30`), read from `rect/east-north-half.jpg`,
 *    `rect/east-north-half-2025.jpg` and `photos/canal-corner.jpg`:
 *    - Classroom section (`v = 34.83..42.25`, brick to `y = 14.72`, coping `14.72..14.86`) and slightly higher stair
 *      bay (`v = 42.25..45.30`, brick to `y = 15.06`, coping `15.06..15.20`), bounded by `copper` rainwater pipes at
 *      `v = 35.05` (short upper drop) and `v = 45.24` (full height).
 *    - Ground floor: two low white `4x3`-pane windows (`v = 36.02..37.86` and `v = 39.42..40.96, y = 0.52..2.02`),
 *      carved `stone` animal relief block above/between them (`v = 38.05..38.88, y = 3.85..4.38`), and deep pointed
 *      brick-arched doorway (`v = 42.65..44.60, y = 0.02..3.12`) with `greyBrick` arch surround, `stone` step, deep
 *      recessed `blue` double doors, and 3 narrow vertical slit windows above (`y = 3.48..4.32`).
 *    - Upper storeys: large first-floor white `9x3`-pane classroom grid window (`v = 36.18..40.74, y = 5.82..9.02`)
 *      with projecting `stone` lintel hood; two stacked white `4x3`-pane stair windows (`v = 43.18..44.40` at
 *      `y = 5.82..7.42` and `y = 10.45..12.32`) plus small `dark` square wall vent; top `greyBrick` patterned brick
 *      fields across both bays (`y = 12.15..14.68` and `y = 12.95..15.02`).
 *
 * 5. North-east Round Corner (`v = 45.30..49.53, u = 23.60..18.60`, radius ~2.44 m, top `y = 13.35`), read from
 *    `photos/canal-corner.jpg`, `rect/east-north-half-2025.jpg`, `rect/canal.jpg` and `aerial-north-up.jpg`:
 *    - Built from 9 straight curve segments around the 90-degree arc plus the east (`v = 45.30..47.08`) and canal
 *      (`u = 21.17..18.60`) tangent walls, capped at `y = 13.23..13.35` in `stone`, with setback `y = 14.96..15.20`
 *      walls behind its flat `slate` roof terrace.
 *    - Ground floor (`y = 1.56..2.42`): continuous projecting brick/stone sill band carrying three low white multi-pane
 *      windows wrapping the curve (3 lights on the east/left, 3 lights across the middle curve, 4 lights on the canal/right).
 *    - Middle storeys on the 45-degree apex: two-facet proud white `2x4` casement window (`y = 4.22..7.70`, each cell
 *      split vertically into 2 panes = `4x4` panes, standing `0.10 m` proud on a corbelled brick apron with open interior
 *      behind), and a `2x2` (`4x2`-pane) white window above it (`y = 9.36..10.80`).
 *    - Top stepped grid of 16 small horizontal white windows in 3 rows (`y = 10.38..10.84`, `11.08..11.54`, `11.78..12.24`),
 *      stepping symmetrically `1 - 2 - 3 - [2 + 2 over 2x2] - 3 - 2 - 1` around the corner.
 *
 * 6. Canal front on Uilenburgergracht (`v = 49.53..49.58, u = 18.60..0.00`), read from `rect/canal.jpg`,
 *    `rect/canal-2023.jpg`, `rect/canal-from-water.jpg`, `photos/canal.jpg`, `photos/canal-corner.jpg` and
 *    `photos/canal-west.jpg`:
 *    - Flanking east (`u = 18.60..15.65`) and west (`u = 3.05..0.00`) stair towers rising to `y = 14.82` (stone coping
 *      `14.82..14.96`), each with 3 stacked white `4x3`-pane stair windows (`y = 1.38..2.95`, `5.65..7.30`, `10.30..11.98`),
 *      a small `stone` plaque above the ground window, corbel shoulders, top `greyBrick` frieze, and full-height
 *      `copper` rainwater pipes (`u = 18.72`, `u = 15.53`, `u = 3.17`).
 *    - Nearly blank brown brick central wall (`u = 15.65..3.05`, brick to `y = 13.18`, stone coping `13.18..13.30`,
 *      setback `y = 14.86` wall at `v = 45.30`): ground-floor row (`y = 1.52..2.38` over continuous sill band) and
 *      first-floor row (`y = 6.40..7.28`, individual `stone` surrounds) each having 1 narrow 1-light end window, 8
 *      2-light windows, and 1 narrow 1-light end window; carved polychrome relief stone in the middle (`u = 9.54..9.08,
 *      y = 3.82..4.72`); top row (`y = 11.48..12.08` over corbelled `greyBrick` sill course with 11 bracket drops) of
 *      10 equal 2-light horizontal white windows.
 *
 * 7. North Block courtyard south wall (`v = 38.10..38.14, u = 0.74..15.50`) and short west-facing yard return
 *    (`u = 15.49..15.50, v = 38.10..34.83`), read from the upper rear visible over the Low Link in
 *    `rect/east-south-half.jpg`, `rect/east-south-half-2023.jpg`, `rect/east-north-half-2025.jpg` and `FACTS.md`:
 *    - Two columns of wide white `4x3` classroom windows (`u = 2.15..6.55` and `u = 8.75..13.15`) across the storeys,
 *      plus two stacked small white windows on the `3.27 m` west-facing yard return; ground floor below `y = 5.1` has
 *      no photo (inferred from the visible upper classroom bays).
 *
 * 8. West side of South Block (`u = 0.46..0.47, v = 0.24..12.42`):
 *    no photo (only an oblique glimpse of blank brown brick at the SW corner in `photos/south-west.jpg`) — kept as a
 *    simple stepped brown brick wall (`y = 14.86` front, `y = 13.55` rear) with stone copings.
 *
 * 9. Courtyard walls of South Block (`v = 12.42 / 13.66, u = 0.46..14.95` and `v = 12.60, u = 14.95..23.51` above Low Link)
 *    and Low Link (`u = 14.95..14.98, v = 13.66..34.83`), plus West party wall of North Block (`u = 0.00..0.74, v = 49.58..38.14`):
 *    no photo — kept simple and closed with stone copings, simple white multi-pane yard windows with stone sills, one
 *    recessed `blue` yard door on the Low Link, and a plain closed brick party wall against the west canal neighbour.
 *
 * 10. Roofs (`slate`) and rooftop features, read from `FACTS.md` laser survey and `aerial-north-up.jpg`:
 *     5 cm-inset closed flat `slate` roof slabs on every mass (`y = 14.60` and `13.18` on South Block, `y = 4.90` on
 *     Low Link, `y = 13.06` on Canal strip, `y = 13.11` on Round Corner, `y = 14.60` on North Block), pitched glazed
 *     skylight (`glass` + `white` bars on brick curb) flanked by two brick chimney piers on the South Block roof, and
 *     low rooftop vent/chimney curbs on the North Block and Round Corner roofs.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, opening, outline, rect, type Col, type Hole, type P2} from './masonry-front-kit';
import {P} from './nieuwe-uilenburgerstraat-96-frame';
import {slabWall, solid} from './shell-front-kit';

type P3 = [number, number, number];

const BRICK: Col = 'brick';
const GREY_BRICK: Col = 'greyBrick';
const WHITE: Col = 'white';
const STONE: Col = 'stone';
const BLUE: Col = 'blue';
const COPPER: Col = 'copper';
const SLATE: Col = 'slate';
const DARK: Col = 'dark';
const GLASS: Col = 'glass';

const FOOT = -0.48;

/** Openings are cut 6 mm deeper than their glass so frame and glass stay separate parts and do not weld to the wall. */
const REVEAL_BEHIND_GLASS = 0.006;

/** East building line from BAG: `(23.48, 0.28)` at SE corner to `(23.60, 47.08)` at start of Round Corner. */
const uEast = (v: number): number => 23.48 + ((v - 0.28) / (47.08 - 0.28)) * 0.12;
const PE = (v: number): P2 => P(uEast(v), v);

/** Quarter-circle point around the NE Round Corner (`deg = 0` at `(23.60, 47.08)` to `deg = 90` at `(21.17, 49.53)`). */
function cornerPt(deg: number, extraR = 0): P2 {
  const rad = (deg * Math.PI) / 180;
  return P(21.17 + (2.43 + extraR) * Math.cos(rad), 47.08 + (2.45 + extraR) * Math.sin(rad));
}

export function buildNieuweUilenburgerstraat96(b: BuildingTools) {
  buildSouthBlock(b);
  buildLowLink(b);
  buildNorthBlockEastAndYard(b);
  buildRoundCorner(b);
  buildCanalFrontAndWestSide(b);
  buildNorthBlockRoofsAndVents(b);
}

/** Cut a 0.35 m inward brick wall slab (`o = -0.35..0`) with reveal depth 6 mm deeper than `glassDepth`. */
function cutBrickWall(f: Front, ring: P2[], holes: Hole[], glassDepth = 0.18) {
  slabWall(f, ring, holes, BRICK, glassDepth + REVEAL_BEHIND_GLASS);
}

/** The same wall without its inner face: the openings audit reads a window as buried when an inner face is the nearer plane. */
function cutOpenBrickWall(f: Front, ring: P2[], holes: Hole[], glassDepth = 0.18) {
  f.wall(ring, holes, BRICK, 0, glassDepth + REVEAL_BEHIND_GLASS);
  f.rim(ring, -0.35, 0, BRICK);
}

/** Four butt-jointed 6-sided frame bars inside `[t0..t1, y0..y1]` from `z0` to `z1`, shallower than wide (`z1 - z0 < bar`). */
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
 * Recessed multi-pane window with `glass` at `-depth`, `white` outer frame shallower than wide (`frameDepth < bar`),
 * and 3.0 cm deep non-overlapping glazing bars touching the glass (`-depth .. -depth + 0.030`, `muntin = 0.036 > 0.030`).
 */
function glazeGridWindow(
  f: Front,
  h: Hole,
  cols: number,
  rows: number,
  opts: {depth?: number; bar?: number; frameDepth?: number; muntin?: number; sill?: boolean; surround?: boolean} = {},
) {
  const {depth = 0.18, bar = 0.072, frameDepth = 0.054, muntin = 0.036, sill = false, surround = false} = opts;
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  f.face(outline(h), [], -depth, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, bar, -depth, -depth + frameDepth, WHITE);

  const it0 = t0 + bar;
  const it1 = t1 - bar;
  const iy0 = h.y0 + bar;
  const iy1 = h.y1 - bar;
  const barZ1 = -depth + 0.030;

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
    solid(f, t0 - 0.05, t1 + 0.05, h.y0 - 0.08, h.y0, 0, 0.08, STONE);
  }
  if (surround) {
    f.surround(h, STONE, 0.085, 0.055);
    solid(f, t0 - 0.085, t1 + 0.085, h.y0 - 0.085, h.y0, 0, 0.065, STONE);
  }
}

/**
 * Large 3-bay x 3-row classroom grid window (`9` panes across x `3` rows): 2 bold white mullions and 2 bold white
 * transoms framing 9 casements, each divided vertically into 3 narrow panes by 2 thin 3.0 cm glazing bars,
 * topped by the projecting `stone` sunscreen/lintel hood and thin outer side guide strips seen in the photos.
 */
function glazeClassroom3x3Of3(f: Front, h: Hole, depth = 0.20) {
  const outer = 0.078;
  const postW = 0.082;
  const railH = 0.078;
  const muntin = 0.035;
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;

  f.face(outline(h), [], -depth, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, outer, -depth, -depth + 0.058, WHITE);

  const inL = t0 + outer;
  const inR = t1 - outer;
  const inB = h.y0 + outer;
  const inT = h.y1 - outer;
  const bayW = (inR - inL - 2 * postW) / 3;
  const rowH = (inT - inB - 2 * railH) / 3;

  // Two bold full-height white mullions (5.4 cm deep < 8.2 cm wide)
  for (const i of [1, 2]) {
    const m0 = inL + i * bayW + (i - 1) * postW;
    solid(f, m0, m0 + postW, inB, inT, -depth, -depth + 0.054, WHITE);
  }

  // Two bold white horizontal transoms per bay + 2 thin 3.0 cm vertical glazing bars per cell (3 narrow panes per bay)
  for (let bi = 0; bi < 3; bi++) {
    const bx0 = inL + bi * (bayW + postW);
    const bx1 = bx0 + bayW;
    for (const rj of [1, 2]) {
      const ry0 = inB + rj * rowH + (rj - 1) * railH;
      solid(f, bx0, bx1, ry0, ry0 + railH, -depth, -depth + 0.052, WHITE);
    }
    for (let rj = 0; rj < 3; rj++) {
      const cy0 = inB + rj * (rowH + railH);
      const cy1 = cy0 + rowH;
      for (const sub of [1, 2]) {
        const mx = bx0 + (bayW * sub) / 3;
        solid(f, mx - muntin / 2, mx + muntin / 2, cy0, cy1, -depth, -depth + 0.030, WHITE);
      }
    }
  }

  // Projecting stone lintel hood, side sunscreen guide strips along upper half, and stone sill
  solid(f, t0 - 0.11, t1 + 0.11, h.y1, h.y1 + 0.16, 0, 0.16, STONE);
  const midGuideY = (h.y0 + h.y1) / 2;
  solid(f, t0 - 0.09, t0 - 0.01, midGuideY, h.y1, 0, 0.075, WHITE);
  solid(f, t1 + 0.01, t1 + 0.09, midGuideY, h.y1, 0, 0.075, WHITE);
  solid(f, t0 - 0.06, t1 + 0.06, h.y0 - 0.08, h.y0, 0, 0.085, STONE);
}

/**
 * Stair or side casement window divided by a bold central white mullion into 2 casements, each subdivided into
 * `subCols` x `rows` panes by 3.0 cm glazing bars touching the glass.
 */
function glazeSplitCasementWindow(
  f: Front,
  h: Hole,
  subCols: number,
  rows: number,
  opts: {depth?: number; sill?: boolean} = {},
) {
  const {depth = 0.18, sill = true} = opts;
  const outer = 0.070;
  const postW = 0.074;
  const muntin = 0.035;
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;

  f.face(outline(h), [], -depth, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, outer, -depth, -depth + 0.052, WHITE);

  const inL = t0 + outer;
  const inR = t1 - outer;
  const inB = h.y0 + outer;
  const inT = h.y1 - outer;
  const halfW = (inR - inL - postW) / 2;

  // Bold central mullion (5.0 cm deep < 7.4 cm wide)
  solid(f, h.t - postW / 2, h.t + postW / 2, inB, inT, -depth, -depth + 0.050, WHITE);

  for (const side of [0, 1]) {
    const sx0 = side === 0 ? inL : h.t + postW / 2;
    const sx1 = sx0 + halfW;
    for (let j = 1; j < rows; j++) {
      const y = inB + ((inT - inB) * j) / rows;
      solid(f, sx0, sx1, y - muntin / 2, y + muntin / 2, -depth, -depth + 0.030, WHITE);
    }
    if (subCols > 1) {
      for (let j = 0; j < rows; j++) {
        const ry0 = inB + ((inT - inB) * j) / rows + (j === 0 ? 0 : muntin / 2);
        const ry1 = inB + ((inT - inB) * (j + 1)) / rows - (j === rows - 1 ? 0 : muntin / 2);
        for (let i = 1; i < subCols; i++) {
          const x = sx0 + ((sx1 - sx0) * i) / subCols;
          solid(f, x - muntin / 2, x + muntin / 2, ry0, ry1, -depth, -depth + 0.030, WHITE);
        }
      }
    }
  }

  if (sill) {
    solid(f, t0 - 0.04, t1 + 0.04, h.y0 - 0.08, h.y0, 0, 0.075, STONE);
  }
}

/** Vertical steel/zinc rainwater pipe (`copper`) with wall brackets anchored at `o = 0`. */
function rainwaterPipe(f: Front, t: number, y0: number, y1: number, o = 0.065) {
  const r = 0.044;
  f.column(t, o, y0, y1, r, COPPER, 8);
  const steps = Math.max(2, Math.round((y1 - y0) / 2.2));
  for (let i = 0; i <= steps; i++) {
    const y = y0 + 0.30 + ((y1 - y0 - 0.60) * i) / steps;
    solid(f, t - 0.032, t + 0.032, y - 0.022, y + 0.022, 0, o + r + 0.008, COPPER);
  }
}

/**
 * Patterned Amsterdam School `greyBrick` relief field inside `[t0..t1, y0..y1]` (all elements >= 5.5 cm proud of the
 * brick wall, with optional exclusion rectangle `skip` around a window inside the panel).
 */
function patternedBrickField(
  f: Front,
  t0: number,
  t1: number,
  y0: number,
  y1: number,
  skip?: {t0: number; t1: number; y0: number; y1: number},
  dentilBottom = true,
) {
  const border = 0.13;
  // Raised border frame (`o = 0..0.065`)
  f.box(t0, t0 + border, y0, y1, 0, 0.065, GREY_BRICK);
  f.box(t1 - border, t1, y0, y1, 0, 0.065, GREY_BRICK);
  f.box(t0 + border, t1 - border, y0, y0 + border, 0, 0.065, GREY_BRICK);
  f.box(t0 + border, t1 - border, y1 - border, y1, 0, 0.065, GREY_BRICK);
  if (dentilBottom) {
    f.dentils(t0 + 0.04, t1 - 0.04, y0 - 0.12, y0, 0.30, 0.46, 0.060, GREY_BRICK);
  }

  const inT0 = t0 + border + 0.08;
  const inT1 = t1 - border - 0.08;
  const inY0 = y0 + border + 0.08;
  const inY1 = y1 - border - 0.08;
  const cols = Math.max(2, Math.round((inT1 - inT0) / 0.40));
  const stepT = (inT1 - inT0) / cols;
  const rows = Math.max(2, Math.round((inY1 - inY0) / 0.34));
  const stepY = (inY1 - inY0) / rows;

  const overlapsSkip = (a0: number, a1: number, b0: number, b1: number) =>
    skip !== undefined && a1 > skip.t0 - 0.12 && a0 < skip.t1 + 0.12 && b1 > skip.y0 - 0.12 && b0 < skip.y1 + 0.12;

  // Vertical brick strips (`0.055 m` proud) split cleanly around any inner window exclusion box
  for (let i = 0; i <= cols; i++) {
    const tc = inT0 + i * stepT;
    const s0 = tc - 0.038;
    const s1 = tc + 0.038;
    if (skip && s1 > skip.t0 - 0.12 && s0 < skip.t1 + 0.12) {
      if (skip.y0 - 0.14 > inY0 + 0.08) f.box(s0, s1, inY0, skip.y0 - 0.14, 0, 0.055, GREY_BRICK);
      if (inY1 > skip.y1 + 0.14 + 0.08) f.box(s0, s1, skip.y1 + 0.14, inY1, 0, 0.055, GREY_BRICK);
    } else {
      f.box(s0, s1, inY0, inY1, 0, 0.055, GREY_BRICK);
    }
  }

  // Grid of small square `greyBrick` blocks (`0.11 x 0.11 m`, `0.055 m` proud) between the vertical strips
  for (let i = 0; i < cols; i++) {
    const bc = inT0 + (i + 0.5) * stepT;
    for (let j = 0; j < rows; j++) {
      const yc = inY0 + (j + 0.5) * stepY;
      if (overlapsSkip(bc - 0.055, bc + 0.055, yc - 0.055, yc + 0.055)) continue;
      f.box(bc - 0.055, bc + 0.055, yc - 0.055, yc + 0.055, 0, 0.055, GREY_BRICK);
    }
  }
}

/** Compute an inward-offset ground polygon from an outer ring ordered counter-clockwise as seen from outside. */
function offsetOuterRing(pts: readonly P2[], insets: number | readonly number[]): P2[] {
  const n = pts.length;
  const dAt = (i: number) => (typeof insets === 'number' ? insets : insets[i]);
  const normals: P2[] = pts.map((a, i) => {
    const e = pts[(i + 1) % n];
    const len = Math.hypot(e[0] - a[0], e[1] - a[1]);
    const tx = (e[0] - a[0]) / len;
    const tz = (e[1] - a[1]) / len;
    return [-tz, tx]; // outward unit normal (+o of Front(a, e))
  });

  return pts.map((v, i) => {
    const prev = (i - 1 + n) % n;
    const n0 = normals[prev];
    const n1 = normals[i];
    const d0 = dAt(prev);
    const d1 = dAt(i);
    const det = n0[0] * n1[1] - n0[1] * n1[0];
    if (Math.abs(det) < 1e-4) {
      return [v[0] - d1 * n1[0], v[1] - d1 * n1[1]];
    }
    const r0 = -d0;
    const r1 = -d1;
    const dx = (r0 * n1[1] - r1 * n0[1]) / det;
    const dz = (n0[0] * r1 - n1[0] * r0) / det;
    return [v[0] + dx, v[1] + dz];
  });
}

/** Emit a closed 3D horizontal slab (`slate` roof or cap) over a native `[x, z]` ground polygon from `y0` to `y1`. */
function emitHorizontalPolygonSlab(b: BuildingTools, ring: readonly P2[], y0: number, y1: number, c: Col) {
  const tris: number[] = [];
  const pushTri = (a: P3, d: P3, e: P3) => tris.push(...a, ...d, ...e);
  const shapePts = ring.map(p => new T.Vector2(p[0], p[1]));

  for (const k of T.ShapeUtils.triangulateShape(shapePts, [])) {
    const [p, q, r] = k.map(idx => ring[idx]);
    const ny = (q[1] - p[1]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[1] - p[1]);
    const [u, v, w] = ny >= 0 ? [p, q, r] : [p, r, q];
    pushTri([u[0], y1, u[1]], [v[0], y1, v[1]], [w[0], y1, w[1]]);
    pushTri([u[0], y0, u[1]], [w[0], y0, w[1]], [v[0], y0, v[1]]);
  }

  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const e = ring[(i + 1) % ring.length];
    pushTri([a[0], y0, a[1]], [e[0], y0, e[1]], [e[0], y1, e[1]]);
    pushTri([a[0], y0, a[1]], [e[0], y1, e[1]], [a[0], y1, a[1]]);
  }

  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(tris, 3));
  g.computeVertexNormals();
  b.add(g, c);
}

/** Closed `slate` roof slab inset 5 cm inside outer wall faces (or custom per-edge insets where tucking under upper steps). */
function insetRoofSlab(b: BuildingTools, outerRing: readonly P2[], y0: number, y1: number, insets: number | readonly number[] = 0.05) {
  emitHorizontalPolygonSlab(b, offsetOuterRing(outerRing, insets), y0, y1, SLATE);
}

/**
 * Mitered 3D `stone` coping run along an open or closed polyline of outer wall points (`pts` ordered as seen from
 * outside, so `+o` is outward `out` and `-o` is inward `back`), eliminating corner box overlaps and gaps.
 */
function miteredCopingPath(
  b: BuildingTools,
  pts: readonly P2[],
  y0: number,
  y1: number,
  opts: {back?: number; out?: number; closed?: boolean; extStart?: number; extEnd?: number; col?: Col} = {},
) {
  const {back = -0.38, out = 0.07, closed = false, extStart = 0, extEnd = 0, col = STONE} = opts;
  const work: P2[] = pts.map(p => [p[0], p[1]]);
  if (!closed && work.length >= 2) {
    if (extStart !== 0) {
      const l = Math.hypot(work[1][0] - work[0][0], work[1][1] - work[0][1]);
      work[0] = [work[0][0] - ((work[1][0] - work[0][0]) / l) * extStart, work[0][1] - ((work[1][1] - work[0][1]) / l) * extStart];
    }
    if (extEnd !== 0) {
      const m = work.length - 1;
      const l = Math.hypot(work[m][0] - work[m - 1][0], work[m][1] - work[m - 1][1]);
      work[m] = [work[m][0] + ((work[m][0] - work[m - 1][0]) / l) * extEnd, work[m][1] + ((work[m][1] - work[m - 1][1]) / l) * extEnd];
    }
  }

  const segCount = closed ? work.length : work.length - 1;
  const normals: P2[] = Array.from({length: segCount}, (_, i) => {
    const a = work[i];
    const e = work[(i + 1) % work.length];
    const len = Math.hypot(e[0] - a[0], e[1] - a[1]);
    return [-(e[1] - a[1]) / len, (e[0] - a[0]) / len];
  });

  const lineAtOffset = (vIdx: number, o: number): P2 => {
    const v = work[vIdx];
    if (!closed && vIdx === 0) return [v[0] + o * normals[0][0], v[1] + o * normals[0][1]];
    if (!closed && vIdx === work.length - 1) {
      const n = normals[segCount - 1];
      return [v[0] + o * n[0], v[1] + o * n[1]];
    }
    const n0 = normals[(vIdx - 1 + segCount) % segCount];
    const n1 = normals[vIdx % segCount];
    const det = n0[0] * n1[1] - n0[1] * n1[0];
    if (Math.abs(det) < 1e-4) return [v[0] + o * n1[0], v[1] + o * n1[1]];
    const dx = (o * n1[1] - o * n0[1]) / det;
    const dz = (n0[0] * o - n1[0] * o) / det;
    return [v[0] + dx, v[1] + dz];
  };

  const outer = work.map((_, i) => lineAtOffset(i, out));
  const inner = work.map((_, i) => lineAtOffset(i, back));
  const tris: number[] = [];
  const quad = (a: P3, d: P3, e: P3, h: P3) => tris.push(...a, ...d, ...e, ...a, ...e, ...h);

  for (let i = 0; i < segCount; i++) {
    const j = (i + 1) % work.length;
    const oa = outer[i];
    const oe = outer[j];
    const ia = inner[i];
    const ie = inner[j];
    // Outer vertical face (+o), inner vertical face (-o), top (+y), bottom (-y)
    quad([oa[0], y0, oa[1]], [oe[0], y0, oe[1]], [oe[0], y1, oe[1]], [oa[0], y1, oa[1]]);
    quad([ie[0], y0, ie[1]], [ia[0], y0, ia[1]], [ia[0], y1, ia[1]], [ie[0], y1, ie[1]]);
    quad([oa[0], y1, oa[1]], [oe[0], y1, oe[1]], [ie[0], y1, ie[1]], [ia[0], y1, ia[1]]);
    quad([ia[0], y0, ia[1]], [ie[0], y0, ie[1]], [oe[0], y0, oe[1]], [oa[0], y0, oa[1]]);
  }

  if (!closed && work.length >= 2) {
    const m = work.length - 1;
    quad([inner[0][0], y0, inner[0][1]], [outer[0][0], y0, outer[0][1]], [outer[0][0], y1, outer[0][1]], [inner[0][0], y1, inner[0][1]]);
    quad([outer[m][0], y0, outer[m][1]], [inner[m][0], y0, inner[m][1]], [inner[m][0], y1, inner[m][1]], [outer[m][0], y1, outer[m][1]]);
  }

  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(tris, 3));
  g.computeVertexNormals();
  b.add(g, col);
}

/**
 * Connected, watertight 3D bent flat band on a `Front`, joining `stations.length - 1` straight pieces through shared
 * cross-sections `[center, widthVec]` of thickness `thick` so no piece hangs loose or leaves wedge gaps.
 */
function bentFlatBand(
  f: Front,
  stations: readonly {c: P3; w: P3}[],
  halfWidth: number,
  halfThick: number,
  col: Col,
) {
  const ringAt = (idx: number): [P3, P3, P3, P3] => {
    const prev = stations[Math.max(0, idx - 1)].c;
    const next = stations[Math.min(stations.length - 1, idx + 1)].c;
    const tVec = new T.Vector3(next[0] - prev[0], next[1] - prev[1], next[2] - prev[2]).normalize();
    const wRaw = new T.Vector3(...stations[idx].w);
    // Keep width vector orthogonal to tangent for clean rectangular cross-section
    const wVec = wRaw.addScaledVector(tVec, -wRaw.dot(tVec)).normalize();
    const nVec = new T.Vector3().crossVectors(tVec, wVec).normalize();
    const c = new T.Vector3(...stations[idx].c);
    const pt = (sw: number, sn: number): P3 => {
      const p = c.clone().addScaledVector(wVec, sw * halfWidth).addScaledVector(nVec, sn * halfThick);
      return [p.x, p.y, p.z];
    };
    return [pt(1, 1), pt(-1, 1), pt(-1, -1), pt(1, -1)];
  };

  const rings = stations.map((_, idx) => ringAt(idx));
  const tris: P3[] = [];
  const q = (a: P3, d: P3, e: P3, h: P3) => tris.push(a, d, e, a, e, h);

  for (let k = 0; k + 1 < rings.length; k++) {
    const u = rings[k];
    const w = rings[k + 1];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      q(u[i], u[j], w[j], w[i]);
    }
  }
  const first = rings[0];
  const last = rings[rings.length - 1];
  q(first[0], first[3], first[2], first[1]);
  q(last[0], last[1], last[2], last[3]);
  f.tris(tris, col);
}

/**
 * 1, 2, 8, 9a & 10a. South Block (`u = 0.46..23.51, v = 0.00..13.66`):
 * south street front (west wing, projecting middle entrance bay with sculptures, east wing), east square wall,
 * west blank brick wall, rear courtyard walls, stepped flat `slate` roofs, and rooftop skylight.
 */
function buildSouthBlock(b: BuildingTools) {
  // 1a. South Front — West Wing (`v = 0.24, u = 0.47..7.72`, len = 7.25)
  const southW = new Front(b, P(0.47, 0.24), P(7.72, 0.24));
  const swWins: Hole[] = [
    opening(1.56, 5.88, 0.96, 4.06),
    opening(1.56, 5.88, 6.00, 9.16),
    opening(1.56, 5.88, 10.92, 14.02),
  ];
  cutBrickWall(southW, rect(0, 7.25, FOOT, 14.72), swWins, 0.20);
  for (const h of swWins) glazeClassroom3x3Of3(southW, h, 0.20);
  southW.band(0.48, 1.32, 13.15, 13.28, 0.055, GREY_BRICK);
  southW.band(6.14, 7.25, 13.15, 13.28, 0.055, GREY_BRICK);
  rainwaterPipe(southW, 0.38, FOOT, 14.66);

  // 1b. South Front — Projecting Middle Bay (`v = 0.00, u = 7.72..15.75`, len = 8.03, projects 0.24..0.28 m forward;
  // its 0.35 m `slabWall` rims naturally close both 0.24..0.28 m side steps up to `y = 15.28` with zero coplanar overlap).
  const midS = new Front(b, P(7.72, 0.00), P(15.75, 0.00));
  const leftGroundSmall = opening(1.75, 2.35, 1.18, 2.10);
  const rightGroundSmall = opening(5.68, 6.28, 1.18, 2.10);
  const porchOpening = opening(2.82, 5.21, -0.03, 2.22);
  // Open cut-out behind the projecting `o = +0.24` 6-light window strip so no opaque wall sits right behind its glass
  const stripBackOpening = opening(1.18, 6.85, 2.42, 4.04);
  const midFirstGrid = opening(1.62, 6.41, 6.00, 9.18);
  const midFiveSmall: Hole[] = [0.66, 2.12, 3.57, 5.02, 6.47].map(t0 => opening(t0, +(t0 + 0.90).toFixed(3), 10.76, 11.32));
  const midTopTriple = opening(2.72, 5.31, 13.45, 14.25);

  cutOpenBrickWall(
    midS,
    rect(0, 8.03, FOOT, 15.28),
    [leftGroundSmall, rightGroundSmall, porchOpening, stripBackOpening, midFirstGrid, ...midFiveSmall, midTopTriple],
    0.20,
  );

  glazeGridWindow(midS, leftGroundSmall, 1, 1, {depth: 0.16, sill: true});
  glazeGridWindow(midS, rightGroundSmall, 1, 1, {depth: 0.16, sill: true});
  midS.box(1.15, 1.45, 1.32, 1.72, 0, 0.055, DARK);
  // It is a letterbox: a grey metal front with a dark rim and slot (street photo of 8 March 2021)
  solid(midS, 1.185, 1.415, 1.355, 1.55, 0.055, 0.098, COPPER);
  solid(midS, 1.185, 1.415, 1.60, 1.685, 0.055, 0.098, COPPER);

  // Deep recessed entrance porch (`o = -0.92..0`) with dark blue double doors & glazed sidelights
  buildSouthRecessedEntrance(midS, 2.82, 5.21);

  // Two cantilevered concrete (`stone`) slabs + proud 6x2 white ground-floor window bay (`o = 0..0.24`)
  solid(midS, 0.70, 7.33, 2.22, 2.40, -0.10, 0.48, STONE);
  solid(midS, -0.12, 8.15, 4.06, 4.28, -0.10, 0.62, STONE);
  buildSouthGroundProjectingStrip(midS, 1.18, 6.85, 2.40, 4.06);

  // Grey steel (`copper`) ribbon loop sculpture (a bent square tube) + twisted `blue` sculpture left of it 
  buildSouthEntranceSculptures(midS);

  // First-floor large 9x3 grid window, second-floor 5 small windows, and top T-shaped patterned `greyBrick` panel + 3-light window
  glazeClassroom3x3Of3(midS, midFirstGrid, 0.20);
  for (const h of midFiveSmall) {
    glazeGridWindow(midS, h, 1, 1, {depth: 0.16, bar: 0.075, frameDepth: 0.055, sill: true});
  }
  glazeGridWindow(midS, midTopTriple, 3, 1, {depth: 0.18, bar: 0.072, frameDepth: 0.054, muntin: 0.064, sill: true});
  buildSouthTopPatternPanel(midS, midTopTriple);

  // Raised middle-bay parapet roof-side returns (`y = 14.60..15.28` above the `y = 14.60` front roof)
  const midBackParapet = new Front(b, P(15.75, 0.95), P(7.72, 0.95));
  cutBrickWall(midBackParapet, rect(0, 8.03, 14.60, 15.28), [], 0.14);
  const midRetW = new Front(b, P(7.72, 0.95), P(7.72, 0.35));
  cutBrickWall(midRetW, rect(0, 0.60, 14.72, 15.28), [], 0.14);
  const midRetE = new Front(b, P(15.75, 0.35), P(15.75, 0.95));
  cutBrickWall(midRetE, rect(0, 0.60, 14.72, 15.28), [], 0.14);
  miteredCopingPath(
    b,
    [P(7.72, 0.95), P(7.72, 0.00), P(15.75, 0.00), P(15.75, 0.95)],
    15.28,
    15.42,
    {closed: true, back: -0.36, out: 0.07},
  );

  // 1c. South Front — East Wing (`v = 0.28, u = 15.75..23.13`, len = 7.38, butt-jointed against `eastSouth`'s 0.35 m slab)
  const southE = new Front(b, P(15.75, 0.28), P(23.13, 0.28));
  const seWins: Hole[] = [
    opening(1.48, 5.80, 0.96, 4.06),
    opening(1.48, 5.80, 6.00, 9.16),
    opening(1.48, 5.80, 10.92, 14.02),
  ];
  cutBrickWall(southE, rect(0, 7.38, FOOT, 14.72), seWins, 0.20);
  for (const h of seWins) glazeClassroom3x3Of3(southE, h, 0.20);
  southE.band(0.00, 1.24, 13.15, 13.28, 0.055, GREY_BRICK);
  southE.band(6.06, 7.20, 13.15, 13.28, 0.055, GREY_BRICK);
  southE.box(6.30, 7.12, 2.38, 2.54, 0, 0.055, BLUE);
  rainwaterPipe(southE, 7.35, FOOT, 14.66);

  // 2. East Side of South Block (`PE(0.28) -> PE(12.60)`, len = 12.32, stepped at `v = 6.35`, `t = 6.07`)
  const eastS = new Front(b, PE(0.28), PE(12.60));
  const esRing: P2[] = [
    [0, FOOT],
    [12.32, FOOT],
    [12.32, 13.42],
    [6.07, 13.42],
    [6.07, 14.72],
    [0, 14.72],
  ];
  const esGroundLeft = opening(7.72, 8.78, 1.78, 3.32);
  const esGroundRight = opening(10.24, 11.54, 2.08, 3.32);
  const esMidWin = opening(7.72, 8.78, 5.90, 7.48);
  const esTopWin = opening(7.72, 8.78, 10.76, 12.38);
  cutBrickWall(eastS, esRing, [esGroundLeft, esGroundRight, esMidWin, esTopWin], 0.18);

  glazeSplitCasementWindow(eastS, esGroundLeft, 2, 3);
  glazeSplitCasementWindow(eastS, esGroundRight, 2, 2);
  glazeSplitCasementWindow(eastS, esMidWin, 2, 3);
  glazeSplitCasementWindow(eastS, esTopWin, 2, 3);

  // Corner brick pilaster strips, upper patterned brick panel (`v = 0.68..5.95`), horizontal rear brick band & link corbels
  eastS.box(0.00, 0.40, FOOT, 14.72, 0, 0.055, GREY_BRICK);
  eastS.box(5.67, 6.07, 9.90, 14.72, 0, 0.055, GREY_BRICK);
  patternedBrickField(eastS, 0.40, 5.67, 12.28, 14.64);
  eastS.band(9.47, 12.32, 9.90, 10.04, 0.065, GREY_BRICK);
  eastS.box(12.32, 12.62, 5.15, 5.58, 0, 0.055, BRICK);
  eastS.box(12.62, 12.88, 5.15, 5.38, 0, 0.055, BRICK);

  // 8. West Side of South Block ("no photo", only SW corner blank brick in `photos/south-west.jpg`: `v = 12.42..0.59`)
  const westS = new Front(b, P(0.46, 12.42), P(0.47, 0.59));
  const wsLen = westS.len;
  const wsStepT = 12.42 - 6.35; // 6.07 m from north-west corner
  const wsRing: P2[] = [
    [0, FOOT],
    [wsLen, FOOT],
    [wsLen, 14.72],
    [wsStepT, 14.72],
    [wsStepT, 13.42],
    [0, 13.42],
  ];
  cutBrickWall(westS, wsRing, [], 0.16);

  // Step-down wall at `v = 6.35` facing north over the `y = 13.18` rear roof (`y = 13.18..14.72`)
  const southStepN = new Front(b, P(23.15, 6.35), P(0.81, 6.35));
  cutBrickWall(southStepN, rect(0, southStepN.len, 13.18, 14.72), [], 0.14);

  // Copings of the `y = 14.86` front half of South Block (single continuous mitered path around wings & `v = 6.35` step)
  miteredCopingPath(
    b,
    [P(15.75, 0.28), PE(0.28), PE(6.35), P(0.465, 6.35), P(0.47, 0.24), P(7.72, 0.24)],
    14.72,
    14.86,
  );

  // 9a. Courtyard (north) walls of South Block ("no photo"):
  // above Low Link (`P(23.16, 12.60) -> P(14.95, 12.60), y = 4.90..13.42`), yard projection (`v = 13.66, u = 14.95..9.89`),
  // diagonal step (`(9.89, 13.66) -> (8.55, 12.42)`), and west yard segment (`v = 12.42, u = 8.55..0.81`).
  const sbAboveLink = new Front(b, P(23.16, 12.60), P(14.95, 12.60));
  const sbAboveWins: Hole[] = [2.00, 5.20].flatMap(tc => [
    opening(tc - 0.70, tc + 0.70, 5.90, 7.70),
    opening(tc - 0.70, tc + 0.70, 10.60, 12.40),
  ]);
  cutBrickWall(sbAboveLink, rect(0, sbAboveLink.len, 4.90, 13.42), sbAboveWins, 0.18);
  for (const h of sbAboveWins) glazeGridWindow(sbAboveLink, h, 2, 3, {sill: true});

  const sbYardCheekE = new Front(b, P(14.95, 12.60), P(14.95, 13.31));
  cutBrickWall(sbYardCheekE, rect(0, sbYardCheekE.len, 4.90, 13.42), [], 0.16);

  const sbYardMid = new Front(b, P(14.95, 13.66), P(9.89, 13.66));
  const sbMidWins: Hole[] = [1.70, 5.90, 10.50].map(y0 => opening(1.78, 3.28, y0, y0 + 1.85));
  cutOpenBrickWall(sbYardMid, rect(0, sbYardMid.len, FOOT, 13.42), sbMidWins, 0.18);
  for (const h of sbMidWins) glazeGridWindow(sbYardMid, h, 2, 3, {sill: true});

  const sbYardDiag = new Front(b, P(9.89, 13.66), P(8.55, 12.42));
  cutBrickWall(sbYardDiag, rect(0, sbYardDiag.len, FOOT, 13.42), [], 0.16);

  const sbYardWest = new Front(b, P(8.55, 12.42), P(0.81, 12.42));
  const sbWestWins: Hole[] = [2.10, 5.40].flatMap(tc => [
    opening(tc - 0.85, tc + 0.85, 1.40, 3.50),
    opening(tc - 0.85, tc + 0.85, 5.90, 8.00),
    opening(tc - 0.85, tc + 0.85, 10.50, 12.50),
  ]);
  cutOpenBrickWall(sbYardWest, rect(0, sbYardWest.len, FOOT, 13.42), sbWestWins, 0.18);
  for (const h of sbWestWins) glazeGridWindow(sbYardWest, h, 2, 3, {sill: true});

  miteredCopingPath(
    b,
    [PE(6.35), PE(12.60), P(14.95, 12.60), P(14.95, 13.66), P(9.89, 13.66), P(8.55, 12.42), P(0.46, 12.42), P(0.465, 6.35)],
    13.42,
    13.55,
  );

  // 10a. South Block 5 cm-inset closed `slate` flat roofs + pitched rooftop skylight & flanking brick chimney piers
  insetRoofSlab(
    b,
    [P(0.47, 0.24), P(7.72, 0.24), P(7.72, 0.00), P(15.75, 0.00), P(15.75, 0.28), PE(0.28), PE(6.35), P(0.465, 6.35)],
    14.42,
    14.60,
  );
  insetRoofSlab(
    b,
    [P(0.465, 6.35), PE(6.35), PE(12.60), P(14.95, 12.60), P(14.95, 13.66), P(9.89, 13.66), P(8.55, 12.42), P(0.46, 12.42)],
    13.00,
    13.18,
    [-0.28, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05],
  );
  buildSouthRoofSkylight(b);
}

/** Deep recessed entrance porch on the South Middle Bay (`blue` double doors + glazed sidelights + `dark` hall backing). */
function buildSouthRecessedEntrance(f: Front, t0: number, t1: number) {
  const doorDepth = 0.72;
  const hallBack = 1.18; // 0.46 m behind door glass (> 0.30 m rule)
  const w = t1 - t0;

  // Brick porch side linings, stone floor step, brick ceiling soffit, and deep `dark` vestibule enclosure
  solid(f, t0 - 0.14, t0, FOOT, 2.24, -hallBack, -0.20, BRICK);
  solid(f, t1, t1 + 0.14, FOOT, 2.24, -hallBack, -0.20, BRICK);
  solid(f, t0 - 0.10, t1 + 0.10, FOOT, 0.02, -hallBack, 0.16, STONE);
  solid(f, t0 - 0.10, t1 + 0.10, 2.22, 2.36, -hallBack, -0.10, BRICK);
  solid(f, t0 - 0.10, t1 + 0.10, 0.02, 2.22, -hallBack - 0.12, -hallBack, DARK);

  // Dark blue (`blue`) frame, solid lower panels, glazed door & sidelight panes (`glass`), and `copper` pull handles
  const sideW = 0.38;
  const postW = 0.075;
  const doorL = t0 + sideW;
  const doorR = t1 - sideW;
  const mid = (t0 + t1) / 2;

  // Sidelights (`t0..doorL` and `doorR..t1`)
  for (const [a, e] of [
    [t0, doorL],
    [doorR, t1],
  ] as const) {
    solid(f, a, e, 0.02, 0.68, -doorDepth, -doorDepth + 0.052, BLUE);
    f.patch(a, e, 0.68, 2.22, -doorDepth, GLASS);
    closedFrameRect(f, a, e, 0.68, 2.22, 0.058, -doorDepth, -doorDepth + 0.046, BLUE);
  }

  // Double blue entrance doors (`doorL..doorR`, width = `w - 0.76`)
  solid(f, doorL, doorL + postW, 0.02, 2.22, -doorDepth, -doorDepth + 0.060, BLUE);
  solid(f, doorR - postW, doorR, 0.02, 2.22, -doorDepth, -doorDepth + 0.060, BLUE);
  solid(f, doorL + postW, doorR - postW, 2.04, 2.22, -doorDepth, -doorDepth + 0.060, BLUE);
  for (const [a, e, s] of [
    [doorL + postW, mid - 0.005, -1],
    [mid + 0.005, doorR - postW, 1],
  ] as const) {
    solid(f, a, e, 0.02, 0.72, -doorDepth, -doorDepth + 0.052, BLUE);
    f.patch(a, e, 0.72, 2.04, -doorDepth, GLASS);
    closedFrameRect(f, a, e, 0.72, 2.04, 0.064, -doorDepth, -doorDepth + 0.048, BLUE);
    f.column(mid + s * 0.09, -doorDepth + 0.075, 0.92, 1.26, 0.016, COPPER, 8);
  }
  void w;
}

/**
 * Projecting ground-floor 6-light x 2-row white hall window bay (`o = 0..0.24`) sitting between the two cantilevered
 * `stone` slabs on the South Middle Bay, with `dark` hall backing set 0.88 m behind its glass (`o = -0.70`).
 */
function buildSouthGroundProjectingStrip(f: Front, t0: number, t1: number, y0: number, y1: number) {
  const bayFront = 0.24;
  const glassO = 0.16;
  const postW = 0.085;
  const outerH = 0.078;
  const lights = 6;
  const cellW = (t1 - t0 - (lights + 1) * postW) / lights;
  const midY = (y0 + y1) / 2;

  // Deep interior `dark` hall enclosure 0.86 m behind the glass (`o = -0.82..-0.70`) so no opaque wall sits near glass
  solid(f, t0 - 0.20, t1 + 0.20, y0 - 0.05, y1 + 0.05, -0.82, -0.70, DARK);
  solid(f, t0 - 0.20, t0 - 0.08, y0 - 0.05, y1 + 0.05, -0.70, -0.06, DARK);
  solid(f, t1 + 0.08, t1 + 0.20, y0 - 0.05, y1 + 0.05, -0.70, -0.06, DARK);

  // Top & bottom continuous white frame rails and 7 vertical mullions (`o = glassO..bayFront`, depth 0.08 < width 0.085)
  solid(f, t0, t1, y0, y0 + outerH, 0, bayFront, WHITE);
  solid(f, t0, t1, y1 - outerH, y1, 0, bayFront, WHITE);
  for (let i = 0; i <= lights; i++) {
    const px = t0 + i * (cellW + postW);
    const backO = i === 0 || i === lights ? 0 : glassO;
    solid(f, px, px + postW, y0 + outerH, y1 - outerH, backO, bayFront, WHITE);
  }

  // Six glazed casements (`glass` at `o = glassO`) each with a 3.0 cm horizontal middle glazing bar
  for (let i = 0; i < lights; i++) {
    const cx0 = t0 + postW + i * (cellW + postW);
    const cx1 = cx0 + cellW;
    f.patch(cx0, cx1, y0 + outerH, y1 - outerH, glassO, GLASS);
    solid(f, cx0, cx1, midY - 0.018, midY + 0.018, glassO, glassO + 0.030, WHITE);
  }
}

/** Rounds a band's stations: two extra cross-sections on every stretch, on a Catmull-Rom curve through the given ones. */
function smoothStations(st: readonly {c: P3; w: P3}[]): {c: P3; w: P3}[] {
  const curve = new T.CatmullRomCurve3(st.map(s => new T.Vector3(...s.c)), false, 'centripetal');
  const n = (st.length - 1) * 3;
  return Array.from({length: n + 1}, (_, i) => {
    const at = i / 3, k = Math.min(st.length - 2, Math.floor(at)), f = at - k;
    const c = curve.getPoint(i / n);
    return {c: [c.x, c.y, c.z], w: [0, 1, 2].map(j => st[k].w[j] * (1 - f) + st[k + 1].w[j] * f) as P3};
  });
}

/**
 * The two South entrance sculptures (`photos/south.jpg`, `rect/south-2020.jpg`, `rect/south-2021.jpg`):
 * 1) 11-piece `0.35 m` wide grey steel (`copper`) ribbon loop with hanging tail (`u = 11.06..12.96, y = 2.98..5.88`);
 * 2) 4-piece dark blue (`blue`) twisted steel ribbon (`u = 10.80..11.47, y = 2.40..4.06`) between the two concrete slabs.
 */
function buildSouthEntranceSculptures(f: Front) {
  // One square steel tube: from the wall to the left, round the loop, and down over the canopy to the window strip
  bentFlatBand(
    f,
    smoothStations([
      {c: [5.02, 5.22, 0.00], w: [0, 0.35, 0.94]},
      {c: [4.70, 5.17, 0.34], w: [0, 0.25, 0.97]},
      {c: [4.05, 5.03, 0.56], w: [0, 0.22, 0.97]},
      {c: [3.25, 4.88, 0.68], w: [0, 0.28, 0.96]},
      {c: [2.84, 5.14, 0.66], w: [0, 0.15, 0.99]},
      {c: [2.92, 5.60, 0.58], w: [0, 0.18, 0.98]},
      {c: [3.36, 5.90, 0.50], w: [0, 0.24, 0.97]},
      {c: [3.94, 5.84, 0.52], w: [0, 0.26, 0.96]},
      {c: [4.50, 5.44, 0.68], w: [0.15, 0.18, 0.97]},
      {c: [4.86, 4.70, 0.82], w: [0.22, 0.12, 0.97]},
      {c: [5.14, 3.72, 0.84], w: [0.26, 0.08, 0.96]},
      {c: [5.38, 2.86, 0.80], w: [0.28, 0.06, 0.96]},
    ]),
    0.14,
    0.125,
    COPPER,
  );
  // Support bracket tying the descending tail onto the `y = 4.28` concrete canopy slab
  solid(f, 4.92, 5.04, 4.28, 4.52, 0.40, 0.60, COPPER);

  // Small twisted dark blue (`blue`) ribbon piece left of the loop, anchored to lower & upper concrete slabs
  bentFlatBand(
    f,
    smoothStations([
      {c: [3.98, 2.48, 0.46], w: [0.20, 0.10, 0.97]},
      {c: [3.72, 2.82, 0.60], w: [0.55, 0.15, 0.82]},
      {c: [3.36, 3.22, 0.64], w: [0.82, 0.12, 0.56]},
      {c: [3.00, 3.40, 0.58], w: [0.45, 0.15, 0.88]},
      {c: [3.06, 4.00, 0.44], w: [0.15, 0.10, 0.98]},
    ]),
    0.15,
    0.10,
    BLUE,
  );
}

/** Stepped T-shaped decorative `greyBrick` top panel on the South Middle Bay (`rect/south-2025.jpg`). */
function buildSouthTopPatternPanel(f: Front, win: Hole) {
  // Central dropped field (`t = 1.88..6.16, y = 12.28..15.22`) around the 3-light window
  patternedBrickField(
    f,
    1.88,
    6.16,
    12.28,
    15.22,
    {t0: win.t - win.w / 2, t1: win.t + win.w / 2, y0: win.y0, y1: win.y1},
    true,
  );
  // Left & right raised wing panels (`t = 0.14..1.88` and `6.16..7.89, y = 13.68..15.22`)
  patternedBrickField(f, 0.14, 1.86, 13.68, 15.22, undefined, false);
  patternedBrickField(f, 6.18, 7.89, 13.68, 15.22, undefined, false);
}

/** Pitched glazed skylight (`glass` + `white` ribs on brick curb) and flanking brick chimney stacks on South Block roof. */
function buildSouthRoofSkylight(b: BuildingTools) {
  const sky = new Front(b, P(14.35, 8.15), P(9.75, 8.15)); // len = 4.60, facing north (+v), o < 0 goes south (-v)
  const w = 4.60;
  const d = 1.80; // v = 6.35..8.15, seated on y = 13.18 rear roof against v = 6.35 step wall

  // Low brick curb (`y = 13.18..13.56`) around the skylight opening
  solid(sky, 0, w, 13.18, 13.56, -0.22, 0, BRICK);
  solid(sky, 0, 0.22, 13.18, 13.56, -d, -0.22, BRICK);
  solid(sky, w - 0.22, w, 13.18, 13.56, -d, -0.22, BRICK);

  // Triangular brick end cheeks (`y = 13.56` at `o = 0` rising to `y = 14.32` at `o = -d`)
  const endTriL: P3[] = [
    [0, 13.56, 0],
    [0, 13.56, -d],
    [0, 14.32, -d],
  ];
  const endTriR: P3[] = [
    [w, 13.56, -d],
    [w, 13.56, 0],
    [w, 14.32, -d],
  ];
  sky.tris([...endTriL, ...endTriR], BRICK);

  // Sloped `glass` skylight plane + closed 3D white frame and 3.0 cm glazing rafter bars touching the glass
  const yLo = 13.58;
  const yHi = 14.30;
  const zLo = -0.06;
  const zHi = -d + 0.06;
  const slopeLen = Math.hypot(yHi - yLo, zLo - zHi);
  const slopeAngle = Math.atan2(yHi - yLo, zLo - zHi); // tilt up towards -z
  const putSlopedBar = (t0: number, t1: number, thick: number) => {
    const g = new T.BoxGeometry(t1 - t0, thick, slopeLen);
    g.rotateX(slopeAngle);
    const nY = Math.cos(slopeAngle) * (thick / 2);
    const nZ = Math.sin(slopeAngle) * (thick / 2);
    g.translate((t0 + t1) / 2, (yLo + yHi) / 2 + nY, (zLo + zHi) / 2 + nZ);
    sky.put(g, WHITE);
  };
  sky.quad([0.16, yLo, zLo], [w - 0.16, yLo, zLo], [w - 0.16, yHi, zHi], [0.16, yHi, zHi], GLASS);
  const bars = 5;
  for (let i = 0; i <= bars; i++) {
    const tc = 0.20 + ((w - 0.40) * i) / bars;
    const hw = i === 0 || i === bars ? 0.045 : 0.024;
    putSlopedBar(tc - hw, tc + hw, i === 0 || i === bars ? 0.048 : 0.030);
  }

  // Two small rooftop brick chimney/vent piers flanking the skylight on the `y = 14.60` front roof (`aerial-north-up.jpg`)
  for (const [u0, u1] of [
    [9.15, 9.75],
    [14.35, 15.05],
  ] as const) {
    const cf = new Front(b, P(u1, 6.30), P(u0, 6.30));
    const cw = u1 - u0;
    solid(cf, 0, cw, 14.60, 15.36, -0.58, 0, BRICK);
    solid(cf, -0.05, cw + 0.05, 15.36, 15.46, -0.63, 0.05, STONE);
  }
}

/**
 * 3 & 9b. One-storey Low Link (`u = 14.95..23.57, v = 12.60..34.83`, flat roof `y = 4.90`, stone coping `5.03..5.15`):
 * east front with 9 unevenly grouped tall classroom windows, simple courtyard west wall ("no photo"), and `slate` roof.
 */
function buildLowLink(b: BuildingTools) {
  // East wall on the square (`PE(12.60) -> PE(34.83)`, len = 22.23, `t = v - 12.60`)
  const linkE = new Front(b, PE(12.60), PE(34.83));
  const winStartsV = [13.42, 15.30, 17.18, 20.68, 22.56, 25.55, 29.00, 30.88, 32.76];
  const linkEHoles: Hole[] = winStartsV.map(v0 => {
    const t0 = +(v0 - 12.60).toFixed(3);
    return opening(t0, +(t0 + 1.36).toFixed(3), 1.68, 4.28);
  });

  cutBrickWall(linkE, rect(0, linkE.len, FOOT, 5.03), linkEHoles, 0.18);
  for (const h of linkEHoles) {
    glazeGridWindow(linkE, h, 3, 3, {depth: 0.18, bar: 0.072, frameDepth: 0.054, muntin: 0.036, sill: true});
  }
  linkE.band(0, linkE.len, 4.48, 4.58, 0.055, GREY_BRICK);
  miteredCopingPath(b, [PE(12.60), PE(34.83)], 5.03, 5.15);

  // West courtyard wall ("no photo", `P(14.98, 34.83) -> P(14.95, 13.66)`, len = 21.17) + 0.51 m north return jut
  const linkW = new Front(b, P(14.98, 34.83), P(14.95, 13.66));
  const yardDoor = opening(9.80, 11.00, 0.02, 2.32);
  const linkWWins: Hole[] = [2.20, 5.40, 13.20, 16.40, 19.00].map(tc => opening(tc - 0.70, tc + 0.70, 1.68, 4.28));
  cutBrickWall(linkW, rect(0, linkW.len, FOOT, 5.03), [yardDoor, ...linkWWins], 0.20);

  // Simple recessed `blue` yard door with 5.6 cm proud white frame + threshold step
  linkW.box(9.72, 11.08, FOOT, 0.02, 0, 0.18, STONE);
  linkW.face(outline(yardDoor), [], -0.20, BLUE);
  solid(linkW, 9.80, 9.875, 0.02, 2.32, -0.20, -0.144, WHITE);
  solid(linkW, 10.925, 11.00, 0.02, 2.32, -0.20, -0.144, WHITE);
  solid(linkW, 9.875, 10.925, 2.245, 2.32, -0.20, -0.144, WHITE);
  for (const h of linkWWins) glazeGridWindow(linkW, h, 2, 3, {sill: true});

  const linkNorthJut = new Front(b, P(15.49, 34.83), P(15.33, 34.83)); // closes 0.16 m remaining beyond linkW's 0.35 m slab
  cutBrickWall(linkNorthJut, rect(0, linkNorthJut.len, FOOT, 5.03), [], 0.14);
  miteredCopingPath(b, [P(15.49, 34.83), P(14.98, 34.83), P(14.95, 13.66)], 5.03, 5.15);

  // Closed 5 cm-inset `slate` flat roof (`y = 4.72..4.90`, tucking 0.28 m under South & North upper walls at ends)
  insetRoofSlab(
    b,
    [PE(12.60), PE(34.83), P(14.98, 34.83), P(14.95, 12.60)],
    4.72,
    4.90,
    [0.05, -0.28, 0.05, -0.28],
  );
}

/**
 * 4 & 7. North Block east front (`PE(34.83) -> PE(45.30)`), south wall over Low Link (`v = 34.83`),
 * east yard cheek (`u = 15.49..15.50, v = 34.83..38.10`), and courtyard south classroom front (`v = 38.10..38.14`).
 */
function buildNorthBlockEastAndYard(b: BuildingTools) {
  // 4. North Block East Front (`PE(34.83) -> PE(45.30)`, len = 10.47, `t = v - 34.83`)
  const nbEast = new Front(b, PE(34.83), PE(45.30));
  const nbEastRing: P2[] = [
    [0, FOOT],
    [10.47, FOOT],
    [10.47, 15.06],
    [7.42, 15.06],
    [7.42, 14.72],
    [0, 14.72],
  ];
  const lowLeft = opening(1.19, 3.03, 0.52, 2.02);
  const lowRight = opening(4.59, 6.13, 0.52, 2.02);
  const pointedDoor: Hole = {t: 8.795, w: 1.95, y0: 0.02, y1: 3.12, rise: 1.55, pointed: true, seg: 12};
  const doorSlits: Hole[] = [8.38, 8.795, 9.21].map(tc => ({t: tc, w: 0.20, y0: 3.48, y1: 4.32}));
  const firstBigGrid = opening(1.35, 5.91, 5.82, 9.02);
  const stairMid = opening(8.35, 9.57, 5.82, 7.42);
  const stairTop = opening(8.35, 9.57, 10.45, 12.32);

  // Cut deeper 0.26 m reveals so the pointed Amsterdam School doorway sits deeply recessed
  cutBrickWall(
    nbEast,
    nbEastRing,
    [lowLeft, lowRight, pointedDoor, ...doorSlits, firstBigGrid, stairMid, stairTop],
    0.26,
  );

  glazeSplitCasementWindow(nbEast, lowLeft, 2, 3);
  glazeSplitCasementWindow(nbEast, lowRight, 2, 3);
  glazeClassroom3x3Of3(nbEast, firstBigGrid, 0.20);
  glazeSplitCasementWindow(nbEast, stairMid, 2, 3);
  glazeSplitCasementWindow(nbEast, stairTop, 2, 3);
  for (const s of doorSlits) {
    glazeGridWindow(nbEast, s, 1, 2, {depth: 0.18, bar: 0.038, frameDepth: 0.030, muntin: 0.030});
  }

  // Deep pointed-arch Amsterdam School doorway (`blue` double doors with >= 5.5 cm proud stiles & vertical grille bars)
  nbEast.surround(pointedDoor, GREY_BRICK, 0.17, 0.055);
  nbEast.box(7.74, 9.85, FOOT, 0.02, 0, 0.20, STONE);
  nbEast.face(outline(pointedDoor), [], -0.26, BLUE);
  solid(nbEast, 8.755, 8.835, 0.02, 3.05, -0.26, -0.202, DARK);
  for (const k of [-3, -2, -1, 1, 2, 3]) {
    const bt = 8.795 + k * 0.20;
    solid(nbEast, bt - 0.030, bt + 0.030, 0.92, 2.35, -0.26, -0.204, STONE);
  }

  // Carved `stone` animal relief block (`v = 38.05..38.88, y = 3.85..4.38`), house plaque, vent, pilasters & patterned brick
  nbEast.box(3.22, 4.05, 3.85, 4.38, 0, 0.065, STONE);
  solid(nbEast, 3.36, 3.88, 3.98, 4.24, 0.065, 0.125, STONE);
  solid(nbEast, 3.84, 3.98, 4.04, 4.20, 0.065, 0.135, STONE);
  nbEast.box(6.55, 7.12, 1.55, 1.98, 0, 0.055, STONE);
  nbEast.box(9.72, 9.96, 7.58, 7.82, 0, 0.055, DARK);

  // Corner pilasters, stepped Low Link corbels, patterned brick panels & rainwater pipes
  nbEast.box(-0.52, -0.24, 5.15, 5.38, 0, 0.055, BRICK);
  nbEast.box(-0.24, 0.00, 5.15, 5.58, 0, 0.055, BRICK);
  nbEast.box(0.00, 1.12, 5.15, 14.72, 0, 0.055, BRICK);
  nbEast.box(6.18, 7.42, 9.20, 14.72, 0, 0.055, BRICK);
  patternedBrickField(nbEast, 1.14, 6.16, 12.15, 14.64);
  patternedBrickField(nbEast, 7.46, 10.35, 13.02, 14.98);
  rainwaterPipe(nbEast, 0.22, 3.10, 5.45);
  rainwaterPipe(nbEast, 10.41, FOOT, 13.20);

  // Upper south wall of North Block over the Low Link (`P(15.84, 34.83) -> P(23.22, 34.83), y = 4.90..14.72`, butt-jointed)
  const nbOverLinkS = new Front(b, P(15.84, 34.83), P(23.22, 34.83));
  cutBrickWall(nbOverLinkS, rect(0, nbOverLinkS.len, 4.90, 14.72), [], 0.16);

  // 7a. Short west-facing courtyard cheek (`P(15.50, 38.10) -> P(15.49, 34.83)`, facing WEST `-u` into the yard!)
  const nbYardCheekW = new Front(b, P(15.50, 38.10), P(15.49, 34.83));
  const cheekWins: Hole[] = [
    opening(0.92, 2.12, 6.00, 7.80),
    opening(0.92, 2.12, 10.75, 12.40),
  ];
  cutBrickWall(nbYardCheekW, rect(0, nbYardCheekW.len, FOOT, 14.72), cheekWins, 0.18);
  for (const h of cheekWins) glazeGridWindow(nbYardCheekW, h, 2, 2, {sill: true});

  // 7b. North Block courtyard south front (`P(1.09, 38.14) -> P(15.50, 38.10)`, len = 14.41, butt-jointed at west corner)
  const nbYardS = new Front(b, P(1.09, 38.14), P(15.50, 38.10));
  const yardCols: [number, number][] = [
    [1.10, 5.50],
    [7.70, 12.10],
  ];
  const yardWins: Hole[] = yardCols.flatMap(([a, e]) => [
    opening(a, e, 1.00, 3.95),
    opening(a, e, 5.85, 8.85),
    opening(a, e, 10.60, 13.45),
  ]);
  cutBrickWall(nbYardS, rect(0, nbYardS.len, FOOT, 14.72), yardWins, 0.18);
  for (const h of yardWins) glazeGridWindow(nbYardS, h, 4, 3, {sill: true});
}

/**
 * 5. North-East Round Corner (`v = 45.30..49.53, u = 23.60..18.60`, top `y = 13.35`):
 * built from 9 straight curve segments around the 90-degree arc plus east and canal tangent lead-ins, with 3 low
 * ground-floor white windows, proud 2-facet `4x4`-pane tall window + `4x2`-pane upper window, and 16-window stepped top grid.
 */
function buildRoundCorner(b: BuildingTools) {
  const topY = 13.23;

  // East straight tangent lead-in (`PE(45.30) -> cornerPt(0)`, len = 1.78): Col 1 (1 top), Col 2 (2 top), Left ground Light 1
  const rcEast = new Front(b, PE(45.30), cornerPt(0));
  const eCol1 = opening(0.26, 0.78, 11.78, 12.24);
  const eCol2Mid = opening(1.00, 1.52, 11.08, 11.54);
  const eCol2Top = opening(1.00, 1.52, 11.78, 12.24);
  const eGroundL1 = opening(1.12, 1.62, 1.56, 2.42);
  cutBrickWall(rcEast, rect(0, rcEast.len, FOOT, topY), [eCol1, eCol2Mid, eCol2Top, eGroundL1], 0.16);
  for (const h of [eCol1, eCol2Mid, eCol2Top]) glazeGridWindow(rcEast, h, 1, 1, {depth: 0.16, bar: 0.08, frameDepth: 0.055});
  glazeGridWindow(rcEast, eGroundL1, 1, 1, {depth: 0.16, bar: 0.068, frameDepth: 0.050});
  rcEast.band(1.04, rcEast.len, 1.40, 1.54, 0.065, STONE);
  rcEast.surround(eGroundL1, WHITE, 0.055, 0.055);

  // 9 straight segments around the 90-degree curve (`0 -> 5 -> 23 -> 26 -> 38.7 -> 51.3 -> 64 -> 67 -> 85 -> 90`):
  // Segs 0,1,2 (`0..26°`) and 6,7,8 (`64..90°`) run full height `FOOT..13.23`;
  // Segs 3,4,5 (`26..64°`) run `FOOT..4.10` for the 3-pane middle ground window, leaving `y = 4.10..7.88` open behind
  // the 2-facet proud tall window (`26..45°` & `45..64°`), and resume as 2 upper facets (`26..45°` & `45..64°`) above `y = 7.88`.
  const lowerAngles = [0, 5, 23, 26, 38.7, 51.3, 64, 67, 85, 90] as const;

  for (let k = 0; k + 1 < lowerAngles.length; k++) {
    const a0 = lowerAngles[k];
    const a1 = lowerAngles[k + 1];
    const seg = new Front(b, cornerPt(a0), cornerPt(a1));
    const isMidThree = k >= 3 && k <= 5;
    const segTop = isMidThree ? 4.10 : topY;
    const holes: Hole[] = [];

    if (k === 1) {
      // `5..23°` (`len = 0.765`): Lights 2 & 3 of Left 3-light ground window + Col 3 (3 stacked top windows)
      const g23 = opening(0.13, seg.len - 0.13, 1.56, 2.42);
      const c3a = opening(0.13, seg.len - 0.13, 10.38, 10.84);
      const c3b = opening(0.13, seg.len - 0.13, 11.08, 11.54);
      const c3c = opening(0.13, seg.len - 0.13, 11.78, 12.24);
      holes.push(g23, c3a, c3b, c3c);
      cutBrickWall(seg, rect(0, seg.len, FOOT, segTop), holes, 0.16);
      glazeGridWindow(seg, g23, 2, 1, {depth: 0.10, bar: 0.10, frameDepth: 0.075, muntin: 0.070});
      for (const h of [c3a, c3b, c3c]) glazeGridWindow(seg, h, 1, 1, {depth: 0.16, bar: 0.08, frameDepth: 0.055});
    } else if (isMidThree) {
      // `26..38.7°`, `38.7..51.3°`, `51.3..64°` (`len ~ 0.54`): 3 lights of Middle ground window
      const gm = opening(0.06, seg.len - 0.06, 1.56, 2.42);
      cutBrickWall(seg, rect(0, seg.len, FOOT, segTop), [gm], 0.16);
      glazeGridWindow(seg, gm, 1, 1, {depth: 0.16, bar: 0.068, frameDepth: 0.050});
      seg.surround(gm, WHITE, 0.06, 0.055);
    } else if (k === 7) {
      // `67..85°` (`len = 0.765`): Lights 1 & 2 of Right 4-light ground window + Col 6 (3 stacked top windows)
      const g12 = opening(0.13, seg.len - 0.13, 1.56, 2.42);
      const c6a = opening(0.13, seg.len - 0.13, 10.38, 10.84);
      const c6b = opening(0.13, seg.len - 0.13, 11.08, 11.54);
      const c6c = opening(0.13, seg.len - 0.13, 11.78, 12.24);
      holes.push(g12, c6a, c6b, c6c);
      cutBrickWall(seg, rect(0, seg.len, FOOT, segTop), holes, 0.16);
      glazeGridWindow(seg, g12, 2, 1, {depth: 0.10, bar: 0.10, frameDepth: 0.075, muntin: 0.070});
      for (const h of [c6a, c6b, c6c]) glazeGridWindow(seg, h, 1, 1, {depth: 0.16, bar: 0.08, frameDepth: 0.055});
    } else {
      cutBrickWall(seg, rect(0, seg.len, FOOT, segTop), [], 0.14);
    }

    // Continuous ground-floor sill ledge around the entire curve (`y = 1.40..1.54`)
    seg.band(0, seg.len, 1.40, 1.54, 0.065, STONE);
  }

  // Two proud central facets (`26..45°` & `45..64°`, standing 0.10 m proud, `y = 4.10..7.80`) for the tall `2x4` (`4x4`) window,
  // with NO opaque back wall behind its glass (opening directly into the corner room), closed top/bottom/side cheeks.
  for (const [a0, a1, side] of [
    [26, 45, 0],
    [45, 64, 1],
  ] as const) {
    const bay = new Front(b, cornerPt(a0, 0.10), cornerPt(a1, 0.10));
    const tallHalf = opening(0.08, bay.len - 0.06, 4.22, 7.70);
    // Open-backed brick/white surround (`o = -0.14..0` rim only, NO solid backFace behind glass!)
    const ring = rect(0, bay.len, 4.10, 7.80);
    bay.wall(ring, [tallHalf], BRICK, 0, 0.14 + REVEAL_BEHIND_GLASS);
    bay.rim(ring, -0.14, 0, BRICK);
    glazeGridWindow(bay, tallHalf, 2, 4, {depth: 0.14, bar: 0.070, frameDepth: 0.052, muntin: 0.036});
    bay.surround(tallHalf, WHITE, 0.055, 0.055);
    // Corbelled brick & stone sill apron sealing `y = 3.99..4.11` onto the lower curved wall
    solid(bay, -0.02, bay.len + 0.02, 3.99, 4.11, -0.22, 0.06, STONE);
    if (side === 0) bay.box(0.02, 0.16, 3.73, 3.99, -0.10, 0.055, GREY_BRICK);
    if (side === 1) bay.box(bay.len - 0.16, bay.len - 0.02, 3.73, 3.99, -0.10, 0.055, GREY_BRICK);

    // Upper facet (`y = 7.88..13.23` at base radius): half of `2x2` (`4x2`) window + Col 4 / Col 5's 2 stacked top windows
    const upper = new Front(b, cornerPt(a0), cornerPt(a1));
    const midHalf = opening(0.09, upper.len - 0.07, 9.36, 10.80);
    const topLo = opening(0.14, upper.len - 0.14, 11.08, 11.54);
    const topHi = opening(0.14, upper.len - 0.14, 11.78, 12.24);
    cutBrickWall(upper, rect(0, upper.len, 7.88, topY), [midHalf, topLo, topHi], 0.16);
    glazeGridWindow(upper, midHalf, 2, 2, {depth: 0.16, bar: 0.066, frameDepth: 0.050, muntin: 0.034, sill: true});
    for (const h of [topLo, topHi]) glazeGridWindow(upper, h, 1, 1, {depth: 0.16, bar: 0.08, frameDepth: 0.055});
  }
  // Stone cap slab sealing `y = 7.80..7.88` between the proud tall window bay and the upper facets
  miteredCopingPath(b, [cornerPt(26, 0.10), cornerPt(45, 0.10), cornerPt(64, 0.10)], 7.80, 7.88, {
    back: -0.26,
    out: 0.05,
  });

  // Canal straight tangent lead-out (`cornerPt(90) -> P(18.60, 49.536)`, len = 2.57): Right ground Lights 3&4, Col 7 (2 top), Col 8 (1 top)
  const rcCanal = new Front(b, cornerPt(90), P(18.60, 49.536));
  const cGroundR34 = opening(0.14, 1.18, 1.56, 2.42);
  const cCol7Mid = opening(0.24, 0.76, 11.08, 11.54);
  const cCol7Top = opening(0.24, 0.76, 11.78, 12.24);
  const cCol8Top = opening(0.98, 1.50, 11.78, 12.24);
  cutBrickWall(rcCanal, rect(0, rcCanal.len, FOOT, topY), [cGroundR34, cCol7Mid, cCol7Top, cCol8Top], 0.16);
  glazeGridWindow(rcCanal, cGroundR34, 2, 1, {depth: 0.16, bar: 0.068, frameDepth: 0.050, muntin: 0.060});
  rcCanal.surround(cGroundR34, WHITE, 0.06, 0.055);
  rcCanal.band(0, 1.26, 1.40, 1.54, 0.065, STONE);
  for (const h of [cCol7Mid, cCol7Top, cCol8Top]) {
    glazeGridWindow(rcCanal, h, 1, 1, {depth: 0.16, bar: 0.08, frameDepth: 0.055});
  }
  rainwaterPipe(rcCanal, 2.45, FOOT, 13.18);

  // Continuous mitered `stone` coping (`y = 13.23..13.35`) around the Round Corner (`PE(45.30) .. P(18.60, 49.536)`)
  const upperCornerPath: P2[] = [
    PE(45.30),
    cornerPt(0),
    cornerPt(5),
    cornerPt(23),
    cornerPt(26),
    cornerPt(45),
    cornerPt(64),
    cornerPt(67),
    cornerPt(85),
    cornerPt(90),
    P(18.60, 49.536),
  ];
  miteredCopingPath(b, upperCornerPath, topY, 13.35);

  // Setback upper brick walls rising behind the `y = 13.11` Round Corner flat roof (`v = 45.30` and `u = 18.60`)
  const rcSetbackN = new Front(b, P(23.25, 45.30), P(18.60, 45.30));
  const rcSetbackNRing: P2[] = [
    [0, 13.11],
    [rcSetbackN.len, 13.11],
    [rcSetbackN.len, 14.82],
    [3.75, 14.82],
    [3.75, 15.06],
    [0, 15.06],
  ];
  cutBrickWall(rcSetbackN, rcSetbackNRing, [], 0.14);

  const rcSetbackE = new Front(b, P(18.60, 45.30), P(18.60, 49.186));
  cutBrickWall(rcSetbackE, rect(0, rcSetbackE.len, 13.11, 14.82), [], 0.14);

  // Closed 5 cm-inset `slate` flat roof over the Round Corner terrace (`y = 12.93..13.11`)
  const rcRoofOuter: P2[] = [...upperCornerPath, P(18.60, 45.30)];
  const rcInsets = rcRoofOuter.map((_, i) => (i >= upperCornerPath.length - 1 ? -0.28 : 0.05));
  insetRoofSlab(b, rcRoofOuter, 12.93, 13.11, rcInsets);
}

/**
 * 6 & 9c. Canal front on Uilenburgergracht (`P(18.60, 49.536) -> P(0.00, 49.58)`, len = 18.60)
 * and West party wall of North Block (`P(0.00, 49.58) -> P(0.74, 38.14)`, "no photo").
 */
function buildCanalFrontAndWestSide(b: BuildingTools) {
  // Canal front (`t = 18.60 - u`: East Stair Tower `0..2.95`, Central Wall `2.95..15.55`, West Stair Tower `15.55..18.60`)
  const canal = new Front(b, P(18.60, 49.536), P(0.00, 49.58));
  const cLen = canal.len;
  const canalRing: P2[] = [
    [0, FOOT],
    [cLen, FOOT],
    [cLen, 14.82],
    [15.55, 14.82],
    [15.55, 13.18],
    [2.95, 13.18],
    [2.95, 14.82],
    [0, 14.82],
  ];

  // East & West Stair Tower stacked `4x3` windows (`u = 16.90 -> t = 1.70`; `u = 1.55 -> t = 17.05`)
  const eastStairWins: Hole[] = [
    opening(1.12, 2.28, 1.38, 2.95),
    opening(1.12, 2.28, 5.65, 7.30),
    opening(1.12, 2.28, 10.30, 11.98),
  ];
  const westStairWins: Hole[] = [
    opening(16.47, 17.63, 1.38, 2.95),
    opening(16.47, 17.63, 5.65, 7.30),
    opening(16.47, 17.63, 10.30, 11.98),
  ];

  // Central Canal Wall (`t = 2.95..15.55`):
  // Row 1 (`y = 1.52..2.38`) & Row 2 (`y = 6.40..7.28`): 1 narrow (`w = 0.46`) + 8 wide (`w = 1.02`, pitch `1.28`) + 1 narrow (`w = 0.46`)
  const row12Spans: {t0: number; t1: number; cols: number}[] = [
    {t0: 3.44, t1: 3.90, cols: 1},
    ...Array.from({length: 8}, (_, k) => {
      const a = +(4.14 + k * 1.28).toFixed(3);
      return {t0: a, t1: +(a + 1.02).toFixed(3), cols: 2};
    }),
    {t0: 14.38, t1: 14.84, cols: 1},
  ];
  const row1Holes: Hole[] = row12Spans.map(s => opening(s.t0, s.t1, 1.52, 2.38));
  const row2Holes: Hole[] = row12Spans.map(s => opening(s.t0, s.t1, 6.40, 7.28));

  // Row 3 (`y = 11.48..12.08`): 10 equal 2-light horizontal windows (`w = 0.90`, pitch `1.18`, `t = 3.34..14.86`)
  const row3Holes: Hole[] = Array.from({length: 10}, (_, k) => {
    const a = +(3.34 + k * 1.18).toFixed(3);
    return opening(a, +(a + 0.90).toFixed(3), 11.48, 12.08);
  });

  cutBrickWall(
    canal,
    canalRing,
    [...eastStairWins, ...westStairWins, ...row1Holes, ...row2Holes, ...row3Holes],
    0.18,
  );

  for (const h of [...eastStairWins, ...westStairWins]) glazeSplitCasementWindow(canal, h, 2, 3);
  row1Holes.forEach((h, idx) =>
    glazeGridWindow(canal, h, row12Spans[idx].cols, 1, {depth: 0.16, bar: 0.066, frameDepth: 0.050, muntin: 0.056}),
  );
  row2Holes.forEach((h, idx) =>
    glazeGridWindow(canal, h, row12Spans[idx].cols, 1, {
      depth: 0.16,
      bar: 0.066,
      frameDepth: 0.050,
      muntin: 0.056,
      surround: true,
    }),
  );
  for (const h of row3Holes) {
    glazeGridWindow(canal, h, 2, 1, {depth: 0.16, bar: 0.060, frameDepth: 0.046, muntin: 0.052});
  }

  // Continuous ground-floor sill course (`y = 1.36..1.52`) and corbelled top sill course (`y = 11.34..11.48` + 11 bracket drops)
  canal.band(3.05, 15.45, 1.36, 1.44, 0.060, GREY_BRICK);
  canal.band(3.05, 15.45, 1.44, 1.52, 0.080, STONE);
  canal.band(3.05, 15.45, 11.34, 11.48, 0.075, GREY_BRICK);
  for (let k = 0; k <= 10; k++) {
    const bt = +(3.20 + k * 1.18).toFixed(3);
    canal.box(bt - 0.06, bt + 0.06, 11.06, 11.34, 0, 0.065, GREY_BRICK);
  }

  // Central carved polychrome stone relief (`t = 9.02..9.48, y = 3.82..4.72`), stair plaques, shoulders, friezes & pipes
  canal.box(9.02, 9.48, 3.82, 4.72, 0, 0.065, STONE);
  solid(canal, 9.14, 9.36, 3.94, 4.56, 0.065, 0.125, COPPER);
  solid(canal, 9.18, 9.32, 4.10, 4.44, 0.065, 0.135, BLUE);

  for (const tc of [1.70, 17.05]) {
    canal.box(tc - 0.21, tc + 0.21, 3.35, 3.82, 0, 0.055, STONE);
  }
  for (const tc of [2.95, 15.55]) {
    canal.box(tc - 0.14, tc + 0.14, 4.30, 5.05, 0, 0.065, STONE);
  }
  patternedBrickField(canal, 0.18, 2.77, 12.90, 14.72);
  patternedBrickField(canal, 15.73, cLen - 0.18, 12.90, 14.72);
  rainwaterPipe(canal, 3.07, FOOT, 13.12);
  rainwaterPipe(canal, 15.43, FOOT, 13.12);

  // Coping along the lower central canal wall (`y = 13.18..13.30`)
  const canalMidA = canal.at(2.95);
  const canalMidE = canal.at(15.55);
  miteredCopingPath(b, [canalMidA, canalMidE], 13.18, 13.30);

  // Setback upper brick walls around the `y = 13.06` central canal terrace (`v = 45.30`, `u = 15.65`, `u = 3.05`)
  const cSetbackN = new Front(b, P(15.65, 45.30), P(3.05, 45.30));
  cutBrickWall(cSetbackN, rect(0, cSetbackN.len, 13.06, 14.72), [], 0.14);
  const cSetbackW = new Front(b, P(15.65, 49.193), P(15.65, 45.30));
  cutBrickWall(cSetbackW, rect(0, cSetbackW.len, 13.06, 14.82), [], 0.14);
  const cSetbackE = new Front(b, P(3.05, 45.30), P(3.05, 49.223));
  cutBrickWall(cSetbackE, rect(0, cSetbackE.len, 13.06, 14.82), [], 0.14);

  // Closed 5 cm-inset `slate` flat roof over the lower central canal strip (`y = 12.88..13.06`)
  insetRoofSlab(
    b,
    [canalMidA, canalMidE, P(3.05, 45.30), P(15.65, 45.30)],
    12.88,
    13.06,
    [0.05, -0.28, -0.28, -0.28],
  );

  // 9c. West party wall of North Block ("no photo" — abuts tall canal neighbour: `P(0.00, 49.58) -> P(0.74, 38.14)`)
  const nbWest = new Front(b, P(0.00, 49.58), P(0.74, 38.14));
  const nbWestRing: P2[] = [
    [0.35, FOOT],
    [nbWest.len, FOOT],
    [nbWest.len, 14.72],
    [4.28, 14.72],
    [4.28, 14.82],
    [0.35, 14.82],
  ];
  cutBrickWall(nbWest, nbWestRing, [], 0.14);
}

/**
 * 10b. North Block high `slate` flat roof (`y = 14.42..14.60`), raised east-stair penthouse box (`y = 14.60..15.06`),
 * mitered stone copings around all high North Block walls, and rooftop chimney/ventilator curbs (`aerial-north-up.jpg`).
 */
function buildNorthBlockRoofsAndVents(b: BuildingTools) {
  // High North Block outer polygon (main rear block + east & west canal stair wings)
  const nbHighRing: P2[] = [
    P(0.74, 38.14),
    P(15.50, 38.10),
    P(15.49, 34.83),
    PE(34.83),
    PE(45.30),
    P(18.60, 45.30),
    P(18.60, 49.536),
    P(15.65, 49.543),
    P(15.65, 45.30),
    P(3.05, 45.30),
    P(3.05, 49.573),
    P(0.00, 49.58),
  ];
  insetRoofSlab(b, nbHighRing, 14.42, 14.60);

  // Raised `y = 15.20` east stair head walls on the roof (`u = 19.50..23.59, v = 42.25..45.30, y = 14.60..15.06`)
  const stairHeadW = new Front(b, P(19.50, 45.30), P(19.50, 42.25));
  cutBrickWall(stairHeadW, rect(0, stairHeadW.len, 14.60, 15.06), [], 0.14);
  const stairHeadS = new Front(b, P(19.50, 42.25), PE(42.25));
  cutBrickWall(stairHeadS, rect(0, stairHeadS.len, 14.60, 15.06), [], 0.14);
  miteredCopingPath(
    b,
    [P(19.50, 45.30), P(19.50, 42.25), PE(42.25), PE(45.30)],
    15.06,
    15.20,
    {closed: true, back: -0.36, out: 0.07},
  );

  // Mitered `stone` copings along the `y = 14.86` main high walls and `y = 14.96` canal stair wings
  miteredCopingPath(
    b,
    [P(15.65, 45.30), P(3.05, 45.30)],
    14.72,
    14.86,
  );
  miteredCopingPath(
    b,
    [P(0.277, 45.30), P(0.74, 38.14), P(15.50, 38.10), P(15.49, 34.83), PE(34.83), PE(42.25)],
    14.72,
    14.86,
  );
  miteredCopingPath(
    b,
    [P(19.50, 45.30), P(18.60, 45.30), P(18.60, 49.536), P(15.65, 49.543), P(15.65, 45.30)],
    14.82,
    14.96,
  );
  miteredCopingPath(
    b,
    [P(3.05, 45.30), P(3.05, 49.573), P(0.00, 49.58), P(0.277, 45.30)],
    14.82,
    14.96,
  );

  // Rooftop brick chimney/vent stack on North Block high roof (`aerial-north-up.jpg` & `rect/east-south-half-2023.jpg`)
  const nbChimney = new Front(b, P(17.40, 41.60), P(16.20, 41.60));
  solid(nbChimney, 0, 1.20, 14.60, 15.48, -1.10, 0, BRICK);
  solid(nbChimney, -0.06, 1.26, 15.48, 15.60, -1.16, 0.06, STONE);

  // Two small rooftop vent boxes seated on the `y = 13.11` Round Corner terrace (`aerial-north-up.jpg`)
  for (const [u, v] of [
    [20.40, 46.20],
    [22.10, 46.80],
  ] as const) {
    const vf = new Front(b, P(u + 0.30, v), P(u - 0.30, v));
    solid(vf, 0, 0.60, 13.11, 13.38, -0.55, 0, STONE);
    solid(vf, -0.04, 0.64, 13.38, 13.45, -0.59, 0.04, COPPER);
  }
}
