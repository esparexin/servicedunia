# ServiceDunia — Agent Governance & Engineering Rules

> **Baseline:** `esparexin/servicedunia` — `main` at `fe30c08`
> **Scope Rule:** One Task = One Branch = One PR. Never mix governance, refactoring, and business-logic changes in the same PR.

## 1. Mandatory Hierarchy of Truth

1. Explicit owner approval and task scope.
2. [REQUIREMENTS.md](REQUIREMENTS.md) — Business rules, UI/UX, accessibility, SEO/AEO/GEO, and analytics requirements.
3. [ARCHITECTURE.md](ARCHITECTURE.md) — Verified system architecture, boundaries, SSOT, and proposed shared-contracts blueprint.
4. Existing verified source code and schemas in `backend/src/` and `frontend/`.

## 2. Mandatory Line Budgets & Ratchet Policy

All maintained source files must satisfy strict tiered line limits enforced by `scripts/check-line-budget.sh`:

| Tier | Scope | Max Lines |
|---|---|---:|
| `page_shell` | `frontend/app/**/page.tsx`, `frontend/app/**/layout.tsx`, `frontend/components/layout/*.tsx` | 100 |
| `custom_hook` | `frontend/**/use[A-Z]*.{ts,tsx}`, `frontend/hooks/**/*.{ts,tsx}` | 150 |
| `ui_component` | `frontend/components/**/*.tsx`, non-shell `frontend/app/**/*.tsx` | 150 |
| `backend_handler` | `backend/src/routes/*.js`, `backend/src/controllers/*.js` | 200 |
| `other_source` | All other maintained `.ts`, `.tsx`, `.js`, `.jsx`, `.mjs`, `.cjs`, `.css` files | 250 |

**Ratchet Rules:**
- `scripts/line-budget-baseline.json` records the verified 14 grandfathered baseline violations only.
- **Zero new violations** are permitted in any new or existing unbaselined file.
- **Zero budget growth** is permitted in any baselined file (`actual <= baseline`).
- When a baselined file shrinks below its tier limit, remove it from `scripts/line-budget-baseline.json` immediately.
- DangerJS blocks any PR that adds entries to or increases values in `scripts/line-budget-baseline.json`.

## 3. Strict Code Hygiene (Reused from `esparexin/palnadu-dev` & `ColdStorage`)

- **Prohibited:** Hardcoded business constants duplicated across files, dummy/placeholder production code, alien code unrelated to ServiceDunia, zombie/dead/unreachable code, obsolete legacy backups, orphaned unmounted modules, duplicate utilities, or unused npm dependencies.
- **Single Source of Truth (SSOT):** Reuse existing centralized modules (`frontend/lib/api.ts`, `backend/src/constants/index.js`, `backend/src/utils/response.js`, `backend/src/services/image.service.js`) before creating new helpers.
- **No Unapproved Scope:** Never modify business logic, API contracts, database records, or UI designs unless explicitly approved for the current PR.
- **No Secret Leakage:** Never commit `.env`, `.env.local`, credentials, API keys, or private keys (`scripts/scan-secrets.mjs`).

## 4. UI/UX, Accessibility, SEO, AEO, GEO & Analytics Compliance

Every frontend PR touching public or admin UI must comply with [REQUIREMENTS.md](REQUIREMENTS.md):
- Mobile-first responsiveness (`320px`+), `>=44px` tap targets, zero horizontal overflow, valid UTF-8 characters (no mojibake).
- WCAG 2.1 AA semantic HTML, accessible form labels, keyboard navigation, and visible focus states.
- Consistent NAP, canonical URLs, JSON-LD (`LocalBusiness`, `Service`, `Article`, `FAQPage`), GTM/GA4 event discipline, and zero static-file shadowing of `app/sitemap.ts` or `app/robots.ts`.

## 5. Mandatory Pre-Commit & PR Verification

Before committing or requesting review, run and report actual outputs of:
1. `npm run line-budget` (`bash scripts/check-line-budget.sh`)
2. `npm run hygiene` (`bash scripts/hygiene-audit.sh`)
3. `npm run lint` (frontend + backend)
4. `npm run type-check` (frontend + backend)
5. `npm run test` (governance + backend + frontend tests)
6. `npm run build` (`frontend` production Next.js build)

## 6. PR & Git Governance

- Complete every section of `.github/PULL_REQUEST_TEMPLATE.md`.
- DangerJS CI (`.github/workflows/dangerjs-governance.yml`) and `CI Quality Gates` (`.github/workflows/ci.yml`) must pass before merge.
- Distinguish **Technical** (lint/type-check/build), **Functional** (flows/endpoints), and **Mocked vs Real** verification honestly in every PR.
