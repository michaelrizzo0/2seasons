// =====================================================
// SHARED INTEGRATION TYPES
// TypeScript types for all integration systems
// =====================================================

// Provider types
export type IntegrationProvider =
  | 'quickbooks'
  | 'google-calendar'
  | 'zapier'
  | 'slack'
  | 'weather';

// Connection status
export type ConnectionStatus =
  | 'active'
  | 'disconnected'
  | 'error'
  | 'expired'
  | 'revoked';

export type HealthStatus = 'healthy' | 'warning' | 'error' | 'unknown';

// Sync types
export type SyncType = 'full' | 'incremental' | 'manual' | 'automatic' | 'realtime';
export type SyncDirection = 'inbound' | 'outbound' | 'bidirectional';
export type SyncStatus =
  | 'pending'
  | 'running'
  | 'completed'
  | 'failed'
  | 'partial'
  | 'cancelled';

// Entity types
export type EntityType =
  | 'customer'
  | 'invoice'
  | 'payment'
  | 'booking'
  | 'employee'
  | 'service'
  | 'product'
  | 'review';

// Webhook status
export type WebhookStatus = 'active' | 'paused' | 'failed' | 'expired' | 'deleted';

// Error types
export type ErrorType =
  | 'auth_error'
  | 'rate_limit'
  | 'network_error'
  | 'validation_error'
  | 'sync_error'
  | 'webhook_error'
  | 'api_error'
  | 'unknown_error';

// Integration Connection
export interface IntegrationConnection {
  id: string;
  provider: IntegrationProvider;
  company_id?: string;
  user_id?: string;

  // OAuth
  access_token?: string;
  refresh_token?: string;
  token_type: string;
  expires_at?: string;
  scope?: string;

  // Metadata
  connection_metadata: Record<string, any>;
  external_account_id?: string;
  external_account_name?: string;

  // Status
  status: ConnectionStatus;
  last_sync_at?: string;
  last_error?: string;
  error_count: number;

  // Health
  health_status: HealthStatus;
  health_checked_at?: string;

  // Timestamps
  created_at: string;
  updated_at: string;
  connected_at: string;
  disconnected_at?: string;
}

// Integration Sync Log
export interface IntegrationSyncLog {
  id: string;
  connection_id: string;
  provider: IntegrationProvider;

  // Sync details
  sync_type: SyncType;
  sync_direction: SyncDirection;
  entity_type?: EntityType;

  // Status
  status: SyncStatus;

  // Metrics
  records_processed: number;
  records_succeeded: number;
  records_failed: number;
  records_skipped: number;

  // Timing
  started_at: string;
  completed_at?: string;
  duration_ms?: number;

  // Details
  sync_metadata: Record<string, any>;
  error_details?: Record<string, any>;

  created_at: string;
}

// Integration Webhook
export interface IntegrationWebhook {
  id: string;
  connection_id: string;
  provider: IntegrationProvider;

  // Configuration
  webhook_id?: string;
  callback_url: string;
  events: string[];
  secret?: string;

  // Status
  status: WebhookStatus;

  // Delivery tracking
  last_delivery_at?: string;
  last_delivery_status?: string;
  total_deliveries: number;
  failed_deliveries: number;

  // Metadata
  webhook_metadata: Record<string, any>;

  // Timestamps
  created_at: string;
  updated_at: string;
  expires_at?: string;
}

// Integration Error
export interface IntegrationError {
  id: string;
  connection_id: string;
  sync_log_id?: string;
  provider: IntegrationProvider;

  // Error details
  error_type: ErrorType;
  error_code?: string;
  error_message: string;
  error_stack?: string;

  // Context
  operation?: string;
  entity_type?: EntityType;
  entity_id?: string;

  // Request/Response
  request_data?: Record<string, any>;
  response_data?: Record<string, any>;

  // Resolution
  status: 'open' | 'investigating' | 'resolved' | 'ignored';
  resolved_at?: string;
  resolution_notes?: string;

  // Metadata
  error_metadata: Record<string, any>;

  // Timestamps
  created_at: string;
  updated_at: string;
}

// Integration Mapping
export interface IntegrationMapping {
  id: string;
  connection_id: string;
  provider: IntegrationProvider;

  // Mapping
  entity_type: EntityType;
  internal_id: string;
  external_id: string;

  // Sync metadata
  last_synced_at?: string;
  sync_version: number;
  sync_hash?: string;

  // Metadata
  mapping_metadata: Record<string, any>;

  // Timestamps
  created_at: string;
  updated_at: string;
}

// Integration Settings
export interface IntegrationSettings {
  id: string;
  company_id: string;
  provider: IntegrationProvider;

  // Settings
  settings: Record<string, any>;
  enabled: boolean;

  // Auto-sync
  auto_sync_enabled: boolean;
  sync_frequency_minutes: number;
  sync_entities: string[];

  // Notifications
  notify_on_error: boolean;
  notify_on_sync: boolean;
  notification_channels: string[];

  // Timestamps
  created_at: string;
  updated_at: string;
}

// OAuth Configuration
export interface OAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  authorizationUrl: string;
  tokenUrl: string;
  scopes: string[];
}

// OAuth Token Response
export interface OAuthTokenResponse {
  access_token: string;
  refresh_token?: string;
  token_type: string;
  expires_in: number;
  scope?: string;
  [key: string]: any;
}

// Sync Result
export interface SyncResult {
  success: boolean;
  sync_log_id?: string;
  records_processed: number;
  records_succeeded: number;
  records_failed: number;
  records_skipped: number;
  errors?: Array<{
    entity_id?: string;
    error: string;
  }>;
  metadata?: Record<string, any>;
}

// Webhook Event
export interface WebhookEvent<T = any> {
  id: string;
  type: string;
  provider: IntegrationProvider;
  timestamp: string;
  data: T;
  signature?: string;
  metadata?: Record<string, any>;
}

// Rate Limit Info
export interface RateLimitInfo {
  limit: number;
  remaining: number;
  reset: Date;
  retryAfter?: number;
}

// API Response wrapper
export interface IntegrationApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  metadata?: {
    rate_limit?: RateLimitInfo;
    request_id?: string;
    timestamp: string;
  };
}

// Retry Configuration
export interface RetryConfig {
  maxRetries: number;
  initialDelayMs: number;
  maxDelayMs: number;
  backoffMultiplier: number;
}

// Connection Health Check Result
export interface HealthCheckResult {
  provider: IntegrationProvider;
  status: HealthStatus;
  checks: {
    auth: boolean;
    connectivity: boolean;
    rate_limit: boolean;
  };
  error?: string;
  checked_at: string;
}

// QuickBooks specific types
export interface QuickBooksCustomer {
  Id?: string;
  DisplayName: string;
  PrimaryEmailAddr?: { Address: string };
  PrimaryPhone?: { FreeFormNumber: string };
  BillAddr?: {
    Line1?: string;
    City?: string;
    CountrySubDivisionCode?: string;
    PostalCode?: string;
  };
  Notes?: string;
  SyncToken?: string;
}

export interface QuickBooksInvoice {
  Id?: string;
  DocNumber?: string;
  CustomerRef: { value: string };
  Line: Array<{
    Amount: number;
    DetailType: 'SalesItemLineDetail';
    SalesItemLineDetail: {
      ItemRef: { value: string };
      Qty?: number;
      UnitPrice?: number;
    };
    Description?: string;
  }>;
  TxnDate: string;
  DueDate?: string;
  SyncToken?: string;
}

// Google Calendar specific types
export interface GoogleCalendarEvent {
  id?: string;
  summary: string;
  description?: string;
  location?: string;
  start: {
    dateTime: string;
    timeZone?: string;
  };
  end: {
    dateTime: string;
    timeZone?: string;
  };
  attendees?: Array<{
    email: string;
    displayName?: string;
    responseStatus?: string;
  }>;
  reminders?: {
    useDefault: boolean;
    overrides?: Array<{
      method: string;
      minutes: number;
    }>;
  };
}

// Zapier specific types
export interface ZapierTriggerEvent {
  id: string;
  type: string;
  occurred_at: string;
  data: Record<string, any>;
}

// Slack specific types
export interface SlackNotification {
  channel: string;
  text?: string;
  blocks?: any[];
  attachments?: any[];
  thread_ts?: string;
}

// Weather specific types
export interface WeatherConditions {
  temperature: number;
  feels_like: number;
  humidity: number;
  wind_speed: number;
  wind_direction: number;
  pressure: number;
  description: string;
  icon: string;
}

export interface WeatherForecast {
  date: string;
  temp_min: number;
  temp_max: number;
  conditions: string;
  precipitation_probability: number;
  wind_speed: number;
}

export interface WeatherAlert {
  id: string;
  event: string;
  severity: 'minor' | 'moderate' | 'severe' | 'extreme';
  headline: string;
  description: string;
  instructions?: string;
  effective: string;
  expires: string;
  affected_areas: string[];
}

// Conflict Resolution
export interface ConflictResolution {
  strategy: 'local_wins' | 'remote_wins' | 'merge' | 'manual';
  local_data: any;
  remote_data: any;
  resolved_data?: any;
  resolved_at?: string;
  resolved_by?: string;
}
