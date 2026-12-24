#!/bin/zsh
# The new shop interiors against the old, in this checkout: the same 90 s through the centre four times (new, old, old, new).
#   PORT=4871 zsh scripts/perf/mac-night/shop-rides.sh <output folder>     (from /mnt/project-files/room-kit/slow-frames.sh, without its own worktree)
set -eu
OUT=${1:?output folder}; PORT=${PORT:-4871}; mkdir -p "$OUT"
free=$(df -g . | awk 'NR==2{print $4}'); swap=$(sysctl -n vm.swapusage | sed 's/.*used = \([0-9]*\).*/\1/'); load=$(sysctl -n vm.loadavg | awk '{print int($2)}')
echo "free disk ${free} GB, swap in use ${swap} MB, load ${load}"
PORT=$PORT npx tsx server.ts > "$OUT/server.log" 2>&1 & SERVER=$!
trap 'pkill -P $SERVER 2>/dev/null || true; kill $SERVER 2>/dev/null || true' EXIT
for i in {1..90}; do curl -sf -o /dev/null "http://127.0.0.1:$PORT/canal-drive/" && break; sleep 1; done
n=0
for kit in 1 0 0 1; do
  n=$((n+1)); echo "ride $n of 4: $([ $kit = 1 ] && echo new || echo old) rooms"
  PORT=$PORT node --import tsx scripts/perf/free-ride-hitches.mjs "$OUT/ride$n-kit$kit.json" --legacy-pose --route centre --settle 5 --max 90 --dpr 2 --trace --calls --qs "cam=fps&roomKit=$kit" > "$OUT/ride$n-kit$kit.txt" 2>"$OUT/ride$n-kit$kit.log" || echo "  ride $n failed, see $OUT/ride$n-kit$kit.log"
done
node -e '
const fs=require("fs"),dir=process.argv[1];
for(const f of fs.readdirSync(dir).filter(f=>/^ride\d-kit\d\.json$/.test(f)).sort()){const l=JSON.parse(fs.readFileSync(dir+"/"+f));const s=l.summary??{};
console.log("\n"+f.replace(/ride(\d)-kit(\d)\.json/,(_,a,b)=>`ride ${a}, ${b==="1"?"new":"old"} rooms`));console.log(JSON.stringify(s).slice(0,900));
const h=(l.hitches??[]).slice().sort((a,b)=>(b.dt??b.ms??0)-(a.dt??a.ms??0)).slice(0,6);for(const x of h)console.log("  ",JSON.stringify(x).slice(0,400));}' "$OUT" | tee "$OUT/result.txt"
