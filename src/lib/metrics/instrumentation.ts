// src/lib/metrics/instrumentation.ts
// Application instrumentation for automatic metrics collection

import { NextRequest, NextResponse } from 'next/server';
import { getMetricsCollector } from './collector';
import { logger } from '@/lib/logger';

// =====================================================
// TYPES
// =====================================================

interface RequestMetadata {
  userId?: string;
  sessionId?: string;
  userAgent?: string;
  ip?: string;
}

// =====================================================
// API MIDDLEWARE
// =====================================================

/**
 * Middleware to automatically track API metrics
 */
export function withMetrics(
  handler: (req: NextRequest) => Promise<NextResponse>
): (req: NextRequest) => Promise<NextResponse> {
  return async (req: NextRequest) => {
    const startTime = Date.now();
    const endpoint = req.nextUrl.pathname;
    const method = req.method;

    // Extract metadata
    const metadata = extractMetadata(req);

    let response: NextResponse;
    let error: Error | undefined;

    try {
      response = await handler(req);

      // Record successful request
      const duration = Date.now() - startTime;
      const collector = getMetricsCollector();

      collector.recordRequest({
        endpoint,
        method,
        statusCode: response.status,
        durationMs: duration,
        userId: metadata.userId,
        sessionId: metadata.sessionId,
        tags: {
          user_agent: metadata.userAgent,
          ip: metadata.ip,
        },
      });

      return response;
    } catch (err) {
      error = err as Error;
      const duration = Date.now() - startTime;
      const collector = getMetricsCollector();

      // Record failed request
      collector.recordRequest({
        endpoint,
        method,
        statusCode: 500,
        durationMs: duration,
        userId: metadata.userId,
        sessionId: metadata.sessionId,
        error,
        tags: {
          user_agent: metadata.userAgent,
          ip: metadata.ip,
        },
      });

      throw error;
    }
  };
}

/**
 * Extract metadata from request
 */
function extractMetadata(req: NextRequest): RequestMetadata {
  // Extract user ID from session/auth header
  const authHeader = req.headers.get('authorization');
  const userId = extractUserIdFromAuth(authHeader);

  // Extract session ID from cookie or header
  const sessionId = req.cookies.get('session_id')?.value || req.headers.get('x-session-id') || undefined;

  // Extract user agent
  const userAgent = req.headers.get('user-agent') || undefined;

  // Extract IP address
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    undefined;

  return { userId, sessionId, userAgent, ip };
}

/**
 * Extract user ID from authorization header
 */
function extractUserIdFromAuth(authHeader: string | null): string | undefined {
  if (!authHeader) return undefined;

  try {
    // Handle Bearer token format
    if (authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      // Decode JWT to extract user ID (simplified - use proper JWT library in production)
      const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
      return payload.sub || payload.userId;
    }
  } catch (error) {
    logger.debug({ error }, 'Failed to extract user ID from auth header');
  }

  return undefined;
}

// =====================================================
// DATABASE QUERY INSTRUMENTATION
// =====================================================

/**
 * Wrapper for database queries to track timing and errors
 */
export async function instrumentQuery<T>(
  queryName: string,
  queryFn: () => Promise<T>,
  metadata?: { table?: string; operation?: string }
): Promise<T> {
  const startTime = Date.now();
  const collector = getMetricsCollector();

  try {
    const result = await queryFn();
    const duration = Date.now() - startTime;

    // Record successful query
    collector.timing('db.query.duration', duration, {
      query_name: queryName,
      table: metadata?.table,
      operation: metadata?.operation,
      success: 'true',
    });

    collector.counter('db.query.count', 1, {
      query_name: queryName,
      table: metadata?.table,
      operation: metadata?.operation,
      status: 'success',
    });

    return result;
  } catch (error) {
    const duration = Date.now() - startTime;

    // Record failed query
    collector.timing('db.query.duration', duration, {
      query_name: queryName,
      table: metadata?.table,
      operation: metadata?.operation,
      success: 'false',
    });

    collector.counter('db.query.count', 1, {
      query_name: queryName,
      table: metadata?.table,
      operation: metadata?.operation,
      status: 'error',
      error_type: (error as Error).name,
    });

    collector.counter('db.query.errors', 1, {
      query_name: queryName,
      table: metadata?.table,
      error_type: (error as Error).name,
    });

    throw error;
  }
}

// =====================================================
// ERROR TRACKING
// =====================================================

/**
 * Track application errors
 */
export function trackError(
  error: Error,
  context?: {
    userId?: string;
    endpoint?: string;
    severity?: 'low' | 'medium' | 'high' | 'critical';
    tags?: Record<string, string | number | boolean>;
  }
): void {
  const collector = getMetricsCollector();

  collector.counter('app.errors', 1, {
    error_type: error.name,
    error_message: error.message,
    severity: context?.severity || 'medium',
    ...context?.tags,
  });

  // Record error rate
  collector.gauge('app.error_rate', 1, {
    error_type: error.name,
    ...context?.tags,
  });

  logger.error({
    error,
    context,
  }, 'Application error tracked');
}

// =====================================================
// USER EVENT TRACKING
// =====================================================

/**
 * Track user events for engagement metrics
 */
export function trackUserEvent(
  event: string,
  userId: string,
  metadata?: {
    sessionId?: string;
    properties?: Record<string, any>;
    value?: number;
  }
): void {
  const collector = getMetricsCollector();

  collector.counter('user.events', 1, {
    event_name: event,
    user_id: userId,
    ...metadata?.properties,
  });

  // Record specific event counter
  collector.counter(`user.event.${event}`, 1, {
    user_id: userId,
  });

  // Track value if provided
  if (metadata?.value !== undefined) {
    collector.gauge(`user.event.${event}.value`, metadata.value, {
      user_id: userId,
    });
  }
}

/**
 * Track page view
 */
export function trackPageView(
  page: string,
  userId?: string,
  metadata?: {
    sessionId?: string;
    referrer?: string;
    loadTime?: number;
  }
): void {
  const collector = getMetricsCollector();

  collector.counter('user.page_views', 1, {
    page,
    user_id: userId,
    referrer: metadata?.referrer,
  });

  if (metadata?.loadTime) {
    collector.timing('user.page_load_time', metadata.loadTime, {
      page,
    });
  }
}

/**
 * Track user session start
 */
export function trackSessionStart(userId: string, sessionId: string): void {
  const collector = getMetricsCollector();

  collector.counter('user.sessions.started', 1, {
    user_id: userId,
    session_id: sessionId,
  });
}

/**
 * Track user session end
 */
export function trackSessionEnd(
  userId: string,
  sessionId: string,
  durationSeconds: number
): void {
  const collector = getMetricsCollector();

  collector.recordSession(userId, sessionId, durationSeconds);

  collector.counter('user.sessions.ended', 1, {
    user_id: userId,
    session_id: sessionId,
  });
}

// =====================================================
// FEATURE FLAG TRACKING
// =====================================================

/**
 * Track feature flag evaluation
 */
export function trackFeatureFlag(
  flagName: string,
  enabled: boolean,
  userId?: string,
  metadata?: Record<string, any>
): void {
  const collector = getMetricsCollector();

  collector.counter('feature.flag.evaluation', 1, {
    flag_name: flagName,
    enabled: enabled.toString(),
    user_id: userId,
    ...metadata,
  });

  // Track adoption if enabled
  if (enabled) {
    collector.recordFeatureUsage(flagName, userId);
  }
}

// =====================================================
// BUSINESS METRICS TRACKING
// =====================================================

/**
 * Track booking funnel step
 */
export function trackBookingStep(
  step: 'started' | 'service_selected' | 'datetime_selected' | 'info_entered' | 'completed',
  bookingId: string,
  customerId: string,
  metadata?: Record<string, any>
): void {
  const collector = getMetricsCollector();

  collector.counter(`booking.funnel.${step}`, 1, {
    booking_id: bookingId,
    customer_id: customerId,
    ...metadata,
  });

  // Calculate conversion at each step
  if (step === 'completed') {
    collector.recordBooking('completed', bookingId, customerId);
  } else if (step === 'started') {
    collector.recordBooking('started', bookingId, customerId);
  }
}

/**
 * Track booking abandonment
 */
export function trackBookingAbandonment(
  bookingId: string,
  customerId: string,
  abandonedAtStep: string,
  metadata?: Record<string, any>
): void {
  const collector = getMetricsCollector();

  collector.recordBooking('abandoned', bookingId, customerId, {
    abandoned_at_step: abandonedAtStep,
    ...metadata,
  });
}

/**
 * Track revenue
 */
export function trackRevenue(
  amount: number,
  metadata?: {
    bookingId?: string;
    customerId?: string;
    technicianId?: string;
    category?: string;
  }
): void {
  const collector = getMetricsCollector();

  collector.recordRevenue(amount, metadata?.technicianId, metadata);

  collector.gauge('business.revenue', amount, {
    booking_id: metadata?.bookingId,
    customer_id: metadata?.customerId,
    category: metadata?.category,
  });
}

/**
 * Track customer satisfaction from reviews
 */
export function trackCustomerSatisfaction(
  score: number,
  customerId: string,
  metadata?: {
    bookingId?: string;
    technicianId?: string;
    category?: string;
  }
): void {
  const collector = getMetricsCollector();

  collector.recordSatisfaction(score, customerId, metadata);
}

/**
 * Track support ticket metrics
 */
export function trackSupportTicket(
  event: 'created' | 'responded' | 'resolved',
  ticketId: string,
  metadata?: {
    customerId?: string;
    responseTimeSeconds?: number;
    resolutionTimeSeconds?: number;
    category?: string;
    priority?: string;
  }
): void {
  const collector = getMetricsCollector();

  collector.counter(`support.tickets.${event}`, 1, {
    ticket_id: ticketId,
    customer_id: metadata?.customerId,
    category: metadata?.category,
    priority: metadata?.priority,
  });

  if (event === 'responded' && metadata?.responseTimeSeconds) {
    collector.recordSupportResponse(metadata.responseTimeSeconds, {
      ticket_id: ticketId,
      category: metadata.category,
    });
  }

  if (event === 'resolved' && metadata?.resolutionTimeSeconds) {
    collector.timing('support.resolution_time', metadata.resolutionTimeSeconds * 1000, {
      ticket_id: ticketId,
      category: metadata.category,
    });
  }
}

// =====================================================
// SYSTEM HEALTH MONITORING
// =====================================================

/**
 * Record system health check
 */
export function recordHealthCheck(
  service: string,
  healthy: boolean,
  responseTimeMs?: number,
  metadata?: Record<string, any>
): void {
  const collector = getMetricsCollector();

  collector.gauge(`system.health.${service}`, healthy ? 1 : 0, metadata);

  collector.recordAvailability(healthy, {
    service,
    ...metadata,
  });

  if (responseTimeMs !== undefined) {
    collector.timing(`system.health.${service}.response_time`, responseTimeMs, metadata);
  }

  if (!healthy) {
    collector.counter('system.health.failures', 1, {
      service,
      ...metadata,
    });
  }
}

/**
 * Record resource usage
 */
export function recordResourceUsage(
  resource: 'cpu' | 'memory' | 'disk' | 'network',
  usagePercentage: number,
  metadata?: Record<string, any>
): void {
  const collector = getMetricsCollector();

  collector.gauge(`system.resource.${resource}`, usagePercentage, metadata);

  // Alert if usage is high
  if (usagePercentage > 80) {
    collector.counter('system.resource.high_usage', 1, {
      resource,
      percentage: usagePercentage.toString(),
      ...metadata,
    });
  }
}

// =====================================================
// HELPER DECORATORS
// =====================================================

/**
 * Decorator to automatically instrument a function
 */
export function Instrumented(metricName: string, tags?: Record<string, any>) {
  return function (
    target: any,
    propertyKey: string,
    descriptor: PropertyDescriptor
  ) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      const startTime = Date.now();
      const collector = getMetricsCollector();

      try {
        const result = await originalMethod.apply(this, args);
        const duration = Date.now() - startTime;

        collector.timing(metricName, duration, {
          ...tags,
          method: propertyKey,
          success: 'true',
        });

        return result;
      } catch (error) {
        const duration = Date.now() - startTime;

        collector.timing(metricName, duration, {
          ...tags,
          method: propertyKey,
          success: 'false',
          error: (error as Error).name,
        });

        throw error;
      }
    };

    return descriptor;
  };
}

// =====================================================
// EXPORTS
// =====================================================

export {
  withMetrics,
  instrumentQuery,
  trackError,
  trackUserEvent,
  trackPageView,
  trackSessionStart,
  trackSessionEnd,
  trackFeatureFlag,
  trackBookingStep,
  trackBookingAbandonment,
  trackRevenue,
  trackCustomerSatisfaction,
  trackSupportTicket,
  recordHealthCheck,
  recordResourceUsage,
  Instrumented,
};
