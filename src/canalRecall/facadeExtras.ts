// Facade extras: the small 3D parts that make an Amsterdam street read as Amsterdam.
//
// The textured cells give every house windows and doors; what they cannot give is depth:
// the hoist beam under a canal gable, the stoop up to a raised front door, flower boxes,
// Juliet balconies, a postwar block's balcony slabs, bikes against the wall, a roof
// terrace. Each extra is a named component with the facade styles it belongs to, a
// probability and a builder that places a few flat-coloured boxes on one wall (or one
// roof), aligned to that wall's own bay layout. Choices hash the building id and the wall,
// so a house keeps its extras between sessions; a per-wall and per-building box budget
// keeps the triangle count bounded (see `EXTRA_BUDGET`).

import { stoopsOn } from './canalStoops.js';
import type { FacadeStyle } from './genericFacades.js';
import type { WallLayout } from './facadeLayout.js';
import { ExtraSink, chanceFor, hash01, type ExtraContext, type FlatTri, type RoofComponent, type RoofContext, type WallComponent } from './facadeExtraCore.js';
import { crownOverShopBoard, shopBoardCapTop, shopCorniceRuleOn } from './shopCornice.js';
import { shopSignClearFloor, shopVerticalFloor } from './shopVerticals.js';
import { continuousShopCanopy } from './shopCanopies.js';
import { genericStoopPlan, specStoopExtra } from './stoopExtra.js';
import { doorStep, raisedDoor, raisedDoorDesigned, raisedDoorSpan, RAISED_DOOR_DESIGN, stoopDoorOn } from './stoopDoorStep.js';
import { anchorXs, dressFitOn, groundShutters } from './wallDressFit.js';
import { fitProjectionFor, projectionProbe } from './projectionWindowFit.js';
import { POSTWAR_COMPONENTS, POSTWAR_COMPONENT_IDS } from './postwarKit/components.js';
import { postwarKitEnabled } from './postwarKit/flag.js';
import { DOOR_FOOT, doorFeet } from './doorFoot.js';
import { POSTWAR_FRONT_COMPONENTS, POSTWAR_FRONT_REPLACES, postwarFrontsOn } from './postwarKit/fronts.js';
import { ORNAMENT_COMPONENTS, paleMasonryAccents, raisedPilasterEntrance, raisedPlainEntrance, canalSideEntrance, isStreetWall, openingsOf, doorSpans, rowWindowsOf, windowSpans, ironBalconyPlaces, fitBandToSpandrel, type Span } from './facadeOrnaments.js';
import { extrasGridOn } from './shopFixFlags.js';
import { noHouseFlagDiceOn } from './shopProps/flags.js';
import { DOOR_HEAD_CLEAR_M, doorHeadFitOn, flowerFitOn, garageFitOn } from './feedbackLateFlags.js';
import { computeWarehouseOpenings } from './warehouseBayLayout.js';

export { ExtraSink, hash01, chanceFor } from './facadeExtraCore.js';
export type { V3, FlatTri, WallFrame, ExtraContext, RoofContext, WallComponent, RoofComponent, Chance } from './facadeExtraCore.js';
export { ORNAMENT_COMPONENTS } from './facadeOrnaments.js';

/** A railing's bar and a balcony door's frame, m. The city drops a part narrower than two pixels bit by bit and wholly at
 *  one (look/thinFade.ts): the 2 cm bars this had were dotted from 7 m and gone at 14 m on a 900 px screen, so every balcony on a new street
 *  was a bare shelf with a dashed line over it (random ride 8, Zwanebloemlaan, 2026-12-22). 4 cm, and the extras' own limits, hold to 28 m. */
const BAR = .04;

/** A compact balcony assembly repeats on one real opening axis, never an alternating wall fraction. */
export function openBalconyStack(c: ExtraContext, s: ExtraSink, depth = .85): void {
  if (!c.layout.storeys || c.recipe?.facadeAssembly && c.assemblyOwner === false) return;
  const joint = c.recipe?.facadeAssembly === 'stacked-open-balcony';
  const historic = c.recipe?.facadeAssembly === 'stacked-iron-balcony';
  let candidates = windowSpans(c, 0).filter(w => w.x - Math.max(.6, w.hw + .08) >= .04 && w.x + Math.max(.6, w.hw + .08) <= c.f.len - .04);
  if (!candidates.length) return;
  let preferred = c.f.len / 2;
  if (joint) {
    const widest = Math.max(...candidates.map(w => w.hw)), narrowest = Math.min(...candidates.map(w => w.hw));
    if (widest > narrowest * 1.05) {
      // A joint facade's wider access leaf carries the stack; narrow side windows do not.
      candidates = candidates.filter(w => Math.abs(w.hw - widest) < .001);
    } else {
      const row = openingsOf(c), axis = row.upper.axes.reduce((best, value) => Math.abs(value - row.door.axis) < Math.abs(best - row.door.axis) ? value : best, row.upper.axes[0]);
      const u = (w: { x: number }) => (w.x - (c.layout.gridStartM ?? 0)) / c.layout.bayWidthM;
      candidates = candidates.filter(w => Math.abs(u(w) - Math.floor(u(w)) - axis) < .001);
    }
    if (!candidates.length) return;
    const bayOf = (w: { x: number }) => Math.floor((w.x - (c.layout.gridStartM ?? 0)) / c.layout.bayWidthM);
    const doorBay = c.layout.doorBays.find(i => candidates.some(w => bayOf(w) === i));
    if (doorBay !== undefined) {
      candidates = candidates.filter(w => bayOf(w) === doorBay);
      preferred = (c.layout.gridStartM ?? 0) + (doorBay + openingsOf(c).door.axis) * c.layout.bayWidthM;
    }
  }
  // Generic balconies retain centre selection; joint access stacks follow the entrance module.
  candidates.sort((a, b) => Math.abs(a.x - preferred) - Math.abs(b.x - preferred) || a.x - b.x);
  const target = candidates[0];
  const width = Math.min(2.6, c.layout.bayWidthM * .9, Math.max(1.2, target.hw * 2 + .16));
  const a0 = target.x - width / 2, a1 = target.x + width / 2;
  depth = Math.max(.4, Math.min(1.2, depth));
  const divided = historic || c.recipe?.sash === 'paired-transom';
  const railHex = joint ? c.recipe?.frameHex ?? WHITE : IRON;
  const sideBands = joint && a0 >= .11 && a1 <= c.f.len - .11;
  const levels = Math.min(historic ? 3 : 8, c.layout.storeys, Math.floor((s.room() - (sideBands ? 8 : 0)) / (divided ? 56 : 52)));
  if (levels < 1) return;
  if (sideBands) {
    const bottom = c.base + c.layout.groundM, top = c.top - .04;
    // Narrow continuous structural sides connect the separate floors into one vertical bay.
    for (const x of [a0 - .055, a1 + .055]) s.strip(c.f, x - .045, x + .045, .035, bottom, top, railHex, .02);
  }
  for (let k = 0; k < levels; k++) {
    const opening = windowSpans(c, k).find(w => Math.abs(w.x - target.x) < .001);
    if (!opening) continue;
    const deck = storeyZ(c, k) + .04, rail = deck + .9;
    if (deck < c.base + c.layout.groundM || rail + .04 > c.top) continue;
    s.begin();
    s.box(c.f, a0, a1, 0, depth, deck - .08, deck, CONCRETE, true);
    // Continue the selected pane down to the floor as a balcony access leaf. The original
    // lower frame becomes its transom; the upper pane/head stay in their surveyed cell.
    const glass = Math.min(opening.z0 + .008, opening.z1 - .04);
    if (glass > deck + .05) {
      const l = opening.x - opening.hw, right = opening.x + opening.hw, frame = c.recipe?.frameHex ?? WHITE;
      // Flat faces, two triangles each: a ledge 1 cm deep on a pane shows nobody anything, and what it cost buys the side bars.
      const flat = (from: number, to: number, out: number, z0: number, hex: string) => s.slope(c.f, from, to, out, out, glass, z0, hex);
      // Only a stated frame gets its two sides: unstated they were white beside the window's own blue, grey or green one.
      const sides = c.recipe?.frameHex ? BAR / 2 : 0;
      flat(l + sides, right - sides, .012, deck + .035, GLASS);
      if (sides) for (const x of [l, right]) flat(x - sides, x + sides, .018, deck + .025, frame);
      if (divided) flat(opening.x - BAR / 2, opening.x + BAR / 2, .02, deck + .035, frame);
    }
    s.strip(c.f, a0, a1, depth - .02, rail - .02, rail + .04, railHex, .04);
    for (let i = 0; i < 8; i++) {
      const x = a0 + BAR / 2 + (a1 - a0 - BAR) * i / 7;
      // A front-facing flat bar needs two triangles; eight bars cost the old four solids.
      s.slope(c.f, x - BAR / 2, x + BAR / 2, depth - .02, depth - .02, rail + .02, deck, railHex);
    }
    for (const [x, sign] of [[a0, -1], [a1, 1]] as const) {
      const side = { x0: c.f.x0 + c.f.ux * x, y0: c.f.y0 + c.f.uy * x, ux: c.f.nx, uy: c.f.ny, nx: c.f.ux * sign, ny: c.f.uy * sign, len: depth };
      s.strip(side, .02, depth - .02, .02, rail - .02, rail + .04, railHex, .04);
      for (const t of [1 / 3, 2 / 3]) s.slope(side, depth * t - BAR / 2, depth * t + BAR / 2, .02, .02, rail + .02, deck, railHex);
    }
    s.commit();
  }
}

// --- Palettes -------------------------------------------------------------------
const STONE = '#cfc6b4', IRON = '#26282b', WOOD = '#5a4030', WHITE = '#efece4', GREEN = '#3f7a3a', DARKGREEN = '#2c4f33', CONCRETE = '#b9b5ac', GLASS = '#5d6f7c';
/** A box's blossoms and the one between them. No magenta: as one flat slab it read as a missing texture (Eggertstraat and
 *  Weteringschans, 2026-12-22). */
const FLOWERS = [['#e05a86', '#f7d3de'], ['#f0bd3c', '#fff1c4'], ['#f7f4ec', '#e8b04a'], ['#8f74c2', '#ddd2ee'], ['#f0804f', '#fbe0b8'], ['#d9503c', '#f6c9c0']] as const;
const SHUTTERS = ['#2c4f33', '#1f3550', '#7a1f2b', '#2a2a2a', '#3f6f5a'];
const pickOf = <T>(list: readonly T[], r: number) => list[Math.floor(r * list.length) % list.length];

// --- Wall helpers -----------------------------------------------------------------
const bayCentre = (l: WallLayout, i: number) => (l.gridStartM ?? 0) + (i + 0.5) * l.bayWidthM;
/** Window centres across the bays: the painted windows of this building's first upper storey. */
/** One French balcony: a stone sill slab, two rails and its bars. */
function julietAt(c: ExtraContext, s: ExtraSink, x: number, hw: number, z: number, bars: readonly number[]): void {
  s.box(c.f, x - hw, x + hw, 0, 0.35, z, z + 0.06, STONE, true);
  s.strip(c.f, x - hw, x + hw, 0.34, z + 0.88, z + 0.94, IRON, 0.04); s.strip(c.f, x - hw, x + hw, 0.34, z + 0.14, z + 0.18, IRON, 0.03);
  for (const dx of bars) s.strip(c.f, x + dx - 0.02, x + dx + 0.02, 0.34, z + 0.06, z + 0.9, IRON, 0.03);
  // The sides back to the wall (David, 2026-12-27: "the balconies/grates are 100% flat?").
  s.railSides(c.f, x - hw, x + hw, 0.34, z + 0.06, z + 0.94, IRON);
}
function windowXs(c: ExtraContext): number[] {
  const xs = windowSpans(c, 0).map(w => w.x);
  return xs.length || c.glassCells ? xs : Array.from({ length: c.layout.bays }, (_, i) => bayCentre(c.layout, i));
}
/**
 * Where a generated brick balcony hangs: before the upper window nearest the wall's middle, as wide as that window and a hand
 * either side, on the first two upper storeys. None on a wall with no window to step out of or no brick left beside the
 * parapet, and none straight over a shop. It used to hang in the middle of every wall at a fixed 2.4 m, window or not: the
 * blank brown boxes over the shops of the Jan van Galenstraat (note 886a199c).
 */
export function brickBalconySpots(c: ExtraContext): Array<{ x: number; hw: number; k: number }> {
  const mid = c.f.len / 2, spans = windowSpans(c, 0);
  if (!spans.length) return [];
  const w = spans.reduce((a, b) => (Math.abs(b.x - mid) < Math.abs(a.x - mid) ? b : a)), hw = w.hw + 0.25;
  if (w.x - hw < 0.3 || w.x + hw > c.f.len - 0.3) return [];
  const out: Array<{ x: number; hw: number; k: number }> = [];
  for (let k = c.shopfront ? 2 : 1; k < Math.min(3, c.layout.storeys + 1); k++) out.push({ x: w.x, hw, k });
  return out;
}
/** `?extrasGrid=1`: the windows a French balcony stands before: the second upper storey's (its floor is the railing's
 *  foot, storeyZ(c, 1)), a described row's record boxes on that storey, else the bay grid's; each as wide as its window
 *  and a hand's width either side. At most four, as before. */
export function julietSpans(c: ExtraContext): Array<{ x: number; hw: number }> {
  const row = rowWindowsOf(c).filter(w => w.storey === 2);
  const spans = row.length ? row.map(w => ({ x: (w.x0 + w.x1) / 2, hw: (w.x1 - w.x0) / 2 })) : windowSpans(c, 1).map(w => ({ x: w.x, hw: w.hw }));
  return spans.slice(0, 4).map(w => ({ x: w.x, hw: w.hw + JULIET_SIDE_M }));
}
const JULIET_SIDE_M = 0.08;
/** Window-grille bar pitch (m): wrought bars a hand apart. */
const GRILLE_PITCH_M = 0.14;
/** Bar offsets across a railing or grille of half-width `hw`: evenly at about `pitch`, the ends kept 6 cm in. */
export function railBars(hw: number, pitch = 0.33, count?: number): number[] {
  const span = Math.max(0, 2 * hw - 0.12), n = count ?? Math.max(2, Math.round(span / pitch) + 1);
  return Array.from({ length: n }, (_, i) => -span / 2 + (span * i) / (n - 1));
}
/** `?extrasGrid=1`: the ground storey's windows (not the door bays' or a shop's), from a described row's boxes under the
 *  first floor, else the bay grid's ground row; each with its own sill and head. */
export function grilleSpans(c: ExtraContext): Array<{ x: number; hw: number; z0: number; z1: number }> {
  const floor = storeyZ(c, 0), rows = rowWindowsOf(c).filter(w => w.z1 <= floor + 0.2);
  if (c.rowDress) return rows.map(w => ({ x: (w.x0 + w.x1) / 2, hw: (w.x1 - w.x0) / 2, z0: w.z0, z1: w.z1 }));
  return windowSpans(c, -1).map(w => ({ x: w.x, hw: w.hw, z0: w.z0, z1: w.z1 }));
}
/** extrasGrid: the light well's railing span, before the last ground window whose railing (0.1 m past the window each
 *  side) keeps 0.3 m off every door's leaf; null when no ground window is clear. */
export function basementWellSpan(c: ExtraContext): { x: number; hw: number } | null {
  const doors = doorSpans(c);
  const clear = windowSpans(c, -1).map(w => ({ x: w.x, hw: w.hw + 0.1 }))
    .filter(w => w.x - w.hw >= 0.04 && w.x + w.hw <= c.f.len - 0.04 && !doors.some(d => w.x + w.hw > d.x - d.hw - 0.3 && w.x - w.hw < d.x + d.hw + 0.3));
  return clear.length ? clear[clear.length - 1] : null;
}
/** extrasGrid: the first floor's boxes under each window's own sill, as wide as the window and 4 cm past each side
 *  (before: a fixed 1 m box 0.85 m over the floor, across the glass of a window whose sill is lower, note b7d3702a);
 *  none before glass that comes down near the floor (flowerFit's rule) or on a window narrower than 0.5 m. */
export function upperFlowerBoxes(c: ExtraContext, s: ExtraSink, r: number): void {
  const floor = storeyZ(c, 0);
  for (const [i, w] of windowSpans(c, 0).slice(0, 4).entries()) {
    if (w.z0 < floor + 0.35 || w.hw < 0.25) continue;
    const z = w.z0, hw = w.hw + 0.04;
    s.box(c.f, w.x - hw, w.x + hw, 0, 0.3, z - 0.25, z, WOOD, true); s.flowers(c.f, w.x - hw + 0.02, w.x + hw - 0.02, 0.05, 0.32, z, z + 0.2, pickOf(FLOWERS, r + i * 0.17));
  }
}
/** [a0, a1] with every door (plus `margin`) and every recessed warehouse ground doorway/low opening cut out. */
export function clearOfDoors(c: ExtraContext, a0: number, a1: number, margin = 0.04): Array<[number, number]> {
  const cuts: Array<[number, number]> = doorSpans(c).map(d => [d.x - d.hw - margin, d.x + d.hw + margin]);
  if (c.rowDress?.warehouseBays?.length && c.groundLevel) {
    const ops = computeWarehouseOpenings({
      edgeLen: c.f.len, base: c.base, top: c.top, groundLevel: true,
      storeys: c.layout.storeys, groundM: c.layout.groundM, storeyM: c.layout.storeyM,
      warehouseBays: c.rowDress.warehouseBays,
    });
    for (const op of ops) {
      if (op.isGround && (op.kind === 'loading-arch' || op.kind === 'ground-portal' || op.kind === 'side-door' || op.z0 < c.base + 0.52)) {
        const pad = op.kind === 'ground-portal' ? 0.14 : 0.08;
        cuts.push([op.a0 - pad, op.a1 + pad]);
      }
    }
  }
  let out: Array<[number, number]> = [[a0, a1]];
  for (const [l, r] of cuts) {
    out = out.flatMap(([u, v]): Array<[number, number]> => r <= u || l >= v ? [[u, v]] : [...(l > u + 0.05 ? [[u, l] as [number, number]] : []), ...(r < v - 0.05 ? [[r, v] as [number, number]] : [])]);
  }
  return out;
}
/** The painted door's axis (facadeOpenings.ts), so stoops and lanterns stand on it. */
const doorX = (c: ExtraContext) => (c.layout.doorBays.length ? (c.layout.gridStartM ?? 0) + (c.layout.doorBays[0] + openingsOf(c).door.axis) * c.layout.bayWidthM : null);
const storeyZ = (c: ExtraContext, s: number) => c.base + c.layout.groundM + s * c.layout.storeyM;
/** `?doorHeadFit=1` (feedbackLateFlags.ts): the underside of a part `thick` metres deep over the painted door's head, or
 *  null when it would not fit under the first floor. */
function doorHeadZ(c: ExtraContext, thick: number): number | null {
  const d = doorSpans(c)[0]; if (!d) return null;
  const z = d.z1 + DOOR_HEAD_CLEAR_M;
  return z + thick > c.base + c.layout.groundM - 0.02 ? null : z;
}
/** `?flowerFit=1` (feedbackLateFlags.ts, note 634bea35): the ground row's boxes under the ground storey's own windows,
 *  never on a shop wall, never over a door, never in front of glass that comes down past the box. */
function groundFlowerBoxesFit(c: ExtraContext, s: ExtraSink, r: number, z: number): void {
  if (c.shopfront || !c.groundLevel) return;
  const doors = doorSpans(c);
  for (const [i, w] of windowSpans(c, -1).slice(0, 3).entries()) {
    const x = w.x;
    if (w.z0 < z - 0.05 || doors.some(d => Math.abs(x - d.x) < d.hw + 0.55)) continue;
    s.box(c.f, x - 0.5, x + 0.5, 0, 0.28, z - 0.22, z, '#3a3f45', true); s.flowers(c.f, x - 0.48, x + 0.48, 0.04, 0.3, z, z + 0.22, pickOf(FLOWERS, r * 3 + i * 0.29));
  }
}


const ALL: readonly FacadeStyle[] = ['canal', 'c19', 'school', 'postwar', 'modern', 'tower'];
const OLD: readonly FacadeStyle[] = ['canal', 'c19'];

/** Roof-plane box in a rectangle frame (u along, v across, both centred). */
function roofBox(c: RoofContext, s: ExtraSink, u0: number, u1: number, v0: number, v1: number, z0: number, z1: number, hex: string) {
  const { cx, cy, ux, uy } = c.rect, vx = -uy, vy = ux;
  return s.box({ x0: cx + vx * v0, y0: cy + vy * v0, ux, uy, nx: vx, ny: vy, len: 0 }, u0, u1, 0, v1 - v0, z0, z1, hex, false);
}

/** A front whose roof crown stands on this wall (roofs/crownOnWall.ts) takes no second ledge across it at the eaves line
 *  (Beursstraat 3, note 3b59f783). */
const endsInGable = (c: ExtraContext) => c.crownOnWall === true;

const STREET_FURNITURE: readonly WallComponent[] = [
  // --- Canal houses --------------------------------------------------------------
  { id: 'hoist-beam', group: 'hoist', street: true, styles: ['canal'], p: 0.55, build: (c, s) => {
    const x = c.f.len / 2; s.box(c.f, x - 0.1, x + 0.1, 0, 0.95, c.top - 0.55, c.top - 0.35, WOOD, true);
    s.box(c.f, x - 0.02, x + 0.02, 0.85, 0.9, c.top - 0.9, c.top - 0.55, IRON); } },
  { id: 'hoist-hood', group: 'hoist', street: true, styles: ['canal'], p: 0.2, build: (c, s) => {
    const x = c.f.len / 2; s.box(c.f, x - 0.1, x + 0.1, 0, 1.0, c.top - 0.6, c.top - 0.42, WOOD, true);
    s.slope(c.f, x - 0.35, x + 0.35, 0, 1.1, c.top - 0.05, c.top - 0.4, WOOD); } },
  { id: 'stoop', group: 'stoop', styles: ['canal'], p: 0.5, build: (c, s) => {
    if (c.shopfront && c.groundLevel) return;
    // A spec-stated stoop (K-stoep #360) draws typed: flight, landing, iron balustrades (stoopExtra.ts). Where the
    // pavement has no room for it (or the budget), the three slabs below stand in, as before.
    // Stoops meet their door (stoopDoorStep.ts, `?stoopDoor=0` off): a stated stoop raises the door onto its landing;
    // the dice stoop is the painted door's own doorstep, no longer a block across its lower third.
    if (c.stoop && specStoopExtra(c, s)) { if (stoopDoorOn()) { const g = genericStoopPlan(c); if (g) { if (stoopsOn()) raisedDoorDesigned(c, s, c.base + g.plan.landing.top); else if (raisedDoor(c, s, c.base + g.plan.landing.top)) plainlyRaised.add(c); } } return; }
    const x = doorX(c); if (x == null || !c.groundLevel) return;
    // A read "no stoop" (`?stoops=1`, c.noStoop) keeps the painted door's own doorstep and never the slab stoop.
    if (stoopDoorOn()) { doorStep(c, s); return; }
    if (c.noStoop) return;
    for (let k = 0; k < 3; k++) s.box(c.f, x - 0.75, x + 0.75, 0, 1.2 - k * 0.35, c.base + k * 0.18, c.base + (k + 1) * 0.18, STONE);
    // Railings belong to the stoop: as their own component they stood on the pavement with no steps
    // under them and read as stray pickets (user 2026-10-03: "bunch of weird artifacts here too").
    if (hash01(`${c.id}:rail`) < 0.6) for (const dx of [-0.75, 0.72]) { s.box(c.f, x + dx, x + dx + 0.03, 0.1, 1.2, c.base + 0.75, c.base + 0.79, IRON); s.box(c.f, x + dx, x + dx + 0.03, 1.12, 1.16, c.base, c.base + 0.79, IRON); } } },
  { id: 'double-stoop', group: 'stoop', styles: ['canal'], p: 0.08, build: (c, s) => {
    if (c.shopfront && c.groundLevel) return;
    const x = doorX(c); if (x == null || !c.groundLevel) return;
    if (stoopDoorOn()) { doorStep(c, s); return; }
    if (c.noStoop) return;
    s.box(c.f, x - 0.7, x + 0.7, 0, 1.0, c.base, c.base + 0.75, STONE);
    for (const side of [-1, 1]) for (let k = 0; k < 3; k++) s.box(c.f, x + side * (0.7 + k * 0.3) - (side > 0 ? 0 : 0.3), x + side * (0.7 + k * 0.3) + (side > 0 ? 0.3 : 0), 0.1, 0.95, c.base, c.base + 0.75 - k * 0.25, STONE); } },
  // extrasGrid: never dice (cause 8 of the 12-11 triage: nothing read says a house has a light well; an unstated railing
  // read as a gate, note 2d036e59); a register can still state it.
  { id: 'basement-well', styles: ['canal', 'c19'], get p() { return extrasGridOn() ? 0 : 0.25; }, build: (c, s) => {
    if (!c.groundLevel || c.shopfront) return;
    // extrasGrid: before the last ground window clear of every door, as wide as it; none such, no well. Before: the
    // first floor's last window axis, which on a door bay put the railing across the door (note 2d036e59).
    const well = extrasGridOn() ? basementWellSpan(c) : (() => { const xs = windowXs(c); return { x: xs[xs.length - 1], hw: 0.6 }; })();
    if (!well) return; const { x, hw } = well;
    // An openwork railing round the light well (top rail and bars); a solid iron plate read as a black slab (user 2026-10-03).
    s.strip(c.f, x - hw, x + hw, 0.62, c.base + 0.72, c.base + 0.76, IRON, 0.03);
    for (const dx of hw === 0.6 ? [-0.6, -0.3, 0, 0.3, 0.6] : railBars(hw + 0.06)) s.strip(c.f, x + dx - 0.015, x + dx + 0.015, 0.62, c.base, c.base + 0.74, IRON, 0.03); } },
  { id: 'wall-anchors', styles: ['canal'], p: 0.5, build: (c, s) => {
    // dressFit (wallDressFit.ts): only at the wall run's ends, not at every facet's.
    for (let k = 0; k < Math.min(3, c.layout.storeys); k++) for (const x of dressFitOn() ? anchorXs(c) : [0.5, c.f.len - 0.5]) {
      const z = storeyZ(c, k) - 0.1; s.box(c.f, x - 0.25, x + 0.25, 0, 0.05, z - 0.03, z + 0.03, IRON); s.box(c.f, x - 0.03, x + 0.03, 0, 0.05, z - 0.25, z + 0.25, IRON); } } },
  { id: 'gable-stone', styles: ['canal'], p: 0.15, build: (c, s) => {
    if (c.layout.storeys < 1) return;
    const x = doorX(c); if (x == null) return; const z = c.base + c.layout.groundM + 0.25;
    s.box(c.f, x - 0.35, x + 0.35, 0, 0.06, z, z + 0.5, STONE); s.box(c.f, x - 0.25, x + 0.25, 0.06, 0.08, z + 0.08, z + 0.42, pickOf(['#3f6f8a', '#a8442c', '#c9a227'], hash01(c.id))); } },
  { id: 'door-pediment', group: 'door-frame', styles: ['canal'], p: 0.3, build: (c, s) => {
    if (c.shopfront && c.groundLevel) return;
    const x = doorX(c); if (x == null) return; let z = c.base + Math.min(2.7, c.layout.groundM - 0.2);
    // doorHeadFit (default on, `?doorHeadFit=0` off): over the painted door's head, not through it (note 77f62561) nor floating half a metre over it.
    if (doorHeadFitOn()) { const h = doorHeadZ(c, 0.45); if (h == null) return; z = h; }
    s.box(c.f, x - 0.65, x + 0.65, 0, 0.18, z, z + 0.14, STONE, true); s.slope(c.f, x - 0.6, x + 0.6, 0, 0.16, z + 0.45, z + 0.14, STONE); } },
  { id: 'shutters-3d', styles: ['canal'], p: 0.3, build: (c, s, r) => {
    if (c.shopfront && c.groundLevel) return;
    const hex = pickOf(SHUTTERS, r);
    // dressFit (wallDressFit.ts): beside the ground windows, their height, never over their glass.
    if (dressFitOn()) { groundShutters(c, s, hex); return; }
    const z0 = c.base + 0.9, z1 = z0 + 1.5;
    for (const x of windowXs(c).slice(0, 3)) for (const side of [-1, 1]) s.box(c.f, x + side * 0.62 - 0.22, x + side * 0.62 + 0.22, 0, 0.06, z0, z1, hex); } },
  // --- Flowers and green --------------------------------------------------------
  { id: 'flower-boxes', styles: ALL, p: 0.25, build: (c, s, r) => {
    const z = c.base + c.layout.groundM + 0.85; if (!c.layout.storeys) return;
    if (c.windowFit) { for (const [i, q] of windowPartPlan('flower-boxes', c, 0)!.parts.entries()) { const t = q.z0 + 0.25; s.box(c.f, q.a0, q.a1, 0, 0.3, t - 0.25, t, WOOD, true); s.flowers(c.f, q.a0 + 0.02, q.a1 - 0.02, 0.05, 0.32, t, t + 0.2, pickOf(FLOWERS, r + i * 0.17)); } return; }
    // flowerFit (default on, `?flowerFit=0` off): no box in front of glass that comes down past it (a post-war glass wall, note 8d7fa6e3).
    if (extrasGridOn()) { upperFlowerBoxes(c, s, r); return; }
    const fit = flowerFitOn() ? windowSpans(c, 0) : null;
    for (const [i, x] of windowXs(c).slice(0, 4).entries()) { if (fit && fit.some(w => Math.abs(w.x - x) < 0.01 && w.z0 < z - 0.5)) continue; s.box(c.f, x - 0.5, x + 0.5, 0, 0.3, z - 0.25, z, WOOD, true); s.flowers(c.f, x - 0.48, x + 0.48, 0.05, 0.32, z, z + 0.2, pickOf(FLOWERS, r + i * 0.17)); } } },
  { id: 'ground-flower-boxes', styles: ['canal', 'c19'], p: 0.2, build: (c, s, r) => {
    if (c.shopfront && c.groundLevel) return;
    const z = c.base + 0.95;
    if (c.windowFit) { for (const [i, q] of windowPartPlan('ground-flower-boxes', c, 0)!.parts.entries()) { const t = q.z0 + 0.22; s.box(c.f, q.a0, q.a1, 0, 0.28, t - 0.22, t, '#3a3f45', true); s.flowers(c.f, q.a0 + 0.02, q.a1 - 0.02, 0.04, 0.3, t, t + 0.22, pickOf(FLOWERS, r * 3 + i * 0.29)); } return; }
    if (flowerFitOn()) { groundFlowerBoxesFit(c, s, r, z); return; }
    for (const [i, x] of windowXs(c).slice(0, 3).entries()) { if (doorX(c) != null && Math.abs(x - (doorX(c) as number)) < 0.8) continue; s.box(c.f, x - 0.5, x + 0.5, 0, 0.28, z - 0.22, z, '#3a3f45', true); s.flowers(c.f, x - 0.48, x + 0.48, 0.04, 0.3, z, z + 0.22, pickOf(FLOWERS, r * 3 + i * 0.29)); } } },
  // Never dice (p 0, feedback dbb22e75 2026-12-18 on Tweede Van der Helststraat: "these boxes look kinda dumb against the
  // fidelity of the buildings"): the green cuboids with pink lids beside a front door read as placeholder bins. Register-stated only.
  { id: 'geveltuin', styles: ['canal', 'c19', 'school'], p: 0, build: (c, s, r) => {
    // Low leafy clumps hugging the wall, never in front of a shop window. Tall thin stalks read as
    // green posts (user 2026-10-03: "random artifacts in front of buildings").
    if (!c.groundLevel || c.shopfront) return; const d = doorX(c);
    for (let x = 0.45; x < Math.min(c.f.len - 0.45, 6); x += 0.9) { if (d != null && Math.abs(x - d) < 0.9) continue; const h = 0.4 + hash01(`${c.id}:${x}`) * 0.6;
      s.box(c.f, x - 0.32, x + 0.32, 0.02, 0.28, c.base, c.base + h, hash01(`${c.id}:g${x}`) < 0.5 ? GREEN : DARKGREEN); if (hash01(`${c.id}:f${x}`) < 0.4) s.box(c.f, x - 0.2, x + 0.2, 0.05, 0.3, c.base + h, c.base + h + 0.12, pickOf(['#e84a7f', '#f2b92e', '#c04fd0', '#ffffff'], r + x)); } } },
  // Ivy as a thin climber hugging the wall to the first floor, in a few ragged fingers: a 2.2 m
  // dark slab up to 10 m read as a black-green box (user 2026-10-03: "awful imposing extrusions on our canal house grammar").
  // Never dice (p 0, feedback cdf3ec11 2026-11-29 on Sumatrakade, Java-eiland: "lots of random lines in buildings - green,
  // yellow"): the 4 cm stalks on a random 1-in-20 modern wall read as a stray green line, not a plant. Register-stated only.
  { id: 'climbing-ivy', styles: ['school', 'postwar', 'modern'], p: 0, build: (c, s) => {
    const x0 = hash01(c.wallKey) * Math.max(0, c.f.len - 2), top = Math.min(c.top - c.base, c.layout.groundM + 1.5);
    for (let k = 0; k < 4; k++) { const x = x0 + 0.15 + k * 0.4, h = top * (0.55 + 0.45 * hash01(`${c.wallKey}:iv${k}`));
      s.box(c.f, x, x + 0.32, 0, 0.04, c.base, c.base + h, k % 2 ? GREEN : '#4f7a45'); } } },
  // --- 19th century -----------------------------------------------------------------
  { id: 'juliet-balcony', group: 'balcony', styles: ['c19', 'school'], p: 0.3, build: (c, s) => {
    if (c.layout.storeys < 2) return; const z = storeyZ(c, 1) + 0.05;
    // Lane C: on the drawn window's width, with the bars the zeros railing had (a wider pitch, not more triangles).
    if (c.windowFit) { for (const q of windowPartPlan('juliet-balcony', c, 0)!.parts) julietAt(c, s, q.x, (q.a1 - q.a0) / 2, z, railBars((q.a1 - q.a0) / 2, 0.33, extrasGridOn() ? railBars(q.zerosW / 2).length : 4)); return; }
    // An openwork railing (top rail, foot rail, bars) rather than a solid plate, which read as a black box.
    // `?extrasGrid=1` (feedback 31ab9a46): on the storey's own painted windows, as wide as each (julietSpans).
    const spans = extrasGridOn() ? julietSpans(c) : windowXs(c).slice(0, 4).map(x => ({ x, hw: 0.6 }));
    for (const { x, hw } of spans) {
      julietAt(c, s, x, hw, z, hw === 0.6 ? [-0.5, -0.17, 0.17, 0.5] : railBars(hw));
    } } },
  { id: 'bay-window', group: 'oriel', styles: ['c19', 'school'], p: 0.2, build: (c, s) => {
    if (c.layout.storeys < 1 || c.f.len < 5) return;
    // Feedback d99e51: on the wall's middle it cut half of two windows on an even bay count; it now stands where it covers
    // windows whole, narrowed at most to 60 %, or is not drawn (projectionWindowFit.ts). Uncut: as before (k = 1).
    const fit = fitProjectionFor(c.id, 'bay-window', c.f.len / 2, 1.18, windowSpans(c, 0), c.f.len);
    if (!fit) return;
    const x = fit.x, k = fit.scale, z0 = storeyZ(c, 0), z1 = z0 + c.layout.storeyM * Math.min(2, c.layout.storeys) - 0.2;
    // A shallow oriel with light framed panes, one storey: 0.8 m deep over two storeys with a
    // single dark glass sheet read as a grey box bolted on (user 2026-10-03: "awful imposing extrusions on our canal house grammar").
    const zz1 = z0 + c.layout.storeyM - 0.25; void z1;
    s.box(c.f, x - 1.1 * k, x + 1.1 * k, 0, 0.45, z0 + 0.15, zz1, c.wallHex, true);
    for (const [a, b] of [[-0.95, -0.35], [-0.3, 0.3], [0.35, 0.95]]) s.box(c.f, x + a * k, x + b * k, 0.45, 0.47, z0 + 0.6, zz1 - 0.35, '#9fb6c4');
    s.box(c.f, x - 1.18 * k, x + 1.18 * k, 0, 0.52, zz1, zz1 + 0.12, WHITE, true); } },
  { id: 'cornice-brackets', group: 'crown', styles: ['c19', 'canal'], p: 0.35, build: (c, s) => {
    if (endsInGable(c)) return;
    const z = c.top - 0.15; s.box(c.f, 0, c.f.len, 0, 0.3, z - 0.1, z + 0.1, STONE, true);
    for (let x = 0.4; x < c.f.len - 0.2; x += 1.1) s.box(c.f, x - 0.06, x + 0.06, 0, 0.24, z - 0.42, z - 0.1, STONE); } },
  { id: 'door-canopy', group: 'door-frame', styles: ['c19', 'school', 'postwar'], p: 0.25, build: (c, s) => {
    if (c.shopfront && c.groundLevel) return;
    const x = doorX(c); if (x == null) return; let z = c.base + Math.min(2.6, c.layout.groundM - 0.25);
    if (doorHeadFitOn()) { const h = doorHeadZ(c, 0.06); if (h == null) return; z = h; }
    // A slim canopy over the door only (user 2026-10-03: "awful imposing extrusions on our canal house grammar"): 0.5 m out, not a 0.9 m black slab.
    s.box(c.f, x - 0.65, x + 0.65, 0, 0.5, z, z + 0.06, c.style === 'c19' ? '#3a3f45' : CONCRETE, true); } },
  // No downpipe extra (removed 2026-11-13, feedback "what's with these vertical lines", user decision): a random 40 % of every wall drew a dark stripe street to eaves.
  { id: 'gutter', group: 'crown', styles: ['canal', 'c19', 'school'], p: 0.3, build: (c, s) => { if (endsInGable(c)) return; s.box(c.f, 0, c.f.len, 0, 0.16, c.top - 0.12, c.top, '#3a3d40', true); } },
  // --- Amsterdam School ------------------------------------------------------------
  { id: 'brick-balcony', styles: ['school'], p: 0.3, build: (c, s) => {
    for (const { x, hw, k } of brickBalconySpots(c)) { const z = storeyZ(c, k - 1) + 0.05;
      // Shallow brick balconies (user 2026-10-03: "awful imposing extrusions on our canal house grammar"): 0.5 m out with a low parapet, not 1 m stacked boxes.
      s.box(c.f, x - hw, x + hw, 0, 0.5, z, z + 0.12, c.wallHex, true); s.box(c.f, x - hw, x + hw, 0.4, 0.5, z + 0.12, z + 0.8, c.wallHex); } } },
  { id: 'brick-bands', styles: ['school'], p: 0.35, build: (c, s) => {
    for (let k = 0; k < c.layout.storeys; k++) {
      const fit = fitBandToSpandrel(c, k, storeyZ(c, k) - 0.15, storeyZ(c, k));
      if (fit) s.box(c.f, 0, c.f.len, 0, 0.05, fit[0], fit[1], '#6b3a2c');
    } } },
  // No generic stair-glass (removed 2026-10-29, #94). Drawn at random on three in ten
  // school/postwar/modern walls, it put a full-height 1 m grey glass strip on fronts that
  // have none: Dam 2 (pand 0363100012253910) and the 1991 stone corner beside the Bijenkorf
  // (0363100012179183), feedback 59b67ef0. A real stair window comes from a building type.
  // `?extrasGrid=1` (feedback fc012d2b, Brederodestraat: "grates not lining up"): never dice (house rows: no dice on a
  // described house; nothing read says a house has grilles), a register can still state them; drawn over the ground
  // storey's own windows, the bars spread over each window's width and height (grilleSpans).
  { id: 'window-grilles', styles: ['school', 'c19'], get p() { return extrasGridOn() ? 0 : 0.15; }, build: (c, s) => {
    if (c.windowFit) { for (const q of windowPartPlan('window-grilles', c, 0)!.parts) for (const x of railBars((q.a1 - q.a0) / 2 - 0.04, GRILLE_PITCH_M, extrasGridOn() ? railBars(q.zerosW / 2 - 0.04, GRILLE_PITCH_M).length : 5)) s.box(c.f, q.x + x - 0.02, q.x + x + 0.02, 0.04, 0.08, q.z0, q.z1, IRON); return; }
    if (extrasGridOn()) { for (const w of grilleSpans(c)) for (const x of railBars(w.hw - 0.04, GRILLE_PITCH_M)) s.box(c.f, w.x + x - 0.02, w.x + x + 0.02, 0.04, 0.08, w.z0, w.z1, IRON); return; }
    const d = doorX(c); for (const x of windowXs(c).slice(0, 4)) { if (d != null && Math.abs(x - d) < 0.8) continue; for (let k = -2; k <= 2; k++) s.box(c.f, x + k * 0.22 - 0.02, x + k * 0.22 + 0.02, 0.04, 0.08, c.base + 0.8, c.base + 2.4, IRON); } } },
  // --- Postwar / modern ------------------------------------------------------------------
  { id: 'balcony-slabs', styles: ['postwar'], p: 0.5, street: true, group: 'balcony', build: (c, s) => {
    openBalconyStack(c, s, 1.1);
  } },
  // Not over a shop (note 9d56fb6a, Haarlemmerdijk 37 above Mr Nata, "balcony with no bottom?"): an access gallery belongs
  // to a flat block, and a shop building only reads as postwar from its grey wall prior, so the dice hung 1.5 m decks on
  // every wall of a 1905 shop house. A register that states one still draws it.
  { id: 'gallery-walkway', styles: ['postwar'], p: 0.18, group: 'balcony', build: (c, s) => {
    if ((c.shopfront || c.shopPand) && !c.registerForce?.includes('gallery-walkway')) return;
    for (let k = 0; k < Math.min(8, c.layout.storeys); k++) { const z = storeyZ(c, k) + 0.02; s.box(c.f, 0, c.f.len, 0, 1.5, z, z + 0.18, CONCRETE, true); s.box(c.f, 0, c.f.len, 1.45, 1.5, z + 0.18, z + 1.05, '#e6e2d8'); } } },
  // No satellite-dishes extra (removed 2026-12-17, feedback "what's this white artifact?", Pieter Calandlaan, pand
  // 0363100012124357 above Broodjeszaak Polat): it diced three in ten postwar walls and drew each "dish" as a flat
  // 0.6 m white square standing 0.9 m off the wall. Its three keys (`sd0..2`) hash to nearly the same x, so the three
  // squares stacked into one 1.5 m white plate across a first-floor window. Nothing read says a house has dishes.
  { id: 'entrance-slab', styles: ['postwar', 'modern', 'tower'], p: 0.4, build: (c, s) => {
    const x = doorX(c); if (x == null) return;
    if (doorHeadFitOn()) { const z = doorHeadZ(c, 0.15); if (z != null) s.box(c.f, x - 1.3, x + 1.3, 0, 1.0, z, z + 0.15, CONCRETE, true); return; }
    s.box(c.f, x - 1.3, x + 1.3, 0, 1.0, c.base + 2.6, c.base + 2.75, CONCRETE, true); } },
  { id: 'historic-balcony-stack', styles: ['c19', 'canal'], p: 0, street: true, group: 'balcony', build: (c, s) => {
    if (c.recipe?.facadeAssembly === 'stacked-iron-balcony') openBalconyStack(c, s, .5);
  } },
  { id: 'glass-balconies', styles: ['modern', 'tower'], p: 0.45, street: true, group: 'balcony', build: (c, s) => {
    openBalconyStack(c, s, .85);
  } },
  // Fins are never dice (p 0, feedback 2026-11-13 "what are these vertical lines", Tollensstraat: pale 0.1 m boxes every 1.5 m from the
  // ground floor to the crown, regardless of the windows, read as dotted ladder rails beside the slab edges). Drawn only where a register states them.
  { id: 'vertical-fins', styles: ['modern', 'tower'], p: 0, build: (c, s) => {
    for (let x = 0.6; x < c.f.len - 0.3; x += 1.5) s.box(c.f, x - 0.05, x + 0.05, 0, 0.22, c.base + c.layout.groundM, c.top - 0.3, '#d6d2c8'); } },
  { id: 'garage-door', styles: ['postwar'], get p() { return garageFitOn() ? 0 : 0.12; }, build: (c, s) => { if (!c.groundLevel || c.f.len < 4) return; const x = c.f.len - 2; s.box(c.f, x - 1.25, x + 1.25, 0, 0.04, c.base, c.base + 2.3, '#9aa0a6'); } },
  // Feedback 8a237b91 / 3a27386d (Hazenstraat, "why raised house?"): the band ran across the doors and hid their feet, so
  // every door seemed to start half a metre up. It stops short of each door (and stays off a shopfront, like the others).
  { id: 'plinth', group: 'plinth', styles: ['canal', 'c19', 'school'], p: 0.35, build: (c, s) => {
    if (!c.groundLevel || c.shopfront) return;
    for (const [a0, a1] of clearOfDoors(c, 0, c.f.len)) s.box(c.f, a0, a1, 0, 0.06, c.base, c.base + 0.5, '#3a3530'); } },
  // --- Street life ------------------------------------------------------------------
  // Parked bikes and racks were removed 2026-10-03: drawn per facade they stood out from the
  // wall as dark pickets on the pavement (user: "bunch of weird artifacts here too").
  // Two boards on two legs, for no more triangles than the lump had (a wall's allowance is tight): a seat box down to the pavement read as a lump of wood (note d4525726 "what is this").
  { id: 'bench', styles: ['canal', 'c19'], p: 0.1, build: (c, s) => {
    if (!c.groundLevel || c.shopfront) return;
    const x = c.f.len * 0.3, z = c.base;
    s.begin();
    s.box(c.f, x - 0.8, x + 0.8, 0.08, 0.5, z + 0.39, z + 0.45, WOOD);
    s.strip(c.f, x - 0.8, x + 0.8, 0.1, z + 0.6, z + 0.85, WOOD);
    for (const a of [x - 0.7, x + 0.6]) s.strip(c.f, a, a + 0.1, 0.42, z, z + 0.39, IRON);
    s.commit();
  } },
  { id: 'door-lantern', styles: ['canal', 'c19'], p: 0.3, build: (c, s) => {
    // A small black lantern on its bracket with a warm pane; a 20 cm yellow block read as a box (user 2026-10-03).
    const x = doorX(c); if (x == null) return; const z = c.base + 2.3; s.box(c.f, x + 0.6, x + 0.63, 0, 0.22, z + 0.26, z + 0.29, IRON);
    s.box(c.f, x + 0.56, x + 0.67, 0.14, 0.25, z, z + 0.24, IRON); s.box(c.f, x + 0.575, x + 0.655, 0.13, 0.26, z + 0.04, z + 0.2, '#e8c878'); } },
  { id: 'house-flag', styles: ['canal', 'c19'], p: 0.06, build: (c, s, r) => {
    if (c.layout.storeys < 1) return;
    const z = storeyZ(c, 0) + 0.5; s.box(c.f, 0.5, 0.54, 0, 1.6, z, z + 0.04, '#d9d4c7');
    const colours = r < 0.4 ? ['#ae1c28', '#ffffff', '#21468b'] : r < 0.7 ? ['#ec0000', '#000000', '#ec0000'] : ['#e40303', '#ff8c00', '#008026'];
    colours.forEach((hex, i) => s.box(c.f, 0.52, 0.55, 0.6, 1.55, z - 0.15 - i * 0.2, z - i * 0.2, hex)); } },
  // Never dice (p 0, feedback cdf3ec11 2026-11-29, Sumatrakade: the tan 5 cm planks every 2 m on a random 1-in-40 wall
  // of any style read as "random yellow lines" across the ground storeys; nothing says the building is under repair).
  // Register-stated only.
  { id: 'scaffolding', styles: ALL, p: 0, build: (c, s) => {
    const h = c.top - c.base, L = Math.min(c.f.len, 10);
    for (let x = 0; x <= L; x += 2.5) s.box(c.f, x - 0.03, x + 0.03, 0.9, 0.96, c.base, c.base + h, '#9aa0a6');
    for (let z = 2; z < h; z += 2) s.box(c.f, 0, L, 0.3, 1.0, c.base + z, c.base + z + 0.05, '#c9a76a', true); } },
];

/** Roof height from which homes have a lift, and so a shaft and plant on the roof, metres: five storeys. The dice gave a
 *  lift shaft to 27,083 buildings under 9 m and air conditioners to 27,784, beige cubes as tall as a storey on terraced
 *  houses (random ride 9, Vreeswijkpad, 2026-12-22). */
const LIFT_FROM_M = 14;

export const ROOF_COMPONENTS: readonly RoofComponent[] = [
  { id: 'roof-terrace', styles: ['canal', 'c19', 'school', 'postwar'], p: 0.18, build: (c, s, r) => {
    const { len, wid } = c.rect, u = len * 0.25, v = wid * 0.25;
    for (const [a, b, p, q] of [[-u, u, -v, -v + 0.04], [-u, u, v - 0.04, v], [-u, -u + 0.04, -v, v], [u - 0.04, u, -v, v]] as const) roofBox(c, s, a, b, p, q, c.z, c.z + 1.0, '#9a9fa3');
    roofBox(c, s, -0.03, 0.03, -0.03, 0.03, c.z, c.z + 2.0, '#e9e6de'); roofBox(c, s, -1.0, 1.0, -1.0, 1.0, c.z + 2.0, c.z + 2.1, pickOf(['#e85a3c', '#f2b92e', '#ffffff', '#2a9d8f'], r)); } },
  { id: 'roof-extension', styles: ['c19', 'school', 'postwar'], p: 0.15, build: (c, s) => {
    const { len, wid } = c.rect; if (len < 8 || wid < 6) return; roofBox(c, s, -len * 0.3, len * 0.3, -wid * 0.1, wid * 0.35, c.z, c.z + 2.6, '#5d6064'); roofBox(c, s, -len * 0.3, len * 0.3, -wid * 0.12, -wid * 0.1, c.z + 0.3, c.z + 2.2, GLASS); } },
  { id: 'ac-units', styles: ['postwar', 'modern', 'tower', 'school'], p: 0.35, build: (c, s) => {
    if (c.z < LIFT_FROM_M && !c.notHome) return;
    for (let k = 0; k < 3; k++) { const u = (hash01(`${c.id}:ac${k}`) - 0.5) * c.rect.len * 0.7, v = (hash01(`${c.id}:av${k}`) - 0.5) * c.rect.wid * 0.7; roofBox(c, s, u - 0.5, u + 0.5, v - 0.4, v + 0.4, c.z, c.z + 0.9, '#c9cbcd'); } } },
  { id: 'skylights', styles: ALL, p: 0.3, build: (c, s) => {
    for (let k = 0; k < 2; k++) { const u = (hash01(`${c.id}:sk${k}`) - 0.5) * c.rect.len * 0.6; roofBox(c, s, u - 0.6, u + 0.6, -0.5, 0.5, c.z, c.z + 0.35, GLASS); } } },
  { id: 'solar-panels', styles: ['c19', 'school', 'postwar', 'modern'], p: 0.25, build: (c, s) => {
    // A row of 1.7 m panels, 0.5 m apart, in the middle of the roof and half a metre off its ends: counted from 0.35 of the
    // length, the last one stuck out over the front of every short roof (random ride 9, 2026-12-22).
    const { len, wid } = c.rect, n = Math.min(5, Math.floor((len - 0.5) / 2.2)); for (let k = 0; k < n; k++) { const u = -(n * 2.2 - 0.5) / 2 + k * 2.2; roofBox(c, s, u, u + 1.7, -wid * 0.3, -wid * 0.3 + 1.0, c.z + 0.2, c.z + 0.45, '#2b3a55'); } } },
  { id: 'antenna', styles: ['canal', 'c19', 'school', 'postwar'], p: 0.15, build: (c, s) => { roofBox(c, s, -0.03, 0.03, 0.3, 0.36, c.z, c.z + 3.2, '#8a8f94'); roofBox(c, s, -0.6, 0.6, 0.31, 0.35, c.z + 2.8, c.z + 2.84, '#8a8f94'); } },
  { id: 'roof-garden', styles: ['postwar', 'modern', 'school'], p: 0.15, build: (c, s) => { const { len, wid } = c.rect; roofBox(c, s, -len * 0.35, len * 0.35, -wid * 0.35, wid * 0.35, c.z, c.z + 0.08, '#5f8a4a'); } },
  { id: 'lift-housing', styles: ['postwar', 'modern', 'tower'], p: 0.4, build: (c, s) => { if (c.z < LIFT_FROM_M) return; const u = c.rect.len * 0.2; roofBox(c, s, u - 1.2, u + 1.2, -1.2, 1.2, c.z, c.z + 2.4, '#a7a49c'); } },
  { id: 'vent-stacks', styles: ['canal', 'c19', 'school', 'postwar'], p: 0.3, build: (c, s) => { for (let k = 0; k < 3; k++) { const u = (hash01(`${c.id}:vs${k}`) - 0.5) * c.rect.len * 0.7; roofBox(c, s, u - 0.1, u + 0.1, -0.1 + k * 0.4, 0.1 + k * 0.4, c.z, c.z + 0.9, '#6a6d70'); } } },
  // Never dice (p 0): a tank on legs is a New York roof. Register-stated only.
  { id: 'water-tank', styles: ['school', 'postwar'], p: 0, build: (c, s) => { roofBox(c, s, -1.2, 1.2, -1.2, 1.2, c.z + 1.6, c.z + 3.6, '#7c6a58'); for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) roofBox(c, s, u - 0.06, u + 0.06, v - 0.06, v + 0.06, c.z, c.z + 1.6, IRON); } },
];

/**
 * Triangle budgets. A street wall may spend `wall`, any other wall `sideWall`; the building (walls
 * and flat roof together) `building`, of which `streetReserve` is held back for its street wall
 * until that wall has been dressed (walls arrive in ring order, often back walls first).
 * Measured on the 40-house sample of scripts/check-facade-extras.ts; see HISTORY.md for the cost.
 */
/** `stoopWall`: what a spec stoop's street wall (K-stoep #360) may spend past `wall`, still inside `building`: a double
 *  flight is 15 tread/landing boxes (120 triangles) before its iron, 188 with plain rails, 212 with bars. */
export const EXTRA_BUDGET = { wall: 180, sideWall: 30, bandWall: 60, building: 230, streetReserve: 160, stoopWall: 60, readBay: 130, rowWall: 1600, rowGlazing: 1600, rowWarehouseBay: 1600, /** Balcony doors and railings that read from across the street (postwarKit/fronts.ts STACK). */ balconyStacks: 500 } as const;

/** Everything a wall can get: the architecture first (it is what reads from down the street), then the furniture. */
// The budget runs out in this order, so the parts that read from down the street come first:
// the crown, the front door and its stoop, the hoist beam, the sills and balconies.
const FIRST = ['kroonlijst', 'console-cornice', 'corbel-roofline', 'stepped-parapet', 'white-fascia', 'door-surround', 'portiek', 'brick-door-arch',
  'stoop', 'double-stoop', 'hoist-beam', 'hoist-hood', 'read-bay', 'window-sills', 'iron-balconies', 'brick-fins'];
// The post-1965 housing kit's components join only with its flag on (postwarKit/components.ts): off, the list is unchanged.
const ALL_WALL = [...ORNAMENT_COMPONENTS, ...STREET_FURNITURE, ...(postwarKitEnabled() ? POSTWAR_COMPONENTS : []), ...(postwarFrontsOn() ? POSTWAR_FRONT_COMPONENTS : [])];
export const WALL_COMPONENTS: readonly WallComponent[] = [...FIRST.map(id => ALL_WALL.find(c => c.id === id)!), ...ALL_WALL.filter(c => !FIRST.includes(c.id))];
const RECIPE_TRIM_KEYS: Record<string, keyof NonNullable<NonNullable<ExtraContext['recipe']>['trim']>> = {
    'door-surround': 'lintels', 'white-window-frames': 'frames', 'white-lintels': 'lintels', 'stucco-hoods': 'arches',
    'kroonlijst': 'cornice', 'console-cornice': 'cornice', 'white-fascia': 'cornice',
    'floor-cornices': 'courses', 'string-courses': 'courses', 'corner-pilasters': 'quoins', 'pale-masonry-accents': 'quoins',
  };
const DEFINING_TRIM = new Set(['white-window-frames', 'white-lintels', 'string-courses']);
const PROFILE_COMPONENTS = [...WALL_COMPONENTS.filter(comp => comp.id === 'door-surround'), ...WALL_COMPONENTS.filter(comp => DEFINING_TRIM.has(comp.id)), ...WALL_COMPONENTS.filter(comp => comp.id !== 'door-surround' && !DEFINING_TRIM.has(comp.id))];
// Supported entrance recipes do not imply unrelated bay-window boxes, vases or furniture.
const RAISED_ENTRY_COMPONENTS = new Set(['window-sills', 'white-window-frames', 'white-lintels', 'stucco-hoods',
  'kroonlijst', 'console-cornice', 'white-fascia', 'floor-cornices', 'string-courses']);
/** Parts of a home the dice never put on an office, a school or a hall (`notHome`; ride of 2026-12-22, flower boxes on the
 *  Overschiestraat offices). A stated part (registerForce) still draws. */
export const HOME_EXTRAS: ReadonlySet<string> = new Set(['flower-boxes', 'ground-flower-boxes', 'geveltuin', 'climbing-ivy', 'juliet-balcony', 'brick-balcony',
  'balcony-slabs', 'gallery-walkway', 'glass-balconies', 'garage-door', 'bench', 'house-flag', 'roof-terrace', 'roof-garden', 'antenna']);
const ATOMIC = new Set(ORNAMENT_COMPONENTS.map(c => c.id));
// Building-wide choices of the original set (shutters, balcony slabs) use the building's roll so all its walls agree.
/** Floor-line bands a wall run shares (ExtraContext.bandRun, note 85ec8220). */
export const RUN_BAND_IDS: ReadonlySet<string> = new Set(['floor-cornices', 'string-courses', 'floor-slab-edges', 'ribbon-bands']);
/** Of those, the ones a house of its own in a row never rolls (ExtraContext.loneInRow). A canal house's own cornices stay. */
export const LONE_BAND_IDS: ReadonlySet<string> = new Set(['floor-slab-edges', 'ribbon-bands']);
const WIDE = new Set(['shutters-3d', 'balcony-slabs', 'gallery-walkway', 'glass-balconies', 'brick-bands', 'cornice-brackets', 'gutter', 'plinth', 'flower-boxes']);
const streetDressed = new WeakSet<ExtraSink>();
/** Tuning hook (scripts only): sees every wall's context and the components it got. */
export const extraUsage: { record: null | ((c: ExtraContext, used: readonly string[], triangles: number) => void);
  /** Census probe (scripts/look/eaves-clearance-census.ts): each wall component's triangles as built, by id and group. */
  built?: ((id: string, group: string | undefined, tris: readonly FlatTri[]) => void) | null } = { record: null };

/** Only observed defining assemblies can exceed the ordinary building allowance. */
export const DEFINING_BUILDING_CEILING = 540;
/** `trim`: triangles the window trim drew (WINDOW_TRIM_COMPONENTS), the allowance a replay gives the flagged trim. */
type DressingState = { used: string[]; groups: Set<string>; spent: number; trim?: number; rooms?: Record<string, number>; cuts?: Set<string> };
const definingWall = (c: ExtraContext) => isStreetWall(c) && !!(c.recipe?.shopCanopy && c.canopyOwner !== false && c.groundLevel || c.recipe?.facadeAssembly && c.assemblyOwner !== false || (c.recipe?.entranceAssembly || c.recipe?.groundAssembly === 'tall-side-entry') && !c.shopfront);

/**
 * Lane C (2026-12-12): what belongs to a window, and so may follow the window flags (`?c19Windows`, `?modernWindows`):
 * its sill, its head (lintel, hood, keystone) and its frame. Every other wall extra (an erker, a balcony, a door canopy,
 * a flower box, a grille, a band, a plinth) exists exactly where it did with the flags at 0 (Nassaukade 506 row, 2026-12-12:
 * a narrower window let a bay window fit); where it goes is its own placement against the windows drawn, so a part placed
 * from the wall alone (floor lines, corners, eaves, plinth, door axis) stays put and a string course follows the sill
 * (canal-front-row, 2026-12-12). A part that then cuts the drawn glass is dropped (cutsGlass).
 */
export const WINDOW_TRIM_COMPONENTS: ReadonlySet<string> = new Set(['window-sills', 'white-lintels', 'stucco-hoods', 'white-window-frames', 'eared-surrounds']);
/**
 * The parts that hang on a window (lane C, 2026-12-12): with the window flags on, the zeros wall decides which exist and on
 * which windows; each then takes the width, sill and head of the window drawn (windowPartPlan), or is dropped when at that
 * width it would run into its neighbour or off the wall. It keeps the zeros part's bars (a wider pitch) and the room the zeros
 * run gave it, so it draws as many triangles.
 */
export const WINDOW_PARTS: ReadonlySet<string> = new Set(['juliet-balcony', 'flower-boxes', 'ground-flower-boxes', 'window-grilles', 'iron-balconies']);
/** Clear wall between two window parts, and at the wall's ends (m). */
const WINDOW_PART_GAP_M = 0.02;
export type WindowPart = { x: number; a0: number; a1: number; z0: number; z1: number; storey: number; zerosW: number; drawnW: number };
/** The windows a part stands on, chosen on the zeros openings, sized on the drawn ones (`c.openings`). */
/** `fits`: no part runs into its neighbour or off the wall. `missing`: zeros windows with no drawn window on their axis
 *  (a grille the zeros wall hung over a shopfront or a door bay): no part there. */
export function windowPartPlan(id: string, c: ExtraContext, r: number): { parts: WindowPart[]; fits: boolean; missing: number } | null {
  if (!WINDOW_PARTS.has(id)) return null;
  const zc = zerosContext(c), drawn = (k: number) => windowSpans(c, k);
  const at = (k: number, x: number) => drawn(k).reduce<Span | null>((b, w) => !b || Math.abs(w.x - x) < Math.abs(b.x - x) ? w : b, null);
  const parts: WindowPart[] = [];
  let missing = 0;
  const push = (k: number, x: number, margin: number, zerosW: number, z: (w: Span) => [number, number]) => {
    // The drawn window on the zeros one's axis: the same bay, its axis moved at most a quarter bay (the door-bay window moved 6 cm).
    const w = at(k, x); if (!w || Math.abs(w.x - x) > c.layout.bayWidthM / 4) { missing++; return; }
    const [z0, z1] = z(w); parts.push({ x: w.x, a0: w.x - w.hw - margin, a1: w.x + w.hw + margin, z0, z1, storey: k, zerosW, drawnW: 2 * w.hw });
  };
  if (id === 'juliet-balcony') {
    if (c.layout.storeys < 2) return { parts, fits: true, missing };
    const z = storeyZ(c, 1) + 0.05, zs = extrasGridOn() ? julietSpans(zc) : windowXs(zc).slice(0, 4).map(x => ({ x, hw: 0.6 }));
    for (const s of zs) push(1, s.x, JULIET_SIDE_M, 2 * s.hw, () => [z, z + 0.94]);
  } else if (id === 'flower-boxes') {
    const z = c.base + c.layout.groundM + 0.85; if (!c.layout.storeys) return { parts, fits: true, missing };
    const fit = flowerFitOn() ? windowSpans(zc, 0) : null;
    for (const x of windowXs(zc).slice(0, 4)) { if (fit && fit.some(w => Math.abs(w.x - x) < 0.01 && w.z0 < z - 0.5)) continue; push(0, x, 0.05, 1, w => [w.z0 - 0.25, w.z0 + 0.2]); }
  } else if (id === 'ground-flower-boxes') {
    const z = c.base + 0.95;
    if (flowerFitOn()) {
      if (zc.shopfront || !zc.groundLevel) return { parts, fits: true, missing };
      const doors = doorSpans(zc);
      for (const w of windowSpans(zc, -1).slice(0, 3)) { if (w.z0 < z - 0.05 || doors.some(d => Math.abs(w.x - d.x) < d.hw + 0.55)) continue; push(-1, w.x, 0.05, 1, d => [d.z0 - 0.22, d.z0 + 0.22]); }
    } else for (const x of windowXs(zc).slice(0, 3)) { if (doorX(zc) != null && Math.abs(x - (doorX(zc) as number)) < 0.8) continue; push(-1, x, 0.05, 1, d => [d.z0 - 0.22, d.z0 + 0.22]); }
  } else if (id === 'window-grilles') {
    if (extrasGridOn()) for (const w of grilleSpans(zc)) push(-1, w.x, 0, 2 * w.hw, d => [d.z0, d.z1]);
    else { const d = doorX(zc); for (const x of windowXs(zc).slice(0, 4)) { if (d != null && Math.abs(x - d) < 0.8) continue; push(-1, x, 0, 0.92, g => [g.z0, g.z1]); } }
  } else if (id === 'iron-balconies') {
    if (c.layout.storeys < 1) return { parts, fits: true, missing };
    const { on, rows } = ironBalconyPlaces(zc, r);
    for (const k of rows) windowSpans(zc, k).forEach((w, i, all) => { if (on(i, all.length)) push(k, w.x, 0.12, 2 * w.hw + 0.24, d => [d.z0 - 0.42, d.z0 + 0.92]); });
  }
  const byRow = new Map<number, WindowPart[]>();
  for (const q of parts) byRow.set(q.storey, [...byRow.get(q.storey) ?? [], q]);
  let fits = true;
  for (const row of byRow.values()) {
    row.sort((a, b) => a.a0 - b.a0);
    if (row[0].a0 < WINDOW_PART_GAP_M || row[row.length - 1].a1 > c.f.len - WINDOW_PART_GAP_M) fits = false;
    for (let i = 1; i < row.length; i++) if (row[i].a0 - row[i - 1].a1 < WINDOW_PART_GAP_M) fits = false;
  }
  return { parts, fits, missing };
}
/** Window parts dropped (lane C census): `id` when the drawn windows left no room, `id:no-window` when no zeros window it hung
 *  on is drawn. */
export const windowPartDrops: { record: null | ((c: ExtraContext, id: string) => void) } = { record: null };

/**
 * Parts meant to stand in front of a window's glass (lane C, 2026-12-12): the glass check (cutsGlass) leaves them alone.
 * The window-hung parts, window trim, bars and shutters that close over a window, an erker or oriel that is the window's
 * own projection, balcony glazing, scaffolding and ivy, and a house row's own glazing and sashes.
 */
export const FRONT_OF_WINDOW: ReadonlySet<string> = new Set([...WINDOW_PARTS, ...WINDOW_TRIM_COMPONENTS, 'school-window-bars', 'warehouse-shutters',
  'bay-window', 'read-bay', 'oriel', 'glass-balconies', 'historic-balcony-stack', 'scaffolding', 'climbing-ivy', 'row-glazing', 'row-sash', 'row-erker', 'row-balcony', 'row-warehouse-bay',
  'postwar-dark-erkers', 'postwar-white-erkers', 'postwar-brick-erkers', 'postwar-stair-glazing',
  // Integrator, 2026-12-12: parts that stand out from the wall along a floor line or at its foot and may pass in front of a
  // taller window (a balcony slab at a French window, a facade garden, a bench, a gallery, an entrance slab), and the crown,
  // which a top-storey head may run under (121 console cornices already did on four census tiles with the flags at 0).
  // Dropping them where the corrected windows reach them cost 202 balcony slabs and 148 crowns on those tiles.
  'balcony-slabs', 'geveltuin', 'bench', 'gallery-walkway', 'entrance-slab',
  'console-cornice', 'kroonlijst', 'white-fascia', 'cornice-brackets', 'corbel-roofline']);
/** How far a part may run onto a window's glass, across and up (m), before it counts as cutting it. */
export const GLASS_CUT_TOL_M = 0.03;
/** The glass of every window drawn on this wall (`c.openings` or `c.rowDress.windows`), ground row included, in wall coordinates. */
export function glassRects(c: ExtraContext): Span[] {
  const out: Span[] = [];
  if (c.rowDress?.windows?.length) {
    for (const w of rowWindowsOf(c)) out.push({ x: (w.x0 + w.x1) / 2, hw: (w.x1 - w.x0) / 2, z0: w.z0, z1: w.z1 });
    out.push(...windowSpans(c, -1));
  } else {
    for (let k = -1; k < c.layout.storeys; k++) out.push(...windowSpans(c, k));
  }
  return out;
}
/** Whether any of `tris` runs onto a window's glass by more than GLASS_CUT_TOL_M both across and up (triangle bounds). */
export function cutsGlass(c: ExtraContext, tris: readonly FlatTri[], rects: readonly Span[] = glassRects(c)): boolean {
  if (!rects.length) return false;
  const f = c.f;
  for (const t of tris) {
    let a0 = Infinity, a1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const p of t.p) { const a = (p[0] - f.x0) * f.ux + (p[1] - f.y0) * f.uy; a0 = Math.min(a0, a); a1 = Math.max(a1, a); z0 = Math.min(z0, p[2]); z1 = Math.max(z1, p[2]); }
    for (const w of rects) if (Math.min(a1, w.x + w.hw) - Math.max(a0, w.x - w.hw) > GLASS_CUT_TOL_M && Math.min(z1, w.z1) - Math.max(z0, w.z0) > GLASS_CUT_TOL_M) return true;
  }
  return false;
}
/** Set while zerosPlan runs: each wall records the parts that cut its (zeros) glass, so a replay keeps only those. */
let glassProbe = false;

/** A wall drawn under the window flags: its openings carry the zeros ones (facadeOpenings Openings.zeros) or a c19 head. */
const flaggedWall = (c: ExtraContext) => !!(c.openings?.zeros || c.openings?.c19Head);
/** The same wall as the flags at 0 see it. */
export function zerosContext(c: ExtraContext): ExtraContext {
  if (!flaggedWall(c)) return c;
  const { zeros, c19Head: _head, ...own } = c.openings!; void _head;
  return { ...c, openings: zeros ?? own };
}
/** What every wall would use with the flags at 0, from a scratch sink in the same budget state; nothing is drawn or recorded. */
type ZerosWall = { used: ReadonlySet<string>; trimTris: number; rooms: Readonly<Record<string, number>>; cuts: ReadonlySet<string> };
function zerosPlan(contexts: readonly ExtraContext[], sink: ExtraSink, single: boolean): ZerosWall[] {
  const scratch = new ExtraSink(sink.budget);
  (scratch.tris as FlatTri[]).length = sink.tris.length; scratch.boxes = sink.boxes;
  if (streetDressed.has(sink)) streetDressed.add(scratch);
  const record = extraUsage.record, built = extraUsage.built, probe = projectionProbe.sink, drops = windowPartDrops.record;
  extraUsage.record = null; extraUsage.built = null; projectionProbe.sink = undefined; windowPartDrops.record = null; glassProbe = true;
  try {
    const zc = contexts.map(zerosContext);
    return (single ? [dressSingle(zc[0], scratch, null)] : dressBuilding(zc, scratch, null))
      .map(st => ({ used: new Set(st.used), trimTris: st.trim ?? 0, rooms: st.rooms ?? {}, cuts: st.cuts ?? new Set<string>() }));
  } finally { extraUsage.record = record; extraUsage.built = built; projectionProbe.sink = probe; windowPartDrops.record = drops; glassProbe = false; }
}
type Replay = ZerosWall | null;

/** Give every supported face its defining assembly before spending on optional trim. */
export function buildingWallExtras(contexts: readonly ExtraContext[], sink: ExtraSink): readonly (readonly string[])[] {
  // `?stoops=1` (canalStoops.ts): a stated stoop is the only difference it makes. The walls dress as they would with no
  // stoop stated (same order, budgets and dice), then each stoop and its raised door are drawn on their own allowance.
  // Dressed first, the stoop wall had spent the building budget before the other walls, so they won different dice
  // parts (blind read 2026-12-12, Singel 296: shutters, flower boxes and a doorcase the photo does not have).
  const stoops = stoopsOn() ? contexts.filter(c => c.stoop) : [];
  const dressed = stoops.length ? contexts.map(c => withoutStoop(c, liftOf(c))) : contexts;
  const states = dressBuilding(dressed, sink, dressed.some(flaggedWall) ? zerosPlan(dressed, sink, false) : null);
  for (const c of stoops) statedStoopAfter(c, sink);
  return states.map(st => st.used);
}
/** The doors' steps, after everything else and on their own allowance (doorFoot.ts): no wall dresses differently for them. `used`: each wall's parts. */
export function buildingDoorFeet(contexts: readonly ExtraContext[], used: readonly (readonly string[])[], sink: ExtraSink): void {
  const outer = sink.budget;
  contexts.forEach((c, i) => {
    const doors = isStreetWall(c) ? doorSpans(c) : [], before = sink.tris.length;
    if (!doors.length) return;
    sink.budget = before + doors.length * DOOR_FOOT.tris;
    doorFeet(c, sink, doors, used[i] ?? []);
    if (sink.tris.length > before) extraUsage.built?.('door-foot', 'stoop', sink.tris.slice(before));
  });
  sink.budget = outer;
}
/** A context as it is with no stoop stated: no `stoop`, no pavement reach, no register-forced stoop. */
function withoutStoop(c: ExtraContext, lift: ExtraContext['liftDoorFrame'] | null): ExtraContext {
  if (!c.stoop) return c;
  const { stoop: _s, stoopReachM: _r, registerForce, ...rest } = c;
  const forced = registerForce?.filter(id => id !== 'stoop');
  return { ...rest, ...(forced?.length ? { registerForce: forced } : {}), ...(lift ? { liftDoorFrame: lift } : {}) };
}
/** Where the stoop wall's raised door will stand (round 3): its door-frame parts frame it. */
function liftOf(c: ExtraContext): ExtraContext['liftDoorFrame'] | null {
  if (!c.stoop || !stoopDoorOn()) return null;
  const g = genericStoopPlan(c);
  return g ? raisedDoorSpan(c, c.base + g.plan.landing.top) : null;
}
/** A stated stoop draws before the first door-frame part, which has to know whether the stoop raised the door. */
function stoopBeforeDoorFrame(list: readonly WallComponent[], c: ExtraContext): readonly WallComponent[] {
  if (!c.stoop || !stoopDoorOn()) return list;
  const stoop = list.findIndex(comp => comp.id === 'stoop'), frame = list.findIndex(comp => comp.group === 'door-frame');
  return stoop < 0 || frame < 0 || stoop < frame ? list : [...list.slice(0, frame), list[stoop], ...list.slice(frame, stoop), ...list.slice(stoop + 1)];
}
/** Walls whose drawn stoop raised the door the plain way (`raisedDoor`), so the parts drawn after it frame that door. */
const plainlyRaised = new WeakSet<ExtraContext>();
/** Where the default stoop's door stands (stoopDoorStep.ts `raisedDoor`: the painted door's whole width on the landing). */
function plainLiftOf(c: ExtraContext): ExtraContext['liftDoorFrame'] | null {
  const lift = liftOf(c);
  return lift && { z0: lift.z0, z1: lift.z1 };
}
/** The stoop wall's allowance for its stoop alone (`?stoops=1`): what a street wall plus its stoop share had. */
export const STATED_STOOP_ALLOWANCE = EXTRA_BUDGET.wall + EXTRA_BUDGET.stoopWall;
function statedStoopAfter(c: ExtraContext, sink: ExtraSink): void {
  const outer = sink.budget, before = sink.tris.length;
  if (sink.contact) { sink.contact.base = c.base; sink.contact.crown = false; }
  // A small explicit caller budget (below a building's) stays the cap.
  sink.budget = outer >= EXTRA_BUDGET.building ? sink.tris.length + STATED_STOOP_ALLOWANCE : outer;
  if (specStoopExtra(c, sink) && stoopDoorOn()) {
    // The raised door is the house's own door design (stoopDoorStep.ts raisedDoorDesigned), on its own room.
    const g = genericStoopPlan(c);
    if (outer >= EXTRA_BUDGET.building) sink.budget = sink.tris.length + RAISED_DOOR_DESIGN.tris;
    if (g) raisedDoorDesigned(c, sink, c.base + g.plan.landing.top);
  }
  sink.budget = outer;
  if (sink.tris.length > before) extraUsage.built?.('stoop', 'stoop', sink.tris.slice(before));
}
function dressBuilding(contexts: readonly ExtraContext[], sink: ExtraSink, replay: Replay[] | null): DressingState[] {
  const original = sink.budget, baseline = Math.min(original, EXTRA_BUDGET.building);
  // A spec stoop's wall (K-stoep #360) dresses right after the defining walls, before the budget is spent elsewhere.
  const ordered = contexts.map((c, i) => ({ c, i, replay: replay?.[i] ?? null, state: { used: [], groups: new Set<string>(), spent: 0 } as DressingState }))
    .sort((a, b) => Number(definingWall(b.c)) - Number(definingWall(a.c)) || Number(!!b.c.stoop) - Number(!!a.c.stoop) || a.i - b.i);
  const definingCount = ordered.filter(({ c }) => definingWall(c)).length;
  // Small explicit caller budgets still mean small budgets. Extra capacity is for supported
  // multi-face buildings, and is never available to their optional ornaments.
  sink.budget = original >= EXTRA_BUDGET.building && definingCount > 1
    ? Math.min(DEFINING_BUILDING_CEILING, Math.max(original, definingCount * EXTRA_BUDGET.wall)) : original;
  for (const { c, state, replay } of ordered) if (definingWall(c)) dressWall(c, sink, state, 'defining', replay);
  sink.budget = Math.max(sink.tris.length, baseline);
  // House rows (lane R): a series member's street wall carries its stated heads and cornice (EXTRA_BUDGET.rowWall);
  // without a row dressing the building budget is unchanged.
  const rowWalls = ordered.filter(({ c }) => (c.rowDress || c.designMember || c.postwarKit || c.postwarFront) && isStreetWall(c)).length;
  // Stated joinery (row-sash, round 5) draws every upper window's frame and bars: its walls get that much more.
  const glazed = ordered.filter(({ c }) => c.rowDress?.glazing && isStreetWall(c)).length * EXTRA_BUDGET.rowGlazing;
  const stacks = ordered.filter(({ c }) => (c.postwarFront?.balcony || c.postwarFront?.read) && isStreetWall(c)).length * EXTRA_BUDGET.balconyStacks;
  // Stated 3D warehouse bays (row-warehouse-bay): scale budget by sub-fronts x sideBays so 7-bay warehouses (sideBays: 3)
  // and 5-gable pands never overflow and roll back their 3D frames, arches, sills, shutters and railings.
  const warehouseBays = ordered.filter(({ c }) => c.rowDress?.warehouseBays?.length && isStreetWall(c)).reduce((n, { c }) => n + c.rowDress!.warehouseBays!.reduce((m, w) => m + Math.max(1, w.sideBays ?? 1), 0), 0) * EXTRA_BUDGET.rowWarehouseBay;
  // A kinked front (Kinkerstraat 126-138: three street walls and a side street) spent the two-wall cap on its first walls,
  // and the gable axes' arch rings on its last wall never drew (round 4): the cap grows with the row walls past two.
  // Read bay windows (houseLine/readFronts.ts) come on top of the dice's trim, on the street walls that carry them.
  sink.budget += ordered.filter(({ c }) => c.readBay && isStreetWall(c)).length * EXTRA_BUDGET.readBay;
  if (rowWalls) sink.budget = Math.max(sink.budget, Math.min(sink.tris.length + rowWalls * EXTRA_BUDGET.rowWall + glazed + stacks + warehouseBays, EXTRA_BUDGET.building + Math.max(2, rowWalls) * EXTRA_BUDGET.rowWall + glazed + stacks + warehouseBays));
  // A HouseSpec's stated parts (route A fields, houseSpec/routeAFields.ts) dress on every wall before any wall's dice trim
  // spends the building budget: Weteringschans 171192's stated bands never reached its 6.3 m front after two short street
  // walls had spent it (lane WG step 3). Absent `statedFirst`, nothing changes.
  for (const { c, state, replay } of ordered) if (c.statedFirst?.length) dressWall(c, sink, state, 'stated', replay);
  // A terrace's bands likewise, on every street wall: a house of two street walls spent its allowance on the first one's
  // balconies and its other front broke the terrace's line (scripts/look/check-band-steps.ts).
  const bandWalls = ordered.filter(({ c }) => c.bandRun && !c.seriesId && isStreetWall(c));
  // A house with three street walls or more gets room for the bands on each: cut round its windows they spent the
  // allowance before the last front (0363100012113152).
  const beforeBands = sink.budget;
  if (bandWalls.length > 2) sink.budget = beforeBands + (bandWalls.length - 2) * EXTRA_BUDGET.bandWall;
  if (bandWalls.length > 1) for (const { c, state, replay } of bandWalls) dressWall(c, sink, state, 'bands', replay);
  sink.budget = Math.max(sink.tris.length, beforeBands);
  for (const { c, state, replay } of ordered) dressWall(c, sink, state, 'optional', replay);
  sink.budget = original;
  for (const { c, state } of ordered) extraUsage.record?.(c, state.used, state.spent);
  return contexts.map((_, i) => ordered.find(o => o.i === i)!.state);
}

/** Every wall extra this wall gets, in registry order, within the existing standalone budget. */
export function wallExtras(c: ExtraContext, sink: ExtraSink): string[] {
  const replay: Replay = flaggedWall(c) ? zerosPlan([c], sink, true)[0] : null;
  return dressSingle(c, sink, replay).used;
}
function dressSingle(c: ExtraContext, sink: ExtraSink, replay: Replay): DressingState {
  const state: DressingState = { used: [], groups: new Set(), spent: 0 };
  dressWall(c, sink, state, 'all', replay);
  extraUsage.record?.(c, state.used, state.spent);
  return state;
}

/**
 * Register-stated components (facade/registerRecipe.ts `registerForce`) dress first, after a defining assembly. In
 * registry order a forced part (dice 1) still came after the dice-won crown, door and trim that spent the wall's
 * budget or took its group: forced alone it drew on 4 of 40 test walls (iron balconies), 6 (corner pilasters), 8 (bay
 * window), 15 (console cornice, beaten by a dice kroonlijst) (lane register-extras 2026-11-10). Without a forced id
 * the order, and so every wall, is unchanged.
 */
export function registerFirst<T extends { id: string }>(components: readonly T[], force: readonly string[] | undefined, keepFirst: boolean): readonly T[] {
  if (!force?.length) return components;
  const stated = new Set(force), head = keepFirst ? components.slice(0, 1) : [], rest = keepFirst ? components.slice(1) : components;
  return [...head, ...rest.filter(comp => stated.has(comp.id)), ...rest.filter(comp => !stated.has(comp.id))];
}

/**
 * One design per run (`?runDesign=1`, look/runDesign.ts): a run member's crown parts dress right after its defining
 * assembly and stated parts, before the per-house dice parts. Late in registry order a run's one crown roll lost the
 * wall budget on some members (Brederodestraat 32-60: the gutter on 21 of 55, the rest spent on balconies and boxes).
 * The budget is unchanged; a per-house part that no longer fits drops instead. Without a crown seed: unchanged.
 */
/** Run bands (ExtraContext.bandRun) dress before the other dice parts: a terrace's shared stripes must not lose the
 *  budget to one member's flower boxes, or the line breaks at that house (note 85ec8220). */
export function runBandsFirst<T extends { id: string }>(components: readonly T[], c: Pick<ExtraContext, 'bandRun' | 'seriesId'>): readonly T[] {
  if (!c.bandRun || c.seriesId) return components;
  return [...components.filter(k => RUN_BAND_IDS.has(k.id)), ...components.filter(k => !RUN_BAND_IDS.has(k.id))];
}
export function crownFirst<T extends { id: string; group?: string }>(components: readonly T[], c: Pick<ExtraContext, 'crownSeed' | 'seriesId' | 'registerForce'>, keepFirst: boolean): readonly T[] {
  if (!c.crownSeed || c.seriesId) return components;
  const stated = new Set(c.registerForce ?? []), head = keepFirst ? components.slice(0, 1) : [], rest = keepFirst ? components.slice(1) : components;
  return [...head, ...rest.filter(comp => stated.has(comp.id)), ...rest.filter(comp => !stated.has(comp.id) && comp.group === 'crown'), ...rest.filter(comp => !stated.has(comp.id) && comp.group !== 'crown')];
}

/**
 * Design units: the parts a segment member's street wall may draw. Each repeats on every window, storey or plot, so with the
 * row budget the whole segment carries one design; per-window dice parts (balconettes, flower boxes, anchors, bands,
 * scaffolding, dishes) are dropped rather than landing on one or two windows.
 */
export const DESIGN_MEMBER_COMPONENTS: ReadonlySet<string> = new Set(['kroonlijst', 'console-cornice', 'corbel-roofline', 'white-fascia', 'cornice-brackets', 'gutter',
  'door-surround', 'brick-door-arch', 'door-pediment', 'window-sills', 'white-lintels', 'stucco-hoods', 'white-window-frames', 'eared-surrounds', 'floor-cornices',
  'string-courses', 'stone-plinth-band', 'rusticated-plinth', 'plinth', 'stoop', 'double-stoop']);

/**
 * `replay` (the window flags on): the parts the flags at 0 drew on this wall (zerosPlan) and the wall as they see it.
 * Every part but window trim draws iff it drew there, with the room it had there (a part the zeros budget cut short, or
 * that sized itself to the room, comes out alike), placed on the drawn openings and dropped if it then cuts their glass
 * where it did not with the flags at 0;
 * window trim rolls as ever on the wall's own openings, within the triangles the zeros trim drew on the wall, so the
 * flags neither crowd a part out nor add triangles.
 */
function dressWall(c: ExtraContext, sink: ExtraSink, state: DressingState, phase: 'all' | 'defining' | 'stated' | 'bands' | 'optional', replay: Replay = null): void {
  const { used, groups } = state, beforeWall = sink.tris.length;
  // Contact shade (`?contactShade=1`, wallShadeGrid.ts): the parts drawn below register on this wall's base.
  if (sink.contact) { sink.contact.base = c.base; sink.contact.crown = false; }
  const street = isStreetWall(c), period = c.period ?? c.style, outer = sink.budget;
  const reserve = street || streetDressed.has(sink) ? 0 : EXTRA_BUDGET.streetReserve;
  const remaining = Math.max(0, (street ? (c.rowDress || c.designMember || c.postwarKit || c.postwarFront ? EXTRA_BUDGET.rowWall + (c.rowDress?.glazing ? EXTRA_BUDGET.rowGlazing : 0) + (c.rowDress?.warehouseBays?.length ? c.rowDress.warehouseBays.reduce((m, w) => m + Math.max(1, w.sideBays ?? 1), 0) * EXTRA_BUDGET.rowWarehouseBay : 0) + (c.postwarFront?.balcony || c.postwarFront?.read ? EXTRA_BUDGET.balconyStacks : 0) : EXTRA_BUDGET.wall) + (c.stoop ? EXTRA_BUDGET.stoopWall : 0) + (c.readBay ? EXTRA_BUDGET.readBay : 0) : EXTRA_BUDGET.sideWall) - state.spent);
  sink.budget = Math.max(sink.tris.length, Math.min(outer - reserve, sink.tris.length + remaining));
  if (replay) sink.budget = Number.MAX_SAFE_INTEGER;
  const kept = (id: string) => !replay || replay.used.has(id);
  // shopPilaster (shopVerticals.ts, notes 62d018c1, a775e12d): on a shopfront wall a pilaster, fin or quoin stops at the
  // shop board's cap, as the crown does (shopCornice.ts). null: drawn as before.
  const shopFloor = (id: string) => {
    const cap = shopBoardCapTop(c.base, c.layout.groundM);
    return shopVerticalFloor(id, c.shopfront && c.groundLevel, cap) ?? shopSignClearFloor(id, c.shopfront && c.groundLevel, cap);
  };
  // One part drawn outside the loop: in a replay with the room it had with the flags at 0, placed on the drawn openings
  // and dropped if it then cuts their glass (glassKept); that room recorded.
  const part = (id: string, draw: () => void): boolean => {
    const before = sink.tris.length, boxesBefore = sink.boxes, contactBefore = sink.contactMark(), room = sink.room();
    if (replay) sink.budget = before + (replay.rooms[id] ?? 0);
    draw();
    if (replay) sink.budget = Number.MAX_SAFE_INTEGER;
    if (sink.tris.length > before && !glassKept(id, before)) { sink.rollback(before, boxesBefore, contactBefore); return false; }
    if (sink.tris.length > before) (state.rooms ??= {})[id] = room;
    return sink.tris.length > before;
  };
  /** Lane C: a zeros run notes the parts that cut its glass; a replay drops a part that cuts the drawn glass where its zeros
   *  self did not (a band left at the zeros sill line, a pilaster in a pier the wider window closed), counted as `id:glass`. */
  const glassKept = (id: string, before: number): boolean => {
    if (FRONT_OF_WINDOW.has(id) || !(glassProbe || replay)) return true;
    const cut = cutsGlass(c, sink.tris.slice(before));
    if (glassProbe) { if (cut) (state.cuts ??= new Set()).add(id); return true; }
    if (!cut || replay!.cuts.has(id)) return true;
    windowPartDrops.record?.(c, `${id}:glass`);
    return false;
  };
  if(phase!=='optional'&&phase!=='stated'&&phase!=='bands'&&street&&c.recipe?.shopCanopy&&(!c.onlyExtras||c.onlyExtras.includes('continuous-shop-canopy'))&&kept('continuous-shop-canopy')){
    if(part('continuous-shop-canopy',()=>continuousShopCanopy(c,sink))){used.push('continuous-shop-canopy');groups.add('door-frame');}
  }
  if(c.groundFrontageActive){
    // The wall layer owns the cut portal, panes and frames; stock door dressing would float over it.
    sink.budget=outer;if(street)streetDressed.add(sink);state.spent+=sink.tris.length-beforeWall;return;
  }
  const raisedEntry = street && !!(c.recipe?.entranceAssembly || c.recipe?.groundAssembly === 'tall-side-entry') && !c.shopfront;
  if (raisedEntry && phase !== 'optional' && phase !== 'stated' && phase !== 'bands' && kept(`${c.recipe!.entranceAssembly ?? c.recipe!.groundAssembly}-entrance`)) {
    const entrance = `${c.recipe!.entranceAssembly ?? c.recipe!.groundAssembly}-entrance`;
    if (part(entrance, () => { if(c.recipe?.groundAssembly === 'tall-side-entry') canalSideEntrance(c,sink);
      else if (c.recipe?.entranceAssembly === 'raised-plain') raisedPlainEntrance(c, sink);
      else raisedPilasterEntrance(c, sink); })) { used.push(`${c.recipe!.entranceAssembly ?? c.recipe!.groundAssembly}-entrance`); groups.add('door-frame'); groups.add('stoop'); }
  }
  if (phase !== 'defining' && phase !== 'stated' && phase !== 'bands' && street && !raisedEntry && c.recipe?.facadeAssembly !== 'stacked-iron-balcony' && c.recipe && (!c.onlyExtras || c.onlyExtras.includes('pale-masonry-accents')) && kept('pale-masonry-accents') && hash01(`${c.id}:pale-masonry-accents`) < (c.recipe.trim?.quoins ?? 0)) {
    if (part('pale-masonry-accents', () => { sink.floorZ = shopFloor('pale-masonry-accents'); paleMasonryAccents(c, sink); sink.floorZ = null; })) used.push('pale-masonry-accents');
  }
  // Local assemblies spend their limited relief budget on their defining trim first.
  const assembly = c.recipe?.facadeAssembly === 'stacked-open-balcony';
  const historicAssembly = c.recipe?.facadeAssembly === 'stacked-iron-balcony';
  const defaultComponents = c.recipe?.trim ? PROFILE_COMPONENTS : WALL_COMPONENTS;
  const components = assembly ? [WALL_COMPONENTS.find(comp => comp.id === 'glass-balconies')!, ...defaultComponents.filter(comp => !['glass-balconies', 'balcony-slabs', 'gallery-walkway', 'vertical-fins'].includes(comp.id))] : historicAssembly ? [WALL_COMPONENTS.find(comp => comp.id === 'historic-balcony-stack')!, ...defaultComponents.filter(comp => !['historic-balcony-stack','iron-balconies','glass-balconies','balcony-slabs','gallery-walkway'].includes(comp.id))] : defaultComponents;
  for (const comp of stoopBeforeDoorFrame(runBandsFirst(crownFirst(registerFirst(components, c.registerForce, assembly || historicAssembly), c, assembly || historicAssembly), c), c)) {
    const definingComponent = assembly && comp.id === 'glass-balconies' || historicAssembly && comp.id === 'historic-balcony-stack';
    if (c.recipe?.balconyPolicy === 'assembly-only' && !definingComponent && (comp.group === 'balcony' || ['glass-balconies','balcony-slabs','gallery-walkway','brick-balcony','juliet-balcony'].includes(comp.id))) continue;
    if (c.recipe?.detailPolicy === 'architectural' && !definingComponent && !DEFINING_TRIM.has(comp.id) && !['door-surround','hoist-beam','wall-anchors'].includes(comp.id)) continue;
    if (definingComponent && c.assemblyOwner === false) continue;
    if (c.onlyExtras && !c.onlyExtras.includes(comp.id)) continue;
    if (c.notHome && HOME_EXTRAS.has(comp.id) && !c.registerForce?.includes(comp.id)) continue;
    // The post-1965 kit owns its walls' balconies: the dice slabs and glass stacks give way to the read (or none).
    if (c.postwarKit && (comp.group === 'balcony' || comp.id === 'gallery-walkway') && !POSTWAR_COMPONENT_IDS.has(comp.id)) continue;
    // A generated post-war block's drawn front takes the place of these dice (a register-stated part, or a street recipe's own balcony stack, still draws).
    if (c.postwarFront && !definingComponent && (POSTWAR_FRONT_REPLACES.has(comp.id) || (c.postwarFront.bareTop && comp.id === 'white-fascia')) && !c.registerForce?.includes(comp.id)) continue;
    // A diced erker on the balconies' axis covered the window behind them (Overtoom, pand 0363100012163406).
    if (c.readBalconies?.length && (comp.id === 'bay-window' || comp.id === 'oriel') && !c.registerForce?.includes(comp.id)) continue;
    if (c.readBay !== undefined && (comp.id === 'bay-window' || comp.id === 'oriel') && !c.registerForce?.includes(comp.id)) continue;
    // A street photo's balcony read owns the wall's balconies: nothing diced beside or instead of it.
    if (c.readBalconies && !definingComponent && (comp.group === 'balcony' ? !(comp.id === 'iron-balconies' && c.readBalconies.length) : comp.id === 'brick-balcony' && !c.readBalconies.length)) continue;
    if (phase === 'defining' && !definingComponent || phase === 'optional' && definingComponent) continue;
    if (c.designMember && !DESIGN_MEMBER_COMPONENTS.has(comp.id)) continue;
    if ((c.loneInRow && LONE_BAND_IDS.has(comp.id) || c.runStated && RUN_BAND_IDS.has(comp.id)) && !c.registerForce?.includes(comp.id) && !c.statedFirst?.includes(comp.id)) continue;
    // A spec's stated parts (`statedFirst`) dress in their own pass; a later pass never draws one twice.
    if (phase === 'stated' ? !c.statedFirst?.includes(comp.id) : phase === 'bands' ? !RUN_BAND_IDS.has(comp.id) || used.includes(comp.id) : (c.statedFirst || c.bandRun) && used.includes(comp.id)) continue;
    // Ornaments follow the building's period; street furniture (a stoop, a hoist beam) also its
    // layout style, so a 19th-century house laid out as a canal house keeps its stoop.
    const as = comp.styles.includes(period) ? period : !ATOMIC.has(comp.id) && comp.styles.includes(c.style) ? c.style : null;
    if (raisedEntry && !(historicAssembly && comp.id === 'historic-balcony-stack') && !RAISED_ENTRY_COMPONENTS.has(comp.id)) continue;
    if (raisedEntry && ['corner-pilasters','ground-flower-boxes','flower-boxes'].includes(comp.id)) continue;
    // Feedback 4f450835 (Van Baerlestraat above Cecilia Beauty, pand 0363100012155335, "texture fighting here"): the
    // first-floor iron balconies (slab at the sill) and the dice flower boxes (box at the same sill) filled the same place
    // and flickered. A wall whose sills carry iron balconies gets no flower boxes; a stated box (registerForce) still draws.
    if (comp.id === 'flower-boxes' && used.includes('iron-balconies') && !c.registerForce?.includes('flower-boxes')) continue;
    if (raisedEntry && c.recipe?.entranceAssembly === 'raised-pilaster' && ['string-courses','floor-cornices','pale-masonry-accents'].includes(comp.id)) continue;
    // A register-stated component (hoist beam, stoop, cornice...) on a canal or 19th-century house is drawn even where the dice table lists another period.
    const stated = !as && !!c.registerForce?.includes(comp.id) && (period === 'canal' || period === 'c19' || comp.id === 'iron-balconies' && !!c.readBalconies?.length) ? period : null;
    const asStyle = as ?? stated;
    // Lane C: with the window flags on, a part that is not window trim draws iff the flags at 0 drew it here (replay); where
    // it goes is its own placement against the drawn openings (canal-front-row: a string course left at the zeros sill ran
    // across the taller window's glass).
    const forced = !!replay && !WINDOW_TRIM_COMPONENTS.has(comp.id);
    if (!asStyle || (comp.street && !street) || (!forced && comp.group && groups.has(comp.group))) continue;
    if (forced && (!replay!.used.has(comp.id) || used.includes(comp.id))) continue;
    // Feedback 44bcbb1e: no diced flag on a house (shopProps/flags.ts noHouseFlagDiceOn); a register-stated one still draws.
    if (comp.id === 'house-flag' && !c.registerForce?.includes(comp.id) && noHouseFlagDiceOn()) continue;
    // House rows: a series member rolls once per component on its series (one design per series, every wall alike).
    // One design per run (`?runDesign=1`): a run member's crown (cornice, brackets, fascia...) rolls on its run, in the
    // zeros replay and the drawn pass alike (both dress this context); a stated crown (registerForce) still wins below.
    const runCrown = comp.group === 'crown' && !!c.crownSeed && !c.seriesId;
    const runBand = !!c.bandRun && !c.seriesId && RUN_BAND_IDS.has(comp.id);
    const seed = runCrown ? c.crownSeed! : runBand ? c.bandRun!.seed : c.seriesId ?? c.id;
    const roll = comp.wide || WIDE.has(comp.id) || c.seriesId || runCrown || runBand ? hash01(`${seed}:${comp.id}`) : hash01(`${seed}:${c.wallKey}:${comp.id}`);
    const localChance = RECIPE_TRIM_KEYS[comp.id] && c.recipe?.trim?.[RECIPE_TRIM_KEYS[comp.id]];
    let chance = (assembly && comp.id === 'glass-balconies' || historicAssembly && comp.id === 'historic-balcony-stack') ? 1 : typeof localChance === 'number' ? localChance : chanceFor(comp.p, asStyle);
    if (comp.id === 'door-surround' && c.recipe?.period === 'c19' && c.recipe.trimDensity !== 'ornate') chance *= .85;
    if (comp.id === 'wall-anchors' && c.recipe && c.recipe.trimDensity !== 'ornate') chance *= .15;
    // Lane C pass 3b (`?c19Windows=1`): a generic c19 pand's white heads follow its window design, not their own dice:
    // a white lintel over a stone-flat head, a keystone in a keystoned brick arch, no hood over any design.
    const c19Head = c.openings?.c19Head;
    if (c19Head && (comp.id === 'stucco-hoods' || comp.id === 'white-lintels')) chance = comp.id === 'white-lintels' && (c19Head.head === 'stone-flat' || c19Head.keystone) ? 1 : 0;
    if (c.registerForce?.includes(comp.id)) chance = 1;
    if (!forced && roll >= chance) continue;
    const before = sink.tris.length, boxesBefore = sink.boxes, atomic = comp.atomic ?? ATOMIC.has(comp.id), contactBefore = sink.contactMark();
    if (atomic) sink.begin();
    if (sink.contact) sink.contact.crown = comp.group === 'crown';
    const trim = !!replay && !forced;
    const r = hash01(`${seed}:${comp.id}:v`);
    // A part that hangs on a window takes the drawn window's size (windowPartPlan), or is dropped when it no longer fits.
    const onWindow = forced && WINDOW_PARTS.has(comp.id) && flaggedWall(c);
    const plan = onWindow ? windowPartPlan(comp.id, c, r)! : null;
    if (plan && (!plan.fits || !plan.parts.length)) { if (atomic) sink.commit(); if (sink.contact) sink.contact.crown = false; windowPartDrops.record?.(c, plan.fits ? `${comp.id}:no-window` : comp.id); continue; }
    if (trim) sink.budget = sink.tris.length + Math.max(0, replay!.trimTris - (state.trim ?? 0));
    else if (forced) sink.budget = sink.tris.length + (replay!.rooms[comp.id] ?? 0);
    const room = sink.room();
    // A door-frame part on a stoop wall frames the raised door (the same primitives, so the same triangles): the lift
    // `?stoops=1` planned, else the door the drawn stoop just raised (feedback 4e6f7a9b: the surround's lintel crossed the
    // raised door at the painted door's height).
    const lift = comp.group !== 'door-frame' ? null : c.liftDoorFrame ?? (plainlyRaised.has(c) ? plainLiftOf(c) : null);
    const cc = lift ? { ...c, doorAt: lift } : c;
    sink.floorZ = shopFloor(comp.id);
    comp.build(onWindow ? { ...cc, windowFit: true } : cc, sink, r);
    sink.floorZ = null;
    if (replay) sink.budget = Number.MAX_SAFE_INTEGER;
    if (sink.contact) sink.contact.crown = false;
    if (atomic && !sink.commit()) continue;
    // A crown that comes down over a shop's board is left out (shopCornice.ts, feedback 78e22104: the white fascia of a
    // 3.12 m souvenir kiosk hid the top half of SOUVENIRS). `?shopCornice=0` keeps it.
    if (comp.group === 'crown' && c.shopfront && sink.tris.length > before && shopCorniceRuleOn()
      && crownOverShopBoard(sink.tris.slice(before).map(t => Math.min(t.p[0][2], t.p[1][2], t.p[2][2])), c.base, c.layout.groundM)) {
      sink.rollback(before, boxesBefore, contactBefore);
      continue;
    }
    if (sink.tris.length > before && !glassKept(comp.id, before)) { sink.rollback(before, boxesBefore, contactBefore); continue; }
    if (WINDOW_TRIM_COMPONENTS.has(comp.id)) state.trim = (state.trim ?? 0) + sink.tris.length - before;
    else if (sink.tris.length > before) (state.rooms ??= {})[comp.id] = room;
    if (sink.tris.length > before) { used.push(comp.id); if (comp.group) groups.add(comp.group); extraUsage.built?.(comp.id, comp.group, sink.tris.slice(before)); }
  }
  sink.budget = outer;
  if (street) streetDressed.add(sink);
  state.spent += sink.tris.length - beforeWall;
}

export function roofExtras(c: RoofContext, sink: ExtraSink): string[] {
  const used: string[] = [];
  for (const comp of ROOF_COMPONENTS) {
    if (c.notHome && HOME_EXTRAS.has(comp.id)) continue;
    if (!comp.styles.includes(c.style) || hash01(`${c.id}:${comp.id}`) >= comp.p) continue;
    const before = sink.boxes;
    comp.build(c, sink, hash01(`${c.id}:${comp.id}:v`));
    if (sink.boxes > before) used.push(comp.id);
  }
  return used;
}

export const COMPONENT_COUNT = WALL_COMPONENTS.length + ROOF_COMPONENTS.length;
