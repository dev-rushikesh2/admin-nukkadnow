/**
 * Administrative Gateway API Endpoint Registry
 * Maps directly to backend API Gateway Admin BFF routes (/api/v1/admin/*)
 *
 * IMPORTANT: Every path here is relative to the apiBaseUrl which already
 * contains the /api/v1/admin prefix.  So `/dashboard` resolves to
 * https://host/api/v1/admin/dashboard.
 */
export const AdminEndpoints = {
  // -------------------------------------------------------------------------
  // Authentication & Session  (backend: /api/v1/admin/auth/*)
  // -------------------------------------------------------------------------
  AUTH_LOGIN:              '/auth/login',
  AUTH_OTP_VERIFY:         '/auth/otp/verify',
  AUTH_MFA_CHALLENGE:      '/auth/mfa/verify',
  AUTH_MFA_VERIFY:         '/auth/mfa/verify',
  AUTH_MFA_SETUP:          '/auth/mfa/setup',
  AUTH_MFA_ENABLE:         '/auth/mfa/enable',
  AUTH_MFA_DISABLE:        '/auth/mfa/disable',
  AUTH_STEP_UP_REQUEST:    '/auth/step-up/request',
  AUTH_STEP_UP_VERIFY:     '/auth/step-up/verify',
  AUTH_REFRESH:            '/auth/token/refresh',
  AUTH_LOGOUT:             '/auth/logout',
  AUTH_ME:                 '/auth/me',
  AUTH_SWITCH_ROLE:        '/auth/switch-role',

  // -------------------------------------------------------------------------
  // Overview / Dashboard  (backend: /api/v1/admin/dashboard)
  // -------------------------------------------------------------------------
  OVERVIEW:                '/dashboard',
  ANALYTICS:               '/analytics/merchant',

  // -------------------------------------------------------------------------
  // Merchants  (backend: /api/v1/admin/merchants/*)
  // -------------------------------------------------------------------------
  MERCHANTS_OVERVIEW:      '/merchants?summary=true',
  MERCHANTS:               '/merchants',
  MERCHANT_BY_ID:          (id: string) => `/merchants/${id}`,
  MERCHANT_SUSPEND:        (id: string) => `/merchants/${id}/suspend`,
  MERCHANT_ACTIVATE:       (id: string) => `/merchants/${id}/reinstate`,
  MERCHANT_KYC_DOCUMENTS:  (id: string) => `/merchants/${id}/kyc`,
  MERCHANT_KYC_VERIFY:     (id: string) => `/merchants/${id}/verify`,
  MERCHANT_KYC_REJECT:     (id: string) => `/merchants/${id}/verify`,
  MERCHANT_VERIFICATION:               '/merchants?status=PENDING',
  MERCHANT_VERIFICATION_OVERVIEW:      '/merchants?status=PENDING&summary=true',
  MERCHANT_VERIFICATION_BY_ID:         (id: string) => `/merchants/${id}`,
  MERCHANT_VERIFICATION_APPROVE:       (id: string) => `/merchants/${id}/verify`,
  MERCHANT_VERIFICATION_REJECT:        (id: string) => `/merchants/${id}/verify`,
  MERCHANT_VERIFICATION_CHECKLIST:     (id: string) => `/merchants/${id}/kyc`,
  MERCHANT_VERIFICATION_REQUEST_INFO:  (id: string) => `/merchants/${id}/verify`,
  MERCHANT_REQUESTS_OVERVIEW:          '/support-tickets?role=MERCHANT&summary=true',
  MERCHANT_REQUESTS:                   '/support-tickets?role=MERCHANT',
  MERCHANT_REQUEST_BY_ID:              (id: string) => `/support-tickets/${id}`,
  MERCHANT_REQUEST_RESOLVE:            (id: string) => `/support-tickets/${id}/status`,
  MERCHANT_REQUEST_REJECT:             (id: string) => `/support-tickets/${id}/status`,
  MERCHANT_REQUEST_INFO:               (id: string) => `/support-tickets/${id}/status`,

  // -------------------------------------------------------------------------
  // Outlets  (backend: /api/v1/admin/outlets/*)
  // -------------------------------------------------------------------------
  OUTLETS:                   '/outlets',
  OUTLET_BY_ID:              (id: string) => `/outlets/${id}`,
  OUTLET_CAPACITY_OVERRIDE:  (id: string) => `/outlets/${id}/throttle`,

  // -------------------------------------------------------------------------
  // Localities / Coverage  (backend: /api/v1/admin/localities and /cities)
  // -------------------------------------------------------------------------
  LOCALITIES:                       '/localities',
  LOCALITY_BY_ID:                   (id: string) => `/localities/${id}`,
  LOCALITY_GEOFENCES:               '/localities',
  PLATFORM_CITIES:                  '/cities',
  GEO_HIERARCHY:                    '/cities',
  GEO_COUNTRIES:                    '/cities',
  GEO_STATES:                       '/cities',
  GEO_DISTRICTS:                    '/cities',
  GEO_IMPORT_GEOJSON:               '/localities',
  GEO_SERVICEABLE_AREAS:            '/localities',
  GEO_SERVICEABLE_CITY_STATUS:      (id: string) => `/cities/${id}`,
  GEO_SERVICEABLE_LOCALITY_STATUS:  (id: string) => `/localities/${id}`,
  GEO_SERVICEABLE_LOCALITIES:       '/localities',
  GEO_CITY_COVERAGE:                (cityId: string) => `/cities/${cityId}`,
  GEO_AREA_MAPPING:                 (cityId: string) => `/cities/${cityId}`,
  GEO_IMPORT_BATCHES:               '/localities',
  GEO_IMPORT_PREVIEW:               '/localities',
  GEO_IMPORT_COMMIT:                '/localities',

  // -------------------------------------------------------------------------
  // Catalog & Categories  (backend: /api/v1/admin/catalog/*)
  // -------------------------------------------------------------------------
  CATEGORIES:              '/catalog/products?summary=true',
  CATALOG_ITEMS:           '/catalog/products',
  CATALOG_MASTER:          '/catalog/master',
  CATALOG_MASTER_BULK_IMPORT: '/catalog/master/bulk-import',
  CATALOG_MASTER_SEED_PACKS:  '/catalog/master/seed-packs',
  CATALOG_MASTER_BY_ID:    (id: string) => `/catalog/master/${id}`,
  CATALOGUE_MODERATION:    '/catalog/products',
  CATALOG_ATTRIBUTES:      '/catalog/products',
  CATALOG_VARIANTS:        '/catalog/products',
  CATALOG_MODERATION_QUEUE:  '/catalog/products?flagged=true',
  CATALOG_MODERATE_ITEM:   (id: string) => `/catalog/products/${id}`,
  CATALOG_RESTRICTED_POLICIES: '/price-cap-rules',
  CATALOG_REPORTED_ITEMS:  '/catalog/products?flagged=true',

  // -------------------------------------------------------------------------
  // Orders  (backend: /api/v1/admin/orders/*)
  // -------------------------------------------------------------------------
  ORDERS_OVERVIEW:            '/orders?summary=true',
  ORDERS:                     '/orders',
  ORDERS_ISSUES:              '/orders?status=ISSUE',
  ORDERS_CANCELLATIONS:       '/orders?status=CANCELLED',
  ORDER_BY_ID:                (id: string) => `/orders/${id}`,
  ORDER_TIMELINE:             (id: string) => `/orders/${id}`,
  ORDER_FORCE_CANCEL:         (id: string) => `/orders/${id}/cancel`,
  ORDER_LIFECYCLE_TIMELINE:   (id: string) => `/orders/${id}`,
  ORDERS_QR_MONITORING:       '/orders',
  ORDERS_PRE_ORDERS:          '/orders',
  ORDERS_CAPACITY_MONITORING: '/orders',
  ORDERS_CAPACITY_THROTTLE:   (outletId: string) => `/outlets/${outletId}/throttle`,
  ORDERS_DISPUTES:            '/refunds-disputes',

  // -------------------------------------------------------------------------
  // Payments, Payouts & Refunds  (backend: /api/v1/admin/payments/*)
  // -------------------------------------------------------------------------
  PAYMENTS:                '/payments',
  PAYMENT_BY_ID:           (id: string) => `/payments/${id}`,
  PAYOUTS:                 '/payouts',
  PAYMENT_WEBHOOKS_FAILED: '/payments',
  PAYMENT_WEBHOOK_REPLAY:  (id: string) => `/payments/${id}`,
  REFUNDS:                 '/payments',
  REFUND_APPROVE:          (id: string) => `/payments/${id}/refund`,
  REFUND_REJECT:           (id: string) => `/payments/${id}`,
  FINANCE_INVOICES:         '/payments',
  FINANCE_GST_REPORTS:      '/payments',
  FINANCE_GATEWAY_FAILURES: '/payments',
  FINANCE_AUDIT_LOG:        '/audit-logs',

  // -------------------------------------------------------------------------
  // Commission Rules / Plans-Pricing  (backend: /api/v1/admin/commission-rules)
  // -------------------------------------------------------------------------
  COMMISSIONS:        '/commission-rules',
  PLANS:              '/subscription-plans',
  SUBSCRIPTIONS:      '/subscriptions',
  SUBSCRIPTIONS_PAYMENTS:          '/payments',
  SUBSCRIPTIONS_RENEWALS:          '/subscriptions',
  SUBSCRIPTIONS_COUPONS:           '/subscriptions',
  SUBSCRIPTIONS_CHURN_ANALYTICS:   '/subscriptions',

  // -------------------------------------------------------------------------
  // Support Tickets & Reviews  (backend: /api/v1/admin/support-tickets and /reviews)
  // -------------------------------------------------------------------------
  SUPPORT_OVERVIEW:         '/support-tickets?summary=true',
  SUPPORT_TICKETS:          '/support-tickets',
  SUPPORT_TICKET_BY_ID:     (id: string) => `/support-tickets/${id}`,
  SUPPORT_TICKET_MESSAGE:   (id: string) => `/support-tickets/${id}/reply`,
  SUPPORT_TICKET_STATUS:    (id: string) => `/support-tickets/${id}/status`,
  REVIEWS:                  '/reviews',
  REVIEW_MODERATE:          (id: string) => `/reviews/${id}/moderate`,

  // -------------------------------------------------------------------------
  // Customers  (backend: /api/v1/admin/customers/*)
  // -------------------------------------------------------------------------
  CUSTOMERS_OVERVIEW:                '/customers?summary=true',
  CUSTOMERS:                         '/customers',
  CUSTOMER_BY_ID:                    (id: string) => `/customers/${id}`,
  CUSTOMER_UPDATE_STATUS:            (id: string) => `/customers/${id}/suspend`,
  CUSTOMER_ORDERS:                   (id: string) => `/orders?customerId=${id}`,
  CUSTOMER_UNMASK_PII:               (id: string) => `/customers/${id}`,
  CUSTOMERS_SEGMENTS_OVERVIEW:       '/customers',
  CUSTOMERS_SEGMENTS:                '/customers',
  CUSTOMERS_SEGMENT_BY_ID:           (id: string) => `/customers/${id}`,
  CUSTOMERS_VERIFICATION_OVERVIEW:   '/customers?summary=true',
  CUSTOMERS_VERIFICATION:            '/customers',
  CUSTOMERS_VERIFICATION_BY_ID:      (id: string) => `/customers/${id}`,
  CUSTOMERS_KYC_OVERVIEW:            '/customers?summary=true',
  CUSTOMERS_KYC:                     '/customers',
  CUSTOMERS_KYC_APPROVE:             (id: string) => `/customers/${id}/suspend`,
  CUSTOMERS_KYC_REJECT:              (id: string) => `/customers/${id}/suspend`,
  CUSTOMERS_KYC_REQUEST_INFO:        (id: string) => `/customers/${id}`,
  CUSTOMERS_KYC_REVERIFY:            (id: string) => `/customers/${id}`,
  CUSTOMERS_FLAG:                    (id: string) => `/customers/${id}/suspend`,
  CUSTOMERS_BLOCK:                   (id: string) => `/customers/${id}/suspend`,
  CUSTOMERS_SEND_NOTIFICATION:       (id: string) => `/customers/${id}`,
  CUSTOMERS_LOYALTY_POINTS:          (id: string) => `/customers/${id}`,
  CUSTOMERS_LOYALTY_OVERVIEW:        '/customers',
  CUSTOMERS_LOYALTY_PROGRAMS:        '/customers',
  CUSTOMERS_LOYALTY_PROGRAM_BY_ID:   (id: string) => `/customers/${id}`,
  CUSTOMERS_LOYALTY_RULES:           '/customers',
  CUSTOMERS_LOYALTY_CATALOG:         '/customers',
  CUSTOMERS_LOYALTY_TIERS:           '/customers',
  CUSTOMERS_LOYALTY_REDEMPTIONS:     '/customers',
  CUSTOMERS_LOYALTY_REDEEM:          '/customers',

  // -------------------------------------------------------------------------
  // Platform Users & Roles  (backend: /api/v1/admin/platform-users)
  // -------------------------------------------------------------------------
  PLATFORM_USERS:        '/platform-users',
  PLATFORM_ROLES:        '/platform-users',
  PLATFORM_PERMISSIONS:  '/platform-users',

  // -------------------------------------------------------------------------
  // System Health, Audit & Feature Flags
  // -------------------------------------------------------------------------
  AUDIT_LOGS:             '/audit-logs',
  AUDIT_PII_UNMASK:       '/audit-logs',
  FEATURE_FLAGS:          '/platform-users',
  FEATURE_FLAG_TOGGLE:    (key: string) => `/platform-users/${key}`,
  SYSTEM_HEALTH:          '/system/health',
  SYSTEM_GATEWAY_PING:    '/system/health',
  SYSTEM_SIEM_ALERTS:     '/system/health',

  // -------------------------------------------------------------------------
  // Profile  (backend: /api/v1/admin/auth/me)
  // -------------------------------------------------------------------------
  OVERVIEW_PERSONAS:        '/auth/me',
  PROFILE_ME:               '/auth/me',
  PROFILE_CHANGE_PASSWORD:  '/auth/me',
  PROFILE_SESSIONS:         '/auth/me',
  PROFILE_ACTIVITY:         '/audit-logs',

  // -------------------------------------------------------------------------
  // Inventory Monitoring  (backend: /api/v1/admin/catalog/*)
  // -------------------------------------------------------------------------
  INVENTORY_OVERVIEW:              '/catalog/products?summary=true',
  INVENTORY_INSIGHTS:              '/catalog/products',
  INVENTORY_STOCKS:                '/catalog/products',
  INVENTORY_LOW_STOCK:             '/catalog/products',
  INVENTORY_MOVEMENTS:             '/catalog/products',
  INVENTORY_RECONCILIATIONS:       '/payments/reconciliation',
  INVENTORY_RECONCILIATION_RESOLVE: (id: string) => `/payments/${id}`,
  INVENTORY_DATA_QUALITY:          '/catalog/products',
  MERCHANT_COMPLAINTS:             '/support-tickets',
  MERCHANT_COMPLAINTS_BY_MERCHANT: (id: string) => `/support-tickets?merchantId=${id}`,
  MERCHANT_COMPLAINT_RESOLVE:      (_merchantId: string, complaintId: string) => `/support-tickets/${complaintId}/status`,
  MERCHANT_SUSPENSIONS:            '/merchants?status=SUSPENDED',
  MERCHANT_SUSPENSION_LOG:         (id: string) => `/merchants/${id}`,

  // -------------------------------------------------------------------------
  // Marketing Banners & Campaigns  (backend: /api/v1/admin/marketing/banners)
  // -------------------------------------------------------------------------
  MARKETING_BANNERS:               '/marketing/banners',
  MARKETING_BANNER_BY_ID:          (id: string) => `/marketing/banners/${id}`,

  // -------------------------------------------------------------------------
  // Customer Home Sections & Marketplace Categories
  // -------------------------------------------------------------------------
  HOME_SECTIONS:                   '/home-sections',
  HOME_SECTIONS_SEED_DEFAULTS:     '/home-sections/seed-defaults',
  HOME_SECTION_BY_ID:              (id: string) => `/home-sections/${id}`,
  HOME_SECTION_ITEMS:              (sectionId: string) => `/home-sections/${sectionId}/items`,
  HOME_SECTION_ITEM_BY_ID:         (itemId: string) => `/home-sections/items/${itemId}`,
  MARKETPLACE_CATEGORIES:          '/categories',
  MARKETPLACE_CATEGORY_BY_ID:      (id: string) => `/categories/${id}`,

  // -------------------------------------------------------------------------
  // Search  (not yet backed by a service — returns empty list)
  // -------------------------------------------------------------------------
  SEARCH: '/merchants',
} as const;
