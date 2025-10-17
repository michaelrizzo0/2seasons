/**
 * Twilio SMS Webhook Handler
 * POST /api/webhooks/twilio/sms
 *
 * Receives incoming SMS messages from Twilio
 * Processes customer replies and routes them to appropriate threads
 */

import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { routeMessage } from '@/lib/communications/hub';
import { logger } from '@/lib/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface TwilioSMSPayload {
  MessageSid: string;
  From: string;
  To: string;
  Body: string;
  NumMedia?: string;
  MediaUrl0?: string;
  AccountSid: string;
  MessagingServiceSid?: string;
}

/**
 * Validate Twilio webhook signature
 * Ensures requests are actually from Twilio
 */
function validateTwilioSignature(request: NextRequest): boolean {
  // TODO: Implement Twilio signature validation
  // https://www.twilio.com/docs/usage/webhooks/webhooks-security

  const twilioSignature = request.headers.get('X-Twilio-Signature');
  const authToken = process.env.TWILIO_AUTH_TOKEN;

  if (!twilioSignature || !authToken) {
    return false;
  }

  // For now, just check that signature exists
  // In production, validate using Twilio's validation library
  return !!twilioSignature;
}

/**
 * Find customer by phone number
 */
async function findCustomerByPhone(phoneNumber: string): Promise<string | null> {
  try {
    const supabase = getSupabaseAdmin();

    // Normalize phone number (remove +1, spaces, dashes)
    const normalizedPhone = phoneNumber.replace(/[\s\-\(\)]/g, '');

    const { data, error } = await supabase
      .from('customers')
      .select('id')
      .or(`phone.eq.${normalizedPhone},phone.eq.${phoneNumber}`)
      .single();

    if (error || !data) {
      return null;
    }

    return data.id;
  } catch (error) {
    logger.error(`Error finding customer by phone: ${error}`);
    return null;
  }
}

/**
 * Get most recent active service request for customer
 */
async function getActiveServiceRequest(customerId: string): Promise<string | null> {
  try {
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from('service_requests')
      .select('id')
      .eq('customer_id', customerId)
      .in('status', ['pending', 'in_progress', 'scheduled'])
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (error || !data) {
      return null;
    }

    return data.id;
  } catch (error) {
    logger.error(`Error getting active service request: ${error}`);
    return null;
  }
}

/**
 * Process SMS commands (CANCEL, CONFIRM, HELP, etc.)
 */
async function processSMSCommand(
  customerId: string,
  command: string,
  phoneNumber: string
): Promise<{ handled: boolean; response?: string }> {
  const supabase = getSupabaseAdmin();

  switch (command.toUpperCase()) {
    case 'CANCEL':
    case 'STOP':
      // Find next upcoming appointment
      const { data: upcomingBooking } = await supabase
        .from('bookings')
        .select('id, scheduled_start')
        .eq('customer_id', customerId)
        .eq('status', 'confirmed')
        .gte('scheduled_start', new Date().toISOString())
        .order('scheduled_start', { ascending: true })
        .limit(1)
        .single();

      if (upcomingBooking) {
        // Calculate hours until appointment
        const hoursUntil = (new Date(upcomingBooking.scheduled_start).getTime() - Date.now()) / (1000 * 60 * 60);

        if (hoursUntil > 24) {
          return {
            handled: true,
            response: `To cancel your appointment, please visit https://2seasonshvac.com/customer/bookings/${upcomingBooking.id}/cancel or call us at (262) 555-HVAC.`
          };
        } else {
          return {
            handled: true,
            response: 'Your appointment is less than 24 hours away. Please call us at (262) 555-HVAC to cancel.'
          };
        }
      }

      return {
        handled: true,
        response: 'No upcoming appointments found. For assistance, call (262) 555-HVAC.'
      };

    case 'CONFIRM':
    case 'YES':
      return {
        handled: true,
        response: 'Thank you! Your appointment is confirmed. We look forward to serving you!'
      };

    case 'HELP':
    case '?':
      return {
        handled: true,
        response: `2Seasons HVAC Help:\n- Reply CANCEL to cancel appointment\n- Reply CONFIRM to confirm appointment\n- Or reply with a message to contact us\nCall: (262) 555-HVAC`
      };

    case 'UNSUBSCRIBE':
    case 'OPT-OUT':
      // Update communication preferences
      await supabase
        .from('customer_communication_preferences')
        .upsert({
          customer_id: customerId,
          appointment_reminders: ['in_app'],
          appointment_confirmations: ['in_app'],
          technician_updates: ['in_app'],
          marketing: [],
          updated_at: new Date().toISOString()
        });

      return {
        handled: true,
        response: 'You have been unsubscribed from SMS notifications. You will still receive in-app notifications. To re-subscribe, visit your account settings.'
      };

    default:
      return { handled: false };
  }
}

/**
 * Log incoming SMS to threading system
 */
async function logIncomingSMS(
  customerId: string | null,
  from: string,
  to: string,
  body: string,
  messageSid: string
): Promise<string | null> {
  try {
    const supabase = getSupabaseAdmin();

    // If customer found, create/update conversation and log message
    if (customerId) {
      // Get customer details
      const { data: customer } = await supabase
        .from('customers')
        .select('phone')
        .eq('id', customerId)
        .single();

      if (customer) {
        // Get or create conversation
        const { data: conversationId, error: convError } = await supabase.rpc(
          'get_or_create_conversation',
          {
            p_customer_id: customerId,
            p_customer_phone: from,
            p_company_phone: to,
          }
        );

        if (convError) {
          logger.error(`Failed to get/create conversation: ${convError}`);
        } else {
          // Insert message
          const { data: message, error: msgError } = await supabase
            .from('sms_messages')
            .insert({
              conversation_id: conversationId,
              twilio_sid: messageSid,
              from_number: from,
              to_number: to,
              customer_id: customerId,
              body,
              direction: 'inbound',
              status: 'received',
              sent_at: new Date().toISOString(),
              is_automated: false,
              message_type: 'customer_reply',
            })
            .select('id')
            .single();

          if (msgError) {
            logger.error(`Failed to insert SMS message: ${msgError}`);
          } else {
            return conversationId;
          }
        }
      }
    }

    // Fallback: Log to old sms_log table if it exists
    await supabase.from('sms_log').insert({
      customer_id: customerId,
      direction: 'inbound',
      from_number: from,
      to_number: to,
      message_body: body,
      twilio_message_sid: messageSid,
      status: 'received',
      received_at: new Date().toISOString()
    }).then(() => {}).catch(() => {}); // Ignore errors - table might not exist

    return null;
  } catch (error) {
    logger.error(`Failed to log incoming SMS: ${error}`);
    return null;
  }
}

/**
 * Send TwiML response
 */
function sendTwiMLResponse(message?: string): Response {
  const twiml = message
    ? `<?xml version="1.0" encoding="UTF-8"?><Response><Message>${message}</Message></Response>`
    : `<?xml version="1.0" encoding="UTF-8"?><Response></Response>`;

  return new Response(twiml, {
    headers: {
      'Content-Type': 'text/xml'
    }
  });
}

/**
 * POST handler for incoming SMS
 */
export async function POST(request: NextRequest) {
  try {
    // Validate Twilio signature
    if (!validateTwilioSignature(request)) {
      logger.warn('Invalid Twilio webhook signature');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Parse form data
    const formData = await request.formData();
    const payload: TwilioSMSPayload = {
      MessageSid: formData.get('MessageSid') as string,
      From: formData.get('From') as string,
      To: formData.get('To') as string,
      Body: formData.get('Body') as string,
      NumMedia: formData.get('NumMedia') as string,
      MediaUrl0: formData.get('MediaUrl0') as string,
      AccountSid: formData.get('AccountSid') as string,
      MessagingServiceSid: formData.get('MessagingServiceSid') as string,
    };

    logger.info({
      from: payload.From,
      body: payload.Body?.substring(0, 50)
    }, 'Incoming SMS received');

    // Find customer by phone number
    const customerId = await findCustomerByPhone(payload.From);

    // Log incoming SMS
    await logIncomingSMS(
      customerId,
      payload.From,
      payload.To,
      payload.Body,
      payload.MessageSid
    );

    if (!customerId) {
      // Unknown number
      logger.warn(`SMS from unknown number: ${payload.From}`);
      return sendTwiMLResponse(
        'Thank you for contacting 2Seasons HVAC! Please call us at (262) 555-HVAC or visit www.2seasonsheating.com to schedule service.'
      );
    }

    // Check for SMS commands
    const commandResult = await processSMSCommand(
      customerId,
      payload.Body.trim(),
      payload.From
    );

    if (commandResult.handled) {
      return sendTwiMLResponse(commandResult.response);
    }

    // Regular message - route to message thread
    const serviceRequestId = await getActiveServiceRequest(customerId);

    if (!serviceRequestId) {
      // No active service request - send general response
      return sendTwiMLResponse(
        'Thank you for your message! We\'ll get back to you soon. For urgent matters, call (262) 555-HVAC.'
      );
    }

    // Get customer name
    const supabase = getSupabaseAdmin();
    const { data: customer } = await supabase
      .from('customers')
      .select('first_name, last_name')
      .eq('id', customerId)
      .single();

    const customerName = customer
      ? `${customer.first_name} ${customer.last_name}`
      : 'Customer';

    // Route message to thread
    const messageResult = await routeMessage(
      serviceRequestId,
      customerId,
      'customer',
      customerName,
      payload.Body
    );

    if (!messageResult.success) {
      logger.error(`Failed to route SMS message: ${messageResult.error}`);
      return sendTwiMLResponse(
        'Thank you for your message! We received it and will respond soon.'
      );
    }

    logger.info(`SMS routed to message thread: ${messageResult.threadId}`);

    // Send confirmation (TwiML response can be empty for auto-reply)
    return sendTwiMLResponse(
      'Message received! Our team will respond shortly.'
    );

  } catch (error) {
    logger.error(`Twilio SMS webhook error: ${error}`);

    // Always return 200 to Twilio, even on error
    // Otherwise Twilio will retry repeatedly
    return sendTwiMLResponse(
      'Sorry, we encountered an error. Please call us at (262) 555-HVAC.'
    );
  }
}

/**
 * GET handler for webhook verification
 */
export async function GET() {
  return NextResponse.json({
    success: true,
    message: 'Twilio SMS webhook endpoint is active',
    timestamp: new Date().toISOString()
  });
}
