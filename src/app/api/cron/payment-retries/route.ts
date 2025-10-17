/**
 * API Route: Payment Retries Cron Job
 * GET /api/cron/payment-retries
 *
 * Vercel Cron endpoint that runs every hour to process pending payment retries
 * Schedule: 0 * * * * (Every hour at minute 0)
 *
 * Security: Protected by CRON_SECRET environment variable
 */

import { NextRequest, NextResponse } from 'next/server';
import { processPendingPaymentRetries } from '@/lib/payments/retry-logic';
import { logger } from '@/lib/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60; // 60 seconds max execution time

export async function GET(request: NextRequest) {
  try {
    // Verify cron secret for security
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;

    if (!cronSecret) {
      logger.error('CRON_SECRET not configured');
      return NextResponse.json(
        { error: 'Cron job not configured' },
        { status: 500 }
      );
    }

    if (authHeader !== `Bearer ${cronSecret}`) {
      logger.error('Invalid cron authorization');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (process.env.NODE_ENV === 'development') { logger.debug('Starting payment retries cron job...'); };
    const startTime = Date.now();

    // Process pending payment retries
    const result = await processPendingPaymentRetries();

    const duration = Date.now() - startTime;

    if (process.env.NODE_ENV === 'development') { logger.debug({ data: {
      processed: result.processed,
      succeeded: result.succeeded,
      failed: result.failed,
      duration_ms: duration,
      errors_count: result.errors.length,
    } }, 'Payment retries cron job completed:'); };

    // Return results
    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      duration_ms: duration,
      stats: {
        processed: result.processed,
        succeeded: result.succeeded,
        failed: result.failed,
        success_rate:
          result.processed > 0
            ? ((result.succeeded / result.processed) * 100).toFixed(2) + '%'
            : '0%',
      },
      errors: result.errors.length > 0 ? result.errors : undefined,
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Payment retries cron job failed');

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

// Allow manual triggering for testing (with authentication)
export async function POST(request: NextRequest) {
  try {
    // Verify admin authentication
    // TODO: Add proper admin authentication check

    if (process.env.NODE_ENV === 'development') { logger.debug('Manual payment retries execution triggered...'); };
    const startTime = Date.now();

    const result = await processPendingPaymentRetries();
    const duration = Date.now() - startTime;

    return NextResponse.json({
      success: true,
      manual_trigger: true,
      timestamp: new Date().toISOString(),
      duration_ms: duration,
      stats: {
        processed: result.processed,
        succeeded: result.succeeded,
        failed: result.failed,
        success_rate:
          result.processed > 0
            ? ((result.succeeded / result.processed) * 100).toFixed(2) + '%'
            : '0%',
      },
      errors: result.errors.length > 0 ? result.errors : undefined,
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Manual payment retries execution failed');

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
