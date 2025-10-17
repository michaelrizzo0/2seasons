import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { logger } from '@/lib/logger';

export async function GET(request: NextRequest) {
  const supabase = await createClient();

  const { searchParams } = new URL(request.url);
  const address = searchParams.get("address");
  const longitude = searchParams.get("longitude");
  const latitude = searchParams.get("latitude");

  // Validate input
  if (!longitude || !latitude) {
    if (!address) {
      return NextResponse.json(
        { error: "Either address or longitude/latitude is required" },
        { status: 400 }
      );
    }

    // If address is provided, geocode it first
    try {
      const mapboxToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
      const geocodeResponse = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
          address
        )}.json?access_token=${mapboxToken}`
      );

      if (!geocodeResponse.ok) {
        return NextResponse.json(
          { error: "Failed to geocode address" },
          { status: 500 }
        );
      }

      const geocodeData = await geocodeResponse.json();

      if (!geocodeData.features || geocodeData.features.length === 0) {
        return NextResponse.json(
          { error: "Address not found" },
          { status: 404 }
        );
      }

      // Use the first result's coordinates
      const [lng, lat] = geocodeData.features[0].center;

      // Check if point is in service area
      const { data, error } = await supabase.rpc("is_point_in_service_area", {
        p_longitude: lng,
        p_latitude: lat,
      });

      if (error) {
        logger.error({ error: error.message || error, stack: error.stack }, 'Error checking service area');
        return NextResponse.json(
          { error: "Failed to check service area" },
          { status: 500 }
        );
      }

      return NextResponse.json({
        in_service_area: data && data.length > 0,
        coordinates: [lng, lat],
        zone: data && data.length > 0 ? data[0] : null,
      });
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error in address geocoding');
      return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
    }
  }

  // Check if point is in service area using provided coordinates
  try {
    const lng = parseFloat(longitude);
    const lat = parseFloat(latitude);

    if (isNaN(lng) || isNaN(lat)) {
      return NextResponse.json(
        { error: "Invalid longitude or latitude" },
        { status: 400 }
      );
    }

    const { data, error } = await supabase.rpc("is_point_in_service_area", {
      p_longitude: lng,
      p_latitude: lat,
    });

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error checking service area');
      return NextResponse.json(
        { error: "Failed to check service area" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      in_service_area: data && data.length > 0,
      coordinates: [lng, lat],
      zone: data && data.length > 0 ? data[0] : null,
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in service area check endpoint');
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
