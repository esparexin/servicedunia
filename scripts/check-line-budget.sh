#!/usr/bin/env bash
# Deterministic tiered line-budget & Permanent Zero-Baseline Lock audit for maintained source files.
# Tiers:
#   - page_shell:      100 lines (frontend/app/**/{page,layout}.tsx, frontend/components/layout/*.tsx)
#   - custom_hook:     150 lines (frontend/**/use[A-Z]*.{ts,tsx}, frontend/hooks/**/*.{ts,tsx}, non-test)
#   - ui_component:    150 lines (frontend/components/**/*.tsx, non-shell frontend/app/**/*.tsx, non-test)
#   - backend_handler: 200 lines (backend/src/{routes,controllers,handlers}/**/*.{js,ts,mjs,cjs}, non-test)
#   - other_source:    250 lines (all remaining maintained source files)
# Permanent Zero-Baseline Lock: scripts/line-budget-baseline.json must exist as `{}` (0 exceptions).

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

# Only justified generated, build-output, static-asset, or third-party directories are excluded.
IGNORED_DIRS = {"node_modules", ".next", ".next-dev", "dist", "build", "coverage", ".git", ".turbo", "public", "uploads"}
GENERATED_FILES = {"next-env.d.ts"}
SOURCE_EXTS = (".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".css")
TEST_SUFFIXES = (".test.ts", ".test.tsx", ".test.js", ".test.mjs", ".test.cjs", ".spec.ts", ".spec.tsx")
HANDLER_SUFFIXES = (".handler.js", ".controller.js", ".routes.js", ".handler.ts", ".controller.ts", ".routes.ts")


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
            rel_posix.startswith("frontend/components/") or rel_posix.startswith("frontend/app/")
        ):
            return "ui_component", TIERS["ui_component"]
        return "other_source", TIERS["other_source"]

    if rel_posix.startswith("backend/src/"):
        if (
            rel_posix.startswith(("backend/src/routes/", "backend/src/controllers/", "backend/src/handlers/"))
            or filename.endswith(HANDLER_SUFFIXES)
        ):
            return "backend_handler", TIERS["backend_handler"]
        return "other_source", TIERS["other_source"]

    return "other_source", TIERS["other_source"]


if not os.path.isfile(baseline_path):
    print(f"[FAIL] Missing required Zero-Baseline Lock file: {baseline_path}")
    sys.exit(1)

try:
    with open(baseline_path, "r", encoding="utf-8") as f:
        loaded = json.load(f)
except (OSError, json.JSONDecodeError) as exc:
    print(f"[FAIL] Invalid JSON in {baseline_path}: {exc}")
    sys.exit(1)

if not isinstance(loaded, dict):
    print(f"[FAIL] {baseline_path} must be an empty JSON object ({{}}).")
    sys.exit(1)

if len(loaded) > 0:
    print(f"[FAIL] Permanent Zero-Baseline Lock violated: {baseline_path} must remain empty ({{}}), found {len(loaded)} entry/entries:")
    for key, val in sorted(loaded.items()):
        print(f"  - {key}: {val}")
    sys.exit(1)

seen_files: dict[str, tuple[str, int, int]] = {}

for dirpath, dirnames, filenames in os.walk(root):
    dirnames[:] = sorted(d for d in dirnames if d not in IGNORED_DIRS and not d.startswith("."))
    for fn in sorted(filenames):
        if fn in GENERATED_FILES or not fn.endswith(SOURCE_EXTS):
            continue
        full_path = os.path.join(dirpath, fn)
        rel_path = os.path.relpath(full_path, root).replace("\\", "/")
        with open(full_path, "r", encoding="utf-8", errors="ignore") as fp:
            lines = sum(1 for _ in fp)
        category, limit = classify_file(rel_path)
        seen_files[rel_path] = (category, limit, lines)

violations = []
for rel_path, (category, limit, actual) in sorted(seen_files.items()):
    if actual > limit:
        violations.append((category, rel_path, actual, limit))

print("=== TIERED LINE BUDGET AUDIT (100/150/150/200/250) ===")
for cat, lim in TIERS.items():
    print(f"  - {cat:<16} limit={lim:3d} | baselined=0")
print(f"  Total scanned: {len(seen_files)} | Total baselined: 0")

if violations:
    print(f"\n[FAIL] {len(violations)} maintained file(s) exceed tier limit (Zero-Baseline Lock):")
    for cat, rel_path, actual, limit in violations:
        print(f"  - [{cat}] {rel_path}: {actual} > {limit}")
    sys.exit(1)

print("\n[PASS] Permanent Zero-Baseline Lock: 0 exceptions across all 5 tiers.")
sys.exit(0)
EOF
