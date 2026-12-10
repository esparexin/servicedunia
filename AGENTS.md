# ServiceDunia — Agent Governance & Engineering Rules

> **Baseline:** `esparexin/servicedunia` — `main` at `fe30c08`
> **Workflow Rule:** `One Task = One Branch = One PR`. Conventional Commits required. Never mix governance, refactoring, and business-logic changes in the same PR.

## 1. Hierarchy of Truth & Canonical Ownership

1. Explicit owner approval and approved PR scope.
2. [REQUIREMENTS.md](REQUIREMENTS.md) — Canonical business rules, centralized business settings, UI/UX, `WCAG 2.2 AA` accessibility, SEO/AEO/GEO, and analytics/search integrations.
3. [ARCHITECTURE.md](ARCHITECTURE.md) — Canonical centralization matrix, `packages/contracts` (`@servicedunia/contracts`) architecture, data flow, and database/cluster governance.
4. Existing verified source code and schemas in `backend/src/` and `frontend/`.

Do not duplicate instructions across documents; reference the canonical owner directly.

## 2. Permanent Implementation Priority (Audit-Before-Implementation)

Follow strictly: **Audit → Reuse → Configure → Extend → Refactor → Create only when necessary.**

Before implementing any change:
1. Understand existing behavior and read `AGENTS.md`, `ARCHITECTURE.md`, and `REQUIREMENTS.md`.
2. Identify applicable skills (`modern-web-guidance`, `a11y-debugging`, `schema-markup`, `technical-seo-audit`, `chrome-devtools`).
3. Audit existing APIs, routes, hooks, components, controllers, services, repositories, schemas, validations, contracts, DTOs, and database modules.
4. Identify canonical owners and any duplicate, hardcoded, dead, or orphaned code.
5. Fulfill by reuse/configuration/extension before creating new abstractions; verify all affected consumers and regression risks.

If existing architecture cannot support a requirement, stop, document the limitation with evidence, and obtain owner approval before proceeding.

## 3. Zero Unnecessary Code & SSOT Policy

- **Strictly Prohibited:** Hardcoded business values, dummy/placeholder production code, alien code, zombie/dead/unreachable code, superseded legacy backups, orphaned unmounted modules, culprit/defective code, duplicate logic/contracts/validations/API methods/DB connections, unused npm dependencies, and unnecessary abstractions.
- **Consumer Verification:** Before removing any existing code, verify its consumers, dependencies, runtime behavior, and business purpose.
- **No Unapproved Scope:** Never modify business logic, API contracts, database records, clusters, or UI designs without explicit approval for the current PR.
- **CMS Publication Gate:** Only `SUPER_ADMIN` may publish, archive, or unpublish CMS entities (`Category`, `Service`, `Blog`, `About`) or modify already-published records. All newly created CMS content defaults to `DRAFT`.
- **UI/UX Purity:** Keep interfaces clean, functional, and logo-aligned without decorative emojis, redundant pills/shadows, duplicated CTAs, or search bars inside navigation menus.
- **No Secret Leakage:** Never commit `.env`, `.env.local`, credentials, API keys, or private keys (`scripts/scan-secrets.mjs`).

## 4. Mandatory Line Budgets & Zero-Baseline Permanent Lock

All maintained source files must satisfy strict tiered line limits enforced by `scripts/check-line-budget.sh` (stricter limit applies):

| Tier | Scope | Max Lines |
|---|---|---:|
| `page_shell` | `frontend/app/**/page.tsx`, `frontend/app/**/layout.tsx`, `frontend/components/layout/*.tsx` | 100 |
| `custom_hook` | `frontend/**/use[A-Z]*.{ts,tsx}`, `frontend/hooks/**/*.{ts,tsx}` | 150 |
| `ui_component` | `frontend/components/**/*.tsx`, non-shell `frontend/app/**/*.tsx` | 150 |
| `backend_handler` | `backend/src/{routes,controllers,handlers}/**/*.js` | 200 |
| `other_source` | Global source-file maximum (`.ts`, `.tsx`, `.js`, `.jsx`, `.mjs`, `.cjs`, `.css`) | 250 |

**Ratchet & Lock Rules (Permanent Zero-Baseline Lock):**
- `scripts/line-budget-baseline.json` is permanently locked at `{}` (0 exceptions across all 5 tiers).
- CI (`scripts/check-line-budget.sh`) fails if `scripts/line-budget-baseline.json` is missing, malformed, contains any entry, or if any maintained source file exceeds its tier limit.
- Do not bypass limits via artificial file splitting, code compression, renaming, or exclusions.
- DangerJS (`dangerfile.ts`) blocks any PR deleting, corrupting, or adding entries to `scripts/line-budget-baseline.json` or `scripts/frontend-lint-baseline.json`.

## 5. Mandatory Verification, CI & PR Governance

Run and report actual outputs before committing or requesting review (never claim unverified passes):
1. `npm run line-budget` (`bash scripts/check-line-budget.sh`)
2. `npm run hygiene` (`bash scripts/hygiene-audit.sh` — secret scan, line-budget ratchet, governance tests)
3. `npm run lint` (frontend ESLint ratchet + backend ESLint)
4. `npm run type-check` (frontend + backend `tsc --noEmit`)
5. `npm run test` (governance + backend + frontend suites)
6. `npm run build` (`frontend` production Next.js build)

Complete every section of `.github/PULL_REQUEST_TEMPLATE.md`. `DangerJS Governance` and `CI Quality Gates` must pass before merge.
