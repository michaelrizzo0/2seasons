# Metrics System Quick Start Guide

Get up and running with the 2Seasons HVAC metrics tracking system in 5 minutes.

## Prerequisites

- PostgreSQL with TimescaleDB extension
- Supabase project (or PostgreSQL connection)
- Node.js 18+ with TypeScript

## 1. Install Database Schema (2 minutes)

Run the migration to set up all tables, functions, and SLOs:

```bash
# Using psql
psql $DATABASE_URL -f supabase/migrations/20241014000004_metrics_system.sql

# Or using Supabase CLI
supabase db push
```

Verify installation:

```bash
psql $DATABASE_URL -c "SELECT name, display_name FROM slo_definitions;"
```

You should see 9 SLO definitions.

## 2. Configure Environment Variables (1 minute)

Add to your `.env.local`:

```bash
# Required
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Optional (for alerts)
RESEND_API_KEY=your-resend-key           # Email alerts
SLACK_WEBHOOK_URL=your-slack-webhook     # Slack alerts
ALERT_EMAIL=ops@2seasons.com             # Default recipient
```

## 3. Start Collecting Metrics (2 minutes)

### Option A: Automatic (Recommended)

Wrap your API routes with the metrics middleware:

```typescript
// src/app/api/example/route.ts
import { withMetrics } from '@/lib/metrics';
import { NextResponse } from 'next/server';

export const GET = withMetrics(async (req) => {
  // Your code here - metrics are automatically collected!
  const data = await fetchData();
  return NextResponse.json(data);
});
```

That's it! You now get:
- ✅ Response time tracking
- ✅ Error rate monitoring
- ✅ Request counting
- ✅ Status code tracking

### Option B: Manual

For more control, use the metrics functions directly:

```typescript
import { counter, timing, gauge } from '@/lib/metrics';

// Count events
counter('user.login', 1, { method: 'email' });

// Track timing
const start = Date.now();
await doSomething();
timing('operation.duration', Date.now() - start);

// Record values
gauge('system.queue_size', 42);
```

## 4. Track Business Metrics

### Track Bookings

```typescript
import { trackBookingStep } from '@/lib/metrics';

// When booking starts
trackBookingStep('started', bookingId, customerId);

// When booking completes
trackBookingStep('completed', bookingId, customerId);
```

### Track Revenue

```typescript
import { trackRevenue } from '@/lib/metrics';

trackRevenue(1500.00, {
  technicianId: 'tech-123',
  bookingId: 'booking-456',
  category: 'installation',
});
```

### Track Customer Satisfaction

```typescript
import { trackCustomerSatisfaction } from '@/lib/metrics';

// After customer leaves a review
trackCustomerSatisfaction(4.8, customerId, {
  bookingId: 'booking-456',
  technicianId: 'tech-123',
});
```

## 5. View Your Metrics

### Dashboard API

```bash
# Get all dashboard metrics for the last 24 hours
curl http://localhost:3000/api/metrics/dashboard?period=day

# Response includes all 9 key metrics:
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
    "avgResponseTime": 3200
  }
}
```

### SLO Status

```bash
# Check SLO compliance
curl http://localhost:3000/api/metrics/slo-status

# Get specific SLO with violations
curl "http://localhost:3000/api/metrics/slo-status?sloId=xxx&includeViolations=true"
```

### Historical Data

```bash
# Get time series for a metric
curl "http://localhost:3000/api/metrics/history?type=metrics&metricName=api.response_time&start=2024-10-13&end=2024-10-14"

# Export to CSV
curl "http://localhost:3000/api/metrics/history?type=export&metricName=api.response_time&format=csv" > metrics.csv
```

## 6. Test Alerts (Optional)

Send a test alert to verify your configuration:

```typescript
import { sendAlert } from '@/lib/metrics';

await sendAlert({
  severity: 'info',
  title: 'Test Alert',
  message: 'Testing the metrics alerting system',
  channels: ['email'], // or ['slack', 'email']
});
```

Check your email or Slack for the alert!

## Common Use Cases

### 1. Track Page Views

```typescript
import { trackPageView } from '@/lib/metrics';

trackPageView('/dashboard', userId, {
  sessionId,
  loadTime: 1234, // milliseconds
});
```

### 2. Track Errors

```typescript
import { trackError } from '@/lib/metrics';

try {
  await riskyOperation();
} catch (error) {
  trackError(error, {
    severity: 'high',
    userId,
    endpoint: '/api/bookings',
  });
  throw error;
}
```

### 3. Measure Function Performance

```typescript
import { measure } from '@/lib/metrics';

const result = await measure('expensive.operation', async () => {
  return await expensiveOperation();
});
```

### 4. Track Database Queries

```typescript
import { instrumentQuery } from '@/lib/metrics';

const users = await instrumentQuery(
  'get_all_users',
  () => supabase.from('users').select('*'),
  { table: 'users', operation: 'select' }
);
```

## Next Steps

### Build a Dashboard

Create a dashboard page using the metrics API:

```typescript
// app/admin/metrics/page.tsx
import { useEffect, useState } from 'react';

export default function MetricsDashboard() {
  const [metrics, setMetrics] = useState(null);

  useEffect(() => {
    fetch('/api/metrics/dashboard?period=day')
      .then(r => r.json())
      .then(data => setMetrics(data.data));
  }, []);

  if (!metrics) return <div>Loading...</div>;

  return (
    <div>
      <h1>System Metrics</h1>
      <div>Uptime: {metrics.systemUptime}%</div>
      <div>API Response Time (P95): {metrics.apiResponseTimeP95}ms</div>
      <div>Error Rate: {metrics.errorRate}%</div>
      {/* Add more metrics */}
    </div>
  );
}
```

### Monitor SLOs

Set up periodic checking for SLO violations:

```typescript
// scripts/check-slos.ts
import { getSLOMonitor } from '@/lib/metrics';

async function checkSLOs() {
  const monitor = getSLOMonitor();
  await monitor.detectAndRecordViolations();
}

// Run every minute
setInterval(checkSLOs, 60000);
```

### Create Custom SLOs

Add your own SLO definitions:

```typescript
import { getSLOMonitor } from '@/lib/metrics';

const monitor = getSLOMonitor();

await monitor.createSLO({
  name: 'custom_slo',
  displayName: 'Custom SLO',
  description: 'My custom service level objective',
  category: 'business',
  metricName: 'custom.metric',
  targetValue: 100,
  comparisonOperator: '>=',
  targetPercentage: 95,
  windowDuration: '30 days',
  evaluationFrequency: '5 minutes',
  errorBudgetPercentage: 5,
  alertOnBreach: true,
  active: true,
  priority: 5,
  ownerEmail: 'team@2seasons.com',
});
```

## Tips & Best Practices

### 1. Use Batching for High Volume

Don't manually flush after every metric:

```typescript
// ❌ Don't do this
counter('request', 1);
await flush(); // Inefficient!

// ✅ Do this instead
counter('request', 1);
// Let automatic batching handle it
```

### 2. Use Tags for Filtering

Tags make metrics more useful:

```typescript
counter('api.request', 1, {
  endpoint: '/api/bookings',
  method: 'POST',
  environment: 'production',
});
```

### 3. Don't Create High-Cardinality Tags

```typescript
// ❌ Avoid: Creates too many unique combinations
counter('request', 1, {
  user_id: userId,        // BAD: Thousands of unique values
  timestamp: Date.now(),  // BAD: Infinite unique values
});

// ✅ Better: Use context fields instead
collector.record({
  metricName: 'request',
  value: 1,
  userId,  // Stored in dedicated column, not tag
});
```

### 4. Monitor the Metrics System

Track the health of the metrics system itself:

```typescript
import { gauge, recordHealthCheck } from '@/lib/metrics';

const collector = getMetricsCollector();
gauge('metrics.buffer_size', collector.getBufferSize());

recordHealthCheck('metrics-system', true, responseTime);
```

## Troubleshooting

### Metrics Not Appearing?

```typescript
// 1. Check buffer size
const collector = getMetricsCollector();
console.log('Buffer size:', collector.getBufferSize());

// 2. Manually flush
await collector.flush();

// 3. Check API endpoint
const status = await fetch('/api/metrics/record').then(r => r.json());
console.log(status);
```

### Slow Queries?

```typescript
// Use continuous aggregates instead of raw data
const dashboard = getDashboardData();

// ✅ Fast: Uses pre-aggregated data
const metrics = await dashboard.getMetricAggregation(
  'api.response_time',
  timeRange,
  '5min'  // Use appropriate granularity
);

// ❌ Slow: Queries raw data
// Don't query metrics_data directly for large time ranges
```

### High Memory Usage?

```typescript
// Reduce batch size and flush more frequently
const collector = getMetricsCollector({
  batchSize: 50,      // Smaller batches
  flushInterval: 2000, // Flush more often (2s)
});
```

## Resources

- **Full Documentation:** `/src/lib/metrics/README.md`
- **API Reference:** See individual endpoint files in `/src/app/api/metrics/`
- **Types:** `/src/lib/metrics/types.ts`
- **Examples:** `/src/lib/metrics/` (each file has usage examples)

## Support

Need help? Check:
1. Logs: `logger.info/error` messages
2. Alert history: `/api/metrics/history?type=alerts`
3. SLO status: `/api/metrics/slo-status`
4. Collector status: `/api/metrics/record` (GET)

---

**You're all set!** Start collecting metrics and monitoring your system's performance.

The system will automatically:
- ✅ Collect metrics with batching
- ✅ Calculate SLO compliance
- ✅ Detect violations
- ✅ Send alerts (if configured)
- ✅ Compress old data
- ✅ Maintain performance
