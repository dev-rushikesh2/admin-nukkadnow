# NukkadNow Admin Console — Module Delivery Plan & Sprint Sequence

**Document Version:** 1.0.0  
**Status:** Approved & Grounded in Production Baseline  
**Sprints:** Sprint 0 through Sprint 31  
**Authors:** Senior Cross-Functional Engineering Team  
**Date:** November 2026

---

## 1. Execution Principles & Definition of Done (DoD)

Every module delivery sprint must strictly adhere to the standardized 7-step engineering loop:

```
[Analyze] -> [Plan] -> [Implement] -> [Test] -> [Verify] -> [Report] -> [Gate]
```

### Definition of Done (DoD) per Module
1. **Visual Fidelity:** Perfectly replicates the target UI reference screenshot in `docs/admin ui design/` (dark navy sidebar, light canvas `#F8FAFC`, orange primary `#EA580C`, layout geometry, stat cards, tables, drawers).
2. **Zero Mock / Hardcoded Data:** 100% of counts, KPIs, table rows, and filters are fetched from backend endpoints (`/api/v1/admin/*`).
3. **Explicit Loading, Error & Empty States:** Skeleton loaders on initial fetch; clear error banner with `Retry` button on failure; descriptive empty state if zero records match.
4. **Interactive Controls:** All filters (city, date, status, search), pagination, sorting, status toggles, drawer openings, and action buttons execute real backend mutations or show an explicit `Blocked: API Pending` status.
5. **Security & RBAC Enforcement:** Proper permission guards (`AdminPermissions.*`) applied on routes and action buttons. Municipal geographic scope respected.
6. **Code Quality & Build:** Strict TypeScript typing (`noImplicitAny`), no `any` leaks, RxJS subscriptions cleaned up with signals or `takeUntilDestroyed()`, `ChangeDetectionStrategy.OnPush`.
7. **Verification Checks:**
   - `pnpm exec tsc --noEmit` -> PASS (0 errors)
   - `pnpm check:boundaries` -> PASS (100% compliant)
   - `pnpm check:security` -> PASS (100% compliant)
   - `pnpm build:prod` -> PASS (clean production bundle)
8. **Documentation:** Living progress log updated in `docs/implementation/progress.md`.

---

## 2. Sprint Roadmap (Sprint 0 – Sprint 31)

### Phase 1: Foundation & Governance (Sprints 0 – 4)
- **Sprint 0: Discovery, Architecture Baseline & Inventory** (Completed)
  - Full codebase inspection, baseline build/typecheck verification, image inventory of all 35 screenshots, generation of the 6 foundational planning documents.
- **Sprint 1: Platform Overview & Command Center**
  - Redesign `/overview` to match `NukkadNow Admin Dashboard Overview.png`.
  - 4 primary KPI cards (GMV, Orders, Merchants, Customers) with trends.
  - Platform Performance chart with 7d/30d/90d range controls.
  - Operational Alerts list, City Performance table, Marketplace Mix breakdown, and Recent Merchant Applications table.
  - Zero mock data; wired to `AdminEndpoints.OVERVIEW` and real backend metrics.
- **Sprint 2: Admin & Staff Management**
  - Redesign `/platform-users` to match `NukkadNow Admin Staff Dashboard.png`.
  - Implement Create User wizard (`/platform-users/create`) with live preview card matching `NukkadNow Create User Dashboard.png`.
  - Role, city, and status filtering; operator deactivation; password reset workflow.
- **Sprint 3: Roles & RBAC Matrix**
  - Redesign `/roles-permissions` to match `NukkadNow Roles & Permissions Dashboard.png`.
  - 2-column layout: Left role catalog, Right 8-column permission matrix table with Category, Read, Write, Delete, Export, and Step-Up flags.
  - Guarded role mutation with Root Admin privilege checks.
- **Sprint 4: Access Logs & Immutable Audit Trail**
  - Redesign `/audit-logs` to match `NukkadNow Access Logs Dashboard.png`.
  - 5 stat cards, 4 tabs (Activity, Login History, Security, Audit), filterable table, right slide-over JSON diff viewer.

---

### Phase 2: Territory, Geography & Serviceable Areas (Sprints 5 – 9)
- **Sprint 5: Geography & Locations**
  - Redesign `/localities` to match `NukkadNow Geography Locations Dashboard.png`.
  - Hierarchy tree (India > Maharashtra > Municipal Cities > Localities).
- **Sprint 6: Serviceable Areas Control Plane**
  - Redesign `/localities/serviceable-areas` to match `NukkadNow Serviceable Areas Dashboard.png`.
  - Serviceable status switches, delivery radius, operating hours, and surge capacity.
- **Sprint 7: City Coverage & Launch Readiness**
  - Redesign `/localities/pune-coverage` to match `NukkadNow Pune City Coverage Dashboard.png`.
  - Municipal launch readiness checklist, fleet capacity meters, gated launch city action.
- **Sprint 8: Area Mapping Control Plane**
  - Redesign `/localities/mapping` to match `Pune Area Mapping Control Plane.png`.
  - Interactive Leaflet map with GeoJSON polygons, zone layers, and geofence editor.
- **Sprint 9: Bulk Location Import**
  - Redesign `/localities/import` to match `NukkadNow Bulk Location Import Dashboard.png`.
  - 4-step wizard: upload, column mapping, duplicate preview table, commit batch history.

---

### Phase 3: Merchants & KYC Onboarding (Sprints 10 – 12)
- **Sprint 10: Merchant Directory & Management**
  - Redesign `/merchants` to match `NukkadNow Merchant Management Dashboard.png`.
  - 5 stat cards, status tabs, search & city filter, table + right detail drawer with quick actions.
- **Sprint 11: Merchant Verification & KYC Workspace**
  - Redesign `/merchant-verification` to match `NukkadNow Merchant Verification Dashboard.png` & `NukkadNow KYC Verification Dashboard.png`.
  - 2-column verification workspace: queue on left, document inspection pane on right (PAN, GSTIN, FSSAI).
- **Sprint 12: Merchant Requests & Self-Serve Admin**
  - Redesign `/merchants/requests` to match `Merchant Requests Admin Dashboard.png`.
  - Bank account changes, category expansion, outlet address modification workflow.

---

### Phase 4: Customer Lifecycle & Support (Sprints 13 – 17)
- **Sprint 13: Customer Directory & Profile Drawer**
  - Redesign `/customers` to match `NukkadNow Customer Management Dashboard.png`.
  - 6 stat cards, masked PII table, detail drawer with customer spend trends and order history.
- **Sprint 14: Customer Segments & Rule Engine**
  - Redesign `/customers/segments` to match `NukkadNow Customer Segments Dashboard.png`.
  - Dynamic segment rule builder (VIP, Dormant, New) and export.
- **Sprint 15: Customer Verification & Security Events**
  - Redesign `/customers/verification` to match `NukkadNow Customer Verification Dashboard.png`.
  - OTP delivery telemetry, SIM swap flags, device risk, temporary freeze action.
- **Sprint 16: Loyalty & Rewards Ledger**
  - Redesign `/customers/loyalty` to match `NukkadNow Loyalty Rewards Dashboard.png`.
  - Tier rules (Bronze to Platinum), points balance, immutable ledger of point transactions.
- **Sprint 17: Customer Support & Dispute Desk**
  - Redesign `/support-tickets` to match `NukkadNow Customer Support Dashboard.png`.
  - Multi-tab support workspace, P1-P3 priority badges, ticket thread with order reference.

---

### Phase 5: Orders, Fulfillment & Interventions (Sprints 18 – 21)
- **Sprint 18: Live Orders Stream & Timeline Stepper**
  - Redesign `/orders` to match `NukkadNow Orders Management Dashboard.png`.
  - Live orders stream, status pills, stepper modal (Placed > Confirmed > Packed > Out for Delivery > Delivered).
- **Sprint 19: Order Issues & Dispatch Interventions**
  - Redesign `/orders/issues` to match `NukkadNow Order Issues Dashboard.png`.
  - Delayed pickups (>15m), force rider reassignment, emergency cancel.
- **Sprint 20: Order Cancellations & Fault Attribution**
  - Redesign `/orders/cancellations` to match `NukkadNow Cancellations Dashboard.png`.
  - Cancellation analytics, fault attribution breakdown, penalty waiver workflow.
- **Sprint 21: Returns & Refunds Approval Desk**
  - Redesign `/refunds-disputes` to match `NukkadNow Returns & Refunds Dashboard.png`.
  - Dual-signature refund approval queue, merchant liability assessment, payment gateway credit.

---

### Phase 6: Catalog, Taxonomy & Inventory (Sprints 22 – 25)
- **Sprint 22: Product Management & Moderation**
  - Redesign `/catalogue-moderation` to match `NukkadNow Product Management Dashboard.png`.
  - Category tree + products table + moderation drawer.
- **Sprint 23: Variant Management Matrix**
  - Redesign `/catalog/variants` to match `NukkadNow Variant Management Dashboard.png`.
  - Size, weight, color, flavor matrix with barcode mapping.
- **Sprint 24: Attribute Taxonomy Management**
  - Redesign `/catalog/attributes` to match `NukkadNow Attribute Management Dashboard.png`.
  - Dietary tags, storage temperature, expiry requirements by category.
- **Sprint 25: Inventory Insights & Stock Health**
  - Redesign `/inventory-monitoring` to match `NukkadNow Inventory Insights Dashboard.png`.
  - Healthy, Low Stock, Stockout, Near Expiry cards, low stock alerts, valuation telemetry.

---

### Phase 7: Finance, Payments & Subscriptions (Sprints 26 – 30)
- **Sprint 26: Finance & Payments Console**
  - Redesign `/payments` to match `NukkadNow Finance & Payments Dashboard.png` & `NukkadNow Finance and Payments Dashboard.png`.
  - Unified internal tabs (Transactions, Payouts, Commissions, Refunds, Disputes).
- **Sprint 27: Merchant Payout Settlements**
  - Redesign `/payments/payouts` to match `NukkadNow Payouts Dashboard.png`.
  - Payout batching, NEFT/RTGS export, hold payout toggle.
- **Sprint 28: Commissions & Revenue Slabs**
  - Redesign `/plans-pricing/commissions` to match `NukkadNow Commissions Dashboard.png`.
  - Category-wise commission rates, GST reconciliation.
- **Sprint 29: Merchant SaaS Subscriptions**
  - Redesign `/subscriptions` to match `NukkadNow Subscriptions Dashboard.png`.
  - Starter, Growth, Enterprise plans, renewal calendar, billing health.
- **Sprint 30: Merchant-Customer Disputes & Reviews Moderation**
  - Redesign `/reviews-moderation` to match `NukkadNow Support & Disputes Dashboard.png`.
  - Dispute resolution cards, review rating moderation, merchant appeal workflow.

---

### Phase 8: Platform Governance, Settings & BI Analytics (Sprint 31)
- **Sprint 31: Platform Settings & Executive BI Analytics**
  - Redesign `/settings` to match `NukkadNow Platform Settings Dashboard.png`.
  - Redesign `/analytics` to match `NukkadNow Analytics Dashboard.png`.
  - Platform operational parameters, SLA config, delivery surge multipliers, BI charts and city heatmaps.
