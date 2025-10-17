# 2 Seasons HVAC Reporting & Analytics System

Comprehensive business intelligence and reporting system for HVAC service management.

## Overview

This reporting system provides advanced analytics across all business operations:
- **Financial Reporting**: Cash flow, A/R aging, tax reports, profitability
- **Customer Analytics**: LTV, CAC, seasonal trends, segmentation
- **Equipment Management**: Performance tracking, reliability, lifecycle analysis
- **Operations Analytics**: Job completion, technician efficiency, bottleneck identification
- **Inventory Management**: Stock levels, reorder automation, supplier performance

## Module Structure

```
src/lib/reporting/
├── index.ts                      # Master exports and report registry
├── README.md                     # This documentation
├── cash-flow.ts                  # Cash flow projections
├── ar-aging.ts                   # A/R aging and collections
├── business-analytics.ts         # Tax, profitability, CAC, LTV, trends
├── equipment-performance.ts      # Equipment reliability and lifecycle
├── job-analytics.ts              # Job completion and efficiency
└── inventory-analytics.ts        # Inventory and parts management
```

## Quick Start

### Import Reports

```typescript
import {
  // Financial
  generateCashFlowProjection,
  generateARAgingReport,
  generateTaxReport,

  // Analytics
  calculateCustomerLTV,
  calculateCustomerAcquisitionCost,
  analyzeSeasonalTrends,

  // Equipment
  calculateEquipmentPerformance,
  generateReplacementRecommendations,

  // Operations
  calculateJobCompletionMetrics,
  calculateTechnicianEfficiency,
  identifyBottlenecks,

  // Inventory
  calculateInventoryMetrics,
  generateReorderRecommendations,
} from '@/lib/reporting';
```

### Generate a Report

```typescript
// Cash Flow Projection
const projection = generateCashFlowProjection(
  openingBalance: 50000,
  historicalData: last12MonthsData,
  recurringTransactions: subscriptions,
  scheduledInvoices: upcomingInvoices,
  projectionDays: 90
);

console.log(`Projected balance in 30 days: $${projection.monthlyBreakdown[0].closingBalance}`);
console.log(`Alerts: ${projection.alerts.length}`);
```

## Reporting Modules

### 1. Cash Flow Projections (`cash-flow.ts`)

Forecasts future cash flow with scenario analysis.

**Key Features:**
- Daily and monthly cash flow breakdown
- Best/expected/worst case scenarios
- Historical pattern analysis with seasonal factors
- Recurring transaction projection
- Cash flow alerts (shortfalls, low reserves)
- Burn rate calculation

**Main Functions:**
```typescript
generateCashFlowProjection(openingBalance, historicalData, recurringTransactions, scheduledInvoices, projectionDays)
calculateBurnRate(historicalData, days)
generateCashFlowScenarios(baseProjection)
```

**Example Use Case:**
```typescript
const projection = generateCashFlowProjection(50000, historicalData, recurring, scheduled, 90);

// Check for critical alerts
const criticalAlerts = projection.alerts.filter(a => a.severity === 'critical');
if (criticalAlerts.length > 0) {
  // Send notifications to management
}
```

---

### 2. A/R Aging (`ar-aging.ts`)

Tracks outstanding invoices and automates collection actions.

**Key Features:**
- Aging buckets (current, 1-30, 31-60, 61-90, 90+)
- DSO (Days Sales Outstanding) calculation
- Collection effectiveness index
- Automated collection action recommendations
- Payment reminder templates
- Payment plan calculations

**Main Functions:**
```typescript
generateARAgingReport(invoices, asOfDate)
generateCollectionActions(report, automationRules)
calculatePaymentPlan(totalOwed, months)
```

**Collection Automation:**
```typescript
const report = generateARAgingReport(invoices);
const actions = generateCollectionActions(report, {
  enableAutomation: true,
  firstReminderDays: 3,
  secondReminderDays: 15,
  finalNoticeDays: 45,
  collectionAgencyDays: 90,
});

// Execute automated actions
actions.forEach(action => {
  if (action.autoExecute) {
    sendEmail(action.customerId, action.emailTemplate);
  }
});
```

---

### 3. Business Analytics (`business-analytics.ts`)

Comprehensive business metrics and customer analytics.

**Key Features:**
- Tax reporting (monthly, quarterly, annual)
- Profitability analysis by service type
- Technician utilization rates
- Customer Acquisition Cost (CAC) by channel
- Customer Lifetime Value (LTV) with RFM segmentation
- Seasonal trend analysis with forecasting

**Main Functions:**
```typescript
generateTaxReport(transactions, period, date)
analyzeProfitabilityByServiceType(jobs, overheadAllocation)
calculateTechnicianUtilization(technicians, appointments, startDate, endDate)
calculateCustomerAcquisitionCost(newCustomers, marketingExpenses, averageLTV, startDate, endDate)
calculateCustomerLTV(customers, orders)
analyzeSeasonalTrends(historicalData, yearsOfData)
```

**Customer Segmentation Example:**
```typescript
const ltvAnalysis = calculateCustomerLTV(customers, orders);

// Identify champions (high value, recent)
const champions = ltvAnalysis.filter(c => c.segment === 'champion');

// Create targeted marketing campaign
champions.forEach(customer => {
  scheduleMaintenanceReminder(customer.customerId, 'premium');
});
```

---

### 4. Equipment Performance (`equipment-performance.ts`)

Tracks equipment reliability and lifecycle costs.

**Key Features:**
- MTBF (Mean Time Between Failures) calculation
- Maintenance cost tracking
- Efficiency ratings and performance trends
- Warranty analysis
- Lifecycle phase determination
- Replacement recommendations with ROI
- Manufacturer reliability comparison

**Main Functions:**
```typescript
calculateEquipmentPerformance(equipment, maintenanceRecords, failures, purchasePrice)
analyzeManufacturerPerformance(allEquipment, allMaintenance, allFailures)
generateReplacementRecommendations(performanceMetrics)
```

**Proactive Maintenance:**
```typescript
const performance = calculateEquipmentPerformance(equipment, maintenance, failures, 5500);

if (performance.lifecycle.replacementRecommended) {
  const recommendations = generateReplacementRecommendations([performance]);

  // Schedule customer consultation
  if (recommendations[0].priority === 'urgent') {
    scheduleReplacementConsultation(equipment.customerId);
  }
}
```

---

### 5. Job Analytics (`job-analytics.ts`)

Tracks operational efficiency and identifies bottlenecks.

**Key Features:**
- Job completion rate analysis
- First-time fix rate tracking
- On-time completion metrics
- Technician performance scoring
- Service type profitability
- Daily efficiency tracking
- Bottleneck identification

**Main Functions:**
```typescript
calculateJobCompletionMetrics(jobs)
calculateTechnicianEfficiency(technicianId, technicianName, jobs)
rankTechniciansByEfficiency(technicians, jobs)
analyzeServiceTypePerformance(jobs)
identifyBottlenecks(jobs, technicianEfficiency)
```

**Performance Management:**
```typescript
const rankings = rankTechniciansByEfficiency(technicians, jobs);

// Top performers
const topPerformers = rankings.filter(t => t.efficiency === 'excellent');
console.log(`Top performers: ${topPerformers.map(t => t.technicianName).join(', ')}`);

// Identify training needs
const needsTraining = rankings.filter(t => t.efficiency === 'poor');
needsTraining.forEach(tech => {
  console.log(`${tech.technicianName} improvement areas:`, tech.improvementAreas);
  scheduleTraining(tech.technicianId, tech.improvementAreas);
});
```

**Bottleneck Analysis:**
```typescript
const bottlenecks = identifyBottlenecks(jobs, technicianEfficiency);

bottlenecks.forEach(bottleneck => {
  console.log(`[${bottleneck.severity.toUpperCase()}] ${bottleneck.description}`);
  console.log(`Impact: ${bottleneck.impact}`);
  console.log(`Recommendation: ${bottleneck.recommendation}`);
});
```

---

### 6. Inventory Analytics (`inventory-analytics.ts`)

Optimizes inventory management and purchasing.

**Key Features:**
- Inventory turnover rate calculation
- Stock level analysis (low, out-of-stock, overstock)
- Automated reorder recommendations with EOQ
- Supplier performance tracking
- ABC analysis (Pareto principle)
- Slow-moving inventory identification
- Part demand forecasting

**Main Functions:**
```typescript
calculateInventoryMetrics(inventory, usage, daysOfHistory)
analyzePartPerformance(part, usage, daysOfHistory)
generateReorderRecommendations(inventory, usage, leadTimeBuffer)
analyzeSupplierPerformance(purchaseOrders)
performABCAnalysis(inventory, usage)
identifySlowMovingInventory(inventory, usage, daysThreshold)
```

**Automated Reordering:**
```typescript
const recommendations = generateReorderRecommendations(inventory, usage, 1.5);

// Process urgent reorders
const urgentReorders = recommendations.filter(r => r.priority === 'urgent');
urgentReorders.forEach(rec => {
  createPurchaseOrder({
    partId: rec.partId,
    quantity: rec.recommendedOrderQuantity,
    supplier: rec.suggestedSupplier,
    estimatedCost: rec.estimatedCost,
  });

  notifyPurchasing(`Urgent reorder: ${rec.name} (${rec.reason})`);
});
```

**ABC Analysis for Inventory Strategy:**
```typescript
const abcAnalysis = performABCAnalysis(inventory, usage);

// Class A: Tight control (top 20% by value, ~80% of total value)
const classA = abcAnalysis.filter(p => p.classification === 'A');
classA.forEach(part => {
  // Daily monitoring, accurate forecasting
  setMonitoringFrequency(part.partId, 'daily');
  enablePredictiveOrdering(part.partId);
});

// Class C: Bulk ordering (bottom 50% by value, ~5% of total value)
const classC = abcAnalysis.filter(p => p.classification === 'C');
classC.forEach(part => {
  // Weekly monitoring, larger order quantities
  setMonitoringFrequency(part.partId, 'weekly');
  enableBulkOrdering(part.partId);
});
```

---

## Dashboard Integration

### Executive Dashboard

High-level KPIs for leadership:

```typescript
import { EXECUTIVE_KPIS } from '@/lib/reporting';

const dashboardData: DashboardMetrics = {
  financial: {
    cashOnHand: 125000,
    projectedCashFlow30Days: 135000,
    totalOutstandingAR: 45000,
    dso: 28,
    monthlyRevenue: 185000,
    monthlyProfit: 52000,
    profitMargin: 28.1,
    ltvcacRatio: 3.8,
  },
  operations: {
    totalJobsThisMonth: 287,
    completionRate: 94.5,
    firstTimeFixRate: 87.2,
    onTimeRate: 91.8,
    averageCustomerSatisfaction: 4.6,
    technicianUtilization: 82.3,
  },
  // ... equipment, inventory, alerts, trends
};
```

### Manager Dashboard

Operational metrics for day-to-day management:

```typescript
import { MANAGER_KPIS } from '@/lib/reporting';

// Focus on actionable metrics
const managerView = {
  todayJobs: calculateDailyEfficiency(jobs, today, today, techCount)[0],
  pendingReorders: generateReorderRecommendations(inventory, usage),
  techPerformance: rankTechniciansByEfficiency(technicians, recentJobs),
  criticalEquipment: generateReplacementRecommendations(equipmentMetrics)
    .filter(r => r.priority === 'urgent'),
};
```

---

## Report Scheduling

Configure automated report generation and distribution:

```typescript
const schedules: ReportSchedule[] = [
  {
    reportType: 'cash_flow_projection',
    frequency: 'weekly',
    recipients: ['cfo@2seasons.com', 'owner@2seasons.com'],
    format: 'pdf',
    includeCharts: true,
  },
  {
    reportType: 'technician_efficiency',
    frequency: 'weekly',
    recipients: ['operations@2seasons.com'],
    format: 'csv',
    includeCharts: false,
  },
  {
    reportType: 'reorder_recommendations',
    frequency: 'daily',
    recipients: ['purchasing@2seasons.com'],
    format: 'json',
    includeCharts: false,
  },
];

// Process scheduled reports (implement in background job)
schedules.forEach(schedule => {
  if (shouldRunToday(schedule)) {
    generateAndEmailReport(schedule);
  }
});
```

---

## Export Formats

All reports support multiple export formats:

### CSV Export
```typescript
const csv = exportJobAnalyticsReport(
  completionMetrics,
  technicianEfficiency,
  serviceTypeMetrics,
  'csv'
);

// Save or download
fs.writeFileSync('job-analytics-report.csv', csv);
```

### JSON Export
```typescript
const json = exportInventoryReport(
  metrics,
  partPerformance,
  reorderRecommendations,
  'json'
);

// Send to API or save
await apiClient.post('/reports/inventory', JSON.parse(json));
```

---

## Performance Considerations

### Caching Strategy

Reports can be computationally expensive. Implement caching:

```typescript
// Cache duration based on report refresh interval
const CACHE_DURATIONS = {
  cash_flow_projection: 60 * 60 * 1000, // 1 hour
  ar_aging: 30 * 60 * 1000, // 30 minutes
  inventory_metrics: 2 * 60 * 60 * 1000, // 2 hours
};

async function getCachedReport(reportType: string, params: any) {
  const cacheKey = `report:${reportType}:${hashParams(params)}`;
  const cached = await cache.get(cacheKey);

  if (cached && !isExpired(cached, CACHE_DURATIONS[reportType])) {
    return cached.data;
  }

  const freshData = await generateReport(reportType, params);
  await cache.set(cacheKey, { data: freshData, timestamp: Date.now() });

  return freshData;
}
```

### Database Optimization

Use indexes and materialized views for large datasets:

```sql
-- Index for fast invoice aging queries
CREATE INDEX idx_invoices_due_date_status ON invoices(due_date, status);

-- Materialized view for customer LTV (refresh daily)
CREATE MATERIALIZED VIEW customer_ltv_snapshot AS
SELECT
  customer_id,
  SUM(total) as total_revenue,
  COUNT(*) as order_count,
  MAX(created_at) as last_order_date
FROM orders
GROUP BY customer_id;
```

---

## Alerting

Configure alerts for critical metrics:

```typescript
const alerts = [
  {
    metric: 'cashOnHand',
    threshold: 50000,
    condition: 'below',
    severity: 'critical',
    recipients: ['cfo@2seasons.com', 'owner@2seasons.com'],
  },
  {
    metric: 'firstTimeFixRate',
    threshold: 80,
    condition: 'below',
    severity: 'high',
    recipients: ['operations@2seasons.com'],
  },
  {
    metric: 'outOfStockItems',
    threshold: 5,
    condition: 'above',
    severity: 'high',
    recipients: ['purchasing@2seasons.com'],
  },
];

// Check alerts and notify
function checkAlerts(dashboardData: DashboardMetrics) {
  alerts.forEach(alert => {
    const value = getMetricValue(dashboardData, alert.metric);

    if (isThresholdExceeded(value, alert.threshold, alert.condition)) {
      sendAlert(alert, value);
    }
  });
}
```

---

## Best Practices

1. **Regular Monitoring**: Review key metrics daily/weekly based on business needs
2. **Trend Analysis**: Compare current vs. historical data to identify patterns
3. **Action Items**: Convert insights into concrete action plans
4. **Data Quality**: Ensure accurate data entry for reliable reporting
5. **Stakeholder Access**: Provide role-based dashboard views
6. **Automation**: Use scheduled reports to reduce manual effort
7. **Documentation**: Keep report definitions and calculations documented

---

## API Integration

Example API endpoints for report generation:

```typescript
// GET /api/reports/cash-flow?days=90
app.get('/api/reports/cash-flow', async (req, res) => {
  const days = parseInt(req.query.days as string) || 90;

  const projection = generateCashFlowProjection(
    await getCurrentBalance(),
    await getHistoricalData(),
    await getRecurringTransactions(),
    await getScheduledInvoices(),
    days
  );

  res.json(projection);
});

// GET /api/reports/technician-efficiency
app.get('/api/reports/technician-efficiency', async (req, res) => {
  const technicians = await db.technicians.findMany();
  const jobs = await db.jobs.findMany({ where: { status: 'completed' } });

  const rankings = rankTechniciansByEfficiency(technicians, jobs);

  res.json(rankings);
});

// POST /api/reports/generate
app.post('/api/reports/generate', async (req, res) => {
  const { reportType, params, format } = req.body;

  const reportData = await generateReport(reportType, params);
  const exported = exportReport(reportData, format);

  res.send(exported);
});
```

---

## Testing

Ensure report accuracy with comprehensive tests:

```typescript
describe('Cash Flow Projections', () => {
  it('should project positive cash flow with recurring revenue', () => {
    const projection = generateCashFlowProjection(
      10000,
      historicalData,
      [{ type: 'income', amount: 5000, frequency: 'monthly' }],
      [],
      30
    );

    expect(projection.dailyBreakdown[29].closingBalance).toBeGreaterThan(10000);
  });

  it('should identify negative cash flow alerts', () => {
    const projection = generateCashFlowProjection(
      5000,
      [],
      [{ type: 'expense', amount: 10000, frequency: 'monthly' }],
      [],
      30
    );

    const negativeAlerts = projection.alerts.filter(a => a.type === 'negative_balance');
    expect(negativeAlerts.length).toBeGreaterThan(0);
  });
});
```

---

## Roadmap

Future enhancements:
- [ ] Real-time dashboard updates with WebSockets
- [ ] Machine learning for demand forecasting
- [ ] Interactive report builder UI
- [ ] Mobile dashboard app
- [ ] Advanced data visualization with charts/graphs
- [ ] Natural language report queries
- [ ] Multi-location reporting and consolidation
- [ ] Benchmarking against industry standards

---

## Support

For questions or issues with the reporting system:
- **Documentation**: See inline code comments in each module
- **Examples**: Review test files in `__tests__/reporting/`
- **Issues**: Submit via GitHub issues

---

## License

Proprietary - 2 Seasons Heating & Cooling
