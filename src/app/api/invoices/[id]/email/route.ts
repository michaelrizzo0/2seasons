/**
 * Send Invoice Email API
 * POST /api/invoices/[id]/email
 *
 * Sends an invoice via email with PDF attachment
 * Can be accessed by both customers and employees
 */

import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getInvoiceData } from '@/lib/invoices/get-invoice-data';
import { generateInvoicePDFBase64, type PaymentHistoryItem } from '@/lib/pdf-generator';
import { sendEmail } from '@/lib/email/send-email';
import { logger } from '@/lib/logger';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const { includePaymentHistory = true, recipientEmail } = body;

    // Authenticate user
    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }

    // Fetch invoice data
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
          { error: 'Unauthorized' },
          { status: 403 }
        );
      }
    } else if (isEmployee) {
      if (
        !session.permissions?.financial_dashboard_access ||
        session.permissions.financial_dashboard_access === 'none'
      ) {
        return NextResponse.json(
          { error: 'Insufficient permissions' },
          { status: 403 }
        );
      }
    }

    // Fetch payment history if needed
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

    // Generate PDF as base64
    const pdfBase64 = await generateInvoicePDFBase64(invoiceData, paymentHistory);

    // Determine recipient email
    const toEmail = recipientEmail || invoiceData.customer.email;

    if (!toEmail) {
      return NextResponse.json(
        { error: 'No email address available for customer' },
        { status: 400 }
      );
    }

    // Send email with PDF attachment
    const emailSubject = `Invoice #${invoiceData.invoice.invoice_number} from 2 Seasons Heating & Cooling`;
    const emailBody = `
      <h2>Invoice #${invoiceData.invoice.invoice_number}</h2>
      <p>Dear ${invoiceData.customer.first_name} ${invoiceData.customer.last_name},</p>
      <p>Please find attached your invoice for services provided by 2 Seasons Heating & Cooling.</p>

      <h3>Invoice Summary:</h3>
      <ul>
        <li><strong>Invoice Number:</strong> ${invoiceData.invoice.invoice_number}</li>
        <li><strong>Invoice Date:</strong> ${new Date(invoiceData.invoice.invoice_date).toLocaleDateString()}</li>
        <li><strong>Due Date:</strong> ${new Date(invoiceData.invoice.due_date).toLocaleDateString()}</li>
        <li><strong>Total Amount:</strong> $${invoiceData.invoice.total.toFixed(2)}</li>
        <li><strong>Amount Due:</strong> $${(invoiceData.invoice.total - invoiceData.invoice.amount_paid).toFixed(2)}</li>
      </ul>

      ${invoiceData.invoice.status !== 'paid' ? `
        <h3>Payment Options:</h3>
        <p>You can pay your invoice online at: <a href="${process.env.NEXT_PUBLIC_APP_URL}/invoices/${id}/pay">Pay Invoice</a></p>
        <p>Or contact us at (262) 275-5800 to pay by phone.</p>
      ` : ''}

      <p>If you have any questions about this invoice, please don't hesitate to contact us.</p>

      <p>Thank you for your business!</p>
      <p><strong>2 Seasons Heating & Cooling</strong><br/>
      (262) 275-5800<br/>
      2seasonsheating@gmail.com</p>
    `;

    await sendEmail({
      to: toEmail,
      subject: emailSubject,
      html: emailBody,
      attachments: [
        {
          filename: `invoice-${invoiceData.invoice.invoice_number}.pdf`,
          content: pdfBase64,
          encoding: 'base64',
        },
      ],
    });

    // Log the activity
    const { getSupabaseAdmin } = await import('@/lib/supabase-admin');
    const supabase = getSupabaseAdmin();

    await supabase.from('invoice_activity').insert({
      invoice_id: id,
      employee_id: isEmployee ? session.employee.id : null,
      action: 'sent',
      notes: `Invoice emailed to ${toEmail}`,
    });

    // Update sent_at timestamp if not already set
    const { data: existingInvoice } = await supabase
      .from('invoices')
      .select('sent_at')
      .eq('id', id)
      .single();

    if (!existingInvoice?.sent_at) {
      await supabase
        .from('invoices')
        .update({ sent_at: new Date().toISOString() })
        .eq('id', id);
    }

    return NextResponse.json({
      success: true,
      message: 'Invoice email sent successfully',
      recipient: toEmail,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Email sending error');
    return NextResponse.json(
      {
        error: 'Failed to send invoice email',
        details: error.message,
      },
      { status: 500 }
    );
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    headers: {
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}
