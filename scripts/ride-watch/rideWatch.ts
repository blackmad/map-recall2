// Ride watcher logic (pure, no I/O): is David riding in his own Google Chrome right now, when does the ride hold start
// and end, and did a hold cover a given wall-clock window. The daemon (ride-watch.ts) gathers the probes; the dump
// cross-reference (scripts/perf/decode-hitch-dump.ts --ride-hold) reads the log. Tested in rideWatch.test.ts.
//
// Riding = the frontmost app is real Google Chrome (not a Playwright/automation instance), its front window is not
// minimised, the active tab of that front window is the ride, and the keyboard/mouse were used within the idle limit.
// Anything we cannot read (osascript denied or timed out) is "unknown" and never counts as riding.
//
// Privacy (coordinator, 2026-11-30): the tab's address is matched INSIDE the AppleScript (FRONT_TAB_SCRIPT), which
// returns only a fixed token, so no URL, title or tab list ever reaches this process. Only the active tab of the front
// window is asked for, and only when Chrome is already the frontmost app (osascript is never run otherwise, so it can
// never launch or raise Chrome). The hold log carries ISO times and a fixed reason enum only; holdLogLine rejects
// anything else.

export const CHROME_BUNDLE = 'com.google.Chrome';

export interface WatchOptions {
  /** Not riding (or unknown) for this long ends the hold. */
  graceMs: number;
  /** No keyboard/mouse input for this long means he walked away; the ride tab alone no longer holds. */
  idleMaxS: number;
  /** Count loopback dev servers (/ride, /canal-drive/) as rides. */
  local: boolean;
}
export const DEFAULT_OPTIONS: WatchOptions = { graceMs: 60_000, idleMaxS: 600, local: true };

const TAB_CLASSIFIER = `on cut(s, d)
  set AppleScript's text item delimiters to d
  set r to text item 1 of s
  set AppleScript's text item delimiters to ""
  return r
end cut
on classifyUrl(u, allowLocal)
  set u to cut(cut(u, "#"), "?")
  set ridePaths to {"/ride", "/ride/", "/ride.html"}
  repeat with h in {"https://rideamsterdam.nl", "https://www.rideamsterdam.nl", "http://rideamsterdam.nl", "http://www.rideamsterdam.nl"}
    repeat with p in ridePaths
      if u is ((h as text) & (p as text)) then return "ride-deployed"
    end repeat
  end repeat
  if allowLocal then
    repeat with h in {"http://localhost:", "http://127.0.0.1:", "http://[::1]:"}
      if u starts with (h as text) and (length of u) > (length of (h as text)) then
        set tailPart to text ((length of (h as text)) + 1) thru -1 of u
        set AppleScript's text item delimiters to "/"
        set parts to text items of tailPart
        if (count of parts) < 2 then
          set AppleScript's text item delimiters to ""
          return "other"
        end if
        set pth to "/" & ((items 2 thru -1 of parts) as text)
        set AppleScript's text item delimiters to ""
        if pth is in (ridePaths & {"/canal-drive/", "/canal-drive/index.html"}) then return "ride-local"
      end if
    end repeat
  end if
  return "other"
end classifyUrl
`;

/**
 * Asks Chrome for the URL of the active tab of its front window only, classifies it in AppleScript and returns one
 * token: `ride-deployed`, `ride-local`, `other`, `minimized`, `nowindow`, `notrunning`. Run as
 * `osascript -e <script> <local: "1"|"0">`. Query and fragment are cut before matching.
 *   deployed: http(s)://[www.]rideamsterdam.nl/ride, /ride/, /ride.html
 *   local:    http://localhost:<port>, 127.0.0.1:<port>, [::1]:<port> with /ride, /ride/, /ride.html, /canal-drive/,
 *             /canal-drive/index.html
 */
export const FRONT_TAB_SCRIPT = TAB_CLASSIFIER + `on run argv
  if not (application id "${CHROME_BUNDLE}" is running) then return "notrunning"
  set allowLocal to ((count of argv) > 0 and item 1 of argv is "1")
  tell application id "${CHROME_BUNDLE}"
    if (count of windows) is 0 then return "nowindow"
    set w to front window
    if minimized of w then return "minimized"
    set u to URL of active tab of w
  end tell
  return my classifyUrl(u, allowLocal)
end run`;

/** The same classifier on a given URL, for tests only (`osascript -e <script> <url> <local>`); never talks to Chrome. */
export const CLASSIFY_TEST_SCRIPT = TAB_CLASSIFIER + `on run argv
  return classifyUrl(item 1 of argv, item 2 of argv is "1")
end run`;

export type TabToken = 'ride-deployed' | 'ride-local' | 'other' | 'minimized' | 'nowindow' | 'notrunning';
const TAB_TOKENS: readonly TabToken[] = ['ride-deployed', 'ride-local', 'other', 'minimized', 'nowindow', 'notrunning'];

/** What osascript said about the front tab, or why it could not say. Never carries a URL. */
export type ChromeRead = { ok: true; tab: TabToken } | { ok: false; error: 'denied' | 'timeout' | 'failed' };

/** Parse osascript's output and exit (status null = killed by the timeout). stderr is only matched, never kept. */
export function parseChromeRead(stdout: string, stderr: string, status: number | null): ChromeRead {
  if (status === null) return { ok: false, error: 'timeout' };
  if (status !== 0) return { ok: false, error: /-1743|not authori[sz]ed/i.test(stderr) ? 'denied' : 'failed' };
  const t = stdout.trim();
  return (TAB_TOKENS as readonly string[]).includes(t) ? { ok: true, tab: t as TabToken } : { ok: false, error: 'failed' };
}

/** A Chrome command line started by Playwright/CDP tooling (headless runs, `channel: 'chrome'` runs). */
export function isAutomatedChrome(cmdline: string): boolean {
  return /--enable-automation|--remote-debugging-(pipe|port)|--headless|playwright_chrom|--test-type/.test(cmdline);
}

export interface Probe {
  /** Frontmost app's bundle id (lsappinfo), '' when unknown. Compared, never logged. */
  frontBundle: string;
  /** Frontmost app's command line (ps), '' when unknown. Matched, never logged. */
  frontCmd: string;
  /** Seconds since the last keyboard/mouse input (ioreg HIDIdleTime), null when unknown. */
  idleS: number | null;
  /** The front tab, read only when Chrome is frontmost and real. */
  chrome?: ChromeRead;
}

/** Why a poll counted as riding or not: a fixed enum, the only thing the logs say about what he was doing. */
export type ObsReason =
  | 'ride-deployed' | 'ride-local'
  | 'chrome-not-front' | 'automation-chrome' | 'idle' | 'no-window' | 'minimized' | 'not-ride-tab'
  | 'osascript-denied' | 'osascript-timeout' | 'osascript-failed';
export interface Observation { riding: boolean | null; reason: ObsReason }

/** Riding (true), not riding (false) or unknown (null) from one probe. */
export function classify(p: Probe, opts: Pick<WatchOptions, 'idleMaxS' | 'local'> = DEFAULT_OPTIONS): Observation {
  if (p.frontBundle !== CHROME_BUNDLE) return { riding: false, reason: 'chrome-not-front' };
  if (isAutomatedChrome(p.frontCmd)) return { riding: false, reason: 'automation-chrome' };
  if (p.idleS != null && p.idleS > opts.idleMaxS) return { riding: false, reason: 'idle' };
  const c = p.chrome;
  if (!c) return { riding: null, reason: 'osascript-failed' };
  if (!c.ok) return { riding: null, reason: `osascript-${c.error}` };
  switch (c.tab) {
    case 'ride-deployed': return { riding: true, reason: 'ride-deployed' };
    case 'ride-local': return opts.local ? { riding: true, reason: 'ride-local' } : { riding: false, reason: 'not-ride-tab' };
    case 'minimized': return { riding: false, reason: 'minimized' };
    case 'nowindow': case 'notrunning': return { riding: false, reason: 'no-window' };
    default: return { riding: false, reason: 'not-ride-tab' };
  }
}

export interface HoldState { holding: boolean; since: number | null; lastRiding: number | null; reason: ObsReason | null }
export const IDLE_STATE: HoldState = { holding: false, since: null, lastRiding: null, reason: null };
export type HoldAction = 'start' | 'refresh' | 'end' | 'none';

/**
 * One poll of the hold: a riding observation starts or refreshes the hold; anything else keeps it (refreshed) until
 * `graceMs` has passed since the last riding observation, then ends it.
 */
export function step(s: HoldState, obs: Observation, at: number, opts: Pick<WatchOptions, 'graceMs'> = DEFAULT_OPTIONS): { state: HoldState; action: HoldAction } {
  if (obs.riding === true) {
    if (!s.holding) return { state: { holding: true, since: at, lastRiding: at, reason: obs.reason }, action: 'start' };
    return { state: { ...s, lastRiding: at }, action: 'refresh' };
  }
  if (!s.holding) return { state: s, action: 'none' };
  if (at - (s.lastRiding ?? at) >= opts.graceMs) return { state: { ...IDLE_STATE }, action: 'end' };
  return { state: s, action: 'refresh' };
}

// ---- hold log (/tmp/canal-ride-hold.log): one JSON object per line, built only by holdLogLine ----
// {"event":"start","at":"2026-11-30T20:01:02.000Z","reason":"ride-deployed"}
// {"event":"end","at":"2026-11-30T20:31:00.000Z","start":"2026-11-30T20:01:02.000Z","reason":"chrome-not-front"}

/** Start reasons say which ride; end reasons say why the hold ended (the last non-riding poll, or the watcher). */
export const HOLD_REASONS = [
  'ride-deployed', 'ride-local',
  'chrome-not-front', 'automation-chrome', 'idle', 'no-window', 'minimized', 'not-ride-tab',
  'osascript-denied', 'osascript-timeout', 'osascript-failed',
  'watcher-stop', 'recovered',
] as const;
export type HoldReason = typeof HOLD_REASONS[number];
export interface HoldLogEvent { event: 'start' | 'end'; at: string; start?: string; reason: HoldReason }

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
/** The one way a hold-log line is written: only the event, ISO times (Date#toISOString form) and a reason from the enum.
 *  Throws on anything else, so no URL, title or free text can reach the log. */
export function holdLogLine(e: HoldLogEvent): string {
  if (e.event !== 'start' && e.event !== 'end') throw new Error('hold log: bad event');
  if (!ISO.test(e.at) || (e.start !== undefined && !ISO.test(e.start))) throw new Error('hold log: times must be ISO UTC');
  if (!(HOLD_REASONS as readonly string[]).includes(e.reason)) throw new Error('hold log: reason not in the enum');
  const out: HoldLogEvent = e.event === 'end' && e.start ? { event: e.event, at: e.at, start: e.start, reason: e.reason } : { event: e.event, at: e.at, reason: e.reason };
  return JSON.stringify(out) + '\n';
}

export interface HoldInterval { from: number; to: number; open: boolean; reason: string }

/** Hold intervals from the log, in order. A start with no end is open until `now`; a start followed by another start
 *  (the watcher was killed -9 and restarted without recovering) ends at the next start. Bad lines are skipped. */
export function parseHoldLog(text: string, now: number): HoldInterval[] {
  const out: HoldInterval[] = [];
  let open: { from: number; reason: string } | null = null;
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    let e: HoldLogEvent;
    try { e = JSON.parse(line); } catch { continue; }
    const at = Date.parse(e.at);
    if (!Number.isFinite(at)) continue;
    if (e.event === 'start') {
      if (open) out.push({ from: open.from, to: at, open: false, reason: `${open.reason} (no end logged)` });
      open = { from: at, reason: e.reason };
    } else if (e.event === 'end') {
      const from = open?.from ?? (e.start ? Date.parse(e.start) : NaN);
      if (Number.isFinite(from)) out.push({ from, to: at, open: false, reason: `${open?.reason ?? '?'} → ${e.reason}` });
      open = null;
    }
  }
  if (open) out.push({ from: open.from, to: now, open: true, reason: open.reason });
  return out;
}

export interface Coverage { verdict: 'covered' | 'partly' | 'not covered'; coveredMs: number; windowMs: number; intervals: HoldInterval[] }

/** How much of [from, to] (ms since the epoch) the hold intervals cover. */
export function holdCoverage(intervals: HoldInterval[], from: number, to: number): Coverage {
  const windowMs = Math.max(0, to - from);
  const hit = intervals.filter(i => i.to > from && i.from < to).sort((a, b) => a.from - b.from);
  let covered = 0, cursor = from;
  for (const i of hit) {
    const a = Math.max(cursor, i.from), b = Math.min(to, i.to);
    if (b > a) { covered += b - a; cursor = b; }
  }
  const verdict = windowMs > 0 && covered >= windowMs ? 'covered' : covered > 0 ? 'partly' : 'not covered';
  return { verdict, coveredMs: covered, windowMs, intervals: hit };
}

/** Seconds of input idle from `ioreg -c IOHIDSystem -d 4` (HIDIdleTime is in ns), null when absent. */
export function parseIdleS(ioreg: string): number | null {
  const m = /"HIDIdleTime"\s*=\s*(\d+)/.exec(ioreg);
  return m ? Number(m[1]) / 1e9 : null;
}
/** The bundle id from `lsappinfo info -only bundleid <asn>`, '' when absent. */
export function parseBundle(lsappinfo: string): string {
  return /"CFBundleIdentifier"="([^"]*)"/.exec(lsappinfo)?.[1] ?? '';
}
/** The pid from `lsappinfo info -only pid <asn>`, null when absent. */
export function parsePid(lsappinfo: string): number | null {
  const m = /"pid"\s*=\s*(\d+)/.exec(lsappinfo);
  return m ? Number(m[1]) : null;
}
