import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { logger } from '@/lib/logger';
import { verify2FACode, send2FACode } from '@/lib/auth/two-factor';

/**
 * POST /api/customer/2fa/verify
 * Verify a 2FA code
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
    const { code, action } = body;

    // Handle different actions
    if (action === 'resend') {
      // Resend verification code
      const sendResult = await send2FACode(customer.id);

      if (!sendResult.success) {
        return NextResponse.json(
          { error: sendResult.error || 'Failed to send verification code' },
          { status: 500 }
        );
      }

      logger.info(`2FA verification code resent to customer ${customer.id}`);

      return NextResponse.json({
        success: true,
        message: 'Verification code sent',
        expires_at: sendResult.expiresAt,
      });
    }

    // Validate code
    if (!code) {
      return NextResponse.json(
        { error: 'Verification code is required' },
        { status: 400 }
      );
    }

    if (code.length < 6 || code.length > 8) {
      return NextResponse.json(
        { error: 'Invalid code format' },
        { status: 400 }
      );
    }

    // Verify code
    const result = await verify2FACode(customer.id, code);

    if (!result.success) {
      logger.warn(`Failed 2FA verification attempt for customer ${customer.id}`);
      return NextResponse.json(
        { error: result.error || 'Invalid or expired verification code' },
        { status: 400 }
      );
    }

    logger.info(`2FA code verified successfully for customer ${customer.id}`);

    return NextResponse.json({
      success: true,
      message: 'Verification successful',
      verified: true,
    });
  } catch (error) {
    logger.error(`Error verifying 2FA code: ${error}`);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/customer/2fa/verify
 * Request a new 2FA verification code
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

    // Send verification code
    const sendResult = await send2FACode(customer.id);

    if (!sendResult.success) {
      return NextResponse.json(
        { error: sendResult.error || 'Failed to send verification code' },
        { status: 500 }
      );
    }

    logger.info(`2FA verification code sent to customer ${customer.id}`);

    return NextResponse.json({
      success: true,
      message: 'Verification code sent',
      expires_at: sendResult.expiresAt,
    });
  } catch (error) {
    logger.error(`Error sending 2FA code: ${error}`);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
