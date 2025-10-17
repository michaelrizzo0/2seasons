// src/lib/metrics/collector.ts
// Production-ready metrics collection with batching and performance optimization

import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

// =====================================================
// TYPES
// =====================================================

export type MetricType = 'counter' | 'gauge' | 'histogram' | 'summary';

export interface MetricTags {
  [key: string]: string | number | boolean;
}

export interface MetricPoint {
  metricName: string;
  metricType: MetricType;
  value: number;
  tags?: MetricTags;
  timestamp?: Date;

  // Context
  userId?: string;
  sessionId?: string;
  bookingId?: string;
  technicianId?: string;
  customerId?: string;

  // Request context
  endpoint?: string;
  httpMethod?: string;
  statusCode?: number;
  errorMessage?: string;
  durationMs?: number;

  // Histogram/Summary data
  count?: number;
  sum?: number;
  min?: number;
  max?: number;
  p50?: number;
  p95?: number;
  p99?: number;
}

export interface CollectorConfig {
  batchSize: number;
  flushInterval: number; // milliseconds
  maxRetries: number;
  environment: string;
  serviceName: string;
  enableBatching: boolean;
}

// =====================================================
// METRICS COLLECTOR CLASS
// =====================================================

class MetricsCollector {
  private buffer: MetricPoint[] = [];
  private flushTimer: NodeJS.Timeout | null = null;
  private isFlushingInProgress = false;

  private config: CollectorConfig = {
    batchSize: 100,
    flushInterval: 5000, // 5 seconds
    maxRetries: 3,
    environment: process.env.NODE_ENV || 'production',
    serviceName: '2seasons-hvac',
    enableBatching: true,
  };

  constructor(config?: Partial<CollectorConfig>) {
    if (config) {
      this.config = { ...this.config, ...config };
    }

    // Start flush timer
    if (this.config.enableBatching) {
      this.startFlushTimer();
    }

    // Flush on process exit
    if (typeof process !== 'undefined') {
      process.on('beforeExit', () => this.flush());
      process.on('SIGINT', () => this.flush());
      process.on('SIGTERM', () => this.flush());
    }
  }

  /**
   * Record a counter metric (monotonically increasing)
   */
  counter(name: string, value: number = 1, tags?: MetricTags): void {
    this.record({
      metricName: name,
      metricType: 'counter',
      value,
      tags,
      count: 1,
    });
  }

  /**
   * Record a gauge metric (point-in-time value)
   */
  gauge(name: string, value: number, tags?: MetricTags): void {
    this.record({
      metricName: name,
      metricType: 'gauge',
      value,
      tags,
    });
  }

  /**
   * Record a histogram metric (distribution of values)
   */
  histogram(name: string, value: number, tags?: MetricTags): void {
    this.record({
      metricName: name,
      metricType: 'histogram',
      value,
      tags,
      count: 1,
      sum: value,
      min: value,
      max: value,
    });
  }

  /**
   * Record a timing metric (specialized histogram for durations)
   */
  timing(name: string, durationMs: number, tags?: MetricTags): void {
    this.record({
      metricName: name,
      metricType: 'histogram',
      value: durationMs,
      durationMs,
      tags,
      count: 1,
      sum: durationMs,
      min: durationMs,
      max: durationMs,
    });
  }

  /**
   * Record a summary metric with pre-calculated percentiles
   */
  summary(
    name: string,
    value: number,
    percentiles: { p50?: number; p95?: number; p99?: number },
    tags?: MetricTags
  ): void {
    this.record({
      metricName: name,
      metricType: 'summary',
      value,
      tags,
      ...percentiles,
    });
  }

  /**
   * Record a generic metric point
   */
  record(metric: MetricPoint): void {
    // Add default context
    const enrichedMetric: MetricPoint = {
      ...metric,
      timestamp: metric.timestamp || new Date(),
    };

    if (this.config.enableBatching) {
      // Add to buffer
      this.buffer.push(enrichedMetric);

      // Flush if buffer is full
      if (this.buffer.length >= this.config.batchSize) {
        this.flush();
      }
    } else {
      // Immediate write
      this.writeMetrics([enrichedMetric]);
    }
  }

  /**
   * Record an API request metric with all context
   */
  recordRequest(options: {
    endpoint: string;
    method: string;
    statusCode: number;
    durationMs: number;
    userId?: string;
    sessionId?: string;
    error?: Error;
    tags?: MetricTags;
  }): void {
    const { endpoint, method, statusCode, durationMs, userId, sessionId, error, tags } = options;

    // Record response time
    this.timing('api.response_time', durationMs, {
      ...tags,
      endpoint,
      method,
      status: statusCode.toString(),
    });

    // Record request count
    this.counter('api.requests', 1, {
      ...tags,
      endpoint,
      method,
      status: statusCode.toString(),
    });

    // Record errors
    if (statusCode >= 400) {
      this.counter('api.errors', 1, {
        ...tags,
        endpoint,
        method,
        status: statusCode.toString(),
        error_type: error?.name || 'unknown',
      });
    }

    // Calculate error rate (will be aggregated)
    const errorRate = statusCode >= 400 ? 1 : 0;
    this.gauge('api.error_rate', errorRate, {
      ...tags,
      endpoint,
      method,
    });

    // Record full request details
    this.record({
      metricName: 'api.request.detailed',
      metricType: 'histogram',
      value: durationMs,
      durationMs,
      endpoint,
      httpMethod: method,
      statusCode,
      userId,
      sessionId,
      errorMessage: error?.message,
      tags,
    });
  }

  /**
   * Record user session metric
   */
  recordSession(userId: string, sessionId: string, durationSeconds: number, tags?: MetricTags): void {
    this.timing('user.session_duration', durationSeconds * 1000, {
      ...tags,
      userId,
      sessionId,
    });

    this.record({
      metricName: 'user.session',
      metricType: 'gauge',
      value: durationSeconds,
      userId,
      sessionId,
      tags,
    });
  }

  /**
   * Record feature usage
   */
  recordFeatureUsage(featureName: string, userId?: string, tags?: MetricTags): void {
    this.counter('feature.usage', 1, {
      ...tags,
      feature: featureName,
      userId,
    });
  }

  /**
   * Record booking event
   */
  recordBooking(
    event: 'started' | 'completed' | 'cancelled' | 'abandoned',
    bookingId: string,
    customerId: string,
    tags?: MetricTags
  ): void {
    this.counter(`booking.${event}`, 1, {
      ...tags,
      bookingId,
      customerId,
    });

    // Record for conversion tracking
    if (event === 'completed') {
      this.counter('booking.conversion.success', 1, tags);
    } else if (event === 'abandoned') {
      this.counter('booking.conversion.failed', 1, tags);
    }
  }

  /**
   * Record revenue metric
   */
  recordRevenue(amount: number, technicianId?: string, tags?: MetricTags): void {
    this.gauge('business.revenue', amount, {
      ...tags,
      technicianId,
    });

    if (technicianId) {
      this.gauge('business.revenue_per_tech', amount, {
        ...tags,
        technicianId,
      });
    }
  }

  /**
   * Record customer satisfaction
   */
  recordSatisfaction(score: number, customerId: string, tags?: MetricTags): void {
    this.gauge('customer.satisfaction_score', score, {
      ...tags,
      customerId,
    });
  }

  /**
   * Record support response time
   */
  recordSupportResponse(responseTimeSeconds: number, tags?: MetricTags): void {
    this.timing('support.response_time', responseTimeSeconds * 1000, tags);
  }

  /**
   * Record system availability
   */
  recordAvailability(isAvailable: boolean, tags?: MetricTags): void {
    this.gauge('system.availability', isAvailable ? 100 : 0, tags);
  }

  /**
   * Flush buffered metrics to database
   */
  async flush(): Promise<void> {
    if (this.buffer.length === 0 || this.isFlushingInProgress) {
      return;
    }

    this.isFlushingInProgress = true;

    const metricsToWrite = [...this.buffer];
    this.buffer = [];

    try {
      await this.writeMetrics(metricsToWrite);
    } catch (error) {
      logger.error({ error, count: metricsToWrite.length }, 'Failed to flush metrics');
      // Re-add failed metrics to buffer (with limit to prevent memory issues)
      if (this.buffer.length < this.config.batchSize * 10) {
        this.buffer.push(...metricsToWrite);
      }
    } finally {
      this.isFlushingInProgress = false;
    }
  }

  /**
   * Write metrics to database
   */
  private async writeMetrics(metrics: MetricPoint[], retryCount = 0): Promise<void> {
    if (metrics.length === 0) return;

    try {
      const supabase = getSupabaseAdmin();

      // Transform metrics to database format
      const records = metrics.map((metric) => ({
        metric_name: metric.metricName,
        metric_type: metric.metricType,
        value: metric.value,
        count: metric.count,
        sum: metric.sum,
        min: metric.min,
        max: metric.max,
        p50: metric.p50,
        p95: metric.p95,
        p99: metric.p99,
        tags: metric.tags || {},
        user_id: metric.userId,
        session_id: metric.sessionId,
        booking_id: metric.bookingId,
        technician_id: metric.technicianId,
        customer_id: metric.customerId,
        endpoint: metric.endpoint,
        http_method: metric.httpMethod,
        status_code: metric.statusCode,
        error_message: metric.errorMessage,
        timestamp: metric.timestamp?.toISOString() || new Date().toISOString(),
        duration_ms: metric.durationMs,
        environment: this.config.environment,
        service_name: this.config.serviceName,
        host_name: this.getHostName(),
      }));

      const { error } = await supabase.from('metrics_data').insert(records);

      if (error) {
        throw error;
      }

      logger.debug({ count: metrics.length }, 'Metrics written successfully');
    } catch (error) {
      logger.error({ error, count: metrics.length, retryCount }, 'Failed to write metrics');

      // Retry logic
      if (retryCount < this.config.maxRetries) {
        await this.delay(Math.pow(2, retryCount) * 1000); // Exponential backoff
        return this.writeMetrics(metrics, retryCount + 1);
      }

      throw error;
    }
  }

  /**
   * Start automatic flush timer
   */
  private startFlushTimer(): void {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
    }

    this.flushTimer = setInterval(() => {
      this.flush();
    }, this.config.flushInterval);

    // Don't prevent process exit
    if (this.flushTimer.unref) {
      this.flushTimer.unref();
    }
  }

  /**
   * Stop automatic flush timer
   */
  stopFlushTimer(): void {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
      this.flushTimer = null;
    }
  }

  /**
   * Get hostname for tagging
   */
  private getHostName(): string {
    if (typeof process !== 'undefined' && process.env.HOSTNAME) {
      return process.env.HOSTNAME;
    }
    if (typeof window !== 'undefined' && window.location) {
      return window.location.hostname;
    }
    return 'unknown';
  }

  /**
   * Delay utility for retries
   */
  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Get current buffer size
   */
  getBufferSize(): number {
    return this.buffer.length;
  }

  /**
   * Get configuration
   */
  getConfig(): CollectorConfig {
    return { ...this.config };
  }

  /**
   * Update configuration
   */
  updateConfig(config: Partial<CollectorConfig>): void {
    this.config = { ...this.config, ...config };
    if (config.flushInterval !== undefined && this.config.enableBatching) {
      this.startFlushTimer();
    }
  }
}

// =====================================================
// SINGLETON INSTANCE
// =====================================================

let collectorInstance: MetricsCollector | null = null;

export function getMetricsCollector(config?: Partial<CollectorConfig>): MetricsCollector {
  if (!collectorInstance) {
    collectorInstance = new MetricsCollector(config);
  }
  return collectorInstance;
}

// =====================================================
// CONVENIENCE FUNCTIONS
// =====================================================

/**
 * Record a counter metric
 */
export function counter(name: string, value: number = 1, tags?: MetricTags): void {
  getMetricsCollector().counter(name, value, tags);
}

/**
 * Record a gauge metric
 */
export function gauge(name: string, value: number, tags?: MetricTags): void {
  getMetricsCollector().gauge(name, value, tags);
}

/**
 * Record a histogram metric
 */
export function histogram(name: string, value: number, tags?: MetricTags): void {
  getMetricsCollector().histogram(name, value, tags);
}

/**
 * Record a timing metric
 */
export function timing(name: string, durationMs: number, tags?: MetricTags): void {
  getMetricsCollector().timing(name, durationMs, tags);
}

/**
 * Record an API request
 */
export function recordRequest(options: Parameters<MetricsCollector['recordRequest']>[0]): void {
  getMetricsCollector().recordRequest(options);
}

/**
 * Manually flush buffered metrics
 */
export async function flush(): Promise<void> {
  return getMetricsCollector().flush();
}

/**
 * Measure execution time of a function
 */
export async function measure<T>(
  name: string,
  fn: () => Promise<T> | T,
  tags?: MetricTags
): Promise<T> {
  const start = Date.now();
  try {
    const result = await fn();
    const duration = Date.now() - start;
    timing(name, duration, tags);
    return result;
  } catch (error) {
    const duration = Date.now() - start;
    timing(name, duration, { ...tags, error: 'true' });
    throw error;
  }
}

/**
 * Create a timer that can be stopped
 */
export function startTimer(name: string, tags?: MetricTags): () => void {
  const start = Date.now();
  return () => {
    const duration = Date.now() - start;
    timing(name, duration, tags);
  };
}

// =====================================================
// EXPORTS
// =====================================================

export { MetricsCollector };
export default getMetricsCollector;
