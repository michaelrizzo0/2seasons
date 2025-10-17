import { NextRequest, NextResponse } from "next/server";
import { logger } from '@/lib/logger';

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

/**
 * GET /api/geocode/forward?address=123+Main+St,+City,+ST+12345
 * Convert address to coordinates using Mapbox geocoding
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const address = searchParams.get("address");

    if (!address) {
      return NextResponse.json(
        { error: "Address parameter is required" },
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

    const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
      address
    )}.json?access_token=${MAPBOX_TOKEN}&country=us&types=address&limit=1`;

    const res = await fetch(url);
    const data = await res.json();

    if (!res.ok) {
      throw new Error("Mapbox API error");
    }

    if (!data.features || data.features.length === 0) {
      return NextResponse.json(
        { error: "Address not found" },
        { status: 404 }
      );
    }

    const feature = data.features[0];
    const [longitude, latitude] = feature.center;

    return NextResponse.json({
      latitude,
      longitude,
      formattedAddress: feature.place_name,
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Geocode forward error');
    return NextResponse.json(
      { error: "Failed to geocode address" },
      { status: 500 }
    );
  }
}
