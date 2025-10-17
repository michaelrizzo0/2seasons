import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { logger } from '@/lib/logger';

/**
 * GET /api/zip/validate?zip=12345
 * Validates if a ZIP code is in the approved service area
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const zip = searchParams.get("zip");

    if (!zip) {
      return NextResponse.json(
        { error: "ZIP code is required" },
        { status: 400 }
      );
    }

    // Validate ZIP format
    if (!/^\d{5}$/.test(zip)) {
      return NextResponse.json(
        { error: "Invalid ZIP code format" },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();

    // Check if ZIP is in approved list
    const { data: zipData, error } = await supabase
      .from("approved_zips")
      .select("*")
      .eq("zip", zip)
      .eq("active", true)
      .maybeSingle();

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'ZIP validation error');
      return NextResponse.json(
        { error: "Failed to validate ZIP code" },
        { status: 500 }
      );
    }

    if (!zipData) {
      return NextResponse.json({
        valid: false,
        message: "We don't currently service this area. Please contact us to discuss availability.",
      });
    }

    const zipInfo = zipData as any;
    return NextResponse.json({
      valid: true,
      zip: zipInfo.zip,
      city: zipInfo.city,
      state: zipInfo.state,
      requiresTravelFee: zipInfo.requires_travel_fee || false,
      travelFeeAmount: zipInfo.travel_fee_amount || 0,
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'ZIP validation error');
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
