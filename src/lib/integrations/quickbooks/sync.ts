// =====================================================
// QUICKBOOKS SYNC ENGINE
// Bidirectional sync for customers, invoices, and payments
// =====================================================

import { createClient } from '@/lib/supabase/server';
import type {
  QuickBooksCustomer,
  QuickBooksInvoice,
  SyncResult,
  IntegrationConnection,
} from '../types';
import { API_CONFIGS, SYNC_CONFIGS } from '../config';
import { getConnection } from './auth';
import { logError, logSyncStart, logSyncComplete } from '../utils';
import { logger } from '@/lib/logger';

const QB_API = API_CONFIGS.quickbooks;
const QB_SYNC = SYNC_CONFIGS.quickbooks;

// QuickBooks API Client
class QuickBooksClient {
  constructor(
    private accessToken: string,
    private realmId: string
  ) {}

  private async request(endpoint: string, options: RequestInit = {}) {
    const url = `${QB_API.baseUrl}/company/${this.realmId}/${endpoint}`;
    const params = new URLSearchParams({
      minorversion: QB_API.minorVersion,
    });

    const response = await fetch(`${url}?${params}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(
        `QuickBooks API error: ${error.Fault?.Error?.[0]?.Message || response.statusText}`
      );
    }

    return response.json();
  }

  async query(query: string) {
    return this.request(`query?query=${encodeURIComponent(query)}`);
  }

  async create(entity: string, data: any) {
    return this.request(entity, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async update(entity: string, data: any) {
    return this.request(entity, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async read(entity: string, id: string) {
    return this.request(`${entity}/${id}`);
  }
}

// Get QuickBooks client
async function getQBClient(companyId: string): Promise<QuickBooksClient> {
  const connection = await getConnection(companyId);
  const realmId = connection.connection_metadata.realm_id;
  return new QuickBooksClient(connection.access_token!, realmId);
}

// =====================================================
// CUSTOMER SYNC
// =====================================================

export async function syncCustomersToQuickBooks(
  companyId: string
): Promise<SyncResult> {
  const supabase = await createClient();
  const connection = await getConnection(companyId);
  const client = await getQBClient(companyId);

  const syncLogId = await logSyncStart(connection.id, {
    sync_type: 'manual',
    sync_direction: 'outbound',
    entity_type: 'customer',
  });

  let succeeded = 0;
  let failed = 0;
  const errors: Array<{ entity_id?: string; error: string }> = [];

  try {
    // Get all customers from 2Seasons
    const { data: customers } = await supabase
      .from('customers')
      .select('*')
      .eq('company_id', companyId);

    if (!customers) {
      throw new Error('No customers found');
    }

    for (const customer of customers) {
      try {
        // Check if customer already synced
        const { data: mapping } = await supabase
          .from('integration_mappings')
          .select('*')
          .eq('connection_id', connection.id)
          .eq('entity_type', 'customer')
          .eq('internal_id', customer.id)
          .single();

        const qbCustomer: QuickBooksCustomer = {
          DisplayName: customer.name,
          PrimaryEmailAddr: customer.email
            ? { Address: customer.email }
            : undefined,
          PrimaryPhone: customer.phone
            ? { FreeFormNumber: customer.phone }
            : undefined,
          BillAddr: customer.address
            ? {
                Line1: customer.address,
                City: customer.city,
                CountrySubDivisionCode: customer.state,
                PostalCode: customer.zip_code,
              }
            : undefined,
          Notes: customer.notes,
        };

        let qbResponse;

        if (mapping) {
          // Update existing customer
          qbCustomer.Id = mapping.external_id;
          qbCustomer.SyncToken = mapping.mapping_metadata.sync_token;

          qbResponse = await client.update('customer', qbCustomer);
        } else {
          // Create new customer
          qbResponse = await client.create('customer', qbCustomer);
        }

        const qbData = qbResponse.Customer;

        // Store mapping
        await supabase.from('integration_mappings').upsert({
          connection_id: connection.id,
          provider: 'quickbooks',
          entity_type: 'customer',
          internal_id: customer.id,
          external_id: qbData.Id,
          last_synced_at: new Date().toISOString(),
          mapping_metadata: {
            sync_token: qbData.SyncToken,
          },
        });

        succeeded++;
      } catch (error) {
        failed++;
        errors.push({
          entity_id: customer.id,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
        await logError(connection.id, {
          error_type: 'sync_error',
          error_message: error instanceof Error ? error.message : 'Unknown error',
          operation: 'sync_customer_to_quickbooks',
          entity_type: 'customer',
          entity_id: customer.id,
        });
      }
    }

    await logSyncComplete(syncLogId, {
      status: failed === 0 ? 'completed' : 'partial',
      records_processed: customers.length,
      records_succeeded: succeeded,
      records_failed: failed,
    });

    return {
      success: failed === 0,
      sync_log_id: syncLogId,
      records_processed: customers.length,
      records_succeeded: succeeded,
      records_failed: failed,
      records_skipped: 0,
      errors: errors.length > 0 ? errors : undefined,
    };
  } catch (error) {
    await logSyncComplete(syncLogId, {
      status: 'failed',
      error_details: {
        message: error instanceof Error ? error.message : 'Unknown error',
      },
    });
    throw error;
  }
}

export async function syncCustomersFromQuickBooks(
  companyId: string
): Promise<SyncResult> {
  const supabase = await createClient();
  const connection = await getConnection(companyId);
  const client = await getQBClient(companyId);

  const syncLogId = await logSyncStart(connection.id, {
    sync_type: 'manual',
    sync_direction: 'inbound',
    entity_type: 'customer',
  });

  let succeeded = 0;
  let failed = 0;

  try {
    // Query all customers from QuickBooks
    const response = await client.query(
      "SELECT * FROM Customer MAXRESULTS 1000"
    );

    const qbCustomers = response.QueryResponse?.Customer || [];

    for (const qbCustomer of qbCustomers) {
      try {
        // Check if customer already mapped
        const { data: mapping } = await supabase
          .from('integration_mappings')
          .select('*')
          .eq('connection_id', connection.id)
          .eq('entity_type', 'customer')
          .eq('external_id', qbCustomer.Id)
          .single();

        const customerData = {
          company_id: companyId,
          name: qbCustomer.DisplayName,
          email: qbCustomer.PrimaryEmailAddr?.Address,
          phone: qbCustomer.PrimaryPhone?.FreeFormNumber,
          address: qbCustomer.BillAddr?.Line1,
          city: qbCustomer.BillAddr?.City,
          state: qbCustomer.BillAddr?.CountrySubDivisionCode,
          zip_code: qbCustomer.BillAddr?.PostalCode,
          notes: qbCustomer.Notes,
        };

        let customerId;

        if (mapping) {
          // Update existing customer
          const { data } = await supabase
            .from('customers')
            .update(customerData)
            .eq('id', mapping.internal_id)
            .select()
            .single();
          customerId = data?.id;
        } else {
          // Create new customer
          const { data } = await supabase
            .from('customers')
            .insert(customerData)
            .select()
            .single();
          customerId = data?.id;
        }

        if (customerId) {
          // Store mapping
          await supabase.from('integration_mappings').upsert({
            connection_id: connection.id,
            provider: 'quickbooks',
            entity_type: 'customer',
            internal_id: customerId,
            external_id: qbCustomer.Id,
            last_synced_at: new Date().toISOString(),
            mapping_metadata: {
              sync_token: qbCustomer.SyncToken,
            },
          });

          succeeded++;
        } else {
          failed++;
        }
      } catch (error) {
        failed++;
        await logError(connection.id, {
          error_type: 'sync_error',
          error_message: error instanceof Error ? error.message : 'Unknown error',
          operation: 'sync_customer_from_quickbooks',
          entity_type: 'customer',
          entity_id: qbCustomer.Id,
        });
      }
    }

    await logSyncComplete(syncLogId, {
      status: failed === 0 ? 'completed' : 'partial',
      records_processed: qbCustomers.length,
      records_succeeded: succeeded,
      records_failed: failed,
    });

    return {
      success: failed === 0,
      sync_log_id: syncLogId,
      records_processed: qbCustomers.length,
      records_succeeded: succeeded,
      records_failed: failed,
      records_skipped: 0,
    };
  } catch (error) {
    await logSyncComplete(syncLogId, {
      status: 'failed',
      error_details: {
        message: error instanceof Error ? error.message : 'Unknown error',
      },
    });
    throw error;
  }
}

// =====================================================
// INVOICE SYNC
// =====================================================

export async function syncInvoiceToQuickBooks(
  invoiceId: string,
  companyId: string
): Promise<void> {
  const supabase = await createClient();
  const connection = await getConnection(companyId);
  const client = await getQBClient(companyId);

  // Get invoice with line items
  const { data: invoice } = await supabase
    .from('invoices')
    .select('*, invoice_items(*), customers(*)')
    .eq('id', invoiceId)
    .single();

  if (!invoice) {
    throw new Error('Invoice not found');
  }

  // Get customer mapping
  const { data: customerMapping } = await supabase
    .from('integration_mappings')
    .select('*')
    .eq('connection_id', connection.id)
    .eq('entity_type', 'customer')
    .eq('internal_id', invoice.customer_id)
    .single();

  if (!customerMapping) {
    throw new Error('Customer not synced to QuickBooks. Please sync customers first.');
  }

  // Check if invoice already synced
  const { data: invoiceMapping } = await supabase
    .from('integration_quickbooks_invoices')
    .select('*')
    .eq('connection_id', connection.id)
    .eq('invoice_id', invoiceId)
    .single();

  const qbInvoice: QuickBooksInvoice = {
    CustomerRef: { value: customerMapping.external_id },
    Line: invoice.invoice_items.map((item: any) => ({
      Amount: item.total,
      DetailType: 'SalesItemLineDetail',
      SalesItemLineDetail: {
        ItemRef: { value: '1' }, // Default service item - you'd map this properly
        Qty: item.quantity,
        UnitPrice: item.unit_price,
      },
      Description: item.description,
    })),
    TxnDate: new Date(invoice.invoice_date).toISOString().split('T')[0],
    DueDate: invoice.due_date
      ? new Date(invoice.due_date).toISOString().split('T')[0]
      : undefined,
  };

  let qbResponse;

  if (invoiceMapping) {
    // Update existing invoice
    qbInvoice.Id = invoiceMapping.qb_invoice_id;
    qbInvoice.SyncToken = invoiceMapping.qb_sync_token || undefined;
    qbResponse = await client.update('invoice', qbInvoice);
  } else {
    // Create new invoice
    qbResponse = await client.create('invoice', qbInvoice);
  }

  const qbData = qbResponse.Invoice;

  // Store invoice mapping
  await supabase.from('integration_quickbooks_invoices').upsert({
    connection_id: connection.id,
    invoice_id: invoiceId,
    qb_invoice_id: qbData.Id,
    qb_doc_number: qbData.DocNumber,
    qb_sync_token: qbData.SyncToken,
    sync_status: 'synced',
    last_synced_at: new Date().toISOString(),
  });
}

// =====================================================
// PAYMENT SYNC
// =====================================================

export async function syncPaymentToQuickBooks(
  paymentId: string,
  companyId: string
): Promise<void> {
  const supabase = await createClient();
  const connection = await getConnection(companyId);
  const client = await getQBClient(companyId);

  // Get payment
  const { data: payment } = await supabase
    .from('payments')
    .select('*, invoices(*)')
    .eq('id', paymentId)
    .single();

  if (!payment) {
    throw new Error('Payment not found');
  }

  // Get invoice mapping
  const { data: invoiceMapping } = await supabase
    .from('integration_quickbooks_invoices')
    .select('*')
    .eq('connection_id', connection.id)
    .eq('invoice_id', payment.invoice_id)
    .single();

  if (!invoiceMapping) {
    throw new Error('Invoice not synced to QuickBooks');
  }

  // Get customer mapping
  const { data: customerMapping } = await supabase
    .from('integration_mappings')
    .select('*')
    .eq('connection_id', connection.id)
    .eq('entity_type', 'customer')
    .eq('internal_id', payment.invoices.customer_id)
    .single();

  if (!customerMapping) {
    throw new Error('Customer not synced to QuickBooks');
  }

  const qbPayment = {
    CustomerRef: { value: customerMapping.external_id },
    TotalAmt: payment.amount,
    TxnDate: new Date(payment.payment_date).toISOString().split('T')[0],
    Line: [
      {
        Amount: payment.amount,
        LinkedTxn: [
          {
            TxnId: invoiceMapping.qb_invoice_id,
            TxnType: 'Invoice',
          },
        ],
      },
    ],
  };

  await client.create('payment', qbPayment);

  // Update payment with QB reference
  await supabase
    .from('payments')
    .update({
      metadata: {
        ...payment.metadata,
        quickbooks_synced: true,
        quickbooks_synced_at: new Date().toISOString(),
      },
    })
    .eq('id', paymentId);
}

// =====================================================
// BIDIRECTIONAL SYNC
// =====================================================

export async function performBidirectionalSync(
  companyId: string
): Promise<SyncResult> {
  // Sync customers both ways
  await syncCustomersFromQuickBooks(companyId);
  await syncCustomersToQuickBooks(companyId);

  // Sync invoices to QuickBooks
  const supabase = await createClient();
  const { data: invoices } = await supabase
    .from('invoices')
    .select('id')
    .eq('company_id', companyId)
    .eq('status', 'sent');

  if (invoices) {
    for (const invoice of invoices) {
      try {
        await syncInvoiceToQuickBooks(invoice.id, companyId);
      } catch (error) {
        logger.error({ error: error.message || error, stack: error.stack }, 'Error syncing invoice ${invoice.id}');
      }
    }
  }

  return {
    success: true,
    records_processed: 0,
    records_succeeded: 0,
    records_failed: 0,
    records_skipped: 0,
  };
}
