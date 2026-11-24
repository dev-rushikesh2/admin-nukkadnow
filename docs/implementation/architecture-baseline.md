# NukkadNow Admin Console — Architecture Baseline & System Blueprint

**Document Version:** 1.0.0  
**Status:** Approved & Grounded in Production Repository  
**Classification:** Enterprise Internal Architecture Reference  
**Authors:** Senior Cross-Functional Engineering Team (Principal Architect, Angular Engineer, NestJS/API Engineer, Security Engineer, Database Engineer, QA Automation, Release Engineer)  
**Date:** November 2026

---

## 1. Executive Summary & Purpose

The `nukkadnow-admin` platform is the mission-critical, Zero-Trust administrative control plane and command center for NukkadNow's multi-city hyper-local quick-commerce operations. It orchestrates real-time logistics, merchant onboarding, regulatory KYC compliance, customer support, catalogue moderation, financial reconciliation, and platform governance across municipal jurisdictions (Nagpur pilot, Akola, Amravati, Pune).

This document establishes the authoritative technical baseline, architectural principles, frontend-backend contracts, security boundaries, and engineering standards for the complete visual and operational modernization of `nukkadnow-admin`.

---

## 2. Technology Stack & Workspace Baseline

### 2.1 Frontend Architecture (`nukkadnow-admin`)
- **Framework:** Angular 18.2.14 (Standalone Components, Signals, modern control flow `@if`, `@for`, `@switch`).
- **Language / Typing:** TypeScript 5.5.4 (Strict type checking, `noImplicitAny: true`, strict null checks).
- **Package Manager:** `pnpm` 9.x with strict lockfile integrity (`pnpm-lock.yaml`).
- **Reactive State Management:**
  - Angular Signals (`signal()`, `computed()`) for local component and feature state.
  - RxJS 7.8.2 for asynchronous data streams, HTTP orchestration, and real-time push events.
  - Change Detection: Explicit `ChangeDetectionStrategy.OnPush` across 100% of feature and layout components.
- **Component & Module Structure:**
  - Standalone component architecture (no legacy `NgModule` anti-patterns).
  - Feature modularity following DDD (Domain-Driven Design):
    - `core/`: Auth, session lifecycle, step-up MFA, audit logging, HTTP interceptors, permissions, realtime telemetry, theme.
    - `layout/`: Admin shell, responsive collapsible dark navy sidebar, white topbar, global search palette (`Ctrl+K`).
    - `features/`: 26 isolated business domain features (overview, platform-users, roles-permissions, audit-logs, merchants, merchant-verification, localities, customers, orders, inventory, payments, subscriptions, etc.).
    - `shared/`: Enterprise reusable UI primitives, security directives (`adminSensitiveAction`), format pipes (`inrCurrency`, `piiMask`, `relativeTime`), validators.
    - `libs/`: Monorepo shared packages (`@nukkadnow/admin-api-client`, `@nukkadnow/admin-access-control`, `@nukkadnow/admin-ui`, `@nukkadnow/admin-data-table`, `@nukkadnow/admin-testing`).

### 2.2 Backend Architecture (`nukkadnow-backend`)
- **Framework:** NestJS 10.x running on Node.js 20+ LTS with Fastify/Express HTTP adapters.
- **Gateway & BFF:** Dedicated API Gateway Admin BFF (`apps/api-gateway/src/bff/admin/admin.controller.ts`) aggregating backend microservices:
  - `identity-service`: Admin RBAC, operator authentication, MFA challenges, session refresh, audit trail.
  - `merchant-service`: Partner onboarding, KYC compliance verification, outlet profiles, operating hours, capacity overrides.
  - `order-service`: Live order lifecycle, state machine, dispatch tracking, force cancellation, delivery SLA.
  - `catalog-service`: Category taxonomy, brand/variant management, inventory threshold monitoring, pricing slabs.
  - `payment-service`: Payment intents, webhook replay, dual-signature refunds, payout ledger, GST invoice summaries.
  - `support-service`: Customer/merchant dispute tickets, SLA escalation timers, conversational history.
  - `geo-service`: State/district/city boundaries, municipal localities, geofence polygons, GeoJSON ingestion.

---

## 3. Strict Production Quality Mandates

To satisfy enterprise standards and prevent simulated or misleading administrative experiences, the following quality rules are strictly enforced:

1. **Zero Hardcoded Mock Data:** No hardcoded business records, fake metrics, artificial graphs, simulated orders, placeholder merchants, or dummy customer accounts in any production UI path.
2. **Explicit Data Fetching:** All visual tables, KPI counters, charts, drawers, and form values must originate from backend REST endpoints (`/api/v1/admin/*`).
3. **Explicit State Representation:** Every component must implement explicit visual states:
   - `IsLoading` (skeleton loaders / spinners).
   - `HasError` (explicit alert with human-readable error, error code, and `Retry` button).
   - `IsEmpty` (explicit empty state explaining that no records match criteria, with action button to clear filters).
   - `Success` (rendered data table or cards).
4. **No Pretend Wiring:** Every button, filter, tab, toggle, export, and modal action must execute real backend calls or display an explicit `Blocked: API Pending` notice with documented contract references.
5. **Municipal Scope Isolation:** Geographic filtering (e.g., Nagpur vs. Akola vs. Pune) must be enforced at the API layer and reflected accurately in UI views.

---

## 4. Design System & Theme Baseline

The visual redesign follows the high-density, authoritative enterprise SaaS design captured in the 35 reference UI screenshots:

### 4.1 Color System & Tokens
- **Sidebar Canvas:** Deep Obsidian Navy (`#0B0F19` / `#0F172A`) providing high-contrast visual anchoring.
- **Sidebar Active Item:** Radiant NukkadNow Orange (`#EA580C` / `#F97316`) with white typography and rounded indicator pills.
- **Canvas Background:** Clean Soft Slate (`#F8FAFC`) with subtle contrast for cards.
- **Card Surfaces:** Pure Crisp White (`#FFFFFF`) with 1px border (`#E2E8F0`) and soft ambient elevation (`box-shadow: 0 1px 3px rgba(0,0,0,0.06)`).
- **Primary Action Accent:** NukkadNow Orange (`#EA580C`) and Deep Royal Blue (`#2563eb`) for secondary interactions.
- **Semantic Accents:**
  - Emerald Green (`#16a34a` / `#10b981`): Success, verified status, active toggle, positive MoM trends.
  - Amber / Warning (`#d97706` / `#f59e0b`): Pending review, SLA warning, low stock alert.
  - Crimson / Danger (`#dc2626` / `#ef4444`): High priority ticket, KYC rejection, suspended merchant, critical outage.
  - Purple / Indigo (`#7c3aed` / `#6366f1`): Customer metrics, analytics, loyalty points, VIP cohorts.

### 4.2 Layout Geometry
- **Sidebar Width:** Expanded: `260px`, Collapsed: `72px`.
- **Topbar Height:** `64px`, sticky at top, border-bottom: `1px solid #E2E8F0`.
- **Content Viewport:** Scrollable padding `24px` with max-width container `1600px` for dense data density.
- **Data Tables:** Dense row height (`48px`), uppercase header typography (`11px` bold `#64748B`), hover row highlight (`#F1F5F9`).

---

## 5. Security & Governance Architecture

1. **Deny-by-Default RBAC:** 5 distinct administrative roles:
   - `ROOT_ADMIN`: Global scope, system-critical flags, database administration, role creation.
   - `SUPER_ADMIN`: Cross-city operations, staff onboarding, merchant approvals, high-value refunds.
   - `CITY_OPERATIONS_MANAGER`: Scoped to assigned municipal territory (e.g. Nagpur), dispatch routing, outlet throttle.
   - `VERIFICATION_STAFF`: Scoped to KYC review queue, document inspection, FSSAI/GST validation.
   - `SUPPORT_STAFF`: Scoped to customer/merchant tickets, order timeline lookup with mandatory PII masking.
2. **Session Storage Security:** Tokens (`accessToken`, `refreshToken`) stored strictly in memory and `sessionStorage`, cleared immediately upon tab close, logout, or session expiry.
3. **Inactivity Auto-Lock:** Mandatory 15-minute inactivity tracker with a 60-second warning countdown modal.
4. **Step-Up MFA for Destructive Actions:** Step-up TOTP verification required before executing sensitive operations (merchant suspension, forced order cancellation, high-value refund, permission changes).
5. **Mandatory Audit Logging:** Every mutating administrative action requires an audit reason code and records operator ID, timestamp, IP, client user-agent, before/after diffs, and geographic scope.

---

## 6. Target Architecture Evolution

```
+-----------------------------------------------------------------------------------+
|                            NukkadNow Admin Console                                |
|  (Angular 18 Standalone - Dark Navy Sidebar + Crisp Light Canvas + Orange Accent)  |
+-----------------------------------------------------------------------------------+
                                         |
                                (REST + WebSockets)
                                         v
+-----------------------------------------------------------------------------------+
|                        API Gateway & Admin BFF (NestJS)                           |
|       (/api/v1/admin/* - RBAC Guard, GeoScope Filter, Audit Reason Interceptor)   |
+-----------------------------------------------------------------------------------+
       |               |               |               |               |
       v               v               v               v               v
 [Identity]      [Merchant]        [Order]        [Catalog]       [Payment]
  - Auth          - Onboarding      - Real-time    - Categories    - Refunds
  - RBAC Matrix   - KYC Approvals   - Dispatch     - Stock Alerts  - Payouts
  - Audit Trail   - Outlets         - Stepper      - Slabs         - Ledgers
```
