/**
 * Plaid Webhook Handler
 * POST /api/webhooks/plaid
 *
 * Receives webhook events from Plaid for bank account verification status updates
 * Handles: verification status, item errors, transactions updates
 */

import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface PlaidWebhookEvent {
  webhook_type: string;
  webhook_code: string;
  item_id: string;
  error?: {
    error_code: string;
    error_message: string;
  };
  new_webhook_url?: string;
  environment: string;
}

/**
 * Validate webhook authenticity (simplified)
 * In production, use proper webhook signature validation
 */
function validateWebhook(request: NextRequest): boolean {
  // TODO: Implement proper Plaid webhook verification
  // https://plaid.com/docs/api/webhooks/webhook-verification/

  const plaidVerification = request.headers.get('plaid-verification');
  // For now, just check that header exists
  // In production, verify JWT signature
  return true; // Simplified for development
}

/**
 * Handle initial_update webhook
 * Fired when Item is first created
 */
async function handleInitialUpdate(itemId: string): Promise<void> {
  const supabase = getSupabaseAdmin();

  await supabase
    .from('payment_methods')
    .update({
      status: 'active',
      updated_at: new Date().toISOString(),
    })
    .eq('plaid_item_id', itemId);

  logger.info(`Plaid item ${itemId} initial update completed`);
}

/**
 * Handle verification_status_update webhook
 * Fired when verification status changes (micro-deposits, instant verification)
 */
async function handleVerificationStatusUpdate(
  itemId: string,
  accountId?: string,
  verificationStatus?: string
): Promise<void> {
  const supabase = getSupabaseAdmin();

  const updateData: any = {
    updated_at: new Date().toISOString(),
  };

  if (verificationStatus === 'automatically_verified') {
    updateData.is_verified = true;
    updateData.verified_at = new Date().toISOString();
    updateData.status = 'active';
    updateData.verification_method = 'instant_plaid';
  } else if (verificationStatus === 'pending_automatic_verification') {
    updateData.status = 'pending_verification';
  } else if (verificationStatus === 'verification_failed') {
    updateData.status = 'failed';
    updateData.is_verified = false;
  }

  await supabase
    .from('payment_methods')
    .update(updateData)
    .eq('plaid_item_id', itemId);

  logger.info(`Plaid verification status updated for item ${itemId}: ${verificationStatus}`);
}

/**
 * Handle ERROR webhook
 * Fired when item enters an error state
 */
async function handleError(itemId: string, error: any): Promise<void> {
  const supabase = getSupabaseAdmin();

  await supabase
    .from('payment_methods')
    .update({
      status: 'failed',
      metadata: {
        error_code: error.error_code,
        error_message: error.error_message,
      },
      updated_at: new Date().toISOString(),
    })
    .eq('plaid_item_id', itemId);

  logger.error(`Plaid item ${itemId} error: ${error.error_code} - ${error.error_message}`);
}

/**
 * Handle pending_expiration webhook
 * Fired when Item access token will expire soon
 */
async function handlePendingExpiration(itemId: string): Promise<void> {
  const supabase = getSupabaseAdmin();

  // Get customer associated with this item
  const { data: paymentMethod } = await supabase
    .from('payment_methods')
    .select('customer_id, bank_name')
    .eq('plaid_item_id', itemId)
    .single();

  if (paymentMethod) {
    // TODO: Send email notification to customer to re-link account
    logger.warn(`Plaid item ${itemId} access token expiring soon for customer ${paymentMethod.customer_id}`);
  }
}

/**
 * Handle user_permission_revoked webhook
 * Fired when user revokes access via Plaid portal
 */
async function handleUserPermissionRevoked(itemId: string): Promise<void> {
  const supabase = getSupabaseAdmin();

  await supabase
    .from('payment_methods')
    .update({
      status: 'disabled',
      is_verified: false,
      updated_at: new Date().toISOString(),
      metadata: {
        revoked_reason: 'User revoked permission via Plaid',
      },
    })
    .eq('plaid_item_id', itemId);

  logger.info(`Plaid item ${itemId} - user permission revoked`);
}

/**
 * POST handler for Plaid webhooks
 */
export async function POST(request: NextRequest) {
  try {
    // Validate webhook
    if (!validateWebhook(request)) {
      logger.warn('Invalid Plaid webhook signature');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const event: PlaidWebhookEvent = await request.json();

    logger.info({
      type: event.webhook_type,
      code: event.webhook_code,
      item_id: event.item_id,
    }, 'Plaid webhook received');

    // Route webhook to appropriate handler
    switch (event.webhook_code) {
      case 'INITIAL_UPDATE':
        await handleInitialUpdate(event.item_id);
        break;

      case 'AUTOMATICALLY_VERIFIED':
      case 'VERIFICATION_EXPIRED':
      case 'PENDING_AUTOMATIC_VERIFICATION':
        await handleVerificationStatusUpdate(
          event.item_id,
          undefined,
          event.webhook_code.toLowerCase()
        );
        break;

      case 'ERROR':
        if (event.error) {
          await handleError(event.item_id, event.error);
        }
        break;

      case 'PENDING_EXPIRATION':
        await handlePendingExpiration(event.item_id);
        break;

      case 'USER_PERMISSION_REVOKED':
        await handleUserPermissionRevoked(event.item_id);
        break;

      case 'WEBHOOK_UPDATE_ACKNOWLEDGED':
        // Webhook URL was successfully updated
        logger.info(`Webhook URL updated: ${event.new_webhook_url}`);
        break;

      default:
        logger.info(`Unhandled Plaid webhook: ${event.webhook_code}`);
    }

    // Always return 200 to acknowledge receipt
    return NextResponse.json({
      success: true,
      message: 'Webhook processed',
      timestamp: new Date().toISOString(),
    });

  } catch (error: any) {
    logger.error('Plaid webhook processing error:', error);

    // Always return 200 to prevent Plaid from retrying repeatedly
    return NextResponse.json({
      success: true,
      message: 'Webhook received but processing failed',
      error: error.message,
      timestamp: new Date().toISOString(),
    });
  }
}

/**
 * GET handler for webhook verification
 */
export async function GET() {
  return NextResponse.json({
    success: true,
    message: 'Plaid webhook endpoint is active',
    timestamp: new Date().toISOString(),
  });
}
