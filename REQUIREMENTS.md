# ServiceDunia — Business, UI/UX, Accessibility & Search Requirements

> **Domain:** `https://servicedunia.com` | **Market:** Macherla & Palnadu District, Andhra Pradesh

## 1. Core Business Requirements

1. **Public Website (`servicedunia.com`):**
   - Primary navigation menus: **Home**, **Services**, **About Us**, and **Contact Us**.
   - **WhatsApp Free Diagnosis:** Persistent WhatsApp Free Diagnosis entry points and CTAs across all public pages.
   - **Published Searchable Archives:** Services, Blogs, and Knowledge Base / troubleshooting guides must support published, searchable, search-engine-accessible archives without cluttering main navigation.
2. **Role & Workflow Boundaries:**
   - **NO customer login**, **NO customer dashboard**, and **NO public job-sheet creation**.
   - **Customer job sheets** are created and managed exclusively by authorized staff (`ADMIN` / `SUPER_ADMIN`).
   - Public visitors may submit service booking / contact enquiries only.
3. **Data Preservation:** Preserve all existing business records, categories, services, blogs, and settings; zero destructive operations.

## 2. Centralized Business Settings (SSOT)

Maintain one authoritative settings source consumed by all public pages, headers, footers, WhatsApp CTAs, JSON-LD, and Admin UI:
- Business name, website domain, physical address, opening hours, coordinates, and Google Maps link/place details.
- Contact phone numbers, WhatsApp number, Free Diagnosis prefilled message, and support email addresses.
- Brand logos, favicon, social links, business policies, SEO defaults, and analytics/tag-manager IDs.
- **Prohibited:** Hardcoding or duplicating phone numbers, addresses, hours, coordinates, or analytics IDs across components.

## 3. UI/UX & Mobile Responsiveness Standards

- **Centralized Frontend System:** Reuse canonical layouts, design tokens (typography, colors, spacing), shared UI components (forms, inputs, buttons, icons, tables, pagination, cards, modals/dialogs, notifications), custom hooks, and unified loading, empty, success, and error states.
- **Mobile-First Compatibility:** Responsive across `320px`+ mobile, tablet, and desktop with zero horizontal overflow and no duplicated business logic per breakpoint.
- **Touch & Content Integrity:** `>= 44x44px` tap targets on mobile; valid UTF-8 encoding with zero mojibake or placeholder glyphs (`??`).

## 4. Accessibility Standards (`WCAG 2.2 AA`)

- **Landmarks & Structure:** Semantic `<header>`, `<nav>`, `<main>`, `<footer>`; one `<h1>` per page with logical `h1 -> h2 -> h3` hierarchy.
- **Forms & Interactions (`WCAG 2.2 AA`):** Explicit `<label>` bindings, descriptive error announcements, full keyboard navigation, visible focus states not obscured by sticky headers/FABs (`Focus Not Obscured`), avoidance of redundant entry (`Redundant Entry`), accessible authentication flows, `Escape` dismissal for dialogs, and `>= 24x24px` minimum interactive target size (`>= 44x44px` preferred on mobile).
- **Visual & Media:** `>= 4.5:1` text contrast (`>= 3:1` large text/UI components) and meaningful `alt` text on all content images.

## 5. Centralized SEO, AEO, GEO & Search/Analytics Integrations

Maintain one centralized optimization and tracking architecture (zero duplicate sitemaps, conflicting metadata generators, duplicate tracking scripts, or hardcoded tracking IDs):

- **Technical SEO:** Dynamic `sitemap.xml` backed by live published `/api/public/*` records (no static `public/sitemap*.xml` shadowing), `robots.txt` disallowing `/admin/` and `/api/`, canonical URLs, unique titles (`<= 70` chars) and meta descriptions (`<= 160` chars), Open Graph metadata, breadcrumbs, internal linking, clean slugs/redirects, image metadata, and author/publication metadata.
- **AEO & GEO:** Structured FAQ blocks (`faqItems`) with direct answers and `FAQPage` JSON-LD; entity-rich, verifiable service/pricing/warranty content with `Service`, `Article`, and `BreadcrumbList` structured data.
- **Local SEO:** Consistent NAP across `LocalBusiness` JSON-LD, UI, and local citations across Macherla & Palnadu.
- **Centralized Integrations:**
  - **Google Search Console** & **Bing Webmaster Tools** (domain verification + sitemap submission/indexing monitoring).
  - **Google Tag Manager (GTM)** as single public-route tag orchestrator (never loaded on `/admin/*`).
  - **Google Analytics 4 (GA4)** via GTM tracking `whatsapp_diagnosis_click`, `phone_call_click`, `booking_submit`, `contact_submit`, `archive_search`, and approved conversions with non-PII payloads.
  - **Google Business Profile** & **Google Maps** alignment with canonical business settings.
