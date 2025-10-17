import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { logger } from '@/lib/logger';
import { enable2FA, send2FACode } from '@/lib/auth/two-factor';

/**
 * POST /api/customer/2fa/enable
 * Enable two-factor authentication for the customer
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Get authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get customer profile
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('id, phone_number, email')
      .eq('user_id', user.id)
      .single();

    if (customerError || !customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    // Parse request body
    const body = await request.json();
    const { method, contact } = body;

    // Validate method
    if (!method || !['sms', 'email', 'totp'].includes(method)) {
      return NextResponse.json(
        { error: 'Invalid 2FA method. Must be sms, email, or totp' },
        { status: 400 }
      );
    }

    // Validate contact information
    let contactInfo = contact;
    if (!contactInfo) {
      if (method === 'sms') {
        contactInfo = customer.phone_number;
      } else if (method === 'email') {
        contactInfo = customer.email;
      }
    }

    if (!contactInfo && method !== 'totp') {
      return NextResponse.json(
        { error: `${method} contact information is required` },
        { status: 400 }
      );
    }

    // Validate phone number format for SMS
    if (method === 'sms' && contactInfo && !contactInfo.match(/^\+1\d{10}$/)) {
      return NextResponse.json(
        { error: 'Invalid phone number format. Use E.164 format: +1234567890' },
        { status: 400 }
      );
    }

    // Enable 2FA
    const result = await enable2FA(customer.id, method, contactInfo || '');

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to enable 2FA' },
        { status: 500 }
      );
    }

    // For SMS and email, send a verification code
    if (method === 'sms' || method === 'email') {
      const sendResult = await send2FACode(customer.id);
      if (!sendResult.success) {
        logger.warn(`2FA enabled but verification code failed to send: ${sendResult.error}`);
      }
    }

    logger.info(`2FA enabled for customer ${customer.id} with method ${method}`);

    // Response varies by method
    const response: any = {
      success: true,
      method,
      message: '2FA has been enabled successfully',
    };

    // For TOTP, return the secret for QR code generation
    if (method === 'totp' && result.secret) {
      response.secret = result.secret;
      response.qr_code_url = `otpauth://totp/2Seasons:${user.email}?secret=${result.secret}&issuer=2Seasons`;
    }

    // Always return backup codes
    if (result.backupCodes) {
      response.backup_codes = result.backupCodes;
      response.backup_codes_message = 'Save these backup codes in a secure location. Each code can only be used once.';
    }

    return NextResponse.json(response, { status: 201 });
  } catch (error) {
    logger.error(`Error enabling 2FA: ${error}`);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
