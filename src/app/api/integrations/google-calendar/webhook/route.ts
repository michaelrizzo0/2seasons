import { NextRequest, NextResponse } from 'next/server';
import { processCalendarWebhook } from '@/lib/integrations/google-calendar/webhooks';
import { logger } from '@/lib/logger';

export async function POST(request: NextRequest) {
  try {
    const channelId = request.headers.get('x-goog-channel-id');
    const resourceId = request.headers.get('x-goog-resource-id');
    const resourceState = request.headers.get('x-goog-resource-state');

    if (!channelId || !resourceId || !resourceState) {
      return NextResponse.json({ error: 'Invalid webhook' }, { status: 400 });
    }

    await processCalendarWebhook(channelId, resourceId, resourceState);

    return NextResponse.json({ received: true });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Webhook error');
    return NextResponse.json({ error: 'Processing failed' }, { status: 500 });
  }
}
