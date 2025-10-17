/**
 * Scheduled Reports Cron Job
 * POST /api/cron/scheduled-reports
 *
 * Runs daily to process all due scheduled reports
 * Triggered by Vercel Cron or external scheduler
 */

import { NextRequest, NextResponse } from 'next/server';
import { processAllScheduledReports } from '@/lib/reporting/report-scheduler';
import { logger } from '@/lib/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300; // 5 minutes for report generation

/**
 * Verify cron secret for security
 */
function verifyCronSecret(request: NextRequest): boolean {
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret) {
    logger.warn('CRON_SECRET not configured');
    return false;
  }

  return authHeader === `Bearer ${cronSecret}`;
}

/**
 * POST handler - Process all scheduled reports
 */
export async function POST(request: NextRequest) {
  try {
    // Verify authorization
    if (!verifyCronSecret(request)) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    if (process.env.NODE_ENV === 'development') { logger.debug('Starting scheduled reports processing...'); };

    const startTime = Date.now();

    // Process all due reports
    const results = await processAllScheduledReports();

    const duration = Date.now() - startTime;

    if (process.env.NODE_ENV === 'development') { logger.debug({ data: results }, 'Scheduled reports processing complete in ${duration}ms:'); };

    return NextResponse.json({
      success: true,
      message: 'Scheduled reports processed',
      results: {
        processed: results.processed,
        succeeded: results.succeeded,
        failed: results.failed,
        errors: results.errors,
      },
      duration: `${duration}ms`,
      timestamp: new Date().toISOString(),
    });

  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Scheduled reports cron error');

    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to process scheduled reports',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

/**
 * GET handler - Check cron job status
 */
export async function GET() {
  return NextResponse.json({
    success: true,
    message: 'Scheduled reports cron endpoint is active',
    timestamp: new Date().toISOString(),
  });
}
