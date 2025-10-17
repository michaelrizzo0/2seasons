import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { logger } from '@/lib/logger';

type Employee = {
  id: string;
  permissions: {
    employee_management_access?: string;
  };
};

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient();
  const { id } = await context.params;

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: employeeData } = await supabase
    .from("employees")
    .select("id, permissions")
    .eq("email", session.user.email)
    .single();

  const employee = employeeData as Employee | null;

  if (!employee || employee.permissions?.employee_management_access !== "admin") {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  try {
    // Call the database function to generate CSV
    const { data: csvContent, error } = await supabase.rpc("generate_payroll_csv", {
      p_batch_id: id,
    });

    if (error) throw error;

    // Update batch status
    await supabase
      .from("payroll_export_batches")
      .update({ status: "exported" })
      .eq("id", id);

    // Return CSV file
    return new NextResponse(csvContent, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="payroll_${id}.csv"`,
      },
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error exporting payroll batch');
    return NextResponse.json(
      { error: "Failed to export payroll batch" },
      { status: 500 }
    );
  }
}
