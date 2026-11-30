#!/bin/zsh
# Lean round 6: the twelve pilot faces, one after another, each on its own cap account (<face>#r6), then snapshotted into
# the pilot page (LEAN_ACCOUNT_ROUND=r6s: a rerun on fresh cap accounts, e.g. after a re-strip). Waits while a check:canal gate runs, the load is over 12 (the machine is the gate's) or
# /tmp/canal-ride-hold exists (David is riding), between faces.
#   nohup scripts/block-face/lean/r6/run-pilot.sh > artifacts/lean-faces/r6-pilot.log 2>&1 &
cd "$(dirname "$0")/../../../.."
export FACE_CAP_TOKENS=250000 ROUND=${LEAN_ACCOUNT_ROUND:-r6} LEAN_ROUND_BASE=${LEAN_ROUND_BASE:-5227922} LEAN_ROUND_TOKENS=${LEAN_ROUND_TOKENS:-10600000}
FACES=(${=PILOT_FACES:-nassau-145-152 ruysch-307-393 schuyt-18-34 bilder-236022-167243 blasius-74-110 nassau-139-144 leliedwars-18-24 helmers-79-97 lennepkade-1-17 hals-69-79 hartplein-13-21 koninginneweg-5-13})
quiet() {
  while true; do
    local load=$(sysctl -n vm.loadavg | awk '{print $2}')
    while [ -e /tmp/canal-ride-hold ]; do echo "$(date +%T) waiting: ride hold"; sleep 30; done
    if ! pgrep -f "scripts/check-canal.ts" >/dev/null && (( ${load%.*} < 12 )) && [ ! -e /tmp/canal-ride-hold ]; then return; fi
    echo "$(date +%T) waiting: gate $(pgrep -f scripts/check-canal.ts | head -1) load $load"; sleep 120
  done
}
for f in $FACES; do
  [[ -f artifacts/lean-faces/$ROUND-done/$f ]] && continue
  quiet
  echo "=== $(date +%T) $f"
  setopt pipefail
  nice node --import tsx scripts/block-face/lean/run-face.ts --face=$f --ledger-face=$f#$ROUND --author-model=claude-sonnet-5-5 --judge-model=claude-sonnet-5-5 \
    --partition-model=claude-haiku-5-5 --read-model=claude-sonnet-5-5 --compare-model=claude-sonnet-5-5 2>&1 | grep -v '^  ' || { echo "$f: run-face FAILED"; continue; }
  node --import tsx scripts/block-face/lean/pilot-review/snapshot.ts --face=$f --account=$f#$ROUND && mkdir -p artifacts/lean-faces/$ROUND-done && touch artifacts/lean-faces/$ROUND-done/$f
done
echo "=== $(date +%T) pilot done"
