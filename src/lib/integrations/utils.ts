// =====================================================
// INTEGRATION UTILITY FUNCTIONS
// Shared utilities for all integrations
// =====================================================

import { createClient } from '@/lib/supabase/server';
import type {
  IntegrationProvider,
  ErrorType,
  SyncType,
  SyncDirection,
  EntityType,
  RetryConfig,
} from './types';
import { DEFAULT_RETRY_CONFIG, ERROR_CODE_MAPPINGS } from './config';

// =====================================================
// LOGGING FUNCTIONS
// =====================================================

export async function logSyncStart(
  connectionId: string,
  options: {
    sync_type: SyncType;
    sync_direction: SyncDirection;
    entity_type?: EntityType;
    metadata?: Record<string, any>;
  }
): Promise<string> {
  const supabase = await createClient();

  const { data: connection } = await supabase
    .from('integration_connections')
    .select('provider')
    .eq('id', connectionId)
    .single();

  const { data, error } = await supabase
    .from('integration_sync_log')
    .insert({
      connection_id: connectionId,
      provider: connection?.provider || 'unknown',
      sync_type: options.sync_type,
      sync_direction: options.sync_direction,
      entity_type: options.entity_type,
      status: 'running',
      sync_metadata: options.metadata || {},
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create sync log: ${error.message}`);
  }

  return data.id;
}

export async function logSyncComplete(
  syncLogId: string,
  result: {
    status: 'completed' | 'failed' | 'partial';
    records_processed?: number;
    records_succeeded?: number;
    records_failed?: number;
    records_skipped?: number;
    error_details?: Record<string, any>;
  }
) {
  const supabase = await createClient();

  await supabase
    .from('integration_sync_log')
    .update({
      status: result.status,
      records_processed: result.records_processed || 0,
      records_succeeded: result.records_succeeded || 0,
      records_failed: result.records_failed || 0,
      records_skipped: result.records_skipped || 0,
      completed_at: new Date().toISOString(),
      error_details: result.error_details,
    })
    .eq('id', syncLogId);
}

export async function logError(
  connectionId: string,
  error: {
    error_type: ErrorType;
    error_message: string;
    error_code?: string;
    error_stack?: string;
    operation?: string;
    entity_type?: EntityType;
    entity_id?: string;
    request_data?: Record<string, any>;
    response_data?: Record<string, any>;
  }
) {
  const supabase = await createClient();

  const { data: connection } = await supabase
    .from('integration_connections')
    .select('provider')
    .eq('id', connectionId)
    .single();

  await supabase.from('integration_errors').insert({
    connection_id: connectionId,
    provider: connection?.provider || 'unknown',
    error_type: error.error_type,
    error_code: error.error_code,
    error_message: error.error_message,
    error_stack: error.error_stack,
    operation: error.operation,
    entity_type: error.entity_type,
    entity_id: error.entity_id,
    request_data: error.request_data,
    response_data: error.response_data,
    status: 'open',
  });

  // Update connection error count
  await supabase.rpc('increment_error_count', {
    connection_id: connectionId,
  });
}

// =====================================================
// RETRY LOGIC
// =====================================================

export async function withRetry<T>(
  fn: () => Promise<T>,
  config: RetryConfig = DEFAULT_RETRY_CONFIG
): Promise<T> {
  let lastError: Error | null = null;
  let delay = config.initialDelayMs;

  for (let attempt = 0; attempt <= config.maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error('Unknown error');

      // Check if error is retryable
      const errorMapping = getErrorMapping(lastError);
      if (!errorMapping?.retryable) {
        throw lastError;
      }

      // Don't retry on last attempt
      if (attempt === config.maxRetries) {
        break;
      }

      // Wait before retrying
      await sleep(delay);

      // Exponential backoff
      delay = Math.min(delay * config.backoffMultiplier, config.maxDelayMs);
    }
  }

  throw lastError;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// =====================================================
// ERROR HANDLING
// =====================================================

export function getErrorMapping(error: Error) {
  // Try to extract error code from error message or object
  let errorCode: string | undefined;

  if ('code' in error) {
    errorCode = String((error as any).code);
  } else if (error.message) {
    // Try to extract from message
    const match = error.message.match(/code[:\s]+(\w+)/i);
    if (match) {
      errorCode = match[1];
    }
  }

  if (errorCode && ERROR_CODE_MAPPINGS[errorCode]) {
    return ERROR_CODE_MAPPINGS[errorCode];
  }

  // Default to unknown error
  return {
    type: 'unknown_error',
    message: error.message || 'Unknown error occurred',
    retryable: false,
  };
}

export function handleIntegrationError(error: unknown): {
  error_type: ErrorType;
  error_message: string;
  error_code?: string;
  retryable: boolean;
} {
  if (error instanceof Error) {
    const mapping = getErrorMapping(error);
    return {
      error_type: mapping.type as ErrorType,
      error_message: mapping.message,
      error_code: (error as any).code,
      retryable: mapping.retryable,
    };
  }

  return {
    error_type: 'unknown_error',
    error_message: 'An unknown error occurred',
    retryable: false,
  };
}

// =====================================================
// RATE LIMITING
// =====================================================

class RateLimiter {
  private requests: number[] = [];

  constructor(
    private maxRequests: number,
    private windowMs: number
  ) {}

  async acquire(): Promise<void> {
    const now = Date.now();

    // Remove old requests outside the window
    this.requests = this.requests.filter((time) => now - time < this.windowMs);

    if (this.requests.length >= this.maxRequests) {
      // Calculate wait time
      const oldestRequest = this.requests[0];
      const waitMs = this.windowMs - (now - oldestRequest);
      await sleep(waitMs);
      return this.acquire();
    }

    this.requests.push(now);
  }
}

// Rate limiter instances
const rateLimiters: Record<string, RateLimiter> = {};

export function getRateLimiter(
  provider: IntegrationProvider,
  maxRequests: number,
  windowMs: number
): RateLimiter {
  const key = `${provider}:${maxRequests}:${windowMs}`;

  if (!rateLimiters[key]) {
    rateLimiters[key] = new RateLimiter(maxRequests, windowMs);
  }

  return rateLimiters[key];
}

// =====================================================
// DATA HELPERS
// =====================================================

export function generateSyncHash(data: any): string {
  const crypto = require('crypto');
  const json = JSON.stringify(data);
  return crypto.createHash('sha256').update(json).digest('hex');
}

export function hasDataChanged(
  oldHash: string | undefined,
  newData: any
): boolean {
  if (!oldHash) return true;
  const newHash = generateSyncHash(newData);
  return oldHash !== newHash;
}

// =====================================================
// MAPPING HELPERS
// =====================================================

export async function getMapping(
  connectionId: string,
  entityType: EntityType,
  internalId: string
) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('integration_mappings')
    .select('*')
    .eq('connection_id', connectionId)
    .eq('entity_type', entityType)
    .eq('internal_id', internalId)
    .single();

  return data;
}

export async function getMappingByExternalId(
  connectionId: string,
  entityType: EntityType,
  externalId: string
) {
  const supabase = await createClient();

  const { data } = await supabase
    .from('integration_mappings')
    .select('*')
    .eq('connection_id', connectionId)
    .eq('entity_type', entityType)
    .eq('external_id', externalId)
    .single();

  return data;
}

export async function createMapping(
  connectionId: string,
  provider: IntegrationProvider,
  entityType: EntityType,
  internalId: string,
  externalId: string,
  metadata?: Record<string, any>
) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('integration_mappings')
    .upsert({
      connection_id: connectionId,
      provider,
      entity_type: entityType,
      internal_id: internalId,
      external_id: externalId,
      last_synced_at: new Date().toISOString(),
      sync_version: 1,
      mapping_metadata: metadata || {},
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create mapping: ${error.message}`);
  }

  return data;
}

// =====================================================
// WEBHOOK HELPERS
// =====================================================

export async function recordWebhookDelivery(
  webhookId: string,
  event: {
    event_type: string;
    payload: Record<string, any>;
    signature?: string;
    status: 'delivered' | 'failed';
    response_status?: number;
    error_message?: string;
  }
) {
  const supabase = await createClient();

  const { data: webhook } = await supabase
    .from('integration_webhooks')
    .select('provider')
    .eq('id', webhookId)
    .single();

  await supabase.from('integration_webhook_deliveries').insert({
    webhook_id: webhookId,
    provider: webhook?.provider || 'unknown',
    event_type: event.event_type,
    payload: event.payload,
    signature: event.signature,
    status: event.status,
    response_status: event.response_status,
    error_message: event.error_message,
    processed_at: event.status === 'delivered' ? new Date().toISOString() : undefined,
  });

  // Update webhook stats
  if (event.status === 'delivered') {
    await supabase
      .from('integration_webhooks')
      .update({
        last_delivery_at: new Date().toISOString(),
        last_delivery_status: 'delivered',
        total_deliveries: supabase.rpc('increment', { column: 'total_deliveries' }),
      })
      .eq('id', webhookId);
  } else {
    await supabase
      .from('integration_webhooks')
      .update({
        last_delivery_status: 'failed',
        failed_deliveries: supabase.rpc('increment', { column: 'failed_deliveries' }),
      })
      .eq('id', webhookId);
  }
}

// =====================================================
// HEALTH CHECK
// =====================================================

export async function performHealthCheck(connectionId: string) {
  const supabase = await createClient();

  const { data: connection } = await supabase
    .from('integration_connections')
    .select('*')
    .eq('id', connectionId)
    .single();

  if (!connection) {
    throw new Error('Connection not found');
  }

  // Check token expiry
  const now = new Date();
  const expiresAt = connection.expires_at ? new Date(connection.expires_at) : null;
  const tokenValid = !expiresAt || expiresAt > now;

  // Check recent errors
  const { data: recentErrors } = await supabase
    .from('integration_errors')
    .select('id')
    .eq('connection_id', connectionId)
    .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
    .eq('status', 'open');

  const errorCount = recentErrors?.length || 0;

  // Determine health status
  let healthStatus: 'healthy' | 'warning' | 'error';
  if (!tokenValid) {
    healthStatus = 'error';
  } else if (errorCount >= 5) {
    healthStatus = 'error';
  } else if (errorCount > 0) {
    healthStatus = 'warning';
  } else {
    healthStatus = 'healthy';
  }

  // Update connection
  await supabase
    .from('integration_connections')
    .update({
      health_status: healthStatus,
      health_checked_at: new Date().toISOString(),
      error_count: errorCount,
    })
    .eq('id', connectionId);

  return {
    health_status: healthStatus,
    token_valid: tokenValid,
    error_count: errorCount,
  };
}

// =====================================================
// BATCH PROCESSING
// =====================================================

export async function processBatch<T, R>(
  items: T[],
  batchSize: number,
  processor: (batch: T[]) => Promise<R[]>
): Promise<R[]> {
  const results: R[] = [];

  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    const batchResults = await processor(batch);
    results.push(...batchResults);
  }

  return results;
}
