/**
 * Lean face pipeline, round 3: the front read (pure). One cheap model call per face reads, per plot, two inputs the
 * strip measurement code gets wrong, on a ruler-marked crop of the face's top:
 *   - the wall family by eye (David 2026-11-14, wall colour by judgement): red-orange, red-brown, brown, yellow, dark or
 *     painted. The measured colour is then kept inside that family (wallFit.ts `family`); the model never writes a hex.
 *   - the cornice line: where the front wall's crowning cornice or gutter ends and the roof begins. The skyline reads the
 *     top of whatever stands against the sky, which on a front with a visible roof slope over the cornice is the roof
 *     ridge, a dormer or bare branches (schuyt-18-34: skyline 11.8-13.2 m, cornice 11.05 m; nassau-145-152: 15.7-17.2 m,
 *     cornice 15.0-15.5 m; the lane-authored faces' measured eaves are the answer key, calibrate-front-read.ts).
 * The call and its images are scripts/block-face/lean/front-read.ts.
 */
import {labToRgb, rgbToLab, type Rgb} from '../../look/brickTone.ts';
import {toHex} from '../wallColour.ts';

export const WALL_FAMILIES = ['red-orange', 'red-brown', 'brown', 'yellow', 'dark', 'painted'] as const;
export type WallFamily = typeof WALL_FAMILIES[number];

/**
 * Each family as a box in CIE Lab cylinder coordinates (L*, chroma C*, hue angle in degrees), as photographed on a
 * neutral (white-balanced) day. `painted` has no box: paint can be any colour, the measurement stands.
 * Set from the lane-authored palettes David liked: schuyt-18-34's red-orange fronts (#9a6a50..#a87a5a: L* 48-55,
 * C* 26-33, hue 53-60), bilder-236022-167243's red-brown (#5a3a30, #4e3027: L* 23-28, C* 17-18, hue 42-43) and
 * nassau-145-152's subdued red-brown and tan (#886957, #957d73: C* 12-18).
 */
export const FAMILY_BOX: Record<Exclude<WallFamily, 'painted'>, {L: [number, number]; C: [number, number]; hue: [number, number]}> = {
  'red-orange': {L: [40, 62], C: [24, 45], hue: [35, 62]},
  'red-brown': {L: [22, 46], C: [12, 34], hue: [28, 58]},
  brown: {L: [24, 52], C: [8, 24], hue: [50, 80]},
  yellow: {L: [55, 82], C: [18, 48], hue: [68, 98]},
  dark: {L: [8, 30], C: [0, 12], hue: [0, 360]},
};

const lch = (lab: readonly number[]) => ({L: lab[0], C: Math.hypot(lab[1], lab[2]), hue: (Math.atan2(lab[2], lab[1]) * 180 / Math.PI + 360) % 360});
const clampN = (v: number, [a, b]: readonly [number, number]) => Math.max(a, Math.min(b, v));
/** The hue in [a, b] nearest to h (degrees, circular). */
function clampHue(h: number, [a, b]: readonly [number, number]): number {
  if (b - a >= 360 || (h >= a && h <= b)) return h;
  const d = (x: number) => Math.min(Math.abs(h - x), 360 - Math.abs(h - x));
  return d(a) <= d(b) ? a : b;
}

/** Is a Lab colour inside a family's box? `painted` holds anything. */
export function inFamily(lab: readonly number[], family: WallFamily): boolean {
  if (family === 'painted') return true;
  const box = FAMILY_BOX[family], c = lch(lab), e = 1e-6;
  return c.L >= box.L[0] - e && c.L <= box.L[1] + e && c.C >= box.C[0] - e && c.C <= box.C[1] + e && Math.abs(clampHue(c.hue, [box.hue[0] - e, box.hue[1] + e]) - c.hue) < 1e-9;
}

/**
 * The nearest Lab colour inside the family box, clamped into its inner part (each range shrunk by `inset` of its width on
 * both ends), so a colour moved into the family reads as that family rather than on its border (a hue clamped to the
 * red-orange edge, 62 degrees, still reads tan). L*, C* and hue clamp separately; a neutral input takes the middle hue.
 */
export const FAMILY_INSET = 0.25;
export function clampToFamily(lab: readonly number[], family: WallFamily, inset = FAMILY_INSET): Rgb {
  if (family === 'painted') return [lab[0], lab[1], lab[2]];
  const box = FAMILY_BOX[family], c = lch(lab);
  const inner = ([a, b]: readonly [number, number]): [number, number] => b - a >= 360 ? [a, b] : [a + (b - a) * inset, b - (b - a) * inset];
  const L = clampN(c.L, inner(box.L)), C = clampN(c.C, inner(box.C));
  const hue = c.C < 2 ? (box.hue[0] + box.hue[1]) / 2 : clampHue(c.hue, inner(box.hue)), r = hue * Math.PI / 180;
  return [L, C * Math.cos(r), C * Math.sin(r)];
}

export const familyHex = (lab: readonly number[], family: WallFamily) => toHex(labToRgb(clampToFamily(lab, family)));
export const labOfHex = (hex: string): Rgb => rgbToLab([1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)));

/** Keep a palette hex in its family (after a colour patch moved it). */
export function keepInFamily(hex: string, family: WallFamily | undefined): string {
  if (!family || family === 'painted') return hex;
  const lab = labOfHex(hex);
  return inFamily(lab, family) ? hex : familyHex(lab, family);
}

export interface FrontReadPlot { n: number; family: WallFamily; corniceM: number; gableOverFullWidth: boolean; note: string }
export interface FrontReadAnswer { plots: FrontReadPlot[] }

export const FRONT_READ_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['plots'],
  properties: {plots: {type: 'array', items: {type: 'object', additionalProperties: false, required: ['n', 'family', 'corniceM', 'gableOverFullWidth', 'note'],
    properties: {n: {type: 'integer'}, family: {type: 'string', enum: [...WALL_FAMILIES]}, corniceM: {type: 'number'}, gableOverFullWidth: {type: 'boolean'}, note: {type: 'string'}}}}},
} as const;

export const FRONT_READ_SYSTEM = `You read two facts per house front off a rectified Amsterdam street photo with a height ruler drawn on it. You never guess colours as numbers and never describe anything else.
1. family: the colour family of the front's main wall as a person would name it on a neutral day, discounting the photo's colour cast, shade and dusk: red-orange (bright orange-red brick), red-brown (darker red or purple-brown brick), brown (brown or khaki brick without red), yellow (yellow or buff brick), dark (black, anthracite or very dark grey painted brick), painted (any other painted or plastered wall: white, cream, grey, coloured). Judge the brick between the windows, not white bands, frames, shopfronts, shade or trees.
2. corniceM: the height, read on the ruler (metres, to 0.1), of the TOP of the front wall's crowning cornice or gutter: where the vertical front ends and the roof, attic or sky begins. Ignore everything above it: roof slopes, dormers, small gables over part of the front, chimneys, trees and bare branches, overhead wires. When a gable or crown rises over the whole width of the front, give the height of its shoulders (where the gable's sides begin) and set gableOverFullWidth true.
Answer only with JSON matching the schema.`;

export function frontReadPrompt(a: {street: string; plots: number; images: string[]}): string {
  return `${a.street}: ${a.plots} plots, numbered left to right on the labels over the photo.
Images: ${a.images.map((w, i) => `image ${i + 1} = ${w}`).join('; ')}.
The cyan ruler lines are every 0.5 m, labelled in metres above the street at both edges of each image. For every plot give family, corniceM, gableOverFullWidth and a short note (what the cornice is: a stucco cornice, a gutter, a parapet; or why the read is uncertain).`;
}

/** How far a cornice read may sit from the skyline / 3DBAG before it is refused (a misread line, not a front). */
export const CORNICE_READ = {belowSkyM: 5, overSkyM: 0.6, offBagM: 4} as const;

/**
 * The eaves a plot uses once the front read is in: the read cornice when it is plausible (under the trusted skyline by at
 * most belowSkyM and over it by at most overSkyM; without a trusted skyline, within offBagM of 3DBAG; above 6 m), else
 * the earlier choice. Pure.
 */
export function eavesWithRead(e: {bagM: number; skylineM: number | null; useM: number; why: string}, readM: number | undefined): {useM: number; why: string; readM?: number} {
  if (readM === undefined || !Number.isFinite(readM) || readM < 6) return {useM: e.useM, why: e.why};
  // The skyline is the reference only when the seed trusted it (it read under clean sky and near 3DBAG); a skyline the
  // seed refused (branches: schuyt-18-34 plot 6 read 17.3 m over a 11 m cornice) is no bound, 3DBAG is.
  const sky = e.skylineM !== null && e.useM === e.skylineM ? e.skylineM : null, ref = sky ?? e.bagM;
  const ok = sky !== null ? readM <= sky + CORNICE_READ.overSkyM && readM >= sky - CORNICE_READ.belowSkyM : Math.abs(readM - e.bagM) <= CORNICE_READ.offBagM;
  if (!ok) return {useM: e.useM, why: `${e.why}; front read ${readM} m refused (${+ref.toFixed(2)} m reference)`, readM};
  return {useM: +readM.toFixed(2), why: `front read cornice ${readM} m (skyline ${e.skylineM ?? 'unread'}, 3DBAG ${+e.bagM.toFixed(2)})`, readM};
}
