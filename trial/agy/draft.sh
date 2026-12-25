#!/bin/bash
# bash trial/agy/draft.sh <id> <model> [prompt file]: one agy round. It may write only the builder and differences.md, and runs no commands.
id=$1; m=$2; d=trial/agy/$id; p=${3:-$d/PROMPT.md}; log=$d/agy.log
may='{"agentMode":"","permissions":{"allow":["read_file('$PWD')","write_file('$PWD/scripts/landmarks/$id-builder.ts')","write_file('$PWD/$d/differences.md')"],"deny":["command(*)"]}}'
t=$(date +%s); agy --no-server --settings "$may" --model "$m" --print-timeout 45m -p "$(sed "s/\$ID/$id/g" $p)" > $log 2>&1
echo "== $id $p exit $? $(( $(date +%s) - t )) s, builder $(wc -l < scripts/landmarks/$id-builder.ts) lines" | tee -a $log
