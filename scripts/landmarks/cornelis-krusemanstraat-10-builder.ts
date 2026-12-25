/**
 * De Kleine Nicolaas, Cornelis Krusemanstraat 10, Amsterdam-Zuid: yellow-brown brick school of 1922
 * in the Amsterdam School manner (BAG pand 0363100012102419).
 *
 * Plan frame `P(u, v)` (`cornelis-krusemanstraat-10-frame.ts`): `u` runs 0..28.01 m from WEST to EAST along
 * Cornelis Krusemanstraat; `v` runs 0..23.72 m from SOUTH (street front) to NORTH (rear garden).
 * Street level is `y = 0`; all grounded walls run down to `y = -0.48`.
 *
 * What was read per wall and roof, and from which photo:
 *
 * 1. School wing, south street wall (`v = 0.00, u = 12.55..28.01`, `len = 15.46 m`), read from
 *    `rect/south.jpg`, `rect/south-2022.jpg`, `photos/south.jpg` and `photos/south-far.jpg`:
 *    - Yellow-brown brick wall (`y = -0.48..11.84`) with overhanging copper/zinc coping (`y = 11.84..11.96`)
 *      and dark grey stone/clinker foot (`greyBrick`, `y = -0.48..0.72`, 5.5 cm proud).
 *    - Ground floor: continuous projecting dark grey sill course (`t = 1.72..14.52, y = 1.56..1.68`) under
 *      nine upright white multi-pane windows (`w = 0.96 m, y = 1.70..4.08`, placed at `t = 1.96..2.92`,
 *      `3.39..4.35`, `4.81..5.77`, `6.24..7.20`, `7.66..8.62`, `9.09..10.05`, `10.51..11.47`, `11.94..12.90`
 *      and `13.36..14.32`), each divided by two bold white transoms (`y = 2.45` and `3.32`) into three stacked
 *      2x2 casements (2 panes across x 6 panes up).
 *    - First floor: 6 cm proud upper brick field (`t = 1.44..14.45, y = 6.05..11.16`) capped by an 11 cm proud
 *      brick cornice band (`t = 1.38..14.51, y = 11.16..11.28`), holding two asymmetrically placed large white
 *      3-group classroom windows (`t = 1.98..6.68` and `t = 9.55..14.28`, `y = 6.26..9.32`) on projecting pale
 *      stone sills (`y = 6.14..6.26`). Each window has two bold vertical mullions and two bold transoms (`y = 7.12`
 *      and `8.20`): 4x3 panes per group in the middle and upper tiers, and 4x2 | 2x1 double casement | 4x2 in
 *      the bottom tier. Two small slotted dark air-vent grilles sit between them at `t = 7.22` and `8.84`
 *      (`y = 9.72..9.94`).
 *    - Two vertical grey rainwater pipes (`copper`) with collector hopper heads at `t = 0.76` and `t = 15.28`
 *      (`y = 0.00..9.76`).
 *
 * 2. School wing, west 1.50 m step-forward return (`u = 12.55, v = 1.50..0.35`), read from
 *    `photos/entrance.jpg`, `photos/corner.jpg` and `rect/entrance.jpg`:
 *    - Plain yellow-brown brick return (`y = -0.48..11.84`) with `greyBrick` foot (`y = -0.48..0.72`) and
 *      `copper` coping (`y = 11.84..11.96`).
 *
 * 3. School wing, roof terrace (`y = 10.00`), higher hall south terrace wall (`v = 4.40, u = 12.90..27.66`,
 *    `y = 10.00..14.04`), and sloping orange awning (`red`), read from `FACTS.md` and `aerial-north-up.jpg`
 *    (terrace wall openings: no photo):
 *    - Flat `slate` roof terrace at `y = 9.80..10.00` behind the `y = 11.84` street parapet.
 *    - Higher hall south wall (`v = 4.40`) kept simple ("no photo") with four low white 2x2 terrace windows
 *      (`y = 10.75..12.15`, stone sills, placed strictly below the awning).
 *    - Pair of sloping orange awnings (`red`, `u = 13.50..20.45` and `u = 20.55..27.50`) attached to the
 *      `v = 4.40` hall wall at `y = 13.20..13.30` and sloping down to `y = 12.42..12.52` at `v = 3.00`.
 *
 * 4. School wing, east party wall (`u = 28.01, v = 0.35..13.33`): no photo — touches neighbouring house;
 *    closed plain brick party wall (`y = 11.84` at street pier `v <= 0.70`, `y = 10.45` beside terrace
 *    `v = 0.70..4.40`, and `y = 14.04` sloping down to `13.38` under the hall roof `v = 4.40..13.33`) with
 *    `copper` coping.
 *
 * 5. School wing, higher hall west upper parapet wall (`u = 12.90, v = 13.68..4.40`): no photo (seen only in
 *    `aerial-north-up.jpg`) — plain brick rising from the entrance block roof (`y = 12.95`) to the sloping hall
 *    roof (`y = 13.38..14.04`) with `copper` coping.
 *
 * 6. School wing, higher hall north rear garden wall (`v = 13.68, u = 28.01..12.90`, `y = -0.48..13.38`):
 *    no photo — kept simple with `greyBrick` foot, `copper` coping, and two storeys of three white 2-group
 *    multi-pane windows with pale stone sills.
 *
 * 7. Entrance block, south front (`v = 1.50, u = 7.12..12.90`, plus lower south-west corner step
 *    `u = 6.73..7.12, v = 2.65..1.50, y = -0.48..5.05`), read from `rect/entrance.jpg`,
 *    `rect/entrance-2022.jpg`, `photos/entrance.jpg` and `photos/corner.jpg`:
 *    - Tower wall to `y = 13.78` with `copper` coping (`y = 13.78..13.90`) and `greyBrick` foot (`y = -0.48..0.72`).
 *    - Lower south-west corner pier (`u = 6.73..7.12, y = -0.48..5.05`) capped in `greyBrick` (`5.00..5.14`)
 *      with a small stepped square finial block (`y = 5.14..5.44`).
 *    - Ground-floor arched entrance shifted right to `u = 11.16` (`u = 10.42..11.90, y = 0.06..2.74`, round arch
 *      `rise = 0.74`): pale `stone` arch surround (`0.12 m` wide, 5.5 cm proud), `stone` threshold step, recessed
 *      brown wooden double doors (`bronze`) with upper 2x2 glazed lights (`glass`) and `copper` handles, and the
 *      curved-bottom white arched name board (`white`, `u = 9.96..12.36, y = 2.24..3.56`, 6 cm proud) above.
 *    - First-floor 6 cm proud brick panel (`u = 7.90..12.40, y = 5.84..8.26`, centred on tower axis `u = 10.15`)
 *      with 12 cm proud brick hood (`u = 7.62..12.55, y = 8.26..8.40`), framing two small white 2x3 casement
 *      windows (`u = 8.28..9.60` and `u = 10.70..12.02, y = 6.12..7.52`) on either side of a curved brick bulge
 *      (`u = 9.64..10.66, y = 6.10..7.50`) with `greyBrick` top and bottom caps and a small vertical fin.
 *    - Upper stepped brick border pilasters (`u = 7.50..12.75, y = 8.40..13.52`), round brick balcony centred at
 *      `u = 10.15` (`u = 9.32..10.98, y = 9.74..11.24`, projecting `0.78 m`, `greyBrick` soffit base, `brick`
 *      drum, `slate` floor, `copper` coping, short `copper` drainpipe on left `y = 8.95..9.85`), white solid
 *      balcony door (`u = 9.63..10.67, y = 10.10..12.03`), and projecting `stone` hoist beam (`y = 12.52..14.02`).
 *
 * 8. Entrance block, west notched wall (`u = 7.12, v = 5.26..1.85`) and north-west rounded turret corner
 *    (`u = 6.73, v = 7.66..5.26`), read from `rect/entrance-block-west.jpg`, `photos/west-far.jpg`,
 *    `photos/corner-far.jpg` and `photos/corner.jpg`:
 *    - North-west section (`u = 6.73, v = 7.66..5.65`, rising to `y = 13.78` with `copper` coping `13.90`)
 *      turns into `u = 7.12` via a quarter-round curved brick corner (`v = 5.65..5.26, r = 0.39 m`), and holds
 *      a white 2-group (4x4) multi-pane window (`v = 7.42..5.92, y = 5.90..7.82`) with `stone` sill.
 *    - Middle notched section (`u = 7.12, v = 5.26..1.85`, top `y = 13.08`, `copper` coping `13.18`): three open
 *      sky notches (`w = 0.22 m` at `v = 4.28, 3.31, 2.34`, dropping to `y = 12.96`) over vertical recessed brick
 *      channels (`y = 9.95..13.08`) between four proud brick ribs, and a horizontal row of three small square
 *      dark holes (`y = 7.30..7.52`) aligned below.
 *
 * 9. Entrance block, east upper terrace wall (`u = 12.90, v = 1.85..4.40`), east rear stub
 *    (`u = 12.90, v = 13.68..15.98`) and north rear garden wall (`v = 15.98, u = 12.55..9.00`):
 *    no photo — kept simple with `greyBrick` foot, `copper` coping, two small white 1x3 windows on the east stub
 *    and three stacked white 2x3 windows on the north wall; roof (`y = 12.95`) carries the 3x5 glazed skylight
 *    seen in `aerial-north-up.jpg`.
 *
 * 10. West block, west square-facing front (`u = 0.01, v = 15.98..7.66`, `len = 8.32 m`), read from
 *     `rect/west.jpg`, `rect/west-2022.jpg`, `photos/west.jpg`, `photos/west-far.jpg` and `photos/north-west.jpg`:
 *     - Brick wall (`y = -0.48..15.28`) with `copper` coping (`y = 15.28..15.40`) and `greyBrick` foot (`-0.48..0.72`).
 *     - Flanking 1.50 m wide stepped corner buttress piers (`0.14 m` proud up to `y = 11.24` with `greyBrick`
 *       caps `11.24..11.38`, stepping to `0.07 m` proud upper frame `y = 11.38..15.28` and spandrel `y >= 13.86`,
 *       with two small slotted dark air vents at `y = 13.52..13.72`).
 *     - Three stacked large white 3-group classroom windows (`t = 1.78..6.52, w = 4.74 m`) at `y = 0.96..3.92`
 *       (`greyBrick` + `stone` sill), `y = 5.54..8.44` (`stone` sill) and `y = 10.18..13.48` (`stone` sill), each
 *       with the signature 3-group grid (4x3 top, 4x3 middle, 4x2 | 2x1 casement | 4x2 bottom).
 *
 * 11. West block, south courtyard wall (`v = 7.66, u = 0.36..6.73`), read from `rect/west-block-south.jpg`,
 *     `photos/west-far.jpg`, `photos/corner-far.jpg` and `photos/corner.jpg`:
 *     - Windowless brick wall (`y = -0.48..15.28`) with `greyBrick` foot, central top parapet notch
 *       (`u = 3.22..4.18`, dropping to `y = 14.80`) over a wide `greyBrick` sill ledge (`u = 2.85..4.65,
 *       y = 14.52..14.66`), corner-wrapping lower buttress mass (`u <= 2.75`) and `greyBrick` band (`y = 11.24..11.38`),
 *       and a tall vertical projecting brick pilaster shaft (`u = 2.58..2.86, y = 5.05..12.15`) with thin `copper`
 *       conduit above.
 *
 * 12. West block, short north step return (`v = 15.98, u = 1.31..0.36`, read from `rect/west.jpg` and
 *     `photos/north-west.jpg`, carrying the full-height re-entrant corner `copper` drainpipe `y = 0.00..13.95`)
 *     and east upper parapet wall (`u = 6.73, v = 8.01..15.98, y = 12.95..15.28`: no photo).
 *
 * 13. North-west block, west front (`u = 1.31, v = 22.51..15.98`, `len = 6.53 m`, standing 1.30 m behind the
 *     `u = 0` plane so `rect/west.jpg` dimensions scale by `1.141`) and engaged NW curved corner chimney tower
 *     (`u = 1.36..2.85, v = 22.51..23.72, y = -0.48..19.00`), read from `rect/west.jpg`, `rect/west-2022.jpg`,
 *     `photos/north-west.jpg`, `photos/west-far.jpg`, `aerial-north-up.jpg` and `FACTS.md`:
 *     - Brick wall (`y = -0.48..16.08`, `copper` coping `16.08..16.20`) with five open top sky notches
 *       (`w = 0.22 m`, dropping to `y = 15.80`) above five vertical recessed channels (`y = 12.25..16.08`)
 *       between six proud upright brick ribs, and five small square dark holes (`y = 10.55..10.79`) aligned
 *       under the channels.
 *     - `greyBrick` foot (`-0.48..0.72`) and two large white 3-group classroom windows (`t = 0.96..5.48,
 *       w = 4.52 m`) at `y = 0.96..3.92` and `y = 5.54..8.44` with projecting sills.
 *     - Engaged round-fronted brick chimney shaft at the NW corner (`v = 22.80..23.72`, connected by a `0.29 m`
 *       neck at `y = 15.65`) rising to `y = 19.00` with a two-tier stepped and ribbed brick crown and top `dark`
 *       flue opening.
 *
 * 14. North-west block, north party wall (`v = 23.72, u = 9.00..2.85`: no photo, plain closed party wall),
 *     east garden wall (`u = 9.00, v = 15.98..23.37`: no photo, simple 3-storey white 2x3 windows with stone
 *     sills), south upper parapet (`v = 15.98, u = 1.66..8.65`: no photo), and SE roof chimney
 *     (`u = 8.20..8.95, v = 15.65..16.35`, rising to `y = 17.40`, read from `FACTS.md` and `aerial-north-up.jpg`).
 */
import type {BuildingTools} from './cultural-builders';
import {Bow, Front, opening, outline, rect, round, type Col, type Hole, type P2} from './masonry-front-kit';
import {P} from './cornelis-krusemanstraat-10-frame';
import {letters, slabWall, solid} from './shell-front-kit';

type P3 = [number, number, number];

const BRICK: Col = 'brick';
const GREY_BRICK: Col = 'greyBrick';
const WHITE: Col = 'white';
const STONE: Col = 'stone';
const BRONZE: Col = 'bronze';
const RED: Col = 'red';
const SLATE: Col = 'slate';
const COPPER: Col = 'copper';
const DARK: Col = 'dark';
const GLASS: Col = 'glass';

const FOOT = -0.48;

/** Openings are cut 6 mm deeper than their glass so frame and glass stay separate from the wall reveal. */
const REVEAL_BEHIND_GLASS = 0.006;

export function buildCornelisKrusemanstraat10(b: BuildingTools) {
  buildSchoolWing(b);
  buildEntranceBlock(b);
  buildWestBlock(b);
  buildNorthWestBlockAndChimneys(b);
}

/** Cut a 0.35 m inward brick wall slab (`o = -0.35..0`) with reveal depth 6 mm deeper than `glassDepth`. */
function cutBrickWall(f: Front, ring: P2[], holes: Hole[], glassDepth = 0.18) {
  slabWall(f, ring, holes, BRICK, glassDepth + REVEAL_BEHIND_GLASS);
}

/** Closed flat roof slab (`slate`) spanning `[u0..u1] x [v0..v1]` from `y0` to `y1`. */
function flatRoofBox(b: BuildingTools, u0: number, u1: number, v0: number, v1: number, y0: number, y1: number) {
  const f = new Front(b, P(u0, v0), P(u1, v0));
  solid(f, 0, u1 - u0, y0, y1, -(v1 - v0), 0, SLATE);
}

/** Overhanging metal coping (`copper`) capping a wall from `t0` to `t1`. */
function copperCoping(f: Front, t0: number, t1: number, y0: number, y1: number, back = -0.38, out = 0.065) {
  solid(f, t0, t1, y0, y1, back, out, COPPER);
}

/** Dark grey stone/clinker brick foot (`greyBrick`, `y = -0.48..0.72`, 5.5 cm proud of the wall). */
function greyFoot(f: Front, t0: number, t1: number) {
  f.band(t0, t1, FOOT, 0.72, 0.055, GREY_BRICK);
}

/** Four butt-jointed 6-sided horizontal collar bars in `(t, o)` around `[t0+rim..t1-rim, o0+rim..o1-rim]`. */
function horizontalCollar(
  f: Front,
  t0: number,
  t1: number,
  y0: number,
  y1: number,
  o0: number,
  o1: number,
  rim: number,
  c: Col,
) {
  solid(f, t0, t1, y0, y1, o1 - rim, o1, c);
  solid(f, t0, t1, y0, y1, o0, o0 + rim, c);
  solid(f, t0, t0 + rim, y0, y1, o0 + rim, o1 - rim, c);
  solid(f, t1 - rim, t1, y0, y1, o0 + rim, o1 - rim, c);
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

/** Butt-jointed 3 cm deep glazing bars inside a rectangular pane cell `[t0..t1, y0..y1]`, touching the glass at `-depth`. */
function addPaneGridBars(
  f: Front,
  t0: number,
  t1: number,
  y0: number,
  y1: number,
  cols: number,
  rows: number,
  depth: number,
  c: Col = WHITE,
  muntin = 0.034,
) {
  const barZ1 = -depth + 0.030;
  const rowCuts: number[] = [y0];
  for (let j = 1; j < rows; j++) {
    const y = y0 + ((y1 - y0) * j) / rows;
    solid(f, t0, t1, y - muntin / 2, y + muntin / 2, -depth, barZ1, c);
    rowCuts.push(y);
  }
  rowCuts.push(y1);

  if (cols > 1) {
    for (let j = 0; j < rows; j++) {
      const segY0 = j === 0 ? y0 : rowCuts[j] + muntin / 2;
      const segY1 = j === rows - 1 ? y1 : rowCuts[j + 1] - muntin / 2;
      for (let i = 1; i < cols; i++) {
        const t = t0 + ((t1 - t0) * i) / cols;
        solid(f, t - muntin / 2, t + muntin / 2, segY0, segY1, -depth, barZ1, c);
      }
    }
  }
}

/** Simple recessed multi-pane window with white frame shallower than wide, 3 cm glazing bars, and optional stone sill. */
function glazeGridWindow(
  f: Front,
  h: Hole,
  cols: number,
  rows: number,
  opts: {depth?: number; bar?: number; frameDepth?: number; sill?: boolean; sillBase?: number} = {},
) {
  const {depth = 0.18, bar = 0.072, frameDepth = 0.054, sill = false, sillBase = 0} = opts;
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  f.face(outline(h), [], -depth, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, bar, -depth, -depth + frameDepth, WHITE);
  addPaneGridBars(f, t0 + bar, t1 - bar, h.y0 + bar, h.y1 - bar, cols, rows, depth, WHITE);
  if (sill) {
    solid(f, t0 - 0.06, t1 + 0.06, h.y0 - 0.11, h.y0, sillBase, sillBase + 0.08, STONE);
  }
}

/** Two-casement window (bold central white mullion, each casement `colsPerSide x rows` panes). */
function glazeTwoGroupWindow(
  f: Front,
  h: Hole,
  colsPerSide: number,
  rows: number,
  opts: {depth?: number; sill?: boolean; sillBase?: number; transomRatio?: number} = {},
) {
  const {depth = 0.18, sill = false, sillBase = 0, transomRatio} = opts;
  const outer = 0.072;
  const postW = 0.088;
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  f.face(outline(h), [], -depth, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, outer, -depth, -depth + 0.054, WHITE);

  const inL = t0 + outer;
  const inR = t1 - outer;
  const inB = h.y0 + outer;
  const inT = h.y1 - outer;
  const mid = (inL + inR) / 2;
  solid(f, mid - postW / 2, mid + postW / 2, inB, inT, -depth, -depth + 0.052, WHITE);

  for (const [c0, c1] of [
    [inL, mid - postW / 2],
    [mid + postW / 2, inR],
  ] as const) {
    if (transomRatio) {
      const ty = inB + (inT - inB) * transomRatio;
      const th = 0.070;
      solid(f, c0, c1, ty - th / 2, ty + th / 2, -depth, -depth + 0.048, WHITE);
      const lowRows = Math.max(1, Math.round(rows * transomRatio));
      const hiRows = Math.max(1, rows - lowRows);
      addPaneGridBars(f, c0, c1, inB, ty - th / 2, colsPerSide, lowRows, depth, WHITE);
      addPaneGridBars(f, c0, c1, ty + th / 2, inT, colsPerSide, hiRows, depth, WHITE);
    } else {
      addPaneGridBars(f, c0, c1, inB, inT, colsPerSide, rows, depth, WHITE);
    }
  }

  if (sill) {
    solid(f, t0 - 0.06, t1 + 0.06, h.y0 - 0.11, h.y0, sillBase, sillBase + 0.08, STONE);
  }
}

/**
 * Signature large 3-group classroom window (`rect/south.jpg` & `rect/west.jpg`):
 * outer white frame, 2 bold vertical mullions and 2 bold horizontal transoms;
 * 4x3 panes per group in the middle and top tiers, and 4x2 | 2x1 double casement | 4x2 in the bottom tier.
 */
function glazeThreeGroupSchoolWindow(
  f: Front,
  h: Hole,
  opts: {depth?: number; sillBase?: number; clinkerSubSill?: boolean} = {},
) {
  const {depth = 0.18, sillBase = 0, clinkerSubSill = false} = opts;
  const outer = 0.080;
  const mullionW = 0.150;
  const transomH = 0.110;

  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  f.face(outline(h), [], -depth, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, outer, -depth, -depth + 0.058, WHITE);

  const inL = t0 + outer;
  const inR = t1 - outer;
  const inB = h.y0 + outer;
  const inT = h.y1 - outer;
  const bayW = (inR - inL - 2 * mullionW) / 3;
  const innerH = inT - inB;
  const tr1 = inB + innerH * 0.285;
  const tr2 = inB + innerH * 0.642;

  for (const i of [1, 2]) {
    const m0 = inL + bayW * i + mullionW * (i - 1);
    solid(f, m0, m0 + mullionW, inB, inT, -depth, -depth + 0.054, WHITE);
  }

  for (let bIdx = 0; bIdx < 3; bIdx++) {
    const c0 = inL + bIdx * (bayW + mullionW);
    const c1 = c0 + bayW;
    solid(f, c0, c1, tr1 - transomH / 2, tr1 + transomH / 2, -depth, -depth + 0.050, WHITE);
    solid(f, c0, c1, tr2 - transomH / 2, tr2 + transomH / 2, -depth, -depth + 0.050, WHITE);

    // Middle tier (4x3) and upper hopper tier (4x3)
    addPaneGridBars(f, c0, c1, tr1 + transomH / 2, tr2 - transomH / 2, 4, 3, depth, WHITE);
    addPaneGridBars(f, c0, c1, tr2 + transomH / 2, inT, 4, 3, depth, WHITE);

    // Bottom tier: 4x2 on outer bays, 2x1 openable double casement in central bay
    const botTop = tr1 - transomH / 2;
    if (bIdx === 1) {
      const sash = 0.048;
      const stile = 0.058;
      closedFrameRect(f, c0, c1, inB, botTop, sash, -depth, -depth + 0.036, WHITE);
      const mid = (c0 + c1) / 2;
      solid(f, mid - stile / 2, mid + stile / 2, inB + sash, botTop - sash, -depth, -depth + 0.036, WHITE);
    } else {
      addPaneGridBars(f, c0, c1, inB, botTop, 4, 2, depth, WHITE);
    }
  }

  // Projecting stone sill (plus sloped dark grey brick sub-sill on ground-floor west windows)
  solid(f, t0 - 0.08, t1 + 0.08, h.y0 - 0.12, h.y0, sillBase, sillBase + 0.09, STONE);
  if (clinkerSubSill) {
    solid(f, t0 - 0.10, t1 + 0.10, h.y0 - 0.24, h.y0 - 0.12, sillBase, sillBase + 0.07, GREY_BRICK);
  }
}

/** Ground-floor upright street window on the school wing (`0.96 x 2.38 m`, 3 stacked 2x2 casements). */
function glazeUprightStreetWindow(f: Front, h: Hole, depth = 0.18) {
  const outer = 0.070;
  const transomH = 0.072;
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  f.face(outline(h), [], -depth, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, outer, -depth, -depth + 0.052, WHITE);

  const inL = t0 + outer;
  const inR = t1 - outer;
  const inB = h.y0 + outer;
  const inT = h.y1 - outer;
  const tr1 = 2.45;
  const tr2 = 3.32;

  solid(f, inL, inR, tr1 - transomH / 2, tr1 + transomH / 2, -depth, -depth + 0.048, WHITE);
  solid(f, inL, inR, tr2 - transomH / 2, tr2 + transomH / 2, -depth, -depth + 0.048, WHITE);

  addPaneGridBars(f, inL, inR, inB, tr1 - transomH / 2, 2, 2, depth, WHITE);
  addPaneGridBars(f, inL, inR, tr1 + transomH / 2, tr2 - transomH / 2, 2, 2, depth, WHITE);
  addPaneGridBars(f, inL, inR, tr2 + transomH / 2, inT, 2, 2, depth, WHITE);
}

/** Vertical grey rainwater pipe (`copper`) with wall brackets and optional collector hopper box at the top. */
function rainwaterPipe(f: Front, t: number, y0: number, y1: number, hopper = false, o = 0.068) {
  const r = 0.044;
  f.column(t, o, y0, y1, r, COPPER, 8);
  const steps = Math.max(2, Math.round((y1 - y0) / 2.1));
  for (let i = 0; i <= steps; i++) {
    const y = y0 + 0.30 + ((y1 - y0 - 0.60) * i) / steps;
    solid(f, t - 0.032, t + 0.032, y - 0.02, y + 0.02, 0, o + r + 0.008, COPPER);
  }
  if (hopper) {
    solid(f, t - 0.13, t + 0.13, y1, y1 + 0.28, 0, o + 0.11, COPPER);
  }
}

/** Closed curved wall on a `Bow` (`Bow.box` plus the inward-facing inner curved face at `o0`). */
function closedBowWall(bow: Bow, s0: number, s1: number, y0: number, y1: number, o0: number, o1: number, c: Col) {
  bow.box(s0, s1, y0, y1, o0, o1, c);
  const n = Math.max(4, Math.ceil((s1 - s0) / bow.r / 0.17));
  const tris: P3[] = [];
  for (let i = 0; i < n; i++) {
    const a = s0 + ((s1 - s0) * i) / n;
    const e = s0 + ((s1 - s0) * (i + 1)) / n;
    const p00 = bow.p(a, y0, o0);
    const p10 = bow.p(e, y0, o0);
    const p11 = bow.p(e, y1, o0);
    const p01 = bow.p(a, y1, o0);
    tris.push(p00, p01, p11, p00, p11, p10);
  }
  bow.F.tris(tris, c);
}

/** Build a parapet outline `[t0..t1, y0..yTop]` with rectangular sky notches cut down to `yNotch`. */
function notchedWallRing(t0: number, t1: number, y0: number, yTop: number, notchCentres: number[], notchW: number, yNotch: number): P2[] {
  const pts: P2[] = [
    [t0, y0],
    [t1, y0],
    [t1, yTop],
  ];
  const sorted = [...notchCentres].sort((a, b) => b - a);
  for (const tc of sorted) {
    const r = tc + notchW / 2;
    const l = tc - notchW / 2;
    pts.push([r, yTop], [r, yNotch], [l, yNotch], [l, yTop]);
  }
  pts.push([t0, yTop]);
  return pts;
}

/** Add `copper` copings on all merlons and notch sills of a notched parapet wall. */
function notchedWallCoping(
  f: Front,
  t0: number,
  t1: number,
  yTop: number,
  notchCentres: number[],
  notchW: number,
  yNotch: number,
  copingH = 0.11,
  out = 0.065,
) {
  const sorted = [...notchCentres].sort((a, b) => a - b);
  let cur = t0;
  for (const tc of sorted) {
    const l = tc - notchW / 2;
    const r = tc + notchW / 2;
    if (l > cur + 0.01) copperCoping(f, cur, l, yTop, yTop + copingH, -0.38, out);
    copperCoping(f, l, r, yNotch, yNotch + 0.08);
    cur = r;
  }
  if (t1 > cur + 0.01) copperCoping(f, cur, t1, yTop, yTop + copingH, -0.38, out);
}

/**
 * Walls 1-6. School wing (`u = 12.55..28.01, v = 0.00..13.68`):
 * two-storey south street parapet, sunken `y = 10.00` terrace, orange awnings, and sloping higher hall (`y = 14.04 -> 13.38`).
 */
function buildSchoolWing(b: BuildingTools) {
  // 1. South street front (v = 0.00, u = 12.55..28.01, len = 15.46, t = u - 12.55)
  const south = new Front(b, P(12.55, 0.00), P(28.01, 0.00));
  const groundStarts = [1.96, 3.39, 4.81, 6.24, 7.66, 9.09, 10.51, 11.94, 13.36];
  const groundWins: Hole[] = groundStarts.map(a => opening(a, +(a + 0.96).toFixed(3), 1.70, 4.08));
  const upperLeftWin = opening(1.98, 6.68, 6.26, 9.32);
  const upperRightWin = opening(9.55, 14.28, 6.26, 9.32);
  const ventHoles: Hole[] = [7.22, 8.84].map(tc => ({t: tc, w: 0.28, y0: 9.72, y1: 9.94}));
  const allSouthHoles = [...groundWins, upperLeftWin, upperRightWin, ...ventHoles];

  cutBrickWall(south, rect(0, 15.46, FOOT, 11.84), allSouthHoles, 0.18);
  greyFoot(south, -0.055, 15.46);
  south.band(1.72, 14.52, 1.56, 1.68, 0.07, GREY_BRICK);

  for (const h of groundWins) glazeUprightStreetWindow(south, h, 0.18);

  // 6 cm proud upper brick field + 11 cm proud cornice band
  const upperFieldHoles = [upperLeftWin, upperRightWin, ...ventHoles].map(h => outline(h));
  south.slab(rect(1.44, 14.45, 6.05, 11.16), 0, 0.06, BRICK, upperFieldHoles);
  south.box(1.38, 14.51, 11.16, 11.28, 0, 0.11, BRICK);

  glazeThreeGroupSchoolWindow(south, upperLeftWin, {depth: 0.18, sillBase: 0.06});
  glazeThreeGroupSchoolWindow(south, upperRightWin, {depth: 0.18, sillBase: 0.06});
  for (const vh of ventHoles) south.face(outline(vh), [], -0.18, DARK);

  rainwaterPipe(south, 0.76, 0.00, 9.48, true);
  rainwaterPipe(south, 15.28, 0.00, 9.50, true);
  copperCoping(south, -0.065, 15.46, 11.84, 11.96);

  // 2. West 1.50 m step-forward return (u = 12.55, v = 1.50..0.35, len = 1.15, butt-jointed to south's 0.35 m slab)
  const westRet = new Front(b, P(12.55, 1.50), P(12.55, 0.35));
  cutBrickWall(westRet, rect(0, 1.15, FOOT, 11.84), [], 0.16);
  greyFoot(westRet, 0, 1.50);
  copperCoping(westRet, 0, 1.12, 11.84, 11.96);

  // 3. Roof terrace (`y = 9.80..10.00`), higher hall south terrace wall (`v = 4.40`), and pair of sloping orange awnings (`red`)
  flatRoofBox(b, 12.90, 27.66, 0.35, 1.50, 9.80, 10.00);
  flatRoofBox(b, 12.85, 27.66, 1.50, 4.45, 9.80, 10.00);

  const hallS = new Front(b, P(12.90, 4.40), P(27.66, 4.40)); // len = 14.76
  const terraceWins: Hole[] = [2.25, 5.65, 9.05, 12.45].map(tc => ({t: tc, w: 1.50, y0: 10.75, y1: 12.15}));
  cutBrickWall(hallS, rect(0, 14.76, 10.00, 13.81), terraceWins, 0.16);
  for (const h of terraceWins) glazeGridWindow(hallS, h, 2, 2, {depth: 0.16, sill: true});
  // Outer 5 cm brick fascia closing wall top up to roof top (y = 13.81..14.04) + copper coping
  solid(hallS, 0, 14.76, 13.81, 14.04, -0.05, 0, BRICK);
  copperCoping(hallS, 0, 15.11, 14.04, 14.13, -0.14, 0.065);

  // Two side-by-side sloping orange awnings (`red`, v = 4.40 out to v = 3.00, y = 13.30 down to 12.44)
  const awningProfile: P2[] = [
    [0.00, 13.20],
    [1.40, 12.42],
    [1.40, 12.52],
    [0.00, 13.30],
  ];
  hallS.run(awningProfile, 0.60, 7.55, RED, true);
  hallS.run(awningProfile, 7.65, 14.60, RED, true);

  // 4. East party wall (u = 28.01, v = 0.35..13.33, len = 12.98, t = v - 0.35; touches neighbour house)
  const eastParty = new Front(b, P(28.01, 0.35), P(28.01, 13.33));
  const hallRoofBot = (v: number) => 13.84 - (0.66 * (v - 4.40)) / 9.28;
  const hallRoofTop = (v: number) => 14.04 - (0.66 * (v - 4.40)) / 9.28;
  const eastRing: P2[] = [
    [0, FOOT],
    [12.98, FOOT],
    [12.98, hallRoofBot(13.33)],
    [4.05, 13.81],
    [4.05, 10.45],
    [0.35, 10.45],
    [0.35, 11.84],
    [0, 11.84],
  ];
  cutBrickWall(eastParty, eastRing, [], 0.16);
  copperCoping(eastParty, 0.03, 0.35, 11.84, 11.96);
  copperCoping(eastParty, 0.35, 4.05, 10.45, 10.55);
  // Sloping outer 5 cm brick fascia & copper coping along east hall roof edge (v = 4.40..13.68)
  eastParty.slab(
    [
      [4.05, 13.81],
      [13.33, hallRoofBot(13.68)],
      [13.33, hallRoofTop(13.68)],
      [4.05, hallRoofTop(4.40)],
    ],
    -0.05,
    0,
    BRICK,
  );
  eastParty.slab(
    [
      [4.05, hallRoofTop(4.40)],
      [13.33, hallRoofTop(13.68)],
      [13.33, hallRoofTop(13.68) + 0.09],
      [4.05, hallRoofTop(4.40) + 0.09],
    ],
    -0.14,
    0.06,
    COPPER,
  );

  // 5. Higher hall west upper wall above entrance block roof (u = 12.90, v = 13.33..4.75, len = 8.58, t = 13.33 - v)
  const hallW = new Front(b, P(12.90, 13.33), P(12.90, 4.75));
  const hallWRing: P2[] = [
    [0, 12.95],
    [8.58, 12.95],
    [8.58, hallRoofBot(4.75)],
    [0, hallRoofBot(13.33)],
  ];
  cutBrickWall(hallW, hallWRing, [], 0.16);
  hallW.slab(
    [
      [-0.35, hallRoofBot(13.68)],
      [8.93, 13.81],
      [8.93, hallRoofTop(4.40)],
      [-0.35, hallRoofTop(13.68)],
    ],
    -0.05,
    0,
    BRICK,
  );
  hallW.slab(
    [
      [-0.35, hallRoofTop(13.68)],
      [8.93, hallRoofTop(4.40)],
      [8.93, hallRoofTop(4.40) + 0.09],
      [-0.35, hallRoofTop(13.68) + 0.09],
    ],
    -0.14,
    0.065,
    COPPER,
  );

  // 6. Higher hall north rear garden wall ("no photo", v = 13.68, u = 28.01..12.90, len = 15.11, t = 28.01 - u)
  const hallN = new Front(b, P(28.01, 13.68), P(12.90, 13.68));
  const rearCols = [2.75, 7.55, 12.35];
  const hallNWins: Hole[] = rearCols.flatMap(tc => [
    {t: tc, w: 2.30, y0: 1.70, y1: 4.10},
    {t: tc, w: 2.30, y0: 6.26, y1: 9.16},
  ]);
  cutBrickWall(hallN, rect(0, 15.11, FOOT, 13.18), hallNWins, 0.18);
  greyFoot(hallN, 0, 15.11);
  for (const h of hallNWins) glazeTwoGroupWindow(hallN, h, 2, 3, {depth: 0.18, sill: true, transomRatio: 0.66});
  solid(hallN, 0, 15.11, 13.18, 13.38, -0.05, 0, BRICK);
  copperCoping(hallN, -0.06, 15.11, 13.38, 13.47, -0.14, 0.065);

  // Sloping `slate` roof slab over the higher hall, ending exactly 5 cm inside all four outer hall wall faces
  const hallRoofFront = new Front(b, P(12.90, 4.40), P(28.01, 4.40)); // len = 15.11, o = -(v - 4.40)
  const hallRoofProfile: P2[] = [
    [-0.05, hallRoofTop(4.45)],
    [-9.23, hallRoofTop(13.63)],
    [-9.23, hallRoofBot(13.63)],
    [-0.05, hallRoofBot(4.45)],
  ];
  hallRoofFront.run(hallRoofProfile, 0.05, 15.06, SLATE, true);

  // Four narrow rooftop vent/skylight curbs seated flush on the sloping hall roof (`aerial-north-up.jpg`)
  for (const uc of [16.25, 17.45, 22.85, 24.05]) {
    const t = uc - 12.90;
    const o0 = -(5.75 - 4.40);
    const o1 = -(7.15 - 4.40);
    const y0 = hallRoofTop(5.75);
    const y1 = hallRoofTop(7.15);
    hallRoofFront.run(
      [
        [o0, y0 + 0.18],
        [o1, y1 + 0.18],
        [o1, y1],
        [o0, y0],
      ],
      t - 0.18,
      t + 0.18,
      STONE,
      true,
    );
    hallRoofFront.run(
      [
        [o0 + 0.03, y0 + 0.24],
        [o1 - 0.03, y1 + 0.24],
        [o1 - 0.03, y1 + 0.18],
        [o0 + 0.03, y0 + 0.18],
      ],
      t - 0.21,
      t + 0.21,
      COPPER,
      true,
    );
  }
}

/**
 * Walls 7-9. Entrance block (`u = 6.73/7.12..12.90, v = 1.50..15.98`):
 * arched double wooden entrance door, white arched name board, brick bulge between two small windows,
 * round brick balcony with high white door and hoist beam, NW rounded turret corner, and notched west wall.
 */
function buildEntranceBlock(b: BuildingTools) {
  // 7. South front of entrance tower (v = 1.50, u = 7.12..12.90, len = 5.78, t = u - 7.12)
  const entS = new Front(b, P(7.12, 1.50), P(12.90, 1.50));
  const doorHole: Hole = {...round(4.04, 1.48, 0.06, 2.74), seg: 14}; // u = 10.42..11.90, centre u = 11.16
  const smallLeftWin = opening(1.16, 2.48, 6.12, 7.52); // u = 8.28..9.60
  const smallRightWin = opening(3.58, 4.90, 6.12, 7.52); // u = 10.70..12.02
  const balcDoorHole = opening(2.51, 3.55, 10.10, 12.03); // u = 9.63..10.67, centre u = 10.15

  const entSRing: P2[] = [
    [0, FOOT],
    [5.43, FOOT],
    [5.43, 11.84],
    [5.78, 11.84],
    [5.78, 13.78],
    [0, 13.78],
  ];
  cutBrickWall(entS, entSRing, [doorHole, smallLeftWin, smallRightWin, balcDoorHole], 0.24);
  greyFoot(entS, 0, 3.18);
  greyFoot(entS, 4.90, 5.43);

  // Arched wooden double door (`bronze` with upper 2x2 `glass` lights), stone threshold, and pale `stone` arch surround
  entS.box(3.18, 4.90, FOOT, 0.06, 0, 0.16, STONE);
  entS.surround(doorHole, STONE, 0.12, 0.055);
  buildArchedWoodenDoubleDoor(entS, doorHole);

  // Curved-bottom white arched name board ("de kleine Nicolaas", u = 9.96..12.36, y = 2.24..3.56, 6 cm proud)
  buildArchedWhiteNameBoard(entS, 4.04, 2.00);

  // First-floor 6 cm proud brick panel (u = 7.90..12.40, t = 0.78..5.28, y = 5.84..8.26) + 12 cm proud brick hood
  entS.slab(rect(0.78, 5.28, 5.84, 8.26), 0, 0.06, BRICK, [outline(smallLeftWin), outline(smallRightWin)]);
  entS.box(0.50, 5.43, 8.26, 8.40, 0, 0.12, BRICK);
  glazeTwoGroupWindow(entS, smallLeftWin, 1, 3, {depth: 0.18});
  glazeTwoGroupWindow(entS, smallRightWin, 1, 3, {depth: 0.18});

  // Curved central brick bulge between the two small windows (t = 2.52..3.54, centre t = 3.03 / u = 10.15)
  const bulgeBow = new Bow(entS, 2.52, 3.54, 0.15, 0.06);
  bulgeBow.plate(6.10, 0, false, GREY_BRICK);
  bulgeBow.plate(7.50, 0, true, GREY_BRICK);
  bulgeBow.sheet(0, bulgeBow.len, 6.10, 7.50, 0, BRICK);
  closedBowWall(bulgeBow, 0, bulgeBow.len, 5.98, 6.10, -0.05, 0.055, GREY_BRICK);
  closedBowWall(bulgeBow, 0, bulgeBow.len, 7.50, 7.62, -0.05, 0.055, GREY_BRICK);
  entS.box(2.98, 3.08, 7.62, 7.82, 0.06, 0.18, GREY_BRICK);

  // Upper stepped Amsterdam School brick border pilasters framing the balcony panel (y = 8.40..13.52)
  entS.box(0.38, 0.64, 8.40, 13.34, 0, 0.06, BRICK);
  entS.box(5.36, 5.62, 8.40, 13.34, 0, 0.06, BRICK);
  entS.box(0.64, 5.36, 13.34, 13.52, 0, 0.06, BRICK);

  // Round brick balcony (centre t = 3.03 / u = 10.15, t = 2.20..3.86, projecting 0.78 m) + left drainpipe
  buildRoundBrickBalcony(entS, 2.20, 3.86);
  rainwaterPipe(entS, 2.14, 8.95, 9.82, false, 0.055);

  // High white solid balcony door (`white` frame + recessed `stone` painted door leaf) & projecting `stone` hoist beam
  entS.face(outline(balcDoorHole), [], -0.18, STONE);
  closedFrameRect(entS, 2.51, 3.55, 10.10, 12.03, 0.075, -0.18, -0.12, WHITE);
  solid(entS, 2.93, 3.13, 12.52, 13.78, 0, 0.16, STONE);
  solid(entS, 2.92, 3.14, 13.78, 14.02, -0.28, 0.72, STONE);

  copperCoping(entS, -0.065, 5.84, 13.78, 13.90);

  // Lower SW corner step block (u = 6.73..7.12, v = 2.65..1.50, y = -0.48..5.05) + greyBrick cap & square finial
  const swStep = new Front(b, P(6.73, 1.50), P(7.12, 1.50)); // len = 0.39
  solid(swStep, 0, 0.39, FOOT, 5.00, -1.15, 0, BRICK);
  greyFoot(swStep, -0.055, 0.39);
  solid(swStep, -0.055, 0, FOOT, 0.72, -1.15, 0, GREY_BRICK);
  solid(swStep, -0.06, 0.39, 5.00, 5.14, -1.20, 0.06, GREY_BRICK);
  solid(swStep, 0.05, 0.39, 5.14, 5.36, -0.36, 0.02, BRICK);
  solid(swStep, 0.03, 0.39, 5.36, 5.45, -0.38, 0.04, GREY_BRICK);

  // 8a. Entrance block west notched middle wall (u = 7.12, v = 5.26..1.85, len = 3.41, t = 5.26 - v)
  const entW = new Front(b, P(7.12, 5.26), P(7.12, 1.85));
  const wNotches = [0.98, 1.95, 2.92]; // v = 4.28, 3.31, 2.34
  const wDarkHoles: Hole[] = wNotches.map(tc => ({t: tc, w: 0.22, y0: 7.30, y1: 7.52}));
  const entWRing: P2[] = [
    [0, FOOT],
    [2.61, FOOT],
    [2.61, 5.05],
    [3.41, 5.05],
    [3.41, 13.08],
    ...notchedWallRing(0, 3.41, FOOT, 13.08, wNotches, 0.22, 12.96).slice(3),
  ];
  cutBrickWall(entW, entWRing, wDarkHoles, 0.18);
  greyFoot(entW, 0.055, 2.61);
  for (const h of wDarkHoles) entW.face(outline(h), [], -0.18, DARK);

  // Four vertical projecting brick ribs between the 3 notches (`y = 9.95..13.08`)
  for (const [r0, r1] of [
    [0.04, 0.87],
    [1.09, 1.84],
    [2.06, 2.81],
    [3.03, 3.38],
  ] as const) {
    entW.box(r0, r1, 9.95, 13.08, 0, 0.12, BRICK);
  }
  notchedWallCoping(entW, 0, 3.38, 13.08, wNotches, 0.22, 12.96, 0.10, 0.16);

  // 8b. Entrance block NW turret west wall (u = 6.73, v = 7.66..5.65, len = 2.01) & quarter-round corner (v = 5.65..5.26)
  const turretW = new Front(b, P(6.73, 7.66), P(6.73, 5.65));
  const turretWin = opening(0.24, 1.74, 5.90, 7.82); // v = 7.42..5.92
  cutBrickWall(turretW, rect(0, 2.01, FOOT, 13.78), [turretWin], 0.18);
  greyFoot(turretW, 0, 2.01);
  glazeTwoGroupWindow(turretW, turretWin, 2, 4, {depth: 0.18, sill: true, transomRatio: 0.5});
  turretW.band(0, 2.01, 8.14, 8.26, 0.06, BRICK);
  copperCoping(turretW, 0, 2.01, 13.78, 13.90);

  buildQuarterRoundTurretCorner(b);

  // 9a. Entrance block east upper wall above school wing terrace ("no photo", u = 12.90, v = 1.50..4.40)
  const entEastHi = new Front(b, P(12.90, 1.50), P(12.90, 4.40));
  const entEastHiRing: P2[] = [
    [0, 10.00],
    [2.90, 10.00],
    [2.90, 13.78],
    [0.35, 13.78],
    [0.35, 11.84],
    [0, 11.84],
  ];
  cutBrickWall(entEastHi, entEastHiRing, [], 0.16);
  copperCoping(entEastHi, 0.38, 2.90, 13.78, 13.90);

  // 9b. Entrance block east rear garden stub ("no photo", u = 12.90, v = 13.68..15.98, len = 2.30)
  const entEastRear = new Front(b, P(12.90, 13.68), P(12.90, 15.98));
  const stubWins: Hole[] = [
    {t: 1.15, w: 0.86, y0: 1.70, y1: 3.50},
    {t: 1.15, w: 0.86, y0: 5.80, y1: 7.60},
  ];
  cutBrickWall(entEastRear, rect(0, 2.30, FOOT, 13.08), stubWins, 0.18);
  greyFoot(entEastRear, 0, 2.30);
  for (const h of stubWins) glazeGridWindow(entEastRear, h, 1, 3, {depth: 0.18, sill: true});
  copperCoping(entEastRear, 0.03, 2.36, 13.08, 13.18);

  // 9c. Entrance block north rear garden wall ("no photo", v = 15.98, u = 12.55..9.00, len = 3.55)
  const entN = new Front(b, P(12.55, 15.98), P(9.00, 15.98));
  const entNWins: Hole[] = [1.70, 5.50, 9.30].map(y0 => ({t: 1.78, w: 1.48, y0, y1: y0 + 1.90}));
  cutBrickWall(entN, rect(0, 3.55, FOOT, 13.08), entNWins, 0.18);
  greyFoot(entN, -0.35, 3.55);
  for (const h of entNWins) glazeTwoGroupWindow(entN, h, 1, 3, {depth: 0.18, sill: true});
  copperCoping(entN, 0, 3.55, 13.08, 13.18);

  // Flat `slate` roof over entrance block (`y = 12.75..12.95`), sealing every wall & step-up joint + 3x5 glazed skylight
  flatRoofBox(b, 7.47, 12.55, 1.85, 15.63, 12.75, 12.95);
  flatRoofBox(b, 12.55, 12.95, 4.40, 13.33, 12.75, 12.95);
  flatRoofBox(b, 12.55, 12.90, 13.33, 13.68, 12.75, 12.95);
  flatRoofBox(b, 7.08, 7.47, 5.65, 7.66, 12.75, 12.95);
  flatRoofBox(b, 6.73, 7.47, 7.66, 8.01, 12.75, 12.95);
  flatRoofBox(b, 6.68, 7.47, 8.01, 16.03, 12.75, 12.95);
  flatRoofBox(b, 7.47, 8.65, 15.63, 16.03, 12.75, 12.95);
  flatRoofBox(b, 8.65, 9.00, 15.63, 15.98, 12.75, 12.95);
  buildEntranceRoofSkylight(b);
}

/** Recessed brown wooden double entrance doors (`bronze`) with upper 2x2 arched glazed lights (`glass`) and `copper` handles. */
function buildArchedWoodenDoubleDoor(f: Front, door: Hole) {
  const depth = 0.24;
  const spring = door.y1 - (door.rise ?? 0); // 2.00
  const rInner = door.w / 2 - 0.14; // 0.60

  const makeLeafLight = (side: -1 | 1): P2[] => {
    const innerEdge = door.t + side * 0.085;
    const outerEdge = door.t + side * rInner;
    const tL = Math.min(innerEdge, outerEdge);
    const tR = Math.max(innerEdge, outerEdge);
    const pts: P2[] = [
      [tL, 1.16],
      [tR, 1.16],
    ];
    const steps = 6;
    for (let k = 0; k <= steps; k++) {
      const t = tR - ((tR - tL) * k) / steps;
      const dt = t - door.t;
      const y = spring + Math.sqrt(Math.max(0, rInner * rInner - dt * dt));
      pts.push([t, y]);
    }
    return pts;
  };

  const leftLight = makeLeafLight(-1);
  const rightLight = makeLeafLight(1);
  f.face(leftLight, [], -depth, GLASS);
  f.face(rightLight, [], -depth, GLASS);
  f.slab(outline(door, 0, 14), -depth, -depth + 0.055, BRONZE, [leftLight, rightLight]);

  // Thin 3 cm deep wooden (`bronze`) glazing bars inside each door light + lower wooden panel trim + copper handles
  for (const s of [-1, 1] as const) {
    const tMid = door.t + s * 0.34;
    const tA = Math.min(door.t + s * 0.085, door.t + s * rInner);
    const tB = Math.max(door.t + s * 0.085, door.t + s * rInner);
    solid(f, tA, tB, 1.66, 1.694, -depth, -depth + 0.030, BRONZE);
    const topAtMid = spring + Math.sqrt(Math.max(0, rInner * rInner - (tMid - door.t) ** 2));
    solid(f, tMid - 0.017, tMid + 0.017, 1.16, 1.66, -depth, -depth + 0.030, BRONZE);
    solid(f, tMid - 0.017, tMid + 0.017, 1.694, topAtMid - 0.02, -depth, -depth + 0.030, BRONZE);
    f.column(door.t + s * 0.055, -depth + 0.075, 0.94, 1.14, 0.014, COPPER, 8);
    solid(f, door.t + s * 0.055 - 0.012, door.t + s * 0.055 + 0.012, 1.02, 1.06, -depth + 0.055, -depth + 0.08, COPPER);
  }
}

/** White arched name board (`white`, 6 cm proud) wrapping concentrically over the pale stone entrance arch. */
function buildArchedWhiteNameBoard(f: Front, tc: number, archCy: number) {
  const t0 = tc - 1.20;
  const t1 = tc + 1.20;
  const yBot = 2.24;
  const yTop = 3.56;
  const r = 0.91; // 5 cm clear outside the r = 0.86 stone arch surround
  const aMax = Math.acos((yBot - archCy) / r);
  const steps = 14;
  const arcPts: P2[] = [];
  for (let k = 0; k <= steps; k++) {
    const a = -aMax + (2 * aMax * k) / steps;
    arcPts.push([tc + r * Math.sin(a), archCy + r * Math.cos(a)]);
  }
  const ccwRing: P2[] = [
    [t0, yBot],
    ...arcPts,
    [t1, yBot],
    [t1, yTop],
    [t0, yTop],
  ];
  f.slab(ccwRing, 0, 0.06, STONE);
  letters(f, 'de kleine Nicolaas', tc + 0.12, 3.14, 0.24, 1.75, 0.06, 0.075, DARK);
}

/** Round brick balcony on the entrance tower (`y = 9.74..11.24`, closed outer & inner curved walls, `slate` floor, `copper` coping). */
function buildRoundBrickBalcony(f: Front, t0: number, t1: number) {
  const bow = new Bow(f, t0, t1, 0.58, 0);
  // Stepped corbelled `greyBrick` soffit and base ring (`y = 9.74..9.98`)
  bow.plate(9.74, 0.14, false, GREY_BRICK);
  closedBowWall(bow, 0, bow.len, 9.74, 9.86, 0, 0.14, GREY_BRICK);
  bow.ledge(0, bow.len, 9.86, 0.14, 0.20, false, GREY_BRICK);
  closedBowWall(bow, 0, bow.len, 9.86, 9.98, 0, 0.20, GREY_BRICK);
  // Sunken `slate` floor plate (`y = 10.02`) inside closed curved `brick` parapet (`y = 9.98..11.14`, out to 0.78 m)
  bow.plate(10.02, 0, true, SLATE);
  closedBowWall(bow, 0, bow.len, 9.98, 11.14, 0, 0.20, BRICK);
  // Overhanging curved `copper` coping (`y = 11.14..11.24`)
  closedBowWall(bow, 0, bow.len, 11.14, 11.24, -0.03, 0.255, COPPER);
}

/** Quarter-round curved brick turret corner (`u = 6.73..7.12, v = 5.65..5.26, y = -0.48..13.90`) on the entrance block's west side. */
function buildQuarterRoundTurretCorner(b: BuildingTools) {
  const f = new Front(b, P(6.73, 5.65), P(6.73, 5.26)); // len = 0.39, t = 5.65 - v, o = 6.73 - u
  const R = 0.39;
  const makeQuarterRing = (rad: number, backO = -0.74): P2[] => {
    const steps = 8;
    const ring: P2[] = [[0, backO]];
    for (let k = 0; k <= steps; k++) {
      const a = (Math.PI * k) / (2 * steps);
      ring.push([rad * Math.sin(a), rad * Math.cos(a) - R]);
    }
    ring.push([rad, backO]);
    return ring;
  };

  // Extrude vertical closed prism along `y` for a horizontal `[t, o]` plan polygon (handles concave arc bands via quad strips)
  const extrudePlan = (plan: P2[], y0: number, y1: number, c: Col, capQuads?: [P2, P2, P2, P2][]) => {
    const tris: P3[] = [];
    for (let i = 0; i < plan.length; i++) {
      const [tA, oA] = plan[i];
      const [tB, oB] = plan[(i + 1) % plan.length];
      tris.push([tA, y0, oA], [tB, y0, oB], [tB, y1, oB], [tA, y0, oA], [tB, y1, oB], [tA, y1, oA]);
    }
    if (capQuads) {
      for (const [p0, p1, p2, p3] of capQuads) {
        tris.push([p0[0], y1, p0[1]], [p1[0], y1, p1[1]], [p2[0], y1, p2[1]], [p0[0], y1, p0[1]], [p2[0], y1, p2[1]], [p3[0], y1, p3[1]]);
        tris.push([p0[0], y0, p0[1]], [p2[0], y0, p2[1]], [p1[0], y0, p1[1]], [p0[0], y0, p0[1]], [p3[0], y0, p3[1]], [p2[0], y0, p2[1]]);
      }
    } else {
      for (let i = 1; i + 1 < plan.length; i++) {
        const [t0, o0] = plan[0];
        const [t1, o1] = plan[i];
        const [t2, o2] = plan[i + 1];
        const cross = (t1 - t0) * (o2 - o0) - (o1 - o0) * (t2 - t0);
        if (cross <= 0) {
          tris.push([t0, y1, o0], [t1, y1, o1], [t2, y1, o2], [t0, y0, o0], [t2, y0, o2], [t1, y0, o1]);
        } else {
          tris.push([t0, y1, o0], [t2, y1, o2], [t1, y1, o1], [t0, y0, o0], [t1, y0, o1], [t2, y0, o2]);
        }
      }
    }
    f.tris(tris, c);
  };

  const extrudeArcBand = (rIn: number, rOut: number, y0: number, y1: number, c: Col) => {
    const steps = 8;
    const outer: P2[] = [];
    const inner: P2[] = [];
    for (let k = 0; k <= steps; k++) {
      const a = (Math.PI * k) / (2 * steps);
      outer.push([rOut * Math.sin(a), rOut * Math.cos(a) - R]);
      inner.push([rIn * Math.sin(a), rIn * Math.cos(a) - R]);
    }
    const quads: [P2, P2, P2, P2][] = [];
    for (let k = 0; k < steps; k++) {
      quads.push([outer[k], outer[k + 1], inner[k + 1], inner[k]]);
    }
    extrudePlan([...outer, ...inner.slice().reverse()], y0, y1, c, quads);
  };

  // Closed brick quarter-cylinder turret corner (`y = -0.48..13.78`), `greyBrick` foot, upper band, and `copper` coping
  extrudePlan(makeQuarterRing(R, -0.74), FOOT, 13.78, BRICK);
  extrudeArcBand(R, R + 0.055, FOOT, 0.72, GREY_BRICK);
  solid(f, R, R + 0.055, FOOT, 0.72, -R, -R + 0.055, GREY_BRICK);
  extrudeArcBand(R, R + 0.06, 8.14, 8.26, BRICK);
  extrudePlan(makeQuarterRing(R + 0.065, -0.74), 13.78, 13.90, COPPER);
}

/** Glazed 3x5 roof skylight seated on the `y = 12.95` entrance block flat roof (`aerial-north-up.jpg`). */
function buildEntranceRoofSkylight(b: BuildingTools) {
  const sky = new Front(b, P(9.05, 4.30), P(10.75, 4.30)); // len = 1.70, depth along +v = 2.80
  // Stone curb (`y = 12.95..13.38`) with `dark` well floor at y = 12.98 (0.36 m >= 0.30 m below glass at y = 13.34)
  horizontalCollar(sky, 0, 1.70, 12.95, 13.38, -2.80, 0, 0.14, STONE);
  solid(sky, 0.14, 1.56, 12.95, 12.98, -2.66, -0.14, DARK);

  // Upward-facing `glass` sheet at y = 13.34 + 3 cm deep `white` frame and non-overlapping 3x5 glazing bars
  sky.quad([0.14, 13.34, -0.14], [1.56, 13.34, -0.14], [1.56, 13.34, -2.66], [0.14, 13.34, -2.66], GLASS);
  horizontalCollar(sky, -0.04, 1.74, 13.38, 13.44, -2.84, 0.04, 0.18, WHITE);
  const barW = 0.036;
  const oCuts = [-0.14];
  for (let j = 1; j < 5; j++) {
    const o = -0.14 - (2.52 * j) / 5;
    solid(sky, 0.14, 1.56, 13.34, 13.37, o - barW / 2, o + barW / 2, WHITE);
    oCuts.push(o);
  }
  oCuts.push(-2.66);
  for (let j = 0; j < 5; j++) {
    const oHi = j === 0 ? oCuts[0] : oCuts[j] - barW / 2;
    const oLo = j === 4 ? oCuts[5] : oCuts[j + 1] + barW / 2;
    for (let i = 1; i < 3; i++) {
      const t = 0.14 + (1.42 * i) / 3;
      solid(sky, t - barW / 2, t + barW / 2, 13.34, 13.37, oLo, oHi, WHITE);
    }
  }
}

/**
 * Walls 10-12. West block (`u = 0.01..6.73, v = 7.66..15.98`, three storeys, top `y = 15.40`):
 * three huge 3-group classroom windows between stepped corner buttress piers, and sculptural notched south wall.
 */
function buildWestBlock(b: BuildingTools) {
  // 10. West square-facing front (u = 0.01, v = 15.98..7.66, len = 8.32, t = 15.98 - v)
  const west = new Front(b, P(0.01, 15.98), P(0.01, 7.66));
  const wWin0 = opening(1.78, 6.52, 0.96, 3.92);
  const wWin1 = opening(1.78, 6.52, 5.54, 8.44);
  const wWin2 = opening(1.78, 6.52, 10.18, 13.48);
  const wVents: Hole[] = [0.76, 7.56].map(tc => ({t: tc, w: 0.22, y0: 13.52, y1: 13.72}));

  cutBrickWall(west, rect(0, 8.32, FOOT, 15.28), [wWin0, wWin1, wWin2, ...wVents], 0.18);
  greyFoot(west, 1.50, 6.80);

  // Flanking 1.50 m stepped corner buttress piers (`0.14 m` proud below y = 11.24, `0.07 m` proud frame above)
  west.box(0, 1.50, FOOT, 0.72, 0, 0.195, GREY_BRICK);
  west.box(6.80, 8.32, FOOT, 0.72, 0, 0.195, GREY_BRICK);
  west.box(0, 1.50, 0.72, 11.24, 0, 0.14, BRICK);
  west.box(6.80, 8.32, 0.72, 11.24, 0, 0.14, BRICK);
  west.box(-0.04, 1.54, 11.24, 11.38, 0, 0.18, GREY_BRICK);
  west.box(6.76, 8.36, 11.24, 11.38, 0, 0.18, GREY_BRICK);

  const upperArchRing: P2[] = [
    [0, 11.38],
    [1.50, 11.38],
    [1.50, 13.86],
    [6.80, 13.86],
    [6.80, 11.38],
    [8.32, 11.38],
    [8.32, 15.28],
    [0, 15.28],
  ];
  west.slab(upperArchRing, 0, 0.07, BRICK, wVents.map(h => outline(h)));
  for (const vh of wVents) west.face(outline(vh), [], -0.18, DARK);

  glazeThreeGroupSchoolWindow(west, wWin0, {depth: 0.18, clinkerSubSill: true});
  glazeThreeGroupSchoolWindow(west, wWin1, {depth: 0.18});
  glazeThreeGroupSchoolWindow(west, wWin2, {depth: 0.18});
  copperCoping(west, -0.065, 8.385, 15.28, 15.40, -0.38, 0.13);

  // 11. South courtyard wall of west block (v = 7.66, u = 0.36..6.73, len = 6.37, t = u - 0.36)
  const westS = new Front(b, P(0.36, 7.66), P(6.73, 7.66));
  const sNotch = [3.34]; // u = 3.70 (`u = 3.22..4.18`, notch width 0.96 m, dropping to y = 14.80)
  const westSRing = notchedWallRing(0, 6.37, FOOT, 15.28, sNotch, 0.96, 14.80);
  cutBrickWall(westS, westSRing, [], 0.16);
  greyFoot(westS, 2.39, 6.37);

  // Corner-wrapping lower buttress mass (u = 0.01..2.75 -> t = -0.35..2.39), greyBrick band, vertical brick shaft & notch sill
  solid(westS, -0.545, 2.39, FOOT, 0.72, 0, 0.145, GREY_BRICK);
  solid(westS, -0.49, 2.39, 0.72, 11.24, 0, 0.09, BRICK);
  solid(westS, -0.53, 2.22, 11.24, 11.38, 0, 0.14, GREY_BRICK);
  westS.box(2.22, 2.50, 5.05, 12.15, 0, 0.15, BRICK);
  rainwaterPipe(westS, 2.36, 12.15, 14.52, false, 0.055);
  westS.box(2.49, 4.29, 14.52, 14.66, 0, 0.14, GREY_BRICK);
  notchedWallCoping(westS, 0, 6.43, 15.28, sNotch, 0.96, 14.80, 0.12);

  // 12a. Short north step-out return (v = 15.98, u = 1.31..0.36, len = 0.95) + re-entrant corner rainwater pipe
  const westN = new Front(b, P(1.31, 15.98), P(0.36, 15.98));
  cutBrickWall(westN, rect(0, 0.95, FOOT, 15.28), [], 0.16);
  solid(westN, 0, 1.495, FOOT, 0.72, 0, 0.145, GREY_BRICK);
  solid(westN, 0, 1.44, 0.72, 11.24, 0, 0.09, BRICK);
  solid(westN, 0, 1.48, 11.24, 11.38, 0, 0.14, GREY_BRICK);
  solid(westN, 0, 1.37, 11.38, 15.28, 0, 0.07, BRICK);
  rainwaterPipe(westN, 0.12, 0.00, 13.95, true, 0.08);
  copperCoping(westN, 0, 0.95, 15.28, 15.40);

  // 12b. West block east upper parapet wall above entrance block roof ("no photo", u = 6.73, v = 8.01..15.98, len = 7.97)
  const westE = new Front(b, P(6.73, 8.01), P(6.73, 15.98));
  cutBrickWall(westE, rect(0, 7.97, 12.95, 15.28), [], 0.16);
  copperCoping(westE, 0, 7.97, 15.28, 15.40);

  // Flat `slate` roof of west block (`y = 14.58..14.78`, cleanly below the y = 14.80 south parapet notch)
  flatRoofBox(b, 0.36, 6.38, 8.01, 15.63, 14.58, 14.78);
  flatRoofBox(b, 1.31, 1.66, 15.63, 15.98, 14.58, 14.78);
  flatRoofBox(b, 1.66, 6.38, 15.63, 16.03, 14.58, 14.78);
}

/**
 * Walls 13-14. North-west block (`u = 1.31..9.00, v = 15.98..23.72`, top `y = 16.20`),
 * engaged NW curved brick chimney tower (`y = 19.00`), and SE roof chimney (`y = 17.40`).
 */
function buildNorthWestBlockAndChimneys(b: BuildingTools) {
  // 13a. West front of north-west block (u = 1.31, v = 22.51..15.98, len = 6.53, t = 22.51 - v)
  const nwW = new Front(b, P(1.31, 22.51), P(1.31, 15.98));
  const nwNotches = [1.46, 2.34, 3.22, 4.10, 4.98];
  const nwDarkHoles: Hole[] = nwNotches.map(tc => ({t: tc, w: 0.24, y0: 10.55, y1: 10.79}));
  const nwWin0 = opening(0.96, 5.48, 0.96, 3.92);
  const nwWin1 = opening(0.96, 5.48, 5.54, 8.44);

  const nwWRing = notchedWallRing(0, 6.53, FOOT, 16.08, nwNotches, 0.22, 15.80);
  cutBrickWall(nwW, nwWRing, [nwWin0, nwWin1, ...nwDarkHoles], 0.18);
  greyFoot(nwW, 0, 6.53);

  for (const h of nwDarkHoles) nwW.face(outline(h), [], -0.18, DARK);
  glazeThreeGroupSchoolWindow(nwW, nwWin0, {depth: 0.18, clinkerSubSill: true});
  glazeThreeGroupSchoolWindow(nwW, nwWin1, {depth: 0.18});

  // Outer vertical pier strips & 6 upright projecting brick ribs framing the 5 recessed top channels (`y = 12.25..16.08`)
  nwW.box(0, 0.72, 0.72, 16.08, 0, 0.06, BRICK);
  nwW.box(5.72, 6.53, 0.72, 16.08, 0, 0.06, BRICK);
  for (const [r0, r1] of [
    [0.72, 1.35],
    [1.57, 2.23],
    [2.45, 3.11],
    [3.33, 3.99],
    [4.21, 4.87],
    [5.09, 5.72],
  ] as const) {
    nwW.box(r0, r1, 12.25, 16.08, 0, 0.13, BRICK);
  }
  notchedWallCoping(nwW, 0, 6.53, 16.08, nwNotches, 0.22, 15.80, 0.12, 0.17);

  // 13b. Engaged NW curved brick chimney tower (u = 1.36..2.85, v = 22.51..23.72, top y = 19.00)
  buildNorthWestCornerChimney(b);

  // 14a. North party wall ("no photo", v = 23.72, u = 9.00..2.85, len = 6.15; touches northern neighbour)
  const nwN = new Front(b, P(9.00, 23.72), P(2.85, 23.72));
  cutBrickWall(nwN, rect(0, 6.15, FOOT, 16.08), [], 0.16);
  copperCoping(nwN, -0.065, 6.15, 16.08, 16.20);

  // 14b. East garden wall ("no photo", u = 9.00, v = 15.98..23.37, len = 7.39, t = v - 15.98)
  const nwE = new Front(b, P(9.00, 15.98), P(9.00, 23.37));
  const nwEWins: Hole[] = [2.35, 5.15].flatMap(tc => [
    {t: tc, w: 1.56, y0: 0.96, y1: 3.80},
    {t: tc, w: 1.56, y0: 5.54, y1: 8.38},
    {t: tc, w: 1.56, y0: 10.18, y1: 13.02},
  ]);
  cutBrickWall(nwE, rect(0, 7.39, FOOT, 16.08), nwEWins, 0.18);
  greyFoot(nwE, 0, 7.74);
  for (const h of nwEWins) glazeTwoGroupWindow(nwE, h, 1, 3, {depth: 0.18, sill: true});
  copperCoping(nwE, 0.80, 7.36, 16.08, 16.20);

  // 14c. South upper parapet above west block (y = 14.78) & entrance block (y = 12.95) ("no photo", v = 15.98, u = 1.66..8.65)
  const nwS = new Front(b, P(1.66, 15.98), P(8.65, 15.98)); // len = 6.99
  const nwSRing: P2[] = [
    [0, 14.78],
    [5.07, 14.78],
    [5.07, 12.95],
    [6.99, 12.95],
    [6.99, 16.08],
    [0, 16.08],
  ];
  cutBrickWall(nwS, nwSRing, [], 0.16);
  copperCoping(nwS, 0, 6.49, 16.08, 16.20);

  // Flat `slate` roof of north-west block (`y = 15.56..15.76`), routed cleanly around the NW chimney shaft
  flatRoofBox(b, 1.66, 2.85, 16.33, 22.51, 15.56, 15.76);
  flatRoofBox(b, 2.85, 8.65, 16.33, 23.37, 15.56, 15.76);

  // 14d. SE roof chimney flush at u = 8.15..9.00, v = 15.98..16.78, rising to y = 17.40 (`FACTS.md` & `aerial-north-up.jpg`)
  const seChim = new Front(b, P(8.15, 15.98), P(9.00, 15.98)); // len = 0.85, depth along +v = 0.80
  solid(seChim, 0, 0.50, 15.76, 16.08, -0.80, -0.35, BRICK);
  solid(seChim, 0, 0.85, 16.08, 17.10, -0.80, 0, BRICK);
  solid(seChim, 0.18, 0.67, 17.07, 17.10, -0.62, -0.18, DARK);
  horizontalCollar(seChim, 0, 0.85, 17.10, 17.30, -0.80, 0, 0.18, BRICK);
  horizontalCollar(seChim, -0.04, 0.89, 17.30, 17.40, -0.84, 0.04, 0.22, COPPER);
}

/** Engaged round-fronted brick chimney tower at the NW corner (`u = 1.36..2.85, v = 22.51..23.72, y = -0.48..19.00`). */
function buildNorthWestCornerChimney(b: BuildingTools) {
  // Short recessed brick neck (`u = 1.42, v = 22.80..22.51, y = -0.48..15.76`)
  const neck = new Front(b, P(1.42, 22.80), P(1.42, 22.51)); // len = 0.29
  solid(neck, 0, 0.29, FOOT, 15.76, -1.43, 0, BRICK);
  greyFoot(neck, 0, 0.29);
  copperCoping(neck, 0, 0.29, 15.76, 15.86, -1.43, 0.06);

  // Main chimney shaft (`v = 23.72..22.80, len = 0.92`): rectangular brick core `u = 1.68..2.85` + bowed west front to `u = 1.36`
  const chimW = new Front(b, P(1.68, 23.72), P(1.68, 22.80)); // len = 0.92, +o points west (-u)
  solid(chimW, 0, 0.92, FOOT, 18.18, -1.17, 0, BRICK);
  const bow = new Bow(chimW, 0, 0.92, 0.32, 0);
  bow.plate(FOOT, 0, false, BRICK);
  bow.plate(18.18, 0, true, BRICK);
  bow.sheet(0, bow.len, FOOT, 18.18, 0, BRICK);
  closedBowWall(bow, 0, bow.len, FOOT, 0.72, -0.02, 0.055, GREY_BRICK);

  // Stepped two-tier Amsterdam School brick crown (`y = 18.18..19.00`) with vertical crown ribs & deep dark flue opening
  const bowMid = new Bow(chimW, 0.06, 0.86, 0.24, -0.04);
  solid(chimW, 0.06, 0.86, 18.18, 18.62, -1.08, -0.04, BRICK);
  bowMid.plate(18.62, 0, true, BRICK);
  bowMid.sheet(0, bowMid.len, 18.18, 18.62, 0, BRICK);

  // Vertical decorative brick ribs around the upper chimney crown (`rect/west-2022.jpg`)
  for (const frac of [0.15, 0.38, 0.62, 0.85]) {
    const s = bowMid.len * frac;
    closedBowWall(bowMid, s - 0.04, s + 0.04, 17.90, 18.88, -0.04, 0.055, BRICK);
  }

  // Top collar (`y = 18.62..18.92`) around a recessed `dark` flue opening (`y = 18.65`), capped with `copper` (`18.92..19.00`)
  solid(chimW, 0.28, 0.64, 18.62, 18.65, -0.82, -0.26, DARK);
  horizontalCollar(chimW, 0.12, 0.80, 18.62, 18.92, -0.98, -0.10, 0.16, BRICK);
  horizontalCollar(chimW, 0.10, 0.82, 18.92, 19.00, -1.00, -0.08, 0.18, COPPER);
}
