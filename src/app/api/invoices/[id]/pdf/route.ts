/**
 * Invoice PDF Generation API
 * GET /api/invoices/[id]/pdf
 *
 * Generates and returns a professional PDF for an invoice with:
 * - Company branding and logo
 * - Line items table with descriptions, quantities, rates, amounts
 * - Subtotal, tax, discounts, total
 * - Payment history section
 * - Terms and conditions
 * - Due date and payment instructions
 * - QR code for online payment link
 * - Watermarks for PAID/PAST DUE status
 *
 * Query Parameters:
 * - download: boolean - Force download vs inline display (default: false)
 * - includePaymentHistory: boolean - Include payment history table (default: true)
 * - includeQRCode: boolean - Include QR code for payment (default: true)
 */

import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getInvoiceData } from '@/lib/invoices/get-invoice-data';
import { generateInvoicePDF, type PaymentHistoryItem } from '@/lib/pdf-generator';
import { logger } from '@/lib/logger';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    // Get query parameters
    const searchParams = request.nextUrl.searchParams;
    const download = searchParams.get('download') === 'true';
    const includePaymentHistory = searchParams.get('includePaymentHistory') !== 'false';
    const includeQRCode = searchParams.get('includeQRCode') !== 'false';

    const { id } = await context.params;

    // Authenticate user (can be customer or employee)
    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }

    // Fetch complete invoice data
    const invoiceData = await getInvoiceData(id, {
      includeAddress: true,
      includePayments: includePaymentHistory,
      includeActivity: false,
    });

    if (!invoiceData) {
      return NextResponse.json(
        { error: 'Invoice not found' },
        { status: 404 }
      );
    }

    // Authorization check
    // Customers can only view their own invoices
    // Employees with financial dashboard access can view all invoices
    const isEmployee = 'employee' in session;
    const isCustomer = 'customer' in session;

    if (isCustomer) {
      // Verify customer owns this invoice
      const { getSupabaseAdmin } = await import('@/lib/supabase-admin');
      const supabase = getSupabaseAdmin();
      const { data: invoice } = await supabase
        .from('invoices')
        .select('customer_id')
        .eq('id', id)
        .single();

      if (!invoice || invoice.customer_id !== session.customer.id) {
        return NextResponse.json(
          { error: 'Unauthorized - You can only view your own invoices' },
          { status: 403 }
        );
      }
    } else if (isEmployee) {
      // Check employee permissions
      if (
        !session.permissions?.financial_dashboard_access ||
        session.permissions.financial_dashboard_access === 'none'
      ) {
        return NextResponse.json(
          { error: 'Insufficient permissions to view invoices' },
          { status: 403 }
        );
      }
    } else {
      return NextResponse.json(
        { error: 'Invalid session type' },
        { status: 403 }
      );
    }

    // Fetch payment history if requested
    let paymentHistory: PaymentHistoryItem[] | undefined;
    if (includePaymentHistory) {
      const { getSupabaseAdmin } = await import('@/lib/supabase-admin');
      const supabase = getSupabaseAdmin();

      const { data: payments } = await supabase
        .from('invoice_payments')
        .select(`
          id,
          amount,
          applied_at,
          payment:payments!payment_id (
            payment_method,
            payment_date,
            reference_number
          )
        `)
        .eq('invoice_id', id)
        .order('applied_at', { ascending: false });

      if (payments) {
        paymentHistory = payments.map((p: any) => ({
          id: p.id,
          payment_date: p.payment?.payment_date || p.applied_at,
          amount: Number(p.amount),
          payment_method: p.payment?.payment_method || 'Unknown',
          reference: p.payment?.reference_number,
        }));
      }
    }

    // Generate PDF
    const pdfBlob = (await generateInvoicePDF(invoiceData, paymentHistory, {
      format: 'blob',
      includePaymentHistory,
      includeQRCode,
      addWatermark: true,
    })) as Blob;

    // Convert Blob to Buffer for Next.js Response
    const arrayBuffer = await pdfBlob.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Log the PDF generation activity
    if (isEmployee) {
      const { getSupabaseAdmin } = await import('@/lib/supabase-admin');
      const supabase = getSupabaseAdmin();

      await supabase.from('invoice_activity').insert({
        invoice_id: id,
        employee_id: session.employee.id,
        action: 'viewed',
        notes: 'Downloaded PDF',
      });
    }

    // Return PDF with appropriate headers
    const contentDisposition = download
      ? `attachment; filename="invoice-${invoiceData.invoice.invoice_number}.pdf"`
      : `inline; filename="invoice-${invoiceData.invoice.invoice_number}.pdf"`;

    return new NextResponse(buffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': contentDisposition,
        'Content-Length': buffer.length.toString(),
        'Cache-Control': 'private, no-cache, no-store, must-revalidate',
        'Expires': '0',
        'Pragma': 'no-cache',
      },
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'PDF generation error');
    return NextResponse.json(
      {
        error: 'Failed to generate PDF',
        details: error.message,
      },
      { status: 500 }
    );
  }
}

/**
 * OPTIONS handler for CORS
 */
export async function OPTIONS() {
  return new NextResponse(null, {
    headers: {
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
