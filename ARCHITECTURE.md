# ServiceDunia — System Architecture & SSOT Blueprint

> **Baseline:** `main` at `fe30c08` | **Status:** Verified read-only audit + governance foundation (SD-01).

## 1. Repository & Runtime Topology

ServiceDunia currently operates as a two-app repository behind an Nginx reverse proxy (no root npm workspace or `packages/contracts` yet):

| Component | Path | Stack | Port | Ownership |
|---|---|---|---:|---|
| **Frontend Web & Admin** | `frontend/` | Next.js `16.1.6` (App Router), React `19.2.3`, TypeScript `5`, Tailwind CSS `v4` | `3000` | Public SEO site (`/`, `/services`, `/blog`, `/book`, `/contact`) + Client-auth Admin (`/admin/*`) |
| **Backend API** | `backend/` | Node.js, Express `4.22.1`, Mongoose `8.23.0`, Zod `4.3.6`, JWT, Multer + Cloudinary | `5000` | `/api/public/*` & `/api/admin/*` REST endpoints |
| **Reverse Proxy** | `nginx/nginx.conf` | Nginx | `80` | Routes `/api/` -> `127.0.0.1:5000`, `/` -> `127.0.0.1:3000` |
| **Governance & CI** | `scripts/`, `.github/`, `dangerfile.ts` | Bash, Python 3, Node.js, DangerJS | — | Line-budget ratchet, secret scanning, hygiene, PR & CI gates |

## 2. Backend Layer Architecture (`backend/src/`)

- **Entry & Pipeline:** `server.js` connects to MongoDB (`dbName: 'servicedunia'`) and boots `src/app.js` (`helmet` → `cors` → `express.json({ limit: '10kb' })` → `mongoSanitize` → `/api/admin`, `/api/public` → 404 → `errorHandler`).
- **Request Flow:** `Route` → `Middleware` (`protect`, `authorize`, `validate`, `upload`, `bookingLimiter`) → `Controller` (`asyncHandler`, `sendSuccess`) → `Service` → `Mongoose Model` → `MongoDB`.
- **Database Models (`backend/src/models/`):**
  - `Admin` (`admins`), `Category` (`categories`), `Service` (`services`, soft-delete `pre(/^find/)`), `Booking` (`bookings`, soft-delete `pre(/^find/)`), `Blog` (`blogs`), `About` (`abouts`), `Setting` (`settings`), `ContactLead` (`contactleads` — currently orphaned).
- **Database Rules:** Single canonical database name `servicedunia`; all runtime queries must use parameterized/whitelisted filters and preserve existing customer/business records.

## 3. Frontend Layer Architecture (`frontend/`)

- **App Router Shell:** `app/layout.tsx` fetches `getLogos()` and wraps routes in `components/layout/PublicShell.tsx` (renders `Header`, `Footer`, `WhatsAppButton`, `DiagnosisPopup`, and `LocalBusiness` JSON-LD for non-`/admin` routes).
- **Admin Shell:** `app/admin/layout.tsx` validates `localStorage` (`adminToken`, `adminUser`), provides `AuthContext` (`useAuth`), and renders the admin sidebar/topbar.
- **API Client:** `lib/api.ts` centralizes `apiFetch` and typed/untyped endpoint wrappers against `NEXT_PUBLIC_API_URL`.

## 4. Verified Baseline Findings (To Be Resolved in Dedicated PRs)

The SD-01 audit verified the following existing defects/violations in the baseline (left untouched in SD-01 per scope lock):
1. **Booking Contract Mismatch:** `book/page.tsx` and `contact/page.tsx` send `service: ""`, while `booking.validation.js` requires a 24-char ObjectId `service`.
2. **Zod v4 Error Access:** `validate.middleware.js` reads `result.error.errors` under `zod@^4.3.6` (where `.issues` is canonical).
3. **Query Injection Risk:** `service.service.js#listPublic` spreads `...query` after `{ isActive: true, isDeleted: false }`.
4. **Auth & Seed Bugs:** `seed.js` double-hashes the default admin password; `auth.service.js` and `auth.middleware.js` do not check `admin.isActive`; `JWT_EXPIRES_IN` env var is ignored.
5. **SEO & Navigation Drift:** `app/sitemap.ts` fetches `/categories`, `/services`, `/blog` instead of `/public/*` and is shadowed by `public/sitemap.xml`/`public/robots.txt`; `Footer.tsx` links non-seeded slugs; `About` has no public route/page.
6. **Orphaned/Dead Modules & Unused Deps:** `contact.*` (`controller`, `service`, `model`, `validation`), `config/db.js`, `notFound.middleware.js`, `cloudinary.util.js`, `slug.util.js`, `FloatingButtons.tsx`, and 5 unused backend npm dependencies (`compression`, `cookie-parser`, `express-validator`, `multer-storage-cloudinary`, `xss-clean`).
7. **UI Encoding & Pagination:** UTF-8 mojibake in `contact/page.tsx`, `admin/about/page.tsx`, `admin/services/page.tsx`; missing pagination in `admin/inquiries/page.tsx`.
8. **Line-Budget Baseline:** 14 verified baseline violations tracked in `scripts/line-budget-baseline.json`.

## 5. Proposed Shared-Contracts Architecture (Target — Future Phase)

> **SD-01 Scope Notice:** Documented only; **do not** prematurely migrate `frontend/` or `backend/` business logic into `packages/contracts` during SD-01.

To eliminate frontend/backend DTO, enum, and validation drift, ServiceDunia will adopt a single `packages/contracts` package consumed by both `backend` and `frontend` via npm workspaces:

```text
packages/contracts/
├── package.json
└── src/
    ├── index.ts                 # Public barrel exports
    ├── enums.ts                 # ROLES, BOOKING_STATUS, ABOUT_STATUS, SOURCES
    ├── site-config.ts           # Canonical NAP, URLs, social/WhatsApp links, hours
    ├── api-routes.ts            # Canonical /api/public/* and /api/admin/* path builders
    ├── dtos/                    # CategoryDto, ServiceDto, BookingDto, BlogDto, AboutDto, SettingDto, AdminUserDto
    ├── schemas/                 # Shared Zod schemas (booking, contact, service, category, blog, about, admin)
    └── responses.ts             # ApiSuccess<T>, ApiError, Paginated<T> envelopes & error codes
```

**Migration Rules for Future Phases:**
1. Backend `src/constants/`, `src/validations/`, and Mongoose enum definitions must import from `@servicedunia/contracts`.
2. Frontend `lib/api.ts` must import DTOs, route builders, and response envelopes from `@servicedunia/contracts` (removing duplicated `interface` definitions and `any` casts).
3. SEO metadata limits (`SEO_TITLE_MAX = 70`, `SEO_DESCRIPTION_MAX = 160`) and canonical URL builders live once in `@servicedunia/contracts`.
