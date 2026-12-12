/**
 * Painted fronts (lane painted-fronts-20261212). Pure: no fs, no network; the geometry (which capture, which wall, the
 * rectified crop) is scripts/look/painted-fronts/read.ts.
 *
 * Why: four blind reviews of the Centrum generic look (2026-12-11) found real black-painted, cream and white-stucco
 * fronts drawn as orange-red brick, before and after alike. Of 14,759 Centrum pands drawn on the generic or default
 * route, 315 are painted by some evidence store and 205 of those are still drawn as brick; the rest carry no wall
 * evidence at all. This reads the plastered or painted share of a front from the city panoramas, one pand at a time.
 *
 * A capture's crop is the wall band above the ground floor (shopfronts, doors and plinths left out). Every pixel is
 * classed (after the TMX camera's cast is moved into the spherical camera's space, the run-colour pilot's b* +7):
 *  - brick: warm and chromatic (C* >= BRICK_C, a* > 2, hue 15-85, L* 18-70): brick faces, never paint;
 *  - light: L* >= LIGHT_L, low chroma (white paint, white stucco and the white trim of brick fronts);
 *  - cream: L* >= CREAM_L, C* 7-30, hue 60-105 (cream and ochre paint);
 *  - grey: neutral mid-tones; dark: neutral L* < DARK_L (black paint, shade, glass);
 *  - glass and sky (cool: b* < -6), leaves, burnt-out pixels and the deepest shade (L* < 12) are dropped.
 * The brick-share gate (the pilot's lesson at Reyer Anslostraat, a red row with white bands read grey): a front is
 * painted only when its brick share is under PAINT_MAX_BRICK; a front with brick share at or over BRICK_MIN_BRICK is
 * brick; between the two it is not read. A painted front's colour family is the paint class with the most pixels
 * (light and cream pooled when they compete; dark only with the dark gate), mapped onto the game's own swatches.
 * Several captures on distinct days are combined by vote; confidence is the agreeing share times the vote's support.
 * Unstated means no change: a pand below the confidence bar, or not read, keeps whatever the game draws today.
 */
import { labToRgb, rgbToLab } from './brickTone.js';
import { hexOf, rgbOf, type WallFamily } from './wallFamilies.ts';

/** Thresholds, named so the validation (scripts/look/painted-fronts/validate.ts) can move them. */
export const PF_GATES = {
  BRICK_C: 9,
  LIGHT_L: 70,
  LIGHT_C: 9,
  CREAM_L: 58,
  DARK_L: 36,
  NEUTRAL_C: 9,
  /** Brick share (of classed pixels) under which a front can be painted. */
  PAINT_MAX_BRICK: 0.12,
  /** Brick share at or over which a front is brick. */
  BRICK_MIN_BRICK: 0.2,
  /** A dark-painted front: the dark class must hold at least this share (glass alone is about 0.15-0.3 on any front). */
  DARK_MIN_SHARE: 0.45,
  /** Family: median L* over the 97th percentile under this is dark paint. */
  DARK_RATIO: 0.6,
  /** Cream: median b* (older camera's space) at or over this. */
  CREAM_B: 7,
  /** A neutral pale front needs its brightest parts at least this light to be named white or grey. */
  PALE_MIN_Q97: 70,
  /** White, not grey: median L* at or over this (with q97 over PALE_MIN_Q97). */
  WHITE_MIN_L: 55,
  /** A coloured paint (green, blue, ochre-red): chroma at or over this, not along the warm cream axis. */
  OTHER_C: 14,
  /** Share of the TMX-to-sphere cast applied before the pixels are classed (1: the whole cast; 0: none). */
  CLASS_CAST: 1,
  /** Fewest classed pixels a capture needs. */
  MIN_PIXELS: 400,
  /** Most of the crop that may be leaves, and burnt out. */
  MAX_LEAF: 0.35,
  MAX_CLIP: 0.3,
};
export type PfGates = typeof PF_GATES;

/** The two camera generations (run-colour pilot, 2026-12-12): sphere minus TMX in raw L*a*b*. */
export const TMX_TO_SPHERE: readonly [number, number, number] = [0.3, -0.61, 7.0];
export const isTmx = (panoId: string) => panoId.startsWith('TMX');

export type PaintFamily = 'white' | 'cream' | 'grey' | 'black' | 'other';
export const PAINT_FAMILIES: readonly PaintFamily[] = ['white', 'cream', 'grey', 'black', 'other'];
export type FrontClass = 'painted' | 'brick';
export type CropPixels = { data: ArrayLike<number>; width: number; height: number; channels: number };

export type CaptureFinish = {
  ok: boolean; why?: string;
  /** Shares of the classed pixels. */
  shares: { brick: number; light: number; cream: number; grey: number; dark: number; other: number };
  classed: number; leafShare: number; clipShare: number;
  verdict: FrontClass | null; family: PaintFamily | null;
  /** Lab median of the paint's pixels (sphere space), as a hex. */
  paintHex: string | null;
  /** Family receipts: median over 97th-percentile L*, those two, and median b* in the TMX camera's space. */
  ratio?: number; q50?: number; q97?: number; bT?: number;
};

const isLeaf = (r: number, g: number, b: number) => {
  const hi = Math.max(r, g, b), lo = Math.min(r, g, b);
  if (hi - lo < 12 || hi < 25) return false;
  return (g >= r && g > b + 8) || (g > r - 6 && g > b + 22 && r > b + 16);
};
const med = (a: number[]) => { if (!a.length) return NaN; const s = a.slice().sort((p, q) => p - q); return s[s.length >> 1]; };

/** One capture's crop of the wall band, classed. `tmx`: the capture is from the older TMX camera (cast moved). */
export function readCaptureFinish(crop: CropPixels, tmx: boolean, G: PfGates = PF_GATES): CaptureFinish {
  const { data, width, height, channels } = crop;
  const cast = tmx ? TMX_TO_SPHERE.map(v => v * G.CLASS_CAST) : [0, 0, 0];
  const n = { brick: 0, light: 0, cream: 0, grey: 0, dark: 0, other: 0 };
  const labs: Record<keyof typeof n, number[][]> = { brick: [], light: [], cream: [], grey: [], dark: [], other: [] };
  let total = 0, leaves = 0, clipped = 0;
  const raw: number[][] = [];
  for (let i = 0, p = 0; i < width * height; i++, p += channels) {
    const r = data[p], g = data[p + 1], b0 = data[p + 2];
    total++;
    if (Math.max(r, g, b0) >= 250) { clipped++; continue; }
    if (isLeaf(r, g, b0)) { leaves++; continue; }
    const [L0, a0, bb0] = rgbToLab([r, g, b0]);
    const L = L0 + cast[0], a = a0 + cast[1], b = bb0 + cast[2];
    if (L < 12) continue;
    if (b < -6) continue; // sky, glass reflecting it
    const C = Math.hypot(a, b), h = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
    let k: keyof typeof n;
    if (C >= G.BRICK_C && a > 2 && h >= 15 && h <= 85 && L >= 18 && L <= 70 && !(L >= G.CREAM_L && h >= 60)) k = 'brick';
    else if (L >= G.LIGHT_L && C < G.LIGHT_C) k = 'light';
    else if (L >= G.CREAM_L && C >= 7 && C <= 30 && h >= 60 && h <= 105) k = 'cream';
    else if (C < G.NEUTRAL_C) k = L < G.DARK_L ? 'dark' : L >= G.LIGHT_L ? 'light' : 'grey';
    else k = 'other';
    n[k]++;
    if ((i & 1) === 0) { labs[k].push([L, a, b]); if (k !== 'brick') raw.push([L0, a0, bb0]); }
  }
  const classed = n.brick + n.light + n.cream + n.grey + n.dark + n.other;
  const shares = Object.fromEntries(Object.entries(n).map(([k, v]) => [k, classed ? +(v / classed).toFixed(3) : 0])) as CaptureFinish['shares'];
  const base = { shares, classed, leafShare: +(leaves / Math.max(1, total)).toFixed(3), clipShare: +(clipped / Math.max(1, total)).toFixed(3), verdict: null, family: null, paintHex: null } as CaptureFinish;
  if (classed < G.MIN_PIXELS) return { ...base, ok: false, why: `too few wall pixels (${classed})` };
  if (base.leafShare > G.MAX_LEAF) return { ...base, ok: false, why: `leaves ${(base.leafShare * 100).toFixed(0)} %` };
  if (base.clipShare > G.MAX_CLIP) return { ...base, ok: false, why: `burnt out ${(base.clipShare * 100).toFixed(0)} %` };
  if (shares.brick >= G.BRICK_MIN_BRICK) return { ...base, ok: true, verdict: 'brick' };
  if (shares.brick >= G.PAINT_MAX_BRICK) return { ...base, ok: false, why: `brick share ${shares.brick} between the gates` };
  // Painted: the family from the crop's lightness against its own brightest parts, not from absolute lightness (the
  // validation, 2026-12-12: white fronts in dim TMX captures read L* 46-64, black-painted ones in bright spherical
  // captures L* 50-52). r = median L* / 97th-percentile L* of the classed pixels: a dark paint between white frames reads
  // r 0.36-0.57, a pale front 0.64-0.90. Warmth in the older camera's space (spherical captures moved by the cast):
  // cream b* >= CREAM_B. A neutral pale front whose brightest parts are dim (q97 < PALE_MIN_Q97) is pale paint or grey
  // render, which this capture cannot tell apart: painted, family unknown (not drawn).
  const Ls = raw.map(q => q[0]).sort((x, y) => x - y), q = (f: number) => Ls[Math.min(Ls.length - 1, Math.floor(Ls.length * f))];
  const q50 = q(0.5), q97 = q(0.97), r = q97 > 0 ? q50 / q97 : 1;
  const bT = med(raw.map(z => z[2])) - (tmx ? 0 : TMX_TO_SPHERE[2]), aT = med(raw.map(z => z[1])) - (tmx ? 0 : TMX_TO_SPHERE[1]);
  let fam: PaintFamily | null;
  if (r < G.DARK_RATIO) fam = 'black';
  else if (Math.hypot(aT, bT) >= G.OTHER_C && !(bT > 0 && Math.abs(aT) < bT)) fam = 'other';
  else if (bT >= G.CREAM_B) fam = 'cream';
  else if (q97 < G.PALE_MIN_Q97) fam = null;
  else fam = q50 >= G.WHITE_MIN_L ? 'white' : 'grey';
  const pick = fam === 'black' ? raw.filter(z => z[0] < q50 + 5) : raw.filter(z => z[0] >= q(0.25));
  const lab = [med(pick.map(z => z[0])), med(pick.map(z => z[1])) + (tmx ? TMX_TO_SPHERE[1] : 0), med(pick.map(z => z[2])) + (tmx ? TMX_TO_SPHERE[2] : 0)];
  const paintHex = pick.length ? hexOf(labToRgb(lab).map(v => Math.max(0, Math.min(255, v)))) : null;
  Object.assign(base, { ratio: +r.toFixed(3), q50: +q50.toFixed(1), q97: +q97.toFixed(1), bT: +bT.toFixed(1) });
  return { ...base, ok: true, verdict: 'painted', family: fam, paintHex };
}

export type PandFinish = {
  read: boolean; why?: string;
  verdict?: FrontClass; family?: PaintFamily | null;
  /** 0-1: agreeing usable captures over usable captures, times min(1, usable / 2). */
  confidence?: number;
  usable: number; captures: number;
  paintHex?: string | null;
};

/** A pand's reading from its captures' finishes: majority verdict, then majority paint family among the painted. */
export function combinePand(caps: readonly CaptureFinish[]): PandFinish {
  const ok = caps.filter(c => c.ok && c.verdict);
  if (!ok.length) return { read: false, why: caps.length ? `no usable capture (${caps.map(c => c.why).filter(Boolean).slice(0, 2).join('; ')})` : 'no capture', usable: 0, captures: caps.length };
  const painted = ok.filter(c => c.verdict === 'painted'), brick = ok.length - painted.length;
  const verdict: FrontClass = painted.length > brick ? 'painted' : 'brick';
  const agree = verdict === 'painted' ? painted.length : brick;
  const support = Math.min(1, ok.length / 2);
  if (painted.length === brick) return { read: false, why: `captures split ${painted.length}:${brick}`, usable: ok.length, captures: caps.length };
  if (verdict === 'brick') return { read: true, verdict, family: null, confidence: +((agree / ok.length) * support).toFixed(3), usable: ok.length, captures: caps.length };
  // Dark against pale first (the reading that matters most), then the name inside the group. White, cream and an unnamed
  // pale capture are one paint seen under different light: the pale group's median warmth names it cream or white; grey
  // only when grey has the group's majority. `other` (a coloured paint) is its own group.
  const group = (c: CaptureFinish) => c.family === 'black' ? 'dark' : c.family === 'other' ? 'other' : 'pale';
  const groups = new Map<string, CaptureFinish[]>();
  for (const c of painted) (groups.get(group(c)) ?? groups.set(group(c), []).get(group(c))!).push(c);
  const [gName, members] = [...groups].sort((x, y) => y[1].length - x[1].length || (x[0] === 'dark' ? -1 : 1))[0];
  if ([...groups.values()].filter(m => m.length === members.length).length > 1) return { read: true, verdict, family: null, confidence: +((agree / ok.length) * 0.5 * support).toFixed(3), usable: ok.length, captures: caps.length, paintHex: null, why: 'paint family split' };
  const famAgree = members.length / painted.length;
  let family: PaintFamily | null = gName === 'dark' ? 'black' : gName === 'other' ? 'other' : null;
  if (gName === 'pale') {
    const named = members.filter(c => c.family);
    const greyN = named.filter(c => c.family === 'grey').length;
    const bMed = med(members.map(c => c.bT ?? 0));
    family = !named.length ? null : greyN * 2 > named.length ? 'grey' : bMed >= PF_GATES.CREAM_B ? 'cream' : 'white';
  }
  const hexes = members.map(c => c.paintHex).filter((h): h is string => !!h);
  const labs = hexes.map(h => rgbToLab(rgbOf(h)));
  const paintHex = labs.length ? hexOf(labToRgb([0, 1, 2].map(k => med(labs.map(l => l[k])))).map(v => Math.max(0, Math.min(255, v)))) : null;
  return { read: true, verdict, family, confidence: +((agree / ok.length) * famAgree * support).toFixed(3), usable: ok.length, captures: caps.length, paintHex };
}

// ---- onto the game's swatches -----------------------------------------------------------------------------------------
/** The game's wall family a paint family draws in. `other` (a coloured paint) takes no family: not drawn. */
export const GAME_FAMILY: Readonly<Record<PaintFamily, WallFamily | null>> = { white: 'light-paint', cream: 'light-paint', grey: 'grey-render', black: 'dark-paint', other: null };

/**
 * The swatch a reading draws: within its game family, the swatch nearest the reading in a* b* (hue and chroma; the
 * reading's lightness is exposure, not paint, so it only breaks ties at a tenth of the weight). White takes the most
 * neutral light swatch and cream the warmest when the reading carries no usable hue.
 */
export function swatchFor(family: PaintFamily, paintHex: string | null, swatches: Partial<Record<WallFamily, readonly string[]>>): { hex: string; family: WallFamily } | null {
  const gf = GAME_FAMILY[family];
  const list = gf ? swatches[gf] : undefined;
  if (!gf || !list?.length) return null;
  const labs = list.map(h => ({ h, lab: rgbToLab(rgbOf(h)) }));
  let target: number[] | null = paintHex ? rgbToLab(rgbOf(paintHex)) : null;
  if (family === 'white') target = [100, 0, 0];
  if (family === 'cream' && (!target || Math.hypot(target[1], target[2]) < 7)) target = [100, 1, 14];
  if (family === 'black' && !target) target = [20, 0, 0];
  const t = target ?? [50, 0, 0];
  const d = (l: number[]) => Math.hypot(l[1] - t[1], l[2] - t[2]) + 0.1 * Math.abs(l[0] - t[0]);
  const best = labs.slice().sort((x, y) => d(x.lab) - d(y.lab) || (x.h < y.h ? -1 : 1))[0];
  return { hex: best.h, family: gf };
}

export { paintedFrontsEnabled, paintedFrontsOn, resetPaintedFrontsFlag, type PaintedFrontsTable } from './paintedFrontsWall.ts';
