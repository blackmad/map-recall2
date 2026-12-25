#!/bin/bash
# bash trial/agy/build.sh <id>: export the model, check it, render it beside its photos. Everything it says goes to <dir>/check.txt.
id=$1; d=trial/agy/$id; rm -rf $d/render $d/pairs; : > $d/check.txt
LANDMARK_INVENTORY_GATE=warn node --no-warnings --import tsx scripts/landmarks/build-manual-landmarks.ts --only=$id > $d/build.log 2>&1 || { echo "BUILD FAILED"; tail -25 $d/build.log | cut -c1-500; } >> $d/check.txt
grep -E "^$id|triangles|openings|refus" $d/build.log | grep -v inventory | cut -c1-400 | tail -8 >> $d/check.txt
node --no-warnings --import tsx scripts/audit-glb-quality.ts --id=$id 2>&1 | grep -v "^$" | cut -c1-400 | tail -25 >> $d/check.txt
node --no-warnings --import tsx scripts/landmarks/check-glb-openings.ts --id=$id 2>&1 | cut -c1-400 | tail -12 >> $d/check.txt
node scripts/landmarks/landmark-views.mjs $id $d/views.json $d/render > $d/render.log 2>&1 || tail -5 $d/render.log >> $d/check.txt
node trial/agy/pair.mjs $d; cat $d/check.txt
