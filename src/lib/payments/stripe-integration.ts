/**
 * 2SEASONS HVAC - STRIPE PAYMENT INTEGRATION
 *
 * Comprehensive Stripe payment processing library with:
 * - Payment Intent creation and confirmation
 * - ACH Direct Debit setup
 * - Payment method tokenization and storage
 * - 3D Secure (SCA) support
 * - Webhook signature verification
 * - Comprehensive error handling
 */

import Stripe from 'stripe';
import { createClient } from '@/lib/supabase-client';
import { logger } from '@/lib/logger';
import {
  PaymentIntentResponse,
  PaymentMethodResponse,
  CreatePaymentIntentInput,
  CreatePaymentMethodInput,
  PaymentTransaction,
  PaymentMethod,
  PaymentError,
} from './types';

// Initialize Stripe client
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-12-18.acacia',
  typescript: true,
  maxNetworkRetries: 3,
});

const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET!;

/**
 * Create a Stripe Payment Intent
 * Handles one-time payments with optional 3D Secure authentication
 */
export async function createPaymentIntent(
  input: CreatePaymentIntentInput
): Promise<PaymentIntentResponse> {
  const supabase = createClient();

  try {
    // Validate input
    if (!input.customer_id || !input.amount || input.amount <= 0) {
      throw new PaymentError(
        'Invalid payment intent input',
        'invalid_input',
        'invalid_request'
      );
    }

    // Get customer details
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('id, email, first_name, last_name, phone')
      .eq('id', input.customer_id)
      .single();

    if (customerError || !customer) {
      throw new PaymentError(
        'Customer not found',
        'customer_not_found',
        'invalid_request'
      );
    }

    // Get or create Stripe customer
    const stripeCustomerId = await getOrCreateStripeCustomer(customer);

    // Generate idempotency key for safety
    const idempotencyKey = `pi_${input.customer_id}_${Date.now()}_${Math.random().toString(36).substring(7)}`;

    // Create Payment Intent with Stripe
    const paymentIntentParams: Stripe.PaymentIntentCreateParams = {
      amount: Math.round(input.amount * 100), // Convert to cents
      currency: input.currency || 'usd',
      customer: stripeCustomerId,
      automatic_payment_methods: {
        enabled: true,
        allow_redirects: 'never', // Prevent redirect-based payment methods
      },
      metadata: {
        customer_id: input.customer_id,
        invoice_id: input.invoice_id || '',
        type: input.type || 'one_time',
        ...input.metadata,
      },
    };

    // Add payment method if provided
    if (input.payment_method_id) {
      const { data: paymentMethod } = await supabase
        .from('payment_methods')
        .select('stripe_payment_method_id')
        .eq('id', input.payment_method_id)
        .single();

      if (paymentMethod?.stripe_payment_method_id) {
        paymentIntentParams.payment_method = paymentMethod.stripe_payment_method_id;
        paymentIntentParams.confirm = false; // Don't auto-confirm, let client handle 3DS
      }
    }

    // Setup future usage for recurring payments
    if (input.setup_future_usage) {
      paymentIntentParams.setup_future_usage = input.setup_future_usage;
    }

    // Create payment intent
    const paymentIntent = await stripe.paymentIntents.create(
      paymentIntentParams,
      {
        idempotencyKey,
      }
    );

    // Store transaction record in database
    const { data: transaction, error: transactionError } = await supabase
      .from('payment_transactions')
      .insert({
        customer_id: input.customer_id,
        invoice_id: input.invoice_id,
        payment_method_id: input.payment_method_id,
        stripe_payment_intent_id: paymentIntent.id,
        type: input.type || 'one_time',
        amount: input.amount,
        currency: input.currency || 'usd',
        status: 'pending',
        idempotency_key: idempotencyKey,
        metadata: input.metadata || {},
        initiated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (transactionError) {
      logger.error({ data: transactionError }, 'Failed to store transaction');
      // Don't fail the payment, just log the error
    }

    return {
      success: true,
      payment_intent: paymentIntent,
      client_secret: paymentIntent.client_secret!,
      transaction_id: transaction?.id,
    };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Payment intent creation failed');

    if (error instanceof Stripe.errors.StripeError) {
      return {
        success: false,
        error: error.message,
      };
    }

    if (error instanceof PaymentError) {
      return {
        success: false,
        error: error.message,
      };
    }

    return {
      success: false,
      error: 'Failed to create payment intent',
    };
  }
}

/**
 * Confirm a Payment Intent
 * Handles final payment confirmation with 3D Secure support
 */
export async function confirmPaymentIntent(
  paymentIntentId: string,
  paymentMethodId?: string
): Promise<PaymentIntentResponse> {
  const supabase = createClient();

  try {
    const confirmParams: Stripe.PaymentIntentConfirmParams = {};

    if (paymentMethodId) {
      confirmParams.payment_method = paymentMethodId;
    }

    // Confirm with Stripe
    const paymentIntent = await stripe.paymentIntents.confirm(
      paymentIntentId,
      confirmParams
    );

    // Update transaction status
    const { error: updateError } = await supabase
      .from('payment_transactions')
      .update({
        status: paymentIntent.status === 'succeeded' ? 'succeeded' : 'processing',
        processed_at: new Date().toISOString(),
        three_d_secure_authenticated: paymentIntent.payment_method
          ? await check3DSecureStatus(paymentIntent.payment_method as string)
          : undefined,
      })
      .eq('stripe_payment_intent_id', paymentIntentId);

    if (updateError) {
      logger.error({ data: updateError }, 'Failed to update transaction');
    }

    return {
      success: true,
      payment_intent: paymentIntent,
    };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Payment confirmation failed');

    if (error instanceof Stripe.errors.StripeError) {
      // Update transaction with failure
      await supabase
        .from('payment_transactions')
        .update({
          status: 'failed',
          failure_code: error.code,
          failure_message: error.message,
        })
        .eq('stripe_payment_intent_id', paymentIntentId);

      return {
        success: false,
        error: error.message,
      };
    }

    return {
      success: false,
      error: 'Failed to confirm payment',
    };
  }
}

/**
 * Setup ACH Direct Debit payment method
 * Requires bank account verification
 */
export async function setupACHPayment(
  customerId: string,
  accountNumber: string,
  routingNumber: string,
  accountHolderName: string,
  accountHolderType: 'individual' | 'company' = 'individual'
): Promise<PaymentMethodResponse> {
  const supabase = createClient();

  try {
    // Get or create Stripe customer
    const { data: customer } = await supabase
      .from('customers')
      .select('*')
      .eq('id', customerId)
      .single();

    if (!customer) {
      throw new PaymentError('Customer not found', 'customer_not_found', 'invalid_request');
    }

    const stripeCustomerId = await getOrCreateStripeCustomer(customer);

    // Create ACH payment method token
    const token = await stripe.tokens.create({
      bank_account: {
        country: 'US',
        currency: 'usd',
        account_holder_name: accountHolderName,
        account_holder_type: accountHolderType,
        routing_number: routingNumber,
        account_number: accountNumber,
      },
    });

    // Attach bank account to customer
    const bankAccount = await stripe.customers.createSource(stripeCustomerId, {
      source: token.id,
    });

    // Verify the bank account (requires micro-deposits in production)
    // In production, customer would verify via micro-deposits

    // Store payment method in database
    const { data: paymentMethod, error: pmError } = await supabase
      .from('payment_methods')
      .insert({
        customer_id: customerId,
        stripe_payment_method_id: bankAccount.id,
        stripe_customer_id: stripeCustomerId,
        type: 'ach_debit',
        status: 'pending_verification',
        bank_name: (bankAccount as any).bank_name || 'Unknown',
        bank_last4: (bankAccount as any).last4,
        bank_account_type: (bankAccount as any).account_type,
        bank_routing_number_last4: routingNumber.slice(-4),
        billing_name: accountHolderName,
        billing_email: customer.email,
        is_verified: false,
        verification_method: 'micro_deposits',
      })
      .select()
      .single();

    if (pmError) {
      throw new PaymentError('Failed to store payment method', 'storage_error', 'api_error');
    }

    return {
      success: true,
      payment_method: paymentMethod,
    };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'ACH setup failed');

    if (error instanceof Stripe.errors.StripeError) {
      return {
        success: false,
        error: error.message,
      };
    }

    return {
      success: false,
      error: 'Failed to setup ACH payment',
    };
  }
}

/**
 * Save a payment method for future use
 * Tokenizes and stores payment method securely with Stripe
 */
export async function savePaymentMethod(
  input: CreatePaymentMethodInput
): Promise<PaymentMethodResponse> {
  const supabase = createClient();

  try {
    // Get customer details
    const { data: customer } = await supabase
      .from('customers')
      .select('*')
      .eq('id', input.customer_id)
      .single();

    if (!customer) {
      throw new PaymentError('Customer not found', 'customer_not_found', 'invalid_request');
    }

    const stripeCustomerId = await getOrCreateStripeCustomer(customer);

    // Retrieve payment method from Stripe
    const stripePaymentMethod = await stripe.paymentMethods.retrieve(
      input.stripe_payment_method_id
    );

    // Attach payment method to customer if not already attached
    if (stripePaymentMethod.customer !== stripeCustomerId) {
      await stripe.paymentMethods.attach(input.stripe_payment_method_id, {
        customer: stripeCustomerId,
      });
    }

    // Extract payment method details
    const pmDetails: any = {
      customer_id: input.customer_id,
      stripe_payment_method_id: input.stripe_payment_method_id,
      stripe_customer_id: stripeCustomerId,
      type: stripePaymentMethod.type as any,
      status: 'active',
      billing_name: input.billing_name,
      billing_email: input.billing_email,
      billing_phone: input.billing_phone,
      billing_address_line1: input.billing_address?.line1,
      billing_address_line2: input.billing_address?.line2,
      billing_city: input.billing_address?.city,
      billing_state: input.billing_address?.state,
      billing_postal_code: input.billing_address?.postal_code,
      billing_country: input.billing_address?.country || 'US',
      is_default: input.is_default || false,
      allow_recurring: input.allow_recurring !== false,
      metadata: input.metadata || {},
      is_verified: true,
      verified_at: new Date().toISOString(),
    };

    // Add card-specific details
    if (stripePaymentMethod.type === 'card' && stripePaymentMethod.card) {
      pmDetails.card_brand = stripePaymentMethod.card.brand;
      pmDetails.card_last4 = stripePaymentMethod.card.last4;
      pmDetails.card_exp_month = stripePaymentMethod.card.exp_month;
      pmDetails.card_exp_year = stripePaymentMethod.card.exp_year;
      pmDetails.card_funding = stripePaymentMethod.card.funding;
      pmDetails.fingerprint = stripePaymentMethod.card.fingerprint;
      pmDetails.three_d_secure_usage = stripePaymentMethod.card.three_d_secure_usage?.supported
        ? 'supported'
        : 'not_supported';
    }

    // Store in database
    const { data: paymentMethod, error: pmError } = await supabase
      .from('payment_methods')
      .insert(pmDetails)
      .select()
      .single();

    if (pmError) {
      throw new PaymentError('Failed to store payment method', 'storage_error', 'api_error');
    }

    return {
      success: true,
      payment_method: paymentMethod,
      stripe_payment_method: stripePaymentMethod,
    };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Save payment method failed');

    if (error instanceof Stripe.errors.StripeError) {
      return {
        success: false,
        error: error.message,
      };
    }

    return {
      success: false,
      error: 'Failed to save payment method',
    };
  }
}

/**
 * Delete a payment method
 * Detaches from Stripe and marks as disabled in database
 */
export async function deletePaymentMethod(paymentMethodId: string): Promise<{ success: boolean; error?: string }> {
  const supabase = createClient();

  try {
    // Get payment method
    const { data: paymentMethod, error: pmError } = await supabase
      .from('payment_methods')
      .select('stripe_payment_method_id')
      .eq('id', paymentMethodId)
      .single();

    if (pmError || !paymentMethod) {
      throw new PaymentError('Payment method not found', 'not_found', 'invalid_request');
    }

    // Detach from Stripe
    if (paymentMethod.stripe_payment_method_id) {
      await stripe.paymentMethods.detach(paymentMethod.stripe_payment_method_id);
    }

    // Update database
    const { error: updateError } = await supabase
      .from('payment_methods')
      .update({
        status: 'disabled',
        updated_at: new Date().toISOString(),
      })
      .eq('id', paymentMethodId);

    if (updateError) {
      throw new PaymentError('Failed to update payment method', 'update_error', 'api_error');
    }

    return { success: true };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Delete payment method failed');

    if (error instanceof Stripe.errors.StripeError) {
      return {
        success: false,
        error: error.message,
      };
    }

    return {
      success: false,
      error: 'Failed to delete payment method',
    };
  }
}

/**
 * Verify Stripe webhook signature
 * Essential for security - prevents webhook spoofing
 */
export function verifyWebhookSignature(
  payload: string | Buffer,
  signature: string
): Stripe.Event | null {
  try {
    const event = stripe.webhooks.constructEvent(
      payload,
      signature,
      STRIPE_WEBHOOK_SECRET
    );
    return event;
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Webhook signature verification failed');
    return null;
  }
}

/**
 * Handle Stripe webhook events
 * Processes payment status updates from Stripe
 */
export async function handleWebhookEvent(event: Stripe.Event): Promise<void> {
  const supabase = createClient();

  try {
    switch (event.type) {
      case 'payment_intent.succeeded': {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        await supabase
          .from('payment_transactions')
          .update({
            status: 'succeeded',
            processed_at: new Date().toISOString(),
            settled_at: new Date().toISOString(),
            stripe_charge_id: paymentIntent.charges?.data[0]?.id,
          })
          .eq('stripe_payment_intent_id', paymentIntent.id);
        break;
      }

      case 'payment_intent.payment_failed': {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        await supabase
          .from('payment_transactions')
          .update({
            status: 'failed',
            failure_code: paymentIntent.last_payment_error?.code,
            failure_message: paymentIntent.last_payment_error?.message,
            processed_at: new Date().toISOString(),
          })
          .eq('stripe_payment_intent_id', paymentIntent.id);
        break;
      }

      case 'payment_intent.requires_action': {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        await supabase
          .from('payment_transactions')
          .update({
            status: 'requires_action',
          })
          .eq('stripe_payment_intent_id', paymentIntent.id);
        break;
      }

      case 'charge.refunded': {
        const charge = event.data.object as Stripe.Charge;
        await supabase
          .from('payment_transactions')
          .update({
            stripe_refund_id: charge.refunds?.data[0]?.id,
          })
          .eq('stripe_charge_id', charge.id);
        break;
      }

      default:
        if (process.env.NODE_ENV === 'development') { logger.debug(`Unhandled event type: ${event.type}`); };
    }
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Webhook event handling failed');
    throw error;
  }
}

/**
 * Get or create a Stripe customer
 * Ensures customer exists in Stripe
 */
async function getOrCreateStripeCustomer(customer: any): Promise<string> {
  const supabase = createClient();

  try {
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
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to get/create Stripe customer');
    throw error;
  }
}

/**
 * Check 3D Secure authentication status
 */
async function check3DSecureStatus(paymentMethodId: string): Promise<boolean> {
  try {
    const paymentMethod = await stripe.paymentMethods.retrieve(paymentMethodId);
    return paymentMethod.card?.three_d_secure_usage?.supported || false;
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to check 3DS status');
    return false;
  }
}

/**
 * Calculate Stripe processing fee
 * Standard rate: 2.9% + $0.30 per transaction
 */
export function calculateProcessingFee(amount: number): number {
  return Number((amount * 0.029 + 0.3).toFixed(2));
}

/**
 * Retrieve payment intent by ID
 */
export async function retrievePaymentIntent(paymentIntentId: string): Promise<Stripe.PaymentIntent> {
  return await stripe.paymentIntents.retrieve(paymentIntentId);
}

/**
 * Cancel a payment intent
 */
export async function cancelPaymentIntent(paymentIntentId: string): Promise<Stripe.PaymentIntent> {
  const supabase = createClient();

  try {
    const paymentIntent = await stripe.paymentIntents.cancel(paymentIntentId);

    // Update transaction status
    await supabase
      .from('payment_transactions')
      .update({
        status: 'cancelled',
        updated_at: new Date().toISOString(),
      })
      .eq('stripe_payment_intent_id', paymentIntentId);

    return paymentIntent;
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Cancel payment intent failed');
    throw error;
  }
}

/**
 * Export Stripe client for advanced usage
 */
export { stripe };
