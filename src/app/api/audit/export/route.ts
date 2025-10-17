/**
 * GET /api/audit/export
 *
 * Exports audit logs to CSV
 * Requires admin privileges (rank 5)
 */

import { NextRequest, NextResponse } from "next/server";
import { exportAuditLogs } from "@/lib/audit";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { logger } from '@/lib/logger';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get("sb-access-token")?.value;

    if (!accessToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Create authenticated Supabase client
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    });

    // Verify user is admin (rank 5)
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: userData } = await supabase
      .from("users")
      .select("rank")
      .eq("id", user.id)
      .single();

    if (!userData || userData.rank !== 5) {
      return NextResponse.json(
        { error: "Forbidden: Admin access required" },
        { status: 403 }
      );
    }

    // Parse query parameters
    const searchParams = request.nextUrl.searchParams;
    const filters = {
      actorId: searchParams.get("actorId") || undefined,
      entity: searchParams.get("entity") || undefined,
      entityId: searchParams.get("entityId") || undefined,
      action: searchParams.get("action") || undefined,
      startDate: searchParams.get("startDate")
        ? new Date(searchParams.get("startDate")!)
        : undefined,
      endDate: searchParams.get("endDate")
        ? new Date(searchParams.get("endDate")!)
        : undefined,
    };

    // Export audit logs
    const result = await exportAuditLogs(filters);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Failed to export audit logs" },
        { status: 500 }
      );
    }

    // Return CSV file
    const timestamp = new Date().toISOString().split("T")[0];
    const filename = `audit-logs-${timestamp}.csv`;

    return new NextResponse(result.csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in /api/audit/export');
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
