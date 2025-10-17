import { NextRequest, NextResponse } from 'next/server';
import { getWeatherForecast, getCurrentWeather } from '@/lib/integrations/weather/client';
import { getOptimalSchedulingWindows, predictEmergencyDemand } from '@/lib/integrations/weather/scheduling';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const searchParams = request.nextUrl.searchParams;
    const lat = parseFloat(searchParams.get('lat') || '42.3601');
    const lon = parseFloat(searchParams.get('lon') || '-71.0589');
    const type = searchParams.get('type') || 'current';

    let data;
    if (type === 'current') {
      data = await getCurrentWeather(lat, lon);
    } else if (type === 'forecast') {
      data = await getWeatherForecast(lat, lon);
    } else if (type === 'scheduling') {
      data = await getOptimalSchedulingWindows(lat, lon);
    } else if (type === 'demand') {
      data = await predictEmergencyDemand(lat, lon);
    }

    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch weather data' }, { status: 500 });
  }
}
