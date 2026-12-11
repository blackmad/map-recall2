#!/bin/bash
# Integrator script (lane flag-flips-20261211): install the pending block-face recompiles and the kit-dress (`.kd`)
# variant, in the checkout it is run from. Run it in an integration worktree, never in ~/Code/map-recall2.
#
#   bash scripts/kit-retail/install-pending-faces.sh [--recompile-only | --dress-only] [--stage-dir=<dir>]
#
# 1. Recompile + install the installed faces that change under the kit pui round a same-colour residential door
#    (d19004c29e, note 029bcfd1). TODO "Face recompiles pending" names 18 faces; only the 10 in RECOMPILE are
#    installed. The 8 others (kinker-49-63, -65-87, -86-110, -120-138, -142-178, -244-332, -334-374, -363-371)
#    have intents but no install.json shard, so a recompile would be a first install: they are left out on purpose.
#    compile.ts --install refuses a face whose gates fail; the script stops there (rerun that face by hand
#    with --force-install only if its failures equal those of the installed chunk, as retail-fit-20261120 did).
# 2. Re-stage + reinstall the kitRetail (`.kr`) variant of the recompiled faces that had one: installFace replaces
#    the whole entry, so the variant is dropped by step 1.
# 3. Stage every dressable face fresh with kit-retail.ts --dress (the 85 of _pruned-sheets/shop-kit-dress-20261211/
#    stage85, which predate step 1) and install the after-GLBs as the `kitDress` variant (chunk-<face>.kd.glb, drawn
#    only with ?kitDress=1 until the flag is flipped).
# 4. lod2 for the recompiled chunks, shards re-imported, shard check.
# Afterwards the integrator runs: npm run block-face:shards -- --check; roof-golden.ts (no intent changes expected);
# npm run test:block-face; check:canal before pushing. Every step echoes a DONE marker.
set -euo pipefail
cd "$(/usr/bin/git rev-parse --show-toplevel)"
[ "$(pwd)" = /Users/blackmad/Code/map-recall2 ] && { echo "refusing to run in the primary checkout; use an integration worktree" >&2; exit 2; }

RECOMPILE=(baerle-14-18 bilder-080336-090492 clercq-236681 kinker-1-29 kinker-206-242 ruysch-64-124-r1 schuyt-17-33 schuyt-18-34 schuyt-7-15 swinden-383-581-r1)
DRESS=(baerle-14-18 baerle-22-30 baerle-32-50 baerle-56-88 bellamyplein-18-38-r1 bilder-081118-155417 bilder-133467-159649 bilder-153622-156732 bilder-157757-164549 bilder-159426-165632 bilder-161259-236206 bilder-161281-157756 bilder-164451-156126 bilder-166802-235892 bilder-233580-162444 bilder-233645-236975 bilder-236022-167243 bilder-236189-166159 blasius-74-110 bloemgracht-138-300-r1 bol-12-22-r2 bol-24-38-r1 campen-2-34-r2 campen-27-59-r1 clercq-236681 cuyp-80-88-r1 cuyp-102-130-r1 cuyp-130-168-r1 cuyp-130-168-r2 cuyp-184-232-r1 dou-128-174-r1 evertsen-43-57 evertsen-59-89 evertsen-68-92 evertsen-91-135 evertsen-94-142 evertsen-139-143 evertsen-145-155 evertsen-146-150 evertsen-152-160 hasebroek-1-41-r1 hasebroek-2-46-r1 helmers-2-10 helmers-23-57-r1 helst-39-49-r1 helst-51-67-r1 helst-56-62-r1 helst-66-82-r1 hooft-13-27 hooft-29-63 hooft-30-78 hooft-67-99 hooft-80-112 hooft-101-105 hooft-111-133 hooft-114-142 java-93-149-r1 java-93-149-r2 kate-5-21-r1 kinker-1-29 kinker-2-30 kinker-56-84 kinker-112-116 kinker-206-242 kinker-376-380 marnix-124-138 molukken-7-29-r1 molukken-7-29-r2 molukken-35-67-r1 nias-1-13-r1 pretorius-72-120-r1 saenredam-62-66-r1 schuyt-7-15 schuyt-17-33 schuyt-18-34 swinden-383-581-r1 utrechtse-48-76 wallen-oza-41-57 wou-12-22-r1 wou-32-52-r1 wou-32-52-r2 wou-54-72-r1 wou-54-72-r2 wou-74-92-r1)

STAGE=staging/pending-faces-20261211
DO_RECOMPILE=1; DO_DRESS=1
for a in "$@"; do case $a in
  --recompile-only) DO_DRESS=0 ;;
  --dress-only) DO_RECOMPILE=0 ;;
  --stage-dir=*) STAGE=${a#--stage-dir=} ;;
  *) echo "unknown argument $a" >&2; exit 2 ;;
esac; done
join() { local IFS=,; echo "$*"; }
N="node --import tsx"

if [ $DO_RECOMPILE = 1 ]; then
  # Which recompiled faces carry a kitRetail variant now (installFace drops it).
  KR=$($N -e "const m=JSON.parse(require('fs').readFileSync('public/canal-drive/ordinary-buildings-data/chunks.json','utf8'));const want='$(join "${RECOMPILE[@]}")'.split(',');console.log(m.chunks.filter(c=>c.kitRetail&&want.includes(c.name.replace(/^face-/,''))).map(c=>c.name.replace(/^face-/,'')).join(','))")
  for f in "${RECOMPILE[@]}"; do
    $N scripts/block-face/compile.ts --face="$f" --install
    echo "DONE recompile $f"
  done
  if [ -n "$KR" ]; then
    $N scripts/kit-retail/kit-retail.ts --stage="$KR" --stage-dir="$STAGE/kr" --out="$STAGE/kr-inventory.json"
    $N scripts/kit-retail/install-variant.ts --stage-dir="$STAGE/kr" --faces="$KR"
  fi
  echo "DONE kitRetail variant ($KR)"
fi

if [ $DO_DRESS = 1 ]; then
  $N scripts/kit-retail/kit-retail.ts --stage="$(join "${DRESS[@]}")" --stage-dir="$STAGE/kd" --dress --out="$STAGE/kd-inventory.json"
  $N scripts/kit-retail/install-variant.ts --stage-dir="$STAGE/kd" --faces="$(join "${DRESS[@]}")" --variant=kitDress
  echo "DONE kitDress variant (${#DRESS[@]} faces)"
fi

if [ $DO_RECOMPILE = 1 ]; then
  # The install drops the row's lod2 (retail-fit-20261120); rebuild it for the recompiled chunks only.
  $N scripts/landmarks/build-landmark-lods.ts --chunks --only="$(printf 'chunk-face-%s,' "${RECOMPILE[@]}" | sed 's/,$//')"
  echo "DONE lod2"
fi
# build-landmark-lods --chunks edits chunks.json in place: carry it into the shards, then check.
$N scripts/block-face/lean/install-entries.ts --import
$N scripts/block-face/lean/install-entries.ts --check
echo "DONE shards"
/usr/bin/git status --short -- public/canal-drive/models/ordinary-buildings/chunks public/canal-drive/ordinary-buildings-data scripts/block-face/faces | head -40
echo "DONE install-pending-faces"
