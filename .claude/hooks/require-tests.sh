#!/usr/bin/env bash
# Claude Code PreToolUse hook: refuses a `git commit` or `git push` while a
# changed module has no test importing it (scripts/require-tests.sh), so an
# agent meets the rule before the CI does rather than after a push to main.
#
# Waivers are read from the commit log by the rule, and from here too: the
# command's own text (a `-m` or heredoc message) and a message file passed with
# `-F`, so a `[no-tests] <path>: <reason>` in the very commit being created
# counts.
set -uo pipefail
input=$(cat)
command=$(printf '%s' "$input" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{process.stdout.write(JSON.parse(s).tool_input?.command??"")}catch{}})')

# Only an actual invocation: `git commit` or `git push` at the start of the
# command or after a separator, not the words inside an echo or a string.
if ! printf '%s' "$command" | grep -qE '(^|[;&|(]|&&|\|\|)[[:space:]]*git([[:space:]]+-C[[:space:]]+[^[:space:]]+)?[[:space:]]+(commit|push)\b'; then
  exit 0
fi

cd "${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel)}" || exit 0
git rev-parse --verify -q origin/main >/dev/null || exit 0

body="$command"
file=$(printf '%s' "$command" | sed -nE 's/.*(-F|--file)[ =]+"?([^" ;&|]+)"?.*/\2/p')
if [ -n "$file" ] && [ -f "$file" ]; then
  body="$body
$(cat "$file")"
fi

if ! out=$(PR_BODY="$body" scripts/require-tests.sh 2>&1); then
  {
    echo "Blocked by the tests rule (AGENTS.md, Tests): every changed module needs a test that imports it."
    echo
    printf '%s\n' "$out"
  } >&2
  exit 2
fi
exit 0
