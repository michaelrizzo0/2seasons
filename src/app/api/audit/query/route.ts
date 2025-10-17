/**
 * GET /api/audit/query
 *
 * Queries audit logs with filters
 * Requires admin privileges (rank 5)
 */

import { NextRequest, NextResponse } from "next/server";
import { queryAuditLogs } from "@/lib/audit";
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
      limit: searchParams.get("limit")
        ? parseInt(searchParams.get("limit")!)
        : 50,
      offset: searchParams.get("offset")
        ? parseInt(searchParams.get("offset")!)
        : 0,
    };

    // Query audit logs
    const result = await queryAuditLogs(filters);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Failed to query audit logs" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: result.data,
      count: result.count,
      limit: filters.limit,
      offset: filters.offset,
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in /api/audit/query');
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
