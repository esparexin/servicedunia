#!/usr/bin/env bash
# ServiceDunia repository hygiene audit — checks forbidden artifacts, secrets, architecture hygiene, line budgets, and governance tests.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
EXIT=0
fail() { echo "HYGIENE-FAIL: $1"; EXIT=1; }

echo "== ServiceDunia hygiene audit: $ROOT =="

# 1. Forbidden legacy/backup filename patterns (tracked or untracked non-ignored files)
BACKUP_MATCHES=""
if git -C "$ROOT" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  BACKUP_MATCHES="$(
    git -C "$ROOT" ls-files --cached --others --exclude-standard | \
      grep -iE '(^|/)(old-[^/]+|[^/]*final2[^/]*|[^/]*-old\.[^/]+|[^/]*-old-[^/]+|[^/]*copy-[^/]+|[^/]*bak-[^/]+|[^/]*-backup\.[^/]+|[^/]*\.backup\.[^/]+|[^/]+\.(bak|orig|rej|tmp|swp|swo)|[^/]+~)$' || true
  )"
else
  BACKUP_MATCHES="$(
    find "$ROOT" \
      \( -path "$ROOT/node_modules" -o -path "$ROOT/*/node_modules" -o -path "$ROOT/.git" -o -path "$ROOT/frontend/.next" -o -path "$ROOT/frontend/.next-dev" \) -prune \
      -o -type f \( -iname "*final2*" -o -iname "old-*" -o -iname "*-old.*" -o -iname "*-old-*" -o -iname "*copy-*" -o -iname "*bak-*" -o -iname "*.bak" -o -iname "*.orig" -o -iname "*.rej" -o -iname "*.tmp" -o -iname "*-backup.*" -o -iname "*.backup.*" \) -print || true
  )"
fi
if [ -n "$BACKUP_MATCHES" ]; then
  echo "$BACKUP_MATCHES" | head -20
  fail "legacy/backup filename pattern found"
fi

# 2. No dist/coverage/build outputs tracked in git
if git -C "$ROOT" ls-files | grep -E '(^|/)(dist|coverage|\.next|\.next-dev)/' | grep -q .; then
  git -C "$ROOT" ls-files | grep -E '(^|/)(dist|coverage|\.next|\.next-dev)/' | head -20
  fail "build artefacts (dist/coverage/.next/.next-dev) must not be tracked in git"
fi

# 3. No .env secrets committed (except .env.example)
if git -C "$ROOT" ls-files | grep -E '(^|/)\.env(?:\..+)?$' | grep -v '\.env\.example$' | grep -q .; then
  git -C "$ROOT" ls-files | grep -E '(^|/)\.env(?:\..+)?$' | grep -v '\.env\.example$' | head -20
  fail "local .env files must not be committed (use .env.example)"
fi

# 4. Secret & credential scan (tracked & non-ignored files only; never scans gitignored local .env)
if ! node "$ROOT/scripts/scan-secrets.mjs"; then
  fail "secret scanning failed"
fi

# 5. Architecture, shared contracts, DB SSOT, dummy data & dependency hygiene audit
if ! node "$ROOT/scripts/check-code-hygiene.mjs"; then
  fail "architecture/code hygiene audit failed"
fi

# 6. Tiered line-budget & Permanent Zero-Baseline Lock audit
if ! bash "$ROOT/scripts/check-line-budget.sh"; then
  fail "source file line budget or Zero-Baseline Lock constraint violated"
fi

# 7. Deterministic governance, hygiene & ratchet enforcement tests
if ! node --test "$ROOT/scripts/__tests__/"*.test.mjs; then
  fail "governance enforcement tests failed"
fi

if [ "$EXIT" -eq 0 ]; then
  echo "hygiene: PASS"
else
  echo "hygiene: FAIL"
fi
exit "$EXIT"
