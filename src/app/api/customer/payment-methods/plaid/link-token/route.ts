/**
 * Plaid Link Token Generation API
 * GET /api/customer/payment-methods/plaid/link-token
 *
 * Creates a Plaid Link token for initiating bank account connection
 * Requires customer authentication
 */

import { NextRequest, NextResponse } from 'next/server';
import { createLinkToken } from '@/lib/payments/plaid-integration';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Get customer session from request headers
 */
async function getCustomerSession(request: NextRequest) {
  const customerId = request.headers.get('x-customer-id');
  if (!customerId) return null;
  return { customerId };
}

export async function GET(request: NextRequest) {
  try {
    // Authenticate customer
    const customerSession = await getCustomerSession(request);
    if (!customerSession) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }

    // Get customer details
    const supabase = getSupabaseAdmin();
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('id, first_name, last_name, email')
      .eq('id', customerSession.customerId)
      .single();

    if (customerError || !customer) {
      return NextResponse.json(
        { error: 'Customer not found' },
        { status: 404 }
      );
    }

    // Create Plaid Link token
    const linkTokenData = await createLinkToken(
      customer.id,
      `${customer.first_name} ${customer.last_name}`
    );

    return NextResponse.json({
      success: true,
      link_token: linkTokenData.link_token,
      expiration: linkTokenData.expiration,
    });

  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Link token creation error');
    return NextResponse.json(
      {
        error: error.message || 'Failed to create link token',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
