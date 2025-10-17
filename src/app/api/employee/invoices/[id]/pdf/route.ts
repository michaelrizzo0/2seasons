/**
 * Employee Invoice PDF Generation API
 * GET /api/employee/invoices/[id]/pdf
 *
 * Generates and downloads a PDF for an invoice
 * Requires employee authentication with financial dashboard access
 */

import { NextRequest, NextResponse } from 'next/server';
import { renderToStream } from '@react-pdf/renderer';
import { getSession } from '@/lib/auth';
import { getInvoiceData } from '@/lib/invoices/get-invoice-data';
import { InvoicePDF } from '@/lib/pdf/invoice-generator';
import React from 'react';
import { logger } from '@/lib/logger';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    // Authenticate employee
    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }

    // Check permissions - employees need at least read access to financial dashboard
    if (
      !session.permissions?.financial_dashboard_access ||
      session.permissions.financial_dashboard_access === 'none'
    ) {
      return NextResponse.json(
        { error: 'Insufficient permissions to view invoices' },
        { status: 403 }
      );
    }

    const { id } = await context.params;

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

    // Log the PDF download activity
    const { getSupabaseAdmin } = await import('@/lib/supabase-admin');
    const supabase = getSupabaseAdmin();

    await supabase.from('invoice_activity').insert({
      invoice_id: id,
      employee_id: session.employee.id,
      action: 'viewed',
      notes: 'Downloaded PDF',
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
    logger.error({ error: error.message || error, stack: error.stack }, 'PDF generation error');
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
