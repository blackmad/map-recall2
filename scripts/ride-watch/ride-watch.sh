#!/bin/bash
# Ride watcher control: notices David riding in his own Google Chrome and keeps /tmp/canal-ride-hold fresh while he
# rides (logic: rideWatch.ts, loop: ride-watch.ts, docs: docs/browser-queue.md "Ride hold").
#
#   scripts/ride-watch/ride-watch.sh start    start under nohup (safe to run twice: a running watcher is kept)
#   scripts/ride-watch/ride-watch.sh stop     SIGTERM the watcher; it ends and removes a hold it set
#   scripts/ride-watch/ride-watch.sh status   pid, last poll, current hold, last hold-log lines
#   scripts/ride-watch/ride-watch.sh probe    one poll now, printed (sets no hold)
#
# Start it from a checkout that stays (~/Code/map-recall2), not a lane worktree the sweep may prune.
# Output goes to RIDE_WATCH_OUT (/tmp/canal-ride-watch.log). Environment of ride-watch.ts passes through.
HERE=$(cd "$(dirname "$0")" && pwd)
ROOT=$(cd "$HERE/../.." && pwd)
PIDFILE=${RIDE_WATCH_PID:-/tmp/canal-ride-watch.pid}
STATEFILE=${RIDE_WATCH_STATE:-/tmp/canal-ride-watch.state}
OUT=${RIDE_WATCH_OUT:-/tmp/canal-ride-watch.log}
HOLD=${CANAL_PW_RIDE_HOLD:-/tmp/canal-ride-hold}
HOLD_LOG=${CANAL_RIDE_HOLD_LOG:-/tmp/canal-ride-hold.log}
TS=(node --import tsx "$HERE/ride-watch.ts")

running() { local p; p=$(cat "$PIDFILE" 2>/dev/null) && [ -n "$p" ] && kill -0 "$p" 2>/dev/null && ps -o command= -p "$p" | grep -q 'ride-watch.ts run' && echo "$p"; }

case "${1:-}" in
  start)
    if p=$(running); then echo "ride watcher already running (pid $p)"; exit 0; fi
    cd "$ROOT" || exit 1
    nohup "${TS[@]}" run >> "$OUT" 2>&1 < /dev/null &
    for _ in $(seq 1 50); do p=$(running) && { echo "ride watcher started (pid $p); log $OUT"; exit 0; }; sleep 0.2; done
    echo "ride watcher did not start; last lines of $OUT:"; tail -n 5 "$OUT"; exit 1 ;;
  stop)
    p=$(running) || { echo "ride watcher not running"; exit 0; }
    kill -TERM "$p"
    for _ in $(seq 1 50); do kill -0 "$p" 2>/dev/null || { echo "ride watcher stopped (pid $p)"; exit 0; }; sleep 0.2; done
    echo "ride watcher (pid $p) did not stop in 10 s"; exit 1 ;;
  status)
    if p=$(running); then echo "running pid $p"; else echo "not running"; fi
    [ -f "$STATEFILE" ] && echo "last poll: $(cat "$STATEFILE")"
    if [ -e "$HOLD" ]; then echo "hold: $HOLD set, touched $(( $(date +%s) - $(stat -f %m "$HOLD") )) s ago ($( [ -s "$HOLD" ] && echo watcher || echo by hand ))"; else echo "hold: none"; fi
    [ -f "$HOLD_LOG" ] && { echo "hold log ($HOLD_LOG), last 4:"; tail -n 4 "$HOLD_LOG" | sed 's/^/  /'; }
    exit 0 ;;
  probe) cd "$ROOT" && exec "${TS[@]}" probe ;;
  *) sed -n '2,11p' "$0" | sed 's/^# \{0,1\}//'; exit 2 ;;
esac
