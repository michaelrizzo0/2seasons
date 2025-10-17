import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';
import {
  getWeatherAlerts,
  storeWeatherAlert,
  getActiveAlertsForZipCodes,
  monitorWeatherForServiceArea,
} from '@/lib/weather-service';

/**
 * GET /api/weather/alerts
 * Get weather alerts for service area
 * Query params: lat, lon, zip (optional - if not provided, checks all service area)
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
    const activeOnly = searchParams.get('active_only') !== 'false';

    const supabase = getSupabaseAdmin();

    // If specific location provided, fetch from API
    if (latParam && lonParam) {
      const lat = parseFloat(latParam);
      const lon = parseFloat(lonParam);

      if (isNaN(lat) || isNaN(lon)) {
        return NextResponse.json(
          { error: 'Invalid coordinates' },
          { status: 400 }
        );
      }

      const alerts = await getWeatherAlerts(lat, lon);
      return NextResponse.json({ alerts, source: 'live' });
    }

    // If ZIP code provided, query database
    if (zipParam) {
      const alerts = await getActiveAlertsForZipCodes([zipParam]);
      return NextResponse.json({ alerts, source: 'database' });
    }

    // Otherwise, get all alerts for service area
    let query = supabase
      .from('weather_alerts')
      .select('*')
      .order('severity', { ascending: true })
      .order('onset', { ascending: false });

    if (activeOnly) {
      query = query
        .eq('status', 'active')
        .gt('expires', new Date().toISOString());
    }

    const { data: alerts, error } = await query.limit(50);

    if (error) {
      throw new Error(`Failed to fetch alerts: ${error.message}`);
    }

    return NextResponse.json({ alerts: alerts || [], source: 'database' });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching weather alerts');
    return NextResponse.json(
      { error: error.message || 'Failed to fetch alerts' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/weather/alerts
 * Manually create or refresh weather alerts for service area
 * Requires admin permissions
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check admin permissions
    if (!['owner', 'admin', 'manager'].includes(session.employee.position)) {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { action, lat, lon, zipCodes } = body;

    if (action === 'monitor') {
      // Monitor and store alerts for service area
      if (!lat || !lon || !zipCodes || !Array.isArray(zipCodes)) {
        return NextResponse.json(
          { error: 'Must provide lat, lon, and zipCodes array' },
          { status: 400 }
        );
      }

      const result = await monitorWeatherForServiceArea(
        parseFloat(lat),
        parseFloat(lon),
        zipCodes
      );

      return NextResponse.json({
        message: 'Weather monitoring completed',
        alertsFound: result.alerts.length,
        alertsStored: result.storedCount,
        alerts: result.alerts,
      });
    }

    if (action === 'create') {
      // Manually create an alert
      const {
        alertId,
        event,
        severity,
        urgency,
        certainty,
        headline,
        description,
        instruction,
        onset,
        expires,
        affectedZipCodes,
      } = body;

      if (!event || !severity || !urgency || !headline || !expires) {
        return NextResponse.json(
          { error: 'Missing required alert fields' },
          { status: 400 }
        );
      }

      const alert = {
        id: alertId || `manual-${Date.now()}`,
        event,
        severity,
        urgency,
        certainty: certainty || 'unknown',
        headline,
        description: description || '',
        instruction,
        onset: onset ? new Date(onset) : new Date(),
        expires: new Date(expires),
        affectedAreas: [],
        source: 'manual',
      };

      const storedId = await storeWeatherAlert(
        alert,
        affectedZipCodes || []
      );

      return NextResponse.json({
        message: 'Alert created successfully',
        id: storedId,
        alert,
      });
    }

    return NextResponse.json(
      { error: 'Invalid action. Use "monitor" or "create"' },
      { status: 400 }
    );
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error creating weather alert');
    return NextResponse.json(
      { error: error.message || 'Failed to create alert' },
      { status: 500 }
    );
  }
}
