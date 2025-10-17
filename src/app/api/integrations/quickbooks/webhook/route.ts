// =====================================================
// QUICKBOOKS WEBHOOK RECEIVER
// Receives and processes webhooks from QuickBooks
// =====================================================

import { NextRequest, NextResponse } from 'next/server';
import {
  verifyWebhookSignature,
  processQuickBooksWebhook,
} from '@/lib/integrations/quickbooks/webhooks';
import { WEBHOOK_CONFIGS } from '@/lib/integrations/config';
import { logger } from '@/lib/logger';

const WEBHOOK_CONFIG = WEBHOOK_CONFIGS.quickbooks;

export async function POST(request: NextRequest) {
  try {
    const signature = request.headers.get('intuit-signature');
    const payload = await request.text();

    if (!signature) {
      return NextResponse.json(
        { error: 'Missing signature' },
        { status: 401 }
      );
    }

    // Verify webhook signature
    const isValid = verifyWebhookSignature(
      payload,
      signature,
      WEBHOOK_CONFIG.verifierToken
    );

    if (!isValid) {
      logger.error('Invalid webhook signature');
      return NextResponse.json(
        { error: 'Invalid signature' },
        { status: 401 }
      );
    }

    // Parse payload
    const event = JSON.parse(payload);

    // Process webhook asynchronously
    processQuickBooksWebhook(event).catch((error) => {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error processing webhook');
    });

    // Return success immediately
    return NextResponse.json({ received: true });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Webhook error');

    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Webhook processing failed',
      },
      { status: 500 }
    );
  }
}

// Handle webhook verification requests
export async function GET(request: NextRequest) {
  return NextResponse.json({
    status: 'ready',
    provider: 'quickbooks',
  });
}
