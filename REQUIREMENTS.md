# ServiceDunia — Business & Technical Requirements

> **Domain:** `https://servicedunia.com` | **Primary Market:** Macherla & Palnadu District, Andhra Pradesh

## 1. Core Business Requirements

1. **Public Website (`servicedunia.com`):**
   - Primary navigation menus: **Home**, **Services**, **About Us**, and **Contact Us** (with access to **Blog** / **Knowledge Base** archives).
   - **WhatsApp Free Diagnosis:** Persistent WhatsApp Free Diagnosis CTA and entry points must be available across all public pages.
   - **Published Searchable Archives:** Services, Blogs, and Knowledge Base articles must support published, searchable archive views (excluding unpublished/draft/soft-deleted items).
2. **Explicit Role & Workflow Boundaries:**
   - **NO customer login**, **NO customer dashboard**, and **NO public job-sheet creation**.
   - **Customer job sheets** are created and managed **exclusively by authorized staff** (`ADMIN` / `SUPER_ADMIN`).
   - Public visitors may submit service booking / contact inquiries only.
3. **Data & Content Preservation:**
   - Preserve all existing business records, categories, services, blogs, and settings.
   - Zero destructive database operations or unauthorized schema migrations.

## 2. Mandatory UI/UX & Mobile Responsiveness Standards

- **Mobile-First Compatibility:** Every public and admin page must render cleanly at `320px` (small mobile), `768px` (tablet), and `1280px+` (desktop) with zero horizontal overflow.
- **Touch & Ergonomics:** Interactive buttons/links on mobile must meet `>= 44x44px` tap-target sizing with adequate spacing.
- **Visual & Encoding Integrity:** Zero UTF-8 mojibake, broken emoji placeholders (`??`), or unstyled raw errors; consistent loading, empty, success, and error states across all data views.
- **Design System Discipline:** Centralize colors, typography, spacing, and reusable UI primitives (inputs, buttons, modals, tables, badges) instead of duplicating inline markup across pages.

## 3. Mandatory Accessibility Standards (WCAG 2.1 AA)

- **Landmarks & Headings:** One `<main>`, `<header>`, `<nav>`, and `<footer>` per public layout; exactly one `<h1>` per page with logical `h1 -> h2 -> h3` progression.
- **Forms & Controls:** Every `<input>`, `<select>`, and `<textarea>` must have an explicit `<label>` (`htmlFor`/`id` or `aria-label`); icon-only buttons require `aria-label`; error messages must be programmatically visible and high-contrast.
- **Keyboard & Media:** Full keyboard tab order, visible focus outlines (`focus-visible`), `Escape` dismissal for modals/drawers, descriptive `alt` text on all content images, and `>= 4.5:1` text contrast.

## 4. Mandatory SEO, AEO, GEO & Local SEO Standards

- **Technical SEO:**
  - Dynamic `sitemap.xml` generated from live published `/api/public/*` records (no stale static `public/sitemap*.xml` files shadowing Next.js metadata routes).
  - `robots.txt` allowing public routes while disallowing `/admin/` and `/api/`.
  - Unique `metaTitle` (`<= 70` chars), `metaDescription` (`<= 160` chars), canonical URLs, and OpenGraph tags per category, service, blog, and knowledge-base page.
- **AEO (Answer Engine Optimization):**
  - Clear question-and-answer FAQ blocks (`faqItems`) with direct, concise answers and `FAQPage` JSON-LD on service and knowledge-base pages.
- **GEO (Generative Engine Optimization):**
  - Entity-rich, verifiable service descriptions (pricing ranges, turnaround, warranty, coverage towns) backed by `Service`, `Article`, and `BreadcrumbList` structured data.
- **Local SEO (Macherla / Palnadu):**
  - Single canonical NAP (Name, Address, Phone, Hours, GeoCoordinates) shared across `LocalBusiness` JSON-LD, Header, Footer, Contact Us, and Google Business Profile.
  - Localized service & blog coverage for Macherla and surrounding Palnadu towns without keyword stuffing.

## 5. Mandatory Analytics & Search Console Standards

- **Google Search Console (GSC):** Domain/URL-prefix verification via DNS or metadata tag; submit canonical `https://servicedunia.com/sitemap.xml` and monitor indexing/Core Web Vitals.
- **Google Tag Manager (GTM):** Single GTM container loaded on public routes only (never on `/admin/*`) as the canonical orchestrator for marketing/analytics tags.
- **Google Analytics 4 (GA4):** Fired via GTM with clean, non-PII event parameters:
  - `whatsapp_diagnosis_click` (page path, source CTA)
  - `phone_call_click` (page path, placement)
  - `booking_submit` / `contact_submit` (service category, status — never customer phone/name)
  - `archive_search` (archive type, query length)
