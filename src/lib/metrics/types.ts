// src/lib/metrics/types.ts
// Shared TypeScript types for the metrics tracking system

// =====================================================
// CORE METRIC TYPES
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
  userId?: string;
  sessionId?: string;
  bookingId?: string;
  technicianId?: string;
  customerId?: string;
  endpoint?: string;
  httpMethod?: string;
  statusCode?: number;
  errorMessage?: string;
  durationMs?: number;
  count?: number;
  sum?: number;
  min?: number;
  max?: number;
  p50?: number;
  p95?: number;
  p99?: number;
}

// =====================================================
// SLO TYPES
// =====================================================

export type SLOStatus = 'healthy' | 'warning' | 'breached' | 'critical';
export type ComparisonOperator = '<' | '>' | '<=' | '>=' | '=';

export interface SLODefinition {
  id: string;
  name: string;
  displayName: string;
  description?: string;
  category?: string;
  metricName: string;
  targetValue: number;
  comparisonOperator: ComparisonOperator;
  targetPercentage?: number;
  windowDuration: string;
  evaluationFrequency: string;
  errorBudgetPercentage?: number;
  alertOnBreach: boolean;
  alertThresholdPercentage?: number;
  fastBurnRate?: number;
  slowBurnRate?: number;
  active: boolean;
  priority: number;
  ownerEmail?: string;
  runbookUrl?: string;
  dashboardUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SLOViolation {
  id: string;
  sloId: string;
  detectedAt: string;
  resolvedAt?: string;
  durationSeconds?: number;
  actualValue: number;
  targetValue: number;
  deviationPercentage?: number;
  errorBudgetConsumed?: number;
  errorBudgetRemaining?: number;
  burnRate?: number;
  severity: AlertSeverity;
  status: SLOStatus;
  alertSent: boolean;
  alertSentAt?: string;
  acknowledged: boolean;
  acknowledgedAt?: string;
  acknowledgedBy?: string;
  context?: Record<string, any>;
  incidentUrl?: string;
  rootCause?: string;
  resolutionNotes?: string;
}

export interface ErrorBudget {
  errorBudgetPercentage: number;
  errorBudgetConsumed: number;
  errorBudgetRemaining: number;
  burnRate: number;
  timeToExhaustion?: string;
}

export interface SLOCompliance {
  compliancePercentage: number;
  totalMeasurements: number;
  successfulMeasurements: number;
  failedMeasurements: number;
}

export interface SLOStatusSummary {
  id: string;
  name: string;
  displayName: string;
  category?: string;
  targetValue: number;
  targetPercentage?: number;
  errorBudgetPercentage?: number;
  currentStatus: SLOStatus;
  errorBudgetRemaining?: number;
  activeViolations: number;
  violationsLast30d: number;
  lastViolationAt?: string;
  lastUpdated: string;
}

// =====================================================
// ALERT TYPES
// =====================================================

export type AlertSeverity = 'info' | 'warning' | 'critical' | 'emergency';
export type AlertChannel = 'email' | 'slack' | 'sms' | 'webhook';

export interface AlertConfig {
  name: string;
  displayName: string;
  description?: string;
  metricName: string;
  conditionOperator: ComparisonOperator;
  thresholdValue: number;
  evaluationWindow: string;
  consecutiveBreaches: number;
  severity: AlertSeverity;
  priority: number;
  channels: AlertChannel[];
  emailRecipients?: string[];
  slackWebhookUrl?: string;
  webhookUrl?: string;
  cooldownDuration: string;
  enabled: boolean;
  runbookUrl?: string;
}

export interface Alert {
  severity: AlertSeverity;
  title: string;
  message: string;
  sloId?: string;
  violationId?: string;
  metricName?: string;
  metricValue?: number;
  thresholdValue?: number;
  recipients?: string[];
  channels?: AlertChannel[];
  metadata?: Record<string, any>;
}

export interface AlertHistory {
  id: string;
  alertRuleId?: string;
  sloViolationId?: string;
  alertName: string;
  severity: AlertSeverity;
  message: string;
  metricValue?: number;
  thresholdValue?: number;
  channel: AlertChannel;
  recipient: string;
  sentAt: string;
  delivered: boolean;
  deliveryConfirmedAt?: string;
  acknowledged: boolean;
  acknowledgedAt?: string;
  acknowledgedBy?: string;
  resolvedAt?: string;
  errorMessage?: string;
  retryCount: number;
}

// =====================================================
// DASHBOARD TYPES
// =====================================================

export interface TimeRange {
  start: Date;
  end: Date;
}

export interface MetricAggregation {
  metricName: string;
  count: number;
  avg: number;
  min: number;
  max: number;
  p50?: number;
  p90?: number;
  p95?: number;
  p99?: number;
  stddev?: number;
  sum?: number;
  errorCount?: number;
  errorRate?: number;
}

export interface TimeSeriesPoint {
  timestamp: string;
  value: number;
  count?: number;
}

export interface MetricTrend {
  metricName: string;
  current: MetricAggregation;
  previous: MetricAggregation;
  percentageChange: number;
  trend: 'up' | 'down' | 'stable';
  isImproving: boolean;
}

export interface DashboardMetrics {
  systemUptime: number;
  apiResponseTimeP95: number;
  errorRate: number;
  activeUsers: number;
  avgSessionDuration: number;
  bookingConversionRate: number;
  revenuePerTechnician: number;
  customerSatisfaction: number;
  avgResponseTime: number;
  trends: {
    [key: string]: 'up' | 'down' | 'stable';
  };
}

export interface MetricExport {
  metricName: string;
  data: Array<{
    timestamp: string;
    value: number;
    [key: string]: any;
  }>;
  aggregation: MetricAggregation;
  timeRange: TimeRange;
  exportedAt: string;
}

// =====================================================
// CONFIGURATION TYPES
// =====================================================

export interface CollectorConfig {
  batchSize: number;
  flushInterval: number;
  maxRetries: number;
  environment: string;
  serviceName: string;
  enableBatching: boolean;
}

// =====================================================
// API TYPES
// =====================================================

export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T = any> {
  success: boolean;
  data: T[];
  pagination: {
    limit: number;
    offset: number;
    total: number;
  };
}

export interface DashboardAPIResponse extends APIResponse<DashboardMetrics> {
  timeRange: {
    start: string;
    end: string;
  };
}

export interface SLOStatusAPIResponse extends APIResponse<SLOStatusSummary[]> {}

export interface MetricHistoryAPIResponse extends APIResponse<{
  metricName: string;
  timeSeries: TimeSeriesPoint[];
  aggregation: MetricAggregation;
  trend: MetricTrend;
  timeRange: {
    start: string;
    end: string;
  };
}> {}

export interface RecordMetricRequest {
  metricName: string;
  metricType?: MetricType;
  value: number;
  tags?: MetricTags;
  userId?: string;
  sessionId?: string;
  bookingId?: string;
  technicianId?: string;
  customerId?: string;
  endpoint?: string;
  httpMethod?: string;
  statusCode?: number;
  errorMessage?: string;
  durationMs?: number;
}

export interface BatchRecordRequest {
  action: 'batch' | 'counter' | 'gauge' | 'histogram' | 'timing' | 'request' | 'session' | 'booking' | 'revenue' | 'satisfaction' | 'flush';
  data: any;
}

// =====================================================
// DATABASE TYPES
// =====================================================

export interface MetricsDataRow {
  id: number;
  metric_name: string;
  metric_type: MetricType;
  value: number;
  count?: number;
  sum?: number;
  min?: number;
  max?: number;
  p50?: number;
  p95?: number;
  p99?: number;
  tags: Record<string, any>;
  user_id?: string;
  session_id?: string;
  booking_id?: string;
  technician_id?: string;
  customer_id?: string;
  endpoint?: string;
  http_method?: string;
  status_code?: number;
  error_message?: string;
  timestamp: string;
  duration_ms?: number;
  environment: string;
  service_name: string;
  host_name?: string;
}

export interface SLODefinitionRow {
  id: string;
  name: string;
  display_name: string;
  description?: string;
  category?: string;
  metric_name: string;
  target_value: number;
  comparison_operator: ComparisonOperator;
  target_percentage?: number;
  window_duration: string;
  evaluation_frequency: string;
  error_budget_percentage?: number;
  alert_on_breach: boolean;
  alert_threshold_percentage?: number;
  fast_burn_rate?: number;
  slow_burn_rate?: number;
  active: boolean;
  priority: number;
  owner_email?: string;
  runbook_url?: string;
  dashboard_url?: string;
  created_at: string;
  updated_at: string;
  created_by?: string;
}

export interface SLOViolationRow {
  id: string;
  slo_id: string;
  detected_at: string;
  resolved_at?: string;
  duration_seconds?: number;
  actual_value: number;
  target_value: number;
  deviation_percentage?: number;
  error_budget_consumed?: number;
  error_budget_remaining?: number;
  burn_rate?: number;
  severity: AlertSeverity;
  status: SLOStatus;
  alert_sent: boolean;
  alert_sent_at?: string;
  acknowledged: boolean;
  acknowledged_at?: string;
  acknowledged_by?: string;
  context?: Record<string, any>;
  incident_url?: string;
  root_cause?: string;
  resolution_notes?: string;
  created_at: string;
  updated_at: string;
}

export interface MetricAggregateRow {
  id: number;
  metric_name: string;
  aggregation_window: string;
  window_start: string;
  window_end: string;
  count: number;
  sum?: number;
  avg?: number;
  min?: number;
  max?: number;
  stddev?: number;
  p50?: number;
  p90?: number;
  p95?: number;
  p99?: number;
  rate_per_second?: number;
  error_count: number;
  error_rate?: number;
  tags: Record<string, any>;
  timestamp: string;
  created_at: string;
}

export interface AlertRuleRow {
  id: string;
  name: string;
  display_name: string;
  description?: string;
  metric_name: string;
  condition_operator: ComparisonOperator;
  threshold_value: number;
  evaluation_window: string;
  consecutive_breaches: number;
  severity: AlertSeverity;
  priority: number;
  channels: AlertChannel[];
  email_recipients?: string[];
  slack_webhook_url?: string;
  webhook_url?: string;
  cooldown_duration: string;
  last_alert_sent_at?: string;
  enabled: boolean;
  runbook_url?: string;
  created_at: string;
  updated_at: string;
  created_by?: string;
}

export interface AlertHistoryRow {
  id: string;
  alert_rule_id?: string;
  slo_violation_id?: string;
  alert_name: string;
  severity: AlertSeverity;
  message: string;
  metric_value?: number;
  threshold_value?: number;
  channel: AlertChannel;
  recipient: string;
  sent_at: string;
  delivered: boolean;
  delivery_confirmed_at?: string;
  acknowledged: boolean;
  acknowledged_at?: string;
  acknowledged_by?: string;
  resolved_at?: string;
  context?: Record<string, any>;
  error_message?: string;
  retry_count: number;
  created_at: string;
}

// =====================================================
// UTILITY TYPES
// =====================================================

export type Granularity = '1min' | '5min' | '1hour' | '1day';
export type TimePeriod = 'hour' | 'day' | 'week' | 'month' | '90days';
export type ExportFormat = 'json' | 'csv';
export type SortBy = 'count' | 'avg' | 'max' | 'error_rate';
export type ComparisonType = 'previous_period' | 'same_period_last_week' | 'same_period_last_month';

// =====================================================
// FUNCTION PARAMETER TYPES
// =====================================================

export interface RecordRequestOptions {
  endpoint: string;
  method: string;
  statusCode: number;
  durationMs: number;
  userId?: string;
  sessionId?: string;
  error?: Error;
  tags?: MetricTags;
}

export interface TrackErrorOptions {
  userId?: string;
  endpoint?: string;
  severity?: 'low' | 'medium' | 'high' | 'critical';
  tags?: MetricTags;
}

export interface TrackPageViewMetadata {
  sessionId?: string;
  referrer?: string;
  loadTime?: number;
}

export interface TrackSupportTicketMetadata {
  customerId?: string;
  responseTimeSeconds?: number;
  resolutionTimeSeconds?: number;
  category?: string;
  priority?: string;
}

export interface TrackRevenueMetadata {
  bookingId?: string;
  customerId?: string;
  technicianId?: string;
  category?: string;
}

export interface TrackSatisfactionMetadata {
  bookingId?: string;
  technicianId?: string;
  category?: string;
}

export interface GetAlertHistoryFilters {
  severity?: AlertSeverity;
  channel?: AlertChannel;
  startDate?: Date;
  endDate?: Date;
  unacknowledged?: boolean;
}

// =====================================================
// EVENT TYPES
// =====================================================

export type BookingEvent = 'started' | 'completed' | 'cancelled' | 'abandoned';
export type SupportTicketEvent = 'created' | 'responded' | 'resolved';
export type FeatureFlagEvent = 'enabled' | 'disabled' | 'evaluated';
export type ResourceType = 'cpu' | 'memory' | 'disk' | 'network';

// =====================================================
// CONSTANTS
// =====================================================

export const METRIC_TYPES: MetricType[] = ['counter', 'gauge', 'histogram', 'summary'];
export const ALERT_SEVERITIES: AlertSeverity[] = ['info', 'warning', 'critical', 'emergency'];
export const ALERT_CHANNELS: AlertChannel[] = ['email', 'slack', 'sms', 'webhook'];
export const SLO_STATUSES: SLOStatus[] = ['healthy', 'warning', 'breached', 'critical'];
export const COMPARISON_OPERATORS: ComparisonOperator[] = ['<', '>', '<=', '>=', '='];
export const TIME_PERIODS: TimePeriod[] = ['hour', 'day', 'week', 'month', '90days'];
export const GRANULARITIES: Granularity[] = ['1min', '5min', '1hour', '1day'];

// =====================================================
// TYPE GUARDS
// =====================================================

export function isMetricType(value: string): value is MetricType {
  return METRIC_TYPES.includes(value as MetricType);
}

export function isAlertSeverity(value: string): value is AlertSeverity {
  return ALERT_SEVERITIES.includes(value as AlertSeverity);
}

export function isAlertChannel(value: string): value is AlertChannel {
  return ALERT_CHANNELS.includes(value as AlertChannel);
}

export function isSLOStatus(value: string): value is SLOStatus {
  return SLO_STATUSES.includes(value as SLOStatus);
}

export function isComparisonOperator(value: string): value is ComparisonOperator {
  return COMPARISON_OPERATORS.includes(value as ComparisonOperator);
}
