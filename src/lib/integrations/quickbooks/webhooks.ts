// =====================================================
// QUICKBOOKS WEBHOOK HANDLING
// Process webhook notifications from QuickBooks
// =====================================================

import { createClient } from '@/lib/supabase/server';
import crypto from 'crypto';
import { WEBHOOK_CONFIGS } from '../config';
import { logError } from '../utils';
import { logger } from '@/lib/logger';

const WEBHOOK_CONFIG = WEBHOOK_CONFIGS.quickbooks;

// Verify webhook signature
export function verifyWebhookSignature(
  payload: string,
  signature: string,
  verifierToken: string
): boolean {
  const hash = crypto
    .createHmac('sha256', verifierToken)
    .update(payload)
    .digest('base64');

  return hash === signature;
}

// Process webhook event
export async function processQuickBooksWebhook(event: any) {
  const supabase = await createClient();

  const eventNotifications = event.eventNotifications || [];

  for (const notification of eventNotifications) {
    const realmId = notification.realmId;
    const dataChangeEvent = notification.dataChangeEvent;

    // Get connection by realm ID
    const { data: connection } = await supabase
      .from('integration_connections')
      .select('*')
      .eq('provider', 'quickbooks')
      .eq('external_account_id', realmId)
      .single();

    if (!connection) {
      logger.warn(`No connection found for realm ${realmId}`);
      continue;
    }

    // Process entities
    for (const entity of dataChangeEvent.entities) {
      try {
        await processEntityChange(
          connection.id,
          connection.company_id!,
          entity.name,
          entity.id,
          entity.operation
        );
      } catch (error) {
        await logError(connection.id, {
          error_type: 'webhook_error',
          error_message: error instanceof Error ? error.message : 'Unknown error',
          operation: 'process_webhook',
          entity_type: entity.name,
          entity_id: entity.id,
        });
      }
    }
  }
}

// Process individual entity change
async function processEntityChange(
  connectionId: string,
  companyId: string,
  entityType: string,
  entityId: string,
  operation: 'Create' | 'Update' | 'Delete' | 'Merge'
) {
  const supabase = await createClient();

  switch (entityType) {
    case 'Customer':
      if (operation === 'Delete') {
        // Mark customer as deleted
        const { data: mapping } = await supabase
          .from('integration_mappings')
          .select('*')
          .eq('connection_id', connectionId)
          .eq('entity_type', 'customer')
          .eq('external_id', entityId)
          .single();

        if (mapping) {
          await supabase
            .from('customers')
            .update({ status: 'inactive' })
            .eq('id', mapping.internal_id);
        }
      } else {
        // Sync customer from QuickBooks
        // You would implement the actual sync logic here
        if (process.env.NODE_ENV === 'development') { logger.debug(`Syncing customer ${entityId} from QuickBooks`); };
      }
      break;

    case 'Invoice':
      if (operation === 'Delete') {
        // Handle invoice deletion
        const { data: mapping } = await supabase
          .from('integration_quickbooks_invoices')
          .select('*')
          .eq('connection_id', connectionId)
          .eq('qb_invoice_id', entityId)
          .single();

        if (mapping) {
          await supabase
            .from('integration_quickbooks_invoices')
            .update({ sync_status: 'error' })
            .eq('id', mapping.id);
        }
      } else {
        // Sync invoice status update
        if (process.env.NODE_ENV === 'development') { logger.debug(`Syncing invoice ${entityId} from QuickBooks`); };
      }
      break;

    case 'Payment':
      // Handle payment updates
      if (process.env.NODE_ENV === 'development') { logger.debug(`Processing payment ${entityId} from QuickBooks`); };
      break;

    default:
      if (process.env.NODE_ENV === 'development') { logger.debug(`Unhandled entity type: ${entityType}`); };
  }
}

// Register webhook with QuickBooks
export async function registerWebhook(companyId: string) {
  const supabase = await createClient();

  const { data: connection } = await supabase
    .from('integration_connections')
    .select('*')
    .eq('provider', 'quickbooks')
    .eq('company_id', companyId)
    .single();

  if (!connection) {
    throw new Error('QuickBooks not connected');
  }

  const callbackUrl = `${process.env.NEXT_PUBLIC_APP_URL}/api/integrations/quickbooks/webhook`;

  // Store webhook registration
  await supabase.from('integration_webhooks').upsert({
    connection_id: connection.id,
    provider: 'quickbooks',
    callback_url: callbackUrl,
    events: ['Customer', 'Invoice', 'Payment'],
    status: 'active',
    webhook_metadata: {
      realm_id: connection.external_account_id,
    },
  });

  return { callbackUrl };
}

// Unregister webhook
export async function unregisterWebhook(companyId: string) {
  const supabase = await createClient();

  const { data: connection } = await supabase
    .from('integration_connections')
    .select('*')
    .eq('provider', 'quickbooks')
    .eq('company_id', companyId)
    .single();

  if (!connection) {
    return;
  }

  await supabase
    .from('integration_webhooks')
    .update({ status: 'deleted' })
    .eq('connection_id', connection.id)
    .eq('provider', 'quickbooks');
}
