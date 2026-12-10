#!/usr/bin/env bash
# Deterministic tiered line-budget & ratchet audit for maintained source files.
# Tiers:
#   - page_shell:      100 lines (frontend/app/**/{page,layout}.tsx, frontend/components/layout/*.tsx)
#   - custom_hook:     150 lines (frontend/**/use[A-Z]*.{ts,tsx}, frontend/hooks/**/*.{ts,tsx}, non-test)
#   - ui_component:    150 lines (frontend/components/**/*.tsx, non-special frontend/app/**/*.tsx, non-test)
#   - backend_handler: 200 lines (backend/src/{routes,controllers,handlers}/**/*.js, non-test)
#   - other_source:    250 lines (all remaining maintained source files)
# Ratchet: scripts/line-budget-baseline.json holds temporary grandfathered counts during remediation.
#          Once empty ({}), permanent Zero-Baseline Lock applies across all tiers.

set -euo pipefail
DEFAULT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ROOT="${LINE_BUDGET_ROOT:-$DEFAULT_ROOT}"
BASELINE_FILE="$ROOT/scripts/line-budget-baseline.json"

python3 - "$ROOT" "$BASELINE_FILE" <<'EOF'
import json
import os
import re
import sys

root = sys.argv[1]
baseline_path = sys.argv[2]

TIERS = {
    "page_shell": 100,
    "custom_hook": 150,
    "ui_component": 150,
    "backend_handler": 200,
    "other_source": 250,
}

IGNORED_DIRS = {"node_modules", ".next", "dist", "build", "coverage", ".git", ".turbo", "public", "uploads"}
SOURCE_EXTS = (".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".css")
TEST_SUFFIXES = (".test.ts", ".test.tsx", ".test.js", ".test.mjs", ".test.cjs", ".spec.ts", ".spec.tsx")
ROUTE_SPECIALS = {"page.tsx", "layout.tsx", "error.tsx", "global-error.tsx", "loading.tsx", "not-found.tsx"}


def is_test_file(rel_posix: str, filename: str) -> bool:
    return "/__tests__/" in f"/{rel_posix}" or filename.endswith(TEST_SUFFIXES)


def classify_file(rel_path: str) -> tuple[str, int]:
    rel_posix = rel_path.replace("\\", "/")
    filename = os.path.basename(rel_posix)

    if is_test_file(rel_posix, filename):
        return "other_source", TIERS["other_source"]

    if rel_posix.startswith("frontend/"):
        if (
            (rel_posix.startswith("frontend/app/") and filename in ("page.tsx", "layout.tsx"))
            or rel_posix.startswith("frontend/components/layout/")
        ):
            return "page_shell", TIERS["page_shell"]
        if re.match(r"^use[A-Z].*\.(ts|tsx)$", filename) or rel_posix.startswith("frontend/hooks/"):
            return "custom_hook", TIERS["custom_hook"]
        if filename.endswith(".tsx") and (
            rel_posix.startswith("frontend/components/")
            or (rel_posix.startswith("frontend/app/") and filename not in ROUTE_SPECIALS)
        ):
            return "ui_component", TIERS["ui_component"]
        return "other_source", TIERS["other_source"]

    if rel_posix.startswith("backend/src/"):
        if (
            rel_posix.startswith(("backend/src/routes/", "backend/src/controllers/", "backend/src/handlers/"))
            or filename.endswith((".handler.js", ".controller.js", ".routes.js", ".handler.ts", ".controller.ts", ".routes.ts"))
        ):
            return "backend_handler", TIERS["backend_handler"]
        return "other_source", TIERS["other_source"]

    return "other_source", TIERS["other_source"]


baseline: dict[str, int] = {}
if os.path.exists(baseline_path):
    with open(baseline_path, "r", encoding="utf-8") as f:
        loaded = json.load(f)
    if not isinstance(loaded, dict):
        print(f"[FAIL] {baseline_path} must be a JSON object mapping relative paths to line counts.")
        sys.exit(1)
    baseline = loaded

seen_files: dict[str, tuple[str, int, int]] = {}

for entry in sorted(os.listdir(root)):
    full = os.path.join(root, entry)
    if os.path.isfile(full) and entry.endswith(SOURCE_EXTS) and not entry.endswith(".d.ts"):
        with open(full, "r", encoding="utf-8", errors="ignore") as fp:
            lines = sum(1 for _ in fp)
        seen_files[entry] = ("other_source", TIERS["other_source"], lines)

for top_dir in ("frontend", "backend", "packages", "scripts"):
    s_dir = os.path.join(root, top_dir)
    if not os.path.exists(s_dir):
        continue
    for dirpath, dirnames, filenames in os.walk(s_dir):
        dirnames[:] = sorted(d for d in dirnames if d not in IGNORED_DIRS)
        for fn in sorted(filenames):
            if fn.endswith(".d.ts") or not fn.endswith(SOURCE_EXTS):
                continue
            full_path = os.path.join(dirpath, fn)
            rel_path = os.path.relpath(full_path, root).replace("\\", "/")
            with open(full_path, "r", encoding="utf-8", errors="ignore") as fp:
                lines = sum(1 for _ in fp)
            category, limit = classify_file(rel_path)
            seen_files[rel_path] = (category, limit, lines)

exit_code = 0
new_violations = []
grew_violations = []
stale_entries = []
invalid_entries = []
grandfathered = {cat: 0 for cat in TIERS}
reduced_notes = []

for rel_path, allowed in sorted(baseline.items()):
    if not isinstance(allowed, int) or allowed <= 0:
        invalid_entries.append((rel_path, allowed, "baseline value must be a positive integer"))
        exit_code = 1
        continue
    if rel_path not in seen_files:
        stale_entries.append((rel_path, allowed, "file does not exist or is excluded"))
        exit_code = 1
        continue
    category, limit, actual = seen_files[rel_path]
    if actual <= limit:
        stale_entries.append((rel_path, allowed, f"already <= tier limit ({actual} <= {limit}); remove from baseline"))
        exit_code = 1

for rel_path, (category, limit, actual) in sorted(seen_files.items()):
    if actual > limit:
        if rel_path in baseline:
            allowed = baseline[rel_path]
            if isinstance(allowed, int) and actual > allowed:
                grew_violations.append((category, rel_path, actual, allowed, limit))
                exit_code = 1
            else:
                grandfathered[category] += 1
                if isinstance(allowed, int) and actual < allowed:
                    reduced_notes.append((rel_path, allowed, actual, limit))
        else:
            new_violations.append((category, rel_path, actual, limit))
            exit_code = 1

print("=== TIERED LINE BUDGET AUDIT (100/150/150/200/250) ===")
for cat, lim in TIERS.items():
    print(f"  - {cat:<16} limit={lim:3d} | baselined={grandfathered[cat]}")
print(f"  Total scanned: {len(seen_files)} | Total baselined: {sum(grandfathered.values())}")

if invalid_entries:
    print(f"\n[FAIL] {len(invalid_entries)} invalid baseline entry/entries:")
    for rel_path, val, reason in invalid_entries:
        print(f"  - {rel_path}: {val} ({reason})")

if stale_entries:
    print(f"\n[FAIL] {len(stale_entries)} stale/graduated baseline entry/entries (remove to ratchet down):")
    for rel_path, val, reason in stale_entries:
        print(f"  - {rel_path}: {val} ({reason})")

if grew_violations:
    print(f"\n[FAIL] {len(grew_violations)} baselined file(s) grew above their recorded line budget:")
    for cat, rel_path, actual, allowed, limit in grew_violations:
        print(f"  - [{cat}] {rel_path}: {actual} > {allowed} baseline (target <= {limit})")

if new_violations:
    print(f"\n[FAIL] {len(new_violations)} unbaselined file(s) exceed tier limit:")
    for cat, rel_path, actual, limit in new_violations:
        print(f"  - [{cat}] {rel_path}: {actual} > {limit}")

if reduced_notes:
    print(f"\n[INFO] {len(reduced_notes)} baselined file(s) shrank; update baseline lower.")

if exit_code == 0:
    if len(baseline) == 0:
        print("\n[PASS] Permanent Zero-Baseline Lock: 0 exceptions across all 5 tiers.")
    else:
        print(f"\n[PASS] Tiered ratchet holds: 0 new violations, 0 regressions, {len(baseline)} grandfathered entries.")

sys.exit(exit_code)
EOF
