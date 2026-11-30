// Ride watcher daemon: notices David riding the game in his own Google Chrome and keeps the ride hold
// (/tmp/canal-ride-hold) fresh while he rides, so the browser queue (/tmp/canal-pw.sh) and wait-for-ride.sh pause
// lane work. Start/stop with scripts/ride-watch/ride-watch.sh; docs in docs/browser-queue.md ("Ride hold").
//
//   node --import tsx scripts/ride-watch/ride-watch.ts run     the loop (single instance: pid file, exits if one runs)
//   node --import tsx scripts/ride-watch/ride-watch.ts probe   one poll, prints the observation (no hold, no log)
//
// Each poll (RIDE_WATCH_POLL_S, 4 s): lsappinfo (front app), ps (is that Chrome an automation instance), ioreg (input
// idle) and, only when real Chrome is already frontmost, one osascript asking for the active tab of the front window,
// matched inside AppleScript (rideWatch.ts FRONT_TAB_SCRIPT). Logic: rideWatch.ts. Privacy: no URL or title reaches
// this process; the hold log and this daemon's log carry ISO times and enum reasons only.
//
// Environment: CANAL_PW_RIDE_HOLD (/tmp/canal-ride-hold)  CANAL_RIDE_HOLD_LOG (/tmp/canal-ride-hold.log)
//   RIDE_WATCH_PID (/tmp/canal-ride-watch.pid)  RIDE_WATCH_STATE (/tmp/canal-ride-watch.state)  RIDE_WATCH_POLL_S (4)
//   RIDE_WATCH_GRACE_S (60)  RIDE_WATCH_IDLE_S (600)  RIDE_WATCH_LOCAL (1: loopback /ride and /canal-drive/ count)
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import {
  classify, holdLogLine, parseBundle, parseChromeRead, parseIdleS, parsePid, isAutomatedChrome, step,
  CHROME_BUNDLE, FRONT_TAB_SCRIPT, IDLE_STATE, type ChromeRead, type HoldLogEvent, type HoldState, type Observation, type Probe, type WatchOptions,
} from './rideWatch.ts';

const env = process.env;
const HOLD = env.CANAL_PW_RIDE_HOLD || '/tmp/canal-ride-hold';
const HOLD_LOG = env.CANAL_RIDE_HOLD_LOG || '/tmp/canal-ride-hold.log';
const PIDFILE = env.RIDE_WATCH_PID || '/tmp/canal-ride-watch.pid';
const STATEFILE = env.RIDE_WATCH_STATE || '/tmp/canal-ride-watch.state';
const POLL_MS = Math.max(1, Number(env.RIDE_WATCH_POLL_S) || 4) * 1000;
const OPTS: WatchOptions = {
  graceMs: Math.max(0, Number(env.RIDE_WATCH_GRACE_S ?? 60)) * 1000,
  idleMaxS: Number(env.RIDE_WATCH_IDLE_S) || 600,
  local: env.RIDE_WATCH_LOCAL !== '0',
};

const say = (msg: string) => console.log(`${new Date().toISOString()} ${msg}`);
const run = (cmd: string, args: string[], timeout = 3000) => spawnSync(cmd, args, { encoding: 'utf8', timeout });

const cmdCache = new Map<number, string>();
function probe(): Probe {
  const asn = run('lsappinfo', ['front']).stdout?.trim() ?? '';
  const info = asn ? run('lsappinfo', ['info', '-only', 'bundleid', '-only', 'pid', asn]).stdout ?? '' : '';
  const frontBundle = parseBundle(info);
  const pid = parsePid(info);
  let frontCmd = '';
  if (frontBundle === CHROME_BUNDLE && pid) {
    if (!cmdCache.has(pid)) { cmdCache.clear(); cmdCache.set(pid, run('ps', ['-o', 'command=', '-p', String(pid)]).stdout ?? ''); }
    frontCmd = cmdCache.get(pid)!;
  }
  const idleS = parseIdleS(run('ioreg', ['-c', 'IOHIDSystem', '-d', '4']).stdout ?? '');
  const p: Probe = { frontBundle, frontCmd, idleS };
  // Only when real Chrome is already in front: never `tell` a Chrome that is not running (that would launch it).
  if (frontBundle === CHROME_BUNDLE && !isAutomatedChrome(frontCmd) && !(idleS != null && idleS > OPTS.idleMaxS)) {
    const r = run('osascript', ['-e', FRONT_TAB_SCRIPT, OPTS.local ? '1' : '0'], 10_000);
    p.chrome = parseChromeRead(r.stdout ?? '', r.stderr ?? '', r.error || r.signal ? null : r.status);
  }
  return p;
}

if (process.argv[2] === 'probe') {
  const p = probe();
  const o = classify(p, OPTS);
  // Prints the enum only: never the front app's command line.
  console.log(JSON.stringify({ frontIsChrome: p.frontBundle === CHROME_BUNDLE, idleS: p.idleS == null ? null : Math.round(p.idleS), chrome: p.chrome ?? 'not read', ...o }));
  process.exit(0);
}
if (process.argv[2] !== 'run') { console.error('usage: ride-watch.ts run | probe'); process.exit(2); }

// ---- single instance ----
const alive = (pid: number) => { try { process.kill(pid, 0); return true; } catch (e: any) { return e?.code === 'EPERM'; } };
function takePidfile(): boolean {
  for (let i = 0; i < 2; i++) {
    try { fs.writeFileSync(PIDFILE, `${process.pid}\n`, { flag: 'wx' }); return true; } catch { /* exists */ }
    const other = Number(fs.readFileSync(PIDFILE, 'utf8').trim());
    if (other && other !== process.pid && alive(other)) return false;
    fs.rmSync(PIDFILE, { force: true });   // stale (its watcher died); take it on the second pass
  }
  return false;
}
if (!takePidfile()) { say(`already running (pid ${fs.readFileSync(PIDFILE, 'utf8').trim()}); exiting`); process.exit(0); }

/** The watcher's hold file holds this; David's hand-made `touch` hold is empty and is never removed by the watcher. */
const MARK = 'ride-watch\n';
const appendLog = (e: HoldLogEvent) => fs.appendFileSync(HOLD_LOG, holdLogLine(e));
const iso = (t: number) => new Date(t).toISOString();

// A start with no end means the last watcher died without cleaning up (kill -9, a crash): close it at the hold file's
// last touch (or now when the file is gone), and remove the hold file if it is the watcher's own (content MARK).
function recover() {
  let text = '';
  try { text = fs.readFileSync(HOLD_LOG, 'utf8'); } catch { return; }
  const lines = text.trim().split('\n').filter(Boolean);
  let last: HoldLogEvent | null = null;
  try { last = lines.length ? JSON.parse(lines.at(-1)!) : null; } catch { /* bad line */ }
  if (last?.event !== 'start') return;
  let end = Date.now();
  try {
    end = fs.statSync(HOLD).mtimeMs;
    if (fs.readFileSync(HOLD, 'utf8') === MARK) fs.rmSync(HOLD, { force: true });   // ours; a hand-made hold stays
  } catch { /* gone */ }
  appendLog({ event: 'end', at: iso(Math.max(end, Date.parse(last.at))), start: last.at, reason: 'recovered' });
  say('closed a hold left open by an earlier watcher (reason recovered)');
}
recover();

let state: HoldState = { ...IDLE_STATE };
let owned = false;          // we created the hold file (a hand-made `touch` hold is never removed by us)
let lastNote = '';
function touchHold() {
  const now = new Date();
  try { fs.utimesSync(HOLD, now, now); } catch { fs.writeFileSync(HOLD, MARK); owned = true; }
}
function endHold(reason: HoldLogEvent['reason'], at: number, since: number | null) {
  if (since != null) appendLog({ event: 'end', at: iso(at), start: iso(since), reason });
  if (owned) fs.rmSync(HOLD, { force: true });
  owned = false;
  say(`hold ended (${reason})`);
}

function poll() {
  const at = Date.now();
  let obs: Observation;
  try { obs = classify(probe(), OPTS); } catch { obs = { riding: null, reason: 'osascript-failed' }; }
  // One line per change of reason, so a denied Automation permission is said once, not every 4 s.
  if (obs.reason !== lastNote) {
    lastNote = obs.reason;
    if (obs.reason === 'osascript-denied') say('osascript was denied: allow the app that started this watcher to control "Google Chrome" in System Settings > Privacy & Security > Automation. Until then the watcher reads "unknown" and never holds.');
    else if (obs.reason === 'osascript-timeout') say('osascript did not answer in 10 s (a macOS Automation prompt may be waiting for an answer); reading "unknown".');
    else say(`now ${obs.riding === true ? 'riding' : obs.riding === false ? 'not riding' : 'unknown'} (${obs.reason})`);
  }
  const since = state.since;
  const r = step(state, obs, at, OPTS);
  state = r.state;
  if (r.action === 'start') {
    owned = !fs.existsSync(HOLD);
    if (owned) fs.writeFileSync(HOLD, MARK); else touchHold();
    appendLog({ event: 'start', at: iso(at), reason: obs.reason });
    say(`hold started (${obs.reason})`);
  } else if (r.action === 'refresh') touchHold();
  else if (r.action === 'end') endHold(obs.reason, at, since);
  try { fs.writeFileSync(STATEFILE, JSON.stringify({ at: iso(at), pid: process.pid, riding: obs.riding, reason: obs.reason, holding: state.holding, since: state.since && iso(state.since) }) + '\n'); } catch { /* status only */ }
}

let timer: NodeJS.Timeout | null = null;
function shutdown(sig: string) {
  if (timer) clearTimeout(timer);
  if (state.holding) endHold('watcher-stop', Date.now(), state.since);
  try { if (fs.readFileSync(PIDFILE, 'utf8').trim() === String(process.pid)) fs.rmSync(PIDFILE); } catch { /* gone */ }
  fs.rmSync(STATEFILE, { force: true });
  say(`stopped (${sig})`);
  process.exit(0);
}
for (const s of ['SIGTERM', 'SIGINT', 'SIGHUP'] as const) process.on(s, () => shutdown(s));

say(`watching (pid ${process.pid}, poll ${POLL_MS / 1000} s, grace ${OPTS.graceMs / 1000} s, idle limit ${OPTS.idleMaxS} s, local rides ${OPTS.local ? 'on' : 'off'}; hold ${HOLD}, log ${HOLD_LOG})`);
const loop = () => { poll(); timer = setTimeout(loop, POLL_MS); };
loop();
