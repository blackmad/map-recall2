/**
 * Lane C (depth round, 2026-12-11): window proportion, trim weight and brick tone on generic 1860-1914 fronts.
 *
 * `presetGeometry` reads what a bay preset paints in an upper cell, from the painter's own `bayWindowGeometry` and the
 * literal frame, lintel, sill and block sizes of `windowAt` (bayTextures.ts; 1 canvas px = 1 cm). It is the
 * measurement side of the lane (scripts/look/c19-window-census.ts) and the test that the corrected presets say what
 * the photographs say.
 */
import { BAY_PX, C19_HEAD, STOREY_PX, bayWindowGeometry, type BayVariant } from '../bayTextures.js';
import { highPanesOf, PANE_CELLS, PANE_WORDS, type HighPanes, type PaneCells } from './smallPanes.js';
import { labToRgb, rgbToLab } from './brickTone.js';

type Preset = Omit<BayVariant, 'kind' | 'archetype'>;

type FlagGlobals = { __canalRecallC19Windows?: boolean; __canalRecallBrickTone?: number; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };

/**
 * Pass 4 (2026-12-11, the coordinator's call on David's "use your best judgment for tone and windows", from the blind
 * reads): the corrected c19 set and the brick tone at full strength are the default. `?c19Windows=0` / `?brickTone=0`
 * (page global `__canalRecallC19Windows = false` / `__canalRecallBrickTone = 0`, env C19_WINDOWS=0 / BRICK_TONE=0)
 * restore the earlier draw exactly. Order: the page query, then the global, then the env, then the default.
 */
// Pass 4c (2026-12-11): on. Described fronts sharing the repainted cells keep the preset that says what they state
// (statedPick); no opening count changes (no pair, no wide ground window).
export const C19_WINDOWS_DEFAULT: boolean = true;
export const BRICK_TONE_DEFAULT: number = 1;

/** `?c19Windows=0|1`, else globalThis `__canalRecallC19Windows`, else env C19_WINDOWS, else C19_WINDOWS_DEFAULT. */
export function c19WindowsOn(search?: string): boolean {
  try {
    const g = globalThis as FlagGlobals;
    const q = search ?? g.location?.search;
    if (q) { const v = new URLSearchParams(q).get('c19Windows'); if (v !== null && v !== '') return v !== '0'; }
    if (search === undefined && typeof g.__canalRecallC19Windows === 'boolean') return g.__canalRecallC19Windows;
    const e = search === undefined ? g.process?.env?.C19_WINDOWS : undefined;
    return e === undefined || e === '' ? C19_WINDOWS_DEFAULT : e !== '0';
  } catch { return C19_WINDOWS_DEFAULT; }
}

/** `?brickTone=<0..1>`, else globalThis `__canalRecallBrickTone`, else env BRICK_TONE, else BRICK_TONE_DEFAULT. */
export function brickToneStrength(search?: string): number {
  const clamp = (v: number) => (Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0);
  try {
    const g = globalThis as FlagGlobals;
    const q = search ?? g.location?.search;
    if (q) { const v = new URLSearchParams(q).get('brickTone'); if (v !== null && v !== '') return clamp(Number(v)); }
    if (search === undefined && typeof g.__canalRecallBrickTone === 'number') return clamp(g.__canalRecallBrickTone);
    const e = search === undefined ? g.process?.env?.BRICK_TONE : undefined;
    return e === undefined || e === '' ? BRICK_TONE_DEFAULT : clamp(Number(e));
  } catch { return BRICK_TONE_DEFAULT; }
}

/**
 * The corrected generic c19 presets (`?c19Windows=1`), in place of BAY_STYLES.c19 indices 5-9: the five legacy presets that
 * state no opening size (112 px of a 520 px bay per window, six-over-six sashes, 9-13 px frames, heavy stone lintels and
 * stepped blocks). Each keeps its index and its trait signature (look/bayLook.ts `styleTraits`: white accents, dark
 * frames, arched head, tall), so every pick by traits (a buurt profile's draw, a HouseSpec's head or pale field) still
 * lands on a preset that shows those traits, and no layer is added. Measured (lane C step 1, 2026-12-11):
 *  - size: 22 windows read on seven 1870-1914 fronts (two Brederodestraat panorama cuts, four rectified block-face strips)
 *    give 0.665 of the window axis wide and 0.69 of the storey high (medians); the 88 typed 1860-1914 bodies in the block
 *    face intents and type libraries give 0.60 of the front (= about 0.66 of an axis on a three-axis front) and 0.67;
 *  - panes: the typed bodies are 64 % T-windows and 25 % casements under a toplight, none six-over-six; the kit's
 *    `paired-transom` (a toplight over two leaves) is the nearest it can paint (its mullion runs through the toplight);
 *  - frame: thin white, about 5 % of the window's width (8-10 cm), with the reveal's dark gap;
 *  - heads: segmental or relieving 55 %, flat or none 45 %; stone or white accents on about 40 %; jamb blocks about 10 %.
 */
const BASE = { windows: 2, shape: 'rect', shutters: false, paintedFrames: false, family: 'masonry', openingOccupancy: 0.66, openingHeight: 0.69, sash: 'transom', trimDensity: 'restrained', lintel: 'none', frameCm: 9 } as const satisfies Preset;
/*
 * Pass 3 (2026-12-11, the round-2 judge): no preset glazes as `paired-transom` (its mullion runs through the toplight and
 * read as four panes). Pass 3b: the T-window (`t-window`, MUNTIN.tWindow: one undivided toplight over two leaves, the
 * mullion stopping at the toplight bar) is 64 % of the 88 typed 1860-1914 bodies and a casement under a toplight 25 %;
 * one sash per preset (the atlas cannot grow), so 5, 7 and 9 are T-windows (65 % of the default pool) and 6 and 8 a
 * toplight over one light (35 %). Heads: the hand-read 1860-1914 windows give brick arches (segmental 34, relieving 12, round 2) 55 %,
 * plain (none 29, flat 11) 45 %, and a white stone head on 7 % (stone lintel 6 of 88); the white is a keystone on a
 * brick arch on 20 % (18 of 88). So no preset draws a white arched hood: index 7, which carries the pale-and-arched
 * trait, is a brick arch with a white keystone, and its white otherwise lives in the string course and the sill.
 */
export const C19_CORRECTED: Readonly<Record<number, Preset>> = {
  // was: arched lintel, six-over-six. Now: a segmental brick relieving arch over the square head (Brederodestraat 21-33).
  5: { ...BASE, sash: 't-window', head: 'brick-arch' },
  // was: flat stone lintel, six-over-six. Now: a flat brick soldier course.
  6: { ...BASE, head: 'brick-flat' },
  // was: stepped pale blocks under an arched lintel. Pass 1 drew a white stone segmental hood; pass 3: the brick arch with
  // a white keystone (Brederodestraat 1-60, Kinkerstraat's arched side).
  7: { ...BASE, sash: 't-window', head: 'brick-arch', keystone: true },
  // was: stepped pale blocks under a flat lintel, balanced. Now: a white flat lintel and light jamb blocks (Lennepkade 5-9).
  8: { ...BASE, proportions: 'balanced', openingHeight: 0.66, head: 'stone-flat', paleAccents: true },
  // was: dark frames, flat lintel, six-over-six. Now: dark sashes, a flat brick soldier course (Brederodestraat 25).
  9: { ...BASE, sash: 't-window', frameTone: 'dark', head: 'brick-flat' },
};
/**
 * The generic draw among the corrected presets when no trait is drawn, in the photographed head shares: brick arch 30 %,
 * brick arch with a white keystone 25 % (arched 55 %), brick flat 25 %, stone flat with blocks 10 %, dark frames 10 %
 * (plain 45 %). A trait draw that leaves several presets tied draws among them in these weights (c19GenericStyle).
 */
/**
 * Pass 4: of the 48 arched heads among the 88 hand-read 1860-1914 windows, 18 carry a white keystone (0.375). A trait
 * draw that lands on the keystoned arch (7, the pale-and-arched preset) keeps it at this share per run, else takes the
 * plain brick arch (5): Brederodestraat 25's buurt (EU01, pale 0.73, arch 0.85) put a keystone on nearly every run.
 */
export const C19_KEYSTONE_OF_ARCH = 18 / 48;
export const C19_DEFAULT_POOL: readonly number[] = [5, 5, 5, 5, 5, 5, 7, 7, 7, 7, 7, 6, 6, 6, 6, 6, 8, 8, 9, 9];

/**
 * The brick-tone correction (`?brickTone=<s>`), measured in lane C step 1.4: the drawn brick's redness and saturation are
 * the wall-family swatches' (look/wall-families.json red-brick: Lab hue 44, C/L 0.96; brown 58, 0.59), not the lit look's
 * (hue kept within 3 deg, C/L lowered a little) nor the brick texture's (neutralised to luma, `liftBrick`).
 * Pass 2 (2026-12-11): one target per family, red against photographed red and brown against photographed brown.
 *  - red-brick: Kinkerstraat 1903 (poses2/kinkerstraat-1903/pano.png, three boxes) reads L 44-47, C 17-21, hue 47-51,
 *    C/L 0.38-0.46; the swatches' median is L 41.5, C 39.9, hue 44. Pass 2 set hue 49, chroma x 0.56 (C/L 0.96 -> 0.54);
 *    pass 3 x 0.42 (below).
 *  - brown-brick: the 1860-1914 strip walls (445 warm, lean faces) read hue 69 at the median and 58-79 across; the
 *    Brederodestraat panoramas (overcast) 45-76. Target 62; pass 2 chroma x 0.75 (C/L 0.59 -> 0.44), pass 3 x 0.66 (below).
 *  - dark-brick 60 and x 0.8, buff-brick 72 and x 0.8: no own reading; a light pull toward the strips.
 * Pass 3 (2026-12-11): where s = 1 lands in the game (round-2 browser frames, windowsTone1, measured with this classifier
 * on the near walls of both Brederodestraat poses): red C/L 0.58 and 0.63 on the sunlit side, 0.52 in shade, hue 50-54;
 * brown 0.44 in shade, hue 65. The swatch at s = 1 is red 0.51-0.54, brown 0.46: the ride's warm sun (light trim R/B 1.12-
 * 1.19, the panoramas' 0.96-1.0) adds 14-17 % of C/L on a sunlit wall and nothing in shade; the hue moves 1-4 deg. The
 * Brederodestraat panoramas are overcast and overexposed (trim 242-253, C 2-9): no usable albedo, so the bar stays the
 * photographed brick that is (Kinkerstraat red 0.38-0.46, the strips' brown 0.44). Red was short by 0.12-0.17 sunlit: its
 * keep goes 0.56 -> 0.42 (swatch C/L 0.96 -> 0.40, sunlit about 0.46); brown 0.75 -> 0.66 (0.59 -> 0.39, sunlit about 0.45).
 * Strength stays 0..1: s > 1 would overshoot the hue target and, at 1 / (1 - keep), take the chroma to grey.
 * Lab L is kept, so the wall's luminance does not move (David's 2026-10-16 brighter palette).
 */
export const BRICK_TONE: Readonly<Record<string, { hueTarget: number; chromaKeep: number }>> = {
  'red-brick': { hueTarget: 49, chromaKeep: 0.42 },
  'brown-brick': { hueTarget: 62, chromaKeep: 0.66 },
  'dark-brick': { hueTarget: 60, chromaKeep: 0.8 },
  'buff-brick': { hueTarget: 69, chromaKeep: 0.56 },
};
/** The brick families the correction applies to (look/wallFamilies.ts); never paint, render or stone. */
export const BRICK_TONE_FAMILIES: readonly string[] = Object.keys(BRICK_TONE);

/** A brick hex of `family` corrected at strength `s` (0 = unchanged): chroma and hue moved s of the way to the family's target, L kept. */
export function brickToneHex(hex: string, s: number, family = 'red-brick', tones = BRICK_TONE): string {
  const t = tones[family];
  if (!t || !(s > 0) || !/^#[0-9a-f]{6}$/i.test(hex)) return hex;
  const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const [L, a, b] = rgbToLab(rgb), C = Math.hypot(a, b), h = Math.atan2(b, a) * 180 / Math.PI;
  const dh = ((t.hueTarget - h + 540) % 360) - 180;
  const h2 = (h + s * dh) * Math.PI / 180, C2 = C * (1 - s * (1 - t.chromaKeep));
  return '#' + labToRgb([L, C2 * Math.cos(h2), C2 * Math.sin(h2)]).map(v => v.toString(16).padStart(2, '0')).join('');
}

/** Lights per window the painter's muntins make (windowAt): six-over-six is three across by four up. */
export function panesOf(v: Pick<BayVariant, 'sash' | 'family'>): number {
  if (v.sash === 'paired-transom') return 3;
  if (v.sash === 'transom') return 2;
  if (v.sash === 'plain') return 1;
  if (v.sash === 'mullions') return 4;
  if (v.sash === 't-window') return 3;
  if (v.sash === 'six-panes') return 6;
  if (v.sash === 'nine-panes') return 9;
  return v.family === 'punched' ? 4 : 12;
}

/** An upper cell's window row as `draw` lays it out (y 62, 188 px band in a 310 px storey). */
export function presetGeometry(v: Preset): { occupancy: number; heightShare: number; windowWm: number; windowHm: number; panes: number; frameCm: number; surroundShare: number; bandShare: number; pale: boolean; lintel: string; sash: string } {
  const windows = v.facadeAssembly === 'stacked-open-balcony' || v.entranceAssembly ? 3 : v.windows;
  const g = bayWindowGeometry(v, 62, 188), w = g.width, h = g.height;
  const restrained = v.trimDensity === 'restrained';
  const frameCm = v.frameCm ?? (restrained ? 5 : v.paleAccents ? 13 : 9);
  const lintel = v.head ?? v.lintel ?? 'flat';
  let perWindow = 0;
  if (v.head) {
    // c19Head: an arch ring (the band between two segmental curves, about its mean length x its depth) or a flat head,
    // and the sill. A brick head is the wall's own brick a shade darker: counted, as it reads as a head.
    const H = C19_HEAD, t = w * H.archRing, o = t * H.archOver;
    if (v.head.endsWith('arch')) perWindow += (w + o) * t * 1.05;
    else if (v.head === 'brick-flat') perWindow += (w + 2 * H.brickFlatOver) * H.brickFlatH;
    else perWindow += (w + 2 * H.stoneFlatOver) * H.stoneFlatH;
    perWindow += (w + 2 * H.sillOver) * H.sillH;
  }
  if (!v.head && lintel !== 'none' && v.family !== 'punched') {
    if (lintel === 'arch' || (v.lintel === undefined && v.shape === 'arch')) perWindow += Math.PI * (w / 2 + (restrained ? 5 : 12)) * (restrained ? 12 : 30) / 2;
    else perWindow += (w + (restrained ? 8 : 24)) * (restrained ? 8 : 26);
    perWindow += (w + (restrained ? 8 : 20)) * (restrained ? 5 : 12);
  }
  if (v.paleAccents && !v.entranceAssembly) {
    const step = restrained ? 70 : 42, blocks = Math.ceil((h - 8) / step), size = restrained ? 10 * 12 : 18 * 18;
    perWindow += blocks * 2 * size;
  }
  const bay = BAY_PX * STOREY_PX;
  const band = v.entranceAssembly === 'raised-pilaster' ? 12 : restrained ? 4 : 12;
  return {
    occupancy: (w * windows) / BAY_PX, heightShare: h / STOREY_PX, windowWm: w / 100, windowHm: h / 100, panes: panesOf(v), frameCm,
    surroundShare: (perWindow * windows) / bay, bandShare: (BAY_PX * band + (restrained ? 0 : BAY_PX * 7)) / bay,
    pale: !!v.paleAccents, lintel, sash: v.sash ?? (v.family === 'punched' ? 'cross' : 'six-over-six'),
  };
}

/**
 * Pass 4c: what a HouseSpec front states about its windows (the extract's resolved design `d.fronts[0]` and palette),
 * stamped as `p.houseSpecWindows` by houseSpec/decorate.ts's enricher while `?c19Windows` or `?modernWindows` is on.
 * The repainted presets are shared cells: a described house keeps the preset that still says what it states.
 */
export interface StatedWindows {
  /** buildingRecipe/intent.ts WINDOWS. */
  kind?: string;
  /** WINDOW_HEADS: flat, segmental, round, relieving. */
  head?: string;
  ring?: { colour?: string; style?: string; keystone?: boolean };
  /** windowSurround: sill, jack-blocks, keystone, stone-lintel, none, ... */
  surround?: string;
  /** palette.frame read as a dark (true) or light (false) frame; absent when unread. */
  frameDark?: boolean;
  /** The panes counted on a street photo (look/smallPanes.ts paneCellsOf). */
  cells?: PaneCells;
  /** The panes of the higher floors, where the photo shows fewer there. */
  high?: HighPanes;
}
const LIGHT_FRAME_NAMES = new Set(['white', 'white-painted', 'cream', 'off-white', 'ivory']);
function frameDarkOf(frame: unknown): boolean | undefined {
  if (typeof frame !== 'string') return undefined;
  if (LIGHT_FRAME_NAMES.has(frame)) return false;
  const m = /^#([0-9a-f]{6})$/i.exec(frame);
  if (!m) return undefined;
  const n = parseInt(m[1], 16), luma = (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
  return luma < 0.4;
}
/** The window fields of a resolved HouseSpec design (`HouseSpecTileRecord.d`), or null when it states none. */
export function statedWindowsOf(d: unknown): StatedWindows | null {
  const design = d as { fronts?: Array<Record<string, unknown>>; palette?: Record<string, unknown> } | null;
  const f = design?.fronts?.[0];
  if (!f) return null;
  const out: StatedWindows = {};
  if (typeof f.windows === 'string') out.kind = f.windows;
  const head = f.windowHead as { kind?: unknown; archRing?: { colour?: unknown; style?: unknown; keystone?: unknown } } | undefined;
  if (head && typeof head.kind === 'string') out.head = head.kind;
  if (head?.archRing && typeof head.archRing === 'object') {
    const r = head.archRing;
    out.ring = { ...(typeof r.colour === 'string' ? { colour: r.colour } : {}), ...(typeof r.style === 'string' ? { style: r.style } : {}), ...(r.keystone === true ? { keystone: true } : {}) };
  }
  if (typeof f.windowSurround === 'string') out.surround = f.windowSurround;
  const dark = frameDarkOf(design?.palette?.frame);
  if (dark !== undefined) out.frameDark = dark;
  return Object.keys(out).length ? out : null;
}

/** What the kit cannot say for a stated window (house line `schemaLimits` form). */
export interface StatedWindowLimit { component: 'window'; what: string }
export const SASH_ONE_OVER_ONE_LIMIT: StatedWindowLimit = { component: 'window', what: '1-over-1 sash, equal halves, drawn as a light over one light' };
/** A stone ring of radiating blocks (or a solid stone ring) with a keystone: no cell draws both; the keystoned brick arch (7) keeps the keystone. */
export const STONE_RING_KEYSTONE_LIMIT: StatedWindowLimit = { component: 'window', what: 'stone block arch ring with keystone, drawn as a brick arch with a stone keystone' };
/** The 1-over-1 sash kinds: one meeting rail across one light. */
const ONE_OVER_ONE = new Set(['sash', 'sash-1-over-1']);
/** Surrounds that draw pale blocks at the jambs or in the ring (the unrepainted c19 3: a cream arch with pale blocks). */
const PALE_BLOCKS = new Set(['jack-blocks', 'block-dressings', 'full-frame', 'eared', 'eared-keystone']);

export type StatedRule = 'keystone-on' | 'keystone-off' | 'keystone-off-pale' | 'stone-lintel' | 'head-arch' | 'head-flat' | 'surround' | 'sash-1-over-1' | 't-window-dark';
/**
 * Pass 4c: the preset a described c19 house keeps under `?c19Windows`, from what its front states. Head first (ring,
 * keystone, lintel, surround decide), then the lights where two presets say the head equally. `style` is the trait pick
 * (5-9 are the repainted cells; any other index is returned as is). Rules, each named for the hand-back's counts:
 *  - keystone-on: a stated keystone (ring or surround) on the plain brick arch (5) takes the keystoned arch (7).
 *  - keystone-off / keystone-off-pale: a head described without a keystone on 7 takes 5, or, with pale blocks stated (a
 *    jamb-block surround or a stone block ring), the unrepainted c19 3 (cream arch and pale blocks, as 7 drew before).
 *  - stone-lintel: a stated stone lintel on a brick flat head (6, 9) takes the unrepainted c19 1 (cream flat lintel).
 *  - head-arch / head-flat: a stated head shape against the pick's: an arch on 6, 8 or 9 takes 7 (keystone), 3 (pale
 *    blocks) or 5; a flat head on 5 or 7 takes 8 (pale blocks), 1 (stone lintel), 9 (dark frame) or 6.
 *  - surround: with no head shape stated, a keystone takes 7, pale jamb blocks 3 (on 5) or 8 (on 6, 9), a stone lintel 1.
 *  - sash-1-over-1: a 1-over-1 sash takes a light over one light (6; 8 when pale blocks are stated) unless a stated arch
 *    or keystone holds the head; either way the kit limit is listed (SASH_ONE_OVER_ONE_LIMIT).
 *  - t-window-dark: a stated T-window with a dark frame on 6 takes 9 (both brick flat heads).
 */
export function statedPick(style: number, s: StatedWindows | null | undefined): { style: number; rule?: StatedRule; limit?: StatedWindowLimit } {
  if (!s || style < 5 || style > 9) return { style };
  const keystone = s.ring?.keystone === true || s.surround === 'keystone';
  const headDescribed = s.head !== undefined || s.ring !== undefined || s.surround !== undefined;
  const paleBlocks = (s.surround !== undefined && PALE_BLOCKS.has(s.surround)) || (s.ring?.colour === 'stone' && (s.ring.style === 'blocks' || s.ring.style === 'solid'));
  const arch = s.head === 'segmental' || s.head === 'round' || s.head === 'relieving';
  const sash = s.kind !== undefined && ONE_OVER_ONE.has(s.kind);
  // Head first.
  let out = style, rule: StatedRule | undefined;
  if (style === 5 && keystone && s.head !== 'flat') { out = 7; rule = 'keystone-on'; }
  else if (style === 7 && !keystone && headDescribed && s.head !== 'flat') { out = paleBlocks ? 3 : 5; rule = paleBlocks ? 'keystone-off-pale' : 'keystone-off'; }
  else if ((style === 6 || style === 9) && s.surround === 'stone-lintel') { out = 1; rule = 'stone-lintel'; }
  // A stated head shape against the pick's: an arch on a flat-headed preset, a flat head on an arched one.
  else if (arch && (style === 6 || style === 8 || style === 9)) { out = keystone ? 7 : paleBlocks ? 3 : 5; rule = 'head-arch'; }
  else if (s.head === 'flat' && (style === 5 || style === 7)) { out = paleBlocks ? 8 : s.surround === 'stone-lintel' ? 1 : s.frameDark ? 9 : 6; rule = 'head-flat'; }
  // A stated surround where no head shape is stated: a keystone takes the keystoned arch, pale jamb blocks the preset that
  // draws them on the pick's head shape (3 arched, 8 flat), a stone lintel the cream flat lintel.
  else if (s.head === undefined && keystone && (style === 6 || style === 8 || style === 9)) { out = 7; rule = 'surround'; }
  else if (s.head === undefined && paleBlocks && !keystone && (style === 5 || style === 6 || style === 9)) { out = style === 5 ? 3 : 8; rule = 'surround'; }
  else if (s.head === undefined && s.surround === 'stone-lintel' && (style === 5 || style === 7)) { out = 1; rule = 'surround'; }
  // Then the lights, where the head allows: a 1-over-1 sash on a T-window preset whose head no stated arch or keystone holds.
  if (sash) {
    if ((out === 5 || out === 7 || out === 9) && !arch && !keystone) { out = paleBlocks ? 8 : 6; rule = 'sash-1-over-1'; }
    return { style: out, ...(rule ? { rule } : {}), limit: SASH_ONE_OVER_ONE_LIMIT };
  }
  if (out === 6 && !rule && s.kind === 't-window' && s.frameDark === true) { out = 9; rule = 't-window-dark'; }
  const ringLimit = keystone && s.ring?.colour === 'stone' && (s.ring.style === 'blocks' || s.ring.style === 'solid') && out === 7;
  return { style: out, ...(rule ? { rule } : {}), ...(ringLimit ? { limit: STONE_RING_KEYSTONE_LIMIT } : {}) };
}
/** The `houseSpecWindows` stamp of a feature's properties, when well formed. */
export function statedWindowsOfProps(p: Record<string, unknown>): StatedWindows | null {
  const w = p.houseSpecWindows, stated = w && typeof w === 'object' && !Array.isArray(w) ? w as StatedWindows : null;
  // Counted panes say more than any description's word.
  if (PANE_CELLS.includes(p.readPaneCells as PaneCells)) {
    const cells = p.readPaneCells as PaneCells, high = highPanesOf(p.readPanesHigh);
    return { ...stated, kind: PANE_WORDS[cells], cells, ...(high ? { high } : {}) };
  }
  // The panes read off a street photo (houseLine/readFronts.ts), where the description says nothing of the lights.
  if (stated?.kind || (p.readPanes !== 'small' && p.readPanes !== 'large')) return stated;
  return { ...stated, kind: p.readPanes === 'small' ? 'sash-small-panes' : 'casement-toplight' };
}
