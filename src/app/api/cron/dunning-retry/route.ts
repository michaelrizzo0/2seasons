/**
 * Cron Job: Process Dunning Retries
 * Run every hour to process pending payment retries
 */

import { NextRequest, NextResponse } from 'next/server';
import { processAllPendingRetries } from '@/lib/payments/dunning-manager';
import { logger } from '@/lib/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    // Verify cron secret to prevent unauthorized execution
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;

    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    if (process.env.NODE_ENV === 'development') { logger.debug('[Dunning Cron] Starting dunning retry processing...'); };
    const startTime = Date.now();

    const result = await processAllPendingRetries();

    const duration = Date.now() - startTime;
    if (process.env.NODE_ENV === 'development') { logger.debug({ data: result }, '[Dunning Cron] Completed in ${duration}ms'); };

    return NextResponse.json({
      success: true,
      ...result,
      duration: `${duration}ms`,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, '[Dunning Cron] Error');
    return NextResponse.json(
      {
        success: false,
        error: error.message,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
