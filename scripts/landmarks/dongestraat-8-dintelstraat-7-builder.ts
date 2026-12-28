/**
 * Dongestraat 8 and Dintelstraat 5 to 11, Amsterdam-Zuid: large brick Amsterdam School school building
 * of 1928 with three wings around a west-facing playground, orange-red tiled roofs, continuous white
 * wooden clerestory window bands under the eaves, two brick corner towers and two street porch pavilions
 * (BAG pand 0363100012120896).
 *
 * Plan frames (`dongestraat-8-dintelstraat-7-frame.ts`):
 * - `P(u, v)` = South wing (`u = 0..61.60` W to E, `v = 1.95..12.95` street to playground; low street
 *   block `u = 22.48..39.22, v = 0.00..1.95`; South Tower `u = 61.60..67.60, v = 7.20..13.50` and its
 *   one-storey entrance building `u = 67.60..71.35, v = 2.35..10.62`).
 * - `PN(u, v)` = North wing (`u = 0..61.10` W to E, `v = 0.00..11.03` playground to garden; low
 *   playground block `u = 22.40..39.20, v = -1.93..0.00`; middle garden annexes `u = 22.40..39.20,
 *   v = 11.03..14.80`; North Tower `u = 61.10..67.50, v = -1.00..5.70`).
 * - `E(t, d)` = Curved East wing on Dongestraat (`t` along the hollow `R = 134.117 m` street wall from
 *   south `t = 0.60` to north `t = 63.00`, `d` metres westward towards the playground; South Porch
 *   `t = 2.60..7.90, d = -8.00..0` and North Porch `t = 54.00..59.40, d = -7.80..0`).
 * Street level is `y = 0`; all grounded walls and plinths run down to `y = -0.48`.
 *
 * What was read per wall and roof, and from which photo:
 *
 * 1. South wing, street front (`v = 1.95, u = 0.00..61.60`) and 1-storey low street block
 *    (`v = 0.00..1.95, u = 22.48..39.22`, flat roof `y = 4.60`), read from `rect/south-left-2022.jpg`,
 *    `rect/south-left-2023.jpg`, `rect/south-right-2022.jpg`, `rect/south-right-2023.jpg`,
 *    `photos/south-1.jpg`, `photos/south-2.jpg`, `photos/south-west-corner.jpg` and
 *    `photos/south-east-corner.jpg`:
 *    - Dark brown-red `brick` wall (`y = -0.48..8.96`),
 *      brick dentil header course (`y = 8.58..8.72`), continuous `white` wooden clerestory window band
 *      (`y = 8.96..10.92`, 42 small `2x3` windows `w = 0.96 m` at `1.37 m` pitch between proud vertical
 *      white posts, with `1.30 m` white boarded end panels and `0.35 m` corner brick piers), and
 *      overhanging `white` box gutter (`y = 10.92..11.24`).
 *    - Six outer 2-storey columns (`u = 1.02..6.02`, `8.70..13.70`, `16.38..21.38`, `40.15..45.15`,
 *      `47.80..52.80`, `55.28..60.28`) of `5.00 m` 3-light `white` classroom windows on ground floor
 *      (`y = 0.80..3.50`) and 1st floor (`y = 4.98..7.72`), each light having an undivided clear bottom
 *      sash below a bold transom and `4x3` upper panes (narrow-wide-wide-narrow), `stone` sills, thin
 *      `white` head drips, and twin small `dark` sub-sill air-bricks under each 1st-floor window.
 *    - Two wider `5.44 m` 1st-floor classroom windows above the low block (`u = 24.12..29.56` and
 *      `32.10..37.54, y = 5.04..7.72`), each having twin-post narrow `1x3` slit mullions between the
 *      three main `4x3` lights.
 *    - Low street block (`v = 0.00, u = 22.48..39.22`, brick to `y = 4.76`, brick dentils `4.52..4.64`,
 *      `stone` coping `4.76..4.90`, no foot): three pairs (6 windows, `w = 1.70 m`)
 *      of overhanging-frame `3x3` white upper casements (`y = 1.80..3.56`) over projecting ledges
 *      (`y = 1.66..1.80`) and narrower recessed `1x1` basement windows (`y = 0.68..1.66`) with continuous
 *      pair `stone` sills; west and east returns (`u = 22.48` and `39.22`) are plain,
 *      dentils and `stone` coping.
 *    - Four full-height grey `copper` rainwater pipes with top collector boxes (`u = 0.35, 22.95, 38.70,
 *      61.10`) plus two short pipes (`u = 22.36, 39.34`) at the low-block re-entrant corners.
 *
 * 2. South wing, west end gable (`u = 0.00, v = 12.95..1.95`, `len = 11.00 m`), read from
 *    `rect/end-south-wing.jpg`, `photos/end-south-wing.jpg` and `photos/south-west-corner.jpg`:
 *    - Symmetric brick gable: `stone`-capped eaves shoulders at `y = 11.40` (`t = 0..1.05` and `9.95..11.00`),
 *      raking gable parapets rising slightly above the `42 deg` roof tiles, and a central `1.70 m` pier
 *      (`t = 4.65..6.35`) carrying 5 upright projecting `brick` ribs from a 5-toothed `stone` corbel block
 *      (`y = 4.05..4.48`) up to the `y = 16.45` gable crown (`stone` cap `16.45..16.58`).
 *    - Two square `white` `1x1` casement windows (`t = 3.60..4.58` and `6.42..7.40, y = 9.45..10.42`,
 *      `stone` sills) beside the central ribs, two thin upright `brick` strips (`t = 3.22..3.52` and
 *      `7.48..7.78`) with notched lower `stone` corbels (`y = 1.72..2.18`) and pointed upper `stone` caps
 *      (`y = 9.55..9.95`), lower shoulder dentils and `stone` caps (`y = 8.70..8.86`), and brick
 *      foot (`y <= 2.58`) with `stone`-capped lower corner ledges (`y <= 2.12`) and SW corner `stone` block.
 *
 * 3. South wing, playground front (`v = 12.95, u = 61.60..0.00`), three low playground boxes, and east
 *    gable link (`u = 61.60, v = 1.95..7.20`), read from `rect/yard-south.jpg`, `photos/yard-1.jpg`,
 *    `photos/yard-2.jpg`, `photos/yard-3.jpg`, `photos/south-2.jpg` and `photos/south-east-corner.jpg`:
 *    - Continuous `white` `2x3` window band (`y = 8.96..10.92`, 42 windows) and `white` gutter (`10.92..11.24`).
 *    - First floor (`y = 5.48..7.38`): seven `2.30 m` 3-part (`4x3`) white windows on the east half and
 *      seven on the west half (`3.72 m` pitch), flanking a central pair of `1.30 m` `2x3` windows
 *      (`u = 31.2..32.5` and `28.9..30.2`) with a matching pair of `2x2` mezzanine windows (`y = 3.55..4.65`)
 *      below; nine matching ground-floor `2.30 m` windows (`y = 1.45..3.45`) on the exposed outer bays.
 *    - Two 1-storey brick coatroom/entrance boxes (`u = 21.40..27.90` and `33.90..40.40, v = 12.95..15.26`,
 *      flat `slate` roof `y = 3.70`, `stone` coping `3.72..3.85`, recessed dark doorway + three small `1x1`
 *      white windows; short side returns: plain brick) and west-end white glazed vestibule box
 *      (`u = 1.20..5.20, v = 12.95..14.55`, top `y = 3.42`).
 *    - East end gable link (`u = 61.60, v = 1.95..7.20`): stepped brick end wall with `stone` shoulder cap
 *      and small white rooftop link box closing into the South Tower.
 *
 * 4. North wing, playground front (`v = 0.00` of `PN`, `u = 0.00..61.10`) and low playground block
 *    (`v = -1.93..0.00, u = 22.40..39.20`), read from `rect/yard-north.jpg`, `rect/yard-north-2022-01.jpg`,
 *    `photos/yard-1.jpg` and `photos/yard-4.jpg`:
 *    - Same south-facing classroom elevation as the South Wing street front: 
 *      brick dentils (`8.58..8.72`), continuous `white` `2x3` window band (`8.96..10.92`, 42 windows) under
 *      `white` gutter (`10.92..11.24`), six outer 2-storey columns and two middle 1st-floor columns of
 *      3-light `white` classroom windows, and four `copper` downpipes (`u = 0.35, 22.90, 38.80, 60.65`).
 *    - Middle 1-storey low block (`u = 22.40..39.20, v = -1.93..0.00`, flat `slate` roof `y = 4.60`,
 *      `stone` coping `4.76..4.90`): five `1.70 m` `2x3` white windows (`y = 1.80..3.56`) and a right-hand
 *      recessed playground entrance doorway (`u = 37.20..38.80, y = 0.02..2.38`).
 *
 * 5. North wing, west end gable (`u = 0.00` of `PN`, `v = 11.03..0.00`, `len = 11.03 m`), read from
 *    `rect/end-north-wing.jpg` and `photos/end-north-wing.jpg`:
 *    - Symmetric Amsterdam School gable matching the South Wing west gable (5-toothed `stone` corbel block
 *      at `y = 4.05..4.48`, 5 upright `brick` ribs to `y = 16.45` with `stone` cap, flanking upright strips
 *      with `stone` ends, `y = 8.70..8.86` shoulder caps, `y = 11.40` eaves shoulders, brick base),
 *      with `2x3` panes in its two flanking square white windows (`y = 9.45..10.42`).
 *
 * 6. North wing, north garden front (`v = 11.03` of `PN`, `u = 61.10..0.00`), middle garden annexes
 *    (`u = 22.40..39.20, v = 11.03..14.80`), and east half-gable (`u = 61.10, v = 5.70..11.03`):
 *    no photo (heights and plan from `FACTS.md` laser survey and `aerial-north-up.jpg`) — repeats the
 *    South Wing street rhythm in simplified form (continuous `white` `2x3` window band
 *    and `white` gutter, six outer 2-storey columns + one central 1st-floor column of simplified 3-light
 *    `2x2` classroom windows), with the `y = 4.60` central annex (`u = 26.00..34.80, v = 11.03..14.80`)
 *    between two `y = 8.50` two-storey annexes (`u = 22.40..26.00` and `34.80..39.20, v = 11.03..13.20`)
 *    carrying simple `2x2` windows, `stone` copings and `slate` roofs; plain closed east half-gable ("no photo").
 *
 * 7. Curved east wing, Dongestraat street front (`E(t, 0)`, `t = 0.60..63.00` in straight chords) and two
 *    hipped porch buildings (`t = 2.60..7.90, d = -8.00..0` and `t = 54.00..59.40, d = -7.80..0`), read from
 *    `rect/east-south-half.jpg`, `rect/east-south-half-2024.jpg`, `rect/east-north-half.jpg`,
 *    `rect/east-north-half-2025.jpg`, `photos/north-tower.jpg`, `photos/south-east-corner.jpg` and
 *    `aerial-north-up.jpg`:
 *    - Continuous `white` `2x3` window band (`y = 8.96..10.92`, 41 windows along `t = 0.60..63.00` plus 2
 *      on the `t = 0.60` south return) under `white` overhanging gutter (`10.92..11.24`), brick dentil
 *      course (`8.58..8.72`), and four `copper` rainwater pipes (`t = 2.20,
 *      20.18, 41.82, 62.88`).
 *    - South to north openings: `2x2` 1st-floor window on `t = 0.60` south return; two 1st-floor `2x3`
 *      windows (`t = 4.10..6.40`) above South Porch; 4-column group of `2x3` windows (`t = 9.98..14.92`,
 *      rows `y = 2.98..4.52` and `5.48..7.08` + two basement windows `y = 0.78..1.88`); south tall `4x7`
 *      staircase window with `white` lower panel (`t = 17.32..18.98, y = 2.60..7.08`); 1st-floor `red` exit
 *      door with `2x1` fanlight (`t = 21.54..22.54`) + pair of `2x3` windows (`22.80..25.04`, three `2x3`
 *      ground windows `y = 1.65..3.35` below); three 2-storey 3-column groups of `2x3` windows (`t = 26.35..29.93`,
 *      `31.98..35.68`, `37.02..40.50`); main Dongestraat 8 entrance (`t = 42.95..44.55`, recessed `red`
 *      double glazed doors, thin cantilevered `stone`/`white` canopy `t = 42.32..45.38, y = 2.46..2.62`,
 *      right side `2x2` window `t = 45.42..46.22`, and tall `4x7` staircase window with solid `white` lower
 *      panel `y = 2.62..7.22`); 2-storey `4.92 m` 4-light classroom windows (`t = 47.02..51.94`); two
 *      1st-floor `2x3` windows (`t = 56.05..58.35`) above North Porch; and north-east `red` double entrance
 *      door (`t = 60.15..61.85`) with `2x2` 1st-floor window above (`photos/north-tower.jpg`).
 *    - South and North Porches (`y = -0.48..2.05` `brick`, `y = 2.05..2.88` `white`
 *      blind post-and-panel frieze, `y = 2.88..3.14` overhanging `white` cornice, `y = 3.10..5.20` hipped
 *      `pink` tile roof; garden-facing inner walls without direct view: no photo — repeat blind frieze).
 *
 * 8. Curved east wing, playground front (`E(t, d)`, `t = 58.10..3.40`: north flank `d = 10.30..11.40`,
 *    middle projecting block `t = 41.90..19.40` at `d = 14.10`, south flank `d = 11.20..9.70`), read from
 *    `rect/yard-east.jpg`, `rect/yard-east-2022-01.jpg`, `photos/yard-1.jpg`, `photos/yard-2.jpg` and
 *    `photos/yard-3.jpg`:
 *    - Continuous `white` `2x3` window band (`y = 8.96..10.92`, including 2 windows on each `2.7..2.9 m`
 *      middle-block return) and `white` eaves gutter (`10.92..11.24`).
 *    - Middle projecting block (`t = 41.90..19.40, d = 14.10`): three 2-storey columns (`t = 39.80..35.00`,
 *      `33.05..28.25`, `26.30..21.50`) of `4.80 m` 3-light `white` classroom windows, brick foot and
 *      corner `copper` pipes.
 *    - North flank (`t = 58.10..41.90`): two 2-storey columns of 3-light classroom windows (`t = 56.3..52.3`
 *      and `50.8..46.8`) plus white double playground door under flat canopy and tall `3x8` staircase window
 *      (`t = 45.1..43.3`).
 *    - South flank (`t = 19.40..3.40`): matching canopy door and tall `3x8` staircase window (`t = 18.3..16.5`),
 *      2-storey 4-column group of `2x3` windows (`t = 14.5..9.8`), and 2-storey pair of `2x3` windows (`t = 7.3..4.9`).
 *
 * 9. South corner tower (`P(61.60..67.60, 7.20..13.50)`), SW engaged chimney (`y = 23.62`), and 1-storey
 *    south tower foot (`P(67.60..71.35, 2.35..10.62)`), read from `photos/south-2.jpg`,
 *    `photos/south-east-corner.jpg`, `photos/yard-1.jpg`, `photos/yard-2.jpg`, `photos/yard-3.jpg`,
 *    `aerial-north-up.jpg` and `FACTS.md` (fenced east walls of 1-storey foot: no photo — plain brick):
 *    - `brick` tower shaft to `y = 20.80`, `white` eaves gutter, hipped `pink` tile roof to `y = 23.50`,
 *      south face corner pilasters, four tiers of paired `white` windows (`2x4` ground, `1x4` lower-mid,
 *      `1x3` upper-mid, `1x2` top), west playground upper `white` clerestory band (`y = 19.00..20.15`),
 *      two upper pairs of `1x2` windows on north and east faces, engaged SW brick chimney (`u = 61.55..62.95,
 *      v = 5.90..7.20`) rising clear of the hipped roof to `y = 23.62` (`stone` cap), and stepped 1-storey
 *      flat-roofed brick foot (`y = 3.45`) with `white` cornices and `slate` decks.
 *
 * 10. North corner tower (`PN(61.10..67.50, -1.00..5.70)`): east, west and south faces read from
 *     `photos/north-tower.jpg`, `photos/yard-1.jpg`, `photos/yard-2.jpg` and `photos/yard-4.jpg`; north
 *     face (`v = 5.70`): no photo — kept simple with two upper pairs of `1x2` white windows.
 *     - `brick` shaft to `y = 20.80`, `white` eaves gutter, hipped `pink` tile roof to `y = 23.50`, narrow
 *       `1x4` east stair window (`v = 3.85..4.55, y = 7.10..9.60`) and two upper pairs of `1x2` windows on
 *       east face, upper `white` clerestory band (`y = 19.10..20.15`) wrapping west and south faces, and
 *       paired `1x2` windows on west and south faces.
 *
 * 11. Roofs (`pink` tiled slopes and `slate` flat decks), read from `FACTS.md` laser survey and
 *     `aerial-north-up.jpg`: `42 deg` `pink` pitched roofs on South Wing (`y = 11.20..15.95`), North Wing
 *     (`y = 11.20..16.00`) and curved East Wing (`y = 11.20..16.00`, hipped at south and north ends and on
 *     the middle playground block `t = 19.40..41.90`, with inset `slate` flat crown `d = 5.20..9.00`
 *     holding three `white`-curbed `glass` skylights), hipped `pink` roofs on both towers (`y = 20.80..23.50`)
 *     and street porches (`y = 3.10..5.20`), and inset `slate` flat roofs on all flat-roofed projections.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, opening, outline, rect, roof, type Col, type Hole, type P2} from './masonry-front-kit';
import {E, P, PN} from './dongestraat-8-dintelstraat-7-frame';
import {slabWall, solid} from './shell-front-kit';

type P3 = [number, number, number];

// Strictly only the palette names listed at the end of FACTS.md
const BRICK: Col = 'brick';
const WHITE: Col = 'white';
const STONE: Col = 'stone';
const PINK: Col = 'pink';
const RED: Col = 'red';
const COPPER: Col = 'copper';
const SLATE: Col = 'slate';
const DARK: Col = 'dark';
const GLASS: Col = 'glass';

const FOOT = -0.48;
const WALL_THK = 0.35;

/** Openings are cut 6 mm deeper than their glass so frame and glass stay separate parts and do not weld to the wall. */
const REVEAL_BEHIND_GLASS = 0.006;

const Y_BAND_BOT = 8.96;
const Y_BAND_TOP = 10.92;
const Y_EAVE = 11.225;

/** Set while the plain version for the far models is built: closed walls with the glass flat on them, no bars or eaves blocks. */
let far = false;

export function buildDongestraat8Dintelstraat7(b: BuildingTools, plain = false) {
  far = plain;
  buildSouthWing(b);
  buildNorthWing(b);
  buildEastWingStreetAndPorches(b);
  buildEastWingPlayground(b);
  buildSouthTowerAndFoot(b);
  buildNorthTower(b);
  buildWingAndTowerRoofs(b);
}

const pt3 = ([x, z]: P2, y: number): P3 => [x, y, z];

/** Cut a 0.35 m inward wall slab (`o = -0.35..0`) with reveal depth 6 mm deeper than `glassDepth`. */
function cutWall(f: Front, ring: P2[], holes: Hole[], c: Col, glassDepth = 0.18) {
  slabWall(f, ring, far ? [] : holes, c, glassDepth + REVEAL_BEHIND_GLASS);
}

/** Closed flat `slate` roof slab in a 2D coordinate frame `F(u, v)`, inset inside outer walls. */
function flatRoofInFrame(
  b: BuildingTools,
  F: (u: number, v: number) => P2,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  y0: number,
  y1: number,
) {
  const f = new Front(b, F(u0, v0), F(u1, v0));
  solid(f, 0, f.len, y0, y1, -(v1 - v0), 0, SLATE);
}

/** Overhanging `stone` coping along a `Front`. */
function stoneCoping(f: Front, t0: number, t1: number, y0: number, y1: number, back = -0.38, out = 0.07) {
  solid(f, t0, t1, y0, y1, back, out, STONE);
}

/** The glass of an opening, at its depth in the wall; on the wall's face in the plain version. */
function glassSheet(f: Front, h: Hole, depth: number) {
  f.face(outline(h), [], far ? 0.03 : -depth, GLASS);
}

/** Outer rectangular window frame (`o = z0..z1`, always shallower than wide: `z1 - z0 < bar`). */
function outerWindowFrame(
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
  if (far) return;
  // Its outer edge stands against the reveal and is never seen, so only the face and the inner edge are made.
  const inner = rect(t0 + bar, t1 - bar, y0 + bar, y1 - bar);
  f.face(rect(t0, t1, y0, y1), [inner], z1, c);
  f.rim(inner, z0, z1, c, true);
}

/** Small proud brick blocks under an eave. Seen from the street only: the top and the back are left out. */
function dentilRow(f: Front, t0: number, t1: number, y0: number, y1: number, pitch: number, fill: number, out: number) {
  if (far) return;
  const n = Math.max(1, Math.round((t1 - t0) / pitch));
  const p = (t1 - t0) / n;
  const q = (a: P3, d: P3, e: P3, h: P3): P3[] => [a, d, e, a, e, h];
  for (let i = 0; i < n; i++) {
    const l = t0 + (i + 0.5 - fill / 2) * p;
    const r = l + fill * p;
    f.tris([
      ...q([l, y0, out], [r, y0, out], [r, y1, out], [l, y1, out]),
      ...q([l, y0, 0], [r, y0, 0], [r, y0, out], [l, y0, out]),
      ...q([l, y0, 0], [l, y0, out], [l, y1, out], [l, y1, 0]),
      ...q([r, y0, out], [r, y0, 0], [r, y1, 0], [r, y1, out]),
    ], BRICK);
  }
}

/** A post or rail let in between two others: its face and two long sides. Its ends stand in the neighbours, so they are left out. */
function framedBar(f: Front, t0: number, t1: number, y0: number, y1: number, z0: number, z1: number, c: Col, upright: boolean) {
  if (far && z1 < 0) return;
  const q = (a: P3, d: P3, e: P3, h: P3): P3[] => [a, d, e, a, e, h];
  const sides = upright
    ? [...q([t1, y0, z1], [t1, y0, z0], [t1, y1, z0], [t1, y1, z1]), ...q([t0, y0, z0], [t0, y0, z1], [t0, y1, z1], [t0, y1, z0])]
    : [...q([t0, y1, z1], [t1, y1, z1], [t1, y1, z0], [t0, y1, z0]), ...q([t0, y0, z0], [t1, y0, z0], [t1, y0, z1], [t0, y0, z1])];
  f.tris([...q([t0, y0, z1], [t1, y0, z1], [t1, y1, z1], [t0, y1, z1]), ...sides], c);
}

/** One thin bar on the glass: its face and at most one long side. The back lies on the glass and the ends in the frame, so they are left out. */
function glazingBar(f: Front, t0: number, t1: number, y0: number, y1: number, z0: number, z1: number, c: Col, upright: boolean, flat = false) {
  const q = (a: P3, d: P3, e: P3, h: P3): P3[] => [a, d, e, a, e, h];
  // One side is enough to close the gap to the glass for the eye; bars above the ground floor go without.
  const sides = flat || y0 > 4 ? [] : upright
    ? q([t1, y0, z1], [t1, y0, z0], [t1, y1, z0], [t1, y1, z1])
    : q([t0, y0, z0], [t1, y0, z0], [t1, y0, z1], [t0, y0, z1]);
  f.tris([...q([t0, y0, z1], [t1, y0, z1], [t1, y1, z1], [t0, y1, z1]), ...sides], c);
}

/** Glazing bars (`<= 3.9 cm` deep, touching the glass at `-depth`) inside `[t0..t1, y0..y1]`. */
function addMuntinGrid(
  f: Front,
  t0: number,
  t1: number,
  y0: number,
  y1: number,
  colFracs: readonly number[],
  rows: number,
  depth: number,
  muntin = 0.028,
  c: Col = WHITE,
  flat = false,
) {
  if (far) return;
  for (const frac of colFracs) {
    const t = t0 + (t1 - t0) * frac;
    glazingBar(f, t - muntin / 2, t + muntin / 2, y0, y1, -depth, -depth + 0.036, c, true, flat);
  }
  for (let j = 1; j < rows; j++) {
    const y = y0 + ((y1 - y0) * j) / rows;
    glazingBar(f, t0, t1, y - muntin / 2, y + muntin / 2, -depth, -depth + 0.039, c, false, flat);
  }
}

const evenFracs = (cols: number): number[] =>
  Array.from({length: Math.max(0, cols - 1)}, (_, i) => (i + 1) / cols);

/** Standard recessed multi-pane window with `glass`, shallow `white` frame, 3 cm glazing bars, and optional `stone` sill. */
function glazePaneWindow(
  f: Front,
  h: Hole,
  cols: number,
  rows: number,
  opts: {depth?: number; bar?: number; frameDepth?: number; muntin?: number; sill?: boolean; drip?: boolean; /** Bars without their 4 cm deep sides, for the row nine metres up. */ flat?: boolean} = {},
) {
  const {depth = 0.18, bar = 0.066, frameDepth = 0.048, muntin = 0.028, sill = false, drip = false, flat = false} = opts;
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  glassSheet(f, h, depth);
  outerWindowFrame(f, t0, t1, h.y0, h.y1, bar, -depth, -depth + frameDepth, WHITE);
  addMuntinGrid(f, t0 + bar, t1 - bar, h.y0 + bar, h.y1 - bar, evenFracs(cols), rows, depth, muntin, WHITE, flat);
  if (sill) {
    f.box(t0 - 0.06, t1 + 0.06, h.y0 - 0.09, h.y0, 0, 0.09, STONE);
  }
  if (drip) {
    f.box(t0 - 0.05, t1 + 0.05, h.y1, h.y1 + 0.06, 0, 0.07, WHITE);
  }
}

/**
 * Large multi-light Amsterdam School classroom window (`3` or `4` lights across):
 * each light has an undivided clear lower sash pane below a bold horizontal transom and an upper grid
 * (`[0.16, 0.50, 0.84]` narrow-wide-wide-narrow 4-column x 3-row panes, or simplified `2x2` on "no photo" walls),
 * with projecting `stone` sill, overhanging `white` head drip, and optional twin `dark` sub-sill air-bricks.
 */
function glazeClassroomMultiLight(
  f: Front,
  h: Hole,
  lights: number,
  opts: {depth?: number; simpleUpper?: boolean; airBricks?: boolean} = {},
) {
  const {depth = 0.18, simpleUpper = false, airBricks = false} = opts;
  const outer = 0.074;
  const frameDepth = 0.054;
  const postW = 0.125;
  const transomH = 0.092;

  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  glassSheet(f, h, depth);
  outerWindowFrame(f, t0, t1, h.y0, h.y1, outer, -depth, -depth + frameDepth, WHITE);

  const inL = t0 + outer;
  const inR = t1 - outer;
  const inB = h.y0 + outer;
  const inT = h.y1 - outer;
  const lightW = (inR - inL - (lights - 1) * postW) / lights;
  const trY = inB + (inT - inB) * 0.30;
  const upperFracs = simpleUpper ? [0.5] : [0.16, 0.50, 0.84];
  const upperRows = simpleUpper ? 2 : 3;

  for (let i = 1; i < lights; i++) {
    const p0 = inL + lightW * i + postW * (i - 1);
    framedBar(f, p0, p0 + postW, inB, inT, -depth, -depth + 0.052, WHITE, true);
  }
  for (let i = 0; i < lights; i++) {
    const c0 = inL + i * (lightW + postW);
    const c1 = c0 + lightW;
    framedBar(f, c0, c1, trY - transomH / 2, trY + transomH / 2, -depth, -depth + 0.048, WHITE, false);
    addMuntinGrid(f, c0, c1, trY + transomH / 2, inT, upperFracs, upperRows, depth, 0.028, WHITE);
  }

  f.box(t0 - 0.07, t1 + 0.07, h.y0 - 0.09, h.y0, 0, 0.095, STONE);
  f.box(t0 - 0.06, t1 + 0.06, h.y1, h.y1 + 0.065, 0, 0.075, WHITE);
  if (airBricks) {
    for (const dt of [0.42, h.w - 0.42]) {
      const tc = t0 + dt;
      f.box(tc - 0.16, tc + 0.16, h.y0 - 0.25, h.y0 - 0.16, 0, 0.052, DARK);
    }
  }
}

/**
 * The two `5.44 m` wide 1st-floor classroom windows above the South Wing low street block (`photos/south-1.jpg`):
 * three `4x3` lights separated by twin-post narrow vertical slit mullions (`1x3` panes above transom).
 */
function glazeMiddleSplitClassroomWindow(f: Front, h: Hole, depth = 0.18) {
  const outer = 0.074;
  const postW = 0.095;
  const slitW = 0.18;
  const transomH = 0.092;

  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  glassSheet(f, h, depth);
  outerWindowFrame(f, t0, t1, h.y0, h.y1, outer, -depth, -depth + 0.054, WHITE);

  const inL = t0 + outer;
  const inR = t1 - outer;
  const inB = h.y0 + outer;
  const inT = h.y1 - outer;
  const doubleMullionW = 2 * postW + slitW;
  const lightW = (inR - inL - 2 * doubleMullionW) / 3;
  const trY = inB + (inT - inB) * 0.30;

  for (let i = 0; i < 3; i++) {
    const c0 = inL + i * (lightW + doubleMullionW);
    const c1 = c0 + lightW;
    framedBar(f, c0, c1, trY - transomH / 2, trY + transomH / 2, -depth, -depth + 0.048, WHITE, false);
    addMuntinGrid(f, c0, c1, trY + transomH / 2, inT, [0.16, 0.50, 0.84], 3, depth, 0.028, WHITE);

    if (i < 2) {
      const m0 = c1;
      framedBar(f, m0, m0 + postW, inB, inT, -depth, -depth + 0.052, WHITE, true);
      framedBar(f, m0 + postW + slitW, m0 + doubleMullionW, inB, inT, -depth, -depth + 0.052, WHITE, true);
      const s0 = m0 + postW;
      const s1 = s0 + slitW;
      framedBar(f, s0, s1, trY - transomH / 2, trY + transomH / 2, -depth, -depth + 0.048, WHITE, false);
      addMuntinGrid(f, s0, s1, trY + transomH / 2, inT, [], 3, depth, 0.028, WHITE);
    }
  }
  f.box(t0 - 0.06, t1 + 0.06, h.y1, h.y1 + 0.065, 0, 0.075, WHITE);
}

/**
 * Tall staircase window with a solid `white` lower panel (`y0 .. yPanelTop`) and an upper multi-pane grid
 * (`cols x rows` panes, `rect/east-north-half-2025.jpg`, `rect/east-south-half-2024.jpg`, `rect/yard-east-2022-01.jpg`).
 */
function glazeStairWindow(
  f: Front,
  h: Hole,
  cols: number,
  rows: number,
  yPanelTop: number | null,
  depth = 0.18,
) {
  const bar = 0.074;
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  glassSheet(f, h, depth);
  outerWindowFrame(f, t0, t1, h.y0, h.y1, bar, -depth, -depth + 0.054, WHITE);

  const inL = t0 + bar;
  const inR = t1 - bar;
  let glassY0 = h.y0 + bar;
  const glassY1 = h.y1 - bar;

  if (yPanelTop !== null && yPanelTop > glassY0 + 0.15) {
    // Solid white panel below bold transom bar
    f.box(inL, inR, glassY0, yPanelTop - 0.045, -depth, -depth + 0.040, WHITE);
    outerWindowFrame(f, inL + 0.06, inR - 0.06, glassY0 + 0.06, yPanelTop - 0.105, 0.055, -depth + 0.040, -depth + 0.060, WHITE);
    f.box(inL, inR, yPanelTop - 0.045, yPanelTop + 0.045, -depth, -depth + 0.052, WHITE);
    glassY0 = yPanelTop + 0.045;
  }

  addMuntinGrid(f, inL, inR, glassY0, glassY1, evenFracs(cols), rows, depth, 0.030, WHITE);
}

/** Recessed double entrance door (`red` or `white` leaves with `1x3` `glass` lights, `copper` handles, `stone` step). */
function buildDoubleDoor(f: Front, door: Hole, leafCol: Col = RED, depth = 0.22) {
  if (far) {
    f.face(outline(door), [], 0.03, leafCol);
    return;
  }
  const bar = 0.075;
  const t0 = door.t - door.w / 2;
  const t1 = door.t + door.w / 2;
  const inL = t0 + bar;
  const inR = t1 - bar;
  const inT = door.y1 - bar;

  // Outer white door frame (5.4 cm deep < 7.5 cm wide)
  f.box(t0, t0 + bar, door.y0, door.y1, -depth, -depth + 0.054, WHITE);
  f.box(t1 - bar, t1, door.y0, door.y1, -depth, -depth + 0.054, WHITE);
  f.box(inL, inR, inT, door.y1, -depth, -depth + 0.054, WHITE);

  // Two glazed window openings cut inside the door leaves so window panes use `glass`
  const lights: Hole[] = [-1, 1].map(s => ({
    t: door.t + s * (door.w * 0.22),
    w: Math.min(0.32, door.w * 0.22),
    y0: door.y0 + 0.56,
    y1: inT - 0.22,
  }));
  f.face(rect(inL, inR, door.y0, inT), lights.map(l => outline(l)), -depth, leafCol);
  for (const l of lights) {
    f.rim(outline(l), -depth - 0.03, -depth, leafCol, true);
    f.face(outline(l), [], -depth - 0.03, GLASS);
    addMuntinGrid(f, l.t - l.w / 2, l.t + l.w / 2, l.y0, l.y1, [], 3, depth + 0.03, 0.026, leafCol);
  }

  f.box(door.t - 0.03, door.t + 0.03, door.y0, inT, -depth, -depth + 0.040, DARK);
  for (const s of [-1, 1]) {
    f.column(door.t + s * 0.08, -depth + 0.05, door.y0 + 0.88, door.y0 + 1.16, 0.016, COPPER, 5);
  }
  f.box(t0 - 0.12, t1 + 0.12, FOOT, door.y0, 0, 0.28, STONE);
}

/** Vertical grey rainwater pipe (`copper`) with wall brackets and optional top collector hopper box. */
function rainwaterPipe(f: Front, t: number, y0: number, y1: number, hopper = true, o = 0.068) {
  const r = 0.045;
  f.column(t, o, y0, y1, r, COPPER, 6);
  const steps = Math.max(2, Math.round((y1 - y0) / 3.3));
  for (let i = 0; i <= steps; i++) {
    const y = y0 + 0.28 + ((y1 - y0 - 0.56) * i) / steps;
    solid(f, t - 0.032, t + 0.032, y - 0.02, y + 0.02, 0, o + r + 0.008, COPPER);
  }
  if (hopper) {
    solid(f, t - 0.14, t + 0.14, y1, y1 + 0.26, 0, o + 0.12, COPPER);
  }
}

/**
 * Reusable long white wooden clerestory window band (`y = 8.96..10.92`) directly under the overhanging
 * white eaves gutter (`y = 10.92..11.24`), with brick dentil band (`y = 8.58..8.72`), white sill ledge
 * (`y = 8.84..8.96`), repeated `2x4` white windows, and proud vertical white posts between them.
 */
function buildWhiteClerestoryBand(
  f: Front,
  wallT0: number,
  wallT1: number,
  winCentres: readonly number[],
  opts: {winW?: number; addTrimAndGutter?: boolean; gutterT0?: number; gutterT1?: number; endBattens?: readonly number[]} = {},
) {
  const {
    winW = bandWindowWidth(winCentres, wallT0, wallT1),
    addTrimAndGutter = true,
    gutterT0 = wallT0,
    gutterT1 = wallT1,
    endBattens = [],
  } = opts;
  const depth = 0.14;
  const holes: Hole[] = winCentres.map(tc => ({t: tc, w: winW, y0: 9.12, y1: 10.74}));

  cutWall(f, rect(wallT0, wallT1, Y_BAND_BOT, Y_BAND_TOP), holes, WHITE, depth);
  for (const h of holes) {
    glazePaneWindow(f, h, 2, 4, {depth, bar: 0.060, frameDepth: 0.044, muntin: 0.030, flat: true});
  }

  // Proud vertical white wooden posts between windows and flanking the outer windows
  const postW = 0.15;
  // The short returns have shallower posts
  const proud = wallT1 - wallT0 < 5 ? 0.05 : 0.08;
  if (winCentres.length > 0) {
    const leftEdge = winCentres[0] - winW / 2 - 0.16;
    if (leftEdge - postW / 2 >= wallT0) {
      framedBar(f, leftEdge - postW / 2, leftEdge + postW / 2, Y_BAND_BOT, Y_BAND_TOP, 0, proud, WHITE, true);
    }
    for (let i = 0; i + 1 < winCentres.length; i++) {
      const mid = (winCentres[i] + winCentres[i + 1]) / 2;
      framedBar(f, mid - postW / 2, mid + postW / 2, Y_BAND_BOT, Y_BAND_TOP, 0, proud, WHITE, true);
    }
    const rightEdge = winCentres[winCentres.length - 1] + winW / 2 + 0.16;
    if (rightEdge + postW / 2 <= wallT1) {
      framedBar(f, rightEdge - postW / 2, rightEdge + postW / 2, Y_BAND_BOT, Y_BAND_TOP, 0, proud, WHITE, true);
    }
  }
  for (const bt of endBattens) {
    framedBar(f, bt - 0.055, bt + 0.055, Y_BAND_BOT, Y_BAND_TOP, 0, 0.06, WHITE, true);
  }

  if (addTrimAndGutter) {
    dentilRow(f, wallT0 + 0.10, wallT1 - 0.10, 8.58, 8.72, 0.66, 0.48, 0.055);
    f.band(wallT0, wallT1, 8.84, 8.98, 0.11, WHITE);
    // Moulded overhanging white eaves soffit and box gutter (`y = 10.92..11.24`, closing `-0.35..+0.34`)
    solid(f, gutterT0 + 0.04, gutterT1 - 0.04, 10.92, 11.05, -WALL_THK, 0.24, WHITE);
    solid(f, gutterT0 + 0.04, gutterT1 - 0.04, 11.05, 11.24, -WALL_THK, 0.34, WHITE);
  }
}

/** Windows fill their bay but for a post and its rebates (`rect/east-north-half-2025.jpg`), and stay 0.12 m off the wall ends. */
function bandWindowWidth(centres: readonly number[], t0: number, t1: number): number {
  const step = Math.min(...centres.slice(1).map((c, i) => c - centres[i]), 1.46);
  const ends = centres.length ? 2 * Math.min(centres[0] - t0, t1 - centres[centres.length - 1]) - 0.24 : step;
  return Math.max(0.5, Math.min(step - 0.32, ends));
}

/** Generate evenly spaced window centres in `[t0..t1]` with margins at both ends. */
function bandWindowCentres(t0: number, t1: number, count: number): number[] {
  const step = (t1 - t0) / count;
  return Array.from({length: count}, (_, i) => +(t0 + (i + 0.5) * step).toFixed(3));
}

/**
 * Sweep a counter-clockwise 2D profile `[o, y]` smoothly along a list of mitered ground stations
 * `(o -> [x, z])` ordered from viewer's left to viewer's right, with closed end caps.
 */
function sweepMiteredProfile(
  b: BuildingTools,
  stations: readonly ((o: number) => P2)[],
  profile: readonly P2[],
  c: Col,
) {
  if (stations.length < 2) return;
  const world = new Front(b, [0, 0], [1, 0]);
  const tris: P3[] = [];

  for (let k = 0; k + 1 < stations.length; k++) {
    const sA = stations[k];
    const sB = stations[k + 1];
    for (let i = 0; i < profile.length; i++) {
      const p0 = profile[i];
      const p1 = profile[(i + 1) % profile.length];
      const A = pt3(sA(p0[0]), p0[1]);
      const B = pt3(sB(p0[0]), p0[1]);
      const C = pt3(sB(p1[0]), p1[1]);
      const D = pt3(sA(p1[0]), p1[1]);
      tris.push(A, B, C, A, C, D);
    }
  }

  const capTris = T.ShapeUtils.triangulateShape(profile.map(p => new T.Vector2(p[0], p[1])), []);
  const sFirst = stations[0];
  const sLast = stations[stations.length - 1];
  for (const [i0, i1, i2] of capTris) {
    const [a0, a1, a2] = [i0, i1, i2].map(idx => pt3(sFirst(profile[idx][0]), profile[idx][1]));
    tris.push(a0, a2, a1);
    const [b0, b1, b2] = [i0, i1, i2].map(idx => pt3(sLast(profile[idx][0]), profile[idx][1]));
    tris.push(b0, b1, b2);
  }
  world.tris(tris, c);
}

/**
 * Shared builder for the two symmetric Amsterdam School west end gables (`u = 0` of `P` and `u = 0` of `PN`,
 * read from `rect/end-south-wing.jpg`, `rect/end-north-wing.jpg`, `photos/end-south-wing.jpg` and
 * `photos/end-north-wing.jpg`): 5-toothed `stone` corbel block at `y = 4.05..4.48`, 5 upright `brick` ribs
 * rising to `y = 16.45` (`stone` cap `16.58`), flanking upright brick strips with `stone` ends, `stone`
 * shoulder caps at `y = 8.70..8.86` and `11.40..11.52`, and two flanking square `white` windows.
 */
function buildWestEndGable(f: Front, winCols: number, winRows: number, withSouthWestCornerStone: boolean) {
  const L = f.len; // 11.00 on South Wing, 11.03 on North Wing
  const mid = L / 2;
  const pierL = mid - 0.85;
  const pierR = mid + 0.85;

  const leftWin = opening(mid - 1.90, mid - 0.92, 9.45, 10.42);
  const rightWin = opening(mid + 0.92, mid + 1.90, 9.45, 10.42);

  // Gable brick ring: shoulders at y = 11.40, rakes slightly above the 42 deg roof tiles, central pier to y = 16.45
  const gableRing: P2[] = [
    [0, FOOT],
    [L, FOOT],
    [L, 11.40],
    [L - 1.05, 11.40],
    [pierR, 15.32],
    [pierR, 16.45],
    [pierL, 16.45],
    [pierL, 15.32],
    [1.05, 11.40],
    [0, 11.40],
  ];
  const footWindow = withSouthWestCornerStone ? undefined : opening(0.62, 2.22, 0.62, 1.92);
  cutWall(f, gableRing, footWindow ? [leftWin, rightWin, footWindow] : [leftWin, rightWin], BRICK, 0.20);
  glazePaneWindow(f, leftWin, winCols, winRows, {depth: 0.20, bar: 0.072, frameDepth: 0.052, sill: true});
  glazePaneWindow(f, rightWin, winCols, winRows, {depth: 0.20, bar: 0.072, frameDepth: 0.052, sill: true});

  // Shoulder and raking gable copings + central rib-pier crown cap
  stoneCoping(f, -0.06, 1.08, 11.40, 11.52, -WALL_THK, 0.07);
  stoneCoping(f, L - 1.08, L + 0.06, 11.40, 11.52, -WALL_THK, 0.07);
  f.prism([[1.05, 11.40], [pierL, 15.32], [pierL, 15.44], [1.05, 11.52]], -WALL_THK, 0.055, STONE);
  f.prism([[pierR, 15.32], [L - 1.05, 11.40], [L - 1.05, 11.52], [pierR, 15.44]], -WALL_THK, 0.055, STONE);
  solid(f, pierL - 0.06, pierR + 0.06, 16.45, 16.58, -0.95, 0.30, STONE);
  // 0.60 m deep backing behind the top finial above the roof ridge (`y = 15.10..16.45`)
  solid(f, pierL, pierR, 15.10, 16.45, -0.90, -WALL_THK, BRICK);

  // Two thin upright flanking brick strips with notched lower stone corbels (`y = 1.72..2.18`) and pointed upper stone caps
  const stripL0 = mid - 2.28;
  const stripL1 = mid - 1.98;
  const stripR0 = mid + 1.98;
  const stripR1 = mid + 2.28;
  for (const [s0, s1] of [
    [stripL0, stripL1],
    [stripR0, stripR1],
  ] as const) {
    f.box(s0 + 0.04, s1 - 0.04, 1.72, 1.88, 0, 0.14, STONE);
    f.box(s0 - 0.02, s1 + 0.02, 1.88, 2.18, 0, 0.19, STONE);
    f.box(s0, s1, 2.18, 9.55, 0, 0.16, BRICK);
    f.prism(
      [
        [s0 - 0.02, 9.55],
        [s1 + 0.02, 9.55],
        [s1 + 0.02, 9.80],
        [(s0 + s1) / 2, 9.98],
        [s0 - 0.02, 9.80],
      ],
      0,
      0.19,
      STONE,
    );
  }

  // Lower shoulder brick dentils and stone caps (`y = 8.70..8.86`) with inner stone lugs
  dentilRow(f, 0.08, stripL0 - 0.30, 8.46, 8.60, 0.34, 0.50, 0.055);
  dentilRow(f, stripR1 + 0.30, L - 0.08, 8.46, 8.60, 0.34, 0.50, 0.055);
  f.box(-0.06, stripL0, 8.70, 8.86, 0, 0.12, STONE);
  f.box(stripL0 - 0.28, stripL0, 8.54, 8.70, 0, 0.11, STONE);
  f.box(stripR1, L + 0.06, 8.70, 8.86, 0, 0.12, STONE);
  f.box(stripR1, stripR1 + 0.28, 8.54, 8.70, 0, 0.11, STONE);

  // Central white stone corbel block (`y = 4.05..4.48`) with 5 projecting teeth and 5 upright brick ribs (`y = 4.48..16.45`)
  f.box(pierL - 0.08, pierR + 0.08, 4.18, 4.48, 0, 0.22, STONE);
  f.box(pierL + 0.06, pierR - 0.06, 4.02, 4.18, 0, 0.16, STONE);
  f.box(pierL, pierR, 4.48, 16.45, 0, 0.13, BRICK);
  for (let i = -2; i <= 2; i++) {
    const rc = mid + i * 0.33;
    f.box(rc - 0.08, rc + 0.08, 3.94, 4.48, 0.16, 0.33, STONE);
    f.box(rc - 0.085, rc + 0.085, 4.48, 16.45, 0.13, 0.26, BRICK);
  }

  // Projecting stone-capped corner plinth ledges (`y <= 2.12`). The wall was cleaned: no grey paint left on the photos of 2024 and 2025
  if (footWindow) {
    // Small white window of `2 x 2x2` panes low in the north gable, let into the ledge (`photos` of July 2025)
    const l = footWindow.t - footWindow.w / 2;
    const r = footWindow.t + footWindow.w / 2;
    f.box(-0.055, l, FOOT, 1.98, 0, 0.14, BRICK);
    f.box(r, stripL0, FOOT, 1.98, 0, 0.14, BRICK);
    f.box(l, r, FOOT, footWindow.y0, 0, 0.14, BRICK);
    f.box(l, r, footWindow.y1, 1.98, 0, 0.14, BRICK);
    glazePaneWindow(f, footWindow, 4, 2, {depth: 0.05, bar: 0.09, frameDepth: 0.052});
  } else {
    f.box(-0.055, stripL0, FOOT, 1.98, 0, 0.14, BRICK);
  }
  f.box(-0.07, stripL0, 1.98, 2.12, 0, 0.18, STONE);
  f.box(stripR1, L + 0.055, FOOT, 1.98, 0, 0.14, BRICK);
  f.box(stripR1, L + 0.07, 1.98, 2.12, 0, 0.18, STONE);
  if (withSouthWestCornerStone) {
    // Small sculptural stone corner block at SW street corner (`photos/south-west-corner.jpg`)
    f.box(L - 0.36, L + 0.06, 2.12, 2.66, 0, 0.18, STONE);
  }
}

/**
 * Sections 1, 2 & 3. South Wing (`P(u, v)`, `u = 0..61.60, v = 1.95..12.95`), low street projection
 * (`u = 22.48..39.22, v = 0..1.95`), west gable, playground elevation, three playground boxes, and east gable link.
 */
function buildSouthWing(b: BuildingTools) {
  // 2. West End Gable (`u = 0, v = 12.95..1.95`, len = 11.00, occupying u = 0..0.35)
  const westGable = new Front(b, P(0, 12.95), P(0, 1.95));
  buildWestEndGable(westGable, 1, 1, true);

  // 3b. East End Gable Link (`u = 61.60, v = 1.95..7.20`, len = 5.25, occupying u = 61.25..61.60)
  const eastLink = new Front(b, P(61.60, 1.95), P(61.60, 7.20));
  const eastLinkRing: P2[] = [
    [0, FOOT],
    [5.25, FOOT],
    [5.25, 15.80],
    [0.95, 12.05],
    [0, 12.05],
  ];
  cutWall(eastLink, eastLinkRing, [], BRICK, 0.16);
  stoneCoping(eastLink, -0.06, 1.00, 12.05, 12.17, -WALL_THK, 0.07);
  eastLink.prism([[0.95, 12.05], [5.25, 15.80], [5.25, 15.92], [0.95, 12.17]], -WALL_THK, 0.055, STONE);
  // Small white rooftop link dormer box seen in `photos/south-east-corner.jpg` (`v = 4.60..5.75, y = 11.60..13.05`)
  solid(eastLink, 2.65, 3.80, 11.30, 12.95, 0, 0.65, WHITE);
  solid(eastLink, 2.60, 3.85, 12.95, 13.08, 0, 0.72, STONE);

  // 1. South Street Front (`v = 1.95, u = 0.35..61.25`, len = 60.90, butt-jointed between west & east gable slabs)
  const street = new Front(b, P(0.35, 1.95), P(61.25, 1.95));
  const tS = (u: number) => u - 0.35;

  const outerUStarts = [1.02, 8.70, 16.38, 40.15, 47.80, 55.28];
  const gfOuterWins: Hole[] = outerUStarts.map(u => opening(tS(u), tS(u + 5.00), 0.80, 3.50));
  const ufOuterWins: Hole[] = outerUStarts.map(u => opening(tS(u), tS(u + 5.00), 4.98, 7.72));
  const midUfWins: Hole[] = [
    opening(tS(24.12), tS(29.56), 5.04, 7.72),
    opening(tS(32.10), tS(37.54), 5.04, 7.72),
  ];

  // Stepped brick ring (`y = 4.60..8.96` behind the `u = 22.48..39.22` low street block so zero hidden lower wall exists)
  const streetRing: P2[] = [
    [0, FOOT],
    [tS(22.48), FOOT],
    [tS(22.48), 4.60],
    [tS(39.22), 4.60],
    [tS(39.22), FOOT],
    [street.len, FOOT],
    [street.len, Y_BAND_BOT],
    [0, Y_BAND_BOT],
  ];
  cutWall(street, streetRing, [...gfOuterWins, ...ufOuterWins, ...midUfWins], BRICK, 0.18);

  for (const h of gfOuterWins) glazeClassroomMultiLight(street, h, 3, {airBricks: false});
  for (const h of ufOuterWins) glazeClassroomMultiLight(street, h, 3, {airBricks: true});
  for (const h of midUfWins) glazeMiddleSplitClassroomWindow(street, h);

  // 42 upper white-band windows: 16 west of u = 22.95 pipe, 11 between pipes, 15 east of u = 38.70 pipe
  const sBandCentres = [
    ...bandWindowCentres(tS(1.40), tS(22.65), 16),
    ...bandWindowCentres(tS(23.25), tS(38.40), 11),
    ...bandWindowCentres(tS(39.00), tS(59.95), 15),
  ];
  buildWhiteClerestoryBand(street, 0, street.len, sBandCentres, {
    gutterT0: -0.35,
    gutterT1: street.len + 0.35,
    endBattens: [tS(0.75), tS(60.55)],
  });

  // Rainwater pipes (`copper`) on South Wing street front
  rainwaterPipe(street, tS(0.50), -0.20, 10.66, true);
  rainwaterPipe(street, tS(22.95), 4.88, 10.66, true);
  rainwaterPipe(street, tS(38.70), 4.88, 10.66, true);
  rainwaterPipe(street, tS(61.00), -0.20, 10.66, true);
  rainwaterPipe(street, tS(22.34), -0.20, 4.48, true);
  rainwaterPipe(street, tS(39.36), -0.20, 4.48, true);

  // 1b. Low Street Projection (`u = 22.48..39.22, v = 0.00..1.95`, len = 16.74, top of coping `y = 4.90`)
  const lowF = new Front(b, P(22.48, 0.00), P(39.22, 0.00));
  const pairStarts = [1.45, 3.35, 6.62, 8.47, 11.69, 13.59];
  const lowUpperWins: Hole[] = pairStarts.map(a => opening(a, +(a + 1.70).toFixed(3), 1.80, 3.56));
  const lowSubWins: Hole[] = pairStarts.map(a => opening(+(a + 0.14).toFixed(3), +(a + 1.56).toFixed(3), 0.68, 1.66));

  cutWall(lowF, rect(0, lowF.len, FOOT, 4.76), [...lowUpperWins, ...lowSubWins], BRICK, 0.20);

  for (let i = 0; i < 6; i++) {
    const up = lowUpperWins[i];
    const lo = lowSubWins[i];
    // Recessed 1x1 basement window + overhanging white-framed 3x3 upper casement (`photos/south-1.jpg`)
    glazePaneWindow(lowF, lo, 1, 1, {depth: 0.20, bar: 0.068, frameDepth: 0.050});
    glazePaneWindow(lowF, up, 3, 3, {depth: 0.14, bar: 0.074, frameDepth: 0.054});
    // Proud white surround & overhanging middle sill ledge (`y = 1.66..1.80, o = 0..0.11`)
    outerWindowFrame(lowF, up.t - up.w / 2 - 0.05, up.t + up.w / 2 + 0.05, up.y0, up.y1 + 0.06, 0.065, 0, 0.062, WHITE);
    lowF.box(up.t - up.w / 2 - 0.08, up.t + up.w / 2 + 0.08, 1.66, 1.80, 0, 0.12, WHITE);
  }
  for (const [p0, p1] of [
    [1.40, 5.10],
    [6.57, 10.17],
    [11.64, 15.34],
  ] as const) {
    lowF.box(p0, p1, 0.56, 0.68, 0, 0.10, STONE);
  }
  dentilRow(lowF, 0.12, lowF.len - 0.12, 4.50, 4.64, 0.34, 0.50, 0.055);
  stoneCoping(lowF, -0.07, lowF.len + 0.07, 4.76, 4.90, -WALL_THK, 0.07);

  const lowW = new Front(b, P(22.48, 1.95), P(22.48, WALL_THK));
  cutWall(lowW, rect(0, lowW.len, FOOT, 4.76), [], BRICK, 0.16);
  dentilRow(lowW, 0.08, lowW.len + 0.25, 4.50, 4.64, 0.34, 0.50, 0.055);
  stoneCoping(lowW, 0, lowW.len - 0.03, 4.76, 4.90, -WALL_THK, 0.07);

  const lowE = new Front(b, P(39.22, WALL_THK), P(39.22, 1.95));
  cutWall(lowE, rect(0, lowE.len, FOOT, 4.76), [], BRICK, 0.16);
  dentilRow(lowE, -0.25, lowE.len - 0.08, 4.50, 4.64, 0.34, 0.50, 0.055);
  stoneCoping(lowE, 0.03, lowE.len, 4.76, 4.90, -WALL_THK, 0.07);

  flatRoofInFrame(b, P, 22.48 + WALL_THK, 39.22 - WALL_THK, WALL_THK, 1.95, 4.44, 4.60);

  // 3. South Wing Playground Front (`v = 12.95, u = 61.60..0.35`, len = 61.25, butt-jointed at u = 0.35 and u = 61.60)
  const yardS = new Front(b, P(61.60, 12.95), P(0.35, 12.95));
  const tY = (u: number) => 61.60 - u;

  const east7Centres = Array.from({length: 7}, (_, k) => +(57.25 - k * 3.72).toFixed(3)); // u = 57.25 .. 34.93
  const west7Centres = Array.from({length: 7}, (_, k) => +(26.27 - k * 3.72).toFixed(3)); // u = 26.27 .. 3.95
  const yardS1F: Hole[] = [...east7Centres, ...west7Centres].map(uc => ({t: tY(uc), w: 2.30, y0: 5.48, y1: 7.38}));
  const midPairU = [31.85, 29.55];
  const yardSMid1F: Hole[] = midPairU.map(uc => ({t: tY(uc), w: 1.30, y0: 5.48, y1: 7.38}));
  const yardSMidMezz: Hole[] = midPairU.map(uc => ({t: tY(uc), w: 1.30, y0: 3.55, y1: 4.65}));

  // Ground-floor windows ONLY on bays clear of the three projecting playground boxes (`u = 33.9..40.4`, `21.4..27.9`, `1.2..5.2`)
  const exposedGfCentres = [...east7Centres.slice(0, 5), ...west7Centres.slice(2, 6)];
  const yardSGF: Hole[] = exposedGfCentres.map(uc => ({t: tY(uc), w: 2.30, y0: 1.45, y1: 3.45}));

  // Stepped brick ring rising above the three playground boxes (`u = 33.9..40.4`, `21.4..27.9`, `1.2..5.2`)
  const yardSRing: P2[] = [
    [0, FOOT],
    [tY(40.40), FOOT],
    [tY(40.40), 3.70],
    [tY(33.90), 3.70],
    [tY(33.90), FOOT],
    [tY(27.90), FOOT],
    [tY(27.90), 3.70],
    [tY(21.40), 3.70],
    [tY(21.40), FOOT],
    [tY(5.20), FOOT],
    [tY(5.20), 3.40],
    [tY(1.20), 3.40],
    [tY(1.20), FOOT],
    [yardS.len, FOOT],
    [yardS.len, Y_BAND_BOT],
    [0, Y_BAND_BOT],
  ];
  const allYardSHoles = [...yardS1F, ...yardSMid1F, ...yardSMidMezz, ...yardSGF];
  cutWall(yardS, yardSRing, allYardSHoles, BRICK, 0.18);

  for (const h of [...yardS1F, ...yardSGF]) glazePaneWindow(yardS, h, 4, 3, {sill: true});
  for (const h of yardSMid1F) glazePaneWindow(yardS, h, 2, 3, {sill: true});
  for (const h of yardSMidMezz) glazePaneWindow(yardS, h, 2, 2, {sill: true});

  buildWhiteClerestoryBand(yardS, 0, yardS.len, bandWindowCentres(0.85, yardS.len - 0.85, 42), {
    gutterT0: 0,
    gutterT1: yardS.len + 0.35,
  });
  rainwaterPipe(yardS, 0.45, -0.20, 10.66, true);
  rainwaterPipe(yardS, tY(40.70), -0.20, 10.66, true);
  rainwaterPipe(yardS, tY(21.10), -0.20, 10.66, true);
  rainwaterPipe(yardS, yardS.len - 0.35, -0.20, 10.66, true);

  // Two 1-storey brick coatroom/entrance boxes on South Wing playground side (`u = 21.4..27.9` and `33.9..40.4, v = 12.95..15.26`)
  for (const [u0, u1, doorOnRight] of [
    [33.90, 40.40, false],
    [21.40, 27.90, true],
  ] as const) {
    const boxN = new Front(b, P(u1, 15.26), P(u0, 15.26)); // len = 6.50, facing playground
    const door = doorOnRight ? opening(4.25, 5.75, 0.02, 2.34) : opening(0.75, 2.25, 0.02, 2.34);
    const smallStarts = doorOnRight ? [0.85, 1.85, 2.85] : [3.05, 4.05, 5.05];
    const smallWins: Hole[] = smallStarts.map(a => opening(a, +(a + 0.66).toFixed(3), 2.12, 2.80));

    cutWall(boxN, rect(0, boxN.len, FOOT, 3.72), [door, ...smallWins], BRICK, 0.18);
    buildDoubleDoor(boxN, door, DARK, 0.18);
    for (const h of smallWins) glazePaneWindow(boxN, h, 1, 1, {depth: 0.16, sill: true});
    stoneCoping(boxN, -0.06, boxN.len + 0.06, 3.72, 3.85, -WALL_THK, 0.07);

    const boxE = new Front(b, P(u1, 12.95), P(u1, 15.26 - WALL_THK));
    cutWall(boxE, rect(0, boxE.len, FOOT, 3.72), [], BRICK, 0.16);
    stoneCoping(boxE, 0, boxE.len - 0.03, 3.72, 3.85, -WALL_THK, 0.07);

    const boxW = new Front(b, P(u0, 15.26 - WALL_THK), P(u0, 12.95));
    cutWall(boxW, rect(0, boxW.len, FOOT, 3.72), [], BRICK, 0.16);
    stoneCoping(boxW, 0.03, boxW.len, 3.72, 3.85, -WALL_THK, 0.07);

    flatRoofInFrame(b, P, u0 + WALL_THK, u1 - WALL_THK, 12.95, 15.26 - WALL_THK, 3.54, 3.70);
  }

  // West-end white glazed vestibule box (`u = 1.20..5.20, v = 12.95..14.55`, far right of `rect/yard-south.jpg`)
  const vestN = new Front(b, P(5.20, 14.55), P(1.20, 14.55));
  const vestWins = [opening(0.35, 1.85, 0.85, 3.00), opening(2.15, 3.65, 0.85, 3.00)];
  cutWall(vestN, rect(0, 4.00, FOOT, 3.32), vestWins, STONE, 0.14);
  for (const h of vestWins) glazePaneWindow(vestN, h, 2, 2, {depth: 0.14});
  stoneCoping(vestN, -0.06, 4.06, 3.32, 3.44, -WALL_THK, 0.06);

  const vestE = new Front(b, P(5.20, 12.95), P(5.20, 14.55 - WALL_THK));
  cutWall(vestE, rect(0, vestE.len, FOOT, 3.32), [], STONE, 0.14);
  stoneCoping(vestE, 0, vestE.len - 0.03, 3.32, 3.44, -WALL_THK, 0.06);

  const vestW = new Front(b, P(1.20, 14.55 - WALL_THK), P(1.20, 12.95));
  cutWall(vestW, rect(0, vestW.len, FOOT, 3.32), [], STONE, 0.14);
  stoneCoping(vestW, 0.03, vestW.len, 3.32, 3.44, -WALL_THK, 0.06);

  flatRoofInFrame(b, P, 1.20 + WALL_THK, 5.20 - WALL_THK, 12.95, 14.55 - WALL_THK, 3.14, 3.30);
}

/**
 * Sections 4, 5 & 6. North Wing (`PN(u, v)`, `u = 0..61.10, v = 0..11.03`), low playground block
 * (`u = 22.40..39.20, v = -1.93..0`), west gable, and "no photo" north garden wall & middle annexes.
 */
function buildNorthWing(b: BuildingTools) {
  // 5. West End Gable (`u = 0` of PN, `v = 11.03..0.00`, len = 11.03, occupying u = 0..0.35; 2x3 panes in square windows)
  const westGableN = new Front(b, PN(0, 11.03), PN(0, 0));
  buildWestEndGable(westGableN, 2, 3, false);

  // 6c. East half-gable north of North Tower ("no photo", `u = 61.10, v = 5.70..11.03`, len = 5.33)
  const eastHalfN = new Front(b, PN(61.10, 5.70), PN(61.10, 11.03));
  const eastHalfNRing: P2[] = [
    [0, FOOT],
    [5.33, FOOT],
    [5.33, 11.35],
    [0, 15.85],
  ];
  cutWall(eastHalfN, eastHalfNRing, [], BRICK, 0.16);
  eastHalfN.prism([[0, 15.85], [5.33, 11.35], [5.33, 11.46], [0, 15.96]], -WALL_THK, 0.05, STONE);

  // 4. North Wing Playground Front (`v = 0.00` of PN, `u = 0.35..61.10`, len = 60.75)
  const yardN = new Front(b, PN(0.35, 0.00), PN(61.10, 0.00));
  const tN = (u: number) => u - 0.35;

  const nOuterUStarts = [1.30, 8.90, 16.50, 40.30, 47.90, 55.35];
  const nGfWins: Hole[] = nOuterUStarts.map(u => opening(tN(u), tN(u + 4.88), 0.80, 3.50));
  const nUfWins: Hole[] = nOuterUStarts.map(u => opening(tN(u), tN(u + 4.88), 4.98, 7.72));
  const nMidUfWins: Hole[] = [
    opening(tN(24.30), tN(29.50), 5.04, 7.72),
    opening(tN(32.30), tN(37.50), 5.04, 7.72),
  ];

  const yardNRing: P2[] = [
    [0, FOOT],
    [tN(22.40), FOOT],
    [tN(22.40), 4.60],
    [tN(39.20), 4.60],
    [tN(39.20), FOOT],
    [yardN.len, FOOT],
    [yardN.len, Y_BAND_BOT],
    [0, Y_BAND_BOT],
  ];
  cutWall(yardN, yardNRing, [...nGfWins, ...nUfWins, ...nMidUfWins], BRICK, 0.18);

  for (const h of nGfWins) glazeClassroomMultiLight(yardN, h, 3);
  for (const h of nUfWins) glazeClassroomMultiLight(yardN, h, 3, {airBricks: true});
  for (const h of nMidUfWins) glazeClassroomMultiLight(yardN, h, 3);

  const nBandCentres = [
    ...bandWindowCentres(tN(1.40), tN(22.60), 16),
    ...bandWindowCentres(tN(23.20), tN(38.50), 11),
    ...bandWindowCentres(tN(39.10), tN(59.90), 15),
  ];
  buildWhiteClerestoryBand(yardN, 0, yardN.len, nBandCentres, {
    gutterT0: -0.35,
    gutterT1: yardN.len,
    endBattens: [tN(0.75), tN(60.45)],
  });

  rainwaterPipe(yardN, tN(0.50), -0.20, 10.66, true);
  rainwaterPipe(yardN, tN(22.90), 4.88, 10.66, true);
  rainwaterPipe(yardN, tN(38.80), 4.88, 10.66, true);
  rainwaterPipe(yardN, tN(60.65), -0.20, 10.66, true);

  // 4b. North Wing Low Playground Projection (`u = 22.40..39.20, v = -1.93..0.00`, len = 16.80)
  const nLow = new Front(b, PN(22.40, -1.93), PN(39.20, -1.93));
  const nLowWinStarts = [1.60, 3.65, 7.65, 9.70, 11.75];
  const nLowWins: Hole[] = nLowWinStarts.map(a => opening(a, +(a + 1.68).toFixed(3), 1.80, 3.55));
  const nLowDoor = opening(14.75, 16.25, 0.02, 2.36);

  cutWall(nLow, rect(0, nLow.len, FOOT, 4.76), [...nLowWins, nLowDoor], BRICK, 0.18);
  for (const h of nLowWins) glazePaneWindow(nLow, h, 2, 3, {sill: true});
  buildDoubleDoor(nLow, nLowDoor, DARK, 0.18);
  dentilRow(nLow, 0.12, nLow.len - 0.12, 4.50, 4.64, 0.34, 0.50, 0.055);
  stoneCoping(nLow, -0.07, nLow.len + 0.07, 4.76, 4.90, -WALL_THK, 0.07);

  const nLowW = new Front(b, PN(22.40, 0.00), PN(22.40, -1.93 + WALL_THK));
  cutWall(nLowW, rect(0, nLowW.len, FOOT, 4.76), [], BRICK, 0.16);
  stoneCoping(nLowW, 0, nLowW.len - 0.03, 4.76, 4.90, -WALL_THK, 0.07);

  const nLowE = new Front(b, PN(39.20, -1.93 + WALL_THK), PN(39.20, 0.00));
  cutWall(nLowE, rect(0, nLowE.len, FOOT, 4.76), [], BRICK, 0.16);
  stoneCoping(nLowE, 0.03, nLowE.len, 4.76, 4.90, -WALL_THK, 0.07);

  flatRoofInFrame(b, PN, 22.40 + WALL_THK, 39.20 - WALL_THK, -1.93 + WALL_THK, 0.00, 4.44, 4.60);

  // 6. North Wing Garden Side ("no photo", `v = 11.03` of PN, `u = 60.75..0.35`, len = 60.40, simplified repeat of South street)
  const gardenN = new Front(b, PN(60.75, 11.03), PN(0.35, 11.03));
  const tG = (u: number) => 60.75 - u;

  const gOuterCentres = [57.70, 50.30, 42.80, 18.80, 11.30, 3.80];
  const gGfWins: Hole[] = gOuterCentres.map(uc => ({t: tG(uc), w: 4.80, y0: 0.80, y1: 3.50}));
  const gUfWins: Hole[] = gOuterCentres.map(uc => ({t: tG(uc), w: 4.80, y0: 4.98, y1: 7.72}));
  // Central 1st-floor window strictly between the two y = 8.50 flanking annexes (`u = 26.0..34.8`, above `y = 4.60` low roof)
  const gMidUfWin: Hole = {t: tG(30.40), w: 4.60, y0: 5.06, y1: 7.72};

  const gardenRing: P2[] = [
    [0, FOOT],
    [tG(39.20), FOOT],
    [tG(39.20), 8.50],
    [tG(34.80), 8.50],
    [tG(34.80), 4.60],
    [tG(26.00), 4.60],
    [tG(26.00), 8.50],
    [tG(22.40), 8.50],
    [tG(22.40), FOOT],
    [gardenN.len, FOOT],
    [gardenN.len, Y_BAND_BOT],
    [0, Y_BAND_BOT],
  ];
  cutWall(gardenN, gardenRing, [...gGfWins, ...gUfWins, gMidUfWin], BRICK, 0.18);

  for (const h of [...gGfWins, ...gUfWins, gMidUfWin]) {
    glazeClassroomMultiLight(gardenN, h, 3, {simpleUpper: true});
  }
  buildWhiteClerestoryBand(gardenN, 0, gardenN.len, bandWindowCentres(0.95, gardenN.len - 0.95, 42), {
    gutterT0: -0.35,
    gutterT1: gardenN.len + 0.35,
  });

  // 6b. North Garden Middle Annexes ("no photo": two `y = 8.50` side blocks `u = 22.4..26.0` & `34.8..39.2, v = 11.03..13.20`,
  // and central `y = 4.60` block `u = 26.0..34.8, v = 11.03..14.80`)
  for (const [u0, u1, isEast] of [
    [34.80, 39.20, true],
    [22.40, 26.00, false],
  ] as const) {
    const hiN = new Front(b, PN(u1, 13.20), PN(u0, 13.20));
    const hiWins: Hole[] = [
      {t: hiN.len / 2, w: 1.50, y0: 1.40, y1: 3.30},
      {t: hiN.len / 2, w: 1.50, y0: 5.20, y1: 7.10},
    ];
    cutWall(hiN, rect(0, hiN.len, FOOT, 8.38), hiWins, BRICK, 0.18);
    for (const h of hiWins) glazePaneWindow(hiN, h, 2, 2, {sill: true});
    stoneCoping(hiN, -0.06, hiN.len + 0.06, 8.38, 8.50, -WALL_THK, 0.06);

    const outerSide = isEast
      ? new Front(b, PN(u1, 11.03), PN(u1, 13.20 - WALL_THK))
      : new Front(b, PN(u0, 13.20 - WALL_THK), PN(u0, 11.03));
    cutWall(outerSide, rect(0, outerSide.len, FOOT, 8.38), [], BRICK, 0.16);
    stoneCoping(outerSide, 0, outerSide.len, 8.38, 8.50, -WALL_THK, 0.06);

    const innerUpper = isEast
      ? new Front(b, PN(u0, 13.20 - WALL_THK), PN(u0, 11.03))
      : new Front(b, PN(u1, 11.03), PN(u1, 13.20 - WALL_THK));
    cutWall(innerUpper, rect(0, innerUpper.len, 4.60, 8.38), [], BRICK, 0.16);
    stoneCoping(innerUpper, 0, innerUpper.len, 8.38, 8.50, -WALL_THK, 0.06);

    flatRoofInFrame(b, PN, u0 + WALL_THK, u1 - WALL_THK, 11.03, 13.20 - WALL_THK, 8.20, 8.36);
  }

  const midGarN = new Front(b, PN(34.80, 14.80), PN(26.00, 14.80)); // len = 8.80
  const midGarWins: Hole[] = [2.40, 6.40].map(tc => ({t: tc, w: 1.80, y0: 1.50, y1: 3.40}));
  cutWall(midGarN, rect(0, midGarN.len, FOOT, 4.48), midGarWins, BRICK, 0.18);
  for (const h of midGarWins) glazePaneWindow(midGarN, h, 2, 2, {sill: true});
  stoneCoping(midGarN, -0.06, midGarN.len + 0.06, 4.48, 4.60, -WALL_THK, 0.06);

  const midGarE = new Front(b, PN(34.80, 13.20), PN(34.80, 14.80 - WALL_THK));
  cutWall(midGarE, rect(0, midGarE.len, FOOT, 4.48), [], BRICK, 0.16);
  stoneCoping(midGarE, 0, midGarE.len - 0.03, 4.48, 4.60, -WALL_THK, 0.06);

  const midGarW = new Front(b, PN(26.00, 14.80 - WALL_THK), PN(26.00, 13.20));
  cutWall(midGarW, rect(0, midGarW.len, FOOT, 4.48), [], BRICK, 0.16);
  stoneCoping(midGarW, 0.03, midGarW.len, 4.48, 4.60, -WALL_THK, 0.06);

  flatRoofInFrame(b, PN, 26.00 + WALL_THK, 34.80 - WALL_THK, 11.03, 14.80 - WALL_THK, 4.30, 4.46);
}

/**
 * Section 7. Curved East Wing on Dongestraat (`E(t, 0)`, `t = 0.60..63.00`) and the two hipped street porch
 * buildings (`t = 2.60..7.90, d = -8.00..0` and `t = 54.00..59.40, d = -7.80..0`).
 */
function buildEastWingStreetAndPorches(b: BuildingTools) {
  // South return wall at `t = 0.60, d = 3.90..0.00` (`photos/south-east-corner.jpg`)
  const southRet = new Front(b, E(0.60, 3.90), E(0.60, 0.00)); // len = 3.90
  const sRetWin = opening(1.50, 2.50, 5.58, 6.42);
  cutWall(southRet, rect(0, 3.55, FOOT, Y_BAND_BOT), [sRetWin], BRICK, 0.18);
  glazePaneWindow(southRet, sRetWin, 2, 2, {sill: true});
  buildWhiteClerestoryBand(southRet, 0, 3.55, [1.05, 2.45], {gutterT0: 0, gutterT1: 3.90});

  // North return wall at `t = 63.00, d = 0.00..4.35` closing into North Tower east face
  const northRet = new Front(b, E(63.00, 0.00), E(63.00, 4.35));
  cutWall(northRet, rect(WALL_THK, northRet.len, FOOT, Y_BAND_BOT), [], BRICK, 0.16);
  buildWhiteClerestoryBand(northRet, WALL_THK, northRet.len, [1.60], {gutterT0: 0, gutterT1: northRet.len});

  // Curved street chords from `t = 0.60` to `t = 63.00`, joints placed cleanly on brick piers between window groups
  const cuts = [0.60, 2.60, 8.00, 12.45, 17.15, 21.30, 25.70, 31.00, 36.35, 41.30, 46.60, 53.80, 59.45, 63.00];
  const bandCounts = [1, 4, 3, 3, 3, 3, 4, 4, 3, 4, 5, 4, 2]; // 43 total `2x3` upper-band windows along `t = 0.60..63.00`

  for (let idx = 0; idx + 1 < cuts.length; idx++) {
    const tA = cuts[idx];
    const tB = cuts[idx + 1];
    const f = new Front(b, E(tA, 0), E(tB, 0));
    const loc = (tVal: number) => ((tVal - tA) / (tB - tA)) * f.len;
    const holes: Hole[] = [];
    let yMin = FOOT;

    if (idx === 0) {
      // t = 0.60..2.60: the single door of number 10 beside the entrance building, and a small window above it
      const door10 = opening(loc(1.10), loc(2.15), 0.04, 2.38);
      const win10 = opening(loc(1.10), loc(2.12), 5.55, 6.45);
      cutWall(f, rect(0, f.len, FOOT, Y_BAND_BOT), [door10, win10], BRICK, 0.22);
      buildDoubleDoor(f, door10, RED, 0.22);
      glazePaneWindow(f, win10, 2, 2, {depth: 0.18, sill: true});
      rainwaterPipe(f, loc(0.72), -0.20, 10.66, true);
      buildWhiteClerestoryBand(f, 0, f.len, bandWindowCentres(0.12, f.len - 0.12, bandCounts[idx]), {addTrimAndGutter: false});
      continue;
    } else if (idx === 1) {
      // t = 2.60..8.00: behind South Porch (eaves 3.10, ridge 5.20); 1st-floor pair only (`y = 5.48..7.08`)
      holes.push(opening(loc(4.15), loc(5.13), 5.48, 7.08), opening(loc(5.43), loc(6.41), 5.48, 7.08));
    } else if (idx === 2) {
      // t = 8.00..12.45: left 2 columns of the 4-window south group (`rect/east-south-half-2024.jpg`)
      for (const tc of [10.47, 11.79]) {
        const w = 0.98;
        holes.push({t: loc(tc), w, y0: 2.98, y1: 4.52}, {t: loc(tc), w, y0: 5.48, y1: 7.08});
      }
      const bsm = {t: loc(11.79), w: 0.94, y0: 0.78, y1: 1.88};
      holes.push(bsm);
    } else if (idx === 3) {
      // t = 12.45..17.15: right 2 columns of the 4-window south group
      for (const tc of [13.11, 14.43]) {
        const w = 0.98;
        holes.push({t: loc(tc), w, y0: 2.98, y1: 4.52}, {t: loc(tc), w, y0: 5.48, y1: 7.08});
      }
      const bsm = {t: loc(13.11), w: 0.94, y0: 0.78, y1: 1.88};
      holes.push(bsm);
    } else if (idx === 4) {
      // t = 17.15..21.30: South Tall Staircase Window with lower white panel + Rainwater Pipe #1 at t = 20.18
      const stairS = opening(loc(17.32), loc(18.98), 2.60, 7.08);
      cutWall(f, rect(0, f.len, FOOT, Y_BAND_BOT), [stairS], BRICK, 0.18);
      glazeStairWindow(f, stairS, 4, 6, 3.85, 0.18);
      f.box(stairS.t - stairS.w / 2 - 0.06, stairS.t + stairS.w / 2 + 0.06, 2.50, 2.60, 0, 0.09, STONE);
      rainwaterPipe(f, loc(20.18), -0.20, 10.66, true);
      buildWhiteClerestoryBand(f, 0, f.len, bandWindowCentres(0.10, f.len - 0.10, bandCounts[idx]), {addTrimAndGutter: false});
      continue;
    } else if (idx === 5) {
      // t = 21.30..25.70: 1st-floor red fire-exit door (`t = 21.54..22.54`) + 2 windows, and 3 ground windows (`rect/east-south-half.jpg`)
      const redExit = opening(loc(21.54), loc(22.54), 4.05, 7.08);
      const pair1F = [23.29, 24.55].map(tc => ({t: loc(tc), w: 0.98, y0: 5.48, y1: 7.08}));
      const rowGF = [22.04, 23.29, 24.55].map(tc => ({t: loc(tc), w: 0.98, y0: 1.65, y1: 3.35}));
      cutWall(f, rect(0, f.len, FOOT, Y_BAND_BOT), [redExit, ...pair1F, ...rowGF], BRICK, 0.18);

      // Red exit leaf (`y = 4.05..6.18`) with white frame, stone threshold sill, and `2x1` glazed fanlight (`6.26..7.08`)
      const dL = redExit.t - redExit.w / 2;
      const dR = redExit.t + redExit.w / 2;
      outerWindowFrame(f, dL, dR, 4.05, 7.08, 0.068, -0.18, -0.128, WHITE);
      f.box(dL + 0.068, dR - 0.068, 4.05, 6.18, -0.18, -0.15, RED);
      f.box(dL + 0.068, dR - 0.068, 6.18, 6.26, -0.18, -0.13, WHITE);
      f.face(rect(dL + 0.068, dR - 0.068, 6.26, 7.012), [], -0.18, GLASS);
      addMuntinGrid(f, dL + 0.068, dR - 0.068, 6.26, 7.012, [0.5], 1, 0.18, 0.028, WHITE);
      f.box(dL - 0.08, dR + 0.08, 3.93, 4.05, 0, 0.18, STONE);

      for (const h of [...pair1F, ...rowGF]) glazePaneWindow(f, h, 2, 3, {sill: true});
      buildWhiteClerestoryBand(f, 0, f.len, bandWindowCentres(0.10, f.len - 0.10, bandCounts[idx]), {addTrimAndGutter: false});
      continue;
    } else if (idx === 6) {
      // t = 25.70..31.00: Group 3 — three `2x3` windows on GF & 1F
      for (const tc of [26.84, 28.14, 29.44]) {
        holes.push({t: loc(tc), w: 0.98, y0: 1.65, y1: 3.35}, {t: loc(tc), w: 0.98, y0: 5.48, y1: 7.08});
      }
    } else if (idx === 7) {
      // t = 31.00..36.35: Group 4 — three `2x3` windows on GF & 1F (`rect/east-north-half-2025.jpg`)
      for (const tc of [32.47, 33.83, 35.19]) {
        holes.push({t: loc(tc), w: 0.98, y0: 1.65, y1: 3.35}, {t: loc(tc), w: 0.98, y0: 5.48, y1: 7.08});
      }
    } else if (idx === 8) {
      // t = 36.35..41.30: Group 5 — three `2x3` windows on GF & 1F
      for (const tc of [37.50, 38.76, 40.02]) {
        holes.push({t: loc(tc), w: 0.96, y0: 1.65, y1: 3.35}, {t: loc(tc), w: 0.96, y0: 5.48, y1: 7.08});
      }
    } else if (idx === 9) {
      // t = 41.30..46.60: Pipe #2 (`t = 41.82`), Main Dongestraat 8 Entrance (`t = 42.95..44.55`), Canopy, Side Window, Tall Stair Window
      const mainDoor = opening(loc(42.95), loc(44.55), 0.04, 2.38);
      const sideWin = opening(loc(45.42), loc(46.22), 1.38, 2.38);
      const stairN = opening(loc(42.95), loc(44.58), 2.62, 7.22);

      cutWall(f, rect(0, f.len, FOOT, Y_BAND_BOT), [mainDoor, sideWin, stairN], BRICK, 0.22);

      buildDoubleDoor(f, mainDoor, RED, 0.22);
      glazePaneWindow(f, sideWin, 2, 2, {depth: 0.18, sill: true});
      glazeStairWindow(f, stairN, 4, 7, 4.02, 0.18);
      // Thin cantilevered entrance canopy (`t = 42.32..45.38, y = 2.46..2.62`, projecting 0.85 m)
      solid(f, loc(42.32), loc(45.38), 2.46, 2.58, 0, 0.85, STONE);
      solid(f, loc(42.30), loc(45.40), 2.58, 2.63, 0, 0.88, WHITE);

      rainwaterPipe(f, loc(41.82), -0.20, 10.66, true);
      buildWhiteClerestoryBand(f, 0, f.len, bandWindowCentres(0.10, f.len - 0.10, bandCounts[idx]), {addTrimAndGutter: false});
      continue;
    } else if (idx === 10) {
      // t = 46.60..53.80: Group 6 — wide 4-light classroom windows on GF (`0.82..3.38`) & 1F (`4.62..7.18`)
      const w4GF = opening(loc(47.02), loc(51.94), 0.82, 3.38);
      const w4UF = opening(loc(47.02), loc(51.94), 4.62, 7.18);
      cutWall(f, rect(0, f.len, FOOT, Y_BAND_BOT), [w4GF, w4UF], BRICK, 0.18);
      glazeClassroomMultiLight(f, w4GF, 4);
      glazeClassroomMultiLight(f, w4UF, 4);
      buildWhiteClerestoryBand(f, 0, f.len, bandWindowCentres(0.10, f.len - 0.10, bandCounts[idx]), {addTrimAndGutter: false});
      continue;
    } else if (idx === 11) {
      // t = 53.80..59.45: behind North Porch (`y <= 5.20`); two 1st-floor `2x3` windows (`photos/north-tower.jpg`)
      holes.push(opening(loc(56.08), loc(57.06), 5.48, 7.08), opening(loc(57.38), loc(58.36), 5.48, 7.08));
    } else if (idx === 12) {
      // t = 59.45..63.00: north of North Porch — red-brown double door + `2x2` upper window + corner pipe (`photos/north-tower.jpg`)
      const neDoor = opening(loc(60.15), loc(61.85), 0.04, 2.38);
      const neWin = opening(loc(60.55), loc(61.55), 5.58, 6.42);
      cutWall(f, rect(0, f.len, FOOT, Y_BAND_BOT), [neDoor, neWin], BRICK, 0.22);
      buildDoubleDoor(f, neDoor, RED, 0.22);
      glazePaneWindow(f, neWin, 2, 2, {depth: 0.18, sill: true});
      rainwaterPipe(f, loc(62.84), -0.20, 10.66, true);
      buildWhiteClerestoryBand(f, 0, f.len, bandWindowCentres(0.12, f.len - 0.35, bandCounts[idx]), {addTrimAndGutter: false});
      continue;
    }

    cutWall(f, rect(0, f.len, yMin, Y_BAND_BOT), holes, BRICK, 0.18);
    for (const h of holes) glazePaneWindow(f, h, 2, 3, {sill: true});
    buildWhiteClerestoryBand(f, 0, f.len, bandWindowCentres(0.12, f.len - 0.12, bandCounts[idx]), {addTrimAndGutter: false});
  }

  // Continuous mitered curved mouldings along `E(t, 0)` (`t = 0.60..63.00`): brick dentil band, white sill ledge, and white eaves gutter
  const streetStations = cuts.map(tVal => (o: number) => E(tVal, -o));
  sweepMiteredProfile(b, streetStations, rect(0, 0.055, 8.60, 8.72), BRICK);
  sweepMiteredProfile(b, streetStations, rect(0, 0.11, 8.84, 8.98), WHITE);
  sweepMiteredProfile(
    b,
    streetStations,
    [
      [-WALL_THK, 10.92],
      [0.24, 10.92],
      [0.24, 11.05],
      [0.34, 11.05],
      [0.34, 11.24],
      [-WALL_THK, 11.24],
    ],
    WHITE,
  );

  // Two Hipped Street Porch Buildings (`photos/north-tower.jpg`, `photos/south-east-corner.jpg`, `aerial-north-up.jpg`)
  buildEastPorchBuilding(b, 2.60, 7.90, -8.00, true); // South Porch, with double doors in its south face
  buildEastPorchBuilding(b, 54.00, 59.40, -7.80, false); // North Porch
}

/**
 * One small hipped-roof porch pavilion in front of the curved East Wing (`E(t0..t1, dOut..0)`):
 * `brick` walls (`y <= 2.05`), `white` blind post-and-panel frieze (`y = 2.05..2.88`),
 * overhanging `white` cornice (`y = 2.88..3.14`), and 3-slope hipped `pink` tile roof (`y = 3.10..5.20`).
 */
function buildEastPorchBuilding(b: BuildingTools, t0: number, t1: number, dOut: number, southDoors: boolean) {
  const eastF = new Front(b, E(t0, dOut), E(t1, dOut)); // facing street (EAST)
  const northF = new Front(b, E(t1, dOut), E(t1, 0)); // facing NORTH
  const southF = new Front(b, E(t0, 0), E(t0, dOut)); // facing SOUTH

  const stylePorchWall = (f: Front, panels: number, yStart = FOOT, door?: Hole) => {
    if (yStart < 2.05) cutWall(f, rect(0, f.len, yStart, 2.05), door ? [door] : [], BRICK, door ? 0.2 : 0.14);
    if (door) buildDoubleDoor(f, door, RED, 0.2);
    if (yStart <= 0 && !door) f.box(0, f.len, FOOT, 0.85, 0, 0.055, BRICK);
    cutWall(f, rect(0, f.len, Math.max(yStart, 2.05), 2.88), [], WHITE, 0.14);
    if (yStart < 2.02) f.band(0, f.len, 2.02, 2.15, 0.09, WHITE);
    for (let i = 0; i <= panels; i++) {
      const tc = 0.12 + ((f.len - 0.24) * i) / panels;
      f.box(tc - 0.07, tc + 0.07, Math.max(yStart, 2.15), 2.88, 0, 0.065, WHITE);
    }
    solid(f, -0.26, f.len + 0.26, 2.88, 3.00, -WALL_THK, 0.22, WHITE);
    solid(f, -0.34, f.len + 0.34, 3.00, 3.14, -WALL_THK, 0.32, WHITE);
  };

  stylePorchWall(eastF, 4, FOOT);
  stylePorchWall(northF, 6, FOOT);
  stylePorchWall(southF, 6, FOOT, southDoors ? opening(0.55, 2.15, 0.04, 2.00) : undefined);

  // 3-slope hipped `pink` tiled roof (`eaves y = 3.12` on top of cornice, horizontal E-W ridge `y = 5.20` meeting main wall)
  const tMid = (t0 + t1) / 2;
  const dHip = dOut + (t1 - t0) / 2;
  const ov = 0.26;
  const se = pt3(E(t0 - ov, dOut - ov), 3.12);
  const ne = pt3(E(t1 + ov, dOut - ov), 3.12);
  const nw = pt3(E(t1 + ov, 0.02), 3.12);
  const sw = pt3(E(t0 - ov, 0.02), 3.12);
  const rOut = pt3(E(tMid, dHip), 5.20);
  const rWall = pt3(E(tMid, 0.02), 5.20);

  roof(b, [se, ne, rOut], PINK);
  roof(b, [ne, nw, rWall, rOut], PINK);
  roof(b, [sw, se, rOut, rWall], PINK);
}

/**
 * Section 8. Curved East Wing, Playground Front (`E(t, d)`, `t = 58.10..3.40`):
 * north flank (`d = 10.30..11.40`), projecting middle block (`t = 41.90..19.40, d = 14.10`), and south flank (`d = 11.20..9.70`).
 */
function buildEastWingPlayground(b: BuildingTools) {
  // 8a. North Flank (`t = 58.10 -> 41.90`, `d` interpolating `10.30 -> 11.40` across 3 chords)
  const nCuts = [58.10, 52.00, 46.20, 41.90];
  const dNAt = (tVal: number) => 10.30 + ((58.10 - tVal) / (58.10 - 41.90)) * (11.40 - 10.30);
  const nBandCounts = [4, 4, 3];

  for (let i = 0; i < 3; i++) {
    const tHi = nCuts[i];
    const tLo = nCuts[i + 1];
    const f = new Front(b, E(tHi, dNAt(tHi)), E(tLo, dNAt(tLo)));
    const loc = (tVal: number) => ((tHi - tVal) / (tHi - tLo)) * f.len;

    if (i < 2) {
      const uc = i === 0 ? 54.90 : 49.00;
      const wGF = {t: loc(uc), w: 4.10, y0: 1.15, y1: 3.55};
      const wUF = {t: loc(uc), w: 4.10, y0: 5.05, y1: 7.55};
      cutWall(f, rect(0, f.len, FOOT, Y_BAND_BOT), [wGF, wUF], BRICK, 0.18);
      glazeClassroomMultiLight(f, wGF, 3);
      glazeClassroomMultiLight(f, wUF, 3);
    } else {
      // Staircase and playground entrance bay (`t = 45.05..43.35`, `rect/yard-east-2022-01.jpg` t_photo = 12..14)
      const door = opening(loc(45.00), loc(43.40), 0.04, 2.34);
      const stair = opening(loc(45.00), loc(43.40), 2.66, 7.62);
      cutWall(f, rect(0, f.len, FOOT, Y_BAND_BOT), [door, stair], BRICK, 0.20);
      buildDoubleDoor(f, door, WHITE, 0.20);
      glazeStairWindow(f, stair, 3, 8, null, 0.18);
      solid(f, loc(45.35), loc(43.05), 2.44, 2.58, 0, 0.72, STONE);
      rainwaterPipe(f, loc(42.30), -0.20, 10.66, true);
    }
    buildWhiteClerestoryBand(f, 0, f.len, bandWindowCentres(0.15, f.len - 0.15, nBandCounts[i]), {addTrimAndGutter: false});
  }

  const nStations = nCuts.map(tVal => (o: number) => E(tVal, dNAt(tVal) + o));
  sweepMiteredProfile(b, nStations, rect(0, 0.055, 8.60, 8.72), BRICK);
  sweepMiteredProfile(b, nStations, rect(0, 0.11, 8.84, 8.98), WHITE);
  sweepMiteredProfile(
    b,
    nStations,
    [
      [-WALL_THK, 10.92],
      [0.24, 10.92],
      [0.24, 11.05],
      [0.34, 11.05],
      [0.34, 11.24],
      [-WALL_THK, 11.24],
    ],
    WHITE,
  );

  // 8b. Middle Projecting Block (`t = 41.90..19.40, d = 14.10`): north return, 3 curved chords, south return
  const midRetN = new Front(b, E(41.90, 11.40), E(41.90, 14.10)); // len = 2.70, facing NORTH
  cutWall(midRetN, rect(0, midRetN.len - WALL_THK, FOOT, Y_BAND_BOT), [], BRICK, 0.16);
  buildWhiteClerestoryBand(midRetN, 0, midRetN.len - WALL_THK, [0.75, 1.85], {gutterT0: 0, gutterT1: midRetN.len + 0.34});

  const mCuts = [41.90, 34.40, 26.90, 19.40];
  const mWinCentres = [37.45, 30.65, 23.85];
  const mBandCounts = [5, 6, 5];

  for (let i = 0; i < 3; i++) {
    const tHi = mCuts[i];
    const tLo = mCuts[i + 1];
    const f = new Front(b, E(tHi, 14.10), E(tLo, 14.10));
    const loc = (tVal: number) => ((tHi - tVal) / (tHi - tLo)) * f.len;
    const wGF = {t: loc(mWinCentres[i]), w: 4.80, y0: 0.95, y1: 3.55};
    const wUF = {t: loc(mWinCentres[i]), w: 4.80, y0: 5.05, y1: 7.72};

    cutWall(f, rect(0, f.len, FOOT, Y_BAND_BOT), [wGF, wUF], BRICK, 0.18);
    glazeClassroomMultiLight(f, wGF, 3);
    glazeClassroomMultiLight(f, wUF, 3, {airBricks: true});
    if (i === 0) rainwaterPipe(f, 0.42, -0.20, 10.66, true);
    if (i === 2) rainwaterPipe(f, f.len - 0.42, -0.20, 10.66, true);
    buildWhiteClerestoryBand(f, 0, f.len, bandWindowCentres(0.18, f.len - 0.18, mBandCounts[i]), {addTrimAndGutter: false});
  }

  const mStations = mCuts.map(tVal => (o: number) => E(tVal, 14.10 + o));
  sweepMiteredProfile(b, mStations, rect(0, 0.055, 8.60, 8.72), BRICK);
  sweepMiteredProfile(b, mStations, rect(0, 0.11, 8.84, 8.98), WHITE);
  sweepMiteredProfile(
    b,
    mStations,
    [
      [-WALL_THK, 10.92],
      [0.24, 10.92],
      [0.24, 11.05],
      [0.34, 11.05],
      [0.34, 11.24],
      [-WALL_THK, 11.24],
    ],
    WHITE,
  );

  const midRetS = new Front(b, E(19.40, 14.10), E(19.40, 11.20)); // len = 2.90, facing SOUTH
  cutWall(midRetS, rect(WALL_THK, midRetS.len, FOOT, Y_BAND_BOT), [], BRICK, 0.16);
  buildWhiteClerestoryBand(midRetS, WALL_THK, midRetS.len, [1.05, 2.15], {gutterT0: -0.34, gutterT1: midRetS.len});

  // 8c. South Flank (`t = 19.40 -> 3.40`, `d` interpolating `11.20 -> 9.70` across 3 chords)
  const sCuts = [19.40, 15.10, 8.60, 3.40];
  const dSAt = (tVal: number) => 11.20 - ((19.40 - tVal) / (19.40 - 3.40)) * (11.20 - 9.70);
  const sBandCounts = [3, 5, 3];

  for (let i = 0; i < 3; i++) {
    const tHi = sCuts[i];
    const tLo = sCuts[i + 1];
    const f = new Front(b, E(tHi, dSAt(tHi)), E(tLo, dSAt(tLo)));
    const loc = (tVal: number) => ((tHi - tVal) / (tHi - tLo)) * f.len;

    if (i === 0) {
      // Staircase and playground entrance bay (`t = 18.25..16.55`)
      const door = opening(loc(18.20), loc(16.60), 0.04, 2.34);
      const stair = opening(loc(18.20), loc(16.60), 2.66, 7.62);
      cutWall(f, rect(0, f.len, FOOT, Y_BAND_BOT), [door, stair], BRICK, 0.20);
      buildDoubleDoor(f, door, WHITE, 0.20);
      glazeStairWindow(f, stair, 3, 8, null, 0.18);
      solid(f, loc(18.55), loc(16.25), 2.44, 2.58, 0, 0.72, STONE);
      rainwaterPipe(f, loc(19.00), -0.20, 10.66, true);
    } else if (i === 1) {
      // 4-column group of `2x3` white windows (`t = 14.0..10.1`, `rect/yard-east-2022-01.jpg`)
      const holes: Hole[] = [];
      for (const tc of [13.85, 12.60, 11.35, 10.10]) {
        holes.push({t: loc(tc), w: 0.94, y0: 2.55, y1: 4.10}, {t: loc(tc), w: 0.94, y0: 5.48, y1: 7.08});
      }
      cutWall(f, rect(0, f.len, FOOT, Y_BAND_BOT), holes, BRICK, 0.18);
      for (const h of holes) glazePaneWindow(f, h, 2, 3, {sill: true});
    } else {
      // Pair of `2x3` white windows near South Tower (`t = 6.95, 5.65`)
      const holes: Hole[] = [];
      for (const tc of [6.95, 5.65]) {
        holes.push({t: loc(tc), w: 0.94, y0: 2.55, y1: 4.10}, {t: loc(tc), w: 0.94, y0: 5.48, y1: 7.08});
      }
      cutWall(f, rect(0, f.len, FOOT, Y_BAND_BOT), holes, BRICK, 0.18);
      for (const h of holes) glazePaneWindow(f, h, 2, 3, {sill: true});
    }
    buildWhiteClerestoryBand(f, 0, f.len, bandWindowCentres(0.15, f.len - 0.15, sBandCounts[i]), {addTrimAndGutter: false});
  }

  const sStations = sCuts.map(tVal => (o: number) => E(tVal, dSAt(tVal) + o));
  sweepMiteredProfile(b, sStations, rect(0, 0.055, 8.60, 8.72), BRICK);
  sweepMiteredProfile(b, sStations, rect(0, 0.11, 8.84, 8.98), WHITE);
  sweepMiteredProfile(
    b,
    sStations,
    [
      [-WALL_THK, 10.92],
      [0.24, 10.92],
      [0.24, 11.05],
      [0.34, 11.05],
      [0.34, 11.24],
      [-WALL_THK, 11.24],
    ],
    WHITE,
  );
}

/**
 * Section 9. South Corner Tower (`P(61.60..67.60, 7.20..13.50)`), engaged SW brick chimney (`y = 23.62`),
 * and the one-storey flat-roofed entrance building (`P(67.60..71.35, 2.35..10.62)`).
 */
function buildSouthTowerAndFoot(b: BuildingTools) {
  // South face (`v = 7.20, u = 61.60..67.60`, len = 6.00; SW chimney occupies `t = 0..1.35`, main bay `t = 1.35..6.00`)
  const towS = new Front(b, P(61.60, 7.20), P(67.60, 7.20));
  const sWins: Hole[] = [
    opening(2.05, 3.05, 1.65, 4.15),
    opening(3.35, 4.35, 1.65, 4.15),
    opening(2.35, 3.02, 8.40, 10.45),
    opening(3.38, 4.05, 8.40, 10.45),
    opening(2.35, 3.02, 13.80, 15.25),
    opening(3.38, 4.05, 13.80, 15.25),
    opening(2.30, 3.02, 18.85, 19.95),
    opening(3.38, 4.10, 18.85, 19.95),
  ];
  const towSRing: P2[] = [
    [1.35, FOOT],
    [6.00, FOOT],
    [6.00, 20.60],
    [0.00, 20.60],
    [0.00, 15.80],
    [1.35, 15.80],
  ];
  cutWall(towS, towSRing, sWins, BRICK, 0.18);
  for (const h of sWins.slice(0, 2)) glazePaneWindow(towS, h, 2, 4, {sill: true});
  for (const h of sWins.slice(2, 4)) glazePaneWindow(towS, h, 1, 4, {sill: true});
  for (const h of sWins.slice(4, 6)) glazePaneWindow(towS, h, 1, 3, {sill: true});
  for (const h of sWins.slice(6, 8)) glazePaneWindow(towS, h, 1, 2, {sill: true});
  // East corner pilaster, horizontal brick cornice step (`y = 17.85..18.00`) and thin stone bar (`photos/south-east-corner.jpg`)
  towS.box(4.85, 6.00, FOOT, 17.85, 0, 0.10, BRICK);
  towS.box(1.35, 6.00, 17.85, 18.00, 0, 0.13, BRICK);
  towS.box(2.75, 3.65, 17.45, 17.57, 0, 0.06, STONE);

  // Engaged SW brick chimney shaft (`u = 61.55..62.95, v = 5.90..7.20`, standing south of the hipped roof to `y = 23.62`)
  solid(towS, -0.05, 1.35, FOOT, 23.50, 0, 1.30, BRICK);
  solid(towS, -0.11, 1.41, 23.50, 23.62, -0.06, 1.36, STONE);

  // East face (`u = 67.60, v = 7.55..13.15`, len = 5.60; exposed above lower foot & East Wing roof)
  const towE = new Front(b, P(67.60, 7.55), P(67.60, 13.15));
  const eTall = opening(1.85, 2.85, 5.30, 7.40);
  const eWins: Hole[] = [
    opening(1.90, 2.62, 16.35, 17.40),
    opening(2.98, 3.70, 16.35, 17.40),
    opening(1.90, 2.62, 18.85, 19.95),
    opening(2.98, 3.70, 18.85, 19.95),
  ];
  cutWall(towE, rect(0, towE.len, FOOT, 20.60), [eTall, ...eWins], BRICK, 0.18);
  glazePaneWindow(towE, eTall, 2, 5, {sill: true});
  for (const h of eWins) glazePaneWindow(towE, h, 1, 2, {sill: true});

  // North face (`v = 13.50, u = 67.60..61.60`, len = 6.00; exposed above East Wing roof `y >= 11.20`, windows `y >= 16.35`)
  const towN = new Front(b, P(67.60, 13.50), P(61.60, 13.50));
  const nWins: Hole[] = [
    opening(2.10, 2.82, 16.35, 17.40),
    opening(3.18, 3.90, 16.35, 17.40),
    opening(2.10, 2.82, 18.85, 19.95),
    opening(3.18, 3.90, 18.85, 19.95),
  ];
  cutWall(towN, rect(0, towN.len, 10.80, 20.60), nWins, BRICK, 0.18);
  for (const h of nWins) glazePaneWindow(towN, h, 1, 2, {sill: true});

  // West playground face (`u = 61.60, v = 13.15..7.55`, len = 5.60; above South Wing roof, with upper white clerestory band)
  const towW = new Front(b, P(61.60, 13.15), P(61.60, 7.55));
  const wLoWins: Hole[] = [opening(1.90, 2.62, 16.35, 17.40), opening(2.98, 3.70, 16.35, 17.40)];
  const wHiWins: Hole[] = [opening(1.50, 2.18, 19.05, 19.95), opening(2.46, 3.14, 19.05, 19.95), opening(3.42, 4.10, 19.05, 19.95)];
  cutWall(towW, rect(0, towW.len, 11.20, 18.95), wLoWins, BRICK, 0.18);
  cutWall(towW, rect(0, towW.len, 18.95, 20.15), wHiWins, WHITE, 0.15);
  cutWall(towW, rect(0, towW.len, 20.15, 20.60), [], BRICK, 0.16);
  towW.band(0, towW.len, 18.85, 18.97, 0.08, WHITE);
  for (const h of wLoWins) glazePaneWindow(towW, h, 1, 2, {sill: true});
  for (const h of wHiWins) glazePaneWindow(towW, h, 1, 2, {depth: 0.15});

  // Thin overhanging white tower eaves gutter (`y = 20.60..20.82`) around all four sides
  solid(towS, -0.22, 6.22, 20.60, 20.82, -6.52, 0.22, WHITE);

  // One-storey entrance building number 12 (its own pand, 0363100012081973: `u = 67.60..71.35, v = 2.35..10.62`), read from the
  // panorama of 15 July 2025 in front of it: brown brick, a flat roof with a white edge, double doors and four small dark shutters.
  const footY = 3.22;
  const footS = new Front(b, P(67.60, 2.35), P(71.35, 2.35));
  cutWall(footS, rect(0, footS.len, FOOT, footY), [], BRICK, 0.16);
  rainwaterPipe(footS, 0.30, -0.20, footY, false);
  const footE = new Front(b, P(71.35, 2.35 + WALL_THK), P(71.35, 10.62));
  const footDoor = opening(5.25, 6.95, 0.04, 2.36);
  cutWall(footE, rect(0, footE.len, FOOT, footY), [footDoor], BRICK, 0.22);
  buildDoubleDoor(footE, footDoor, RED, 0.22);
  for (const t of [0.35, 0.95, 3.35, 3.95]) footE.box(t, t + 0.36, 2.42, 2.88, 0, 0.05, SLATE);
  const footW = new Front(b, P(67.60, 7.15), P(67.60, 2.35 + WALL_THK));
  cutWall(footW, rect(0, footW.len, FOOT, footY), [], BRICK, 0.16);
  solid(footS, -0.18, footS.len + 0.22, footY, footY + 0.23, -8.27, 0.22, WHITE);
}

/**
 * Section 10. North Corner Tower (`PN(61.10..67.50, -1.00..5.70)`):
 * `brick` shaft to `y = 20.80`, upper `white` clerestory band on west & south faces, paired `1x2` windows,
 * narrow `1x4` east stair window (`photos/north-tower.jpg`), and `white` eaves gutter.
 */
function buildNorthTower(b: BuildingTools) {
  // East face (`u = 67.50, v = -1.00..5.70`, len = 6.70; `photos/north-tower.jpg`)
  const nTowE = new Front(b, PN(67.50, -1.00), PN(67.50, 5.70));
  const eStair = opening(4.85, 5.55, 7.10, 9.60); // v = 3.85..4.55, clear north of East Wing roof
  const ePairs: Hole[] = [
    opening(2.45, 3.17, 16.20, 17.35),
    opening(3.53, 4.25, 16.20, 17.35),
    opening(2.45, 3.17, 18.85, 19.95),
    opening(3.53, 4.25, 18.85, 19.95),
  ];
  cutWall(nTowE, rect(0, nTowE.len, FOOT, 20.60), [eStair, ...ePairs], BRICK, 0.18);
  glazePaneWindow(nTowE, eStair, 1, 4, {sill: true});
  for (const h of ePairs) glazePaneWindow(nTowE, h, 1, 2, {sill: true});

  // North face ("no photo", `v = 5.70, u = 67.15..61.45`, len = 5.70)
  const nTowN = new Front(b, PN(67.15, 5.70), PN(61.45, 5.70));
  const nPairs: Hole[] = [
    opening(1.95, 2.67, 16.35, 17.40),
    opening(3.03, 3.75, 16.35, 17.40),
    opening(1.95, 2.67, 18.85, 19.95),
    opening(3.03, 3.75, 18.85, 19.95),
  ];
  cutWall(nTowN, rect(0, nTowN.len, FOOT, 20.60), nPairs, BRICK, 0.18);
  for (const h of nPairs) glazePaneWindow(nTowN, h, 1, 2, {sill: true});

  // West playground face (`u = 61.10, v = 5.70..-1.00`, len = 6.70; `photos/yard-1.jpg`, `photos/yard-4.jpg`)
  const nTowW = new Front(b, PN(61.10, 5.70), PN(61.10, -1.00));
  const wLo: Hole[] = [opening(2.45, 3.17, 16.35, 17.40), opening(3.53, 4.25, 16.35, 17.40)];
  const wHi: Hole[] = [opening(2.45, 3.17, 19.15, 20.05), opening(3.53, 4.25, 19.15, 20.05)];
  cutWall(nTowW, rect(0, nTowW.len, 11.00, 19.05), wLo, BRICK, 0.18);
  cutWall(nTowW, rect(0, nTowW.len, 19.05, 20.15), wHi, WHITE, 0.15);
  cutWall(nTowW, rect(0, nTowW.len, 20.15, 20.60), [], BRICK, 0.16);
  nTowW.band(0, nTowW.len, 18.95, 19.07, 0.08, WHITE);
  for (const h of wLo) glazePaneWindow(nTowW, h, 1, 2, {sill: true});
  for (const h of wHi) glazePaneWindow(nTowW, h, 1, 2, {depth: 0.15});

  // South face (`v = -1.00, u = 61.45..67.15`, len = 5.70; above East Wing roof, with matching upper white band)
  const nTowS = new Front(b, PN(61.45, -1.00), PN(67.15, -1.00));
  const sLo: Hole[] = [opening(1.95, 2.67, 16.35, 17.40), opening(3.03, 3.75, 16.35, 17.40)];
  cutWall(nTowS, rect(0, nTowS.len, 10.80, 19.05), sLo, BRICK, 0.18);
  cutWall(nTowS, rect(0, nTowS.len, 19.05, 20.15), [], WHITE, 0.15);
  cutWall(nTowS, rect(0, nTowS.len, 20.15, 20.60), [], BRICK, 0.16);
  nTowS.band(0, nTowS.len, 18.95, 19.07, 0.08, WHITE);
  for (const h of sLo) glazePaneWindow(nTowS, h, 1, 2, {sill: true});

  // Thin overhanging white tower eaves gutter (`y = 20.60..20.82`)
  solid(nTowE, -0.22, nTowE.len + 0.22, 20.60, 20.82, -6.62, 0.22, WHITE);
}

/**
 * Section 11. All `pink` orange-red tiled pitched/hipped roofs and the East Wing `y = 16.00` `slate` flat
 * middle crown with three `white`-curbed `glass` skylights (`aerial-north-up.jpg`, `FACTS.md`).
 */
function buildWingAndTowerRoofs(b: BuildingTools) {
  // 1. South Wing pitched tiled roof (`u = 0.20..61.60`, ridge `v = 7.45` at `y = 15.95`, eaves `y = 11.20`)
  roof(
    b,
    [pt3(P(0.20, 1.77), Y_EAVE), pt3(P(61.60, 1.77), Y_EAVE), pt3(P(61.60, 7.45), 15.95), pt3(P(0.20, 7.45), 15.95)],
    PINK,
  );
  roof(
    b,
    [pt3(P(61.60, 13.13), Y_EAVE), pt3(P(0.20, 13.13), Y_EAVE), pt3(P(0.20, 7.45), 15.95), pt3(P(61.60, 7.45), 15.95)],
    PINK,
  );

  // 2. North Wing pitched tiled roof (`u = 0.20..61.10`, ridge `v = 5.515` at `y = 16.00`, eaves `y = 11.20`)
  roof(
    b,
    [pt3(PN(0.20, -0.18), Y_EAVE), pt3(PN(61.10, -0.18), Y_EAVE), pt3(PN(61.10, 5.515), 16.00), pt3(PN(0.20, 5.515), 16.00)],
    PINK,
  );
  roof(
    b,
    [pt3(PN(61.10, 11.21), Y_EAVE), pt3(PN(0.20, 11.21), Y_EAVE), pt3(PN(0.20, 5.515), 16.00), pt3(PN(61.10, 5.515), 16.00)],
    PINK,
  );

  // 3. Curved East Wing street-side roof + south & north hipped ends (`t = 0.42..63.18`, `d = -0.18 -> 5.20`, `y = 11.20 -> 16.00`)
  const dEaveOut = -0.18;
  const dRidge = 5.20;
  const yRidgeE = 16.00;

  // South hip (`t = 0.42..4.60`) and street triangle
  roof(b, [pt3(E(0.42, 4.10), Y_EAVE), pt3(E(0.42, dEaveOut), Y_EAVE), pt3(E(4.60, dRidge), yRidgeE)], PINK);
  roof(b, [pt3(E(0.42, dEaveOut), Y_EAVE), pt3(E(4.60, dEaveOut), Y_EAVE), pt3(E(4.60, dRidge), yRidgeE)], PINK);

  const eRoofCuts = [4.60, 8.00, 12.45, 17.15, 19.40, 23.20, 26.90, 30.65, 34.40, 38.10, 41.90, 46.20, 52.00, 58.60];
  for (let i = 0; i + 1 < eRoofCuts.length; i++) {
    const t0 = eRoofCuts[i];
    const t1 = eRoofCuts[i + 1];
    roof(
      b,
      [pt3(E(t0, dEaveOut), Y_EAVE), pt3(E(t1, dEaveOut), Y_EAVE), pt3(E(t1, dRidge), yRidgeE), pt3(E(t0, dRidge), yRidgeE)],
      PINK,
    );
  }

  // North hip (`t = 58.60..63.18`) and street triangle
  roof(b, [pt3(E(58.60, dEaveOut), Y_EAVE), pt3(E(63.18, dEaveOut), Y_EAVE), pt3(E(58.60, dRidge), yRidgeE)], PINK);
  roof(b, [pt3(E(63.18, dEaveOut), Y_EAVE), pt3(E(63.18, 4.55), Y_EAVE), pt3(E(58.60, dRidge), yRidgeE)], PINK);

  // 4. Curved East Wing playground-side flank slopes
  // South flank (`t = 3.40..19.40`)
  const dSEave = (tVal: number) => 11.38 - ((19.40 - tVal) / (19.40 - 3.40)) * (11.38 - 9.88);
  roof(b, [pt3(E(4.60, dSEave(4.60)), Y_EAVE), pt3(E(3.40, dSEave(3.40)), Y_EAVE), pt3(E(4.60, dRidge), yRidgeE)], PINK);
  for (const [tHi, tLo] of [
    [19.40, 15.10],
    [15.10, 8.60],
    [8.60, 4.60],
  ] as const) {
    roof(
      b,
      [pt3(E(tHi, dSEave(tHi)), Y_EAVE), pt3(E(tLo, dSEave(tLo)), Y_EAVE), pt3(E(tLo, dRidge), yRidgeE), pt3(E(tHi, dRidge), yRidgeE)],
      PINK,
    );
  }

  // North flank (`t = 58.60..41.90`)
  const dNEave = (tVal: number) => 10.48 + ((58.10 - tVal) / (58.10 - 41.90)) * (11.58 - 10.48);
  for (const [tHi, tLo] of [
    [58.60, 52.00],
    [52.00, 46.20],
    [46.20, 41.90],
  ] as const) {
    roof(
      b,
      [pt3(E(tHi, dNEave(tHi)), Y_EAVE), pt3(E(tLo, dNEave(tLo)), Y_EAVE), pt3(E(tLo, dRidge), yRidgeE), pt3(E(tHi, dRidge), yRidgeE)],
      PINK,
    );
  }

  // 5. Middle Playground Block (`t = 19.40..41.90, d = 5.20..14.28`): south hip, west slope, north hip, and flat `slate` crown
  const dMidEave = 14.28;
  const dFlatW = 9.00;
  // South hip (`t = 19.22..23.20`) sharing exact valley `[E(19.40, 11.38)@11.20 -> E(19.40, 5.20)@16.00]`
  roof(
    b,
    [pt3(E(19.22, 11.38), Y_EAVE), pt3(E(19.22, dMidEave), Y_EAVE), pt3(E(23.20, dFlatW), yRidgeE), pt3(E(19.40, dRidge), yRidgeE)],
    PINK,
  );
  // North hip (`t = 38.10..42.08`) sharing exact valley `[E(41.90, 11.58)@11.20 -> E(41.90, 5.20)@16.00]`
  roof(
    b,
    [pt3(E(42.08, dMidEave), Y_EAVE), pt3(E(42.08, 11.58), Y_EAVE), pt3(E(41.90, dRidge), yRidgeE), pt3(E(38.10, dFlatW), yRidgeE)],
    PINK,
  );
  // West playground slope (`t = 19.22..42.08` at eaves `d = 14.28`, tapering to `t = 23.20..38.10` at crown `d = 9.00`)
  const westPairs: [number, number, number, number][] = [
    [42.08, 34.40, 38.10, 34.40],
    [34.40, 26.90, 34.40, 26.90],
    [26.90, 19.22, 26.90, 23.20],
  ];
  for (const [eHi, eLo, cHi, cLo] of westPairs) {
    roof(
      b,
      [pt3(E(eHi, dMidEave), Y_EAVE), pt3(E(eLo, dMidEave), Y_EAVE), pt3(E(cLo, dFlatW), yRidgeE), pt3(E(cHi, dFlatW), yRidgeE)],
      PINK,
    );
  }

  // Closed `slate` flat top crown (`y = 15.86..16.00`, `d = 5.20..9.00`) + 3 white-curbed skylights (`aerial-north-up.jpg`)
  const flatSegs: [number, number, number, number][] = [
    [19.40, 26.90, 23.20, 26.90],
    [26.90, 34.40, 26.90, 34.40],
    [34.40, 41.90, 34.40, 38.10],
  ];
  const world = new Front(b, [0, 0], [1, 0]);
  for (const [r0, r1, w0, w1] of flatSegs) {
    const p0 = E(r0, dRidge + 0.05);
    const p1 = E(r1, dRidge + 0.05);
    const p2 = E(w1, dFlatW - 0.05);
    const p3 = E(w0, dFlatW - 0.05);
    roof(b, [pt3(p0, yRidgeE), pt3(p1, yRidgeE), pt3(p2, yRidgeE), pt3(p3, yRidgeE)], SLATE);
    const ring = [p0, p1, p2, p3];
    for (let k = 0; k < 4; k++) {
      const a = ring[k];
      const d = ring[(k + 1) % 4];
      world.quad(pt3(a, 15.84), pt3(d, 15.84), pt3(d, yRidgeE), pt3(a, yRidgeE), SLATE);
    }
  }
  for (const tSky of [24.80, 30.65, 36.50]) {
    const skyF = new Front(b, E(tSky - 0.55, 7.65), E(tSky + 0.55, 7.65));
    solid(skyF, 0, skyF.len, yRidgeE, yRidgeE + 0.16, -1.10, 0, WHITE);
    solid(skyF, 0.10, skyF.len - 0.10, yRidgeE + 0.16, yRidgeE + 0.21, -1.00, -0.10, GLASS);
  }

  // 6. Hipped `pink` tiled roofs on South Tower (`P(61.35..67.85, 6.95..13.75)`) and North Tower (`PN(60.85..67.75, -1.25..5.95)`)
  buildHippedTowerRoof(b, P, 61.35, 67.85, 6.95, 13.75, 20.80, 23.50);
  buildHippedTowerRoof(b, PN, 60.85, 67.75, -1.25, 5.95, 20.80, 23.50);
}

/** Four-slope hipped `pink` tiled roof over `[u0..u1] x [v0..v1]` from `yEave` to `yPeak`. */
function buildHippedTowerRoof(
  b: BuildingTools,
  F: (u: number, v: number) => P2,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  yEave: number,
  yPeak: number,
) {
  const du = u1 - u0;
  const dv = v1 - v0;
  const c0 = pt3(F(u0, v0), yEave);
  const c1 = pt3(F(u1, v0), yEave);
  const c2 = pt3(F(u1, v1), yEave);
  const c3 = pt3(F(u0, v1), yEave);

  if (dv >= du) {
    const um = (u0 + u1) / 2;
    const half = (dv - du) / 2 + 0.15;
    const vm = (v0 + v1) / 2;
    const r0 = pt3(F(um, vm - half), yPeak);
    const r1 = pt3(F(um, vm + half), yPeak);
    roof(b, [c0, c1, r0], PINK);
    roof(b, [c1, c2, r1, r0], PINK);
    roof(b, [c2, c3, r1], PINK);
    roof(b, [c3, c0, r0, r1], PINK);
  } else {
    const vm = (v0 + v1) / 2;
    const half = (du - dv) / 2 + 0.15;
    const um = (u0 + u1) / 2;
    const r0 = pt3(F(um - half, vm), yPeak);
    const r1 = pt3(F(um + half, vm), yPeak);
    roof(b, [c0, c1, r1, r0], PINK);
    roof(b, [c1, c2, r1], PINK);
    roof(b, [c2, c3, r0, r1], PINK);
    roof(b, [c3, c0, r0], PINK);
  }
}
