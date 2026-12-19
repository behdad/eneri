#!/bin/sh
# Test, commit, push and deploy exactly what's staged.
#
#   git add <files>; scripts/ship.sh "Commit message"
#
# The staged changes go to a scratch worktree (from HEAD); there: npm test,
# npm run bust, the playtest; only with "All good" and no "problem": commit
# (with the hashes bust made from exactly those files), push, deploy.  So
# what's unstaged (work going on meanwhile) stays out, untested, and the
# folder can be edited while this runs.  The local branch then points at
# the new commit; the unstaged changes are kept.
#
# Deploy: the command in `git config eneri.deploy`, if any (local to this
# checkout, not in the repo); run after the push.
set -eu
msg=${1:?usage: scripts/ship.sh "commit message"}
root=$(git rev-parse --show-toplevel)
cd "$root"
git diff --cached --quiet && { echo 'Nothing staged.' >&2; exit 2; }
branch=$(git symbolic-ref --short HEAD)
# Files with work going on (unstaged edits): kept as they are, after.
busy=$(git diff --name-only)

wt=$(mktemp -d "${TMPDIR:-/tmp}/eneri-ship.XXXXXX")
log="$wt.playtest.log"
cleanup() { git worktree remove --force "$wt" 2>/dev/null || true; }
trap cleanup EXIT
git worktree add -q --detach "$wt" HEAD
git diff --cached --binary | git -C "$wt" apply --index

cd "$wt"
npm test
npm run bust >/dev/null
echo "Playtest… (log: $log)"
timeout 900 node scripts/playtest.mjs > "$log" 2>&1 || true
grep -n '✗\|problem' "$log" || true
tail -1 "$log"
if ! grep -q '^All good' "$log" || grep -q problem "$log"; then
  echo 'Not shipped.' >&2; exit 1
fi

git add -A
git commit -q -m "$msg"
git fetch -q origin "$branch"
if ! git merge-base --is-ancestor "origin/$branch" HEAD; then
  # Newer commits there: on top of them, the hashes made again.
  git rebase -q "origin/$branch"
  npm run bust >/dev/null
  git add -A
  git diff --cached --quiet || git commit -q --amend --no-edit
fi
git push -q origin "HEAD:$branch"
new=$(git rev-parse HEAD)

# Back in the folder: the branch at the new commit; files with no work
# going on exactly as committed (hashes and all); the unstaged work kept,
# and its hashes made again.
cd "$root"
git reset -q "$new"
for f in $(git diff --name-only); do
  printf '%s\n' "$busy" | grep -qxF "$f" || git checkout -q -- "$f"
done
[ -z "$busy" ] || npm run bust >/dev/null
git log --oneline -1 | cut -c1-80

deploy=$(git config --get eneri.deploy || true)
if [ -n "$deploy" ]; then sh -c "$deploy"; else echo '(No eneri.deploy set: not deployed.)'; fi
