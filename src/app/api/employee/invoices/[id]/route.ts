import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { getSession } from "@/lib/auth";
import { logger } from '@/lib/logger';

/**
 * GET /api/employee/invoices/[id]
 * Get a single invoice with all details
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    // Check permissions
    if (!session.permissions?.financial_dashboard_access || session.permissions.financial_dashboard_access === "none") {
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    const supabase = getSupabaseAdmin();
    const { id } = await context.params;

    // Get invoice with all relations
    const { data: invoice, error } = await supabase
      .from("invoices")
      .select(`
        *,
        customer:customers!customer_id (
          id,
          first_name,
          last_name,
          email,
          phone
        ),
        booking:bookings (
          id,
          scheduled_start,
          service_category
        ),
        items:invoice_items (*),
        payments:invoice_payments (
          *,
          payment:payments (
            id,
            payment_method,
            payment_date,
            amount
          )
        ),
        activity:invoice_activity (
          *,
          employee:employees (
            id,
            first_name,
            last_name
          )
        )
      `)
      .eq("id", id)
      .single();

    if (error || !invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    return NextResponse.json({ invoice });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Get invoice error');
    return NextResponse.json(
      { error: error.message || "Failed to fetch invoice" },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/employee/invoices/[id]
 * Update an invoice
 */
export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    // Check permissions
    if (session.permissions?.financial_dashboard_access !== "write" && session.permissions?.financial_dashboard_access !== "admin") {
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    const supabase = getSupabaseAdmin();
    const { id } = await context.params;
    const body = await request.json();

    // Check if invoice exists and is not paid
    const { data: existingInvoiceData } = await supabase
      .from("invoices")
      .select("status")
      .eq("id", id)
      .single();

    const existingInvoice = existingInvoiceData as { status: string } | null;

    if (!existingInvoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    if (existingInvoice.status === "paid") {
      return NextResponse.json(
        { error: "Cannot modify paid invoices" },
        { status: 400 }
      );
    }

    const {
      invoice_date,
      due_date,
      terms,
      discount_amount,
      discount_percentage,
      notes,
      items,
    } = body;

    // If items are provided, recalculate totals
    if (items) {
      let subtotal = 0;
      let totalTax = 0;

      const processedItems = items.map((item: any) => {
        const itemTotal = item.quantity * item.unit_price;
        const itemTaxAmount = itemTotal * (item.tax_rate / 100);
        subtotal += itemTotal;
        totalTax += itemTaxAmount;

        return {
          ...item,
          total: itemTotal,
          tax_amount: itemTaxAmount,
        };
      });

      const actualDiscountAmount = discount_percentage > 0
        ? subtotal * (discount_percentage / 100)
        : discount_amount || 0;

      const total = subtotal + totalTax - actualDiscountAmount;

      // Update invoice
      const { error: updateError } = await supabase
        .from("invoices")
        .update({
          invoice_date,
          due_date,
          terms,
          subtotal,
          tax: totalTax,
          discount_amount: actualDiscountAmount,
          discount_percentage,
          total,
          notes,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id);

      if (updateError) {
        logger.error({ data: updateError }, 'Error updating invoice');
        return NextResponse.json(
          { error: "Failed to update invoice" },
          { status: 500 }
        );
      }

      // Delete existing items
      await supabase.from("invoice_items").delete().eq("invoice_id", id);

      // Insert new items
      const itemsToInsert = processedItems.map((item: any) => ({
        invoice_id: id,
        item_type: item.item_type,
        description: item.description,
        quantity: item.quantity,
        unit_price: item.unit_price,
        tax_rate: item.tax_rate,
        tax_amount: item.tax_amount,
        total: item.total,
      }));

      await supabase.from("invoice_items").insert(itemsToInsert);
    } else {
      // Just update invoice fields
      const { error: updateError } = await supabase
        .from("invoices")
        .update({
          invoice_date,
          due_date,
          terms,
          discount_amount,
          discount_percentage,
          notes,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id);

      if (updateError) {
        logger.error({ data: updateError }, 'Error updating invoice');
        return NextResponse.json(
          { error: "Failed to update invoice" },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Update invoice error');
    return NextResponse.json(
      { error: error.message || "Failed to update invoice" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/employee/invoices/[id]
 * Void an invoice
 */
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    // Check permissions
    if (session.permissions?.financial_dashboard_access !== "admin") {
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    const supabase = getSupabaseAdmin();
    const { id } = await context.params;

    // Mark as void instead of deleting
    const { error } = await supabase
      .from("invoices")
      .update({
        status: "void",
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error voiding invoice');
      return NextResponse.json(
        { error: "Failed to void invoice" },
        { status: 500 }
      );
    }

    // Log activity
    await supabase.from("invoice_activity").insert({
      invoice_id: id,
      employee_id: session.employee.id,
      action: "voided",
      notes: "Invoice voided",
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Void invoice error');
    return NextResponse.json(
      { error: error.message || "Failed to void invoice" },
      { status: 500 }
    );
  }
}
