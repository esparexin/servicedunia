# ServiceDunia — Business, UI/UX, Accessibility & Search Requirements

> **Domain:** `https://servicedunia.com` | **Market:** Macherla & Palnadu District, Andhra Pradesh

## 1. Core Business Requirements

1. **Public Website (`servicedunia.com`):**
   - Primary navigation menus: **Home**, **Services**, **Blogs**, **About Us**, and **Contact Us**.
   - **WhatsApp Free Diagnosis:** Persistent WhatsApp Free Diagnosis entry points and CTAs across all public pages.
   - **Published Searchable Archives:** Services, Blogs, and Knowledge Base / troubleshooting guides support published, searchable, tagged (`tags`), search-engine-accessible archives without cluttering navigation.
2. **Role & Workflow Boundaries:**
   - **NO customer login**, **NO customer dashboard**, and **NO public job-sheet creation**.
   - **Customer Job Sheets (`/jobsheet/[secure-token]`):** Created exclusively by staff (`ADMIN` / `SUPER_ADMIN`). Customers view status, diagnosis, estimate, billing/payment summary, warranty, and confirm approval/rejection via single-use email action links (`72h` validity, explicit `POST` confirmation, no Email OTP/SMS/DLT). Customer Job Sheet links remain active throughout repair and expire `90 days` after closure.
   - **Operational & Financial Rules:**
     - Sequential backend numbering: `JS-0001`, `BILL-0001`, `RCPT-0001` (independent atomic sequences, never reused or reset).
     - Free diagnosis and no charge when repair is not performed.
     - Job-specific spare-parts purchase expenses remain private to staff; no separate inventory/stock module.
     - **Non-GST billing** (no GST collected, subject to legal eligibility); **Cash and UPI** payments only; advance/partial/full payments; overpayments recorded as refundable customer credit; `SUPER_ADMIN`-authorized audited reversals/refunds (original transactions never deleted).
     - **Device delivery blocked until outstanding balance is zero.** Optional repair-specific warranty; warranty repeat repairs use a new linked Job Sheet.
3. **Data Preservation:** Preserve all existing business records, historical `Booking` records, categories, services, blogs, and settings; zero destructive operations.

## 2. Centralized Business Settings (SSOT)

Maintain one authoritative settings source consumed by public pages, headers, footers, WhatsApp CTAs, JSON-LD, transactional emails, printed documents, and Admin UI:
- Business name, website domain, physical address, opening hours, coordinates, Google Maps link/embed, Google Business Profile link.
- Contact phone numbers, WhatsApp number, Free Diagnosis prefilled message, and support email addresses.
- Brand logos, favicon, SEO defaults, blog tags, and analytics/verification IDs (no Cloudflare dependency).

## 3. UI/UX, Mobile & Accessibility (`WCAG 2.2 AA`)

- Shared UI primitives, design tokens, custom hooks, semantic `<header>`, `<nav>`, `<main>`, `<footer>`, native `<dialog>` confirmations, `@media print` receipts/bills, responsive `@container` tables, `>= 44x44px` mobile touch targets, verified across Desktop, Tablet, and iPhone 13 Mini (`375x812`).
- Confidential `/jobsheet/*` routes exclude public chrome, analytics/tracking, caching (`no-store`), `Referrer-Policy: no-referrer`, and indexing (`noindex, nofollow`).

## 4. Centralized SEO, AEO, GEO & Search/Analytics Integrations

- Dynamic `sitemap.xml` backed by `/api/public/*`, `robots.txt` disallowing `/admin/`, `/api/`, `/jobsheet/`, canonical URLs, `70/160` metadata limits, `LocalBusiness`, `Service`, tagged `Article`, `BreadcrumbList`, and `FAQPage` JSON-LD.
- Single public-route GTM / GA4 script orchestrator + Google Search Console & Bing Webmaster verification metadata; zero PII in analytics.
