/**
 * POST /api/audit/log
 *
 * Logs an audit event
 */

import { NextRequest, NextResponse } from "next/server";
import { logAuditEvent, getClientIP, getUserAgent } from "@/lib/audit";
import { createClient } from "@supabase/supabase-js";
import { logger } from '@/lib/logger';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const {
      actorId,
      action,
      entity,
      entityId,
      before,
      after,
      metadata,
    } = body;

    // Validate required fields
    if (!action || !entity) {
      return NextResponse.json(
        { error: "action and entity are required" },
        { status: 400 }
      );
    }

    // Get actor information if actorId provided
    let actorEmail: string | undefined;
    let actorName: string | undefined;

    if (actorId) {
      const { data: user } = await supabase
        .from("users")
        .select("email, first_name, last_name")
        .eq("id", actorId)
        .single();

      if (user) {
        actorEmail = user.email;
        actorName = `${user.first_name} ${user.last_name}`;
      }
    }

    // Extract IP and user agent
    const ipAddress = getClientIP(request);
    const userAgent = getUserAgent(request);

    // Log the event
    const result = await logAuditEvent({
      actorId,
      actorEmail,
      actorName,
      action,
      entity,
      entityId,
      before,
      after,
      ipAddress,
      userAgent,
      metadata,
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Failed to log audit event" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, id: result.id });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in /api/audit/log');
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
