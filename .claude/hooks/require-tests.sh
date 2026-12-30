#!/usr/bin/env bash
# Claude Code PreToolUse hook: refuses a `git commit` or `git push` while a
# changed module has no test importing it (scripts/require-tests.sh), so an
# agent meets the rule before the CI does rather than after a push to main.
#
# The command itself is passed as PR_BODY, which is where the rule reads
# waivers from besides the commit log: a `[no-tests] <path>: <reason>` written
# in the very commit message being created then counts.
set -uo pipefail
input=$(cat)
command=$(printf '%s' "$input" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{process.stdout.write(JSON.parse(s).tool_input?.command??"")}catch{}})')
case "$command" in
  *"git commit"*|*"git push"*) ;;
  *) exit 0 ;;
esac
cd "${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel)}" || exit 0
git rev-parse --verify -q origin/main >/dev/null || exit 0
if ! out=$(PR_BODY="$command" scripts/require-tests.sh 2>&1); then
  {
    echo "Blocked by the tests rule (AGENTS.md, Tests): every changed module needs a test that imports it."
    echo
    printf '%s\n' "$out"
  } >&2
  exit 2
fi
exit 0
