/**
 * Structured Logging System
 * Uses Pino for high-performance, structured logging
 */

import pino from 'pino';

/**
 * Log Levels
 */
export enum LogLevel {
  FATAL = 'fatal',
  ERROR = 'error',
  WARN = 'warn',
  INFO = 'info',
  DEBUG = 'debug',
  TRACE = 'trace',
}

/**
 * Logger Configuration
 */
const isDevelopment = process.env.NODE_ENV === 'development';
const isProduction = process.env.NODE_ENV === 'production';
const isTest = process.env.NODE_ENV === 'test';

/**
 * Create logger instance
 * Development: Use console logging to avoid Turbopack worker thread issues
 * Production: Use Pino for structured JSON logging
 */
const createDevelopmentLogger = () => {
  return {
    debug: (obj: any, msg?: string) => console.log('[DEBUG]', msg || obj, typeof msg !== 'undefined' ? obj : ''),
    info: (obj: any, msg?: string) => console.info('[INFO]', msg || obj, typeof msg !== 'undefined' ? obj : ''),
    warn: (obj: any, msg?: string) => console.warn('[WARN]', msg || obj, typeof msg !== 'undefined' ? obj : ''),
    error: (obj: any, msg?: string) => console.error('[ERROR]', msg || obj, typeof msg !== 'undefined' ? obj : ''),
    fatal: (obj: any, msg?: string) => console.error('[FATAL]', msg || obj, typeof msg !== 'undefined' ? obj : ''),
    trace: (obj: any, msg?: string) => console.log('[TRACE]', msg || obj, typeof msg !== 'undefined' ? obj : ''),
    child: (bindings: any) => createDevelopmentLogger(),
    flush: () => {},
  } as any;
};

export const logger = (isDevelopment || isTest) ? createDevelopmentLogger() : pino({
  level: process.env.LOG_LEVEL || 'info',

  // Production configuration
  ...(isProduction && {
    formatters: {
      level: (label) => {
        return { level: label };
      },
    },
    timestamp: pino.stdTimeFunctions.isoTime,
  }),

  // Base configuration
  base: {
    env: process.env.NODE_ENV,
    app: '2seasons',
    version: process.env.NEXT_PUBLIC_APP_VERSION || '0.1.0',
  },

  // Redact sensitive information
  redact: {
    paths: [
      'password',
      'token',
      'secret',
      'api_key',
      'apiKey',
      'authorization',
      'cookie',
      'jwt',
      'ssn',
      'creditCard',
      'cardNumber',
      '*.password',
      '*.token',
      '*.secret',
      '*.api_key',
      '*.apiKey',
      'req.headers.authorization',
      'req.headers.cookie',
      'res.headers["set-cookie"]',
    ],
    censor: '[REDACTED]',
  },

  // Silence logs in test environment
  ...(isTest && {
    level: 'silent',
  }),
});

/**
 * Create child logger with additional context
 */
export function createChildLogger(context: Record<string, any>) {
  return logger.child(context);
}

/**
 * Request logger for API routes
 */
export function logRequest(req: {
  method?: string;
  url?: string;
  headers?: any;
  query?: any;
  body?: any;
}) {
  const requestId = `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  logger.info({
    type: 'request',
    requestId,
    method: req.method,
    url: req.url,
    userAgent: req.headers?.['user-agent'],
    ip: req.headers?.['x-forwarded-for'] || req.headers?.['x-real-ip'],
    query: req.query,
    bodySize: req.body ? JSON.stringify(req.body).length : 0,
  }, 'Incoming request');

  return requestId;
}

/**
 * Response logger for API routes
 */
export function logResponse(
  requestId: string,
  res: {
    statusCode?: number;
    headers?: any;
  },
  duration: number
) {
  logger.info({
    type: 'response',
    requestId,
    statusCode: res.statusCode,
    duration: `${duration}ms`,
  }, 'Outgoing response');
}

/**
 * Database query logger
 */
export function logDatabaseQuery(
  query: string,
  params?: any[],
  duration?: number
) {
  logger.debug({
    type: 'database',
    query,
    params,
    duration: duration ? `${duration}ms` : undefined,
  }, 'Database query executed');
}

/**
 * External API call logger
 */
export function logExternalAPICall(
  service: string,
  method: string,
  url: string,
  duration: number,
  statusCode?: number,
  error?: any
) {
  const logData = {
    type: 'external_api',
    service,
    method,
    url,
    duration: `${duration}ms`,
    statusCode,
  };

  if (error) {
    logger.error({ ...logData, error: error.message }, `External API call failed: ${service}`);
  } else {
    logger.info(logData, `External API call: ${service}`);
  }
}

/**
 * Security event logger
 */
export function logSecurityEvent(
  event: string,
  userId?: string,
  ipAddress?: string,
  details?: Record<string, any>
) {
  logger.warn({
    type: 'security',
    event,
    userId,
    ipAddress,
    ...details,
  }, `Security event: ${event}`);
}

/**
 * Business event logger
 */
export function logBusinessEvent(
  event: string,
  userId?: string,
  details?: Record<string, any>
) {
  logger.info({
    type: 'business',
    event,
    userId,
    ...details,
  }, `Business event: ${event}`);
}

/**
 * Performance metric logger
 */
export function logPerformance(
  operation: string,
  duration: number,
  metadata?: Record<string, any>
) {
  logger.info({
    type: 'performance',
    operation,
    duration: `${duration}ms`,
    ...metadata,
  }, `Performance: ${operation}`);
}

/**
 * GDPR event logger
 */
export function logGDPREvent(
  event: 'data_export' | 'data_deletion' | 'consent_granted' | 'consent_revoked',
  customerId: string,
  details?: Record<string, any>
) {
  logger.info({
    type: 'gdpr',
    event,
    customerId,
    ...details,
  }, `GDPR event: ${event}`);
}

/**
 * Payment event logger
 */
export function logPaymentEvent(
  event: string,
  amount: number,
  currency: string,
  customerId?: string,
  invoiceId?: string,
  details?: Record<string, any>
) {
  logger.info({
    type: 'payment',
    event,
    amount,
    currency,
    customerId,
    invoiceId,
    ...details,
  }, `Payment event: ${event}`);
}

/**
 * Audit logger for compliance
 */
export function logAudit(
  action: string,
  userId: string,
  resourceType: string,
  resourceId: string,
  changes?: Record<string, any>
) {
  logger.info({
    type: 'audit',
    action,
    userId,
    resourceType,
    resourceId,
    changes,
    timestamp: new Date().toISOString(),
  }, `Audit: ${action} on ${resourceType}`);
}

/**
 * Wrapper for timing operations
 */
export async function timeOperation<T>(
  operation: string,
  fn: () => Promise<T>,
  metadata?: Record<string, any>
): Promise<T> {
  const start = Date.now();

  try {
    const result = await fn();
    const duration = Date.now() - start;
    logPerformance(operation, duration, { ...metadata, success: true });
    return result;
  } catch (error) {
    const duration = Date.now() - start;
    logPerformance(operation, duration, { ...metadata, success: false, error: (error as Error).message });
    throw error;
  }
}

/**
 * Log with context (for debugging)
 */
export function logContext(context: Record<string, any>, message: string) {
  logger.debug({ ...context }, message);
}

/**
 * Flush logger (useful before shutdown)
 */
export function flushLogger(): void {
  if (typeof logger.flush === 'function') {
    logger.flush();
  }
}

/**
 * Export logger for direct use
 */
export default logger;
