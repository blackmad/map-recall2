// Fetch ahead: the files of the next models are put in the browser's own disk cache before they are asked for, so a model
// that comes into view waits for its unpacking only (David, 2026-12-25: "if the machine and bandwidth is fast, should we
// try optimistically downloading/caching more of the assets in the background to reduce pop-in?").
//
// Models load when they come into view, eight at a time, and a slot is held through the download. A turn into a side street
// brings dozens into view at once. What lies beside and behind the next stretch is known earlier than that.
//
// The bodies are read and dropped: nothing stays in memory (one tab already ran out, 24 December). Only while the game's own
// requests leave room, only on a connection the browser does not call slow, metered or mobile, and at most `capBytes`.
// It relies on the site keeping models for some minutes (scripts/hosting/pages-rules.json). Off unless `?fetchAhead=1`
// (or `=<MB>` for another limit).

import type { LngLat } from '../streamingLookAhead.js';

export const FETCH_AHEAD_CAP_MB = 80;
/** The point ahead that the ranking is centred on, and how far around it files are fetched, metres. */
export const FETCH_AHEAD_LEAD_M = 300;
export const FETCH_AHEAD_RADIUS_M = 700;
export const FETCH_AHEAD_IN_FLIGHT = 4;
/** Slower than this over the first files, megabits a second: stop for good. */
export const FETCH_AHEAD_MIN_MBPS = 10;
/** The rate is judged once this much has come in. */
const JUDGE_BYTES = 1_000_000;

/** The limit in bytes, or 0 when it is off. */
export function fetchAheadCap(search: string): number {
  const raw = new URLSearchParams(search).get('fetchAhead');
  if (raw == null || raw === '') return 0;
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return (n === 1 ? FETCH_AHEAD_CAP_MB : n) * 1e6;
}

export interface ConnectionInfo { saveData?: boolean; type?: string; effectiveType?: string; downlink?: number }

/** Whether the connection may be used for files nobody asked for yet. Safari and Firefox tell nothing: a touch device is then taken for mobile data. */
export function connectionAllows(c: ConnectionInfo | null | undefined, coarsePointer: boolean): boolean {
  if (!c) return !coarsePointer;
  if (c.saveData) return false;
  if (c.type) { if (c.type !== 'wifi' && c.type !== 'ethernet') return false; }
  else if (coarsePointer) return false;
  if (c.effectiveType && c.effectiveType !== '4g') return false;
  return c.downlink == null || c.downlink >= FETCH_AHEAD_MIN_MBPS;
}

export interface AheadItem { url: string; at: LngLat }

/** The files around the point `FETCH_AHEAD_LEAD_M` along `heading` (east, north; unit) from the rider, nearest to the way there first. */
export function rankAhead(items: readonly AheadItem[], rider: LngLat, heading: readonly [number, number] | null, leadM = FETCH_AHEAD_LEAD_M, radiusM = FETCH_AHEAD_RADIUS_M): string[] {
  const kx = 111_320 * Math.cos((rider[1] * Math.PI) / 180), ky = 110_574, hx = heading?.[0] ?? 0, hy = heading?.[1] ?? 0;
  const ranked: { url: string; d: number }[] = [];
  for (const it of items) {
    const x = (it.at[0] - rider[0]) * kx, y = (it.at[1] - rider[1]) * ky;
    if (Math.hypot(x - hx * leadM, y - hy * leadM) > radiusM) continue;
    const along = Math.max(0, Math.min(leadM, x * hx + y * hy));
    ranked.push({ url: it.url, d: Math.hypot(x - hx * along, y - hy * along) });
  }
  return ranked.sort((a, b) => a.d - b.d).map(r => r.url);
}

type Fetcher = (url: string, init: RequestInit) => Promise<Response>;

export class FetchAhead {
  /** Asked for by the game or by this: never twice. */
  private readonly seen = new Set<string>();
  private readonly inFlight = new Map<string, AbortController>();
  private firstAt = 0;
  readonly stats = { files: 0, bytes: 0, failed: 0, stopped: null as string | null };
  constructor(private readonly capBytes: number, private readonly allowed: () => boolean, private readonly fetcher: Fetcher = (u, i) => fetch(u, i), private readonly now: () => number = () => performance.now()) {}

  /** The game loads this one itself now. */
  claim(url: string): void { this.seen.add(url); }

  /** `urls` best first; `busy`: the game's own requests need the line. */
  offer(urls: readonly string[], busy: boolean): void {
    if (this.stats.stopped || busy) return;
    if (!this.allowed()) return;
    for (const url of urls) {
      if (this.inFlight.size >= FETCH_AHEAD_IN_FLIGHT) return;
      if (this.stats.bytes >= this.capBytes) { this.stats.stopped = 'limit reached'; return; }
      if (this.seen.has(url)) continue;
      this.seen.add(url);
      void this.take(url);
    }
  }

  stop(why: string): void {
    this.stats.stopped ??= why;
    for (const c of this.inFlight.values()) c.abort();
    this.inFlight.clear();
  }

  private async take(url: string): Promise<void> {
    const abort = new AbortController();
    this.inFlight.set(url, abort);
    if (!this.firstAt) this.firstAt = this.now();
    const start = this.now(), before = this.stats.bytes;
    try {
      const response = await this.fetcher(url, { priority: 'low', signal: abort.signal } as RequestInit);
      if (!response.ok || !response.body) throw new Error(String(response.status));
      const reader = response.body.getReader();
      for (;;) { const { done, value } = await reader.read(); if (done) break; this.stats.bytes += value.byteLength; }
      this.stats.files++;
      const ms = this.now() - this.firstAt;
      if (before < JUDGE_BYTES && this.stats.bytes >= JUDGE_BYTES && ms > 0 && (this.stats.bytes * 8) / 1000 / ms < FETCH_AHEAD_MIN_MBPS && this.now() - start > 0) this.stop('slow connection');
    } catch { this.stats.failed++; if (this.stats.failed >= 10) this.stop('failures'); }
    finally { this.inFlight.delete(url); }
  }
}
