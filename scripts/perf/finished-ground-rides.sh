#!/bin/zsh
# Does ground that arrives finished stand sooner than ground the Mac builds? David's Mac, one command, about 14 minutes:
#   zsh finished-ground-rides.sh
# Builds the centre's 25 squares (about 5 minutes, three processes), then four rides of 50 s with an empty cache behind a
# server that answers as slowly as the live site (243 ms, 100 Mbit/s): today, finished, finished, today. Same code, one switch.
set -eu
ROOT=${ROOT:-/Users/blackmad/Code/map-recall2}; TREES=/Users/blackmad/Code/map-recall2-worktrees; OUT=${OUT:-/Users/blackmad/Code/_finished-ground-$(date +%H%M)}
WT=$TREES/finished-ground; BRANCH=claude/finished-ground; PORT=4896
[ -e "$WT" ] && { echo "$WT is there already; look at it first."; exit 1; }
cd "$ROOT"; /usr/bin/git fetch -q origin "$BRANCH"; H=$(/usr/bin/git rev-parse FETCH_HEAD)
mkdir -p "$OUT"; /usr/bin/git show "$H":scripts/worktrees/new.sh > "$OUT/new-wt.sh"
BASE=$H zsh "$OUT/new-wt.sh" "timing/finished-ground-$(date +%s)" "$WT" $PORT
cd "$WT"
npx tsx scripts/own-ground/build-finished-ground.ts --near=0_0 --reach=2 --jobs=3 --check > "$OUT/build.log" 2>&1 || { tail -5 "$OUT/build.log"; exit 1; }
tail -1 "$OUT/build.log"
node scripts/perf/load-lab/server.mjs --port $PORT --mbps "${MBPS:-100}" --rtt 243 > "$OUT/server.log" 2>&1 & SERVER=$!
trap 'kill $SERVER 2>/dev/null || true' EXIT
sleep 4; n=0
for v in today finished finished today; do
  n=$((n+1)); curl -sk "https://127.0.0.1:$PORT/__reset" > /dev/null
  echo "ride $n of 4: $v, load $(sysctl -n vm.loadavg)"
  Q="cam=fps"; [ $v = finished ] && Q="cam=fps&finishedGround=1"
  LAB=1 ORIGIN=https://127.0.0.1:$PORT GAME_PATH=/ride node --import tsx scripts/perf/free-ride-hitches.mjs "$OUT/ride$n-$v.json" --real --max 50 --qs "$Q" > "$OUT/ride$n-$v.txt" 2> "$OUT/ride$n-$v.log" || echo "  ride $n failed, see $OUT/ride$n-$v.log"
  curl -sk "https://127.0.0.1:$PORT/__log" > "$OUT/ride$n-$v.net.json"
done
node -e '
const fs=require("fs"),d=process.argv[1];for(const f of fs.readdirSync(d).filter(f=>/^ride\d-\w+\.json$/.test(f)).sort()){const l=JSON.parse(fs.readFileSync(d+"/"+f)),g=l.groundArrival??{},cells=l.roads?.startup?.cells??[];
console.log(f,"ride starts",l.rideStartS,"s | first ground",l.roads?.startup?.firstInstallAt,"ms | all ground around after",l.groundStart?.starts?.[0]?.blockInMs,"ms | nearby ground missing",g.blockMissingShare,"| square asked to drawn",JSON.stringify(g.latency),"| files wait",g.split?.inputMs,"build",g.split?.buildMs,"| p99 frame",l.summary?.p99Ms,"| over 50 ms a minute",l.summary?.perMin?.h50,"| errors",(l.errors??[]).length);}' "$OUT" | tee "$OUT/result.txt"
echo "Results in $OUT. The copy of the code: $WT"
