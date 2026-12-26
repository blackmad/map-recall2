/**
 * Photo fronts: a house front drawn from the reading of its own street photo.
 *
 * The row templates (buurtGenerator) draw streets of one design. In the Museumkwartier and Willemspark every house differs,
 * so here each pand has its own reading (storeys, roof edge, cornice, bay windows, balconies, bands; read in bulk by a
 * vision model from straight photos, scripts/photo-fronts/README.md) and becomes one front record of the renderer
 * (houseLine/rowFront.ts). Width, height, year and the front line come from the registers, as for the row templates.
 *
 * What a reading does not say is left to today's drawing; what a check by eye found unreliable is not used (`trusted`).
 * A reading that contradicts the measured height draws nothing and is reported. Pure: no fs, no DOM.
 */
import type { RowCrownFamily, RowDormerDraw, RowFrontRecord, RowSeriesDraw } from '../houseLine/rowFront.ts';
import { hexToOklab, oklabToHex } from '../houseSpec/wallColour.ts';
import { variedTone, type JudgedFamily } from '../houseSpec/judgedColour.ts';
import type { GenMember, GenRow } from '../buurtGenerator/rows.ts';

export type PhotoTop = 'cornice' | 'flat' | 'eaves' | 'spout' | 'neck' | 'bell' | 'step' | 'point';
export interface PhotoReading {
  shows_front: boolean | null; fronts: number | null; storeys: number | null; bays: number | null;
  top: PhotoTop | null; cornice: 'none' | 'simple' | 'bracketed' | 'heavy' | 'frieze' | null;
  roof: 'none' | 'dormers' | 'mansard' | 'set-back' | null;
  wall: 'brick' | 'painted-brick' | 'stucco' | 'stone' | null; wall_colour: string | null;
  windows: 'sash' | 't-window' | 'casement' | 'large-pane' | null;
  balconies: number[] | null; bay_windows: number[] | null; bands: boolean | null; unsure?: string[];
}
export type PhotoSkip = 'no-front' | 'unread' | 'two-fronts' | 'too-wide' | 'height-disagrees';

/** The storey pitch a reading must give with the measured wall height (m); outside it one of the two is wrong. */
export const PITCH_M = [2.7, 4.9] as const;
/** The storey pitch under a mansard, whose foot no register gives. */
const MANSARD_PITCH_M = 4.2;
export const PHOTO_FRONT = { maxM: 32, maxGableM: 9, maxOneBayM: 14, minRoofRiseM: 1.5, maxRoofRiseM: 4.5, gableRiseM: [1.8, 5] as const, dormerEveryM: 4, bayM: 2.3 } as const;
/** From this year on a read T-window or casement is the 1920s casement under a toplight. */
const CASEMENT_FROM = 1910;
const GABLES: ReadonlySet<PhotoTop> = new Set(['spout', 'neck', 'bell', 'step', 'point']);
/** From one bay's width on, a reading that counted window groups for windows (or saw half the front) is overruled (m). */
const MAX_BAY_M = { sash: 2.7, casement: 3.6 } as const;

/**
 * The wall's family from the reading's two words. The colour itself is the house line's own tone for that family: measured
 * on these photos the brick came out grey or blue on half of 40 fronts (glass, sky cast, trees), while the words held.
 */
export function wallFamilyOf(r: PhotoReading): JudgedFamily | null {
  const c = r.wall_colour;
  if (r.wall === 'stone') return c === 'buff' ? 'sandstone' : 'grey-stone';
  if (r.wall === 'stucco' || r.wall === 'painted-brick') return c === 'white' ? 'painted-white' : c === 'buff' ? 'cream-render' : c === 'grey' ? 'pale-grey-stucco' : c === 'dark' ? 'painted-black' : null;
  if (r.wall !== 'brick') return null;
  switch (c) {
    case 'brown': return 'brown-brick';
    case 'red-brown': return 'red-brown-brick';
    case 'orange': case 'red': return 'orange-red-brick';
    case 'buff': case 'yellow': return 'buff-brick';
    case 'grey': return 'dark-grey-brick';
    case 'dark': return 'dark-brown-brick';
    case 'white': return 'painted-white';
    default: return null;
  }
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const r2 = (v: number) => Math.round(v * 100) / 100;

/** The family's tone, drawn towards a second one where the game's frame came out stronger than the street photos. */
const SOFTENED: Partial<Record<JudgedFamily, readonly [JudgedFamily, number]>> = {
  'red-brown-brick': ['brown-brick', 0.5], 'orange-red-brick': ['brown-brick', 0.35], 'buff-brick': ['grey-stone', 0.45],
};
export function wallToneOf(family: JudgedFamily, seed: string): string {
  const soft = SOFTENED[family], own = variedTone(family, seed);
  if (!soft) return own;
  const a = hexToOklab(own), b = hexToOklab(variedTone(soft[0], seed)), t = soft[1];
  return oklabToHex([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
}

/** Several photos of one pand (`<pand>-1`, `-2`): the field most of them agree on, the first photo's on a tie. */
export function mergeReadings(all: readonly PhotoReading[]): PhotoReading | null {
  const shown = all.filter(r => r.shows_front);
  if (!shown.length) return null;
  const out = { ...shown[0] } as Record<string, unknown>;
  for (const k of Object.keys(shown[0]) as (keyof PhotoReading)[]) {
    const votes = new Map<string, { n: number; v: unknown }>();
    for (const r of shown) if (r[k] !== null && r[k] !== undefined) { const s = JSON.stringify(r[k]), e = votes.get(s) ?? { n: 0, v: r[k] }; e.n++; votes.set(s, e); }
    let best: { n: number; v: unknown } | null = null;
    for (const e of votes.values()) if (!best || e.n > best.n) best = e;
    out[k] = best?.v ?? null;
  }
  return out as unknown as PhotoReading;
}

/**
 * The reading with its unreliable parts taken out (20 photos checked by eye, 2026-12-26): on a flat-topped front of the
 * 1920s the curved band over the ground storey was read as a balcony (4 of 10), and its slight swell as a bay window.
 */
export function trusted(r: PhotoReading): PhotoReading {
  const doubt = new Set(r.unsure ?? []), low = (rows: number[] | null) => !!rows && rows.every(k => k <= 1);
  return {
    ...r,
    balconies: doubt.has('balconies') || (r.top === 'flat' && low(r.balconies)) ? [] : (r.balconies ?? []).filter(k => k >= 1),
    bay_windows: doubt.has('bay_windows') || (r.top === 'flat' && low(r.bay_windows)) ? [] : r.bay_windows ?? [],
  };
}

function dormersOf(widthM: number): RowDormerDraw[] {
  const n = clamp(Math.round(widthM / PHOTO_FRONT.dormerEveryM), 1, 4);
  return Array.from({ length: n }, (_, i) => ({ a: r2((i + 0.5) / n), kind: 'plain' as const }));
}

/** A front's height from the height survey (scripts/buurt-generators/measure-roofs.ts): the first metre behind the front line. */
export interface FrontHeight { form: string; eavesM: number; ridgeM: number }
/**
 * The wall's height (m): the first of the survey, 3DBAG's eaves and 3DBAG's whole height that fits the storeys counted in
 * the photo. 3DBAG's eaves is the roof's lowest edge, often a rear wing's (5 m on a three-storey front). A gable's wall ends
 * at its foot, which no register gives: the storeys at the district's pitch.
 */
export function wallHeight(m: GenMember, storeys: number, gabled: boolean, h: FrontHeight | undefined, pitchM: number, roofRead = false): { wallM: number; topM: number; from: string } | null {
  const fits = (v: number | null | undefined): v is number => typeof v === 'number' && v / storeys >= PITCH_M[0] && v / storeys <= PITCH_M[1];
  const { eavesM, ridgeM, heightM } = m.pand, tall = Math.max(h && h.form !== 'unclear' ? h.ridgeM : 0, heightM ?? 0, ridgeM ?? 0);
  if (gabled) { const wallM = storeys * pitchM; return tall >= wallM ? { wallM, topM: tall, from: `${storeys} storeys of ${pitchM.toFixed(2)} m` } : null; }
  for (const [v, from] of [[h && h.form !== 'unclear' ? h.eavesM : null, 'AHN4 at the front line'], [eavesM, '3DBAG eaves'], [heightM, '3DBAG height']] as const) if (fits(v)) return { wallM: v, topM: Math.max(tall, v), from };
  // A mansard rises so steeply that the survey's first metre is already its top: the wall is what the storeys need, the rest is roof.
  const steep = storeys * MANSARD_PITCH_M;
  if (roofRead && tall > steep && tall - steep <= PHOTO_FRONT.maxRoofRiseM + 1.5) return { wallM: steep, topM: tall, from: `${storeys} storeys of ${MANSARD_PITCH_M} m under a steep roof` };
  return null;
}

/** One pand's front record, or why it draws none. `join` names the neighbours that share its design (one series). */
export function photoFront(m: GenMember, raw: PhotoReading, seriesId: string, joins: { left?: boolean; right?: boolean } = {}, height?: FrontHeight, pitchM = 3.7): RowFrontRecord | PhotoSkip {
  const r = trusted(raw), w = m.front.lengthM, { year } = m.pand;
  if (!r.shows_front || r.storeys === null || r.top === null) return 'unread';
  if (r.fronts === 2) return 'two-fronts';
  // A broad front's read gable is a small one over its middle, under the eaves of a roof along the street.
  const gabled = GABLES.has(r.top) && w <= PHOTO_FRONT.maxGableM;
  if (w > PHOTO_FRONT.maxM) return 'too-wide';
  const height0 = wallHeight(m, r.storeys, gabled, height, pitchM, r.roof === 'mansard' || r.roof === 'dormers');
  if (!height0) return 'height-disagrees';
  const { wallM, topM } = height0, rise = topM - wallM, pitch = wallM / r.storeys;
  const gableRise = gabled ? r2(clamp(rise, ...PHOTO_FRONT.gableRiseM)) : 0;
  const roofRise = r2(clamp(rise, PHOTO_FRONT.minRoofRiseM, PHOTO_FRONT.maxRoofRiseM));
  const material = m.pand.roofSlot === 'slate' ? 'slate' as const : 'tile' as const;
  const roofed = !gabled && r.top !== 'flat' && (GABLES.has(r.top) || r.roof === 'dormers' || r.roof === 'mansard' || r.top === 'eaves' || rise >= PHOTO_FRONT.minRoofRiseM);
  const roofStorey: NonNullable<RowSeriesDraw['roofStorey']> = gabled ? { kind: 'pitched', riseM: gableRise, material, dormers: [] }
    : !roofed ? { kind: 'none', riseM: 0, dormers: [] }
    : { kind: r.roof === 'mansard' ? 'mansard' : 'pitched', riseM: roofRise, material: r.roof === 'mansard' ? 'slate' : material,
      dormers: r.roof === 'dormers' || r.roof === 'mansard' ? dormersOf(w) : [], ...(joins.left || joins.right ? { joins } : {}), frontM: r2(w) };
  // The registers' outline already carries a bay window that stands out of the front line.
  const oneBay = w <= PHOTO_FRONT.maxOneBayM; // which bay is not read: on a wide front the middle would be a guess
  const erkerRows = m.front.erkers.length || !oneBay ? [] : (r.bay_windows ?? []).filter(k => k < r.storeys!);
  const balconyRows = (oneBay ? r.balconies ?? [] : []).filter(k => k < r.storeys! && !erkerRows.includes(k));
  const late = (year ?? 0) >= CASEMENT_FROM && (r.windows === 't-window' || r.windows === 'casement');
  const wide = (year ?? 0) >= CASEMENT_FROM ? MAX_BAY_M.casement : MAX_BAY_M.sash, read = r.bays !== null && w / r.bays <= wide;
  const bays = clamp(read ? r.bays! : Math.round(w / PHOTO_FRONT.bayM), 1, Math.max(1, Math.floor(w / 1.2)));
  const family = wallFamilyOf(r);
  const cornice = gabled || r.top === 'flat' ? 'none' : r.cornice && r.cornice !== 'none' ? r.cornice : 'simple';
  const series: RowSeriesDraw = {
    id: seriesId, omitExtras: ['wall-anchors', 'white-window-frames', 'eared-surrounds'], cornice, roofStorey,
    ...(r.bands ? { extras: ['speklagen'] } : {}),
    ...(erkerRows.length ? { erker: { storeys: erkerRows, kind: 'canted' as const } } : {}),
    ...(balconyRows.length ? { balcony: { storeys: balconyRows, axis: 'centre' as const } } : {}),
    look: { bays, year, heightM: r2(wallM), seed: seriesId, whiteFrames: true, ...(late ? { sash: 'transom' as const } : {}) },
  };
  const crown: RowFrontRecord['crown'] = gabled ? { family: r.top as RowCrownFamily, riseM: gableRise, atticWindows: 1 } : { family: 'cornice' };
  return {
    pandId: m.pand.id.replace(/^NL\.IMBAG\.Pand\./, ''), topM: r2(wallM + gableRise), eavesM: r2(wallM), crown, storeys: r.storeys, bays, confidence: 0.7,
    sources: { record: `photo-fronts ${m.front.street}`, eaves: `${height0.from} ${r2(wallM)} m, ${r.storeys} storeys read (${pitch.toFixed(2)} m each)`,
      design: 'read from the pand\'s own street photo', bays: read ? 'read' : `the front's width ${w.toFixed(1)} m`,
      ...(family ? { wall: `read as ${r.wall_colour} ${r.wall}` } : {}) },
    ...(family ? { wall: { hex: wallToneOf(family, seriesId), source: 'judged', ...(r.wall === 'stucco' ? { finish: 'stucco' } : r.wall === 'painted-brick' ? { finish: 'paint' } : {}) } } : {}),
    series, spanM: r2(w),
  } as RowFrontRecord;
}

/** A published row front as the coverage count sees it. */
export interface FrontLine { pandId: string; sources?: { record?: string; bays?: string } }
/** A record this module made; the row templates and the house rows share the file with it. */
export const isPhotoFront = (r: Pick<FrontLine, 'sources'>): boolean => !!r.sources?.record?.startsWith('photo-fronts ');
/** What a published photo front counts for: storeys are always read, and with its window bays read too it is a front drawn from its photo. */
export const frontEvidence = (r: FrontLine): 'front' | 'part' | null => (!isPhotoFront(r) ? null : r.sources?.bays === 'read' ? 'front' : 'part');

/** Neighbours of one year with the same reading are one design: they share a series, so its seed and roof. */
export function photoFronts(rows: readonly GenRow[], readings: ReadonlyMap<string, PhotoReading>, described: ReadonlySet<string>, heights: Readonly<Record<string, FrontHeight>> = {}): { records: RowFrontRecord[]; skipped: { id: string; reason: PhotoSkip }[] } {
  const records: RowFrontRecord[] = [], skipped: { id: string; reason: PhotoSkip }[] = [];
  const num = (id: string) => id.replace(/^NL\.IMBAG\.Pand\./, '');
  // The district's storey pitch, from the straight fronts whose measured wall fits their storeys.
  const pitches = rows.flatMap(row => row.members.flatMap(m => {
    const r = readings.get(num(m.pand.id)), h = heights[num(m.pand.id)];
    if (!r?.storeys || !r.top || GABLES.has(r.top) || !h || h.form === 'unclear') return [];
    const p = h.eavesM / r.storeys; return p >= PITCH_M[0] && p <= PITCH_M[1] ? [p] : [];
  })).sort((a, b) => a - b), pitchM = pitches.length >= 10 ? pitches[pitches.length >> 1] : 3.7;
  for (const row of rows) {
    const key = row.members.map(m => {
      const id = num(m.pand.id), r = readings.get(id);
      return r && !described.has(id) ? JSON.stringify([m.pand.year, r.storeys, r.top, r.roof, r.windows, r.cornice, r.wall_colour]) : null;
    });
    let start = 0;
    row.members.forEach((m, i) => {
      if (i && key[i] !== key[i - 1]) start = i;
      const id = num(m.pand.id), r = readings.get(id);
      if (!r || described.has(id)) return;
      const rec = photoFront(m, r, `photo-${num(row.members[start].pand.id).slice(-6)}`, { ...(i > start ? { left: true } : {}), ...(i + 1 < key.length && key[i + 1] === key[i] ? { right: true } : {}) }, heights[id], pitchM);
      if (typeof rec === 'string') skipped.push({ id, reason: rec }); else records.push(rec);
    });
  }
  return { records, skipped };
}
