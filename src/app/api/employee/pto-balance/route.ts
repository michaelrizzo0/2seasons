import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { logger } from '@/lib/logger';

type Employee = {
  id: string;
};

export async function GET(request: NextRequest) {
  const supabase = await createClient();

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: employeeData } = await supabase
    .from("employees")
    .select("id")
    .eq("email", session.user.email)
    .single();

  const employee = employeeData as Employee | null;

  if (!employee) {
    return NextResponse.json({ error: "Employee not found" }, { status: 404 });
  }

  try {
    const currentYear = new Date().getFullYear();

    const { data: balance } = await supabase
      .from("pto_balances")
      .select("*")
      .eq("employee_id", employee.id)
      .eq("year", currentYear)
      .single();

    return NextResponse.json({ balance: balance || null });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching PTO balance');
    return NextResponse.json(
      { error: "Failed to fetch PTO balance" },
      { status: 500 }
    );
  }
}
