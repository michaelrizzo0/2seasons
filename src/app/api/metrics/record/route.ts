// src/app/api/metrics/record/route.ts
// API endpoint for manual metric recording

import { NextRequest, NextResponse } from 'next/server';
import { getMetricsCollector } from '@/lib/metrics/collector';
import { logger } from '@/lib/logger';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      metricName,
      metricType = 'gauge',
      value,
      tags = {},
      userId,
      sessionId,
      bookingId,
      technicianId,
      customerId,
      endpoint,
      httpMethod,
      statusCode,
      errorMessage,
      durationMs,
    } = body;

    // Validate required fields
    if (!metricName || value === undefined) {
      return NextResponse.json(
        {
          success: false,
          error: 'Missing required fields: metricName, value',
        },
        { status: 400 }
      );
    }

    // Validate metric type
    const validTypes = ['counter', 'gauge', 'histogram', 'summary'];
    if (!validTypes.includes(metricType)) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid metricType. Must be one of: ${validTypes.join(', ')}`,
        },
        { status: 400 }
      );
    }

    const collector = getMetricsCollector();

    // Record the metric
    collector.record({
      metricName,
      metricType,
      value,
      tags,
      userId,
      sessionId,
      bookingId,
      technicianId,
      customerId,
      endpoint,
      httpMethod,
      statusCode,
      errorMessage,
      durationMs,
    });

    return NextResponse.json({
      success: true,
      message: 'Metric recorded successfully',
      data: {
        metricName,
        metricType,
        value,
      },
    });
  } catch (error) {
    logger.error({ error }, 'Failed to record metric');
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to record metric',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, data } = body;

    const collector = getMetricsCollector();

    switch (action) {
      case 'batch': {
        // Batch record multiple metrics
        if (!Array.isArray(data)) {
          return NextResponse.json(
            {
              success: false,
              error: 'Data must be an array for batch recording',
            },
            { status: 400 }
          );
        }

        for (const metric of data) {
          collector.record(metric);
        }

        return NextResponse.json({
          success: true,
          message: `${data.length} metrics recorded successfully`,
        });
      }

      case 'counter': {
        const { name, value = 1, tags } = data;
        if (!name) {
          return NextResponse.json(
            {
              success: false,
              error: 'Missing metric name',
            },
            { status: 400 }
          );
        }

        collector.counter(name, value, tags);

        return NextResponse.json({
          success: true,
          message: 'Counter recorded successfully',
        });
      }

      case 'gauge': {
        const { name, value, tags } = data;
        if (!name || value === undefined) {
          return NextResponse.json(
            {
              success: false,
              error: 'Missing metric name or value',
            },
            { status: 400 }
          );
        }

        collector.gauge(name, value, tags);

        return NextResponse.json({
          success: true,
          message: 'Gauge recorded successfully',
        });
      }

      case 'histogram': {
        const { name, value, tags } = data;
        if (!name || value === undefined) {
          return NextResponse.json(
            {
              success: false,
              error: 'Missing metric name or value',
            },
            { status: 400 }
          );
        }

        collector.histogram(name, value, tags);

        return NextResponse.json({
          success: true,
          message: 'Histogram recorded successfully',
        });
      }

      case 'timing': {
        const { name, durationMs, tags } = data;
        if (!name || durationMs === undefined) {
          return NextResponse.json(
            {
              success: false,
              error: 'Missing metric name or durationMs',
            },
            { status: 400 }
          );
        }

        collector.timing(name, durationMs, tags);

        return NextResponse.json({
          success: true,
          message: 'Timing recorded successfully',
        });
      }

      case 'request': {
        const { endpoint, method, statusCode, durationMs, userId, sessionId, error, tags } = data;
        if (!endpoint || !method || statusCode === undefined || durationMs === undefined) {
          return NextResponse.json(
            {
              success: false,
              error: 'Missing required fields for request recording',
            },
            { status: 400 }
          );
        }

        collector.recordRequest({
          endpoint,
          method,
          statusCode,
          durationMs,
          userId,
          sessionId,
          error: error ? new Error(error) : undefined,
          tags,
        });

        return NextResponse.json({
          success: true,
          message: 'Request recorded successfully',
        });
      }

      case 'session': {
        const { userId, sessionId, durationSeconds, tags } = data;
        if (!userId || !sessionId || durationSeconds === undefined) {
          return NextResponse.json(
            {
              success: false,
              error: 'Missing required fields for session recording',
            },
            { status: 400 }
          );
        }

        collector.recordSession(userId, sessionId, durationSeconds, tags);

        return NextResponse.json({
          success: true,
          message: 'Session recorded successfully',
        });
      }

      case 'booking': {
        const { event, bookingId, customerId, tags } = data;
        if (!event || !bookingId || !customerId) {
          return NextResponse.json(
            {
              success: false,
              error: 'Missing required fields for booking recording',
            },
            { status: 400 }
          );
        }

        const validEvents = ['started', 'completed', 'cancelled', 'abandoned'];
        if (!validEvents.includes(event)) {
          return NextResponse.json(
            {
              success: false,
              error: `Invalid event. Must be one of: ${validEvents.join(', ')}`,
            },
            { status: 400 }
          );
        }

        collector.recordBooking(event, bookingId, customerId, tags);

        return NextResponse.json({
          success: true,
          message: 'Booking event recorded successfully',
        });
      }

      case 'revenue': {
        const { amount, technicianId, tags } = data;
        if (amount === undefined) {
          return NextResponse.json(
            {
              success: false,
              error: 'Missing amount',
            },
            { status: 400 }
          );
        }

        collector.recordRevenue(amount, technicianId, tags);

        return NextResponse.json({
          success: true,
          message: 'Revenue recorded successfully',
        });
      }

      case 'satisfaction': {
        const { score, customerId, tags } = data;
        if (score === undefined || !customerId) {
          return NextResponse.json(
            {
              success: false,
              error: 'Missing score or customerId',
            },
            { status: 400 }
          );
        }

        collector.recordSatisfaction(score, customerId, tags);

        return NextResponse.json({
          success: true,
          message: 'Customer satisfaction recorded successfully',
        });
      }

      case 'flush': {
        // Manually flush buffered metrics
        await collector.flush();

        return NextResponse.json({
          success: true,
          message: 'Metrics flushed successfully',
        });
      }

      default:
        return NextResponse.json(
          {
            success: false,
            error: 'Invalid action',
          },
          { status: 400 }
        );
    }
  } catch (error) {
    logger.error({ error }, 'Failed to process metric action');
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to process metric action',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const collector = getMetricsCollector();

    // Get collector status
    const status = {
      bufferSize: collector.getBufferSize(),
      config: collector.getConfig(),
    };

    return NextResponse.json({
      success: true,
      data: status,
    });
  } catch (error) {
    logger.error({ error }, 'Failed to get collector status');
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to get collector status',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
