import { NextRequest, NextResponse } from "next/server";
import { getSession, requirePermission } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { logger } from '@/lib/logger';

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    requirePermission(session.permissions, "financial_dashboard_access", "read");

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const status = searchParams.get("status") || "";
    const search = searchParams.get("search") || "";
    const offset = (page - 1) * limit;

    const supabase = getSupabaseAdmin();

    // Build query for payments made by check
    let query = supabase
      .from("payments")
      .select(
        `
        *,
        invoice:invoices(
          invoice_number,
          total,
          customer:customers(
            id,
            first_name,
            last_name,
            email
          )
        ),
        processed_by_employee:employees!payments_processed_by_fkey(
          id,
          first_name,
          last_name
        )
      `,
        { count: "exact" }
      )
      .eq("payment_method", "check")
      .order("payment_date", { ascending: false });

    // Apply status filter if provided
    if (status) {
      query = query.eq("check_status", status);
    }

    // Apply search filter if provided (check number or customer name)
    if (search) {
      query = query.or(
        `check_number.ilike.%${search}%`
      );
    }

    // Pagination
    query = query.range(offset, offset + limit - 1);

    const { data: checks, error, count } = await query;

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching checks');
      return NextResponse.json(
        { error: "Failed to fetch checks" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      checks: checks || [],
      total: count || 0,
      page,
      limit,
      totalPages: Math.ceil((count || 0) / limit),
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in checks GET');

    if (error.message === "Insufficient permissions") {
      return NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 }
      );
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
