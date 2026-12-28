/**
 * Rustenburgerstraat 246, Amsterdam-De Pijp: three-storey red-brick primary school ("het Mozaïek",
 * about 1900) on the street corner with Henrick de Keijserstraat, with two raking-and-stepped gables
 * on the long south front, a four-step stair gable on the west side street, cream window frames, and
 * a glazed yellow-and-blue mosaic tympanum over the main entrance (BAG pand 0363100012164850).
 *
 * Plan frame `P(u, v)` (`rustenburgerstraat-246-frame.ts`): `u` runs 0.20..32.76 m from WEST (street
 * corner) to EAST along Rustenburgerstraat (`v ≈ 0`); `v` runs 0..26.21 m NORTH into the plot. All
 * grounded walls run down to `y = -0.48`.
 *
 * What was read per wall and roof, and from which photo:
 *
 * 1. South front — West gable bay (`P(0.20, 0.00) -> P(7.52, 0.02)`, `len = 7.32 m`, standing 7 cm proud
 *    of the adjacent middle wall, pinnacle top `y = 20.58`), read from `rect/south-left-2024.jpg`,
 *    `rect/south-left-2025.jpg`, `rect/south-far-left.jpg`, `photos/south-1.jpg`,
 *    `photos/south-west-corner.jpg` and `photos/south-west-far.jpg`:
 *    - Grey `stone` plinth (`y = -0.48..0.30`), `stone` corner quoins at the south-west corner
 *      (`y = 4.08..4.34, 9.04..9.34, 13.82..14.12, 15.55..15.85`), and small `blue` street-name plaque
 *      (`u = 0.40..1.14, y = 3.36..3.60`).
 *    - Two window columns at `t = 1.15..3.25` (`u = 1.35..3.45`) and `t = 4.10..6.20` (`u = 4.30..6.40`),
 *      each `2.10 m` wide across three storeys:
 *      - Ground floor (`y = 0.72..4.24`, segmental arch `rise = 0.28`): cream (`white`) frame, low
 *        two-panel bottom row (`y <= 1.33`), middle row of 4 tall lights across with 2 thin horizontal
 *        glazing bars (`y = 1.98, 2.58`), bold transom (`y = 3.22`), 4 arched upper lights, projecting
 *        `stone` sill (`y = 0.56..0.72`), `stone` mid-jamb and springer blocks, and orange-red (`red`)
 *        brick segmental arch.
 *      - First floor (`y = 5.38..9.02`) and second floor (`y = 10.32..13.72`): cream (`white`) frame,
 *        low two-panel bottom row, middle 4x3 lights, bold transom, 4 upper lights with horizontal bar
 *        in the central pair, `stone` sill, `stone` mid-jamb blocks, straight `stone` lintel, and
 *        shallow `red` brick relieving arch.
 *    - Brick gable above `y = 16.45`: horizontal `stone`-coped outer shoulders (`t = 0..0.45` and
 *      `6.87..7.32`), 45-degree raking sides (`y = 16.45..18.45`) with `stone` caps and 3 stepped
 *      triangular `stone` gable blocks per side, vertical `stone`-quoined upper step (`t = 2.34..4.98,
 *      y = 18.45..19.48`) with `stone` copings, central pinnacle (`t = 3.16..4.16, y = 19.48..20.58`)
 *      with round-arched niche and carved `stone` crest, and 4 small cream attic windows (three below at
 *      `y = 15.88..16.92`: `t = 2.34..2.86` 1x2, `t = 3.16..4.16` 3x2, `t = 4.46..4.98` 1x2 over a
 *      continuous `stone` sill; one 3x2 window above at `t = 3.16..4.16, y = 17.08..17.92`).
 *
 * 2. South front — West middle classroom stretch (`P(7.52, 0.09) -> P(15.05, 0.11)`, `len = 7.53 m`,
 *    gutter `y = 16.14`), read from `rect/south-left-2024.jpg`, `rect/south-far-left.jpg`,
 *    `rect/south-middle-2024.jpg` and `photos/south-1.jpg`:
 *    - Grey `stone` plinth (`y = -0.48..0.30`), blue-grey rainwater pipe (`copper`, at `u = 7.66`)
 *      rising into a sculpted grey `stone` hopper head (`y = 14.62..16.20`), and two 3-storey classroom
 *      window columns (`w = 2.10 m`) read at `u = 8.60..10.70` and `u = 11.70..13.80`.
 *    - Under the eaves: `red` brick corbel table and fine `red` brick dentil teeth (`y = 14.85..15.34`),
 *      topped by the overhanging cream (`white`) wooden box gutter (`y = 15.62..16.14`).
 *
 * 3. South front — Central recessed entrance bay (`P(15.05, 0.20) -> P(17.94, 0.21)`, `len = 2.89 m`,
 *    set 9 cm back per BAG outline, gutter `y = 16.14`), read from `rect/south-middle-2024.jpg`,
 *    `photos/entrance.jpg`, `photos/south-1.jpg` and `photos/south-2.jpg`:
 *    - Ground-floor entrance portal (`u = 15.62..17.38`, `w = 1.76 m`): `stone` threshold step, cream
 *      (`white`) double entrance doors (`y = 0.06..2.22`) with two `glass` panels per leaf, `blue`
 *      painted overdoor panel (`y = 2.30..2.72`) with small `gold` accents, heavy projecting `stone`
 *      transom lintel (`y = 2.76..2.94`) on sculpted flanking `stone` corbel pilasters, small `blue`
 *      `246` plaque, and segment-arched mosaic tympanum (`y = 2.94..4.26, rise = 0.24`) with dark `blue`
 *      tile border, `gold` yellow tile field, raised `red` geometric M-emblem with `blue` diamond top,
 *      flanking `stone` springer blocks, and `red` brick segmental arch above.
 *    - First-floor (`y = 5.38..9.02`) and second-floor (`y = 10.32..13.72`) classroom windows centred
 *      at `u = 15.45..17.55` (`w = 2.10 m`), plus `red` brick corbel/dentil frieze and cream gutter.
 *
 * 4. South front — East middle classroom stretch (`P(17.94, 0.12) -> P(25.44, 0.14)`, `len = 7.50 m`,
 *    gutter `y = 16.14`), read from `rect/south-middle-2024.jpg`, `rect/south-right-2024.jpg`,
 *    `photos/south-2.jpg` and `photos/south-east.jpg`:
 *    - Grey `stone` plinth, small `white`/`stone` wall noticeboard (`u = 18.08..18.76, y = 0.84..1.60`),
 *      two 3-storey classroom window columns (`w = 2.10 m`) read at `u = 19.20..21.30` and
 *      `u = 22.30..24.40`, rainwater pipe (`copper`, at `u = 25.30`) with sculpted `stone` hopper head,
 *      `red` brick corbel/dentil frieze, and cream (`white`) wooden gutter.
 *
 * 5. South front — East gable bay (`P(25.44, 0.07) -> P(32.76, 0.09)`, `len = 7.32 m`, pinnacle top
 *    `y = 20.58`), read from `rect/south-right-2024.jpg`, `photos/south-2.jpg` and `photos/south-east.jpg`:
 *    - Twin of the West gable bay: two 3-storey classroom window columns (`w = 2.10 m`) at
 *      `t = 1.11..3.21` (`u = 26.55..28.65`) and `t = 4.06..6.16` (`u = 29.50..31.60`), south-east
 *      `stone` corner quoins, 4 small cream gable windows, 45-degree `stone`-coped rakes with stepped
 *      `stone` triangles, upper step (`y = 19.48`), and pinnacle (`y = 20.58`) with niche and crest.
 *
 * 6. West side street — South-west blank corner wall (`P(0.20, 5.80) -> P(0.20, 0.35)`, gutter `y = 16.14`),
 *    read from `rect/west-south-half.jpg`, `rect/west-far.jpg`, `photos/south-west-corner.jpg`,
 *    `photos/south-west-far.jpg` and `photos/west-1.jpg`:
 *    - Windowless red `brick` wall with `stone` plinth, three flush horizontal orange-red (`red`) brick
 *      bands (`y = 4.04..4.30, 9.04..9.30, 13.76..14.02`), `blue` street-name plaque near the corner,
 *      full-height `copper` rainwater pipe at its north edge (`v = 5.50`), `red` brick corbel/dentil
 *      frieze, and cream (`white`) wooden gutter.
 *
 * 7. West side street — North classroom stretch and stepped stair gable (`P(2.70, 26.21) -> P(0.00, 5.81)`,
 *    `len = 20.58 m`), read from `rect/west-north-half.jpg`, `rect/west-south-half.jpg`,
 *    `rect/west-far.jpg`, `photos/west-1.jpg`, `photos/west-2.jpg`, `photos/north-west.jpg` and
 *    `photos/north-west-far.jpg`:
 *    - North classroom stretch (`t = 0.00..13.55`, gutter `y = 16.14`): four uneven `2.10 m` columns at
 *      `t = 1.05..3.15`, `t = 4.05..6.15`, `t = 7.82..9.92` (after a wider `1.67 m` middle pier), and
 *      `t = 10.82..12.92`. At `t = 1.05..3.15` ground floor: tall cream (`white`) wooden gate (`y = 0.02..2.88`)
 *      under a 4-light segment-arched glazed fanlight (`y = 2.88..4.24`); on the first floor of the two
 *      northern columns (`t = 1.05..3.15` and `4.05..6.15`): low wide 4-light clerestory windows
 *      (`y = 7.92..9.02`) over a second lower `stone` ledge (`y = 5.88..6.04`); remaining 8 slots carry
 *      full-size classroom windows. North-west `stone` corner quoins, `copper` rainwater pipe at
 *      `t = 13.42`, `red` brick corbel/dentil frieze, and cream (`white`) gutter.
 *    - Stepped stair gable (`t = 13.55..20.58`): flat top crown (`t = 13.55..17.55, y = 19.20`) flanked
 *      by two semicircular `stone`-capped finials (`y = 19.56`) and holding three round-headed blind
 *      brick niches (`y = 17.95..18.88`), climbing down rightwards in four `stone`-coped steps
 *      (`y = 18.70, 18.18, 17.52, 16.82`) to a gabled corner pinnacle (`y = 18.15`) supported on two
 *      sculpted `stone` corbels (`y = 14.15..14.62` and `15.65..16.25`) over the 0.20 m south step-out.
 *      At the left foot (`t = 14.00..15.76, y = 0.02..3.55`): `0.55 m` deep brick porch with stepped
 *      jambs and cream (`white`) double door having two glazed diamond lozenge windows (`y = 2.70..3.22`,
 *      backed by `dark` 0.38 m behind glass); beside it (`t = 18.16..19.40, y = 0.88..1.98`) a low
 *      shuttered cream window; above them 9 narrow cream stair windows (`w = 1.04 m`, 3x2 lower panes +
 *      4 narrow upper lights) climbing across three columns (`t = 18.26..19.30`, `16.32..17.36`,
 *      `14.42..15.46`).
 *
 * 8. East end wall (`P(32.76, 0.44) -> P(32.75, 9.65)`), read from `rect/east-gable.jpg`,
 *    `photos/south-east.jpg` and `FACTS.md`:
 *    - Plain blank `brick` party/end wall (low modern neighbour omitted): rises to `y = 15.62` with
 *      cream (`white`) eaves cornice (`y = 15.62..16.10`) for `v <= 6.15`, stepping down to `y = 13.68`
 *      with grey `stone` coping (`y = 13.68..13.82`) for `v = 6.15..10.00`.
 *
 * 9. North end wall of West wing (`P(12.07, 26.075) -> P(3.05, 26.205)`): no photo (stands behind
 *    neighbouring building and external stair tower; NW cornice corner glimpsed in
 *    `photos/north-west-far.jpg` and hipped roof in `aerial-north-up.jpg`) — plain `brick` wall rising
 *    to `y = 15.62` with cream cornice (`15.62..16.10`) under the pitched hip (`u = 2.70..8.90`) and
 *    stepping down to `y = 13.68` with `stone` coping (`13.68..13.82`) on the east flat-roofed side.
 *
 * 10. Yard walls (`v = 10.00` main rear line, rear projections `u = 22.74..26.98, v = 11.29` and
 *     `u = 13.21..17.75, v = 13.22`, inner corner `u = 10.56..13.22, v = 11.28`, West wing east wall
 *     `P(10.56, 11.63) -> P(12.42, 26.07)`, plus inner attic step walls at `v = 6.15` and
 *     `u = uWest(v) + 6.20`): no photo — plain red `brick` to `y = 13.68` with grey `stone` coping
 *     (`13.68..13.82`), three storeys of simple cream-framed (`white`) 2x2 windows with `stone` sills,
 *     and one simple cream double rear door on the central `v = 13.22` projection.
 *
 * 11. Pitched tiled roofs, flat roofs, dormers and chimneys (`slate` pitched slopes from `y = 15.95` to
 *     ridge `y = 19.20` with cross-gables behind both south gables, hipped east and north ends, flat
 *     stair-head penthouse roof `y = 19.00` behind the north half of the stair gable, two flat-roofed
 *     dormers on the south slope at `u = 12.75` and `20.25`, one flat-roofed dormer on the west slope at
 *     `t = 7.00`, lower flat `slate` roofs at `y = 13.60` inset >= 5 cm inside all walls, four brick
 *     chimneys with zinc flashings, and two flat-roof skylight curbs), read from `FACTS.md` laser survey,
 *     `aerial-north-up.jpg`, `rect/south-far-left.jpg`, `rect/south-middle-2024.jpg`,
 *     `rect/west-north-half.jpg`, `rect/west-far.jpg`, `rect/east-gable.jpg`, `photos/south-east.jpg`,
 *     `photos/south-west-far.jpg` and `photos/north-west.jpg`.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {deck, Front, opening, outline, rect, ringWalls, type Hole, type P2} from './masonry-front-kit';
import {P} from './rustenburgerstraat-246-frame';
import {slabWall, solid} from './shell-front-kit';

type AllowedCol = 'brick' | 'white' | 'stone' | 'red' | 'blue' | 'gold' | 'green' | 'copper' | 'slate' | 'dark' | 'glass';
type P3 = [number, number, number];

const BRICK: AllowedCol = 'brick';
const WHITE: AllowedCol = 'white';
const STONE: AllowedCol = 'stone';
const RED: AllowedCol = 'red';
const BLUE: AllowedCol = 'blue';
const GOLD: AllowedCol = 'gold';
/** Painted red of the M: `red` is drawn as brick. */
const ENAMEL_RED: AllowedCol = 'green';
const COPPER: AllowedCol = 'copper';
const SLATE: AllowedCol = 'slate';
const DARK: AllowedCol = 'dark';
const GLASS: AllowedCol = 'glass';

const FOOT = -0.48;

/** Openings are cut 6 mm deeper than their glass so frame and glass stay separate parts from the wall reveal. */
const REVEAL_BEHIND_GLASS = 0.006;

// West wing slant `du / dv` along `P(0.00, 5.81) -> P(2.70, 26.21)`
const WEST_SLANT = 2.70 / 20.40;

// Pitched roof height helpers (`y = 15.95` at eaves, `y = 19.20` at ridges)
const Y_EAVE = 15.95;
const Y_RIDGE = 19.20;
const ySouthSlope = (v: number) => Y_EAVE + ((v - 0.20) / (2.95 - 0.20)) * (Y_RIDGE - Y_EAVE);
const yNorthSlope = (v: number) => Y_RIDGE - ((v - 2.95) / (6.10 - 2.95)) * (Y_RIDGE - Y_EAVE);
const yWestSlopeD = (d: number) => Y_EAVE + (d / 3.60) * (Y_RIDGE - Y_EAVE);

const N = (u: number, v: number, y: number): P3 => {
  const [x, z] = P(u, v);
  return [x, y, z];
};

export function buildRustenburgerstraat246(b: BuildingTools) {
  buildSouthGableBay(b, P(0.20, 0.00), P(7.52, 0.02), [1.15, 4.10], 'west');
  buildSouthMiddleStretch(b, P(7.52, 0.09), P(15.05, 0.11), [8.60 - 7.52, 11.70 - 7.52], 7.66 - 7.52, 'west');
  buildSouthEntranceBay(b);
  buildSouthMiddleStretch(b, P(17.94, 0.12), P(25.44, 0.14), [19.20 - 17.94, 22.30 - 17.94], 25.30 - 17.94, 'east');
  buildSouthGableBay(b, P(25.44, 0.07), P(32.76, 0.09), [26.55 - 25.44, 29.50 - 25.44], 'east');
  buildWestBlankCornerWall(b);
  buildWestNorthAndStairGable(b);
  buildEastAndNorthEndWalls(b);
  buildYardAndInnerAtticWalls(b);
  buildPitchedRoofsAndDormers(b);
  buildFlatRoofsChimneysAndCurbs(b);
}

/** Emit a back-facing `ShapeGeometry` at depth `o` (`-0.35` for walls, `-depth` for arched frames), supporting holes. */
function putBackShape(f: Front, ring: P2[], holes: P2[][], o: number, c: AllowedCol) {
  const s = new T.Shape(ring.map(p => new T.Vector2(...p)));
  s.holes = holes.map(h => new T.Path(h.map(p => new T.Vector2(...p))));
  const g = new T.ShapeGeometry(s).toNonIndexed();
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i += 3) {
    const x1 = pos.getX(i + 1);
    const y1 = pos.getY(i + 1);
    pos.setXYZ(i + 1, pos.getX(i + 2), pos.getY(i + 2), o);
    pos.setXYZ(i + 2, x1, y1, o);
    pos.setZ(i, o);
  }
  pos.needsUpdate = true;
  g.computeVertexNormals();
  f.put(g, c);
}

/**
 * Cut a 0.35 m inward brick wall slab (`o = -0.35..0`) with window reveals 6 mm deeper than `glassDepth`,
 * optional full-thickness `throughHoles` (also cut out of the `-0.35` back face), and optional `skipRim`.
 */
function cutWallSlab(
  f: Front,
  ring: P2[],
  holes: Hole[],
  glassDepth = 0.18,
  opts: {col?: AllowedCol; throughHoles?: Hole[]; skipRim?: (p: P2, q: P2) => boolean} = {},
) {
  const {col = BRICK, throughHoles = [], skipRim} = opts;
  const reveal = glassDepth + REVEAL_BEHIND_GLASS;
  if (!throughHoles.length && !skipRim) {
    slabWall(f, ring, holes, col, reveal);
    return;
  }
  const holeRings = holes.map(h => outline(h));
  const throughRings = throughHoles.map(h => outline(h));
  f.face(ring, [...holeRings, ...throughRings], 0, col);
  for (const r of holeRings) f.rim(r, -reveal, 0, col, true);
  for (const r of throughRings) f.rim(r, -0.35, 0, col, true);
  f.rim(ring, -0.35, 0, col, false, skipRim ?? (() => false));
  putBackShape(f, ring, throughRings, -0.35, col);
}

/** Overhanging stone coping along a `Front` (`o = back..out`). */
function wallCoping(f: Front, t0: number, t1: number, y0: number, y1: number, back = -0.38, out = 0.07, c: AllowedCol = STONE) {
  solid(f, t0, t1, y0, y1, back, out, c);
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
  c: AllowedCol = WHITE,
) {
  solid(f, t0, t0 + bar, y0, y1, z0, z1, c);
  solid(f, t1 - bar, t1, y0, y1, z0, z1, c);
  solid(f, t0 + bar, t1 - bar, y0, y0 + bar, z0, z1, c);
  solid(f, t0 + bar, t1 - bar, y1 - bar, y1, z0, z1, c);
}

/** Closed 3D arched outer window frame (`z1 - z0 < bar`) around a segment-arched `Hole`. */
function closedArchedFrame(f: Front, h: Hole, bar: number, z0: number, z1: number, c: AllowedCol = WHITE) {
  const outer = outline(h);
  const inner = outline({
    t: h.t,
    w: h.w - 2 * bar,
    y0: h.y0 + bar,
    y1: h.y1 - bar,
    rise: h.rise,
    seg: h.seg,
  });
  f.face(outer, [inner], z1, c);
  f.rim(outer, z0, z1, c, false);
  f.rim(inner, z0, z1, c, true);
  putBackShape(f, outer, [inner], z0, c);
}

/** Height of the inner arched frame edge at offset `dt` from the hole centre. */
function innerArchY(h: Hole, bar: number, dt: number): number {
  const rise = h.rise ?? 0;
  const iy1 = h.y1 - bar;
  if (rise < 1e-3) return iy1;
  const w = (h.w - 2 * bar) / 2;
  const r = (w * w + rise * rise) / (2 * rise);
  const cy = iy1 - r;
  return cy + Math.sqrt(Math.max(0, r * r - dt * dt));
}

/** Fill `[t0..t1, y0..y1]` with non-overlapping 3.0 cm deep glazing bars (`w = 0.034 > 0.030`) touching the glass at `-depth`. */
function fillPaneGrid(f: Front, t0: number, t1: number, y0: number, y1: number, cols: number, rows: number, depth: number) {
  const muntin = 0.034;
  const z0 = -depth;
  const z1 = -depth + 0.030;
  const rowCuts: number[] = [y0];
  for (let r = 1; r < rows; r++) {
    const y = y0 + ((y1 - y0) * r) / rows;
    solid(f, t0, t1, y - muntin / 2, y + muntin / 2, z0, z1, WHITE);
    rowCuts.push(y);
  }
  rowCuts.push(y1);

  if (cols > 1) {
    for (let r = 0; r < rows; r++) {
      const sy0 = r === 0 ? y0 : rowCuts[r] + muntin / 2;
      const sy1 = r === rows - 1 ? y1 : rowCuts[r + 1] - muntin / 2;
      for (let c = 1; c < cols; c++) {
        const t = t0 + ((t1 - t0) * c) / cols;
        solid(f, t - muntin / 2, t + muntin / 2, sy0, sy1, z0, z1, WHITE);
      }
    }
  }
}

/**
 * The lights both classroom windows share: a two-pane bottom row, two leaves of 3 x 2 panes, a heavy transom, and a
 * top light cut in three by two broad posts, the middle part with two slim bars.
 */
function classroomLights(f: Front, h: Hole, bar: number, lowY: number, transY: number, depth: number) {
  const postW = 0.115;
  const lowRailH = 0.115;
  const transH = 0.15;
  const inL = h.t - h.w / 2 + bar;
  const inR = h.t + h.w / 2 - bar;
  const lr0 = lowY - lowRailH / 2;
  const lr1 = lowY + lowRailH / 2;
  const tr0 = transY - transH / 2;
  const tr1 = transY + transH / 2;
  const top = (t: number) => innerArchY(h, bar, t - h.t) + ((h.rise ?? 0) > 0 ? 0.004 : 0);
  solid(f, inL, inR, tr0, tr1, -depth, -depth + 0.064, WHITE);
  solid(f, h.t - postW / 2, h.t + postW / 2, h.y0 + bar, tr0, -depth, -depth + 0.056, WHITE);
  for (const [a, z] of [[inL, h.t - postW / 2], [h.t + postW / 2, inR]] as const) {
    solid(f, a, z, lr0, lr1, -depth, -depth + 0.05, WHITE);
    fillPaneGrid(f, a, z, lr1, tr0, 3, 2, depth);
  }
  for (const s of [-1, 1]) {
    const post = h.t + s * 0.5;
    solid(f, post - 0.05, post + 0.05, tr1, top(post), -depth, -depth + 0.056, WHITE);
    const slim = h.t + s * 0.15;
    solid(f, slim - 0.017, slim + 0.017, tr1, top(slim), -depth, -depth + 0.03, WHITE);
  }
}

/**
 * Ground-floor segment-arched classroom window (`y = 0.72..4.24, w = 2.10 m, rise = 0.28`):
 * `glass` at `-depth`, cream outer frame, the shared classroom lights, `stone` sill, `stone` jamb/springer blocks, and `red` brick arch.
 */
function glazeGroundArchedClassroomWindow(f: Front, h: Hole, depth = 0.18) {
  const bar = 0.1;
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  f.face(outline(h), [], -depth, GLASS);
  closedArchedFrame(f, h, bar, -depth, -depth + 0.06, WHITE);
  classroomLights(f, h, bar, 1.42, 3.4, depth);

  // Stone sill, mid-jamb stone blocks, stone arch-springer blocks, and orange-red brick arch hood
  f.box(t0 - 0.10, t1 + 0.10, h.y0 - 0.16, h.y0, 0, 0.09, STONE);
  const springY = h.y1 - (h.rise ?? 0);
  for (const [ja, jb] of [
    [t0 - 0.20, t0],
    [t1, t1 + 0.20],
  ] as const) {
    f.box(ja, jb, 2.40, 2.66, 0, 0.06, STONE);
    f.box(ja - (ja < h.t ? 0.02 : 0), jb + (ja > h.t ? 0.02 : 0), springY - 0.06, springY + 0.24, 0, 0.065, STONE);
  }
  f.hood(h, RED, 0.26, 0.058);
}

/**
 * First-floor (`y = 5.38..9.02`) and second-floor (`y = 10.32..13.72`) classroom window (`w = 2.10 m`):
 * `glass` at `-depth`, cream outer frame, the shared classroom lights,
 * `stone` sill, `stone` mid-jamb blocks, straight `stone` lintel, and shallow `red` brick relieving arch.
 */
function glazeUpperClassroomWindow(f: Front, h: Hole, depth = 0.18) {
  const bar = 0.1;
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  const H = h.y1 - h.y0;
  f.face(outline(h), [], -depth, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, bar, -depth, -depth + 0.06, WHITE);
  classroomLights(f, h, bar, h.y0 + 0.17 * H, h.y0 + 0.71 * H, depth);

  // Stone sill, mid-jamb stone blocks, straight stone lintel, and shallow red brick relieving arch
  f.box(t0 - 0.10, t1 + 0.10, h.y0 - 0.16, h.y0, 0, 0.09, STONE);
  const midJambY = h.y0 + 0.52 * H;
  f.box(t0 - 0.20, t0, midJambY, midJambY + 0.26, 0, 0.06, STONE);
  f.box(t1, t1 + 0.20, midJambY, midJambY + 0.26, 0, 0.06, STONE);
  f.box(t0 - 0.18, t1 + 0.18, h.y1, h.y1 + 0.28, 0, 0.065, STONE);
  f.hood({t: h.t, w: h.w + 0.06, y0: h.y1 + 0.28, y1: h.y1 + 0.44, rise: 0.16, seg: 5}, RED, 0.22, 0.055);
}

/** Low wide first-floor clerestory window on the northern half of the west front (`y = 7.92..9.02`, 4 lights across). */
function glazeLowWideWestWindow(f: Front, h: Hole, depth = 0.18) {
  const bar = 0.072;
  const frameDepth = 0.050;
  const postW = 0.080;
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;

  f.face(outline(h), [], -depth, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, bar, -depth, -depth + frameDepth, WHITE);

  const inL = t0 + bar;
  const inR = t1 - bar;
  const inB = h.y0 + bar;
  const inT = h.y1 - bar;
  solid(f, h.t - postW / 2, h.t + postW / 2, inB, inT, -depth, -depth + 0.044, WHITE);
  for (const s of [-1, 1]) {
    const qt = h.t + s * ((inR - inL) * 0.27);
    solid(f, qt - 0.022, qt + 0.022, inB, inT, -depth, -depth + 0.030, WHITE);
  }

  // Upper sill, lower spandrel stone ledge (`y = 5.88..6.04`), mid-jamb stones, straight lintel and relieving arch
  f.box(t0 - 0.10, t1 + 0.10, h.y0 - 0.16, h.y0, 0, 0.09, STONE);
  f.box(t0 - 0.10, t1 + 0.10, 5.88, 6.04, 0, 0.085, STONE);
  f.box(t0 - 0.20, t0, 7.42, 7.68, 0, 0.06, STONE);
  f.box(t1, t1 + 0.20, 7.42, 7.68, 0, 0.06, STONE);
  f.box(t0 - 0.18, t1 + 0.18, h.y1, h.y1 + 0.28, 0, 0.065, STONE);
  f.hood({t: h.t, w: h.w + 0.06, y0: h.y1 + 0.28, y1: h.y1 + 0.44, rise: 0.16, seg: 5}, RED, 0.22, 0.055);
}

/** Narrow stepped window in the west stair gable (`w = 1.04 m`: 3x2 lower panes + 4 narrow upper lights). */
function glazeSteppedStairWindow(f: Front, h: Hole, depth = 0.18) {
  const bar = 0.068;
  const frameDepth = 0.048;
  const transH = 0.082;
  const postW = 0.064;
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  const H = h.y1 - h.y0;

  f.face(outline(h), [], -depth, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, bar, -depth, -depth + frameDepth, WHITE);

  const inL = t0 + bar;
  const inR = t1 - bar;
  const inB = h.y0 + bar;
  const inT = h.y1 - bar;
  const transY = h.y0 + 0.62 * H;
  const tr0 = transY - transH / 2;
  const tr1 = transY + transH / 2;

  solid(f, inL, inR, tr0, tr1, -depth, -depth + 0.046, WHITE);
  fillPaneGrid(f, inL, inR, inB, tr0, 3, 2, depth);

  solid(f, h.t - postW / 2, h.t + postW / 2, tr1, inT, -depth, -depth + 0.042, WHITE);
  fillPaneGrid(f, inL, h.t - postW / 2, tr1, inT, 2, 1, depth);
  fillPaneGrid(f, h.t + postW / 2, inR, tr1, inT, 2, 1, depth);

  f.box(t0 - 0.09, t1 + 0.09, h.y0 - 0.14, h.y0, 0, 0.085, STONE);
  const midY = h.y0 + 0.48 * H;
  f.box(t0 - 0.18, t0, midY, midY + 0.22, 0, 0.06, STONE);
  f.box(t1, t1 + 0.18, midY, midY + 0.22, 0, 0.06, STONE);
  f.box(t0 - 0.15, t1 + 0.15, h.y1, h.y1 + 0.24, 0, 0.065, STONE);
  f.hood({t: h.t, w: h.w + 0.06, y0: h.y1 + 0.24, y1: h.y1 + 0.38, rise: 0.14, seg: 5}, RED, 0.20, 0.055);
}

/** Small cream attic window in the two south gables (`cols = 1` or `3`, transom at 64% height). */
function glazeGableAtticWindow(f: Front, h: Hole, cols: number, depth = 0.16) {
  const bar = 0.058;
  const frameDepth = 0.042;
  const transH = 0.058;
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;

  f.face(outline(h), [], -depth, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, bar, -depth, -depth + frameDepth, WHITE);

  const inL = t0 + bar;
  const inR = t1 - bar;
  const inB = h.y0 + bar;
  const inT = h.y1 - bar;
  const trY = h.y0 + 0.64 * (h.y1 - h.y0);
  solid(f, inL, inR, trY - transH / 2, trY + transH / 2, -depth, -depth + 0.038, WHITE);
  if (cols > 1) {
    fillPaneGrid(f, inL, inR, inB, trY - transH / 2, cols, 1, depth);
    fillPaneGrid(f, inL, inR, trY + transH / 2, inT, cols, 1, depth);
  }
}

/** Simple 2x2 cream-framed window with `stone` sill for the unphotographed yard walls ("no photo"). */
function glazeSimpleYardWindow(f: Front, h: Hole, depth = 0.18, sill = true) {
  const bar = 0.070;
  const frameDepth = 0.050;
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  f.face(outline(h), [], -depth, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, bar, -depth, -depth + frameDepth, WHITE);
  fillPaneGrid(f, t0 + bar, t1 - bar, h.y0 + bar, h.y1 - bar, 2, 2, depth);
  if (sill) {
    f.box(t0 - 0.08, t1 + 0.08, h.y0 - 0.14, h.y0, 0, 0.085, STONE);
  }
}

/** Orange-red (`red`) brick corbel-and-dentil frieze + overhanging cream (`white`) wooden box gutter (`y = 14.85..16.14`). */
function buildEavesFriezeAndGutter(f: Front, t0: number, t1: number, g0 = t0, g1 = t1) {
  f.dentils(t0 + 0.06, t1 - 0.06, 14.84, 15.10, 0.38, 0.42, 0.11, RED);
  f.band(t0, t1, 15.04, 15.18, 0.07, RED);
  f.dentils(t0 + 0.04, t1 - 0.04, 15.18, 15.32, 0.24, 0.48, 0.09, RED);
  f.band(t0, t1, 15.32, 15.62, 0.055, BRICK);

  if (g1 <= g0) return;
  const gutterProfile: P2[] = [
    [-0.35, 15.62],
    [0.08, 15.62],
    [0.14, 15.72],
    [0.34, 15.76],
    [0.38, 16.14],
    [-0.05, 16.14],
    [-0.05, 15.7],
    [-0.35, 15.7],
  ];
  f.run(gutterProfile, g0, g1, WHITE, true);
}

/** Blue-grey rainwater pipe (`copper`) with wall straps and optional sculpted grey `stone` hopper head (`y = 14.62..16.20`). */
function buildRainwaterPipe(f: Front, t: number, yTop: number, carvedHopper: boolean, o = 0.068) {
  const r = 0.046;
  f.column(t, o, -0.40, yTop, r, COPPER, 8);
  const steps = Math.max(3, Math.round((yTop + 0.40) / 2.0));
  for (let i = 0; i <= steps; i++) {
    const y = -0.15 + ((yTop - 0.10) * i) / steps;
    solid(f, t - 0.04, t + 0.04, y - 0.022, y + 0.022, 0, o + r + 0.01, COPPER);
  }
  if (carvedHopper) {
    // Sculpted tapered stone gargoyle/hopper block at the top of the two south-front pipes
    f.box(t - 0.16, t + 0.16, 14.60, 14.88, 0, 0.22, STONE);
    f.box(t - 0.26, t + 0.26, 14.88, 15.35, 0, 0.34, STONE);
    solid(f, t - 0.32, t + 0.32, 15.35, 16.20, -0.05, 0.44, STONE);
    solid(f, t - 0.08, t + 0.08, 15.58, 15.74, 0.44, 0.51, DARK);
  }
}

/**
 * 1 & 5. West (`u = 0.20..7.52`) and East (`u = 25.44..32.76`) south-front gable bays (`len = 7.32 m`, pinnacle `y = 20.58`):
 * two 3-storey classroom window columns, 4 small cream attic windows, 45-degree stone-coped rakes, stepped stone triangles,
 * upper step (`y = 19.48`), and pinnacle (`y = 20.58`) with round-arched niche and carved stone crest.
 */
function buildSouthGableBay(
  b: BuildingTools,
  leftPt: P2,
  rightPt: P2,
  winStarts: readonly [number, number],
  side: 'west' | 'east',
) {
  const f = new Front(b, leftPt, rightPt);
  const L = f.len; // 7.32
  const winW = 2.10;

  const groundWins: Hole[] = winStarts.map(a => ({t: a + winW / 2, w: winW, y0: 0.72, y1: 4.24, rise: 0.28, seg: 6}));
  const firstWins: Hole[] = winStarts.map(a => opening(a, a + winW, 5.38, 9.02));
  const secondWins: Hole[] = winStarts.map(a => opening(a, a + winW, 10.32, 13.72));

  // Four small cream attic windows in the gable + upper blind crest niche
  const atticL = opening(2.34, 2.86, 15.88, 16.92);
  const atticC = opening(3.16, 4.16, 15.88, 16.92);
  const atticR = opening(4.46, 4.98, 15.88, 16.92);
  const atticTop = opening(3.16, 4.16, 17.08, 17.92);
  const crestNiche: Hole = {t: 3.66, w: 0.64, y0: 19.00, y1: 20.18, rise: 0.30, seg: 6};

  const ring: P2[] =
    side === 'west'
      ? [
          [0, FOOT],
          [L, FOOT],
          [L, 15.62],
          [L, 16.45],
          [6.87, 16.45],
          [4.98, 18.45],
          [4.98, 19.48],
          [4.16, 19.48],
          [4.16, 20.42],
          [3.16, 20.42],
          [3.16, 19.48],
          [2.34, 19.48],
          [2.34, 18.45],
          [0.45, 16.45],
          [0, 16.45],
        ]
      : [
          [0, FOOT],
          [L, FOOT],
          [L, 16.45],
          [6.87, 16.45],
          [4.98, 18.45],
          [4.98, 19.48],
          [4.16, 19.48],
          [4.16, 20.42],
          [3.16, 20.42],
          [3.16, 19.48],
          [2.34, 19.48],
          [2.34, 18.45],
          [0.45, 16.45],
          [0, 16.45],
          [0, 15.62],
        ];

  // Skip the lower interior 0.35 m rim where this gable bay overlaps the adjacent 0.35 m middle wall, closing only the 7 cm step
  const skipInnerLower = (p: P2, q: P2) => {
    const innerT = side === 'west' ? L : 0;
    return Math.abs(p[0] - innerT) < 1e-4 && Math.abs(q[0] - innerT) < 1e-4 && Math.max(p[1], q[1]) <= 15.63;
  };

  const allHoles = [...groundWins, ...firstWins, ...secondWins, atticL, atticC, atticR, atticTop, crestNiche];
  cutWallSlab(f, ring, allHoles, 0.18, {skipRim: skipInnerLower});
  if (side === 'west') {
    f.quad([L, FOOT, 0], [L, FOOT, -0.07], [L, 15.62, -0.07], [L, 15.62, 0], BRICK);
  } else {
    f.quad([0, FOOT, -0.07], [0, FOOT, 0], [0, 15.62, 0], [0, 15.62, -0.07], BRICK);
  }

  // Stone ground plinth and outer street-corner quoins
  f.band(0, L, FOOT, 0.30, 0.055, STONE);
  const qT0 = side === 'west' ? 0 : L - 0.24;
  const qT1 = side === 'west' ? 0.24 : L;
  for (const [ya, yb] of [
    [4.06, 4.34],
    [9.04, 9.32],
    [13.74, 14.02],
    [15.52, 15.80],
  ] as const) {
    f.box(qT0, qT1, ya, yb, 0, 0.06, STONE);
  }
  if (side === 'west') {
    // Blue street-name plaque "RUSTENBURGERSTRAAT" at SW corner (`rect/south-left-2024.jpg`)
    f.box(0.20, 0.94, 3.36, 3.60, 0, 0.055, BLUE);
  }

  for (const h of groundWins) glazeGroundArchedClassroomWindow(f, h);
  for (const h of [...firstWins, ...secondWins]) glazeUpperClassroomWindow(f, h);

  // Four small gable attic windows + continuous stone sill & lintel bands
  glazeGableAtticWindow(f, atticL, 1, 0.16);
  glazeGableAtticWindow(f, atticC, 3, 0.16);
  glazeGableAtticWindow(f, atticR, 1, 0.16);
  glazeGableAtticWindow(f, atticTop, 3, 0.16);
  f.box(2.22, 5.10, 15.72, 15.88, 0, 0.09, STONE);
  f.box(2.24, 5.08, 16.92, 17.08, 0, 0.065, STONE);
  f.box(3.04, 4.28, 17.92, 18.08, 0, 0.065, STONE);

  // Blind crest niche backing and carved vertical stone crest shield in the top pinnacle
  f.blind(crestNiche, BRICK, 0.12);
  f.slab(outline({t: 3.66, w: 0.5, y0: 19.66, y1: 20.12, rise: 0.24, seg: 6}), -0.12, -0.04, STONE);
  solid(f, 3.57, 3.75, 19.06, 19.6, -0.12, -0.04, STONE);

  // Raking stone copings, stepped triangular stone gable blocks, upper step copings, and pinnacle cap
  wallCoping(f, -0.06, 0.48, 16.45, 16.61);
  wallCoping(f, 6.84, L + 0.06, 16.45, 16.61);
  f.prism([[0.45, 16.45], [2.34, 18.45], [2.22, 18.57], [0.33, 16.57]], -0.38, 0.07, STONE);
  f.prism([[4.98, 18.45], [6.87, 16.45], [6.99, 16.57], [5.10, 18.57]], -0.38, 0.07, STONE);

  for (const [ta, ya, tb, yb] of [
    [0.85, 16.87, 1.32, 17.37],
    [1.35, 17.40, 1.82, 17.90],
    [1.85, 17.93, 2.32, 18.43],
  ] as const) {
    f.prism([[ta, ya], [tb, ya], [tb, yb]], 0, 0.055, STONE);
    f.prism([[L - tb, ya], [L - ta, ya], [L - tb, yb]], 0, 0.055, STONE);
  }
  f.box(2.34, 2.74, 18.78, 19.48, 0, 0.055, STONE);
  f.box(4.58, 4.98, 18.78, 19.48, 0, 0.055, STONE);
  wallCoping(f, 2.24, 2.54, 18.45, 18.59);
  wallCoping(f, 4.78, 5.08, 18.45, 18.59);
  wallCoping(f, 2.26, 3.16, 19.48, 19.63);
  wallCoping(f, 4.16, 5.06, 19.48, 19.63);
  wallCoping(f, 3.08, 4.24, 20.42, 20.58, -0.38, 0.08);
}

/**
 * 2 & 4. West (`u = 7.52..15.05`) and East (`u = 17.94..25.44`) middle classroom stretches on the south front:
 * two 3-storey classroom window columns, rainwater pipe with sculpted stone hopper, red corbel/dentil frieze, and cream gutter.
 */
function buildSouthMiddleStretch(
  b: BuildingTools,
  leftPt: P2,
  rightPt: P2,
  winStarts: readonly [number, number],
  pipeT: number,
  side: 'west' | 'east',
) {
  const f = new Front(b, leftPt, rightPt);
  const L = f.len;
  const winW = 2.10;

  const groundWins: Hole[] = winStarts.map(a => ({t: a + winW / 2, w: winW, y0: 0.72, y1: 4.24, rise: 0.28, seg: 6}));
  const firstWins: Hole[] = winStarts.map(a => opening(a, a + winW, 5.38, 9.02));
  const secondWins: Hole[] = winStarts.map(a => opening(a, a + winW, 10.32, 13.72));

  const skipSideRims = (p: P2, q: P2) =>
    (Math.abs(p[0]) < 1e-4 && Math.abs(q[0]) < 1e-4) || (Math.abs(p[0] - L) < 1e-4 && Math.abs(q[0] - L) < 1e-4);

  cutWallSlab(f, rect(0, L, FOOT, 15.62), [...groundWins, ...firstWins, ...secondWins], 0.18, {skipRim: skipSideRims});

  // Close the 7 cm back step against the outer gable bay and the 9 cm front/back step against the central entrance bay
  if (side === 'west') {
    f.quad([0, FOOT, -0.35], [0, FOOT, -0.28], [0, 15.62, -0.28], [0, 15.62, -0.35], BRICK);
    f.quad([L, FOOT, 0], [L, FOOT, -0.09], [L, 15.62, -0.09], [L, 15.62, 0], BRICK);
  } else {
    f.quad([0, FOOT, -0.09], [0, FOOT, 0], [0, 15.62, 0], [0, 15.62, -0.09], BRICK);
    f.quad([L, FOOT, -0.28], [L, FOOT, -0.35], [L, 15.62, -0.35], [L, 15.62, -0.28], BRICK);
  }

  f.band(0, L, FOOT, 0.30, 0.055, STONE);
  for (const h of groundWins) glazeGroundArchedClassroomWindow(f, h);
  for (const h of [...firstWins, ...secondWins]) glazeUpperClassroomWindow(f, h);

  if (side === 'east') {
    // Wall noticeboard right of the main entrance (`u = 18.08..18.76, y = 0.84..1.60`)
    f.box(0.14, 0.82, 0.84, 1.60, 0, 0.06, WHITE);
  }

  buildEavesFriezeAndGutter(f, 0, L, side === 'west' ? 0.34 : 0, side === 'east' ? L - 0.34 : L + 2.89);
  buildRainwaterPipe(f, pipeT, 14.62, true);
}

/**
 * 3. Central recessed entrance bay on the south front (`P(15.05, 0.20) -> P(17.94, 0.21)`, `len = 2.89 m`):
 * cream glazed double doors, blue painted overdoor panel, stone corbel pilasters and lintel, segment-arched
 * yellow/blue/red "het Mozaïek" tile tympanum under a red brick arch, and 1st/2nd-floor classroom windows above.
 */
function buildSouthEntranceBay(b: BuildingTools) {
  const f = new Front(b, P(15.05, 0.20), P(17.94, 0.21));
  const L = f.len; // 2.89
  const mid = L / 2; // 1.445 (`u = 16.495`)

  const doorAndOver = opening(mid - 0.88, mid + 0.88, 0.01, 2.76);
  const tympanum: Hole = {t: mid, w: 1.76, y0: 2.94, y1: 4.26, rise: 0.24, seg: 6};
  const firstWin = opening(mid - 1.05, mid + 1.05, 5.38, 9.02);
  const secondWin = opening(mid - 1.05, mid + 1.05, 10.32, 13.72);

  const skipSideRims = (p: P2, q: P2) =>
    (Math.abs(p[0]) < 1e-4 && Math.abs(q[0]) < 1e-4) || (Math.abs(p[0] - L) < 1e-4 && Math.abs(q[0] - L) < 1e-4);

  cutWallSlab(f, rect(0, L, FOOT, 15.72), [doorAndOver, tympanum, firstWin, secondWin], 0.18, {skipRim: skipSideRims});
  // Close the 9 cm inward back steps at both vertical joints
  f.quad([0, FOOT, -0.35], [0, FOOT, -0.26], [0, 15.62, -0.26], [0, 15.62, -0.35], BRICK);
  f.quad([L, FOOT, -0.26], [L, FOOT, -0.35], [L, 15.62, -0.35], [L, 15.62, -0.26], BRICK);

  // Stone plinth piers flanking the stone threshold step
  const dL = mid - 0.88;
  const dR = mid + 0.88;
  f.band(0, dL, FOOT, 0.30, 0.055, STONE);
  f.band(dR, L, FOOT, 0.30, 0.055, STONE);
  f.box(dL - 0.04, dR + 0.04, FOOT, 0.06, -0.20, 0.22, STONE);

  // Cream double entrance doors (`y = 0.06..2.22`) with two `glass` lights per leaf + blue overdoor panel (`y = 2.28..2.76`)
  const depth = 0.18;
  f.face(rect(dL, dR, 0.06, 2.24), [], -depth, GLASS);
  closedFrameRect(f, dL, dR, 0.06, 2.76, 0.08, -depth, -depth + 0.056, WHITE);
  // Wide cream transom dividing doors from blue painted panel, central meeting stile, lock rail and bottom rail
  solid(f, dL + 0.08, dR - 0.08, 2.18, 2.30, -depth, -depth + 0.054, WHITE);
  solid(f, mid - 0.065, mid + 0.065, 0.14, 2.18, -depth, -depth + 0.048, WHITE);
  solid(f, dL + 0.08, mid - 0.065, 0.86, 1.06, -depth, -depth + 0.046, WHITE);
  solid(f, mid + 0.065, dR - 0.08, 0.86, 1.06, -depth, -depth + 0.046, WHITE);
  solid(f, dL + 0.08, mid - 0.065, 0.14, 0.24, -depth, -depth + 0.042, WHITE);
  solid(f, mid + 0.065, dR - 0.08, 0.14, 0.24, -depth, -depth + 0.042, WHITE);
  // Dark door handles
  solid(f, mid - 0.05, mid - 0.015, 0.94, 1.12, -depth + 0.048, -depth + 0.105, DARK);
  solid(f, mid + 0.015, mid + 0.05, 0.94, 1.12, -depth + 0.048, -depth + 0.105, DARK);

  // Blue painted overdoor transom panel (`y = 2.30..2.68`) with small gold star/swirl accents (`>= 5.5 cm` proud)
  f.face(rect(dL + 0.08, dR - 0.08, 2.30, 2.68), [], -depth, BLUE);
  solid(f, dL + 0.22, dL + 0.48, 2.42, 2.58, -depth, -depth + 0.055, GOLD);
  solid(f, dR - 0.36, dR - 0.18, 2.46, 2.62, -depth, -depth + 0.055, GOLD);

  // Heavy projecting stone transom beam (`y = 2.76..2.94`) and sculpted stone corbel pilasters + arch springer blocks
  f.box(dL - 0.28, dR + 0.28, 2.76, 2.94, 0, 0.11, STONE);
  for (const [pa, pb] of [
    [dL - 0.42, dL],
    [dR, dR + 0.42],
  ] as const) {
    f.box(pa + 0.08, pb - 0.04, 2.10, 2.46, 0, 0.065, STONE);
    f.box(pa, pb, 2.46, 2.76, 0, 0.095, STONE);
    f.box(pa + 0.04, pb, 3.68, 4.24, 0, 0.07, STONE);
  }
  // Small blue house-number plaque `246` on right jamb (`photos/entrance.jpg`)
  f.box(dR + 0.12, dR + 0.34, 2.02, 2.16, 0, 0.055, BLUE);

  // Yellow & blue mosaic tympanum (`y = 2.94..4.26`): blue backing at -0.18, gold field 5.5 cm proud (-0.125), red M-mark 5.5 cm proud (-0.07)
  f.face(outline(tympanum), [], -0.18, BLUE);
  const goldField: Hole = {t: mid, w: 1.44, y0: 3.10, y1: 4.10, rise: 0.20, seg: 6};
  f.slab(outline(goldField), -0.18, -0.125, GOLD);

  // Geometric red M-emblem (two vertical red bars + central red V-chevron) and blue top diamond (`photos/entrance.jpg`)
  f.slab(rect(mid - 0.36, mid - 0.19, 3.40, 3.82), -0.125, -0.07, ENAMEL_RED);
  f.slab(rect(mid + 0.19, mid + 0.36, 3.40, 3.82), -0.125, -0.07, ENAMEL_RED);
  f.slab(
    [
      [mid - 0.19, 3.64],
      [mid, 3.44],
      [mid + 0.19, 3.64],
      [mid + 0.19, 3.82],
      [mid, 3.62],
      [mid - 0.19, 3.82],
    ],
    -0.125,
    -0.07,
    ENAMEL_RED,
  );
  f.slab(
    [
      [mid, 3.74],
      [mid + 0.12, 3.87],
      [mid, 4.00],
      [mid - 0.12, 3.87],
    ],
    -0.125,
    -0.07,
    BLUE,
  );
  f.hood(tympanum, RED, 0.28, 0.06);

  glazeUpperClassroomWindow(f, firstWin);
  glazeUpperClassroomWindow(f, secondWin);
  // The gutter of the west stretch runs straight on over this bay
  buildEavesFriezeAndGutter(f, 0, L, 0, 0);
}

/**
 * 6. West side street — South-west blank corner wall (`P(0.20, 5.80) -> P(0.20, 0.35)`, `len = 5.45 m`,
 * butt-jointed against the 0.35 m South-west gable slab): windowless red brick with three flush orange-red
 * horizontal brick courses, stone plinth, blue street sign, rainwater pipe at north edge, red teeth, and cream gutter.
 */
function buildWestBlankCornerWall(b: BuildingTools) {
  const f = new Front(b, P(0.20, 5.80), P(0.20, 0.35));
  const L = f.len; // 5.45 (t = 5.80 - v; extends to t = 5.80 on trim where needed)

  // Disjoint flush horizontal brick/red courses (zero coplanar overlap)
  const bands: readonly [number, number, AllowedCol][] = [
    [FOOT, 4.04, BRICK],
    [4.04, 4.30, RED],
    [4.30, 9.04, BRICK],
    [9.04, 9.30, RED],
    [9.30, 13.76, BRICK],
    [13.76, 14.02, RED],
    [14.02, 15.62, BRICK],
  ];
  for (const [y0, y1, col] of bands) {
    f.patch(0, L, y0, y1, 0, col);
  }
  // Bottom rim, inner 0.20 m left back step at v = 5.80, top rim under gutter, and -0.35 back face
  f.quad([0, FOOT, -0.35], [L, FOOT, -0.35], [L, FOOT, 0], [0, FOOT, 0], BRICK);
  f.quad([0, FOOT, -0.35], [0, FOOT, -0.15], [0, 15.62, -0.15], [0, 15.62, -0.35], BRICK);
  f.quad([0, 15.62, 0], [L, 15.62, 0], [L, 15.62, -0.35], [0, 15.62, -0.35], BRICK);
  putBackShape(f, rect(0, L, FOOT, 15.62), [], -0.35, BRICK);

  f.band(0, L + 0.35, FOOT, 0.30, 0.055, STONE);
  // Corner stone quoins wrapping the SW corner (`v = 0.00..0.24`) + blue street-name plaque
  for (const [ya, yb] of [
    [4.06, 4.34],
    [9.04, 9.32],
    [13.74, 14.02],
    [15.52, 15.80],
  ] as const) {
    f.box(L + 0.11, L + 0.35, ya, yb, 0, 0.06, STONE);
  }
  f.box(L - 0.85, L - 0.05, 3.28, 3.52, 0, 0.055, BLUE);

  buildEavesFriezeAndGutter(f, 0, L + 0.35);
  buildRainwaterPipe(f, 0.30, 15.05, false);
}

/**
 * 7. West side street — Unified North classroom stretch (`t = 0..13.55`) and four-step Stair gable
 * (`t = 13.55..20.58`) along `new Front(b, P(2.70, 26.21), P(0.00, 5.81))`, including the wooden gate,
 * two low wide clerestory windows, deep porch with lozenge-window double door, shuttered window,
 * 9 stepped stair windows, 3 top blind niches, and the flat-roofed stair-head penthouse behind the crown.
 */
function buildWestNorthAndStairGable(b: BuildingTools) {
  const f = new Front(b, P(2.70, 26.21), P(0.00, 5.81));
  const L = f.len; // 20.578
  const winW = 2.10;

  // North stretch (`t = 0..13.55`): four uneven columns read off `rect/west-north-half.jpg`
  const colStarts = [1.05, 4.05, 7.82, 10.82] as const;

  // Column 1 ground floor: wooden gate (`y = 0.02..2.86`) + segment-arched glazed fanlight (`y = 2.94..4.24`)
  const gateLower = opening(colStarts[0], colStarts[0] + winW, 0.02, 2.86);
  const gateFanlight: Hole = {t: colStarts[0] + winW / 2, w: winW, y0: 2.94, y1: 4.24, rise: 0.28, seg: 6};

  const northGroundWins: Hole[] = colStarts.slice(1).map(a => ({
    t: a + winW / 2,
    w: winW,
    y0: 0.72,
    y1: 4.24,
    rise: 0.28,
    seg: 6,
  }));
  const northLowFirstWins: Hole[] = [colStarts[0], colStarts[1]].map(a => opening(a, a + winW, 7.92, 9.02));
  const northTallFirstWins: Hole[] = [colStarts[2], colStarts[3]].map(a => opening(a, a + winW, 5.38, 9.02));
  const northSecondWins: Hole[] = colStarts.map(a => opening(a, a + winW, 10.32, 13.72));

  // Stair gable (`t = 13.55..20.58`): deep porch (`throughHole`), low shuttered window, 9 stepped stair windows, 3 top niches
  const porchHole = opening(14.00, 15.76, -0.02, 3.55);
  const shutterHole = opening(18.16, 19.40, 0.88, 1.98);
  const stairWins: Hole[] = [
    opening(14.42, 15.46, 5.42, 7.72),
    opening(14.42, 15.46, 10.35, 12.65),
    opening(14.42, 15.46, 15.10, 17.25),
    opening(16.32, 17.36, 4.22, 6.52),
    opening(16.32, 17.36, 9.15, 11.45),
    opening(16.32, 17.36, 13.92, 16.08),
    opening(18.26, 19.30, 3.04, 5.32),
    opening(18.26, 19.30, 7.96, 10.24),
    opening(18.26, 19.30, 12.75, 14.92),
  ];
  const topNiches: Hole[] = [14.68, 15.55, 16.42].map(tc => ({
    t: tc,
    w: 0.60,
    y0: 17.98,
    y1: 18.88,
    rise: 0.22,
    seg: 5,
  }));

  const semiFinial = (tRight: number, tLeft: number): P2[] => {
    const tc = (tRight + tLeft) / 2;
    const r = (tRight - tLeft) / 2;
    return Array.from({length: 7}, (_, k) => {
      const a = (Math.PI * k) / 6;
      return [tc + r * Math.cos(a), 19.20 + r * Math.sin(a)];
    });
  };

  const ring: P2[] = [
    [0, FOOT],
    [L, FOOT],
    [L, 15.62],
    [L, 17.95],
    [20.36, 18.15],
    [20.14, 17.95],
    [20.14, 16.82],
    [19.68, 16.82],
    [19.68, 17.52],
    [18.85, 17.52],
    [18.85, 18.18],
    [18.18, 18.18],
    [18.18, 18.70],
    [17.55, 18.70],
    ...semiFinial(17.55, 16.85),
    ...semiFinial(14.25, 13.55),
    [13.55, 15.62],
    [0, 15.62],
  ];

  // Skip the 0.35 m right rim below y = 15.62 where it meets the blank corner wall, closing only the exposed 0.20 m step-out
  const skipLowerRightRim = (p: P2, q: P2) =>
    Math.abs(p[0] - L) < 1e-4 && Math.abs(q[0] - L) < 1e-4 && Math.max(p[1], q[1]) <= 15.63;

  const regularHoles = [
    gateLower,
    gateFanlight,
    ...northGroundWins,
    ...northLowFirstWins,
    ...northTallFirstWins,
    ...northSecondWins,
    shutterHole,
    ...stairWins,
    ...topNiches,
  ];
  cutWallSlab(f, ring, regularHoles, 0.18, {throughHoles: [porchHole], skipRim: skipLowerRightRim});
  f.quad([L, FOOT, 0], [L, FOOT, -0.20], [L, 15.62, -0.20], [L, 15.62, 0], BRICK);

  // Stone plinth (interrupted across the wooden gate and recessed stair porch) & NW corner stone quoins
  f.band(0, colStarts[0], FOOT, 0.30, 0.055, STONE);
  f.band(colStarts[0] + winW, 14.00, FOOT, 0.30, 0.055, STONE);
  f.band(15.76, L, FOOT, 0.30, 0.055, STONE);
  for (const [ya, yb] of [
    [4.04, 4.30],
    [9.04, 9.30],
    [13.74, 14.02],
    [15.52, 15.80],
  ] as const) {
    f.box(0, 0.24, ya, yb, 0, 0.06, STONE);
  }

  // Glaze north classroom windows & wooden gate
  buildWestWoodenGate(f, gateLower, gateFanlight);
  for (const h of northGroundWins) glazeGroundArchedClassroomWindow(f, h);
  for (const h of northLowFirstWins) glazeLowWideWestWindow(f, h);
  for (const h of [...northTallFirstWins, ...northSecondWins]) glazeUpperClassroomWindow(f, h);

  // North stretch frieze, cream gutter, and rainwater pipe at t = 13.42
  buildEavesFriezeAndGutter(f, 0, 13.55);
  buildRainwaterPipe(f, 13.42, 15.05, false);

  // Stair gable openings: deep porch with lozenge-window double door, low shuttered window, 9 stair windows, 3 top niches
  buildWestDeepStairPorch(f, porchHole);
  buildLowShutteredWindow(f, shutterHole);
  for (const h of stairWins) glazeSteppedStairWindow(f, h);
  for (const n of topNiches) {
    f.blind(n, BRICK, 0.11);
    f.hood(n, RED, 0.16, 0.055);
  }

  // Overhanging semicircular stone caps on the two crown finials (`t = 13.55..14.25` and `16.85..17.55`) & copings on all steps
  for (const tc of [13.90, 17.20]) {
    const segs = 6;
    const innerCap: P2[] = Array.from({length: segs + 1}, (_, k) => {
      const a = Math.PI - (Math.PI * k) / segs;
      return [tc + 0.35 * Math.cos(a), 19.20 + 0.35 * Math.sin(a)];
    });
    const outerCap: P2[] = Array.from({length: segs + 1}, (_, k) => {
      const a = (Math.PI * k) / segs;
      return [tc + 0.45 * Math.cos(a), 19.20 + 0.45 * Math.sin(a)];
    });
    f.prism([...innerCap, ...outerCap], -0.38, 0.07, STONE);
  }
  wallCoping(f, 14.25, 16.85, 19.20, 19.34);
  wallCoping(f, 17.55, 18.22, 18.70, 18.84);
  wallCoping(f, 18.18, 18.89, 18.18, 18.32);
  wallCoping(f, 18.85, 19.72, 17.52, 17.66);
  wallCoping(f, 19.68, 20.16, 16.82, 16.96);

  // Corner pinnacle gabled stone cap + two sculpted stone corbel brackets at the 0.20 m south step (`rect/west-south-half.jpg`)
  f.prism([[20.10, 17.95], [20.36, 18.15], [L + 0.05, 17.95], [L + 0.05, 18.08], [20.36, 18.28], [20.10, 18.08]], -0.38, 0.07, STONE);
  f.box(20.16, L + 0.04, 15.65, 16.25, -0.22, 0.12, STONE);
  f.box(20.22, L + 0.02, 14.15, 14.62, -0.20, 0.09, STONE);

  // Flat-roofed stair-head penthouse behind the north crown (`t = 13.55..17.55, o = -0.35..-3.52, y_top = 19.00`)
  buildStairHeadPenthouse(f);
}

/** North-west ground-floor cream wooden gate (`y = 0.02..2.86`) with 4-light segment-arched glazed fanlight (`y = 2.94..4.24`). */
function buildWestWoodenGate(f: Front, lower: Hole, fanlight: Hole) {
  const depth = 0.18;
  const bar = 0.076;
  const t0 = lower.t - lower.w / 2;
  const t1 = lower.t + lower.w / 2;

  // Solid cream wooden double gate leaves below (`y = 0.02..2.86`, no glass behind wood)
  f.face(rect(t0, t1, lower.y0, lower.y1), [], -0.15, WHITE);
  closedFrameRect(f, t0, t1, lower.y0, lower.y1, 0.09, -0.15, -0.095, WHITE);
  solid(f, lower.t - 0.045, lower.t + 0.045, lower.y0 + 0.09, 2.38, -0.15, -0.10, WHITE);
  solid(f, t0 + 0.09, t1 - 0.09, 2.38, lower.y1 - 0.09, -0.15, -0.095, WHITE);
  // Stone threshold: the gate reaches the pavement
  solid(f, t0, t1, FOOT, 0.06, -0.15, 0.055, STONE);
  // Cream horizontal bridge rail covering the 8 cm masonry strip between lower gate and upper fanlight
  f.box(t0, t1, lower.y1, fanlight.y0 + 0.04, -0.15, 0.055, WHITE);

  // Segment-arched glazed fanlight (`y = 2.94..4.24`) with 4 vertical lights
  f.face(outline(fanlight), [], -depth, GLASS);
  closedArchedFrame(f, fanlight, bar, -depth, -depth + 0.052, WHITE);
  const inL = t0 + bar;
  const inR = t1 - bar;
  const inB = fanlight.y0 + bar;
  solid(f, fanlight.t - 0.042, fanlight.t + 0.042, inB, innerArchY(fanlight, bar, 0) + 0.004, -depth, -depth + 0.046, WHITE);
  for (const s of [-1, 1]) {
    const qt = fanlight.t + s * ((inR - inL) * 0.27);
    const qTop = innerArchY(fanlight, bar, qt - fanlight.t) + 0.004;
    solid(f, qt - 0.024, qt + 0.024, inB, qTop, -depth, -depth + 0.032, WHITE);
  }

  // Flanking stone jamb/springer blocks and orange-red brick arch
  const springY = fanlight.y1 - (fanlight.rise ?? 0);
  for (const [ja, jb] of [
    [t0 - 0.20, t0],
    [t1, t1 + 0.20],
  ] as const) {
    f.box(ja, jb, 2.40, 2.66, 0, 0.06, STONE);
    f.box(ja, jb, springY - 0.06, springY + 0.24, 0, 0.065, STONE);
  }
  f.hood(fanlight, RED, 0.26, 0.058);
}

/** Deep recessed stair porch (`o = 0..-0.55`) with cream double door, two glazed lozenge windows, and `dark` interior 0.38 m back. */
function buildWestDeepStairPorch(f: Front, h: Hole) {
  const t0 = h.t - h.w / 2; // 14.00
  const t1 = h.t + h.w / 2; // 15.76

  // Stone threshold floor, brick porch side extensions (-0.55..-0.35), ceiling soffit, stepped jambs and upright red lintel
  solid(f, t0 - 0.04, t1 + 0.04, FOOT, 0.04, -0.62, 0.06, STONE);
  solid(f, t0 - 0.12, t0, 0.04, h.y1, -0.55, -0.35, BRICK);
  solid(f, t1, t1 + 0.12, 0.04, h.y1, -0.55, -0.35, BRICK);
  solid(f, t0 - 0.12, t1 + 0.12, h.y1, h.y1 + 0.14, -0.62, -0.35, BRICK);
  // Decorative stepped brick jamb mouldings inside the outer porch reveal (`rect/west-south-half.jpg`)
  solid(f, t0, t0 + 0.11, 0.04, 2.48, -0.35, -0.14, BRICK);
  solid(f, t1 - 0.11, t1, 0.04, 2.48, -0.35, -0.14, BRICK);
  solid(f, t0, t0 + 0.13, 2.48, 2.60, -0.35, -0.12, STONE);
  solid(f, t1 - 0.13, t1, 2.48, 2.60, -0.35, -0.12, STONE);
  f.box(t0 - 0.08, t1 + 0.08, h.y1, h.y1 + 0.34, 0, 0.055, RED);

  // Cream double door + overpanel at o = -0.55..-0.61 with two real diamond lozenge cutouts (open behind glass!)
  const diamonds: P2[][] = [h.t - 0.40, h.t + 0.40].map(tc => [
    [tc, 2.68],
    [tc + 0.17, 2.95],
    [tc, 3.22],
    [tc - 0.17, 2.95],
  ]);
  const doorRing = rect(t0, t1, 0.04, h.y1);
  f.face(doorRing, diamonds, -0.55, WHITE);
  for (const d of diamonds) {
    f.rim(d, -0.61, -0.55, WHITE, true);
    f.face(d, [], -0.60, GLASS);
  }
  // Raised cream door stiles, transom rail (`y = 2.24..2.42`) and central meeting stile (`5.5 cm` proud of -0.55)
  closedFrameRect(f, t0, h.t, 0.04, 2.33, 0.09, -0.55, -0.495, WHITE);
  closedFrameRect(f, h.t, t1, 0.04, 2.33, 0.09, -0.55, -0.495, WHITE);
  closedFrameRect(f, t0, t1, 2.33, h.y1, 0.09, -0.55, -0.495, WHITE);

  // Closed dark interior vestibule box behind the lozenge glass (back wall at o = -0.98, 0.38 m >= 0.30 m behind glass!)
  solid(f, t0 - 0.12, t1 + 0.12, 0.04, h.y1 + 0.10, -1.04, -0.98, DARK);
  solid(f, t0 - 0.12, t0, 0.04, h.y1 + 0.10, -0.98, -0.55, DARK);
  solid(f, t1, t1 + 0.12, 0.04, h.y1 + 0.10, -0.98, -0.55, DARK);
  solid(f, t0, t1, h.y1, h.y1 + 0.10, -0.98, -0.55, DARK);
  solid(f, t0, t1, 0.00, 0.04, -0.98, -0.61, DARK);
}

/** Small low shuttered cream window (`t = 18.16..19.40, y = 0.88..1.98`) at the right foot of the stair gable. */
function buildLowShutteredWindow(f: Front, h: Hole) {
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  // Cream closed wooden shutters inside the brick reveal (left panel smooth, right panel louvred)
  f.face(outline(h), [], -0.15, WHITE);
  closedFrameRect(f, t0, t1, h.y0, h.y1, 0.072, -0.15, -0.095, WHITE);
  solid(f, h.t - 0.04, h.t + 0.04, h.y0 + 0.072, h.y1 - 0.072, -0.15, -0.095, WHITE);
  for (let y = h.y0 + 0.17; y < h.y1 - 0.14; y += 0.14) {
    solid(f, h.t + 0.05, t1 - 0.08, y - 0.028, y + 0.028, -0.15, -0.115, WHITE);
  }
  f.box(t0 - 0.09, t1 + 0.09, h.y0 - 0.12, h.y0, 0, 0.085, STONE);
  f.box(t0 - 0.06, t1 + 0.06, h.y1, h.y1 + 0.24, 0, 0.055, RED);
}

/**
 * Flat-roofed stair-head penthouse (`t = 13.55..17.55` on `mainWest`, extending back to the West Wing ridge):
 * seen in `aerial-north-up.jpg` and `photos/north-west.jpg`, enclosing the high top stair window (`y = 15.10..17.25`).
 */
function buildStairHeadPenthouse(mainWest: Front) {
  // Bottom of cheek walls hugs `yWestSlopeD` so nothing hangs in the air or pokes below the pitched roof
  const d0 = 0.13; // at o = -0.35 (west eave is 0.22 m inside o = 0)
  const d1 = 3.31; // at o = -3.53 (meeting y = 18.94 near ridge)
  const y0 = yWestSlopeD(d0) - 0.05;
  const y1 = yWestSlopeD(d1) - 0.05;

  // North return cheek at t = 13.55..13.85 (`photos/north-west.jpg` shows this horizontal stone-coped brick return!)
  const nCheek = mainWest.sub([13.55, -3.53], [13.55, -0.35]); // len = 3.18, o > 0 faces north
  nCheek.prism([[0, y1], [3.18, y0], [3.18, 19.06], [0, 19.06]], -0.30, 0, BRICK);
  solid(nCheek, 0, 3.18, 19.06, 19.20, -0.34, 0.06, STONE);

  // South return cheek at t = 17.55..17.25
  const sCheek = mainWest.sub([17.55, -0.35], [17.55, -3.53]); // len = 3.18, o > 0 faces south
  sCheek.prism([[0, y0], [3.18, y1], [3.18, 19.06], [0, 19.06]], -0.30, 0, BRICK);
  solid(sCheek, 0, 3.18, 19.06, 19.20, -0.34, 0.06, STONE);

  // Recessed flat `slate` roof deck (`y = 18.80..18.98`), inset >= 5 cm inside all walls
  solid(mainWest, 13.85, 17.25, 18.80, 18.98, -3.53, -0.35, SLATE);
}

/**
 * 8 & 9. East end wall (`u = 32.76..32.75, v = 0.44..9.65`, stepped at `v = 6.15` from `y = 16.10` to `13.82`,
 * read from `rect/east-gable.jpg`) and North end wall of West wing (`P(12.07, 26.075) -> P(3.05, 26.205)`, "no photo").
 */
function buildEastAndNorthEndWalls(b: BuildingTools) {
  // East end wall (butt-jointed 0.35 m inside SE gable front `v = 0.09` and rear yard wall `v = 10.00`)
  const eastEnd = new Front(b, P(32.76, 0.44), P(32.75, 9.65)); // len = 9.21
  const tStepE = 6.15 - 0.44; // 5.71
  const eastRing: P2[] = [
    [0, FOOT],
    [eastEnd.len, FOOT],
    [eastEnd.len, 13.68],
    [tStepE, 13.68],
    [tStepE, 15.72],
    [0, 15.72],
  ];
  cutWallSlab(eastEnd, eastRing, [], 0.16);
  // A plain stone edge on the tall part (`rect/east-gable.jpg`)
  wallCoping(eastEnd, 0.01, tStepE + 0.06, 15.72, 16, -0.04, 0.08);
  // Stops at `eastEnd.len - 0.04` (`v = 9.61`) so it does not overlap the `v = 10.00` rear wall's 0.38 m coping
  wallCoping(eastEnd, tStepE + 0.02, eastEnd.len - 0.04, 13.68, 13.82);

  // North end wall of West wing ("no photo", butt-jointed between east yard slab `u = 12.07` and west street slab `u = 3.05`)
  const northEnd = new Front(b, P(12.07, 26.075), P(3.05, 26.205)); // len = 9.02
  const tStepN = 12.07 - 8.90; // 3.17 (flat-roofed east side `t = 0..3.17`, pitched hipped west side `t = 3.17..9.02`)
  const northRing: P2[] = [
    [0, FOOT],
    [northEnd.len, FOOT],
    [northEnd.len, 15.62],
    [tStepN, 15.62],
    [tStepN, 13.68],
    [0, 13.68],
  ];
  cutWallSlab(northEnd, northRing, [], 0.16);
  // Starts at `t = 0.04` (`u = 12.03`) so it butts cleanly against the east yard wall's 0.38 m coping
  wallCoping(northEnd, 0.04, tStepN - 0.02, 13.68, 13.82);
  northEnd.run(
    [
      [-0.35, 15.62],
      [0.08, 15.62],
      [0.24, 15.74],
      [0.28, 16.10],
      [-0.14, 16.10],
      [-0.14, 15.7],
      [-0.35, 15.7],
    ],
    tStepN - 0.06,
    northEnd.len - 0.01,
    WHITE,
    true,
  );
}

/**
 * 10. All 10 BAG yard wall segments ("no photo", `y = 13.82`, three storeys of simple 2x2 cream windows + 1 rear door)
 * and the two inner attic step walls (`v = 6.15` and `u = uWest(v) + 6.20`, `y = 13.55..15.88`) rising to the pitched eaves.
 */
function buildYardAndInnerAtticWalls(b: BuildingTools) {
  // South wing rear wall segments (East -> West, butt-jointed with non-overlapping 13.68..13.82 copings at every corner)
  buildYardWindowWall(b, P(32.75, 10.00), P(26.98, 9.99), [1.65, 4.10], 1.50, -0.07, -0.02);
  buildYardBlankReturn(b, P(26.98, 10.34), P(26.98, 10.94), -0.26, -0.04);
  buildYardWindowWall(b, P(26.98, 11.29), P(22.74, 11.28), [2.12], 1.55, -0.07, 0.07);
  buildYardBlankReturn(b, P(22.74, 10.93), P(22.74, 10.33), -0.04, -0.26);
  buildYardWindowWall(b, P(22.74, 9.98), P(17.76, 9.97), [1.45, 3.55], 1.40, 0.02, -0.02);

  // Central rear stair/hall projection (`u = 13.21..17.75, v = 9.97..13.22`)
  buildYardWindowWall(b, P(17.76, 10.32), P(17.75, 12.87), [1.28], 1.20, -0.26, -0.04);
  buildCentralYardProjectionNorthWall(b);
  buildYardBlankReturn(b, P(13.21, 12.86), P(13.22, 11.61), -0.04, 0.26);

  // Inner L-corner (`u = 13.22..10.56, v = 11.26..11.28`) and West wing east yard wall (`P(10.56, 11.63) -> P(12.42, 26.07)`)
  buildYardWindowWall(b, P(13.22, 11.26), P(10.56, 11.28), [1.33], 1.30, 0.02, -0.02);
  buildYardWindowWall(b, P(10.605, 11.63), P(12.42, 26.07), [2.10, 5.55, 9.00, 12.45], 1.60, -0.28, 0.07);

  // Inner attic step walls separating the y = 13.60 flat roofs from the y = 15.95 pitched eaves
  const southAttic = new Front(b, P(32.40, 6.15), P(6.25, 6.15));
  cutWallSlab(southAttic, rect(0, southAttic.len, 13.52, 15.85), [], 0.14);
  southAttic.band(0, southAttic.len, 15.68, 15.92, 0.14, WHITE);

  const westAttic = new Front(b, P(6.295, 6.50), P(8.84, 25.72));
  cutWallSlab(westAttic, rect(0, westAttic.len, 13.52, 15.85), [], 0.14);
  westAttic.band(0, westAttic.len, 15.68, 15.92, 0.14, WHITE);
}

/** Three-storey plain brick yard wall ("no photo") with simple 2x2 cream windows, stone sills and stone coping. */
function buildYardWindowWall(
  b: BuildingTools,
  leftPt: P2,
  rightPt: P2,
  centres: readonly number[],
  winW: number,
  copingStartOff: number,
  copingEndOff: number,
) {
  const f = new Front(b, leftPt, rightPt);
  const L = f.len;
  const holes: Hole[] = centres.flatMap(tc => [
    {t: tc, w: winW, y0: 0.95, y1: 3.90},
    {t: tc, w: winW, y0: 5.40, y1: 8.80},
    {t: tc, w: winW, y0: 10.30, y1: 13.10},
  ]);
  cutWallSlab(f, rect(0, L, FOOT, 13.68), holes, 0.18);
  for (const h of holes) glazeSimpleYardWindow(f, h);
  wallCoping(f, copingStartOff, L + copingEndOff, 13.68, 13.82);
}

/** Short blank brick return cheek on the shallow yard projections ("no photo", butt-jointed between 0.35 m north walls). */
function buildYardBlankReturn(
  b: BuildingTools,
  leftPt: P2,
  rightPt: P2,
  copingStartOff: number,
  copingEndOff: number,
) {
  const f = new Front(b, leftPt, rightPt);
  cutWallSlab(f, rect(0, f.len, FOOT, 13.68), [], 0.14);
  wallCoping(f, copingStartOff, f.len + copingEndOff, 13.68, 13.82, -0.35, 0.07);
}

/** North face of the central `v = 13.22` yard projection ("no photo"): rear yard double door + simple 2x2 upper windows. */
function buildCentralYardProjectionNorthWall(b: BuildingTools) {
  const f = new Front(b, P(17.75, 13.22), P(13.21, 13.21)); // len = 4.54
  const L = f.len;
  const yardDoor = opening(0.75, 2.25, 0.04, 2.45);
  const wins: Hole[] = [
    {t: 3.35, w: 1.30, y0: 0.95, y1: 3.90},
    {t: 1.50, w: 1.40, y0: 5.40, y1: 8.80},
    {t: 3.35, w: 1.30, y0: 5.40, y1: 8.80},
    {t: 1.50, w: 1.40, y0: 10.30, y1: 13.10},
    {t: 3.35, w: 1.30, y0: 10.30, y1: 13.10},
  ];
  cutWallSlab(f, rect(0, L, FOOT, 13.68), [yardDoor, ...wins], 0.18);
  for (const h of wins) glazeSimpleYardWindow(f, h);

  // Yard door in two cream leaves, each with a glass light above a closed panel ("no photo")
  f.face(rect(0.75, 2.25, 1.1, 2.45), [], -0.18, GLASS);
  for (const [a, z] of [[0.75, 1.5], [1.5, 2.25]] as const) {
    closedFrameRect(f, a, z, 0.04, 2.45, 0.09, -0.18, -0.125, WHITE);
    solid(f, a + 0.09, z - 0.09, 0.13, 1.1, -0.18, -0.14, WHITE);
  }
  f.box(0.68, 2.32, FOOT, 0.04, 0, 0.22, STONE);
  wallCoping(f, -0.06, L + 0.06, 13.68, 13.82);
}

/**
 * Emit a unified closed 3D pitched roof solid (`thk` m thick vertically) from planar polygon panels.
 * Internal shared edges (where `B -> A` matches `A -> B`) emit zero internal rim faces, eliminating coplanar rims.
 */
function emitClosedRoofMesh(b: BuildingTools, panels: readonly (readonly P3[])[], thk: number, col: AllowedCol) {
  const vKey = ([x, y, z]: P3) => `${Math.round(x * 1000)},${Math.round(y * 1000)},${Math.round(z * 1000)}`;
  const eKey = (p: P3, q: P3) => `${vKey(p)}>${vKey(q)}`;

  const oriented: P3[][] = panels.map(pts => {
    const [a, q, r] = pts;
    const ny = (q[2] - a[2]) * (r[0] - a[0]) - (q[0] - a[0]) * (r[2] - a[2]);
    return ny >= 0 ? [...pts] : [...pts].reverse();
  });

  const directedEdges = new Set<string>();
  for (const top of oriented) {
    for (let i = 0; i < top.length; i++) {
      directedEdges.add(eKey(top[i], top[(i + 1) % top.length]));
    }
  }

  const tris: number[] = [];
  for (const top of oriented) {
    const bot: P3[] = top.map(([x, y, z]) => [x, y - thk, z]);
    for (let i = 1; i + 1 < top.length; i++) {
      tris.push(...top[0], ...top[i], ...top[i + 1]);
      tris.push(...bot[0], ...bot[i + 1], ...bot[i]);
    }
    for (let i = 0; i < top.length; i++) {
      const j = (i + 1) % top.length;
      if (directedEdges.has(eKey(top[j], top[i]))) continue;
      tris.push(...top[i], ...bot[i], ...bot[j], ...top[i], ...bot[j], ...top[j]);
    }
  }

  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(tris, 3));
  g.computeVertexNormals();
  b.add(g, col);
}

/**
 * 11a. Closed `slate` pitched roofs (`y = 15.95..19.20`, inset >= 6 cm inside all gable and end walls,
 * split cleanly around the stair penthouse, two south dormers and one west dormer so nothing pokes through
 * or lies behind any dormer window), plus the three flat-roofed dormers.
 */
function buildPitchedRoofsAndDormers(b: BuildingTools) {
  const S = (u: number, v: number) => N(u, v, ySouthSlope(v));
  const B = (u: number, v: number) => N(u, v, yNorthSlope(v));
  const W = (v: number, d: number) => N(0.26 + WEST_SLANT * (v - 6.10) + d, v, yWestSlopeD(d));
  const WE = (v: number, frac: number) => {
    const uR = 3.86 + WEST_SLANT * (v - 6.10);
    const uE = 6.25 + WEST_SLANT * (v - 6.10);
    return N(uR + frac * (uE - uR), v, Y_RIDGE - frac * (Y_RIDGE - Y_EAVE));
  };

  // Dormer cutout bounds (inset 4 cm inside each dormer's 14 cm thick side cheeks so zero cheek/rim planes coincide)
  const vd0 = 0.65;
  const vd1 = 1.664;
  const d1L = 12.11;
  const d1R = 13.39;
  const d2L = 19.61;
  const d2R = 20.89;

  const wdV0 = 18.56;
  const wdV1 = 19.98;
  const wdD0 = 0.42;
  const wdD1 = 1.88; // yWestSlopeD(1.88) = 17.647

  const panels: P3[][] = [
    // 1. South-west cross-gable east valley triangle
    [N(3.86, 0.20, Y_RIDGE), N(7.47, 0.20, Y_EAVE), N(3.86, 2.95, Y_RIDGE)],

    // 2. South wing main front slope (15 strictly convex triangles/quads around the 2 South dormers)
    [S(7.47, 0.20), S(d1L, 0.20), S(d1L, vd0)],
    [S(7.47, 0.20), S(d1L, vd0), S(3.86, 2.95)],
    [S(3.86, 2.95), S(d1L, vd0), S(d1L, vd1)],
    [S(3.86, 2.95), S(d1L, vd1), S(d1L, 2.95)],
    [S(d1L, 0.20), S(d1R, 0.20), S(d1R, vd0), S(d1L, vd0)],
    [S(d1L, vd1), S(d1R, vd1), S(d1R, 2.95), S(d1L, 2.95)],
    [S(d1R, 0.20), S(d2L, 0.20), S(d2L, vd0), S(d1R, vd0)],
    [S(d1R, vd0), S(d2L, vd0), S(d2L, vd1), S(d1R, vd1)],
    [S(d1R, vd1), S(d2L, vd1), S(d2L, 2.95), S(d1R, 2.95)],
    [S(d2L, 0.20), S(d2R, 0.20), S(d2R, vd0), S(d2L, vd0)],
    [S(d2L, vd1), S(d2R, vd1), S(d2R, 2.95), S(d2L, 2.95)],
    [S(d2R, 0.20), S(25.49, 0.20), S(d2R, vd0)],
    [S(25.49, 0.20), S(29.10, 2.95), S(d2R, vd0)],
    [S(d2R, vd0), S(29.10, 2.95), S(d2R, vd1)],
    [S(d2R, vd1), S(29.10, 2.95), S(d2R, 2.95)],

    // 3. South-east cross-gable west valley triangle and hipped east slope
    [N(29.10, 0.20, Y_RIDGE), N(29.10, 2.95, Y_RIDGE), N(25.49, 0.20, Y_EAVE)],
    [N(29.10, 0.20, Y_RIDGE), N(32.71, 0.20, Y_EAVE), N(32.71, 6.10, Y_EAVE), N(29.10, 2.95, Y_RIDGE)],

    // 4. South wing inner north slope (5 strictly convex quads matching ridge subdivisions 1-to-1)
    [B(3.86, 2.95), B(d1L, 2.95), B(d1L, 6.10), B(6.25, 6.10)],
    [B(d1L, 2.95), B(d1R, 2.95), B(d1R, 6.10), B(d1L, 6.10)],
    [B(d1R, 2.95), B(d2L, 2.95), B(d2L, 6.10), B(d1R, 6.10)],
    [B(d2L, 2.95), B(d2R, 2.95), B(d2R, 6.10), B(d2L, 6.10)],
    [B(d2R, 2.95), B(29.10, 2.95), B(32.71, 6.10), B(d2R, 6.10)],

    // 5. South-west corner pitched slopes (`v = 0.20..6.10`, west eave `u = 0.26`)
    [N(0.26, 0.20, Y_EAVE), N(3.86, 0.20, Y_RIDGE), N(3.86, 2.95, Y_RIDGE), N(0.26, 2.95, Y_EAVE)],
    [N(0.26, 2.95, Y_EAVE), N(3.86, 2.95, Y_RIDGE), N(3.86, 6.10, Y_RIDGE), N(0.26, 6.10, Y_EAVE)],
    [N(3.86, 2.95, Y_RIDGE), N(6.25, 6.10, Y_EAVE), N(3.86, 6.10, Y_RIDGE)],

    // 6. Slanted West wing west slope (14 strictly convex quads/triangles around Stair Penthouse and West Dormer)
    [W(6.10, 0), W(6.10, 3.25), W(8.98, 3.25), W(8.98, 0)],
    [W(6.10, 3.25), W(6.10, 3.60), W(8.98, 3.60), W(8.98, 3.25)],
    [W(8.98, 3.25), W(8.98, 3.60), W(12.64, 3.60), W(12.64, 3.25)],
    [W(12.64, 0), W(12.64, wdD0), W(wdV0, wdD0), W(wdV0, 0)],
    [W(12.64, wdD0), W(12.64, wdD1), W(wdV0, wdD1), W(wdV0, wdD0)],
    [W(12.64, wdD1), W(12.64, 3.25), W(wdV0, 3.25), W(wdV0, wdD1)],
    [W(12.64, 3.25), W(12.64, 3.60), W(wdV0, 3.60), W(wdV0, 3.25)],
    [W(wdV0, 0), W(wdV0, wdD0), W(wdV1, wdD0), W(wdV1, 0)],
    [W(wdV0, wdD1), W(wdV0, 3.25), W(wdV1, 3.25), W(wdV1, wdD1)],
    [W(wdV0, 3.25), W(wdV0, 3.60), W(wdV1, 3.60), W(wdV1, 3.25)],
    [W(wdV1, 3.25), W(wdV1, 3.60), W(22.90, 3.60)],
    [W(wdV1, wdD1), W(wdV1, 3.25), W(22.90, 3.60)],
    [W(wdV1, wdD0), W(wdV1, wdD1), W(22.90, 3.60)],
    [W(wdV1, 0), W(wdV1, wdD0), W(22.90, 3.60), N(2.91, 26.15, Y_EAVE)],

    // 7. West wing inner east slope (5 strictly convex quads matching ridge subdivisions) and north hip triangle
    [WE(6.10, 0), WE(6.10, 1), WE(8.98, 1), WE(8.98, 0)],
    [WE(8.98, 0), WE(8.98, 1), WE(12.64, 1), WE(12.64, 0)],
    [WE(12.64, 0), WE(12.64, 1), WE(wdV0, 1), WE(wdV0, 0)],
    [WE(wdV0, 0), WE(wdV0, 1), WE(wdV1, 1), WE(wdV1, 0)],
    [WE(wdV1, 0), WE(wdV1, 1), N(8.90, 26.07, Y_EAVE), WE(22.90, 0)],
    [WE(22.90, 0), N(8.90, 26.07, Y_EAVE), N(2.91, 26.15, Y_EAVE)],
  ];

  emitClosedRoofMesh(b, panels, 0.22, SLATE);

  // Two flat-roofed dormers on the South slope (`u = 12.07..13.43` and `u = 19.57..20.93`)
  buildRoofDormer(b, P(12.07, vd0), P(13.43, vd0), vd1 - vd0, ySouthSlope(vd0), 17.54);
  buildRoofDormer(b, P(19.57, vd0), P(20.93, vd0), vd1 - vd0, ySouthSlope(vd0), 17.54);

  // One flat-roofed dormer on the West slope (`v = 18.52..20.02, d = 0.42..1.88`, centred at `t = 7.00`)
  const uWdL = 0.26 + WEST_SLANT * (20.02 - 6.10) + wdD0;
  const uWdR = 0.26 + WEST_SLANT * (18.52 - 6.10) + wdD0;
  buildRoofDormer(b, P(uWdL, 20.02), P(uWdR, 18.52), wdD1 - wdD0, yWestSlopeD(wdD0), 17.50);
}

/**
 * Closed flat-roofed dormer (`white` front frame & overhanging cornice, 2-light `glass` casement, `slate` cheeks & top,
 * open immediately behind glass with a closed `dark` interior wall set > 0.50 m back).
 */
function buildRoofDormer(
  b: BuildingTools,
  leftPt: P2,
  rightPt: P2,
  runBack: number,
  yFoot: number,
  yHead: number,
) {
  const f = new Front(b, leftPt, rightPt);
  const W = f.len;
  const depth = 0.10;
  const win = opening(0.20, W - 0.20, yFoot + 0.10, yHead - 0.10);

  // Thin cream dormer front wall cut completely through (no opaque backFace right behind glass!)
  f.wall(rect(0.14, W - 0.14, yFoot - 0.04, yHead), [win], WHITE, 0, depth + REVEAL_BEHIND_GLASS);
  f.face(outline(win), [], -depth, GLASS);
  closedFrameRect(f, 0.20, W - 0.20, win.y0, win.y1, 0.052, -depth, -depth + 0.038, WHITE);
  solid(f, W / 2 - 0.026, W / 2 + 0.026, win.y0 + 0.052, win.y1 - 0.052, -depth, -depth + 0.032, WHITE);
  solid(f, 0.12, W - 0.12, win.y0 - 0.06, win.y0, 0, 0.07, WHITE);

  // Triangular `slate` side cheeks hugging the roof cutout (`o = 0..-runBack`)
  const yBack = yHead + 0.14;
  const cheekL = f.sub([0, -runBack], [0, 0]);
  cheekL.prism([[0, yBack - 0.16], [runBack, yFoot - 0.06], [runBack, yHead], [0, yHead]], -0.14, 0, SLATE);
  const cheekR = f.sub([W, 0], [W, -runBack]);
  cheekR.prism([[0, yFoot - 0.06], [runBack, yBack - 0.16], [runBack, yHead], [0, yHead]], -0.14, 0, SLATE);

  // Dark interior backing wall set 0.56 m behind glass (>= 0.30 m rule) + overhanging cream roof fascia & slate top
  const darkO = -Math.max(0.68, runBack * 0.72);
  solid(f, 0.16, W - 0.16, yFoot, yHead - 0.03, darkO - 0.06, darkO, DARK);
  solid(f, -0.16, W + 0.16, yHead, yHead + 0.12, -runBack - 0.04, 0.2, STONE);
  solid(f, -0.12, W + 0.12, yHead + 0.12, yHead + 0.17, -runBack - 0.04, 0.16, SLATE);
}

/**
 * 11b. Closed lower flat `slate` roof slab (`y = 13.42..13.60`, inset >= 10 cm inside every outer and inner wall),
 * four sloped-roof red-brick chimneys with stepped `copper` zinc base flashings, and two flat-roof skylight curbs.
 */
function buildFlatRoofsChimneysAndCurbs(b: BuildingTools) {
  // Single L-shaped flat roof polygon inset 10 cm inside all surrounding 0.35 m brick wall slabs (never coplanar!)
  const flatUV: readonly P2[] = [
    [6.15, 6.05],
    [32.65, 6.05],
    [32.65, 9.90],
    [26.88, 9.89],
    [26.88, 11.19],
    [22.84, 11.18],
    [22.84, 9.88],
    [17.66, 9.87],
    [17.65, 13.12],
    [13.31, 13.11],
    [13.32, 11.16],
    [10.46, 11.18],
    [12.31, 25.97],
    [8.74, 26.02],
  ];
  closedHorizontalSlab(b, flatUV.map(([u, v]) => P(u, v)), 13.42, 13.60, SLATE);

  // Two flat-roof skylight curbs seen in `aerial-north-up.jpg`, seated directly on `y = 13.60`
  for (const [u, v, sz] of [
    [9.10, 15.80, 0.92],
    [21.60, 8.20, 0.96],
  ] as const) {
    const sf = new Front(b, P(u, v), P(u + sz, v));
    solid(sf, 0, sz, 13.60, 13.84, -sz, 0, STONE);
    solid(sf, -0.05, sz + 0.05, 13.84, 13.92, -sz - 0.05, 0.05, WHITE);
  }

  // Chimney 1: SW corner chimney (`u = 1.75..3.15, v = 5.25..5.95, y = 20.48`), seated flush on the SW west roof slope
  buildWestSlopeChimney(b, 1.75, 3.15, 5.25, 5.95, 20.36, true, (u: number) =>
    Y_EAVE + ((u - 0.26) / (3.86 - 0.26)) * (Y_RIDGE - Y_EAVE),
  );

  // Chimney 2: West wing inner east-slope chimney (`u = 7.05..7.95, v = 14.05..15.05, y = 18.55`, laser `u=8,v=14.5 -> 18.4`)
  buildWestSlopeChimney(b, 7.05, 7.95, 14.05, 15.05, 18.55, false, (u: number) => {
    const uR = 3.86 + WEST_SLANT * (14.55 - 6.10);
    const uE = 6.25 + WEST_SLANT * (14.55 - 6.10);
    return Y_RIDGE - ((u - uR) / (uE - uR)) * (Y_RIDGE - Y_EAVE);
  });

  // Chimneys 3 & 4: South wing inner north-slope chimneys (`u = 23.8..25.6` to `y = 19.60`, and `u = 29.6..31.0` to `y = 19.25`)
  buildSouthInnerSlopeChimney(b, 23.80, 25.60, 4.90, 5.75, 19.60);
  buildSouthInnerSlopeChimney(b, 29.50, 30.85, 4.85, 5.65, 19.25);
}

/** Brick chimney seated flush on an east- or west-sloping roof (zero underside poke, zero air gap) with zinc flashing & stone cap. */
function buildWestSlopeChimney(
  b: BuildingTools,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  yTop: number,
  twinPots: boolean,
  yAtU: (u: number) => number,
) {
  const f = new Front(b, P(u0, v0), P(u1, v0)); // len = u1 - u0, o < 0 goes +v
  const W = u1 - u0;
  const D = v1 - v0;
  const yL = yAtU(u0);
  const yR = yAtU(u1);

  // Zinc (`copper`) base flashing collar (`5.5 cm` proud) + sloped-foot brick shaft
  f.prism(
    [
      [-0.055, yAtU(u0 - 0.055)],
      [W + 0.055, yAtU(u1 + 0.055)],
      [W + 0.055, yR + 0.16],
      [-0.055, yL + 0.16],
    ],
    -D - 0.055,
    0.055,
    COPPER,
  );
  f.prism([[0, yL], [W, yR], [W, yTop - 0.24], [0, yTop - 0.24]], -D, 0, BRICK);
  solid(f, -0.05, W + 0.05, yTop - 0.24, yTop - 0.12, -D - 0.05, 0.05, BRICK);
  solid(f, -0.09, W + 0.09, yTop - 0.12, yTop, -D - 0.09, 0.09, STONE);

  if (twinPots) {
    for (const tc of [W * 0.28, W * 0.72]) {
      solid(f, tc - 0.13, tc + 0.13, yTop, yTop + 0.16, -D * 0.5 - 0.13, -D * 0.5 + 0.13, DARK);
    }
  }
}

/** Brick chimney seated flush on the South wing's inner north slope (`yNorthSlope(v)`), with zinc flashing and stone cap. */
function buildSouthInnerSlopeChimney(b: BuildingTools, u0: number, u1: number, v0: number, v1: number, yTop: number) {
  const f = new Front(b, P(u0, v0), P(u0, v1)); // len = v1 - v0, o > 0 goes +u
  const L = v1 - v0;
  const W = u1 - u0;
  const yHi = yNorthSlope(v0);
  const yLo = yNorthSlope(v1);

  f.prism(
    [
      [-0.055, yNorthSlope(v0 - 0.055)],
      [L + 0.055, yNorthSlope(v1 + 0.055)],
      [L + 0.055, yLo + 0.16],
      [-0.055, yHi + 0.16],
    ],
    -0.055,
    W + 0.055,
    COPPER,
  );
  f.prism([[0, yHi], [L, yLo], [L, yTop - 0.24], [0, yTop - 0.24]], 0, W, BRICK);
  solid(f, -0.05, L + 0.05, yTop - 0.24, yTop - 0.12, -0.05, W + 0.05, BRICK);
  solid(f, -0.09, L + 0.09, yTop - 0.12, yTop, -0.09, W + 0.09, STONE);
}

/** Closed horizontal polygonal slab from `y0` to `y1` over native ground points. */
function closedHorizontalSlab(b: BuildingTools, pts: P2[], y0: number, y1: number, col: AllowedCol) {
  deck(b, pts, y1, col);
  ringWalls(b, pts, y1, col, [], y0);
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
