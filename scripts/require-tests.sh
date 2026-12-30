#!/usr/bin/env bash
# Fails when a range of commits changes a source module without a test that
# imports it moving with it. The rule lives in apps/web/scripts/require-tests.ts
# (and is tested there); this is the entry point `pnpm check:tests` and the CI
# call.
#
#   scripts/require-tests.sh [BASE] [HEAD]
#
# BASE defaults to origin/main and HEAD to the working tree. It needs Node 22.18
# or later, which runs the TypeScript with no install.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
exec node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON apps/web/scripts/require-tests.ts "$@"
