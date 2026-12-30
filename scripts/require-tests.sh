#!/usr/bin/env bash
# Fails when a range of commits changes source code without touching a test.
#
#   scripts/require-tests.sh [BASE] [HEAD]
#
# BASE defaults to origin/main and HEAD to the working tree, so running it with
# no argument before handing a change back answers "did I add a test?" for
# everything not yet on main, committed or not. The CI passes the event's own
# range.
#
# It is a floor, not a judge: it cannot tell a test that pins the change from
# one that does not, and that part is the review's. What it does catch is the
# commonest regression path on this project, a feature changed with no test
# moving at all.
#
# A change that genuinely has nothing to test (a copy edit, a log line, a
# config value, a pure rename) says so with `[no-tests]` and a reason in a
# commit message of the range, or in the pull request's body. The marker is
# meant to be read by a person, so give the reason beside it.
set -euo pipefail

BASE="${1:-origin/main}"
HEAD="${2:-}"

if [ -n "$HEAD" ]; then
  changed=$(git diff --name-only "$BASE" "$HEAD")
  messages=$(git log --format=%B "$BASE..$HEAD")
else
  changed=$( (git diff --name-only "$BASE"; git ls-files --others --exclude-standard) | sort -u)
  messages=$(git log --format=%B "$BASE..HEAD")
fi
messages="$messages
${PR_BODY:-}"

# Source a test could cover: TypeScript and JavaScript under a package's src or
# scripts, and the web's config. Generated files, type declarations and the
# tests themselves are not.
source_files=$(printf '%s\n' "$changed" \
  | grep -E '^((apps|packages)/[^/]+/(src|scripts)|apps/web/config)/.*\.(ts|tsx|mts|js|mjs)$' \
  | grep -vE '\.test\.(ts|tsx)$' \
  | grep -vE '(\.generated\.|/generated/|\.d\.ts$)' \
  || true)

test_files=$(printf '%s\n' "$changed" \
  | grep -E '(\.test\.(ts|tsx)$|^apps/web/tests/)' \
  || true)

if [ -z "$source_files" ]; then
  echo "No source change in range, nothing to require."
  exit 0
fi

if [ -n "$test_files" ]; then
  echo "Source changed and tests moved with it:"
  printf '  %s\n' $test_files
  exit 0
fi

if printf '%s' "$messages" | grep -qF '[no-tests]'; then
  echo "Source changed with no test, waived by [no-tests]:"
  printf '%s\n' "$messages" | grep -F '[no-tests]' | sed 's/^/  /'
  exit 0
fi

echo "Source changed but no test was added or updated:"
printf '  %s\n' $source_files
echo
echo "Add or update a co-located *.test.ts that pins the behaviour (see the"
echo "Tests section of AGENTS.md). If the change truly has nothing to test,"
echo "write [no-tests] and the reason in a commit message or the PR body."
exit 1
