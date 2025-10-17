import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { logger } from '@/lib/logger';

export async function POST(req: NextRequest) {
  try {
    const { postal_code } = await req.json();

    if (!postal_code) {
      return NextResponse.json(
        { ok: false, error: "postal_code required" },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    // Soft delete by marking as inactive
    const { error } = await supabase
      .from("approved_zips")
      .update({ active: false })
      .eq("zip", postal_code);

    if (error) throw error;

    return NextResponse.json({ ok: true });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'ZIP remove error');
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'Remove failed' },
      { status: 500 }
    );
  }
}
