/**
 * Recency-first panorama choice (lane r25-e, 2026-11-29): the one place that says which Gemeente Amsterdam street
 * panorama capture a picker takes, and the one place that builds the panorama API's URLs.
 *
 * The rule (David, 2026-11-29: "recency obviously matters a ton"): the newest mission year that has a usable capture
 * wins. "Usable" is the caller's predicate (distance window, obliquity limit, wall not clipped, glare, foliage). An
 * older year is used only when no newer capture is usable, and the pick says why ("fallback: no usable 2025/2024
 * capture: obliquity 62°"). Inside a year the caller's quality order (squarest, nearest, ...) decides. A seasonal
 * preference (winter, leaf-off, low foliage) acts only inside the newest two mission years present, and never reaches
 * more than PREFER_MAX_YEARS_OLDER years behind the newest usable year. Every pick carries its year and the newest
 * year available, so a sheet can print "photo 2019, newest 2025".
 *
 * Why: before this module about 40 scripts listed captures and sorted them their own way; pand-reference rankPanos
 * gave recency 0.3 deg of obliquity per year, so Jan Pieter Heijestraat 0363100012216988 (pipoos) framed a 2019-12-09
 * capture over 2024/2025 ones that show the current shop.
 *
 * Pure and dependency-free (erasable TypeScript only), so a `.mjs` script run by plain node can import it, and the
 * guard scripts/panoramas/check-picker.ts can require every other file to go through it.
 */

/** The panorama API's list endpoint. Build URLs with panoramaListUrl / panoramaRecordUrl, never by hand. */
export const PANORAMA_API = 'https://api.data.amsterdam.nl/panorama/panoramas/';

/** A seasonal preference reaches at most this many years behind the newest usable year (and only the newest two years present). */
export const PREFER_MAX_YEARS_OLDER = 2;
/** How many distinct mission years (newest first) a seasonal preference may choose between. */
export const PREFER_WINDOW_YEARS = 2;

export type ListQuery = {
  /** [lng, lat] (WGS84); with `radius`. */
  near?: readonly [number, number];
  radius?: number;
  /** minLng,minLat,maxLng,maxLat (WGS84). */
  bbox?: string | readonly number[];
  pageSize?: number;
  /** The API's tag filter, e.g. 'surface-water' (the boat missions). */
  tags?: string;
  /** ISO date; the API's timestamp_after. A recency pick should not need it (the pick prefers newer years itself). */
  timestampAfter?: string;
  timestampBefore?: string;
  /** The API's newest_in_range: only the newest capture per spot. */
  newestInRange?: boolean;
  /** Coordinates' srid; 4326 unless the caller says otherwise. */
  srid?: number | null;
};

/** The list endpoint for a query (one page; follow `_links.next.href` for the rest). */
export function panoramaListUrl(q: ListQuery): string {
  const parts: string[] = [];
  if (q.near) parts.push(`near=${q.near[0].toFixed(6)},${q.near[1].toFixed(6)}`);
  if (q.radius !== undefined) parts.push(`radius=${q.radius}`);
  if (q.bbox !== undefined) parts.push(`bbox=${typeof q.bbox === 'string' ? q.bbox : q.bbox.join(',')}`);
  if (q.srid !== null && (q.near || q.srid !== undefined)) parts.push(`srid=${q.srid ?? 4326}`);
  if (q.pageSize !== undefined) parts.push(`page_size=${q.pageSize}`);
  if (q.tags) parts.push(`tags=${q.tags}`);
  if (q.timestampAfter) parts.push(`timestamp_after=${q.timestampAfter}`);
  if (q.timestampBefore) parts.push(`timestamp_before=${q.timestampBefore}`);
  if (q.newestInRange) parts.push('newest_in_range=true');
  return `${PANORAMA_API}?${parts.join('&')}`;
}

/** One capture's record (also its citable source URL). */
export const panoramaRecordUrl = (panoId: string): string => `${PANORAMA_API}${encodeURIComponent(panoId)}/`;

/** The API's thumbnail endpoint (a rendered view of one capture). */
export const panoramaThumbnailUrl = (panoId: string, q: Record<string, string | number>): string =>
  `${PANORAMA_API.replace('/panoramas/', '/thumbnail/')}${encodeURIComponent(panoId)}/?${Object.entries(q).map(([k, v]) => `${k}=${v}`).join('&')}`;

/** Anything a picker holds: an API record, a pand-reference PanoPick, or a caller's own candidate wrapping one. */
export type YearSource = { mission_year?: unknown; missionYear?: unknown; timestamp?: unknown; capturedAt?: unknown; captureDate?: unknown };

/** The capture's mission year (the API's mission_year: a 2023-01-10 capture can belong to the 2022 mission), else the timestamp's year. */
export function captureYear(p: YearSource): number {
  const y = Number(p.missionYear ?? p.mission_year);
  if (Number.isFinite(y) && y > 1900) return y;
  const t = String(p.timestamp ?? p.capturedAt ?? p.captureDate ?? '');
  const ty = Number(t.slice(0, 4));
  return Number.isFinite(ty) && ty > 1900 ? ty : 0;
}

/** Capture timestamp as text ('' when absent), for newest-date-first ties. */
export const captureTime = (p: YearSource): string => String(p.timestamp ?? p.capturedAt ?? p.captureDate ?? '');

/** Nov-Apr (bare trees); the month of an ISO timestamp. */
export const isLeafOffMonth = (timestamp: string): boolean => { const m = Number(String(timestamp).slice(5, 7)); return m <= 4 || m >= 11; };
/** Nov-Mar (house:frames --season winter). */
export const isWinterMonth = (timestamp: string): boolean => { const m = Number(String(timestamp).slice(5, 7)); return m <= 3 || m >= 11; };

export type RecencyOptions<T> = {
  /** The candidate's mission year (default captureYear on the candidate, or on its `record` / `rec` / `pano` / `p`). */
  year?: (c: T) => number;
  /** Order inside one year (and, with `prefer`, inside the preference window after the preference): today's quality order. */
  quality?: (a: T, b: T) => number;
  /** A seasonal preference (true or a lower number is better): winter, leaf-off, low foliage. Acts only in the preference window. */
  prefer?: (c: T) => number | boolean;
  /** Distinct mission years the preference may choose between (default PREFER_WINDOW_YEARS). */
  preferWindowYears?: number;
  /** ... never more than this many years behind the newest year (default PREFER_MAX_YEARS_OLDER). */
  preferMaxYearsOlder?: number;
};

const defaultYear = (c: any): number => captureYear(c?.record ?? c?.rec ?? c?.pano ?? c?.p ?? c?.camera ?? c ?? {}) || captureYear(c ?? {});
const preferKey = (v: number | boolean): number => typeof v === 'boolean' ? (v ? 0 : 1) : v;

/** Distinct years, newest first. */
export const yearsNewestFirst = (years: Iterable<number>): number[] => [...new Set(years)].filter(y => y > 0).sort((a, b) => b - a);

/** The years a seasonal preference may act in: the newest two present, and none more than preferMaxYearsOlder behind the newest. */
export function preferWindow(years: Iterable<number>, o: { preferWindowYears?: number; preferMaxYearsOlder?: number } = {}): Set<number> {
  const ys = yearsNewestFirst(years);
  if (!ys.length) return new Set();
  const floor = ys[0] - (o.preferMaxYearsOlder ?? PREFER_MAX_YEARS_OLDER);
  return new Set(ys.slice(0, o.preferWindowYears ?? PREFER_WINDOW_YEARS).filter(y => y >= floor));
}

/**
 * The recency comparator over a candidate set: newest mission year first; with `prefer`, the preference window's years
 * form one band where the preference decides first. Ties fall to `quality`. Chain a usability tier in front of it
 * (`tier(a) - tier(b) || cmp(a, b)`) when the caller keeps unusable captures as a last resort.
 */
export function recencyComparator<T>(items: readonly T[], o: RecencyOptions<T> = {}): (a: T, b: T) => number {
  const year = o.year ?? defaultYear;
  const win = o.prefer ? preferWindow(items.map(year), o) : new Set<number>();
  return (a, b) => {
    const ya = year(a), yb = year(b);
    if (o.prefer) {
      const ia = win.has(ya) ? 0 : 1, ib = win.has(yb) ? 0 : 1;
      if (ia !== ib) return ia - ib;
      if (ia === 0) { const d = preferKey(o.prefer(a)) - preferKey(o.prefer(b)); if (d) return d; }
    }
    return yb - ya || (o.quality ? o.quality(a, b) : 0);
  };
}

/** A copy of `items`, recency first (recencyComparator; stable, so the input order breaks remaining ties). */
export function orderRecencyFirst<T>(items: readonly T[], o: RecencyOptions<T> = {}): T[] {
  const cmp = recencyComparator(items, o);
  return items.map((c, i) => ({ c, i })).sort((a, b) => cmp(a.c, b.c) || a.i - b.i).map(x => x.c);
}

/** Newest first for plain capture dates or timestamps (ISO strings sort as text). */
export const newestFirst = (dates: Iterable<string>): string[] => [...dates].sort((a, b) => (a < b ? 1 : a > b ? -1 : 0));

/** true: usable; false or a reason: not (the reason goes into the fallback note). */
export type Verdict = boolean | string;

export type RecencyPick<T> = {
  pick: T | null;
  year: number | null;
  /** Newest year among every candidate passed in (usable or not). */
  newestYear: number | null;
  /** Newest year that had a usable candidate. */
  newestUsableYear: number | null;
  /** The pick is STALE_GAP_YEARS or more older than the newest year present. */
  stale: boolean;
  /** Why an older year won: "fallback: no usable 2025/2024 capture: obliquity 62°". null when the newest year won. */
  fallback: string | null;
  /** "photo 2019, newest 2025" when stale (a gap of STALE_GAP_YEARS or more), else null. */
  note: string | null;
  /** Usable candidates, recency first. */
  ordered: T[];
  /** Unusable candidates and why. */
  rejected: { item: T; year: number; why: string }[];
};

/** The recency-first pick: the usable candidates ordered by recencyComparator, the first wins; the rest report why. */
export function pickRecencyFirst<T>(items: readonly T[], o: RecencyOptions<T> & { usable?: (c: T) => Verdict } = {}): RecencyPick<T> {
  const year = o.year ?? defaultYear;
  const usable: T[] = [], rejected: { item: T; year: number; why: string }[] = [];
  for (const c of items) {
    const v = o.usable ? o.usable(c) : true;
    if (v === true) usable.push(c);
    else rejected.push({ item: c, year: year(c), why: typeof v === 'string' ? v : 'not usable' });
  }
  const ordered = orderRecencyFirst(usable, o);
  const pick = ordered[0] ?? null, py = pick === null ? null : year(pick);
  const all = yearsNewestFirst(items.map(year)), newestYear = all[0] ?? null;
  const newestUsableYear = yearsNewestFirst(usable.map(year))[0] ?? null;
  return { pick, year: py, newestYear, newestUsableYear, stale: py !== null && newestYear !== null && newestYear - py >= STALE_GAP_YEARS, fallback: fallbackNote(py, rejected), note: stalePhotoNote(py, newestYear), ordered, rejected };
}

/** "fallback: no usable 2025/2024 capture: obliquity 62°; glare 20%" for the rejected years newer than `year`. */
export function fallbackNote(year: number | null, rejected: readonly { year: number; why: string }[]): string | null {
  const newer = rejected.filter(r => year === null || r.year > year);
  if (!newer.length) return null;
  const ys = yearsNewestFirst(newer.map(r => r.year));
  const why = [...new Set(ys.flatMap(y => newer.filter(r => r.year === y).map(r => r.why)))].slice(0, 3);
  return `fallback: no usable ${ys.join('/')} capture: ${why.join('; ')}`;
}

/** "photo 2019, newest 2025" when the capture's year is at least `minGapYears` older than the newest; else null. */
/**
 * A pick is STALE only when a usable capture is at least this many years newer (David 2026-11-30: "decide yourself"). A one-year
 * gap is usually the foliage window doing its job (Sportstraat: a 2024 leaf-off capture over a 2025 summer one), so it is not flagged.
 * Same gap as the reach census (scripts/panoramas/reach-census.ts --gap, default 2).
 */
export const STALE_GAP_YEARS = 2;

export function stalePhotoNote(year: number | null | undefined, newestYear: number | null | undefined, minGapYears = STALE_GAP_YEARS): string | null {
  if (!year || !newestYear || newestYear - year < minGapYears) return null;
  return `photo ${year}, newest ${newestYear}`;
}
