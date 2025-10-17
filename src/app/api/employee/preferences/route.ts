import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { getSession } from "@/lib/auth";

// GET employee preferences
export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const supabase = getSupabaseAdmin();

    // Get or create preferences
    let { data: prefs, error } = await supabase
      .from("employee_preferences")
      .select("*")
      .eq("employee_id", session.employee.id)
      .single();

    if (error && error.code === "PGRST116") {
      // No preferences found, create default
      const { data: newPrefs, error: createError } = await supabase
        .from("employee_preferences")
        .insert({
          employee_id: session.employee.id,
          service_colors: {}
        })
        .select()
        .single();

      if (createError) {
        return NextResponse.json({ error: createError.message }, { status: 500 });
      }

      prefs = newPrefs;
    } else if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(prefs);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PUT update preferences
export async function PUT(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const body = await request.json();
    const { service_colors } = body;

    const supabase = getSupabaseAdmin();

    // Upsert preferences
    const { data, error } = await supabase
      .from("employee_preferences")
      .upsert({
        employee_id: session.employee.id,
        service_colors
      }, {
        onConflict: "employee_id"
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
