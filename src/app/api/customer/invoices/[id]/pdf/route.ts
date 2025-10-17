/**
 * Customer Invoice PDF Generation API
 * GET /api/customer/invoices/[id]/pdf
 *
 * Generates and downloads a PDF for an invoice
 * Requires customer authentication and validates ownership
 */

import { NextRequest, NextResponse } from 'next/server';
import { renderToStream } from '@react-pdf/renderer';
import { getInvoiceData, validateInvoiceAccess } from '@/lib/invoices/get-invoice-data';
import { InvoicePDF } from '@/lib/pdf/invoice-generator';
import React from 'react';
import { logger } from '@/lib/logger';

/**
 * Get customer session from request headers
 * Uses x-customer-id header for authentication
 */
async function getCustomerSession(request: NextRequest) {
  const customerId = request.headers.get('x-customer-id');

  if (!customerId) {
    return null;
  }

  return { customerId };
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    // Authenticate customer
    const customerSession = await getCustomerSession(request);
    if (!customerSession) {
      return NextResponse.json(
        { error: 'Not authenticated. Please log in to view your invoices.' },
        { status: 401 }
      );
    }

    const { id } = await context.params;

    // Validate that this customer owns this invoice
    const hasAccess = await validateInvoiceAccess(
      id,
      customerSession.customerId,
      'customer'
    );

    if (!hasAccess) {
      return NextResponse.json(
        { error: 'You do not have permission to view this invoice' },
        { status: 403 }
      );
    }

    // Fetch complete invoice data
    const invoiceData = await getInvoiceData(id, {
      includeAddress: true,
      includePayments: false,
      includeActivity: false,
    });

    if (!invoiceData) {
      return NextResponse.json(
        { error: 'Invoice not found' },
        { status: 404 }
      );
    }

    // Log the PDF download activity (customer viewed)
    const { getSupabaseAdmin } = await import('@/lib/supabase-admin');
    const supabase = getSupabaseAdmin();

    await supabase.from('invoice_activity').insert({
      invoice_id: id,
      employee_id: null, // Customer view, no employee
      action: 'viewed',
      notes: 'Customer downloaded PDF',
    });

    // Generate PDF using React-PDF
    const pdfComponent = React.createElement(InvoicePDF, { data: invoiceData });
    const stream = await renderToStream(pdfComponent);

    // Convert ReadableStream to Buffer for Next.js Response
    const chunks: Uint8Array[] = [];
    const reader = stream.getReader();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) chunks.push(value);
    }

    const buffer = Buffer.concat(chunks);

    // Return PDF as downloadable file
    return new NextResponse(buffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="invoice-${invoiceData.invoice.invoice_number}.pdf"`,
        'Content-Length': buffer.length.toString(),
      },
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Customer PDF generation error');
    return NextResponse.json(
      { error: error.message || 'Failed to generate PDF' },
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
    },
  });
}
