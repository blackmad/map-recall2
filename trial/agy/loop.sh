#!/bin/bash
# bash trial/agy/loop.sh <id> <model> <rounds>: first draft by agy, then <rounds> times build, compare, fix.
id=$1; m=$2; n=${3:-3}; d=trial/agy/$id; log=$d/loop.log; date > $log
# agy may write these two files only, and run no shell commands.
may='{"agentMode":"","permissions":{"allow":["read_file('$PWD')","write_file('$PWD/scripts/landmarks/$id-builder.ts')","write_file('$PWD/$d/differences.md')"],"deny":["command(*)"]}}'
ask() { local t=$(date +%s); agy --no-server --settings "$may" --model "$m" --print-timeout 45m -p "$(cat $1)" >> $log 2>&1; echo "== $1 exit $? $(( $(date +%s) - t )) s, builder $(wc -l < scripts/landmarks/$id-builder.ts) lines" | tee -a $log; }
keep() { mkdir -p $d/rounds/$1; cp scripts/landmarks/$id-builder.ts $d/rounds/$1/builder.ts.txt; cp $d/check.txt $d/differences.md $d/rounds/$1/ 2>/dev/null; cp -r $d/pairs $d/rounds/$1/ 2>/dev/null; }
ask $d/PROMPT.md; nice -n 19 bash trial/agy/build.sh $id > /dev/null; keep 0
for i in $(seq 1 $n); do ask trial/agy/FIX.md; nice -n 19 bash trial/agy/build.sh $id > /dev/null; keep $i; done
