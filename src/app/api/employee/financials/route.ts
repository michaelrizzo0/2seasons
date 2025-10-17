import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { logger } from '@/lib/logger';

export async function GET(request: NextRequest) {
  const supabase = await createClient();

  // Verify authentication
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Get employee and check permissions
  type EmployeePermissions = {
    id: string;
    permissions: Record<string, string> | null;
  };

  const { data: employeeData } = await supabase
    .from("employees")
    .select("id, permissions")
    .eq("email", session.user.email)
    .single();

  const employee = employeeData as EmployeePermissions | null;

  if (!employee || employee.permissions?.financial_dashboard_access === "none") {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const period = searchParams.get("period") || "month";

    // Calculate date range based on period
    const now = new Date();
    let startDate: Date;

    switch (period) {
      case "week":
        startDate = new Date(now.setDate(now.getDate() - 7));
        break;
      case "month":
        startDate = new Date(now.setMonth(now.getMonth() - 1));
        break;
      case "quarter":
        startDate = new Date(now.setMonth(now.getMonth() - 3));
        break;
      case "year":
        startDate = new Date(now.setFullYear(now.getFullYear() - 1));
        break;
      default:
        startDate = new Date(now.setMonth(now.getMonth() - 1));
    }

    // Get revenue (from paid invoices)
    const { data: revenueData } = await supabase
      .from("invoices")
      .select("total")
      .eq("status", "paid")
      .gte("paid_at", startDate.toISOString());

    const totalRevenue = (revenueData as Array<{ total: number }> | null)?.reduce((sum: number, inv) => sum + inv.total, 0) || 0;

    // Get expenses
    const { data: expenseData } = await supabase
      .from("expenses")
      .select("amount")
      .gte("expense_date", startDate.toISOString());

    const totalExpenses = (expenseData as Array<{ amount: number }> | null)?.reduce((sum: number, exp) => sum + exp.amount, 0) || 0;

    // Calculate profit
    const netProfit = totalRevenue - totalExpenses;
    const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

    // Get outstanding invoices
    const { data: outstandingData } = await supabase
      .from("invoices")
      .select("total, amount_paid")
      .in("status", ["unpaid", "partial"]);

    const outstandingInvoices =
      (outstandingData as Array<{ total: number; amount_paid: number }> | null)?.reduce((sum: number, inv) => sum + (inv.total - inv.amount_paid), 0) || 0;

    // Get overdue invoices
    const { data: overdueData } = await supabase
      .from("invoices")
      .select("total, amount_paid")
      .eq("status", "overdue");

    const overdueAmount =
      (overdueData as Array<{ total: number; amount_paid: number }> | null)?.reduce((sum: number, inv) => sum + (inv.total - inv.amount_paid), 0) || 0;

    // Get recent transactions (invoices and expenses)
    const { data: recentInvoices } = await supabase
      .from("invoices")
      .select("id, invoice_number, total, invoice_date")
      .eq("status", "paid")
      .order("paid_at", { ascending: false })
      .limit(10);

    const { data: recentExpenses } = await supabase
      .from("expenses")
      .select("id, description, amount, expense_date")
      .order("expense_date", { ascending: false })
      .limit(10);

    type InvoiceTransaction = { id: string; invoice_number: string; total: number; invoice_date: string };
    type ExpenseTransaction = { id: string; description: string; amount: number; expense_date: string };

    const transactions = [
      ...((recentInvoices as InvoiceTransaction[] | null)?.map((inv) => ({
        id: inv.id,
        date: inv.invoice_date,
        description: `Invoice ${inv.invoice_number}`,
        amount: inv.total,
        type: "revenue" as const,
      })) || []),
      ...((recentExpenses as ExpenseTransaction[] | null)?.map((exp) => ({
        id: exp.id,
        date: exp.expense_date,
        description: exp.description,
        amount: exp.amount,
        type: "expense" as const,
      })) || []),
    ]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 10);

    return NextResponse.json({
      stats: {
        total_revenue: totalRevenue,
        total_expenses: totalExpenses,
        net_profit: netProfit,
        profit_margin: profitMargin,
        outstanding_invoices: outstandingInvoices,
        overdue_amount: overdueAmount,
      },
      transactions,
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching financial data');
    return NextResponse.json(
      { error: "Failed to fetch financial data" },
      { status: 500 }
    );
  }
}
