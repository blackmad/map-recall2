/**
 * Hogeweg 61, Amsterdam-Oost (Watergraafsmeer): primary school Frankendael, a dark red-brown brick
 * school of 1921 with white stone details (BAG pand 0363100012113669).
 *
 * Plan frame `P(u, v)` (`hogeweg-61-frame.ts`): `u` runs 0..52.10 m from WEST to EAST along the
 * Hogeweg street front; `v` runs 0..24.27 m from the street front (south) back to the playground
 * (north). All grounded walls run down to `y = -0.48`.
 *
 * What was read per wall and roof, and from which photo:
 *
 * 1. South street front — west two-storey classroom wing (`v = 0.35, u = 0.00..20.27`), read from
 *    `rect/front-left.jpg`, `rect/front-left-2.jpg`, `photos/corner-west.jpg`, `photos/front-west.jpg`
 *    and `photos/front-1.jpg`:
 *    - Dark red-brown brick wall (`brick`) to `y = 10.02` with cream-white roof coping (`white`,
 *      `y = 10.02..10.22`) over a brick header course (`y = 9.78..9.90`).
 *    - Darker brick foot (`greyBrick`, `y = -0.48..0.86`) with recessed dark cellar air-brick vents
 *      under a continuous natural `stone` plinth band (`y = 0.86..0.96`).
 *    - Three classroom bays of 3 tall white-framed windows each on ground floor (`y = 1.24..4.14` over
 *      continuous `stone` sill `1.12..1.24`) and first floor (`y = 5.72..8.82` over continuous `stone`
 *      sill `5.60..5.72`), at `u = 1.58..6.10`, `u = 8.12..12.64` and `u = 14.54..19.06` (`w = 1.32 m`
 *      windows separated by `0.28 m` brick posts). Each window has a low full-width bottom light, a
 *      pair of narrow vertical casements above it, and two wide horizontal upper lights; brick posts
 *      and outer corners carry white `stone` blocks at the window heads (`y = 4.14..4.52` ground floor,
 *      `y = 8.82..9.08` first floor), with a small dark attic vent centered above each first-floor bay.
 *    - Nine patterned `greyBrick` spandrel panels (`y = 4.72..5.50`), one between ground and first
 *      floor in every window column, each carrying a small projecting central square.
 *    - Four flat brick piers topped by stepped white `stone` caps (`y = 9.46..10.36`) breaking through
 *      the roof edge at the west corner (`u = 0.00..1.38`), between bays (`u = 6.40..7.72` and
 *      `u = 12.92..14.24`), and beside the entrance block (`u = 19.34..20.27`), with three grey
 *      rainwater pipes (`copper`, at `u = 7.05`, `13.58` and `19.98`) fed from white collector boxes
 *      (`white`, `y = 9.18..9.44`) via slanted swan-neck elbows.
 *
 * 2. South street front — middle three-storey entrance block (`v = 0.00, u = 20.27..29.60`, projecting
 *    0.35 m forward of the two-storey wings, plus upper third-storey side walls `u = 20.27` and
 *    `u = 29.60` over `v = 0.35..6.45` and rear upper wall `v = 6.45`: rear upper wall has no photo),
 *    read from `rect/front-middle.jpg`, `photos/entrance.jpg`, `photos/front-1.jpg`, `photos/front-2.jpg`
 *    and `aerial-north-up.jpg`:
 *    - Brick wall to `y = 13.78` with cream-white roof coping (`y = 13.78..13.96`), two T-shaped
 *      stepped white `stone` pier caps (`u = 23.05..24.01` and `u = 25.85..26.81`, `y = 13.02..14.06`),
 *      and two L-shaped stepped white `stone` corner caps (`u = 20.19..21.15` and `u = 28.72..29.68`,
 *      `y = 12.86..14.06`) wrapping onto the upper side returns.
 *    - First floor (`y = 5.78..8.42`) and second floor (`y = 9.98..12.26`): three symmetrical pairs of
 *      narrow white-framed windows (`w = 0.88 m`, `0.26 m` central brick post) at `u = 21.12..23.14`,
 *      `u = 23.92..25.94` and `u = 26.72..28.74`, with continuous `stone` sills, `stone` head corner
 *      blocks, and patterned `greyBrick` spandrel panels (`y = 8.94..9.78`) between first and second
 *      floors.
 *    - Asymmetric ground floor: under the left pair (`u = 21.12..23.14`) a paired window divided by a
 *      thick `stone` transom (`y = 2.88..3.05`) into lower casements (`y = 1.20..2.88`) and upper
 *      square lights (`y = 3.05..4.28`); across the middle and right bays (`u = 24.08..28.62`, centered
 *      at `u = 26.35`) the recessed dark `red` double entrance door (`u = 25.32..27.38, y = 0.06..2.72`)
 *      with glazed leaves under a white transom bar and shallow four-pane fanlight (`y = 2.88..4.38`),
 *      flanked by two narrow two-part windows (`u = 24.08..24.68` and `u = 28.02..28.62`, split at
 *      `y = 2.88..3.08` by `stone` transoms, with a dark basement grille under the left window) and
 *      fluted `stone` frieze/corbel blocks (`y = 3.92..4.64`).
 *    - White signboard (`u = 23.96..28.74, y = 4.85..5.48`) carrying solid `red` letters `FRANKENDAEL`,
 *      and a slanted `copper` flagpole mounted on the right first-floor window post (`u = 27.73,
 *      y = 5.95..12.45`).
 *
 * 3. South street front — east two-storey classroom wing (`v = 0.35, u = 29.60..52.08`), read from
 *    `rect/front-right.jpg`, `rect/front-right-2.jpg`, `photos/front-2.jpg` and `photos/east-end.jpg`:
 *    - Same brick wall (`y = 10.02`), `white` coping (`10.02..10.22`), `greyBrick` plinth and `stone`
 *      plinth band (`0.86..0.96`).
 *    - Three 3-window classroom bays on both storeys at `u = 30.96..35.42`, `u = 37.22..41.74` and
 *      `u = 45.90..50.36`, plus a single-bay secondary entrance at `u = 43.58..44.86` holding a deeply
 *      recessed dark `red` glazed door (`y = 0.06..2.76`) under a white transom light (`y = 2.90..4.18`),
 *      a single patterned `greyBrick` spandrel panel (`y = 4.72..5.50`), and a single first-floor
 *      classroom window (`y = 5.72..8.82`).
 *    - Four stepped white `stone` pier caps at `u = 29.60..30.52`, `u = 35.66..36.98`,
 *      `u = 42.00..43.32` and `u = 50.76..52.08` (abutting the east neighbour; no cap between the
 *      secondary door bay and east classroom bay, matching `photos/east-end.jpg`), and three grey
 *      rainwater pipes (`copper`) with white collector boxes at `u = 29.86`, `36.28` and `42.72`.
 *
 * 4. West side wall towards the lawn (`u = 0.00, v = 23.56..0.35`, `t = 23.56 - v`), read from
 *    `rect/west.jpg`, `rect/west-2.jpg`, `photos/west.jpg`, `photos/north-west.jpg` and
 *    `photos/corner-west.jpg`:
 *    - Same `greyBrick` plinth, `stone` plinth band (`0.86..0.96`), brick wall to `y = 10.02` with
 *      `white` coping (`10.02..10.22`) from `v = 23.56` to `v = 6.00`, stepping up over a taller
 *      stepped `stone` cap (`t = 16.58..17.56, y = 9.52..10.74`) to `y = 10.46` (`white` coping
 *      `10.46..10.66`) across the blank south-west brick flank (`v = 6.00..1.14`), and stepping down at
 *      the south-west corner cap (`t = 22.36..23.21`).
 *    - Two 3-window classroom bays on both storeys (`t = 1.26..5.84` and `t = 7.82..12.40`) and one
 *      single-window bay (`t = 14.38..15.72`), all with `stone` sills, `stone` head blocks and
 *      patterned `greyBrick` spandrel panels; a smaller `white` signboard with `red` `FRANKENDAEL`
 *      letters near the street corner (`t = 20.38..22.82, y = 3.04..3.48`); five stepped `stone` caps
 *      and four `copper` rainwater pipes with `white` collector boxes (`t = 0.52, 6.88, 13.38, 17.50`).
 *
 * 5. West wing north end wall (`v = 23.56, u = 12.09..0.35`) and north-east step-down notch
 *    (`u = 7.60..12.09, v = 18.85..23.56`, roof at `y = 8.58`): no photo (step-down profile seen at the
 *    far left of `photos/north-west.jpg`, `aerial-north-up.jpg` and laser survey) — kept simple with
 *    two storeys of tall white school windows.
 *
 * 6. West wing east playground wall (`u = 12.09, v = 13.59..23.21`, plus upper step wall
 *    `v = 9.75..13.59`): no photo — kept simple with two storeys of tall white school windows.
 *
 * 7. West rear corridor north wall (`v = 13.59, u = 23.46..12.09`, roof at `y = 8.58`) and upper main
 *    rear step wall (`v = 9.75, u = 23.46..12.09, y = 8.42..10.02`): no photo — kept simple with two
 *    groups of three tall white windows over two storeys.
 *
 * 8. Central rear two-storey projection (`u = 23.46..29.60, v = 9.75..16.86`, roof at `y = 10.02`:
 *    west wall `u = 23.46`, north wall `v = 16.86`, east wall `u = 29.60`): no photo — kept simple with
 *    two storeys of tall white school windows on the playground-facing walls.
 *
 * 9. East rear corridor north wall (`v = 13.58, u = 42.71..29.60`, roof at `y = 8.58`), corridor east
 *    end step wall (`u = 42.71, v = 9.75..13.23, y = 5.50..8.58`), and upper main rear step wall
 *    (`v = 9.75, u = 52.08..29.60`): no photo — kept simple with two groups of three tall white windows
 *    over two storeys on the playground face.
 *
 * 10. One-storey rear-east gym (`u = 42.71..52.10, v = 9.75..24.27`, eaves `y = 5.64`, hipped `ochre`
 *     red-tile roof rising to `y = 8.02`, read from `aerial-north-up.jpg` and `FACTS.md` laser heights)
 *     and east neighbour party wall (`u = 52.08..52.10, v = 0.35..24.27`): no photo (east end wall
 *     hidden by neighbour; gym west and north walls kept simple with high-sill white windows).
 *
 * 11. Flat roofs (`slate`) ending 5 cm inside outer wall faces, plus small rooftop skylights read from
 *     `aerial-north-up.jpg` and `FACTS.md` laser heights.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, opening, outline, rect, type Col, type Hole, type P2} from './masonry-front-kit';
import {P} from './hogeweg-61-frame';
import {hull, letters, slabWall, solid} from './shell-front-kit';

type P3 = [number, number, number];

const BRICK: Col = 'brick';
const GREY_BRICK: Col = 'greyBrick';
const WHITE: Col = 'white';
const STONE: Col = 'stone';
const SILL: Col = 'concrete';
const RED: Col = 'red';
const COPPER: Col = 'copper';
const OCHRE: Col = 'ochre';
const SLATE: Col = 'slate';
const DARK: Col = 'dark';
const GLASS: Col = 'glass';

const FOOT = -0.48;

/** Openings are cut 6 mm deeper than their glass so frame and glass stay separate parts and do not weld to the wall. */
const REVEAL_BEHIND_GLASS = 0.006;

export function buildHogeweg61(b: BuildingTools) {
  buildFrontLeftWing(b);
  buildEntranceMiddleBlock(b);
  buildFrontRightWingAndEastPartyWall(b);
  buildWestLawnElevation(b);
  buildWestWingRearWalls(b);
  buildRearCorridorsAndCenterBlock(b);
  buildEastGym(b);
  buildFlatRoofsAndSkylights(b);
}

/** Native 3D point `[x, y, z]` from plan frame `(u, v)` and height `y`. */
function pt3(u: number, y: number, v: number): P3 {
  const [x, z] = P(u, v);
  return [x, y, z];
}

/** Cut a 0.35 m inward brick wall slab (`o = -0.35..0`) with reveal depth 6 mm deeper than `maxGlassDepth`. */
function cutBrickWall(f: Front, ring: P2[], holes: Hole[], maxGlassDepth = 0.16) {
  slabWall(f, ring, holes, BRICK, maxGlassDepth + REVEAL_BEHIND_GLASS);
}

/** A playground wall without a back face: a pane set this near the inside would be read as buried behind that face. */
function cutThinWall(f: Front, ring: P2[], holes: Hole[], depth = 0.16) {
  f.wall(ring, holes, BRICK, 0, depth + REVEAL_BEHIND_GLASS);
  f.rim(ring, -0.35, 0, BRICK);
}

/** Closed flat roof slab (`slate`) spanning `[u0..u1] x [v0..v1]` from `y0` to `y1`. */
function flatRoofBox(b: BuildingTools, u0: number, u1: number, v0: number, v1: number, y0: number, y1: number) {
  const f = new Front(b, P(u0, v0), P(u1, v0));
  solid(f, 0, u1 - u0, y0, y1, -(v1 - v0), 0, SLATE);
}

/** Cream-white overhanging roof coping along a `Front` (`o = -0.38..+0.08`). */
function roofCoping(f: Front, t0: number, t1: number, y0: number, y1: number, back = -0.38, out = 0.08) {
  if (t1 - t0 > 1e-3) solid(f, t0, t1, y0, y1, back, out, WHITE);
}

/** Four butt-jointed 6-sided frame bars inside `[t0..t1, y0..y1]`, shallower than they are wide (`z1 - z0 < bar`). */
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

/** Tilted cylinder between two `(t, y, o)` points on a `Front` (for swan-neck downpipe elbows and slanted flagpole). */
function slantedCylinder(f: Front, p0: P3, p1: P3, r: number, c: Col, seg = 8) {
  const a = new T.Vector3(...p0);
  const e = new T.Vector3(...p1);
  const d = e.clone().sub(a);
  const g = new T.CylinderGeometry(r, r, d.length(), seg, 1, false);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize()));
  const m = a.clone().add(e).multiplyScalar(0.5);
  g.translate(m.x, m.y, m.z);
  f.put(g, c);
}

/**
 * Darker brick foot (`greyBrick`, `y = -0.48..0.86`, 5.5 cm proud) with optional recessed dark air-brick
 * vents, topped by the continuous `stone` plinth band (`y = 0.86..0.96`, 8.5 cm proud).
 */
function addPlinthSegment(f: Front, t0: number, t1: number, ventCenters: number[] = []) {
  const vents = ventCenters.map(tc => opening(tc - 0.12, tc + 0.12, 0.28, 0.50));
  if (vents.length) {
    f.slab(rect(t0, t1, FOOT, 0.86), 0, 0.055, GREY_BRICK, vents.map(v => outline(v)));
    for (const v of vents) f.face(outline(v), [], -0.10, DARK);
  } else {
    f.box(t0, t1, FOOT, 0.86, 0, 0.055, GREY_BRICK);
  }
  f.band(t0, t1, 0.86, 0.96, 0.085, SILL);
}

/** Create cellar vent holes (`y = 0.28..0.50`) so `slabWall` cuts real openings behind the plinth vents. */
function plinthVentHoles(ventCenters: number[]): Hole[] {
  return ventCenters.map(tc => opening(tc - 0.12, tc + 0.12, 0.28, 0.50));
}

/**
 * Standard Frankendael 5-pane classroom window:
 * recessed `glass` at `-depth`, white outer frame (`0.054 < 0.072`), and 3.0 cm deep glazing bars
 * touching the glass (1 wide low bottom light, 2 narrow vertical casements, 2 wide upper lights).
 */
function glazeClassroomWindow(f: Front, h: Hole, depth = 0.16) {
  const bar = 0.072;
  const frameDepth = 0.054;
  const barZ1 = -depth + 0.030;
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  f.face(outline(h), [], -depth, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, bar, -depth, -depth + frameDepth, WHITE);

  const it0 = t0 + bar;
  const it1 = t1 - bar;
  const iy0 = h.y0 + bar;
  const iy1 = h.y1 - bar;
  const spanY = iy1 - iy0;

  const yLow = iy0 + spanY * 0.16;
  const yMain = iy0 + spanY * 0.60;
  const yUpper = iy0 + spanY * 0.80;

  const hRail = 0.042;
  const hTransom = 0.054;
  const hTopBar = 0.038;
  const vMullion = 0.046;

  solid(f, it0, it1, yLow - hRail / 2, yLow + hRail / 2, -depth, barZ1, WHITE);
  solid(f, it0, it1, yMain - hTransom / 2, yMain + hTransom / 2, -depth, barZ1, WHITE);
  solid(f, it0, it1, yUpper - hTopBar / 2, yUpper + hTopBar / 2, -depth, barZ1, WHITE);
  solid(f, h.t - vMullion / 2, h.t + vMullion / 2, yLow + hRail / 2, yMain - hTransom / 2, -depth, barZ1, WHITE);
}

/**
 * Narrow paired window on the 3-storey entrance block (`w = 0.88 m`, 1 pane wide x 3 or 4 panes high,
 * 3.0 cm deep horizontal glazing bars touching the glass).
 */
function glazeEntranceUpperWindow(f: Front, h: Hole, upperSplit: boolean, depth = 0.16) {
  const bar = 0.068;
  const frameDepth = 0.050;
  const barZ1 = -depth + 0.030;
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  f.face(outline(h), [], -depth, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, bar, -depth, -depth + frameDepth, WHITE);

  const it0 = t0 + bar;
  const it1 = t1 - bar;
  const iy0 = h.y0 + bar;
  const iy1 = h.y1 - bar;
  const spanY = iy1 - iy0;

  const yLow = iy0 + spanY * 0.17;
  const yMain = iy0 + spanY * 0.60;
  solid(f, it0, it1, yLow - 0.020, yLow + 0.020, -depth, barZ1, WHITE);
  solid(f, it0, it1, yMain - 0.024, yMain + 0.024, -depth, barZ1, WHITE);
  if (upperSplit) {
    const yTop = iy0 + spanY * 0.80;
    solid(f, it0, it1, yTop - 0.018, yTop + 0.018, -depth, barZ1, WHITE);
  }
}

/** Simple multi-pane grid window with optional `stone` sill (for rear "no photo" gym and split lights). */
function glazeGridWindow(
  f: Front,
  h: Hole,
  cols: number,
  rows: number,
  opts: {depth?: number; bar?: number; frameDepth?: number; sill?: boolean} = {},
) {
  const {depth = 0.16, bar = 0.068, frameDepth = 0.050, sill = false} = opts;
  const muntin = 0.036;
  const barZ1 = -depth + 0.030;
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  f.face(outline(h), [], -depth, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, bar, -depth, -depth + frameDepth, WHITE);

  const it0 = t0 + bar;
  const it1 = t1 - bar;
  const iy0 = h.y0 + bar;
  const iy1 = h.y1 - bar;

  const rowY: number[] = [iy0];
  for (let r = 1; r < rows; r++) {
    const y = iy0 + ((iy1 - iy0) * r) / rows;
    solid(f, it0, it1, y - muntin / 2, y + muntin / 2, -depth, barZ1, WHITE);
    rowY.push(y);
  }
  rowY.push(iy1);

  if (cols > 1) {
    for (let r = 0; r < rows; r++) {
      const sy0 = r === 0 ? iy0 : rowY[r] + muntin / 2;
      const sy1 = r === rows - 1 ? iy1 : rowY[r + 1] - muntin / 2;
      for (let c = 1; c < cols; c++) {
        const t = it0 + ((it1 - it0) * c) / cols;
        solid(f, t - muntin / 2, t + muntin / 2, sy0, sy1, -depth, barZ1, WHITE);
      }
    }
  }

  if (sill) {
    f.box(t0 - 0.06, t1 + 0.06, h.y0 - 0.12, h.y0, 0, 0.09, SILL);
  }
}

/**
 * Classroom window group (`n = 1`, `2` or `3` windows side by side):
 * returns the openings for `slabWall` and provides a `decorate()` callback that places glazing,
 * continuous `stone` sill, white `stone` head corner blocks and thin `stone` lintels.
 */
function makeWindowRow(
  tStart: number,
  count: number,
  winW: number,
  postW: number,
  y0: number,
  y1: number,
  blockH: number,
) {
  const holes: Hole[] = [];
  for (let i = 0; i < count; i++) {
    const a = +(tStart + i * (winW + postW)).toFixed(3);
    holes.push(opening(a, +(a + winW).toFixed(3), y0, y1));
  }
  const tEnd = +(tStart + count * winW + (count - 1) * postW).toFixed(3);

  const decorate = (
    f: Front,
    glazeFn: (front: Front, hole: Hole) => void = glazeClassroomWindow,
    addStoneHead = true,
  ) => {
    for (const h of holes) glazeFn(f, h);
    // Continuous projecting stone sill
    f.box(tStart - 0.06, tEnd + 0.06, y0 - 0.12, y0, 0, 0.09, SILL);
    if (!addStoneHead) return;
    // Outer stone corner blocks, intermediate post stone blocks, and non-overlapping stone lintels
    const earW = 0.14;
    f.box(tStart - earW, tStart, y1, y1 + blockH, 0, 0.062, STONE);
    f.box(tEnd, tEnd + earW, y1, y1 + blockH, 0, 0.062, STONE);
    for (let i = 0; i < count; i++) {
      const a = +(tStart + i * (winW + postW)).toFixed(3);
      const e = +(a + winW).toFixed(3);
      f.box(a, e, y1, y1 + 0.07, 0, 0.055, STONE);
      if (i + 1 < count) {
        f.box(e, +(e + postW).toFixed(3), y1, y1 + blockH, 0, 0.062, STONE);
      }
    }
  };

  return {holes, tStart, tEnd, decorate};
}

/** Patterned `greyBrick` spandrel panels between ground and first floor, each with a small projecting square. */
function addSpandrelPanels(f: Front, holes: readonly Hole[], y0 = 4.72, y1 = 5.50) {
  const my = (y0 + y1) / 2;
  for (const h of holes) {
    const a = h.t - h.w / 2 + 0.03;
    const e = h.t + h.w / 2 - 0.03;
    f.box(a, e, y0, y1, 0, 0.055, GREY_BRICK);
    f.box(h.t - 0.16, h.t + 0.16, my - 0.15, my + 0.15, 0.055, 0.110, BRICK);
  }
}

/**
 * Flat brick pier (`y = 0.96..9.85`, 5.5 cm proud) topped by a 3-stepped white `stone` cap
 * (`y = 9.46..10.36`) that breaks cleanly through the `y = 10.02..10.22` roof coping with zero overlap.
 */
function addPierWithSteppedCap(
  f: Front,
  tc: number,
  opts: {
    topW?: number;
    midW?: number;
    botW?: number;
    pierW?: number;
    wallTop?: number;
    capTop?: number;
    clampL?: number;
    clampR?: number;
    back?: number;
  } = {},
) {
  const {
    topW = 1.32,
    midW = 0.86,
    botW = 0.50,
    pierW = 1.00,
    wallTop = 10.02,
    capTop = 10.36,
    clampL = -Infinity,
    clampR = Infinity,
    back = -0.38,
  } = opts;
  const cl = (v: number) => Math.max(clampL, Math.min(clampR, v));
  const yBot = wallTop - 0.56;
  const yMid = wallTop - 0.37;
  const yHi = wallTop - 0.17;

  // Non-overlapping brick pier strips meeting the underside of each stone step
  const pL = cl(tc - pierW / 2);
  const pR = cl(tc + pierW / 2);
  const bL = cl(tc - botW / 2);
  const bR = cl(tc + botW / 2);
  const mL = cl(tc - midW / 2);
  const mR = cl(tc + midW / 2);
  const tL = cl(tc - topW / 2);
  const tR = cl(tc + topW / 2);

  if (bR > bL) f.box(bL, bR, 0.96, yBot, 0, 0.055, BRICK);
  if (bL > mL) f.box(mL, bL, 0.96, yMid, 0, 0.055, BRICK);
  if (mR > bR) f.box(bR, mR, 0.96, yMid, 0, 0.055, BRICK);
  if (mL > pL) f.box(pL, mL, 0.96, yHi, 0, 0.055, BRICK);
  if (pR > mR) f.box(mR, pR, 0.96, yHi, 0, 0.055, BRICK);

  // Three stepped stone tiers below wallTop + full-depth stone cap above wallTop
  if (bR > bL) f.box(bL, bR, yBot, yMid, 0, 0.115, STONE);
  if (mR > mL) f.box(mL, mR, yMid, yHi, 0, 0.120, STONE);
  if (tR > tL) {
    f.box(tL, tR, yHi, wallTop, 0, 0.125, STONE);
    solid(f, tL, tR, wallTop, capTop, back, 0.125, STONE);
  }
}

/**
 * Grey rainwater pipe (`copper`) with white collector box (`white`, `y = 9.18..9.44`) at `tHopper`,
 * slanted swan-neck elbow down to `tPipe`, and vertical downpipe with wall brackets to `y = -0.40`.
 */
function addRainwaterPipe(f: Front, tHopper: number, tPipe: number, yHopperTop = 9.40) {
  const oPipe = 0.130;
  const r = 0.042;
  f.box(tHopper - 0.13, tHopper + 0.13, yHopperTop - 0.26, yHopperTop, 0, 0.185, WHITE);
  slantedCylinder(f, [tHopper, yHopperTop - 0.26, oPipe], [tPipe, yHopperTop - 0.68, oPipe], r, COPPER);
  f.column(tPipe, oPipe, -0.40, yHopperTop - 0.68, r, COPPER, 8);
  for (const y of [0.35, 2.30, 4.35, 6.40, 8.35]) {
    solid(f, tPipe - 0.03, tPipe + 0.03, y - 0.02, y + 0.02, 0, oPipe + r + 0.008, COPPER);
  }
}

/** White signboard (`o = 0..0.06`) with extruded `red` `FRANKENDAEL` letters (`o = 0.06..0.115`). */
function addSchoolSignboard(f: Front, t0: number, t1: number, y0: number, y1: number, capH: number) {
  f.box(t0, t1, y0, y1, 0, 0.060, WHITE);
  const tc = (t0 + t1) / 2;
  const footY = (y0 + y1 - capH) / 2;
  letters(f, 'FRANKENDAEL', tc, footY, capH, (t1 - t0) * 0.86, 0.060, 0.115, RED);
}

/**
 * 1. South street front — west two-storey classroom wing (`v = 0.35, u = 0.35..20.27`, butt-jointed
 * against `westWall`'s 0.35 m slab at `u = 0.00..0.35`). Helper `ut(u) = u - 0.35` maps street `u` to `t`.
 */
function buildFrontLeftWing(b: BuildingTools) {
  const f = new Front(b, P(0.35, 0.35), P(20.27, 0.35)); // len = 19.92
  const ut = (u: number) => +(u - 0.35).toFixed(3);

  const bays = [1.58, 8.12, 14.54].map(uStart => ({
    gf: makeWindowRow(ut(uStart), 3, 1.32, 0.28, 1.24, 4.14, 0.38),
    ff: makeWindowRow(ut(uStart), 3, 1.32, 0.28, 5.72, 8.82, 0.26),
  }));
  const ventCenters = [3.84, 10.38, 16.80].map(ut);

  const allHoles: Hole[] = [
    ...plinthVentHoles(ventCenters),
    ...bays.flatMap(bay => [...bay.gf.holes, ...bay.ff.holes]),
  ];
  cutBrickWall(f, rect(0, 19.92, FOOT, 10.02), allHoles, 0.16);

  // Plinth and stone cap line across full u = 0.00..20.27 (t = -0.35..19.92, proud o > 0)
  addPlinthSegment(f, -0.35, 19.92, ventCenters);

  for (const bay of bays) {
    bay.gf.decorate(f);
    bay.ff.decorate(f);
    addSpandrelPanels(f, bay.gf.holes);
    // Small dark attic vent brick centered over each 3-window classroom bay + brick header frieze
    const midT = (bay.ff.tStart + bay.ff.tEnd) / 2;
    f.box(midT - 0.14, midT + 0.14, 9.32, 9.46, 0, 0.055, DARK);
    f.band(bay.ff.tStart - 0.22, bay.ff.tEnd + 0.22, 9.78, 9.90, 0.055, BRICK);
  }

  // Four flat brick piers with stepped white stone caps + cream-white roof coping between them
  addPierWithSteppedCap(f, ut(0.66), {topW: 1.44, clampL: -0.35}); // SW corner cap u = 0.00..1.38
  addPierWithSteppedCap(f, ut(7.06)); // Pier 1-2: top cap u = 6.40..7.72
  addPierWithSteppedCap(f, ut(13.58)); // Pier 2-3: top cap u = 12.92..14.24
  addPierWithSteppedCap(f, ut(19.92), {topW: 1.16, clampR: 19.92}); // Junction cap u = 19.34..20.27

  roofCoping(f, ut(1.38), ut(6.40), 10.02, 10.22);
  roofCoping(f, ut(7.72), ut(12.92), 10.02, 10.22);
  roofCoping(f, ut(14.24), ut(19.34), 10.02, 10.22);

  // Three grey rainwater pipes with white collector boxes (`rect/front-left.jpg`, `rect/front-left-2.jpg`)
  addRainwaterPipe(f, ut(6.62), ut(7.05));
  addRainwaterPipe(f, ut(13.12), ut(13.58));
  addRainwaterPipe(f, ut(19.68), ut(19.98));
}

/**
 * 2. Middle three-storey entrance block (`v = 0.00..6.45, u = 20.27..29.60`, top coping `y = 13.96`,
 * stepped stone caps `y = 14.06`).
 */
function buildEntranceMiddleBlock(b: BuildingTools) {
  const f = new Front(b, P(20.27, 0.00), P(29.60, 0.00)); // len = 9.33, t = u - 20.27
  const ut = (u: number) => +(u - 20.27).toFixed(3);

  // Three upper window pairs (`u = 21.12..23.14`, `23.92..25.94`, `26.72..28.74`) on 1st & 2nd floors
  const pairStarts = [21.12, 23.92, 26.72];
  const ffPairs = pairStarts.map(u0 => makeWindowRow(ut(u0), 2, 0.88, 0.26, 5.78, 8.42, 0.34));
  const sfPairs = pairStarts.map(u0 => makeWindowRow(ut(u0), 2, 0.88, 0.26, 9.98, 12.26, 0.30));

  // Ground-floor left paired window (`u = 21.12..23.14`, split by stone transom `y = 2.88..3.05`)
  const gfLeftLo = makeWindowRow(ut(21.12), 2, 0.88, 0.26, 1.20, 2.88, 0);
  const gfLeftHi = makeWindowRow(ut(21.12), 2, 0.88, 0.26, 3.05, 4.28, 0.36);

  // Flanking narrow 2-part windows around main entrance (`u = 24.08..24.68` and `u = 28.02..28.62`)
  const gfNarLLo = opening(ut(24.08), ut(24.68), 1.20, 2.88);
  const gfNarLHi = opening(ut(24.08), ut(24.68), 3.08, 4.28);
  const gfNarRLo = opening(ut(28.02), ut(28.62), 1.20, 2.88);
  const gfNarRHi = opening(ut(28.02), ut(28.62), 3.08, 4.28);

  // Main entrance portal (`u = 25.32..27.38, y = 0.06..4.38`) + basement grille under left narrow window
  const mainPortal = opening(ut(25.32), ut(27.38), 0.06, 4.38);
  const cellarGrille = opening(ut(24.16), ut(24.60), 0.20, 0.56);
  const leftPlinthVent = opening(ut(21.95), ut(22.19), 0.28, 0.50);

  const allHoles: Hole[] = [
    leftPlinthVent,
    cellarGrille,
    ...gfLeftLo.holes,
    ...gfLeftHi.holes,
    gfNarLLo,
    gfNarLHi,
    gfNarRLo,
    gfNarRHi,
    mainPortal,
    ...ffPairs.flatMap(p => p.holes),
    ...sfPairs.flatMap(p => p.holes),
  ];

  // Cut 0.35 m slabWall (`v = 0.00..0.35`; its side rims close the 0.35 m forward step cheeks!)
  cutBrickWall(f, rect(0, 9.33, FOOT, 13.78), allHoles, 0.23);

  // Plinth split cleanly on either side of the `u = 25.32..27.38` entrance portal
  f.slab(
    rect(0, ut(25.32), FOOT, 0.86),
    0,
    0.055,
    GREY_BRICK,
    [leftPlinthVent, cellarGrille].map(h => outline(h)),
  );
  f.face(outline(leftPlinthVent), [], -0.10, DARK);
  f.face(outline(cellarGrille), [], -0.10, DARK);
  f.band(0, ut(25.32), 0.86, 0.96, 0.085, SILL);
  addPlinthSegment(f, ut(27.38), 9.33);

  // Ground-floor left paired window + middle stone transom band (`y = 2.88..3.05`)
  gfLeftLo.decorate(
    f,
    (fr, h) => {
      glazeGridWindow(fr, h, 1, 1, {depth: 0.16});
      solid(fr, h.t - h.w / 2 + 0.068, h.t + h.w / 2 - 0.068, 1.62, 1.66, -0.16, -0.130, WHITE);
    },
    false,
  );
  f.box(ut(21.12), ut(22.00), 2.88, 3.05, 0, 0.075, STONE);
  f.box(ut(22.26), ut(23.14), 2.88, 3.05, 0, 0.075, STONE);
  gfLeftHi.decorate(f, (fr, h) => glazeGridWindow(fr, h, 1, 1, {depth: 0.16}), true);

  // Flanking narrow entrance windows + stone sills, stone middle transoms, and fluted stone friezes
  for (const h of [gfNarLLo, gfNarLHi, gfNarRLo, gfNarRHi]) {
    glazeGridWindow(f, h, 1, 1, {depth: 0.16});
  }
  for (const [u0, u1] of [
    [24.08, 24.68],
    [28.02, 28.62],
  ] as const) {
    f.box(ut(u0) - 0.10, ut(u1) + 0.10, 1.06, 1.20, 0, 0.09, SILL);
    f.box(ut(u0) - 0.03, ut(u1) + 0.03, 2.88, 3.08, 0, 0.075, STONE);
    f.box(ut(u0), ut(u1), 4.28, 4.35, 0, 0.055, STONE);
  }
  // Outer stone corner ears + carved stone frieze/corbel blocks flanking the high 4-pane fanlight
  f.box(ut(23.94), ut(24.08), 4.28, 4.64, 0, 0.065, STONE);
  f.box(ut(28.62), ut(28.76), 4.28, 4.64, 0, 0.065, STONE);
  f.box(ut(24.68), ut(25.32), 3.92, 4.28, 0, 0.058, STONE);
  f.box(ut(24.68), ut(25.44), 4.28, 4.64, 0, 0.075, STONE);
  f.box(ut(27.38), ut(28.02), 3.92, 4.28, 0, 0.058, STONE);
  f.box(ut(27.26), ut(28.02), 4.28, 4.64, 0, 0.075, STONE);
  f.box(ut(25.44), ut(27.26), 4.38, 4.50, 0, 0.060, STONE);

  // Main recessed dark-red double entrance door + shallow 4-pane fanlight
  buildMainEntrancePortal(f, mainPortal);

  // White school signboard (`y = 4.85..5.48`) with solid red `FRANKENDAEL` letters
  addSchoolSignboard(f, ut(23.96), ut(28.74), 4.85, 5.48, 0.34);

  // First-floor and second-floor paired windows + patterned spandrel panels (`y = 8.94..9.78`)
  for (const p of ffPairs) {
    p.decorate(f, (fr, h) => glazeEntranceUpperWindow(fr, h, true, 0.16), true);
    addSpandrelPanels(f, p.holes, 8.94, 9.78);
  }
  for (const p of sfPairs) {
    p.decorate(f, (fr, h) => glazeEntranceUpperWindow(fr, h, false, 0.16), true);
  }
  // Patterned panel under left 1st-floor pair (the signboard occupies the middle & right bays)
  addSpandrelPanels(f, ffPairs[0].holes, 4.80, 5.54);

  // Slanted copper flagpole anchored on the right window-pair central post (`u = 27.73`)
  const poleT = ut(27.73);
  solid(f, poleT - 0.08, poleT + 0.08, 5.88, 6.08, 0, 0.14, COPPER);
  slantedCylinder(f, [poleT, 5.96, 0.10], [poleT - 0.10, 12.45, 2.05], 0.034, COPPER, 8);
  for (const s of [-1, 1]) {
    solid(f, poleT + s * 0.09 - 0.04, poleT + s * 0.09 + 0.04, 6.72, 6.82, 0, 0.08, COPPER);
    slantedCylinder(f, [poleT + s * 0.09, 6.77, 0.06], [poleT - 0.02, 7.36, 0.52], 0.016, COPPER, 6);
  }

  // Stepped white stone caps at the 3-storey roof edge (`y = 12.86..14.06`) + cream-white coping
  // Left & right L-shaped corner caps (closed 6-sided solids wrapping the 0.35 m forward step)
  solid(f, -0.08, 0.34, 12.86, 13.55, -0.38, 0.12, STONE);
  solid(f, -0.08, 0.88, 13.55, 13.78, -0.38, 0.12, STONE);
  solid(f, -0.08, 0.88, 13.78, 14.06, -0.38, 0.12, STONE);

  solid(f, 8.99, 9.41, 12.86, 13.55, -0.38, 0.12, STONE);
  solid(f, 8.45, 9.41, 13.55, 13.78, -0.38, 0.12, STONE);
  solid(f, 8.45, 9.41, 13.78, 14.06, -0.38, 0.12, STONE);

  // Two inner T-shaped pier caps (`u = 23.05..24.01` and `u = 25.85..26.81`)
  for (const tc of [ut(23.53), ut(26.33)]) {
    f.box(tc - 0.20, tc + 0.20, 13.02, 13.55, 0, 0.115, STONE);
    f.box(tc - 0.48, tc + 0.48, 13.55, 13.78, 0, 0.120, STONE);
    solid(f, tc - 0.48, tc + 0.48, 13.78, 14.06, -0.38, 0.120, STONE);
  }

  roofCoping(f, 0.88, ut(23.05), 13.78, 13.96);
  roofCoping(f, ut(24.01), ut(25.85), 13.78, 13.96);
  roofCoping(f, ut(26.81), 8.45, 13.78, 13.96);

  // Upper 3rd-storey side and rear walls above the `y = 10.02` 2-storey roof (`v = 0.35..6.45`)
  const westUp = new Front(b, P(20.27, 6.10), P(20.27, 0.35)); // len = 5.75
  cutBrickWall(westUp, rect(0, 5.75, 9.85, 13.78), [], 0.14);
  solid(westUp, 5.20, 5.72, 13.55, 14.06, -0.38, 0.12, STONE); // Corner L-cap return
  roofCoping(westUp, 0.03, 5.20, 13.78, 13.96);

  const eastUp = new Front(b, P(29.60, 0.35), P(29.60, 6.10)); // len = 5.75
  cutBrickWall(eastUp, rect(0, 5.75, 9.85, 13.78), [], 0.14);
  solid(eastUp, 0.03, 0.55, 13.55, 14.06, -0.38, 0.12, STONE); // Corner L-cap return
  roofCoping(eastUp, 0.55, 5.72, 13.78, 13.96);

  // North upper wall (`v = 6.45, u = 29.60..20.27`: no photo)
  const northUp = new Front(b, P(29.60, 6.45), P(20.27, 6.45)); // len = 9.33
  const rear3fWins = [
    opening(1.60, 2.60, 10.20, 12.26),
    opening(4.16, 5.16, 10.20, 12.26),
    opening(6.72, 7.72, 10.20, 12.26),
  ];
  cutBrickWall(northUp, rect(0, 9.33, 9.85, 13.78), rear3fWins, 0.16);
  for (const h of rear3fWins) glazeGridWindow(northUp, h, 1, 2, {sill: true});
  roofCoping(northUp, -0.08, 9.41, 13.78, 13.96);
}

/** Main recessed dark-red double entrance door (`y = 0.06..2.72`) under shallow 4-pane fanlight (`2.88..4.38`). */
function buildMainEntrancePortal(f: Front, portal: Hole) {
  const t0 = portal.t - portal.w / 2;
  const t1 = portal.t + portal.w / 2;
  // Stone threshold step
  f.box(t0 - 0.08, t1 + 0.08, FOOT, 0.06, 0, 0.16, SILL);
  // Broad white transom beam bridging shallow fanlight (-0.06) to deep recessed doors (-0.23)
  solid(f, t0, t1, 2.72, 2.88, -0.23, -0.06, WHITE);

  // Upper 4-pane fanlight at o = -0.12
  const fDepth = 0.12;
  const fBar = 0.075;
  f.face(rect(t0, t1, 2.88, 4.38), [], -fDepth, GLASS);
  solid(f, t0, t0 + fBar, 2.88, 4.38, -fDepth, -fDepth + 0.056, WHITE);
  solid(f, t1 - fBar, t1, 2.88, 4.38, -fDepth, -fDepth + 0.056, WHITE);
  solid(f, t0 + fBar, t1 - fBar, 4.38 - fBar, 4.38, -fDepth, -fDepth + 0.056, WHITE);
  const innerW = t1 - t0 - 2 * fBar;
  for (let i = 1; i < 4; i++) {
    const mt = t0 + fBar + (innerW * i) / 4;
    solid(f, mt - 0.024, mt + 0.024, 2.88, 4.38 - fBar, -fDepth, -fDepth + 0.030, WHITE);
  }

  // Lower recessed dark-red double doors at o = -0.22 (no opaque sheet placed behind door glass)
  const dDepth = 0.22;
  const jBar = 0.078;
  solid(f, t0, t0 + jBar, 0.06, 2.72, -dDepth, -dDepth + 0.058, WHITE);
  solid(f, t1 - jBar, t1, 0.06, 2.72, -dDepth, -dDepth + 0.058, WHITE);

  const mid = (t0 + t1) / 2;
  for (const [la, le, s] of [
    [t0 + jBar, mid - 0.004, -1],
    [mid + 0.004, t1 - jBar, 1],
  ] as const) {
    const stile = 0.13;
    const ga = la + stile;
    const ge = le - stile;
    solid(f, la, ga, 0.06, 2.72, -dDepth, -dDepth + 0.048, RED);
    solid(f, ge, le, 0.06, 2.72, -dDepth, -dDepth + 0.048, RED);
    solid(f, ga, ge, 0.06, 1.02, -dDepth, -dDepth + 0.042, RED);
    solid(f, ga, ge, 2.52, 2.72, -dDepth, -dDepth + 0.048, RED);
    f.face(rect(ga, ge, 1.02, 2.52), [], -dDepth + 0.010, GLASS);
    for (const gy of [1.52, 2.02]) {
      solid(f, ga, ge, gy - 0.018, gy + 0.018, -dDepth + 0.010, -dDepth + 0.040, RED);
    }
    solid(f, mid + s * 0.05 - 0.015, mid + s * 0.05 + 0.015, 0.98, 1.16, -dDepth + 0.048, -dDepth + 0.085, COPPER);
  }
}

/**
 * 3 & 10b. South street front — east two-storey classroom wing (`v = 0.35, u = 29.60..52.08`),
 * secondary dark-red door at `u = 43.58..44.86`, and east neighbour-hidden party wall (`u = 52.08`).
 */
function buildFrontRightWingAndEastPartyWall(b: BuildingTools) {
  const f = new Front(b, P(29.60, 0.35), P(52.08, 0.35)); // len = 22.48, t = u - 29.60
  const ut = (u: number) => +(u - 29.60).toFixed(3);

  const bay4 = {
    gf: makeWindowRow(ut(30.96), 3, 1.30, 0.28, 1.24, 4.14, 0.38),
    ff: makeWindowRow(ut(30.96), 3, 1.30, 0.28, 5.72, 8.82, 0.26),
  };
  const bay5 = {
    gf: makeWindowRow(ut(37.22), 3, 1.32, 0.28, 1.24, 4.14, 0.38),
    ff: makeWindowRow(ut(37.22), 3, 1.32, 0.28, 5.72, 8.82, 0.26),
  };
  const bay6 = {
    gf: makeWindowRow(ut(45.90), 3, 1.30, 0.28, 1.24, 4.14, 0.38),
    ff: makeWindowRow(ut(45.90), 3, 1.30, 0.28, 5.72, 8.82, 0.26),
  };

  // Secondary dark-red door (`u = 43.58..44.86`) + single 1st-floor classroom window above it
  const secDoor = opening(ut(43.58), ut(44.86), 0.06, 4.18);
  const secUpper = makeWindowRow(ut(43.58), 1, 1.28, 0, 5.72, 8.82, 0.26);

  const ventsL = [33.19, 39.48].map(ut);
  const ventsR = [48.13].map(ut);

  const allHoles: Hole[] = [
    ...plinthVentHoles([...ventsL, ...ventsR]),
    ...bay4.gf.holes,
    ...bay4.ff.holes,
    ...bay5.gf.holes,
    ...bay5.ff.holes,
    secDoor,
    ...secUpper.holes,
    ...bay6.gf.holes,
    ...bay6.ff.holes,
  ];
  cutBrickWall(f, rect(0, 22.48, FOOT, 10.02), allHoles, 0.23);

  // Plinth split around the `u = 43.58..44.86` secondary entrance door
  addPlinthSegment(f, 0, ut(43.58), ventsL);
  addPlinthSegment(f, ut(44.86), 22.48, ventsR);

  for (const bay of [bay4, bay5, bay6]) {
    bay.gf.decorate(f);
    bay.ff.decorate(f);
    addSpandrelPanels(f, bay.gf.holes);
    const midT = (bay.ff.tStart + bay.ff.tEnd) / 2;
    f.box(midT - 0.14, midT + 0.14, 9.32, 9.46, 0, 0.055, DARK);
    f.band(bay.ff.tStart - 0.22, bay.ff.tEnd + 0.22, 9.78, 9.90, 0.055, BRICK);
  }

  // Secondary dark-red glazed door + transom light + spandrel + upper single window
  buildSecondaryDoor(f, secDoor);
  f.box(ut(43.58) - 0.14, ut(43.58), 4.18, 4.54, 0, 0.062, STONE);
  f.box(ut(44.86), ut(44.86) + 0.14, 4.18, 4.54, 0, 0.062, STONE);
  f.box(ut(43.58), ut(44.86), 4.18, 4.25, 0, 0.055, STONE);
  addSpandrelPanels(f, [secDoor]);
  secUpper.decorate(f);
  f.band(ut(43.40), ut(45.90), 9.78, 9.90, 0.055, BRICK);

  // Four stepped white stone pier caps (no cap between secondary door and Bay 6, matching `photos/east-end.jpg`)
  addPierWithSteppedCap(f, ut(29.96), {topW: 1.12, clampL: 0}); // u = 29.60..30.52
  addPierWithSteppedCap(f, ut(36.32)); // u = 35.66..36.98
  addPierWithSteppedCap(f, ut(42.66)); // u = 42.00..43.32
  addPierWithSteppedCap(f, ut(51.42), {topW: 1.32, clampR: 22.48}); // u = 50.76..52.08

  roofCoping(f, ut(30.52), ut(35.66), 10.02, 10.22);
  roofCoping(f, ut(36.98), ut(42.00), 10.02, 10.22);
  roofCoping(f, ut(43.32), ut(50.76), 10.02, 10.22);

  // Three grey rainwater pipes with white collector boxes (mirrored: hopper on right, pipe on left)
  addRainwaterPipe(f, ut(30.04), ut(29.86));
  addRainwaterPipe(f, ut(36.66), ut(36.28));
  addRainwaterPipe(f, ut(43.12), ut(42.72));

  // East end party wall hidden by neighbour (`u = 52.08, v = 0.70..9.40`: no photo)
  const eastParty = new Front(b, P(52.08, 0.70), P(52.08, 9.40)); // len = 8.70
  cutBrickWall(eastParty, rect(0, 8.70, FOOT, 10.02), [], 0.14);
  roofCoping(eastParty, 0.04, 8.66, 10.02, 10.22, -0.35, 0.05);
}

/** Secondary recessed single dark-red glazed door (`y = 0.06..2.76`) under shallow transom (`2.90..4.18`). */
function buildSecondaryDoor(f: Front, hole: Hole) {
  const t0 = hole.t - hole.w / 2;
  const t1 = hole.t + hole.w / 2;
  f.box(t0 - 0.06, t1 + 0.06, FOOT, 0.06, 0, 0.15, SILL);
  solid(f, t0, t1, 2.76, 2.90, -0.23, -0.06, WHITE);

  // Shallow upper transom light
  const fDepth = 0.12;
  const bar = 0.072;
  f.face(rect(t0, t1, 2.90, 4.18), [], -fDepth, GLASS);
  solid(f, t0, t0 + bar, 2.90, 4.18, -fDepth, -fDepth + 0.054, WHITE);
  solid(f, t1 - bar, t1, 2.90, 4.18, -fDepth, -fDepth + 0.054, WHITE);
  solid(f, t0 + bar, t1 - bar, 4.18 - bar, 4.18, -fDepth, -fDepth + 0.054, WHITE);

  // Deeply recessed single dark-red glazed door
  const dDepth = 0.22;
  const jBar = 0.075;
  solid(f, t0, t0 + jBar, 0.06, 2.76, -dDepth, -dDepth + 0.056, WHITE);
  solid(f, t1 - jBar, t1, 0.06, 2.76, -dDepth, -dDepth + 0.056, WHITE);
  const la = t0 + jBar;
  const le = t1 - jBar;
  const stile = 0.14;
  solid(f, la, la + stile, 0.06, 2.76, -dDepth, -dDepth + 0.048, RED);
  solid(f, le - stile, le, 0.06, 2.76, -dDepth, -dDepth + 0.048, RED);
  solid(f, la + stile, le - stile, 0.06, 0.96, -dDepth, -dDepth + 0.042, RED);
  solid(f, la + stile, le - stile, 2.54, 2.76, -dDepth, -dDepth + 0.048, RED);
  f.face(rect(la + stile, le - stile, 0.96, 2.54), [], -dDepth + 0.010, GLASS);
  solid(f, la + stile, le - stile, 1.43, 1.47, -dDepth + 0.010, -dDepth + 0.040, RED);
  solid(f, la + 0.08, la + 0.11, 1.02, 1.18, -dDepth + 0.048, -dDepth + 0.085, COPPER);
}

/**
 * 4. West side wall towards the lawn (`u = 0.00, v = 23.56..0.35`, `len = 23.21`, `t = 23.56 - v`),
 * including the two 3-window classroom bays, single-window bay, stepped-up south-west parapet,
 * corner `FRANKENDAEL` signboard, and four rainwater pipes.
 */
function buildWestLawnElevation(b: BuildingTools) {
  const f = new Front(b, P(0.00, 23.56), P(0.00, 0.35)); // len = 23.21, t = 23.56 - v

  const wBay1 = {
    gf: makeWindowRow(1.26, 3, 1.34, 0.28, 1.24, 4.14, 0.38),
    ff: makeWindowRow(1.26, 3, 1.34, 0.28, 5.72, 8.82, 0.26),
  };
  const wBay2 = {
    gf: makeWindowRow(7.82, 3, 1.34, 0.28, 1.24, 4.14, 0.38),
    ff: makeWindowRow(7.82, 3, 1.34, 0.28, 5.72, 8.82, 0.26),
  };
  const wSingle = {
    gf: makeWindowRow(14.38, 1, 1.34, 0, 1.24, 4.14, 0.38),
    ff: makeWindowRow(14.38, 1, 1.34, 0, 5.72, 8.82, 0.26),
  };
  const vents = [3.55, 8.65, 11.73];

  // Stepped wall ring with y = 10.46 elevated parapet across the south-west blank flank (t = 17.56..22.42)
  const westRing: P2[] = [
    [0, FOOT],
    [23.21, FOOT],
    [23.21, 10.02],
    [22.42, 10.02],
    [22.42, 10.46],
    [17.56, 10.46],
    [17.56, 10.02],
    [0, 10.02],
  ];
  const allHoles: Hole[] = [
    ...plinthVentHoles(vents),
    ...wBay1.gf.holes,
    ...wBay1.ff.holes,
    ...wBay2.gf.holes,
    ...wBay2.ff.holes,
    ...wSingle.gf.holes,
    ...wSingle.ff.holes,
  ];
  cutBrickWall(f, westRing, allHoles, 0.16);

  addPlinthSegment(f, 0, 23.21, vents);

  for (const bay of [wBay1, wBay2, wSingle]) {
    bay.gf.decorate(f);
    bay.ff.decorate(f);
    addSpandrelPanels(f, bay.gf.holes);
  }
  for (const bay of [wBay1, wBay2]) {
    const midT = (bay.ff.tStart + bay.ff.tEnd) / 2;
    f.box(midT - 0.14, midT + 0.14, 9.32, 9.46, 0, 0.055, DARK);
    f.band(bay.ff.tStart - 0.20, bay.ff.tEnd + 0.20, 9.78, 9.90, 0.055, BRICK);
  }
  f.band(14.18, 15.92, 9.78, 9.90, 0.055, BRICK);
  f.band(17.75, 22.25, 10.18, 10.30, 0.055, BRICK);

  // Corner `FRANKENDAEL` signboard on the south-west blank flank (`rect/west.jpg` t = 20.38..22.82)
  addSchoolSignboard(f, 20.38, 22.82, 3.04, 3.48, 0.22);

  // Five stepped stone pier caps + copings (avoiding corner overlap with `frontLeft` at t = 22.83..23.21)
  addPierWithSteppedCap(f, 0.50, {topW: 1.12, clampL: 0}); // NW corner cap t = 0..1.06
  addPierWithSteppedCap(f, 6.83); // t = 6.17..7.49
  addPierWithSteppedCap(f, 13.30, {topW: 1.20}); // t = 12.70..13.90
  addPierWithSteppedCap(f, 17.07, {topW: 0.98, midW: 0.72, botW: 0.44, wallTop: 10.46, capTop: 10.74}); // Step-up cap
  addPierWithSteppedCap(f, 22.80, {topW: 0.80, clampR: 22.82, back: -0.35}); // SW corner return cap

  roofCoping(f, 1.06, 6.17, 10.02, 10.22);
  roofCoping(f, 7.49, 12.70, 10.02, 10.22);
  roofCoping(f, 13.90, 16.58, 10.02, 10.22);
  roofCoping(f, 17.56, 22.42, 10.46, 10.66);

  // Four grey rainwater pipes with white collector boxes (`rect/west.jpg`, `rect/west-2.jpg`)
  addRainwaterPipe(f, 0.86, 0.52);
  addRainwaterPipe(f, 6.38, 6.88);
  addRainwaterPipe(f, 12.90, 13.38);
  addRainwaterPipe(f, 17.94, 17.50);
}

/**
 * 5 & 6. West wing rear/playground walls ("no photo"):
 * north end wall (`v = 23.56, u = 12.09..0.35`), north-east `y = 8.58` step-down notch
 * (`u = 7.60..12.09, v = 18.85..23.56`), and east playground wall (`u = 12.09, v = 9.75..23.21`).
 */
function buildWestWingRearWalls(b: BuildingTools) {
  // North end wall (`v = 23.56, u = 12.09..0.35`, len = 11.74, t = 12.09 - u: no photo)
  const wNorth = new Front(b, P(12.09, 23.56), P(0.35, 23.56));
  const wnLowGf = makeWindowRow(0.95, 2, 1.16, 0.28, 1.24, 3.80, 0);
  const wnLowFf = makeWindowRow(0.95, 2, 1.16, 0.28, 5.10, 7.68, 0);
  const wnHiGf = makeWindowRow(5.65, 3, 1.24, 0.28, 1.24, 4.14, 0);
  const wnHiFf = makeWindowRow(5.65, 3, 1.24, 0.28, 5.72, 8.82, 0);

  const wnRing: P2[] = [
    [0, FOOT],
    [11.74, FOOT],
    [11.74, 10.02],
    [4.49, 10.02],
    [4.49, 8.58],
    [0, 8.58],
  ];
  cutBrickWall(
    wNorth,
    wnRing,
    [...wnLowGf.holes, ...wnLowFf.holes, ...wnHiGf.holes, ...wnHiFf.holes],
    0.16,
  );
  addPlinthSegment(wNorth, 0, 11.74);
  for (const r of [wnLowGf, wnLowFf, wnHiGf, wnHiFf]) r.decorate(wNorth, glazeClassroomWindow, false);
  roofCoping(wNorth, -0.08, 4.49, 8.58, 8.74);
  roofCoping(wNorth, 4.49, 11.71, 10.02, 10.22);

  // Upper step walls around the `y = 8.58` NE notch (`y = 8.42..10.02`: no photo)
  const notchS = new Front(b, P(11.74, 18.85), P(7.60, 18.85)); // len = 4.14
  cutBrickWall(notchS, rect(0, 4.14, 8.42, 10.02), [], 0.14);
  roofCoping(notchS, 0, 4.22, 10.02, 10.22);

  const notchE = new Front(b, P(7.60, 18.85), P(7.60, 23.21)); // len = 4.36
  cutBrickWall(notchE, rect(0, 4.36, 8.42, 10.02), [], 0.14);
  roofCoping(notchE, 0.03, 4.33, 10.02, 10.22);

  // West wing east playground wall (`u = 12.09, v = 13.59..23.21`, len = 9.62, t = v - 13.59: no photo)
  const wEast = new Front(b, P(12.09, 13.59), P(12.09, 23.21));
  const weHiGf = makeWindowRow(0.65, 3, 1.16, 0.26, 1.24, 4.14, 0);
  const weHiFf = makeWindowRow(0.65, 3, 1.16, 0.26, 5.72, 8.82, 0);
  const weLoGf = makeWindowRow(6.05, 2, 1.16, 0.28, 1.24, 3.80, 0);
  const weLoFf = makeWindowRow(6.05, 2, 1.16, 0.28, 5.10, 7.68, 0);

  const weRing: P2[] = [
    [0, FOOT],
    [9.62, FOOT],
    [9.62, 8.58],
    [5.26, 8.58],
    [5.26, 10.02],
    [0, 10.02],
  ];
  cutThinWall(wEast, weRing, [...weHiGf.holes, ...weHiFf.holes, ...weLoGf.holes, ...weLoFf.holes], 0.16);
  addPlinthSegment(wEast, 0, 9.62);
  for (const r of [weHiGf, weHiFf, weLoGf, weLoFf]) r.decorate(wEast, glazeClassroomWindow, false);
  roofCoping(wEast, 0, 5.26, 10.02, 10.22);
  roofCoping(wEast, 5.26, 9.59, 8.58, 8.74);

  // Upper step wall of west wing above the `y = 8.58` west rear corridor (`u = 12.09, v = 9.75..13.59`: no photo)
  const wEastUp = new Front(b, P(12.09, 9.75), P(12.09, 13.59)); // len = 3.84
  cutBrickWall(wEastUp, rect(0, 3.84, 8.42, 10.02), [], 0.14);
  roofCoping(wEastUp, 0, 3.84, 10.02, 10.22);
}

/**
 * 7, 8 & 9. Rear corridors (`y = 8.58`), central two-storey rear projection (`u = 23.46..29.60,
 * v = 9.75..16.86, y = 10.02`), and upper main rear step walls (`v = 9.75`): all "no photo", kept
 * simple with two storeys of tall white school windows.
 */
function buildRearCorridorsAndCenterBlock(b: BuildingTools) {
  // West rear corridor north wall (`v = 13.59, u = 23.46..12.09`, len = 11.37: no photo)
  const corrW = new Front(b, P(23.46, 13.59), P(12.09, 13.59));
  const cw1Gf = makeWindowRow(0.95, 3, 1.18, 0.26, 1.24, 3.80, 0);
  const cw1Ff = makeWindowRow(0.95, 3, 1.18, 0.26, 5.10, 7.68, 0);
  const cw2Gf = makeWindowRow(6.35, 3, 1.18, 0.26, 1.24, 3.80, 0);
  const cw2Ff = makeWindowRow(6.35, 3, 1.18, 0.26, 5.10, 7.68, 0);
  cutBrickWall(corrW, rect(0, 11.37, FOOT, 8.58), [...cw1Gf.holes, ...cw1Ff.holes, ...cw2Gf.holes, ...cw2Ff.holes], 0.16);
  addPlinthSegment(corrW, 0, 11.37);
  for (const r of [cw1Gf, cw1Ff, cw2Gf, cw2Ff]) r.decorate(corrW, glazeClassroomWindow, false);
  roofCoping(corrW, 0.03, 11.34, 8.58, 8.74);

  // Upper main rear step wall behind west corridor (`v = 9.75, u = 23.46..12.09, y = 8.42..10.02`: no photo)
  const mainUpW = new Front(b, P(23.46, 9.75), P(12.09, 9.75));
  cutBrickWall(mainUpW, rect(0, 11.37, 8.42, 10.02), [], 0.14);
  roofCoping(mainUpW, 0.03, 11.34, 10.02, 10.22);

  // Central rear 2-storey block — west wall (`u = 23.46, v = 16.51..9.75`, len = 6.76: no photo)
  const cenW = new Front(b, P(23.46, 16.51), P(23.46, 9.75));
  const cenWGf = makeWindowRow(0.82, 1, 1.24, 0, 1.24, 4.14, 0);
  const cenWFf = makeWindowRow(0.82, 1, 1.24, 0, 5.72, 8.82, 0);
  const cenWRing: P2[] = [
    [0, FOOT],
    [2.92, FOOT],
    [2.92, 8.42],
    [6.76, 8.42],
    [6.76, 10.02],
    [0, 10.02],
  ];
  cutThinWall(cenW, cenWRing, [...cenWGf.holes, ...cenWFf.holes], 0.16);
  addPlinthSegment(cenW, -0.35, 2.92);
  cenWGf.decorate(cenW, glazeClassroomWindow, false);
  cenWFf.decorate(cenW, glazeClassroomWindow, false);
  roofCoping(cenW, 0.03, 6.73, 10.02, 10.22);

  // Central rear 2-storey block — north wall (`v = 16.86, u = 29.60..23.46`, len = 6.14: no photo)
  const cenN = new Front(b, P(29.60, 16.86), P(23.46, 16.86));
  const cenNGf = makeWindowRow(0.92, 3, 1.24, 0.28, 1.24, 4.14, 0);
  const cenNFf = makeWindowRow(0.92, 3, 1.24, 0.28, 5.72, 8.82, 0);
  cutBrickWall(cenN, rect(0, 6.14, FOOT, 10.02), [...cenNGf.holes, ...cenNFf.holes], 0.16);
  addPlinthSegment(cenN, 0, 6.14);
  cenNGf.decorate(cenN, glazeClassroomWindow, false);
  cenNFf.decorate(cenN, glazeClassroomWindow, false);
  roofCoping(cenN, -0.08, 6.22, 10.02, 10.22);

  // Central rear 2-storey block — east wall (`u = 29.60, v = 9.75..16.51`, len = 6.76: no photo)
  const cenE = new Front(b, P(29.60, 9.75), P(29.60, 16.51));
  const cenEGf = makeWindowRow(4.70, 1, 1.24, 0, 1.24, 4.14, 0);
  const cenEFf = makeWindowRow(4.70, 1, 1.24, 0, 5.72, 8.82, 0);
  const cenERing: P2[] = [
    [0, 8.42],
    [3.83, 8.42],
    [3.83, FOOT],
    [6.76, FOOT],
    [6.76, 10.02],
    [0, 10.02],
  ];
  cutThinWall(cenE, cenERing, [...cenEGf.holes, ...cenEFf.holes], 0.16);
  addPlinthSegment(cenE, 3.83, 7.11);
  cenEGf.decorate(cenE, glazeClassroomWindow, false);
  cenEFf.decorate(cenE, glazeClassroomWindow, false);
  roofCoping(cenE, 0.03, 6.73, 10.02, 10.22);

  // East rear corridor north wall (`v = 13.58, u = 42.71..29.60`, len = 13.11: no photo)
  const corrE = new Front(b, P(42.71, 13.58), P(29.60, 13.58));
  const ce1Gf = makeWindowRow(1.40, 3, 1.24, 0.28, 1.24, 3.80, 0);
  const ce1Ff = makeWindowRow(1.40, 3, 1.24, 0.28, 5.10, 7.68, 0);
  const ce2Gf = makeWindowRow(7.43, 3, 1.24, 0.28, 1.24, 3.80, 0);
  const ce2Ff = makeWindowRow(7.43, 3, 1.24, 0.28, 5.10, 7.68, 0);
  cutBrickWall(corrE, rect(0, 13.11, FOOT, 8.58), [...ce1Gf.holes, ...ce1Ff.holes, ...ce2Gf.holes, ...ce2Ff.holes], 0.16);
  addPlinthSegment(corrE, 0, 13.11);
  for (const r of [ce1Gf, ce1Ff, ce2Gf, ce2Ff]) r.decorate(corrE, glazeClassroomWindow, false);
  roofCoping(corrE, -0.08, 13.08, 8.58, 8.74);

  // East rear corridor east end wall above the 1-storey gym roof (`u = 42.71, v = 9.75..13.23`: no photo)
  const corrEEnd = new Front(b, P(42.71, 9.75), P(42.71, 13.23)); // len = 3.48
  cutBrickWall(corrEEnd, rect(0, 3.48, 5.50, 8.58), [], 0.14);
  roofCoping(corrEEnd, 0.03, 3.45, 8.58, 8.74);

  // Upper main rear step wall behind gym and east corridor (`v = 9.75, u = 52.08..29.60`, len = 22.48: no photo)
  const mainUpE = new Front(b, P(52.08, 9.75), P(29.60, 9.75));
  const mainUpERing: P2[] = [
    [0, 5.50],
    [9.37, 5.50],
    [9.37, 8.42],
    [22.48, 8.42],
    [22.48, 10.02],
    [0, 10.02],
  ];
  cutBrickWall(mainUpE, mainUpERing, [], 0.14);
  roofCoping(mainUpE, 0, 22.45, 10.02, 10.22);
}

/**
 * 10a. One-storey rear-east gym (`u = 42.71..52.10, v = 9.75..24.27`, eaves `y = 5.64`,
 * half-hipped `ochre` red-tile roof rising to `y = 8.02` at `u = 47.41, v = 9.70..19.61`: no photo).
 */
function buildEastGym(b: BuildingTools) {
  // Gym west playground wall (`u = 42.71, v = 24.27..13.58`, len = 10.69: no photo)
  const gymW = new Front(b, P(42.71, 24.27), P(42.71, 13.58));
  const gymWWins: Hole[] = [1.45, 3.65, 5.85, 8.05].map(a => opening(a, a + 1.40, 2.15, 4.75));
  cutThinWall(gymW, rect(0, 10.69, FOOT, 5.76), gymWWins, 0.16);
  addPlinthSegment(gymW, 0, 10.69);
  for (const h of gymWWins) glazeGridWindow(gymW, h, 2, 3, {sill: true});
  gymW.box(-0.08, 10.69, 5.56, 5.74, 0, 0.08, WHITE); // West white eaves gutter fascia

  // Gym north garden wall (`v = 24.27, u = 52.10..43.06`, len = 9.04, butt-jointed at u = 43.06: no photo)
  const gymN = new Front(b, P(52.10, 24.27), P(43.06, 24.27));
  const gymNWins: Hole[] = [1.30, 3.75, 6.20].map(a => opening(a, a + 1.50, 2.15, 4.75));
  cutBrickWall(gymN, rect(0, 9.04, FOOT, 5.76), gymNWins, 0.16);
  addPlinthSegment(gymN, 0, 9.39);
  for (const h of gymNWins) glazeGridWindow(gymN, h, 2, 3, {sill: true});
  gymN.box(-0.06, 9.39, 5.56, 5.74, 0, 0.08, WHITE); // North white eaves gutter fascia

  // Gym east boundary wall (`u = 52.10, v = 9.75..23.92`, len = 14.17: no photo)
  const gymE = new Front(b, P(52.10, 9.75), P(52.10, 23.92));
  cutBrickWall(gymE, rect(0, 14.17, FOOT, 5.76), [], 0.14);
  gymE.box(0, 14.52, 5.56, 5.74, 0, 0.06, WHITE);

  // Closed half-hipped red-tile roof (`ochre`), hipped on the north playground end and engaged into `v = 9.75`
  const sw = pt3(42.62, 5.74, 9.70);
  const se = pt3(52.17, 5.74, 9.70);
  const ne = pt3(52.17, 5.74, 24.36);
  const nw = pt3(42.62, 5.74, 24.36);
  const rs = pt3(47.40, 8.02, 9.70);
  const rn = pt3(47.40, 8.02, 19.58);

  hull(b, [
    [[sw, nw, rn, rs], OCHRE],
    [[se, rs, rn, ne], OCHRE],
    [[nw, ne, rn], OCHRE],
    [[sw, rs, se], BRICK],
    [[sw, se, ne, nw], SLATE],
  ]);
}

/**
 * 11. Non-overlapping `slate` flat roof decks (each ending 5 cm inside the outer face of its exterior
 * walls) and small rooftop skylight curbs visible in `aerial-north-up.jpg`.
 */
function buildFlatRoofsAndSkylights(b: BuildingTools) {
  // Three-storey entrance block roof (`u = 20.27..29.60, v = 0.00..6.45`, y = 13.52..13.70)
  flatRoofBox(b, 20.32, 29.55, 0.05, 6.40, 13.52, 13.70);

  // Main `y = 10.0` two-storey flat roofs, partitioned into disjoint rectangles 5 cm inside outer walls
  flatRoofBox(b, 0.05, 7.55, 9.75, 23.51, 9.80, 9.98); // West wing main north span
  flatRoofBox(b, 7.55, 12.04, 9.75, 18.80, 9.80, 9.98); // West wing inner east span south of NE notch
  flatRoofBox(b, 0.05, 12.04, 0.40, 9.75, 9.80, 9.98); // SW corner classroom block
  flatRoofBox(b, 12.04, 20.32, 0.40, 9.70, 9.80, 9.98); // Left street classroom bar
  flatRoofBox(b, 20.32, 23.51, 6.40, 9.70, 9.80, 9.98); // Behind west third of 3-storey entrance block
  flatRoofBox(b, 23.51, 29.55, 6.40, 16.81, 9.80, 9.98); // Central rear 2-storey projection
  flatRoofBox(b, 29.55, 52.03, 0.40, 9.70, 9.80, 9.98); // Right street classroom bar

  // Lower `y = 8.58` flat roofs (west wing NE notch, west rear corridor, east rear corridor)
  flatRoofBox(b, 7.55, 12.04, 18.80, 23.51, 8.36, 8.54);
  flatRoofBox(b, 12.04, 23.51, 9.70, 13.54, 8.36, 8.54);
  flatRoofBox(b, 29.55, 42.66, 9.70, 13.53, 8.36, 8.54);

  // Small rooftop skylights / ventilator curbs seen in `aerial-north-up.jpg`
  const skylights: readonly [number, number, number][] = [
    [25.6, 3.4, 13.70],
    [4.6, 17.5, 9.98],
    [7.2, 13.4, 9.98],
    [10.2, 7.2, 9.98],
    [16.8, 6.8, 9.98],
    [26.5, 12.4, 9.98],
    [34.2, 6.4, 9.98],
    [41.0, 5.8, 9.98],
    [17.5, 11.6, 8.54],
    [36.0, 11.6, 8.54],
  ];
  for (const [u, v, y] of skylights) {
    const sf = new Front(b, P(u - 0.35, v), P(u + 0.35, v));
    solid(sf, 0, 0.70, y, y + 0.14, -0.70, 0, STONE);
    solid(sf, -0.04, 0.74, y + 0.14, y + 0.21, -0.74, 0.04, WHITE);
  }
}
