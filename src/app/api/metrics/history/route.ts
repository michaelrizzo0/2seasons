// src/app/api/metrics/history/route.ts
// API endpoint for historical metrics data

import { NextRequest, NextResponse } from 'next/server';
import { getDashboardData } from '@/lib/metrics/dashboard-data';
import { getSLOMonitor } from '@/lib/metrics/slo-monitor';
import { getAlertManager } from '@/lib/metrics/alerts';
import { logger } from '@/lib/logger';

export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const type = searchParams.get('type') || 'metrics'; // 'metrics', 'violations', 'alerts'
    const metricName = searchParams.get('metricName');
    const sloId = searchParams.get('sloId');
    const startDate = searchParams.get('start');
    const endDate = searchParams.get('end');
    const limit = parseInt(searchParams.get('limit') || '100');
    const offset = parseInt(searchParams.get('offset') || '0');
    const granularity = searchParams.get('granularity') as '1min' | '5min' | '1hour' | '1day' || '5min';

    const start = startDate ? new Date(startDate) : new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate) : new Date();
    const timeRange = { start, end };

    switch (type) {
      case 'metrics': {
        if (!metricName) {
          return NextResponse.json(
            {
              success: false,
              error: 'Missing metricName parameter',
            },
            { status: 400 }
          );
        }

        const dashboard = getDashboardData();

        // Get time series
        const timeSeries = await dashboard.getTimeSeries(metricName, timeRange, granularity);

        // Get aggregation
        const aggregation = await dashboard.getMetricAggregation(metricName, timeRange, granularity);

        // Get trend
        const trend = await dashboard.getMetricTrend(metricName, timeRange);

        return NextResponse.json({
          success: true,
          data: {
            metricName,
            timeSeries,
            aggregation,
            trend,
            timeRange: {
              start: start.toISOString(),
              end: end.toISOString(),
            },
          },
        });
      }

      case 'violations': {
        if (!sloId) {
          return NextResponse.json(
            {
              success: false,
              error: 'Missing sloId parameter',
            },
            { status: 400 }
          );
        }

        const monitor = getSLOMonitor();
        const violations = await monitor.getViolationHistory(sloId, limit, offset);

        return NextResponse.json({
          success: true,
          data: violations,
          pagination: {
            limit,
            offset,
            total: violations.length,
          },
        });
      }

      case 'alerts': {
        const alertManager = getAlertManager();

        const filters: any = {};
        if (searchParams.get('severity')) {
          filters.severity = searchParams.get('severity');
        }
        if (searchParams.get('channel')) {
          filters.channel = searchParams.get('channel');
        }
        if (searchParams.get('unacknowledged') === 'true') {
          filters.unacknowledged = true;
        }
        if (startDate) {
          filters.startDate = start;
        }
        if (endDate) {
          filters.endDate = end;
        }

        const alerts = await alertManager.getAlertHistory(filters, limit, offset);

        return NextResponse.json({
          success: true,
          data: alerts,
          pagination: {
            limit,
            offset,
            total: alerts.length,
          },
        });
      }

      case 'comparison': {
        if (!metricName) {
          return NextResponse.json(
            {
              success: false,
              error: 'Missing metricName parameter',
            },
            { status: 400 }
          );
        }

        const dashboard = getDashboardData();

        // Compare current period with previous periods
        const duration = end.getTime() - start.getTime();
        const periods = [
          timeRange,
          {
            start: new Date(start.getTime() - duration),
            end: new Date(end.getTime() - duration),
          },
          {
            start: new Date(start.getTime() - 2 * duration),
            end: new Date(end.getTime() - 2 * duration),
          },
        ];

        const comparison = await dashboard.compareMetrics(metricName, periods);

        return NextResponse.json({
          success: true,
          data: {
            metricName,
            periods: comparison.map((c, i) => ({
              ...c,
              period: i === 0 ? 'current' : i === 1 ? 'previous' : 'before_previous',
            })),
          },
        });
      }

      case 'top': {
        const dashboard = getDashboardData();
        const sortBy = searchParams.get('sortBy') as 'count' | 'avg' | 'max' | 'error_rate' || 'count';
        const topLimit = parseInt(searchParams.get('topLimit') || '10');

        const topMetrics = await dashboard.getTopMetrics(timeRange, sortBy, topLimit);

        return NextResponse.json({
          success: true,
          data: topMetrics,
        });
      }

      case 'export': {
        if (!metricName) {
          return NextResponse.json(
            {
              success: false,
              error: 'Missing metricName parameter',
            },
            { status: 400 }
          );
        }

        const format = searchParams.get('format') as 'json' | 'csv' || 'json';
        const dashboard = getDashboardData();

        const exportData = await dashboard.exportMetricData(metricName, timeRange, format);

        if (format === 'csv') {
          return new NextResponse(exportData as string, {
            headers: {
              'Content-Type': 'text/csv',
              'Content-Disposition': `attachment; filename="${metricName}_${start.toISOString()}_${end.toISOString()}.csv"`,
            },
          });
        }

        return NextResponse.json({
          success: true,
          data: exportData,
        });
      }

      default:
        return NextResponse.json(
          {
            success: false,
            error: 'Invalid type parameter. Must be one of: metrics, violations, alerts, comparison, top, export',
          },
          { status: 400 }
        );
    }
  } catch (error) {
    logger.error({ error }, 'Failed to fetch metrics history');
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch metrics history',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
