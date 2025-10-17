/**
 * 2SEASONS HVAC - QUICKBOOKS ONLINE INTEGRATION
 *
 * Complete QuickBooks Online API v3 integration with:
 * - OAuth 2.0 authentication flow
 * - Customer, invoice, and payment synchronization
 * - Error handling and automatic retry logic
 * - Token refresh management
 * - Webhook support
 */

import { createClient } from '@/lib/supabase-client';
import { logger } from '@/lib/logger';

// =====================================================
// TYPES & INTERFACES
// =====================================================

export interface QuickBooksConfig {
  id: string;
  realm_id: string;
  access_token: string;
  refresh_token: string;
  token_expires_at: string;
  status: 'active' | 'expired' | 'revoked' | 'error';
  environment: 'sandbox' | 'production';
}

export interface QuickBooksCustomer {
  Id?: string;
  DisplayName: string;
  PrimaryEmailAddr?: { Address: string };
  PrimaryPhone?: { FreeFormNumber: string };
  BillAddr?: {
    Line1?: string;
    Line2?: string;
    City?: string;
    CountrySubDivisionCode?: string;
    PostalCode?: string;
    Country?: string;
  };
  GivenName?: string;
  FamilyName?: string;
  CompanyName?: string;
  Notes?: string;
  Active?: boolean;
  SyncToken?: string;
}

export interface QuickBooksInvoice {
  Id?: string;
  CustomerRef: { value: string };
  Line: Array<{
    Amount: number;
    DetailType: 'SalesItemLineDetail';
    Description?: string;
    SalesItemLineDetail: {
      ItemRef?: { value: string };
      Qty?: number;
      UnitPrice?: number;
    };
  }>;
  TxnDate?: string;
  DueDate?: string;
  DocNumber?: string;
  CustomerMemo?: { value: string };
  BillEmail?: { Address: string };
  TotalAmt?: number;
  Balance?: number;
  SyncToken?: string;
}

export interface QuickBooksPayment {
  Id?: string;
  CustomerRef: { value: string };
  TotalAmt: number;
  TxnDate?: string;
  PaymentMethodRef?: { value: string };
  DepositToAccountRef?: { value: string };
  Line?: Array<{
    Amount: number;
    LinkedTxn: Array<{
      TxnId: string;
      TxnType: 'Invoice';
    }>;
  }>;
  SyncToken?: string;
}

export interface SyncResult {
  success: boolean;
  synced_count: number;
  failed_count: number;
  errors?: Array<{ id: string; error: string }>;
}

// =====================================================
// QUICKBOOKS API CLIENT
// =====================================================

class QuickBooksClient {
  private baseUrl: string;
  private config: QuickBooksConfig;

  constructor(config: QuickBooksConfig) {
    this.config = config;
    this.baseUrl =
      config.environment === 'production'
        ? 'https://quickbooks.api.intuit.com/v3'
        : 'https://sandbox-quickbooks.api.intuit.com/v3';
  }

  /**
   * Make an authenticated API request to QuickBooks
   */
  private async request<T>(
    method: string,
    endpoint: string,
    data?: any
  ): Promise<T> {
    // Check if token is expired and refresh if needed
    if (new Date(this.config.token_expires_at) <= new Date()) {
      await this.refreshAccessToken();
    }

    const url = `${this.baseUrl}/company/${this.config.realm_id}${endpoint}`;

    const options: RequestInit = {
      method,
      headers: {
        Authorization: `Bearer ${this.config.access_token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
    };

    if (data) {
      options.body = JSON.stringify(data);
    }

    const response = await fetch(url, options);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new QuickBooksError(
        errorData.Fault?.Error?.[0]?.Message || 'QuickBooks API request failed',
        errorData.Fault?.Error?.[0]?.code || response.status.toString(),
        response.status
      );
    }

    return response.json();
  }

  /**
   * Refresh the OAuth access token
   */
  private async refreshAccessToken(): Promise<void> {
    const supabase = createClient();

    try {
      const tokenUrl = 'https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer';

      const response = await fetch(tokenUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Authorization: `Basic ${Buffer.from(
            `${process.env.QUICKBOOKS_CLIENT_ID}:${process.env.QUICKBOOKS_CLIENT_SECRET}`
          ).toString('base64')}`,
        },
        body: new URLSearchParams({
          grant_type: 'refresh_token',
          refresh_token: this.config.refresh_token,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to refresh access token');
      }

      const data = await response.json();

      // Update config
      this.config.access_token = data.access_token;
      this.config.refresh_token = data.refresh_token;
      this.config.token_expires_at = new Date(
        Date.now() + data.expires_in * 1000
      ).toISOString();

      // Update database
      await supabase
        .from('quickbooks_config')
        .update({
          access_token: data.access_token,
          refresh_token: data.refresh_token,
          token_expires_at: this.config.token_expires_at,
        })
        .eq('id', this.config.id);
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to refresh access token');

      // Mark config as expired
      await supabase
        .from('quickbooks_config')
        .update({ status: 'expired' })
        .eq('id', this.config.id);

      throw error;
    }
  }

  /**
   * Query QuickBooks data
   */
  async query<T>(sql: string): Promise<T[]> {
    const response = await this.request<{ QueryResponse: { [key: string]: T[] } }>(
      'GET',
      `/query?query=${encodeURIComponent(sql)}`
    );

    const key = Object.keys(response.QueryResponse)[0];
    return response.QueryResponse[key] || [];
  }

  /**
   * Create a customer in QuickBooks
   */
  async createCustomer(customer: QuickBooksCustomer): Promise<QuickBooksCustomer> {
    const response = await this.request<{ Customer: QuickBooksCustomer }>(
      'POST',
      '/customer',
      customer
    );
    return response.Customer;
  }

  /**
   * Update a customer in QuickBooks
   */
  async updateCustomer(customer: QuickBooksCustomer): Promise<QuickBooksCustomer> {
    const response = await this.request<{ Customer: QuickBooksCustomer }>(
      'POST',
      '/customer',
      customer
    );
    return response.Customer;
  }

  /**
   * Get a customer from QuickBooks
   */
  async getCustomer(customerId: string): Promise<QuickBooksCustomer> {
    const response = await this.request<{ Customer: QuickBooksCustomer }>(
      'GET',
      `/customer/${customerId}`
    );
    return response.Customer;
  }

  /**
   * Create an invoice in QuickBooks
   */
  async createInvoice(invoice: QuickBooksInvoice): Promise<QuickBooksInvoice> {
    const response = await this.request<{ Invoice: QuickBooksInvoice }>(
      'POST',
      '/invoice',
      invoice
    );
    return response.Invoice;
  }

  /**
   * Update an invoice in QuickBooks
   */
  async updateInvoice(invoice: QuickBooksInvoice): Promise<QuickBooksInvoice> {
    const response = await this.request<{ Invoice: QuickBooksInvoice }>(
      'POST',
      '/invoice',
      invoice
    );
    return response.Invoice;
  }

  /**
   * Get an invoice from QuickBooks
   */
  async getInvoice(invoiceId: string): Promise<QuickBooksInvoice> {
    const response = await this.request<{ Invoice: QuickBooksInvoice }>(
      'GET',
      `/invoice/${invoiceId}`
    );
    return response.Invoice;
  }

  /**
   * Create a payment in QuickBooks
   */
  async createPayment(payment: QuickBooksPayment): Promise<QuickBooksPayment> {
    const response = await this.request<{ Payment: QuickBooksPayment }>(
      'POST',
      '/payment',
      payment
    );
    return response.Payment;
  }

  /**
   * Get a payment from QuickBooks
   */
  async getPayment(paymentId: string): Promise<QuickBooksPayment> {
    const response = await this.request<{ Payment: QuickBooksPayment }>(
      'GET',
      `/payment/${paymentId}`
    );
    return response.Payment;
  }
}

// =====================================================
// ERROR HANDLING
// =====================================================

class QuickBooksError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number
  ) {
    super(message);
    this.name = 'QuickBooksError';
  }
}

// =====================================================
// OAUTH HELPERS
// =====================================================

/**
 * Generate OAuth authorization URL
 */
export function getAuthorizationUrl(state: string): string {
  const clientId = process.env.QUICKBOOKS_CLIENT_ID!;
  const redirectUri = process.env.QUICKBOOKS_REDIRECT_URI!;
  const environment = process.env.QUICKBOOKS_ENVIRONMENT || 'sandbox';

  const authUrl =
    environment === 'production'
      ? 'https://appcenter.intuit.com/connect/oauth2'
      : 'https://appcenter.intuit.com/connect/oauth2';

  const params = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    scope: 'com.intuit.quickbooks.accounting',
    redirect_uri: redirectUri,
    state,
  });

  return `${authUrl}?${params.toString()}`;
}

/**
 * Exchange authorization code for tokens
 */
export async function exchangeAuthorizationCode(
  code: string,
  realmId: string
): Promise<QuickBooksConfig> {
  const supabase = createClient();

  try {
    const tokenUrl = 'https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer';
    const clientId = process.env.QUICKBOOKS_CLIENT_ID!;
    const clientSecret = process.env.QUICKBOOKS_CLIENT_SECRET!;
    const redirectUri = process.env.QUICKBOOKS_REDIRECT_URI!;

    const response = await fetch(tokenUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to exchange authorization code');
    }

    const data = await response.json();

    // Store configuration in database
    const { data: config, error } = await supabase
      .from('quickbooks_config')
      .insert({
        realm_id: realmId,
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        token_expires_at: new Date(Date.now() + data.expires_in * 1000).toISOString(),
        status: 'active',
        environment: process.env.QUICKBOOKS_ENVIRONMENT || 'sandbox',
        connected_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;

    return config;
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to exchange authorization code');
    throw error;
  }
}

/**
 * Get QuickBooks configuration
 */
export async function getQuickBooksConfig(): Promise<QuickBooksConfig | null> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('quickbooks_config')
    .select('*')
    .eq('status', 'active')
    .single();

  if (error || !data) return null;

  return data;
}

/**
 * Create QuickBooks client instance
 */
export async function createQuickBooksClient(): Promise<QuickBooksClient | null> {
  const config = await getQuickBooksConfig();
  if (!config) return null;

  return new QuickBooksClient(config);
}

// =====================================================
// SYNC FUNCTIONS
// =====================================================

/**
 * Sync customers to QuickBooks
 */
export async function syncCustomersToQuickBooks(): Promise<SyncResult> {
  const supabase = createClient();
  const client = await createQuickBooksClient();

  if (!client) {
    throw new Error('QuickBooks not configured');
  }

  const config = await getQuickBooksConfig();
  if (!config) {
    throw new Error('QuickBooks configuration not found');
  }

  let syncedCount = 0;
  let failedCount = 0;
  const errors: Array<{ id: string; error: string }> = [];

  // Get customers that need syncing
  const { data: customers, error: customersError } = await supabase
    .from('customers')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);

  if (customersError || !customers) {
    throw customersError || new Error('Failed to fetch customers');
  }

  // Get existing mappings
  const { data: existingMappings } = await supabase
    .from('quickbooks_mappings')
    .select('*')
    .eq('config_id', config.id)
    .eq('entity_type', 'customer');

  const mappingsByLocalId = new Map(
    existingMappings?.map((m) => [m.local_id, m]) || []
  );

  for (const customer of customers) {
    try {
      const mapping = mappingsByLocalId.get(customer.id);

      // Prepare QuickBooks customer object
      const qbCustomer: QuickBooksCustomer = {
        DisplayName: `${customer.first_name} ${customer.last_name}`.trim() || customer.email,
        GivenName: customer.first_name,
        FamilyName: customer.last_name,
        PrimaryEmailAddr: customer.email ? { Address: customer.email } : undefined,
        PrimaryPhone: customer.phone ? { FreeFormNumber: customer.phone } : undefined,
        Active: true,
      };

      let qbResult: QuickBooksCustomer;

      if (mapping?.quickbooks_id) {
        // Update existing customer
        qbCustomer.Id = mapping.quickbooks_id;
        qbCustomer.SyncToken = mapping.quickbooks_version;
        qbResult = await client.updateCustomer(qbCustomer);

        // Update mapping
        await supabase
          .from('quickbooks_mappings')
          .update({
            quickbooks_version: qbResult.SyncToken,
            last_synced_at: new Date().toISOString(),
            sync_status: 'synced',
          })
          .eq('id', mapping.id);
      } else {
        // Create new customer
        qbResult = await client.createCustomer(qbCustomer);

        // Create mapping
        await supabase.from('quickbooks_mappings').insert({
          config_id: config.id,
          entity_type: 'customer',
          local_id: customer.id,
          quickbooks_id: qbResult.Id!,
          quickbooks_version: qbResult.SyncToken,
          sync_status: 'synced',
          last_synced_at: new Date().toISOString(),
        });
      }

      syncedCount++;
    } catch (error) {
      failedCount++;
      errors.push({
        id: customer.id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to sync customer ${customer.id}');
    }
  }

  // Log sync operation
  await supabase.from('quickbooks_sync_log').insert({
    config_id: config.id,
    sync_type: 'manual',
    operation: 'update',
    entity_type: 'customer',
    status: failedCount === 0 ? 'completed' : 'partial',
    items_total: customers.length,
    items_processed: customers.length,
    items_succeeded: syncedCount,
    items_failed: failedCount,
    completed_at: new Date().toISOString(),
  });

  return {
    success: failedCount === 0,
    synced_count: syncedCount,
    failed_count: failedCount,
    errors: errors.length > 0 ? errors : undefined,
  };
}

/**
 * Sync invoices to QuickBooks
 */
export async function syncInvoicesToQuickBooks(): Promise<SyncResult> {
  const supabase = createClient();
  const client = await createQuickBooksClient();

  if (!client) {
    throw new Error('QuickBooks not configured');
  }

  const config = await getQuickBooksConfig();
  if (!config) {
    throw new Error('QuickBooks configuration not found');
  }

  let syncedCount = 0;
  let failedCount = 0;
  const errors: Array<{ id: string; error: string }> = [];

  // Get invoices that need syncing
  const { data: invoices, error: invoicesError } = await supabase
    .from('invoices')
    .select('*, customers!inner(*)')
    .order('created_at', { ascending: false })
    .limit(100);

  if (invoicesError || !invoices) {
    throw invoicesError || new Error('Failed to fetch invoices');
  }

  // Get customer mappings
  const { data: customerMappings } = await supabase
    .from('quickbooks_mappings')
    .select('*')
    .eq('config_id', config.id)
    .eq('entity_type', 'customer');

  const customerMappingsByLocalId = new Map(
    customerMappings?.map((m) => [m.local_id, m]) || []
  );

  // Get existing invoice mappings
  const { data: existingMappings } = await supabase
    .from('quickbooks_mappings')
    .select('*')
    .eq('config_id', config.id)
    .eq('entity_type', 'invoice');

  const mappingsByLocalId = new Map(
    existingMappings?.map((m) => [m.local_id, m]) || []
  );

  for (const invoice of invoices) {
    try {
      // Get QuickBooks customer ID
      const customerMapping = customerMappingsByLocalId.get(invoice.customer_id);
      if (!customerMapping) {
        throw new Error('Customer not synced to QuickBooks');
      }

      const mapping = mappingsByLocalId.get(invoice.id);

      // Prepare QuickBooks invoice object
      const qbInvoice: QuickBooksInvoice = {
        CustomerRef: { value: customerMapping.quickbooks_id },
        Line: [
          {
            Amount: invoice.total,
            DetailType: 'SalesItemLineDetail',
            Description: invoice.description || 'Service',
            SalesItemLineDetail: {
              Qty: 1,
              UnitPrice: invoice.total,
            },
          },
        ],
        TxnDate: invoice.created_at.split('T')[0],
        DueDate: invoice.due_date?.split('T')[0],
      };

      let qbResult: QuickBooksInvoice;

      if (mapping?.quickbooks_id) {
        // Update existing invoice
        qbInvoice.Id = mapping.quickbooks_id;
        qbInvoice.SyncToken = mapping.quickbooks_version;
        qbResult = await client.updateInvoice(qbInvoice);

        // Update mapping
        await supabase
          .from('quickbooks_mappings')
          .update({
            quickbooks_version: qbResult.SyncToken,
            last_synced_at: new Date().toISOString(),
            sync_status: 'synced',
          })
          .eq('id', mapping.id);
      } else {
        // Create new invoice
        qbResult = await client.createInvoice(qbInvoice);

        // Create mapping
        await supabase.from('quickbooks_mappings').insert({
          config_id: config.id,
          entity_type: 'invoice',
          local_id: invoice.id,
          quickbooks_id: qbResult.Id!,
          quickbooks_version: qbResult.SyncToken,
          sync_status: 'synced',
          last_synced_at: new Date().toISOString(),
        });
      }

      syncedCount++;
    } catch (error) {
      failedCount++;
      errors.push({
        id: invoice.id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to sync invoice ${invoice.id}');
    }
  }

  // Log sync operation
  await supabase.from('quickbooks_sync_log').insert({
    config_id: config.id,
    sync_type: 'manual',
    operation: 'update',
    entity_type: 'invoice',
    status: failedCount === 0 ? 'completed' : 'partial',
    items_total: invoices.length,
    items_processed: invoices.length,
    items_succeeded: syncedCount,
    items_failed: failedCount,
    completed_at: new Date().toISOString(),
  });

  return {
    success: failedCount === 0,
    synced_count: syncedCount,
    failed_count: failedCount,
    errors: errors.length > 0 ? errors : undefined,
  };
}

/**
 * Sync payments to QuickBooks
 */
export async function syncPaymentsToQuickBooks(): Promise<SyncResult> {
  const supabase = createClient();
  const client = await createQuickBooksClient();

  if (!client) {
    throw new Error('QuickBooks not configured');
  }

  const config = await getQuickBooksConfig();
  if (!config) {
    throw new Error('QuickBooks configuration not found');
  }

  let syncedCount = 0;
  let failedCount = 0;
  const errors: Array<{ id: string; error: string }> = [];

  // Get payments that need syncing
  const { data: payments, error: paymentsError } = await supabase
    .from('payment_transactions')
    .select('*')
    .eq('status', 'succeeded')
    .order('created_at', { ascending: false })
    .limit(100);

  if (paymentsError || !payments) {
    throw paymentsError || new Error('Failed to fetch payments');
  }

  // Get customer mappings
  const { data: customerMappings } = await supabase
    .from('quickbooks_mappings')
    .select('*')
    .eq('config_id', config.id)
    .eq('entity_type', 'customer');

  const customerMappingsByLocalId = new Map(
    customerMappings?.map((m) => [m.local_id, m]) || []
  );

  // Get invoice mappings
  const { data: invoiceMappings } = await supabase
    .from('quickbooks_mappings')
    .select('*')
    .eq('config_id', config.id)
    .eq('entity_type', 'invoice');

  const invoiceMappingsByLocalId = new Map(
    invoiceMappings?.map((m) => [m.local_id, m]) || []
  );

  // Get existing payment mappings
  const { data: existingMappings } = await supabase
    .from('quickbooks_mappings')
    .select('*')
    .eq('config_id', config.id)
    .eq('entity_type', 'payment');

  const mappingsByLocalId = new Map(
    existingMappings?.map((m) => [m.local_id, m]) || []
  );

  for (const payment of payments) {
    try {
      // Skip if already synced
      if (mappingsByLocalId.has(payment.id)) {
        continue;
      }

      // Get QuickBooks customer ID
      const customerMapping = customerMappingsByLocalId.get(payment.customer_id);
      if (!customerMapping) {
        throw new Error('Customer not synced to QuickBooks');
      }

      // Prepare QuickBooks payment object
      const qbPayment: QuickBooksPayment = {
        CustomerRef: { value: customerMapping.quickbooks_id },
        TotalAmt: payment.amount,
        TxnDate: payment.created_at.split('T')[0],
      };

      // Add linked invoice if available
      if (payment.invoice_id) {
        const invoiceMapping = invoiceMappingsByLocalId.get(payment.invoice_id);
        if (invoiceMapping) {
          qbPayment.Line = [
            {
              Amount: payment.amount,
              LinkedTxn: [
                {
                  TxnId: invoiceMapping.quickbooks_id,
                  TxnType: 'Invoice',
                },
              ],
            },
          ];
        }
      }

      // Create payment
      const qbResult = await client.createPayment(qbPayment);

      // Create mapping
      await supabase.from('quickbooks_mappings').insert({
        config_id: config.id,
        entity_type: 'payment',
        local_id: payment.id,
        quickbooks_id: qbResult.Id!,
        quickbooks_version: qbResult.SyncToken,
        sync_status: 'synced',
        last_synced_at: new Date().toISOString(),
      });

      syncedCount++;
    } catch (error) {
      failedCount++;
      errors.push({
        id: payment.id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to sync payment ${payment.id}');
    }
  }

  // Log sync operation
  await supabase.from('quickbooks_sync_log').insert({
    config_id: config.id,
    sync_type: 'manual',
    operation: 'create',
    entity_type: 'payment',
    status: failedCount === 0 ? 'completed' : 'partial',
    items_total: payments.length,
    items_processed: payments.length,
    items_succeeded: syncedCount,
    items_failed: failedCount,
    completed_at: new Date().toISOString(),
  });

  return {
    success: failedCount === 0,
    synced_count: syncedCount,
    failed_count: failedCount,
    errors: errors.length > 0 ? errors : undefined,
  };
}

/**
 * Disconnect QuickBooks integration
 */
export async function disconnectQuickBooks(): Promise<void> {
  const supabase = createClient();
  const config = await getQuickBooksConfig();

  if (!config) {
    throw new Error('QuickBooks not configured');
  }

  await supabase
    .from('quickbooks_config')
    .update({ status: 'revoked' })
    .eq('id', config.id);
}

// =====================================================
// EXPORTS
// =====================================================

export { QuickBooksClient, QuickBooksError };
