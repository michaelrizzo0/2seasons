import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { logger } from '@/lib/logger';
import { getSession } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("service_areas")
      .select("*")
      .order("created_at", { ascending: true });

    if (error) throw error;
    return NextResponse.json({ ok: true, items: data });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Service areas fetch error');
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'Failed to fetch' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = getSupabaseAdmin();
    const body = await req.json();

    if (body.action === "save") {
      const { name, longitude, latitude, radius_mi, set_default } = body;

      if (!name || longitude == null || latitude == null) {
        return NextResponse.json(
          { ok: false, error: "Missing required fields: name, longitude, latitude" },
          { status: 400 }
        );
      }

      // Create center point for PostGIS
      const centerPoint = `POINT(${longitude} ${latitude})`;

      if (set_default) {
        // Clear previous default by setting priority to 0
        await supabase
          .from("service_areas")
          .update({ priority: 0 } as never)
          .gt("priority", 0);
      }

      const { data, error } = await supabase
        .from("service_areas")
        .insert({
          name,
          center_point: centerPoint,
          radius_miles: radius_mi ?? 50,
          priority: set_default ? 10 : 5,
          active: true,
        })
        .select("*")
        .single();

      if (error) throw error;
      return NextResponse.json({ ok: true, item: data });
    }

    if (body.action === "set_default") {
      const { id } = body;
      if (!id) {
        return NextResponse.json(
          { ok: false, error: "Missing id" },
          { status: 400 }
        );
      }

      // Clear all priorities
      await supabase.from("service_areas").update({ priority: 0 } as never).gt("priority", 0);

      // Set new default
      const { error } = await supabase
        .from("service_areas")
        .update({ priority: 10 } as never)
        .eq("id", id);

      if (error) throw error;
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json(
      { ok: false, error: "Unknown action" },
      { status: 400 }
    );
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Service area operation error');
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'Operation failed' },
      { status: 500 }
    );
  }
}
