# 2Seasons HVAC Metrics Tracking System

A comprehensive, production-ready metrics tracking system with SLO monitoring, alerting, and real-time dashboards.

## Overview

This metrics system provides:

- **9 Core Metrics with SLOs** - Track critical business and technical metrics
- **Time-Series Storage** - Efficient TimescaleDB-based storage with automatic compression
- **SLO Monitoring** - Real-time SLO compliance tracking with error budget management
- **Alerting** - Multi-channel alerts (Email, Slack, SMS, Webhook) with throttling
- **Dashboard Data** - Pre-aggregated metrics for fast dashboard rendering
- **Automatic Instrumentation** - API middleware and helper functions for easy integration

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Application Layer                        │
│  (API Routes, Pages, Background Jobs)                        │
└─────────────────┬───────────────────────────────────────────┘
                  │
    ┌─────────────┴────────────────┐
    │                              │
    v                              v
┌─────────────┐          ┌──────────────────┐
│ Collector   │          │ Instrumentation  │
│ (Batching)  │          │ (Auto-tracking)  │
└──────┬──────┘          └────────┬─────────┘
       │                          │
       └──────────┬───────────────┘
                  v
         ┌────────────────┐
         │  TimescaleDB   │
         │  (Hypertables) │
         └────────┬───────┘
                  │
    ┌─────────────┴────────────────┐
    │                              │
    v                              v
┌─────────────┐          ┌──────────────────┐
│ SLO Monitor │          │ Dashboard Data   │
│ (Violations)│          │ (Aggregations)   │
└──────┬──────┘          └──────────────────┘
       │
       v
┌─────────────┐
│   Alerts    │
│ (Multi-ch.) │
└─────────────┘
```

## Core Components

### 1. Metrics Collector (`collector.ts`)

Collects and batches metrics for efficient database insertion.

**Features:**
- Batching (default: 100 metrics per batch, 5s flush interval)
- Multiple metric types: counter, gauge, histogram, summary
- Automatic metadata enrichment
- Retry logic with exponential backoff
- Memory-efficient buffer management

**Usage:**

```typescript
import { counter, gauge, timing, measure } from '@/lib/metrics';

// Simple counter
counter('user.login', 1, { method: 'email' });

// Gauge value
gauge('system.cpu_usage', 45.2, { host: 'web-1' });

// Timing metric
timing('api.response_time', 123.45, { endpoint: '/api/bookings' });

// Measure function execution
const result = await measure('db.query', async () => {
  return await database.query('SELECT * FROM users');
});
```

### 2. SLO Monitor (`slo-monitor.ts`)

Monitors Service Level Objectives and detects violations.

**Features:**
- Real-time SLO compliance calculation
- Error budget tracking with burn rate
- Automatic violation detection
- Alert triggering on breach
- Historical violation tracking

**Usage:**

```typescript
import { getSLOMonitor } from '@/lib/metrics';

const monitor = getSLOMonitor();

// Get SLO status
const status = await monitor.getSLOStatusSummary();

// Check for violations
await monitor.detectAndRecordViolations();

// Get error budget
const budget = await monitor.calculateErrorBudget('slo-id');

// Resolve violation
await monitor.resolveViolation('violation-id', 'user-id', 'Fixed by restarting service');
```

### 3. Dashboard Data (`dashboard-data.ts`)

Provides aggregated metrics for dashboard visualization.

**Features:**
- Fast queries using continuous aggregates
- Multiple time granularities (1min, 5min, 1hour, 1day)
- Percentile calculations (p50, p90, p95, p99)
- Trend analysis with comparison
- CSV/JSON export

**Usage:**

```typescript
import { getDashboardData, createTimeRange } from '@/lib/metrics';

const dashboard = getDashboardData();

// Get dashboard metrics
const timeRange = createTimeRange('day'); // last 24 hours
const metrics = await dashboard.getDashboardMetrics(timeRange);

// Get time series
const timeSeries = await dashboard.getTimeSeries(
  'api.response_time',
  timeRange,
  '5min'
);

// Get trend comparison
const trend = await dashboard.getMetricTrend(
  'api.response_time',
  timeRange,
  'previous_period'
);

// Export data
const exportData = await dashboard.exportMetricData(
  'api.response_time',
  timeRange,
  'csv'
);
```

### 4. Instrumentation (`instrumentation.ts`)

Automatic tracking for common application events.

**Features:**
- API middleware for automatic request tracking
- Database query instrumentation
- User event tracking
- Business metrics (bookings, revenue, satisfaction)
- System health monitoring

**Usage:**

```typescript
import {
  withMetrics,
  instrumentQuery,
  trackBookingStep,
  trackRevenue,
  trackError,
} from '@/lib/metrics';

// Wrap API handler
export const GET = withMetrics(async (req) => {
  // Your handler code
  return NextResponse.json({ data: 'result' });
});

// Instrument database query
const users = await instrumentQuery(
  'get_users',
  () => database.query('SELECT * FROM users'),
  { table: 'users', operation: 'select' }
);

// Track business events
trackBookingStep('completed', 'booking-id', 'customer-id');
trackRevenue(1500.00, { technicianId: 'tech-1', category: 'installation' });

// Track errors
try {
  await riskyOperation();
} catch (error) {
  trackError(error, { severity: 'critical', userId: 'user-1' });
  throw error;
}
```

### 5. Alert Manager (`alerts.ts`)

Multi-channel alerting with throttling and history.

**Features:**
- Multiple channels: Email, Slack, SMS, Webhook
- Alert throttling/cooldown
- Severity-based routing
- Alert acknowledgement and resolution
- Complete history tracking

**Usage:**

```typescript
import { sendAlert } from '@/lib/metrics';

await sendAlert({
  severity: 'critical',
  title: 'High Error Rate Detected',
  message: 'Error rate has exceeded 1% threshold',
  metricName: 'api.error_rate',
  metricValue: 1.5,
  thresholdValue: 1.0,
  recipients: ['ops@2seasons.com'],
  channels: ['email', 'slack'],
});
```

## The 9 Core Metrics with SLOs

### 1. System Uptime
- **Target:** 99.9% availability
- **Metric:** `system.availability`
- **SLO:** >= 99.9% uptime over 30-day rolling window

### 2. API Response Times
- **Target:** < 200ms (p95)
- **Metric:** `api.response_time`
- **SLO:** 95th percentile under 200ms

### 3. Error Rates
- **Target:** < 0.1% errors
- **Metric:** `api.error_rate`
- **SLO:** Less than 0.1% of requests result in errors

### 4. User Session Duration
- **Target:** Track engagement
- **Metric:** `user.session_duration`
- **Purpose:** Monitor user engagement trends

### 5. Feature Adoption Rates
- **Target:** Track feature usage
- **Metric:** `feature.adoption_rate`
- **Purpose:** Measure adoption of new features

### 6. Customer Satisfaction (CSAT)
- **Target:** >= 4.5/5.0
- **Metric:** `customer.satisfaction_score`
- **SLO:** Average rating >= 4.5 from reviews

### 7. Booking Conversion Rate
- **Target:** >= 70%
- **Metric:** `booking.conversion_rate`
- **Purpose:** Track booking funnel efficiency

### 8. Revenue Per Technician
- **Target:** >= $1000/day
- **Metric:** `business.revenue_per_tech`
- **Purpose:** Monitor technician productivity

### 9. Average Response Time
- **Target:** < 1 hour
- **Metric:** `support.response_time`
- **SLO:** 95% of support tickets responded to within 1 hour

## API Endpoints

### GET `/api/metrics/dashboard`
Get comprehensive dashboard metrics.

**Query Parameters:**
- `period`: 'hour' | 'day' | 'week' | 'month' | '90days'
- `start`: ISO date string (optional)
- `end`: ISO date string (optional)

**Response:**
```json
{
  "success": true,
  "data": {
    "systemUptime": 99.95,
    "apiResponseTimeP95": 145.2,
    "errorRate": 0.05,
    "activeUsers": 1234,
    "avgSessionDuration": 456.7,
    "bookingConversionRate": 72.3,
    "revenuePerTechnician": 1150.00,
    "customerSatisfaction": 4.6,
    "avgResponseTime": 3200,
    "trends": {
      "system.availability": "stable",
      "api.response_time": "down",
      "api.error_rate": "down"
    }
  }
}
```

### GET `/api/metrics/slo-status`
Get SLO status and violations.

**Query Parameters:**
- `sloId`: Specific SLO ID (optional)
- `category`: Filter by category (optional)
- `includeViolations`: Include active violations (boolean)

### GET `/api/metrics/history`
Get historical metrics data.

**Query Parameters:**
- `type`: 'metrics' | 'violations' | 'alerts' | 'comparison' | 'top' | 'export'
- `metricName`: Metric name (for type=metrics)
- `sloId`: SLO ID (for type=violations)
- `start`: ISO date string
- `end`: ISO date string
- `granularity`: '1min' | '5min' | '1hour' | '1day'
- `limit`: Number of results (default: 100)
- `offset`: Pagination offset (default: 0)

### POST `/api/metrics/record`
Manually record metrics.

**Body:**
```json
{
  "metricName": "custom.metric",
  "metricType": "gauge",
  "value": 42.0,
  "tags": {
    "environment": "production",
    "service": "api"
  },
  "userId": "user-id",
  "sessionId": "session-id"
}
```

### PUT `/api/metrics/record`
Batch record or execute metric actions.

**Body:**
```json
{
  "action": "batch" | "counter" | "gauge" | "timing" | "request" | "session" | "booking" | "revenue" | "satisfaction" | "flush",
  "data": { /* action-specific data */ }
}
```

## Database Schema

### Key Tables

- **metrics_data** - Main time-series data (TimescaleDB hypertable)
- **slo_definitions** - SLO configuration
- **slo_violations** - Violation tracking
- **metric_aggregates** - Pre-computed aggregations
- **alert_rules** - Alert configuration
- **alert_history** - Alert delivery tracking

### Continuous Aggregates

- **metrics_1min_cagg** - 1-minute aggregates (real-time monitoring)
- **metrics_5min_cagg** - 5-minute aggregates (dashboards)
- **metrics_1hour_cagg** - 1-hour aggregates (historical analysis)

### Materialized Views

- **slo_status_summary** - Current SLO status for all SLOs
- **metrics_hourly_summary** - Hourly summaries for last 7 days

## Configuration

### Environment Variables

```bash
# Database (Supabase)
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Email Alerts (Resend)
RESEND_API_KEY=your-resend-key
ALERT_EMAIL=ops@2seasons.com

# Slack Alerts
SLACK_WEBHOOK_URL=your-slack-webhook-url

# SMS Alerts (Twilio)
TWILIO_ACCOUNT_SID=your-account-sid
TWILIO_AUTH_TOKEN=your-auth-token
TWILIO_PHONE_NUMBER=+1234567890
ALERT_PHONE=+1234567890

# Webhook Alerts
ALERT_WEBHOOK_URL=https://your-webhook-url.com

# Collector Configuration
METRICS_BATCH_SIZE=100
METRICS_FLUSH_INTERVAL=5000
```

### Collector Configuration

```typescript
import { getMetricsCollector } from '@/lib/metrics';

const collector = getMetricsCollector({
  batchSize: 100,              // Metrics per batch
  flushInterval: 5000,         // Milliseconds
  maxRetries: 3,               // Retry attempts
  environment: 'production',
  serviceName: '2seasons-hvac',
  enableBatching: true,
});
```

## Performance Optimization

### TimescaleDB Features

- **Hypertables** - Automatic partitioning by time
- **Continuous Aggregates** - Real-time pre-aggregation
- **Compression** - 7-day compression policy
- **Retention** - 13-month data retention

### Query Optimization

- Indexes on common query patterns
- Materialized views for dashboards
- Batch inserts for high throughput
- Connection pooling

### Best Practices

1. **Use batching** - Don't flush after every metric
2. **Leverage continuous aggregates** - Query pre-aggregated data
3. **Set appropriate granularity** - Use 5min for dashboards, 1hour for reports
4. **Use tags wisely** - Don't create high-cardinality tags
5. **Monitor buffer size** - Alert if metrics aren't being flushed

## Monitoring the Metrics System

Monitor the metrics system itself:

```typescript
import { recordHealthCheck } from '@/lib/metrics';

// Check metrics system health
recordHealthCheck('metrics-collector', true, 5.2);

// Monitor buffer size
const collector = getMetricsCollector();
gauge('metrics.buffer_size', collector.getBufferSize());
```

## Testing

```typescript
// Unit tests
import { getMetricsCollector } from '@/lib/metrics';

describe('MetricsCollector', () => {
  it('should batch metrics', () => {
    const collector = getMetricsCollector({ enableBatching: true });
    collector.counter('test.metric', 1);
    expect(collector.getBufferSize()).toBe(1);
  });
});

// Integration tests
describe('Metrics API', () => {
  it('should record metric via API', async () => {
    const response = await fetch('/api/metrics/record', {
      method: 'POST',
      body: JSON.stringify({
        metricName: 'test.metric',
        value: 42,
      }),
    });
    expect(response.ok).toBe(true);
  });
});
```

## Troubleshooting

### Metrics not appearing

1. Check buffer size: `GET /api/metrics/record`
2. Manually flush: `PUT /api/metrics/record` with `action: 'flush'`
3. Check database connection
4. Review logs for errors

### High memory usage

- Reduce `batchSize`
- Decrease `flushInterval`
- Enable batching: `enableBatching: true`

### Slow dashboard queries

- Use continuous aggregates instead of raw data
- Refresh materialized views: `SELECT refresh_metrics_views()`
- Increase aggregation granularity (1hour vs 1min)

### Alerts not sending

- Check environment variables
- Review alert history: `GET /api/metrics/history?type=alerts`
- Check throttling/cooldown settings

## Migration

Run the migration to set up the schema:

```bash
# Apply migration
psql $DATABASE_URL -f supabase/migrations/20241014000004_metrics_system.sql

# Verify installation
psql $DATABASE_URL -c "SELECT * FROM slo_definitions;"
```

## Example: Complete Implementation

```typescript
// 1. Import metrics
import {
  counter,
  timing,
  trackBookingStep,
  trackRevenue,
  withMetrics,
} from '@/lib/metrics';

// 2. Wrap API route
export const POST = withMetrics(async (req) => {
  const start = Date.now();

  try {
    // 3. Track business event
    trackBookingStep('started', bookingId, customerId);

    // 4. Execute business logic
    const result = await createBooking(data);

    // 5. Track success
    trackBookingStep('completed', bookingId, customerId);
    trackRevenue(result.amount, { technicianId: result.techId });

    // 6. Record timing
    timing('booking.creation_time', Date.now() - start);
    counter('booking.created', 1, { service: result.service });

    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    // 7. Track error
    trackError(error, { severity: 'high' });
    throw error;
  }
});
```

## Support

For issues or questions:
- Check logs: `logger.info/error` calls
- Review alert history: `/api/metrics/history?type=alerts`
- Monitor SLO status: `/api/metrics/slo-status`

---

**Version:** 1.0.0
**Last Updated:** 2024-10-14
**Maintainer:** 2Seasons HVAC Engineering Team
