export const environment = {
  production: false,
  staging: false,
  envName: 'development',
  apiBaseUrl: 'https://api.nukkadnow.logixspire.tech/api/v1/admin',
  realtimeWsUrl: 'wss://api.nukkadnow.logixspire.tech/api/v1/admin/realtime',
  sessionIdleTimeoutMinutes: 15,
  sessionWarningCountdownSeconds: 60,
  stepUpTicketTtlSeconds: 300,
  mfaChallengeTimeoutSeconds: 180,
  defaultLocality: 'Nagpur',
  defaultCoordinates: {
    lat: 21.1458,
    lng: 79.0882,
  },
  piiMaskingEnabled: true,
  strictAuditEnforcement: true,
};
