#!/usr/bin/env bash
# Fails if a secret key is in the built app or in a file of the repository. Prints file names only,
# never the key.
#
#   npm run build && bash scripts/check-secrets.sh
#
# The secret key of the local stack has the same form, so the stack is not asked.

cd "$(dirname "$0")/.." || exit 1
# A complete key: the build holds the bare prefix, because supabase-js checks for it.
pattern='sb_secret_[A-Za-z0-9_-]{20,}'
[ -d dist/gametutor ] || { echo 'FAIL no build in dist/gametutor, run "npm run build" first'; exit 1; }
files=$(git grep --untracked -lE "$pattern") # files Git knows or would add
[ $? -le 1 ] || exit 1                       # 1 means no hit, more means an error
build=$(grep -rlE "$pattern" dist/gametutor)
[ $? -le 1 ] || exit 1
if [ -n "$files$build" ]; then
  echo "FAIL secret key in:" $files $build
  exit 1
fi
echo 'PASS no secret key in the build or in the repository'
