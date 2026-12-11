/**
 * Run evidence from the wall readings the project already holds (lane wall-runs-20261211, part 2): HouseSpec walls,
 * block-face palettes and judged district rows, as `RunReading`s for wallFamilies.ts runEvidence. Offline only
 * (scripts/look/build-wall-rows.ts reads the files and stamps `runWalls`); the game never loads this module.
 *
 * Each reading is the colour its own source draws, so a run and the house that carries the reading agree on screen:
 *  - a HouseSpec wall goes through the spec's own rule (houseSpec/decorate.ts specWallColour: specWallSource's trim
 *    misread, specWallDisplay's lift, the pale-warm guard; a photo-read render below RENDER_MIN_L draws RENDER_HEX). A
 *    guarded wall (the spec house keeps its period colour) is no reading.
 *  - a block-face house: its placement's palette brick as resolvePlacement layers it (paletteOverrides over the strip's
 *    measuredPalette), or a design house's own palette brick. A house that states neither (the type palette's default)
 *    is no reading: that colour is the type's, not the photo's.
 *  - a judged row-front wall: its hex.
 * The family: a stated finish decides paint against brick (stucco / painted -> the paint family nearest by lightness;
 * brick -> the brick family nearest), else the reading's own colour (wallFamilyOf).
 */
import { readRender, RENDER_HEX, RENDER_MIN_L, specWallColour, type HouseSpecView } from '../houseSpec/decorate.ts';
import { hexToOklab } from '../houseSpec/wallColour.ts';
import { PAINTED_FAMILIES, rgbOf, wallFamilyOf, type RunReading, type WallFamily } from './wallFamilies.ts';

const HEX = /^#[0-9a-f]{6}$/i;
type Finish = 'brick' | 'paint' | null;

/** The family of a reading under a stated finish (null: the colour alone). */
export function readingFamily(hex: string, finish: Finish): WallFamily {
  const f = wallFamilyOf(rgbOf(hex)), L = hexToOklab(hex)[0];
  if (finish === 'paint' && !PAINTED_FAMILIES.has(f)) return L >= 0.72 ? 'light-paint' : L < 0.42 ? 'dark-paint' : 'grey-render';
  if (finish === 'brick' && PAINTED_FAMILIES.has(f)) return L < 0.42 ? 'dark-brick' : 'brown-brick';
  return f;
}
const finishOfMaterial = (m: unknown): Finish =>
  m === 'brick' ? 'brick' : m === 'stucco' || m === 'painted-brick' || m === 'painted' || m === 'render' ? 'paint' : null;

/** A HouseSpec view's wall as run evidence, or null (no wall, or the spec's guard keeps the period colour). */
export function specRunReading(view: HouseSpecView, props: Record<string, unknown> = {}): RunReading | null {
  if (!view.wallHex || !HEX.test(view.wallHex)) return null;
  let drawn = specWallColour(view, props);
  if (readRender(view) && (!drawn || hexToOklab(drawn)[0] < RENDER_MIN_L)) drawn = RENDER_HEX;
  if (!drawn) return null;
  const src = view.src?.wallHex;
  return { hex: drawn.toLowerCase(), family: readingFamily(drawn, finishOfMaterial(view.wallMaterial)), tier: src === 'reviewed' || src === 'author' ? 'spec-reviewed' : 'spec-measured' };
}

type Palette = { brick?: unknown; wallMaterial?: unknown } | undefined;
/** A block-face intent's house (scripts/block-face/faces/<face>/intent.json `houses[]`), the fields read here. */
export type FaceHouse = { pandId?: string; design?: { palette?: Palette }; type?: { paletteOverrides?: Palette; measuredPalette?: Palette } };
/** A block-face house's own palette brick as run evidence, or null (it states none). */
export function faceRunReading(h: FaceHouse): RunReading | null {
  const own = h.design?.palette, over = h.type?.paletteOverrides, measured = h.type?.measuredPalette;
  const hex = [own?.brick, over?.brick, measured?.brick].find((v): v is string => typeof v === 'string' && HEX.test(v));
  if (!hex) return null;
  return { hex: hex.toLowerCase(), family: readingFamily(hex, finishOfMaterial(own?.wallMaterial ?? over?.wallMaterial)), tier: 'face' };
}

/** A row-front record's judged wall (public/data/front-records/row-front.json `records[].wall`), or null. */
export function judgedRunReading(wall: { hex?: unknown; source?: unknown; finish?: unknown } | undefined): RunReading | null {
  if (!wall || typeof wall.hex !== 'string' || !HEX.test(wall.hex)) return null;
  return { hex: wall.hex.toLowerCase(), family: readingFamily(wall.hex, finishOfMaterial(wall.finish)), tier: 'judged-row' };
}
