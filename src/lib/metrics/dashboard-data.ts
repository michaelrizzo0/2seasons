// src/lib/metrics/dashboard-data.ts
// Dashboard data aggregation and analysis for metrics visualization

import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

// =====================================================
// TYPES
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
  // System Health
  systemUptime: number;
  apiResponseTimeP95: number;
  errorRate: number;

  // User Engagement
  activeUsers: number;
  avgSessionDuration: number;

  // Business Metrics
  bookingConversionRate: number;
  revenuePerTechnician: number;
  customerSatisfaction: number;

  // Support Metrics
  avgResponseTime: number;

  // Trends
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
// DASHBOARD DATA CLASS
// =====================================================

export class DashboardData {
  /**
   * Get metric aggregation for a specific time range
   */
  async getMetricAggregation(
    metricName: string,
    timeRange: TimeRange,
    granularity: '1min' | '5min' | '1hour' | '1day' = '5min'
  ): Promise<MetricAggregation> {
    const supabase = getSupabaseAdmin();

    // Select appropriate continuous aggregate view
    const viewName = granularity === '1min'
      ? 'metrics_1min_cagg'
      : granularity === '5min'
      ? 'metrics_5min_cagg'
      : 'metrics_1hour_cagg';

    const { data, error } = await supabase
      .from(viewName)
      .select('*')
      .eq('metric_name', metricName)
      .gte('bucket', timeRange.start.toISOString())
      .lte('bucket', timeRange.end.toISOString())
      .order('bucket', { ascending: true });

    if (error) {
      logger.error({ error, metricName }, 'Failed to fetch metric aggregation');
      throw error;
    }

    if (!data || data.length === 0) {
      return {
        metricName,
        count: 0,
        avg: 0,
        min: 0,
        max: 0,
      };
    }

    // Aggregate across all time buckets
    const totalCount = data.reduce((sum, row) => sum + (row.count || 0), 0);
    const avgValue = data.reduce((sum, row) => sum + (row.avg || 0), 0) / data.length;
    const minValue = Math.min(...data.map(row => row.min || 0));
    const maxValue = Math.max(...data.map(row => row.max || 0));

    return {
      metricName,
      count: totalCount,
      avg: avgValue,
      min: minValue,
      max: maxValue,
      p50: data[0]?.p50,
      p90: data[0]?.p90,
      p95: data[0]?.p95,
      p99: data[0]?.p99,
      stddev: data[0]?.stddev,
      errorCount: data.reduce((sum, row) => sum + (row.error_count || 0), 0),
      errorRate: data.reduce((sum, row) => sum + (row.error_count || 0), 0) / totalCount * 100,
    };
  }

  /**
   * Get time series data for a metric
   */
  async getTimeSeries(
    metricName: string,
    timeRange: TimeRange,
    granularity: '1min' | '5min' | '1hour' | '1day' = '5min'
  ): Promise<TimeSeriesPoint[]> {
    const supabase = getSupabaseAdmin();

    const viewName = granularity === '1min'
      ? 'metrics_1min_cagg'
      : granularity === '5min'
      ? 'metrics_5min_cagg'
      : 'metrics_1hour_cagg';

    const { data, error } = await supabase
      .from(viewName)
      .select('bucket, avg, count')
      .eq('metric_name', metricName)
      .gte('bucket', timeRange.start.toISOString())
      .lte('bucket', timeRange.end.toISOString())
      .order('bucket', { ascending: true });

    if (error) {
      logger.error({ error, metricName }, 'Failed to fetch time series');
      throw error;
    }

    return (data || []).map(row => ({
      timestamp: row.bucket,
      value: row.avg || 0,
      count: row.count || 0,
    }));
  }

  /**
   * Get metric trend by comparing current period to previous period
   */
  async getMetricTrend(
    metricName: string,
    currentRange: TimeRange,
    comparisonType: 'previous_period' | 'same_period_last_week' | 'same_period_last_month' = 'previous_period'
  ): Promise<MetricTrend> {
    // Calculate previous time range
    const duration = currentRange.end.getTime() - currentRange.start.getTime();
    let previousStart: Date;
    let previousEnd: Date;

    switch (comparisonType) {
      case 'previous_period':
        previousEnd = new Date(currentRange.start.getTime() - 1);
        previousStart = new Date(previousEnd.getTime() - duration);
        break;
      case 'same_period_last_week':
        previousStart = new Date(currentRange.start.getTime() - 7 * 24 * 60 * 60 * 1000);
        previousEnd = new Date(currentRange.end.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'same_period_last_month':
        previousStart = new Date(currentRange.start.getTime() - 30 * 24 * 60 * 60 * 1000);
        previousEnd = new Date(currentRange.end.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
    }

    // Get current and previous aggregations
    const [current, previous] = await Promise.all([
      this.getMetricAggregation(metricName, currentRange),
      this.getMetricAggregation(metricName, { start: previousStart, end: previousEnd }),
    ]);

    // Calculate percentage change
    const percentageChange = previous.avg !== 0
      ? ((current.avg - previous.avg) / previous.avg) * 100
      : 0;

    // Determine trend
    let trend: 'up' | 'down' | 'stable' = 'stable';
    if (Math.abs(percentageChange) > 5) { // 5% threshold for significance
      trend = percentageChange > 0 ? 'up' : 'down';
    }

    // Determine if change is improving (depends on metric type)
    const isImproving = this.isMetricImproving(metricName, trend);

    return {
      metricName,
      current,
      previous,
      percentageChange,
      trend,
      isImproving,
    };
  }

  /**
   * Determine if a metric trend is improving based on metric type
   */
  private isMetricImproving(metricName: string, trend: 'up' | 'down' | 'stable'): boolean {
    if (trend === 'stable') return true;

    // Metrics where "up" is good
    const upIsGood = [
      'system.availability',
      'user.session_duration',
      'feature.adoption_rate',
      'customer.satisfaction_score',
      'booking.conversion_rate',
      'business.revenue',
      'business.revenue_per_tech',
    ];

    // Metrics where "down" is good
    const downIsGood = [
      'api.response_time',
      'api.error_rate',
      'support.response_time',
    ];

    if (upIsGood.some(metric => metricName.includes(metric))) {
      return trend === 'up';
    }

    if (downIsGood.some(metric => metricName.includes(metric))) {
      return trend === 'down';
    }

    return true; // Neutral for unknown metrics
  }

  /**
   * Get comprehensive dashboard metrics
   */
  async getDashboardMetrics(timeRange: TimeRange): Promise<DashboardMetrics> {
    try {
      // Fetch all required metrics in parallel
      const [
        systemUptime,
        apiResponseTime,
        errorRate,
        sessionDuration,
        bookingConversion,
        revenuePerTech,
        customerSat,
        supportResponse,
        activeUsersData,
      ] = await Promise.all([
        this.getMetricAggregation('system.availability', timeRange),
        this.getMetricAggregation('api.response_time', timeRange),
        this.getMetricAggregation('api.error_rate', timeRange),
        this.getMetricAggregation('user.session_duration', timeRange),
        this.getMetricAggregation('booking.conversion_rate', timeRange),
        this.getMetricAggregation('business.revenue_per_tech', timeRange),
        this.getMetricAggregation('customer.satisfaction_score', timeRange),
        this.getMetricAggregation('support.response_time', timeRange),
        this.getActiveUsers(timeRange),
      ]);

      // Get trends
      const trends = await this.getAllTrends(timeRange);

      return {
        systemUptime: systemUptime.avg,
        apiResponseTimeP95: apiResponseTime.p95 || apiResponseTime.avg,
        errorRate: errorRate.avg,
        activeUsers: activeUsersData,
        avgSessionDuration: sessionDuration.avg,
        bookingConversionRate: bookingConversion.avg,
        revenuePerTechnician: revenuePerTech.avg,
        customerSatisfaction: customerSat.avg,
        avgResponseTime: supportResponse.avg,
        trends,
      };
    } catch (error) {
      logger.error({ error }, 'Failed to fetch dashboard metrics');
      throw error;
    }
  }

  /**
   * Get active users count
   */
  private async getActiveUsers(timeRange: TimeRange): Promise<number> {
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from('metrics_data')
      .select('user_id')
      .eq('metric_name', 'user.session')
      .gte('timestamp', timeRange.start.toISOString())
      .lte('timestamp', timeRange.end.toISOString())
      .not('user_id', 'is', null);

    if (error) {
      logger.error({ error }, 'Failed to fetch active users');
      return 0;
    }

    // Count unique users
    const uniqueUsers = new Set(data.map(row => row.user_id));
    return uniqueUsers.size;
  }

  /**
   * Get trends for all key metrics
   */
  private async getAllTrends(timeRange: TimeRange): Promise<{ [key: string]: 'up' | 'down' | 'stable' }> {
    const metricNames = [
      'system.availability',
      'api.response_time',
      'api.error_rate',
      'user.session_duration',
      'booking.conversion_rate',
      'business.revenue_per_tech',
      'customer.satisfaction_score',
      'support.response_time',
    ];

    const trendPromises = metricNames.map(name =>
      this.getMetricTrend(name, timeRange).catch(() => null)
    );

    const trendResults = await Promise.all(trendPromises);

    const trends: { [key: string]: 'up' | 'down' | 'stable' } = {};
    trendResults.forEach((trend, index) => {
      if (trend) {
        trends[metricNames[index]] = trend.trend;
      }
    });

    return trends;
  }

  /**
   * Calculate percentiles from raw data
   */
  async calculatePercentiles(
    metricName: string,
    timeRange: TimeRange,
    percentiles: number[] = [50, 90, 95, 99]
  ): Promise<{ [key: string]: number }> {
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from('metrics_data')
      .select('value')
      .eq('metric_name', metricName)
      .gte('timestamp', timeRange.start.toISOString())
      .lte('timestamp', timeRange.end.toISOString())
      .order('value', { ascending: true });

    if (error || !data || data.length === 0) {
      logger.error({ error, metricName }, 'Failed to fetch percentile data');
      return {};
    }

    const values = data.map(row => row.value);
    const result: { [key: string]: number } = {};

    percentiles.forEach(p => {
      const index = Math.ceil((p / 100) * values.length) - 1;
      result[`p${p}`] = values[Math.max(0, index)] || 0;
    });

    return result;
  }

  /**
   * Export metric data for reports
   */
  async exportMetricData(
    metricName: string,
    timeRange: TimeRange,
    format: 'json' | 'csv' = 'json'
  ): Promise<MetricExport | string> {
    const supabase = getSupabaseAdmin();

    // Fetch raw data
    const { data, error } = await supabase
      .from('metrics_data')
      .select('*')
      .eq('metric_name', metricName)
      .gte('timestamp', timeRange.start.toISOString())
      .lte('timestamp', timeRange.end.toISOString())
      .order('timestamp', { ascending: true });

    if (error) {
      logger.error({ error, metricName }, 'Failed to export metric data');
      throw error;
    }

    // Get aggregation
    const aggregation = await this.getMetricAggregation(metricName, timeRange);

    const exportData: MetricExport = {
      metricName,
      data: data || [],
      aggregation,
      timeRange,
      exportedAt: new Date().toISOString(),
    };

    if (format === 'csv') {
      return this.convertToCSV(exportData);
    }

    return exportData;
  }

  /**
   * Convert export data to CSV format
   */
  private convertToCSV(exportData: MetricExport): string {
    if (exportData.data.length === 0) {
      return '';
    }

    // Get headers from first row
    const headers = Object.keys(exportData.data[0]);
    const csvRows = [headers.join(',')];

    // Add data rows
    exportData.data.forEach(row => {
      const values = headers.map(header => {
        const value = (row as any)[header];
        return typeof value === 'string' ? `"${value}"` : value;
      });
      csvRows.push(values.join(','));
    });

    return csvRows.join('\n');
  }

  /**
   * Get metric comparison across multiple time periods
   */
  async compareMetrics(
    metricName: string,
    periods: TimeRange[]
  ): Promise<Array<{ period: string; aggregation: MetricAggregation }>> {
    const promises = periods.map(async (period, index) => {
      const aggregation = await this.getMetricAggregation(metricName, period);
      return {
        period: `Period ${index + 1}`,
        aggregation,
      };
    });

    return Promise.all(promises);
  }

  /**
   * Get top N metrics by a specific aggregation field
   */
  async getTopMetrics(
    timeRange: TimeRange,
    sortBy: 'count' | 'avg' | 'max' | 'error_rate' = 'count',
    limit: number = 10
  ): Promise<MetricAggregation[]> {
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from('metrics_hourly_summary')
      .select('*')
      .gte('hour', timeRange.start.toISOString())
      .lte('hour', timeRange.end.toISOString())
      .order(sortBy === 'avg' ? 'avg_value' : sortBy === 'error_rate' ? 'error_rate_pct' : sortBy, { ascending: false })
      .limit(limit);

    if (error) {
      logger.error({ error }, 'Failed to fetch top metrics');
      throw error;
    }

    return (data || []).map(row => ({
      metricName: row.metric_name,
      count: row.count,
      avg: row.avg_value,
      min: row.min_value,
      max: row.max_value,
      p50: row.p50,
      p95: row.p95,
      p99: row.p99,
      errorCount: row.error_count,
      errorRate: row.error_rate_pct,
    }));
  }

  /**
   * Refresh materialized views
   */
  async refreshViews(): Promise<void> {
    const supabase = getSupabaseAdmin();
    await supabase.rpc('refresh_metrics_views');
  }
}

// =====================================================
// HELPER FUNCTIONS
// =====================================================

/**
 * Create a time range for common periods
 */
export function createTimeRange(period: 'hour' | 'day' | 'week' | 'month' | '90days'): TimeRange {
  const end = new Date();
  const start = new Date();

  switch (period) {
    case 'hour':
      start.setHours(start.getHours() - 1);
      break;
    case 'day':
      start.setDate(start.getDate() - 1);
      break;
    case 'week':
      start.setDate(start.getDate() - 7);
      break;
    case 'month':
      start.setDate(start.getDate() - 30);
      break;
    case '90days':
      start.setDate(start.getDate() - 90);
      break;
  }

  return { start, end };
}

// =====================================================
// SINGLETON INSTANCE
// =====================================================

let dashboardInstance: DashboardData | null = null;

export function getDashboardData(): DashboardData {
  if (!dashboardInstance) {
    dashboardInstance = new DashboardData();
  }
  return dashboardInstance;
}

// =====================================================
// EXPORTS
// =====================================================

export default getDashboardData;
