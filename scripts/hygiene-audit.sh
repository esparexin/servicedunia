#!/usr/bin/env bash
# ServiceDunia repository hygiene audit — checks forbidden artifacts, secrets, line budgets, and governance tests.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
EXIT=0
fail() { echo "HYGIENE-FAIL: $1"; EXIT=1; }

echo "== ServiceDunia hygiene audit: $ROOT =="

# 1. Forbidden legacy/backup filename patterns
if find "$ROOT" \
  \( -path "$ROOT/node_modules" -o -path "$ROOT/*/node_modules" -o -path "$ROOT/.git" -o -path "$ROOT/frontend/.next" \) -prune \
  -o -type f \( -iname "*final2*" -o -iname "old-*" -o -iname "*-old.*" -o -iname "*-old-*" -o -iname "*copy-*" -o -iname "*bak-*" \) -print | grep -q .; then
  fail "legacy/duplicate filename pattern found"
fi

# 2. No dist/coverage/build outputs tracked in git
if git -C "$ROOT" ls-files | grep -E '(^|/)(dist|coverage|\.next)/' | grep -q .; then
  git -C "$ROOT" ls-files | grep -E '(^|/)(dist|coverage|\.next)/' | head -20
  fail "build artefacts (dist/coverage/.next) must not be tracked in git"
fi

# 3. No .env secrets committed (except .env.example)
if git -C "$ROOT" ls-files | grep -E '(^|/)\.env(?:\..+)?$' | grep -v '\.env\.example$' | grep -q .; then
  git -C "$ROOT" ls-files | grep -E '(^|/)\.env(?:\..+)?$' | grep -v '\.env\.example$' | head -20
  fail "local .env files must not be committed (use .env.example)"
fi

# 4. Secret & credential scan
if ! node "$ROOT/scripts/scan-secrets.mjs"; then
  fail "secret scanning failed"
fi

# 5. Tiered line-budget and ratchet audit
if ! bash "$ROOT/scripts/check-line-budget.sh"; then
  fail "source file line budget or ratchet constraint violated"
fi

# 6. Deterministic governance & ratchet enforcement tests
if ! node --test "$ROOT/scripts/__tests__/danger-governance.test.mjs" "$ROOT/scripts/__tests__/line-budget.test.mjs"; then
  fail "governance enforcement tests failed"
fi

if [ "$EXIT" -eq 0 ]; then
  echo "hygiene: PASS"
else
  echo "hygiene: FAIL"
fi
exit "$EXIT"
