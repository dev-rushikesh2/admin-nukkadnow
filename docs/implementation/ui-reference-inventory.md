# NukkadNow Admin Console — UI Reference Screenshot Inventory

**Document Version:** 1.0.0  
**Status:** Approved & Grounded in Production Artifacts  
**Source Directory:** `C:\Nukkadnow\nukkadnow-admin\docs\admin ui design\` (35 PNG Artifacts)  
**Authors:** Senior Cross-Functional Engineering Team  
**Date:** November 2026

---

## 1. Inventory Overview

This inventory meticulously records the design tokens, layouts, visual components, data tables, filters, KPI cards, charts, and interactive drawers across all 35 authoritative UI design screenshots. Every screen has been mapped to its corresponding delivery sprint and Angular feature module.

---

## 2. Global Shell & Visual Identity

Across all 35 reference screenshots, a unified enterprise SaaS layout structure is strictly maintained:

1. **Dark Navy Sidebar (`#0B0F19` / `#0F172A`):**
   - Brand logo at top: Orange cart/storefront glyph + white "NukkadNow" logotype + muted uppercase role subtitle.
   - Categorized navigation groups with subtle uppercase section headings.
   - Active route highlighted by vibrant orange rounded pill background (`#EA580C` / `#F97316`) and pure white text/icon.
   - Inactive items rendered in high-legibility muted slate (`#94A3B8`).
   - Badge counters on actionable queues (e.g., `5 Pending`, `2 Action`).
   - Footer compliance tag: `Zero Trust` / `Restricted Ingress`.

2. **Crisp White Topbar (`#FFFFFF`):**
   - Height: `64px`, sticky position, border bottom: `1px solid #E2E8F0`.
   - Left side: Sidebar hamburger collapse toggle + universal omni-search bar with `Ctrl + K` trigger badge.
   - Right side:
     - Municipal territory selector dropdown (`📍 Nagpur ⌄` or `🌐 Global Scope`).
     - Global date range picker (`📅 Last 30 Days ⌄`).
     - Real-time notification bell with unread badge count.
     - Operator profile avatar chip with full name, role badge (`Root Admin`, `City Operations`), and quick logout menu.

3. **Content Viewport (`#F8FAFC` Slate 50):**
   - Page header with title, subtitle, and breadcrumb navigation.
   - High-density KPI stat cards (4 to 6 columns).
   - Data canvas with rounded white cards (`#FFFFFF`, border `1px solid #E2E8F0`, border-radius `12px`).
   - Actionable data tables with bulk select checkboxes, status badges, contextual action menus (`⋮`), and pagination.
   - Right-side slide-over detail drawers (`440px` to `560px` width) for item inspection, timeline tracking, and multi-step actions.

---

## 3. Comprehensive Screenshot Catalogue (35 Screens)

| # | Screenshot Filename | Target Module / Route | Layout Pattern | Key Components & Controls | Sprint |
|---|---------------------|-----------------------|----------------|---------------------------|--------|
| 1 | `NukkadNow Admin Dashboard Overview.png` | `features/overview` (`/overview`) | Full-width dashboard with 2-col split & tables | 4 primary KPI cards (GMV, Orders, Merchants, Customers), Platform Performance dual line chart (7d/30d/90d), Operational Alerts list, City Performance table, Marketplace Mix donut, Recent Merchant Applications table | Sprint 1 |
| 2 | `NukkadNow Admin Staff Dashboard.png` | `features/platform-users` (`/platform-users`) | KPI grid + Tabbed filterable table | 6 stat cards (Total Staff, Root Admins, Super Admins, City Ops, Verification, Support), Status tabs (All, Active, Inactive, Suspended), Search & filters (Role, City), Table with avatar, role pill, scope, permissions count, toggle status, last login, action menu | Sprint 2 |
| 3 | `NukkadNow Create User Dashboard.png` | `features/platform-users` (`/platform-users/create`) | 2-column wizard form + live preview card | Left: Multi-step form (Basic Info, Role Assignment, City Scope, Permissions override, Security/MFA). Right: Live Operator ID card preview with real-time permissions list | Sprint 2 |
| 4 | `NukkadNow Roles & Permissions Dashboard.png` | `features/roles-permissions` (`/roles-permissions`) | 2-column master-detail layout | Left: Role catalog (Root Admin, Super Admin, City Ops Manager, Verification Staff, Support Staff) with user counts and descriptions. Right: 8-column permission matrix table with Category, Feature, Read, Write, Delete, Export, Step-Up toggles | Sprint 3 |
| 5 | `NukkadNow Access Logs Dashboard.png` | `features/audit-logs` (`/audit-logs`) | Stat grid + Filterable table + Right detail drawer | 5 stat cards (Total Events, Auth Events, Mutating Actions, Security Alerts, Blocked Access), 4 tabs (Activity, Login History, Security, Audit), Table with Event ID, Actor, Action, Entity, IP, Status, and slide-over JSON diff viewer | Sprint 4 |
| 6 | `NukkadNow Geography Locations Dashboard.png` | `features/localities` (`/localities`) | Hierarchy tree + Data table + Map preview | India / State (Maharashtra) / District / Municipal City / Locality hierarchy, Coverage status, Merchant density, Pincode tagging, Add Locality modal | Sprint 5 |
| 7 | `NukkadNow Serviceable Areas Dashboard.png` | `features/localities` (`/localities/serviceable-areas`) | Grid of serviceable zone cards + Quick toggles | Serviceable status switches, Max radius (km), Operating hours, Surge capacity toggle, Delivery SLA indicators | Sprint 6 |
| 8 | `NukkadNow Pune City Coverage Dashboard.png` | `features/localities` (`/localities/pune-coverage`) | City lifecycle readiness control plane | City readiness checklist (Merchants onboarded, Delivery fleet active, Catalog coverage, Legal clearance), Launch City gated action button | Sprint 7 |
| 9 | `Pune Area Mapping Control Plane.png` | `features/localities` (`/localities/mapping`) | Fullscreen interactive Leaflet map control | GeoJSON boundary polygons, Zone layers (Active, Planned, High Surge), Locality pins, Polygon draw & edit toolbar, Radius selector | Sprint 8 |
| 10 | `NukkadNow Bulk Location Import Dashboard.png` | `features/localities` (`/localities/import`) | 4-step wizard card with upload zone | Step 1: Upload CSV/GeoJSON, Step 2: Column mapping, Step 3: Validation & duplicate preview table, Step 4: Safe commit & batch history | Sprint 9 |
| 11 | `NukkadNow Merchant Management Dashboard.png` | `features/merchants` (`/merchants`) | Stat cards + Status tabs + Table + Detail drawer | 5 stat cards (Total, Active, Pending KYC, Suspended, Churned), Search & city filter, Table with business name, category, outlet count, GMV, rating, status. Drawer with business details, KYC docs, outlets, quick actions | Sprint 10 |
| 12 | `NukkadNow Merchant Verification Dashboard.png` | `features/merchant-verification` (`/merchant-verification`) | 2-column verification workspace | Left: Pending verification queue with SLA timers and filter. Right: Deep document inspection pane (PAN, GSTIN, FSSAI, Bank Cheque, Storefront photo), Verification checklist, Approve & Reject dialogs | Sprint 11 |
| 13 | `NukkadNow KYC Verification Dashboard.png` | `features/merchant-verification` (`/merchant-verification/kyc`) | KYC triage queue + Identity validation | Document OCR confidence scores, Fraud risk flag, Dual-approval tracker, Document zoom & rotate viewer | Sprint 11 |
| 14 | `Merchant Requests Admin Dashboard.png` | `features/merchant-verification` (`/merchants/requests`) | Kanban/list workflow of merchant requests | Categories: Category expansion, Bank account change, Outlet address update, Capacity override. Approve/Reject with audit reason | Sprint 12 |
| 15 | `NukkadNow Customer Management Dashboard.png` | `features/customers` (`/customers`) | Stat cards + Table + Right detail drawer | 6 stat cards (Total Users, Active 30d, VIPs, New Today, Flagged, Inactive), Table with Customer ID, Masked Phone, City, Orders Count, Total Spend, Status. Drawer with order history, address book, spend trend chart | Sprint 13 |
| 16 | `NukkadNow Customer Segments Dashboard.png` | `features/customers` (`/customers/segments`) | Segment card grid + Rule builder | Predefined segments (VIP High Spenders, Dormant 60d, Bargain Hunters, New Onboards), Dynamic filter builder (Orders > X, Spend > Y), Export segment | Sprint 14 |
| 17 | `NukkadNow Customer Verification Dashboard.png` | `features/customers` (`/customers/verification`) | Security event list + OTP status | OTP delivery log (masked tokens, never plaintext), SIM swap / abuse flags, Device fingerprint, Temporary block action | Sprint 15 |
| 18 | `NukkadNow Loyalty Rewards Dashboard.png` | `features/customers` (`/customers/loyalty`) | Stat cards + Tiers table + Ledger table | Loyalty points circulation, Tier rules (Bronze, Silver, Gold, Platinum), Burn/Earn ratio, Ledger of point transactions with reversal actions | Sprint 16 |
| 19 | `NukkadNow Customer Support Dashboard.png` | `features/support-tickets` (`/support-tickets`) | Multi-tab support workspace + Chat drawer | Stat cards (Open, Unassigned, Escalated, Avg Resolution), Tickets table with priority badges (P1, P2, P3), Drawer with conversational timeline, order reference link, canned replies | Sprint 17 |
| 20 | `NukkadNow Orders Management Dashboard.png` | `features/orders` (`/orders`) | Live orders feed + Stepper status modal | 5 stat cards (Total Today, In Preparation, Out for Delivery, Delivered, Cancelled), Status filter tabs, Table with Order Number, Customer, Merchant, Amount, Payment Status, Delivery SLA timer | Sprint 18 |
| 21 | `NukkadNow Order Issues Dashboard.png` | `features/orders` (`/orders/issues`) | Critical exceptions control queue | Delayed pickups (>15m), Unassigned riders, Merchant rejected orders, Force reassign rider, Force cancel with customer refund | Sprint 19 |
| 22 | `NukkadNow Cancellations Dashboard.png` | `features/orders` (`/orders/cancellations`) | Cancellation analytics + Resolution queue | Cancellation reason breakdown (Customer, Merchant, Platform), Fault attribution, Penalty waiver requests | Sprint 20 |
| 23 | `NukkadNow Returns & Refunds Dashboard.png` | `features/refunds-disputes` (`/refunds-disputes`) | Dual-sign refund approval queue | 4 stat cards (Pending Approval, Processed Today, Disputed, Total Paired Amount), Approval table with order value, requested refund amount, merchant liability, Approve & Reject actions | Sprint 21 |
| 24 | `NukkadNow Product Management Dashboard.png` | `features/catalogue-moderation` (`/catalogue-moderation`) | Category tree + Products table + Edit drawer | Left: Taxonomy tree. Center: Product table with thumbnail, SKU, Name, MRP, Selling Price, Merchant count, Status. Right: Product moderation drawer with image approval | Sprint 22 |
| 25 | `NukkadNow Variant Management Dashboard.png` | `features/catalogue-moderation` (`/catalog/variants`) | Matrix of product variants | Size, Weight, Color, Flavor matrix, Barcode/EAN mapping, Variant price differentials | Sprint 23 |
| 26 | `NukkadNow Attribute Management Dashboard.png` | `features/catalogue-moderation` (`/catalog/attributes`) | Attribute definitions and allowed values | Attribute groups (Food dietary tags, Storage requirements, Expiry type), Mandatory flag by category | Sprint 24 |
| 27 | `NukkadNow Inventory Insights Dashboard.png` | `features/inventory-monitoring` (`/inventory-monitoring`) | Inventory health telemetry + Stock alerts | 5 stat cards (Healthy SKUs, Low Stock, Stockouts, Near Expiry, Total Valuation), Low stock alert table, Fast/Slow moving stock analysis | Sprint 25 |
| 28 | `NukkadNow Finance & Payments Dashboard.png` | `features/payments` (`/payments`) | Tabbed financial console with unified tabs | Internal tabs: Overview, Transactions, Payouts, Commissions, Refunds, Disputes, Ledgers. Dual line chart (Gross Inflow vs Net Payouts), Gateway distribution | Sprint 26 |
| 29 | `NukkadNow Finance and Payments Dashboard.png` | `features/payments` (`/payments/transactions`) | Transaction ledger & gateway status | Search by UTR / Transaction ID, Gateway provider filter (Razorpay, Cashfree, UPI), Webhook status, Replay failed webhook | Sprint 26 |
| 30 | `NukkadNow Payouts Dashboard.png` | `features/payments` (`/payments/payouts`) | Merchant payout settlement batching | Weekly/Daily payout batches, Bank transfer status (Success, Pending, Failed), Hold payout toggle, Export NEFT/RTGS batch file | Sprint 27 |
| 31 | `NukkadNow Commissions Dashboard.png` | `features/plans-pricing` (`/plans-pricing/commissions`) | Commission tier slabs & earnings | Category-wise take rate matrix (e.g. Grocery 5%, Fresh Produce 7%), Commission earned breakdown, GST on commission calculation | Sprint 28 |
| 32 | `NukkadNow Subscriptions Dashboard.png` | `features/subscriptions` (`/subscriptions`) | SaaS plan subscriptions & billing | Active plans (Starter, Growth, Enterprise), Renewal calendar, Failed recurring payments, Coupon code usage | Sprint 29 |
| 33 | `NukkadNow Support & Disputes Dashboard.png` | `features/reviews-moderation` (`/reviews-moderation`) | Merchant-customer disputes & ratings | Dispute resolution cards, Customer rating moderation, Merchant appeal workflow | Sprint 30 |
| 34 | `NukkadNow Platform Settings Dashboard.png` | `features/settings` (`/settings`) | System configuration & operational parameters | General settings, Operating hours, SLA thresholds, Delivery surge multiplier, SMS/WhatsApp gateway credentials, Cache flush | Sprint 31 |
| 35 | `NukkadNow Analytics Dashboard.png` | `features/analytics` (`/analytics`) | Comprehensive platform BI & heatmaps | GMV trends, Order density heatmaps, Category sales mix, Cohort retention, Peak delivery hours | Sprint 31 |

---

## 4. Design Consistency Rules

1. **Rule of Clean Navigation:** The sidebar contains strictly top-level domain entries. Sub-features (like Payments, Payouts, Commissions) reside in internal tabs inside the module to avoid menu clutter.
2. **Rule of Dense Information:** Dashboard grids use 16px to 20px padding with 14px body text and 11px uppercase table headers, preserving maximum screen real estate for dense commerce data.
3. **Rule of Color Semantics:** Status colors must never be randomized:
   - Green = Active, Approved, Paid, Healthy, Delivered.
   - Yellow/Amber = Pending Review, In Preparation, Low Stock.
   - Red = Suspended, Rejected, Failed, Out of Stock, Critical SLA.
   - Blue = In Transit, Processing, Standard Action.
   - Purple = Customer Segments, VIP Loyalty, BI Analytics.
