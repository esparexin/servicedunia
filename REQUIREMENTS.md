# ServiceDunia — Business, UI/UX, Accessibility & Search Requirements

> **Domain:** `https://www.servicedunia.com` | **Market:** Macherla & Palnadu District, Andhra Pradesh

## 1. Core Business Requirements

1. **Public Website (`www.servicedunia.com`):**
   - Primary navigation menus strictly remain: **Home**, **Services**, **About Us**, and **Contact Us** (`Blogs` is hidden from primary navigation and footer without affecting direct `/blog` and `/blog/[slug]` URLs, contextual links from repair services, or `sitemap.xml` indexing; no `Archive` menu item; no search bar inside navigation menus).
   - **Initial Public Catalogue & Candidate Divisions:** Initial public launch catalogue is scoped to **Laptop Repair**, **Desktop Repair**, **MacBook Repair**, and **Data Recovery**. Additional researched divisions (Printer & scanner repair, Networking & IT support, Doorstep repair, Pickup & delivery, Spare parts, AMC, CCTV, Mobile phone repair, Laptop rentals) remain `DRAFT` candidates until owner verification and publication.
   - **Confirmed Service Coverage:** **Macherla, Palnadu, Andhra Pradesh** is the confirmed public service location in `Setting.serviceAreas`; adjacent researched Palnadu towns and Nagarjuna Sagar remain `DRAFT` candidates until verified.
   - **WhatsApp Free Diagnosis:** Persistent WhatsApp Free Diagnosis entry points and CTAs across all public pages without visual clutter.
   - **Public Content Archive, Navigation Visibility & Controlled Publishing:**
     - **Draft by default:** All newly created `Category`, `Service`, `Blog`, `About`, public `DeviceBrand` visibility, and candidate `Setting.serviceAreas` default to `DRAFT` and remain excluded from public APIs, public slugs, and `sitemap.xml`.
     - **Super Admin-only publishing & visibility:** Only `SUPER_ADMIN` may publish, archive, unpublish, toggle `navVisible`, or modify already-published content. Regular `ADMIN` accounts may only create and edit `DRAFT` records. Both a public `Service` and its parent `Category` must be `PUBLISHED`.
     - **Public Content Archive vs. CMS `ARCHIVED` & Hidden Navigation:** *Public Content Archive* refers to **PUBLISHED** repair services, FAQs, technical articles, and guides searchable and indexable on Google through existing `/services`, `/blog`, contextual links, and `sitemap.xml`. Setting `navVisible: false` suppresses links from navigation listings while preserving direct URLs, public content APIs, and search indexing. Retired (`ARCHIVED`) and `DRAFT` records remain strictly excluded from all public APIs, URLs, and `sitemap.xml`.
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

Maintain one authoritative settings source consumed by public pages, headers, footers, WhatsApp CTAs, JSON-LD, transactional emails, printed documents, Service Desk, and Admin UI:
- Business name, website domain, physical address, published `serviceAreas` (`Setting`), opening hours, coordinates, Google Maps link/embed, Google Business Profile link.
- Centralized `DeviceBrand` registry (with `modelFamilies`), `DeskConfig` (device types, fulfillment modes, payment methods, intake & `commonProblemPresets`), brand logos, favicon, SEO metadata, visible FAQ content, blog tags, and analytics/verification IDs (no Cloudflare dependency).

## 3. UI/UX, Mobile & Accessibility (`WCAG 2.2 AA`)

- Shared UI primitives, design tokens, custom hooks, semantic `<header>`, `<nav>`, `<main>`, `<footer>`, native `<dialog>` confirmations, `@media print` receipts/bills, responsive `@container` tables, `>= 44x44px` mobile touch targets, verified across Desktop, Tablet, and iPhone 13 Mini (`375x812`).
- **Human-Curated Minimalist UI:** Every visible element serves a functional purpose; zero decorative emojis/symbols, unnecessary pills/badges/shadows, duplicated CTAs, excessive scrolling, or arbitrary colors mismatched with the approved ServiceDunia logo palette. Compact mobile header (`logo` + accessible hamburger menu).
- Confidential `/jobsheet/*` routes exclude public chrome, analytics/tracking, caching (`no-store`), `Referrer-Policy: no-referrer`, and indexing (`noindex, nofollow`).

## 4. Centralized SEO, AEO, GEO & Search/Analytics Integrations

- Dynamic `sitemap.xml` backed by `/api/public/*`, `robots.txt` disallowing `/admin/`, `/api/`, `/jobsheet/`, canonical URLs, `70/160` metadata limits, `LocalBusiness`, `Service`, tagged `Article`, `BreadcrumbList`, and `FAQPage` JSON-LD.
- Single public-route GTM / GA4 script orchestrator + Google Search Console & Bing Webmaster verification metadata; zero PII in analytics.
