// src/lib/metrics/index.ts
// Centralized exports for the metrics tracking system

// Collector
export {
  getMetricsCollector,
  MetricsCollector,
  counter,
  gauge,
  histogram,
  timing,
  recordRequest,
  flush,
  measure,
  startTimer,
  type MetricType,
  type MetricTags,
  type MetricPoint,
  type CollectorConfig,
} from './collector';

// SLO Monitor
export {
  getSLOMonitor,
  SLOMonitor,
  type SLOStatus,
  type ComparisonOperator,
  type SLODefinition,
  type SLOViolation,
  type ErrorBudget,
  type SLOCompliance,
  type SLOStatusSummary,
} from './slo-monitor';

// Dashboard Data
export {
  getDashboardData,
  DashboardData,
  createTimeRange,
  type TimeRange,
  type MetricAggregation,
  type TimeSeriesPoint,
  type MetricTrend,
  type DashboardMetrics,
  type MetricExport,
} from './dashboard-data';

// Instrumentation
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
} from './instrumentation';

// Alerts
export {
  getAlertManager,
  AlertManager,
  sendAlert,
  type AlertSeverity,
  type AlertChannel,
  type AlertConfig,
  type Alert,
  type AlertHistory,
} from './alerts';
