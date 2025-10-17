import { logger } from '@/lib/logger';
// =====================================================
// INTEGRATION CONFIGURATION MANAGEMENT
// Central configuration for all integrations
// =====================================================

import type {
  IntegrationProvider,
  OAuthConfig,
  RetryConfig,
} from './types';

// Environment variable helpers
const getEnvVar = (key: string, defaultValue?: string): string => {
  const value = process.env[key];
  if (!value && !defaultValue) {
    logger.warn(`Missing environment variable: ${key}`);
  }
  return value || defaultValue || '';
};

// Base URLs
const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

// OAuth Configurations
export const OAUTH_CONFIGS: Record<IntegrationProvider, OAuthConfig | null> = {
  quickbooks: {
    clientId: getEnvVar('QUICKBOOKS_CLIENT_ID'),
    clientSecret: getEnvVar('QUICKBOOKS_CLIENT_SECRET'),
    redirectUri: `${BASE_URL}/api/integrations/quickbooks/oauth`,
    authorizationUrl: 'https://appcenter.intuit.com/connect/oauth2',
    tokenUrl: 'https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer',
    scopes: [
      'com.intuit.quickbooks.accounting',
      'com.intuit.quickbooks.payment',
    ],
  },
  'google-calendar': {
    clientId: getEnvVar('GOOGLE_CLIENT_ID'),
    clientSecret: getEnvVar('GOOGLE_CLIENT_SECRET'),
    redirectUri: `${BASE_URL}/api/integrations/google-calendar/oauth`,
    authorizationUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    scopes: [
      'https://www.googleapis.com/auth/calendar',
      'https://www.googleapis.com/auth/calendar.events',
    ],
  },
  slack: {
    clientId: getEnvVar('SLACK_CLIENT_ID'),
    clientSecret: getEnvVar('SLACK_CLIENT_SECRET'),
    redirectUri: `${BASE_URL}/api/integrations/slack/oauth`,
    authorizationUrl: 'https://slack.com/oauth/v2/authorize',
    tokenUrl: 'https://slack.com/api/oauth.v2.access',
    scopes: [
      'chat:write',
      'chat:write.public',
      'channels:read',
      'users:read',
    ],
  },
  zapier: null, // No OAuth required
  weather: null, // API key based
};

// API Configurations
export const API_CONFIGS = {
  quickbooks: {
    baseUrl:
      process.env.QUICKBOOKS_ENVIRONMENT === 'production'
        ? 'https://quickbooks.api.intuit.com/v3'
        : 'https://sandbox-quickbooks.api.intuit.com/v3',
    apiVersion: 'v3',
    minorVersion: '65',
  },
  googleCalendar: {
    baseUrl: 'https://www.googleapis.com/calendar/v3',
    apiVersion: 'v3',
  },
  slack: {
    baseUrl: 'https://slack.com/api',
    apiVersion: 'v1',
  },
  weather: {
    baseUrl: 'https://api.openweathermap.org/data/2.5',
    apiKey: getEnvVar('OPENWEATHER_API_KEY'),
    units: 'imperial', // Fahrenheit
  },
};

// Retry Configurations
export const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: 3,
  initialDelayMs: 1000,
  maxDelayMs: 30000,
  backoffMultiplier: 2,
};

export const RETRY_CONFIGS: Record<IntegrationProvider, RetryConfig> = {
  quickbooks: {
    maxRetries: 5,
    initialDelayMs: 2000,
    maxDelayMs: 60000,
    backoffMultiplier: 2,
  },
  'google-calendar': {
    maxRetries: 3,
    initialDelayMs: 1000,
    maxDelayMs: 30000,
    backoffMultiplier: 2,
  },
  zapier: {
    maxRetries: 3,
    initialDelayMs: 1000,
    maxDelayMs: 30000,
    backoffMultiplier: 2,
  },
  slack: {
    maxRetries: 2,
    initialDelayMs: 500,
    maxDelayMs: 10000,
    backoffMultiplier: 2,
  },
  weather: {
    maxRetries: 3,
    initialDelayMs: 1000,
    maxDelayMs: 30000,
    backoffMultiplier: 2,
  },
};

// Rate Limit Configurations
export const RATE_LIMITS = {
  quickbooks: {
    requestsPerMinute: 30,
    requestsPerDay: 5000,
  },
  googleCalendar: {
    requestsPerSecond: 10,
    requestsPerDay: 1000000,
  },
  slack: {
    requestsPerMinute: 1,
    burstLimit: 100,
  },
  weather: {
    requestsPerMinute: 60,
    requestsPerMonth: 1000000,
  },
};

// Webhook Configurations
export const WEBHOOK_CONFIGS = {
  quickbooks: {
    verifierToken: getEnvVar('QUICKBOOKS_WEBHOOK_TOKEN'),
    expirationDays: 180,
  },
  googleCalendar: {
    expirationHours: 24 * 7, // 7 days
    renewBeforeHours: 24, // Renew 1 day before expiration
  },
  zapier: {
    signatureHeader: 'X-Zapier-Signature',
  },
};

// Sync Configurations
export const SYNC_CONFIGS = {
  quickbooks: {
    defaultFrequencyMinutes: 60,
    entities: ['customers', 'invoices', 'payments'],
    batchSize: 100,
  },
  googleCalendar: {
    defaultFrequencyMinutes: 15,
    entities: ['events'],
    batchSize: 250,
    lookAheadDays: 90,
  },
  weather: {
    forecastDays: 7,
    alertCheckMinutes: 15,
    cacheMinutes: 30,
  },
};

// Provider Display Names
export const PROVIDER_NAMES: Record<IntegrationProvider, string> = {
  quickbooks: 'QuickBooks Online',
  'google-calendar': 'Google Calendar',
  zapier: 'Zapier',
  slack: 'Slack',
  weather: 'Weather Service',
};

// Provider Descriptions
export const PROVIDER_DESCRIPTIONS: Record<IntegrationProvider, string> = {
  quickbooks: 'Sync customers, invoices, and payments with QuickBooks Online',
  'google-calendar':
    'Automatically sync bookings to technician calendars in Google Calendar',
  zapier: 'Connect 2Seasons to thousands of apps via Zapier webhooks',
  slack: 'Send real-time notifications to your team Slack channels',
  weather:
    'Get weather forecasts and severe weather alerts for service areas',
};

// Zapier Trigger Events
export const ZAPIER_EVENTS = [
  'customer.created',
  'customer.updated',
  'booking.confirmed',
  'booking.completed',
  'booking.cancelled',
  'invoice.paid',
  'invoice.overdue',
  'review.submitted',
  'review.approved',
  'service_request.created',
  'service_request.completed',
  'payment.received',
  'payment.failed',
  'employee.onboarded',
  'work_order.completed',
] as const;

export type ZapierEvent = (typeof ZAPIER_EVENTS)[number];

// Slack Notification Templates
export const SLACK_NOTIFICATION_TYPES = [
  'emergency_service',
  'high_priority_booking',
  'negative_review',
  'payment_failed',
  'slo_violation',
  'system_alert',
] as const;

export type SlackNotificationType = (typeof SLACK_NOTIFICATION_TYPES)[number];

// Weather Alert Severities
export const WEATHER_ALERT_SEVERITIES = ['minor', 'moderate', 'severe', 'extreme'] as const;

export type WeatherAlertSeverity = (typeof WEATHER_ALERT_SEVERITIES)[number];

// Error Code Mappings
export const ERROR_CODE_MAPPINGS: Record<
  string,
  { type: string; message: string; retryable: boolean }
> = {
  // QuickBooks
  '401': {
    type: 'auth_error',
    message: 'Authentication expired. Please reconnect.',
    retryable: false,
  },
  '429': {
    type: 'rate_limit',
    message: 'Rate limit exceeded. Please try again later.',
    retryable: true,
  },
  '3200': {
    type: 'validation_error',
    message: 'Invalid data format.',
    retryable: false,
  },

  // Google Calendar
  'invalid_grant': {
    type: 'auth_error',
    message: 'Token has been revoked. Please reconnect.',
    retryable: false,
  },
  'quotaExceeded': {
    type: 'rate_limit',
    message: 'Quota exceeded. Please try again later.',
    retryable: true,
  },

  // Slack
  'invalid_auth': {
    type: 'auth_error',
    message: 'Invalid authentication token.',
    retryable: false,
  },
  'rate_limited': {
    type: 'rate_limit',
    message: 'Rate limited. Please slow down.',
    retryable: true,
  },

  // Generic
  ECONNREFUSED: {
    type: 'network_error',
    message: 'Connection refused. Service may be down.',
    retryable: true,
  },
  ETIMEDOUT: {
    type: 'network_error',
    message: 'Request timed out.',
    retryable: true,
  },
};

// Token Refresh Buffer
export const TOKEN_REFRESH_BUFFER_MINUTES = 5;

// Health Check Configuration
export const HEALTH_CHECK_CONFIG = {
  intervalMinutes: 30,
  timeoutMs: 10000,
  failureThreshold: 3,
};

// Get configuration for a specific provider
export function getProviderConfig(provider: IntegrationProvider) {
  return {
    oauth: OAUTH_CONFIGS[provider],
    api: (API_CONFIGS as any)[provider.replace('-', '')],
    retry: RETRY_CONFIGS[provider],
    rateLimit: (RATE_LIMITS as any)[provider.replace('-', '')],
    webhook: (WEBHOOK_CONFIGS as any)[provider.replace('-', '')],
    sync: (SYNC_CONFIGS as any)[provider.replace('-', '')],
    displayName: PROVIDER_NAMES[provider],
    description: PROVIDER_DESCRIPTIONS[provider],
  };
}

// Validate provider configuration
export function validateProviderConfig(provider: IntegrationProvider): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  const config = getProviderConfig(provider);

  if (config.oauth) {
    if (!config.oauth.clientId) {
      errors.push(`Missing client ID for ${provider}`);
    }
    if (!config.oauth.clientSecret) {
      errors.push(`Missing client secret for ${provider}`);
    }
  }

  if (provider === 'weather' && !API_CONFIGS.weather.apiKey) {
    errors.push('Missing OpenWeather API key');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

// Get all configured providers
export function getConfiguredProviders(): IntegrationProvider[] {
  return (Object.keys(OAUTH_CONFIGS) as IntegrationProvider[]).filter(
    (provider) => {
      const validation = validateProviderConfig(provider);
      return validation.valid;
    }
  );
}
