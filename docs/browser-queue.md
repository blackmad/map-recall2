# Browser queue (`/tmp/canal-pw.sh`) and the pre-push hook

Every headless browser run on this machine (Playwright specs, `check:canal`, `house:frames`, frame and look captures,
the pre-push smoke on pushes to `main`) goes through `/tmp/canal-pw.sh`, so a busy day of parallel lanes doesn't run
twenty Chromes at once. Lane Q1 (#378, 2026-11-12) made it fair and crash-safe and moved its source into the repo.

| File | Installed to |
|---|---|
| `scripts/browser-queue/canal-pw.sh` | `/tmp/canal-pw.sh` |
| `scripts/browser-queue/pre-push` | `<git common dir>/hooks/pre-push` (`~/Code/map-recall2/.git/hooks/pre-push`, shared by every worktree) |
| `scripts/browser-queue/install.sh` | the installer (the integrator runs it) |
| `scripts/browser-queue/test.sh` | tests against temp slot dirs |

## Using it

```sh
PW_PORT=<your port> /tmp/canal-pw.sh npx playwright test tests/e2e/<file>.spec.ts --project=desktop --workers=1
CANAL_PW_TIMING=1 PW_PORT=<port> /tmp/canal-pw.sh <cmd>   # exclusive: the whole machine, timing measurements only
/tmp/canal-pw.sh --status                                  # slots, holders, gate, queue in order
tail -f /tmp/canal-pw.events.log                           # acquire / release / reclaim / expire / drop
```

- **Pushes.** A lane-branch push takes no slot: the hook runs `npm run lint` only. Push with plain
  `/usr/bin/git push origin <branch>`. A push to `main` (an update or a delete of `refs/heads/main`) also runs the e2e smoke,
  and the hook wraps that smoke in `/tmp/canal-pw.sh` itself; give it a `PW_PORT` (or it uses the worktree's
  `.worktree-port`). Wrapping a main push yourself still works (the nested call runs in your slot) but holds the slot
  through `lint` too.
- **Never wrap `house:frames`** (or `frames.ts`): it takes its own slot. A nested call runs in the outer slot
  (`CANAL_PW_HELD`), so wrapping no longer deadlocks, but it holds a slot through the panorama prep, which needs none.
  Batch several lists into one browser session with `--lists` (docs/house-line.md §7).
- Wrap the browser command, not a whole capture campaign: a slot held for an hour is a slot three other lanes wait for.
- One `PW_PORT` per concurrent run: two runs on one port share a dev server, and the first to finish stops it.

## How it works

- **Slots.** Three directories `/tmp/canal-pw.slot{1,2,3}`, taken with `mkdir` (atomic). The holder writes
  `pid` (its wrapper's PID, first so the grace rule can key on it), `start` (that process's start time, so a reused
  PID is not mistaken for the holder), `since`, `maxhold` and `cmd` (with cwd and PW_PORT).
- **FIFO.** A waiter first writes a ticket `/tmp/canal-pw.queue/<arrival time, µs>.<pid>` (written beside, then moved
  in). Each poll (2 s) it counts the live tickets ahead of it and may take a free slot only when fewer waiters are
  ahead than slots are free. Jobs therefore start in arrival order. Up to three waiters may start in one poll,
  so a start can trail by at most two places. A ticket whose waiter has died is dropped by the next waiter that scans
  the queue (`DROP` in the log).
- **Reclaim.** Each poll, a waiter reclaims a slot whose holder PID is dead (`RECLAIM … holder N is dead`) or which has
  no pid file and is older than the grace, 30 s (`no pid file`). It takes `/tmp/canal-pw.reap` first and re-reads the pid
  before removing, so two waiters never both act and a slot a live job has just taken is left alone. A `kill -9` of a
  wrapper frees its slot within one poll.
- **Expiry.** A slot held longer than its max hold is taken away (`EXPIRE`). The holder and its direct children get
  SIGTERM, but only after the holder's start time has been checked against `start`, so a reused PID is never signalled.
  The default is 7200 s. That leaves margin over the longest legitimate jobs measured on 2026-11-12: `check:canal`
  under load ran its checks in 4–7.4 min usually and 71.2 min once (integrator-gate92); `house:frames` browser
  sessions ran 4–11 s per pose, so 50 pands take under 10 min plus the dev-server boot. A job that needs longer
  sets `CANAL_PW_MAX_HOLD=<s>` for itself, up to 21600.
- **Timing mode.** `CANAL_PW_TIMING=1` takes a ticket too. When it reaches the head of the queue it takes the gate
  `/tmp/canal-pw.lock` (so no new shared job starts), waits for every slot to drain, and runs alone. Shared jobs
  queued before it run first. Shared jobs queued after it wait for it. A gate whose holder died is reclaimed like
  a slot.
- **Nesting.** Inside a held slot `CANAL_PW_HELD` is the slot's path. A wrapped call made there `exec`s straight into the
  outer slot.
- **Pre-Q1 wrappers.** These are still-running instances of the old script, which read their old file. They take
  slots with `mkdir` and write `pid` but take no ticket, so they can jump the queue until they drain. Their slots are
  reclaimed and expired like any other (the expiry clock is the pid file's mtime). Their gate has no pid file, so it
  is reclaimed only after the max hold.
- **Polling cost.** Twenty waiters poll at once on a busy day. Liveness is the builtin `kill -0`, files are read with
  `read`, and the queue is a glob. `ps` runs only before an expiry and in `--status`.

Environment (tests and overrides): `CANAL_PW_DIR` (`/tmp`), `CANAL_PW_SLOTS` (3), `CANAL_PW_POLL` (2), `CANAL_PW_GRACE`
(30), `CANAL_PW_MAX_HOLD` (7200), `CANAL_PW_TIMING`, `CANAL_PW_RIDE_HOLD` (`/tmp/canal-ride-hold`),
`CANAL_PW_RIDE_HOLD_MAX` (2700).

## Ride hold: David riding pauses lane work (2026-11-30)

David test-rides `https://rideamsterdam.nl/ride` in his own Google Chrome on this Mac, unannounced. Two of three recorded
rides (hitch dumps) were spoiled by lane browser runs, gates and model calls. The ride hold, `/tmp/canal-ride-hold`,
is how the machine knows he is riding: while it exists and was touched less than `CANAL_PW_RIDE_HOLD_MAX` (2700 s) ago,

- **no queued job starts**: `/tmp/canal-pw.sh` waits before it takes a ticket (`RIDE-HOLD wait` in the events log);
- **a running timing job is stopped**: a `CANAL_PW_TIMING=1` job runs in its own process group with a monitor beside
  it. When a fresh hold appears the monitor logs `DISTURBED <gate> … cmd: …`, sends the group SIGTERM (SIGKILL after
  10 s), and the wrapper **exits 75** (EX_TEMPFAIL). A harness or lane that sees 75 re-runs the measurement later; it
  never averages the partial run in. A timing job whose hold arrived while it queued waits holding the gate.
- **shared jobs already running finish** (gates, specs, frames): stopping them would only waste the work.

An older hold is a forgotten hand-made one and is ignored. The game page is unchanged: nothing on the public page
calls localhost and nothing leaves David's browser. The watcher detects him locally instead.

### The watcher (`scripts/ride-watch/`)

```sh
scripts/ride-watch/ride-watch.sh start     # nohup, single instance (pid file /tmp/canal-ride-watch.pid); safe twice
scripts/ride-watch/ride-watch.sh status    # pid, last poll (enum reason), hold, last hold-log lines
scripts/ride-watch/ride-watch.sh stop      # SIGTERM: ends and removes a hold it set, logs watcher-stop
scripts/ride-watch/ride-watch.sh probe     # one poll, printed; sets no hold
```

Start it from `~/Code/map-recall2` (a lane worktree may be pruned under it). Output: `/tmp/canal-ride-watch.log`.
It is a plain nohup process; a reboot stops it (no LaunchAgent: David said "not yet", 2026-11-30).

Every 4 s it asks `lsappinfo` for the frontmost app. Only when that is real Google Chrome (`com.google.Chrome`, and its
command line has no `--headless`, `--enable-automation`, `--remote-debugging-*` or Playwright profile, so Playwright's
`channel: 'chrome'` runs never count), and the keyboard/mouse were used in the last 600 s (`ioreg` HIDIdleTime), does it
run one `osascript` that asks Chrome for the **active tab of the front window only**. The address is matched inside the
AppleScript, which returns a token (`ride-deployed`, `ride-local`, `other`, `minimized`, `nowindow`, `notrunning`), so
no URL, title or tab list ever reaches the watcher, a log or a file. It never brings Chrome forward, never launches it
(no `tell` unless Chrome is already frontmost, and the script checks `is running` first), and never touches the page.

- Riding: `https://[www.]rideamsterdam.nl/ride` (`/ride/`, `/ride.html`), and with `RIDE_WATCH_LOCAL=1` (default) a
  loopback dev server's `/ride`, `/canal-drive/` or `/canal-drive/index.html`. Set `RIDE_WATCH_LOCAL=0` if lanes drive
  his Chrome on local ports.
- The hold starts on the first riding poll and is touched every poll. It ends after 60 s (`RIDE_WATCH_GRACE_S`) without
  a riding poll (another app in front, another tab, idle, minimised). The watcher writes `ride-watch` into a hold it
  creates and only ever removes that one; a hand-made `touch` hold (empty) is left for David to remove.
- osascript denied (macOS Automation permission) or not answering in 10 s reads **unknown**, never riding; the log says
  once what to allow: System Settings > Privacy & Security > Automation > (the app that started the watcher) >
  Google Chrome.

**Hold log** `/tmp/canal-ride-hold.log`, one JSON line per event, written only by `holdLogLine` (rideWatch.ts), which
accepts the event, ISO UTC times and a fixed reason enum and throws on anything else:

```
{"event":"start","at":"2026-11-30T20:01:02.000Z","reason":"ride-deployed"}
{"event":"end","at":"2026-11-30T20:31:00.000Z","start":"2026-11-30T20:01:02.000Z","reason":"chrome-not-front"}
```

A start left open by a killed watcher is closed by the next watcher at the hold file's last touch (`recovered`).

**Was a dump clean?** `npx tsx scripts/perf/decode-hitch-dump.ts <notes or dumps> --ride-hold[=<log>]` prints, per dump
(per window with `--union`), `covered`, `partly (x of y s)` or `not covered` for the dump's wall-clock window (placed by
the header's `loadWall`, else the note's `createdAt`). `covered` means no queued lane job started in that window and any
timing job was stopped; shared jobs that started before the hold may still have run (check `canal-pw.events.log`).

### How lanes honour it

- Browser runs: go through `/tmp/canal-pw.sh` as always. Timing harnesses treat **exit 75** as "disturbed, re-run later".
- Everything else heavy (gates, `check:canal`, world/bundle builds, captures, `claude -p` loops, model batches): call
  `scripts/ride-watch/wait-for-ride.sh` before each step. It returns at once when there is no fresh hold, else blocks
  until the hold lifts (`--check` only tests: exit 1 when held; `RIDE_WAIT_MAX=<s>` gives up with 75).

```sh
for f in batch/*.json; do scripts/ride-watch/wait-for-ride.sh; claude -p "…" < "$f"; done
```

Tests: `node --import tsx --test scripts/ride-watch/rideWatch.test.ts` (riding decision, hold steps, log format, interval
coverage, the AppleScript URL matcher on given URLs) and the queue's `ridewait ridestale ridekill rideshared` cases. The hook and `house:frames` take `CANAL_PW` (the wrapper path).

## Machine slots for gates and type-checks (2026-12-11)

The browser queue limits browsers. Everything else heavy that the gate and lint start goes through a second, wider
pool, `scripts/gate/slotPool.ts`:

- **What takes a slot.** Each running unit of `npm run check:canal` (a wide unit takes as many as it has shard
  processes) and each real `tsc` that `npm run lint` starts. A unit the result cache answers and a lint that finds
  its tree already green take none.
- **Size.** `CANAL_SLOTS`, default cores − 2 (12 on the 14-core Mac). `CANAL_SLOTS=0` turns the pool off; CI has none.
- **How.** A slot is a directory `.cache/gate/slots/slot-<i>`, taken with `mkdir`. `.cache` is linked into every
  worktree, so all of them see the same pool. The `owner` file names the holder's pid. A slot whose holder is dead,
  or held for more than two hours, is reclaimed by the next taker.
- **Waiting.** A gate with nothing to run prints who holds the slots once a minute. Lint waits ten minutes at most,
  then runs anyway, so a commit hook never hangs on the pool.
- **Seeing it.** `npm run gate:report` ends with the holders. Tests: `node --test scripts/gate/slotPool.test.ts`.

Other heavy commands (world compiles, manual landmark rebuilds, capture campaigns) do not take slots yet.

## Installing (the integrator)

Never edit `/tmp/canal-pw.sh` or the hook in place. A running bash reads its script lazily, so an in-place edit
changes the code under every waiting wrapper. On 2026-11-12 at 14:02 that left all three slots held with no owner
alive. The installer writes each file beside its destination and `mv`s it over (an atomic rename: running wrappers
keep the old inode), and keeps the previous file as `<dest>.bak-<yyyymmddHHMM>`.

```sh
bash scripts/browser-queue/test.sh                 # all cases pass (temp dirs and a temp ride-hold path only)
bash scripts/browser-queue/install.sh --check      # syntax check + diff, installs nothing
bash scripts/browser-queue/install.sh              # installs both, prints --status
```

Rollback: `mv /tmp/canal-pw.sh.bak-<stamp> /tmp/canal-pw.sh` (and the hook's `.bak`). After a reboot clears `/tmp`, re-run
the installer from any up-to-date checkout.
