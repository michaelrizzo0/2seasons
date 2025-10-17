/**
 * Error Boundary Component
 * Catches React errors and provides fallback UI with monitoring integration
 */

"use client";

import React, { Component, ErrorInfo, ReactNode } from "react";
import Link from "next/link";
import { errorTracker, AppError, ErrorCategory, ErrorSeverity } from "@/lib/error-tracking";
import { logger } from "@/lib/logger";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  showDetails?: boolean;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  errorId?: string;
}

/**
 * Global Error Boundary
 * Catches all unhandled errors in the component tree
 */
export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      error,
      errorInfo: null,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Create app error with context
    const appError = new AppError(
      error.message,
      500,
      ErrorCategory.SYSTEM,
      ErrorSeverity.HIGH,
      false,
      {
        componentStack: errorInfo.componentStack,
        errorBoundary: "GlobalErrorBoundary",
      }
    );

    // Track error
    const errorId = errorTracker.captureError(appError);

    logger.error(`Error caught by ErrorBoundary: ${error.message} [ID: ${errorId}]`);

    this.setState({
      error,
      errorInfo,
      errorId,
    });

    // Call optional error callback
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }
  }

  private handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: undefined,
    });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-screen flex items-center justify-center p-6">
          <div className="max-w-md w-full glass rounded-xl2 p-8 text-center space-y-4">
            <div className="text-6xl">⚠️</div>
            <h1 className="text-2xl font-semibold">Something went wrong</h1>
            <p className="text-white/70">
              We're sorry, but something unexpected happened. Our team has been
              notified and is working on a fix.
            </p>

            {this.state.errorId && (
              <div className="mt-4 p-3 bg-black/20 rounded text-center">
                <p className="text-sm text-white/70">
                  Error ID: <span className="font-mono font-medium">{this.state.errorId}</span>
                </p>
                <p className="text-xs text-white/50 mt-1">
                  Please reference this ID when contacting support
                </p>
              </div>
            )}

            {(process.env.NODE_ENV === "development" || this.props.showDetails) &&
              this.state.error && (
                <details className="mt-4 text-left">
                  <summary className="cursor-pointer text-sm text-white/60 hover:text-white/80">
                    Technical Details
                  </summary>
                  <pre className="mt-2 p-3 bg-black/30 rounded text-xs overflow-auto max-h-40">
                    {this.state.error.message}
                    {this.state.error.stack}
                  </pre>
                </details>
              )}

            <div className="flex gap-3 justify-center pt-4">
              <button
                onClick={this.handleReset}
                className="btn btn-primary"
              >
                Try Again
              </button>
              <button
                onClick={() => window.location.reload()}
                className="btn btn-outline"
              >
                Reload Page
              </button>
            </div>

            <Link href="/" className="btn btn-outline mt-2 w-full">
              Go to Homepage
            </Link>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

/**
 * Feature-specific Error Boundary
 * For catching errors in specific features without breaking the entire app
 */
interface FeatureErrorBoundaryProps {
  children: ReactNode;
  featureName: string;
  fallback?: ReactNode;
}

export class FeatureErrorBoundary extends Component<
  FeatureErrorBoundaryProps,
  State
> {
  constructor(props: FeatureErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      error,
      errorInfo: null,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    const appError = new AppError(
      error.message,
      500,
      ErrorCategory.SYSTEM,
      ErrorSeverity.MEDIUM,
      false,
      {
        feature: this.props.featureName,
        componentStack: errorInfo.componentStack,
        errorBoundary: "FeatureErrorBoundary",
      }
    );

    const errorId = errorTracker.captureError(appError);

    logger.error(`Error in feature: ${this.props.featureName} - ${error.message} [ID: ${errorId}]`);

    this.setState({
      error,
      errorInfo,
      errorId,
    });
  }

  private handleRetry = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: undefined,
    });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="p-6 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-start">
            <svg
              className="w-5 h-5 text-red-600 mt-0.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <div className="ml-3 flex-1">
              <h3 className="text-sm font-medium text-red-800">
                {this.props.featureName} Unavailable
              </h3>
              <p className="mt-1 text-sm text-red-700">
                This feature is temporarily unavailable. Please try again later.
              </p>
              {this.state.errorId && (
                <p className="mt-2 text-xs text-red-600">
                  Error ID: {this.state.errorId}
                </p>
              )}
              <button
                onClick={this.handleRetry}
                className="mt-3 text-sm font-medium text-red-800 hover:text-red-900 underline"
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

/**
 * Async Error Boundary
 * For catching errors in async operations
 */
export function AsyncErrorBoundary({
  children,
  fallback,
}: {
  children: ReactNode;
  fallback?: ReactNode;
}) {
  return (
    <ErrorBoundary fallback={fallback}>
      <React.Suspense fallback={fallback || <div>Loading...</div>}>
        {children}
      </React.Suspense>
    </ErrorBoundary>
  );
}

/**
 * HOC to wrap components with error boundary
 */
export function withErrorBoundary<P extends object>(
  Component: React.ComponentType<P>,
  errorBoundaryProps?: Omit<Props, "children">
) {
  return function WithErrorBoundary(props: P) {
    return (
      <ErrorBoundary {...errorBoundaryProps}>
        <Component {...props} />
      </ErrorBoundary>
    );
  };
}

export default ErrorBoundary;
