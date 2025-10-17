import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { retryPayment, escalateDunning } from '@/lib/payment-dunning';
import { logger } from '@/lib/logger';

/**
 * GET /api/cron/process-payment-retries
 *
 * Cron job that runs hourly to:
 * - Find all payment retries that are due
 * - Attempt to charge payment method
 * - Send dunning notifications
 * - Update retry status
 * - Suspend service after max attempts
 *
 * Configure in Vercel Cron:
 * - Schedule: 0 * * * * (every hour)
 * - Path: /api/cron/process-payment-retries
 */
export async function GET(request: NextRequest) {
  const startTime = Date.now();

  try {
    // Verify cron secret (security measure)
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;

    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      logger.warn({ authHeader }, 'Unauthorized cron attempt');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const supabase = getSupabaseAdmin();

    logger.info('Starting payment retry processing...');

    // Get all pending retries that are due for processing
    const { data: pendingRetries, error: fetchError } = await supabase
      .from('payment_retries')
      .select(`
        id,
        attempt_number,
        max_attempts,
        next_retry_at,
        customer_id,
        payment_transaction_id,
        customers(email, first_name, last_name, phone)
      `)
      .in('status', ['pending', 'retrying'])
      .not('next_retry_at', 'is', null)
      .lte('next_retry_at', new Date().toISOString())
      .order('next_retry_at', { ascending: true })
      .limit(100); // Process in batches of 100

    if (fetchError) {
      logger.error({ error: fetchError }, 'Failed to fetch pending retries');
      return NextResponse.json(
        { error: 'Failed to fetch pending retries' },
        { status: 500 }
      );
    }

    if (!pendingRetries || pendingRetries.length === 0) {
      logger.info('No pending retries to process');
      return NextResponse.json({
        success: true,
        message: 'No pending retries',
        processed: 0,
        successful: 0,
        failed: 0,
        duration_ms: Date.now() - startTime,
      });
    }

    logger.info(`Processing ${pendingRetries.length} pending retries`);

    let processed = 0;
    let successful = 0;
    let failed = 0;
    const results: any[] = [];

    // Process each retry
    for (const retry of pendingRetries) {
      try {
        logger.info({
          retry_id: retry.id,
          customer_id: retry.customer_id,
          attempt: retry.attempt_number,
        }, 'Processing retry');

        // Attempt payment retry
        const result = await retryPayment(retry.id);

        processed++;

        if (result.success) {
          successful++;
          logger.info({
            retry_id: retry.id,
            transaction_id: result.transaction_id,
          }, 'Retry successful');
        } else {
          failed++;
          logger.warn({
            retry_id: retry.id,
            error: result.error,
          }, 'Retry failed');

          // If not max attempts yet, escalate dunning level
          if (retry.attempt_number < retry.max_attempts) {
            await escalateDunning(retry.id);
          }
        }

        results.push({
          retry_id: retry.id,
          customer_id: retry.customer_id,
          success: result.success,
          transaction_id: result.transaction_id,
          error: result.error,
        });

        // Rate limiting: wait 2 seconds between retries to avoid overwhelming Stripe
        await new Promise((resolve) => setTimeout(resolve, 2000));
      } catch (error) {
        logger.error({
          retry_id: retry.id,
          error: error instanceof Error ? error.message : 'Unknown error',
        }, 'Error processing retry');
        failed++;
        results.push({
          retry_id: retry.id,
          customer_id: retry.customer_id,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    const duration = Date.now() - startTime;

    logger.info({
      processed,
      successful,
      failed,
      duration_ms: duration,
    }, 'Payment retry processing complete');

    return NextResponse.json({
      success: true,
      message: 'Payment retry processing complete',
      processed,
      successful,
      failed,
      duration_ms: duration,
      results,
    });
  } catch (error) {
    logger.error({
      error: error instanceof Error ? error.message : 'Unknown error',
    }, 'Payment retry processing failed');

    return NextResponse.json(
      {
        error: 'Payment retry processing failed',
        message: error instanceof Error ? error.message : 'Unknown error',
        duration_ms: Date.now() - startTime,
      },
      { status: 500 }
    );
  }
}

/**
 * POST /api/cron/process-payment-retries
 * Same as GET but allows manual triggering via POST
 */
export async function POST(request: NextRequest) {
  return GET(request);
}
