#!/bin/zsh
# Do the 338 new canal houses (PR 776) slow the game? David's Mac, one command:
#   zsh canal-houses-rides-20261228c.sh   six rides, about 21 minutes: main of 28 Dec (14c2367bb) and the canal houses with the cheaper arrivals (PR 776 + 893)
#   zsh canal-houses-rides-20261228c.sh   six rides, about 21 minutes: main of 28 Dec (14c2367bb) and the canal houses with the cheaper arrivals (PR 776 + 893)
# Temporary copies of the code (old = main, fix = main with the fix, new = main with fix and houses), the same 80 s ride down the
# Prinsengracht and back up the Keizersgracht in every copy, there and back in order. Prints slow frames of each. It ends by itself, stops only the servers it
# started and removes the copies and their branches; only the results folder stays.
set -eu
ROOT=${ROOT:-/Users/blackmad/Code/map-recall2}; TREES=/Users/blackmad/Code/map-recall2-worktrees; OUT=${OUT:-/Users/blackmad/Code/_canal-houses-$(date +%H%M)}
OLD=14c2367bb; FIX=14c2367bb; NEW=46d3f154a; REF=claude/canal-houses-timing-3; STAMP=$(date +%s); G=/usr/bin/git
ORDER=(${=RIDES:-old new new old old new}); VARIANTS=(${(u)ORDER}); typeset -A SHA PORTS; SHA=(old $OLD fix $FIX new $NEW); PORTS=(old 4883 new 4884 fix 4885)
free=$(df -g "$ROOT" | awk 'NR==2{print $4}'); load=$(sysctl -n vm.loadavg | awk '{print int($2)}')
echo "free disk ${free} GB, load ${load}, swap $(sysctl -n vm.swapusage)"
if [ "${FORCE:-0}" != 1 ] && { [ "$free" -lt 15 ] || [ "$load" -gt 5 ]; }; then echo "The Mac is busy or full. Nothing was started."; exit 1; fi
for v in $VARIANTS; do [ -e "$TREES/canal-houses-$v" ] && { echo "$TREES/canal-houses-$v is there already; look at it first."; exit 1; }; done
cd "$ROOT"; $G fetch -q origin main; $G fetch -q origin "$REF"
mkdir -p "$OUT"; $G show "$NEW":scripts/worktrees/new.sh > "$OUT/new-wt.sh"
PIDS=(); MADE=()
cleanup() {
  set +e
  for p in $PIDS; do kill $p 2>/dev/null; done; sleep 1
  for v in $MADE; do $G -C "$ROOT" worktree remove --force "$TREES/canal-houses-$v"; $G -C "$ROOT" branch -q -D "timing/canal-houses-$v-$STAMP"; done
  echo "Cleaned up. Results in $OUT"
}
trap cleanup EXIT; trap 'exit 130' INT TERM
for v in $VARIANTS; do
  sha=$SHA[$v]; port=$PORTS[$v]
  wt=$TREES/canal-houses-$v; MADE+=($v)
  BASE=$sha zsh "$OUT/new-wt.sh" "timing/canal-houses-$v-$STAMP" "$wt" $port
  (cd "$wt" && DEV_NO_WATCH=1 PORT=$port exec node --import tsx server.ts > "$OUT/server-$v.log" 2>&1) & PIDS+=($!)
  for i in {1..60}; do curl -sf -o /dev/null "http://127.0.0.1:$port/canal-drive/" && break; sleep 1; done
done
typeset -A QS; QS=(old '' new '&landmarkScreen=1' fix '')   # new: hand-made models beside the picture wait, as on phones
sleep 120   # the copies and the servers starting must not weigh on the first ride
n=0
for v in $ORDER; do
  [ $n -gt 0 ] && sleep 45
  n=$((n+1)); p=$PORTS[$v]
  echo "ride $n of ${#ORDER}: $v, load $(sysctl -n vm.loadavg)"
  (cd "$TREES/canal-houses-new" && PORT=$p node --import tsx scripts/perf/free-ride-hitches.mjs "$OUT/ride$n-$v.json" --legacy-pose --route canals --speed 120 --settle 20 --max 95 --dpr 2 --calls --qs "cam=fps$QS[$v]" > "$OUT/ride$n-$v.txt" 2>"$OUT/ride$n-$v.log") || echo "  ride $n failed, see $OUT/ride$n-$v.log"
done
node -e '
const fs=require("fs"),d=process.argv[1];
for(const f of fs.readdirSync(d).filter(f=>/^ride\d-\w+\.json$/.test(f)).sort()){const l=JSON.parse(fs.readFileSync(d+"/"+f)),s=l.summary??{},k=s.byKindAll??{};
console.log(f,"| frames",s.frames,"in",s.minutes,"min | p99",s.p99Ms,"ms | longest",s.longestMs,"ms | slow frames a minute over 25/34/50/100 ms:",Object.values(s.perMin??{}).join("/"),"| adding models",k["landmark-add"],"ms | rode",l.rails?.riddenM,"m, done",l.rails?.done,"| load",JSON.stringify(l.loadAtRide??l.loadAtStart),"| pixel ratio",l.pixelRatioEnd,"| model reach",JSON.stringify(l.reach?.glb??l.reach??null).slice(0,300));}' "$OUT" | tee "$OUT/result.txt"
