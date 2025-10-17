/**
 * Twilio SMS Webhook API Endpoint
 * POST /api/sms/webhook - Receive incoming SMS from Twilio
 *
 * Configure this URL in Twilio Console:
 * https://yourdomain.com/api/sms/webhook
 */

import { NextRequest, NextResponse } from 'next/server';
import { receiveIncomingSMS, IncomingSMSWebhook } from '@/lib/sms-threading';
import { logger } from '@/lib/logger';
import crypto from 'crypto';

/**
 * Validate Twilio webhook signature
 * Security: Ensures the webhook is actually from Twilio
 */
function validateTwilioSignature(
  request: NextRequest,
  body: string
): boolean {
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  if (!authToken) {
    logger.error('TWILIO_AUTH_TOKEN not configured');
    return false;
  }

  const twilioSignature = request.headers.get('x-twilio-signature');
  if (!twilioSignature) {
    logger.warn('Missing Twilio signature header');
    return false;
  }

  try {
    const url = request.url;
    const params = new URLSearchParams(body);

    // Build data string for signature validation
    let data = url;
    const sortedKeys = Array.from(params.keys()).sort();
    sortedKeys.forEach(key => {
      data += key + params.get(key);
    });

    // Compute expected signature
    const expectedSignature = crypto
      .createHmac('sha1', authToken)
      .update(Buffer.from(data, 'utf-8'))
      .digest('base64');

    return expectedSignature === twilioSignature;
  } catch (error) {
    logger.error({ error }, 'Error validating Twilio signature');
    return false;
  }
}

export async function POST(request: NextRequest) {
  try {
    // Parse the form data from Twilio
    const formData = await request.formData();
    const bodyString = new URLSearchParams();

    formData.forEach((value, key) => {
      bodyString.append(key, value.toString());
    });

    // Validate Twilio signature (security check)
    // Uncomment in production after configuring webhook in Twilio
    // if (process.env.NODE_ENV === 'production') {
    //   const isValid = validateTwilioSignature(request, bodyString.toString());
    //   if (!isValid) {
    //     logger.error('Invalid Twilio signature');
    //     return NextResponse.json(
    //       { error: 'Invalid signature' },
    //       { status: 403 }
    //     );
    //   }
    // }

    // Parse Twilio webhook data
    const webhook: IncomingSMSWebhook = {
      MessageSid: formData.get('MessageSid') as string,
      AccountSid: formData.get('AccountSid') as string,
      From: formData.get('From') as string,
      To: formData.get('To') as string,
      Body: formData.get('Body') as string,
      NumMedia: formData.get('NumMedia') as string || '0',
      MediaUrl0: formData.get('MediaUrl0') as string || undefined,
      MediaContentType0: formData.get('MediaContentType0') as string || undefined,
      FromCity: formData.get('FromCity') as string || undefined,
      FromState: formData.get('FromState') as string || undefined,
      FromZip: formData.get('FromZip') as string || undefined,
      FromCountry: formData.get('FromCountry') as string || undefined,
      ToCity: formData.get('ToCity') as string || undefined,
      ToState: formData.get('ToState') as string || undefined,
      ToZip: formData.get('ToZip') as string || undefined,
      ToCountry: formData.get('ToCountry') as string || undefined,
    };

    // Validate required fields
    if (!webhook.MessageSid || !webhook.From || !webhook.To || !webhook.Body) {
      logger.error({ webhook }, 'Missing required webhook fields');
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    logger.info({
      messageSid: webhook.MessageSid,
      from: webhook.From,
      to: webhook.To,
      bodyLength: webhook.Body.length
    }, 'Incoming SMS webhook received');

    // Process incoming SMS
    const result = await receiveIncomingSMS(webhook);

    if (!result.success) {
      logger.error({
        error: result.error,
        webhook
      }, 'Failed to process incoming SMS');

      // Return 200 to Twilio anyway to prevent retries
      // Log the error for investigation
      return new NextResponse(
        '<?xml version="1.0" encoding="UTF-8"?><Response></Response>',
        {
          status: 200,
          headers: {
            'Content-Type': 'text/xml',
          },
        }
      );
    }

    logger.info({
      messageSid: webhook.MessageSid,
      conversationId: result.conversationId,
      autoReplySent: result.autoReplySent
    }, 'Incoming SMS processed successfully');

    // Return TwiML response to Twilio
    // Empty response means no reply (we handle replies separately)
    return new NextResponse(
      '<?xml version="1.0" encoding="UTF-8"?><Response></Response>',
      {
        status: 200,
        headers: {
          'Content-Type': 'text/xml',
        },
      }
    );
  } catch (error) {
    logger.error({ error }, 'Error in SMS webhook endpoint');

    // Return 200 to Twilio to prevent retries
    return new NextResponse(
      '<?xml version="1.0" encoding="UTF-8"?><Response></Response>',
      {
        status: 200,
        headers: {
          'Content-Type': 'text/xml',
        },
      }
    );
  }
}

// Don't allow other HTTP methods
export async function GET() {
  return NextResponse.json(
    { error: 'Method not allowed. This endpoint only accepts POST requests from Twilio.' },
    { status: 405 }
  );
}
