#!/usr/bin/env bash
# Cold first load before and after group 7 (PR 674), on this machine's own graphics card, and with its early loading on (off by default
# on desktop, on for phones; this test decides). Order: before, after, early, early, after, before,
# first as a desktop on 50 Mbps, then as a phone-sized page on 20 Mbps. About 15 minutes; windows open and close by themselves.
#   bash time-first-load.sh <map-recall2 checkout with node_modules>
# It adds two temporary git worktrees and two local servers, and removes them when it ends. It changes nothing else.
set -euo pipefail
REPO="$(cd "${1:?give the path of a map-recall2 checkout with node_modules}" && pwd)"
BEFORE=db942f0c03  # main on 24 Dec, before group 7
AFTER=a7d66352aa   # group 7 (PR 674)
GPU="${LAB_GPU:---gpu}"
[ -d "$REPO/node_modules/playwright" ] || { echo "no node_modules/playwright in $REPO"; exit 1; }
WORK="$(mktemp -d "${TMPDIR:-/tmp}/first-load.XXXXXX")"
OUT="$WORK/out"; mkdir -p "$OUT"
PIDS=()
cleanup() {
  for p in ${PIDS[@]+"${PIDS[@]}"}; do kill "$p" 2>/dev/null || true; done
  for w in before after; do git -C "$REPO" worktree remove --force "$WORK/$w" 2>/dev/null || true; done
}
trap cleanup EXIT
git -C "$REPO" fetch -q origin main
for w in before after; do
  [ "$w" = before ] && sha=$BEFORE || sha=$AFTER
  git -C "$REPO" worktree add -q --detach "$WORK/$w" "$sha"
  ln -s "$REPO/node_modules" "$WORK/$w/node_modules"
done
LAB="$WORK/after/scripts/perf/load-lab"
node "$LAB/server.mjs" --port 4891 --root "$WORK/before" > "$WORK/server-before.log" 2>&1 & PIDS+=($!)
sleep 3
node "$LAB/server.mjs" --port 4892 --root "$WORK/after" > "$WORK/server-after.log" 2>&1 & PIDS+=($!)
sleep 3
for d in desktop phone; do
  [ "$d" = desktop ] && net="--mbps 50 --rtt 30" || net="--device phone --mbps 20 --rtt 60"
  # One unmeasured load each fills the servers' compression cache.
  for p in 4891 4892; do node "$LAB/run.mjs" --port $p --out "$WORK/warm" --label "warm-$p" --secs 60 --after 10 $GPU $net > /dev/null; done
  n=0
  for w in before after early early after before; do
    n=$((n+1)); [ "$w" = before ] && p=4891 || p=4892
    [ "$w" = early ] && early=1 || early=0
    echo "$d $n of 6: $w"
    node "$LAB/run.mjs" --port $p --out "$OUT" --label "$d-$n-$w" --secs 75 --after 25 --qs earlyLoad=$early $GPU $net > /dev/null
  done
done
node -e '
const fs=require("fs"),dir=process.argv[1],s=v=>v==null?"not seen":(v/1000).toFixed(1)+" s";
console.log("run | ride starts | first ground square | houses can be drawn | everything in view done | downloaded");
for(const f of fs.readdirSync(dir).filter(f=>f.endsWith(".json")).sort()){const j=JSON.parse(fs.readFileSync(dir+"/"+f));
console.log([f.replace("-0.json",""),s(j.marks.racing),s(j.lab.ground&&j.lab.ground.firstInstallAt),s(j.marks.facadesReady),s(j.marks.streetDone),(j.kBTotal/1024).toFixed(0)+" MB"].join(" | "));}' "$OUT" | tee "$OUT/result.txt"
echo "Results: $OUT"
