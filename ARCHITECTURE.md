# ServiceDunia — Centralized Architecture, Shared Contracts & Database Governance

> **Baseline:** `main` at `fe30c08` | **Status:** Governance & architecture foundation (SD-01). No premature business-logic migration.

## 1. Repository & Runtime Topology

| Component | Path | Stack | Port | Canonical Responsibility |
|---|---|---|---:|---|
| **Frontend Web & Admin** | `frontend/` | Next.js `16.1.6`, React `19.2.3`, TS `5`, Tailwind `v4` | `3000` | Public website (`servicedunia.com`) + staff-only Admin (`/admin/*`) |
| **Backend API** | `backend/` | Node.js, Express `4.22.1`, Mongoose `8.23.0`, Zod `4.3.6`, JWT, Cloudinary | `5000` | `/api/public/*` & `/api/admin/*` REST API |
| **Reverse Proxy** | `nginx/nginx.conf` | Nginx | `80` | `/api/` -> `127.0.0.1:5000`, `/` -> `127.0.0.1:3000` |
| **Shared Contracts (Target)** | `packages/contracts/` | TypeScript + Zod (`@servicedunia/contracts`) | — | Approved SSOT contracts (target phase; not yet implemented in SD-01) |
| **Governance & CI** | `scripts/`, `.github/`, `dangerfile.ts` | Bash, Python 3, Node.js, DangerJS | — | Line-budget ratchet, hygiene, secret scan, PR & CI gates |

## 2. Centralization & SSOT Matrix (One Responsibility = One Canonical Owner)

| Architecture Layer | Authoritative Owner / Location | Mandatory Centralized Responsibility |
|---|---|---|
| **Shared Contracts, Schemas, Validations, DTOs, Types, Interfaces, Enums & Constants** | `packages/contracts` (`@servicedunia/contracts`, target); currently `backend/src/constants/` + `backend/src/validations/` | Single source for domain schemas, Zod rules, request/response DTOs, derived TS types, roles, statuses, error codes, pagination/search/filter contracts, and API endpoints |
| **API Methods & Endpoints** | `frontend/lib/api.ts` + `@servicedunia/contracts` | Canonical endpoint paths, HTTP methods, auth headers, timeouts/cancellation, response parsing, error normalization; no embedded API URLs in pages/components |
| **Routes & Middleware** | `backend/src/routes/`, `backend/src/middlewares/` | Route registration, rate limits, `protect`/`authorize` RBAC, shared Zod validation, upload filtering, centralized error handling |
| **Controllers & Backend Handlers** | `backend/src/controllers/` | Request orchestration (`asyncHandler`) and standardized `sendSuccess`/`sendError` envelopes only; zero duplicated business logic or raw DB queries |
| **Services & Repositories** | `backend/src/services/`, `backend/src/repositories/` (as needed) | Services own business rules, workflows, and calculations; repositories own Mongoose queries, filtering, pagination, sorting, aggregations, and transactions (add repository files only where warranted by KISS/YAGNI) |
| **Page Shells, UI Components & Custom Hooks** | `frontend/app/**/{page,layout}.tsx`, `frontend/components/`, `frontend/hooks/` | Page shells compose layout without business logic; shared UI components own forms, tables, dialogs, states; custom hooks own reusable fetching/state |
| **Authentication & Authorization** | `backend/src/services/auth.service.js`, `auth.middleware.js`, `frontend/app/admin/layout.tsx` | Centralized JWT/session verification and server-side RBAC (`ADMIN`, `SUPER_ADMIN`); client auth checks never substitute for server authorization |
| **Database Models, Queries & Indexes** | `backend/src/models/` | Canonical Mongoose schemas, constraints, soft-delete hooks, and governed index definitions; never expose password hashes or private internals |
| **Database Connections, Pooling & Clusters** | Single connection manager (`backend/src/config/db.js` target) | One connection lifecycle manager per backend process; validated env config, pooling, environment isolation; see §5 |
| **Business Settings, Media, Logging & SEO/Analytics** | Centralized settings/SEO/analytics modules & `image.service.js` | Single business-settings source, Cloudinary adapter (`image.service.js`), structured logging, and unified SEO/analytics modules (see `REQUIREMENTS.md`) |

## 3. Mandatory Application Data Flow

- **Frontend:** `Page Shell → Shared UI Component → Custom Hook → Centralized API Client → Shared Contracts`
- **Backend:** `API Route → Middleware → Shared Validation → Controller → Service → Repository → Database Model → Database Connection`
- **Response:** `Database → Repository → Service → Controller → Shared Response Contract → API Client → Hook → UI Component`

Use only the layers necessary for the requirement; do not add pass-through wrappers or speculative abstractions.

## 4. Approved Shared-Contracts Architecture (`packages/contracts` / `@servicedunia/contracts`)

> **SD-01 Scope Boundary:** Approved architecture blueprint only. Do **not** prematurely implement or migrate existing business logic in SD-01.

```text
packages/contracts/
├── package.json
└── src/
    ├── index.ts              # Public barrel exports
    ├── enums.ts              # ROLES, BOOKING_STATUS, ABOUT_STATUS, SOURCES
    ├── api-routes.ts         # Canonical /api/public/* and /api/admin/* paths + HTTP methods
    ├── pagination.ts         # Pagination, search, filter, and sorting query/response contracts
    ├── responses.ts          # ApiSuccess<T>, ApiError, and standardized error codes
    ├── settings.ts           # Business settings, NAP, and analytics config contracts
    ├── seo.ts                # Metadata limits (70/160), canonicals, archive & AEO/GEO contracts
    ├── schemas/              # Shared Zod schemas (auth, booking, contact, service, category, blog, about, job-sheet)
    └── dtos/                 # TS request/response DTOs derived via z.infer from schemas
```

**Mandatory Rules:**
1. Frontend and backend must consume `@servicedunia/contracts`; never redefine duplicate DTOs, types, enums, or validation rules.
2. Derive TypeScript types from canonical Zod schemas (`z.infer`) wherever applicable; server-side validation remains mandatory.
3. Verify every contract change against all consumers; breaking changes require explicit owner approval and a migration plan.
4. Keep `packages/contracts` framework-independent and runtime-compatible (no DB connections, secrets, credentials, or UI/infrastructure code).
5. Maintain one canonical shared-contracts package; do not create parallel contract packages.

## 5. Database & Cluster Governance

- **Single Connection Manager:** One canonical MongoDB connection manager per backend process owning initialization, validated URI/options, database selection, connection pooling (`maxPoolSize`), connection reuse, error handling, health/readiness reporting, and graceful shutdown (`SIGINT`/`SIGTERM`).
- **Environment & Cluster Isolation:** Separate validated environment configs for development, testing, staging, and production; least-privilege DB credentials via environment variables only.
- **Schema, Index & Migration Governance:** Canonical indexes live in Mongoose models; migrations and seed scripts must reuse the canonical connection manager, validate target DB, and preserve existing business records. Maintain documented backup, recovery, and data-retention procedures.
- **Strictly Prohibited:** Creating connections in controllers/services or per API request, duplicate connection helpers (`server.js` vs `config/db.js`), hardcoded DB names/URIs/cluster credentials, uncontrolled DB switching, or unauthorized database/cluster creation, deletion, or destructive production operations.

## 6. Verified Baseline Findings (Deferred to Dedicated Follow-Up PRs)

1. Public booking/contact contract mismatch (`service: ""` vs required ObjectId in `booking.validation.js`).
2. `validate.middleware.js` reads `result.error.errors` under `zod@^4.3.6` (`.issues` in Zod v4).
3. `service.service.js#listPublic` spreads raw `req.query` over `{ isActive: true, isDeleted: false }`.
4. `seed.js` double-hashes default password; `auth.service.js`/`auth.middleware.js` do not enforce `admin.isActive`; `JWT_EXPIRES_IN` ignored.
5. `app/sitemap.ts` fetches wrong paths and is shadowed by `public/sitemap.xml`/`public/robots.txt`; `Footer.tsx` slug drift; `About` has no public route/page.
6. Orphaned `contact.*` (`controller`, `service`, `model`, `validation`), unused `config/db.js`, `notFound.middleware.js`, `cloudinary.util.js`, `slug.util.js`, `FloatingButtons.tsx`, and 5 unused backend npm dependencies.
7. UTF-8 mojibake in `contact/page.tsx`, `admin/about/page.tsx`, `admin/services/page.tsx`; missing pagination in `admin/inquiries/page.tsx`.
8. 14 line-budget violations (`scripts/line-budget-baseline.json`) and 42 legacy frontend ESLint errors (`scripts/frontend-lint-baseline.json`).
