import { createClient } from "@/utils/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { logger } from '@/lib/logger';

type Employee = {
  id: string;
};

// GET - Fetch user's sidebar preferences
export async function GET() {
  try {
    const supabase = await createClient();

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
      .select("id")
      .eq("user_id", session.user.id)
      .single();

    const employee = employeeData as Employee | null;

    if (!employee) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }

    // Fetch sidebar preferences
    const { data: preferences, error } = await supabase
      .from("employee_sidebar_preferences")
      .select("*")
      .eq("employee_id", employee.id)
      .maybeSingle();

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching sidebar preferences');
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Return preferences or default empty state
    return NextResponse.json({
      preferences: preferences || {
        navigation_order: [],
        hidden_items: [],
      },
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Unexpected error');
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST/PUT - Save user's sidebar preferences
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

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
      .select("id")
      .eq("user_id", session.user.id)
      .single();

    const employee = employeeData as Employee | null;

    if (!employee) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }

    // Parse request body
    const body = await request.json();
    const { navigation_order, hidden_items } = body;

    // Validate data
    if (!navigation_order || !Array.isArray(navigation_order)) {
      return NextResponse.json(
        { error: "Invalid navigation_order format" },
        { status: 400 }
      );
    }

    // Upsert preferences (insert or update)
    const { data: preferences, error } = await supabase
      .from("employee_sidebar_preferences")
      .upsert(
        {
          employee_id: employee.id,
          navigation_order,
          hidden_items: hidden_items || [],
        },
        {
          onConflict: "employee_id",
        }
      )
      .select()
      .single();

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error saving sidebar preferences');
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ preferences });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Unexpected error');
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
