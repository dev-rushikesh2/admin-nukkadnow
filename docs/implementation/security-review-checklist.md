# NukkadNow Admin Console — Security Review Checklist & Governance Standards

**Document Version:** 1.0.0  
**Status:** Active Security Baseline  
**Classification:** Restricted Security Governance Document  
**Authors:** Senior Security Engineer & Principal Architect  
**Date:** November 2026

---

## 1. Zero-Trust Access Control & Identity Verification

- [x] **Deny-by-Default RBAC:** Every route is guarded by `AdminAuthGuard` and `PermissionGuard`. Anonymous or unauthenticated access is strictly blocked.
- [x] **Server-Side Authorization:** Every backend API Gateway endpoint validates JWT signature, issuer, subject, expiration, and role permissions. No UI-only permission checks.
- [x] **Geographic Jurisdiction Isolation:** Operators assigned to a municipal territory (e.g. `CITY_OPERATIONS_MANAGER` for Nagpur) have their city scope enforced via database query predicates on the backend. They cannot query or mutate data belonging to other cities.
- [x] **Step-Up Authentication for Destructive Operations:** Critical mutations (merchant suspensions, forced order cancellations, high-value refunds, permission modifications, feature flag toggles) require an active Step-Up TOTP authorization token.
- [x] **Session Inactivity Lock:** Operators are automatically locked out after 15 minutes of inactivity with a visible 60-second warning countdown modal.
- [x] **Secure Token Lifecycle:** Access tokens and refresh tokens are stored exclusively in `sessionStorage` (cleared on browser/tab close) and memory. Plaintext passwords or sensitive tokens are never stored in localStorage, indexedDB, or global DOM state.

---

## 2. Data Protection & DPDP Act 2023 Compliance

- [x] **Customer PII Masking by Default:** Phone numbers (`+91 98765 ****`), email addresses (`u***@domain.com`), and physical addresses are masked in all standard administrative views, tables, and inspection drawers.
- [x] **Step-Up PII Unmasking Audit Trail:** Unmasking customer PII requires an explicit audit reason code and records a high-severity audit log event (`AUDIT_PII_UNMASK`) with operator ID and IP address.
- [x] **Restricted Data Exports:** CSV/Excel export capabilities are restricted to Root Admin and Super Admin roles. Exported files contain masked PII unless explicitly cleared with Step-Up auth.
- [x] **No Customer KYC Documents:** Per DPDP Act guidelines, customer KYC documents (Aadhaar/PAN/photo) are not collected or retained for retail hyper-local quick-commerce consumers.

---

## 3. Web & Network Security Baseline

- [x] **Content Security Policy (CSP):** Strict CSP headers enforced at Nginx layer:
  - `default-src 'self'`
  - `script-src 'self'` (no `'unsafe-eval'`, strictly hashed or nonced inline scripts)
  - `style-src 'self' 'unsafe-inline'`
  - `img-src 'self' data: https:`
  - `connect-src 'self' https: wss:`
  - `frame-ancestors 'none'` (anti-clickjacking)
- [x] **Cross-Origin Resource Sharing (CORS):** Backend restricts CORS origin strictly to authorized admin domains.
- [x] **Cross-Site Request Forgery (CSRF):** Dynamic anti-CSRF token verification on state-changing requests.
- [x] **No Plaintext Passwords in DOM:** Password fields strictly use `type="password"` with explicit clear-on-submit lifecycle. No password persistence in debug elements.
- [x] **Secure WebSockets:** Real-time administrative telemetry uses authenticated TLS WebSockets (`wss://`) with exponential backoff reconnection.

---

## 4. Immutable Audit & Financial Governance

- [x] **Mandatory Reason Codes:** Every state-modifying action (refunds, suspensions, overrides, role edits) prompts for an audit reason code and notes.
- [x] **Immutable Audit Trail:** All administrative operations are written to an append-only audit log table with actor identity, action type, before/after diffs, and timestamp.
- [x] **Idempotency on Financial Actions:** Refund processing and merchant payouts require idempotency keys to prevent duplicate execution.
- [x] **Dual-Sign Approvals:** High-value refunds and merchant account terminations require approval from two distinct authorized administrators.
