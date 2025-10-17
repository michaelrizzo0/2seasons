import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { getSession } from "@/lib/auth";
import { logger } from '@/lib/logger';

/**
 * GET /api/employee/invoices
 * List all invoices with filtering and pagination
 */
export async function GET(request: NextRequest) {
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
    const { searchParams } = new URL(request.url);

    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const status = searchParams.get("status");
    const customer_id = searchParams.get("customer_id");
    const search = searchParams.get("search") || "";

    const offset = (page - 1) * limit;

    // Build query
    let query = supabase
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
        items:invoice_items (count)
      `, { count: "exact" });

    // Apply filters
    if (status) {
      query = query.eq("status", status);
    }

    if (customer_id) {
      query = query.eq("customer_id", customer_id);
    }

    if (search) {
      query = query.or(`invoice_number.ilike.%${search}%`);
    }

    // Apply pagination and sorting
    const { data: invoices, error, count } = await query
      .order("invoice_date", { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching invoices');
      return NextResponse.json({ error: "Failed to fetch invoices" }, { status: 500 });
    }

    return NextResponse.json({
      invoices,
      total: count || 0,
      page,
      limit,
      totalPages: Math.ceil((count || 0) / limit),
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Get invoices error');
    return NextResponse.json(
      { error: error.message || "Failed to fetch invoices" },
      { status: 500 }
    );
  }
}

const InvoiceItemSchema = z.object({
  item_type: z.enum(['service', 'product', 'labor', 'parts', 'other']),
  description: z.string().min(1, 'Item description is required'),
  quantity: z.number().positive('Quantity must be positive'),
  unit_price: z.number().nonnegative('Unit price must be non-negative'),
  tax_rate: z.number().min(0).max(100, 'Tax rate must be between 0 and 100')
});

const CreateInvoiceSchema = z.object({
  customer_id: z.string().uuid('Invalid customer ID format'),
  booking_id: z.string().uuid('Invalid booking ID format').optional(),
  work_history_id: z.string().uuid('Invalid work history ID format').optional(),
  invoice_date: z.string().datetime('Invalid invoice date format'),
  due_date: z.string().datetime('Invalid due date format'),
  terms: z.string().optional(),
  discount_amount: z.number().nonnegative('Discount amount must be non-negative').optional(),
  discount_percentage: z.number().min(0).max(100, 'Discount percentage must be between 0 and 100').optional(),
  notes: z.string().optional(),
  items: z.array(InvoiceItemSchema).min(1, 'At least one item is required')
}).refine(data => new Date(data.due_date) >= new Date(data.invoice_date), {
  message: "Due date must be on or after invoice date",
  path: ["due_date"]
});

/**
 * POST /api/employee/invoices
 * Create a new invoice
 */
export async function POST(request: NextRequest) {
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
    const body = await request.json();

    // Validate request body
    const validationResult = CreateInvoiceSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Invalid input', details: validationResult.error.errors },
        { status: 400 }
      );
    }

    const validatedData = validationResult.data;

    const {
      customer_id,
      booking_id,
      work_history_id,
      invoice_date,
      due_date,
      terms,
      discount_amount = 0,
      discount_percentage = 0,
      notes,
      items,
    } = validatedData;

    // Calculate subtotal and tax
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

    // Apply discount
    const actualDiscountAmount = discount_percentage > 0
      ? subtotal * (discount_percentage / 100)
      : discount_amount;

    const total = subtotal + totalTax - actualDiscountAmount;

    // Create invoice
    const { data: invoiceData, error: invoiceError } = await supabase
      .from("invoices")
      .insert({
        customer_id,
        booking_id,
        work_history_id,
        invoice_date,
        issue_date: invoice_date,
        due_date,
        terms: terms || "Net 30",
        subtotal,
        tax: totalTax,
        discount_amount: actualDiscountAmount,
        discount_percentage,
        total,
        amount_paid: 0,
        status: "unpaid",
        notes,
      })
      .select()
      .single();

    const invoice = invoiceData as { id: string } | null;

    if (invoiceError || !invoice) {
      logger.error({ data: invoiceError }, 'Error creating invoice');
      return NextResponse.json(
        { error: "Failed to create invoice" },
        { status: 500 }
      );
    }

    // Create invoice items
    const itemsToInsert = processedItems.map((item: any) => ({
      invoice_id: invoice.id,
      item_type: item.item_type,
      description: item.description,
      quantity: item.quantity,
      unit_price: item.unit_price,
      tax_rate: item.tax_rate,
      tax_amount: item.tax_amount,
      total: item.total,
    }));

    const { error: itemsError } = await supabase
      .from("invoice_items")
      .insert(itemsToInsert);

    if (itemsError) {
      logger.error({ data: itemsError }, 'Error creating invoice items');
      // Rollback invoice
      await supabase.from("invoices").delete().eq("id", invoice.id);
      return NextResponse.json(
        { error: "Failed to create invoice items" },
        { status: 500 }
      );
    }

    // Log activity
    await supabase.from("invoice_activity").insert({
      invoice_id: invoice.id,
      employee_id: session.employee.id,
      action: "created",
      notes: "Invoice created",
    });

    return NextResponse.json({
      success: true,
      invoice,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Create invoice error');
    return NextResponse.json(
      { error: error.message || "Failed to create invoice" },
      { status: 500 }
    );
  }
}
