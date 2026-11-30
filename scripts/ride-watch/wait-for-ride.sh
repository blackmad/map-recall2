#!/bin/bash
# Block while David rides: returns once the ride hold (/tmp/canal-ride-hold) is gone or stale. For work that does not
# go through the browser queue (gates, bundle/world builds, `claude -p` loops, captures): call it between steps.
#
#   scripts/ride-watch/wait-for-ride.sh            wait (prints one line when it starts waiting and one when done)
#   scripts/ride-watch/wait-for-ride.sh --check    exit 0 when no fresh hold, 1 when held (never waits)
#   for f in ...; do scripts/ride-watch/wait-for-ride.sh; claude -p ...; done
#
# A hold older than CANAL_PW_RIDE_HOLD_MAX (2700 s, the same rule as /tmp/canal-pw.sh) is a forgotten hand-made hold and
# is ignored. CANAL_PW_RIDE_HOLD (path), RIDE_WAIT_POLL (5 s), RIDE_WAIT_MAX (0 = no limit; else give up after that many
# seconds with exit 75) are overridable. The watcher (ride-watch.sh) refreshes the hold every few seconds while he rides.
HOLD=${CANAL_PW_RIDE_HOLD:-/tmp/canal-ride-hold}
MAX=${CANAL_PW_RIDE_HOLD_MAX:-2700}
POLL=${RIDE_WAIT_POLL:-5}
LIMIT=${RIDE_WAIT_MAX:-0}
held() { [ -e "$HOLD" ] && [ $(( $(date +%s) - $(stat -f %m "$HOLD" 2>/dev/null || stat -c %Y "$HOLD" 2>/dev/null || echo 0) )) -lt "$MAX" ]; }
if [ "${1:-}" = --check ]; then held && exit 1; exit 0; fi
held || exit 0
T0=$(date +%s)
echo "wait-for-ride: David is riding ($HOLD); waiting" >&2
while held; do
  if [ "$LIMIT" -gt 0 ] && [ $(( $(date +%s) - T0 )) -ge "$LIMIT" ]; then echo "wait-for-ride: still held after ${LIMIT}s; giving up (75)" >&2; exit 75; fi
  sleep "$POLL"
done
echo "wait-for-ride: hold lifted after $(( $(date +%s) - T0 ))s" >&2
exit 0
