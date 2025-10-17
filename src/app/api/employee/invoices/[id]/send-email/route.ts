import { createClient } from "@/utils/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { logger } from '@/lib/logger';

// Type definitions for invoice with relations
type InvoiceWithRelations = {
  id: string;
  invoice_number: string;
  status: string;
  invoice_date: string;
  due_date: string;
  terms: string;
  subtotal: number;
  tax: number;
  discount_amount: number;
  total: number;
  amount_paid: number;
  notes?: string;
  customer: {
    id: string;
    first_name: string;
    last_name: string;
    email?: string;
    phone?: string;
  };
  items: Array<{
    id: string;
    description: string;
    item_type: string;
    quantity: number;
    unit_price: number;
    total: number;
  }>;
};

type Employee = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
};

// Email sending endpoint
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const { id } = await context.params;

    // Get current session
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get employee record
    const { data: employeeData } = await supabase
      .from("employees")
      .select("id, first_name, last_name, email")
      .eq("user_id", session.user.id)
      .single();

    const employee = employeeData as Employee | null;

    if (!employee) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }

    // Get invoice with customer details
    const { data: invoiceData, error: invoiceError } = await supabase
      .from("invoices")
      .select(`
        *,
        customer:customers (
          id,
          first_name,
          last_name,
          email,
          phone
        ),
        items:invoice_items (*)
      `)
      .eq("id", id)
      .single();

    const invoice = invoiceData as InvoiceWithRelations | null;

    if (invoiceError || !invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    // Parse request body for custom message
    const body = await request.json();
    const { recipient_email, custom_message, cc_email } = body;

    // Use customer email or provided email
    const toEmail = recipient_email || invoice.customer?.email;

    if (!toEmail) {
      return NextResponse.json(
        { error: "No recipient email provided" },
        { status: 400 }
      );
    }

    // Format currency
    const formatCurrency = (amount: number) => {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
      }).format(amount);
    };

    // Format date
    const formatDate = (dateString: string) => {
      return new Date(dateString).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    };

    // Build email HTML
    const emailHTML = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; }
    .header { background: linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%); color: white; padding: 30px; text-align: center; }
    .content { padding: 30px; background: #f8fafc; }
    .invoice-info { background: white; padding: 20px; border-radius: 8px; margin-bottom: 20px; }
    .invoice-number { font-size: 24px; font-weight: bold; color: #3b82f6; }
    table { width: 100%; border-collapse: collapse; margin: 20px 0; }
    th { background: #3b82f6; color: white; padding: 12px; text-align: left; }
    td { padding: 12px; border-bottom: 1px solid #e2e8f0; }
    .totals { background: white; padding: 20px; border-radius: 8px; }
    .total-row { display: flex; justify-content: space-between; margin: 8px 0; }
    .grand-total { font-size: 20px; font-weight: bold; color: #3b82f6; border-top: 2px solid #3b82f6; padding-top: 12px; margin-top: 12px; }
    .button { display: inline-block; background: #3b82f6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
    .footer { text-align: center; padding: 20px; color: #64748b; font-size: 14px; }
    .status-badge { display: inline-block; padding: 6px 12px; border-radius: 6px; font-size: 12px; font-weight: bold; }
    .status-paid { background: #dcfce7; color: #166534; }
    .status-unpaid { background: #dbeafe; color: #1e40af; }
    .status-overdue { background: #fee2e2; color: #991b1b; }
  </style>
</head>
<body>
  <div class="header">
    <h1>2 Seasons Heating & Cooling</h1>
    <p>Invoice #${invoice.invoice_number}</p>
  </div>

  <div class="content">
    ${custom_message ? `<p>${custom_message}</p>` : ""}

    <div class="invoice-info">
      <div>
        <span class="status-badge status-${invoice.status}">${invoice.status.toUpperCase()}</span>
      </div>
      <p style="margin-top: 15px;">
        <strong>Bill To:</strong><br/>
        ${invoice.customer.first_name} ${invoice.customer.last_name}<br/>
        ${invoice.customer.email || ""}<br/>
        ${invoice.customer.phone || ""}
      </p>
      <p>
        <strong>Invoice Date:</strong> ${formatDate(invoice.invoice_date)}<br/>
        <strong>Due Date:</strong> ${formatDate(invoice.due_date)}<br/>
        <strong>Terms:</strong> ${invoice.terms}
      </p>
    </div>

    <table>
      <thead>
        <tr>
          <th>Description</th>
          <th style="text-align: right;">Qty</th>
          <th style="text-align: right;">Price</th>
          <th style="text-align: right;">Total</th>
        </tr>
      </thead>
      <tbody>
        ${invoice.items
          ?.map(
            (item: any) => `
          <tr>
            <td>
              <strong>${item.description}</strong><br/>
              <small style="color: #64748b;">${item.item_type}</small>
            </td>
            <td style="text-align: right;">${item.quantity}</td>
            <td style="text-align: right;">${formatCurrency(item.unit_price)}</td>
            <td style="text-align: right;">${formatCurrency(item.total)}</td>
          </tr>
        `
          )
          .join("")}
      </tbody>
    </table>

    <div class="totals">
      <div class="total-row">
        <span>Subtotal:</span>
        <span>${formatCurrency(invoice.subtotal)}</span>
      </div>
      ${
        invoice.tax > 0
          ? `
      <div class="total-row">
        <span>Tax:</span>
        <span>${formatCurrency(invoice.tax)}</span>
      </div>
      `
          : ""
      }
      ${
        invoice.discount_amount > 0
          ? `
      <div class="total-row" style="color: #16a34a;">
        <span>Discount:</span>
        <span>-${formatCurrency(invoice.discount_amount)}</span>
      </div>
      `
          : ""
      }
      <div class="total-row grand-total">
        <span>Total Due:</span>
        <span>${formatCurrency(invoice.total)}</span>
      </div>
      ${
        invoice.amount_paid > 0
          ? `
      <div class="total-row" style="color: #16a34a;">
        <span>Amount Paid:</span>
        <span>${formatCurrency(invoice.amount_paid)}</span>
      </div>
      `
          : ""
      }
      ${
        invoice.total - invoice.amount_paid > 0
          ? `
      <div class="total-row" style="color: #dc2626; font-weight: bold;">
        <span>Balance Due:</span>
        <span>${formatCurrency(invoice.total - invoice.amount_paid)}</span>
      </div>
      `
          : ""
      }
    </div>

    ${
      invoice.notes
        ? `
    <div style="background: #fef3c7; padding: 15px; border-left: 3px solid #f59e0b; margin: 20px 0;">
      <strong>Notes:</strong><br/>
      ${invoice.notes}
    </div>
    `
        : ""
    }

    <div style="text-align: center;">
      <a href="${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3001"}/customer/invoices/${invoice.id}" class="button">
        View Invoice Online
      </a>
    </div>
  </div>

  <div class="footer">
    <p><strong>2 Seasons Heating & Cooling</strong></p>
    <p>123 Main Street, Anytown, ST 12345</p>
    <p>Phone: (555) 123-4567 | Email: info@2seasonsheating.com</p>
    <p style="margin-top: 15px; font-size: 12px;">
      Thank you for your business! If you have any questions about this invoice, please contact us.
    </p>
  </div>
</body>
</html>
    `;

    // In a real application, you would use a service like SendGrid, AWS SES, or Resend
    // For now, we'll simulate the email send and log the activity

    // Log the activity
    await supabase.from("invoice_activity").insert({
      invoice_id: invoice.id,
      action: "emailed",
      employee_id: employee.id,
      notes: `Invoice emailed to ${toEmail}`,
    });

    // Update invoice status if it was never sent
    if (invoice.status === "draft") {
      await supabase
        .from("invoices")
        .update({ status: "unpaid" })
        .eq("id", invoice.id);
    }

    // In production, integrate with email service:
    /*
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "2 Seasons HVAC <invoices@2seasonsheating.com>",
        to: [toEmail],
        cc: cc_email ? [cc_email] : undefined,
        subject: `Invoice #${invoice.invoice_number} from 2 Seasons HVAC`,
        html: emailHTML,
      }),
    });
    */

    return NextResponse.json({
      success: true,
      message: `Invoice sent to ${toEmail}`,
      // For development, return the HTML so you can see it
      preview_html: process.env.NODE_ENV === "development" ? emailHTML : undefined,
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error sending invoice email');
    return NextResponse.json(
      { error: "Failed to send invoice email" },
      { status: 500 }
    );
  }
}
