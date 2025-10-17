import { NextRequest, NextResponse } from "next/server";
import { logger } from '@/lib/logger';

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

/**
 * GET /api/geocode/suggest?query=123+Main&zip=53184
 * Get address suggestions using Mapbox geocoding
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const query = searchParams.get("query");
    const zip = searchParams.get("zip");

    if (!query) {
      return NextResponse.json(
        { error: "Query parameter is required" },
        { status: 400 }
      );
    }

    if (!MAPBOX_TOKEN) {
      logger.error("Mapbox token not configured");
      return NextResponse.json(
        { error: "Geocoding service not configured" },
        { status: 500 }
      );
    }

    // Build proximity parameter from ZIP if provided
    let proximity = "";
    if (zip) {
      // For simplicity, we could do a ZIP-to-coords lookup
      // But for now, we'll use Wisconsin as default proximity
      proximity = "&proximity=-88.0,43.0"; // Approximate center of Wisconsin
    }

    const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
      query
    )}.json?access_token=${MAPBOX_TOKEN}&country=us&types=address&limit=5${proximity}`;

    const res = await fetch(url);
    const data = await res.json();

    if (!res.ok) {
      throw new Error("Mapbox API error");
    }

    const suggestions = (data.features || []).map((feature: any) => ({
      address: feature.text || "",
      fullAddress: feature.place_name || "",
      city:
        feature.context?.find((c: any) => c.id.startsWith("place"))?.text ||
        "",
      state:
        feature.context?.find((c: any) => c.id.startsWith("region"))
          ?.short_code?.replace("US-", "") || "",
      zip:
        feature.context?.find((c: any) => c.id.startsWith("postcode"))?.text ||
        "",
    }));

    return NextResponse.json({ suggestions });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Geocode suggest error');
    return NextResponse.json(
      { error: "Failed to fetch address suggestions" },
      { status: 500 }
    );
  }
}
