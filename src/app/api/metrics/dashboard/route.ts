// src/app/api/metrics/dashboard/route.ts
// API endpoint for dashboard metrics data

import { NextRequest, NextResponse } from 'next/server';
import { getDashboardData, createTimeRange } from '@/lib/metrics/dashboard-data';
import { logger } from '@/lib/logger';

export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const period = searchParams.get('period') as 'hour' | 'day' | 'week' | 'month' | '90days' || 'day';
    const startDate = searchParams.get('start');
    const endDate = searchParams.get('end');

    // Create time range
    let timeRange;
    if (startDate && endDate) {
      timeRange = {
        start: new Date(startDate),
        end: new Date(endDate),
      };
    } else {
      timeRange = createTimeRange(period);
    }

    // Fetch dashboard metrics
    const dashboard = getDashboardData();
    const metrics = await dashboard.getDashboardMetrics(timeRange);

    return NextResponse.json({
      success: true,
      data: metrics,
      timeRange: {
        start: timeRange.start.toISOString(),
        end: timeRange.end.toISOString(),
      },
    });
  } catch (error) {
    logger.error({ error }, 'Failed to fetch dashboard metrics');
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch dashboard metrics',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { metricName, timeRange, granularity = '5min' } = body;

    if (!metricName || !timeRange) {
      return NextResponse.json(
        {
          success: false,
          error: 'Missing required parameters: metricName, timeRange',
        },
        { status: 400 }
      );
    }

    const dashboard = getDashboardData();

    // Fetch time series data
    const timeSeries = await dashboard.getTimeSeries(
      metricName,
      {
        start: new Date(timeRange.start),
        end: new Date(timeRange.end),
      },
      granularity
    );

    // Fetch aggregation
    const aggregation = await dashboard.getMetricAggregation(
      metricName,
      {
        start: new Date(timeRange.start),
        end: new Date(timeRange.end),
      },
      granularity
    );

    return NextResponse.json({
      success: true,
      data: {
        metricName,
        timeSeries,
        aggregation,
      },
    });
  } catch (error) {
    logger.error({ error }, 'Failed to fetch metric time series');
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch metric data',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
