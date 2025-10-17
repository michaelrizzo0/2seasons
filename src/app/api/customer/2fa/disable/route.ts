import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { logger, logSecurityEvent } from '@/lib/logger';
import { disable2FA, verify2FACode } from '@/lib/auth/two-factor';

/**
 * POST /api/customer/2fa/disable
 * Disable two-factor authentication for the customer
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
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (customerError || !customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    // Parse request body
    const body = await request.json();
    const { verification_code, password } = body;

    // Require verification code to disable 2FA (security measure)
    if (!verification_code) {
      return NextResponse.json(
        { error: 'Verification code is required to disable 2FA' },
        { status: 400 }
      );
    }

    // Verify the code
    const verifyResult = await verify2FACode(customer.id, verification_code);

    if (!verifyResult.success) {
      logSecurityEvent(
        'failed_2fa_disable_attempt',
        customer.id,
        request.headers.get('x-forwarded-for') || 'unknown',
        { reason: 'invalid_verification_code' }
      );

      return NextResponse.json(
        { error: 'Invalid verification code' },
        { status: 400 }
      );
    }

    // Optional: Also require password confirmation for extra security
    if (password) {
      // Verify password using Supabase auth
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: user.email || '',
        password: password,
      });

      if (signInError) {
        logSecurityEvent(
          'failed_2fa_disable_attempt',
          customer.id,
          request.headers.get('x-forwarded-for') || 'unknown',
          { reason: 'invalid_password' }
        );

        return NextResponse.json(
          { error: 'Invalid password' },
          { status: 400 }
        );
      }
    }

    // Disable 2FA
    const result = await disable2FA(customer.id);

    if (!result) {
      return NextResponse.json(
        { error: 'Failed to disable 2FA' },
        { status: 500 }
      );
    }

    logSecurityEvent(
      '2fa_disabled',
      customer.id,
      request.headers.get('x-forwarded-for') || 'unknown',
      { method: 'customer_request' }
    );

    logger.info(`2FA disabled for customer ${customer.id}`);

    return NextResponse.json({
      success: true,
      message: '2FA has been disabled successfully',
    });
  } catch (error) {
    logger.error(`Error disabling 2FA: ${error}`);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/customer/2fa/disable
 * Get 2FA status and information
 */
export async function GET(request: NextRequest) {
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
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (customerError || !customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    // Get 2FA settings (without sensitive data)
    const { data: settings, error: settingsError } = await supabase
      .from('customer_2fa_settings')
      .select('enabled, method, phone_number, email, updated_at')
      .eq('customer_id', customer.id)
      .single();

    if (settingsError) {
      logger.error(`Failed to get 2FA settings: ${settingsError.message}`);
      return NextResponse.json({
        enabled: false,
        method: null,
      });
    }

    // Mask sensitive contact information
    const response: any = {
      enabled: settings?.enabled || false,
      method: settings?.method || null,
      updated_at: settings?.updated_at || null,
    };

    if (settings?.phone_number) {
      // Mask phone number: +1234567890 -> +1******7890
      const masked = settings.phone_number.replace(/(\+1)\d{6}(\d{4})/, '$1******$2');
      response.contact = masked;
    } else if (settings?.email) {
      // Mask email: user@example.com -> u***@example.com
      const [localPart, domain] = settings.email.split('@');
      const masked = `${localPart[0]}***@${domain}`;
      response.contact = masked;
    }

    return NextResponse.json(response);
  } catch (error) {
    logger.error(`Error getting 2FA status: ${error}`);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
