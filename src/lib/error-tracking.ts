/**
 * Error Tracking & Monitoring System
 * Comprehensive error handling with classification, tracking, and reporting
 */

import * as Sentry from '@sentry/nextjs';
import { logger } from './logger';

/**
 * Error Severity Levels
 */
export enum ErrorSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

/**
 * Error Categories
 */
export enum ErrorCategory {
  AUTHENTICATION = 'authentication',
  AUTHORIZATION = 'authorization',
  VALIDATION = 'validation',
  DATABASE = 'database',
  EXTERNAL_API = 'external_api',
  NETWORK = 'network',
  BUSINESS_LOGIC = 'business_logic',
  SECURITY = 'security',
  PAYMENT = 'payment',
  GDPR = 'gdpr',
  SYSTEM = 'system',
  UNKNOWN = 'unknown',
}

/**
 * Error Context Interface
 */
export interface ErrorContext {
  userId?: string;
  customerId?: string;
  employeeId?: string;
  sessionId?: string;
  requestId?: string;
  ipAddress?: string;
  userAgent?: string;
  url?: string;
  method?: string;
  body?: any;
  query?: any;
  headers?: Record<string, string>;
  timestamp?: Date;
  [key: string]: any;
}

/**
 * Base Application Error Class
 */
export class AppError extends Error {
  public readonly name: string;
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly severity: ErrorSeverity;
  public readonly category: ErrorCategory;
  public readonly context?: ErrorContext;
  public readonly timestamp: Date;
  public readonly errorId: string;

  constructor(
    message: string,
    statusCode: number = 500,
    category: ErrorCategory = ErrorCategory.UNKNOWN,
    severity: ErrorSeverity = ErrorSeverity.MEDIUM,
    isOperational: boolean = true,
    context?: ErrorContext
  ) {
    super(message);

    // Maintains proper stack trace for where error was thrown
    Error.captureStackTrace(this, this.constructor);

    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.severity = severity;
    this.category = category;
    this.context = context;
    this.timestamp = new Date();
    this.errorId = this.generateErrorId();

    // Log error immediately
    this.logError();
  }

  private generateErrorId(): string {
    return `ERR-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private logError(): void {
    const errorData = {
      errorId: this.errorId,
      name: this.name,
      message: this.message,
      statusCode: this.statusCode,
      severity: this.severity,
      category: this.category,
      isOperational: this.isOperational,
      context: this.context,
      stack: this.stack,
      timestamp: this.timestamp,
    };

    switch (this.severity) {
      case ErrorSeverity.CRITICAL:
        logger.error('CRITICAL ERROR', errorData);
        break;
      case ErrorSeverity.HIGH:
        logger.error('HIGH SEVERITY ERROR', errorData);
        break;
      case ErrorSeverity.MEDIUM:
        logger.warn('MEDIUM SEVERITY ERROR', errorData);
        break;
      case ErrorSeverity.LOW:
        logger.info('LOW SEVERITY ERROR', errorData);
        break;
    }
  }

  public toJSON() {
    return {
      errorId: this.errorId,
      name: this.name,
      message: this.message,
      statusCode: this.statusCode,
      severity: this.severity,
      category: this.category,
      timestamp: this.timestamp,
      context: this.context,
    };
  }

  public toClientSafe() {
    // Only send safe information to client
    return {
      errorId: this.errorId,
      message: this.isOperational ? this.message : 'An unexpected error occurred',
      statusCode: this.statusCode,
      timestamp: this.timestamp,
    };
  }
}

/**
 * Specific Error Classes
 */

export class ValidationError extends AppError {
  constructor(message: string, context?: ErrorContext) {
    super(
      message,
      400,
      ErrorCategory.VALIDATION,
      ErrorSeverity.LOW,
      true,
      context
    );
  }
}

export class AuthenticationError extends AppError {
  constructor(message: string = 'Authentication failed', context?: ErrorContext) {
    super(
      message,
      401,
      ErrorCategory.AUTHENTICATION,
      ErrorSeverity.MEDIUM,
      true,
      context
    );
  }
}

export class AuthorizationError extends AppError {
  constructor(message: string = 'Access denied', context?: ErrorContext) {
    super(
      message,
      403,
      ErrorCategory.AUTHORIZATION,
      ErrorSeverity.MEDIUM,
      true,
      context
    );
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string = 'Resource', context?: ErrorContext) {
    super(
      `${resource} not found`,
      404,
      ErrorCategory.BUSINESS_LOGIC,
      ErrorSeverity.LOW,
      true,
      context
    );
  }
}

export class ConflictError extends AppError {
  constructor(message: string, context?: ErrorContext) {
    super(
      message,
      409,
      ErrorCategory.BUSINESS_LOGIC,
      ErrorSeverity.MEDIUM,
      true,
      context
    );
  }
}

export class RateLimitError extends AppError {
  constructor(message: string = 'Too many requests', context?: ErrorContext) {
    super(
      message,
      429,
      ErrorCategory.SECURITY,
      ErrorSeverity.MEDIUM,
      true,
      context
    );
  }
}

export class DatabaseError extends AppError {
  constructor(message: string, context?: ErrorContext) {
    super(
      message,
      500,
      ErrorCategory.DATABASE,
      ErrorSeverity.HIGH,
      false,
      context
    );
  }
}

export class ExternalAPIError extends AppError {
  constructor(service: string, message: string, context?: ErrorContext) {
    super(
      `External API Error (${service}): ${message}`,
      502,
      ErrorCategory.EXTERNAL_API,
      ErrorSeverity.HIGH,
      true,
      context
    );
  }
}

export class PaymentError extends AppError {
  constructor(message: string, context?: ErrorContext) {
    super(
      message,
      402,
      ErrorCategory.PAYMENT,
      ErrorSeverity.HIGH,
      true,
      context
    );
  }
}

export class GDPRError extends AppError {
  constructor(message: string, context?: ErrorContext) {
    super(
      message,
      500,
      ErrorCategory.GDPR,
      ErrorSeverity.CRITICAL,
      true,
      context
    );
  }
}

export class SecurityError extends AppError {
  constructor(message: string, context?: ErrorContext) {
    super(
      message,
      403,
      ErrorCategory.SECURITY,
      ErrorSeverity.CRITICAL,
      true,
      context
    );
  }
}

/**
 * Error Tracking Service
 */
export class ErrorTracker {
  private static instance: ErrorTracker;
  private isInitialized: boolean = false;

  private constructor() {}

  public static getInstance(): ErrorTracker {
    if (!ErrorTracker.instance) {
      ErrorTracker.instance = new ErrorTracker();
    }
    return ErrorTracker.instance;
  }

  /**
   * Initialize Sentry
   */
  public initialize(options: {
    dsn?: string;
    environment?: string;
    release?: string;
    tracesSampleRate?: number;
  }): void {
    if (this.isInitialized) {
      logger.warn('ErrorTracker already initialized');
      return;
    }

    const { dsn, environment, release, tracesSampleRate } = options;

    if (!dsn) {
      logger.warn('Sentry DSN not provided, error tracking disabled');
      return;
    }

    try {
      Sentry.init({
        dsn,
        environment: environment || process.env.NODE_ENV || 'development',
        release: release || process.env.NEXT_PUBLIC_APP_VERSION,
        tracesSampleRate: tracesSampleRate || 0.1,

        // Performance monitoring
        integrations: [
          Sentry.browserTracingIntegration(),
          Sentry.replayIntegration(),
        ],

        // Session replay
        replaysSessionSampleRate: 0.1,
        replaysOnErrorSampleRate: 1.0,

        // Filter sensitive data
        beforeSend(event, hint) {
          // Don't send errors in development
          if (process.env.NODE_ENV === 'development') {
            return null;
          }

          // Remove sensitive data
          if (event.request) {
            delete event.request.cookies;
            if (event.request.headers) {
              delete event.request.headers['authorization'];
              delete event.request.headers['cookie'];
            }
          }

          return event;
        },
      });

      this.isInitialized = true;
      logger.info('ErrorTracker initialized successfully');
    } catch (error) {
      logger.error({ error }, 'Failed to initialize ErrorTracker');
    }
  }

  /**
   * Capture error and send to monitoring service
   */
  public captureError(error: Error | AppError, context?: ErrorContext): string {
    const errorId = error instanceof AppError ? error.errorId : `ERR-${Date.now()}`;

    // Log to console/file
    logger.error({
      errorId,
      error: error.message,
      stack: error.stack,
      context,
    }, 'Error captured');

    // Send to Sentry if initialized
    if (this.isInitialized) {
      Sentry.withScope((scope) => {
        // Add context
        if (context) {
          scope.setContext('error_context', context);
          if (context.userId) scope.setUser({ id: context.userId });
          if (context.sessionId) scope.setTag('sessionId', context.sessionId);
          if (context.requestId) scope.setTag('requestId', context.requestId);
        }

        // Add error metadata
        if (error instanceof AppError) {
          scope.setLevel(this.getSentryLevel(error.severity));
          scope.setTag('errorCategory', error.category);
          scope.setTag('errorId', error.errorId);
          scope.setTag('isOperational', error.isOperational);
        }

        // Capture exception
        Sentry.captureException(error);
      });
    }

    return errorId;
  }

  /**
   * Capture message (for non-error events)
   */
  public captureMessage(
    message: string,
    level: 'info' | 'warning' | 'error' = 'info',
    context?: ErrorContext
  ): void {
    logger[level](message, context);

    if (this.isInitialized) {
      Sentry.withScope((scope) => {
        if (context) {
          scope.setContext('message_context', context);
        }
        Sentry.captureMessage(message, level as any);
      });
    }
  }

  /**
   * Set user context for error tracking
   */
  public setUser(user: { id: string; email?: string; username?: string }): void {
    if (this.isInitialized) {
      Sentry.setUser(user);
    }
  }

  /**
   * Clear user context
   */
  public clearUser(): void {
    if (this.isInitialized) {
      Sentry.setUser(null);
    }
  }

  /**
   * Add breadcrumb for debugging
   */
  public addBreadcrumb(breadcrumb: {
    message: string;
    category?: string;
    level?: 'info' | 'warning' | 'error';
    data?: Record<string, any>;
  }): void {
    if (this.isInitialized) {
      Sentry.addBreadcrumb({
        message: breadcrumb.message,
        category: breadcrumb.category || 'app',
        level: breadcrumb.level || 'info',
        data: breadcrumb.data,
        timestamp: Date.now() / 1000,
      });
    }

    logger.debug('Breadcrumb added', breadcrumb);
  }

  /**
   * Flush pending events (useful before shutdown)
   */
  public async flush(timeout: number = 2000): Promise<boolean> {
    if (this.isInitialized) {
      return await Sentry.flush(timeout);
    }
    return true;
  }

  /**
   * Convert error severity to Sentry level
   */
  private getSentryLevel(severity: ErrorSeverity): Sentry.SeverityLevel {
    switch (severity) {
      case ErrorSeverity.CRITICAL:
        return 'fatal';
      case ErrorSeverity.HIGH:
        return 'error';
      case ErrorSeverity.MEDIUM:
        return 'warning';
      case ErrorSeverity.LOW:
        return 'info';
      default:
        return 'error';
    }
  }
}

/**
 * Global error tracker instance
 */
export const errorTracker = ErrorTracker.getInstance();

/**
 * Utility function to handle async errors
 */
export function catchAsync(
  fn: (...args: any[]) => Promise<any>
): (...args: any[]) => Promise<any> {
  return async (...args: any[]) => {
    try {
      return await fn(...args);
    } catch (error) {
      if (error instanceof AppError) {
        errorTracker.captureError(error, error.context);
      } else {
        errorTracker.captureError(error as Error);
      }
      throw error;
    }
  };
}

/**
 * Error handler middleware for API routes
 */
export function handleAPIError(error: unknown, context?: ErrorContext): {
  error: {
    errorId: string;
    message: string;
    statusCode: number;
    timestamp: Date;
  };
  statusCode: number;
} {
  if (error instanceof AppError) {
    errorTracker.captureError(error, { ...context, ...error.context });
    return {
      error: error.toClientSafe(),
      statusCode: error.statusCode,
    };
  }

  // Handle unknown errors
  const unknownError = new AppError(
    'An unexpected error occurred',
    500,
    ErrorCategory.SYSTEM,
    ErrorSeverity.HIGH,
    false,
    context
  );

  errorTracker.captureError(unknownError, context);

  return {
    error: unknownError.toClientSafe(),
    statusCode: 500,
  };
}

/**
 * Check if error is operational (expected)
 */
export function isOperationalError(error: Error): boolean {
  if (error instanceof AppError) {
    return error.isOperational;
  }
  return false;
}
