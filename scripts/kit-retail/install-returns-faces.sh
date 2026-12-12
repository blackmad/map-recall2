#!/bin/bash
# Integrator script (lane face-returns-export-20261212): re-export the 54 installed block faces whose compile changes
# under the block-face returns change 9f8b324d15 (a free street-facing flank >= 3 m takes the window grid as a
# <hex>_brick_return material). The face list is the changed set of the depth session's against/off comparison
# (_pruned-sheets/depth-20261211/blank-walls/pass2/returns-batch.json: 54 chunks, 86 returns, 785 m). schuyt-8-16 and
# nieuwendammerdijk-135-163-r1 fail to compile without the change too and are not in the list.
# Copy of install-pending-faces.sh with the kitDress step removed and no default FORCE_INSTALL; same ONLY/KR_FACES/
# SKIP_LOD/FORCE_INSTALL knobs. CHUNK_RETURNS=0 compiles the faces as before the change.
#
#   bash scripts/kit-retail/install-returns-faces.sh [--stage-dir=<dir>]
set -euo pipefail
cd "$(/usr/bin/git rev-parse --show-toplevel)"
[ "$(pwd)" = /Users/blackmad/Code/map-recall2 ] && { echo "refusing to run in the primary checkout; use an integration worktree" >&2; exit 2; }

RECOMPILE=(bilder-159426-165632 marnix-c bilder-133467-159649 bilder-153622-156732 bilder-161259-236206 bilder-161281-157756 marnix-124-138 evertsen-91-135 evertsen-94-142 evertsen-59-89 evertsen-43-57 evertsen-68-92 evertsen-139-143 evertsen-145-155 evertsen-146-150 evertsen-152-160 wallen-oza-41-57 utrechtse-48-76 nassau-162289 nias-1-13-r1 houtrijk-335-409-r1 polanen-184-250-r1 bol-24-38-r1 kinker-2-30 kinker-56-84 kinker-112-116 wou-74-92-r1 helst-39-49-r1 helst-51-67-r1 kraaipan-63-65 reij-25-39-r1 kraaipan-41-45-r1 transvaalkade-103-105 zaanhof-1-20 zaanhof-125-134 hasebroek-1-41-r1 luthuli-22-32 hooft-114-142 hooft-111-133 hooft-30-78 hooft-67-99 hooft-13-27 hooft-101-105 hooft-29-63 baerle-32-50 baerle-22-30 blasius-74-110 lennepkade-1-17 baerle-14-18 clercq-236681 kinker-1-29 kinker-206-242 schuyt-17-33 schuyt-18-34)

STAGE=staging/returns-faces-20261212
DO_RECOMPILE=1
for a in "$@"; do case $a in
  --stage-dir=*) STAGE=${a#--stage-dir=} ;;
  *) echo "unknown argument $a" >&2; exit 2 ;;
esac; done
rm -f "$STAGE"/kr-install.log "$STAGE"/kd-install.log
join() { local IFS=,; echo "$*"; }
N="node --import tsx"

if [ $DO_RECOMPILE = 1 ]; then
  # Which recompiled faces carry a kitRetail variant now (installFace drops it).
  KR=$($N -e "const m=JSON.parse(require('fs').readFileSync('public/canal-drive/ordinary-buildings-data/chunks.json','utf8'));const want='$(join "${RECOMPILE[@]}")'.split(',');console.log(m.chunks.filter(c=>c.kitRetail&&want.includes(c.name.replace(/^face-/,''))).map(c=>c.name.replace(/^face-/,'')).join(','))")
  # A resumed run (ONLY=) has lost the variant of faces already recompiled: name them in KR_FACES.
  [ -n "${KR_FACES:-}" ] && KR=$KR_FACES
  ALL=("${RECOMPILE[@]}")
  [ -n "${ONLY:-}" ] && IFS=, read -r -a RECOMPILE <<< "$ONLY"
  REFUSED=()
  for f in "${RECOMPILE[@]}"; do
    force=(); [[ ",${FORCE_INSTALL:-}," == *",$f,"* ]] && force=(--force-install)
    if $N scripts/block-face/compile.ts --face="$f" --install ${force[@]+"${force[@]}"}; then echo "DONE recompile $f"
    else echo "REFUSED recompile $f (see staging/block-face/$f/report.json)"; REFUSED+=("$f"); fi
  done
  # Refused faces keep their installed entry (and its kitRetail variant): drop them from the later steps.
  # lod2 is rebuilt for every listed face (a resumed run's earlier faces lost theirs too); lods are resumable.
  OK=(); for f in "${ALL[@]}"; do [[ " ${REFUSED[*]:-} ${SKIP_LOD:-} " == *" $f "* ]] || OK+=("$f"); done; RECOMPILE=(${OK[@]+"${OK[@]}"})
  KR=$(echo "$KR" | tr , '\n' | while read -r f; do [[ " ${REFUSED[*]:-} " == *" $f "* ]] || echo "$f"; done | paste -sd, -)
  if [ -n "$KR" ]; then
    $N scripts/kit-retail/kit-retail.ts --stage="$KR" --stage-dir="$STAGE/kr" --out="$STAGE/kr-inventory.json"
    # The variant gate (install-variant.ts, lane kitretail-gate-20261212): a variant whose staged compile fails the face's
    # audit is refused (REFUSED lines); FORCE_KR=face,... installs those anyway.
    $N scripts/kit-retail/install-variant.ts --stage-dir="$STAGE/kr" --faces="$KR" | tee "$STAGE/kr-install.log"
  fi
  echo "DONE kitRetail variant ($KR)"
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
echo "DONE install-returns-faces; refused: ${REFUSED[*]:-none}; variants refused: $(cat "$STAGE"/k[rd]-install.log 2>/dev/null | grep -o '^REFUSED [a-zA-Z]* [^:]*' | cut -d' ' -f2- | paste -sd, - || true)"
