/**
 * Administrative Gateway API Endpoint Registry
 * Maps directly to backend API Gateway Admin BFF routes (/api/v1/admin/*)
 */
export const AdminEndpoints = {
  // Authentication & Session
  AUTH_LOGIN: '/auth/login',
  AUTH_MFA_CHALLENGE: '/auth/mfa/challenge',
  AUTH_MFA_VERIFY: '/auth/mfa/verify',
  AUTH_STEP_UP_REQUEST: '/auth/step-up/request',
  AUTH_STEP_UP_VERIFY: '/auth/step-up/verify',
  AUTH_REFRESH: '/auth/session/refresh',
  AUTH_LOGOUT: '/auth/session/logout',
  AUTH_ME: '/auth/me',

  // Overview & Analytics
  OVERVIEW: '/overview',
  ANALYTICS: '/analytics',

  // Merchants & Outlets
  MERCHANTS_OVERVIEW: '/merchants/overview',
  MERCHANTS: '/merchants',
  MERCHANT_BY_ID: (id: string) => `/merchants/${id}`,
  MERCHANT_SUSPEND: (id: string) => `/merchants/${id}/suspend`,
  MERCHANT_ACTIVATE: (id: string) => `/merchants/${id}/activate`,
  MERCHANT_KYC_DOCUMENTS: (id: string) => `/merchants/${id}/kyc`,
  MERCHANT_KYC_VERIFY: (id: string) => `/merchants/${id}/kyc/verify`,
  MERCHANT_KYC_REJECT: (id: string) => `/merchants/${id}/kyc/reject`,
  MERCHANT_VERIFICATION: '/merchant-verification',
  MERCHANT_VERIFICATION_OVERVIEW: '/merchant-verification/overview',
  MERCHANT_VERIFICATION_BY_ID: (id: string) => `/merchant-verification/${id}`,
  MERCHANT_VERIFICATION_APPROVE: (id: string) => `/merchant-verification/${id}/approve`,
  MERCHANT_VERIFICATION_REJECT: (id: string) => `/merchant-verification/${id}/reject`,
  MERCHANT_VERIFICATION_CHECKLIST: (id: string) => `/merchant-verification/${id}/checklist`,
  MERCHANT_VERIFICATION_REQUEST_INFO: (id: string) => `/merchant-verification/${id}/request-info`,
  MERCHANT_REQUESTS_OVERVIEW: '/merchants/requests/overview',
  MERCHANT_REQUESTS: '/merchants/requests',
  MERCHANT_REQUEST_BY_ID: (id: string) => `/merchants/requests/${id}`,
  MERCHANT_REQUEST_RESOLVE: (id: string) => `/merchants/requests/${id}/resolve`,
  MERCHANT_REQUEST_REJECT: (id: string) => `/merchants/requests/${id}/reject`,
  MERCHANT_REQUEST_INFO: (id: string) => `/merchants/requests/${id}/request-info`,
  OUTLETS: '/outlets',
  OUTLET_BY_ID: (id: string) => `/outlets/${id}`,
  OUTLET_CAPACITY_OVERRIDE: (id: string) => `/outlets/${id}/capacity/override`,

  // Localities & Zones (Nagpur Pilot)
  LOCALITIES: '/localities',
  LOCALITY_BY_ID: (id: string) => `/localities/${id}`,
  LOCALITY_GEOFENCES: '/localities/geofences',

  // Catalog & Categories
  CATEGORIES: '/categories',
  CATALOG_ITEMS: '/catalog/items',
  CATALOGUE_MODERATION: '/catalogue-moderation',
  CATALOG_ATTRIBUTES: '/catalog/attributes',
  CATALOG_VARIANTS: '/catalog/variants',
  CATALOG_MODERATION_QUEUE: '/catalog/moderation/pending',
  CATALOG_MODERATE_ITEM: (id: string) => `/catalog/items/${id}/moderate`,

  // Orders & Interventions
  ORDERS_OVERVIEW: '/orders/overview',
  ORDERS: '/orders',
  ORDERS_ISSUES: '/orders/issues',
  ORDERS_CANCELLATIONS: '/orders/cancellations',
  ORDER_BY_ID: (id: string) => `/orders/${id}`,
  ORDER_TIMELINE: (id: string) => `/orders/${id}/timeline`,
  ORDER_FORCE_CANCEL: (id: string) => `/orders/${id}/force-cancel`,

  // Payments, Refunds & Settlements
  PAYMENTS: '/payments',
  PAYMENT_BY_ID: (id: string) => `/payments/${id}`,
  PAYOUTS: '/payments/payouts',
  COMMISSIONS: '/plans-pricing/commissions',
  PAYMENT_WEBHOOKS_FAILED: '/payments/webhooks/failed',
  PAYMENT_WEBHOOK_REPLAY: (id: string) => `/payments/webhooks/${id}/replay`,
  REFUNDS: '/refunds',
  REFUND_APPROVE: (id: string) => `/refunds/${id}/approve`,
  REFUND_REJECT: (id: string) => `/refunds/${id}/reject`,

  // Subscriptions & SaaS Plans
  SUBSCRIPTIONS: '/subscriptions',
  PLANS: '/plans',

  // Support & Dispute Tickets
  SUPPORT_OVERVIEW: '/support/overview',
  SUPPORT_TICKETS: '/support/tickets',
  SUPPORT_TICKET_BY_ID: (id: string) => `/support/tickets/${id}`,
  SUPPORT_TICKET_MESSAGE: (id: string) => `/support/tickets/${id}/messages`,
  SUPPORT_TICKET_STATUS: (id: string) => `/support/tickets/${id}/status`,
  REVIEWS: '/reviews',
  REVIEW_MODERATE: (id: string) => `/reviews/${id}/moderate`,

  // System Health, Flags & Audit
  AUDIT_LOGS: '/audit/logs',
  AUDIT_PII_UNMASK: '/audit/unmask-pii',
  FEATURE_FLAGS: '/platform/feature-flags',
  FEATURE_FLAG_TOGGLE: (key: string) => `/platform/feature-flags/${key}/toggle`,
  SYSTEM_HEALTH: '/platform/health',
  PLATFORM_USERS: '/platform/users',
  PLATFORM_ROLES: '/platform/roles',
  PLATFORM_PERMISSIONS: '/platform/permissions',
  PLATFORM_CITIES: '/platform/cities',
  AUTH_SWITCH_ROLE: '/auth/switch-role',

  // Sprint 6: Global Omni-Search, Geo Hierarchy, Personas & Profile
  SEARCH: '/search',
  GEO_HIERARCHY: '/geo/hierarchy',
  GEO_COUNTRIES: '/geo/countries',
  GEO_STATES: '/geo/states',
  GEO_DISTRICTS: '/geo/districts',
  GEO_IMPORT_GEOJSON: '/geo/import-geojson',
  GEO_SERVICEABLE_AREAS: '/geo/serviceable-areas',
  GEO_SERVICEABLE_CITY_STATUS: (id: string) => `/geo/serviceable-areas/cities/${id}/status`,
  GEO_SERVICEABLE_LOCALITY_STATUS: (id: string) => `/geo/serviceable-areas/localities/${id}`,
  GEO_SERVICEABLE_LOCALITIES: '/geo/serviceable-areas/localities',
  GEO_CITY_COVERAGE: (cityId: string) => `/geo/city-coverage/${cityId}`,
  GEO_AREA_MAPPING: (cityId: string) => `/geo/area-mapping/${cityId}`,
  GEO_IMPORT_BATCHES: '/geo/import/batches',
  GEO_IMPORT_PREVIEW: '/geo/import/preview',
  GEO_IMPORT_COMMIT: '/geo/import/commit',
  OVERVIEW_PERSONAS: '/overview/personas',
  PROFILE_ME: '/me',
  PROFILE_CHANGE_PASSWORD: '/me/change-password',
  PROFILE_SESSIONS: '/me/sessions',
  PROFILE_ACTIVITY: '/me/activity',

  // Sprint 7: Inventory Telemetry & Merchant Governance
  INVENTORY_OVERVIEW: '/inventory/overview',
  INVENTORY_INSIGHTS: '/inventory/insights',
  INVENTORY_STOCKS: '/inventory/stocks',
  INVENTORY_LOW_STOCK: '/inventory/low-stock',
  INVENTORY_MOVEMENTS: '/inventory/movements',
  INVENTORY_RECONCILIATIONS: '/inventory/reconciliations',
  INVENTORY_RECONCILIATION_RESOLVE: (id: string) => `/inventory/reconciliations/${id}/resolve`,
  INVENTORY_DATA_QUALITY: '/inventory/data-quality',
  MERCHANT_COMPLAINTS: '/merchants/complaints',
  MERCHANT_COMPLAINTS_BY_MERCHANT: (id: string) => `/merchants/${id}/complaints`,
  MERCHANT_COMPLAINT_RESOLVE: (merchantId: string, complaintId: string) => `/merchants/${merchantId}/complaints/${complaintId}/resolve`,
  MERCHANT_SUSPENSIONS: '/merchants/suspensions',
  MERCHANT_SUSPENSION_LOG: (id: string) => `/merchants/${id}/suspension-log`,

  // Sprint 8: Customer Directory & Helpdesk Pro
  CUSTOMERS_OVERVIEW: '/customers/overview',
  CUSTOMERS: '/customers',
  CUSTOMERS_SEGMENTS_OVERVIEW: '/customers/segments/overview',
  CUSTOMERS_SEGMENTS: '/customers/segments',
  CUSTOMERS_SEGMENT_BY_ID: (id: string) => `/customers/segments/${id}`,
  CUSTOMER_BY_ID: (id: string) => `/customers/${id}`,
  CUSTOMER_UNMASK_PII: (id: string) => `/customers/${id}/unmask-pii`,
  CUSTOMER_ORDERS: (id: string) => `/customers/${id}/orders`,
  CUSTOMER_UPDATE_STATUS: (id: string) => `/customers/${id}/status`,

  // Sprint 15: Customer Accounts & Mobile Verification / KYC
  CUSTOMERS_VERIFICATION_OVERVIEW: '/customers/verification/overview',
  CUSTOMERS_VERIFICATION: '/customers/verification',
  CUSTOMERS_VERIFICATION_BY_ID: (id: string) => `/customers/verification/${id}`,
  CUSTOMERS_KYC_OVERVIEW: '/customers/kyc/overview',
  CUSTOMERS_KYC: '/customers/kyc',
  CUSTOMERS_KYC_APPROVE: (id: string) => `/customers/kyc/${id}/approve`,
  CUSTOMERS_KYC_REJECT: (id: string) => `/customers/kyc/${id}/reject`,
  CUSTOMERS_KYC_REQUEST_INFO: (id: string) => `/customers/kyc/${id}/request-info`,
  CUSTOMERS_KYC_REVERIFY: (id: string) => `/customers/kyc/${id}/reverify`,
  CUSTOMERS_FLAG: (id: string) => `/customers/${id}/flag`,
  CUSTOMERS_BLOCK: (id: string) => `/customers/${id}/block`,
  CUSTOMERS_SEND_NOTIFICATION: (id: string) => `/customers/${id}/send-notification`,
  CUSTOMERS_LOYALTY_POINTS: (id: string) => `/customers/${id}/loyalty-points`,

  // Sprint 16: Loyalty & Rewards
  CUSTOMERS_LOYALTY_OVERVIEW: '/customers/loyalty/overview',
  CUSTOMERS_LOYALTY_PROGRAMS: '/customers/loyalty/programs',
  CUSTOMERS_LOYALTY_PROGRAM_BY_ID: (id: string) => `/customers/loyalty/programs/${id}`,
  CUSTOMERS_LOYALTY_RULES: '/customers/loyalty/rules',
  CUSTOMERS_LOYALTY_CATALOG: '/customers/loyalty/catalog',
  CUSTOMERS_LOYALTY_TIERS: '/customers/loyalty/tiers',
  CUSTOMERS_LOYALTY_REDEMPTIONS: '/customers/loyalty/redemptions',
  CUSTOMERS_LOYALTY_REDEEM: '/customers/loyalty/redeem',

  // Sprint 9: Commerce Scheduling, QR Counter POS & Disputes
  ORDERS_QR_MONITORING: '/orders/qr-monitoring',
  ORDERS_PRE_ORDERS: '/orders/pre-orders',
  ORDERS_CAPACITY_MONITORING: '/orders/capacity-monitoring',
  ORDERS_CAPACITY_THROTTLE: (outletId: string) => `/orders/capacity-throttle/${outletId}`,
  ORDERS_DISPUTES: '/orders/disputes',
  ORDER_LIFECYCLE_TIMELINE: (id: string) => `/orders/${id}/lifecycle`,
  CATALOG_RESTRICTED_POLICIES: '/catalog/restricted-policies',
  CATALOG_REPORTED_ITEMS: '/catalog/reported-items',

  // Sprint 10: Fiduciary, Compliance & Governance
  FINANCE_INVOICES: '/finance/invoices',
  FINANCE_GST_REPORTS: '/finance/gst-reports',
  FINANCE_GATEWAY_FAILURES: '/finance/gateway-failures',
  FINANCE_AUDIT_LOG: '/finance/audit-log',
  SUBSCRIPTIONS_PAYMENTS: '/subscriptions/payments',
  SUBSCRIPTIONS_RENEWALS: '/subscriptions/renewals',
  SUBSCRIPTIONS_COUPONS: '/subscriptions/coupons',
  SUBSCRIPTIONS_CHURN_ANALYTICS: '/subscriptions/churn-analytics',
  SYSTEM_GATEWAY_PING: '/system/gateway-ping',
  SYSTEM_SIEM_ALERTS: '/system/siem-alerts',
} as const;
