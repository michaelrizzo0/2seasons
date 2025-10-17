/**
 * SMS Send API Endpoint
 * POST /api/sms/send - Send SMS to customer with conversation tracking
 */

import { NextRequest, NextResponse } from 'next/server';
import { sendSMS } from '@/lib/sms-threading';
import { logger } from '@/lib/logger';
import { createClient } from '@/utils/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Verify employee authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Verify employee exists and is active
    const { data: employee, error: empError } = await supabase
      .from('employees')
      .select('id, status')
      .eq('id', user.id)
      .single();

    if (empError || !employee || employee.status !== 'active') {
      return NextResponse.json(
        { error: 'Unauthorized - Employee not found or inactive' },
        { status: 401 }
      );
    }

    // Parse request body
    const body = await request.json();
    const {
      to,
      message,
      customerId,
      bookingId,
      invoiceId,
      messageType,
      requiresResponse,
    } = body;

    // Validate required fields
    if (!to || !message) {
      return NextResponse.json(
        { error: 'Missing required fields: to, message' },
        { status: 400 }
      );
    }

    // Validate phone number format
    if (!to.match(/^\+1\d{10}$/)) {
      return NextResponse.json(
        { error: 'Invalid phone number format. Use E.164 format: +1234567890' },
        { status: 400 }
      );
    }

    // Get company phone number from environment
    const companyPhone = process.env.TWILIO_PHONE_NUMBER;
    if (!companyPhone) {
      return NextResponse.json(
        { error: 'Company phone number not configured' },
        { status: 500 }
      );
    }

    // Send SMS
    const result = await sendSMS({
      to,
      from: companyPhone,
      body: message,
      customerId,
      employeeId: employee.id,
      bookingId,
      invoiceId,
      messageType: messageType || 'general',
      requiresResponse: requiresResponse || false,
      isAutomated: false,
    });

    if (!result.success) {
      logger.error({ error: result.error, to, employeeId: employee.id }, 'Failed to send SMS');
      return NextResponse.json(
        { error: result.error || 'Failed to send SMS' },
        { status: 500 }
      );
    }

    logger.info({
      messageId: result.messageId,
      conversationId: result.conversationId,
      to,
      employeeId: employee.id
    }, 'SMS sent successfully');

    return NextResponse.json({
      success: true,
      messageId: result.messageId,
      conversationId: result.conversationId,
    });
  } catch (error) {
    logger.error({ error }, 'Error in SMS send endpoint');
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
