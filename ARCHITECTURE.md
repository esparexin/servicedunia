# ServiceDunia — Centralized Architecture, Shared Contracts & Database Governance

> **Workflow:** `One Task = One Branch = One PR` | **Canonical Contracts:** `packages/contracts` (`@servicedunia/contracts`)

## 1. Repository & Runtime Topology

| Component | Path | Stack | Canonical Responsibility |
|---|---|---|---|
| **Frontend Web, Admin, Desk & Customer Job Sheet** | `frontend/` | Next.js 16, React 19, TS 5, Tailwind v4 | Public website (`www.servicedunia.com`), Staff Admin (`/admin/*`), isolated Service Desk (`desk.servicedunia.com` → `/desk/*`), isolated Customer Job Sheet (`/jobsheet/[token]`) |
| **Backend API** | `backend/` | Node.js, Express 4, Mongoose 8, Zod 4, JWT, Cloudinary | `/api/public/*` & `/api/admin/*` REST API + MSG91 HTTP v5 transactional email integration |
| **Reverse Proxy** | `nginx/nginx.conf` | Nginx | Routes `/api/` and `/` for `www.servicedunia.com` and `desk.servicedunia.com`; zero Cloudflare dependency |
| **Shared Contracts** | `packages/contracts/` | TypeScript + Zod (`@servicedunia/contracts`) | SSOT schemas, Zod rules, enums, endpoints, DTOs, business & analytics helpers |
| **Governance & CI** | `scripts/`, `.github/`, `dangerfile.ts` | Bash, Node.js, DangerJS | Permanent Zero-Baseline Lock (`100/150/150/200/250`), secret scan, lint, type-check, tests, build |

## 2. Centralization & SSOT Matrix

| Architecture Layer | Authoritative Owner | Centralized Responsibility |
|---|---|---|
| **Contracts, Enums, DTOs & Schemas** | `packages/contracts/src/` | Enums, API endpoints, Zod schemas (`z.infer`), sequential prefixes (`JS`, `BILL`, `RCPT`), non-GST billing, payment, warranty & blog-tag DTOs |
| **API Clients** | `frontend/lib/{api,operations-api}.ts` | Typed fetch wrappers, auth headers, response/error normalization |
| **Routes, Controllers & Services** | `backend/src/{routes,controllers,services}/` | Rate limiting, RBAC (`protect`, `authorize`), Zod validation, atomic transitions, sequential counters (`sequence.service.js`), billing/ledger (`billing.service.js`), Desk config & brand registry (`deskConfig.service.js`), business coverage & settings (`setting.service.js`), MSG91 dispatcher (`notification.service.js`) |
| **UI Primitives & Hooks** | `frontend/{components/ui,hooks}/` | Reusable buttons, inputs, tables, dialogs, banners, print documents, resource, desk-config & mutation hooks |
| **Database Models & Connection** | `backend/src/{config/db.js,models/}` | Single Mongoose connection pool per process; `Sequence`, `Customer`, `Device`, `DeviceBrand` (with `modelFamilies`), `DeskConfig` (with `commonProblemPresets`), `JobSheet`, `PaymentTransaction`, `RepairApprovalRequest`, `NotificationLog`, `Blog` (with `tags`), `Service` (with brand/device compatibility refs), `Category`, `About`, `Setting` (with `serviceAreas`), `Admin`, preserved `Booking` |
| **SEO & Analytics** | `frontend/lib/{seo,analytics}.ts` | Metadata, JSON-LD, sitemap/robots, consent-safe GTM/GA4 (excluded from `/admin/*`, `/desk/*` & `/jobsheet/*`) |

## 3. Application Data Flow

- **Frontend:** `Page Shell → Shared UI Component → Custom Hook → Centralized API Client → @servicedunia/contracts`
- **Backend:** `API Route → Middleware → Shared Zod Validation → Controller → Service → Model → Single DB Connection`

## 4. Database, Financial & Security Invariants

1. **Sequential Numbering (`Sequence`):** Independent atomic `$inc` counters for `JS-XXXX`, `BILL-XXXX`, `RCPT-XXXX` (expandable beyond 4 digits, never `count + 1`, never reset or reused).
2. **Append-Only Financial Ledger (`PaymentTransaction`):** Original payments/credits/reversals/refunds are never deleted; reversals and credit refunds require `SUPER_ADMIN`. Delivery/closure is blocked when `balanceDue > 0`.
3. **Confidential Projection Separation:** `JobSheet.staffNotes`, `JobSheet.internalNotes`, `JobSheet.expenses`, and hashed tokens (`tokenHash`, `approveTokenHash`, `rejectTokenHash`, `viewTokenHash`) are omitted from all public routes, customer documents, and emails.
4. **CMS Publication & Visibility Governance (SSOT):** `Category`, `Service`, `Blog` (`CONTENT_STATUS`: `DRAFT | PUBLISHED | ARCHIVED`), and `About` (`ABOUT_STATUS`: `DRAFT | PUBLISHED`) share one authoritative `status` field defaulting to `DRAFT` without conflicting mutable publication booleans. Navigation visibility (`navVisible`, default `true`) is controlled independently by `SUPER_ADMIN` and filters navigation menus only — published hidden items remain accessible via direct URLs, public content APIs, contextual links, and `sitemap.xml`. Centralized server-side guard (`publication.guard.js`) and `authorize(ROLES.SUPER_ADMIN)` restrict publishing, unpublishing, archiving, visibility changes, and edits to live content strictly to `SUPER_ADMIN`, while public queries enforce `status === PUBLISHED` on both child services and parent categories.
5. **Database Lifecycle & Safe Initialization:** Single connection manager (`db.js`), validated `MONGODB_URI`, graceful shutdown, non-destructive schema evolution preserving existing collections, and idempotent `DRAFT`-only catalogue initialization via `backend/src/scripts/seedLaunchCatalogue.js` (`deleteMany` prohibited in catalogue seed workflows).
