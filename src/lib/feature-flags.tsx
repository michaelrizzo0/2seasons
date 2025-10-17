/**
 * Feature Flags System
 * Centralized feature flag management for gradual rollouts and A/B testing
 */

import React from 'react';
import { logger } from './logger';

/**
 * Feature Flag Definitions
 */
export enum FeatureFlag {
  // Core Features
  ONLINE_BOOKING = 'online_booking',
  PAYMENT_PROCESSING = 'payment_processing',
  SMS_NOTIFICATIONS = 'sms_notifications',
  EMAIL_NOTIFICATIONS = 'email_notifications',
  CALENDAR_SYNC = 'calendar_sync',
  INVOICE_PDF = 'invoice_pdf',
  CUSTOMER_PORTAL = 'customer_portal',
  TECHNICIAN_APP = 'technician_app',
  REPORTING = 'reporting',
  ANALYTICS = 'analytics',

  // Experimental Features
  AI_SCHEDULING = 'ai_scheduling',
  PREDICTIVE_MAINTENANCE = 'predictive_maintenance',
  VOICE_BOOKING = 'voice_booking',

  // Business Features
  LOYALTY_PROGRAM = 'loyalty_program',
  REFERRAL_PROGRAM = 'referral_program',
  SERVICE_CONTRACTS = 'service_contracts',
  EQUIPMENT_MONITORING = 'equipment_monitoring',

  // Admin Features
  ADVANCED_REPORTING = 'advanced_reporting',
  BULK_OPERATIONS = 'bulk_operations',
  API_ACCESS = 'api_access',
  WEBHOOK_MANAGEMENT = 'webhook_management',

  // Performance Features
  QUERY_CACHING = 'query_caching',
  IMAGE_OPTIMIZATION = 'image_optimization',
  CDN_ASSETS = 'cdn_assets',

  // Security Features
  TWO_FACTOR_AUTH = 'two_factor_auth',
  IP_WHITELISTING = 'ip_whitelisting',
  AUDIT_LOGGING = 'audit_logging',

  // Integration Features
  QUICKBOOKS_SYNC = 'quickbooks_sync',
  GOOGLE_CALENDAR_SYNC = 'google_calendar_sync',
  STRIPE_CONNECT = 'stripe_connect',
}

/**
 * Feature Flag Configuration
 */
interface FeatureFlagConfig {
  name: string;
  description: string;
  enabled: boolean;
  rolloutPercentage?: number; // 0-100
  enabledFor?: string[]; // User IDs or roles
  disabledFor?: string[]; // User IDs or roles
  minimumVersion?: string; // Minimum app version required
  environment?: ('development' | 'staging' | 'production')[];
  startDate?: Date;
  endDate?: Date;
}

/**
 * Feature Flag Configurations
 */
const featureFlagConfigs: Record<FeatureFlag, FeatureFlagConfig> = {
  // Core Features (All enabled by default)
  [FeatureFlag.ONLINE_BOOKING]: {
    name: 'Online Booking',
    description: 'Allow customers to book appointments online',
    enabled: getEnvBoolean('FEATURE_ONLINE_BOOKING', true),
  },
  [FeatureFlag.PAYMENT_PROCESSING]: {
    name: 'Payment Processing',
    description: 'Process payments through Stripe',
    enabled: getEnvBoolean('FEATURE_PAYMENT_PROCESSING', true),
  },
  [FeatureFlag.SMS_NOTIFICATIONS]: {
    name: 'SMS Notifications',
    description: 'Send SMS notifications via Twilio',
    enabled: getEnvBoolean('FEATURE_SMS_NOTIFICATIONS', true),
  },
  [FeatureFlag.EMAIL_NOTIFICATIONS]: {
    name: 'Email Notifications',
    description: 'Send email notifications via Resend',
    enabled: getEnvBoolean('FEATURE_EMAIL_NOTIFICATIONS', true),
  },
  [FeatureFlag.CALENDAR_SYNC]: {
    name: 'Calendar Sync',
    description: 'Sync appointments with external calendars',
    enabled: getEnvBoolean('FEATURE_CALENDAR_SYNC', true),
  },
  [FeatureFlag.INVOICE_PDF]: {
    name: 'Invoice PDF Generation',
    description: 'Generate PDF invoices',
    enabled: getEnvBoolean('FEATURE_INVOICE_PDF', true),
  },
  [FeatureFlag.CUSTOMER_PORTAL]: {
    name: 'Customer Portal',
    description: 'Customer self-service portal',
    enabled: getEnvBoolean('FEATURE_CUSTOMER_PORTAL', true),
  },
  [FeatureFlag.TECHNICIAN_APP]: {
    name: 'Technician Mobile App',
    description: 'Mobile app for technicians',
    enabled: getEnvBoolean('FEATURE_TECHNICIAN_APP', true),
  },
  [FeatureFlag.REPORTING]: {
    name: 'Reporting',
    description: 'Business intelligence and reporting',
    enabled: getEnvBoolean('FEATURE_REPORTING', true),
  },
  [FeatureFlag.ANALYTICS]: {
    name: 'Analytics',
    description: 'Analytics and tracking',
    enabled: getEnvBoolean('FEATURE_ANALYTICS', true),
  },

  // Experimental Features (Disabled by default)
  [FeatureFlag.AI_SCHEDULING]: {
    name: 'AI Scheduling',
    description: 'AI-powered intelligent scheduling optimization',
    enabled: getEnvBoolean('FEATURE_AI_SCHEDULING', false),
    rolloutPercentage: 10, // 10% rollout
    environment: ['development', 'staging'],
  },
  [FeatureFlag.PREDICTIVE_MAINTENANCE]: {
    name: 'Predictive Maintenance',
    description: 'Predict equipment failures before they happen',
    enabled: getEnvBoolean('FEATURE_PREDICTIVE_MAINTENANCE', false),
    rolloutPercentage: 5, // 5% rollout
    environment: ['development', 'staging'],
  },
  [FeatureFlag.VOICE_BOOKING]: {
    name: 'Voice Booking',
    description: 'Book appointments via voice commands',
    enabled: getEnvBoolean('FEATURE_VOICE_BOOKING', false),
    environment: ['development'],
  },

  // Business Features
  [FeatureFlag.LOYALTY_PROGRAM]: {
    name: 'Loyalty Program',
    description: 'Customer loyalty rewards program',
    enabled: getEnvBoolean('FEATURE_LOYALTY_PROGRAM', false),
  },
  [FeatureFlag.REFERRAL_PROGRAM]: {
    name: 'Referral Program',
    description: 'Customer referral incentives',
    enabled: getEnvBoolean('FEATURE_REFERRAL_PROGRAM', false),
  },
  [FeatureFlag.SERVICE_CONTRACTS]: {
    name: 'Service Contracts',
    description: 'Recurring service contracts',
    enabled: getEnvBoolean('FEATURE_SERVICE_CONTRACTS', false),
  },
  [FeatureFlag.EQUIPMENT_MONITORING]: {
    name: 'Equipment Monitoring',
    description: 'Real-time equipment monitoring',
    enabled: getEnvBoolean('FEATURE_EQUIPMENT_MONITORING', false),
  },

  // Admin Features
  [FeatureFlag.ADVANCED_REPORTING]: {
    name: 'Advanced Reporting',
    description: 'Advanced reporting and analytics',
    enabled: getEnvBoolean('FEATURE_ADVANCED_REPORTING', false),
    enabledFor: ['admin', 'manager'],
  },
  [FeatureFlag.BULK_OPERATIONS]: {
    name: 'Bulk Operations',
    description: 'Bulk data operations',
    enabled: getEnvBoolean('FEATURE_BULK_OPERATIONS', false),
    enabledFor: ['admin'],
  },
  [FeatureFlag.API_ACCESS]: {
    name: 'API Access',
    description: 'RESTful API access',
    enabled: getEnvBoolean('FEATURE_API_ACCESS', false),
  },
  [FeatureFlag.WEBHOOK_MANAGEMENT]: {
    name: 'Webhook Management',
    description: 'Webhook configuration and management',
    enabled: getEnvBoolean('FEATURE_WEBHOOK_MANAGEMENT', false),
    enabledFor: ['admin'],
  },

  // Performance Features
  [FeatureFlag.QUERY_CACHING]: {
    name: 'Query Caching',
    description: 'Redis-based query caching',
    enabled: getEnvBoolean('FEATURE_QUERY_CACHING', true),
  },
  [FeatureFlag.IMAGE_OPTIMIZATION]: {
    name: 'Image Optimization',
    description: 'Automatic image optimization',
    enabled: getEnvBoolean('FEATURE_IMAGE_OPTIMIZATION', true),
  },
  [FeatureFlag.CDN_ASSETS]: {
    name: 'CDN Assets',
    description: 'Serve static assets from CDN',
    enabled: getEnvBoolean('FEATURE_CDN_ASSETS', true),
    environment: ['staging', 'production'],
  },

  // Security Features
  [FeatureFlag.TWO_FACTOR_AUTH]: {
    name: 'Two-Factor Authentication',
    description: '2FA for enhanced security',
    enabled: getEnvBoolean('FEATURE_TWO_FACTOR_AUTH', true),
  },
  [FeatureFlag.IP_WHITELISTING]: {
    name: 'IP Whitelisting',
    description: 'Restrict access by IP address',
    enabled: getEnvBoolean('FEATURE_IP_WHITELISTING', false),
    environment: ['production'],
  },
  [FeatureFlag.AUDIT_LOGGING]: {
    name: 'Audit Logging',
    description: 'Comprehensive audit logging',
    enabled: getEnvBoolean('FEATURE_AUDIT_LOGGING', true),
  },

  // Integration Features
  [FeatureFlag.QUICKBOOKS_SYNC]: {
    name: 'QuickBooks Sync',
    description: 'Sync with QuickBooks accounting',
    enabled: getEnvBoolean('FEATURE_QUICKBOOKS_SYNC', false),
  },
  [FeatureFlag.GOOGLE_CALENDAR_SYNC]: {
    name: 'Google Calendar Sync',
    description: 'Sync with Google Calendar',
    enabled: getEnvBoolean('FEATURE_GOOGLE_CALENDAR_SYNC', false),
  },
  [FeatureFlag.STRIPE_CONNECT]: {
    name: 'Stripe Connect',
    description: 'Multi-vendor payment processing',
    enabled: getEnvBoolean('FEATURE_STRIPE_CONNECT', false),
  },
};

/**
 * Feature Flag Manager
 */
export class FeatureFlagManager {
  private static instance: FeatureFlagManager;
  private configs: Record<FeatureFlag, FeatureFlagConfig>;
  private overrides: Map<string, boolean> = new Map();

  private constructor() {
    this.configs = featureFlagConfigs;
    this.loadOverrides();
  }

  public static getInstance(): FeatureFlagManager {
    if (!FeatureFlagManager.instance) {
      FeatureFlagManager.instance = new FeatureFlagManager();
    }
    return FeatureFlagManager.instance;
  }

  /**
   * Check if a feature is enabled
   */
  public isEnabled(
    flag: FeatureFlag,
    context?: {
      userId?: string;
      userRole?: string;
      version?: string;
    }
  ): boolean {
    // Check for override
    const overrideKey = context?.userId
      ? `${flag}:${context.userId}`
      : flag.toString();

    if (this.overrides.has(overrideKey)) {
      return this.overrides.get(overrideKey)!;
    }

    const config = this.configs[flag];

    // Check if feature exists
    if (!config) {
      logger.warn(`Feature flag not found: ${flag}`);
      return false;
    }

    // Check base enabled status
    if (!config.enabled) {
      return false;
    }

    // Check environment
    if (config.environment && config.environment.length > 0) {
      const currentEnv = process.env.NODE_ENV as
        | 'development'
        | 'staging'
        | 'production';
      if (!config.environment.includes(currentEnv)) {
        return false;
      }
    }

    // Check date range
    if (config.startDate && new Date() < config.startDate) {
      return false;
    }
    if (config.endDate && new Date() > config.endDate) {
      return false;
    }

    // Check minimum version
    if (
      config.minimumVersion &&
      context?.version &&
      !this.isVersionGreaterOrEqual(context.version, config.minimumVersion)
    ) {
      return false;
    }

    // Check role-based access
    if (context?.userRole) {
      if (
        config.disabledFor &&
        config.disabledFor.includes(context.userRole)
      ) {
        return false;
      }
      if (
        config.enabledFor &&
        config.enabledFor.length > 0 &&
        !config.enabledFor.includes(context.userRole)
      ) {
        return false;
      }
    }

    // Check user-specific access
    if (context?.userId) {
      if (config.disabledFor && config.disabledFor.includes(context.userId)) {
        return false;
      }
      if (
        config.enabledFor &&
        config.enabledFor.length > 0 &&
        !config.enabledFor.includes(context.userId)
      ) {
        // If specific users are listed but this user isn't one of them,
        // fall through to rollout percentage check
      }
    }

    // Check rollout percentage
    if (config.rolloutPercentage !== undefined && context?.userId) {
      const userHash = this.hashString(context.userId);
      const percentage = userHash % 100;
      return percentage < config.rolloutPercentage;
    }

    return true;
  }

  /**
   * Enable a feature flag
   */
  public enable(flag: FeatureFlag, userId?: string): void {
    const key = userId ? `${flag}:${userId}` : flag.toString();
    this.overrides.set(key, true);
    this.saveOverrides();

    logger.info(`Feature flag enabled: ${flag}`, { userId });
  }

  /**
   * Disable a feature flag
   */
  public disable(flag: FeatureFlag, userId?: string): void {
    const key = userId ? `${flag}:${userId}` : flag.toString();
    this.overrides.set(key, false);
    this.saveOverrides();

    logger.info(`Feature flag disabled: ${flag}`, { userId });
  }

  /**
   * Remove feature flag override
   */
  public removeOverride(flag: FeatureFlag, userId?: string): void {
    const key = userId ? `${flag}:${userId}` : flag.toString();
    this.overrides.delete(key);
    this.saveOverrides();

    logger.info(`Feature flag override removed: ${flag}`, { userId });
  }

  /**
   * Get all feature flags and their status
   */
  public getAll(context?: {
    userId?: string;
    userRole?: string;
    version?: string;
  }): Record<FeatureFlag, boolean> {
    const result: Partial<Record<FeatureFlag, boolean>> = {};

    for (const flag of Object.values(FeatureFlag)) {
      result[flag] = this.isEnabled(flag, context);
    }

    return result as Record<FeatureFlag, boolean>;
  }

  /**
   * Get feature flag configuration
   */
  public getConfig(flag: FeatureFlag): FeatureFlagConfig | undefined {
    return this.configs[flag];
  }

  /**
   * Update feature flag configuration
   */
  public updateConfig(
    flag: FeatureFlag,
    updates: Partial<FeatureFlagConfig>
  ): void {
    this.configs[flag] = { ...this.configs[flag], ...updates };
    logger.info(`Feature flag config updated: ${flag}`, updates);
  }

  /**
   * Load overrides from storage (localStorage in browser, file in Node.js)
   */
  private loadOverrides(): void {
    try {
      if (typeof window !== 'undefined') {
        // Browser environment
        const stored = localStorage.getItem('feature_flag_overrides');
        if (stored) {
          const overrides = JSON.parse(stored);
          this.overrides = new Map(Object.entries(overrides));
        }
      }
      // Node.js environment - could load from file or database
    } catch (error) {
      logger.error({ error }, 'Failed to load feature flag overrides');
    }
  }

  /**
   * Save overrides to storage
   */
  private saveOverrides(): void {
    try {
      if (typeof window !== 'undefined') {
        // Browser environment
        const overrides = Object.fromEntries(this.overrides);
        localStorage.setItem('feature_flag_overrides', JSON.stringify(overrides));
      }
      // Node.js environment - could save to file or database
    } catch (error) {
      logger.error({ error }, 'Failed to save feature flag overrides');
    }
  }

  /**
   * Hash string to number for percentage rollout
   */
  private hashString(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash);
  }

  /**
   * Compare version strings
   */
  private isVersionGreaterOrEqual(version: string, minVersion: string): boolean {
    const v1Parts = version.split('.').map(Number);
    const v2Parts = minVersion.split('.').map(Number);

    for (let i = 0; i < Math.max(v1Parts.length, v2Parts.length); i++) {
      const v1Part = v1Parts[i] || 0;
      const v2Part = v2Parts[i] || 0;

      if (v1Part > v2Part) return true;
      if (v1Part < v2Part) return false;
    }

    return true;
  }
}

/**
 * Helper function to get boolean from environment variable
 */
function getEnvBoolean(key: string, defaultValue: boolean): boolean {
  const value = process.env[key];
  if (value === undefined) return defaultValue;
  return value === 'true' || value === '1';
}

/**
 * Global feature flag manager instance
 */
export const featureFlags = FeatureFlagManager.getInstance();

/**
 * React Hook for feature flags
 */
export function useFeatureFlag(
  flag: FeatureFlag,
  context?: {
    userId?: string;
    userRole?: string;
    version?: string;
  }
): boolean {
  return featureFlags.isEnabled(flag, context);
}

/**
 * Higher-order component for feature flags
 */
export function withFeatureFlag<P extends object>(
  Component: React.ComponentType<P>,
  flag: FeatureFlag,
  fallback?: React.ReactNode
) {
  return function WithFeatureFlag(props: P) {
    const isEnabled = useFeatureFlag(flag);

    if (!isEnabled) {
      return <>{fallback || null}</>;
    }

    return <Component {...props} />;
  };
}

/**
 * Export all feature flags
 */
export default featureFlags;
