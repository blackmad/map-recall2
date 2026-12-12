#!/bin/zsh
# New lane worktree that shares node_modules and the aerial-tile cache with the main checkout.
#   scripts/worktrees/new.sh <branch> [dir] [port]
# Python needs nothing per worktree: scripts run under `uv run` with inline deps and uv's central cache.
#
# Copy-on-write checkout (disk hygiene, 2026-11-13): a plain `worktree add` writes a full 1.4-2 GB tree per lane, and
# ~70 lanes filled the disk. The tree is instead cloned (APFS clonefile, `cp -c`) from a reference checkout near main,
# then `reset --hard` rewrites only the files that differ from the lane's base. A lane costs megabytes until it edits.
#
# The reference is picked, not fixed (2026-12-11): the lane worktree whose history is nearest the new lane's base.
# A fixed path was itself a lane worktree; once it was pruned every new lane fell back to a full checkout without
# anyone noticing. Any populated worktree will do, dirty or not: cloned files are compared with the lane's HEAD by
# content and the ones that differ are rewritten. The primary checkout is never used (its nested
# `.claude/worktrees` would be cloned too). MAP_RECALL2_CLONE_REF names a reference; NO_CLONE=1 forces a plain checkout.
set -eu
G=/usr/bin/git
ROOT=${MAP_RECALL2_ROOT:-/Users/blackmad/Code/map-recall2}
WT=${MAP_RECALL2_WORKTREES:-/Users/blackmad/Code/map-recall2-worktrees}
BRANCH=$1; DIR=${2:-$WT/${BRANCH##*/}}; PORT=${3:-$((4300 + RANDOM % 600))}
BASE=${BASE:-origin/main}
# The populated lane worktree whose merge-base with the lane's start is newest: the fewest files to rewrite.
pick_ref() {
  local start=$1 best= newest=0 dir head mb at
  for dir in $($G -C "$ROOT" worktree list --porcelain | awk '/^worktree /{print substr($0,10)}'); do
    case "$dir" in "$DIR"|"$WT"/_*) continue;; "$WT"/*) ;; *) continue;; esac
    [ -f "$dir/.git" ] && [ -f "$dir/package.json" ] && [ -d "$dir/src" ] && [ -d "$dir/public/canal-drive" ] || continue
    [ -e "$dir/.claude/worktrees" ] && continue
    head=$($G -C "$dir" rev-parse -q --verify HEAD 2>/dev/null) || continue
    mb=$($G -C "$ROOT" merge-base "$start" "$head" 2>/dev/null) || continue
    at=$($G -C "$ROOT" log -1 --format=%ct "$mb")
    if [ "$at" -gt "$newest" ]; then best=$dir; newest=$at; fi
  done
  print -r -- "$best"
}
EXISTING=$($G -C "$ROOT" worktree list --porcelain | awk -v b="branch refs/heads/$BRANCH" '$0=="worktree "substr($0,10){p=substr($0,10)} $0==b{print p}')
if [ -n "$EXISTING" ]; then
  echo "branch $BRANCH is already checked out at $EXISTING (port $(cat "$EXISTING/.worktree-port" 2>/dev/null || echo unset)); reuse it" >&2
  exit 2
fi
$G -C "$ROOT" fetch -q origin main || true
REF=${MAP_RECALL2_CLONE_REF:-}
if [ "${NO_CLONE:-0}" != 1 ] && [ -z "$REF" ]; then
  START=$BASE; $G -C "$ROOT" show-ref --verify --quiet "refs/heads/$BRANCH" && START=refs/heads/$BRANCH
  REF=$(pick_ref "$START")
fi
# Say so loudly: a plain checkout is 1.2 GB and several minutes, and the last time it happened silently it lasted weeks.
if [ "${NO_CLONE:-0}" != 1 ] && ! { [ -n "$REF" ] && { [ -d "$REF/.git" ] || [ -f "$REF/.git" ]; }; }; then
  echo "new.sh: no clone reference (${REF:-no populated lane worktree under $WT}); PLAIN CHECKOUT, ~1.2 GB" >&2; NO_CLONE=1
fi
NC=(--no-checkout); [ "${NO_CLONE:-0}" = 1 ] && NC=()
if $G -C "$ROOT" show-ref --verify --quiet "refs/heads/$BRANCH"; then $G -C "$ROOT" worktree add "${NC[@]}" "$DIR" "$BRANCH"
else $G -C "$ROOT" worktree add "${NC[@]}" --no-track -b "$BRANCH" "$DIR" "$BASE"; fi
if [ "${NO_CLONE:-0}" != 1 ]; then
  [ -d "$REF/.git" ] || [ -f "$REF/.git" ] || { echo "clone reference $REF is not a checkout; use NO_CLONE=1" >&2; exit 3; }
  for e in $($G -C "$DIR" ls-tree --name-only HEAD); do [ -e "$REF/$e" ] && cp -c -R "$REF/$e" "$DIR/"; done
  $G -C "$DIR" reset -q                        # index from HEAD
  $G -C "$DIR" update-index -q --refresh || true   # identical clones become up to date
  $G -C "$DIR" reset -q --hard                 # writes only the files that differ from the lane's base
  $G -C "$DIR" clean -fdxq                     # drop the reference's untracked and ignored files
fi
[ "${NO_CLONE:-0}" != 1 ] && echo "cloned from ${REF##*/}"
ln -sfn "$ROOT/node_modules" "$DIR/node_modules"
[ -d "$ROOT/.cache" ] && ln -sfn "$ROOT/.cache" "$DIR/.cache"
echo "$PORT" > "$DIR/.worktree-port"
echo "worktree $DIR on $BRANCH, dev port $PORT (PW_PORT=$PORT for Playwright)"
