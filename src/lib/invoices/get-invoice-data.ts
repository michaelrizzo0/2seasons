/**
 * Invoice Data Fetcher
 * Fetches complete invoice data with all relationships for PDF generation
 */

import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';
import type { InvoiceData } from '@/lib/pdf/invoice-generator';

export interface FetchInvoiceOptions {
  includeAddress?: boolean;
  includePayments?: boolean;
  includeActivity?: boolean;
}

/**
 * Fetch complete invoice data for PDF generation
 * @param invoiceId - The UUID of the invoice
 * @param options - Optional configuration for what data to include
 * @returns Complete invoice data or null if not found
 */
export async function getInvoiceData(
  invoiceId: string,
  options: FetchInvoiceOptions = {}
): Promise<InvoiceData | null> {
  const {
    includeAddress = true,
    includePayments = false,
    includeActivity = false,
  } = options;

  try {
    const supabase = getSupabaseAdmin();

    // Build the query with all necessary relationships
    let query = supabase
      .from('invoices')
      .select(`
        id,
        invoice_number,
        invoice_date,
        issue_date,
        due_date,
        subtotal,
        tax,
        discount_amount,
        discount_percentage,
        total,
        amount_paid,
        status,
        terms,
        notes,
        customer:customers!customer_id (
          id,
          first_name,
          last_name,
          email,
          phone
        ),
        items:invoice_items (
          id,
          description,
          quantity,
          unit_price,
          tax_rate,
          tax_amount,
          total,
          item_type
        )
      `)
      .eq('id', invoiceId)
      .single();

    const { data: invoiceData, error: invoiceError } = await query;

    if (invoiceError || !invoiceData) {
      logger.error({ data: invoiceError }, 'Error fetching invoice');
      return null;
    }

    // Fetch customer's primary address if requested
    let addressData = null;
    if (includeAddress && invoiceData.customer) {
      const { data: addresses } = await supabase
        .from('addresses')
        .select('*')
        .eq('customer_id', invoiceData.customer.id)
        .eq('is_primary', true)
        .limit(1)
        .single();

      addressData = addresses;
    }

    // Transform the data to match InvoiceData interface
    const transformedData: InvoiceData = {
      invoice: {
        id: invoiceData.id,
        invoice_number: invoiceData.invoice_number,
        invoice_date: invoiceData.invoice_date,
        issue_date: invoiceData.issue_date || invoiceData.invoice_date,
        due_date: invoiceData.due_date,
        subtotal: Number(invoiceData.subtotal),
        tax: Number(invoiceData.tax),
        discount_amount: Number(invoiceData.discount_amount || 0),
        total: Number(invoiceData.total),
        amount_paid: Number(invoiceData.amount_paid || 0),
        status: invoiceData.status as 'unpaid' | 'partial' | 'paid' | 'overdue' | 'void',
        terms: invoiceData.terms || 'Net 30',
        notes: invoiceData.notes,
      },
      customer: {
        first_name: invoiceData.customer.first_name,
        last_name: invoiceData.customer.last_name,
        email: invoiceData.customer.email,
        phone: invoiceData.customer.phone,
      },
      address: addressData ? {
        address_line1: addressData.address_line1,
        address_line2: addressData.address_line2,
        city: addressData.city,
        state: addressData.state,
        zip: addressData.zip,
      } : undefined,
      items: (invoiceData.items || []).map((item: any) => ({
        id: item.id,
        description: item.description,
        quantity: Number(item.quantity),
        unit_price: Number(item.unit_price),
        tax_amount: Number(item.tax_amount || 0),
        total: Number(item.total),
      })),
    };

    return transformedData;
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in getInvoiceData');
    return null;
  }
}

/**
 * Validate if a user has access to an invoice
 * @param invoiceId - The UUID of the invoice
 * @param userId - The UUID of the user (customer or employee)
 * @param userType - Type of user: 'customer' or 'employee'
 * @returns true if user has access, false otherwise
 */
export async function validateInvoiceAccess(
  invoiceId: string,
  userId: string,
  userType: 'customer' | 'employee'
): Promise<boolean> {
  try {
    const supabase = getSupabaseAdmin();

    if (userType === 'customer') {
      // Customer can only access their own invoices
      const { data, error } = await supabase
        .from('invoices')
        .select('customer_id')
        .eq('id', invoiceId)
        .eq('customer_id', userId)
        .single();

      return !error && data !== null;
    } else {
      // Employee with financial access can view all invoices
      // This is checked at the API route level via session.permissions
      return true;
    }
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error validating invoice access');
    return false;
  }
}

/**
 * Get customer's invoices summary
 * @param customerId - The UUID of the customer
 * @returns Array of invoice summaries
 */
export async function getCustomerInvoices(customerId: string) {
  try {
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from('invoices')
      .select(`
        id,
        invoice_number,
        invoice_date,
        due_date,
        total,
        amount_paid,
        status,
        terms
      `)
      .eq('customer_id', customerId)
      .order('invoice_date', { ascending: false });

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching customer invoices');
      return [];
    }

    return data || [];
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in getCustomerInvoices');
    return [];
  }
}
