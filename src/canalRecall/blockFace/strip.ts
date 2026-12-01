/**
 * Facade strip planning: which municipal panoramas rectify each pand's
 * frontage, so the whole block face becomes ONE continuous elevation at one
 * scale, one ground line and (as far as coverage allows) one capture date.
 *
 * One date matters: shops change, scaffolding comes and goes, trees leaf out.
 * The plan picks the capture day that sees the most frontages squarely (leaf-off
 * months and recency break ties) and only falls back to another day for a pand
 * that day does not cover; each span records the date it actually shows.
 */
import {decodeThreeDBag, type CityJsonItem, type RD} from '../buildingRecipe/facts.ts';

export interface PanoRecord { panoId: string; timestamp: string; rd: RD; record: unknown }
export interface FrontSpan { pandId: string; a: RD; b: RD; normal: RD }
export interface PanoChoice { panoId: string; timestamp: string; distanceM: number; obliquityDeg: number; /** Sight lines clear of 5 (only with footprints). */ sightClear?: number }
export interface SpanPlan { pandId: string; date: string; fallback: boolean; panos: PanoChoice[] }
export interface StripPlan { date: string; spans: SpanPlan[]; coverage: number; candidatesByDate: Record<string, number>; sight?: StripSight }
/** Another pand's BAG outline (outer ring and holes, RD), an occluder for the sight test. */
export interface Footprint { pandId: string; rings: RD[][] }
/** A candidate panorama the sight test rejected for one span: `clear` of `rays` sight lines reached the front. */
export interface BlockedPano { panoId: string; timestamp: string; clear: number; rays: number }
/** The sight test's record: per span the candidates it rejected; `unseen` = spans no clear panorama sees on any day. */
export interface StripSight { minClearFraction: number; blocked: {pandId: string; panos: BlockedPano[]}[]; unseen: string[]; seen: number }

/**
 * Sight test parameters. Rays run from the camera to five points on the front (the ends inset END_INSET_M, the
 * quarters and the middle), each lifted OFF_FACADE_M along the outward normal so a neighbour flush with the front
 * does not graze it. A panorama counts when at least MIN_CLEAR_FRACTION of the rays cross no edge of another pand's
 * outline: 4 of 5, so a neighbour's bay window or stepped front cutting one end ray does not reject a view, but a
 * camera on a cross street behind the corner block does. Measured on the twelve lean pilot faces (2026-11-30): all 258
 * in-street panoramas the strips used score 5/5; the seven cross-street ones score 0-2. A 3/5 view still shows the
 * occluding corner block over a third of the plot, so 3 is not enough.
 */
export const SIGHT = {END_INSET_M: 0.5, OFF_FACADE_M: 0.15, MIN_CLEAR_FRACTION: 0.8} as const;

/** Occluder footprints of 3DBAG items (the LoD0 BAG outline, outer ring and holes). */
export function footprintsOf(items: CityJsonItem[]): Footprint[] {
  return items.map(item => ({pandId: Object.entries(item.feature.CityObjects).find(([, c]) => c.type === 'Building')![0].replace('NL.IMBAG.Pand.', ''), rings: decodeThreeDBag(item).bag}));
}

/** Proper crossing of segments pq and rs (touching at an end point does not count). */
function crosses(p: RD, q: RD, r: RD, s: RD): boolean {
  const o = (a: RD, b: RD, c: RD) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const d1 = o(r, s, p), d2 = o(r, s, q), d3 = o(p, q, r), d4 = o(p, q, s);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}

/**
 * Line of sight from a panorama camera to a frontage: how many of the sight lines (see SIGHT) cross no edge of any
 * footprint other than the span's own pand. On a narrow street a panorama on a cross street passes the distance and
 * obliquity window but looks through the block across the street (Tweede Leliedwarsstraat 18-24, 2026-11-30).
 */
export function sightClear(cam: RD, span: FrontSpan, footprints: Footprint[]): {clear: number; rays: number; ok: boolean} {
  const dx = span.b[0] - span.a[0], dy = span.b[1] - span.a[1], len = Math.hypot(dx, dy) || 1;
  const inset = Math.min(SIGHT.END_INSET_M, len / 4) / len, off = SIGHT.OFF_FACADE_M;
  const ts = [inset, 0.25, 0.5, 0.75, 1 - inset];
  const targets: RD[] = ts.map(t => [span.a[0] + dx * t + span.normal[0] * off, span.a[1] + dy * t + span.normal[1] * off]);
  const lo = [Math.min(cam[0], ...targets.map(t => t[0])), Math.min(cam[1], ...targets.map(t => t[1]))];
  const hi = [Math.max(cam[0], ...targets.map(t => t[0])), Math.max(cam[1], ...targets.map(t => t[1]))];
  const near = footprints.filter(f => f.pandId !== span.pandId && f.rings.some(r => r.some(p => p[0] >= lo[0] - 60 && p[0] <= hi[0] + 60 && p[1] >= lo[1] - 60 && p[1] <= hi[1] + 60)));
  let clear = 0;
  for (const t of targets) {
    const blocked = near.some(f => f.rings.some(r => r.some((p, k) => crosses(cam, t, p, r[(k + 1) % r.length]))));
    if (!blocked) clear++;
  }
  return {clear, rays: targets.length, ok: clear / targets.length >= SIGHT.MIN_CLEAR_FRACTION};
}

const day = (t: string) => t.slice(0, 10);
const leafOff = (t: string) => { const m = Number(t.slice(5, 7)); return m <= 4 || m >= 11; };

/** Panoramas that see a frontage (camera in front, 5-30 m from its midpoint, obliquity <= maxObliquity). */
export function panoCandidates(span: FrontSpan, panos: PanoRecord[], maxObliquityDeg = 45): (PanoChoice & {rd: RD})[] {
  const mid: RD = [(span.a[0] + span.b[0]) / 2, (span.a[1] + span.b[1]) / 2];
  return panos.flatMap(p => {
    const v = [p.rd[0] - mid[0], p.rd[1] - mid[1]], d = Math.hypot(v[0], v[1]), standoff = v[0] * span.normal[0] + v[1] * span.normal[1];
    if (standoff < 3 || d < 5 || d > 30) return [];
    const obl = Math.acos(Math.min(1, standoff / d)) * 180 / Math.PI;
    return obl <= maxObliquityDeg ? [{panoId: p.panoId, timestamp: p.timestamp, distanceM: +d.toFixed(1), obliquityDeg: +obl.toFixed(1), rd: p.rd}] : [];
  }).sort((x, y) => x.obliquityDeg - y.obliquityDeg);
}

/** Up to `perSpan` panoramas from one day, spread >= 2.5 m apart (occluders differ, so a median removes them). */
function pickFrom(cands: (PanoChoice & {rd: RD})[], date: string, perSpan: number): PanoChoice[] {
  const out: (PanoChoice & {rd: RD})[] = [];
  for (const c of cands) if (day(c.timestamp) === date && out.length < perSpan && out.every(o => Math.hypot(o.rd[0] - c.rd[0], o.rd[1] - c.rd[1]) > 2.5)) out.push(c);
  return out.map(({rd: _rd, ...rest}) => rest);
}

/** `spanDates`: per-pand capture day overrides (scaffolding, a parked van or a closed shutter on the face's day). */
/** The panoramas not captured on one of `days` (YYYY-MM-DD): days whose images are not published are never planned. */
export function withoutDays(panos: PanoRecord[], days: string[]): PanoRecord[] {
  return days.length ? panos.filter(p => !days.includes(day(p.timestamp))) : panos;
}

/**
 * `footprints`: the other pands' outlines around the face. When given, a candidate panorama counts for a span only if
 * sightClear passes; rejected ones are recorded in `sight`, and a span with no clear view on any day keeps no panorama
 * (grey) instead of borrowing a blocked one. Absent, the plan is byte-identical to the plan without the test.
 */
export function planStrip(spans: FrontSpan[], panos: PanoRecord[], options: {perSpan?: number; date?: string; spanDates?: Record<string, string>; footprints?: Footprint[]} = {}): StripPlan {
  const perSpan = options.perSpan ?? 3;
  const fps = options.footprints;
  const blocked: {pandId: string; panos: BlockedPano[]}[] = [];
  const cands = spans.map(s => {
    const all = panoCandidates(s, panos);
    if (!fps) return all;
    const bad: BlockedPano[] = [];
    const kept = all.flatMap(c => { const r = sightClear(c.rd, s, fps); if (!r.ok) bad.push({panoId: c.panoId, timestamp: c.timestamp, clear: r.clear, rays: r.rays}); return r.ok ? [{...c, sightClear: r.clear}] : []; });
    blocked.push({pandId: s.pandId, panos: bad});
    // Fully clear views first, then the straightest.
    return kept.sort((x, y) => y.sightClear - x.sightClear || x.obliquityDeg - y.obliquityDeg);
  });
  const dates = [...new Set(panos.map(p => day(p.timestamp)))];
  const covered = (date: string) => cands.filter(c => c.some(x => day(x.timestamp) === date && x.obliquityDeg <= 35)).length;
  const candidatesByDate = Object.fromEntries(dates.map(d => [d, covered(d)]));
  const ranked = [...dates].sort((a, b) => covered(b) - covered(a) || Number(leafOff(b)) - Number(leafOff(a)) || b.localeCompare(a));
  const date = options.date ?? ranked[0];
  const plans = spans.map((s, i) => {
    const override = Object.entries(options.spanDates ?? {}).find(([k]) => s.pandId.endsWith(k))?.[1];
    let picks = pickFrom(cands[i], override ?? date, perSpan), used = override ?? date;
    if (!picks.length) {
      const alt = ranked.find(d => d !== date && pickFrom(cands[i], d, 1).length);
      if (alt) { picks = pickFrom(cands[i], alt, perSpan); used = alt; }
    }
    return {pandId: s.pandId, date: used, fallback: used !== date, panos: picks};
  });
  const out: StripPlan = {date, spans: plans, coverage: plans.filter(p => p.panos.length && !p.fallback).length / Math.max(1, plans.length), candidatesByDate};
  if (fps) {
    const unseen = plans.filter(p => !p.panos.length).map(p => p.pandId);
    out.sight = {minClearFraction: SIGHT.MIN_CLEAR_FRACTION, blocked, unseen, seen: (plans.length - unseen.length) / Math.max(1, plans.length)};
  }
  return out;
}

/**
 * Whether a face's strip can carry the lean pipeline: every plot needs at least one clear panorama (any day). The lean
 * author and judge read each plot from its strip crop, so a grey plot would be authored from nothing (dice), and a
 * blocked view would be authored from the wrong building. STRIP_SEEN_MIN = 1: no plot may be unseen.
 */
export const STRIP_SEEN_MIN = 1;
export function stripHold(sight: StripSight | undefined): string | null {
  if (!sight || sight.seen >= STRIP_SEEN_MIN) return null;
  return `${sight.unseen.length} plot(s) have no panorama with a clear sight line: ${sight.unseen.map(p => p.slice(-6)).join(', ')}`;
}

/**
 * The same hold on a strip already recorded (strip.json), for the strips planned before the sight test or without its
 * record: laurierdwars-19-97 (2026-12-02) reached the author with two of seven plots grey (no panorama on any day) and two
 * more seen only from 41-45 degrees off square on a fallback day, drawn as magnified close-ups; the author read nothing
 * usable and the face was staged anyway. A plot is unseen when its span lists no panorama or the strip draws at least
 * `greyShare` of it as the no-data grey; it is oblique when every panorama of it looks at least `obliqueDeg` off square.
 * Held: any unseen plot (STRIP_SEEN_MIN), or unseen and oblique plots together at least `poorShare` of the plots.
 */
export const RECORDED_STRIP = {greyShare: 0.5, obliqueDeg: 40, poorShare: 0.5, greyTolerance: 4} as const;
export interface RecordedSpan { pandId: string; panoramas?: {obliquityDeg?: number | null}[] }
export function recordedStripHold(spans: RecordedSpan[], greyShares: (number | null)[] = [], r = RECORDED_STRIP): {hold: string | null; unseen: string[]; oblique: string[]} {
  const unseen: string[] = [], oblique: string[] = [];
  spans.forEach((s, i) => {
    const panos = s.panoramas ?? [];
    if (!panos.length || (greyShares[i] ?? 0) >= r.greyShare) unseen.push(s.pandId);
    else if (panos.every(p => (p.obliquityDeg ?? 0) >= r.obliqueDeg)) oblique.push(s.pandId);
  });
  const six = (ids: string[]) => ids.map(p => p.slice(-6)).join(', ');
  const poor = unseen.length + oblique.length;
  const hold = unseen.length >= STRIP_SEEN_MIN
    ? `${unseen.length} of ${spans.length} plot(s) unseen on the recorded strip (no panorama, or at least ${r.greyShare * 100}% no-data grey): ${six(unseen)}${oblique.length ? `; ${oblique.length} more seen only ${r.obliqueDeg}+ degrees off square: ${six(oblique)}` : ''}`
    : spans.length && poor / spans.length >= r.poorShare
    ? `${oblique.length} of ${spans.length} plot(s) seen only ${r.obliqueDeg}+ degrees off square on the recorded strip: ${six(oblique)}`
    : null;
  return {hold, unseen, oblique};
}

/** Share of a span's strip pixels (RGB rows, `width` wide) drawn as the no-data grey (128, 128, 128) give or take JPEG noise. */
export function spanGreyShare(rgb: ArrayLike<number>, width: number, height: number, px: [number, number], tol: number = RECORDED_STRIP.greyTolerance): number {
  const x0 = Math.max(0, Math.round(px[0])), x1 = Math.min(width, Math.round(px[1]));
  let n = 0, g = 0;
  for (let y = 0; y < height; y++) for (let x = x0; x < x1; x++) {
    const o = (y * width + x) * 3;
    n++;
    if (Math.abs(rgb[o] - 128) <= tol && Math.abs(rgb[o + 1] - 128) <= tol && Math.abs(rgb[o + 2] - 128) <= tol) g++;
  }
  return n ? g / n : 0;
}

/** Per-channel median of RGBA crops (alpha 255 = valid sample); alpha 0 where no crop saw the pixel. */
export function medianFuse(crops: Uint8ClampedArray[], width: number, height: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(width * height * 4), s: number[][] = [[], [], []];
  for (let i = 0; i < width * height; i++) {
    s.forEach(a => (a.length = 0));
    for (const c of crops) if (c[i * 4 + 3] === 255) for (let k = 0; k < 3; k++) s[k].push(c[i * 4 + k]);
    if (!s[0].length) { out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = 128; continue; }
    for (let k = 0; k < 3; k++) { s[k].sort((a, b) => a - b); out[i * 4 + k] = s[k][s[k].length >> 1]; }
    out[i * 4 + 3] = 255;
  }
  return out;
}
