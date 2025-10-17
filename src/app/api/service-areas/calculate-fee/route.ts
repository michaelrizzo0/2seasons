import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { logger } from '@/lib/logger';

export async function POST(request: NextRequest) {
  const supabase = await createClient();

  try {
    const body = await request.json();
    const { longitude, latitude, distance_miles, address } = body;

    let lng = longitude;
    let lat = latitude;

    // If address is provided instead of coordinates, geocode it
    if (!lng || !lat) {
      if (!address) {
        return NextResponse.json(
          { error: "Either address or longitude/latitude is required" },
          { status: 400 }
        );
      }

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

        [lng, lat] = geocodeData.features[0].center;
      } catch (error) {
        logger.error({ error: error.message || error, stack: error.stack }, 'Error geocoding address');
        return NextResponse.json(
          { error: "Failed to geocode address" },
          { status: 500 }
        );
      }
    }

    // Validate coordinates
    lng = parseFloat(lng);
    lat = parseFloat(lat);

    if (isNaN(lng) || isNaN(lat)) {
      return NextResponse.json(
        { error: "Invalid longitude or latitude" },
        { status: 400 }
      );
    }

    // Calculate service fee
    const { data, error } = await supabase.rpc("calculate_service_fee", {
      p_longitude: lng,
      p_latitude: lat,
      p_distance_miles: distance_miles || 0,
    });

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error calculating service fee');
      return NextResponse.json(
        { error: "Failed to calculate service fee" },
        { status: 500 }
      );
    }

    // If no data returned, location is not in service area
    if (!data || data.length === 0) {
      return NextResponse.json({
        in_service_area: false,
        coordinates: [lng, lat],
        fee: null,
      });
    }

    return NextResponse.json({
      in_service_area: true,
      coordinates: [lng, lat],
      fee: data[0],
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in calculate fee endpoint');
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
