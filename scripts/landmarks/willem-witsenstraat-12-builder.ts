/**
 * Willemsparkschool, Willem Witsenstraat 12, Amsterdam-Zuid:
 * primary school of 1983 by Herman Hertzberger (twin of Willem Witsenstraat 14, the two Apollo schools;
 * BAG pand 0363100012112226).
 *
 * Plan frame `P(u, v)` (`willem-witsenstraat-12-frame.ts`):
 * - `u` runs 0..20.0 m from the west street front (Willem Witsenstraat, `u = 0`) eastward (`u = 19.0..20.0`).
 * - `v` runs 0..23.5 m from the south front (`v = 0`) northward (`v = 23.45`).
 * - Ground is level at `y = 0`; all grounded walls, columns and steps run down to `y = -0.48`.
 *
 * What was read per wall and roof, and from which photo:
 *
 * 1. West front (Willem Witsenstraat, main street facade, `u = 0.03..2.65`, `v = 0.25..23.45`), read from
 *    `rect/west-north.jpg`, `rect/west-middle.jpg`, `rect/west-south.jpg`, `photos/west-1.jpg`, `photos/west-2.jpg`,
 *    `photos/west-3.jpg`, `photos/north-west.jpg` and `photos/south-west.jpg`:
 *    - Off-white painted concrete-block base (`stone`) up to `y = 3.32`; bare sandy concrete blocks (`brick`) above
 *      `y = 3.32`, with precast `concrete` consoles, edge beams, sills, lintels, copings and sloping stair soffit.
 *    - North-west quarter (`v = 14.75..23.45`):
 *      - Main wall at `u = 1.05`: utility meter box (`v = 22.30..22.58, y = 0.00..0.85`); semi-sunken 4-column x 2-row
 *        classroom window (`v = 17.85..21.75, y = 0.22..1.68`, `[wide | narrow] || [narrow | wide]`); stepped T-shaped
 *        classroom window above (`v = 17.92..21.72, y = 2.30..3.18` 4-pane lower cutout in `stone` under continuous
 *        concrete sill `y = 3.18..3.38` and `v = 17.05..22.55, y = 3.38..4.90` upper wide band in `brick` with
 *        `[casement | wide] || [wide | casement]` below and `3 || 3` panes above, concrete lintel `y = 4.88..5.06`,
 *        and small recessed 4-slot brick vent at `y = 5.16..5.26`); bare `brick` pier at `v = 14.75..16.62` up to `y = 9.75`.
 *      - Overhanging 1st/2nd-floor classroom bay (`u = 0.03..1.05, v = 16.62..23.28, y = 5.25..9.74`): two chamfered
 *        concrete consoles (`y = 5.25..5.72`), thick bush-hammered concrete apron beam (`y = 5.72..6.34`), two 3x3
 *        white-framed window groups (`y = 6.34..9.12`, outer top-left and outer top-right cells filled with solid
 *        white panels) plus 1x3 north and south return windows (top cell solid white), upper ventilation fascia
 *        (`y = 9.12..9.52`) with two white-framed dark louvre strips, concrete cap (`y = 9.52..9.74`) and inset `slate` deck.
 *      - Extra glazed top storey (`u = 0.03..8.00, v = 14.75..23.45, y = 9.75..11.88`) cantilevered out to `u = 0.03`:
 *        concrete floor slab (`y = 9.75..9.92`), four equal structural bays across `v = 14.75..23.45` (`2x2` panes on
 *        outer bays 1 and 4; `3` lower casements + `2` upper wide panes on middle bays 2 and 3), 2-bay x 2-row south
 *        glazed return (`v = 14.75, u = 0.03..2.65`), flat `y = 11.84` west perimeter strip (`u = 0.03..1.25`), and
 *        curved `copper` circular barrel roof springing at `u = 1.25` (`y = 11.82`) to crown `y = 14.22` at `u = 5.45`.
 *    - Central stepped stair, outside steps and sheltered entrance (`v = 8.55..14.75`):
 *      - Stepped painted `stone` outdoor stair balustrade (`u = 1.12..1.45, v = 10.85..14.75`, top landing box
 *        `v = 13.35..14.75` to `y = 2.94` stepping down southward across three steps `y = 2.76, 2.24, 1.72` at
 *        `v = 10.85..13.35`), concrete outdoor steps rising northward (`v = 9.65..12.85, y = 0..1.90`) with sloping
 *        steel handrail (`copper`) and two small round wall blocks on the recessed `u = 2.65` porch wall, and upper
 *        landing white door with narrow right glazed light (`v = 13.30..14.12, y = 3.00..3.92`).
 *      - L-shaped ground-floor glazed entrance vestibule (`v = 8.55..11.35`): west narrow 1x3 glazed column
 *        (`u = 1.25, v = 8.55..9.32, y = 0.08..3.06`, top cell solid white), north-facing 2x2 return window
 *        (`v = 9.32, u = 1.25..2.65, y = 0.55..2.35`), and recessed glazed entrance door with sidelight and fanlight
 *        (`u = 2.65, v = 9.55..11.25, y = 0.00..2.85`) under concrete porch ceiling (`y = 3.14..3.38`).
 *      - Projecting stepped stair wall (`u = 1.25, v = 8.55..14.75`, flat roof `y = 7.84`): diagonal concrete soffit
 *        sloping from `y = 5.36` (`v = 13.65..14.75`) down to `y = 3.38` (`v = 8.55..11.10`), supporting eight stepped
 *        white-framed stair window columns read directly off `rect/west-south.jpg` and `rect/west-north.jpg` (columns
 *        1-3 sharing sill `y = 5.88` to head `7.76`; column 4 sill `5.40..7.76`; column 5 sill `4.86..7.76`; column 6
 *        full-height pane `4.30..7.76`; column 7 `4.30..7.76` split by transom at `5.88`; column 8 tucked under the
 *        `y = 6.80` SW pier step at `4.30..6.74` in 3 rows with top white panel).
 *      - Set-back central `brick` upper wall (`u = 2.65, v = 9.25..14.75, y = 7.84..12.22`) — solid bare blockwork.
 *    - South-west quarter (`v = 0.25..9.25`):
 *      - Main wall at `u = 1.05`: ground-floor stepped T-shaped classroom window in `stone` (`v = 3.95..5.75,
 *        y = 0.68..1.46` 2-pane lower cutout; `v = 2.05..7.65, y = 1.58..2.98` upper wide band with concrete sills
 *        and lintel `y = 2.98..3.16`), ground-floor SW 1x3 corner window (`v = 0.35..1.00, y = 0.80..2.98`, top solid
 *        white panel), 1st-floor west return window of the SW south hanging bay (`v = 0.14..0.86, y = 4.38..6.48`),
 *        solid `brick` 1st-floor wall (`v = 1.04..9.25, y = 3.32..7.80`), rainwater downpipe at `v = 8.42` (`y = -0.48..7.32`),
 *        and high `y = 12.20` `brick` parapet above.
 *      - Overhanging 2nd-floor classroom bay (`u = 0.03..1.05, v = 1.15..8.55, y = 7.32..11.72`): two concrete
 *        consoles, thick concrete apron beam (`y = 7.80..8.42`), two 3x3 front window groups (outer top-left and
 *        top-right white panels) + 1x3 north/south return windows, ventilation fascia (`y = 11.12..11.50`) with two
 *        dark louvres, and concrete cap (`y = 11.50..11.72`).
 *
 * 2. South front (`v = 0.00..2.45`, `u = 1.05..18.00`), read from `rect/south-far.jpg`, `rect/south-far-2.jpg`,
 *    `rect/south.jpg`, `photos/south.jpg`, `photos/south-west.jpg` and `photos/south-east.jpg`:
 *    - Ground storey (`y = -0.48..3.45`, painted `stone` at `v = 0.25`): left split classroom window (`u = 1.48..7.05,
 *      y = 0.75..2.95`, 2 + 3 columns x 2 rows with narrow red sloping awning `u = 3.82..7.08`), right split classroom
 *      window (`u = 12.05..17.65, y = 0.75..2.95`, 3 + 3 columns x 2 rows), and central recessed entrance porch
 *      (`u = 7.33..11.78, v = 2.45`) with white-framed double dark entrance doors (`u = 8.65..10.45, y = 0.00..2.34`)
 *      and right porch window (`u = 10.65..11.35, y = 1.15..2.25`).
 *    - Two overhanging 1st-floor classroom bays (`v = 0.00..1.04, y = 3.45..7.18` on `u = 1.05..7.33` and
 *      `u = 11.78..18.00`): concrete floor beam and apron (with small corner dark vent squares near the central balcony
 *      at `u = 6.82..7.12` and `u = 11.98..12.28`), two 3x3 front window groups + 1x3 side return windows, ventilation
 *      fascia, concrete cap, and two side-by-side red sloping awnings (`red`, 5 cm thick with front valence flap) per bay.
 *    - Central 1st-floor balcony (`u = 7.33..11.78, v = -0.06..2.45, y = 3.38..4.62`): chamfered concrete deck with
 *      grey-green (`green`) solid parapet panels and steel (`copper`) top handrail.
 *    - High upper `brick` south wall (`v = 1.04, u = 1.05..18.00, y = 3.45..11.98`): rainwater downpipe in the inner
 *      bay corner (`u = 7.40, y = 3.64..7.14`), small concrete wall lamp block (`u = 9.40..9.70, y = 6.76..7.04`) and
 *      raised steel (`copper`) relief lettering `WILLEMSPARKSCHOOL` centred at `u = 9.55, y = 8.30`.
 *
 * 3. North rear wall (`v = 23.45`, `u = 0.03..19.95`), read from `rect/north.jpg`, `photos/north-west.jpg`,
 *    `photos/north.jpg`, `aerial-north-up.jpg` and `FACTS.md`:
 *    - NW glazed top storey north face (`u = 0.03..8.00, y = 9.75..14.22`): cantilevered concrete floor ledge, west
 *      1x2 perimeter window (`u = 0.14..1.16, y = 9.92..11.76`), 3-bay x 2-row clerestory (`u = 1.45..7.65,
 *      y = 9.92..11.76`), and arched barrel-vault gable wall (`y = 11.82..14.14`) with three stepped rectangular
 *      lunette windows tucked cleanly below the overhanging `copper` barrel roof.
 *    - Lower masonry wall (`u = 1.05..19.95`, `stone` base up to `y = 3.32`, `brick` up to `y = 9.75` on `u = 1.05..8.00`,
 *      `y = 12.22` on `u = 8.00..17.60`, and `y = 9.26` on `u = 17.60..19.95`): two 4x2 ground windows and two 4x2
 *      1st-floor classroom windows under concrete lintels (`y = 5.25..5.48`) matching `rect/north.jpg` and `photos/north.jpg`.
 *
 * 4. East side (`u = 17.60..19.95`, `v = 0.25..23.45`):
 *    - SE overhanging 2nd-floor classroom bay (`u = 18.00..19.04, v = 1.15..8.85, y = 6.30..10.58`) with 1x3 south
 *      return window and red sloping awning (`red`) read from the right edge of `photos/south-east.jpg`, `rect/south-far.jpg`
 *      and `rect/south.jpg`.
 *    - Remaining east walls (SE lower east wall `u = 18.00`, middle-east `y = 7.80` stair projection `u = 18.80` with
 *      set-back `y = 12.22` wall `u = 17.60`, and NE `y = 9.26` lower wing `u = 19.95` from BAG outline and laser heights):
 *      no photo — kept simple in the same `stone` / `brick` / `white` / `concrete` system.
 *
 * 5. Roofs, barrel vault, central skylight and rooftop plant (`FACTS.md` laser heights and `aerial-north-up.jpg`):
 *    - Circular `copper` standing-seam barrel roof (`u = 1.25..8.05, v = 14.68..23.58`, crown `y = 14.22` at `u = 5.45`).
 *    - Inset `slate` flat roofs with `concrete` perimeter copings on the south wing (`y = 11.30` behind `y = 12.10..12.32`
 *      parapets), central/north high block (`y = 12.10`, coping `12.34`), NE wing (`y = 9.20`, coping `9.38`), and
 *      west/east stair projections (`y = 7.84` / `7.76`).
 *    - North-south 6-bay pitched glass-and-steel skylight (`u = 8.10..11.65, v = 9.40..17.20`, ridge `y = 13.12`) over
 *      the central hall, plus silver steel (`copper`) ventilation ducts, rooftop extract hatches, and south roof light monitors.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, opening, outline, rect, type Col, type Hole, type P2} from './masonry-front-kit';
import {P} from './willem-witsenstraat-12-frame';
import {letters, slabWall, solid} from './shell-front-kit';

// Allowed palette colours from FACTS.md
const BRICK: Col = 'brick';
const STONE: Col = 'stone';
const CONCRETE: Col = 'concrete';
const WHITE: Col = 'white';
const RED: Col = 'red';
const GREEN: Col = 'green';
const STEEL: Col = 'copper';
const ROOF: Col = 'slate';
const DARK: Col = 'dark';
const GLASS: Col = 'glass';

const FOOT = -0.48;
const Y_PAINT = 3.32;
const WALL_THK = 0.35;

/** Cut wall reveals 6 mm deeper than the glass plane so glass and frames stay distinct from the wall masonry. */
const REVEAL_BEHIND_GLASS = 0.006;

// Plan coordinates (metres in P(u, v))
const U_W_BAY = 0.03;
const U_W = 1.05;
const U_STAIR_W = 1.25;
const U_MID_W = 2.65;
const U_BARREL_W = 1.25;
const U_BARREL_E = 8.00;
const U_S_PORT_W = 7.33;
const U_S_PORT_E = 11.78;
const U_MID_E = 17.60;
const U_SE_E = 18.00;
const U_E_STAIR = 18.80;
const U_SE_BAY = 19.04;
const U_NE_E = 19.95;

const V_S_BAY = 0.00;
const V_S_LO = 0.25;
const V_S_HI = 1.04;
const V_S_PORCH = 2.45;
const V_STAIR_S = 8.55;
const V_SW_N = 9.25;
const V_E_STAIR_S = 9.30;
const V_NW_S = 14.75;
const V_NE_S = 16.03;
const V_N = 23.45;

// Key roof and parapet heights (metres)
const Y_S_DECK = 11.30;
const Y_S_TOP = 11.98;
const Y_SW_TOP = 12.20;
const Y_MAIN_DECK = 12.10;
const Y_MAIN_TOP = 12.22;
const Y_W_STAIR_TOP = 7.78;
const Y_E_STAIR_TOP = 7.70;
const Y_NE_DECK = 9.20;
const Y_NE_TOP = 9.26;
const Y_NW_STUDIO_LO = 9.75;
const Y_NW_STUDIO_HI = 11.86;

// NW circular barrel-vault parameters: center (u = 5.45, y = 9.345), outer radius 4.875 m -> crown y = 14.22
const BARREL_UC = 5.45;
const BARREL_YC = 9.345;
const BARREL_ROUT = 4.875;
const BARREL_THK = 0.08;
const barrelY = (u: number, r = BARREL_ROUT) =>
  BARREL_YC + Math.sqrt(Math.max(0, r * r - (u - BARREL_UC) * (u - BARREL_UC)));

export function buildWillemWitsenstraat12(b: BuildingTools) {
  buildWestNorthQuarter(b);
  buildNorthWestTopStudioAndBarrel(b);
  buildWestCentralStairAndEntrance(b);
  buildWestSouthQuarter(b);
  buildSouthFront(b);
  buildNorthFront(b);
  buildEastSide(b);
  buildRoofsAndSkylights(b);
}

// ---------------------------------------------------------------------------------------------------------------
// Shared wall, window, bay and detail helpers

/** Closed 0.35 m inward masonry wall cutting `holes` 6 mm deeper than `depth`. */
function cutSlabWall(f: Front, ring: P2[], holes: Hole[], c: Col, depth = 0.18) {
  slabWall(f, ring, holes, c, depth + REVEAL_BEHIND_GLASS);
}

/**
 * Watertight thin wall (`thk`, e.g. 0.16 m on hanging window bays and glazed top storey) whose openings are cut all
 * the way through both front and back faces (`0 .. -thk`, with `thk >= depth + REVEAL_BEHIND_GLASS`), so there is never
 * an opaque back face behind the glass while solid piers and spandrels stay completely closed.
 */
function cutOpenBackWall(f: Front, ring: P2[], holes: Hole[], c: Col, depth = 0.09, thk = 0.16) {
  const revDepth = Math.max(thk, depth + REVEAL_BEHIND_GLASS);
  const holeRings = holes.map(h => outline(h));
  f.face(ring, holeRings, 0, c);
  f.rim(ring, -revDepth, 0, c);
  for (const hr of holeRings) f.rim(hr, -revDepth, 0, c, true);

  // Back face at -revDepth with the exact same holes cut out, wound facing inward (-o)
  const shape = new T.Shape(ring.map(p => new T.Vector2(...p)));
  shape.holes = holeRings.map(hr => new T.Path(hr.map(p => new T.Vector2(...p))));
  const backGeo = new T.ShapeGeometry(shape).toNonIndexed();
  const pos = backGeo.getAttribute('position');
  const backTris: [number, number, number][] = [];
  for (let i = 0; i < pos.count; i += 3) {
    backTris.push(
      [pos.getX(i + 2), pos.getY(i + 2), -revDepth],
      [pos.getX(i + 1), pos.getY(i + 1), -revDepth],
      [pos.getX(i), pos.getY(i), -revDepth],
    );
  }
  f.tris(backTris, c);
}

/** Grey steel rainwater downpipe (`copper`) with wall mounting brackets. */
function rainPipe(f: Front, t: number, y0: number, y1: number, o = 0.065) {
  const r = 0.042;
  closedCylinder(f, t, o, y0, y1, r, STEEL, 10);
  const n = Math.max(2, Math.round((y1 - y0) / 2.1));
  for (let i = 0; i <= n; i++) {
    const y = y0 + 0.28 + ((y1 - y0 - 0.56) * i) / n;
    solid(f, t - 0.032, t + 0.032, y - 0.022, y + 0.022, 0, o + r + 0.008, STEEL);
  }
}

/** Watertight closed cylinder (both end caps included) at `(t, o)` from `y0` to `y1`. */
function closedCylinder(f: Front, t: number, o: number, y0: number, y1: number, r: number, c: Col, seg = 10) {
  f.put(new T.CylinderGeometry(r, r, y1 - y0, seg, 1, false).translate(t, (y0 + y1) / 2, o), c);
}

/** Four butt-jointed 6-sided frame bars inside `[t0..t1, y0..y1]` from `z0` to `z1`; callers keep `(z1 - z0) < bar`. */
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

interface PaneGridSpec {
  depth?: number;
  frameW?: number;
  frameD?: number;
  /** Column weights across `[innerL..innerR]` and row weights up `[innerB..innerT]`. */
  colWeights: number[];
  rowWeights: number[];
  barW?: number;
  /** Cells `[colIndex, rowIndex]` (0-based from left, bottom) filled with solid panels instead of glass. */
  solidCells?: {col: number; row: number; colName?: Col}[];
  /** Cells `[colIndex, rowIndex]` carrying an extra inner casement sash frame. */
  casementCells?: {col: number; row: number}[];
}

/**
 * Glazes a rectangular region `[t0..t1, y0..y1]` at `-depth`:
 * - Outer frame shallower than wide (`frameD < frameW`), touching `-depth`.
 * - Glazing bars 3.0 cm deep (`z = -depth .. -depth + 0.030`) and 3.8 cm wide (`0.030 < 0.038`), touching the glass.
 * - Individual glass patches per open cell (`2 mm` tuck) so zero glass lies behind frames or solid panels.
 */
function glazeRegion(f: Front, t0: number, t1: number, y0: number, y1: number, spec: PaneGridSpec) {
  const depth = spec.depth ?? 0.18;
  const frameW = spec.frameW ?? 0.072;
  const frameD = spec.frameD ?? 0.050; // 0.050 < 0.072
  const barW = spec.barW ?? 0.038;
  const barD = 0.030; // 3 cm deep, touching glass, < 0.038 wide

  if (frameW > 0) {
    closedFrameRect(f, t0, t1, y0, y1, frameW, -depth, -depth + frameD, WHITE);
  }

  const inL = t0 + frameW;
  const inR = t1 - frameW;
  const inB = y0 + frameW;
  const inT = y1 - frameW;
  const cols = spec.colWeights.length;
  const rows = spec.rowWeights.length;
  const sumC = spec.colWeights.reduce((a, b) => a + b, 0);
  const sumR = spec.rowWeights.reduce((a, b) => a + b, 0);
  const clearW = inR - inL - (cols - 1) * barW;
  const clearH = inT - inB - (rows - 1) * barW;

  const colEdges: [number, number][] = [];
  let curT = inL;
  for (let c = 0; c < cols; c++) {
    const w = (clearW * spec.colWeights[c]) / sumC;
    colEdges.push([curT, curT + w]);
    curT += w + barW;
  }

  const rowEdges: [number, number][] = [];
  let curY = inB;
  for (let r = 0; r < rows; r++) {
    const h = (clearH * spec.rowWeights[r]) / sumR;
    rowEdges.push([curY, curY + h]);
    curY += h + barW;
  }

  // Horizontal 3 cm deep glazing bars spanning full inner width
  for (let r = 0; r + 1 < rows; r++) {
    const by0 = rowEdges[r][1];
    solid(f, inL, inR, by0, by0 + barW, -depth, -depth + barD, WHITE);
  }
  // Vertical 3 cm deep glazing bars butt-jointed between horizontal bars
  for (let c = 0; c + 1 < cols; c++) {
    const bt0 = colEdges[c][1];
    for (let r = 0; r < rows; r++) {
      solid(f, bt0, bt0 + barW, rowEdges[r][0], rowEdges[r][1], -depth, -depth + barD, WHITE);
    }
  }

  // Fill each cell with either a solid flush panel or recessed glass (with optional casement sash frame)
  for (let c = 0; c < cols; c++) {
    const [ca, ce] = colEdges[c];
    for (let r = 0; r < rows; r++) {
      const [rb, rt] = rowEdges[r];
      const solidCell = spec.solidCells?.find(s => s.col === c && s.row === r);
      if (solidCell) {
        solid(f, ca, ce, rb, rt, -depth, -depth + 0.034, solidCell.colName ?? WHITE);
        continue;
      }
      const hasCasement = spec.casementCells?.some(s => s.col === c && s.row === r);
      if (hasCasement) {
        const sw = 0.045;
        closedFrameRect(f, ca, ce, rb, rt, sw, -depth, -depth + 0.034, WHITE);
        f.patch(ca + sw - 0.002, ce - sw + 0.002, rb + sw - 0.002, rt - sw + 0.002, -depth, GLASS);
      } else {
        f.patch(ca - 0.002, ce + 0.002, rb - 0.002, rt + 0.002, -depth, GLASS);
      }
    }
  }
}

/** Glazes a full `Hole` using `glazeRegion`. */
function glazeHole(f: Front, h: Hole, spec: PaneGridSpec) {
  glazeRegion(f, h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1, spec);
}

/** Split two-group classroom window (`leftGroup || centralPost || rightGroup`) inside one `Hole`. */
function glazeSplitClassroomHole(
  f: Front,
  h: Hole,
  leftSpec: PaneGridSpec,
  rightSpec: PaneGridSpec,
  postW = 0.14,
  splitFrac = 0.5,
) {
  const depth = leftSpec.depth ?? 0.18;
  const frameW = leftSpec.frameW ?? 0.072;
  const frameD = leftSpec.frameD ?? 0.050;
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  closedFrameRect(f, t0, t1, h.y0, h.y1, frameW, -depth, -depth + frameD, WHITE);

  const inL = t0 + frameW;
  const inR = t1 - frameW;
  const inB = h.y0 + frameW;
  const inT = h.y1 - frameW;
  const p0 = inL + (inR - inL - postW) * splitFrac;
  const p1 = p0 + postW;

  // Proud central dividing post (shallower than wide: 0.054 < 0.14)
  solid(f, p0, p1, inB, inT, -depth, -depth + 0.054, WHITE);

  glazeRegion(f, inL, p0, inB, inT, {...leftSpec, depth, frameW: 0});
  glazeRegion(f, p1, inR, inB, inT, {...rightSpec, depth, frameW: 0});
}

const concreteSill = (f: Front, t0: number, t1: number, yTop: number, th = 0.08, out = 0.075) =>
  solid(f, t0 - 0.04, t1 + 0.04, yTop - th, yTop, 0, out, CONCRETE);

const concreteLintel = (f: Front, t0: number, t1: number, yBot: number, th = 0.20, out = 0.12) =>
  solid(f, t0 - 0.06, t1 + 0.06, yBot, yBot + th, 0, out, CONCRETE);

/**
 * Red sloping awning as a 5 cm thick watertight prism with a short vertical front valence flap (`FACTS.md`),
 * counter-clockwise in `(o, y)` so all faces and end caps point strictly outward and upward.
 */
function slopingAwning(
  f: Front,
  t0: number,
  t1: number,
  yTop: number,
  yFront: number,
  proj = 0.76,
  oBase = 0.005,
) {
  const thk = 0.052;
  const flap = 0.14;
  const oTip = oBase + proj;
  const profile: P2[] = [
    [oBase, yTop - thk * 1.12],
    [oTip - thk, yFront - thk],
    [oTip - thk, yFront - flap],
    [oTip, yFront - flap],
    [oTip, yFront],
    [oBase, yTop],
  ];
  f.run(profile, t0, t1, RED, true);
}

/**
 * Hertzberger's stepped T-shaped classroom window (`rect/west-north.jpg`, `rect/west-middle.jpg`, `photos/west-3.jpg`):
 * - Lower narrow cutout (`2` equal panes on SW ground floor; `4` panes `[1.5, 0.9] || [0.9, 1.5]` on NW mezzanine).
 * - Continuous precast concrete intermediate sill band (`loHole.y1 .. hiHole.y0`).
 * - Upper wide band: `[casement | wide pane] || [wide pane | casement]` below transom and `3 || 3` panes above transom.
 */
function glazeTWindow(
  f: Front,
  loHole: Hole,
  hiHole: Hole,
  lowerColsPerHalf: 1 | 2,
  topLeftSolid = false,
) {
  const depth = 0.18;
  if (lowerColsPerHalf === 1) {
    glazeHole(f, loHole, {
      depth,
      frameW: 0.068,
      frameD: 0.048,
      colWeights: [1, 1],
      rowWeights: [1],
      barW: 0.052,
    });
  } else {
    const leftLo: PaneGridSpec = {depth, frameW: 0.068, frameD: 0.048, colWeights: [1.55, 0.95], rowWeights: [1]};
    const rightLo: PaneGridSpec = {depth, frameW: 0.068, frameD: 0.048, colWeights: [0.95, 1.55], rowWeights: [1]};
    glazeSplitClassroomHole(f, loHole, leftLo, rightLo, 0.14);
  }
  concreteSill(f, loHole.t - loHole.w / 2, loHole.t + loHole.w / 2, loHole.y0, 0.08, 0.08);

  // Continuous concrete sill beam between lower cutout and upper wide band
  solid(f, hiHole.t - hiHole.w / 2 - 0.05, hiHole.t + hiHole.w / 2 + 0.05, loHole.y1, hiHole.y0, 0, 0.085, CONCRETE);

  const frameW = 0.072;
  const frameD = 0.050;
  const postW = 0.14;
  const trH = 0.072;
  const ht0 = hiHole.t - hiHole.w / 2;
  const ht1 = hiHole.t + hiHole.w / 2;
  closedFrameRect(f, ht0, ht1, hiHole.y0, hiHole.y1, frameW, -depth, -depth + frameD, WHITE);

  const inL = ht0 + frameW;
  const inR = ht1 - frameW;
  const inB = hiHole.y0 + frameW;
  const inT = hiHole.y1 - frameW;
  const mid0 = (inL + inR - postW) / 2;
  const mid1 = mid0 + postW;
  const tr0 = inB + (inT - inB - trH) * 0.56;
  const tr1 = tr0 + trH;

  solid(f, mid0, mid1, inB, inT, -depth, -depth + 0.054, WHITE);
  solid(f, inL, mid0, tr0, tr1, -depth, -depth + 0.050, WHITE);
  solid(f, mid1, inR, tr0, tr1, -depth, -depth + 0.050, WHITE);

  glazeRegion(f, inL, mid0, inB, tr0, {
    depth,
    frameW: 0,
    colWeights: [1, 2.05],
    rowWeights: [1],
    casementCells: [{col: 0, row: 0}],
  });
  glazeRegion(f, inL, mid0, tr1, inT, {
    depth,
    frameW: 0,
    colWeights: [1, 1, 1],
    rowWeights: [1],
    solidCells: topLeftSolid ? [{col: 0, row: 0, colName: WHITE}] : [],
  });

  glazeRegion(f, mid1, inR, inB, tr0, {
    depth,
    frameW: 0,
    colWeights: [2.05, 1],
    rowWeights: [1],
    casementCells: [{col: 1, row: 0}],
  });
  glazeRegion(f, mid1, inR, tr1, inT, {
    depth,
    frameW: 0,
    colWeights: [1, 1, 1],
    rowWeights: [1],
  });

  concreteLintel(f, ht0, ht1, hiHole.y1, 0.18, 0.12);
}

interface ClassroomBayConfig {
  /** Host wall front; bay projects `+proj` (>= 1.02 m) along `+o`. */
  host: Front;
  t0: number;
  t1: number;
  proj: number;
  yConsole0: number;
  yFloor0: number;
  yFloor1: number;
  yWin0: number;
  yWin1: number;
  yVent1: number;
  yCap1: number;
  /** `'none'` (west bays), `'single'` (SE east bay), or `'pair'` (two side-by-side red awnings per south bay). */
  awnings: 'none' | 'single' | 'pair';
  skipLeftConsole?: boolean;
  skipRightConsole?: boolean;
  /** Small dark corner vent cut into the apron (`'left'` on SE south bay, `'right'` on SW south bay). */
  apronVentSide?: 'left' | 'right';
}

/**
 * Overhanging classroom window bay on thick concrete floor slab and chamfered consoles (`FACTS.md`):
 * 3-sided open-backed thin walls (`thk = 0.16 m`, zero opaque back face behind glass), two 3x3 front window groups
 * (outer top-left and outer top-right solid white panels) + 1x3 return windows, recessed dark louvre strips,
 * overhanging concrete lintel cap, and inset `slate` weather roof (`>= 14 cm` inside outer faces).
 */
function buildClassroomBay(cfg: ClassroomBayConfig) {
  const {
    host, t0, t1, proj,
    yConsole0, yFloor0, yFloor1, yWin0, yWin1, yVent1, yCap1,
    awnings, skipLeftConsole = false, skipRightConsole = false, apronVentSide,
  } = cfg;
  const len = t1 - t0;
  const thk = 0.16;
  const depth = 0.09;
  const sideDepth = 0.05;

  const bayLeft = host.sub([t0, 0], [t0, proj]);
  const bayFront = host.sub([t0, proj], [t1, proj]);
  const bayRight = host.sub([t1, proj], [t1, 0]);

  // 1. Two chamfered precast concrete consoles supporting the bay floor
  if (yFloor0 > yConsole0 + 0.05) {
    const consoleRing: P2[] = [
      [0, yConsole0],
      [proj * 0.64, yConsole0],
      [proj * 0.92, yConsole0 + (yFloor0 - yConsole0) * 0.56],
      [proj * 0.92, yFloor0],
      [0, yFloor0],
    ];
    if (!skipLeftConsole) bayLeft.prism(consoleRing, -0.44, -0.08, CONCRETE);
    if (!skipRightConsole) {
      const rightCon = host.sub([t1 - 0.44, 0], [t1 - 0.44, proj]);
      rightCon.prism(consoleRing, -0.36, 0, CONCRETE);
    }
  }

  // 2. Concrete floor slab (reaching back -0.35 into host wall) and flush concrete apron beam (`o = 0..proj`)
  solid(host, t0, t1, yFloor0, yFloor1, -WALL_THK, proj + 0.055, CONCRETE);
  if (apronVentSide) {
    const vt0 = apronVentSide === 'left' ? 0.18 : len - 0.48;
    const vt1 = vt0 + 0.30;
    const vh = opening(vt0, vt1, yFloor1 + 0.07, yWin0 - 0.08);
    cutSlabWall(bayFront, rect(0, len, yFloor1, yWin0), [vh], CONCRETE, 0.08);
    solid(host, t0, t1, yFloor1, yWin0, 0, proj - WALL_THK, CONCRETE);
    closedFrameRect(bayFront, vt0, vt1, vh.y0, vh.y1, 0.038, -0.08, -0.048, WHITE);
    solid(bayFront, vt0 + 0.038, vt1 - 0.038, vh.y0 + 0.038, vh.y1 - 0.038, -0.08, -0.054, DARK);
  } else {
    solid(host, t0, t1, yFloor1, yWin0, -WALL_THK, proj, CONCRETE);
  }
  // Proud sill trim (>= 5.5 cm proud of bay face)
  solid(bayFront, -0.03, len + 0.03, yWin0 - 0.07, yWin0, 0, 0.055, CONCRETE);

  // 3. Three-sided open-backed `stone` bay walls (`yWin0..yVent1`, butt-jointed at corners)
  const frontSpan = len - 2 * thk;
  const bayFrontInner = host.sub([t0 + thk, proj], [t1 - thk, proj]);
  const frontHole = opening(0.08, frontSpan - 0.08, yWin0 + 0.06, yWin1 - 0.06);
  const vMid = frontSpan / 2;
  const ventL = opening(vMid * 0.5 - 0.68, vMid * 0.5 + 0.68, yWin1 + 0.09, yVent1 - 0.08);
  const ventR = opening(vMid * 1.5 - 0.68, vMid * 1.5 + 0.68, yWin1 + 0.09, yVent1 - 0.08);
  cutOpenBackWall(bayFrontInner, rect(0, frontSpan, yWin0, yVent1), [frontHole, ventL, ventR], STONE, depth, thk);

  const leftHole = opening(0.14, proj - thk - 0.08, yWin0 + 0.06, yWin1 - 0.06);
  const rightHole = opening(thk + 0.08, proj - 0.14, yWin0 + 0.06, yWin1 - 0.06);
  cutOpenBackWall(bayLeft, rect(0, proj, yWin0, yVent1), [leftHole], STONE, sideDepth, thk);
  cutOpenBackWall(bayRight, rect(0, proj, yWin0, yVent1), [rightHole], STONE, sideDepth, thk);

  // Two 3x3 pane groups on front (symmetric outer top-left and outer top-right solid white panels)
  const groupLeft: PaneGridSpec = {
    depth,
    frameW: 0.062,
    frameD: 0.044,
    colWeights: [1, 1, 1],
    rowWeights: [0.92, 0.90, 0.54],
    solidCells: [{col: 0, row: 2, colName: WHITE}],
  };
  const groupRight: PaneGridSpec = {
    depth,
    frameW: 0.062,
    frameD: 0.044,
    colWeights: [1, 1, 1],
    rowWeights: [0.92, 0.90, 0.54],
    solidCells: [{col: 2, row: 2, colName: WHITE}],
  };
  glazeSplitClassroomHole(bayFrontInner, frontHole, groupLeft, groupRight, 0.14);

  // 1x3 return windows on both short cheeks (top cell solid white panel)
  const sideSpec: PaneGridSpec = {
    depth: sideDepth,
    frameW: 0.056,
    frameD: 0.040,
    colWeights: [1],
    rowWeights: [0.92, 0.90, 0.54],
    solidCells: [{col: 0, row: 2, colName: WHITE}],
  };
  glazeHole(bayLeft, leftHole, sideSpec);
  glazeHole(bayRight, rightHole, sideSpec);

  // 4. White-framed recessed dark louvre grilles in the upper ventilation fascia
  for (const vh of [ventL, ventR]) {
    const va = vh.t - vh.w / 2;
    const ve = vh.t + vh.w / 2;
    closedFrameRect(bayFrontInner, va, ve, vh.y0, vh.y1, 0.040, -depth, -depth + 0.030, WHITE);
    solid(bayFrontInner, va + 0.040, ve - 0.040, vh.y0 + 0.040, vh.y1 - 0.040, -depth, -depth + 0.024, DARK);
  }

  // 5. Overhanging concrete lintel cap (`yVent1..yCap1`) and inset `slate` weather roof (`>= 14 cm` inside outer faces)
  const capOut = 0.07;
  solid(bayFront, -capOut, len + capOut, yVent1, yCap1, -0.14, capOut, CONCRETE);
  solid(bayLeft, 0, proj - 0.14, yVent1, yCap1, -0.14, capOut, CONCRETE);
  solid(bayRight, 0.14, proj, yVent1, yCap1, -0.14, capOut, CONCRETE);
  solid(host, t0 + 0.14, t1 - 0.14, yVent1, yCap1 - 0.04, -WALL_THK, proj - 0.14, ROOF);

  // 6. Optional red sloping awnings (5 cm thick prism with front valence flap)
  if (awnings === 'single') {
    slopingAwning(bayFront, -0.02, len + 0.02, yWin1 + 0.02, yWin1 - 0.72, 0.78);
  } else if (awnings === 'pair') {
    const mid = len / 2;
    slopingAwning(bayFront, 0.02, mid - 0.04, yWin1 + 0.02, yWin1 - 0.74, 0.78);
    slopingAwning(bayFront, mid + 0.04, len - 0.02, yWin1 + 0.02, yWin1 - 0.74, 0.78);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// 1. West Front — North-West Quarter Main Wall & Hanging Classroom Bay

function buildWestNorthQuarter(b: BuildingTools) {
  // Butt-jointed at `v = 23.10` behind the 0.35 m north wall; `t = 23.10 - v`
  const vHi = V_N - WALL_THK; // 23.10
  const f = new Front(b, P(U_W, vHi), P(U_W, V_NW_S)); // len = 8.35
  const T = (v: number) => vHi - v;

  // Painted `stone` base (`y = -0.48..3.32`): semi-sunken 4x2 window + lower 4-pane cutout of T-window + utility box
  const semiLo = opening(T(21.75), T(17.85), 0.22, 1.68);
  const nwTLo = opening(T(21.72), T(17.92), 2.30, 3.18);
  cutSlabWall(f, rect(0, f.len, FOOT, Y_PAINT), [semiLo, nwTLo], STONE, 0.18);

  // Small concrete utility meter cabinet near north corner (`rect/west-middle.jpg` at `t = 0.9..1.2`)
  solid(f, T(22.58), T(22.30), 0.00, 0.85, 0, 0.065, CONCRETE);

  // Semi-sunken classroom window: `[wide | narrow] || [narrow | wide]`, 2 rows (`photos/west-2.jpg`, `rect/west-middle.jpg`)
  const semiL: PaneGridSpec = {depth: 0.18, colWeights: [1.45, 0.90], rowWeights: [0.85, 0.55]};
  const semiR: PaneGridSpec = {depth: 0.18, colWeights: [0.90, 1.45], rowWeights: [0.85, 0.55]};
  glazeSplitClassroomHole(f, semiLo, semiL, semiR, 0.14);
  concreteSill(f, semiLo.t - semiLo.w / 2, semiLo.t + semiLo.w / 2, semiLo.y0, 0.08, 0.075);

  // Upper `brick` wall (`y = 3.32..9.75`), shaped around the NW hanging bay (`v = 16.62..23.28, y = 5.72..9.74`)
  // so the wall behind the hanging bay's glass stays completely open into the building
  const nwTHi = opening(T(22.55), T(17.05), 3.38, 4.90);
  const nwVent = opening(T(19.95), T(19.65), 5.16, 5.26);
  const nwBrickRing: P2[] = [
    [0, Y_PAINT],
    [f.len, Y_PAINT],
    [f.len, Y_NW_STUDIO_LO],
    [T(16.78), Y_NW_STUDIO_LO],
    [T(16.78), 5.72],
    [0, 5.72],
  ];
  cutSlabWall(f, nwBrickRing, [nwTHi, nwVent], BRICK, 0.18);
  glazeTWindow(f, nwTLo, nwTHi, 2, false);
  solid(f, nwVent.t - nwVent.w / 2, nwVent.t + nwVent.w / 2, nwVent.y0, nwVent.y1, -0.18, -0.14, DARK);

  // NW overhanging 1st/2nd-floor classroom bay (`u = 1.05 -> 0.03`, `v = 16.62..23.28`, `y = 5.25..9.74`)
  const fullW = new Front(b, P(U_W, V_N), P(U_W, V_S_BAY)); // t = 23.45 - v
  buildClassroomBay({
    host: fullW,
    t0: V_N - 23.28,
    t1: V_N - 16.62,
    proj: U_W - U_W_BAY,
    yConsole0: 5.25,
    yFloor0: 5.72,
    yFloor1: 5.92,
    yWin0: 6.34,
    yWin1: 9.12,
    yVent1: 9.52,
    yCap1: Y_NW_STUDIO_LO,
    awnings: 'none',
  });
  rainPipe(f, T(15.05), FOOT, Y_NW_STUDIO_LO);
}

// ---------------------------------------------------------------------------------------------------------------
// 2. North-West Glazed Top Storey & Circular Barrel-Vault Metal Roof (`u = 0.03..8.00, v = 14.75..23.45`)

function buildNorthWestTopStudioAndBarrel(b: BuildingTools) {
  const thk = 0.16;
  const depth = 0.08;

  // Cantilevered concrete floor plate (`u = 0.03..8.00, v = 14.75..23.45, y = 9.75..9.92`)
  const westStudio = new Front(b, P(U_W_BAY, V_N), P(U_W_BAY, V_NW_S)); // len = 8.70, +o = west
  solid(westStudio, 0, westStudio.len, Y_NW_STUDIO_LO, 9.92, -(U_BARREL_E - U_W_BAY), 0.03, CONCRETE);

  // A. West glazed elevation (`u = 0.03`, `v = 14.75..23.45`, `y = 9.92..11.76`): 4 equal structural bays
  const wInnerSpan = westStudio.len - 2 * thk; // 8.38
  const westInner = new Front(b, P(U_W_BAY, V_N - thk), P(U_W_BAY, V_NW_S + thk));
  const bayStep = (wInnerSpan - 0.12) / 4;
  const wHoles: Hole[] = [0, 1, 2, 3].map(i =>
    opening(0.06 + i * bayStep + 0.04, 0.06 + (i + 1) * bayStep - 0.04, 9.98, 11.70),
  );
  cutOpenBackWall(westInner, rect(0, wInnerSpan, 9.92, 11.76), wHoles, STONE, depth, thk);

  for (let i = 0; i < 4; i++) {
    const h = wHoles[i];
    if (i === 0 || i === 3) {
      // Outer bays 1 & 4: 2x2 panes (`rect/west-north.jpg`)
      glazeHole(westInner, h, {
        depth,
        frameW: 0.056,
        frameD: 0.040,
        colWeights: [1, 1],
        rowWeights: [1, 0.92],
      });
    } else {
      // Middle bays 2 & 3: 3 casement panes below transom, 2 wide panes above transom (`rect/west-north.jpg`)
      const ht0 = h.t - h.w / 2;
      const ht1 = h.t + h.w / 2;
      const fw = 0.056;
      const tr0 = 10.82;
      const tr1 = 10.88;
      closedFrameRect(westInner, ht0, ht1, h.y0, h.y1, fw, -depth, -depth + 0.040, WHITE);
      solid(westInner, ht0 + fw, ht1 - fw, tr0, tr1, -depth, -depth + 0.038, WHITE);
      glazeRegion(westInner, ht0 + fw, ht1 - fw, h.y0 + fw, tr0, {
        depth,
        frameW: 0,
        colWeights: [1, 1, 1],
        rowWeights: [1],
      });
      glazeRegion(westInner, ht0 + fw, ht1 - fw, tr1, h.y1 - fw, {
        depth,
        frameW: 0,
        colWeights: [1, 1],
        rowWeights: [1],
      });
    }
  }

  // B. South glazed return of NW top storey (`v = 14.75, u = 0.03..2.65, y = 9.92..11.76`, `rect/west-south.jpg`)
  const southStudio = new Front(b, P(U_W_BAY, V_NW_S), P(U_MID_W, V_NW_S)); // len = 2.62, +o = south
  const sHole1 = opening(0.20, 1.12, 9.98, 11.70);
  const sHole2 = opening(1.36, 2.44, 9.98, 11.70);
  cutOpenBackWall(southStudio, rect(0, southStudio.len, 9.92, 11.76), [sHole1, sHole2], STONE, depth, thk);
  for (const sh of [sHole1, sHole2]) {
    glazeHole(southStudio, sh, {depth, frameW: 0.054, frameD: 0.038, colWeights: [1], rowWeights: [1, 0.92]});
  }

  // C. North clerestory & arched barrel-vault gable (`v = 23.45, u = 0.03..8.00`, `rect/north.jpg`, `photos/north-west.jpg`)
  const northStudio = new Front(b, P(U_BARREL_E, V_N), P(U_W_BAY, V_N)); // len = 7.97, t = 8.00 - u, +o = north
  const TN = (u: number) => U_BARREL_E - u;
  const nWestBay = opening(TN(1.16), TN(0.20), 9.98, 11.70);
  const nSpan1 = opening(TN(3.35), TN(1.48), 9.98, 11.70);
  const nSpan2 = opening(TN(5.48), TN(3.60), 9.98, 11.70);
  const nSpan3 = opening(TN(7.62), TN(5.72), 9.98, 11.70);
  cutOpenBackWall(northStudio, rect(0, northStudio.len, 9.92, 11.76), [nWestBay, nSpan1, nSpan2, nSpan3], STONE, depth, thk);
  glazeHole(northStudio, nWestBay, {depth, frameW: 0.054, frameD: 0.038, colWeights: [1], rowWeights: [1, 0.92]});
  for (const nh of [nSpan1, nSpan2, nSpan3]) {
    glazeHole(northStudio, nh, {depth, frameW: 0.056, frameD: 0.040, colWeights: [1, 1], rowWeights: [1, 0.92]});
  }

  // Flat `y = 11.84` perimeter roof over the west glazed strip (`u = 0.03..1.28, v = 14.75..23.45`), inset `slate` deck
  solid(westStudio, -0.04, westStudio.len + 0.04, 11.76, Y_NW_STUDIO_HI, -0.14, 0.06, CONCRETE);
  solid(southStudio, -0.04, U_BARREL_W - U_W_BAY + 0.04, 11.76, Y_NW_STUDIO_HI, -0.14, 0.06, CONCRETE);
  solid(northStudio, TN(U_BARREL_W) - 0.04, northStudio.len + 0.04, 11.76, Y_NW_STUDIO_HI, -0.14, 0.06, CONCRETE);
  solid(westStudio, 0.14, westStudio.len - 0.14, 11.74, 11.83, -(U_BARREL_W - U_W_BAY + 0.06), -0.14, ROOF);

  // D. North and south curved barrel-vault lunette gable walls (`u = 1.25..8.00`), tucked cleanly inside the barrel arch
  //    All window holes keep >= 0.28 m clearance below the `copper` barrel roof so zero opening part touches or pierces the roof
  const archSteps = 16;
  const rIn = BARREL_ROUT - BARREL_THK; // 4.795
  const northArchRing: P2[] = [[TN(U_BARREL_E), 11.76], [TN(U_BARREL_W), 11.76]];
  for (let i = 0; i <= archSteps; i++) {
    const u = U_BARREL_W + ((U_BARREL_E - U_BARREL_W) * i) / archSteps;
    northArchRing.push([TN(u), barrelY(u, rIn + 0.02)]);
  }
  const nLun1 = opening(TN(4.05), TN(2.75), 11.96, 13.05);
  const nLun2 = opening(TN(5.85), TN(4.30), 11.96, 13.68);
  const nLun3 = opening(TN(7.25), TN(6.10), 11.96, 13.15);
  cutOpenBackWall(northStudio, northArchRing, [nLun1, nLun2, nLun3], STONE, 0.07, 0.20);
  for (const lh of [nLun1, nLun2, nLun3]) {
    glazeHole(northStudio, lh, {depth: 0.07, frameW: 0.052, frameD: 0.036, colWeights: [1, 1], rowWeights: [1]});
  }

  // South barrel-vault lunette gable (`v = 14.75, u = 1.25..8.00`) rising above `y = 11.76` (west) and `y = 12.10` (east)
  const southArch = new Front(b, P(U_BARREL_W, V_NW_S), P(U_BARREL_E, V_NW_S)); // len = 6.75, t = u - 1.25
  const TS = (u: number) => u - U_BARREL_W;
  const southArchRing: P2[] = [
    [0, 11.76],
    [TS(U_MID_W), 11.76],
    [TS(U_MID_W), Y_MAIN_DECK],
    [TS(U_BARREL_E), Y_MAIN_DECK],
  ];
  for (let i = archSteps; i >= 0; i--) {
    const u = U_BARREL_W + ((U_BARREL_E - U_BARREL_W) * i) / archSteps;
    southArchRing.push([TS(u), barrelY(u, rIn + 0.02)]);
  }
  const sLun = opening(TS(3.40), TS(6.60), 12.28, 13.55);
  cutOpenBackWall(southArch, southArchRing, [sLun], STONE, 0.07, 0.20);
  glazeHole(southArch, sLun, {depth: 0.07, frameW: 0.052, frameD: 0.036, colWeights: [1, 1, 1], rowWeights: [1]});

  // East springing wall of barrel vault (`u = 8.00, v = 14.75..23.10, y = 12.10..13.43`) closing onto the `y = 12.10` main roof
  const barrelEast = new Front(b, P(U_BARREL_E, V_NW_S), P(U_BARREL_E, V_N - WALL_THK));
  const eBarWin = opening(1.20, barrelEast.len - 1.20, 12.34, 13.12);
  cutOpenBackWall(barrelEast, rect(0, barrelEast.len, Y_MAIN_DECK, barrelY(U_BARREL_E, rIn + 0.02)), [eBarWin], STONE, 0.07, 0.22);
  glazeHole(barrelEast, eBarWin, {depth: 0.07, frameW: 0.052, frameD: 0.036, colWeights: [1, 1, 1, 1], rowWeights: [1]});

  // E. Circular standing-seam metal barrel roof (`u = 1.25..8.08, v = 14.66..23.60`, `copper`)
  //    Extruded along north-south front at `u = 0` (`t` runs south-to-north `v = 14.66..23.60`, `-o = +u` eastward!)
  const vaultRun = new Front(b, P(0, V_NW_S - 0.09), P(0, V_N + 0.15)); // len = 8.94, +o = +u (eastward!)
  const u0 = U_BARREL_W - 0.04;
  const u1 = U_BARREL_E + 0.08;
  const outerArc: P2[] = [];
  const innerArc: P2[] = [];
  for (let i = 0; i <= archSteps; i++) {
    const u = u0 + ((u1 - u0) * i) / archSteps;
    outerArc.push([u, barrelY(u, BARREL_ROUT)]);
    innerArc.push([u, barrelY(u, rIn)]);
  }
  const vaultProfile: P2[] = [...innerArc, ...outerArc.reverse()];
  vaultRun.run(vaultProfile, 0, vaultRun.len, STEEL, true);

  // Standing-seam curved ribs proud (>= 5.5 cm) over the barrel vault (`photos/north-west.jpg`, `aerial-north-up.jpg`)
  const ribOut: P2[] = [];
  const ribIn: P2[] = [];
  for (let i = 0; i <= archSteps; i++) {
    const u = u0 + ((u1 - u0) * i) / archSteps;
    ribOut.push([u, barrelY(u, BARREL_ROUT + 0.058)]);
    ribIn.push([u, barrelY(u, BARREL_ROUT - 0.005)]);
  }
  const ribProfile: P2[] = [...ribIn, ...ribOut.reverse()];
  const nSeamBays = 7;
  for (let i = 0; i <= nSeamBays; i++) {
    const rt = 0.06 + ((vaultRun.len - 0.12) * i) / nSeamBays;
    vaultRun.run(ribProfile, rt - 0.03, rt + 0.03, STEEL, true);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// 3. West Front — Central Stepped Stair, Outside Steps & Sheltered Entrance (`v = 8.55..14.75`)

function buildWestCentralStairAndEntrance(b: BuildingTools) {
  // A. Recessed central hall wall at `u = 2.65` (`v = 9.32..14.75`, `len = 5.43`, `t = 14.75 - v`)
  const hall = new Front(b, P(U_MID_W, V_NW_S), P(U_MID_W, 9.32));

  // Lower `stone` porch back wall (`y = -0.48..4.15`): upper landing door (`y = 3.00..3.92`, clear above `y = 2.94` balustrade)
  // and ground-floor main glazed entrance (`v = 9.55..11.25 -> t = 3.50..5.20, y = 0.00..2.85`)
  const upperDoor = opening(0.62, 1.45, 3.00, 3.92); // v = 13.30..14.13
  const mainEntry = opening(3.50, 5.20, 0.00, 2.85); // v = 9.55..11.25
  cutSlabWall(hall, rect(0, hall.len, FOOT, 4.15), [upperDoor, mainEntry], STONE, 0.18);

  // Upper landing white door with narrow right glazed vision strip (`rect/west-middle.jpg`, `photos/west-2.jpg`)
  glazeHole(hall, upperDoor, {
    depth: 0.18,
    frameW: 0.056,
    frameD: 0.040,
    colWeights: [2.5, 0.85],
    rowWeights: [1],
    solidCells: [{col: 0, row: 0, colName: WHITE}],
  });

  // Ground-floor main glazed entrance door + left 2-pane sidelight + upper fanlight (`rect/west-middle.jpg`, `rect/west-south.jpg`)
  const ed = 0.18;
  closedFrameRect(hall, 3.50, 5.20, 0.00, 2.85, 0.070, -ed, -ed + 0.050, WHITE);
  solid(hall, 3.57, 5.13, 2.12, 2.19, -ed, -ed + 0.048, WHITE); // transom
  solid(hall, 4.22, 4.29, 0.07, 2.78, -ed, -ed + 0.048, WHITE); // door post
  // Left 2-row glazed sidelight
  glazeRegion(hall, 3.57, 4.22, 0.07, 2.12, {
    depth: ed,
    frameW: 0,
    colWeights: [1],
    rowWeights: [0.35, 0.90, 0.80],
    solidCells: [{col: 0, row: 0, colName: WHITE}],
  });
  // Right glazed door leaf with white foot panel and steel pull handle
  closedFrameRect(hall, 4.29, 5.13, 0.07, 2.12, 0.052, -ed, -ed + 0.038, WHITE);
  solid(hall, 4.342, 5.078, 0.07, 0.36, -ed, -ed + 0.034, WHITE);
  hall.patch(4.340, 5.080, 0.358, 2.070, -ed, GLASS);
  closedCylinder(hall, 4.40, -ed + 0.055, 0.92, 1.22, 0.014, STEEL, 8);
  // Top glazed fanlights
  hall.patch(3.568, 4.222, 2.188, 2.782, -ed, GLASS);
  hall.patch(4.288, 5.132, 2.188, 2.782, -ed, GLASS);

  // Two small round/square concrete wall blocks beside the stair handrail (`rect/west-south.jpg` at `t = 13.3..13.8, y = 2.0`)
  solid(hall, 2.72, 2.86, 1.94, 2.08, 0, 0.06, CONCRETE);
  solid(hall, 3.04, 3.18, 1.94, 2.08, 0, 0.06, CONCRETE);

  // Outdoor concrete steps rising northward (`t = 3.55 -> 1.40, y = 0..1.90`), upper landing & stepped painted `stone` balustrade
  solid(hall, 3.40, 5.35, FOOT, 0.04, 0, 1.35, CONCRETE); // entrance threshold slab
  solid(hall, 0.00, 1.40, FOOT, 1.90, 0, 1.20, CONCRETE); // upper landing slab
  const nSteps = 9;
  for (let i = 0; i < nSteps; i++) {
    const tHi = 3.56 - (2.16 * i) / nSteps;
    const tLo = 3.56 - (2.16 * (i + 1)) / nSteps;
    const sy = ((i + 1) / nSteps) * 1.90;
    solid(hall, tLo, tHi, FOOT, sy, 0, 1.18, CONCRETE);
  }

  // Sloping steel handrail (`copper`) up the porch wall (`rect/west-south.jpg`)
  hall.prism([[1.40, 2.82], [3.50, 0.96], [3.50, 1.02], [1.40, 2.88]], 0.055, 0.11, STEEL);

  // Stepped painted `stone` outer balustrade wall (`rect/west-middle.jpg`, `rect/west-south.jpg`, `photos/west-2.jpg`):
  // wider upper landing enclosure (`t = 0.00..1.40`, `y <= 2.94`, `o = 1.20..1.55` -> `u = 1.10..1.45`) and three descending steps
  solid(hall, 0.00, 1.40, FOOT, 2.94, 1.20, 1.55, STONE);
  solid(hall, 1.40, 2.12, FOOT, 2.76, 1.18, 1.40, STONE);
  solid(hall, 2.12, 2.84, FOOT, 2.24, 1.18, 1.40, STONE);
  solid(hall, 2.84, 3.56, FOOT, 1.72, 1.18, 1.40, STONE);

  // North return cheek closing the upper stair porch (`v = 14.75, u = 1.40..2.65`, below `y = 5.40` and `y = 7.84..9.75`)
  const porchN = new Front(b, P(U_W + WALL_THK, V_NW_S), P(U_MID_W, V_NW_S)); // faces south (-v)
  cutSlabWall(porchN, rect(0, porchN.len, FOOT, Y_PAINT), [], STONE, 0.16);
  cutSlabWall(porchN, rect(0, porchN.len, Y_PAINT, 5.40), [], BRICK, 0.16);
  cutSlabWall(porchN, rect(0, porchN.len, 7.84, Y_NW_STUDIO_LO), [], BRICK, 0.16);

  // North-facing glazed return of the L-shaped ground-floor vestibule (`v = 9.32, u = 1.25..2.65`, `rect/west-north.jpg`)
  const vestN = new Front(b, P(U_MID_W, 9.32), P(U_STAIR_W, 9.32)); // len = 1.40, faces north (+v)
  const vestSideHole = opening(0.22, 1.18, 0.56, 2.38);
  cutOpenBackWall(vestN, rect(0, vestN.len, FOOT, 3.14), [vestSideHole], STONE, 0.10, 0.18);
  glazeHole(vestN, vestSideHole, {depth: 0.10, frameW: 0.058, frameD: 0.042, colWeights: [1, 1], rowWeights: [1, 0.9]});

  // Upper `brick` central hall wall at `u = 2.65` (`v = 9.25..14.75, y = 7.84..12.22`, leaving `y = 4.15..7.84` open behind stair glass)
  const hallHi = new Front(b, P(U_MID_W, V_NW_S), P(U_MID_W, V_SW_N)); // len = 5.50
  cutSlabWall(hallHi, rect(0, hallHi.len, 7.84, Y_MAIN_TOP), [], BRICK, 0.16);

  // B. Projecting Stepped Stair Wall at `u = 1.25` (`v = 8.55..14.75`, `len = 6.20`, `t = 14.75 - v`)
  const stair = new Front(b, P(U_STAIR_W, V_NW_S), P(U_STAIR_W, V_STAIR_S));

  // Entrance porch ceiling slab (`t = 3.50..6.20, y = 3.14..3.38`) and diagonal sloping concrete stair soffit (`y = 5.36 -> 3.38`)
  solid(stair, 3.50, 6.20, 3.14, 3.38, -1.40, 0.06, CONCRETE);
  const soffitRing: P2[] = [
    [0, 5.36],
    [1.15, 5.36],
    [3.68, 3.38],
    [6.20, 3.38],
    [6.20, 4.18],
    [3.78, 4.18],
    [1.25, 5.76],
    [0, 5.76],
  ];
  stair.prism(soffitRing, -1.40, 0.02, CONCRETE);

  // Ground-floor narrow west-facing vestibule column (`t = 5.43..6.20`, `v = 8.55..9.32`, `y = -0.48..3.14`, `rect/west-south.jpg`)
  const vestWestHole = opening(5.64, 6.12, 0.08, 3.06);
  cutOpenBackWall(stair, rect(5.43, 6.20, FOOT, 3.14), [vestWestHole], STONE, 0.10, 0.18);
  glazeHole(stair, vestWestHole, {
    depth: 0.10,
    frameW: 0.054,
    frameD: 0.038,
    colWeights: [1],
    rowWeights: [1.10, 0.96, 0.68],
    solidCells: [{col: 0, row: 2, colName: WHITE}],
  });

  // Eight stepped white-framed stair window columns (`rect/west-south.jpg`, `rect/west-north.jpg`)
  // Open-backed wall (`cutOpenBackWall`) so zero opaque back face lies behind the stair glass
  const stairHoles: Hole[] = [
    opening(0.08, 0.76, 5.88, 7.72), // #1 top landing sill 5.88
    opening(0.84, 1.52, 5.88, 7.72), // #2 top landing sill 5.88
    opening(1.60, 2.28, 5.88, 7.72), // #3 top landing sill 5.88
    opening(2.36, 3.04, 5.40, 7.72), // #4 step down to 5.40
    opening(3.12, 3.80, 4.86, 7.72), // #5 step down to 4.86
    opening(3.88, 4.58, 4.30, 7.72), // #6 full-height pane at 4.30
    opening(4.66, 5.38, 4.30, 7.72), // #7 4.30 with horizontal transom at 5.88
    opening(5.48, 6.12, 4.30, 6.72), // #8 tucked under SW `y = 6.80` pier overhang, 3 rows (top white panel)
  ];
  const stairWallRing: P2[] = [
    [0, 5.76],
    [1.25, 5.76],
    [3.78, 4.18],
    [6.20, 4.18],
    [6.20, 6.80],
    [5.44, 6.80],
    [5.44, Y_W_STAIR_TOP],
    [0, Y_W_STAIR_TOP],
  ];
  cutOpenBackWall(stair, stairWallRing, stairHoles, BRICK, 0.12, 0.20);

  for (let i = 0; i < 6; i++) {
    glazeHole(stair, stairHoles[i], {depth: 0.12, frameW: 0.058, frameD: 0.042, colWeights: [1], rowWeights: [1]});
  }
  glazeHole(stair, stairHoles[6], {
    depth: 0.12,
    frameW: 0.058,
    frameD: 0.042,
    colWeights: [1],
    rowWeights: [1.54, 1.80],
  });
  glazeHole(stair, stairHoles[7], {
    depth: 0.12,
    frameW: 0.056,
    frameD: 0.040,
    colWeights: [1],
    rowWeights: [0.82, 0.80, 0.72],
    solidCells: [{col: 0, row: 2, colName: WHITE}],
  });

  // Proud white mullions, continuous white head rail and stepped white sill trims (>= 5.5 cm proud)
  solid(stair, 0.02, 5.42, 7.72, 7.78, 0, 0.06, WHITE);
  const mullions: [number, number, number, number][] = [
    [0.02, 0.08, 5.82, 7.72],
    [0.76, 0.84, 5.82, 7.72],
    [1.52, 1.60, 5.82, 7.72],
    [2.28, 2.36, 5.34, 7.72],
    [3.04, 3.12, 4.80, 7.72],
    [3.80, 3.88, 4.24, 7.72],
    [4.58, 4.66, 4.24, 7.72],
    [5.38, 5.43, 4.24, 7.72],
  ];
  for (const [ma, me, my0, my1] of mullions) {
    solid(stair, ma, me, my0, my1, 0, 0.06, WHITE);
  }
  for (const [sa, se, sy] of [
    [0.02, 2.36, 5.82],
    [2.28, 3.12, 5.34],
    [3.04, 3.88, 4.80],
    [3.80, 6.16, 4.24],
  ] as const) {
    solid(stair, sa, se, sy, sy + 0.06, 0, 0.065, WHITE);
  }

  // Concrete stair roof coping (`y = 7.78..7.90`) and inset `slate` stair roof deck (`>= 10 cm` inside outer faces)
  solid(stair, 0, 5.44, Y_W_STAIR_TOP, 7.90, -0.16, 0.075, CONCRETE);
  solid(stair, 0.08, 5.36, 7.74, 7.86, -1.40, -0.16, ROOF);
}

// ---------------------------------------------------------------------------------------------------------------
// 4. West Front — South-West Quarter Main Wall, T-Window & 2nd-Floor Hanging Bay (`v = 0.25..9.25`)

function buildWestSouthQuarter(b: BuildingTools) {
  // Ground-floor `stone` wall runs `v = 0.25..8.55` at `u = 1.05` (`t = 8.55 - v`)
  const swLo = new Front(b, P(U_W, V_STAIR_S), P(U_W, V_S_LO)); // len = 8.30
  const TL = (v: number) => V_STAIR_S - v;

  const tWinLo = opening(TL(5.75), TL(3.95), 0.68, 1.46); // 2-pane lower cutout
  const tWinHi = opening(TL(7.65), TL(2.05), 1.58, 2.98); // upper wide band
  const swCornerLo = opening(TL(0.98), TL(0.32), 0.80, 2.98); // SW corner 1x3 window (`rect/west-middle.jpg` t = 22.4..23.2)
  const swLoRing: P2[] = [
    [0, FOOT],
    [swLo.len, FOOT],
    [swLo.len, 3.45],
    [TL(V_S_HI), 3.45],
    [TL(V_S_HI), Y_PAINT],
    [0, Y_PAINT],
  ];
  cutSlabWall(swLo, swLoRing, [tWinLo, tWinHi, swCornerLo], STONE, 0.18);
  rainPipe(swLo, TL(8.42), FOOT, 7.32);

  glazeTWindow(swLo, tWinLo, tWinHi, 1, false);
  glazeHole(swLo, swCornerLo, {
    depth: 0.18,
    frameW: 0.062,
    frameD: 0.044,
    colWeights: [1],
    rowWeights: [0.86, 0.86, 0.48],
    solidCells: [{col: 0, row: 2, colName: WHITE}],
  });
  concreteSill(swLo, swCornerLo.t - swCornerLo.w / 2, swCornerLo.t + swCornerLo.w / 2, swCornerLo.y0);
  concreteLintel(swLo, swCornerLo.t - swCornerLo.w / 2, swCornerLo.t + swCornerLo.w / 2, swCornerLo.y1, 0.18, 0.10);

  // Upper `brick` SW west wall (`u = 1.05`, `v = 1.04..9.25`), stepping over Column 8 of the stair (`v = 8.55..9.25` above `y = 6.80`)
  // and shaped open behind the SW 2nd-floor hanging bay (`v = 1.31..8.39, y = 7.80..11.68`)
  const swHi = new Front(b, P(U_W, V_SW_N), P(U_W, V_S_HI)); // len = 8.21, t = 9.25 - v
  const TH = (v: number) => V_SW_N - v;
  const swVent = opening(TH(5.00), TH(4.70), 3.44, 3.54);
  // 1) Lower `brick` band (`y = 3.32..7.80` on `v = 1.04..8.55`, plus overhang `v = 8.55..9.25` at `y = 6.80..7.80`)
  const swMidRing: P2[] = [
    [0, 6.80],
    [TH(V_STAIR_S), 6.80],
    [TH(V_STAIR_S), Y_PAINT],
    [swHi.len, Y_PAINT],
    [swHi.len, 7.80],
    [0, 7.80],
  ];
  cutSlabWall(swHi, swMidRing, [swVent], BRICK, 0.18);
  solid(swHi, swVent.t - swVent.w / 2, swVent.t + swVent.w / 2, swVent.y0, swVent.y1, -0.18, -0.14, DARK);
  // Concrete corbel soffit under the `y = 6.80` overhang (`v = 8.55..9.25`, `u = 1.05..1.25`)
  solid(swHi, 0, TH(V_STAIR_S), 6.76, 6.84, -0.22, 0.04, CONCRETE);

  // 2) Upper U-shaped `brick` parapet frame around the SW hanging bay (`y = 7.80..12.20`, open behind `v = 1.31..8.39, y = 7.80..11.68`)
  const swTopRing: P2[] = [
    [0, 7.80],
    [TH(8.39), 7.80],
    [TH(8.39), 11.68],
    [TH(1.31), 11.68],
    [TH(1.31), 7.80],
    [swHi.len, 7.80],
    [swHi.len, Y_SW_TOP],
    [0, Y_SW_TOP],
  ];
  cutSlabWall(swHi, swTopRing, [], BRICK, 0.18);

  // North return cheek of SW high block (`v = 9.25, u = 1.40..2.65, y = 7.84..12.20`) closing back to the `u = 2.65` hall wall
  const swReturnN = new Front(b, P(U_MID_W, V_SW_N), P(U_W + WALL_THK, V_SW_N)); // faces north (+v)
  cutSlabWall(swReturnN, rect(0, swReturnN.len, 7.84, Y_SW_TOP), [], BRICK, 0.16);

  // SW 2nd-floor overhanging classroom bay (`u = 1.05 -> 0.03`, `v = 1.15..8.55`, `y = 7.32..11.72`)
  const fullW = new Front(b, P(U_W, V_N), P(U_W, V_S_BAY));
  buildClassroomBay({
    host: fullW,
    t0: V_N - V_STAIR_S,
    t1: V_N - 1.15,
    proj: U_W - U_W_BAY,
    yConsole0: 7.32,
    yFloor0: 7.80,
    yFloor1: 8.00,
    yWin0: 8.44,
    yWin1: 11.12,
    yVent1: 11.50,
    yCap1: 11.72,
    awnings: 'none',
  });
}

// ---------------------------------------------------------------------------------------------------------------
// 5. South Front: Two Hanging Red-Awning Bays, Recessed Entrance, Grey-Green Balcony & Lettering

function buildSouthFront(b: BuildingTools) {
  // A. Left & Right Ground-Floor `stone` Walls at `v = 0.25` (`y = -0.48..3.45`)
  // Left ground wall (`u = 1.40..7.33`, butt-jointed at `u = 1.40` behind SW west ground wall)
  const sLoL = new Front(b, P(U_W + WALL_THK, V_S_LO), P(U_S_PORT_W, V_S_LO)); // len = 5.93, t = u - 1.40
  const sWinL = opening(1.52 - (U_W + WALL_THK), 7.04 - (U_W + WALL_THK), 0.75, 2.95);
  const sVentL = opening(2.65 - (U_W + WALL_THK), 3.75 - (U_W + WALL_THK), 3.20, 3.34);
  cutSlabWall(sLoL, rect(0, sLoL.len, FOOT, 3.45), [sWinL, sVentL], STONE, 0.18);

  const sLeftHalf: PaneGridSpec = {
    depth: 0.18,
    colWeights: [1, 1.3],
    rowWeights: [1.45, 0.55],
    solidCells: [{col: 0, row: 1, colName: WHITE}],
  };
  const sRightHalf: PaneGridSpec = {
    depth: 0.18,
    colWeights: [1, 1, 1],
    rowWeights: [1.45, 0.55],
  };
  glazeSplitClassroomHole(sLoL, sWinL, sLeftHalf, sRightHalf, 0.14, 0.42);
  concreteSill(sLoL, sWinL.t - sWinL.w / 2, sWinL.t + sWinL.w / 2, sWinL.y0);
  solid(sLoL, sVentL.t - sVentL.w / 2, sVentL.t + sVentL.w / 2, sVentL.y0, sVentL.y1, -0.18, -0.14, DARK);
  // Narrow pulled-out red awning over the right half of the left ground window (`rect/south-far.jpg` t = 3.8..7.1)
  slopingAwning(sLoL, 3.80 - (U_W + WALL_THK), 7.08 - (U_W + WALL_THK), 2.98, 2.56, 0.48);

  // Right ground wall (`u = 11.78..18.00`)
  const sLoR = new Front(b, P(U_S_PORT_E, V_S_LO), P(U_SE_E, V_S_LO)); // len = 6.22, t = u - 11.78
  const sWinR = opening(0.28, 5.88, 0.75, 2.95);
  const sVentR = opening(2.45, 3.55, 3.20, 3.34);
  cutSlabWall(sLoR, rect(0, sLoR.len, FOOT, 3.45), [sWinR, sVentR], STONE, 0.18);
  const sSymHalfL: PaneGridSpec = {
    depth: 0.18,
    colWeights: [1, 1, 1],
    rowWeights: [1.45, 0.55],
    solidCells: [{col: 0, row: 1, colName: WHITE}],
  };
  glazeSplitClassroomHole(sLoR, sWinR, sSymHalfL, sRightHalf, 0.14, 0.50);
  concreteSill(sLoR, sWinR.t - sWinR.w / 2, sWinR.t + sWinR.w / 2, sWinR.y0);
  solid(sLoR, sVentR.t - sVentR.w / 2, sVentR.t + sVentR.w / 2, sVentR.y0, sVentR.y1, -0.18, -0.14, DARK);

  // B. Central Recessed South Entrance Porch (`u = 7.33..11.78`, back wall at `v = 2.45`, `y = -0.48..3.45`)
  const porchBack = new Front(b, P(U_S_PORT_W, V_S_PORCH), P(U_S_PORT_E, V_S_PORCH)); // len = 4.45
  const sPorchDoors = opening(1.32, 3.12, 0.00, 2.34);
  const sPorchWin = opening(3.32, 4.02, 1.15, 2.28);
  cutSlabWall(porchBack, rect(0, porchBack.len, FOOT, 3.45), [sPorchDoors, sPorchWin], STONE, 0.18);

  // White-framed double dark entrance doors (`photos/south-east.jpg`, `rect/south-far-2.jpg`)
  const pd = 0.18;
  closedFrameRect(porchBack, 1.32, 3.12, 0.00, 2.34, 0.072, -pd, -pd + 0.050, WHITE);
  solid(porchBack, 2.185, 2.255, 0.072, 2.268, -pd, -pd + 0.048, WHITE);
  for (const [da, de] of [[1.392, 2.185], [2.255, 3.048]] as const) {
    closedFrameRect(porchBack, da, de, 0.072, 2.268, 0.048, -pd, -pd + 0.036, WHITE);
    // Glass above and below a white rail; the foot of the doors is behind the hedge on every photo
    solid(porchBack, da + 0.048, de - 0.048, 0.98, 1.08, -pd, -pd + 0.032, WHITE);
    porchBack.patch(da + 0.046, de - 0.046, 0.118, 2.222, -pd, GLASS);
  }
  glazeHole(porchBack, sPorchWin, {depth: pd, frameW: 0.056, frameD: 0.040, colWeights: [1], rowWeights: [1]});

  // East & west side cheeks of the recessed south porch (`v = 0.60..2.45`, butt-jointed behind `v = 0.25` ground walls)
  const porchCheekW = new Front(b, P(U_S_PORT_W, V_S_LO + WALL_THK), P(U_S_PORT_W, V_S_PORCH)); // faces east (+u)
  cutSlabWall(porchCheekW, rect(0, porchCheekW.len, FOOT, 3.45), [], STONE, 0.16);
  const porchCheekE = new Front(b, P(U_S_PORT_E, V_S_PORCH), P(U_S_PORT_E, V_S_LO + WALL_THK)); // faces west (-u)
  cutSlabWall(porchCheekE, rect(0, porchCheekE.len, FOOT, 3.45), [], STONE, 0.16);
  // Porch ceiling soffit slab (`v = 1.04..2.45, y = 3.38..3.52`)
  solid(porchBack, 0, porchBack.len, 3.38, 3.52, 0, V_S_PORCH - V_S_HI, CONCRETE);

  // C. Main Upper South `brick` Wall at `v = 1.04` (`u = 1.05..18.00`), shaped open behind the two 1st-floor bays
  //    (`u = 1.21..7.17` and `u = 11.94..17.84`, `y = 3.45..7.14`), rising to `y = 11.98` (with SW raised corner to `12.20`)
  const sHi = new Front(b, P(U_W, V_S_HI), P(U_SE_E, V_S_HI)); // len = 16.95, t = u - 1.05
  const TS = (u: number) => u - U_W;
  const sBrickRing: P2[] = [
    [TS(U_S_PORT_W) - 0.16, 3.45],
    [TS(U_S_PORT_E) + 0.16, 3.45],
    [TS(U_S_PORT_E) + 0.16, 7.14],
    [sHi.len - 0.16, 7.14],
    [sHi.len - 0.16, 3.45],
    [sHi.len, 3.45],
    [sHi.len, Y_S_TOP],
    [TS(2.10), Y_S_TOP],
    [TS(2.10), Y_SW_TOP],
    [0, Y_SW_TOP],
    [0, 3.45],
    [0.16, 3.45],
    [0.16, 7.14],
    [TS(U_S_PORT_W) - 0.16, 7.14],
  ];
  cutSlabWall(sHi, sBrickRing, [], BRICK, 0.18);

  // Central wall lamp block (`u = 9.40..9.70, y = 6.76..7.04`), downpipe (`u = 7.42`) and raised steel `WILLEMSPARKSCHOOL` lettering (`y = 8.30`)
  rainPipe(sHi, TS(7.42), 3.64, 7.14);
  solid(sHi, TS(9.40), TS(9.70), 6.76, 7.04, 0, 0.09, CONCRETE);
  letters(sHi, 'WILLEMSPARKSCHOOL', TS(9.55), 8.30, 0.29, 4.75, 0, 0.06, STEEL);

  // D. Two Overhanging 1st-Floor Classroom Bays (`v = 1.04 -> 0.00`, `proj = 1.04 m`, `y = 3.45..7.18`) with Paired Red Awnings
  const sBaySpec = {
    host: sHi,
    proj: V_S_HI - V_S_BAY, // 1.04 m
    yConsole0: 3.45,
    yFloor0: 3.45,
    yFloor1: 3.68,
    yWin0: 4.34,
    yWin1: 6.52,
    yVent1: 6.92,
    yCap1: 7.18,
    awnings: 'pair' as const,
  };
  buildClassroomBay({...sBaySpec, t0: 0, t1: TS(U_S_PORT_W), apronVentSide: 'right'});
  buildClassroomBay({...sBaySpec, t0: TS(U_S_PORT_E), t1: sHi.len, apronVentSide: 'left'});

  // E. Central Chamfered Grey-Green 1st-Floor Balcony (`u = 7.33..11.78`, projecting `1.10 m` south of `v = 1.04`)
  const bL = TS(U_S_PORT_W); // 6.28
  const bR = TS(U_S_PORT_E); // 10.73
  // Chamfered concrete deck slab + green soffit trim (`y = 3.38..3.64`, `aerial-north-up.jpg`, `rect/south-far.jpg`)
  const deckProfile: P2[] = [
    [bL, 0],
    [bR, 0],
    [bR, 0.65],
    [bR - 0.45, 1.10],
    [bL + 0.45, 1.10],
    [bL, 0.65],
  ];
  const deckPts = deckProfile.map(([t, o]) => sHi.at(t, o));
  const axis = new Front(b, P(0, 0), P(1, 0));
  // Extrude chamfered balcony slab (`y = 3.42..3.64`) and underside green fascia (`y = 3.36..3.42`)
  extrudePlanRing(axis, deckPts, 3.42, 3.64, CONCRETE);
  extrudePlanRing(axis, deckPts, 3.36, 3.42, GREEN);

  // Chamfered grey-green (`green`) solid parapet panels (`y = 3.64..4.52`) and `copper` steel top handrail (`y = 4.54..4.62`)
  const balcWalls: [P2, P2][] = [
    [[bL + 0.04, 0.04], [bL + 0.04, 0.63]],
    [[bL + 0.04, 0.63], [bL + 0.47, 1.06]],
    [[bL + 0.47, 1.06], [bR - 0.47, 1.06]],
    [[bR - 0.47, 1.06], [bR - 0.04, 0.63]],
    [[bR - 0.04, 0.63], [bR - 0.04, 0.04]],
  ];
  for (const [p, q] of balcWalls) {
    const seg = sHi.sub(p, q);
    solid(seg, 0, seg.len, 3.64, 4.52, -0.07, 0, GREEN);
    solid(seg, -0.02, seg.len + 0.02, 4.53, 4.61, -0.08, 0.01, STEEL);
  }
}

/** Watertight vertical extrusion of a counter-clockwise native `[x, z]` plan polygon from `y0` to `y1`. */
function extrudePlanRing(axis: Front, pts: P2[], y0: number, y1: number, c: Col) {
  // Convert native `[x, z]` back into `axis` `(t, o)` coordinates (`axis` is `P(0,0)->P(1,0)`)
  const local: P2[] = pts.map(([x, z]) => {
    const o0 = axis.a;
    const tx = axis.e[0] - o0[0];
    const tz = axis.e[1] - o0[1];
    const dx = x - o0[0];
    const dz = z - o0[1];
    return [dx * tx + dz * tz, -dx * tz + dz * tx];
  });
  let area = 0;
  for (let i = 0; i < local.length; i++) {
    const p = local[i];
    const q = local[(i + 1) % local.length];
    area += p[0] * q[1] - q[0] * p[1];
  }
  const ccw = area >= 0 ? local : [...local].reverse();
  const tris = T.ShapeUtils.triangulateShape(ccw.map(p => new T.Vector2(...p)), []);
  const out: [number, number, number][] = [];
  for (const [i0, i1, i2] of tris) {
    const [p, q, r] = [ccw[i0], ccw[i1], ccw[i2]];
    const up = (q[1] - p[1]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[1] - p[1]) >= 0;
    const [a, b, d] = up ? [p, q, r] : [p, r, q];
    // Top (+y) and bottom (-y)
    out.push([a[0], y1, a[1]], [b[0], y1, b[1]], [d[0], y1, d[1]]);
    out.push([a[0], y0, a[1]], [d[0], y0, d[1]], [b[0], y0, b[1]]);
  }
  for (let i = 0; i < ccw.length; i++) {
    const p = ccw[i];
    const q = ccw[(i + 1) % ccw.length];
    out.push(
      [p[0], y0, p[1]],
      [p[0], y1, p[1]],
      [q[0], y1, q[1]],
      [p[0], y0, p[1]],
      [q[0], y1, q[1]],
      [q[0], y0, q[1]],
    );
  }
  axis.tris(out, c);
}

// ---------------------------------------------------------------------------------------------------------------
// 6. North Rear Wall (`v = 23.45, u = 1.05..19.95`, `rect/north.jpg`, `photos/north.jpg`)

function buildNorthFront(b: BuildingTools) {
  const f = new Front(b, P(U_NE_E, V_N), P(U_W, V_N)); // len = 18.90, t = 19.95 - u
  const T = (u: number) => U_NE_E - u;

  // Painted `stone` ground storey (`y = -0.48..3.32`) with two 4x2 classroom windows
  const nLoE = opening(T(18.60), T(13.20), 0.85, 2.95);
  const nLoW = opening(T(6.30), T(1.75), 0.85, 2.95);
  cutSlabWall(f, rect(0, f.len, FOOT, Y_PAINT), [nLoE, nLoW], STONE, 0.18);
  for (const h of [nLoE, nLoW]) {
    glazeHole(f, h, {depth: 0.18, colWeights: [1, 1, 1, 1], rowWeights: [1.15, 0.60]});
    concreteSill(f, h.t - h.w / 2, h.t + h.w / 2, h.y0);
  }

  // Stepped upper `brick` wall: `y = 9.26` on NE (`u = 17.60..19.95`), `y = 12.22` on middle (`u = 8.00..17.60`),
  // and `y = 9.75` under the NW glazed top storey (`u = 1.05..8.00`), with two 1st-floor 4x2 windows under concrete lintels
  const nMidE = opening(T(18.80), T(13.00), 3.48, 5.26);
  const nMidW = opening(T(6.45), T(1.60), 3.48, 5.26);
  const nBrickRing: P2[] = [
    [0, Y_PAINT],
    [f.len, Y_PAINT],
    [f.len, Y_NW_STUDIO_LO],
    [T(U_BARREL_E), Y_NW_STUDIO_LO],
    [T(U_BARREL_E), Y_MAIN_TOP],
    [T(U_MID_E), Y_MAIN_TOP],
    [T(U_MID_E), Y_NE_TOP],
    [0, Y_NE_TOP],
  ];
  cutSlabWall(f, nBrickRing, [nMidE, nMidW], BRICK, 0.18);
  for (const h of [nMidE, nMidW]) {
    glazeHole(f, h, {depth: 0.18, colWeights: [1, 1, 1, 1], rowWeights: [1.10, 0.65]});
    concreteSill(f, h.t - h.w / 2, h.t + h.w / 2, h.y0);
    concreteLintel(f, h.t - h.w / 2, h.t + h.w / 2, h.y1, 0.22, 0.12);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// 7. East Side (`u = 17.60..19.95`: SE Hanging Red-Awning Bay from `photos/south-east.jpg`; Rest "no photo", Simple)

function buildEastSide(b: BuildingTools) {
  // A. South-East Quarter East Wall (`u = 18.00`, `v = 0.60..9.30` at ground, `v = 1.39..9.30` above `y = 3.45`)
  const seLo = new Front(b, P(U_SE_E, V_S_LO + WALL_THK), P(U_SE_E, V_E_STAIR_S)); // len = 8.70
  const seGroundWin = opening(1.15, 7.35, 0.80, 2.98);
  cutSlabWall(seLo, rect(0, seLo.len, FOOT, 3.45), [seGroundWin], STONE, 0.18);
  const eastGroundHalf: PaneGridSpec = {depth: 0.18, colWeights: [1, 1, 1], rowWeights: [1.15, 0.55]};
  glazeSplitClassroomHole(seLo, seGroundWin, eastGroundHalf, eastGroundHalf, 0.14);
  concreteSill(seLo, 1.15, 7.35, 0.80);

  // Upper `brick` wall (`v = 1.39..9.30, y = 3.45..11.98`), shaped open behind SE hanging bay (`v = 1.39..8.69, y = 6.76..10.54`)
  const seHi = new Front(b, P(U_SE_E, V_S_HI + WALL_THK), P(U_SE_E, V_E_STAIR_S)); // len = 7.91, t = v - 1.39
  const TE = (v: number) => v - (V_S_HI + WALL_THK);
  cutSlabWall(seHi, rect(0, seHi.len, 3.45, 6.76), [], BRICK, 0.18);
  const seTopRing: P2[] = [
    [0, 10.54],
    [TE(8.69), 10.54],
    [TE(8.69), 6.76],
    [seHi.len, 6.76],
    [seHi.len, Y_S_TOP],
    [0, Y_S_TOP],
  ];
  cutSlabWall(seHi, seTopRing, [], BRICK, 0.18);

  // Overhanging SE 2nd-floor classroom bay (`u = 18.00 -> 19.04`, `v = 1.15..8.85`, `y = 6.30..10.58`) with red awning
  // (`photos/south-east.jpg`, `rect/south-far.jpg`, `rect/south.jpg`)
  const fullSE = new Front(b, P(U_SE_E, V_S_BAY), P(U_SE_E, V_E_STAIR_S));
  buildClassroomBay({
    host: fullSE,
    t0: 1.04,
    t1: 8.85,
    proj: U_SE_BAY - U_SE_E, // 1.04 m
    yConsole0: 6.30,
    yFloor0: 6.76,
    yFloor1: 6.96,
    yWin0: 7.38,
    yWin1: 9.96,
    yVent1: 10.34,
    yCap1: 10.58,
    awnings: 'single',
  });

  // B. Middle-East Lower Stair Projection (`u = 18.80, v = 9.30..16.03, y <= 7.82`; no photo)
  const midE = new Front(b, P(U_E_STAIR, V_E_STAIR_S), P(U_E_STAIR, V_NE_S)); // len = 6.73
  const eDoor = opening(2.40, 4.20, 0.00, 2.60);
  cutSlabWall(midE, rect(0, midE.len, FOOT, Y_PAINT), [eDoor], STONE, 0.18);
  glazeHole(midE, eDoor, {
    depth: 0.18,
    colWeights: [1, 1],
    rowWeights: [0.35, 1.55, 0.55],
    solidCells: [
      {col: 0, row: 0, colName: WHITE},
      {col: 1, row: 0, colName: WHITE},
    ],
  });

  const eStairWin = opening(1.00, 5.73, 4.45, 7.22);
  cutSlabWall(midE, rect(0, midE.len, Y_PAINT, Y_E_STAIR_TOP), [eStairWin], BRICK, 0.18);
  glazeHole(midE, eStairWin, {depth: 0.18, colWeights: [1, 1, 1, 1, 1], rowWeights: [1, 1.15]});
  concreteSill(midE, 1.00, 5.73, 4.45);
  solid(midE, 0, midE.len, Y_E_STAIR_TOP, 7.82, -0.16, 0.07, CONCRETE);
  solid(midE, 0.10, midE.len - 0.10, 7.66, 7.78, -(U_E_STAIR - U_MID_E), -0.16, ROOF);

  // South return cheek of middle-east stair projection (`v = 9.30, u = 18.00..18.80, y = -0.48..7.70`; no photo)
  const midCheekS = new Front(b, P(U_SE_E, V_E_STAIR_S), P(U_E_STAIR, V_E_STAIR_S)); // faces south (-v)
  cutSlabWall(midCheekS, rect(0, midCheekS.len, FOOT, Y_PAINT), [], STONE, 0.16);
  cutSlabWall(midCheekS, rect(0, midCheekS.len, Y_PAINT, Y_E_STAIR_TOP), [], BRICK, 0.16);

  // North-facing step cheek at `v = 9.30, u = 17.60..18.00, y = 7.78..11.98` closing SE wall back to `u = 17.60`
  const seStepN = new Front(b, P(U_SE_E, V_E_STAIR_S), P(U_MID_E, V_E_STAIR_S)); // faces north (+v)
  cutSlabWall(seStepN, rect(0, seStepN.len, 7.78, Y_S_TOP), [], BRICK, 0.16);

  // C. North-East Lower Wing (`u = 19.95, v = 16.03..23.10, y <= 9.26`; no photo)
  const neE = new Front(b, P(U_NE_E, V_NE_S), P(U_NE_E, V_N - WALL_THK)); // len = 7.07
  const neLoWin = opening(1.15, 5.95, 0.80, 2.98);
  cutSlabWall(neE, rect(0, neE.len, FOOT, Y_PAINT), [neLoWin], STONE, 0.18);
  glazeHole(neE, neLoWin, {depth: 0.18, colWeights: [1, 1, 1, 1], rowWeights: [1.15, 0.55]});
  concreteSill(neE, 1.15, 5.95, 0.80);

  const neHiWin = opening(1.15, 5.95, 4.40, 7.10);
  cutSlabWall(neE, rect(0, neE.len, Y_PAINT, Y_NE_TOP), [neHiWin], BRICK, 0.18);
  glazeHole(neE, neHiWin, {depth: 0.18, colWeights: [1, 1, 1, 1], rowWeights: [1, 1, 0.55]});
  concreteSill(neE, 1.15, 5.95, 4.40);
  concreteLintel(neE, 1.15, 5.95, 7.10, 0.20, 0.11);

  // South return cheek of NE lower wing (`v = 16.03`, `u = 18.80..19.95` below `7.78`, `u = 17.60..19.95` at `7.78..9.26`; no photo)
  const neCheekLo = new Front(b, P(U_E_STAIR, V_NE_S), P(U_NE_E, V_NE_S));
  cutSlabWall(neCheekLo, rect(0, neCheekLo.len, FOOT, Y_PAINT), [], STONE, 0.16);
  cutSlabWall(neCheekLo, rect(0, neCheekLo.len, Y_PAINT, 7.78), [], BRICK, 0.16);
  const neCheekHi = new Front(b, P(U_MID_E, V_NE_S), P(U_NE_E, V_NE_S));
  cutSlabWall(neCheekHi, rect(0, neCheekHi.len, 7.78, Y_NE_TOP), [], BRICK, 0.16);

  // D. Set-Back High Central & North-East Wall at `u = 17.60` (`v = 9.30..23.10`, above `7.78` and `9.20` up to `12.22`; no photo)
  const highE = new Front(b, P(U_MID_E, V_E_STAIR_S), P(U_MID_E, V_N - WALL_THK)); // len = 13.80
  const eClerestory = opening(1.20, 5.50, 8.40, 9.65);
  const highERing: P2[] = [
    [0, 7.78],
    [V_NE_S - V_E_STAIR_S, 7.78],
    [V_NE_S - V_E_STAIR_S, Y_NE_DECK],
    [highE.len, Y_NE_DECK],
    [highE.len, Y_MAIN_TOP],
    [0, Y_MAIN_TOP],
  ];
  cutSlabWall(highE, highERing, [eClerestory], BRICK, 0.16);
  glazeHole(highE, eClerestory, {depth: 0.16, colWeights: [1, 1, 1, 1, 1], rowWeights: [1, 1]});
}

// ---------------------------------------------------------------------------------------------------------------
// 8. Roof Decks, Perimeter Copings, Central Hall Skylight & Rooftop Monitors (`FACTS.md` & `aerial-north-up.jpg`)

function buildRoofsAndSkylights(b: BuildingTools) {
  const axis = new Front(b, P(0, 0), P(1, 0)); // t = u, -o = +v northward
  const planBox = (u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, c: Col) =>
    solid(axis, u0, u1, y0, y1, -v1, -v0, c);

  // 1. South wing flat roof deck (`y = 11.16..11.30`, inset >= 0.30 m inside all outer parapet walls)
  planBox(U_W + WALL_THK, U_MID_W, V_S_HI + WALL_THK, V_SW_N - WALL_THK, 11.16, Y_S_DECK, ROOF);
  planBox(U_MID_W, U_SE_E - WALL_THK, V_S_HI + WALL_THK, V_E_STAIR_S, 11.16, Y_S_DECK, ROOF);

  // South-facing roof-step wall along `v = 9.30` (`u = 2.65..17.60, y = 11.30..12.22`) closing `11.30 -> 12.10` roof step
  const sStepWall = new Front(b, P(U_MID_W, V_E_STAIR_S), P(U_MID_E, V_E_STAIR_S));
  cutSlabWall(sStepWall, rect(0, sStepWall.len, Y_S_DECK, Y_MAIN_TOP), [], BRICK, 0.16);

  // Disjoint butt-jointed concrete parapet copings on SW raised corner (`12.20..12.32`) and south/SE (`11.98..12.10`)
  const cOver = 0.04;
  planBox(U_W - cOver, 2.10, V_S_HI - cOver, V_S_HI + WALL_THK + 0.02, Y_SW_TOP, 12.32, CONCRETE);
  planBox(U_W - cOver, U_W + WALL_THK + 0.02, V_S_HI + WALL_THK + 0.02, V_SW_N + cOver, Y_SW_TOP, 12.32, CONCRETE);
  planBox(U_W + WALL_THK + 0.02, U_MID_W, V_SW_N - WALL_THK, V_SW_N + cOver, Y_SW_TOP, 12.32, CONCRETE);
  planBox(2.10, U_SE_E + cOver, V_S_HI - cOver, V_S_HI + WALL_THK + 0.02, Y_S_TOP, 12.10, CONCRETE);
  planBox(U_SE_E - WALL_THK - 0.02, U_SE_E + cOver, V_S_HI + WALL_THK + 0.02, V_E_STAIR_S + cOver, Y_S_TOP, 12.10, CONCRETE);

  // 2. Central & North high flat roof deck (`y = 11.94..12.10`, inset 0.35 m inside surrounding parapet walls)
  planBox(U_MID_W + WALL_THK, U_MID_E - WALL_THK, V_E_STAIR_S + WALL_THK, V_NW_S, 11.94, Y_MAIN_DECK, ROOF);
  planBox(U_BARREL_E, U_MID_E - WALL_THK, V_NW_S, V_N - WALL_THK, 11.94, Y_MAIN_DECK, ROOF);

  // Central & North high parapet concrete copings (`y = 12.22..12.34`)
  planBox(U_MID_W - cOver, U_MID_W + WALL_THK + 0.02, V_SW_N, V_NW_S, Y_MAIN_TOP, 12.34, CONCRETE);
  planBox(U_MID_W + WALL_THK + 0.02, U_MID_E - WALL_THK - 0.02, V_E_STAIR_S - cOver, V_E_STAIR_S + WALL_THK, Y_MAIN_TOP, 12.34, CONCRETE);
  planBox(U_MID_E - WALL_THK - 0.02, U_MID_E + cOver, V_E_STAIR_S - cOver, V_N - WALL_THK - 0.02, Y_MAIN_TOP, 12.34, CONCRETE);
  planBox(U_BARREL_E, U_MID_E + cOver, V_N - WALL_THK - 0.02, V_N + cOver, Y_MAIN_TOP, 12.34, CONCRETE);

  // 3. North-East lower wing flat roof deck (`y = 9.06..9.20`, inset 0.35 m) and concrete copings (`y = 9.26..9.38`)
  planBox(U_MID_E, U_NE_E - WALL_THK, V_NE_S + WALL_THK, V_N - WALL_THK, 9.06, Y_NE_DECK, ROOF);
  planBox(U_MID_E + cOver, U_NE_E + cOver, V_NE_S - cOver, V_NE_S + WALL_THK + 0.02, Y_NE_TOP, 9.38, CONCRETE);
  planBox(U_NE_E - WALL_THK - 0.02, U_NE_E + cOver, V_NE_S + WALL_THK + 0.02, V_N - WALL_THK - 0.02, Y_NE_TOP, 9.38, CONCRETE);
  planBox(U_MID_E + cOver, U_NE_E + cOver, V_N - WALL_THK - 0.02, V_N + cOver, Y_NE_TOP, 9.38, CONCRETE);

  // 4. Central Hall North-South Pitched Glass Skylight (`u = 8.15..11.65, v = 9.50..17.10`, ridge `y = 13.12`; `FACTS.md` & `aerial-north-up.jpg`)
  const skU0 = 8.15;
  const skU1 = 11.65;
  const skV0 = 9.50;
  const skV1 = 17.10;
  const skHalfW = (skU1 - skU0) / 2; // 1.75
  const skUm = (skU0 + skU1) / 2; // 9.90
  const skF = new Front(b, P(skUm, skV0), P(skUm, skV1)); // len = 7.60, +o = +u (east), -o = -u (west)

  const skEaveY = 12.56;
  const skRidgeY = 13.12;
  const skGableProfile: P2[] = [
    [-skHalfW, Y_MAIN_DECK],
    [skHalfW, Y_MAIN_DECK],
    [skHalfW, skEaveY],
    [0, skRidgeY],
    [-skHalfW, skEaveY],
  ];
  skF.run(skGableProfile, 0, 0.14, STEEL, true);
  skF.run(skGableProfile, skF.len - 0.14, skF.len, STEEL, true);
  solid(skF, 0.14, skF.len - 0.14, Y_MAIN_DECK, skEaveY - 0.08, skHalfW - 0.14, skHalfW, CONCRETE);
  solid(skF, 0.14, skF.len - 0.14, Y_MAIN_DECK, skEaveY - 0.08, -skHalfW, -skHalfW + 0.14, CONCRETE);

  // Pitched glass slopes (`y = 12.48 -> 13.06`, < 20 deg tilt so classified as roof glazing)
  const glassProfile: P2[] = [
    [-skHalfW, skEaveY - 0.08],
    [-skHalfW + 0.12, skEaveY - 0.08],
    [0, skRidgeY - 0.13],
    [skHalfW - 0.12, skEaveY - 0.08],
    [skHalfW, skEaveY - 0.08],
    [skHalfW, skEaveY - 0.01],
    [0, skRidgeY - 0.06],
    [-skHalfW, skEaveY - 0.01],
  ];
  skF.run(glassProfile, 0.14, skF.len - 0.14, GLASS, true);

  // 6 proud grey steel glazing ribs seated cleanly above the glass slopes (zero edge crossing)
  const ribProfile: P2[] = [
    [-skHalfW - 0.03, skEaveY],
    [0, skRidgeY - 0.05],
    [skHalfW + 0.03, skEaveY],
    [skHalfW + 0.03, skEaveY + 0.07],
    [0, skRidgeY + 0.03],
    [-skHalfW - 0.03, skEaveY + 0.07],
  ];
  const nBays = 6;
  for (let i = 1; i < nBays; i++) {
    const rt = 0.14 + ((skF.len - 0.28) * i) / nBays;
    skF.run(ribProfile, rt - 0.04, rt + 0.04, STEEL, true);
  }
  solid(skF, 0, skF.len, skRidgeY - 0.04, skRidgeY + 0.05, -0.08, 0.08, STEEL);

  // 5. Silver rooftop ventilation ducts and two square extract hatches (`aerial-north-up.jpg`)
  planBox(11.70, 12.15, 9.60, 17.50, Y_MAIN_DECK, 12.52, STEEL);
  planBox(6.85, 7.30, 9.35, 14.55, Y_MAIN_DECK, 12.48, STEEL);
  for (const [hu0, hu1, hv0, hv1] of [
    [5.60, 6.45, 11.55, 12.40],
    [13.45, 14.35, 11.15, 12.05],
  ] as const) {
    planBox(hu0, hu1, hv0, hv1, Y_MAIN_DECK, 12.36, CONCRETE);
    planBox(hu0 - 0.04, hu1 + 0.04, hv0 - 0.04, hv1 + 0.04, 12.36, 12.44, STEEL);
  }

  // 6. South roof (`y = 11.30`) silver HVAC trunking and two pairs of tilted metal light/collector racks (`aerial-north-up.jpg`)
  planBox(8.20, 9.10, 2.30, 8.80, Y_S_DECK, 11.72, STEEL);
  planBox(9.80, 10.70, 2.30, 8.80, Y_S_DECK, 11.72, STEEL);
  const addSouthRack = (u0: number, u1: number, vSouth: number) => {
    const d = 1.05;
    const rowF = new Front(b, P(u0, vSouth), P(u1, vSouth)); // +o = south, -o = north
    const profile: P2[] = [
      [-d, Y_S_DECK],
      [0, Y_S_DECK],
      [0, Y_S_DECK + 0.14],
      [-d, Y_S_DECK + 0.44],
    ];
    rowF.run(profile, 0, rowF.len, STEEL, true);
  };
  addSouthRack(2.00, 7.90, 2.10);
  addSouthRack(2.00, 7.90, 3.65);
  addSouthRack(11.00, 16.90, 2.10);
  addSouthRack(11.00, 16.90, 3.65);
}
