import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { logger } from '@/lib/logger';

export async function GET() {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("approved_zips")
      .select("zip")
      .eq("active", true)
      .order("zip");

    if (error) throw error;

    return NextResponse.json({
      ok: true,
      postal_codes: data?.map((d: any) => d.zip) || [],
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'ZIP list error');
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'Failed to fetch' },
      { status: 500 }
    );
  }
}
