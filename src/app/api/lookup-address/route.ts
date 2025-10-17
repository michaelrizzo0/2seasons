import { NextRequest, NextResponse } from "next/server";
import mbxGeocoding from "@mapbox/mapbox-sdk/services/geocoding";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { logger } from '@/lib/logger';

export async function POST(req: NextRequest) {
  try {
    const { query } = await req.json();

    if (!query) {
      return NextResponse.json(
        { ok: false, error: "Address query required" },
        { status: 400 }
      );
    }

    const geocoding = mbxGeocoding({ accessToken: process.env.MAPBOX_TOKEN! });
    const { body } = await geocoding
      .forwardGeocode({ query, limit: 1, countries: ["US"] })
      .send();

    const feature = body.features?.[0];
    if (!feature) {
      return NextResponse.json(
        { ok: false, error: "Address not found" },
        { status: 404 }
      );
    }

    // Extract ZIP code from geocoding result
    const postal =
      feature.context?.find((c: { id: string }) => c.id.startsWith("postcode"))
        ?.text ?? "";

    // Check if ZIP is in approved list
    const supabase = getSupabaseAdmin();
    const { data } = await supabase
      .from("approved_zips")
      .select("zip")
      .eq("zip", postal)
      .eq("active", true)
      .maybeSingle();

    return NextResponse.json({
      ok: !!data,
      address: { label: feature.place_name, postal },
      center: feature.center, // [lng, lat]
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Address lookup error');
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'Lookup failed' },
      { status: 500 }
    );
  }
}
