#!/bin/zsh
# roundA.sh OUT face...: settle-only re-render (resettle.ts + preview-intent.ts, no model calls) of each lean face's
# staged judged intent into OUT/<face>/ with a photo-over-render sheet OUT/<face>/sheet.png.
# Installed faces (INSTALLED=1): render scripts/block-face/faces/<face>/intent.json as installed, no settles.
cd /Users/blackmad/Code/map-recall2-worktrees/face-r4-20261202
OUT=$1; shift
for f in "$@"; do
  mkdir -p $OUT/$f
  if [ -n "$INSTALLED" ]; then src=scripts/block-face/faces/$f/intent.json
  else
    from=artifacts/lean-faces/$f/judged; [ -f $from/review/facade-compare.json ] || from=artifacts/lean-faces/$f
    nice node --import tsx scripts/block-face/lean/resettle.ts --face=$f --from=$from --out=$OUT/$f/settled > $OUT/$f/resettle.log 2>&1 || { echo "$f: resettle failed"; tail -3 $OUT/$f/resettle.log; continue; }
    src=$OUT/$f/settled/intent.json
  fi
  nice node --import tsx scripts/block-face/lean/preview-intent.ts --face=$f --intent=$src --out=$OUT/$f > $OUT/$f/preview.log 2>&1 || { echo "$f: preview failed"; tail -3 $OUT/$f/preview.log; continue; }
  rm -f $OUT/$f/chunk.glb
  node artifacts/face-r4/tools/sheet.mjs $OUT/$f/sheet.png "photo (rectified strip)=staging/block-face/$f/strip.jpg" "${LABEL:-render} $f=$OUT/$f/review/model-ortho.png" > /dev/null && echo "$f ok"
done
echo ROUNDA-DONE
