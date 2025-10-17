/**
 * Plaid Public Token Exchange API
 * POST /api/customer/payment-methods/plaid/exchange
 *
 * Exchanges Plaid public token for access token and creates bank account payment method
 * Integrates with Stripe for ACH payments
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  exchangePublicToken,
  getBankAccountDetails,
  createStripeBankAccountToken,
  PlaidLinkResult
} from '@/lib/payments/plaid-integration';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import Stripe from 'stripe';
import { logger } from '@/lib/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-12-18.acacia',
});

/**
 * Get customer session from request headers
 */
async function getCustomerSession(request: NextRequest) {
  const customerId = request.headers.get('x-customer-id');
  if (!customerId) return null;
  return { customerId };
}

/**
 * Get or create Stripe customer
 */
async function getOrCreateStripeCustomer(customer: any): Promise<string> {
  const supabase = getSupabaseAdmin();

  // Check if customer already has Stripe ID
  if (customer.stripe_customer_id) {
    return customer.stripe_customer_id;
  }

  // Create new Stripe customer
  const stripeCustomer = await stripe.customers.create({
    email: customer.email,
    name: `${customer.first_name} ${customer.last_name}`,
    phone: customer.phone,
    metadata: {
      customer_id: customer.id,
    },
  });

  // Store Stripe customer ID
  await supabase
    .from('customers')
    .update({ stripe_customer_id: stripeCustomer.id })
    .eq('id', customer.id);

  return stripeCustomer.id;
}

export async function POST(request: NextRequest) {
  try {
    // Authenticate customer
    const customerSession = await getCustomerSession(request);
    if (!customerSession) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { public_token, account_id, metadata } = body as {
      public_token: string;
      account_id: string;
      metadata?: PlaidLinkResult['metadata'];
    };

    if (!public_token || !account_id) {
      return NextResponse.json(
        { error: 'Missing required fields: public_token and account_id' },
        { status: 400 }
      );
    }

    // Get customer details
    const supabase = getSupabaseAdmin();
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('*')
      .eq('id', customerSession.customerId)
      .single();

    if (customerError || !customer) {
      return NextResponse.json(
        { error: 'Customer not found' },
        { status: 404 }
      );
    }

    if (process.env.NODE_ENV === 'development') { logger.debug(`Processing Plaid exchange for customer ${customer.id}...`); };

    // Step 1: Exchange public token for access token
    const { access_token, item_id } = await exchangePublicToken(public_token);

    // Step 2: Get bank account details
    const { accounts } = await getBankAccountDetails(access_token);
    const selectedAccount = accounts.find(acc => acc.account_id === account_id);

    if (!selectedAccount) {
      return NextResponse.json(
        { error: 'Selected account not found' },
        { status: 404 }
      );
    }

    // Step 3: Create Stripe bank account token via Plaid processor
    const { stripe_bank_account_token } = await createStripeBankAccountToken(
      access_token,
      account_id
    );

    // Step 4: Get or create Stripe customer
    const stripeCustomerId = await getOrCreateStripeCustomer(customer);

    // Step 5: Attach bank account to Stripe customer
    const bankAccount = await stripe.customers.createSource(stripeCustomerId, {
      source: stripe_bank_account_token,
    });

    // Step 6: Store payment method in database
    const { data: paymentMethod, error: pmError } = await supabase
      .from('payment_methods')
      .insert({
        customer_id: customer.id,
        stripe_payment_method_id: bankAccount.id,
        stripe_customer_id: stripeCustomerId,
        type: 'ach_debit',
        status: 'active', // Plaid-verified accounts are instantly verified
        bank_name: metadata?.institution?.name || 'Bank Account',
        bank_last4: selectedAccount.mask,
        bank_account_type: selectedAccount.subtype,
        billing_name: `${customer.first_name} ${customer.last_name}`,
        billing_email: customer.email,
        is_verified: true, // Plaid provides instant verification
        verified_at: new Date().toISOString(),
        verification_method: 'instant_plaid',
        plaid_access_token: access_token, // Store encrypted in production
        plaid_item_id: item_id,
        plaid_account_id: account_id,
        metadata: {
          institution_id: metadata?.institution?.institution_id,
          institution_name: metadata?.institution?.name,
          account_name: selectedAccount.name,
        },
      })
      .select()
      .single();

    if (pmError) {
      logger.error({ data: pmError }, 'Failed to store payment method');
      return NextResponse.json(
        { error: 'Failed to save payment method' },
        { status: 500 }
      );
    }

    if (process.env.NODE_ENV === 'development') { logger.debug(`Successfully created ACH payment method ${paymentMethod.id}`); };

    return NextResponse.json({
      success: true,
      payment_method: {
        id: paymentMethod.id,
        type: paymentMethod.type,
        bank_name: paymentMethod.bank_name,
        bank_last4: paymentMethod.bank_last4,
        bank_account_type: paymentMethod.bank_account_type,
        is_verified: paymentMethod.is_verified,
        status: paymentMethod.status,
      },
      message: 'Bank account successfully connected and verified',
    });

  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Plaid exchange error');
    return NextResponse.json(
      {
        error: error.message || 'Failed to connect bank account',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
