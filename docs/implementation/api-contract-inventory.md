# NukkadNow Admin Console — API Contract Inventory

**Document Version:** 1.0.0  
**Status:** Grounded in Production BFF Gateway & Services  
**Gateway Base URL:** `/api/v1/admin`  
**Authors:** Senior Cross-Functional Engineering Team  
**Date:** November 2026

---

## 1. Gateway & BFF Integration Architecture

The `nukkadnow-admin` application communicates strictly through the NestJS API Gateway Admin BFF controller:
`apps/api-gateway/src/bff/admin/admin.controller.ts`

All endpoints require:
1. `Authorization: Bearer <JWT>` header (validated via Passport JWT strategy).
2. `x-correlation-id`: Distributed trace identifier generated per client request.
3. `x-audit-reason-code` & `x-audit-reason-text`: Mandatory on mutating requests (POST, PUT, PATCH, DELETE).
4. `x-geo-scope`: Automatically injected from operator token or active city filter.

---

## 2. Comprehensive Endpoint Catalog & Status

| Domain | Frontend Constant (`AdminEndpoints`) | HTTP Method | Endpoint Path | Backend Controller Handler | RBAC Permission | Status |
|---|---|---|---|---|---|---|
| **Auth** | `AUTH_LOGIN` | `POST` | `/auth/login` | `adminAuth.login()` | Public | WIRED |
| **Auth** | `AUTH_MFA_CHALLENGE` | `POST` | `/auth/mfa/challenge` | `adminAuth.mfaChallenge()` | Public | WIRED |
| **Auth** | `AUTH_MFA_VERIFY` | `POST` | `/auth/mfa/verify` | `adminAuth.mfaVerify()` | Public | WIRED |
| **Auth** | `AUTH_STEP_UP_REQUEST` | `POST` | `/auth/step-up/request` | `adminAuth.requestStepUp()` | Authenticated | WIRED |
| **Auth** | `AUTH_STEP_UP_VERIFY` | `POST` | `/auth/step-up/verify` | `adminAuth.verifyStepUp()` | Authenticated | WIRED |
| **Auth** | `AUTH_REFRESH` | `POST` | `/auth/session/refresh` | `adminAuth.refresh()` | Authenticated | WIRED |
| **Auth** | `AUTH_LOGOUT` | `POST` | `/auth/session/logout` | `adminAuth.logout()` | Authenticated | WIRED |
| **Auth** | `AUTH_ME` | `GET` | `/auth/me` | `adminAuth.getMe()` | Authenticated | WIRED |
| **Overview** | `OVERVIEW` | `GET` | `/overview` | `admin.getOverview()` | `DASHBOARD_READ` | WIRED |
| **Overview** | `OVERVIEW_PERSONAS` | `GET` | `/overview/personas` | `admin.getPersonaDashboards()` | `DASHBOARD_READ` | WIRED |
| **Staff** | `PLATFORM_USERS` | `GET`, `POST` | `/platform/users` | `admin.getPlatformUsers()`, `admin.createPlatformUser()` | `PLATFORM_USERS_MANAGE` | WIRED |
| **Staff** | `PLATFORM_ROLES` | `GET`, `PUT` | `/platform/roles` | `admin.getRoles()`, `admin.updateRole()` | `PLATFORM_ROLES_MANAGE` | WIRED |
| **Staff** | `PLATFORM_PERMISSIONS`| `GET` | `/platform/permissions` | `admin.getPermissions()` | `PLATFORM_ROLES_MANAGE` | WIRED |
| **Audit** | `AUDIT_LOGS` | `GET` | `/audit/logs` | `admin.getAuditLogs()` | `AUDIT_LOGS_READ` | WIRED |
| **Audit** | `AUDIT_PII_UNMASK` | `POST` | `/audit/unmask-pii` | `admin.unmaskPiiRecord()` | `AUDIT_PII_UNMASK` | WIRED |
| **Locations** | `LOCALITIES` | `GET`, `POST` | `/localities` | `admin.getLocalities()`, `admin.createLocality()` | `LOCALITIES_READ` | WIRED |
| **Locations** | `LOCALITY_BY_ID` | `GET`, `PATCH` | `/localities/:id` | `admin.getLocalityById()`, `admin.updateLocality()` | `LOCALITIES_MANAGE` | WIRED |
| **Locations** | `LOCALITY_GEOFENCES`| `GET`, `PUT` | `/localities/geofences` | `admin.getGeofences()`, `admin.updateGeofences()` | `LOCALITIES_MANAGE` | WIRED |
| **Locations** | `GEO_HIERARCHY` | `GET` | `/geo/hierarchy` | `admin.getGeoHierarchy()` | `LOCALITIES_READ` | WIRED |
| **Locations** | `GEO_IMPORT_GEOJSON`| `POST` | `/geo/import-geojson` | `admin.importGeoJson()` | `LOCALITIES_MANAGE` | WIRED |
| **Locations** | `GEO_SERVICEABLE_AREAS` | `GET` | `/geo/serviceable-areas` | `admin.getServiceableAreas()` | `LOCALITIES_READ` | WIRED |
| **Locations** | `GEO_CITY_COVERAGE` | `GET` | `/geo/city-coverage/:id` | `admin.getCityCoverage()` | `LOCALITIES_READ` | WIRED |
| **Locations** | `GEO_AREA_MAPPING` | `GET` | `/geo/area-mapping/:id` | `admin.getAreaMapping()` | `LOCALITIES_READ` | WIRED |
| **Locations** | `GEO_IMPORT_BATCHES`| `GET`, `POST` | `/geo/import/preview`, `/geo/import/commit` | `admin.importLocations()` | `LOCALITIES_MANAGE` | WIRED |
| **Merchants** | `MERCHANTS` | `GET` | `/merchants` | `admin.getMerchants()` | `MERCHANTS_READ` | WIRED |
| **Merchants** | `MERCHANT_BY_ID` | `GET` | `/merchants/:id` | `admin.getMerchantById()` | `MERCHANTS_READ` | WIRED |
| **Merchants** | `MERCHANT_SUSPEND` | `POST` | `/merchants/:id/suspend` | `admin.suspendMerchant()` | `MERCHANTS_SUSPEND` | WIRED |
| **Merchants** | `MERCHANT_ACTIVATE`| `POST` | `/merchants/:id/activate` | `admin.activateMerchant()` | `MERCHANTS_SUSPEND` | WIRED |
| **KYC** | `MERCHANT_VERIFICATION` | `GET` | `/merchant-verification` | `admin.getMerchantVerifications()` | `KYC_READ` | WIRED |
| **KYC** | `MERCHANT_VERIFICATION_APPROVE` | `POST` | `/merchant-verification/:id/approve` | `admin.approveMerchantKyc()` | `KYC_APPROVE` | WIRED |
| **KYC** | `MERCHANT_VERIFICATION_REJECT` | `POST` | `/merchant-verification/:id/reject` | `admin.rejectMerchantKyc()` | `KYC_APPROVE` | WIRED |
| **Outlets** | `OUTLETS` | `GET` | `/outlets` | `admin.getOutlets()` | `OUTLETS_READ` | WIRED |
| **Outlets** | `OUTLET_CAPACITY_OVERRIDE` | `POST` | `/outlets/:id/capacity/override` | `admin.overrideOutletCapacity()` | `OUTLETS_MANAGE` | WIRED |
| **Customers** | `CUSTOMERS` | `GET` | `/customers` | `admin.getCustomers()` | `SUPPORT_READ` | WIRED |
| **Customers** | `CUSTOMER_BY_ID` | `GET` | `/customers/:id` | `admin.getCustomerById()` | `SUPPORT_READ` | WIRED |
| **Customers** | `CUSTOMER_UNMASK_PII` | `POST` | `/customers/:id/unmask-pii` | `admin.unmaskCustomerPii()` | `SUPPORT_PII_UNMASK` | WIRED |
| **Customers** | `CUSTOMER_ORDERS` | `GET` | `/customers/:id/orders` | `admin.getCustomerOrders()` | `SUPPORT_READ` | WIRED |
| **Orders** | `ORDERS` | `GET` | `/orders` | `admin.getOrders()` | `ORDERS_READ` | WIRED |
| **Orders** | `ORDER_BY_ID` | `GET` | `/orders/:id` | `admin.getOrderById()` | `ORDERS_READ` | WIRED |
| **Orders** | `ORDER_TIMELINE` | `GET` | `/orders/:id/timeline` | `admin.getOrderTimeline()` | `ORDERS_READ` | WIRED |
| **Orders** | `ORDER_FORCE_CANCEL` | `POST` | `/orders/:id/force-cancel` | `admin.forceCancelOrder()` | `ORDERS_FORCE_CANCEL` | WIRED |
| **Catalogue** | `CATEGORIES` | `GET`, `POST` | `/categories` | `admin.getCategories()`, `admin.createCategory()` | `CATEGORIES_MANAGE` | WIRED |
| **Catalogue** | `CATALOG_ITEMS` | `GET` | `/catalog/items` | `admin.getCatalogItems()` | `CATALOG_READ` | WIRED |
| **Catalogue** | `CATALOG_MODERATION_QUEUE` | `GET` | `/catalog/moderation/pending` | `admin.getPendingCatalogQueue()` | `CATALOG_MODERATE` | WIRED |
| **Catalogue** | `CATALOG_MODERATE_ITEM` | `POST` | `/catalog/items/:id/moderate` | `admin.moderateCatalogItem()` | `CATALOG_MODERATE` | WIRED |
| **Inventory** | `INVENTORY_OVERVIEW` | `GET` | `/inventory/overview` | `admin.getInventoryOverview()` | `CATALOG_READ` | WIRED |
| **Inventory** | `INVENTORY_STOCKS` | `GET` | `/inventory/stocks` | `admin.getInventoryStocks()` | `CATALOG_READ` | WIRED |
| **Inventory** | `INVENTORY_LOW_STOCK` | `GET` | `/inventory/low-stock` | `admin.getLowStockItems()` | `CATALOG_READ` | WIRED |
| **Finance** | `PAYMENTS` | `GET` | `/payments` | `admin.getPayments()` | `PAYMENTS_READ` | WIRED |
| **Finance** | `PAYMENT_WEBHOOKS_FAILED` | `GET` | `/payments/webhooks/failed` | `admin.getFailedWebhooks()` | `PAYMENTS_READ` | WIRED |
| **Finance** | `PAYMENT_WEBHOOK_REPLAY` | `POST` | `/payments/webhooks/:id/replay` | `admin.replayFailedWebhook()` | `PAYMENTS_MANAGE` | WIRED |
| **Finance** | `REFUNDS` | `GET` | `/refunds` | `admin.getRefunds()` | `REFUNDS_READ` | WIRED |
| **Finance** | `REFUND_APPROVE` | `POST` | `/refunds/:id/approve` | `admin.approveRefund()` | `REFUNDS_APPROVE` | WIRED |
| **Finance** | `REFUND_REJECT` | `POST` | `/refunds/:id/reject` | `admin.rejectRefund()` | `REFUNDS_APPROVE` | WIRED |
| **Plans** | `SUBSCRIPTIONS` | `GET` | `/subscriptions` | `admin.getSubscriptions()` | `SUBSCRIPTIONS_READ` | WIRED |
| **Plans** | `PLANS` | `GET`, `POST` | `/plans` | `admin.getPlans()`, `admin.createPlan()` | `PRICING_MANAGE` | WIRED |
| **Support** | `SUPPORT_TICKETS` | `GET`, `POST` | `/support/tickets` | `admin.getSupportTickets()` | `SUPPORT_READ` | WIRED |
| **Platform** | `FEATURE_FLAGS` | `GET` | `/platform/feature-flags` | `admin.getFeatureFlags()` | `FEATURE_FLAGS_READ` | WIRED |
| **Platform** | `FEATURE_FLAG_TOGGLE` | `POST` | `/platform/feature-flags/:key/toggle` | `admin.toggleFeatureFlag()` | `FEATURE_FLAGS_MANAGE` | WIRED |
| **Platform** | `SYSTEM_HEALTH` | `GET` | `/platform/health` | `admin.getSystemHealth()` | `SYSTEM_HEALTH_READ` | WIRED |

---

## 3. Standard Response Envelope Contract

All endpoints adhere to the unified JSON response wrapper:

```typescript
export interface ApiResponse<T> {
  success: boolean;
  statusCode: number;
  data: T;
  timestamp: string;
  correlationId?: string;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
```
