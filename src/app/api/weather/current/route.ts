import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getCurrentWeather } from '@/lib/weather-service';
import { logger } from '@/lib/logger';

/**
 * GET /api/weather/current
 * Get current weather for a location
 * Query params: lat, lon, zip (if zip provided, lookup coordinates)
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const latParam = searchParams.get('lat');
    const lonParam = searchParams.get('lon');
    const zipParam = searchParams.get('zip');

    let lat: number;
    let lon: number;

    // If ZIP code provided, use default service area coordinates
    if (zipParam && !latParam && !lonParam) {
      // You can implement ZIP to coordinates lookup here
      // For now, use default company location
      lat = 40.7128; // Default latitude (example: NYC)
      lon = -74.0060; // Default longitude

      // Optional: Look up from database
      const { getSupabaseAdmin } = await import('@/lib/supabase-admin');
      const supabase = getSupabaseAdmin();

      const { data: zipData } = await supabase
        .from('service_zip_codes')
        .select('latitude, longitude')
        .eq('zip_code', zipParam)
        .single();

      if (zipData && zipData.latitude && zipData.longitude) {
        lat = zipData.latitude;
        lon = zipData.longitude;
      }
    } else if (latParam && lonParam) {
      lat = parseFloat(latParam);
      lon = parseFloat(lonParam);

      if (isNaN(lat) || isNaN(lon)) {
        return NextResponse.json(
          { error: 'Invalid coordinates' },
          { status: 400 }
        );
      }
    } else {
      return NextResponse.json(
        { error: 'Must provide either lat/lon or zip code' },
        { status: 400 }
      );
    }

    // Fetch current weather
    const weather = await getCurrentWeather(lat, lon);

    return NextResponse.json(weather);
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching current weather');
    return NextResponse.json(
      { error: error.message || 'Failed to fetch weather data' },
      { status: 500 }
    );
  }
}
